import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { EigenMovie, LimitsMovie, LoadMovie, PcaStoryMovie, ReconMovie, ScreeMovie, SvdMovie } from '../three/learn/PcaStory';
import { CenterMovie, EllipseMovie, ImageReconMovie, KernelPcaMovie, ScalePitfallMovie, ScreeKMovie, SvdCircleMovie, WhiteStagesMovie } from '../three/learn/PcaMovies';
import { CEN, ELL, HCEN, IMG, KP, SCALE2, SK, SV2, WH2 } from '../three/learn/pcaExtraData';
import {
  CHECK_STD, COV, CUM, EIG_CHECK, K90, K95, KAISER, LABELS, LAM, MEAN, N, NEW_HOUSE, NEW_SCORES, PCV, PLANE_STATS, POWER, RATIO, RECON, SCALE,
  SD, SIGMA, SPIRAL, SVD_ROWS, SWEEP, SWEEP_MAX, TOTAL_VAR, VAR_SIZE_AXIS, WHITE_INFO, WORST,
} from '../three/learn/pcaStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const sg = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`;
const FLOW = ['The data', 'Centre', 'Why centre', 'Standardise', 'Unit pitfall', 'Covariance', 'Ellipse', 'Best direction', 'PC2 and PC3', 'Eigen', 'How many', '20 features', 'Project', 'Rebuild', 'Rebuild images', 'Loadings', 'SVD', 'Turn-stretch-turn', 'Whitening', 'Kernel PCA', 'Limits'];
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
const ellOf = (k: string) => ELL.find((q) => q.key === k)!;
const sc2 = (k: string) => SCALE2.find((q) => q.key === k)!;
const kp = KP.kern;
const kBest = (i: number) => [0, 1, 2].reduce((m, c) => (kp[i].cuts[c].acc > kp[i].cuts[m].acc ? c : m), 0);
const sci2 = (v: number) => (Math.abs(v) >= 1e4 || Math.abs(v) < 1e-2 ? v.toExponential(1) : v.toFixed(1));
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
    title: 'Why the mean must go: an uncentred PC1 points at the mean',
    body: (
      <>
        <p>{`The earlier step said that skipping the centring "says nothing about how the houses differ". Here is that claim made visible on a small 2-D cloud: 40 points sitting away from the origin, whose long axis points at ${f1(CEN.angTrue)}° while the mean point itself lies at ${f1(CEN.angMean)}° from the origin. Press "not centred" and the orange line, the direction found by the same eigenvector recipe applied to the raw numbers, comes out at ${f1(CEN.angRaw)}°, almost exactly toward the mean, and ${f1(CEN.gap)}° away from the true long axis.`}</p>
        <p>{`The reason is arithmetic. Without subtracting the mean, the matrix being decomposed is the average of x xᵀ, which equals the covariance plus the mean times its own transpose. When the mean is far from the origin (here ${f1(CEN.meanNorm)} against a spread near 1), the mean term dominates, so the top direction is simply "toward the mean". It reports ${pct(CEN.energyRaw)} of the "energy", which sounds excellent, but along that line the points have a variance of only ${f2(CEN.varRaw)}, which is ${pct(CEN.spreadRaw)} of the total spread. The centred direction reaches ${f2(CEN.varTrue)}, ${pct(CEN.spreadTrue)}. Switch to "centred" and the cloud slides to the origin, and the first direction turns to the real long axis.`}</p>
        <p>{`The houses hide this problem, but they do not escape it: dividing each column by its spread without subtracting the mean, the top direction lies only ${f1(HCEN.toPc1)}° from the real PC1, because every feature is positive and rises together, so "toward the mean house" and "along the cloud" nearly coincide. The numbers still give it away: it claims ${pct(HCEN.energy)} of the energy while the variance along it is ${f2(HCEN.varAlong)}, against the true ${f2(LAM[0])}. Centre always, even when it looks harmless.`}</p>
      </>
    ),
    stage: at(2, <CenterMovie />),
    takeaway: 'Without centring, the top direction mostly points at the mean, not along the spread.',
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
    stage: at(3, <PcaStoryMovie phase={2} />),
    takeaway: 'Divide by the spread: otherwise the largest units decide the result.',
  },
  {
    title: 'The unit pitfall, drawn on size and price',
    body: (
      <>
        <p>{`Take just two of the features, size (m²) and price, and draw the 24 houses to one common scale, so that one centimetre on the screen means the same number of units on both axes. With price in ₹ lakh the cloud is a tilted cigar and PC1 sits ${f1(sc2('lakh').ang)}° from the size axis, keeping ${pct(sc2('lakh').share)} of the variance. The variance of size is ${sci2(sc2('lakh').varX)}, of price ${sci2(sc2('lakh').varY)}: the longer axis is pulling PC1 toward itself, and the weights are ${f3(sc2('lakh').w[0])} for size and ${f3(sc2('lakh').w[1])} for price.`}</p>
        <p>{`Now press "price in ₹". The same houses, the same information, but every price is multiplied by 100,000. Price variance is now ${sci2(sc2('rupee').varY)}, size is ${sci2(sc2('rupee').varX)}, and the cloud on the screen collapses onto a vertical line: PC1 is ${f1(sc2('rupee').ang)}° from the size axis, keeps ${pct(sc2('rupee').share)}, and size gets a weight of ${sc2('rupee').w[0].toExponential(0)}. PCA did not decide that price matters more; the unit decided it for PCA.`}</p>
        <p>{`Press "both standardised" and the cloud comes back to a fair square. For two features the first direction is then always exactly 45° with weights ${f3(sc2('std').w[0])} each; what changes from dataset to dataset is only how much of the variance it holds, here ${pct(sc2('std').share)}, which is (1 + correlation) / 2. The lesson to remember is practical: unless all features already share a unit and a meaningful scale (pixels, for example), standardise before PCA.`}</p>
      </>
    ),
    stage: at(4, <ScalePitfallMovie />),
    takeaway: 'Change a unit and PC1 turns; standardised features start equal.',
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
    stage: at(5, <PcaStoryMovie phase={3} />),
    takeaway: 'Σ holds every variance and covariance; its trace is the total variance.',
  },
  {
    title: 'The covariance matrix as an ellipse',
    body: (
      <>
        <p>{`A covariance matrix is hard to read as a table of numbers, but easy to read as a shape: draw a contour that is a fixed number of standard deviations from the centre, and for Gaussian-looking data it is an ellipse. Press the correlation pills and watch both the matrix and the ellipse. With ${ellOf('none').label} features (off-diagonal ${f2(ellOf('none').rho)}) the contour is almost a circle, the eigenvalues are ${f2(ellOf('none').lam[0])} and ${f2(ellOf('none').lam[1])}, and there is no preferred direction, so PCA has nothing to say. At correlation ${f2(ellOf('mid').rho)} the ellipse leans at ${f1(ellOf('mid').ang)}° and the eigenvalues split to ${f2(ellOf('mid').lam[0])} and ${f2(ellOf('mid').lam[1])}.`}</p>
        <p>{`The eigenvectors are the axes of that ellipse, and each half-length is the square root of its eigenvalue, which is why the purple axis is longer than the orange one. The two axes are always at a right angle because the matrix is symmetric. For the real houses (size and price, correlation ${f2(ellOf('houses').rho)}) the eigenvalues are ${f2(ellOf('houses').lam[0])} and ${f2(ellOf('houses').lam[1])}: a needle, with almost all the variance on one axis. Notice also that every pair adds up to the same ${f2(ellOf('none').tr)}, the trace; stronger correlation does not create variance, it moves it from the second axis to the first.`}</p>
        <p>So "find the eigenvectors of Σ" is not an arbitrary recipe: it is "find the axes of the ellipse that describes how the data spreads", and the two axes are the directions where the spread has no leftover correlation.</p>
      </>
    ),
    stage: at(6, <EllipseMovie />),
    takeaway: 'Eigenvectors of Σ = axes of the data ellipse; √eigenvalue = half-length.',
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
    stage: at(7, <PcaStoryMovie phase={4} />),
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
    stage: at(8, <PcaStoryMovie phase={5} />),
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
    stage: at(9, <EigenMovie />),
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
    stage: at(10, <ScreeMovie />),
    takeaway: 'Explained variance = eigenvalue ÷ total; pick k by cumulative share, elbow or validation.',
  },
  {
    title: 'Choosing k with 20 features: five rules, five answers',
    body: (
      <>
        <p>{`With three features the choice of k is easy; with more it is a judgement. To see the rules disagree, here is a seeded dataset of ${SK.n} rows and ${SK.d} features. Three hidden factors drive 18 of the features (six each), and two features are pure noise, so the "right" answer is built in: k = ${SK.truth}. The scree plot shows it: eigenvalues ${f2(SK.lam[0])}, ${f2(SK.lam[1])}, ${f2(SK.lam[2])}, then a sudden drop to ${f2(SK.lam[3])} and a slow tail down to ${f2(SK.lam[SK.d - 1])}.`}</p>
        <p>{`Press the rule pills. The <b>90% rule</b> asks for k = ${SK.rules.k90} and the <b>95% rule</b> for k = ${SK.rules.k95}, because each noisy feature carries its own small share of variance and it takes many components to add them up to 90%. The <b>Kaiser rule</b> (keep λ above 1) gives ${SK.rules.kaiser}, only just: the fourth eigenvalue is ${f2(SK.lam[3])}, barely over the line. The <b>elbow</b> picked by the largest gap below the straight line from first to last bar lands on ${SK.rules.elbow}, a little after the real bend. The <b>shuffle test</b> (keep a component only if its eigenvalue beats the 95th percentile of what independently shuffled columns give, over 30 shuffles; the red line) returns ${SK.rules.parallel}, matching the truth.`.replace(/<\/?b>/g, '')}</p>
        <p>{`The shuffle test works because pure noise does not give eigenvalues of exactly 1: with ${SK.n} rows the largest noise eigenvalue is already ${f2(SK.b95[0])}, and a rule fixed at 1 cannot know that. Real data has no built-in answer, so the practical order is: look at the scree plot, compare against a shuffled baseline, and then confirm by checking a downstream model on validation data.`}</p>
      </>
    ),
    stage: at(11, <ScreeKMovie />),
    takeaway: 'k is a judgement: compare several rules and a shuffled baseline, then validate.',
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
    stage: at(12, <PcaStoryMovie phase={6} />),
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
    stage: at(13, <ReconMovie />),
    takeaway: 'Reconstruction error = the variance you dropped.',
  },
  {
    title: 'Rebuilding a picture from k components',
    body: (
      <>
        <p>{`Three houses show the idea, but pictures show the cost. Here each example is an 8×8 greyscale image, so 64 numbers, from ${IMG.n} seeded images of four kinds (a bar across, a bar down, a diagonal, a blob), each placed at a random position and noised. PCA runs on the 64×64 covariance of the pixels. At k = 0 only the average image is left, the smudge every picture is measured against: the mean squared error is ${f3(IMG.avg[0].mse)}. Raise k with the pills and the rebuilt image (middle) gains structure while the red and blue "what is missing" picture (right) fades.`}</p>
        <p>{`The error falls steadily but not instantly: ${f3(IMG.avg[1].mse)} at k = 1, ${f3(IMG.avg[3].mse)} at 4, ${f3(IMG.avg[4].mse)} at 8, ${f3(IMG.avg[5].mse)} at 16 and ${f3(IMG.avg[6].mse)} at 32, and keeping ${pct(IMG.avg[4].kept)} of the variance at k = 8 is still a blurry image. That is the honest picture: shapes that move around the frame are hard for a linear method to summarise, because every position is a different pattern; reaching 95% of the variance takes k = ${IMG.k95} out of 64. The small pictures at the bottom are the first four components themselves: broad red-and-blue blobs, the "building blocks" that get added to the mean.`}</p>
        <p>Compare this with the three houses: there, two components kept almost everything because the three features were nearly copies of each other. Compression ratios depend entirely on how redundant the data is.</p>
      </>
    ),
    stage: at(14, <ImageReconMovie />),
    takeaway: 'More components sharpen the picture; the compression you get depends on how redundant the data is.',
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
    stage: at(15, <LoadMovie />),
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
              </>
    ),
    stage: at(16, <SvdMovie />),
    takeaway: 'Z = U Σ Vᵀ; λ = σ² / (n−1); whitening divides scores by √λ.',
  },
  {
    title: 'SVD as turn, stretch, turn',
    body: (
      <>
        <p>{`The three matrices of an SVD have a plain geometric meaning, easiest to see in two dimensions. Take the map A that turns a round cloud of unit spread into the correlation ellipse of size and price (correlation ${f3(SV2.rho)}). Start with a circle and 16 marked directions, then press the steps one at a time.`}</p>
        <p>{`<b>Vᵀ</b> is a rotation, here by ${f1((SV2.thV * 180) / Math.PI)}°; a circle stays a circle, but the two special input directions v₁ and v₂ now sit on the axes. <b>Σ</b> then stretches the x axis by σ₁ = ${f3(SV2.s[0])} and squeezes the y axis by σ₂ = ${f3(SV2.s[1])}, giving an upright ellipse of area ${f3(SV2.area)}, which is |det A|. <b>U</b> finally rotates it by ${f1((SV2.thU * 180) / Math.PI)}° into its place. The long axis of the ellipse is σ₁u₁ and the short one σ₂u₂: the same axes the previous steps found as eigenvectors.`.replace(/<\/?b>/g, '')}</p>
        <p>{`The connection to PCA is now visible: A Aᵀ is the covariance matrix, so its eigenvalues are the squared stretches. Here σ₁² = ${f3(SV2.s[0] ** 2)} and σ₂² = ${f3(SV2.s[1] ** 2)}, which are 1 + ρ and 1 − ρ, and they match the covariance eigenvalues to ${SV2.eigGap.toExponential(0)}. The condition number σ₁/σ₂ = ${f1(SV2.cond)} says how squashed the ellipse is; a large value means one direction is nearly lost, which is exactly when dropping it costs little.`}</p>
      </>
    ),
    stage: at(17, <SvdCircleMovie />),
    takeaway: 'SVD: rotate (Vᵀ), stretch along the axes (Σ), rotate (U); σ² gives the eigenvalues.',
  },
  {
    title: 'Whitening in stages',
    body: (
      <>
        <p>{`Whitening is two moves you already know. Stage one is the PCA rotation: express every house by its component scores, which turns the tilted cloud (covariance with off-diagonal ${f3(WH2.covs[0][0][1])}) into one whose axes line up with the screen, off-diagonal ${Math.abs(WH2.covs[1][0][1]).toExponential(0)}, but still long and thin with spreads ${f3(WH2.lam[0])} and ${f3(WH2.lam[1])}. Stage two divides each score by its own spread, √λ, and the cloud becomes round: covariance equal to the identity, correlation gone and both spreads exactly 1.`}</p>
        <p>{`Many methods assume inputs that are uncorrelated and on the same scale, and whitening supplies that in one go. The cost is noise: dividing by √λ multiplies each component by ${WH2.amp3.map(f2).join(', ')} in the full three-feature houses data, so the faintest component, whose spread was only ${f2(WH2.sd3[2])}, is stretched the most. If that component is mostly measurement noise, whitening promotes noise to the same footing as signal. A common remedy is to drop the weakest components first, then whiten the rest.`}</p>
        <p>{`Whitened scores equal U × √(n−1) from the SVD, to ${WHITE_INFO.maxVsU.toExponential(0)}, so they come for free once the SVD has been computed.`}</p>
      </>
    ),
    stage: at(18, <WhiteStagesMovie />),
    takeaway: 'Whitening = rotate onto the components, then divide each by its spread: round cloud, but noise is boosted.',
  },
  {
    title: 'When the data is curved: the kernel PCA idea',
    body: (
      <>
        <p>{`PCA can only turn and drop axes, so it cannot untangle a ring inside a ring. Two rings of 30 points each (inner radius 1.0, outer 2.4, a little noise) are the classic test. Linear PCA cannot tell them apart: the best single cut along either component labels only ${pct(KP.lin.cut1.acc)} (PC1) and ${pct(KP.lin.cut2.acc)} (PC2) of the points correctly, barely above the 50% of guessing, because both rings are centred on the same point.`}</p>
        <p>{`Kernel PCA keeps the same machinery but swaps the input. Instead of the features it uses a table of similarities between every pair of points, k(a, b) = exp(−γ |a − b|²), centres that table, and takes its eigenvectors. Each point's coordinate on a component is the eigenvector entry times the square root of its eigenvalue. With γ = ${KP.gammas[1]}, the top two components capture ${pct(kp[1].share[0])} and ${pct(kp[1].share[1])} of the variance but are only the "angle around the ring" pair (cuts on them score ${pct(kp[1].cuts[0].acc)} and ${pct(kp[1].cuts[1].acc)}); component ${kBest(1) + 1}, at ${pct(kp[1].share[kBest(1)])}, is the radial one and separates the rings with a ${pct(kp[1].cuts[kBest(1)].acc)}-correct cut.`}</p>
        <p>{`Press the γ pills to see how the kernel width matters: ${KP.gammas.map((g, i) => `γ = ${g} gives ${pct(kp[i].cuts[kBest(i)].acc)} on its best of three components`).join(', ')}. The kernel width is a new knob, the table is n × n instead of d × d (so it gets expensive for many points), and a new point needs its similarities to all training points. Other methods that follow curved structure, t-SNE and UMAP, are the subject of the next lesson.`}</p>
      </>
    ),
    stage: at(19, <KernelPcaMovie />),
    takeaway: 'Kernel PCA = PCA on pairwise similarities; it can follow curves, at the cost of a width knob and an n × n table.',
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
    stage: at(20, <LimitsMovie />),
    takeaway: 'Standardise first; PCA is linear and label-blind; use kernel PCA or t-SNE for curves.',
  },
];

export default function LcPcaSvd({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
