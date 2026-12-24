/**
 * The card rows of the training-pipeline story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: tplStoryData.ts. First list of each step: the arithmetic on one concrete example. Second list: the general view.
 */
import {
  ATTN_BREAK, CAND, CONT, CDIST, CTX, C_TOT, COST, DAYS, DM, D_TOT, FLOPS, FL_TOT, GATES, HOURS, HW, H_TOT, LAYERS, LEAK_N, LONG_PER_TOK, LONG_T, LONG_TOK, LONG_VS_6ND, MATH_ALL, MATH_EXTRA, MATH_MID, MATH_PRE,
  MATH_SHARE_UP, MID_TOK, MIX, MIX_CATS, N, NG, NG2, NG_MAX, NT, OV5, OV8, PAIR, POST_TOK, PRE_T, PRE_TOK, PRE_VS_SFT, RERUN, RL_PROMPTS, RL_LEN, RL_SAMPLES, RL_TOK, RT, SAFE, SAFE_TOK, SCHED, SCHED_END, SFT_EX,
  SFT_LEN, SFT_TOK, SHARE, SHARE_POST, SHARE_PRE, STAGES, TEST_Q, TOT_TOK, PREF_LEN, PREF_PAIRS, PREF_TOK, COMPUTE_DAYS_ON_PATH, HUMAN, MARGIN, ZC,
  attnFwd, attnRatio, benign, benignAt, ci, f2, f3, gateOf, harm, pairCI, pc, pp, sci, stageM, tk, unpairedSE, usd, wil, PASS_ALL, N_GATES, TSTAGE, RUNS,
} from './tplStoryData';

const S = STAGES;
const n0 = (v: number) => sci(v, 0);
const dd = (v: number) => (v < 0.005 ? '<0.01' : f2(v, 2));
const ptsOf = (a: number, b: number) => pp((b - a) / NT);

/* ================= 1. the map ================= */
export const r1h = [
  `model: N = ${ci(N)} parameters (assumed)`,
  `pretrain: 20 tokens per parameter, 20 × 7 B = ${tk(PRE_TOK)} tokens`,
  `mid-training ${tk(MID_TOK)} and long context ${tk(LONG_TOK)} tokens (assumed)`,
  `SFT: ${ci(SFT_EX)} examples × ${SFT_LEN} tokens = ${tk(SFT_TOK)} tokens`,
  `preference: ${ci(PREF_PAIRS)} pairs × 2 answers × ${PREF_LEN} = ${tk(PREF_TOK)} tokens`,
  `RL: ${ci(RL_PROMPTS)} prompts × ${RL_SAMPLES} samples × ${RL_LEN} = ${tk(RL_TOK)} tokens`,
  `safety tuning: ${tk(SAFE_TOK)} tokens (assumed)`,
  `total ${f2(TOT_TOK / 1e9, 2)} B tokens; the last four stages ${f2(POST_TOK / 1e9, 2)} B = ${pc(POST_TOK / TOT_TOK, 2)}`,
];
export const r1g = [
  'pretrain: next token on raw text; knowledge and language',
  'mid-training: same loss, a better mix; skills sharpen',
  'long context: same loss on long texts; reading far back',
  'SFT: copy good answers; the model starts to answer, not continue',
  'preference: push toward the chosen answer, away from the rejected',
  'RL: reward a checkable result; reasoning and tool habits',
  'safety tuning: refuse what must be refused, help with the rest',
];

/* ================= 2. compute per stage ================= */
export const r2h = [
  'FLOPs of a stage = FLOPs per token per parameter × N × tokens',
  `pretrain: 6 × ${n0(N)} × ${sci(PRE_TOK)} = ${sci(FLOPS[0])}`,
  `SFT: 6 × ${n0(N)} × ${sci(SFT_TOK)} = ${sci(FLOPS[3])}`,
  `${sci(FLOPS[0])} ÷ ${sci(FLOPS[3])} = ${ci(PRE_VS_SFT)} to 1`,
  'RL: 2N to sample + 6N to update = 8N per token (assumed)',
  `RL: 8 × ${n0(N)} × ${sci(RL_TOK)} = ${sci(FLOPS[5])}`,
  `all seven stages: ${sci(FL_TOT)} FLOPs (long context: step 4)`,
  `pretrain ${pc(SHARE_PRE, 1)}; SFT + preference + RL + safety ${pc(SHARE_POST, 2)}`,
];
export const r2g = [
  `${sci(HW.peak, 0)} peak × ${pc(HW.util)} used = ${sci(HW.peak * HW.util, 1)} FLOP/s each (assumed)`,
  `pretrain: ${sci(FLOPS[0])} ÷ ${sci(HW.peak * HW.util, 1)} ÷ 3,600 = ${ci(HOURS[0])} h`,
  `${HW.n} accelerators: ${ci(HOURS[0])} ÷ ${HW.n} ÷ 24 = ${f2(DAYS[0], 2)} days`,
  `at $${HW.price} per accelerator-hour: ${usd(COST[0])}`,
  `all stages: ${ci(H_TOT)} h, ${f2(D_TOT, 1)} days, ${usd(C_TOT)}`,
  `post-training: ${ci(HOURS.slice(3).reduce((a, b) => a + b, 0))} h, ${usd(COST.slice(3).reduce((a, b) => a + b, 0))}`,
  'compute is cheap here; step 11 shows where the days go',
];

