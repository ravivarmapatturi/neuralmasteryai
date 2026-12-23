/**
 * Movies that belong to the naive-Bayes / LDA / QDA lesson only (the main story lives in BayesStory.tsx). Every number comes
 * from bayesStoryData.ts or bayesExtraData.ts (seeded, exact), on the same 24 listings used throughout the lesson.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, Frame, Heat, Poly, Pills, mx, my, type Box } from './ml1Plot';
import {
  ACC, BOUNDARY, BTEST, BTRAIN, BVAL, FAST, GAP_RANGE, LDA, MODEL_NAME, NEW, POOLED, SIZE_RANGE, SLOW, ellipse, pdf1, type BL, type Cov, type Cls,
} from './bayesStoryData';
import { ALPHA_PICK, CURVE, DUP, DUP_COPIES, LAPLACE, PCOUNT, PRIORS, PSWEEP, SAMPLE, SIZES, WIDE, barsAt, zOfL } from './bayesExtraData';

const INK = '#0f172a', POS = '#16a34a', NEG = '#dc2626', VIO = '#7c3aed', AMB = '#f59e0b', GREY = '#64748b', BLU = '#2563eb', ORG = '#ea580c';
const COL = (y: number) => (y ? POS : NEG);
const f2 = (v: number) => v.toFixed(2), f1 = (v: number) => v.toFixed(1), f3 = (v: number) => v.toFixed(3), pc = (v: number) => `${Math.round(v * 100)}%`, pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;
const sg = (v: number) => `${v > 0 ? '+' : ''}${v}`;

const Readout = ({ lines, p = [-4.8, 1.6, 0], size = 0.115, gap = 0.29 }: { lines: [string, string][]; p?: Vec3; size?: number; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Dot = ({ p, color, r = 0.06 }: { p: Vec3; color: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={color} /></mesh>;
const Seg = ({ a, b, color = GREY, width = 1.4, dashed = false }: { a: Vec3; b: Vec3; color?: string; width?: number; dashed?: boolean }) => (
  dashed ? <Line points={[a, b]} color={color} lineWidth={width} dashed dashSize={0.08} gapSize={0.06} /> : <Line points={[a, b]} color={color} lineWidth={width} />
);
const Segs = ({ b, segs, color = INK, width = 2.4, dashed = false }: { b: Box; segs: [number, number, number, number][]; color?: string; width?: number; dashed?: boolean }) => (
  segs.length ? <Line segments points={segs.flatMap((s) => [at(b, s[0], s[1], 0.05), at(b, s[2], s[3], 0.05)])} color={color} lineWidth={width} dashed={dashed} dashSize={0.08} gapSize={0.06} /> : null
);
const Ell = ({ b, mu, cov, k, color, grow = 1, width = 2, dashed = false }: { b: Box; mu: [number, number]; cov: Cov; k: number; color: string; grow?: number; width?: number; dashed?: boolean }) => (
  <Line points={ellipse(mu, cov, k * grow).map(([g, s]) => at(b, g, s, 0.06))} color={color} lineWidth={width} dashed={dashed} dashSize={0.07} gapSize={0.05} />
);

/* ================= 1. Bayes' rule as bars: prior x likelihood -> posterior ================= */
function BarsScene({ prior, clue }: { prior: number; clue: boolean }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4)), r = barsAt(prior, clue), H = 2.0;
  const cols: { x: number; head: string; sub: string; f: number; s: number; fs: string; ss: string }[] = [
    { x: -3.7, head: 'prior', sub: 'how common', f: r.prior, s: 1 - r.prior, fs: f2(r.prior), ss: f2(1 - r.prior) },
    { x: -1.3, head: clue ? 'likelihood' : 'likelihood (no clue)', sub: 'in each class', f: r.lf, s: r.ls, fs: f2(r.lf), ss: f2(r.ls) },
    { x: 1.1, head: 'prior × lik.', sub: 'unnormalised', f: r.jf, s: r.js, fs: f2(r.jf), ss: f2(r.js) },
    { x: 3.5, head: 'posterior', sub: 'divide by the total', f: r.post, s: 1 - r.post, fs: pc(r.post), ss: pc(1 - r.post) },
  ];
  return (
    <group>
      <Label position={[0, 2.3, 0]} size={0.13} color="#334155">{`clue: ${clue ? '' : 'NOT '}priced under 5% over the estimate · green = sold fast, red = slow`}</Label>
      {cols.map((c, i) => (
        <group key={c.head}>
          <Label position={[c.x, 1.7 - 0.0, 0]} size={0.115} color={INK}>{c.head}</Label>
          <Bar3 x={c.x - 0.35} y0={-1.4} h={c.f * H * g} w={0.55} color={POS} top={c.fs} />
          <Bar3 x={c.x + 0.35} y0={-1.4} h={c.s * H * g} w={0.55} color={NEG} top={c.ss} />
          {i < 3 && <Label position={[c.x + 1.2, -0.4, 0]} size={0.2} color={GREY}>{['×', '=', '→'][i]}</Label>}
        </group>
      ))}
      <Line points={[[-4.5, -1.4, 0], [4.3, -1.4, 0]]} color="#94a3b8" lineWidth={1.2} />
      <Label position={[0, -1.78, 0]} size={0.115} color={VIO}>{`total ${f2(r.jf)} + ${f2(r.js)} = ${f2(r.tot)} · P(fast | ${clue ? 'clue' : 'no clue'}) = ${f2(r.jf)} / ${f2(r.tot)} = ${f2(r.post)}`}</Label>
      <Label position={[0, -2.15, 0]} size={0.105} color={GREY}>{prior === PRIORS[1] ? 'prior from the 24 listings' : prior < 0.5 ? 'a rare class: its prior drags the posterior down' : 'a very common class: its prior lifts the posterior'}</Label>
    </group>
  );
}
export function BarsMovie() {
  const [pi, setPi] = useState<0 | 1 | 2>(1), [clue, setClue] = useState<'yes' | 'no'>('yes');
  return (
    <Movie3D key={`${pi}${clue}`} duration={1.8} once camera={[0, 0, 10.6]} caption={() => 'Posterior = prior × likelihood, rescaled to sum to one'}
      controls={<>
        <Pills label="Prior of fast" opts={[0, 1, 2] as const} value={pi} set={setPi} name={(v) => `P(fast) = ${f2(PRIORS[v])}`} />
        <Pills label="Clue" opts={['yes', 'no'] as const} value={clue} set={setClue} name={(v) => (v === 'yes' ? 'clue seen' : 'clue absent')} />
      </>}>
      <BarsScene prior={PRIORS[pi]} clue={clue === 'yes'} />
    </Movie3D>
  );
}

