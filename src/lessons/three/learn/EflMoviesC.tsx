/**
 * Exploration & feedback loops, part 3: off-policy evaluation, exploration and its cost, diversity metrics, filter bubbles.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: eflStoryData.ts.
 */
import { Arr, Bar, Cap, COL, Label, Lines, Node, R, Story, tt, useRow, type Bx, type SceneDef } from './EflKit';
import {
  ACT, BUB, BUB_MIX, B_APPEAL, B_FLOOR, B_START, B_TOPIC, CAND, CAND_IPS, CAND_TRUE, D_AFTER, D_BEFORE, D_COV, D_GINI, D_SORTED, D_SORTED2, D_TERMS, D_THRESH, E_CTR, E_EPS, E_GREEDY, E_MEAN, E_MIX, E_COST,
  LOG_CLK, LOG_TOT, P_LOG, SIM, SIM_COL, SIM_POL, W, entropy, f2, f3, pc, sum, BUB_RAW,
} from './eflStoryData';

/* ================= 9. off-policy evaluation ================= */
const w1 = (a: number) => 1 / P_LOG[a];
const rowsOpe = [
  `three candidate policies, scored on the same ${LOG_TOT}-row log (step 6)`,
  `always A: 1 / ${f2(P_LOG[0])} = ${f3(w1(0))}; ${LOG_CLK[0]} × ${f3(w1(0))} = ${f3(LOG_CLK[0] * w1(0))}; / ${LOG_TOT} = ${f3(CAND_IPS[0])}`,
  `new mix (0.2, 0.3, 0.5): ${f3(CAND_IPS[1])} from step 6`,
  `always C: weight 1 / ${f2(P_LOG[2])} = ${f2(w1(2), 0)}; ${LOG_CLK[2]} click × ${f2(w1(2), 0)} = ${f2(w1(2) * LOG_CLK[2], 0)}; / ${LOG_TOT} = ${f3(CAND_IPS[2])}`,
  `ranked by estimate: always C ${f3(CAND_IPS[2])}, new mix ${f3(CAND_IPS[1])}, always A ${f3(CAND_IPS[0])}`,
  `ranked by the made-up truth ${CAND_TRUE.map((v) => f3(v)).reverse().join(', ')}: the same order`,
  'noisy: a filter before a real test, not a verdict',
];
function OpePic() {
  const { on } = useRow();
  const order = [2, 1, 0];
  return (
    <group>
      <Cap x={-3.2} y={1.6} size={0.125} color={COL.slate}>estimate from the log (orange) and the made-up truth (green)</Cap>
      {order.map((c, k) => (
        <group key={c}>
          {on(c === 0 ? 1 : c === 1 ? 2 : 3) && <Bar x={-4.2 + k * 1.5} y0={-1.0} w={0.55} h={CAND_IPS[c] * 3.6} color={COL.org} text={f3(CAND_IPS[c])} name="" size={0.115} />}
          {on(5) && <Bar x={-3.6 + k * 1.5} y0={-1.0} w={0.55} h={CAND_TRUE[c] * 3.6} color={COL.grn} text={f3(CAND_TRUE[c])} name="" size={0.115} />}
          <Cap x={-3.9 + k * 1.5} y={-1.25} size={0.12} color={COL.slate}>{CAND[c].name}</Cap>
        </group>
      ))}
    </group>
  );
}
const rowsFlow = [
  '1 · log every request with the chance of what was shown',
  '2 · score each candidate policy on the log with IPS or SNIPS',
  '3 · drop candidates that are clearly worse',
  '4 · test the survivors on a slice of real traffic',
  'the offline step is cheap, so many ideas can be tried',
  'needs overlap: the old policy must have had a chance of the new choice',
];
function FlowPic() {
  const { on } = useRow();
  const N = ['log', 'IPS score', 'shortlist', 'live test'], C = [COL.slate, COL.org, COL.blu, COL.grn];
  return (
    <group>
      {N.map((l, i) => (on(i) ? <Node key={l} x={-4.35 + i * 1.25} y={0.7} w={1.05} h={0.5} label={l} color={C[i]} size={0.13} /> : null))}
      {[0, 1, 2].map((i) => (on(i + 1) ? <Arr key={i} a={[-3.82 + i * 1.25, 0.7]} b={[-3.5 + i * 1.25, 0.7]} color={COL.slate} /> : null))}
      {on(4) && <Cap x={-2.7} y={-0.1} size={0.125} color={COL.slate}>many ideas offline, a few online</Cap>}
      {on(5) && <Cap x={-2.7} y={-0.5} size={0.125} color={COL.red}>{`wants an item the old policy never showed (chance 0)? no score`}</Cap>}
    </group>
  );
}
export const opeDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Three candidate policies on one log', name: '1 by hand', title: 'off-policy evaluation', tone: 'amber', rows: rowsOpe, Pic: OpePic },
  { k: 'gen', cap: '2 · The general view: filter, then test', name: '2 the flow', title: 'where it fits', tone: 'violet', rows: rowsFlow, Pic: FlowPic },
];

