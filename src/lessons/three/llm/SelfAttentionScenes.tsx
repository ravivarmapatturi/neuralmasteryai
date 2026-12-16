/**
 * Self-attention with real numbers. Toy model: 7 tokens, d_model = 4, d_k = 3.
 * The trained weights below are a small hand-made stand-in for what training would learn, so every
 * number stays readable; the "untrained" weights are random. Every score, weight and output is computed here.
 */
import { Line, QuadraticBezierLine, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Halo, PulseRing } from '../fx';
import { gaussFn, rng } from '../mech';

/* ---------- the numbers ---------- */
export const TOKENS = ['The', 'cat', 'ate', 'because', 'it', 'was', 'hungry'];
export const X: number[][] = [
  [0.1, 0.0, 0.0, 0.2],
  [1.0, 0.1, 0.0, 0.3],
  [0.1, 1.0, 0.0, 0.4],
  [0.0, 0.2, 0.1, 0.5],
  [0.2, 0.0, 1.0, 0.6],
  [0.0, 0.8, 0.1, 0.7],
  [0.3, 0.3, 0.0, 0.8],
];
export const WQ = [[0.3, 0.0, 0.1], [0.0, 1.0, 0.0], [2.0, 0.0, 0.0], [0.0, 0.0, 0.5]];
export const WK = [[2.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 0.2], [0.0, 0.3, 0.5]];
export const WV = [[1.0, 0.0, 0.2], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0], [0.1, 0.1, 0.1]];
const R0 = rng(3);
const randM = (r: number, c: number) => Array.from({ length: r }, () => Array.from({ length: c }, () => +(R0() * 0.6 - 0.3).toFixed(2)));
export const WQ0 = randM(4, 3), WK0 = randM(4, 3);

