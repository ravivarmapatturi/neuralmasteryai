import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { KErrMovie, LineMovie, ScaleMovie } from '../three/learn/KnnHouse3D';
import { BY_K, predict, QUERY, SCALE, SCALE_CMP } from '../three/learn/knnHouses';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const FLOW = ['Ask the neighbours', 'How many: k', 'Choosing k', 'Units matter', 'Costs and uses'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="k-NN flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const byK = (k: number) => BY_K.find((b) => b.k === k)!;
const sc = (m: string) => SCALE_CMP.find((s) => s.m === m)!.val3;

const STEPS: LessonStep[] = [
  {
    title: 'What k-nearest neighbours is',
    body: (
      <>
        <p className="lsn-definition"><b>k-nearest neighbours (k-NN)</b> predicts for a new example by finding the k most similar training examples, by a distance measure, and averaging their labels (regression) or taking a majority vote (classification). It learns no weights: the training data itself is the model.</p>
        <p><b>In plain words:</b> to price a house, look at the houses most like it that already sold.</p>
        <p>{`A new house comes in: ${QUERY.size} m², price unknown (we secretly know it sold for ₹${QUERY.price} L). With k = 3, find the 3 training houses closest in size and average their prices: ₹${f1(predict(QUERY, 3))} L.`}</p>
        <p>There is no training step at all, just storing the houses. All the work happens when a question arrives. That is why k-NN is called a <b>lazy</b> learner.</p>
      </>
    ),
    stage: at(0, <LineMovie start={3} />),
    takeaway: 'k-NN: find the k most similar known examples and average them.',
  },
  {
    title: 'How many neighbours?',
    body: (
      <>
        <p>Try k on the stage:</p>
        <ul>
          <li>{`k = 1: copy the single nearest house, ₹${f1(predict(QUERY, 1))} L. One odd house can throw the answer off.`}</li>
          <li>{`k = 3: average three, ₹${f1(predict(QUERY, 3))} L. Steadier.`}</li>
          <li>{`k = 9: every training house is a "neighbour", so the answer is just the average price, ₹${f1(predict(QUERY, 9))} L, whatever the size.`}</li>
        </ul>
        <p>Small k follows every wiggle of the data (high variance, overfitting); large k smooths everything away (high bias, underfitting). The same trade-off as the polynomial degree in the supervised-learning chapter.</p>
      </>
    ),
    stage: at(1, <LineMovie start={1} />),
    takeaway: 'Small k: noisy. Large k: everything averaged away.',
  },
  {
    title: 'Choose k on validation data',
    body: (
      <>
        <p>{`Score each k on the 3 validation houses: k = 1 gives ₹${f2(byK(1).val)} L, k = 2 gives ₹${f2(byK(2).val)} L, k = 3 ₹${f2(byK(3).val)} L, k = 5 ₹${f2(byK(5).val)} L, and k = 9 ₹${f2(byK(9).val)} L.`}</p>
        <p>Here k = 2 wins. With only 3 validation houses the ranking is shaky; on real data use cross-validation, and odd k for two-class votes to avoid ties. Weighting closer neighbours more (<code>weights="distance"</code>) is a common refinement.</p>
      </>
    ),
    stage: at(2, <KErrMovie />),
    takeaway: 'Pick k by validation or cross-validation.',
  },
  {
    title: 'Distance depends on units: scale first',
    body: (
      <>
        <p>Now measure similarity with two features, size and bedrooms. Distance is straight-line distance in that plane. But in raw units, 1 m² counts the same as 1 bedroom, and size spreads over 135 m² while bedrooms spread over 4. Bedrooms barely move the distance at all.</p>
        <p>{`The stage draws the raw plane to scale: bedrooms is squashed into a thin strip, and the 3 nearest houses are the same as by size alone. Validation error with k = 3: ₹${f2(sc('raw'))} L, identical to size alone (₹${f2(sc('size'))} L).`}</p>
        <p>{`Switch to standardized units (each feature divided by its spread): now a bedroom counts about as much as ${f1(SCALE.ss / SCALE.sb)} m², the neighbours change, and validation error drops to ₹${f2(sc('scaled'))} L.`}</p>
        <p>Any distance-based method, k-NN, k-means, SVMs with RBF kernels, needs features on comparable scales.</p>
      </>
    ),
    stage: at(3, <ScaleMovie start="raw" />),
    takeaway: 'Unscaled features: the one with the biggest numbers decides the distance.',
  },
  {
    title: 'Costs, the curse of dimensionality, and real uses',
    body: (
      <>
        <ul>
          <li><b>Training</b> is free; <b>predicting</b> compares the query with every stored example, O(n·d) per query. Trees (KD-tree, ball tree) help in low dimensions; approximate nearest-neighbour indexes (HNSW, IVF) make it work at scale.</li>
          <li>In many dimensions, all points end up nearly the same distance apart, so "nearest" stops meaning much: the <b>curse of dimensionality</b>. Reduce dimensions or learn embeddings first.</li>
          <li>Where it shines: recommendations ("users like you"), semantic search and RAG retrieval (nearest embeddings), and as a quick, honest baseline.</li>
        </ul>
        <dl className="lsn-qa"><dt>Why is k-NN called lazy?</dt><dd>It does no work at training time; all computation happens at prediction time.</dd></dl>
        <dl className="lsn-qa"><dt>How does k affect bias and variance?</dt><dd>Small k: low bias, high variance. Large k: high bias, low variance.</dd></dl>
        <dl className="lsn-qa"><dt>Why scale features?</dt><dd>Distance adds up raw differences, so the feature with the largest units dominates.</dd></dl>
      </>
    ),
    stage: at(4, <ScaleMovie start="scaled" />),
    takeaway: 'Free to train, costly to query; scale features; vector search is k-NN at scale.',
  },
];

export default function LcKNearestNeighbors({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
