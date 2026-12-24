/**
 * Time-series forecasting as ONE continuous story (tsStoryData.ts), same pattern as BoostStory:
 *  Story phase 0 the series drawn point by point, phase 1 the time split; then LeakMovie (random vs time split), DecompMovie,
 *  DiffMovie, AcfMovie, BaselineMovie, SesMovie, HwMovie, ArMovie, MlMovie, WalkMovie, HorizonMovie, MetricsMovie.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Frame, Pills, mx, my, type Box } from './ml1Plot';
import {
  ACFS, ALPHAS, AR, AR_ORDERS, BAND, BASE_ERR, BASE_KINDS, BOOST, DECOMP, FC_BASE, FEAT_ROWS, HOLIDAY_T, HORIZONS, HW, HW_PARAMS, HZ, LEAK, LIN, M, MAXLAG,
  METRICS, METRIC_KINDS, MONTHS, N, NTEST, NTRAIN, SERIES_KINDS, SERIES_OF, SES, STAT, TEST, WF, WF_H, Y, labelOf, monthOf, MASE_SCALE_VALUE, EXAMPLE, BEST_BY,
  type BaseKind, type MetricKind, type MlKind, type SeriesKind,
} from './tsStoryData';

const INK = '#0f172a', ORG = '#ea580c', BLU = '#2563eb', RED = '#dc2626', GRN = '#16a34a', VIO = '#7c3aed', AMB = '#d97706', GRY = '#64748b';
const S: Box = { x0: -4.8, y0: -1.7, w: 9.4, h: 3.3, xr: [-0.5, 47.5], yr: [60, 200] };
const SL: Box = { ...S, w: 6.4 };
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);

const Head = ({ lines, p = [-4.8, 2.35, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Dot = ({ p, c = '#334155', r = 0.065, s = 1 }: { p: Vec3; c?: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={c} /></mesh>
);
/** a plot frame with year ticks (and a value axis) */
function Plot({ b = S, title, yr = [80, 120, 160], xt = [0, 12, 24, 36], yFmt = (v: number) => String(v) }: { b?: Box; title?: string; yr?: number[]; xt?: number[]; yFmt?: (v: number) => string }) {
  return (
    <Frame b={b} title={title}>
      {xt.map((t) => <Label key={t} position={[mx(b, t), b.y0 - 0.2, 0]} size={0.1} color="#64748b">{`Y${t / 12 + 1}`}</Label>)}
      {yr.map((v) => <Label key={v} position={[b.x0 - 0.1, my(b, v), 0]} size={0.1} color="#64748b" anchorX="right">{yFmt(v)}</Label>)}
    </Frame>
  );
}
const seriesPts = (b: Box, from: number, to: number, f: (t: number) => number = (t) => Y[t], z = 0.04): Vec3[] => Array.from({ length: to - from + 1 }, (_, i) => at(b, from + i, f(from + i), z));
const Dots = ({ b, from = 0, to = N - 1, testFrom = NTRAIN, f = (t: number) => Y[t] }: { b: Box; from?: number; to?: number; testFrom?: number; f?: (t: number) => number }) => (
  <>{Array.from({ length: to - from + 1 }, (_, i) => from + i).map((t) => <Dot key={t} p={at(b, t, f(t), 0.06)} c={t >= testFrom ? AMB : '#334155'} />)}</>
);

/* ------------------------------------------------------------------ the main story: phase 0 (the series), phase 1 (the time split) */
const CAPS = ['48 months of sales, drawn one point at a time', 'Split by time: the past to learn, the future to test'];
const DUR = [8.5, 5];
const cardP = (k: number): Vec3 => [-4.3 + k * 1.2, 2.1, 0];

