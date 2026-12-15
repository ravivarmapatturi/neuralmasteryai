import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  A_FULL, A_UNTRAINED, CostMovie, DotMovie, IT, K, LookupMovie, MaskMovie, MixMovie, OUT, PipelineMovie, ProblemMovie, Q, QkvMovie, ScaleMovie, SCALED, ScoreGridMovie, SoftmaxMovie, V,
} from '../three/llm/SelfAttentionScenes';

const f2 = (v: number) => v.toFixed(2);
const w = A_FULL[IT];
const def = (color: string) => ({ '--def': color }) as CSSProperties;
const e = SCALED[IT].map(Math.exp);
const Z = e.reduce((a, b) => a + b, 0);

const FLOW = ['Problem', 'Q K V', 'Compute', 'One score', 'All scores', 'Scale', 'Softmax', 'Mix', 'Pipeline', 'Mask', 'Cost', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="self attention flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The problem: a word needs its context',
    body: (
      <>
        <p className="lsn-definition"><b>Self-attention</b> is the operation in which every token in a sequence computes a weighted average of all tokens' value vectors, with weights given by the softmax of scaled dot products between its query vector and every token's key vector: Attention(Q, K, V) = softmax(QKᵀ / √d) V.</p>
        <p><b>In plain words:</b> each word looks at the other words, decides which matter most, and blends in their meaning.</p>
        <p>Read: "The cat ate because <b>it</b> was hungry". You know "it" means the cat. A model does not. To a model each word is just a list of numbers, and the word "it" gets the same numbers in every sentence.</p>
        <p>Self-attention is the mechanism that lets each word look at the other words and pull in what it needs. Nobody programs "it → cat". The model has weight matrices, and training adjusts them until useful patterns like this appear.</p>
        <p>Switch between <b>Untrained</b> and <b>Trained</b>. With random weights, "it" spreads its attention almost evenly ({A_UNTRAINED.map(f2).join(', ')}). After training, most of it goes to "cat" ({f2(w[1])}). The rest of this lesson shows, number by number, how the trained weights produce that.</p>
        <p>To keep every number visible we use a toy model: 7 tokens, each a vector of 4 numbers (the rows of matrix <b>X</b>). Real models use thousands of numbers per token, but the arithmetic is identical.</p>
      </>
    ),
    stage: at(0, <ProblemMovie />),
    takeaway: 'Self-attention lets each token build a new vector from the other tokens; what it attends to is learned, not programmed.',
  },
  {
    title: 'Query, key and value: a soft dictionary lookup',
    body: (
      <>
        <p>Think of a dictionary. You arrive with a word you are searching for, you compare it with the <i>keys</i>, and when one matches you read the <i>value</i> stored under it. Attention works the same way, with three vectors per token:</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Query (q)</b>What this token is searching for. It belongs to the token doing the looking, here "it".</li>
          <li style={def('#2563eb')}><b>Key (k)</b>The label each token shows to anyone searching. Every token has one. The query is compared against every key.</li>
          <li style={def('#16a34a')}><b>Value (v)</b>The content stored under that key: what a token hands over when its key matches.</li>
        </ul>
        <p>The one difference from a real dictionary: the match is not yes or no. "it" compares its query with <i>every</i> key, gets a match score for each, and takes a blend of <i>all</i> the values, weighted by those scores. That is why it is called soft attention.</p>
      </>
    ),
    stage: at(1, <LookupMovie />),
    takeaway: 'The query searches, each key is a label to match against, each value is the content you take.',
  },
  {
    title: 'Computing Q, K and V',
    body: (
      <>
        <p>Q, K and V are not given. They are computed from the token vectors with three weight matrices that the model learns during training:</p>
        <Tex block>{String.raw`Q = XW_Q,\quad K = XW_K,\quad V = XW_V \qquad \underbrace{X}_{7\times 4}\,\underbrace{W}_{4\times 3} = \underbrace{Q}_{7\times 3}`}</Tex>
        <p>Each number in the result is one row of X multiplied by one column of the weight matrix, then added up. The animation computes the "it" row one number at a time and shows the arithmetic on the right.</p>
        <p>Switch between Queries, Keys and Values. The same token vector produces three different vectors because the three weight matrices are different. That is what lets one token ask for one thing (its query) while advertising another (its key).</p>
      </>
    ),
    stage: at(2, <QkvMovie />),
    takeaway: 'Q, K and V are three learned linear projections of the same token vectors.',
  },
  {
    title: 'One score: the dot product q · kᵗ',
    body: (
      <>
        <p>How well does the key of "cat" match the query of "it"? We measure it with a dot product.</p>
        <ol className="lsn-steps">
          <li>Both vectors are rows (1×3). Matrix multiplication needs a row times a column, so we <b>transpose</b> the key: turn it on its side into a column (3×1), written kᵗ.</li>
          <li>Multiply the matching positions: first × first, second × second, third × third.</li>
          <li>Add the three products. The result is one number: the <b>score</b>.</li>
        </ol>
        <span className="lsn-formula">{`score(it, cat) = q_it · kᵗ_cat\n  = ${Q[IT].map((qv, i) => `${f2(qv)}×${f2(K[1][i])}`).join(' + ')}\n  = ${f2(Q[IT].reduce((s, qv, i) => s + qv * K[1][i], 0))}`}</span>
        <p>A large score means the two vectors point the same way: the key is what the query is looking for. Pick other keys with the buttons and compare their scores with cat's.</p>
      </>
    ),
    stage: at(3, <DotMovie />),
    takeaway: 'score = q · kᵗ: multiply matching numbers and add them. Bigger score = better match.',
  },
  {
    title: 'All scores at once: Q × Kᵗ',
    body: (
      <>
        <p>Every token has a query, and every query needs a score against every key. Doing them one at a time would be slow. Instead we transpose the whole key matrix K (7×3) into Kᵗ (3×7), so each token's key becomes a column, and multiply:</p>
        <Tex block>{String.raw`S = QK^{\top} \qquad \underbrace{Q}_{7\times 3}\,\underbrace{K^{\top}}_{3\times 7} = \underbrace{S}_{7\times 7}`}</Tex>
        <p>Cell (row i, column j) is the score of query i against key j: exactly the dot product from the last step. The animation fills the grid one cell at a time and shows the sum on the right. The highlighted row of Q and the highlighted column of Kᵗ are the two vectors being multiplied.</p>
        <p>Row "it" of the grid holds the scores of "it" against all 7 tokens.</p>
      </>
    ),
    stage: at(4, <ScoreGridMovie />),
    takeaway: 'Q × Kᵗ computes every query-key dot product in one matrix multiplication.',
  },
  {
    title: 'Why divide by √d_k',
    body: (
      <>
        <p>Before the scores become weights, each one is divided by √d_k, where d_k is the length of the key vectors (3 in our toy, 64 to 128 in real models). Why?</p>
        <ol className="lsn-steps">
          <li>A dot product adds up d_k products. More terms means bigger sums: the typical score grows like √d_k.</li>
          <li>Softmax (next step) uses e^score. Big score gaps become huge ratios, so one key takes nearly all the weight and the rest get almost 0.</li>
          <li>In that "saturated" state, nudging a weight matrix barely changes the output, so the gradient is almost zero and training stalls.</li>
        </ol>
        <p>Pick d_k = 64 or 512 and compare the two charts. Without scaling (left) one key takes nearly everything. Dividing by √d_k (right) brings the scores back to a normal size, so the weights stay spread out enough to learn.</p>
      </>
    ),
    stage: at(5, <ScaleMovie />),
    takeaway: 'Dividing by √d_k stops scores growing with vector size, which keeps softmax trainable.',
  },
  {
    title: 'Softmax: scores become weights',
    body: (
      <>
        <p>Scores can be any size and can be negative. We need weights that are positive and add up to 1, so we can use them as "how much of each value to take". Softmax does this in three moves:</p>
        <ol className="lsn-steps">
          <li><b>Exponentiate:</b> e^score for each token. Every result is positive, and bigger scores grow much faster.</li>
          <li><b>Add up:</b> total = {e.map(f2).join(' + ')} = {f2(Z)}.</li>
          <li><b>Divide</b> each by the total. The results add up to exactly 1.</li>
        </ol>
        <p>{`For "it" the weights are ${w.map(f2).join(', ')}. Yes, these are the weights passed on to the next step: they decide how much of each token's value goes into the new vector for "it". "cat" gets ${Math.round(w[1] * 100)}%.`}</p>
      </>
    ),
    stage: at(6, <SoftmaxMovie />),
    takeaway: 'softmax = exponentiate, add up, divide: positive weights that add up to 1.',
  },
  {
    title: 'Mix the values',
    body: (
      <>
        <p>Now we use the weights. Each token's value vector is multiplied by that token's weight, and the results are added column by column:</p>
        <span className="lsn-formula">{`new "it" = ${w.map((x, j) => `${f2(x)}·v${j + 1}`).join(' + ')}\n        = [${OUT[IT].map(f2).join(', ')}]`}</span>
        <p>{`Small weights shrink a value row to almost nothing. Cat's large weight keeps most of its value [${V[1].map(f2).join(', ')}]. So the new vector for "it" is close to cat's value. It now carries information about the cat, and this is the vector the next layer receives.`}</p>
      </>
    ),
    stage: at(7, <MixMovie />),
    takeaway: 'Output = weighted sum of the value vectors, using the softmax weights.',
  },
  {
    title: 'The whole layer in four matrix steps',
    body: (
      <>
        <p>Every token does all of this at the same time. In matrix form, one attention layer is four steps:</p>
        <ol className="lsn-steps">
          <li><b>S = Q × Kᵗ</b> (7×3 × 3×7 = 7×7): every score.</li>
          <li><b>S ÷ √d_k</b>: scale every score.</li>
          <li><b>A = softmax(each row)</b>: every token's weights (each row adds up to 1).</li>
          <li><b>Output = A × V</b> (7×7 × 7×3 = 7×3): one new vector per token.</li>
        </ol>
        <Tex block>{String.raw`\mathrm{Attention}(Q,K,V) = \mathrm{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}\right) V`}</Tex>
        <p>Two matrix multiplications and a softmax, with no loop over the words. GPUs are built for exactly this, which is why transformers train so much faster than RNNs, which must read one word after another.</p>
      </>
    ),
    stage: at(8, <PipelineMovie />),
    takeaway: 'Attention(Q, K, V) = softmax(Q·Kᵗ ÷ √d_k)·V for all tokens at once.',
  },
  {
    title: 'Decoders: the causal mask',
    body: (
      <>
        <p>GPT-style models learn by predicting the next word. If "it" could attend to "hungry" during training, it would be looking at the answer. So decoders block every future position with a <b>causal mask</b>:</p>
        <ol className="lsn-steps">
          <li>Build a mask M: 0 for the past and the token itself (on and below the diagonal), −∞ for the future (above the diagonal).</li>
          <li><b>Add</b> M to the scaled scores (add, not multiply). score + 0 keeps the score; score + (−∞) = −∞.</li>
          <li>Run softmax. Since e^(−∞) = 0, every future weight becomes exactly 0, and each row's weight is shared out over the past only.</li>
        </ol>
        <p>Encoders such as BERT skip the mask (every token sees every token). Decoders such as GPT and Llama always use it. Encoder-decoders such as T5 use both, plus cross-attention from the decoder to the encoder.</p>
      </>
    ),
    stage: at(9, <MaskMovie />),
    takeaway: 'Add −∞ above the diagonal before softmax so no token can attend to the future.',
  },
  {
    title: 'The cost: n² scores',
    body: (
      <>
        <p>Every token scores every token, so the score grid has n × n cells, for every head in every layer.</p>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>7 tokens</b>49 scores.</li>
          <li style={def('#f97316')}><b>4,096 tokens</b>about 16.8 million scores.</li>
          <li style={def('#dc2626')}><b>128,000 tokens</b>about 16.4 billion scores.</li>
        </ul>
        <p>Double the length and the work grows four times. This is why long context is expensive. FlashAttention avoids storing the whole grid in memory, the KV cache avoids recomputing keys and values during generation, and sliding-window or linear attention change the pattern itself.</p>
      </>
    ),
    stage: at(10, <CostMovie />),
    takeaway: 'Attention work and memory grow with the square of the sequence length.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What are Q, K and V, and why three separate projections?</dt><dd>The query is what a token searches for, the key is the label it is matched by, and the value is the content it passes on. Separate learned matrices let one token search for one thing while being found for another. Using the raw vectors for all three would make every token attend mostly to tokens similar to itself.</dd></dl>
        <dl className="lsn-qa"><dt>Why is K transposed in Q·Kᵗ?</dt><dd>Q is (n×d) and K is (n×d). To get every query-key dot product, each key must become a column: Kᵗ is (d×n), so Q·Kᵗ is (n×n), with cell (i, j) = q_i · k_j.</dd></dl>
        <dl className="lsn-qa"><dt>Why divide by √d_k?</dt><dd>The variance of a dot product of random vectors grows with d_k, so scores grow like √d_k. Large scores saturate softmax (near one-hot), its gradients vanish, and training stalls. Dividing by √d_k keeps the score variance near 1.</dd></dl>
        <dl className="lsn-qa"><dt>How does the causal mask work?</dt><dd>Add −∞ to every score where the key position is after the query position, then apply softmax. e^(−∞) = 0, so future tokens get exactly zero weight. It is used in decoders to match next-token training.</dd></dl>
        <dl className="lsn-qa"><dt>What is the complexity of self-attention?</dt><dd>O(n²·d) time and O(n²) memory for the score matrix, per head per layer. FlashAttention removes the quadratic memory by tiling and recomputation, but the compute stays quadratic.</dd></dl>
        <dl className="lsn-qa"><dt>Is attention aware of word order?</dt><dd>No. Shuffle the tokens and the outputs shuffle the same way (permutation equivariance). That is why transformers add positional information, such as sinusoidal encodings, learned positions or RoPE.</dd></dl>
      </>
    ),
    stage: at(11, <PipelineMovie />),
    takeaway: 'Every answer comes from the four moves: project, score, softmax, mix.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Project:</b> Q = XWq, K = XWk, V = XWv (learned matrices).</li>
          <li><b>Score:</b> S = Q·Kᵗ, every query against every key.</li>
          <li><b>Scale and softmax:</b> A = softmax(S ÷ √d_k), with −∞ added for future positions in a decoder.</li>
          <li><b>Mix:</b> output = A·V, a new context-aware vector for every token.</li>
        </ol>
        <p>One attention layer lets every token gather information from the others. Next: running several attention "heads" in parallel (multi-head attention), then stacking them with feed-forward layers into a transformer block.</p>
      </>
    ),
    stage: at(12, <LookupMovie />),
    takeaway: 'Attention(Q, K, V) = softmax(Q·Kᵗ ÷ √d_k)·V.',
  },
];

export default function SelfAttention({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