export const matmul = (A: number[][], B: number[][]) => A.map((r) => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
export const transpose = (A: number[][]) => A[0].map((_, j) => A.map((r) => r[j]));
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
export const softmax = (v: number[]) => { const m = Math.max(...v.filter(Number.isFinite)); const e = v.map((x) => (Number.isFinite(x) ? Math.exp(x - m) : 0)); const z = e.reduce((a, b) => a + b, 0); return e.map((x) => x / z); };
export const Q = matmul(X, WQ), K = matmul(X, WK), V = matmul(X, WV), KT = transpose(K);
const DK = 3, SQ = Math.sqrt(DK);
export const SCORES = matmul(Q, KT);
export const SCALED = SCORES.map((r) => r.map((s) => s / SQ));
const MASK = SCORES.map((r, i) => r.map((_, j) => (j > i ? -Infinity : 0)));
export const MASKED = SCALED.map((r, i) => r.map((s, j) => s + MASK[i][j]));
export const A_FULL = SCALED.map(softmax), A_CAUSAL = MASKED.map(softmax);
export const OUT = matmul(A_FULL, V);
export const IT = 4;
const Q0 = matmul(X, WQ0), K0 = matmul(X, WK0);
export const A_UNTRAINED = softmax(K0.map((k) => dot(Q0[IT], k) / SQ));
const f2 = (v: number) => (Number.isFinite(v) ? v.toFixed(2) : '−∞');
const lerpV = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/* ---------- shared visuals ---------- */
const TOK_Y = -1.85, TOK_X = (i: number) => -3.9 + i * 1.3;
const TOK_COL = ['#64748b', '#16a34a', '#2563eb', '#64748b', '#dc2626', '#2563eb', '#d97706'];

export function TokenRow({ focus = -1 }: { focus?: number }) {
  return (
    <group>
      {TOKENS.map((t, i) => (
        <group key={i} position={[TOK_X(i), TOK_Y, 0]}>
          {i === focus && <Halo position={[0, 0, -0.2]} size={1.6} color={TOK_COL[i]} />}
          <RoundedBox args={[1.1, 0.46, 0.22]} radius={0.1}>
            <meshPhysicalMaterial color={i === focus ? TOK_COL[i] : '#f8fafc'} clearcoat={1} roughness={0.25} />
          </RoundedBox>
          <Label position={[0, 0, 0.16]} size={0.2} color={i === focus ? '#ffffff' : '#0f172a'}>{t}</Label>
        </group>
      ))}
    </group>
  );
}

/** Arcs from token `from` to every token, thickness = weight. */
export function Arcs({ from, w, grow = 1, labels = true }: { from: number; w: number[]; grow?: number; labels?: boolean }) {
  const g = ease(grow);
  return (
    <group>
      {w.map((wt, j) => {
        if (wt < 0.004) return null;
        const a: Vec3 = [TOK_X(from), TOK_Y + 0.26, 0.05], b: Vec3 = [TOK_X(j), TOK_Y + 0.26, 0.05];
        const h = 0.55 + Math.abs(from - j) * 0.34;
        const mid: Vec3 = [(a[0] + b[0]) / 2, TOK_Y + 0.26 + h, 0.05];
        const end: Vec3 = [lerp(a[0], b[0], g), lerp(a[1], b[1], g), 0.05];
        return (
          <group key={j}>
            {from === j ? (
              <mesh position={[a[0], TOK_Y + 0.62, 0.05]}>
                <torusGeometry args={[0.22, 0.012 + wt * 0.09, 10, 40]} />
                <meshBasicMaterial color="#f59e0b" transparent opacity={0.35 + wt * 0.65} toneMapped={false} />
              </mesh>
            ) : (
              <QuadraticBezierLine start={a} end={end} mid={[lerp(a[0], mid[0], g), lerp(a[1], mid[1], g), 0.05]} color="#f59e0b" lineWidth={1 + wt * 14} transparent opacity={0.3 + wt * 0.7} />
            )}
            {labels && g > 0.95 && <Label position={from === j ? [a[0] + 0.5, TOK_Y + 1.0, 0.1] : [mid[0], TOK_Y + 0.26 + h * 0.56, 0.1]} size={0.15 + wt * 0.12} color={wt > 0.3 ? '#b45309' : '#64748b'}>{wt.toFixed(2)}</Label>}
          </group>
        );
      })}
    </group>
  );
}

type Cells = { r: number; c: number; color?: string }[];
/** Matrix of numbers with optional row/column labels; `hlRow`/`hlCol`/`cells` highlight. `fill` limits how many cells (row-major) are shown. */
/** column width Mat uses: cells widen for long numbers such as "-0.35" so neighbouring values never run together */
export function matCw(data: number[][], cell: number, digits = 2) {
  const maxLen = Math.max(1, ...data.flat().filter(Number.isFinite).map((v) => v.toFixed(digits).length));
  return cell * Math.max(1, 0.62 + maxLen * 0.17);
}
export function Mat({ data, x, y, cell = 0.4, title, rowLabels, colLabels, hlRow = -1, hlCol = -1, cells = [], heat = false, fill, digits = 2, shape = true }: {
  data: number[][]; x: number; y: number; cell?: number; title?: string; rowLabels?: string[]; colLabels?: string[]; hlRow?: number; hlCol?: number; cells?: Cells; heat?: boolean; fill?: number; digits?: number; shape?: boolean;
}) {
  const R = data.length, C = data[0].length;
  const fin = data.flat().filter(Number.isFinite);
  const mx = Math.max(1e-9, ...fin.map(Math.abs));
  const top = (R * cell) / 2;
  // widen cells for long numbers such as "-0.35" so neighbouring values never run together
  const cw = matCw(data, cell, digits);
  return (
    <group position={[x, y, 0]}>
      {title && <Label position={[0, top + (colLabels ? 0.46 : 0.26), 0]} size={0.17} color="#334155">{shape ? `${title}  (${R}×${C})` : title}</Label>}
      {colLabels?.map((c, j) => <Label key={c + j} position={[(j - (C - 1) / 2) * cw, top + 0.16, 0]} size={Math.min(0.13, cell * 0.32)} color={j === hlCol ? '#b45309' : '#64748b'}>{c}</Label>)}
      {data.map((row, r) => row.map((v, c) => {
        const idx = r * C + c;
        if (fill !== undefined && idx >= fill) return null;
        const px = (c - (C - 1) / 2) * cw, py = ((R - 1) / 2 - r) * cell;
        const mark = cells.find((m) => m.r === r && m.c === c);
        const hl = r === hlRow || c === hlCol;
        const k = Number.isFinite(v) ? Math.abs(v) / mx : 0;
        const col = mark?.color ?? (!Number.isFinite(v) ? '#1e293b' : heat ? `hsl(38, 92%, ${96 - k * 46}%)` : hl ? '#fde68a' : '#f8fafc');
        return (
          <group key={`${r}-${c}`}>
            <mesh position={[px, py, 0]}>
              <boxGeometry args={[cw - cell * 0.06, cell * 0.94, 0.08]} />
              <meshStandardMaterial color={col} emissive={hl || mark ? '#f59e0b' : '#000000'} emissiveIntensity={hl || mark ? 0.18 : 0} />
            </mesh>
            <Label position={[px, py, 0.07]} size={cell * 0.3} color={!Number.isFinite(v) ? '#f1f5f9' : '#0f172a'}>{Number.isFinite(v) ? v.toFixed(digits) : '−∞'}</Label>
          </group>
        );
      }))}
      {rowLabels?.map((l, r) => <Label key={l + r} position={[-(C * cw) / 2 - 0.08, ((R - 1) / 2 - r) * cell, 0]} size={Math.min(0.14, cell * 0.34)} color={r === hlRow ? '#b45309' : '#64748b'} anchorX="right">{l}</Label>)}
    </group>
  );
}
export function Op({ position, text, size = 0.32, color = '#334155' }: { position: Vec3; text: string; size?: number; color?: string }) {
  return <Label position={position} size={size} color={color}>{text}</Label>;
}
export function Panel({ position, lines }: { position: Vec3; lines: [string, string?, number?][] }) {
  return (
    <group position={position}>
      {lines.map(([text, color, size], i) => <Label key={i} position={[0, -i * 0.36, 0]} size={size ?? 0.17} color={color ?? '#334155'}>{text}</Label>)}
    </group>
  );
}

/* ---------- 1. the problem, and that it must be learned ---------- */
function ProblemScene({ trained }: { trained: boolean }) {
  const t = useSceneTime();
  const w = trained ? A_FULL[IT] : A_UNTRAINED;
  return (
    <group>
      <TokenRow focus={IT} />
      <Arcs from={IT} w={w} grow={seg(t, 0.8, 2.4)} />
      <Mat data={X} x={-0.4} y={0.95} cell={0.3} title="the model only sees numbers: X" rowLabels={TOKENS} hlRow={IT} />
      <Panel position={[3.4, 1.9, 0]} lines={trained
        ? [['after training', '#15803d', 0.22], ['"it" puts most weight on "cat"', '#334155'], ['nobody told it this: the learned', '#64748b', 0.15], ['weight matrices make it happen', '#64748b', 0.15]]
        : [['before training', '#b91c1c', 0.22], ['random weights: "it" spreads', '#334155'], ['its attention almost evenly', '#334155'], ['it does not know what "it" means', '#64748b', 0.15]]} />
    </group>
  );
}
export function ProblemMovie() {
  const [trained, setTrained] = useState(false);
  return (
    <Movie3D key={String(trained)} duration={3.2} camera={[0, 0.3, 10]} caption={() => (trained ? 'Trained: "it" attends to "cat"' : 'Random weights: "it" looks everywhere')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Model">
          <button type="button" aria-pressed={!trained} onClick={() => setTrained(false)}>Untrained model</button>
          <button type="button" aria-pressed={trained} onClick={() => setTrained(true)}>Trained model</button>
        </div>
      }>
      <ProblemScene trained={trained} />
    </Movie3D>
  );
}

/* ---------- 2. Q, K, V as a soft dictionary lookup ---------- */
function LookupScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.4, 1.4)), b = ease(seg(t, 1.6, 2.8)), c = ease(seg(t, 3.0, 4.6));
  const w = A_FULL[IT];
  return (
    <group>
      <TokenRow focus={IT} />
      {a > 0.5 && <Label position={[TOK_X(0) - 0.6, TOK_Y + 0.72, 0]} size={0.14} color="#1d4ed8" anchorX="right">key</Label>}
      {a > 0.5 && <Label position={[TOK_X(0) - 0.6, TOK_Y + 1.18, 0]} size={0.14} color="#15803d" anchorX="right">value</Label>}
      {TOKENS.map((_, j) => (
        <group key={j}>
          <group position={[TOK_X(j), TOK_Y + 0.72, 0]} scale={Math.max(0.001, a)}>
            <RoundedBox args={[0.92, 0.34, 0.12]} radius={0.06}><meshPhysicalMaterial color="#dbeafe" clearcoat={0.8} /></RoundedBox>
            <Label position={[0, 0, 0.1]} size={0.12} color="#1d4ed8">{K[j].map((v) => v.toFixed(1)).join(' ')}</Label>
          </group>
          <group position={[TOK_X(j), TOK_Y + 1.18, 0]} scale={Math.max(0.001, a)}>
            <RoundedBox args={[0.92, 0.34, 0.12]} radius={0.06}><meshPhysicalMaterial color="#dcfce7" clearcoat={0.8} /></RoundedBox>
            <Label position={[0, 0, 0.1]} size={0.12} color="#15803d">{V[j].map((v) => v.toFixed(1)).join(' ')}</Label>
          </group>
          {c > 0.01 && (
            <group position={[TOK_X(j), TOK_Y + 1.5, 0]}>
              <mesh position={[0, (w[j] * 1.3 * c) / 2, 0]}>
                <boxGeometry args={[0.4, Math.max(0.01, w[j] * 1.3 * c), 0.2]} />
                <meshPhysicalMaterial color={w[j] > 0.3 ? '#f59e0b' : '#fcd34d'} clearcoat={1} />
              </mesh>
              {c > 0.95 && <Label position={[0, w[j] * 1.3 + 0.18, 0]} size={0.14} color="#92400e">{`take ${Math.round(w[j] * 100)}%`}</Label>}
            </group>
          )}
        </group>
      ))}
      {b > 0.01 && (
        <group>
          <group position={[TOK_X(IT), 1.55, 0]}>
            <RoundedBox args={[1.7, 0.42, 0.14]} radius={0.08}><meshPhysicalMaterial color="#fee2e2" clearcoat={0.8} /></RoundedBox>
            <Label position={[0, 0, 0.1]} size={0.14} color="#b91c1c">{`query of "it" ${Q[IT].map((v) => v.toFixed(1)).join(' ')}`}</Label>
          </group>
          {TOKENS.map((_, j) => (
            <Line key={j} points={[[TOK_X(IT), 1.33, 0], [TOK_X(j), TOK_Y + 0.9, 0]]} color="#ef4444" lineWidth={1} transparent opacity={0.4 * b} dashed dashSize={0.08} gapSize={0.06} />
          ))}
        </group>
      )}
      <Label position={[0, 2.35, 0]} size={0.17} color="#334155">the query is compared with every key; values are taken by how well they match</Label>
    </group>
  );
}
export function LookupMovie() {
  return (
    <Movie3D duration={5.2} camera={[0, 0.4, 10]} caption={(t) => (t < 1.6 ? 'Each token: a key (blue), a value (green)' : t < 3 ? '"it" compares its query with every key' : 'Better match, more of that value')}>
      <LookupScene />
    </Movie3D>
  );
}

