/**
 * Debugging Training Runs: Reading Loss Curves on ONE persistent world:
 * 8 noisy training points + 8 clean validation points along y = 0.75 * sin(1.7 * x).
 * Every loss curve, model prediction curve, gradient norm and regularization fix
 * is computed by real gradient descent on the exact same basis model.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, type Frame, fp, Label, Plot2D, type Vec3 } from '../mech';

export interface Pt { x: number; y: number }

const TRAIN_NOISE = [0.05, 0.36, 0.40, -0.34, -0.38, 0.34, 0.36, -0.05];
export const TRAIN_PTS: Pt[] = [-1.5, -1.1, -0.7, -0.3, 0.1, 0.5, 0.9, 1.35].map((x, i) => ({
  x,
  y: 0.75 * Math.sin(1.7 * x) + TRAIN_NOISE[i],
}));
export const VAL_PTS: Pt[] = [-1.3, -0.9, -0.5, -0.1, 0.3, 0.7, 1.12, 1.5].map((x, i) => ({
  x,
  y: 0.75 * Math.sin(1.7 * x) + (i % 2 === 0 ? 0.03 : -0.03),
}));

const CENTERS = [-0.9, -0.1, 0.7];
export function feats(x: number): number[] {
  return [
    1,
    0.7 * x,
    0.9 * Math.sin(1.7 * x),
    ...CENTERS.map((c) => 0.48 * Math.exp(-((x - c) ** 2) / 0.22)),
    0.45 * Math.sin(4.6 * x),
    0.45 * Math.cos(4.6 * x),
  ];
}
export function evalModel(w: number[], x: number) {
  const f = feats(x);
  return f.reduce((s, v, i) => s + v * w[i], 0);
}
export function msePts(w: number[], pts: Pt[]) {
  return pts.reduce((s, p) => s + (evalModel(w, p.x) - p.y) ** 2, 0) / pts.length;
}

export interface RunOpts {
  lr: number;
  steps: number;
  wd?: number;
  warmup?: number;
  clip?: number;
  cosine?: boolean;
  linearOnly?: boolean;
  noZero?: boolean;
  shuffleLabels?: boolean;
}
export interface DebugStep {
  step: number;
  lr: number;
  tl: number;
  vl: number;
  gradNorm: number;
  clippedNorm: number;
  w: number[];
}

const SHUFFLED_Y = [TRAIN_PTS[4].y, TRAIN_PTS[7].y, TRAIN_PTS[0].y, TRAIN_PTS[5].y, TRAIN_PTS[2].y, TRAIN_PTS[6].y, TRAIN_PTS[1].y, TRAIN_PTS[3].y];

export function simulateRun(opts: RunOpts): DebugStep[] {
  const trainSet = opts.shuffleLabels ? TRAIN_PTS.map((p, i) => ({ x: p.x, y: SHUFFLED_Y[i] })) : TRAIN_PTS;
  const D = feats(0).length;
  const w = new Array<number>(D).fill(0);
  const acc = new Array<number>(D).fill(0);
  const out: DebugStep[] = [];
  for (let step = 0; step <= opts.steps; step++) {
    const tl = Math.min(999, msePts(w, trainSet));
    const vl = Math.min(999, msePts(w, VAL_PTS));
    const g = new Array<number>(D).fill(0);
    for (const p of trainSet) {
      const f = feats(p.x);
      const y = f.reduce((s, v, i) => s + v * w[i], 0);
      const d = (2 * (y - p.y)) / trainSet.length;
      for (let i = 0; i < D; i++) g[i] += d * f[i];
    }
    if (opts.linearOnly) for (let i = 2; i < D; i++) g[i] = 0;
    for (let i = 3; i < D; i++) g[i] += (opts.wd ?? 0) * w[i];
    const gradNorm = Math.sqrt(g.reduce((s, v) => s + v * v, 0));
    let lr = opts.lr;
    if (opts.warmup && step < opts.warmup) {
      lr = opts.lr * ((step + 1) / opts.warmup);
    } else if (opts.cosine) {
      const p = (step - (opts.warmup ?? 0)) / Math.max(1, opts.steps - (opts.warmup ?? 0));
      lr = opts.lr * (0.04 + 0.96 * 0.5 * (1 + Math.cos(Math.PI * p)));
    }
    const sc = opts.clip && gradNorm > opts.clip ? opts.clip / gradNorm : 1;
    const clippedNorm = gradNorm * sc;
    out.push({ step, lr, tl, vl, gradNorm, clippedNorm, w: [...w] });
    for (let i = 0; i < D; i++) {
      acc[i] = opts.noZero ? acc[i] + g[i] * sc : g[i] * sc;
      if (Number.isFinite(acc[i])) w[i] = Math.max(-50, Math.min(50, w[i] - lr * acc[i]));
    }
  }
  return out;
}

export const RUN_GOOD = simulateRun({ lr: 0.08, steps: 120, wd: 0.35 });
export const RUN_HIGH_OSC = simulateRun({ lr: 0.96, steps: 120 });
export const RUN_HIGH_DIV = simulateRun({ lr: 1.06, steps: 120 });
export const RUN_LOW = simulateRun({ lr: 0.004, steps: 120 });
export const RUN_OVERFIT = simulateRun({ lr: 0.14, steps: 200, wd: 0 });
export const RUN_REG = simulateRun({ lr: 0.14, steps: 200, wd: 0.35 });
export const RUN_UNDERFIT = simulateRun({ lr: 0.08, steps: 120, linearOnly: true });
export const RUN_SHUFFLED = simulateRun({ lr: 0.08, steps: 120, wd: 0.35, shuffleLabels: true });
export const RUN_NO_ZERO = simulateRun({ lr: 0.06, steps: 60, noZero: true });
export const RUN_CLIP_ONLY = simulateRun({ lr: 1.06, steps: 120, clip: 0.75, wd: 0.35 });
export const RUN_WARM_CLIP = simulateRun({ lr: 1.06, steps: 120, warmup: 24, clip: 0.75, cosine: true, wd: 0.35 });
export const RUN_COSINE = simulateRun({ lr: 0.25, steps: 120, warmup: 16, cosine: true, wd: 0.35 });

export const OVERFIT_MIN_VAL = RUN_OVERFIT.reduce((b, s) => (s.vl < b.vl ? s : b), RUN_OVERFIT[0]);

const f2 = (v: number) => (v > 9.9 ? '>9.9' : v.toFixed(2));
const f3 = (v: number) => (v > 9.9 ? '>9.9' : v.toFixed(3));

const F_DATA: Frame = { ox: -4.15, oy: -1.65, sx: 1.02, sy: 0.9, xMin: -1.8, xMax: 1.8, yMin: -1.5, yMax: 1.5 };
const F_LOSS: Frame = { ox: 0.65, oy: -1.65, sx: 3.7, sy: 2.45, xMin: 0, xMax: 1, yMin: 0, yMax: 1 };

function FitPlot({ w, showVal = true }: { w: number[]; showVal?: boolean }) {
  const curvePts: Vec3[] = [];
  for (let i = 0; i <= 60; i++) {
    const x = -1.7 + (i / 60) * 3.4;
    const y = Math.max(-1.45, Math.min(1.45, evalModel(w, x)));
    curvePts.push(fp(F_DATA, x, y, 0.05));
  }
  return (
    <group>
      <Plot2D f={F_DATA} xLabel="input x" yLabel="target y" xTicks={[-1, 0, 1]} yTicks={[-1, 0, 1]} />
      {TRAIN_PTS.map((p, i) => (
        <Ball key={`t${i}`} position={fp(F_DATA, p.x, p.y, 0.08)} r={0.075} color="#2563eb" />
      ))}
      {showVal &&
        VAL_PTS.map((p, i) => (
          <Ball key={`v${i}`} position={fp(F_DATA, p.x, p.y, 0.08)} r={0.075} color="#d97706" />
        ))}
      <Line points={curvePts} color="#dc2626" lineWidth={3} />
    </group>
  );
}

function LossCurves({
  run,
  k,
  maxY = 0.65,
  showVal = true,
  totalSteps,
}: {
  run: DebugStep[];
  k: number;
  maxY?: number;
  showVal?: boolean;
  totalSteps?: number;
}) {
  const tot = totalSteps ?? run.length - 1;
  const f: Frame = { ...F_LOSS, sx: 3.7 / tot, sy: 2.45 / maxY, xMax: tot, yMax: maxY };
  const trPts = run.slice(0, k + 1).map((s) => fp(f, s.step, Math.min(maxY, s.tl), 0.04));
  const vaPts = run.slice(0, k + 1).map((s) => fp(f, s.step, Math.min(maxY, s.vl), 0.05));
  return (
    <group>
      <Plot2D f={f} xLabel="step" yLabel="MSE loss" xTicks={[0, Math.round(tot / 2), tot]} yTicks={[Number((maxY / 2).toFixed(2)), maxY]} />
      {trPts.length > 1 && <Line points={trPts} color="#2563eb" lineWidth={2.8} />}
      {showVal && vaPts.length > 1 && <Line points={vaPts} color="#d97706" lineWidth={2.8} />}
    </group>
  );
}

/* ---------- 1. Healthy baseline ---------- */
function HealthyScene({ trained }: { trained: boolean }) {
  const t = useSceneTime();
  const k = trained ? Math.min(RUN_GOOD.length - 1, Math.floor(seg(t, 0.2, 4.5) * RUN_GOOD.length)) : 0;
  const cur = RUN_GOOD[k];
  return (
    <group>
      <FitPlot w={cur.w} />
      <LossCurves run={RUN_GOOD} k={k} maxY={0.5} />
      <Label position={[-2.4, 1.95, 0]} size={0.16} color="#0f172a">Model curve (blue=train, amber=val)</Label>
      <Label position={[2.5, 1.95, 0]} size={0.16} color="#0f172a">
        {`Step ${cur.step} · train=${f3(cur.tl)} · val=${f3(cur.vl)}`}
      </Label>
      <Label position={[0, -2.28, 0]} size={0.14} color="#15803d">
        {trained
          ? 'Healthy run (lr = 0.08): fast drop early, smooth flattening, train and val track closely'
          : 'Before training (w = 0): flat curve misses every point; press Trained to run 120 steps'}
      </Label>
    </group>
  );
}

