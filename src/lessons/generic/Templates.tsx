import { Billboard, QuadraticBezierLine, RoundedBox, Text } from '@react-three/drei';
import { FONT, ease, lerp, seg, useSceneTime } from '../three/Movie3D';
import type { Scene, Tone } from './types';
import { Symbol3D, symbolFor } from '../three/symbols';
import { FlowArrow, Halo, PulseRing } from '../three/fx';

const INK = '#1f2937';
const PALETTE = ['#93c5fd', '#86efac', '#fcd34d', '#f9a8d4', '#c4b5fd', '#5eead4', '#fdba74', '#a5b4fc'];
const COMPARE_SYM = ['#93c5fd', '#c4b5fd', '#5eead4', '#fdba74', '#a5b4fc'];
const TONE: Record<Tone, string> = { good: '#86efac', bad: '#fca5a5', neutral: '#e2e8f0', warn: '#fde68a' };
const TONE_INK: Record<Tone, string> = { good: '#15803d', bad: '#b91c1c', neutral: '#475569', warn: '#a16207' };
export const SCENE_DURATION = 7;

type V3 = [number, number, number];

function Label({ text, position, size = 0.22, color = INK, maxWidth }: { text: string; position: V3; size?: number; color?: string; maxWidth?: number }) {
  return (
    <Billboard position={position}>
      <Text font={FONT} fontSize={size} color={color} anchorX="center" anchorY="middle" textAlign="center" maxWidth={maxWidth} outlineWidth={size * 0.06} outlineColor="#ffffff">
        {text}
      </Text>
    </Billboard>
  );
}

function Box({ position, w, h, color, label, sub, glow = 0, opacity = 1, size = 0.22, d = 0.5 }: { position: V3; w: number; h: number; color: string; label: string; sub?: string; glow?: number; opacity?: number; size?: number; d?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <group position={position}>
      <Halo color={color} size={Math.max(w, h) * 2.1} strength={glow * opacity} position={[0, 0, -d / 2 - 0.05]} />
      <RoundedBox args={[w, h, d]} radius={Math.min(0.08, h / 4)} smoothness={5}>
        <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={glow * 0.45} roughness={0.32} metalness={0.05} clearcoat={0.8} clearcoatRoughness={0.18} envMapIntensity={0.9} transparent opacity={opacity} />
      </RoundedBox>
      <Text font={FONT} position={[0, sub ? h * 0.14 : 0, d / 2 + 0.01]} fontSize={size} color={INK} anchorX="center" anchorY="middle" maxWidth={w - 0.12} textAlign="center" fillOpacity={opacity}>
        {label}
      </Text>
      {sub && (
        <Text font={FONT} position={[0, -h * 0.24, d / 2 + 0.01]} fontSize={size * 0.75} color="#475569" anchorX="center" anchorY="middle" maxWidth={w - 0.12} textAlign="center" fillOpacity={opacity}>
          {sub}
        </Text>
      )}
    </group>
  );
}

/** Node with a semantic 3D symbol when the label names a known thing (database, API, user...), else a plain box. */
function SymBox(props: Parameters<typeof Box>[0] & { layout: 'above' | 'side'; plate?: number; symbolColor?: string }) {
  const { position, w, h, color, label, sub, glow = 0, opacity = 1, size = 0.22, layout, d = 0.5, symbolColor } = props;
  const kind = symbolFor(label, sub);
  if (!kind || opacity <= 0.01) {
    const ph = layout === 'above' && props.plate ? props.plate : h;
    return <Box {...props} h={ph} position={[position[0], position[1] - (h - ph) / 2, position[2]]} />;
  }
  const symColor = symbolColor ?? color;
  if (layout === 'above') {
    const ph = props.plate ?? h * 0.5;
    const sc = Math.min(0.95, w * 0.5, h - ph - 0.05);
    return (
      <group position={position}>
        <group position={[0, h / 2 - sc * 0.5, 0.1]} scale={opacity}><Symbol3D kind={kind} color={symColor} glow={glow} scale={sc} /></group>
        <Box position={[0, -h / 2 + ph / 2 - 0.05, 0]} w={w} h={ph} d={props.d ?? 0.3} color={color} label={label} sub={undefined} glow={glow} opacity={opacity} size={size} />
      </group>
    );
  }
  const wide = w >= 1.8;
  const sc = wide ? Math.min(0.55, h * 0.68) : Math.min(0.6, h * 0.7);
  const slot = wide ? sc * 1.22 + 0.06 : sc * 0.7;
  const symX = -w / 2 + sc * (wide ? 0.58 : 0.45);
  const symZ = wide ? Math.max(0.12, d / 2 - 0.05) : Math.max(0.35, d / 2 + 0.1);
  return (
    <group position={position}>
      <Box position={[slot / 2, 0, 0]} w={w - slot} h={h} d={d} color={color} label={label} sub={sub} glow={glow} opacity={opacity} size={size} />
      <group position={[symX, 0, symZ]} scale={opacity}><Symbol3D kind={kind} color={symColor} glow={glow} scale={sc} /></group>
    </group>
  );
}

