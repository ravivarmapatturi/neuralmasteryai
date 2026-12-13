import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BinMovie, LeafMovie } from '../three/learn/XgbHouse3D';
import { LEAF, leafValues, SPLITS } from '../three/learn/xgbHouses';

const f2 = (v: number) => v.toFixed(2);
const FLOW = ['Why new libraries', 'XGBoost: regularised leaves', 'LightGBM: histograms', 'CatBoost: categories', 'Choosing one'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Boosting libraries flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const v0 = leafValues(0), v5 = leafValues(5);
const ex = SPLITS[0], b16 = SPLITS[2], b8 = SPLITS[3];

const STEPS: LessonStep[] = [
  {
    title: 'Why XGBoost, LightGBM and CatBoost exist',
    body: (
      <>
        <p className="lsn-definition"><b>XGBoost, LightGBM and CatBoost</b> are production implementations of gradient-boosted decision trees. They keep the boosting loop from the last chapter and add regularisation, much faster split finding and better handling of categorical features, which makes them the default first choice for tabular data.</p>
        <p>Plain gradient boosting has two practical problems. Leaf values computed from a handful of examples overreact to noise, and trying every possible split point is slow on millions of rows. Each library fixes these in its own way, and we can watch two of the fixes on our own data.</p>
        <p>{`Round 1 of the house booster split at ${LEAF.th} m². Its leaves hold ${LEAF.nL} and ${LEAF.nR} houses, and plain boosting sets them to the average error: ${f2(v0.left)} and +${f2(v0.right)}.`}</p>
      </>
    ),
    stage: at(0, <LeafMovie start={0} />),
    takeaway: 'Same boosting loop; better regularisation, speed and categorical handling.',
  },
  {
    title: 'XGBoost: leaf values with a brake',
    body: (
      <>
        <p>XGBoost writes the loss with a penalty on the leaf values and solves for the best value of each leaf exactly. For squared error it comes out as:</p>
        <Tex block>{String.raw`w_{\text{leaf}} = \frac{\sum_{i \in \text{leaf}} g_i}{\text{count} + \lambda}`}</Tex>
        <p>{`The sum of the errors divided by the count plus λ. With λ = 0 it is the plain average. Pick λ on the stage: at λ = 5 the leaves shrink to ${f2(v5.left)} and +${f2(v5.right)}. A leaf with few examples is shrunk more, because λ is large compared with its count: exactly the leaves we trust least.`}</p>
        <p>XGBoost also uses second derivatives (the Hessian) of the loss, so the same formula works for log loss, and it prunes splits whose gain does not exceed γ.</p>
      </>
    ),
    stage: at(1, <LeafMovie start={5} />),
    takeaway: 'Leaf = Σ errors ÷ (count + λ): small leaves get shrunk.',
  },
  {
    title: 'LightGBM: try bins, not every value',
    body: (
      <>
        <p>{`To split on size, a tree normally tries a threshold between every pair of distinct values. On the 140 training listings that is ${ex.candidates} candidates for one feature, and real datasets have millions of rows and hundreds of features.`}</p>
        <p>{`LightGBM first sorts each feature into a small number of `}<b>bins</b>{` (a histogram) and only tries the bin edges. With 16 bins: ${b16.candidates} candidates instead of ${ex.candidates}, and the best split it finds has the same impurity (${b16.g.toFixed(4)} vs ${ex.g.toFixed(4)}). With only 8 bins it is slightly worse (${b8.g.toFixed(4)}). The default is 255 bins.`}</p>
        <p>LightGBM also grows trees <b>leaf-wise</b> (always split the leaf with the biggest gain) instead of level by level, which is faster but can overfit small data; limit it with <code>num_leaves</code>.</p>
      </>
    ),
    stage: at(2, <BinMovie start={0} />),
    takeaway: 'Histogram binning: far fewer split candidates, almost the same splits.',
  },
  {
    title: 'CatBoost: categories without leaking the label',
    body: (
      <>
        <p>Suppose each house also had a neighbourhood name. Trees need numbers, and a popular trick is <b>target encoding</b>: replace each neighbourhood by the average price of its houses. Done naively, each house's own price leaks into its feature, and the model learns a shortcut that fails on new houses.</p>
        <p>CatBoost uses <b>ordered target statistics</b>: it shuffles the rows and encodes each row using only the rows <i>before</i> it, so a house never sees its own label. It also builds symmetric (oblivious) trees, which are fast to evaluate and hard to overfit.</p>
      </>
    ),
    stage: at(3, <BinMovie start={16} />),
    takeaway: 'CatBoost: target-encode categories using only earlier rows.',
  },
  {
    title: 'Choosing one',
    body: (
      <>
        <ul>
          <li><b>XGBoost</b>: mature, accurate, everywhere; a safe default.</li>
          <li><b>LightGBM</b>: fastest on large data; watch <code>num_leaves</code> on small datasets.</li>
          <li><b>CatBoost</b>: best when there are many categorical columns; good results with little tuning.</li>
        </ul>
        <p>All three share the knobs from the boosting chapter: learning rate, number of trees with early stopping, tree depth or leaves, and row/column subsampling. On most tabular problems the differences between them are smaller than the gains from good features and validation.</p>
        <dl className="lsn-qa"><dt>What does λ do in XGBoost?</dt><dd>It adds to the denominator of every leaf value, shrinking leaves built from few examples.</dd></dl>
        <dl className="lsn-qa"><dt>Why is LightGBM fast?</dt><dd>Histogram binning (few split candidates), leaf-wise growth, and sampling tricks (GOSS, feature bundling).</dd></dl>
        <dl className="lsn-qa"><dt>What problem does CatBoost's ordered encoding solve?</dt><dd>Target leakage: a row's own label leaking into its encoded category.</dd></dl>
      </>
    ),
    stage: at(4, <LeafMovie start={20} />),
    takeaway: 'XGBoost: safe default. LightGBM: speed. CatBoost: categories.',
  },
];

export default function LcXgboostLightgbmCatboost({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
