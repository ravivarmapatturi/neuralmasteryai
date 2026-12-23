/**
 * Calculus & Optimization, part 2: two weights (slices, gradient field, descent), curvature and Hessian, convex vs bumpy,
 * saddles, Taylor, momentum/Adam, Lagrange multipliers and the numerical gradient check. Numbers: calcStoryData.ts.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, Curve, FrameClear, Pills, type Box } from './ml1Plot';
import { CycleMovie, StepCard, startFirst, useHandLead } from './HandKit';
import {
  BUMPY, BUMPY_MIN, BUMPY_RUNS, BUMPY_STARTS, CHECK, CHECK_BEST, CHECK_ROWS, CHORD, chordGap, chordMinGap, CONS, CONS_SOL, type Constraint, CURV, curvInfo, curvLoss,
  d2BUMPY, dBUMPY, EIG, FIELD_LEVELS, GD1, GD2, gradWB, HESS, L_STAR, LR1, LR1_NAME, LR2, LR2_NAME, mse, NEWTON2, OPT_CFG, OPT_NAME, OPTS, type Opt, reached,
  SADDLE, SADDLE_RUNS, SLICE_INFO, XS, YS, dL1,  type Slice, START2, TAY_A, TAY_NEWTON, taylor, taylorTrust, W_STAR, B_STAR, L1, CURV_A, CURV_B,
} from './calcStoryData';
import { Ball, BLUE, clipSeg, ContourHeat, Contours, DataPanel, f2, GRN, INK, ORG, Readout, Rect, RED, SLATE, Surface, VIO, AMB, TEAL, clampV } from './CalcKit';
import { LB } from './CalcStory';
const CAMC: [number, number, number] = [0, 0, 10.4];

/* two-weight box: equal scale on both axes so gradients really look perpendicular to the contours */
export const W2: Box = { x0: 0.7, y0: -1.97, w: 3.4, h: 3.93, xr: [-0.5, 2.7], yr: [-0.9, 2.8] };
const inW2 = (w: number, b: number) => w >= W2.xr[0] && w <= W2.xr[1] && b >= W2.yr[0] && b <= W2.yr[1];
const p2 = (w: number, b: number, z = 0.06): Vec3 => at(W2, w, b, z) as Vec3;
const LEVELS = FIELD_LEVELS;
function W2Frame({ title = 'the two weights' }: { title?: string }) {
  return (
    <FrameClear b={W2} title={title} xl="weight w">
      {[0, 1, 2].map((v) => <Label key={`w${v}`} position={[at(W2, v, W2.yr[0])[0], W2.y0 - 0.18, 0.02]} size={0.1} color={SLATE}>{String(v)}</Label>)}
      <Label position={[W2.x0 - 0.38, W2.y0 + W2.h / 2, 0.02]} size={0.11} color={SLATE} anchorX="right">bias b</Label>
      {[0, 1, 2].map((v) => <Label key={`b${v}`} position={[W2.x0 - 0.1, at(W2, W2.xr[0], v)[1], 0.02]} size={0.1} color={SLATE} anchorX="right">{String(v)}</Label>)}
    </FrameClear>
  );
}
const Star = () => <mesh position={p2(1.05, 1.25, 0.1)} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.16, 0.16, 0.05]} /><meshStandardMaterial color={GRN} /></mesh>;
const trimPath = (path: { w: number; b: number }[], n: number) => {
  const out: Vec3[] = [];
  for (let i = 0; i <= Math.min(n, path.length - 1); i++) { if (!inW2(path[i].w, path[i].b)) break; out.push(p2(path[i].w, path[i].b, 0.07)); }
  return out;
};


/* ============ worked by hand: a gradient from the four data points ============ */
const HB: Box = { x0: -4.7, y0: -1.45, w: 3.3, h: 2.9, xr: [0, 5], yr: [0, 7] };
function GradHandScene({ w, b, both }: { w: number; b: number; both: boolean }) {
  const g = gradWB(w, b), r = XS.map((x, i) => { const yh = w * x + b; return { x, y: YS[i], yh, e: yh - YS[i] }; });
  return (
    <group>
      <DataPanel w={w} b={b} box={HB} title="the model and its four errors" />
      <StepCard position={[2.2, -0.3, 0]} tone="amber" title={`slope of the loss at w = ${f2(w)}, b = ${f2(b)}`} times={[0.3, 1.0, 2.0, 3.0, 4.0, 5.2, 6.2, 7.0]} rows={[
        `ŷ = w·x + b = ${f2(w)}·x + ${f2(b)}`,
        ...r.map((q) => `x=${q.x}: ŷ=${f2(q.yh)}, e=ŷ−${q.y}=${f2(q.e)}, 2xe=${f2(2 * q.x * q.e)}`),
        `∂L/∂w = mean of 2xe = ${f2(g[0])}`,
        both ? `∂L/∂b = mean of 2e = ${f2(g[1])}` : 'b is frozen, so only w can move',
        both ? `gradient = (${f2(g[0])}, ${f2(g[1])})` : `this is the red tangent next`,
      ]} />
    </group>
  );
}

