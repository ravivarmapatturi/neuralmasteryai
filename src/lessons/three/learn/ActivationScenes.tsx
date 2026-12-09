/**
 * Activation functions, computed for real: values and slopes on a plot, the gradient that survives a
 * 12-layer chain, dying ReLU on a seeded 100 -> 200 layer, and naive vs stable softmax.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Curve, Label, Plot2D, Scatter, fp, gaussFn, rng, type Frame } from '../mech';

/* ---------- the functions ---------- */
const sig = (z: number) => 1 / (1 + Math.exp(-z));
/** erf, Abramowitz-Stegun 7.1.26 (|error| < 1.5e-7). */
export function erf(x: number) {
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
const phi = (z: number) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
export type ActName = 'sigmoid' | 'tanh' | 'relu' | 'leaky' | 'gelu' | 'silu';
export const ACTS: Record<ActName, { f: (z: number) => number; d: (z: number) => number; color: string; label: string }> = {
  sigmoid: { f: sig, d: (z) => sig(z) * (1 - sig(z)), color: '#7c3aed', label: 'sigmoid' },
  tanh: { f: Math.tanh, d: (z) => 1 - Math.tanh(z) ** 2, color: '#2563eb', label: 'tanh' },
  relu: { f: (z) => Math.max(0, z), d: (z) => (z > 0 ? 1 : 0), color: '#dc2626', label: 'ReLU' },
  leaky: { f: (z) => (z > 0 ? z : 0.01 * z), d: (z) => (z > 0 ? 1 : 0.01), color: '#ea580c', label: 'leaky ReLU' },
  gelu: { f: (z) => z * Phi(z), d: (z) => Phi(z) + z * phi(z), color: '#059669', label: 'GELU' },
  silu: { f: (z) => z * sig(z), d: (z) => sig(z) * (1 + z * (1 - sig(z))), color: '#0891b2', label: 'SiLU' },
};
export const ZS = [-3, -1, 0, 1, 3];
export const TABLE = (Object.keys(ACTS) as ActName[]).map((k) => ({ k, f: ZS.map(ACTS[k].f), d: ZS.map(ACTS[k].d) }));
/** minimum of GELU and SiLU on a fine grid */
export const MINS = (['gelu', 'silu'] as const).map((k) => { let m = Infinity, at = 0; for (let z = -4; z <= 0; z += 0.001) { const v = ACTS[k].f(z); if (v < m) { m = v; at = z; } } return { k, m, at }; });

/* ---------- 1. value and slope ---------- */
const FV: Frame = { ox: -4.3, oy: -1.0, sx: 0.5, sy: 0.62, xMin: -4, xMax: 4, yMin: -1.2, yMax: 3.2 };
const r3 = (v: number) => (Math.abs(v) < 5e-4 ? '0' : v.toFixed(3));
function CurveScene({ act }: { act: ActName }) {
  const t = useSceneTime();
  const A = ACTS[act];
  return (
    <group>
      <Plot2D f={FV} grow={seg(t, 0, 0.6)} xTicks={[-4, -2, 0, 2, 4]} yTicks={[-1, 0, 1, 2, 3]} xLabel="z (pre-activation)" />
      <Curve f={FV} fn={A.f} color={A.color} draw={seg(t, 0.4, 2)} width={4} />
      <Curve f={FV} fn={A.d} color="#64748b" draw={seg(t, 1.6, 3)} width={2.5} dashed />
      <Scatter f={FV} pts={ZS.map((z) => [z, A.f(z)] as [number, number])} colors={A.color} show={seg(t, 2.2, 3)} />
      <Label position={[-3.9, 2.25, 0]} size={0.16} color={A.color} anchorX="left">{`solid: ${A.label}(z)`}</Label>
      <Label position={[-3.9, 1.95, 0]} size={0.14} color="#475569" anchorX="left">{"dashed: slope f'(z), which multiplies every gradient"}</Label>
      <group position={[2.0, 1.2, 0]}>
        <Label position={[0, 0.4, 0]} size={0.14} color="#334155">{"z      f(z)     f'(z)"}</Label>
        {ZS.map((z, i) => (
          <Label key={`row${z}`} position={[0, 0.05 - i * 0.3, 0]} size={0.14} color={i === 2 ? '#0f172a' : '#475569'}>{`${String(z).padStart(2)}   ${r3(A.f(z)).padStart(6)}   ${r3(A.d(z)).padStart(6)}`}</Label>
        ))}
      </group>
    </group>
  );
}
export function CurveMovie({ initial = 'sigmoid' as ActName }: { initial?: ActName }) {
  const [a, setA] = useState<ActName>(initial);
  return (
    <Movie3D key={a} duration={3.2} camera={[0, 0.2, 9.6]} caption={() => `${ACTS[a].label}: the forward value bends the signal, the slope decides how much gradient gets back`}
      controls={<div className="lsn-pills" role="group" aria-label="Activation">{(Object.keys(ACTS) as ActName[]).map((k) => <button key={k} type="button" aria-pressed={a === k} onClick={() => setA(k)}>{ACTS[k].label}</button>)}</div>}>
      <CurveScene act={a} />
    </Movie3D>
  );
}

/* ---------- 2. gradient through depth ---------- */
/** Backprop a unit gradient through a seeded 12-layer, width-32 MLP and record the gradient norm at each layer. */
export function depthGrad(act: ActName, L = 12, W = 32) {
  const g = gaussFn(rng(5));
  const A = ACTS[act];
  const gain = act === 'relu' ? Math.sqrt(2) : 1; // He for ReLU, Xavier-like otherwise
  const Ws = Array.from({ length: L }, () => Array.from({ length: W }, () => Array.from({ length: W }, () => (g() * gain) / Math.sqrt(W))));
  let h = Array.from({ length: W }, () => g());
  const zs: number[][] = [];
  for (const M of Ws) { const z = M.map((row) => row.reduce((s, w, j) => s + w * h[j], 0)); zs.push(z); h = z.map(A.f); }
  let d = Array.from({ length: W }, () => 1 / Math.sqrt(W));
  const norms: number[] = [];
  for (let l = L - 1; l >= 0; l--) {
    const dz = d.map((v, i) => v * A.d(zs[l][i]));
    d = Array.from({ length: W }, (_, j) => Ws[l].reduce((s, row, i) => s + row[j] * dz[i], 0));
    norms.unshift(Math.sqrt(d.reduce((s, v) => s + v * v, 0)));
  }
  return norms;
}
export const DEPTH = (['sigmoid', 'tanh', 'relu'] as ActName[]).map((k) => ({ k, n: depthGrad(k) }));
function DepthScene({ act }: { act: ActName }) {
  const t = useSceneTime();
  const n = DEPTH.find((d) => d.k === act)!.n;
  const logs = n.map((v) => Math.max(0, 8 + Math.log10(v)));
  return (
    <group>
      <Bars values={logs} labels={n.map((_, i) => `${i + 1}`)} x={0} y={-1.7} width={0.42} gap={0.25} maxH={3.2} scaleMax={8.5} colors={ACTS[act].color} grow={seg(t, 0.2, 2)}
        fmt={(_, i) => n[i].toExponential(0)} />
      <Label position={[0, -2.3, 0]} size={0.14} color="#475569">layer (1 = closest to the input); bar height is log10 of the gradient norm</Label>
      <Label position={[0, 2.0, 0]} size={0.16} color="#334155">{`${ACTS[act].label}: gradient reaching layer 1 = ${n[0].toExponential(1)} (layer 12 = ${n[11].toExponential(1)})`}</Label>
    </group>
  );
}
export function DepthMovie() {
  const [a, setA] = useState<ActName>('sigmoid');
  return (
    <Movie3D key={a} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'The same unit gradient, backpropagated through 12 seeded layers of width 32'}
      controls={<div className="lsn-pills" role="group" aria-label="Activation">{(['sigmoid', 'tanh', 'relu'] as ActName[]).map((k) => <button key={k} type="button" aria-pressed={a === k} onClick={() => setA(k)}>{ACTS[k].label}</button>)}</div>}>
      <DepthScene act={a} />
    </Movie3D>
  );
}

