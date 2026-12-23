import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { IntroMovie, MaeMovie, MseMovie, OutlierMovie } from '../three/learn/LossMovies';
import { BceMovie, CeVsMseMovie, FocalMovie2, LabelSmoothMovie, SoftmaxMovie } from '../three/learn/LossMovies2';
import { KlMovie, LossChoiceMovie, MetricMovie, TripletMovie } from '../three/learn/LossMovies3';
import {
  AT_C0, BCE, BCE_ONE, C_BEST, EMB, FITS, FOCAL_EX, GAPS, IMB, KLD, MAE, MSE, ONE_SIG, RACE, S_BEST, SM, SMOOTH, TRIP, A_BEST,
} from '../three/learn/lossStoryData';

const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), pc = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['What a loss is', 'Squared error', 'Absolute error', 'Outliers, Huber', 'Log loss', 'Softmax + CE', 'CE vs squared', 'Label smoothing', 'Imbalance', 'Triplet', 'KL divergence', 'Loss shapes the fit', 'Loss vs metric'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Loss functions flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const last = EMB.steps.length - 1;

const STEPS: LessonStep[] = [
  {
    title: 'A loss is one number for how wrong the model is',
    body: (
      <>
        <p className="lsn-definition">A <b>loss function</b> turns the model's mistakes into a single number that is never negative and is zero only when the model is perfect. Training is nothing more than nudging the weights so that this number goes down.</p>
        <p>{`One example runs through this whole lesson. A small model predicts the price of a house from its size, and it is a little wrong about every house. Look at house C first: the model says 3.0, the real price is 2.4, so the error is 0.6. That is one house. With six houses we get six errors, some positive, some negative, and gradient descent cannot chase six numbers at once. It needs one. The loss is the rule that squashes the six gaps into that one number.`}</p>
        <p>{`Turn the slope of the model's line and the number follows: flat lines and steep lines are both bad, and the loss is lowest near a slope of ${f2(A_BEST)}. Everything after this is a choice of rule. Which rule you pick decides which mistakes hurt most, and so what the model ends up learning.`}</p>
      </>
    ),
    stage: at(0, <IntroMovie />),
    takeaway: 'The loss squashes every error into one number to push down.',
  },
  {
    title: 'Mean squared error: the area of a square on every gap',
    body: (
      <>
        <p>{`Take one house, D. The model says 3.9, the truth is 4.6, so the error is −0.7. Squared error multiplies the error by itself: −0.7 × −0.7 = 0.49. Picture it as a real square whose side is the gap; its area is the cost. Doing this for all six houses gives six squares, and the mean squared error is just their total area divided by six: (0.04 + 0.25 + 0.36 + 0.49 + 0.36 + 0.49) ÷ 6 = ${f3(MSE)}.`}</p>
        <p>Squaring does two things. It removes the sign, so being too high and too low both cost. And it makes big gaps count far more than small ones, because area grows with the square of the side. That is exactly what you want when large misses are disproportionately bad, and exactly what you do not want when a few of the labels are junk.</p>
        <Tex block>{String.raw`\text{MSE} = \frac{1}{n}\sum_{i=1}^{n}(\hat y_i - y_i)^2`}</Tex>
      </>
    ),
    stage: at(1, <MseMovie />),
    takeaway: 'MSE = the average area of the squares on each gap.',
  },
  {
    title: 'Mean absolute error: just the length of the gap',
    body: (
      <>
        <p>{`Absolute error drops the sign and keeps the length: the error −0.7 on house D costs 0.7. Average the six lengths and you get (0.2 + 0.5 + 0.6 + 0.7 + 0.6 + 0.7) ÷ 6 = ${f2(MAE)}, in the same units as the price itself, which makes it easy to explain to a non-technical reader.`}</p>
        <p>{`The difference from squaring shows when errors get big. Double a miss and the squared cost quadruples, while the absolute cost only doubles. At an error of 5 the square charges 25 and the absolute value charges 5. MAE is therefore calmer about large misses, and as the next step shows, that calm is exactly what protects you from bad data.`}</p>
        <Tex block>{String.raw`\text{MAE} = \frac{1}{n}\sum_{i=1}^{n}\lvert \hat y_i - y_i\rvert`}</Tex>
      </>
    ),
    stage: at(2, <MaeMovie />),
    takeaway: 'MAE = the average length of the gaps; it grows in step with the error.',
  },
  {
    title: 'One bad label: MSE vs MAE vs Huber',
    body: (
      <>
        <p>{`Now spoil one label. Five similar houses sell for 3.0 to 3.8 and a sixth was mis-keyed as 9.0. We want to guess a single price c. Try c = 4. The errors are 1, 0.8, 0.6, 0.4, 0.2 and −5. Squared, they add to 27.2, so MSE is ${f2(AT_C0.mse)}, and 25 of that 27.2 comes from the one bad label. Absolute errors add to 8.0, so MAE is ${f2(AT_C0.mae)}. The Huber loss, which squares small errors but only counts large ones in a straight line, gives ${f2(AT_C0.hub)}.`}</p>
        <p>{`Slide c across the axis and each loss finds its own best guess: MSE settles at ${f2(C_BEST.mse)}, the mean, dragged toward the bad label; MAE at ${f2(C_BEST.mae)}, the median, which ignores how far away the outlier is; Huber lands next to the median, at ${f2(C_BEST.hub)}. The loss-shape scene shows why. Huber follows the square inside ±1 (here δ = 1) and continues as a straight line beyond, so it is smooth near the optimum and calm far from it.`}</p>
        <Tex block>{String.raw`L_\delta(e)=\begin{cases}\tfrac12 e^2 & |e|\le\delta\\ \delta\,(|e|-\tfrac12\delta) & |e|>\delta\end{cases}`}</Tex>
      </>
    ),
    stage: at(3, <OutlierMovie />),
    takeaway: 'MSE predicts the mean, MAE the median; Huber is smooth but not fooled.',
  },
  {
    title: 'Log loss: cost of the probability given to the truth',
    body: (
      <>
        <p>{`For yes/no problems the model outputs a probability. Say it tells us an email is spam with probability 0.8. If the email really is spam, the model gave the truth 0.8, and the cost is −ln 0.8 = ${f3(BCE_ONE.y1)}. If the email is not spam, the model gave the truth only 1 − 0.8 = 0.2, and the cost is −ln 0.2 = ${f2(BCE_ONE.y0)}. Same prediction, seven times the cost, because the model was confident and wrong.`}</p>
        <p>{`The curve −ln p makes the rule visible: it is nearly flat when the probability of the truth is close to 1 and climbs without limit as that probability approaches 0 (p = 0.01 costs 4.61). Average this over six emails and you get the log loss, ${f3(BCE)}. It is also called binary cross-entropy, and it is the negative log-likelihood of a coin flip.`}</p>
        <Tex block>{String.raw`\text{BCE} = -\frac1n\sum_i\big[y_i\ln p_i+(1-y_i)\ln(1-p_i)\big]`}</Tex>
      </>
    ),
    stage: at(4, <BceMovie />),
    takeaway: 'Cost = −ln of the probability given to what actually happened.',
  },
  {
    title: 'Softmax and cross-entropy, one example, every step',
    body: (
      <>
        <p>{`With more than two classes the network ends in one raw score per class, called logits. Here a photo of a dog scores cat 2.0, dog 1.0, bird 0.1: the model prefers cat. Step one, raise e to each score: 7.39, 2.72, 1.11. These are all positive. Step two, divide by their sum ${f2(SM.s)}: ${SM.p.map(f3).join(', ')}. These are probabilities and they add to 1. That whole recipe is softmax.`}</p>
        <p>{`Step three is the loss. Only the probability of the true class matters, and the true class is dog with probability ${f3(SM.p[1])}. The loss is −ln ${f3(SM.p[1])} = ${f2(SM.loss)}. Had the model given dog 0.9, the loss would be 0.11. Cross-entropy is just log loss with more than two classes: look up the probability the model gave to the truth, take −ln.`}</p>
        <Tex block>{String.raw`p_k=\frac{e^{z_k}}{\sum_j e^{z_j}},\qquad L=-\ln p_{\text{true}}`}</Tex>
      </>
    ),
    stage: at(5, <SoftmaxMovie />),
    takeaway: 'Softmax makes scores into probabilities; the loss is −ln of the true one.',
  },
  {
    title: 'Why classifiers use cross-entropy, not squared error',
    body: (
      <>
        <p>{`Imagine the true label is 1 and the model is confidently wrong: its logit is −6, so p = ${ONE_SIG.p.toFixed(4)}. Cross-entropy pushes the logit with strength p − y = ${ONE_SIG.gce.toFixed(4)}, nearly the maximum. Squared error pushes with 2(p − y)·p(1 − p) = ${ONE_SIG.gse.toFixed(4)}, about ${Math.round(Math.abs(ONE_SIG.gce / ONE_SIG.gse))} times weaker, because the sigmoid is almost flat out there and its slope p(1 − p) is tiny.`}</p>
        <p>{`Plot the push for every logit and squared error is quiet at both ends of the sigmoid, including the end where the model is most wrong. Run both losses from the same start, same step size: cross-entropy climbs past 0.9 by step ${RACE.firstCE}; squared error is still at p = ${RACE.pse[40].toFixed(2)} after 40 steps. The log in cross-entropy exactly cancels the sigmoid's flat tail.`}</p>
        <Tex block>{String.raw`\frac{\partial L_{\text{CE}}}{\partial z}=p-y,\qquad \frac{\partial L_{\text{SE}}}{\partial z}=2(p-y)\,p(1-p)`}</Tex>
      </>
    ),
    stage: at(6, <CeVsMseMovie />),
    takeaway: 'Cross-entropy keeps pushing hardest when the model is most wrong.',
  },
  {
    title: 'Label smoothing: do not ask for certainty',
    body: (
      <>
        <p>{`With a hard label the target for the dog photo is (0, 1, 0), and the loss is only zero if the model says dog with probability exactly 1, which needs an infinite logit. Label smoothing softens the target: keep 90% on the true class and spread the other 10% evenly. For three classes dog becomes 1 × 0.9 + 0.1 ÷ 3 = 0.933 and each other class 0.033.`}</p>
        <p>{`The loss is then the cross-entropy against that softened target: ${f2(SMOOTH.ceSoft)} for our model instead of ${f2(SMOOTH.ceHard)}. The real effect appears over training. With hard labels the gap between the dog and cat scores keeps growing (${GAPS.hard[200].toFixed(2)} after 200 steps and still rising). With smoothing it settles at ln(0.933 ÷ 0.033) = ${f2(SMOOTH.gapCap)} and stays. Scores stop racing away, which usually gives better-calibrated probabilities.`}</p>
      </>
    ),
    stage: at(7, <LabelSmoothMovie />),
    takeaway: 'Smoothing caps how confident the model is asked to become.',
  },
  {
    title: 'Imbalance: class weights and focal loss',
    body: (
      <>
        <p>{`Suppose 95 of 100 examples are easy negatives the model already handles (probability of truth 0.9) and 5 are rare positives it struggles with (0.3). Plain cross-entropy adds ${IMB.plain[0].toFixed(1)} from the 95 easy ones and ${IMB.plain[1].toFixed(1)} from the 5 rare ones, so the crowd drowns out the cases you care about. Two fixes. Class weights multiply each class by n ÷ (2 × count): 0.53 for negatives, 10 for positives, and the rare class now supplies ${pc(IMB.sh.weighted)} of the loss. Focal loss instead multiplies each example by (1 − p)²: an easy example at 0.95 falls from 0.051 to ${FOCAL_EX[0].fl.toFixed(5)}, while a hard one at 0.10 only falls from 2.30 to ${f2(FOCAL_EX[1].fl)}.`}</p>
        <p>{`On the same 100 examples focal loss gives the rare class ${pc(IMB.sh.foc)} of the total without touching the labels. The curves show why a larger γ flattens the easy end and leaves the hard end alone. Detectors with tens of thousands of background boxes per image depend on this.`}</p>
        <Tex block>{String.raw`L=-(1-p_t)^{\gamma}\ln p_t`}</Tex>
      </>
    ),
    stage: at(8, <FocalMovie2 />),
    takeaway: 'Weights reweight classes; focal loss reweights by difficulty.',
  },
  {
    title: 'Triplet loss: pull the same together, push the different apart',
    body: (
      <>
        <p>{`Embedding models are trained on relations, not labels. Take an anchor (a cat photo), a positive (another cat) and a negative (a dog). Say d(anchor, positive) = ${f2(TRIP.dap)} and d(anchor, negative) = ${f2(TRIP.dan)}. We want the positive to be closer than the negative by at least a margin of 1, so the loss is max(0, ${f2(TRIP.dap)} − ${f2(TRIP.dan)} + 1) = ${f2(TRIP.loss)}. Once the positive is at least 1 closer, the loss is zero and that triplet stops contributing.`}</p>
        <p>{`Follow the gradient and the positive slides toward the anchor while the negative slides away. Do this over thousands of triplets and a jumble of points sorts into clusters: after ${EMB.steps[last]} steps the mean distance within a kind has dropped from ${f2(EMB.intra[0])} to ${f2(EMB.intra[last])} while the distance between kinds went from ${f2(EMB.inter[0])} to ${f2(EMB.inter[last])}. Contrastive losses such as InfoNCE do the same with a softmax over similarities, using the cross-entropy you have already seen.`}</p>
        <Tex block>{String.raw`L=\max\big(0,\ d(a,p)-d(a,n)+m\big)`}</Tex>
      </>
    ),
    stage: at(9, <TripletMovie />),
    takeaway: 'Make the positive closer than the negative by a margin.',
  },
  {
    title: 'KL divergence: how far apart two distributions are',
    body: (
      <>
        <p>{`Tomorrow's weather really follows P = (0.50, 0.30, 0.15, 0.05) for sunny, rain, cloud, snow. A lazy model expects Q = (0.25, 0.25, 0.25, 0.25). KL divergence adds up p·ln(p ÷ q) for each outcome: sunny 0.50·ln 2 = +0.347, rain +0.055, cloud −0.077, snow −0.080. The sum is ${f3(KLD.kl)}. Slide Q toward P and the number falls to zero, and only reaches zero when the two match.`}</p>
        <p>{`Two facts to remember. KL is not symmetric: swapping the roles gives ${f3(KLD.klRev)}, not ${f3(KLD.kl)}. And it is the missing link to cross-entropy: H(P, Q) = H(P) + KL(P ‖ Q), so ${f3(KLD.CE)} = ${f3(KLD.H)} + ${f3(KLD.kl)}. The entropy of the data is fixed, so minimising cross-entropy is the same as minimising KL. That is why language models and classifiers train on cross-entropy yet are really being pulled toward the true distribution.`}</p>
        <Tex block>{String.raw`D_{KL}(P\Vert Q)=\sum_k p_k\ln\frac{p_k}{q_k}`}</Tex>
      </>
    ),
    stage: at(10, <KlMovie />),
    takeaway: 'Cross-entropy = entropy + KL; the model is pulled toward the truth.',
  },
  {
    title: 'How the loss you pick changes the model you get',
    body: (
      <>
        <p>{`Add a seventh house, G, whose price was recorded as 1.2 when the model says 6.6, so its error is +5.4. Under squared error its push on the line is 2 × 5.4 = 10.8; under absolute error it is just +1 (the sign), and under Huber the push is clipped to +1. One house shouts under MSE and speaks like everyone else under the other two.`}</p>
        <p>{`So the fitted lines differ. The squared-error line tilts toward G, with slope ${f2(FITS.mse.a)}; the absolute-error line, slope ${f2(FITS.mae.a)}, and the Huber line, slope ${f2(FITS.hub.a)}, mostly follow the other six. Finally you can make the cost lopsided: charge 0.9 for under-predicting and 0.1 for over-predicting (the pinball loss) and the line rides up until almost no house sits above it, which is how you predict the 90th percentile instead of the average.`}</p>
      </>
    ),
    stage: at(11, <LossChoiceMovie />),
    takeaway: 'MSE learns the mean, MAE the median, pinball a chosen quantile.',
  },
  {
    title: 'The loss is a training signal, not the score you report',
    body: (
      <>
        <p>{`Accuracy is a step: a spam probability of 0.45 is marked wrong and 0.55 is marked right, yet the loss moves only from ${f2(-Math.log(0.45))} to ${f2(-Math.log(0.55))}. A step has no slope for gradient descent to follow, so we train the smooth loss and report the step metric.`}</p>
        <p>{`The two can also disagree. Take eight test examples, five classified correctly, and make the model more confident by scaling every score. Accuracy stays at 5/8, but the loss first falls, bottoms out near s = ${S_BEST.toFixed(1)} and then rises, because the three wrong answers are now delivered with certainty. This is why validation loss can rise while accuracy holds, and why you choose checkpoints and thresholds on the metric you care about while training on the loss.`}</p>
      </>
    ),
    stage: at(12, <MetricMovie />),
    takeaway: 'Train on the smooth loss; judge on the metric.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why is MAE robust to outliers and MSE not?</dt><dd>The gradient of MSE grows with the error (2e) so a mislabelled point shouts; the gradient of MAE is ±1 whatever the size, so every point pulls equally. MSE fits the mean, MAE the median.</dd></dl>
        <dl className="lsn-qa"><dt>Walk me through softmax cross-entropy on one example.</dt><dd>{`Logits (2.0, 1.0, 0.1) → exp (7.39, 2.72, 1.11) → divide by 11.21 → (0.659, 0.242, 0.099). If the true class is the second, loss = −ln 0.242 = ${f2(SM.loss)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why not use squared error for classification?</dt><dd>With a sigmoid output the squared-error gradient carries a p(1 − p) factor that vanishes when the model is confidently wrong, so it barely learns from its worst mistakes. Cross-entropy's gradient is just p − y.</dd></dl>
        <dl className="lsn-qa"><dt>What does label smoothing do?</dt><dd>It replaces the one-hot target with 1 − ε on the true class plus ε spread over all classes, which stops the logits growing without bound and tends to improve calibration.</dd></dl>
        <dl className="lsn-qa"><dt>Class weights or focal loss for imbalance?</dt><dd>Weights fix a frequency imbalance and can hurt calibration; focal loss down-weights easy examples and is used when easy negatives dominate, as in object detection. They can be combined.</dd></dl>
        <dl className="lsn-qa"><dt>How is KL divergence related to cross-entropy?</dt><dd>Cross-entropy equals the entropy of the data plus KL. The entropy is fixed, so minimising cross-entropy minimises KL. KL is not symmetric.</dd></dl>
        <dl className="lsn-qa"><dt>How does triplet loss train embeddings?</dt><dd>It requires d(anchor, positive) + margin ≤ d(anchor, negative); violated triplets pull the positive in and push the negative out, so same-kind items cluster.</dd></dl>
      </>
    ),
    stage: at(12, <MetricMovie />),
    takeaway: 'Loss = what mistakes you consider worse.',
  },
];

export default function LossFunctionsLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
