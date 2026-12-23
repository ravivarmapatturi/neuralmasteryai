/**
 * Search learning-to-rank story data: one query, eight made-up product pages, then a seeded synthetic training run.
 * Everything is computed here (exact, or a seeded run labelled as such). No browser imports, so a script can run it.
 * Made-up inputs (labelled in the lesson): raw BM25 scores, title hits, page ages, quality scores, rater grades,
 * click-if-seen probabilities, per-item costs of each cascade stage, embeddings.
 */
export const QUERY = 'waterproof hiking boots';
export const rd = (v: number, d = 3) => Number(v.toFixed(d));
export const nz = (v: number, d = 4) => { const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d); return (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t).replace('-', '−'); };
export const f3 = (v: number) => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3).replace('-', '−');
export const sg3 = (v: number) => (v >= 0 ? '+' : '') + f3(v).replace('+', '');
export const sig = (x: number) => 1 / (1 + Math.exp(-x));
export function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

import BAKED from './sltrBaked.json';

/* ---------- 1. eight pages, four features ---------- */
export const FEAT = ['bm25', 'title', 'fresh', 'quality'] as const;
export const FEAT_LONG = ['BM25 score / best BM25', 'share of query words in the title', 'freshness e^(−age/60)', 'quality score'];
export type Doc = { id: string; bm25: number; title: number; age: number; qual: number; rates: [number, number, number]; label: number };
const RAW: Omit<Doc, 'label'>[] = [
  { id: 'd1', bm25: 11.2, title: 3, age: 20, qual: 0.9, rates: [3, 3, 3] },
  { id: 'd2', bm25: 12.4, title: 2, age: 400, qual: 0.4, rates: [1, 1, 2] },
  { id: 'd3', bm25: 9.8, title: 3, age: 45, qual: 0.8, rates: [3, 3, 2] },
  { id: 'd4', bm25: 8.1, title: 1, age: 10, qual: 0.7, rates: [2, 2, 2] },
  { id: 'd5', bm25: 10.5, title: 2, age: 150, qual: 0.6, rates: [2, 3, 1] },
  { id: 'd6', bm25: 7.2, title: 1, age: 300, qual: 0.3, rates: [0, 0, 1] },
  { id: 'd7', bm25: 6.0, title: 0, age: 30, qual: 0.5, rates: [1, 0, 2] },
  { id: 'd8', bm25: 5.1, title: 0, age: 700, qual: 0.2, rates: [0, 0, 0] },
];
export const mean3 = (r: number[]) => r.reduce((a, b) => a + b, 0) / r.length;
export const DOCS: Doc[] = RAW.map((d) => ({ ...d, label: Math.floor(mean3(d.rates) + 0.5) }));
export const N = DOCS.length;
export const BM_MAX = Math.max(...DOCS.map((d) => d.bm25));
export const TAU = 60;
export const feat = (d: Doc): number[] => [rd(d.bm25 / BM_MAX), rd(d.title / 3), rd(Math.exp(-d.age / TAU)), d.qual];
export const X = DOCS.map(feat);
export const LAB = DOCS.map((d) => d.label);
export const dot = (w: number[], x: number[]) => w.reduce((a, v, i) => a + v * x[i], 0);
export const order = (s: number[]) => s.map((_, i) => i).sort((a, b) => s[b] - s[a] || a - b);
export const gain = (l: number) => 2 ** l - 1;
export const disc = (pos: number) => Math.log2(pos + 1);
export const dcgOf = (labs: number[], k = labs.length) => labs.slice(0, k).reduce((a, l, i) => a + gain(l) / disc(i + 1), 0);
export const ndcgOf = (labs: number[], k = labs.length) => { const id = dcgOf([...labs].sort((a, b) => b - a), k); return id === 0 ? 0 : dcgOf(labs, k) / id; };
/** NDCG of a score vector against the labels */
export const ndcgScores = (s: number[], labs: number[] = LAB, k = labs.length) => ndcgOf(order(s).map((i) => labs[i]), k);
export const IDCG = dcgOf([...LAB].sort((a, b) => b - a));
export const FEAT_D3 = { bm25: DOCS[2].bm25, ratio: DOCS[2].bm25 / BM_MAX, age: DOCS[2].age, fr: Math.exp(-DOCS[2].age / TAU) };

