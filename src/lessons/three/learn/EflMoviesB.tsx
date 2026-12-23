/**
 * Exploration & feedback loops, part 2: logging propensities, inverse propensity scoring, clipping and self-normalising, and the noise of the estimators.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: eflStoryData.ts.
 */
import { Bar, Cap, COL, R, Seg, Story, Tbl, tt, useRow, type SceneDef } from './EflKit';
import {
  ACT, CLIP, CLIP_EXP, CLIP_TERM, IPS, IPS2, IPS_CLIP, IPS_TERM, LOG2_CLK, LOG2_N, LOG_CLK, LOG_N, LOG_POOLED, LOG_TOT, PR_EPS, PR_N, PR_OTHER, PR_TOP, PR_W, P_LOG, P_NEW,
  SNIPS, STUDY, SUM_W, TRUE3, TRUTH, UNB, W, WC, f2, f3, sum,
} from './eflStoryData';

const fw = (v: number) => f3(v);
/* ================= 5. logging propensities ================= */
const rowsProp = [
  `${PR_N} items, best one B; ${f2(PR_EPS * 100, 0)}% of requests get a random item (ε = ${f2(PR_EPS)})`,
  `best item B: 1 − ε + ε / ${PR_N} = ${f2(1 - PR_EPS)} + ${f3(PR_OTHER)} = ${f3(PR_TOP)}`,
  `each other item: ε / ${PR_N} = ${f2(PR_EPS)} / ${PR_N} = ${f3(PR_OTHER)}`,
  `check: ${f3(PR_TOP)} + 3 × ${f3(PR_OTHER)} = ${f3(PR_TOP + 3 * PR_OTHER)}`,
  `logged row: shown C, clicked, chance ${f3(PR_OTHER)}, so weight 1 / ${f3(PR_OTHER)} = ${f2(PR_W[1], 0)}`,
  `a row for B has weight 1 / ${f3(PR_TOP)} = ${f2(PR_W[0])}`,
  'without that chance written down, none of this can be done later',
];
function PropPic() {
  const { on } = useRow();
  const names = ['A', 'B', 'C', 'D'], v = [PR_OTHER, PR_TOP, PR_OTHER, PR_OTHER];
  return (
    <group>
      <Cap x={-3.3} y={1.6} size={0.125} color={COL.slate}>chance of showing each item (ε-greedy, ε = 0.10)</Cap>
      {names.map((nm, i) => (on(i === 1 ? 1 : 2) ? <Bar key={nm} x={-4.4 + i * 1.0} y0={-0.2} w={0.6} h={v[i] * 1.4} color={i === 1 ? COL.blu : '#94a3b8'} text={f3(v[i])} name={nm} size={0.115} /> : null))}
      {on(4) && (
        <Tbl x={-4.7} top={-0.9} cw={[0.7, 0.7, 0.8, 1.5]} ch={0.3} size={0.11} head={['shown', 'click', 'chance', 'weight 1/chance']}
          rows={[['C', '1', f3(PR_OTHER), f2(PR_W[1], 0)], ['B', '0', f3(PR_TOP), f2(PR_W[0])]]} fill={(_i, j) => (j === 3 ? '#fed7aa' : '#f8fafc')} />
      )}
    </group>
  );
}
const FIELDS: [string, string][] = [
  ['request id, time', 'join clicks back to the request'],
  ['user context', 'who was asking'],
  ['items offered, slate, slot', 'what could and did appear where'],
  ['chance of shown items', 'the denominator of every weight'],
  ['policy version', 'chances change with every release'],
  ['click, dwell, purchase', 'the reward'],
];
const rowsFields = [
  'the chance is a fact of the moment of serving: write it down then',
  'log the request id, the user context and the items on offer',
  'log the slate shown and the slot each item sat in',
  'log the chance of each shown item: the denominator of every weight',
  'log the policy version (chances change each release) and the click',
  'a deterministic policy has chance 1 for what it showed, 0 for the rest',
  'that 0 is the reason some exploration is needed at all',
];
function FieldsPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.9} top={1.45} cw={[2.2, 2.55]} ch={0.34} size={0.095} head={['what to log per request', 'why']} rows={FIELDS} show={(i) => on(i < 2 ? 1 : i === 2 ? 2 : i === 3 ? 3 : 4)}
        fill={(i, j) => (i === 3 ? '#fed7aa' : j === 0 ? '#eef2ff' : '#f8fafc')} />
    </group>
  );
}
export const propDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One ε-greedy slot, four items', name: '1 chances', title: 'the chance of being shown', tone: 'amber', rows: rowsProp, Pic: PropPic },
  { k: 'gen', cap: '2 · The general view: what a log row holds', name: '2 the row', title: 'what to log', tone: 'violet', rows: rowsFields, Pic: FieldsPic },
];