/* ---------- 3. dying ReLU ---------- */
/** A seeded Linear(100, 200) with PyTorch-style uniform init, 2,000 Gaussian inputs: which units never fire? */
export function deadUnits(shift: number, IN = 100, OUT = 200, N = 2000) {
  const u = rng(42), g = gaussFn(rng(43));
  const b = 1 / Math.sqrt(IN);
  const Wt = Array.from({ length: OUT }, () => Array.from({ length: IN }, () => (u() * 2 - 1) * b));
  const bias = Array.from({ length: OUT }, () => (u() * 2 - 1) * b);
  const fired = new Array(OUT).fill(false);
  for (let n = 0; n < N; n++) {
    const x = Array.from({ length: IN }, () => g());
    for (let o = 0; o < OUT; o++) if (!fired[o]) { let z = bias[o] + shift; for (let i = 0; i < IN; i++) z += Wt[o][i] * x[i]; if (z > 0) fired[o] = true; }
  }
  return fired.map((f) => !f);
}
export const DEAD = [0, -1.5, -2, -5].map((s) => { const d = deadUnits(s); return { s, dead: d, frac: d.filter(Boolean).length / d.length }; });
function DeadScene({ shift }: { shift: number }) {
  const t = useSceneTime();
  const D = DEAD.find((d) => d.s === shift)!;
  const show = seg(t, 0.2, 2.2);
  return (
    <group>
      {D.dead.map((dead, i) => {
        const on = i / D.dead.length < show;
        const x = -4.2 + (i % 25) * 0.35, y = 1.6 - Math.floor(i / 25) * 0.4;
        return (
          <mesh key={`u${i}`} position={[x, y, 0]} scale={on ? 1 : 0.3}>
            <sphereGeometry args={[0.12, 14, 14]} />
            <meshStandardMaterial color={!on ? '#e2e8f0' : dead ? '#334155' : '#f59e0b'} />
          </mesh>
        );
      })}
      <Label position={[0, -1.9, 0]} size={0.17} color="#334155">{`bias shifted by ${shift}: ${(D.frac * 100).toFixed(1)}% of 200 units output 0 on all 2,000 inputs`}</Label>
      <Label position={[0, -2.3, 0]} size={0.14} color="#475569">orange = fired at least once (gets gradient); dark = dead (zero gradient from every example)</Label>
    </group>
  );
}
export function DeadMovie() {
  const [s, setS] = useState(-2);
  return (
    <Movie3D key={s} duration={2.6} camera={[0, 0.2, 9.6]} caption={() => 'One bad update pushes every bias down: ReLU units whose input never turns positive can never recover'}
      controls={<div className="lsn-pills" role="group" aria-label="Bias shift">{DEAD.map((d) => <button key={d.s} type="button" aria-pressed={s === d.s} onClick={() => setS(d.s)}>{`shift ${d.s}`}</button>)}</div>}>
      <DeadScene shift={s} />
    </Movie3D>
  );
}

