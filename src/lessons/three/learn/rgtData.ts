/**
 * Every number in the types-of-RAG lesson.
 * Typed in and labelled where shown (assumed): the five scores of the fusion example, the six report chunks and their one-line contexts, the three tiny documents and the
 * links a model reads from them, the ten-question ledger of the reflection example, and every large-scale size (chunks, tokens, calls, seconds, probabilities of missing a
 * link or of a wrong "enough").
 * Computed here: every normalisation, fused score, rank, reciprocal-rank sum, idf, word-overlap score, product, count, token total and latency; the trace of one world.
 * Baked by scripts/gen-rgt-runs.ts into rgtRuns.json: 10 seeded toy worlds (rgtSim.ts) answering 90 questions each with plain top-k, a 2- and 3-hop graph walk and a
 * re-query loop. The toy is a word-overlap world with one-sentence documents: it is not a measurement of any real system.
 */
import RUNS from './rgtRuns.json';
import { rng } from './bandSim.ts';
import { loop, makeIndex, makeWorld, plain, buildGraph, graphWalk, content, scores, top, words, type Doc, type Kind, type Q } from './rgtSim.ts';
import { sum } from './tembStoryData';

export { f2, f3, f4, nt, pc, ci, sum } from './tembStoryData';
export const d3 = (x: number) => x.toFixed(3).replace(/^0\./, '.');
export const d2 = (x: number) => x.toFixed(2).replace(/^0\./, '.');
export const d4 = (x: number) => x.toFixed(4).replace(/^0\./, '.');
const rank = (v: number[], desc = true) => v.map((x, i) => [x, i] as [number, number]).sort((a, b) => (desc ? b[0] - a[0] : a[0] - b[0]) || a[1] - b[1]).map((x) => x[1]);

/* ================= 1. hybrid: weighted fusion against rank fusion ================= */
export const HN = ['D1', 'D2', 'D3', 'D4', 'D5'];
export const KW = [12, 4.1, 3.9, 0.5, 0]; // keyword scores (assumed)
export const VEC = [0.52, 0.91, 0.88, 0.6, 0.87]; // cosines (assumed)
export const mm = (v: number[]) => { const lo = Math.min(...v), hi = Math.max(...v); return v.map((x) => (x - lo) / (hi - lo)); };
export const KWN = mm(KW), VECN = mm(VEC);
export const fuse = (w: number) => KWN.map((k, i) => w * k + (1 - w) * VECN[i]);
export const W_A = 0.5, W_B = 0.7;
export const FUSE_A = fuse(W_A), FUSE_B = fuse(W_B);
export const RK = 60;
export const KW_RANK = rank(KW).map((_, p, a) => a.indexOf(p) + 1), VEC_RANK = rank(VEC).map((_, p, a) => a.indexOf(p) + 1); // rank of doc i in each list (1 = best)
export const RRF = HN.map((_, i) => 1 / (RK + KW_RANK[i]) + 1 / (RK + VEC_RANK[i]));
export const ORD_A = rank(FUSE_A), ORD_B = rank(FUSE_B), ORD_R = rank(RRF);
export const SWEEP = Array.from({ length: 11 }, (_, j) => { const w = j / 10; return { w, win: rank(fuse(w))[0] }; });
export const OUT_KW = 40;
export const KWN_OUT = mm([OUT_KW, ...KW.slice(1)]);

/* ================= 2. contextual retrieval ================= */
export const CHUNKS = [
  { text: 'Revenue grew 5% over the previous quarter', ctx: 'Acme Q1 2024 report, revenue section' },
  { text: 'Revenue grew 9% over the previous quarter', ctx: 'Birch Q2 2024 report, revenue section' },
  { text: 'Revenue grew 3% over the previous quarter', ctx: 'Acme Q2 2024 report, revenue section' },
  { text: 'Headcount rose to 120 people', ctx: 'Acme Q2 2024 report, staff section' },
  { text: 'Headcount rose to 80 people', ctx: 'Birch Q2 2024 report, staff section' },
  { text: 'Costs fell 2% against the previous quarter', ctx: 'Acme Q1 2024 report, cost section' },
];
export const CQ = 'Acme revenue growth in Q2 2024', C_GOLD = 2;
const clean = (t: string) => words(t.replace(/[%,]/g, ' ')).filter((w) => !['in', 'to', 'the', 'a', 'over', 'against'].includes(w));
const cbag = (t: string) => [...new Set(clean(t))];
export const CQW = cbag(CQ);
export function cscore(withCtx: boolean) {
  const bags = CHUNKS.map((c) => cbag(withCtx ? `${c.ctx} ${c.text}` : c.text));
  const df = new Map<string, number>();
  bags.forEach((b) => b.forEach((w) => df.set(w, (df.get(w) ?? 0) + 1)));
  const n = bags.length, idf = (w: string) => Math.log((n + 1) / ((df.get(w) ?? 0) + 0.5));
  const per = bags.map((b) => CQW.filter((w) => b.includes(w)).map((w) => [w, idf(w)] as [string, number]));
  const sc = per.map((p) => sum(p.map((x) => x[1])));
  return { per, sc, order: rank(sc) };
}
export const C_PLAIN = cscore(false), C_CTX = cscore(true);
export const rankOf = (order: number[], i: number) => order.indexOf(i) + 1;
export const tiesAtTop = C_PLAIN.sc.filter((s) => Math.abs(s - C_PLAIN.sc[C_GOLD]) < 1e-9).length;
// at scale (all assumed)
export const NCH = 100_000, CH_TOK = 150, DOC_CTX_TOK = 800, CTX_OUT = 12;
export const CTX_CALLS = NCH, CTX_IN = NCH * (CH_TOK + DOC_CTX_TOK), CTX_OUT_TOK = NCH * CTX_OUT, CTX_STORE = (CH_TOK + CTX_OUT) / CH_TOK;

