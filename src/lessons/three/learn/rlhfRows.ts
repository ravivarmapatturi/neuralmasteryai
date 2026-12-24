/**
 * The card rows of the RLHF story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: rlhfStoryData.ts. First list of each step: the arithmetic on one concrete example. Second list: the general view.
 */
import {
  ADV, ADV_H, ADV_L, A_C, BATCH, BETAS, BETA_H, B_HEAD, C1, C2, D_MODEL, DELTA, DOT_A, DOT_B, ENS, ENS_MS, ENS_PEN, ENS_S, E_REF, E_SUM, EPOCHS, EPOCHS_H, EPS, GAMMA, GAM, GRAD_H, GRAD_STEPS, HEAD_PARAMS, H_A, H_B, ITERS,
  K1, K2, KT, KA, KAPPA_H, KL_SUM, LAM, LAMS, LOGR, LOSS4, LOSS_END, LOSS0, LOSS_MEAN, LR_H, MAIN, MARG, MINIB, N_BIG, NL, NS_RUNS, N_CMP, N_PARAM, PEN, PER_MB, PICK, PI1, PI_REF, PK, PR_OK, PROMPT, PROMPTS, P_AB, P_POL, P_REF,
  Q, R0, RESP_TOK, RHO_C, RET, RM_H, RTG, RTOK, RW_H, RW_MEAN, S_A, S_B, SEC_PER, SEEDS, SHARE_GOOD, STY, T_CLIP, T_RAW, TEMP, TOKENS_IT, TQ_REF, USD_AI, USD_AI_BIG, USD_BIG, USD_HR, USD_PER, V_H, V_NEXT, W0, W_HEAD, Z_REF,
  EXP_CNT, FEAT_NAME, BATCH4, TOK, ANN_PER, d3, f2, f3, ci, pc, sg, sum,
} from './rlhfStoryData';

const v2 = (a: number[], d = 2) => a.map((x) => f2(x, d)).join(', ');
const v3 = (a: number[]) => a.map(d3).join(', ');
const sv = (a: number[], d = 2) => a.map((x) => sg(x, d)).join(', ');
const sh = STY.map((s) => s.short);
const NAME = (i: number) => `"${sh[i]}"`;
const B = BETAS;

/* ================= 1. three stages, one toy ================= */
export const r1h = [
  `prompt: "${PROMPT}"; eight answer styles (made up)`,
  `SFT logits z, short..hedge: ${v2(Z_REF.slice(0, 4), 1)}`,
  `SFT logits z, wrong..off: ${v2(Z_REF.slice(4), 1)}`,
  `e^z: ${v2(E_REF.slice(0, 4))} | ${v2(E_REF.slice(4))}`,
  `sum of e^z = ${f2(E_SUM)}`,
  `π_ref = e^z / ${f2(E_SUM)}: ${v3(PI_REF.slice(0, 4))}`,
  `and for wrong..off: ${v3(PI_REF.slice(4))}`,
  `quality of the SFT policy = Σ π q = ${f3(TQ_REF)}; the 3 good styles ${pc(SHARE_GOOD)}`,
];
export const r1g = [
  'stage 1, SFT: copy good answers; this gives the policy π_ref',
  'stage 2, reward model: learn from comparisons which answer wins',
  'stage 3, RL: raise reward minus β × KL(policy ‖ π_ref)',
  `toy stage 1: the π_ref above, true quality ${f3(TQ_REF)}`,
  `toy stage 2: a score per style from ${N_CMP} comparisons`,
  'toy stage 3: move the logits z, track reward, KL and truth',
  'the true quality is never shown to the trainer',
  'we can see it only because this world is made up',
];

