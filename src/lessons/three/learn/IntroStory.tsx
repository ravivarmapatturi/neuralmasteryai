/**
 * Scenes for the two map lessons (lc-supervised-learning, lc-unsupervised-learning). Every number drawn here comes from
 * introStoryData.ts. Supervised: idea → table → two tasks → loss descent → split → under/over-fit → model family on the
 * same flats. Unsupervised: no labels → k-means → PCA → anomaly scores → association rules → judging without labels →
 * a few labels → four clustering methods on one map.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, FrameClear as Frame, Heat, Pills, type Box } from './ml1Plot';
import {
  AMEN, BYK, BEST_K, DEGS, DEMO, DESC, DESC_STEPS, ALL, ISO, KM, LIN1, MAP, MAP_RANGE, METHODS, MODEL, MODELS, PCA, PM, POLYS,
  PTS_TRAIN, PTS_VAL, RULES, SEMI, SMALL, SPLIT, SUP, TEST, TRAIN, VAL, XC, XZ, UM, US, ZS, toZ, type Clf, type P,
} from './introStoryData';

const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', SLATE = '#64748b', BLUE = '#2563eb', ORG = '#ea580c', GRN = '#16a34a', VIO = '#7c3aed';
const PAL = ['#2563eb', '#ea580c', '#16a34a', '#7c3aed', '#db2777', '#0891b2', '#ca8a04', '#475569'];
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const pc0 = (v: number) => `${Math.round(v * 100)}%`;
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);

const Dot = ({ p, color, r = 0.07, s = 1 }: { p: Vec3; color: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={color} /></mesh>
);
const Ring = ({ p, color = INK, r = 0.14, w = 0.02 }: { p: Vec3; color?: string; r?: number; w?: number }) => (
  <mesh position={[p[0], p[1], 0.08]}><torusGeometry args={[r, w, 8, 28]} /><meshBasicMaterial color={color} /></mesh>
);
const Readout = ({ lines, p = [-4.8, 1.5, 0], size = 0.125, gap = 0.3 }: { lines: [string, string][]; p?: Vec3; size?: number; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Slab = ({ p, w, h, color, z = -0.02 }: { p: Vec3; w: number; h: number; color: string; z?: number }) => (
  <mesh position={[p[0], p[1], z]}><planeGeometry args={[w, h]} /><meshStandardMaterial color={color} /></mesh>
);

/* ---------- the size × distance plot, in standardised units, with real tick values ---------- */
const BZ: Box = { x0: 0.5, y0: -1.75, w: 3.6, h: 3.6, xr: [-2.2, 2.2], yr: [-2.2, 2.2] };
const tickX = (v: number) => (v - ZS.ms) / ZS.ss, tickY = (v: number) => (v - ZS.md) / ZS.sdd;
function FlatPlot({ b = BZ, title }: { b?: Box; title?: string }) {
  return (
    <Frame b={b} title={title} xl="size (sq m)" yl="distance (km)">
      {[40, 70, 100].map((v) => <Label key={`x${v}`} position={[at(b, tickX(v), b.yr[0])[0], b.y0 - 0.1, 0]} size={0.085} color={SLATE}>{String(v)}</Label>)}
      {[2, 6, 10].map((v) => <Label key={`y${v}`} position={[b.x0 - 0.07, at(b, b.xr[0], tickY(v))[1], 0]} size={0.085} color={SLATE} anchorX="right">{String(v)}</Label>)}
    </Frame>
  );
}
const zp = (p: P, z = 0.06, b: Box = BZ): Vec3 => at(b, p[0], p[1], z) as Vec3;
const yesNo = (y: number) => (y ? ORG : BLUE);

/* ====================================================================== SUPERVISED ====================================================================== */

/* 1. the idea: examples teach f, then f answers a new flat */
function IdeaScene() {
  const t = useSceneTime(), ex = TRAIN.slice(0, 4);
  const knn = MODEL('knn'), z = toZ({ ...SUP[0], x: [DEMO.size, DEMO.dist, DEMO.age, 0, 0] });
  const pf = knn.prob(z[0], z[1]);
  const teach = ease(seg(t, 0.4, 3.0)), ask = ease(seg(t, 3.4, 4.4)), ans = ease(seg(t, 4.6, 5.6));
  return (
    <group>
      <Label position={[-3.3, 2.15, 0]} size={0.13} color={BLUE}>inputs x (features)</Label>
      <Label position={[3.3, 2.15, 0]} size={0.13} color={ORG}>answers y (labels)</Label>
      {ex.map((h, i) => {
        const a = ease(seg(t, 0.3 + i * 0.5, 1.0 + i * 0.5)), y = 1.4 - i * 0.62, pass = seg(teach, i / 4, (i + 1) / 4);
        return (
          <group key={h.id}>
            <Slab p={[-3.3, y, 0]} w={2.2} h={0.46} color="#dbeafe" />
            <Slab p={[3.3, y, 0]} w={2.4} h={0.46} color="#ffedd5" />
            <group scale={a}>
              <Label position={[-3.3, y, 0.05]} size={0.1} color={INK}>{`${h.x[0]} sq m · ${h.x[1]} km · ${h.x[2]} yr`}</Label>
              <Label position={[3.3, y, 0.05]} size={0.1} color={INK}>{`₹${h.price} L · ${h.fast ? 'sold fast' : 'slow'}`}</Label>
            </group>
            {a > 0.9 && <Line points={[[-2.1, y, 0], [mix([-2.1, y, 0], [-0.7, 0, 0], pass)[0], mix([-2.1, y, 0], [-0.7, 0, 0], pass)[1], 0]]} color={GREY} lineWidth={1.4} />}
          </group>
        );
      })}
      <mesh position={[0, 0, 0]}><boxGeometry args={[1.5, 1.5, 0.3]} /><meshStandardMaterial color={teach > 0.95 ? '#bbf7d0' : '#e2e8f0'} /></mesh>
      <Label position={[0, 0.15, 0.3]} size={0.3} color={INK}>f</Label>
      <Label position={[0, -0.25, 0.3]} size={0.1} color={SLATE}>{teach < 0.95 ? 'adjusting…' : 'learned'}</Label>
      <Line points={[[0.8, 0, 0], [2.0, 0, 0]]} color={GREY} lineWidth={1.4} />
      <Label position={[0, -1.05, 0]} size={0.12} color={SLATE}>the examples teach f, so that f(x) is close to y</Label>
      {ask > 0 && (
        <group scale={ask}>
          <Slab p={[-3.3, -1.7, 0]} w={2.5} h={0.5} color="#fef3c7" />
          <Label position={[-3.3, -1.7, 0.05]} size={0.105} color={INK}>{`new flat: ${DEMO.size} sq m · ${DEMO.dist} km · ${DEMO.age} yr`}</Label>
          <Line points={[[-2.05, -1.7, 0], [-0.6, -0.5, 0]]} color={AMB} lineWidth={2} />
        </group>
      )}
      {ans > 0 && (
        <group scale={ans}>
          <Line points={[[0.6, -0.5, 0], [2.0, -1.7, 0]]} color={AMB} lineWidth={2} />
          <Slab p={[3.4, -1.7, 0]} w={2.6} h={0.5} color="#fef3c7" />
          <Label position={[3.4, -1.7, 0.05]} size={0.105} color={INK}>{`guess: ₹${f1(DEMO.price)} L · ${pc0(pf)} chance of a fast sale`}</Label>
        </group>
      )}
    </group>
  );
}
export const IdeaMovie = () => <Movie3D duration={6.4} once camera={[0, 0, 10.6]} caption={() => 'Show solved examples, learn f, then answer a flat nobody has solved'}><IdeaScene /></Movie3D>;

