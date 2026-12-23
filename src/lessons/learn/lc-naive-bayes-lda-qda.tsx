import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BayesRuleMovie, BayesStoryMovie, ModelMovie, NaiveFailMovie, TextMovie } from '../three/learn/BayesStory';
import { BarsMovie, BellsMovie, DupMovie, LaplaceMovie, LdaMovie, LdaProjMovie, QdaMovie, SampleMovie } from '../three/learn/BayesMovies';
import { DUP, LAPLACE, PCOUNT, PRIORS, PSWEEP, SAMPLE, SIZES, barsAt } from '../three/learn/bayesExtraData';
import {
  ACC, BTEST, BTRAIN, BVAL, CONFID, CORNER, EVID_GAP, FAST, LDA, LR, NB_NEW_VS_QDA, NEW, NEWCALC, POOLED, POOLED_CORR, RULE, SLOW, TXT, TXT0, TXT1, MSG, sci,
} from '../three/learn/bayesStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), pc = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['The data', 'Bayes\' rule', 'Prior × likelihood', 'Split and plot', 'Priors', 'Bells', 'Clouds', 'Posterior map', 'Predict', 'Naive?', 'Double counting', 'Text', 'Laplace α', 'LDA', 'QDA', 'LDA projects', 'Sample size', 'Which one'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Generative classifiers flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const { f: nf, s: ns } = NEWCALC;
const sg = (v: number) => `${v > 0 ? '+' : ''}${v}`;
const [cF, cS] = CORNER;
const ldaAngle = f1(Math.abs(LDA.gapAtMean - LDA.lrGapAtMean));

