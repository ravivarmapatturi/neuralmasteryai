import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DepthMovie, SymMovie, VarMovie } from '../three/learn/InitMovies';
import { AugMovie, DropoutMovie, EarlyMovie, L1Movie, L2Movie } from '../three/learn/RegMovies';
import { SchedMovie, WarmupMovie } from '../three/learn/SchedMovies';
import {
  DROP20, DROP4, SCHED_HAND, SYM_HAND, WARM_HAND, getAug, getEarly, getFit, getSpread, getSums, getSym,
} from '../three/learn/initRegStoryData';

const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const sci = (v: number) => v.toExponential(1);
const FLOW = ['Equal start', 'Sum of products', 'Fifty layers', 'L2 decay', 'L1 sparsity', 'Dropout', 'Augmentation', 'Early stopping', 'Schedules', 'Warmup', 'Interview check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Initialization, regularization and schedules flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why the starting weights cannot all be equal',
    body: (
      <>
        <p className="lsn-definition">Before training, every weight needs a value. That starting choice, plus what we do to stop the network memorising and how we change the step size, decides whether training works at all. This lesson takes them in order on one running network.</p>
        <p>{`Start with the simplest wrong choice: every weight 0.5. A tiny layer has two hidden units and the input is (1, 2). Each unit computes 0.5·1 + 0.5·2 = ${f2(SYM_HAND.h)}, so both give the same number, the output is ${f2(SYM_HAND.yhat)}, the target is 2 and the error is ${f2(SYM_HAND.e)}. The push on each output weight is error × activation = ${f2(SYM_HAND.gOut)}, identical for both. The update moves both to ${SYM_HAND.wOut} and both input weights to (${SYM_HAND.wIn[0]}, ${SYM_HAND.wIn[1]}). They are still equal.`}</p>
        <p>{`That never stops. Train 300 steps and the two units stay a distance ${getSym().equal.dist[300].toFixed(1)} apart, so they are one unit written twice, and the loss stalls at ${f3(getSym().equal.loss[300])}. Start them randomly different and the distance grows to ${f2(getSym().random.dist[300])} while the loss reaches ${f3(getSym().random.loss[300])}. Random values break the tie; the next step is how big they should be.`}</p>
      </>
    ),
    stage: at(0, <SymMovie />),
    takeaway: 'Equal weights get equal gradients forever; random weights break the tie.',
  },
  {
    title: 'How big? The variance of a sum of products',
    body: (
      <>
        <p>{`A unit computes z = w₁x₁ + … + wₙxₙ. Take n = 4, with each x of variance 1 and each w of variance 0.25. One product w·x has variance 0.25 × 1 = 0.25. The four products are independent, so their variances add: 4 × 0.25 = 1.00. That is the whole rule: the variance of z is n × Var(w) × Var(x).`}</p>
        <Tex block>{String.raw`\operatorname{Var}(z) = n\,\operatorname{Var}(w)\,\operatorname{Var}(x)`}</Tex>
        <p>{`Draw 3000 sums for three choices. With Var(w) = 0.01 the spread of z is ${f2(getSums()[0].std)}; with 1/n = 0.25 it is ${f2(getSums()[1].std)}, the same as the input; with 1 it is ${f2(getSums()[2].std)}. Every layer repeats this multiplication, so the choice n·Var(w) = 1 is the one that holds the size steady. ReLU adds a second fact: it zeroes the negative half, which halves the average square (from 1.03 to 0.53 measured), so for ReLU we double the variance to 2/n.`}</p>
      </>
    ),
    stage: at(1, <VarMovie />),
    takeaway: 'Var(z) = n·Var(w)·Var(x): pick Var(w) = 1/n, or 2/n for ReLU.',
  },
  {
    title: 'Fifty layers: too small, too large, Xavier, He',
    body: (
      <>
        <p>{`Stack the rule 50 times on a 32-wide network. With weights of standard deviation 0.01, each ReLU layer multiplies the variance by 32 × 0.0001 ÷ 2 = 0.0016, so the signal shrinks by √0.0016 = 0.04 per layer: 1 → 0.04 → 0.0016 and so on. Fifty layers later it is ${sci(getSpread().relu.small[49])}. With 0.3 it grows instead and ends at ${sci(getSpread().relu.large[49])}.`}</p>
        <p>{`Xavier (variance 1/n, made for tanh and sigmoid) keeps tanh near ${f2(getSpread().tanh.xavier[49])} but a ReLU network loses half the variance each layer and fades to ${sci(getSpread().relu.xavier[49])}. He (variance 2/n) cancels exactly that half and the ReLU signal stays near ${f2(getSpread().relu.he[0])} for the first layers. Switch to tanh to see the large start stuck against ±1 instead of exploding. Biases start at zero.`}</p>
        <Tex block>{String.raw`\text{Xavier: } \operatorname{Var}(w)=\tfrac{1}{n}\qquad \text{He: } \operatorname{Var}(w)=\tfrac{2}{n}`}</Tex>
      </>
    ),
    stage: at(2, <DepthMovie />),
    takeaway: 'Xavier for tanh, He for ReLU; the factor per layer is raised to the 50th power.',
  },
  {
    title: 'L2 weight decay: shrink every weight a little each step',
    body: (
      <>
        <p>{`Now the network can learn, but with many weights it can also memorise. Take one weight, w = 2.0, whose data gradient is 0.5. With step size 0.5 and decay strength 0.2 the update is w − 0.5·(0.5 + 0.2·2.0) = 2.0 − 0.25 − 0.20 = 1.55. The data pulled it down by 0.25 and the decay pulled it down a further 0.20. Written another way, w ← w·(1 − 0.5·0.2) − 0.25: every step first multiplies the weight by 0.90.`}</p>
        <p>{`With no data gradient the weight is 2 × 0.9ᵗ: 1.00 after seven steps, 0.46 after fourteen. So only weights the data keeps asking for survive. On a ten-weight model trained from 14 examples, plain training reaches a test loss of ${f2(getFit().none.test)} while L2 reaches ${f2(getFit().l2.test)}, even though its training loss is worse (${f2(getFit().l2.train)} against ${f2(getFit().none.train)}). With Adam use the decoupled version, AdamW.`}</p>
        <Tex block>{String.raw`w \leftarrow w - \eta\,(g + \lambda w)`}</Tex>
      </>
    ),
    stage: at(3, <L2Movie />),
    takeaway: 'L2 multiplies every weight by (1 − ηλ) each step.',
  },
  {
    title: 'L1: subtract a fixed amount, so small weights hit zero',
    body: (
      <>
        <p>{`L1 cuts a fixed amount from each weight instead of a share. With step 0.5 and strength 0.2 the cut is 0.5 × 0.2 = 0.10. The weight 0.80 first takes its data step to 0.65, then the cut gives 0.55. The weight 0.08 goes to 0.055 and the cut would take it to −0.045, which would cross zero, so it stops at 0. A fixed cut cannot ever finish off a weight that is only shrunk by a share, which is why L2 never produces exact zeros.`}</p>
        <p>{`On the same ten-weight problem only three weights matter. L1 leaves ${getFit().l1.w.filter((v) => v !== 0).length} non-zero weights (L2 leaves all ten small but non-zero) and a test loss of ${f2(getFit().l1.test)} against ${f2(getFit().none.test)} for plain training. Use it when you want the model to pick its own features.`}</p>
      </>
    ),
    stage: at(4, <L1Movie />),
    takeaway: 'L1 removes a fixed amount, so useless weights become exactly zero.',
  },
  {
    title: 'Dropout: train a different thinner network every step',
    body: (
      <>
        <p>{`Take four activations h = (0.8, 0.5, 1.2, 0.3) and next-layer weights w = (0.5, −1, 0.25, 2). Without dropout z = 0.40 − 0.50 + 0.30 + 0.60 = ${f2(DROP4.full)}. Now draw a mask with p = 0.5 that keeps units 1 and 3. Survivors are divided by (1 − p) = 0.5, so 0.8 becomes 1.6 and 1.2 becomes 2.4, and z = 1.6 × 0.5 + 2.4 × 0.25 = 1.40. A different mask, keeping units 2 and 4, gives ${f2(DROP4.outs[10])}. One pass is noisy.`}</p>
        <p>{`Now try all 16 masks. Their outputs differ, but their average is exactly ${f2(DROP4.avg)}, the output of the full network. That is why the 1/(1 − p) factor is there and why nothing is changed at test time: the full network is the average of all the thinned networks that share its weights. With 20 units and 10,000 random masks the average comes to ${DROP20.avg.toFixed(2)} against the exact ${DROP20.exact.toFixed(2)}.`}</p>
      </>
    ),
    stage: at(5, <DropoutMovie />),
    takeaway: 'Drop, rescale by 1/(1−p); the average over masks is the full network.',
  },
  {
    title: 'Data augmentation: more inputs for the same label',
    body: (
      <>
        <p>{`A 5×5 picture of the letter L stays an L if you shift it one pixel right, mirror it, or both. Each pixel just moves: shifting right turns column c into c + 1, mirroring turns column c into 4 − c. One labelled example has become four different inputs, so each epoch the network sees a slightly different picture and cannot memorise exact pixels.`}</p>
        <p>{`The same idea shown on a curve. Ten noisy points fitted with a degree-9 polynomial wiggle wildly between them (error ${f2(getAug().errPlain)} against the true curve). Add four nudged copies of each point with the same label and the fit calms down to an error of ${f3(getAug().errAug)}. Crops, flips, colour jitter and mixup are all this move: change the input in a way that cannot change the answer.`}</p>
      </>
    ),
    stage: at(6, <AugMovie />),
    takeaway: 'Change the input in a way that keeps the label; the network sees more variety.',
  },
  {
    title: 'Early stopping, and a pointer to label smoothing',
    body: (
      <>
        <p>{`Watch the loss on data the model is not trained on. Here the lowest validation loss is ${f3(getEarly().bestVal)} at epoch ${getEarly().best}. At epoch ${getEarly().best + 1} it is already higher, so we count one epoch without improvement, and keep counting. With patience 30, at epoch ${getEarly().best + 30} the count reaches 30 and we stop and restore the weights from epoch ${getEarly().best}. If we had kept going to epoch 400, the validation loss would be ${f3(getEarly().lastVal)} while the training loss kept falling.`}</p>
        <p>{`One more regulariser lives in the loss rather than in the weights: label smoothing, which stops the network being asked for absolute certainty. It is worked in full in the `}<a href="/lessons/lc-loss-functions">loss functions lesson</a>.</p>
      </>
    ),
    stage: at(7, <EarlyMovie />),
    takeaway: 'Stop when validation has not improved for the patience count; keep the best weights.',
  },
  {
    title: 'Learning-rate schedules: five ways to move the step size',
    body: (
      <>
        <p>{`A schedule gives the learning rate for each step. Read one value by hand: warmup for 10 steps up to a peak of 0.1, then half a cosine to zero over 100. At step 4 we are warming, 0.1 × 5/10 = ${f2(SCHED_HAND.early)}. At step 55 progress is (55 − 10)/90 = 0.5, cos(π × 0.5) = 0, so the rate is 0.5 × 0.1 × (1 + 0) = ${f2(SCHED_HAND.lr)}: half the peak at the halfway point.`}</p>
        <p>The other four: constant never changes; step decay multiplies by 0.1 at steps 50 and 75; plain cosine starts at the peak; one-cycle climbs to the peak over the first 30% and then glides to nearly zero. The loss scene trains the same noisy model under each. A constant rate stays noisy at the bottom, while the decaying schedules settle, because small late steps stop the noise from kicking the weights around.</p>
        <p>The optimizer these steps feed is in the <a href="/lessons/lc-optimizers">optimizers lesson</a>, and the wider training loop in <a href="/lessons/lc-training-deep-networks">training deep networks</a>.</p>
      </>
    ),
    stage: at(8, <SchedMovie />),
    takeaway: 'High early to explore, low late to settle.',
  },
  {
    title: 'Why warmup: big early steps on a sharp loss',
    body: (
      <>
        <p>{`Early in training the loss is very sharp. Model that with a curvature h = ${WARM_HAND.h0} at the start, falling toward 2. A step with learning rate lr multiplies the distance from the minimum by 1 − lr × h. With the full rate 0.15 that is 1 − 0.15 × 20 = ${f2(WARM_HAND.factor)}: the distance doubles and flips sign every step. With a warmup rate of 0.00375 it is ${f2(WARM_HAND.small)}, so it shrinks.`}</p>
        <p>The rule is stable only while lr × h stays below 2. The black curve is h, the red line is the most the full rate can take (13.3), and h sits above it for the first 14 steps, so the full rate blows up before the loss relaxes. The warmup limit starts far above h and always stays above it, so the weights never get thrown away. That is all warmup is: wait for the landscape to calm down, then raise the rate.</p>
      </>
    ),
    stage: at(9, <WarmupMovie />),
    takeaway: 'Stable needs lr·h < 2; early h is large, so start with a small lr.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why not initialise every weight to zero (or to the same number)?</dt><dd>Every hidden unit then computes the same value and receives the same gradient, so they stay identical for ever and a layer of 100 units behaves as one unit. Random values break that symmetry.</dd></dl>
        <dl className="lsn-qa"><dt>Where does Var(w) = 1/n come from?</dt><dd>{`z is a sum of n independent products, so Var(z) = n·Var(w)·Var(x). To keep Var(z) equal to Var(x) we need n·Var(w) = 1. For ReLU, half the activations are zeroed and the second moment halves, so use 2/n (He).`}</dd></dl>
        <dl className="lsn-qa"><dt>Xavier or He?</dt><dd>Xavier for tanh and sigmoid, which are roughly linear near 0; He for ReLU and its relatives. In 50 ReLU layers He keeps the signal near 1 while Xavier fades.</dd></dl>
        <dl className="lsn-qa"><dt>How do L1 and L2 differ?</dt><dd>L2 subtracts a share of the weight (multiplies by 1 − ηλ), so weights get small but stay non-zero. L1 subtracts a fixed amount and clips at zero, so unhelpful weights become exactly zero.</dd></dl>
        <dl className="lsn-qa"><dt>Why divide by 1 − p in dropout?</dt><dd>It keeps the expected value of each unit unchanged. Over all masks the average output equals the full network, so at inference we use every unit with no change.</dd></dl>
        <dl className="lsn-qa"><dt>What does early stopping need?</dt><dd>A held-out validation set, a patience count, and a saved copy of the best weights to restore. It acts like a regulariser because it limits how far the weights travel.</dd></dl>
        <dl className="lsn-qa"><dt>Why warm up the learning rate?</dt><dd>Early on the loss is sharp, so a full-size step overshoots and can diverge (stable only when lr × curvature &lt; 2). A short ramp gives the loss time to flatten, and with Adam it also lets the second-moment estimates settle.</dd></dl>
      </>
    ),
    stage: at(10, <SchedMovie />),
    takeaway: 'Start random with the right scale, regularise, then schedule.',
  },
];

export default function InitRegSchedLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
