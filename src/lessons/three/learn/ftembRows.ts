/**
 * The card rows of the fine-tuning-embedding-models story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: ftembData.ts. First list of each step: the arithmetic on one concrete example. Second list: the general view.
 */
import {
  BASE, BM, BM25, BM_COMMON, BM_RARE, BM_RATIO, CLEAN, COOL, COOLMIX, DUP, DUP_B, DB, DUP_FLOOR, EPOCHS, EPOCH_STEPS, EV, EV_HW, EV_N_FOR, FAQ, FAQ_NEW, HOT, HOTMIX, LK, LK_GROUP_LEAKED, LK_GROUP_PASSAGE, LK_GROUP_TEST, LK_LEAKED, LK_TEST,
  LOG, LOG_KEPT, LOG_STAGES, M_COLLOSS, M_COS, M_LOSS, M_MEAN, M_P, M_PUSH0, M_SYM, M_TAU, M_UNIFORM, M_Z, PAIRS, PAIRS_PER_EPOCH, BATCH_PAIRS, R_BAD, R_LAB, R_PAIRS, R_RES, R_SCALE, RI, RI_CATCHUP, RI_CATCHUP_SEC, RI_GB, RI_GB_DUAL,
  RI_GB_INT8, RI_GPU_H, RI_MIN, RI_MIN_PAR, RI_SEC, RI_VEC_BYTES, RR, RR_MS, SEEDS, SYN, SYN_ALL_RATE, SYN_DD_RATE, SYN_RAW, SYN_RT_RATE, SYN_TOTAL, WRONG_N, WRONG_RATE, f2, f3, f4, nt, pc, ci, sum, worstGen,
} from './ftembData';

const d3 = (x: number) => f3(x).replace(/^0\./, '.').replace(/^−0\./, '−.');
const d4 = (x: number) => f4(x).replace(/^0\./, '.').replace(/^−0\./, '−.');
const sg = (x: number) => (x >= 0 ? `+${d3(x)}` : `−${d3(-x)}`);
const c2 = (x: number) => f2(x, 2).replace(/^0\./, '.');
const passOf = (i: number) => Math.floor(i / LK.per);

/* ================= 1. pairs from your own data ================= */
export const f1h = [
  `search log (assumed): ${ci(LOG.searches)} searches in a month`,
  `drop searches with no click: ${ci(LOG_STAGES[0])} − ${LOG.noClick} = ${ci(LOG_STAGES[1])}`,
  `drop repeats (same query, same page): − ${LOG.repeats} = ${LOG_STAGES[2]}`,
  `drop bounces (back in under 5 s): − ${LOG.bounces} = ${LOG_KEPT} pairs`,
  `FAQ page: ${FAQ.entries} question and answer pairs, ${FAQ.already} already seen`,
  `new FAQ pairs: ${FAQ.entries} − ${FAQ.already} = ${FAQ_NEW}`,
  `training pairs: ${LOG_KEPT} + ${FAQ_NEW} = ${PAIRS}`,
  `if ${pc(WRONG_RATE)} of clicks are wrong: about ${WRONG_N} bad pairs (assumed)`,
];
export const f1g = [
  'a pair is (query, the passage that answered it)',
  'sources: click logs, resolved tickets, FAQ pages, doc headings',
  'each filter trades quantity for cleaner labels',
  'a click is a vote, not proof the page was right',
  'keep the query exactly as the user typed it',
  'record where each pair came from, you will need it in step 7',
  `${PAIRS} pairs is small: the loss of step 3 runs on this`,
];

/* ================= 2. synthetic queries ================= */
export const f2h = [
  `${SYN.passages} passages that no user has searched for (assumed)`,
  `ask a model for ${SYN.perPassage} queries each: ${SYN.passages} × ${SYN.perPassage} = ${ci(SYN_RAW)}`,
  'check: the passage must rank in the base model\'s top 5',
  `kept ${SYN.roundTrip} of ${ci(SYN_RAW)} = ${pc(SYN_RT_RATE)}  (counts assumed)`,
  `drop near-duplicate queries: ${SYN.dedup} of ${SYN.roundTrip} = ${pc(SYN_DD_RATE, 1)}`,
  `overall: ${SYN.dedup} of ${ci(SYN_RAW)} = ${pc(SYN_ALL_RATE, 1)}`,
  `real + synthetic: ${PAIRS} + ${SYN.dedup} = ${ci(SYN_TOTAL)}`,
  'the rates are computed from the typed counts, not measured',
];
export const f2g = [
  'a generated query is phrased from the passage it came from',
  'real queries are shorter, messier, and miss the passage words',
  'so synthetic pairs add coverage; they do not replace real ones',
  'the top-5 check drops queries the base model cannot find',
  'that also drops the hard ones the model most needs',
  'track which pairs are synthetic; split the eval set by source',
];

