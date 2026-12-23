/**
 * Bandit story movies, part 1: the problem, the estimate, greedy, epsilon-greedy.
 * Every movie: the arithmetic on one concrete run (card rows appear), then the picture, then the general view. Numbers: bandStoryData.ts.
 */
import {
  ArmsPanel, Axes, COL, CX, HandFrames, Label, Mv, Poly, R, RegretChart, RunPic, Seg, StepCard, bx, by, hdur, n2, sp, timesFor, tt, useSceneTime, type Bx, type Frame,
} from './BandKit';
import { ARM_COL, EPS, GAP, HE, HG, LONG_E, LONG_G, MEANS, P, QTRACK, EST, STREAM, W_AVG, W_CONST, W_INIT, at, n2 as f2, sharePct, type Tr } from './bandStoryData';

const fr = (s: Tr): Frame => ({ Q: s.Q, n: s.n, hi: s.a });
const zero: Frame = { Q: [0, 0, 0], n: [0, 0, 0] };
const qv = (q: number[]) => `(${q.map(n2).join(', ')})`;
const nm = (a: number) => `arm ${a + 1}`;
const sub = ['₁', '₂', '₃'];
/** "t4 arm 1, r=1: Q₁ = 1+(1−1)/2 = 1" */
const upd = (s: Tr) => `t${s.t} ${nm(s.a)}, r=${s.r}: Q${sub[s.a]} = ${n2(s.Qb[s.a])}+(${s.r}−${n2(s.Qb[s.a])})/${s.nb[s.a] + 1} = ${n2(s.Q[s.a])}`;

/* ================= 1. the problem ================= */
type K1 = 'hand' | 'pic' | 'gen';
function ProbHand() {
  const s = [HG[0], HG[1], HG[2]], f3 = fr(HG[2]);
  const frames: Frame[] = [zero, fr(s[0]), fr(s[1]), fr(s[2]), f3, { ...f3, hi: 0 }, { ...f3, hi: 0 }, { ...f3, hi: 2 }];
  const rows = [
    'three arms, true click rates hidden',
    `pull arm 1 → r = ${s[0].r}`, `pull arm 2 → r = ${s[1].r}`, `pull arm 3 → r = ${s[2].r}`,
    `Q = ${qv(f3.Q)}`, <>greedy would now pick {sp(COL.blu, 'arm 1')} (Q = 1)</>, <>truth: arm 1 pays only {sp(COL.red, n2(MEANS[0]))}</>, <>arm 3 pays {sp(COL.grn, n2(MEANS[2]))}, but drew {s[2].r}</>,
  ];
  return <HandFrames frames={frames} times={timesFor(8)} rows={rows} title="first three pulls, by hand" tone="blue" truthFrom={6} />;
}
function ProbPic() {
  const f = fr(HG[2]), sd = MEANS.map((m) => Math.sqrt(m * (1 - m)));
  return <HandFrames frames={[{ ...f, hi: undefined }]} times={timesFor(7)} truthFrom={0} title="one pull is a coin flip" tone="rose" rows={[
    'a pull pays 1 (click) or 0',
    `spread of one pull: √(μ(1−μ))`, `arm 1: √(0.3×0.7) = ${f2(sd[0])}`, `arm 2: √(0.5×0.5) = ${f2(sd[1])}`, `arm 3: √(0.6×0.4) = ${f2(sd[2])}`,
    <>{sp(COL.red, 'noise is as big as the gaps')}</>, 'three pulls cannot rank the arms',
  ]} extra={() => null} />;
}
function ProbGen() {
  const t = useSceneTime(), g = tt(t, 1, 2.5);
  const f: Frame = { Q: MEANS, bonus: GAP.map((x) => x * g), bonusColor: '#fca5a5' };
  return (
    <group>
      <ArmsPanel f={f} truth title="true mean + the gap to the best arm (red)" />
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="what a wrong pull costs" times={[0.5, 1.4, 2.3, 3.2, 4.1, 5.0, 5.9]} rows={[
        'gap Δ = best mean − arm mean', `arm 1: ${f2(MEANS[2])} − ${f2(MEANS[0])} = ${f2(GAP[0])}`, `arm 2: ${f2(MEANS[2])} − ${f2(MEANS[1])} = ${f2(GAP[1])}`, `arm 3: ${f2(MEANS[2])} − ${f2(MEANS[2])} = ${f2(GAP[2])}`,
        <>100 pulls of arm 1 lose {sp(COL.red, `${f2(GAP[0] * 100)}`)} clicks</>, <>100 pulls of arm 2 lose {sp(COL.red, `${f2(GAP[1] * 100)}`)} clicks</>, 'learning costs pulls: explore vs exploit']} />
    </group>
  );
}
export function ProblemMovie() {
  return <Mv<K1> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(8), pic: hdur(7), gen: hdur(7) }}
    cap={{ hand: '1 · Three pulls, then the first decision', pic: '2 · Why three pulls cannot be trusted', gen: '3 · Every wrong pull has a price: the gap' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <ProbHand /> : k === 'pic' ? <ProbPic /> : <ProbGen />)} />;
}