/* ---------- 3. computing Q, K, V ---------- */
function QkvScene({ which }: { which: 'Q' | 'K' | 'V' }) {
  const t = useSceneTime();
  const W = which === 'Q' ? WQ : which === 'K' ? WK : WV;
  const Rm = which === 'Q' ? Q : which === 'K' ? K : V;
  const col = Math.min(2, Math.floor(seg(t, 0.8, 4.4) * 3));
  const fill = t > 4.6 ? 99 : t > 0.8 ? IT * 3 + col + 1 : 0;
  const terms = X[IT].map((x, k) => `${x.toFixed(1)}×${W[k][col].toFixed(1)}`).join(' + ');
  return (
    <group>
      <Mat data={X} x={-3.55} y={0.35} cell={0.42} title="X" rowLabels={TOKENS} hlRow={IT} />
      <Op position={[-2.35, 0.35, 0]} text="×" />
      <Mat data={W} x={-1.2} y={0.35} cell={0.42} title={`W${which.toLowerCase()}`} hlCol={col} />
      <Op position={[-0.05, 0.35, 0]} text="=" />
      <Mat data={Rm} x={1.75} y={0.35} cell={0.42} title={which} rowLabels={TOKENS} fill={fill} cells={[{ r: IT, c: col, color: '#fde68a' }]} />
      <Panel position={[3.9, 1.2, 0]} lines={[
        [`${which}[it, ${col + 1}] =`, '#334155', 0.17],
        [`row "it" of X · column ${col + 1} of W${which.toLowerCase()}`, '#64748b', 0.14],
        [terms, '#0f172a', 0.14],
        [`= ${Rm[IT][col].toFixed(2)}`, '#b45309', 0.22],
      ]} />
      <Label position={[0, -2.15, 0]} size={0.15} color="#475569">each output number = one row of X times one column of the weight matrix, added up</Label>
    </group>
  );
}
export function QkvMovie() {
  const [which, setWhich] = useState<'Q' | 'K' | 'V'>('Q');
  return (
    <Movie3D key={which} duration={5.4} camera={[0, 0.3, 10]} caption={() => `${which} = X × W${which.toLowerCase()}, one number at a time`}
      controls={
        <div className="lsn-pills" role="group" aria-label="Which projection">
          {(['Q', 'K', 'V'] as const).map((w) => <button key={w} type="button" aria-pressed={which === w} onClick={() => setWhich(w)}>{w === 'Q' ? 'Queries Q' : w === 'K' ? 'Keys K' : 'Values V'}</button>)}
        </div>
      }>
      <QkvScene which={which} />
    </Movie3D>
  );
}

