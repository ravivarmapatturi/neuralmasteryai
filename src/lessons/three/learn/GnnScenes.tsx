/**
 * A real 2-layer GCN (Kipf and Welling) trained in the browser on Zachary's karate club with only the two leaders
 * labelled, the same model with the edges removed, and over-smoothing measured by repeated propagation.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Label, gaussFn, rng, type Vec3 } from '../mech';

export const N = 34;
const ADJ: Record<number, number[]> = {
  0: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 17, 19, 21, 31], 1: [2, 3, 7, 13, 17, 19, 21, 30], 2: [3, 7, 8, 9, 13, 27, 28, 32], 3: [7, 12, 13],
  4: [6, 10], 5: [6, 10, 16], 6: [16], 8: [30, 32, 33], 9: [33], 13: [33], 14: [32, 33], 15: [32, 33], 18: [32, 33], 19: [33], 20: [32, 33], 22: [32, 33],
  23: [25, 27, 29, 32, 33], 24: [25, 27, 31], 25: [31], 26: [29, 33], 27: [33], 28: [31, 33], 29: [32, 33], 30: [32, 33], 31: [32, 33], 32: [33],
};
export const EDGES: [number, number][] = Object.entries(ADJ).flatMap(([a, bs]) => bs.map((b) => [Number(a), b] as [number, number]));
const HI = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 16, 17, 19, 21]);
export const LABELS = Array.from({ length: N }, (_, i) => (HI.has(i) ? 0 : 1));
type M = number[][];
const zeros = (r: number, c: number): M => Array.from({ length: r }, () => new Array(c).fill(0));
const mm = (A: M, B: M): M => A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
const tr = (A: M): M => A[0].map((_, j) => A.map((r) => r[j]));
/** Â = D^-1/2 (A + I) D^-1/2, or the identity when the graph is removed */
export function normAdj(useEdges: boolean): M {
  const A = zeros(N, N);
  for (let i = 0; i < N; i++) A[i][i] = 1;
  if (useEdges) for (const [a, b] of EDGES) { A[a][b] = 1; A[b][a] = 1; }
  const d = A.map((r) => 1 / Math.sqrt(r.reduce((s, v) => s + v, 0)));
  return A.map((r, i) => r.map((v, j) => v * d[i] * d[j]));
}
/** GCN: softmax(Â relu(Â X W1) W2), X = I, trained on nodes 0 and 33 with Adam (lr 0.01, L2 5e-4) for 200 steps. */
export function trainGCN(useEdges: boolean, seed = 0) {
  const g = gaussFn(rng(seed + 100));
  const Ah = normAdj(useEdges);
  let W1 = Array.from({ length: N }, () => Array.from({ length: 16 }, () => g() * 0.1));
  let W2 = Array.from({ length: 16 }, () => [g() * 0.1, g() * 0.1]);
  const params = () => [...W1.flat(), ...W2.flat()];
  let m = new Array(N * 16 + 32).fill(0), v = new Array(N * 16 + 32).fill(0);
  const train = [0, 33];
  const snaps: number[][] = [];
  const predict = () => { const H = mm(Ah, W1).map((r) => r.map((x) => Math.max(0, x))); return mm(mm(Ah, H), W2); };
  for (let t = 1; t <= 200; t++) {
    const pre = mm(Ah, W1), H = pre.map((r) => r.map((x) => Math.max(0, x))), AH = mm(Ah, H), Z = mm(AH, W2);
    const dZ = zeros(N, 2);
    for (const i of train) { const mx = Math.max(...Z[i]); const e = Z[i].map((z) => Math.exp(z - mx)); const s = e[0] + e[1]; dZ[i] = e.map((x, k) => (x / s - (LABELS[i] === k ? 1 : 0)) / train.length); }
    const gW2 = mm(tr(AH), dZ).map((r, i) => r.map((x, j) => x + 5e-4 * W2[i][j]));
    const dH = mm(mm(Ah, dZ), tr(W2)).map((r, i) => r.map((x, j) => (pre[i][j] > 0 ? x : 0)));
    const gW1 = mm(Ah, dH).map((r, i) => r.map((x, j) => x + 5e-4 * W1[i][j]));
    const gr = [...gW1.flat(), ...gW2.flat()], p = params();
    m = m.map((mi, i) => 0.9 * mi + 0.1 * gr[i]); v = v.map((vi, i) => 0.999 * vi + 0.001 * gr[i] ** 2);
    const np = p.map((pi, i) => pi - (0.01 * (m[i] / (1 - 0.9 ** t))) / (Math.sqrt(v[i] / (1 - 0.999 ** t)) + 1e-8));
    W1 = Array.from({ length: N }, (_, i) => np.slice(i * 16, i * 16 + 16));
    W2 = Array.from({ length: 16 }, (_, i) => np.slice(N * 16 + i * 2, N * 16 + i * 2 + 2));
    if (t % 10 === 0 || t === 1) snaps.push(predict().map((z) => 1 / (1 + Math.exp(-(z[1] - z[0])))));
  }
  const p1 = snaps.at(-1)!;
  const others = Array.from({ length: N }, (_, i) => i).filter((i) => i !== 0 && i !== 33);
  const acc = others.filter((i) => (p1[i] > 0.5 ? 1 : 0) === LABELS[i]).length / others.length;
  return { snaps, acc };
}
export const GCN = { graph: trainGCN(true), none: trainGCN(false) };