/* ================= 2. the estimate ================= */
type K2 = 'hand' | 'pic' | 'gen';
function EstHand() {
  const t = useSceneTime(), times = [0.5, 1.4, 2.3, 3.2, 4.1, 5.0, 5.9, 6.8], sh = (k: number) => t >= times[k];
  return (
    <group>
      <Label position={[-2.2, 2.0, 0.1]} size={0.13} color={COL.slate}>the first five pulls of arm 3, and Q after each</Label>
      {EST.map((e, i) => {
        const x = -4.6 + i * 1.25, on = sh(i + 1);
        return (
          <group key={i}>
            <R x={x - 0.4} y={0.8} w={0.8} h={0.7} color={e.r ? '#bbf7d0' : '#fee2e2'} opacity={on ? 1 : 0.15} z={0.05} />
            <Label position={[x, 1.15, 0.1]} size={0.2} color={COL.ink}>{on ? String(e.r) : ''}</Label>
            <Label position={[x, 1.65, 0.1]} size={0.11} color={COL.slate}>{`n = ${e.n}`}</Label>
            {on && <Label position={[x, 0.45, 0.1]} size={0.16} color={COL.grn}>{`Q = ${n2(e.Q)}`}</Label>}
            {on && <Label position={[x, 0.1, 0.1]} size={0.1} color={COL.slate}>{`sum ${e.sum}`}</Label>}
          </group>
        );
      })}
      {sh(7) && <Label position={[-2.2, -0.6, 0.1]} size={0.15} color={COL.org}>both ways give the same number; the incremental one keeps only Q and n</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="Q of arm 3, two ways" times={times} rows={[
        <>arm 3 pays r = {sp(COL.ink, STREAM[2].slice(0, 5).join(', '))}</>,
        ...EST.map((e) => `n=${e.n}  Q = ${n2(e.Qprev)} + (${e.r}−${n2(e.Qprev)})/${e.n} = ${n2(e.Q)}`),
        `sample average: ${EST[4].sum}/5 = ${n2(EST[4].avg)}`, <>{sp(COL.grn, 'same value, no list kept')}</>]} />
    </group>
  );
}
function EstPic() {
  const t = useSceneTime(), b: Bx = { x0: -5.0, y0: -1.1, w: 5.8, h: 2.9, xr: [0, 100], yr: [0, 1] }, k = Math.max(2, Math.floor(tt(t, 0.4, 5.4) * 100));
  const band = (s: number) => Array.from({ length: 99 }, (_, i) => [i + 2, Math.min(1, Math.max(0, 0.6 + s * Math.sqrt(0.6 * 0.4 / (i + 2))))] as [number, number]);
  return (
    <group>
      <Axes b={b} title="running sample average of arm 3, 100 pulls" xl="n (pulls of arm 3)" xt={[0, 25, 50, 75, 100]} yt={[0, 0.5, 1]} ts={0.11}>
        <Seg a={[bx(b, 0), by(b, 0.6)]} b={[bx(b, 100), by(b, 0.6)]} color={COL.ink} width={1.4} dashed />
        <Poly b={b} xy={band(1)} color="#86efac" width={1.2} /><Poly b={b} xy={band(-1)} color="#86efac" width={1.2} />
        <Poly b={b} xy={QTRACK.slice(0, k).map((v, i) => [i + 1, v] as [number, number])} color={COL.grn} width={2.8} />
      </Axes>
      <Label position={[-1.8, -1.9, 0.1]} size={0.11} color={COL.slate}>dashed = true 0.6; green band = ±√(0.6×0.4/n), the typical error</Label>
      <StepCard position={[CX, 0.1, 0]} tone="green" title="the error shrinks like 1/√n" from={0.6} gap={0.9} rows={[
        `n = 5:    ±√(0.24/5) = ±${f2(Math.sqrt(0.24 / 5))}`, `n = 25:   ±√(0.24/25) = ±${f2(Math.sqrt(0.24 / 25))}`, `n = 100:  ±√(0.24/100) = ±${f2(Math.sqrt(0.24 / 100))}`,
        `Q after 5 pulls: ${n2(QTRACK[4])}`, `Q after 25: ${n2(QTRACK[24])}`, `Q after 100: ${n2(QTRACK[99])}`, <>four times the data, half the error</>]} />
    </group>
  );
}
function EstGen() {
  const t = useSceneTime(), b: Bx = { x0: -5.0, y0: -1.0, w: 6.4, h: 1.5, xr: [0, 10], yr: [0, 0.16] };
  const bars = (w: number[], y: number, col: string, name: string, extra?: number) => (
    <group>
      <Label position={[b.x0 + 0.05, y + 0.78, 0.1]} size={0.12} color={col} anchorX="left">{name}</Label>
      {w.map((v, k) => <R key={k} x={b.x0 + 0.3 + (9 - k) * 0.6} y={y} w={0.5} h={v * 4.2 * Math.min(1, tt(t, 0.5 + k * 0.15, 1 + k * 0.15))} color={col} opacity={0.7} z={0.05} />)}
      {extra !== undefined && t > 3 && <Label position={[b.x0 + 6.0, y - 0.22, 0.1]} size={0.1} color={COL.slate} anchorX="right">{`weight left on the start value: ${f2(extra, 3)}`}</Label>}
    </group>
  );
  return (
    <group>
      {bars(W_AVG, 0.25, COL.blu, 'step 1/n: every reward weighs 0.1 (n = 10)')}
      {bars(W_CONST, -1.35, COL.org, 'constant step 0.1: newer rewards weigh more', W_INIT)}
      <Label position={[-2.0, 1.8, 0.1]} size={0.1} color={COL.slate}>bars left to right: oldest reward → newest reward</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="one rule, any step size" from={0.6} gap={0.9} rows={[
        <>Q ← Q + α (r − Q)</>, `α = 1/n: all ${W_AVG.length} weigh ${f2(W_AVG[0], 1)} (they sum to 1)`, `α = 0.1: newest weighs ${f2(W_CONST[0], 1)}`, `oldest of the 10 weighs ${f2(W_CONST[9], 3)}`, `rest, ${f2(W_INIT, 3)}, stays on the start Q`, <>{sp(COL.org, 'constant α forgets the past')}</>]} />
    </group>
  );
}
export function EstimateMovie() {
  return <Mv<K2> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(8), pic: hdur(7), gen: hdur(6, 3) }}
    cap={{ hand: '1 · Five pulls, the same Q computed two ways', pic: '2 · More pulls, smaller error', gen: '3 · The step size decides how much the past counts' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <EstHand /> : k === 'pic' ? <EstPic /> : <EstGen />)} />;
}

