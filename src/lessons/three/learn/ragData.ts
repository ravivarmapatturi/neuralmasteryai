/**
 * Every number in the RAG lesson.
 * Typed in and labelled where shown (assumed): the three short documents and the question (made up); one word counted as one token; the stop-word list;
 * the three-number meaning vectors of the chunks and of the question; the reranker scores; the instruction text, the window of 150 tokens and the 40-token answer reserve;
 * the sentences of the two draft answers and which source phrase each claim leans on; the five eval questions with their relevant chunks and a reader's verdict on each answer.
 * Computed here: every word and token count, every chunk and boundary, each cosine, each BM25 score and rank, each fusion score, the packing of the budget, each phrase check,
 * every precision, recall and faithfulness. Baked by scripts/gen-rag-runs.ts into ragRuns.json: 10 seeded word worlds searched with BM25 at every chunk size, overlap and k (ragSim.ts).
 */
import RUNS from './ragRuns.json';
import { FACT_LEN } from './ragSim.ts';
import { cosv, f3, sum } from './tembStoryData';

export { f2, f3, f4, nt, pc, ci, sum } from './tembStoryData';
export const d3 = (x: number) => f3(x).replace(/^0\./, '.');
export const wc = (s: string) => s.split(' ').filter(Boolean).length;
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean);

/* ================= 1. the corpus and the question ================= */
export type Chunk = { id: string; doc: string; year: number; head: string; text: string; vec: number[] };
export const CH: Chunk[] = [
  { id: 'c1', doc: 'Rental terms', year: 2025, head: 'Rentals', vec: [0.3, 0.9, 0.2], text: 'A rental starts when the bike is unlocked and ends when it is locked at a station. A rental can last at most 24 hours. Each extra hour costs 5 dollars.' },
  { id: 'c2', doc: 'Rental terms', year: 2025, head: 'Refunds', vec: [0.95, 0.2, 0.1], text: 'Ask for a refund within 48 hours of the end of the ride. After 48 hours no refund is given. A refund goes back to the card used to pay.' },
  { id: 'c3', doc: 'Rental terms', year: 2025, head: 'Damage', vec: [0.3, 0.1, 0.9], text: 'Report damage in the app before the ride starts. A damaged bike will be replaced at no cost.' },
  { id: 'c4', doc: 'Battery guide', year: 2025, head: 'Range', vec: [0.0, 0.3, 0.9], text: 'A full battery gives about 60 km. Cold weather can cut that by a third.' },
  { id: 'c5', doc: 'Battery guide', year: 2025, head: 'Charging', vec: [0.0, 0.2, 0.95], text: 'Charge the battery fully before a long ride. A battery that is wet should not be charged.' },
  { id: 'c6', doc: 'Old rental terms (replaced)', year: 2023, head: 'Refunds', vec: [0.9, 0.6, 0.0], text: 'Ask for a refund within 7 days of the end of the ride. After 7 days no refund is given.' },
];
export const QUESTION = 'How many hours do I have to ask for a refund after a ride?';
export const Q_VEC = [0.7, 0.7, 0.1];
export const ANSWER_SPAN = 'Ask for a refund within 48 hours of the end of the ride.';
export const D1 = CH.slice(0, 3), D1_WORDS = D1.map((c) => wc(c.text)), D1_N = sum(D1_WORDS), D1_TEXT = D1.map((c) => c.text).join(' ');
export const DOC_WORDS = [D1_N, wc(CH[3].text) + wc(CH[4].text), wc(CH[5].text)], CORPUS_N = sum(DOC_WORDS), SPAN_N = wc(ANSWER_SPAN), SPAN_SHARE = SPAN_N / CORPUS_N, Q_N = wc(QUESTION);

/* ================= 2. chunking ================= */
const w1 = D1_TEXT.split(' ');
export function fixedChunks(size: number, overlap: number) {
  const out: { from: number; to: number; text: string }[] = [], step = size - overlap;
  for (let s = 0; s < w1.length; s += step) { out.push({ from: s, to: Math.min(s + size, w1.length), text: w1.slice(s, s + size).join(' ') }); if (s + size >= w1.length) break; }
  return out;
}
export const FIX = 36, OVL = 8;
export const SPAN_AT = D1_TEXT.split(ANSWER_SPAN)[0].split(' ').filter(Boolean).length;
export const STRATS = [
  { name: 'fixed 36', chunks: fixedChunks(FIX, 0) },
  { name: 'fixed 36, overlap 8', chunks: fixedChunks(FIX, OVL) },
  { name: 'by heading', chunks: D1.map((c, i) => ({ from: 0, to: D1_WORDS[i], text: c.text })) },
].map((s) => ({ ...s, n: s.chunks.length, stored: sum(s.chunks.map((c) => wc(c.text))), intact: s.chunks.some((c) => c.text.includes(ANSWER_SPAN)), sizes: s.chunks.map((c) => wc(c.text)) }));
export const SPLIT = fixedChunks(FIX, 0);
export const CUT_LEFT = SPLIT[0].text.split(' ').slice(-2).join(' '), CUT_RIGHT = SPLIT[1].text.split(' ').slice(0, 3).join(' ');
export const HEAD = (c: Chunk, i: number) => `[${i + 1}] ${c.doc}, ${c.head}:`;

