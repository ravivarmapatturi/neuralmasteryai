/**
 * Movies that belong to the SGD lesson only (the main story and its first movies live in SgdStory.tsx).
 * Every number comes from sgdExtraData.ts / sgdStoryData.ts (seeded, exact).
 *  OrderMovie (sorted vs shuffled visiting order), GradNoiseMovie (mini-batch gradients scatter around the true gradient),
 *  MomentumMovie (memory weights and loss curves for several beta), ScaleMovie (downhill arrows on a round vs a long thin bowl),
 *  AvgMovie (plain iterate vs running average, ASGD).
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, FrameClear as Frame, Bar3, Pills, type Box } from './ml1Plot';
import { Contours } from './SgdStory';
import { MIN } from './sgdStoryData';
import {
  AVG, GN_DRAWS, GN_LIM, GN_POINT, GN_TRUE, GRAD_NOISE, MOMB_EPOCHS, MOMB_LG, MOM_BETA, ORDER, ORD_FROM, ORD_PRICE, ORD_TO, ORD_W, SCALE_FIELD,
} from './sgdExtraData';

const INK = '#0f172a', GRN = '#16a34a', SLATE = '#64748b', RED = '#dc2626', VIO = '#7c3aed', BLU = '#2563eb';
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const Rect = ({ x0, y0, x1, y1, c, o = 1, z = 0.02 }: { x0: number; y0: number; x1: number; y1: number; c: string; o?: number; z?: number }) => (
  <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, z]}><planeGeometry args={[Math.max(0.001, Math.abs(x1 - x0)), Math.max(0.001, Math.abs(y1 - y0))]} /><meshBasicMaterial color={c} transparent opacity={o} toneMapped={false} /></mesh>
);
const Dot = ({ p, c = BLU, r = 0.06 }: { p: Vec3; c?: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 10, 8]} /><meshStandardMaterial color={c} /></mesh>;
const Txt = ({ p, s, c = INK, size = 0.115, anchor = 'left' }: { p: Vec3; s: string; c?: string; size?: number; anchor?: 'left' | 'center' | 'right' }) => <Label position={p} size={size} color={c} anchorX={anchor}>{s}</Label>;
const lg = (v: number) => Math.log10(Math.max(1e-3, v));
const dashed = (a: Vec3, b: Vec3, c = GRN) => <Line points={[a, b]} color={c} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />;

/* ================= 1. visiting order: sorted vs shuffled ================= */
const OP: Box = { x0: -4.8, y0: 0.55, w: 9.6, h: 1.3, xr: [0, 64], yr: [ORD_PRICE[0] - 4, ORD_PRICE[1] + 4] };
const OW: Box = { x0: -4.8, y0: -1.75, w: 9.6, h: 1.85, xr: [0, 64], yr: [ORD_W[0] - 0.5, ORD_W[1] + 0.5] };
function OrderScene({ k }: { k: number }) {
  const t = useSceneTime(), o = ORDER[k], g = ease(seg(t, 0.3, 3.8)), n = Math.round(g * 64);
  const bw = OP.w / 64;
  const pts = o.w.slice(0, n + 1).map((w, i) => at(OW, i, w, 0.05));
  return (
    <group>
      <Frame b={OP} title="price of the house each update is built from (passes 12 to 15, 16 updates each)" />
      {o.price.slice(0, n).map((p, i) => <Rect key={i} x0={OP.x0 + i * bw + bw * 0.12} y0={OP.y0} x1={OP.x0 + (i + 1) * bw - bw * 0.12} y1={at(OP, 0, p)[1]} c={o.color} o={0.85} />)}
      <Frame b={OW} title="the weight w after every update" />
      {dashed(at(OW, 0, MIN.w, 0.03), at(OW, 64, MIN.w, 0.03))}
      <Txt p={[OW.x0 + OW.w + 0.05, at(OW, 0, MIN.w)[1], 0]} s="best w" c={GRN} size={0.1} />
      {[16, 32, 48].map((v) => <Line key={v} points={[[at(OP, v, 0)[0], OW.y0, 0.01], [at(OP, v, 0)[0], OP.y0 + OP.h, 0.01]]} color="#cbd5e1" lineWidth={1} dashed dashSize={0.06} gapSize={0.06} />)}
      {[0, 1, 2, 3].map((e) => <Txt key={e} p={[at(OW, e * 16 + 8, 0)[0], OW.y0 - 0.3, 0]} s={`pass ${ORD_FROM + 1 + e}`} c={SLATE} size={0.1} anchor="center" />)}
      {pts.length > 1 && <Line points={pts} color={o.color} lineWidth={2.4} />}
      <Txt p={[-4.8, -2.4, 0]} s={`${o.name}: inside one pass w moves ${f2(o.meanRange)} on average (up to the best w ≈ ${f1(MIN.w)})`} />
      <Txt p={[-4.8, -2.7, 0]} s={o.order === 'sorted' ? `cheap houses first pull w by ${f2(o.first8)} over the first 8 updates, dear ones push it by ${f2(o.last8)} over the last 8` : `first 8 updates move w by ${f2(o.first8)}, last 8 by ${f2(o.last8)}: no fixed direction by position`} c={o.color} />
      <Txt p={[-4.8, -3.0, 0]} s={`training error after ${ORD_TO + 0} passes: ${f1(o.loss)}`} c={SLATE} size={0.1} />
    </group>
  );
}
export function OrderMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={4.8} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1], 0), setK)} camera={[0, 0, 10.6]} caption={() => (k === 0 ? 'Sorted: every pass drags w down, then back up' : 'Shuffled: no house position is always the same direction')}
      controls={<Pills label="Order" opts={[0, 1] as number[]} value={k} set={setK} name={(i) => ORDER[i].name} />}>
      <OrderScene k={k} />
    </Movie3D>
  );
}