/* ================= 3. greedy ================= */
type K3 = 'hand' | 'pic' | 'gen';
function GreedyHand() {
  const rows: React.ReactNode[] = ['start: Q = (0, 0, 0), n = (0, 0, 0)', `t1–3 pull each once: r = ${HG.slice(0, 3).map((s) => s.r).join(', ')}`, `Q = ${qv(HG[2].Q)}: arm 1 looks best`];
  const frames: Frame[] = [zero, fr(HG[2]), fr(HG[2])];
  for (let t = 4; t <= 8; t++) { rows.push(upd(HG[t - 1])); frames.push(fr(HG[t - 1])); }
  const n3 = HG[7].n[2];
  rows.push(<>arm 3 pulled {sp(COL.red, String(n3))} time so far</>, `true means ${MEANS.map((m) => f2(m, 1)).join(', ')}`);
  frames.push(fr(HG[7]), fr(HG[7]));
  return <HandFrames frames={frames} times={timesFor(rows.length, 0.5, 0.8)} rows={rows} title="greedy, pull by pull" tone="rose" truthFrom={rows.length - 1} />;
}
const cnt = (tr: Tr[], a: number) => tr.filter((s) => s.a === a).length;
function GreedyPic() {
  return <RunPic tr={LONG_G} T={40} tone="rose" title="the same run, 40 pulls" note="pull number t" rows={[
    `arm 1 pulled ${cnt(LONG_G, 0)} of 40`, `arm 2 pulled ${cnt(LONG_G, 1)} of 40`, <>arm 3 pulled {sp(COL.red, String(cnt(LONG_G, 2)))} of 40</>, `Q of arm 1 sinks to ${n2(LONG_G[39].Q[0])}`, `still above Q of arm 3 = ${n2(LONG_G[39].Q[2])}`, <>{sp(COL.red, 'it never gets a second look')}</>]} />;
}
function GreedyGen() {
  const g = P.greedy;
  return <RegretChart keys={['greedy']} ymax={300} band shares title="greedy over 200 seeded runs" tone="rose" rows={[
    `arm 3 got < 10% of pulls in ${sharePct(g.stuck)}% of runs`, `average regret at t=100: ${f2(at(g.mean, 100), 1)}`, `average regret at t=1000: ${f2(at(g.mean, 1000), 1)}`, 'thin: 10th / 90th percentile run', <>{sp(COL.red, 'lucky start fine, unlucky = stuck')}</>]} />;
}
export function GreedyMovie() {
  const nrows = 10;
  return <Mv<K3> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(nrows, 2.4), pic: hdur(6, 3), gen: hdur(5, 3.6) }}
    cap={{ hand: '1 · Always take the highest Q: what happens to arm 3', pic: '2 · The same run, 40 pulls', gen: '3 · 200 runs: it locks in often' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <GreedyHand /> : k === 'pic' ? <GreedyPic /> : <GreedyGen />)} />;
}