/* 2. the features / labels table */
const COLS = [{ k: 'size', w: 0.95, c: BLUE }, { k: 'dist', w: 0.95, c: BLUE }, { k: 'age', w: 0.8, c: BLUE }, { k: 'price (₹ L)', w: 1.35, c: ORG }, { k: 'sold fast', w: 1.2, c: ORG }];
function TableScene() {
  const t = useSceneTime(), rows = TRAIN.slice(0, 9);
  const x0 = -3.6, xs: number[] = []; let acc = x0; COLS.forEach((c) => { xs.push(acc + c.w / 2); acc += c.w; });
  return (
    <group>
      {COLS.map((c, i) => (
        <group key={c.k}>
          <Slab p={[xs[i], 1.75, 0]} w={c.w - 0.04} h={0.36} color={c.c === BLUE ? '#bfdbfe' : '#fed7aa'} />
          <Label position={[xs[i], 1.75, 0.05]} size={0.11} color={INK}>{c.k}</Label>
        </group>
      ))}
      <Label position={[xs[1] - 0.2, 2.2, 0]} size={0.13} color={BLUE}>features: what we know</Label>
      <Label position={[(xs[3] + xs[4]) / 2, 2.6, 0]} size={0.13} color={ORG}>two labels: what we want to predict</Label>
      {rows.map((h, r) => {
        const a = ease(seg(t, 0.3 + r * 0.14, 0.7 + r * 0.14)), y = 1.3 - r * 0.38;
        const cells = [`${h.x[0]}`, `${h.x[1]}`, `${h.x[2]}`, `${h.price}`, h.fast ? 'yes' : 'no'];
        return (
          <group key={h.id} scale={[1, a, 1]}>
            {cells.map((c, i) => <Label key={i} position={[xs[i], y, 0.05]} size={0.115} color={i === 4 ? yesNo(h.fast) : INK}>{c}</Label>)}
          </group>
        );
      })}
      <Label position={[-0.5, -2.3, 0]} size={0.115} color={SLATE}>{`${rows.length} of ${TRAIN.length} training flats shown · ${SUP.length} flats in all`}</Label>
      <group position={[3.6, 0, 0]}>
        <Slab p={[0.2, 0.2, 0]} w={2.5} h={1.5} color="#f1f5f9" />
        <Label position={[0.2, 0.7, 0.05]} size={0.115} color={ORG}>price is a number</Label>
        <Label position={[0.2, 0.4, 0.05]} size={0.1} color={SLATE}>→ regression</Label>
        <Label position={[0.2, -0.1, 0.05]} size={0.115} color={ORG}>sold fast is a yes / no</Label>
        <Label position={[0.2, -0.4, 0.05]} size={0.1} color={SLATE}>→ classification</Label>
      </group>
    </group>
  );
}
export const TableMovie = () => <Movie3D duration={3.6} once camera={[0, 0, 10.6]} caption={() => 'Same flats, same features, two different labels to predict'}><TableScene /></Movie3D>;

