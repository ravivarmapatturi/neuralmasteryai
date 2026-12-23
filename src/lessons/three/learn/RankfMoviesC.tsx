/**
 * Ranking-fundamentals story movies, part 3: position bias, click propensity and cascade, A/B test, team-draft interleaving, metric summary.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: rankfStoryData.ts.
 */
import { AB, AP, CASCADE, CTR_EXACT, EXAM, LIST_A, LIST_B, COIN, MRR, NDCG, P_AT, P_REL, R_AT, SESSIONS, SESS_WIN, SIM, TDI, n2, n3, nz } from './rankfStoryData';
import { Axes, COL, CX, Dot, Label, Mv, Poly, Seg, StepCard, Strip, VB, sp, upto, useSceneTime, type Bx } from './RankfKit';

const T8 = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7];
const T6 = [0.4, 1.4, 2.4, 3.4, 4.4, 5.4];
const r5 = ['r1', 'r2', 'r3', 'r4', 'r5'];

/* ================= 9. position bias ================= */
type B9 = 'hand' | 'bars';
const BB: Bx = { x0: -4.5, y0: -1.15, w: 5.3, h: 2.3, xr: [0, 5], yr: [0, 0.8] };
const bbx = (k: number) => BB.x0 + ((k + 0.5) / 5) * BB.w, bbh = (v: number) => (v / 0.8) * BB.h;
function B9Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <Label position={[-4.75, 1.45, 0.1]} size={0.12} color={COL.slate} anchorX="left">five logged results; above: P(seen); below: P(click if seen), made up</Label>
      <Strip y={0.6} items={r5} w={0.8} x0={-4.75} mark={(i) => `see ${nz(EXAM[i], 2)}`} sub={(i) => `${nz(P_REL[i], 1)}`} subColor={COL.grn}
        fills={(i) => (i === 3 ? '#bbf7d0' : '#ffffff')} edges={(i) => (i === 3 ? '#16a34a' : '#64748b')} />
      {CTR_EXACT.map((v, i) => up >= 4 && <Label key={i} position={[-4.75 + (i + 0.5) * 0.8, -0.45, 0.1]} size={0.13} color={i === 3 ? COL.grn : COL.org}>{nz(v, 3)}</Label>)}
      {up >= 4 && <Label position={[-4.75, -0.8, 0.1]} size={0.12} color={COL.slate} anchorX="left">orange: clicks per impression, exact (see × click-if-seen)</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="a click needs a look first" times={T8} rows={[
        'P(click) = P(seen) × P(click | seen)', 'P(seen at rank k) = 1/k', 'rank 1: 1 × 0.2 = 0.2', 'rank 4: 0.25 × 0.7 = 0.175',
        <>{'rank 4 is '}{sp(COL.grn, 'twice as good')}{' (0.7 vs 0.2)'}</>, 'but its CTR is lower than rank 1', `CTRs: ${CTR_EXACT.map((v) => nz(v, 3)).join(' ')}`, 'train on CTR: keep the old order']} />
    </group>
  );
}
function B9Bars() {
  const t = useSceneTime(), up = upto(t, T6);
  return (
    <group>
      <Axes b={BB} title={`${SIM.n} simulated impressions (seeded)`} yt={[0, 0.2, 0.4, 0.6]} ts={0.1}>
        {SIM.ctr.map((v, k) => up > 0 && <VB key={`c${k}`} x={bbx(k) - 0.17} y0={BB.y0} w={0.3} h={bbh(v)} color="#fdba74" text={nz(v, 2)} label={`rank ${k + 1}`} />)}
        {P_REL.map((v, k) => up > 1 && <VB key={`t${k}`} x={bbx(k) + 0.17} y0={BB.y0} w={0.3} h={bbh(v)} color="#86efac" text={nz(v, 1)} />)}
      </Axes>
      <Label position={[-4.5, -1.62, 0.2]} size={0.12} color={COL.org} anchorX="left">orange: observed CTR (seeded)</Label>
      <Label position={[-2.0, -1.62, 0.2]} size={0.12} color={COL.grn} anchorX="left">green: true click-if-seen</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="the same, simulated" times={T6} rows={[
        `${SIM.n} impressions, seeded`, `CTRs: ${SIM.ctr.map((v) => nz(v, 3)).join(' ')}`, 'exact values were 0.2 0.15 0.033 …', 'simulation matches the hand sums',
        'best result looks mid-table', 'raw clicks reward being on top']} />
    </group>
  );
}
export function BiasMovie() {
  return <Mv<B9> keys={['hand', 'bars']} dur={{ hand: 8.2, bars: 7.0 }}
    cap={{ hand: '1 · Why rank 4 gets fewer clicks than rank 1', bars: '2 · The same, simulated 20000 times' }} names={{ hand: '1 by hand', bars: '2 simulated' }}
    render={(k) => (k === 'hand' ? <B9Hand /> : <B9Bars />)} />;
}