function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const cnt = phase === 0 ? seg(t, 1.0, 7.0) * (N + 0.99) : N;
  const done = phase === 0 ? seg(t, 7.0, 8.0) : 1;
  const sp = phase === 1 ? ease(seg(t, 0.5, 2.2)) : 0;
  return (
    <group>
      <Plot title={phase === 1 ? 'monthly sales' : undefined} />
      {phase === 0 && Array.from({ length: 8 }, (_, k) => {
        const local = seg(cnt - k, 0, 1), shown = ease(seg(t, 0.2 + k * 0.08, 0.9 + k * 0.08));
        return local < 0.05 ? (
          <group key={k} position={cardP(k)} scale={shown}>
            <mesh><boxGeometry args={[1.05, 0.42, 0.1]} /><meshStandardMaterial color="#e0f2fe" /><Edges color="#0369a1" /></mesh>
            <Label position={[0, 0.07, 0.08]} size={0.1} color={INK}>{labelOf(k)}</Label>
            <Label position={[0, -0.09, 0.08]} size={0.1} color={BLU}>{f1(Y[k])}</Label>
          </group>
        ) : null;
      })}
      {Array.from({ length: N }, (_, k) => {
        const local = seg(cnt - k, 0, 1);
        if (local <= 0) return null;
        const target = at(S, k, Y[k], 0.06);
        const p = k < 8 ? mix(cardP(k), target, ease(local)) : target;
        const isTest = phase === 1 && k >= NTRAIN && sp > 0.3;
        return <Dot key={k} p={p} c={isTest ? AMB : '#334155'} s={k < 8 ? 1 : ease(local)} />;
      })}
      {phase === 0 && cnt > 1.5 && <Line points={seriesPts(S, 0, Math.min(N - 1, Math.floor(cnt) - 1))} color="#94a3b8" lineWidth={1.2} />}
      {phase === 0 && done > 0.2 && <>
        <Line points={seriesPts(S, 6, N - 7, (q) => DECOMP.trend[q] as number, 0.05)} color={VIO} lineWidth={3} />
        <Label position={[at(S, 38, 100)[0], at(S, 38, 100)[1], 0.05]} size={0.11} color={VIO}>slow rise: trend</Label>
        <Label position={[at(S, 4.5, 150)[0], at(S, 4.5, 150)[1] + 0.35, 0.05]} size={0.11} color={GRN}>{`summer high, winter low: yearly season`}</Label>
        <mesh position={at(S, HOLIDAY_T, Y[HOLIDAY_T] + 8, 0.08)}><octahedronGeometry args={[0.12]} /><meshStandardMaterial color={RED} /></mesh>
        <Label position={[at(S, HOLIDAY_T, 0)[0] + 0.9, at(S, 0, Y[HOLIDAY_T] + 12)[1], 0.05]} size={0.11} color={RED}>one holiday spike</Label>
        <Head lines={[[`${N} months, ${MONTHS[0]} Y1 to ${MONTHS[11]} Y4: from ${f1(Math.min(...Y))} to ${f1(Math.max(...Y))} units`, INK]]} />
      </>}
      {phase === 1 && <>
        <mesh position={[(at(S, NTRAIN - 0.5, 0)[0] + at(S, N - 0.5, 0)[0]) / 2, S.y0 + S.h / 2, -0.02]} scale={[sp, 1, 1]}>
          <planeGeometry args={[at(S, N - 0.5, 0)[0] - at(S, NTRAIN - 0.5, 0)[0], S.h]} /><meshBasicMaterial color="#fef3c7" />
        </mesh>
        <Line points={[at(S, NTRAIN - 0.5, 60, 0.05), at(S, NTRAIN - 0.5, 200, 0.05)]} color={INK} lineWidth={1.6} dashed dashSize={0.08} gapSize={0.06} />
        {sp > 0.6 && <>
          <Head lines={[[`train: the first ${NTRAIN} months (3 years), used to build every forecast`, '#334155'], [`test: the last ${NTEST} months (year 4), never touched while building`, AMB]]} />
          <Line points={[[at(S, 0, 0)[0], S.y0 - 0.42, 0], [at(S, NTRAIN - 0.5, 0)[0], S.y0 - 0.42, 0]]} color="#334155" lineWidth={2} />
          <Line points={[[at(S, NTRAIN - 0.5, 0)[0], S.y0 - 0.42, 0], [at(S, N - 1, 0)[0], S.y0 - 0.42, 0]]} color={AMB} lineWidth={2} />
          <Label position={[at(S, 18, 0)[0], S.y0 - 0.58, 0]} size={0.11} color="#334155">time goes this way, so we cut at a date</Label>
        </>}
      </>}
    </group>
  );
}
export function TsStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ------------------------------------------------------------------ leakage: random split vs time split */
function LeakScene({ kind }: { kind: 'random' | 'time' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.8));
  const rows = kind === 'random' ? LEAK.randRows : LEAK.timeRows;
  const testSet = new Set(rows.map((q) => q.t));
  return (
    <group>
      <Plot />
      {Y.map((v, k) => <Dot key={k} p={at(S, k, v, 0.06)} c={testSet.has(k) ? AMB : '#334155'} r={testSet.has(k) ? 0.085 : 0.06} />)}
      {rows.map((q) => {
        const a = q.lo >= 0 ? q.lo : q.hi, b = q.hi >= 0 ? q.hi : q.lo;
        return (
          <group key={q.t}>
            <Line points={[at(S, a, Y[a], 0.05), at(S, b, Y[b], 0.05)]} color="#94a3b8" lineWidth={1} dashed dashSize={0.06} gapSize={0.05} />
            <Line points={[at(S, q.t, q.actual, 0.07), at(S, q.t, lerp(q.actual, q.pred, g), 0.07)]} color={RED} lineWidth={1.8} />
            <mesh position={at(S, q.t, lerp(q.actual, q.pred, g), 0.09)}><octahedronGeometry args={[0.07]} /><meshStandardMaterial color={VIO} /></mesh>
          </group>
        );
      })}
      <Head lines={kind === 'random'
        ? [[`random split: ${rows.length} random months held out, each guessed from its neighbours on BOTH sides`, INK], [`${LEAK.peeks} of ${rows.length} test months have a training month after them. Mean error ${f1(LEAK.randMae)}`, RED]]
        : [[`time split: the last ${rows.length} months held out, guessed from the past only (flat after the last training month)`, INK], [`no peeking at the future. Mean error ${f1(LEAK.timeMae)}`, GRN]]} />
      <Label position={[-4.8, -2.2, 0]} size={0.1} color="#475569" anchorX="left">amber = held-out months, dashed = the two neighbours used, violet = the guess, red = the error</Label>
    </group>
  );
}
export function TsLeakMovie() {
  const [k, setK] = useState<'random' | 'time'>('random');
  return (
    <Movie3D key={k} duration={2.2} once onEnd={nextOnEnd(k, startFirst<typeof k>(['random', 'time'], 'random'), setK)} camera={[0, 0, 10.6]} caption={() => (k === 'random' ? 'Random split: the future leaks into training' : 'Time split: only the past is available')}
      controls={<Pills label="Split" opts={['random', 'time'] as const} value={k} set={setK} name={(v) => (v === 'random' ? 'random split' : 'time split')} />}>
      <LeakScene kind={k} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ decomposition pulled into three stacked panels */
const PT: Box = { x0: -4.8, y0: 0.75, w: 6.4, h: 1.5, xr: [-0.5, 47.5], yr: [60, 200] };
const PTR: Box = { ...PT, y0: -0.05, h: 0.65, yr: [90, 190] };
const PSE: Box = { ...PT, y0: -0.85, h: 0.65, yr: [-30, 30] };
const PRE: Box = { ...PT, y0: -1.65, h: 0.65, yr: [-30, 30] };
function DecompScene() {
  const t = useSceneTime(), u = ease(seg(t, 1.0, 5.0));
  const valid = Array.from({ length: N - 12 }, (_, i) => i + 6);
  const line = (bx: Box, start: (q: number) => number, end: (q: number) => number, color: string) =>
    <Line points={valid.map((q) => mix(at(PT, q, start(q), 0.05), at(bx, q, end(q), 0.05), u))} color={color} lineWidth={2.4} />;
  return (
    <group>
      <Plot b={PT} yr={[80, 160]} />
      {u > 0.02 && <><Frame b={PTR} /><Frame b={PSE} /><Frame b={PRE} />
        <Label position={[PTR.x0 + 0.05, PTR.y0 + PTR.h - 0.12, 0.05]} size={0.09} color={VIO} anchorX="left">trend</Label>
        <Label position={[PSE.x0 + 0.05, PSE.y0 + PSE.h - 0.12, 0.05]} size={0.09} color={GRN} anchorX="left">season</Label>
        <Label position={[PRE.x0 + 0.05, PRE.y0 + PRE.h - 0.12, 0.05]} size={0.09} color={RED} anchorX="left">what is left (residual)</Label>
      </>}
      <Line points={valid.map((q) => at(PT, q, Y[q], 0.04))} color="#94a3b8" lineWidth={1.4} />
      {line(PTR, (q) => DECOMP.trend[q] as number, (q) => DECOMP.trend[q] as number, VIO)}
      {line(PSE, (q) => (DECOMP.trend[q] as number) + DECOMP.season[monthOf(q)], (q) => DECOMP.season[monthOf(q)], GRN)}
      {line(PRE, (q) => Y[q], (q) => DECOMP.resid[q] as number, RED)}
      <Head lines={[['sales = trend + season + residual (each part pulled out of the series)', INK]]} p={[-4.8, 2.6, 0]} />
      {u > 0.9 && <group position={[1.9, 0.25, 0]}>
        {[[`trend: +${f2(DECOMP.slope)} units per month`, VIO], [`season: ${MONTHS[DECOMP.peak]} highest, ${MONTHS[DECOMP.low]} lowest`, GRN], [`season swing: ${f1(DECOMP.seasonRange)} units`, GRN], [`residual spread (RMS): ${f1(DECOMP.residSd)}`, RED], [`biggest residual: ${labelOf(DECOMP.spike.t)}, ${DECOMP.spike.v > 0 ? '+' : ''}${f1(DECOMP.spike.v)} (the holiday)`, RED]].map(([txt, c], i) => <Label key={i} position={[0, 1.3 - i * 0.4, 0]} size={0.1} color={c} anchorX="left">{txt}</Label>)}
      </group>}
    </group>
  );
}
export function TsDecompMovie() {
  return <Movie3D duration={7} once camera={[0, 0, 10.6]} caption={() => 'Pulling the series apart into trend, season and residual'}><DecompScene /></Movie3D>;
}

/* ------------------------------------------------------------------ stationarity: differencing */
const kindFrom: Record<SeriesKind, number> = { raw: 0, diff1: 1, diff12: 12 };
const kindName: Record<SeriesKind, string> = { raw: 'raw series', diff1: 'month-to-month change', diff12: 'change from the same month last year' };
const kindBox = (k: SeriesKind): Box => {
  const v = SERIES_OF[k], lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo) * 0.12;
  return k === 'raw' ? S : { ...S, yr: [lo - pad, hi + pad] };
};
function DiffScene({ kind }: { kind: SeriesKind }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 2.0));
  const b = kindBox(kind), vals = SERIES_OF[kind], from = kindFrom[kind];
  const pts = vals.map((v, i) => mix(at(S, from + i, Y[from + i], 0.05), at(b, from + i, v, 0.05), u));
  const half = Math.floor(vals.length / 2), [m1, m2] = STAT[kind];
  const mxL = at(b, from + half, 0)[0];
  const ticks = kind === 'raw' ? [80, 120, 160] : [Math.round(b.yr[0] / 10) * 10 + 10, 0, Math.round(b.yr[1] / 10) * 10 - 10].filter((v) => v > b.yr[0] && v < b.yr[1]);
  return (
    <group>
      <Plot b={b} yr={ticks} />
      {kind !== 'raw' && <Line points={[at(b, -0.5, 0, 0.03), at(b, 47.5, 0, 0.03)]} color="#94a3b8" lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />}
      <Line points={pts} color={BLU} lineWidth={2.2} />
      {pts.map((p, i) => <Dot key={i} p={p} c={BLU} r={0.05} />)}
      {u > 0.95 && <>
        <Line points={[[at(b, from, 0)[0], my(b, m1), 0.06], [mxL, my(b, m1), 0.06]]} color={ORG} lineWidth={3} />
        <Line points={[[mxL, my(b, m2), 0.06], [at(b, 47, 0)[0], my(b, m2), 0.06]]} color={RED} lineWidth={3} />
      </>}
      <Head lines={[[kindName[kind], INK], [u > 0.95 ? `average of the first half ${f1(m1)}, second half ${f1(m2)}` : '…', kind === 'raw' ? RED : GRN],
        [kind === 'raw' ? 'the average drifts up: not stationary' : kind === 'diff1' ? 'the drift is gone, but the yearly wave remains' : 'drift and wave both removed: roughly stationary', kind === 'raw' ? RED : GRN]]} />
    </group>
  );
}
export function TsDiffMovie() {
  const [k, setK] = useState<SeriesKind>('diff1');
  return (
    <Movie3D key={k} duration={2.4} once onEnd={nextOnEnd(k, startFirst<typeof k>(SERIES_KINDS, 'diff1'), setK)} camera={[0, 0, 10.6]} caption={() => `Differencing: ${kindName[k]}`}
      controls={<Pills label="Series" opts={SERIES_KINDS} value={k} set={setK} name={(v) => (v === 'raw' ? 'raw' : v === 'diff1' ? 'difference 1' : 'difference 12')} />}>
      <DiffScene kind={k} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ the ACF */
const AB: Box = { x0: -4.8, y0: -1.7, w: 9.4, h: 3.3, xr: [0, MAXLAG + 1], yr: [-1, 1] };
function AcfScene({ kind }: { kind: SeriesKind }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.6));
  const a = ACFS[kind], band = BAND(kind), z = my(AB, 0);
  return (
    <group>
      <Frame b={AB}>
        {[-1, -0.5, 0, 0.5, 1].map((v) => <Label key={v} position={[AB.x0 - 0.1, my(AB, v), 0]} size={0.09} color="#64748b" anchorX="right">{v.toFixed(1)}</Label>)}
        {[1, 6, 12, 18, 24].map((l) => <Label key={l} position={[mx(AB, l), AB.y0 - 0.2, 0]} size={0.1} color="#64748b">{String(l)}</Label>)}
        <Label position={[AB.x0 + AB.w / 2, AB.y0 - 0.45, 0]} size={0.11} color="#475569">lag (months back)</Label>
      </Frame>
      <Line points={[[AB.x0, z, 0.03], [AB.x0 + AB.w, z, 0.03]]} color="#94a3b8" lineWidth={1} />
      {[band, -band].map((v) => <Line key={v} points={[[AB.x0, my(AB, v), 0.03], [AB.x0 + AB.w, my(AB, v), 0.03]]} color={GRY} lineWidth={1} dashed dashSize={0.07} gapSize={0.06} />)}
      {a.map((r, i) => {
        const lag = i + 1, h = (my(AB, r) - z) * g, out = Math.abs(r) > band, hot = lag === 12;
        return (
          <group key={lag}>
            <mesh position={[mx(AB, lag), z + h / 2, 0.02]}><boxGeometry args={[0.2, Math.max(0.01, Math.abs(h)), 0.15]} /><meshStandardMaterial color={hot ? ORG : out ? BLU : '#cbd5e1'} /></mesh>
            {(hot || lag === 1 || lag === 6 || lag === 24) && <Label position={[mx(AB, lag), z + h + (r >= 0 ? 0.14 : -0.14), 0.1]} size={0.09} color={INK}>{r.toFixed(2)}</Label>}
          </group>
        );
      })}
      <Head lines={[[`autocorrelation of the ${kindName[kind]}, lags 1 to ${MAXLAG}`, INK],
        [kind === 'raw' ? `lag 1 = ${f2(a[0])}, then a slow fade: the trend makes neighbours look alike` : kind === 'diff1' ? `lag 12 = ${f2(a[11])}, lag 6 = ${f2(a[5])}: the yearly wave is the strongest signal left` : `lag 1 = ${f2(a[0])}, lag 12 = ${f2(a[11])}: little structure left`, kind === 'diff1' ? ORG : INK],
        [`grey dashed lines: ±${f2(band)}, about what pure noise would stay inside`, '#475569']]} />
    </group>
  );
}
export function TsAcfMovie() {
  const [k, setK] = useState<SeriesKind>('diff1');
  return (
    <Movie3D key={k} duration={2.2} once onEnd={nextOnEnd(k, startFirst<typeof k>(SERIES_KINDS, 'diff1'), setK)} camera={[0, 0, 10.6]} caption={() => `Autocorrelation of the ${kindName[k]}`}
      controls={<Pills label="Series" opts={SERIES_KINDS} value={k} set={setK} name={(v) => (v === 'raw' ? 'raw' : v === 'diff1' ? 'difference 1' : 'difference 12')} />}>
      <AcfScene kind={k} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ baselines */
const baseName: Record<BaseKind, string> = { naive: 'naive: repeat the last value', snaive: 'seasonal naive: same month last year', ma: 'moving average of the last 12 months' };
const COL: Record<string, string> = { naive: GRY, snaive: GRN, ma: BLU, ses: ORG, hw: VIO, ar: RED, lin: BLU, boost: VIO };
function ForecastLayer({ fc, color, g = 1, sticks = true, b = S }: { fc: number[]; color: string; g?: number; sticks?: boolean; b?: Box }) {
  return (
    <>
      <Line points={fc.map((v, i) => at(b, NTRAIN + i, lerp(Y[NTRAIN - 1], v, g * 0 + g), 0.06))} color={color} lineWidth={2.6} />
      {sticks && TEST.map((v, i) => <Line key={i} points={[at(b, NTRAIN + i, v, 0.07), at(b, NTRAIN + i, lerp(v, fc[i], g), 0.07)]} color={RED} lineWidth={1.6} />)}
    </>
  );
}
function BaseScene({ kind }: { kind: BaseKind }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.8));
  const fc = FC_BASE[kind];
  return (
    <group>
      <Plot /><Dots b={S} />
      <Line points={seriesPts(S, 0, NTRAIN - 1)} color="#94a3b8" lineWidth={1.2} />
      <ForecastLayer fc={fc} color={COL[kind]} g={g} />
      <Head lines={[[baseName[kind], INK], [`mean absolute error on the ${NTEST} test months: ${f1(BASE_ERR[kind])} units`, RED],
        [`the three baselines: naive ${f1(BASE_ERR.naive)}, seasonal naive ${f1(BASE_ERR.snaive)}, moving average ${f1(BASE_ERR.ma)}`, '#475569']]} />
    </group>
  );
}
export function TsBaselineMovie() {
  const [k, setK] = useState<BaseKind>('naive');
  return (
    <Movie3D key={k} duration={2.2} once onEnd={nextOnEnd(k, startFirst<typeof k>(BASE_KINDS, 'naive'), setK)} camera={[0, 0, 10.6]} caption={() => `Baseline: ${baseName[k]}`}
      controls={<Pills label="Baseline" opts={BASE_KINDS} value={k} set={setK} name={(v) => (v === 'naive' ? 'naive' : v === 'snaive' ? 'seasonal naive' : 'moving average')} />}>
      <BaseScene kind={k} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ simple exponential smoothing */
function SesScene({ ai }: { ai: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.6)), s = SES[ai];
  const n = Math.max(2, Math.floor(g * NTRAIN));
  return (
    <group>
      <Plot /><Dots b={S} />
      <Line points={seriesPts(S, 0, n - 1, (q) => s.level[q], 0.07)} color={ORG} lineWidth={3} />
      {g > 0.9 && <ForecastLayer fc={s.fc} color={ORG} />}
      <Head lines={[[`simple smoothing, α = ${s.a}: new level = α · latest + (1 − α) · old level`, INK],
        [`the latest month carries weight ${s.a}, last month ${f2(s.a * (1 - s.a))}, the one before ${f2(s.a * (1 - s.a) ** 2)}…`, ORG],
        [`flat forecast ${f1(s.last)} for every future month, test error ${f1(s.err)}`, RED]]} />
      <Label position={[-4.8, -2.2, 0]} size={0.1} color="#475569" anchorX="left">orange line = the smoothed level; it has no trend and no season, so the forecast is flat</Label>
    </group>
  );
}
export function TsSesMovie() {
  const [a, setA] = useState<number>(ALPHAS[1]);
  const ai = ALPHAS.indexOf(a as 0.3);
  return (
    <Movie3D key={ai} duration={2.2} once onEnd={nextOnEnd<number>(a, startFirst<number>([...ALPHAS], ALPHAS[1]), setA)} camera={[0, 0, 10.6]} caption={() => `Simple exponential smoothing, α = ${a}`}
      controls={<Pills label="Smoothing weight" opts={ALPHAS} value={a as 0.3} set={setA} name={(v) => `α = ${v}`} />}>
      <SesScene ai={ai} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ Holt-Winters, updated step by step */
const BS: Box = { x0: 2.2, y0: -1.7, w: 2.6, h: 3.0, xr: [0, M], yr: [-35, 35] };
function HwScene() {
  const t = useSceneTime(), prog = seg(t, 0.4, 7.2);
  const c = Math.min(NTRAIN - 1, HW.run.start + Math.floor(prog * (NTRAIN - HW.run.start + 0.99)));
  const fcIn = ease(seg(t, 7.6, 9.0));
  const lv = HW.run.level[c], tr = HW.run.trend[c], se = HW.run.season[c];
  return (
    <group>
      <Plot b={SL} />
      <Dots b={SL} to={NTRAIN - 1} />
      <Line points={seriesPts(SL, HW.run.start, c, (q) => HW.run.fitted[q], 0.07)} color={VIO} lineWidth={2.4} />
      <Dot p={at(SL, c, lv, 0.1)} c={GRN} r={0.1} />
      <Line points={[at(SL, c, lv, 0.1), at(SL, c + 3, lv + 3 * tr, 0.1)]} color={GRN} lineWidth={3} />
      <Frame b={BS} title="the 12 season values">
        {MONTHS.map((m, i) => <Label key={m} position={[mx(BS, i + 0.5), BS.y0 - 0.17, 0]} size={0.07} color="#64748b">{m.slice(0, 1)}</Label>)}
      </Frame>
      <Line points={[[BS.x0, my(BS, 0), 0.03], [BS.x0 + BS.w, my(BS, 0), 0.03]]} color="#94a3b8" lineWidth={1} />
      {se.map((v, i) => {
        const h = my(BS, v) - my(BS, 0);
        return <mesh key={i} position={[mx(BS, i + 0.5), my(BS, 0) + h / 2, 0.02]}><boxGeometry args={[0.15, Math.max(0.01, Math.abs(h)), 0.1]} /><meshStandardMaterial color={i === monthOf(c) ? ORG : '#86efac'} /></mesh>;
      })}
      {fcIn > 0 && <ForecastLayer fc={HW.fc} color={VIO} g={fcIn} b={SL} />}
      {fcIn > 0 && TEST.map((v, i) => <Dot key={i} p={at(SL, NTRAIN + i, v, 0.06)} c={AMB} />)}
      <Head lines={[[`Holt-Winters, α = ${HW_PARAMS.a}, β = ${HW_PARAMS.b}, γ = ${HW_PARAMS.g}: after seeing ${labelOf(c)}`, INK],
        [`level ${f1(lv)} (green dot), trend +${f2(tr)} per month (green slope), season for ${MONTHS[monthOf(c)]}: ${se[monthOf(c)] >= 0 ? '+' : ''}${f1(se[monthOf(c)])}`, GRN],
        [fcIn > 0.8 ? `forecast = level + h · trend + season. Test error ${f1(HW.err)}` : 'forecast for month t+h = level + h · trend + the season value of that month', fcIn > 0.8 ? RED : '#475569']]} />
    </group>
  );
}
export function TsHwMovie() {
  return <Movie3D duration={10} once camera={[0, 0, 10.6]} caption={() => 'Holt-Winters updates level, trend and season every month'}><HwScene /></Movie3D>;
}

/* ------------------------------------------------------------------ AR on the seasonally differenced series */
const RA: Box = { x0: 1.1, y0: -1.7, w: 3.7, h: 1.4, xr: [0, 13], yr: [-1, 1] };
function ArScene({ pi }: { pi: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.6)), a = AR[pi];
  const z = my(RA, 0);
  return (
    <group>
      <Plot b={SL} /><Dots b={SL} />
      <Line points={seriesPts(SL, 0, NTRAIN - 1)} color="#94a3b8" lineWidth={1.2} />
      <ForecastLayer fc={a.fc} color={RED} g={g} b={SL} />
      <Frame b={RA} title="residual ACF, lags 1 to 12">
        {[1, 6, 12].map((l) => <Label key={l} position={[mx(RA, l), RA.y0 - 0.17, 0]} size={0.08} color="#64748b">{String(l)}</Label>)}
      </Frame>
      <Line points={[[RA.x0, z, 0.03], [RA.x0 + RA.w, z, 0.03]]} color="#94a3b8" lineWidth={1} />
      {[a.band, -a.band].map((v) => <Line key={v} points={[[RA.x0, my(RA, v), 0.03], [RA.x0 + RA.w, my(RA, v), 0.03]]} color={GRY} lineWidth={1} dashed dashSize={0.06} gapSize={0.05} />)}
      {a.residAcf.map((r, i) => {
        const h = (my(RA, r) - z) * g;
        return <mesh key={i} position={[mx(RA, i + 1), z + h / 2, 0.02]}><boxGeometry args={[0.18, Math.max(0.01, Math.abs(h)), 0.1]} /><meshStandardMaterial color={Math.abs(r) > a.band ? BLU : '#cbd5e1'} /></mesh>;
      })}
      <Head lines={[[`z(t) = sales(t) − sales(t − 12), modelled from its last ${a.p} value${a.p > 1 ? 's' : ''}, fitted by least squares on ${a.nRows} months`, INK],
        [`constant ${f2(a.coef[0])}, ${a.coef.slice(1).map((c, i) => `φ${i + 1} = ${f2(c)}`).join(', ')}`, RED],
        [`test error ${f1(a.err)}. Residual lags outside the grey band: ${a.residAcf.filter((r) => Math.abs(r) > a.band).length} of 12`, '#475569']]} />
    </group>
  );
}
export function TsArMovie() {
  const [p, setP] = useState<number>(2);
  return (
    <Movie3D key={p} duration={2.2} once onEnd={nextOnEnd(p, startFirst<typeof p>(AR_ORDERS, 2), setP)} camera={[0, 0, 10.6]} caption={() => `AR(${p}) on the yearly change`}
      controls={<Pills label="Lags used" opts={AR_ORDERS} value={p as 2} set={setP} name={(v) => `AR(${v})`} />}>
      <ArScene pi={AR_ORDERS.indexOf(p as 2)} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ the machine-learning approach */
const SM: Box = { ...S, x0: 0.4, w: 5.0 };
function MlScene({ kind }: { kind: MlKind }) {
  const t = useSceneTime(), g = ease(seg(t, 0.8, 2.4)), rowsIn = seg(t, 0.1, 0.8);
  const fc = kind === 'lin' ? LIN.fc : BOOST.fc, err = kind === 'lin' ? LIN.err : BOOST.err;
  const cols = [0, 0.85, 1.7, 2.55, 3.4], heads = ['month', 'last', '2 ago', 'yr ago', 'sales'];
  const rows = FEAT_ROWS.slice(0, 6);
  return (
    <group>
      <Plot b={SM} /><Dots b={SM} />
      <Line points={seriesPts(SM, 0, NTRAIN - 1)} color="#94a3b8" lineWidth={1.2} />
      <ForecastLayer fc={fc} color={COL[kind]} g={g} b={SM} />
      <group position={[-4.8, 1.85, 0]}>
        {heads.map((h, i) => <Label key={h} position={[cols[i], 0, 0]} size={0.1} color={i === 4 ? ORG : BLU} anchorX="left">{h}</Label>)}
        {rows.map((r, k) => (
          <group key={r.t} position={[0, -0.28 * (k + 1) * rowsIn, 0]}>
            {[MONTHS[r.month - 1], f1(r.lag1), f1(r.lag2), f1(r.lag12), f1(r.y)].map((v, i) => <Label key={i} position={[cols[i], 0, 0]} size={0.1} color={i === 4 ? ORG : INK} anchorX="left">{v}</Label>)}
          </group>
        ))}
      </group>
      <Head lines={[['each month becomes one row: month, the last values, the value a year ago → the sales to predict', INK]]} />
      <Label position={[-4.8, -2.55, 0]} size={0.11} color={COL[kind]} anchorX="left">{kind === 'lin' ? 'model: linear regression on these columns (+ month as sin and cos)' : `model: ${80} boosted stumps, target = this month − same month last year`}</Label>
      <Label position={[-4.8, -2.85, 0]} size={0.11} color={RED} anchorX="left">{`test error ${f1(err)}  (${kind === 'lin' ? 'predictions are fed back in as the next "last"' : 'trees cannot extrapolate a trend, so the trend is removed first'})`}</Label>
      <Label position={[-4.8, -3.15, 0]} size={0.1} color="#475569" anchorX="left">{`${FEAT_ROWS.length} training rows, the first 12 months only supply lags`}</Label>
      <Label position={[-4.8, -3.4, 0]} size={0.1} color="#475569" anchorX="left">{`for reference: seasonal naive ${f1(BASE_ERR.snaive)}, Holt-Winters ${f1(HW.err)}`}</Label>
    </group>
  );
}
export function TsMlMovie() {
  const [k, setK] = useState<MlKind>('lin');
  return (
    <Movie3D key={k} duration={3} once onEnd={nextOnEnd(k, startFirst<typeof k>(['lin', 'boost'], 'lin'), setK)} camera={[0, 0, 10.6]} caption={() => (k === 'lin' ? 'Lag features into a regression' : 'Lag features into gradient boosting')}
      controls={<Pills label="Model" opts={['lin', 'boost'] as const} value={k} set={setK} name={(v) => (v === 'lin' ? 'linear regression' : 'boosting')} />}>
      <MlScene kind={k} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ walk-forward validation */
const WB: Box = { x0: 2.2, y0: -1.7, w: 2.6, h: 3.0, xr: [0, WF.folds.length + 1], yr: [0, Math.max(...WF.folds.flatMap((f) => [f.hwErr, f.snErr])) * 1.1] };
function WalkScene() {
  const t = useSceneTime(), k = Math.min(WF.folds.length - 1, Math.floor(seg(t, 0.3, 9.0) * WF.folds.length)), f = WF.folds[k];
  const fin = t > 9.2;
  return (
    <group>
      <Plot b={SL} />
      {Y.map((v, i) => <Dot key={i} p={at(SL, i, v, 0.06)} c={i < f.origin ? '#334155' : i < f.origin + WF_H ? AMB : '#cbd5e1'} r={i >= f.origin && i < f.origin + WF_H ? 0.085 : 0.06} />)}
      <Line points={[[at(SL, 0, 0)[0], SL.y0 - 0.4, 0], [at(SL, f.origin - 0.5, 0)[0], SL.y0 - 0.4, 0]]} color={BLU} lineWidth={3} />
      <Line points={[[at(SL, f.origin - 0.5, 0)[0], SL.y0 - 0.4, 0], [at(SL, f.origin + WF_H - 0.5, 0)[0], SL.y0 - 0.4, 0]]} color={AMB} lineWidth={3} />
      <Label position={[at(SL, f.origin / 2, 0)[0], SL.y0 - 0.58, 0]} size={0.1} color={BLU}>{`train: first ${f.origin} months`}</Label>
      {f.hw.map((v, i) => <group key={i}>
        <mesh position={at(SL, f.origin + i, v, 0.1)}><octahedronGeometry args={[0.08]} /><meshStandardMaterial color={VIO} /></mesh>
        <Line points={[at(SL, f.origin + i, f.actual[i], 0.08), at(SL, f.origin + i, v, 0.08)]} color={RED} lineWidth={1.8} />
      </group>)}
      <Frame b={WB} title="error per fold">
        {WF.folds.map((_, i) => <Label key={i} position={[mx(WB, i + 1), WB.y0 - 0.17, 0]} size={0.08} color="#64748b">{String(i + 1)}</Label>)}
      </Frame>
      {WF.folds.slice(0, k + 1).map((q, i) => {
        const h1 = (q.hwErr / WB.yr[1]) * WB.h, h2 = (q.snErr / WB.yr[1]) * WB.h;
        return <group key={i}>
          <mesh position={[mx(WB, i + 1) - 0.1, WB.y0 + h1 / 2, 0.02]}><boxGeometry args={[0.17, h1, 0.1]} /><meshStandardMaterial color={VIO} /></mesh>
          <mesh position={[mx(WB, i + 1) + 0.1, WB.y0 + h2 / 2, 0.02]}><boxGeometry args={[0.17, h2, 0.1]} /><meshStandardMaterial color="#94a3b8" /></mesh>
        </group>;
      })}
      <Head lines={[[`fold ${k + 1} of ${WF.folds.length}: train on the first ${f.origin} months, forecast the next ${WF_H}`, INK],
        [`Holt-Winters error ${f1(f.hwErr)} (violet), seasonal naive ${f1(f.snErr)} (grey)`, VIO],
        [fin ? `average over ${WF.folds.length} folds: Holt-Winters ${f1(WF.hwMean)}, seasonal naive ${f1(WF.snMean)}. Worst fold: ${f1(WF.worst.hwErr)}` : 'the training window grows by 3 months each fold, and the test is always in the future', fin ? RED : '#475569']]} />
    </group>
  );
}
export function TsWalkMovie() {
  return <Movie3D duration={10.5} once camera={[0, 0, 10.6]} caption={() => 'Walk-forward validation: expanding window, always testing on the future'}><WalkScene /></Movie3D>;
}

/* ------------------------------------------------------------------ horizon and prediction intervals */
const HB: Box = { x0: -4.8, y0: -1.7, w: 6.4, h: 3.3, xr: [23.5, 47.5], yr: [100, 200] };
const EB: Box = { x0: 2.3, y0: -1.7, w: 2.5, h: 3.0, xr: [0, 13], yr: [0, Math.max(...HZ.sd) * 1.15] };
function HorizonScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 2.4)), band = ease(seg(t, 2.4, 4.2));
  return (
    <group>
      <Plot b={HB} xt={[24, 36]} yr={[120, 160, 190]} />
      <Line points={seriesPts(HB, 24, NTRAIN - 1)} color="#94a3b8" lineWidth={1.2} />
      {Array.from({ length: N - 24 }, (_, i) => 24 + i).map((q) => <Dot key={q} p={at(HB, q, Y[q], 0.06)} c={q >= NTRAIN ? AMB : '#334155'} />)}
      {HW.fc.map((f, i) => {
        const lo = lerp(f, HZ.lo[i], band), hi = lerp(f, HZ.hi[i], band);
        return <mesh key={i} position={[mx(HB, NTRAIN + i), (my(HB, lo) + my(HB, hi)) / 2, -0.005]}><boxGeometry args={[0.46, Math.max(0.01, my(HB, hi) - my(HB, lo)), 0.02]} /><meshBasicMaterial color="#ddd6fe" /></mesh>;
      })}
      <Line points={HW.fc.map((f, i) => at(HB, NTRAIN + i, lerp(Y[NTRAIN - 1], f, g), 0.07))} color={VIO} lineWidth={2.6} />
      <Frame b={EB} title="typical error by horizon">
        {HORIZONS.map((h) => <Label key={h} position={[mx(EB, h), EB.y0 - 0.17, 0]} size={0.07} color="#64748b">{String(h)}</Label>)}
        <Label position={[EB.x0 + EB.w / 2, EB.y0 - 0.4, 0]} size={0.09} color="#475569">months ahead</Label>
      </Frame>
      {HORIZONS.map((h) => {
        const hh = (HZ.sd[h - 1] / EB.yr[1]) * EB.h * g;
        return <mesh key={h} position={[mx(EB, h), EB.y0 + hh / 2, 0.02]}><boxGeometry args={[0.15, Math.max(0.01, hh), 0.1]} /><meshStandardMaterial color={h === 1 || h === 12 ? ORG : '#fdba74'} /></mesh>;
      })}
      <Head lines={[['forecast from the end of year 3, with an 80% interval that widens with the horizon', INK],
        [`typical error (RMS) grows from ${f1(HZ.sd[0])} at 1 month to ${f1(HZ.sd[11])} at 12 months (right, measured by rolling back)`, ORG],
        [band > 0.9 ? `interval = forecast ± ${f2(HZ.z)} × error: width ${f1(HZ.hi[0] - HZ.lo[0])} at month 1, ${f1(HZ.hi[11] - HZ.lo[11])} at month 12. ${HZ.covered} of ${NTEST} test months fall inside` : '…', band > 0.9 ? VIO : '#475569']]} />
    </group>
  );
}
export function TsHorizonMovie() {
  return <Movie3D duration={5.5} once camera={[0, 0, 10.6]} caption={() => 'Further ahead means less certain'}><HorizonScene /></Movie3D>;
}

/* ------------------------------------------------------------------ metrics */
const FORMULA: Record<MetricKind, string> = {
  MAE: 'average of |actual − forecast|, in sales units',
  RMSE: 'square root of the average squared error, big misses count extra',
  MAPE: 'average of |error| / actual, in percent; unusable near actual = 0',
  sMAPE: 'average of 2·|error| / (|actual| + |forecast|), in percent',
  MASE: `MAE divided by the last-year-repeat MAE on training (${f1(MASE_SCALE_VALUE)}); below 1 beats that rule`,
};
function MetricScene({ k }: { k: MetricKind }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.5));
  const mxv = Math.max(...METRICS.map((m) => m.v[k]));
  const unit = k === 'MAPE' || k === 'sMAPE' ? '%' : '';
  return (
    <group>
      <Label position={[0, 2.25, 0]} size={0.13} color={INK}>{`${k}: ${FORMULA[k]}`}</Label>
      {METRICS.map((m, i) => (
        <group key={m.id} position={[-3.9 + i * 1.6, 0, 0]}>
          <mesh position={[0, -1.5 + (m.v[k] / mxv) * 1.8 * g / 2, 0]}><boxGeometry args={[0.8, Math.max(0.02, (m.v[k] / mxv) * 1.8 * g), 0.3]} /><meshStandardMaterial color={m.name === BEST_BY(k) ? GRN : (COL[m.id] ?? GRY)} /></mesh>
          <Label position={[0, -1.5 + (m.v[k] / mxv) * 1.8 * g + 0.2, 0]} size={0.13} color={INK}>{`${f2(m.v[k])}${unit}`}</Label>
          <Label position={[0, -1.75, 0]} size={0.1} color={INK}>{m.name}</Label>
        </group>
      ))}
      <Label position={[0, 1.85, 0]} size={0.11} color={GRN}>{`lowest ${k}: ${BEST_BY(k)} (green)`}</Label>
      <Label position={[0, 1.5, 0]} size={0.1} color="#475569">{`one month by hand, ${EXAMPLE.label}: actual ${f1(EXAMPLE.a)}, Holt-Winters forecast ${f1(EXAMPLE.f)}, error ${f1(EXAMPLE.abs)} = ${f1(EXAMPLE.pct)}% of actual (sMAPE term ${f1(EXAMPLE.sym)}%)`}</Label>
      <Label position={[0, -2.15, 0]} size={0.1} color="#475569">all six methods scored on the same 12 held-out months</Label>
    </group>
  );
}
export function TsMetricsMovie() {
  const [k, setK] = useState<MetricKind>('MAE');
  return (
    <Movie3D key={k} duration={1.8} once onEnd={nextOnEnd(k, startFirst<typeof k>(METRIC_KINDS, 'MAE'), setK)} camera={[0, 0, 10.6]} caption={() => `${k} for six methods`}
      controls={<Pills label="Metric" opts={METRIC_KINDS} value={k} set={setK} />}>
      <MetricScene k={k} />
    </Movie3D>
  );
}

