import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BootMovie, CompareMovie, FeatMovie, ForestStoryMovie, ImpMovie, KnobMovie, OobMovie, RegMovie, TreesMovie } from '../three/learn/ForestStory';
import { BOOT0, FOREST, HELD, IMPURITY, K1, K100, K25, K5, LIST, MEAN_OOB_ROWS, MEAN_UNIQUE, MTRY, NEW_L, NEW_REG, NEW_REG_PRED, NEW_SHARE, OOB_ROWS, PERMUTATION, PERM_REPEATS, REG, R_TREES, ROOT_USE, SINGLE, SOLD_TRAIN, SPLITS, TEST, TRAIN, VAL, VOTE_ROW, VOTE_ROW_VOTES, oobScore } from '../three/learn/forestStoryData';

const pc = (v: number) => `${Math.round(v * 100)}%`, f1 = (v: number) => v.toFixed(1);
const FLOW = ['The data', 'Split', 'Listings → points', 'One deep tree', 'Bootstrap', 'Random features', 'Trees vote', 'Number of trees', 'Out-of-bag', 'Importance', 'Regression', 'Bagging vs boosting'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Random forest flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const OOB = oobScore(FOREST.length);
const nVotesSold = VOTE_ROW_VOTES.filter((v) => v === 1).length;
const noOob = OOB_ROWS.filter((r) => r.trees === 0).length;
const minOobTrees = Math.min(...OOB_ROWS.map((r) => r.trees)), maxOobTrees = Math.max(...OOB_ROWS.map((r) => r.trees));
const wrongOob = OOB_ROWS.filter((r) => r.trees > 0 && !r.ok);
const noisy = TRAIN.filter((l) => l.y === 1).length;

const STEPS: LessonStep[] = [
  {
    title: 'What a random forest is',
    body: (
      <>
        <p className="lsn-definition"><b>A random forest</b> is an ensemble of decision trees. Each tree is trained on a <b>bootstrap sample</b> of the training data (rows drawn with replacement) and, at every split, may only look at a <b>random subset of the features</b>. The forest predicts by <b>majority vote</b> of its trees (classification) or by <b>averaging</b> them (regression). This cuts the variance of a single deep tree without raising its bias.</p>
        <p><b>In plain words:</b> one deep tree memorises its training data and changes a lot if the data changes a little. Ask many slightly different trees and go with the majority: their individual mistakes cancel out.</p>
        <p>{`Our data: ${LIST.length} flat listings. Each has an asking price relative to a fair-value estimate (the price gap, in %), its size in m², and whether it sold within 30 days (green) or not (red). The label is mostly decided by "cheap for its size sells", but a few listings break the rule for reasons the two features cannot see. That is label noise, and it is what a deep tree will memorise.`}</p>
      </>
    ),
    stage: at(0, <ForestStoryMovie phase={0} />),
    takeaway: 'Random forest = many decorrelated deep trees, combined by vote or average.',
  },
  {
    title: 'Split the listings before training',
    body: <p>{`${TRAIN.length} listings for training (${SOLD_TRAIN} of them sold, ${TRAIN.length - SOLD_TRAIN} did not), ${VAL.length} for validation (to choose settings such as the number of trees) and ${TEST.length} for a final test. Trees do not care about feature scale, so unlike the linear models there is nothing to standardise. The model must be judged on listings it never saw; with only ${VAL.length} per held-out set each listing moves the score by 25 points, so read these numbers as an illustration, not as proof.`}</p>,
    stage: at(1, <ForestStoryMovie phase={1} />),
    takeaway: 'Train / validation / test. Trees need no feature scaling.',
  },
  {
    title: 'Listings become points on a plot',
    body: <p>{`Two features means a flat map: price gap along the bottom, size up the side. Each training listing lands at its place, green if it sold, red if not. Cheap-for-their-size listings sit mostly green, expensive ones red, with a few odd ones of the wrong colour inside the other group (${noisy} of the ${TRAIN.length} training listings sold). A tree will cut this map into rectangles.`}</p>,
    stage: at(2, <ForestStoryMovie phase={2} />),
    takeaway: 'A tree sees a map of points and cuts it into axis-aligned boxes.',
  },
  {
    title: 'One deep tree: perfect on training, shaky on new listings',
    body: (
      <>
        <p>A decision tree keeps asking one question at a time (is the price gap at most x? is the size at most y?) and always picks the question that makes the two groups purest. Purity is measured by gini impurity; for a group with a share p of sold listings:</p>
        <Tex block>{String.raw`G = 1 - p^2 - (1-p)^2`}</Tex>
        <p>{`Left to grow until every box is pure, our tree needs ${SINGLE.leaves} leaves and ${SINGLE.depth} levels, and scores ${pc(SINGLE.train)} on the ${TRAIN.length} training listings, by building small boxes around the odd ones. On new listings it gets ${SINGLE.valOk} of ${VAL.length} validation and ${SINGLE.testOk} of ${TEST.length} test listings right. The jagged regions are the overfitting: low bias, but a tree that would look quite different if one training listing changed.`}</p>
      </>
    ),
    stage: at(3, <ForestStoryMovie phase={3} />),
    takeaway: 'A fully grown tree has low bias and high variance: it memorises the noise.',
  },
  {
    title: 'Ingredient 1: a different sample for each tree (bagging)',
    body: (
      <>
        <p>If every tree saw the same rows, every tree would come out the same. So each tree gets its own <b>bootstrap sample</b>: draw {TRAIN.length} rows from the {TRAIN.length} training rows <b>with replacement</b>. A row may come up twice or three times, another not at all.</p>
        <p>{`Tree 1's sample has ${BOOT0.distinct} distinct rows (${pc(BOOT0.distinct / TRAIN.length)}); ${BOOT0.oob.length} rows were never drawn and the most repeated row appears ${BOOT0.maxDup} times. Across all ${FOREST.length} trees the average sample holds ${pc(MEAN_UNIQUE)} distinct rows, close to the theoretical 63% (1 − 1/e), so about ${f1(MEAN_OOB_ROWS)} rows are left out of each tree. These left-out rows are its `}<b>out-of-bag</b>{` rows, used in step 9.`}</p>
        <p>Training many models on bootstrap samples and combining them is called <b>bagging</b> (bootstrap aggregating).</p>
      </>
    ),
    stage: at(4, <BootMovie />),
    takeaway: 'Bootstrap = n rows drawn with replacement: about 63% distinct, the rest out-of-bag.',
  },
  {
    title: 'Ingredient 2: a random feature at every split',
    body: (
      <>
        <p>{`Bagging alone still lets every tree use the strongest feature first, so the trees stay similar. A random forest also limits each split to a random subset of the features (max_features; the usual choice is the square root of the feature count, which for ${2} features means ${MTRY}). At each node the tree is shown ${MTRY} random feature${MTRY > 1 ? 's' : ''} and must choose its best split among those only.`}</p>
        <p>{`The effect is visible across the forest: the top split of the ${FOREST.length} trees used the price gap ${ROOT_USE[0]} times and size ${ROOT_USE[1]} times. Of the ${SPLITS.total} splits in the whole forest, ${SPLITS.forced} (${pc(SPLITS.forced / SPLITS.total)}) were not the best available feature. Each tree gets a little worse, but the trees become much more different from one another, and different mistakes are what a vote can cancel out.`}</p>
      </>
    ),
    stage: at(5, <FeatMovie />),
    takeaway: 'Random feature subsets decorrelate the trees; the vote cuts more variance.',
  },
  {
    title: 'Several trees, then the vote',
    body: (
      <>
        <p>{`Here are the first five trees of the forest, each with its own bootstrap sample and random features, so each carves its own set of rectangles. To predict, every tree answers and the majority wins. The held-out listing at ${VOTE_ROW.gap > 0 ? '+' : ''}${VOTE_ROW.gap}% and ${VOTE_ROW.size} m² gets ${nVotesSold} "sold" votes out of 5, so the forest says ${nVotesSold > 2 ? 'sold' : 'not sold'}; the truth is ${VOTE_ROW.y ? 'sold' : 'not sold'}. Colouring every spot of the map by its share of votes gives the smoother region on the right.`}</p>
        <p>For regression the forest averages the trees' numbers instead. If B trees each have variance σ² and pairwise correlation ρ, their average has variance:</p>
        <Tex block>{String.raw`\rho\,\sigma^2 + \frac{1-\rho}{B}\,\sigma^2`}</Tex>
        <p>More trees shrink the second term; the random features and bootstrap shrink ρ, the first.</p>
      </>
    ),
    stage: at(6, <TreesMovie />),
    takeaway: 'Majority vote (or average): different trees make different mistakes.',
  },
  {
    title: 'The knob: how many trees?',
    body: (
      <>
        <p>{`Press the pills. One tree of this kind: ${pc(K1.train)} training, ${K1.valOk}/${VAL.length} validation, ${K1.testOk}/${TEST.length} test. Five trees: ${pc(K5.train)} training, ${K5.valOk}/${VAL.length} validation, ${K5.testOk}/${TEST.length} test. Twenty-five: ${K25.valOk}/${VAL.length} validation, ${K25.testOk}/${TEST.length} test, and the border is visibly smoother. A hundred trees: ${K100.valOk}/${VAL.length} validation, ${K100.testOk}/${TEST.length} test, almost the same map as 25.`}</p>
        <p>More trees never make a forest overfit more; they only stop helping. So n_estimators is the one setting where the answer is "as many as you can afford" (a few hundred is typical). The settings that actually change the model are max_features, min_samples_leaf and max_depth.</p>
      </>
    ),
    stage: at(7, <KnobMovie />),
    takeaway: 'More trees = smoother and steadier, then a plateau; never worse from overfitting.',
  },
  {
    title: 'Out-of-bag error: a free validation set',
    body: (
      <>
        <p>{`Every tree skipped about a third of the training rows. Judge each training listing only by the trees that never saw it, and you get an honest estimate without holding out any data: the `}<b>out-of-bag (OOB) score</b>{`. With ${FOREST.length} trees each listing was skipped by between ${minOobTrees} and ${maxOobTrees} trees${noOob ? ` (${noOob} by none)` : ''}.`}</p>
        <p>{`Result: ${OOB.ok} of ${OOB.used} listings right, an OOB accuracy of ${pc(OOB.acc)} (OOB error ${pc(1 - OOB.acc)}). Compare that with ${pc(K100.train)} accuracy on the training listings themselves, which the trees have seen, and ${pc(K100.val)} / ${pc(K100.test)} on validation and test. The gap between training and OOB accuracy is the forest's overfitting, measured without touching the validation set.${wrongOob.length ? ` The listings it gets wrong are (${wrongOob.map((r) => `#${r.id}`).join(', ')}).` : ''}`}</p>
        <p>In scikit-learn: <code>RandomForestClassifier(n_estimators=300, oob_score=True)</code>, then read <code>oob_score_</code>.</p>
      </>
    ),
    stage: at(8, <OobMovie />),
    takeaway: 'OOB score = validation for free, from the rows each tree skipped.',
  },
  {
    title: 'Which feature matters? Two kinds of importance',
    body: (
      <>
        <p>{`Impurity importance adds up how much each feature lowered gini impurity across all splits of all trees: price gap ${pc(IMPURITY[0])}, size ${pc(IMPURITY[1])}. It is free after training, but it is computed on the training rows and favours features with many distinct values.`}</p>
        <p>{`Permutation importance shuffles one feature among the ${HELD.length} held-out listings and measures how much accuracy falls (the forest scores ${pc(PERMUTATION.base)} unshuffled; averaged over ${PERM_REPEATS} shuffles). Shuffling the price gap costs ${(PERMUTATION.drop[0] * 100).toFixed(0)} points, shuffling size costs ${(PERMUTATION.drop[1] * 100).toFixed(0)} points. Because it uses data the forest has not seen it is the more honest of the two, but with ${HELD.length} listings the number is noisy; use many more in practice.`}</p>
        <p>Both say the same thing here: the label depends on both features together (cheap <i>for its size</i>), so neither can be dropped.</p>
      </>
    ),
    stage: at(9, <ImpMovie />),
    takeaway: 'Impurity importance is fast but biased; permutation importance is measured on unseen data.',
  },
  {
    title: 'Random forest regression: average the trees',
    body: (
      <>
        <p>{`The same machine predicts numbers. Here the target is the days a listing took to sell, as a function of the price gap alone. Each tree is cut by the split that most reduces the squared error, and each leaf predicts the mean of its listings. One fully grown tree is a staircase through every training dot: ${REG.trainOne.toFixed(0)} training error, but ${REG.heldOne.toFixed(0)} (squared days) on the ${HELD.length} held-out listings. The average of ${R_TREES} bootstrap trees is a smoother curve with ${REG.trainForest.toFixed(1)} training error and ${REG.heldForest.toFixed(0)} held-out error.`}</p>
        <p>{`A new listing at ${NEW_REG.gap}% over the estimate: the five trees shown predict ${NEW_REG_PRED.trees.map((v) => f1(v)).join(', ')} days, one single tree says ${f1(NEW_REG_PRED.one)}, the forest averages to ${f1(NEW_REG_PRED.forest)} days. One caveat: a forest cannot predict outside the range of targets it has seen, since every leaf is an average of training values.`}</p>
      </>
    ),
    stage: at(10, <RegMovie />),
    takeaway: 'Regression forest = mean of the trees; smoother than one tree but never extrapolates.',
  },
  {
    title: 'Bagging vs boosting, pros and cons, interview questions',
    body: (
      <>
        <p>{`Classifying a new listing at ${NEW_L.gap > 0 ? '+' : ''}${NEW_L.gap}% and ${NEW_L.size} m²: ${pc(NEW_SHARE)} of the ${FOREST.length} trees vote "sold", so the forest says ${NEW_SHARE > 0.5 ? 'sold' : 'not sold'}, and the vote share doubles as a rough confidence.`}</p>
        <p><b>Strengths:</b> a strong default on tabular data, needs almost no tuning or scaling, handles mixed feature types and interactions, gives OOB error and feature importance for free, trains in parallel. <b>Weaknesses:</b> large and slow to predict compared with one tree, not interpretable as a single rule set, cannot extrapolate, and vote shares are not calibrated probabilities. Gradient boosting usually wins once tuned.</p>
        <dl className="lsn-qa"><dt>Random forest vs gradient boosting?</dt><dd>A forest grows deep trees independently and averages them to cut variance; boosting grows shallow trees one after another, each fixing the previous errors, to cut bias. Boosting is usually a little more accurate after tuning; a forest is the safer, less fiddly default.</dd></dl>
        <dl className="lsn-qa"><dt>Why not just bag the trees?</dt><dd>{`Plain bagged trees all pick the strongest feature first and stay correlated, so the vote cuts less variance. Random feature subsets decorrelate them. In this forest ${pc(SPLITS.forced / SPLITS.total)} of the splits were off the best feature, which is exactly what makes the trees differ.`}</dd></dl>
        <dl className="lsn-qa"><dt>Do more trees overfit?</dt><dd>No. Past some number the error just flattens. Overfitting comes from very deep trees on noisy data, and is limited with min_samples_leaf and max_depth.</dd></dl>
        <dl className="lsn-qa"><dt>Why is the out-of-bag score useful?</dt><dd>{`It is a validation estimate that costs no held-out data: ${pc(OOB.acc)} here from ${OOB.used} listings. Useful for small datasets and for tuning without a separate split.`}</dd></dl>
      </>
    ),
    stage: at(11, <CompareMovie />),
    takeaway: 'Bagging cuts variance with independent trees; boosting cuts bias with a chain.',
  },
];

export default function LcRandomForest({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
