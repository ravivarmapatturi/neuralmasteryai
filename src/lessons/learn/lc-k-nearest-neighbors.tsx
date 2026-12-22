import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ExtrapMovie, HistMovie, ImbalanceMovie, KdSearchMovie, Metrics3Movie, RanksMovie, SpeedMovie } from '../three/learn/KnnMovies';
import {
  EXTRAP, HIST, IMB, KD_TRACE, METRICS3, RANKS, SPEED_D, SPEED_N,
} from '../three/learn/knnExtraData';
import { CurseMovie, KnobMovie, KnnStoryMovie, MetricMovie, RegressionMovie, ScalingMovie, WeightedMovie } from '../three/learn/KnnStory';
import {
  BY_K, COST, CURSE, DIMS, FINAL_ACC, K_BEST, K_VOTE, K_W, KDTREE, KTEST, KTRAIN, KVAL, METRIC, QD, QNB, QUERY, QVOTE, REG_BEST,
  REG_BY_K, RQ, SC, SCALE_DIFF, SCALING, WEIGHTED, WORK, WVAL, regNeighbours, regPredict,
} from '../three/learn/knnStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const FLOW = ['The data', 'Split', 'Flats → points', 'Distances', 'Vote', 'The knob: k', 'Metrics', 'Three metrics', 'Scaling', 'Scaling reshuffles', 'Weighted', 'Imbalance', 'Regression', 'Beyond the data', 'Many features', 'Bunching up', 'Search speed', 'Cost vs size', 'Predict & check'];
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
const m3 = METRICS3;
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
    title: 'Cosine: when direction matters more than size',
    body: (
      <>
        <p>{`A third way to say "near" ignores length and compares only the angle between two feature vectors: cosine distance = 1 − cos θ. It is the usual choice for text and embeddings, where a long document and a short one on the same topic point the same way. Here it is measured from the average flat, so it asks "is this flat unusual in the same direction as the new one?".`}</p>
        <Tex block>{String.raw`d_{\cos}(\mathbf a,\mathbf b)=1-\frac{\mathbf a\cdot\mathbf b}{\lVert\mathbf a\rVert\,\lVert\mathbf b\rVert}`}</Tex>
        <p>{`Switch the metric on the stage. For the same new flat and k = ${K_VOTE}, Euclidean picks flats ${m3[0].ids.map((i) => '#' + i).join(', ')} (${m3[0].vote.pos} sold, ${m3[0].vote.neg} not), Manhattan picks ${m3[1].ids.map((i) => '#' + i).join(', ')} (${m3[1].vote.pos} sold, ${m3[1].vote.neg} not, so ${sellWord(m3[1].vote.y)}) and cosine picks ${m3[2].ids.map((i) => '#' + i).join(', ')} (${m3[2].vote.pos} sold, ${m3[2].vote.neg} not). Leave-one-out: ${m3[0].loo}/16, ${m3[1].loo}/16 and ${m3[2].loo}/16; validation ${m3[0].val}/4, ${m3[1].val}/4 and ${m3[2].val}/4. The new flat sits very close to the average flat, so its direction is a fragile thing to compare: treat the cosine row as a demonstration of the shape, not as a verdict.`}</p>
        <p>The equal-distance shapes are the lesson: a circle, a diamond, a wedge. Pick the metric by what "similar" should mean for your data, and confirm with cross-validation.</p>
      </>
    ),
    stage: at(7, <Metrics3Movie />),
    takeaway: 'Circle, diamond or wedge: the metric defines what near means, and can change the vote.',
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
    stage: at(8, <ScalingMovie />),
    takeaway: 'Unscaled, the feature with the biggest numbers decides the distance. Standardise first.',
  },
  {
    title: 'Scaling reshuffles the whole ranking',
    body: (
      <>
        <p>{`The earlier movie showed the neighbourhood shape. This one shows the consequence for every stored flat. Each line joins a flat's place in the nearest-first ranking under raw units to its place after standardising. The three nearest flats are ringed.`}</p>
        <p>{`Raw units: the nearest three are flats ${RANKS.idsRaw.map((i) => '#' + i).join(', ')} (${RANKS.voteRaw.pos} sold, ${RANKS.voteRaw.neg} not: ${sellWord(RANKS.voteRaw.y)}). Standardised: ${RANKS.idsStd.map((i) => '#' + i).join(', ')} (${RANKS.voteStd.pos} sold, ${RANKS.voteStd.neg} not: ${sellWord(RANKS.voteStd.y)}). Only ${RANKS.shared} of the 3 neighbours survive, and one flat moves ${RANKS.maxMove} places down or up the list. The data did not change, only the ruler.`}</p>
        <p>Rule of thumb: standardise (or min-max scale) every numeric feature before any distance-based model, fitting the scaler on the training data only.</p>
      </>
    ),
    stage: at(9, <RanksMovie />),
    takeaway: 'Change the units and the neighbour list changes with them.',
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
    stage: at(10, <WeightedMovie />),
    takeaway: 'Weight each vote by 1/distance so close neighbours count more.',
  },
  {
    title: 'Imbalanced classes: the majority swamps the vote',
    body: (
      <>
        <p>{`Suppose only 8 of 68 stored flats are the rare kind (say, flats that sell within a week) and 60 are common. The rare ones form a small cluster that overlaps the common cloud. A new rare flat has few rare flats nearby and many common ones just beyond.`}</p>
        <p>{`With a plain vote the damage grows with k. Fresh rare flats caught: ${(IMB.row(1, 'uniform').recall * 100).toFixed(0)}% with k = 1, ${(IMB.row(5, 'uniform').recall * 100).toFixed(0)}% with k = 5, ${(IMB.row(15, 'uniform').recall * 100).toFixed(0)}% with k = 15, and ${(IMB.row(31, 'uniform').recall * 100).toFixed(0)}% with k = 31, where every rare flat is outvoted even though the common flats are still right ${(IMB.row(31, 'uniform').specificity * 100).toFixed(0)}% of the time. Plain accuracy would hide this: it looks fine while the rare class is lost.`}</p>
        <p>{`Weighting by 1/distance helps because a close rare flat counts more: at k = 15 the catch rate rises to ${(IMB.row(15, 'distance').recall * 100).toFixed(0)}%, at k = 31 only to ${(IMB.row(31, 'distance').recall * 100).toFixed(0)}%. The stronger fix is class-balanced votes, where each vote is divided by its class size: ${(IMB.row(15, 'balanced').recall * 100).toFixed(0)}% caught at k = 15, at the price of more false alarms (common flats right ${(IMB.row(15, 'balanced').specificity * 100).toFixed(0)}%). Judge such models with recall and balanced accuracy, not plain accuracy.`}</p>
      </>
    ),
    stage: at(11, <ImbalanceMovie />),
    takeaway: 'A big k lets the common class outvote the rare one; weight by distance or by class.',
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
    stage: at(12, <RegressionMovie />),
    takeaway: 'k-NN regression = average the k nearest targets; same bias-variance knob.',
  },
  {
    title: 'k-NN regression stops at the edge of the data',
    body: (
      <>
        <p>{`A straight line fitted to the stored houses keeps climbing as size grows. k-NN regression cannot: it can only average prices of stored houses. The biggest stored house is ${EXTRAP.maxSize} m², so for a ${EXTRAP.far} m² flat the three nearest are always the three biggest stored houses (₹${EXTRAP.top3.map((h) => h.price).join(', ')} L).`}</p>
        <p>{`Result: k-NN says ₹${EXTRAP.knnFar.toFixed(0)} L, the line says ₹${EXTRAP.lineFar.toFixed(0)} L. Inside the stored range both are reasonable; outside it k-NN stays at the last values (the shaded zone) while the line extrapolates the trend. This is why k-NN needs training data that covers where you will ask questions, and why a model with a trend is a better choice when you must predict beyond the data.`}</p>
      </>
    ),
    stage: at(13, <ExtrapMovie />),
    takeaway: 'k-NN can only repeat what it has stored; beyond the data the curve goes flat.',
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
    stage: at(14, <CurseMovie />),
    takeaway: 'Cheap to train, costly to query; in many dimensions "nearest" loses meaning.',
  },
  {
    title: 'Distances bunch up as features grow',
    body: (
      <>
        <p>{`The previous step gave one ratio per dimension. Here is the whole picture: for one query and 400 random points, each distance is divided by the average distance, so the average is 1.0. In 2 features the distances spread from ${HIST[0].near.toFixed(2)} to ${HIST[0].far.toFixed(2)}: some points are clearly near. In 10 features they run ${HIST[1].near.toFixed(2)} to ${HIST[1].far.toFixed(2)}, in 100 features ${HIST[2].near.toFixed(2)} to ${HIST[2].far.toFixed(2)}, and in 1000 features ${HIST[3].near.toFixed(2)} to ${HIST[3].far.toFixed(2)}.`}</p>
        <p>With 1000 features the "nearest" point is barely closer than the "farthest", and the tiny differences between them are mostly noise. The k nearest neighbours stop meaning "most similar". The way out is fewer, better features: select, project (PCA), or learn an embedding where distance means something.</p>
      </>
    ),
    stage: at(15, <HistMovie />),
    takeaway: 'In high dimensions every point is about the same distance away, so near loses its meaning.',
  },
  {
    title: 'Searching fast: a k-d tree skips most of the data',
    body: (
      <>
        <p>{`Brute force measures the distance to every stored point, ${KD_TRACE.N} here. A k-d tree cuts the space in half again and again (alternating size and distance, each time at the middle point) and stores the cuts. To search, walk down towards the query, then come back up and open the other side of a cut only if the circle around the best point so far reaches across it.`}</p>
        <p>{`Watch the stage: this search computes ${KD_TRACE.visited} distances instead of ${KD_TRACE.N}, ends with the closest point at distance ${KD_TRACE.best.toFixed(3)}, and ${KD_TRACE.exact ? 'matches brute force exactly' : 'differs from brute force'}. The grey blocks are regions that were never opened because the circle could not reach them.`}</p>
      </>
    ),
    stage: at(16, <KdSearchMovie />),
    takeaway: 'The tree answers exactly, but only measures the points that could possibly be closer.',
  },
  {
    title: 'How the saving scales: data size and features',
    body: (
      <>
        <p>{`Counted distance computations per query (averages over random queries, every answer checked against brute force: ${[...SPEED_N, ...SPEED_D].every((s) => s.exact) ? 'identical' : 'differences found'}). With 2 features, brute force grows in step with the data: ${SPEED_N.map((s) => s.N.toLocaleString('en-US')).join(', ')} flats cost that many distances. The tree needs about ${SPEED_N.map((s) => s.visited.toFixed(0)).join(', ')}, growing like the logarithm of the data.`}</p>
        <p>{`The saving fades with features. With 5000 points the tree opens ${(SPEED_D[0].visited / 5000 * 100).toFixed(1)}% of them in 2 features, ${(SPEED_D[1].visited / 5000 * 100).toFixed(1)}% in 4, ${(SPEED_D[2].visited / 5000 * 100).toFixed(0)}% in 8 and ${(SPEED_D[3].visited / 5000 * 100).toFixed(0)}% in 16: at that point it is brute force with extra bookkeeping. Rule of thumb: k-d trees for up to roughly ten features; beyond that use approximate indexes (HNSW, IVF) that trade a little accuracy for speed.`}</p>
      </>
    ),
    stage: at(17, <SpeedMovie />),
    takeaway: 'Trees make big data cheap in a few features and useless in many.',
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
    stage: at(18, <KnnStoryMovie phase={5} />),
    takeaway: 'Pick k on validation, scale features, report once on test.',
  },
];

export default function LcKNearestNeighbors({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