/* 3. regression and classification side by side */
const RB: Box = { x0: -4.8, y0: -1.75, w: 3.6, h: 3.6, xr: [20, 150], yr: [10, 70] };
const CB: Box = { x0: 1.1, y0: -1.75, w: 3.6, h: 3.6, xr: [-2.2, 2.2], yr: [-2.2, 2.2] };
function TwoScene() {
  const t = useSceneTime(), line = ease(seg(t, 0.8, 2.2)), heat = ease(seg(t, 1.2, 2.4)), knn = MODEL('knn');
  return (
    <group>
      <Frame b={RB} title="regression: a line for the price" xl="size (sq m)" yl="price (₹ L)">
        {[40, 80, 120].map((v) => <Label key={v} position={[at(RB, v, RB.yr[0])[0], RB.y0 - 0.25, 0]} size={0.085} color={SLATE}>{String(v)}</Label>)}
        {[20, 40, 60].map((v) => <Label key={v} position={[RB.x0 - 0.07, at(RB, 20, v)[1], 0]} size={0.085} color={SLATE} anchorX="right">{String(v)}</Label>)}
      </Frame>
      {TRAIN.map((h) => <Dot key={h.id} p={at(RB, h.x[0], h.price, 0.06) as Vec3} color={GREY} r={0.055} />)}
      {VAL.map((h) => <Ring key={h.id} p={at(RB, h.x[0], h.price) as Vec3} color={BLUE} r={0.08} w={0.015} />)}
      <Line points={[at(RB, 25, LIN1.f(25), 0.05) as Vec3, at(RB, lerp(25, 145, line), LIN1.f(lerp(25, 145, line)), 0.05) as Vec3]} color={VIO} lineWidth={3} />
      <Label position={[-4.8, -2.55, 0]} size={0.12} color={INK} anchorX="left">{`price ≈ ${f1(LIN1.b)} + ${f2(LIN1.w)} × size · typical miss on new flats ₹${f1(LIN1.val)} L`}</Label>
      <FlatPlot b={CB} title="classification: a boundary for sold fast" />
      <group scale={[heat, heat, 1]} position={[(CB.x0 + CB.w / 2) * (1 - heat), (CB.y0 + CB.h / 2) * (1 - heat), 0]}>
        <Heat b={CB} f={knn.prob} res={44} />
      </group>
      {PTS_TRAIN.map((p) => <Dot key={p.id} p={zp(p.z, 0.06, CB)} color={yesNo(p.y)} r={0.055} />)}
      {PTS_VAL.map((p) => <Ring key={p.id} p={zp(p.z, 0.06, CB)} color={INK} r={0.085} w={0.015} />)}
      <Label position={[-4.8, -2.9, 0]} size={0.12} color={INK} anchorX="left">{`orange = sold fast · blue = slow · accuracy on new flats ${pc0(knn.val)}`}</Label>
      <Label position={[-4.8, -3.25, 0]} size={0.1} color={SLATE} anchorX="left">rings = flats held back to check</Label>
    </group>
  );
}
export const TwoTasksMovie = () => <Movie3D duration={3.2} once camera={[0, 0, 10.6]} caption={() => 'A number out is regression; a category out is classification'}><TwoScene /></Movie3D>;

/* 4. loss and gradient descent */

const SB: Box = { x0: 0.9, y0: -1.7, w: 3.7, h: 3.4, xr: [-0.9, 1.5], yr: [0, 3.2] };
function LossScene({ step }: { step: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.1, 1.0)), st = DESC.steps[step];
  const wz = st.w, price = (s: number) => PM + DESC.PS * wz * ((s - ZS.ms) / ZS.ss);
  const curve = Array.from({ length: 41 }, (_, i) => { const w = -0.9 + (2.4 * i) / 40; return at(SB, w, DESC.loss(w), 0.04) as Vec3; });
  const path = DESC.steps.slice(0, step + 1);
  return (
    <group>
      <Frame b={RB} title="the model's line at this step" xl="size (sq m)" yl="price (₹ L)" />
      {TRAIN.map((h) => {
        const p = at(RB, h.x[0], h.price, 0.06) as Vec3, q = at(RB, h.x[0], price(h.x[0]), 0.05) as Vec3;
        return <group key={h.id}><Line points={[p, q]} color="#dc2626" lineWidth={0.8} transparent opacity={0.3 * a} /><Dot p={p} color={GREY} r={0.05} /></group>;
      })}
      <Line points={[at(RB, 25, price(25), 0.05) as Vec3, at(RB, 145, price(145), 0.05) as Vec3]} color={VIO} lineWidth={3} />
      <Frame b={SB} title="loss for each slope w" xl="slope w (standardised)" yl="loss (mean squared miss)" />
      <Line points={curve} color="#475569" lineWidth={2} />
      {path.map((s, i) => <Dot key={i} p={at(SB, s.w, s.loss, 0.07) as Vec3} color={i === step ? AMB : VIO} r={i === step ? 0.11 : 0.06} />)}
      <Dot p={at(SB, DESC.wBest, DESC.lossBest, 0.07) as Vec3} color={GRN} r={0.07} />
      <Label position={[at(SB, DESC.wBest, DESC.lossBest)[0], at(SB, DESC.wBest, DESC.lossBest)[1] - 0.22, 0.1]} size={0.09} color={GRN}>lowest</Label>
      <Label position={[-1.5, -2.85, 0]} size={0.12} color={INK}>{`step ${step}: slope ${f2(st.w)} · loss ${st.loss.toFixed(3)} · typical miss ₹${f1(st.rmse)} L`}</Label>
    </group>
  );
}
export function LossMovie() {
  const [i, setI] = useState(0);
  return (
    <Movie3D key={i} duration={1.8} once onEnd={nextOnEnd(i, startFirst<typeof i>(DESC_STEPS.map((_, k) => k), 0), setI)} camera={[0, 0, 10.6]} caption={() => (i === 0 ? 'Start with a poor guess: large red gaps, high loss' : i === DESC_STEPS.length - 1 ? 'Each step goes downhill; the loss levels off at its lowest' : 'Move the slope a little downhill, then measure again')}
      controls={<Pills label="Step" opts={DESC_STEPS.map((_, k) => k)} value={i} set={setI} name={(k) => `step ${DESC_STEPS[k]}`} />}>
      <LossScene step={DESC_STEPS[i]} />
    </Movie3D>
  );
}
// LossScene indexes DESC.steps directly (steps 0..16), so pills map index -> step number above

