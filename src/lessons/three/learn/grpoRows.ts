/**
 * The card rows of the RL-for-reasoning story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: grpoStoryData.ts. First list of each step: the arithmetic on one concrete example. Second list: the general view.
 */
import {
  ANS, A_N, A_P, BETA_HAND, BN, BON_M, B_FROZEN, B_TRAIN, CEIL, CEIL_S, CLASS_NAME, CLASS_W, CRITIC_GB, DELTA, DEV_GB, ENT_TERMS, EPS, E0, E0_SUM, FILT, FMT_A, FMT_BONUS, FMT_R, G, GA, GRAD, H0, HAND_LR, HG, H_UNIF,
  K3_P, KL_M, KL_N, KL_P, KEY, K_ROWS, KS, L0, LEN_REF, LEN_TERMS, LENI, LENN, LENIENT_RAMBLE, LONG_TOK, MAIN, MATCH_N, MEM_ROWS, MIX_CLASS0, N_EXACT, N_NUM, N_PARAM, OBJ, ONE_OF_8, P20, P4, P1_0, PA, PB, PG, PI0, PI1,
  PICK, PICK_R, PK0, PK1, PS, Q0, QC0, QC1, Q_EX, Q_M0, Q_M1, RHO_GRID, RHO_N, RHO_P, ROLL_GRPO, ROLL_LEN, ROLL_PPO, ROLL_TO, R_EXACT, SEEDS, SHORT_TOK, SPEC, STEPS, STRAT, STRICT_RAMBLE, SUR, SUR_N, SUR_P, TERM_N, TERM_P,
  TOK_BON, TOK_RL, T_HID, T_VIS, U, UB, UB_C, UB_K, UB_N, W_LONG, W_SHORT, Z0, ALL_SAME, ci, f2, f3, mixedP, nt, passAt, pc, sg, sum, term, 
} from './grpoStoryData';

const d3 = (x: number) => f3(x).replace(/^0\./, '.').replace(/^−0\./, '−.');
const v3 = (a: number[]) => a.map(d3).join(', ');
const v2 = (a: number[]) => a.map((x) => f2(x)).join(', ');
const mid = Math.floor((MAIN.step.length - 1) / 3);
const stepAt = (i: number) => MAIN.step[i];
const NL = MAIN.step.length - 1;

/* ================= 1. exact-match reward ================= */
export const r1h = [
  `prompt: ${PA} × ${PB}; the checker holds the key`,
  `${PA}×20 = ${P20}, ${PA}×4 = ${P4}, ${P20} + ${P4} = ${KEY}`,
  `answers 1-4: ${ANS.slice(0, 4).join(', ')}`,
  `answers 5-8: ${ANS[4]}, "${ANS[5]}", ${ANS[6]}, ${ANS[7]}`,
  `exact rule: reward 1 if the text is "${KEY}", else 0`,
  `rewards: ${R_EXACT.join(', ')}  (${N_EXACT} of 8 right)`,
  `"${ANS[4]}" is the same number but scores 0: a false negative`,
  `a number parse accepts it: ${N_NUM} of 8 (words still fail)`,
];
export const r1g = [
  'a reward here is a program that reads the answer',
  'exact match: cheap, strict, fooled by formats',
  'number parse: 408 = 408.0 = 4.08e2, one value',
  'symbolic check: 2(x + 1) and 2x + 2 are equal',
  'unit tests: run the code on inputs, compare outputs',
  `same eight answers: exact ${N_EXACT}, number parse ${N_NUM} of 8 right`,
  'no human, no learned reward model, no opinion to game',
  'price: only tasks with a checkable answer qualify',
];

