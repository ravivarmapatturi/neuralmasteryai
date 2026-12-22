import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AdaMovie, BoostCompareMovie, BoostGradMovie, BoostKnobMovie, BoostStoryMovie } from '../three/learn/BoostStory';
import { ADA, ADA_T, APTS, BAG_DEPTH, BAG_N, BAG_SPREAD, BEST, BIGGEST, CMP, DEPTH2, F0, GRAD_CHECK, GRAD_ROWS, HUBER_DELTA, LR_MAIN, LTEST, LTRAIN, LVAL, MAIN, NEW_PRED, NEW_SIZE, NEW_STEPS, ROUNDS, RUNS, S1, S2 } from '../three/learn/boostStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const FLOW = ['The data', 'Split', 'Houses → points', 'Start with the mean', 'Fit the errors', 'Add with η', 'Round by round', 'Predict & check', 'Learning rate', 'Rounds & stopping', 'The gradient view', 'AdaBoost', 'Bagging vs boosting'];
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
    title: 'Predict a new house, then check',
    body: (
      <>
        <p>{`A new ${NEW_SIZE} m² house starts at F₀ = ${f1(F0)} and every tree nudges it: after rounds 1 to ${NEW_STEPS.length - 1} the running prediction is ${NEW_STEPS.map(f1).join(', ')}, and after all ${BEST} rounds it is ₹${f1(NEW_PRED())} L. Predicting is just evaluating every tree and summing.`}</p>
        <p>{`On the held-out houses, using the ${BEST} rounds chosen on validation, the validation MSE is ${f1(c(BEST).val)} and the test MSE ${f1(c(BEST).test)}, against ${f1(r0.val)} and ${f1(r0.test)} for the plain average. Boosting is clearly better than the starting guess, and the validation houses were used only to choose ${BEST}, so the test houses give the honest figure.`}</p>
      </>
    ),
    stage: at(7, <BoostStoryMovie phase={7} />),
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
    stage: at(8, <BoostKnobMovie focus="lr" />),
    takeaway: 'Smaller η = smoother and more reliable, but needs more rounds.',
  },
  {
    title: 'How many rounds: overfitting and early stopping',
    body: (
      <>
        <p>{`Training error never stops falling: with η = ${LR_MAIN} it goes from ${f1(r0.train)} to ${f1(c(20).train)} at round 20 and ${f2(c(ROUNDS).train)} at round ${ROUNDS}. Validation error behaves differently: ${f1(c(10).val)} at round 10, ${f1(c(20).val)} at round 20, and then it barely moves (${f1(c(BEST).val)} at its minimum, round ${BEST}). The gap between the two curves is the model memorising noise in 16 houses: the training error is ${f1(c(ROUNDS).val / c(ROUNDS).train)} times smaller than validation at the end.`}</p>
        <p>{`Early stopping means choosing the round with the best validation error (here ${BEST}, at η = ${LR_MAIN}) and discarding the later trees. With only ${LVAL.length} validation houses this choice is noisy, so in practice you use a bigger validation set or cross-validation and stop when there has been no improvement for a set number of rounds. Using depth-2 trees instead of stumps, the best validation error (${f1(DEPTH2.val[DEPTH2.best])}) arrives already at round ${DEPTH2.best}: stronger trees need fewer rounds.`}</p>
      </>
    ),
    stage: at(9, <BoostKnobMovie focus="rounds" />),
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
    stage: at(10, <BoostGradMovie />),
    takeaway: 'Residual = negative gradient of squared loss; other losses just change the tree target.',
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
    stage: at(11, <AdaMovie />),
    takeaway: 'AdaBoost: reweight wrong points, vote with α = ½ ln((1−ε)/ε).',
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
    stage: at(12, <BoostCompareMovie />),
    takeaway: 'Bagging cuts variance, boosting cuts bias; tune η, rounds and depth, stop early.',
  },
];

export default function LcBoosting({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