/* ================= 3. vector search ================= */
export const DOT = (a: number[], b: number[]) => sum(a.map((x, i) => x * b[i]));
export const COS = CH.map((c) => cosv(Q_VEC, c.vec));
export const rankOf = (sc: number[]) => sc.map((s, i) => 1 + sc.filter((t, j) => t > s || (t === s && j < i)).length);
export const DENSE_RANK = rankOf(COS), DENSE_ORDER = DENSE_RANK.map((r, i) => [r, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export const TOPK = 2, DENSE_TOP = DENSE_ORDER.slice(0, TOPK);
export const QN = Math.sqrt(DOT(Q_VEC, Q_VEC)), C2N = Math.sqrt(DOT(CH[1].vec, CH[1].vec));

/* ================= 4. keyword search ================= */
export const STOP = ['how', 'many', 'do', 'i', 'have', 'to', 'for', 'a', 'after'];
export const QT = norm(QUESTION).filter((t) => !STOP.includes(t)).filter((t, i, a) => a.indexOf(t) === i);
export const K1 = 1.2, B = 0.75;
const TOK = CH.map((c) => norm(c.text)), LEN = TOK.map((t) => t.length), AVG = sum(LEN) / CH.length, NCH = CH.length;
export const DF = QT.map((t) => TOK.filter((x) => x.includes(t)).length);
export const IDF = DF.map((n) => Math.log(1 + (NCH - n + 0.5) / (n + 0.5)));
export const TF = QT.map((t) => TOK.map((x) => x.filter((w) => w === t).length));
export const part = (f: number, len: number) => (f * (K1 + 1)) / (f + K1 * (1 - B + (B * len) / AVG));
export const TERM = QT.map((_, t) => CH.map((_c, i) => (TF[t][i] ? IDF[t] * part(TF[t][i], LEN[i]) : 0)));
export const BM = CH.map((_, i) => sum(QT.map((_t, t) => TERM[t][i])));
export const BM_RANK = rankOf(BM), BM_ORDER = BM_RANK.map((r, i) => [r, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export const AVGLEN = AVG, LENS = LEN;

/* ================= 5. fusion ================= */
export const RK = 60;
export const RRF = CH.map((_, i) => 1 / (RK + DENSE_RANK[i]) + 1 / (RK + BM_RANK[i]));
export const RRF_RANK = rankOf(RRF), RRF_ORDER = RRF_RANK.map((r, i) => [r, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

/* ================= 6. reranking ================= */
export const OVER = 4, KEEP = 3;
export const CAND = RRF_ORDER.slice(0, OVER);
export const RERANK: Record<string, number> = { c2: 0.93, c6: 0.62, c1: 0.28, c3: 0.04, c4: 0.03, c5: 0.05 };
export const AFTER = [...CAND].sort((a, b) => RERANK[CH[b].id] - RERANK[CH[a].id]), KEPT = AFTER.slice(0, KEEP);

/* ================= 7. the token budget ================= */
export const WINDOW = 150, RESERVE = 40, INSTR = 'Answer using only the sources below. Cite each claim like [1]. If the sources do not say, say so.';
export const INSTR_N = wc(INSTR), BUDGET = WINDOW - INSTR_N - Q_N - RESERVE;
export const COST = KEPT.map((c, i) => wc(HEAD(CH[c], i)) + wc(CH[c].text));
export const PACK = (() => { let used = 0; return KEPT.map((c, i) => { const fit = used + COST[i] <= BUDGET; if (fit) used += COST[i]; return { c, cost: COST[i], fit, used }; }); })();
export const USED = PACK.filter((p) => p.fit).reduce((s, p) => s + p.cost, 0), IN_CTX = PACK.filter((p) => p.fit).map((p) => p.c);
export const PROMPT_N = INSTR_N + USED + Q_N;

/* ================= 8 and 9. the answer and the grounding check ================= */
export const CTX = IN_CTX.map((c, i) => `${HEAD(CH[c], i)} ${CH[c].text}`).join(' ');
export type Claim = { text: string; phrase: string };
export const ANS_GOOD: Claim[] = [
  { text: 'Ask for a refund within 48 hours of the end of the ride [1].', phrase: 'within 48 hours of the end of the ride' },
  { text: 'After 48 hours no refund is given [1].', phrase: 'After 48 hours no refund is given' },
  { text: 'An older page said 7 days [2] but it is replaced.', phrase: 'within 7 days' },
];
export const ANS_BAD: Claim[] = [
  { text: 'Ask for a refund within 48 hours of the end of the ride [1].', phrase: 'within 48 hours of the end of the ride' },
  { text: 'After 48 hours no refund is given [1].', phrase: 'After 48 hours no refund is given' },
  { text: 'A refund goes back to the card used to pay [1].', phrase: 'goes back to the card used to pay' },
  { text: 'Refunds reach the card within 3 days [1].', phrase: 'within 3 days' },
];
export const supported = (c: Claim) => CTX.toLowerCase().includes(c.phrase.toLowerCase());
export const FAITH_BAD = ANS_BAD.filter(supported).length / ANS_BAD.length, FAITH_GOOD = ANS_GOOD.filter(supported).length / ANS_GOOD.length;
export const OLD_ONLY = 'Ask for a refund within 7 days [1].';

/* ================= 10. failure modes ================= */
export const MISS_Q = 'Can I get my cash returned for a bike trip?', MISS_VEC = [0.9, 0.2, 0.3];
export const MISS_COS = CH.map((c) => cosv(MISS_VEC, c.vec));
export const ARRIVE = ['c3', 'c1', 'c2', 'c5', 'c6'];
export const EDGE = (n: number) => { const o: number[] = new Array(n).fill(-1); let l = 0, r = n - 1; for (let i = 0; i < n; i++) { if (i % 2 === 0) o[l++] = i; else o[r--] = i; } return o; };
export const BY_SCORE = [...ARRIVE].sort((a, b) => RERANK[b] - RERANK[a]);
export const EDGE_POS = EDGE(ARRIVE.length), EDGE_ORDER = EDGE_POS.map((rank) => BY_SCORE[rank]);
export const DAYS = 7, HOURS_OLD = DAYS * 24, HOURS_NEW = 48, HOURS_GAP = HOURS_OLD - HOURS_NEW;

/* ================= 11. evaluation ================= */
export type EQ = { q: string; gold: string[]; correct: boolean; claims: number; ok: number };
export const EVAL: EQ[] = [
  { q: 'How many hours do I have to ask for a refund after a ride?', gold: ['c2'], correct: true, claims: 3, ok: 3 },
  { q: 'How many hours can one rental last?', gold: ['c1'], correct: false, claims: 2, ok: 2 },
  { q: 'How far does a full battery go?', gold: ['c4'], correct: true, claims: 2, ok: 2 },
  { q: 'Is it safe to charge a wet battery?', gold: ['c5'], correct: true, claims: 1, ok: 1 },
  { q: 'Can I get my cash returned for a bike trip?', gold: ['c2'], correct: false, claims: 2, ok: 1 },
  { q: 'How far does the battery go and can I charge it wet?', gold: ['c4', 'c5'], correct: true, claims: 3, ok: 3 },
];
export const bmScores = (q: string) => {
  const qt = norm(q).filter((t) => !STOP.includes(t)).filter((t, i, a) => a.indexOf(t) === i);
  return CH.map((_, i) => sum(qt.map((t) => { const n = TOK.filter((x) => x.includes(t)).length, f = TOK[i].filter((w) => w === t).length; return n && f ? Math.log(1 + (NCH - n + 0.5) / (n + 0.5)) * part(f, LEN[i]) : 0; })));
};
const bmTop = (q: string, k: number) => {
  const r = rankOf(bmScores(q)); return CH.map((c, i) => [r[i], c.id] as [number, string]).sort((a, b) => a[0] - b[0]).slice(0, k).map((x) => x[1]);
};
export const EK = 3;
export const EV = EVAL.map((e) => { const top = bmTop(e.q, EK), rel = top.filter((c) => e.gold.includes(c)).length; return { ...e, top, rel, prec: rel / EK, rec: rel / e.gold.length, faith: e.ok / e.claims }; });
export const EV_MEAN = { prec: sum(EV.map((e) => e.prec)) / EV.length, rec: sum(EV.map((e) => e.rec)) / EV.length, faith: sum(EV.map((e) => e.faith)) / EV.length, cor: EV.filter((e) => e.correct).length / EV.length };

/* ================= 12. the baked sweep ================= */
type MS = { m: number; sd: number };
export const SEEDS = RUNS.seeds as number, KS = RUNS.ks as number[], NDOC = RUNS.D as number, NFACT = RUNS.F as number, DOCLEN = RUNS.docLen as number, NQ = RUNS.q as number;
export const GRID = RUNS.grid as unknown as { size: number; overlap: number; chunks: number; recall: MS[] }[];
export const FACT_N = FACT_LEN;
/** share of facts that sit whole inside a chunk when the chunk starts and the sentence starts are multiples of 4 (the world's sentences are 8 and 12 words) */
export const intactShare = (size: number) => Array.from({ length: size / 4 }, (_, i) => i * 4).filter((s) => s + FACT_LEN <= size).length / (size / 4);
export const cfg = (size: number, overlap: number) => GRID.find((g) => g.size === size && g.overlap === overlap)!;
