/**
 * Learning-rate schedule movies: five curves with one value worked by hand, the loss each one produces, and why warmup helps.
 * Numbers: initRegStoryData.ts.
 */
import { Axes, C, CX, DataCard, Dot, Label, Poly, Seg, bx, by, ease, f2, f3, seg, sp, useSceneTime, type Bx } from './LossKit';
import { CycleMovie, StepCard } from './HandKit';
import { rows } from './InitMovies';
import {
  SCHEDS, SCHED_COL, SCHED_HAND, SCHED_LOSS, SCHED_NAME, SCHED_T, WARM_H, WARM_HAND, WARM_LR, WARM_RUN, WARM_STEPS, lrAt, warmLr,
} from './initRegStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const CAM: [number, number, number] = [0, 0, 7.9];
const steps = (n: number) => Array.from({ length: n }, (_, i) => i);

/* ================= schedules ================= */
type SchK = 'hand' | 'curves' | 'loss';
const LRB: Bx = { x0: -4.9, y0: -1.5, w: 6, h: 3.0, xr: [0, SCHED_T], yr: [0, 0.11] };
function SchHand() {
  const t = useSceneTime(), H = SCHED_HAND, d = T(t, 0.4, 3.2), cut = Math.floor(99 * d), m = T(t, 3.8, 4.6);
  return (
    <group>
      <Axes b={LRB} title="warmup for 10 steps, then half a cosine down" xl="step" yl="learning rate" xt={[0, 10, 25, 50, 75, 100]} yt={[0, 0.05, 0.1]} ts={0.1}>
        <Poly b={LRB} xy={steps(cut + 1).map((i) => [i, lrAt('warmup', i)] as [number, number])} color={SCHED_COL.warmup} width={3.4} />
        {m > 0.05 && <><Seg a={[bx(LRB, 55), by(LRB, 0)]} b={[bx(LRB, 55), by(LRB, H.lr * m)]} color={C.red} width={2} dashed /><Dot p={[bx(LRB, 55), by(LRB, H.lr * m)]} r={0.1} color={C.red} /></>}
        {m > 0.9 && <Label position={[bx(LRB, 55) + 0.12, by(LRB, H.lr) + 0.18, 0.1]} size={0.13} color={C.red} anchorX="left">{`step 55: ${f2(H.lr)}`}</Label>}
      </Axes>
      <StepCard position={[CX + 0.6, 0.2, 0]} tone="teal" title="learning rate at step 55, by hand" times={[0.4, 1.6, 2.8, 4.0, 5.2, 6.4]} rows={rows(
        <>peak 0.1, warmup 10, total 100</>,
        <>step 4 (warming): 0.1·5/10 = {sp(C.grn, f2(H.early))}</>,
        <>step 55: progress = (55−10)/90 = {sp(C.vio, f2(H.prog))}</>,
        <>cos(π · 0.5) = {sp(C.vio, '0')}</>,
        <>lr = 0.5 · 0.1 · (1 + 0) = {sp(C.red, f2(H.lr))}</>,
        <>half way through → half the peak</>)} />
    </group>
  );
}
function SchCurves() {
  const t = useSceneTime(), n = 5;
  return (
    <group>
      <Axes b={LRB} title="five ways to move the step size" xl="step" yl="learning rate" xt={[0, 25, 50, 75, 100]} yt={[0, 0.05, 0.1]} ts={0.1}>
        {SCHEDS.map((k, i) => { const cut = Math.floor(99 * T(t, 0.3 + i * 1.0, 1.3 + i * 1.0)); return <Poly key={k} b={LRB} xy={steps(cut + 1).map((s) => [s, lrAt(k, s)] as [number, number])} color={SCHED_COL[k]} width={3.2} />; })}
      </Axes>
      <DataCard position={[CX + 0.4, 0.3, 0]} tone="teal" title="learning rate at step 0 / 50 / 99" rows={rows(...SCHEDS.map((k, i) => t > 1.3 + i * 1.0 - 0.3 && <>{sp(SCHED_COL[k], SCHED_NAME[k].padEnd(16))}{lrAt(k, 0).toFixed(3)} {lrAt(k, 50).toFixed(3)} {lrAt(k, 99).toFixed(3)}</>))} />
      <Label position={[CX + 0.4, -1.55, 0]} size={0.11} color="#64748b">{t > n ? 'high early to explore, low late to settle' : ' '}</Label>
    </group>
  );
}
function SchLoss() {
  const t = useSceneTime(), b: Bx = { x0: -4.9, y0: -1.5, w: 6, h: 3.0, xr: [0, SCHED_T], yr: [0, 2.5] };
  const cut = Math.floor(99 * T(t, 0.4, 4.4));
  return (
    <group>
      <Axes b={b} title="training loss of the same noisy model under each schedule" xl="step" yl="loss" xt={[0, 25, 50, 75, 100]} yt={[0, 1, 2]} ts={0.1}>
        {SCHEDS.map((k) => <Poly key={k} b={b} xy={steps(cut + 1).map((s) => [s, Math.min(2.5, SCHED_LOSS[k][s])] as [number, number])} color={SCHED_COL[k]} width={3} />)}
      </Axes>
      <DataCard position={[CX + 0.4, 0.3, 0]} tone="teal" title="final loss, step 99" rows={rows(...SCHEDS.map((k) => t > 4.4 && <>{sp(SCHED_COL[k], SCHED_NAME[k].padEnd(16))}{f3(SCHED_LOSS[k][99])}</>), t > 4.4 && 'constant stays noisy at the bottom', t > 4.4 && 'decaying schedules settle')} />
    </group>
  );
}
export function SchedMovie() {
  return (
    <CycleMovie<SchK> keys={['hand', 'curves', 'loss']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.0 : k === 'curves' ? 6.6 : 7.0)}
      name={(k) => (k === 'hand' ? '1 one value by hand' : k === 'curves' ? '2 five curves' : '3 their loss curves')}
      cap={(k) => (k === 'hand' ? '1 · Reading the learning rate off a warmup + cosine schedule' : k === 'curves' ? '2 · Constant, step, cosine, warmup, one-cycle' : '3 · The same model trained under each schedule')}
      render={(k) => (k === 'hand' ? <SchHand /> : k === 'curves' ? <SchCurves /> : <SchLoss />)} />
  );
}

