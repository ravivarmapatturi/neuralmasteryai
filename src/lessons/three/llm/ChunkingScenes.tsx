/**
 * Chunking one 3-section leave policy (92 words) for real: fixed-size, fixed-size with overlap, sentence packing, sections.
 * Also the shared toy RAG world for module 06: the policy, a word tokenizer, a transparent 8-concept toy embedding,
 * cosine, BM25 and RRF. Later RAG lessons import these so every number comes from the same corpus.
 * "Tokens" here are whitespace words; real systems count with the model's tokenizer.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

/* ================= shared RAG world ================= */
export const SECTIONS = [
  { name: 'Leave', fill: '#dbeafe', ink: '#1d4ed8', sents: ['Employees get 20 days of paid leave each year.', 'Leave is earned monthly, about 1.7 days per month.', "Sick leave is separate and needs a doctor's note after 3 days."] },
  { name: 'Requests', fill: '#fef3c7', ink: '#b45309', sents: ['Submit a leave request in the HR portal 5 days before you go.', 'A manager approves the request within 2 days.', 'If the manager is away, HR approves it instead.', 'Requests longer than 10 days need director sign-off.'] },
  { name: 'Carryover', fill: '#dcfce7', ink: '#15803d', sents: ['Unused leave expires on December 31.', 'A manager may approve carryover of up to 3 days.', 'Carried-over days must be used by March 31.'] },
];
/** the 10 policy sentences, ids S1..S10 */
export const SENTS = SECTIONS.flatMap((s, si) => s.sents.map((t) => ({ t, si }))).map((s, i) => ({ ...s, id: `S${i + 1}` }));
export const QUESTIONS = [
  { q: 'How soon must a manager approve a leave request?', gold: 4, answer: 'within 2 days' },
  { q: 'Can I keep unused vacation days into next year?', gold: 8, answer: 'a manager may approve carryover of up to 3 days' },
  { q: 'Who approves my time off when my boss is on holiday?', gold: 5, answer: 'HR approves it' },
];
/** whitespace "tokens" (words) of the whole policy, with the section each came from */
export const WORDS = SENTS.flatMap((s) => s.t.split(/\s+/).map((w) => ({ w, si: s.si })));

export const tok = (s: string) => s.toLowerCase().replace(/[^a-z0-9.\- ]/g, ' ').replace(/\.(\s|$)/g, ' ').split(/\s+/).filter(Boolean);
/** 8 readable concept axes of the toy embedding */
export const AXES = ['leave', 'request', 'approval', 'timing', 'carryover', 'sickness', 'amount', 'absence'];
const L = (i: number, v = 1, j = -1, w = 0) => { const e = Array(8).fill(0); e[i] = v; if (j >= 0) e[j] = w; return e; };
/** toy embedding lexicon: each known word adds to one or two concept axes; unknown words add nothing (a real model knows far more words) */
const LEX: Record<string, number[]> = {
  leave: L(0), vacation: L(0), holiday: L(0, 0.5, 7, 0.8), off: L(0, 0.6, 7, 0.3),
  request: L(1), requests: L(1), submit: L(1), portal: L(1, 0.8), apply: L(1),
  approve: L(2), approves: L(2), manager: L(2, 0.8), boss: L(2, 0.8), hr: L(2, 0.6, 1, 0.3), director: L(2, 0.7), 'sign-off': L(2), who: L(2, 0.4),
  within: L(3), soon: L(3), before: L(3, 0.8), monthly: L(6, 0.6, 3, 0.3), month: L(6, 0.6, 3, 0.3), year: L(6, 0.4, 3, 0.2), december: L(4, 0.5, 3, 0.4), march: L(4, 0.5, 3, 0.4), long: L(3, 0.6),
  unused: L(4), carryover: L(4), 'carried-over': L(4), keep: L(4, 0.8), expires: L(4, 0.7), next: L(4, 0.6, 3, 0.2), leftover: L(4),
  sick: L(5), doctor: L(5), ill: L(5), note: L(5, 0.5),
  paid: L(6, 0.7), earned: L(6), get: L(6, 0.5), many: L(6, 0.8),
  away: L(7), absent: L(7),
};
export function embed(text: string) {
  const v = Array(8).fill(0);
  tok(text).forEach((w) => LEX[w]?.forEach((x, i) => { v[i] += x; }));
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
}
export const cosine = (a: number[], b: number[]) => { const na = Math.hypot(...a), nb = Math.hypot(...b); return na && nb ? a.reduce((s, x, i) => s + x * b[i], 0) / (na * nb) : 0; };
export const rank = (scores: number[]) => [...scores.keys()].sort((a, b) => scores[b] - scores[a] || a - b);
const STOP = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'to', 'is', 'and', 'can', 'i', 'my', 'me', 'it', 'you', 'by', 'up', 'if', 'must', 'how', 'when', 'what', 'into', 'per', 'about', 'after', 'each', 'need', 'needs', 'be', 'are', 'do', 'may', 'for', 'go', 'used']);
/** Okapi BM25 (k1 = 1.2, b = 0.75) over any list of texts */
export function bm25(query: string, texts: string[]) {
  const dt = texts.map((t) => tok(t).filter((w) => !STOP.has(w)));
  const avg = dt.reduce((s, d) => s + d.length, 0) / dt.length;
  const qt = [...new Set(tok(query).filter((w) => !STOP.has(w)))];
  return dt.map((d) => qt.reduce((s, w) => {
    const df = dt.filter((x) => x.includes(w)).length;
    if (!df) return s;
    const tf = d.filter((x) => x === w).length;
    const idf = Math.log(1 + (dt.length - df + 0.5) / (df + 0.5));
    return s + idf * ((tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * d.length) / avg)));
  }, 0));
}
/** reciprocal rank fusion, k = 60: score(d) = sum over lists of 1/(60 + rank) */
export function rrf(n: number, ...lists: number[][]) {
  const s = Array(n).fill(0);
  lists.forEach((l) => l.forEach((d, r) => { s[d] += 1 / (60 + r + 1); }));
  return s;
}
export const f2 = (v: number) => v.toFixed(2);
export const f3 = (v: number) => v.toFixed(3);

