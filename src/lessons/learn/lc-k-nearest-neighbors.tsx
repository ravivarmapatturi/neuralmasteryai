import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CurseMovie, KnobMovie, KnnStoryMovie, MetricMovie, RegressionMovie, ScalingMovie, WeightedMovie } from '../three/learn/KnnStory';
import {
  BY_K, COST, CURSE, DIMS, FINAL_ACC, K_BEST, K_VOTE, K_W, KDTREE, KTEST, KTRAIN, KVAL, METRIC, QD, QNB, QUERY, QVOTE, REG_BEST,
  REG_BY_K, RQ, SC, SCALE_DIFF, SCALING, WEIGHTED, WORK, WVAL, regNeighbours, regPredict,
} from '../three/learn/knnStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const FLOW = ['The data', 'Split', 'Flats → points', 'Distances', 'Vote', 'The knob: k', 'Metrics', 'Scaling', 'Weighted', 'Regression', 'Many features', 'Predict & check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="k-NN flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const byK = (k: number) => BY_K.find((b) => b.k === k)!;
const regK = (k: number) => REG_BY_K.find((b) => b.k === k)!;
const [mEu, mMa] = METRIC;
const [sRaw, sStd] = SCALING;
const frac = (v: number, n: number) => `${Math.round(v * n)}/${n}`;
const sellWord = (y: number) => (y > 0 ? 'sells within 30 days' : 'does not sell');
const near3 = QNB.slice(0, K_VOTE);
const reg3 = regNeighbours(RQ.size, 3);