/* ================= 2. unit-test reward ================= */
export const r2h = [
  `spec: f(x) = 3x + 2 (made up); the model writes f`,
  `visible tests x = ${T_VIS.join(', ')} → ${T_VIS.map(SPEC).join(', ')}; hidden x = ${T_HID.join(', ').replace('-', '−')}`,
  ...U.map((u) => `${u.name}: ${u.code}: visible ${u.vis}/${T_VIS.length}, hidden ${u.hid}/${T_HID.length}`),
  `all-pass on visible tests: ${U.map((u) => `${u.name} ${u.visAll}`).join(', ')}`,
  `all-pass on hidden tests: ${U.map((u) => `${u.name} ${u.hidAll}`).join(', ')}`,
];
export const r2g = [
  'reward 1 only if every test passes: all or nothing',
  `or the share passed: ${U.map((u) => `${u.name} ${f2(u.frac, 1)}`).join(', ')}`,
  'C copies the visible answers: it passes them all',
  `hidden tests catch C and D: ${U.filter((u) => u.visAll && !u.hidAll).map((u) => u.name).join(', ')} score 0 there`,
  'all-or-nothing is harder to game than partial credit',
  'a test set is only as good as its coverage',
  'run the code in a sandbox: it can loop or crash',
  'a timeout counts as a failure, reward 0',
];

/* ================= 3. group advantages ================= */
export const r3h = [
  `rewards from step 1 (exact match): ${R_EXACT.join(', ')}`,
  `mean = ${N_EXACT} / 8 = ${f3(GA.mean)}`,
  `std = √(${f3(GA.mean)} × ${f3(1 - GA.mean)}) = ${f3(GA.std)}`,
  `right: (1 − ${f3(GA.mean)}) / ${f3(GA.std)} = ${sg(GA.adv[0])}`,
  `wrong: (0 − ${f3(GA.mean)}) / ${f3(GA.std)} = ${sg(GA.adv[1])}`,
  `sum over the 8: ${N_EXACT} × ${f2(GA.adv[0])} + ${8 - N_EXACT} × (${f2(GA.adv[1])}) = ${f2(sum(GA.adv))}`,
  `only 1 of 8 right: right ${sg(ONE_OF_8.adv[0])}, wrong ${sg(ONE_OF_8.adv[1])}`,
  'a rare success is pushed up hard; each failure a little down',
];
export const r3g = [
  `A = (r − mean) / (std + ${DELTA}), over the ${G} answers`,
  ...K_ROWS.filter((r) => r.k > 0 && r.k < 8).map((r) => `${r.k} of 8 right: right ${sg(r.right)}, wrong ${sg(r.wrong)}`),
  '0 or 8 right: every advantage is 0',
  'a rare success or a rare failure gets the big push',
];

/* ================= 4. clipped objective with KL ================= */
export const r4h = [
  `ε = ${EPS}: clip ρ into [${f2(1 - EPS, 1)}, ${f2(1 + EPS, 1)}]; two made-up answers`,
  `answer +, A = ${sg(A_P, 0)}: ρ = ${v2(RHO_P)}`,
  `min(ρA, clip(ρ)A) = ${v2(TERM_P)}; mean ${f3(SUR_P)}`,
  `answer −, A = ${sg(A_N, 0)}: ρ = ${v2(RHO_N)}`,
  `terms ${v2(TERM_N)}; mean ${f3(SUR_N)}`,
  `KL leash k3 = r − ln r − 1, r = ref / policy; token 1: ${f2(K3_P[0], 4)}`,
  `mean k3: answer + ${f2(KL_P, 4)}, answer − ${f2(KL_N, 4)}; both ${f2(KL_M, 4)}`,
  `objective = ${f3(SUR)} − ${nt(BETA_HAND)} × ${f2(KL_M, 4)} = ${f3(OBJ)}`,
];
export const r4g = [
  'A > 0: min(ρA, clip(ρ)A); the gradient stops above 1.2',
  'A < 0: the gradient stops below 0.8',
  `ρ | ${RHO_GRID.map((r) => f2(r, 1)).join(' | ')}`,
  `A = +1: ${RHO_GRID.map((r) => f2(term(r, 1), 2)).join(' | ')}`,
  `A = −1: ${RHO_GRID.map((r) => f2(term(r, -1), 2)).join(' | ')}`,
  'so one update cannot move a probability by far',
  'the KL term pulls back toward the starting policy',
  `in the runs below the clip fired in ${pc(MAIN.clip, 1)} of answers`,
];

