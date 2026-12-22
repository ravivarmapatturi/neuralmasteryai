/**
 * Extra exact computations for the boosting lesson movies that sit beside the main story (boostStoryData.ts):
 *  AdaBoost weight update (alpha curve, weights round by round), residual bars per round, learning rate x trees grid with
 *  early-stopping points, stochastic (row-subsampled) boosting averaged over seeds, overfitting with stronger trees,
 *  bias / variance of one tree vs bagging vs boosting over many simulated datasets, and squared / absolute / Huber / log loss
 *  with outliers. Seeded, nothing typed by hand.
 */
import { ADA, APTS, F0, HUBER_DELTA, LTEST, LTRAIN, LVAL, MAIN, boost, boostDepth, fitStump, fitTree, residuals, stumpAt, type LHouse, type Stump } from './boostStoryData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gaussOf = (r: () => number) => () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
const mse = (hs: LHouse[], f: (size: number) => number) => mean(hs.map((h) => (f(h.size) - h.price) ** 2));

/* ---------- 1. AdaBoost: alpha against error, and the weights round by round ---------- */
export const ALPHA_CURVE = Array.from({ length: 91 }, (_, i) => { const e = 0.05 + i * 0.01; return { e, a: 0.5 * Math.log((1 - e) / e) }; });
export const ADA_W = ADA.map((r) => {
  const n = APTS.length, wrongW = r.wrong.reduce((s, k) => s + r.w[k], 0);
  const wrongNext = r.wrong.reduce((s, k) => s + r.wNext[k], 0);
  return { m: r.m, eps: r.eps, alpha: r.alpha, before: r.w, after: r.wNext, wrong: r.wrong, up: Math.exp(r.alpha), down: Math.exp(-r.alpha), wrongW, wrongNext, maxAfter: Math.max(...r.wNext), n };
});

/* ---------- 2. gradient boosting: the residual bars of every training house, round by round ---------- */
export const RES_ROUNDS = [0, 1, 2, 3, 5, 10, 20] as const;
export const RES = RES_ROUNDS.map((m) => {
  const rs = residuals(MAIN, m).sort((a, b) => a.size - b.size);
  return { m, rs, sumAbs: rs.reduce((s, x) => s + Math.abs(x.r), 0), mse: mean(rs.map((x) => x.r ** 2)), biggest: Math.max(...rs.map((x) => Math.abs(x.r))) };
});
export const RES_MAX = RES[0].biggest;

/* ---------- 3. learning rate x number of trees: validation error grid with early-stopping points ---------- */
export const GRID_LRS = [1, 0.5, 0.3, 0.1, 0.03, 0.01] as const;
export const GRID_TREES = [5, 10, 20, 50, 100, 200] as const;
const GR = GRID_LRS.map((lr) => boost(lr, 200));
export const GRID = GRID_LRS.map((lr, i) => {
  const run = GR[i];
  return { lr, best: run.best, bestVal: run.rounds[run.best].val, bestTrain: run.rounds[run.best].train, cells: GRID_TREES.map((n) => ({ n, val: run.rounds[n].val, train: run.rounds[n].train })) };
});
export const GRID_BEST = (() => { let bi = 0; GRID.forEach((g, i) => { if (g.bestVal < GRID[bi].bestVal - 1e-12) bi = i; }); return { row: bi, ...GRID[bi] }; })();
export const GRID_MAX = Math.max(...GRID.flatMap((g) => g.cells.map((c) => c.val)));
export const GRID_MIN = Math.min(...GRID.flatMap((g) => g.cells.map((c) => c.val)));
/** the cell (lr, trees) with the lowest validation error among the grid columns */
export const GRID_CELL_BEST = (() => { let b = { r: 0, c: 0, v: Infinity }; GRID.forEach((g, r) => g.cells.forEach((c, k) => { if (c.val < b.v) b = { r, c: k, v: c.val }; })); return b; })();

