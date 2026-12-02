import { Billboard, QuadraticBezierLine, RoundedBox, Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import type { Mesh } from 'three';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';

/* ---------- shared bits ---------- */
const TOKENS = ['The', ' capital', ' of', ' France', ' is'];
const IDS = [791, 6864, 315, 9822, 374];
const TCOL = ['#60a5fa', '#34d399', '#fbbf24', '#f472b6', '#a78bfa'];
const INK = '#1f2937';

function Label({ children, position, size = 0.28, color = INK, anchorX = 'center' as const }: { children: string; position: [number, number, number]; size?: number; color?: string; anchorX?: 'center' | 'left' | 'right' }) {
  return (
    <Billboard position={position}>
      <Text font={FONT} fontSize={size} color={color} anchorX={anchorX} anchorY="middle" outlineWidth={size * 0.06} outlineColor="#ffffff">
        {children}
      </Text>
    </Billboard>
  );
}

function Cube({ position, color, front, back, size = 1, rotY = 0, opacity = 1, scale = 1, glow = 0 }: { position: [number, number, number]; color: string; front: string; back?: string; size?: number; rotY?: number; opacity?: number; scale?: number; glow?: number }) {
  if (scale <= 0.001 || opacity <= 0.001) return null;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <RoundedBox args={[size * 1.25, size, size]} radius={0.09} smoothness={3}>
        <meshStandardMaterial color={color} transparent opacity={opacity} emissive={color} emissiveIntensity={glow} roughness={0.45} />
      </RoundedBox>
      <Text font={FONT} position={[0, 0, size / 2 + 0.01]} fontSize={size * 0.32} color={INK} anchorX="center" anchorY="middle" fillOpacity={opacity}>
        {front.trim()}
      </Text>
      {back && (
        <Text font={FONT} position={[0, 0, -size / 2 - 0.01]} rotation={[0, Math.PI, 0]} fontSize={size * 0.32} color={INK} anchorX="center" anchorY="middle" fillOpacity={opacity}>
          {back}
        </Text>
      )}
    </group>
  );
}