/* ============ 8. partial derivatives: slices of the loss surface ============ */
const SF = (w: number, b: number) => mse(w, b);
const S3 = { xr: [-0.5, 2.7] as [number, number], zr: [-0.9, 2.8] as [number, number], size: [4.6, 4.2] as [number, number], hs: 0.065, maxH: 2.7 };
const s3 = (w: number, b: number, f = mse(w, b)): Vec3 => [((w - S3.xr[0]) / (S3.xr[1] - S3.xr[0]) - 0.5) * S3.size[0], Math.min(S3.maxH, f * S3.hs), ((b - S3.zr[0]) / (S3.zr[1] - S3.zr[0]) - 0.5) * S3.size[1]];
function SlicesScene({ s }: { s: Slice }) {
  const t = useSceneTime(), info = SLICE_INFO[s], g = ease(seg(t, 0.4, 2.4)), tg = ease(seg(t, 2.8, 4.2));
  const alongW = s !== 'w0', fixed = s === 'b0' ? 0 : s === 'b125' ? 1.25 : 0;
  const curve: Vec3[] = Array.from({ length: 61 }, (_, i) => {
    const u = (i / 60) * g, v = alongW ? lerp(S3.xr[0], S3.xr[1], u) : lerp(S3.zr[0], S3.zr[1], u);
    const q = alongW ? s3(v, fixed) : s3(fixed, v); return [q[0], q[1] + 0.03, q[2]];
  });
  const h = 0.45, sl = info.slope, f0 = alongW ? mse(0, fixed) : mse(fixed, 0);
  const tan: Vec3[] = alongW
    ? [s3(-h, fixed, f0 - sl * h), s3(h, fixed, f0 + sl * h)] : [s3(fixed, -h, f0 - sl * h), s3(fixed, h, f0 + sl * h)];
  const base = alongW ? s3(0, fixed) : s3(fixed, 0);
  const planeZ = alongW ? s3(0, fixed)[2] : 0, planeX = alongW ? 0 : s3(fixed, 0)[0];
  return (
    <group position={[0.9, -0.6, 0]}>
      <Surface f={SF} xr={S3.xr} zr={S3.zr} size={S3.size} hs={S3.hs} maxH={S3.maxH} opacity={0.82} />
      {alongW
        ? <mesh position={[0, 1.35, planeZ]} scale={[g, 1, 1]}><planeGeometry args={[S3.size[0], 2.7]} /><meshBasicMaterial color={VIO} transparent opacity={0.13} side={2} toneMapped={false} /></mesh>
        : <mesh position={[planeX, 1.35, 0]} rotation={[0, Math.PI / 2, 0]} scale={[g, 1, 1]}><planeGeometry args={[S3.size[1], 2.7]} /><meshBasicMaterial color={VIO} transparent opacity={0.13} side={2} toneMapped={false} /></mesh>}
      <Line points={curve} color={VIO} lineWidth={3.4} />
      <Ball p={[base[0], base[1] + 0.05, base[2]]} c={ORG} r={0.09} />
      {tg > 0 && <Line points={tan.map((q) => [lerp(base[0], q[0], tg), lerp(base[1], q[1], tg) + 0.05, lerp(base[2], q[2], tg)] as Vec3)} color={RED} lineWidth={3.4} />}
      <Label position={[0, -0.3, 2.35]} size={0.12} color={SLATE}>weight w →</Label>
      <Label position={[2.55, -0.3, 0]} size={0.12} color={SLATE}>bias b →</Label>
      <Label position={[-2.2, 2.5, 0]} size={0.12} color={SLATE}>height = loss</Label>
    </group>
  );
}
type SlMv = 'hand' | Slice;
export function SlicesMovie() {
  return (
    <CycleMovie<SlMv> keys={['hand', 'b125', 'b0', 'w0']} camera={(k) => (k === 'hand' ? CAMC : [2.2, 2.8, 8.8])} label="Slice" dur={(k) => (k === 'hand' ? 8.6 : 5.2)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: the slope along w at (0, 1.25)' : `Cut the surface where ${SLICE_INFO[k].fixed}: the slope along the cut is a partial derivative`)}
      name={(k) => (k === 'hand' ? 'by hand' : SLICE_INFO[k].name)}
      render={(k) => (k === 'hand' ? <GradHandScene w={0} b={1.25} both={false} /> : (
        <>
          <SlicesScene s={k} />
          <Readout lines={[
            ['loss surface L(w, b)', INK], [`at  w = 0,  b = ${k === 'b125' ? 1.25 : 0}`, INK], [`slice: ${SLICE_INFO[k].fixed} (violet)`, VIO],
            [`${k === 'w0' ? '∂L/∂b' : '∂L/∂w'} = ${f2(SLICE_INFO[k].slope)}`, RED], [`the red tangent is that slope`, RED],
            ['', INK], [k === 'b125' ? 'this is exactly the one-weight' : 'other weight frozen:', SLATE], [k === 'b125' ? 'curve from the first steps' : 'it is a one-weight problem', SLATE],
          ]} p={[-4.9, 1.75, 0]} />
        </>
      ))} />
  );
}

/* ============ 9. gradient field ============ */
const COLS = Array.from({ length: 6 }, (_, i) => -0.2 + i * 0.52), ROWS = Array.from({ length: 7 }, (_, j) => -0.6 + j * 0.53);
const FP: [number, number] = [0.5, 0.2];
function FieldScene({ down }: { down: boolean }) {
  const t = useSceneTime(), sgn = down ? -1 : 1, sc = (i: number) => ease(seg(t, 0.4 + i * 0.045, 1.4 + i * 0.045)), pa = ease(seg(t, 3.6, 5.2));
  const arrow = (w: number, b: number, k: number, color: string, wid = 1.8, head = 0.09, boost = 1): React.ReactNode => {
    const [gw, gb] = gradWB(w, b), n = Math.hypot(gw, gb) || 1, len = Math.min(0.5, 0.07 * Math.sqrt(n) + 0.08) * k * boost;
    const A = p2(w, b), dir: [number, number] = [(sgn * gw) / n, (sgn * gb) / n];
    // equal scale on both axes, so no stretch is needed
    const T: Vec3 = [A[0] + dir[0] * len, A[1] + dir[1] * len, 0.09];
    return len > 0.06 ? <Arrow key={`${w}${b}`} from={A} to={T} color={color} width={wid} head={head} /> : null;
  };
  const [gw, gb] = gradWB(...FP);
  const A = p2(...FP, 0.1);
  const comp = (a: number, b2: number): Vec3 => [A[0] + a * 0.05 * pa, A[1] + b2 * 0.05 * pa, 0.1];
  return (
    <group>
      <W2Frame title="contours (equal-loss lines) and slopes" />
      <ContourHeat b={W2} f={mse} max={34} />
      <Contours b={W2} f={mse} levels={LEVELS} color="#64748b" width={1.1} />
      <Star />
      {COLS.flatMap((w, i) => ROWS.map((b, j) => arrow(w, b, sc(i + j), down ? '#15803d' : '#b91c1c')))}
      {pa > 0 && <group>
        <Ball p={A} c={INK} r={0.07} />
        <Line points={[A, comp(sgn * gw, 0)]} color={VIO} lineWidth={2.6} />
        <Line points={[A, comp(0, sgn * gb)]} color={AMB} lineWidth={2.6} />
        <Line points={[comp(sgn * gw, 0), comp(sgn * gw, sgn * gb)]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.04} gapSize={0.04} />
        <Line points={[comp(0, sgn * gb), comp(sgn * gw, sgn * gb)]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.04} gapSize={0.04} />
        <Arrow from={A} to={comp(sgn * gw, sgn * gb)} color={INK} width={3} head={0.13} />
      </group>}
      <Readout lines={[
        [down ? '−gradient: where to step' : 'gradient: steepest uphill', down ? '#15803d' : '#b91c1c'], ['arrow ⟂ to the contour line', INK], ['longer arrow = steeper (shortened)', SLATE], ['', INK],
        [`black dot: w = ${FP[0]}, b = ${FP[1]}`, INK], [`∂L/∂w = ${f2(gw)}  (violet part)`, VIO], [`∂L/∂b = ${f2(gb)}  (amber part)`, '#b45309'],
        [`gradient = (${f2(gw)}, ${f2(gb)})`, INK], [`steepness |g| = ${f2(Math.hypot(gw, gb))}`, INK],
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
type FdMv = 'hand' | 'up' | 'down';
export function FieldMovie() {
  return (
    <CycleMovie<FdMv> keys={['hand', 'up', 'down']} camera={CAMC} label="Arrows" dur={(k) => (k === 'hand' ? 8.6 : 6)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: the gradient at (0.5, 0.2)' : 'At every point the gradient is an arrow straight across the contour lines, uphill')}
      name={(k) => (k === 'hand' ? 'by hand' : k === 'up' ? 'gradient (uphill)' : '−gradient (downhill)')}
      render={(k) => (k === 'hand' ? <GradHandScene w={FP[0]} b={FP[1]} both /> : <FieldScene down={k === 'down'} />)} />
  );
}

/* ============ 10. gradient descent, one weight ============ */

/** worked by hand: three updates of w with the arithmetic written out, ball sliding down the curve */
function GD1HandScene() {
  const t = useSceneTime(), lr = 0.06, run = GD1[lr], pos = Math.min(3, Math.max(0, (t - 1.8) / 2.0)), j = Math.min(2, Math.floor(pos)), fr = ease(pos - j);
  const w = lerp(run[j].w, run[j + 1].w, fr), l = L1(w);
  return (
    <group>
      <FrameClear b={LB} title="loss L(w): one step at a time" xl="weight w">
        {[0, 1, 2].map((v) => <Label key={v} position={[at(LB, v, 0)[0], LB.y0 - 0.2, 0.02]} size={0.1} color={SLATE}>{String(v)}</Label>)}
      </FrameClear>
      <Curve b={LB} f={L1} color={BLUE} width={3} />
      {run.slice(0, 4).map((q, i) => (pos >= i ? <Ball key={i} p={at(LB, q.w, q.l, 0.07) as Vec3} c={VIO} r={0.05} /> : null))}
      <Ball p={at(LB, w, l, 0.11) as Vec3} />
      <StepCard position={[-3.9, 0.3, 0]} tone="violet" title="gradient descent, three steps by hand" times={[0.3, 0.9, 2.2, 4.2, 6.2, 7.0]} rows={[
        `rule: w ← w − α · slope,   α = ${lr}`,
        `start: w = ${f2(run[0].w)}, slope = ${f2(run[0].g)}`,
        `step 1: ${f2(run[0].w)} − ${lr}·(${f2(run[0].g)}) = ${f2(run[1].w)}`,
        `step 2: ${f2(run[1].w)} − ${lr}·(${f2(run[1].g)}) = ${f2(run[2].w)}`,
        `step 3: ${f2(run[2].w)} − ${lr}·(${f2(run[2].g)}) = ${f2(run[3].w)}`,
        `loss: ${f2(run[0].l)} → ${f2(run[1].l)} → ${f2(run[2].l)} → ${f2(run[3].l)}`,
      ]} />
    </group>
  );
}
const MINI: Box = { x0: -4.5, y0: -2.05, w: 2.6, h: 1.25, xr: [0, 12], yr: [0, 20] };
function GD1Scene({ lr }: { lr: number }) {
  const t = useSceneTime(), run = GD1[lr], steps = run.length - 1;
  const k = Math.min(steps, Math.floor(seg(t, 0.5, 8.5) * (steps + 0.999)));
  const cur = run[k], fac = 1 - lr * 15;
  const trail = run.slice(0, k + 1);
  const off = (w: number) => w < LB.xr[0] || w > LB.xr[1];
  return (
    <group>
      <FrameClear b={LB} title="loss L(w): steps down the curve" xl="weight w">
        {[0, 1, 2].map((w) => <Label key={w} position={[at(LB, w, 0)[0], LB.y0 - 0.2, 0.02]} size={0.1} color={SLATE}>{String(w)}</Label>)}
      </FrameClear>
      <Curve b={LB} f={L1} color={BLUE} width={3} />
      {trail.slice(1).map((q, i) => { const a = trail[i]; return off(q.w) || off(a.w) ? null : <Line key={i} points={[at(LB, a.w, a.l, 0.06) as Vec3, at(LB, q.w, q.l, 0.06) as Vec3]} color={VIO} lineWidth={1.6} />; })}
      {trail.map((q, i) => (off(q.w) ? null : <Ball key={i} p={at(LB, q.w, q.l, 0.09) as Vec3} c={i === k ? ORG : VIO} r={i === k ? 0.11 : 0.05} />))}
      {off(cur.w) && <Label position={[LB.x0 + LB.w / 2, LB.y0 + LB.h - 0.3, 0.1]} size={0.14} color={RED}>flew off the picture</Label>}
      <FrameClear b={MINI} title="loss at each step" />
      <Line points={trail.map((q, i) => at(MINI, i, Math.min(20, q.l), 0.05) as Vec3)} color={ORG} lineWidth={2} />
      <Readout lines={[
        [`learning rate α = ${lr}  (${LR1_NAME[lr]})`, INK], [`step ${k} of ${steps}`, SLATE], [`w = ${Math.abs(cur.w) > 99 ? '±huge' : f2(cur.w)}`, BLUE],
        [`slope = ${Math.abs(cur.g) > 99 ? '±huge' : f2(cur.g)}`, VIO], [`loss = ${cur.l > 999 ? '> 999' : f2(cur.l)}`, RED],
        [`each step multiplies the gap`, SLATE], [`to the bottom by (1 − 15α) = ${f2(fac)}`, VIO],
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
type G1Mv = 'hand' | number;
export function GD1Movie() {
  return (
    <CycleMovie<G1Mv> keys={['hand', ...LR1]} auto={['hand', ...startFirst(LR1, 0.06)]} camera={CAMC} label="Learning rate" dur={(k) => (k === 'hand' ? 9.0 : 9.5)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: three updates with α = 0.06' : 'w ← w − α · slope, repeated: the learning rate decides everything')}
      name={(k) => (k === 'hand' ? 'by hand' : `α = ${k} · ${LR1_NAME[k as number]}`)} render={(k) => (k === 'hand' ? <GD1HandScene /> : <GD1Scene lr={k as number} />)} />
  );
}

/* ============ 11. gradient descent, two weights ============ */

/** worked by hand: the first two updates of both weights */
function GD2HandScene() {
  const t = useSceneTime(), lr = 0.06, run = GD2[lr], g0 = gradWB(run[0].w, run[0].b), g1 = gradWB(run[1].w, run[1].b);
  const pos = Math.min(2, Math.max(0, (t - 2.0) / 2.4)), j = Math.min(1, Math.floor(pos)), fr = ease(pos - j);
  const cw = lerp(run[j].w, run[j + 1].w, fr), cb = lerp(run[j].b, run[j + 1].b, fr);
  return (
    <group>
      <W2Frame title="two updates, each moves both weights" />
      <ContourHeat b={W2} f={mse} max={34} />
      <Contours b={W2} f={mse} levels={LEVELS} color="#64748b" width={1.1} />
      <Star />
      <Line points={[p2(run[0].w, run[0].b, 0.07), p2(cw, cb, 0.07)].concat(j > 0 ? [] : [])} color={VIO} lineWidth={2.2} />
      {j > 0 && <Line points={[p2(run[0].w, run[0].b, 0.07), p2(run[1].w, run[1].b, 0.07)]} color={VIO} lineWidth={2.2} />}
      <Ball p={p2(cw, cb, 0.1)} />
      <StepCard position={[-3.9, 0.2, 0]} tone="violet" title="both weights, by hand" times={[0.3, 1.0, 1.8, 4.4, 5.2, 6.0, 7.0]} rows={[
        `α = ${lr}   start (w, b) = (${f2(run[0].w)}, ${f2(run[0].b)})`,
        `gradient there = (${f2(g0[0])}, ${f2(g0[1])})`,
        `step 1: w = ${f2(run[0].w)} − ${lr}·(${f2(g0[0])}) = ${f2(run[1].w)}`,
        `        b = ${f2(run[0].b)} − ${lr}·(${f2(g0[1])}) = ${f2(run[1].b)}`,
        `gradient now = (${f2(g1[0])}, ${f2(g1[1])})`,
        `step 2: w = ${f2(run[2].w)}, b = ${f2(run[2].b)}`,
        `loss: ${f2(run[0].l)} → ${f2(run[1].l)} → ${f2(run[2].l)}`,
      ]} />
    </group>
  );
}
function GD2Scene({ lr }: { lr: number }) {
  const t = useSceneTime(), run = GD2[lr], steps = run.length - 1;
  const k = Math.min(steps, Math.floor(seg(t, 0.5, 9.5) * (steps + 0.999))), cur = run[k], inside = inW2(cur.w, cur.b);
  const path = trimPath(run, k);
  const cw = clampV(cur.w, -0.4, 3), cb = clampV(cur.b, -0.8, 7);
  return (
    <group>
      <W2Frame title="walking over the contours" />
      <ContourHeat b={W2} f={mse} max={34} />
      <Contours b={W2} f={mse} levels={LEVELS} color="#64748b" width={1.1} />
      <Star />
      {path.length > 1 && <Line points={path} color={VIO} lineWidth={2.2} />}
      {inside && <Ball p={p2(cur.w, cur.b, 0.1)} />}
      {!inside && <Label position={[W2.x0 + W2.w / 2, W2.y0 + W2.h - 0.3, 0.1]} size={0.14} color={RED}>left the picture: diverging</Label>}
      <DataPanel w={cw} b={cb} title="the line right now" />
      <Readout lines={[
        [`α = ${lr}  (${LR2_NAME[lr]})`, INK], [`step ${k} of ${steps}`, SLATE], [`w = ${Math.abs(cur.w) > 99 ? '±huge' : f2(cur.w)},  b = ${Math.abs(cur.b) > 99 ? '±huge' : f2(cur.b)}`, BLUE],
        [`loss = ${cur.l > 999 ? '> 999' : f2(cur.l)}`, RED], [`best: w = 1.05, b = 1.25`, GRN],
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
type G2Mv = 'hand' | number;
export function GD2Movie() {
  return (
    <CycleMovie<G2Mv> keys={['hand', ...LR2]} auto={['hand', ...startFirst(LR2, 0.06)]} camera={CAMC} label="Learning rate" dur={(k) => (k === 'hand' ? 9.0 : 10.5)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: two updates of both weights' : 'Two weights: a long narrow valley; the learning rate decides how it is walked')}
      name={(k) => (k === 'hand' ? 'by hand' : `α = ${k} · ${LR2_NAME[k as number]}`)} render={(k) => (k === 'hand' ? <GD2HandScene /> : <GD2Scene lr={k as number} />)} />
  );
}

/* ============ 12. convex vs bumpy ============ */
const BB: Box = { x0: -0.6, y0: -1.75, w: 5.1, h: 3.7, xr: [-3.6, 3.6], yr: [-0.8, 4.2] };
const bumpyFrame = (title: string) => (
  <FrameClear b={BB} title={title} xl="weight w">
    {[-3, -2, -1, 0, 1, 2, 3].map((w) => <Label key={w} position={[at(BB, w, BB.yr[0])[0], BB.y0 - 0.2, 0.02]} size={0.1} color={SLATE}>{String(w)}</Label>)}
  </FrameClear>
);
function ConvexScene({ bumpy }: { bumpy: boolean }) {
  const t = useSceneTime(), box = bumpy ? BB : LB, f = bumpy ? BUMPY : L1, [a, b] = bumpy ? CHORD.bumpy : CHORD.bowl;
  const uEnd = bumpy ? Array.from({ length: 101 }, (_, i) => i / 100).reduce((m, x) => (chordGap(f, a, b, x) < chordGap(f, a, b, m) ? x : m), 0) : 0.5;
  const u = uEnd * ease(seg(t, 0.6, 5.0));
  const gap = chordGap(f, a, b, u), minGap = chordMinGap(f, a, b), w = (1 - u) * a + u * b;
  const pA = at(box, a, f(a), 0.08) as Vec3, pB = at(box, b, f(b), 0.08) as Vec3;
  const onChord = (1 - u) * f(a) + u * f(b);
  return (
    <group>
      {bumpy ? bumpyFrame('loss against the weight: a bumpy curve') : <FrameClear b={LB} title="loss against the weight: a bowl" xl="weight w">{[0, 1, 2].map((v) => <Label key={v} position={[at(LB, v, 0)[0], LB.y0 - 0.2, 0.02]} size={0.1} color={SLATE}>{String(v)}</Label>)}</FrameClear>}
      <Curve b={box} f={f} color={BLUE} width={3} />
      <Line points={[pA, pB]} color={VIO} lineWidth={2} />
      <Ball p={pA} c={VIO} r={0.08} /><Ball p={pB} c={VIO} r={0.08} />
      <Line points={[at(box, w, f(w), 0.09) as Vec3, at(box, w, onChord, 0.09) as Vec3]} color={gap >= 0 ? GRN : RED} lineWidth={3.6} />
      <Ball p={at(box, w, f(w), 0.1) as Vec3} c={INK} r={0.07} />
      <Readout lines={[
        [bumpy ? 'bumpy: several dips' : 'bowl: one dip', INK], ['pick two points, draw the chord', VIO], ['slide along it and measure:', INK],
        [`chord − curve = ${f2(gap)}`, gap >= 0 ? GRN : RED], [gap >= 0 ? 'chord is above the curve' : 'chord is BELOW the curve', gap >= 0 ? GRN : RED],
        ['', INK], [bumpy ? `lowest gap ${f2(minGap)}: not convex` : `lowest gap ${f2(minGap)}: stays above`, bumpy ? RED : GRN],
        [bumpy ? 'dips and hills: descent can stall' : 'convex: any start reaches the bottom', SLATE],
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
export function ConvexMovie() {
  return <CycleMovie<'bowl' | 'bumpy'> keys={['bowl', 'bumpy']} camera={CAMC} label="Loss shape" dur={() => 6.2}
    cap={() => 'Convex test: a chord between any two points never dips below the curve'} name={(v) => (v === 'bowl' ? 'bowl (convex)' : 'bumpy (not convex)')} render={(k) => <ConvexScene bumpy={k === 'bumpy'} />} />;
}

/* ============ 13. local minima: the start decides ============ */
function BumpyScene({ w0 }: { w0: number }) {
  const t = useSceneTime(), run = BUMPY_RUNS.find((r) => r.w0 === w0)!, k = Math.min(60, Math.floor(seg(t, 0.5, 7.5) * 60.99)), w = run.path[k], done = k >= 59;
  const isGlobal = Math.abs(run.end - BUMPY_MIN.w) < 0.1;
  return (
    <group>
      {bumpyFrame('three dips, one lowest')}
      <Curve b={BB} f={BUMPY} color={BLUE} width={3} />
      <Line points={[at(BB, BUMPY_MIN.w, BB.yr[0] + 0.05, 0.03) as Vec3, at(BB, BUMPY_MIN.w, BUMPY_MIN.v, 0.03) as Vec3]} color={GRN} lineWidth={1.2} dashed dashSize={0.05} gapSize={0.05} />
      <Label position={[at(BB, BUMPY_MIN.w, BUMPY_MIN.v - 0.5)[0], at(BB, 0, BUMPY_MIN.v - 0.5)[1], 0.1]} size={0.11} color={GRN}>lowest</Label>
      {run.path.slice(0, k + 1).filter((_, i) => i % 3 === 0).map((q, i) => <Ball key={i} p={at(BB, q, BUMPY(q), 0.07) as Vec3} c={VIO} r={0.045} />)}
      <Ball p={at(BB, w, BUMPY(w), 0.11) as Vec3} />
      <Readout lines={[
        [`start at w = ${w0}`, INK], [`now w = ${f2(w)}`, BLUE], [`loss = ${f2(BUMPY(w))}`, RED], ['', INK],
        [done ? (isGlobal ? 'ends in the lowest dip' : 'ends in a local minimum') : 'rolling…', done ? (isGlobal ? GRN : RED) : SLATE],
        [done ? `final loss ${f2(run.loss)} vs best ${f2(BUMPY_MIN.v)}` : '', INK],
        ['same rule, same α = 0.1:', SLATE], ['only the start differs', SLATE],
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
export function BumpyMovie() {
  return <CycleMovie<number> keys={BUMPY_STARTS} auto={[0.3, 0.5, -3, 3]} start={0.3} camera={CAMC} label="Starting weight" dur={() => 8.5}
    cap={() => 'Starts 0.3 and 0.5 are almost the same, yet end in different dips'} name={(v) => `start w = ${v}`} render={(w0) => <BumpyScene w0={w0} />} />;
}

/* ============ 14. saddle point ============ */
function SaddleScene({ ridge }: { ridge: boolean }) {
  const run = ridge ? SADDLE_RUNS.ridge : SADDLE_RUNS.nudged, t = useSceneTime();
  const k = Math.min(run.length - 1, Math.floor(seg(t, 0.6, 8.4) * (run.length + 0.999))), q = run[k];
  const F = (x: number, z: number) => SADDLE(x, z) + 2, size: [number, number] = [3.8, 3.8], X = (v: number) => (v / 4) * size[0], H = (x: number, z: number) => F(x, z) * 0.5;
  const P = (x: number, z: number, dy = 0.04): Vec3 => [X(x), H(x, z) + dy, X(z)];
  const xs = Array.from({ length: 41 }, (_, i) => -2 + i * 0.1);
  const g = Math.hypot(q.x, -q.y);
  return (
    <group position={[1.9, -0.9, 0]}>
      <Surface f={F} xr={[-2, 2]} zr={[-2, 2]} size={size} hs={0.5} maxH={3} opacity={0.85} />
      <Line points={xs.map((x) => P(x, 0, 0.05))} color={GRN} lineWidth={3.2} />
      <Line points={xs.map((z) => P(0, z, 0.05))} color={RED} lineWidth={3.2} />
      <Label position={[X(2.2), H(2, 0) + 0.2, 0]} size={0.115} color="#15803d">up: a minimum along x</Label>
      <Label position={[0.2, H(0, 2) + 0.3, X(2.05)]} size={0.115} color={RED}>down: a maximum along y</Label>
      {run.slice(0, k + 1).filter((_, i) => i % 2 === 0).map((s, i) => <Ball key={i} p={P(s.x, s.y, 0.07)} c={VIO} r={0.04} />)}
      <Ball p={P(q.x, q.y, 0.1)} />
      <Readout lines={[
        [ridge ? 'start exactly on the ridge' : 'start nudged by 0.05 off it', INK], [`step ${k}`, SLATE], [`(x, y) = (${f2(q.x)}, ${f2(q.y)})`, BLUE],
        [`gradient size = ${g.toFixed(3)}`, g < 0.1 ? RED : GRN], [`height = ${f2(q.f)}`, INK],
        [ridge ? 'slope ≈ 0 in both directions:' : 'a tiny y-slope grows each step:', SLATE], [ridge ? 'descent stalls at the saddle' : 'it slides off the saddle', ridge ? RED : GRN],
      ]} p={[-6.8, 2.65, 0]} />
    </group>
  );
}
export function SaddleMovie() {
  return <CycleMovie<'ridge' | 'nudged'> keys={['ridge', 'nudged']} camera={[0.6, 2.6, 9.4]} label="Start" dur={() => 9.2}
    cap={() => 'A saddle: flat gradient, yet up in one direction and down in the other'} name={(v) => (v === 'ridge' ? 'exactly on the ridge' : 'nudged off the ridge')} render={(k) => <SaddleScene ridge={k === 'ridge'} />} />;
}

/* ============ 15. curvature ============ */
const CN: Record<number, string> = { 3: 'flat bowl', 15: 'our loss', 40: 'sharp bowl' };
function CurvScene({ k }: { k: number }) {
  const t = useSceneTime(), s = ease(seg(t, 0.8, 4.2)), n = ease(seg(t, 5.0, 6.4)), c = curvInfo(k), f = c.f;
  const w = lerp(CURV_A, CURV_B, s), slope = k * (w - W_STAR);
  const tl = (x: number, sl: number, half = 0.45): Vec3[] => clipSeg(LB, x, f(x), sl, half);
  const land = lerp(CURV_A, W_STAR, n);
  return (
    <group>
      <FrameClear b={LB} title="loss against the weight: how fast does the slope change?" xl="weight w">
        {[0, 1, 2].map((v) => <Label key={v} position={[at(LB, v, 0)[0], LB.y0 - 0.2, 0.02]} size={0.1} color={SLATE}>{String(v)}</Label>)}
      </FrameClear>
      <Curve b={LB} f={f} color={BLUE} width={3} />
      <Line points={tl(CURV_A, c.sA)} color={SLATE} lineWidth={2.2} />
      <Ball p={at(LB, CURV_A, f(CURV_A), 0.1) as Vec3} c={SLATE} r={0.08} />
      {s > 0 && <Line points={tl(w, slope)} color={VIO} lineWidth={2.8} />}
      <Ball p={at(LB, w, f(w), 0.11) as Vec3} c={VIO} r={0.09} />
      {n > 0 && <Arrow from={at(LB, CURV_A, 0.8, 0.1) as Vec3} to={at(LB, land, 0.8, 0.1) as Vec3} color={GRN} width={2.6} head={0.12} />}
      {n > 0.9 && <Label position={[at(LB, 1.0, 17)[0], at(LB, 0, 17)[1], 0.1]} size={0.115} color="#15803d">{`green: step = slope ÷ ${k}`}</Label>}
      <Readout lines={[
        [`curvature  L″ = ${k}  (${CN[k]})`, INK], [`slope at w = 0: ${f2(c.sA)}`, SLATE], [`slope at w = ${f2(w)}: ${f2(slope)}`, VIO],
        [`slope changed by ${f2(slope - c.sA)}`, RED], [`= ${k} × ${f2(w - CURV_A)}  (L″ × distance)`, RED], ['', INK],
        [`biggest safe step  α < 2/L″ = ${f2(c.maxLr)}`, '#b45309'], [`best step 1/L″ = ${f2(1 / k)}`, GRN],
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
export function CurvMovie() {
  return <CycleMovie<number> keys={CURV} start={CURV[0]} camera={CAMC} label="Curvature" dur={() => 7.2}
    cap={() => 'Curvature = how quickly the slope changes; it sets the step size'} name={(v) => `L″ = ${v} · ${CN[v]}`} render={(k) => <CurvScene k={k} />} />;
}

/* ============ 16. Hessian: axes of the bowl, gradient step vs Newton step ============ */
function HessScene({ newton, hand = false }: { newton: boolean; hand?: boolean }) {
  const t = useSceneTime(), g = ease(seg(t, 0.6, 2.0)), st = ease(seg(t, 2.4, 4.4));
  const lv = L_STAR + 1, c: [number, number] = [W_STAR, B_STAR];
  const a1 = Math.sqrt(2 / EIG.l1), a2 = Math.sqrt(2 / EIG.l2);
  const ax = (v: [number, number], a: number, col: string) => <Arrow from={p2(c[0] - v[0] * a * g, c[1] - v[1] * a * g, 0.09)} to={p2(c[0] + v[0] * a * g, c[1] + v[1] * a * g, 0.09)} color={col} width={2.4} head={0.1} />;
  const [gw, gb] = NEWTON2.g, lrS = 0.1;
  const gdLand: [number, number] = [START2[0] - lrS * gw, START2[1] - lrS * gb];
  const tgt = newton ? NEWTON2.landing : gdLand;
  const cur: [number, number] = [lerp(START2[0], tgt[0], st), lerp(START2[1], tgt[1], st)];
  return (
    <group>
      <W2Frame title="the Hessian describes the bowl's shape" />
      <ContourHeat b={W2} f={mse} max={34} />
      <Contours b={W2} f={mse} levels={LEVELS} color="#64748b" width={1.1} />
      <Contours b={W2} f={mse} levels={[lv]} color={VIO} width={2.4} z={0.04} />
      <Star />
      {ax(EIG.v2, a2, '#15803d')}{ax(EIG.v1, a1, RED)}
      <Ball p={p2(...START2, 0.09)} c={INK} r={0.08} />
      <Label position={[p2(0, 0)[0] + 0.12, p2(0, 0)[1] - 0.16, 0.1]} size={0.1} color={INK} anchorX="left">start</Label>
      {st > 0 && <Arrow from={p2(...START2, 0.1)} to={p2(cur[0], cur[1], 0.1)} color={newton ? GRN : ORG} width={3} head={0.13} />}
      {hand ? (() => {
        const [[ha, hb], [hc, hd]] = HESS, D = ha * hd - hb * hc, inv = [[hd / D, -hb / D], [-hc / D, ha / D]], [gw, gb] = NEWTON2.g;
        return (
          <StepCard position={[-3.9, 0.0, 0]} tone="violet" title="one Newton step, by hand" times={[0.3, 1.1, 1.9, 2.7, 3.5, 4.3, 5.1]} rows={[
            `start (0, 0): gradient g = (${f2(gw)}, ${f2(gb)})`,
            `Hessian H = [${f2(ha)} ${f2(hb)}; ${f2(hc)} ${f2(hd)}]`,
            `det H = ${f2(ha)}·${f2(hd)} − ${f2(hb)}·${f2(hc)} = ${f2(D)}`,
            `H⁻¹ = [${f2(inv[0][0])} ${f2(inv[0][1])}; ${f2(inv[1][0])} ${f2(inv[1][1])}]`,
            `step w: −(${f2(inv[0][0])}·${f2(gw)} + ${f2(inv[0][1])}·${f2(gb)}) = ${f2(NEWTON2.step[0])}`,
            `step b: −(${f2(inv[1][0])}·${f2(gw)} + ${f2(inv[1][1])}·${f2(gb)}) = ${f2(NEWTON2.step[1])}`,
            `lands at (${f2(NEWTON2.landing[0])}, ${f2(NEWTON2.landing[1])}), loss ${f2(mse(...NEWTON2.landing))}`,
          ]} />
        );
      })() : (
        <>
        <Readout lines={newton
        ? [['Newton step: H⁻¹ · gradient', '#15803d'], [`step = (${f2(NEWTON2.step[0])}, ${f2(NEWTON2.step[1])})`, INK], [`lands at (${f2(NEWTON2.landing[0])}, ${f2(NEWTON2.landing[1])})`, INK], [`loss after: ${f2(mse(...NEWTON2.landing))}`, GRN], ['exactly the bottom, in one jump', GRN], ['(only because this loss is a parabola)', SLATE]]
        : [['gradient step with α = 0.1', '#b45309'], [`step = −α·g = (${f2(gdLand[0])}, ${f2(gdLand[1])})`, INK], [`lands at (${f2(gdLand[0])}, ${f2(gdLand[1])})`, INK], [`loss after: ${f2(mse(...gdLand))}`, RED], ['it overshoots across the steep wall', RED], ['the curvature there is the large one', SLATE]]} p={[-4.9, 1.75, 0]} />
        <Readout lines={[
        [`Hessian H = [[${f2(HESS[0][0])}, ${f2(HESS[0][1])}], [${f2(HESS[1][0])}, ${f2(HESS[1][1])}]]`, INK],
        [`steep axis (red): curvature ${f2(EIG.l1)}`, RED], [`flat axis (green): curvature ${f2(EIG.l2)}`, '#15803d'],
        [`ratio ${EIG.cond.toFixed(0)}:  safe α < 2/${f2(EIG.l1)} = ${f2(EIG.maxLr)}`, '#b45309'],
      ]} p={[-4.9, -0.55, 0]} />
        </>
      )}
    </group>
  );
}
type HsMv = 'hand' | 'gd' | 'newton';
export function HessMovie() {
  return (
    <CycleMovie<HsMv> keys={['hand', 'gd', 'newton']} camera={CAMC} label="Step" dur={(k) => (k === 'hand' ? 7.4 : 5.4)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: one Newton step, written out' : 'The Hessian gives the bowl’s steep and flat axes; Newton uses it to go straight down')}
      name={(k) => (k === 'hand' ? 'by hand' : k === 'gd' ? 'gradient step' : 'Newton step')} render={(k) => <HessScene newton={k !== 'gd'} hand={k === 'hand'} />} />
  );
}

/* ============ 17. Taylor approximation ============ */
function TaylorScene({ a, order, hand = false }: { a: number; order: 1 | 2; hand?: boolean }) {
  const t = useSceneTime(), g = ease(seg(t, 0.5, 2.6)), f = taylor(a, order), tr = taylorTrust(a, order);
  const lo = lerp(a, tr[0], g), hi = lerp(a, tr[1], g);
  const stat = order === 2 ? TAY_NEWTON(a) : null, curv = d2BUMPY(a);
  const half = 3.6;
  const xs = Array.from({ length: 61 }, (_, i) => clampV(a - half + (i / 60) * 2 * half, BB.xr[0], BB.xr[1]));
  const pts = xs.map((x) => at(BB, x, f(x), 0.07) as Vec3).filter((_, i) => f(xs[i]) > BB.yr[0] - 0.2 && f(xs[i]) < BB.yr[1] + 0.2);
  return (
    <group>
      {bumpyFrame('replace the curve by a simple one near a point')}
      <Rect x0={at(BB, lo, 0)[0]} y0={BB.y0} x1={at(BB, hi, 0)[0]} y1={BB.y0 + BB.h} c={GRN} o={0.14} z={0.0} />
      <Curve b={BB} f={BUMPY} color={BLUE} width={3} />
      {pts.length > 1 && <Line points={pts} color={order === 1 ? ORG : RED} lineWidth={2.8} />}
      <Ball p={at(BB, a, BUMPY(a), 0.12) as Vec3} c={INK} r={0.1} />
      {stat !== null && stat > BB.xr[0] && stat < BB.xr[1] && <Ball p={at(BB, stat, f(stat), 0.12) as Vec3} c={curv > 0 ? GRN : RED} r={0.1} />}
      {hand ? (() => {
        const dx = 0.5, x = a + dx, fa = BUMPY(a), d1 = dBUMPY(a), lin = fa + d1 * dx, par = lin + 0.5 * curv * dx * dx;
        return (
          <group>
            <Ball p={at(BB, x, BUMPY(x), 0.12) as Vec3} c={GRN} r={0.09} />
            <Label position={[at(BB, x, BUMPY(x))[0] + 0.1, at(BB, x, BUMPY(x))[1] - 0.3, 0.1]} size={0.11} color="#15803d">{`x = ${f2(x)}`}</Label>
            <StepCard position={[-3.9, 0.1, 0]} tone="violet" title={`predict f at x = a + ${dx}, by hand`} times={[0.3, 1.0, 1.7, 2.4, 3.1, 3.8, 4.5]} rows={[
              `anchor a = ${a}:  f(a) = ${f2(fa)}`,
              `slope f′(a) = ${f2(d1)}`,
              `curvature f″(a) = ${f2(curv)}`,
              `line: f(a) + f′·dx = ${f2(fa)} ${d1 < 0 ? '−' : '+'} ${f2(Math.abs(d1))}·${dx} = ${f2(lin)}`,
              `parabola: add ½·f″·dx² = ${f2(0.5 * curv * dx * dx)}: ${f2(lin)} → ${f2(par)}`,
              `true f(${f2(x)}) = ${f2(BUMPY(x))}`,
              `errors: line ${f2(Math.abs(lin - BUMPY(x)))}, parabola ${f2(Math.abs(par - BUMPY(x)))}`,
            ]} />
          </group>
        );
      })() : (
        <>
        <Readout lines={[
        [`anchor a = ${a}:  f = ${f2(BUMPY(a))}`, INK], [`slope f′ = ${f2(dBUMPY(a))}`, VIO], [`curvature f″ = ${f2(curv)}`, VIO],
        [order === 1 ? 'orange: straight line (slope only)' : 'red: parabola (slope + curvature)', order === 1 ? '#b45309' : RED],
        [`close fit (error < 0.15) on`, SLATE], [`w from ${f2(tr[0])} to ${f2(tr[1])}`, '#15803d'],
        [stat !== null ? (curv > 0 ? `bottom at ${f2(stat)}: Newton’s jump` : `hilltop of the fit: ${f2(stat)}`) : 'a line has no bottom', stat !== null ? (curv > 0 ? '#15803d' : RED) : SLATE],
      ]} p={[-4.9, 1.75, 0]} />
        </>
      )}
    </group>
  );
}
export function TaylorMovie() {
  const [a, setA] = useState(TAY_A[1]);
  const [o, setO] = useState<1 | 2>(1);
  const { hand, onEnd, pills } = useHandLead();
  if (hand) {
    return <Movie3D key="hand" duration={7.0} once camera={CAMC} onEnd={onEnd} caption={() => '1 · Worked example: line and parabola vs the true value'} controls={pills}><TaylorScene a={TAY_A[1]} order={2} hand /></Movie3D>;
  }
  return <Movie3D key={`${a}${o}`} duration={3.4} once camera={CAMC} caption={() => 'Taylor: near a point, a line (slope) and a parabola (slope + curvature) copy the loss'}
    controls={<>{pills}<Pills label="Order" opts={[1, 2] as const} value={o} set={setO} name={(v) => (v === 1 ? 'line (order 1)' : 'parabola (order 2)')} /><Pills label="Anchor" opts={TAY_A} value={a} set={setA} name={(v) => `a = ${v}`} /></>}><TaylorScene a={a} order={o} /></Movie3D>;
}

/* ============ 18. momentum and Adam ============ */
function OptScene({ o, hand = false }: { o: Opt; hand?: boolean }) {
  const t = useSceneTime(), run = OPTS[o], K = run.length - 1, k = hand ? Math.min(2, Math.floor(seg(t, 2.4, 7.0) * 2.999)) : Math.min(K, Math.floor(seg(t, 0.5, 9.0) * (K + 0.999))), cur = run[k];
  const cols: Record<Opt, string> = { gd: '#94a3b8', momentum: '#0d9488', adam: VIO };
  const need = reached(o);
  const cfg = o === 'gd' ? `α = ${OPT_CFG.gd.lr}` : o === 'momentum' ? `α = ${OPT_CFG.momentum.lr}, β = ${OPT_CFG.momentum.beta}` : `α = ${OPT_CFG.adam.lr}, β₁ = 0.9, β₂ = 0.999`;
  return (
    <group>
      <W2Frame title="same valley, three ways down" />
      <ContourHeat b={W2} f={mse} max={34} />
      <Contours b={W2} f={mse} levels={LEVELS} color="#64748b" width={1.1} />
      <Star />
      {(['gd', 'momentum', 'adam'] as Opt[]).filter((x) => x !== o).map((x) => <Line key={x} points={trimPath(OPTS[x], K)} color={cols[x] === '#94a3b8' ? '#64748b' : cols[x]} lineWidth={1.6} transparent opacity={0.55} />)}
      <Line points={trimPath(run, k)} color={cols[o] === '#94a3b8' ? '#475569' : cols[o]} lineWidth={2.8} />
      {inW2(cur.w, cur.b) && <Ball p={p2(cur.w, cur.b, 0.1)} />}
      {hand ? (() => {
        const { lr, beta } = OPT_CFG.momentum, g0 = gradWB(...START2), v1: [number, number] = [g0[0], g0[1]], p1: [number, number] = [START2[0] - lr * v1[0], START2[1] - lr * v1[1]];
        const g1 = gradWB(...p1), v2: [number, number] = [beta * v1[0] + g1[0], beta * v1[1] + g1[1]], p2_: [number, number] = [p1[0] - lr * v2[0], p1[1] - lr * v2[1]];
        return (
          <StepCard position={[-3.9, 0.0, 0]} tone="teal" title="momentum, two steps by hand" times={[0.3, 1.0, 2.0, 3.0, 4.2, 5.4, 6.6]} rows={[
            `α = ${lr}, β = ${beta}, start (0, 0), speed v = 0`,
            `gradient = (${f2(g0[0])}, ${f2(g0[1])})`,
            `v = ${beta}·0 + gradient = (${f2(v1[0])}, ${f2(v1[1])})`,
            `step 1 → (${f2(p1[0])}, ${f2(p1[1])})  (minus ${lr}·v)`,
            `gradient there = (${f2(g1[0])}, ${f2(g1[1])})`,
            `v = ${beta}·(${f2(v1[0])}, ${f2(v1[1])}) + that = (${f2(v2[0])}, ${f2(v2[1])})`,
            `step 2 → (${f2(p2_[0])}, ${f2(p2_[1])}): past speed adds up`,
          ]} />
        );
      })() : (
        <>
        <Readout lines={[
        [`${OPT_NAME[o]}  (${cfg})`, INK], [`step ${k}`, SLATE], [`loss = ${f2(cur.l)}`, RED], [`best possible = ${f2(L_STAR)}`, GRN], ['', INK],
        [`within 0.01 of best after ${need} steps`, need > 0 ? INK : RED],
        [o === 'gd' ? 'only the current slope' : o === 'momentum' ? 'keeps a running average of slopes:' : 'running average of slopes, and', SLATE],
        [o === 'gd' ? 'zig-zags down the valley' : o === 'momentum' ? 'the zig-zag cancels, speed builds' : 'a step size for each weight', SLATE],
        [`ghost lines: the other two`, SLATE],
      ]} p={[-4.9, 1.75, 0]} />
        </>
      )}
    </group>
  );
}
type OptMv = 'hand' | Opt;
export function OptMovie() {
  return (
    <CycleMovie<OptMv> keys={['hand', 'gd', 'momentum', 'adam']} camera={CAMC} label="Optimizer" dur={(k) => (k === 'hand' ? 9.0 : 10.2)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: two momentum steps, written out' : 'Same loss, same start: momentum and Adam reach the bottom in far fewer steps')}
      name={(k) => (k === 'hand' ? 'by hand' : OPT_NAME[k])} render={(k) => (k === 'hand' ? <OptScene o="momentum" hand /> : <OptScene o={k} />)} />
  );
}

/* ============ 19. Lagrange multipliers ============ */
function LagScene({ c }: { c: Constraint }) {
  const t = useSceneTime(), u = ease(seg(t, 0.6, 4.6)), ar = ease(seg(t, 5.0, 6.2)), C = CONS[c], S = CONS_SOL[c];
  const lv = lerp(18, S.loss, u);
  const runs: Vec3[][] = [[]];
  for (let i = 0; i < 300; i++) {
    const q = C.pts(C.tr[0] + ((C.tr[1] - C.tr[0]) * i) / 299);
    if (inW2(q[0], q[1])) runs[runs.length - 1].push(p2(q[0], q[1], 0.05)); else if (runs[runs.length - 1].length) runs.push([]);
  }
  const P = p2(S.w, S.b, 0.11);
  const dir = (v: [number, number], s: number): Vec3 => { const n = Math.hypot(v[0], v[1]); return [P[0] + (v[0] / n) * s * ar, P[1] + (v[1] / n) * s * ar, 0.11]; };
  return (
    <group>
      <W2Frame title="best loss while staying on the black curve" />
      <ContourHeat b={W2} f={mse} max={34} />
      <Contours b={W2} f={mse} levels={[0.3, 1, 4, 11]} color="#cbd5e1" width={1} />
      <Contours b={W2} f={mse} levels={[lv]} color={VIO} width={2.8} z={0.045} />
      {runs.filter((r) => r.length > 1).map((r, i) => <Line key={i} points={r} color={INK} lineWidth={3} />)}
      <Star />
      {ar > 0 && <group>
        <Ball p={P} c={ORG} r={0.1} />
        <Arrow from={P} to={dir([S.grad[0], S.grad[1]], 0.7)} color={RED} width={2.6} head={0.11} />
        <Arrow from={P} to={dir([S.gradG[0], S.gradG[1]], 0.7)} color={GRN} width={2.6} head={0.11} />
      </group>}
      <Readout lines={[
        [C.name, INK], ['violet: lowest-loss line we can afford', VIO], ['it shrinks until it just touches', VIO], [`loss = ${f2(lv)}`, RED],
        [ar > 0 ? `touch point (${f2(S.w)}, ${f2(S.b)})` : '', INK],
        [ar > 0 ? 'red: ∇L (loss rises this way)' : '', RED], [ar > 0 ? 'green: ∇g (the curve’s normal)' : '', '#15803d'],
        [ar > 0 ? 'same line, opposite ways (λ < 0)' : '', INK], [ar > 0 ? `∇L = λ·∇g,  λ = ${f2(S.lambda)}` : '', VIO],
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
export function LagMovie() {
  return <CycleMovie<Constraint> keys={['circle', 'line']} camera={CAMC} label="Constraint" dur={() => 7.2}
    cap={() => 'Constrained optimum: a contour of the loss just touches the constraint'} name={(v) => (v === 'circle' ? 'budget  w² + b² = 1' : 'tied  w + b = 1')} render={(c) => <LagScene c={c} />} />;
}

/* ============ 20. gradient check ============ */
const KB: Box = { x0: 0.0, y0: -1.75, w: 4.8, h: 3.6, xr: [-7.2, -0.8], yr: [-6.4, 0.6] };
type Mode = 'fwd' | 'cen' | 'both';
/** worked by hand: the nudge test on the two-weight model at the start (0, 0), with a wide h so the secant is visible */
const KH: Box = { x0: -0.6, y0: -1.75, w: 5.1, h: 3.7, xr: [-0.5, 1.5], yr: [0, 30] };
function CheckHandScene() {
  const t = useSceneTime(), h = 0.1, f = (w: number) => mse(w, 0), [w0, b0] = START2, bp = gradWB(w0, b0)[0];
  const lo = f(w0 - h), hi = f(w0 + h), num = (hi - lo) / (2 * h), sec = (x: number) => lo + ((hi - lo) / (2 * h)) * (x - (w0 - h));
  const g = ease(seg(t, 1.2, 2.4)), k = ease(seg(t, 3.6, 4.8));
  return (
    <group>
      <FrameClear b={KH} title="loss as w changes (b = 0)" xl="weight w">
        {[-0.5, 0, 0.5, 1, 1.5].map((v) => <Label key={v} position={[at(KH, v, 0)[0], KH.y0 - 0.2, 0.02]} size={0.1} color={SLATE}>{String(v)}</Label>)}
      </FrameClear>
      <Curve b={KH} f={f} color={BLUE} width={3} />
      {g > 0 && <Ball p={at(KH, w0 - h, lo, 0.1) as Vec3} c={ORG} r={0.09} />}
      {g > 0 && <Ball p={at(KH, w0 + h, hi, 0.1) as Vec3} c={ORG} r={0.09} />}
      {k > 0 && <Line points={[at(KH, w0 - 0.35 * k, sec(w0 - 0.35 * k), 0.08) as Vec3, at(KH, w0 + 0.35 * k, sec(w0 + 0.35 * k), 0.08) as Vec3]} color={GRN} lineWidth={2.8} />}
      <StepCard position={[-3.9, 0.1, 0]} tone="teal" title="nudge test, by hand" times={[0.3, 1.2, 1.8, 3.0, 4.2, 5.4]} rows={[
        `weights (${w0}, ${b0}), nudge h = ${h} (drawn wide)`,
        `L(w + h) = L(${h}) = ${f2(hi)}`,
        `L(w − h) = L(−${h}) = ${f2(lo)}`,
        `slope ≈ (${f2(hi)} − ${f2(lo)}) / (2·${h}) = ${f2(num)}`,
        `backprop says ∂L/∂w = ${f2(bp)}`,
        Math.abs(num - bp) < 1e-6 ? 'they agree: the hand-written gradient is right' : `gap ${Math.abs(num - bp).toExponential(1)}`,
      ]} />
    </group>
  );
}
function CheckScene({ m }: { m: Mode }) {
  const t = useSceneTime(), k = Math.min(CHECK.length - 1, Math.floor(seg(t, 0.5, 6.0) * (CHECK.length + 0.999)));
  const lg = (v: number) => Math.log10(Math.max(1e-9, v));
  const shown = CHECK.slice(0, k + 1);
  const series = (key: 'errF' | 'errC', col: string) => (
    <group>
      <Line points={shown.map((c) => at(KB, lg(c.h), lg(c[key]), 0.06) as Vec3)} color={col} lineWidth={2.4} />
      {shown.map((c, i) => <Ball key={i} p={at(KB, lg(c.h), lg(c[key]), 0.08) as Vec3} c={col} r={0.06} />)}
    </group>
  );
  const last = shown[shown.length - 1];
  return (
    <group>
      <FrameClear b={KB} title="error of the nudge-test slope (log scales)" xl="step h (10^x)">
        {[-7, -5, -3, -1].map((e) => <Label key={e} position={[at(KB, e, KB.yr[0])[0], KB.y0 - 0.2, 0.02]} size={0.1} color={SLATE}>{`1e${e}`}</Label>)}
        {[-6, -4, -2, 0].map((e) => <Label key={e} position={[KB.x0 - 0.1, at(KB, KB.xr[0], e)[1], 0.02]} size={0.1} color={SLATE} anchorX="right">{`1e${e}`}</Label>)}
      </FrameClear>
      <Line points={[at(KB, KB.xr[0], -5, 0.03) as Vec3, at(KB, KB.xr[1], -5, 0.03) as Vec3]} color={GRN} lineWidth={1.4} dashed dashSize={0.06} gapSize={0.05} />
      <Label position={[at(KB, -6.0, -4.6)[0], at(KB, -6.0, -4.6)[1], 0.1]} size={0.1} color="#15803d">good enough: 1e-5</Label>
      {m !== 'cen' && series('errF', ORG)}{m !== 'fwd' && series('errC', BLUE)}
      <Readout lines={[
        ['tiny network, 32-bit numbers', INK], [`h = ${last.h.toExponential(0)}`, SLATE],
        [m !== 'cen' ? `forward error ${last.errF.toExponential(1)}` : '', '#b45309'], [m !== 'fwd' ? `central error ${last.errC.toExponential(1)}` : '', BLUE],
        ['big h: the line is not the tangent', SLATE], ['tiny h: rounding eats the digits', SLATE],
        [k >= CHECK.length - 1 ? `best central: h = ${CHECK_BEST.cen.h.toExponential(0)}, error ${CHECK_BEST.cen.errC.toExponential(1)}` : '', '#1d4ed8'],
        [k >= CHECK.length - 1 ? `best forward: error ${CHECK_BEST.fwd.errF.toExponential(1)}` : '', '#b45309'],
        ['', INK], ['our 2-weight model, h = 1e-3:', INK],
        ...CHECK_ROWS.map((r): [string, string] => [`${r.name}: backprop ${f2(r.a)} · numeric ${r.n.toFixed(4)}`, GRN]),
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
type ChkMv = 'hand' | Mode;
export function CheckMovie() {
  return (
    <CycleMovie<ChkMv> keys={['hand', 'fwd', 'cen', 'both']} camera={CAMC} label="Method" dur={(k) => (k === 'hand' ? 8.0 : 7.2)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: a nudge test against backprop' : 'Gradient check: compare backprop with a nudge test, there is a sweet spot for h')}
      name={(k) => (k === 'hand' ? 'by hand' : k === 'fwd' ? 'forward difference' : k === 'cen' ? 'central difference' : 'both')} render={(k) => (k === 'hand' ? <CheckHandScene /> : <CheckScene m={k} />)} />
  );
}
void [TEAL, curvLoss, dL1, LR2_NAME, LR1_NAME];