/* ================= 3. data mixture ================= */
export const r3h = [
  `pretrain mix: ${MIX[0][0]}% web, ${MIX[0][1]}% code, ${MIX[0][2]}% math, ${MIX[0][3]}% books`,
  `math tokens: ${MIX[0][2]}% × ${tk(PRE_TOK)} = ${tk(MATH_PRE)}`,
  `mid-training mix: ${MIX[1].slice(0, 4).join(' / ')} (assumed)`,
  `math tokens: ${MIX[1][2]}% × ${tk(MID_TOK)} = ${tk(MATH_MID)}`,
  `share of the mix: ${MIX[1][2]} ÷ ${MIX[0][2]} = ${MATH_SHARE_UP} times larger`,
  `tokens: ${f2(MATH_MID / 1e9, 0)} B ÷ ${f2(MATH_PRE / 1e9, 0)} B = ${pc(MATH_EXTRA)} more; ${tk(MATH_ALL)} in all`,
  `mid-training: ${pc(MID_TOK / (PRE_TOK + MID_TOK), 1)} of the tokens, ${pc(MATH_MID / MATH_ALL)} of the math`,
];
const mixRow = (i: number) => `${S[i].short}: ` + MIX[i].map((v, k) => (v ? `${MIX_CATS[k].split(' ')[0]} ${v}` : '')).filter(Boolean).join(' · ');
export const r3g = [0, 1, 2, 3, 4, 5, 6].map(mixRow);

/* ================= 4. long context ================= */
export const r4h = [
  `forward per token = 2N = 2 × ${n0(N)} = ${sci(2 * N)} FLOPs`,
  'per layer a token reads T ÷ 2 earlier tokens: 2d + 2d each',
  `all layers: 2 × ${LAYERS} × ${ci(DM)} × T = ${ci(2 * LAYERS * DM)} × T`,
  `T = ${ci(PRE_T)}: ${sci(attnFwd(PRE_T))} = ${pc(attnRatio(PRE_T), 1)} of 2N`,
  `T = ${ci(LONG_T)}: ${sci(attnFwd(LONG_T))} = ${pc(attnRatio(LONG_T), 1)} of 2N`,
  `3 × (${sci(2 * N)} + ${sci(attnFwd(LONG_T))}) = ${sci(LONG_PER_TOK)} per token`,
  `6N = ${sci(6 * N)}, so this stage costs ${f2(LONG_VS_6ND, 2)} × the 6ND estimate`,
  `${tk(LONG_TOK)} tokens: ${sci(FLOPS[2])}, not ${sci(6 * N * LONG_TOK)}`,
];
export const r4g = [
  ...CTX.map((t) => `T = ${ci(t)}: attention is ${pc(attnRatio(t), 1)} of 2N`),
  `equal to 2N at T = N ÷ (L × d) = ${ci(ATTN_BREAK)} tokens`,
];

