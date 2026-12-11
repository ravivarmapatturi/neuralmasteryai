import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { SVMS } from '../three/learn/ml1Math';
import { f2 } from '../three/learn/ml1Plot';
import { LIFT_T, LiftMovie, MarginMovie } from '../three/learn/SvmScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [S0, S1, S2] = SVMS;

const STEPS: LessonStep[] = [
  {
    title: 'The margin as a distance',
    body: (
      <>
        <p className="lsn-definition">A <b>support vector machine (SVM)</b> finds the boundary that separates two classes with the widest possible margin, defined by the closest training points (the support vectors); <b>kernels</b> let it draw non-linear boundaries, and <b>SVR</b> applies the same idea to regression.</p>
        <p>A linear classifier predicts with the sign of <Tex>{String.raw`\mathbf{w}^\top\mathbf{x} + b`}</Tex>. Many lines separate two classes; the SVM picks the one farthest from both. The distance of a point to the boundary is</p>
        <Tex block>{String.raw`\frac{|\mathbf{w}^\top\mathbf{x} + b|}{\lVert\mathbf{w}\rVert}`}</Tex>
        <p>Fix the scale so the closest points satisfy <Tex>{String.raw`y_i(\mathbf{w}^\top\mathbf{x}_i + b) = 1`}</Tex>. Then the gap between the two margin lines is <Tex>{String.raw`2/\lVert\mathbf{w}\rVert`}</Tex>.</p>
      </>
    ),
    stage: <MarginMovie start={2} />,
    takeaway: 'Margin width = 2/‖w‖ once the closest points sit at y(wᵀx+b) = 1.',
  },
  {
    title: 'Maximising the margin',
    body: (
      <>
        <p>Maximising 2/‖w‖ is minimising ‖w‖², a convex quadratic program:</p>
        <Tex block>{String.raw`\min_{\mathbf{w},b}\ \tfrac12\lVert\mathbf{w}\rVert^2 \quad\text{s.t.}\quad y_i(\mathbf{w}^\top\mathbf{x}_i + b) \ge 1\ \ \forall i`}</Tex>
        <p>A wide margin means small changes in the inputs do not flip predictions, which is the intuition behind the SVM's good generalisation in high dimensions.</p>
      </>
    ),
    stage: <MarginMovie start={2} />,
    takeaway: 'Hard-margin SVM: min ½‖w‖² subject to every point outside the margin.',
  },
  {
    title: 'The dual, and why only support vectors matter',
    body: (
      <>
        <p>With Lagrange multipliers α_i ≥ 0, the solution is a weighted sum of training points:</p>
        <Tex block>{String.raw`\mathbf{w} = \sum_i \alpha_i y_i \mathbf{x}_i, \qquad \max_{\boldsymbol\alpha}\ \sum_i\alpha_i - \tfrac12\sum_{i,j}\alpha_i\alpha_j y_i y_j\,\mathbf{x}_i^\top\mathbf{x}_j`}</Tex>
        <p>Most α_i end up exactly 0. Only points on or inside the margin, the <b>support vectors</b>, have α_i &gt; 0. Delete any other point and the boundary does not move.</p>
        <p>{`The stage solves this dual by coordinate descent. With C = 1, ${S1.sv.length} of the 25 points are support vectors.`}</p>
      </>
    ),
    stage: <MarginMovie start={1} />,
    takeaway: 'w = Σ αᵢyᵢxᵢ; only support vectors (α > 0) shape the boundary.',
  },
  {
    title: 'Soft margins and the hinge loss',
    body: (
      <>
        <p>Real data overlaps, so allow violations ξ_i at a price C:</p>
        <Tex block>{String.raw`\min\ \tfrac12\lVert\mathbf{w}\rVert^2 + C\sum_i \max\big(0,\ 1 - y_i(\mathbf{w}^\top\mathbf{x}_i+b)\big)`}</Tex>
        <p>The max(0, 1 − y·f) term is the <b>hinge loss</b>: zero for points safely outside the margin, linear inside it. In the dual, C simply caps each α_i.</p>
        <p>{`On the toy (one blue point planted among the orange): C = 0.05 gives a margin ${f2(S0.width)} wide with ${S0.sv.length} support vectors; C = 1 narrows it to ${f2(S1.width)} (${S1.sv.length} SVs); C = 100 to ${f2(S2.width)} (${S2.sv.length} SVs). One training point stays misclassified at every C: no line can fix it.`}</p>
      </>
    ),
    stage: <MarginMovie start={0} />,
    takeaway: 'Hinge loss + C: small C = wide soft margin, large C = narrow hard margin.',
  },
  {
    title: 'Curved boundaries without curved features',
    body: (
      <>
        <p>The dual only uses inner products x_iᵀx_j. Replace them by a <b>kernel</b> <Tex>{String.raw`K(\mathbf{x}_i,\mathbf{x}_j) = \phi(\mathbf{x}_i)^\top\phi(\mathbf{x}_j)`}</Tex> and the SVM works in the feature space φ without ever computing φ.</p>
        <p>{`The stage does it explicitly: 16 points on a line, orange in the middle, cannot be split by one threshold. Mapping x → (x, x²/3) makes them linearly separable; the linear SVM's line there is the rule |x| < ${f2(LIFT_T)} back on the original line.`}</p>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>RBF</b><Tex>{String.raw`K = \exp(-\gamma\lVert\mathbf{x}-\mathbf{x}'\rVert^2)`}</Tex>: the default; γ sets how local each support vector's influence is.</li>
          <li style={def('#2563eb')}><b>Polynomial</b><Tex>{String.raw`K = (\mathbf{x}^\top\mathbf{x}' + c)^d`}</Tex>.</li>
        </ul>
      </>
    ),
    stage: <LiftMovie />,
    takeaway: 'Kernel trick: inner products in a lifted space, curved boundaries for free.',
  },
  {
    title: 'SVR, probabilities and scale',
    body: (
      <>
        <p><b>Support Vector Regression</b> fits a tube of half-width ε: errors inside it cost nothing, outside they cost linearly (ε-insensitive loss). Only points on or outside the tube become support vectors.</p>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>Probabilities</b>SVM scores are not probabilities; Platt scaling fits a sigmoid on top (sklearn <code>probability=True</code>, with internal CV).</li>
          <li style={def('#16a34a')}><b>Many classes</b>One-vs-one (sklearn SVC) or one-vs-rest.</li>
          <li style={def('#dc2626')}><b>Scale</b>Kernel SVMs cost O(n²) to O(n³): fine to ~10⁵ rows; beyond, use a linear SVM or SGD with hinge loss. Always standardise features.</li>
        </ul>
      </>
    ),
    stage: <LiftMovie />,
    takeaway: 'SVR uses an ε-tube; Platt scaling for probabilities; kernels scale poorly in n.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What are support vectors?</dt><dd>Training points on or inside the margin (α &gt; 0); the boundary depends only on them.</dd></dl>
        <dl className="lsn-qa"><dt>What does C control?</dt><dd>The penalty on margin violations: large C fits training data tightly (narrow margin, overfit risk), small C allows more violations (wider margin).</dd></dl>
        <dl className="lsn-qa"><dt>What is the kernel trick?</dt><dd>The dual uses only inner products, so replacing them with K(x, x′) trains a linear classifier in a high-dimensional feature space without computing it.</dd></dl>
        <dl className="lsn-qa"><dt>Write the hinge loss.</dt><dd>max(0, 1 − y·f(x)).</dd></dl>
        <dl className="lsn-qa"><dt>When avoid kernel SVMs?</dt><dd>Very large n (quadratic memory/time), or when calibrated probabilities are central.</dd></dl>
      </>
    ),
    stage: <MarginMovie start={1} />,
    takeaway: 'Margin, dual, support vectors, hinge + C, kernels, SVR.',
  },
];

export default function LcSupportVectorMachines({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
