/**
 * Bandit story movies, part 2: UCB, Thompson sampling, the definition of regret, regret curves over seeded runs.
 * Every movie: the arithmetic on one concrete run, then the picture, then the general view. Numbers: bandStoryData.ts.
 */
import type { ReactNode } from 'react';
import {
  ArmsPanel, Axes, COL, CX, Curve, HandFrames, Label, Mv, Poly, R, RegretChart, Seg, StepCard, bx, by, hdur, n2, sp, timesFor, tt, useSceneTime, type Bx, type Frame,
} from './BandKit';
import { ARM_COL, GAP, HG, HT, HU, MEANS, MU_STAR, P, RG, RG_SUM, GR5, GR5_MEAN, TS_STAGES, UCB_C, UCB_STAGES, at, betaMean, betaPdf, n2 as f2, n3, sharePct, type Tr } from './bandStoryData';

const qv = (q: number[]) => `(${q.map(n2).join(', ')})`;
const nm = (a: number) => `arm ${a + 1}`;
const bonusOf = (s: Tr) => s.score!.map((v, i) => v - s.Qb[i]);

/* ================= 5. UCB ================= */
type K5 = 'hand' | 'pic' | 'gen';
function UcbHand() {
  const a = HU[3], b = HU[9], ba = bonusOf(a), bb = bonusOf(b);
  const fa: Frame = { Q: a.Qb, n: a.nb, bonus: ba, hi: a.a }, fb: Frame = { Q: b.Qb, n: b.nb, bonus: bb, hi: b.a };
  const rows: ReactNode[] = [
    <>score = Q + c√(ln t / n), c = {UCB_C}</>, `t=4: ln 4 = ${f2(Math.log(4), 3)}, n = ${qv(a.nb)}`,
    `arm 1: ${n2(a.Qb[0])} + √(${f2(Math.log(4), 3)}/${a.nb[0]}) = ${n2(a.score![0])}`, `arms 2, 3: 0 + √(${f2(Math.log(4), 3)}/1) = ${n2(a.score![1])}`, <>pick {sp(COL.blu, nm(a.a))}, the highest</>,
    `t=10: ln 10 = ${f2(Math.log(10), 3)}, n = ${qv(b.nb)}`, ...[0, 1, 2].map((i) => `${nm(i)}: ${n2(b.Qb[i])} + √(${f2(Math.log(10), 2)}/${b.nb[i]}) = ${n2(b.score![i])}`), <>pick {sp(COL.grn, nm(b.a))}, thin data means big bonus</>,
  ];
  const frames: Frame[] = [fa, fa, fa, fa, fa, fb, fb, fb, fb, fb];
  return <HandFrames frames={frames} times={timesFor(rows.length, 0.5, 0.8)} rows={rows} title="UCB scores, by hand" tone="amber" panel="Q (colour) + bonus (violet)" />;
}
function UcbPic() {
  const t = useSceneTime(), k = t < 2.7 ? 0 : t < 5.4 ? 1 : 2, s = UCB_STAGES[k], f: Frame = { Q: s.Qb, n: s.nb, bonus: bonusOf(s), hi: s.a };
  return (
    <group>
      <ArmsPanel f={f} truth title={`after ${s.t - 1} pulls: Q (colour) + bonus (violet)`} />
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="the bonus shrinks with n" times={[0.5, 1.4, 2.3, 3.2, 4.1, 5.0, 6.0]} rows={UCB_STAGES.flatMap((st) => [`t=${st.t}  n = ${qv(st.nb)}`, `bonus = ${qv(bonusOf(st))}`]).concat([`arm 3 is still under-sampled: n = ${UCB_STAGES[2].nb[2]}`])} />
    </group>
  );
}
function UcbGen() {
  const u = P.ucb, e = P.eps01, sl = (c: number[]) => (at(c, 1000) - at(c, 500)) / 500;
  return <RegretChart keys={['greedy', 'eps01', 'ucb']} bold="ucb" ymax={100} band title="UCB over 200 seeded runs" tone="amber" rows={[
    `regret at t=1000: ${f2(at(u.mean, 1000), 1)} (ε=0.1: ${f2(at(e.mean, 1000), 1)})`, `stuck runs: ${sharePct(u.stuck)}%`, `slope t=500→1000: ${f2(sl(u.mean), 3)} per pull`, `ε=0.1 slope: ${f2(sl(e.mean), 3)} per pull`, <>{sp(COL.org, 'close at 1000 pulls; UCB’s should keep falling')}</>]} />;
}
export function UcbMovie() {
  return <Mv<K5> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(10, 2.4), pic: hdur(7, 3), gen: hdur(5, 3.8) }}
    cap={{ hand: '1 · Score = estimate + a bonus for being unsure', pic: '2 · The bonus melts away as an arm is pulled', gen: '3 · 200 runs: never stuck, curve bends' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <UcbHand /> : k === 'pic' ? <UcbPic /> : <UcbGen />)} />;
}

