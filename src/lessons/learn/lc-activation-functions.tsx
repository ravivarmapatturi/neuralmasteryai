import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CatalogMovie, CollapseMovie, DeadMovie, SatMovie, VanishMovie, ZigMovie } from '../three/learn/ActMovies';
import { ChooseMovie, GateMovie, GluMovie, PieceMovie, SmoothMovie, SoftMovie } from '../three/learn/ActMovies2';
import {
  BIG_NAIVE, BIG_STABLE, COLLAPSE, FFN_GATED, FFN_PLAIN, GELU_APPROX, LINE, MINS, SAT, SIGMOID_SUM, SMOOTH_W, act, deadAt, fit, pieceFit, row, slopeJump, smoothFit, soft, vanish, zig,
} from '../three/learn/actStoryData';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), pc = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const ex = (v: number) => v.toExponential(1);

const FLOW = ['Why bend', 'The curves', 'Saturation', 'Vanishing', 'Zero-centred', 'Dead units', 'Pieces', 'Smooth gates', 'Smooth fits', 'Softmax', 'Gated FFN', 'Choosing'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Activation functions flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const c8 = COLLAPSE[3], c1 = COLLAPSE[0];
const relu2 = fit([8, 8], 'relu', 1000, 5);
const sg = vanish('sigmoid'), th = vanish('tanh'), rl = vanish('relu'), ge = vanish('gelu');
const zs = zig('sigmoid'), zt = zig('tanh');
const d4 = deadAt(-4), d6 = deadAt(-6), d8 = deadAt(-8);
const sat = (s: number) => SAT.find((q) => q.s === s)!;
const p2 = pieceFit(2), p4 = pieceFit(4), p8 = pieceFit(8), p16 = pieceFit(16);
const sm = { relu: smoothFit('relu'), gelu: smoothFit('gelu'), silu: smoothFit('silu') };
const t025 = soft(0.25), t1 = soft(1), t4 = soft(4);

const STEPS: LessonStep[] = [
  {
    title: 'Why the network must bend',
    body: (
      <>
        <p className="lsn-definition">An <b>activation function</b> is the small non-linear function every neuron applies to its weighted sum. It is what lets a network draw anything other than a straight line.</p>
        <p>{`First, one input worked by hand. Take x = 2 into layer 1 with w₁ = 1.5, b₁ = 0.5: z₁ = 1.5 × 2 + 0.5 = 3.5. Feed that to layer 2 with w₂ = −2, b₂ = 1: z₂ = −2 × 3.5 + 1 = −6. Now collapse it: slope w₂w₁ = −3, intercept w₂b₁ + b₂ = 0, so one line gives −3 × 2 + 0 = −6, the same answer. Put a ReLU after layer 1 and try x = −2: z₁ = 1.5 × (−2) + 0.5 = −2.5, ReLU turns it into 0, so z₂ = −2 × 0 + 1 = 1, while the single line would say 6. The bend changed the answer, so no single line can copy this network.`}</p>
        <p>{`The same example now runs through this whole lesson: a tiny network that must fit 25 noisy points on a wavy curve. A neuron computes z = w x + b and passes it on. Stack two such layers with nothing in between and the output is w₂(w₁x + b₁) + b₂, which is just another straight line with slope w₂w₁. Press the depth pills: with ${c1.depth}, 2, 4 or ${c8.depth} linear layers the picture never changes, because the weights multiply into a single slope, ${f3(c8.w)}, and the error stays stuck at ${f3(LINE.mse)}, however deep the stack.`}</p>
        <p>{`Now press "2 layers + ReLU". Putting one bend (max(0, z)) after each hidden layer lets the line follow the wave, and the error falls to ${f3(relu2.mse)}, ${(LINE.mse / relu2.mse).toFixed(0)} times smaller. The activation is the only thing that makes depth worth having.`}</p>
        <Tex block>{String.raw`\mathbf{W}_2(\mathbf{W}_1\mathbf{x}+\mathbf{b}_1)+\mathbf{b}_2 = (\mathbf{W}_2\mathbf{W}_1)\mathbf{x} + (\mathbf{W}_2\mathbf{b}_1+\mathbf{b}_2)`}</Tex>
      </>
    ),
    stage: at(0, <CollapseMovie />),
    takeaway: 'Linear layers stacked are one linear layer; the bend between them is what depth buys.',
  },
  {
    title: 'The curves and their slopes',
    body: (
      <>
        <p>{`One neuron by hand first. Weight w = 0.8, bias b = −1.5, input x = 2.5, so z = 0.8 × 2.5 − 1.5 = 0.5. Sigmoid: 1 / (1 + e^−0.5) = ${f3(act('sigmoid').f(0.5))}, and its slope is σ(1 − σ) = ${f3(act('sigmoid').d(0.5))}. ReLU: max(0, 0.5) = 0.5 with slope 1. Now a negative input, z = −1: sigmoid gives ${f3(act('sigmoid').f(-1))} with slope ${f3(act('sigmoid').d(-1))}, ReLU gives 0 with slope 0, GELU gives ${f3(act('gelu').f(-1))} with slope ${f3(act('gelu').d(-1))}. Whatever gradient arrives from above is multiplied by that slope before it goes on. The probe below repeats this at every z.`}</p>
        <p>{`An activation has two jobs. On the way forward it bends the signal. On the way back its slope multiplies the gradient that passes through it: δ below = (Wᵀ δ above) ⊙ φ′(z). So every curve needs to be read together with its slope. The upper plot is the output, the lower plot is the slope, and a probe walks from z = −4 to 4 reading both. All eight are drawn faintly behind the one you pick.`}</p>
        <p>{`The step function has slope 0 everywhere, so gradient descent can never learn through it. Sigmoid squashes into (0, 1) and its slope never exceeds ${f2(row('sigmoid').peak)}. Tanh is a rescaled sigmoid, range (−1, 1), peak slope ${f2(row('tanh').peak)}. ReLU is z when positive and 0 otherwise: slope 1 or 0. Leaky ReLU leaks a slope of 0.01 on the negative side, ELU bends smoothly to −1. GELU and SiLU are smooth and dip slightly below zero. Press each one and watch how its slope curve behaves at the two ends.`}</p>
      </>
    ),
    stage: at(1, <CatalogMovie initial="sigmoid" />),
    takeaway: 'Read every activation as a pair: the curve forward, the slope backward.',
  },
  {
    title: 'Saturation: big weights flatten the slope',
    body: (
      <>
        <p>{`Sigmoid and tanh go flat at both ends. A slope under 5% of its peak counts as saturated; for sigmoid that is |z| beyond ${f2(row('sigmoid').sat!)}. Where do the inputs land? The blue bars show where 4,000 pre-activations fall when a layer's weights are scaled up. At normal scale almost none are saturated (${pc(sat(1).sat.sigmoid)} of sigmoid units). Scale the weights by 3 and ${pc(sat(3).sat.sigmoid)} are stuck; by 10 and ${pc(sat(10).sat.sigmoid)} are, and the layer's average slope has collapsed to ${f3(sat(10).meanSlope.sigmoid)}.`}</p>
        <p>{`Tanh behaves the same way (${pc(sat(10).sat.tanh)} saturated at ×10). ReLU never saturates on the positive side, its slope stays 1, but about ${pc(sat(1).dead, 0)} of its inputs sit in the zero-slope half, the cost we meet in step 6. This is why initial weights are chosen small, in proportion to 1/√fan-in.`}</p>
      </>
    ),
    stage: at(2, <SatMovie />),
    takeaway: 'A saturated unit passes almost no gradient back, whatever the loss says.',
  },
  {
    title: 'Slopes multiply through depth',
    body: (
      <>
        <p>{`One small slope is harmless. Ten in a row are not, because the backward pass multiplies them. The movie sends one unit of gradient backwards through a seeded 10-layer network of width 32 and measures its size at each layer (geometric mean of 10 runs). With sigmoid the gradient reaching layer 1 is ${ex(sg.g[0])}: a millionth of what the output sent. Each layer keeps about ${Math.pow(sg.g[0] / sg.g[9], 1 / 9).toFixed(2)} of it, close to the 0.25 ceiling of the slope.`}</p>
        <p>{`Tanh with the same initialisation keeps ${f2(th.g[0])} at layer 1 because its slope is 1 near zero. ReLU with He initialisation keeps ${f2(rl.g[0])}: each active unit passes the gradient on unchanged. GELU, whose slope in the middle is about 0.5, keeps ${ex(ge.g[0])}. This decay, not a lack of data, is why networks deeper than a few sigmoid layers did not train until ReLU arrived around 2010.`}</p>
      </>
    ),
    stage: at(3, <VanishMovie />),
    takeaway: `Sigmoid hands layer 1 only ${ex(sg.g[0])} of the gradient; ReLU hands it ${f2(rl.g[0])}.`,
  },
  {
    title: 'Zero-centred outputs and the zig-zag',
    body: (
      <>
        <p>{`Sigmoid outputs are always positive, with mean ${f2(zs.means[0])}. Consider one neuron in the next layer with two weights. Its gradient for weight i is δ · hᵢ, where hᵢ is the incoming activation. If every hᵢ is positive, both weights receive the same sign, δ's, so a single step can only move up-and-right or down-and-left. To reach best weights that need one weight up and one down, descent has to zig-zag.`}</p>
        <p>{`The movie runs real gradient descent on the loss built from the sampled activations. The grey rings are loss contours. With sigmoid inputs (mean ${f2(zs.means[0])}) the rings are long thin ovals and the path needs ${zs.steps} steps. With tanh inputs (mean ${f2(zt.means[0])}) the rings are nearly round and it arrives in ${zt.steps}. Same learning rate rule, same target, only the activation upstream differs.`}</p>
      </>
    ),
    stage: at(4, <ZigMovie />),
    takeaway: `Centred inputs make round loss rings: ${zt.steps} steps with tanh against ${zs.steps} with sigmoid.`,
  },
  {
    title: 'Dead ReLUs: units that never fire again',
    body: (
      <>
        <p>{`ReLU's slope is exactly 0 for z < 0. If a unit's input is negative on every example it gets zero gradient, its weights never change, and it stays negative. Picture one oversized update that pushes every bias down. The grid shows 200 units of a seeded layer checked on 2,000 inputs: before the update every unit fires on about half of them. After a shift of −4, ${pc(d4.dead.relu)} of the units are dead. At −6, ${pc(d6.dead.relu, 0)}. At −8, ${pc(d8.dead.relu, 0)}. It is a cliff, not a slope.`}</p>
        <p>{`Switch the activation. Leaky ReLU leaves a slope of 0.01 on the negative side, so at −6 no unit is fully dead, though only ${pc(d6.flow.leaky)} of the gradient survives. ELU keeps ${pc(d6.flow.elu)}. A trickle is enough: gradient can still bring the units back. The first thing to try for dead units is a lower learning rate.`}</p>
      </>
    ),
    stage: at(5, <DeadMovie />),
    takeaway: 'A dead ReLU gets zero gradient forever; a small leak is enough to revive it.',
  },
  {
    title: 'A ReLU network is a chain of straight pieces',
    body: (
      <>
        <p>{`Each ReLU unit contributes one bend, at x = −b / w, where its input crosses zero. So a one-hidden-layer ReLU network is a curve made of straight pieces, with at most one new bend per unit. Press the widths. ${p2.units} units made ${p2.kinks.length} bends inside the data and an error of ${p2.f ? p2.mse.toFixed(4) : ''}; ${p4.units} units ${p4.kinks.length} bends (${p4.mse.toFixed(4)}); ${p8.units} units ${p8.kinks.length} bends (${p8.mse.toFixed(4)}); ${p16.units} units ${p16.kinks.length} bends (${p16.mse.toFixed(4)}).`}</p>
        <p>{`The alternating colours mark the straight pieces. More units means more pieces and a closer fit, which is how a network of lines approximates a curve. In two dimensions the bends become lines that cut the plane into regions, and in deep ReLU networks the number of regions grows very fast with depth, which is one view of why depth helps.`}</p>
      </>
    ),
    stage: at(6, <PieceMovie />),
    takeaway: 'k bends make k + 1 straight pieces; width buys more pieces.',
  },
  {
    title: 'Smooth gates: GELU and SiLU',
    body: (
      <>
        <p>{`GELU and SiLU take a different route from ReLU: they multiply the input by a smooth gate between 0 and 1. For GELU the gate is Φ(z), the chance that a standard normal variable is below z; for SiLU it is σ(z). When z is large the gate is 1 and the output is z. When z is very negative the gate is 0. In between, the product dips below zero: GELU to ${f3(MINS.gelu.v)} at z = ${MINS.gelu.at.toFixed(2)}, SiLU to ${f3(MINS.silu.v)} at z = ${MINS.silu.at.toFixed(2)}.`}</p>
        <Tex block>{String.raw`\text{GELU}(z) = z\,\Phi(z), \qquad \text{SiLU}(z) = z\,\sigma(z)`}</Tex>
        <p>{`Slightly negative inputs keep a small nonzero slope, so no unit is fully dead. A cheap form, z · σ(1.702 z), lies within ${GELU_APPROX.toFixed(3)} of the exact GELU. BERT and GPT-2 use GELU; many newer models use SiLU inside the gated block of the next-to-last step.`}</p>
      </>
    ),
    stage: at(7, <GateMovie />),
    takeaway: 'Smooth gate × input: no dead zone, a gentle dip below zero.',
  },
  {
    title: 'Smooth fits for smooth landscapes',
    body: (
      <>
        <p>{`Fit the same 25 points with the same ${SMOOTH_W}-unit network but change only the activation. All three reach a similar error (ReLU ${sm.relu.mse.toFixed(4)}, GELU ${sm.gelu.mse.toFixed(4)}, SiLU ${sm.silu.mse.toFixed(4)}), but the lower plot shows what the slope of the fitted curve looks like. ReLU's slope is a staircase with a biggest single jump of ${slopeJump(sm.relu.f).toFixed(2)}; GELU's changes gradually, biggest jump ${slopeJump(sm.gelu.f).toFixed(2)}; SiLU ${slopeJump(sm.silu.f).toFixed(2)}.`}</p>
        <p>{`A smooth slope means the loss surface the optimiser walks on has no sudden cliffs in its gradient. In small networks the difference is minor. In very large transformers, where training is stretched over hundreds of thousands of steps, the smoother surface is one of the reasons these activations became the default.`}</p>
      </>
    ),
    stage: at(8, <SmoothMovie />),
    takeaway: 'Same fit quality, but a smooth curve has a smooth slope.',
  },
  {
    title: 'Softmax and temperature',
    body: (
      <>
        <p>{`The activations so far work on one number. Softmax works on a whole vector of scores and turns it into probabilities that are positive and sum to 1. For four class scores 3.2, 1.1, 0.4 and −0.5: softmax(z)ᵢ = e^(zᵢ/T) / Σⱼ e^(zⱼ/T). At T = 1 the top class gets ${pc(t1.top)}. Dividing the scores by a small T sharpens it: T = 0.25 gives ${pc(t025.top)}. A large T flattens it: T = 4 gives ${pc(t4.top)}, and the entropy rises from ${f2(t1.ent)} to ${f2(t4.ent)} bits.`}</p>
        <p>{`Look at the cards. Applying sigmoid to each score separately gives numbers that sum to ${f2(SIGMOID_SUM)}, not 1, which is right for multi-label tasks but wrong for choosing one class. And softmax must subtract the largest score first: for scores 1000, 1001, 1002 the naive e^z overflows and returns ${BIG_NAIVE.map((v) => (Number.isNaN(v) ? 'NaN' : f2(v))).join(', ')}, while the stable version gives ${BIG_STABLE.map((v) => f3(v)).join(', ')}.`}</p>
      </>
    ),
    stage: at(9, <SoftMovie />),
    takeaway: 'Softmax: positive, sums to 1; T sharpens or flattens; subtract the max first.',
  },
  {
    title: 'Gated feed-forward blocks (GLU, SwiGLU)',
    body: (
      <>
        <p>{`A gated linear unit uses two projections of the same input: a = W₁x decides how much of v = W₃x gets through. The output is gate(a) × v. The only thing that changes between the variants is the gate: sigmoid for GLU, ReLU for ReGLU, GELU for GeGLU, SiLU for SwiGLU. In the movie the grey line is a, the amber curve is the gate, the blue line is v and the thick curve is their product. Where the gate is near 0 the value is switched off; where it is near 1 it passes.`}</p>
        <p>{`A gated block has three matrices instead of two, so to keep the cost the same the hidden width is cut from 4d to about 8d/3. With d = 512 that is ${FFN_GATED.hidden} against ${(4 * 512).toLocaleString('en-US')}, and ${FFN_GATED.params.toLocaleString('en-US')} parameters against ${FFN_PLAIN.params.toLocaleString('en-US')}. SwiGLU is the feed-forward block in most current LLMs.`}</p>
      </>
    ),
    stage: at(10, <GluMovie />),
    takeaway: 'Gate × value: one projection decides how much of the other passes.',
  },
  {
    title: 'Choosing one, and a quick check',
    body: (
      <>
        <p>{`Pick by the layer's job. Press each case to see the recommended curve against the one to avoid, with the number behind the advice. Hidden layers of CNNs: ReLU (gradient ${f2(rl.g[0])} at layer 1 against ${ex(sg.g[0])}). Transformer feed-forward blocks: SwiGLU or GELU. Binary output: sigmoid. One of K classes: softmax. Regression: no activation. Small or adversarial networks where units die: Leaky ReLU (it keeps ${pc(d6.flow.leaky)} of the gradient where ReLU keeps ${pc(d6.flow.relu)}).`}</p>
        <dl className="lsn-qa"><dt>Why does a network need a nonlinear activation?</dt><dd>Without it any stack of linear layers is one linear layer, so depth adds nothing: the 8-layer stack fit exactly like one line.</dd></dl>
        <dl className="lsn-qa"><dt>Why did sigmoid hidden layers make deep nets hard to train?</dt><dd>The slope is at most 0.25, slopes multiply through layers, and only {ex(sg.g[0])} of the gradient reached layer 1 of ten.</dd></dl>
        <dl className="lsn-qa"><dt>What is a dying ReLU and how do you fix it?</dt><dd>A unit whose input is negative on all data gets zero gradient forever. Lower the learning rate, use good initialisation, or use Leaky ReLU, ELU or GELU.</dd></dl>
        <dl className="lsn-qa"><dt>Why is zero-centring useful?</dt><dd>All-positive inputs give all weights the same gradient sign, so descent zig-zags; centred inputs give rounder loss rings.</dd></dl>
        <dl className="lsn-qa"><dt>What does a ReLU network compute?</dt><dd>A piecewise-linear function: each unit adds at most one bend.</dd></dl>
        <dl className="lsn-qa"><dt>What activation do current LLMs use?</dt><dd>SwiGLU in the feed-forward block (SiLU of one projection gating another); GELU in BERT and GPT-2.</dd></dl>
        <dl className="lsn-qa"><dt>Softmax for multi-label outputs?</dt><dd>No: softmax forces one distribution summing to 1. Use an independent sigmoid per label.</dd></dl>
      </>
    ),
    stage: at(11, <ChooseMovie />),
    takeaway: 'ReLU for CNNs, SwiGLU or GELU for transformers, sigmoid and softmax for outputs.',
  },
];

void def; void act;
export default function ActivationFunctionsLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
