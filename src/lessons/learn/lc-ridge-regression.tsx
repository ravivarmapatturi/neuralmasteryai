import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CloudMovie, CorrMovie, PathMovie, RidgeErrMovie } from '../three/learn/RidgeHouse3D';
import { BOOT, CORR, FITS } from '../three/learn/ridgeHouses';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const FLOW = ['The problem', 'Unstable weights', 'The penalty', 'Stable again', 'Choosing λ'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Ridge regression flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [b0, b1, b3] = BOOT;
const [r0, r1] = FITS;

const STEPS: LessonStep[] = [
  {
    title: 'What ridge regression is, and the problem it solves',
    body: (
      <>
        <p className="lsn-definition"><b>Ridge regression</b> is linear regression with an <b>L2 penalty</b>: it minimises the squared error plus λ times the sum of the squared weights, which shrinks the weights towards zero and keeps them stable when features are correlated or data is scarce.</p>
        <p>Back to the houses, now with two features: size and bedrooms. Plot them against each other: bigger houses have more bedrooms. {`Their correlation is ${f2(CORR)}; 1 would mean they always move in perfect step.`}</p>
        <p>This is called <b>multicollinearity</b>. When two features carry almost the same information, the model can give the credit to either one, or give a lot to one and take it back from the other. The next step shows what that does.</p>
      </>
    ),
    stage: at(0, <CorrMovie />),
    takeaway: 'Correlated features → the model cannot decide how to split the credit.',
  },
  {
    title: 'Plain linear regression: the weights jump around',
    body: (
      <>
        <p>To see how trustworthy the weights are, refit the model 200 times, each time on a slightly different set of training houses (drawn with replacement from the 9). Each dot is one refit: its position is the weight on size (across) and on bedrooms (up).</p>
        <p>{`Without any penalty the cloud is huge: the size weight jumps by about ±${f1(b0.sdSize)} and the bedroom weight by ±${f1(b0.sdBeds)}. In ${b0.negBeds} of ${b0.ws.length} refits the bedroom weight is even negative (red dots), as low as ${f1(b0.minBeds)}: the model would claim that an extra bedroom makes a house cheaper.`}</p>
        <p>The predictions may still look fine, because a big weight on one feature is cancelled by the other. But the weights, which people read to explain the model, are meaningless. This is <b>high variance</b>.</p>
      </>
    ),
    stage: at(1, <CloudMovie start={0} />),
    takeaway: 'Correlated features + little data = weights that swing wildly between refits.',
  },
  {
    title: 'The fix: charge a price for big weights',
    body: (
      <>
        <p>Ridge changes what training minimises. Keep the squared error, and add a penalty for large weights:</p>
        <Tex block>{String.raw`\text{loss} = \sum_i \big(y_i - \hat y_i\big)^2 \;+\; \lambda \big(w_{\text{size}}^2 + w_{\text{beds}}^2\big)`}</Tex>
        <p>λ (lambda) sets how expensive big weights are. With λ = 0 it is plain linear regression. As λ grows, the weights are pulled towards zero, and towards <b>sharing</b> the credit between the two similar features instead of fighting over it.</p>
        <p>{`The stage traces the weights as λ goes from 0 to 100: from (${f2(r0.w[0])}, ${f2(r0.w[1])}) at λ = 0, to (${f2(r1.w[0])}, ${f2(r1.w[1])}) at λ = 1, towards (0, 0). Features must be standardised first, or the penalty would punish features just for their units.`}</p>
        <p>It even has a closed form: w = (XᵀX + λI)⁻¹ Xᵀy. Adding λ to the diagonal is what makes the matrix safely invertible.</p>
      </>
    ),
    stage: at(2, <PathMovie />),
    takeaway: 'Loss + λ·(sum of squared weights): weights shrink and share the credit.',
  },
  {
    title: 'With ridge, the weights stay put',
    body: (
      <>
        <p>Run the same 200 refits with the penalty on. Pick λ on the stage:</p>
        <ul>
          <li>{`λ = 0: ±${f1(b0.sdSize)} and ±${f1(b0.sdBeds)}, ${b0.negBeds} refits with a negative bedroom weight.`}</li>
          <li>{`λ = 1: ±${f1(b1.sdSize)} and ±${f1(b1.sdBeds)}, ${b1.negBeds} negative.`}</li>
          <li>{`λ = 3: ±${f1(b3.sdSize)} and ±${f1(b3.sdBeds)}, ${b3.negBeds} negative.`}</li>
        </ul>
        <p>The cloud collapses to a tight spot with both weights positive: bigger house and more bedrooms both raise the price, as they should. That is ridge's job: trade a little <b>bias</b> (weights pulled towards zero) for much less <b>variance</b>.</p>
      </>
    ),
    stage: at(3, <CloudMovie start={1} />),
    takeaway: 'Ridge trades a little bias for a lot less variance in the weights.',
  },
  {
    title: 'Choosing λ, honestly',
    body: (
      <>
        <p>{`Does ridge also predict better here? Measured on the validation houses: λ = 0 gives ₹${f2(r0.val)} L, λ = 1 gives ₹${f2(r1.val)} L, and larger λ is worse still. On this small, clean dataset the unpenalised model predicts best, even though its weights are unstable.`}</p>
        <p>So the honest summary: ridge always makes the weights more stable and more believable; whether it also improves accuracy depends on the data. It usually helps when there are many features, many of them correlated or noisy, and not much data. Choose λ by cross-validation (scikit-learn: <code>RidgeCV</code>), never on the test set.</p>
        <dl className="lsn-qa"><dt>Why standardise before ridge?</dt><dd>The penalty is on raw weight size; without scaling, features measured in large units get punished less and small-unit features more.</dd></dl>
        <dl className="lsn-qa"><dt>Ridge vs lasso?</dt><dd>Ridge (L2) shrinks all weights but keeps them; lasso (L1) can set some exactly to zero and so selects features. Next chapter.</dd></dl>
        <dl className="lsn-qa"><dt>What does λ trade off?</dt><dd>Bias against variance: bigger λ, smaller and steadier weights, but more systematic error.</dd></dl>
      </>
    ),
    stage: at(4, <RidgeErrMovie />),
    takeaway: 'Ridge = stable weights; accuracy gain depends on the data; pick λ by cross-validation.',
  },
];

export default function LcRidgeRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
