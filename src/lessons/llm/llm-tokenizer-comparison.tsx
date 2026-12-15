import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import {
  ByteMovie, CharMovie, ColumnsMovie, cost, count, IntroMovie, LINES, RARE, RareMovie, SpecialMovie, SubwordMovie, total, BudgetMovie,
  WINDOW, withTemplate, WordMovie, WorkloadMovie, wl, PRICE_PER_M,
} from '../three/llm/TokenizerComparisonScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const tel = LINES[1].text;
const telBytes = new TextEncoder().encode(tel).length;
const telChars = [...tel].length;

const FLOW = ['Same text', 'Words', 'Characters', 'Sub-words', 'Bytes', 'Side by side', 'Special tokens', 'Budget', 'Trade-offs', 'Workload', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="tokenizer comparison flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Same text, different tokens',
    body: (
      <>
        <p className="lsn-definition">A <b>tokenizer</b> is the algorithm and vocabulary that turn text into token IDs. Common families are <b>BPE</b> (byte-pair encoding, merges frequent pairs), <b>WordPiece</b> (merges by likelihood) and <b>SentencePiece/Unigram</b> (prunes a large vocabulary by probability); they differ in vocabulary size, how they split rare words, and how many tokens a text costs.</p>
        <p><b>In plain words:</b> there are several ways to chop text into pieces, and each way changes how many pieces you pay for.</p>
        <p>A model never reads letters. A <b>tokenizer</b> first cuts the text into pieces called <b>tokens</b>, and each piece gets a number, its <b>token id</b>. The model only ever sees that list of ids.</p>
        <p>Different tokenizers cut the same text differently. To compare them fairly we keep one fixed world: an English line <code>{LINES[0].text}</code>, a Telugu word <code>{tel}</code> ("namaskāram", a greeting), and a line of Python <code>{LINES[2].text}</code>.</p>
        <p>Switch between the four tokenizers on the right. The text never changes, but the count goes from {total('word')} to {total('byte')} tokens. That count decides how much fits in the model and what each request costs.</p>
      </>
    ),
    stage: at(0, <IntroMovie />),
    takeaway: 'The tokenizer, not the text length, decides how many tokens a request uses.',
  },
  {
    title: 'Whole words: short, but brittle',
    body: (
      <>
        <p>The simplest rule: cut at spaces. <code>{LINES[0].text}</code> becomes 2 tokens, and the Telugu word and the Python line have no spaces, so each is 1 token. Total {total('word')}.</p>
        <p>Turn on "also split punctuation": the English line becomes {count('word', true)[0]} tokens and the code becomes {count('word', true)[2]}. Already the rule changes the count.</p>
        <p>The bigger problem: the vocabulary must list every word. English alone has hundreds of thousands of word forms, plus names, typos and new words. Any word not on the list has no id at all.</p>
      </>
    ),
    stage: at(1, <WordMovie />),
    takeaway: 'Word tokenizers give short sequences but need a huge vocabulary and fail on unseen words.',
  },
  {
    title: 'Characters: nothing is unknown, but long',
    body: (
      <>
        <p>Go to the other extreme: one token per character. Computers store text as <b>Unicode code points</b>: one number per character, like U+0048 for "H".</p>
        <p>Nothing is ever unknown, since every text is made of characters. But {LINES[0].text.length} characters for "Hello, world!" means {count('char')[0]} tokens instead of 2. Total {total('char')}.</p>
        <p>Toggle the Telugu view. On screen it looks like 4 letters, but it is stored as {telChars} code points: vowel signs like ా and the virama ్ are separate code points that join visually. Tokenizers count what is stored, not what you see.</p>
      </>
    ),
    stage: at(2, <CharMovie />),
    takeaway: 'Characters cover everything, but sequences get several times longer, so attention costs more.',
  },
  {
    title: 'Sub-words: the middle ground',
    body: (
      <>
        <p>Modern LLMs use <b>sub-word</b> tokenizers (BPE, WordPiece, SentencePiece/Unigram). The vocabulary holds frequent whole words like " world" plus smaller pieces, and any rare word is built from the pieces.</p>
        <p>Here, with a small toy vocabulary we wrote for this lesson: English {count('subword')[0]}, Telugu {count('subword')[1]}, Python {count('subword')[2]}, total {total('subword')}. (A real model's tokenizer splits differently; always count with the exact one.)</p>
        <p>Notice " world" keeps its leading space. Most sub-word tokenizers treat "world" and " world" as different tokens, which is why prompts that differ only in spaces can tokenize differently.</p>
      </>
    ),
    stage: at(3, <SubwordMovie />),
    takeaway: 'Sub-words keep common text compact and can still spell anything rare.',
  },
  {
    title: 'Bytes: the universal fallback',
    body: (
      <>
        <p>Underneath, text is stored as <b>bytes</b> in <b>UTF-8</b>: English letters use 1 byte each, while each Telugu code point uses 3. So the Telugu word is {telChars} code points but {telBytes} bytes.</p>
        <p>A <b>byte-level</b> tokenizer starts from these 256 possible byte values, so it can represent any text in any language, emoji included, with no unknowns. One token per byte gives {total('byte')} tokens here.</p>
        <p>Real byte-level BPE (used by GPT-2 onward) then merges frequent byte runs into bigger tokens, so common English is short, while rarer scripts often stay closer to the byte count.</p>
      </>
    ),
    stage: at(4, <ByteMovie />),
    takeaway: 'Byte-level vocabularies can encode anything; merges decide how short it gets.',
  },
  {
    title: 'Side by side',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>Words: {total('word')}</b>Shortest, but cannot handle unseen words.</li>
          <li style={def('#8b5cf6')}><b>Sub-words: {total('subword')}</b>The practical compromise used by today's LLMs.</li>
          <li style={def('#0ea5e9')}><b>Characters: {total('char')}</b>Never unknown, but long.</li>
          <li style={def('#ef4444')}><b>Bytes: {total('byte')}</b>Never unknown in any language, longest before merges.</li>
        </ul>
        <p>Look at the colours inside each column: Telugu (pink) grows the most as units get smaller, because its letters are multi-byte. There is no fixed "tokens per word": the language, the text type and the tokenizer all change it.</p>
      </>
    ),
    stage: at(5, <ColumnsMovie />),
    takeaway: 'Smaller units: fewer unknowns, longer sequences. Sub-words sit in the sweet spot.',
  },
  {
    title: 'Special tokens and chat templates',
    body: (
      <>
        <p>Before your message reaches a chat model, a <b>chat template</b> wraps it with <b>special tokens</b>: reserved ids that mark structure, like who is speaking or where a reply starts.</p>
        <p>Toggle the template. <code>{'<|user|>'}</code> and <code>{'<|assistant|>'}</code> look like many characters, but each is <b>one</b> token, so the sub-word count goes from {total('subword')} to {withTemplate('subword')}.</p>
        <p>The exact markers differ per model family. Using the wrong template, or typing these markers as plain text, makes the model see something different from what it was trained on.</p>
      </>
    ),
    stage: at(6, <SpecialMovie />),
    takeaway: 'Templates add special tokens; they count toward the window and the bill.',
  },
  {
    title: 'Tokens are your budget',
    body: (
      <>
        <p>Everything in a request is measured in tokens: the system prompt, the template, your text and the answer all share one <b>context window</b>. With a tiny {WINDOW}-token window, the sub-word version uses {withTemplate('subword')} and leaves {WINDOW - withTemplate('subword')}; the byte version uses {withTemplate('byte')} and leaves only {WINDOW - withTemplate('byte')}.</p>
        <p>APIs charge per token. At an illustrative ${PRICE_PER_M} per million input tokens:</p>
        <span className="lsn-formula">{`cost = tokens × price per token\nsub-word: ${withTemplate('subword')} × $${PRICE_PER_M}/1,000,000 = $${cost(withTemplate('subword')).toFixed(6)}\nbytes:    ${withTemplate('byte')} × $${PRICE_PER_M}/1,000,000 = $${cost(withTemplate('byte')).toFixed(6)}`}</span>
        <p>Tiny numbers per request, but multiplied by millions of requests, a tokenizer that splits your language 3× finer means a 3× bigger bill and a 3× smaller effective window.</p>
      </>
    ),
    stage: at(7, <BudgetMovie />),
    takeaway: 'Token count = context used = money spent. Measure it.',
  },
  {
    title: 'Problem → fix → new problem',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Problem:</b> a new word like "{RARE}" is not in a word vocabulary, so it becomes an unknown token and its meaning is lost.</li>
          <li><b>Fix:</b> sub-words build it from known pieces; byte fallback guarantees even a never-seen script can be encoded.</li>
          <li><b>New problem:</b> anything the tokenizer saw rarely in training (other languages, code indentation, long numbers) gets cut into many small pieces. It costs more, fills the window faster, and the model sees less meaningful units.</li>
        </ol>
        <p>Switch between the three strategies to watch each one.</p>
      </>
    ),
    stage: at(8, <RareMovie />),
    takeaway: 'Sub-words fixed unknown words, but created uneven costs across languages and text types.',
  },
  {
    title: 'Measure your real workload',
    body: (
      <>
        <p>Words, characters and bytes are rough guides only. Compare the four real-looking requests on the right: the Telugu request has {wl[1].words} words but {wl[1].bytes} bytes; the order number is 1 "word" of {wl[3].chars} digits, and many tokenizers split long numbers into small chunks.</p>
        <ol className="lsn-steps">
          <li>Collect representative inputs for every language and text type you serve.</li>
          <li>Count with the <b>exact</b> tokenizer and version of the model you deploy, including its chat template.</li>
          <li>Reserve room for the answer, then set limits and price estimates from those measurements.</li>
          <li>Re-measure whenever you change model, tokenizer version or template.</li>
        </ol>
      </>
    ),
    stage: at(9, <WorkloadMovie />),
    takeaway: 'Never estimate tokens from words: count with the deployed tokenizer.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>Why do LLMs use sub-word tokenizers instead of words or characters?</dt>
        <dd>Word vocabularies explode and fail on unseen words; characters never fail but make sequences several times longer, which raises attention cost. Sub-words keep frequent text compact and build rare words from known pieces, with a fixed vocabulary of roughly 30k to 200k entries.</dd>
        <dt>Character-level vs byte-level?</dt>
        <dd>Characters count Unicode code points; bytes count the UTF-8 encoding, where one code point can be 1 to 4 bytes (Telugu letters are 3). Byte-level BPE starts from 256 byte values so nothing is ever unknown, then merges frequent byte runs.</dd>
        <dt>Why can the same sentence cost more in Telugu or Hindi than in English?</dt>
        <dd>Tokenizers are trained mostly on English, so English words get long merged tokens while other scripts are split into many short pieces, often close to their byte length. More tokens means more cost, slower generation and less room in the context window.</dd>
        <dt>What are special tokens?</dt>
        <dd>Reserved ids with a structural meaning (start/end of text, role markers, padding). The chat template inserts them; each counts as one token, and using the wrong template changes what the model sees.</dd>
        <dt>How do you estimate token usage for a product?</dt>
        <dd>Run representative inputs through the exact tokenizer version and template of the deployed model, per language and content type, add expected output length, and re-measure after any model or template change.</dd>
      </dl>
    ),
    stage: at(10, <ColumnsMovie />),
    takeaway: 'Explain the word / character / sub-word / byte trade-off and how tokens drive cost.',
  },
  {
    title: 'Recap',
    body: (
      <ol className="lsn-steps">
        <li>A tokenizer turns text into ids; the model only sees ids.</li>
        <li>Words: short but brittle. Characters: safe but long.</li>
        <li>Sub-words keep common text short and spell rare words from pieces.</li>
        <li>Byte-level vocabularies can encode any language; merges shorten common text.</li>
        <li>Templates add special tokens; tokens fill the window and set the price.</li>
        <li>Count with the real tokenizer on real inputs, per language.</li>
      </ol>
    ),
    stage: at(11, <IntroMovie />),
    takeaway: 'Same text, different tokenizer, different length, cost and context.',
  },
];

export default function TokenizerComparison({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
