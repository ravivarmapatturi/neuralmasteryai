/**
 * The card rows of the classical-model training story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: tcmlStoryData.ts. Scene order in every step: the arithmetic on one concrete example, then the picture, then the general view.
 */
import {
  ART, BL, BYTES_NODE, CFG, CV_MAX, CV_MIN, ES, ES_TRACE, FIN, GAP_ALL, GAP_WIN, HELD, IMB, L_NEG, L_POS, LL20, LR_PARAMS, N20, NFIT, NNEG20, NPOS20, P20, Q_TOP, RF, RFOLDS, RF_MEAN, RF_SD, RP, SC, SCALER, SE, SF, SFOLDS,
  SF_MEAN, SF_SD, SP1, SPLIT, TREES_GROWN, W20, WIN, X20, c, esAt, fyTrace, hit, nz, pc, rowName,
} from './tcmlStoryData';

const f2 = (v: number) => nz(v, 2), f3 = (v: number) => nz(v, 3), f4 = (v: number) => v.toFixed(4).replace('-', '−');
const n1 = (i: number) => i + 1;
const list = (a: number[]) => a.map(n1).join(', ');
const plus = (v: number, d = 3) => (v >= 0 ? '+' : '−') + nz(Math.abs(v), d);

/* ================= 1. split strategy ================= */
const S = SP1;
export const r1h = [
  '12 rows: 4 customers (A to D) × 3 months; hold out about a third',
  `random (seed 1): 8 train, 4 test = ${S.random.te.map(rowName).join(' ')}`,
  `a customer seen in training: ${S.random.seen} of ${S.random.te.length} test rows`,
  `rule "knows only the customer": ${S.random.hit} of ${S.random.te.length} right = ${pc(S.random.acc, 0)}`,
  `group: hold out customer ${HELD}: ${S.group.seen} of ${S.group.te.length} seen, ${S.group.hit} of ${S.group.te.length} right = ${pc(S.group.acc, 0)}`,
  `time: train Jan + Feb, test Mar: ${S.time.seen} of ${S.time.te.length} seen, ${pc(S.time.acc, 0)}`,
  'only the group split asks about a customer the model has never met',
];
export const r1p = [
  `same boosted model, 75% / 25% of ${c(CFG.nTrain + CFG.nVal)} development rows`,
  `random rows: validation AUC ${f3(SPLIT.random.val)} (mean of ${SPLIT.random.n} seeds)`,
  `by customer: ${f3(SPLIT.group.val)} (mean of ${SPLIT.group.n} seeds)`,
  `by time, months 8-10 held out: ${f3(SPLIT.time.val)}`,
  `random − group = ${plus(SPLIT.random.val - SPLIT.group.val)}: the model memorised customers`,
  `new customers, months 8-10: ${f3(SPLIT.random.test)} / ${f3(SPLIT.group.test)} / ${f3(SPLIT.time.test)}`,
];
export const r1g = [
  'ask how the model will be used, then copy that in the split',
  'new customers every day: split by customer (group)',
  'same customers, later dates: split by time',
  'independent rows, no repeats, no drift: random is fine',
  'a customer fingerprint column makes random look better than it is',
  'lock the test split first; every later choice happens inside dev',
];