/* ---------- 4. one dot product, with the transpose ---------- */
function DotScene({ key2 }: { key2: number }) {
  const t = useSceneTime();
  const rot = ease(seg(t, 0.8, 2.0));
  const pair = Math.floor(seg(t, 2.3, 4.6) * 3.999);
  const sumOn = t > 4.7;
  const q = Q[IT], k = K[key2];
  const cell = 0.62;
  return (
    <group>
      <Label position={[-3.2, 1.55, 0]} size={0.18} color="#b91c1c">query of "it"  (1×3)</Label>
      {q.map((v, i) => (
        <group key={i} position={[-3.82 + i * cell, 0.95, 0]}>
          <mesh><boxGeometry args={[cell * 0.92, cell * 0.92, 0.1]} /><meshStandardMaterial color={t > 2.3 && i <= pair ? '#fca5a5' : '#fee2e2'} /></mesh>
          <Label position={[0, 0, 0.08]} size={0.18} color="#7f1d1d">{v.toFixed(2)}</Label>
        </group>
      ))}
      <Label position={[-0.7, 2.05, 0]} size={0.18} color="#1d4ed8">{rot < 0.5 ? `key of "${TOKENS[key2]}"  (1×3)` : 'key transposed: k^T  (3×1)'}</Label>
      {k.map((v, i) => {
        const rowPos: Vec3 = [-0.92 + i * cell, 1.45, 0], colPos: Vec3 = [-0.3, 1.45 - i * cell, 0];
        return (
          <group key={i} position={lerpV(rowPos, colPos, rot)}>
            <mesh><boxGeometry args={[cell * 0.92, cell * 0.92, 0.1]} /><meshStandardMaterial color={t > 2.3 && i <= pair ? '#93c5fd' : '#dbeafe'} /></mesh>
            <Label position={[0, 0, 0.08]} size={0.18} color="#1e3a8a">{v.toFixed(2)}</Label>
          </group>
        );
      })}
      {t > 2.3 && q.map((_, i) => i <= pair && (
        <Line key={i} points={[[-3.82 + i * cell, 0.95 - 0.33, 0.05], [-0.3 - 0.33, 1.45 - i * cell, 0.05]]} color="#f59e0b" lineWidth={2.4} />
      ))}
      <group position={[2.6, 1.5, 0]}>
        <Label position={[0.3, 0.45, 0]} size={0.18} color="#334155">multiply pairs, then add</Label>
        {q.map((qv, i) => i <= pair && t > 2.3 && (
          <Label key={i} position={[0, -i * 0.42, 0]} size={0.2} color="#0f172a">{`${qv.toFixed(2)} × ${k[i].toFixed(2)} = ${(qv * k[i]).toFixed(2)}`}</Label>
        ))}
        {sumOn && <Line points={[[-1.3, -1.08, 0], [1.3, -1.08, 0]]} color="#334155" lineWidth={1.6} />}
        {sumOn && <Label position={[0, -1.4, 0]} size={0.26} color="#b45309">{`score = ${dot(q, k).toFixed(2)}`}</Label>}
        {sumOn && <PulseRing position={[0, -1.4, -0.05]} color="#f59e0b" radius={0.55} />}
      </group>
      <Label position={[0, -1.4, 0]} size={0.16} color="#475569">q · k^T = (row) × (column) = one number: how well this key matches the query</Label>
    </group>
  );
}
export function DotMovie() {
  const [key2, setKey] = useState(1);
  return (
    <Movie3D key={key2} duration={6} camera={[0, 0.3, 10]} caption={(t) => (t < 2.2 ? 'First transpose the key' : 'Row × column: multiply pairs, add up')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Which key">
          {TOKENS.map((tk, i) => <button key={i} type="button" aria-pressed={key2 === i} onClick={() => setKey(i)}>{`key of ${tk}`}</button>)}
        </div>
      }>
      <DotScene key2={key2} />
    </Movie3D>
  );
}