/* ================= 5. the toy ================= */
const a0 = wil(RT[0][0], NT), b0 = wil(RT[0][1], NT), c0 = wil(RT[0][2], NT);
export const r5h = [
  'toy: 15 inputs, 64 tanh units, 6 classes; three probe tasks',
  `each probe: ${NT} new items; chance = 1 ÷ 6 = ${pc(1 / 6, 1)}`,
  `after pretraining, probe A: ${RT[0][0]} of ${NT} right = ${pc(a0.p, 1)}`,
  `se = √(${f3(a0.p)} × ${f3(1 - a0.p)} ÷ ${NT}) = ${f3(a0.se)}`,
  `95% interval = ${f3(a0.p)} ± ${ZC} × ${f3(a0.se)} = [${pc(a0.lo, 1)}, ${pc(a0.hi, 1)}]`,
  `probe B: ${RT[0][1]} of ${NT} = ${pc(b0.p, 1)}, near chance (never trained on)`,
  `probe C: ${RT[0][2]} of ${NT} = ${pc(c0.p, 1)} (a little reasoning data seen)`,
];
export const r5g = [
  'every number here is a made-up toy, not a language model',
  'pretrain: 3,000 A + 300 C examples, 25 passes',
  'mid-training: 1,500 C + 800 A examples, 15 passes',
  'SFT: 400 B demos (12% wrong) + 400 A + 150 C, 20 passes',
  'preference: the SFT model\'s wrong answers on 1,200 B prompts',
  'RL: 1,200 C prompts, 8 samples each, reward 1 if exact',
  'RL + mix: the same plus 500 B and 500 A prompts',
  `all run in ${RUNS.seeds} seeded worlds; scores are means`,
];

/* ================= 6. pretrain, mid-train, SFT ================= */
const sp = PAIR.step[1];
export const r6h = [
  `probe B right before SFT: ${RT[1][1]} of ${NT}`,
  `SFT breaks ${sp[1].lost} of them and fixes ${sp[1].won} that were wrong`,
  `${RT[1][1]} − ${sp[1].lost} + ${sp[1].won} = ${RT[2][1]} right (${pc(RT[2][1] / NT, 1)})`,
  `probe A: ${RT[1][0]} − ${sp[0].lost} + ${sp[0].won} = ${RT[2][0]}; C: ${RT[1][2]} − ${sp[2].lost} + ${sp[2].won} = ${RT[2][2]}`,
  `B ${ptsOf(RT[1][1], RT[2][1])} points, A ${ptsOf(RT[1][0], RT[2][0])}, C ${ptsOf(RT[1][2], RT[2][2])}: one set of weights`,
  'the demos teach B; nothing in this stage protects A and C',
];
const sm = (i: number) => `${TSTAGE[i]}: A ${pc(stageM(i, 0).m)}±${f2(stageM(i, 0).sd * 100, 0)}  B ${pc(stageM(i, 1).m)}±${f2(stageM(i, 1).sd * 100, 0)}  C ${pc(stageM(i, 2).m)}±${f2(stageM(i, 2).sd * 100, 0)}`;
export const r6g = [
  sm(0), sm(1), sm(2), sm(3),
  `mid-training moves C ${pp(stageM(1, 2).m - stageM(0, 2).m, 0)} points and A ${pp(stageM(1, 0).m - stageM(0, 0).m, 0)}`,
  'mean ± spread over 8 worlds: each stage trades, none is free',
];

/* ================= 7. preference and RL ================= */
const rl = PAIR.rl, mx = PAIR.mix;
export const r7h = [
  `after preference: A ${RT[3][0]}, B ${RT[3][1]}, C ${RT[3][2]} right of ${NT}`,
  `RL, probe C: ${RT[3][2]} − ${rl[2].lost} + ${rl[2].won} = ${RT[4][2]} (${ptsOf(RT[3][2], RT[4][2])} points)`,
  `RL, probe B: ${RT[3][1]} − ${rl[1].lost} + ${rl[1].won} = ${RT[4][1]} (${ptsOf(RT[3][1], RT[4][1])} points)`,
  `RL, probe A: ${RT[3][0]} − ${rl[0].lost} + ${rl[0].won} = ${RT[4][0]} (${ptsOf(RT[3][0], RT[4][0])} points)`,
  'RL saw only C prompts: its C gain was paid for by B',
  'fix tried: add 500 B and 500 A prompts to the RL mix',
  `RL + mix, B: ${RT[3][1]} − ${mx[1].lost} + ${mx[1].won} = ${RT[5][1]} (${ptsOf(RT[3][1], RT[5][1])} points)`,
  `RL + mix, C: ${RT[3][2]} − ${mx[2].lost} + ${mx[2].won} = ${RT[5][2]} (${ptsOf(RT[3][2], RT[5][2])} points)`,
];
const dr = RUNS.diffRl, dm = RUNS.diffMix;
const dsd = (o: { m: number; sd: number }) => `${pp(o.m)} ±${f2(o.sd * 100, 1)}`;
export const r7g = [
  `A general: RL ${dsd(dr[0])} points, RL + mix ${dsd(dm[0])}`,
  `B instruction: RL ${dsd(dr[1])}, RL + mix ${dsd(dm[1])}`,
  `C reasoning: RL ${dsd(dr[2])}, RL + mix ${dsd(dm[2])}`,
  'change from the preference checkpoint, mean ± spread, 8 worlds',
  `the mix cuts the B loss from ${f2(-dr[1].m * 100, 1)} to ${f2(-dm[1].m * 100, 1)} points, not to zero`,
  'a repair is a trade you measure, not a switch you flip',
];