/* ================= 2. preprocessing on the training rows only ================= */
export const r2h = [
  `${N20} amounts in time order; fit on the first 16, hold out the last 4`,
  `sum of the first 16 = ${SC.sumTr}; mean = ${SC.sumTr} / 16 = ${f2(SC.m1)}`,
  `Σ(x − mean)² = ${f2(SC.ssTr)}; σ = √(${f2(SC.ssTr)} / 16) = ${f2(SC.s1)}`,
  `held-out 90: z = (90 − ${f2(SC.m1)}) / ${f2(SC.s1)} = ${f2(SC.z1[2])}`,
  `fit on all ${N20}: mean ${f2(SC.m2)}, σ ${f2(SC.s2)}`,
  `the same 90: z = (90 − ${f2(SC.m2)}) / ${f2(SC.s2)} = ${f2(SC.z2[2])}`,
  `leaked: z fell from ${f2(SC.z1[2])} to ${f2(SC.z2[2])}; the shift hid itself`,
];
export const r2p = [
  'blue: the 16 training amounts; orange: the 4 held-out amounts',
  `mean ${f2(SC.m1)}, band ± ${f2(SC.s1)} (training rows only)`,
  `mean ${f2(SC.m2)}, band ± ${f2(SC.s2)} (all rows): pulled toward the orange`,
  `z of held-out rows, training fit: ${SC.z1.map(f2).join('  ')}`,
  `z of held-out rows, all-rows fit: ${SC.z2.map(f2).join('  ')}`,
];
export const r2g = [
  `real table, months 1-7 vs all ${c(SCALER.nAll)} dev rows, column "amt"`,
  `mean ${f2(SCALER.amtTrain.mean)} vs ${f2(SCALER.amtAll.mean)}; σ ${f2(SCALER.amtTrain.sd)} vs ${f2(SCALER.amtAll.sd)}`,
  `mean z of the ${c(SCALER.nVal)} months 8-10 rows: ${f3(SCALER.meanZValTrain)} vs ${f3(SCALER.meanZValAll)}`,
  `logistic AUC: ${f4(SCALER.aucTrainOnly)} (train-only fit) vs ${f4(SCALER.aucAllFit)} (all rows)`,
  `the leak flattered the score by ${f4(SCALER.aucAllFit - SCALER.aucTrainOnly)}: small, one-sided`,
  'it grows with drift, and with imputers and selectors that use labels',
];

/* ================= 3. k-fold by hand ================= */
const F1 = RF[0];
export const r3h = [
  `${N20} rows, shuffle (seed 1), cut into 4 folds of 5`,
  `fold 1 = rows ${list(RFOLDS[0])}; the other ${F1.trainN} rows train`,
  `training positives (${F1.posTrain}) average ${f2(F1.mP)}, negatives ${f2(F1.mN)}`,
  `threshold = (${f2(F1.mP)} + ${f2(F1.mN)}) / 2 = ${f2(F1.thr)}`,
  `fold 1 amounts ${RFOLDS[0].map((i) => X20[i]).join(' ')}: above ${f2(F1.thr)} = positive`,
  `correct ${F1.hit} of 5 = ${pc(F1.acc, 0)}`,
  `folds 2 to 4: ${RF.slice(1).map((f) => pc(f.acc, 0)).join(', ')}; mean ${pc(RF_MEAN, 0)}`,
];
export const r3p = [
  'each row sits in the validation fold exactly once',
  `positives per fold: ${RF.map((f) => f.nPos).join(', ')}`,
  `fold ${RF.findIndex((f) => f.nPos === 0) + 1} has no positive: its score says nothing about positives`,
  `fold accuracy ${RF.map((f) => pc(f.acc, 0)).join(', ')}`,
  `mean ${pc(RF_MEAN, 0)}, spread σ = ${nz(RF_SD * 100, 1)} points`,
];
export const r3g = [
  'k folds cost k fits; each fit trains on (k − 1) / k of the rows',
  'k = 3: 3 fits, 67%;   k = 4: 4 fits, 75%',
  'k = 5: 5 fits, 80%;   k = 10: 10 fits, 90%',
  `spread over only 4 folds is rough: σ ${nz(RF_SD * 100, 1)} points, mean ${pc(RF_MEAN, 0)}`,
  'report mean and spread, never the best fold',
  'no fold model ships: the shipped model is refit on all the rows',
];