/* ================= 6. IPS ================= */
const rowsIps = [
  `${LOG_TOT} logged requests: shown ${ACT.map((a, i) => `${a} ${LOG_N[i]}×`).join(', ')}; clicks ${LOG_CLK.join(', ')}`,
  `old chances ${P_LOG.map((p) => f2(p)).join(', ')}; new policy ${P_NEW.map((p) => f2(p)).join(', ')} (made up)`,
  `weights new / old: A ${f2(P_NEW[0])} / ${f2(P_LOG[0])} = ${fw(W[0])}, B ${fw(W[1])}, C ${fw(W[2])}`,
  `A: ${LOG_CLK[0]} clicks × ${fw(W[0])} = ${fw(IPS_TERM[0])}`,
  `B: ${LOG_CLK[1]} × ${fw(W[1])} = ${fw(IPS_TERM[1])};  C: ${LOG_CLK[2]} × ${fw(W[2])} = ${fw(IPS_TERM[2])}`,
  `IPS = (${fw(IPS_TERM[0])} + ${fw(IPS_TERM[1])} + ${fw(IPS_TERM[2])}) / ${LOG_TOT} = ${f3(IPS)}`,
  `log's own rate ${LOG_CLK.reduce((a, b) => a + b)} / ${LOG_TOT} = ${f3(LOG_POOLED)} belongs to the old policy`,
];
function IpsPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.9} top={1.5} cw={[0.55, 0.75, 0.75, 0.9, 1.15]} ch={0.36} size={0.115} head={['item', 'shown', 'clicks', 'weight', 'clicks × weight']}
        rows={ACT.map((a, i) => [a, String(LOG_N[i]), String(LOG_CLK[i]), fw(W[i]), fw(IPS_TERM[i])])}
        show={(i, j) => (j < 3 ? on(0) : j === 3 ? on(2) : on(i === 0 ? 3 : 4))} fill={(_i, j) => (j === 4 ? '#fed7aa' : '#f8fafc')} />
      {on(5) && <Cap x={-3.1} y={0.05} size={0.14} color={COL.org}>{`sum ${fw(sum(IPS_TERM))} / ${LOG_TOT} = ${f3(IPS)}`}</Cap>}
      {on(5) && <Cap x={-3.1} y={-0.35} size={0.12} color={COL.slate}>{`made-up truth for the new policy: ${f3(TRUTH)}`}</Cap>}
      {on(6) && <Cap x={-3.1} y={-0.75} size={0.12} color={COL.slate}>{`old policy's own rate: ${f3(LOG_POOLED)}`}</Cap>}
    </group>
  );
}
const rowsUnb = [
  `suppose the true click rates are ${ACT.map((a, i) => `${a} ${f2(TRUE3[i])}`).join(', ')} (made up)`,
  `A: chance logged ${f2(P_LOG[0])} × weight ${fw(W[0])} × rate ${f2(TRUE3[0])} = ${fw(UNB[0])}`,
  `B: ${f2(P_LOG[1])} × ${fw(W[1])} × ${f2(TRUE3[1])} = ${fw(UNB[1])}`,
  `C: ${f2(P_LOG[2])} × ${fw(W[2])} × ${f2(TRUE3[2])} = ${fw(UNB[2])}`,
  `sum = ${f3(sum(UNB))} = ${P_NEW.map((p, a) => `${f2(p)} × ${f2(TRUE3[a])}`).join(' + ')}`,
  'the chances cancel: on average IPS is exactly the new policy\'s rate',
];
function UnbPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.6} size={0.125} color={COL.slate}>expected weighted click per request</Cap>
      {ACT.map((a, i) => (on(i + 1) ? <Bar key={a} x={-4.2 + i * 1.1} y0={-0.9} w={0.7} h={UNB[i] * 7} color={[COL.blu, COL.teal, COL.org][i]} text={f3(UNB[i])} name={a} size={0.12} /> : null))}
      {on(4) && <Bar x={-0.9} y0={-0.9} w={0.9} h={sum(UNB) * 7} color={COL.grn} text={f3(sum(UNB))} name="total" size={0.12} />}
      {on(5) && <Cap x={-2.5} y={-1.45} size={0.12} color={COL.grn}>same as the new policy's true rate</Cap>}
    </group>
  );
}
export const ipsDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · IPS on the 20-row log', name: '1 by hand', title: 'inverse propensity scoring', tone: 'amber', rows: rowsIps, Pic: IpsPic },
  { k: 'gen', cap: '2 · The general view: why it is unbiased', name: '2 why it works', title: 'the chances cancel', tone: 'violet', rows: rowsUnb, Pic: UnbPic },
];