/** deterministic force layout */
export const POS: [number, number][] = (() => {
  const r = rng(5);
  let P = Array.from({ length: N }, (_, i) => [LABELS[i] ? 1 : -1 + (r() - 0.5), (r() - 0.5) * 2] as [number, number]);
  for (let it = 0; it < 400; it++) {
    const F = P.map(() => [0, 0]);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j) { const dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], d2 = dx * dx + dy * dy + 0.01; F[i][0] += (0.05 * dx) / d2; F[i][1] += (0.05 * dy) / d2; }
    for (const [a, b] of EDGES) { const dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1]; F[a][0] += 0.05 * dx; F[a][1] += 0.05 * dy; F[b][0] -= 0.05 * dx; F[b][1] -= 0.05 * dy; }
    P = P.map((p, i) => [p[0] + Math.max(-0.1, Math.min(0.1, F[i][0] - 0.01 * p[0])), p[1] + Math.max(-0.1, Math.min(0.1, F[i][1] - 0.01 * p[1]))]);
  }
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return P.map(([x, y]) => [-3.9 + ((x - x0) / (x1 - x0)) * 5.6, -2.2 + ((y - y0) / (y1 - y0)) * 4.1]);
})();
const mix = (p: number) => { const a = [37, 99, 235], b = [220, 38, 38]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * p)).join(',')})`; };

/* ---------- 1. GCN training ---------- */
function GcnScene({ edges }: { edges: boolean }) {
  const t = useSceneTime();
  const run = edges ? GCN.graph : GCN.none;
  const k = Math.min(run.snaps.length - 1, Math.floor(seg(t, 0.6, 4.6) * run.snaps.length));
  const p = run.snaps[k];
  const at = (i: number): Vec3 => [POS[i][0], POS[i][1], 0];
  return (
    <group>
      {EDGES.map(([a, b]) => <Line key={`e${a}-${b}`} points={[at(a), at(b)]} color={edges ? '#cbd5e1' : '#f1f5f9'} lineWidth={1.2} />)}
      {POS.map((_, i) => (
        <group key={`n${i}`}>
          <mesh position={at(i)}><sphereGeometry args={[i === 0 || i === 33 ? 0.17 : 0.11, 18, 18]} /><meshStandardMaterial color={mix(p[i])} /></mesh>
          {(p[i] > 0.5 ? 1 : 0) !== LABELS[i] && k === run.snaps.length - 1 && <mesh position={[at(i)[0], at(i)[1], -0.05]}><ringGeometry args={[0.15, 0.2, 24]} /><meshBasicMaterial color="#f59e0b" /></mesh>}
        </group>
      ))}
      <Label position={[3.0, 2.1, 0]} size={0.15} color="#334155">{`training step ${k === 0 ? 1 : k * 10}`}</Label>
      <Label position={[3.0, 1.75, 0]} size={0.14} color="#475569">2 of 34 nodes labelled (big)</Label>
      {k === run.snaps.length - 1 && <Label position={[3.0, 1.3, 0]} size={0.16} color="#b45309">{`accuracy on the other 32: ${(run.acc * 100).toFixed(0)}%`}</Label>}
      <Label position={[3.0, 0.85, 0]} size={0.13} color="#475569">orange ring = wrong side</Label>
    </group>
  );
}
export function GcnMovie() {
  const [e, setE] = useState(true);
  return (
    <Movie3D key={String(e)} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Karate club: blue = Mr. Hi\'s side, red = the officer\'s; colour is the GCN\'s current prediction'}
      controls={<div className="lsn-pills" role="group" aria-label="Graph">{[true, false].map((v) => <button key={String(v)} type="button" aria-pressed={e === v} onClick={() => setE(v)}>{v ? 'with edges' : 'edges removed (Â = I)'}</button>)}</div>}>
      <GcnScene edges={e} />
    </Movie3D>
  );
}

/* ---------- 2. over-smoothing ---------- */
/** Start from one-hot features, apply Â k times; mean distance of node rows to their average row (relative to k = 0). */
export const SMOOTH = (() => {
  const A = normAdj(true);
  let H: M = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => (i === j ? 1 : 0)));
  const spread = (X: M) => { const nrm = X.map((r) => { const s = Math.hypot(...r); return r.map((v) => v / s); }); const mu = nrm[0].map((_, j) => nrm.reduce((s, r) => s + r[j], 0) / N); return nrm.reduce((s, r) => s + Math.hypot(...r.map((v, j) => v - mu[j])), 0) / N; };
  const out = [spread(H)];
  for (let k = 1; k <= 32; k++) { H = mm(A, H); if ([1, 2, 4, 8, 16, 32].includes(k)) out.push(spread(H)); }
  return out.map((v) => v / out[0]);
})();
export const SMOOTH_K = [0, 1, 2, 4, 8, 16, 32];
function SmoothScene() {
  const t = useSceneTime();
  return (
    <group>
      <Bars values={SMOOTH} labels={SMOOTH_K.map((k) => `${k}`)} x={0} y={-1.6} width={0.7} gap={0.45} maxH={3} scaleMax={1} colors="#7c3aed" grow={seg(t, 0.2, 1.8)} fmt={(v) => v.toFixed(3)} />
      <Label position={[0, 2.1, 0]} size={0.16} color="#334155">how different node representations are after k propagation layers (k = 0 is 1)</Label>
      <Label position={[0, -2.25, 0]} size={0.14} color="#475569">layers of Â on the karate graph, no learned weights</Label>
    </group>
  );
}
export function SmoothMovie() {
  return (
    <Movie3D duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Over-smoothing: each layer averages neighbours, so deep stacks make every node look the same'}>
      <SmoothScene />
    </Movie3D>
  );
}
