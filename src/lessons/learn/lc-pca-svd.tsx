import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { EigenMovie, LimitsMovie, LoadMovie, PcaStoryMovie, ReconMovie, ScreeMovie, SvdMovie } from '../three/learn/PcaStory';
import {
  CHECK_STD, COV, CUM, EIG_CHECK, K90, K95, KAISER, LABELS, LAM, MEAN, N, NEW_HOUSE, NEW_SCORES, PCV, PLANE_STATS, POWER, RATIO, RECON, SCALE,
  SD, SIGMA, SPIRAL, SVD_ROWS, SWEEP, SWEEP_MAX, TOTAL_VAR, VAR_SIZE_AXIS, WHITE_INFO, WORST,
} from '../three/learn/pcaStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const sg = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`;
const FLOW = ['The data', 'Centre', 'Standardise', 'Covariance', 'Best direction', 'PC2 and PC3', 'Eigen', 'How many', 'Project', 'Rebuild', 'Loadings', 'SVD', 'Limits'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="PCA flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const offs = [COV[0][1], COV[0][2], COV[1][2]];
const strongest = COV[0][2] >= COV[0][1] && COV[0][2] >= COV[1][2] ? 'size and price' : COV[0][1] >= COV[1][2] ? 'size and rooms' : 'rooms and price';
const sw0 = SWEEP[0];
const rc = (k: number) => RECON[k - 1];
const pow = (it: number) => POWER.steps[it];
const sameSign = PCV[0].every((x) => x > 0);

const STEPS: LessonStep[] = [
  {
    title: 'What PCA is',
    body: (
      <>
        <p className="lsn-definition"><b>Principal component analysis (PCA)</b> is an unsupervised way to reduce the number of features. It finds new axes, the <b>principal components</b>, that point along the directions where the data varies most, are at right angles to each other (so their values are uncorrelated), and are ordered from most to least variance. Keeping only the first few gives a smaller version of the data that loses as little as possible.</p>
        <p><b>In plain words:</b> when several numbers move together, one well-chosen mix of them can say almost everything all of them say.</p>
        <p>{`Our data: ${N} houses, each with three numbers: size (m²), rooms and price (₹ lakh). Bigger houses have more rooms and cost more, so the numbers are strongly tied together: the correlations between pairs run from ${f2(Math.min(...offs))} to ${f2(Math.max(...offs))}. No target is predicted anywhere in this lesson; PCA only looks at the shape of the cloud of houses.`}</p>
      </>
    ),
    stage: at(0, <PcaStoryMovie phase={0} />),
    takeaway: 'PCA: new uncorrelated axes along the directions of most variance.',
  },
  {
    title: 'Step 1: centre the data',
    body: (
      <>
        <p>PCA measures spread around the centre of the cloud, so the first job is to move that centre to the origin: subtract each column's mean from every value.</p>
        <Tex block>{String.raw`x' = x - \mu`}</Tex>
        <p>{`The means are ${f1(MEAN[0])} m² for size, ${f2(MEAN[1])} rooms and ₹${f1(MEAN[2])} lakh for price. On the stage the red dot is that mean house; the whole cloud slides until it sits on the origin. Nothing about the shape changes, only where it sits.`}</p>
        <p>Without centring, the first "direction of most variance" would partly just point from the origin to the data, which says nothing about how the houses differ from each other.</p>
      </>
    ),
    stage: at(1, <PcaStoryMovie phase={1} />),
    takeaway: 'Subtract the mean: spread is measured around the centre of the cloud.',
  },
  {
    title: 'Step 2: standardise, so no feature wins by its units',
    body: (
      <>
        <p>{`Look at the three spreads: size varies by about ${f1(SD[0])} m², rooms by ${f2(SD[1])}, price by ₹${f1(SD[2])} lakh. Those are different units, and a feature measured in big numbers would look like it has "more variance" for no real reason. So divide each centred column by its own spread (standard deviation):`}</p>
        <Tex block>{String.raw`z = \frac{x-\mu}{\sigma}`}</Tex>
        <p>{`The stage stretches the thin axis (rooms) and squeezes the long ones. Afterwards every feature has mean ${f3(CHECK_STD.meanAbs)} and variance ${f3(CHECK_STD.varMin)}, so each one starts with an equal say. Without this, PCA on the centred raw numbers would give PC1 ${pct(SCALE.raw.share)} of the variance, almost all of it from the feature with the biggest numbers (size has weight ${f2(SCALE.raw.pc1[0])}, price ${f2(SCALE.raw.pc1[2])}, rooms ${f2(SCALE.raw.pc1[1])}).`}</p>
        <p>Compute the means and spreads on training data only, and reuse them for new houses.</p>
      </>
    ),
    stage: at(2, <PcaStoryMovie phase={2} />),
    takeaway: 'Divide by the spread: otherwise the largest units decide the result.',
  },
  {
    title: 'Step 3: the covariance matrix',
    body: (
      <>
        <p>For each pair of features, the covariance says whether they rise together (positive), move oppositely (negative) or ignore each other (near zero). Putting every pair in one table gives the covariance matrix:</p>
        <Tex block>{String.raw`\Sigma = \frac{1}{n-1} Z^{\top} Z = \begin{bmatrix} ${COV.map((r) => r.map(f3).join(' & ')).join(' \\\\ ')} \end{bmatrix}`}</Tex>
        <p>{`The diagonal is each feature's own variance: 1.000 for all three, because we standardised. (A covariance matrix of standardised data is the correlation matrix.) The off-diagonal numbers run from ${f3(Math.min(...offs))} to ${f3(Math.max(...offs))}; the tightest pair is ${strongest}. The matrix is symmetric, so a 3×3 table really holds 3 variances and 3 covariances.`}</p>
        <p>{`Its diagonal adds up to ${f3(TOTAL_VAR)}: that is the total variance in the data, and PCA will only re-share it, not change it. Everything PCA needs is in this one small table, however many houses there are.`}</p>
      </>
    ),
    stage: at(3, <PcaStoryMovie phase={3} />),
    takeaway: 'Σ holds every variance and covariance; its trace is the total variance.',
  },
  {
    title: 'Step 4: find the direction of most spread (PC1)',
    body: (
      <>
        <p>{`Pick any direction (a unit-length line through the centre) and drop every house onto it at a right angle: the purple dots. The variance of those dots measures how much of the cloud this direction sees. Along the size axis alone it is ${f3(VAR_SIZE_AXIS)}. The stage starts at a poor direction, ${f1(sw0.deg)}° away from the best one, where the variance is only ${f3(sw0.variance)}, and turns the line; the red curve follows the live variance and stops climbing at ${f3(SWEEP_MAX)}.`}</p>
        <Tex block>{String.raw`\mathbf{u}_1 = \arg\max_{\lVert \mathbf{u}\rVert = 1}\ \mathbf{u}^{\top}\Sigma\,\mathbf{u}`}</Tex>
        <p>{`That best direction is the <b>first principal component</b>. Setting the derivative of uᵀΣu (with the length constraint) to zero gives Σu = λu: the best direction must be an eigenvector of Σ, and the variance along it is its eigenvalue, here ${f3(LAM[0])}. In feature order (size, rooms, price) it points along (${PCV[0].map(f2).join(', ')}): ${sameSign ? 'almost equal parts of all three, an "overall bigness" axis' : 'a mix of the features'}.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(4, <PcaStoryMovie phase={4} />),
    takeaway: 'PC1 = the unit direction that maximises projected variance = top eigenvector of Σ.',
  },
  {
    title: 'PC2 and PC3: next-best, at right angles',
    body: (
      <>
        <p>{`PC2 is the direction of most remaining variance among those at right angles to PC1; PC3 is whatever is left, at right angles to both. Their variances are ${f3(LAM[1])} and ${f3(LAM[2])}. The dot products between the three directions are ${f3(EIG_CHECK.dot12)}, ${f3(EIG_CHECK.dot13)} and ${f3(EIG_CHECK.dot23)} (zero up to rounding): they really are perpendicular, so the new coordinates of a house, its scores, are uncorrelated.`}</p>
        <p>{`Nothing is created or lost: ${f3(LAM[0])} + ${f3(LAM[1])} + ${f3(LAM[2])} = ${f3(TOTAL_VAR)}, the same total as before. PCA only re-slices it so the first axis takes as much as possible: ${pct(RATIO[0])} on PC1, ${pct(RATIO[1])} on PC2 and ${pct(RATIO[2])} on PC3. With three features there are exactly three components, in general as many as features.`}</p>
      </>
    ),
    stage: at(5, <PcaStoryMovie phase={5} />),
    takeaway: 'Components are orthogonal; their variances add up to the total.',
  },
  {
    title: 'The maths: eigenvectors and eigenvalues',
    body: (
      <>
        <p>All three components come from one equation, solved for the symmetric matrix Σ:</p>
        <Tex block>{String.raw`\Sigma\,\mathbf{v}_k = \lambda_k\,\mathbf{v}_k`}</Tex>
        <p>{`An eigenvector is a direction Σ only stretches, never turns; the eigenvalue is the stretch, which here is also the variance along that direction. Because Σ is symmetric, its eigenvectors are perpendicular automatically. Computers find them with simple loops. The stage shows power iteration for the top one: start from a guess (${f1(pow(0).angle)}° away from PC1), multiply by Σ and rescale; after one step it is ${f1(pow(1).angle)}° away, after two ${pow(2).angle.toFixed(2)}°, and the λ estimate is within 0.000001 of ${f3(LAM[0])} after ${POWER.doneAt} steps. It is fast here because λ₂/λ₁ is only ${f3(LAM[1] / LAM[0])}; each step shrinks the angle error by about that factor.`}</p>
        <p>{`The other two come from the same table (we used Jacobi rotations, which turn Σ into a diagonal matrix): eigenvalues ${LAM.map(f3).join(', ')}. As a check, the largest gap between Σv and λv over all three pairs is ${EIG_CHECK.resid.toExponential(1)}, which is rounding noise, and the eigenvalues add up to ${f3(TOTAL_VAR)}, the trace of Σ.`}</p>
      </>
    ),
    stage: at(6, <EigenMovie />),
    takeaway: 'Principal directions = eigenvectors of Σ; variances = eigenvalues.',
  },
  {
    title: 'How much is kept, and how many components?',
    body: (
      <>
        <p>{`Divide each eigenvalue by the total to get its explained-variance ratio: ${RATIO.map(pct).join(', ')}. The running total (the red line on the stage) is ${CUM.map(pct).join(', ')}.`}</p>
        <p>Three common ways to choose k, the number of components to keep:</p>
        <ul>
          <li>{`<b>Cumulative variance</b>: keep enough to reach a target, such as 90% (k = ${K90} here) or 95% (k = ${K95}).`.replace(/<\/?b>/g, '')}</li>
          <li>{`<b>Elbow</b> in the scree plot (the bars): look for where the bars stop falling steeply. Here the drop after PC1 is huge.`.replace(/<\/?b>/g, '')}</li>
          <li>{`<b>Kaiser rule</b>: keep components whose eigenvalue is above 1, the variance of one standardised feature. That gives k = ${KAISER} here.`.replace(/<\/?b>/g, '')}</li>
        </ul>
        <p>The best test for real work is downstream: keep the smallest k whose model score on validation data is still good. With 3 features this is easy; with 1,000 pixel values a scree plot is how you decide that 40 numbers are enough.</p>
      </>
    ),
    stage: at(7, <ScreeMovie />),
    takeaway: 'Explained variance = eigenvalue ÷ total; pick k by cumulative share, elbow or validation.',
  },
  {
    title: 'Project: fly onto the PC1–PC2 plane',
    body: (
      <>
        <p>{`To keep only k = 2 components, drop each house straight onto the plane spanned by PC1 and PC2. The distance each house travels is its PC3 score: on average ${f2(PLANE_STATS.meanOff)} spread-units, at most ${f2(PLANE_STATS.maxOff)}. Then the plane is laid flat, and each house is described by two numbers instead of three:`}</p>
        <Tex block>{String.raw`\text{scores} = Z\,V_k \qquad (n\times 3)(3\times k) = (n\times k)`}</Tex>
        <p>{`The same maths works for a new house the model never saw. A ${NEW_HOUSE.size} m², ${NEW_HOUSE.rooms}-room house priced at ₹${NEW_HOUSE.price} lakh gets the saved means and spreads applied, then the saved directions: PC1 score ${sg(NEW_SCORES[0])}, PC2 score ${sg(NEW_SCORES[1])}. That near-zero PC2 says it is about as "rooms-heavy" as the average house of its size.`}</p>
      </>
    ),
    stage: at(8, <PcaStoryMovie phase={6} />),
    takeaway: 'Projection: keep each house\'s coordinates along the first k directions.',
  },
  {
    title: 'Rebuild the houses from k components',
    body: (
      <>
        <p>You can go backwards: multiply the scores by the directions and undo the standardising. Switch k on the stage.</p>
        <ul>
          <li>{`k = 1: variance kept ${pct(CUM[0])}, mean squared error ${f3(rc(1).mse)} (in standardised units). In real units a rebuilt house misses by about ${f1(rc(1).rmseOrig[0])} m², ${f2(rc(1).rmseOrig[1])} rooms and ₹${f1(rc(1).rmseOrig[2])} lakh.`}</li>
          <li>{`k = 2: kept ${pct(CUM[1])}, error ${f3(rc(2).mse)}. The misses fall to ${f1(rc(2).rmseOrig[0])} m², ${f2(rc(2).rmseOrig[1])} rooms and ₹${f1(rc(2).rmseOrig[2])} lakh; rooms are almost exact because PC2 is mostly the rooms axis.`}</li>
          <li>{`k = 3: kept 100%, error ${rc(3).mse < 1e-9 ? '0' : f3(rc(3).mse)}: nothing was dropped, so every house comes back exactly.`}</li>
        </ul>
        <p>{`The worst case at k = 1 is house #${WORST.house.id}: really ${WORST.house.size} m², ${WORST.house.rooms} rooms, ₹${WORST.house.price} lakh; rebuilt from PC1 alone it comes back as ${f1(WORST.k1[0])} m², ${f1(WORST.k1[1])} rooms, ₹${f1(WORST.k1[2])} lakh. With two components it is ${f1(WORST.k2[0])} m², ${f1(WORST.k2[1])} rooms, ₹${f1(WORST.k2[2])} lakh.`}</p>
        <p>{`The error is exactly the variance you threw away: the mean squared error ${f3(rc(1).mse)} at k = 1 equals the dropped eigenvalues ${f3(LAM[1])} + ${f3(LAM[2])} = ${f3(LAM[1] + LAM[2])}, times (n−1)/n = ${f3((N - 1) / N)}. So "keep the most variance" and "lose the least when rebuilding" are the same goal.`}</p>
      </>
    ),
    stage: at(9, <ReconMovie />),
    takeaway: 'Reconstruction error = the variance you dropped.',
  },
  {
    title: 'Loadings: what does each component mean?',
    body: (
      <>
        <p>{`A component is a recipe: a weight for each original feature. These weights are the loadings. Switch components on the stage.`}</p>
        <ul>
          <li>{`PC1 (${pct(RATIO[0])}): weights ${PCV[0].map(sg).join(', ')} for size, rooms, price. ${sameSign ? 'All the same sign and nearly equal, so PC1 is "how big and expensive overall". A high PC1 means a large house with many rooms and a high price.' : 'A mix of the features.'}`}</li>
          <li>{`PC2 (${pct(RATIO[1])}): ${PCV[1].map(sg).join(', ')}. Rooms against size and price: a house with more rooms than its size and price suggest scores high (many small rooms).`}</li>
          <li>{`PC3 (${pct(RATIO[2])}): ${PCV[2].map(sg).join(', ')}. Size against price, rooms nearly unused: price relative to size, so roughly "expensive for its area".`}</li>
        </ul>
        <p>{`Multiplying a loading by √λ gives the correlation between a feature and the component: PC1 correlates ${f2(Math.abs(Math.min(...[0, 1, 2].map((j) => Math.abs(PCV[0][j]) * Math.sqrt(LAM[0])))))} or more with every feature. The signs of a component are arbitrary (flip all of them and nothing changes), so read the pattern, not the sign. Names like "overall bigness" are our interpretation, and they get harder to give as the number of features grows.`}</p>
      </>
    ),
    stage: at(10, <LoadMovie />),
    takeaway: 'Loadings are the recipe of each component in the original features.',
  },
  {
    title: 'SVD: the way PCA is really computed',
    body: (
      <>
        <p>Forming Σ and solving for eigenvectors works, but libraries skip Σ and decompose the data matrix directly with the <b>singular value decomposition</b>:</p>
        <Tex block>{String.raw`Z = U\,\Sigma_s\,V^{\top}`}</Tex>
        <p>{`Z (24 × 3) is the standardised data. Vᵀ turns the axes (its rows are the principal directions), Σ is a diagonal stretch (singular values ${SIGMA.map(f3).join(', ')}), and U holds the scores, rescaled to unit length. The relation to PCA is one line: ZᵀZ/(n−1) = V Σ² Vᵀ/(n−1), so`}</p>
        <Tex block>{String.raw`\lambda_k = \frac{\sigma_k^{2}}{n-1}`}</Tex>
        <p>{`We computed this SVD by a separate method (rotating the columns of Z until they are perpendicular) and checked: σ²/${N - 1} reproduces ${SIGMA.map((s) => `${f3(s ** 2 / (N - 1))}`).join(', ')}, matching the eigenvalues to ${SVD_ROWS.maxLamDiff.toExponential(0)}; the directions match to ${SVD_ROWS.maxVDiff.toExponential(0)}; and U Σ Vᵀ rebuilds Z to ${SVD_ROWS.maxRebuild.toExponential(0)}. SVD is more accurate than building Σ (squaring the data loses digits) and has fast randomized versions for huge matrices.`}</p>
        <p>{`<b>Whitening</b> divides each score by √λ so that every component has variance 1. Switch the stage to "whitening": the elongated cloud (variances ${f3(LAM[0])} and ${f3(LAM[1])}) becomes round. Afterwards the covariance has off-diagonals below ${WHITE_INFO.maxOffDiag.toExponential(0)} and diagonal exactly ${f3(WHITE_INFO.diagMin)}. It equals U × √(n−1). Whitening is a common preparation for methods that assume uncorrelated, equally scaled inputs, but it also boosts the noisy low-variance components, so use it with care.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(11, <SvdMovie />),
    takeaway: 'Z = U Σ Vᵀ; λ = σ² / (n−1); whitening divides scores by √λ.',
  },
  {
    title: 'Limits, trade-offs and interview questions',
    body: (
      <>
        <p>Three limits, one tab each on the stage:</p>
        <ul>
          <li>{`<b>Scale-sensitive.</b> Count price in rupees instead of ₹ lakh and PC1 is ${pct(SCALE.rupees.share)} price alone, with size weight ${SCALE.rupees.pc1[0].toExponential(0)}. With raw units, PC1 weights are ${SCALE.raw.pc1.map(f2).join(', ')}. Standardise first.`.replace(/<\/?b>/g, '')}</li>
          <li>{`<b>Linear only.</b> On a spiral of ${SPIRAL.n} points, PC1 keeps ${pct(SPIRAL.share)} of the spread, but only ${SPIRAL.keptPct.toFixed(0)}% of the points keep their true neighbour after projecting to one number, because the turns overlap. Kernel PCA, t-SNE and UMAP can follow curved structure; they are the next lesson.`.replace(/<\/?b>/g, '')}</li>
          <li>{`<b>Variance is not importance.</b> Two groups that differ only along the small axis: PC1 holds ${pct(LABELS.share)} of the variance yet the best single cut on it gets ${(LABELS.acc1 * 100).toFixed(0)}% right, against ${(LABELS.acc2 * 100).toFixed(0)}% on PC2. PCA never sees labels, so a component that matters for prediction can be thrown away.`.replace(/<\/?b>/g, '')}</li>
        </ul>
        <p><b>Good for:</b> compression, removing correlated duplicates, speeding up models, drawing data in 2-D, denoising. <b>Costs:</b> components are mixtures, harder to explain than the original features; outliers can bend the directions; only straight structure is found.</p>
        <dl className="lsn-qa"><dt>What is a principal component?</dt><dd>An eigenvector of the covariance matrix; the first points along the maximum variance, and each next one is perpendicular to the earlier ones.</dd></dl>
        <dl className="lsn-qa"><dt>Why centre and standardise first?</dt><dd>Centring puts the origin in the middle of the data; standardising stops the feature with the largest units from dominating the variance.</dd></dl>
        <dl className="lsn-qa"><dt>How do you choose the number of components?</dt><dd>Cumulative explained variance (such as 90–95%), the elbow of a scree plot, or the validation score of a model that uses the components.</dd></dl>
        <dl className="lsn-qa"><dt>How are PCA and SVD related?</dt><dd>The right singular vectors of the centred data matrix are the principal directions, and each eigenvalue equals σ² divided by n−1.</dd></dl>
        <dl className="lsn-qa"><dt>Does PCA help a classifier?</dt><dd>Not automatically. It keeps variance, not label information, so check on validation data whether the dropped components mattered.</dd></dl>
      </>
    ),
    stage: at(12, <LimitsMovie />),
    takeaway: 'Standardise first; PCA is linear and label-blind; use kernel PCA or t-SNE for curves.',
  },
];

export default function LcPcaSvd({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