/* ================= 7. clipping and self-normalising ================= */
const rowsClip = [
  `C's weight ${fw(W[2])} rests on ${LOG_CLK[2]} click: it moves the estimate by ${fw(W[2] / LOG_TOT)}`,
  `clip at ${CLIP}: C's weight ${fw(W[2])} becomes ${fw(WC[2])}; A and B are unchanged`,
  `clipped sum = ${fw(CLIP_TERM[0])} + ${fw(CLIP_TERM[1])} + ${fw(CLIP_TERM[2])} = ${fw(sum(CLIP_TERM))}; / ${LOG_TOT} = ${f3(IPS_CLIP)}`,
  `self-normalise: divide by the sum of the weights, not by ${LOG_TOT}`,
  `sum of weights = ${LOG_N[0]} × ${fw(W[0])} + ${LOG_N[1]} × ${fw(W[1])} + ${LOG_N[2]} × ${fw(W[2])} = ${fw(SUM_W)}`,
  `SNIPS = ${fw(sum(IPS_TERM))} / ${fw(SUM_W)} = ${f3(SNIPS)}`,
  `plain IPS ${f3(IPS)}, clipped ${f3(IPS_CLIP)}, SNIPS ${f3(SNIPS)}; made-up truth ${f3(TRUTH)}`,
];
function ClipPic() {
  const { on } = useRow();
  const bars: [string, number, string, number][] = [['IPS', IPS, COL.org, 3], ['clipped', IPS_CLIP, COL.blu, 2], ['SNIPS', SNIPS, COL.vio, 5]];
  return (
    <group>
      <Cap x={-3.3} y={1.6} size={0.125} color={COL.slate}>three estimates of the same new policy</Cap>
      {bars.map(([nm, v, c, at], i) => (on(at) ? <Bar key={nm} x={-4.3 + i * 1.3} y0={-1.1} w={0.8} h={v * 4.4} color={c} text={f3(v)} name={nm} size={0.125} /> : null))}
      {on(6) && <Seg a={[-4.95, -1.1 + TRUTH * 4.4]} b={[-1.0, -1.1 + TRUTH * 4.4]} color={COL.ink} width={2} dashed z={0.12} />}
      {on(6) && <Cap x={-0.55} y={-1.1 + TRUTH * 4.4} size={0.11} color={COL.ink}>{`truth ${f3(TRUTH)}`}</Cap>}
    </group>
  );
}
const rowsClipGen = [
  `clipped: ${ACT.map((_a, i) => `${f2(P_LOG[i])} × ${f2(WC[i])} × ${f2(TRUE3[i])}`).join(' + ')}`,
  `= ${fw(CLIP_EXP[0])} + ${fw(CLIP_EXP[1])} + ${fw(CLIP_EXP[2])} = ${f3(sum(CLIP_EXP))}, below ${f3(TRUTH)}: biased low`,
  'a smaller spread in return: no row counts more than 3',
  'SNIPS is a weighted average of observed clicks: no overshoot',
  'the clip level is a knob: low = stable but biased, high = noisy',
];
function ClipGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.6} size={0.125} color={COL.slate}>expected value of the clipped estimate, by item</Cap>
      {ACT.map((a, i) => (on(i === 0 ? 0 : i === 1 ? 0 : 1) ? <Bar key={a} x={-4.5 + i * 0.9} y0={-0.9} w={0.6} h={CLIP_EXP[i] * 7} color={[COL.blu, COL.teal, COL.org][i]} text={f3(CLIP_EXP[i])} name={a} size={0.12} /> : null))}
      {on(1) && <Bar x={-1.6} y0={-0.9} w={0.8} h={sum(CLIP_EXP) * 7} color={COL.org} text={f3(sum(CLIP_EXP))} name="clipped" size={0.12} />}
      {on(1) && <Bar x={-0.7} y0={-0.9} w={0.8} h={TRUTH * 7} color={COL.grn} text={f3(TRUTH)} name="truth" size={0.12} />}
    </group>
  );
}
export const clipDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Cap the weight, or divide by the weights', name: '1 by hand', title: 'clipped and self-normalised IPS', tone: 'amber', rows: rowsClip, Pic: ClipPic },
  { k: 'gen', cap: '2 · The general view: bias for stability', name: '2 the trade', title: 'what clipping costs', tone: 'violet', rows: rowsClipGen, Pic: ClipGenPic },
];

