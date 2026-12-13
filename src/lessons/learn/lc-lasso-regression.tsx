import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BarsMovie, LassoPathMovie, SoftMovie } from '../three/learn/LassoHouse3D';
import { FITS, PATH } from '../three/learn/lassoHouses';

const f2 = (v: number) => v.toFixed(2);
const FLOW = ['Too many features', 'The L1 penalty', 'Why exact zeros', 'The path', 'Lasso vs ridge'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Lasso flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [l0, l05, , l8] = FITS;
const bedsGone = PATH.find((p) => Math.abs(p.w[1]) < 1e-9)?.lam ?? 0;

const STEPS: LessonStep[] = [
  {
    title: 'What lasso is, and the problem: useless features',
    body: (
      <>
        <p className="lsn-definition"><b>Lasso regression</b> (least absolute shrinkage and selection operator) is linear regression with an <b>L1 penalty</b>: it minimises the squared error plus λ times the sum of the absolute weights. Unlike ridge, it sets some weights to exactly zero, so it also <b>selects features</b>.</p>
        <p>Real datasets come with columns that do not matter. Give our houses two extra columns that have nothing to do with price: a <b>listing number</b> and the <b>weekday</b> the house was listed.</p>
        <p>{`Plain linear regression (λ = 0) still gives them weights: ${f2(l0.w[2])} and ${f2(l0.w[3])}. Small, but not zero: the model has fitted noise. With hundreds of such columns, those small mistakes add up and the model becomes hard to read.`}</p>
      </>
    ),
    stage: at(0, <BarsMovie start={0} />),
    takeaway: 'Plain regression gives every column some weight, even useless ones.',
  },
  {
    title: 'The L1 penalty',
    body: (
      <>
        <p>Lasso adds a penalty on the <b>absolute</b> size of the weights:</p>
        <Tex block>{String.raw`\text{loss} = \frac{1}{2n}\sum_i \big(y_i - \hat y_i\big)^2 + \lambda \sum_j |w_j|`}</Tex>
        <p>Try the λ buttons:</p>
        <ul>
          <li>{`λ = 0.5: listing number and weekday go to `}<b>exactly 0</b>{`. Size and bedrooms barely change (${f2(l05.w[0])}, ${f2(l05.w[1])}). Validation error even improves, from ₹${f2(l0.val)} L to ₹${f2(l05.val)} L.`}</li>
          <li>{`λ = 8: bedrooms is nearly gone too (${f2(l8.w[1])}) and validation error rises to ₹${f2(l8.val)} L: too much penalty removes useful information.`}</li>
        </ul>
        <p>As always, standardise features first and choose λ on validation data (scikit-learn: <code>LassoCV</code>).</p>
      </>
    ),
    stage: at(1, <BarsMovie start={0.5} />),
    takeaway: 'Lasso = squared error + λ·Σ|w|; a small λ removed the useless columns.',
  },
  {
    title: 'Why lasso gives exact zeros',
    body: (
      <>
        <p>Lasso is usually solved one weight at a time (coordinate descent). For each weight, the data says how strongly it wants to move, its <b>pull</b>. The lasso rule then:</p>
        <ol className="lsn-steps">
          <li>shrinks the pull towards zero by λ,</li>
          <li>and if the pull is weaker than λ, sets the weight to <b>exactly 0</b>.</li>
        </ol>
        <Tex block>{String.raw`w_j \leftarrow \operatorname{sign}(\rho_j)\,\max\big(0,\;|\rho_j| - \lambda\big)`}</Tex>
        <p>On the stage, the purple line is that rule; the red band is the <b>dead zone</b>, which widens as λ grows. Any weight whose pull falls inside it is switched off. Ridge has no dead zone: it divides the pull by (1 + λ), so weights get small but never exactly zero.</p>
      </>
    ),
    stage: at(2, <SoftMovie />),
    takeaway: 'Soft-thresholding: shrink by λ, and anything weaker than λ becomes 0.',
  },
  {
    title: 'The lasso path: features leave one by one',
    body: (
      <>
        <p>{`Track every weight as λ grows from 0 to 12. The useless columns leave almost at once. Bedrooms, a real but weaker signal once size is known, holds on until λ ≈ ${f2(bedsGone)} and then hits zero. Size, the strongest feature, is the last one standing.`}</p>
        <p>This ordering is a quick way to see which features matter most. Because size and bedrooms are correlated, lasso tends to keep one and drop the other; ridge would keep both and share the credit.</p>
      </>
    ),
    stage: at(3, <LassoPathMovie />),
    takeaway: 'As λ grows, the weakest features drop out first.',
  },
  {
    title: 'Lasso or ridge?',
    body: (
      <>
        <ul>
          <li><b>Ridge (L2)</b>: shrinks every weight, keeps all features, stable with correlated features.</li>
          <li><b>Lasso (L1)</b>: sets some weights to exactly zero: automatic feature selection and a simpler model. With correlated features it picks one somewhat arbitrarily.</li>
          <li><b>Elastic net</b>: mixes both penalties to get selection and stability together (next chapter).</li>
        </ul>
        <dl className="lsn-qa"><dt>Why does L1 give exact zeros but L2 does not?</dt><dd>The L1 update subtracts a fixed λ and stops at zero (a dead zone); the L2 update only divides, so it shrinks but never reaches zero.</dd></dl>
        <dl className="lsn-qa"><dt>When is lasso a bad choice?</dt><dd>With groups of highly correlated useful features: it keeps one at random and drops the rest. Use elastic net.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick λ?</dt><dd>Cross-validation over a grid of λ values, on standardised features.</dd></dl>
      </>
    ),
    stage: at(4, <BarsMovie start={2} />),
    takeaway: 'Ridge keeps and shrinks; lasso selects; elastic net does both.',
  },
];

export default function LcLassoRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
