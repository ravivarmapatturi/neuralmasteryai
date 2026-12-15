import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { bpe, encode, EncodeMovie, FirstMergeMovie, IdMovie, LoopMovie, StartMovie, tokensUsed, TradeMovie, UnitsMovie } from '../three/llm/TokenizationScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const s0 = bpe(0), s1 = bpe(1), s10 = bpe(10);
const show = (p: string) => p;
const lowest = encode('lowest', s10.merges).pieces;
const ids = lowest.map((p) => s10.vocab.indexOf(p));

const FLOW = ['Units', 'Characters', 'First merge', 'Repeat', 'When to stop', 'New word', 'Token IDs', 'Odd behaviour', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="tokenization flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A model cannot read letters',
    body: (
      <>
        <p className="lsn-definition"><b>Tokenization</b> is the process of splitting text into <b>tokens</b>, the units a language model reads and writes (whole words, sub-word pieces or bytes), and mapping each token to an integer ID from a fixed vocabulary.</p>
        <p><b>In plain words:</b> before a model can read text, we chop it into common chunks and give each chunk a number.</p>
        <p>A neural network only does arithmetic, so text must become numbers first. The first step is to cut the text into pieces called <b>tokens</b> and give each piece a number. The tool that does this is the <b>tokenizer</b>, and its list of allowed pieces is the <b>vocabulary</b>.</p>
        <p>What should a piece be? Try the two obvious choices:</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Whole words</b>Short sequences, but the vocabulary must contain every word ever written. A word not in the list, like "lowest" here, becomes [UNK] (unknown) and its meaning is lost.</li>
          <li style={def('#f59e0b')}><b>Single characters</b>A tiny vocabulary and nothing is ever unknown, but every text gets about 4 times longer. Attention cost grows with the square of the length, so that is expensive.</li>
        </ul>
        <p>Modern LLMs use something in between: <b>sub-word</b> pieces, learned from data. The most common method is <b>byte-pair encoding (BPE)</b>.</p>
      </>
    ),
    stage: at(0, <UnitsMovie />),
    takeaway: 'Words leave unknowns, characters make sequences long; sub-word pieces get the best of both.',
  },
  {
    title: 'Start from characters and count pairs',
    body: (
      <>
        <p>BPE learns its vocabulary from a training text. Ours is tiny: the word "low" appears 5 times, "lower" 2 times, "newest" 6 times and "widest" 3 times.</p>
        <ol className="lsn-steps">
          <li>Split every word into single characters and add an end-of-word mark _, so the tokenizer can tell "est" at the end of a word from "est" in the middle.</li>
          <li>{`The starting vocabulary is just those characters: ${s0.vocab.length} entries.`}</li>
          <li>Count every pair of neighbouring pieces, weighted by how often the word appears. "e + s" occurs once in "newest" (×6) and once in "widest" (×3), so it counts 9.</li>
        </ol>
        <p>{`Storing all ${16} words this way takes ${tokensUsed(s0)} tokens.`}</p>
      </>
    ),
    stage: at(1, <StartMovie />),
    takeaway: 'BPE begins with characters and counts how often each neighbouring pair occurs.',
  },
  {
    title: 'Merge the most frequent pair',
    body: (
      <>
        <p>{`Take the pair at the top of the table, "${show(s0.pairs[0].a)} + ${show(s0.pairs[0].b)}" with ${s0.pairs[0].count} occurrences, and glue it into one new piece, "${show(s0.pairs[0].a + s0.pairs[0].b)}", everywhere it appears.`}</p>
        <ol className="lsn-steps">
          <li>Add the new piece to the vocabulary ({s0.vocab.length} → {s1.vocab.length} entries).</li>
          <li>Record the merge as rule number 1.</li>
          <li>{`Replace the pair in every word. The corpus now needs ${tokensUsed(s1)} tokens instead of ${tokensUsed(s0)}.`}</li>
        </ol>
        <p>Then recount. The pieces have changed, so the pair counts change too: "es + t" now appears where "s + t" used to. When two pairs tie, a fixed rule (here: alphabetical) decides, so training is repeatable.</p>
      </>
    ),
    stage: at(2, <FirstMergeMovie />),
    takeaway: 'One merge = one new vocabulary entry + one rule + shorter text.',
  },
  {
    title: 'Repeat: count, merge, recount',
    body: (
      <>
        <p>BPE training is just this loop, repeated. Drag the slider to step through the first 10 merges. The learned rules are, in order:</p>
        <span className="lsn-formula">{s10.merges.map(([a, b], i) => `${i + 1}. ${show(a)} + ${show(b)}`).join('\n')}</span>
        <p>Frequent endings like "est_" and frequent words like "low" and "newest" become single pieces. Rare words like "widest" stay split into smaller pieces. The tokenizer has learned the statistics of its training text, nothing about meaning.</p>
      </>
    ),
    stage: at(3, <LoopMovie />),
    takeaway: 'Repeating count-merge-recount builds frequent words and word parts into single tokens.',
  },
  {
    title: 'When to stop: vocabulary size vs sequence length',
    body: (
      <>
        <p>{`Every merge adds one vocabulary entry and makes texts shorter. After 10 merges our vocabulary has ${s10.vocab.length} entries and the corpus needs only ${tokensUsed(s10)} tokens instead of ${tokensUsed(s0)}.`}</p>
        <p>Training stops at a chosen vocabulary size. That size is a real design decision:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Bigger vocabulary</b>Shorter sequences (cheaper attention, more text fits the context), but a bigger embedding table and rare pieces that are seen less often in training.</li>
          <li style={def('#dc2626')}><b>Smaller vocabulary</b>A smaller table, but longer sequences.</li>
        </ul>
        <p>GPT-2 uses 50,257 tokens; Llama 3 uses 128,256, partly to handle more languages and code efficiently.</p>
      </>
    ),
    stage: at(4, <TradeMovie />),
    takeaway: 'The vocabulary size trades table size against sequence length.',
  },
  {
    title: 'Encode a word it has never seen',
    body: (
      <>
        <p>{`"lowest" never appears in the training text. To encode it, start from characters and replay the learned merges in the order they were learned. The result is ${lowest.length} tokens: ${lowest.map(show).join(' | ')}.`}</p>
        <p>No [UNK]: any word can be built from known pieces, falling back to single characters in the worst case. Real tokenizers go one step further and start from <b>bytes</b> instead of characters (byte-level BPE), so even emoji or an unseen script can always be encoded.</p>
        <p>Try the other words. Notice that the same rules always give the same split: encoding is deterministic.</p>
      </>
    ),
    stage: at(5, <EncodeMovie />),
    takeaway: 'Encoding replays the learned merges in order; unseen words split into known pieces.',
  },
  {
    title: 'Pieces become token IDs',
    body: (
      <>
        <p>{`The model never sees the text pieces. Each piece is replaced by its position in the vocabulary, its token ID: "lowest" → [${ids.join(', ')}].`}</p>
        <p>These IDs are all the model receives. The next lesson shows how each ID picks a row of the embedding matrix: the vector the transformer actually computes with. Special tokens (like start-of-text or a chat-role marker) are just extra reserved IDs.</p>
      </>
    ),
    stage: at(6, <IdMovie />),
    takeaway: 'Token ID = the piece’s row number in the vocabulary.',
  },
  {
    title: 'Why tokenization causes strange model behaviour',
    body: (
      <>
        <p>Because the model sees pieces, not letters, some failures come straight from the tokenizer:</p>
        <ul className="lsn-defs">
          <li style={def('#8b5cf6')}><b>Spelling and counting letters</b>"How many r's in strawberry?" is hard when "strawberry" is 1 to 3 tokens: the letters are not visible.</li>
          <li style={def('#0ea5e9')}><b>Numbers and arithmetic</b>"12345" may split as "123" + "45", so digits do not line up by place value.</li>
          <li style={def('#f59e0b')}><b>Other languages cost more</b>Languages under-represented in the training text get fewer merges, so the same sentence takes more tokens: higher cost and less fits the context.</li>
          <li style={def('#16a34a')}><b>Spaces matter</b>" low" with a leading space and "low" are usually different tokens.</li>
        </ul>
      </>
    ),
    stage: at(7, <EncodeMovie />),
    takeaway: 'Many odd LLM failures (spelling, arithmetic, language cost) trace back to tokenization.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How does BPE training work?</dt><dd>Start with characters (or bytes). Count all adjacent pairs, weighted by frequency. Merge the most frequent pair into a new token, record the merge, recount. Repeat until the vocabulary reaches the target size.</dd></dl>
        <dl className="lsn-qa"><dt>How is a new word encoded?</dt><dd>Split it into base units, then apply the learned merges in their learned order (by rank). It always succeeds because base units are in the vocabulary.</dd></dl>
        <dl className="lsn-qa"><dt>Why sub-words instead of words or characters?</dt><dd>Words cannot handle unseen words and need huge vocabularies; characters make sequences long and attention O(n²) expensive. Sub-words keep frequent words whole and split rare ones.</dd></dl>
        <dl className="lsn-qa"><dt>What is byte-level BPE?</dt><dd>BPE over the 256 byte values instead of Unicode characters. Every possible string is representable, so there is no unknown token (GPT-2 onwards).</dd></dl>
        <dl className="lsn-qa"><dt>BPE vs WordPiece vs SentencePiece/Unigram?</dt><dd>WordPiece (BERT) merges the pair that most increases training-data likelihood rather than raw count. Unigram (often via SentencePiece) starts big and prunes pieces by likelihood. SentencePiece treats text as a raw stream with spaces as symbols, so it works without pre-splitting words.</dd></dl>
        <dl className="lsn-qa"><dt>How does vocabulary size affect a model?</dt><dd>Larger: shorter sequences and better coverage, but a bigger embedding/output layer and rarer tokens. Smaller: the opposite. It also changes cost, since APIs bill per token.</dd></dl>
      </>
    ),
    stage: at(8, <LoopMovie />),
    takeaway: 'Count pairs, merge the top one, recount; encode by replaying merges.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Text must become numbers; sub-word tokens balance vocabulary size and sequence length.</li>
          <li>BPE training: start from characters, repeatedly merge the most frequent neighbouring pair.</li>
          <li>Encoding: replay the merges in order; unseen words split into known pieces.</li>
          <li>Each piece becomes its vocabulary index, the token ID.</li>
        </ol>
        <p>Next: how each token ID becomes a vector (token embeddings), and how the model learns where each token sits in the sentence.</p>
      </>
    ),
    stage: at(9, <IdMovie />),
    takeaway: 'Text → pieces (BPE) → token IDs → embeddings.',
  },
];

export default function Tokenization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