/* ================= 10. IPS and click models ================= */
type I10 = 'ips' | 'cascade';
function I10Ips() {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <Label position={[-4.75, 1.45, 0.1]} size={0.12} color={COL.slate} anchorX="left">above: observed CTR; below: CTR ÷ P(seen), the corrected estimate</Label>
      <Strip y={0.6} items={r5} w={0.8} x0={-4.75} mark={(i) => nz(CTR_EXACT[i], 3)} sub={(i) => (up >= 3 ? nz(CTR_EXACT[i] / EXAM[i], 1) : undefined)} subColor={COL.grn}
        fills={(i) => (i === 3 ? '#bbf7d0' : '#ffffff')} edges={(i) => (i === 3 ? '#16a34a' : '#64748b')} />
      {up >= 6 && SIM.ips.map((v, i) => <Label key={i} position={[-4.75 + (i + 0.5) * 0.8, -0.5, 0.1]} size={0.12} color={COL.blu}>{nz(v, 3)}</Label>)}
      {up >= 6 && <Label position={[-4.75, -0.85, 0.1]} size={0.12} color={COL.slate} anchorX="left">blue: the same division on the seeded run</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="inverse propensity scoring" times={T8} rows={[
        'divide each click rate by P(seen)', 'rank 4: 0.175 / 0.25 = 0.7', 'rank 1: 0.2 / 1 = 0.2', 'rank 5: 0.08 / 0.2 = 0.4',
        <>{'rank 4 is now '}{sp(COL.grn, 'the best')}</>, `seeded run: ${SIM.clicks[3]} clicks at rank 4`, `${SIM.clicks[3]} / ${SIM.n} / 0.25 = ${nz(SIM.ips[3], 4)}`, 'P(seen) must be known or estimated']} />
    </group>
  );
}
const CB: Bx = { x0: -4.5, y0: -1.15, w: 5.0, h: 2.3, xr: [0.5, 5.5], yr: [0, 1.05] };
const cbx = (k: number) => CB.x0 + ((k - 0.5) / 5) * CB.w, cby = (v: number) => CB.y0 + (v / 1.05) * CB.h;
function I10Cascade() {
  const t = useSceneTime(), n = Math.min(5, Math.floor(Math.max(0, t - 0.4) / 0.6) + 1);
  return (
    <group>
      <Axes b={CB} title="P(result is seen) at ranks 1 to 5" xl="rank" xt={[1, 2, 3, 4, 5]} yt={[0, 0.5, 1]} ts={0.11}>
        <Poly b={CB} xy={EXAM.map((v, i) => [i + 1, v] as [number, number])} color={COL.slate} width={2.5} />
        <Poly b={CB} xy={CASCADE.slice(0, n).map((v, i) => [i + 1, v] as [number, number])} color={COL.vio} width={3} />
        {CASCADE.slice(0, n).map((v, i) => <Dot key={i} p={[cbx(i + 1), cby(v)]} r={0.05} color={COL.vio} z={0.1} />)}
      </Axes>
      <Label position={[-2.2, 0.95, 0.2]} size={0.12} color={COL.vio}>cascade</Label>
      <Label position={[-2.0, -0.45, 0.2]} size={0.12} color={COL.slate}>1/k</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="cascade click model" times={T8} rows={[
        'user scans down, stops at a click', 'seen(k+1) = seen(k) × (1 − p(k))', `rank 2: 1 × (1 − 0.2) = ${nz(CASCADE[1], 2)}`, `rank 3: ${nz(CASCADE[1], 2)} × (1 − 0.3) = ${nz(CASCADE[2], 3)}`,
        `rank 4: ${nz(CASCADE[2], 3)} × (1 − 0.1) = ${nz(CASCADE[3], 3)}`, `rank 5: ${nz(CASCADE[3], 3)} × (1 − 0.7) = ${nz(CASCADE[4], 4)}`, 'a great result high up hides the rest', 'vs the 1/k rule: 0.25 at rank 4']} />
    </group>
  );
}
export function ClickModelMovie() {
  return <Mv<I10> keys={['ips', 'cascade']} dur={{ ips: 8.2, cascade: 8.2 }}
    cap={{ ips: '1 · Undo the bias: divide clicks by P(seen)', cascade: '2 · A second click model: the cascade' }} names={{ ips: '1 IPS', cascade: '2 cascade' }}
    render={(k) => (k === 'ips' ? <I10Ips /> : <I10Cascade />)} />;
}

