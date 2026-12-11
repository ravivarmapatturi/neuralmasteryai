import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MsrPowerMovie, MsrQuadMovie, MsrTransformMovie } from '../three/learn/MsrLinAlgScenes';
import { POWER, svd2, MSR_MATS } from '../three/learn/MsrLinAlgMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const SH = svd2(MSR_MATS.shear.M);

const STEPS: LessonStep[] = [
  {
    title: 'Vectors and matrices as functions',
    body: (
      <>
        <p className="lsn-definition"><b>Linear algebra</b> is the mathematics of vectors, matrices and linear transformations: dot products, matrix multiplication, eigenvalues and decompositions. Machine learning represents data and model parameters as vectors and matrices, so almost every computation is linear algebra.</p>
        <p>A vector is a list of numbers and also an arrow: a direction and a length. The dot product <Tex>{String.raw`\mathbf{a}\cdot\mathbf{b} = \lVert\mathbf{a}\rVert\lVert\mathbf{b}\rVert\cos\theta`}</Tex> measures how much two arrows agree, which is why cosine similarity is everywhere in ML.</p>
        <p>A matrix is a function on vectors. Its columns are where the basis vectors land: the orange arrow is <Tex>{String.raw`A\mathbf{e}_1`}</Tex>, the green one <Tex>{String.raw`A\mathbf{e}_2`}</Tex>. Because the map is linear, knowing those two columns tells you where every point goes, so the whole unit circle becomes an ellipse.</p>
      </>
    ),
    stage: <MsrTransformMovie start="sym" />,
    takeaway: 'Columns of A are the images of the basis vectors; A maps circles to ellipses.',
  },
  {
    title: 'Rank, independence and span',
    body: (
      <>
        <p>The rank is the number of independent directions the output can reach. Pick <b>rank 1</b> on the stage: the second column (1, 2) is twice the first (0.5, 1), so every input lands on one line and the circle collapses to a segment. The determinant, the area scale factor, is 0.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Full rank</b>Columns independent; A is invertible, det ≠ 0.</li>
          <li style={def('#ea580c')}><b>Rank deficient</b>Some direction is crushed to zero (the null space); information is lost and cannot be undone.</li>
        </ul>
        <p>In ML, a rank-deficient feature matrix means redundant features and a normal equation with no unique solution.</p>
      </>
    ),
    stage: <MsrTransformMovie start="rank1" />,
    takeaway: 'Rank = number of independent output directions; det 0 means something was crushed.',
  },
  {
    title: 'Eigenvalues and eigenvectors',
    body: (
      <>
        <p>An eigenvector is a direction the matrix only stretches, never turns:</p>
        <Tex block>{String.raw`A\mathbf{v} = \lambda\mathbf{v}`}</Tex>
        <p>For the symmetric matrix [[2, 1], [1, 2]] the dashed lines are the eigenvectors (1, 1)/√2 with λ = 3 and (1, −1)/√2 with λ = 1; they are perpendicular because the matrix is symmetric. The ellipse's long axis lies along the λ = 3 direction.</p>
        <p>Power iteration finds the top one by just multiplying and renormalising. {`From v₀ = (1, 0) the Rayleigh quotient goes ${POWER[0].ray.toFixed(2)}, ${POWER[1].ray.toFixed(2)}, ${POWER[2].ray.toFixed(4)}, ${POWER[3].ray.toFixed(4)}, and the angle error drops by about 3x per step (${POWER[1].angErr.toFixed(1)}°, ${POWER[2].angErr.toFixed(1)}°, ${POWER[3].angErr.toFixed(1)}°), the ratio λ₂/λ₁ = 1/3. PageRank is this loop on the web graph.`}</p>
      </>
    ),
    stage: <MsrPowerMovie />,
    takeaway: 'Av = λv; power iteration converges at rate |λ₂/λ₁|.',
  },
  {
    title: 'Singular value decomposition',
    body: (
      <>
        <p>Every matrix, square or not, symmetric or not, factors as</p>
        <Tex block>{String.raw`A = U\Sigma V^{\top}`}</Tex>
        <p>rotate (Vᵀ), stretch along the axes (Σ), rotate again (U). The singular values are the half-axes of the ellipse the unit circle becomes. {`Pick shear on the stage: its eigenvalues are both 1 with only one eigenvector, so eigen-decomposition fails, yet SVD still works: singular values ${SH[0].s.toFixed(3)} and ${SH[1].s.toFixed(3)} (the golden ratio and its inverse, product = det = 1).`}</p>
        <p>Keeping the top k singular values gives the best rank-k approximation (Eckart–Young). That is PCA, LoRA's low-rank intuition and matrix-factorisation recommenders.</p>
      </>
    ),
    stage: <MsrTransformMovie start="shear" />,
    takeaway: 'SVD exists for every matrix; truncating it is the best low-rank approximation.',
  },
  {
    title: 'Quadratic forms and positive definiteness',
    body: (
      <>
        <p>A symmetric matrix also defines a surface, <Tex>{String.raw`f(\mathbf{x}) = \mathbf{x}^{\top}A\mathbf{x}`}</Tex>. Along each eigenvector it is a parabola with curvature λ, so the eigenvalue signs set the shape.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Positive definite</b>All λ &gt; 0 ([[2,1],[1,2]]: 3 and 1): a bowl with one minimum. Covariance matrices and Hessians at a minimum look like this.</li>
          <li style={def('#ea580c')}><b>Indefinite</b>Mixed signs ([[1,2],[2,1]]: 3 and −1): a saddle, the common critical point in deep nets.</li>
        </ul>
        <p>The gradient of xᵀAx is (A + Aᵀ)x, which is 2Ax for symmetric A: the matrix-calculus identity behind least squares.</p>
      </>
    ),
    stage: <MsrQuadMovie />,
    takeaway: 'Eigenvalue signs: all positive = bowl, mixed = saddle; ∇xᵀAx = 2Ax.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does the rank of a matrix tell you?</dt><dd>How many independent directions its output spans; a rank-deficient square matrix is not invertible.</dd></dl>
        <dl className="lsn-qa"><dt>Eigen-decomposition vs SVD?</dt><dd>Eigen needs a square (diagonalisable) matrix; SVD works for any matrix and gives orthogonal U, V and non-negative singular values.</dd></dl>
        <dl className="lsn-qa"><dt>How fast does power iteration converge?</dt><dd>Geometrically, with ratio |λ₂/λ₁|; here 1/3 per step.</dd></dl>
        <dl className="lsn-qa"><dt>How do you test a symmetric matrix for positive definiteness?</dt><dd>All eigenvalues positive (equivalently a Cholesky factorisation exists, or xᵀAx &gt; 0 for every x ≠ 0).</dd></dl>
        <dl className="lsn-qa"><dt>Where does SVD show up in ML?</dt><dd>PCA, low-rank compression and LoRA, latent-factor recommenders, pseudo-inverses for least squares.</dd></dl>
      </>
    ),
    stage: <MsrTransformMovie start="shear" />,
    takeaway: 'Matrices as maps, rank, eigenvectors, SVD, definiteness.',
  },
];

export default function LcLinearAlgebra({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