/* ---------- 5. all scores: Q × K^T, cell by cell ---------- */
function ScoreGridScene() {
  const t = useSceneTime();
  const tr = ease(seg(t, 0.4, 1.8));
  const n = Math.floor(seg(t, 2.0, 9.0) * 49);
  const cur = Math.min(48, n), ci = Math.floor(cur / 7), cj = cur % 7;
  const cell = 0.34, sx = -0.2, sy = -0.75;
  const cwS = matCw(SCORES, cell), cwQ = matCw(Q, cell), cwK = matCw(K, cell);
  const kFrom = (r: number, c: number): Vec3 => [3.4 + (c - 1) * cwK, 0.5 + (3 - r) * cell, 0];
  const kTo = (r: number, c: number): Vec3 => [sx + (r - 3) * cwS, sy + 3.5 * cell + 0.3 + (1 - c) * cell + 0.17, 0];
  const kw = lerp(cwK, cwS, tr) - cell * 0.06;
  return (
    <group>
      <Mat data={Q} x={sx - 3.5 * cwS - 1.5 * cwQ - 0.35} y={sy} cell={cell} title="Q" rowLabels={TOKENS} hlRow={t > 2 ? ci : -1} />
      {K.map((row, r) => row.map((v, c) => {
        const hl = t > 2 && r === cj;
        return (
          <group key={`${r}-${c}`} position={lerpV(kFrom(r, c), kTo(r, c), tr)}>
            <mesh><boxGeometry args={[kw, cell * 0.94, 0.08]} /><meshStandardMaterial color={hl ? '#93c5fd' : '#eff6ff'} /></mesh>
            <Label position={[0, 0, 0.07]} size={cell * 0.3} color="#1e3a8a">{v.toFixed(2)}</Label>
          </group>
        );
      }))}
      <Label position={tr < 0.5 ? [3.4, 2.0, 0] : [sx, sy + 3.5 * cell + 0.3 + 2.5 * cell + 0.25, 0]} size={0.17} color="#1d4ed8">{tr < 0.5 ? 'K  (7×3): one row per token' : 'K^T  (3×7): rows became columns'}</Label>
      {t > 2 && <Mat data={SCORES} x={sx} y={sy} cell={cell} shape={false} fill={n + 1} cells={[{ r: ci, c: cj, color: '#fcd34d' }]} heat />}
      {t > 2 && (
        <Panel position={[3.9, 0.6, 0]} lines={[
          [`score[${TOKENS[ci]}, ${TOKENS[cj]}]`, '#334155', 0.18],
          [`row "${TOKENS[ci]}" of Q · column "${TOKENS[cj]}" of K^T`, '#64748b', 0.13],
          [Q[ci].map((v, k) => `${v.toFixed(1)}×${KT[k][cj].toFixed(1)}`).join(' + '), '#0f172a', 0.14],
          [`= ${SCORES[ci][cj].toFixed(2)}`, '#b45309', 0.24],
          ['Q (7×3) × K^T (3×7) = scores (7×7)', '#475569', 0.14],
        ]} />
      )}
    </group>
  );
}
export function ScoreGridMovie() {
  return (
    <Movie3D duration={10} camera={[0, 0.3, 10]} caption={(t) => (t < 2 ? 'Transpose K: every row turns into a column' : 'All 49 scores: one matrix product')}>
      <ScoreGridScene />
    </Movie3D>
  );
}

