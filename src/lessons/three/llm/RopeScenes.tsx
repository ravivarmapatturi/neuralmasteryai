/**
 * Positional encodings and RoPE with real numbers.
 * World: "red" (query) at position m = 2 and "blue" (key) at position n = 5, a 4-number attention head
 * (two 2-D pairs). Every angle, coordinate, dot product and score on screen is computed here.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow, gaussFn, rng } from '../mech';
import { Mat, softmax } from './SelfAttentionScenes';

/* ---------- the numbers ---------- */
export const BASE = 10000;
/** frequency of pair i in a head of size d: theta_i = base^(-2i/d) */
export const thetaOf = (i: number, d: number, base = BASE) => Math.pow(base, (-2 * i) / d);
export const rot = ([x, y]: number[], a: number) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
/** RoPE: rotate every 2-D pair (2i, 2i+1) of v by p * theta_i */
export function rope(v: number[], p: number, base = BASE) {
  const d = v.length, out: number[] = [];
  for (let i = 0; i < d / 2; i++) out.push(...rot([v[2 * i], v[2 * i + 1]], p * thetaOf(i, d, base)));
  return out;
}
/** the query of "red" and the key of "blue" (after W_Q, W_K): two pairs each */
export const QR = [0.8, 0.6, 1.0, 0.0];
export const KB = [1.0, 0.0, 0.6, 0.8];
export const M0 = 2, N0 = 5;
export const TH = [thetaOf(0, 4), thetaOf(1, 4)]; // 1 and 0.01
export const ropeScore = (m: number, n: number) => dot(rope(QR, m), rope(KB, n));
export const pairDot = (i: number, m: number, n: number) => dot(rot(QR.slice(2 * i, 2 * i + 2), m * TH[i]), rot(KB.slice(2 * i, 2 * i + 2), n * TH[i]));
const f2 = (v: number) => (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2));
const f3 = (v: number) => (Math.abs(v) < 0.0005 ? '0.000' : v.toFixed(3));
const TAU = Math.PI * 2;

/* ---------- colours (pastel fill + darker same-hue border) ---------- */
const QC = '#2563eb', KC = '#c2410c', VC = '#15803d', GR = '#64748b';

/* ---------- a dial: one 2-D pair drawn as arrows on a circle ---------- */
type DialVec = { v: number[]; color: string; tag?: string };
function Dial({ x, y, r, vecs, title, sub, fill = '#eff6ff', edge = '#93c5fd', arcs = [] }: {
  x: number; y: number; r: number; vecs: DialVec[]; title?: string; sub?: string; fill?: string; edge?: string;
  arcs?: { from: number; to: number; color: string; rr?: number; width?: number }[];
}) {
  const ring = useMemo(() => Array.from({ length: 73 }, (_, j) => [Math.cos((j / 72) * TAU) * r, Math.sin((j / 72) * TAU) * r, 0] as Vec3), [r]);
  return (
    <group position={[x, y, 0]}>
      <mesh position={[0, 0, -0.03]}><circleGeometry args={[r, 64]} /><meshBasicMaterial color={fill} /></mesh>
      <Line points={ring} color={edge} lineWidth={2} />
      <Line points={[[-r, 0, -0.01], [r, 0, -0.01]]} color="#cbd5e1" lineWidth={1} />
      <Line points={[[0, -r, -0.01], [0, r, -0.01]]} color="#cbd5e1" lineWidth={1} />
      {arcs.map((a, k) => {
        const rr = (a.rr ?? 0.3) * r;
        const span = Math.min(Math.abs(a.to - a.from), TAU * 0.999);
        const sgn = a.to >= a.from ? 1 : -1;
        const pts = Array.from({ length: 49 }, (_, j) => { const t = a.from + sgn * span * (j / 48); return [Math.cos(t) * rr, Math.sin(t) * rr, 0.01] as Vec3; });
        return span > 0.01 ? <Line key={k} points={pts} color={a.color} lineWidth={a.width ?? 2.5} /> : null;
      })}
      {vecs.map((d, k) => {
        const len = Math.hypot(d.v[0], d.v[1]);
        if (len < 1e-6) return null;
        const tip: Vec3 = [d.v[0] * r, d.v[1] * r, 0.03];
        return (
          <group key={k}>
            <Arrow from={[0, 0, 0.03]} to={tip} color={d.color} width={3.2} head={Math.min(0.2, r * 0.18)} />
            {d.tag && <Label position={[tip[0] * (1 + 0.36 / Math.max(0.3, len * r)), tip[1] * (1 + 0.36 / Math.max(0.3, len * r)), 0.05]} size={0.15} color={d.color}>{d.tag}</Label>}
          </group>
        );
      })}
      {title && <Label position={[0, r + 0.25, 0]} size={0.16} color="#334155">{title}</Label>}
      {sub && <Label position={[0, -r - 0.45, 0]} size={0.14} color={GR}>{sub}</Label>}
    </group>
  );
}

function Lines({ x, y, lines, gap = 0.34, anchorX = 'center' }: { x: number; y: number; lines: [string, string?, number?][]; gap?: number; anchorX?: 'center' | 'left' | 'right' }) {
  return <group position={[x, y, 0]}>{lines.map(([t, c, s], i) => <Label key={i} position={[0, -i * gap, 0]} size={s ?? 0.15} color={c ?? '#334155'} anchorX={anchorX}>{t}</Label>)}</group>;
}