export function HealthyRunMovie() {
  const [trained, setTrained] = useState(true);
  return (
    <Movie3D
      key={String(trained)}
      duration={trained ? 5 : 1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        trained
          ? `Healthy baseline (lr=0.08): train loss ${f3(RUN_GOOD[0].tl)} -> ${f3(RUN_GOOD[120].tl)}, val loss ${f3(RUN_GOOD[0].vl)} -> ${f3(RUN_GOOD[120].vl)}`
          : 'At initialization, train and val loss start flat and high'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Run state">
          <button type="button" aria-pressed={!trained} onClick={() => setTrained(false)}>Step 0 (init)</button>
          <button type="button" aria-pressed={trained} onClick={() => setTrained(true)}>Run healthy training</button>
        </div>
      }
    >
      <HealthyScene trained={trained} />
    </Movie3D>
  );
}

/* ---------- 2. LR too high: oscillates & diverges ---------- */
type HighMode = 'good' | 'osc' | 'div';
function TooHighLrScene({ mode }: { mode: HighMode }) {
  const t = useSceneTime();
  const run = mode === 'good' ? RUN_GOOD : mode === 'osc' ? RUN_HIGH_OSC : RUN_HIGH_DIV;
  const k = Math.min(run.length - 1, Math.floor(seg(t, 0.2, 4.5) * run.length));
  const cur = run[k];
  const lrLabel = mode === 'good' ? '0.08 (healthy)' : mode === 'osc' ? '0.96 (edge spike)' : '1.06 (diverges!)';
  return (
    <group>
      <FitPlot w={cur.w} />
      <LossCurves run={run} k={k} maxY={1.5} showVal={false} />
      <Label position={[-2.4, 1.95, 0]} size={0.16} color="#0f172a">Curve fit under large steps</Label>
      <Label position={[2.5, 1.95, 0]} size={0.16} color={mode === 'good' ? '#15803d' : '#b91c1c'}>
        {`lr = ${lrLabel} · step ${cur.step}`}
      </Label>
      <Label position={[2.5, 1.55, 0]} size={0.16} color={cur.tl > 1.4 ? '#b91c1c' : '#334155'}>
        {`train loss = ${cur.tl > 50 ? 'EXPLODED (>50)' : f3(cur.tl)}`}
      </Label>
      <Label position={[0, -2.28, 0]} size={0.14} color="#475569">
        {mode === 'good'
          ? 'Step size fits inside the bowl curvature (lr < 2/lambda_max)'
          : 'Step jumps past the opposite wall: each bounce multiplies error exponentially'}
      </Label>
    </group>
  );
}