/* ================= 5. no critic: memory ================= */
const [ppo, grpo] = MEM_ROWS;
export const r5h = [
  `assumed: ${f2(N_PARAM / 1e9, 0)}B weights, ${DEV_GB} GB devices; no activations counted`,
  `trainable copy: 2 + 2 + 4 + 4 + 4 = ${B_TRAIN} bytes per weight`,
  '(weights, gradients, master copy, two Adam moments)',
  `a frozen copy: ${B_FROZEN} bytes per weight`,
  `PPO: policy 16 + critic 16 + ref 2 + reward model 2 = ${ppo.bytes}`,
  `${ppo.bytes} × ${f2(N_PARAM / 1e9, 0)}e9 = ${f2(ppo.gb, 0)} GB: ${ppo.dev} devices`,
  `GRPO: policy 16 + reference 2 = ${grpo.bytes}; ${f2(grpo.gb, 0)} GB: ${grpo.dev} devices`,
  `the critic alone: ${B_TRAIN} × ${f2(N_PARAM / 1e9, 0)}e9 = ${f2(CRITIC_GB, 0)} GB`,
];
export const r5g = [
  'no critic: the group mean is the baseline',
  'a critic must guess the reward from half an answer',
  `GRPO baseline: the other ${G - 1} answers to the same prompt`,
  `price: ${G} answers per prompt instead of 1`,
  `tokens per prompt at ${ROLL_LEN} each: PPO ${ci(ROLL_PPO)}, GRPO ${ci(ROLL_GRPO)}`,
  `memory ${f2(ppo.gb, 0)} → ${f2(grpo.gb, 0)} GB; generation ×${G}`,
  'the verifier is a program: no GPU memory',
  'a reward model, when used, is a second large copy',
];

/* ================= 6. toy policy, one update ================= */
const p1h = (i: number) => `${i + 1}`;
export const r6h = [
  `5 strategies, logits z = ${v2(Z0)}`,
  `e^z = ${E0.map((e) => f2(e)).join(', ')}; sum ${f2(E0_SUM)}`,
  `π = e^z / sum = ${v3(PI0)}`,
  `8 answers to one prompt used strategies ${PICK.map((s) => p1h(s)).join(' ')}`,
  `verifier: ${PICK_R.join(', ')}; mean ${f3(HG.mean)}, std ${f3(HG.std)}`,
  `A: right ${sg(HG.adv[1])} (${PICK_R.filter((r) => r).length}×), wrong ${sg(HG.adv[0])} (${PICK_R.filter((r) => !r).length}×)`,
  `grad = ${v2(GRAD)}  (1/8 Σ A (1[j=s] − π))`,
  `z + ${f2(HAND_LR, 1)} × grad → π = ${v3(PI1)}`,
];
export const r6g = [
  'five strategies; every number is an assumption:',
  ...STRAT.map((s, i) => `${s.name}: ${s.len} tok; right ${PS[i].map((p) => Math.round(p * 100)).join('/')}%`),
  `(right on easy / medium / hard); prompts ${CLASS_W.map((w) => Math.round(w * 100)).join('/')}%`,
  'the policy: one softmax over the five logits',
];

/* ================= 7. pass@1 and the run ================= */
const qLine = (c: number) => `${CLASS_NAME[c]}: ${PI0.map((p, s) => `${d3(p)}×${d3(PS[s][c])}`).join('+')} = ${d3(Q0[c])}`;
export const r7h = [
  'chance of a right answer q = Σ π_s × right_s, per class',
  `${qLine(0)}`.slice(0, 200),
  `${qLine(1)}`,
  `${qLine(2)}`,
  `pass@1 = ${f2(CLASS_W[0], 1)}×${d3(Q0[0])} + ${f2(CLASS_W[1], 1)}×${d3(Q0[1])} + ${f2(CLASS_W[2], 1)}×${d3(Q0[2])} = ${d3(P1_0)}`,
  `best single strategy: ${STRAT[CEIL_S].name}, ${d3(CEIL)}`,
  `so no run can pass ${pc(CEIL, 1)} with these five choices`,
  `${SEEDS} seeded runs measure how far it gets`,
];
export const r7g = [
  `${SEEDS} seeded runs, ${STEPS} steps, 8 prompts × 8 answers each`,
  `pass@1 at step 0, ${stepAt(mid)}, ${stepAt(NL)}: ${d3(MAIN.p1[0])}, ${d3(MAIN.p1[mid])}, ${d3(MAIN.p1[NL])}`,
  `${STRAT[2].name} share: ${d3(MAIN.pi[2][0])}, ${d3(MAIN.pi[2][mid])}, ${d3(MAIN.pi[2][NL])}`,
  `spread of final pass@1 over seeds: ±${d3(MAIN.fin.p1sd)}`,
  `reward the trainer saw: ${d3(MAIN.rewW[1])} early, ${d3(MAIN.rewW[NL])} late`,
  `the run ends ${d3(CEIL - MAIN.fin.p1)} under the ceiling ${d3(CEIL)}`,
  'then most groups are all right: nothing left to learn',
  `groups with zero advantage: ${pc(MAIN.zeroW[1])} early, ${pc(MAIN.zeroW[NL])} late`,
];