/* ================= 1. attention without positions is blind to order ================= */
// query and key vectors per word (already projected), 2 numbers each to stay readable
const QW: Record<string, number[]> = { red: [1.0, 0.2], hit: [0.1, 0.9], blue: [0.6, -0.4] };
const KW: Record<string, number[]> = { red: [0.3, 0.5], hit: [0.8, 0.1], blue: [1.0, -0.6] };
const ORDERS = [['red', 'hit', 'blue'], ['blue', 'hit', 'red'], ['hit', 'blue', 'red']];
const scoreGrid = (o: string[]) => o.map((a) => o.map((b) => dot(QW[a], KW[b])));
function PermScene({ order }: { order: number }) {
  const t = useSceneTime();
  const A = ORDERS[0], Bo = ORDERS[order];
  const g = ease(seg(t, 0.3, 1.6));
  const SA = scoreGrid(A), SB = scoreGrid(Bo);
  const hlA = { r: A.indexOf('red'), c: A.indexOf('blue') }, hlB = { r: Bo.indexOf('red'), c: Bo.indexOf('blue') };
  const v = dot(QW.red, KW.blue);
  return (
    <group>
      {[A, Bo].map((o, si) => (
        <group key={si} position={[si === 0 ? -2.5 : 2.5, 1.95, 0]}>
          <Label position={[0, 0.48, 0]} size={0.16} color={GR}>{si === 0 ? 'sentence A' : 'sentence B (same words, new order)'}</Label>
          {o.map((w, i) => (
            <group key={w} position={[(i - 1) * 1.05, 0, 0]}>
              <mesh><boxGeometry args={[0.92, 0.42, 0.08]} /><meshBasicMaterial color={w === 'red' ? '#fee2e2' : w === 'blue' ? '#dbeafe' : '#f1f5f9'} /></mesh>
              <Line points={[[-0.46, -0.21, 0.05], [0.46, -0.21, 0.05], [0.46, 0.21, 0.05], [-0.46, 0.21, 0.05], [-0.46, -0.21, 0.05]]} color={w === 'red' ? '#dc2626' : w === 'blue' ? '#2563eb' : '#94a3b8'} lineWidth={1.6} />
              <Label position={[0, 0, 0.08]} size={0.17} color="#0f172a">{w}</Label>
            </group>
          ))}
        </group>
      ))}
      {g > 0.05 && <Mat data={SA} x={-2.5} y={-0.15} cell={0.5} title="scores q·k for A" rowLabels={A} colLabels={A} shape={false} cells={[{ ...hlA, color: '#fcd34d' }]} fill={Math.round(g * 9)} />}
      {g > 0.05 && <Mat data={SB} x={2.5} y={-0.15} cell={0.5} title="scores q·k for B" rowLabels={Bo} colLabels={Bo} shape={false} cells={[{ ...hlB, color: '#fcd34d' }]} fill={Math.round(g * 9)} />}
      {g > 0.95 && (
        <Lines x={0} y={-1.6} lines={[
          [`red→blue: [${QW.red.join(', ')}]·[${KW.blue.join(', ')}] = ${QW.red[0]}×${KW.blue[0]} + ${QW.red[1]}×(${KW.blue[1]}) = ${f2(v)} in both`, '#b45309', 0.16],
          ['same 9 numbers, only moved: the scores cannot tell A from B', '#334155', 0.16],
        ]} />
      )}
    </group>
  );
}
export function PermMovie() {
  const [order, setOrder] = useState(1);
  return (
    <Movie3D key={order} duration={2.4} camera={[0, 0.3, 10]} caption={() => 'Shuffle the words: every score keeps its value and just moves to a new cell'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Order of sentence B">
          {[1, 2].map((o) => <button key={o} type="button" aria-pressed={order === o} onClick={() => setOrder(o)}>{`B = "${ORDERS[o].join(' ')}"`}</button>)}
        </div>
      }>
      <PermScene order={order} />
    </Movie3D>
  );
}

