import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AddMovie, BasisMovie, DotMovie, MatrixMovie, MultiplyMovie, VectorMovie } from '../three/learn/LinAlgBasics3D';
import { MsrPowerMovie, MsrTransformMovie } from '../three/learn/MsrLinAlgScenes';
import { POWER, svd2, MSR_MATS } from '../three/learn/MsrLinAlgMath';

const SH = svd2(MSR_MATS.shear.M);
const FLOW = ['Vector', 'Add & scale', 'Dot product', 'Basis', 'Matrix', 'Multiply', 'Circle → ellipse', 'Rank', 'Eigenvectors', 'SVD'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Linear algebra flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What a vector is',
    body: (
      <>
        <p className="lsn-definition"><b>Linear algebra</b> is the mathematics of vectors, matrices and linear transformations: dot products, matrix multiplication, eigenvalues and decompositions. Machine learning represents data and model parameters as vectors and matrices, so almost every computation is linear algebra.</p>
        <p>Start with the smallest piece. A <b>vector</b> is an ordered list of numbers. Our running example is <b>a = (3, 1)</b>.</p>
        <p>Draw it on a grid: start at the origin, walk 3 steps right (the first number), then 1 step up (the second number). The arrow from the origin to where you stopped <i>is</i> the vector. So a vector has a <b>direction</b> (where it points) and a <b>length</b>, which by Pythagoras is √(3² + 1²) ≈ 3.16.</p>
        <p>In ML, a house with size 3 (hundred m²) and 1 bathroom, a word embedding with 768 numbers, a model's weights: all vectors. We can only draw two numbers, but every rule in this lesson works the same with 768.</p>
      </>
    ),
    stage: at(0, <VectorMovie />),
    takeaway: 'A vector = a list of numbers = an arrow with a direction and a length.',
  },
  {
    title: 'Adding and scaling vectors',
    body: (
      <>
        <p>Take a second vector, <b>b = (1, 2)</b>. To add them, place b's tail at a's tip: where you end up is <b>a + b</b>. In numbers you just add matching entries: (3 + 1, 1 + 2) = (4, 3).</p>
        <p>To <b>scale</b> a vector, multiply every entry by the same number: 2a = (6, 2). The arrow keeps its direction and becomes twice as long. A negative number flips it around.</p>
        <p>These two moves, adding and scaling, are all "linear" means. Everything else in this lesson is built from them.</p>
      </>
    ),
    stage: at(1, <AddMovie />),
    takeaway: 'Add = tip to tail (add entries); scale = stretch (multiply entries).',
  },
  {
    title: 'The dot product: how much two arrows agree',
    body: (
      <>
        <p>The <b>dot product</b> takes two vectors and returns one number. By numbers, multiply matching entries and add them up: a · b = 3·1 + 1·2 = 5.</p>
        <p>Why is that useful? Shine a light straight down onto a and look at the <b>shadow</b> b casts on it (the purple segment on the stage). The dot product is the length of a times that shadow:</p>
        <Tex block>{String.raw`\mathbf{a}\cdot\mathbf{b} = \lVert\mathbf{a}\rVert \times \underbrace{\lVert\mathbf{b}\rVert\cos\theta}_{\text{shadow of } \mathbf{b} \text{ on } \mathbf{a}}`}</Tex>
        <p>Try the angles on the stage:</p>
        <ul>
          <li><b>θ = 0°</b>: b lies along a, the shadow is all of b, cos 0° = 1, the dot product is as large as it can be.</li>
          <li><b>θ = 90°</b>: b stands straight up from a, it casts no shadow, cos 90° = 0, so a · b = 0. Perpendicular vectors have nothing in common.</li>
          <li><b>θ = 180°</b>: b points the opposite way, the shadow falls backwards, cos 180° = −1, the dot product is negative.</li>
        </ul>
        <p>Divide by both lengths and only cos θ remains: the <b>cosine similarity</b>, from −1 (opposite) through 0 (unrelated) to 1 (same direction). That is how search engines and RAG systems compare embeddings.</p>
      </>
    ),
    stage: at(2, <DotMovie />),
    takeaway: 'a · b = |a| × (shadow of b on a); 0 when perpendicular, negative when opposite.',
  },
  {
    title: 'The basis: the building blocks of every vector',
    body: (
      <>
        <p>Two special vectors: <b>e₁ = (1, 0)</b>, one step right (red), and <b>e₂ = (0, 1)</b>, one step up (green). Together they are called the <b>standard basis</b>.</p>
        <p>"Basis" just means: a set of building blocks from which you can make every vector, in exactly one way, by scaling and adding. Our a = (3, 1) is 3 steps of e₁ plus 1 step of e₂: <b>a = 3e₁ + 1e₂</b>. The stage builds it block by block. The numbers in a vector are simply "how many of each building block".</p>
        <p>This is the key to the next step: if you know what happens to e₁ and e₂, you know what happens to every vector.</p>
      </>
    ),
    stage: at(3, <BasisMovie />),
    takeaway: 'Basis = building blocks; (3, 1) means 3·e₁ + 1·e₂.',
  },
  {
    title: 'A matrix moves every vector',
    body: (
      <>
        <p>A <b>matrix</b> is a grid of numbers. Our running example is</p>
        <Tex block>{String.raw`A = \begin{bmatrix} 2 & 1 \\ 0 & 1 \end{bmatrix}`}</Tex>
        <p>Think of A as a machine: a vector goes in, another vector comes out. Watch the stage: the whole grid moves at once. Lines stay straight, parallel lines stay parallel and the origin stays put; that is what makes it a <b>linear transformation</b>.</p>
        <p>Here is the trick that makes matrices easy to read. Follow the two building blocks:</p>
        <ul>
          <li>e₁ lands on <b>A e₁ = (2, 0)</b>: exactly the first column of A.</li>
          <li>e₂ lands on <b>A e₂ = (1, 1)</b>: exactly the second column.</li>
        </ul>
        <p>Since a = 3e₁ + 1e₂, it must land on 3·(2, 0) + 1·(1, 1) = <b>(7, 1)</b>. Both labels are drawn on the stage. Try the other matrices: stretch, rotate 90°, rank 1.</p>
      </>
    ),
    stage: at(4, <MatrixMovie start="A" />),
    takeaway: 'The columns of a matrix are where e₁ and e₂ land; everything else follows.',
  },
  {
    title: 'Multiplying a matrix by a vector, with numbers',
    body: (
      <>
        <p>The same answer, the way a computer does it: each entry of the output is one <b>row</b> of A dotted with a.</p>
        <Tex block>{String.raw`\begin{bmatrix} 2 & 1 \\ 0 & 1 \end{bmatrix}\begin{bmatrix} 3 \\ 1 \end{bmatrix} = \begin{bmatrix} 2\cdot 3 + 1\cdot 1 \\ 0\cdot 3 + 1\cdot 1 \end{bmatrix} = \begin{bmatrix} 7 \\ 1 \end{bmatrix}`}</Tex>
        <p>Two views, one result: "rows dotted with the input" (how you compute it) and "a mix of the columns" (how you picture it). A neural-network layer is exactly this, y = Wx + b, with thousands of rows: each output neuron is one row of W dotted with the input.</p>
      </>
    ),
    stage: at(5, <MultiplyMovie />),
    takeaway: 'Each output entry = one row · input; the output is a mix of the columns.',
  },
  {
    title: 'Every point at once: a circle becomes an ellipse',
    body: (
      <>
        <p>The purple ring is every vector of the same length, a circle. Apply A to all of them at once and watch where they go: because the grid is stretched and slanted, the circle turns into an <b>ellipse</b>. Its longest direction is where A stretches the most; its shortest where it stretches the least.</p>
        <p>The area also changes. The factor is the <b>determinant</b>: for A it is 2·1 − 1·0 = 2, so every shape doubles its area. Rotate 90° keeps the area (determinant 1).</p>
      </>
    ),
    stage: at(6, <MatrixMovie start="A" circle />),
    takeaway: 'A matrix turns circles into ellipses; the determinant is the area factor.',
  },
  {
    title: 'Rank: when a matrix flattens the plane',
    body: (
      <>
        <p>Pick <b>rank 1</b> on the stage. Its columns are (1, 0.5) and (2, 1), and the second is exactly twice the first: both building blocks land on the <b>same line</b>. Then every vector lands on that line too, the whole plane is flattened, and the circle collapses to a segment. Area becomes 0: the determinant is 1·1 − 2·0.5 = 0.</p>
        <p>The <b>rank</b> is the number of genuinely different directions the outputs can reach. Columns that are not multiples (or mixes) of each other are called <b>linearly independent</b>; rank = how many independent columns. Rank 2 here = full rank, rank 1 = one direction lost.</p>
        <p>Once flattened, you cannot undo it: many inputs land on the same output, so the matrix has no inverse. In ML, two features that are copies of each other make the data matrix rank-deficient, and linear regression's normal equation has no unique answer.</p>
      </>
    ),
    stage: at(7, <MatrixMovie start="rank1" circle />),
    takeaway: 'Rank = independent output directions; rank loss = determinant 0 = no inverse.',
  },
  {
    title: 'Eigenvectors: directions that only stretch',
    body: (
      <>
        <p>Most vectors get turned by a matrix. A few special directions do not: they only get longer or shorter. Those are <b>eigenvectors</b>, and the stretch factor is the <b>eigenvalue</b> λ:</p>
        <Tex block>{String.raw`A\mathbf{v} = \lambda\mathbf{v}`}</Tex>
        <p>For the symmetric matrix [[2, 1], [1, 2]], the direction (1, 1) is stretched 3× (λ = 3) and the direction (1, −1) is left as is (λ = 1). These are the axes of its ellipse.</p>
        <p>{`To find the biggest one, multiply any vector by the matrix again and again (re-scaling to length 1 each time): it swings towards the λ = 3 direction. On the stage, starting from (1, 0), the angle error goes ${POWER[1].angErr.toFixed(1)}°, ${POWER[2].angErr.toFixed(1)}°, ${POWER[3].angErr.toFixed(1)}°: about 3× smaller each step, the ratio λ₁ / λ₂. This is `}<b>power iteration</b>{`; Google's original PageRank is this loop on the web graph.`}</p>
      </>
    ),
    stage: at(8, <MsrPowerMovie />),
    takeaway: 'Av = λv: eigenvectors keep their direction; λ is the stretch.',
  },
  {
    title: 'SVD: every matrix is rotate, stretch, rotate',
    body: (
      <>
        <p>Every matrix, even a non-square one, can be written as three simple moves, the <b>singular value decomposition</b>:</p>
        <Tex block>{String.raw`A = U\,\Sigma\,V^{\top}`}</Tex>
        <p>rotate (Vᵀ), stretch along the axes (Σ), rotate again (U). The stretch factors, the <b>singular values</b>, are the half-lengths of the ellipse the circle becomes. {`For the shear matrix on the stage they are ${SH[0].s.toFixed(3)} and ${SH[1].s.toFixed(3)}.`}</p>
        <p>Keep only the biggest singular values and you get the best low-rank approximation of the matrix. That idea is behind PCA, LoRA fine-tuning, image compression and recommender systems.</p>
        <dl className="lsn-qa"><dt>What does a dot product of 0 mean?</dt><dd>The vectors are perpendicular: neither has any component along the other.</dd></dl>
        <dl className="lsn-qa"><dt>What are the columns of a matrix?</dt><dd>Where the basis vectors e₁, e₂, … land.</dd></dl>
        <dl className="lsn-qa"><dt>What does rank tell you?</dt><dd>How many independent directions the output spans; a square matrix below full rank has determinant 0 and no inverse.</dd></dl>
      </>
    ),
    stage: at(9, <MsrTransformMovie start="shear" />),
    takeaway: 'SVD exists for every matrix; truncating it gives the best low-rank approximation.',
  },
];

export default function LcLinearAlgebra({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