/* ================= 4. stratified folds ================= */
const G1 = SF[0];
export const r4h = [
  `${NPOS20} positives, 4 folds: deal exactly one positive into each`,
  `shuffle the positives (seed 1): rows ${SFOLDS.map((f) => n1(f[0])).join(', ')} go to folds 1-4`,
  `shuffle the ${NNEG20} negatives, deal 4 to each fold`,
  `fold 1 = rows ${list(SFOLDS[0])}`,
  `fold 1: threshold ${f2(G1.thr)}, correct ${G1.hit} of 5, positives caught ${G1.posHit} of 1`,
  `fold accuracy ${SF.map((f) => pc(f.acc, 0)).join(', ')}; mean ${pc(SF_MEAN, 0)}`,
  `positives per fold: random ${RF.map((f) => f.nPos).join(' ')}, stratified ${SF.map((f) => f.nPos).join(' ')}`,
];
export const r4p = [
  'every fold now scores 4 negatives and 1 positive',
  `random positives caught: ${RF.map((f) => `${f.posHit}/${f.nPos}`).join('  ')}`,
  `stratified caught: ${SF.map((f) => `${f.posHit}/${f.nPos}`).join('  ')}`,
  `random mean ${pc(RF_MEAN, 0)} (σ ${nz(RF_SD * 100, 1)}), stratified ${pc(SF_MEAN, 0)} (σ ${nz(SF_SD * 100, 1)})`,
  'random fold 2 holds no positive; stratified folds each hold one',
];
export const r4g = [
  'stratified: keep the class rate the same in every fold',
  'grouped: all rows of one customer in the same fold',
  'time series: train on earlier rows, validate on later ones',
  'scikit-learn: StratifiedKFold, GroupKFold, TimeSeriesSplit',
  'if two apply, combine them; the data structure decides',
];

/* ================= 5. baselines ================= */
export const r5h = [
  `always predict the training rate p = ${NPOS20} / ${N20} = ${f2(P20)}`,
  `"never positive" accuracy: ${NNEG20} / ${N20} = ${pc(NNEG20 / N20, 0)}, positives found: 0`,
  `log loss = −(${f2(P20)} ln ${f2(P20)} + ${f2(1 - P20)} ln ${f2(1 - P20)})`,
  `= ${f2(P20)} × ${f3(L_POS)} + ${f2(1 - P20)} × ${f3(L_NEG)} = ${f4(LL20)}`,
  'AUC of a constant: every score ties, so 0.5',
  `a model has to beat ${f4(LL20)} and 0.5 before anything else counts`,
];
export const r5p = [
  `validation: ${c(BL.nVal)} rows (${BL.posVal} positives), 120 customers`,
  `constant (train rate ${pc(BL.priorTrain, 1)}): log loss ${f4(BL.constant.ll)}, AUC 0.5`,
  `logistic regression: ${f4(BL.lr.ll)}, AUC ${f3(BL.lr.auc)} ± ${f3(BL.lr.se)}`,
  `boosted trees, defaults: ${f4(BL.gbm.ll)}, AUC ${f3(BL.gbm.auc)} ± ${f3(BL.gbm.se)}`,
  'the first boosted model does not beat the simple one',
];
export const r5g = [
  '± is the spread of AUC over 200 bootstrap resamples of the rows',
  `${f3(BL.lr.auc - BL.gbm.auc)} apart is about ${nz((BL.lr.auc - BL.gbm.auc) / BL.gbm.se, 1)} of those spreads: not a verdict`,
  'build the cheap baseline first; it sets the bar and finds bugs',
  'if boosting cannot beat it, look at the data before the knobs',
  `${c(BL.nVal)} rows with ${BL.posVal} positives are a noisy yardstick`,
];

/* ================= 6. early stopping ================= */
const E0 = ES_TRACE[0], E1 = ES_TRACE[1], E2 = ES_TRACE[2], E3 = ES_TRACE[3], EL = ES_TRACE[ES_TRACE.length - 1];
export const r6h = [
  `ceiling ${ES.max} rounds, learning rate 0.1, patience ${ES.patience}`,
  `round ${E0.k}: validation loss ${f4(E0.va)}, the best so far`,
  `round ${E1.k}: ${f4(E1.va)}, not lower; rounds since best = ${E1.since}`,
  `round ${E2.k}: ${f4(E2.va)}; since best = ${E2.since}`,
  `round ${E3.k}: ${f4(E3.va)}; since best = ${E3.since}`,
  `round ${EL.k}: ${f4(EL.va)}; since best = ${EL.since} = patience: stop`,
  `keep the first ${ES.best} trees, drop the last ${ES.patience}`,
];
export const r6p = [
  'train loss keeps falling; validation loss turns',
  `best at round ${ES.best} (${f4(ES.bestVal)}), stop at round ${ES.stopped}`,
  `run on to ${ES.max} anyway: train ${f4(ES.finalTrain)}, validation ${f4(ES.finalVal)}`,
  `${ES.max} rounds cost ${nz(ES.max / ES.best, 1)} × the trees of ${ES.best}`,
];
export const r6g = [
  `at round ${ES.best}: train ${f4(esAt(ES.best).tr)}, validation ${f4(esAt(ES.best).va)}`,
  `at round ${ES.stopped}: train ${f4(esAt(ES.stopped).tr)}, validation ${f4(esAt(ES.stopped).va)}`,
  `at round ${ES.max}: train ${f4(esAt(ES.max).tr)}, validation ${f4(esAt(ES.max).va)}`,
  'the stopping set must be separate customers from the fold being scored',
  'a high ceiling plus patience replaces tuning the round count',
];

