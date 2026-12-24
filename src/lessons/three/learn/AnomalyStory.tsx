/**
 * Anomaly detection as ONE continuous story (anomalyStoryData.ts), like DbscanStory / GmmStory.
 *  0 200 card transactions → 1 they fly onto an hour / amount plot → 2 the three hidden kinds of odd (global, contextual,
 *  collective) are revealed, used only for scoring.
 * Plus stand-alone movies: one-feature rules, Euclidean vs Mahalanobis, Gaussian density, Isolation Forest cuts, forest
 * scores, Local Outlier Factor, one-class SVM and autoencoder, the contamination knob, evaluation under imbalance and a
 * method-by-anomaly-type comparison.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, Frame, Heat, mx, my, Pills, type Box } from './ml1Plot';
import {
  AP, AUTOENC, BUDGETS, byBudget, CTX_FOCUS, EUC_RADIUS, euclidContour, fmtHour, FOCUS_COMPARE, GMMS, ISO, ISO_NORMAL_ID, ISO_ODD_ID, KIND_N, KIND_SHORT,
  KNOB, KNOBS, LOF, LOF_DEMO, MAH, MAH_THR, METHOD_KEYS, METHOD_NAME, N, N_ANOM, OCSVM, PR, PREV, RULE, TX, YMAX, ALWAYS_NORMAL, EVAL_AT, gmmEllipse,
  gmmLogDensityRaw, gmmPeak, IDS_OF, type Caught, type Kind, type MethodKey, type P,
} from './anomalyStoryData';

const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', SLATE = '#64748b', RED = '#dc2626', GREEN = '#16a34a';
const KC = ['#94a3b8', '#dc2626', '#7c3aed', '#0891b2'];
const MCOL: Record<MethodKey, string> = { z: '#94a3b8', iqr: '#64748b', euclid: '#0891b2', mahal: '#2563eb', gmm: '#7c3aed', iforest: '#ea580c', lof: '#16a34a', ocsvm: '#db2777', ae: '#a16207' };
const pct = (v: number) => `${Math.round(v * 100)}%`;
const hexRgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgbHex = (c: number[]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const mixHex = (a: string, b: string, u: number) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * u)); };
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/* the main plot: hour of day across, amount up */
const PB: Box = { x0: 1.3, y0: -1.85, w: 3.7, h: 3.6, xr: [0, 24], yr: [0, YMAX] };
const ap = (h: number, a: number, z = 0.06): Vec3 => at(PB, h, a, z) as Vec3;
const tp = (i: number, z = 0.06) => ap(TX[i].hour, TX[i].amount, z);
const rawLine = (pts: P[], z = 0.08): Vec3[] => pts.map((q) => ap(q[0], Math.max(0, Math.min(YMAX, q[1])), z));
const AMT_TICKS = [0, 50, 100, 150, 200].filter((v) => v <= YMAX);

