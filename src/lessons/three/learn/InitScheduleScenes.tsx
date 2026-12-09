/**
 * Initialization, regularization and schedules, computed: activation spread through 50 seeded layers under three
 * inits, dropout's rescaling, and noisy SGD settling under constant / cosine / warmup-stable-decay schedules.
 */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Curve, Label, Plot2D, Scatter, gaussFn, rng, type Frame } from '../mech';

/* ---------- 1. activation spread through depth ---------- */
export type Init = 'small' | 'xavier' | 'he';
export const INIT_LABEL: Record<Init, string> = { small: 'N(0, 0.01²)', xavier: 'Xavier 1/√n', he: 'He √(2/n)' };
export const INIT_COL: Record<Init, string> = { small: '#64748b', xavier: '#2563eb', he: '#dc2626' };
const DEPTH = 50, WIDTH = 64, BATCH = 64;
const cache = new Map<string, number[]>();
/** std of the activations after each of 50 layers (width 64, batch 64, seeded), no training. */
export function spread(act: 'tanh' | 'relu', init: Init): number[] {
  const key = `${act}-${init}`;
  if (cache.has(key)) return cache.get(key)!;
  const g = gaussFn(rng(1));
  const sd = init === 'small' ? 0.01 : init === 'xavier' ? 1 / Math.sqrt(WIDTH) : Math.sqrt(2 / WIDTH);
  let X = Array.from({ length: BATCH }, () => Array.from({ length: WIDTH }, () => g()));
  const out: number[] = [];
  for (let l = 0; l < DEPTH; l++) {
    const W = Array.from({ length: WIDTH }, () => Array.from({ length: WIDTH }, () => g() * sd));
    X = X.map((x) => W.map((row) => { let z = 0; for (let j = 0; j < WIDTH; j++) z += row[j] * x[j]; return act === 'tanh' ? Math.tanh(z) : Math.max(0, z); }));
    const flat = X.flat(), mu = flat.reduce((a, b) => a + b, 0) / flat.length;
    out.push(Math.sqrt(flat.reduce((a, b) => a + (b - mu) ** 2, 0) / flat.length));
  }
  cache.set(key, out);
  return out;
}
const FS: Frame = { ox: -4.0, oy: -1.8, sx: 0.155, sy: 0.056, xMin: 0, xMax: 50, yMin: -70, yMax: 1 };
function SpreadScene({ act }: { act: 'tanh' | 'relu' }) {
  const t = useSceneTime();
  const inits: Init[] = ['small', 'xavier', 'he'];
  const data = useMemo(() => inits.map((i) => ({ i, s: spread(act, i) })), [act]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      <Plot2D f={FS} grow={seg(t, 0, 0.5)} xTicks={[10, 20, 30, 40, 50]} yTicks={[-60, -40, -20, 0]} xLabel="layer" yLabel="log10(activation std)" />
      {data.map(({ i, s }, j) => (
        <group key={i}>
          <Curve f={FS} fn={(x) => Math.log10(Math.max(1e-300, s[Math.min(49, Math.max(0, Math.round(x) - 1))]))} from={1} to={50} samples={49} color={INIT_COL[i]} draw={seg(t, 0.4, 2.6)} width={3.5} />
          <Label position={[2.0, 2.1 - j * 0.32, 0]} size={0.15} color={INIT_COL[i]} anchorX="left">{`${INIT_LABEL[i]}: ${s[49].toExponential(2)}`}</Label>
        </group>
      ))}
      <Label position={[2.0, 2.45, 0]} size={0.14} color="#334155" anchorX="left">{`${act === 'tanh' ? 'tanh' : 'ReLU'}: std after 50 layers`}</Label>
    </group>
  );
}
export function SpreadMovie() {
  const [a, setA] = useState<'tanh' | 'relu'>('relu');
  return (
    <Movie3D key={a} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'A random batch pushed through 50 untrained 64-wide layers: each layer multiplies the variance by n·Var(w)'}
      controls={<div className="lsn-pills" role="group" aria-label="Activation">{(['tanh', 'relu'] as const).map((v) => <button key={v} type="button" aria-pressed={a === v} onClick={() => setA(v)}>{v === 'tanh' ? 'tanh' : 'ReLU'}</button>)}</div>}>
      <SpreadScene act={a} />
    </Movie3D>
  );
}

/* ---------- 2. dropout ---------- */
/** One seeded vector of 20 activations, dropout p = 0.5 with 1/(1-p) rescaling; average over 10,000 masks. */
export const ACT20 = (() => { const r = rng(4); return Array.from({ length: 20 }, () => +(0.2 + r() * 0.8).toFixed(2)); })();
export function dropoutMean(p = 0.5, trials = 10000) {
  const r = rng(8);
  let sum = 0, one: number[] = [];
  for (let t = 0; t < trials; t++) {
    const y = ACT20.map((a) => (r() < p ? 0 : a / (1 - p)));
    if (t === 0) one = y;
    sum += y.reduce((a, b) => a + b, 0);
  }
  return { one, mean: sum / trials, exact: ACT20.reduce((a, b) => a + b, 0) };
}
export const DROP = dropoutMean();
function DropScene({ train }: { train: boolean }) {
  const t = useSceneTime();
  const vals = train ? DROP.one : ACT20;
  return (
    <group>
      <Bars values={vals} x={0} y={-1.4} width={0.3} gap={0.12} maxH={2.8} scaleMax={2} colors={vals.map((v) => (v === 0 ? '#e2e8f0' : train ? '#f59e0b' : '#2563eb'))} grow={seg(t, 0.2, 1.4)} fmt={(v) => (v === 0 ? '0' : v.toFixed(1))} />
      <Label position={[0, 2.1, 0]} size={0.16} color="#334155">{train ? `training: ${DROP.one.filter((v) => v === 0).length} of 20 zeroed, survivors ×2` : 'inference: every unit on, nothing rescaled'}</Label>
      <Label position={[0, -2.2, 0]} size={0.14} color="#475569">{`sum without dropout ${DROP.exact.toFixed(2)}; average sum over 10,000 dropout masks ${DROP.mean.toFixed(2)}`}</Label>
    </group>
  );
}
export function DropMovie() {
  const [tr, setTr] = useState(true);
  return (
    <Movie3D key={String(tr)} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'Dropout p = 0.5 on one layer of 20 activations'}
      controls={<div className="lsn-pills" role="group" aria-label="Mode">{[true, false].map((v) => <button key={String(v)} type="button" aria-pressed={tr === v} onClick={() => setTr(v)}>{v ? 'training' : 'inference'}</button>)}</div>}>
      <DropScene train={tr} />
    </Movie3D>
  );
}