/* ================= 7. class imbalance ================= */
type Mx = { auc: number; ll: number; prec: number; rec: number; f1: number; meanP: number; th: number };
const M = IMB.methods as unknown as Record<string, Mx>;
export const r7h = [
  `${N20} rows, ${NPOS20} positive: weight w = ${NNEG20} / ${NPOS20} = ${f2(W20)} on each positive`,
  `a positive scored p = 0.2: loss −ln 0.2 = ${f3(L_POS)}`,
  `weighted: ${f2(W20)} × ${f3(L_POS)} = ${f3(W20 * L_POS)}`,
  `a negative scored p = 0.2: loss −ln 0.8 = ${f3(L_NEG)}`,
  `weight totals: ${NPOS20} × ${f2(W20)} = ${NPOS20 * W20} positive, ${NNEG20} × 1 = ${NNEG20} negative`,
  `an all-negative rule scores ${pc(NNEG20 / N20, 0)} accuracy and finds 0 positives`,
];
export const r7p = [
  `fit rows: ${c(IMB.nPos)} positive, ${c(IMB.nNeg)} negative; weight ${f2(IMB.wPos)}`,
  `plain, cut 0.5: precision ${f2(M.plain.prec)}, recall ${f2(M.plain.rec)}, F1 ${f2(M.plain.f1)}`,
  `class weight: recall ${f2(M.weight.rec)}, F1 ${f2(M.weight.f1)}`,
  `undersample to ${c(IMB.nUnder)} rows: recall ${f2(M.under.rec)}, F1 ${f2(M.under.f1)}`,
  `plain, cut at the train rate ${f3(M.threshold.th)}: recall ${f2(M.threshold.rec)}, F1 ${f2(M.threshold.f1)}`,
];
export const r7g = [
  `true rate on validation: ${pc(BL.priorVal, 1)}`,
  `plain model: mean predicted p ${f3(M.plain.meanP)}, log loss ${f3(M.plain.ll)}`,
  `class weight: mean p ${f3(M.weight.meanP)}, log loss ${f3(M.weight.ll)}`,
  `undersampling: mean p ${f3(M.under.meanP)}, log loss ${f3(M.under.ll)}`,
  'reweighting buys recall by breaking the probabilities',
  'if you need probabilities, keep them and move the cut instead',
];

/* ================= 8. the search ================= */
const BS = SE.bestSoFar;
export const r8h = [
  `${SE.nCfg} random configurations × ${SE.folds} customer folds = ${SE.nCfg * SE.folds} fits`,
  `plus 1 fit on all training customers each: ${SE.nCfg} × ${SE.folds + 1} = ${NFIT} fits`,
  `each fit grows at most best round + ${ES.patience} trees: about ${c(TREES_GROWN)} in all`,
  `a grid of ${SE.nCfg} = 4 × 6 tries only 4 learning rates`,
  `hit the best ${pc(Q_TOP, 0)} of learning rates, grid: 1 − 0.9⁴ = ${f3(hit(Q_TOP, 4))}`,
  `random: 1 − 0.9^${SE.nCfg} = ${f3(hit(Q_TOP, SE.nCfg))}`,
];
export const r8p = [
  `trial 1: CV AUC ${f3(SE.runs[0].cv)}; best so far ${f3(BS[0])}`,
  `after trial ${SE.winner + 1}: best ${f3(BS[SE.winner])} (the winner), flat afterwards`,
  `all ${SE.nCfg} configurations: ${f3(CV_MIN)} to ${f3(CV_MAX)}, a spread of ${f3(CV_MAX - CV_MIN)}`,
  `winner's folds: ${WIN.folds.map(f3).join(' ')}; SE ${f3(WIN.cvSe)}`,
  `${SE.withinOneSe.length} of ${SE.nCfg} configurations sit within one SE of it`,
];
export const r8g = [
  `winner: learning rate ${f3(WIN.cfg.lr)}, depth ${WIN.cfg.depth}, L2 ${f3(WIN.cfg.lambda)}, leaf ≥ ${WIN.cfg.minLeaf}`,
  `its CV AUC ${f3(WIN.cv)}; on 120 fresh customers ${f3(WIN.fresh)}; gap ${f3(GAP_WIN)}`,
  `the average configuration: CV ${f3(SE.meanCv)}, fresh ${f3(SE.meanFresh)}; gap ${f3(GAP_ALL)}`,
  `picking the max added only ${f3(GAP_WIN - GAP_ALL)}; the rest is different customers`,
  'ties within one SE: prefer the simpler, faster configuration',
];