/* ================= 2. Gaussian NB: one bell per class per feature ================= */
type Q = { f: 0 | 1; v: number };
const QOPTS: Q[] = [{ f: 0, v: 0 }, { f: 0, v: NEW.gap }, { f: 0, v: 14 }, { f: 1, v: 90 }, { f: 1, v: NEW.size }, { f: 1, v: 150 }];
const qName = (q: Q) => (q.f === 0 ? `gap ${sg(q.v)}%` : `size ${q.v} m²`);
function BellsScene({ q }: { q: Q }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.6)), rng = q.f === 0 ? GAP_RANGE : SIZE_RANGE;
  const b: Box = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: rng, yr: [0, 1] };
  const mu = (c: Cls) => c.mu[q.f], v = (c: Cls) => (q.f === 0 ? c.vg : c.vs);
  const peak = Math.max(...[FAST, SLOW].map((c) => pdf1(mu(c), mu(c), v(c)))) * 1.1;
  const h = (c: Cls, x: number) => pdf1(x, mu(c), v(c)) / peak;
  const xs = Array.from({ length: 91 }, (_, i) => rng[0] + (i / 90) * (rng[1] - rng[0]));
  const ticks = q.f === 0 ? [-5, 5, 15, 25] : [50, 100, 150];
  const hf = pdf1(q.v, mu(FAST), v(FAST)), hs = pdf1(q.v, mu(SLOW), v(SLOW));
  const unit = q.f === 0 ? '%' : ' m²';
  return (
    <group>
      <Frame b={b} title={`one bell per class for ${q.f === 0 ? 'the price gap' : 'the size'}`}>
        {ticks.map((x) => <Label key={x} position={[mx(b, x), b.y0 - 0.22, 0]} size={0.1} color={GREY}>{`${x}`}</Label>)}
        <Label position={[b.x0 + b.w / 2, b.y0 - 0.5, 0]} size={0.115} color="#475569">{q.f === 0 ? 'asking price over estimate (%)' : 'size (m²)'}</Label>
      </Frame>
      {[FAST, SLOW].map((c) => (
        <group key={c.name}>
          <Poly b={b} xy={xs.map((x) => [x, h(c, x) * g] as [number, number])} color={COL(c.y)} width={2.6} />
          <Seg a={at(b, mu(c), 0, 0.04)} b={at(b, mu(c), h(c, mu(c)) * g, 0.04)} color={COL(c.y)} dashed />
          {BTRAIN.filter((l) => l.y === c.y).map((l) => <Dot key={l.id} p={at(b, q.f === 0 ? l.gap : l.size, c.y ? 0.04 : 0.1, 0.06)} color={COL(c.y)} r={0.055} />)}
        </group>
      ))}
      <Seg a={at(b, q.v, 0, 0.07)} b={at(b, q.v, 1, 0.07)} color={AMB} width={1.8} />
      {g > 0.9 && [FAST, SLOW].map((c) => <Dot key={c.name} p={at(b, q.v, h(c, q.v), 0.1)} color={COL(c.y)} r={0.1} />)}
      <Readout p={[1.35, 1.75, 0]} size={0.108} gap={0.27} lines={[
        ['training listings: mean μ and variance σ²', INK],
        [`fast: μ ${f1(mu(FAST))}${unit}, σ² ${f1(v(FAST))}`, POS],
        [`slow: μ ${f1(mu(SLOW))}${unit}, σ² ${f1(v(SLOW))}`, NEG],
        ['', INK],
        [`amber line: query at ${q.f === 0 ? sg(q.v) + '%' : q.v + ' m²'}`, '#b45309'],
        [`fast bell height: ${hf.toFixed(4)}`, POS],
        [`slow bell height: ${hs.toFixed(4)}`, NEG],
        [`ratio fast / slow = ${f2(hf / hs)}`, VIO],
        [hf > hs ? 'this feature alone favours: fast' : 'this feature alone favours: slow', hf > hs ? POS : NEG],
        ['dots on the axis: the training values', GREY],
      ]} />
      <Label position={[1.35, -1.35, 0]} size={0.1} color={GREY} anchorX="left">{`the ratio is before the prior (fast ${f2(FAST.prior)}, slow ${f2(SLOW.prior)})`}</Label>
    </group>
  );
}
export function BellsMovie() {
  const [qi, setQi] = useState<0 | 1 | 2 | 3 | 4 | 5>(1);
  return (
    <Movie3D key={qi} duration={1.8} once onEnd={nextOnEnd(qi, startFirst<typeof qi>([0, 1, 2, 3, 4, 5], 1), setQi)} camera={[0, 0, 10.6]} caption={() => 'Mean and variance per class and feature: the whole model'}
      controls={<Pills label="Query value" opts={[0, 1, 2, 3, 4, 5] as const} value={qi} set={setQi} name={(v) => qName(QOPTS[v])} />}>
      <BellsScene q={QOPTS[qi]} />
    </Movie3D>
  );
}