/* ================= 2. mini-batch gradients scatter around the true gradient ================= */
const GP: Box = { x0: -4.8, y0: -1.5, w: 4.6, h: 3.2, xr: [GN_TRUE.gw - GN_LIM, GN_TRUE.gw + GN_LIM], yr: [GN_TRUE.gb - GN_LIM, GN_TRUE.gb + GN_LIM] };
function GradNoiseScene({ k }: { k: number }) {
  const t = useSceneTime(), g = seg(t, 0.3, 2.4), r = GRAD_NOISE[k];
  const shown = Math.round(g * r.tips.length), maxRms = GRAD_NOISE[0].rms;
  const O = at(GP, 0, 0, 0.04);
  const tip = (q: { gw: number; gb: number }, z = 0.05) => at(GP, q.gw, q.gb, z);
  const tick = [-100, 0, 100];
  return (
    <group>
      <Frame b={GP} title={`gradients of ${GN_DRAWS} random batches of ${r.bs}`} xl="g_w (g_b is vertical)">
        {tick.map((v) => <Txt key={`x${v}`} p={[at(GP, v, GP.yr[0])[0], GP.y0 - 0.28, 0]} s={String(v)} c={SLATE} size={0.1} anchor="center" />)}
        {tick.map((v) => <Txt key={`y${v}`} p={[GP.x0 - 0.1, at(GP, GP.xr[0], v)[1], 0]} s={String(v)} c={SLATE} size={0.1} anchor="right" />)}
      </Frame>
      <Line points={[at(GP, GP.xr[0], 0, 0.02), at(GP, GP.xr[1], 0, 0.02)]} color="#e2e8f0" lineWidth={1} />
      <Line points={[at(GP, 0, GP.yr[0], 0.02), at(GP, 0, GP.yr[1], 0.02)]} color="#e2e8f0" lineWidth={1} />
      {r.tips.slice(0, shown).map((q, i) => <Dot key={i} p={tip(q)} c="#f59e0b" r={0.045} />)}
      {r.tips.slice(0, Math.min(shown, 7)).map((q, i) => <Arrow key={i} from={O} to={tip(q, 0.06)} color="#fb923c" width={1.2} head={0.07} />)}
      <Arrow from={O} to={tip(GN_TRUE, 0.08)} color={GRN} width={3} head={0.12} />
      <Dot p={tip({ gw: r.mgw, gb: r.mgb }, 0.1)} c={VIO} r={0.09} />
      <group position={[0.6, 0, 0]}>
        <Txt p={[0, 2.0, 0]} s="average distance of a batch gradient from the true one" size={0.115} />
        {GRAD_NOISE.map((q, i) => (
          <Bar3 key={q.bs} x={0.6 + i * 0.95} y0={-1.5} h={(q.rms / maxRms) * 2.4 * ease(seg(t, 0.3 + i * 0.1, 1.3 + i * 0.1))} w={0.62} color={i === k ? '#ea580c' : '#cbd5e1'} top={q.rms < 0.01 ? '0' : q.rms.toFixed(0)} bottom={`${q.bs}`} />
        ))}
        <Txt p={[2.45, -2.15, 0]} s="batch size" c={SLATE} size={0.1} anchor="center" />
      </group>
      <Txt p={[-4.8, -2.5, 0]} s="green arrow: gradient of all 16 houses · orange: single batches · purple dot: their average" c={SLATE} size={0.1} />
      <Txt p={[-4.8, -2.8, 0]} s={`at one fixed point: w = ${f1(GN_POINT.w)}, b = ${f1(GN_POINT.b)}; true gradient (${f1(GN_TRUE.gw)}, ${f1(GN_TRUE.gb)})`} />
      <Txt p={[-4.8, -3.1, 0]} s={`batch ${r.bs}: average of the ${GN_DRAWS} batch gradients (${f1(r.mgw)}, ${f1(r.mgb)}) is the true one, but a single batch is ${r.rms < 0.01 ? 'exactly it' : `${f1(r.rms)} away on average`}`} c="#b45309" />
    </group>
  );
}
export function GradNoiseMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={3.4} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1, 2, 3, 4], 0), setK)} camera={[0, 0, 10.6]} caption={() => `Batch of ${GRAD_NOISE[k].bs}: ${GRAD_NOISE[k].bs === 16 ? 'every draw is the same exact gradient' : 'an unbiased but noisy guess of the true gradient'}`}
      controls={<Pills label="Batch size" opts={[0, 1, 2, 3, 4] as number[]} value={k} set={setK} name={(i) => `batch ${GRAD_NOISE[i].bs}`} />}>
      <GradNoiseScene k={k} />
    </Movie3D>
  );
}

