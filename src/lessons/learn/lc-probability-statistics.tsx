import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BayesGridMovie, BinomMovie, CondMovie, EventsMovie, GaussMovie, JointMovie, SeeSawMovie, SoftmaxMovie } from '../three/learn/ProbMovies';
import { CeMovie, CiMovie, CltMovie, CovMovie, EntropyMovie, HypMovie, LlnMovie, MapMovie, MleMovie } from '../three/learn/ProbMovies2';
import {
  BAYES, CE, CI, CLT, COND, ENT, EVENTS, FPR, H_CRIT, H_MEAN, HYP, JOINT, LINKS, LLN, MAP, MLE, N_BIG, P_BOTH, P_EITHER, P_FREE, P_SPAM, SCATTER, SENS, SOFT, binOf, gBand,
} from '../three/learn/probStoryData';

const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), pc = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
const FLOW = ['Events', 'Conditioning', 'Bayes', 'Binomial', 'Gaussian', 'Softmax', 'Expectation', 'Joint', 'Covariance', 'Large numbers', 'Bell curve', 'Intervals', 'p-value', 'Likelihood', 'Priors', 'Entropy', 'Cross-entropy'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Probability flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const ev = (k: string) => EVENTS.find((e) => e.key === k)!;
const cd = (k: string) => COND.find((c) => c.key === k)!;
const B20 = BAYES[0], B5 = BAYES[1], B1 = BAYES[2];
const b102 = binOf(10, 0.2), b105 = binOf(10, 0.5);
const lAll = LINKS[0], lSpam = LINKS[1], lHam = LINKS[2];
const jf = JOINT[0], jw = JOINT[1];
const sc9 = SCATTER[4], sc0 = SCATTER[2], scC = SCATTER[5];
const lln = (p: number) => LLN.find((l) => l.p === p)!;
const L2 = lln(0.2);
const c1 = CLT[0], c30 = CLT[3], c5 = CLT[2];
const ci = (n: number) => CI.find((c) => c.n === n)!;
const ci100 = ci(100).levels;
const h46 = HYP[2], h44 = HYP[1];
const m10 = MLE[0], m100 = MLE[1], m1000 = MLE[2];
const mp = (pr: string, n: number) => MAP.find((m) => m.prior === pr && m.n === n)!;
const eC = ENT[0], eI = ENT[1], eU = ENT[2];
const ce = (t: string, m: string) => CE.find((c) => c.truth === t && c.model === m)!;

const STEPS: LessonStep[] = [
  {
    title: 'Events are areas',
    body: (
      <>
        <p className="lsn-definition"><b>Probability</b> is a number from 0 (impossible) to 1 (certain) that says how likely something is. <b>Statistics</b> runs the other way: from data we have seen back to what produced it. A machine learning model is a guess about data it has not seen, so both are used all the time.</p>
        <p>{`One example runs through this whole lesson: a spam filter guarding an inbox of 100 emails, 20 of them spam, 25 containing the word "free". Draw the inbox as a unit square of area 1. The top band is the spam (20% of the height); in each band the width is split by whether the email contains "free". Every email owns an equal share of the area, so the area of any region is its probability.`}</p>
        <p>{`An <b>event</b> is a region. "Spam" has ${ev('spam').count} emails, so P(spam) = ${f2(ev('spam').p)}. "Spam and free" is the overlap, ${ev('both').count} emails, ${f2(P_BOTH)}. "Spam or free" is the union: ${f2(P_SPAM)} + ${f2(P_FREE)} would count the overlap twice, so subtract it once to get ${f2(P_EITHER)}. "Not spam" is the rest of the square, 1 − ${f2(P_SPAM)}. Press the events to see each region light up.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(0, <EventsMovie />),
    takeaway: 'Probability = area of an event inside a square of area 1; "or" subtracts the overlap once, "not" is 1 minus.',
  },
  {
    title: 'Conditional probability: zoom into a region',
    body: (
      <>
        <p>{`Suppose you learn the email contains "free". You can now throw away everything outside that region. The ${cd('free').nB} emails with the word become the new whole square, and the question "is it spam?" is answered by the share of that new square that is orange: ${cd('free').nAB} of ${cd('free').nB} = ${f2(cd('free').p)}. Before the word it was ${f2(P_SPAM)}; the evidence moved it.`}</p>
        <Tex block>{String.raw`P(A\mid B)=\frac{P(A\text{ and }B)}{P(B)}`}</Tex>
        <p>{`The order matters. Given spam, the chance of "free" is ${cd('spam').nAB}/${cd('spam').nB} = ${f2(cd('spam').p)}; given good mail it is only ${cd('ham').nAB}/${cd('ham').nB} = ${f2(cd('ham').p)}. Same two events, very different questions: P(free | spam) is not P(spam | free). Press the pills and watch the squares re-form each time.`}</p>
      </>
    ),
    stage: at(1, <CondMovie />),
    takeaway: 'P(A | B): shrink the world to B, then take the share that is A.',
  },
  {
    title: "Bayes' rule and the base-rate fallacy",
    body: (
      <>
        <p>{`A spam filter flags ${pc(SENS)} of real spam and wrongly flags ${pc(FPR)} of good mail. An email is flagged. How likely is it spam? Count instead of guessing. Take ${N_BIG} emails where ${pc(B20.base)} are spam: ${B20.nS} spam, ${B20.tp} of them caught; ${B20.nH} good, ${B20.fp} wrongly flagged. Of the ${B20.flagged} flagged emails only ${B20.tp} are spam, ${f2(B20.post)}.`}</p>
        <Tex block>{String.raw`P(\text{spam}\mid\text{flag})=\frac{P(\text{flag}\mid\text{spam})\,P(\text{spam})}{P(\text{flag})}`}</Tex>
        <p>{`Now the same filter on a cleaner inbox where ${pc(B5.base)} is spam: only ${B5.tp} real spam are caught but ${B5.fp} good emails are flagged, so a flag means spam just ${f2(B5.post)} of the time. At ${pc(B1.base)} spam it drops to ${f2(B1.post)}: ${B1.fp} false alarms swamp ${B1.tp} true catches. Ignoring how rare spam is, the <b>base rate</b>, is the base-rate fallacy. In Bayes' terms P(spam) is the prior, P(flag | spam) the likelihood, P(spam | flag) the posterior. The earlier "free" example works the same way: 0.75 × 0.20 / 0.25 = 0.60.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(2, <BayesGridMovie />),
    takeaway: 'Posterior = likelihood × prior ÷ evidence; a rare class makes even a good test mostly false alarms.',
  },
  {
    title: 'Random variables: Bernoulli and binomial',
    body: (
      <>
        <p>{`A <b>random variable</b> turns an outcome into a number. "Is this email spam?" becomes 1 or 0: a Bernoulli variable with P(1) = p. Open ten emails and count the spam: the count is the sum of ten Bernoulli variables, a <b>binomial</b> with n = 10 and p = 0.2. Its probabilities are P(k) = C(n, k) p^k (1 − p)^(n − k).`.replace(/<\/?b>/g, '')}</p>
        <p>{`Look at the bars for n = 10, p = 0.2: zero spam has probability ${f3(b102.pmf[0])}, two spam ${f3(b102.pmf[2])} (the most likely), and five or more together only ${f3(b102.pmf.slice(5).reduce((a, b) => a + b, 0))}. The average is n p = ${b102.mean} and the spread √(n p (1 − p)) = ${f2(b102.sd)}. With p = 0.5 the bars become symmetric around ${b105.mean}. Press n = 1 to see a single Bernoulli, n = 20 to see the bell shape start to form.`}</p>
      </>
    ),
    stage: at(3, <BinomMovie />),
    takeaway: 'Bernoulli = one 0/1 outcome; binomial = the count of successes in n of them.',
  },
  {
    title: 'The Gaussian: the bell curve',
    body: (
      <>
        <p>{`Many quantities are not counts but smooth measurements: the filter's raw score, a sensor reading, a model's error. The usual model is the <b>Gaussian</b> (normal) curve with a centre μ and a width σ. For a continuous variable the height is a density, and probability is the <b>area</b> under the curve over a range.`.replace(/<\/?b>/g, '')}</p>
        <Tex block>{String.raw`p(x)=\frac{1}{\sigma\sqrt{2\pi}}\exp\!\Big(-\frac{(x-\mu)^2}{2\sigma^2}\Big)`}</Tex>
        <p>{`Move μ and the curve slides; widen σ and it spreads and flattens (the area stays 1). Whatever μ and σ are, a fixed share of the area lies within a fixed number of σ: ${pc(gBand(1), 1)} within one σ, ${pc(gBand(2), 1)} within two, ${pc(gBand(3), 2)} within three. So a score three σ from the mean is rare, which is how anomaly detectors and z-scores work.`}</p>
      </>
    ),
    stage: at(4, <GaussMovie />),
    takeaway: 'Gaussian: area = probability; μ shifts it, σ stretches it, 68 - 95 - 99.7 % lie within 1, 2, 3 σ.',
  },
  {
    title: 'Categorical and softmax',
    body: (
      <>
        <p>{`A classifier with four possible labels (spam, ads, social, work) outputs four raw scores, which can be any numbers. A <b>categorical</b> distribution needs four probabilities that are positive and sum to 1. <b>Softmax</b> does the conversion: exponentiate each score, then divide by the total. The scores (2.0, 1.2, 0.0, 1.0) become (${SOFT[1].p.map(f2).join(', ')}).`.replace(/<\/?b>/g, '')}</p>
        <p>{`The temperature T divides the scores first. At T = ${SOFT[0].T} spam takes ${pc(SOFT[0].p[0])}: almost a single winner. At T = ${SOFT[3].T} every class sits near 0.25. This is the knob behind "temperature" in language models, where the classes are the thousands of possible next words, and softmax is the last layer of nearly every classifier.`}</p>
      </>
    ),
    stage: at(5, <SoftmaxMovie />),
    takeaway: 'Softmax turns arbitrary scores into a probability distribution; temperature sharpens or flattens it.',
  },
  {
    title: 'Expectation and variance: balance and spread',
    body: (
      <>
        <p>{`The <b>expected value</b> E[X] is the probability-weighted average: multiply each value by its probability and add. For links per email (all 100 emails) that is ${lAll.p.map((p, q) => `${q}·${f2(p)}`).join(' + ')} = ${f2(lAll.mean)}. Physically it is the balance point: put the fulcrum there and the see-saw sits level; anywhere else it tips. Spam emails balance at ${f2(lSpam.mean)} links, good mail at ${f2(lHam.mean)}. That gap is what a link-count feature gives the filter.`.replace(/<\/?b>/g, '')}</p>
        <Tex block>{String.raw`\operatorname{Var}(X)=E\big[(X-\mu)^2\big]=E[X^2]-\mu^2`}</Tex>
        <p>{`The <b>variance</b> measures spread: the average squared distance from the mean, ${f2(lAll.variance)} for all emails, so a standard deviation of ${f2(lAll.sd)} links (the green bar). Squaring keeps the distances positive and punishes far values more. Both numbers matter in learning: a model's loss is an expectation over the data, and the variance of its predictions is the variance half of the bias-variance trade-off.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(6, <SeeSawMovie />),
    takeaway: 'E[X] is the balance point of the distribution; variance is the average squared distance from it.',
  },
  {
    title: 'Joint, marginal and independent',
    body: (
      <>
        <p>{`Two variables at once need a <b>joint</b> table: each cell is the probability of both facts, and the four cells add to 1. Spam with "free" is ${f2(jf.p[0])}. Add across a row or down a column and you get the <b>marginals</b>: P(spam) = ${f2(jf.rS)}, P("free") = ${f2(jf.cY)}. Summing a variable out leaves the distribution of the other.`.replace(/<\/?b>/g, '')}</p>
        <p>{`Two variables are <b>independent</b> when every cell equals the product of its margins: P(A and B) = P(A) P(B). Test it. If "free" were unrelated to spam we would expect ${f2(jf.rS)} × ${f2(jf.cY)} = ${f2(jf.exp[0])} for the top-left cell, but we see ${f2(jf.p[0])}, a lift of ${f2(jf.lift)}: the word is strongly linked to spam. Switch to "spam × weekday" and every cell matches its product (lift ${f2(jw.lift)}): when the email was sent says nothing about spam. Features that are independent of the label are useless to the filter.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(7, <JointMovie />),
    takeaway: 'Joint = both at once; marginals = row/column sums; independent = every cell is the product of its margins.',
  },
  {
    title: 'Covariance and correlation',
    body: (
      <>
        <p>{`For two numeric features, do they move together? Mark the mean of each (the dashed cross) and look at each email's two deviations. If both are above, or both below, their product is positive (green box); if one is above and one below, negative (red box). The <b>covariance</b> is the average of those products. Here, with links against the share of capital letters, it is ${f2(sc9.cov)} when they rise together and ${f2(SCATTER[0].cov)} when one rises as the other falls.`.replace(/<\/?b>/g, '')}</p>
        <Tex block>{String.raw`\operatorname{cov}(X,Y)=E\big[(X-\bar x)(Y-\bar y)\big],\qquad \rho=\frac{\operatorname{cov}(X,Y)}{\sigma_X\,\sigma_Y}`}</Tex>
        <p>{`Covariance depends on units, so dividing by both standard deviations gives the correlation ρ between −1 and 1: ${f2(sc9.corr)} here, ${f2(sc0.corr)} for a shapeless cloud. One warning: correlation sees only straight-line relations. The last pill is a clean curve with ρ = ${f2(scC.corr)}; uncorrelated does not mean independent. The covariance matrix of all features is what PCA diagonalises.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(8, <CovMovie />),
    takeaway: 'Covariance = average product of deviations; correlation rescales it to −1…1 and only sees straight lines.',
  },
  {
    title: 'The law of large numbers',
    body: (
      <>
        <p>{`Open emails one at a time and keep the running share of spam. After 10 emails the five runs read ${L2.first.map(f2).join(', ')}: all over the place. After 100 they read ${L2.mid.map(f2).join(', ')}. After ${2000} they are ${L2.last.map(f2).join(', ')}, all hugging the true rate 0.2. That is the <b>law of large numbers</b>: the average of many independent draws converges to the expected value.`.replace(/<\/?b>/g, '')}</p>
        <p>The grey band shows how fast: the typical wobble is √(p(1 − p)/n), so it halves each time n quadruples. Nothing pulls a run back; a lucky streak is simply diluted by later emails. This is why a test-set accuracy computed on enough examples is trustworthy, and why a small test set is not. Switch to a fair coin (rate 0.5): the same convergence, wider wobble.</p>
      </>
    ),
    stage: at(9, <LlnMovie />),
    takeaway: 'Averages settle on the true value; the wobble shrinks like 1/√n.',
  },
  {
    title: 'The central limit theorem',
    body: (
      <>
        <p>{`The law of large numbers says where the average lands; the <b>central limit theorem</b> says what the scatter around it looks like. Take links per email, which is lopsided: skew ${f2(c1.skew)}, many zeros. Add two emails, five, thirty, and plot the exact distribution of the total. The skew falls to ${f2(CLT[1].skew)}, ${f2(c5.skew)}, then ${f2(c30.skew)}, and the bars hug the red bell curve with mean n·μ = ${f2(c30.mean)} and sd σ√n = ${f2(c30.sd)}. The largest gap to the bell shrinks from ${f3(c1.gap)} to ${f3(c30.gap)}.`.replace(/<\/?b>/g, '')}</p>
        <p>The shape you start from hardly matters; sums and averages of many small independent pieces are Gaussian. That is why the Gaussian is everywhere, why the mean of n measurements has spread σ/√n, and why the interval on the next step can be drawn with a simple formula.</p>
      </>
    ),
    stage: at(10, <CltMovie />),
    takeaway: 'Sums and averages of many independent draws become Gaussian, whatever the starting shape.',
  },
  {
    title: 'Sampling and confidence intervals',
    body: (
      <>
        <p>{`You cannot read every email in the world, so you sample 100 and estimate the spam rate. Another sample gives a different estimate. Draw forty samples and each lands a little differently; the central limit theorem says the estimates are roughly Gaussian with spread √(p̂(1 − p̂)/n). A <b>confidence interval</b> is the estimate plus or minus that spread times a multiplier: 1.96 for 95%.`.replace(/<\/?b>/g, '')}</p>
        <p>{`Each bar on the stage is one study's interval; the dashed line is the truth, 0.20, which no real study gets to see. With 100 emails per study, ${ci100[1].covered} of 40 95%-intervals contain it (green) and ${40 - ci100[1].covered} miss (red); the 68% intervals catch ${ci100[0].covered}, the 99% ones ${ci100[2].covered}. So "95%" describes the method over repeated studies, not one interval. A wider multiplier buys coverage at the cost of width; more emails (400) shrinks the intervals to ${f2(ci(400).levels[1].width)} wide at no loss of coverage. Small samples cover a bit less than they claim, because the formula is approximate.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(11, <CiMovie />),
    takeaway: 'A 95% interval is a method that catches the truth in about 95 of 100 repeated studies.',
  },
  {
    title: 'Hypothesis tests and p-values',
    body: (
      <>
        <p>{`The current filter catches 80% of spam. A new one is tried on 50 spam emails and catches 46. Is it really better, or lucky? A <b>hypothesis test</b> starts from the boring story, the <b>null</b>: nothing changed, the rate is still 0.8. Under it the count of caught spam follows a binomial with mean ${H_MEAN} and the histogram on the stage. The question: how often would chance alone give 46 or more?`.replace(/<\/?b>/g, '')}</p>
        <p>{`That red tail is the <b>p-value</b>: ${f3(h46.p)} for 46 caught, below the usual 0.05 line, so the result is unlikely under the null and we reject it. Press 44: p = ${f3(h44.p)}, easily produced by chance, so no conclusion. The 5% tail begins at ${H_CRIT}. Two cautions. The p-value is not the chance the null is true, and a small p says the effect is real, not that it is large. A/B tests of models use exactly this logic.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(12, <HypMovie />),
    takeaway: 'p-value = the chance of a result at least this extreme if nothing had changed.',
  },
  {
    title: 'Maximum likelihood: pick the best-fitting parameter',
    body: (
      <>
        <p>{`Statistics usually goes from data to parameter. In 100 emails we see 20 spam; what is the true rate θ? For each guess ask how likely the exact data would be if that were the rate: the <b>likelihood</b> θ²⁰ (1 − θ)⁸⁰. Plotted over θ it peaks at 20/100 = ${f2(m100.theta)}. Choosing the peak is <b>maximum likelihood estimation</b>.`.replace(/<\/?b>/g, '')}</p>
        <p>{`The same rate seen in more data gives a sharper peak: the curve stays above half its height within ±${f3(m10.half)} for 10 emails, ±${f3(m100.half)} for 100, ±${f3(m1000.half)} for 1000. The log-likelihood turns the product into a sum and has the same peak, which is what training does: maximise the log-likelihood of the data, i.e. minimise its negative. Switch to log-likelihood to see the curve become a smooth hill.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(13, <MleMovie />),
    takeaway: 'MLE: the parameter that makes the observed data most likely; more data, a sharper peak.',
  },
  {
    title: 'MAP: add a prior belief',
    body: (
      <>
        <p>{`Three spam in ten emails gives an MLE of ${f2(mp('flat', 10).mle)}. If we already believe the rate is near 0.2 that is a lot to take from ten emails. Write the belief as a <b>prior</b> curve and multiply it by the likelihood: the <b>posterior</b>. Its peak is the <b>MAP</b> estimate. With a weak prior around 0.2 the MAP is ${f2(mp('weak', 10).map)}, between the data and the belief. With a firm and wrong prior at 0.5 it is ${f2(mp('strong', 10).map)}: a strong belief resists little data.`.replace(/<\/?b>/g, '')}</p>
        <p>{`More data wins: with 30 spam in 100 the same priors give ${f2(mp('weak', 100).map)} and ${f2(mp('strong', 100).map)}, both closer to ${f2(mp('flat', 100).mle)}. A flat prior returns the MLE exactly. This is where regularisation comes from: a Gaussian prior on weights adds an L2 penalty (weight decay) to the loss, a Laplace prior adds L1. Press the pills to move the prior and the data.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: at(14, <MapMovie />),
    takeaway: 'MAP = maximise likelihood × prior: the prior pulls the estimate, and fades as data grows.',
  },
  {
    title: 'Entropy: measuring uncertainty',
    body: (
      <>
        <p>{`How uncertain is a label? An outcome with probability p has surprise −log₂ p bits: a likely class barely surprises, a rare one a lot. The <b>entropy</b> is the average surprise, H = −Σ p log₂ p. For our four inbox classes (spam, ads, social, work) with probabilities 0.20, 0.25, 0.15, 0.40, H = ${f2(eI.H)} bits. If nearly everything is spam (0.97) it falls to ${f2(eC.H)} bits; for four equally likely classes it reaches its maximum, ${f2(eU.H)} bits.`.replace(/<\/?b>/g, '')}</p>
        <p>Entropy is also the average number of yes/no questions needed to name the class with the best questioning strategy, and the best possible compression of a stream of labels. Each orange bar is one class's share of the total; rare classes have huge surprise but small weight, common classes the reverse.</p>
      </>
    ),
    stage: at(15, <EntropyMovie />),
    takeaway: 'Entropy = average surprise −log p; zero when certain, largest when all classes are equally likely.',
  },
  {
    title: 'Cross-entropy, KL divergence and log loss',
    body: (
      <>
        <p>{`A model predicts q while the truth is p. <b>Cross-entropy</b> is the average surprise of the model on real data: CE = −Σ p log q. It splits into two parts, CE = H(p) + KL(p ‖ q): the unavoidable entropy of the truth plus the <b>KL divergence</b>, the extra cost of using the wrong distribution. On the inbox mix a perfect model pays only the floor, ${f2(ce('inbox', 'good').ce)} bits; an unsure one ${f2(ce('inbox', 'unsure').ce)}; a confidently wrong one ${f2(ce('inbox', 'wrong').ce)}.`.replace(/<\/?b>/g, '')}</p>
        <p>{`Press "one spam email" for a different truth: take one email that is really spam: the truth is one-hot, so H = 0 and CE is just −log q(spam). A model saying 0.90 pays ${f2(ce('one', 'good').ce)} bits, one saying 0.40 pays ${f2(ce('one', 'unsure').ce)}, one saying 0.02 pays ${f2(ce('one', 'wrong').ce)}. Average that over the training set, with the natural log, and you have the <b>log loss</b> that trains logistic regression, every softmax classifier and language models. Minimising it is maximum likelihood from two steps ago, and equals minimising KL to the truth.`.replace(/<\/?b>/g, '')}</p>
        <dl className="lsn-qa"><dt>What does P(A | B) mean?</dt><dd>The share of the region B that is also A: shrink the world to B, then measure.</dd></dl>
        <dl className="lsn-qa"><dt>Why can a 90% accurate test mislead?</dt><dd>When the condition is rare, false alarms from the many healthy cases outnumber true catches: the base rate is part of Bayes' rule.</dd></dl>
        <dl className="lsn-qa"><dt>What is the difference between binomial and Gaussian?</dt><dd>Binomial counts successes in n yes/no trials; the Gaussian is a smooth bell, which the binomial approaches for large n.</dd></dl>
        <dl className="lsn-qa"><dt>What does softmax do?</dt><dd>Turns scores into probabilities that are positive and sum to 1; temperature controls how peaked they are.</dd></dl>
        <dl className="lsn-qa"><dt>Does zero correlation mean independence?</dt><dd>No: correlation only sees straight-line links, and a clean curve can have ρ = 0.</dd></dl>
        <dl className="lsn-qa"><dt>What do the law of large numbers and the CLT say?</dt><dd>Averages converge to the true mean, and their scatter around it is Gaussian with spread σ/√n.</dd></dl>
        <dl className="lsn-qa"><dt>What does a 95% confidence interval mean?</dt><dd>The method catches the truth in about 95% of repeated studies; one interval either has it or not.</dd></dl>
        <dl className="lsn-qa"><dt>What is a p-value?</dt><dd>How often chance alone, with no real effect, would give a result at least this extreme. It is not the chance the effect is false.</dd></dl>
        <dl className="lsn-qa"><dt>How do MLE and MAP differ?</dt><dd>MLE maximises the likelihood of the data; MAP also multiplies by a prior, which is regularisation, and the prior matters less as data grows.</dd></dl>
        <dl className="lsn-qa"><dt>Why is cross-entropy the classification loss?</dt><dd>It is −log of the probability given to the true label; minimising it is maximum likelihood, and the excess over entropy is the KL divergence.</dd></dl>
      </>
    ),
    stage: at(16, <CeMovie />),
    takeaway: 'Cross-entropy = entropy + KL; for one labelled email it is −log q(true class), the log loss.',
  },
];

export default function LcProbabilityStatistics({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
