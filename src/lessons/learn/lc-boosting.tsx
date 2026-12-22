import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AdaMovie, BoostCompareMovie, BoostGradMovie, BoostKnobMovie, BoostStoryMovie } from '../three/learn/BoostStory';
import { AdaWeightsMovie, BiasVarMovie, GridMovie, LossMovie, OverfitMovie, ResidMovie, SubMovie } from '../three/learn/BoostMovies';
import { ADA_W, BV, GRID, GRID_BEST, GRID_CELL_BEST, GRID_TREES, LOG_ROWS, LOSS_FITS, OUTLIER_SHIFT, OVER, OVER_R, RES, SUB, SUB_SEEDS } from '../three/learn/boostExtraData';
import { ADA, ADA_T, APTS, BAG_DEPTH, BAG_N, BAG_SPREAD, BEST, BIGGEST, CMP, F0, GRAD_CHECK, GRAD_ROWS, HUBER_DELTA, LR_MAIN, LTEST, LTRAIN, LVAL, MAIN, NEW_PRED, NEW_SIZE, NEW_STEPS, ROUNDS, RUNS, S1, S2 } from '../three/learn/boostStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const FLOW = ['The data', 'Split', 'Houses → points', 'Start with the mean', 'Fit the errors', 'Add with η', 'Round by round', 'Residuals shrink', 'Predict & check', 'Learning rate', 'η × trees', 'Subsampling', 'Overfitting', 'The gradient view', 'Loss & outliers', 'AdaBoost', 'Sample weights', 'Bagging vs boosting', 'Bias vs variance'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Boosting flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const c = (m: number) => MAIN.rounds[m];
const [r0, r1, r2] = [c(0), c(1), c(2)];
const [run1, run3, run01] = RUNS;
const a1 = ADA[0], a2 = ADA[1], aLast = ADA[ADA_T - 1];
const [cOne, cBag, cBoost] = CMP;
const g7 = GRAD_ROWS.find((g) => g.id === BIGGEST.id)!;
const rs = (m: number) => RES.find((q) => q.m === m)!;
const gcell = (lr: number, n: number) => GRID.find((g) => g.lr === lr)!.cells.find((c) => c.n === n)!;
const gridRow = (lr: number) => GRID.find((g) => g.lr === lr)!;
const [sub1, sub75, sub50] = SUB;
const [ovS, ov3] = OVER;
const bv = (id: string) => BV.rows.find((r) => r.id === id)!;
const lossFit = (k: string) => LOSS_FITS.find((l) => l.kind === k)!;
const nPos = APTS.filter((p) => p.c > 0).length;