/* ================= 3. duplicated feature: double-counted evidence and calibration ================= */
const RB: Box = { x0: -4.7, y0: -1.7, w: 3.9, h: 3.4, xr: [0, 1], yr: [0, 1] };
function DupScene({ c }: { c: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4)), r = DUP.rows.find((x) => x.c === c)!;
  return (
    <group>
      <Frame b={RB} title="reliability: real share vs stated P(fast)">
        {[0, 0.5, 1].map((v) => <Label key={v} position={[mx(RB, v), RB.y0 - 0.22, 0]} size={0.1} color={GREY}>{f1(v)}</Label>)}
        {[0.5, 1].map((v) => <Label key={v} position={[RB.x0 - 0.08, my(RB, v), 0]} size={0.1} color={GREY} anchorX="right">{f1(v)}</Label>)}
        <Label position={[RB.x0 + RB.w / 2, RB.y0 - 0.5, 0]} size={0.115} color="#475569">predicted P(fast)</Label>
      </Frame>
      <Seg a={at(RB, 0, 0, 0.03)} b={at(RB, 1, 1, 0.03)} color={GREY} dashed />
      <Poly b={RB} xy={r.bins.filter((x) => x.n > 0).map((x) => [x.pred, lerp(x.pred, x.real, g)] as [number, number])} color={VIO} width={2.2} />
      {r.bins.filter((x) => x.n > 0).map((x) => <Dot key={x.b} p={at(RB, x.pred, lerp(x.pred, x.real, g), 0.08)} color={VIO} r={0.05 + 0.1 * Math.sqrt(x.n / DUP.nTest)} />)}
      <Label position={[-1.5, -1.15, 0]} size={0.1} color={GREY}>dashed line = honest</Label>
      <Readout p={[0.5, 1.9, 0]} size={0.115} lines={[
        [`${c} ${c === 1 ? 'copy' : 'copies'} of the price-gap feature`, INK],
        [`accuracy: ${pc1(r.acc)}`, POS],
        [`average confidence: ${pc1(r.conf)}`, ORG],
        [`log loss: ${f2(r.ll)}`, VIO],
        [`calibration gap (ECE): ${f3(r.ece)}`, VIO],
        [`${pc(r.sureShare)} of cases get above 99% or below 1%`, ORG],
        [`... and ${pc1(r.sureWrongRate)} of those are wrong`, NEG],
        ['', INK],
        [`flat at ${sg(DUP.gNew)}% over the estimate:`, INK],
        [`P(fast) = ${f2(DUP.postAt(c))}`, VIO],
        [`${DUP.nTrain} training / ${DUP.nTest} test flats, same process`, GREY],
      ]} />
      {[['accuracy', r.acc, POS], ['confidence', r.conf, ORG]].map(([n, v, col], i) => (
        <group key={n as string}>
          <mesh position={[0.5 + ((v as number) * 3.4 * g) / 2, -1.55 - i * 0.32, 0]}><boxGeometry args={[Math.max(0.01, (v as number) * 3.4 * g), 0.2, 0.1]} /><meshStandardMaterial color={col as string} /></mesh>
          <Label position={[0.5 + (v as number) * 3.4 + 0.1, -1.55 - i * 0.32, 0]} size={0.1} color={INK} anchorX="left">{n as string}</Label>
        </group>
      ))}
    </group>
  );
}
export function DupMovie() {
  const [c, setC] = useState<(typeof DUP_COPIES)[number]>(4);
  return (
    <Movie3D key={c} duration={1.8} once onEnd={nextOnEnd(c, startFirst<typeof c>(DUP_COPIES, 4), setC)} camera={[0, 0, 10.6]} caption={() => 'Copied feature: same accuracy, wild overconfidence'}
      controls={<Pills label="Copies of the gap feature" opts={DUP_COPIES} value={c} set={setC} name={(v) => (v === 1 ? '1 copy' : `${v} copies`)} />}>
      <DupScene c={c} />
    </Movie3D>
  );
}

