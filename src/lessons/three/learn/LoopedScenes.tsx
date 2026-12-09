/**
 * RNNs -> Transformers -> looped Transformers -> RLT, computed: gradient fading through a tanh RNN chain, one
 * shared "block" looped k times to solve k-hop reachability, and structural depth per token for each design.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Curve, Label, Plot2D, gaussFn, rng, type Frame, type Vec3 } from '../mech';

/* ---------- 1. RNN gradient through time ---------- */
/** scalar tanh RNN h_t = tanh(w h_{t-1} + x_t), seeded inputs; |∂h_50 / ∂h_t| for t = 0..50 */
export function rnnGrad(w: number, T = 50) {
  const g = gaussFn(rng(13));
  const xs = Array.from({ length: T }, () => 0.5 * g());
  const hs = [0];
  for (let t = 0; t < T; t++) hs.push(Math.tanh(w * hs[t] + xs[t]));
  const out = new Array(T + 1).fill(0);
  out[T] = 1;
  for (let t = T - 1; t >= 0; t--) out[t] = out[t + 1] * w * (1 - hs[t + 1] ** 2);
  return out.map(Math.abs);
}
export const RNN_W = [0.5, 0.9, 1.5];
export const RNN = RNN_W.map((w) => ({ w, g: rnnGrad(w) }));
const FR: Frame = { ox: -4.2, oy: -1.8, sx: 0.16, sy: 0.17, xMin: 0, xMax: 50, yMin: -22, yMax: 0.5 };
function RnnScene({ wi }: { wi: number }) {
  const t = useSceneTime();
  const { w, g } = RNN[wi];
  return (
    <group>
      <Plot2D f={FR} grow={seg(t, 0, 0.4)} xTicks={[0, 10, 20, 30, 40, 50]} yTicks={[-20, -10, 0]} grid={false} xLabel="time step t" yLabel="log10 |∂h₅₀/∂h_t|" />
      <Curve f={FR} fn={(x) => Math.log10(Math.max(1e-30, g[Math.round(x)]))} samples={50} color="#dc2626" width={4} draw={seg(t, 0.4, 2.4)} />
      <Label position={[2.4, 2.15, 0]} size={0.15} color="#334155">{`w = ${w}: signal from step 0 is ${g[0].toExponential(1)}`}</Label>
      <Label position={[2.4, 1.82, 0]} size={0.13} color="#475569">{`from step 40: ${g[40].toExponential(1)}`}</Label>
    </group>
  );
}
export function RnnMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={2.6} camera={[0, 0.2, 9.6]} caption={() => 'Backpropagating through a 50-step tanh RNN multiplies by w·(1 − h²) at every step'}
      controls={<div className="lsn-pills" role="group" aria-label="Recurrent weight">{RNN.map((r, k) => <button key={`w${r.w}`} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{`w = ${r.w}`}</button>)}</div>}>
      <RnnScene wi={i} />
    </Movie3D>
  );
}