/* ================= 8. pass@k and entropy ================= */
export const r8h = [
  `one prompt, one answer right with chance q = ${nt(Q_EX)}`,
  `pass@k = 1 − (1 − q)^k: ${[1, 4, 16, 64].map((k) => `k=${k} ${d3(passAt(Q_EX, k))}`).join(', ')}`,
  `8 answers, ${UB_C} right: pass@${UB_K} = 1 − C(${UB_N - UB_C},${UB_K}) / C(${UB_N},${UB_K})`,
  `= 1 − 5 / 70 = ${d3(UB)}`,
  `entropy H = −Σ π log2 π; terms: ${v3(ENT_TERMS)}`,
  `H = ${f3(H0)} bits at the start`,
  `five equal choices would give ${f3(H_UNIF)}; one choice gives 0`,
  'low entropy = the policy has stopped exploring',
];
export const r8g = [
  `pass@k from the start to the end (mean of ${SEEDS} runs):`,
  ...[0, 2, 4, 6].map((i) => `k = ${KS[i]}: ${d3(PK0[i])} → ${d3(PK1[i])}`),
  `entropy: ${f2(MAIN.ent[0])} → ${f2(MAIN.fin.ent)} bits (± ${f2(MAIN.fin.entSd)})`,
  `hard prompts: q ${d3(QC0[2])} → ${d3(QC1[2])}; trick share ${pc(MAIN.pi[4][0], 1)} → ${pc(MAIN.fin.pi[4], 1)}`,
  `entropy fell a lot, yet pass@64 rose: ${d3(PK0[6])} → ${d3(PK1[6])}`,
];

/* ================= 9. format reward and reward hacking ================= */
export const r9h = [
  `format bonus: reward = right + ${nt(FMT_BONUS)} × asked-format (made up)`,
  'eight wrong answers; three are in the asked format',
  `rewards ${FMT_R.map((r) => nt(r) || '0').join(', ')}; mean ${f3(sum(FMT_R) / 8)}`,
  `std ${f3(FMT_A.std)}; A: formatted ${sg(FMT_A.adv[0])}, others ${sg(FMT_A.adv[1])}`,
  'without the bonus: all 0, every advantage 0, no signal',
  'gain: a signal before any answer is right',
  `risk: C copied the tests: visible ${U[2].visAll}, hidden ${U[2].hidAll}`,
  'a lenient checker pays for the number anywhere in the text',
];
export const r9g = [
  `lenient checker (assumed): a rambling answer is accepted ${pc(LENIENT_RAMBLE)}`,
  `the strict checker accepts it ${pc(STRICT_RAMBLE[0])}`,
  `checker reward: ${d3(LENI.chk[0])} → ${d3(LENI.fin.chk)}`,
  `true pass@1 (strict): ${d3(LENI.p1[0])} → ${d3(LENI.fin.p1)}`,
  `ramble share ${pc(LENI.pi[3][0])} → ${pc(LENI.fin.pi[3])}; length ${f2(LENI.len[0], 0)} → ${f2(LENI.fin.len, 0)}`,
  'no bug in GRPO: it climbed the checker it was given',
  'fix: harden the checker, keep hidden tests',
  'and watch the true accuracy, not only the reward',
];

