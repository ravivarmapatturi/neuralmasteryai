import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ScalerMovie, SplitMovie, FoldsMovie, StratifyMovie } from '../three/learn/TcmlMoviesA';
import { BaselineMovie, EarlyStopMovie, ImbalanceMovie, SearchMovie } from '../three/learn/TcmlMoviesB';
import { ArtefactMovie, RefitMovie, SeedsMovie, SheetMovie } from '../three/learn/TcmlMoviesC';
import {
  ART, BL, BYTES_NODE, CFG, ES, FIN, GAP_ALL, GAP_WIN, HELD, IMB, LL20, LR_PARAMS, N20, NFIT, NPOS20, RF, RFOLDS, RF_MEAN, RF_SD, RP, SC, SCALER, SE, SF, SFOLDS, SF_MEAN, SF_SD, SP1, SPLIT, TREES_GROWN, W20, WIN, X20, c, fyTrace, hit, nz, pc,
} from '../three/learn/tcmlStoryData';

const FLOW = ['Split', 'Scaler', 'Folds', 'Stratify', 'Baseline', 'Early stop', 'Imbalance', 'Search', 'Refit', 'Seeds', 'Artefact', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Classical model training flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>;
const f2 = (v: number) => nz(v, 2), f3 = (v: number) => nz(v, 3), f4 = (v: number) => v.toFixed(4);
const M = IMB.methods as unknown as Record<string, { rec: number; prec: number; f1: number; ll: number; meanP: number; th: number }>;
const LR_P = LR_PARAMS;
const FY1 = fyTrace(8, 1), FY2 = fyTrace(8, 2);
const fyU = (i: number) => FY1.steps[i].u, fyJ = (i: number) => FY1.steps[i].j;
const seedOrder = (n: number) => (n === 1 ? FY1 : FY2).out.join(' ');
const rowsOf = (a: number[]) => a.map((i) => i + 1).join(', ');
const CV_RANGE = Math.max(...SE.runs.map((r) => r.cv)) - Math.min(...SE.runs.map((r) => r.cv));
const KIB = (ART.nodes * BYTES_NODE) / 1024;

const STEPS: LessonStep[] = [
  {
    title: 'Split first, and split the way the model will be used',
    body: (
      <>
        <p className="lsn-definition"><b>Training a classical model</b> is a loop, not a single call to <code>fit</code>: split, preprocess, validate, baseline, boost, tune, refit, save. Every later step is only as honest as the split it stands on. The pages on <L to="/lessons/lc-ml-workflow-fundamentals">workflow</L> and <L to="/lessons/lc-model-evaluation-metrics">metrics</L> say what the splits are; here we run the whole loop on one made-up table.</p>
        <p>{`Start with twelve rows: four customers, A to D, each with three months of an amount and a default flag. Say (assumed) A and C never default, B always does, and D defaults in January and February. Hold out a third. A random shuffle (seed 1) sends ${SP1.random.te.map((r) => `${r.c}-${['Jan', 'Feb', 'Mar'][r.m]}`).join(', ')} to the test side, and every one of those customers also sits in the training side. A rule that knows only the customer gets ${SP1.random.hit} of ${SP1.random.te.length} right, ${pc(SP1.random.acc, 0)}, without looking at a single amount. Hold out customer ${HELD} instead and none of its rows has been seen: the same rule falls to ${SP1.group.hit} of ${SP1.group.te.length}. A split by time (train January and February, test March) also sees all four customers, so it measures a different question again.`}</p>
        <p>{`At scale the same thing shows. The made-up world has ${CFG.nCust} customers over ${CFG.nMonths} months, a hidden customer effect, and one column that is constant per customer, a fingerprint. The same boosted model, trained on 75% of the development rows three ways, scores a validation AUC of ${f3(SPLIT.random.val)} with random rows, ${f3(SPLIT.group.val)} split by customer and ${f3(SPLIT.time.val)} split by time (mean of ${SPLIT.random.n} seeds for the first two). Random reads ${f3(SPLIT.random.val - SPLIT.group.val)} higher because the model memorised customers. Be careful with the last row of the scene: all three models score ${f3(SPLIT.group.test)} to ${f3(SPLIT.random.test)} on genuinely new customers, so the damage here is a misleading validation number, not a worse model. The rule: copy the deployment. New customers every day means a customer split; the same customers later means a time split.`}</p>
      </>
    ),
    stage: at(0, <SplitMovie />),
    takeaway: `Random rows read ${f3(SPLIT.random.val)}, by customer ${f3(SPLIT.group.val)}: the gap is memorised customers.`,
  },
  {
    title: 'Fit the scaler on the training rows only',
    body: (
      <>
        <Tex block>{String.raw`z=\frac{x-\mu}{\sigma}`}</Tex>
        <p>{`A scaler has parameters, a mean and a spread, and those are learned from rows. Take twenty amounts in time order, 28, 32, 30 and so on up to 85, and hold out the last four (72, 81, 90, 85). The first sixteen add up to ${SC.sumTr}, so the mean is ${SC.sumTr} / 16 = ${f2(SC.m1)}. The squared distances add up to ${f2(SC.ssTr)}, so σ = √(${f2(SC.ssTr)} / 16) = ${f2(SC.s1)} (the population spread, which is what scikit-learn's scaler uses). The held-out 90 becomes z = (90 − ${f2(SC.m1)}) / ${f2(SC.s1)} = ${f2(SC.z1[2])}: a long way out, which is true.`}</p>
        <p>{`Now fit on all twenty rows. The mean becomes ${f2(SC.m2)} and σ ${f2(SC.s2)}, and the same 90 gets z = ${f2(SC.z2[2])}. The four held-out rows dragged the yardstick toward themselves, so their own shift looks smaller. The picture shows the mean line and band moving; the table shows all four z-scores shrinking.`}</p>
        <p>{`On the real table the effect is real but modest. The amount column has mean ${f2(SCALER.amtTrain.mean)} and σ ${f2(SCALER.amtTrain.sd)} in months 1 to 7, and ${f2(SCALER.amtAll.mean)} and ${f2(SCALER.amtAll.sd)} over all development rows. A logistic regression validated on months 8 to 10 scores AUC ${f4(SCALER.aucTrainOnly)} with the train-only scaler and ${f4(SCALER.aucAllFit)} with the all-rows one, flattered by ${f4(SCALER.aucAllFit - SCALER.aucTrainOnly)}. That is the honest size of this particular leak here. It grows with drift, and it is much larger for steps that look at labels, such as imputing by class or picking the best columns; the `}<L to="/lessons/lc-data-preprocessing">preprocessing lesson</L>{' covers those. The fix is mechanical: put every fitted step in a pipeline that is fitted fresh inside each training fold.'}</p>
      </>
    ),
    stage: at(1, <ScalerMovie />),
    takeaway: `The same 90 is z = ${f2(SC.z1[2])} with a train-only fit and ${f2(SC.z2[2])} with an all-rows fit.`,
  },
  {
    title: 'Cross-validation by hand, four folds',
    body: (
      <>
        <p>{`One validation split is one roll of the dice, so we roll four times and average. Take the twenty-row table (four positives: amounts 62, 72, 81, 90) and shuffle the row numbers with a seeded Fisher–Yates shuffle (seed 1). Cut the shuffled order into four folds of five. The model is deliberately tiny so you can run it by hand: average the positive amounts and the negative amounts in the training rows, put the threshold halfway between, and call anything above it positive.`}</p>
        <p>{`Fold 1 holds rows ${rowsOf(RFOLDS[0])}, with amounts ${RFOLDS[0].map((i) => X20[i]).join(', ')}. The other ${RF[0].trainN} rows train: their ${RF[0].posTrain} positives average ${f2(RF[0].mP)}, their negatives ${f2(RF[0].mN)}, so the threshold is (${f2(RF[0].mP)} + ${f2(RF[0].mN)}) / 2 = ${f2(RF[0].thr)}. Only 90 clears it, and 62 is a positive that falls just short, so ${RF[0].hit} of 5 are right: ${pc(RF[0].acc, 0)}. Repeat for the other folds: ${RF.map((f) => pc(f.acc, 0)).join(', ')}. The cross-validated score is the mean, ${pc(RF_MEAN, 0)}, with a spread of ${nz(RF_SD * 100, 1)} points.`}</p>
        <p>{`Read it with care. Fold 2 contains no positive at all, so its score only says the model labels negatives negative. And k is a cost choice: k folds are k fits, each on (k − 1) / k of the rows, which is why 5 and 10 are common. With only four folds the spread is itself rough. None of the four fold models is the one you ship; cross-validation estimates how the recipe behaves, and the shipped model is refit later (step 9).`}</p>
      </>
    ),
    stage: at(2, <FoldsMovie />),
    takeaway: `Four fold scores ${RF.map((f) => pc(f.acc, 0)).join(', ')}: mean ${pc(RF_MEAN, 0)}, σ ${nz(RF_SD * 100, 1)} points.`,
  },
  {
    title: 'Stratified folds keep every fold honest about the rare class',
    body: (
      <>
        <p>{`Shuffled folds can be unlucky: the last step's positives per fold were ${RF.map((f) => f.nPos).join(', ')}. Stratifying removes the luck. Shuffle the ${NPOS20} positives and deal one to each fold (rows ${SFOLDS.map((f) => f[0] + 1).join(', ')} to folds 1 to 4), shuffle the 16 negatives and deal four to each. Every fold now has the class rate of the whole table.`}</p>
        <p>{`Fold 1 is rows ${rowsOf(SFOLDS[0])}. Training on the rest gives a threshold of ${f2(SF[0].thr)} and ${SF[0].hit} of 5 right, ${pc(SF[0].acc, 0)}. The four folds score ${SF.map((f) => pc(f.acc, 0)).join(', ')}, mean ${pc(SF_MEAN, 0)}, spread ${nz(SF_SD * 100, 1)} points. That mean is lower than the random folds' ${pc(RF_MEAN, 0)}, and the reason is not that the model got worse: one random fold had nothing to find, and that fold's score flattered the average. In the picture the stratified folds each catch or miss exactly one positive, which is what the fold score is supposed to be about. In stratified fold 3 the model misses its positive, and you can see that, instead of reading it as a fold of easy rows.`}</p>
        <p>The same idea has other names for other structure: grouped folds keep all the rows of one customer together (the step 1 problem again), and time-series folds train on earlier rows and validate on later ones. When two apply at once, combine them. The data decides the splitter, the library only provides it.</p>
      </>
    ),
    stage: at(3, <StratifyMovie />),
    takeaway: `Positives per fold: random ${RF.map((f) => f.nPos).join(' ')}, stratified ${SF.map((f) => f.nPos).join(' ')}.`,
  },
  {
    title: 'Baseline before boosting',
    body: (
      <>
        <Tex block>{String.raw`\text{log loss}=-\tfrac1n\sum_i\bigl[y_i\ln p_i+(1-y_i)\ln(1-p_i)\bigr]`}</Tex>
        <p>{`Before any tree, score doing nothing. In the twenty-row table ${NPOS20} rows are positive, so predict p = ${NPOS20} / ${N20} = 0.2 for every row. Accuracy of "never positive" is ${pc(1 - NPOS20 / N20, 0)} while finding no positive at all. The log loss is −(0.2 ln 0.2 + 0.8 ln 0.8) = 0.2 × 1.609 + 0.8 × 0.223 = ${f4(LL20)}, and the AUC of a constant is 0.5 because every score ties. Any real model has to beat both numbers first.`}</p>
        <p>{`On the real validation customers (${c(BL.nVal)} rows, ${BL.posVal} positives) the constant scores log loss ${f4(BL.constant.ll)}. A logistic regression, with its scaler fitted on the training rows, scores ${f4(BL.lr.ll)} and AUC ${f3(BL.lr.auc)}. The boosted model with default settings and early stopping scores ${f4(BL.gbm.ll)} and AUC ${f3(BL.gbm.auc)}: worse than the simple model. That surprises people, and it should not be hidden. The ± in the table is the bootstrap spread of the AUC (200 resamples of the validation rows): the gap of ${f3(BL.lr.auc - BL.gbm.auc)} is about ${nz((BL.lr.auc - BL.gbm.auc) / BL.gbm.se, 1)} such spreads, which is a hint, not a verdict.`}</p>
        <p>{'What the baseline buys you is a bar and a bug detector: an AUC of 0.5 from a fancy model means a pipeline bug, and a boosted model that cannot beat logistic regression means the signal is mostly linear or the knobs are wrong. The lessons on '}<L to="/lessons/lc-boosting">boosting</L>{' and '}<L to="/lessons/lc-xgboost-lightgbm-catboost">the boosting libraries</L>{' explain what the trees are doing; this step is only about measuring them against something.'}</p>
      </>
    ),
    stage: at(4, <BaselineMovie />),
    takeaway: `Constant ${f4(LL20)} on the toy table; on the real one logistic AUC ${f3(BL.lr.auc)}, defaults boosting ${f3(BL.gbm.auc)}.`,
  },
  {
    title: 'Early stopping: let the validation curve choose the number of trees',
    body: (
      <>
        <p>{`Boosting adds one tree per round, so the number of rounds is a knob, and the cheapest way to set it is to watch a held-out set. Put a ceiling of ${ES.max} rounds at learning rate 0.1 and a patience of ${ES.patience}. The validation loss reaches ${f4(ES.bestVal)} at round ${ES.best}. Round ${ES.best + 1} gives ${f4(ES.val[ES.best])}, which is not lower, so the counter of rounds since the best becomes 1; rounds ${ES.best + 2} and ${ES.best + 3} bring it to 2 and 3. Nothing in the next ${ES.patience} rounds beats round ${ES.best}, so at round ${ES.stopped} the counter hits ${ES.patience} and training stops. The model keeps the first ${ES.best} trees.`}</p>
        <p>{`The picture runs the same fit on to the ceiling to show what stopping saved: the training loss keeps sinking to ${f4(ES.finalTrain)} while the validation loss climbs back to ${f4(ES.finalVal)}. That climb is overfitting in one line. Running all ${ES.max} rounds would also cost ${nz(ES.max / ES.best, 1)} times the trees.`}</p>
        <p>{`Two rules keep this honest. The stopping set must be separate customers from whatever scores the model, otherwise you tune the round count to the scoring rows. Here the early-stopping rows are ${c(BL.gbm.nEs)} rows from other customers inside the training rows. And a high ceiling with patience replaces searching over the number of rounds, which leaves the search of step 8 with fewer knobs. The same idea, stopping on a validation signal, shows up in `}<L to="/lessons/lc-training-deep-networks">deep network training</L>{'.'}</p>
      </>
    ),
    stage: at(5, <EarlyStopMovie />),
    takeaway: `Best round ${ES.best} of ${ES.max}: validation ${f4(ES.bestVal)}, against ${f4(ES.finalVal)} if you run on.`,
  },
  {
    title: 'Class imbalance: weights, undersampling or a different cut',
    body: (
      <>
        <p>{`The real table has about ${pc(BL.priorVal, 0)} positives, and the toy has 4 in 20. Three standard choices change the training signal differently. Class weights multiply each positive's loss by w = 16 / 4 = ${f2(W20)}: a positive scored p = 0.2 costs −ln 0.2 = 1.609, now counted ${f2(W20)} times, 6.438, while a negative at p = 0.2 costs only −ln 0.8 = 0.223. The weights make positives total ${NPOS20} × ${f2(W20)} = 16 and negatives 16 × 1 = 16, so the model can no longer win by ignoring the rare class.`}</p>
        <p>{`Four ways, one boosted model, on the validation customers. Plain at the usual 0.5 cut finds ${f2(M.plain.rec)} of the positives (precision ${f2(M.plain.prec)}). Class weight ${f2(IMB.wPos)} lifts recall to ${f2(M.weight.rec)}. Undersampling the negatives down to ${c(IMB.nUnder)} rows gives recall ${f2(M.under.rec)}. The fourth keeps the plain model and only moves the cut to the training rate ${f3(M.threshold.th)}: recall ${f2(M.threshold.rec)}, F1 ${f2(M.threshold.f1)}, as good as reweighting for free.`}</p>
        <p>{`The price shows in the probabilities. The true positive rate is ${f3(BL.priorVal)}; the plain model's mean prediction is ${f3(M.plain.meanP)}, the class-weighted ${f3(M.weight.meanP)} and the undersampled ${f3(M.under.meanP)}, with log loss ${f3(M.plain.ll)}, ${f3(M.weight.ll)} and ${f3(M.under.ll)}. Reweighting buys recall by breaking the probabilities. If anyone downstream reads the numbers as chances, keep them honest and choose the cut by the cost of a miss against a false alarm (the `}<L to="/lessons/lc-model-evaluation-metrics">metrics lesson</L>{' covers that choice). The rates here come from one validation set, so treat the F1 differences as small.'}</p>
      </>
    ),
    stage: at(6, <ImbalanceMovie />),
    takeaway: `Recall at 0.5: plain ${f2(M.plain.rec)}, weighted ${f2(M.weight.rec)}; moving the cut to ${f3(M.threshold.th)} gives ${f2(M.threshold.rec)} and keeps the probabilities.`,
  },
  {
    title: 'Hyperparameter search: the budget in fits',
    body: (
      <>
        <p>{`Searching costs fits, so count them. Draw ${SE.nCfg} random configurations (learning rate and L2 strength on a log scale, depth 2 to 4, minimum leaf size 5 to 40) and score each with ${SE.folds} customer-grouped folds, early stopping inside each. That is ${SE.nCfg} × ${SE.folds} = ${SE.nCfg * SE.folds} fits. We also fit each configuration once on all ${CFG.trainCust} training customers to score it on ${CFG.valCust} fresh customers, so ${SE.nCfg} × ${SE.folds + 1} = ${NFIT} fits in all, growing roughly ${c(TREES_GROWN)} trees (each fit stops ${ES.patience} rounds after its best). A grid of the same ${SE.nCfg} runs is, say, 4 values of one knob × 6 of another: it tries only 4 learning rates. If the best 10% of learning rates is the region you want, the grid lands in it with chance 1 − 0.9⁴ = ${f3(hit(0.1, 4))} and the random search with 1 − 0.9^${SE.nCfg} = ${f3(hit(0.1, SE.nCfg))}. `}<L to="/lessons/lc-hyperparameter-optimization">The search lesson</L>{' has the theory.'}</p>
        <p>{`Now the result. The cross-validated AUC runs from the first trial at ${f3(SE.runs[0].cv)} to a best of ${f3(WIN.cv)} at trial ${SE.winner + 1} (learning rate ${f3(WIN.cfg.lr)}, depth ${WIN.cfg.depth}, L2 ${f3(WIN.cfg.lambda)}, leaves of at least ${WIN.cfg.minLeaf} rows) and does not move after that. The whole range over ${SE.nCfg} configurations is only ${f3(CV_RANGE)}, and ${SE.withinOneSe.length} of ${SE.nCfg} sit within one standard error (${f3(WIN.cvSe)}) of the winner. On this table tuning matters very little, which is itself a finding.`}</p>
        <p>{`On ${CFG.valCust} fresh customers the winner scores ${f3(WIN.fresh)}, against ${f3(WIN.cv)} in cross-validation, a gap of ${f3(GAP_WIN)}. Is that the winner's curse, the upward bias from choosing the maximum? Part of it. The average configuration has CV ${f3(SE.meanCv)} and fresh ${f3(SE.meanFresh)}, a gap of ${f3(GAP_ALL)}: almost everything is that the fresh customers are a different, harder sample. Selection accounts for only ${f3(GAP_WIN - GAP_ALL)}. When configurations tie within one standard error, prefer the simpler and faster one.`}</p>
      </>
    ),
    stage: at(7, <SearchMovie />),
    takeaway: `${NFIT} fits; best CV ${f3(WIN.cv)} vs ${f3(WIN.fresh)} on fresh customers, and the whole range is ${f3(CV_RANGE)}.`,
  },
  {
    title: 'Refit on train plus validation, then touch the test set once',
    body: (
      <>
        <p>{`The model that ships should not waste the validation rows. Early stopping with the winning configuration picked ${FIN.trainOnly.rounds[0]} rounds on ${c(FIN.nTrain)} rows. The final fit sees ${c(FIN.nDev)} rows, ${f3(FIN.scale)} times as many, and there is no stopping set left, so a common rule scales the rounds with the data: ${FIN.trainOnly.rounds[0]} × ${f3(FIN.scale)} = ${FIN.refitScaled.rounds[0]} rounds, fixed. This is a heuristic, not a theorem. Then score the ${c(FIN.nTest)} test rows once (${FIN.posTest} positives).`}</p>
        <p>{`Mean of ${FIN.seeds} seeds: the model trained on training rows only scores test AUC ${f4(FIN.trainOnly.auc)}; refit on train plus validation with the same rounds ${f4(FIN.refitSame.auc)}; with the rounds scaled ${f4(FIN.refitScaled.auc)}. The refit gain is ${f4(FIN.refitSame.auc - FIN.trainOnly.auc)} and the scaling adds ${f4(FIN.refitScaled.auc - FIN.refitSame.auc)}, against a seed-to-seed spread of about ${f4(FIN.refitScaled.aucSd)}: the first is clearly above noise, the second is about the size of it. Log loss moves ${f4(FIN.trainOnly.ll)} to ${f4(FIN.refitScaled.ll)} (constant ${f4(FIN.constTest)}).`}</p>
        <p>{`And the baseline? The logistic regression, refit on the same development rows, scores ${f4(FIN.lrTest.auc)} on test. The ordering flipped relative to validation, where logistic led at ${f3(BL.lr.auc)} against ${f3(WIN.fresh)}. With ${BL.posVal} validation positives and a bootstrap spread near ${f3(BL.lr.se)}, both orderings are inside what resampling changes, so the honest summary is: on this table boosting and logistic regression are close, boosting slightly ahead on test, and the extra work earned about ${f4(FIN.refitScaled.auc - FIN.lrTest.auc)} of AUC. After the test score, you do not tune again, because the test set is then no longer untouched.`}</p>
      </>
    ),
    stage: at(8, <RefitMovie />),
    takeaway: `${FIN.trainOnly.rounds[0]} × ${f3(FIN.scale)} = ${FIN.refitScaled.rounds[0]} rounds; test AUC ${f4(FIN.refitScaled.auc)} against ${f4(FIN.lrTest.auc)} for logistic.`,
  },
  {
    title: 'Seeds and versions: what makes a number repeatable',
    body: (
      <>
        <p>{`A seed turns a shuffle into a recipe. Fisher–Yates walks i from the last position down to 1, draws u in [0, 1), sets j = ⌊u × (i + 1)⌋ and swaps positions i and j. For eight rows and seed 1 the first draw is u = ${f3(fyU(0))}, so j = ⌊${f3(fyU(0))} × 8⌋ = ${fyJ(0)} and rows 7 and ${fyJ(0)} swap; the second is u = ${f3(fyU(1))}, j = ${fyJ(1)}. After all seven swaps seed 1 gives the order ${seedOrder(1)}, seed 2 gives ${seedOrder(2)}. Cut into folds of two, row 0 lands in a different fold under each seed. Same seed, same order, every time.`}</p>
        <p>{`Seeds also drive row and column sampling inside the trees. With the winning configuration fixed and ten seeds, the validation AUC runs from ${f4(RP.seedMin)} to ${f4(RP.seedMax)}, σ ${f4(RP.seedSd)}, and the best round moves from ${Math.min(...RP.bestRounds)} to ${Math.max(...RP.bestRounds)}. Seed 1234 run twice gives ${RP.same.a} and ${RP.same.b} and identical predictions. The two best configurations in the search differed by ${f4(RP.gapTop)} CV AUC, which is the same size as the seed noise: a ranking at that gap is not a ranking.`}</p>
        <p>{'So write down what the number depended on: the data snapshot, the split seed, the model seed, the search seed, the exact library versions (a new release can change how trees are grown) and the hardware settings, since a different thread count can change floating-point sums in the last digits. Without them, a result is a story, and with them it is an experiment someone else can rerun.'}</p>
      </>
    ),
    stage: at(9, <SeedsMovie />),
    takeaway: `Ten seeds: AUC ${f4(RP.seedMin)} to ${f4(RP.seedMax)}; the same seed twice is identical.`,
  },
  {
    title: 'The model file: nodes, bytes and prediction cost',
    body: (
      <>
        <p>{`A boosted model is a list of trees, and a tree is a list of nodes. Assume (it is a layout we chose, not a standard) that a node stores a feature id, a threshold, a left id and a right id, four numbers of 4 bytes, so ${BYTES_NODE} bytes. A tree of depth ${ART.depth} has at most ${2 ** ART.depth - 1} splits and ${2 ** ART.depth} leaves, ${2 ** (ART.depth + 1) - 1} nodes. The final model has ${ART.trees} trees and ${c(ART.nodes)} nodes (${c(ART.internal)} splits, ${c(ART.leaves)} leaves), an average of ${nz(ART.nodes / ART.trees, 1)} per tree because the minimum-leaf rule prunes. So ${c(ART.nodes)} × ${BYTES_NODE} B = ${c(ART.nodes * BYTES_NODE)} B = ${nz(KIB, 1)} KiB.`}</p>
        <p>{`One prediction walks ${ART.depth} comparisons in each of ${ART.trees} trees, ${ART.trees * ART.depth} in all, and adds the leaf values. Compare: the logistic regression is ${LR_P} numbers of 8 bytes, ${LR_P * 8} B; the same configuration run to the ${ART.ceilTrees}-round ceiling would be ${c(ART.ceilNodes)} nodes, ${c(ART.ceilNodes * BYTES_NODE)} B. Size grows with rounds and leaves, latency with rounds and depth, so early stopping and a larger minimum leaf are also deployment tools.`}</p>
        <p>{`And the trees are not the whole artefact. The scaler's ${2 * CFG.nFeat} numbers (a mean and a spread per feature, ${2 * CFG.nFeat * 8} B) must travel with them, as must the column order and any encoders. Save the fitted pipeline as one file, with the seeds and versions of step 10 beside it. The next lesson, `}<L to="/lessons/lc-training-deep-networks">training deep networks</L>{', has the same loop with a larger and much more expensive artefact.'}</p>
      </>
    ),
    stage: at(10, <ArtefactMovie />),
    takeaway: `${ART.trees} trees, ${c(ART.nodes)} nodes, ${nz(KIB, 1)} KiB; logistic is ${LR_P * 8} B.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why do the random and group splits disagree?</dt><dd>With random rows the same customer sits in train and validation, and a fingerprint column lets trees memorise it. Random validation read {f3(SPLIT.random.val)}, by customer {f3(SPLIT.group.val)}.</dd></dl>
        <dl className="lsn-qa"><dt>Compute a z-score with a train-only and an all-rows scaler.</dt><dd>(90 − {f2(SC.m1)}) / {f2(SC.s1)} = {f2(SC.z1[2])} against (90 − {f2(SC.m2)}) / {f2(SC.s2)} = {f2(SC.z2[2])}; on the real table the leak flattered AUC by {f4(SCALER.aucAllFit - SCALER.aucTrainOnly)}.</dd></dl>
        <dl className="lsn-qa"><dt>Why stratify?</dt><dd>So each fold has the rare class: random folds had {RF.map((f) => f.nPos).join(', ')} positives, stratified {SF.map((f) => f.nPos).join(', ')}.</dd></dl>
        <dl className="lsn-qa"><dt>What is the baseline for?</dt><dd>A bar: constant log loss {f4(BL.constant.ll)}, logistic AUC {f3(BL.lr.auc)}. Default boosting scored {f3(BL.gbm.auc)}, below it.</dd></dl>
        <dl className="lsn-qa"><dt>How does early stopping pick the tree count?</dt><dd>Best round {ES.best}, patience {ES.patience}, stop at {ES.stopped}, keep the first {ES.best} trees.</dd></dl>
        <dl className="lsn-qa"><dt>Class weights or a different cut?</dt><dd>Weights raised recall to {f2(M.weight.rec)} but moved the mean probability from {f3(M.plain.meanP)} to {f3(M.weight.meanP)}; a cut at the training rate gave recall {f2(M.threshold.rec)} and kept the probabilities.</dd></dl>
        <dl className="lsn-qa"><dt>Did tuning help?</dt><dd>Little: {SE.nCfg} configurations spanned {f3(CV_RANGE)} of CV AUC. The CV-to-fresh gap, {f3(GAP_WIN)}, was mostly customer sampling.</dd></dl>
        <dl className="lsn-qa"><dt>How do you set the rounds for the final fit?</dt><dd>{FIN.trainOnly.rounds[0]} × {c(FIN.nDev)} / {c(FIN.nTrain)} = {FIN.refitScaled.rounds[0]}, a heuristic worth about {f4(FIN.refitScaled.auc - FIN.refitSame.auc)} AUC here, the size of seed noise.</dd></dl>
      </>
    ),
    stage: at(11, <SheetMovie />),
    takeaway: 'Split like the deployment, fit on training rows, stratify, baseline, stop early, tune lightly, refit, pin seeds, ship the pipeline.',
  },
];

export default function LcTrainingClassicalMlModels({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
