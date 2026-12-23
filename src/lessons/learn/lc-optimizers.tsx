import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AdaGradMovie, AdamMovie, AdamWMovie, RmsPropMovie } from '../three/learn/OptMovies2';
import { MomentumMovie, NesterovMovie, NoiseMovie, SgdMovie } from '../three/learn/OptMovies';
import { ChooseMovie, FlatMovie, RaceMovie, SaddleMovie, ScheduleMovie } from '../three/learn/OptMovies3';
import {
  ADAM_W2, BATCH_G1, BETAS, BIAS, DECAY_RUNS, DECAY_STEPS, EFF, FULL_G1, HIT, LR_LIMIT, MOM_PEAK, NES_PEAK, NOISE_RUNS, PLATEAU, RUNS, SADDLE, SCHED_FIRST, SCHED_RUNS, SGD1, WELL_AT, WELL_LR, L0,
} from '../three/learn/optStoryData';

const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const hit = (k: keyof typeof HIT) => (HIT[k] < 0 ? 'more than 400' : String(HIT[k]));
const FLOW = ['SGD step', 'Mini-batches', 'Momentum', 'Nesterov', 'AdaGrad', 'RMSProp', 'Adam', 'AdamW', 'Schedules', 'The race', 'Saddles', 'Sharp vs flat', 'Choosing'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Optimizers flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const A = ADAM_W2[0], B2 = ADAM_W2[1];
const ef = EFF('ada'), er = EFF('rms');

const STEPS: LessonStep[] = [
  {
    title: 'SGD: slopes, times a learning rate, subtract',
    body: (
      <>
        <p className="lsn-definition">An <b>optimizer</b> is the rule that turns the slopes backpropagation computed into a change of every weight. The simplest one, stochastic gradient descent (SGD), steps straight against the slope; every other optimizer on this page is that rule with one repair added.</p>
        <p>{`Everything in this lesson runs on one loss surface: a long, narrow valley with two weights. Along w1 the floor is gentle, across w2 the walls are a hundred times steeper, and the formula is f = ½(w1² + 100·w2²). We start at (−4, 0.4), where the loss is ${L0}. For the basic idea of walking downhill, see the `}<a href="/docs/mathematics-for-ai/calculus-optimization">calculus and optimization lesson</a>{`; here we only need to follow one step with real numbers.`}</p>
        <p>{`At the start the slopes are (1·−4, 100·0.4) = (−4, 40). The step is the learning rate times the slope: 0.018 × (−4, 40) = (−0.072, 0.72). Subtract it and the weights become (−3.928, −0.32), and the loss falls from ${L0} to ${(SGD1.loss).toFixed(1)}. Look at where w2 went: it started at 0.4, and the step carried it past the floor to −0.32. The steep wall nearly throws the ball over the valley, while w1 barely moved.`}</p>
        <p>{`Repeat that and you get the picture: a zig-zag across the valley and a slow crawl along it, ${hit('sgd')} steps to get the loss under 0.01. The learning rate cannot simply be raised to fix this. The steep wall has curvature 100, and a step is only safe when the learning rate is below 2 ÷ 100 = ${LR_LIMIT}. At 0.0205 the zig-zag grows on every step and the loss explodes; at 0.004 nothing blows up but the ball hardly travels. One number has to serve both the wall and the floor.`}</p>
        <Tex block>{String.raw`w \leftarrow w - \alpha\,g`}</Tex>
      </>
    ),
    stage: at(0, <SgdMovie />),
    takeaway: 'One learning rate is capped by the steepest direction and crawls along the gentlest.',
  },
  {
    title: 'Mini-batches: a noisy but cheap slope',
    body: (
      <>
        <p>{`The slope used above came from the whole training set. With millions of examples that is far too slow, so each step uses the slope of a small batch instead. Take six examples, each with its own slope on w1 at the start (−0.6, −6.1, −2.8, −8.0, −1.8, −4.7); their average, the full gradient, is ${f2(FULL_G1)}. If a batch happens to contain only examples b and d, its average is (−6.1 + −8.0) ÷ 2 = ${f2(BATCH_G1)}, which is 76% too steep. A different batch would be off in another direction. The batch slope is right on average and wrong on any single step.`}</p>
        <p>{`On the valley this shows up as a jittery path. With one example per step the loss hovers around ${f2(NOISE_RUNS[0].tail)}, because every step carries fresh noise; the average loss over the last 40 steps falls to ${f2(NOISE_RUNS[1].tail)} with a batch of 4, ${f2(NOISE_RUNS[2].tail)} with 16 and ${f2(NOISE_RUNS[3].tail)} with 64. The noise in an average of B examples shrinks like 1/√B, so quadrupling the batch halves it. That is the whole trade: bigger batches are calmer but cost more per step, and the noise is not all bad, as the saddle and sharp-minimum scenes later show.`}</p>
      </>
    ),
    stage: at(1, <NoiseMovie />),
    takeaway: 'A batch gradient is right on average; its noise shrinks like 1/√batch.',
  },
  {
    title: 'Momentum: a ball that remembers',
    body: (
      <>
        <p>{`Momentum fixes the crawl by remembering. It keeps a velocity v, adds the new slope to 0.9 of the old velocity, and steps along v. Do two steps by hand with a learning rate of 0.01. Step 1: v starts at zero, so v = g = (−4, 40) and w becomes (−3.96, 0): the ball lands exactly on the floor of the wall. Step 2: the slope there is (−3.96, 0), and the velocity is 0.9 × (−4, 40) + (−3.96, 0) = (−7.56, 36), so w2 keeps going to −0.36 although its own slope was zero. That is momentum: the ball does not stop the instant the ground flattens.`}</p>
        <p>{`Across the valley this is a brake, because the slope flips sign every step and the velocity cancels. Along the valley the slope keeps its sign and the velocity builds, so the ball speeds up: ${hit('mom')} steps against ${hit('sgd')} for plain SGD. Like a real ball it overshoots, rolling ${f2(MOM_PEAK)} past the bottom of w1 before it comes back. The memory β sets how long it remembers: with β = 0 (no memory) it takes ${BETAS[0].run.hit} steps, with 0.5 it takes ${BETAS[1].run.hit}, with 0.9 it takes ${BETAS[2].run.hit}, and with 0.99 it rings for ${BETAS[3].run.hit}. Too little memory does not help, and too much overshoots for a long time.`}</p>
        <Tex block>{String.raw`v \leftarrow \beta v + g,\qquad w \leftarrow w - \alpha v`}</Tex>
      </>
    ),
    stage: at(2, <MomentumMovie />),
    takeaway: 'Velocity = 0.9 × old velocity + new slope; the ball speeds up along the valley and overshoots a little.',
  },
  {
    title: 'Nesterov: take the slope where you are about to be',
    body: (
      <>
        <p>{`Nesterov momentum changes one thing: it measures the slope not where the ball stands but at the point the velocity is about to carry it to. Repeat step 2 from the momentum example. The ball stands at (−3.96, 0) with v = (−4, 40). Plain momentum reads the slope here, (−3.96, 0), which says nothing about the wall ahead. Nesterov first looks ahead to (−3.96, 0) − 0.01 × 0.9 × (−4, 40) = (−3.924, −0.36) and reads the slope there: (−3.924, −36). That slope points back up the wall, so the new velocity is 0.9 × (−4, 40) + (−3.924, −36) = (−7.524, 0), and w2 stays at 0 while momentum has already slid to −0.36.`}</p>
        <p>{`So the look-ahead sees the wall coming and brakes one step early. On the valley the overshoot along w1 falls from ${f2(MOM_PEAK)} to ${f2(NES_PEAK)}, and the loss is under 0.01 after ${hit('nes')} steps instead of ${hit('mom')}. The cost per step is identical, because the slope is still computed once.`}</p>
      </>
    ),
    stage: at(3, <NesterovMovie />),
    takeaway: 'Nesterov reads the slope at the look-ahead point, so it brakes before the wall.',
  },
  {
    title: 'AdaGrad: a separate learning rate for every weight',
    body: (
      <>
        <p>{`Momentum still uses one learning rate for both weights. AdaGrad gives each weight its own, by dividing the step by the square root of everything that weight has seen: G is the running sum of g². Step 1 at lr = 1: g = (−4, 40), G = (16, 1600), and g ÷ √G = (−4 ÷ 4, 40 ÷ 40) = (−1, 1). Both weights move by exactly 1, even though one slope is ten times the other. Step 2: g = (−3, −60), G = (16 + 9, 1600 + 3600) = (25, 5200), √G = (5, 72.1), and the step is (−0.6, −0.83).`}</p>
        <p>{`The steep weight gets a small rate (${f3(ef[0][1])} at the start) and the gentle one a larger rate (${f3(ef[0][0])}), so one learning rate now serves both: ${hit('ada')} steps. The catch is in the last scene. G only ever grows, so each weight's rate only shrinks: by step 160 they have fallen to ${f3(ef[159][0])} and ${f3(ef[159][1])}. AdaGrad suits problems where training is short or features are rare, and it is a poor fit when a long run needs steady progress.`}</p>
      </>
    ),
    stage: at(4, <AdaGradMovie />),
    takeaway: 'Divide each weight\'s step by √(sum of its past g²): per-weight rates, but they only shrink.',
  },
  {
    title: 'RMSProp: the same idea, with forgetting',
    body: (
      <>
        <p>{`RMSProp replaces the ever-growing sum with a moving average, v = 0.9·v + 0.1·g². One step by hand with lr = 0.03: g = (−4, 40), so v = 0.1 × (16, 1600) = (1.6, 160), √v = (1.26, 12.65), and the step is 0.03 × g ÷ √v = (−0.095, 0.095). Again both weights move by the same amount, whatever their slopes.`}</p>
        <p>{`The difference from AdaGrad appears over time. Old gradients fade out of the average, so when the ball nears the floor and the gradients shrink, the rate climbs back: the steep weight's rate is ${f3(ef[159][1])} for AdaGrad at step 160 but ${f3(er[159][1])} for RMSProp. The price is that every step is about one learning rate long, whatever the slope: 0.03 per step along w1 makes the crawl slow here (loss ${f3(RUNS.rms.loss[80])} at step 80, under 0.01 only at step ${hit('rms')}), and near the floor the ball keeps jittering by about 0.03 instead of settling, unless the rate is lowered.`}</p>
      </>
    ),
    stage: at(5, <RmsPropMovie />),
    takeaway: 'RMSProp = AdaGrad with a moving average: rates can recover, steps stay about lr long.',
  },
  {
    title: 'Adam: momentum, RMSProp and a bias fix',
    body: (
      <>
        <p>{`Adam keeps both: m is a moving average of the slope (momentum), v a moving average of the squared slope (RMSProp). Here is one update of w2 = 0.4 with lr = 0.3. The slope is g = 100 × 0.4 = ${A.g}. Then m = 0.9 × 0 + 0.1 × 40 = ${A.m.toFixed(1)}, and v = 0.999 × 0 + 0.001 × 40² = ${A.s.toFixed(1)}. Both started at zero, so both are far too small. Adam corrects this by dividing by what a full-memory average would hold: m̂ = 4 ÷ (1 − 0.9) = ${A.mh.toFixed(0)} and v̂ = 1.6 ÷ (1 − 0.999) = ${A.sh.toFixed(0)}. The step is 0.3 × 40 ÷ √1600 = ${A.step.toFixed(1)}, so w2 goes from 0.4 to ${A.w.toFixed(1)}.`}</p>
        <p>{`Without the correction the step would be 0.3 × 4 ÷ √1.6 = ${(0.3 * A.m / Math.sqrt(A.s)).toFixed(2)}, three times too big: the weight would jump to −0.55. The last scene shows this for a constant gradient of 2: the uncorrected ratio is ${BIAS[0].raw.toFixed(2)} at step 1 and ${BIAS[9].raw.toFixed(2)} at step 10, instead of 1, while the corrected value is exactly 1 from step 1. Step 2 of the same example is g = ${B2.g.toFixed(0)}, m = ${B2.m.toFixed(2)}, v = ${B2.s.toFixed(3)}, step ${B2.step.toFixed(3)}. On the valley Adam gets under 0.01 in ${hit('adam')} steps, with a single learning rate for both weights.`}</p>
        <Tex block>{String.raw`\theta \leftarrow \theta - \alpha\,\frac{\hat m}{\sqrt{\hat v}+\epsilon},\qquad \hat m=\frac{m}{1-\beta_1^t},\ \hat v=\frac{v}{1-\beta_2^t}`}</Tex>
      </>
    ),
    stage: at(6, <AdamMovie />),
    takeaway: 'Adam = momentum + RMSProp, with m and v divided by 1 − βᵗ so the early steps are the right size.',
  },
  {
    title: 'AdamW: weight decay done outside the adaptive step',
    body: (
      <>
        <p>{`Weight decay pulls every weight a little towards zero, and the usual way to add it is L2: put λθ into the gradient. In plain SGD that is harmless. Inside Adam, the gradient is divided by √v̂, so the pull is divided too. Take three weights, each equal to 1, with typical gradient sizes 0.01, 1 and 100, and λ = 0.1. The pull λθ is 0.1 for all of them. Divided by √v̂ it becomes 0.1 ÷ 0.01 = 10 for the first, 0.1 for the second and 0.1 ÷ 100 = 0.001 for the third. With lr = 0.01 the first weight loses 0.1 per step and the last loses 0.00001: a 10,000-fold difference.`}</p>
        <p>{`AdamW applies the decay after the adaptive step: θ ← θ − lr·(m̂/√v̂ + λθ). The pull stays 0.1 and every weight shrinks by lr × 0.1 = 0.001 per step. Over ${DECAY_STEPS} steps the Adam + L2 weights end at ${f3(DECAY_RUNS[0].l2[DECAY_STEPS])}, ${f3(DECAY_RUNS[1].l2[DECAY_STEPS])} and ${f3(DECAY_RUNS[2].l2[DECAY_STEPS])} (the quiet weight is wiped out, the loud one is not decayed at all), while all three AdamW weights end at ${f3(DECAY_RUNS[0].adamw[DECAY_STEPS])}. That uniform shrink is why AdamW is the default for transformers.`}</p>
        <p>Newer optimizers keep this skeleton and change a part of it. Lion keeps only the sign of the momentum, which halves the optimizer memory. 8-bit Adam stores m and v in 8 bits. LAMB rescales each layer's update, which keeps very large batches stable. Shampoo and SOAP replace the per-weight divisor with a per-layer matrix. Muon rebalances the momentum of each weight matrix so that all its directions move equally.</p>
      </>
    ),
    stage: at(7, <AdamWMovie />),
    takeaway: 'Adam(weight_decay) divides the decay by √v̂; AdamW shrinks every weight by the same factor.',
  },
  {
    title: 'Learning-rate schedules: warmup, cosine, step',
    body: (
      <>
        <p>{`The learning rate does not have to be constant. A schedule multiplies a peak rate by a number that depends on the step. Warmup climbs from zero: at step 6 of a 12-step warmup the multiplier is 6 ÷ 12 = 0.50. Cosine decay slides down smoothly: at step 60 of 120 it is ½ × (1 + cos(π × 60 ÷ 120)) = 0.50. Step decay holds the rate and cuts it ×0.1 at fixed steps: at step 70, with one drop at 60 behind us, the multiplier is 0.10, and after the drop at 90 it is 0.01.`}</p>
        <p>{`The loss curves use noisy mini-batches, which is when schedules matter. With a constant rate the noise keeps the loss around ${f3(SCHED_RUNS[0].floor)} (average of the last 20 steps). Cosine decay shrinks the steps as it goes and ends at ${f3(SCHED_RUNS[2].floor)}; warmup plus cosine at ${f3(SCHED_RUNS[1].floor)}; step decay, whose last stretch is 100 times smaller than the peak, at ${f3(SCHED_RUNS[3].floor)}. Warmup earns its place at the start: the biggest move in the first five steps is ${f2(SCHED_FIRST[1].big)} with warmup and ${f2(SCHED_FIRST[0].big)} without, which matters because Adam's v̂ is built from only a handful of gradients at that point and is not yet trustworthy.`}</p>
      </>
    ),
    stage: at(8, <ScheduleMovie />),
    takeaway: 'Warm up so the first steps are small, decay so the noise settles at the end.',
  },
  {
    title: 'The race on one valley',
    body: (
      <>
        <p>{`Put the six on the same start and watch the first step: from (−4, 0.4) with slope (−4, 40), SGD moves (0.072, −0.72), momentum (0.04, −0.4), AdaGrad (1, −1), RMSProp (0.095, −0.095) and Adam (0.3, −0.3). The three adaptive rules take equal-sized steps on both weights, which is exactly what the valley needs.`}</p>
        <p>{`Over the whole run the loss is under 0.01 after ${hit('sgd')} steps for SGD, ${hit('mom')} for momentum, ${hit('nes')} for Nesterov, ${hit('ada')} for AdaGrad, ${hit('rms')} for RMSProp and ${hit('adam')} for Adam. Each used a sensible learning rate for its own rule, so the comparison is fair for this valley and no more. On a valley whose directions do not line up with the weights, or with noisy gradients, the order can change; that is why the guide at the end is a list of situations and not a ranking.`}</p>
      </>
    ),
    stage: at(9, <RaceMovie />),
    takeaway: 'On this valley momentum and Adam beat plain SGD by 3 to 8 times; RMSProp at a fixed rate only chatters.',
  },
  {
    title: 'Saddle points and plateaus',
    body: (
      <>
        <p>{`Real losses have places where the slope is zero but there is no minimum. A saddle is the simplest: a hill in one direction, a valley in another. Take f = ½w1² − ½w2² + ¼w2⁴, whose saddle sits at (0, 0) and whose two floors sit at w2 = ±1. At the saddle the gradient is (w1, −w2 + w2³) = (0, 0), so the step is lr × 0 = 0 and exact gradient descent stays there for ever. Add a little batch noise, +0.05 on the second slope: w2 = 0 − 0.1 × 0.05 = −0.005. The next slope is +0.005, w2 becomes −0.0055, and every step the push grows by a factor 1.1. It is tiny for a long time and then the ball rolls off.`}</p>
        <p>{`With the same noise, SGD leaves the saddle after ${SADDLE[0].noisy!.loss.findIndex((l) => l < -0.2)} steps, momentum after ${SADDLE[1].noisy!.loss.findIndex((l) => l < -0.2)} and Adam after ${SADDLE[2].noisy!.loss.findIndex((l) => l < -0.2)}. The exact gradient never leaves. A plateau is the same story with a long flat stretch: starting at w = 4.5 on a curve that is almost flat, momentum needs ${PLATEAU[1].hit} steps to reach the well, Adam needs ${PLATEAU[2].hit} because it divides by the tiny gradient and so steps at full learning rate, and plain SGD has not arrived after 400.`}</p>
      </>
    ),
    stage: at(10, <SaddleMovie />),
    takeaway: 'Noise gives the first push off a saddle; momentum and Adam carry on across flat ground.',
  },
  {
    title: 'Sharp and flat minima',
    body: (
      <>
        <p>{`Two minima can have the same training loss and not be equally good. Here both have train loss 0.10, one sharp (width 0.12) and one flat (width 0.70). Now the test data is slightly different, which shifts the loss curve by 0.25. The sharp minimum is now off its own floor by 0.25, that is 2 widths: e^(−0.25²/(2·0.12²)) = 0.11, so its loss becomes 1 − 0.9 × 0.11 = ${f2(WELL_AT.sharp.test)}. The flat minimum is off by a third of a width: e^(−0.25²/(2·0.7²)) = 0.94, loss 1 − 0.9 × 0.94 = ${f2(WELL_AT.flat.test)}. Sharp loses ${f2(WELL_AT.sharp.test - WELL_AT.sharp.train)}, flat only ${f2(WELL_AT.flat.test - WELL_AT.flat.train)}.`}</p>
        <p>{`The optimizer has a say in which one it ends in. The sharp well has curvature 0.9 ÷ 0.12² = ${WELL_AT.sharp.curv.toFixed(1)}, so gradient descent can settle there only with a learning rate below 2 ÷ ${WELL_AT.sharp.curv.toFixed(1)} = ${f3(WELL_LR[0].limit)}. At 0.02 the weight settles at −1; at 0.05 it jumps between ${WELL_LR[1].path[58].toFixed(2)} and ${WELL_LR[1].path[59].toFixed(2)} for ever and never settles. The flat well's limit is ${(2 / WELL_AT.flat.curv).toFixed(2)}. Large learning rates and noisy small batches both make sharp wells hard to stay in, which is one reason they are linked to better generalisation, though that link is an observation and not a guarantee.`}</p>
      </>
    ),
    stage: at(11, <FlatMovie />),
    takeaway: 'A flat minimum survives a shift in the data; a sharp one is also hard to settle in with a big step.',
  },
  {
    title: 'Choosing an optimizer',
    body: (
      <>
        <p>{`Read the guide as situations, with the number from this lesson that backs each. If the problem is smooth and you have time to tune, SGD with momentum 0.9 got there in ${hit('mom')} steps against ${hit('sgd')} for plain SGD. If the weights live on very different scales, Adam or AdamW moves both with one learning rate. Rare features, where some weights see a gradient only occasionally, call for AdaGrad or Adam, because a rarely updated weight keeps a large rate. A noisy, drifting target, as in reinforcement learning, suits RMSProp or Adam, which forget old gradients.`}</p>
        <p>{`For transformers and large language models the default is AdamW with warmup and a cosine decay: on the noisy run that recipe ends at ${f3(SCHED_RUNS[1].floor)} against ${f3(SCHED_RUNS[0].floor)} for a constant rate. Image classifiers tuned for the last point of accuracy still often use SGD with momentum and a long schedule.`}</p>
      </>
    ),
    stage: at(12, <ChooseMovie />),
    takeaway: 'Default: AdamW with warmup and a decaying learning rate.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does plain gradient descent struggle in a narrow valley?</dt><dd>One learning rate has to stay below 2 ÷ curvature of the steepest direction (here 2 ÷ 100 = 0.02), which leaves the gentle direction crawling.</dd></dl>
        <dl className="lsn-qa"><dt>Walk through one momentum step.</dt><dd>v = 0.9·v + g, then w = w − lr·v. With v = (−4, 40) and g = (−3.96, 0): v = (−7.56, 36).</dd></dl>
        <dl className="lsn-qa"><dt>How does Nesterov differ from momentum?</dt><dd>It computes the slope at w − lr·β·v, the look-ahead point, so it sees the wall coming and corrects one step earlier.</dd></dl>
        <dl className="lsn-qa"><dt>AdaGrad versus RMSProp?</dt><dd>AdaGrad sums g² for ever, so the rates only shrink; RMSProp uses a moving average, so they can recover.</dd></dl>
        <dl className="lsn-qa"><dt>Why does Adam need bias correction?</dt><dd>m and v start at 0, so early they are too small. At t = 1 with g = 40, m = 4 and v = 1.6, and the raw step is 3 times too big; dividing by 1 − βᵗ gives m̂ = 40, v̂ = 1600 and a step of exactly lr.</dd></dl>
        <dl className="lsn-qa"><dt>Adam with weight_decay versus AdamW?</dt><dd>The first puts λθ into the gradient, where √v̂ divides it, so decay depends on gradient size (10,000 times apart in the example); AdamW decays every weight by the same lr·λ.</dd></dl>
        <dl className="lsn-qa"><dt>What does warmup do?</dt><dd>It keeps the first steps small while Adam's v̂ is still based on a few gradients.</dd></dl>
        <dl className="lsn-qa"><dt>Why can noise help?</dt><dd>On a saddle the exact gradient is zero and gives no direction; noise supplies the first push, and the push grows each step.</dd></dl>
      </>
    ),
    stage: at(12, <ChooseMovie />),
    takeaway: 'Know one worked update for each optimizer, and what it repairs.',
  },
];

export default function OptimizersLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