export function TooHighLrMovie() {
  const [mode, setMode] = useState<HighMode>('div');
  return (
    <Movie3D
      key={mode}
      duration={5}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        mode === 'good'
          ? 'lr = 0.08: steps land inside the valley and loss drops cleanly'
          : mode === 'osc'
          ? 'lr = 0.96: dips briefly, then bounces upward across the valley walls'
          : 'lr = 1.06: step exceeds 2/curvature — weights overshoot and loss explodes off the chart'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Learning rate">
          <button type="button" aria-pressed={mode === 'good'} onClick={() => setMode('good')}>lr = 0.08 (good)</button>
          <button type="button" aria-pressed={mode === 'osc'} onClick={() => setMode('osc')}>lr = 0.96 (spikes)</button>
          <button type="button" aria-pressed={mode === 'div'} onClick={() => setMode('div')}>lr = 1.06 (diverges)</button>
        </div>
      }
    >
      <TooHighLrScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 3. LR too low: crawling ---------- */
function TooLowLrScene({ low }: { low: boolean }) {
  const t = useSceneTime();
  const run = low ? RUN_LOW : RUN_GOOD;
  const k = Math.min(run.length - 1, Math.floor(seg(t, 0.2, 4.5) * run.length));
  const cur = run[k];
  return (
    <group>
      <FitPlot w={cur.w} />
      <LossCurves run={run} k={k} maxY={0.5} />
      <Label position={[-2.4, 1.95, 0]} size={0.16} color="#0f172a">{`Curve fit after ${cur.step} steps`}</Label>
      <Label position={[2.5, 1.95, 0]} size={0.16} color={low ? '#b45309' : '#15803d'}>
        {`lr = ${low ? '0.004 (20x smaller)' : '0.08 (good)'} · train=${f3(cur.tl)}`}
      </Label>
      <Label position={[2.5, 1.55, 0]} size={0.15} color="#475569">
        {`grad norm = ${f3(cur.gradNorm)} (${low ? 'healthy grad, tiny steps' : 'converged'})`}
      </Label>
      <Label position={[0, -2.28, 0]} size={0.14} color="#475569">
        {low
          ? 'Notice the slope is downward but barely moves: raising LR 5-10x or checking schedule fixes it'
          : 'Good LR drops loss 3x lower in the exact same 120 compute steps'}
      </Label>
    </group>
  );
}

export function TooLowLrMovie() {
  const [low, setLow] = useState(true);
  return (
    <Movie3D
      key={String(low)}
      duration={5}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        low
          ? `lr = 0.004 crawls from ${f3(RUN_LOW[0].tl)} to ${f3(RUN_LOW[120].tl)} in 120 steps while wasting compute`
          : `lr = 0.08 reaches ${f3(RUN_GOOD[120].tl)} in the same 120 steps`
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Learning rate">
          <button type="button" aria-pressed={low} onClick={() => setLow(true)}>lr = 0.004 (too low)</button>
          <button type="button" aria-pressed={!low} onClick={() => setLow(false)}>lr = 0.08 (good)</button>
        </div>
      }
    >
      <TooLowLrScene low={low} />
    </Movie3D>
  );
}