/* ================= 10. exploration and its cost ================= */
const rowsCost = [
  `four items with click rates ${E_CTR.map((v) => f2(v)).join(', ')} (made up)`,
  `always show the best: ${f3(E_GREEDY)} clicks per request`,
  `${f2(E_EPS * 100, 0)}% of requests get a random item: its average rate is ${f3(E_MEAN)}`,
  `mixed rate = ${f2(1 - E_EPS)} × ${f3(E_GREEDY)} + ${f2(E_EPS)} × ${f3(E_MEAN)} = ${f3(E_MIX)}`,
  `cost = ${f3(E_GREEDY)} − ${f3(E_MIX)} = ${f3(E_COST)} per request, ${f2((E_COST / E_GREEDY) * 100, 2)}% fewer clicks`,
  `in return each item has chance ${f3(E_EPS / E_CTR.length)}, so every row can be reweighted`,
];
function CostPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.6} size={0.125} color={COL.slate}>expected clicks per request</Cap>
      {on(1) && <Bar x={-4.2} y0={-1.0} w={0.8} h={E_GREEDY * 6} color={COL.blu} text={f3(E_GREEDY)} name="always best" size={0.12} />}
      {on(3) && <Bar x={-3.0} y0={-1.0} w={0.8} h={E_MIX * 6} color={COL.teal} text={f3(E_MIX)} name="with 10% random" size={0.12} />}
      {on(4) && <Cap x={-2.5} y={0.75} size={0.12} color={COL.red}>{`gap ${f3(E_COST)} = the price of exploring`}</Cap>}
      {E_CTR.map((v, i) => (on(2) ? <Bar key={i} x={-2.0 + i * 0.5} y0={-1.0} w={0.3} h={v * 6} color="#94a3b8" text="" name={'ABCD'[i]} size={0.1} /> : null))}
      {on(2) && <Cap x={-1.25} y={-1.4} size={0.1} color={COL.slate}>item rates</Cap>}
    </group>
  );
}
const rowsSimCost = [
  `count ranker: ${f3(SIM.pop.ctrLast20)} clicks per request (last 20), ${f2(SIM.pop.cov, 1)} items shown`,
  `rate ranker: ${f3(SIM.ctr.ctrLast20)}, ${f2(SIM.ctr.cov, 1)} items shown, best on top in ${pc(SIM.ctr.bestFinalTop)}`,
  `count + random slot: ${f3(SIM.slot.ctrLast20)}, all 20 shown, best on top ${pc(SIM.slot.bestFinalTop)}: no gain`,
  `rate + random slot: ${f3(SIM.ctrslot.ctrLast20)}, all 20 shown, best on top ${pc(SIM.ctrslot.bestFinalTop)}`,
  'honest: in 100 rounds exploring cost clicks and did not repay them',
  'what it bought: data, since every item now has a chance of exposure',
];
function SimCostPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.6} size={0.125} color={COL.slate}>clicks per request, average of the last 20 rounds</Cap>
      {SIM_POL.map((k, i) => (on(i < 2 ? i : i) ? <Bar key={k} x={-4.2 + i * 1.1} y0={-0.9} w={0.8} h={SIM[k].ctrLast20 * 8} color={SIM_COL[k]} text={f3(SIM[k].ctrLast20)} name={['count', 'rate', 'count+slot', 'rate+slot'][i]} size={0.115} /> : null))}
      {on(4) && <Cap x={-2.6} y={-1.5} size={0.12} color={COL.red}>the exploring policies sit below the rate ranker</Cap>}
    </group>
  );
}
const ALT: [string, string, string][] = [
  ['ε-greedy slot', 'random item in a few percent of requests', 'a fixed share of clicks'],
  ['Thompson sampling', 'draw a rate per item, show the highest', 'shrinks as doubt shrinks'],
  ['randomised positions', 'shuffle slots on 1 to 2 percent of traffic', 'small and bounded'],
];
const rowsAlt = [
  'ε-greedy slot: simplest; the chance to log is ε / items',
  'Thompson: explores where unsure; its chances come from simulation',
  'randomised positions: a tiny shuffle that measures look chances',
  'all three trade clicks today for knowledge tomorrow',
];
function AltPic() {
  const { on } = useRow();
  const col = [COL.blu, COL.vio, COL.teal];
  return (
    <group>
      {ALT.map(([m, how, cost], i) => (on(i) ? (
        <group key={m}>
          <R x={-4.9} y={0.95 - i * 0.82} w={4.6} h={0.7} color="#f8fafc" z={0.03} />
          <R x={-4.9} y={0.95 - i * 0.82} w={0.08} h={0.7} color={col[i]} z={0.05} />
          <Label position={[-4.7, 1.46 - i * 0.82, 0.1]} size={0.13} color={col[i]} anchorX="left">{m}</Label>
          <Label position={[-4.7, 1.24 - i * 0.82, 0.1]} size={0.105} color={COL.ink} anchorX="left">{how}</Label>
          <Label position={[-4.7, 1.04 - i * 0.82, 0.1]} size={0.1} color={COL.slate} anchorX="left">{`cost: ${cost}`}</Label>
        </group>
      ) : null))}
    </group>
  );
}
export const costDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · What 10% random costs', name: '1 the price', title: 'cost of exploring, by hand', tone: 'amber', rows: rowsCost, Pic: CostPic },
  { k: 'sim', cap: '2 · The seeded runs: cost and what it bought', name: '2 the runs', title: 'cost in the simulation', tone: 'violet', rows: rowsSimCost, Pic: SimCostPic },
  { k: 'alt', cap: '3 · The general view: three ways to explore', name: '3 the methods', title: 'ways to explore', tone: 'teal', rows: rowsAlt, Pic: AltPic },
];

