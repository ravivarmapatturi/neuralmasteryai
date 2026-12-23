/**
 * Generalisation, over-fitting and regularisation as one story (genStoryData.ts, linregData.ts). Movies: fit and
 * error on seen/unseen houses, under/over-fit, many refits (bias-variance), the decomposition, learning curves,
 * validation curve, ridge, lasso, early stopping, cross-validation variants, diagnosis.
 */
import { Line } from '@react-three/drei';
import { useState, type ReactNode } from 'react';
import { nextOnEnd, startFirst } from './HandKit';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, FrameClear as Frame, type Box } from './ml1Plot';
import { LTEST, LTRAIN, LVAL, lpoly } from './linregData';
import * as G from './genStoryData';

const INK = '#0f172a', GREY = '#64748b', BLUE = '#1d4ed8', RED = '#dc2626', AMB = '#b45309', GRN = '#15803d', ORG = '#ea580c', PUR = '#7c3aed';
const f1 = (v: number) => v.toFixed(1), f0 = (v: number) => Math.round(v).toString();

const Dot = ({ p, c = BLUE, r = 0.07 }: { p: Vec3; c?: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 14, 12]} /><meshStandardMaterial color={c} /></mesh>;
const Rect = ({ x, y, w, h, c, o = 1, z = -0.01 }: { x: number; y: number; w: number; h: number; c: string; o?: number; z?: number }) => (
  <mesh position={[x, y, z]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={c} transparent opacity={o} /></mesh>
);
const Lines = ({ x, y, rows, size = 0.11, gap = 0.27, show = 1 }: { x: number; y: number; rows: { t: string; c?: string }[]; size?: number; gap?: number; show?: number }) => (
  <group>{rows.map((r, i) => (i / rows.length <= show ? <Label key={i} position={[x, y - i * gap, 0]} size={size} color={r.c ?? INK} anchorX="left">{r.t}</Label> : null))}</group>
);
const Pills = <T extends string>({ items, v, set, label }: { items: [T, string][]; v: T; set: (k: T) => void; label: string }) => (
  <div className="lsn-pills" role="group" aria-label={label}>{items.map(([k, l]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>
);
function Pick<T extends string>({ items, init, dur = 3, caption, render, label }: { items: [T, string][]; init: T; dur?: number; caption: (k: T) => string; render: (k: T) => ReactNode; label: string }) {
  const [k, setK] = useState<T>(init);
  return (
    <Movie3D key={k} duration={dur} once onEnd={nextOnEnd<T>(k, startFirst<T>(items.map((x) => x[0]), init), setK)} camera={[0, 0, 10.6]} caption={() => caption(k)} controls={<Pills<T> items={items} v={k} set={(x: T) => setK(x)} label={label} />}>
      {render(k)}
    </Movie3D>
  );
}
const Plain = ({ dur, cap, children }: { dur: number; cap: string; children: ReactNode }) => (
  <Movie3D duration={dur} once camera={[0, 0, 10.6]} caption={() => cap}>{children}</Movie3D>
);

const B: Box = { x0: -4.9, y0: -1.8, w: 5.6, h: 3.6, xr: [40, 200], yr: [0, 140] };
const XT = [60, 100, 140, 180], YT = [0, 50, 100];
const Ticks = ({ b, xs = XT, ys = YT }: { b: Box; xs?: number[]; ys?: number[] }) => (
  <>
    {xs.map((v) => <Label key={`x${v}`} position={[at(b, v, b.yr[0])[0], b.y0 - 0.28, 0]} size={0.09} color={GREY}>{String(v)}</Label>)}
    {ys.map((v) => <Label key={`y${v}`} position={[b.x0 - 0.1, at(b, b.xr[0], v)[1], 0]} size={0.09} color={GREY} anchorX="right">{String(v)}</Label>)}
  </>
);

/* ================= 1-3: fit and error on seen / unseen houses ================= */
function FitScene({ deg, reveal }: { deg: number; reveal: boolean }) {
  const t = useSceneTime(), a = seg(t, 0.2, 1.2), g = seg(t, 1.0, 2.4), r = seg(t, 2.6, 3.8);
  const P = lpoly(deg), te = G.TEST_AT(deg), trn = P.trainRmse, val = P.valRmse;
  const xs = Array.from({ length: 90 }, (_, k) => 42 + (k / 89) * 156).filter((_, k) => k / 89 <= g);
  const worst = Math.max(trn, val, te);
  const gap = Math.max(val, te) - trn;
  const verdict = deg === 0 ? 'underfit: both errors are high' : deg >= 6 ? `overfit: unseen error is ${f1(Math.max(val, te) / trn)} × the training error` : 'good fit: both errors small and close';
  return (
    <group>
      <Frame b={B} title={deg === 0 ? 'degree 0: a flat line' : deg === 1 ? 'degree 1: a straight line' : `degree ${deg}: a flexible curve`} xl="size (m²)" yl="price" />
      <Ticks b={B} />
      {LTRAIN.map((h) => <Dot key={h.id} p={at(B, h.size, h.price, 0.05)} c={BLUE} />)}
      {LVAL.map((h, i) => i / LVAL.length <= (reveal ? r : a) && <Dot key={h.id} p={at(B, h.size, h.price, 0.05)} c={AMB} r={0.09} />)}
      {reveal && LTEST.map((h, i) => i / LTEST.length <= r && <Dot key={h.id} p={at(B, h.size, h.price, 0.05)} c={GRN} r={0.09} />)}
      {!reveal && LTEST.map((h) => <Dot key={h.id} p={at(B, h.size, h.price, 0.05)} c={GRN} r={0.09} />)}
      {xs.length > 1 && <Line points={xs.map((x) => at(B, x, P.f(x), 0.04))} color={RED} lineWidth={3} />}
      <Label position={[-4.9, 2.75, 0]} size={0.1} color={GREY} anchorX="left">blue: training houses · amber: validation · green: test (never trained on)</Label>
      <Label position={[3.55, 1.95, 0]} size={0.12} color={INK}>error (RMSE, ₹ lakh)</Label>
      <Bar3 x={2.6} y0={-1.5} h={(trn / worst) * 2.9 * ease(g)} w={0.6} color="#93c5fd" top={f1(trn)} bottom="train" />
      <Bar3 x={3.5} y0={-1.5} h={(val / worst) * 2.9 * ease(g)} w={0.6} color="#fcd34d" top={f1(val)} bottom="validation" />
      <Bar3 x={4.4} y0={-1.5} h={(te / worst) * 2.9 * ease(g)} w={0.6} color="#86efac" top={f1(te)} bottom="test" />
      {g > 0.9 && <Label position={[3.5, -2.45, 0]} size={0.11} color={deg === 0 || deg >= 6 ? RED : GRN}>{verdict}</Label>}
      {g > 0.9 && gap > 0 && deg !== 1 && <Label position={[3.5, -2.8, 0]} size={0.1} color={GREY}>{`gap (unseen − train): ${f1(gap)}`}</Label>}
    </group>
  );
}
export const FitGoodMovie = () => <Plain dur={4.6} cap="Learn from some houses, score on others"><FitScene deg={1} reveal /></Plain>;
export const UnderfitMovie = () => <Plain dur={3.6} cap="Underfitting: too simple for the pattern"><FitScene deg={0} reveal={false} /></Plain>;
export const OverfitMovie = () => <Plain dur={3.6} cap="Overfitting: memorises the training houses"><FitScene deg={8} reveal={false} /></Plain>;

/* ================= 4: many refits (bias and variance) ================= */
type Deg = '0' | '1' | '3' | '8';
function RefitScene({ d }: { d: number }) {
  const t = useSceneTime(), show = Math.floor(seg(t, 0.2, 3.0) * G.BV[d].ghosts.length), m = seg(t, 3.0, 4.0), r = G.BV[d];
  const Bx: Box = { ...B, w: 5.4 };
  return (
    <group>
      <Frame b={Bx} title={`degree ${d}: ${G.BV[d].ghosts.length} refits, each on a fresh set of 16 houses`} xl="size (m²)" yl="price" />
      <Ticks b={Bx} />
      <Line points={G.GRID.map((s) => at(Bx, s, G.truth(s), 0.02))} color={GREY} lineWidth={2} dashed dashSize={0.1} gapSize={0.08} />
      {r.ghosts.slice(0, show).map((p, i) => <Line key={i} points={G.GRID.map((s, j) => at(Bx, s, p[j], 0.03))} color="#f97316" lineWidth={1.2} transparent opacity={0.55} />)}
      {m > 0 && <Line points={G.GRID.map((s, j) => at(Bx, s, r.avg[j], 0.05))} color={RED} lineWidth={3.5} />}
      <Label position={[-4.9, 2.2, 0]} size={0.1} color={GREY} anchorX="left">dashed grey: the real pattern · orange: each refit · red: the average of 300 refits</Label>
      <Lines x={1.25} y={1.7} gap={0.3} show={m} rows={[
        { t: 'averaged over 300 training sets', c: INK },
        { t: `bias²: ${f1(r.bias2)}`, c: BLUE }, { t: '(average refit vs the real pattern)', c: GREY },
        { t: `variance: ${f1(r.variance)}`, c: ORG }, { t: '(how much refits differ from each other)', c: GREY },
        { t: `noise: ${f0(r.noise)}  (cannot be removed)`, c: GREY },
        { t: `total = ${f1(r.total)}  → error ≈ ${f1(Math.sqrt(r.total))} lakh`, c: INK },
      ]} />
    </group>
  );
}
export const RefitMovie = () => (
  <Pick<Deg> label="Model degree" init="1" dur={4.6} caption={(k) => ({ '0': 'Degree 0: every refit agrees, and all are wrong (bias)', '1': 'Degree 1: close, small bias', '3': 'Degree 3: bias gone, refits begin to scatter', '8': 'Degree 8: the average is right but each refit is wild (variance)' })[k]}
    items={[['0', 'degree 0'], ['1', 'degree 1'], ['3', 'degree 3'], ['8', 'degree 8']]} render={(k) => <RefitScene d={Number(k)} />} />
);

/* ================= 5: the decomposition across complexity ================= */
function DecompScene() {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 2.4)), mx = Math.max(...G.BV.map((b) => b.total));
  const H = 3.4;
  return (
    <group>
      <Label position={[0, 2.5, 0]} size={0.13} color={INK}>expected squared error on new houses = bias² + variance + noise</Label>
      {G.BV.map((b, k) => {
        const x = -4.2 + k * 1.0, hb = (b.bias2 / mx) * H * a, hv = (b.variance / mx) * H * a, hn = (b.noise / mx) * H * a, y0 = -1.5;
        return (
          <group key={b.d}>
            <Rect x={x} y={y0 + hn / 2} w={0.6} h={Math.max(0.01, hn)} c="#cbd5e1" z={0} />
            <Rect x={x} y={y0 + hn + hv / 2} w={0.6} h={Math.max(0.01, hv)} c="#fdba74" z={0} />
            <Rect x={x} y={y0 + hn + hv + hb / 2} w={0.6} h={Math.max(0.01, hb)} c="#93c5fd" z={0} />
            <Label position={[x, y0 - 0.25, 0]} size={0.12} color={b.d === G.BV_DEGREE_BEST ? GRN : INK}>{String(b.d)}</Label>
            <Label position={[x, y0 + hn + hv + hb + 0.2, 0]} size={0.09} color={INK}>{f0(b.total)}</Label>
          </group>
        );
      })}
      <Label position={[0.2, -1.95, 0]} size={0.11} color={INK}>model complexity (polynomial degree) →</Label>
      <Label position={[0.6, 1.9, 0]} size={0.1} color="#1d4ed8" anchorX="left">blue: bias²</Label>
      <Label position={[0.6, 1.65, 0]} size={0.1} color={ORG} anchorX="left">orange: variance</Label>
      <Label position={[0.6, 1.4, 0]} size={0.1} color={GREY} anchorX="left">grey: noise</Label>
      {a > 0.9 && <Label position={[0, -2.4, 0]} size={0.11} color={GRN}>{`the lowest total is at degree ${G.BV_DEGREE_BEST} (${f1(G.BV[G.BV_DEGREE_BEST].total)}): bias fell, variance has not grown yet`}</Label>}
    </group>
  );
}
export const DecompMovie = () => <Plain dur={4.4} cap="Bias² falls, variance rises: the best model sits between"><DecompScene /></Plain>;

/* ================= 6: learning curves ================= */
type LcView = 'simple' | 'complex' | 'both';
const LB: Box = { x0: -4.4, y0: -1.7, w: 6.0, h: 3.5, xr: [Math.log(7), Math.log(130)], yr: [0, 36] };
function LearnScene({ v }: { v: LcView }) {
  const t = useSceneTime(), u = seg(t, 0.3, 3.2);
  const xy = (n: number, e: number) => at(LB, Math.log(n), e, 0.05);
  const line = (rows: { n: number; train: number; test: number }[], key: 'train' | 'test', color: string) => {
    const k = Math.max(2, Math.ceil(u * rows.length));
    return <Line points={rows.slice(0, k).map((r) => xy(r.n, r[key]))} color={color} lineWidth={3} />;
  };
  const S = G.LEARN.simple, C = G.LEARN.complex, ls = S[S.length - 1], lc = C[C.length - 1];
  return (
    <group>
      <Frame b={LB} title="error as the training set grows" xl="training examples (log scale)" yl="RMSE" />
      {[10, 20, 50, 100].map((n) => <Label key={n} position={[xy(n, 0)[0], LB.y0 - 0.28, 0]} size={0.09} color={GREY}>{String(n)}</Label>)}
      {[0, 10, 20, 30].map((e) => <Label key={e} position={[LB.x0 - 0.1, xy(8, e)[1], 0]} size={0.09} color={GREY} anchorX="right">{String(e)}</Label>)}
      <Line points={[xy(8, G.NOISE_SD), xy(120, G.NOISE_SD)]} color={GREY} lineWidth={1.6} dashed dashSize={0.1} gapSize={0.08} />
      <Label position={[xy(120, G.NOISE_SD)[0], xy(8, G.NOISE_SD)[1] + 0.15, 0]} size={0.09} color={GREY} anchorX="right">{`noise floor ${G.NOISE_SD}`}</Label>
      {v !== 'complex' && line(S, 'train', '#60a5fa')}{v !== 'complex' && line(S, 'test', BLUE)}
      {v !== 'simple' && line(C, 'train', '#fb923c')}{v !== 'simple' && line(C, 'test', RED)}
      <Lines x={1.85} y={1.8} gap={0.28} size={0.105} rows={[
        ...(v !== 'complex' ? [{ t: 'simple model: a straight line', c: BLUE }, { t: `train ${f1(ls.train)}, test ${f1(ls.test)} at n = ${ls.n}`, c: INK }, { t: 'curves meet ABOVE the floor:', c: INK }, { t: 'high bias; more data will not help', c: BLUE }] : []),
        ...(v !== 'simple' ? [{ t: 'complex model: degree 6', c: RED }, { t: `n = ${C[0].n}: train ${f1(C[0].train)}, test ${f1(C[0].test)}`, c: INK }, { t: `n = ${lc.n}: train ${f1(lc.train)}, test ${f1(lc.test)}`, c: INK }, { t: 'big gap that closes with data:', c: INK }, { t: 'high variance; more data helps', c: RED }] : []),
      ]} />
    </group>
  );
}
export const LearnCurveMovie = () => (
  <Pick<LcView> label="Learning curve" init="both" dur={4.4} caption={(k) => (k === 'simple' ? 'Simple model: curves meet high up' : k === 'complex' ? 'Complex model: a wide gap that closes with more data' : 'Both models: where more data helps')}
    items={[['simple', 'simple (line)'], ['complex', 'complex (degree 6)'], ['both', 'both']]} render={(k) => <LearnScene v={k} />} />
);

/* ================= 7: validation curve ================= */
type VcView = 'real' | 'sim';
function ValScene({ v }: { v: VcView }) {
  const t = useSceneTime(), u = seg(t, 0.3, 2.8);
  const VB: Box = { x0: -4.4, y0: -1.7, w: 6.2, h: 3.5, xr: [0, 8], yr: [0, v === 'real' ? 30 : 20] };
  const rows = v === 'real' ? G.REAL_DEG.map((r) => ({ d: r.d, train: r.train, val: r.val })) : G.BV.map((r) => ({ d: r.d, train: r.trainRmse, val: r.testRmse }));
  const best = v === 'real' ? G.REAL_BEST : G.BV_DEGREE_BEST;
  const k = Math.max(2, Math.ceil(u * rows.length));
  return (
    <group>
      <Frame b={VB} title={v === 'real' ? 'our 24 houses: error against model complexity' : 'averaged over 300 training sets of 16 houses'} xl="polynomial degree (complexity) →" yl="RMSE" />
      {rows.map((r) => <Label key={r.d} position={[at(VB, r.d, 0)[0], VB.y0 - 0.28, 0]} size={0.09} color={GREY}>{String(r.d)}</Label>)}
      <Line points={rows.slice(0, k).map((r) => at(VB, r.d, r.train, 0.05))} color={BLUE} lineWidth={3} />
      <Line points={rows.slice(0, k).map((r) => at(VB, r.d, r.val, 0.05))} color={RED} lineWidth={3} />
      {u > 0.95 && <Dot p={at(VB, best, rows[best].val, 0.08)} c={GRN} r={0.12} />}
      <Lines x={2.05} y={1.8} gap={0.28} size={0.105} rows={[
        { t: 'blue: training error', c: BLUE }, { t: v === 'real' ? 'red: validation error' : 'red: error on new houses', c: RED },
        { t: `low end: both high → underfit`, c: INK }, { t: `degree ${best}: lowest unseen error ${f1(rows[best].val)}`, c: GRN },
        { t: `degree 8: train ${f1(rows[8].train)}, unseen ${f1(rows[8].val)}`, c: INK }, { t: 'training error only ever falls;', c: INK }, { t: 'pick the degree at the bottom of red', c: INK },
        ...(v === 'real' ? [{ t: 'only 4 validation houses: bumpy', c: AMB }] : []),
      ]} />
    </group>
  );
}
export const ValCurveMovie = () => (
  <Pick<VcView> label="Validation curve data" init="real" dur={3.6} caption={(k) => (k === 'real' ? 'Validation curve on our houses' : 'The smooth curve: averaged over many sets')}
    items={[['real', 'our houses'], ['sim', 'averaged over 300 sets']]} render={(k) => <ValScene v={k} />} />
);

/* ================= 8: ridge ================= */
type Lam = '0' | '0.01' | '0.1' | '1';
function RidgeScene({ i }: { i: number }) {
  const t = useSceneTime(), g = seg(t, 0.3, 1.8), R = G.RIDGE[i];
  const xs = Array.from({ length: 90 }, (_, k) => 42 + (k / 89) * 156).filter((_, k) => k / 89 <= g);
  const mxn = G.RIDGE[0].norm;
  return (
    <group>
      <Frame b={B} title={`degree 8 with an L2 penalty, λ = ${R.l}`} xl="size (m²)" yl="price" />
      <Ticks b={B} />
      {LTRAIN.map((h) => <Dot key={h.id} p={at(B, h.size, h.price, 0.05)} />)}
      {LVAL.map((h) => <Dot key={h.id} p={at(B, h.size, h.price, 0.05)} c={AMB} r={0.09} />)}
      {xs.length > 1 && <Line points={xs.map((x) => at(B, x, R.f(x), 0.04))} color={RED} lineWidth={3} />}
      <Label position={[3.55, 1.95, 0]} size={0.11} color={INK}>size of the weights</Label>
      <Bar3 x={2.6} y0={-1.5} h={(Math.log10(R.norm + 1) / Math.log10(mxn + 1)) * 2.4 * ease(g)} w={0.6} color="#c4b5fd" top={f0(R.norm)} bottom="‖w‖" />
      <Bar3 x={3.5} y0={-1.5} h={(R.train / 12) * 2.4 * ease(g)} w={0.6} color="#93c5fd" top={f1(R.train)} bottom="train" />
      <Bar3 x={4.4} y0={-1.5} h={(R.val / 12) * 2.4 * ease(g)} w={0.6} color="#fcd34d" top={f1(R.val)} bottom="validation" />
      <Label position={[3.5, -2.45, 0]} size={0.1} color={GREY}>(‖w‖ drawn on a log scale)</Label>
    </group>
  );
}
export const RidgeMovie = () => (
  <Pick<Lam> label="Penalty strength" init="0" dur={3.4} caption={(k) => (k === '0' ? 'No penalty: weights explode, curve wiggles' : `λ = ${k}: weights shrink, curve smooths`)}
    items={[['0', 'λ = 0'], ['0.01', 'λ = 0.01'], ['0.1', 'λ = 0.1'], ['1', 'λ = 1']]} render={(k) => <RidgeScene i={G.RIDGE.findIndex((r) => String(r.l) === k)} />} />
);

/* ================= 9: lasso ================= */
type LamL = '0' | '1' | '2' | '3' | '4';
function LassoScene({ i }: { i: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 2.0)), P = G.LASSO.paths[i];
  const mx = Math.max(...G.LASSO.paths.flatMap((p) => p.w.map(Math.abs)));
  return (
    <group>
      <Label position={[0, 2.4, 0]} size={0.13} color={INK}>{`L1 on a degree-8 model: weights of size, size², … size⁸ at λ = ${P.l}`}</Label>
      {P.w.map((w, k) => (
        <group key={k}>
          <Bar3 x={-4.0 + k * 1.1} y0={0} h={(w / mx) * 1.7 * a} w={0.55} color={Math.abs(w) < 1e-6 ? '#e2e8f0' : w > 0 ? '#93c5fd' : '#fca5a5'} top={Math.abs(w) < 1e-6 ? '0' : f1(w)} />
          <Label position={[-4.0 + k * 1.1, -2.0, 0]} size={0.1} color={INK}>{k === 0 ? 'size' : `size^${k + 1}`}</Label>
        </group>
      ))}
      <Label position={[0, -2.5, 0]} size={0.12} color={INK}>{`${P.nonzero} of 8 weights non-zero · training error ${f1(P.train)} · validation error ${f1(P.val)}`}</Label>
    </group>
  );
}
export const LassoMovie = () => (
  <Pick<LamL> label="L1 strength" init="0" dur={3} caption={(k) => `Lasso: λ = ${G.LASSO.paths[Number(k)].l}`}
    items={G.LASSO.paths.map((p, k) => [String(k) as LamL, `λ = ${p.l}`] as [LamL, string])} render={(k) => <LassoScene i={Number(k)} />} />
);

/* ================= 10: early stopping ================= */
function EarlyScene() {
  const t = useSceneTime(), u = seg(t, 0.3, 5.0), E = G.EARLY;
  const sq = (e: number) => Math.sqrt(e / E.EPOCHS);
  const upTo = Math.floor(Math.pow(u, 2) * (E.curve.length - 1));
  const cur = E.curve[upTo];
  const CB: Box = { x0: 0.3, y0: -1.7, w: 4.6, h: 3.4, xr: [0, 1], yr: [0, 30] };
  const th = E.snaps[cur.epoch] ?? E.snaps[0];
  const f = (s: number) => th.reduce((a, w, k) => a + w * ((s - 115) / 55) ** k, 0);
  const xs = Array.from({ length: 70 }, (_, k) => 42 + (k / 69) * 156);
  const stopped = cur.epoch >= E.best.epoch + 200;
  return (
    <group>
      <Frame b={B} title={`the model at epoch ${cur.epoch}`} xl="size (m²)" yl="price" />
      <Ticks b={B} />
      {LTRAIN.map((h) => <Dot key={h.id} p={at(B, h.size, h.price, 0.05)} />)}
      {LVAL.map((h) => <Dot key={h.id} p={at(B, h.size, h.price, 0.05)} c={AMB} r={0.09} />)}
      <Line points={xs.map((x) => at(B, x, f(x), 0.04))} color={RED} lineWidth={3} />
      <Frame b={{ ...CB, x0: CB.x0 + 0.5, w: CB.w - 0.5 }} title="error per epoch (square-root axis)" xl="epochs →" yl="RMSE" />
      <Line points={E.curve.slice(0, upTo + 1).map((c) => at({ ...CB, x0: CB.x0 + 0.5, w: CB.w - 0.5 }, sq(c.epoch), c.train, 0.05))} color={BLUE} lineWidth={2.6} />
      <Line points={E.curve.slice(0, upTo + 1).map((c) => at({ ...CB, x0: CB.x0 + 0.5, w: CB.w - 0.5 }, sq(c.epoch), c.val, 0.05))} color={RED} lineWidth={2.6} />
      <Dot p={at({ ...CB, x0: CB.x0 + 0.5, w: CB.w - 0.5 }, sq(E.best.epoch), E.best.val, 0.1)} c={GRN} r={0.1} />
      {[0, 500, 2000, 4000].map((e) => <Label key={e} position={[at({ ...CB, x0: CB.x0 + 0.5, w: CB.w - 0.5 }, sq(e), 0)[0], CB.y0 - 0.28, 0]} size={0.085} color={GREY}>{String(e)}</Label>)}
      <Label position={[at({ ...CB, x0: CB.x0 + 0.5, w: CB.w - 0.5 }, sq(E.best.epoch), E.best.val)[0] + 0.1, at(CB, 0, E.best.val)[1] + 0.35, 0]} size={0.09} color={GRN} anchorX="left">{`stop at epoch ${E.best.epoch}: validation ${f1(E.best.val)}`}</Label>
      <Label position={[2.6, 2.1, 0]} size={0.1} color={stopped ? RED : INK}>{`train ${f1(cur.train)} · validation ${f1(cur.val)}${stopped ? ' (rising: too late)' : ''}`}</Label>
      {u > 0.98 && <Label position={[-1.0, -2.45, 0]} size={0.11} color={INK}>{`training on keeps lowering train error to ${f1(E.last.train)} while validation drifts up to ${f1(E.last.val)}`}</Label>}
    </group>
  );
}
export const EarlyStopMovie = () => <Plain dur={6} cap="Early stopping: stop when validation error turns up"><EarlyScene /></Plain>;

/* ================= 11: cross-validation variants ================= */
function CvScene({ k }: { k: G.CvKind }) {
  const t = useSceneTime(), a = seg(t, 0.2, 2.2), S = G.CV[k];
  const ids = G.CV_POOL, n = S.folds.length, x0 = -4.7, cw = 0.255, RH = Math.min(0.5, 3.0 / n);
  const mxScore = Math.max(...S.folds.map((f) => f.score));
  return (
    <group>
      <Label position={[x0 + (ids.length * cw) / 2 - cw / 2, 2.35, 0]} size={0.1} color={GREY}>{'the 20 houses in order (1 square each): blue = train, amber = validation'}</Label>
      {S.folds.map((f, r) => {
        const y = 1.85 - r * RH;
        return r / n <= a ? (
          <group key={r}>
            {ids.map((id, c) => <Rect key={id} x={x0 + c * cw} y={y} w={cw * 0.88} h={RH * 0.7} c={f.val.includes(id) ? '#fbbf24' : '#93c5fd'} z={0} />)}
            <Rect x={x0 + ids.length * cw + 0.5 + (f.score / mxScore) * 0.5} y={y} w={(f.score / mxScore) * 1.0} h={RH * 0.6} c="#fca5a5" z={0} />
            {RH > 0.2 && <Label position={[x0 + ids.length * cw + 0.45, y, 0.02]} size={0.1} color={INK} anchorX="right">{f1(f.score)}</Label>}
          </group>
        ) : null;
      })}
      <Label position={[0, -2.3, 0]} size={0.12} color={INK}>{`${S.folds.length} scores: mean ${f1(S.mean)}, spread (sd) ${f1(S.sd)}, from ${f1(S.min)} to ${f1(S.max)}`}</Label>
      <Label position={[0, -2.65, 0]} size={0.1} color={GREY}>{k === 'holdout' ? 'six different random hold-outs of 4 houses: one split can say 4.7 or 10.5' : k === 'kfold' ? '5 folds of 4 houses: each house is validated exactly once' : k === 'stratified' ? 'folds spread cheap and dear houses evenly (grouped by price rank)' : k === 'loo' ? '20 fits, each leaving one house out: almost no bias, but costly and noisy per fold' : 'training always comes before validation (expanding window): no peeking at the future'}</Label>
    </group>
  );
}
type CvPick = G.CvKind;
export const CvMovie = () => (
  <Pick<CvPick> label="Validation scheme" init="kfold" dur={3.6} caption={(k) => ({ holdout: 'Hold-out: one split, noisy', kfold: 'k-fold: every house validated once', stratified: 'Stratified k-fold', loo: 'Leave-one-out', time: 'Time-series split' })[k]}
    items={[['holdout', 'hold-out'], ['kfold', 'k-fold'], ['stratified', 'stratified'], ['loo', 'leave-one-out'], ['time', 'time-series']]} render={(k) => <CvScene k={k} />} />
);

/* ================= 12: diagnose and fix ================= */
function DiagScene() {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 2.0)), mx = Math.max(...G.DIAG.map((d) => d.val));
  const names = ['underfit (degree 0)', 'good (degree 1)', 'fine (degree 3)', 'overfit (degree 8)'];
  const note = ['both high', 'both low, close', 'both low, close', 'train low, validation high'];
  return (
    <group>
      <Label position={[0, 2.45, 0]} size={0.13} color={INK}>read the two errors together</Label>
      {G.DIAG.map((d, k) => (
        <group key={d.d}>
          <Bar3 x={-4.0 + k * 2.6 - 0.35} y0={-1.3} h={(d.train / mx) * 3.1 * a} w={0.6} color="#93c5fd" top={f1(d.train)} />
          <Bar3 x={-4.0 + k * 2.6 + 0.35} y0={-1.3} h={(d.val / mx) * 3.1 * a} w={0.6} color="#fcd34d" top={f1(d.val)} />
          <Label position={[-4.0 + k * 2.6, -1.6, 0]} size={0.1} color={INK}>{names[k]}</Label>
          <Label position={[-4.0 + k * 2.6, -1.85, 0]} size={0.09} color={k === 0 || k === 3 ? RED : GRN}>{note[k]}</Label>
        </group>
      ))}
      <Label position={[-4.9, 2.1, 0]} size={0.1} color={BLUE} anchorX="left">blue: training error</Label>
      <Label position={[-4.9, 1.85, 0]} size={0.1} color={AMB} anchorX="left">amber: validation error</Label>
      <Label position={[0, -2.45, 0]} size={0.11} color={INK}>high bias → make the model richer. high variance → more data, simpler model or regularisation.</Label>
    </group>
  );
}
export const DiagMovie = () => <Plain dur={3.8} cap="Diagnose with the gap between training and validation error"><DiagScene /></Plain>;
void PUR; void lerp;
