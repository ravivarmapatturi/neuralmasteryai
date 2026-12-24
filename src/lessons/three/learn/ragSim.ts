/**
 * Pure simulator for the RAG lesson, shared by scripts/gen-rag-runs.ts (the baked runs). Seeded; imports only the rng.
 * The world: D documents of plain words. Each document holds F one-sentence facts of FACT_LEN words, hidden among filler sentences. A fact has two
 * rare key terms (drawn from a small shared pool, so other facts reuse them) and plain background words. A question about a fact repeats its two key terms
 * and one of its background words. Retrieval is real BM25 (k1 1.2, b 0.75) over fixed-size chunks of every document, with or without overlap.
 * A question counts as answered when one retrieved chunk holds the whole fact sentence. Only word matching is simulated: no embeddings, no reranker.
 */
import { rng } from './bandSim.ts';

export const D = 24, F = 6, FACT_LEN = 8, FILL_LEN = 12, N_FILL = 16, DOC_LEN = F * FACT_LEN + N_FILL * FILL_LEN, VB = 400, KT = 80, Q_PER_WORLD = 120;
export const K1 = 1.2, BB = 0.75;

/** Fisher-Yates shuffle of 0..n-1 */
export function shuffle(r: () => number, n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** background word with a Zipf-like weight 1 / (rank + 5) */
const CUM = (() => { let s = 0; const c = Array.from({ length: VB }, (_, i) => (s += 1 / (i + 5))); return c.map((x) => x / s); })();
const bg = (r: () => number) => { const u = r(); let lo = 0, hi = VB - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (CUM[m] < u) lo = m + 1; else hi = m; } return lo; };
/** background words are 0..VB-1, key terms are VB..VB+KT-1 */
export type Fact = { doc: number; at: number; terms: [number, number]; extra: number };
export type World = { docs: number[][]; facts: Fact[] };

export function makeWorld(seed: number): World {
  const r = rng(seed * 7919 + 17), docs: number[][] = [], facts: Fact[] = [];
  for (let d = 0; d < D; d++) {
    // slots: F fact sentences and N_FILL filler sentences in a shuffled order
    const order = shuffle(r, F + N_FILL), words: number[] = [];
    for (const o of order) {
      if (o < F) {
        const a = Math.floor(r() * KT); let b = Math.floor(r() * KT); while (b === a) b = Math.floor(r() * KT);
        const sent = Array.from({ length: FACT_LEN }, () => bg(r)), pa = Math.floor(r() * FACT_LEN); let pb = Math.floor(r() * FACT_LEN); while (pb === pa) pb = Math.floor(r() * FACT_LEN);
        const rest = Array.from({ length: FACT_LEN }, (_, i) => i).filter((i) => i !== pa && i !== pb), extra = sent[rest[Math.floor(r() * rest.length)]];
        sent[pa] = VB + a; sent[pb] = VB + b;
        facts.push({ doc: d, at: words.length, terms: [VB + a, VB + b], extra }); words.push(...sent);
      } else for (let i = 0; i < FILL_LEN; i++) words.push(bg(r));
    }
    docs.push(words);
  }
  return { docs, facts };
}

type Chunk = { doc: number; from: number; to: number };
export function chunkAll(size: number, overlap: number): Chunk[] {
  const out: Chunk[] = [], step = size - overlap;
  for (let d = 0; d < D; d++) for (let s = 0; s < DOC_LEN; s += step) { out.push({ doc: d, from: s, to: Math.min(s + size, DOC_LEN) }); if (s + size >= DOC_LEN) break; }
  return out;
}

/** BM25 index over chunks; query is a list of word ids */
export function index(w: World, chunks: Chunk[]) {
  const tf = chunks.map((c) => { const m = new Map<number, number>(); for (let i = c.from; i < c.to; i++) { const x = w.docs[c.doc][i]; m.set(x, (m.get(x) ?? 0) + 1); } return m; });
  const len = chunks.map((c) => c.to - c.from), avg = len.reduce((a, b) => a + b, 0) / len.length, df = new Map<number, number>();
  for (const m of tf) for (const k of m.keys()) df.set(k, (df.get(k) ?? 0) + 1);
  const N = chunks.length;
  return (q: number[]) => {
    const sc = new Float64Array(N);
    for (const t of q) {
      const n = df.get(t) ?? 0; if (!n) continue;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      for (let i = 0; i < N; i++) { const f = tf[i].get(t) ?? 0; if (f) sc[i] += (idf * f * (K1 + 1)) / (f + K1 * (1 - BB + (BB * len[i]) / avg)); }
    }
    return sc;
  };
}

/** share of questions answered at each k, for one chunk size and overlap */
export function recallAt(seed: number, size: number, overlap: number, ks: number[]) {
  const w = makeWorld(seed), chunks = chunkAll(size, overlap), score = index(w, chunks), r = rng(seed * 104729 + 5);
  const qs = shuffle(r, w.facts.length).slice(0, Q_PER_WORLD), hit = ks.map(() => 0);
  for (const qi of qs) {
    const f = w.facts[qi], sc = score([...f.terms, f.extra]);
    const top = Array.from(sc.keys()).sort((a, b) => sc[b] - sc[a] || a - b).slice(0, Math.max(...ks));
    ks.forEach((k, j) => { if (top.slice(0, k).some((c) => chunks[c].doc === f.doc && chunks[c].from <= f.at && chunks[c].to >= f.at + FACT_LEN)) hit[j]++; });
  }
  return { recall: hit.map((h) => h / qs.length), chunks: chunks.length };
}