/* ================= 2. absolute positions: a learned table, or sine waves ================= */
const MAXLEN = 8;
const gP = gaussFn(rng(77));
export const PTAB = Array.from({ length: MAXLEN }, () => Array.from({ length: 4 }, () => +(gP() * 0.5).toFixed(2)));
export const D_SIN = 8;
export const sinPE = (p: number, d = D_SIN) => Array.from({ length: d }, (_, j) => { const w = thetaOf(Math.floor(j / 2), d); return j % 2 === 0 ? Math.sin(p * w) : Math.cos(p * w); });
const WAVE_COL = ['#2563eb', '#0891b2', '#7c3aed', '#c2410c'];
function AbsScene({ kind, p }: { kind: 'learned' | 'sin'; p: number }) {
  const t = useSceneTime();
  if (kind === 'learned') {
    const ok = p < MAXLEN;
    return (
      <group>
        <Mat data={PTAB} x={-2.3} y={0.1} cell={0.46} title="learned position table P (8 rows × 4)" shape={false} rowLabels={PTAB.map((_, i) => `pos ${i}`)} hlRow={ok ? p : -1} />
        <Arrow from={[-0.95, ok ? 0.1 + (3.5 - p) * 0.46 : -2.0, 0]} to={[0.6, 0.5, 0]} color={ok ? '#be185d' : '#dc2626'} width={2.5} />
        <Lines x={2.7} y={1.6} lines={ok ? [
          [`token at position ${p} adds row ${p}:`, '#334155', 0.17],
          [`[${PTAB[p].map(f2).join(', ')}]`, '#be185d', 0.18],
          ['32 numbers learned by training,', GR, 0.15],
          ['like word embeddings (GPT-2, BERT)', GR, 0.15],
        ] : [
          [`position ${p}: there is no row ${p}`, '#dc2626', 0.18],
          ['the table was built for 8 positions,', '#334155', 0.15],
          ['so the model cannot read longer text', '#334155', 0.15],
          ['(GPT-2: 1,024 rows, hard limit)', GR, 0.15],
        ]} />
        {!ok && <Label position={[-2.3, -2.0, 0]} size={0.2} color="#dc2626">{`pos ${p} = ?`}</Label>}
      </group>
    );
  }
  // sinusoidal: 4 frequencies (d = 8), each a sin and a cos wave; position p reads them
  const g = ease(seg(t, 0.2, 1.8));
  const sx = 0.13, x0 = -4.2, pe = sinPE(p);
  return (
    <group>
      {[0, 1, 2, 3].map((i) => {
        const w = thetaOf(i, D_SIN), y0 = 1.75 - i * 1.02;
        const pts: Vec3[] = Array.from({ length: 161 }, (_, j) => { const q = (j / 160) * 40 * g; return [x0 + q * sx, y0 + 0.34 * Math.sin(q * w), 0] as Vec3; });
        return (
          <group key={i}>
            <Line points={[[x0, y0, -0.01], [x0 + 40 * sx, y0, -0.01]]} color="#e2e8f0" lineWidth={1} />
            <Line points={pts} color={WAVE_COL[i]} lineWidth={2.4} />
            <mesh position={[x0 + p * sx, y0 + 0.34 * pe[2 * i], 0.05]}><sphereGeometry args={[0.07, 16, 16]} /><meshBasicMaterial color="#be185d" /></mesh>
            <Label position={[x0 + 40 * sx + 0.15, y0 + 0.12, 0]} size={0.14} color={WAVE_COL[i]} anchorX="left">{`pair ${i}: ω = ${w >= 0.1 ? w.toFixed(1) : w.toFixed(3)}`}</Label>
            <Label position={[x0 + 40 * sx + 0.15, y0 - 0.16, 0]} size={0.14} color="#334155" anchorX="left">{`sin ${f2(pe[2 * i])}  cos ${f2(pe[2 * i + 1])}`}</Label>
          </group>
        );
      })}
      <Line points={[[x0 + p * sx, 2.25, 0.02], [x0 + p * sx, -1.65, 0.02]]} color="#be185d" lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      {[0, 10, 20, 30, 40].map((v) => <Label key={v} position={[x0 + v * sx, -1.95, 0]} size={0.14} color={GR}>{String(v)}</Label>)}
      <Label position={[x0 + 20 * sx, -2.3, 0]} size={0.15} color="#334155">position p (sin wave shown; its cos twin is read too)</Label>
    </group>
  );
}
export function AbsMovie() {
  const [kind, setKind] = useState<'learned' | 'sin'>('learned');
  const [p, setP] = useState(3);
  const max = kind === 'learned' ? 10 : 40;
  const pp = Math.min(p, max);
  return (
    <Movie3D key={kind} duration={2} camera={[0, 0.3, 10]} caption={() => (kind === 'learned' ? (pp < MAXLEN ? 'A learned table: one trained vector per position, added to the token embedding' : 'Past the last row the learned table has nothing to give') : 'Sinusoidal: position p reads sin(p·ω) and cos(p·ω) from waves of different speeds')}
      controls={
        <div>
          <div className="lsn-pills" role="group" aria-label="Kind of absolute position">
            <button type="button" aria-pressed={kind === 'learned'} onClick={() => setKind('learned')}>Learned table</button>
            <button type="button" aria-pressed={kind === 'sin'} onClick={() => setKind('sin')}>Sinusoidal waves</button>
          </div>
          <label className="m3d-range">position p <b>{pp}</b>
            <input type="range" min={0} max={max} step={1} value={pp} onChange={(e) => setP(Number(e.target.value))} />
          </label>
        </div>
      }>
      <AbsScene kind={kind} p={pp} />
    </Movie3D>
  );
}