const STEPS: LessonStep[] = [
  {
    title: 'A different idea: describe each class, then use Bayes',
    body: (
      <>
        <p className="lsn-definition"><b>Naive Bayes, LDA and QDA</b> are <b>generative</b> classifiers. Instead of searching for a boundary directly, they first model how the features of each class are spread, p(x | class), and how common each class is, the prior P(class). A new example is then classified with <b>Bayes' rule</b>: which class most probably produced it?</p>
        <p><b>In plain words:</b> describe what a fast-selling flat typically looks like, describe what a slow one looks like, then ask which description the new flat fits better, after taking into account how common each kind is.</p>
        <p>Our data: 24 flat listings, each with its asking price relative to a fair-value estimate (%) and its size in m², and whether it sold within 30 days. The three models differ only in how they describe a class: bell curves that ignore each other (naive Bayes), one shared tilted cloud (LDA), or a separate tilted cloud per class (QDA).</p>
      </>
    ),
    stage: at(0, <BayesStoryMovie phase={0} />),
    takeaway: 'Generative: model p(x | class) and the prior, then Bayes\' rule gives P(class | x).',
  },
  {
    title: 'Bayes\' rule on real counts',
    body: (
      <>
        <p>Start with one yes/no clue so every number can be counted by hand. The clue: the flat is priced less than {EVID_GAP}% above the estimate. Among the {RULE.n} listings, {RULE.nF} sold fast, so the <b>prior</b> is {RULE.nF}/{RULE.n} = {f2(RULE.prior)}. Of the {RULE.nF} fast sellers, {RULE.eF} carry the clue; of the {RULE.nS} slow ones, only {RULE.eS} do. Those are the <b>likelihoods</b>.</p>
        <Tex block>{String.raw`P(\text{fast}\mid\text{clue}) = \frac{P(\text{clue}\mid\text{fast})\,P(\text{fast})}{P(\text{clue}\mid\text{fast})\,P(\text{fast}) + P(\text{clue}\mid\text{slow})\,P(\text{slow})}`}</Tex>
        <p>{`Numbers: ${f2(RULE.likF)} × ${f2(RULE.prior)} = ${f2(RULE.likF * RULE.prior)} for fast, ${f2(RULE.likS)} × ${f2(1 - RULE.prior)} = ${f2(RULE.likS * (1 - RULE.prior))} for slow, together ${f2(RULE.pE)}. So P(fast | clue) = ${f2(RULE.likF * RULE.prior)} / ${f2(RULE.pE)} = ${f2(RULE.post)}. Counting directly gives the same answer: ${RULE.eF} of the ${RULE.eF + RULE.eS} flats with the clue sold fast, ${f2(RULE.direct)}. Bayes' rule is just careful counting; the rest of this lesson replaces "has the clue" with "has a size and price like this class".`}</p>
      </>
    ),
    stage: at(1, <BayesRuleMovie />),
    takeaway: 'posterior = prior × likelihood, divided by the total over all classes.',
  },
  {
    title: "Bayes' rule as bars: prior × likelihood, then rescale",
    body: (
      <>
        <p>Counting dots works, but the same rule is easier to feel as bars. For each class, multiply how common it is (the prior) by how likely the clue is inside it (the likelihood). The two products are not probabilities yet, because they do not add to one; divide each by their total and they become the posterior.</p>
        <p>{`With the real prior ${f2(PRIORS[1])} and the clue seen, the products are ${f2(barsAt(PRIORS[1], true).jf)} for fast and ${f2(barsAt(PRIORS[1], true).js)} for slow, so P(fast | clue) = ${f2(barsAt(PRIORS[1], true).post)}. Now change only the prior: at ${f2(PRIORS[0])} the same clue gives ${f2(barsAt(PRIORS[0], true).post)}, at ${f2(PRIORS[2])} it gives ${f2(barsAt(PRIORS[2], true).post)}. The evidence did not change; what you believed before seeing it did. Switch to "clue absent" to see the same arithmetic run on the opposite observation.`}</p>
      </>
    ),
    stage: at(2, <BarsMovie />),
    takeaway: 'posterior ∝ prior × likelihood; the same clue moves a rare class less than a common one.',
  },
  {
    title: 'Split first, then listings become points',
    body: <p>{`${BTRAIN.length} listings for training, ${BVAL.length} for validation and ${BTEST.length} for a final test. Every mean, variance and prior in this lesson is computed from the ${BTRAIN.length} training listings only. Each training listing becomes a point: asking price over estimate along the bottom, size up the side, green if it sold fast and red if not. The red points sit further right (more overpriced) and higher (bigger flats), and inside each class bigger flats also tend to be overpriced more, so the clouds are tilted.`}</p>,
    stage: at(3, <BayesStoryMovie phase={1} />),
    takeaway: 'Fit the class descriptions on training data only; the held-out listings stay hidden.',
  },
  {
    title: 'The prior: how common is each class?',
    body: (
      <>
        <p>{`The prior is the share of each class in the training data: ${FAST.n} fast sellers and ${SLOW.n} slow ones out of ${BTRAIN.length}, so P(fast) = ${f2(FAST.prior)} and P(slow) = ${f2(SLOW.prior)}. It matters: if two classes look equally plausible for a new flat, the prior tips the answer toward the more common one.`}</p>
        <p>The prior should match the world the model will be used in. If real listings are 90% slow but the training sample is half and half, the prior is wrong and every probability is shifted; fix it by setting the prior by hand or reweighting afterwards.</p>
      </>
    ),
    stage: at(4, <BayesStoryMovie phase={2} />),
    takeaway: 'Prior = class count / total count.',
  },
  {
    title: 'Gaussian naive Bayes: one bell curve per class per feature',
    body: (
      <>
        <p>For continuous features, naive Bayes describes each class feature by feature with a Gaussian (bell curve). Fit it with two numbers: the <b>mean</b> and the <b>variance</b> of that feature among that class's training listings.</p>
        <Tex block>{String.raw`p(x_j\mid c) = \frac{1}{\sqrt{2\pi\sigma_{cj}^2}}\exp\!\Big(-\frac{(x_j-\mu_{cj})^2}{2\sigma_{cj}^2}\Big)`}</Tex>
        <p>{`Fast sellers: price gap mean ${f1(FAST.mu[0])}%, variance ${f1(FAST.vg)}; size mean ${f1(FAST.mu[1])} m², variance ${Math.round(FAST.vs)}. Slow sellers: gap mean ${f1(SLOW.mu[0])}%, variance ${f1(SLOW.vg)}; size mean ${f1(SLOW.mu[1])} m², variance ${Math.round(SLOW.vs)}. That is the whole model: ${2 * 2 * 2} numbers (4 means, 4 variances) plus the prior. The bells under the plot show gap; the bells beside it show size. Variance is the average squared distance from the mean, dividing by the number of listings in the class.`}</p>
      </>
    ),
    stage: at(5, <BellsMovie />),
    takeaway: 'Per class and feature: mean + variance = one bell curve.',
  },
  {
    title: 'Multiply the bells: a cloud per class',
    body: (
      <>
        <p>To get a description of a whole flat, naive Bayes multiplies its two bell heights: the density of the price gap times the density of the size. Where both are high, the product is high. Plotted over the two axes, the lines of equal density are ellipses, and because the bells are simply multiplied the ellipses are <b>axis-aligned</b>: never tilted.</p>
        <Tex block>{String.raw`p(\mathbf x\mid c) = \prod_j p(x_j\mid c),\qquad \log p(\mathbf x\mid c) = \sum_j \log p(x_j\mid c)`}</Tex>
        <p>In practice the sum of logs is used, because a product of many small densities underflows to zero. The inner ring marks one standard deviation from the centre, the outer ring two.</p>
      </>
    ),
    stage: at(6, <BayesStoryMovie phase={4} />),
    takeaway: 'p(x | class) = product of the 1-D bells: axis-aligned ellipses.',
  },
  {
    title: 'Bayes\' rule at every point: the posterior map',
    body: (
      <>
        <p>Now apply Bayes' rule at every position on the plot: multiply each class's cloud density by its prior, and divide by the sum of the two.</p>
        <Tex block>{String.raw`P(\text{fast}\mid\mathbf x) = \frac{p(\mathbf x\mid\text{fast})\,P(\text{fast})}{p(\mathbf x\mid\text{fast})\,P(\text{fast}) + p(\mathbf x\mid\text{slow})\,P(\text{slow})}`}</Tex>
        <p>{`The green side of the map is where this is above 0.5, the red side where it is below. The black line, where both classes are exactly equally likely, is the decision boundary. Because the slow class has a wider spread than the fast class (gap variance ${f1(SLOW.vg)} against ${f1(FAST.vg)}), the boundary is curved, not straight. Training accuracy: ${ACC.nb.trainN} of ${BTRAIN.length} (${pc(ACC.nb.train)}).`}</p>
      </>
    ),
    stage: at(7, <BayesStoryMovie phase={5} />),
    takeaway: 'The boundary is where the two weighted densities are equal.',
  },
  {
    title: 'Predict a new listing, with every number',
    body: (
      <>
        <p>{`A new flat: price ${sg(NEW.gap)}% over the estimate, ${NEW.size} m². Look up each bell at those values (all four heights come from the formula above), multiply the two heights per class, then multiply by the prior:`}</p>
        <ul>
          <li>{`fast: gap ${sci(nf.lg)} × size ${sci(nf.ls)} = ${sci(nf.like)}, × prior ${f2(nf.prior)} = ${sci(nf.score)}`}</li>
          <li>{`slow: gap ${sci(ns.lg)} × size ${sci(ns.ls)} = ${sci(ns.like)}, × prior ${f2(ns.prior)} = ${sci(ns.score)}`}</li>
        </ul>
        <p>{`The scores are not probabilities yet; they add up to ${sci(NEWCALC.total)}, so dividing by that normalises them: P(fast) = ${f2(NEWCALC.pF)}, P(slow) = ${f2(NEWCALC.pS)}. The prediction is "${NEWCALC.pred ? 'sells fast' : 'will not sell fast'}". Held-out check: validation ${ACC.nb.valN}/${BVAL.length}, test ${ACC.nb.testN}/${BTEST.length} correct.`}</p>
      </>
    ),
    stage: at(8, <BayesStoryMovie phase={6} />),
    takeaway: 'Likelihoods × prior, then divide by the total to get probabilities.',
  },
  {
    title: 'The "naive" assumption, and when it fails',
    body: (
      <>
        <p>Multiplying the two bells is only correct if, within a class, price gap and size do not influence each other. In this data they do: inside the fast class the correlation is {f2(FAST.corr)}, inside the slow class {f2(SLOW.corr)}. The real clouds (dashed) are tilted; the naive rings are not.</p>
        <p>{`The damage shows in the corners. Take a point one standard deviation above the mean on price gap and one below on size. Naive Bayes rates it about ${cF.ratio.toFixed(0)} times more likely than the real fast cloud does (${sci(cF.naive)} against ${sci(cF.real)}), and about ${cS.ratio.toFixed(0)} times for the slow class. With many correlated features, the same evidence gets counted again and again, so the probabilities drift towards 0 or 1: the average confidence of the chosen class on training data is ${pc(CONFID.nb)} for naive Bayes, ${pc(CONFID.qda)} for QDA. The ranking of classes often survives, but the probabilities themselves should not be trusted without calibration.`}</p>
        <p>{`Here it even changes the answer for our new flat: naive Bayes gives P(fast) = ${f2(NB_NEW_VS_QDA.nb)}, while QDA, which models the tilt, gives ${f2(NB_NEW_VS_QDA.qda)}.`}</p>
      </>
    ),
    stage: at(9, <NaiveFailMovie />),
    takeaway: 'Naive = features independent given the class. Correlated features break it.',
  },
  {
    title: 'Double counting: a copied feature makes naive Bayes overconfident',
    body: (
      <>
        <p>Naive Bayes multiplies one likelihood per feature, so if you accidentally give it the same feature twice, that evidence is multiplied in twice. Nothing new was learned, yet the model acts as though two independent witnesses agreed. Here the price gap is copied 1, 2, 4 and 8 times and each model is scored on {DUP.nTest} fresh listings from the same process.</p>
        <p>{`Accuracy barely moves (${pc(DUP.rows[0].acc)} with one copy, ${pc(DUP.rows[3].acc)} with eight), because the sign of the evidence does not change. What explodes is confidence: average confidence goes from ${pc(DUP.rows[0].conf)} to ${pc(DUP.rows[3].conf)}, log loss from ${f2(DUP.rows[0].ll)} to ${f2(DUP.rows[3].ll)}, and with eight copies ${pc(DUP.rows[3].sureShare)} of the cases get a probability above 99% or below 1%, of which ${(DUP.rows[3].sureWrongRate * 100).toFixed(1)}% are wrong. For a flat priced ${DUP.gNew}% over the estimate the stated P(fast) walks from ${f2(DUP.postAt(1))} to ${f2(DUP.postAt(8))}. On the reliability plot the honest model sits on the dashed diagonal; the more copies, the more the curve flattens into an S. So use naive Bayes to rank or classify, and recalibrate (for example with isotonic regression or Platt scaling) before trusting its probabilities.`}</p>
      </>
    ),
    stage: at(10, <DupMovie />),
    takeaway: 'Correlated or duplicated features double-count evidence: accuracy survives, calibration does not.',
  },
  {
    title: 'Counting words: Laplace smoothing and multinomial naive Bayes',
    body: (
      <>
        <p>Naive Bayes is at its best on text, where the features are word counts and there may be thousands of them. The multinomial version estimates P(word | class) as the share of that class's words that equal this word. A tiny example: {TXT.nSpam} spam mails ({TXT.tS} words in total) and {TXT.nHam} normal mails ({TXT.tH} words). The message "{MSG.join(' ')}" contains "win", which never appeared in a normal mail, and "meeting", which never appeared in spam.</p>
        <p>{`Without smoothing, P(win | normal) = 0/${TXT.tH} and P(meeting | spam) = 0/${TXT.tS}. A product with a zero factor is zero, so both scores are ${TXT0.s} and ${TXT0.h}: no answer at all. One unseen word vetoes a whole class.`}</p>
        <Tex block>{String.raw`P(w\mid c) = \frac{\text{count}(w,c) + \alpha}{\text{total words in } c + \alpha\,|V|}`}</Tex>
        <p>{`Laplace smoothing adds α (usually 1) to every count and α times the vocabulary size (${TXT.V} words) to the total, so no word is ever impossible. With α = 1: P(win | spam) = (${TXT.spam.win}+1)/(${TXT.tS}+${TXT.V}) = ${f3(TXT1.probs[0].s)}, P(win | normal) = ${f3(TXT1.probs[0].h)}. Scores: spam ${TXT1.s.toExponential(2)}, normal ${TXT1.h.toExponential(2)}, so P(spam | message) = ${f2(TXT1.post ?? 0)}. A genuinely near-even call, which is honest: the message mixes spam and work words. Try the pills to see α = 0 break and α = 1 repair it.`}</p>
      </>
    ),
    stage: at(11, <TextMovie />),
    takeaway: 'Add α to every count so unseen words never give a zero probability.',
  },
  {
    title: 'Laplace smoothing: the α slider',
    body: (
      <>
        <p>The text example showed what α = 1 repairs. This step varies α itself. Two words in our message have a zero count in one class (win never appears in normal mail, meeting never in spam), so without smoothing the product has a zero factor and both scores collapse to 0.</p>
        <p>{`Slide α up and the curve appears: P(spam | message) is ${f2(LAPLACE.picks[1].post ?? 0)} at α = 0.1, ${f2(LAPLACE.picks[3].post ?? 0)} at α = 1 and ${f2(LAPLACE.picks[5].post ?? 0)} at α = 5. Look at where it is heading: as α grows every word becomes equally likely in both classes, the evidence is washed out, and the posterior slides to the prior of spam (${f2(LAPLACE.limit)}). Small α trusts the counts, large α trusts nothing but the prior. α is a hyperparameter: choose it on validation data, and with large vocabularies and real corpora values below 1 are common.`}</p>
      </>
    ),
    stage: at(12, <LaplaceMovie />),
    takeaway: 'α = 0 makes unseen words fatal; α too big erases the evidence; tune it on validation data.',
  },
  {
    title: 'LDA: one shared shape, a straight boundary',
    body: (
      <>
        <p><b>Linear discriminant analysis</b> keeps the correlation between features but assumes both classes have the <b>same</b> cloud shape, only centred in different places. Its single shared covariance is the class covariances averaged, weighted by class size.</p>
        <p>{`Here the pooled variances are ${f1(POOLED[0][0])} (gap) and ${Math.round(POOLED[1][1])} (size), with covariance ${f1(POOLED[0][1])}, a correlation of ${f2(POOLED_CORR)}. Both rings are tilted the same way and have the same shape. The log-odds of the two classes then become exactly linear (the squared terms cancel), so the boundary is a straight line:`}</p>
        <Tex block>{String.raw`\log\frac{P(\text{fast}\mid\mathbf x)}{P(\text{slow}\mid\mathbf x)} = \mathbf w^\top\mathbf x + b,\qquad \mathbf w = \Sigma^{-1}(\boldsymbol\mu_{\text{fast}}-\boldsymbol\mu_{\text{slow}})`}</Tex>
        <p>{`Computed: w = (${f3(LDA.w[0])} per % of gap, ${f3(LDA.w[1])} per m²), b = ${f2(LDA.c0)}. At an average-sized flat (${f1(LDA.sMid)} m²), the line sits at a price gap of ${f1(LDA.gapAtMean)}%. Logistic regression fitted to the same listings puts it at ${f1(LDA.lrGapAtMean)}% (dashed purple line), only ${ldaAngle} points away: same family of boundary, learned differently. LDA: train ${pc(ACC.lda.train)}, validation ${pc(ACC.lda.val)}, test ${pc(ACC.lda.test)}. Logistic regression: ${pc(LR.train)}, ${pc(LR.val)}, ${pc(LR.test)}.`}</p>
      </>
    ),
    stage: at(13, <LdaMovie />),
    takeaway: 'LDA: shared covariance → linear boundary, w = Σ⁻¹(μ₁ − μ₀).',
  },
  {
    title: 'QDA: each class its own shape, a curved boundary',
    body: (
      <>
        <p><b>Quadratic discriminant analysis</b> gives every class its own mean and its own full covariance. Now the squared terms no longer cancel and the boundary is a curve (a conic).</p>
        <p>{`Slow flats are much more spread out than fast ones (size variance ${Math.round(SLOW.vs)} against ${Math.round(FAST.vs)}, gap variance ${f1(SLOW.vg)} against ${f1(FAST.vg)}), which is the situation QDA is built for. The price is more numbers to estimate: for 2 features each class needs 2 means plus 3 covariance entries, so ${2 * (2 + 3)} numbers plus the prior; with ${SLOW.n} slow training listings that is a thin basis. Use the pills to compare the three models on the same listings: naive Bayes ${pc(ACC.nb.train)} / ${pc(ACC.nb.val)} / ${pc(ACC.nb.test)}, LDA ${pc(ACC.lda.train)} / ${pc(ACC.lda.val)} / ${pc(ACC.lda.test)}, QDA ${pc(ACC.qda.train)} / ${pc(ACC.qda.val)} / ${pc(ACC.qda.test)} (train / validation / test).`}</p>
        <p>With only {BVAL.length} validation and {BTEST.length} test listings one listing moves the score 25 points, so a gap like {ACC.lda.testN}/{BTEST.length} against {ACC.nb.testN}/{BTEST.length} is not evidence that one model is better. With more data, QDA's flexibility pays off only if the class shapes really differ.</p>
      </>
    ),
    stage: at(14, <QdaMovie />),
    takeaway: 'QDA: per-class covariance → quadratic boundary, more parameters.',
  },
  {
    title: 'LDA as dimensionality reduction: the best axis to project onto',
    body: (
      <>
        <p>LDA doubles as a way to shrink the number of features. With k classes it finds at most k − 1 directions that keep the classes apart. Our two features become one number by projecting each listing onto an axis. The separation score is the squared distance between the class averages divided by the spread inside a class, measured along that axis.</p>
        <p>{`Turn the axis through all angles: the curve peaks at ${f1(PSWEEP.jMax)} when the axis points along LDA's w (${PSWEEP.best.deg} degrees on standardised features). Projecting on price gap alone scores ${f1(PSWEEP.Jat(0))}, size alone ${f1(PSWEEP.Jat(90))}. PCA, which looks only at where the points are spread and never at the labels, picks ${Math.round(PSWEEP.pcaDeg)} degrees and scores ${f1(PSWEEP.Jat(PSWEEP.pcaDeg))}. The direction that keeps the most variance is not the direction that keeps the classes apart; with labels available, LDA is the supervised choice.`}</p>
      </>
    ),
    stage: at(15, <LdaProjMovie />),
    takeaway: 'LDA axis = direction that maximises between-class distance over within-class spread; PCA ignores labels.',
  },
  {
    title: 'Which wins? Validation error against sample size',
    body: (
      <>
        <p>Flexibility has a price. Naive Bayes estimates {PCOUNT.nb} numbers for two features and two classes, LDA {PCOUNT.lda}, QDA {PCOUNT.qda}, and QDA's extra numbers are covariances that are noisy when there are few listings. This movie refits all three models on 8 training-set sizes, 40 random draws each, and scores them on {SAMPLE.nVal} fresh listings from the same process.</p>
        <p>{`At n = ${SIZES[0]} the errors are ${pc(SAMPLE.rows[0].nb)} for naive Bayes, ${pc(SAMPLE.rows[0].lda)} for LDA and ${pc(SAMPLE.rows[0].qda)} for QDA: QDA is worst by a wide margin. At n = ${SIZES[7]} they are ${pc(SAMPLE.rows[7].nb)}, ${pc(SAMPLE.rows[7].lda)} and ${pc(SAMPLE.rows[7].qda)}, and QDA is best, approaching the ${pc(SAMPLE.bayes)} floor you would get knowing the true shapes. Here the classes truly differ in spread, which is the case QDA models; if both classes shared one shape, LDA would stay ahead for longer. The practical rule: few listings, choose the model with fewer parameters; plenty of listings and visibly different class shapes, choose QDA; check on validation data, as in the movie.`}</p>
      </>
    ),
    stage: at(16, <SampleMovie />),
    takeaway: 'Few samples favour simple models; with more data the flexible QDA wins when class shapes really differ.',
  },
  {
    title: 'Which one? Pros, cons and the cheat sheet',
    body: (
      <>
        <p>{`Which one to pick depends on how many listings you have and how different the class shapes are: on the sample-size curves, LDA had the lowest error at n = ${SIZES[0]} (${pc(SAMPLE.rows[0].lda)} against ${pc(SAMPLE.rows[0].qda)} for QDA), and QDA won from n = ${SAMPLE.rows.find((r) => r.qda < r.lda && r.qda < r.nb)?.n} listings upward.`}</p>
        <ul>
          <li><b>Naive Bayes</b>: very many features, little data, text. Trains by counting, one pass. Weak at probabilities when features are correlated.</li>
          <li><b>LDA</b>: classes with similar spread, few examples; few parameters, linear boundary, also useful for reduction.</li>
          <li><b>QDA</b>: classes with clearly different spreads and enough examples to estimate a covariance for each.</li>
          <li><b>All three</b> assume roughly Gaussian features (or counts for the multinomial version); outliers pull the means and variances.</li>
        </ul>
        <dl className="lsn-qa"><dt>Generative vs discriminative?</dt><dd>Generative models p(x | class) and the prior and uses Bayes' rule; discriminative models such as logistic regression learn P(class | x) or the boundary directly. Generative models can work with less data and can sample new examples; discriminative ones usually win when there is plenty of data and the Gaussian assumption is wrong.</dd></dl>
        <dl className="lsn-qa"><dt>Why is LDA's boundary linear?</dt><dd>With one shared covariance, the quadratic terms in the log-ratio of the two class densities cancel, leaving only a linear term.</dd></dl>
        <dl className="lsn-qa"><dt>What is naive about naive Bayes?</dt><dd>It assumes features are independent within each class, so p(x | class) is a product of one-dimensional densities.</dd></dl>
        <dl className="lsn-qa"><dt>Why Laplace smoothing?</dt><dd>A word never seen in a class would get probability 0 and wipe out the whole product; adding a small count to every word avoids that.</dd></dl>
      </>
    ),
    stage: at(17, <ModelMovie start="nb" />),
    takeaway: 'NB for many features, LDA for shared spreads, QDA for different spreads and plenty of data.',
  },
];

export default function LcNaiveBayesLdaQda({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