/* 5. the split */
function SplitScene() {
  const t = useSceneTime(), n = SUP.length;
  const bins = [{ name: 'train', c: BLUE, x: -3.4, n: SPLIT.train }, { name: 'validation', c: AMB, x: 0.2, n: SPLIT.val }, { name: 'test', c: '#dc2626', x: 3.4, n: SPLIT.test }];
  const k = [TRAIN, VAL, TEST];
  const where = new Map<number, { b: number; j: number }>();
  k.forEach((hs, b) => hs.forEach((h, j) => where.set(h.id, { b, j })));
  const fly = ease(seg(t, 1.0, 3.0));
  return (
    <group>
      {bins.map((b, i) => (
        <group key={b.name}>
          <Slab p={[b.x, -0.3, 0]} w={i === 0 ? 3.4 : 2.1} h={2.6} color="#f1f5f9" />
          <Label position={[b.x, 1.3, 0]} size={0.14} color={b.c}>{`${b.name}: ${b.n}`}</Label>
        </group>
      ))}
      {SUP.map((h, i) => {
        const w = where.get(h.id)!, b = bins[w.b], cols = w.b === 0 ? 9 : 5;
        const target: Vec3 = [b.x - (cols - 1) * 0.16 + (w.j % cols) * 0.32, 0.9 - Math.floor(w.j / cols) * 0.3, 0.05];
        const start: Vec3 = [-4.6 + (i % 24) * 0.38, 2.0 - Math.floor(i / 24) * 0.0, 0.05];
        return <Dot key={h.id} p={mix(start, target, fly)} color={fly > 0.5 ? b.c : GREY} r={0.075} />;
      })}
      <Label position={[0, -2.1, 0]} size={0.12} color={INK}>{`${n} flats · ${SPLIT.train} to learn from, ${SPLIT.val} to choose between ideas, ${SPLIT.test} locked away until the very end`}</Label>
    </group>
  );
}
export const SplitMovie = () => <Movie3D duration={4.0} once camera={[0, 0, 10.6]} caption={() => 'Hold flats back: a model must be judged on flats it never studied'}><SplitScene /></Movie3D>;

/* 6. under / good / over fit on a small sample */
const FB: Box = { x0: -4.8, y0: -1.7, w: 5.0, h: 3.4, xr: [25, 150], yr: [10, 70] };
function FitScene({ di }: { di: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.6)), p = POLYS[di];
  const xs = Array.from({ length: 80 }, (_, i) => 25 + ((150 - 25) * i) / 79);
  const pts = xs.filter((_, i) => i / 79 <= g).map((x) => at(FB, x, p.f(x), 0.05) as Vec3);
  const mx = Math.max(...POLYS.map((q) => q.val)), mxb = Math.min(mx, 40);
  return (
    <group>
      <Frame b={FB} title={`degree ${p.degree} curve through ${SMALL.length} training flats`} xl="size (sq m)" yl="price (₹ L)" />
      {SMALL.map((h) => <Dot key={h.id} p={at(FB, h.x[0], h.price, 0.06) as Vec3} color={BLUE} r={0.075} />)}
      {VAL.map((h) => <Ring key={h.id} p={at(FB, h.x[0], h.price) as Vec3} color={AMB} r={0.09} w={0.02} />)}
      {pts.length > 1 && <Line points={pts} color={VIO} lineWidth={3} />}
      <Label position={[-2.3, -2.15, 0]} size={0.115} color={SLATE}>blue = flats it learned from · amber rings = new flats</Label>
      <Bar3 x={2.9} y0={-1.5} h={Math.max(0.05, (Math.min(p.train, mxb) / mxb) * 2.6 * g)} w={0.8} color={BLUE} top={`₹${f1(p.train)} L`} bottom="training" />
      <Bar3 x={4.1} y0={-1.5} h={Math.max(0.05, (Math.min(p.val, mxb) / mxb) * 2.6 * g)} w={0.8} color={AMB} top={`₹${f1(p.val)} L`} bottom="new flats" />
    </group>
  );
}
export function FitMovie() {
  const [d, setD] = useState(1);
  const p = POLYS[d];
  return (
    <Movie3D key={d} duration={2.4} once onEnd={nextOnEnd(d, startFirst<typeof d>(DEGS.map((_, k) => k), 1), setD)} camera={[0, 0, 10.6]} caption={() => (p.degree === 0 ? 'Too simple: wrong on training and new flats alike' : p.degree === 9 ? 'Too flexible: perfect-looking on training, wild on new flats' : 'Flexible enough to follow the trend, no more')}
      controls={<Pills label="Degree" opts={DEGS.map((_, k) => k)} value={d} set={setD} name={(k) => (DEGS[k] === 0 ? 'flat (0)' : `degree ${DEGS[k]}`)} />}>
      <FitScene di={d} />
    </Movie3D>
  );
}

/* 7. the model family, one at a time on the same flats */
const MB: Box = { x0: 0.5, y0: -1.75, w: 3.6, h: 3.6, xr: [-2.2, 2.2], yr: [-2.2, 2.2] };
function ModelScene({ m }: { m: Clf }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2));
  const wrong = [...PTS_VAL].filter((p) => (m.prob(p.z[0], p.z[1]) >= 0.5 ? 1 : 0) !== p.y).length;
  return (
    <group>
      <FlatPlot b={MB} title={m.name} />
      <group scale={[a, a, 1]} position={[(MB.x0 + MB.w / 2) * (1 - a), (MB.y0 + MB.h / 2) * (1 - a), 0]}><Heat b={MB} f={m.prob} res={52} /></group>
      {PTS_TRAIN.map((p) => <Dot key={p.id} p={zp(p.z, 0.06, MB)} color={yesNo(p.y)} r={0.055} />)}
      {PTS_VAL.map((p) => <group key={p.id}><Dot p={zp(p.z, 0.07, MB)} color={yesNo(p.y)} r={0.07} /><Ring p={zp(p.z, 0.07, MB)} color={INK} r={0.1} w={0.02} /></group>)}
      <Readout p={[-5.7, 1.7, 0]} lines={[
        [m.name, INK], [`boundary: ${m.lesson}`, SLATE], ['', INK],
        [`accuracy on training flats: ${pc0(m.train)}`, BLUE], [`accuracy on held-back flats: ${pc0(m.val)}`, ORG], [`held-back flats it gets wrong: ${wrong} of ${PTS_VAL.length}`, '#dc2626'],
      ]} />
      <Label position={[-4.3, -1.4, 0]} size={0.11} color={SLATE}>{`always guessing "slow" would score ${pc0(1 - mean01(VAL.map((h) => h.fast)))}`}</Label>
      <Label position={[-4.3, -1.7, 0]} size={0.1} color={SLATE}>rings = held-back flats · orange = sold fast</Label>
    </group>
  );
}
const mean01 = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export function FamilyMovie({ keys, first }: { keys: string[]; first?: string }) {
  const [k, setK] = useState(first ?? keys[0]);
  const m = MODEL(k);
  return (
    <Movie3D key={k} duration={1.8} once onEnd={nextOnEnd(k, keys, setK)} camera={[0, 0, 10.6]} caption={() => `${m.name}: ${m.lesson}`}
      controls={keys.length > 1 ? <Pills label="Model" opts={keys} value={k} set={setK} name={(v) => MODEL(v).name.split(' (')[0]} /> : undefined}>
      <ModelScene m={m} />
    </Movie3D>
  );
}

