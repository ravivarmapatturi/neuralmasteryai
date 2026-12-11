import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_BAYES, MSR_BOOT, MSR_CLT, MSR_COIN, MSR_INFO } from '../three/learn/MsrProbMath';
import { MsrBootMovie, MsrCltMovie } from '../three/learn/MsrProbScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pc = (v: number) => `${(v * 100).toFixed(1)}%`;
const B = MSR_BOOT;

const STEPS: LessonStep[] = [
  {
    title: 'Random variables, expectation and variance',
    body: (
      <>
        <p className="lsn-definition"><b>Probability</b> quantifies uncertainty with distributions, expectation, conditional probability and Bayes' rule. <b>Statistics</b> draws conclusions from data with estimates, confidence intervals and hypothesis tests. Together they underpin model training, evaluation and A/B testing.</p>
        <p>A random variable is a number produced by a random process, described by its distribution. Two summaries matter most: the expectation <Tex>{String.raw`\mathbb{E}[X]`}</Tex> (the long-run average) and the variance <Tex>{String.raw`\mathrm{Var}(X) = \mathbb{E}[(X - \mu)^2]`}</Tex> (the spread). Covariance measures whether two variables move together.</p>
        <p>The stage draws from an Exponential(1) distribution, mean 1 and standard deviation 1, heavily skewed. Pick n = 1 to see that raw shape.</p>
      </>
    ),
    stage: <MsrCltMovie />,
    takeaway: 'Distribution → mean (location) and variance (spread).',
  },
  {
    title: "Bayes' theorem",
    body: (
      <>
        <Tex block>{String.raw`P(H \mid D) = \frac{P(D \mid H)\,P(H)}{P(D)}`}</Tex>
        <p>{`A screening test with ${pc(MSR_BAYES.se)} sensitivity and ${pc(MSR_BAYES.sp)} specificity, for a condition with ${pc(MSR_BAYES.p)} prevalence. A positive result happens ${pc(MSR_BAYES.pos)} of the time, and only ${pc(MSR_BAYES.post)} of positives actually have the condition.`} The prior dominates: false positives from the 99% healthy outnumber true positives from the 1% sick.</p>
        <p>This is why a classifier's precision collapses on rare classes even when its recall and specificity look excellent.</p>
      </>
    ),
    stage: <MsrCltMovie />,
    takeaway: 'Posterior ∝ likelihood × prior; rare events make positives unreliable.',
  },
  {
    title: 'MLE vs MAP',
    body: (
      <>
        <p>Maximum likelihood picks the parameter that makes the data most probable. MAP also multiplies in a prior:</p>
        <Tex block>{String.raw`\hat\theta_{\text{MAP}} = \arg\max_\theta\; \log p(D\mid\theta) + \log p(\theta)`}</Tex>
        <p>{`Three coin flips, three heads: the MLE says P(heads) = ${MSR_COIN.mle.toFixed(2)}, a certain coin. With a Beta(2, 2) prior, MAP gives ${MSR_COIN.map.toFixed(2)}.`} A Gaussian prior on weights turns MAP into L2 regularisation; a Laplace prior gives L1. Minimising cross-entropy is MLE for a classifier.</p>
      </>
    ),
    stage: <MsrCltMovie />,
    takeaway: 'MAP = MLE + log prior; priors are regularisers.',
  },
  {
    title: 'The central limit theorem',
    body: (
      <>
        <p>Average n independent draws with mean μ and standard deviation σ: the average is approximately</p>
        <Tex block>{String.raw`\bar X_n \approx \mathcal{N}\!\left(\mu,\; \sigma^2/n\right)`}</Tex>
        <p>{`On the stage, 4000 repeats each: the spread of the mean is ${MSR_CLT[0].sd.toFixed(3)} for n = 1, ${MSR_CLT[1].sd.toFixed(3)} for n = 4 (theory 0.5) and ${MSR_CLT[2].sd.toFixed(3)} for n = 30 (theory 0.183). By n = 30 the skewed exponential has become a near-normal bump.`}</p>
        <p>This is what justifies confidence intervals and A/B test z-tests: the metric's average is normal even when individual users are not.</p>
      </>
    ),
    stage: <MsrCltMovie />,
    takeaway: 'Means of n draws ≈ normal with spread σ/√n.',
  },
  {
    title: 'Hypothesis tests and the bootstrap',
    body: (
      <>
        <p>A p-value is the probability, assuming no effect, of data at least this extreme. It is not the probability the null is true. Run many tests and some will be "significant" by chance; correct for multiple comparisons.</p>
        <p>When no formula fits, resample. The percentile bootstrap draws n points with replacement from the sample, recomputes the statistic, repeats, and reads the CI from the 2.5% and 97.5% quantiles.</p>
        <p>{`20 skewed response times, mean ${B.mean.toFixed(1)} ms. 2000 resamples give a 95% CI of ${B.lo.toFixed(1)} to ${B.hi.toFixed(1)} ms; the normal formula gives ${B.normLo.toFixed(1)} to ${B.normHi.toFixed(1)}. The bootstrap interval is shifted right, following the long tail.`}</p>
        <p>Permutation tests do the same for comparisons: shuffle the group labels to simulate "no difference". Neither fixes sampling bias: if the data were collected badly, resampling just reproduces the bias.</p>
      </>
    ),
    stage: <MsrBootMovie />,
    takeaway: 'p-value ≠ P(null); the bootstrap estimates uncertainty by resampling.',
  },
  {
    title: 'Entropy, cross-entropy and KL',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Entropy H(p)</b>Average surprise, −Σ p log p. {`For p = (0.7, 0.2, 0.1): ${MSR_INFO.Hp.toFixed(3)} bits.`}</li>
          <li style={def('#ea580c')}><b>Cross-entropy H(p, q)</b>Average surprise when you code p's outcomes with q. {`With q = (0.4, 0.4, 0.2): ${MSR_INFO.CEpq.toFixed(3)} bits.`}</li>
          <li style={def('#16a34a')}><b>KL(p‖q)</b>The gap, H(p, q) − H(p). {`Here ${MSR_INFO.KL.toFixed(3)} bits. Never negative, not symmetric.`}</li>
        </ul>
        <p>Training a classifier with cross-entropy minimises KL from the label distribution to the model, since H(p) is fixed.</p>
      </>
    ),
    stage: <MsrBootMovie />,
    takeaway: 'Cross-entropy = entropy + KL; minimising it = MLE.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does a p-value of 0.03 mean?</dt><dd>If there were no effect, data this extreme would appear 3% of the time. It is not a 3% chance the null is true.</dd></dl>
        <dl className="lsn-qa"><dt>Why does the CLT matter for A/B tests?</dt><dd>The difference in mean metrics is approximately normal, so z-tests and confidence intervals apply even to skewed per-user data.</dd></dl>
        <dl className="lsn-qa"><dt>How is L2 regularisation a prior?</dt><dd>It is MAP with a zero-mean Gaussian prior on the weights.</dd></dl>
        <dl className="lsn-qa"><dt>When would you bootstrap?</dt><dd>For CIs of statistics with no easy formula (medians, ratios, AUC) or small skewed samples.</dd></dl>
        <dl className="lsn-qa"><dt>Is KL divergence a distance?</dt><dd>No: it is asymmetric and violates the triangle inequality.</dd></dl>
      </>
    ),
    stage: <MsrBootMovie />,
    takeaway: 'Bayes, MLE/MAP, CLT, bootstrap, KL.',
  },
];

export default function LcProbabilityStatistics({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