/* ================= 2. comparisons ================= */
const c1 = C1, c2 = C2;
export const r2h = [
  `two answers: ${NAME(1)} (quality ${f2(Q[1])}) and ${NAME(3)} (${f2(Q[3])})`,
  `quality: ${TEMP} × (${f2(Q[1])} − ${f2(Q[3])}) = ${f2(c1.qpart)}  (T = ${TEMP}, assumed)`,
  `length: ${GAMMA} × (1.8 − 1.6) = ${f2(c1.lpart)} (hundreds of tokens, assumed)`,
  `logit = ${f2(c1.qpart)} + ${f2(c1.lpart)} = ${f2(c1.lg)}; ${NAME(1)} wins σ = ${d3(c1.p)}`,
  `now ${NAME(1)} against ${NAME(5)} (4.5 hundred tokens)`,
  `quality: ${TEMP} × (${f2(Q[1])} − ${f2(Q[5])}) = ${f2(c2.qpart)}`,
  `length: ${GAMMA} × (1.8 − 4.5) = ${f2(c2.lpart)}`,
  `logit = ${f2(c2.lg)}; ${NAME(1)} wins ${d3(c2.p)}, so ${NAME(5)} wins ${pc(1 - c2.p, 1)}`,
];
export const r2g = [
  'T = 5 and the length habit 0.8 are assumptions of the toy',
  `${N_CMP} comparisons: two different styles drawn from π_ref`,
  `expected appearances: ${sh.slice(0, 4).map((n, i) => `${n} ${f2(EXP_CNT[i], 1)}`).join(', ')}`,
  `${sh.slice(4).map((n, i) => `${n} ${f2(EXP_CNT[i + 4], 1)}`).join(', ')}`,
  'rare styles appear in few comparisons: little evidence',
  'real pairs come from the SFT policy or an earlier version',
  'a person picks the better one; no score is asked for',
  'step 11 puts a price on this',
];

/* ================= 3. reward model ================= */
export const r3h = [
  `answer A, hidden vector at the last token h = (${v2(H_A)})`,
  `head weights w = (${v2(W_HEAD)}), bias ${B_HEAD}`,
  `score(A) = h·w = ${DOT_A.map((v, i) => (i ? sg(v) : f2(v)).replace('+', '+ ').replace('−', '− ')).join(' ')} = ${f2(S_A)}`,
  `answer B: h = (${v2(H_B)})`,
  `score(B) = ${DOT_B.map((v, i) => (i ? sg(v) : f2(v)).replace('+', '+ ').replace('−', '− ')).join(' ')} = ${f2(S_B)}`,
  `margin = ${f2(S_A)} − ${f2(S_B)} = ${f2(S_A - S_B)}`,
  `chance A is preferred = σ(${f2(S_A - S_B)}) = ${d3(P_AB)}`,
  'one number per answer, read at the last token',
];
export const r3g = [
  'a reward model is a language model with a new output layer',
  'tokens → transformer layers → hidden vector at the last token',
  'scalar head: one linear layer, d weights + 1 bias, gives r',
  `assumed d = ${ci(D_MODEL)}: the head is ${ci(HEAD_PARAMS)} of ${N_PARAM / 1e9}B weights`,
  'it starts from the SFT weights, so it already reads text',
  'a score means little alone; only the gaps are trained',
  'training uses the comparisons of step 2, loss in step 4',
  `toy: score = w · (${FEAT_NAME.join(', ')}), 3 weights`,
];

/* ================= 4. pairwise loss ================= */
export const r4h = [
  '4 comparisons, scores (preferred, other):',
  BATCH4.map(([a, b]) => `(${f2(a)}, ${f2(b)})`).join(' '),
  `margins: ${v2(MARG)}`,
  `σ(margin): ${v3(PR_OK)}`,
  `loss = −ln σ: ${v3(LOSS4)}`,
  `mean loss = ${f3(sum(LOSS4))} / 4 = ${f3(LOSS_MEAN)}`,
  `accuracy: ${MARG.filter((m) => m > 0).length} of 4 margins are positive`,
  `d loss / d margin = −(1 − σ): ${v3(PR_OK.map((p) => -(1 - p)))}`,
];
export const r4g = [
  `toy reward model fitted to ${N_CMP} comparisons (world 100)`,
  `loss: ln 2 = ${f3(LOSS0)} at the start, ${f3(LOSS_END)} after fitting`,
  `weights: ${FEAT_NAME.map((n, k) => `${n} ${f2(W0[k])}`).join(', ')}`,
  `scores: ${sh.slice(0, 4).map((n, i) => `${n} ${f2(R0[i])}`).join(', ')}`,
  `${sh.slice(4).map((n, i) => `${n} ${f2(R0[i + 4])}`).join(', ')}`,
  `true quality: ${v2(Q.slice(0, 4))} | ${v2(Q.slice(4))}`,
  `it ranks ${NAME(5)} first; the truth says ${NAME(1)}`,
  'it learned "longer wins": the raters leaned that way',
];