/* 8. all seven side by side */
const GRID = MODELS.map((m, i) => {
  const col = i % 4, row = Math.floor(i / 4), b: Box = { x0: -4.85 + col * 2.45, y0: row === 0 ? 0.35 : -2.0, w: 2.15, h: 1.85, xr: [-2.2, 2.2], yr: [-2.2, 2.2] };
  return { m, b };
});
function GridScene() {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.4));
  return (
    <group>
      {GRID.map(({ m, b }) => (
        <group key={m.key}>
          <Frame b={b} title={m.name.split(' (')[0].replace('k-nearest neighbours', 'kNN').replace('Support vector machine', 'SVM').replace('Gradient boosting', 'Boosting').replace('Logistic regression', 'Logistic')} />
          <group scale={[a, a, 1]} position={[(b.x0 + b.w / 2) * (1 - a), (b.y0 + b.h / 2) * (1 - a), 0]}><Heat b={b} f={m.prob} res={30} /></group>
          {PTS_TRAIN.map((p) => <Dot key={p.id} p={zp(p.z, 0.06, b)} color={yesNo(p.y)} r={0.03} />)}
          {PTS_VAL.map((p) => <Ring key={p.id} p={zp(p.z, 0.06, b)} color={INK} r={0.05} w={0.012} />)}
          <Label position={[b.x0 + b.w / 2, b.y0 - 0.16, 0]} size={0.1} color={m.val === Math.max(...MODELS.map((q) => q.val)) ? GRN : INK}>{pc0(m.val)}</Label>
        </group>
      ))}
      <Slab p={[3.35, -1.55, 0]} w={2.8} h={2.0} color="#f8fafc" />
      <Label position={[3.35, -0.75, 0.05]} size={0.11} color={INK}>same 72 + 24 flats</Label>
      <Label position={[3.35, -1.05, 0.05]} size={0.1} color={INK}>number = held-back accuracy</Label>
      <Label position={[3.35, -1.35, 0.05]} size={0.1} color={SLATE}>orange = sold fast</Label>
      <Label position={[3.35, -1.65, 0.05]} size={0.1} color={SLATE}>blue = slow</Label>
      <Label position={[3.35, -2.0, 0.05]} size={0.1} color={SLATE}>{`guess-"slow" baseline ${pc0(1 - mean01(VAL.map((h) => h.fast)))}`}</Label>
      <Label position={[3.35, -2.3, 0.05]} size={0.095} color={SLATE}>small test: ±8% is noise</Label>
    </group>
  );
}
export const GridMovie = () => <Movie3D duration={2.6} once camera={[0, 0, 10.6]} caption={() => 'Seven models, one dataset: each draws its own boundary'}><GridScene /></Movie3D>;

/* ====================================================================== UNSUPERVISED ====================================================================== */

/* the flats drawn on the size × distance plane, standardised on the 120 ordinary flats */
const UB: Box = { x0: 0.5, y0: -1.75, w: 3.6, h: 3.6, xr: [-2.4, 3.6], yr: [-2, 3.6] };
const upos = (z: number[], b: Box = UB, zz = 0.06): Vec3 => at(b, z[0], z[1], zz) as Vec3;
function UPlot({ b = UB, title }: { b?: Box; title?: string }) {
  return (
    <Frame b={b} title={title} xl="size (sq m)" yl="distance (km)">
      {[40, 80, 120].map((v) => <Label key={`x${v}`} position={[at(b, zOf(v, 0), b.yr[0])[0], b.y0 - 0.1, 0]} size={0.085} color={SLATE}>{String(v)}</Label>)}
      {[2, 6, 10].map((v) => <Label key={`y${v}`} position={[b.x0 - 0.07, at(b, b.xr[0], zOf(v, 1))[1], 0]} size={0.085} color={SLATE} anchorX="right">{String(v)}</Label>)}
    </Frame>
  );
}
/** real value to the standardised unit of the 120 ordinary flats, for feature k */
const zOf = (v: number, k: number) => (v - UM[k]) / US[k];