/* ---------- 4. stochastic boosting: each round fits the stump on a random fraction of the rows ---------- */
export const SUB_FRACS = [1, 0.75, 0.5] as const;
export const SUB_R = 60, SUB_LR = 0.3, SUB_SEEDS = 40;
function subRun(frac: number, seed: number) {
  const r = rng(seed * 7919 + 13), stumps: Stump[] = [], used: number[][] = [];
  const f = (m: number, s: number) => { let v = F0; for (let k = 0; k < m; k++) v += SUB_LR * stumpAt(stumps[k], s); return v; };
  const take = Math.max(2, Math.round(frac * LTRAIN.length));
  for (let m = 1; m <= SUB_R; m++) {
    const idx = LTRAIN.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const pick = idx.slice(0, take).sort((a, b) => a - b); used.push(pick);
    stumps.push(fitStump(pick.map((i) => ({ x: LTRAIN[i].size, y: LTRAIN[i].price - f(m - 1, LTRAIN[i].size) }))));
  }
  const tr: number[] = [], va: number[] = [], te: number[] = [];
  for (let m = 0; m <= SUB_R; m++) { tr.push(mse(LTRAIN, (s) => f(m, s))); va.push(mse(LVAL, (s) => f(m, s))); te.push(mse(LTEST, (s) => f(m, s))); }
  return { tr, va, te, used, f };
}
export const SUB = SUB_FRACS.map((frac) => {
  const seeds = frac === 1 ? 1 : SUB_SEEDS, runs = Array.from({ length: seeds }, (_, s) => subRun(frac, s + 1));
  const avg = (k: 'tr' | 'va' | 'te') => Array.from({ length: SUB_R + 1 }, (_, m) => mean(runs.map((r) => r[k][m])));
  const va = avg('va'), tr = avg('tr'), te = avg('te');
  let best = 0; va.forEach((v, i) => { if (v < va[best] - 1e-12) best = i; });
  return { frac, seeds, tr, va, te, best, show: runs[0], gap60: va[SUB_R] - tr[SUB_R] };
});

/* ---------- 5. overfitting: train vs validation over rounds, stumps vs depth-3 trees ---------- */
export const OVER_R = 100;
export const OVER = ([{ depth: 1, lr: 0.3 }, { depth: 3, lr: 0.5 }] as const).map((c) => {
  const o = boostDepth(c.depth, c.lr, OVER_R);
  return { ...c, ...o, minVal: o.val[o.best], lastVal: o.val[OVER_R], lastTrain: o.train[OVER_R], tr10: o.train[10], va10: o.val[10] };
});
export const OVER_YMAX = Math.max(...OVER.flatMap((o) => [o.val[0], o.train[0]]));

/* ---------- 6. bias and variance: single deep tree, bagging, boosting over many simulated datasets ---------- */
export const BV_TRUTH = (x: number) => 6 + 0.3 * x + 0.0013 * x * x;
export const BV_NOISE = 8, BV_D = 150, BV_BAG = 15;
const BV_X = Array.from({ length: 17 }, (_, i) => 45 + i * 9.5);
type Pred = (x: number) => number;
export type BvModel = { id: string; name: string; sub: string };
const BV_MODELS: (BvModel & { fit: (d: { x: number; y: number }[], r: () => number) => Pred })[] = [
  { id: 'stump', name: 'one stump', sub: 'depth 1', fit: (d) => fitTree(d, 1) },
  { id: 'tree', name: 'one deep tree', sub: 'depth 4', fit: (d) => fitTree(d, 4) },
  { id: 'bag', name: 'bagging', sub: `${BV_BAG} deep trees`, fit: (d, r) => { const ts = Array.from({ length: BV_BAG }, () => fitTree(d.map(() => d[Math.floor(r() * d.length)]), 4)); return (x) => mean(ts.map((t) => t(x))); } },
  { id: 'b3', name: 'boosting', sub: '3 rounds', fit: (d) => boostFit(d, 3) },
  { id: 'b60', name: 'boosting', sub: '60 rounds', fit: (d) => boostFit(d, 60) },
];
function boostFit(d: { x: number; y: number }[], R: number): Pred {
  const f0 = mean(d.map((p) => p.y)), st: Stump[] = [];
  const F = (x: number, m = st.length) => { let v = f0; for (let k = 0; k < m; k++) v += 0.3 * stumpAt(st[k], x); return v; };
  for (let m = 0; m < R; m++) st.push(fitStump(d.map((p) => ({ x: p.x, y: p.y - F(p.x, m) }))));
  return (x) => F(x);
}
export const BV = (() => {
  const r = rng(2024), g = gaussOf(r);
  const preds: Record<string, number[][]> = Object.fromEntries(BV_MODELS.map((m) => [m.id, []]));
  for (let d = 0; d < BV_D; d++) {
    const data = Array.from({ length: 16 }, () => { const x = 40 + r() * 160; return { x, y: BV_TRUTH(x) + BV_NOISE * g() }; });
    for (const m of BV_MODELS) { const f = m.fit(data, r); preds[m.id].push(BV_X.map((x) => f(x))); }
  }
  const rows = BV_MODELS.map((m) => {
    const P = preds[m.id];
    const meanAt = BV_X.map((_, j) => mean(P.map((p) => p[j])));
    const bias2 = mean(BV_X.map((x, j) => (meanAt[j] - BV_TRUTH(x)) ** 2));
    const variance = mean(BV_X.map((_, j) => mean(P.map((p) => (p[j] - meanAt[j]) ** 2))));
    return { id: m.id, name: m.name, sub: m.sub, bias2, variance, total: bias2 + variance + BV_NOISE ** 2, meanAt, sample: P.slice(0, 12) };
  });
  return { rows, xs: BV_X, noise2: BV_NOISE ** 2, max: Math.max(...rows.map((x) => x.bias2 + x.variance)) };
})();

