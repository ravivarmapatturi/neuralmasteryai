import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  BankMovie, BE, CosMovie, CostMovie, E, E0, GeometryMovie, IdMovie, LearnMovie, OneHotMovie, PipeMovie, ProductMovie, TableMovie, TiedMovie,
  VOCAB, contextual, cos, embCost, f2, trainDog,
} from '../three/llm/TokenEmbeddingsScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const vec = (v: number[]) => `[${v.map(f2).join(', ')}]`;
const gpt2 = embCost('gpt2'), l8 = embCost('l3_8b'), l70 = embCost('l3_70b');
const n = (x: number) => x.toLocaleString('en-US');
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const run = trainDog(20);
const bankA = contextual(0), bankB = contextual(1);

const FLOW = ['IDs', 'One-hot', 'Table', 'Lookup', 'Space', 'Cosine', 'Learning', 'Cost', 'Tied', 'Context', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="token embeddings flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Text becomes ids, and ids mean nothing',
    body: (
      <>
        <p className="lsn-definition">A <b>token embedding</b> is the learned vector a model looks up for each token ID: row <i>i</i> of an embedding matrix of size vocabulary × model dimension. It is the model's first numeric representation of the token, adjusted during training so related tokens get related vectors.</p>
        <p><b>In plain words:</b> each token number picks out a row of learned numbers, and words used alike end up with similar rows.</p>
        <p>Our running example is the sentence "the cat sat on the mat". A tokenizer (previous lessons) has already cut it into six tokens. Our toy vocabulary has only 8 entries: the, cat, dog, sat, ran, on, mat, rug.</p>
        <ul className="lsn-defs">
          <li style={def('#475569')}><b>Vocabulary</b>The fixed list of every token the model knows, like the word list at the back of a dictionary. Its size is written <Tex>{'V'}</Tex>.</li>
          <li style={def('#2563eb')}><b>Token id</b>The position of a token in that list. "cat" is entry 1, so its id is 1.</li>
        </ul>
        <p>A neural network only does arithmetic, so it needs numbers. The obvious idea is to feed it the id itself. That fails: an id is a name tag, like a seat number in a cinema. Seat 2 is next to seat 3, but that says nothing about the people sitting there.</p>
        <p>Watch the number line. "dog" (2) is exactly 1 away from "cat" (1) and exactly 1 away from "sat" (3). Arithmetic on ids would treat a verb and an animal as equally related to "dog". We need a representation where closeness can actually mean something.</p>
      </>
    ),
    stage: at(0, <IdMovie />),
    takeaway: 'A token id is an index into the vocabulary, not a quantity. Its size and its neighbours mean nothing.',
  },
  {
    title: 'First fix: one-hot vectors, and why they fail',
    body: (
      <>
        <p>To stop ids from pretending to be quantities, give each token its own axis.</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>One-hot vector</b>A list of <Tex>{'V'}</Tex> numbers that are all 0 except a single 1 at the token's id. Like a row of light switches where exactly one is on.</li>
          <li style={def('#c2410c')}><b>Dot product</b>Multiply two vectors number by number, then add the results. Large when the vectors point the same way.</li>
          <li style={def('#7c3aed')}><b>Cosine similarity</b>The dot product divided by both lengths: 1 = same direction, 0 = unrelated, −1 = opposite.</li>
        </ul>
        <p>Pick any pair. Two different one-hot vectors never have their 1 in the same place, so every term of the dot product is 0 × something. The cosine is 0 and the distance is √2 for <i>every</i> pair. "cat" is no closer to "dog" than to "mat". Nothing learned about cats can carry over to dogs.</p>
        <p>The second problem is size. GPT-2 has 50,257 tokens, so each one-hot vector has 50,257 numbers, all but one of them zero.</p>
      </>
    ),
    stage: at(1, <OneHotMovie />),
    takeaway: 'One-hot vectors are huge, and every pair is equally far apart (cosine 0). They carry no similarity.',
  },
  {
    title: 'The fix: a learned embedding table',
    body: (
      <>
        <p>Instead, give every token a short list of <Tex>{'d'}</Tex> numbers that the model is free to learn. Stack those lists, one row per vocabulary entry, and you get a matrix.</p>
        <ul className="lsn-defs">
          <li style={def('#be185d')}><b>Embedding table E</b>A matrix with <Tex>{'V'}</Tex> rows and <Tex>{'d'}</Tex> columns. Row <Tex>{'i'}</Tex> is the vector for token id <Tex>{'i'}</Tex>. Think of a dictionary where the page number is the id and the definition is a row of numbers.</li>
          <li style={def('#2563eb')}><b>Embedding</b>One row of that table: the vector the model uses for a token.</li>
          <li style={def('#0d9488')}><b>d (embedding dimension)</b>How many numbers each row has. Our toy uses 3 so we can draw it; GPT-2 uses 768.</li>
        </ul>
        <Tex block>{String.raw`E \in \mathbb{R}^{V \times d}, \qquad x_t = E[\,\text{id}_t\,]`}</Tex>
        <p>Embedding a token is a plain lookup: id 1 means "copy row 1". The scene walks through all six tokens and stacks the copied rows into <Tex>{'X'}</Tex>, a 6 × 3 matrix. The second "the" copies exactly the same row as the first one: {vec(E[0])}. The table does not know where in the sentence a token is.</p>
      </>
    ),
    stage: at(2, <TableMovie />),
    takeaway: 'Embedding = row lookup. The id picks a row of a learned V × d table.',
  },
  {
    title: 'Why a lookup is a matrix product',
    body: (
      <>
        <p>Papers often write the embedding layer as a matrix multiplication. That is the same operation as the lookup, seen another way.</p>
        <Tex block>{String.raw`\text{onehot}(i)\; E \;=\; E[\,i\,]`}</Tex>
        <ol className="lsn-steps">
          <li>Write the token as its one-hot column of 8 numbers.</li>
          <li>Multiply every row of <Tex>{'E'}</Tex> by the matching one-hot number. Seven rows are multiplied by 0 and vanish.</li>
          <li>Add the rows up. Only the row with the 1 is left, so the sum is that row.</li>
        </ol>
        <p>The scene does the multiply-and-add for each column with the real numbers. Switch between cat, sat and mat: the result always equals the token's row.</p>
        <p>This is why the embedding layer is a normal linear layer with no bias, and gets gradients like one. It is also why nobody computes it this way: GPT-2 would do 38.6 million multiplications per token, almost all by zero, to copy 768 numbers. Frameworks such as <code>nn.Embedding</code> index the row directly.</p>
      </>
    ),
    stage: at(3, <ProductMovie />),
    takeaway: 'one-hot × E selects one row. Same maths, but indexing is the fast way to do it.',
  },
  {
    title: 'Embedding space: similar tokens end up close',
    body: (
      <>
        <p>With <Tex>{'d = 3'}</Tex> every row is an arrow in 3D space. Start with the <b>untrained</b> table: its numbers are random, as they are in a real model before training. The arrows point anywhere. cat · dog is {f2(cos(E0[1], E0[2]))} and cat · mat is {f2(cos(E0[1], E0[6]))}: no structure.</p>
        <p>Now switch to the <b>trained</b> table. Animals point one way, the verbs another, the floor coverings a third. cat · dog is {f2(cos(E[1], E[2]))}, sat · ran is {f2(cos(E[3], E[4]))}, but cat · mat is only {f2(cos(E[1], E[6]))}.</p>
        <p>Nobody wrote these directions in. No column is labelled "animal". Training pushed tokens that appear in similar places in text toward similar directions, because that made predicting the next token easier. Real models do this in hundreds or thousands of dimensions; a 3D picture of them is always a squashed projection.</p>
      </>
    ),
    stage: at(4, <GeometryMovie />),
    takeaway: 'Rows start random. Training arranges them so tokens used alike point alike.',
  },
  {
    title: 'Measuring closeness: cosine similarity',
    body: (
      <>
        <p>"Close" needs a number. For embeddings the standard one is the cosine of the angle between two arrows:</p>
        <Tex block>{String.raw`\cos(a,b) = \frac{a \cdot b}{\lVert a\rVert \, \lVert b\rVert}`}</Tex>
        <ol className="lsn-steps">
          <li>Dot product: multiply the two rows number by number and add.</li>
          <li>Length of each row: square root of its own dot product with itself.</li>
          <li>Divide the dot product by both lengths.</li>
        </ol>
        <p>Dividing by the lengths removes size and keeps only direction. That matters because frequent tokens often get longer vectors, and we do not want "the" to look similar to everything just because it is long.</p>
        <p>Pick a token to see its nearest neighbours ranked. For "sat" the nearest is "ran" ({f2(cos(E[3], E[4]))}), and "mat" and "rug" come out slightly negative. Retrieval systems and "find similar words" tools rank by exactly this number.</p>
      </>
    ),
    stage: at(5, <CosMovie />),
    takeaway: 'cos = dot product ÷ both lengths. It compares direction only.',
  },
  {
    title: 'How the table is learned: only used rows move',
    body: (
      <>
        <p>The table is trained like every other weight: compute a loss, take its gradient, step against the gradient.</p>
        <ul className="lsn-defs">
          <li style={def('#b91c1c')}><b>Loss</b>One number saying how wrong the model was. Here: the model should give a high score to the word that really came next.</li>
          <li style={def('#c2410c')}><b>Gradient</b>For every number in the table, how much the loss would rise if that number grew a little. Stepping against it lowers the loss.</li>
        </ul>
        <p>Our toy objective: the model scores "dog followed by sat" as the dot product of the dog row with a fixed output vector for "sat", and the loss is <Tex>{String.raw`-\log \sigma(e_{\text{dog}} \cdot c_{\text{sat}})`}</Tex>. The dog row starts random, at {vec(E0[2])}.</p>
        <p>Drag the slider. Look at the gradient matrix: only the dog row is non-zero. The other 7 rows were not looked up, so the loss does not depend on them and their gradient is exactly 0. This is the one-hot product from earlier at work: a 0 weight passes back a 0 gradient.</p>
        <p>After 20 updates the dog row is {vec(run[20].e)} and cos(dog, cat) has gone from {f2(cos(E0[2], E[1]))} to {f2(cos(run[20].e, E[1]))}, because dog is followed by the same words as cat. A practical consequence: tokens that rarely appear in the training data get few updates and keep poor, almost random rows.</p>
      </>
    ),
    stage: at(6, <LearnMovie />),
    takeaway: 'The gradient of the embedding table is zero except in the rows used by the batch.',
  },
  {
    title: 'What the table costs: V × d parameters',
    body: (
      <>
        <p>The table has one learned number per cell, so it costs <Tex>{String.raw`V \times d`}</Tex> parameters. That is cheap per token, but vocabularies are large.</p>
        <ul className="lsn-defs">
          <li style={def('#be185d')}><b>GPT-2 small</b>{`${n(gpt2.V)} × ${n(gpt2.d)} = ${n(gpt2.one)} numbers, ${pct(gpt2.share)} of its ${n(gpt2.total)} parameters.`}</li>
          <li style={def('#7c3aed')}><b>Llama-3 8B</b>{`${n(l8.V)} × ${n(l8.d)} = ${n(l8.one)} per table. It keeps a separate output table too, so ${n(l8.emb)} in total, ${pct(l8.share)} of the model.`}</li>
          <li style={def('#2563eb')}><b>Llama-3 70B</b>{`${n(l70.V)} × ${n(l70.d)} = ${n(l70.one)} per table, only ${pct(l70.share)} of the model, because the transformer blocks grow faster than the table.`}</li>
        </ul>
        <p>So a bigger vocabulary is a real trade-off. It makes sequences shorter (fewer tokens per sentence, cheaper attention), but adds rows that cost memory and that each see fewer training examples. Small models feel this most: almost a third of GPT-2 small is its embedding table.</p>
      </>
    ),
    stage: at(7, <CostMovie />),
    takeaway: 'Embedding parameters = V × d (twice if the output head is separate). Big share for small models.',
  },
  {
    title: 'Tied input and output embeddings',
    body: (
      <>
        <p>At the other end of the model, the last hidden vector <Tex>{'h'}</Tex> must become one score per vocabulary token. That also needs a <Tex>{String.raw`V \times d`}</Tex> matrix.</p>
        <ul className="lsn-defs">
          <li style={def('#15803d')}><b>Logit</b>The raw score for one candidate next token, before softmax turns all scores into probabilities.</li>
          <li style={def('#be185d')}><b>Weight tying</b>Reusing the input table <Tex>{'E'}</Tex> as the output matrix: <Tex>{String.raw`\text{logits} = h\,E^{\top}`}</Tex>.</li>
        </ul>
        <p>The transpose turns each token's row into a column. The logit for a token is then the dot product of <Tex>{'h'}</Tex> with that token's own embedding. The scene computes all 8, one column at a time, then the softmax. With <Tex>{'h'}</Tex> = [2, −2, 2], "rug" and "mat" score highest, because <Tex>{'h'}</Tex> points the way their rows point.</p>
        <p>Tying saves <Tex>{String.raw`V \times d`}</Tex> parameters (38.6 M in GPT-2) and makes sense: a token that is easy to recognise in the input should be easy to predict in the output. Large models such as Llama-3 untie them for extra flexibility, since the table is a small share of their size. Toggle the head to see a separate, independently learned <Tex>{String.raw`W_{\text{out}}`}</Tex> give different probabilities.</p>
      </>
    ),
    stage: at(8, <TiedMovie />),
    takeaway: 'Tied: logits = h · Eᵀ, one table for input and output. Untied: a second V × d matrix.',
  },
  {
    title: 'Static vs contextual: the two "bank"s',
    body: (
      <>
        <p>The table gives every token one fixed row, whatever the sentence. "bank" in "muddy river bank" and in "cash at bank" gets the same row, {vec(BE[4])}. That vector is <b>static</b>.</p>
        <ul className="lsn-defs">
          <li style={def('#be185d')}><b>Static embedding</b>The row from the table. Depends only on the token id. word2vec and GloVe vectors are static.</li>
          <li style={def('#0369a1')}><b>Contextual embedding</b>The vector for a token after attention layers have mixed in information from its neighbours. Depends on the whole sentence.</li>
        </ul>
        <p>The scene runs one bare attention step (no learned projections, just softmax of scaled dot products) for "bank". In the river sentence it puts {f2(bankA.w[1])} weight on "river" and comes out at {vec(bankA.out)}. In the cash sentence it puts {f2(bankB.w[0])} on "cash" and comes out at {vec(bankB.out)}.</p>
        <p>Same row in, different vectors out: the two contextual "bank"s have cosine {f2(cos(bankA.out, bankB.out))}, while the static rows have cosine 1.00. This is why an LLM's token embedding is only the starting point. The meaning of a word in a sentence is built by the layers above it.</p>
      </>
    ),
    stage: at(9, <BankMovie />),
    takeaway: 'The table is static (one row per id). Attention makes it contextual (one vector per occurrence).',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <p>The scene shows the whole embedding layer with its tensor shapes. Try answering each question before reading the answer.</p>
        <dl className="lsn-qa"><dt>What does the embedding layer do, and what shapes go in and out?</dt><dd>It maps each integer id to a row of a learned matrix E of shape (V, d). Input ids (B, T) become (B, T, d). It is mathematically one-hot × E, but implemented as indexing.</dd></dl>
        <dl className="lsn-qa"><dt>Why not feed token ids, or one-hot vectors, directly?</dt><dd>Ids are arbitrary labels; their numeric distance means nothing. One-hot vectors fix that but are V numbers long, and every pair has cosine 0, so nothing learned about one token transfers to a similar one. A dense learned row is short and can place similar tokens close together.</dd></dl>
        <dl className="lsn-qa"><dt>Which embedding rows get updated in a training step?</dt><dd>Only rows for ids that appear in the batch. The gradient of E is non-zero only in those rows (it is a sparse update), and repeated ids add up in the same row. Rare tokens get few updates and stay poorly trained.</dd></dl>
        <dl className="lsn-qa"><dt>How many parameters does the embedding take?</dt><dd>{`V × d. GPT-2 small: ${n(gpt2.one)}, ${pct(gpt2.share)} of the model. Llama-3 8B: ${n(l8.one)} per table, doubled because input and output are untied.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is weight tying and when would you use it?</dt><dd>Using E transposed as the output projection: logits = h Eᵀ. It saves V × d parameters and often helps small models; large models often untie because the table is a small share of their parameters and a separate head is more flexible.</dd></dl>
        <dl className="lsn-qa"><dt>Static vs contextual embeddings?</dt><dd>Static: one vector per token type (the table row, word2vec, GloVe), so "bank" is the same everywhere. Contextual: the hidden state after attention layers, different for each occurrence because it mixes in the neighbours. Position information is added separately (next lesson).</dd></dl>
      </>
    ),
    stage: at(10, <PipeMovie shapes />),
    takeaway: 'Ids (B,T) → rows of E (V,d) → vectors (B,T,d): sparse gradients, V × d cost, often tied to the output.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Text is split into tokens, and each token gets an id. The id is only an index.</li>
          <li>One-hot vectors avoid fake ordering, but are huge and make every pair equally unrelated.</li>
          <li>An embedding table <Tex>{'E'}</Tex> (V × d) gives each id a short learned row. Lookup = one-hot × E = take one row.</li>
          <li>Training moves only the rows that were used, and pulls tokens used alike toward the same direction (cosine near 1).</li>
          <li>The table costs V × d parameters and can be reused, transposed, as the output layer.</li>
          <li>The row is static. Attention layers turn it into a contextual vector, so "bank" can mean two things.</li>
        </ol>
        <p>{`Our "cat" went from id 1 to the row ${vec(E[1])}, which sits next to "dog" and far from "${VOCAB[6]}". Next: adding the position of each token, and RoPE.`}</p>
      </>
    ),
    stage: at(11, <PipeMovie />),
    takeaway: 'Token → id → row of a learned table → a point in space where similar tokens are close.',
  },
];

export default function TokenEmbeddings({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