const Readout = ({ lines, p = [-4.8, 2.05, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.115} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Ring = ({ p, color = INK, r = 0.14 }: { p: Vec3; color?: string; r?: number }) => (
  <mesh position={[p[0], p[1], 0.07]}><torusGeometry args={[r, 0.02, 8, 28]} /><meshBasicMaterial color={color} /></mesh>
);
const Dot = ({ p, color, r = 0.055, s = 1 }: { p: Vec3; color: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 10, 8]} /><meshStandardMaterial color={color} /></mesh>
);
function PlotFrame({ title }: { title?: string }) {
  return (
    <Frame b={PB} title={title}>
      {[0, 6, 12, 18, 24].map((v) => <Label key={`x${v}`} position={[mx(PB, v), PB.y0 - 0.12, 0]} size={0.09} color={SLATE}>{String(v)}</Label>)}
      {AMT_TICKS.map((v) => <Label key={`y${v}`} position={[PB.x0 - 0.08, my(PB, v), 0]} size={0.09} color={SLATE} anchorX="right">{String(v)}</Label>)}
      <Label position={[PB.x0 + PB.w / 2, PB.y0 - 0.5, 0]} size={0.11} color="#475569">hour of day</Label>
      <Label position={[PB.x0, PB.y0 + PB.h + 0.5, 0]} size={0.11} color="#475569" anchorX="left">amount ($)</Label>
    </Frame>
  );
}
/** all 200 dots; dots of a hidden kind are coloured (labels shown for scoring), flagged ones get an amber ring */
function Scatter({ flag = [], reveal = 1, grow = 1, fade }: { flag?: number[]; reveal?: number; grow?: number; fade?: (i: number) => number }) {
  return (
    <group>
      {TX.map((t) => {
        const odd = t.kind > 0, col = odd ? mixHex(GREY, KC[t.kind], reveal) : GREY, f = fade ? fade(t.id) : 1;
        return <Dot key={t.id} p={tp(t.id)} color={f < 1 ? '#e2e8f0' : col} s={(odd ? 1 + 0.5 * reveal : 1) * (f < 1 ? 0.8 : 1)} />;
      })}
      {flag.map((i) => <Ring key={i} p={tp(i)} color={AMB} r={0.17 * grow} />)}
    </group>
  );
}
const caught = (c: Caught, extra: [string, string][] = []): [string, string][] => [
  [`${c.flag.length} flagged: ${c.tp} real, ${c.fp} false alarm${c.fp === 1 ? '' : 's'}`, INK],
  [`global ${c.byKind[1]}/${KIND_N[1]} · contextual ${c.byKind[2]}/${KIND_N[2]} · collective ${c.byKind[3]}/${KIND_N[3]}`, '#b45309'],
  ...extra,
];
const KeyLegend = ({ p = [-4.8, -2.6, 0] }: { p?: Vec3 }) => (
  <group position={p}>
    {([1, 2, 3] as Kind[]).map((k, i) => <group key={k}><Dot p={[0.1 + i * 1.7, 0, 0]} color={KC[k]} r={0.06} /><Label position={[0.22 + i * 1.7, 0, 0]} size={0.09} color={SLATE} anchorX="left">{KIND_SHORT[k]}</Label></group>)}
    <Ring p={[5.3, 0, 0]} color={AMB} r={0.07} /><Label position={[5.45, 0, 0]} size={0.09} color={SLATE} anchorX="left">flagged</Label>
  </group>
);

/* ---------- the story: cards → points → three kinds ---------- */
const CAPS = [`${N} card transactions: an amount and a time, no labels`, 'Each transaction becomes a point: hour across, amount up', 'Three kinds of odd, kept hidden and used only for scoring'];
const DUR = [3.4, 4.2, 5.6];
const gridC = (i: number): Vec3 => [-4.65 + (i % 20) * 0.49, 1.85 - Math.floor(i / 20) * 0.34, 0];
const EX = [IDS_OF(1)[0], IDS_OF(2)[0], IDS_OF(3)[0]];
function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const plotIn = phase === 1 ? ease(seg(t, 0.6, 1.4)) : phase > 1 ? 1 : 0;
  const u = phase === 1 ? ease(seg(t, 0.9, 3.2)) : phase > 1 ? 1 : 0;
  const rev = phase === 2 ? ease(seg(t, 0.4, 1.4)) : 0;
  return (
    <group>
      {phase >= 1 && <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.8, 0]}><PlotFrame title="each transaction is one point" /></group>}
      {phase === 0 && TX.map((c, i) => (
        <group key={c.id} position={gridC(i)}>
          <mesh><planeGeometry args={[0.38, 0.25]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
          <mesh position={[0, 0.05, 0.01]}><planeGeometry args={[0.38, 0.05]} /><meshStandardMaterial color="#64748b" /></mesh>
        </group>
      ))}
      {phase === 1 && TX.map((c, i) => {
        const g = gridC(i), e = tp(i), dot = u, p = mix(g, e, u);
        return u < 1 ? (
          <group key={c.id} position={p}>
            {dot < 0.95 && <mesh scale={1 - dot}><planeGeometry args={[0.38, 0.25]} /><meshStandardMaterial color="#e2e8f0" /></mesh>}
            <mesh scale={dot}><sphereGeometry args={[0.055, 10, 8]} /><meshStandardMaterial color={GREY} /></mesh>
          </group>
        ) : <Dot key={c.id} p={e} color={GREY} />;
      })}
      {phase === 2 && <Scatter reveal={rev} />}
      {phase === 0 && <>
        <Label position={[0, 2.35, 0]} size={0.14} color={INK}>each card payment: an amount and the hour it happened</Label>
        {t > 1.0 && EX.map((id, i) => <Label key={id} position={[-3.4 + i * 3.4, -1.9, 0]} size={0.12} color={SLATE}>{`$${TX[id].amount} at ${fmtHour(TX[id].hour)}`}</Label>)}
        {t > 1.8 && <Label position={[0, -2.35, 0]} size={0.12} color={SLATE}>no fraud flags, no right answers: just two numbers per payment</Label>}
      </>}
      {phase === 1 && <Readout lines={[
        [u < 0.5 ? 'raw cards: amount · hour' : 'one dot per transaction', INK],
        ['x = hour of day (0 to 24)', '#1d4ed8'], ['y = amount in dollars', '#b45309'], ['grey = no label known', SLATE],
      ]} />}
      {phase === 2 && <>
        <Readout lines={[
          [`${N - N_ANOM} ordinary payments (grey)`, SLATE],
          [`${KIND_N[1]} global outliers: a huge amount`, KC[1]],
          [`${KIND_N[2]} contextual: normal amount, odd hour`, KC[2]],
          [`${KIND_N[3]} collective: a small odd cluster`, KC[3]],
          [`${pct(PREV)} of payments are odd`, INK],
        ]} />
        {rev > 0.8 && EX.map((id, i) => (
          <group key={id}>
            <Ring p={tp(id)} color={KC[i + 1]} r={0.2} />
            <Label position={[tp(id)[0] + (i === 1 ? 0.15 : -0.15), tp(id)[1] + 0.25, 0.1]} size={0.09} color={KC[i + 1]} anchorX={i === 1 ? 'left' : 'right'}>{`$${TX[id].amount} at ${fmtHour(TX[id].hour)}`}</Label>
          </group>
        ))}
      </>}
    </group>
  );
}
export function AnomalyStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- one-feature rules ---------- */
type RMode = 'z' | 'iqr';
function RuleScene({ mode }: { mode: RMode }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.4)), rg = ease(seg(t, 1.5, 2.2));
  const res = mode === 'z' ? RULE.z : RULE.iqrRes;
  const hi = mode === 'z' ? RULE.zHi : RULE.fenceHi, from = mode === 'z' ? RULE.mean : RULE.q3;
  const y = lerp(from, hi, g);
  return (
    <group>
      <PlotFrame title={mode === 'z' ? 'z-score rule on the amount' : 'IQR rule on the amount'} />
      {mode === 'iqr' && <mesh position={[PB.x0 + PB.w / 2, (my(PB, RULE.q1) + my(PB, RULE.q3)) / 2, -0.01]}><planeGeometry args={[PB.w, my(PB, RULE.q3) - my(PB, RULE.q1)]} /><meshBasicMaterial color="#dbeafe" transparent opacity={0.8} /></mesh>}
      {mode === 'z' && <Line points={[at(PB, 0, RULE.mean, 0.03), at(PB, 24, RULE.mean, 0.03)] as Vec3[]} color={SLATE} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.06} />}
      <Line points={[at(PB, 0, y, 0.05), at(PB, 24, y, 0.05)] as Vec3[]} color={RED} lineWidth={2.4} />
      <Scatter flag={res.flag} grow={rg} reveal={1} />
      <Readout lines={[
        mode === 'z' ? [`rule: |amount − ${RULE.mean.toFixed(0)}| ÷ ${RULE.sd.toFixed(0)} > 3`, INK] : [`rule: outside Q1 − 1.5·IQR … Q3 + 1.5·IQR`, INK],
        mode === 'z' ? [`upper line at $${RULE.zHi.toFixed(0)} (lower one is below $0)`, SLATE] : [`Q1 $${RULE.q1.toFixed(0)}, Q3 $${RULE.q3.toFixed(0)}, upper fence $${RULE.fenceHi.toFixed(0)}`, SLATE],
        ...(rg > 0.6 ? caught(res) : []),
      ]} />
      <KeyLegend />
    </group>
  );
}
export function RuleMovie() {
  const [m, setM] = useState<RMode>('z');
  return (
    <Movie3D key={m} duration={3.2} once onEnd={nextOnEnd(m, startFirst<typeof m>(['z', 'iqr'], 'z'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'z' ? 'z-score: far from the mean, in standard deviations' : 'IQR: far outside the middle half of the amounts')}
      controls={<Pills label="Rule" opts={['z', 'iqr'] as RMode[]} value={m} set={setM} name={(v) => (v === 'z' ? 'z-score' : 'IQR fences')} />}>
      <RuleScene mode={m} />
    </Movie3D>
  );
}

/* ---------- Euclidean vs Mahalanobis ---------- */
type MMode = 'euclid' | 'mahal';
function MahScene({ mode }: { mode: MMode }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.4)), rg = ease(seg(t, 1.5, 2.2));
  const res = mode === 'mahal' ? MAH.res : MAH.euclidRes;
  const foc = TX[CTX_FOCUS.id];
  return (
    <group>
      <PlotFrame title={mode === 'mahal' ? 'Mahalanobis: the ellipse follows the data' : 'Euclidean: a stretched circle, blind to the tilt'} />
      {mode === 'mahal' ? <>
        <Line points={rawLine(MAH.ellipse(1 * g, 70))} color={SLATE} lineWidth={1} dashed dashSize={0.07} gapSize={0.05} />
        <Line points={rawLine(MAH.ellipse(2 * g, 70))} color={SLATE} lineWidth={1} dashed dashSize={0.07} gapSize={0.05} />
        <Line points={rawLine(MAH.ellipse(MAH_THR * g, 90))} color={RED} lineWidth={2.4} />
      </> : <Line points={rawLine(euclidContour(EUC_RADIUS * g, 90))} color={RED} lineWidth={2.4} />}
      <Scatter flag={res.flag} grow={rg} />
      {rg > 0.6 && <Label position={[tp(foc.id)[0] + 0.15, tp(foc.id)[1] + 0.28, 0.1]} size={0.09} color={KC[2]} anchorX="left">{`$${foc.amount} at ${fmtHour(foc.hour)}`}</Label>}
      <Readout lines={[
        mode === 'mahal' ? [`d² = (x − μ)ᵀ Σ⁻¹ (x − μ), flag d > ${MAH_THR.toFixed(2)}`, INK] : ['d = distance in scaled hour and amount', INK],
        mode === 'mahal' ? [`correlation hour–amount: ${MAH.corr.toFixed(2)}`, SLATE] : [`flag the ${MAH.res.flag.length} farthest (same count as Mahalanobis)`, SLATE],
        ...(rg > 0.6 ? caught(res, [[mode === 'mahal' ? `the 3 a.m. payment: distance ${FOCUS_COMPARE.mahal.toFixed(2)}, rank ${FOCUS_COMPARE.mahalRank}` : `the 3 a.m. payment: distance ${FOCUS_COMPARE.euclid.toFixed(2)}, rank ${FOCUS_COMPARE.euclidRank}`, KC[2]]]) : []),
      ]} />
      <KeyLegend />
    </group>
  );
}
export function MahalMovie() {
  const [m, setM] = useState<MMode>('mahal');
  return (
    <Movie3D key={m} duration={3.2} once onEnd={nextOnEnd(m, startFirst<typeof m>(['euclid', 'mahal'], 'mahal'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'mahal' ? 'Mahalanobis distance measures along the data\'s own shape' : 'Plain distance ignores that big amounts go with late hours')}
      controls={<Pills label="Distance" opts={['euclid', 'mahal'] as MMode[]} value={m} set={setM} name={(v) => (v === 'euclid' ? 'Euclidean' : 'Mahalanobis')} />}>
      <MahScene mode={m} />
    </Movie3D>
  );
}

/* ---------- Gaussian mixture density ---------- */
function DensScene({ k }: { k: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.3)), rg = ease(seg(t, 1.4, 2.2));
  const fit = GMMS[k - 1], peak = gmmPeak(fit);
  const f = useMemo(() => (x: number, y: number) => 0.5 + 0.5 * Math.max(-1, Math.min(1, (gmmLogDensityRaw(fit, x, y) - fit.thr) / (peak - fit.thr))), [fit, peak]);
  return (
    <group>
      <PlotFrame title={`${k} Gaussian${k > 1 ? 's' : ''}: orange = dense, blue = below the threshold`} />
      <Heat b={PB} f={f} res={60} />
      {fit.comps.map((c, i) => <Line key={i} points={rawLine(gmmEllipse(c, 1.5 * g))} color={INK} lineWidth={1.6} />)}
      <Scatter flag={fit.res.flag} grow={rg} />
      <Readout lines={[
        [`log density threshold: ${fit.thr.toFixed(2)}`, INK],
        [`fit quality BIC ${fit.bic.toFixed(0)} (lower is better)`, '#7c3aed'],
        ...(rg > 0.6 ? caught(fit.res) : []),
      ]} />
      <KeyLegend />
    </group>
  );
}
export function DensityMovie() {
  const [k, setK] = useState<number>(GMMS.reduce((b, x) => (x.bic < b.bic ? x : b)).k);
  return (
    <Movie3D key={k} duration={3.2} once onEnd={nextOnEnd(k, [1, 2, 3], setK)} camera={[0, 0, 10.6]} caption={() => `A mixture of ${k} Gaussian${k > 1 ? 's' : ''}: payments in the blue are rarer than the threshold`}
      controls={<Pills label="Components" opts={[1, 2, 3] as number[]} value={k} set={setK} name={(v) => `${v} component${v > 1 ? 's' : ''}`} />}>
      <DensScene k={k} />
    </Movie3D>
  );
}