/* ---------- 4. Overfitting: widening train / val gap ---------- */
function OverfitScene({ steps }: { steps: number }) {
  const t = useSceneTime();
  const maxStep = Math.min(RUN_OVERFIT.length - 1, steps);
  const k = Math.min(maxStep, Math.floor(seg(t, 0.2, 4.5) * (maxStep + 1)));
  const cur = RUN_OVERFIT[k];
  const gap = cur.vl - cur.tl;
  return (
    <group>
      <FitPlot w={cur.w} />
      <LossCurves run={RUN_OVERFIT} k={k} maxY={0.35} totalSteps={200} />
      <Label position={[-2.4, 1.95, 0]} size={0.16} color="#0f172a">
        {k > 40 ? 'Wiggling through noisy blue dots!' : 'Early steps fit smooth sine trend'}
      </Label>
      <Label position={[2.5, 1.95, 0]} size={0.16} color={gap > 0.04 ? '#b91c1c' : '#15803d'}>
        {`step ${cur.step} · train=${f3(cur.tl)} · val=${f3(cur.vl)}`}
      </Label>
      <Label position={[2.5, 1.55, 0]} size={0.15} color="#d97706">
        {`gap (val - train) = ${gap >= 0 ? '+' : ''}${f3(gap)} (min val ${f3(OVERFIT_MIN_VAL.vl)} @ step ${OVERFIT_MIN_VAL.step})`}
      </Label>
      <Label position={[0, -2.28, 0]} size={0.14} color="#475569">
        Blue (train) sinks toward 0.002 while amber (val) climbs back up as noise is memorized
      </Label>
    </group>
  );
}

