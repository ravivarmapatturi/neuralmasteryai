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

## lc-calculus-optimization (`CalcStory.tsx`, `CalcMovies.tsx`)

Steps 1-8 (goal, secant, derivative curve, power / sum / product / chain rules, backprop graph) already work one concrete example with
real numbers in order (square of side 4, four examples stacked, a 3 x 2 rectangle, the 4 -> yhat -> loss pipeline, the node-by-node graph).

- 4 Power rule, 6 Product rule, 7 Chain rule: the nudge-size pills (dx, nudge, dw) now auto-cycle once through their values.
- 9 Partial derivatives: new first scene "by hand" (loss slope along w at w = 0, b = 1.25 built from the four data points: yhat, error, 2xe per example, then the mean); the three slices then auto-cycle.
- 10 Gradient: new first scene "by hand" (the gradient at w = 0.5, b = 0.2 from the four data points, both partials); gradient -> minus-gradient auto-cycle.
- 11 Gradient descent, one weight: new first scene "by hand" (three updates w <- w - alpha * slope with the arithmetic and the ball sliding); the four learning rates auto-cycle (0.06 first).
- 12 Gradient descent, two weights: new first scene "by hand" (two updates of w and b with the gradient written out); learning rates auto-cycle.
- 13 Convex: bowl -> bumpy auto-cycle. 14 Local minima: the four starts auto-cycle (0.3 then 0.5, the near-identical pair). 15 Saddle: on the ridge -> nudged auto-cycle. 16 Curvature: three curvatures auto-cycle.
- 17 Hessian: new first scene "by hand" (g, H, det H, H inverse, Newton step top and bottom, landing point); gradient step -> Newton step auto-cycle.
- 18 Taylor: worked example first (line and parabola prediction at x = a + 0.5 against the true value), then the explorable scene (pills unchanged).
- 19 Momentum and Adam: new first scene "by hand" (two momentum steps with the running speed v written out); the three optimizers auto-cycle.
- 20 Lagrange: circle -> line auto-cycle.
- 21 Gradient check: new first scene "by hand" (L(w+h), L(w-h), the central difference against backprop on the two-weight model); forward -> central -> both auto-cycle.

## lc-probability-statistics (`ProbMovies.tsx`, `ProbMovies2.tsx`)

- 1 Events, 2 Conditional, 3 Bayes, 7 Expectation/variance, 16 Entropy: card rows now appear in order alongside the animation; the event / given / base-rate / sample / distribution pills auto-cycle.
- 4 Binomial: worked example first (3 emails, chance 0.2: P(0..3) = C * p^k * q^(n-k) with bars rising), then the explorable chart.
- 5 Gaussian: worked example first (z-value of a score of 3 with mu = 1, sigma = 2, then the one-sigma band and its area).
- 6 Softmax: new first scene "by hand" (scores, exp, sum, divide, they add to 1); temperatures auto-cycle.
- 8 Joint / marginal / independent: the views joint -> marginals -> independent? auto-advance for the first pair, then the second pair.
- 9 Covariance: new first scene "by hand" (four emails, each product (x - mean)(y - mean), then the average); correlations auto-cycle.
- 10 Law of large numbers: worked example first (first seven emails, running share after each).
- 11 Central limit theorem: new first scene "by hand" (P(sum of two = k) from the one-email probabilities, term by term, bars appearing); n values auto-cycle.
- 12 Confidence interval: worked example first (one study of 100 emails: p-hat, standard error, margin, interval, hit or miss).
- 13 Hypothesis test: new first scene "by hand" (the tail probabilities P(46)..P(50) added up, red bars appear one by one); observations auto-cycle.
- 14 Maximum likelihood: worked example first (theta = 0.1, 0.2, 0.4 on 2 spam in 10, product written out).
- 15 MAP: worked example first (prior x likelihood at the prior peak, the MAP and the data peak).
- 17 Cross-entropy: worked example first (an unsure model, -p log2 q class by class, then H and KL).

## lc-algorithms-data-structures (`AlgoMovies.tsx`, `AlgoMovies2.tsx`)

Audit result: every movie already works one concrete example step by step with real counts (looks counted square by square, hash placement word by word, stack and queue pushes and pops, BFS/DFS node by node, binary search look by look, sort comparisons, heap insertions, BPE merge rounds, trie walks, Dijkstra settling, Kahn order, the edit-distance table, the Viterbi lattice). No new first scenes were needed.

- Pill choices now auto-cycle once through their values: word to find (linear scan, binary search), largest n (Big-O), memory operation, bucket count, BFS -> DFS, the four sorts, top-3 -> top-5, trie word, forward -> backward pass, approximate-search method.
- 17 Attention n x n: the (tokens, pairs) pills auto-advance through 8 all pairs -> 8 earlier only -> 8 window -> 16 all pairs.