/* ---------- Isolation Forest: random cuts ---------- */
type Cell = [number, number, number, number];
const T_CUT = 1.5, T0 = 0.5;
const cellAfter = (cuts: typeof ISO.odd.cuts, n: number): Cell => {
  let c: Cell = [0, 24, 0, YMAX];
  for (let i = 0; i < n; i++) {
    const k = cuts[i];
    c = k.feat === 0 ? (k.keep === 'lo' ? [c[0], k.v, c[2], c[3]] : [k.v, c[1], c[2], c[3]]) : (k.keep === 'lo' ? [c[0], c[1], c[2], k.v] : [c[0], c[1], k.v, c[3]]);
  }
  return c;
};
const box = (c: Cell, z = 0.05): Vec3[] => [ap(c[0], c[2], z), ap(c[1], c[2], z), ap(c[1], c[3], z), ap(c[0], c[3], z), ap(c[0], c[2], z)];
const SAMPLE = new Set(ISO.demoSample);
function CutScene({ which }: { which: 'odd' | 'normal' }) {
  const t = useSceneTime(), path = which === 'odd' ? ISO.odd : ISO.normal, cuts = path.cuts, id = path.id;
  const s = Math.max(0, Math.min(cuts.length, Math.floor((t - T0) / T_CUT))), lt = t - T0 - s * T_CUT, done = t >= T0 + cuts.length * T_CUT;
  const cell = cellAfter(cuts, s), cur = !done && t >= T0 ? cuts[s] : null;
  const line = cur ? (ease(seg(lt, 0, 0.6))) : 0;
  const nextCell = cur ? cellAfter(cuts, s + 1) : cell;
  const inside = (i: number, c: Cell) => TX[i].hour >= c[0] && TX[i].hour < c[1] && TX[i].amount >= c[2] && TX[i].amount < c[3];
  const left = cur && lt > 0.9 ? cur.left : [...SAMPLE].filter((i) => inside(i, cell)).length;
  const shown = cur && lt > 0.9 ? nextCell : cell;
  return (
    <group>
      <PlotFrame title={`one random tree, a sample of ${ISO.psi} payments`} />
      {TX.map((x) => {
        const inS = SAMPLE.has(x.id), alive = inS && inside(x.id, shown);
        return <Dot key={x.id} p={tp(x.id)} color={x.id === id ? KC[x.kind] || INK : alive ? GREY : '#e2e8f0'} s={x.id === id ? 1.8 : alive ? 1 : 0.7} r={x.id === id ? 0.07 : 0.055} />;
      })}
      <Ring p={tp(id)} color={INK} r={0.2} />
      <Line points={box(shown)} color={GREEN} lineWidth={2.2} />
      {cuts.slice(0, s).map((k, i) => <Line key={i} points={k.feat === 0 ? [ap(k.v, k.cell[2], 0.05), ap(k.v, k.cell[3], 0.05)] : [ap(k.cell[0], k.v, 0.05), ap(k.cell[1], k.v, 0.05)]} color={SLATE} lineWidth={1.2} dashed dashSize={0.07} gapSize={0.05} />)}
      {cur && <Line points={cur.feat === 0 ? [ap(cur.v, cur.cell[2], 0.06), ap(cur.v, lerp(cur.cell[2], cur.cell[3], line), 0.06)] : [ap(cur.cell[0], cur.v, 0.06), ap(lerp(cur.cell[0], cur.cell[1], line), cur.v, 0.06)]} color={RED} lineWidth={3} />}
      <Readout lines={[
        [which === 'odd' ? `follow: the $${TX[id].amount} payment at ${fmtHour(TX[id].hour)}` : `follow: an ordinary $${TX[id].amount} payment at ${fmtHour(TX[id].hour)}`, INK],
        [cur ? `cut ${s + 1}: random feature = ${cur.feat === 0 ? 'hour' : 'amount'}, value ${cur.feat === 0 ? fmtHour(cur.v) : `$${cur.v.toFixed(0)}`}` : s === 0 ? 'ready to cut' : `${cuts.length} cuts made`, '#b45309'],
        [`payments still in the cell: ${left}`, '#7c3aed'],
        ...(done ? [
          [which === 'odd' ? `alone after ${cuts.length} cuts` : `${cuts.length} cuts and still ${path.leafSize} payments in the cell`, which === 'odd' ? RED : SLATE],
          [`path length h = ${path.depth}${path.leafSize > 1 ? ` + c(${path.leafSize}) = ${path.h.toFixed(2)}` : ''}`, INK],
        ] as [string, string][] : []),
      ]} />
    </group>
  );
}
export function IsoCutMovie() {
  const [w, setW] = useState<'odd' | 'normal'>('odd');
  const n = (w === 'odd' ? ISO.odd : ISO.normal).cuts.length;
  return (
    <Movie3D key={w} duration={T0 + n * T_CUT + 2.4} once onEnd={nextOnEnd(w, startFirst<typeof w>(['odd', 'normal'], 'odd'), setW)} camera={[0, 0, 10.6]} caption={() => (w === 'odd' ? 'The odd payment is cut off from the crowd after only a few random cuts' : 'An ordinary payment sits in a crowd: cut after cut, others stay with it')}
      controls={<Pills label="Follow" opts={['odd', 'normal'] as const} value={w} set={setW} name={(v) => (v === 'odd' ? 'an odd payment' : 'an ordinary payment')} />}>
      <CutScene which={w} />
    </Movie3D>
  );
}