/* ================= chunkers ================= */
export interface Chunk { text: string; from: number; to: number } // word range [from, to)
const mk = (a: number, b: number): Chunk => ({ text: WORDS.slice(a, b).map((x) => x.w).join(' '), from: a, to: b });
export function fixedChunks(size: number, overlap = 0): Chunk[] {
  const out: Chunk[] = [];
  for (let a = 0; a < WORDS.length; a += size - overlap) { out.push(mk(a, Math.min(WORDS.length, a + size))); if (a + size >= WORDS.length) break; }
  return out;
}
/** sentence-aware: pack whole sentences until the next one would pass maxWords, never crossing a section */
export function sentenceChunks(maxWords = 24): Chunk[] {
  const out: Chunk[] = [];
  let a = 0, b = 0, si = -1;
  SENTS.forEach((s) => {
    const n = s.t.split(/\s+/).length;
    if (b > a && (b - a + n > maxWords || s.si !== si)) { out.push(mk(a, b)); a = b; }
    b += n; si = s.si;
  });
  out.push(mk(a, b));
  return out;
}
export function sectionChunks(): Chunk[] {
  const out: Chunk[] = [];
  let a = 0;
  SECTIONS.forEach((s) => { const n = s.sents.join(' ').split(/\s+/).length; out.push(mk(a, a + n)); a += n; });
  return out;
}
export const STRATS = [
  { id: 'fixed', label: 'fixed 24', make: () => fixedChunks(24) },
  { id: 'overlap', label: 'fixed 24 + overlap 6', make: () => fixedChunks(24, 6) },
  { id: 'sentence', label: 'sentences (≤ 24)', make: () => sentenceChunks(24) },
  { id: 'section', label: 'sections', make: () => sectionChunks() },
];
/** word range of the answer sentence S5 "A manager approves the request within 2 days." */
export const ANSWER_RANGE = (() => { let a = 0; for (let i = 0; i < 4; i++) a += SENTS[i].t.split(/\s+/).length; return [a, a + SENTS[4].t.split(/\s+/).length] as const; })();
export const holdsAnswer = (c: Chunk) => c.from <= ANSWER_RANGE[0] && c.to >= ANSWER_RANGE[1];
export const touchesAnswer = (c: Chunk) => c.from < ANSWER_RANGE[1] && c.to > ANSWER_RANGE[0];
export function retrieveChunks(chunks: Chunk[], q = QUESTIONS[0].q) {
  const qe = embed(q);
  const s = chunks.map((c) => cosine(qe, embed(c.text)));
  const top = rank(s)[0];
  return { s, top, ok: holdsAnswer(chunks[top]) };
}
/** chunk-size sweep with no overlap: how many chunks, does the top-1 chunk hold the whole answer, how many words go to the model */
export const SIZES = [8, 16, 24, 32, 48, 92];
export const sweep = () => SIZES.map((size) => { const c = fixedChunks(size); const r = retrieveChunks(c); return { size, n: c.length, ok: r.ok, sim: r.s[r.top], words: c[r.top].to - c[r.top].from }; });