/* ================= 8. noise ================= */
const rowsNoise = [
  `second ${LOG_TOT}-row log: shown ${ACT.map((a, i) => `${a} ${LOG2_N[i]}×`).join(', ')}; clicks ${LOG2_CLK.join(', ')}`,
  `weighted clicks: ${LOG2_CLK[0]} × ${fw(W[0])} + ${LOG2_CLK[1]} × ${fw(W[1])} + ${LOG2_CLK[2]} × ${fw(W[2])} = ${fw(sum(LOG2_CLK.map((c, a) => c * W[a])))}`,
  `IPS = ${fw(sum(LOG2_CLK.map((c, a) => c * W[a])))} / ${LOG_TOT} = ${f3(IPS2)}`,
  `the first log said ${f3(IPS)}; the made-up truth is ${f3(TRUTH)}`,
  `same method, same policy, two logs: ${f3(IPS2)} and ${f3(IPS)}`,
  'one log tells little; the spread over many logs is the real quality',
];
function NoisePic() {
  const { on } = useRow();
  const x = (v: number) => -4.7 + v * 8.5;
  return (
    <group>
      <Cap x={-2.7} y={1.4} size={0.125} color={COL.slate}>estimate of the new policy's click rate</Cap>
      <Seg a={[x(0), 0.4]} b={[x(0.5), 0.4]} color="#94a3b8" width={2} />
      {[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((v) => <Cap key={v} x={x(v)} y={0.2} size={0.1} color={COL.slate}>{f2(v)}</Cap>)}
      <Seg a={[x(TRUTH), 0.25]} b={[x(TRUTH), 0.6]} color={COL.grn} width={3} />
      {on(3) && <Cap x={x(TRUTH)} y={-0.05} size={0.11} color={COL.grn}>{`truth ${f3(TRUTH)}`}</Cap>}
      {on(2) && <Seg a={[x(IPS2), 0.28]} b={[x(IPS2), 0.55]} color={COL.vio} width={4} />}
      {on(2) && <Cap x={x(IPS2)} y={0.9} size={0.11} color={COL.vio}>{`log 2: ${f3(IPS2)}`}</Cap>}
      {on(3) && <Seg a={[x(IPS), 0.28]} b={[x(IPS), 0.55]} color={COL.org} width={4} />}
      {on(3) && <Cap x={x(IPS)} y={0.9} size={0.11} color={COL.org}>{`log 1: ${f3(IPS)}`}</Cap>}
      {on(4) && <Cap x={-2.7} y={-0.3} size={0.125} color={COL.red}>one log can land far from the truth in either direction</Cap>}
    </group>
  );
}
const S20 = STUDY.n20, S200 = STUDY.n200;
const rowsStudy = [
  `${STUDY.logs} seeded logs of 20 requests; truth ${f3(STUDY.truth)}`,
  `mean (sd): IPS ${f3(S20.ips.mean)} (${f3(S20.ips.sd)}), clip ${f3(S20.clipped.mean)} (${f3(S20.clipped.sd)}), SNIPS ${f3(S20.snips.mean)} (${f3(S20.snips.sd)})`,
  `typical error (RMSE) at 20 rows: IPS ${f3(S20.ips.rmse)}, clipped ${f3(S20.clipped.rmse)}, SNIPS ${f3(S20.snips.rmse)}`,
  `${STUDY.logs} logs of 200 requests: sd ${f3(S200.ips.sd)}, ${f3(S200.clipped.sd)}, ${f3(S200.snips.sd)}`,
  `RMSE at 200 rows: IPS ${f3(S200.ips.rmse)}, clipped ${f3(S200.clipped.rmse)}, SNIPS ${f3(S200.snips.rmse)}`,
  'few rows: clipping wins; more rows: its bias stays, SNIPS wins',
];
function StudyPic() {
  const { on } = useRow();
  const es: ('ips' | 'clipped' | 'snips')[] = ['ips', 'clipped', 'snips'], nm = { ips: 'IPS', clipped: 'clipped', snips: 'SNIPS' }, col = { ips: COL.org, clipped: COL.blu, snips: COL.vio };
  return (
    <group>
      <Tbl x={-4.9} top={1.45} cw={[0.95, 0.75, 0.75, 0.75]} ch={0.32} size={0.11} head={['20 rows', 'mean', 'sd', 'RMSE']}
        rows={es.map((e) => [nm[e], f3(S20[e].mean), f3(S20[e].sd), f3(S20[e].rmse)])} show={(_i, j) => (j === 0 ? on(1) : j < 3 ? on(1) : on(2))}
        fill={(_i, j) => (j === 3 ? '#fed7aa' : '#f8fafc')} />
      <Tbl x={-4.9} top={-0.05} cw={[0.95, 0.75, 0.75, 0.75]} ch={0.32} size={0.11} head={['200 rows', 'mean', 'sd', 'RMSE']}
        rows={es.map((e) => [nm[e], f3(S200[e].mean), f3(S200[e].sd), f3(S200[e].rmse)])} show={(_i, j) => (j < 3 ? on(3) : on(4))}
        fill={(_i, j) => (j === 3 ? '#fed7aa' : '#f8fafc')} />
      {es.map((e, i) => (on(2) ? <Bar key={e} x={-1.35 + i * 0.45} y0={0.25} w={0.32} h={S20[e].rmse * 4} color={col[e]} text="" size={0.09} /> : null))}
      {on(2) && <Cap x={-0.9} y={1.35} size={0.1} color={COL.slate}>RMSE at 20 rows</Cap>}
      {es.map((e, i) => (on(4) ? <Bar key={e} x={-1.35 + i * 0.45} y0={-1.45} w={0.32} h={S200[e].rmse * 4} color={col[e]} text="" size={0.09} /> : null))}
      {on(4) && <Cap x={-0.9} y={-0.15} size={0.1} color={COL.slate}>RMSE at 200 rows</Cap>}
      {on(2) && <Cap x={-2.6} y={-1.75} size={0.1} color={COL.slate}>orange IPS, blue clipped, violet SNIPS</Cap>}
    </group>
  );
}
export const noiseDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A second log, a different answer', name: '1 two logs', title: 'one more log, by hand', tone: 'amber', rows: rowsNoise, Pic: NoisePic },
  { k: 'gen', cap: '2 · The general view: 500 seeded logs', name: '2 500 logs', title: 'bias against noise', tone: 'violet', rows: rowsStudy, Pic: StudyPic },
];

export const PropMovie = () => <Story defs={propDefs} />;
export const IpsMovie = () => <Story defs={ipsDefs} />;
export const ClipMovie = () => <Story defs={clipDefs} />;
export const NoiseMovie = () => <Story defs={noiseDefs} />;
void [R, tt];
