import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { EmbedMovie, MixMovie, QkvMovie, ScoreMovie, SoftmaxMovie } from '../three/learn/AttnMovies1';
import { AddNormMovie, HeadsMovie, MaskMovie, ScaleMovie } from '../three/learn/AttnMovies2';
import { FamiliesMovie, FfnMovie, KvMovie, NextTokenMovie, StackMovie } from '../three/learn/AttnMovies3';
import {
  CROSS, CROSS_HAND_I, DEC_Q, FFN, HAND, HEAD_A, KV_BYTES_PER_TOKEN, LN1, MASK_HAND, MODELS, NEXT, OUT_ALL, PE, QI, Q, RES1, S_ALL, SCALE_HAND, SCALE_RUN, W1, X, EMB, termsOf,
} from '../three/learn/attnStoryData';

const f2 = (v: number) => v.toFixed(2);
const v4 = (v: number[]) => `(${v.map(f2).join(', ')})`;
const FLOW = ['Embeddings', 'Q, K, V', 'Scores', 'Softmax', 'Mix values', 'Why ÷ √d', 'Causal mask', 'Multi-head', 'Add & norm', 'Feed-forward', 'The block', 'Three families', 'Next word', 'Cost & cache'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Transformer flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const h = HAND, M = MASK_HAND, S = SCALE_HAND, N_ = NEXT(), CR = CROSS[CROSS_HAND_I], R_ = SCALE_RUN();
const g = MODELS[1];
const mb = (KV_BYTES_PER_TOKEN / 1048576).toFixed(1);

const STEPS: LessonStep[] = [
  {
    title: 'Words become vectors, and positions are added',
    body: (
      <>
        <p className="lsn-definition">A <b>transformer</b> is a network that turns a sequence of words (tokens) into vectors and then, block after block, lets every word gather information from the others (<b>attention</b>) and think about it (a small <b>feed-forward network</b>). This lesson follows one tiny sentence, "the cat sat down", through the whole machine, with vectors of only four numbers so that every step can be done by hand.</p>
        <p>{`Each word starts as a row of a learned table, its embedding. For "cat" that row is e = ${v4(EMB[1])}. The trouble is that attention, as the next steps show, does not know the order of the words, so we also add a code for the position. The code is built from waves: the first two numbers are sin(p) and cos(p), and the last two are sin(p/100) and cos(p/100), which turn a hundred times more slowly. "cat" is at position 1, so p = (sin 1, cos 1, sin 0.01, cos 0.01) = ${v4(PE[1])}. Add them number by number and the input vector is x = ${v4(X[1])}.`}</p>
        <p>The second scene plots the four waves, the third shows the same recipe with sixteen numbers, where the fast and slow waves together give every position its own pattern, like the hands of a clock, and the last one puts all four words into a matrix X, one row per word. Many models learn the position vectors instead, and modern language models mostly rotate the query and key by an angle that depends on position (RoPE).</p>
        <Tex block>{String.raw`x_i = e_i + p_i`}</Tex>
      </>
    ),
    stage: at(0, <EmbedMovie />),
    takeaway: 'Input vector = word embedding + position code, one row per word.',
  },
  {
    title: 'Query, key and value: three views of the same vector',
    body: (
      <>
        <p>{`Attention starts by making three new vectors from every x, each with its own learned matrix. Take "sat", x = ${v4(X[QI])}. The query is q = x · W_Q: the first number is 0.51 × (−0.68) + 0.28 × (−0.21) + 0.52 × 1.77 + 0.70 × 1.41 = ${f2(Q[QI][0])}, and the other three numbers use the other columns of W_Q, giving q = ${v4(Q[QI])}. The same x times W_K gives the key k and times W_V the value v.`}</p>
        <p>The roles are easy to remember. The query is what this word is looking for, the key is what it advertises to everyone else, and the value is what it hands over if someone picks it. The second scene does this for all four words at once, which is just three matrix products, Q = X W_Q, K = X W_K and V = X W_V. The matrices here were chosen by hand so that the toy behaves like a trained model; in a real model they are learned.</p>
        <Tex block>{String.raw`Q = XW_Q,\qquad K = XW_K,\qquad V = XW_V`}</Tex>
      </>
    ),
    stage: at(1, <QkvMovie />),
    takeaway: 'q = what I look for, k = what I offer, v = what I pass on; three matrices on the same x.',
  },
  {
    title: 'Scores: one query against every key',
    body: (
      <>
        <p>{`How well does "sat" match each word? Multiply the query by each key number by number and add. Against "the": ${h.s[0].toFixed(2)}. Against "cat": ${h.s[1].toFixed(2)}. Against "sat" itself: ${h.s[2].toFixed(2)}. Against "down": ${h.s[3].toFixed(2)}. A big positive number means the two vectors point the same way, so "cat" is the best match for the verb, which is exactly what we would hope: the subject of "sat".`}</p>
        <p>{`Doing this for every word as the query is one matrix product, Q Kᵀ. Row i, column j holds q_i · k_j, so four words give a 4 × 4 grid of ${S_ALL.flat().length} scores, and the row we just computed is the third one. With n words the grid has n × n cells, which is the root of attention's cost, discussed in the last step.`}</p>
      </>
    ),
    stage: at(2, <ScoreMovie />),
    takeaway: 'Scores = Q Kᵀ: a dot product for every pair of words.',
  },
  {
    title: 'Softmax: scores become shares that add up to 1',
    body: (
      <>
        <p>{`Scores are not yet usable weights, because some are negative and they do not add up to anything. First divide by √d, here √4 = 2, which gives ${v4(h.sc)}. The next step takes e to the power of each number, ${h.ex.map(f2).join(', ')}, which makes everything positive and stretches the gaps. Add them: ${h.ex.map(f2).join(' + ')} = ${h.sum}. Divide each by that sum and you get the weights ${v4(h.w)}. These are shares: "sat" gives ${Math.round(h.w[1] * 100)}% of its attention to "cat" and almost nothing to "down".`}</p>
        <p>That is softmax, applied to each row. Doing it for all four rows produces the attention matrix, the heat-map in the second scene. Row "the" is the first row and looks mostly at itself; every row adds to 1, and the darker a cell, the more that word listens to the other.</p>
        <Tex block>{String.raw`w_j = \frac{e^{s_j/\sqrt d}}{\sum_k e^{s_k/\sqrt d}}`}</Tex>
      </>
    ),
    stage: at(3, <SoftmaxMovie />),
    takeaway: 'Divide by √d, exponentiate, divide by the sum: each row of scores becomes shares.',
  },
  {
    title: 'Mixing the values',
    body: (
      <>
        <p>{`The weights say how much to listen; the values say what is heard. The new vector for "sat" is the weighted sum of all four value vectors. Scale each one by its weight: 0.11 × v_the = ${v4(h.terms[0])}, 0.73 × v_cat = ${v4(h.terms[1])}, 0.13 × v_sat = ${v4(h.terms[2])}, 0.02 × v_down = ${v4(h.terms[3])}. Add the four vectors and you get ${v4(h.out)}. Because "cat" had almost three quarters of the weight, the result is mostly the value of "cat": the word "sat" now carries information about who sat.`}</p>
        <p>{`As a matrix product the whole layer is A V, with A the attention matrix and V the values. The rows of A V are ${OUT_ALL.map((r, i) => `${['the', 'cat', 'sat', 'down'][i]} ${v4(r)}`).join(', ')}. Together with the last three steps this is the entire attention formula.`}</p>
        <Tex block>{String.raw`\text{Attention}(Q,K,V)=\text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V`}</Tex>
      </>
    ),
    stage: at(4, <MixMovie />),
    takeaway: 'Output = Σ weight × value: every word becomes a mix of the words it attends to.',
  },
  {
    title: 'Why divide by √d',
    body: (
      <>
        <p>{`Take the same row of scores at d = 4: (2, 1, 0, −1). Softmax gives ${v4(S.small.w)}. In a model with d = 64 the dot products add up sixteen times as many terms, so the scores are about four times bigger: (8, 4, 0, −4). Now e⁸ = ${S.raw64.e[0].toFixed(2)} while e⁻⁴ is almost nothing, the sum is ${S.raw64.t.toFixed(2)} and the weights become ${v4(S.raw64.w)}: one word takes everything. Divide by √64 = 8 first and the scores become (1, 0.5, 0, −0.5) again, with exactly the weights of the small model.`}</p>
        <p>{`This is no accident. If q and k have independent entries of size about 1, q · k is a sum of d terms and its spread grows like √d. Measured on 300 random pairs the spread is ${R_[1].std.toFixed(1)} at d = 4, ${R_[3].std.toFixed(1)} at d = 64 and ${R_[4].std.toFixed(1)} at d = 256. Dividing by √d keeps it at 1 for every d. The last scene shows what is at stake: at d = 256, without the divide, the biggest weight is ${R_[4].maxU.toFixed(2)} and the softmax gradient, which measures how much the weights can still move, is ${R_[4].grU.toFixed(2)}, so the model could barely learn. With the divide they are ${R_[4].maxS.toFixed(2)} and ${R_[4].grS.toFixed(2)}.`}</p>
      </>
    ),
    stage: at(5, <ScaleMovie />),
    takeaway: 'q · k grows like √d; dividing by √d keeps softmax from going one-hot.',
  },
  {
    title: 'The causal mask',
    body: (
      <>
        <p>{`A model that writes text must not peek at words that come later, or it could just copy the answer. Take the row of "cat". Its scores divided by two are ${v4(M.sc)}. "sat" and "down" are in the future, so they are replaced by −∞ before the softmax. Since e to the power of −∞ is 0, the exponentials become ${v4(M.ex)}, the sum is ${M.ex[0].toFixed(2)} + ${M.ex[1].toFixed(2)} = ${M.sum}, and the weights are ${v4(M.w)}: all attention is on "the" and "cat".`}</p>
        <p>For the whole sentence the mask is a triangle: everything above the diagonal is blocked. That is also what makes training efficient. One pass over "the cat sat down ." gives four training examples at once: "the" predicts "cat", "the cat" predicts "sat", "the cat sat" predicts "down", and "the cat sat down" predicts the full stop, and the mask guarantees that each prediction only used the words before it. From this step on, our toy model is a decoder and all attention is masked.</p>
      </>
    ),
    stage: at(6, <MaskMovie />),
    takeaway: 'Future scores become −∞, so their weight is exactly 0; one sentence trains n predictions at once.',
  },
  {
    title: 'Multi-head attention',
    body: (
      <>
        <p>{`One set of weights can only learn one way of relating words. Multi-head attention splits the four numbers of q, k and v into two groups of two and runs a separate small attention on each group. For "sat" the first head has q = ${v4(Q[QI].slice(0, 2))}, so the scores divided by √2 are ${v4(HEAD_A[0][QI].slice(0, 3))} after softmax: it puts 71% on "cat". The second head has q = ${v4(Q[QI].slice(2))} and puts its weights ${v4(HEAD_A[1][QI].slice(0, 3))} on "the", "cat", "sat", mostly on the word just before.`}</p>
        <p>The pattern scene shows both heads for every word: the first head looks for the noun "cat" from everywhere, the second looks one word back. The last scene places the outputs side by side, two numbers from each head, to get four numbers again. Real models do exactly this with 12 to 96 heads, for example 12 heads of 64 numbers each for a width of 768.</p>
        <Tex block>{String.raw`\text{MultiHead}(X)=[\text{head}_1;\ \text{head}_2;\ \dots]`}</Tex>
      </>
    ),
    stage: at(7, <HeadsMovie />),
    takeaway: 'Each head attends with its own part of q and k, so different heads can follow different relations.',
  },
  {
    title: 'Output projection, residual connection and layer norm',
    body: (
      <>
        <p>{`The glued heads are mixed by one more matrix W_O, which lets the heads talk to each other. For "sat", the first output number is the sum of four products, and o comes out as a vector of four numbers. Then comes the residual connection: add the input back, r = x + o. The attention only has to learn a correction to x, and the original signal, and its gradient in training, has a straight road through the block.`}</p>
        <p>{`Layer norm then rescales the vector so it has mean 0 and standard deviation 1. For r = ${v4(RES1[QI])}: the mean is ${f2(LN1[QI].mu)}, subtracting it gives ${v4(LN1[QI].dev)}, the variance (the average square) is ${f2(LN1[QI].va)}, the standard deviation is its root, ${f2(LN1[QI].sd)}, and dividing gives ${v4(LN1[QI].out)}. Every word is normalised on its own, which keeps the numbers in a range the next layer can use. A learned scale and shift follow in real models; here they are 1 and 0.`}</p>
        <Tex block>{String.raw`\text{LN}(r)=\frac{r-\mu}{\sigma},\qquad r = x + \text{MultiHead}(x)\,W_O`}</Tex>
      </>
    ),
    stage: at(8, <AddNormMovie />),
    takeaway: 'Project with W_O, add the input back, then normalise each vector to mean 0 and std 1.',
  },
  {
    title: 'The feed-forward network',
    body: (
      <>
        <p>{`Attention moves information between words. The feed-forward network then processes each word separately. For "sat" the input is h = ${v4(LN1[QI].out)}. It is multiplied by a matrix W1 that widens it to 8 numbers (each is a sum of four products; the first is ${termsOf(LN1[QI].out, W1, 0).map(f2).join(' + ')} = ${f2(FFN[QI].u[0])}, as the card shows), then ReLU sets the negative ones to 0, and a second matrix W2 shrinks it back to 4 numbers, f. Add h again (a second residual) and normalise.`}</p>
        <p>The same two matrices are used for every word, and no word looks at another here. The last scene counts parameters: attention has four matrices of d × d, so 4d², and the feed-forward network has d × 4d and 4d × d, so 8d². In a real model, such as GPT-2 small with d = {g.width}, that is {(4 * g.width * g.width).toLocaleString('en-US')} against {(8 * g.width * g.width).toLocaleString('en-US')}: two thirds of each block is feed-forward.</p>
        <Tex block>{String.raw`\text{FFN}(h)=\max(0,\,hW_1)\,W_2`}</Tex>
      </>
    ),
    stage: at(9, <FfnMovie />),
    takeaway: 'Widen, ReLU, shrink: per-word processing that holds two thirds of the block\'s weights.',
  },
  {
    title: 'The whole block, stacked',
    body: (
      <>
        <p>Put the pieces in order and you have one transformer block: multi-head attention, add the input back, layer norm, feed-forward, add again, layer norm. The first scene follows "sat" through all five vectors, with every number on the card. The output y has the same shape as x, which is why blocks can be stacked: the output of one is the input of the next.</p>
        <p>The second scene stacks three blocks and shows how every word's vector is rewritten block by block, with each block's attention map below it (blocks two and three use random weights here; in a real model each block learns its own habits, the early ones often local and the later ones more about meaning). The size scene shows that real models are this same block repeated: the parameters of the stack are about 12 × layers × width², which gives 85 million for 12 layers of width 768 and 174 billion for 96 layers of width 12,288.</p>
        <Tex block>{String.raw`h = \text{LN}(x + \text{MHA}(x)),\qquad y = \text{LN}(h + \text{FFN}(h))`}</Tex>
      </>
    ),
    stage: at(10, <StackMovie />),
    takeaway: 'Block = attention + FFN, each with add and norm; stack it N times.',
  },
  {
    title: 'Encoder, decoder and cross-attention',
    body: (
      <>
        <p>{`The same block is used in three layouts. An encoder (BERT) has no mask: every word sees every word, which suits understanding text for classification, search and tagging. A decoder (GPT, Llama, Claude-style models) has the causal mask and writes the next word. An encoder-decoder (the original transformer, T5) has both and connects them with cross-attention: the decoder's queries come from the French words being written, but the keys and values come from the English sentence.`}</p>
        <p>{`In the worked scene the French word "chat" has a query q = ${v4(DEC_Q[CROSS_HAND_I])}. Against the four English keys the scores divided by two are ${v4(CR.sc)}, softmax gives ${v4(CR.w)}, most weight on "cat", and the output is the weighted sum of the English values, ${v4(CR.out)}. Arithmetic identical to self-attention, only the source of q differs. Most modern chat models are decoder-only, since a single stack that continues text can also answer a question.`}</p>
        <Tex block>{String.raw`\text{CrossAttn}=\text{softmax}\!\left(\frac{Q_{\text{dec}}K_{\text{enc}}^\top}{\sqrt{d_k}}\right)V_{\text{enc}}`}</Tex>
      </>
    ),
    stage: at(11, <FamiliesMovie />),
    takeaway: 'Encoder = no mask, decoder = causal mask, encoder-decoder = both plus cross-attention.',
  },
  {
    title: 'Predicting the next word',
    body: (
      <>
        <p>{`After the last block each position holds a vector. For "sat" it is h = ${v4(N_.hand.h)}. One more matrix has a column for every word in the vocabulary (here six words); h times each column gives a score: ${v4(N_.hand.z)} for the, cat, sat, down, mat and the full stop. Exponentiate and divide by the sum, ${N_.hand.tot}, and the probability of "down" comes out as ${N_.hand.p[3].toFixed(2)}. The right answer is "down", so the loss is −ln ${N_.hand.p[3].toFixed(2)} = ${N_.hand.loss.toFixed(2)}.`}</p>
        <p>{`Training is nothing more than lowering this loss over the four positions of the sentence. In the second scene we update only the output matrix, 300 steps of gradient descent, and the average loss falls from ${N_.lossCurve[0].toFixed(2)} to ${N_.lossCurve[300].toFixed(2)} while each right word climbs towards probability 1; real training changes every weight in the model, but with this very loss. The third scene generates: take the prediction for the last word, append it, run again. Because of the mask the earlier vectors do not change when a word is added, so a real system reuses them, which is the next step.`}</p>
        <Tex block>{String.raw`\mathcal L=-\ln p(\text{next word})`}</Tex>
      </>
    ),
    stage: at(12, <NextTokenMovie />),
    takeaway: 'Vector → one score per word → softmax → probability of the right next word; lowering −ln p is the training goal.',
  },
  {
    title: 'The cost of attention, and the KV cache',
    body: (
      <>
        <p>{`Attention compares every word with every word, so the score grid has n × n cells: 16 for four words, 64 for eight, 256 for sixteen, and about a million for a thousand words in each head of each layer. Double the text and the work grows four times. That quadratic cost is why long contexts are expensive.`}</p>
        <p>{`While writing, there is a second cost. To produce word 4 the model needs the keys and values of words 1 to 3, and recomputing them at every step would mean 1 + 2 + 3 + 4 = 10 projections instead of 4. So they are kept: the KV cache. It saves the work, but the memory grows with every word: for a model with 32 layers and width 4096 in 16-bit numbers each word costs 2 × 32 × 4096 × 2 = ${KV_BYTES_PER_TOKEN.toLocaleString('en-US')} bytes, about ${mb} MB, so a 4,096-word conversation holds 2 GB of cache and a 32,768-word one 16 GB.`}</p>
        <p>Models that avoid both the n × n grid and the growing cache by keeping a fixed-size summary instead are the subject of the <a href="/lessons/lc-linear-attention-and-state-space-models">linear attention and state-space models lesson</a>.</p>
        <dl className="lsn-qa"><dt>Why divide by √d?</dt><dd>q · k has a spread that grows like √d. Without the divide softmax goes nearly one-hot and its gradient vanishes; with it the spread stays at 1.</dd></dl>
        <dl className="lsn-qa"><dt>Why add positions?</dt><dd>Attention only compares vectors; shuffle the words and every score stays the same. The position code is the only thing that carries order.</dd></dl>
        <dl className="lsn-qa"><dt>What does the mask do in training?</dt><dd>It hides later words, so one sentence of n words trains n next-word predictions in a single pass.</dd></dl>
        <dl className="lsn-qa"><dt>Self-attention or cross-attention?</dt><dd>Self: q, k and v come from the same words. Cross: q from the decoder, k and v from the encoder.</dd></dl>
        <dl className="lsn-qa"><dt>Why a residual connection?</dt><dd>The block only learns a correction to x, and the signal and its gradient pass straight through, which makes stacks of many blocks trainable.</dd></dl>
      </>
    ),
    stage: at(13, <KvMovie />),
    takeaway: 'Attention costs n × n; the KV cache saves recomputation but its memory grows with every word.',
  },
];

export default function LcAttentionTransformers({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