/* ================= 4. Laplace smoothing: the alpha slider ================= */
const LB: Box = { x0: -4.7, y0: -1.5, w: 4.2, h: 3.0, xr: [0, 5], yr: [0.35, 0.65] };
function LaplaceScene({ a }: { a: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.2)), r = LAPLACE.at(a);
  return (
    <group>
      <Frame b={LB} title="P(spam | message) vs α">
        {[0, 1, 2, 3, 4, 5].map((v) => <Label key={v} position={[mx(LB, v), LB.y0 - 0.22, 0]} size={0.1} color={GREY}>{String(v)}</Label>)}
        {[0.4, 0.5, 0.6].map((v) => <Label key={v} position={[LB.x0 - 0.08, my(LB, v), 0]} size={0.1} color={GREY} anchorX="right">{f1(v)}</Label>)}
        <Label position={[LB.x0 + LB.w / 2, LB.y0 - 0.5, 0]} size={0.115} color="#475569">α (the count added to every word)</Label>
      </Frame>
      <Poly b={LB} xy={LAPLACE.curve.map((p) => [p.a, p.post * g] as [number, number])} color={VIO} width={2.4} />
      <Seg a={at(LB, 0, LAPLACE.limit, 0.04)} b={at(LB, 5, LAPLACE.limit, 0.04)} color={GREY} dashed />
      <Label position={[mx(LB, 4.95), my(LB, LAPLACE.limit) - 0.17, 0]} size={0.1} color={GREY} anchorX="right">{`prior of spam ${f2(LAPLACE.limit)}`}</Label>
      {r.post === null
        ? <><Dot p={at(LB, 0, 0.5, 0.1)} color={NEG} r={0.12} /><Label position={[mx(LB, 0.1), my(LB, 0.5) + 0.3, 0]} size={0.105} color={NEG} anchorX="left">α = 0: no answer</Label></>
        : <Dot p={at(LB, a, r.post, 0.1)} color={AMB} r={0.12} />}
      <Readout p={[0.2, 1.9, 0]} size={0.112} gap={0.27} lines={[
        [`message: ${LAPLACE.MSG.join(' · ')}   (α = ${a})`, INK],
        ...r.probs.map((p) => [`${p.w}: spam ${p.s.toFixed(3)} · normal ${p.h.toFixed(3)}`, '#334155'] as [string, string]),
        [`score spam = ${r.s === 0 ? '0' : r.s.toExponential(2)}`, NEG],
        [`score normal = ${r.h === 0 ? '0' : r.h.toExponential(2)}`, BLU],
        [r.post === null ? 'both scores are 0: no answer' : `P(spam | message) = ${f2(r.post)}`, VIO],
      ]} />
      <Bar3 x={1.0} y0={-1.5} h={Math.min(1.1, r.pWinHam * 6 * g)} w={0.5} color={BLU} top={r.pWinHam.toFixed(3)} bottom="P(win | normal)" />
      <Bar3 x={3.7} y0={-1.5} h={Math.min(1.1, r.pMeetSpam * 6 * g)} w={0.5} color={NEG} top={r.pMeetSpam.toFixed(3)} bottom="P(meeting | spam)" />
      <Label position={[2.3, -2.35, 0]} size={0.1} color={GREY}>{`${LAPLACE.zeros} of ${LAPLACE.nWords} words have a zero count in one class; bar height ×6`}</Label>
    </group>
  );
}
export function LaplaceMovie() {
  const [a, setA] = useState<(typeof ALPHA_PICK)[number]>(1);
  return (
    <Movie3D key={a} duration={1.5} once onEnd={nextOnEnd(a, startFirst<typeof a>(ALPHA_PICK, 1), setA)} camera={[0, 0, 10.6]} caption={() => (a === 0 ? 'α = 0: a zero count kills a class' : 'Add α to every count: zeros vanish, big α blurs evidence')}
      controls={<Pills label="Smoothing α" opts={ALPHA_PICK} value={a} set={setA} name={(v) => `α = ${v}`} />}>
      <LaplaceScene a={a} />
    </Movie3D>
  );
}