/* ================= 6. Thompson ================= */
type K6 = 'hand' | 'pic' | 'gen';
const pr = (ab: [number, number]) => `Beta(${ab[0]}, ${ab[1]})`;
const sdBeta = (a: number, b: number) => Math.sqrt((a * b) / ((a + b) ** 2 * (a + b + 1)));
function TsHand() {
  const rows: ReactNode[] = ['every arm starts at Beta(1, 1)'], frames: Frame[] = [{ Q: [0.5, 0.5, 0.5], n: [0, 0, 0] }];
  for (let t = 1; t <= 4; t++) {
    const s = HT[t - 1], m = s.abAfter!.map(([a, b]) => betaMean(a, b));
    rows.push(<>{`t${t} draws ${s.samp!.map((v) => n2(v)).join(' ')} → `}{sp(ARM_COL[s.a], nm(s.a))}</>, `   r=${s.r}: ${nm(s.a)} → ${pr(s.abAfter![s.a])}`);
    frames.push({ Q: s.abAfter!.map(([a, b]) => betaMean(a, b)), n: s.n, hi: s.a }, { Q: m, n: s.n, hi: s.a });
  }
  const l = HT[3];
  rows.push(`means α/(α+β) = ${qv(l.abAfter!.map(([a, b]) => betaMean(a, b)))}`);
  frames.push({ Q: l.abAfter!.map(([a, b]) => betaMean(a, b)), n: l.n });
  return <HandFrames frames={frames} times={timesFor(rows.length, 0.5, 0.78)} rows={rows} title="Thompson sampling, by hand" tone="green" panel="posterior mean α / (α + β)" />;
}
function TsPic() {
  const t = useSceneTime(), k = t < 2.8 ? 0 : t < 5.6 ? 1 : 2, st = TS_STAGES[k], b: Bx = { x0: -5.2, y0: -1.1, w: 6.6, h: 2.8, xr: [0, 1], yr: [0, 9] };
  return (
    <group>
      <Axes b={b} title={`posterior of each arm after ${st.t} pulls`} xl="click rate" xt={[0, 0.25, 0.5, 0.75, 1]} yt={[]} ts={0.11}>
        {[0, 1, 2].map((a) => <Seg key={`m${a}`} a={[bx(b, MEANS[a]), b.y0]} b={[bx(b, MEANS[a]), b.y0 + b.h]} color={ARM_COL[a]} width={1.2} dashed />)}
        {[0, 1, 2].map((a) => <Curve key={a} b={b} f={betaPdf(...st.abAfter![a])} color={ARM_COL[a]} width={3} />)}
        {[0, 1, 2].map((a) => <Label key={`l${a}`} position={[b.x0 + 0.3, b.y0 + b.h - 0.2 - a * 0.22, 0.1]} size={0.11} color={ARM_COL[a]} anchorX="left">{`${nm(a)}: ${pr(st.abAfter![a])}`}</Label>)}
      </Axes>
      <Label position={[-1.9, -1.75, 0.1]} size={0.11} color={COL.slate}>dashed = true click rate; narrower hump = more sure</Label>
      <StepCard position={[CX, 0.1, 0]} tone="green" title="curves narrow around the truth" times={[0.5, 1.4, 2.3, 3.2, 4.1, 5.0]} rows={[
        'curve height = how sure we are', ...TS_STAGES.map((s) => `after ${s.t}: arm 3 ${pr(s.abAfter![2])}, mean ${f2(betaMean(...s.abAfter![2]), 2)}`),
        `spread after 100: ${f2(sdBeta(...TS_STAGES[2].abAfter![2]), 3)} (arm 3)`, `arm 1 after 100: ${pr(TS_STAGES[2].abAfter![0])}`]} />
    </group>
  );
}
function TsGen() {
  const e = P.ts;
  return <RegretChart keys={['ts', 'ucb', 'eps01', 'greedy']} bold="ts" ymax={100} band title="Thompson over 200 seeded runs" tone="green" rows={[
    `regret at t=1000: ${f2(at(e.mean, 1000), 1)}`, `UCB ${f2(at(P.ucb.mean, 1000), 1)}, ε=0.1 ${f2(at(P.eps01.mean, 1000), 1)}, greedy ${f2(at(P.greedy.mean, 1000), 1)}`, `arm 3 gets ${sharePct(e.share[2])}% of the pulls`, `stuck runs: ${sharePct(e.stuck)}%`, <>{sp(COL.grn, 'explores in proportion to being possibly best')}</>]} />;
}
export function ThompsonMovie() {
  return <Mv<K6> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(10, 2.4), pic: hdur(6, 3.4), gen: hdur(5, 3.8) }}
    cap={{ hand: '1 · Draw a plausible click rate per arm, pull the highest', pic: '2 · Posteriors narrow as pulls arrive', gen: '3 · 200 runs: lowest regret here' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <TsHand /> : k === 'pic' ? <TsPic /> : <TsGen />)} />;
}