/* ================= 11. offline vs online: A/B ================= */
type A11 = 'hand' | 'ci';
function A11Hand() {
  const hh = (v: number) => v * 11;
  return (
    <group>
      <Label position={[-4.75, 1.45, 0.1]} size={0.13} color={COL.slate} anchorX="left">CTR of two rankers, 20000 sessions each (made up)</Label>
      <VB x={-3.6} y0={-1.1} w={0.9} h={hh(AB.pA)} color="#93c5fd" text={nz(AB.pA, 3)} label="A: 2000 clicks" />
      <VB x={-2.0} y0={-1.1} w={0.9} h={hh(AB.pB)} color="#fdba74" text={nz(AB.pB, 3)} label="B: 2100 clicks" />
      <Seg a={[-4.6, -1.1]} b={[-0.8, -1.1]} color={COL.slate} width={1.5} />
      <StepCard position={[CX, 0.1, 0]} tone="slate" title="online A/B test, one z-test" times={T8} rows={[
        'A: 2000 / 20000 = 0.100', 'B: 2100 / 20000 = 0.105', 'pooled p = 4100 / 40000 = 0.1025', `SE = √(p(1−p) · 2/n) = ${nz(AB.se, 5)}`,
        <>{`z = 0.005 / ${nz(AB.se, 5)} = `}{sp(COL.org, nz(AB.z, 2))}</>, `two-sided p = ${nz(AB.p, 3)}`, 'above 0.05: not shown to differ', `need ~${AB.need} per arm for this gap`]} />
    </group>
  );
}
const IB: Bx = { x0: -4.4, y0: -0.9, w: 5.2, h: 1.6, xr: [-0.004, 0.014], yr: [0, 1] };
const ibx = (v: number) => IB.x0 + ((v + 0.004) / 0.018) * IB.w;
function A11Ci() {
  const t = useSceneTime(), up = upto(t, T6);
  return (
    <group>
      <Axes b={IB} title="difference in CTR, B − A, with a 95% interval" xl="difference" xt={[[-0.004, '−0.004'], [0, '0'], [0.004, '0.004'], [0.008, '0.008'], [0.012, '0.012']]} yt={[]} ts={0.11}>
        <Seg a={[ibx(0), IB.y0]} b={[ibx(0), IB.y0 + IB.h]} color={COL.red} width={2} dashed />
        {up >= 1 && <Seg a={[ibx(AB.lo), IB.y0 + IB.h / 2]} b={[ibx(AB.hi), IB.y0 + IB.h / 2]} color={COL.blu} width={4} />}
        {up >= 1 && <Dot p={[ibx(AB.pB - AB.pA), IB.y0 + IB.h / 2]} r={0.08} color={COL.org} z={0.2} />}
      </Axes>
      <Label position={[-4.4, -1.65, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`interval ${nz(AB.lo, 4)} to ${nz(AB.hi, 4)} contains 0 (red dashed line)`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="slate" title="offline against online" times={T6} rows={[
        'offline: NDCG on judged queries', 'fast and cheap, but labels go stale', 'online: real users, real clicks',
        'slow and noisy: needs many sessions', 'offline picks what to try;', 'online decides what ships']} />
    </group>
  );
}
export function AbMovie() {
  return <Mv<A11> keys={['hand', 'ci']} dur={{ hand: 8.2, ci: 7.0 }}
    cap={{ hand: '1 · An A/B test, worked by hand', ci: '2 · The same result as an interval, and the offline/online split' }} names={{ hand: '1 by hand', ci: '2 interval' }}
    render={(k) => (k === 'hand' ? <A11Hand /> : <A11Ci />)} />;
}

/* ================= 12. interleaving ================= */
type T12 = 'hand' | 'tally';
const TT9 = [0.4, 1.2, 2.0, 2.8, 3.6, 4.4, 5.2, 6.0, 6.8];
const tcol = (team: 'A' | 'B') => (team === 'A' ? COL.blu : COL.org);
function T12Hand() {
  const t = useSceneTime(), up = upto(t, TT9);
  const n = up >= 7 ? 4 : up >= 6 ? 3 : up >= 5 ? 3 : up >= 4 ? 2 : up >= 3 ? 1 : 0;
  const shown = TDI.out.slice(0, up >= 5 ? 4 : up >= 4 ? 3 : up >= 3 ? 2 : up >= 2 ? 1 : 0);
  void n;
  return (
    <group>
      <Label position={[-4.75, 1.55, 0.1]} size={0.12} color={COL.blu} anchorX="left">ranker A</Label>
      <Strip y={1.15} items={LIST_A} w={0.8} x0={-4.75} edges={() => COL.blu} fills={() => '#eff6ff'} />
      <Label position={[-4.75, 0.55, 0.1]} size={0.12} color={COL.org} anchorX="left">ranker B</Label>
      <Strip y={0.15} items={LIST_B} w={0.8} x0={-4.75} edges={() => COL.org} fills={() => '#fff7ed'} />
      <Label position={[-4.75, -0.55, 0.1]} size={0.12} color={COL.slate} anchorX="left">what the user is shown (colour = which ranker supplied it)</Label>
      <Strip y={-1.0} items={shown.map((o) => o.id)} w={0.8} x0={-4.75} edges={(i) => tcol(shown[i].team)} fills={(i) => (up >= 7 && TDI.clicked.includes(shown[i].id) ? '#fde68a' : '#ffffff')}
        sub={(i) => (up >= 7 && TDI.clicked.includes(shown[i].id) ? 'clicked' : undefined)} subColor={COL.grn} />
      <StepCard position={[CX, 0.1, 0]} tone="slate" title="team-draft interleaving" times={TT9} rows={[
        <>{'A: '}{LIST_A.join(' ')}</>, <>{'B: '}{LIST_B.join(' ')}</>, <>{`round 1, coin = ${COIN[0]} first: A picks `}{sp(COL.blu, 'd5')}</>,
        <>{'B picks its top unused: '}{sp(COL.org, 'd3')}</>, <>{`round 2, coin = ${COIN[1]} first: B picks `}{sp(COL.org, 'd1')}</>, 'A picks d7 (d5, d3 taken)',
        `shown: ${TDI.out.map((o) => o.id).join(' ')}`, `clicks d3, d1: B ${TDI.credit.B}, A ${TDI.credit.A}`, 'B wins this session']} />
    </group>
  );
}
const TB: Bx = { x0: -4.3, y0: -1.0, w: 4.8, h: 2.0, xr: [0, 4], yr: [0, 4] };
function T12Tally() {
  const t = useSceneTime(), up = upto(t, T6);
  const cnt = [SESS_WIN.A, SESS_WIN.B, SESS_WIN.tie];
  return (
    <group>
      <Axes b={TB} title="winner of each of 5 sessions" yt={[0, 1, 2, 3]} ts={0.1}>
        {cnt.map((v, i) => up > i && <VB key={i} x={TB.x0 + ((i + 0.7) / 4) * TB.w} y0={TB.y0} w={0.7} h={(v / 4) * TB.h} color={[COL.blu, COL.org, '#cbd5e1'][i]} text={String(v)} label={['A wins', 'B wins', 'tie'][i]} />)}
      </Axes>
      <Label position={[-4.3, -1.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">session 1 is the one worked above; sessions 2 to 5 are made up</Label>
      <StepCard position={[CX, 0.1, 0]} tone="slate" title="many sessions, one verdict" times={T6} rows={[
        `credits (A, B): ${SESSIONS.map((s) => `${s.A}-${s.B}`).join(' ')}`, `A wins ${SESS_WIN.A}, B wins ${SESS_WIN.B}, ties ${SESS_WIN.tie}`, `B won ${SESS_WIN.B} of ${SESS_WIN.A + SESS_WIN.B} decided = ${nz(SESS_WIN.B / (SESS_WIN.A + SESS_WIN.B), 2)}`,
        'both rankers face the same user', 'so user differences cancel out', 'then run an A/B test to confirm']} />
    </group>
  );
}
export function InterleaveMovie() {
  return <Mv<T12> keys={['hand', 'tally']} dur={{ hand: 8.4, tally: 7.0 }}
    cap={{ hand: '1 · One interleaved session, step by step', tally: '2 · Count the winners over sessions' }} names={{ hand: '1 one session', tally: '2 tally' }}
    render={(k) => (k === 'hand' ? <T12Hand /> : <T12Tally />)} />;
}

/* ================= 13. summary ================= */
type S13 = 'all';
const SB: Bx = { x0: -4.4, y0: -1.1, w: 5.2, h: 2.2, xr: [0, 5], yr: [0, 1.3] };
function S13All() {
  const t = useSceneTime(), up = upto(t, T6);
  const M: [string, number][] = [['P@3', P_AT[2]], ['R@5', R_AT[4]], ['RR', 0.5], ['AP', AP], ['NDCG', NDCG]];
  return (
    <group>
      <Axes b={SB} title="one list, five scores" yt={[0, 0.5, 1]} ts={0.1}>
        {M.map(([n, v], i) => up > i && <VB key={n} x={SB.x0 + ((i + 0.5) / 5) * SB.w} y0={SB.y0} w={0.6} h={(v / 1.3) * SB.h} color={['#93c5fd', '#86efac', '#fdba74', '#c4b5fd', '#fca5a5'][i]} text={nz(v, 3)} label={n} />)}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="same list, different questions" times={T6} rows={[
        `P@3 ${n3(P_AT[2])}: how clean is the top?`, `R@5 ${n2(R_AT[4])}: how much did we find?`, 'RR 0.5: how soon the first hit?', `AP ${n3(AP)}: hits early and all of them?`,
        `NDCG ${n3(NDCG)}: graded, order-aware`, `MRR over 3 queries = ${n3(MRR)}`]} />
    </group>
  );
}
export function SummaryMovie() {
  return <Mv<S13> keys={['all']} dur={{ all: 7.0 }} cap={{ all: 'Every metric of this lesson, on the one list' }} names={{ all: 'all metrics' }} render={() => <S13All />} />;
}