/* ================= warmup ================= */
type WarmK = 'hand' | 'why';
function WarmHand() {
  const t = useSceneTime(), W = WARM_HAND, p = WARM_RUN, b: Bx = { x0: -4.9, y0: -1.5, w: 6, h: 3.0, xr: [0, 4], yr: [-14, 14] };
  const k = Math.floor(4 * T(t, 0.6, 5.0));
  const pts = (arr: number[]): [number, number][] => arr.slice(0, k + 1).map((v, i) => [i, Math.max(-14, Math.min(14, v))]);
  return (
    <group>
      <Axes b={b} title="distance from the minimum, first four steps" xl="step" xt={[0, 1, 2, 3, 4]} yt={[-12, -6, 0, 6, 12]} ts={0.1}>
        <Poly b={b} xy={pts(p.none.path)} color={C.red} width={3.4} /><Poly b={b} xy={pts(p.warmup.path)} color={C.grn} width={3.4} />
      </Axes>
      <StepCard position={[CX + 0.6, 0.2, 0]} tone="rose" title="one early step, by hand" times={[0.4, 1.6, 2.8, 4.0, 5.2, 6.4]} rows={rows(
        <>start θ = 1; curvature h = {WARM_H(0)}</>,
        <>new θ = θ·(1 − lr·h)</>,
        <>{sp(C.red, 'full lr 0.15')}: 1 − 0.15·20 = {sp(C.red, f2(W.factor))}</>,
        <>θ = 1 → {sp(C.red, f2(p.none.path[1]))} → {sp(C.red, f2(p.none.path[2]))}: it grows</>,
        <>{sp(C.grn, 'warmup lr 0.00375')}: 1 − 0.075 = {sp(C.grn, f2(W.small))}</>,
        <>θ = 1 → {sp(C.grn, f2(p.warmup.path[1]))}: it shrinks</>)} />
    </group>
  );
}
function WarmWhy() {
  const t = useSceneTime(), p = WARM_RUN;
  const bh: Bx = { x0: -4.9, y0: 0.35, w: 6, h: 1.25, xr: [0, WARM_STEPS], yr: [0, 22] }, bt: Bx = { x0: -4.9, y0: -1.85, w: 6, h: 1.2, xr: [0, WARM_STEPS], yr: [0, 200] };
  const k = Math.floor(WARM_STEPS * T(t, 0.4, 5.0)), up = steps(k + 1);
  const limit = (kind: 'none' | 'warmup') => up.map((s) => [s, Math.min(22, 2 / warmLr(kind, s))] as [number, number]);
  const pk = Math.max(...p.none.path.map(Math.abs));
  return (
    <group>
      <Axes b={bh} title="how sharp the loss is (h) vs the most it can take (2 / lr)" xt={[0, 20, 40, 60]} yt={[0, 10, 20]} ts={0.09}>
        <Poly b={bh} xy={up.map((s) => [s, WARM_H(s)] as [number, number])} color={C.ink} width={3} />
        <Poly b={bh} xy={limit('none')} color={C.red} width={2.4} /><Poly b={bh} xy={limit('warmup')} color={C.grn} width={2.4} />
      </Axes>
      <Axes b={bt} title="|θ|: how far from the minimum" xl="step" xt={[0, 20, 40, 60]} yt={[0, 100, 200]} ts={0.09}>
        <Poly b={bt} xy={up.map((s) => [s, Math.min(200, Math.abs(p.none.path[s]))] as [number, number])} color={C.red} width={3} />
        <Poly b={bt} xy={up.map((s) => [s, Math.min(200, Math.abs(p.warmup.path[s]))] as [number, number])} color={C.grn} width={3} />
      </Axes>
      <DataCard position={[CX + 0.4, 0.4, 0]} tone="rose" title="stable only if lr·h < 2" rows={rows(
        <>{sp(C.red, 'full lr')} limit 2/0.15 = 13.3</>,
        <>h starts at 20, falls below it at step {up.findIndex((s) => WARM_H(s) < 2 / WARM_LR)}</>,
        t > 4 && <>until then θ blows up to {sp(C.red, Math.round(pk).toString())}</>,
        <>{sp(C.grn, 'warmup')} lr ramps over 40 steps</>,
        t > 4 && <>the limit stays above h: θ ≈ {sp(C.grn, '0')}</>)} />
    </group>
  );
}
export function WarmupMovie() {
  return (
    <CycleMovie<WarmK> keys={['hand', 'why']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.4 : 7.0)}
      name={(k) => (k === 'hand' ? '1 one early step' : '2 why it blows up')}
      cap={(k) => (k === 'hand' ? '1 · A big step on a sharp loss overshoots by twice as far' : '2 · Early the loss is sharp; warmup waits until it relaxes')}
      render={(k) => (k === 'hand' ? <WarmHand /> : <WarmWhy />)} />
  );
}
