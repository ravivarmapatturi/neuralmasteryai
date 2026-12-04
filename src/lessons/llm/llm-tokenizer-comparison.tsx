import LessonShell, { type LessonStep } from '../LessonShell';
import type { CSSProperties } from 'react';
import {
  ByteBoundaryMovie,
  ContextBudgetMovie,
  CountMatrixMovie,
  InterviewMovie,
  RecapMovie,
  SplitMovie,
  SpecialTokensMovie,
  TokenCostMovie,
  type TokenizerKind,
  WordFailureMovie,
} from '../three/llm/TokenizerComparisonScenes';

const defStyle = (color: string) => ({ '--def': color } as CSSProperties);

const STEPS: LessonStep[] = [
  {
    title: 'One message, three kinds of text',
    body: <><p>A language model cannot take letters as input. We will keep these three invented example lines on screen: one English sentence, one Telugu sentence, and one Python loop.</p><ul className="lsn-defs"><li style={defStyle('#2563eb')}><b>Tokenizer</b> A deterministic rule that turns text into vocabulary pieces and integer IDs.</li><li style={defStyle('#16a34a')}><b>Vocabulary</b> The fixed list of pieces that the tokenizer is allowed to emit.</li></ul><p>The counts come from four explicit splitting rules. The subword vocabulary is a teaching vocabulary, not a production model vocabulary, so its counts explain the mechanism rather than predict a service bill.</p></>,
    stage: <SplitMovie tokenizer="subword" />,
    takeaway: 'Tokenization is a deterministic text-to-piece-to-ID step; the exact vocabulary determines the pieces.',
  },
  {
    title: 'Whole words fail on unseen text',
    body: <><ul className="lsn-defs"><li style={defStyle('#2563eb')}><b>Word tokenizer</b> Treats each matched word, number, or punctuation mark as one piece.</li></ul><p>That is compact for familiar sentences, but an unseen compound or code identifier needs another rule or becomes unknown. A fixed word vocabulary cannot promise an ID for every new string.</p><p>Choose the line below. Its pieces and count update from the same example; punctuation stays as its own piece.</p></>,
    stage: <WordFailureMovie />,
    takeaway: 'Whole-word pieces can be short, but a fixed word list cannot cover every new word or identifier.',
  },
  {
    title: 'Characters cover text, at a length cost',
    body: <><ul className="lsn-defs"><li style={defStyle('#16a34a')}><b>Character tokenizer</b> Uses one Unicode code point per piece, including spaces and punctuation.</li></ul><p>It can represent an unfamiliar spelling without an unknown-word token, but a short message can become a long sequence.</p><p>Self-attention compares positions with one another. If a line grows from n pieces to 2n, its full attention score grid grows from n² cells to 4n² cells.</p></>,
    stage: <SplitMovie tokenizer="character" />,
    takeaway: 'Character pieces cover spellings, while longer sequences increase attention work roughly with the square of length.',
  },
  {
    title: 'Subwords trade vocabulary size for length',
    body: <><ul className="lsn-defs"><li style={defStyle('#d97706')}><b>Subword tokenizer</b> Keeps frequent chunks whole and splits unfamiliar strings into smaller known chunks.</li><li style={defStyle('#9333ea')}><b>Longest-match rule</b> At each position, choose the longest vocabulary piece that matches next; otherwise emit one fallback code point.</li></ul><p>Try the English, Telugu, and code lines. This toy vocabulary contains different pieces for each, so one rule can be compact on one kind of text and less compact on another.</p></>,
    stage: <SplitMovie tokenizer="subword" />,
    takeaway: 'Subwords are a middle ground: common chunks stay short, and rare text falls back to known smaller pieces.',
  },
  {
    title: 'Bytes give every string a fallback',
    body: <><ul className="lsn-defs"><li style={defStyle('#2563eb')}><b>Byte-level tokenizer</b> Starts from the bytes that encode a string; byte sequences can also be merged into larger pieces.</li><li style={defStyle('#16a34a')}><b>UTF-8</b> A variable-width encoding: a visible character can require multiple bytes.</li></ul><p>The lower track shows actual UTF-8 bytes in hexadecimal. Production byte-level BPE systems also merge frequent byte sequences; this raw-byte view isolates the fallback so expansion is visible.</p></>,
    stage: <ByteBoundaryMovie />,
    takeaway: 'UTF-8 bytes can represent any text, but raw byte pieces may make some scripts much longer.',
  },
  {
    title: 'Read the count matrix',
    body: <><ul className="lsn-defs"><li style={defStyle('#d97706')}><b>Count matrix</b> A 3 × 4 array; each cell is the computed number of pieces for one line under one rule.</li><li style={defStyle('#9333ea')}><b>Piece-overlap cosine</b> Cosine similarity between token-frequency vectors; it measures shared spellings, not shared meaning.</li></ul><p>The matrix helps plan a workload, but its cells are not language quality scores. A smaller count packs this particular string more tightly; it does not prove that a model understands it better.</p></>,
    stage: <CountMatrixMovie />,
    takeaway: 'Compare token counts on representative traffic by language and format; do not mistake compactness for quality.',
  },
  {
    title: 'The chat template adds control tokens',
    body: <><ul className="lsn-defs"><li style={defStyle('#2563eb')}><b>Special token</b> A dedicated ID that marks a protocol boundary, such as a user message or end of turn.</li><li style={defStyle('#16a34a')}><b>Chat template</b> The serialization rule that wraps message bodies in role and turn markers.</li></ul><p>Think of a special token as a labeled envelope around ordinary text. The template adds these markers; the body tokenizer does not decide who is speaking. Untrusted literal text must not be treated as a typed protocol field.</p></>,
    stage: <SpecialTokensMovie />,
    takeaway: 'Count the serialized chat template, including role and turn markers, rather than the body text alone.',
  },
  {
    title: 'More pieces mean more billed input',
    body: <><p>Many hosted services price input by token count. The cost control uses an explicitly illustrative per-million-token rate and the computed count for the selected text, tokenizer, and three chat markers; it does not claim a current provider price.</p><p>A more fragmented line consumes more of the context window and, under the same price assumption, costs more input. Output tokens are usually accounted separately, so this small calculation isolates the input side.</p></>,
    stage: <TokenCostMovie />,
    takeaway: 'Input cost estimate = serialized input tokens × stated price per token; the price is a scenario knob.',
  },
  {
    title: 'More tokens use more of the window',
    body: <><ul className="lsn-defs"><li style={defStyle('#2563eb')}><b>Context window</b> The model’s limit on input and generated tokens processed together.</li><li style={defStyle('#16a34a')}><b>Output reserve</b> Tokens held aside so generation has room to finish.</li></ul><p>The meter uses the selected example, tokenizer, and output reserve; changing a control recomputes the remaining room.</p><p><span className="lsn-formula">remaining = context limit − serialized input − output reserve</span></p><p>A character-heavy or byte-heavy line can crowd out retrieved evidence before model computation begins. Count with the exact tokenizer revision and chat template used at inference.</p></>,
    stage: <ContextBudgetMovie />,
    takeaway: 'The usable input budget is context limit − serialized input tokens − reserved output tokens.',
  },
  {
    title: 'Interview check',
    body: <><p>Answer each question from the three lines and the live count matrix. The model answers tie the definition to what you just saw.</p><dl className="lsn-qa"><dt>Why use subword pieces instead of whole words or single characters?</dt><dd>Whole-word vocabularies miss novel strings; character vocabularies make long sequences. Subwords keep frequent chunks compact and split rare text into known pieces.</dd><dt>Why can two equally short visible lines have different token counts?</dt><dd>The tokenizer matches pieces from its own vocabulary after its own normalization and pre-tokenization. Telugu UTF-8 bytes and Python punctuation do not map like common English words.</dd><dt>Does byte-level mean one visible character equals one token?</dt><dd>No. A token can contain one or more bytes, and a UTF-8 character can contain multiple bytes. Byte-level BPE merges frequent byte sequences.</dd><dt>What should an inference service count?</dt><dd>The exact serialized prompt with the pinned tokenizer and chat template, plus output reservation. Body character counts are only a rough estimate.</dd><dt>Does a lower token count prove better language understanding?</dt><dd>No. It measures sequence length for this text. Quality needs a task evaluation, and changing tokenization also changes the model’s learned vocabulary and embeddings.</dd><dt>Where does softmax happen?</dt><dd>Tokenization deterministically emits IDs; it does not assign probabilities. Softmax appears later when a model converts next-token logits into a probability distribution.</dd></dl></>,
    stage: <InterviewMovie />,
    takeaway: 'A tokenizer controls representation length; model quality and next-token probabilities are separate measurements.',
  },
  {
    title: 'Replay the full story',
    body: <><p>Replay the same English, Telugu, and Python lines through all four rules. Follow the boundary changes into the count matrix, then add chat markers and compare the serialized length with the context budget.</p><p>For production decisions, measure representative prompts with the pinned tokenizer and template, split the results by language and content type, and leave room for the answer.</p></>,
    stage: <RecapMovie />,
    takeaway: 'Text → pieces → IDs → template markers → context usage: every stage changes what the model receives.',
  },
];

export default function LlmTokenizerComparison({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}

export type { TokenizerKind };
