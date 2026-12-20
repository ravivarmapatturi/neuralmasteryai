import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { EncodeMovie, IdMovie } from '../three/llm/TokenizationScenes';
import { ArchMovie, EmbedMovie, PosMovie } from '../three/llm/TransformerBlockScenes';
import { MaskMovie as CausalMaskMovie, MixMovie, QkvMovie, ScoreGridMovie, SoftmaxMovie } from '../three/llm/SelfAttentionScenes';
import { SplitMovie } from '../three/llm/MultiHeadScenes';
import { CrossMovie, FamiliesMovie } from '../three/llm/EncoderDecoderScenes';
import { ProbMovie } from '../three/llm/NextTokenScenes';

const FLOW = ['Tokens', 'Token IDs', 'Embeddings', 'Positions', 'Q, K, V', 'Scores', 'Softmax', 'Mix values', 'Multi-head', 'Masked', 'Block', 'Encoder & decoder', 'Cross-attention', 'Next token'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Transformer flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'From text to tokens',
    body: (
      <>
        <p className="lsn-definition">A <b>transformer</b> is a neural network that turns a sequence of <b>tokens</b> into vectors and repeatedly updates each vector using <b>attention</b> (every token gathering information from the others) and a small <b>feed-forward network</b>. Encoder, decoder and encoder–decoder transformers are built from the same parts.</p>
        <p><b>In plain words:</b> the text is cut into pieces, every piece becomes a list of numbers, and then, layer after layer, each piece looks at the others and updates its numbers until the model can predict what comes next.</p>
        <p>This lesson follows one sentence through the whole machine, one stage per step. Stage 1 is <b>tokenization</b>: a tokenizer (here byte-pair encoding, BPE) splits text into pieces it has in its vocabulary: whole common words, or sub-word chunks for rare ones.</p>
      </>
    ),
    stage: at(0, <EncodeMovie />),
    takeaway: 'Tokenization splits text into vocabulary pieces.',
  },
  {
    title: 'Tokens become IDs',
    body: (
      <>
        <p>Each token is replaced by its row number in the vocabulary: its <b>token ID</b>. From here on the model never sees letters, only these integers.</p>
        <p>Our running sentence, used in every later step, is: <b>"The cat ate because it was hungry"</b>, 7 tokens.</p>
      </>
    ),
    stage: at(1, <IdMovie />),
    takeaway: 'Text → token IDs: integers the model can index with.',
  },
  {
    title: 'Token embeddings: an ID becomes a vector',
    body: (
      <>
        <p>The <b>embedding table</b> is a learned matrix with one row per vocabulary entry. The token ID simply selects its row: that row is the token's <b>embedding</b>, a vector of d numbers (d = 4 in our toy model, thousands in real ones).</p>
        <Tex block>{String.raw`e_i = E[\,\text{id}_i\,],\qquad E \in \mathbb{R}^{|V|\times d}`}</Tex>
        <p>Training moves these rows so that tokens used in similar ways end up with similar vectors.</p>
      </>
    ),
    stage: at(2, <EmbedMovie />),
    takeaway: 'Embedding = a learned lookup: ID → row of the table.',
  },
  {
    title: 'Positions, added to the embeddings',
    body: (
      <>
        <p>Attention, as we will see, treats its inputs as a set: shuffle the tokens and it computes the same thing. So the model must be told <b>where</b> each token is. A <b>positional encoding</b> gives every position its own vector, and the <b>input vector</b> of each token is its token embedding plus its position vector:</p>
        <Tex block>{String.raw`x_i = e_i + p_i`}</Tex>
        <p>Use the buttons on the stage: why order is lost, the sine and cosine waves of the original transformer (each dimension at its own frequency), and the addition itself. Many models learn the position vectors instead; modern LLMs mostly use <b>RoPE</b>, which rotates Q and K by a position-dependent angle (its own lesson). The 7 input vectors, stacked as the rows of a matrix X, are what the first layer receives.</p>
      </>
    ),
    stage: at(3, <PosMovie />),
    takeaway: 'Input vector = token embedding + positional encoding, one row per token.',
  },
  {
    title: 'Query, key and value vectors',
    body: (
      <>
        <p>Now attention begins. Each input vector is multiplied by three learned matrices to make three new vectors:</p>
        <ul>
          <li><b>query q</b>: what this token is looking for;</li>
          <li><b>key k</b>: what this token offers, to be matched against queries;</li>
          <li><b>value v</b>: the information this token passes on if it is chosen.</li>
        </ul>
        <Tex block>{String.raw`Q = XW_Q,\quad K = XW_K,\quad V = XW_V`}</Tex>
      </>
    ),
    stage: at(4, <QkvMovie />),
    takeaway: 'Q, K, V are three learned projections of the same input vectors.',
  },
  {
    title: 'Attention scores: every query against every key',
    body: (
      <>
        <p>The score between token i and token j is the dot product of i's query with j's key: big when they point the same way. Doing it for all pairs at once is one matrix product, Q Kᵀ, a 7×7 grid of scores.</p>
      </>
    ),
    stage: at(5, <ScoreGridMovie />),
    takeaway: 'Scores = Q Kᵀ: how well each query matches each key.',
  },
  {
    title: 'Scale and softmax: scores become weights',
    body: (
      <>
        <p>The scores are divided by √d_k (so they do not grow with the vector size) and passed through <b>softmax</b> row by row. Each row becomes a set of positive weights that add up to 1: how much token i attends to each token j.</p>
        <Tex block>{String.raw`A = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)`}</Tex>
      </>
    ),
    stage: at(6, <SoftmaxMovie />),
    takeaway: 'Softmax turns each row of scores into attention weights summing to 1.',
  },
  {
    title: 'Self-attention output: mix the values',
    body: (
      <>
        <p>Each token's new vector is the weighted average of all value vectors, using its row of weights. "it" puts most of its weight on "cat", so its new vector is mostly the value of "cat": the model now knows what "it" refers to.</p>
        <Tex block>{String.raw`\text{Attention}(Q,K,V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V`}</Tex>
        <p>This is <b>self-attention</b>: queries, keys and values all come from the same sequence.</p>
      </>
    ),
    stage: at(7, <MixMovie />),
    takeaway: 'Output = attention weights × values: each token becomes a mix of the tokens it attends to.',
  },
  {
    title: 'Multi-head attention',
    body: (
      <>
        <p>One set of weights can capture one kind of relation. <b>Multi-head attention</b> runs several attentions in parallel, each with its own smaller W_Q, W_K, W_V, so different heads can follow different relations (one tracks what a pronoun refers to, another the previous word). The heads' outputs are concatenated and mixed by one more matrix W_O.</p>
        <Tex block>{String.raw`\text{MHA}(X) = [\,\text{head}_1;\dots;\text{head}_h\,]\,W_O`}</Tex>
      </>
    ),
    stage: at(8, <SplitMovie />),
    takeaway: 'Several heads attend in parallel, then are concatenated and projected.',
  },
  {
    title: 'Masked (causal) attention',
    body: (
      <>
        <p>A model that generates text must not look at future tokens. <b>Masked attention</b> sets every score above the diagonal to −∞ before the softmax, so after softmax those weights are exactly 0: token i can attend only to tokens 1…i.</p>
        <p>That is what makes one training sentence into many examples at once: each position predicts the next token using only what came before it.</p>
      </>
    ),
    stage: at(9, <CausalMaskMovie />),
    takeaway: 'The causal mask zeroes attention to future tokens.',
  },
  {
    title: 'The transformer block',
    body: (
      <>
        <p>Attention is one sub-layer of a <b>transformer block</b>. A block is: multi-head attention, then a position-wise <b>feed-forward network</b> (two linear layers with a non-linearity, applied to each token separately). Each sub-layer has a <b>residual connection</b> (its input is added back) and <b>layer normalisation</b>.</p>
        <Tex block>{String.raw`h = x + \text{MHA}(\text{LN}(x)),\qquad y = h + \text{FFN}(\text{LN}(h))`}</Tex>
        <p>Attention moves information between tokens; the FFN processes each token on its own. Models stack many identical blocks (12 to over 100).</p>
      </>
    ),
    stage: at(10, <ArchMovie />),
    takeaway: 'Block = attention + FFN, each wrapped in a residual and layer norm; stack N of them.',
  },
  {
    title: 'Encoder, decoder, encoder–decoder',
    body: (
      <>
        <p>The same block is used in three families:</p>
        <ul>
          <li><b>Encoder</b> (e.g. BERT): no mask, every token sees the whole input. Good for understanding: classification, search embeddings, tagging.</li>
          <li><b>Decoder</b> (e.g. GPT, Llama): causal mask, predicts the next token. Today's chat LLMs.</li>
          <li><b>Encoder–decoder</b> (the original transformer, T5): an encoder reads the input, a decoder writes the output while looking at the encoder. Translation and summarisation.</li>
        </ul>
      </>
    ),
    stage: at(11, <FamiliesMovie />),
    takeaway: 'Encoder = no mask; decoder = causal mask; encoder–decoder = both, linked by cross-attention.',
  },
  {
    title: 'Cross-attention: the decoder reads the encoder',
    body: (
      <>
        <p>In an encoder–decoder model each decoder block has an extra attention sub-layer: <b>cross-attention</b>. Its queries come from the decoder (the output being written), but its keys and values come from the encoder's output (the input sentence). So each word being generated can look up the most relevant input words.</p>
        <Tex block>{String.raw`\text{CrossAttn} = \text{softmax}\!\left(\frac{Q_{\text{dec}}K_{\text{enc}}^\top}{\sqrt{d_k}}\right)V_{\text{enc}}`}</Tex>
      </>
    ),
    stage: at(12, <CrossMovie />),
    takeaway: 'Cross-attention: queries from the decoder, keys and values from the encoder.',
  },
  {
    title: 'The output: the next token',
    body: (
      <>
        <p>After the last block, each position's vector is multiplied by an output matrix to give one score (logit) per vocabulary entry, and softmax turns those into probabilities for the next token. Generation picks a token, appends it, and runs again.</p>
        <p>That completes the path: text → tokens → IDs → embeddings + positions → Q, K, V → scores → softmax → mixed values → many heads → masked → blocks → (encoder, decoder, cross-attention) → next-token probabilities.</p>
        <dl className="lsn-qa"><dt>Why divide by √d_k?</dt><dd>Dot products grow with vector size; without scaling, softmax saturates and gradients vanish.</dd></dl>
        <dl className="lsn-qa"><dt>Why positional encodings?</dt><dd>Attention is order-blind; positions must be added explicitly.</dd></dl>
        <dl className="lsn-qa"><dt>Self- vs cross-attention?</dt><dd>Self: Q, K, V from one sequence. Cross: Q from the decoder, K and V from the encoder.</dd></dl>
      </>
    ),
    stage: at(13, <ProbMovie />),
    takeaway: 'Final vectors → logits → softmax → next-token probabilities.',
  },
];

export default function LcAttentionTransformers({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
