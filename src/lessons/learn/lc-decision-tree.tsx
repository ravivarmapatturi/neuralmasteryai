import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BEST, DepthMovie, SplitMovie } from '../three/learn/DecisionTreeScenes';
import { ROOT_GINI, TREES } from '../three/learn/ml1Math';
import { f3, pc } from '../three/learn/ml1Plot';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [D1, D2, D4, D12] = TREES;

const STEPS: LessonStep[] = [
  {
    title: 'What a tree is',
    body: (
      <>
        <p className="lsn-definition">A <b>decision tree</b> predicts by asking a sequence of yes/no questions about the features, each split chosen to make the resulting groups as pure as possible (by Gini impurity or entropy), until it reaches a leaf that gives the prediction.</p>
        <p>A decision tree asks a sequence of yes/no questions of the form "is feature j below threshold t?". Each answer sends the example left or right until it reaches a <b>leaf</b>, which holds the prediction.</p>
        <p>Geometrically, the questions cut feature space into axis-aligned boxes, one per leaf, and the model is constant inside each box:</p>
        <Tex block>{String.raw`f(\mathbf{x}) = \sum_{m=1}^{M} c_m\,\mathbb{1}[\mathbf{x} \in R_m]`}</Tex>
        <p>The stage shows real trees on the 2-D toy; the shading inside each box is the share of orange training points in that leaf.</p>
      </>
    ),
    stage: <DepthMovie start={1} />,
    takeaway: 'A tree = nested threshold questions = constant predictions on boxes.',
  },
  {
    title: 'Measuring how mixed a node is',
    body: (
      <>
        <p>A good split produces children that are purer than the parent. Two standard impurity measures for class proportions p_k:</p>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Gini</b><Tex>{String.raw`G = 1 - \sum_k p_k^2`}</Tex> (two classes: 2p(1 − p)); 0 when pure, 0.5 at a 50/50 mix.</li>
          <li style={def('#2563eb')}><b>Entropy</b><Tex>{String.raw`H = -\sum_k p_k\log_2 p_k`}</Tex>; information gain = parent entropy − weighted child entropy.</li>
          <li style={def('#16a34a')}><b>Regression</b>Variance (squared error) of the targets in the node.</li>
        </ul>
        <p>{`The toy's root node is close to 50/50: Gini ${f3(ROOT_GINI)}.`}</p>
      </>
    ),
    stage: <SplitMovie />,
    takeaway: 'Gini = 1 − Σp², entropy = −Σp log p; lower is purer.',
  },
  {
    title: 'Growing the tree: greedy splitting',
    body: (
      <>
        <p>CART tries every feature and every threshold between consecutive sorted values, and keeps the split with the lowest weighted child impurity:</p>
        <Tex block>{String.raw`\text{score}(j,t) = \frac{n_L}{n}G(L) + \frac{n_R}{n}G(R)`}</Tex>
        <p>{`The stage scans both features at the root. The best threshold on x₁ only gets to ${f3(BEST[0].imp)}; the best on x₂ (at ${BEST[1].t.toFixed(2)}) reaches ${f3(BEST[1].imp)}, so the root splits on x₂.`}</p>
        <p>Then it recurses into each child. It is greedy: each split is the best <i>now</i>, never revised, which is why finding the globally optimal tree (NP-hard) is avoided. Sorting makes each node cost O(d·n log n).</p>
      </>
    ),
    stage: <SplitMovie />,
    takeaway: 'Try every (feature, threshold); keep the lowest weighted impurity; recurse.',
  },
  {
    title: 'Leaves and the staircase boundary',
    body: (
      <>
        <p>A classification leaf predicts the majority class (and the class shares as probabilities); a regression leaf predicts the mean of its targets, the value that minimises squared error.</p>
        <p>Because every cut is parallel to an axis, a diagonal or curved boundary becomes a staircase. A tree needs many boxes to approximate the toy's wave, and a simple diagonal x₁ = x₂ would need many steps too, while a linear model gets it with one line.</p>
      </>
    ),
    stage: <DepthMovie start={2} />,
    takeaway: 'Leaves predict majority/mean; boundaries are axis-aligned staircases.',
  },
  {
    title: 'Stopping a tree from memorising',
    body: (
      <>
        <p>Grown to the end, a tree puts every training point in a pure leaf: 100% training accuracy, including the noise.</p>
        <p>{`On the toy: depth 1 (${D1.leaves} leaves) test accuracy ${pc(D1.test)}; depth 2 ${pc(D2.test)}; depth 4 (${D4.leaves} leaves) ${pc(D4.test)}; fully grown (${D12.leaves} leaves) trains at ${pc(D12.train)} but tests at only ${pc(D12.test)}.`}</p>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Pre-pruning</b><code>max_depth</code>, <code>min_samples_leaf</code>, <code>min_impurity_decrease</code>.</li>
          <li style={def('#2563eb')}><b>Post-pruning</b>Cost-complexity pruning: minimise error + α·(number of leaves), α chosen by CV (<code>ccp_alpha</code>).</li>
        </ul>
      </>
    ),
    stage: <DepthMovie start={3} />,
    takeaway: 'Full trees memorise noise; limit depth/leaf size or prune with ccp_alpha.',
  },
  {
    title: 'What trees are good and bad at',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Good</b>Readable rules, no feature scaling, mixed types, interactions for free, fast prediction.</li>
          <li style={def('#dc2626')}><b>Bad</b>High variance: a small data change can change the root split and the whole tree. Staircase boundaries. No extrapolation.</li>
        </ul>
        <p>The fix for the variance is not a better single tree but many of them: random forests average decorrelated trees, boosting adds small trees in sequence.</p>
      </>
    ),
    stage: <DepthMovie start={3} />,
    takeaway: 'Readable and scale-free but unstable; ensembles fix the variance.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How does a tree choose a split?</dt><dd>It evaluates every feature and threshold and keeps the one with the lowest weighted child impurity (Gini, entropy, or variance).</dd></dl>
        <dl className="lsn-qa"><dt>Gini vs entropy?</dt><dd>Nearly always the same splits; Gini is slightly cheaper (no log).</dd></dl>
        <dl className="lsn-qa"><dt>Why don't trees need feature scaling?</dt><dd>Splits depend only on the order of values, which scaling does not change.</dd></dl>
        <dl className="lsn-qa"><dt>How do you stop overfitting?</dt><dd>Limit depth or leaf size, or cost-complexity prune with α chosen by CV.</dd></dl>
        <dl className="lsn-qa"><dt>Why are single trees unstable?</dt><dd>Greedy top-down splits: a different root split changes every split below it.</dd></dl>
      </>
    ),
    stage: <SplitMovie />,
    takeaway: 'Impurity, greedy split, leaves, staircase, pruning, variance.',
  },
];

export default function LcDecisionTree({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