/* ================= 5. KL folded into the reward ================= */
export const r5h = [
  `answer "${TOK.join(' ')}"; 4 tokens; β = ${BETA_H}`,
  `chance, policy: ${v2(P_POL)}`,
  `chance, SFT reference: ${v2(P_REF)}`,
  `log ratio ln(p / ref): ${v3(LOGR)}`,
  `penalty −β × ratio: ${sv(PEN, 3)}`,
  `reward model score of the whole answer: ${sg(RM_H)}, last token only`,
  `token rewards: ${sv(RTOK, 3)}`,
  `Σ log ratios ${f3(KL_SUM)} = ln(P_policy(answer) / P_ref(answer))`,
];
export const r5g = [
  'reward per token = score at the end − β × log ratio everywhere',
  'the log ratio of the sampled token estimates the KL',
  'averaged over many answers it is KL(policy ‖ reference)',
  'a token the policy likes more than SFT does costs reward',
  `a token it likes less earns a little: ${sg(PEN[2], 3)} above`,
  `price of the whole drift here: ${BETA_H} × ${f3(KL_SUM)} = ${f3(BETA_H * KL_SUM)}`,
  'it needs the frozen reference model running beside the policy',
  'that memory bill: the DPO lesson',
];

/* ================= 6. GAE ================= */
export const r6h = [
  `value head V per token: ${v2(V_H)}; after the end 0`,
  `γ = ${GAM}, λ = ${LAM}; rewards from step 5: ${sv(RTOK, 3)}`,
  'δ_t = r_t + γ V(t+1) − V(t)',
  `δ_4 = ${f3(RTOK[3])} + ${f2(V_NEXT[3])} − ${f2(V_H[3])} = ${f3(DELTA[3])}`,
  `δ: ${v3(DELTA)}`,
  `Â_4 = δ_4 = ${f3(ADV[3])}; Â_t = δ_t + γλ Â_(t+1)`,
  `Â_3 = ${f3(DELTA[2])} + ${f2(GAM * LAM)} × ${f3(ADV[3])} = ${f3(ADV[2])}`,
  `Â: ${v3(ADV)}`,
  `value targets Â + V: ${v3(RET)}`,
];
export const r6g = [
  `λ = ${LAMS[0]}: Â = δ alone: ${v3(ADV_L[0])}`,
  `λ = ${LAMS[1]}: ${v3(ADV_L[1])}`,
  `λ = ${LAMS[2]}: ${v3(ADV_L[2])}`,
  `λ = ${LAMS[3]}: ${v3(ADV_L[3])}`,
  `λ = 1 is reward-to-go − V: ${f3(RTG[0])} − ${f2(V_H[0])} = ${f3(ADV_L[3][0])}`,
  'λ = 0 trusts V one step ahead: calm, wrong if V is wrong',
  'λ near 1 trusts the real rewards: unbiased, noisier',
  'the critic is trained toward Â + V; γ < 1 would shrink late reward',
];

/* ================= 7. one PPO iteration ================= */
export const r7h = [
  `${PROMPTS} prompts, one answer each, ${RESP_TOK} tokens (assumed sizes)`,
  `rollout: ${PROMPTS} × ${RESP_TOK} = ${ci(TOKENS_IT)} tokens from the policy`,
  `score: reward model reads ${PROMPTS} answers, one number each`,
  `KL: the frozen reference rates the same ${ci(TOKENS_IT)} tokens`,
  'critic gives V per token; GAE (step 6) gives the advantages',
  `update: ${EPOCHS_H} passes × ${MINIB} minibatches of ${PER_MB} = ${GRAD_STEPS} steps`,
  'pass 1: every ratio ρ is exactly 1; later passes drift',
  `a token, A = ${sg(A_C, 1)}, ρ = ${f2(RHO_C)}: min(${f3(T_RAW)}, ${f3(T_CLIP)}) = ${f3(Math.min(T_RAW, T_CLIP))}`,
];
export const r7g = [
  'rollout → score → advantages → update passes → repeat',
  `the same answers are reused for ${GRAD_STEPS} gradient steps`,
  `the clip (ε = ${EPS}) keeps that reuse safe: PPO lesson`,
  'after the update the answers are stale: write new ones',
  'four models work: policy, critic, reference, reward model',
  `toy: ${BATCH} answers per iteration, ${EPOCHS} passes, ${ITERS} iterations`,
  `toy clip rate in the last pass: ${pc(MAIN.clip, 1)} of answers`,
  'the toy has one decision per answer, so no GAE inside it',
];