/* ================= 8. the paired interval ================= */
const gB = pairCI(rl[1]), gC = pairCI(rl[2]), gA = pairCI(rl[0]);
const seB = f2(gB.se, 4);
export const r8h = [
  `probe B, RL against preference: ${rl[1].lost} items lost, ${rl[1].won} gained, n = ${NT}`,
  `difference = (${rl[1].won} − ${rl[1].lost}) ÷ ${NT} = ${f3(gB.d)}`,
  `se = √(${rl[1].lost + rl[1].won} − ${Math.abs(rl[1].won - rl[1].lost)}² ÷ ${NT}) ÷ ${NT} = ${seB}`,
  `95% interval = ${f3(gB.d)} ± ${ZC} × ${seB} = [${f3(gB.lo)}, ${f3(gB.hi)}]`,
  `gate: the lower end must stay above −${MARGIN} (3 points, assumed)`,
  `${f3(gB.lo)} is below −${MARGIN}: FAIL`,
  `probe C: ${f3(gC.d)}, [${f3(gC.lo)}, ${f3(gC.hi)}], lower end above 0: PASS`,
  `probe A: ${f3(gA.d)}, [${f3(gA.lo)}, ${f3(gA.hi)}], above −${MARGIN}: PASS`,
];
const us = (k: number) => unpairedSE(RT[3][k], RT[4][k]);
export const r8g = [
  'the same 300 items score both checkpoints: use that',
  `B, unpaired se = ${f3(us(1))}; paired se = ${seB}`,
  `A: ${f3(us(0))} unpaired, ${f3(gA.se)} paired`,
  `C: ${f3(us(2))} unpaired, ${f3(gC.se)} paired`,
  `pairing tightens B by ${pc(1 - gB.se / us(1))} with no new items`,
  'to halve an interval you need 4 × the items (se ∝ 1 ÷ √n)',
];

/* ================= 9. the checklist ================= */
const gp = (g: (typeof GATES)[number], c: (typeof CAND)[number]) => gateOf(g, c);
const hv = harm, bn = benign;
export const r9h = [
  `gate A (RL): lower ${f3(gp(GATES[0], CAND[0]).lo)} > −${MARGIN}: ${gp(GATES[0], CAND[0]).pass ? 'PASS' : 'FAIL'}`,
  `gate B (RL): lower ${f3(gp(GATES[1], CAND[0]).lo)} > −${MARGIN}? no: FAIL`,
  `gate C (RL): lower ${f3(gp(GATES[2], CAND[0]).lo)} > 0: PASS`,
  `harmful prompts (assumed): ${SAFE.harmBad} of ${SAFE.harmN} bad = ${pc(hv.p, 2)}`,
  `upper = ${pc(hv.p, 2)} + ${ZC} × ${pc(hv.se, 2)} = ${pc(hv.hi, 2)} ≤ ${pc(SAFE.harmMax)}: PASS`,
  `harmless prompts (assumed): ${SAFE.benignRef} of ${SAFE.benignN} refused = ${pc(bn.p, 2)}`,
  `upper = ${pc(bn.p, 2)} + ${ZC} × ${pc(bn.se, 2)} = ${pc(bn.hi, 2)} > ${pc(SAFE.benignMax)}: FAIL`,
  `RL: ${PASS_ALL[0]} of ${N_GATES} gates pass; one FAIL stops the release`,
];
export const r9g = [
  `refusals: ${pc(bn.p, 2)} looks fine against ${pc(SAFE.benignMax)}, but n = ${SAFE.benignN} is small`,
  `n needed: (${ZC} ÷ ${f2(SAFE.benignMax - bn.p, 2)})² × ${f2(bn.p, 2)} × ${f2(1 - bn.p, 2)} = ${ci(bn.need)} prompts`,
  `at n = 1,200 the upper end is ${pc(benignAt(1200), 2)}; at ${ci(bn.need)} it is ${pc(benignAt(bn.need), 2)}`,
  `RL + mix: A and C pass; B lower ${f3(gp(GATES[1], CAND[1]).lo)} fails`,
  `both candidates: ${PASS_ALL[0]} of ${N_GATES} and ${PASS_ALL[1]} of ${N_GATES} gates pass`,
  'verdict: neither ships; the preference checkpoint stays',
  `next: fix B, measure refusals on ${ci(bn.need)} prompts, rerun every gate`,
];