/* ================= 9. refit on train + validation ================= */
export const r9h = [
  `winner's early-stopped round count: ${FIN.trainOnly.rounds[0]} on ${c(FIN.nTrain)} rows`,
  `final fit sees ${c(FIN.nDev)} rows: ${c(FIN.nDev)} / ${c(FIN.nTrain)} = ${f3(FIN.scale)} × more`,
  `rounds = ${FIN.trainOnly.rounds[0]} × ${f3(FIN.scale)} = ${FIN.refitScaled.rounds[0]}`,
  `refit on train + validation, fixed ${FIN.refitScaled.rounds[0]} rounds, no stopping set`,
  `score the ${c(FIN.nTest)} test rows (${FIN.posTest} positives) once`,
];
export const r9p = [
  `test AUC, mean of ${FIN.seeds} seeds, bars start at 0.77`,
  `train-only model: ${f4(FIN.trainOnly.auc)}`,
  `refit, same rounds: ${f4(FIN.refitSame.auc)}`,
  `refit, rounds × ${f3(FIN.scale)}: ${f4(FIN.refitScaled.auc)}`,
  `logistic baseline, refit on dev: ${f4(FIN.lrTest.auc)}`,
];
export const r9g = [
  `seed spread of test AUC: σ ${f4(FIN.trainOnly.aucSd)} / ${f4(FIN.refitSame.aucSd)} / ${f4(FIN.refitScaled.aucSd)}`,
  `refit gain ${plus(FIN.refitSame.auc - FIN.trainOnly.auc, 4)}; the rounds rule adds ${plus(FIN.refitScaled.auc - FIN.refitSame.auc, 4)}`,
  `log loss ${f4(FIN.trainOnly.ll)} → ${f4(FIN.refitSame.ll)} → ${f4(FIN.refitScaled.ll)}; constant ${f4(FIN.constTest)}`,
  `validation said logistic ${f3(BL.lr.auc)} > tuned boosting ${f3(WIN.fresh)}`,
  `test says boosting ${f4(FIN.refitScaled.auc)} > logistic ${f4(FIN.lrTest.auc)}`,
  'the rounds rule is a heuristic; after this you do not tune again',
];

/* ================= 10. reproducibility ================= */
const T1 = fyTrace(8, 1), T2 = fyTrace(8, 2);
const posOf = (o: number[], v: number) => Math.floor(o.indexOf(v) / 2) + 1;
export const r10h = [
  '8 rows numbered 0 to 7; Fisher–Yates walks i from 7 down to 1',
  `seed 1, i = 7: u = ${f3(T1.steps[0].u)}, j = ⌊${f3(T1.steps[0].u)} × 8⌋ = ${T1.steps[0].j}, swap`,
  `seed 1, i = 6: u = ${f3(T1.steps[1].u)}, j = ⌊${f3(T1.steps[1].u)} × 7⌋ = ${T1.steps[1].j}, swap`,
  `after all 7 swaps, seed 1: ${T1.out.join(' ')}; 4 folds of 2`,
  `seed 2: ${T2.out.join(' ')}`,
  `row 0 lands in fold ${posOf(T1.out, 0)} under seed 1, fold ${posOf(T2.out, 0)} under seed 2`,
  'same seed, same order: the shuffle is a recipe, not luck',
];
export const r10p = [
  `same configuration and data, ${RP.seeds.length} seeds for the row and column sampling`,
  `validation AUC from ${f4(RP.seedMin)} to ${f4(RP.seedMax)}; σ ${f4(RP.seedSd)}`,
  `best round moved from ${Math.min(...RP.bestRounds)} to ${Math.max(...RP.bestRounds)}`,
  `seed 1234 twice: AUC ${RP.same.a} and ${RP.same.b}, identical outputs`,
];
export const r10g = [
  `top two configs differ by ${f4(RP.gapTop)} CV AUC; seed noise σ ${f4(RP.seedSd)}`,
  'differences below the seed spread are not a ranking',
  'write down: data snapshot, split seed, model seed, search seed',
  'pin library versions; a new release can change the trees',
  'a different thread order can change float sums in the last digits',
];

