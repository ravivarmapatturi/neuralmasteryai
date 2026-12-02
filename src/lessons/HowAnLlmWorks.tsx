import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import LessonShell, { type LessonStep } from './LessonShell';
import { LimitsMovie, LoopMovie, OutputMovie, PromptMovie, StreamMovie, TemperatureMovie, TokenizeMovie, TransformerMovie } from './three/LlmScenes';

const PROMPT = 'The capital of France is';

/* ---------- step 1: the prompt travels to the model ---------- */
/* ---------- step 2: tokenizer you can type into ---------- */
function toTokens(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\s*[A-Za-z]+|\s*\d|\s*[^\sA-Za-z\d]|\s+$/g)) {
    const piece = m[0];
    const lead = piece.match(/^\s*/)?.[0] ?? '';
    const word = piece.slice(lead.length);
    if (word.length <= 7) {
      out.push(piece);
      continue;
    }
    // long words break into sub-word pieces, as real tokenizers do
    out.push(lead + word.slice(0, 5));
    for (let k = 5; k < word.length; k += 4) out.push(word.slice(k, k + 4));
  }
  return out;
}
function fakeId(piece: string) {
  let h = 7;
  for (const ch of piece) h = (h * 31 + ch.charCodeAt(0)) % 100_000;
  return h;
}
const CHIP_COLORS = ['#dbeafe', '#dcfce7', '#fef3c7', '#fce7f3', '#ede9fe', '#ccfbf1'];

function TokenizerStage() {
  const [text, setText] = useState(PROMPT);
  const tokens = useMemo(() => toTokens(text), [text]);
  return (
    <div className="lsn-tok">
      <label className="lsn-field">
        <span>Type anything:</span>
        <input value={text} maxLength={140} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="lsn-chips" aria-label="Tokens">
        {tokens.map((tk, k) => (
          <span key={k} className="lsn-chip" style={{ background: CHIP_COLORS[k % CHIP_COLORS.length] }}>
            <b>{tk.replace(/ /g, '·')}</b>
            <small>{fakeId(tk)}</small>
          </span>
        ))}
      </div>
      <p className="lsn-stats">
        {text.length} characters → <b>{tokens.length} tokens</b>
        {tokens.length > 0 && <> · about {(text.length / tokens.length).toFixed(1)} characters per token</>}
      </p>
      <p className="lsn-note">· marks a space. The ids are made up for this demo; a real tokenizer uses a fixed list of about 100,000–200,000 pieces.</p>
    </div>
  );
}

/* ---------- step 8: what a model alone can't do ---------- */
const LIMITS = [
  { icon: '📅', title: 'No fresh knowledge', text: 'Its weights froze at training time. It has never read your documents.', fix: 'Retrieval (RAG)', to: '/docs/llms-genai/rag' },
  { icon: '🛠️', title: 'Cannot act', text: 'It only outputs text. It cannot call an API, send an email or run code.', fix: 'Tools and agents', to: '/docs/agents/agent-fundamentals' },
  { icon: '🧠', title: 'Forgets you', text: 'Each call starts blank. Anything it should remember must be sent again.', fix: 'The context window', to: '/docs/context-engineering/token-budgeting-and-compaction' },
  { icon: '❓', title: 'Can be confidently wrong', text: 'It predicts likely text, not checked facts.', fix: 'Grounding and evaluation', to: '/glossary/hallucination' },
];
function LimitsStage() {
  return (
    <div className="lsn-cards">
      {LIMITS.map((l) => (
        <div key={l.title} className="lsn-card">
          <span className="lsn-card__icon" aria-hidden="true">{l.icon}</span>
          <b>{l.title}</b>
          <span>{l.text}</span>
          <Link to={l.to}>Fix: {l.fix} →</Link>
        </div>
      ))}
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'You send a prompt',
    body: (
      <p>
        You type a question into a chat app. The app sends that text to a large language model running on GPU servers.
        The model can't read letters. It only works with numbers, so the first job is to turn your text into numbers.
      </p>
    ),
    stage: <PromptMovie />,
    takeaway: 'An LLM is one big function: numbers in, a score for every possible next token out.',
  },
  {
    title: 'Text becomes tokens',
    body: (
      <p>
        A tokenizer cuts the text into pieces called tokens: whole words, parts of words, spaces and punctuation. Each
        piece has a fixed number, its id. Short common words are one token; long or rare words are split into several.
        Try typing a long word on the right.
      </p>
    ),
    stage: <TokenizeMovie />,
    extra: { label: '✎ Try it yourself', node: <TokenizerStage /> },
    takeaway: 'Price, speed and the context limit are all counted in tokens, not words. In English, 1 token ≈ 4 characters.',
  },
  {
    title: 'Inside the transformer',
    body: (
      <p>
        Each token id is looked up as an embedding, a long list of numbers that captures meaning. These vectors pass
        through dozens of identical layers. In every layer, attention lets each token look back at earlier tokens and
        decide which ones matter. Watch the purple links: the thicker the link, the more that word matters to "is".
      </p>
    ),
    stage: <TransformerMovie />,
    takeaway: 'Its knowledge lives in the frozen weights of those layers. The model doesn\'t search anything; it computes.',
  },
  {
    title: 'The output: one next token',
    body: (
      <p>
        After the last layer, the model gives a raw score to every token in its vocabulary. Softmax turns those scores
        into probabilities that add up to 1. That list is the model's whole answer for this pass: a guess at the next
        token.
      </p>
    ),
    stage: <OutputMovie />,
    takeaway: '"Predicts the next word" is literal. A paragraph is many single predictions in a row.',
  },
  {
    title: 'Generation is a loop',
    body: (
      <p>
        One token is chosen and added to the end of the input. Then the whole thing runs through the model again to get
        the token after that. This is called autoregressive generation. To save work, the server keeps the earlier
        tokens' results in a KV cache, so each pass only processes the new token.
      </p>
    ),
    stage: <LoopMovie />,
    takeaway: 'Every output token costs one more pass, which is why long answers take longer than long questions.',
  },
  {
    title: 'Temperature: safe or creative',
    body: (
      <p>
        The sampler picks the next token from the probabilities. Temperature reshapes them first. Low temperature makes
        the top token even more likely, which is good for facts and code. High temperature spreads the chances out, which
        gives more varied, creative text. At 0 it always takes the top token.
      </p>
    ),
    stage: <TemperatureMovie />,
    takeaway: 'Same prompt, same model, different temperature: different answers.',
  },
  {
    title: 'Tokens stream back to you',
    body: (
      <p>
        You don't have to wait for the whole answer. Each token is sent to your screen as soon as it is picked, which
        is why replies appear word by word. Two numbers describe the speed: time to the first token, and tokens per
        second after that.
      </p>
    ),
    stage: <StreamMovie />,
    takeaway: 'Streaming doesn\'t make the model faster; it lets you start reading sooner.',
  },
  {
    title: 'What a model alone cannot do',
    body: (
      <p>
        On its own, an LLM only turns text into more text. It has four big gaps, and most of AI engineering is building
        the parts around the model that fill them. The next lessons cover each one.
      </p>
    ),
    stage: <LimitsMovie />,
    extra: { label: 'Where to learn more', node: <LimitsStage /> },
    takeaway: 'Agents, RAG and memory are not new models. They are systems built around this one call.',
  },
];

export default function HowAnLlmWorks({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
