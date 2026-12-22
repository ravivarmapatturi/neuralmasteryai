import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { HingeMovie } from '../three/learn/SvmHouse3D';
import { KernelLiftMovie, KernelsMovie, SoftMarginMovie, SvmStoryMovie, SvrMovie } from '../three/learn/SvmStory';
import { CANDIDATES, DROP_NON_SV, EPS, GD_EPOCHS, GD_LAMBDA, GD_LR, HARD, HARD_ACC, LIFT, NEW_L, NEW_SCORE, RING, RING_MODELS, SCALE, SGD, SOFT, STEST, STRAIN, SVAL, SVR } from '../three/learn/svmStoryData';

const f2 = (v: number) => v.toFixed(2), pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['The data', 'Split', 'Listings → points', 'Which line?', 'Widest street', 'Support vectors', 'Hinge loss', 'Training', 'Soft margin: C', 'Predict & check', 'Kernel trick', 'Kernels', 'SVR & practice'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="SVM flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [soft01, soft1, soft100] = SOFT;
const g60 = SGD[GD_EPOCHS];

const STEPS: LessonStep[] = [
  {
    title: 'What a support vector machine is',
    body: (
      <>
        <p className="lsn-definition">A <b>support vector machine (SVM)</b> is a classifier that separates two classes with the boundary that has the <b>widest margin</b>: the widest empty "street" between the closest points of each class. Only those closest points, the <b>support vectors</b>, decide where the boundary goes. With <b>kernels</b> the same idea draws curved boundaries.</p>
        <p><b>In plain words:</b> among all the lines that split the two groups, pick the one that stays as far as possible from both, so small changes in new data are less likely to land on the wrong side.</p>
        <p>{`Our data: 24 flat listings. For each we know its size (m²) and how far its asking price was above a fair-value estimate (%), and whether it sold within 30 days (green) or not (red).`}</p>
      </>
    ),
    stage: at(0, <SvmStoryMovie phase={0} />),
    takeaway: 'SVM: the separating boundary with the widest margin, set by the support vectors.',
  },
  {
    title: 'Split the listings before training',
    body: (
      <>
        <p>{`As always, before learning: ${STRAIN.length} listings for training, ${SVAL.length} for validation (to choose settings such as C or the kernel) and ${STEST.length} for test (scored once at the end).`}</p>
        <p>One more preparation that matters a lot for SVMs: <b>scale the features</b>. An SVM measures distances, so a feature in m² (tens to hundreds) would swamp one in % (a few units). {`We standardise both on the training listings: size has mean ${SCALE.MS.toFixed(1)} m² and spread ${SCALE.SS.toFixed(1)}, the price gap mean ${SCALE.MG.toFixed(1)}% and spread ${SCALE.SG.toFixed(1)}. All widths below are in these standardised units.`}</p>
      </>
    ),
    stage: at(1, <SvmStoryMovie phase={1} />),
    takeaway: 'Split first; standardise features because SVMs measure distances.',
  },
  {
    title: 'Listings become points',
    body: (
      <>
        <p>Each training listing becomes a point: size along the bottom, price gap up the side, coloured by its label y = +1 (sold fast) or y = −1 (did not).</p>
        <p>The pattern is visible already: listings priced close to or below the estimate sell, overpriced ones do not, and large flats can carry a slightly higher gap. The two groups are separated by an empty band. A <b>linear classifier</b> is a straight line w·x + b = 0: points with w·x + b &gt; 0 are predicted +1, the rest −1.</p>
      </>
    ),
    stage: at(2, <SvmStoryMovie phase={2} />),
    takeaway: 'Each example is a point x with a label y ∈ {+1, −1}.',
  },
  {
    title: 'Many lines separate them: which one?',
    body: (
      <>
        <p>{`When two groups can be split by a line at all, infinitely many lines do it. The stage shows ${CANDIDATES.length} of them; each classifies all ${STRAIN.length} training listings correctly, so training accuracy cannot choose between them.`}</p>
        <p>{`Look at the shaded street around each line, how far it can widen before touching a listing: ${CANDIDATES.map((c) => c.width.toFixed(2)).join(', ')}. A line that passes close to some points is fragile: a new listing only slightly different would fall on the wrong side. The SVM's answer is to choose the line with the widest street, here ${f2(HARD.width)}.`}</p>
      </>
    ),
    stage: at(3, <SvmStoryMovie phase={3} />),
    takeaway: 'Many lines fit; the SVM picks the one with the widest margin.',
  },
  {
    title: 'The widest street, as an optimisation problem',
    body: (
      <>
        <p>Scale w and b so the closest points satisfy w·x + b = ±1: those are the street's edges. The distance from a point to the line is |w·x + b| / ‖w‖, so each edge is 1/‖w‖ away and the street is <b>2/‖w‖</b> wide. Making it widest means making ‖w‖ smallest, while every point stays on its correct side, outside the street:</p>
        <Tex block>{String.raw`\min_{\mathbf w,\,b}\ \tfrac12\lVert\mathbf w\rVert^2\quad\text{subject to}\quad y_i(\mathbf w^\top\mathbf x_i + b)\ \ge\ 1\ \text{ for every } i`}</Tex>
        <p>{`This is the hard-margin SVM. It is a convex problem (a bowl with one bottom), so the answer is unique. For our listings: w = [${f2(HARD.w[0])}, ${f2(HARD.w[1])}] (price gap, size), b = ${f2(HARD.b)}, ‖w‖ = ${f2(HARD.wNorm)}, width = 2/‖w‖ = ${f2(HARD.width)}. The large negative weight on the price gap says what the data says: overpricing is what stops a sale.`}</p>
      </>
    ),
    stage: at(4, <SvmStoryMovie phase={4} />),
    takeaway: 'Width = 2/‖w‖; maximise it by minimising ½‖w‖² with all points outside the street.',
  },
  {
    title: 'Support vectors: the points that hold the street',
    body: (
      <>
        <p>{`Only ${HARD.sv.length} of the ${STRAIN.length} training listings touch the street's edges (y(w·x + b) = 1 exactly). These are the support vectors, ringed on the stage. The other ${STRAIN.length - HARD.sv.length} could move anywhere outside the street, or be deleted, and the boundary would not change: watch the listing at ${DROP_NON_SV.size} m², ${DROP_NON_SV.gap}% disappear while the street stays put.`}</p>
        <p>Solving the problem with Lagrange multipliers (the <b>dual</b> form) shows why: the solution is a weighted sum of training points, and the weight αᵢ is zero for every point that is not on the edge.</p>
        <Tex block>{String.raw`\mathbf w = \sum_i \alpha_i\, y_i\,\mathbf x_i,\qquad \alpha_i > 0\ \text{only for support vectors}`}</Tex>
        <p>The dual only ever needs dot products xᵢ·xⱼ between points. That small detail is what makes kernels possible later.</p>
      </>
    ),
    stage: at(5, <SvmStoryMovie phase={5} />),
    takeaway: 'Only the support vectors (αᵢ > 0) define the boundary.',
  },
  {
    title: 'The hinge loss',
    body: (
      <>
        <p>To train with gradient descent, and to allow mistakes later, the constraint is turned into a loss. For a point with margin m = y(w·x + b):</p>
        <Tex block>{String.raw`\text{hinge}(m) = \max(0,\ 1 - m)`}</Tex>
        <p>Points safely outside the street (m ≥ 1) cost nothing. Points inside the street cost a little, and points on the wrong side cost more, growing linearly. Compared with logistic regression's log loss, which never reaches exactly zero, the hinge stops caring once a point is far enough away: that is why only the support vectors end up mattering.</p>
      </>
    ),
    stage: at(6, <HingeMovie />),
    takeaway: 'Hinge loss max(0, 1 − y·f(x)): zero outside the street, linear inside it.',
  },
  {
    title: 'Training: epoch by epoch on the hinge loss',
    body: (
      <>
        <p>The training objective adds the hinge losses to the width term:</p>
        <Tex block>{String.raw`L(\mathbf w,b) = \frac{\lambda}{2}\lVert\mathbf w\rVert^2 + \frac1n\sum_i \max\big(0,\ 1 - y_i(\mathbf w^\top\mathbf x_i + b)\big)`}</Tex>
        <p>{`Each epoch looks at all ${STRAIN.length} listings; every listing still inside the street or on the wrong side pulls w and b towards classifying it with a margin, while the λ‖w‖² term (λ = ${GD_LAMBDA}) keeps pushing the street wider. Learning rate ${GD_LR}, starting from w = 0.`}</p>
        <p>{`Watch the readout: ${SGD[0].viol} listings violate the margin at epoch 0, ${SGD[5].viol} at epoch 5, ${SGD[10].viol} at epoch 10 and ${g60.viol} at epoch ${GD_EPOCHS}, when the street is ${f2(2 / Math.hypot(g60.w[0], g60.w[1]))} wide, close to the exact best of ${f2(HARD.width)}. Real libraries (LIBSVM, LIBLINEAR) solve the dual with faster specialised methods (SMO, coordinate descent), but they reach the same street.`}</p>
      </>
    ),
    stage: at(7, <SvmStoryMovie phase={6} />),
    takeaway: 'Gradient steps on λ/2‖w‖² + mean hinge widen the street and push points out of it.',
  },
  {
    title: 'Soft margin: the C knob',
    body: (
      <>
        <p>Real data is rarely cleanly separable. Two odd listings join the training set: a cheap flat that did not sell (it needed repairs) and an overpriced one that sold anyway. Now no street is empty, and the hard-margin problem has no solution.</p>
        <p>The <b>soft-margin SVM</b> gives each point a slack ξᵢ ≥ 0 (how far it intrudes) and pays C per unit of slack:</p>
        <Tex block>{String.raw`\min\ \tfrac12\lVert\mathbf w\rVert^2 + C\sum_i \xi_i\quad\text{s.t.}\quad y_i(\mathbf w^\top\mathbf x_i+b)\ \ge\ 1-\xi_i`}</Tex>
        <p>{`Switch C on the stage. Small C (0.1): a wide street of ${f2(soft01.width)}, ${soft01.sv.length} support vectors, ${soft01.inside} listings tolerated inside it. Large C (100): a narrow street of ${f2(soft100.width)} and only ${soft100.sv.length} support vectors. The two odd listings stay on the wrong side for every C (no line can fix them). Validation and test are ${pct(soft1.val)} for all three here; on noisier data C is chosen by cross-validation. Small C = stronger regularisation (bias), large C = fit the training data harder (variance).`}</p>
      </>
    ),
    stage: at(8, <SoftMarginMovie />),
    takeaway: 'C trades margin width against violations: small C = wide, tolerant; large C = narrow, strict.',
  },
  {
    title: 'Predict a new listing, then check',
    body: (
      <>
        <p>{`To classify a new listing, standardise it with the training means and spreads, compute the score w·x + b, and look at its sign. A new ${NEW_L.size} m² flat priced ${NEW_L.gap}% above the estimate scores ${f2(NEW_SCORE)}: ${NEW_SCORE >= 0 ? 'positive, so it is predicted to sell within 30 days' : 'negative, so it is predicted not to'}. The score is well below 1, so the listing sits inside the street: a low-confidence call.`}</p>
        <p>{`Then the held-out listings fly in: validation ${Math.round(HARD_ACC.val * SVAL.length)}/${SVAL.length} and test ${Math.round(HARD_ACC.test * STEST.length)}/${STEST.length} correct. The score is a distance, not a probability; when probabilities are needed, libraries fit a logistic curve to the scores afterwards (Platt scaling).`}</p>
      </>
    ),
    stage: at(9, <SvmStoryMovie phase={7} />),
    takeaway: 'Predict with the sign of w·x + b; |score| < 1 means inside the street (less sure).',
  },
  {
    title: 'The kernel trick: when no line works',
    body: (
      <>
        <p>{`A different question: flats around a metro station, placed by km east and north. The ${RING.filter((f) => f.y > 0).length} close to the station sold fast; the ${RING.filter((f) => f.y < 0).length} far away did not. On the map the fast ones form a disc surrounded by the slow ones: no straight line separates them, and a linear SVM gets only ${pct(RING_MODELS.linear.acc)} right.`}</p>
        <p>{`Add a third feature, z = east² + north² (squared distance from the station), and lift every flat to that height. The near flats stay low (z ≤ ${LIFT.inner.toFixed(1)}), the far ones rise (z ≥ ${LIFT.outer.toFixed(1)}), and a flat plane at z = ${LIFT.plane.toFixed(1)} separates them perfectly. A plane in the lifted space is a circle on the map.`}</p>
        <p>The trick: the dual only needs dot products, so we never compute the lifted features. A <b>kernel</b> K(x, x′) returns the dot product in the lifted space directly:</p>
        <Tex block>{String.raw`f(\mathbf x) = \sum_i \alpha_i\,y_i\,K(\mathbf x_i,\mathbf x) + b`}</Tex>
      </>
    ),
    stage: at(10, <KernelLiftMovie />),
    takeaway: 'Kernels compute dot products in a lifted space, so a linear separator there is curved here.',
  },
  {
    title: 'Kernels: linear, polynomial, RBF',
    body: (
      <>
        <ul>
          <li><b>Linear</b> K = x·x′: a straight line. {`On the ring: ${pct(RING_MODELS.linear.acc)}, using ${RING_MODELS.linear.sv} support vectors (almost every point is a violation).`}</li>
          <li><b>Polynomial</b> K = (x·x′ + 1)ᵈ: curves of degree d. {`Degree 2 contains the squares, so it finds the circle: ${pct(RING_MODELS.poly.acc)} with only ${RING_MODELS.poly.sv} support vectors.`}</li>
          <li><b>RBF (Gaussian)</b> K = exp(−γ‖x − x′‖²): similarity that fades with distance, able to draw any shape. γ sets how far each point's influence reaches. {`γ = 0.1: smooth, ${RING_MODELS.rbf0.sv} support vectors. γ = 1: ${RING_MODELS.rbf1.sv}. γ = 10: every point is its own island, ${RING_MODELS.rbf2.sv} of ${RING.length} support vectors: memorising, a sign of overfitting even at 100% training accuracy.`}</li>
        </ul>
        <p>RBF is the usual default. C and γ are tuned together with a grid search and cross-validation, always on scaled features.</p>
      </>
    ),
    stage: at(11, <KernelsMovie />),
    takeaway: 'Linear for many features, polynomial for interactions, RBF (tune C and γ) as the default.',
  },
  {
    title: 'SVR, multi-class, and when to use an SVM',
    body: (
      <>
        <p><b>Support vector regression (SVR)</b> turns the idea around for numbers: fit a tube of half-width ε around the line; errors inside the tube cost nothing, and only points outside it (the support vectors) pull on the line. {`On the house prices with ε = ${EPS} lakh: ${SVR.inside} houses inside the tube, ${SVR.outside} outside.`}</p>
        <ul>
          <li><b>Multi-class</b>: SVMs are binary; for k classes use one-vs-rest (k models) or one-vs-one (k(k−1)/2 models, LIBSVM's default) and vote.</li>
          <li><b>Strengths</b>: strong on small and medium datasets, robust in high dimensions (text, genes), a unique optimum, and only support vectors kept for prediction.</li>
          <li><b>Weaknesses</b>: kernel training grows roughly with n² to n³ (slow beyond ~100k rows), needs scaling and careful C/γ tuning, gives no probabilities by default.</li>
        </ul>
        <dl className="lsn-qa"><dt>SVM or logistic regression?</dt><dd>Both are linear classifiers with different losses (hinge vs log). Logistic gives probabilities; SVM gives a max-margin boundary and kernels. On many features both perform similarly.</dd></dl>
        <dl className="lsn-qa"><dt>What happens if you forget to scale?</dt><dd>The large-unit feature dominates the distances and the margin; the boundary ends up almost ignoring the other features.</dd></dl>
      </>
    ),
    stage: at(12, <SvrMovie />),
    takeaway: 'SVR fits an ε-tube; SVMs shine on small, high-dimensional data with scaled features.',
  },
];

export default function LcSupportVectorMachines({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
