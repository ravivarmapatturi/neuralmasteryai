import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import {
  BagOfWordsMovie,
  CountProbMovie,
  GEN_PASSES,
  GenerationMovie,
  InterviewCompareMovie,
  MY_STATS,
  RecapMovie,
  RNN_ORDER_COS,
  RnnMovie,
  SPARSITY_BY_N,
  ScaleAndAccessMovie,
  SparsityMovie,
  TF_CAUSAL,
  TF_UNMASKED,
  TransformerMovie,
  VOCAB_SIZE,
  W2V_ADORE_LOVE,
  W2V_ANALOGY_QUEEN,
  W2V_BANK_MONEY,
  W2V_BANK_RIVER,
  W2V_DOG_CAR,
  W2V_DOG_PUPPY,
  Word2VecMovie,
  f2,
  f3,
  rnnClueGap,
  scaleMetrics,
  softmax,
} from '../three/llm/WhatIsALanguageModelScenes';

const pDogMy = MY_STATS.probs[0];
const lossDogMy = -Math.log(pDogMy);
const pplDogMy = Math.exp(lossDogMy);

const sp2 = SPARSITY_BY_N[1];
const sp3 = SPARSITY_BY_N[2];
const sp4 = SPARSITY_BY_N[3];

const rnnShort = rnnClueGap(2, 0.65);
const rnnLongPlain = rnnClueGap(12, 0.65);
const rnnLongGate = rnnClueGap(12, 0.88);

const tfAttnPuppy = TF_CAUSAL.attn[5][2];
const tfCheatWeight = TF_UNMASKED.attn[2][5];
const tfProbDog = TF_CAUSAL.probs[0];
const tfLossDog = -Math.log(tfProbDog);
const tfPplDog = Math.exp(tfLossDog);

const pPass1 = softmax(GEN_PASSES[0].logits, 1.0)[0];
const pPass2 = softmax(GEN_PASSES[1].logits, 1.0)[0];
const pPass3 = softmax(GEN_PASSES[2].logits, 1.0)[0];
const pJoint3 = pPass1 * pPass2 * pPass3;

const m8 = scaleMetrics(8, 15);
const m70 = scaleMetrics(70, 15);
const m405 = scaleMetrics(405, 15.6);

const Q_STYLE = { fontSize: '1.02rem', lineHeight: 1.35, margin: '0.75rem 0 0.2rem' } as const;

