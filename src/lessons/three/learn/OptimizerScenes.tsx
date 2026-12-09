/**
 * Optimizers raced for real on the ravine f(x, y) = 0.5 (x^2 + k y^2), Adam's bias correction step by step,
 * and Adam+L2 vs AdamW on two weights whose gradients differ in scale by 1,000x.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Label, Plot2D, fp, gaussFn, rng, type Frame, type Vec3 } from '../mech';

export type OptName = 'sgd' | 'momentum' | 'adam';
export const OPT_COL: Record<OptName, string> = { sgd: '#64748b', momentum: '#2563eb', adam: '#dc2626' };
export const OPT_LABEL: Record<OptName, string> = { sgd: 'SGD', momentum: 'momentum', adam: 'Adam' };
/** Same rules as the Learn page: SGD and momentum at lr = 1.9/k, Adam lr = 0.1; stop when |p| < 1e-3. */
export function race(name: OptName, k: number, maxSteps = 2000) {
  const H = [1, k];
  let p = [10, 1];
  let v = [0, 0], m = [0, 0], s = [0, 0];
  const path: [number, number][] = [[p[0], p[1]]];
  let t = 0;
  for (t = 1; t <= maxSteps; t++) {
    const g = [H[0] * p[0], H[1] * p[1]];
    if (name === 'sgd') p = p.map((pi, i) => pi - (1.9 / k) * g[i]);
    else if (name === 'momentum') { v = v.map((vi, i) => 0.9 * vi + g[i]); p = p.map((pi, i) => pi - (1.9 / k) * v[i]); }
    else {
      m = m.map((mi, i) => 0.9 * mi + 0.1 * g[i]); s = s.map((si, i) => 0.999 * si + 0.001 * g[i] ** 2);
      p = p.map((pi, i) => pi - (0.1 * (m[i] / (1 - 0.9 ** t))) / (Math.sqrt(s[i] / (1 - 0.999 ** t)) + 1e-8));
    }
    path.push([p[0], p[1]]);
    if (Math.hypot(p[0], p[1]) < 1e-3) break;
  }
  const norm = Math.hypot(p[0], p[1]);
  return { path, steps: Math.min(t, maxSteps), converged: norm < 1e-3, norm };
}
export const RACE = [100, 10000].map((k) => ({ k, r: (['sgd', 'momentum', 'adam'] as OptName[]).map((n) => ({ n, ...race(n, k) })) }));

/* ---------- 1. the ravine race ---------- */
const FR: Frame = { ox: -4.3, oy: -0.6, sx: 0.72, sy: 1.5, xMin: -1, xMax: 11, yMin: -1.3, yMax: 1.3 };
function RaceScene({ k }: { k: number }) {
  const t = useSceneTime();
  const R = RACE.find((r) => r.k === k)!.r;
  const prog = seg(t, 0.5, 6);
  return (
    <group>
      <Plot2D f={FR} grow={seg(t, 0, 0.5)} xTicks={[0, 2, 4, 6, 8, 10]} yTicks={[-1, 0, 1]} grid={false} xLabel="x (curvature 1)" />
      {[1, 2, 4, 6, 8, 10].map((r) => {
        const pts: Vec3[] = Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * Math.PI * 2; return fp(FR, r * Math.cos(a), (r / Math.sqrt(k)) * Math.sin(a) * Math.min(1, Math.sqrt(k) / 10), -0.02); });
        return <Line key={`c${r}`} points={pts} color="#cbd5e1" lineWidth={1} />;
      })}
      {R.map((o, j) => {
        const n = Math.max(2, Math.floor(prog * Math.min(o.path.length, 600)));
        const pts = o.path.slice(0, n).map(([x, y]) => fp(FR, Math.max(-1, Math.min(11, x)), Math.max(-1.3, Math.min(1.3, y)), 0.03 + j * 0.01));
        const last = pts[pts.length - 1];
        return (
          <group key={o.n}>
            <Line points={pts} color={OPT_COL[o.n]} lineWidth={2.2} />
            <mesh position={last}><sphereGeometry args={[0.1, 16, 16]} /><meshStandardMaterial color={OPT_COL[o.n]} /></mesh>
            <Label position={[2.2, 2.2 - j * 0.33, 0]} size={0.15} color={OPT_COL[o.n]} anchorX="left">{o.converged ? `${OPT_LABEL[o.n]}: converged in ${o.steps} steps` : `${OPT_LABEL[o.n]}: not done after 2000, |p| = ${o.norm.toFixed(2)}`}</Label>
          </group>
        );
      })}
      <Label position={[-4.2, 2.2, 0]} size={0.15} color="#334155" anchorX="left">{`f = ½(x² + ${k.toLocaleString('en-US')}·y²), start (10, 1)`}</Label>
      <Label position={[-4.2, 1.88, 0]} size={0.13} color="#475569" anchorX="left">{`SGD, momentum: lr = 1.9/${k.toLocaleString('en-US')}; Adam: lr = 0.1`}</Label>
    </group>
  );
}
export function RaceMovie() {
  const [k, setK] = useState(100);
  return (
    <Movie3D key={k} duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'Three optimizers on the same ravine; y is drawn stretched so the zig-zag is visible'}
      controls={<div className="lsn-pills" role="group" aria-label="Curvature ratio">{[100, 10000].map((v) => <button key={v} type="button" aria-pressed={k === v} onClick={() => setK(v)}>{`k = ${v.toLocaleString('en-US')}`}</button>)}</div>}>
      <RaceScene k={k} />
    </Movie3D>
  );
}