function Server({ position, glow = 0, label = 'LLM on GPUs' }: { position: [number, number, number]; glow?: number; label?: string }) {
  const t = useSceneTime();
  return (
    <group position={position}>
      <RoundedBox args={[1.6, 2.8, 1.3]} radius={0.08}>
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </RoundedBox>
      {[0, 1, 2, 3, 4].map((k) => (
        <group key={k} position={[0, 1.05 - k * 0.52, 0.66]}>
          <mesh>
            <boxGeometry args={[1.3, 0.36, 0.02]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          {[0, 1, 2].map((j) => {
            const on = Math.sin(t * 9 + k * 1.7 + j * 2.3) > 0.2 - glow;
            return (
              <mesh key={j} position={[-0.45 + j * 0.16, 0, 0.02]}>
                <sphereGeometry args={[0.045, 12, 12]} />
                <meshStandardMaterial color={on ? '#22c55e' : '#14532d'} emissive={on ? '#22c55e' : '#000'} emissiveIntensity={on ? 1.2 : 0} />
              </mesh>
            );
          })}
        </group>
      ))}
      <mesh position={[0, 0, 0]} scale={1 + glow * 0.04}>
        <boxGeometry args={[1.75, 2.95, 1.45]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={glow * 0.18} />
      </mesh>
      <Label position={[0, -1.85, 0]} size={0.26}>{label}</Label>
    </group>
  );
}

/* ---------- 1. the prompt travels ---------- */
function PromptScene() {
  const t = useSceneTime();
  const arrive = seg(t, 4.2, 5);
  return (
    <group>
      {/* laptop */}
      <group position={[-3.3, -0.6, 0]}>
        <RoundedBox args={[2.6, 0.12, 1.6]} radius={0.04}><meshStandardMaterial color="#cbd5e1" /></RoundedBox>
        <group position={[0, 0.85, -0.78]} rotation={[-0.18, 0, 0]}>
          <RoundedBox args={[2.6, 1.7, 0.08]} radius={0.04}><meshStandardMaterial color="#334155" /></RoundedBox>
          <mesh position={[0, 0, 0.05]}><planeGeometry args={[2.4, 1.5]} /><meshBasicMaterial color="#ffffff" /></mesh>
          <Text font={FONT} position={[-1.05, 0.45, 0.06]} fontSize={0.17} color="#64748b" anchorX="left">Chat</Text>
          <Text font={FONT} position={[-1.05, 0.05, 0.06]} fontSize={0.2} color={INK} anchorX="left" maxWidth={2.1}>
            {'The capital of France is'.slice(0, Math.floor(seg(t, 0.2, 1.4) * 24))}
          </Text>
        </group>
      </group>
      <Server position={[3.4, 0.3, 0]} glow={arrive} />
      {TOKENS.map((w, k) => {
        const p = ease(seg(t, 1.6 + k * 0.35, 3.6 + k * 0.35));
        if (p <= 0 || p >= 1) return null;
        const x = lerp(-3.1, 3.4, p), y = 0.5 + Math.sin(p * Math.PI) * 1.6;
        return <Cube key={k} position={[x, y, 0.6]} color={TCOL[k]} front={w} size={0.75} scale={1 - p * 0.35} />;
      })}
    </group>
  );
}

/* ---------- 2. text is cut into tokens ---------- */
const CH = [3, 8, 3, 7, 3];
function TokenizeScene() {
  const t = useSceneTime();
  const unit = 0.26, total = CH.reduce((a, b) => a + b, 0) * unit;
  const knives = seg(t, 1.2, 2.6);
  const apart = ease(seg(t, 2.8, 4.2));
  const flip = ease(seg(t, 4.6, 6));
  let acc = -total / 2;
  const slabs = CH.map((c, k) => {
    const w = c * unit, cx = acc + w / 2;
    acc += w;
    const tx = -4 + k * 2;
    return { w, cx, tx, k };
  });
  return (
    <group position={[0, 0.2, 0]}>
      {slabs.map(({ w, cx, tx, k }) => {
        const x = lerp(cx, tx, apart);
        const sx = lerp(w, 1.25, apart);
        return (
          <group key={k} position={[x, apart * (k % 2 ? 0.25 : -0.25), 0]} rotation={[0, flip * Math.PI, 0]}>
            <mesh scale={[sx, 1, 1]}>
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial color={apart > 0.05 ? TCOL[k] : '#e2e8f0'} roughness={0.5} />
            </mesh>
            <Text font={FONT} position={[0, 0, 0.51]} fontSize={0.34} color={INK} anchorX="center" anchorY="middle">{TOKENS[k].trim()}</Text>
            <Text font={FONT} position={[0, 0, -0.51]} rotation={[0, Math.PI, 0]} fontSize={0.34} color={INK} anchorX="center" anchorY="middle">{String(IDS[k])}</Text>
          </group>
        );
      })}
      {/* knives drop between pieces */}
      {knives > 0 && apart < 0.3 && slabs.slice(1).map(({ w, cx, k }) => {
        const x = cx - w / 2;
        const y = lerp(2.6, 0, ease(seg(knives, (k - 1) * 0.12, (k - 1) * 0.12 + 0.55)));
        return (
          <mesh key={k} position={[x, y, 0]}>
            <boxGeometry args={[0.04, 1.6, 1.3]} />
            <meshStandardMaterial color="#ef4444" transparent opacity={0.85} />
          </mesh>
        );
      })}
      {flip > 0.6 && slabs.map(({ tx, k }) => <Label key={k} position={[tx, -1.25, 0]} size={0.22} color="#475569">{`token ${k + 1}`}</Label>)}
    </group>
  );
}

/* ---------- 3. vectors climb through layers, attention links them ---------- */
const ATT_IS = [0.06, 0.38, 0.05, 0.41, 0.1];
const LAYERS = [-0.8, 0.45, 1.7];
function cellColor(k: number, j: number) {
  const hues = ['#93c5fd', '#6ee7b7', '#fcd34d', '#f9a8d4', '#c4b5fd', '#a5f3fc', '#fdba74'];
  return hues[(k * 3 + j * 5) % hues.length];
}
function TransformerScene() {
  const t = useSceneTime();
  const morph = ease(seg(t, 1.2, 2.6));
  const rise = ease(seg(t, 3, 9.5));
  const baseY = lerp(-2.4, 1.7, rise);
  const xs = TOKENS.map((_, k) => -3.2 + k * 1.6);
  return (
    <group position={[0, -1.1, 0]}>
      {LAYERS.map((y, n) => (
        <group key={n} position={[0, y, 0]}>
          <mesh>
            <boxGeometry args={[9, 0.1, 2.4]} />
            <meshStandardMaterial color="#818cf8" transparent opacity={0.16} />
          </mesh>
          <Label position={[-4.9, 0, 0]} size={0.22} anchorX="right" color="#4338ca">{n === 2 ? '… layer 32' : `layer ${n + 1}`}</Label>
        </group>
      ))}
      {xs.map((x, k) => (
        <group key={k} position={[x, baseY, 0]}>
          <Cube position={[0, 0, 0]} color={TCOL[k]} front={TOKENS[k]} size={0.7} scale={1 - morph} />
          {morph > 0 && [0, 1, 2, 3, 4, 5].map((j) => (
            <mesh key={j} position={[0, (j - 2.5) * 0.24 * morph, 0]} scale={morph}>
              <boxGeometry args={[0.55, 0.2, 0.55]} />
              <meshStandardMaterial color={cellColor(k, j)} />
            </mesh>
          ))}
          {morph > 0.5 && <Label position={[0, -0.95, 0.4]} size={0.24}>{TOKENS[k].trim()}</Label>}
        </group>
      ))}
      {LAYERS.map((ly, n) => {
        const near = 1 - Math.min(1, Math.abs(baseY - ly) / 0.9);
        if (near <= 0 || morph < 1) return null;
        return xs.slice(0, 4).map((x, k) => (
          <group key={`${n}-${k}`}>
            <QuadraticBezierLine start={[xs[4], ly + 0.8, 0.3]} end={[x, ly + 0.8, 0.3]} mid={[(xs[4] + x) / 2, ly + 0.8 + 0.5 + Math.abs(xs[4] - x) * 0.25, 0.3]} color="#7c3aed" lineWidth={2 + ATT_IS[k] * 22} transparent opacity={near} />
            {near > 0.6 && <Label position={[(xs[4] + x) / 2, ly + 0.8 + 0.42 + Math.abs(xs[4] - x) * 0.13, 0.35]} size={0.2} color="#6d28d9">{ATT_IS[k].toFixed(2)}</Label>}
          </group>
        ));
      })}
    </group>
  );
}

/* ---------- 4. scores become probabilities ---------- */
const CAND = ['Paris', 'the', 'a', 'located', 'Lyon'];
const PROB = [0.75, 0.1, 0.07, 0.06, 0.02];
function OutputScene() {
  const t = useSceneTime();
  const grow = ease(seg(t, 0.6, 2.6));
  const soft = ease(seg(t, 3, 4.4));
  const field = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ x: ((i * 37) % 70) / 70 * 9 - 4.5, z: -0.8 - ((i * 13) % 7) * 0.35, h: 0.15 + ((i * 29) % 10) / 22 })), []);
  return (
    <group position={[0, -1.2, 0]}>
      <mesh position={[0, -0.05, -0.5]}>
        <boxGeometry args={[10, 0.1, 3.6]} />
        <meshStandardMaterial color="#e2e8f0" />
      </mesh>
      {field.map((f, i) => {
        const h = Math.max(0.02, lerp(f.h * grow, 0.03, soft));
        return (
          <mesh key={i} position={[f.x, h / 2, f.z]}>
            <boxGeometry args={[0.1, h, 0.1]} />
            <meshStandardMaterial color="#94a3b8" />
          </mesh>
        );
      })}
      {CAND.map((c, k) => {
        const x = -3.2 + k * 1.6;
        const h = Math.max(0.03, lerp((1.6 - k * 0.25) * grow, PROB[k] * 4.2, soft));
        const win = k === 0 ? soft : 0;
        return (
          <group key={c} position={[x, 0, 0.6]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.8, h, 0.8]} />
              <meshStandardMaterial color={k === 0 ? (win > 0.5 ? '#22c55e' : '#a5b4fc') : '#a5b4fc'} emissive="#22c55e" emissiveIntensity={win * 0.5} />
            </mesh>
            <Label position={[0, -0.35, 0.5]} size={0.26}>{c}</Label>
            {soft > 0.3 && <Label position={[0, h + 0.3, 0]} size={0.26} color={k === 0 ? '#15803d' : '#475569'}>{PROB[k].toFixed(2)}</Label>}
            {soft <= 0.3 && grow > 0.5 && <Label position={[0, h + 0.3, 0]} size={0.22} color="#475569">{`score ${(4 - k * 0.6).toFixed(1)}`}</Label>}
          </group>
        );
      })}
    </group>
  );
}