/* ---------- Isolation Forest: the whole forest ---------- */
const HB: Box = { x0: -4.7, y0: -2.0, w: 3.7, h: 2.2, xr: [0, 12], yr: [0, 40] };
const SB: Box = { x0: -4.7, y0: -2.0, w: 3.7, h: 2.2, xr: [0, 4], yr: [0, 1] };
function ForestScene({ mode }: { mode: 'paths' | 'scores' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.5)), rg = ease(seg(t, 1.5, 2.3));
  const ho = ISO.hist(ISO.oddH), hn = ISO.hist(ISO.normalH);
  const col = (i: number) => mixHex('#2563eb', '#dc2626', Math.max(0, Math.min(1, (ISO.score[i] - 0.35) / 0.45)));
  return (
    <group>
      <PlotFrame title={mode === 'paths' ? 'the two payments we followed' : 'colour = Isolation Forest score (red is high)'} />
      {TX.map((x) => <Dot key={x.id} p={tp(x.id)} color={mode === 'scores' ? col(x.id) : x.id === ISO_ODD_ID ? RED : x.id === ISO_NORMAL_ID ? '#2563eb' : GREY} s={mode === 'paths' && (x.id === ISO_ODD_ID || x.id === ISO_NORMAL_ID) ? 1.8 : 1} />)}
      {mode === 'scores' && ISO.res.flag.map((i) => <Ring key={i} p={tp(i)} color={AMB} r={0.17 * rg} />)}
      {mode === 'paths' && <>
        <Frame b={HB} title={`path length over ${ISO.nTrees} trees`} yl="trees">
          {[0, 3, 6, 9].map((v) => <Label key={v} position={[mx(HB, v + 0.5), HB.y0 - 0.1, 0]} size={0.085} color={SLATE}>{String(v)}</Label>)}
          <Label position={[HB.x0 + HB.w / 2, HB.y0 - 0.42, 0]} size={0.1} color="#475569">cuts needed (h)</Label>
        </Frame>
        {ho.map((v, i) => <mesh key={`o${i}`} position={[mx(HB, i + 0.3), HB.y0 + (v / 40) * HB.h * g * 0.5, 0.02]}><boxGeometry args={[0.13, Math.max(0.01, (v / 40) * HB.h * g), 0.1]} /><meshStandardMaterial color={RED} /></mesh>)}
        {hn.map((v, i) => <mesh key={`n${i}`} position={[mx(HB, i + 0.7), HB.y0 + (v / 40) * HB.h * g * 0.5, 0.02]}><boxGeometry args={[0.13, Math.max(0.01, (v / 40) * HB.h * g), 0.1]} /><meshStandardMaterial color="#2563eb" /></mesh>)}
      </>}
      {mode === 'scores' && <>
        <Frame b={SB} title="average score by kind of payment" xl="" />
        {ISO.scoreByKind.map((v, i) => <Bar3 key={i} x={mx(SB, i + 0.5)} y0={SB.y0} h={v * SB.h * g} w={0.5} color={KC[i]} top={rg > 0.5 ? v.toFixed(2) : undefined} bottom={KIND_SHORT[i].slice(0, 6)} />)}
      </>}
      <Readout lines={mode === 'paths' ? [
        [`odd payment: average ${ISO.avgH[ISO_ODD_ID].toFixed(2)} cuts`, RED],
        [`ordinary payment: average ${ISO.avgH[ISO_NORMAL_ID].toFixed(2)} cuts`, '#1d4ed8'],
        [`c(${ISO.psi}) = ${ISO.cPsi.toFixed(2)}`, SLATE],
        [`score odd ${ISO.score[ISO_ODD_ID].toFixed(3)} · ordinary ${ISO.score[ISO_NORMAL_ID].toFixed(3)}`, INK],
      ] : [
        ['s = 2^(−average h ÷ c(ψ))', INK],
        ...caught(ISO.res),
        [`ordinary payments average score ${ISO.scoreByKind[0].toFixed(2)}`, SLATE],
      ]} p={[-4.8, 2.05, 0]} />
    </group>
  );
}
export function ForestMovie() {
  const [m, setM] = useState<'paths' | 'scores'>('paths');
  return (
    <Movie3D key={m} duration={3.2} once onEnd={nextOnEnd(m, startFirst<typeof m>(['paths', 'scores'], 'paths'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'paths' ? 'Over many random trees the odd payment is always isolated early' : 'Every payment gets a score; the top 12 are flagged')}
      controls={<Pills label="View" opts={['paths', 'scores'] as const} value={m} set={setM} name={(v) => (v === 'paths' ? 'path lengths' : 'scores')} />}>
      <ForestScene mode={m} />
    </Movie3D>
  );
}

/* ---------- Local Outlier Factor ---------- */
function LofScene({ w }: { w: 'dense' | 'sparse' }) {
  const t = useSceneTime(), d = LOF_DEMO[w], id = d.id, g = ease(seg(t, 0.3, 1.3)), ng = Math.floor(seg(t, 1.2, 2.6) * d.nb.length + 0.0001);
  const rad = d.kdist * g;
  const circ: P[] = Array.from({ length: 61 }, (_, i) => { const a = (2 * Math.PI * i) / 60; return [TX[id].hour + rad * 3.947 * Math.cos(a), TX[id].amount + rad * 24.63 * Math.sin(a)] as P; });
  const shown = d.nb.slice(0, ng), done = t > 2.8;
  return (
    <group>
      <PlotFrame title={`k = ${LOF.k} nearest neighbours`} />
      <Scatter reveal={1} />
      <Line points={rawLine(circ)} color={AMB} lineWidth={2} dashed dashSize={0.08} gapSize={0.05} />
      {shown.map((o) => <Line key={o} points={[tp(id, 0.08), tp(o, 0.08)]} color="#16a34a" lineWidth={1.6} />)}
      {d.nb.slice(0, ng).map((o) => <Ring key={o} p={tp(o)} color="#16a34a" r={0.1} />)}
      <Ring p={tp(id)} color={INK} r={0.2} />
      <Readout lines={[
        [w === 'dense' ? `a payment whose neighbours are crowded` : `a payment in a sparse area`, INK],
        [`distance to its ${LOF.k}th neighbour: ${d.kdist.toFixed(2)}`, SLATE],
        [`mean reachability distance: ${d.meanReach.toFixed(2)}`, '#b45309'],
        ...(done ? [
          [`local density of the point: ${d.lrd.toFixed(2)}`, '#7c3aed'],
          [`mean density of its neighbours: ${d.nbLrd.toFixed(2)}`, '#7c3aed'],
          [`LOF = ${d.nbLrd.toFixed(2)} ÷ ${d.lrd.toFixed(2)} = ${d.lof.toFixed(2)}`, d.lof > 1.5 ? RED : GREEN],
        ] as [string, string][] : []),
      ]} />
    </group>
  );
}
export function LofMovie() {
  const [w, setW] = useState<'dense' | 'sparse'>('dense');
  return (
    <Movie3D key={w} duration={4.4} once onEnd={nextOnEnd(w, startFirst<typeof w>(['dense', 'sparse'], 'dense'), setW)} camera={[0, 0, 10.6]} caption={() => (w === 'dense' ? 'Its neighbours are packed tight, but this point is not: LOF is high' : 'Just as far from its neighbours, but they are far from each other too: LOF stays near 1')}
      controls={<Pills label="Point" opts={['dense', 'sparse'] as const} value={w} set={setW} name={(v) => (v === 'dense' ? 'beside a dense area' : 'in a sparse area')} />}>
      <LofScene w={w} />
    </Movie3D>
  );
}

/* ---------- one-class SVM and autoencoder ---------- */
function SvmScene({ m }: { m: 'ocsvm' | 'ae' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.4)), rg = ease(seg(t, 1.5, 2.3));
  const f = useMemo(() => (x: number, y: number) => 0.5 - 0.5 * Math.tanh(OCSVM.decisionRaw(x, y) / (0.3 * Math.abs(OCSVM.rho))), []);
  const line = useMemo(() => AUTOENC.line(), []);
  return (
    <group>
      <PlotFrame title={m === 'ocsvm' ? 'one-class SVM: orange = inside the learned region' : 'linear autoencoder: one hidden number per payment'} />
      {m === 'ocsvm' && <Heat b={PB} f={f} res={60} />}
      {m === 'ae' && <Line points={rawLine(line)} color={INK} lineWidth={2.2 * g} />}
      <Scatter flag={m === 'ocsvm' ? OCSVM.res.flag : AUTOENC.res.flag} grow={rg} />
      {m === 'ae' && rg > 0.3 && AUTOENC.res.flag.map((i) => <Line key={i} points={[tp(i, 0.08), ap(AUTOENC.rec[i].hour, AUTOENC.rec[i].amount, 0.08)]} color={RED} lineWidth={2} />)}
      <Readout lines={m === 'ocsvm' ? [
        [`ν = ${OCSVM.nu}: at most ${pct(OCSVM.nu)} may fall outside`, INK],
        [`${OCSVM.nSv} support points define the region`, SLATE],
        ...(rg > 0.6 ? caught(OCSVM.res) : []),
      ] : [
        [`squeeze to 1 number, rebuild: keeps ${pct(AUTOENC.explained)} of the spread`, INK],
        ['red segment = reconstruction error', RED],
        ...(rg > 0.6 ? caught(AUTOENC.res, [[`avg error: ordinary ${AUTOENC.errByKind[0].toFixed(2)}, contextual ${AUTOENC.errByKind[2].toFixed(2)}, global ${AUTOENC.errByKind[1].toFixed(2)}`, SLATE]]) : []),
      ]} />
      <KeyLegend />
    </group>
  );
}
export function SvmAeMovie() {
  const [m, setM] = useState<'ocsvm' | 'ae'>('ocsvm');
  return (
    <Movie3D key={m} duration={3.2} once onEnd={nextOnEnd(m, startFirst<typeof m>(['ocsvm', 'ae'], 'ocsvm'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'ocsvm' ? 'Wrap the normal data in a smooth boundary; whatever falls outside is odd' : 'A model that can only rebuild normal payments rebuilds odd ones badly')}
      controls={<Pills label="Method" opts={['ocsvm', 'ae'] as const} value={m} set={setM} name={(v) => (v === 'ocsvm' ? 'one-class SVM' : 'autoencoder')} />}>
      <SvmScene m={m} />
    </Movie3D>
  );
}

/* ---------- the contamination knob ---------- */
function KnobScene({ c }: { c: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.1));
  const k = KNOBS[KNOB.indexOf(c)], res = k;
  return (
    <group>
      <PlotFrame title={`flag the ${k.m} highest Isolation Forest scores`} />
      <Scatter flag={res.flag} grow={g} />
      <Bar3 x={-4.0} y0={-1.5} h={k.tp * 0.12 * g} w={0.5} color={GREEN} top={String(k.tp)} bottom="caught" />
      <Bar3 x={-3.0} y0={-1.5} h={k.fp * 0.12 * g} w={0.5} color={AMB} top={String(k.fp)} bottom="false" />
      <Bar3 x={-2.0} y0={-1.5} h={k.fn * 0.12 * g} w={0.5} color={RED} top={String(k.fn)} bottom="missed" />
      <Readout lines={[
        [`contamination ${pct(k.c)}: threshold score ${k.thr.toFixed(3)}`, INK],
        [`precision ${pct(k.precision)} · recall ${pct(k.recall)}`, '#b45309'],
        [`F1 ${k.f1.toFixed(2)} · accuracy ${pct(k.accuracy)}`, '#7c3aed'],
      ]} />
      <KeyLegend />
    </group>
  );
}
export function KnobMovie() {
  const [c, setC] = useState(0.06);
  return (
    <Movie3D key={c} duration={2.4} once onEnd={nextOnEnd(c, startFirst<typeof c>(KNOB, 0.06), setC)} camera={[0, 0, 10.6]} caption={() => `Contamination ${pct(c)}: flag the top ${Math.round(c * N)} of ${N}`}
      controls={<Pills label="Contamination" opts={KNOB} value={c} set={setC} name={(v) => pct(v)} />}>
      <KnobScene c={c} />
    </Movie3D>
  );
}