/* ---------- 6. why scale by sqrt(d_k) ---------- */
function scaleDemo(d: number) {
  const g = gaussFn(rng(17 + d));
  const q = Array.from({ length: d }, g);
  const ks = Array.from({ length: 7 }, () => Array.from({ length: d }, g));
  const s = ks.map((k) => dot(q, k));
  const std = Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length);
  return { s, std, raw: softmax(s), scaledW: softmax(s.map((v) => v / Math.sqrt(d))) };
}
function ScaleScene({ d }: { d: number }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.3, 1.6));
  const { s, std, raw, scaledW } = useMemo(() => scaleDemo(d), [d]);
  const bars = (w: number[], x: number, title: string, color: string) => (
    <group position={[x, -1.7, 0]}>
      <Label position={[0, 3.3, 0]} size={0.18} color={color}>{title}</Label>
      {w.map((v, j) => {
        const h = Math.max(0.01, v * 2.8 * g);
        return (
          <group key={j} position={[(j - 3) * 0.52, 0, 0]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.36, h, 0.2]} /><meshPhysicalMaterial color={color} clearcoat={1} /></mesh>
            {g > 0.95 && <Label position={[0, h + 0.16 + (j % 2) * 0.17, 0]} size={0.11} color="#334155">{v.toFixed(2)}</Label>}
            <Label position={[0, -0.2, 0]} size={0.12} color="#64748b">{`k${j + 1}`}</Label>
          </group>
        );
      })}
    </group>
  );
  return (
    <group>
      {bars(raw, -2.55, 'softmax(scores): not scaled', '#dc2626')}
      {bars(scaledW, 2.55, `softmax(scores / √${d}): scaled`, '#16a34a')}
      <Panel position={[0, 2.35, 0]} lines={[[`random query and 7 random keys, each with d_k = ${d} numbers`, '#334155', 0.17], [`typical score size grows like √d_k: here ${std.toFixed(1)}  (first scores: ${s.slice(0, 3).map((v) => v.toFixed(1)).join(', ')})`, '#64748b', 0.14]]} />
    </group>
  );
}
export function ScaleMovie() {
  const [d, setD] = useState(64);
  return (
    <Movie3D key={d} duration={2.2} camera={[0, 0.3, 10]} caption={() => (d >= 64 ? 'Unscaled: one key takes nearly all weight' : 'Small d_k: both sides look alike')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Vector size d_k">
          {[3, 16, 64, 512].map((v) => <button key={v} type="button" aria-pressed={d === v} onClick={() => setD(v)}>{`d_k = ${v}`}</button>)}
        </div>
      }>
      <ScaleScene d={d} />
    </Movie3D>
  );
}

/* ---------- 7. softmax, step by step ---------- */
function SoftmaxScene() {
  const t = useSceneTime();
  const s = SCALED[IT], e = s.map(Math.exp), Z = e.reduce((a, b) => a + b, 0), w = e.map((v) => v / Z);
  const ph = t < 2 ? 0 : t < 4 ? 1 : t < 6 ? 2 : 3;
  const vals = ph === 0 ? s : ph === 1 || ph === 2 ? e : w;
  const mx = Math.max(...vals.map(Math.abs));
  const titles = ['1. the scaled scores of "it": score ÷ √3', '2. raise e to each score: e^score (always positive)', `3. add them all up: total = ${Z.toFixed(2)}`, `4. divide each by the total ${Z.toFixed(2)}: weights that add up to 1`];
  return (
    <group>
      <TokenRow focus={IT} />
      {ph < 3 && vals.map((v, j) => {
        const h = Math.max(0.01, (Math.abs(v) / mx) * 2.0);
        return (
          <group key={j} position={[TOK_X(j), TOK_Y + 0.35, 0]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.5, h, 0.3]} /><meshPhysicalMaterial color={ph === 0 ? '#60a5fa' : '#a78bfa'} clearcoat={1} /></mesh>
            <Label position={[0, h + 0.2, 0]} size={0.17} color="#0f172a">{v.toFixed(2)}</Label>
          </group>
        );
      })}
      {ph === 2 && <Label position={[0, 1.65, 0]} size={0.2} color="#6d28d9">{`${e.map((v) => v.toFixed(2)).join(' + ')} = ${Z.toFixed(2)}`}</Label>}
      {ph === 3 && <Arcs from={IT} w={w} grow={seg(t, 6, 7)} />}
      <Label position={[0, 2.35, 0]} size={0.21} color="#334155">{titles[ph]}</Label>
    </group>
  );
}
export function SoftmaxMovie() {
  return (
    <Movie3D duration={8} camera={[0, 0.4, 10]} caption={(t) => (t < 6 ? 'Softmax: exp, add up, divide; sums to 1' : 'Weights: how much of each value goes to "it"')}>
      <SoftmaxScene />
    </Movie3D>
  );
}