export function OverfitMovie() {
  const [steps, setSteps] = useState(200);
  return (
    <Movie3D
      key={steps}
      duration={5}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        steps <= 20
          ? 'Early training (first 20 steps): both train and val loss fall together'
          : `Overfitting by step ${steps}: train drops to ${f3(RUN_OVERFIT[steps].tl)} while validation climbs to ${f3(RUN_OVERFIT[steps].vl)}`
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Training length">
          <button type="button" aria-pressed={steps === 20} onClick={() => setSteps(20)}>Stop at step 20</button>
          <button type="button" aria-pressed={steps === 100} onClick={() => setSteps(100)}>Run 100 steps</button>
          <button type="button" aria-pressed={steps === 200} onClick={() => setSteps(200)}>Run 200 steps</button>
        </div>
      }
    >
      <OverfitScene steps={steps} />
    </Movie3D>
  );
}

/* ---------- 5. Underfitting & silent code bugs ---------- */
type BugMode = 'underfit' | 'shuffled' | 'nozero';
function UnderfitBugScene({ mode }: { mode: BugMode }) {
  const t = useSceneTime();
  const run = mode === 'underfit' ? RUN_UNDERFIT : mode === 'shuffled' ? RUN_SHUFFLED : RUN_NO_ZERO;
  const k = Math.min(run.length - 1, Math.floor(seg(t, 0.2, 4.2) * run.length));
  const cur = run[k];
  const maxY = mode === 'nozero' ? 1.2 : 0.65;
  return (
    <group>
      <FitPlot w={cur.w} showVal={mode !== 'shuffled'} />
      <LossCurves run={run} k={k} maxY={maxY} totalSteps={run.length - 1} />
      <Label position={[-2.4, 1.95, 0]} size={0.16} color="#0f172a">
        {mode === 'underfit' ? 'Linear model (2 params)' : mode === 'shuffled' ? 'Shuffled target labels' : 'Missing zero_grad()'}
      </Label>
      <Label position={[2.5, 1.95, 0]} size={0.16} color="#b91c1c">
        {`step ${cur.step} · train=${f3(cur.tl)} · val=${f3(cur.vl)}`}
      </Label>
      <Label position={[0, -2.28, 0]} size={0.14} color="#334155">
        {mode === 'underfit'
          ? 'Underfitting: BOTH train and val plateau high together — add capacity or better features'
          : mode === 'shuffled'
          ? 'Broken data/labels: loss stays stuck near the random-guess floor — inspect a batch!'
          : 'Forgot optimizer.zero_grad(): gradients sum across steps until updates overshoot'}
      </Label>
    </group>
  );
}