/* ================= 3. the problem: an added position mixes into content ================= */
// token content vectors and toy W_Q, W_K for the additive (sinusoidal, d = 4) model
const XR = [0.9, 0.1, 0.4, 0.3], XB = [0.2, 0.8, 0.5, 0.1];
const gW = gaussFn(rng(9));
const WQa = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => +(gW() * 0.7).toFixed(2)));
const WKa = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => +(gW() * 0.7).toFixed(2)));
const vm = (v: number[], W: number[][]) => W[0].map((_, j) => v.reduce((s, x, k) => s + x * W[k][j], 0));
const add = (a: number[], b: number[]) => a.map((x, i) => x + b[i]);
export const addScore = (m: number, n: number) => dot(vm(add(XR, sinPE(m, 4)), WQa), vm(add(XB, sinPE(n, 4)), WKa));
const qC = vm(XR, WQa), kC = vm(XB, WKa);
export const ropeScoreC = (m: number, n: number) => dot(rope(qC, m), rope(kC, n));
function ProblemScene({ c }: { c: number }) {
  const t = useSceneTime();
  const fA = { ox: -4.3, oy: -1.9, sx: 0.36, sy: 0.55, xMin: 0, xMax: 20, yMin: -3, yMax: 3 };
  const vals = Array.from({ length: 21 }, (_, k) => addScore(M0 + k, N0 + k));
  const yLo = Math.floor(Math.min(...vals, ropeScoreC(M0, N0)) - 0.5), yHi = Math.ceil(Math.max(...vals, ropeScoreC(M0, N0)) + 0.5);
  const f = { ...fA, yMin: yLo, yMax: yHi, sy: 3.6 / (yHi - yLo) };
  const P = (x: number, y: number): Vec3 => [f.ox + x * f.sx, f.oy + (y - yLo) * f.sy, 0.03];
  const g = ease(seg(t, 0.2, 1.6));
  const nShow = Math.round(g * 20);
  const sA = addScore(M0 + c, N0 + c), sR = ropeScoreC(M0 + c, N0 + c);
  return (
    <group>
      <Line points={[P(0, yLo), P(20, yLo)]} color="#334155" lineWidth={2} />
      <Line points={[P(0, yLo), P(0, yHi)]} color="#334155" lineWidth={2} />
      {Array.from({ length: yHi - yLo + 1 }, (_, k) => yLo + k).map((v) => <Label key={v} position={[f.ox - 0.25, P(0, v)[1], 0]} size={0.14} color={GR}>{String(v)}</Label>)}
      {[0, 5, 10, 15, 20].map((v) => <Label key={v} position={[P(v, yLo)[0], f.oy - 0.25, 0]} size={0.14} color={GR}>{String(v)}</Label>)}
      <Label position={[P(10, yLo)[0], f.oy - 0.55, 0]} size={0.15} color="#334155">shift c: red at 2+c, blue at 5+c (distance always 3)</Label>
      <Label position={[f.ox, P(0, yHi)[1] + 0.3, 0]} size={0.15} color="#334155" anchorX="left">score red→blue</Label>
      <Line points={vals.slice(0, nShow + 1).map((v, k) => P(k, v))} color="#dc2626" lineWidth={2.6} />
      <Line points={[P(0, sR), P(20 * g, sR)]} color={VC} lineWidth={2.6} />
      <mesh position={P(c, sA)}><sphereGeometry args={[0.09, 16, 16]} /><meshBasicMaterial color="#dc2626" /></mesh>
      <mesh position={P(c, sR)}><sphereGeometry args={[0.09, 16, 16]} /><meshBasicMaterial color={VC} /></mesh>
      <Lines x={3.6} y={1.9} lines={[
        [`positions (${M0 + c}, ${N0 + c})`, '#334155', 0.18],
        ['added sine positions:', '#dc2626', 0.16],
        [`score = ${f2(sA)}`, '#dc2626', 0.22],
        ['RoPE (preview):', VC, 0.16],
        [`score = ${f2(sR)}`, VC, 0.22],
      ]} gap={0.38} />
      <Lines x={3.6} y={-0.3} lines={[
        ['(x+p_m)W_Q · (x+p_n)W_K mixes', GR, 0.14],
        ['content with each absolute position,', GR, 0.14],
        ['so the same distance 3 gives', GR, 0.14],
        [`${f2(Math.min(...vals))} … ${f2(Math.max(...vals))} as c moves`, '#b91c1c', 0.15],
      ]} gap={0.3} />
    </group>
  );
}
export function ProblemMovie() {
  const [c, setC] = useState(0);
  return (
    <Movie3D duration={1.8} camera={[0, 0.3, 10]} caption={() => 'Same two words, same distance 3: with added positions the score wanders; with RoPE it stays put'}
      controls={
        <label className="m3d-range">shift both words by c = <b>{c}</b>
          <input type="range" min={0} max={20} step={1} value={c} onChange={(e) => setC(Number(e.target.value))} />
        </label>
      }>
      <ProblemScene c={c} />
    </Movie3D>
  );
}

/* ================= 4. one 2-D pair rotating as the position grows ================= */
function RotateScene({ m }: { m: number }) {
  const v0 = QR.slice(0, 2), a = m * TH[0], c = Math.cos(a), s = Math.sin(a), v = rot(v0, a);
  return (
    <group>
      <Dial x={-2.7} y={0.15} r={1.75} vecs={[{ v: v0, color: '#93c5fd', tag: 'p = 0' }, { v, color: QC, tag: `p = ${m}` }]}
        arcs={[{ from: Math.atan2(v0[1], v0[0]), to: Math.atan2(v0[1], v0[0]) + a, color: '#f59e0b', rr: 0.32 }]}
        title={`pair 0 of q(red), θ = 1 rad per position`} sub={`angle = p·θ = ${m} × 1 = ${a.toFixed(2)} rad (${(a * 180 / Math.PI).toFixed(0)}°)`} />
      <Mat data={[[c, -s], [s, c]]} x={0.9} y={0.75} cell={0.62} title="R(angle)" shape={false} />
      <Label position={[1.85, 0.75, 0]} size={0.3} color="#334155">×</Label>
      <Mat data={[[v0[0]], [v0[1]]]} x={2.4} y={0.75} cell={0.62} title="[x, y]" shape={false} />
      <Label position={[2.95, 0.75, 0]} size={0.3} color="#334155">=</Label>
      <Mat data={[[v[0]], [v[1]]]} x={3.6} y={0.75} cell={0.62} title="rotated" shape={false} cells={[{ r: 0, c: 0, color: '#bfdbfe' }, { r: 1, c: 0, color: '#bfdbfe' }]} />
      <Lines x={2.2} y={-0.75} lines={[
        [`x' = ${v0[0]}×${f2(c)} − ${v0[1]}×${f2(s)} = ${f2(v[0])}`, QC, 0.16],
        [`y' = ${v0[0]}×${f2(s)} + ${v0[1]}×${f2(c)} = ${f2(v[1])}`, QC, 0.16],
        [`length before ${f2(Math.hypot(...v0))}, after ${f2(Math.hypot(v[0], v[1]))}: a turn, not a stretch`, '#334155', 0.15],
      ]} gap={0.36} />
    </group>
  );
}
export function RotateMovie() {
  const [m, setM] = useState(2);
  return (
    <Movie3D duration={1} camera={[0, 0.3, 10]} caption={() => `Position ${m}: multiply the pair by the rotation matrix R(${m}·θ). Each step along the text turns it by θ`}
      controls={
        <label className="m3d-range">position p <b>{m}</b>
          <input type="range" min={0} max={12} step={1} value={m} onChange={(e) => setM(Number(e.target.value))} />
        </label>
      }>
      <RotateScene m={m} />
    </Movie3D>
  );
}