/* ================= 11. diversity metrics ================= */
const nn = D_BEFORE.length, tot = sum(D_BEFORE);
const rowsDiv = [
  `impressions of 5 items: ${D_BEFORE.join(', ')} (made up, ${tot} in all)`,
  `sort low to high: ${D_SORTED.join(', ')}`,
  `terms (2i − ${nn + 1}) × x: ${D_SORTED.map((v, i) => `${2 * (i + 1) - nn - 1} × ${v}`).join(', ').split('-').join('−')}`,
  `= ${D_TERMS.join(', ').split('-').join('−')}; sum ${sum(D_TERMS)}`,
  `Gini = ${sum(D_TERMS)} / (${nn} × ${tot}) = ${f3(D_GINI[0])}`,
  `coverage: items with at least ${pc(D_THRESH)} of impressions = ${D_BEFORE.filter((v) => v / tot >= D_THRESH).length} of ${nn} = ${f2(D_COV[0])}`,
  `after exploring (${D_AFTER.join(', ')}): ${sum(D_SORTED2.map((v, i) => (2 * (i + 1) - nn - 1) * v))} / ${nn * tot} = ${f3(D_GINI[1])}, coverage ${f2(D_COV[1])}`,
];
function DivPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.4} y={1.6} size={0.125} color={COL.slate}>share of impressions per item: before (orange), after exploring (green)</Cap>
      {D_BEFORE.map((v, i) => (on(0) ? <Bar key={i} x={-4.4 + i * 0.85} y0={-1.0} w={0.34} h={(v / tot) * 3.0} color={COL.org} text={String(v)} name={`item ${i + 1}`} size={0.105} /> : null))}
      {D_AFTER.map((v, i) => (on(6) ? <Bar key={i} x={-4.4 + i * 0.85 + 0.37} y0={-1.0} w={0.34} h={(v / tot) * 3.0} color={COL.grn} text={String(v)} size={0.105} /> : null))}
      {on(4) && <Cap x={-2.0} y={0.9} size={0.13} color={COL.org}>{`Gini ${f3(D_GINI[0])}`}</Cap>}
      {on(6) && <Cap x={-2.0} y={0.55} size={0.13} color={COL.grn}>{`Gini ${f3(D_GINI[1])}`}</Cap>}
    </group>
  );
}
const g100 = (k: 'pop' | 'ctr' | 'slot' | 'ctrslot') => SIM[k].gini[12];
const rowsDivSim = [
  'Gini of exposure after 100 rounds, 200 seeded runs of the 20-item loop',
  ...SIM_POL.map((k, i) => `${['count', 'rate', 'count + slot', 'rate + slot'][i]}: Gini ${f2(g100(k))}, ${f2(SIM[k].cov, 1)} of 20 shown, top 5 take ${pc(SIM[k].share5)}`),
  'lower Gini and more items shown are healthier for the catalogue',
  'neither says the clicks went up: watch them next to the click rate',
];
function DivSimPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.6} size={0.125} color={COL.slate}>Gini of exposure after 100 rounds (lower = more even)</Cap>
      {SIM_POL.map((k, i) => (on(i + 1) ? <Bar key={k} x={-4.2 + i * 1.1} y0={-0.9} w={0.8} h={g100(k) * 2.2} color={SIM_COL[k]} text={f2(g100(k))} name={['count', 'rate', 'count+slot', 'rate+slot'][i]} size={0.115} /> : null))}
      {on(5) && <Cap x={-2.6} y={-1.5} size={0.12} color={COL.slate}>a random slot evens exposure the most, and costs clicks (previous step)</Cap>}
    </group>
  );
}
export const divDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Five items, before and after exploring', name: '1 by hand', title: 'Gini and coverage, by hand', tone: 'amber', rows: rowsDiv, Pic: DivPic },
  { k: 'sim', cap: '2 · The general view: the four rankers', name: '2 the rankers', title: 'diversity in the runs', tone: 'violet', rows: rowsDivSim, Pic: DivSimPic },
];