/* ---------- 2. first rankers ---------- */
export const W0 = [1, 0, 0, 0];
export const W_HAND = [0.6, 0.1, 0.1, 0.2];
export const S0 = X.map((x) => dot(W0, x));
export const S_HAND = X.map((x) => dot(W_HAND, x));
export const ORD0 = order(S0), ORD_HAND = order(S_HAND);
export const NDCG0 = ndcgScores(S0), NDCG_HAND = ndcgScores(S_HAND);
export const DCG0 = dcgOf(ORD0.map((i) => LAB[i]));

/* ---------- 3. judgments and clicks ---------- */
export const AGREE_ALL = DOCS.filter((d) => d.rates[0] === d.rates[1] && d.rates[1] === d.rates[2]).length;
export const AGREE_PAIR = DOCS.reduce((a, d) => a + (d.rates[0] === d.rates[1] ? 1 : 0) + (d.rates[0] === d.rates[2] ? 1 : 0) + (d.rates[1] === d.rates[2] ? 1 : 0), 0);
export const P_CLICK = [0.05, 0.23, 0.41, 0.59];
export const CLICK_N = 4000;
export const CK = (() => {
  const pos = ORD0, rand = rng(11);
  const clicks = pos.map(() => 0);
  for (let n = 0; n < CLICK_N; n++) for (let k = 0; k < pos.length; k++) {
    if (rand() < 1 / (k + 1) && rand() < P_CLICK[LAB[pos[k]]]) clicks[k]++;
  }
  const raw = clicks.map((c) => c / CLICK_N);
  const ips = raw.map((r, k) => r * (k + 1));
  const exp = pos.map((di, k) => P_CLICK[LAB[di]] / (k + 1));
  return { pos, clicks, raw, ips, exp, rawOrder: order(raw).map((k) => pos[k]), ipsOrder: order(ips).map((k) => pos[k]) };
})();