/* ---------- 5. the generation loop ---------- */
const GEN = [' Paris', '.', ' It'];
function LoopScene() {
  const t = useSceneTime();
  const cycle = (k: number) => seg(t, 1 + k * 2.8, 3.8 + k * 2.8);
  const done = GEN.map((_, k) => cycle(k) >= 1).filter(Boolean).length;
  const live = GEN.findIndex((_, k) => cycle(k) > 0 && cycle(k) < 1);
  const think = live >= 0 ? Math.sin(cycle(live) * Math.PI) : 0;
  const row = [...TOKENS, ...GEN.slice(0, done)];
  const x0 = -(row.length + (live >= 0 ? 1 : 0) - 1) * 0.5;
  return (
    <group>
      <group position={[0, 1.0, 0]}>
        <RoundedBox args={[3.4, 1.4, 1.6]} radius={0.12}>
          <meshStandardMaterial color="#e0e7ff" emissive="#6366f1" emissiveIntensity={think * 0.5} transparent opacity={0.92} />
        </RoundedBox>
        <Text font={FONT} position={[0, 0.12, 0.81]} fontSize={0.42} color="#3730a3" anchorX="center">LLM</Text>
        <Text font={FONT} position={[0, -0.34, 0.81]} fontSize={0.2} color="#4338ca" anchorX="center">{`forward pass ${Math.min(done + (live >= 0 ? 1 : 0), 3)}`}</Text>
      </group>
      {row.map((w, k) => {
        const cached = live >= 0 ? true : done > 0 && k < row.length - 1;
        const isNew = live < 0 && done > 0 && k === row.length - 1;
        return <Cube key={k} position={[x0 + k, -1.3, 0]} size={0.8} color={cached ? '#e2e8f0' : isNew ? '#86efac' : TCOL[k % 5]} front={w} glow={isNew ? 0.3 : 0} />;
      })}
      {live >= 0 && (() => {
        const p = cycle(live);
        const fly = ease(seg(p, 0.45, 1));
        const sx = 0, sy = 1.0, ex = x0 + row.length, ey = -1.3;
        const x = lerp(sx, ex, fly), y = lerp(sy, ey, fly) + Math.sin(fly * Math.PI) * 1.4;
        return p > 0.45 ? <Cube position={[x, y, 0.4]} size={0.8} color="#86efac" front={GEN[live]} glow={0.4} /> : null;
      })()}
      {live >= 0 && cycle(live) < 0.45 && row.map((_, k) => (
        <QuadraticBezierLine key={k} start={[x0 + k, -0.85, 0]} end={[0, 0.6, 0]} mid={[(x0 + k) / 2, -0.1, 0.5]} color="#6366f1" lineWidth={1.5} transparent opacity={0.5} />
      ))}
      <Label position={[0, -2.35, 0]} size={0.22} color="#475569">grey = already processed (kept in the KV cache) · green = the new token</Label>
    </group>
  );
}