function Packet({ position, label, color = '#f59e0b' }: { position: V3; label?: string; color?: string }) {
  return (
    <group position={position}>
      <Halo color={color} size={1.1} strength={0.9} position={[0, 0, -0.1]} />
      <mesh>
        <sphereGeometry args={[0.17, 24, 24]} />
        <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.9} roughness={0.15} clearcoat={1} toneMapped={false} />
      </mesh>
      {label && <Label text={label} position={[0, 0.42, 0]} size={0.19} color="#92400e" />}
    </group>
  );
}

const appear = (t: number, k: number, gap = 0.35, start = 0.2) => ease(seg(t, start + k * gap, start + k * gap + 0.5));

/* ---------- flow ---------- */
function Flow({ s }: { s: Extract<Scene, { type: 'flow' }> }) {
  const t = useSceneTime();
  const n = s.nodes.length;
  const span = 8.6;
  const step = span / n;
  const w = Math.min(1.9, step - 0.3);
  const xs = s.nodes.map((_, k) => -span / 2 + step / 2 + k * step);
  const goStart = 0.3 + n * 0.35 + 0.3, goEnd = s.returnPacket ? 4.8 : 6.2;
  const go = seg(t, goStart, goEnd);
  const back = s.returnPacket ? seg(t, 5, 6.6) : 0;
  const pos = go * (n - 1);
  const at = back > 0 ? (1 - back) * (n - 1) : pos;
  const px = lerp(xs[Math.floor(at)], xs[Math.min(n - 1, Math.floor(at) + 1)], at - Math.floor(at));
  return (
    <group>
      {xs.slice(1).map((x, k) => (
        <FlowArrow key={k} start={[xs[k] + w / 2 + 0.04, -0.35, 0]} end={[x - w / 2 - 0.04, -0.35, 0]} bend={0} particles={2}
          progress={appear(t, k + 1)} active={(go > 0 && back === 0 && Math.floor(at) === k) || (back > 0 && back < 1 && Math.floor(at) === k)}
          glow={back > 0 ? '#22c55e' : '#f59e0b'} />
      ))}
      {s.nodes.map((nd, k) => (
        <group key={k} scale={0.4 + 0.6 * appear(t, k)}>
          <SymBox layout="above" position={[xs[k], 0, 0]} w={w} h={1.4} color={nd.color ?? PALETTE[k % PALETTE.length]} label={nd.label} sub={nd.sub} size={w < 1.3 ? 0.17 : 0.21} glow={Math.max(0, 1 - Math.abs(at - k) * 1.5) * (go > 0 ? 1 : 0)} opacity={appear(t, k)} />
        </group>
      ))}
      {go > 0 && go < 1 && back === 0 && s.packet && <Packet position={[px, 1.15, 0.5]} label={s.packet} />}
      {go > 0 && go < 1 && back === 0 && !s.packet && <Packet position={[px, 1.15, 0.5]} />}
      {back > 0 && back < 1 && <Packet position={[px, -0.95, 0.4]} label={s.returnPacket} color="#22c55e" />}
    </group>
  );
}

/* ---------- network ---------- */
/** Distance from a box centre to its edge along direction (dx, dy), plus a small gap, so arrows stop at the border. */
function edgeInset(dx: number, dy: number, w: number, h: number) {
  const len = Math.hypot(dx, dy) || 1;
  const ux = Math.abs(dx / len), uy = Math.abs(dy / len);
  const tx = ux > 1e-3 ? w / 2 / ux : Infinity, ty = uy > 1e-3 ? h / 2 / uy : Infinity;
  return Math.min(tx, ty) + 0.1;
}

