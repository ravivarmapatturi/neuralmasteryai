import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DepthMovie, ImportanceMovie, PruneMovie, RegressionMovie, StabilityMovie, TreeStoryMovie } from '../three/learn/TreeStory';
import {
  BEST, BEST_FEAT, BEST_SCAN, CHOSEN, DEPTH_TREES, ENTROPY_SAME, FULL_INFO, IMPORTANCE, MIN_LEAF_INFO, NEW_C, NEW_PATH, PRUNE, PRUNE_BEST,
  REG_BEST, REG_DEPTHS, REG_NEW, REG_ROOT, ROOT, SCAN, STAB, STORY, STORY_NODES, TEST, TRAIN, VAL, entropy, gini, rule2,
} from '../three/learn/treeStoryData';

const f3 = (v: number) => v.toFixed(3), pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['The data', 'Split', 'Customers → points', 'Impurity', 'Best split', 'Grow the tree', 'Depth & overfitting', 'Pruning', 'Predict & check', 'Regression trees', 'Feature importance', 'Strengths & limits'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Decision tree flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [d1, d2, d3, dFull] = DEPTH_TREES;
const nodes = STORY_NODES.length, splits = STORY_NODES.filter((n) => n.left).length, leaves = nodes - splits;
const lastPair = PRUNE[PRUNE.length - 1];
const leaf = NEW_PATH[NEW_PATH.length - 1];
const pRule = NEW_PATH.filter((n) => n.left).map((n) => `${rule2(n)}`).join(', then ');
const tot = IMPORTANCE.raw[0] + IMPORTANCE.raw[1];
const [r1, r2, r3, rFull] = REG_DEPTHS;
const decl = (c: [number, number]) => `${c[0]} leave and ${c[1]} renew`;

const STEPS: LessonStep[] = [
  {
    title: 'What a decision tree is',
    body: (
      <>
        <p className="lsn-definition">A <b>decision tree</b> is a model that predicts by asking a chain of yes/no questions about the features, each of the form "feature ≤ threshold?". The questions are chosen from the training data so that each answer leaves groups that are as one-sided as possible. It works for <b>classification</b> (the answer is a class) and <b>regression</b> (the answer is a number).</p>
        <p><b>In plain words:</b> a flowchart that the computer writes for itself. You start at the top, answer one question at each box, and the last box you reach gives the answer.</p>
        <p>{`Our data: 24 customers of a subscription app. For each we know the logins per week and the number of open support tickets, and whether the customer renewed (green) or left (red).`}</p>
      </>
    ),
    stage: at(0, <TreeStoryMovie phase={0} />),
    takeaway: 'A tree is a learned chain of "feature ≤ threshold?" questions that ends in an answer.',
  },
  {
    title: 'Split the customers before training',
    body: (
      <>
        <p>{`Before learning anything, the 24 customers are divided: ${TRAIN.length} for training (the only ones the tree may look at), ${VAL.length} for validation (to choose settings such as the depth) and ${TEST.length} for test (looked at once, at the very end).`}</p>
        <p>Unlike distance-based models, a tree needs no feature scaling: each question looks at one feature alone, so only the order of the values matters, not their units.</p>
      </>
    ),
    stage: at(1, <TreeStoryMovie phase={1} />),
    takeaway: 'Split first. Trees need no scaling because each question uses one feature at a time.',
  },
  {
    title: 'Customers become points',
    body: (
      <>
        <p>Each training customer becomes a point: logins per week along the bottom, open tickets up the side, coloured by whether they renewed. A tree will cut this plane with vertical and horizontal lines only, because every question mentions a single feature.</p>
        <p>{`In the training set ${ROOT.c[1]} of ${ROOT.n} customers renewed and ${ROOT.c[0]} left. The pattern is rough rather than clean: busy customers with few tickets tend to renew, but a few do not. Real data is like that, and it is what makes the choice of depth matter later.`}</p>
      </>
    ),
    stage: at(2, <TreeStoryMovie phase={2} />),
    takeaway: 'Every example is a point; the tree will cut the plane with axis-parallel lines.',
  },
  {
    title: 'How mixed is a group? Gini and entropy',
    body: (
      <>
        <p>A good question sends renewers one way and leavers the other. To score that we need a number for "how mixed is this group". With p the share who renew, the two standard choices are:</p>
        <Tex block>{String.raw`\text{Gini}=1-p^2-(1-p)^2\qquad\qquad \text{entropy}=-p\log_2 p-(1-p)\log_2(1-p)`}</Tex>
        <p>{`Both are 0 for a pure group and largest for a 50/50 mix (Gini 0.5, entropy 1). Our root holds ${decl(ROOT.c)}, so p = ${ROOT.c[1]}/${ROOT.n}: Gini = ${f3(ROOT.gini)} and entropy = ${f3(ROOT.ent)}.`}</p>
        <p>A split is scored by the size-weighted average impurity of its two children. The drop from the parent's impurity is the <b>information gain</b> (impurity decrease). {ENTROPY_SAME ? 'On this data Gini and entropy build exactly the same tree.' : 'On this data the two criteria build slightly different trees.'}</p>
      </>
    ),
    stage: at(3, <TreeStoryMovie phase={3} />),
    takeaway: 'Gini and entropy are 0 for a pure group; a split is judged by the weighted impurity of its children.',
  },
  {
    title: 'Finding the best question: try every threshold',
    body: (
      <>
        <p>The tree builder (CART) is a plain exhaustive search. For each feature it sorts the values and tries a threshold halfway between each pair of neighbours, splits the group in two, and computes the weighted Gini of the result. {`That is ${SCAN[0].length} candidates on logins and ${SCAN[1].length} on tickets.`}</p>
        <Tex block>{String.raw`\text{weighted Gini}=\frac{n_{\text{left}}}{n}\,G_{\text{left}}+\frac{n_{\text{right}}}{n}\,G_{\text{right}}`}</Tex>
        <p>{`Watch the readout and the small chart. The best logins threshold is ${BEST_SCAN[0].th} (weighted Gini ${f3(BEST_SCAN[0].wGini)}); the best tickets threshold is ${BEST_SCAN[1].th} (${f3(BEST_SCAN[1].wGini)}). The winner is "${rule2(STORY)}": it takes the impurity from ${f3(ROOT.gini)} down to ${f3(BEST.wGini)}, a gain of ${f3(BEST.gainGini)}. The left side holds ${decl(BEST.cl)}; the right side ${decl(BEST.cr)}.`}</p>
        <p>The search is <b>greedy</b>: it picks the best question right now, without looking ahead.</p>
      </>
    ),
    stage: at(4, <TreeStoryMovie phase={4} />),
    takeaway: 'Try every feature and every midpoint threshold; keep the lowest weighted impurity.',
  },
  {
    title: 'Split again and again: boxes and a tree',
    body: (
      <>
        <p>Now repeat the same search inside each child, using only the customers that reached it. Every split adds one line to the plot and one node to the tree, so the two views grow together: the plot is cut into rectangles, one per leaf, each coloured with its majority class.</p>
        <p>{`Growth stops at a node when it is pure (one class only) or cannot be split further. Letting it run, the tree ends with ${nodes} nodes: ${splits} questions and ${leaves} leaves, at a depth of ${FULL_INFO.depth}. It classifies ${pct(FULL_INFO.train)} of the training customers correctly.`}</p>
        <p>The other common <b>stopping rules</b> are a maximum depth, a minimum number of customers in a leaf, a minimum number to attempt a split, and a minimum gain. Without them a tree can keep cutting until every training point has its own box.</p>
      </>
    ),
    stage: at(5, <TreeStoryMovie phase={5} />),
    takeaway: 'Recursive splitting: each node repeats the search on its own subset; leaves are boxes.',
  },
  {
    title: 'The depth knob and overfitting',
    body: (
      <>
        <p>The most important knob is the maximum depth. Switch it on the stage and watch the three bars.</p>
        <ul>
          <li>{`Depth 1 (${d1.leaves} leaves): too simple, ${pct(d1.train)} train, ${pct(d1.val)} validation.`}</li>
          <li>{`Depth 2 (${d2.leaves} leaves): ${pct(d2.train)} train, ${pct(d2.val)} validation, ${pct(d2.test)} test.`}</li>
          <li>{`Depth 3 (${d3.leaves} leaves): ${pct(d3.train)} train but ${pct(d3.val)} validation, ${pct(d3.test)} test.`}</li>
          <li>{`Fully grown (${dFull.leaves} leaves): ${pct(dFull.train)} train, ${pct(dFull.val)} validation, ${pct(dFull.test)} test.`}</li>
        </ul>
        <p>{`Training accuracy only ever goes up with depth. Validation peaks at depth ${CHOSEN.label} (${pct(CHOSEN.val)}) and then falls: the deeper trees carve tiny boxes around single odd customers, which is memorising noise. That is overfitting: low bias, high variance. The gap between the training and validation bars is the symptom. We keep depth ${CHOSEN.label}.`}</p>
        <p>{`Another stopping rule works similarly: requiring at least 3 customers per leaf gives ${MIN_LEAF_INFO.leaves} leaves and ${pct(MIN_LEAF_INFO.val)} validation accuracy here. With only ${VAL.length} validation customers these numbers are coarse; real projects use cross-validation.`}</p>
      </>
    ),
    stage: at(6, <DepthMovie />),
    takeaway: 'Deeper trees fit the training set better and new data worse; choose depth on validation.',
  },
  {
    title: 'Pruning: grow big, then cut back',
    body: (
      <>
        <p>Instead of stopping early, you can grow the full tree and cut branches afterwards. <b>Cost-complexity pruning</b> minimises a penalised error: the training error plus α for every leaf.</p>
        <Tex block>{String.raw`R_\alpha(T)=\text{error}(T)+\alpha\,\lvert\text{leaves}(T)\rvert`}</Tex>
        <p>{`With α = 0 you keep the full ${PRUNE[0].leaves}-leaf tree. As α grows, the branch whose removal costs the least extra training error per leaf saved is cut first. For our tree the sequence is ${PRUNE.map((p) => `${p.leaves} leaves at α = ${p.alpha.toFixed(3)}`).join('; ')}. Choose α on validation: here ${PRUNE_BEST.leaves} leaves gives the best validation accuracy (${pct(PRUNE_BEST.val)}), and every α larger than ${lastPair.alpha.toFixed(3)} collapses the tree to its root.`}</p>
      </>
    ),
    stage: at(7, <PruneMovie />),
    takeaway: 'Pruning removes the branches that buy the least training accuracy per leaf; pick α on validation.',
  },
  {
    title: 'Predict a new customer, then check',
    body: (
      <>
        <p>{`To predict, drop the customer into the root and follow the answers. A new customer with ${NEW_C.logins} logins per week and ${NEW_C.tickets} open tickets goes through "${pRule}" and lands in a leaf that holds ${decl(leaf.c)}. The leaf predicts its majority class: ${leaf.pred ? 'renew' : 'leave'}. A leaf can also report the class shares as a probability (here ${leaf.c[1]}/${leaf.n} renew), though from so few customers it is a rough estimate.`}</p>
        <p>{`Then the held-out customers fly in. The depth-${CHOSEN.depth} tree gets ${Math.round(CHOSEN.val * VAL.length)} of ${VAL.length} validation and ${Math.round(CHOSEN.test * TEST.length)} of ${TEST.length} test customers right.`}</p>
        <p>Prediction is cheap: one comparison per level, so the cost grows with the depth, not with the size of the training set.</p>
      </>
    ),
    stage: at(8, <TreeStoryMovie phase={6} />),
    takeaway: 'Predict by walking from the root to a leaf; the leaf holds the answer.',
  },
  {
    title: 'Regression trees: the leaf is an average',
    body: (
      <>
        <p>For a number, the tree is built the same way, with two changes: the impurity is the <b>variance</b> (mean squared error around the group mean), and a leaf predicts the <b>mean</b> of its training targets.</p>
        <Tex block>{String.raw`\text{score}=\frac{1}{n}\Big(\sum_{\text{left}}(y-\bar y_L)^2+\sum_{\text{right}}(y-\bar y_R)^2\Big)`}</Tex>
        <p>{`Take the house prices from the linear-regression lesson (size in m², price in lakh). The ${REG_ROOT.n} training houses have mean ${REG_ROOT.mean.toFixed(1)} and variance ${REG_ROOT.mse.toFixed(1)}. The best first question is "size ≤ ${REG_BEST.th}": the weighted variance drops to ${REG_BEST.w.toFixed(1)}. More depth gives a staircase: ${r1.leaves.length} steps at depth 1 (test MSE ${r1.test.toFixed(1)}), ${r2.leaves.length} at depth 2 (${r2.test.toFixed(1)}), ${r3.leaves.length} at depth 3 (${r3.test.toFixed(1)}), and one step per house when fully grown (training MSE ${rFull.train.toFixed(1)}, validation ${rFull.val.toFixed(1)}).`}</p>
        <p>{`A 120 m² house is predicted at ${REG_NEW.pred.toFixed(1)} lakh by the depth-2 tree. A regression tree can never predict outside the range of prices it has seen, and it is flat inside each step.`}</p>
      </>
    ),
    stage: at(9, <RegressionMovie />),
    takeaway: 'Regression tree: split by variance reduction, leaf = mean; the fit is a staircase.',
  },
  {
    title: 'Which feature matters? Impurity-based importance',
    body: (
      <>
        <p>A tree tells you which features it relied on. Every split reduces impurity by (parent size × parent impurity − the same for both children), and a feature's importance is the sum of those drops over all splits that use it, divided by the total.</p>
        <p>{`In the full tree there are ${splits} splits. Logins account for ${pct(IMPORTANCE.share[0])} of the total decrease and tickets for ${pct(IMPORTANCE.share[1])}. Notice that the root split on ${FSHORT_NAME(BEST_FEAT)} carries only ${pct(IMPORTANCE.rootShare)} of the total: the splits lower down, on small groups, add up to more.`}</p>
        <p>One caution: impurity importance favours features with many distinct values and is computed on the training data. Permutation importance on validation data is a safer check.</p>
      </>
    ),
    stage: at(10, <ImportanceMovie />),
    takeaway: 'Importance = total weighted impurity decrease per feature (computed on training data).',
  },
  {
    title: 'Strengths, limits and interview questions',
    body: (
      <>
        <ul>
          <li><b>Strengths</b>: readable rules; no scaling; mixed numeric and category features; captures interactions and non-linear patterns; fast prediction.</li>
          <li><b>Limits</b>: only axis-aligned cuts, so a slanted border becomes a staircase; no extrapolation; and unstable.</li>
        </ul>
        <p>{`Instability is easy to see. Remove a single training customer (${STAB.removed.logins} logins, ${STAB.removed.tickets} tickets) and the depth-2 tree's first question changes from "${rule2(STAB.base)}" to "${rule2(STAB.other)}". Dropping any one of the ${STAB.n} customers changes the boxes of the depth-2 tree in ${STAB.anyChanged} of ${STAB.n} cases. That variance is exactly what random forests (average many trees) and boosting (add trees that fix errors) were invented to reduce.`}</p>
        <dl className="lsn-qa"><dt>Gini or entropy?</dt><dd>They almost always pick the same splits. Gini is slightly cheaper because it needs no logarithm.</dd></dl>
        <dl className="lsn-qa"><dt>Why does a deep tree overfit?</dt><dd>It can keep splitting until each training point sits alone, so it memorises noise: training accuracy 100%, validation lower. Limit the depth, require a minimum leaf size, or prune.</dd></dl>
        <dl className="lsn-qa"><dt>Do trees need scaling or one-hot encoding?</dt><dd>No scaling, since splits depend only on order. Many libraries still need numeric input, so categories are encoded.</dd></dl>
        <dl className="lsn-qa"><dt>How does a tree handle a regression target?</dt><dd>It splits on variance reduction and predicts the mean of each leaf.</dd></dl>
      </>
    ),
    stage: at(11, <StabilityMovie />),
    takeaway: 'Readable and scale-free, but axis-aligned and unstable: small data changes can rebuild the tree.',
  },
];
function FSHORT_NAME(f: 0 | 1) { return f === 0 ? 'logins' : 'tickets'; }
void gini; void entropy; void tot;

export default function LcDecisionTree({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