/* U0. the labels disappear */
function NoLabelScene() {
  const t = useSceneTime(), rows = ALL.slice(0, 7);
  const fade = ease(seg(t, 1.2, 2.2)), toDots = ease(seg(t, 2.4, 3.6));
  const heads = ['size', 'dist', 'age', 'floor', 'upkeep', 'price', 'sold fast'], xs = [-4.1, -3.35, -2.7, -2.05, -1.25, -0.35, 0.65];
  return (
    <group scale={1} position={[0, 0, 0]}>
      <group position={[toDots * -1.6, 0, 0]} scale={[1 - toDots * 0.15, 1, 1]}>
        {heads.map((h, i) => <Label key={h} position={[xs[i] - toDots * 0, 1.7, 0.05]} size={0.1} color={i < 5 ? BLUE : lerpCol(fade)}>{h}</Label>)}
        {rows.map((f, r) => (
          <group key={f.id}>
            {f.x.map((v, i) => <Label key={i} position={[xs[i], 1.3 - r * 0.36, 0.05]} size={0.105} color={INK}>{String(v)}</Label>)}
            {fade < 0.95 && <Label position={[xs[5], 1.3 - r * 0.36, 0.05]} size={0.105} color={lerpCol(fade)}>{String(f.price)}</Label>}
            {fade < 0.95 && <Label position={[xs[6], 1.3 - r * 0.36, 0.05]} size={0.105} color={lerpCol(fade)}>{f.fast ? 'yes' : 'no'}</Label>}
          </group>
        ))}
      </group>
      {fade > 0.5 && <Label position={[-3.4, -2.2, 0]} size={0.12} color={SLATE}>price and sold-fast are gone: there is nothing to predict</Label>}
      {toDots > 0 && (
        <group>
          <UPlot title="every flat is one grey point" />
          {XZ.map((z, i) => <Dot key={i} p={mix([-4 + (i % 20) * 0.15, -1.2, 0.05], upos(z), toDots)} color={GREY} r={0.05} s={toDots} />)}
        </group>
      )}
    </group>
  );
}
const lerpCol = (u: number) => (u < 0.33 ? ORG : u < 0.66 ? '#fdba74' : '#e2e8f0');
export const NoLabelMovie = () => <Movie3D duration={4.4} once camera={[0, 0, 10.6]} caption={() => 'Take the labels away: only the flats themselves remain'}><NoLabelScene /></Movie3D>;

/* U1. k-means rounds */
const RUNS = KM.demo.iters;
function KmScene({ r }: { r: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.0)), it = RUNS[r];
  const cz = (c: number[]) => upos(c, UB, 0.1);
  return (
    <group>
      <UPlot title={`round ${r + 1}: flats join the nearest centre`} />
      {XC.map((z, i) => <Dot key={i} p={upos([(z[0]), (z[1])])} color={r === 0 && a < 0.5 ? GREY : PAL[it.assign[i]]} r={0.055} />)}
      {it.cent.map((c, ci) => (
        <group key={ci} position={cz(c)}>
          <mesh><octahedronGeometry args={[0.16 * a]} /><meshStandardMaterial color={PAL[ci]} /></mesh>
          <mesh><torusGeometry args={[0.22 * a, 0.02, 8, 24]} /><meshBasicMaterial color={INK} /></mesh>
        </group>
      ))}
      {RUNS.slice(0, r).map((x, i) => x.cent.map((c, ci) => <Line key={`${i}-${ci}`} points={[cz(c), cz(RUNS[i + 1].cent[ci])]} color={PAL[ci]} lineWidth={1.6} dashed dashSize={0.06} gapSize={0.05} />))}
      <Readout p={[-4.8, 1.6, 0]} lines={[
        [`round ${r + 1} of ${RUNS.length}`, INK], [r === 0 ? 'three random flats start as centres' : `${it.changed} flats changed group`, AMB],
        [`total squared distance to centres: ${it.inertia.toFixed(1)}`, VIO],
        [r === RUNS.length - 1 ? 'nothing changes: stop' : 'then each centre moves to the mean', SLATE],
      ]} />
      <Label position={[-3.1, -1.0, 0]} size={0.105} color={SLATE}>clustering used all five numbers per flat;</Label>
      <Label position={[-3.1, -1.25, 0]} size={0.105} color={SLATE}>this plot shows just two of them</Label>
    </group>
  );
}
export function KmMovie() {
  const [r, setR] = useState(0);
  return (
    <Movie3D key={r} duration={1.8} once onEnd={nextOnEnd(r, startFirst<typeof r>(RUNS.map((_, i) => i), 0), setR)} camera={[0, 0, 10.6]} caption={() => (r === RUNS.length - 1 ? 'Final groups: assigning and moving no longer changes anything' : 'Assign every flat to its nearest centre, then move each centre to the mean')}
      controls={<Pills label="Round" opts={RUNS.map((_, i) => i)} value={r} set={setR} name={(v) => `round ${v + 1}`} />}>
      <KmScene r={r} />
    </Movie3D>
  );
}

/* U2. PCA */
const SCB: Box = { x0: -4.8, y0: -1.5, w: 3.0, h: 2.7, xr: [0.5, 5.5], yr: [0, 1] };
const PMB: Box = { x0: 0.6, y0: -1.7, w: 3.9, h: 3.4, xr: [MAP_RANGE[0] - 0.4, MAP_RANGE[1] + 0.4], yr: [MAP_RANGE[0] - 0.4, MAP_RANGE[1] + 0.4] };
function PcaScene({ m }: { m: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2));
  const kept = PCA.cum[m - 1], err = PCA.recon[m - 1];
  const b: Box = { ...PMB, yr: [-3, 3], xr: [-4.5, 4.5] };
  return (
    <group>
      <Frame b={SCB} title="variance carried by each direction" xl="direction (PC)" />
      {PCA.ratio.map((v, i) => <Bar3 key={i} x={at(SCB, i + 1, 0)[0]} y0={SCB.y0} h={v * 2.4 * a * 1.0} w={0.34} color={i < m ? VIO : '#cbd5e1'} top={pc0(v)} bottom={`PC${i + 1}`} />)}
      <Frame b={b} title={m === 1 ? 'one number per flat' : 'a two-number map of the flats'} xl="PC1" yl="PC2" />
      {MAP.map((p, i) => <Dot key={i} p={at(b, p[0], m === 1 ? 0 : p[1], 0.06) as Vec3} color={PAL[KM.run.assign[i]]} r={0.05} s={a} />)}
      <Readout p={[-4.8, 2.1, 0]} lines={[[`keep ${m} direction${m === 1 ? '' : 's'}: ${pc0(kept)} of the variation kept`, INK], [`rebuilt 5 numbers: squared error ${err.toFixed(3)}`, SLATE]]} size={0.115} />
    </group>
  );
}
export function PcaMovie() {
  const [m, setM] = useState(2);
  return (
    <Movie3D key={m} duration={1.8} once onEnd={nextOnEnd(m, startFirst<typeof m>([1, 2, 3, 4], 2), setM)} camera={[0, 0, 10.6]} caption={() => `Keep ${m} direction${m === 1 ? '' : 's'} out of 5 and ${Math.round(PCA.cum[m - 1] * 100)}% of the variation survives`}
      controls={<Pills label="Directions kept" opts={[1, 2, 3, 4] as number[]} value={m} set={setM} name={(v) => `${v} kept`} />}>
      <PcaScene m={m} />
    </Movie3D>
  );
}