/* ---------- 7. losses with outliers: squared vs absolute vs Huber (regression), log loss vs squared (classification) ---------- */
export type RegLoss = 'squared' | 'absolute' | 'huber';
export const OUTLIER_IDS = (() => { const s = [...LTRAIN].sort((a, b) => a.size - b.size); return [s[4].id, s[10].id]; })();
export const OUTLIER_SHIFT = 70;
export const DIRTY: LHouse[] = LTRAIN.map((h) => (OUTLIER_IDS.includes(h.id) ? { ...h, price: h.price + OUTLIER_SHIFT } : h));
function boostLoss(kind: RegLoss, data: LHouse[], R: number, lr: number) {
  const f0 = kind === 'squared' ? mean(data.map((h) => h.price)) : median(data.map((h) => h.price));
  const trees: Stump[] = [];
  const F = (x: number, m = trees.length) => { let v = f0; for (let k = 0; k < m; k++) v += lr * stumpAt(trees[k], x); return v; };
  const leaf = (rs: number[]) => {
    if (!rs.length) return 0;
    if (kind === 'squared') return mean(rs);
    const md = median(rs);
    return kind === 'absolute' ? md : md + mean(rs.map((v) => Math.max(-HUBER_DELTA, Math.min(HUBER_DELTA, v - md))));
  };
  for (let m = 0; m < R; m++) {
    const res = data.map((h) => h.price - F(h.size, m));
    const tgt = res.map((v) => (kind === 'squared' ? v : kind === 'absolute' ? Math.sign(v) : Math.max(-HUBER_DELTA, Math.min(HUBER_DELTA, v))));
    const s = fitStump(data.map((h, i) => ({ x: h.size, y: tgt[i] })));
    trees.push({ th: s.th, l: leaf(res.filter((_, i) => data[i].size <= s.th)), r: leaf(res.filter((_, i) => data[i].size > s.th)) });
  }
  return (x: number) => F(x);
}
export const LOSS_R = 40, LOSS_LR = 0.3;
export const CLEAN_FIT = boostLoss('squared', LTRAIN, LOSS_R, LOSS_LR);
export const LOSS_FITS = (['squared', 'absolute', 'huber'] as RegLoss[]).map((kind) => {
  const f = boostLoss(kind, DIRTY, LOSS_R, LOSS_LR);
  const near = LTRAIN.filter((h) => !OUTLIER_IDS.includes(h.id));
  return {
    kind, f,
    cleanErr: mse(near, f),                      // error on the 14 honest training houses
    testErr: mse(LTEST, f),
    pull: mean(OUTLIER_IDS.map((id) => { const h = LTRAIN.find((x) => x.id === id)!; return f(h.size) - CLEAN_FIT(h.size); })), // how far the outliers drag the curve up, vs the clean fit
    drift: mean(LTRAIN.map((h) => Math.abs(f(h.size) - CLEAN_FIT(h.size)))),
  };
});
export const OUTLIERS = OUTLIER_IDS.map((id) => LTRAIN.find((h) => h.id === id)!);
export const LOG_P = [0.95, 0.8, 0.5, 0.2, 0.05, 0.01];
export const LOG_ROWS = LOG_P.map((p) => ({ p, brier: (1 - p) ** 2, log: -Math.log(p), grad: 1 - p }));
export const LOG_MAX = LOG_ROWS[LOG_ROWS.length - 1].log;