function Network({ s }: { s: Extract<Scene, { type: 'network' }> }) {
  const t = useSceneTime();
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const p = s.path ?? [];
  const hops = Math.max(1, p.length - 1);
  const go = seg(t, 2, 6.4) * hops;
  const hop = Math.min(hops - 1, Math.floor(go));
  const a = byId.get(p[hop]), b = byId.get(p[hop + 1]);
  const f = ease(go - hop);
  let nw = 1.65, nh = 0.85;
  s.nodes.forEach((a, i) => s.nodes.slice(i + 1).forEach((b) => {
    const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
    if (dy < nh + 0.1) nw = Math.min(nw, dx - 0.15);
    if (dx < nw + 0.1) nh = Math.min(nh, dy - 0.1);
  }));
  nw = Math.max(1.0, nw); nh = Math.max(0.5, nh);
  let gapY = 99;
  s.nodes.forEach((a, i) => s.nodes.slice(i + 1).forEach((b) => { if (Math.abs(a.x - b.x) < nw + 0.1) gapY = Math.min(gapY, Math.abs(a.y - b.y)); }));
  const tall = gapY - 0.3 >= nh + 0.55; // room for a symbol on top of each plate
  const symH = tall ? Math.min(nh + 0.95, gapY - 0.3) : nh;
  const visited = new Set(p.slice(0, Math.min(p.length, Math.floor(go) + 1 + (go >= hops ? 1 : 0))));
  const pkt: [number, number] | null = a && b && go > 0 && go < hops ? [lerp(a.x, b.x, f), lerp(a.y, b.y, f) + 0.62 + Math.sin(f * Math.PI) * 0.3] : null;
  return (
    <group>
      {s.edges.map(([from, to, label], k) => {
        const A = byId.get(from), B = byId.get(to);
        if (!A || !B) return null;
        const o = appear(t, k, 0.12, 0.6);
        // a second edge between the same pair curves the other way so lines and labels do not stack
        const dup = s.edges.slice(0, k).some(([f2, t2]) => (f2 === to && t2 === from) || (f2 === from && t2 === to));
        const mid: V3 = [(A.x + B.x) / 2, (A.y + B.y) / 2 + (dup ? -0.45 : 0.25), 0];
        return (
          <group key={k}>
            <FlowArrow start={[A.x, A.y, -0.05]} end={[B.x, B.y, -0.05]} bend={dup ? -0.9 : 0.5} progress={o}
              inset={edgeInset(B.x - A.x, B.y - A.y, nw, nh)} active={Boolean(a && b && go > 0 && go < hops && a.id === from && b.id === to)} />
            {label && o > 0.8 && !(pkt && Math.hypot(pkt[0] - mid[0], pkt[1] - mid[1]) < 1.3) && <Label text={label} position={[mid[0], mid[1] + 0.05, 0.3]} size={0.16} color="#475569" />}
          </group>
        );
      })}
      {s.nodes.map((n, k) => (
        <group key={n.id} scale={0.5 + 0.5 * appear(t, k, 0.18)}>
          <SymBox layout={tall ? 'above' : 'side'} plate={nh} position={[n.x, n.y + (symH - nh) / 2, 0]} w={nw} h={symH} color={n.color ?? PALETTE[k % PALETTE.length]} label={n.label} sub={nh > 0.7 ? n.sub : undefined} size={Math.min(0.19, nw * 0.12)} glow={visited.has(n.id) && go > 0 ? 0.35 : 0} opacity={appear(t, k, 0.18)} />
        </group>
      ))}
      {a && b && go > 0 && go < hops && f > 0.75 && <PulseRing position={[b.x, b.y, 0.3]} color="#f59e0b" radius={Math.min(nw, nh) * 0.6} />}
      {a && b && go > 0 && go < hops && <Packet position={[lerp(a.x, b.x, f), lerp(a.y, b.y, f) + 0.62 + Math.sin(f * Math.PI) * 0.3, 0.6]} label={s.packet} />}
    </group>
  );
}

