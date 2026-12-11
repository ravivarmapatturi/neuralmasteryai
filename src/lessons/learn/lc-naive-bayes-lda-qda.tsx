import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { GenMovie, ParamMovie } from '../three/learn/NaiveBayesScenes';
import { genParams, GENS } from '../three/learn/ml1Math';
import { pc } from '../three/learn/ml1Plot';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [NB, LDA, QDA] = GENS;

const STEPS: LessonStep[] = [
  {
    title: "Classifying with Bayes' rule",
    body: (
      <>
        <p className="lsn-definition"><b>Naive Bayes</b> classifies with Bayes' rule, assuming features are independent given the class. <b>LDA</b> and <b>QDA</b> model each class as a Gaussian distribution, with a shared covariance (linear boundaries) or a per-class covariance (quadratic boundaries).</p>
        <p>Generative classifiers model how each class produces its data, <Tex>{String.raw`p(\mathbf{x}\mid y=k)`}</Tex>, plus how common each class is, π_k. Bayes' rule turns that into a classifier:</p>
        <Tex block>{String.raw`P(y=k\mid\mathbf{x}) = \frac{\pi_k\,p(\mathbf{x}\mid k)}{\sum_j \pi_j\,p(\mathbf{x}\mid j)}`}</Tex>
        <p>Predicting the most probable class is the <b>Bayes classifier</b>, which minimises the error rate if the densities are right. The three models differ only in what they assume about <Tex>{String.raw`p(\mathbf{x}\mid k)`}</Tex>.</p>
        <p>The toy: two Gaussian classes with different, tilted covariances, 40 training points each.</p>
      </>
    ),
    stage: <GenMovie start={2} />,
    takeaway: 'Model p(x|k) and π_k, then classify with Bayes’ rule.',
  },
  {
    title: 'Naive Bayes',
    body: (
      <>
        <p>Assume the features are independent within each class, so the density factorises:</p>
        <Tex block>{String.raw`p(\mathbf{x}\mid k) = \prod_{j=1}^{d} p(x_j\mid k)`}</Tex>
        <p>Each factor is one-dimensional and easy to estimate: Gaussian for numbers, multinomial or Bernoulli counts for words. Work in log space so products become sums and nothing underflows; add Laplace smoothing so an unseen word does not zero out a class.</p>
        <p>{`The assumption is usually false (here the features are correlated) yet the ranking survives: test accuracy ${pc(NB.test)}. Its probabilities, though, tend to be overconfident.`}</p>
      </>
    ),
    stage: <GenMovie start={0} />,
    takeaway: 'Independence within class → product of 1-D densities; fast, robust, overconfident.',
  },
  {
    title: 'LDA: a shared covariance gives a straight line',
    body: (
      <>
        <p>Linear Discriminant Analysis models each class as a Gaussian with its own mean but <b>one shared covariance</b> Σ. The quadratic terms cancel in the log-ratio, leaving a linear function:</p>
        <Tex block>{String.raw`\log\frac{P(1\mid\mathbf{x})}{P(0\mid\mathbf{x})} = \mathbf{x}^\top\Sigma^{-1}(\boldsymbol\mu_1-\boldsymbol\mu_0) + \text{const}`}</Tex>
        <p>{`So the boundary is a straight line. On the toy, where the true covariances differ, LDA tests at ${pc(LDA.test)}. LDA also doubles as supervised dimensionality reduction: project onto the K − 1 discriminant directions.`}</p>
      </>
    ),
    stage: <GenMovie start={1} />,
    takeaway: 'Shared Σ → quadratic terms cancel → linear boundary.',
  },
  {
    title: 'QDA: separate covariances give a curve',
    body: (
      <>
        <p>Quadratic Discriminant Analysis gives each class its own covariance Σ_k. Nothing cancels:</p>
        <Tex block>{String.raw`\delta_k(\mathbf{x}) = -\tfrac12\log|\Sigma_k| - \tfrac12(\mathbf{x}-\boldsymbol\mu_k)^\top\Sigma_k^{-1}(\mathbf{x}-\boldsymbol\mu_k) + \log\pi_k`}</Tex>
        <p>{`The boundary is a conic section (ellipse, parabola or hyperbola), so it can bend. Because the toy really has different covariances, QDA wins: ${pc(QDA.test)} test accuracy against ${pc(LDA.test)} for LDA and ${pc(NB.test)} for naive Bayes.`}</p>
      </>
    ),
    stage: <GenMovie start={2} />,
    takeaway: 'Own Σ_k per class → quadratic boundary; best when covariances truly differ.',
  },
  {
    title: 'Choosing among them: counting parameters',
    body: (
      <>
        <p>More flexible models have more parameters to estimate from the same data. For K = 2 classes and d features:</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Naive Bayes</b>2Kd (a mean and a variance per class and feature).</li>
          <li style={def('#2563eb')}><b>LDA</b>Kd + d(d+1)/2.</li>
          <li style={def('#ea580c')}><b>QDA</b>K(d + d(d+1)/2).</li>
        </ul>
        <p>{`At d = 100 that is ${genParams('naive Bayes', 100).toLocaleString('en-US')}, ${genParams('LDA', 100).toLocaleString('en-US')} and ${genParams('QDA', 100).toLocaleString('en-US')}. With few samples per class, QDA's covariances are noise; regularised LDA (shrinkage) or naive Bayes win.`}</p>
      </>
    ),
    stage: <ParamMovie />,
    takeaway: 'NB O(d) ≪ LDA O(d²) < QDA O(Kd²): match flexibility to data size.',
  },
  {
    title: 'Generative or discriminative?',
    body: (
      <>
        <p>LDA and logistic regression produce the same <i>form</i> of boundary, a linear log-odds, but fit it differently: LDA via the class densities, logistic regression directly on P(y|x).</p>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>Generative</b>Needs less data when its assumptions hold (Ng and Jordan, 2002), handles missing features, can generate samples.</li>
          <li style={def('#334155')}><b>Discriminative</b>Asymptotically better when the assumptions are wrong, since it models only what matters for the decision.</li>
        </ul>
      </>
    ),
    stage: <GenMovie start={1} />,
    takeaway: 'Generative wins on small data with true assumptions; discriminative wins asymptotically.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why is naive Bayes "naive"?</dt><dd>It assumes features are conditionally independent given the class.</dd></dl>
        <dl className="lsn-qa"><dt>Why does LDA give a linear boundary?</dt><dd>With a shared covariance, the xᵀΣ⁻¹x terms cancel between classes, leaving a linear log-odds.</dd></dl>
        <dl className="lsn-qa"><dt>When prefer LDA over QDA?</dt><dd>When data per class is small relative to d²: QDA's separate covariances are too noisy to estimate.</dd></dl>
        <dl className="lsn-qa"><dt>What is Laplace smoothing for?</dt><dd>Avoiding zero probabilities for unseen feature values, which would wipe out a class.</dd></dl>
        <dl className="lsn-qa"><dt>LDA vs logistic regression?</dt><dd>Same linear form; LDA fits Gaussian class densities, logistic regression fits P(y|x) directly and is more robust to non-Gaussian data.</dd></dl>
      </>
    ),
    stage: <ParamMovie />,
    takeaway: 'Bayes rule, NB independence, LDA linear, QDA quadratic, parameter counts.',
  },
];

export default function LcNaiveBayesLdaQda({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