/* ---------- 2. one shared block, looped ---------- */
/** A chain-shaped graph of 12 nodes plus two side branches. The block does one hop: r ← min(1, r + A r). */
export const NN = 14;
export const GEDGES: [number, number][] = [...Array.from({ length: 11 }, (_, i) => [i, i + 1] as [number, number]), [3, 12], [7, 13]];
export function reach(loops: number) {
  let r = Array.from({ length: NN }, (_, i) => (i === 0 ? 1 : 0));
  const hist = [r];
  for (let k = 0; k < loops; k++) {
    const nr = r.slice();
    for (const [a, b] of GEDGES) { if (r[a]) nr[b] = 1; if (r[b]) nr[a] = 1; }
    r = nr; hist.push(r);
  }
  return hist;
}
export const LOOPS = [4, 8, 11];
export const REACHED = LOOPS.map((k) => reach(k).at(-1)!.reduce((a, b) => a + b, 0));
const NPOS: [number, number][] = [...Array.from({ length: 12 }, (_, i) => [-4.0 + i * 0.73, -0.4] as [number, number]), [-4.0 + 3 * 0.73, 0.8], [-4.0 + 7 * 0.73, 0.8]];
function LoopScene({ loops }: { loops: number }) {
  const t = useSceneTime();
  const hist = reach(loops);
  const k = Math.min(loops, Math.floor(seg(t, 0.4, 4) * (loops + 1)));
  const r = hist[k];
  const at = (i: number): Vec3 => [NPOS[i][0], NPOS[i][1], 0];
  return (
    <group>
      {GEDGES.map(([a, b]) => <Line key={`e${a}-${b}`} points={[at(a), at(b)]} color="#cbd5e1" lineWidth={2} />)}
      {NPOS.map((_, i) => <mesh key={`n${i}`} position={at(i)}><sphereGeometry args={[0.17, 18, 18]} /><meshStandardMaterial color={i === 0 ? '#7c3aed' : r[i] ? '#f59e0b' : '#e2e8f0'} /></mesh>)}
      <Label position={[0, 2.1, 0]} size={0.15} color="#334155">{`the same block, applied ${k} of ${loops} times: node 0 can now see ${r.reduce((a, b) => a + b, 0)} of ${NN} nodes`}</Label>
      <Label position={[0, -1.4, 0]} size={0.14} color="#475569">{`parameters: one block (looped) vs ${loops} distinct blocks (stacked); the far end is 11 hops away`}</Label>
      <Label position={[0, -1.8, 0]} size={0.13} color="#475569">each pass lets information travel one more hop, so harder inputs need more passes</Label>
    </group>
  );
}
export function LoopMovie() {
  const [l, setL] = useState(4);
  return (
    <Movie3D key={l} duration={4.4} camera={[0, 0.2, 9.6]} caption={() => 'Looped Transformer idea: depth from reusing one block, not from storing more blocks'}
      controls={<div className="lsn-pills" role="group" aria-label="Loops">{LOOPS.map((v) => <button key={v} type="button" aria-pressed={l === v} onClick={() => setL(v)}>{`${v} loops`}</button>)}</div>}>
      <LoopScene loops={l} />
    </Movie3D>
  );
}

/* ---------- 3. structural depth per token ---------- */
/** sequential block evaluations behind the output at token position t, with 48-layer stacks */
export const LAYERS = 48;
export const depthAt = (design: 'transformer' | 'looped' | 'rlt', t: number, loops = 4) => (design === 'transformer' ? LAYERS : design === 'looped' ? LAYERS * loops : LAYERS + LAYERS * t);
export const POSITIONS = [1, 10, 100, 500];
function DepthScene({ design }: { design: 'transformer' | 'looped' | 'rlt' }) {
  const t = useSceneTime();
  const vals = POSITIONS.map((p) => depthAt(design, p));
  return (
    <group>
      <Bars values={vals.map((v) => Math.log10(v))} labels={POSITIONS.map((p) => `token ${p}`)} x={0} y={-1.6} width={0.9} gap={0.7} maxH={3} scaleMax={Math.log10(depthAt('rlt', 500))} colors={design === 'rlt' ? '#16a34a' : design === 'looped' ? '#2563eb' : '#64748b'} grow={seg(t, 0.2, 1.6)} fmt={(_, i) => vals[i].toLocaleString('en-US')} />
      <Label position={[0, 2.1, 0]} size={0.15} color="#334155">{design === 'rlt' ? 'RLT: decoder state never resets, so the chain grows by 48 every token' : design === 'looped' ? 'looped ×4: deeper per token, still fixed' : 'Transformer: 48 sequential layers behind every token'}</Label>
      <Label position={[0, -2.25, 0]} size={0.13} color="#475569">sequential block evaluations behind one output (bar height is log10); per-token compute stays fixed</Label>
    </group>
  );
}
export function DepthMovie() {
  const [d, setD] = useState<'transformer' | 'looped' | 'rlt'>('transformer');
  return (
    <Movie3D key={d} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Structural depth by construction (counted, not measured quality)'}
      controls={<div className="lsn-pills" role="group" aria-label="Design">{(['transformer', 'looped', 'rlt'] as const).map((v) => <button key={v} type="button" aria-pressed={d === v} onClick={() => setD(v)}>{v === 'rlt' ? 'RLT' : v === 'looped' ? 'looped ×4' : 'Transformer'}</button>)}</div>}>
      <DepthScene design={d} />
    </Movie3D>
  );
}
