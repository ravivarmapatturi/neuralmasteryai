import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ClsMovie, CostMovie, LrMovie, PathMovie, PenMovie, RegMovie, SchedMovie, SgdStoryMovie, StreamMovie } from '../three/learn/SgdStory';
import { AvgMovie, GradNoiseMovie, MomentumMovie, OrderMovie, ScaleMovie } from '../three/learn/SgdMovies';
import { AVG, GN_POINT, GN_TRUE, GRAD_NOISE, MOM_BETA, ORDER, SCALE_FIELD } from '../three/learn/sgdExtraData';
import {
  BATCH, CHUNKS, CLS, CLS_ALPHA, COST, DRIFT, DRIFT_AT, GD_EPOCHS, LR_RUNS, LR_VALUES, LTEST, LTRAIN, LVAL, MB, MIN, MOM, MX, N, OUTLIER, PATH_STATS, PEN, PEN_ALPHA,
  REG, REG_DELTA, REG_EPS, REG_REF, SCALE, SCHED, SCHED_EPOCHS, SGD1, SGD_FINAL, SGD_LR, SHUF, STREAM, MB_EPOCHS, NEW_SIZE,
} from '../three/learn/sgdStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['Definition', 'Batch GD', 'One house', 'Paths', 'Step size', 'Schedules', 'Averaging', 'Shuffling', 'Mini-batch', 'Momentum', 'Classifier', 'Regressor', 'Penalties', 'Streaming', 'Scaling', 'Pros & cons'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="SGD flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [pBatch, pSgd, pMini] = PATH_STATS;
const [small, good, large] = LR_RUNS;
const blow = large.epochLoss.findIndex((l) => l > 1e6);
const [cConst, cInv, cStep] = SCHED;
const [sorted, shuffled] = SHUF;
const [m1, m4, m16] = MB;
const [gn1, , gn4, , gn16] = GRAD_NOISE;
const [sc0, sc1] = SCALE_FIELD;
const [b0, b5, b8, b95] = MOM_BETA;
const [oSorted, oShuf] = ORDER;
const [plain, mom] = MOM;
const [rSq, rHu, rEp] = REG;
const [pNone, pL2, pL1, pEn] = PEN;
const cls = Object.fromEntries(CLS.map((c) => [c.name, c])) as Record<string, (typeof CLS)[number]>;
const costBatch = COST[0], costMini = COST[1], costSgd = COST[2];
const chunkErr = STREAM.map((s) => f1(s.rmseBefore)).join(', ');
const spike = STREAM[DRIFT_AT];