/* ---------- 2. Adam's moments and bias correction ---------- */
/** A constant gradient of 2.0: raw m, v underestimate it at first; the corrected m̂/√v̂ is exactly 1 from step 1. */
export const BIAS = Array.from({ length: 10 }, (_, i) => {
  const t = i + 1, g = 2;
  const m = (1 - 0.9 ** t) * g, v = (1 - 0.999 ** t) * g * g;
  return { t, m, mhat: m / (1 - 0.9 ** t), raw: m / Math.sqrt(v), corr: m / (1 - 0.9 ** t) / Math.sqrt(v / (1 - 0.999 ** t)) };
});
function BiasScene({ corrected }: { corrected: boolean }) {
  const t = useSceneTime();
  const vals = BIAS.map((b) => (corrected ? b.corr : b.raw));
  return (
    <group>
      <Bars values={vals} labels={BIAS.map((b) => `t=${b.t}`)} x={0} y={-1.6} width={0.5} gap={0.25} maxH={3.2} scaleMax={corrected ? 1.2 : undefined} colors={corrected ? '#16a34a' : '#f59e0b'} grow={seg(t, 0.2, 1.6)} fmt={(v) => v.toFixed(2)} />
      <Label position={[0, 2.15, 0]} size={0.16} color="#334155">{corrected ? 'with bias correction: m̂/√v̂ = 1.00 from the first step' : `without correction: step 1 is ${BIAS[0].raw.toFixed(2)}× the intended size`}</Label>
      <Label position={[0, -2.3, 0]} size={0.14} color="#475569">gradient is a constant 2.0; bar = Adam step / learning rate</Label>
    </group>
  );
}
export function BiasMovie() {
  const [c, setC] = useState(false);
  return (
    <Movie3D key={String(c)} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'm and v start at zero; dividing by 1 − β^t undoes that start-up bias'}
      controls={<div className="lsn-pills" role="group" aria-label="Bias correction">{[false, true].map((v) => <button key={String(v)} type="button" aria-pressed={c === v} onClick={() => setC(v)}>{v ? 'corrected' : 'raw m / √v'}</button>)}</div>}>
      <BiasScene corrected={c} />
    </Movie3D>
  );
}

/* ---------- 3. Adam + L2 vs AdamW ---------- */
export const SCALES = [0.01, 1, 100];
/**
 * Three weights start at 1.0; their loss gradients are zero-mean noise of scale 0.01, 1 and 100 (same noise in every run).
 * mode 'none' = no decay, 'l2' = λθ added to the gradient (torch Adam weight_decay), 'adamw' = decoupled. λ = 0.01, lr = 0.01, 1,000 steps.
 */
export function decayRun(mode: 'none' | 'l2' | 'adamw', steps = 1000) {
  const g = gaussFn(rng(9));
  const lam = 0.01, lr = 0.01;
  let p = SCALES.map(() => 1), m = SCALES.map(() => 0), v = SCALES.map(() => 0);
  for (let t = 1; t <= steps; t++) {
    const noise = SCALES.map((sc) => sc * g());
    const grad = p.map((pi, i) => noise[i] + (mode === 'l2' ? lam * pi : 0));
    m = m.map((mi, i) => 0.9 * mi + 0.1 * grad[i]); v = v.map((vi, i) => 0.999 * vi + 0.001 * grad[i] ** 2);
    p = p.map((pi, i) => pi - lr * ((m[i] / (1 - 0.9 ** t)) / (Math.sqrt(v[i] / (1 - 0.999 ** t)) + 1e-8) + (mode === 'adamw' ? lam * pi : 0)));
  }
  return p;
}
const BASE = decayRun('none');
/** how far decay pulled each weight towards zero, relative to the identical run with no decay */
export const PULL = { l2: decayRun('l2').map((v, i) => BASE[i] - v), adamw: decayRun('adamw').map((v, i) => BASE[i] - v) };
function DecayScene({ mode }: { mode: 'l2' | 'adamw' }) {
  const t = useSceneTime();
  const vals = PULL[mode];
  return (
    <group>
      <Bars values={vals} labels={SCALES.map((s) => `grad scale ${s}`)} x={0} y={-1.5} width={1.0} gap={0.9} maxH={3} scaleMax={Math.max(...PULL.l2, ...PULL.adamw)}
        colors={mode === 'l2' ? '#f59e0b' : '#2563eb'} grow={seg(t, 0.2, 1.8)} fmt={(v) => v.toFixed(4)} />
      <Label position={[0, 2.1, 0]} size={0.16} color="#334155">{mode === 'l2' ? 'Adam + L2: decay is divided by √v̂, so it depends on gradient size' : 'AdamW: every weight gets the same decay'}</Label>
      <Label position={[0, -2.25, 0]} size={0.14} color="#475569">bar = how much decay pulled the weight towards 0 vs the same run without decay (λ = 0.01, lr = 0.01, 1,000 steps)</Label>
    </group>
  );
}
export function DecayMovie() {
  const [m, setM] = useState<'l2' | 'adamw'>('l2');
  return (
    <Movie3D key={m} duration={2.2} camera={[0, 0.2, 9.6]} caption={() => 'Same weight_decay = 0.01, two very different regularizers'}
      controls={<div className="lsn-pills" role="group" aria-label="Decay">{(['l2', 'adamw'] as const).map((v) => <button key={v} type="button" aria-pressed={m === v} onClick={() => setM(v)}>{v === 'l2' ? 'Adam + L2' : 'AdamW'}</button>)}</div>}>
      <DecayScene mode={m} />
    </Movie3D>
  );
}