/* ================= 3. momentum: loss curves and the memory weights beta^k ================= */
const MB: Box = { x0: -4.8, y0: -1.4, w: 5.0, h: 3.0, xr: [0, MOMB_EPOCHS], yr: MOMB_LG };
const MM: Box = { x0: 1.5, y0: -1.4, w: 3.6, h: 3.0, xr: [0, 12], yr: [0, 1] };
function MomScene({ k }: { k: number }) {
  const t = useSceneTime(), m = MOM_BETA[k], g = seg(t, 0.3, 3.2), n = Math.max(2, Math.round(g * (MOMB_EPOCHS + 1)));
  const bw = MM.w / 12;
  return (
    <group>
      <Frame b={MB} title="error per pass (log scale)">
        {[0, 5, 10, 15, 20].map((v) => <Txt key={v} p={[at(MB, v, MB.yr[0])[0], MB.y0 - 0.28, 0]} s={String(v)} c={SLATE} size={0.1} anchor="center" />)}
        {[1, 2, 3, 4].map((v) => <Txt key={v} p={[MB.x0 - 0.1, at(MB, 0, v)[1], 0]} s={`10^${v}`} c={SLATE} size={0.1} anchor="right" />)}
      </Frame>
      {dashed(at(MB, 0, lg(MIN.loss), 0.03), at(MB, MOMB_EPOCHS, lg(MIN.loss), 0.03))}
      {MOM_BETA.map((q, i) => i !== k && <Line key={i} points={q.curve.map((v, j) => at(MB, j, v, 0.03))} color="#cbd5e1" lineWidth={1.3} />)}
      <Line points={m.curve.slice(0, n).map((v, j) => at(MB, j, v, 0.05))} color={m.color} lineWidth={2.6} />
      <Frame b={MM} title="weight of the gradient from j updates ago" />
      {m.memory.map((v, j) => <Rect key={j} x0={MM.x0 + j * bw + bw * 0.12} y0={MM.y0} x1={MM.x0 + (j + 1) * bw - bw * 0.12} y1={MM.y0 + v * MM.h * ease(seg(t, 0.3 + j * 0.05, 1.2 + j * 0.05))} c={m.color} o={0.9} />)}
      {[0, 2, 4, 6, 8, 10].map((j) => <Txt key={j} p={[MM.x0 + (j + 0.5) * bw, MM.y0 - 0.2, 0]} s={String(j)} c={SLATE} size={0.1} anchor="center" />)}
      {[0, 0.5, 1].map((v) => <Txt key={v} p={[MM.x0 - 0.08, at(MM, 0, v)[1], 0]} s={String(v)} c={SLATE} size={0.1} anchor="right" />)}
      <Txt p={[-4.8, -2.2, 0]} s={`β = ${m.beta}: each gradient keeps pushing for about ${m.window.toFixed(0)} update${m.window > 1.5 ? 's' : ''} (weights β^j add to ${m.beta === 0 ? 1 : (1 / (1 - m.beta)).toFixed(0)})`} c={m.color} />
      <Txt p={[-4.8, -2.5, 0]} s={`error after 5 passes ${m.loss5.toFixed(0)}, 10 passes ${m.loss10.toFixed(0)}, 20 passes ${m.loss20.toFixed(0)} (best ${MIN.loss.toFixed(0)}, green dashes)`} />
      <Txt p={[-4.8, -2.8, 0]} s={m.first === null ? 'never within 20% of the best error in 20 passes' : `first within 20% of the best at pass ${m.first}; worst error after that: ${Math.max(...m.run.epochLoss.slice(m.first + 1), 0).toFixed(0)}`} c={SLATE} size={0.1} />
    </group>
  );
}
export function MomentumMovie() {
  const [k, setK] = useState(2);
  const caps = ['No memory: only the newest gradient counts', 'Short memory: the last two gradients', 'A memory of about five steps: speed builds up', 'A very long memory: it overshoots and swings'];
  return (
    <Movie3D key={k} duration={3.8} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1, 2, 3], 2), setK)} camera={[0, 0, 10.6]} caption={() => caps[k]}
      controls={<Pills label="Momentum β" opts={[0, 1, 2, 3] as number[]} value={k} set={setK} name={(i) => `β = ${MOM_BETA[i].beta}`} />}>
      <MomScene k={k} />
    </Movie3D>
  );
}

