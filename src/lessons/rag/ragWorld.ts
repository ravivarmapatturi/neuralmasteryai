/**
 * The running example for the whole RAG module: one company policy document, one question, and real
 * implementations of the mainstream chunking strategies, all working on character offsets so the
 * playground can highlight exactly which characters each chunk holds.
 *
 * Embeddings here are a transparent toy (8 named concept axes, from ChunkingScenes) so every score can be
 * explained; real systems use a learned embedding model, and the lessons say so wherever it matters.
 */
import { cosine, embed } from '../three/llm/ChunkingScenes';

export const DOC_TITLE = 'Employee Leave Policy';

/** Markdown source of the document. Paragraph = blank line, heading = "## ". */
export const DOC = [
  '# Employee Leave Policy',
  '',
  '## Leave',
  'Employees get 20 days of paid leave each year. Leave is earned monthly, about 1.7 days per month.',
  '',
  "Sick leave is separate and needs a doctor's note after 3 days.",
  '',
  '## Requests',
  'Submit a leave request in the HR portal 5 days before you go. A manager approves the request within 2 days.',
  '',
  'If the manager is away, HR approves it instead. Requests longer than 10 days need director sign-off.',
  '',
  '## Carryover',
  'Unused leave expires on December 31. A manager may approve carryover of up to 3 days.',
  '',
  'Carried-over days must be used by March 31.',
].join('\n');

export const QUESTION = 'How soon must a manager approve a leave request?';
export const ANSWER_SENTENCE = 'A manager approves the request within 2 days.';
export const ANSWER = { start: DOC.indexOf(ANSWER_SENTENCE), end: DOC.indexOf(ANSWER_SENTENCE) + ANSWER_SENTENCE.length };

export interface Chunk { start: number; end: number; text: string; heading?: string; parent?: number }

const mk = (start: number, end: number): Chunk => ({ start, end, text: DOC.slice(start, end) });
const trimChunk = (c: Chunk): Chunk => {
  let { start, end } = c;
  while (start < end && /\s/.test(DOC[start])) start++;
  while (end > start && /\s/.test(DOC[end - 1])) end--;
  return mk(start, end);
};
const nonEmpty = (cs: Chunk[]) => cs.map(trimChunk).filter((c) => c.end > c.start);

/* ---------- units ---------- */
/** Word tokens with their character spans. Real systems count with the embedding model's tokenizer (≈ 1.3 tokens per English word). */
export const TOKENS = (() => { const out: { start: number; end: number }[] = []; const re = /\S+/g; let m; while ((m = re.exec(DOC))) out.push({ start: m.index, end: m.index + m[0].length }); return out; })();
/** Sentences (headings count as their own sentence-like block) with character spans. */
export const SENTENCES = (() => {
  const out: { start: number; end: number; heading: boolean }[] = [];
  let pos = 0;
  for (const line of DOC.split('\n')) {
    const lineStart = DOC.indexOf(line, pos);
    pos = lineStart + line.length;
    if (!line.trim()) continue;
    if (line.startsWith('#')) { out.push({ start: lineStart, end: lineStart + line.length, heading: true }); continue; }
    const re = /[^.!?]+[.!?]+/g; let m;
    while ((m = re.exec(line))) { const s = lineStart + m.index + (m[0].length - m[0].trimStart().length); out.push({ start: s, end: lineStart + m.index + m[0].length, heading: false }); }
  }
  return out;
})();

/* ---------- 1. fixed-size character splitting (CharacterTextSplitter with separator "") ---------- */
export function characterSplit(size: number, overlap: number): Chunk[] {
  const step = Math.max(1, size - overlap);
  const out: Chunk[] = [];
  for (let s = 0; s < DOC.length; s += step) { out.push(mk(s, Math.min(DOC.length, s + size))); if (s + size >= DOC.length) break; }
  return nonEmpty(out);
}

/* ---------- 2. recursive character splitting (RecursiveCharacterTextSplitter) ---------- */
export const RECURSIVE_SEPARATORS = ['\n\n', '\n', '. ', ' ', ''];
export function recursiveSplit(size: number, overlap: number, seps = RECURSIVE_SEPARATORS): Chunk[] {
  // split [start, end) into pieces no longer than size, trying separators in order
  const pieces = (start: number, end: number, level: number): [number, number][] => {
    if (end - start <= size) return [[start, end]];
    const sep = seps[level];
    if (sep === '' || level >= seps.length) { const r: [number, number][] = []; for (let s = start; s < end; s += size) r.push([s, Math.min(end, s + size)]); return r; }
    const parts: [number, number][] = []; let s = start;
    for (;;) { const i = DOC.indexOf(sep, s); if (i < 0 || i >= end) { parts.push([s, end]); break; } parts.push([s, i + sep.length]); s = i + sep.length; }
    if (parts.length === 1) return pieces(start, end, level + 1);
    return parts.flatMap(([a, b]) => (b - a > size ? pieces(a, b, level + 1) : [[a, b] as [number, number]]));
  };
  const atoms = pieces(0, DOC.length, 0);
  // merge atoms into chunks up to size, carrying trailing atoms forward as overlap
  const out: Chunk[] = []; let cur: [number, number][] = [];
  const len = (xs: [number, number][]) => (xs.length ? xs[xs.length - 1][1] - xs[0][0] : 0);
  for (const a of atoms) {
    if (cur.length && len([...cur, a]) > size) {
      out.push(mk(cur[0][0], cur[cur.length - 1][1]));
      while (cur.length && (len(cur) > overlap || len([...cur, a]) > size)) cur.shift();
    }
    cur.push(a);
  }
  if (cur.length) out.push(mk(cur[0][0], cur[cur.length - 1][1]));
  return nonEmpty(out);
}

