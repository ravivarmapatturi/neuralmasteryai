import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { ClipMovie, AdamMovie, DecayMovie, ZeroMovie } from '../three/learn/TdnpMovies1';
import { MemMovie, FormatMovie, ChainMovie, NormMovie } from '../three/learn/TdnpMovies2';
import { RunMovie, SpikeMovie, EvalMovie, RecapMovie } from '../three/learn/TdnpMovies3';
import * as D from '../three/learn/tdnpData';
import { f2, f3, f4, ci } from '../three/learn/tdnpData';

const FLOW = ['Clip', 'AdamW', 'Decay', 'Zero the gradient', 'Memory', 'Number formats', 'Depth', 'Pre or post norm', 'One run', 'A bad batch', 'Eval mode', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Training a deep network flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const B = D.R.base, S = D.SP, M = D.R.multi, A1 = D.AC[0], A5 = D.AC[4], N5 = D.AN[4], d1 = D.DEC[0], d2 = D.DEC[1];
const dl = D.dl;
const gap5 = Math.max(...A5.w.map((x, i) => Math.abs(x - N5.w[i])));

const STEPS_: LessonStep[] = [
  {
    title: 'Clipping: shrink the gradient, keep its direction',
    body: (
      <>
        <p className="lsn-definition"><b>Gradient clipping</b> looks at the length of the whole gradient (the square root of the sum of every weight&apos;s squared gradient) and, if it is above a limit, multiplies the entire gradient by limit ÷ length.</p>
        <p><b>In plain words:</b> a hand on the wheel that turns the steering down when a bump jolts it, without changing where it points.</p>
        <p>{`Take two weights at (2, −1.5) and a target at (0.5, 0.2), both assumed. The gradient of half the squared distance is the weight minus the target: (1.5, −1.7), and the loss is ½ (2.25 + 2.89) = ${f2(D.LOSS0, 2)}. Its length is √5.14 = ${f3(D.GN0)}. The limit is 1.0, so every number is multiplied by 1.0 ÷ ${f3(D.GN0)} = ${f3(D.SCALE0)} and the result has length ${f3(D.GCN0)}. The ratio between the two parts did not move, so the step goes the same way, only shorter.`}</p>
        <p>{`In a real run the limit is rarely reached. On the seeded run below, ${D.TOTAL} steps of a 33-weight network, the largest gradient length on clean batches was ${f2(D.GMAX, 2)} and the clip fired ${B.clipped} times. It exists for the odd batch: one corrupted batch (step ${D.SPS}) reached ${f2(S.gnorm[D.SPI], 2)}. The clip's cost on every other step is zero. The reasons gradients grow or fade through depth are in `}<LL to="lc-training-deep-networks">Training Deep Networks</LL>{`.`}</p>
      </>
    ),
    stage: at(0, <ClipMovie />),
    takeaway: `${f3(D.GN0)} × ${f3(D.SCALE0)} = ${f3(D.GCN0)}; fired ${B.clipped} of ${D.TOTAL} steps on clean batches (seed 1, toy).`,
  },
  {
    title: 'AdamW: one step, worked all the way through',
    body: (
      <>
        <p className="lsn-definition"><b>AdamW</b> keeps two running averages per weight, one of the gradient (m) and one of its square (v), and moves each weight by m ÷ √v, plus a separate pull of the weight towards zero.</p>
        <p><b>In plain words:</b> each weight gets a private step size, set by how large its own recent gradients have been.</p>
        <p>{`Use the clipped gradient from the last step, (.662, −.750), with a rate of 0.1, β1 .9, β2 .999 and decay .01 (all assumed). On step 1, m = .1 × g and v = .001 × g². Both start at zero, so they are too small; dividing m by (1 − .9) and v by (1 − .999) corrects that, and m̂ is just g again, √v̂ is just |g|. The ratio is (1, −1) whatever the size of g: the weights move by the rate, in the direction of the sign of the gradient. Add the decay term .01 × w = (.020, −.015) and the new weights are (${f4(A1.w[0])}, ${f4(A1.w[1])}).`}</p>
        <p>{`That has a surprise inside. Without the clip the ratio is (1, −1) as well, so the first step is identical. Over five steps the clipped and unclipped runs end ${f3(gap5)} apart, even though the clip fired on all five. Adam divides the size of the gradient out, so a clip on a steady run mostly changes nothing. What a clip does change is the memory: a spike enters m and v and keeps influencing steps afterwards, step 10 shows that. The optimiser family is in `}<LL to="lc-optimizers">Optimizers</LL>{`.`}</p>
      </>
    ),
    stage: at(1, <AdamMovie />),
    takeaway: `Step 1: ratio (1, −1) with or without the clip, w = (${f4(A1.w[0])}, ${f4(A1.w[1])}); after 5 steps the runs differ by ${f3(gap5)}.`,
  },
  {
    title: 'Weight decay: folded into the gradient or applied to the weight',
    body: (
      <>
        <p className="lsn-definition"><b>Decoupled decay</b> shrinks each weight directly, w ← w − rate × λ × w, after the adaptive step is computed. The older way adds λw to the gradient first and lets the optimiser rescale it.</p>
        <p><b>In plain words:</b> either you tell each weight to shrink and it shrinks, or you whisper it into the gradient and the optimiser rescales the whisper.</p>
        <p>{`One weight, w = 2, no data gradient, rate .01 (assumed). Folded in, the gradient is λw = .2 for λ = .1. Adam divides by its own size: m̂ ÷ √v̂ = 1, so the step is .01 and w = ${f2(d1.l2[1], 2)}. Make λ a hundred times smaller, .001: the gradient is .002, the ratio is still 1, and w is again ${f2(d2.l2[1], 2)}. The strength of the decay disappeared. Decoupled, the step is .01 × .1 × 2 = .002 for the first and .00002 for the second: λ matters, as intended.`}</p>
        <p>{`A hundred steps give the same picture: folded in, both settings end at ${f3(d1.l2[100])}; decoupled, ${f3(d1.dc[100])} and ${f3(d2.dc[100])}. When the weight has a data gradient of 1 the folded-in decay hardly shows at all (${f3(d1.l2b[100])} against ${f3(d2.l2b[100])}), because the big gradient dominates what Adam divides by. So with folded-in decay the pull on each weight depends on its gradient; with decoupled decay it depends on λ. The two-ways comparison with L2 and L1 penalties is in `}<LL to="lc-initialization-regularization-scheduling">Initialization, Regularization and Schedules</LL>{`.`}</p>
      </>
    ),
    stage: at(2, <DecayMovie />),
    takeaway: `Folded in, λ .1 and λ .001 both end at ${f3(d1.l2[100])}; decoupled they end at ${f3(d1.dc[100])} and ${f3(d2.dc[100])} (no data gradient, 100 steps).`,
  },
  {
    title: 'Zeroing the gradient: what a leftover buffer does',
    body: (
      <>
        <p className="lsn-definition">A backward pass <b>adds</b> into each weight&apos;s gradient buffer instead of overwriting it. Clearing the buffer before each pass (<code>zero_grad</code>) is therefore part of every training step.</p>
        <p><b>In plain words:</b> a bucket that every batch pours into; if nobody empties it, the next step carries the old water.</p>
        <p>{`One weight, y = w·x, three batches (1, 3), (2, 6) and (1.5, 4.5), so the right answer is 3, and a rate of .1 (all assumed). Batch 1 gives a gradient of −3 and w = .30 in both runs. Batch 2 gives −10.8 at this w. Cleared, the step is .1 × 10.8 and w = ${f2(D.ZR[1].w, 2)}. Not cleared, the buffer holds −3 + (−10.8) = ${f2(D.ZA[1].used, 1)} and w = ${f2(D.ZA[1].w, 2)}. By batch 3 the buffer is ${f2(D.ZA[2].used, 2)} against an own gradient of ${f2(D.ZR[2].g, 2)}.`}</p>
        <p>{`Eight steps show the cost. Cleared, the weight climbs to ${f2(D.ZR[7].w, 2)}, still short of 3. Forgotten, it passes 3 on step 3 and swings as far as ${f2(Math.max(...D.ZA.map((r) => r.w)), 2)}. Clearing by dropping the buffer (<code>set_to_none</code>) also frees its memory until the next backward pass, which is .20 GB for 100 million weights kept in 2 bytes (assumed). Symptoms of this and other loop bugs, such as a loss that will not fall, are catalogued in `}<LL to="lc-debugging-training-runs">Debugging Training Runs</LL>{`.`}</p>
      </>
    ),
    stage: at(3, <ZeroMovie />),
    takeaway: `After batch 2: ${f2(D.ZR[1].w, 2)} cleared against ${f2(D.ZA[1].w, 2)} forgotten; forgotten overshoots 3 on step 3.`,
  },
  {
    title: 'Memory: sixteen bytes for every weight',
    body: (
      <>
        <p className="lsn-definition"><b>Static state</b> is what must be held for every weight whatever the batch: the weights, their gradients and the optimiser&apos;s own numbers.</p>
        <p><b>In plain words:</b> the price of owning the model, paid before a single example is seen.</p>
        <p>{`Take 100 million weights (assumed) and count bytes for one weight. The forward and backward passes use 2-byte copies of the weights and gradients: 2 + 2. The optimiser keeps a 4-byte master copy, because small updates need more detail than 2 bytes hold (next step), and two 4-byte running numbers, m and v. 2 + 2 + 4 + 4 + 4 = ${D.BPP} bytes. For 100 million weights that is ${f2((D.NM * D.BPP) / 1e9, 2)} GB, with 1 GB = 10⁹ bytes. Activations come on top and depend on the batch and the sequence length.`}</p>
        <p>{`Plain SGD in 4-byte numbers holds only weights and gradients, 8 bytes, so ${f2((D.NM * 8) / 1e9, 2)} GB. Mixed-precision AdamW costs twice that and buys a faster pass and per-weight step sizes. At 7 billion weights (assumed) the same arithmetic gives ${ci((D.N7 * D.BPP) / 1e9)} GB, more than a single 80 GB card holds, which is where sharding the state across several cards begins: `}<LL to="lc-pretraining-llms-from-scratch">Pretraining an LLM from Scratch</LL>{` has that worked through. The network used in the rest of this lesson has ${D.NP} weights, so ${D.NP * D.BPP} bytes.`}</p>
      </>
    ),
    stage: at(4, <MemMovie />),
    takeaway: `2 + 2 + 4 + 4 + 4 = ${D.BPP} B a weight; 100M weights = ${f2((D.NM * D.BPP) / 1e9, 2)} GB, 7B = ${ci((D.N7 * D.BPP) / 1e9)} GB (assumed sizes).`,
  },
  {
    title: 'Number formats: range against detail',
    body: (
      <>
        <p className="lsn-definition">A <b>floating-point format</b> splits its bits into exponent bits, which set how large or small a number can be, and mantissa bits, which set how finely numbers are told apart.</p>
        <p><b>In plain words:</b> a ruler that either reaches far but has coarse marks, or reaches a short way with fine marks.</p>
        <p>{`Store a gradient of 1e−8 (assumed). The 16-bit format with 5 exponent bits has 2⁻²⁴ = ${D.sc(D.FP16_MINSUB)} as its smallest nonzero number, so 1e−8 becomes 0. The other 16-bit format, bf16, has the 8 exponent bits of the 32-bit one and stores ${D.sc4(D.SMALLB)}: a little off, but alive. In the other direction 70,000 passes the 65,504 limit of the first, which turns it into infinity, while bf16 keeps ${ci(D.BIGB)}.`}</p>
        <p>{`bf16 pays in detail: 7 mantissa bits, so near 1.0 the marks are 2⁻⁷ = .0078 apart. An update of 1e−4 (assumed) added to a weight of 1.0 falls inside the nearest mark and 1.0001 becomes ${f2(D.PA_B, 1)}. After ${D.NU} such updates a weight held only in bf16 is still ${f2(D.LOWP, 1)}; a 4-byte master copy has reached ${f4(D.MASTER)}, and it is rounded to bf16 only for the forward pass (${f4(D.MASTER_B)}). That is the reason for the 4 in the last step. The 1e−8 loss in 16-bit and the scale factor that rescues it are worked in `}<LL to="lc-pretraining-llms-from-scratch">pretraining</LL>{`.`}</p>
      </>
    ),
    stage: at(5, <FormatMovie />),
    takeaway: `1e−8: fp16 ${D.SMALL16}, bf16 ${D.sc4(D.SMALLB)}. 100 updates of 1e−4 on 1.0: bf16 alone ${f2(D.LOWP, 1)}, fp32 master ${f4(D.MASTER)}.`,
  },
  {
    title: 'Fifty blocks deep: how much gradient reaches the first one',
    body: (
      <>
        <p className="lsn-definition">The gradient that reaches an early block is the gradient at the end multiplied by one factor for every block in between. Many factors below 1 shrink it; many above 1 blow it up.</p>
        <p><b>In plain words:</b> a message passed through fifty people, each of whom whispers a little quieter, or shouts a little louder.</p>
        <p>{`Per block, in one number (assumed): a plain sigmoid block multiplies by slope .25 × weight 1.5 = ${D.SLOPE}. After 4 blocks the gradient is ${f4(D.CH[3].plain)} of what it was, after 50 it is ${D.sc(D.CH50.plain)}. A residual block adds the input to its own output, so it multiplies by 1 plus the branch slope; with .05 (assumed) that is 1.05, and after 4 blocks 1.216, after 50 ${f2(D.CH50.res, 2)}. The "1 +" is the identity wire. It also shows that the branch must stay small, or the same arithmetic grows without limit.`}</p>
        <p>{`Now a seeded net of 50 blocks, width 8, with the Jacobian of every block measured by central differences, median over ten nets. Plain sigmoid: ${D.sc(dl('sigmoid', 0))} reaches block 1. Plain ReLU with a gain of 2 (assumed): ${ci(dl('relu', 0))}, with one of the ten nets dead (0) and another at ${ci(D.mx(D.L1S('relu')))}. Pre-norm residual: ${f2(dl('pre', 0), 2)} at block 1 and ${f2(dl('pre', 49), 2)} at block 50. Post-norm: ${f2(dl('post', 0), 2)} and ${f2(dl('post', 49), 2)}. The pictures differ in size from the textbook ones because the nets are tiny; the order of magnitude is the point. The full derivation of explode and fade is in `}<LL to="lc-training-deep-networks">Training Deep Networks</LL>{`.`}</p>
      </>
    ),
    stage: at(6, <ChainMovie />),
    takeaway: `Block 1 gets ${D.sc(dl('sigmoid', 0))} (sigmoid), ${ci(dl('relu', 0))} (ReLU, gain 2), ${f2(dl('pre', 0), 2)} (pre-norm), ${f2(dl('post', 0), 2)} (post-norm); medians of 10 toy nets.`,
  },
  {
    title: 'Normalise before the branch, or after the sum',
    body: (
      <>
        <p className="lsn-definition"><b>Layer normalisation</b> subtracts the mean of a vector and divides by its standard deviation. <b>Pre-norm</b> applies it to the input of each branch; <b>post-norm</b> applies it to the sum of the stream and the branch.</p>
        <p><b>In plain words:</b> either tidy what goes into the side road and leave the main road alone, or retune the main road at every junction.</p>
        <p>{`One block on four numbers. The stream is already normalised: (1.342, .447, −.447, −1.342), size ${f2(D.XB_NORM, 2)}. The branch returns (.4, −.2, .1, .3), assumed. The sum is (1.742, .247, −.347, −1.042). Pre-norm keeps that sum as the new stream. Post-norm divides by the sum's standard deviation, ${f3(D.SB_STD)}, after subtracting the mean .15, and returns (${D.POSTB.map((x) => f2(x, 3)).join(', ')}). The main road is rescaled by 1 ÷ ${f3(D.SB_STD)} = ${f3(1 / D.SB_STD)} at every block, so over 50 blocks ${f3(1 / D.SB_STD)}⁵⁰ = ${f2((1 / D.SB_STD) ** 50, 2)} if nothing else changed. That is a rough guide, not a measurement.`}</p>
        <p>{`Measured instead: the block-1 gradient in ten seeded nets at initialisation. Pre-norm ranges from ${f2(D.mn(D.L1S('pre')), 2)} to ${f2(D.mx(D.L1S('pre')), 2)}, post-norm from ${f2(D.mn(D.L1S('post')), 2)} to ${f2(D.mx(D.L1S('post')), 2)}. Neither collapses at this size; the post-norm nets are less predictable. A warm-up in the rate is a common guard for the less predictable arrangement, and the schedule itself is in `}<LL to="lc-initialization-regularization-scheduling">Initialization, Regularization and Schedules</LL>{`. Only the start of training was measured here.`}</p>
      </>
    ),
    stage: at(7, <NormMovie />),
    takeaway: `Block-1 gradient over 10 toy nets: pre-norm ${f2(D.mn(D.L1S('pre')), 2)}–${f2(D.mx(D.L1S('pre')), 2)}, post-norm ${f2(D.mn(D.L1S('post')), 2)}–${f2(D.mx(D.L1S('post')), 2)}.`,
  },
  {
    title: 'One whole run: shuffle, batch, step, validate',
    body: (
      <>
        <p className="lsn-definition">An <b>epoch</b> is one pass over the training rows. Each epoch the rows are put in a new random order and cut into batches; every batch is one optimiser step.</p>
        <p><b>In plain words:</b> deal the deck again every round, and play a hand for every few cards.</p>
        <p>{`${D.R.ntr} rows in batches of ${D.R.batch} give ${D.R.ntr} ÷ ${D.R.batch} = ${D.SPE} steps an epoch, ${D.R.epochs} × ${D.SPE} = ${D.TOTAL} steps. The shuffle is Fisher–Yates: starting at the last place, draw a position at random from the places up to and including it, and swap. On six rows with the seeded generator the five draws are ${D.FY.js.join(', ')} and the order that comes out is ${D.FY.order.join(' ')}. Every order is equally likely; a loop that only ever visits the same order trains on the same batches each epoch.`}</p>
        <p>{`The run: two inputs, 8 hidden tanh units, one output, ${D.NP} weights, on two noisy half-moons (made up). Dropout .2 on the hidden layer, AdamW at .03 with decay .01, a ${D.WARM}-step warm-up, then a cosine to zero, clip at 1.0. Epoch 1: train ${f3(B.trainLoss[0])}, validation ${f3(B.valLoss[0])}. Epoch 40: train ${f3(B.trainLoss[39])}, validation ${f3(B.valLoss[39])}, accuracy ${f3(B.valAcc[39])}. The training number includes dropout noise; the validation number does not. One seed of a toy: it shows the shape of a healthy run, not a benchmark. The loss itself is explained in `}<LL to="lc-loss-functions">Loss Functions</LL>{`.`}</p>
      </>
    ),
    stage: at(8, <RunMovie />),
    takeaway: `${D.TOTAL} steps; shuffle draws ${D.FY.js.join(', ')}; validation ${f3(B.valLoss[0])} → ${f3(B.valLoss[39])}, accuracy ${f3(B.valAcc[39])} (seed 1, toy).`,
  },
  {
    title: 'A corrupted batch: what the clip actually saves',
    body: (
      <>
        <p>{`Now the same run, but at step ${D.SPS} one batch has all 16 labels flipped (assumed). Its gradient length is ${f2(S.gnorm[D.SPI], 2)}, against ${f2(Math.min(...S.gnorm.filter((_, i) => i !== D.SPI)), 2)} to ${f2(Math.max(...S.gnorm.filter((_, i) => i !== D.SPI)), 2)} on the steps around it. With the clip at 1.0 the factor is ${f2(D.SPSCALE, 2)}.`}</p>
        <p>{`What the optimiser does is the real answer. The size of the AdamW step at ${D.SPS} is ${f4(S.updNo[D.SPI])} unclipped, ${f4(S.updCl[D.SPI])} clipped, and ${f4(S.updBase[D.SPI])} on the same step of a run with no bad batch: ${f2(S.updNo[D.SPI] / S.updBase[D.SPI], 1)} times and ${f2(S.updCl[D.SPI] / S.updBase[D.SPI], 1)} times a normal step. Over ten seeds the numbers are ${f2(M.updNo, 2)} and ${f2(M.updCl, 2)}. The clip softened the jump and did not remove it: the spike still enters m and v, as the line in the chart shows for the next ten steps.`}</p>
        <p>{`And the end result? Final validation loss over the ten seeds: ${f3(M.baseVal)} with no bad batch, ${f3(M.noVal)} unclipped, ${f3(M.clVal)} clipped. They are the same to within .002; this net, with 33 weights, recovers either way. I expected the clip to help the final loss and the toy does not show that, so I will not claim it. What it shows is a smaller step on one bad batch. In a long run with a large model, a single bad step can do much more, which is why the clip is kept as cheap insurance.`}</p>
      </>
    ),
    stage: at(9, <SpikeMovie />),
    takeaway: `Step ${D.SPS}: ${f2(S.updNo[D.SPI] / S.updBase[D.SPI], 1)}× a normal step unclipped, ${f2(S.updCl[D.SPI] / S.updBase[D.SPI], 1)}× clipped; final validation ${f3(M.noVal)} against ${f3(M.clVal)} (10 seeds, toy).`,
  },
  {
    title: 'Eval mode: switch dropout off to measure',
    body: (
      <>
        <p className="lsn-definition"><b>Eval mode</b> turns off the parts of a network that behave randomly in training, such as dropout, and tells the code not to keep gradients (<code>no_grad</code>).</p>
        <p><b>In plain words:</b> a model with some units muted at random gives a slightly different answer every time you ask.</p>
        <p>{`Four hidden outputs (.6, −.3, .8, .1) and output weights (1, .5, −.8, .4), assumed. Eval: .60 − .15 − .64 + .04 = ${f2(D.ZEV, 2)} and the probability is ${f3(D.PEV)}. In training mode with dropout .2 a mask keeps three units and scales them by 1.25 (assumed mask): .75 + 0 − .80 + .05 = ${f2(D.ZTR, 2)}, probability ${f3(D.PTR)}. Same input, same weights, two answers. Layer normalisation keeps no batch statistics, so it gives the same output in both modes; a layer that does, such as batch normalisation, changes in both ways.`}</p>
        <p>{`On the trained net, validation loss is ${f3(B.evalOff)} with dropout off and ${f3(B.evalOn)} left on (mean of 50 masks). Over ten seeds: ${f3(M.off)} off, ${f3(M.on)} on, and on is worse in ${M.onWorse} of 10. With it left on the number is also different on every call, so you cannot compare two checkpoints with it. Switch to eval mode before validating and back to training mode before the next step. A loop with a missing switch is one of the patterns in `}<LL to="lc-debugging-training-runs">Debugging Training Runs</LL>{`.`}</p>
      </>
    ),
    stage: at(10, <EvalMovie />),
    takeaway: `Validation loss: dropout off ${f3(M.off)}, on ${f3(M.on)} (10 seeds); on is worse in ${M.onWorse} of 10.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does clipping the global norm do?</dt><dd>Scales the whole gradient by limit ÷ length when the length is over the limit: {f3(D.GN0)} became 1.000 with the direction kept. On clean batches of the toy it fired {B.clipped} times in {D.TOTAL}.</dd></dl>
        <dl className="lsn-qa"><dt>Why is the first AdamW step the same with or without a clip?</dt><dd>m̂ ÷ √v̂ is the sign of the gradient on step 1: (1, −1) either way. The two runs were {f3(gap5)} apart after five steps.</dd></dl>
        <dl className="lsn-qa"><dt>What does decoupled decay change?</dt><dd>It applies λ to the weight, not the gradient. Folded in, λ = .1 and .001 both ended at {f3(d1.l2[100])}; decoupled, {f3(d1.dc[100])} and {f3(d2.dc[100])}.</dd></dl>
        <dl className="lsn-qa"><dt>What goes wrong if the gradient is not cleared?</dt><dd>The buffer sums: after batch 2 it held {f2(D.ZA[1].used, 1)} instead of {f2(D.ZR[1].g, 1)}, and the weight overshot its target of 3 on step 3.</dd></dl>
        <dl className="lsn-qa"><dt>How much memory does AdamW in mixed precision need per weight?</dt><dd>2 + 2 + 4 + 4 + 4 = {D.BPP} bytes: {f2((D.NM * D.BPP) / 1e9, 2)} GB for 100 million weights before any activation. More on sharding: <LL to="lc-pretraining-llms-from-scratch">pretraining</LL>.</dd></dl>
        <dl className="lsn-qa"><dt>Why keep an fp32 master copy?</dt><dd>bf16 marks near 1.0 are .0078 apart: {D.NU} updates of 1e−4 left a bf16-only weight at {f2(D.LOWP, 1)}, the master reached {f4(D.MASTER)}.</dd></dl>
        <dl className="lsn-qa"><dt>Why a residual wire?</dt><dd>It makes the per-block factor 1 + a small number instead of a number below 1: after 50 blocks {D.sc(D.CH50.plain)} against {f2(D.CH50.res, 2)} in the scalar example; in the toy nets {D.sc(dl('sigmoid', 0))} against {f2(dl('pre', 0), 2)} at block 1.</dd></dl>
        <dl className="lsn-qa"><dt>Does the clip improve the final loss?</dt><dd>Not in this toy: {f3(M.noVal)} unclipped, {f3(M.clVal)} clipped. It shrank the bad step from {f2(M.updNo, 2)}× to {f2(M.updCl, 2)}× a normal step. The neighbours: <LL to="lc-optimizers">optimizers</LL>, <LL to="lc-loss-functions">loss functions</LL>, <L to="training-fine-tuning/training-deep-neural-networks">the page</L>.</dd></dl>
      </>
    ),
    stage: at(11, <RecapMovie />),
    takeaway: 'Clip, AdamW, decay, zeroing, sixteen bytes, number formats, depth, normalisation, one run, a bad batch, eval mode.',
  },
];

export default function LcTrainingDeepNeuralNetworksPractice({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS_} next={next} />;
}
void f4;
