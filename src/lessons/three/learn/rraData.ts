/**
 * Every number in the retrieval-architectures lesson.
 * Typed in and labelled where shown (assumed): the twelve 2-D points and the query, the hand-drawn graph edges, the product-quantisation vector, codebooks and query,
 * the late-interaction token vectors, the term weights of the learned-sparse example, the id lists of the four query variants, the per-stage recalls of the cascade,
 * and every large-scale size (10 million chunks, 768 numbers, 4 bytes, one billion operations a second, 4,096 lists, 16 probes, 96 sub-vectors of 256 codes).
 * Computed here: every distance, centroid, rank, cluster scan, graph walk, quantisation code, lookup table, MaxSim, set union, byte count, product and quotient.
 * Baked by scripts/gen-rra-runs.ts into rraRuns.json: 10 seeded worlds of 2,000 points in 16 dimensions, a flat scan against an IVF index and a small HNSW graph (rraSim.ts).
 */
import RUNS from './rraRuns.json';
import { hnswSearch, type Hnsw } from './rraSim.ts';
import { sum } from './tembStoryData';

export { f2, f3, f4, nt, pc, ci, sum } from './tembStoryData';
export const d3 = (x: number) => x.toFixed(3).replace(/^0\./, '.');

/* ================= 1. flat scan ================= */
export const PTS: [number, number][] = [[1, 2], [2, 1], [3, 3], [2, 2], [8, 1], [9, 3], [7, 2], [8, 2], [4, 9], [6, 8], [5, 7], [5, 8]];
export const Q: [number, number] = [3, 5];
export const K = 3, NP = PTS.length;
export const sq = (a: number[], b: number[]) => sum(a.map((v, i) => (v - b[i]) ** 2));
export const DIST = PTS.map((p) => sq(p, Q));
export const rankIdx = (v: number[]) => v.map((x, i) => [x, i] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[1]);
export const FLAT_ORDER = rankIdx(DIST), TRUTH = FLAT_ORDER.slice(0, K);
export const FLAT_MULTS = NP * 2;
export const pn = (i: number) => `p${i + 1}`;
export const pl = (a: number[]) => a.map(pn).join(', ');
// the large index (all assumed)
export const NB = 10_000_000, DB = 768, FB = 4, OPS = 1e9;
export const FLAT_OPS = NB * DB, FLAT_BYTES = NB * DB * FB, FLAT_SEC = FLAT_OPS / OPS;
export const gb = (b: number) => b / 1e9;

/* ================= 2. IVF ================= */
export const GROUPS = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]];
export const CENT = GROUPS.map((g) => [sum(g.map((i) => PTS[i][0])) / g.length, sum(g.map((i) => PTS[i][1])) / g.length] as [number, number]);
export const GROUP_OK = PTS.every((p, i) => rankIdx(CENT.map((c) => sq(p, c)))[0] === GROUPS.findIndex((g) => g.includes(i)));
export const CDIST = CENT.map((c) => sq(c, Q)), CORDER = rankIdx(CDIST);
export const GNAME = ['A', 'B', 'C'];
export const ivfAt = (np: number) => {
  const lists = CORDER.slice(0, np), scanned = lists.flatMap((g) => GROUPS[g]);
  const top = rankIdx(scanned.map((i) => DIST[i])).slice(0, K).map((j) => scanned[j]);
  const hit = top.filter((i) => TRUTH.includes(i)).length;
  return { np, lists, scanned, top, hit, rec: hit / K, work: CENT.length + scanned.length };
};
export const IVF_TINY = [1, 2, 3].map(ivfAt);
// the large index
export const NLIST_B = 4096, NPROBE_B = 16;
export const LIST_B = NB / NLIST_B, IVF_VECS = NLIST_B + NPROBE_B * LIST_B, IVF_OPS = IVF_VECS * DB;

