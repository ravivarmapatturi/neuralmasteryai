import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ElasticMovie } from '../three/learn/ElasticNetScenes';
import { EN_CORR, EN_FITS, EN_LAM } from '../three/learn/ml1Math';
import { f2 } from '../three/learn/ml1Plot';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [LAS, ENT, RID] = EN_FITS.map((f) => f.hist.at(-1)!);

const STEPS: LessonStep[] = [
  {
    title: 'The objective: L1 plus L2',
    body: (
      <>
        <p className="lsn-definition"><b>Elastic net</b> is linear regression with both L1 and L2 penalties, combining lasso's feature selection with ridge's stability when features are correlated; a mixing parameter sets the balance between the two.</p>
        <p>Elastic net (Zou and Hastie, 2005) adds both penalties to least squares. In scikit-learn's form:</p>
        <Tex block>{String.raw`\min_{\mathbf{w}}\; \frac{1}{2n}\lVert\mathbf{y}-X\mathbf{w}\rVert^2 + \lambda\alpha\lVert\mathbf{w}\rVert_1 + \frac{\lambda(1-\alpha)}{2}\lVert\mathbf{w}\rVert_2^2`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#334155')}><b>λ</b>Overall strength (sklearn calls it <code>alpha</code>).</li>
          <li style={def('#ea580c')}><b>α</b>The mix (sklearn: <code>l1_ratio</code>): α = 1 is lasso, α = 0 is ridge.</li>
        </ul>
        <p>It keeps lasso's exact zeros and borrows ridge's stability.</p>
      </>
    ),
    stage: <ElasticMovie start={1} />,
    takeaway: 'Elastic net = least squares + λα·L1 + λ(1−α)/2·L2.',
  },
  {
    title: 'What lasso does with correlated features',
    body: (
      <>
        <p>{`The toy has x2 = x1 + a little noise (correlation ${f2(EN_CORR)}) and the truth gives both a weight of 2, plus two pure-noise features x3 and x4.`}</p>
        <p>{`Lasso at λ = ${EN_LAM} ends at w1 = ${f2(LAS[0])}, w2 = ${f2(LAS[1])}: it leans on one twin. For lasso, moving weight between two near-identical features barely changes the fit or the L1 norm, so the split is close to arbitrary and can flip with a small change in the data. With more correlation, or a larger λ, lasso often drops one twin completely.`}</p>
      </>
    ),
    stage: <ElasticMovie start={0} />,
    takeaway: 'Lasso splits correlated twins arbitrarily and unstably.',
  },
  {
    title: 'Why the L2 term groups correlated features',
    body: (
      <>
        <p>For a fixed sum w1 + w2 = s, the L1 norm |w1| + |w2| is the same for every split with the same signs, but the L2 norm w1² + w2² is smallest at the even split w1 = w2 = s/2. So any L2 component breaks the tie in favour of sharing.</p>
        <p>{`Elastic net (α = 0.5) gives w1 = ${f2(ENT[0])}, w2 = ${f2(ENT[1])}; ridge gives ${f2(RID[0])}, ${f2(RID[1])}. The sum w1 + w2 is ${f2(LAS[0] + LAS[1])}, ${f2(ENT[0] + ENT[1])} and ${f2(RID[0] + RID[1])}: the fit is equally good; only the split differs.`}</p>
        <p>Zou and Hastie prove the <b>grouping effect</b>: the difference between two weights is bounded by a constant times √(2(1 − ρ)), so as correlation ρ → 1 their weights become equal.</p>
      </>
    ),
    stage: <ElasticMovie start={1} />,
    takeaway: 'L2 is minimised by an even split, so correlated features share weight.',
  },
  {
    title: 'Solving it: coordinate descent',
    body: (
      <>
        <p>Same loop as lasso, with one extra term in the denominator. For each feature j, with partial residual r⁽ʲ⁾ (the residual ignoring feature j):</p>
        <Tex block>{String.raw`w_j \leftarrow \frac{S\!\left(\tfrac{1}{n}\mathbf{x}_j^\top \mathbf{r}^{(j)},\; \lambda\alpha\right)}{\tfrac{1}{n}\lVert\mathbf{x}_j\rVert^2 + \lambda(1-\alpha)}`}</Tex>
        <ol className="lsn-steps">
          <li>Soft-threshold the correlation with the residual by λα: this creates the zeros.</li>
          <li>Divide by the feature's scale plus λ(1 − α): this is the ridge shrink.</li>
          <li>Sweep all features; repeat until the weights stop moving.</li>
        </ol>
        <p>The stage animates the real sweeps; the small plot shows (w1, w2) travelling to its final point.</p>
      </>
    ),
    stage: <ElasticMovie start={1} />,
    takeaway: 'w_j = soft(ρ_j, λα) / (a_j + λ(1−α)), swept until convergence.',
  },
  {
    title: 'Choosing λ and α, and when to use it',
    body: (
      <>
        <p>Cross-validate both: a small grid for α (for example 0.1, 0.5, 0.7, 0.9, 0.95, 0.99, 1) and, for each, the λ path (<code>ElasticNetCV(l1_ratio=[...])</code>). Standardise features first.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Ridge</b>Many small effects; no selection needed.</li>
          <li style={def('#ea580c')}><b>Lasso</b>Few real features, little correlation.</li>
          <li style={def('#16a34a')}><b>Elastic net</b>Correlated groups (genes, sensor arrays, one-hot sets), or more features than samples: lasso can keep at most n, elastic net can keep more.</li>
        </ul>
      </>
    ),
    stage: <ElasticMovie start={2} />,
    takeaway: 'CV over α and λ; elastic net wins with correlated groups and p > n.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why prefer elastic net over lasso?</dt><dd>With correlated features lasso picks one arbitrarily and unstably; the L2 part makes correlated features share weight (grouping effect).</dd></dl>
        <dl className="lsn-qa"><dt>What are α = 0 and α = 1?</dt><dd>Ridge and lasso respectively (in sklearn's l1_ratio convention).</dd></dl>
        <dl className="lsn-qa"><dt>Does elastic net still produce zeros?</dt><dd>Yes, whenever α &gt; 0: the soft threshold λα in the update pins weak features at 0.</dd></dl>
        <dl className="lsn-qa"><dt>How many features can lasso select when p &gt; n?</dt><dd>At most n; elastic net has no such cap.</dd></dl>
        <dl className="lsn-qa"><dt>Write the coordinate update.</dt><dd>w_j = S(xⱼᵀr⁽ʲ⁾/n, λα) / (‖xⱼ‖²/n + λ(1 − α)).</dd></dl>
      </>
    ),
    stage: <ElasticMovie start={0} />,
    takeaway: 'Objective, grouping effect, coordinate update, CV for α and λ.',
  },
];

export default function LcElasticNet({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