/* ================= drawing ================= */
const ROW_W = 8.4;
function ChunkRow({ c, y, i, score, top, show }: { c: Chunk; y: number; i: number; score?: number; top?: boolean; show: number }) {
  const full = holdsAnswer(c), part = !full && touchesAnswer(c);
  const n = c.to - c.from;
  // section strip: proportion of the chunk's words from each section
  const counts = SECTIONS.map((_, si) => WORDS.slice(c.from, c.to).filter((w) => w.si === si).length);
  let acc = 0;
  const edge = top ? '#7c3aed' : full ? '#15803d' : part ? '#dc2626' : '#cbd5e1';
  return (
    <group position={[0, y, 0]} scale={[1, show, 1]}>
      <RoundedBox args={[ROW_W, 0.62, 0.08]} radius={0.05}><meshStandardMaterial color={full ? '#f0fdf4' : part ? '#fef2f2' : '#ffffff'} /></RoundedBox>
      <Line points={[[-ROW_W / 2, -0.31, 0.05], [ROW_W / 2, -0.31, 0.05], [ROW_W / 2, 0.31, 0.05], [-ROW_W / 2, 0.31, 0.05], [-ROW_W / 2, -0.31, 0.05]]} color={edge} lineWidth={top ? 2.6 : 1.2} />
      {counts.map((k, si) => { const h = (k / n) * 0.56; const yy = 0.28 - acc - h / 2; acc += h; return k ? <mesh key={si} position={[-ROW_W / 2 + 0.1, yy, 0.06]}><boxGeometry args={[0.1, h, 0.02]} /><meshBasicMaterial color={SECTIONS[si].ink} /></mesh> : null; })}
      <Label position={[-ROW_W / 2 + 0.25, 0.14, 0.08]} size={0.12} color="#334155" anchorX="left">{`chunk ${i + 1} · ${n} words${full ? ' · whole answer ✓' : part ? ' · answer cut ✗' : ''}`}</Label>
      <Label position={[-ROW_W / 2 + 0.25, -0.1, 0.08]} size={0.11} color="#0f172a" anchorX="left" maxWidth={score === undefined ? 8 : 6.7}>{c.text.length > 118 ? `${c.text.slice(0, 115)}…` : c.text}</Label>
      {score !== undefined && <>
        <mesh position={[ROW_W / 2 - 1.15 + score * 0.45, 0.14, 0.06]}><boxGeometry args={[Math.max(0.01, score * 0.9), 0.1, 0.02]} /><meshBasicMaterial color="#a78bfa" /></mesh>
        <Label position={[ROW_W / 2 - 0.15, -0.1, 0.08]} size={0.13} color="#6d28d9" anchorX="right">{`cos ${f2(score)}`}</Label>
      </>}
    </group>
  );
}
function Rows({ chunks, t, scores, top }: { chunks: Chunk[]; t: number; scores?: number[]; top?: number }) {
  const gap = Math.min(0.72, 4.1 / chunks.length);
  const y0 = 1.65;
  return (
    <group>
      {chunks.map((c, i) => <ChunkRow key={`${c.from}-${c.to}`} c={c} i={i} y={y0 - i * gap} score={scores?.[i]} top={top === i} show={Math.max(0.001, seg(t, 0.2 + i * 0.3, 0.5 + i * 0.3))} />)}
    </group>
  );
}
function Legend() {
  return (
    <group position={[0, -2.45, 0]}>
      {SECTIONS.map((s, i) => (
        <group key={s.name} position={[-2.6 + i * 1.7, 0, 0]}>
          <mesh position={[-0.35, 0, 0]}><boxGeometry args={[0.18, 0.18, 0.02]} /><meshBasicMaterial color={s.ink} /></mesh>
          <Label position={[0.05, 0, 0]} size={0.12} color={s.ink}>{s.name}</Label>
        </group>
      ))}
      <Label position={[2.4, 0, 0]} size={0.12} color="#475569">strip = which section each chunk's words came from</Label>
    </group>
  );
}