const STEPS: LessonStep[] = [
  {
    title: 'What k-nearest neighbours is',
    body: (
      <>
        <p className="lsn-definition"><b>k-nearest neighbours (k-NN)</b> predicts for a new example by finding the <b>k</b> most similar stored examples, measured by a distance, and letting them vote (classification) or averaging their values (regression). There are no weights to learn: the stored training data is the model.</p>
        <p><b>In plain words:</b> to guess how a new flat will do, look at the flats most like it that already have an outcome, and go with the majority.</p>
        <p>{`Our data: 24 flats. For each we know its size (m²) and how far it is from the nearest metro station (km), and whether it sold within 30 days (green) or not (red). There is no training step at all: the flats are simply kept, and all the work happens when a question arrives. That is why k-NN is called a lazy learner.`}</p>
      </>
    ),
    stage: at(0, <KnnStoryMovie phase={0} />),
    takeaway: 'k-NN: find the k most similar known examples and let them decide.',
  },
  {
    title: 'Split the flats first',
    body: (
      <>
        <p>{`Before anything: ${KTRAIN.length} flats are stored (the "training" set, the only ones that can be neighbours), ${KVAL.length} are for validation (to choose k and the distance) and ${KTEST.length} for test (scored once at the end).`}</p>
        <p>{`One preparation matters a great deal for k-NN: put the features on the same scale. We standardise both on the stored flats: size has mean ${f1(SC.MS)} m² and spread ${f1(SC.SS)}, distance to the metro has mean ${f2(SC.MK)} km and spread ${f2(SC.SK)}. Every distance in the next steps is measured on these standardised values; a later step shows what goes wrong without it.`}</p>
      </>
    ),
    stage: at(1, <KnnStoryMovie phase={1} />),
    takeaway: 'Split first; standardise the features, because k-NN is all about distances.',
  },
  {
    title: 'Flats become points',
    body: (
      <>
        <p>Each stored flat becomes a point: size along the bottom, distance to the metro up the side, coloured by its outcome. The held-out flats wait on the left.</p>
        <p>The pattern is visible by eye: flats close to the metro tend to sell, far ones tend not to, and big flats tolerate a longer walk. The boundary is not a clean line though; a few flats sit on the wrong side of it, and that is exactly the kind of messy data where the choice of k matters.</p>
      </>
    ),
    stage: at(2, <KnnStoryMovie phase={2} />),
    takeaway: 'Each example is a point in feature space with a known label.',
  },
  {
    title: 'A new flat arrives: measure the distance to every stored flat',
    body: (
      <>
        <p>{`A new flat appears: ${QUERY.size} m², ${QUERY.km} km from the metro. Its outcome is unknown. k-NN measures the straight-line distance to every one of the ${KTRAIN.length} stored flats, using the standardised features:`}</p>
        <Tex block>{String.raw`d(\mathbf a,\mathbf b)=\sqrt{(a_1-b_1)^2+(a_2-b_2)^2}`}</Tex>
        <p>{`The bars on the stage are those ${KTRAIN.length} distances, one per stored flat, coloured by that flat's outcome. The shortest is ${f3(QD.min)} and the longest ${f3(QD.max)}. Nothing was learned beforehand; this measuring is the whole cost of a prediction.`}</p>
      </>
    ),
    stage: at(3, <KnnStoryMovie phase={3} />),
    takeaway: 'Prediction = measure the distance from the new point to every stored point.',
  },
  {
    title: 'Sort, take the k nearest, count the vote',
    body: (
      <>
        <p>{`Sort the distances and keep the first k. With k = ${K_VOTE} the neighbours are at distances ${near3.map((n) => f3(n.d)).join(', ')}. Their outcomes: ${near3.map((n) => (n.f.y > 0 ? 'sold' : 'did not sell')).join(', ')}.`}</p>
        <p>{`The vote is ${QVOTE.pos} sold against ${QVOTE.neg} not, so the new flat is predicted to ${sellWord(QVOTE.y)}. The rest of the stored flats play no part. For two classes an odd k avoids ties.`}</p>
        <Tex block>{String.raw`\hat y=\operatorname{majority}\{\,y_i : i\in N_k(\mathbf x)\,\}`}</Tex>
      </>
    ),
    stage: at(4, <KnnStoryMovie phase={4} />),
    takeaway: 'Sort by distance, keep the k nearest, take the majority label.',
  },
  {
    title: 'The knob: how many neighbours?',
    body: (
      <>
        <p>Switch k on the stage. The coloured regions show what a flat at each spot would be predicted.</p>
        <ul>
          <li>{`k = 1: the training accuracy is ${frac(byK(1).train, 16)} because every stored flat is its own nearest neighbour. The regions form small islands around single flats, including the odd ones. Validation ${frac(byK(1).val, 4)}, leave-one-out ${frac(byK(1).loo, 16)}.`}</li>
          <li>{`k = 3: smoother. Training ${frac(byK(3).train, 16)}, validation ${frac(byK(3).val, 4)}, leave-one-out ${frac(byK(3).loo, 16)}.`}</li>
          <li>{`k = 7: smoother still. Training ${frac(byK(7).train, 16)}, validation ${frac(byK(7).val, 4)}, leave-one-out ${frac(byK(7).loo, 16)}.`}</li>
          <li>{`k = 15: almost every stored flat votes, so the outcome is mostly the overall majority. Training ${frac(byK(15).train, 16)}, validation ${frac(byK(15).val, 4)}, leave-one-out ${frac(byK(15).loo, 16)}: with 8 sold and 8 not, taking one flat out always leaves the other class ahead, so every leave-one-out guess is wrong.`}</li>
        </ul>
        <p>{`Small k follows every wiggle and every odd flat (low bias, high variance, overfitting). Large k averages the wiggles away (high bias, low variance, underfitting). Training accuracy always favours the smallest k and cannot be used to choose it; validation (or cross-validation) can. On these ${KVAL.length} validation flats, k = ${K_BEST} scores best, so that is the k we keep.`}</p>
      </>
    ),
    stage: at(5, <KnobMovie />),
    takeaway: 'Small k: jagged and noisy. Large k: smooth and blunt. Choose k on validation data.',
  },
  {
    title: 'Distance metrics: Euclidean and Manhattan',
    body: (
      <>
        <p>"Nearest" depends on how distance is measured. Two common choices:</p>
        <Tex block>{String.raw`d_{\text{Euclid}}=\sqrt{\sum_j (a_j-b_j)^2}\qquad d_{\text{Manhattan}}=\sum_j \lvert a_j-b_j\rvert`}</Tex>
        <p>{`Euclidean is the straight line; Manhattan adds the gaps along each feature, like walking a street grid. For the new flat and its nearest neighbour the standardised gaps are ${f3(Math.abs(WORK.d0))} and ${f3(Math.abs(WORK.d1))}: Euclidean gives ${f3(WORK.euclid)}, Manhattan ${f3(WORK.manhattan)}.`}</p>
        <p>{`The shape of "equally far" differs: a circle for Euclidean, a diamond for Manhattan. Here that changes who is in the top ${K_VOTE}: Euclidean picks the flats at ${f3(mEu.kth)} and nearer, Manhattan reaches out to ${f3(mMa.kth)}, one neighbour is swapped, and the vote becomes ${mMa.vote.pos} sold against ${mMa.vote.neg} not (${sellWord(mMa.vote.y)}). Leave-one-out accuracy: ${frac(mEu.loo, 16)} for Euclidean and ${frac(mMa.loo, 16)} for Manhattan. Manhattan is often steadier when there are many features or outliers, because no single large gap gets squared. Both are the p = 2 and p = 1 cases of the Minkowski distance.`}</p>
      </>
    ),
    stage: at(6, <MetricMovie />),
    takeaway: 'Euclidean = straight line, Manhattan = sum of gaps; the metric decides who is "near".',
  },
  {
    title: 'Why feature scaling matters',
    body: (
      <>
        <p>{`So far both features were standardised. Without it, distance adds up raw gaps: 1 m² counts the same as 1 km. Sizes vary over about ${Math.round(SC.SS * 2)} m² while distances vary over a couple of km, so the size gap swamps everything. For the nearest flat to our new one, the size gap is ${SCALE_DIFF.dSize} m² and the metro gap ${f1(SCALE_DIFF.dKm)} km.`}</p>
        <p>{`Averaged over all stored flats, size makes up ${(sRaw.sizeShare * 100).toFixed(1)}% of the squared distance in raw units, against ${(sStd.sizeShare * 100).toFixed(1)}% after standardising. In raw units the three nearest are a different set of flats (the third is much farther away in km), the vote becomes ${sRaw.vote.pos} sold against ${sRaw.vote.neg} not, and the new flat is predicted to ${sellWord(sRaw.vote.y)}. After standardising it is ${sStd.vote.pos} against ${sStd.vote.neg}: ${sellWord(sStd.vote.y)}.`}</p>
        <p>{`Scores with k = ${K_VOTE}: validation ${frac(sRaw.val, 4)} raw vs ${frac(sStd.val, 4)} standardised; test ${frac(sRaw.test, 4)} vs ${frac(sStd.test, 4)}; leave-one-out ${frac(sRaw.loo, 16)} vs ${frac(sStd.loo, 16)}. Fit the means and spreads on the training flats only, then reuse them for new flats. The same holds for any distance-based method (k-means, SVM with RBF, PCA).`}</p>
      </>
    ),
    stage: at(7, <ScalingMovie />),
    takeaway: 'Unscaled, the feature with the biggest numbers decides the distance. Standardise first.',
  },
  {
    title: 'Weighted k-NN: nearer neighbours count more',
    body: (
      <>
        <p>Plain k-NN gives every neighbour one equal vote, even though the last one may be much farther than the first. <b>Weighted k-NN</b> gives each neighbour a weight that shrinks with distance, usually 1/d:</p>
        <Tex block>{String.raw`\hat y=\arg\max_c \sum_{i\in N_k} \frac{1}{d_i}\,[\,y_i=c\,]`}</Tex>
        <p>{`With k = ${K_W}, the new flat's neighbours sit at distances from ${f3(WEIGHTED.nbs[0].d)} to ${f3(WEIGHTED.nbs[K_W - 1].d)}. Uniform votes: ${WEIGHTED.uniform.pos} sold, ${WEIGHTED.uniform.neg} not, so ${f1((WEIGHTED.uniform.pos / K_W) * 100)}% for sold, a narrow win. Weighted: ${f2(WEIGHTED.weighted.pos)} against ${f2(WEIGHTED.weighted.neg)}, ${f1((WEIGHTED.weighted.pos / (WEIGHTED.weighted.pos + WEIGHTED.weighted.neg)) * 100)}% for sold: the same answer, but the nearest flat (which sold) now dominates.`}</p>
        <p>{`It also makes large k safer, since far neighbours barely count. Leave-one-out accuracy with k = ${K_W}: ${frac(WVAL.looU, 16)} uniform, ${frac(WVAL.looW, 16)} weighted; validation ${frac(WVAL.uniform, 4)} uniform, ${frac(WVAL.weighted, 4)} weighted (only ${KVAL.length} flats, so one flat decides that difference). In scikit-learn this is <code>weights="distance"</code>.`}</p>
      </>
    ),
    stage: at(8, <WeightedMovie />),
    takeaway: 'Weight each vote by 1/distance so close neighbours count more.',
  },
  {
    title: 'k-NN for numbers: regression',
    body: (
      <>
        <p>For a numeric target, replace the vote with an average of the neighbours' values:</p>
        <Tex block>{String.raw`\hat y=\frac1k\sum_{i\in N_k(\mathbf x)} y_i`}</Tex>
        <p>{`Back to the house prices, one feature (size). For a ${RQ.size} m² house the three nearest stored houses are ${reg3.map((h) => `${h.size} m² (₹${h.price} L)`).join(', ')}, so the prediction is ₹${f1(regK(3).q)} L; the true price is ₹${RQ.price} L.`}</p>
        <p>{`Slide k: k = 1 copies one house (₹${regK(1).q} L here) and the curve is a staircase through every point, training error ₹${f1(regK(1).train)} L but validation error ₹${f1(regK(1).val)} L. k = 3 gives validation error ₹${f1(regK(3).val)} L, k = 5 ₹${f1(regK(5).val)} L. With k = 16, every stored house is a neighbour, so the answer is just the overall average, ₹${f1(regPredict(RQ.size, 16))} L, for any size, and the error jumps to ₹${f1(regK(16).val)} L. Best on validation here: k = ${REG_BEST.k}.`}</p>
        <p>A step-shaped curve and no extrapolation: outside the range of stored sizes the prediction stays flat at the nearest values, unlike a straight-line fit.</p>
      </>
    ),
    stage: at(9, <RegressionMovie />),
    takeaway: 'k-NN regression = average the k nearest targets; same bias-variance knob.',
  },
  {
    title: 'Many features, and the cost of a prediction',
    body: (
      <>
        <p>{`k-NN has no training cost but pays at prediction: compare the query with every stored example, about n × d operations (${COST.n} flats × ${COST.d} features = ${COST.ops} here, millions for real data). A KD-tree splits the space so most stored points can be skipped: on ${KDTREE.n} random 2-D points a nearest-neighbour search looked at about ${f1(KDTREE.avgVisited)} points instead of ${KDTREE.n}, with the exact same answers. Memory is the whole dataset.`}</p>
        <p>{`KD-trees stop helping when there are many features, because of the <b>curse of dimensionality</b>: with more features, points drift apart and all distances become similar. For 300 random points, the nearest point is ${(CURSE[0].near / CURSE[0].far * 100).toFixed(1)}% as far as the farthest in ${DIMS[0]} feature, ${(CURSE[2].near / CURSE[2].far * 100).toFixed(0)}% with ${DIMS[2]} features, ${(CURSE[3].near / CURSE[3].far * 100).toFixed(0)}% with ${DIMS[3]}, ${(CURSE[4].near / CURSE[4].far * 100).toFixed(0)}% with ${DIMS[4]} and ${(CURSE[5].near / CURSE[5].far * 100).toFixed(0)}% with ${DIMS[5]}. When "nearest" is hardly nearer than "farthest", neighbours carry little information.`}</p>
        <p>What to do: keep only useful features, reduce dimensions first (PCA), learn embeddings, or use approximate nearest-neighbour indexes (HNSW, IVF) for large collections. That last one is how vector search and retrieval systems work.</p>
      </>
    ),
    stage: at(10, <CurseMovie />),
    takeaway: 'Cheap to train, costly to query; in many dimensions "nearest" loses meaning.',
  },
  {
    title: 'Predict the held-out flats, then check',
    body: (
      <>
        <p>{`Final model: k = ${K_BEST}, standardised features, Euclidean distance. The held-out flats fly in and are classified from the stored ones only. Validation: ${FINAL_ACC.val}/${KVAL.length} correct. Test: ${FINAL_ACC.test}/${KTEST.length} correct. Because k was picked on the validation flats, the test number is the honest one, but with only ${KTEST.length} flats it is a very rough estimate; use more data and cross-validation for real work.`}</p>
        <dl className="lsn-qa"><dt>Why is k-NN called lazy?</dt><dd>It does no work at training time, just stores the data. All computation happens at prediction time.</dd></dl>
        <dl className="lsn-qa"><dt>How does k affect bias and variance?</dt><dd>Small k: low bias, high variance (jagged regions). Large k: high bias, low variance (smooth, blunt regions).</dd></dl>
        <dl className="lsn-qa"><dt>Why scale features?</dt><dd>Distance adds up raw gaps, so a feature with large numbers dominates the neighbour choice.</dd></dl>
        <dl className="lsn-qa"><dt>Which k and which distance should I use?</dt><dd>Choose both with cross-validation. Odd k for two classes; try Euclidean and Manhattan; consider distance weighting.</dd></dl>
        <dl className="lsn-qa"><dt>When does k-NN fail?</dt><dd>Many or irrelevant features, unscaled features, huge datasets with slow queries, and imbalanced classes where the majority crowds out the rare one.</dd></dl>
      </>
    ),
    stage: at(11, <KnnStoryMovie phase={5} />),
    takeaway: 'Pick k on validation, scale features, report once on test.',
  },
];

export default function LcKNearestNeighbors({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
