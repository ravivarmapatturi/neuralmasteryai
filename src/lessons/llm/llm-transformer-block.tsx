import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { EncodeMovie } from '../three/llm/TokenizationScenes';
import { ArchMovie, B, EmbedMovie, PE, PosMovie, XPE, DepthMovie, FfnMovie, LnMovie, MixVsLocalMovie, ParamMovie, ResidualMovie, StackMovie, TowerMovie, layerNorm } from '../three/llm/TransformerBlockScenes';
import { IT, X } from '../three/llm/SelfAttentionScenes';

const f2 = (v: number) => v.toFixed(2);
const def = (color: string) => ({ '--def': color }) as CSSProperties;
const ln = layerNorm(X[IT]);

const FLOW = ['Overview', 'Tokens', 'Vectors', 'Position', 'Block', 'LayerNorm', 'Residual', 'Depth', 'FFN', 'Mix vs local', 'Stack', 'Parameters', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="transformer block flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The whole transformer, bottom to top',
    body: (
      <>
        <p className="lsn-definition">A <b>transformer block</b> is the repeating layer of a transformer: a multi-head self-attention sub-layer and a position-wise feed-forward network (MLP), each wrapped with a residual connection and layer normalization.</p>
        <p><b>In plain words:</b> a transformer is the same small unit repeated many times, each one letting words talk and then thinking about each word alone.</p>
        <p>This is the architecture from the 2017 paper "Attention Is All You Need", built for translation. Data flows from the bottom to the top. Press <b>Follow the data</b>, or pick a part to highlight it.</p>
        <ul className="lsn-defs">
          <li style={def('#be185d')}><b>Embeddings + positional encoding</b>Each token becomes a vector, and a position vector is added so the model knows word order.</li>
          <li style={def('#334155')}><b>Encoder (left, N× blocks)</b>Reads the whole source sentence ("the cat ate"). Each block: multi-head self-attention, then a feed-forward network, each followed by Add &amp; Norm.</li>
          <li style={def('#7c3aed')}><b>Decoder (right, N× blocks)</b>Writes the target ("le chat …") one token at a time. Each block has three sublayers: masked self-attention over the words written so far, cross-attention that reads the encoder's output (keys and values, purple arrow), and a feed-forward network.</li>
          <li style={def('#16a34a')}><b>Add &amp; Norm and residual paths</b>Every sublayer's input skips around it (green arrows) and is added back, then normalised.</li>
          <li style={def('#047857')}><b>Linear + Softmax</b>The decoder's last vector becomes one score per vocabulary word, then probabilities for the next word.</li>
        </ul>
        <p>Switch to <b>Decoder-only</b> to see the design used by GPT, Llama and Claude: drop the encoder and the cross-attention, keep one stack of masked blocks. The rest of this lesson opens up one block and follows real numbers through it.</p>
      </>
    ),
    stage: at(0, <ArchMovie />),
    takeaway: 'Embedding + position → N × [norm, attention, add, norm, feed-forward, add] → linear → softmax.',
  },
  {
    title: 'Step 1 of the input: words become tokens',
    body: (
      <>
        <p>The model cannot read letters. A <b>tokenizer</b> first cuts the text into pieces called tokens. Modern LLMs use <b>byte-pair encoding (BPE)</b>: during training the tokenizer repeatedly merged the most frequent neighbouring pair of pieces, and it stored those merges as rules.</p>
        <p>To tokenize a new word, it starts from single characters and replays the merge rules in the order they were learned. Watch "lowest" become two known pieces. Common words become one token; rare words split into several.</p>
        <p>The full story (how the merges are learned, vocabulary size, why tokenization causes odd model behaviour) is in the Tokenization lesson.</p>
      </>
    ),
    stage: at(1, <EncodeMovie />),
    takeaway: 'BPE turns text into sub-word tokens by replaying learned merges.',
  },
  {
    title: 'Step 2 of the input: token ids become vectors',
    body: (
      <>
        <p>Each token has a fixed number in the vocabulary, its <b>token id</b>. The model owns a learned table, the <b>embedding table</b> <Tex>{'E'}</Tex>, with one row per id:</p>
        <Tex block>{String.raw`E \in \mathbb{R}^{V \times d_{\text{model}}}, \qquad x_t = E[\,\text{id}_t\,]`}</Tex>
        <p>Embedding is just a lookup: id 5 ("it") means "take row 5". Stacking the rows for all 7 tokens gives the matrix <Tex>{'X'}</Tex> (7 × 4) that the transformer computes with. The numbers in <Tex>{'E'}</Tex> start random and are learned with everything else, so tokens used in similar ways end up with similar rows.</p>
      </>
    ),
    stage: at(2, <EmbedMovie />),
    takeaway: 'Embedding = look up row id in a learned table E.',
  },
  {
    title: 'Step 3 of the input: add the position',
    body: (
      <>
        <p>Attention compares every token with every other token, but nothing in it knows <i>where</i> a token is. "dog bites man" and "man bites dog" would look identical. So each position gets its own vector, which is <b>added</b> to the token's embedding.</p>
        <p>The original transformer uses fixed sine and cosine waves of different frequencies:</p>
        <Tex block>{String.raw`\begin{aligned} PE_{(p,\,2i)} &= \sin\!\left(\frac{p}{10000^{2i/d}}\right) \\ PE_{(p,\,2i+1)} &= \cos\!\left(\frac{p}{10000^{2i/d}}\right) \end{aligned}`}</Tex>
        <p>{`Position 4 gets [${PE[4].map((v) => v.toFixed(2)).join(', ')}], so the vector for "it" entering block 1 is [${XPE[4].map((v) => v.toFixed(2)).join(', ')}]. Step through the three views: why it is needed, the waves, and the addition.`}</p>
        <p>GPT-2 learns its position vectors instead. Llama and most modern models use <b>RoPE</b>, which rotates the query and key vectors by an angle that depends on the position, so attention scores depend on the distance between tokens. RoPE has its own lesson.</p>
      </>
    ),
    stage: at(3, <PosMovie />),
    takeaway: 'Input to block 1 = token embedding + position vector.',
  },
  {
    title: 'What a transformer block is',
    body: (
      <>
        <p>Self-attention alone is not a whole model. A transformer is built from one repeating unit, the <b>transformer block</b>, stacked many times. Every block has the same four parts:</p>
        <ul className="lsn-defs">
          <li style={def('#0ea5e9')}><b>LayerNorm</b>Rescales each token vector to a standard size before a sublayer reads it.</li>
          <li style={def('#f59e0b')}><b>Self-attention</b>Lets each token gather information from the other tokens (the previous lesson).</li>
          <li style={def('#8b5cf6')}><b>Feed-forward network (FFN)</b>A small two-layer neural network applied to each token separately.</li>
          <li style={def('#16a34a')}><b>Residual connections</b>Add each sublayer's output to its input instead of replacing it.</li>
        </ul>
        <p>The highlighted box is the current stage. The bars on the right show the 4 numbers of the token "it" just before and just after that stage. They change at every stage, but the vector always stays 4 numbers wide. That is what makes blocks stackable.</p>
      </>
    ),
    stage: at(4, <TowerMovie />),
    takeaway: 'A block = LayerNorm → attention → add, then LayerNorm → feed-forward → add. Same size in, same size out.',
  },
  {
    title: 'LayerNorm: put every token on the same scale',
    body: (
      <>
        <p>Before attention reads a token, LayerNorm rescales its numbers so their average is 0 and their spread is 1:</p>
        <Tex block>{String.raw`\begin{aligned}\mathrm{LayerNorm}(v) &= \gamma \odot \frac{v - \mu}{\sigma} + \beta \\ \mu &= \tfrac{1}{d}\textstyle\sum_i v_i \\ \sigma &= \sqrt{\tfrac{1}{d}\textstyle\sum_i (v_i-\mu)^2 + \epsilon}\end{aligned}`}</Tex>
        <Tex block>{String.raw`\begin{aligned}v_{\text{it}} &= [${X[IT].map(f2).join(',\ ')}] \\ \mu &= ${f2(ln.mu)},\quad \sigma = ${f2(ln.sd)}\end{aligned}`}</Tex>
        <Tex block>{String.raw`\begin{aligned}&\mathrm{LayerNorm}(v_{\text{it}}) \\ &= [${ln.out.map(f2).join(',\ ')}]\end{aligned}`}</Tex>
        <ol className="lsn-steps">
          <li>Compute the mean of the token's numbers and subtract it.</li>
          <li>Compute their standard deviation and divide by it.</li>
          <li>Multiply by γ and add β. These are learned, so the model can undo the scaling where that helps.</li>
        </ol>
        <p>"Layer" norm means it normalises across the numbers of <i>one token</i>, not across the batch. Every token is handled on its own, so it works the same in training and generation.</p>
      </>
    ),
    stage: at(5, <LnMovie />),
    takeaway: 'LayerNorm subtracts the mean and divides by the standard deviation of each token vector.',
  },
  {
    title: 'The residual connection: add, do not replace',
    body: (
      <>
        <p>Attention produces an update for "it": what it learned from the other words. Instead of replacing the vector with this update, the block <b>adds</b> the two:</p>
        <Tex block>{String.raw`h = x + \mathrm{Attention}\big(\mathrm{LayerNorm}(x)\big)`}</Tex>
        <Tex block>{String.raw`\begin{aligned}h_{\text{it}} &= [${X[IT].map(f2).join(',\ ')}] \\ &+ [${B.att[IT].map(f2).join(',\ ')}] \\ &= [${B.h[IT].map(f2).join(',\ ')}]\end{aligned}`}</Tex>
        <p>Attention's output has only 3 numbers per head, so a matrix Wo projects it back to 4 numbers before the add. A real model with many heads concatenates them all, and Wo maps them back to d_model.</p>
        <p>Think of the residual path as a highway running straight up through the model. Every sublayer reads from the highway and writes a correction back onto it. That is why this vector is often called the <b>residual stream</b>.</p>
      </>
    ),
    stage: at(6, <ResidualMovie />),
    takeaway: 'Residual: output = input + sublayer(input), so each sublayer only adds a correction.',
  },
  {
    title: 'Why both tricks matter in a deep stack',
    body: (
      <>
        <p>Real models stack 12 to 100+ blocks. Here one vector goes through 24 layers with random weights. The left chart shows how much of the original input is still present (cosine similarity with it); the right chart shows the vector's size. Pick a set-up:</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Residual OFF</b>Each layer overwrites the vector. After a few layers almost nothing of the input survives, and during training the gradient has to pass through every layer's multiplication, so it vanishes or explodes.</li>
          <li style={def('#f59e0b')}><b>Residual ON, LayerNorm OFF</b>The input is added back at every layer, but each layer reads an un-normalised, growing vector, so its updates grow too. The size runs away (here to about 380,000) and the updates drown out the input.</li>
          <li style={def('#16a34a')}><b>Both ON</b>Each layer reads a normalised input, so its update stays small. The size grows only gently (here to about 6), the input is still clearly present after 24 layers, and gradients flow straight down the skip path. This is what makes 100-layer models trainable.</li>
        </ul>
        <p>This lesson uses the <b>pre-LN</b> layout (normalise before each sublayer), used by GPT-2 onwards and Llama. The original 2017 transformer normalised after the add (post-LN), which is harder to train deep.</p>
      </>
    ),
    stage: at(7, <DepthMovie />),
    takeaway: 'Residuals keep information and gradients flowing; LayerNorm keeps the scale stable.',
  },
  {
    title: 'The feed-forward network',
    body: (
      <>
        <p>After the second LayerNorm, each token goes through a small two-layer network:</p>
        <Tex block>{String.raw`\mathrm{FFN}(x) = \mathrm{GELU}(x\,W_1 + b_1)\,W_2 + b_2`}</Tex>
        <Tex block>{String.raw`\begin{aligned}&\underbrace{x}_{1\times 4}\,\underbrace{W_1}_{4\times 16} \to 16 \text{ numbers} \\ &\xrightarrow{\ \mathrm{GELU}\ }\ \underbrace{(\cdot)}_{1\times 16}\,\underbrace{W_2}_{16\times 4} \to 4 \text{ numbers}\end{aligned}`}</Tex>
        <ol className="lsn-steps">
          <li><b>Expand:</b> multiply by W1 to get 4× more numbers (here 4 → 16; in GPT-3, 12,288 → 49,152).</li>
          <li><b>Activate:</b> GELU (or ReLU) keeps positive values and squashes negative ones to near 0, so only some neurons fire. Switch the activation to compare.</li>
          <li><b>Shrink:</b> multiply by W2 back to 4 numbers, then add the result to the residual stream.</li>
        </ol>
        <p>The non-linear activation is essential. Without it, W1·W2 would collapse into a single matrix and the block could only do linear maths. Research suggests a lot of a model's stored knowledge (facts, patterns) lives in these FFN weights. Llama uses a gated variant, SwiGLU, with three matrices instead of two.</p>
      </>
    ),
    stage: at(8, <FfnMovie />),
    takeaway: 'FFN = expand ×4, non-linear activation, shrink back; applied to each token separately.',
  },
  {
    title: 'Attention mixes tokens; the FFN works per token',
    body: (
      <>
        <p>The two sublayers do different jobs:</p>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>Attention</b>The only place where tokens exchange information. "it" reads from "cat" here.</li>
          <li style={def('#8b5cf6')}><b>Feed-forward</b>Each token is transformed independently with the same weights. No token sees another. This is where the gathered information gets processed.</li>
        </ul>
        <p>A common way to say it: attention decides <i>what to read</i>, the FFN decides <i>what to do with it</i>. The FFN also holds about two thirds of the block's parameters.</p>
      </>
    ),
    stage: at(9, <MixVsLocalMovie />),
    takeaway: 'Attention communicates between positions; the FFN computes within each position.',
  },
  {
    title: 'Stack the blocks',
    body: (
      <>
        <p>The output of block 1 is the input of block 2, and so on. Each block has the same shape but its own weights. The vector for "it" is refined at every layer.</p>
        <p>Studies of trained models find early blocks mostly handle local and grammatical patterns, while later blocks build more abstract meaning. After the last block, a final LayerNorm and the language-model head turn the vector into a probability for every word in the vocabulary (the next-token lesson).</p>
      </>
    ),
    stage: at(10, <StackMovie />),
    takeaway: 'A transformer = embeddings + N identical blocks + an output head.',
  },
  {
    title: 'Where the parameters are',
    body: (
      <>
        <p>With model width d (d_model), one block holds about 12·d² weights:</p>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>Attention: <Tex>{'4d^2'}</Tex></b><Tex>{'W_Q, W_K, W_V, W_O'}</Tex>, each <Tex>{'d \\times d'}</Tex> (all heads together).</li>
          <li style={def('#8b5cf6')}><b>Feed-forward: <Tex>{'8d^2'}</Tex></b><Tex>{'W_1'}</Tex> is <Tex>{'d \\times 4d'}</Tex> and <Tex>{'W_2'}</Tex> is <Tex>{'4d \\times d'}</Tex>.</li>
        </ul>
        <Tex block>{String.raw`\text{params} \approx 12\,d^2 \cdot N_{\text{blocks}} + V\cdot d`}</Tex>
        <Tex block>{String.raw`\begin{aligned}\text{Llama-2 7B: } &12 \cdot 4096^2 \cdot 32 \approx 6.4\,\text{B} \\ &+\ \text{embeddings} \Rightarrow 6.7\,\text{B}\end{aligned}`}</Tex>
        <p>Switch models and see how the counts and the attention/FFN split change. LayerNorm and bias parameters are tiny in comparison.</p>
      </>
    ),
    stage: at(11, <ParamMovie />),
    takeaway: 'Each block has ≈ 12·d² parameters: one third attention, two thirds feed-forward.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Walk through a transformer block.</dt><dd>Pre-LN: h = x + Attention(LN(x)), then y = h + FFN(LN(h)). The input and output have the same shape (sequence × d_model), so blocks stack.</dd></dl>
        <dl className="lsn-qa"><dt>Why residual connections?</dt><dd>They give gradients a direct path to early layers (no vanishing through many multiplications) and let each sublayer learn a small correction instead of a whole new representation. Deep stacks train reliably with them.</dd></dl>
        <dl className="lsn-qa"><dt>Pre-LN vs post-LN?</dt><dd>Post-LN (original transformer) normalises after the residual add; it needs careful warm-up and is unstable when deep. Pre-LN normalises the input of each sublayer, keeping the residual path clean, and is easier to train. Most modern LLMs use pre-LN, often RMSNorm.</dd></dl>
        <dl className="lsn-qa"><dt>LayerNorm vs BatchNorm vs RMSNorm?</dt><dd>BatchNorm normalises each feature across the batch, which breaks with variable-length sequences and small batches. LayerNorm normalises across the features of one token. RMSNorm skips the mean subtraction and divides by the root-mean-square only: cheaper and works as well (Llama).</dd></dl>
        <dl className="lsn-qa"><dt>What does the FFN do, and why expand by 4?</dt><dd>It is a per-token MLP that processes what attention gathered and stores much of the model's knowledge. The wider hidden layer gives more non-linear capacity; 4× is a convention that balances cost and quality.</dd></dl>
        <dl className="lsn-qa"><dt>Estimate the parameters of a model with d = 4096 and 32 layers.</dt><dd>12 · 4096² · 32 ≈ 6.4 B, plus vocab × d for embeddings (and the output head if untied): about 6.7 B.</dd></dl>
      </>
    ),
    stage: at(12, <TowerMovie />),
    takeaway: 'Block = norm, attend, add, norm, feed-forward, add.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>LayerNorm</b> the input, then <b>self-attention</b> lets tokens read each other.</li>
          <li><b>Add</b> the result to the input (residual).</li>
          <li><b>LayerNorm</b> again, then the <b>feed-forward network</b> processes each token on its own.</li>
          <li><b>Add</b> again. Stack the block N times.</li>
        </ol>
        <p>Next: running several attention heads in parallel (multi-head attention), and how encoders and decoders arrange these blocks.</p>
      </>
    ),
    stage: at(13, <StackMovie />),
    takeaway: 'Transformer = embeddings + N × [norm → attention → add → norm → FFN → add] + output head.',
  },
];

export default function TransformerBlock({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