/* ---------- 3. token splitting (TokenTextSplitter) ---------- */
export function tokenSplit(size: number, overlap: number): Chunk[] {
  const step = Math.max(1, size - overlap); const out: Chunk[] = [];
  for (let i = 0; i < TOKENS.length; i += step) { const j = Math.min(TOKENS.length, i + size); out.push(mk(TOKENS[i].start, TOKENS[j - 1].end)); if (j >= TOKENS.length) break; }
  return nonEmpty(out);
}

/* ---------- 4. sentence splitting (pack whole sentences up to a token budget) ---------- */
const tokensIn = (a: number, b: number) => TOKENS.filter((t) => t.start >= a && t.end <= b).length;
export function sentenceSplit(maxTokens: number, overlapSentences: number): Chunk[] {
  const sents = SENTENCES.filter((s) => !s.heading); const out: Chunk[] = []; let i = 0;
  while (i < sents.length) {
    let j = i; while (j + 1 < sents.length && tokensIn(sents[i].start, sents[j + 1].end) <= maxTokens) j++;
    out.push(mk(sents[i].start, sents[j].end));
    if (j + 1 >= sents.length) break;
    i = Math.max(i + 1, j + 1 - overlapSentences);
  }
  return nonEmpty(out);
}

/* ---------- 5. structure-aware (MarkdownHeaderTextSplitter, then recursive inside long sections) ---------- */
export const SECTIONS_MD = (() => {
  const out: { heading: string; start: number; end: number }[] = [];
  const re = /^## (.+)$/gm; let m; const hs: { h: string; at: number; body: number }[] = [];
  while ((m = re.exec(DOC))) hs.push({ h: m[1], at: m.index, body: m.index + m[0].length });
  hs.forEach((h, k) => out.push({ heading: h.h, start: h.body, end: k + 1 < hs.length ? hs[k + 1].at : DOC.length }));
  return out;
})();
export function structureSplit(maxChars: number): Chunk[] {
  return SECTIONS_MD.flatMap((s) => {
    const whole = trimChunk(mk(s.start, s.end));
    if (whole.end - whole.start <= maxChars) return [{ ...whole, heading: s.heading }];
    return recursiveSplit(maxChars, 0).filter((c) => c.start >= s.start && c.end <= s.end).map((c) => ({ ...c, heading: s.heading }));
  });
}

/* ---------- 6. semantic chunking (cut where neighbouring sentences stop being similar) ---------- */
export const SENT_SIMS = (() => { const ss = SENTENCES.filter((s) => !s.heading); return ss.slice(1).map((s, i) => cosine(embed(DOC.slice(ss[i].start, ss[i].end)), embed(DOC.slice(s.start, s.end)))); })();
export function semanticSplit(threshold: number): Chunk[] {
  const ss = SENTENCES.filter((s) => !s.heading); const out: Chunk[] = []; let a = 0;
  for (let i = 0; i < SENT_SIMS.length; i++) if (SENT_SIMS[i] < threshold) { out.push(mk(ss[a].start, ss[i].end)); a = i + 1; }
  out.push(mk(ss[a].start, ss[ss.length - 1].end));
  return nonEmpty(out);
}

/* ---------- 7. parent–child (small-to-big): search small sentence chunks, return the whole section ---------- */
export function parentChildSplit(): { children: Chunk[]; parents: Chunk[] } {
  const parents = structureSplit(10_000);
  const children = sentenceSplit(1, 0).map((c) => ({ ...c, parent: parents.findIndex((p) => c.start >= p.start && c.end <= p.end) }));
  return { children, parents };
}