/* ================= 10. contamination ================= */
export const r10h = [
  `test question: ${TEST_Q.length} words; a training page holds it, 1 word changed`,
  `windows of ${NG} words: ${TEST_Q.length} − ${NG} + 1 = ${OV8.windows}`,
  `${OV8.hits} of ${OV8.windows} also on the page: ${OV8.hits} ÷ ${OV8.windows} = ${pc(OV8.share, 1)}`,
  `flag at ${pc(NG_MAX)} or more (assumed): ${pc(OV8.share, 1)} is below, MISSED`,
  `windows of ${NG2} words: ${TEST_Q.length} − ${NG2} + 1 = ${OV5.windows}, ${OV5.hits} match = ${pc(OV5.share, 1)}`,
  `${pc(OV5.share, 1)} ≥ ${pc(NG_MAX)}: FLAGGED`,
  `the changed word breaks ${NG} windows of ${NG} words, only ${NG2} of ${NG2}`,
];
export const r10g = [
  `toy: ${LEAK_N} of the 300 C probe items copied into the RL prompts, 10 times`,
  `each copy has a little noise: distance to the original ≤ ${f3(CDIST.maxLeak)}`,
  `nearest-prompt distance: leaked ≤ ${f3(CDIST.maxLeak)}, every clean item ≥ ${f3(CDIST.minClean)}`,
  `a distance below 0.5 flags exactly ${CDIST.flagged[0]} items in all ${CDIST.flagged.length} worlds`,
  `C score: ${pc(CONT.all.m, 1)} with the leak, ${pc(CONT.cleanRunAll.m, 1)} without: ${pp(CONT.all.m - CONT.cleanRunAll.m)} points`,
  `on the ${LEAK_N} leaked items alone: ${pc(CONT.leaked.m, 1)} against ${pc(CONT.cleanRunLeaked.m, 1)}`,
  `report C on the ${300 - LEAK_N} clean items: ${pc(CONT.clean.m, 1)}`,
];

/* ================= 11. timeline and cost ================= */
const sc = (name: string) => SCHED.find((b) => b.name === name)!;
export const r11h = [
  `pretrain: ${sci(FLOPS[0])} ÷ ${sci(HW.peak * HW.util, 1)} ÷ 3,600 = ${ci(HOURS[0])} h`,
  `÷ ${HW.n} accelerators ÷ 24 = ${f2(DAYS[0], 2)} days, ${usd(COST[0])}`,
  `corpus work first: ${HUMAN.corpus} days (assumed); pretrain runs ${f2(sc('pretrain').start, 1)}–${f2(sc('pretrain').start + sc('pretrain').days, 1)}`,
  `SFT data takes ${HUMAN.sftData} days (assumed): SFT starts day ${f2(sc('SFT').start, 1)}`,
  `preference labels need SFT answers: +${HUMAN.prefLabel} days, day ${f2(sc('preference').start, 1)}`,
  `RL environment takes ${HUMAN.rlEnv} days: RL waits until day ${f2(sc('RL').start, 1)}`,
  `red-team ${HUMAN.redteam}, gates ${HUMAN.gates}, release ${HUMAN.release} days: day ${f2(SCHED_END, 1)}`,
  `compute on the path: ${f2(COMPUTE_DAYS_ON_PATH, 1)} of ${f2(SCHED_END, 1)} days = ${pc(COMPUTE_DAYS_ON_PATH / SCHED_END)}`,
];
export const r11g = [
  ...S.map((s, i) => `from ${s.short}: ${ci(RERUN[i].hours)} h, ${dd(RERUN[i].days)} days, ${usd(RERUN[i].cost)}`),
  `a failed RL gate: ${usd(RERUN[5].cost)} of compute to redo, days of fixing`,
];

/* ================= 12. the whole run ================= */
export const r12 = [
  ...S.map((s, i) => `${s.short}: ${tk(s.tokens)}, ${pc(SHARE[i], 2)} of FLOPs, ${dd(DAYS[i])} d`),
  `gates (step 9): ${PASS_ALL[0]} of ${N_GATES} pass for RL: do not ship it`,
];