/* ================= 5 + 6. rotate q at m and k at n, then dot them ================= */
function PairDials({ m, n, u = 1, y = 0.75, r = 1.25 }: { m: number; n: number; u?: number; y?: number; r?: number }) {
  return (
    <>
      {[0, 1].map((i) => {
        const q0 = QR.slice(2 * i, 2 * i + 2), k0 = KB.slice(2 * i, 2 * i + 2);
        const aq = m * TH[i] * u, ak = n * TH[i] * u;
        const q = rot(q0, aq), k = rot(k0, ak);
        const angQ = Math.atan2(q[1], q[0]), angK = Math.atan2(k[1], k[0]);
        let gap = angK - angQ; gap = ((gap + Math.PI) % TAU + TAU) % TAU - Math.PI;
        return (
          <Dial key={i} x={i === 0 ? -2.6 : 2.6} y={y} r={r} vecs={[{ v: q, color: QC, tag: `q@${m}` }, { v: k, color: KC, tag: `k@${n}` }]}
            fill={i === 0 ? '#eff6ff' : '#f5f3ff'} edge={i === 0 ? '#93c5fd' : '#c4b5fd'}
            arcs={[{ from: angQ, to: angQ + gap, color: '#f59e0b', rr: 0.42, width: 3 }]}
            title={i === 0 ? 'pair 0 (fast): θ₀ = 1' : 'pair 1 (slow): θ₁ = 0.01'}
            sub={`turns: q by ${f2(aq)}, k by ${f2(ak)} rad`} />
        );
      })}
    </>
  );
}
function RopeQKScene() {
  const t = useSceneTime();
  const u = ease(seg(t, 0.4, 3.2));
  const show = t > 3.4;
  const q = rope(QR, M0), k = rope(KB, N0);
  const p0 = pairDot(0, M0, N0), p1 = pairDot(1, M0, N0);
  return (
    <group>
      <PairDials m={M0} n={N0} u={u} />
      <Label position={[0, 2.3, 0]} size={0.17} color="#334155">{`q(red) = [${QR.join(', ')}] at m = ${M0}     k(blue) = [${KB.join(', ')}] at n = ${N0}`}</Label>
      {show && (
        <Lines x={0} y={-1.05} lines={[
          [`pair 0: ${f2(q[0])}×${f2(k[0])} + ${f2(q[1])}×${f2(k[1])} = ${f2(p0)}`, QC, 0.16],
          [`pair 1: ${f2(q[2])}×${f2(k[2])} + ${f2(q[3])}×${f2(k[3])} = ${f2(p1)}`, '#6d28d9', 0.16],
          [`score q·k = ${f2(p0)} + ${f2(p1)} = ${f3(p0 + p1)}`, '#b45309', 0.2],
        ]} gap={0.38} />
      )}
    </group>
  );
}
export function RopeQKMovie() {
  return (
    <Movie3D duration={5} camera={[0, 0.3, 10]} caption={(t) => (t < 3.3 ? `Rotate every pair: q by its position ${M0}·θ, k by its position ${N0}·θ` : 'Then the usual dot product: multiply matching numbers, add them up')}>
      <RopeQKScene />
    </Movie3D>
  );
}

export const PAIRS: [number, number][] = [[2, 5], [10, 13], [40, 43], [2, 9]];
function RelScene({ m, n }: { m: number; n: number }) {
  const p0 = pairDot(0, m, n), p1 = pairDot(1, m, n);
  return (
    <group>
      <PairDials m={m} n={n} y={0.85} r={1.2} />
      <Label position={[0, 2.35, 0]} size={0.17} color="#334155">{`red at m = ${m}, blue at n = ${n}:   m − n = ${m - n}`}</Label>
      <Lines x={0} y={-0.85} lines={[
        [`pair 0 gap: (${m} − ${n})×1 = ${(m - n) * TH[0]} rad   →  ${f2(p0)}`, QC, 0.16],
        [`pair 1 gap: (${m} − ${n})×0.01 = ${((m - n) * TH[1]).toFixed(2)} rad   →  ${f2(p1)}`, '#6d28d9', 0.16],
        [`score = ${f3(p0 + p1)}`, '#b45309', 0.22],
      ]} gap={0.36} />
      <Lines x={0} y={-2.0} lines={[[PAIRS.map(([a, b]) => `(${a},${b}): ${f3(ropeScore(a, b))}`).join('    '), GR, 0.15]]} />
    </group>
  );
}
export function RelMovie() {
  const [k, setK] = useState(0);
  const [m, n] = PAIRS[k];
  return (
    <Movie3D duration={1} camera={[0, 0.3, 10]} caption={() => (m - n === -3 ? 'Both arrows turned further, but the angle between them is the same, so the score is the same' : 'A different distance: a different angle between q and k, a different score')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Positions of red and blue">
          {PAIRS.map(([a, b], i) => <button key={i} type="button" aria-pressed={k === i} onClick={() => setK(i)}>{`m = ${a}, n = ${b}`}</button>)}
        </div>
      }>
      <RelScene m={m} n={n} />
    </Movie3D>
  );
}