/* ---------- 8. weighted sum of values ---------- */
function MixScene() {
  const t = useSceneTime();
  const w = A_FULL[IT];
  const scaledRows = V.map((r, j) => r.map((v) => v * w[j]));
  const ph = t < 2.2 ? 0 : t < 4.8 ? 1 : 2;
  const cell = 0.4, top = 0.3;
  return (
    <group>
      <Mat data={w.map((x) => [x])} x={-4.25} y={top} cell={cell} title="weights of it" shape={false} rowLabels={TOKENS} heat />
      <Op position={[-3.7, top, 0]} text="×" size={0.26} />
      <Mat data={V} x={-2.65} y={top} cell={cell} title="V (values)" shape={false} />
      <Op position={[-1.6, top, 0]} text="→" size={0.3} />
      {ph >= 1 && <Mat data={scaledRows} x={-0.45} y={top} cell={cell} title="each row × its weight" shape={false} cells={[0, 1, 2].map((c) => ({ r: 1, c, color: '#fcd34d' }))} />}
      {ph >= 2 && (
        <group>
          <Line points={[[-1.1, top - 3.5 * cell - 0.08, 0], [0.2, top - 3.5 * cell - 0.08, 0]]} color="#334155" lineWidth={2} />
          <Label position={[-1.3, top - 3.5 * cell - 0.36, 0]} size={0.15} color="#334155" anchorX="right">add each column</Label>
          <Mat data={[OUT[IT]]} x={-0.45} y={top - 3.5 * cell - 0.36} cell={cell} shape={false} cells={[0, 1, 2].map((c) => ({ r: 0, c, color: '#fca5a5' }))} />
        </group>
      )}
      <Panel position={[3.2, 1.5, 0]} lines={ph === 0 ? [['every token offers its value row', '#334155'], ['the softmax weights decide', '#64748b', 0.15], ['how much of each row to take', '#64748b', 0.15]]
        : ph === 1 ? [[`cat's row × ${w[1].toFixed(2)}`, '#b45309'], [`[${V[1].map(f2).join(', ')}]`, '#0f172a', 0.15], [`→ [${scaledRows[1].map(f2).join(', ')}]`, '#0f172a', 0.15], ['small weights shrink rows to almost 0', '#64748b', 0.14]]
          : [['new vector for "it"', '#b91c1c', 0.2], [`[${OUT[IT].map(f2).join(', ')}]`, '#0f172a', 0.2], ['column 1 = ' + scaledRows.map((r) => r[0].toFixed(2)).join(' + '), '#64748b', 0.11], [`close to cat's value [${V[1].map(f2).join(', ')}]`, '#15803d', 0.15]]} />
    </group>
  );
}
export function MixMovie() {
  return (
    <Movie3D duration={7} camera={[0, 0.3, 10]} caption={(t) => (t < 2.2 ? 'Weights of "it" and each value vector' : t < 4.8 ? 'Multiply each value row by its weight' : 'Add the scaled rows: the new "it"')}>
      <MixScene />
    </Movie3D>
  );
}

/* ---------- 9. the whole layer as matrices ---------- */
function PipelineScene() {
  const t = useSceneTime();
  const st = Math.min(3, Math.floor(t / 3));
  const cell = 0.27;
  const stages: { L: number[][]; Ln: string; op: string; R?: number[][]; Rn?: string; out: number[][]; On: string; note: string }[] = [
    { L: Q, Ln: 'Q', op: '×', R: KT, Rn: 'K^T', out: SCORES, On: 'S = Q·K^T', note: 'all 49 dot products at once' },
    { L: SCORES, Ln: 'S', op: '÷ √3', out: SCALED, On: 'S ÷ √d_k', note: 'keep the scores small enough for softmax to learn' },
    { L: SCALED, Ln: 'S ÷ √d_k', op: 'softmax each row', out: A_FULL, On: 'A (weights)', note: 'every row now adds up to 1' },
    { L: A_FULL, Ln: 'A', op: '×', R: V, Rn: 'V', out: OUT, On: 'output = A·V', note: 'one new vector per token' },
  ];
  const s = stages[st];
  const lw = s.L[0].length * matCw(s.L, cell), rw = s.R ? s.R[0].length * matCw(s.R, cell) : 0;
  const xL = -4.1 + lw / 2, xOp = xL + lw / 2 + (s.R ? 0.4 : 1.0), xR = s.R ? xOp + 0.4 + rw / 2 : xOp, xEq = (s.R ? xR + rw / 2 : xOp + 1.0) + 0.35, xO = xEq + 0.35 + (s.out[0].length * matCw(s.out, cell)) / 2;
  return (
    <group>
      <Mat data={s.L} x={xL} y={0.2} cell={cell} title={s.Ln} rowLabels={s.L.length === 7 ? TOKENS : undefined} heat={st >= 2} />
      <Op position={[xOp, 0.2, 0]} text={s.op} size={s.R ? 0.3 : 0.2} color="#b45309" />
      {s.R && <Mat data={s.R} x={xR} y={0.2} cell={cell} title={s.Rn!} />}
      <Op position={[xEq, 0.2, 0]} text="=" />
      <Mat data={s.out} x={xO} y={0.2} cell={cell} title={s.On} heat={st === 1 || st === 2} fill={Math.floor(seg(t % 3, 0.3, 2.2) * s.out.length * s.out[0].length) + 1} />
      <Label position={[0, -1.95, 0]} size={0.17} color="#475569">{`step ${st + 1} of 4: ${s.note}`}</Label>
      <Label position={[0, 2.4, 0]} size={0.2} color="#334155">Attention(Q, K, V) = softmax(Q·K^T ÷ √d_k) · V</Label>
    </group>
  );
}
export function PipelineMovie() {
  return (
    <Movie3D duration={12} loop camera={[0, 0.3, 10]} caption={(t) => ['1. Q × Kᵀ: the score grid', '2. Divide every score by √d_k', '3. Softmax each row into weights', '4. Multiply the weights by the values'][Math.min(3, Math.floor(t / 3))]}>
      <PipelineScene />
    </Movie3D>
  );
}

