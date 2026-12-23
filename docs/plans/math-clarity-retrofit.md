# Math clarity retrofit (Mathematics for AI lessons)

Standard (from the dot-product fix): a learner seeing a step for the first time must see WHAT HAPPENS in the operation on one concrete
example, numbers appearing in order on a card with the matching visual change, before any general picture. Every pill sequence meant
to be watched in order auto-advances through `onEnd`; parameter pills cycle once through their values. All numbers still come from the
`*StoryData.ts` files. Shared helpers: `src/lessons/three/learn/HandKit.tsx` (`StepCard` rows that appear in order, `CycleMovie`
auto-advancing scene list, `useHandLead` worked-example-then-explore).

## lc-linear-algebra (`LinAlgMovies.tsx`, `LinAlgMovies2.tsx`)

Steps 1 (vectors) and 3 (dot product, done earlier) already met the standard.

- 2 Add / scale / average: card rows now appear in order (B + ext entry by entry); kept the existing auto-advance.
- 4 Cosine: new first scene "by hand" (B against D: dot product, two lengths, one division, angle drawn); then auto-advances to house E, other houses stay as pills; card rows appear in order.
- 5 Norms: card rows appear in order (the sums/roots), pills L1 -> L2 -> L-inf auto-cycle.
- 6 Matrix times vector: new first scene "by hand" (shear applied to D, top row then bottom row, then D slides); matrices auto-cycle.
- 7 Matrix times matrix: new first scene "by hand" (the four product entries, each a row times a column, then the grid moves); both orders auto-cycle.
- 8 Neural layer: cards show the arithmetic of W x, + b and ReLU for house D (and A) row by row, aligned with the three stages.
- 9 Span: new first scene "by hand" (solve 2a - b = 1, a + 1.5b = 2.5 and walk a.u then b.v to the target); independent -> dependent auto-cycle.
- 10 Rank: new first scene "by hand" (two inputs, same output, multiplied out); half-way -> columns parallel auto-cycle.
- 11 Determinant: card works a.d - b.c line by line in time with the shape morph; five matrices auto-cycle.
- 12 Inverse: card shows A x row by row, det, A inverse, then A inverse b row by row as the grid un-bends; invertible -> singular auto-cycle.
- 13 Eigenvectors: new first scene "by hand" (v = (1,0) turns, w = (1,1) only stretches, with the products written out); three matrices auto-cycle.
- 14 Power iteration: new first scene "by hand" (two rounds of multiply, length, divide); then auto-advances to 8 iterations (other counts stay as pills).
- 15 SVD: new first scene "by hand" (A, A^T A, eigenvalues, sigma = sqrt) before the turn-stretch-turn; three matrices auto-cycle.
- 16 Low rank: new first scene "by hand" (one pixel rebuilt term by term with a red ring on original and rebuild); term counts auto-cycle.
- 17 Quadratic forms: new first scene "by hand" (M x, x^T M x and the gradient 2Mx at one point); three matrices auto-cycle.
- 18 Least squares: card works X^T X, X^T y, beta and the right-angle check in order with the projection; best line -> other line auto-cycle.