/* ================= 4. feature scaling: which way is downhill on a round vs a long thin bowl ================= */
function ScaleScene({ k }: { k: number }) {
  const t = useSceneTime(), s = SCALE_FIELD[k], g = ease(seg(t, 0.3, 1.6)), p = seg(t, 1.8, 4.0);
  const b: Box = { x0: -4.9, y0: -1.9, w: 5.0, h: 3.7, xr: s.win.xr, yr: s.win.yr };
  const xt = k === 0 ? [0, 10, 20] : [0, 0.4, 0.8], fx = k === 0 ? String : (v: number) => v.toFixed(1);
  const cl = (q: Vec3): Vec3 => [Math.min(b.x0 + b.w, Math.max(b.x0, q[0])), Math.min(b.y0 + b.h, Math.max(b.y0, q[1])), q[2]];
  const nPath = Math.max(2, Math.round(p * s.path.length));
  return (
    <group>
      <Frame b={b} title="downhill direction at 35 points of the loss bowl" xl={k === 0 ? 'w: price per standard deviation of size' : 'w: price per m² (raw size)'}>
        {xt.map((v) => <Txt key={v} p={[at(b, v, b.yr[0])[0], b.y0 - 0.28, 0]} s={fx(v)} c={SLATE} size={0.1} anchor="center" />)}
        {[0, 30, 60].map((v) => <Txt key={v} p={[b.x0 - 0.1, at(b, b.xr[0], v)[1], 0]} s={String(v)} c={SLATE} size={0.1} anchor="right" />)}
      </Frame>
      <Contours box={b} cont={s.cont} />
      {s.arrows.map((a, i) => {
        const from = at(b, a.p.w, a.p.b, 0.06) as Vec3, L = 0.36 * g;
        const col = a.cos > 0.9 ? GRN : a.cos > 0.7 ? '#f59e0b' : RED;
        return L > 0.02 ? <Arrow key={i} from={from} to={[from[0] + a.dx * L, from[1] + a.dy * L, 0.06]} color={col} width={2} head={0.09} /> : null;
      })}
      <mesh position={at(b, s.min.w, s.min.b, 0.08)}><octahedronGeometry args={[0.13]} /><meshStandardMaterial color={GRN} /></mesh>
      {p > 0 && <Line points={s.path.slice(0, nPath).map((q) => cl(at(b, q.w, q.b, 0.1) as Vec3))} color={VIO} lineWidth={2.2} />}
      <group position={[0.5, 0, 0]}>
        <Txt p={[0, 1.7, 0]} s={s.name} c={s.color} size={0.15} />
        <Txt p={[0, 1.3, 0]} s="arrow = a plain gradient-descent step" c={SLATE} size={0.11} />
        <Txt p={[0, 1.0, 0]} s="green: aims at the best · amber: a bit off · red: far off" c={SLATE} size={0.1} />
        <Txt p={[0, 0.5, 0]} s={`curvature ratio of the bowl: ${Math.round(s.kappa).toLocaleString('en-US')}`} />
        <Txt p={[0, 0.15, 0]} s={`alignment with the straight way: cos ${f2(s.meanCos)}`} />
        <Txt p={[0, -0.2, 0]} s={`${Math.round(s.badShare * 35)} of 35 arrows are more than 45° off`} c={s.badShare > 0 ? RED : GRN} />
        <Txt p={[0, -0.65, 0]} s={`passes to get within 1%: ${s.reach === null ? 'too many' : s.reach.toLocaleString('en-US')}`} c={VIO} />
        <Txt p={[0, -1.0, 0]} s={`error after 60 passes: ${f1(s.loss60)} (best ${f1(MIN.loss)})`} />
        <Txt p={[0, -1.35, 0]} s="purple line: the gradient-descent path" c={VIO} size={0.1} />
      </group>
    </group>
  );
}
export function ScaleMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={5} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1], 1), setK)} camera={[0, 0, 10.6]} caption={() => (k === 0 ? 'Round bowl: downhill points straight at the best' : 'Long thin valley: downhill points across it, not along it')}
      controls={<Pills label="Features" opts={[0, 1] as number[]} value={k} set={setK} name={(i) => SCALE_FIELD[i].name} />}>
      <ScaleScene k={k} />
    </Movie3D>
  );
}

