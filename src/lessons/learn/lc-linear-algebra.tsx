import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AddScaleMovie, ComposeMovie, CosineMovie, DotMovie, LayerMovie, MoveMovie, NormsMovie, VectorsStoryMovie } from '../three/learn/LinAlgMovies';
import { DetMovie, EigenMovie, InverseMovie, LeastSquaresMovie, LowRankMovie, PowerMovie, QuadMovie, RankMovie, SpanMovie, SvdMovie } from '../three/learn/LinAlgMovies2';
import {
  ADD, COMPOSE, COS, COS_BY_COS, COS_BY_DOT, DET, DIST_BD, DOTS, EIG, INV, LAYER, LOWRANK, LSQ, LSQ_OTHER, NORMS, POWER, QUAD, RANK_END, SPAN, SVD2, VEC,
} from '../three/learn/linalgStoryData';

const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const FLOW = ['Vectors', 'Add & scale', 'Dot product', 'Cosine', 'Norms', 'Matrix moves', 'Multiply', 'Neural layer', 'Span', 'Rank', 'Determinant', 'Inverse', 'Eigen', 'Power iteration', 'SVD', 'Low rank', 'Quadratic', 'Least squares'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Linear algebra flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const D = VEC.find((v) => v.id === 'D')!;
const dBoth = DOTS[2], cosE = COS.find((c) => c.id === 'E')!, cosA = COS.find((c) => c.id === 'A')!;
const tr = (k: string) => DET.find((d) => d.key === k)!;
const sym = EIG[0], shear = EIG[1];
const svS = SVD2[0], sv1 = SVD2[2];
const lr = (k: number) => LOWRANK.steps[k - 1];
const lastK = LOWRANK.ks[LOWRANK.ks.length - 1];
const pw = (n: number) => POWER[n];
const hit2 = Math.min(2, lastK);

const STEPS: LessonStep[] = [
  {
    title: 'A house is an arrow',
    body: (
      <>
        <p className="lsn-definition"><b>Linear algebra</b> is the mathematics of vectors (lists of numbers), matrices (rectangles of numbers that move vectors around) and what they do together. A machine learning model stores data and parameters as vectors and matrices, so almost every step of training and inference is linear algebra.</p>
        <p>{`We carry one tiny example through the whole lesson: six houses, each described by two numbers, its size (in units of 50 m²) and its number of rooms. House D is (${D.v[0]}, ${D.v[1]}). Draw it on a grid: walk ${D.v[0]} steps right, ${D.v[1]} steps up, and draw an arrow from the origin to where you stopped. That arrow is the vector. It has a direction (${f2(D.ang)}° above the size axis) and a length, √(${D.v[0]}² + ${D.v[1]}²) = ${f2(D.len)}.`}</p>
        <p>The same table can be read two ways: as rows of a data table, or as six arrows on a plane. Press a house letter to see its walk. With 768 numbers instead of two (a word embedding, say) nothing changes except that we can no longer draw it.</p>
      </>
    ),
    stage: at(0, <VectorsStoryMovie />),
    takeaway: 'A vector is a row of numbers and also an arrow with a direction and a length.',
  },
  {
    title: 'Adding, scaling and averaging',
    body: (
      <>
        <p>{`Two moves make everything else possible. To add, place one arrow at the tip of the other: house B plus an extension of one size unit and one room, (1, 1), is ${ADD.sumId}. In numbers you add entry by entry. To scale, multiply every entry: twice house B is ${ADD.dblId}, the same direction and twice as long; multiplying by a negative number flips the arrow.`}</p>
        <p>{`Together they give the average of vectors, the centre of the cloud: add all six arrows, (${ADD.total[0]}, ${ADD.total[1]}), and divide by 6 to get the "average house" (${f2(ADD.mean[0])}, ${f2(ADD.mean[1])}). Centring data, which PCA starts with, is subtracting this arrow from every house. The word <b>linear</b> simply means "built from adding and scaling".`}</p>
      </>
    ),
    stage: at(1, <AddScaleMovie />),
    takeaway: 'Add = tip to tail, scale = stretch; average = sum of arrows ÷ count.',
  },
  {
    title: 'The dot product: a price model as shadows',
    body: (
      <>
        <p>{`Suppose price is built from two weights: each size unit adds 2, each room adds 1. That is a weight vector w = (2, 1), and the price of a house is its dot product with w: multiply matching entries and add. For house F = (3, 3), w · F = 2·3 + 1·3 = ${dBoth.rows.find((r) => r.id === 'F')!.dot}. This is exactly one neuron, and the same sum is a regression prediction.`}</p>
        <p>{`The movie plays four short scenes. First the sum itself: the size entries multiply (2 × 3 = 6), the rooms entries multiply (1 × 3 = 3), and the two parts stack into one score, 9. Second, the same 9 as a picture: drop F straight down onto the line of w. The shadow is ${f2(dBoth.rows.find((r) => r.id === 'F')!.shadow)} long, w is ${f2(dBoth.n)} long, and their product is 9 again.`}</p>
        <Tex block>{String.raw`\mathbf{w}\cdot\mathbf{x} = \lVert\mathbf{w}\rVert\,\lVert\mathbf{x}\rVert\cos\theta`}</Tex>
        <p>{`Third, turn an arrow x around w. Pointing the same way gives the biggest score; at a right angle the shadow vanishes and the dot product is 0 (nothing in common); pointing against w makes it negative. Fourth, every house gets its score at once, and the shadows rank them: ${dBoth.order.join(' > ')}.`}</p>
      </>
    ),
    stage: at(2, <DotMovie />),
    takeaway: 'w · x = |w| × (shadow of x on w): a weighted score, zero when perpendicular.',
  },
  {
    title: 'Cosine similarity: only the angle',
    body: (
      <>
        <p>{`Divide the dot product by both lengths and only the angle remains: cos θ, from 1 (same direction) through 0 (unrelated) to −1 (opposite). Compare every house with house B = (2, 1). House E = (4, 2) is simply B doubled, so the angle is ${f2(cosE.ang)}° and the cosine is ${cosE.cos.toFixed(3)}, even though E is much bigger. House A = (1, 1) is at ${f2(cosA.ang)}° (cosine ${f3(cosA.cos)}).`}</p>
        <p>{`The two rankings differ. By raw dot product the order is ${COS_BY_DOT.join(' ')}, because bigger houses score higher. By cosine it is ${COS_BY_COS.join(' ')}: shape matters, size does not. That is why embedding search and RAG use cosine similarity: a long document and a short one on the same topic should still match. Pick other houses to watch the angle change.`}</p>
      </>
    ),
    stage: at(3, <CosineMovie />),
    takeaway: 'cos θ = (a · b) / (|a| |b|): similarity of direction, blind to length.',
  },
  {
    title: 'Norms: three ways to measure length',
    body: (
      <>
        <p>{`The length of D can be measured in more than one way. The <b>L2 norm</b> is the straight-line length, √13 = ${f2(NORMS[1].v)}. The <b>L1 norm</b> adds the entries, 3 + 2 = ${NORMS[0].v}: walking along streets. The <b>L∞ norm</b> keeps the biggest entry, ${NORMS[2].v}. Each draws a different shape of "all arrows with the same length": a diamond, a circle, a square.`.replace(/<\/?b>/g, '')}</p>
        <p>{`A norm also measures distance, as the length of a difference: D − B = (${DIST_BD.diff[0]}, ${DIST_BD.diff[1]}), so the L2 distance between houses D and B is ${f2(DIST_BD.l2)}. In training, L2 penalties shrink weights smoothly while L1 penalties push weights to exactly zero, which comes from the corners of that diamond.`}</p>
      </>
    ),
    stage: at(4, <NormsMovie />),
    takeaway: 'L1 = add, L2 = straight line, L∞ = biggest entry; distance = norm of the difference.',
  },
  {
    title: 'A matrix moves the whole plane',
    body: (
      <>
        <p>A <b>matrix</b> is a rectangle of numbers, and it is a machine that moves vectors. Put the shear M = [1 0.5; 0 1] to work and every house slides. How? Each output number is a row of M dotted with the input, exactly the dot product of the last steps. For D = (3, 2): 1·3 + 0.5·2 = 4 and 0·3 + 1·2 = 2.</p>
        <p>A shortcut makes this easy to picture: the <b>columns</b> of M are where the two building blocks e₁ = (1, 0) and e₂ = (0, 1) land (the red and green arrows). Since D is 3 steps of e₁ and 2 of e₂, it lands on 3·column 1 + 2·column 2. Every matrix is a move that keeps lines straight, evenly spaced, and the origin fixed. Try stretch, rotate, mirror and squash.</p>
      </>
    ),
    stage: at(5, <MoveMovie />),
    takeaway: 'Columns = where e₁ and e₂ land; the whole grid, and every house, follows.',
  },
  {
    title: 'Matrix times matrix: one move after another',
    body: (
      <>
        <p>{`Rotate the plane 30°, then shear it. That is two matrices applied one after the other, and it equals a single matrix, their product. Multiplying matrices is just composing moves; each entry of the product is a row of the left matrix dotted with a column of the right. In the picture house D lands at (${f2(COMPOSE.a.D2[0])}, ${f2(COMPOSE.a.D2[1])}).`}</p>
        <p>{`Now swap the order: shear first, then rotate. D lands at (${f2(COMPOSE.b.D2[0])}, ${f2(COMPOSE.b.D2[1])}), ${f2(COMPOSE.gap)} away. So AB and BA are different matrices; matrix multiplication is not commutative. A deep network is a long chain of such moves, which is why shapes must line up: an m×n matrix can follow an n×p matrix. The transpose Aᵀ (rows and columns swapped) is what backpropagation uses to send gradients backwards through the same move.`}</p>
      </>
    ),
    stage: at(6, <ComposeMovie />),
    takeaway: 'Matrix product = the moves done in sequence; the order changes the result.',
  },
  {
    title: 'A neural layer is W x + b, then a bend',
    body: (
      <>
        <p>{`One layer of a network is exactly what we have built: a matrix W, a shift b, and a bend. Here W = [1 −1; 1 0.5] and b = (−0.5, −2), so each house (size, rooms) becomes two hidden numbers. The matrix moves and stretches the plane (stage W x), the shift slides it (W x + b), and then ReLU, max(0, ·), clamps every negative value to zero. Houses that slid into the red zones are squashed onto the axes: ${LAYER.offUnits} of the ${LAYER.rows.length * 2} hidden values are switched off.`}</p>
        <p>{`House D goes to (${f2(LAYER.rows[3].r[0])}, ${f2(LAYER.rows[3].r[1])}); house A, whose W x + b = (${f2(LAYER.rows[0].zb[0])}, ${f2(LAYER.rows[0].zb[1])}), goes to the origin. The layer has ${LAYER.params} numbers to learn. Without the bend, two layers would collapse into one matrix (the product of the last step); the nonlinearity is what stops that. Press the pills to stop after each stage.`}</p>
      </>
    ),
    stage: at(7, <LayerMovie />),
    takeaway: 'Layer = matrix (move) + b (shift) + ReLU (bend); without the bend, layers collapse into one matrix.',
  },
  {
    title: 'Span and independence: what can you build?',
    body: (
      <>
        <p>{`Take two arrows u = (2, 1) and v. The <b>span</b> is everything you can build as a·u + b·v. The grey dots mark a, b from −2 to 2. If v = (−1, 1.5) points a different way, the dots fill the plane: every target has exactly one recipe, for example (1, 2.5) = ${f2(SPAN[0].coef![0])}·u + ${f2(SPAN[0].coef![1])}·v. The two arrows are <b>linearly independent</b>.`.replace(/<\/?b>/g, '')}</p>
        <p>If v = (1, 0.5) is just half of u, the dots all lie on one line and the target (1, 2.5) can never be reached: v adds nothing. The test is the determinant of the two columns, {SPAN[0].det} against {SPAN[1].det}. A feature that is a copy or a mix of other features does exactly this to a dataset: it adds a column but no new information.</p>
      </>
    ),
    stage: at(8, <SpanMovie />),
    takeaway: 'Span = everything reachable; a dependent arrow adds nothing new.',
  },
  {
    title: 'Rank: when the plane collapses',
    body: (
      <>
        <p>{`The <b>rank</b> of a matrix is the number of independent columns, equivalently how many directions the output can still point in. Slide the second column of M toward the first: the grid flattens, the determinant falls to ${f2(RANK_END.det)}, and all six houses land on one red line. Rank 2 became rank 1.`.replace(/<\/?b>/g, '')}</p>
        <p>This cannot be undone. Different inputs now give the same output, so no inverse exists. In practice it appears when two features are copies of each other or when a weight matrix is secretly low-rank. That last case is useful: if an update matrix has low rank, it can be stored as two thin matrices, which is the idea behind LoRA fine-tuning (two steps from here).</p>
      </>
    ),
    stage: at(9, <RankMovie />),
    takeaway: 'Rank = surviving directions; rank loss flattens the plane and cannot be undone.',
  },
  {
    title: 'Determinant: how much area changes',
    body: (
      <>
        <p>{`Follow the unit square built from e₁ and e₂ (area 1). After a matrix it becomes a parallelogram built from the two columns, and its area is the <b>determinant</b>, ad − bc for [a b; c d]. Stretching by [1.5 0; 0 0.5] gives ${f2(tr('stretch').det)}, so every shape shrinks to three quarters; the shear and the rotation give ${f2(tr('shear').det)} and ${f2(tr('rotate').det)}: area unchanged. The mirror gives ${f2(tr('flip').det)}: the area is kept but the picture is flipped, which the negative sign records. The squash gives ${f2(tr('squash').det)}.`.replace(/<\/?b>/g, '')}</p>
        <p>Determinant 0 is the rank-loss of the last step seen as area: the square is crushed flat. That is the exact test for "this matrix cannot be inverted".</p>
      </>
    ),
    stage: at(10, <DetMovie />),
    takeaway: 'det = factor by which area changes; negative = mirrored; 0 = flattened, no inverse.',
  },
  {
    title: 'The inverse: solving A x = b',
    body: (
      <>
        <p>{`Many problems are of the form: I know the output b and the matrix A; which input x made it? For A = [1 0.5; 0.5 1] the house D = (3, 2) goes to b = (${INV.b[0]}, ${INV.b[1]}). To go back, run the move backwards: x = A⁻¹ b. With det A = ${f2(INV.det)} the inverse exists, A⁻¹ = [${f2(INV.Ai[0][0])} ${f2(INV.Ai[0][1])}; ${f2(INV.Ai[1][0])} ${f2(INV.Ai[1][1])}], and it returns (${INV.xr[0]}, ${INV.xr[1]}): house D again.`}</p>
        <p>{`Switch to the singular matrix [1 0.5; 0.5 0.25]. D and D + (2, −4) both land on (${f2(INV.sx[0])}, ${f2(INV.sx[1])}), so many inputs give one output, and a target like (${INV.bs[0]}, ${INV.bs[1]}), ${f2(INV.offLine)} off the line, is reached by none. In code you call a solver (solve(A, b)) rather than build the inverse, which is slower and less accurate.`}</p>
      </>
    ),
    stage: at(11, <InverseMovie />),
    takeaway: 'x = A⁻¹ b runs the move backwards; it exists only if det ≠ 0.',
  },
  {
    title: 'Eigenvectors: arrows that do not turn',
    body: (
      <>
        <p>{`Send twelve arrows around a circle through M = [2 1; 1 2]. Most turn. Two directions do not: along (1, 1) arrows grow by λ = ${sym.ev[0].l}, along (−1, 1) they keep their length (λ = ${sym.ev[1].l}). These are the <b>eigenvectors</b>, and the stretch is the <b>eigenvalue</b>: M v = λ v. Their sum is the trace (${sym.trace}) and their product the determinant (${sym.det}).`.replace(/<\/?b>/g, '')}</p>
        <p>{`Not every matrix has them: the shear keeps only one direction (the horizontal axis, λ = ${shear.ev[0].l}), and a 90° rotation has none, because it turns everything. For a data covariance matrix the eigenvectors are the main directions of the cloud, which is how PCA works; the web's PageRank is the top eigenvector of its link matrix.`}</p>
      </>
    ),
    stage: at(12, <EigenMovie />),
    takeaway: 'Eigenvector: M only stretches it, by the eigenvalue; PCA and PageRank are built on them.',
  },
  {
    title: 'Finding one: power iteration',
    body: (
      <>
        <p>{`There is a simple way to find the top eigenvector: take any arrow, multiply by M, rescale to length 1, and repeat. Starting from (1, 0), after 1 step the arrow is at (${f3(pw(1).v[0])}, ${f3(pw(1).v[1])}); after 4 it is ${f2(pw(4).angErr)}° from the true direction (1, 1)/√2, and after 8 only ${pw(8).angErr.toFixed(3)}°. The estimate vᵀMv approaches the eigenvalue: ${f3(pw(8).ray)} against 3.`}</p>
        <p>Why it works: write the start arrow as a mix of the two eigenvectors. Each multiplication stretches the λ = 3 part by 3 and the λ = 1 part by 1, so after a few rounds only the first remains. This is the heart of how large eigenproblems are solved without ever writing out a formula.</p>
        <pre className="lsn-code">{`v = random vector
repeat 20 times:
    v = M @ v
    v = v / norm(v)
eigenvalue = v @ M @ v`}</pre>
      </>
    ),
    stage: at(13, <PowerMovie />),
    takeaway: 'Multiply and normalise, repeatedly: any start arrow converges to the top eigenvector.',
  },
  {
    title: 'SVD: every matrix is turn, stretch, turn',
    body: (
      <>
        <p>{`Eigenvectors need a square matrix with good behaviour. The <b>singular value decomposition</b> works for every matrix: A = U Σ Vᵀ. Watch the unit circle: Vᵀ turns it (by ${f2(-svS.thV)}° for the shear), Σ stretches it along the axes into an ellipse with half-axes σ₁ = ${f2(svS.s1)} and σ₂ = ${f2(svS.s2)}, and U turns it again (by ${f2(svS.thU)}°). The houses ride along.`.replace(/<\/?b>/g, '')}</p>
        <Tex block>{String.raw`A = U\,\Sigma\,V^{\top}`}</Tex>
        <p>{`The singular values σ say how much each direction matters. For the rank-1 matrix the second one is ${f2(sv1.s2)}: the ellipse is a flat segment. Keeping only the biggest singular values gives the closest simpler matrix, which is the next step. The right singular vectors of centred data are PCA's directions.`}</p>
      </>
    ),
    stage: at(14, <SvdMovie />),
    takeaway: 'SVD: turn, stretch along the axes, turn; the stretches σ rank the directions.',
  },
  {
    title: 'Low rank: compressing a picture',
    body: (
      <>
        <p>{`An 8 × 8 picture is a matrix of 64 numbers, and its SVD has rank ${LOWRANK.rank}. Write A as a sum of rank-1 pieces σᵢ uᵢ vᵢᵀ and keep only the first k. With k = ${hit2}, the rebuilt picture stores ${lr(hit2).store} numbers instead of ${LOWRANK.full} and still gets ${lr(hit2).hit} of 64 pixels right after rounding; the error is ${lr(hit2).tail.toFixed(2)}. With all ${lastK} terms: ${lr(lastK).hit}/64.`}</p>
        <Tex block>{String.raw`A_k = \sum_{i=1}^{k}\sigma_i\,\mathbf{u}_i\mathbf{v}_i^{\top},\qquad \lVert A - A_k\rVert_F = \sqrt{\textstyle\sum_{i>k}\sigma_i^2}`}</Tex>
        <p>By the Eckart–Young theorem no other rank-k matrix is closer, which is why the biggest σ are kept. A fine-tuning update ΔW of size d × d that has low rank r can be stored as two thin matrices (d × r and r × d): that is LoRA, and the same idea compresses embedding tables and powers recommenders.</p>
      </>
    ),
    stage: at(15, <LowRankMovie />),
    takeaway: 'Keep the biggest singular values: the best rank-k copy, with far fewer numbers.',
  },
  {
    title: 'Quadratic forms: bowls and saddles',
    body: (
      <>
        <p>{`The scalar xᵀ M x measures curvature, and it is the shape of a loss surface near a minimum. Its contour lines are ellipses when the eigenvalues of the symmetric M are both positive (positive definite): a bowl with one minimum, for M = [2 1; 1 2] with λ = ${QUAD[0].l1} and ${QUAD[0].l2}. If one eigenvalue is 0 (positive semi-definite, [1 1; 1 1]) the bowl stretches into a flat trough; if one is negative (indefinite, [1 2; 2 1]) there is a saddle, up along one axis and down along the other.`}</p>
        <p>The purple arrows are the gradient 2Mx, always pointing uphill; gradient descent steps against them. This is why positive-definite Hessians matter for Newton's method and for guaranteed unique solutions, and why the eigenvalues of the Hessian describe the loss landscape in the calculus lesson that follows.</p>
      </>
    ),
    stage: at(16, <QuadMovie />),
    takeaway: 'Eigenvalue signs decide the shape: all positive = bowl, a zero = trough, mixed = saddle.',
  },
  {
    title: 'Least squares: projection onto the column space',
    body: (
      <>
        <p>{`Last, fit a line price = β₀ + β₁·size through three houses (A, B, D with sizes 1, 2, 3 and prices ${LSQ.y.join(', ')}). In data space it is the green line with red error sticks. In price space, y = (${LSQ.y.join(', ')}) is one arrow in 3-D, and the columns of the data matrix, all ones and the sizes, span a flat sheet. The model can only produce points of the sheet, so the best fit is the point of the sheet closest to y: the <b>projection</b>, with the residual meeting the sheet at a right angle.`.replace(/<\/?b>/g, '')}</p>
        <p>{`Writing "residual is perpendicular to every column" gives the normal equations XᵀX β = Xᵀy: here XᵀX = [${LSQ.XtX[0].join(' ')}; ${LSQ.XtX[1].join(' ')}] and Xᵀy = (${LSQ.Xty.join(', ')}), so β = (${f3(LSQ.beta[0])}, ${f3(LSQ.beta[1])}) and the error is ${f3(LSQ.resNorm)}. Any other line, like intercept ${f2(LSQ_OTHER.b0)} and slope ${f2(LSQ_OTHER.b1)}, is farther: ${f3(LSQ_OTHER.err)}. Every idea in this lesson was used: dot products, columns, span, inverse, projection.`}</p>
        <dl className="lsn-qa"><dt>What does the dot product measure?</dt><dd>How far one arrow lies along another: |a||b| cos θ. Zero means perpendicular.</dd></dl>
        <dl className="lsn-qa"><dt>Why cosine similarity for embeddings?</dt><dd>It compares direction and ignores length, so a long and a short text about the same topic still match.</dd></dl>
        <dl className="lsn-qa"><dt>What do the columns of a matrix tell you?</dt><dd>Where the building blocks e₁, e₂, … land, so where the whole space goes.</dd></dl>
        <dl className="lsn-qa"><dt>Why does a network need a nonlinearity?</dt><dd>Two linear layers multiply into a single matrix; the bend (ReLU) is what keeps depth meaningful.</dd></dl>
        <dl className="lsn-qa"><dt>What does a determinant of 0 mean?</dt><dd>The matrix flattens space: rank is lost, no inverse, and Ax = b has no or infinitely many solutions.</dd></dl>
        <dl className="lsn-qa"><dt>How are eigenvectors, SVD and PCA related?</dt><dd>PCA's directions are the eigenvectors of the covariance matrix, equally the right singular vectors of the centred data.</dd></dl>
        <dl className="lsn-qa"><dt>Why keep the biggest singular values?</dt><dd>The dropped error is the root of the sum of the dropped σ², so keeping the largest gives the closest rank-k matrix.</dd></dl>
        <dl className="lsn-qa"><dt>Why do we solve rather than invert?</dt><dd>A solver is faster and numerically more accurate, and an inverse may not exist.</dd></dl>
      </>
    ),
    stage: at(17, <LeastSquaresMovie />),
    takeaway: 'Least squares = project y onto the column space; the residual is perpendicular to it.',
  },
];

export default function LcLinearAlgebra({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