/* ================= 5. LDA: pool the two shapes into one, boundary is a straight line ================= */
const PB: Box = { x0: -4.7, y0: -1.6, w: 5.0, h: 3.0, xr: GAP_RANGE, yr: SIZE_RANGE };
function PlotAxes({ b, title }: { b: Box; title: string }) {
  return (
    <Frame b={b} title={title}>
      <Label position={[b.x0 + b.w / 2, b.y0 - 0.5, 0]} size={0.11} color="#475569">asking price over estimate (%)</Label>
      {[-5, 5, 15, 25].map((v) => <Label key={v} position={[mx(b, v), b.y0 - 0.22, 0]} size={0.095} color={GREY}>{`${v}`}</Label>)}
      {[50, 100, 150].map((v) => <Label key={v} position={[b.x0 - 0.08, my(b, v), 0]} size={0.095} color={GREY} anchorX="right">{`${v}`}</Label>)}
    </Frame>
  );
}
const mixCov = (a: Cov, b: Cov, u: number): Cov => [[lerp(a[0][0], b[0][0], u), lerp(a[0][1], b[0][1], u)], [lerp(a[1][0], b[1][0], u), lerp(a[1][1], b[1][1], u)]];
const Pts = ({ b, only }: { b: Box; only?: BL[] }) => (
  <>{(only ?? [...BTRAIN, ...BVAL, ...BTEST]).map((l) => <mesh key={l.id} position={at(b, l.gap, l.size, 0.07)}>{l.part === 'train' ? <sphereGeometry args={[0.07, 12, 12]} /> : <octahedronGeometry args={[0.1]} />}<meshStandardMaterial color={COL(l.y)} /></mesh>)}</>
);
function LdaScene({ pooled }: { pooled: boolean }) {
  const t = useSceneTime(), u = pooled ? ease(seg(t, 0.3, 2.2)) : 0, a = ACC.lda;
  const mid = LDA.mid;
  return (
    <group>
      <PlotAxes b={PB} title={pooled ? 'LDA: one averaged shape for both classes' : 'each class has its own measured shape'} />
      {[FAST, SLOW].map((c) => (
        <group key={c.name}>
          <Ell b={PB} mu={c.mu} cov={mixCov(c.cov, POOLED, u)} k={1} color={COL(c.y)} />
          <Ell b={PB} mu={c.mu} cov={mixCov(c.cov, POOLED, u)} k={2} color={COL(c.y)} width={1.1} />
          <Dot p={at(PB, c.mu[0], c.mu[1], 0.09)} color={COL(c.y)} r={0.11} />
        </group>
      ))}
      <Seg a={at(PB, FAST.mu[0], FAST.mu[1], 0.05)} b={at(PB, SLOW.mu[0], SLOW.mu[1], 0.05)} color={GREY} dashed />
      <Dot p={at(PB, mid[0], mid[1], 0.1)} color={AMB} r={0.09} />
      {pooled && u > 0.9 && <Segs b={PB} segs={BOUNDARY.lda} />}
      <Pts b={PB} />
      <Readout p={[0.6, 2.25, 0]} size={0.112} gap={0.27} lines={pooled ? [
        ['pooled = class covariances averaged,', INK], ['weighted by class size', INK],
        [`variances: ${f1(POOLED[0][0])} (gap), ${Math.round(POOLED[1][1])} (size)`, VIO],
        [`covariance ${f1(POOLED[0][1])}`, VIO], ['', INK],
        ['the squared terms cancel in the log-odds:', INK],
        [`w = (${f3(LDA.w[0])}, ${f3(LDA.w[1])}),  b = ${f2(LDA.c0)}`, VIO],
        [`black line: gap = ${f1(LDA.gapAtMean)}% at ${f1(LDA.sMid)} m²`, INK],
        ['amber dot: midway between the means', '#b45309'], ['', INK],
        [`train ${pc(a.train)} · validation ${a.valN}/${BVAL.length} · test ${a.testN}/${BTEST.length}`, GREY],
      ] : [
        ['measured separately per class:', INK],
        [`fast: variances ${f1(FAST.vg)} and ${Math.round(FAST.vs)}`, POS], [`      covariance ${f1(FAST.cgs)}`, POS],
        [`slow: variances ${f1(SLOW.vg)} and ${Math.round(SLOW.vs)}`, NEG], [`      covariance ${f1(SLOW.cgs)}`, NEG], ['', INK],
        ['LDA throws these differences away', INK], ['and keeps one shape: press "one shared shape"', GREY], ['', INK],
        ['dashed line: joins the two class means', GREY],
      ]} />
    </group>
  );
}
export function LdaMovie() {
  const [p, setP] = useState<'own' | 'shared'>('shared');
  return (
    <Movie3D key={p} duration={2.6} once onEnd={nextOnEnd(p, startFirst<typeof p>(['own', 'shared'], 'shared'), setP)} camera={[0, 0, 10.6]} caption={() => (p === 'own' ? 'Two classes, two measured shapes' : 'One shared shape: the boundary is a straight line')}
      controls={<Pills label="Shape" opts={['own', 'shared'] as const} value={p} set={setP} name={(v) => (v === 'own' ? 'own shapes (measured)' : 'one shared shape')} />}>
      <LdaScene pooled={p === 'shared'} />
    </Movie3D>
  );
}