/* ---------- 6. temperature with a falling ball ---------- */
function softmax(z: number[], temp: number) {
  if (temp <= 0) { const m = z.indexOf(Math.max(...z)); return z.map((_, k) => (k === m ? 1 : 0)); }
  const e = z.map((v) => Math.exp(v / temp));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}
const LOGITS = [4.0, 2.0, 1.6, 1.4, 0.5];
function Ball({ target, startedAt, onLand }: { target: number; startedAt: number; onLand: () => void }) {
  const ref = useRef<Mesh>(null);
  const landed = useRef(false);
  useFrame(() => {
    const p = Math.min(1, (performance.now() - startedAt) / 1100);
    const x = lerp(0, -3.2 + target * 1.6, ease(p));
    const y = lerp(3.2, 0.3, p * p);
    ref.current?.position.set(x, y, 0.6);
    if (p >= 1 && !landed.current) { landed.current = true; onLand(); }
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.22, 24, 24]} />
      <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.6} />
    </mesh>
  );
}
function TemperatureScene({ temp, drop, onLand, landed }: { temp: number; drop: { target: number; at: number } | null; onLand: () => void; landed: number | null }) {
  const probs = softmax(LOGITS, temp);
  return (
    <group position={[0, -1.3, 0]}>
      <mesh position={[0, -0.05, 0]}><boxGeometry args={[9, 0.1, 2.4]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      {CAND.map((c, k) => {
        const h = Math.max(0.03, probs[k] * 4);
        const hit = landed === k;
        return (
          <group key={c} position={[-3.2 + k * 1.6, 0, 0]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.85, h, 0.85]} />
              <meshStandardMaterial color={hit ? '#f59e0b' : k === 0 ? '#22c55e' : '#a5b4fc'} emissive={hit ? '#f59e0b' : '#000'} emissiveIntensity={hit ? 0.5 : 0} />
            </mesh>
            <Label position={[0, -0.35, 0.6]} size={0.26}>{c}</Label>
            <Label position={[0, h + 0.3, 0]} size={0.24} color="#475569">{probs[k].toFixed(2)}</Label>
          </group>
        );
      })}
      {drop && <group position={[0, 1.6, 0]}><Ball key={drop.at} target={drop.target} startedAt={drop.at} onLand={onLand} /></group>}
    </group>
  );
}
export function TemperatureMovie() {
  const [temp, setTemp] = useState(1);
  const [drop, setDrop] = useState<{ target: number; at: number } | null>(null);
  const [landed, setLanded] = useState<number | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const sample = () => {
    const p = softmax(LOGITS, temp);
    let u = Math.random(), k = 0;
    while (k < p.length - 1 && u > p[k]) u -= p[k++];
    setLanded(null);
    setDrop({ target: k, at: performance.now() });
  };
  return (
    <Movie3D
      duration={1}
      camera={[0, 1.6, 9]}
      caption={() => (landed === null ? 'Drag the temperature, then drop a ball to pick the next word' : `The ball picked "${CAND[landed]}"`)}
      controls={
        <>
          <label className="m3d-range">
            Temperature <b>{temp.toFixed(1)}</b>
            <input type="range" min={0} max={2} step={0.1} value={temp} onChange={(e) => { setTemp(Number(e.target.value)); setLanded(null); }} />
          </label>
          <button type="button" className="lsn-btn" onClick={sample}>Drop a ball</button>
          {picks.length > 0 && <span className="lsn-stats">Picked so far: {picks.join(', ')}</span>}
        </>
      }
    >
      <TemperatureScene
        temp={temp}
        drop={drop}
        landed={landed}
        onLand={() => { if (drop) { setLanded(drop.target); setPicks((p) => [...p.slice(-7), CAND[drop.target]]); } }}
      />
    </Movie3D>
  );
}

