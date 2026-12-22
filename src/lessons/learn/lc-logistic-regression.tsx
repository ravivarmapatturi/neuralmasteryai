import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { LogLossCurveMovie, LogMapMovie, LogOddsMovie, LogPenaltyMovie, LogRegStoryMovie, LogSoftmaxMovie, LogThresholdMovie } from '../three/learn/LogRegStory';
import { ACC1, CONF, EPOCHS1, FIN1, FIT2, GAP50, GD1, GS, GTEST, GTRAIN, GVAL, KCLS, LAMBDA2, LAMS, LOSSES, LR1, NEW_G, NEW_P, ODDS_PER_PCT, OLS, PENFITS, SEP, SOFT, SOFT_GAPS } from '../three/learn/logregStoryData';

const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), pc = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['The data', 'Split', 'Listings → points', 'Why not a line', 'Sigmoid', 'Log loss', 'Why log loss', 'Training', 'Predict & check', 'Threshold', 'Two features', 'Regularise', 'Softmax', 'Assumptions'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Logistic regression flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const worst = LOSSES.reduce((a, b) => (b.loss > a.loss ? b : a));
const [c3, c5, c8] = CONF;
const SEP_N = SEP.length;
const KCLS_TXT = KCLS.join(', ');

const STEPS: LessonStep[] = [
  {
    title: 'What logistic regression is',
    body: (
      <>
        <p className="lsn-definition"><b>Logistic regression</b> is a classifier: it predicts the <b>probability</b> that an example belongs to the positive class by passing a weighted sum of the features through the <b>sigmoid</b> function, p = σ(w·x + b). Training picks w and b to minimise the <b>log loss</b> (cross-entropy). A threshold on p, usually 0.5, turns the probability into a yes/no decision.</p>
        <p><b>In plain words:</b> it is linear regression whose output is squeezed into 0…1 so it can be read as a chance.</p>
        <p>Our data: 24 flat listings, each with its asking price relative to a fair-value estimate (%) and its size, and whether it sold within 30 days. Overpriced listings tend not to sell, but not always: real labels overlap.</p>
      </>
    ),
    stage: at(0, <LogRegStoryMovie phase={0} />),
    takeaway: 'Logistic regression: p = σ(w·x + b), trained with log loss, thresholded for a decision.',
  },
  {
    title: 'Split the listings before training',
    body: <p>{`${GTRAIN.length} listings for training, ${GVAL.length} for validation (to choose settings like the threshold or the penalty) and ${GTEST.length} for a final test. The model must be judged on listings it never saw. Features are standardised on the training listings (the price gap has mean ${GS.mg.toFixed(1)}% and spread ${GS.sg.toFixed(1)}), which keeps gradient descent well behaved.`}</p>,
    stage: at(1, <LogRegStoryMovie phase={1} />),
    takeaway: 'Train / validation / test, and scale features on training data only.',
  },
  {
    title: 'Listings become points at 0 or 1',
    body: <p>With one feature, each training listing becomes a point: its price gap along the bottom, and its label on the side, 1 if it sold fast, 0 if not. Low gaps sit mostly at 1, high gaps mostly at 0, with a few surprises in the middle. That middle zone is where a probability is more honest than a hard yes or no.</p>,
    stage: at(2, <LogRegStoryMovie phase={2} />),
    takeaway: 'A binary target: every point sits at y = 0 or y = 1.',
  },
  {
    title: 'Why a straight line does not work',
    body: <p>{`Fitting ordinary linear regression to the 0/1 labels gives a line that keeps going: at a gap of −10% it predicts ${f2(OLS.atMinus10)}, at +22% it predicts ${f2(OLS.f(22))}. Neither is a probability. A line also lets far-away points tilt it, although they are already obviously classified. We need an S-shaped curve that flattens at 0 and 1.`}</p>,
    stage: at(3, <LogRegStoryMovie phase={3} />),
    takeaway: 'A line on 0/1 labels predicts values outside 0…1.',
  },
  {
    title: 'The sigmoid turns a score into a probability',
    body: (
      <>
        <p>Keep the linear score z = w·x + b (any real number), then squash it:</p>
        <Tex block>{String.raw`p = \sigma(z) = \frac{1}{1 + e^{-z}},\qquad \log\frac{p}{1-p} = z = \mathbf w^\top\mathbf x + b`}</Tex>
        <p>{`The second form says the log-odds are linear in the features; that is what "logistic regression" means. A big negative z gives p near 0, a big positive z gives p near 1, and z = 0 gives exactly 0.5. With the trained model, p = 0.5 at a gap of ${GAP50.toFixed(1)}%: that is the decision boundary. Each extra percentage point of overpricing multiplies the odds of a fast sale by ${f2(ODDS_PER_PCT)}.`}</p>
      </>
    ),
    stage: at(4, <LogRegStoryMovie phase={4} />),
    takeaway: 'σ(z) maps any score into 0…1; log-odds are linear in x.',
  },
  {
    title: 'Log loss: how wrong is a probability?',
    body: (
      <>
        <p>For a listing with label y and predicted p, the probability the model gave to what really happened is p if y = 1 and 1 − p if y = 0. Multiply these over all listings (the likelihood), take the negative log and average:</p>
        <Tex block>{String.raw`L = -\frac1n\sum_i \big[y_i\log p_i + (1-y_i)\log(1-p_i)\big]`}</Tex>
        <p>{`Each orange bar is one listing's −log(probability of its true label). Confident right answers cost almost nothing; confident mistakes are very expensive. Our worst is a listing priced ${worst.gap > 0 ? '+' : ''}${worst.gap}% that ${worst.y ? 'did sell' : 'did not sell'} although the model gave it ${f2(worst.y ? worst.p : 1 - worst.p)}: loss ${f2(worst.loss)}. The mean over all 16 is ${f3(FIN1.loss)}.`}</p>
        <p>Why not squared error? Combined with the sigmoid it makes a bumpy loss with flat regions; log loss is convex, so there is one minimum and gradient descent finds it.</p>
      </>
    ),
    stage: at(5, <LogRegStoryMovie phase={6} />),
    takeaway: 'Log loss = −mean log(probability of the true label); convex and harsh on confident mistakes.',
  },
  {
    title: 'Why log loss and not squared error',
    body: (
      <>
        <p>{`Look at one listing at a time. If it really sold, the model's loss is −log(p) where p is the probability it gave to "sold". At p = 0.9 that costs ${(-Math.log(0.9)).toFixed(2)}, at p = 0.5 it costs ${(-Math.log(0.5)).toFixed(2)}, at p = 0.05 it costs ${(-Math.log(0.05)).toFixed(2)}, and it keeps climbing without limit as p approaches 0. Squared error on the same probability can never pass 1.`}</p>
        <p>That unbounded growth is the point: a model that says "99% sure" and is wrong must be pushed hard. Flip the pills to see the mirror image for a listing that did not sell.</p>
      </>
    ),
    stage: at(6, <LogLossCurveMovie />),
    takeaway: 'Log loss punishes confident mistakes without limit; squared error caps at 1.',
  },
  {
    title: 'Training: gradient descent, epoch by epoch',
    body: (
      <>
        <p>The gradient of the log loss has a remarkably simple form: prediction minus label, times the feature.</p>
        <Tex block>{String.raw`\frac{\partial L}{\partial w} = \frac1n\sum_i (p_i - y_i)\,x_i,\qquad \frac{\partial L}{\partial b} = \frac1n\sum_i (p_i - y_i)`}</Tex>
        <p>{`Starting from w = 0, b = 0 (p = 0.5 for everyone, loss ${f3(GD1[0].loss)}), each epoch moves w and b a step of size ${LR1} downhill. The curve steepens and shifts: loss ${f3(GD1[5].loss)} at epoch 5, ${f3(GD1[10].loss)} at epoch 10, ${f3(FIN1.loss)} at epoch ${EPOCHS1}, with w = ${f2(FIN1.w)} and b = ${f2(FIN1.b)}. There is no closed-form answer as in linear regression, so an iterative method is always used (gradient descent, or Newton's method / L-BFGS in libraries).`}</p>
      </>
    ),
    stage: at(7, <LogRegStoryMovie phase={5} />),
    takeaway: 'Gradient = mean of (p − y)·x; no closed form, so iterate.',
  },
  {
    title: 'Predict a new listing, then check',
    body: <p>{`A new listing priced +${NEW_G.gap}% gets p = ${f2(NEW_P)}, ${NEW_P >= 0.5 ? 'above 0.5, so the prediction is "will sell fast"' : 'below 0.5, so the prediction is "will not sell fast"'}, and the ${f2(NEW_P)} itself tells how sure the model is. On the held-out listings: training accuracy ${pc(ACC1.train)}, validation ${Math.round(ACC1.val * GVAL.length)}/${GVAL.length}, test ${Math.round(ACC1.test * GTEST.length)}/${GTEST.length}. With so few held-out listings each one moves the score by 25 points, which is why real projects use more data or cross-validation.`}</p>,
    stage: at(8, <LogRegStoryMovie phase={7} />),
    takeaway: 'The output is a probability; the class comes from comparing it to a threshold.',
  },
  {
    title: 'The threshold: trading precision for recall',
    body: (
      <>
        <p>0.5 is only a default. Moving the threshold changes which mistakes the model makes. On the 16 training listings:</p>
        <ul>
          <li>{`threshold ${c3.t}: ${c3.tp} true positives, ${c3.fp} false positives, ${c3.fn} missed: precision ${pc(c3.precision)}, recall ${pc(c3.recall)}`}</li>
          <li>{`threshold ${c5.t}: precision ${pc(c5.precision)}, recall ${pc(c5.recall)}`}</li>
          <li>{`threshold ${c8.t}: ${c8.fp} false positives but ${c8.fn} missed: precision ${pc(c8.precision)}, recall ${pc(c8.recall)}`}</li>
        </ul>
        <p><b>Precision</b> = of the listings we called "will sell", how many did. <b>Recall</b> = of the listings that sold, how many we caught. Pick the threshold on validation data according to which mistake costs more; the ROC and precision–recall curves summarise every threshold at once.</p>
      </>
    ),
    stage: at(9, <LogThresholdMovie />),
    takeaway: 'Lower threshold → higher recall; higher threshold → higher precision.',
  },
  {
    title: 'Two features: a straight boundary, soft probabilities',
    body: <p>{`With price gap and size together, z = w₁·gap + w₂·size + b, and the p = 0.5 boundary is the straight line where z = 0. Away from it the probability fades smoothly: the colour map is the model's p everywhere. Standardised weights: gap ${f2(FIT2.w[0])}, size ${f2(FIT2.w[1])}. The gap matters far more, and bigger flats are slightly harder to sell at the same gap. Accuracy: training ${pc(FIT2.train)}, validation ${pc(FIT2.val)}, test ${pc(FIT2.test)}. Logistic regression can only draw straight boundaries; curved ones need extra features (squares, interactions) or another model.`}</p>,
    stage: at(10, <LogMapMovie />),
    takeaway: 'The decision boundary is linear: w·x + b = 0.',
  },
  {
    title: 'Regularisation: stopping runaway weights',
    body: (
      <>
        <p>{`Keep only the training listings that one gap threshold separates perfectly (${SEP_N} of 16). Now the log loss can always be lowered by making the step steeper, so with no penalty the weight never stops growing: ${PENFITS[0].hist.map((h) => Math.abs(h.w).toFixed(1)).join(', ')} after 10, 50, 200, 1000 and 3000 epochs. A penalty fixes it. L2 (ridge) adds λ/2·‖w‖²; L1 (lasso) adds λ·Σ|w| and can switch features off. In common libraries the parameter C is 1/λ: smaller C, stronger penalty.`}</p>
        <p>{`Use the pills to try λ = ${LAMS.slice(1).join(', ')}: the weight settles at ${PENFITS.slice(1).map((f) => f.w.toFixed(2)).join(', ')} and the curve turns back into a soft S, at the price of a higher training loss (${PENFITS.slice(1).map((f) => f.loss.toFixed(2)).join(', ')}). For the two-feature model we used λ = ${LAMBDA2}.`}</p>
      </>
    ),
    stage: at(11, <LogPenaltyMovie />),
    takeaway: 'On separable data an unpenalised weight runs off to infinity; L1/L2 keeps it finite.',
  },
  {
    title: 'More than two classes: softmax',
    body: (
      <>
        <p>{`Suppose we also want to know how fast a flat sells: ${KCLS_TXT}. Give each class its own score z_k = w_k·x + b_k, exponentiate so every score is positive, and divide by the total so they sum to 1:`}</p>
        <Tex block>{String.raw`p(\text{class } k \mid \mathbf x) = \frac{e^{z_k}}{\sum_j e^{z_j}}`}</Tex>
        <p>{`Pick a price with the pills. At +${SOFT_GAPS[1]}% the three probabilities are ${SOFT.probs(SOFT_GAPS[1]).map((v) => v.toFixed(2)).join(' / ')}; at +${SOFT_GAPS[2]}% they are ${SOFT.probs(SOFT_GAPS[2]).map((v) => v.toFixed(2)).join(' / ')}. Training accuracy is ${pc(SOFT.acc)}. With two classes this collapses to the sigmoid. Alternatively one-vs-rest trains one binary model per class. Softmax regression is exactly the last layer of a neural network classifier.`}</p>
      </>
    ),
    stage: at(12, <LogSoftmaxMovie />),
    takeaway: 'Softmax: one score per class, exponentiate and normalise to probabilities.',
  },
  {
    title: 'Assumptions and when to use it',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Linear log-odds</b>: the log-odds change linearly with each feature. Check it by binning a feature and plotting the empirical log-odds, as the movie does: the dots should hug the line. Fix a bend with transforms or splines.</li>
          <li><b>Independent observations</b>: one listing does not influence another (no repeated measures of the same thing).</li>
          <li><b>Little multicollinearity</b>: highly correlated features make individual weights unstable (check VIF); predictions can still be fine.</li>
          <li><b>Enough examples per feature</b>, especially of the rarer class; with heavy class imbalance use class weights or adjust the threshold.</li>
        </ol>
        <p>No normality or constant-variance assumptions are needed, unlike linear regression. Use it as the first baseline for any classification problem: fast, interpretable (each weight is a log-odds ratio) and well calibrated.</p>
        <dl className="lsn-qa"><dt>Why is it called regression if it classifies?</dt><dd>It regresses the log-odds on the features; the classification comes only from thresholding the probability.</dd></dl>
        <dl className="lsn-qa"><dt>Logistic regression vs SVM?</dt><dd>Same linear boundary family, different loss: log loss gives probabilities from every point; hinge loss gives a max-margin boundary from support vectors only.</dd></dl>
        <dl className="lsn-qa"><dt>How do you read a weight?</dt><dd>e^w is the factor by which the odds multiply for one unit more of that feature, holding the others fixed.</dd></dl>
      </>
    ),
    stage: at(13, <LogOddsMovie />),
    takeaway: 'Linear log-odds, independent rows, limited collinearity; a strong, interpretable baseline.',
  },
];

export default function LcLogisticRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