/* ---------- stack ---------- */
function Stack({ s }: { s: Extract<Scene, { type: 'stack' }> }) {
  const t = useSceneTime();
  const slots = Math.max(1, s.slots ?? s.items.length);
  const n = s.items.length;
  const arrived = Math.min(n, Math.floor(seg(t, 0.4, 6) * n + 0.999));
  const first = Math.max(0, arrived - slots);
  const len = 8.2, gap = 0.06, w = (len - gap * (slots - 1)) / slots;
  const vert = s.vertical;
  const vh = Math.min(0.6, 3.3 / slots);
  const vBase = -1.7;
  const hasSym = !vert && s.items.some((it) => Boolean(symbolFor(it.label)));
  const outX = Math.max(-3.3, -4.55 + w / 2);
  const outLabelX = vert ? -1.2 : Math.max(0, outX + w / 2 + 1.1);
  return (
    <group position={[0, vert ? -0.2 : 0.2, 0]}>
      <Label text={s.title} position={[0, vert ? vBase + slots * vh + 0.52 : hasSym ? 1.75 : 1.05, 0]} size={0.24} color="#334155" />
      {vert ? (
        <mesh position={[0, (slots * vh) / 2 + vBase, -0.4]}><boxGeometry args={[2.8, slots * vh + 0.2, 0.08]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      ) : (
        <mesh position={[0, -0.55, 0]}><boxGeometry args={[len + 0.3, 0.12, 1.1]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
      )}
      {s.items.slice(0, arrived).map((it, k) => {
        const out = k < first;
        const i = k - first;
        const land = ease(seg(t, 0.4 + (k / n) * 5.6, 0.9 + (k / n) * 5.6));
        const color = it.color ?? PALETTE[k % PALETTE.length];
        if (vert) {
          const y = vBase + vh / 2 + i * vh;
          const startY = Math.min(y + 0.32, vBase + slots * vh + 0.12);
          return <SymBox key={k} layout="side" position={out ? [-2.9, -1.45, 0.4] : [0, lerp(startY, y, land), 0]} w={2.6} h={vh - 0.05} color={color} label={it.label} size={0.18} opacity={out ? (k === first - 1 ? 0.4 : 0) : 1} d={0.6} />;
        }
        const x = -len / 2 + w / 2 + i * (w + gap);
        const boxY = out ? -1.65 : lerp(hasSym ? 0.55 : 0.95, 0, land);
        const has = Boolean(symbolFor(it.label));
        const h = has ? 1.38 : 0.85;
        return <SymBox key={k} layout="above" plate={0.85} position={[out ? outX : x, boxY + (h - 0.85) / 2, out ? 0.5 : 0]} w={w} h={h} color={color} label={it.label} size={w < 1.2 ? 0.16 : 0.2} opacity={out ? (k === first - 1 ? 0.4 : 0) : 1} d={0.7} />;
      })}
      {first > 0 && <Label text="oldest pushed out" position={[outLabelX, vert ? -1.98 : -1.65, 0.5]} size={0.2} color="#b91c1c" />}
    </group>
  );
}

/* ---------- compare ---------- */
function Compare({ s }: { s: Extract<Scene, { type: 'compare' }> }) {
  const t = useSceneTime();
  const sides = [s.left, s.right];
  return (
    <group>
      {sides.map((side, i) => {
        const x = i === 0 ? -2.3 : 2.3;
        const tone = side.tone ?? 'neutral';
        const verdict = seg(t, 5, 5.8);
        return (
          <group key={i} position={[x, 0, 0]}>
            <RoundedBox args={[4.1, 4.2, 0.1]} radius={0.12} position={[0, -0.05, -0.2]}><meshStandardMaterial color={verdict > 0.5 ? TONE[tone] : '#f1f5f9'} /></RoundedBox>
            <Label text={side.title} position={[0, 1.75, 0.2]} size={0.27} color={verdict > 0.5 ? TONE_INK[tone] : '#334155'} />
            {side.items.slice(0, 5).map((it, k) => {
              const has = Boolean(symbolFor(it));
              return (
                <SymBox
                  key={k}
                  layout="side"
                  position={[0, 1.05 - k * 0.68, 0]}
                  w={3.7}
                  h={0.55}
                  color="#ffffff"
                  symbolColor={COMPARE_SYM[(k + i * 2) % COMPARE_SYM.length]}
                  label={it}
                  size={has && it.length > 26 ? 0.165 : 0.18}
                  opacity={appear(t, k + i * 0.5, 0.45, 0.3)}
                  d={0.14}
                />
              );
            })}
            {verdict > 0.5 && tone !== 'neutral' && <Label text={tone === 'good' ? '✓' : tone === 'bad' ? '✕' : '!'} position={[1.75, 1.75, 0.3]} size={0.5} color={TONE_INK[tone]} />}
          </group>
        );
      })}
    </group>
  );
}

/* ---------- bars ---------- */
function Bars({ s }: { s: Extract<Scene, { type: 'bars' }> }) {
  const t = useSceneTime();
  const n = s.bars.length;
  const max = Math.max(...s.bars.map((b) => b.value), 1e-9);
  const step = Math.min(1.5, 8.4 / n), w = step * 0.62;
  const grow = ease(seg(t, 0.5, 3));
  return (
    <group position={[0, -1.6, 0]}>
      {s.title && <Label text={s.title} position={[0, 3.75, 0]} size={0.24} color="#334155" />}
      <mesh position={[0, -0.05, 0]}><boxGeometry args={[step * n + 0.4, 0.1, 1.2]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      {s.bars.map((b, k) => {
        const h = Math.max(0.03, (b.value / max) * 3.1 * grow);
        const x = -((n - 1) * step) / 2 + k * step;
        const lit = b.highlight && t > 3.2;
        return (
          <group key={b.label} position={[x, 0, 0]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, w]} />
              <meshStandardMaterial color={lit ? '#22c55e' : b.highlight ? '#a5b4fc' : '#a5b4fc'} emissive={lit ? '#22c55e' : '#000'} emissiveIntensity={lit ? 0.4 : 0} />
            </mesh>
            <Label text={b.label} position={[0, -0.33, 0.5]} size={Math.min(0.2, step * 0.16)} maxWidth={step} />
            {grow > 0.6 && <Label text={`${b.value}${s.unit ?? ''}`} position={[0, h + 0.25, 0]} size={0.19} color={lit ? '#15803d' : '#475569'} />}
          </group>
        );
      })}
    </group>
  );
}

/* ---------- timeline ---------- */
function Timeline({ s }: { s: Extract<Scene, { type: 'timeline' }> }) {
  const t = useSceneTime();
  const n = s.events.length;
  const step = 8.4 / Math.max(1, n);
  const w = Math.min(2.18, step * 1.65);
  const xs = s.events.map((_, k) => -4.2 + step / 2 + k * step);
  const shown = s.events.map((_, k) => appear(t, k, 6 / Math.max(n, 1) * 0.8, 0.3));
  const lastIdx = shown.reduce((m, o, k) => (o > 0.5 ? k : m), -1);
  // the glowing "time so far" line runs from the left edge to the newest event
  const headX = lastIdx < 0 ? -4.5 : lerp(lastIdx > 0 ? xs[lastIdx - 1] : -4.5, xs[lastIdx], Math.min(1, shown[lastIdx] * 1.2));
  const fillLen = Math.max(0.001, headX + 4.5);
  const lastTone = lastIdx >= 0 ? (s.events[lastIdx].tone ?? 'neutral') : 'neutral';
  const headColor = lastTone === 'bad' ? '#ef4444' : lastTone === 'good' ? '#22c55e' : '#f59e0b';
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, -0.1]}><cylinderGeometry args={[0.03, 0.03, 9, 12]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[-4.5 + fillLen / 2, 0, -0.05]}>
        <cylinderGeometry args={[0.055, 0.055, fillLen, 12]} />
        <meshStandardMaterial color={headColor} emissive={headColor} emissiveIntensity={0.7} toneMapped={false} />
      </mesh>
      {lastIdx >= 0 && <Halo position={[headX, 0, 0.05]} color={headColor} size={1.1} strength={0.9} />}
      {lastIdx >= 0 && <PulseRing position={[xs[lastIdx], 0, 0.12]} color={headColor} radius={0.2} />}
      {s.events.map((e, k) => {
        const x = -4.2 + step / 2 + k * step;
        const up = k % 2 === 0;
        const o = appear(t, k, 6 / Math.max(n, 1) * 0.8, 0.3);
        const tone = e.tone ?? 'neutral';
        const color = TONE[tone] === '#e2e8f0' ? PALETTE[k % PALETTE.length] : TONE[tone];
        const has = Boolean(symbolFor(e.label));
        return (
          <group key={k}>
            <mesh position={[x, 0, 0]}>
              <sphereGeometry args={[0.13, 20, 20]} />
              <meshPhysicalMaterial color={o > 0.5 ? TONE_INK[tone] : '#cbd5e1'} emissive={TONE_INK[tone]} emissiveIntensity={o > 0.5 ? 0.35 : 0} clearcoat={1} roughness={0.2} />
            </mesh>
            {o > 0.05 && <mesh position={[x, up ? 0.3 : -0.3, -0.08]}><cylinderGeometry args={[0.018, 0.018, 0.4, 8]} /><meshStandardMaterial color={TONE_INK[tone]} transparent opacity={o * 0.8} /></mesh>}
            <SymBox
              layout="above"
              plate={has ? 0.78 : 0.95}
              position={[x, has ? (up ? 1.24 : -1.24) : (up ? 1.05 : -1.05), 0]}
              w={w}
              h={has ? 1.58 : 0.95}
              color={color}
              label={e.label}
              size={0.17}
              opacity={o}
              d={0.2}
            />
          </group>
        );
      })}
    </group>
  );
}