/* ================= 3. HNSW ================= */
export const TOP_NODES = [3, 6, 10];
export const EDGES0: [number, number][] = [[0, 1], [0, 3], [1, 3], [2, 3], [0, 2], [4, 7], [5, 7], [6, 7], [4, 6], [8, 10], [9, 11], [10, 11], [8, 11], [9, 10], [6, 3], [2, 10], [5, 9]];
const adj = (edges: [number, number][], n: number) => { const m = new Map<number, number[]>(); for (let i = 0; i < n; i++) m.set(i, []); for (const [a, b] of edges) { m.get(a)!.push(b); m.get(b)!.push(a); } return m; };
export const ADJ0 = adj(EDGES0, NP);
export const EDGES1: [number, number][] = [[3, 6], [6, 10], [3, 10]];
export const ADJ1 = new Map<number, number[]>(TOP_NODES.map((n) => [n, TOP_NODES.filter((m) => m !== n)]));
export const ENTRY = 6;
const better = (ids: number[], from: number) => ids.filter((e) => DIST[e] < DIST[from]);
export type Step = { at: number; seen: number[]; to: number | null };
export function greedy(adjm: Map<number, number[]>, start: number, known: Set<number>) {
  const steps: Step[] = [];
  let cur = start;
  for (;;) {
    const nb = adjm.get(cur) ?? [], fresh = nb.filter((e) => !known.has(e));
    fresh.forEach((e) => known.add(e));
    const b = better(nb, cur).sort((a, c) => DIST[a] - DIST[c])[0];
    steps.push({ at: cur, seen: nb, to: b ?? null });
    if (b === undefined) break;
    cur = b;
  }
  return { steps, end: cur };
}
const knownSet = new Set<number>([ENTRY]);
export const WALK1 = greedy(ADJ1, ENTRY, knownSet);
export const AFTER_L1 = knownSet.size;
export const WALK0 = greedy(ADJ0, WALK1.end, knownSet);
export const GREEDY_WORK = knownSet.size;
export const TINY_HNSW: Hnsw = { layers: [ADJ0, ADJ1], entry: ENTRY, top: 1 };
export const hnTiny = (ef: number) => { const r = hnswSearch(TINY_HNSW, PTS as number[][], Q, ef, K); return { ef, ...r, hit: r.top.filter((i) => TRUTH.includes(i)).length }; };
export const HN_TINY = [1, 3, 5].map(hnTiny);

/* ================= 4. product quantisation ================= */
export const XV = [1, 2, 6, 1, 3, 7, 8, 9], YV = [2, 3, 5, 1, 4, 6, 7, 8];
export const CB: number[][][] = [
  [[6, 0], [4, 4], [0, 0], [1, 2]],
  [[2, 2], [6, 0], [7, 3], [0, 6]],
  [[0, 8], [5, 5], [8, 2], [3, 6]],
  [[8, 8], [4, 4], [10, 10], [0, 0]],
];
export const PM = CB.length, PK = CB[0].length;
export const sub = (v: number[], m: number) => v.slice(2 * m, 2 * m + 2);
export const CODE = CB.map((cb, m) => rankIdx(cb.map((c) => sq(sub(XV, m), c)))[0]);
export const XHAT = CODE.flatMap((j, m) => CB[m][j]);
export const QERR = sq(XV, XHAT);
export const TABLE = CB.map((cb, m) => cb.map((c) => sq(sub(YV, m), c)));
export const PQ_D = sum(CODE.map((j, m) => TABLE[m][j])), EXACT_D = sq(XV, YV), XHAT_D = sq(XHAT, YV);
export const PQ_BYTES_RAW = XV.length * FB, PQ_BITS = PM * Math.log2(PK), PQ_BYTES = PQ_BITS / 8;
export const PQ_TABLE_MULTS = PM * PK * 2;
// the large index (assumed): 96 sub-vectors of 8 numbers, 256 codes each
export const PM_B = 96, PK_B = 256, SUBD_B = DB / PM_B, PQ_BYTES_B = PM_B * Math.log2(PK_B) / 8, PQ_RAW_B = DB * FB, PQ_RATIO_B = PQ_RAW_B / PQ_BYTES_B;
export const PQ_TABLE_B = PM_B * PK_B * SUBD_B, PQ_SCAN_B = NB * PM_B;

/* ================= 5. memory and time at scale (all assumed sizes) ================= */
export const M_B = 16, ID_B = 4;
export const HNSW_LINKS = 2 * M_B * ID_B, HNSW_EXTRA = NB * HNSW_LINKS, UPPER = (NB / (M_B - 1)) * M_B * ID_B;
export const CENT_BYTES = NLIST_B * DB * FB, IDS_BYTES = NB * ID_B, CODEBOOK_BYTES = PM_B * PK_B * SUBD_B * FB;
export const EF_B = 1600; // assumed: about ef x M distances
export const IDX = [
  { name: 'flat', bytes: FLAT_BYTES, ops: FLAT_OPS },
  { name: 'IVF flat', bytes: FLAT_BYTES + CENT_BYTES + IDS_BYTES, ops: IVF_OPS },
  { name: 'HNSW', bytes: FLAT_BYTES + HNSW_EXTRA + UPPER, ops: EF_B * DB },
  { name: 'flat PQ', bytes: NB * PQ_BYTES_B + CODEBOOK_BYTES, ops: PQ_TABLE_B + PQ_SCAN_B },
  { name: 'IVF PQ', bytes: NB * PQ_BYTES_B + CODEBOOK_BYTES + CENT_BYTES + IDS_BYTES, ops: NLIST_B * DB + PQ_TABLE_B + NPROBE_B * LIST_B * PM_B },
].map((x) => ({ ...x, sec: x.ops / OPS }));
export const ms = (s: number) => (s >= 1 ? `${s.toFixed(2)} s` : `${(s * 1000).toFixed(s * 1000 < 10 ? 2 : 1)} ms`);