/* ---------- 7. streaming to the screen ---------- */
const ANSWER = ['Paris', ' is', ' the', ' capital', ' of', ' France', '.'];
function StreamScene() {
  const t = useSceneTime();
  const lines = [[0, 1, 2, 3], [4, 5, 6]];
  const place = ANSWER.map(() => [0, 0] as [number, number]);
  lines.forEach((ids, li) => {
    const widths = ids.map((k) => ANSWER[k].trim().length * 0.17 + 0.22);
    const total = widths.reduce((a, b) => a + b, 0);
    let x = 2 - total / 2;
    ids.forEach((k, j) => { place[k] = [x, 0.25 - li * 0.6]; x += widths[j]; });
  });
  return (
    <group>
      <Server position={[-3.6, 0, 0]} />
      <group position={[2, 0.2, 0]}>
        <RoundedBox args={[5, 2.6, 0.12]} radius={0.06}><meshStandardMaterial color="#334155" /></RoundedBox>
        <mesh position={[0, 0, 0.07]}><planeGeometry args={[4.7, 2.3]} /><meshBasicMaterial color="#ffffff" /></mesh>
        <Text font={FONT} position={[2.1, 0.85, 0.09]} fontSize={0.2} color="#1e3a8a" anchorX="right">You: The capital of France is…</Text>
      </group>
      {ANSWER.map((w, k) => {
        const p = ease(seg(t, 1 + k * 0.55, 1.9 + k * 0.55));
        if (p <= 0) return null;
        const [ex, ey] = place[k];
        const x = lerp(-3.4, ex, p), y = lerp(0.8, ey, p) + Math.sin(p * Math.PI) * 1.2, z = lerp(0.6, 0.15, p);
        return (
          <Text key={k} font={FONT} position={[x, y, z]} fontSize={0.34} color={p < 1 ? '#7c3aed' : INK} anchorX="left" anchorY="middle">
            {w.trim()}
          </Text>
        );
      })}
    </group>
  );
}

