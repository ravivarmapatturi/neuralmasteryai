import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { avgVar, FORESTS } from '../three/learn/ml1Math';
import { f2, pc } from '../three/learn/ml1Plot';
import { ForestMovie, VarianceMovie } from '../three/learn/RandomForestScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [F1, F10, F100] = FORESTS;

const STEPS: LessonStep[] = [
  {
    title: 'How much averaging helps',
    body: (
      <>
        <p className="lsn-definition">A <b>random forest</b> is an ensemble of decision trees, each trained on a bootstrap sample of the data with a random subset of features at each split; their predictions are averaged or voted, which reduces variance. <b>Extra trees</b> also randomize the split thresholds.</p>
        <p>Average B models, each with variance σ² and pairwise correlation ρ:</p>
        <Tex block>{String.raw`\operatorname{Var}\Big(\frac{1}{B}\sum_{b=1}^B T_b\Big) = \rho\sigma^2 + \frac{1-\rho}{B}\sigma^2`}</Tex>
        <p>{`The second term vanishes as B grows; the first does not. With ρ = 0.3, 100 trees leave ${f2(avgVar(0.3, 100))}σ² of variance; with ρ = 0.7 still ${f2(avgVar(0.7, 100))}σ². Averaging copies of the same tree (ρ = 1) does nothing.`}</p>
        <p>So the recipe for a good ensemble: many low-bias, high-variance models (deep trees) that are as <b>decorrelated</b> as possible.</p>
      </>
    ),
    stage: <VarianceMovie />,
    takeaway: 'Var = ρσ² + (1−ρ)σ²/B: more trees kill the second term, decorrelation the first.',
  },
  {
    title: 'Many trees from one dataset: bagging',
    body: (
      <>
        <p><b>Bagging</b> (bootstrap aggregating, Breiman 1996): draw n rows <i>with replacement</i> for each tree, grow it deep, then vote (classification) or average (regression).</p>
        <p>Each bootstrap sample contains about 63.2% of the distinct rows, since the chance a row is never drawn is <Tex>{String.raw`(1 - 1/n)^n \to e^{-1} \approx 0.368`}</Tex>.</p>
        <p>{`On the toy, the trees missed ${pc(F100.oobFrac)} of the rows on average, right on that figure.`}</p>
      </>
    ),
    stage: <ForestMovie start={0} />,
    takeaway: 'Bootstrap rows per tree (≈63% unique), grow deep, vote.',
  },
  {
    title: 'Random forests: decorrelating the trees',
    body: (
      <>
        <p>Bagged trees still look alike: one strong feature wins the root split of nearly every tree. A <b>random forest</b> adds one change: at every split, only a random subset of m features is considered.</p>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Classification</b>m ≈ √d (sklearn: <code>max_features="sqrt"</code>).</li>
          <li style={def('#2563eb')}><b>Regression</b>m ≈ d/3 or all features (sklearn's default is 1.0).</li>
        </ul>
        <p>{`On the toy (m = 1 of 2 features), a single tree tests at ${pc(F1.test)}; 10 trees at ${pc(F10.test)}; 100 trees at ${pc(F100.test)}. Switch the pills: the jagged single-tree boxes blend into a smooth vote.`}</p>
      </>
    ),
    stage: <ForestMovie start={2} />,
    takeaway: 'Random feature subset per split lowers ρ; accuracy rises with B.',
  },
  {
    title: 'Extra trees and out-of-bag error',
    body: (
      <>
        <p><b>Extra Trees</b> (extremely randomised trees) go further: for each candidate feature the threshold is drawn at random instead of optimised, and usually no bootstrap is used. More bias per tree, even lower correlation, faster training.</p>
        <p><b>Out-of-bag (OOB) error</b> is validation for free: score every row using only the trees that did not see it (about 37% of them).</p>
        <p>{`With 100 trees, OOB accuracy is ${pc(F100.oobAcc)} against ${pc(F100.test)} on 600 fresh test points: a close estimate without a held-out set.`}</p>
      </>
    ),
    stage: <ForestMovie start={2} />,
    takeaway: 'Extra Trees randomise thresholds; OOB error ≈ test error at no cost.',
  },
  {
    title: 'What the forest relied on, and the settings that matter',
    body: (
      <>
        <p><b>Impurity importance</b> (total impurity decrease per feature) is free but biased towards high-cardinality features. <b>Permutation importance</b> (shuffle one feature on validation data, measure the drop) is the more honest choice.</p>
        <ol className="lsn-steps">
          <li><code>n_estimators</code>: more never overfits, only costs time; a few hundred is typical.</li>
          <li><code>max_features</code>: the main knob for decorrelation.</li>
          <li><code>min_samples_leaf</code> / <code>max_depth</code>: smooth probabilities, smaller models.</li>
        </ol>
      </>
    ),
    stage: <VarianceMovie />,
    takeaway: 'Prefer permutation importance; tune max_features; more trees never hurt accuracy.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does a random forest beat bagging?</dt><dd>Random feature subsets decorrelate the trees, lowering the ρσ² floor of the average's variance.</dd></dl>
        <dl className="lsn-qa"><dt>Can adding trees overfit?</dt><dd>No: the average converges as B grows; extra trees only cost compute.</dd></dl>
        <dl className="lsn-qa"><dt>What is OOB error?</dt><dd>Each row scored by the trees whose bootstrap sample excluded it, about 37% of trees; a built-in validation estimate.</dd></dl>
        <dl className="lsn-qa"><dt>What fraction of rows is in a bootstrap sample?</dt><dd>About 1 − 1/e ≈ 63.2% distinct rows.</dd></dl>
        <dl className="lsn-qa"><dt>Bagging vs boosting?</dt><dd>Bagging averages independent deep trees to cut variance; boosting adds shallow trees in sequence to cut bias.</dd></dl>
      </>
    ),
    stage: <ForestMovie start={1} />,
    takeaway: 'Variance formula, bootstrap, feature subsampling, Extra Trees, OOB, importance.',
  },
];

export default function LcRandomForest({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