/* U3. anomaly scores */
function AnomScene() {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.6)), flag = ease(seg(t, 1.8, 2.6));
  const top = ISO.top.slice(0, 6);
  return (
    <group>
      <UPlot title="bigger and redder = easier to isolate" />
      {XZ.map((z, i) => { const s = ISO.score[i], isTop = top.slice(0, 4).some((q) => q.i === i); const g = ease(Math.min(1, a)); return <Dot key={i} p={upos([(z[0]), (z[1])])} color={isTop && flag > 0.5 ? '#dc2626' : s > 0.55 ? ORG : GREY} r={0.04 + 0.1 * Math.max(0, s - 0.35) * 3 * g} />; })}
      {flag > 0 && top.slice(0, 4).map((q) => <Ring key={q.i} p={upos([(XZ[q.i][0]), (XZ[q.i][1])])} color="#dc2626" r={0.2 * flag} />)}
      <Label position={[-3.0, 1.95, 0]} size={0.125} color={INK}>highest scores (about 0.5 is ordinary)</Label>
      {top.map((q, i) => (
        <Label key={q.i} position={[-4.8, 1.55 - i * 0.3, 0]} size={0.115} color={ALL[q.i].odd ? '#dc2626' : SLATE} anchorX="left">{`${i + 1}. flat ${q.i}: score ${f2(q.s)} · ${ALL[q.i].x[0]} sq m · ${ALL[q.i].x[1]} km`}</Label>
      ))}
      <Label position={[-3.0, -0.4, 0]} size={0.105} color={SLATE}>{`${ISO.nTrees} random trees, each on ${ISO.psi} flats`}</Label>
      <Label position={[-3.0, -0.65, 0]} size={0.105} color={SLATE}>flats that a few random cuts separate score high</Label>
    </group>
  );
}
export const AnomMovie = () => <Movie3D duration={3.2} once camera={[0, 0, 10.6]} caption={() => 'Odd flats are cut off from the crowd in just a few random splits'}><AnomScene /></Movie3D>;

/* U4. association rules */
function RulesScene() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[-1.0, 2.1, 0]} size={0.13} color={INK}>{`which amenities go together? (${RULES.n} flats)`}</Label>
      {RULES.top.map((r, i) => {
        const a = ease(seg(t, 0.3 + i * 0.35, 1.2 + i * 0.35)), y = 1.5 - i * 0.82;
        return (
          <group key={i}>
            <Label position={[-4.8, y, 0]} size={0.125} color={INK} anchorX="left">{`${AMEN[r.a]} → ${AMEN[r.b]}`}</Label>
            {[['support', r.support, BLUE, 0.6], ['confidence', r.conf, GRN, 1], ['lift', r.lift, ORG, 2]].map(([n, v, c, mxv], j) => (
              <group key={String(n)} position={[-1.6 + j * 1.9, y, 0]}>
                <Slab p={[0.5, 0, 0]} w={1.0} h={0.16} color="#e2e8f0" />
                <mesh position={[0.5 * Math.min(1, (v as number) / (mxv as number)) * a - 0.0, 0, 0.01]} scale={[Math.min(1, (v as number) / (mxv as number)) * a, 1, 1]}><planeGeometry args={[1.0, 0.16]} /><meshStandardMaterial color={c as string} /></mesh>
                <Label position={[0.5, 0.2, 0.05]} size={0.095} color={SLATE}>{`${n} ${(v as number).toFixed(2)}`}</Label>
              </group>
            ))}
          </group>
        );
      })}
      <Label position={[-0.8, -2.45, 0]} size={0.105} color={SLATE}>lift above 1: the pair shows up together more than chance would give</Label>
    </group>
  );
}
export const RulesMovie = () => <Movie3D duration={3.4} once camera={[0, 0, 10.6]} caption={() => 'Association rules: counting what goes together'}><RulesScene /></Movie3D>;

