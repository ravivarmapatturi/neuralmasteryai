import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AddMovie, BasisMovie, ColumnsMovie, DotMovie, EigenMovie, MatrixIntroMovie, MatrixMovie, MultiplyMovie, VectorMovie } from '../three/learn/LinAlgBasics3D';
import { MsrTransformMovie } from '../three/learn/MsrLinAlgScenes';
import { svd2, MSR_MATS } from '../three/learn/MsrLinAlgMath';

const SH = svd2(MSR_MATS.shear.M);
const FLOW = ['Vector', 'Add & scale', 'Dot product', 'Basis', 'Matrix', 'Multiply', 'Columns', 'Transformation', 'Determinant', 'Rank', 'Eigenvectors', 'SVD'];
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
        <p><b>In 3D</b> we need a third building block, one step up out of the page: e₁ = (1, 0, 0), e₂ = (0, 1, 0), e₃ = (0, 0, 1). Then (3, 1, 2) = 3e₁ + 1e₂ + 2e₃. A vector with 768 numbers simply uses 768 building blocks.</p>
        <p>Remember this: the numbers in a vector are just "how many of each building block". It will make matrices easy.</p>
      </>
    ),
    stage: at(3, <BasisMovie />),
    takeaway: 'Basis = building blocks; (3, 1) means 3·e₁ + 1·e₂.',
  },
  {
    title: 'What a matrix is',
    body: (
      <>
        <p>A <b>matrix</b> is a rectangle of numbers, arranged in <b>rows</b> (across) and <b>columns</b> (down). Our running example has 2 rows and 2 columns:</p>
        <Tex block>{String.raw`A = \begin{bmatrix} 2 & 1 \\ 0 & 1 \end{bmatrix}`}</Tex>
        <p>Row 1 is (2, 1). Column 1 is (2, 0), reading downwards. The stage lights them up one after the other.</p>
        <p>What is it for? Think of A as a <b>machine</b>: you put a vector in, and a new vector comes out. Put in a = (3, 1) and out comes (7, 1). The next step shows exactly how those numbers are made.</p>
        <p>In ML a matrix is everywhere: a table of data (one row per house, one column per feature) or the weights of a neural-network layer.</p>
      </>
    ),
    stage: at(4, <MatrixIntroMovie />),
    takeaway: 'Matrix = rows × columns of numbers = a machine that turns one vector into another.',
  },
  {
    title: 'How the machine works: multiply row by row',
    body: (
      <>
        <p>To get each number of the output, take one row of A and the vector a, multiply the numbers that line up, and add:</p>
        <ul>
          <li>Row 1 is (2, 1), a is (3, 1): 2 × 3 + 1 × 1 = <b>7</b>. That is the first output number.</li>
          <li>Row 2 is (0, 1), a is (3, 1): 0 × 3 + 1 × 1 = <b>1</b>. That is the second.</li>
        </ul>
        <p>So A turns (3, 1) into (7, 1). "Multiply what lines up and add" is exactly the dot product from step 3: each output number is one row · a.</p>
        <p>A neural-network layer does this with thousands of rows: each output neuron is one row of weights · the input.</p>
      </>
    ),
    stage: at(5, <MultiplyMovie />),
    takeaway: 'Each output number = one row of A · a.',
  },
  {
    title: 'Where do the building blocks go? The columns',
    body: (
      <>
        <p>Now a shortcut that makes matrices easy to picture. Put the building blocks through the machine:</p>
        <ul>
          <li>A × e₁ = A × (1, 0) = (2·1 + 1·0, 0·1 + 1·0) = <b>(2, 0)</b>. That is column 1 of A.</li>
          <li>A × e₂ = A × (0, 1) = (2·0 + 1·1, 0·0 + 1·1) = <b>(1, 1)</b>. That is column 2 of A.</li>
        </ul>
        <p>So <b>the columns of a matrix tell you where e₁ and e₂ land</b>. And since a = 3e₁ + 1e₂ (step 4), a must land on 3 × (2, 0) + 1 × (1, 1) = (7, 1): the same answer as multiplying row by row. The stage builds it with 3 red steps and 1 green step.</p>
      </>
    ),
    stage: at(6, <ColumnsMovie />),
    takeaway: 'Column 1 = where e₁ lands, column 2 = where e₂ lands.',
  },
  {
    title: 'A linear transformation: the whole grid moves',
    body: (
      <>
        <p>A machine that moves every vector is called a <b>transformation</b>. Watch what A does to <b>every</b> point at once: the light grid is the old grid, the blue grid is where each of its points lands.</p>
        <p>It is called <b>linear</b> because three things stay true: straight lines stay straight, evenly spaced lines stay evenly spaced, and the origin does not move. Every matrix moves space this way, and every such move is a matrix.</p>
        <p>Try the buttons: <b>stretch</b> pulls the grid wider, <b>rotate 90°</b> turns it, <b>rank 1</b> squashes it flat. In each case the red and green arrows land on the matrix's columns.</p>
      </>
    ),
    stage: at(7, <MatrixMovie start="A" />),
    takeaway: 'Linear transformation = move every point; lines stay straight and evenly spaced, origin fixed.',
  },
  {
    title: 'The determinant: how much area grows',
    body: (
      <>
        <p>Follow one small shape, the 1 × 1 square built from e₁ and e₂ (area 1). After A it becomes a slanted shape built from the two columns, (2, 0) and (1, 1). Its area is now 2.</p>
        <p>That number is the <b>determinant</b>. For a 2 × 2 matrix [a b; c d] it is a·d − b·c; for A that is 2·1 − 1·0 = 2. Every shape A touches doubles its area.</p>
        <ul>
          <li>Determinant 1 (rotate): area unchanged.</li>
          <li>Determinant 0 (rank 1): the square is squashed flat, area 0 (next step).</li>
        </ul>
      </>
    ),
    stage: at(8, <MatrixMovie start="A" circle />),
    takeaway: 'Determinant = area of the transformed 1×1 square (a·d − b·c).',
  },
  {
    title: 'Rank: when the grid gets squashed flat',
    body: (
      <>
        <p>Look at the rank-1 matrix [1 2; 0.5 1]. Its columns are (1, 0.5) and (2, 1), and (2, 1) is just 2 × (1, 0.5): both building blocks land on the <b>same line</b>. So every vector lands on that line, the 1 × 1 square becomes a flat line, and its area (the determinant) is 0.</p>
        <p>The <b>rank</b> counts how many different directions the outputs can still point in. Here only one: rank 1. Our A keeps two: rank 2, "full rank".</p>
        <p>Squashing cannot be undone: many inputs now land on the same output, so there is no way back (no inverse). In ML this happens when two features are copies of each other.</p>
      </>
    ),
    stage: at(9, <MatrixMovie start="rank1" circle />),
    takeaway: 'Rank = number of directions left; flattened = determinant 0 = no way back.',
  },
  {
    title: 'Eigenvectors: arrows that do not turn',
    body: (
      <>
        <p>Take a new matrix S = [2 1; 1 2] and put eight arrows through it. Most of them <b>change direction</b>: (1, 0) becomes (2, 1), it turned.</p>
        <p>But two directions do not turn, they only get longer or shorter:</p>
        <ul>
          <li>(1, 1) becomes (3, 3): same line, 3 times longer.</li>
          <li>(−1, 1) becomes (−1, 1): same line, same length.</li>
        </ul>
        <p>These special directions are the <b>eigenvectors</b> of S, and how much each one is stretched is its <b>eigenvalue</b>, written λ: here 3 and 1. In symbols, S v = λ v: "S does to v nothing but stretch it".</p>
        <p>Why care? Eigenvectors are a matrix's natural directions. PCA finds the directions in which data varies most this way, and Google's PageRank is the top eigenvector of the web's link matrix.</p>
      </>
    ),
    stage: at(10, <EigenMovie />),
    takeaway: 'Eigenvector = a direction the matrix only stretches; eigenvalue = by how much.',
  },
  {
    title: 'SVD: every matrix is turn, stretch, turn',
    body: (
      <>
        <p>Not every matrix has eigenvectors that are easy to use. But every matrix, of any shape, can be split into three simple moves: <b>turn, stretch, turn</b>. This is the <b>singular value decomposition</b>:</p>
        <Tex block>{String.raw`A = U\,\Sigma\,V^{\top}`}</Tex>
        <p>Vᵀ turns, Σ stretches along the axes, U turns again. Do this to the grey circle of all length-1 arrows and you get the blue ellipse. {`The stretch amounts, the `}<b>singular values</b>{`, are the ellipse's half-lengths: ${SH[0].s.toFixed(2)} and ${SH[1].s.toFixed(2)} for the shear matrix on the stage.`}</p>
        <p>Keep only the biggest stretches and drop the small ones, and you get the closest simpler matrix. That is how PCA compresses data and how LoRA fine-tunes big models cheaply.</p>
        <dl className="lsn-qa"><dt>What does a dot product of 0 mean?</dt><dd>The arrows are perpendicular: no shadow on each other.</dd></dl>
        <dl className="lsn-qa"><dt>What are the columns of a matrix?</dt><dd>Where the building blocks e₁, e₂, … land.</dd></dl>
        <dl className="lsn-qa"><dt>What does a determinant of 0 tell you?</dt><dd>Space is squashed flat: rank is lost and there is no inverse.</dd></dl>
      </>
    ),
    stage: at(11, <MsrTransformMovie start="shear" />),
    takeaway: 'SVD = turn, stretch, turn; keeping the big stretches = best simpler matrix.',
  },
];

export default function LcLinearAlgebra({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