/* ================= 7. many frequencies: fast and slow dials ================= */
const D8 = 8;
function FreqScene({ p, base }: { p: number; base: number }) {
  const th = [0, 1, 2, 3].map((i) => thetaOf(i, D8, base));
  const cols = ['#2563eb', '#0891b2', '#7c3aed', '#c2410c'];
  const fills = ['#eff6ff', '#ecfeff', '#f5f3ff', '#fff7ed'];
  const edges = ['#93c5fd', '#67e8f9', '#c4b5fd', '#fdba74'];
  const score = (dd: number) => th.reduce((s, w) => s + Math.cos(dd * w), 0) / 4;
  const f = { ox: -4.2, oy: -2.0, sx: 8.0 / 100, sy: 0.75, xMin: 0, xMax: 100, yMin: -1, yMax: 1 };
  const P = (x: number, y: number): Vec3 => [f.ox + x * f.sx, f.oy + (y + 1) * f.sy, 0.03];
  const pts = Array.from({ length: 401 }, (_, j) => P(j / 4, score(j / 4)));
  return (
    <group>
      {th.map((w, i) => {
        const a = p * w;
        return (
          <Dial key={i} x={-3.6 + i * 2.4} y={1.45} r={0.62} vecs={[{ v: rot([1, 0], a), color: cols[i] }]} fill={fills[i]} edge={edges[i]}
            arcs={[{ from: 0, to: Math.min(a, TAU), color: '#f59e0b', rr: 0.35 }]}
            title={`θ${'₀₁₂₃'[i]} = ${w >= 0.1 ? f2(w) : w.toFixed(4)}`} sub={`${f2(a)} rad = ${(a / TAU).toFixed(2)} turns`} />
        );
      })}
      <Line points={[P(0, -1), P(100, -1)]} color="#334155" lineWidth={2} />
      <Line points={[P(0, -1), P(0, 1)]} color="#334155" lineWidth={2} />
      <Line points={[P(0, 0), P(100, 0)]} color="#e2e8f0" lineWidth={1} />
      <Line points={pts} color="#b45309" lineWidth={2.4} />
      <mesh position={P(p, score(p))}><sphereGeometry args={[0.08, 16, 16]} /><meshBasicMaterial color="#b45309" /></mesh>
      {[-1, 0, 1].map((v) => <Label key={v} position={[f.ox - 0.2, P(0, v)[1], 0]} size={0.14} color={GR}>{String(v)}</Label>)}
      {[0, 50, 100].map((v) => <Label key={v} position={[P(v, -1)[0], f.oy - 0.22, 0]} size={0.14} color={GR}>{String(v)}</Label>)}
      <Label position={[f.ox + 4.4, P(0, 1)[1] + 0.2, 0]} size={0.15} color="#b45309">{`score of identical q, k at distance Δ (mean of 4 cosines): Δ = ${p} → ${f2(score(p))}`}</Label>
    </group>
  );
}
export function FreqMovie() {
  const [p, setP] = useState(5);
  const [base, setBase] = useState(BASE);
  return (
    <Movie3D duration={1} camera={[0, 0.3, 10]} caption={() => `d = 8 gives 4 pairs. At distance ${p} the fast pair has spun ${(p / TAU).toFixed(1)} turns; the slowest has barely moved`}
      controls={
        <div>
          <div className="lsn-pills" role="group" aria-label="RoPE base">
            {[100, 10000, 500000].map((b) => <button key={b} type="button" aria-pressed={base === b} onClick={() => setBase(b)}>{`base ${b.toLocaleString('en-US')}`}</button>)}
          </div>
          <label className="m3d-range">position / distance <b>{p}</b>
            <input type="range" min={0} max={100} step={1} value={p} onChange={(e) => setP(Number(e.target.value))} />
          </label>
        </div>
      }>
      <FreqScene p={p} base={base} />
    </Movie3D>
  );
}