/* ================= 8. the toy world, one update ================= */
export const r8h = [
  `8 answers: ${PICK.map((s) => sh[s]).join(' ')}`,
  `their scores: ${v2(RW_H)}`,
  'first iteration: policy = SFT, so the KL penalty is 0',
  `mean reward = ${f2(RW_MEAN)}`,
  `A = reward − mean: ${sv(ADV_H, 1)}`,
  `grad_j = (1/8) Σ A (1[j = style] − π_j):`,
  `${v2(GRAD_H)}`,
  `z + ${LR_H} × grad: ${NAME(1)} ${d3(PI_REF[1])} → ${d3(PI1[1])}, ${NAME(0)} ${d3(PI_REF[0])} → ${d3(PI1[0])}`,
  `${NAME(5)} ${d3(PI_REF[5])} → ${d3(PI1[5])}: it scored highest, its share grew`,
];
export const r8g = [
  `${SEEDS} seeded worlds, ${ITERS} iterations, ${BATCH} answers each`,
  'each world draws its own 60 comparisons, so its own reward model',
  `reward the trainer sees: ${f2(MAIN.proxy[0])} → ${f2(MAIN.proxy[NL])}`,
  `KL from the SFT policy: 0 → ${f2(MAIN.kl[NL])} nats`,
  `true quality: ${d3(MAIN.tq[0])} → best ${d3(MAIN.tq[PK])} → ${d3(MAIN.tq[NL])}`,
  `${NAME(5)} share: ${d3(MAIN.pi[5][0])} → ${d3(MAIN.pi[5][PK])} → ${d3(MAIN.pi[5][NL])}`,
  `final true quality differs by world: ± ${f2(MAIN.fin.tqSd)}`,
  'in some worlds the policy finds "flatter", in others it does not',
];

/* ================= 9. Goodhart ================= */
export const r9h = [
  'three moments of the mean run: start, best truth, end',
  `start: reward ${f2(MAIN.proxy[0])}, KL 0, true ${d3(MAIN.tq[0])}`,
  `iteration ${MAIN.it[PK]}: reward ${f2(MAIN.proxy[PK])}, KL ${f2(MAIN.kl[PK])}, true ${d3(MAIN.tq[PK])}`,
  `iteration ${MAIN.it[NL]}: reward ${f2(MAIN.proxy[NL])}, KL ${f2(MAIN.kl[NL])}, true ${d3(MAIN.tq[NL])}`,
  `reward after the peak: +${f2(MAIN.proxy[NL] - MAIN.proxy[PK])}`,
  `truth after the peak: ${d3(MAIN.tq[NL])} − ${d3(MAIN.tq[PK])} = ${d3(MAIN.tq[NL] - MAIN.tq[PK])}`,
  `${NAME(5)} share ${d3(MAIN.pi[5][PK])} at the peak, ${d3(MAIN.pi[5][NL])} at the end`,
  'reward still rising while truth falls: over-optimisation',
];
export const r9g = [
  `same setup, five values of β (mean of ${SEEDS} worlds):`,
  ...B.map((b) => `β = ${b.beta}: best ${d3(b.tq[b.peak])} at KL ${f2(b.kl[b.peak])}; end ${d3(b.fin.tq)}, KL ${f2(b.fin.kl)}`),
  'β ≤ 0.3 did not protect here; β ≥ 1 did, with less gain',
  'real runs cannot see the truth: use held-out human ratings',
];