/* U5. judging without labels */
const EB: Box = { x0: 0.5, y0: 0.4, w: 4.0, h: 1.4, xr: [1.5, 6.5], yr: [0, 0.6] };
const RB2: Box = { x0: 0.5, y0: -1.8, w: 4.0, h: 1.4, xr: [0.5, 5.5], yr: [0, 0.6] };
function EvalScene({ k }: { k: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2)), b = BYK.find((x) => x.k === k)!;
  const pb: Box = { x0: -4.8, y0: -1.6, w: 3.0, h: 3.0, xr: [-2.4, 3.6], yr: [-2, 3.6] };
  return (
    <group>
      <Frame b={pb} title={`k = ${k} groups`} xl="size" yl="distance" />
      {XC.map((z, i) => <Dot key={i} p={upos([(z[0]), (z[1])], pb)} color={PAL[b.assign[i]]} r={0.04} />)}
      <Frame b={EB} title="silhouette for each k (higher is better)" xl="k">
        {[2, 3, 4, 5, 6].map((v) => <Label key={v} position={[at(EB, v, 0)[0], EB.y0 - 0.1, 0]} size={0.085} color={SLATE}>{String(v)}</Label>)}
      </Frame>
      {BYK.map((x) => <Bar3 key={x.k} x={at(EB, x.k, 0)[0]} y0={EB.y0} h={(x.sil / 0.6) * EB.h * a} w={0.4} color={x.k === k ? AMB : '#a5b4fc'} top={f2(x.sil)} />)}
      <Frame b={RB2} title="rebuild error after PCA, by directions kept" xl="directions kept">
        {[1, 2, 3, 4, 5].map((v) => <Label key={v} position={[at(RB2, v, 0)[0], RB2.y0 - 0.1, 0]} size={0.085} color={SLATE}>{String(v)}</Label>)}
      </Frame>
      {PCA.recon.map((v, i) => <Bar3 key={i} x={at(RB2, i + 1, 0)[0]} y0={RB2.y0} h={(Math.min(v, 0.6) / 0.6) * RB2.h * a} w={0.4} color="#fdba74" top={v.toFixed(2)} />)}
      <Label position={[-3.3, -2.75, 0]} size={0.11} color={INK}>{`k = ${k}: silhouette ${f2(b.sil)} · total squared distance ${f1(b.inertia)}`}</Label>
    </group>
  );
}
export function EvalMovie() {
  const [k, setK] = useState(BEST_K);
  return (
    <Movie3D key={k} duration={1.8} once onEnd={nextOnEnd(k, startFirst<typeof k>([2, 3, 4, 5, 6], BEST_K), setK)} camera={[0, 0, 10.6]} caption={() => `Without labels, judge by shape: k = ${k}`}
      controls={<Pills label="k" opts={[2, 3, 4, 5, 6] as number[]} value={k} set={setK} name={(v) => `k = ${v}`} />}>
      <EvalScene k={k} />
    </Movie3D>
  );
}

/* U6. a handful of labels */
function SemiScene({ mode }: { mode: 'nn' | 'cl' }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.4));
  const pred = mode === 'nn' ? SEMI.predNN : SEMI.predCL, lab = new Set(SEMI.labelled);
  const acc = mode === 'nn' ? SEMI.nnAcc : SEMI.clAcc;
  return (
    <group>
      <UPlot title={mode === 'nn' ? 'copy the label of the nearest labelled flat' : 'group the flats first, then label each group'} />
      {SUP.map((f, i) => <Dot key={i} p={upos([(XC[i][0]), (XC[i][1])])} color={lab.has(i) ? yesNo(f.fast) : a > 0.5 ? yesNo(pred[i]) : GREY} r={lab.has(i) ? 0.12 : 0.05} />)}
      {SEMI.labelled.map((i) => <Ring key={i} p={upos([(XC[i][0]), (XC[i][1])])} color={INK} r={0.17} w={0.02} />)}
      <Readout p={[-4.8, 1.6, 0]} lines={[
        [`only ${SEMI.nLab} flats have a label (ringed)`, INK], [`${SEMI.nUnlab} flats have none`, SLATE], ['', INK],
        [`guesses for the ${SEMI.nUnlab}: ${pc0(acc)} correct`, mode === 'nn' ? BLUE : GRN],
        [`all ${SPLIT.train} labels, best model: ${pc0(SEMI.fullVal)}`, SLATE],
      ]} />
    </group>
  );
}
export function SemiMovie() {
  const [m, setM] = useState<'nn' | 'cl'>('nn');
  return (
    <Movie3D key={m} duration={2.0} once onEnd={nextOnEnd(m, startFirst<typeof m>(['nn', 'cl'], 'nn'), setM)} camera={[0, 0, 10.6]} caption={() => 'Six labels plus the shape of the unlabelled flats'}
      controls={<Pills label="Method" opts={['nn', 'cl'] as const} value={m} set={setM} name={(v) => (v === 'nn' ? 'nearest labelled flat' : 'cluster, then label')} />}>
      <SemiScene mode={m} />
    </Movie3D>
  );
}

/* U7. four clustering methods on the same PCA map */
const MM: Box = { x0: 0.6, y0: -1.7, w: 3.9, h: 3.4, xr: [-4.5, 4.5], yr: [-3, 3] };
function MethodScene({ k }: { k: string }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2)), m = METHODS.find((x) => x.key === k)!;
  return (
    <group>
      <Frame b={MM} title={m.name} xl="PC1" yl="PC2" />
      {MAP.map((p, i) => <Dot key={i} p={at(MM, p[0], p[1], 0.06) as Vec3} color={m.lab[i] < 0 ? GREY : PAL[m.lab[i]]} r={m.lab[i] < 0 ? 0.04 : 0.055} s={a} />)}
      <Readout p={[-4.8, 1.6, 0]} lines={[
        [m.name, INK], [m.lesson, SLATE], ['', INK],
        [`groups found: ${m.groups}`, BLUE], [`flats left as noise: ${m.noise}`, SLATE],
        [`agree with the hidden flat types: ${pc0(m.purity)}`, GRN], [`silhouette: ${f2(m.sil)}`, VIO],
      ]} />
    </group>
  );
}
export function MethodMovie() {
  const [k, setK] = useState('kmeans');
  return (
    <Movie3D key={k} duration={1.8} once onEnd={nextOnEnd(k, startFirst<typeof k>(METHODS.map((x) => x.key), 'kmeans'), setK)} camera={[0, 0, 10.6]} caption={() => METHODS.find((x) => x.key === k)!.name}
      controls={<Pills label="Method" opts={METHODS.map((x) => x.key)} value={k} set={setK} name={(v) => METHODS.find((x) => x.key === v)!.name.split(' (')[0]} />}>
      <MethodScene k={k} />
    </Movie3D>
  );
}
