import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ActivationMovie, ConvMovie, EmbeddingMovie, LinearMovie } from '../three/learn/LayersMovies1';
import { AttnLayerMovie, NormMovie, PoolMovie, RecurrentMovie } from '../three/learn/LayersMovies2';
import { DropoutMovie, HeadsMovie, ResidualMovie, StackMovie } from '../three/learn/LayersMovies3';
import {
  ACT_OUT, AT_OUT, AT_PARAMS, AT_ROW, AT_S, AVGP, BLOCK_TOTAL, BN_COLS, BN_OUT, BN_OUT2, COLLAPSE, CV, CV_LEN, CV_OUT, DR_MASK, DR_MEAN, DR_OUT, EMB_OUT, EMB_REAL, HD_BIN, HD_CE, HD_SOFT,
  IDS, LIN, LN_OUT, LN_OUT2, LN_ROWS, MAXP, P, RN1, RN2, RN_PARAMS, RS_F, RS_RES, RS_PLAIN, RS_Y, SHIFTED, STK_TOTAL, Y, big, real,
} from '../three/learn/layersStoryData';

const n = (v: number) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')).replace('-', '−');
const fv = (v: number[]) => `(${v.map(n).join(', ')})`;
const FLOW = ['Linear', 'Activation', 'Embedding', 'Convolution', 'Pooling', 'Recurrent', 'Attention', 'Normalisation', 'Dropout', 'Residual', 'Output heads', 'A whole stack', 'Interview check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Neural network layers flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const sci = (v: number) => v.toExponential(1).replace('e-', ' × 10⁻').replace('e+', ' × 10');

const STEPS: LessonStep[] = [
  {
    title: 'Linear: a row of weights per output',
    body: (
      <>
        <p className="lsn-definition">A <b>neural-network layer</b> is a small function with three facts worth knowing: what it computes, the shape that goes in and comes out, and how many numbers it learns. Reading any architecture is mostly reading those three facts layer by layer. The simplest layer is the <b>linear</b> (dense, fully connected) layer.</p>
        <p>{`Push one tiny input through it: x = ${fv(LIN.x)}, a layer with three inputs and two outputs, so a weight matrix of two rows and three columns plus two biases. Each output takes its own row of W, multiplies it against all of x, adds the products and adds its bias. Output 1 is 0.5×1 + 1×2 + (−0.5)×(−1) = 3, plus the bias −1, which gives ${n(Y[0])}. Output 2 is 1×1 + (−1.5)×2 + 0.5×(−1) = −2.5, plus 0.5, which gives ${n(Y[1])}. The shape went from (3) to (2), and the layer learned 3×2 + 2 = ${P.linear(3, 2)} numbers.`}</p>
        <p>{`In a real model the input is a whole batch, shape (B, 3), and the same eight numbers are applied to every row; the count never depends on B. The size is d_in × d_out + d_out, so Linear(512, 256) holds ${big(real('Linear'))} numbers and Linear(1024, 4096) holds ${big(P.linear(1024, 4096))}. Those matrix layers are where most of a network's parameters live.`}</p>
        <Tex block>{String.raw`y = Wx + b,\qquad \text{params} = d_\text{in}\,d_\text{out} + d_\text{out}`}</Tex>
      </>
    ),
    stage: at(0, <LinearMovie />),
    takeaway: 'Each output is one row of W against the whole input, plus a bias: d_in·d_out + d_out numbers.',
  },
  {
    title: 'Activation: the bend between layers',
    body: (
      <>
        <p>{`An activation is applied to each number on its own, so it keeps the shape and learns nothing. Take the output of the last step, z = ${fv(Y)}. ReLU keeps positives and zeroes negatives, giving ${fv(ACT_OUT[0].out)}. Sigmoid squeezes into 0 to 1: ${fv(ACT_OUT[1].out)}. Tanh squeezes into −1 to 1: ${fv(ACT_OUT[2].out)}. SiLU multiplies z by its own sigmoid, 2 × ${n(ACT_OUT[1].out[0])} and −2 × ${n(ACT_OUT[1].out[1])}, giving ${fv(ACT_OUT[3].out)}. The second scene marks the same two inputs as dots on the four curves, so each output is just the height of a curve.`}</p>
        <p>{`The reason to bother is that without a bend, depth buys nothing. Take a second layer W2 = [[1, 0.5], [−1, 1]] after the first (biases dropped to keep it exact). Two layers in a row give ${fv(COLLAPSE.two)}, and a single combined matrix W2·W1 gives exactly ${fv(COLLAPSE.one)}: they were one layer all along. Put a ReLU in the middle and the answer becomes ${fv(COLLAPSE.relu)}, which no single matrix could produce for every input. The shapes of the curves, and which one suits which place, are covered in `}<a href="/docs/deep-learning/activation-functions">activation functions</a>{`.`}</p>
      </>
    ),
    stage: at(1, <ActivationMovie />),
    takeaway: 'Applied to each number alone: no parameters, same shape, and the reason depth means anything.',
  },
  {
    title: 'Embedding: a number in, a row out',
    body: (
      <>
        <p>{`Words reach a network as whole numbers, ids, and a linear layer cannot read an id as a quantity. An embedding is a table with one row per id. Take a five-word vocabulary and rows of three numbers, so the table is 5 × 3 and holds ${P.embedding(5, 3)} learned numbers. The ids ${fv(IDS)} (“not good”) pick row 3, ${fv(EMB_OUT[0])}, and row 4, ${fv(EMB_OUT[1])}. The shape went from (2) whole numbers to (2, 3) decimals.`}</p>
        <p>{`The second scene shows why this is still ordinary matrix algebra: an id written as a one-hot row, a 1 in one place and zeros elsewhere, multiplied by the table, zeroes every row but one. Code skips the multiplying and reads the row directly, so the cost is memory, not arithmetic. The table is V × d: a vocabulary of 32,000 with 512 numbers per word is ${big(real('Embedding'))}, often the biggest single tensor in a small language model. The rows are learned like any weights, by the gradient that reaches them from the layers above.`}</p>
      </>
    ),
    stage: at(2, <EmbeddingMovie />),
    takeaway: 'A lookup table of V × d numbers: an id selects a row, no multiplication needed.',
  },
  {
    title: 'Convolution: one small filter, slid along',
    body: (
      <>
        <p>{`A convolution looks at a small window of neighbours with a short filter. Take a signal of length 6, ${fv(CV.x)}, and two filters of width 3. The first window is (1, 2, 0). Filter 1, (1, 0, −1), gives 1×1 + 0×2 + (−1)×0 = ${n(CV_OUT[0][0])}. Filter 2, (0.5, 0.5, 0.5), gives 1.5, and its bias of 0.5 makes it ${n(CV_OUT[1][0])}. Then the window slides one place and the same six filter numbers are used again; there are (6 − 3)/1 + 1 = ${CV_LEN} windows, so the output is ${fv(CV_OUT[0])} from filter 1 and ${fv(CV_OUT[1])} from filter 2. The shape went from (1, 6) to (2, ${CV_LEN}) and the layer learned 2×1×3 + 2 = ${P.conv(1, 2, 3, 1)} numbers.`}</p>
        <p>{`The point is that the count depends on the filter and not on the signal: a signal of length 600 would give 598 outputs per filter and still use eight numbers. In two dimensions the same idea gives Conv2d(3, 64, 3) with 64×3×9 + 64 = ${big(P.conv(3, 64, 3, 2))} numbers, whatever the image size. Strides, padding, receptive fields and what the filters learn have their own page: `}<a href="/docs/deep-learning/cnns">convolutional networks</a>{`.`}</p>
        <Tex block>{String.raw`n_\text{out} = \left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1`}</Tex>
      </>
    ),
    stage: at(3, <ConvMovie />),
    takeaway: 'A short filter reused at every position: out·in·k + out numbers, whatever the input length.',
  },
  {
    title: 'Pooling: shrink by summarising neighbours',
    body: (
      <>
        <p>{`Pooling replaces each window of neighbours with one number and has nothing to learn. Take the convolution output from the last step, filter 1 giving ${fv(CV_OUT[0])}, and a window of 2 with a stride of 2. The first pair (1, 3) has a maximum of 3 and a mean of 2; the second pair (−3, −2) has a maximum of −2 and a mean of −2.5. Max pooling therefore gives ${fv(MAXP[0])} and average pooling ${fv(AVGP[0])}; filter 2 gives ${fv(MAXP[1])} and ${fv(AVGP[1])}. The shape went from (2, 4) to (2, 2).`}</p>
        <p>{`Max keeps the strongest hit in the neighbourhood, average keeps the typical level. Pooling forgives a small shift, but only a small one: shift the signal one place to the right and filter 1 gives ${fv(SHIFTED.conv)}, whose max pool is ${fv(SHIFTED.max)} instead of ${fv(MAXP[0])}. The peak of 3 moved across into the next pair, so a shift inside a pair is forgiven and a shift across two pairs is not.`}</p>
      </>
    ),
    stage: at(4, <PoolMovie />),
    takeaway: 'Summarise each window by its max or mean: halves the length, learns nothing.',
  },
  {
    title: 'Recurrent: one cell, reused at every step',
    body: (
      <>
        <p>{`A recurrent layer reads a sequence one element at a time, carrying a small state. Take a state h = ${fv(RN1.h0)} and an input x = ${fv(RN1.x)}. The matrix W looks at the state and gives ${fv(RN1.wh)}; the matrix U looks at the input and gives ${fv(RN1.ux)}; adding the bias (0.1, −0.1) gives z = ${fv(RN1.z)}; tanh squeezes it into the new state ${fv(RN1.h)}. The next element, ${fv(RN2.x)}, goes through the very same W, U and b and gives ${fv(RN2.h)}.`}</p>
        <p>{`That reuse is the whole trick: the hand step has 4 + 4 + 2 = ${RN_PARAMS.hand} numbers whether the sequence has two elements or two thousand. PyTorch keeps a second bias vector, so RNN(2, 2) reports ${RN_PARAMS.rnn}. A GRU has three such blocks (${RN_PARAMS.gru}) and an LSTM four (${RN_PARAMS.lstm}), which is why LSTM(128, 256) holds ${big(real('LSTM'))} numbers and GRU(128, 256) ${big(real('GRU'))}. How the gates work, and why the learning signal fades along the chain, is worked through in `}<a href="/docs/deep-learning/sequence-models">sequence models</a>{`.`}</p>
      </>
    ),
    stage: at(5, <RecurrentMovie />),
    takeaway: 'One cell reused per step: 1×, 3× or 4× the blocks for RNN, GRU or LSTM.',
  },
  {
    title: 'Attention: every position reads every other',
    body: (
      <>
        <p>{`Attention lets each position decide whom to read. Take three words, each a two-number vector, and three small matrices that turn each word into a query, a key and a value. For the last word, “sat”, the query is ${fv([2, 0])}. Its dot product with the keys of the three words is (2, 0, 2); divided by √2 that is ${fv(AT_S[2])}; e raised to those and normalised gives the weights ${fv(AT_ROW.w)}, and the weighted sum of the values is ${fv(AT_OUT)}. The word read a blend of all three, mostly “the” and “sat”.`}</p>
        <p>{`The second scene draws that for every row of the grid. Free attention lets every word read every word; a causal mask sets the scores of future words to −∞ before the softmax, so their weights are exactly 0 and each row still adds up to 1. The layer holds four projections (query, key, value and output), each d×d plus d biases: for d = 2 that is ${AT_PARAMS.toy}, for d = 512 it is ${big(AT_PARAMS.real)}, and it does not change with the number of words. The full story, with heads, positions and the transformer block around it, is in `}<a href="/docs/deep-learning/attention-transformers">attention and transformers</a>{`.`}</p>
        <Tex block>{String.raw`\text{Attention}(Q,K,V)=\text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V`}</Tex>
      </>
    ),
    stage: at(6, <AttnLayerMovie />),
    takeaway: 'Scores, softmax weights, a weighted sum of values; a mask zeroes the future.',
  },
  {
    title: 'Normalisation: BatchNorm and LayerNorm on one batch',
    body: (
      <>
        <p>{`Both layers do the same thing to their numbers: subtract a mean, divide by a standard deviation, then scale by a learned γ and shift by a learned β. They differ only in which numbers share the statistics. Take a batch of three examples with three features each: (2, 4, 6), (1, 7, 4) and (6, 1, 5).`}</p>
        <p>{`BatchNorm works down a column, one feature across the batch. Feature a is (2, 1, 6), with a mean of ${n(BN_COLS[0].m)}, a variance of ${n(BN_COLS[0].v)} and a standard deviation of ${n(BN_COLS[0].s)} (the tiny 10⁻⁵ added for safety changes nothing visible), so it becomes ${fv(BN_COLS[0].z)}. LayerNorm works along a row, one example across its features. Example 1 is (2, 4, 6), with mean ${n(LN_ROWS[0].m)}, variance ${n(LN_ROWS[0].v)} and standard deviation ${n(LN_ROWS[0].s)}, so it becomes ${fv(LN_ROWS[0].z)}. The shape stays (3, 3); the two layers learn 3 + 3 = ${P.norm(3)} numbers each (γ and β), and BatchNorm also keeps a running mean and variance for use after training.`}</p>
        <p>{`The practical difference shows when the batch changes. Replace the third example with (10, 1, 5). BatchNorm's output for example 1 moves from ${fv(BN_OUT[0])} to ${fv(BN_OUT2[0])}, because its column statistics changed; LayerNorm's output for example 1 stays ${fv(LN_OUT[0])}, still ${fv(LN_OUT2[0])}, because it never looked at the other examples. That is why BatchNorm is awkward with tiny batches and why transformers, which see one sequence at a time, use LayerNorm. LayerNorm(512) holds ${big(real('LayerNorm'))} numbers.`}</p>
      </>
    ),
    stage: at(7, <NormMovie />),
    takeaway: 'Same formula, different axis: BatchNorm down a column, LayerNorm along a row.',
  },
  {
    title: 'Dropout: a random mask, only while training',
    body: (
      <>
        <p>{`Dropout switches units off at random so no unit can rely on a particular neighbour. Take h = ${fv([2, 4, -2, 6])} and p = 0.5. A seeded draw keeps each unit with chance 0.5 and gives the mask ${fv(DR_MASK)}. The survivors are multiplied by 1/(1 − 0.5) = 2 to make up for the dropped ones, so the output is ${fv(DR_OUT)}. At test time the layer does nothing at all: the output is h itself. It has no parameters and does not change the shape.`}</p>
        <p>{`Why the ×2: averaged over ${big(2000)} random masks (a seeded draw, so the figure is approximate) the output is ${fv(DR_MEAN)}, close to the original (2, 4, −2, 6). Each pass draws a fresh mask, and calling model.eval() is what turns the layer off. How much dropout to use, and how it sits with weight decay and initialisation, is on the page about `}<a href="/docs/deep-learning/initialization-regularization-scheduling">initialisation, regularisation and scheduling</a>{`.`}</p>
      </>
    ),
    stage: at(8, <DropoutMovie />),
    takeaway: 'Drop at random, double the survivors, switch off at test time: no parameters.',
  },
  {
    title: 'Residual: add the change to what you had',
    body: (
      <>
        <p>{`A residual connection is wiring, not a layer with weights. The block computes F(x) and the output is y = x + F(x). With x = ${fv([1, 2, -1])} and a small layer F that gives ${fv(RS_F)}, the output is ${fv(RS_Y)}: each number plus its change. The only requirement is that both roads have the same shape, and the plus adds no parameters.`}</p>
        <p>{`What it buys is trainability at depth. Suppose each block on its own passes back a signal scaled by 0.1 (an illustrative figure, not a measurement). Stacked plainly, ten blocks leave ${sci(RS_PLAIN[2])} of the signal and twenty leave ${sci(RS_PLAIN[3])}. With the skip each block scales by 1 + 0.1 = 1.1, so ten blocks give ${sci(RS_RES[2])} and twenty ${sci(RS_RES[3])}: the road that skips the layer carries the learning signal straight back. Residuals plus normalisation are the frame of every transformer block.`}</p>
      </>
    ),
    stage: at(9, <ResidualMovie />),
    takeaway: 'y = x + F(x): a road that skips the layer, so deep stacks still learn.',
  },
  {
    title: 'Output heads: the last layer matches the task',
    body: (
      <>
        <p>{`The last layer turns the network's final vector into an answer of the right kind. For a choice among classes, take logits z = (2, 1, 0.1). e raised to each is (7.39, 2.72, 1.11), which sum to ${n(HD_SOFT.sum)}, so the probabilities are ${fv(HD_SOFT.w)}. If the true class is class 0, the loss is −ln ${n(HD_SOFT.w[0])} = ${n(HD_CE)}. For a yes or no, one logit of 2 passes through a sigmoid and becomes ${n(HD_BIN)}. For a plain number, as in regression, there is no activation and the answer is the logit itself.`}</p>
        <p>{`In every case the head is a Linear layer sized by the answer: Linear(2, 3) holds 2×3 + 3 = ${P.linear(2, 3)} numbers, and a head from 512 features to 1,000 classes holds ${big(P.linear(512, 1000))}. Softmax adds none. Frameworks usually fuse the softmax into the loss, so the head returns the raw logits; the losses and why they pair with these activations are on the page about `}<a href="/docs/deep-learning/loss-functions">loss functions</a>{`.`}</p>
      </>
    ),
    stage: at(10, <HeadsMovie />),
    takeaway: 'A Linear layer sized by the answer, then softmax, sigmoid or nothing.',
  },
  {
    title: 'A whole stack, counted',
    body: (
      <>
        <p>{`Put the pieces in a row and the counting is just addition. A tiny model reads two word ids, looks each up in an Embedding(5, 3), averages the two rows into one vector of 3, applies Linear(3, 2), LayerNorm(2) and a ReLU, then a Linear(2, 3) head. The shapes run (2) → (2, 3) → (3) → (2) → (2) → (2) → (3). The counts are 15 for the embedding, 8 for the first linear layer, 4 for the norm, 0 for the averaging and ReLU, and 9 for the head: ${STK_TOTAL} learned numbers in all.`}</p>
        <p>{`At real size the picture is the same with bigger bars. One transformer block with d = 512 and a feed-forward width of 2,048 holds ${big(BLOCK_TOTAL)} numbers, almost all of it in four matrices; the two LayerNorms together add only 2,048. The 32,000 × 512 embedding in front of it holds ${big(EMB_REAL)}, as much as ${(EMB_REAL / BLOCK_TOTAL).toFixed(1)} blocks. Reading a model is mostly this arithmetic: which layers, which shapes, and where the numbers are.`}</p>
      </>
    ),
    stage: at(11, <StackMovie />),
    takeaway: 'Add the per-layer counts: matrices and tables hold the numbers, norms and activations hold almost none.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Parameters of Linear(1024, 4096)?</dt><dd>1024 × 4096 + 4096 = {big(P.linear(1024, 4096))}. The small case: Linear(3, 2) is 3×2 + 2 = {P.linear(3, 2)}.</dd></dl>
        <dl className="lsn-qa"><dt>Why is an activation needed between two linear layers?</dt><dd>Without one they collapse into one matrix: here W2(W1x) = {fv(COLLAPSE.two)} = (W2W1)x = {fv(COLLAPSE.one)}. With a ReLU between them the result is {fv(COLLAPSE.relu)}.</dd></dl>
        <dl className="lsn-qa"><dt>What is an embedding, in one line?</dt><dd>A V × d table; an id picks a row (ids {fv(IDS)} gave rows {fv(EMB_OUT[0])} and {fv(EMB_OUT[1])}). Embedding(32,000, 512) is {big(real('Embedding'))} numbers.</dd></dl>
        <dl className="lsn-qa"><dt>How does a convolution's size depend on the input?</dt><dd>It does not: out·in·k + out, here 2×1×3 + 2 = {P.conv(1, 2, 3, 1)}, for a signal of length 6 or 600. Only the output length changes, {CV_LEN} against 598.</dd></dl>
        <dl className="lsn-qa"><dt>Max against average pooling?</dt><dd>Max keeps the strongest hit ({fv(MAXP[0])}), average the typical level ({fv(AVGP[0])}); neither has parameters.</dd></dl>
        <dl className="lsn-qa"><dt>Why does an LSTM have four times the RNN's weights?</dt><dd>Three gates and a candidate each have their own input and recurrent matrices and biases: RNN(2, 2) is {RN_PARAMS.rnn}, GRU {RN_PARAMS.gru} (three blocks), LSTM {RN_PARAMS.lstm} (four).</dd></dl>
        <dl className="lsn-qa"><dt>How does a causal mask work, and what does attention cost in parameters?</dt><dd>Future scores become −∞ before the softmax, so their weights are exactly 0. Multi-head attention with d = 512 has 4·(512² + 512) = {big(AT_PARAMS.real)} parameters, whatever the sequence length.</dd></dl>
        <dl className="lsn-qa"><dt>BatchNorm against LayerNorm?</dt><dd>BatchNorm normalises each feature across the batch, so example 1 changed from {fv(BN_OUT[0])} to {fv(BN_OUT2[0])} when another example changed; LayerNorm normalises each example across its features and stayed {fv(LN_OUT2[0])}.</dd></dl>
        <dl className="lsn-qa"><dt>Why scale by 1/(1 − p) in dropout?</dt><dd>It keeps the average level: over many masks the output averaged {fv(DR_MEAN)} against the original (2, 4, −2, 6). At test time the layer is the identity.</dd></dl>
        <dl className="lsn-qa"><dt>Why do residual connections help?</dt><dd>The skip adds a 1 to each block's slope: with a block slope of 0.1, twenty plain blocks leave {sci(RS_PLAIN[3])} of the signal, twenty residual ones {sci(RS_RES[3])} (illustrative slope).</dd></dl>
        <dl className="lsn-qa"><dt>How do you size an output head?</dt><dd>A Linear layer with one output per class, then softmax: Linear(2, 3) = {P.linear(2, 3)} numbers, probabilities {fv(HD_SOFT.w)}, loss {n(HD_CE)} for the true class 0.</dd></dl>
        <dl className="lsn-qa"><dt>Where do a transformer block's parameters live?</dt><dd>In the matrices: {big(BLOCK_TOTAL)} per block at d = 512, with the two norms only 2,048 of them.</dd></dl>
      </>
    ),
    stage: at(12, <StackMovie />),
    takeaway: 'For every layer know one worked example: shape in, shape out, and the count.',
  },
];

export default function NnLayersLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
void AT_PARAMS; void LN_OUT;
