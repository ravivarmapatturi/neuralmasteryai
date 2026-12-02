import { Billboard, RoundedBox, Text } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';

const INK = '#1f2937';

export function Label({ children, position, size = 0.26, color = INK }: { children: string; position: [number, number, number]; size?: number; color?: string }) {
  return (
    <Billboard position={position}>
      <Text font={FONT} fontSize={size} color={color} anchorX="center" anchorY="middle" outlineWidth={size * 0.06} outlineColor="#ffffff">
        {children}
      </Text>
    </Billboard>
  );
}

/** A labelled slab: one part of the prompt. */
export function Block({ x, y = 0, w, color, text, opacity = 1, h = 0.9, z = 0, textSize = 0.22 }: { x: number; y?: number; w: number; color: string; text: string; opacity?: number; h?: number; z?: number; textSize?: number }) {
  if (opacity <= 0.01 || w <= 0.01) return null;
  return (
    <group position={[x, y, z]}>
      <RoundedBox args={[w, h, 0.8]} radius={0.06}>
        <meshStandardMaterial color={color} transparent opacity={opacity} />
      </RoundedBox>
      {w > 0.5 && (
        <Text font={FONT} position={[0, 0, 0.41]} fontSize={textSize} color={INK} anchorX="center" anchorY="middle" maxWidth={w - 0.1} textAlign="center" fillOpacity={opacity}>
          {text}
        </Text>
      )}
    </group>
  );
}

export function ModelBox({ position, label = 'LLM', glow = 0 }: { position: [number, number, number]; label?: string; glow?: number }) {
  return (
    <group position={position}>
      <RoundedBox args={[1.8, 1.1, 1.1]} radius={0.1}>
        <meshStandardMaterial color="#e0e7ff" emissive="#6366f1" emissiveIntensity={glow * 0.45} />
      </RoundedBox>
      <Text font={FONT} position={[0, 0, 0.56]} fontSize={0.34} color="#3730a3" anchorX="center" anchorY="middle">{label}</Text>
    </group>
  );
}

export function Bubble({ position, text, color = '#dbeafe', ink = '#1e3a8a', w = 3, opacity = 1 }: { position: [number, number, number]; text: string; color?: string; ink?: string; w?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <group position={position}>
      <RoundedBox args={[w, 0.6, 0.12]} radius={0.12}>
        <meshStandardMaterial color={color} transparent opacity={opacity} />
      </RoundedBox>
      <Text font={FONT} position={[0, 0, 0.07]} fontSize={0.22} color={ink} anchorX="center" anchorY="middle" maxWidth={w - 0.2} fillOpacity={opacity}>{text}</Text>
    </group>
  );
}

/* ---------- 1. every call starts blank ---------- */
function ForgetScene() {
  const t = useSceneTime();
  const a = seg(t, 0.3, 1.2), b = seg(t, 1.6, 2.5), c = seg(t, 3.4, 4.3), d = seg(t, 4.8, 5.7);
  const wipe = ease(seg(t, 2.7, 3.2));
  return (
    <group>
      <Label position={[-3.2, 2.1, 0]} size={0.28} color="#475569">call 1</Label>
      <Label position={[3.2, 2.1, 0]} size={0.28} color="#475569">call 2 (a new request)</Label>
      <mesh position={[0, 0, -0.3]}><boxGeometry args={[0.04, 4.4, 0.04]} /><meshBasicMaterial color="#cbd5e1" /></mesh>
      <Bubble position={[-3.2, 1.3, 0]} text="Hi, I'm Asha." opacity={a} />
      <ModelBox position={[-3.2, 0, 0]} glow={b * (1 - b) * 4} />
      <Bubble position={[-3.2, -1.3, 0]} text="Nice to meet you, Asha!" color="#dcfce7" ink="#14532d" opacity={b} />
      <group position={[0, -2.1, 0]} scale={1 - wipe * 0.3}>
        <Label position={[0, 0, 0]} size={0.24} color={wipe > 0.5 ? '#b91c1c' : '#475569'}>{wipe > 0.5 ? 'nothing is kept between calls' : 'the call ends…'}</Label>
      </group>
      <Bubble position={[3.2, 1.3, 0]} text="What's my name?" opacity={c} />
      <ModelBox position={[3.2, 0, 0]} glow={d * (1 - d) * 4} />
      <Bubble position={[3.2, -1.3, 0]} text="Sorry, I don't know your name." color="#fee2e2" ink="#991b1b" w={3.6} opacity={d} />
    </group>
  );
}