/* ================= 6. QDA: own shapes, a curved boundary, seen up close and zoomed out ================= */
function QdaScene({ zoom }: { zoom: boolean }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 1.6));
  const b: Box = zoom ? { ...PB, xr: WIDE.xr, yr: WIDE.yr } : PB;
  const qa = ACC.qda, la = ACC.lda;
  return (
    <group>
      <PlotAxes b={b} title={zoom ? 'zoomed out: the boundary is a curve, the straight line is a chord' : 'QDA: each class keeps its own shape'} />
      <Heat b={b} f={WIDE.pf('qda')} res={64} />
      {[FAST, SLOW].map((c) => (
        <group key={c.name}>
          <Ell b={b} mu={c.mu} cov={c.cov} k={1} color={COL(c.y)} grow={u} />
          <Ell b={b} mu={c.mu} cov={c.cov} k={2} color={COL(c.y)} grow={u} width={1.1} />
        </group>
      ))}
      <Segs b={b} segs={zoom ? WIDE.qda : BOUNDARY.qda} />
      <Segs b={b} segs={zoom ? WIDE.lda : BOUNDARY.lda} color={VIO} width={1.8} dashed />
      <Pts b={b} />
      <Readout p={[0.6, 2.25, 0]} size={0.112} gap={0.27} lines={[
        ['solid black: QDA boundary (curve)', INK], ['dashed violet: LDA boundary (line)', VIO], ['', INK],
        [`slow flats spread wider: size σ² ${Math.round(SLOW.vs)} vs ${Math.round(FAST.vs)}`, NEG],
        [`the wider class wins far out on both sides`, INK],
        [`along size at gap 5%, QDA flips ${CURVE.flipsAlongSize} times`, INK], ['', INK],
        ['numbers to estimate with 2 features, 2 classes:', INK],
        [`naive Bayes ${PCOUNT.nb} · LDA ${PCOUNT.lda} · QDA ${PCOUNT.qda}`, VIO], ['', INK],
        [`QDA: train ${pc(qa.train)} · val ${qa.valN}/${BVAL.length} · test ${qa.testN}/${BTEST.length}`, INK],
        [`LDA: train ${pc(la.train)} · val ${la.valN}/${BVAL.length} · test ${la.testN}/${BTEST.length}`, VIO],
      ]} />
    </group>
  );
}
export function QdaMovie() {
  const [z, setZ] = useState<'near' | 'far'>('near');
  return (
    <Movie3D key={z} duration={2.0} once onEnd={nextOnEnd(z, startFirst<typeof z>(['near', 'far'], 'near'), setZ)} camera={[0, 0, 10.6]} caption={() => (z === 'near' ? 'Own shape per class: the boundary bends' : 'Zoom out: QDA bends, LDA stays straight')}
      controls={<Pills label="View" opts={['near', 'far'] as const} value={z} set={setZ} name={(v) => (v === 'near' ? 'around the data' : 'zoomed far out')} />}>
      <QdaScene zoom={z === 'far'} />
    </Movie3D>
  );
}