export function UnderfitBugMovie() {
  const [mode, setMode] = useState<BugMode>('underfit');
  return (
    <Movie3D
      key={mode}
      duration={4.6}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        mode === 'underfit'
          ? `Underfitting: linear model plateaus high on train (${f3(RUN_UNDERFIT[120].tl)}) AND val (${f3(RUN_UNDERFIT[120].vl)})`
          : mode === 'shuffled'
          ? `Shuffled labels / bad preprocessing: loss stays flat near ${f3(RUN_SHUFFLED[120].tl)}`
          : 'Forgetting optimizer.zero_grad() makes gradient norms accumulate linearly until the loss spikes'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Failure signature">
          <button type="button" aria-pressed={mode === 'underfit'} onClick={() => setMode('underfit')}>Underfitting</button>
          <button type="button" aria-pressed={mode === 'shuffled'} onClick={() => setMode('shuffled')}>Bad labels (flat)</button>
          <button type="button" aria-pressed={mode === 'nozero'} onClick={() => setMode('nozero')}>Forgot zero_grad()</button>
        </div>
      }
    >
      <UnderfitBugScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 6. Fix 1: Warmup + Gradient Clipping ---------- */
type ClipMode = 'none' | 'clip' | 'warmclip';
function WarmupClipScene({ mode }: { mode: ClipMode }) {
  const t = useSceneTime();
  const run = mode === 'none' ? RUN_HIGH_DIV : mode === 'clip' ? RUN_CLIP_ONLY : RUN_WARM_CLIP;
  const k = Math.min(run.length - 1, Math.floor(seg(t, 0.2, 4.5) * run.length));
  const cur = run[k];
  const fLr: Frame = { ox: -4.1, oy: -1.65, sx: 3.4 / 120, sy: 2.35 / 1.2, xMin: 0, xMax: 120, yMin: 0, yMax: 1.2 };
  const lrPts = run.slice(0, k + 1).map((s) => fp(fLr, s.step, Math.min(1.2, s.lr), 0.04));
  return (
    <group>
      <Plot2D f={fLr} xLabel="step" yLabel="effective LR" xTicks={[0, 60, 120]} yTicks={[0.5, 1.0]} />
      {lrPts.length > 1 && <Line points={lrPts} color="#7c3aed" lineWidth={2.8} />}
      <LossCurves run={run} k={k} maxY={1.4} showVal={false} />
      <Label position={[-2.4, 1.95, 0]} size={0.16} color="#6d28d9">
        {`grad norm = ${cur.gradNorm > 99 ? '>99' : f2(cur.gradNorm)} -> applied ${f2(cur.clippedNorm)}`}
      </Label>
      <Label position={[2.5, 1.95, 0]} size={0.16} color={cur.tl > 1.2 ? '#b91c1c' : '#15803d'}>
        {`lr=1.06 · train loss = ${cur.tl > 50 ? 'EXPLODED' : f3(cur.tl)}`}
      </Label>
      <Label position={[0, -2.28, 0]} size={0.14} color="#334155">
        {mode === 'none'
          ? 'No warmup, no clip: huge step-0 gradients blow weights apart immediately'
          : mode === 'clip'
          ? 'Clip alone (max_norm=0.75) caps spike size, though high constant LR still chatters'
          : 'Linear warmup + gradient clipping (0.75) + decay stabilizes lr=1.06 cleanly'}
      </Label>
    </group>
  );
}

export function WarmupClipMovie() {
  const [mode, setMode] = useState<ClipMode>('warmclip');
  return (
    <Movie3D
      key={mode}
      duration={5}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        mode === 'none'
          ? 'Unprotected lr=1.06 explodes at the first big gradient'
          : mode === 'clip'
          ? 'clip_grad_norm_(0.75) caps huge updates while preserving gradient direction'
          : 'Warmup ramps LR safely through noisy early gradients, then clip + decay converge smoothly'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Stability fixes">
          <button type="button" aria-pressed={mode === 'none'} onClick={() => setMode('none')}>No fixes</button>
          <button type="button" aria-pressed={mode === 'clip'} onClick={() => setMode('clip')}>+ Grad clip (0.75)</button>
          <button type="button" aria-pressed={mode === 'warmclip'} onClick={() => setMode('warmclip')}>+ Warmup + Clip</button>
        </div>
      }
    >
      <WarmupClipScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 7. Fix 2: LR Schedules (Cosine Decay) ---------- */
type SchedMode = 'low' | 'good' | 'cosine';
function ScheduleScene({ mode }: { mode: SchedMode }) {
  const t = useSceneTime();
  const run = mode === 'low' ? RUN_LOW : mode === 'good' ? RUN_GOOD : RUN_COSINE;
  const k = Math.min(run.length - 1, Math.floor(seg(t, 0.2, 4.5) * run.length));
  const cur = run[k];
  const fLr: Frame = { ox: -4.1, oy: -1.65, sx: 3.4 / 120, sy: 2.35 / 0.3, xMin: 0, xMax: 120, yMin: 0, yMax: 0.3 };
  const lrPts = run.slice(0, k + 1).map((s) => fp(fLr, s.step, Math.min(0.3, s.lr), 0.04));
  return (
    <group>
      <Plot2D f={fLr} xLabel="step" yLabel="learning rate" xTicks={[0, 60, 120]} yTicks={[0.1, 0.25]} />
      {lrPts.length > 1 && <Line points={lrPts} color="#7c3aed" lineWidth={2.8} />}
      <LossCurves run={run} k={k} maxY={0.5} />
      <Label position={[-2.4, 1.95, 0]} size={0.16} color="#6d28d9">
        {`Schedule LR now = ${f3(cur.lr)}`}
      </Label>
      <Label position={[2.5, 1.95, 0]} size={0.16} color="#15803d">
        {`step ${cur.step} · train=${f3(cur.tl)} · val=${f3(cur.vl)}`}
      </Label>
      <Label position={[0, -2.28, 0]} size={0.14} color="#334155">
        Cosine decay starts fast (lr=0.25) to cross flat ground, then shrinks toward 0.01 to settle cleanly
      </Label>
    </group>
  );
}

export function ScheduleMovie() {
  const [mode, setMode] = useState<SchedMode>('cosine');
  return (
    <Movie3D
      key={mode}
      duration={5}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        mode === 'low'
          ? 'Constant low LR (0.004) wastes steps moving slowly'
          : mode === 'good'
          ? 'Constant LR (0.08) finishes at val=0.022'
          : `Warmup + Cosine decay reaches val=${f3(RUN_COSINE[120].vl)} faster by taking big early strides and tiny final steps`
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="LR schedule">
          <button type="button" aria-pressed={mode === 'low'} onClick={() => setMode('low')}>Constant low</button>
          <button type="button" aria-pressed={mode === 'good'} onClick={() => setMode('good')}>Constant 0.08</button>
          <button type="button" aria-pressed={mode === 'cosine'} onClick={() => setMode('cosine')}>Warmup + Cosine</button>
        </div>
      }
    >
      <ScheduleScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 8. Fix 3: Weight decay + early stopping ---------- */
type RegMode = 'overfit' | 'wd' | 'early';
function RegularizeScene({ mode }: { mode: RegMode }) {
  const run = mode === 'overfit' ? RUN_OVERFIT : RUN_REG;
  const k = mode === 'early' ? OVERFIT_MIN_VAL.step : 200;
  const cur = run[k];
  const gap = cur.vl - cur.tl;
  return (
    <group>
      <FitPlot w={cur.w} />
      <LossCurves run={run} k={k} maxY={0.35} totalSteps={200} />
      <Label position={[-2.4, 1.95, 0]} size={0.16} color={mode === 'overfit' ? '#b91c1c' : '#15803d'}>
        {mode === 'overfit' ? 'No regularization (step 200)' : mode === 'wd' ? 'Weight decay lambda=0.35' : `Early stop @ step ${k}`}
      </Label>
      <Label position={[2.5, 1.95, 0]} size={0.16} color="#0f172a">
        {`train=${f3(cur.tl)} · val=${f3(cur.vl)} · gap=${f3(gap)}`}
      </Label>
      <Label position={[0, -2.28, 0]} size={0.14} color="#334155">
        {mode === 'overfit'
          ? 'Unchecked weights memorize noise bumps (val=0.089)'
          : mode === 'wd'
          ? 'Weight decay penalizes big high-freq weights, dropping val loss 4x to 0.020'
          : 'Early stopping freezes weights right before validation turns upward'}
      </Label>
    </group>
  );
}

export function RegularizeMovie() {
  const [mode, setMode] = useState<RegMode>('wd');
  return (
    <Movie3D
      key={mode}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        mode === 'overfit'
          ? `Without regularization: curve chases noise points and val climbs to ${f3(RUN_OVERFIT[200].vl)}`
          : mode === 'wd'
          ? `Weight decay smooths out high-frequency wiggles and lowers val loss to ${f3(RUN_REG[200].vl)}`
          : `Early stopping saves step ${OVERFIT_MIN_VAL.step} (val=${f3(OVERFIT_MIN_VAL.vl)}) before noise memorization starts`
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Regularization fix">
          <button type="button" aria-pressed={mode === 'overfit'} onClick={() => setMode('overfit')}>No fix (overfit)</button>
          <button type="button" aria-pressed={mode === 'wd'} onClick={() => setMode('wd')}>Weight decay</button>
          <button type="button" aria-pressed={mode === 'early'} onClick={() => setMode('early')}>Early stop</button>
        </div>
      }
    >
      <RegularizeScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 9. Interview check ---------- */
const DBG_VIEWS = [
  { id: 'div', label: 'Loss explodes' },
  { id: 'flat', label: 'Flat / crawls' },
  { id: 'gap', label: 'Train << Val' },
  { id: 'valLow', label: 'Val < Train' },
] as const;

function DebuggingInterviewScene({ focus }: { focus: (typeof DBG_VIEWS)[number]['id'] }) {
  const run = focus === 'div' ? RUN_HIGH_DIV : focus === 'flat' ? RUN_LOW : RUN_OVERFIT;
  const k = focus === 'gap' ? 200 : focus === 'valLow' ? 40 : 120;
  const msgs: [string, string][] =
    focus === 'div'
      ? [
          ['Symptom: Loss spikes or turns NaN', '#b91c1c'],
          ['1. Lower LR 3-10x or add linear warmup', '#0f172a'],
          ['2. Clip grad norms (max_norm = 1.0)', '#0f172a'],
          ['3. Check bf16 vs fp16 GradScaler & zero_grad', '#475569'],
        ]
      : focus === 'flat'
      ? [
          ['Symptom: Loss barely drops or stays flat', '#b45309'],
          ['Slow downward slope -> LR too low (try 5-10x)', '#0f172a'],
          [`Flat near floor (${f3(RUN_SHUFFLED[120].tl)}) -> check labels/loss`, '#0f172a'],
          ['Verify gradients flow (not detached / frozen)', '#475569'],
        ]
      : focus === 'gap'
      ? [
          ['Symptom: Train falls, Val climbs (Overfit)', '#d97706'],
          [`Gap here: +${f3(RUN_OVERFIT[200].vl - RUN_OVERFIT[200].tl)} by step 200`, '#0f172a'],
          ['Fix: more data, weight decay, dropout', '#0f172a'],
          [`Fix: early stop at min val (${f3(OVERFIT_MIN_VAL.vl)})`, '#15803d'],
        ]
      : [
          ['Symptom: Val loss LOWER than Train loss', '#2563eb'],
          ['1. Dropout/noise active in train, off in eval()', '#0f172a'],
          ['2. Train loss averaged across batch; val at end', '#0f172a'],
          ['3. Check for train/val leakage or easier val', '#475569'],
        ];
  return (
    <group>
      <LossCurves run={run} k={Math.min(run.length - 1, k)} maxY={focus === 'div' ? 1.5 : 0.45} totalSteps={run.length - 1} />
      <group position={[-4.2, 1.5, 0]}>
        {msgs.map(([txt, col], i) => (
          <Label key={txt} position={[0, -i * 0.56, 0]} size={i === 0 ? 0.18 : 0.15} color={col} anchorX="left">
            {txt}
          </Label>
        ))}
      </group>
    </group>
  );
}

export function DebuggingInterviewMovie() {
  const [focus, setFocus] = useState<(typeof DBG_VIEWS)[number]['id']>('gap');
  return (
    <Movie3D
      key={focus}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() => 'Interview check: match the loss curve shape to its exact root cause and fix'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Diagnostic case">
          {DBG_VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={focus === v.id} onClick={() => setFocus(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      }
    >
      <DebuggingInterviewScene focus={focus} />
    </Movie3D>
  );
}

/* ---------- 10. Recap: 4 curve signatures side by side ---------- */
const CARDS = [
  { name: 'Healthy', sub: `lr=0.08 -> val ${f3(RUN_GOOD[120].vl)}`, col: '#16a34a', bg: '#dcfce7', run: RUN_GOOD },
  { name: 'LR too high', sub: 'lr=1.06 -> explodes!', col: '#dc2626', bg: '#fee2e2', run: RUN_HIGH_DIV },
  { name: 'LR too low', sub: `lr=0.004 -> crawls (${f3(RUN_LOW[120].tl)})`, col: '#d97706', bg: '#fef3c7', run: RUN_LOW },
  { name: 'Overfitting', sub: `gap +${f3(RUN_OVERFIT[200].vl - RUN_OVERFIT[200].tl)} -> add WD`, col: '#7c3aed', bg: '#ede9fe', run: RUN_OVERFIT },
];

function DebuggingRecapScene() {
  const t = useSceneTime();
  const active = Math.min(3, Math.floor(seg(t, 0.1, 7.2) * 4));
  const c = CARDS[active];
  const k = Math.min(c.run.length - 1, Math.floor(seg(t % 2, 0.1, 1.8) * c.run.length));
  return (
    <group>
      {CARDS.map((card, i) => {
        const y = 1.45 - i * 0.92;
        const on = i === active;
        return (
          <group key={card.name} position={[-2.3, y, 0]}>
            <RoundedBox args={[3.9, 0.72, 0.12]} radius={0.07}>
              <meshStandardMaterial color={on ? card.bg : '#f8fafc'} />
            </RoundedBox>
            <Label position={[-1.75, 0.14, 0.1]} size={0.16} color={card.col} anchorX="left">{card.name}</Label>
            <Label position={[-1.75, -0.14, 0.1]} size={0.14} color="#334155" anchorX="left">{card.sub}</Label>
          </group>
        );
      })}
      <LossCurves run={c.run} k={k} maxY={active === 1 ? 1.5 : 0.45} totalSteps={c.run.length - 1} />
      <Label position={[2.5, 1.95, 0]} size={0.17} color={c.col}>{`${c.name} signature`}</Label>
    </group>
  );
}

export function DebuggingRecapMovie() {
  return (
    <Movie3D
      duration={8}
      camera={[0, 0.2, 9.8]}
      caption={(t) => {
        const i = Math.min(3, Math.floor(seg(t, 0.1, 7.2) * 4));
        return `Recap (${CARDS[i].name}): read train vs val curves first, then apply the targeted fix`;
      }}
    >
      <DebuggingRecapScene />
    </Movie3D>
  );
}