/* ================= 5. averaging the iterates (ASGD) ================= */
const AB: Box = { x0: -4.9, y0: -1.4, w: 4.6, h: 3.0, xr: [0, AVG.updates], yr: [Math.floor(Math.min(...AVG.raw.map(lg), ...AVG.avg.map(lg))), Math.ceil(Math.max(...AVG.raw.map(lg)))] };
function AvgScene({ k }: { k: number }) {
  const t = useSceneTime(), g = seg(t, 0.3, 3.4);
  const half = Math.max(0.5, 1.3 * Math.max(...AVG.lastPts.map((q) => Math.hypot(q.w - MIN.w, q.b - MIN.b))));
  const ZB: Box = { x0: 0.3, y0: -1.4, w: 4.6, h: 3.0, xr: [MIN.w - half * 1.5, MIN.w + half * 1.5], yr: [MIN.b - half, MIN.b + half] };
  const stride = 3, nn = Math.floor(g * AVG.updates);
  const idx = Array.from({ length: Math.ceil(AVG.updates / stride) }, (_, i) => i * stride).filter((i) => i <= nn);
  const line = (ys: number[], c: string) => idx.length > 1 && <Line points={idx.map((i) => at(AB, i, lg(ys[i]), 0.05))} color={c} lineWidth={1.6} />;
  const rings = [0.33, 0.66, 1].map((q) => Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return at(ZB, MIN.w + Math.cos(a) * half * q * 1.5, MIN.b + Math.sin(a) * half * q, 0.02); }));
  const nl = AVG.lastPts.length, trail = AVG.avgPts.slice(-nl);
  const showRaw = k !== 1, showAvg = k !== 0, zoomShow = seg(t, 2.4, 4.2);
  const ticks = [];
  for (let v = AB.yr[0]; v <= AB.yr[1]; v++) ticks.push(v);
  return (
    <group>
      <Frame b={AB} title="distance from the best (w, b), log scale">
        {ticks.map((v) => <Txt key={v} p={[AB.x0 - 0.1, at(AB, 0, v)[1], 0]} s={`10^${v}`} c={SLATE} size={0.1} anchor="right" />)}
        {[0, 400, 800, 1200].map((v) => <Txt key={v} p={[at(AB, v, AB.yr[0])[0], AB.y0 - 0.28, 0]} s={String(v)} c={SLATE} size={0.1} anchor="center" />)}
      </Frame>
      {showRaw && line(AVG.raw, RED)}
      {showAvg && line(AVG.avg, BLU)}
      <Frame b={ZB} title="last 3 passes, zoomed on the best point" />
      {rings.map((r, i) => <Line key={i} points={r} color="#cbd5e1" lineWidth={1} />)}
      <mesh position={at(ZB, MIN.w, MIN.b, 0.05)}><octahedronGeometry args={[0.11]} /><meshStandardMaterial color={GRN} /></mesh>
      {showRaw && AVG.lastPts.map((q, i) => i / nl <= zoomShow && <Dot key={i} p={at(ZB, q.w, q.b, 0.07)} c={RED} r={0.06} />)}
      {showAvg && trail.map((q, i) => i / nl <= zoomShow && <Dot key={i} p={at(ZB, q.w, q.b, 0.08)} c={BLU} r={i === nl - 1 ? 0.12 : 0.05} />)}
      <Txt p={[-4.9, -2.2, 0]} s={`last update: the plain weights are ${f2(AVG.lastRaw)} from the best, the running average only ${f2(AVG.lastAvg)}`} />
      <Txt p={[-4.9, -2.5, 0]} s={`over the last 20 passes the average distance is ${f2(AVG.meanRaw)} (plain) against ${f2(AVG.meanAvg)} (average)`} c={BLU} />
      <Txt p={[-4.9, -2.8, 0]} s={`training error at the end: ${f2(AVG.lossRaw)} plain, ${f2(AVG.lossAvg)} averaged, best ${f2(MIN.loss)}; same constant step 0.1 throughout`} c={SLATE} size={0.1} />
    </group>
  );
}
export function AvgMovie() {
  const [k, setK] = useState(2);
  const caps = ['Plain SGD with a constant step: jumps around the best point forever', 'The running average of those jumps lands on the best point', 'Same run, two answers: the jumpy weights and their average'];
  return (
    <Movie3D key={k} duration={5.2} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1, 2], 2), setK)} camera={[0, 0, 10.6]} caption={() => caps[k]}
      controls={<Pills label="Show" opts={[0, 1, 2] as number[]} value={k} set={setK} name={(i) => ['plain weights', 'running average', 'both'][i]} />}>
      <AvgScene k={k} />
    </Movie3D>
  );
}