/* ---------- 1. splitting ---------- */
function SplitScene({ k }: { k: number }) {
  const t = useSceneTime();
  const chunks = STRATS[k].make();
  const words = chunks.reduce((s, c) => s + c.to - c.from, 0);
  return (
    <group>
      <Label position={[0, 2.25, 0]} size={0.14} color="#334155">{`${STRATS[k].label}: ${chunks.length} chunks, ${words} words stored for a ${WORDS.length}-word policy`}</Label>
      <Rows chunks={chunks} t={t} />
      <Legend />
    </group>
  );
}
export function SplitMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => (k === 0 ? 'A ruler every 24 words: the answer sentence is cut after "the"' : k === 1 ? 'Overlap repeats 6 words so the cut sentence appears whole once' : k === 2 ? 'Cut only between sentences, never across a heading' : 'One chunk per section: every idea intact, chunks larger')}
      controls={<div className="lsn-pills" role="group" aria-label="Chunking strategy">{STRATS.map((s, i) => <button key={s.id} type="button" aria-pressed={k === i} onClick={() => setK(i)}>{s.label}</button>)}</div>}>
      <SplitScene k={k} />
    </Movie3D>
  );
}

/* ---------- 2. retrieval over each split ---------- */
function RetrieveScene({ k }: { k: number }) {
  const t = useSceneTime();
  const chunks = STRATS[k].make();
  const r = retrieveChunks(chunks);
  const sc = r.s.map((v) => v * seg(t, 0.8, 1.8));
  return (
    <group>
      <Label position={[0, 2.25, 0]} size={0.14} color="#b91c1c">{`question: "${QUESTIONS[0].q}"`}</Label>
      <Rows chunks={chunks} t={t} scores={sc} top={t > 1.9 ? r.top : undefined} />
      {t > 1.9 && <Label position={[0, -2.45, 0]} size={0.14} color={r.ok ? '#15803d' : '#b91c1c'}>{r.ok ? `top chunk ${r.top + 1} holds the whole answer sentence: the model can answer` : `top chunk ${r.top + 1} holds only half of the answer sentence`}</Label>}
    </group>
  );
}
export function RetrieveMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'The question is embedded and compared with every chunk (cosine, toy 8-concept embedding)'}
      controls={<div className="lsn-pills" role="group" aria-label="Chunking strategy">{STRATS.map((s, i) => <button key={s.id} type="button" aria-pressed={k === i} onClick={() => setK(i)}>{s.label}</button>)}</div>}>
      <RetrieveScene k={k} />
    </Movie3D>
  );
}

/* ---------- 3. chunk-size sweep ---------- */
function SizeScene() {
  const t = useSceneTime();
  const sw = sweep();
  return (
    <group>
      <Label position={[0, 2.2, 0]} size={0.14} color="#334155">fixed-size chunks, no overlap: same question, six chunk sizes</Label>
      {sw.map((r, i) => {
        const x = -3.75 + i * 1.5, g = seg(t, 0.2 + i * 0.25, 0.7 + i * 0.25);
        const h = (r.words / 92) * 2.6 * g;
        return (
          <group key={r.size} position={[x, -1.55, 0]}>
            <mesh position={[0, Math.max(0.005, h) / 2, 0]}><boxGeometry args={[0.7, Math.max(0.01, h), 0.2]} /><meshStandardMaterial color={r.ok ? '#bbf7d0' : '#fecaca'} /></mesh>
            <Label position={[0, h + 0.2, 0]} size={0.12} color="#334155">{`${r.words} words sent`}</Label>
            <Label position={[0, -0.25, 0]} size={0.13} color="#0f172a">{`size ${r.size}`}</Label>
            <Label position={[0, -0.5, 0]} size={0.12} color="#475569">{`${r.n} chunks`}</Label>
            <Label position={[0, -0.75, 0]} size={0.12} color={r.ok ? '#15803d' : '#b91c1c'}>{r.ok ? 'answer whole' : 'answer cut/missed'}</Label>
            <Label position={[0, -1.0, 0]} size={0.12} color="#6d28d9">{`cos ${f2(r.sim)}`}</Label>
          </group>
        );
      })}
    </group>
  );
}
export function SizeMovie() {
  return (
    <Movie3D duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'Small chunks cut ideas apart; big chunks bury them in unrelated words'}>
      <SizeScene />
    </Movie3D>
  );
}