/* ---------- 4. RankNet, one pair ---------- */
export const RN = (() => {
  const i = 0, j = 1, eta = 0.5;
  const diff = S0[i] - S0[j], P = sig(diff), loss = -Math.log(P), lam = 1 - P;
  const dx = X[i].map((v, k) => v - X[j][k]);
  const dw = dx.map((v) => eta * lam * v);
  const W1 = W0.map((w, k) => w + dw[k]);
  const s1i = dot(W1, X[i]), s1j = dot(W1, X[j]);
  const diff1 = s1i - s1j, P1 = sig(diff1), loss1 = -Math.log(P1);
  const S1 = X.map((x) => dot(W1, x));
  return { i, j, eta, diff, P, loss, lam, dx, dw, W1, s1i, s1j, diff1, P1, loss1, S1, ndcg1: ndcgScores(S1) };
})();
export const PAIRS = (() => {
  const out: { i: number; j: number }[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (LAB[i] > LAB[j]) out.push({ i, j });
  return out;
})();
export const PAIRS_TIES = N * (N - 1) / 2 - PAIRS.length;
export const PAIRS_WRONG = PAIRS.filter((p) => S0[p.i] < S0[p.j]).length;

/* ---------- 5. LambdaRank on one swap ---------- */
export const POS0 = (() => { const p = new Array(N).fill(0); ORD0.forEach((d, k) => { p[d] = k + 1; }); return p as number[]; })();
export const dNdcg = (i: number, j: number, pos: number[], labs: number[], idcg: number) => Math.abs((gain(labs[i]) - gain(labs[j])) * (1 / disc(pos[i]) - 1 / disc(pos[j]))) / idcg;
export const LAMBDAS = PAIRS.map(({ i, j }) => {
  const d = dNdcg(i, j, POS0, LAB, IDCG), rho = sig(S0[j] - S0[i]);
  return { i, j, d, rho, rn: rho, lam: rho * d, h: rho * (1 - rho) * d };
});
export const LAM_DOC = DOCS.map((_, k) => LAMBDAS.reduce((a, p) => a + (p.i === k ? p.lam : p.j === k ? -p.lam : 0), 0));
export const HES_DOC = DOCS.map((_, k) => LAMBDAS.reduce((a, p) => a + (p.i === k || p.j === k ? p.h : 0), 0));
export const lamOf = (i: number, j: number) => LAMBDAS.find((p) => p.i === i && p.j === j)!;
export const SW_TOP = lamOf(0, 1);          // d1 (label 3, rank 2) over d2 (label 1, rank 1)
export const SW_LOW = lamOf(6, 5);          // d7 (label 1, rank 7) over d6 (label 0, rank 6)
export const WRONG_PAIRS = LAMBDAS.filter((p) => S0[p.i] < S0[p.j]).sort((a, b) => b.lam - a.lam);

/* ---------- 6. one regression tree on the lambdas ---------- */
export type Split = { f: number; thr: number; left: number[]; right: number[]; sse: number; gl: number; gr: number; ll: number; lr: number };
const sseOf = (ids: number[]) => { if (!ids.length) return 0; const m = ids.reduce((a, k) => a + LAM_DOC[k], 0) / ids.length; return ids.reduce((a, k) => a + (LAM_DOC[k] - m) ** 2, 0); };
export const ALL_SPLITS: Split[] = (() => {
  const out: Split[] = [];
  for (let f = 0; f < 4; f++) {
    const vals = [...new Set(X.map((x) => x[f]))].sort((a, b) => a - b);
    for (let v = 0; v + 1 < vals.length; v++) {
      const thr = rd((vals[v] + vals[v + 1]) / 2, 4);
      const left = X.map((_, k) => k).filter((k) => X[k][f] <= thr), right = X.map((_, k) => k).filter((k) => X[k][f] > thr);
      const sl = left.reduce((a, k) => a + LAM_DOC[k], 0), sr = right.reduce((a, k) => a + LAM_DOC[k], 0);
      const hl = left.reduce((a, k) => a + HES_DOC[k], 0), hr = right.reduce((a, k) => a + HES_DOC[k], 0);
      out.push({ f, thr, left, right, sse: sseOf(left) + sseOf(right), gl: sl / hl, gr: sr / hr, ll: sl, lr: sr });
    }
  }
  return out.sort((a, b) => a.sse - b.sse);
})();
export const SSE_ALL = sseOf(X.map((_, k) => k));
export const BEST = ALL_SPLITS[0];
/** second-best split on a different feature, and the best on a third, for the "other candidates" rows */
export const CAND = (() => { const seen = new Set([BEST.f]); const o: Split[] = []; const same = (a: Split) => a.left.length === BEST.left.length && a.left.every((v, i) => v === BEST.left[i]); for (const s of ALL_SPLITS) { if (!seen.has(s.f) && !same(s)) { seen.add(s.f); o.push(s); } if (o.length === 2) break; } return o; })();
export const NU_HAND = 0.5;
export const TREE = (() => {
  const S1 = S0.map((s, k) => s + NU_HAND * (BEST.left.includes(k) ? BEST.gl : BEST.gr));
  return { S1, ndcg1: ndcgScores(S1), ord1: order(S1) };
})();

/* ---------- 7. seeded synthetic run (baked by scripts/sltr-bake.mjs from sltrTrain.ts, seeds 2024 and 99) ---------- */
export const NQ_TRAIN = BAKED.cfg.nTrain, NQ_TEST = BAKED.cfg.nTest, NDOC = BAKED.cfg.nDoc, KEVAL = BAKED.cfg.keval;
export const ROUNDS = BAKED.cfg.rounds, NU = BAKED.cfg.nu, DEPTH = BAKED.cfg.depth;
export const LABEL_MIX = BAKED.labelMix;
/** one test query: its 20 labels in the order BM25 ranks them, and in the order the boosted-tree ranker ranks them */
export const EX = BAKED.ex;
export const EX_NDCG = { bm25: ndcgOf(EX.bm25, KEVAL), mart: ndcgOf(EX.mart, KEVAL), dcgBm: dcgOf(EX.bm25, KEVAL), dcgMart: dcgOf(EX.mart, KEVAL), idcg: dcgOf([...EX.bm25].sort((a, b) => b - a), KEVAL) };
export const MODELS = { test: BAKED.test, train: BAKED.train, pq: BAKED.pq, wPoint: BAKED.wPoint, wRank: BAKED.wRank, wLam: BAKED.wLam, curve: BAKED.curve };
export const paired = (a: number[], b: number[]) => {
  const d = a.map((v, i) => v - b[i]), n = d.length, m = d.reduce((x, y) => x + y, 0) / n, sd = Math.sqrt(d.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1)), se = sd / Math.sqrt(n);
  return { n, m, sd, se, z: m / se, lo: m - 1.96 * se, hi: m + 1.96 * se, better: d.filter((v) => v > 1e-9).length, worse: d.filter((v) => v < -1e-9).length, tie: d.filter((v) => Math.abs(v) <= 1e-9).length };
};
export const PAIRED_BM = paired(MODELS.pq.mart, MODELS.pq.bm25);
export const PAIRED_LIN = paired(MODELS.pq.mart, MODELS.pq.lambda);