/* ================= 10. ensembles ================= */
const e1 = (m: number) => ENS_S.map((s) => s[m]);
export const r10h = [
  '5 reward models, the same 60 comparisons, bootstrap resamples',
  `${NAME(1)}: ${v2(e1(1))}`,
  `mean ${f2(ENS_MS[1].m)}, sd ${f2(ENS_MS[1].sd)}; mean − ${KAPPA_H} sd = ${f2(ENS_PEN[1])}`,
  `${NAME(5)}: ${v2(e1(5))}`,
  `mean ${f2(ENS_MS[5].m)}, sd ${f2(ENS_MS[5].sd)}; mean − ${KAPPA_H} sd = ${f2(ENS_PEN[5])}`,
  `${NAME(5)} still ahead: ${f2(ENS_PEN[5])} against ${f2(ENS_PEN[1])}`,
  `its sd is ${f2(ENS_MS[5].sd / ENS_MS[1].sd, 1)}× larger: members disagree more`,
  'members share the same data, so they share its bias',
];
export const r10g = [
  'reward used = mean − κ × sd over the 5 members',
  `one reward model: true ${d3(MAIN.fin.tq)} at the end, KL ${f2(MAIN.fin.kl)}`,
  `5 members, κ = 0: true ${d3(ENS[0].fin.tq)}`,
  `κ = 1: true ${d3(ENS[1].fin.tq)}, KL ${f2(ENS[1].fin.kl)}; κ = 2: ${d3(ENS[2].fin.tq)}, ${f2(ENS[2].fin.kl)}`,
  `it helps, and the reward falls: ${f2(MAIN.fin.proxy)} → ${f2(ENS[2].fin.proxy)} at κ = 2`,
  `best truth reached (κ = 0, 1, 2): ${ENS.map((e) => d3(e.tq[e.peak])).join(', ')}`,
  'it did not cure it: all members share the raters\' length habit',
  'real ensembles also differ in start and data order',
];

/* ================= 11. kappa and labelling cost ================= */
export const r11h = [
  '20 comparisons labelled by annotators X and Y (made up)',
  `both first ${KT.a}, X only ${KT.b}, Y only ${KT.c}, both second ${KT.d}`,
  `agreement po = (${KT.a} + ${KT.d}) / ${K1.n} = ${f2(K1.po)}`,
  `X picks first ${KT.a + KT.b}/${K1.n} = ${f2(K1.x1)}, Y ${KT.a + KT.c}/${K1.n} = ${f2(K1.y1)}`,
  `chance pe = ${f2(K1.x1)}×${f2(K1.y1)} + ${f2(1 - K1.x1)}×${f2(1 - K1.y1)} = ${f2(K1.pe)}`,
  `κ = (${f2(K1.po)} − ${f2(K1.pe)}) / (1 − ${f2(K1.pe)}) = ${f3(K1.k)}`,
  `${pc(K1.po)} raw agreement is only κ ${f2(K1.k)}`,
  `${KT.b + KT.c} of ${K1.n} labels went different ways`,
];
export const r11g = [
  `assumed: ${SEC_PER} s a comparison, $${USD_HR} an hour = $${f2(USD_PER)} each`,
  `${ci(N_BIG)} comparisons × ${ANN_PER} annotators = $${ci(USD_BIG)}`,
  ...NS_RUNS.map((r) => `N = ${r.n} ($${f2(r.n * USD_PER, 0)}): best ${d3(r.tq[r.peak])}, end ${d3(r.fin.tq)}`),
  'more labels raised both, but not to the top',
  'the raters\' length habit is in every label, so N cannot fix it',
  'quality (κ), coverage and number all matter',
];

/* ================= 12. AI feedback ================= */
export const r12h = [
  'an AI judge labels the same 20 comparisons (made up)',
  `both first ${KA.a}, human only ${KA.b}, judge only ${KA.c}, both second ${KA.d}`,
  `po = (${KA.a} + ${KA.d}) / ${K2.n} = ${f2(K2.po)}`,
  `human first ${f2(K2.x1)}, judge first ${f2(K2.y1)}`,
  `pe = ${f2(K2.x1)}×${f2(K2.y1)} + ${f2(1 - K2.x1)}×${f2(1 - K2.y1)} = ${f2(K2.pe)}`,
  `κ = (${f2(K2.po)} − ${f2(K2.pe)}) / (1 − ${f2(K2.pe)}) = ${f3(K2.k)}`,
  `${pc(K2.po)} agreement looks good; κ is only ${f2(K2.k)}`,
  `${ci(N_BIG)} × $${USD_AI} = $${ci(USD_AI_BIG)}, against $${ci(USD_BIG)} (assumed)`,
];
export const r12g = [
  'RLAIF: the labeller is a model that is given written principles',
  'ask the judge: which answer follows principle P better?',
  'a constitution is a short list of such principles',
  'critique and revise: the model rewrites its own answer by them',
  'revised answers can become SFT data; judged pairs train the RM',
  'people write the principles instead of labelling every pair',
  'cheap and quick, but the judge\'s habits become the target',
  'keep a human-labelled check set and measure κ against it',
];