/* ---------- 4. softmax overflow ---------- */
export const SCORES = [1000, 1001, 1002];
export const NAIVE = SCORES.map((s) => Math.exp(s) / SCORES.reduce((a, b) => a + Math.exp(b), 0));
export const STABLE = (() => { const m = Math.max(...SCORES); const e = SCORES.map((s) => Math.exp(s - m)); const Z = e.reduce((a, b) => a + b, 0); return e.map((v) => v / Z); })();
function SoftmaxScene({ stable }: { stable: boolean }) {
  const t = useSceneTime();
  const p = stable ? STABLE : NAIVE;
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.16} color="#334155">{stable ? 'subtract the max first: exp(-2), exp(-1), exp(0) = 0.135, 0.368, 1' : 'exp(1000) = Infinity in float64, and Infinity / Infinity = NaN'}</Label>
      <Bars values={p.map((v) => (Number.isFinite(v) ? v : 0))} labels={SCORES.map((s) => `score ${s}`)} x={0} y={-1.6} width={1.0} gap={0.9} maxH={3} scaleMax={1}
        colors={stable ? '#16a34a' : '#ef4444'} grow={seg(t, 0.2, 1.6)} fmt={(_, i) => (Number.isFinite(p[i]) ? p[i].toFixed(4) : 'NaN')} />
      <Label position={[0, -2.3, 0]} size={0.14} color="#475569">{stable ? `sum = ${STABLE.reduce((a, b) => a + b, 0).toFixed(4)}` : 'every probability is NaN: the loss and every gradient become NaN too'}</Label>
    </group>
  );
}
export function SoftmaxMovie() {
  const [s, setS] = useState(false);
  return (
    <Movie3D key={String(s)} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Softmax of scores near 1,000, computed in JavaScript doubles'}
      controls={<div className="lsn-pills" role="group" aria-label="Softmax">{[false, true].map((v) => <button key={String(v)} type="button" aria-pressed={s === v} onClick={() => setS(v)}>{v ? 'stable' : 'naive'}</button>)}</div>}>
      <SoftmaxScene stable={s} />
    </Movie3D>
  );
}
export { fp };
