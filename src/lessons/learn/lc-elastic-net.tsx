import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MixMovie } from '../three/learn/ElasticHouse3D';
import { CORR_SIZE, FITS, LAM } from '../three/learn/elasticHouses';

const f2 = (v: number) => v.toFixed(2);
const FLOW = ['Two problems at once', 'Lasso alone', 'Ridge alone', 'The mix', 'Choosing α and λ'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Elastic net flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [lasso, en9, en5, ridge] = FITS;

const STEPS: LessonStep[] = [
  {
    title: 'What elastic net is, and why we need it',
    body: (
      <>
        <p className="lsn-definition"><b>Elastic net</b> is linear regression with a mix of the lasso (L1) and ridge (L2) penalties. It selects features like lasso while sharing weight among correlated features like ridge.</p>
        <p>Our houses now have five columns, with two different problems:</p>
        <ul>
          <li>{`The same size twice: in m² and in ft² (rounded, slightly noisy). Correlation ${f2(CORR_SIZE)}: almost a copy.`}</li>
          <li>Two useless columns: listing number and weekday listed.</li>
        </ul>
        <p>We want a model that drops the useless columns (lasso's strength) and treats the two size columns fairly (ridge's strength). Neither does both.</p>
      </>
    ),
    stage: at(0, <MixMovie start={1} />),
    takeaway: 'Correlated groups and useless columns at the same time.',
  },
  {
    title: 'Lasso alone: picks one copy',
    body: (
      <>
        <p>{`Pure lasso (α = 1, λ = ${LAM}) puts almost all the size credit on one column, ${f2(lasso.w[0])} for m² against ${f2(lasso.w[1])} for ft². Which copy wins is arbitrary: a slightly different sample could flip it. It also keeps a small weight on weekday (${f2(lasso.w[4])}).`}</p>
        <p>{`Validation error: ₹${f2(lasso.val)} L. Fine, but the weights tell a misleading story: "ft² hardly matters", when it is the same information as m².`}</p>
      </>
    ),
    stage: at(1, <MixMovie start={1} />),
    takeaway: 'Lasso with correlated features: one copy takes all the credit, arbitrarily.',
  },
  {
    title: 'Ridge alone: fair, but keeps the noise',
    body: (
      <>
        <p>{`Pure ridge (α = 0) shares the size credit almost equally, ${f2(ridge.w[0])} and ${f2(ridge.w[1])}. But it never sets anything to zero: listing number and weekday keep weights ${f2(ridge.w[3])} and ${f2(ridge.w[4])}. Validation error: ₹${f2(ridge.val)} L.`}</p>
        <p>Click α = 0 on the stage, then α = 1, and watch the credit move between the two size bars.</p>
      </>
    ),
    stage: at(2, <MixMovie start={0} />),
    takeaway: 'Ridge shares the credit but keeps every column.',
  },
  {
    title: 'The mix: both penalties at once',
    body: (
      <>
        <p>Elastic net adds both penalties, with a mixing weight α:</p>
        <Tex block>{String.raw`\text{loss} = \frac{1}{2n}\sum_i (y_i - \hat y_i)^2 + \lambda\Big[\alpha \sum_j |w_j| + \tfrac{1-\alpha}{2}\sum_j w_j^2\Big]`}</Tex>
        <p>{`α = 1 is lasso, α = 0 is ridge. At α = 0.9: the size credit is shared (${f2(en9.w[0])} and ${f2(en9.w[1])}), both useless columns are exactly 0, and validation error is the best of the four, ₹${f2(en9.val)} L. At α = 0.5 the sharing is even more equal, but the stronger ridge part shrinks everything more and validation rises to ₹${f2(en5.val)} L.`}</p>
        <p>The L1 part creates the dead zone that zeroes useless columns; the L2 part makes correlated columns share instead of compete.</p>
      </>
    ),
    stage: at(3, <MixMovie start={0.9} />),
    takeaway: 'α mixes L1 (selection) and L2 (sharing); here α = 0.9 gets both.',
  },
  {
    title: 'Choosing α and λ',
    body: (
      <>
        <p>Elastic net has two knobs. Search both with cross-validation: a few α values (for example 0.1, 0.5, 0.9, 1) and, for each, a range of λ. In scikit-learn, <code>ElasticNetCV(l1_ratio=[...])</code> does exactly that (it calls α "l1_ratio" and λ "alpha").</p>
        <p>Use it when you have many features, groups of correlated ones, and want a sparse, stable model. Typical cases: genomics (thousands of correlated genes), text features, sensor data.</p>
        <dl className="lsn-qa"><dt>Why not just lasso?</dt><dd>With correlated features lasso keeps one arbitrarily and can be unstable; the L2 part makes the group share the weight.</dd></dl>
        <dl className="lsn-qa"><dt>Why not just ridge?</dt><dd>Ridge never removes a feature; the L1 part gives exact zeros.</dd></dl>
        <dl className="lsn-qa"><dt>What do α = 0 and α = 1 mean?</dt><dd>Pure ridge and pure lasso; everything in between is elastic net.</dd></dl>
      </>
    ),
    stage: at(4, <MixMovie start={0.5} />),
    takeaway: 'Two knobs (α, λ), both chosen by cross-validation.',
  },
];

export default function LcElasticNet({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