/* ================= 7. LDA as dimensionality reduction ================= */
const AB: Box = { x0: -5.0, y0: -1.5, w: 3.4, h: 3.4, xr: [-2.6, 2.6], yr: [-2.6, 2.6] };
const JB: Box = { x0: 0.7, y0: -1.5, w: 4.0, h: 2.0, xr: [0, 180], yr: [0, PSWEEP.jMax * 1.12] };
const DIRS = [{ k: 'gap', deg: 0, name: 'along price gap' }, { k: 'size', deg: 90, name: 'along size' }, { k: 'pca', deg: PSWEEP.pcaDeg, name: 'PCA direction (ignores labels)' }, { k: 'lda', deg: PSWEEP.best.deg, name: 'LDA direction' }] as const;
function ProjScene({ target }: { target: number }) {
  const t = useSceneTime(), deg = target * ease(seg(t, 0.3, 2.2));
  const rad = (deg * Math.PI) / 180, uv: [number, number] = [Math.cos(rad), Math.sin(rad)];
  const J = PSWEEP.Jat(deg);
  const proj = BTRAIN.map((l) => { const z = zOfL(l), s = z[0] * uv[0] + z[1] * uv[1]; return { l, z, q: [s * uv[0], s * uv[1]] as [number, number] }; });
  return (
    <group>
      <Frame b={AB} title="training listings, standardised" xl="price gap across, size up" />
      <Seg a={at(AB, -2.5 * uv[0], -2.5 * uv[1], 0.03)} b={at(AB, 2.5 * uv[0], 2.5 * uv[1], 0.03)} color={VIO} width={2.6} />
      <Line segments points={proj.flatMap((p) => [at(AB, p.z[0], p.z[1], 0.02), at(AB, p.q[0], p.q[1], 0.02)])} color="#cbd5e1" lineWidth={1} />
      {proj.map((p) => <Dot key={`a${p.l.id}`} p={at(AB, p.z[0], p.z[1], 0.05)} color={COL(p.l.y)} r={0.05} />)}
      {proj.map((p) => <mesh key={`q${p.l.id}`} position={at(AB, p.q[0], p.q[1], 0.08)}><octahedronGeometry args={[0.055]} /><meshStandardMaterial color={COL(p.l.y)} /></mesh>)}
      <Frame b={JB} title="class separation, for every possible axis">
        {[0, 45, 90, 135, 180].map((v) => <Label key={v} position={[mx(JB, v), JB.y0 - 0.22, 0]} size={0.1} color={GREY}>{String(v)}</Label>)}
        {[0, 4, 8].map((v) => <Label key={v} position={[JB.x0 - 0.08, my(JB, v), 0]} size={0.1} color={GREY} anchorX="right">{String(v)}</Label>)}
        <Label position={[JB.x0 + JB.w / 2, JB.y0 - 0.5, 0]} size={0.11} color="#475569">axis angle (degrees)</Label>
      </Frame>
      <Poly b={JB} xy={PSWEEP.curve.map((c) => [c.deg, c.J] as [number, number])} color={VIO} width={2.4} />
      <Dot p={at(JB, deg, J, 0.1)} color={AMB} r={0.12} />
      <Readout p={[0.7, 2.0, 0]} size={0.112} lines={[
        [`axis at ${Math.round(deg)} degrees`, INK],
        [`separation (gap between class means)² / spread: ${f1(J)}`, VIO],
        [`best possible: ${f1(PSWEEP.jMax)} at ${PSWEEP.best.deg} degrees = LDA`, POS],
        [`PCA axis (${Math.round(PSWEEP.pcaDeg)} degrees) scores ${f1(PSWEEP.Jat(PSWEEP.pcaDeg))}`, ORG],
      ]} />
    </group>
  );
}
export function LdaProjMovie() {
  const [d, setD] = useState<(typeof DIRS)[number]['k']>('lda');
  const dir = DIRS.find((x) => x.k === d)!;
  return (
    <Movie3D key={d} duration={2.8} once onEnd={nextOnEnd(d, startFirst<typeof d>(DIRS.map((x) => x.k), 'lda'), setD)} camera={[0, 0, 10.6]} caption={() => 'Project onto one axis: LDA keeps the classes apart'}
      controls={<Pills label="Axis" opts={DIRS.map((x) => x.k)} value={d} set={setD} name={(v) => DIRS.find((x) => x.k === v)!.name} />}>
      <ProjScene target={dir.deg} />
    </Movie3D>
  );
}