/* ---------- 10. causal mask ---------- */
function MaskScene() {
  const t = useSceneTime();
  const ph = t < 2.5 ? 0 : t < 5 ? 1 : 2;
  const cell = 0.26;
  return (
    <group>
      <Mat data={SCALED} x={-3.45} y={0.45} cell={cell} digits={1} title="scores ÷ √d_k" shape={false} rowLabels={TOKENS} hlRow={ph === 2 ? IT : -1} />
      <Op position={[-2.15, 0.45, 0]} text="+" />
      <Mat data={MASK} x={-1.0} y={0.45} cell={cell} title="mask M" shape={false} digits={0} />
      <Op position={[0.15, 0.45, 0]} text="=" />
      {ph >= 1 && <Mat data={MASKED} x={1.25} y={0.45} cell={cell} digits={1} title="masked scores" shape={false} hlRow={ph === 2 ? IT : -1} />}
      {ph >= 2 && (
        <group>
          <Op position={[2.45, 0.45, 0]} text="→" />
          <Mat data={A_CAUSAL} x={3.75} y={0.45} cell={cell} digits={1} title="softmax of each row" shape={false} heat hlRow={IT} />
        </group>
      )}
      <Panel position={[0, -1.35, 0]} lines={ph === 0 ? [['M holds 0 on and below the diagonal (past and self) and −∞ above it (future)', '#334155', 0.16], ['the mask is ADDED to the scores, not multiplied', '#b91c1c', 0.16]]
        : ph === 1 ? [['score + 0 = score (kept)        score + (−∞) = −∞ (blocked)', '#334155', 0.17], ['every future position now holds −∞', '#64748b', 0.15]]
          : [['e^(−∞) = 0, so every future weight becomes exactly 0', '#334155', 0.17], [`row "it" now spreads over The … it only: ${A_CAUSAL[IT].slice(0, 5).map((v) => v.toFixed(2)).join(' + ')} = 1`, '#b45309', 0.14]]} />
    </group>
  );
}
export function MaskMovie() {
  return (
    <Movie3D duration={7.5} camera={[0, 0.3, 10]} caption={(t) => (t < 2.5 ? 'Decoders must not see future tokens' : t < 5 ? 'Adding −∞ blocks every future score' : '−∞ becomes 0: weight only on the past')}>
      <MaskScene />
    </Movie3D>
  );
}

/* ---------- 11. the n² cost ---------- */
function CostScene({ n }: { n: number }) {
  const side = Math.min(n, 48), cell = 3.4 / side;
  const cells = useMemo(() => Array.from({ length: side * side }, (_, i) => i), [side]);
  const t = useSceneTime();
  const shown = Math.floor(cells.length * ease(seg(t, 0, 1.6)));
  const fmt = (v: number) => (v >= 1e9 ? `${(v / 1e9).toFixed(1)} billion` : v >= 1e6 ? `${(v / 1e6).toFixed(1)} million` : v.toLocaleString());
  return (
    <group>
      <group position={[-1.8, 0.2, 0]}>
        {cells.slice(0, shown).map((i) => {
          const r = Math.floor(i / side), c = i % side;
          return (
            <mesh key={i} position={[(c - side / 2) * cell, (side / 2 - r) * cell, 0]}>
              <planeGeometry args={[cell * 0.9, cell * 0.9]} />
              <meshBasicMaterial color={c <= r ? '#f59e0b' : '#fde68a'} />
            </mesh>
          );
        })}
        {n > 48 && <Label position={[0, -2.05, 0]} size={0.14} color="#64748b">(drawn as 48×48; the real grid is far bigger)</Label>}
      </group>
      <Panel position={[2.9, 1.3, 0]} lines={[[`${n.toLocaleString()} tokens`, '#334155', 0.22], [`${fmt(n * n)} scores`, '#b91c1c', 0.22], ['per head, per layer', '#64748b', 0.15], ['double the length → 4× the work', '#475569', 0.16], ['fixes: FlashAttention, KV cache,', '#475569', 0.15], ['sliding windows, linear attention', '#475569', 0.15]]} />
    </group>
  );
}
export function CostMovie() {
  const [n, setN] = useState(7);
  return (
    <Movie3D key={n} duration={2} camera={[0, 0.3, 10]} caption={() => 'n tokens: n² scores'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Sequence length">
          {[7, 16, 48, 4096, 128000].map((v) => <button key={v} type="button" aria-pressed={n === v} onClick={() => setN(v)}>{v.toLocaleString()} tokens</button>)}
        </div>
      }>
      <CostScene n={n} />
    </Movie3D>
  );
}
