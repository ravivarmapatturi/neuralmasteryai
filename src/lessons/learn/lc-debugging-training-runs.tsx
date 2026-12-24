import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { InitMovie, OneBatchMovie, Softmax2Movie, LrMovie, ShuffledMovie } from '../three/learn/DbgMoviesA';
import { ZeroGradMovie, LeakMovie, DeadReluMovie, DepthMovie } from '../three/learn/DbgMoviesB';
import { NanMovie, GradCheckMovie, CurvesMovie, SheetMovie } from '../three/learn/DbgMoviesC';
import {
  ACC, CFG, CV, DEAD_HI, DEAD_UNITS, DEPTH, DEPTH_FACTOR, DEPTH_FIRST_LAST, EXP_MAX, GC_ERR, GC_G1, GC_G1_BUG, GC_NUM, GCK, INIT, INIT_GAP, LEAK, LEAK_MIX, LN, LRS, NAN, NAN_AT, ONE, ONE_BELOW, ONE_SAME, SH, SH_SAME_PC,
  SM_BEST, SM_CE, SM_CE2, SM_FLOOR, ZG_BUG, ZG_OK, bestVal, deadTotal, floorFor, gcRel, last, nz, pc, sci,
} from '../three/learn/dbgStoryData';

const FLOW = ['Step-0 loss', 'One batch', 'Softmax twice', 'Learning rate', 'Shuffled labels', 'zero_grad', 'Leakage', 'Dead ReLUs', 'Layer by layer', 'Tracing NaN', 'Gradient check', 'Read curves', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Debugging a training run">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const f4 = (v: number) => nz(v, 4);
const bv = bestVal(CV.small);
const gapOf = (r: { loss: (number | null)[]; vloss: (number | null)[] }) => (last(r.vloss) ?? 0) - (last(r.loss) ?? 0);

const STEPS: LessonStep[] = [
  {
    title: 'The first number: what loss should step 0 print?',
    body: (
      <>
        <p className="lsn-definition"><b>Debugging a training run</b> means finding out why a model that should be learning is not, and doing it with cheap checks that each rule out one family of bugs. The checks come in a fixed order, from the cheapest and most decisive to the subtle ones, and this lesson walks that order on one small network: a {CFG.sizes.join('-')} network of {c(INIT.params)} weights that classifies {CFG.nTrain} rows into {CFG.C} classes, with bugs injected on purpose.</p>
        <p>{`The cheapest check needs no training at all. Before any learning, a classifier with ${CFG.C} classes should give each class about the same chance, one in ${CFG.C}. The loss for the right class is minus the log of the chance given to it, so a blind guess costs −ln(1/${CFG.C}) = ln ${CFG.C} = ${f4(LN.c4)}. With 10 classes it would be ${f4(LN.c10)}, and for a language model with 50,257 tokens it is ${nz(LN.vocab, 3)}. Our real network, on its 64 rows, prints ${f4(INIT.good)}: ${f4(INIT_GAP)} above the ideal, because random weights are never exactly neutral.`}</p>
        <p>{`What counts as close? Within a few percent is fine. If the same network starts with its output weights 50 times too large, step 0 prints ${f4(INIT.big)}, ${nz(INIT.big / LN.c4, 1)} times the blind guess: the model is confidently wrong before it has seen anything, and the first hundred steps are wasted undoing that. A start far below ln C is the opposite alarm, because nothing random can be that good: the answer is leaking into the input. The lesson on <a href="/lessons/lc-training-deep-networks">training deep networks</a> covers why initial scale matters; here it is simply the first test.`}</p>
      </>
    ),
    stage: at(0, <InitMovie />),
    takeaway: `Expect ln C = ${f4(LN.c4)} for 4 classes: ours ${f4(INIT.good)}, a bad output scale ${f4(INIT.big)}.`,
  },
  {
    title: 'Overfit eight rows before you train on anything else',
    body: (
      <>
        <p>{`The second check shrinks the problem until a correct pipeline must win. Take 8 rows, train on only those, and the loss must fall to nearly zero, because even a small network can memorise 8 rows. Here it takes ${ONE_BELOW.ok} steps to go under 0.05 and ends at ${f4(ONE.ok.loss[150])}. A loss of ${f4(ONE.ok.loss[0])} at step 0 means the right class gets about e^−${nz(ONE.ok.loss[0], 3)} = ${pc(Math.exp(-ONE.ok.loss[0]), 0)}; the end value means it gets over ${pc(Math.exp(-ONE.ok.loss[150]), 1)}.`}</p>
        <p>{`Now run the same test with bugs. If the update never runs (a learning rate of 0 stands in for a missing optimizer step), the loss sits at ${f4(ONE.nostep.loss[150])} forever. If the loss gets the wrong input, it stalls at a floor above zero (the next step computes it). And if the labels are shuffled, the test still passes, in ${ONE_BELOW.shuffled} steps instead of ${ONE_BELOW.ok}, because eight arbitrary pairs are as memorisable as eight true ones (${ONE_SAME} of the 8 happened to keep their label).`}</p>
        <p>So the test has a precise meaning. Passing it says that the forward pass, the loss, the backward pass and the update are wired together. It says nothing about whether the labels, the data split or the generalisation are right, and those are the later steps. Failing it is the useful result: no amount of data or tuning will fix a pipeline that cannot memorise eight rows.</p>
      </>
    ),
    stage: at(1, <OneBatchMovie />),
    takeaway: `8 rows: correct ${ONE_BELOW.ok} steps to under 0.05; no update stays ${f4(ONE.nostep.loss[150])}; shuffled labels still pass.`,
  },
  {
    title: 'A softmax applied twice puts a floor under the loss',
    body: (
      <>
        <p>{`The most common wrong-input bug is applying softmax and then handing the result to a loss function that applies softmax again (many cross-entropy functions expect raw scores, called logits). Work one example. Logits (2, 1, 0, −1), right class the first. The exponentials are 7.389, 2.718, 1 and 0.368, summing to 11.475, so the probabilities are (${[0.644, 0.237, 0.087, 0.032].join(', ')}) and the correct loss is −ln 0.644 = ${f4(SM_CE)}. The buggy loss feeds those probabilities through softmax again: the new probability of the right class is ${nz(0.3596, 4)} and the loss is ${f4(SM_CE2)}, more than double.`}</p>
        <p>{`The damage is not only a larger number. The inputs to the second softmax are probabilities, all between 0 and 1, so they can differ by at most 1, and the biggest probability the second softmax can give is e / (e + 3) = ${f4(SM_BEST)} with 4 classes. The loss therefore can never go below −ln ${f4(SM_BEST)} = ${f4(SM_FLOOR)}. With 10 classes the floor is ln(1 + 9/e) = ${f4(floorFor(10))}. In the 8-row test above the bugged run stalled at ${f4(ONE.soft2.loss[150])}, exactly where the arithmetic says.`}</p>
        <p>The tell-tale is that the loss decreases for a while and then refuses to go further, while accuracy can still reach 100%, so it looks like "slow learning" rather than a crash. Compute the floor for your class count once; if a one-batch run plateaus at it, look at what is fed to the loss. The fix is one line: pass logits to the loss, or pass probabilities to a loss that expects them, never both.</p>
      </>
    ),
    stage: at(2, <Softmax2Movie />),
    takeaway: `Once: ${f4(SM_CE)}. Twice: ${f4(SM_CE2)}, and a floor of ${f4(SM_FLOOR)} however well it learns.`,
  },
  {
    title: 'Too low, too high, and the stuck-at-ln-C case',
    body: (
      <>
        <p>{`Fix the pipeline, then the learning rate. One weight shows the whole story. With loss w² and gradient 2w, a step of size η turns w into w − η·2w = w(1 − 2η). At η = 0.1 the factor is 0.8 and w shrinks 1, 0.8, 0.64, 0.512. At η = 1.1 the factor is −1.2, and w swings 1, −1.2, 1.44, −1.728, growing every step. At η = 0.0005 the factor is 0.999 and nothing seems to happen. The rule: it converges only if |1 − 2η| < 1, here 0 < η < 1, and the bound is 2 divided by the curvature.`}</p>
        <p>{`The network behaves the same way. A rate of 0.0005 moves the loss from ${f4(LRS.low.loss[0] ?? 0)} to only ${f4(LRS.low.loss[200] ?? 0)} in 200 steps; 0.1 reaches ${nz(LRS.ok.loss[200] ?? 0, 3)}; 0.5 reaches ${f4(LRS.mid.loss[200] ?? 0)} on training data. At 3 the loss climbs to ${nz(Math.max(...(LRS.high.loss as number[])), 1)} and then settles at exactly ${f4(LRS.high.loss[200] ?? 0)}, which is ln 4: the model predicts every class equally and has stopped.`}</p>
        <p>{`That last case matters because "loss stuck at ln C" has two opposite causes. A rate that is too low shows a gradient norm that is small but not zero (${nz(LRS.low.gn[200] ?? 0, 3)} here) and a loss that creeps down. A network that has died shows a gradient of exactly ${nz(LRS.high.gn[200] ?? 0, 0)}. Print the gradient norm before touching the rate, because raising it fixes the first and wrecks the second. The rate sweep itself, and warm-up, are covered in <a href="/lessons/lc-training-deep-networks">training deep networks</a>.`}</p>
      </>
    ),
    stage: at(3, <LrMovie />),
    takeaway: `Factor 1 − 2η: 0.8 shrinks, −1.2 blows up. lr 3 sits at ${f4(LRS.high.loss[200] ?? 0)} = ln 4 with ‖g‖ = 0.`,
  },
  {
    title: 'Shuffled labels: the model learns the noise',
    body: (
      <>
        <p>{`A pipeline bug that passes every earlier test is a label mismatch: the rows and the labels got shuffled apart (a data loader that shuffles inputs and labels separately is a classic). To see what it does, shuffle the ${CFG.nTrain} labels with a seeded Fisher–Yates shuffle. ${SH.sameLabels} of the ${CFG.nTrain} rows keep their label by luck, ${pc(SH_SAME_PC, 1)}, close to the 25% you expect by chance. From here no pattern in the inputs predicts the label, so the best any model can do on new rows is guess: 25% right, loss ln 4.`}</p>
        <p>{`But the network has ${c(INIT.params)} weights and only 64 rows, so it can memorise them. Its training loss falls from ${f4(SH.run.loss[0])} to ${f4(SH.run.loss[200])} and training accuracy reaches ${pc(SH.run.tacc[200], 0)}. On validation rows the accuracy is ${pc(SH.run.vacc[200], 2)}, chance level. With the true labels the same network gets ${pc(SH.ok.vacc[200], 2)} on validation, which is modest because the classes overlap, but clearly above chance.`}</p>
        <p>The lesson is about what a falling training loss is evidence of. It is evidence that the optimiser works and the network has capacity. It is no evidence that the labels are right. The signal is on the validation side: accuracy at chance while training accuracy is high. A quick extra check is to plot a few inputs with their labels and look at them, which is the cheapest way to find this bug.</p>
      </>
    ),
    stage: at(4, <ShuffledMovie />),
    takeaway: `Shuffled: train accuracy ${pc(SH.run.tacc[200], 0)}, val ${pc(SH.run.vacc[200], 2)} (chance 25%); true labels val ${pc(SH.ok.vacc[200], 2)}.`,
  },
  {
    title: 'Forgetting to clear the gradient',
    body: (
      <>
        <p>{`In most frameworks a backward pass adds to the stored gradient instead of replacing it, so each step must start by clearing it (zero_grad in PyTorch). Forget, and the update uses the running sum. One weight shows it: x = 2, y = 1, loss ½(wx − y)², start w = 0.1, rate 0.1, so the right answer is w = 0.5. Step 1: g = −1.6, and both versions give w = ${nz(ZG_OK[0].wNext, 3)}. Step 2: g = ${nz(ZG_OK[1].g, 3)}. Cleared, w = ${nz(ZG_OK[1].wNext, 3)}. Forgotten, the update uses G = −1.6 − 0.96 = ${nz(ZG_BUG[1].used, 3)} and w = ${nz(ZG_BUG[1].wNext, 3)}. Step 3 gives ${nz(ZG_OK[2].wNext, 4)} against ${nz(ZG_BUG[2].wNext, 4)}: the buggy run has gone past 0.5.`}</p>
        <p>{`In the network the effect is subtler, and that is what makes it dangerous. After 60 steps the forgetful run has a training loss of ${f4(ACC.bug.loss[60] ?? 0)} against ${f4(ACC.ok.loss[60] ?? 0)} for the correct one. It looks better. But its validation loss is ${nz(ACC.bug.vloss[60] ?? 0, 2)} against ${nz(ACC.ok.vloss[60] ?? 0, 2)}, and validation accuracy is ${pc(ACC.bug.vacc[60], 2)} against ${pc(ACC.ok.vacc[60], 2)}. The summed gradient behaves like a step size that grows with every iteration (a little like momentum with no decay), so the model overshoots into a sharp memorised solution.`}</p>
        <p>The check is not to look at the training curve but to compare it with validation, and to read the training loop once, line by line, for the order: clear, forward, backward, step. If you accumulate gradients on purpose across several small batches, divide the loss by the number of batches, as in the <a href="/lessons/lc-pretraining-llms-from-scratch">pretraining lesson</a>.</p>
      </>
    ),
    stage: at(5, <ZeroGradMovie />),
    takeaway: `Train ${f4(ACC.bug.loss[60] ?? 0)} vs ${f4(ACC.ok.loss[60] ?? 0)}, but val ${nz(ACC.bug.vloss[60] ?? 0, 1)} vs ${nz(ACC.ok.vloss[60] ?? 0, 2)}: the bug looks like a win.`,
  },
  {
    title: 'Leakage: validation rows that are also training rows',
    body: (
      <>
        <p>{`If some validation rows also appear in training, the validation number stops measuring generalisation. Suppose (assumed for the example) 40 of 100 validation rows are copies of training rows, which happens after merging datasets or after augmenting before splitting. Hash each row's numbers and compare with the training hashes: ${LEAK.nLeak} match. The trained network scores ${pc(LEAK.accLeaked, 0)} on those, because it memorised them, and ${pc(LEAK.accClean, 0)} on the other ${LEAK.nVal - LEAK.nLeak}. The blend is (${LEAK.nLeak}×1 + ${LEAK.nVal - LEAK.nLeak}×${nz(LEAK.accClean, 2)}) / ${LEAK.nVal} = ${pc(LEAK_MIX, 0)}. That ${pc(LEAK_MIX, 0)} is what the dashboard would show; the honest number is ${pc(LEAK.accClean, 0)}.`}</p>
        <p>{`Loss tells the same story, more sharply. The copies have a loss of ${f4(LEAK.lossLeaked)}, the clean rows ${f4(LEAK.lossClean)}, and the blend is ${f4(LEAK.lossAll)}: ${pc(1 - LEAK.lossAll / LEAK.lossClean, 0)} lower than the honest value. Nothing in the curve looks broken, which is why leakage is found by checking the data, not the model.`}</p>
        <p>The defences are mechanical. Remove exact duplicates by hashing before splitting, and near-duplicates by a similarity check for text and images. Split by the unit that must not be shared (the user, the document, the patient, the day) rather than by row. And treat results that are too good as a symptom: a validation loss lower than the training loss, or a score far above the published level, is a reason to audit the split first.</p>
      </>
    ),
    stage: at(6, <LeakMovie />),
    takeaway: `${LEAK.nLeak} of ${LEAK.nVal} validation rows leaked: ${pc(LEAK_MIX, 0)} reported, ${pc(LEAK.accClean, 0)} honest.`,
  },
  {
    title: 'Dead ReLUs: units that can never switch on',
    body: (
      <>
        <p>{`A ReLU outputs max(0, z) and its slope is 0 wherever z is below zero. A unit whose z is negative for every input therefore passes no gradient to its weights and never changes: it is dead. Take z = x₁ − x₂ − 3 on four inputs: (2, 1) gives −2, (1, 2) gives −4, (0, 0) gives −3 and (−1, −2) gives −2. All are negative, every output is 0, every slope is 0, and the unit stays dead for the rest of training.`}</p>
        <p>{`Large updates cause it. With a learning rate of 3 the network above has ${DEAD_HI[0][1]} dead unit in layer 2 at step 0 (a chance of the random start); after step 2 there are ${DEAD_HI[2][1]} of 32, after step 4 ${DEAD_HI[4][1]}, and by step 7 all ${DEAD_HI[7][1]}. Layer 1 stays alive, so ${deadTotal(DEAD_HI[7])} of ${DEAD_UNITS} hidden units are dead (${pc(deadTotal(DEAD_HI[7]) / DEAD_UNITS, 0)}), but a whole dead layer is enough: the output no longer depends on the input, the loss lands on ln 4 = ${f4(LRS.high.loss[200] ?? 0)} and the gradient is ${nz(LRS.high.gn[200] ?? 0, 0)}. At rates 0.1 and 0.5 the same measurement finds ${deadTotal(LRS.ok.deadAt[200])} and ${deadTotal(LRS.mid.deadAt[200])} dead units.`}</p>
        <p>The measurement is cheap: run one batch, and count units whose output is zero on every row. A healthy network has a few at most. If the fraction is large, lower the rate, add warm-up, check the input scale, or use a variant with a small slope below zero (leaky ReLU) that keeps a gradient alive.</p>
      </>
    ),
    stage: at(7, <DeadReluMovie />),
    takeaway: `lr 3: ${DEAD_HI[7][1]} of 32 layer-2 units dead by step 7, loss ${f4(LRS.high.loss[200] ?? 0)}, gradient 0.`,
  },
  {
    title: 'Gradient size, layer by layer',
    body: (
      <>
        <p>{`Backpropagation multiplies the gradient by each layer's weights on the way back, so a gradient crossing ${DEPTH.good.da.length - 1} layers has been scaled ${DEPTH.good.da.length - 1} times. If each layer shrinks it to a half, the factor is 0.5^${DEPTH.good.da.length - 1} = ${nz(DEPTH_FACTOR.half, 5)}; if each doubles it, 2^${DEPTH.good.da.length - 1} = ${DEPTH_FACTOR.twice}. Measure it: with the weights of a six-layer network scaled by 0.5, the signal reaching layer 1 is ${nz(DEPTH_FIRST_LAST.small, 4)} of the signal at layer 6, next to the ${nz(DEPTH_FACTOR.half, 4)} predicted. Scaled by 2, it is ${nz(DEPTH_FIRST_LAST.big, 1)} times larger, next to ${DEPTH_FACTOR.twice}.`}</p>
        <p>{`With the standard scale the ratios stay between ${nz(Math.min(...DEPTH.good.da) / DEPTH.good.da[5], 2)} and ${nz(Math.max(...DEPTH.good.da) / DEPTH.good.da[5], 2)}: steady. The same bug shows at step 0 as well, because a bad scale is also a bad starting loss: ${f4(DEPTH.small.loss0)}, ${f4(DEPTH.good.loss0)} and ${f4(DEPTH.big.loss0)} for the three scales.`}</p>
        <p>The debugging habit is to log the gradient norm per layer (not just the global one) for the first few steps and to look at them as a column. A steady column is healthy; a steep slope in either direction points at initialisation, normalisation or depth. The fixes, normalisation and residual connections, are worked in <a href="/lessons/lc-training-deep-networks">training deep networks</a>; this lesson only shows how to spot the problem.</p>
      </>
    ),
    stage: at(8, <DepthMovie />),
    takeaway: `0.5⁵ = ${nz(DEPTH_FACTOR.half, 5)} and 2⁵ = ${DEPTH_FACTOR.twice}; measured ${nz(DEPTH_FIRST_LAST.small, 3)} and ${nz(DEPTH_FIRST_LAST.big, 1)}.`,
  },
  {
    title: 'Tracing a NaN back to its first step',
    body: (
      <>
        <p>{`A NaN spreads: one in a weight becomes NaN everywhere after the next multiply. The only useful question is where the first one appeared. Start with how it can be born. A 64-bit float overflows above about 1.8 × 10³⁰⁸, so e^z becomes infinity for z above ${nz(EXP_MAX, 2)}. A naive softmax of logits (1000, 0) computes e^1000 = ∞ and then ∞ / (∞ + 1) = NaN. The stable version subtracts the largest logit first, giving (0, −1000), then e^0 = 1 and e^−1000 = 0 and a clean (1, 0). The same logic applies to the log: −ln 0 is infinite, so compute log-softmax directly.`}</p>
        <p>{`Now trace a real one. With a rate of 10 (assumed) and a naive softmax, step 0 reads loss ${f4(NAN.run.loss[0] ?? 0)} and gradient norm ${f4((NAN.run.gn as number[])[0])}. Step 1 reads loss ${f4(NAN.run.loss[1] ?? 0)} and gradient norm ${f4((NAN.run.gn as number[])[1])}, with a largest logit of ${nz((NAN.run.maxZ as number[])[1], 1)}. At step ${NAN_AT} the largest logit is ${nz((NAN.run.maxZ as number[])[2], 0)}, past the overflow point, so the loss is NaN. Run the same learning rate with a stable softmax and nothing turns into NaN, yet step 2 reads ${nz(NAN.stable.loss[2] ?? 0, 1)}: the stable code hid the symptom, not the cause.`}</p>
        <p>So the root cause was the rate, and it was visible one step before the NaN: a loss that jumped from 1.4 to 51 and a gradient norm ${nz((NAN.run.gn as number[])[1] / (NAN.run.gn as number[])[0], 1)} times larger. In practice: log the loss and the gradient norm every step, stop at the first non-finite value, and look at the step before it. Spikes that recover are a different story, covered in the <a href="/lessons/lc-pretraining-llms-from-scratch">pretraining lesson</a> with clipping, skipping and rollback.</p>
      </>
    ),
    stage: at(9, <NanMovie />),
    takeaway: `Overflow above z = ${nz(EXP_MAX, 2)}; NaN at step ${NAN_AT}, but step 1 already showed loss 51 and ‖g‖ ${nz((NAN.run.gn as number[])[1], 1)}.`,
  },
  {
    title: 'Gradient checking: trust the backward pass, but verify one weight',
    body: (
      <>
        <p>{`When the loss falls oddly, the backward pass itself may be wrong, and there is a test that needs no theory: nudge one weight up and down by a tiny ε and see how the loss changes. The central difference is`}</p>
        <Tex block>{String.raw`\frac{\partial L}{\partial w}\approx\frac{L(w+\varepsilon)-L(w-\varepsilon)}{2\varepsilon}`}</Tex>
        <p>{`Work a tiny model, out = w2·tanh(w1·x), loss ½(out − y)², with x = 1.5, y = 1, w1 = 0.4, w2 = 0.8. The forward pass gives h = tanh(0.6) = ${f4(Math.tanh(0.6))}, out = ${f4(0.8 * Math.tanh(0.6))} and err = ${f4(GC_ERR)}. Backprop says dL/dw1 = err · w2 · (1 − h²) · x = ${f4(GC_G1)}. The finite difference with ε = 0.0001 gives ${f4(GC_NUM)}, a relative error of ${sci(gcRel(GC_NUM, GC_G1), 1)}. A backward pass that forgets the (1 − h²) factor says ${f4(GC_G1_BUG)}, and its error is ${nz(gcRel(GC_NUM, GC_G1_BUG), 2)}: obvious.`}</p>
        <p>{`On the network, do it for one weight. In the first layer, with the ReLU mask forgotten, backprop says ${nz(GCK[0].bug, 5)} against a numeric ${nz(GCK[0].num, 5)}: error ${nz(GCK[0].relBug, 2)}. But a last-layer weight gives ${nz(GCK[1].bug, 4)} either way, because that bug sits upstream of it. So check at least one weight in every layer, starting from the first. Do it in 64-bit floats, on a handful of rows, with dropout and batch noise switched off, and expect errors below 1e-6. Too large an ε and curvature spoils the estimate; too small and rounding does, as the table in the third scene shows.`}</p>
      </>
    ),
    stage: at(10, <GradCheckMovie />),
    takeaway: `Backprop ${f4(GC_G1)} vs numeric ${f4(GC_NUM)}: error ${sci(gcRel(GC_NUM, GC_G1), 1)}; the buggy version errs by ${nz(gcRel(GC_NUM, GC_G1_BUG), 2)}.`,
  },
  {
    title: 'Reading train against validation, and the whole checklist',
    body: (
      <>
        <p>{`Once the pipeline passes the cheap checks, the curves speak. Our small run (64 rows, no regularisation) takes training loss from ${f4(CV.small.loss[0] ?? 0)} to ${f4(last(CV.small.loss) ?? 0)}, while validation loss reaches its best ${f4(bv.v)} at step ${bv.step} and then climbs to ${nz(last(CV.small.vloss) ?? 0, 2)}. The gap is ${nz(last(CV.small.vloss) ?? 0, 2)} − ${f4(last(CV.small.loss) ?? 0)} = ${f4(gapOf(CV.small))}, and accuracy is ${pc(last(CV.small.tacc), 0)} on training against ${pc(last(CV.small.vacc), 2)} on validation. That is overfitting, and the best moment to stop was step ${bv.step}.`}</p>
        <p>{`Three remedies, same curves: weight decay 0.05 cuts the final gap to ${f4(gapOf(CV.decay))}; 512 rows instead of 64 cut it to ${f4(gapOf(CV.big))}; and a rate of 0.002 gives a gap of only ${f4(gapOf(CV.under))} but at a validation loss of ${f4(bestVal(CV.under).v)}, still falling, which is underfitting rather than health. So a small gap is not the goal; a low validation loss is, and the gap says why it is not lower. Early stopping and regularisation are treated in the <a href="/lessons/lc-training-deep-networks">deep-networks lesson</a>.`}</p>
        <p>Put together, the order is: step-0 loss, then overfit eight rows, then print shapes, labels and what goes into the loss, then sweep the rate while logging the gradient norm, then check that validation shares no rows with training, then gradient-check a weight per layer, and only then read train against validation. Each step rules out a family of bugs for the price of a few seconds.</p>
      </>
    ),
    stage: at(11, <CurvesMovie />),
    takeaway: `64 rows: best val ${f4(bv.v)} at step ${bv.step}, final gap ${f4(gapOf(CV.small))}; decay ${f4(gapOf(CV.decay))}, 512 rows ${f4(gapOf(CV.big))}.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>A 4-class classifier starts with loss 17.5. What do you suspect?</dt><dd>The right start is ln 4 = {f4(LN.c4)}. {f4(INIT.big)} means the output layer is far too large or the inputs are unnormalised; start by checking the init scale. A start near 0.03 would mean leakage instead.</dd></dl>
        <dl className="lsn-qa"><dt>Why overfit one batch first?</dt><dd>A correct pipeline must memorise 8 rows. Ours took {ONE_BELOW.ok} steps to go under 0.05; a missing update stayed at {f4(ONE.nostep.loss[150])}. It does not test labels or splits, since shuffled labels passed too.</dd></dl>
        <dl className="lsn-qa"><dt>The one-batch loss plateaus at 0.74 with 4 classes. Why?</dt><dd>That is the floor of a doubled softmax: −ln(e/(e + 3)) = {f4(SM_FLOOR)}. Pass logits to the loss, once.</dd></dl>
        <dl className="lsn-qa"><dt>Loss is stuck at ln C. Raise or lower the learning rate?</dt><dd>Neither yet: print the gradient norm. Small but nonzero means too low; exactly zero means a dead network, where a higher rate makes it worse.</dd></dl>
        <dl className="lsn-qa"><dt>Train accuracy is 100% and validation is at 25% for 4 classes. Two causes?</dt><dd>Memorised noise from wrong or shuffled labels, or plain overfitting on far too little data. Look at some rows with their labels.</dd></dl>
        <dl className="lsn-qa"><dt>Training loss falls faster than expected and validation loss explodes. First suspect?</dt><dd>A forgotten zero_grad: ours reached {f4(ACC.bug.loss[60] ?? 0)} on train and {nz(ACC.bug.vloss[60] ?? 0, 1)} on validation.</dd></dl>
        <dl className="lsn-qa"><dt>Validation looks great. What do you check before believing it?</dt><dd>Overlap with training. Hashing found {LEAK.nLeak} of {LEAK.nVal} copies in our example, turning an honest {pc(LEAK.accClean, 0)} into {pc(LEAK_MIX, 0)}.</dd></dl>
        <dl className="lsn-qa"><dt>How do you find where a NaN starts?</dt><dd>Log loss and gradient norm each step, stop at the first non-finite value and read the step before it (ours: loss 1.46, then 51, then NaN). Use a stable softmax, since e^z overflows above z = {nz(EXP_MAX, 2)}.</dd></dl>
        <dl className="lsn-qa"><dt>How do you test a hand-written backward pass?</dt><dd>Central difference on one weight in each layer, in 64-bit floats: error {sci(GCK[0].relOk, 1)} when right, {nz(GCK[0].relBug, 2)} when the ReLU mask was missing; the last layer alone would not have shown it.</dd></dl>
      </>
    ),
    stage: at(12, <SheetMovie />),
    takeaway: 'Step-0 loss, one batch, loss input, rate and gradient, labels, zero_grad, leakage, dead units, NaN, gradient check, curves.',
  },
];

function c(v: number) { return Math.round(v).toLocaleString('en-US'); }

export default function LcDebuggingTrainingRuns({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