/* ---------- evaluation under imbalance ---------- */
const RB: Box = { x0: -4.3, y0: -1.7, w: 4.0, h: 3.3, xr: [0, 1], yr: [0, 1] };
const PRM: MethodKey[] = ['iforest', 'mahal', 'lof', 'z', 'ocsvm'];
function EvalScene({ m }: { m: 'acc' | 'pr' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.8));
  const bars = [
    { v: ALWAYS_NORMAL.accuracy, c: '#94a3b8', b: 'always "normal"', s: 'accuracy' }, { v: EVAL_AT.accuracy, c: '#ea580c', b: 'Isolation Forest', s: 'accuracy' },
    { v: ALWAYS_NORMAL.recall, c: '#94a3b8', b: 'always "normal"', s: 'recall' }, { v: EVAL_AT.recall, c: '#ea580c', b: 'Isolation Forest', s: 'recall' },
  ];
  return (
    <group>
      {m === 'acc' && <>
        <Label position={[0, 2.35, 0]} size={0.14} color={INK}>{`${N_ANOM} odd payments among ${N}: always guessing "normal" is ${pct(ALWAYS_NORMAL.accuracy)} accurate`}</Label>
        {bars.map((b, i) => <Bar3 key={i} x={-3.9 + i * 2.3 + (i > 1 ? 0.5 : 0)} y0={-1.4} h={Math.max(0.02, b.v * 3 * g)} w={0.9} color={b.c} top={pct(b.v * g)} bottom={b.b} sub={b.s} />)}
        <Label position={[0, -2.5, 0]} size={0.12} color={SLATE}>{`accuracy barely moves (${pct(ALWAYS_NORMAL.accuracy)} to ${pct(EVAL_AT.accuracy)}); recall goes from 0% to ${pct(EVAL_AT.recall)}`}</Label>
      </>}
      {m === 'pr' && <>
        <Frame b={RB} title="precision–recall curve" xl="recall" yl="precision">
          {[0, 0.5, 1].map((v) => <Label key={`x${v}`} position={[mx(RB, v), RB.y0 - 0.1, 0]} size={0.09} color={SLATE}>{String(v)}</Label>)}
          {[0, 0.5, 1].map((v) => <Label key={`y${v}`} position={[RB.x0 - 0.08, my(RB, v), 0]} size={0.09} color={SLATE} anchorX="right">{String(v)}</Label>)}
        </Frame>
        <Line points={[at(RB, 0, PREV, 0.04), at(RB, 1, PREV, 0.04)] as Vec3[]} color={SLATE} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.06} />
        {PRM.map((k) => <Line key={k} points={PR[k].pts.filter((_, i) => i <= Math.round(g * (PR[k].pts.length - 1))).map((q) => at(RB, q.r, q.p, 0.05) as Vec3)} color={MCOL[k]} lineWidth={2.4} />)}
        <group position={[0.8, 1.7, 0]}>
          <Label position={[0, 0.3, 0]} size={0.11} color={INK} anchorX="left">area under PR (average precision)</Label>
          {PRM.map((k, i) => <group key={k} position={[0, -i * 0.3, 0]}><mesh position={[0.1, 0, 0]}><boxGeometry args={[0.2, 0.08, 0.05]} /><meshStandardMaterial color={MCOL[k]} /></mesh><Label position={[0.3, 0, 0]} size={0.11} color={INK} anchorX="left">{`${METHOD_NAME[k]}: ${AP[k].toFixed(2)}`}</Label></group>)}
          <Label position={[0, -1.7, 0]} size={0.1} color={SLATE} anchorX="left">{`dashed = random guessing: ${PREV.toFixed(2)}`}</Label>
        </group>
      </>}
    </group>
  );
}
export function EvalMovie() {
  const [m, setM] = useState<'acc' | 'pr'>('acc');
  return (
    <Movie3D key={m} duration={3} once onEnd={nextOnEnd(m, startFirst<typeof m>(['acc', 'pr'], 'acc'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'acc' ? 'With 6% odd payments, accuracy is a trap' : 'Precision against recall shows what a reviewer would really see')}
      controls={<Pills label="Metric" opts={['acc', 'pr'] as const} value={m} set={setM} name={(v) => (v === 'acc' ? 'accuracy trap' : 'precision–recall')} />}>
      <EvalScene m={m} />
    </Movie3D>
  );
}

/* ---------- every method on every kind of anomaly ---------- */
const fracColor = (f: number, good = true) => mixHex('#fee2e2', '#86efac', good ? f : 1 - f);
function CompareScene({ budget }: { budget: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4));
  const COLS = [{ h: 'global', x: -2.0 }, { h: 'contextual', x: -0.65 }, { h: 'collective', x: 0.7 }, { h: 'false alarms', x: 2.05 }, { h: 'PR-AUC', x: 3.4 }];
  return (
    <group>
      <Label position={[-4.9, 2.35, 0]} size={0.12} color={INK} anchorX="left">{`alert budget: the top ${budget} of ${N} payments`}</Label>
      {COLS.map((c) => <Label key={c.h} position={[c.x, 2.0, 0]} size={0.11} color="#334155">{c.h}</Label>)}
      {METHOD_KEYS.map((k, r) => {
        const y = 1.55 - r * 0.42, b = byBudget(k, budget), vals = [b.byKind[1] / KIND_N[1], b.byKind[2] / KIND_N[2], b.byKind[3] / KIND_N[3], b.fp / budget, AP[k]];
        const txt = [`${b.byKind[1]}/${KIND_N[1]}`, `${b.byKind[2]}/${KIND_N[2]}`, `${b.byKind[3]}/${KIND_N[3]}`, String(b.fp), AP[k].toFixed(2)];
        return (
          <group key={k}>
            <Label position={[-4.9, y, 0]} size={0.12} color={INK} anchorX="left">{METHOD_NAME[k]}</Label>
            {COLS.map((c, i) => (
              <group key={c.h} position={[c.x, y, 0]}>
                <mesh scale={[g, 1, 1]}><planeGeometry args={[1.25, 0.36]} /><meshStandardMaterial color={fracColor(vals[i], i !== 3)} /></mesh>
                {g > 0.7 && <Label position={[0, 0, 0.05]} size={0.12} color={INK}>{txt[i]}</Label>}
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
}
export function CompareMovie() {
  const [b, setB] = useState(BUDGETS[1]);
  return (
    <Movie3D key={b} duration={2.2} once onEnd={nextOnEnd(b, startFirst<typeof b>(BUDGETS, BUDGETS[1]), setB)} camera={[0, 0, 10.6]} caption={() => `Which odd payments each method puts in its top ${b} alerts`}
      controls={<Pills label="Alert budget" opts={BUDGETS} value={b} set={setB} name={(v) => `top ${v}`} />}>
      <CompareScene budget={b} />
    </Movie3D>
  );
}
