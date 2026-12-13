import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { BagMovie, CompareMovie, ForestRegionMovie, VoteMovie } from '../three/learn/ForestHouse3D';
import { BY_SIZE, DEEP_DEPTH, FOREST, N_TREES, OOB, SINGLE, SOLO, uniqueShare, BIG } from '../three/learn/forestHouses';

const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['The problem', 'Bootstrap', 'Random features', 'Vote', 'Regions', 'One tree vs forest', 'Out-of-bag'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Random forest flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const f25 = BY_SIZE.find((b) => b.n === 25)!, f1 = BY_SIZE[0];
const fast = BIG.filter((l) => l.fast).length;

const STEPS: LessonStep[] = [
  {
    title: 'What a random forest is, and the problem it fixes',
    body: (
      <>
        <p className="lsn-definition"><b>A random forest</b> is an ensemble of decision trees, each trained on a bootstrap sample of the training data and restricted to a random subset of features at every split, whose predictions are combined by majority vote (classification) or averaging (regression). It reduces the variance of single deep trees.</p>
        <p><b>In plain words:</b> one deep tree memorises its training data and changes a lot if the data changes a little. Ask many slightly different trees and take the majority: their individual mistakes cancel out.</p>
        <p>{`The decision-tree lesson showed the problem on 20 houses. To see a forest work we need more data, so we take the agency's full record: ${BIG.length} listings with the same two features (price gap and size) and the same question (sold within 30 days? ${fast} did). Split 140 train / 30 validation / 30 test. One fully grown tree (depth ${DEEP_DEPTH}, ${SINGLE.leaves} leaves) gets ${pct(SINGLE.train)} of the training houses right but only ${pct(SINGLE.val)} of validation houses.`}</p>
      </>
    ),
    stage: at(0, <CompareMovie />),
    takeaway: 'Deep trees: low bias, high variance. A forest keeps the low bias and cuts the variance.',
  },
  {
    title: 'Ingredient 1: a different sample for each tree (bagging)',
    body: (
      <>
        <p>If every tree saw the same data, every tree would be the same. So each tree gets its own <b>bootstrap sample</b>: draw 140 houses from the 140 training houses <b>with replacement</b>. Some houses are drawn twice or three times (taller stacks), some never (grey).</p>
        <p>{`On average a bootstrap sample contains about 63% of the distinct houses (1 − 1/e). In our forest the average is ${pct(uniqueShare)}. The houses a tree never saw are its `}<b>out-of-bag</b>{` (OOB) houses; we use them in the last step.`}</p>
        <p>Training many models on bootstrap samples and combining them is called <b>bagging</b> (bootstrap aggregating).</p>
      </>
    ),
    stage: at(1, <BagMovie />),
    takeaway: 'Bootstrap = sample n rows with replacement; ~63% unique, the rest are out-of-bag.',
  },
  {
    title: 'Ingredient 2: random features at every split',
    body: (
      <>
        <p>Bagging alone still lets every tree pick the same strong feature at the top, so the trees stay similar and their mistakes stay correlated. A random forest also limits each split to a random subset of the features, <b>max_features</b> (often √d for classification).</p>
        <p>With our two features, each split may only look at one of them, chosen at random. Some trees are forced to split on size where price gap would be better. That makes each tree a little worse but the trees much more <b>different</b>, which is what the vote needs.</p>
        <p>{`The spread is visible on the stage: on the validation houses, single trees score anywhere from ${pct(Math.min(...SOLO))} to ${pct(Math.max(...SOLO))}.`}</p>
      </>
    ),
    stage: at(2, <CompareMovie />),
    takeaway: 'Random feature subsets decorrelate the trees; less correlation = more variance cut by the vote.',
  },
  {
    title: 'Ingredient 3: the vote',
    body: (
      <>
        <p>{`To predict a new house, all ${N_TREES} trees answer and the majority wins. For regression, the forest averages the trees' numbers instead. The share of votes is also a rough probability: 40 of 50 "fast" votes is more confident than 26 of 50.`}</p>
        <p>The stage shows a validation house close to the border, where the trees disagree the most.</p>
        <p>Why it works: if each tree is right more often than not and their mistakes are not too correlated, the majority is right far more often than any single tree. Averaging B trees with pairwise correlation ρ leaves variance ρσ² + (1 − ρ)σ²/B: more trees shrink the second term, less correlation shrinks the first.</p>
      </>
    ),
    stage: at(3, <VoteMovie />),
    takeaway: 'Majority vote (or average); vote share ≈ confidence.',
  },
  {
    title: 'What the vote draws',
    body: (
      <>
        <p>A single tree cuts the plane into hard boxes, some of them around one noisy house. Averaging many trees whose boxes sit in different places blurs those edges into a smoother border, coloured here by the share of "fast" votes.</p>
        <p>{`Move from 1 tree to 25: validation accuracy goes from ${pct(f1.val)} to ${pct(f25.val)}, test from ${pct(f1.test)} to ${pct(f25.test)}. Going on to 50 trees changes little: more trees never make a forest overfit, they only stop helping.`}</p>
      </>
    ),
    stage: at(4, <ForestRegionMovie />),
    takeaway: 'Many blocky trees average into a smoother boundary.',
  },
  {
    title: 'One tree vs the forest',
    body: (
      <>
        <p>{`One deep tree: ${pct(SINGLE.val)} validation, ${pct(SINGLE.test)} test. A forest of 25: ${pct(f25.val)} validation, ${pct(f25.test)} test. Same data, same kind of tree, no tuning.`}</p>
        <p>The hyperparameters that matter, roughly in order: <b>n_estimators</b> (more is better until it plateaus, a few hundred is typical), <b>max_features</b>, then <b>min_samples_leaf</b> / <b>max_depth</b>. Random forests are hard to break, which is why they are a strong default for tabular data.</p>
        <p>Feature importance comes for free: add up how much each feature reduced impurity across all splits (fast but biased towards many-valued features), or use permutation importance (shuffle a feature, measure the accuracy drop).</p>
      </>
    ),
    stage: at(5, <CompareMovie />),
    takeaway: 'A forest of the same trees beats any one of them on new data.',
  },
  {
    title: 'A free validation set: out-of-bag error',
    body: (
      <>
        <p>{`Each tree skipped about a third of the training houses. Score every training house using only the trees that never saw it, and you get an honest accuracy estimate without holding out any data: the `}<b>out-of-bag score</b>{`. Here OOB accuracy is ${pct(OOB.acc)}, close to the validation accuracy of ${pct(f25.val)}.`}</p>
        <p>In scikit-learn: <code>RandomForestClassifier(n_estimators=300, oob_score=True)</code>, then read <code>oob_score_</code>.</p>
        <dl className="lsn-qa"><dt>Random forest vs gradient boosting?</dt><dd>A forest builds independent deep trees in parallel and averages them to cut variance; boosting builds shallow trees one after another, each fixing the previous errors, to cut bias. Boosting usually wins on tabular data after tuning; a forest is the safer default.</dd></dl>
        <dl className="lsn-qa"><dt>Why not just bag the trees?</dt><dd>{`Bagged trees all split on the strongest feature first and stay correlated; random feature subsets decorrelate them, so the vote cuts more variance. This forest has ${FOREST.length} trees.`}</dd></dl>
      </>
    ),
    stage: at(6, <BagMovie />),
    takeaway: 'OOB score = validation for free, from the rows each tree skipped.',
  },
];

export default function LcRandomForest({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