/* ---------- 2. what fills the window ---------- */
const PARTS = [
  { text: 'system prompt', w: 1.1, color: '#c4b5fd' },
  { text: 'tool list', w: 1.0, color: '#fcd34d' },
  { text: 'retrieved docs', w: 2.2, color: '#93c5fd' },
  { text: 'chat history', w: 2.0, color: '#f9a8d4' },
  { text: 'your message', w: 0.9, color: '#86efac' },
];
export const TRAY = 9;
export function Tray({ label = 'context window: 128,000 tokens', fill }: { label?: string; fill?: number }) {
  return (
    <group>
      <mesh position={[0, -0.55, 0]}>
        <boxGeometry args={[TRAY + 0.3, 0.12, 1.2]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      <mesh position={[0, 0, -0.5]}>
        <boxGeometry args={[TRAY + 0.3, 1.25, 0.06]} />
        <meshStandardMaterial color="#e2e8f0" transparent opacity={0.7} />
      </mesh>
      <Label position={[0, 1.0, 0]} size={0.26} color="#334155">{label}</Label>
      {fill !== undefined && <Label position={[0, -1.05, 0.5]} size={0.24} color={fill > 1 ? '#b91c1c' : '#475569'}>{`${Math.round(fill * 100)}% full`}</Label>}
    </group>
  );
}
function FillScene() {
  const t = useSceneTime();
  let x = -TRAY / 2;
  const placed = PARTS.map((p) => { const cx = x + p.w / 2; x += p.w + 0.05; return { ...p, cx }; });
  const answerW = TRAY / 2 - x;
  const ans = ease(seg(t, 5.2, 6));
  return (
    <group position={[0, 0.2, 0]}>
      <Tray />
      {placed.map((p, k) => {
        const s = ease(seg(t, 0.4 + k * 0.9, 1.2 + k * 0.9));
        return <Block key={p.text} x={lerp(p.cx, p.cx, s)} y={lerp(2.6, 0, s)} w={p.w} color={p.color} text={p.text} opacity={s} />;
      })}
      {ans > 0 && (
        <group>
          <mesh position={[x + answerW / 2 - 0.02, 0, 0]}>
            <boxGeometry args={[answerW * ans, 0.9, 0.8]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.6} />
          </mesh>
          <Label position={[Math.min(x + answerW / 2, 2.6), -1.05, 0.5]} size={0.22} color="#15803d">room left for the answer</Label>
        </group>
      )}
    </group>
  );
}

/* ---------- 3. every turn the whole history is sent again ---------- */
function GrowScene() {
  const t = useSceneTime();
  const turns = [0, 1, 2, 3];
  return (
    <group position={[0, -0.2, 0]}>
      {turns.map((n) => {
        const show = ease(seg(t, 0.4 + n * 1.5, 1.4 + n * 1.5));
        if (show <= 0) return null;
        const x = -3.6 + n * 2.4;
        const msgs = n + 1;
        return (
          <group key={n} position={[x, 0, 0]}>
            <Label position={[0, 2.3, 0]} size={0.24} color="#475569">{`request ${n + 1}`}</Label>
            <Block x={0} y={-1.6} w={1.8} h={0.5} color="#c4b5fd" text="system prompt" opacity={show} textSize={0.18} />
            {Array.from({ length: msgs }, (_, k) => (
              <Block key={k} x={0} y={-1.05 + k * 0.55 * show} w={1.8} h={0.5} color={k === msgs - 1 ? '#86efac' : '#f9a8d4'} text={k === msgs - 1 ? 'new message' : `turn ${k + 1}`} opacity={show} textSize={0.18} />
            ))}
            <Label position={[0, -2.2, 0.5]} size={0.22}>{`${(600 + n * 450).toLocaleString()} tokens`}</Label>
          </group>
        );
      })}
    </group>
  );
}

/* ---------- 4. the window overflows ---------- */
function OverflowScene() {
  const t = useSceneTime();
  const W = 1.45;
  const arrived = Math.min(9, Math.floor(seg(t, 0.4, 7.4) * 9.999));
  const slots = 6;
  const first = Math.max(0, arrived - slots);
  const blocks = Array.from({ length: arrived }, (_, k) => k);
  return (
    <group position={[0, 0.2, 0]}>
      <Tray label="context window (small, to see it fill up)" fill={Math.min(arrived, slots) / slots} />
      {blocks.map((k) => {
        const pos = k - first;
        const out = k < first;
        const x = -TRAY / 2 + W / 2 + pos * (W + 0.05);
        const text = k === 0 ? 'My name is Asha' : `turn ${k + 1}`;
        return (
          <Block key={k} x={out ? -3.2 + (k % 3) * 0.25 : x} y={out ? -1.75 - (k % 3) * 0.12 : 0} z={out ? 0.6 + k * 0.05 : 0} w={W} color={k === 0 ? '#fca5a5' : k === arrived - 1 ? '#86efac' : '#f9a8d4'} text={text} opacity={out ? 0.5 : 1} textSize={0.19} />
        );
      })}
      {first > 0 && <Label position={[1.2, -1.75, 0.6]} size={0.24} color="#b91c1c">← oldest turns fall out: the model can no longer see them</Label>}
    </group>
  );
}

/* ---------- 5. lost in the middle ---------- */
function MiddleScene() {
  const t = useSceneTime();
  const n = 11;
  const grow = ease(seg(t, 0.6, 2.6));
  const mark = ease(seg(t, 3.2, 4.2));
  return (
    <group position={[0, -1.4, 0]}>
      <mesh position={[0, -0.06, 0]}><boxGeometry args={[8.4, 0.1, 1.4]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      {Array.from({ length: n }, (_, k) => {
        const u = k / (n - 1);
        const recall = 0.45 + 0.5 * Math.pow(2 * u - 1, 2);
        const h = Math.max(0.03, recall * 3 * grow);
        const isFact = k === 5;
        return (
          <group key={k} position={[-3.75 + k * 0.75, 0, 0]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.55, h, 0.55]} />
              <meshStandardMaterial color={isFact && mark > 0.5 ? '#f87171' : u < 0.2 || u > 0.8 ? '#4ade80' : '#a5b4fc'} />
            </mesh>
            {isFact && mark > 0.5 && <Label position={[0, h + 0.45, 0]} size={0.22} color="#b91c1c">key fact here</Label>}
          </group>
        );
      })}
      <Label position={[-3.6, -0.45, 0.6]} size={0.22}>start of prompt</Label>
      <Label position={[3.6, -0.45, 0.6]} size={0.22}>end of prompt</Label>
      <Label position={[0, 3.6, 0]} size={0.24} color="#475569">how often the model uses a fact, by where it sits</Label>
    </group>
  );
}

/* ---------- 6. compress: summary + recent turns ---------- */
function CompressScene() {
  const t = useSceneTime();
  const squeeze = ease(seg(t, 1.5, 3.5));
  const W = 1.3;
  return (
    <group position={[0, 0.2, 0]}>
      <Tray label="context window" />
      {Array.from({ length: 6 }, (_, k) => {
        const old = k < 4;
        const x0 = -TRAY / 2 + W / 2 + k * (W + 0.05);
        if (old) {
          const x = lerp(x0, -TRAY / 2 + 1.0, squeeze);
          return <Block key={k} x={x} w={lerp(W, 0.3, squeeze)} color="#f9a8d4" text={`turn ${k + 1}`} opacity={1 - squeeze * 0.9} textSize={0.19} />;
        }
        const x = lerp(x0, -TRAY / 2 + 2.2 + (k - 4) * (W + 0.05) + W / 2, squeeze);
        return <Block key={k} x={x} w={W} color={k === 5 ? '#86efac' : '#f9a8d4'} text={k === 5 ? 'new message' : `turn ${k + 1}`} textSize={0.19} />;
      })}
      {squeeze > 0.6 && <Block x={-TRAY / 2 + 1.0} w={1.9} color="#fde68a" text="summary of turns 1-4" opacity={seg(squeeze, 0.6, 1)} textSize={0.19} />}
      {squeeze > 0.9 && <Label position={[2.4, -1.05, 0.5]} size={0.24} color="#15803d">free space again</Label>}
    </group>
  );
}

/* ---------- 7. prompt caching ---------- */
function CacheScene() {
  const t = useSceneTime();
  const second = ease(seg(t, 3, 3.8));
  const scan1 = seg(t, 0.6, 2.6);
  const scan2 = seg(t, 4.2, 4.9);
  const prefixW = 6.3;
  return (
    <group position={[0, 0.3, 0]}>
      <Tray label={second > 0.5 ? 'call 2: same start, new question' : 'call 1'} />
      <Block x={-TRAY / 2 + prefixW / 2} w={prefixW} color={second > 0.5 ? '#bbf7d0' : '#c4b5fd'} text={second > 0.5 ? 'same system prompt + docs (cached, reused)' : 'system prompt + docs (long, never changes)'} />
      <Block x={-TRAY / 2 + prefixW + 0.75} w={1.35} color="#86efac" text={second > 0.5 ? 'question 2' : 'question 1'} textSize={0.2} />
      {/* scan bar: shows how much the model has to process */}
      {second < 0.5 && scan1 > 0 && scan1 < 1 && (
        <mesh position={[-TRAY / 2 + scan1 * (prefixW + 1.4), 0, 0.5]}><boxGeometry args={[0.08, 1.1, 0.1]} /><meshBasicMaterial color="#ef4444" /></mesh>
      )}
      {second > 0.5 && scan2 > 0 && scan2 < 1 && (
        <mesh position={[-TRAY / 2 + prefixW + scan2 * 1.4, 0, 0.5]}><boxGeometry args={[0.08, 1.1, 0.1]} /><meshBasicMaterial color="#ef4444" /></mesh>
      )}
      <Label position={[0, -1.55, 0.6]} size={0.26} color={second > 0.5 ? '#15803d' : '#475569'}>
        {second > 0.5 ? 'only the new part is processed: faster and much cheaper' : 'the model reads every token: slow and costly'}
      </Label>
    </group>
  );
}

/* ---------- 8. context engineering ---------- */
const BUDGET = [
  { text: 'rules', share: 0.1, color: '#c4b5fd', tip: 'short and clear' },
  { text: 'tools', share: 0.1, color: '#fcd34d', tip: 'only the ones needed' },
  { text: 'retrieved facts', share: 0.3, color: '#93c5fd', tip: 'best chunks first' },
  { text: 'history + summary', share: 0.22, color: '#f9a8d4', tip: 'summarise old turns' },
  { text: 'question', share: 0.08, color: '#86efac', tip: 'at the end' },
  { text: 'answer room', share: 0.2, color: '#ffffff', tip: 'leave space' },
];
function BudgetScene() {
  const t = useSceneTime();
  let x = -TRAY / 2;
  return (
    <group position={[0, 0.3, 0]}>
      <Tray label="a well-packed context window" />
      {BUDGET.map((b, k) => {
        const w = b.share * TRAY - 0.05;
        const cx = x + w / 2;
        x += w + 0.05;
        const s = ease(seg(t, 0.3 + k * 0.6, 1 + k * 0.6));
        return (
          <group key={b.text}>
            <Block x={cx} y={lerp(2.4, 0, s)} w={w} color={b.color} text={b.text} opacity={s} textSize={0.18} />
            {s > 0.9 && <Label position={[cx, [-1.1, -1.5, -1.9][k % 3], 0.5]} size={0.2} color="#475569">{b.tip}</Label>}
          </group>
        );
      })}
    </group>
  );
}

/* ---------- interactive budget calculator (extra tab) ---------- */
export function BudgetCalculator() {
  const [windowK, setWindowK] = useState(32);
  const [turns, setTurns] = useState(10);
  const [docs, setDocs] = useState(4000);
  const parts = [
    { label: 'system prompt', tokens: 800, color: '#c4b5fd' },
    { label: 'retrieved docs', tokens: docs, color: '#93c5fd' },
    { label: `chat history (${turns} turns)`, tokens: turns * 450, color: '#f9a8d4' },
    { label: 'your message', tokens: 150, color: '#86efac' },
    { label: 'answer room', tokens: 1000, color: '#e2e8f0' },
  ];
  const total = parts.reduce((a, p) => a + p.tokens, 0);
  const cap = windowK * 1000;
  const over = total - cap;
  return (
    <div className="lsn-calc">
      <label className="m3d-range">Window size
        <select value={windowK} onChange={(e) => setWindowK(Number(e.target.value))}>
          {[8, 32, 128, 200].map((k) => <option key={k} value={k}>{k}k tokens</option>)}
        </select>
      </label>
      <label className="m3d-range">Chat turns <b>{turns}</b>
        <input type="range" min={0} max={200} value={turns} onChange={(e) => setTurns(Number(e.target.value))} />
      </label>
      <label className="m3d-range">Retrieved docs <b>{docs.toLocaleString()}</b> tokens
        <input type="range" min={0} max={60000} step={1000} value={docs} onChange={(e) => setDocs(Number(e.target.value))} />
      </label>
      <div className="lsn-calc__bar" aria-label="Window usage">
        {parts.map((p) => (
          <span key={p.label} title={`${p.label}: ${p.tokens.toLocaleString()} tokens`} style={{ width: `${Math.min(100, (p.tokens / Math.max(total, cap)) * 100)}%`, background: p.color }} />
        ))}
        <i style={{ left: `${(cap / Math.max(total, cap)) * 100}%` }} />
      </div>
      <p className={over > 0 ? 'lsn-calc__bad' : 'lsn-calc__ok'}>
        {total.toLocaleString()} of {cap.toLocaleString()} tokens.{' '}
        {over > 0 ? `Too big by ${over.toLocaleString()} tokens: the oldest turns would be cut, or the request fails.` : `It fits, with ${(-over).toLocaleString()} tokens to spare.`}
      </p>
      <ul className="lsn-calc__legend">
        {parts.map((p) => <li key={p.label}><span style={{ background: p.color }} />{p.label}: {p.tokens.toLocaleString()}</li>)}
      </ul>
    </div>
  );
}

export const ForgetMovie = () => (
  <Movie3D duration={6.2} camera={[0, 0.4, 10]} caption={(t) => (t < 3 ? 'Call 1: you tell the model your name' : 'Call 2: a brand new request. The model has no idea who you are')}>
    <ForgetScene />
  </Movie3D>
);
export const FillMovie = () => (
  <Movie3D duration={6.5} camera={[0, 1.2, 10]} caption={(t) => (t < 5.2 ? 'Everything the model will see goes into one window' : 'Whatever is left is room for the answer')}>
    <FillScene />
  </Movie3D>
);
export const GrowMovie = () => (
  <Movie3D duration={6.8} camera={[0, 0.6, 10]} caption={() => 'Each new request sends the whole conversation again, so it keeps getting longer'}>
    <GrowScene />
  </Movie3D>
);
export const OverflowMovie = () => (
  <Movie3D duration={8} camera={[0, 0.8, 10]} caption={(t) => (t < 5.5 ? 'New turns keep arriving…' : 'The window is full: the oldest turns are cut off, including your name')}>
    <OverflowScene />
  </Movie3D>
);
export const MiddleMovie = () => (
  <Movie3D duration={5} camera={[0, 1.4, 10]} caption={(t) => (t < 3.2 ? 'Models use the start and the end of a long prompt best' : 'A fact buried in the middle is the easiest to miss')}>
    <MiddleScene />
  </Movie3D>
);
export const CompressMovie = () => (
  <Movie3D duration={5} camera={[0, 0.8, 10]} caption={(t) => (t < 1.5 ? 'The window is nearly full' : 'Old turns are squeezed into a short summary; recent turns stay word for word')}>
    <CompressScene />
  </Movie3D>
);
export const CacheMovie = () => (
  <Movie3D duration={5.5} camera={[0, 0.8, 10]} caption={(t) => (t < 3 ? 'The first call processes everything' : 'The next call reuses the cached start')}>
    <CacheScene />
  </Movie3D>
);
export const BudgetMovie = () => (
  <Movie3D duration={5} camera={[0, 0.8, 10]} caption={() => 'Context engineering: choosing what goes in, in what order, and how much'}>
    <BudgetScene />
  </Movie3D>
);
