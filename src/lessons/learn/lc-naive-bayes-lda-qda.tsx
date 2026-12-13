import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { GaussMovie } from '../three/learn/GaussHouse3D';
import { CORR, MEAN, PRIOR, RESULTS } from '../three/learn/gaussHouses';

const pct = (v: number) => `${Math.round(v * 100)}%`, f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const FLOW = ['Model each class', 'Naive Bayes', 'LDA', 'QDA', 'Which one'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Generative classifiers flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const r = (k: string) => RESULTS.find((x) => x.k === k)!;

const STEPS: LessonStep[] = [
  {
    title: 'A different idea: describe each class, then use Bayes',
    body: (
      <>
        <p className="lsn-definition"><b>Naive Bayes, LDA and QDA</b> are <b>generative</b> classifiers: they model how the features of each class are distributed (here as bell-shaped Gaussian clouds), then classify a new example with Bayes' rule by asking which class most likely produced it.</p>
        <p>Logistic regression and SVMs learn the boundary directly. These models instead describe each class. {`On the 140 training listings: houses that sold fast sit around a price gap of ${f1(MEAN.fast[0])} L and ${f1(MEAN.fast[1])} m²; slow ones around +${f1(MEAN.slow[0])} L and ${f1(MEAN.slow[1])} m². Each class gets a cloud (each ellipse marks the typical spread, one standard deviation).`}</p>
        <Tex block>{String.raw`P(\text{fast}\mid\mathbf{x}) = \frac{p(\mathbf{x}\mid\text{fast})\,P(\text{fast})}{p(\mathbf{x}\mid\text{fast})\,P(\text{fast}) + p(\mathbf{x}\mid\text{slow})\,P(\text{slow})}`}</Tex>
        <p>{`The prior P(fast) is ${f2(PRIOR.fast)} here. The background colour is the resulting P(sold fast).`}</p>
      </>
    ),
    stage: at(0, <GaussMovie start="lda" />),
    takeaway: 'Generative: model each class, then Bayes\' rule gives P(class | x).',
  },
  {
    title: 'Naive Bayes: features treated as independent',
    body: (
      <>
        <p>Naive Bayes assumes that, within a class, the features have nothing to do with each other. Then each class's cloud only needs a spread per feature, and its ellipses stay upright, aligned with the axes.</p>
        <p>{`That is "naive": here size and gap are slightly related within each class (correlation ${f2(CORR.fast)} for fast, ${f2(CORR.slow)} for slow), and naive Bayes ignores that. It still reaches ${pct(r('nb').val)} on validation.`}</p>
        <p>Its strength is scale: with thousands of features (every word in an email), it needs only one mean and spread per feature and class. That is why the classic spam filter from the probability chapter is a naive Bayes model.</p>
      </>
    ),
    stage: at(1, <GaussMovie start="nb" />),
    takeaway: 'Naive Bayes: independent features per class; tiny, fast, great with many features.',
  },
  {
    title: 'LDA: one shared shape, a straight boundary',
    body: (
      <>
        <p><b>Linear discriminant analysis</b> lets the features be correlated, but assumes both classes have the <b>same</b> cloud shape (one shared covariance), only centred in different places. Both sets of ellipses are tilted the same way.</p>
        <p>{`With equal shapes, the place where the two classes are equally likely is a straight line, just like logistic regression's. Validation ${pct(r('lda').val)}, test ${pct(r('lda').test)}.`}</p>
        <p>LDA is also used for dimensionality reduction: it finds the directions that best separate the class centres.</p>
      </>
    ),
    stage: at(2, <GaussMovie start="lda" />),
    takeaway: 'LDA: shared covariance → linear boundary.',
  },
  {
    title: 'QDA: each class its own shape, a curved boundary',
    body: (
      <>
        <p><b>Quadratic discriminant analysis</b> gives each class its own cloud shape. When the shapes differ, the line of equal probability bends into a curve (a quadratic).</p>
        <p>{`It is more flexible but has more numbers to estimate (a full covariance per class), so it needs more data. Here: validation ${pct(r('qda').val)}, test ${pct(r('qda').test)}.`}</p>
      </>
    ),
    stage: at(3, <GaussMovie start="qda" />),
    takeaway: 'QDA: per-class covariance → curved boundary, more parameters.',
  },
  {
    title: 'Which one?',
    body: (
      <>
        <p>{`On these listings all three tie on validation (${pct(r('nb').val)}): whether a house sells fast depends mostly on the price gap, so a nearly straight boundary is all the data supports. Simpler is safer then.`}</p>
        <ul>
          <li><b>Naive Bayes</b>: very many features, little data, text. Fast and a strong baseline; its probabilities are often over-confident.</li>
          <li><b>LDA</b>: classes with similar spreads; few parameters; linear boundary.</li>
          <li><b>QDA</b>: classes with clearly different spreads and enough data.</li>
        </ul>
        <dl className="lsn-qa"><dt>Generative vs discriminative?</dt><dd>Generative models p(x | class) and uses Bayes' rule; discriminative (logistic regression, SVM) learns the boundary or P(class | x) directly.</dd></dl>
        <dl className="lsn-qa"><dt>Why is LDA's boundary linear?</dt><dd>With a shared covariance, the quadratic terms cancel in the log-ratio of the two class densities.</dd></dl>
        <dl className="lsn-qa"><dt>What is naive about naive Bayes?</dt><dd>It assumes features are independent within each class.</dd></dl>
      </>
    ),
    stage: at(4, <GaussMovie start="qda" />),
    takeaway: 'NB for many features, LDA for shared spreads, QDA for different spreads.',
  },
];

export default function LcNaiveBayesLdaQda({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
