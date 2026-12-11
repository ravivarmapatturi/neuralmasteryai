import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AdaMovie, GradBoostMovie } from '../three/learn/BoostingScenes';
import { ADA, GBS } from '../three/learn/ml1Math';
import { f2, f3, pc } from '../three/learn/ml1Plot';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [G1, G03, G01] = GBS;

const STEPS: LessonStep[] = [
  {
    title: 'Additive models, one piece at a time',
    body: (
      <>
        <p className="lsn-definition"><b>Boosting</b> builds an ensemble of weak models sequentially, each one focusing on the errors of the ones before: <b>AdaBoost</b> re-weights misclassified examples, and <b>gradient boosting</b> fits each new tree to the residual errors (the negative gradient of the loss).</p>
        <p>Boosting builds a strong model as a sum of weak ones, added one at a time and never revised:</p>
        <Tex block>{String.raw`F_M(\mathbf{x}) = F_0 + \sum_{m=1}^{M} \nu\, h_m(\mathbf{x})`}</Tex>
        <p>Each new learner <Tex>{'h_m'}</Tex> (usually a small tree) is fitted to fix what the current sum gets wrong. Where bagging averages independent deep trees to cut variance, boosting stacks shallow, biased trees to cut <b>bias</b>.</p>
      </>
    ),
    stage: <GradBoostMovie start={0} />,
    takeaway: 'Boosting = a sum of weak learners, each fixing the errors of the sum so far.',
  },
  {
    title: 'AdaBoost',
    body: (
      <>
        <p>AdaBoost (Freund and Schapire, 1997), labels y ∈ {'{−1, +1}'}. Start with equal weights on every point, then each round:</p>
        <ol className="lsn-steps">
          <li>Fit a stump minimising the <b>weighted</b> error ε.</li>
          <li>Give it a vote <Tex>{String.raw`\alpha = \tfrac12\log\frac{1-\varepsilon}{\varepsilon}`}</Tex>.</li>
          <li>Reweight: <Tex>{String.raw`w_i \leftarrow w_i\,e^{-\alpha y_i h(\mathbf{x}_i)}`}</Tex>, normalise. Mistakes grow, correct points shrink.</li>
        </ol>
        <p>{`On the toy, the first stump has weighted error ${f2(ADA.hist[0].err)}, so α = ${f2(ADA.hist[0].a)}. After 20 rounds the ensemble's training accuracy is ${pc(1 - ADA.hist.at(-1)!.trainErr)} and its test accuracy ${pc(ADA.test)}.`}</p>
        <p>AdaBoost turns out to be gradient boosting on the exponential loss <Tex>{String.raw`e^{-yF(\mathbf{x})}`}</Tex>, which is why it is so sensitive to label noise: a badly misclassified point's weight grows exponentially.</p>
      </>
    ),
    stage: <AdaMovie />,
    takeaway: 'Reweight mistakes, α = ½ log((1−ε)/ε); exponential loss, noise-sensitive.',
  },
  {
    title: 'Gradient boosting in function space',
    body: (
      <>
        <p>Friedman (2001) generalised it to any differentiable loss. Treat the predictions themselves as the parameters and take gradient steps on them:</p>
        <Tex block>{String.raw`r_{im} = -\left[\frac{\partial L(y_i, F(\mathbf{x}_i))}{\partial F(\mathbf{x}_i)}\right]_{F = F_{m-1}}, \qquad F_m = F_{m-1} + \nu\,h_m`}</Tex>
        <p>A tree <Tex>{'h_m'}</Tex> is fitted to the <b>pseudo-residuals</b> r so the step can be applied to new inputs. For squared loss r is just y − F: fit the residuals.</p>
        <p>{`The stage runs it with stumps on 40 points. With ν = 0.3, training MSE goes ${f3(G03.hist[1].train)} after 1 round, ${f3(G03.hist[10].train)} after 10, ${f3(G03.hist[100].train)} after 100.`}</p>
      </>
    ),
    stage: <GradBoostMovie start={1} />,
    takeaway: 'Fit each tree to the negative gradient (residuals for MSE), add a small step.',
  },
  {
    title: 'What the leaves should predict',
    body: (
      <>
        <p>The tree's structure comes from fitting the pseudo-residuals, but each leaf's value is then set to minimise the actual loss over the points in it:</p>
        <Tex block>{String.raw`\gamma_{jm} = \arg\min_\gamma \sum_{\mathbf{x}_i \in R_{jm}} L\big(y_i, F_{m-1}(\mathbf{x}_i) + \gamma\big)`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Squared loss</b>Mean of the residuals in the leaf.</li>
          <li style={def('#ea580c')}><b>Absolute loss</b>Median of the residuals.</li>
          <li style={def('#16a34a')}><b>Log-loss</b>One Newton step: Σ residuals / Σ p(1 − p). XGBoost makes this second-order view the whole algorithm.</li>
        </ul>
      </>
    ),
    stage: <GradBoostMovie start={1} />,
    takeaway: 'Tree shape from gradients; leaf values from the true loss (mean, median, Newton step).',
  },
  {
    title: 'Shrinkage, subsampling and stopping',
    body: (
      <>
        <p>{`Boosting keeps lowering training error, so it can overfit. The learning rate ν (shrinkage) is the first defence: smaller steps, more rounds, better generalisation. After 100 rounds the test MSE is ${f3(G1.hist[100].test)} with ν = 1, ${f3(G03.hist[100].test)} with ν = 0.3 and ${f3(G01.hist[100].test)} with ν = 0.1; ν = 1 drives training MSE to ${f3(G1.hist[100].train)} and fits noise. On this small toy the gap is modest.`}</p>
        <ol className="lsn-steps">
          <li><b>Shrinkage</b>: ν = 0.01–0.1 with more trees.</li>
          <li><b>Stochastic boosting</b>: each tree on a random 50–80% of rows.</li>
          <li><b>Shallow trees</b>: depth 3–8; depth sets the order of interactions.</li>
          <li><b>Early stopping</b>: stop when validation loss stops improving.</li>
        </ol>
      </>
    ),
    stage: <GradBoostMovie start={2} />,
    takeaway: 'Small ν + many trees + subsampling + early stopping.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does each tree fit in gradient boosting?</dt><dd>The negative gradient of the loss with respect to the current predictions; for squared error, the residuals.</dd></dl>
        <dl className="lsn-qa"><dt>Bagging vs boosting?</dt><dd>Bagging: parallel, deep trees, averaged, reduces variance. Boosting: sequential, shallow trees, summed, reduces bias.</dd></dl>
        <dl className="lsn-qa"><dt>Why is AdaBoost sensitive to label noise?</dt><dd>It minimises exponential loss, so a mislabelled point's weight grows exponentially and later learners chase it.</dd></dl>
        <dl className="lsn-qa"><dt>What does the learning rate trade off?</dt><dd>Smaller ν generalises better but needs proportionally more trees.</dd></dl>
        <dl className="lsn-qa"><dt>Can boosting overfit as trees are added?</dt><dd>Yes, unlike a random forest; use early stopping on validation loss.</dd></dl>
      </>
    ),
    stage: <AdaMovie />,
    takeaway: 'Additive model, AdaBoost weights, pseudo-residuals, leaf values, shrinkage.',
  },
];

export default function LcBoosting({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