/* ================= 3. multiple-negatives ranking loss ================= */
const [R1, R2, R3] = M_COS;
export const f3h = [
  `3 pairs; column j is query j's own passage (cosines made up)`,
  `row 1: ${R1.map(c2).join(', ')}; ÷ τ ${M_TAU}: logits ${M_Z[0].map((z) => nt(z, 1)).join(', ')}`,
  `softmax of row 1: p = ${M_P[0].map((p, i) => (i < 2 ? d3(p) : '.000005')).join(', ')}`,
  `loss 1 = −ln ${d3(M_P[0][0])} = ${d4(M_LOSS[0])} (the .62 passage costs most)`,
  `row 2: p(own) = ${d4(M_P[1][1])}, loss ${d4(M_LOSS[1])}`,
  `row 3: p(own) = ${d4(M_P[2][2])}, loss ${d4(M_LOSS[2])}`,
  `batch loss = (${d4(M_LOSS[0])} + ${d4(M_LOSS[1])} + ${d4(M_LOSS[2])}) ÷ 3 = ${d4(M_MEAN)}`,
  `push, row 1: ${sg(M_PUSH0[0])} own, ${sg(M_PUSH0[1])} on the .62 passage`,
];
void R2; void R3;
export const f3g = [
  'every other pair in the batch is a negative: nothing to label',
  'loss = mean over rows of −ln p(own passage)',
  `if everything tied: ln 3 = ${d4(M_UNIFORM)}; here ${d4(M_MEAN)}`,
  `read the columns too (symmetric): ${M_COLLOSS.map(d4).join(', ')}`,
  `mean of the two directions: ${d4(M_SYM)}`,
  'an extra hard-negative column joins the same softmax',
  'the math of InfoNCE and τ is in the training lesson',
];

/* ================= 4. duplicates in a batch ================= */
export const f4h = [
  'batch of 4: queries 1 and 2 are about the same passage',
  'row 1 cosines: .70 own, .70 the same text, .15, .05',
  'logits ÷ .05: 14, 14, 3, 1; the two copies tie',
  `p(own) = e^14 ÷ (2e^14 + e^3 + e^1) ≈ ${d4(DUP.p[0])}`,
  `loss = ${d4(DUP.loss)}, just above the floor ln 2 = ${d4(DUP_FLOOR)}`,
  `distinct batch: .70, .30, .15, .05 gives p = ${d4(CLEAN.p[0])}, loss ${d4(CLEAN.loss)}`,
  'the loss pushes a copy of the right answer away',
  'no amount of training can bring that row below ln 2',
];
export const f4g = [
  `${DB.pairs} pairs, ${DB.passages} passages, ${DB.per} pairs each (assumed)`,
  'chance a random batch has no two pairs from one passage:',
  ...DUP_B.map((r) => `batch ${r.b}: ${pc(r.p, 1)}`),
  'each pick must avoid the passages already in the batch',
  'fix: a batch sampler that never repeats a passage',
];