/* ---------- 8. what a model alone cannot do ---------- */
const GAPS = [
  { pos: [-3.4, 1.5, 0] as [number, number, number], gap: 'no fresh knowledge', fix: 'RAG', color: '#60a5fa' },
  { pos: [3.4, 1.5, 0] as [number, number, number], gap: 'cannot act', fix: 'Tools + agents', color: '#f59e0b' },
  { pos: [-3.4, -1.5, 0] as [number, number, number], gap: 'forgets you', fix: 'Context + memory', color: '#ec4899' },
  { pos: [3.4, -1.5, 0] as [number, number, number], gap: 'can be wrong', fix: 'Grounding + evals', color: '#10b981' },
];
function LimitsScene() {
  const t = useSceneTime();
  return (
    <group>
      <RoundedBox args={[2.2, 1.4, 1.4]} radius={0.12}>
        <meshStandardMaterial color="#e0e7ff" />
      </RoundedBox>
      <Text font={FONT} position={[0, 0, 0.72]} fontSize={0.4} color="#3730a3" anchorX="center" anchorY="middle">LLM</Text>
      {GAPS.map((g, k) => {
        const show = ease(seg(t, 0.4 + k * 0.4, 1.2 + k * 0.4));
        const fix = ease(seg(t, 3 + k * 0.6, 4 + k * 0.6));
        const mid: [number, number, number] = [g.pos[0] / 2, g.pos[1] / 2 + 0.4, 0.3];
        return (
          <group key={k}>
            <QuadraticBezierLine start={[0, 0, 0]} end={g.pos} mid={mid} color={fix > 0.5 ? '#16a34a' : '#ef4444'} lineWidth={fix > 0.5 ? 5 : 2} dashed={fix < 0.5} dashScale={6} transparent opacity={show} />
            <group position={g.pos} scale={0.4 + show * 0.6}>
              <RoundedBox args={[2.8, 0.9, 0.6]} radius={0.1}>
                <meshStandardMaterial color={fix > 0.5 ? g.color : '#f1f5f9'} />
              </RoundedBox>
              <Text font={FONT} position={[0, 0, 0.31]} fontSize={0.26} color={INK} anchorX="center" anchorY="middle" maxWidth={2.6}>
                {fix > 0.5 ? g.fix : g.gap}
              </Text>
            </group>
            {fix <= 0.5 && show > 0.8 && <Label position={[mid[0], mid[1], 0.6]} size={0.4} color="#ef4444">✕</Label>}
          </group>
        );
      })}
    </group>
  );
}

/* ---------- exported movies ---------- */
export const PromptMovie = () => (
  <Movie3D duration={6} caption={(t) => (t < 1.5 ? 'You type a prompt' : t < 4.6 ? 'Your words travel to a model on a GPU server' : 'The model only works with numbers, so first the text must become numbers')}>
    <PromptScene />
  </Movie3D>
);
export const TokenizeMovie = () => (
  <Movie3D duration={7} camera={[0, 1.4, 8.5]} caption={(t) => (t < 1.2 ? 'One piece of text' : t < 2.8 ? 'The tokenizer cuts it into pieces' : t < 4.6 ? 'Each piece is a token' : 'Each token is really just a number, its id')}>
    <TokenizeScene />
  </Movie3D>
);
export const TransformerMovie = () => (
  <Movie3D duration={10} camera={[2.5, 2.4, 10]} caption={(t) => (t < 1.2 ? 'Five tokens go in' : t < 3 ? 'Each token becomes a vector: a column of numbers' : 'The vectors climb through the layers; in each one, "is" looks back at the earlier words')}>
    <TransformerScene />
  </Movie3D>
);
export const OutputMovie = () => (
  <Movie3D duration={5.5} camera={[0, 2.2, 9]} caption={(t) => (t < 2.8 ? 'The model gives a score to every token it knows (about 100,000)' : 'Softmax turns the scores into probabilities. "Paris" wins.')}>
    <OutputScene />
  </Movie3D>
);
export const LoopMovie = () => (
  <Movie3D duration={9.6} camera={[0, 0.6, 9.5]} caption={(t) => (t < 1 ? 'The prompt goes into the model' : 'Each pass adds one token to the end, then everything goes in again')}>
    <LoopScene />
  </Movie3D>
);
export const StreamMovie = () => (
  <Movie3D duration={6} camera={[0, 0.8, 9.5]} caption={(t) => (t < 1 ? 'Waiting for the first token…' : 'Each token is sent to your screen the moment it is picked')}>
    <StreamScene />
  </Movie3D>
);
export const LimitsMovie = () => (
  <Movie3D duration={6.5} camera={[0, 0.4, 10]} caption={(t) => (t < 3 ? 'On its own, a model has four big gaps' : 'AI engineering builds the parts that fill them')}>
    <LimitsScene />
  </Movie3D>
);
