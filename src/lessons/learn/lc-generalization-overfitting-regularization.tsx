import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CvMovie, DecompMovie, DiagMovie, EarlyStopMovie, FitGoodMovie, LassoMovie, LearnCurveMovie, OverfitMovie, RefitMovie, RidgeMovie, UnderfitMovie, ValCurveMovie } from '../three/learn/GenStory';
import * as G from '../three/learn/genStoryData';
import { LTEST, LTRAIN, LVAL, lpoly } from '../three/learn/linregData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const FLOW = ['Generalisation', 'Underfitting', 'Overfitting', 'Many refits', 'Bias + variance', 'Learning curves', 'Validation curve', 'Ridge (L2)', 'Lasso (L1)', 'Early stopping', 'Cross-validation', 'Fixes'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Generalization flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const D = G.DIAG, BV = G.BV, R = G.RIDGE, L = G.LASSO.paths, E = G.EARLY, CV = G.CV;
const P1 = lpoly(1);
const lc = G.LEARN, lastS = lc.simple[lc.simple.length - 1], firstC = lc.complex[0], lastC = lc.complex[lc.complex.length - 1];

const STEPS: LessonStep[] = [
  {
    title: 'What generalisation is',
    body: (
      <>
        <p className="lsn-definition"><b>Generalisation</b> is how well a model does on data it has never seen. A model is trained to do well on its <b>training</b> data, but what we care about is the <b>unseen</b> error: houses that come tomorrow.</p>
        <p><b>In plain words:</b> a good model learns the trend, not the accidents of the examples it happened to see.</p>
        <p>{`Our 24 houses are split into ${LTRAIN.length} training, ${LVAL.length} validation and ${LTEST.length} test houses. A straight line is fitted on the training houses only. Its error on those houses (the training error) is ${f1(P1.trainRmse)} lakh; on the validation houses ${f1(P1.valRmse)}, and on the test houses ${f1(G.TEST_AT(1))}. Because the three numbers are about equal, the line has generalised: what it learned from sixteen houses holds for the other eight.`}</p>
        <p>Training error alone is a poor guide, because a model can always get it lower by becoming more flexible. The next steps show what goes wrong, how to spot it, and how to fix it.</p>
      </>
    ),
    stage: at(0, <FitGoodMovie />),
    takeaway: 'Generalisation = error on unseen data; compare it with the training error.',
  },
  {
    title: 'Underfitting: too simple (high bias)',
    body: (
      <>
        <p>{`An underfit model cannot even follow the training data. The flat line (degree 0, it predicts the average price for every house) has training error ${f1(D[0].train)} and validation error ${f1(D[0].val)}. Both are high, and both are close to each other.`}</p>
        <p><b>How to identify it:</b> training error itself is high. There is little gap between training and validation error, because the model is bad everywhere. The error also stays high if you add more data, since the model structure cannot express the pattern. This is <b>high bias</b>: the model's built-in assumption (here, "price does not depend on size") is wrong.</p>
        <p>Compare with the straight line: it keeps the same data, but the error falls from {f1(D[0].train)} to {f1(D[1].train)} on training houses. A good reference level is the noise floor, the error a perfect model would still make, which for this data is about {G.NOISE_SD} lakh.</p>
      </>
    ),
    stage: at(1, <UnderfitMovie />),
    takeaway: 'Underfit: training error is high and close to validation error.',
  },
  {
    title: 'Overfitting: too flexible (high variance)',
    body: (
      <>
        <p>{`A degree-8 curve has nine free numbers for only sixteen training houses. It bends to pass close to nearly every one: training error ${f1(D[3].train)}, the lowest of all the models. But on the validation houses the error is ${f1(D[3].val)}, and on the test houses ${f1(G.TEST_AT(8))}, worse than the plain straight line (${f1(P1.valRmse)} and ${f1(G.TEST_AT(1))}).`}</p>
        <p><b>How to identify it:</b> a large <b>gap</b>: training error far below validation error (here {f1(D[3].gap)} lakh, against {f1(D[1].gap)} for the line). The fitted curve also wiggles between the houses, a sign it is following noise. This is <b>high variance</b>: the model would look different if trained on a different sample of houses.</p>
        <p>The gap is the signal, not the training error on its own: low training error alone could be a good model or an overfit one. Only unseen data tells them apart.</p>
      </>
    ),
    stage: at(2, <OverfitMovie />),
    takeaway: 'Overfit: low training error, much higher validation error (a big gap).',
  },
  {
    title: 'Bias and variance: refit the model many times',
    body: (
      <>
        <p>To measure bias and variance we need to see how the model changes from one training set to another. The experiment: draw 300 fresh training sets of 16 houses from a known pattern (the grey dashed curve), plus noise of {G.NOISE_SD} lakh, and fit the same model to each. A real project cannot do this, but a <b>bootstrap</b> (resampling the training data with replacement) gives a similar picture.</p>
        <ul>
          <li><b>Bias²</b>: how far the <i>average</i> of all the refits (red) is from the real pattern. Degree 0 averages {f1(BV[0].bias2)} units of squared error away.</li>
          <li><b>Variance</b>: how much individual refits (orange) differ from that average. Degree 8 gives {f1(BV[8].variance)}.</li>
        </ul>
        <p>{`Pick the degrees on the stage. Degree 0 has tiny variance (${f1(BV[0].variance)}) but huge bias² (${f1(BV[0].bias2)}): every refit agrees and every one is wrong. Degree 3 has almost no bias² (${f2(BV[3].bias2)}) but variance ${f1(BV[3].variance)}. Degree 8 has bias² ${f2(BV[8].bias2)}, yet variance ${f1(BV[8].variance)}: right on average, wrong each time.`}</p>
      </>
    ),
    stage: at(3, <RefitMovie />),
    takeaway: 'Bias: the average refit is off. Variance: refits disagree with each other.',
  },
  {
    title: 'The bias–variance trade-off, measured',
    body: (
      <>
        <p>For one new house, the expected squared error of a model splits into three parts:</p>
        <Tex block>{String.raw`\mathbb{E}\big[(y-\hat f(x))^2\big]=\underbrace{\big(\mathbb{E}[\hat f(x)]-f(x)\big)^2}_{\text{bias}^2}+\underbrace{\mathbb{E}\big[(\hat f(x)-\mathbb{E}[\hat f(x)])^2\big]}_{\text{variance}}+\underbrace{\sigma^2}_{\text{noise}}`}</Tex>
        <p>{`The noise term (${G.NOISE_SD}² = ${G.BV[0].noise}) is a floor no model can go under. Over degrees 0 to 8, bias² falls from ${f1(BV[0].bias2)} to ${f2(BV[8].bias2)} while variance rises from ${f1(BV[0].variance)} to ${f1(BV[8].variance)}. The sum is smallest at degree ${G.BV_DEGREE_BEST} (${f1(BV[G.BV_DEGREE_BEST].total)}, an error of about ${f1(Math.sqrt(BV[G.BV_DEGREE_BEST].total))} lakh) and much larger at both ends (${f1(BV[0].total)} at degree 0, ${f1(BV[8].total)} at degree 8). That is the trade-off: reducing one usually raises the other, and the best model sits in the middle.`}</p>
      </>
    ),
    stage: at(4, <DecompMovie />),
    takeaway: 'Error = bias² + variance + noise; the best complexity balances the first two.',
  },
  {
    title: 'Learning curves: does more data help?',
    body: (
      <>
        <p>A <b>learning curve</b> plots training and validation error against the number of training examples. Its shape tells which problem you have, and whether collecting more data is worth the cost.</p>
        <ul>
          <li><b>Simple model (a line)</b>: the two curves meet by about n = {lastS.n} at {f1(lastS.train)} and {f1(lastS.test)}, which is above the noise floor of {G.NOISE_SD}. More data will not lower this: the line cannot bend. Fix the model, not the data amount.</li>
          <li><b>Complex model (degree 6)</b>: with n = {firstC.n} houses the training error is {f1(firstC.train)} but the unseen error is {f1(firstC.test)}. With n = {lastC.n} they come together at {f1(lastC.train)} and {f1(lastC.test)}, lower than the line's. More data cures the variance.</li>
        </ul>
        <p>So: curves that meet high up mean high bias; a wide gap that shrinks with data means high variance.</p>
      </>
    ),
    stage: at(5, <LearnCurveMovie />),
    takeaway: 'Curves meeting high up: bias. A wide gap that closes with data: variance.',
  },
  {
    title: 'The validation curve: pick the complexity',
    body: (
      <>
        <p>{`A <b>validation curve</b> plots the error against one setting, here the polynomial degree. Training error only goes down. The validation error falls, then rises. On our real houses the lowest validation error is at degree ${G.REAL_BEST} (${f1(G.REAL_DEG[G.REAL_BEST].val)}); degree 8 reaches ${f1(G.REAL_DEG[8].train)} on training but ${f1(G.REAL_DEG[8].val)} on validation.`.replace(/<\/?b>/g, '')}</p>
        <p>{`With only ${LVAL.length} validation houses the curve is bumpy (degree 7 dips to ${f1(G.REAL_DEG[7].val)} by luck). The second view averages 300 training sets and shows the true U shape, with its minimum at degree ${G.BV_DEGREE_BEST}. That is exactly why one small validation set is not enough, and why cross-validation (later) exists.`}</p>
      </>
    ),
    stage: at(6, <ValCurveMovie />),
    takeaway: 'Choose the setting where validation error is lowest, not training error.',
  },
  {
    title: 'Regularisation I: L2 (ridge) shrinks weights',
    body: (
      <>
        <p><b>Regularisation</b> adds a penalty on the size of the weights to the loss, so the model prefers smooth, simple functions even when it has many features:</p>
        <Tex block>{String.raw`\text{Ridge (L2):}\ \ \text{MSE}+\lambda\sum_j w_j^2`}</Tex>
        <p>{`On the degree-8 model, λ = 0 gives weights of total size ${Math.round(R[0].norm)} and a wiggling curve: training error ${f1(R[0].train)}, validation ${f1(R[0].val)}. λ = 1 shrinks the weights to ${Math.round(R[3].norm)}: the curve is smooth, training error rises to ${f1(R[3].train)} (worse on the houses it sees), but validation improves to ${f1(R[3].val)}. A little bias is traded for a large cut in variance. λ is a knob chosen by validation: too small keeps the wiggles, too large flattens everything into underfit.`}</p>
        <p>Penalised models need features on the same scale, because the penalty treats all weights alike.</p>
      </>
    ),
    stage: at(7, <RidgeMovie />),
    takeaway: 'L2 shrinks all weights; a small loss in training fit buys better unseen error.',
  },
  {
    title: 'Regularisation II: L1 (lasso) zeroes weights',
    body: (
      <>
        <Tex block>{String.raw`\text{Lasso (L1):}\ \ \text{MSE}+\lambda\sum_j |w_j|`}</Tex>
        <p>{`The absolute-value penalty has a corner at zero, so as λ grows weights do not just shrink, they become exactly 0. On the same degree-8 features: λ = ${L[0].l} leaves ${L[0].nonzero} of 8 weights non-zero and overfits (training ${f1(L[0].train)}, validation ${f1(L[0].val)}); λ = ${L[1].l} keeps ${L[1].nonzero} (validation ${f1(L[1].val)}); λ = ${L[2].l} keeps ${L[2].nonzero} (validation ${f1(L[2].val)}); λ = ${L[3].l} keeps ${L[3].nonzero} and underfits (validation ${f1(L[3].val)}).`}</p>
        <p>So L1 does feature selection while it trains, and gives a short readable model. Elastic net mixes L1 and L2: sparsity with stability when features are correlated. L2 shrinks everything a little; L1 removes some entirely.</p>
      </>
    ),
    stage: at(8, <LassoMovie />),
    takeaway: 'L1 drives some weights exactly to zero: a built-in feature selector.',
  },
  {
    title: 'Early stopping, dropout and data augmentation',
    body: (
      <>
        <p>{`Another regulariser costs nothing: <b>stop training early</b>. We fit the degree-8 model by gradient descent without any penalty. In the first epochs it learns the broad shape; later it starts bending to individual houses. Validation error is lowest at epoch ${E.best.epoch} (${f1(E.best.val)}); training on to epoch ${E.EPOCHS} lowers training error to ${f1(E.last.train)} but validation drifts up to ${f1(E.last.val)}. In practice: watch the validation error every epoch, keep the best weights, and stop after it has not improved for some patience epochs.`.replace(/<\/?b>/g, '')}</p>
        <p>Two more regularisers for neural networks. <b>Dropout</b> randomly switches off a share of units on every training step, so no unit can rely on a single partner; at prediction time all units are used. <b>Data augmentation</b> adds modified copies of the training examples (flipped or cropped images, noisy or paraphrased text): it is a cheap way to get more data, which lowers variance directly. Both fight the same enemy: memorising instead of learning.</p>
      </>
    ),
    stage: at(9, <EarlyStopMovie />),
    takeaway: 'Early stopping: keep the weights from the epoch where validation error was lowest.',
  },
  {
    title: 'Cross-validation: a steadier estimate',
    body: (
      <>
        <p>{`One validation set is a noisy judge. On our ${G.CV_POOL.length} non-test houses, six random hold-outs of 4 houses score the same straight line anywhere from ${f1(CV.holdout.min)} to ${f1(CV.holdout.max)}. <b>Cross-validation</b> trains several times on different parts and averages, so every house is used for validation.`.replace(/<\/?b>/g, '')}</p>
        <ul>
          <li><b>Hold-out</b>: one split; mean of the six shown, {f1(CV.holdout.mean)}, but any single one is unreliable.</li>
          <li><b>k-fold</b> (k = {CV.K}): scores {CV.kfold.folds.map((f) => f1(f.score)).join(', ')}; mean {f1(CV.kfold.mean)}. Use k = 5 or 10 in practice.</li>
          <li><b>Stratified k-fold</b>: keeps the class (or here, the price range) balanced in every fold; mean {f1(CV.stratified.mean)}. Essential for rare classes.</li>
          <li><b>Leave-one-out</b>: {CV.loo.folds.length} fits, mean {f1(CV.loo.mean)}; nearly unbiased but expensive and each score is noisy (from {f2(CV.loo.min)} to {f1(CV.loo.max)}).</li>
          <li><b>Time-series split</b>: always train on the past and validate on the next block, mean {f1(CV.time.mean)}. Shuffled folds would let the model see the future.</li>
        </ul>
        <p>{`<b>Nested cross-validation</b>: if you choose a setting (like the degree) with CV and then report that same CV score, the score is optimistic. Nested CV picks the degree inside each outer training part and scores it on the held-out outer fold. Here the inner scores average ${f1(G.NESTED.meanInner)} but the honest outer score is ${f1(G.NESTED.meanOuter)}. Keep the test set untouched until the very end.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(10, <CvMovie />),
    takeaway: 'Average several validation scores; match the scheme to the data (stratified, time-ordered).',
  },
  {
    title: 'What to do about it, and common questions',
    body: (
      <>
        <p>Read the two errors together:</p>
        <table>
          <thead><tr><th>Symptom</th><th>Diagnosis</th><th>What to try</th></tr></thead>
          <tbody>
            <tr><td>Training error high, validation similar</td><td>High bias (underfit)</td><td>More flexible model, more or better features, weaker regularisation, train longer</td></tr>
            <tr><td>Training error low, validation much higher</td><td>High variance (overfit)</td><td>More data, simpler model, fewer features, stronger regularisation, early stopping, dropout, augmentation</td></tr>
            <tr><td>Both low and close</td><td>Good fit</td><td>Check once on the test set</td></tr>
            <tr><td>Both high even with a rich model</td><td>Noise or bad data</td><td>Check labels and features; the noise floor may be near</td></tr>
          </tbody>
        </table>
        <dl className="lsn-qa"><dt>How do you detect overfitting?</dt><dd>Training error far below validation or cross-validation error, and a validation curve that turns upward as complexity grows.</dd></dl>
        <dl className="lsn-qa"><dt>Why not tune on the test set?</dt><dd>Then the test score is no longer an unbiased estimate of performance on new data.</dd></dl>
        <dl className="lsn-qa"><dt>Will more data fix underfitting?</dt><dd>No: the learning curves meet high up. More data helps variance, not bias.</dd></dl>
        <dl className="lsn-qa"><dt>L1 or L2?</dt><dd>L1 for a sparse, readable model; L2 when all features matter and are correlated; elastic net for both.</dd></dl>
      </>
    ),
    stage: at(11, <DiagMovie />),
    takeaway: 'High bias: more capacity. High variance: more data or more constraint.',
  },
];

export default function LcGeneralizationOverfittingRegularization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