/* ---------- layers ---------- */
function Layers({ s }: { s: Extract<Scene, { type: 'layers' }> }) {
  const t = useSceneTime();
  const n = s.layers.length;
  const h = Math.min(0.85, (4.4 - (n - 1) * 0.05) / n);
  const totalH = n * h + (n - 1) * 0.05;
  const ys = s.layers.map((_, k) => totalH / 2 - h / 2 - k * (h + 0.05));
  const down = seg(t, 1.8, s.roundtrip ? 4.2 : 6) * (n - 1);
  const up = s.roundtrip ? seg(t, 4.6, 6.8) * (n - 1) : 0;
  const at = up > 0 ? n - 1 - up : down;
  const y = lerp(ys[Math.floor(at)], ys[Math.min(n - 1, Math.floor(at) + 1)], at - Math.floor(at));
  const moving = (t > 1.8 && t < (s.roundtrip ? 6.8 : 6));
  return (
    <group position={[-0.6, 0, 0]}>
      {s.layers.map((l, k) => (
        <SymBox key={k} layout="side" position={[0, ys[k], 0]} w={5.6} h={h} color={l.color ?? PALETTE[k % PALETTE.length]} label={l.label} sub={h > 0.6 ? l.sub : undefined} size={0.21} glow={moving ? Math.max(0, 1 - Math.abs(at - k) * 1.6) : 0} opacity={appear(t, k, 0.2)} d={1.1} />
      ))}
      {moving && <Packet position={[3.4, y, 0.4]} label={up > 0 ? (s.packet ? `${s.packet} ↑` : '↑') : (s.packet ? `${s.packet} ↓` : '↓')} />}
    </group>
  );
}