/* ---------- strategy table used by the playground ---------- */
export type StrategyId = 'character' | 'recursive' | 'token' | 'sentence' | 'structure' | 'semantic' | 'parent-child';
export interface Strategy {
  id: StrategyId; name: string; lib: string; unit: 'characters' | 'tokens' | 'sentences' | '';
  size?: { min: number; max: number; step: number; def: number; label: string };
  overlap?: { min: number; max: number; step: number; def: number; label: string };
  threshold?: { min: number; max: number; step: number; def: number; label: string };
  run: (p: { size: number; overlap: number; threshold: number }) => Chunk[];
  oneLine: string;
}
export const STRATEGIES: Strategy[] = [
  { id: 'character', name: 'Fixed-size (character)', lib: 'CharacterTextSplitter', unit: 'characters', oneLine: 'Cut every N characters, ignoring words and sentences.',
    size: { min: 40, max: 300, step: 10, def: 100, label: 'chunk_size (characters)' }, overlap: { min: 0, max: 100, step: 5, def: 0, label: 'chunk_overlap (characters)' },
    run: (p) => characterSplit(p.size, Math.min(p.overlap, p.size - 10)) },
  { id: 'recursive', name: 'Recursive character', lib: 'RecursiveCharacterTextSplitter', unit: 'characters', oneLine: 'Try paragraph breaks first, then lines, then sentences, then words, so cuts land on natural boundaries.',
    size: { min: 60, max: 400, step: 10, def: 200, label: 'chunk_size (characters)' }, overlap: { min: 0, max: 100, step: 5, def: 20, label: 'chunk_overlap (characters)' },
    run: (p) => recursiveSplit(p.size, Math.min(p.overlap, p.size - 10)) },
  { id: 'token', name: 'Token-based', lib: 'TokenTextSplitter', unit: 'tokens', oneLine: 'Count tokens, the unit model limits and prices use, instead of characters.',
    size: { min: 8, max: 80, step: 2, def: 26, label: 'chunk_size (tokens)' }, overlap: { min: 0, max: 20, step: 1, def: 0, label: 'chunk_overlap (tokens)' },
    run: (p) => tokenSplit(p.size, Math.min(p.overlap, p.size - 1)) },
  { id: 'sentence', name: 'Sentence-based', lib: 'NLTK / spaCy sentence splitter', unit: 'tokens', oneLine: 'Never cut inside a sentence; pack whole sentences up to a token budget.',
    size: { min: 8, max: 60, step: 2, def: 24, label: 'max tokens per chunk' }, overlap: { min: 0, max: 2, step: 1, def: 0, label: 'overlap (sentences)' },
    run: (p) => sentenceSplit(p.size, p.overlap) },
  { id: 'structure', name: 'Structure-aware (headings / layout)', lib: 'MarkdownHeaderTextSplitter · HTML / PDF layout parsers', unit: 'characters', oneLine: 'Follow the document\'s own structure: one chunk per section, the heading kept as metadata.',
    size: { min: 80, max: 400, step: 10, def: 400, label: 'max section size (characters)' },
    run: (p) => structureSplit(p.size) },
  { id: 'semantic', name: 'Semantic', lib: 'SemanticChunker', unit: '', oneLine: 'Embed each sentence and cut where the meaning changes (similarity to the next sentence drops).',
    threshold: { min: 0, max: 0.9, step: 0.05, def: 0.3, label: 'cut when similarity <' },
    run: (p) => semanticSplit(p.threshold) },
  { id: 'parent-child', name: 'Parent–child (small-to-big)', lib: 'ParentDocumentRetriever', unit: '', oneLine: 'Search small chunks for precision, then hand the model their whole parent section for context.',
    run: () => parentChildSplit().children },
];

/* ---------- retrieval with the toy embedding ---------- */
export function retrieve(chunks: Chunk[], q = QUESTION) {
  const qv = embed(q);
  const scores = chunks.map((c) => cosine(qv, embed(c.text)));
  const order = [...scores.keys()].sort((a, b) => scores[b] - scores[a]);
  return { scores, order, top: order[0] };
}
export const holdsAnswer = (c: Chunk) => c.start <= ANSWER.start && c.end >= ANSWER.end;
export const cutsAnswer = (c: Chunk) => c.start < ANSWER.end && c.end > ANSWER.start && !holdsAnswer(c);
export function stats(chunks: Chunk[]) {
  const lens = chunks.map((c) => c.end - c.start);
  const stored = lens.reduce((a, b) => a + b, 0);
  // characters covered at least once (union of ranges) vs characters stored: the difference is overlap
  const sorted = [...chunks].sort((a, b) => a.start - b.start); let covered = 0, reach = -1;
  for (const c of sorted) { if (c.end > reach) { covered += c.end - Math.max(c.start, reach); reach = c.end; } }
  return { n: chunks.length, avg: Math.round(stored / Math.max(1, chunks.length)), min: Math.min(...lens), max: Math.max(...lens), dupPct: covered ? Math.round(((stored - covered) / covered) * 100) : 0, intact: chunks.some(holdsAnswer), cut: chunks.some(cutsAnswer) };
}
export const tokenCount = (c: Chunk) => tokensIn(c.start, c.end);
