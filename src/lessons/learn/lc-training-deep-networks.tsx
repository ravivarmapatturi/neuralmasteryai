import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { GradMovie, HistMovie, BnMovie, LoopMovie } from '../three/learn/TrainMovies';
import { BatchMovie, ClipMovie, LrFindMovie, NormMovie, ResMovie } from '../three/learn/TrainMovies2';
import { AccumMovie, DebugMovie, EarlyMovie, FitMovie, MixedMovie } from '../three/learn/TrainMovies3';
import {
  ACC, BATCHRUN, HIST, LRRUNS, BN, BNRUN, CHAIN, CLIP, CLIPRUN, DBG, DLS, EARLY, FIT, GRAD, LN2, LOOP, LRF, MPH, NOISE, RES, RES_HAND, STEPS_PER_EPOCH, BSTAT, RUN, f2, f3, mpCount, pc, sci,
} from '../three/learn/trainStoryData';

const FLOW = ['Training loop', 'Gradients per layer', 'Histograms', 'Batch norm', 'Layer vs batch norm', 'Residuals', 'Clipping', 'LR finder', 'Batch size', 'Train vs val', 'Early stopping', 'Mixed precision', 'Accumulation', 'Debugging'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Training deep networks flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const sig = GRAD.sigmoid.layer[0], c0 = mpCount(1), c20 = mpCount(2 ** 20);

const STEPS: LessonStep[] = [
  {
    title: 'A training run is one small loop, repeated',
    body: (
      <>
        <p className="lsn-definition">Training a deep network means running one loop thousands of times: take a <b>batch</b> of examples, run the <b>forward</b> pass, measure the <b>loss</b>, run the <b>backward</b> pass to get gradients, and take a <b>step</b> that nudges every weight downhill. Everything else in this lesson is a way to keep that loop healthy when the network is deep.</p>
        <p>{`One network runs through the whole lesson: six layers, eight neurons wide, learning to separate two curved bands of points (the "two moons" problem), with 400 training points. Look at a single lap with four of those points. The model gives them probabilities ${LOOP.p.map(f2).join(', ')}; the labels are 1, 0, 1, 0. The cost of each is the minus-log of the probability it gave the truth: ${LOOP.li.map(f2).join(', ')}, and their mean, ${f3(LOOP.loss)}, is the loss. Backpropagation then says that the last layer's first weight, currently ${LOOP.w}, has a gradient of ${LOOP.g}. With a learning rate of 0.1 the step is 0.1 × ${LOOP.g} = ${(0.1 * LOOP.g).toFixed(4)} and the weight becomes ${LOOP.wNew.toFixed(4)}.`}</p>
        <p>{`That is the entire mechanism. Using 32 points per lap, one pass over all 400 points takes ${STEPS_PER_EPOCH} laps and is called an epoch. The curve you see after 200 laps is just this lap repeated and the smoothed loss falls from about ${f2(RUN.smooth[0])} to ${f2(RUN.smooth[199])}. For how the step itself is chosen (momentum, Adam) see the `}<a href="/docs/deep-learning/optimizers">optimizers lesson</a>{`; for how the loss is chosen, the `}<a href="/docs/deep-learning/loss-functions">loss functions lesson</a>{`.`}</p>
      </>
    ),
    stage: at(0, <LoopMovie />),
    takeaway: 'One lap = batch, forward, loss, backward, step; an epoch is many laps.',
  },
  {
    title: 'Vanishing and exploding gradients, layer by layer',
    body: (
      <>
        <p>{`Depth makes the backward pass a long chain of multiplications. Take our six-layer network with sigmoid neurons at the very start of training. The gradient reaching the last layer is ${sci(CHAIN[0].g)}. One layer further back it is ${sci(CHAIN[1].g)}, about a fifth of that (the sigmoid's slope is at most 0.25, and that factor is paid at every layer). Five layers later the first layer receives ${sci(CHAIN[5].g)}, about ${Math.round(CHAIN[0].g / CHAIN[5].g).toLocaleString('en-US')} times less than the top. Early layers get almost no signal, so they barely learn.`}</p>
        <p>{`Put three networks side by side and the whole family appears. The sigmoid one fades from ${sci(sig[5])} to ${sci(sig[0])}; it trains for 120 steps and is still at ${pc(GRAD.sigmoid.acc)} accuracy, a coin flip. A ReLU network with He initialization keeps every layer between ${sci(Math.min(...GRAD.healthy.layer[0]))} and ${sci(Math.max(...GRAD.healthy.layer[0]))}, and it learns. The same ReLU network with weights 2.2 times too big has gradients up to ${sci(Math.max(...GRAD.explode.layer[0]))}, hundreds of times larger, and only survives with a learning rate fifty times smaller. Watching them through training shows the pattern does not heal by itself.`}</p>
        <p>The fixes for the weights and the neuron live in their own lessons: <a href="/docs/deep-learning/initialization-regularization-scheduling">initialization</a> and <a href="/docs/deep-learning/activation-functions">activation functions</a>. The rest of this lesson is what you add when those are not enough.</p>
      </>
    ),
    stage: at(1, <GradMovie />),
    takeaway: 'Each layer multiplies the gradient: below 1 it vanishes, above 1 it explodes.',
  },
  {
    title: 'Watching the layers: activation and gradient histograms',
    body: (
      <>
        <p>{`Before trusting a network, look inside it. A histogram is nothing more than counting. Take eight neurons of one layer with pre-activations −2.1, −0.6, 0.2, 0.9, 1.4, −0.1, 2.6, 0.5; tanh squashes them to −0.97, −0.54, 0.20, 0.72, 0.89, −0.10, 0.99, 0.46; sorting those into five bins of width 0.4 gives the counts 1, 1, 2, 1, 3. Do that for every layer and you have a picture of what each layer is saying.`}</p>
        <p>{`Now compare three starts of the same six-layer tanh network. When the weights are too small, every layer's outputs crowd around zero (by the third layer all of them sit in the two middle bins), the gradients are around ${sci(HIST.small.snaps[0].ln[0])} to ${sci(HIST.small.snaps[0].ln[4])}, and after 120 steps the net is still at ${pc(HIST.small.acc)} accuracy. When they are too big, about seven neurons in ten slam into −1 or +1, where tanh is flat, and the gradient sizes become uneven from layer to layer (${sci(HIST.big.snaps[0].ln[0])} at the first layer, ${sci(HIST.big.snaps[0].ln[5])} at the top); the net limps to ${pc(HIST.big.acc)}. At the right scale the outputs spread across the range in every layer, the gradients are of the same order, and the net reaches ${pc(HIST.good.acc)}. The histograms are also a live monitor: if you log them every few hundred steps, a layer that drifts to the walls or collapses to a spike at zero tells you where the trouble began.`}</p>
      </>
    ),
    stage: at(2, <HistMovie />),
    takeaway: 'Healthy layers are spread out and similar; spikes at 0 or at the walls are warnings.',
  },
  {
    title: 'Batch normalization, worked on one mini-batch',
    body: (
      <>
        <p>{`Instead of hoping the numbers stay well-scaled, batch norm forces them to. Take one feature in one layer and a mini-batch of four examples that give it the values ${BN.dev.map((d) => (d + BN.m).toFixed(1)).join(', ')}. Their mean is ${BN.m.toFixed(3)}; the variance (the mean of the squared distances from that mean) is ${f3(BN.v)}, so the standard deviation is ${f3(BN.sd)}. Subtract the mean and divide by it: ${BN.zh.map((v) => v.toFixed(2)).join(', ')}. The four numbers are now centred at 0 with spread 1.`}</p>
        <p>{`Forcing every feature to mean 0 and spread 1 might hurt, so the layer also learns two numbers per feature: a scale γ and a shift β. With γ = 2 and β = 1 the outputs become ${BN.out.map((v) => v.toFixed(2)).join(', ')}. If the network wants the old values back it can learn γ = ${f3(BN.sd)} and β = ${BN.m.toFixed(3)}, so nothing is lost. Do the same for all features and every layer starts from a similar footing.`}</p>
        <p>{`The effect on training is not subtle. The six-layer sigmoid network at learning rate 0.5 is stuck at ${pc(BNRUN.pAcc)} validation accuracy without it and reaches ${pc(BNRUN.bAcc)} with it. A ReLU network at learning rate 1.5, fifteen times the usual 0.1, goes flat without batch norm and trains with it. At test time there is no batch to average over, so the layer uses running averages of the mean and variance collected during training.`}</p>
        <Tex block>{String.raw`\hat z=\frac{z-\mu_B}{\sqrt{\sigma_B^2+\epsilon}},\qquad y=\gamma\,\hat z+\beta`}</Tex>
      </>
    ),
    stage: at(3, <BnMovie />),
    takeaway: 'Centre and scale each feature over the batch, then let γ and β undo it if useful.',
  },
  {
    title: 'Layer norm versus batch norm: which axis you average over',
    body: (
      <>
        <p>{`Take a grid of numbers with four examples as rows and five features as columns. Batch norm works down a column: for feature 2 the values are 4, 3, 5, 8, the mean is ${f2(5)}, the variance ${f2(3.5)}, and the normalized column is −0.53, −1.07, 0.00, 1.60. Layer norm works along a row: for example 2 the values are 1, 3, 2, 6, 3, the mean is 3.0, the variance 2.8, and the normalized row is −1.20, 0.00, −0.60, 1.79, 0.00. Same grid, different slice.`}</p>
        <p>{`The choice matters when batches are small or ragged. A batch statistic is an estimate and its noise falls like one over the square root of the batch size: the spread of the estimated mean is ${f2(BSTAT[0].sd)} with a batch of 1, ${f2(BSTAT[3].sd)} with 8 and ${f2(BSTAT[5].sd)} with 128. Layer norm never looks at other examples, so a batch of one is fine and training and testing behave identically. That is why convolutional networks with big batches use batch norm, and transformers, which handle variable-length sequences and small per-device batches, use layer norm.`}</p>
      </>
    ),
    stage: at(4, <NormMovie />),
    takeaway: 'Batch norm averages down the batch; layer norm averages across features, one example at a time.',
  },
  {
    title: 'Residual connections: a road for the gradient',
    body: (
      <>
        <p>{`A normal layer computes y = f(x) and passes back a slope of f′. Suppose each of six layers has f′ = 0.2. The gradient after six layers is 0.2⁶ = ${sci(RES_HAND[6].plain)}. A residual layer computes y = x + f(x). Its slope is 1 + f′ = 1.2, and after six layers the gradient is 1.2⁶ = ${f2(RES_HAND[6].skip)}. The "1" is a straight road from the loss back to the first layer that no layer can shrink.`}</p>
        <p>{`On a real 20-layer tanh network the first layer receives ${sci(RES.plain.layer0[0])} without skips and ${sci(RES.skip.layer0[0])} with them, ${Math.round(RES.skip.layer0[0] / RES.plain.layer0[0])} times more. Trained for 150 steps with the same settings, the skip network ends at validation accuracy ${pc(RES.skip.acc)} and loss ${f3(RES.skip.loss[149])}; the plain one at ${pc(RES.plain.acc)} and ${f3(RES.plain.loss[149])}. Because adding a block can now never be worse than skipping it (the block can learn f = 0), very deep networks become trainable. Residual networks and every transformer are built this way.`}</p>
      </>
    ),
    stage: at(5, <ResMovie />),
    takeaway: 'y = x + f(x) has slope 1 + f′, so the gradient always has a path home.',
  },
  {
    title: 'Gradient clipping: cap the size of one bad step',
    body: (
      <>
        <p>{`Sometimes one batch is an outlier and produces a huge gradient. Clipping by norm treats the whole gradient as one arrow. If the gradient is (6, −8), its length is √(36 + 64) = ${CLIP.n}. With a limit of 1 we multiply the arrow by 1/${CLIP.n} = ${CLIP.s}, giving (${CLIP.out[0].toFixed(1)}, ${CLIP.out[1].toFixed(1)}): the same direction, length exactly 1. An arrow already shorter than the limit is left alone.`}</p>
        <p>{`In our run two batches are replaced by wild outliers, at steps 30 and 62. Their gradient norms are ${f2(CLIPRUN.raw[30])} and ${f2(CLIPRUN.raw[62])}, against ordinary values below 1; with a limit of 1 both come back to exactly 1. Without clipping the loss after the first outlier jumps to ${f2(CLIPRUN.noLoss[31])}; with it the loss is ${f2(CLIPRUN.cLoss[31])}. Final validation accuracy ${pc(CLIPRUN.noAcc)} against ${pc(CLIPRUN.cAcc)}. Clipping is nearly free and is standard when training recurrent networks and transformers.`}</p>
        <Tex block>{String.raw`g \leftarrow g\cdot\min\!\left(1,\ \frac{c}{\lVert g\rVert}\right)`}</Tex>
      </>
    ),
    stage: at(6, <ClipMovie />),
    takeaway: 'Shrink the whole gradient to a maximum length; direction is kept.',
  },
  {
    title: 'Finding a learning rate: the sweep',
    body: (
      <>
        <p>{`The learning rate is the setting that matters most, and you can measure a good one in a single short run. Start at 0.0001 and multiply the rate by 1.09 on every step for 120 steps, recording the loss. At step 0 the rate is 1.0e-4 and the loss ${f2(LRF.rows[0].loss)}; at step 30 the rate is ${sci(LRF.rows[1].lr)}, loss ${f2(LRF.rows[1].loss)}; at step 60, ${sci(LRF.rows[2].lr)}, loss ${f2(LRF.rows[2].loss)}; at step 90, ${sci(LRF.rows[3].lr)}, loss ${f2(LRF.rows[3].loss)}; by step 110 the rate is ${sci(LRF.rows[4].lr)} and the loss has jumped back to ${f2(LRF.rows[4].loss)}.`}</p>
        <p>{`Plotted against the rate, the loss is flat while the steps are too tiny to matter, falls steeply once they are useful, and shoots up when they are too big. The lowest point here is at a rate of ${f2(LRF.lrMin)}; the usual rule is to choose about a tenth of that (${f2(LRF.lrPick)}) or a point on the steep descent. Full runs confirm it: a rate of 0.001 is still at loss ${f2(LRRUNS['0.001'][99])} after 100 steps, 0.1 is in the band, and 2.5 never recovers.`}</p>
      </>
    ),
    stage: at(7, <LrFindMovie />),
    takeaway: 'Sweep the rate upwards for one short run; use a tenth of the rate where the loss bottoms out.',
  },
  {
    title: 'Batch size: noise, steps and generalization',
    body: (
      <>
        <p>{`A batch gradient is only an estimate of the true gradient. Take the same weight at the same point in training. Four batches of one example give gradients −0.29, 0.00, 0.18 and 0.26, all over the place; four batches of sixteen examples give 0.04, 0.07, −0.01 and 0.09, tightly grouped around the true value of about 0.048. Repeat 300 times at each size and the spread (the standard deviation) is ${NOISE['1'][1].toFixed(3)} for 1 example, ${NOISE['4'][1].toFixed(3)} for 4, ${NOISE['16'][1].toFixed(3)} for 16, ${NOISE['64'][1].toFixed(3)} for 64 and ${NOISE['256'][1].toFixed(3)} for 256. Four times the batch halves the noise.`}</p>
        <p>{`Noise is not purely bad. Train for the same 25 epochs at the same learning rate with batch 4, 32 and 400: validation accuracy is ${pc(BATCHRUN['4'].va)}, ${pc(BATCHRUN['32'].va)} and ${pc(BATCHRUN['400'].va)}. Part of that is simply that small batches take ${BATCHRUN['4'].steps}, ${BATCHRUN['32'].steps} and ${BATCHRUN['400'].steps} updates, and part is that noisy steps tend to avoid sharp minima. Large batches use hardware better, so in practice you raise the batch until the hardware is full and scale the learning rate with it.`}</p>
      </>
    ),
    stage: at(8, <BatchMovie />),
    takeaway: 'Noise falls as 1/√batch; small batches mean more, noisier steps.',
  },
  {
    title: 'Training and validation curves: underfit, good fit, overfit',
    body: (
      <>
        <p>{`Always train with a held-out validation set and watch two numbers. At the end of training the small model has training loss ${f2(FIT.under.tl[FIT.under.tl.length - 1])} and validation loss ${f2(FIT.under.vl[FIT.under.vl.length - 1])}: both high, so it is underfit and needs more capacity or more training. A wide network with a little weight decay has ${f2(FIT.good.tl[FIT.good.tl.length - 1])} and ${f2(FIT.good.vl[FIT.good.vl.length - 1])}: low and close together. The same width with no brakes has ${f2(FIT.over.tl[FIT.over.tl.length - 1])} and ${f2(FIT.over.vl[FIT.over.vl.length - 1])}, a gap of ${f2(FIT.over.vl[FIT.over.vl.length - 1] - FIT.over.tl[FIT.over.tl.length - 1])}: it memorised the 50 training points.`}</p>
        <p>The same diagnosis over time is a shape. Both curves high and flat means underfit. Both falling together means keep going. Training falling while validation turns upward means overfit, and the fixes are more data, weight decay, dropout, a smaller model or stopping earlier (next step). The gap between the curves is the cleanest alarm: plot it and it stays flat in a healthy run and climbs in an overfit one.</p>
      </>
    ),
    stage: at(9, <FitMovie />),
    takeaway: 'Both high: underfit. Training low, validation higher and rising: overfit.',
  },
  {
    title: 'Early stopping: keep the best moment',
    body: (
      <>
        <p>{`Early stopping turns the validation curve into a rule. Check the validation loss every 10 steps and remember the best so far. Our overfit run improves steadily until step ${EARLY.bestStep}, where it reaches ${EARLY.best.toFixed(4)}. At step 250 it is ${EARLY.rows[EARLY.bi + 1].vl.toFixed(4)}, worse: bad check 1. At 260 it is ${EARLY.rows[EARLY.bi + 2].vl.toFixed(4)}, no better than the best: bad check 2. At 270 it is ${EARLY.rows[EARLY.bi + 3].vl.toFixed(4)}: bad check 3. With a patience of 3 we stop, and restore the weights saved at step ${EARLY.bestStep}.`}</p>
        <p>{`The payoff is twofold. The restored model has validation loss ${f3(EARLY.best)} and accuracy ${pc(EARLY.bestVa)}; letting the run continue to step 600 ends at ${f3(EARLY.endVl)} and ${pc(EARLY.endVa)}. And it used 270 steps instead of 600, ${Math.round((1 - 270 / 600) * 100)}% less compute. Keep the best weights, not the last.`}</p>
      </>
    ),
    stage: at(10, <EarlyMovie />),
    takeaway: 'Stop after N checks without improvement and keep the best weights.',
  },
  {
    title: 'Mixed precision and loss scaling, worked by hand',
    body: (
      <>
        <p>{`Half precision (fp16) halves memory and speeds up matrix multiplications, but its range is narrow. It can hold numbers up to 65,504; the smallest number it keeps at full accuracy is 6.1e-5, and anything below about 6.0e-8 becomes zero. Gradients are small. Suppose one gradient is 2.0e-8: in fp16 it rounds to 0 and that weight never learns. Loss scaling multiplies the loss, and therefore every gradient, by a big constant before the backward pass: × 8192 turns 2.0e-8 into ${sci(MPH.sc, 2)}, which fp16 stores as ${sci(MPH.sh, 3)}. Before the update we divide by 8192 in fp32 and recover ${sci(MPH.back, 3)}.`}</p>
        <p>{`Too much scale overflows: a gradient of 9.0 times 8192 is 73,728, beyond 65,504, which becomes infinity. So the scale is dynamic: on an overflow, skip that step and halve the scale; after ten clean steps, double it. On our network's 280 real gradient values at scale 1, ${c0.sub} sit in the imprecise sub-normal band; at scale 8192 none do, and none overflow; at scale 2²⁰ ${c20.over} overflow. In the 100-step run the scale climbs, hits a ceiling, and settles with ${DLS.nSkip} skipped steps.`}</p>
      </>
    ),
    stage: at(11, <MixedMovie />),
    takeaway: 'Scale the loss up so fp16 gradients are not lost; halve on overflow, double when safe.',
  },
  {
    title: 'Gradient accumulation: a big batch from small ones',
    body: (
      <>
        <p>{`When the batch you want does not fit in memory, run it in pieces and add the gradients up before stepping. Take a batch of 8 and split it into four micro-batches of 2. The gradient of one weight on each is ${ACC.micro.map((v) => v.toFixed(4)).join(', ')}. Add them, 0.2252, and divide by 4: ${ACC.sumMean.toFixed(4)}. Computing the whole batch of 8 at once gives ${ACC.full.toFixed(4)}. The same number, because the gradient of an average is the average of the gradients.`}</p>
        <p>The timeline shows the routine: forward and backward on a micro-batch, add into a buffer, repeat, and only after the last one take a single optimizer step and clear the buffer. Memory is governed by the micro-batch, so an effective batch of 32 built as 4 × 8 needs a quarter of the activation memory, at the price of running 8 sequential passes instead of one. One caveat: batch norm only sees each micro-batch, so its statistics are those of the small piece.</p>
      </>
    ),
    stage: at(12, <AccumMovie />),
    takeaway: 'Average the micro-batch gradients, then step once: same update, less memory.',
  },
  {
    title: 'When training misbehaves: the debugging checklist',
    body: (
      <>
        <p>{`Debug in two quick tests. First, the loss at step 0. For two classes a model that knows nothing gives each class probability ½, so the loss should be about −ln(1/2) = ${f3(LN2)}. Our healthy network starts at ${f3(DBG.healthy.loss[0])}. With inputs accidentally 400 times too large it starts at ${f2(DBG.raw.loss[0])}, which tells you immediately that the data is not normalized.`}</p>
        <p>{`Second, overfit one tiny batch. A healthy network can memorize 8 examples, driving the loss to about 0: ours ends at ${f3(DBG.healthy.loss[119])}. If it cannot, the cause is in the pipeline, not in the data. A learning rate of 5e-5 barely moves it (${f3(DBG.slow.loss[119])}); forgetting to clear the gradients between steps makes it worse over time (${f3(DBG.nozero.loss[119])}); and a network with all weights at zero stays at ${f3(DBG.zeros.loss[119])} because every neuron gets the same gradient and they never differ. Only once this passes do you scale up to the full dataset and bring in the curves from the earlier steps.`}</p>
      </>
    ),
    stage: at(13, <DebugMovie />),
    takeaway: 'Check the first loss against ln(classes), then overfit one batch.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why do gradients vanish in deep networks?</dt><dd>{`Backprop multiplies one local derivative per layer. A sigmoid's is at most 0.25, so each layer shrinks the gradient; in our six-layer net the first layer got ${sci(sig[0])} against ${sci(sig[5])} at the top.`}</dd></dl>
        <dl className="lsn-qa"><dt>Walk me through batch norm on a mini-batch.</dt><dd>{`Take the batch mean and variance of each feature (values −1.0, −0.4, −0.6, −1.5 have mean ${BN.m.toFixed(3)} and variance ${f3(BN.v)}), subtract the mean, divide by √(variance + ε), then apply the learned γ and β. At test time use running averages.`}</dd></dl>
        <dl className="lsn-qa"><dt>Layer norm or batch norm?</dt><dd>Batch norm averages over the batch and needs a decent batch size; layer norm averages over the features of one example, so it works with batch size 1 and variable-length sequences. Transformers use layer norm.</dd></dl>
        <dl className="lsn-qa"><dt>How do residual connections help?</dt><dd>y = x + f(x) has derivative 1 + f′, so the gradient always has an identity path back and very deep nets can be trained. With f′ = 0.2 over six layers: 1.2⁶ ≈ 3.0 versus 0.2⁶ ≈ 6e-5.</dd></dl>
        <dl className="lsn-qa"><dt>How does gradient clipping work?</dt><dd>If the gradient norm exceeds a limit c, multiply the gradient by c / norm so the length is c and the direction is unchanged. (6, −8) with c = 1 becomes (0.6, −0.8).</dd></dl>
        <dl className="lsn-qa"><dt>How do you choose a learning rate?</dt><dd>Run a short sweep that raises the rate geometrically, plot loss against rate, and pick roughly a tenth of the rate at the lowest loss, or a point on the steepest descent.</dd></dl>
        <dl className="lsn-qa"><dt>What does batch size change?</dt><dd>Gradient noise falls as 1/√batch, large batches use hardware better, small batches take more steps and often generalize slightly better. Scale the learning rate with the batch.</dd></dl>
        <dl className="lsn-qa"><dt>How do you tell overfitting from underfitting?</dt><dd>Both losses high and flat: underfit. Training loss low while validation is higher and rising: overfit. Use more data, weight decay, dropout, or early stopping with patience.</dd></dl>
        <dl className="lsn-qa"><dt>Why is loss scaling needed for fp16?</dt><dd>fp16 flushes values below about 6e-8 to zero. Multiplying the loss by a scale (2.0e-8 × 8192 = 1.6e-4) keeps gradients representable; unscale in fp32 before the update, halve the scale on overflow.</dd></dl>
        <dl className="lsn-qa"><dt>When do you use gradient accumulation?</dt><dd>When the target batch does not fit in memory: sum the gradients of k micro-batches, divide by k and step once. It matches the big-batch gradient exactly (0.0563 both ways in our example) at the cost of k sequential passes.</dd></dl>
        <dl className="lsn-qa"><dt>First two checks when a network will not train?</dt><dd>{`The initial loss should be about ln(classes) (${f3(LN2)} for two), and the network should be able to overfit a single small batch to near-zero loss.`}</dd></dl>
      </>
    ),
    stage: at(13, <DebugMovie />),
    takeaway: 'Healthy training = stable gradients, sensible statistics and a validation curve you watch.',
  },
];

export default function LcTrainingDeepNetworks({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