/* ---------- array ---------- */
function ArrayScene({ s }: { s: Extract<Scene, { type: 'array' }> }) {
  const t = useSceneTime();
  const n = s.values.length;
  const cell = Math.min(1.0, 8.6 / n);
  const x0 = -((n - 1) * cell) / 2;
  const order = s.values.map((_, k) => k);
  const swaps = s.swaps ?? [];
  const swapT = seg(t, 1.5, 6.5) * swaps.length;
  const done = Math.floor(swapT);
  for (let k = 0; k < Math.min(done, swaps.length); k++) { const [a, b] = swaps[k]; [order[a], order[b]] = [order[b], order[a]]; }
  const live = done < swaps.length && swapT > 0 ? swaps[done] : null;
  const f = ease(swapT - done);
  const slotOf = new Map(order.map((v, slot) => [v, slot]));
  return (
    <group position={[0, -0.2, 0]}>
      {s.values.map((v, vi) => {
        let slot = slotOf.get(vi)!;
        let lift = 0;
        let x = x0 + slot * cell;
        if (live && (slot === live[0] || slot === live[1])) {
          const other = slot === live[0] ? live[1] : live[0];
          x = lerp(x0 + slot * cell, x0 + other * cell, f);
          lift = Math.sin(f * Math.PI) * (slot === live[0] ? 1 : -1) * cell * 1.15;
        }
        const hi = s.highlight?.includes(slot);
        return <Box key={vi} position={[x, lift, 0]} w={cell - 0.08} h={cell - 0.08} color={hi && t > 1 ? '#86efac' : '#e0e7ff'} label={String(v)} size={Math.min(0.32, cell * 0.36)} opacity={appear(t, vi, 0.06)} d={cell - 0.08} />;
      })}
      {s.values.map((_, k) => <Label key={k} text={String(k)} position={[x0 + k * cell, -cell / 2 - 0.25, 0]} size={0.15} color="#94a3b8" />)}
      {(s.pointers ?? []).map((p, pi) => {
        const steps = Math.max(1, p.path.length);
        const pos = seg(t, 1.2, 6.6) * (steps - 1);
        const i = Math.floor(pos), fr = ease(pos - i);
        const idx = lerp(p.path[i] ?? 0, p.path[Math.min(steps - 1, i + 1)] ?? 0, fr);
        const above = pi % 2 === 0;
        const y = above ? cell / 2 + 0.55 : -cell / 2 - 0.75;
        const color = p.color ?? (pi === 0 ? '#2563eb' : '#db2777');
        return (
          <group key={p.name} position={[x0 + idx * cell, y, 0.3]}>
            <mesh rotation={[0, 0, above ? Math.PI : 0]} position={[0, above ? -0.2 : 0.2, 0]}><coneGeometry args={[0.13, 0.3, 12]} /><meshStandardMaterial color={color} /></mesh>
            <Label text={p.name} position={[0, above ? 0.12 : -0.12, 0]} size={0.2} color={color} />
          </group>
        );
      })}
    </group>
  );
}