const STEPS: LessonStep[] = [
  {
    title: 'What stochastic gradient descent is',
    body: (
      <>
        <p className="lsn-definition"><b>Stochastic gradient descent (SGD)</b> trains a model by updating its weights after each single example (or small mini-batch) instead of after the whole dataset. That one example's gradient is a cheap, noisy estimate of the full gradient, so each step is fast and roughly right. It is the engine behind linear models on huge data and behind neural networks. In scikit-learn, <code>SGDRegressor</code> and <code>SGDClassifier</code> are linear models trained this way.</p>
        <p><b>In plain words:</b> instead of reading every house before taking one careful step, look at one house, nudge the line towards it, and move on to the next.</p>
        <p>{`We reuse the 24 houses of the linear-regression lesson: size in m², price in ₹ lakh. ${LTRAIN.length} are for training, ${LVAL.length} for validation and ${LTEST.length} for test. The model is a line, price = w × size + b, and we measure it with the mean squared error. Size is standardised (centred on ${f1(MX)} m²) so that w means "extra price per typical spread of size".`}</p>
      </>
    ),
    stage: at(0, <SgdStoryMovie phase={0} />),
    takeaway: 'SGD: update the weights after one example or a small batch, not the whole dataset.',
  },
  {
    title: 'Recap: full-batch gradient descent',
    body: (
      <>
        <p>In the linear-regression lesson, gradient descent looked at <b>all</b> training houses, averaged their gradients and took one step. That is <b>full-batch</b> gradient descent. Each house becomes a point, and the red line starts flat at w = 0, b = 0.</p>
        <Tex block>{String.raw`w \leftarrow w - \alpha\,\frac{1}{n}\sum_{i=1}^{n} 2\,(\hat y_i - y_i)\,x_i,\qquad b \leftarrow b - \alpha\,\frac{1}{n}\sum_{i=1}^{n} 2\,(\hat y_i - y_i)`}</Tex>
        <p>{`With a step size of 0.1, one pass over the ${N} houses is one update. The training error falls from ${f1(BATCH.epochLoss[0])} to ${f1(BATCH.epochLoss[5])} after 5 updates and ${f1(BATCH.epochLoss[GD_EPOCHS])} after ${GD_EPOCHS}, close to the best possible ${f1(MIN.loss)}.`}</p>
        <p>With 16 houses that is nothing. With 100 million rows, every single step means reading all 100 million. That cost is what SGD removes.</p>
      </>
    ),
    stage: at(1, <SgdStoryMovie phase={1} />),
    takeaway: 'Full batch: one careful step per full pass over the data.',
  },
  {
    title: 'One house at a time',
    body: (
      <>
        <p>SGD picks a single house, measures its error and updates straight away. The orange arrow is that house's error: the line is pulled towards it, and only it.</p>
        <Tex block>{String.raw`w \leftarrow w - \alpha\cdot 2\,(\hat y_i - y_i)\,x_i,\qquad b \leftarrow b - \alpha\cdot 2\,(\hat y_i - y_i)`}</Tex>
        <p>{`One pass over the ${N} houses is now ${N} updates instead of one. With a step size of ${SGD_LR}, the training error after the first pass is already ${f1(SGD1.epochLoss[1])}, where full-batch GD with its single update stands at ${f1(BATCH.epochLoss[1])}.`}</p>
        <p>{`After 20 passes the line sits at w = ${f1(SGD_FINAL.w)}, b = ${f1(SGD_FINAL.b)} with training error ${f1(SGD1.epochLoss[20])}. On houses it never saw, the validation RMSE is ₹${f1(SGD_FINAL.val)} lakh and the test RMSE ₹${f1(SGD_FINAL.test)} lakh, and a new ${NEW_SIZE} m² house is predicted at ₹${f1(SGD_FINAL.pred)} lakh.`}</p>
        <p>Because each step needs only one example, SGD can also learn from data that never fits in memory, or never ends.</p>
      </>
    ),
    stage: at(2, <SgdStoryMovie phase={2} />),
    takeaway: 'SGD: many cheap updates, one per example, long before the data is read once.',
  },
  {
    title: 'The path across the loss landscape',
    body: (
      <>
        <p>Every (w, b) pair has a training error. Drawn as contour lines, the error is a bowl: the rings are equal-error lines and the green diamond is the best pair. Each method starts at (0, 0) and walks downhill; pick one to watch it, or all three together.</p>
        <ul>
          <li>{`Full batch: ${pBatch.updates} updates, a smooth straight walk. Error after 5 passes ${f1(pBatch.loss5)}, after 15 passes ${f1(pBatch.loss15)}.`}</li>
          <li>{`SGD, one house per update: ${pSgd.updates} updates and a zig-zag, because each house points slightly differently. But it is already at ${f1(pSgd.loss5)} after 5 passes and ${f1(pSgd.loss15)} after 15.`}</li>
          <li>{`Mini-batch of 4: ${pMini.updates} updates, in between. Error ${f1(pMini.loss5)} after 5 passes, ${f1(pMini.loss15)} after 15.`}</li>
        </ul>
        <p>The cost of speed is noise: SGD never lands exactly on the diamond, it wanders around it. The next steps are about taming that.</p>
      </>
    ),
    stage: at(3, <PathMovie kind="paths" />),
    takeaway: 'Full batch walks smoothly; SGD zig-zags but gets close much sooner.',
  },
  {
    title: 'The step size (learning rate)',
    body: (
      <>
        <p>The step size α decides how far each update moves. It is the most important knob. Same houses, same shuffling, three values of α:</p>
        <ul>
          <li>{`Too small (${LR_VALUES[0]}): safe but crawling. After ${small.epochs} passes the error is still ${f1(small.epochLoss[small.epochs])}.`}</li>
          <li>{`Good (${LR_VALUES[1]}): the error drops to ${f1(good.epochLoss[2])} within 2 passes and then flattens near the best (${f1(MIN.loss)}).`}</li>
          <li>{`Too large (${LR_VALUES[2]}): every update overshoots the best point by more than it started, so the error grows instead of shrinking. ${blow >= 0 ? `It passes a million by pass ${blow}` : 'It explodes'} and never recovers.`}</li>
        </ul>
        <p>A useful rule of thumb: if the loss goes up or turns into NaN, cut α by 10; if it barely moves, raise it.</p>
      </>
    ),
    stage: at(4, <LrMovie />),
    takeaway: 'Too small crawls, too large diverges; the right step size drops the loss fast then flattens.',
  },
  {
    title: 'Shrinking the step: learning-rate schedules',
    body: (
      <>
        <p>With a fixed α, SGD never settles. At the best point the average gradient is zero, but each single house still pulls somewhere, so the weights keep jumping around the minimum: a <b>noise ball</b>. A big step early on is good (cover ground), a big step at the end is bad (it is the ball's size). So shrink α over time.</p>
        <ul>
          <li>{`Constant (${cConst.note}): in the last pass the 16 updates sit on average ${f2(cConst.radius)} away from the best (w, b). Final training error ${f2(cConst.finalLoss)}, best is ${f2(MIN.loss)}.`}</li>
          <li>{`1/t decay (${cInv.note}): the step falls to ${cInv.lastLr.toFixed(4)} by the end and the ball shrinks to ${f2(cInv.radius)}. Final error ${f2(cInv.finalLoss)}.`}</li>
          <li>{`Step decay (${cStep.note}): the step ends at ${cStep.lastLr.toFixed(4)}, ball ${f2(cStep.radius)}, final error ${f2(cStep.finalLoss)}.`}</li>
        </ul>
        <p>{`All three ran ${SCHED_EPOCHS} passes from the same start. Pick a schedule on the stage to see the step size shrink on the left and the last pass of updates around the best point on the right. scikit-learn's "optimal" and "invscaling" schedules are decays of this kind; deep learning adds a warm-up first, then cosine or step decay.`}</p>
      </>
    ),
    stage: at(5, <SchedMovie />),
    takeaway: 'A fixed step leaves a noise ball around the minimum; decay the step to settle.',
  },
  {
    title: 'Averaging the iterates (ASGD)',
    body: (
      <>
        <p>{`There is a second way to calm the noise ball, and it keeps the big step: leave α alone and average the weights instead. After a warm-up of ${AVG.startPass} passes, keep a running mean of every (w, b) the run visits. Each single iterate bounces around the best point, but the bounces point in all directions, so they cancel in the mean. This is averaged SGD (Polyak-Ruppert averaging); scikit-learn switches it on with average=True.`}</p>
        <p>{`Here is the constant-step run from the previous step (α = 0.1, ${AVG.updates.toLocaleString('en-US')} updates after the warm-up). At the very last update the plain weights are ${f2(AVG.lastRaw)} away from the best (w, b); the running average is ${f2(AVG.lastAvg)} away. Over the last 20 passes the plain weights average ${f2(AVG.meanRaw)} away, the average ${f2(AVG.meanAvg)}. Training error: ${f2(AVG.lossRaw)} plain, ${f2(AVG.lossAvg)} averaged, against ${f2(MIN.loss)} at the best.`}</p>
        <p>Averaging costs one extra copy of the weights and no extra passes. It does not help a model whose loss surface has many valleys (a deep network), where the mean of two good points can be a bad point, but for the convex losses in this lesson it is nearly free accuracy.</p>
      </>
    ),
    stage: at(6, <AvgMovie />),
    takeaway: 'Average the visited weights: the noise cancels while the step stays large.',
  },
  {
    title: 'Shuffle the data every pass',
    body: (
      <>
        <p>SGD assumes each update is a fair sample of the data. If the data arrives in a fixed order, that breaks. Here the same SGD runs twice for the same number of passes: once with the houses sorted from cheapest to dearest on every pass, once reshuffled every pass.</p>
        <p>{`The stage zooms on passes 12 to 15 and plots the weight w after every one of the 64 updates, with the price of the house behind each update above it. Sorted: inside every pass w moves ${f2(oSorted.meanRange)} on average. The first 8 updates (cheap houses) pull w by ${f2(oSorted.first8)} and the last 8 (dear houses) push it by ${f2(oSorted.last8)}, a sawtooth that repeats every pass. Shuffled: w still moves ${f2(oShuf.meanRange)} per pass, but there is no repeating shape, because a cheap house can come at any position.`}</p>
        <p>{`Sorted: the last pass starts with the cheap houses pulling the line down and ends with the dear ones pulling it up, so the training error swings by ${f1(sorted.swing)} inside that single pass, and ends at ${f1(sorted.loss)} after ${15} passes. Shuffled: the swing is ${f1(shuffled.swing)} and the error ends at ${f1(shuffled.loss)}.`}</p>
        <p>The fix costs nothing: shuffle every pass (scikit-learn's <code>shuffle=True</code> is the default). The same problem appears in real data whenever files are grouped by time, by customer, or by label.</p>
      </>
    ),
    stage: at(7, <OrderMovie />),
    takeaway: 'Shuffle every pass, or the last examples seen pull the weights towards themselves.',
  },
  {
    title: 'Mini-batches: between one and all',
    body: (
      <>
        <p>A mini-batch averages the gradients of a few houses before each update. That keeps most of SGD's speed and removes some of its noise. Three sizes on the same 16 houses over {MB_EPOCHS} passes:</p>
        <ul>
          <li>{`Batch 1: ${m1.perEpoch} updates per pass, ${m1.updates} in total. Error ${f1(m1.loss5)} after 5 passes, but the weights wobble ${f1(m1.radius)} around the best point.`}</li>
          <li>{`Batch 4: ${m4.perEpoch} updates per pass. Error ${f1(m4.loss5)} after 5 passes and a smaller wobble, ${f1(m4.radius)}.`}</li>
          <li>{`Batch 16 (the whole training set): ${m16.perEpoch} update per pass. Smooth, but only ${f1(m16.loss5)} after 5 passes because it has made only 5 steps.`}</li>
        </ul>
        <p>{`Why the wobble differs: stand at one fixed point, w = ${f1(GN_POINT.w)}, b = ${f1(GN_POINT.b)} (after 4 full passes). The true gradient over all 16 houses is (${f1(GN_TRUE.gw)}, ${f1(GN_TRUE.gb)}). Draw ${300} random mini-batches and compute each one's gradient. Single houses give 300 different arrows whose average lands on the true gradient, (${f1(gn1.mgw)}, ${f1(gn1.mgb)}), so each is an honest but noisy guess, ${f1(gn1.rms)} away on average. Batches of 4 are ${f1(gn4.rms)} away, batches of 16 are exactly the true gradient (distance ${gn16.rms < 0.01 ? '0' : f1(gn16.rms)}). The spread shrinks roughly like one over the square root of the batch size.`}</p>
        <p>Small batches give more updates for the same data and more noise; large batches are steadier and keep a GPU busy, but give fewer updates. Neural networks typically use 32 to 512 examples per batch.</p>
      </>
    ),
    stage: at(8, <GradNoiseMovie />),
    takeaway: 'Bigger batches: less noise, fewer updates per pass. Smaller: more updates, more noise.',
  },
  {
    title: 'Momentum: keep some of the last step',
    body: (
      <>
        <p>Momentum adds a memory. Instead of using only the newest gradient, the update keeps a running average, so steps in a consistent direction build up speed and random wiggles partly cancel:</p>
        <Tex block>{String.raw`v \leftarrow \beta\,v + g,\qquad w \leftarrow w - \alpha\,v`}</Tex>
        <p>{`How long the memory lasts is set by β: the gradient from j updates ago still counts β^j, so the memory is about 1 / (1 − β) updates long: ${b0.window.toFixed(0)} for β = 0, ${b5.window.toFixed(0)} for 0.5, ${b8.window.toFixed(0)} for 0.8, ${b95.window.toFixed(0)} for 0.95. Pick a β on the stage to see its memory bars and its error curve. With β = 0.95 the run reaches within 20% of the best at pass ${b95.first} but then swings out to an error of ${Math.max(...b95.run.epochLoss.slice((b95.first ?? 0) + 1)).toFixed(0)}: the memory is too long for this step size.`}</p>
        <p>{`Same mini-batches of 4 and the same step ${0.02}, with β = 0 (plain) and β = 0.8. After 5 passes the error is ${f1(plain.loss5)} for plain steps and ${f1(mom.loss5)} with momentum; after 10 passes ${f1(plain.loss10)} against ${f1(mom.loss10)}. Momentum reaches within 20% of the best error after ${mom.first ?? 'more than 20'} passes, plain steps after ${plain.first ?? 'more than 20'}.`}</p>
        <p>{`It is not free: the built-up speed can carry the weights past the best point and curl back. Measured as path length divided by the straight distance from the start to the best point, plain steps give ${f2(plain.wiggle)} and momentum ${f2(mom.wiggle)}. The pay-off is arriving sooner, which is why nearly every neural-network optimiser carries a momentum term.`}</p>
      </>
    ),
    stage: at(9, <MomentumMovie />),
    takeaway: 'Momentum speeds up consistent directions, at the price of some overshoot.',
  },
  {
    title: 'SGDClassifier: same engine, different losses',
    body: (
      <>
        <p>SGD is an optimiser, not a model. Change the loss and the same update loop trains a different classifier. Here it learns to separate 24 house listings that sold within 30 days from those that did not, from the asking price over the estimate and the size. The loss is a function of the <b>margin</b> m = y·score: positive when the listing is on the correct side, large and positive when confidently correct.</p>
        <ul>
          <li><b>hinge</b> (a linear support vector machine): zero once m ≥ 1, so well-classified listings stop pulling. {`Training accuracy ${pct(cls.hinge.train)}, validation ${pct(cls.hinge.val)}, test ${pct(cls.hinge.test)}.`}</li>
          <li><b>log loss</b> (logistic regression): never exactly zero, gives probabilities. {`Training ${pct(cls.log_loss.train)}, validation ${pct(cls.log_loss.val)}, test ${pct(cls.log_loss.test)}.`}</li>
          <li><b>modified Huber</b>: a smooth squared hinge that grows only linearly for badly wrong points, so outliers matter less. {`Training ${pct(cls.modified_huber.train)}, validation ${pct(cls.modified_huber.val)}, test ${pct(cls.modified_huber.test)}.`}</li>
          <li><b>perceptron</b>: only counts mistakes, and updates only on them. {`Training ${pct(cls.perceptron.train)}, validation ${pct(cls.perceptron.val)}, test ${pct(cls.perceptron.test)}.`}</li>
        </ul>
        <p>{`Each ran ${60} passes with a decaying step and a small L2 penalty (α = ${CLS_ALPHA}). The pills show each loss curve and the boundary it reaches on the same listings. With only 16 training listings, and 4 each for validation and test, the accuracies are rough guides; the shapes of the losses are the lesson.`}</p>
      </>
    ),
    stage: at(10, <ClsMovie />),
    takeaway: 'The loss decides the classifier: hinge = linear SVM, log loss = logistic regression.',
  },
  {
    title: 'SGDRegressor: squared, Huber, ε-insensitive',
    body: (
      <>
        <p>{`For regression the loss is a function of the error e = predicted − real. To show the difference, one listing in the training set has a mistyped price: ${OUTLIER.size} m² for ₹${OUTLIER.price} lakh (the orange diamond). Grey dashes show the line fitted without it.`}</p>
        <ul>
          <li><b>Squared error</b> (<code>squared_error</code>, the default): the bad price costs e², a huge amount, so it drags the line up. {`Slope ${f2(rSq.slope)} lakh per m², error on the 8 clean unseen houses ${f1(rSq.clean)} (clean-fit reference ${f1(REG_REF.clean)}).`}</li>
          <li><b>Huber</b> (<code>huber</code>, switch at {`${REG_DELTA}`} lakh): squared for small errors, only linear for big ones, so the outlier pulls less. {`Slope ${f2(rHu.slope)}, error on clean houses ${f1(rHu.clean)}.`}</li>
          <li><b>ε-insensitive</b> (<code>epsilon_insensitive</code>, ε = {`${REG_EPS}`} lakh): errors smaller than ε cost nothing, larger ones grow linearly (the loss behind support vector regression). {`Slope ${f2(rEp.slope)}, error on clean houses ${f1(rEp.clean)}.`}</li>
        </ul>
        <p>All three used the same decaying step, 200 passes and the same start. The choice matters when the data has outliers; on clean data squared error is usually fine.</p>
      </>
    ),
    stage: at(11, <RegMovie />),
    takeaway: 'Squared error is sensitive to outliers; Huber and ε-insensitive limit their pull.',
  },
  {
    title: 'Regularisation inside the update',
    body: (
      <>
        <p>SGD models take a <code>penalty</code> that is simply an extra term in the update, pulling every weight towards zero:</p>
        <Tex block>{String.raw`w_j \leftarrow w_j - \alpha\left(\underbrace{2(\hat y - y)\,x_j}_{\text{data}} + \underbrace{\lambda\,w_j}_{\text{L2}}\right),\qquad w_j \leftarrow \operatorname{sign}(w_j)\,\max(0,\ |w_j| - \alpha\lambda_1)\ \ \text{(L1)}`}</Tex>
        <p>L2 shrinks each weight in proportion to its size (ridge). L1 subtracts a fixed amount each step and snaps small weights to exactly zero (lasso). Elastic net mixes the two. The stage uses two features, size and bedrooms, which move together, with penalty strength α = {PEN_ALPHA}.</p>
        <p>{`Weights (size, bedrooms): no penalty ${f1(pNone.w[0])}, ${f1(pNone.w[1])}; L2 ${f1(pL2.w[0])}, ${f1(pL2.w[1])}; L1 ${f1(pL1.w[0])}, ${f1(pL1.w[1])}; elastic net ${f1(pEn.w[0])}, ${f1(pEn.w[1])}. Validation RMSE: ${f1(pNone.val)}, ${f1(pL2.val)}, ${f1(pL1.val)} and ${f1(pEn.val)}.`}</p>
        <p>On 16 clean houses the penalty does not help, because there is little noise to guard against, and L2 costs some accuracy. Penalties pay off with many features, correlated features or noisy labels. Larger α pushes L1 weights all the way to zero; because SGD updates are noisy, L1 weights in SGD tend to hover near zero rather than sit exactly there unless the step has decayed.</p>
      </>
    ),
    stage: at(12, <PenMovie />),
    takeaway: 'penalty = "l2", "l1" or "elasticnet" adds a pull towards zero to every update.',
  },
  {
    title: 'Online learning with partial_fit',
    body: (
      <>
        <p>Because SGD only needs the current example, a model can learn from data that arrives in pieces. <code>partial_fit</code> runs one pass over whatever chunk you give it and keeps the weights. Here houses arrive in {CHUNKS} chunks of 10. For each chunk the model first predicts (that error is the honest one, since it has not seen these houses), then learns from it.</p>
        <p>{`RMSE on each new chunk before learning from it: ${chunkErr}. The first chunk is bad because the model starts at zero; by chunk 4 it is close to the noise floor.`}</p>
        <p>{`From chunk ${DRIFT_AT + 1} on, every price in the stream rises by ₹${DRIFT} lakh (the market moved). The old model is suddenly wrong, with RMSE ${f1(spike.rmseBefore)} on that chunk, and the next updates pull it back: after learning from that chunk its error on it is ${f1(spike.rmseAfter)}, and the following chunks stay low. A model trained once and frozen would keep making that error.`}</p>
        <p>Practical notes: scale features with a fixed scaler (the statistics cannot be recomputed on a stream), set the classes up front for classifiers, and keep a fixed step size if the data can drift, because a fully decayed step stops adapting.</p>
      </>
    ),
    stage: at(13, <StreamMovie />),
    takeaway: 'partial_fit: predict on the new chunk, then learn from it; the model keeps adapting.',
  },
  {
    title: 'Feature scaling is not optional',
    body: (
      <>
        <p>The step size that is safe for one weight may be far too big or small for another when features live on different scales. With the raw size in m² (around 100) the loss bowl becomes a long thin valley: a step that is safe across the valley barely moves along it.</p>
        <p>{`The stage draws, at 35 points of each bowl, the direction plain gradient descent would step in, and colours it by how well it points at the best (w, b). On the round bowl (standardised size) every arrow points straight at the best point, alignment ${f2(sc0.meanCos)}. On the raw-size bowl the arrows mostly point across the valley, alignment only ${f2(sc1.meanCos)}, and ${Math.round(sc1.badShare * 35)} of the 35 are more than 45° off. A big step then overshoots across the valley while the progress along it is tiny, which is the zig-zag.`}</p>
        <p>{`Both runs below are plain gradient descent, each with the largest step that is still stable for its data. With standardised size the bowl is round (ratio of curvatures ${SCALE.kappaZ.toFixed(0)}) and the best fit is reached in ${SCALE.z.reach} pass. With raw size the ratio is ${Math.round(SCALE.kappaR).toLocaleString('en-US')}: after 60 passes the training error is still ${f1(SCALE.r.lossKeep)} against ${f1(SCALE.z.lossKeep)}, and it needs ${SCALE.r.reach === null ? 'more than the passes tried' : SCALE.r.reach.toLocaleString('en-US')} passes to get within 1% of the best.`}</p>
        <p>The rule: always standardise inputs for SGD (<code>StandardScaler</code> in a pipeline, fitted on the training data only). Also scale or centre the target when it is far from zero, as the bias then starts far from its answer.</p>
      </>
    ),
    stage: at(14, <ScaleMovie />),
    takeaway: 'Standardise features first, or SGD crawls along a long thin valley.',
  },
  {
    title: 'When to use SGD, and interview questions',
    body: (
      <>
        <p>{`How much data must be processed to get within 10% of the best error, starting from nothing? Full batch: ${costBatch.examples} examples (${costBatch.updates} updates). Mini-batch of 4: ${costMini.examples} examples. Single-example SGD: ${costSgd.examples} examples. On a tiny set the gaps are small; on millions of rows they decide whether training is possible at all.`}</p>
        <ul>
          <li><b>Strengths:</b> works on data too big for memory, learns online, each step is cheap, one code path covers many losses and penalties.</li>
          <li><b>Weaknesses:</b> sensitive to the step size and its schedule, needs feature scaling, noisy (never exactly at the minimum unless the step decays), several hyperparameters (loss, penalty strength, passes, step schedule).</li>
          <li><b>Rule of thumb:</b> for small tabular data prefer the exact solvers (<code>LinearRegression</code>, <code>LogisticRegression</code>); reach for SGD when rows number in the hundreds of thousands or more, data streams in, or you are training a neural network.</li>
        </ul>
        <dl className="lsn-qa"><dt>Batch GD, SGD or mini-batch?</dt><dd>Batch for small data and exact steps; SGD for huge or streaming data; mini-batch (the neural-network default) for a balance of noise and speed.</dd></dl>
        <dl className="lsn-qa"><dt>Why does SGD need a decaying learning rate?</dt><dd>Each step uses a noisy gradient, so with a fixed step the weights keep bouncing in a ball around the minimum. Shrinking the step shrinks the ball.</dd></dl>
        <dl className="lsn-qa"><dt>What do SGDClassifier(loss="hinge") and loss="log_loss" give?</dt><dd>A linear SVM and logistic regression, trained with the same SGD loop. Log loss also gives probabilities.</dd></dl>
        <dl className="lsn-qa"><dt>Why shuffle each epoch, and why scale features?</dt><dd>Shuffling keeps each update a fair sample of the data; scaling makes one step size suit every weight.</dd></dl>
        <dl className="lsn-qa"><dt>What does partial_fit do?</dt><dd>One pass over the chunk you give it, keeping the current weights, so a model can learn from a stream.</dd></dl>
      </>
    ),
    stage: at(15, <CostMovie />),
    takeaway: 'SGD wins on huge or streaming data; scale features, tune and decay the step.',
  },
];

export default function LcSgdClassifierRegressor({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