/* ================= 11. artefact ================= */
const KIB = ART.nodes * BYTES_NODE / 1024;
export const r11h = [
  `one node = feature id, threshold, left id, right id = 4 × 4 B = ${BYTES_NODE} B`,
  `depth ${ART.depth}: at most ${2 ** ART.depth - 1} splits + ${2 ** ART.depth} leaves = ${2 ** (ART.depth + 1) - 1} nodes`,
  `final model: ${ART.trees} trees, ${c(ART.nodes)} nodes (${c(ART.internal)} splits, ${c(ART.leaves)} leaves)`,
  `${c(ART.nodes)} × ${BYTES_NODE} B = ${c(ART.nodes * BYTES_NODE)} B = ${nz(KIB, 1)} KiB`,
  `average ${nz(ART.nodes / ART.trees, 1)} nodes per tree: the leaf ≥ 40 rule prunes`,
  `one prediction: ${ART.trees} trees × ${ART.depth} comparisons = ${ART.trees * ART.depth}`,
];
export const r11p = [
  `logistic: ${LR_PARAMS} numbers × 8 B = ${LR_PARAMS * 8} B`,
  `boosted, early-stopped refit: ${c(ART.nodes * BYTES_NODE)} B`,
  `boosted, run to the ${ART.ceilTrees}-round ceiling: ${c(ART.ceilNodes * BYTES_NODE)} B`,
  `size per round is fixed; the round count sets the size`,
];
export const r11g = [
  `${ART.trees} rounds: ${c(ART.nodes)} nodes, ${nz(KIB, 1)} KiB`,
  `${ART.ceilTrees} rounds: ${c(ART.ceilNodes)} nodes, ${nz(ART.ceilNodes * BYTES_NODE / 1024, 1)} KiB`,
  `scaler: ${2 * CFG.nFeat} numbers × 8 B = ${2 * CFG.nFeat * 8} B must ship with the model`,
  'save the whole pipeline, not just the trees',
  'size ≈ rounds × leaves; latency ≈ rounds × depth',
];

/* ================= 12. the sheet ================= */
export const r12 = [
  `1 split: random ${f3(SPLIT.random.val)}, by customer ${f3(SPLIT.group.val)}`,
  `2 scaler: train-only fit; all-rows fit flattered AUC by ${f4(SCALER.aucAllFit - SCALER.aucTrainOnly)}`,
  `3 folds: ${pc(RF_MEAN, 0)} ± ${nz(RF_SD * 100, 1)} points, one fold with no positive`,
  `4 stratified: one positive per fold, ${pc(SF_MEAN, 0)} ± ${nz(SF_SD * 100, 1)} points`,
  `5 baseline: constant ${f3(BL.constant.ll)}, logistic AUC ${f3(BL.lr.auc)}`,
  `6 early stop: ${ES.best} of ${ES.max} rounds, validation loss ${f3(ES.bestVal)}`,
  `7 imbalance: weight recall ${f2(M.weight.rec)}, cut at train rate ${f2(M.threshold.rec)}`,
  `8 search: ${NFIT} fits, CV ${f3(WIN.cv)} vs fresh ${f3(WIN.fresh)}`,
  `9 refit: ${FIN.refitScaled.rounds[0]} rounds, test AUC ${f4(FIN.refitScaled.auc)}`,
  `10 seeds: σ ${f4(RP.seedSd)} over ${RP.seeds.length} seeds`,
  `11 artefact: ${ART.trees} trees, ${nz(KIB, 1)} KiB`,
];