/* ---------- tree ---------- */
function Tree({ s }: { s: Extract<Scene, { type: 'tree' }> }) {
  const t = useSceneTime();
  const kids = new Map<string, string[]>();
  s.nodes.forEach((n) => { if (n.parent) kids.set(n.parent, [...(kids.get(n.parent) ?? []), n.id]); });
  const root = s.nodes.find((n) => !n.parent)?.id;
  const pos = new Map<string, V3>();
  let leaf = 0;
  const depthOf = new Map<string, number>();
  const walk = (id: string, d: number) => {
    depthOf.set(id, d);
    const c = kids.get(id) ?? [];
    if (!c.length) { pos.set(id, [leaf++, -d, 0]); return; }
    c.forEach((k) => walk(k, d + 1));
    const xs = c.map((k) => pos.get(k)![0]);
    pos.set(id, [(Math.min(...xs) + Math.max(...xs)) / 2, -d, 0]);
  };
  if (root) walk(root, 0);
  const maxD = Math.max(0, ...depthOf.values());
  const sx = Math.min(1.4, 8.4 / Math.max(1, leaf - 1 || 1));
  const sy = Math.min(1.2, 4.2 / Math.max(1, maxD));
  const nodeR = Math.min(0.34, sx * 0.4, sy * 0.4);
  const P = (id: string): V3 => { const p = pos.get(id)!; return [(p[0] - (leaf - 1) / 2) * sx, 2 + p[1] * sy, 0]; };
  const path = s.path ?? [];
  const lit = Math.floor(seg(t, 1.5, 6.5) * path.length + (t > 1.5 ? 0.999 : 0));
  const on = new Set(path.slice(0, lit));
  return (
    <group position={[0, -0.1, 0]}>
      {s.nodes.filter((n) => n.parent).map((n) => {
        const a = P(n.parent!), b = P(n.id);
        return <QuadraticBezierLine key={n.id} start={a} end={b} mid={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]} color={on.has(n.id) && on.has(n.parent!) ? '#16a34a' : '#94a3b8'} lineWidth={on.has(n.id) && on.has(n.parent!) ? 4 : 2} />;
      })}
      {s.nodes.map((n, k) => {
        const p = P(n.id);
        return (
          <group key={n.id} position={p} scale={0.5 + 0.5 * appear(t, depthOf.get(n.id) ?? k, 0.3)}>
            <mesh><sphereGeometry args={[nodeR, 24, 24]} /><meshStandardMaterial color={on.has(n.id) ? '#22c55e' : '#c7d2fe'} emissive={on.has(n.id) ? '#22c55e' : '#000'} emissiveIntensity={on.has(n.id) ? 0.35 : 0} /></mesh>
            <Text font={FONT} position={[0, 0, nodeR + 0.02]} fontSize={nodeR * 0.72} color={INK} anchorX="center" anchorY="middle">{n.label}</Text>
          </group>
        );
      })}
    </group>
  );
}