/* ---------- 8. bi-encoder against cross-encoder ---------- */
export const NDOCS_BIG = 1_000_000, Q_TOK = 8, D_TOK = 120, K_CROSS = 100;
export const BI = { offline: NDOCS_BIG * D_TOK, onlineTok: Q_TOK, dots: NDOCS_BIG };
export const CROSS = { perPass: Q_TOK + D_TOK, perQueryK: K_CROSS * (Q_TOK + D_TOK), perQueryAll: NDOCS_BIG * (Q_TOK + D_TOK) };
export const ATT = { bi: D_TOK ** 2, q: Q_TOK ** 2, cross: (Q_TOK + D_TOK) ** 2 };
export const RATIO_ONLINE = CROSS.perQueryK / BI.onlineTok;
export const EMB = { q: [0.6, 0.8, 0], d: [[0.8, 0.6, 0], [0, 0.6, 0.8], [0.6, 0, 0.8]] as number[][] };
export const EMB_DOT = EMB.d.map((v) => dot(EMB.q, v));

/* ---------- 9. cascade latency budget ---------- */
export const BUDGET_MS = 150;
export const STAGES = [
  { name: 'parse, network', items: 1, perItem: 10, fixed: 0, color: 'slate' },
  { name: 'index retrieval', items: 10_000_000, perItem: 0, fixed: 25, color: 'blue' },
  { name: 'tree ranker', items: 1000, perItem: 0.04, fixed: 0, color: 'green' },
  { name: 'cross-encoder', items: 100, perItem: 0.45, fixed: 0, color: 'amber' },
].map((s) => ({ ...s, ms: s.fixed + s.items * s.perItem }));
export const TOTAL_MS = STAGES.reduce((a, s) => a + s.ms, 0);
export const SWEEP_K = [20, 50, 100, 200, 500, 1000];
export const SWEEP = SWEEP_K.map((k) => ({ k, ms: TOTAL_MS - STAGES[3].ms + k * STAGES[3].perItem }));
export const K_MAX = Math.floor((BUDGET_MS - (TOTAL_MS - STAGES[3].ms)) / STAGES[3].perItem);
export const RECALL = BAKED.recall;
export const REC_K = RECALL.map((r) => r.k);