/* ================= 7. regret ================= */
type K7 = 'hand' | 'pic' | 'gen';
function RegHand() {
  const t = useSceneTime(), N = 12, b: Bx = { x0: -5.0, y0: -1.1, w: 5.8, h: 2.9, xr: [0, N], yr: [0, 3.5] };
  const times = timesFor(10, 0.5, 0.8), shown = times.slice(1, 8).filter((tm) => t >= tm).length + (t >= times[8] ? N - 7 : 0);
  const cnt = [0, 1, 2].map((a) => HG.filter((s) => s.a === a).length);
  const xy: [number, number][] = [[0, 0], ...RG.slice(0, Math.max(0, shown)).map((v, i) => [i + 1, v] as [number, number])];
  const rows: ReactNode[] = ['regret of a pull = 0.6 − (true mean of arm)'];
  for (let i = 0; i < 7; i++) rows.push(`t${i + 1} ${nm(HG[i].a)}: 0.6−${n2(MEANS[HG[i].a])} = ${n2(GAP[HG[i].a])}   R = ${n2(RG[i])}`);
  rows.push(<>after 12 pulls: R = {sp(COL.red, n2(RG_SUM))}</>, `check: ${[0, 1, 2].map((a) => `${n2(GAP[a])}×${cnt[a]}`).join(' + ')} = ${n2(RG_SUM)}`);
  return (
    <group>
      <Axes b={b} title="cumulative regret of the greedy run" xl="pull number t" xt={[0, 3, 6, 9, 12]} yt={[0, 1, 2, 3]} ts={0.11}>
        <Poly b={b} xy={xy} color={COL.red} width={3} />
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="regret of the greedy run" times={times} rows={rows} />
    </group>
  );
}
function RegPic() {
  const g = P.greedy;
  return <RegretChart keys={['greedy']} bold="greedy" runs ymax={300} shares={false} title="five greedy runs and their average" tone="rose" rows={[
    ...g.runs.map((c, i) => `run ${i + 1}: regret at 1000 = ${f2(at(c, 1000), 1)}`), `their mean: ${f2(g.runs.reduce((s, c) => s + at(c, 1000), 0) / 5, 1)}`, <>bold line = mean of all 200: {sp(COL.red, f2(at(g.mean, 1000), 1))}</>]} />;
}
function RegGen() {
  const row = (k: 'greedy' | 'ts') => { const sh = P[k].share; return `${k === 'ts' ? 'TS    ' : 'greedy'} ${[0, 1].map((a) => `${f2(GAP[a], 1)}×${f2(sh[a] * 1000, 0)}`).join(' + ')} = ${f2(at(P[k].mean, 1000), 1)}`; };
  return <RegretChart keys={['greedy', 'ts']} ymax={100} title="regret = Σ gap × pulls" tone="teal" rows={[
    <>R_T = Σₐ Δₐ · E[nₐ(T)]</>, 'Δ = (0.3, 0.1, 0), pulls at T = 1000:', row('greedy'), row('ts'), `arm 3 has Δ = 0, so only wrong pulls count`, <>{sp(COL.teal, 'every wrong pull adds its gap, forever')}</>]} />;
}
export function RegretMovie() {
  return <Mv<K7> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(10, 2.4), pic: hdur(7, 3.6), gen: hdur(6, 3.8) }}
    cap={{ hand: '1 · Regret of a run: add up the gap of every pull', pic: '2 · Runs differ; the average is what we compare', gen: '3 · Regret = Σ gap × number of pulls' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <RegHand /> : k === 'pic' ? <RegPic /> : <RegGen />)} />;
}

