import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CurseMovie, KnnMovie } from '../three/learn/KnnScenes';
import { CURSE, KNN_RES } from '../three/learn/ml1Math';
import { f2, pc } from '../three/learn/ml1Plot';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const R = (k: number) => KNN_RES.find((r) => r.k === k)!;

const STEPS: LessonStep[] = [
  {
    title: 'The algorithm',
    body: (
      <>
        <p className="lsn-definition"><b>K-nearest neighbors (KNN)</b> predicts a new point's label from the k most similar training points: the majority class for classification or the average value for regression, using a distance measure such as Euclidean.</p>
        <p>k-nearest neighbours has no training step: it stores the data. To predict at a query point:</p>
        <ol className="lsn-steps">
          <li>Compute the distance from the query to every training point.</li>
          <li>Take the k closest.</li>
          <li>Classification: majority vote (the vote fraction is a probability). Regression: average their targets.</li>
        </ol>
        <Tex block>{String.raw`\hat P(y = c\mid\mathbf{x}) = \frac{1}{k}\sum_{i \in N_k(\mathbf{x})} \mathbb{1}[y_i = c]`}</Tex>
        <p>The stage draws the query's neighbours one at a time, then shades the whole plane by the vote fraction.</p>
      </>
    ),
    stage: <KnnMovie start={1} />,
    takeaway: 'Store the data; predict by a vote (or average) of the k nearest points.',
  },
  {
    title: 'Why it works: at most twice the best error',
    body: (
      <>
        <p>With infinite data, the nearest neighbour of a query is essentially at the query, so its label is a fresh draw from the same class probabilities. Cover and Hart (1967) showed the resulting 1-NN error is at most twice the <b>Bayes error</b> (the error of the best possible classifier):</p>
        <Tex block>{String.raw`R^* \;\le\; R_{1\text{NN}} \;\le\; 2R^*(1 - R^*)\quad\text{(two classes)}`}</Tex>
        <p>As k grows with n (k → ∞, k/n → 0), k-NN's error converges to the Bayes error itself. It is one of the few methods that is consistent for any distribution.</p>
      </>
    ),
    stage: <KnnMovie start={0} />,
    takeaway: '1-NN ≤ 2 × Bayes error asymptotically; k-NN is consistent.',
  },
  {
    title: 'Choosing k',
    body: (
      <>
        <p>k sets the bias-variance trade-off. Small k follows every noisy label; large k averages over a wide area and blurs the true boundary.</p>
        <p>{`On the toy (80 training points, 10% flipped labels): k = 1 scores ${pc(R(1).train)} on training data (it memorised it) but ${pc(R(1).test)} on 600 test points. k = 5 gives ${pc(R(5).test)}, k = 15 ${pc(R(15).test)} and k = 45 drops to ${pc(R(45).test)}.`}</p>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Pick k by cross-validation</b>Odd k avoids ties for two classes.</li>
          <li style={def('#2563eb')}><b>Distance weighting</b><code>weights="distance"</code> lets closer neighbours count more.</li>
        </ul>
      </>
    ),
    stage: <KnnMovie start={0} />,
    takeaway: 'Small k = high variance, large k = high bias; pick by CV.',
  },
  {
    title: 'What "near" means',
    body: (
      <>
        <p>Everything depends on the distance. Euclidean is the default; Manhattan (L1) is more robust to single large differences; cosine suits text and embeddings.</p>
        <p><b>Scale the features.</b> If income is in rupees and age in years, income differences dominate every distance and age is ignored. Standardise first, and drop irrelevant features: each useless feature adds noise to every distance.</p>
        <Tex block>{String.raw`d(\mathbf{x},\mathbf{x}') = \Big(\sum_j |x_j - x'_j|^p\Big)^{1/p}`}</Tex>
      </>
    ),
    stage: <KnnMovie start={2} />,
    takeaway: 'Distance choice + scaling decide what k-NN can see.',
  },
  {
    title: 'Why it breaks in high dimensions',
    body: (
      <>
        <p>In high dimensions, distances concentrate: the nearest and the farthest point end up almost the same distance away, so "nearest" stops meaning "similar".</p>
        <p>{`The stage measures it on 300 uniform random points: the gap (farthest − nearest) / nearest is ${f2(CURSE[0].contrast)} in 2-D, ${f2(CURSE[1].contrast)} in 10-D, ${f2(CURSE[2].contrast)} in 100-D and ${f2(CURSE[3].contrast)} in 1000-D.`}</p>
        <p>Real data often lives on a low-dimensional surface, which is why k-NN on good embeddings still works; on raw high-dimensional features it usually does not. Reduce dimension (PCA, learned embeddings) first.</p>
      </>
    ),
    stage: <CurseMovie />,
    takeaway: 'Distances concentrate as d grows; use embeddings or reduce dimension.',
  },
  {
    title: 'Making neighbour search fast',
    body: (
      <>
        <p>Brute force costs O(nd) per query. Indexes trade build time for faster queries:</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>KD-tree / ball tree</b>Exact; fast in low dimensions (below about 20), degrade to brute force in high ones.</li>
          <li style={def('#7c3aed')}><b>Approximate NN</b>HNSW graphs, IVF, product quantisation (FAISS): sub-linear search over millions of vectors, at a small recall cost. This is the vector search inside RAG systems.</li>
        </ul>
      </>
    ),
    stage: <KnnMovie start={1} />,
    takeaway: 'KD/ball trees for low d; HNSW/FAISS approximate search at scale.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is the training cost of k-NN?</dt><dd>None beyond storing (and optionally indexing) the data; all the cost is at prediction time.</dd></dl>
        <dl className="lsn-qa"><dt>How does k affect bias and variance?</dt><dd>Small k: low bias, high variance; large k: high bias, low variance.</dd></dl>
        <dl className="lsn-qa"><dt>Why must features be scaled?</dt><dd>Distance sums over features, so large-scale features dominate it.</dd></dl>
        <dl className="lsn-qa"><dt>Why does k-NN struggle in high dimensions?</dt><dd>Distances concentrate: nearest and farthest neighbours become almost equally far.</dd></dl>
        <dl className="lsn-qa"><dt>How is nearest-neighbour search scaled to millions of points?</dt><dd>Approximate indexes such as HNSW or IVF-PQ (FAISS).</dd></dl>
      </>
    ),
    stage: <CurseMovie />,
    takeaway: 'Lazy learner, k trade-off, scaling, curse of dimensionality, ANN.',
  },
];

export default function LcKNearestNeighbors({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