/* ---------- 3. schedules ---------- */
/** The Learn page's schedule: linear warmup over 500 steps to 3e-4, cosine to 3e-5 at step 10,000. */
export function lrAt(step: number, peak = 3e-4, warmup = 500, total = 10000, floor = 3e-5) {
  if (step < warmup) return (peak * (step + 1)) / warmup;
  const prog = (step - warmup) / (total - warmup);
  return floor + 0.5 * (peak - floor) * (1 + Math.cos(Math.PI * prog));
}
export const LR_TABLE = [0, 250, 500, 2500, 5000, 7500, 9999].map((s) => ({ s, lr: lrAt(s) }));
export type Sched = 'constant' | 'cosine' | 'wsd';
export const SCHED_COL: Record<Sched, string> = { constant: '#64748b', cosine: '#2563eb', wsd: '#dc2626' };
const T = 2000;
export const schedLr = (k: Sched, t: number) => {
  const peak = 0.5, warm = 100;
  if (t < warm) return (peak * (t + 1)) / warm;
  if (k === 'constant') return peak;
  if (k === 'cosine') return 0.01 * peak + 0.5 * 0.99 * peak * (1 + Math.cos((Math.PI * (t - warm)) / (T - warm)));
  return t < 1600 ? peak : peak * (0.01 + 0.99 * (1 - (t - 1600) / 400));
};
/** Noisy SGD on f(θ) = ½θ², gradient θ + N(0, 1); same noise for every schedule; loss smoothed over 50 steps. */
export function noisyRun(k: Sched) {
  const g = gaussFn(rng(21));
  let th = 5;
  const loss: number[] = [];
  let win: number[] = [];
  for (let t = 0; t < T; t++) {
    th -= schedLr(k, t) * (th + g());
    win.push(0.5 * th * th); if (win.length > 50) win.shift();
    loss.push(win.reduce((a, b) => a + b, 0) / win.length);
  }
  return loss;
}
export const NOISY = (['constant', 'cosine', 'wsd'] as Sched[]).map((k) => ({ k, loss: noisyRun(k) }));
const FL: Frame = { ox: -4.2, oy: -1.9, sx: 0.0042, sy: 3.4, xMin: 0, xMax: 2000, yMin: 0, yMax: 0.6 };
const FLR: Frame = { ox: -4.2, oy: 0.75, sx: 0.0042, sy: 2.4, xMin: 0, xMax: 2000, yMin: 0, yMax: 0.55 };
function SchedScene({ show }: { show: Sched }) {
  const t = useSceneTime();
  const d = seg(t, 0.4, 3);
  return (
    <group>
      <Plot2D f={FLR} grow={seg(t, 0, 0.4)} xTicks={[]} yTicks={[0.5]} grid={false} yLabel="learning rate" />
      <Plot2D f={FL} grow={seg(t, 0, 0.4)} xTicks={[500, 1000, 1500, 2000]} yTicks={[0.2, 0.4]} grid={false} xLabel="step" />
      {NOISY.map(({ k, loss }) => (
        <group key={k}>
          <Curve f={FLR} fn={(x) => schedLr(k, Math.round(x))} color={SCHED_COL[k]} width={k === show ? 4 : 1.2} draw={d} samples={200} />
          <Curve f={FL} fn={(x) => loss[Math.min(T - 1, Math.round(x))]} color={SCHED_COL[k]} width={k === show ? 4 : 1.2} draw={d} samples={250} />
        </group>
      ))}
      <Scatter f={FL} pts={[[1999, Math.min(0.6, NOISY.find((n) => n.k === show)!.loss[T - 1])]]} colors={SCHED_COL[show]} show={seg(t, 2.8, 3.2)} size={0.1} />
      <Label position={[4.6, -0.95, 0]} size={0.15} color={SCHED_COL[show]} anchorX="right">{`${show}: final loss ${NOISY.find((n) => n.k === show)!.loss[T - 1].toFixed(3)}`}</Label>
      <Label position={[4.6, -1.27, 0]} size={0.13} color="#475569" anchorX="right">smoothed loss (50-step mean)</Label>
    </group>
  );
}
export function SchedMovie() {
  const [s, setS] = useState<Sched>('wsd');
  return (
    <Movie3D key={s} duration={3.4} camera={[0, 0.2, 9.6]} caption={() => 'Noisy SGD on ½θ²: at a high rate it bounces around the bottom; decaying the rate lets it settle'}
      controls={<div className="lsn-pills" role="group" aria-label="Schedule">{(['constant', 'cosine', 'wsd'] as Sched[]).map((v) => <button key={v} type="button" aria-pressed={s === v} onClick={() => setS(v)}>{v === 'wsd' ? 'warmup-stable-decay' : v}</button>)}</div>}>
      <SchedScene show={s} />
    </Movie3D>
  );
}
