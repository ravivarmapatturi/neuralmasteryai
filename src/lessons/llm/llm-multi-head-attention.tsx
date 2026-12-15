import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CONCAT, ConcatMovie, GridsMovie, H1, H2, HeadMovie, KvMovie, MHA, ONE, OneHeadMovie, SizesMovie, SplitMovie } from '../three/llm/MultiHeadScenes';
import { IT } from '../three/llm/SelfAttentionScenes';

const f2 = (v: number) => v.toFixed(2);
const def = (color: string) => ({ '--def': color }) as CSSProperties;

const FLOW = ['One head', 'Split', 'Head 1', 'Head 2', 'Concat', 'All heads', 'Cost', 'MQA/GQA', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="multi head attention flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One head has to compromise',
    body: (
      <>
        <p className="lsn-definition"><b>Multi-head attention</b> runs several self-attention operations (heads) in parallel, each with its own learned query, key and value projections into a smaller subspace, then concatenates their outputs and projects them back, so different heads can attend to different relationships.</p>
        <p><b>In plain words:</b> instead of one reader, several small readers each look for a different kind of link and then share notes.</p>
        <p>In the self-attention lesson, "it" produced one set of weights. But "it" needs at least two different pieces of information:</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Which noun "it" refers to</b>Here, "cat".</li>
          <li style={def('#2563eb')}><b>What is being said about it</b>Here, the verbs "ate" and "was".</li>
        </ul>
        <p>{`One attention head has one softmax, so it must split a single budget of weight across both needs. With one head of width 4 the weights for "it" are cat ${f2(ONE[IT][1])}, ate ${f2(ONE[IT][2])}, was ${f2(ONE[IT][5])}: a blurred average where neither need is served well.`}</p>
      </>
    ),
    stage: at(0, <OneHeadMovie />),
    takeaway: 'A single attention head gives each token one weighting, so different needs compete.',
  },
  {
    title: 'Split the width into heads',
    body: (
      <>
        <p>Multi-head attention runs several smaller attention operations side by side. The model width d_model is divided equally:</p>
        <Tex block>{String.raw`d_{\text{model}} = h \times d_{\text{head}} \qquad 4 = 2 \times 2 \qquad (\text{real: } 4096 = 32 \times 128)`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#334155')}><b>Head</b>One complete attention computation (project, score, softmax, mix) with its own learned Wq, Wk and Wv.</li>
          <li style={def('#334155')}><b>d_head</b>The width each head works in. Each head's Wq, Wk and Wv are d_model × d_head (here 4 × 2).</li>
        </ul>
        <p>Every head reads the full token vectors, but projects them into its own small space, so each head can learn its own idea of what "relevant" means.</p>
      </>
    ),
    stage: at(1, <SplitMovie />),
    takeaway: 'Multi-head = h parallel attention heads, each of width d_model / h with its own projections.',
  },
  {
    title: 'Head 1: who is "it"?',
    body: (
      <>
        <p>Head 1 computes exactly the self-attention steps from the previous lesson, with its own weight matrices: Q = X·Wq¹, K = X·Wk¹, scores = Q·Kᵀ / √d_head, softmax, then a weighted sum of V.</p>
        <p>{`After training, its query for a pronoun matches keys of nouns. For "it" it gives cat ${f2(H1.A[IT][1])}. Nobody wrote a coreference rule: these weights are what training happened to find useful for predicting the next word.`}</p>
      </>
    ),
    stage: at(2, <HeadMovie initial={0} />),
    takeaway: 'Each head is ordinary scaled dot-product attention with its own learned matrices.',
  },
  {
    title: 'Head 2: what happens to "it"?',
    body: (
      <>
        <p>{`Head 2 sees the same sentence with different matrices. Its query for "it" matches keys of verbs: ate ${f2(H2.A[IT][2])}, was ${f2(H2.A[IT][5])}.`}</p>
        <p>Now each need has its own softmax and nothing has to be averaged away. Switch between the heads: same tokens, same query token, different arcs.</p>
        <p>Studies of trained models find heads that track the previous token, syntax (verb to subject), coreference, and copy patterns ("induction heads"). Many heads are redundant, and some can be removed with little loss.</p>
      </>
    ),
    stage: at(3, <HeadMovie initial={1} />),
    takeaway: 'Different heads learn different relationships over the same tokens.',
  },
  {
    title: 'Concatenate, then mix with Wo',
    body: (
      <>
        <p>Each head returns a small vector for every token (2 numbers here). To get back to the model width:</p>
        <ol className="lsn-steps">
          <li>{`Concatenate the head outputs side by side: [${H1.O[IT].map(f2).join(', ')}] and [${H2.O[IT].map(f2).join(', ')}] become [${CONCAT[IT].map(f2).join(', ')}].`}</li>
          <li>{`Multiply by the learned output matrix Wo (d_model × d_model) so information from different heads can combine: result [${MHA[IT].map(f2).join(', ')}].`}</li>
        </ol>
        <Tex block>{String.raw`\begin{aligned}\mathrm{MultiHead}(X) &= \mathrm{Concat}(\text{head}_1,\dots,\text{head}_h)\,W_O \\ \text{head}_i &= \mathrm{softmax}\!\left(\frac{(XW_Q^{(i)})(XW_K^{(i)})^{\top}}{\sqrt{d_{\text{head}}}}\right) XW_V^{(i)}\end{aligned}`}</Tex>
        <p>The result has the same width as the input, so it can be added to the residual stream exactly as in the transformer block.</p>
      </>
    ),
    stage: at(4, <ConcatMovie />),
    takeaway: 'Concatenate all head outputs, then project with Wo back to d_model.',
  },
  {
    title: 'Every token, every head',
    body: (
      <>
        <p>Each head produces a full attention grid (one row per token) and all heads run in parallel. Pick a token and compare its row in the two grids.</p>
        <p>In practice all heads are computed as one batched matrix multiplication: the Q, K and V matrices are reshaped from (tokens × d_model) to (heads × tokens × d_head), attention runs on every head at once, then the result is reshaped back.</p>
      </>
    ),
    stage: at(5, <GridsMovie />),
    takeaway: 'All heads produce full attention patterns in parallel, as one batched operation.',
  },
  {
    title: 'More heads cost nothing extra',
    body: (
      <>
        <p>Splitting into heads divides the width; it does not add parameters or compute:</p>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>Parameters</b>Wq, Wk, Wv together are still d_model × d_model each, plus Wo: 4·d² per layer, whatever h is.</li>
          <li style={def('#8b5cf6')}><b>Compute</b>h heads × n² scores × d_head = n² × d_model, the same as one wide head.</li>
        </ul>
        <p>So why not 1,000 heads? Each head would be only a few dimensions wide, too narrow to compute useful similarities. d_head between 64 and 128 is typical (GPT-3: 96 heads of 128; Llama-2 7B: 32 heads of 128).</p>
      </>
    ),
    stage: at(6, <SizesMovie />),
    takeaway: 'Heads split the same width: same parameters and compute, more distinct attention patterns.',
  },
  {
    title: 'Sharing keys and values: MQA and GQA',
    body: (
      <>
        <p>During generation, the model stores every past token's keys and values for every head and layer: the <b>KV cache</b>. With many heads, long chats and many users, this cache fills GPU memory and becomes the bottleneck.</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>MHA (multi-head)</b>Every head has its own K and V. Biggest cache.</li>
          <li style={def('#2563eb')}><b>GQA (grouped-query)</b>Query heads are grouped and each group shares one K and V. Llama-2 70B uses 8 groups for 64 query heads.</li>
          <li style={def('#16a34a')}><b>MQA (multi-query)</b>All query heads share a single K and V. Smallest cache, small quality loss.</li>
        </ul>
        <p>Switch modes and compare the cache size for one 4,096-token conversation with 80 layers. GQA keeps most of MHA's quality at a fraction of the memory.</p>
      </>
    ),
    stage: at(7, <KvMovie />),
    takeaway: 'GQA/MQA keep many query heads but share keys and values, shrinking the KV cache.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why multiple heads instead of one?</dt><dd>One head yields one softmax distribution per token, so different relationships compete. Multiple heads attend to different positions and representation subspaces simultaneously, at the same total cost.</dd></dl>
        <dl className="lsn-qa"><dt>Does adding heads add parameters?</dt><dd>No. With d_head = d_model / h, the Q, K, V projections and Wo stay 4·d_model² per layer regardless of h. Compute is also unchanged.</dd></dl>
        <dl className="lsn-qa"><dt>What does Wo do?</dt><dd>Head outputs are concatenated; Wo is a learned d_model × d_model projection that mixes information across heads and maps the result back into the residual stream.</dd></dl>
        <dl className="lsn-qa"><dt>Explain MQA and GQA.</dt><dd>MQA shares one key/value head across all query heads; GQA shares one K/V head per group of query heads. Both shrink the KV cache and memory bandwidth during decoding; GQA is the usual quality/speed compromise.</dd></dl>
        <dl className="lsn-qa"><dt>How is multi-head attention implemented efficiently?</dt><dd>Compute Q, K, V with one matrix multiply each, reshape to (batch, heads, tokens, d_head), run batched attention (e.g. FlashAttention) over all heads, then reshape and apply Wo.</dd></dl>
        <dl className="lsn-qa"><dt>Do heads have fixed jobs?</dt><dd>No job is assigned. Specialisations (previous-token, syntactic, induction heads) emerge in training, and many heads are redundant: pruning studies remove a large share with little loss.</dd></dl>
      </>
    ),
    stage: at(8, <GridsMovie />),
    takeaway: 'Split, attend per head, concatenate, project.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li>One head gives one weighting per token; different needs compete.</li>
          <li>Split d_model into h heads, each with its own Wq, Wk, Wv of width d_head.</li>
          <li>Each head runs scaled dot-product attention and learns its own pattern.</li>
          <li>Concatenate the head outputs and multiply by Wo.</li>
          <li>MQA/GQA share keys and values across heads to shrink the KV cache.</li>
        </ol>
      </>
    ),
    stage: at(9, <ConcatMovie />),
    takeaway: 'MultiHead(X) = Concat(head₁…head_h)·Wo.',
  },
];

export default function MultiHeadAttention({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