const STEPS: LessonStep[] = [
  {
    title: 'What boosting is',
    body: (
      <>
        <p className="lsn-definition"><b>Boosting</b> is an ensemble method that builds a strong model from many weak ones trained <b>one after another</b>. Each new weak learner, usually a very small tree, is trained to fix the mistakes the ensemble has made so far, and the final prediction is the sum (or weighted vote) of all of them. <b>Gradient boosting</b> fits each new tree to the current errors; <b>AdaBoost</b> reweights the examples so the next learner concentrates on the ones still wrong.</p>
        <p><b>In plain words:</b> make a rough guess, look at how wrong it is, train a tiny model to predict that error, add a bit of it, and repeat.</p>
        <p>{`Our data: 24 houses with their size (m²) and price (₹ lakh), the same ones used for linear regression. Prices follow size loosely, with scatter. We will predict price with ${ROUNDS} rounds of boosting at most.`}</p>
      </>
    ),
    stage: at(0, <BoostStoryMovie phase={0} />),
    takeaway: 'Boosting: weak models in sequence, each fixing what the ensemble still gets wrong.',
  },
  {
    title: 'Split the houses before training',
    body: <p>{`${LTRAIN.length} houses for training, ${LVAL.length} for validation (to choose the learning rate and when to stop) and ${LTEST.length} for a final test. Boosting is very good at fitting the training data, so judging it on houses it never saw is not optional.`}</p>,
    stage: at(1, <BoostStoryMovie phase={1} />),
    takeaway: 'Train / validation / test: boosting can fit anything, so check on unseen data.',
  },
  {
    title: 'Houses become points',
    body: <p>{`Each training house becomes a point: size along the bottom, price up the side. Prices rise with size but not in a straight line, which is exactly where a single simple model struggles and a staircase of small corrections can help. The ${LVAL.length} validation and ${LTEST.length} test houses wait on the side.`}</p>,
    stage: at(2, <BoostStoryMovie phase={2} />),
    takeaway: 'The task: price from size, trained on 16 points.',
  },
  {
    title: 'Round 0: start from the average',
    body: (
      <>
        <p>{`The weakest sensible model predicts the same price for every house: the training average, F₀ = ₹${f1(F0)} L. The sticks are the errors, called residuals: residual = actual − predicted. The biggest is house ${BIGGEST.id} (${BIGGEST.size} m²), whose price is ₹${f1(BIGGEST.price)} L, which is ${f1(BIGGEST.r)} above the guess.`}</p>
        <p>{`The training mean squared error is ${f1(r0.train)} (in lakh²) and validation ${f1(r0.val)}. Boosting is a way to push those two numbers down without ever building a big, complicated model.`}</p>
      </>
    ),
    stage: at(3, <BoostStoryMovie phase={3} />),
    takeaway: 'F₀ = the mean; the residuals show where it is wrong.',
  },
  {
    title: 'Fit a small tree to the residuals',
    body: (
      <>
        <p>{`Now train a tiny tree, a stump with a single question, but with the residuals as its target instead of the prices. The best question here is "size ≤ ${S1.th} m²?". Small houses have an average residual of ${f1(S1.l)} (they cost less than the average guess), larger ones +${f1(S1.r)}.`}</p>
        <p>The stump on its own is a terrible price model, but it is a good model of <i>the mistake</i>, and that is its only job. Using a depth-2 tree instead gives it four leaves and a bit more power per round; stumps are the classic weak learner.</p>
      </>
    ),
    stage: at(4, <BoostStoryMovie phase={4} />),
    takeaway: 'Each new tree is trained on the residuals, not on the prices.',
  },
  {
    title: 'Add it with a learning rate',
    body: (
      <>
        <p>Do not add the whole correction. Take a fraction η, the <b>learning rate</b>:</p>
        <Tex block>{String.raw`F_m(x) = F_{m-1}(x) + \eta\cdot h_m(x)`}</Tex>
        <p>{`With η = ${LR_MAIN}, small houses move from ₹${f1(F0)} L to ₹${f1(F0 + LR_MAIN * S1.l)} L and large ones to ₹${f1(F0 + LR_MAIN * S1.r)} L. The flat line is now a two-level step and the training error falls from ${f1(r0.train)} to ${f1(r1.train)} (validation ${f1(r0.val)} to ${f1(r1.val)}). Taking only a fraction keeps any single tree, which may be wrong, from doing too much damage; later rounds can finish the job.`}</p>
      </>
    ),
    stage: at(5, <BoostStoryMovie phase={5} />),
    takeaway: 'F_m = F_(m−1) + η·tree_m: small steps toward the residuals.',
  },
  {
    title: 'Round after round',
    body: (
      <>
        <p>{`Compute the new residuals, fit another stump (round 2 asks "size ≤ ${S2.th} m²?"), add η of it, and repeat. Watch the staircase gain steps and the sticks shrink:`}</p>
        <ul>
          <li>{`after 2 rounds: training MSE ${f1(r2.train)}, validation ${f1(r2.val)}`}</li>
          <li>{`after 5 rounds: ${f1(c(5).train)} / ${f1(c(5).val)}`}</li>
          <li>{`after 10 rounds: ${f1(c(10).train)} / ${f1(c(10).val)}`}</li>
          <li>{`after 20 rounds: ${f1(c(20).train)} / ${f1(c(20).val)}`}</li>
        </ul>
        <p>Each stump is simple, but their sum is a flexible curve that follows the trend. That is the entire algorithm: no weights to differentiate through, just a loop of fit-to-errors and add.</p>
      </>
    ),
    stage: at(6, <BoostStoryMovie phase={6} />),
    takeaway: 'Repeat: residuals, small tree, add η of it.',
  },
  {
    title: 'The residuals shrink, round by round',
    body: (
      <>
        <p>Here are the sticks from round 0 turned into bars, one per training house, ordered by size. Orange bars are houses that cost more than the model says, blue bars cost less. Press the round pills and watch each bar shrink toward zero, while the grey ghost keeps the round-0 height for comparison.</p>
        <p>{`The total |residual| goes from ${f1(rs(0).sumAbs)} at round 0 to ${f1(rs(1).sumAbs)} after one stump, ${f1(rs(3).sumAbs)} after 3, ${f1(rs(10).sumAbs)} after 10 and ${f1(rs(20).sumAbs)} after 20; the training MSE falls from ${f1(rs(0).mse)} to ${f1(rs(20).mse)}. The shrinking slows down: the first rounds remove the big, easy pattern (small houses are cheaper), and what is left is closer to noise, which a stump with only a few houses per side can barely explain. The largest single miss falls from ${f1(rs(0).biggest)} to ${f1(rs(20).biggest)}.`}</p>
        <p>This is the whole idea in one picture: nothing clever happens in any single round, but the bars are the next round's training target, so every round chips away at whatever is still left.</p>
      </>
    ),
    stage: at(7, <ResidMovie />),
    takeaway: 'Residuals are the next target: each round shrinks them, with diminishing returns.',
  },
  {
    title: 'Predict a new house, then check',
    body: (
      <>
        <p>{`A new ${NEW_SIZE} m² house starts at F₀ = ${f1(F0)} and every tree nudges it: after rounds 1 to ${NEW_STEPS.length - 1} the running prediction is ${NEW_STEPS.map(f1).join(', ')}, and after all ${BEST} rounds it is ₹${f1(NEW_PRED())} L. Predicting is just evaluating every tree and summing.`}</p>
        <p>{`On the held-out houses, using the ${BEST} rounds chosen on validation, the validation MSE is ${f1(c(BEST).val)} and the test MSE ${f1(c(BEST).test)}, against ${f1(r0.val)} and ${f1(r0.test)} for the plain average. Boosting is clearly better than the starting guess, and the validation houses were used only to choose ${BEST}, so the test houses give the honest figure.`}</p>
      </>
    ),
    stage: at(8, <BoostStoryMovie phase={7} />),
    takeaway: 'Prediction = F₀ + η × sum of all the trees.',
  },
  {
    title: 'The learning rate knob',
    body: (
      <>
        <p>Press the pills to compare three learning rates on the same houses, each run for up to {ROUNDS} rounds:</p>
        <ul>
          {[run1, run3, run01].map((r) => <li key={r.lr}>{`η = ${r.lr}: after 10 rounds training MSE ${f1(r.rounds[10].train)}, validation ${f1(r.rounds[10].val)}; best validation ${f1(r.rounds[r.best].val)} at round ${r.best}`}</li>)}
        </ul>
        <p>{`A big η learns fast, but it jumps around: with η = 1 the validation error is ${f1(run1.rounds[3].val)} after 3 rounds, higher than after 2 (${f1(run1.rounds[2].val)}). A small η needs many more rounds (η = 0.1 is still at ${f1(run01.rounds[10].train)} after 10), but its path is smooth. The usual practice is a small η such as 0.01 to 0.1 with many rounds, and early stopping to choose how many.`}</p>
      </>
    ),
    stage: at(9, <BoostKnobMovie focus="lr" />),
    takeaway: 'Smaller η = smoother and more reliable, but needs more rounds.',
  },
  {
    title: 'Learning rate and number of trees trade against each other',
    body: (
      <>
        <p>The learning rate and the number of trees cannot be chosen separately. Each cell below is a full boosting run: its row is the learning rate η, its column the number of trees, and the number is the validation error (press Training to see the other error). Green is low, red is high.</p>
        <p>{`Look along the rows. With η = 1 five trees give ${f1(gcell(1, 5).val)} and the row is already near its best at ${f1(gridRow(1).bestVal)} (round ${gridRow(1).best}), after which it wanders. With η = 0.1 five trees give ${f1(gcell(0.1, 5).val)} because five small steps barely leave the average; it needs ${gridRow(0.1).best} trees to reach ${f1(gridRow(0.1).bestVal)}. With η = 0.01 even 200 trees are not enough (${f1(gcell(0.01, 200).val)}): it is still on its way down. Roughly, dividing η by three means three times as many trees for the same progress.`}</p>
        <p>{`The best cell of the grid is η = ${GRID[GRID_CELL_BEST.r].lr} with ${GRID_TREES[GRID_CELL_BEST.c]} trees (${f1(GRID_CELL_BEST.v)}), and the lowest value reached by any row at its own early-stopping round is ${f1(GRID_BEST.bestVal)} (η = ${GRID_BEST.lr}, round ${GRID_BEST.best}). These differences are small and come from only ${4} validation houses, so do not read the exact winner as a law. The lasting lesson is the shape: a small η is not worse, it is slower, and early stopping (the purple column) tells you how many trees that row needs.`}</p>
      </>
    ),
    stage: at(10, <GridMovie />),
    takeaway: 'Small η needs more trees; choose the pair together and let early stopping pick the count.',
  },
  {
    title: 'Shrinkage is not the only brake: subsampling the rows',
    body: (
      <>
        <p>The learning rate (also called shrinkage) shortens every step. A second brake is to show each round only a random part of the data. In stochastic gradient boosting every round fits its stump on a random 75% or 50% of the training houses; the other houses are still corrected, they simply did not vote for this particular stump. The purple grid shows, for the first eight rounds, which houses were used.</p>
        <p>{`The effect is measured here honestly: we repeat every run with ${SUB_SEEDS} different random seeds and average. With all 16 houses the validation error after ${60} rounds is ${f1(sub1.va[60])}; with 75% it is ${f1(sub75.va[60])}; with 50% it is ${f1(sub50.va[60])}. So on this tiny set subsampling does not help, and the training error rises from ${f1(sub1.tr[60])} to ${f1(sub50.tr[60])}, because every stump sees less.`}</p>
        <p>Why do people use it anyway? Each stump is now fitted on different data, so the stumps disagree a little and their sum is less tied to any one house, which mainly pays off with thousands of rows, where it also makes each round cheaper. With 16 rows there is nothing to spare. Column subsampling (look at only some features per tree) works the same way. Both are the second brake beside η; neither replaces early stopping.</p>
      </>
    ),
    stage: at(11, <SubMovie />),
    takeaway: 'Subsampling rows adds randomness per round; it pays off on big data, not on 16 houses.',
  },
  {
    title: 'How many rounds: overfitting and early stopping',
    body: (
      <>
        <p>{`Training error never stops falling: with η = ${LR_MAIN} it goes from ${f1(r0.train)} to ${f1(c(20).train)} at round 20 and ${f2(c(ROUNDS).train)} at round ${ROUNDS}. Validation error behaves differently: ${f1(c(10).val)} at round 10, ${f1(c(20).val)} at round 20, and then it barely moves (${f1(c(BEST).val)} at its minimum, round ${BEST}). The gap between the two curves is the model memorising noise in 16 houses.`}</p>
        <p>{`The pills change how strong each tree is. Stumps (depth 1) are weak, so the training error is still falling at round ${OVER_R} (${f1(ovS.lastTrain)}) and the validation error settles around ${f1(ovS.lastVal)}: almost no harm from too many rounds. Depth-3 trees at η = 0.5 are strong: the training error is ${f1(ov3.tr10)} after 10 rounds and ${f1(ov3.lastTrain)} by round ${OVER_R}, exact memorisation, while validation reaches its lowest ${f1(ov3.minVal)} at round ${ov3.best} and ends at ${f1(ov3.lastVal)}.`}</p>
        <p>{`Early stopping means choosing the round with the best validation error and discarding the later trees; strong trees need only a handful of rounds (here ${ov3.best}), weak ones need many. With only ${LVAL.length} validation houses this choice is noisy, so in practice you use a bigger validation set or cross-validation and stop when there has been no improvement for a set number of rounds. The effect here is small because the validation set is tiny; on real data the upward turn is larger.`}</p>
      </>
    ),
    stage: at(12, <OverfitMovie />),
    takeaway: 'Training error always falls; stop at the round where validation error is lowest.',
  },
  {
    title: 'Why "gradient" boosting',
    body: (
      <>
        <p>The residual is not a coincidence. For squared loss L = ½(y − F)², the slope of the loss with respect to the current prediction is −(y − F), so the residual is exactly the <b>negative gradient</b>:</p>
        <Tex block>{String.raw`r_i = -\left.\frac{\partial L(y_i, F)}{\partial F}\right|_{F=F_{m-1}(x_i)}`}</Tex>
        <p>{`Check on house ${BIGGEST.id}: its residual is ${f2(BIGGEST.r)}, and a numerical derivative of the loss gives ${f2(-GRAD_CHECK.numeric)} for the negative gradient. So fitting a tree to residuals is gradient descent, where each step is taken in function space (add a tree) rather than in weight space.`}</p>
        <p>{`That view works for any differentiable loss; only the target of each tree changes. Press the pills: with absolute loss the target is just the sign of the error (house ${BIGGEST.id} gives ${g7.absolute > 0 ? '+1' : '−1'} instead of ${f1(g7.squared)}), and with Huber loss the target is the residual clipped to ±${HUBER_DELTA}, so outliers pull less. For classification, log loss turns the target into (label − predicted probability).`}</p>
      </>
    ),
    stage: at(13, <BoostGradMovie />),
    takeaway: 'Residual = negative gradient of squared loss; other losses just change the tree target.',
  },
  {
    title: 'Which loss, when there are outliers',
    body: (
      <>
        <p>The gradient view says each round fits a tree to the negative gradient of the loss, so the loss decides how much one bad example can pull. We take the same training houses and corrupt two of them: both prices are made ₹ {OUTLIER_SHIFT} lakh too high (red diamonds). Then we boost with each loss for 40 rounds at η = 0.3 and compare with the fit on clean data (dashed grey).</p>
        <ul>
          <li>{`Squared loss: the penalty grows with the square of the miss, so a miss of 70 dominates. The curve is dragged up by ${f1(lossFit('squared').pull)} lakh on average at the two bad houses, and the error on the 14 honest houses is ${f1(lossFit('squared').cleanErr)}.`}</li>
          <li>{`Absolute loss: every miss pulls with the same strength, so the outliers get no extra say. Drag ${f1(lossFit('absolute').pull)} lakh, honest-house error ${f1(lossFit('absolute').cleanErr)}.`}</li>
          <li>{`Huber loss (quadratic for small misses, linear beyond ±8): drag ${f1(lossFit('huber').pull)}, honest-house error ${f1(lossFit('huber').cleanErr)}. It keeps the smooth behaviour of squared loss near the fit and the robustness of absolute loss far from it.`}</li>
        </ul>
        <p>{`On the four test houses the squared-loss fit scores ${f1(lossFit('squared').testErr)}, the absolute ${f1(lossFit('absolute').testErr)} and Huber ${f1(lossFit('huber').testErr)}. For classification the usual choice is log loss. The last pill shows its shape: a label that is truly 1 but was given probability 0.01 costs ${f2(LOG_ROWS[5].log)}, against ${f2(LOG_ROWS[5].brier)} under squared error, and it keeps growing as the probability goes to zero. That is the right pressure for clean labels and a risk with mislabelled ones.`}</p>
      </>
    ),
    stage: at(14, <LossMovie />),
    takeaway: 'Squared loss lets outliers shout; absolute and Huber loss cap their pull; log loss punishes confident mistakes.',
  },
  {
    title: 'AdaBoost: reweighting the examples',
    body: (
      <>
        <p>{`AdaBoost, the original boosting algorithm, solves classification differently: instead of fitting residuals, it keeps a weight on every training point and makes the next stump care more about the points that are still wrong. Our set has ${APTS.length} points (${nPos} positive in orange, ${APTS.length - nPos} negative in blue) separated by a diagonal that no single axis-aligned stump can draw. All points start with weight 1/${APTS.length} = ${f3(1 / APTS.length)}. Each round:`}</p>
        <ol className="lsn-steps">
          <li>Pick the stump with the lowest weighted error ε (the sum of the weights of the points it gets wrong).</li>
          <li>Give it a vote strength that grows as ε falls: <Tex>{String.raw`\alpha = \tfrac12\ln\frac{1-\varepsilon}{\varepsilon}`}</Tex>.</li>
          <li>Multiply the weight of every wrong point by e^α and every right one by e^−α, then rescale to sum to 1.</li>
        </ol>
        <p>{`Round 1: ε = ${f3(a1.eps)} (${a1.wrong.length} points wrong), α = ${f3(a1.alpha)}, one stump gets ${Math.round(a1.acc * APTS.length)}/${APTS.length} right. Round 2 now treats the wrong points as heavier and picks a different stump: ε = ${f3(a2.eps)}, α = ${f3(a2.alpha)}. By round ${ADA_T} the weighted vote of the five stumps, H(x) = sign(Σ α_m h_m(x)), classifies ${Math.round(aLast.acc * APTS.length)}/${APTS.length} points correctly (ε = ${f3(aLast.eps)}, α = ${f3(aLast.alpha)} in the last round). A stump with ε = 0.5 is no better than a coin and gets α = 0; one with ε below 0.5 always gets a positive vote.`}</p>
      </>
    ),
    stage: at(15, <AdaMovie />),
    takeaway: 'AdaBoost: reweight wrong points, vote with α = ½ ln((1−ε)/ε).',
  },
  {
    title: 'AdaBoost: following the weights round by round',
    body: (
      <>
        <p>The previous step showed the vote; this one follows the bookkeeping. Each bar is the weight of one of the 16 points. Grey is the weight before the round, coloured is after: red for the points the round's stump got wrong, green for the ones it got right. The dashed line is the starting weight 1/16.</p>
        <p>{`Round 1: the stump errs on points whose weights add up to ε = ${f3(ADA_W[0].eps)}, so its vote strength is α = ${f3(ADA_W[0].alpha)}. Each wrong point is multiplied by e^α = ${f2(ADA_W[0].up)}, each right one by e^−α = ${f2(ADA_W[0].down)}, and the weights are rescaled to sum to 1. A tidy consequence: after rescaling the mistakes hold exactly half of the total weight (${f3(ADA_W[0].wrongW)} before, ${f3(ADA_W[0].wrongNext)} after), in every round (${ADA_W.map((q) => f3(q.wrongNext)).join(', ')}). So the next stump faces a problem where its predecessor is no better than a coin toss, and must find a different cut.`}</p>
        <p>{`The right panel shows where α comes from. At ε = 0.5 the stump is a coin and gets α = 0; as ε falls toward 0 the vote grows without limit, and below 0.5 it is positive. The red dots are our five rounds: ε runs ${ADA_W.map((q) => f3(q.eps)).join(', ')} and α ${ADA_W.map((q) => f3(q.alpha)).join(', ')}. The heaviest single point after round ${ADA_W.reduce((b, q) => (q.maxAfter > b.maxAfter ? q : b)).m} is ${f3(Math.max(...ADA_W.map((q) => q.maxAfter)))}, about ${f1(Math.max(...ADA_W.map((q) => q.maxAfter)) * 16)} times its starting weight.`}</p>
      </>
    ),
    stage: at(16, <AdaWeightsMovie />),
    takeaway: 'Wrong points ×e^α, right points ×e^−α, rescale: the mistakes always end up holding half the weight.',
  },
  {
    title: 'Bagging vs boosting, and what to use',
    body: (
      <>
        <p>{`Both build ensembles of trees, in opposite ways. Bagging (random forests) trains many deep trees independently on bootstrap samples and averages them, which cuts variance. Boosting trains shallow trees one after another, each fixing the last, which cuts bias. On our houses: one depth-${BAG_DEPTH} tree gives validation MSE ${f1(cOne.val)} and test ${f1(cOne.test)}; averaging ${BAG_N} such trees gives ${f1(cBag.val)} and ${f1(cBag.test)} (the trees disagree by about ₹${f1(BAG_SPREAD)} L on average before averaging); boosting with ${BEST} stumps gives ${f1(cBoost.val)} and ${f1(cBoost.test)}. With so few houses the ranking is noisy; the point is the mechanism.`}</p>
        <ul>
          <li><b>Strengths</b>: top accuracy on tabular data, handles mixed feature types and missing values (in modern libraries), no scaling needed, flexible losses.</li>
          <li><b>Weaknesses</b>: sequential, so harder to parallelise than a forest; sensitive to noisy labels and outliers; overfits if you run too many rounds; many knobs.</li>
          <li><b>Key hyperparameters</b>: learning rate η, number of rounds, tree depth (stumps to depth 8), row and column subsampling per round, minimum leaf size, L2 penalty on leaf values.</li>
        </ul>
        <dl className="lsn-qa"><dt>Boosting vs a random forest?</dt><dd>Forest: independent deep trees averaged, reduces variance, hard to overfit by adding trees. Boosting: sequential shallow trees, reduces bias, needs early stopping.</dd></dl>
        <dl className="lsn-qa"><dt>Why a small learning rate?</dt><dd>Each tree is only a rough correction; scaling it down makes the sum smoother and generalise better, at the cost of more rounds.</dd></dl>
        <dl className="lsn-qa"><dt>Why is the residual "the gradient"?</dt><dd>For squared error, the negative derivative of the loss with respect to the prediction is exactly y − F; other losses give other targets.</dd></dl>
        <dl className="lsn-qa"><dt>How does AdaBoost pick vote strengths?</dt><dd>α = ½ ln((1 − ε)/ε): accurate stumps get large positive votes, coin-flip stumps get zero.</dd></dl>
        <dl className="lsn-qa"><dt>How do you stop boosting from overfitting?</dt><dd>Small η, shallow trees, row and column subsampling, a penalty on leaf values, and early stopping on validation data.</dd></dl>
      </>
    ),
    stage: at(17, <BoostCompareMovie />),
    takeaway: 'Bagging cuts variance, boosting cuts bias; tune η, rounds and depth, stop early.',
  },
  {
    title: 'Bias and variance: what bagging and boosting each remove',
    body: (
      <>
        <p>The previous step compared the errors on 4 + 4 houses, which is a noisy way to see a principle. Here we repeat the experiment on a large scale: a known curve (dashed black), 150 fresh sets of 16 noisy houses, and five models fitted to each set. For every model we measure two things at 17 sizes. <b>Bias²</b> is how far the average of the 150 fits is from the true curve. <b>Variance</b> is how much the 150 fits differ from their own average. Their sum plus the noise is the expected error.</p>
        <ul>
          <li>{`One deep tree (depth 4): bias² ${f1(bv('tree').bias2)} but variance ${f1(bv('tree').variance)}. It can follow any curve, but it chases the noise, so each refit looks different.`}</li>
          <li>{`Bagging 15 of them: bias² ${f1(bv('bag').bias2)}, variance ${f1(bv('bag').variance)}. Averaging leaves the bias alone and cuts the variance by about ${Math.round((1 - bv('bag').variance / bv('tree').variance) * 100)}%.`}</li>
          <li>{`One stump: bias² ${f1(bv('stump').bias2)}, variance ${f1(bv('stump').variance)}. Too simple to follow the curve. Boosting 3 rounds is still underfit: bias² ${f1(bv('b3').bias2)} (a small learning rate has barely moved from the average).`}</li>
          <li>{`Boosting 60 rounds of stumps: bias² ${f1(bv('b60').bias2)}, variance ${f1(bv('b60').variance)}. Many weak learners added together remove the bias that no single stump could, which is why boosting is described as a bias reducer.`}</li>
        </ul>
        <p>{`Press the model pills to see the thin lines (single fits) and the thick line (their average) against the true curve. Expected error, including the noise of 64: one tree ${f1(bv('tree').total)}, bagging ${f1(bv('bag').total)}, boosting ${f1(bv('b60').total)}. Boosting has the lowest bias, bagging the lowest variance; either beats one tree here.`}</p>
      </>
    ),
    stage: at(18, <BiasVarMovie />),
    takeaway: 'Bagging removes variance, boosting removes bias; the same errors, attacked from opposite sides.',
  },
];

export default function LcBoosting({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
