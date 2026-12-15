import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { CANDS, CROSS, CrossMovie, FamiliesMovie, MaskMovie, MlmMovie, NextMovie, predictMask, SRC, TasksMovie, TGT } from '../three/llm/EncoderDecoderScenes';

const f2 = (v: number) => v.toFixed(2);
const def = (color: string) => ({ '--def': color }) as CSSProperties;
const both = predictMask(false), left = predictMask(true);

const FLOW = ['Families', 'Mask', 'BERT', 'GPT', 'Cross-attention', 'Tasks', 'Decoder-only', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="encoder decoder flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Three families from one block',
    body: (
      <>
        <p className="lsn-definition">The <b>encoder–decoder</b> transformer has two stacks: the <b>encoder</b> reads the whole input with bidirectional attention, and the <b>decoder</b> generates the output one token at a time with causal self-attention plus <b>cross-attention</b> to the encoder's outputs. Encoder-only (BERT) and decoder-only (GPT) models keep one of the two.</p>
        <p><b>In plain words:</b> the same building block can read a whole sentence at once, write one word at a time, or do both.</p>
        <p>Every transformer is made of the same blocks you have seen (attention + feed-forward + residuals). Models differ in how those blocks are arranged:</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Encoder-only</b>Reads the whole text at once and outputs one vector per token. Example: BERT. Used for understanding: classification, search embeddings, tagging.</li>
          <li style={def('#2563eb')}><b>Decoder-only</b>Reads left to right and predicts the next token. Examples: GPT, Llama, Claude. Used for generation.</li>
          <li style={def('#8b5cf6')}><b>Encoder-decoder</b>An encoder reads the input; a decoder writes the output while looking back at the encoder. Examples: T5, BART, the original 2017 Transformer, Whisper.</li>
        </ul>
        <p>Switch between them. The two differences that matter are <b>what each token is allowed to see</b> and <b>what the model is trained to predict</b>.</p>
      </>
    ),
    stage: at(0, <FamiliesMovie />),
    takeaway: 'Encoder = read everything; decoder = read the past and write the next token; encoder-decoder = both, linked by cross-attention.',
  },
  {
    title: 'The mask is the architectural difference',
    body: (
      <>
        <p>An encoder and a decoder block can have identical weights. What differs is the attention mask:</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Encoder: no mask</b>Every token attends to every token. "it" can use "hungry", which comes after it. Great for understanding, but it cannot generate: it would be reading the words it is supposed to produce.</li>
          <li style={def('#2563eb')}><b>Decoder: causal mask</b>Scores above the diagonal are set to −∞ before softmax (the self-attention lesson), so each token sees only itself and earlier tokens. That makes left-to-right generation possible.</li>
        </ul>
      </>
    ),
    stage: at(1, <MaskMovie />),
    takeaway: 'Full attention = bidirectional understanding; causal attention = left-to-right generation.',
  },
  {
    title: 'How BERT learns: fill in the blank',
    body: (
      <>
        <p>BERT is trained with <b>masked language modelling (MLM)</b>: hide about 15% of the words and ask the model to predict them from the words on both sides.</p>
        <p>{`Toy example: "The [MASK] ate because it was hungry". Using both sides, the context includes "ate" and "hungry", and the probabilities are ${CANDS.map((c, i) => `${c} ${f2(both.p[i])}`).join(', ')}. With only the left side ("The"), the model is close to guessing: ${CANDS.map((c, i) => `${c} ${f2(left.p[i])}`).join(', ')}.`}</p>
        <p>Seeing both sides is why encoders give rich vectors for understanding tasks. But because the model never learned to write left to right, BERT is not used to generate text.</p>
      </>
    ),
    stage: at(2, <MlmMovie />),
    takeaway: 'Encoders learn by predicting masked words from context on both sides.',
  },
  {
    title: 'How GPT learns: predict the next word',
    body: (
      <>
        <p>A decoder is trained with <b>causal language modelling</b>: the target sequence is the input shifted one position left.</p>
        <span className="lsn-formula">{'input : The  cat  ate  because  it   was     hungry\ntarget: cat  ate  because  it   was  hungry  .'}</span>
        <p>Thanks to the causal mask, position 3 sees only "The cat ate" while predicting "because". So one sentence of 7 tokens gives 7 training examples in a single forward pass. This objective needs no labels at all, only raw text, which is why decoders can be trained on trillions of tokens.</p>
      </>
    ),
    stage: at(3, <NextMovie />),
    takeaway: 'Decoders learn by predicting every next token at once; the causal mask keeps it honest.',
  },
  {
    title: 'Encoder-decoder: cross-attention',
    body: (
      <>
        <p>For translation, an encoder reads the source "the cat ate" with full attention. The decoder writes the French output one token at a time with a causal mask. Between them sits <b>cross-attention</b>:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Queries</b>come from the decoder: the word being written.</li>
          <li style={def('#16a34a')}><b>Keys and values</b>come from the encoder outputs: the source sentence.</li>
        </ul>
        <p>{`While writing "chat", the weights over the source are ${SRC.map((s, j) => `${s} ${f2(CROSS[1][j])}`).join(', ')}: it looks mostly at "cat". While writing "${TGT[3]}", it looks at "ate" (${f2(CROSS[3][2])}). Each decoder block has self-attention, then cross-attention, then the feed-forward network.`}</p>
      </>
    ),
    stage: at(4, <CrossMovie />),
    takeaway: 'Cross-attention: decoder queries attend over encoder keys and values.',
  },
  {
    title: 'Which architecture for which task',
    body: (
      <>
        <p>Use the slider to step through common tasks. The rule of thumb:</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Understanding with a fixed output</b>(a label, a vector, tags per token): encoder-only. Small, fast, bidirectional.</li>
          <li style={def('#2563eb')}><b>Open-ended generation</b>(chat, code, reasoning): decoder-only.</li>
          <li style={def('#8b5cf6')}><b>Transform an input into a different output</b>(translation, summarisation, speech to text): encoder-decoder fits naturally, though large decoder-only models now handle these too.</li>
        </ul>
      </>
    ),
    stage: at(5, <TasksMovie />),
    takeaway: 'Encoders for representations, decoders for generation, encoder-decoders for input→output transformation.',
  },
  {
    title: 'Why decoder-only models took over',
    body: (
      <>
        <p>Almost every large LLM today is decoder-only. Reasons:</p>
        <ol className="lsn-steps">
          <li><b>One simple objective</b> (next token) on unlabelled text, so it scales to trillions of tokens.</li>
          <li><b>Every task becomes text in, text out:</b> classification, translation and summarisation can all be phrased as a prompt and an answer.</li>
          <li><b>In-context learning</b> emerges at scale: examples in the prompt steer the model without retraining.</li>
          <li><b>Efficient generation</b> with the KV cache: past keys and values are computed once and reused.</li>
        </ol>
        <p>Encoders are still everywhere in production, mostly as embedding and re-ranking models for search and RAG, because they are small and fast.</p>
      </>
    ),
    stage: at(6, <FamiliesMovie />),
    takeaway: 'Decoder-only won on scale and generality; encoders remain the workhorse for embeddings and classification.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>BERT vs GPT: what is the difference?</dt><dd>BERT is encoder-only with bidirectional attention, trained by masked language modelling; it produces contextual vectors for understanding tasks. GPT is decoder-only with causal attention, trained to predict the next token; it generates text.</dd></dl>
        <dl className="lsn-qa"><dt>Why can't BERT generate text well?</dt><dd>It was trained to fill blanks using both sides of context, never to produce tokens left to right, and its attention is bidirectional, so there is no natural sequential generation procedure.</dd></dl>
        <dl className="lsn-qa"><dt>What is cross-attention?</dt><dd>Attention where queries come from one sequence (decoder states) and keys/values from another (encoder outputs). It lets the decoder condition each generated token on the whole input.</dd></dl>
        <dl className="lsn-qa"><dt>Why are most LLMs decoder-only?</dt><dd>A single next-token objective on raw text scales easily, every task can be cast as text generation, in-context learning emerges, and generation is efficient with the KV cache.</dd></dl>
        <dl className="lsn-qa"><dt>When would you still pick an encoder?</dt><dd>For embeddings (semantic search, RAG retrieval), classification and token tagging: small encoders are fast, cheap and bidirectional, and fine-tune well with little data.</dd></dl>
        <dl className="lsn-qa"><dt>What does the [CLS] token do in BERT?</dt><dd>A special token at the start whose final vector is used as a summary of the whole input for classification (sentence-embedding models often average all token vectors instead).</dd></dl>
      </>
    ),
    stage: at(7, <MaskMovie />),
    takeaway: 'Mask + objective define the family: MLM/bidirectional vs next-token/causal.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Encoder-only (BERT): full attention, trained to fill masked words, gives vectors.</li>
          <li>Decoder-only (GPT): causal attention, trained to predict the next token, generates text.</li>
          <li>Encoder-decoder (T5): encoder reads input, decoder writes output, linked by cross-attention.</li>
          <li>Decoder-only dominates large LLMs; encoders dominate embeddings and classification.</li>
        </ol>
        <p>Next: how a decoder turns its final vector into probabilities for the next token (softmax), and how training measures its mistakes (cross-entropy).</p>
      </>
    ),
    stage: at(8, <CrossMovie />),
    takeaway: 'What a token may see and what it must predict define the architecture.',
  },
];

export default function EncoderDecoder({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