/* ================= 6. late interaction ================= */
export const QTOK: [number, number][] = [[1, 0], [0, 1], [0.6, 0.8]];
export const D1: [number, number][] = [[1, 0], [0, 1], [0.6, 0.8], [0.1, 0.1]];
export const D2: [number, number][] = [[0.6, 0.6], [0.7, 0.5], [0.5, 0.7], [0.6, 0.6]];
export const dot = (a: number[], b: number[]) => sum(a.map((v, i) => v * b[i]));
export const simM = (d: [number, number][]) => QTOK.map((q) => d.map((t) => dot(q, t)));
export const maxs = (d: [number, number][]) => simM(d).map((r) => Math.max(...r));
export const MAXSIM = [D1, D2].map((d) => sum(maxs(d)));
export const mean2 = (v: [number, number][]) => [sum(v.map((t) => t[0])) / v.length, sum(v.map((t) => t[1])) / v.length];
export const QMEAN = mean2(QTOK), POOL = [D1, D2].map((d) => dot(QMEAN, mean2(d)));
// storage at scale (assumed)
export const TOK_B = 100, TD_B = 128, TB_B = 2;
export const LATE_DOC = TOK_B * TD_B * TB_B, SINGLE_DOC = DB * FB, LATE_TOTAL = NB * LATE_DOC, LATE_RATIO = LATE_DOC / SINGLE_DOC;

/* ================= 7. learned sparse ================= */
export const VOCAB = 30000, NNZ = 120;
export const QW: Record<string, number> = { cash: 1.0, back: 0.8 };
export const PLAIN = { refund: 1.4, hours: 0.9, ride: 0.6, ask: 0.3 };
export const EXPANDED = { cash: 0.5, money: 0.7, back: 0.6, return: 0.4 };
export const DOCW: Record<string, number> = { ...PLAIN, ...EXPANDED };
export const OTHER: Record<string, number> = { bike: 1.1, locked: 0.9, station: 0.8, back: 0.5 };
const sd = (d: Record<string, number>) => sum(Object.keys(QW).map((t) => (QW[t] ?? 0) * (d[t] ?? 0)));
export const SC_PLAIN = sd(PLAIN), SC_EXP = sd(DOCW), SC_OTHER = sd(OTHER);
export const SPARSE_SHARE = NNZ / VOCAB, POSTING = (NB * NNZ) / VOCAB, QUERY_ADDS = POSTING * Object.keys(QW).length;

/* ================= 8. query variants ================= */
export const NREL = 5;
export const VARIANTS = [
  { name: 'original', ids: [1, 2, 6] }, { name: 'rewrite A', ids: [2, 3, 7] }, { name: 'rewrite B', ids: [1, 4, 6] }, { name: 'drafted answer', ids: [3, 5, 8] },
];
export const relOf = (ids: number[]) => ids.filter((i) => i <= NREL);
export const UNION = [...new Set(VARIANTS.flatMap((v) => v.ids))].sort((a, b) => a - b);
export const UNION_REL = relOf(UNION), SLOTS = sum(VARIANTS.map((v) => v.ids.length));
export const RUN_REL = VARIANTS.map((_, n) => relOf([...new Set(VARIANTS.slice(0, n + 1).flatMap((v) => v.ids))]).length);

/* ================= 9. cascade (all assumed) ================= */
export const R2 = 0.9, R3 = 0.85, MS_PAIR = 0.5, KEEP2 = 20, KEEP3 = 5;
export const CAND = [{ n: 200, r1: 0.82 }, { n: 1000, r1: 0.9 }, { n: 2000, r1: 0.93 }].map((c) => ({ ...c, all: c.r1 * R2 * R3, ms: c.n * MS_PAIR }));
export const NEED_TARGET = 0.75, NEED_R1 = NEED_TARGET / (R2 * R3);

/* ================= 10. the baked experiment ================= */
type P = { rec: number; sd: number; work: number };
export const SEEDS = RUNS.seeds as number, N_W = RUNS.N as number, DIM_W = RUNS.dim as number, CL_W = RUNS.clusters as number, NQ_W = RUNS.q as number, TOPK_W = RUNS.topk as number;
export const NLIST_W = RUNS.nlist as number, M_W = RUNS.m as number, M0_W = RUNS.m0 as number, EFC_W = RUNS.efc as number;
export const NPROBES = RUNS.nprobes as number[], EFS = RUNS.efs as number[];
export const IVF_W = RUNS.ivf as P[], HNSW_W = RUNS.hnsw as P[];
export const LIST_MIN = RUNS.listMin as number, LIST_MAX = RUNS.listMax as number;
export const reach = (a: P[], thr: number) => a.findIndex((x) => x.rec >= thr);
