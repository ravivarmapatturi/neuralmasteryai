import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { HingeMovie, MarginMovie } from '../three/learn/SvmHouse3D';
import { SVMS } from '../three/learn/svmHouses';

const pct = (v: number) => `${Math.round(v * 100)}%`, f2 = (v: number) => v.toFixed(2);
const FLOW = ['The widest street', 'Support vectors', 'The hinge loss', 'Soft margin: C', 'Kernels'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="SVM flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [s001, , s1, s100] = SVMS;

const STEPS: LessonStep[] = [
  {
    title: 'What a support vector machine is',
    body: (
      <>
        <p className="lsn-definition">A <b>support vector machine (SVM)</b> is a classifier that separates two classes with the boundary that has the <b>widest margin</b>: the largest gap to the nearest training points of either class. A soft-margin SVM allows some points inside the margin or on the wrong side, controlled by a parameter C.</p>
        <p>Back to the agency's 200 listings: did a house sell within 30 days (green) or not (red), given its <b>price gap</b> (asking price minus fair price) and its <b>size</b>? Logistic regression drew one line through these points. Many lines separate them about equally well; which one is best?</p>
        <p>The SVM's answer: the one in the middle of the <b>widest street</b> between the classes (purple line, dashed edges). A line with room on both sides is less likely to flip its answer for a new house that lands near it.</p>
      </>
    ),
    stage: at(0, <MarginMovie start={1} />),
    takeaway: 'SVM: the separating line with the widest margin.',
  },
  {
    title: 'Support vectors: the points that hold the street',
    body: (
      <>
        <p>Only the points on the edge of the street, or inside it, decide where it goes. These are the <b>support vectors</b> (ringed on the stage). Move any other point a little and the line does not change at all.</p>
        <p>{`With C = 1, ${s1.sv} of the 140 training listings are support vectors. The model can be written using only those points, which keeps it compact and is what makes the kernel trick (step 5) possible.`}</p>
        <Tex block>{String.raw`f(\mathbf{x}) = \mathbf{w}\cdot\mathbf{x} + b,\qquad \text{predict sold fast if } f(\mathbf{x}) \ge 0,\qquad \text{margin width} = \frac{2}{\lVert \mathbf{w}\rVert}`}</Tex>
      </>
    ),
    stage: at(1, <MarginMovie start={1} />),
    takeaway: 'Only the points on or inside the margin (support vectors) shape the boundary.',
  },
  {
    title: 'The hinge loss',
    body: (
      <>
        <p>Training an SVM minimises the <b>hinge loss</b> plus a term that keeps the margin wide:</p>
        <Tex block>{String.raw`\min_{\mathbf{w},b}\; \tfrac12\lVert\mathbf{w}\rVert^2 + C\sum_i \max\big(0,\; 1 - y_i f(\mathbf{x}_i)\big)`}</Tex>
        <p>For each training point, y·f(x) is its margin: positive when it is on the correct side, larger the further away. The hinge loss is zero once the margin reaches 1: a point safely on the right side costs nothing, however far it is. Logistic regression's log loss never reaches zero, so every point keeps pulling a little.</p>
        <p>That flat zero region is exactly why only the support vectors matter.</p>
      </>
    ),
    stage: at(2, <HingeMovie />),
    takeaway: 'Hinge loss = 0 for points safely on the right side; only near points count.',
  },
  {
    title: 'Soft margin: the C knob',
    body: (
      <>
        <p>Real data overlaps, so some points must end up inside the street or on the wrong side. C sets how much each such violation costs:</p>
        <ul>
          <li>{`Small C (0.01): violations are cheap, so the street is wide (${f2(s001.width)}) and ${s001.sv} points act as support vectors.`}</li>
          <li>{`Large C (100): violations are expensive, so the street narrows (${f2(s100.width)}) to classify more training points correctly, with ${s100.sv} support vectors.`}</li>
        </ul>
        <p>{`Here validation accuracy is ${pct(s001.val)} for every C we tried: the classes overlap, and the line's direction barely changes. On other data small C can underfit and large C can overfit; choose C by cross-validation, after scaling the features.`}</p>
      </>
    ),
    stage: at(3, <MarginMovie start={0.01} />),
    takeaway: 'Small C: wide, forgiving margin. Large C: narrow margin, fewer violations.',
  },
  {
    title: 'Kernels: curved boundaries',
    body: (
      <>
        <p>A straight line cannot separate classes that form rings or blobs. The <b>kernel trick</b> lets an SVM work as if the points were mapped into a much richer feature space (for example all squared and cross terms), without ever computing that space: it only needs a similarity between pairs of points, the kernel.</p>
        <ul>
          <li><b>Linear</b>: the plain dot product, as on the stage.</li>
          <li><b>Polynomial</b>: curved boundaries of a chosen degree.</li>
          <li><b>RBF (Gaussian)</b>: similarity falls with distance; very flexible. Its width γ is a second knob next to C.</li>
        </ul>
        <dl className="lsn-qa"><dt>What are support vectors?</dt><dd>The training points on or inside the margin; they alone determine the boundary.</dd></dl>
        <dl className="lsn-qa"><dt>What does C control?</dt><dd>The cost of margin violations: small C, wider margin and more tolerance; large C, narrower margin.</dd></dl>
        <dl className="lsn-qa"><dt>SVM vs logistic regression?</dt><dd>Hinge vs log loss: SVM focuses on points near the boundary and gives no probabilities by default; logistic regression uses every point and outputs probabilities.</dd></dl>
      </>
    ),
    stage: at(4, <MarginMovie start={100} />),
    takeaway: 'Kernels give SVMs curved boundaries via pairwise similarities.',
  },
];

export default function LcSupportVectorMachines({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