/* ================= 8. which wins: validation error vs training-set size ================= */
const SB: Box = { x0: -4.7, y0: -1.5, w: 6.0, h: 3.2, xr: [0, SIZES.length - 1], yr: [0.1, 0.42] };
const MC: Record<'nb' | 'lda' | 'qda', string> = { nb: AMB, lda: VIO, qda: BLU };
function SampleScene({ k }: { k: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.6)), row = SAMPLE.rows[k], win = SAMPLE.winner(row);
  return (
    <group>
      <Frame b={SB} title="validation error vs number of training listings">
        {SIZES.map((n, i) => <Label key={n} position={[mx(SB, i), SB.y0 - 0.22, 0]} size={0.1} color={GREY}>{String(n)}</Label>)}
        {[0.1, 0.2, 0.3, 0.4].map((v) => <Label key={v} position={[SB.x0 - 0.08, my(SB, v), 0]} size={0.1} color={GREY} anchorX="right">{pc(v)}</Label>)}
        <Label position={[SB.x0 + SB.w / 2, SB.y0 - 0.5, 0]} size={0.11} color="#475569">training listings (n)</Label>
      </Frame>
      <Seg a={at(SB, 0, SAMPLE.bayes, 0.04)} b={at(SB, SIZES.length - 1, SAMPLE.bayes, 0.04)} color={GREY} dashed />
      <Label position={[mx(SB, SIZES.length - 1), my(SB, SAMPLE.bayes) - 0.18, 0]} size={0.1} color={GREY} anchorX="right">{`floor with the true shapes ${pc1(SAMPLE.bayes)}`}</Label>
      {(['nb', 'lda', 'qda'] as const).map((m) => (
        <group key={m}>
          <Poly b={SB} xy={SAMPLE.rows.map((r, i) => [i, lerp(SB.yr[0] + 0.0, r[m], g)] as [number, number])} color={MC[m]} width={2.6} />
          <Dot p={at(SB, k, lerp(SB.yr[0], row[m], g), 0.1)} color={MC[m]} r={0.1} />
        </group>
      ))}
      <Seg a={at(SB, k, SB.yr[0], 0.02)} b={at(SB, k, SB.yr[1], 0.02)} color="#cbd5e1" width={1.2} />
      <Readout p={[1.6, 1.9, 0]} size={0.115} lines={[
        [`n = ${row.n} training listings`, INK],
        [`${MODEL_NAME.nb}: ${pc1(row.nb)}`, AMB], [`${MODEL_NAME.lda}: ${pc1(row.lda)}`, VIO], [`${MODEL_NAME.qda}: ${pc1(row.qda)}`, BLU], ['', INK],
        [`lowest error here: ${MODEL_NAME[win]}`, MC[win]], ['', INK],
        [`each point: mean of ${SAMPLE.reps} fits,`, GREY], [`scored on ${SAMPLE.nVal} fresh listings`, GREY],
      ]} />
    </group>
  );
}
export function SampleMovie() {
  const [k, setK] = useState<0 | 1 | 2 | 3 | 4 | 5 | 6 | 7>(1);
  return (
    <Movie3D key={k} duration={1.8} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1, 2, 3, 4, 5, 6, 7], 1), setK)} camera={[0, 0, 10.6]} caption={() => 'Few listings: simple wins. Many: flexible wins'}
      controls={<Pills label="Training listings" opts={[0, 1, 2, 3, 4, 5, 6, 7] as const} value={k} set={setK} name={(v) => `n = ${SIZES[v]}`} />}>
      <SampleScene k={k} />
    </Movie3D>
  );
}