/* ================= 5. regression and ordering losses ================= */
const RA = R_RES[0], RB = R_RES[1];
const [BI, BJ] = R_PAIRS[R_BAD];
export const f5h = [
  `4 pairs with a score label (assumed): ${R_LAB.map(c2).join(', ')}`,
  `model cosines: ${RA.c.map(c2).join(', ')}`,
  `regression: mean of (cos − label)²`,
  `${RA.diffs.map((x) => `(${x < 0 ? '−' : ''}${c2(Math.abs(x))})²`).join(' + ')} = ${d4(sum(RA.diffs.map((x) => x * x)))}; ÷ 4 = ${d4(RA.mse)}`,
  `ordering: pairs with label i > label j: ${R_PAIRS.length}`,
  `each adds e^(${R_SCALE} × (cos_j − cos_i)); only pair ${BJ + 1} beats pair ${BI + 1}`,
  `that one: e^(${R_SCALE} × (${c2(RA.c[BJ])} − ${c2(RA.c[BI])})) = e^1 = ${f4(RA.terms[R_BAD])}`,
  `the other five add ${d4(sum(RA.terms) - RA.terms[R_BAD])}; loss = ln(1 + ${f4(sum(RA.terms))}) = ${d4(RA.loss)}`,
];
export const f5g = [
  `a second model, cosines ${RB.c.map(c2).join(', ')}: right order`,
  `regression: ${d4(RB.mse)}, larger than ${d4(RA.mse)} for the wrong order`,
  `ordering loss: ${d4(RB.loss)}, close to zero (${d4(RA.loss)} before)`,
  'regression wants cosines equal to the labels',
  'ordering wants only the same order as the labels',
  `scale ${R_SCALE} here is typed; it plays the part of 1 ÷ τ`,
  'use these when your labels are grades, not just positives',
];

/* ================= 6. forgetting guards ================= */
const hot1 = HOT.gen[1].m, drop = (BASE.gen.m - HOT.gen[EPOCHS].m) / BASE.gen.m;
export const f6h = [
  'general model: trained on topics 0 to 5; topics 6 and 7 are new',
  `domain: 12 classes × 20 pairs = ${PAIRS_PER_EPOCH} pairs; a batch holds ${BATCH_PAIRS}`,
  `${PAIRS_PER_EPOCH} ÷ ${BATCH_PAIRS} = ${EPOCH_STEPS} steps an epoch; ${EPOCHS} epochs = ${EPOCH_STEPS * EPOCHS} steps`,
  `before: domain recall@1 ${d3(BASE.dom.m)}, general ${d3(BASE.gen.m)} (${SEEDS} worlds)`,
  `high lr .1, 1 epoch: domain ${d3(HOT.dom[1].m)}, general ${d3(hot1)}`,
  `small lr .01, 1 epoch: domain ${d3(COOL.dom[1].m)}, general ${d3(COOL.gen[1].m)}`,
  `one epoch at high lr cost ${d3(BASE.gen.m - hot1)} of general recall`,
  `mixing: every 2nd step is general pairs: ${EPOCH_STEPS / 2} domain steps an epoch`,
];
export const f6g = [
  `after ${EPOCHS} epochs, domain / general recall@1:`,
  `high lr: ${d3(HOT.dom[EPOCHS].m)} / ${d3(HOT.gen[EPOCHS].m)}`,
  `high lr + general pairs: ${d3(HOTMIX.dom[EPOCHS].m)} / ${d3(HOTMIX.gen[EPOCHS].m)}`,
  `small lr: ${d3(COOL.dom[EPOCHS].m)} / ${d3(COOL.gen[EPOCHS].m)}`,
  `small lr + general pairs: ${d3(COOLMIX.dom[EPOCHS].m)} / ${d3(COOLMIX.gen[EPOCHS].m)}`,
  `high lr alone lost ${pc(drop)} of its general recall and kept it lost`,
  `worst general recall with pairs mixed in: ${d3(worstGen(HOTMIX).v)} (epoch ${worstGen(HOTMIX).epoch})`,
  'each guard gave up some domain gain; track both curves per epoch',
];

/* ================= 7. evaluation set and leakage ================= */
const testPass = LK_TEST.map(passOf);
export const f7h = [
  `${LK.pairs} pairs from ${LK.passages} passages, ${LK.per} questions each (assumed)`,
  `seeded shuffle of 0 to ${LK.pairs - 1}; the first ${LK.testPairs} are test: ${LK_TEST.join(', ')}`,
  `their passages: ${testPass.join(', ')}`,
  `training still holds other questions of those passages`,
  `leaked test pairs: ${LK_LEAKED.length} of ${LK_TEST.length}`,
  'the model has read the answer passage; recall is inflated',
  `group split: pick one passage (${LK_GROUP_PASSAGE}); test = pairs ${LK_GROUP_TEST.join(', ')}`,
  `leaked: ${LK_GROUP_LEAKED.length} of ${LK_GROUP_TEST.length}`,
];
export const f7g = [
  `${EV.n} test queries at recall ${c2(EV.p)}: ± ${d3(EV_HW)} (95%)`,
  `to see a 2-point change you need about ${ci(EV_N_FOR(0.02))} queries`,
  'a gain inside the band is not a result',
  `memorisation, high lr: train ${d3(HOT.trainDom.m)}, held-out ${d3(HOT.testDom.m)}`,
  `memorisation, small lr: train ${d3(COOL.trainDom.m)}, held-out ${d3(COOL.testDom.m)}`,
  'report held-out numbers; split by passage, not by pair',
  'keep a general query set too, to catch forgetting',
];