/* ================= 10. length ================= */
export const r10h = [
  'mean length = Σ π_s × length_s (assumed token counts)',
  `start: ${LEN_TERMS.map((t) => f2(t, 1)).join(' + ')}`,
  `= ${f2(L0, 1)} tokens`,
  `end (π: ${v2(MAIN.fin.pi)}): ${f2(MAIN.fin.len, 1)} tokens`,
  'nobody rewarded length: only a right answer was',
  `÷ length: a wrong answer of ${SHORT_TOK} tokens: ${f3(W_SHORT)} per token`,
  `a wrong answer of ${LONG_TOK} tokens: ${f3(W_LONG)} per token`,
  `${f2(W_SHORT / W_LONG, 0)}× lighter push per token on the long wrong one`,
];
export const r10g = [
  `two weightings (toy: ${LEN_REF} tokens = 1, so short counts more)`,
  'constant: every answer counts the same',
  `÷ length: weight ${LEN_REF} / length, ramble ${f2(LEN_REF / STRAT[3].len, 2)}, guess ${f2(LEN_REF / STRAT[0].len, 1)}`,
  `constant: pass@1 ${d3(MAIN.fin.p1)}, length ${f2(MAIN.fin.len, 0)}, H ${f2(MAIN.fin.ent)}`,
  `÷ length: pass@1 ${d3(LENN.fin.p1)}, length ${f2(LENN.fin.len, 0)}, H ${f2(LENN.fin.ent)}`,
  'here ÷ length learned slower and stayed shorter',
  'one toy, one setting: not a verdict on either rule',
  'length growth comes from what wins, not from a bonus',
];

/* ================= 11. filtering ================= */
export const r11h = [
  'all 8 answers right: mean 1, std 0',
  `A = (1 − 1) / (0 + ${DELTA}) = ${f2(ALL_SAME.adv[0])} for every answer`,
  'all 8 wrong: the same, A = 0: nothing to learn',
  'chance a group is mixed, one answer right with chance p:',
  '1 − p^8 − (1 − p)^8',
  `p = ${PG.slice(0, 4).map((p) => `${nt(p).replace(/^0\./, '.')}: ${d3(mixedP(p))}`).join(' | ')}`,
  `p = ${PG.slice(4).map((p) => `${nt(p).replace(/^0\./, '.')}: ${d3(mixedP(p))}`).join(' | ')}`,
  `start: easy ${d3(MIX_CLASS0[0])}, medium ${d3(MIX_CLASS0[1])}, hard ${d3(MIX_CLASS0[2])} mixed`,
];
export const r11g = [
  `groups with zero advantage: ${pc(MAIN.zero)} unfiltered, ${pc(FILT.zero, 1)} filtered`,
  `filter: resample up to 6 times for a mixed group`,
  `answers per step: ${f2(MAIN.roll, 0)} against ${f2(FILT.roll, 0)}`,
  `steps until pass@1 ≥ 0.65: ${f2(MAIN.reachStep ?? 0, 0)} against ${f2(FILT.reachStep ?? 0, 1)}`,
  `answers until then: ${ci(ROLL_TO(MAIN) ?? 0)} against ${ci(ROLL_TO(FILT) ?? 0)}`,
  `final pass@1: ${d3(MAIN.fin.p1)} against ${d3(FILT.fin.p1)}`,
  'filtering saves steps here, not generation',
  'hard prompts stay all-wrong: a curriculum feeds them later',
];

/* ================= 12. best of n against RL ================= */
export const r12h = [
  `one medium prompt: start q = ${d3(Q_M0)}, trained q = ${d3(Q_M1)}`,
  'best-of-n with a verifier: 1 − (1 − q)^n',
  `${[0, 1, 2, 3].map((i) => `n=${BN[i]}: ${d3(BON_M[i])}`).join(', ')}`,
  `trained policy, one answer: ${d3(Q_M1)}`,
  `tokens per question at n = 4: ${f2(TOK_BON(4), 0)} against ${f2(TOK_RL, 0)}`,
  'best-of-n pays at every question, RL paid once in training',
  'best-of-n needs the verifier when answering; RL does not',
  'both rely on the checker being right',
];
export const r12g = [
  `pass@n, start vs trained (${SEEDS} runs):`,
  ...[0, 2, 4, 6].map((i) => `n = ${BN[i]}: ${d3(PK0[i])} against ${d3(PK1[i])}`),
  `start policy matches trained pass@1 at n = ${MATCH_N}`,
  `at n = 64 the trained policy still leads: ${d3(PK1[6])} against ${d3(PK0[6])}`,
  'in this toy RL did not shrink pass@k at large k',
];