/* ================= 12. filter bubbles ================= */
const sh = (v: number) => f3(v);
const rowsBub = [
  `a user likes ${B_TOPIC.map((t, i) => `${t} ${f2(B_APPEAL[i])}`).join(', ')} (made up appeal)`,
  `the feed starts ${B_START.map((v) => pc(v)).join(', ')}`,
  `click share ∝ feed × appeal: ${B_START.map((v, i) => f2(v * B_APPEAL[i])).join(', ')}; total ${f2(sum(BUB_RAW))}`,
  `next feed = click share: ${BUB[1].map(sh).join(', ')}`,
  `round 2: ${BUB[1].map((v, i) => f3(v * B_APPEAL[i])).join(', ')} → ${BUB[2].map(sh).join(', ')}`,
  `round 3: ${BUB[2].map((v, i) => f3(v * B_APPEAL[i])).join(', ')} → ${BUB[3].map(sh).join(', ')}`,
  `music fell from ${pc(B_START[2])} to ${pc(BUB[3][2], 1)} in 3 rounds; the user still likes it`,
];
function BubPic() {
  const { on } = useRow();
  const cols = [COL.blu, COL.org, COL.vio], r = on(5) ? 3 : on(4) ? 2 : on(3) ? 1 : 0;
  return (
    <group>
      <Cap x={-3.1} y={1.6} size={0.125} color={COL.slate}>share of the feed by topic: blue science, orange cooking, violet music</Cap>
      {[0, 1, 2, 3].map((k) => {
        if (k > r) return null;
        let x = -4.6; const y = 1.0 - k * 0.55;
        return (
          <group key={k}>
            <Cap x={-4.85} y={y} size={0.1} color={COL.slate}>{k === 0 ? 'start' : `r${k}`}</Cap>
            {BUB[k].map((v, i) => { const w = v * 4.3, x0 = x; x += w; return (
              <group key={i}>
                <R x={x0} y={y - 0.18} w={w} h={0.36} color={cols[i]} opacity={0.8} z={0.05} />
                {w > 0.45 && <Cap x={x0 + w / 2} y={y} size={0.105} color="#ffffff">{pc(v)}</Cap>}
              </group>
            ); })}
          </group>
        );
      })}
      {on(6) && <Cap x={-2.3} y={-1.3} size={0.125} color={COL.red}>nobody chose this: the loop narrowed the feed</Cap>}
    </group>
  );
}
const rowsBubGen = [
  `after 12 rounds the feed is ${pc(BUB[12][0], 1)} science and music is under 0.01%`,
  `diversity of the feed (entropy) falls from ${f2(entropy(BUB[0]))} to ${f3(entropy(BUB[12]))} bits`,
  `a ${pc(B_FLOOR)} even floor settles the feed at ${BUB_MIX[12].map(sh).join(', ')}`,
  `entropy then stays at ${f2(entropy(BUB_MIX[12]))} bits: the user sees all three topics`,
  `price: science falls from ${pc(BUB[12][0], 1)} to ${pc(BUB_MIX[12][0], 1)} of the feed`,
  'stylised model: real feeds mix many signals; the pressure is the same',
];
function BubGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 5.0), b: Bx = { x0: -4.8, y0: -1.0, w: 4.5, h: 2.2, xr: [0, 12], yr: [0, 1] };
  const xy = (s: number[][], i: number) => s.map((v, k) => [k, v[i]] as [number, number]);
  return (
    <group>
      <Lines b={b} title="music's share of the feed, by round" xl="round" xt={[0, 3, 6, 9, 12]} yt={[0, 0.5, 1]} p={p}
        series={[{ xy: xy(BUB, 2), color: COL.red }, { xy: xy(BUB_MIX, 2), color: COL.grn }, { xy: xy(BUB, 0), color: COL.blu, width: 1.6 }]} />
      <Cap x={-3.5} y={-1.75} size={0.115} color={COL.red}>pure feedback: music vanishes</Cap>
      <Cap x={-1.1} y={-1.75} size={0.115} color={COL.grn}>20% forced even: it stays</Cap>
      <Cap x={-2.6} y={-2.0} size={0.1} color={COL.blu}>blue = science share with pure feedback</Cap>
    </group>
  );
}
export const bubDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One user, three topics, three rounds', name: '1 by hand', title: 'a filter bubble, by hand', tone: 'amber', rows: rowsBub, Pic: BubPic },
  { k: 'gen', cap: '2 · The general view: 12 rounds and a fix', name: '2 12 rounds', title: 'the bubble and a floor', tone: 'violet', rows: rowsBubGen, Pic: BubGenPic },
];

export const OpeMovie = () => <Story defs={opeDefs} />;
export const CostMovie = () => <Story defs={costDefs} />;
export const DivMovie = () => <Story defs={divDefs} />;
export const BubMovie = () => <Story defs={bubDefs} />;
void [ACT, W];