/* ================= 8. re-indexing plan and cost ================= */
export const f8h = [
  `${ci(RI.docs)} passages; one GPU encodes ${RI.rate} a second (assumed)`,
  `${ci(RI.docs)} ÷ ${RI.rate} = ${ci(RI_SEC)} s = ${f2(RI_MIN, 1)} min = ${f2(RI_GPU_H, 2)} GPU-hours`,
  `${RI.gpus} GPUs at once: ${f2(RI_MIN, 1)} ÷ ${RI.gpus} = ${f2(RI_MIN_PAR, 1)} minutes`,
  `one vector: ${RI.dim} × ${RI.bytes} bytes = ${ci(RI_VEC_BYTES)} bytes`,
  `one index: ${ci(RI.docs)} × ${ci(RI_VEC_BYTES)} = ${f2(RI_GB, 2)} GB`,
  `old and new side by side: ${f2(RI_GB_DUAL, 2)} GB (int8 copy: ${f2(RI_GB_INT8, 2)} GB)`,
  `new passages while building: ${RI.ingestPerMin} a minute × ${f2(RI_MIN, 1)} = ${ci(RI_CATCHUP)}`,
  `catching up: ${ci(RI_CATCHUP)} ÷ ${RI.rate} = ${f2(RI_CATCHUP_SEC, 1)} s`,
];
export const f8g = [
  '1 build the new index beside the old; keep serving the old',
  '2 encode every passage with the new model',
  `3 replay ${RI.sampleQueries} sample queries on both, compare recall`,
  '4 flip the alias; queries now use the new encoder',
  '5 keep the old index and encoder a few days to roll back',
  'never: new query vectors against old passage vectors',
];

/* ================= 9. when not to fine-tune ================= */
const BT = BM;
export const f9h = [
  `${ci(BT.n)} passages (assumed): code "E4021" in ${BT.dfRare}, "error" in ${BT.dfCommon}`,
  'idf = ln(1 + (N − df + 0.5) ÷ (df + 0.5))',
  `E4021: ln(1 + ${nt(BT.n - BT.dfRare + 0.5, 1)} ÷ ${nt(BT.dfRare + 0.5, 1)}) = ${f3(BM_RARE)}`,
  `error: ln(1 + ${nt(BT.n - BT.dfCommon + 0.5, 1)} ÷ ${nt(BT.dfCommon + 0.5, 1)}) = ${f3(BM_COMMON)}`,
  `one match at average length scores its idf: ${f3(BM_RARE)} against ${f3(BM_COMMON)}`,
  `the passage with the code outranks the other: ×${f2(BM_RATIO, 2)}`,
  'an embedding may blur a rare code into its neighbours',
  `a reranker over ${RR.candidates} candidates: ${RR.candidates} × ${RR.msPerPair} ms = ${RR_MS} ms (assumed)`,
];
export const f9g = [
  `toy world, ${SEEDS} worlds, recall@1 on the new-domain queries:`,
  `BM25 ${d3(BM25.dom.m)}; general model ${d3(BASE.dom.m)}; tuned ${d3(HOT.dom[EPOCHS].m)}`,
  `on general queries: BM25 ${d3(BM25.gen.m)}; general model ${d3(BASE.gen.m)}`,
  'here BM25 beat the un-adapted model but not the tuned one',
  'run BM25 first: it needs no training and sets the number to beat',
  'right passage in the top 50 but badly ordered: try a reranker',
  'missing from the top 50: that is the case for fine-tuning',
];