/* ================= 8. where RoPE sits: q and k rotated, v untouched, in every layer ================= */
export const VB = [0.3, 0.9, -0.2, 0.5];
function WhereScene() {
  const t = useSceneTime();
  const u = ease(seg(t, 0.8, 2.6));
  const qR = rope(QR, M0 * u), kR = rope(KB, N0 * u);
  const rows: { name: string; v: number[]; r: number[]; col: string; y: number; rotOn: boolean }[] = [
    { name: `q (red, m = ${M0})`, v: QR, r: qR, col: '#dbeafe', y: 1.45, rotOn: true },
    { name: `k (blue, n = ${N0})`, v: KB, r: kR, col: '#ffedd5', y: 0.25, rotOn: true },
    { name: `v (blue)`, v: VB, r: VB, col: '#dcfce7', y: -0.95, rotOn: false },
  ];
  return (
    <group>
      {rows.map((row) => (
        <group key={row.name}>
          <Mat data={[row.v]} x={-2.6} y={row.y} cell={0.5} shape={false} />
          <Label position={[-3.75, row.y, 0]} size={0.16} color="#334155" anchorX="right">{row.name}</Label>
          <Arrow from={[-1.4, row.y, 0]} to={[0.4, row.y, 0]} color={row.rotOn ? '#f59e0b' : '#94a3b8'} width={2.4} />
          <Label position={[-0.5, row.y + 0.26, 0]} size={0.15} color={row.rotOn ? '#b45309' : GR}>{row.rotOn ? `× R(${row.name.startsWith('q') ? M0 : N0}·θ)` : 'unchanged'}</Label>
          <Mat data={[row.r]} x={1.6} y={row.y} cell={0.5} shape={false} cells={row.rotOn ? [0, 1, 2, 3].map((c) => ({ r: 0, c, color: row.col })) : []} />
        </group>
      ))}
      <Lines x={3.95} y={1.65} lines={[
        ['q·k = score', '#b45309', 0.17],
        [`= ${f3(ropeScore(M0 * u, N0 * u))}`, '#b45309', 0.17],
        ['v is only mixed', VC, 0.15],
        ['by the weights', VC, 0.15],
      ]} />
      <Lines x={0} y={-1.75} lines={[
        ['repeated in every attention layer and every head, on the fresh q and k of that layer', '#334155', 0.15],
        ['no parameters to learn: the angles come from the formula, the token embedding stays position-free', GR, 0.14],
      ]} gap={0.32} />
    </group>
  );
}
export function WhereMovie() {
  return (
    <Movie3D duration={3.5} camera={[0, 0.3, 10]} caption={(t) => (t < 0.8 ? 'Inside attention: each token has made its q, k and v' : 'RoPE turns q and k by their own positions; v keeps its numbers')}>
      <WhereScene />
    </Movie3D>
  );
}

/* ================= 9. longer context than training: interpolation and NTK scaling ================= */
export const L_TRAIN = 2048;
type Ext = 'none' | 'pi' | 'ntk';
/** angle of pair i at position p after a context extension by factor s */
export function extAngle(i: number, p: number, s: number, how: Ext) {
  if (how === 'pi') return (p / s) * thetaOf(i, D8);
  if (how === 'ntk') return p * thetaOf(i, D8, BASE * Math.pow(s, D8 / (D8 - 2)));
  return p * thetaOf(i, D8);
}
function ExtScene({ s, how }: { s: number; how: Ext }) {
  const L = L_TRAIN * s;
  return (
    <group>
      {[0, 1, 2, 3].map((i) => {
        const trained = L_TRAIN * thetaOf(i, D8);
        const reach = extAngle(i, L, s, how);
        const step = extAngle(i, 1, s, how);
        const beyond = reach > trained + 1e-9 && trained < TAU;
        const x = -3.6 + i * 2.4;
        return (
          <group key={i}>
            <Dial x={x} y={0.95} r={0.8} vecs={[{ v: rot([1, 0], reach), color: beyond ? '#dc2626' : '#15803d' }]}
              fill={beyond ? '#fef2f2' : '#f0fdf4'} edge={beyond ? '#fca5a5' : '#86efac'}
              arcs={[{ from: 0, to: Math.min(trained, TAU), color: '#16a34a', rr: 0.55, width: 4 }, ...(beyond ? [{ from: trained, to: Math.min(reach, TAU), color: '#dc2626', rr: 0.75, width: 4 }] : [])]}
              title={`pair ${i}: θ = ${thetaOf(i, D8) >= 0.1 ? f2(thetaOf(i, D8)) : thetaOf(i, D8).toFixed(3)}`} />
            <Lines x={x} y={-0.25} lines={[
              [`trained up to ${trained >= TAU ? 'all angles' : f2(trained) + ' rad'}`, '#15803d', 0.14],
              [`now reaches ${f2(reach)} rad`, beyond ? '#dc2626' : '#334155', 0.14],
              [`neighbour step ${step >= 0.1 ? f2(step) : step.toFixed(4)}`, step < thetaOf(i, D8) - 1e-12 ? '#b45309' : '#334155', 0.14],
            ]} gap={0.28} />
          </group>
        );
      })}
      <Label position={[0, 2.4, 0]} size={0.17} color="#334155">{`trained on ${L_TRAIN} tokens, now reading ${L.toLocaleString('en-US')} (×${s})`}</Label>
      <Lines x={0} y={-1.45} lines={how === 'none' ? [
        [s === 1 ? 'inside the training length: every angle was seen' : 'slow pair 3 swings past anything seen in training (red): attention breaks', s === 1 ? '#15803d' : '#dc2626', 0.16],
      ] : how === 'pi' ? [
        ['position interpolation: use p / s, so every angle fits the trained range again', '#15803d', 0.16],
        [`cost: the fast pair's step between neighbours shrinks from 1 to ${f2(1 / s)} rad: nearby words blur`, '#b45309', 0.15],
      ] : [
        [`NTK-aware: raise the base to ${Math.round(BASE * Math.pow(s, D8 / (D8 - 2))).toLocaleString('en-US')} so slow pairs shrink, fast pairs barely change`, '#15803d', 0.16],
        ['YaRN refines this per pair (no change for fast pairs, full interpolation for slow ones)', GR, 0.15],
      ]} gap={0.34} />
    </group>
  );
}
export function ExtMovie() {
  const [s, setS] = useState(4);
  const [how, setHow] = useState<Ext>('none');
  return (
    <Movie3D duration={1} camera={[0, 0.3, 10]} caption={() => (how === 'none' ? 'Longer text means bigger angles, and the slow pairs reach angles never seen in training' : how === 'pi' ? 'Squeeze the positions: all angles back in range, but neighbours sit closer together' : 'Stretch the base instead: slow pairs squeezed, fast pairs keep their detail')}
      controls={
        <div>
          <div className="lsn-pills" role="group" aria-label="Extension method">
            <button type="button" aria-pressed={how === 'none'} onClick={() => setHow('none')}>Do nothing</button>
            <button type="button" aria-pressed={how === 'pi'} onClick={() => setHow('pi')}>Position interpolation</button>
            <button type="button" aria-pressed={how === 'ntk'} onClick={() => setHow('ntk')}>NTK base scaling</button>
          </div>
          <label className="m3d-range">context stretch s = <b>{s}×</b>
            <input type="range" min={1} max={8} step={1} value={s} onChange={(e) => setS(Number(e.target.value))} />
          </label>
        </div>
      }>
      <ExtScene s={s} how={how} />
    </Movie3D>
  );
}

