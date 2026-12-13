import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ListingsMovie } from '../three/learn/LogisticHouse3D';
import { DepthMovie, RegionMovie, SweepMovie, TreeMovie } from '../three/learn/TreeHouse3D';
import { BEST_ROOT, ROOT, TREES } from '../three/learn/treeHouses';
import { ACC1 } from '../three/learn/logisticHouses';

const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['The question', 'A tree of questions', 'Impurity', 'Best split', 'Regions', 'Depth & overfitting', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Decision tree flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [d1, d2, d3] = TREES;
const left = BEST_ROOT.left, right = BEST_ROOT.right;
const cnt = (ls: typeof left) => `${ls.filter((l) => l.fast).length} fast, ${ls.filter((l) => !l.fast).length} slow`;

const STEPS: LessonStep[] = [
  {
    title: 'What a decision tree is',
    body: (
      <>
        <p className="lsn-definition"><b>A decision tree</b> is a supervised learning model that predicts a label by asking a sequence of yes/no questions about the features, each of the form "feature ≤ threshold?", learned from data by repeatedly choosing the split that makes the resulting groups purest. It works for classification and regression.</p>
        <p><b>In plain words:</b> a flowchart the computer writes for itself. Each question sends a house left or right until it reaches an answer.</p>
        <p>We keep the same 20 listings as in logistic regression: did the house sell within 30 days? This time the model may use two features, the <b>price gap</b> and the <b>size</b>, and it learns from the same 12 training houses.</p>
      </>
    ),
    stage: at(0, <ListingsMovie />),
    takeaway: 'A tree = learned yes/no questions; each leaf holds a prediction.',
  },
  {
    title: 'A tree of questions',
    body: (
      <>
        <p>Here is the tree learned with a maximum depth of 2. Start at the top, the <b>root node</b>. Each <b>internal node</b> asks one question about one feature; "yes" goes left, "no" goes right. A <b>leaf node</b> gives the prediction: the majority label of the training houses that ended there.</p>
        <p>Every node also shows how many training houses reach it and how mixed they are (the Gini number, next step). Change the depth to see the tree grow.</p>
      </>
    ),
    stage: at(1, <TreeMovie depth={2} pick />),
    takeaway: 'Root → internal nodes (questions) → leaves (answers). Depth = number of questions on the longest path.',
  },
  {
    title: 'How mixed is a group? Gini impurity',
    body: (
      <>
        <p>A good question splits the houses into groups that are each mostly one label. We need a number for "mixed". The <b>Gini impurity</b> of a group with a fraction p of fast sales is:</p>
        <Tex block>{String.raw`G = 1 - p^2 - (1-p)^2`}</Tex>
        <p>{`It is 0 for a pure group and 0.5 for a 50/50 mix. Our root has ${ROOT.fast} fast and ${ROOT.slow} slow training houses, so G = ${ROOT.gini.toFixed(3)}. The other common choice is `}<b>entropy</b>{`, −Σ p log₂ p; it almost always picks the same splits.`}</p>
        <p>The quality of a split is the size-weighted average impurity of its two children. The drop from the parent is the <b>information gain</b>.</p>
      </>
    ),
    stage: at(2, <SweepMovie />),
    takeaway: 'Gini = chance two random houses from the group disagree; 0 is pure.',
  },
  {
    title: 'Choose the best question',
    body: (
      <>
        <p>To find the root question, the algorithm (CART) tries every feature and every threshold halfway between two neighbouring values, and keeps the split with the lowest weighted Gini. The stage sweeps the price-gap thresholds.</p>
        <p>{`The winner: "price gap ≤ ${BEST_ROOT.th.toFixed(2)} L?". Yes: ${cnt(left)}. No: ${cnt(right)}. Weighted Gini falls from ${ROOT.gini.toFixed(3)} to ${BEST_ROOT.g.toFixed(3)}.`}</p>
        <p>Then it repeats the same search inside each child, using only the houses that reached it. This is <b>greedy</b>: each split is the best right now, with no look-ahead, so the final tree is not guaranteed to be the best possible tree.</p>
      </>
    ),
    stage: at(3, <SweepMovie />),
    takeaway: 'Try every feature × threshold, keep the lowest weighted impurity, recurse.',
  },
  {
    title: 'What the tree draws: boxes',
    body: (
      <>
        <p>Every question is "one feature ≤ threshold", so every border it draws is a straight vertical or horizontal line. The tree splits the feature plane into rectangles, one per leaf, each coloured with its prediction.</p>
        <p>{`At depth 1 there is a single cut on price gap. At depth 3 the tree has ${d3.leaves} boxes, some of them around a single training house. Compare with logistic regression, which drew one slanted line.`}</p>
        <p>Because only the order of values matters, trees need no feature scaling and handle mixed units without fuss.</p>
      </>
    ),
    stage: at(4, <RegionMovie />),
    takeaway: 'Axis-aligned cuts → a staircase of boxes; no scaling needed.',
  },
  {
    title: 'Too deep: overfitting',
    body: (
      <>
        <p>{`Let the tree grow and it keeps splitting until every leaf is pure. At depth 3 it gets ${pct(d3.train)} of the training houses right, but only ${pct(d3.val)} of validation and ${pct(d3.test)} of test houses. At depth 1: ${pct(d1.train)} train, ${pct(d1.val)} validation, ${pct(d1.test)} test. Depth 2 is worse on new houses still (${pct(d2.val)} validation).`}</p>
        <p>The deep tree memorised noise: the one overpriced house that sold fast got its own box. That is <b>overfitting</b>: low bias, high variance. Small changes to the training data can change the whole tree.</p>
        <p>The fix is to limit growth and choose the limit on the validation set: <b>max_depth</b>, <b>min_samples_leaf</b>, <b>min_impurity_decrease</b>, or grow fully and then <b>prune</b> back (cost-complexity pruning, ccp_alpha in scikit-learn). Here validation accuracy ties at depths 1 and 3, so we keep the simpler tree, depth 1; the test score then confirms it (the depth-3 tree drops to {pct(d3.test)}).</p>
      </>
    ),
    stage: at(5, <DepthMovie />),
    takeaway: 'Deeper = fits training data better and new data worse; pick depth on validation.',
  },
  {
    title: 'Recap, and when to use a tree',
    body: (
      <>
        <p>{`Data → a question at each node → Gini decides the question → boxes in feature space → limit depth with the validation set. On this tiny dataset, the depth-1 tree and logistic regression both reach ${pct(ACC1.test)} test accuracy.`}</p>
        <ul>
          <li><b>Good at:</b> readable rules, mixed feature types, no scaling, interactions between features, non-linear boundaries.</li>
          <li><b>Bad at:</b> high variance, staircase boundaries for smooth or slanted borders, no extrapolation.</li>
          <li><b>Next:</b> average many trees to cut variance (random forest) or add trees that fix each other's errors (gradient boosting).</li>
        </ul>
        <dl className="lsn-qa"><dt>Gini or entropy?</dt><dd>Nearly always the same splits; Gini is slightly faster (no logarithm).</dd></dl>
        <dl className="lsn-qa"><dt>Regression trees?</dt><dd>Same algorithm; split by the drop in variance (MSE); a leaf predicts the mean of its training labels.</dd></dl>
      </>
    ),
    stage: at(6, <TreeMovie depth={1} />),
    takeaway: 'Greedy Gini splits, axis-aligned boxes, depth limited by validation.',
  },
];

export default function LcDecisionTree({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
