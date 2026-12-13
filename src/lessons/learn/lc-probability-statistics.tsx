import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_BOOT, MSR_CLT } from '../three/learn/MsrProbMath';
import { MsrBootMovie, MsrCltMovie } from '../three/learn/MsrProbScenes';
import {
  BayesMovie, DistMovie, FreeMovie, InboxMovie, LikMovie, SurpriseMovie,
  LINK_COUNTS, MEAN_LINKS, N, N_FREE, N_FREE_SPAM, N_SPAM, P_FREE, P_FREE_GIVEN_SPAM, P_SPAM, P_SPAM_GIVEN_FREE, VAR_LINKS,
} from '../three/learn/ProbBasics3D';

const f2 = (v: number) => v.toFixed(2);
const B = MSR_BOOT;
const FLOW = ['Probability', 'Distribution', 'Conditional', 'Bayes', 'Estimate', 'Averages (CLT)', 'Uncertainty', 'Cross-entropy'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Probability flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What a probability is',
    body: (
      <>
        <p className="lsn-definition"><b>Probability</b> is the mathematics of uncertainty: a number from 0 (impossible) to 1 (certain) for how likely something is. <b>Statistics</b> goes the other way: from observed data back to conclusions about the process that produced it. Machine learning uses both, because a model is a guess about data it has not seen yet.</p>
        <p>Our running example is an inbox of <b>100 emails</b>. Each tile is one email; the red ones are spam. Count them: {N_SPAM}.</p>
        <p>The probability that an email picked at random is spam is simply the count divided by the total:</p>
        <Tex block>{String.raw`P(\text{spam}) = \frac{${N_SPAM}}{${N}} = ${f2(P_SPAM)}`}</Tex>
        <p>"P( … )" just means "the probability of …". Everything else in this chapter is built from counting like this.</p>
      </>
    ),
    stage: at(0, <InboxMovie />),
    takeaway: 'Probability = how many out of how many, between 0 and 1.',
  },
  {
    title: 'A distribution: how often each value appears',
    body: (
      <>
        <p>Now count something that can take several values: the number of links in each email. Some have 0, some 1, up to 4. The bars show how many emails have each count: {LINK_COUNTS.join(', ')}. That picture is a <b>distribution</b>.</p>
        <p>Two numbers summarise it:</p>
        <ul>
          <li>{`The `}<b>mean</b>{` (or `}<b>expected value</b>{`): the average, ${MEAN_LINKS} links. It is the balance point of the bars, the red marker.`}</li>
          <li>{`The `}<b>variance</b>{`: the average squared distance from the mean, ${f2(VAR_LINKS)}. Its square root, the `}<b>standard deviation</b>{` (${f2(Math.sqrt(VAR_LINKS))}), is a typical distance from the mean: the green bar.`}</li>
        </ul>
        <p>A feature in a dataset, a model's prediction error, the noise in a measurement: all are described by distributions.</p>
      </>
    ),
    stage: at(1, <DistMovie />),
    takeaway: 'Distribution = how often each value appears; mean = centre, standard deviation = spread.',
  },
  {
    title: 'Conditional probability: once you know something',
    body: (
      <>
        <p>{`Some emails contain the word "free" (orange rings). There are ${N_FREE} of them. If you are told an email contains "free", is it more likely to be spam?`}</p>
        <p>Answer by counting, but only inside that group: the stage pulls the "free" emails together. {`${N_FREE_SPAM} of the ${N_FREE} are spam.`}</p>
        <Tex block>{String.raw`P(\text{spam} \mid \text{free}) = \frac{${N_FREE_SPAM}}{${N_FREE}} = ${f2(P_SPAM_GIVEN_FREE)}`}</Tex>
        <p>{`The bar "|" reads "given that". Knowing the word moved the chance of spam from ${f2(P_SPAM)} to ${f2(P_SPAM_GIVEN_FREE)}. That is how a spam filter learns from words: each word shifts the probability.`}</p>
      </>
    ),
    stage: at(2, <FreeMovie />),
    takeaway: 'P(A | B) = count inside the B group only.',
  },
  {
    title: "Bayes' rule: flipping the question",
    body: (
      <>
        <p>Often you know the probability the "wrong way round". From past spam you know how often spam contains "free", but you want how often "free" means spam. <b>Bayes' rule</b> flips it:</p>
        <Tex block>{String.raw`P(\text{spam} \mid \text{free}) = \frac{P(\text{free} \mid \text{spam}) \times P(\text{spam})}{P(\text{free})}`}</Tex>
        <p>{`With our counts: P(free | spam) = ${N_FREE_SPAM}/${N_SPAM} = ${f2(P_FREE_GIVEN_SPAM)}, P(spam) = ${f2(P_SPAM)}, P(free) = ${N_FREE}/${N} = ${f2(P_FREE)}. So ${f2(P_FREE_GIVEN_SPAM)} × ${f2(P_SPAM)} ÷ ${f2(P_FREE)} = ${f2((P_FREE_GIVEN_SPAM * P_SPAM) / P_FREE)}: exactly what we counted in the last step.`}</p>
        <p>The names: P(spam) is the <b>prior</b> (before seeing the word), P(spam | free) the <b>posterior</b> (after), P(free | spam) the <b>likelihood</b>. Naive Bayes spam filters apply this to every word.</p>
      </>
    ),
    stage: at(3, <BayesMovie />),
    takeaway: 'Posterior = likelihood × prior ÷ evidence; it flips P(B | A) into P(A | B).',
  },
  {
    title: 'Estimating from data: maximum likelihood',
    body: (
      <>
        <p>Statistics runs the other way. Suppose the true spam rate θ (theta) of all email in the world is unknown; we only see our 100. What is the best guess for θ?</p>
        <p>For each candidate θ, ask: <b>how likely would our exact inbox be</b> if the true rate were θ? That is the <b>likelihood</b>, θ²⁰ × (1 − θ)⁸⁰ for 20 spam and 80 normal emails. The stage slides θ along the curve; it is highest at θ = 20/100 = 0.2.</p>
        <p>Picking the θ with the highest likelihood is <b>maximum likelihood estimation</b> (MLE). Training a model is the same idea with millions of parameters: choose the weights that make the training data most likely. Adding a prior belief about θ gives <b>MAP</b> estimation, which is where regularisation comes from.</p>
      </>
    ),
    stage: at(4, <LikMovie />),
    takeaway: 'MLE: pick the parameter that makes the observed data most likely.',
  },
  {
    title: 'Why averages behave: the central limit theorem',
    body: (
      <>
        <p>Measure something many times and average. Even if single measurements follow a lopsided distribution, the <b>average</b> of many of them follows a bell curve, and the bell gets narrower as you average more. That is the <b>central limit theorem</b>.</p>
        <p>{`On the stage the single values are skewed. Averaging 4 at a time, the spread of the average shrinks to ${MSR_CLT[1].sd.toFixed(2)}; averaging 30, to ${MSR_CLT[2].sd.toFixed(2)}, and the shape is close to a bell. The spread falls like σ / √n: four times the data, half the spread.`}</p>
        <p>This is why an A/B test can trust an average conversion rate even though each user is unpredictable.</p>
      </>
    ),
    stage: at(5, <MsrCltMovie />),
    takeaway: 'Averages of many draws are bell-shaped, with spread σ/√n.',
  },
  {
    title: 'How sure are we? Confidence intervals and the bootstrap',
    body: (
      <>
        <p>An estimate without an error bar is half an answer. A <b>95% confidence interval</b> is a range built so that, if we repeated the whole experiment many times, 95% of such ranges would contain the true value.</p>
        <p>The <b>bootstrap</b> builds one without any formula: draw a new sample of the same size from your data <b>with replacement</b>, recompute the statistic, repeat 2000 times, and take the middle 95% of the results.</p>
        <p>{`For 20 response times with mean ${B.mean.toFixed(1)} ms, the bootstrap gives ${B.lo.toFixed(1)} to ${B.hi.toFixed(1)} ms. A `}<b>p-value</b>{` answers a different question: if there were no real effect, how often would data look this extreme? It is not the chance that there is no effect.`}</p>
      </>
    ),
    stage: at(6, <MsrBootMovie />),
    takeaway: 'Resample with replacement to see how much an estimate would wobble.',
  },
  {
    title: 'Surprise and cross-entropy: the loss of a classifier',
    body: (
      <>
        <p>A spam filter outputs a probability. Take an email that really is spam. If the filter said P(spam) = 0.9, it is barely surprised; if it said 0.05, it is very surprised. Measure surprise as −log p:</p>
        <ul>
          <li>p = 0.9 → {f2(-Math.log(0.9))}: confident and right, tiny loss.</li>
          <li>p = 0.05 → {f2(-Math.log(0.05))}: confident and wrong, a huge loss.</li>
        </ul>
        <p>Average this surprise over all emails and you get <b>cross-entropy</b>, the loss used to train almost every classifier, from logistic regression to large language models (which are classifiers over the next word). Minimising it is the same as maximum likelihood from step 5.</p>
        <dl className="lsn-qa"><dt>What does P(A | B) mean?</dt><dd>The probability of A counted only among the cases where B happened.</dd></dl>
        <dl className="lsn-qa"><dt>Prior, likelihood, posterior?</dt><dd>Belief before the evidence, how well each hypothesis explains the evidence, belief after.</dd></dl>
        <dl className="lsn-qa"><dt>Why is cross-entropy the classification loss?</dt><dd>It is −log of the probability given to the true label; minimising it is maximum likelihood.</dd></dl>
      </>
    ),
    stage: at(7, <SurpriseMovie />),
    takeaway: 'Cross-entropy = average surprise −log p at the true label.',
  },
];

export default function LcProbabilityStatistics({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