/* ================= 4. epsilon-greedy ================= */
type K4 = 'hand' | 'pic' | 'gen';
function EpsHand() {
  const rows: React.ReactNode[] = [`ε = ${f2(EPS, 1)}: draw u; if u < ε pull a random arm`, `t1–3 pull each once, Q = ${qv(HE[2].Q)}`];
  const frames: Frame[] = [zero, fr(HE[2])];
  for (let t = 4; t <= 10; t++) {
    const s = HE[t - 1];
    if (s.explore) { rows.push(<>{`t${t} u=${n2(s.u!)} < ${n2(EPS)} → `}{sp(COL.vio, `explore ${nm(s.a)}`)}</>, `   r=${s.r}: Q${sub[s.a]} = ${n2(s.Qb[s.a])}+(${s.r}−${n2(s.Qb[s.a])})/${s.nb[s.a] + 1} = ${n2(s.Q[s.a])}`); frames.push({ ...fr(HE[t - 2]), hi: s.a }, fr(s)); }
    else { rows.push(`t${t} u=${n2(s.u!)} → greedy ${nm(s.a)}, r=${s.r}, Q${sub[s.a]}=${n2(s.Q[s.a])}`); frames.push(fr(s)); }
  }
  return <HandFrames frames={frames} times={timesFor(rows.length, 0.5, 0.78)} rows={rows} title="ε-greedy, pull by pull" tone="violet" />;
}
function EpsPic() {
  return <RunPic tr={LONG_E} T={40} tone="violet" title="the same luck, 40 pulls" note="pull number t" rows={[
    `random pulls in 40: ${LONG_E.filter((s) => s.explore).length}`, `arm 3 pulled ${cnt(LONG_E, 2)} of 40`, `Q of arm 3 = ${n2(LONG_E[39].Q[2])}`, `Q of arm 1 = ${n2(LONG_E[39].Q[0])}`, <>{sp(COL.vio, 'random pulls keep every arm in play')}</>]} />;
}
function EpsGen() {
  const m = (GAP[0] + GAP[1] + GAP[2]) / 3, e = P.eps01, e5 = at(e.mean, 500), e10 = at(e.mean, 1000);
  return <RegretChart keys={['greedy', 'eps001', 'eps01']} bold="eps01" ymax={100} band shares={false} title="ε-greedy over 200 seeded runs" tone="violet" rows={[
    `ε=0.1: ${f2(e10, 1)}; ε=0.01: ${f2(at(P.eps001.mean, 1000), 1)}; ε=0.3: ${f2(at(P.eps03.mean, 1000), 1)}`, `greedy: ${f2(at(P.greedy.mean, 1000), 1)}`, `mean gap of a random arm = ${f2(m, 3)}`, `exploring costs ε × gap = ${f2(EPS * m, 4)} per pull`, `over 1000 pulls: ${f2(EPS * m * 1000, 1)} regret`, `t=500 → 1000 adds ${f2(e10 - e5, 1)}`, <>{sp(COL.vio, 'a fixed ε keeps paying: regret grows linearly')}</>]} />;
}
export function EpsilonMovie() {
  return <Mv<K4> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(10, 2.4), pic: hdur(5, 3.6), gen: hdur(7, 3) }}
    cap={{ hand: '1 · Mostly greedy, sometimes a random arm', pic: '2 · The same luck, with exploring', gen: '3 · 200 runs: better than greedy, still linear' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <EpsHand /> : k === 'pic' ? <EpsPic /> : <EpsGen />)} />;
}
void ARM_COL; void W_AVG;