/* ================= 3 and 4. graph: build and walk ================= */
export const TINY_DOCS = ['Mira founded Lumo', 'Lumo is based in Quill', 'Quill is a city in Norland'];
export const TINY_EDGES: [string, string, string][] = [['Mira', 'founded', 'Lumo'], ['Lumo', 'based in', 'Quill'], ['Quill', 'in', 'Norland']]; // read by a model (assumed)
export const TINY_NODES = ['Mira', 'Lumo', 'Quill', 'Norland'];
export const TQ = 'which country is Lumo based in';
const tstop = ['is', 'in', 'a', 'which', 'the'];
const tbag = TINY_DOCS.map((d) => [...new Set(words(d).filter((w) => !tstop.includes(w)))]);
const tdf = (w: string) => tbag.filter((b) => b.includes(w)).length;
export const tidf = (w: string) => Math.log((TINY_DOCS.length + 1) / (tdf(w) + 0.5));
export const TQW = words(TQ).filter((w) => !tstop.includes(w));
export const TSC = tbag.map((b) => sum(TQW.filter((w) => b.includes(w)).map(tidf)));
export const TORD = rank(TSC);
export const TWORDS = TINY_DOCS.map((d) => words(d).length);
export const MISS = RUNS.miss as number, SURV = [1, 2, 3].map((h) => (1 - MISS) ** h);

/* ================= the baked world, and one traced question ================= */
type A = { acc: number; sd: number; docs: number; calls: number; tokens: number; latency: number };
export const RES = RUNS.res as unknown as Record<'plain' | 'graph2' | 'graph3' | 'loop', Record<Kind, A>>;
export const SEEDS = RUNS.seeds as number, QPC = RUNS.qpc as number, NCO = RUNS.nco as number, NCI = RUNS.nci as number, NCY = RUNS.ncy as number;
export const KPL = RUNS.kPlain as number, TOPN = RUNS.topn as number, LMAX = RUNS.lmax as number, CHK = RUNS.chkErr as number, PROMPT = RUNS.prompt as number;
export const RETR_S = RUNS.retrS as number, CALL_S = RUNS.callS as number;
export const ROUNDS = RUNS.rounds as number[], EDGES_MISSED = RUNS.edgesMissed as number;
export const SWEEP_L = RUNS.sweep as unknown as ({ L: number } & Record<Kind, { acc: number; tokens: number; latency: number }>)[];
export const NDOCS = NCO * 2 + NCI;

const W1 = makeWorld(1), IX1 = makeIndex(W1.docs);
export const W1_DOCS = W1.docs;
export const ctPerCity = Array.from({ length: NCI }, (_, j) => W1.ct.filter((c) => c === j).length);
export const cityName = (j: number) => `T${String(j).padStart(2, '0')}`;
export const BIGGEST = ctPerCity.indexOf(Math.max(...ctPerCity));
export const DOC_TOK_A = 5, DOC_TOK_B = 7, DOC_TOK_C = 6;
export const READ_ALL_B = NCO * DOC_TOK_B;
export const SUMMARY_TEXT = (j: number) => `${cityName(j)} hosts ${ctPerCity[j]} companies`;
export const SUMMARY_TOK = words(SUMMARY_TEXT(0)).length;
export const SUMMARIES_TOK = NCI * SUMMARY_TOK;
// scaled up (assumed)
export const BIG_CO = 100_000, BIG_CITIES = 5_000, WINDOW = 200_000;
export const BIG_READ_ALL = BIG_CO * DOC_TOK_B, BIG_SUMM = BIG_CITIES * SUMMARY_TOK;
export const EXTRACT_CALLS = NDOCS;

const firstOf = (k: Kind) => W1.qs.find((q) => q.kind === k) as Q;
export const hist = (docs: Doc[], ids: number[], sc: number[]) => ids.map((i) => ({ id: i, text: docs[i].text, sc: sc[i] }));
export function traceOf(q: Q, seedL = 5) {
  const edges = buildGraph(W1, rng(1 * 31 + 5));
  const pl = plain(W1, IX1, q), g2 = graphWalk(W1, edges, q, 2), g3 = graphWalk(W1, edges, q, 3), lp = loop(W1, IX1, q, rng(seedL));
  const sc = scores(IX1, content(q.text));
  return { q, plain: pl, g2, g3, loop: lp, sc, qw: content(q.text), qwords: words(q.text).length };
}
export const TR_M2 = traceOf(firstOf('M2'));
// the three-round illustration: the first M3 question in world 1 that the loop answers, found by trying the questions in order
export const TR_M3 = (() => {
  const qs = W1.qs.filter((q) => q.kind === 'M3');
  for (const q of qs) { const t = traceOf(q); if (t.loop.ok && t.loop.rounds === 3 && !t.loop.trace.some((r) => r.falseStop)) return t; }
  return traceOf(qs[0]);
})();
export const scoreFor = (ix: typeof IX1, q: string[]) => scores(ix, q);
export { IX1, W1, top, words };
void sum;