/* ================= 8. regret curves ================= */
type K8 = 'hand' | 'pic' | 'gen';
function AvgHand() {
  const t = useSceneTime(), b: Bx = { x0: -5.0, y0: -1.1, w: 5.8, h: 2.9, xr: [0, 6], yr: [0, 50] }, times = timesFor(9, 0.5, 0.8);
  return (
    <group>
      <Axes b={b} title="greedy regret at t = 100, five runs" yt={[0, 10, 20, 30, 40, 50]} ts={0.1}>
        {GR5.map((v, i) => (
          <group key={i}>
            <R x={bx(b, i + 0.55)} y={b.y0} w={0.7} h={(by(b, v) - b.y0) * Math.min(1, tt(t, 0.5 + i * 0.8, 1.1 + i * 0.8))} color={COL.red} opacity={0.6} z={0.05} />
            <Label position={[bx(b, i + 0.9), b.y0 - 0.17, 0.1]} size={0.11} color={COL.slate}>{`run ${i + 1}`}</Label>
          </group>
        ))}
        {t >= times[6] && <Seg a={[bx(b, 0.3), by(b, GR5_MEAN)]} b={[bx(b, 5.7), by(b, GR5_MEAN)]} color={COL.ink} width={2.4} dashed z={0.12} />}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="slate" title="averaging, by hand" times={times} rows={[
        'greedy regret at t = 100:', ...GR5.map((v, i) => `run ${i + 1}: ${f2(v, 1)}`), `sum = ${f2(GR5.reduce((a, c) => a + c, 0), 1)}`, <>mean = sum / 5 = {sp(COL.ink, f2(GR5_MEAN, 1))}</>, `over 200 runs: ${f2(at(P.greedy.mean, 100), 1)}`]} />
    </group>
  );
}
function AvgPic() {
  return <RegretChart keys={['greedy', 'eps01', 'ucb', 'ts']} ymax={100} shares={false} title="four policies, 200 runs each" tone="slate" rows={[
    `t=100:  ${(['greedy', 'eps01', 'ucb', 'ts'] as const).map((k) => f2(at(P[k].mean, 100), 1)).join(' / ')}`, `t=1000: ${(['greedy', 'eps01', 'ucb', 'ts'] as const).map((k) => f2(at(P[k].mean, 1000), 1)).join(' / ')}`, '(greedy / ε=0.1 / UCB / Thompson)', 'every point is a mean over 200 runs']} />;
}
function AvgGen() {
  return <RegretChart keys={['ts', 'ucb', 'eps01']} bold="ts" ymax={80} band title="the three that explore, zoomed" tone="slate" rows={[
    `10th–90th percentile at t=1000 (TS): ${f2(at(P.ts.p10, 1000), 1)}–${f2(at(P.ts.p90, 1000), 1)}`, `(ε=0.1): ${f2(at(P.eps01.p10, 1000), 1)}–${f2(at(P.eps01.p90, 1000), 1)}`, `(UCB): ${f2(at(P.ucb.p10, 1000), 1)}–${f2(at(P.ucb.p90, 1000), 1)}`, `ε=0.01 average: ${f2(at(P.eps001.mean, 1000), 1)}`, <>{sp(COL.slate, 'one run is luck; compare means and spread')}</>]} />;
}
export function CurvesMovie() {
  return <Mv<K8> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(9, 2.4), pic: hdur(4, 4), gen: hdur(5, 3.8) }}
    cap={{ hand: '1 · How a point on an average curve is made', pic: '2 · Four policies, averaged', gen: '3 · The spread across runs' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <AvgHand /> : k === 'pic' ? <AvgPic /> : <AvgGen />)} />;
}
void MU_STAR; void n3;