/* ================= 10. ALiBi: no rotation, a distance penalty added to the scores ================= */
const NA = 6;
// content scores of query position 5 against keys 0..5 (red at 2 is key index 2)
export const ROWS = [0.4, 0.9, 1.6, 0.2, 0.7, 1.0];
function AlibiScene({ slope }: { slope: number }) {
  const bias = Array.from({ length: NA }, (_, i) => Array.from({ length: NA }, (_, j) => (j > i ? -Infinity : -slope * (i - j))));
  const row = NA - 1, fin = ROWS.map((s, j) => s + bias[row][j]), w = softmax(fin), w0 = softmax(ROWS);
  return (
    <group>
      <Mat data={bias} x={-2.9} y={0.55} cell={0.46} title={`bias = −slope × distance, slope ${slope}`} shape={false} rowLabels={bias.map((_, i) => `q${i}`)} colLabels={bias.map((_, j) => `k${j}`)} hlRow={row} digits={2} />
      <Lines x={2.2} y={2.25} lines={[[`query at position ${row}: score + bias → softmax`, '#334155', 0.16]]} />
      {ROWS.map((s, j) => {
        const x = 0.6 + j * 0.68, h0 = w0[j] * 2.2, h = w[j] * 2.2;
        return (
          <group key={j} position={[x, -1.45, 0]}>
            <mesh position={[-0.13, h0 / 2, 0]}><boxGeometry args={[0.22, Math.max(0.01, h0), 0.12]} /><meshBasicMaterial color="#cbd5e1" /></mesh>
            <mesh position={[0.13, h / 2, 0]}><boxGeometry args={[0.22, Math.max(0.01, h), 0.12]} /><meshBasicMaterial color="#a78bfa" /></mesh>
            <Label position={[0.13, h + 0.17, 0]} size={0.14} color="#6d28d9">{f2(w[j])}</Label>
            <Label position={[0, -0.2, 0]} size={0.14} color={GR}>{`k${j}`}</Label>
            <Label position={[0, -0.45, 0]} size={0.14} color="#334155">{`${s.toFixed(1)}${bias[row][j] === 0 ? '' : bias[row][j].toFixed(1)}`}</Label>
          </group>
        );
      })}
      <Lines x={2.3} y={1.75} lines={[
        ['grey: weights with no bias', GR, 0.14],
        ['purple: weights with ALiBi', '#6d28d9', 0.14],
      ]} gap={0.28} />
    </group>
  );
}
export function AlibiMovie() {
  const [slope, setSlope] = useState(0.5);
  return (
    <Movie3D duration={1} camera={[0, 0.3, 10]} caption={() => 'ALiBi leaves q and k alone and subtracts a penalty that grows with distance; each head has its own slope'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Head slope">
          {[0.0625, 0.25, 0.5, 1].map((v) => <button key={v} type="button" aria-pressed={slope === v} onClick={() => setSlope(v)}>{`slope ${v}`}</button>)}
        </div>
      }>
      <AlibiScene slope={slope} />
    </Movie3D>
  );
}

/* ================= recap: both words march forward together, the score holds ================= */
function RecapScene() {
  const t = useSceneTime();
  const c = Math.floor(lerp(0, 30, seg(t, 0.5, 8)));
  return (
    <group>
      <PairDials m={M0 + c} n={N0 + c} y={0.9} r={1.2} />
      <Label position={[0, 2.38, 0]} size={0.17} color="#334155">{`red at ${M0 + c}, blue at ${N0 + c}: both shifted by ${c}`}</Label>
      <Lines x={0} y={-0.85} lines={[
        [`RoPE score = ${f3(ropeScore(M0 + c, N0 + c))}  (fixed: it depends only on m − n = −3)`, '#b45309', 0.2],
        [`added sine positions would give ${f2(addScore(M0 + c, N0 + c))} here`, '#dc2626', 0.16],
      ]} gap={0.4} />
      <Lines x={0} y={-1.85} lines={[['rotate q and k pair by pair by p·θᵢ → dot product sees only the angle between them', GR, 0.15]]} />
    </group>
  );
}
export function RecapMovie() {
  return (
    <Movie3D duration={9} loop camera={[0, 0.3, 10]} caption={(t) => (t < 4 ? 'Each word turns its q or k by its own position' : 'Both move on together: the angle between them, and the score, never change')}>
      <RecapScene />
    </Movie3D>
  );
}