/* ---------- cards ---------- */
function Cards({ s }: { s: Extract<Scene, { type: 'cards' }> }) {
  const t = useSceneTime();
  const cards = s.cards.slice(0, 6);
  const cols = cards.length <= 3 ? cards.length : Math.ceil(cards.length / 2);
  const rows = Math.ceil(cards.length / cols);
  const w = Math.min(2.8, 8.6 / cols - 0.25), h = rows > 1 ? 1.75 : 2.3;
  return (
    <group>
      {cards.map((c, k) => {
        const r = Math.floor(k / cols), col = k % cols;
        const x = (col - (cols - 1) / 2) * (w + 0.25);
        const y = rows > 1 ? (r === 0 ? 1.05 : -1.05) : 0;
        const o = appear(t, k, 0.7, 0.3);
        const tone = c.tone ?? 'neutral';
        const color = tone === 'neutral' ? PALETTE[k % PALETTE.length] : TONE[tone];
        const kind = symbolFor(c.title, c.text);
        const side = Boolean(kind && rows > 1);
        const titleY = side && !c.text ? 0 : h / 2 - (side ? 0.34 : 0.35);
        return (
          <group key={k} position={[x, lerp(y + 0.35, y, o), 0]}>
            <RoundedBox args={[w, h, 0.18]} radius={0.1}><meshStandardMaterial color={color} transparent opacity={o} /></RoundedBox>
            {kind && o > 0.01 && (
              <group position={side ? [-w / 2 + 0.3, titleY, 0.22] : [0, h / 2 + 0.65 * 0.52, 0.1]} scale={o}>
                <Symbol3D kind={kind} color={color} scale={side ? 0.42 : 0.65} />
              </group>
            )}
            <Text font={FONT} position={[side ? 0.26 : 0, titleY, 0.1]} fontSize={side ? 0.195 : 0.22} color={INK} anchorX="center" anchorY="middle" maxWidth={side ? w - 0.76 : w - 0.2} textAlign="center" fillOpacity={o}>{c.title}</Text>
            {c.text && <Text font={FONT} position={[0, side ? -0.28 : -0.18, 0.1]} fontSize={side ? 0.16 : 0.165} color="#334155" anchorX="center" anchorY="middle" maxWidth={w - 0.25} textAlign="center" fillOpacity={o}>{c.text}</Text>}
          </group>
        );
      })}
    </group>
  );
}

/* ---------- grid ---------- */
function Grid({ s }: { s: Extract<Scene, { type: 'grid' }> }) {
  const t = useSceneTime();
  const R = Math.min(8, s.rows), C = Math.min(8, s.cols);
  const cell = Math.min(0.75, 7.4 / C, 4.2 / R);
  const x0 = -((C - 1) * cell) / 2 + 0.3, y0 = ((R - 1) * cell) / 2 - 0.1;
  const order = s.order ?? s.cells.map((c) => [c.r, c.c] as [number, number]);
  const shown = Math.floor(seg(t, 0.8, 6.4) * order.length + 0.999);
  const filled = new Set(order.slice(0, shown).map(([r, c]) => `${r},${c}`));
  const latest = order[shown - 1];
  const label = new Map(s.cells.map((c) => [`${c.r},${c.c}`, c.label]));
  return (
    <group>
      {Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => {
        const key = `${r},${c}`;
        const on = filled.has(key);
        const now = latest && latest[0] === r && latest[1] === c;
        return (
          <group key={key} position={[x0 + c * cell, y0 - r * cell, 0]}>
            <mesh><boxGeometry args={[cell - 0.05, cell - 0.05, 0.12]} /><meshStandardMaterial color={now ? '#fbbf24' : on ? '#bbf7d0' : '#f1f5f9'} /></mesh>
            {on && label.get(key) && <Text font={FONT} position={[0, 0, 0.07]} fontSize={Math.min(0.24, cell * 0.36)} color={INK} anchorX="center" anchorY="middle">{label.get(key)!}</Text>}
          </group>
        );
      }))}
      {(s.colLabels ?? []).slice(0, C).map((l, c) => <Label key={'c' + c} text={l} position={[x0 + c * cell, y0 + cell * 0.75, 0]} size={0.17} color="#475569" />)}
      {(s.rowLabels ?? []).slice(0, R).map((l, r) => <Label key={'r' + r} text={l} position={[x0 - cell * 0.9, y0 - r * cell, 0]} size={0.17} color="#475569" />)}
    </group>
  );
}

export function SceneView({ scene }: { scene: Scene }) {
  switch (scene.type) {
    case 'flow': return <Flow s={scene} />;
    case 'network': return <Network s={scene} />;
    case 'stack': return <Stack s={scene} />;
    case 'compare': return <Compare s={scene} />;
    case 'bars': return <Bars s={scene} />;
    case 'timeline': return <Timeline s={scene} />;
    case 'layers': return <Layers s={scene} />;
    case 'array': return <ArrayScene s={scene} />;
    case 'tree': return <Tree s={scene} />;
    case 'cards': return <Cards s={scene} />;
    case 'grid': return <Grid s={scene} />;
    default: return null;
  }
}
