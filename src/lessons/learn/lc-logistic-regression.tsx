import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BoundaryMovie2, LineFailMovie, ListingsMovie, LogGDMovie, SigmoidMovie, ThresholdMovie } from '../three/learn/LogisticHouse3D';
import { ACC1, ACC2, confusion, ALL, FIT_L, GAP50, GD_RUNS, LINE, LISTINGS, SPLIT } from '../three/learn/logisticHouses';

const f2 = (v: number) => v.toFixed(2), pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['The question', 'Why not a line', 'Sigmoid', 'Log loss', 'Train', 'Threshold', 'Two features'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Logistic regression flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const fast = LISTINGS.filter((l) => l.fast).length;
const run = (lr: number) => GD_RUNS.find((r) => r.lr === lr)!.hist;
const c5 = confusion(ALL, 0.5), c3 = confusion(ALL, 0.3), c7 = confusion(ALL, 0.7);

const STEPS: LessonStep[] = [
  {
    title: 'What logistic regression is',
    body: (
      <>
        <p className="lsn-definition"><b>Logistic regression</b> is a supervised classification algorithm that models the probability of a binary label as the sigmoid of a weighted sum of the input features, p(y = 1 | x) = σ(w·x + b), with weights learned by minimizing log loss (binary cross-entropy).</p>
        <p><b>In plain words:</b> linear regression answers "how much?"; logistic regression answers "yes or no, and how sure?".</p>
        <p>{`We continue with the houses from linear regression. ${LISTINGS.length} houses were listed for sale; ${fast} sold within 30 days (green flag) and ${LISTINGS.length - fast} did not (red flag). The feature is the `}<b>price gap</b>{`: asking price minus the fair price our linear-regression line predicts for that size. Question: will a new listing sell fast? We split once again: ${SPLIT.train.length} to train, ${SPLIT.val.length} to validate, ${SPLIT.test.length} to test.`}</p>
      </>
    ),
    stage: at(0, <ListingsMovie />),
    takeaway: 'Binary label, probability out: p(sold fast | price gap).',
  },
  {
    title: 'Why a straight line does not work',
    body: (
      <>
        <p>Code the label as 1 (sold fast) and 0 (did not) and fit a linear regression line to it. The line keeps going: for very underpriced houses it predicts more than 1, for very overpriced ones less than 0. Neither is a probability.</p>
        <p>{`Our line is ŷ = ${f2(LINE.w)} × gap + ${f2(LINE.b)}. A few extreme listings also tilt it a lot, because squared error punishes the far points hardest, even though those points are the easiest to classify.`}</p>
        <p>We need a curve that stays between 0 and 1.</p>
      </>
    ),
    stage: at(1, <LineFailMovie />),
    takeaway: 'Regression lines escape [0, 1]; classification needs a bounded output.',
  },
  {
    title: 'Squash the score: the sigmoid',
    body: (
      <>
        <p>Keep the weighted sum, now called the <b>score</b> or <b>logit</b>, z = w·gap + b, and pass it through the <b>sigmoid</b>:</p>
        <Tex block>{String.raw`\sigma(z) = \frac{1}{1 + e^{-z}} \in (0, 1)`}</Tex>
        <p>Large positive z gives a probability near 1, large negative near 0, and z = 0 gives exactly 0.5. Turned around, z is the <b>log-odds</b>: log(p / (1 − p)) = w·gap + b, so each weight says how much one unit of a feature changes the log-odds.</p>
        <p>{`Our trained model: p = σ(${f2(FIT_L.w)} × gap + ${f2(FIT_L.b)}). The weight is negative: the more overpriced, the less likely a fast sale. p crosses 50% at a gap of ${f2(GAP50)} L.`}</p>
      </>
    ),
    stage: at(2, <SigmoidMovie />),
    takeaway: 'p = σ(w·x + b): a linear score squashed into a probability.',
  },
  {
    title: 'Measure how wrong: log loss',
    body: (
      <>
        <p>For each house the model gives p = probability of "sold fast". If it did sell fast, we want p near 1; if not, near 0. <b>Log loss</b> (binary cross-entropy) charges −log of the probability given to what really happened:</p>
        <Tex block>{String.raw`\mathcal{L} = -\frac{1}{m}\sum_{i=1}^{m}\Big[y^{(i)}\log p^{(i)} + (1-y^{(i)})\log\big(1-p^{(i)}\big)\Big]`}</Tex>
        <p>Being confident and wrong is very expensive: p = 0.01 for a house that did sell fast costs −log 0.01 ≈ 4.6, while p = 0.9 costs only 0.11. It comes from maximum likelihood, and unlike squared error through a sigmoid it gives a convex bowl with one minimum.</p>
        <p>{`Our model's log loss on the training houses is ${FIT_L.loss.toFixed(3)}. It cannot reach 0: some houses sold against the trend (an overpriced one sold fast, an underpriced one did not).`}</p>
      </>
    ),
    stage: at(3, <SigmoidMovie />),
    takeaway: 'Log loss punishes confident mistakes hardest; it is convex for logistic regression.',
  },
  {
    title: 'Train it: gradient descent',
    body: (
      <>
        <p>There is no closed-form solution, so we use gradient descent. The gradient has the same shape as in linear regression, error times input:</p>
        <Tex block>{String.raw`\frac{\partial \mathcal{L}}{\partial w} = \frac{1}{m}\sum_i \big(p^{(i)} - y^{(i)}\big)\,x^{(i)}, \qquad w \leftarrow w - \alpha\,\frac{\partial \mathcal{L}}{\partial w}`}</Tex>
        <p>{`Start from w = b = 0 (p = 0.5 for every house, log loss ${run(0.1)[0].loss.toFixed(3)}). After 80 steps: α = 0.01 reaches ${run(0.01)[80].loss.toFixed(3)}, α = 0.1 ${run(0.1)[80].loss.toFixed(3)}, α = 0.5 ${run(0.5)[80].loss.toFixed(3)}. Watch the S-curve tilt as w grows.`}</p>
        <p>If the classes can be separated perfectly, the weights grow without limit (the curve becomes a step). Regularization (an L2 penalty, scikit-learn's default) stops that.</p>
      </>
    ),
    stage: at(4, <LogGDMovie />),
    takeaway: 'Same recipe as before: gradient = (p − y)·x, averaged; step downhill.',
  },
  {
    title: 'From probability to a decision: the threshold',
    body: (
      <>
        <p>To act, we turn p into yes/no with a <b>threshold</b>: predict "sells fast" when p ≥ threshold. The default 0.5 is not sacred. The right threshold depends on which mistake costs more.</p>
        <ul>
          <li><b>Precision</b>: of the houses we said would sell fast, how many did. <b>Recall</b>: of the houses that sold fast, how many we caught.</li>
          <li>{`Threshold 0.3: precision ${pct(c3.precision)}, recall ${pct(c3.recall)}.`}</li>
          <li>{`Threshold 0.5: precision ${pct(c5.precision)}, recall ${pct(c5.recall)}, accuracy ${pct(c5.acc)}.`}</li>
          <li>{`Threshold 0.7: precision ${pct(c7.precision)}, recall ${pct(c7.recall)}.`}</li>
        </ul>
        <p>{`Pick the threshold on the validation houses, then report the test score once. At 0.5, accuracy is ${pct(ACC1.train)} on train, ${pct(ACC1.val)} on validation and ${pct(ACC1.test)} on test.`}</p>
      </>
    ),
    stage: at(5, <ThresholdMovie />),
    takeaway: 'Lower threshold = more recall, less precision; tune it on validation data.',
  },
  {
    title: 'Two features: the decision boundary',
    body: (
      <>
        <p>Instead of the hand-made gap, give the model the two raw features, size and asking price (standardized). The boundary p = 0.5 is where the score is 0:</p>
        <Tex block>{String.raw`w_1\,\text{size} + w_2\,\text{ask} + b = 0`}</Tex>
        <p>{`That is a straight line in the plane. Houses above it (asking too much for their size) are predicted slow; below it, fast. The model rediscovers the fair-price line on its own, and scores the same (${pct(ACC2.val)} validation accuracy), because the gap was already a linear combination of these two features.`}</p>
        <p>Logistic regression can only draw straight boundaries. For curved ones, add feature crosses or polynomial features, or use trees or neural networks. For more than two classes, softmax regression gives one weight vector per class.</p>
      </>
    ),
    stage: at(6, <BoundaryMovie2 />),
    takeaway: 'The decision boundary of logistic regression is always linear in its features.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why not use MSE for logistic regression?</dt><dd>MSE through a sigmoid is non-convex and gives tiny gradients for confident mistakes; log loss is convex and comes from maximum likelihood.</dd></dl>
        <dl className="lsn-qa"><dt>How do you read a weight?</dt><dd>One unit more of that feature changes the log-odds by w, i.e. multiplies the odds by e^w.</dd></dl>
        <dl className="lsn-qa"><dt>Is logistic regression linear?</dt><dd>Its decision boundary is linear in the features; the probability is not.</dd></dl>
        <dl className="lsn-qa"><dt>Classes are imbalanced. What changes?</dt><dd>Accuracy misleads; use precision/recall or PR-AUC, class weights, and tune the threshold on validation data.</dd></dl>
      </>
    ),
    stage: at(6, <ThresholdMovie />),
    takeaway: 'Score → sigmoid → probability → log loss → gradient descent → threshold.',
  },
];

export default function LcLogisticRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