const FLOW = ['Counting', 'Sparsity', 'Bag of words', 'Word2Vec', 'RNNs', 'Transformers', 'Generation', 'Scale', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="what is a language model flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Predict the next word by counting',
    body: (
      <>
        <p className="lsn-definition">A <b>language model</b> is a model that assigns probabilities to sequences of text; in practice it predicts the next token given the tokens before it. A <b>large language model (LLM)</b> is a language model with billions of parameters, trained on very large text corpora, that can generate text by predicting one token at a time.</p>
        <p><b>In plain words:</b> a language model guesses the next word from the words before it, and each new idea in this lesson made that guess smarter.</p>
        <p>
          A <b>language model</b> scores how likely a piece of text is by predicting one next word (or sub-word <b>token</b>)
          from the words before it: <code>P(next | context)</code>. Keep our running sentence on screen:{' '}
          <code>"I love my ___"</code>.
        </p>
        <p>
          Start with the simplest method in a tiny 12-sentence corpus: count every word that immediately follows{' '}
          <code>"my"</code>. We find {MY_STATS.total} matches: <code>dog</code> appears {MY_STATS.counts[0]} times,{' '}
          <code>cat</code> {MY_STATS.counts[1]}, <code>mom</code> {MY_STATS.counts[2]}, <code>puppy</code>{' '}
          {MY_STATS.counts[3]} and <code>car</code> {MY_STATS.counts[4]}. Dividing each count by {MY_STATS.total} turns
          the tallies into probabilities summing to 1.00, with <code>P("dog" | "my") = {f2(pDogMy)}</code>.
        </p>
        <p>
          We measure surprise with <b>cross-entropy loss</b>{' '}
          <code>L = -ln P(true) = {f2(lossDogMy)}</code> and <b>perplexity</b>{' '}
          <code>PPL = e^L = {f2(pplDogMy)}</code>, which means the model is effectively choosing among{' '}
          {f2(pplDogMy)} equally likely guesses.
        </p>
      </>
    ),
    stage: at(0, <CountProbMovie />),
    takeaway: 'At its core, a language model turns context into a probability distribution over every token in its vocabulary.',
  },
  {
    title: 'Why counting breaks: the sparsity wall',
    body: (
      <>
        <p>
          An <b>n-gram model</b> looks at the last <code>n - 1</code> words and reads the probability out of a table. With
          only <code>V = {VOCAB_SIZE}</code> words in our corpus, the full table holds <code>V^n</code> entries: {sp2.possible} cells
          at <code>n = 2</code>, {sp3.possible.toLocaleString()} at <code>n = 3</code>, and {sp4.possible.toLocaleString()} at{' '}
          <code>n = 4</code>.
        </p>
        <p>
          Switch the controls between <code>1-gram</code> and <code>4-gram</code>: at <code>n = 3</code>,{' '}
          {sp3.emptyPct.toFixed(2)}% of the table is empty zeros. Now switch the prompt to{' '}
          <code>"I adore my ___"</code>. Because <code>"adore my"</code> never appeared in our 12 sentences, exact lookup
          returns <b>0 matches</b>, <code>P("dog") = 0.00</code>, and perplexity jumps to <code>∞</code>. Even adding
          Laplace (+1) smoothing only smears tiny probabilities blindly over unrelated words like <code>car</code>.
        </p>
      </>
    ),
    stage: at(1, <SparsityMovie />),
    takeaway: 'N-gram tables explode as V^n and hit exact zeros whenever a new wording appears.',
  },
  {
    title: 'Bag-of-words vectors lose word order',
    body: (
      <>
        <p>
          Instead of memorizing long sequences, what if we count how often each vocabulary word appears anywhere in the
          sentence? That count list is a <b>bag-of-words (BoW)</b> vector. Pick a sentence pair on the right and watch
          both inputs map onto the same 6-number array.
        </p>
        <p>
          Two structural failures show up immediately in geometry. First, <code>"I love my dog"</code> and{' '}
          <code>"dog my love I"</code> (or <code>"dog bites man"</code> and <code>"man bites dog"</code>) land on the
          exact same arrow: cosine similarity is <code>1.00</code> and distance is <code>0.00</code>, because word order
          is erased. Second, switch to <code>1-hot</code> vectors: <code>"dog"</code> and <code>"puppy"</code> sit at 90
          degrees with dot product <code>0.00</code>, so counting has no clue they mean almost the same thing.
        </p>
      </>
    ),
    stage: at(2, <BagOfWordsMovie />),
    takeaway: 'Bag-of-words throws away word order (cos = 1.00 for swapped sentences), and one-hot vectors treat synonyms as orthogonal.',
  },
  {
    title: 'Word2Vec: meaning as nearby vectors',
    body: (
      <>
        <p>
          <b>Word2Vec</b> replaces giant orthogonal one-hot IDs with short, dense vectors learned by sliding a context
          window across raw text. Training pulls words that share neighbours together using dot products{' '}
          <code>sig(u·v)</code> and pushes random non-neighbours apart.
        </p>
        <p>
          Probe the words in 3D space. Near <code>"dog"</code>, you find <code>"puppy"</code> (<code>cos = {f2(W2V_DOG_PUPPY)}</code>),
          while <code>"car"</code> sits far away (<code>cos = {f2(W2V_DOG_CAR)}</code>). Switch to <code>"adore"</code>:{' '}
          it lands right next to <code>"love"</code> (<code>cos = {f2(W2V_ADORE_LOVE)}</code>), bridging the unseen wording
          that broke n-grams. Even relationships align as directions: <code>king - man + woman</code> lands next to{' '}
          <code>queen</code> (<code>cos = {f3(W2V_ANALOGY_QUEEN)}</code>).
        </p>
        <p>
          Now click <code>limit: "bank"</code>. Static embeddings give each word one frozen vector regardless of sentence,
          stranding <code>"bank"</code> halfway between <code>"river"</code> (<code>{f2(W2V_BANK_RIVER)}</code>) and{' '}
          <code>"money"</code> (<code>{f2(W2V_BANK_MONEY)}</code>), and word order is still missing.
        </p>
      </>
    ),
    stage: at(3, <Word2VecMovie />),
    takeaway: 'Dense word vectors capture semantic similarity and analogies, but static vectors still miss sentence context and order.',
  },
  {
    title: 'RNNs keep order, then forget distant clues',
    body: (
      <>
        <p>
          A <b>recurrent neural network (RNN)</b> reads left to right, one token at a time, carrying a running{' '}
          <b>hidden state</b> <code>h[t] = tanh(g · Wh · h[t-1] + Wx · x[t])</code>. Because each step modifies the state
          through <code>Wh</code>, order finally changes the output: running <code>"dog bites man"</code> vs{' '}
          <code>"man bites dog"</code> drops cosine similarity from <code>1.00</code> down to <code>{f2(RNN_ORDER_COS)}</code>.
        </p>
        <p>
          Now drag the clue distance <code>k</code> from {2} tokens up to {16} between an early <code>"puppy"</code> and{' '}
          <code>"my ___"</code>. Two limits appear in the live readout. First, step <code>t</code> cannot run until step{' '}
          <code>t - 1</code> finishes, forcing <code>T</code> sequential hops so GPU cores wait in line. Second, each hop
          multiplies the signal by roughly <code>g</code>: at <code>g = 0.65</code> and <code>k = 12</code>,{' '}
          <code>0.65^12 = {f3(rnnLongPlain.gk)}</code> and state difference shrinks from <code>{f3(rnnShort.diff)}</code>{' '}
          to <code>{f3(rnnLongPlain.diff)}</code> (<b>vanishing gradient</b>). Switching to gated <code>LSTM/GRU</code>{' '}
          retention (<code>g = 0.88</code>) raises <code>g^12</code> to <code>{f3(rnnLongGate.gk)}</code>, slowing the
          decay, yet training stays strictly sequential.
        </p>
      </>
    ),
    stage: at(4, <RnnMovie />),
    takeaway: 'RNNs preserve word order, but sequential left-to-right steps block GPU parallelism and decay distant signals as g^k.',
  },
  {
    title: 'Transformers read every token at once',
    body: (
      <>
        <p>
          A <b>Transformer</b> removes the sequential chain. Give it the 6 tokens <code>"Got a puppy I love my"</code>{' '}
          (each carrying its embedding plus position): every token creates a Query, Key, and Value vector, and{' '}
          <b>self-attention</b> scores all pairs simultaneously via <code>softmax(Q·Kt / √d)</code>.
        </p>
        <p>
          Look at the curved arcs and the <code>6 × 6</code> matrix. In <b>1 parallel hop</b> instead of 6 sequential hops,{' '}
          <code>"my"</code> puts <code>{(tfAttnPuppy * 100).toFixed(0)}%</code> of its attention straight onto{' '}
          <code>"puppy"</code> 3 tokens back, blends the Value vectors, and projects to next-token probabilities with{' '}
          <code>P("dog") = {f2(tfProbDog)}</code> (loss <code>{f2(tfLossDog)}</code>, perplexity <code>{f2(tfPplDog)}</code>).
        </p>
        <p>
          Toggle the <b>causal mask</b>: setting future scores above the diagonal to <code>-∞</code> zeroes them out after{' '}
          <code>exp(-∞) = 0</code>. Turn the mask off and <code>"puppy"</code> cheats by reading <code>{f2(tfCheatWeight)}</code>{' '}
          from future token <code>"my"</code>. The trade-off for 1-hop global reach is computing an <code>n × n</code>{' '}
          attention grid (<code>36</code> pairs here, growing as <code>O(n²)</code>).
        </p>
      </>
    ),
    stage: at(5, <TransformerMovie />),
    takeaway: 'Self-attention connects all tokens in 1 parallel hop using causal masks, trading O(n) sequential delay for O(n²) pair checks.',
  },
  {
    title: 'Generating text one token at a time',
    body: (
      <>
        <p>
          A Transformer outputs raw scores (<b>logits</b>) for the next token, which <b>softmax</b> converts into
          probabilities. To write a sentence, the model runs an <b>autoregressive loop</b>: pick one token, append it to
          the prompt, and feed the longer sequence back in for the next pass.
        </p>
        <p>
          Click through Passes 1 to 3: <code>"I love my"</code> predicts <code>"dog"</code> ({f2(pPass1)}),{' '}
          <code>"I love my dog"</code> predicts <code>"because"</code> ({f2(pPass2)}), and then <code>"he"</code> (
          {f2(pPass3)}). By the probability chain rule, the joint chance of the whole path is their product:{' '}
          <code>{pJoint3.toFixed(3)}</code>.
        </p>
        <p>
          Drag <b>temperature</b> <code>T</code>, which divides logits before softmax (<code>z / T</code>). At{' '}
          <code>T = 0.0</code>, probability locks <code>1.00</code> onto the top token (greedy decoding). Raising{' '}
          <code>T</code> toward <code>1.8</code> flattens the bars, increasing entropy and randomness.
        </p>
      </>
    ),
    stage: at(6, <GenerationMovie />),
    takeaway: 'Full replies come from running next-token prediction in a loop, with temperature shaping each step.',
  },
  {
    title: 'Model size, compute, and open vs proprietary',
    body: (
      <>
        <p>
          Modern LLMs use this same transformer loop scaled up to billions of learned parameters <code>N</code>. Click
          between <code>1B</code>, <code>8B</code>, <code>70B</code>, and <code>405B</code> to see the hardware math:
          storing weights in 16-bit (FP16, 2 bytes each) needs <code>{m8.vram16.toFixed(1)} GiB</code> at <code>8B</code>,{' '}
          <code>{m70.vram16.toFixed(1)} GiB</code> at <code>70B</code> ({m70.gpus80}× 80 GB GPUs), and{' '}
          <code>{m405.vram16.toFixed(1)} GiB</code> at <code>405B</code> ({m405.gpus80}× GPUs), while 4-bit quantization
          cuts weights memory 4×. Training on <code>D</code> tokens costs roughly <code>6·N·D</code> FLOPs; Chinchilla
          scaling uses ~20 tokens per parameter for training efficiency, whereas deployed models like Llama 3 8B overtrain
          on ~15T tokens so a smaller model is cheap at inference (<code>2·N</code> FLOPs per token).
        </p>
        <p>
          Switch between <b>Open-Weight</b> and <b>Proprietary</b>. Open-weight models (Llama, Mistral, Qwen, DeepSeek)
          let you download the weight matrices <code>W</code> onto your own GPU for full data control, quantization, and
          LoRA fine-tuning. Proprietary models keep weights sealed behind a hosted API: you send tokens across the boundary
          and pay per million tokens with zero GPU operations.
        </p>
      </>
    ),
    stage: at(7, <ScaleAndAccessMovie />),
    takeaway: 'Parameters decide GPU VRAM and 2N inference FLOPs; open weights trade hardware ops for control, while APIs trade control for simplicity.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <p>Click through the 5 architectures on the right to verify each answer against the live geometry and numbers.</p>

        <h3 style={Q_STYLE}>1. What does an LLM actually compute, and how does next-token prediction score a whole sentence?</h3>
        <p>
          It maps a token sequence to logits over the vocabulary and applies softmax to output <code>P(w_t | w_&lt;t)</code>, as
          seen in Steps 1 and 7. By the probability chain rule, multiplying those conditional probabilities step by step,{' '}
          <code>∏ P(w_t | w_&lt;t)</code>, defines the exact probability of the entire generated sequence.
        </p>

        <h3 style={Q_STYLE}>2. Why did N-grams and Bag-of-Words fail even before deep networks?</h3>
        <p>
          In Step 2, an n-gram table has <code>V^n</code> cells (99.70% empty at <code>n = 3</code> on our tiny corpus), so any
          unseen phrasing like <code>"I adore my ___"</code> collapses to <code>0.00</code>. In Step 3, Bag-of-Words compresses
          sentences into vocabulary count arrays, which erases order (<code>"dog bites man"</code> and{' '}
          <code>"man bites dog"</code> give <code>cos = 1.00</code>) and treats synonyms as orthogonal one-hot vectors (<code>dot = 0</code>).
        </p>

        <h3 style={Q_STYLE}>3. What did Word2Vec solve, and what structural limit stayed broken?</h3>
        <p>
          Word2Vec (Step 4) learned dense vectors where words sharing contexts cluster together (<code>cos(dog, puppy) = {f2(W2V_DOG_PUPPY)}</code>,{' '}
          <code>cos(adore, love) = {f2(W2V_ADORE_LOVE)}</code>) and linear offsets encode analogies (<code>king - man + woman ≈ queen</code>).
          However, every word gets one static point regardless of context, freezing <code>"bank"</code> halfway between{' '}
          <code>"river"</code> and <code>"money"</code>.
        </p>

        <h3 style={Q_STYLE}>4. Why did Transformers replace RNNs/LSTMs despite O(n²) attention cost?</h3>
        <p>
          In Step 5, RNNs process tokens sequentially (<code>T</code> dependent hops, starving GPU parallelism) and shrink distant
          gradients exponentially as <code>g^k</code> (<code>0.65^12 = {f3(rnnLongPlain.gk)}</code>). In Step 6, self-attention connects
          all tokens in <code>1</code> parallel hop with a causal mask (<code>-∞</code> above the diagonal), trading sequential time
          for parallelizable <code>O(n²)</code> pair comparisons.
        </p>

        <h3 style={Q_STYLE}>5. What is perplexity, and when do you pick an open-weight model over a proprietary API?</h3>
        <p>
          Perplexity is <code>exp(cross-entropy loss)</code> (Step 1), the model's effective branching factor over the next token: useful
          for pretraining text fit, not task helpfulness. Choose open weights (Step 8) when data privacy, custom fine-tuning, or
          high-volume unit economics justify managing GPU VRAM (<code>~2N</code> bytes in FP16, or <code>0.5N</code> in 4-bit); choose a
          proprietary API for zero infrastructure and frontier capability.
        </p>
      </>
    ),
    stage: at(8, <InterviewCompareMovie />),
    takeaway: 'Every modern LLM choice — tokens, attention, causal masks, perplexity, and VRAM sizing — traces back to fixing a prior bottleneck.',
  },
  {
    title: 'Recap: from word counts to LLMs',
    body: (
      <>
        <p>
          Watch the whole progression replay on <code>"I love my ___"</code>. Each idea solved the last failure mode:
        </p>
        <p>
          1. <b>N-gram counts</b> predict seen phrases, then hit <code>V^n</code> sparsity zeros on unseen wording.
          <br />
          2. <b>Bag-of-words</b> avoids sequence explosion, then destroys word order and synonym similarity.
          <br />
          3. <b>Word2Vec</b> learns semantic neighbourhoods, but freezes one static vector per word.
          <br />
          4. <b>RNNs</b> track order left-to-right, then stall sequentially and fade distant clues as <code>g^k</code>.
          <br />
          5. <b>Transformers</b> read every token in 1 parallel hop, loop autoregressively with temperature, and scale
          from 1B edge models to 405B clusters.
        </p>
      </>
    ),
    stage: at(9, <RecapMovie />),
    takeaway: 'Next lesson: how raw text is split into the sub-word tokens that feed every step of this pipeline.',
  },
];

export default function WhatIsALanguageModel({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
