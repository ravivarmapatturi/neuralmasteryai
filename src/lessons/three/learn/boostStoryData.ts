/**
 * Boosting as one continuous story. Every number the lesson shows is computed here.
 *  - Gradient boosting regression on the linear-regression houses (16 train / 4 val / 4 test), depth-1 trees (stumps)
 *    fitted to the residuals, added with a learning rate.
 *  - The gradient view: residual = negative gradient of squared loss; absolute and Huber loss for comparison.
 *  - AdaBoost on a small 2-D labelled set: sample weights, epsilon, alpha, weighted vote.
 *  - Bagging vs boosting on the same houses.
 */
import { LHOUSES, LTEST, LTRAIN, LVAL, type LHouse } from './linregData';

export { LHOUSES, LTEST, LTRAIN, LVAL };
export type { LHouse };

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

/* ------------------------------------------------------------------ gradient boosting regression */
export type Stump = { th: number; l: number; r: number };
type Pt = { x: number; y: number };

/** best single split of 1-D points to minimise squared error; leaves hold the mean target of each side */
export function fitStump(pts: Pt[]): Stump {
  const xs = [...new Set(pts.map((p) => p.x))].sort((a, b) => a - b);
  const mean = (a: Pt[]) => (a.length ? a.reduce((s, p) => s + p.y, 0) / a.length : 0);
  let best: Stump | null = null, bestSse = Infinity;
  for (let i = 0; i < xs.length - 1; i++) {
    const th = (xs[i] + xs[i + 1]) / 2, L = pts.filter((p) => p.x <= th), R = pts.filter((p) => p.x > th);
    const ml = mean(L), mr = mean(R);
    const sse = L.reduce((s, p) => s + (p.y - ml) ** 2, 0) + R.reduce((s, p) => s + (p.y - mr) ** 2, 0);
    if (sse < bestSse - 1e-12) { bestSse = sse; best = { th, l: ml, r: mr }; }
  }
  return best ?? { th: xs[0] ?? 0, l: mean(pts), r: mean(pts) };
}
export const stumpAt = (s: Stump, x: number) => (x <= s.th ? s.l : s.r);

/** greedy regression tree on one feature, depth levels deep (depth 1 = stump) */
export function fitTree(pts: Pt[], depth: number): (x: number) => number {
  const mean = pts.reduce((s, p) => s + p.y, 0) / Math.max(1, pts.length);
  if (depth === 0 || pts.length < 2 || new Set(pts.map((p) => p.x)).size < 2 || pts.every((p) => p.y === pts[0].y)) return () => mean;
  const s = fitStump(pts), L = pts.filter((p) => p.x <= s.th), R = pts.filter((p) => p.x > s.th);
  if (!L.length || !R.length) return () => mean;
  const fl = fitTree(L, depth - 1), fr = fitTree(R, depth - 1);
  return (x) => (x <= s.th ? fl(x) : fr(x));
}

const mse = (hs: LHouse[], f: (size: number) => number) => hs.reduce((s, h) => s + (f(h.size) - h.price) ** 2, 0) / hs.length;
export const F0 = LTRAIN.reduce((s, h) => s + h.price, 0) / LTRAIN.length;

export type BoostRound = { m: number; stump: Stump | null; train: number; val: number; test: number };
export type BoostRun = { lr: number; rounds: BoostRound[]; best: number; f: (m: number, size: number) => number };

/** gradient boosting with squared loss: F0 = mean, then F_m = F_{m-1} + lr * stump fitted to the residuals */
export function boost(lr: number, R: number): BoostRun {
  const stumps: Stump[] = [];
  const fAt = (m: number, size: number) => { let v = F0; for (let k = 0; k < m; k++) v += lr * stumpAt(stumps[k], size); return v; };
  const rounds: BoostRound[] = [];
  const rec = (m: number, stump: Stump | null) => rounds.push({ m, stump, train: mse(LTRAIN, (s) => fAt(m, s)), val: mse(LVAL, (s) => fAt(m, s)), test: mse(LTEST, (s) => fAt(m, s)) });
  rec(0, null);
  for (let m = 1; m <= R; m++) {
    const s = fitStump(LTRAIN.map((h) => ({ x: h.size, y: h.price - fAt(m - 1, h.size) })));
    stumps.push(s); rec(m, s);
  }
  let best = 0; rounds.forEach((r, i) => { if (r.val < rounds[best].val - 1e-12) best = i; });
  return { lr, rounds, best, f: fAt };
}

export const ROUNDS = 60;
export const LRS = [1.0, 0.3, 0.1] as const;
export const RUNS = LRS.map((lr) => boost(lr, ROUNDS));
export const LR_MAIN = 0.3;
export const MAIN = RUNS[1];
export const BEST = MAIN.best;
export const RUN_BEST = (lr: number) => RUNS[LRS.indexOf(lr as 1)].best;
/** number-of-rounds pills for the knob movie */
export const ROUND_OPTS = [3, 10, 30, 60] as const;

/** residuals of the training houses before round m (m = 0 is the mean prediction) */
export const residuals = (run: BoostRun, m: number) => LTRAIN.map((h) => ({ id: h.id, size: h.size, price: h.price, pred: run.f(m, h.size), r: h.price - run.f(m, h.size) }));
export const R0 = residuals(MAIN, 0);
export const R_ABS = (run: BoostRun, m: number) => residuals(run, m).reduce((s, x) => s + Math.abs(x.r), 0) / LTRAIN.length;
export const BIGGEST = R0.reduce((a, b) => (Math.abs(b.r) > Math.abs(a.r) ? b : a));
export const S1 = MAIN.rounds[1].stump!;
export const S2 = MAIN.rounds[2].stump!;
/** the new house shown at the end of the training story */
export const NEW_SIZE = 120;
export const NEW_PRED = (m = BEST) => MAIN.f(m, NEW_SIZE);
export const NEW_STEPS = Array.from({ length: Math.min(BEST, 6) + 1 }, (_, m) => MAIN.f(m, NEW_SIZE));

/** depth-2 trees on the residuals instead of stumps, for the "how deep" comparison */
export function boostDepth(depth: number, lr: number, R: number) {
  const trees: ((x: number) => number)[] = [];
  const fAt = (m: number, size: number) => { let v = F0; for (let k = 0; k < m; k++) v += lr * trees[k](size); return v; };
  const val: number[] = [], train: number[] = [];
  const rec = (m: number) => { train.push(mse(LTRAIN, (s) => fAt(m, s))); val.push(mse(LVAL, (s) => fAt(m, s))); };
  rec(0);
  for (let m = 1; m <= R; m++) { trees.push(fitTree(LTRAIN.map((h) => ({ x: h.size, y: h.price - fAt(m - 1, h.size) })), depth)); rec(m); }
  let best = 0; val.forEach((v, i) => { if (v < val[best] - 1e-12) best = i; });
  return { train, val, best };
}
export const DEPTH2 = boostDepth(2, LR_MAIN, ROUNDS);

/* ------------------------------------------------------------------ the gradient view */
export const HUBER_DELTA = 8;
export type LossKind = 'squared' | 'absolute' | 'huber';
export const LOSS_KINDS: LossKind[] = ['squared', 'absolute', 'huber'];
/** negative gradient of the loss with respect to the prediction, for residual r = y − F */
export const negGrad = (kind: LossKind, r: number) => (kind === 'squared' ? r : kind === 'absolute' ? Math.sign(r) : Math.max(-HUBER_DELTA, Math.min(HUBER_DELTA, r)));
export const GRAD_ROWS = R0.map((x) => ({ id: x.id, size: x.size, r: x.r, squared: negGrad('squared', x.r), absolute: negGrad('absolute', x.r), huber: negGrad('huber', x.r) }));
export const MAX_ABS_RES = Math.max(...R0.map((x) => Math.abs(x.r)));
/** numerical check that the derivative of ½(y − F)² with respect to F is −(y − F) at the biggest residual */
export const GRAD_CHECK = (() => {
  const y = BIGGEST.price, F = BIGGEST.pred, e = 1e-5, L = (f: number) => 0.5 * (y - f) ** 2;
  return { numeric: (L(F + e) - L(F - e)) / (2 * e), analytic: -(y - F) };
})();

/* ------------------------------------------------------------------ AdaBoost on a small 2-D set */
export type AP = { id: number; x: number; y: number; c: 1 | -1 };
const ra = rng(11);
/** 16 points, true rule: positive when x + y > 10, a diagonal that no single axis-aligned stump can draw */
export const APTS: AP[] = (() => {
  const out: AP[] = [];
  for (let i = 0; i < 16; i++) {
    const x = Math.round((0.6 + ra() * 8.8) * 10) / 10, y = Math.round((0.6 + ra() * 8.8) * 10) / 10;
    out.push({ id: i + 1, x, y, c: x + y > 10 ? 1 : -1 });
  }
  return out;
})();
export type AStump = { feat: 0 | 1; th: number; sign: 1 | -1 };
export const aStumpPred = (s: AStump, p: { x: number; y: number }): 1 | -1 => ((s.feat === 0 ? p.x : p.y) > s.th ? s.sign : (-s.sign as 1 | -1));
export type ARound = { m: number; w: number[]; stump: AStump; eps: number; alpha: number; wrong: number[]; wNext: number[]; acc: number };
export const ADA_T = 5;
export const ADA: ARound[] = (() => {
  const n = APTS.length;
  let w = Array(n).fill(1 / n);
  const alphas: number[] = [], stumps: AStump[] = [];
  const out: ARound[] = [];
  for (let m = 1; m <= ADA_T; m++) {
    let best: AStump | null = null, bestE = Infinity;
    for (const feat of [0, 1] as const) {
      const vals = [...new Set(APTS.map((p) => (feat === 0 ? p.x : p.y)))].sort((a, b) => a - b);
      for (let i = 0; i < vals.length - 1; i++) {
        const th = (vals[i] + vals[i + 1]) / 2;
        for (const sign of [1, -1] as const) {
          const s: AStump = { feat, th, sign };
          const e = APTS.reduce((a, p, k) => a + (aStumpPred(s, p) !== p.c ? w[k] : 0), 0);
          if (e < bestE - 1e-12) { bestE = e; best = s; }
        }
      }
    }
    const s = best!, eps = bestE, alpha = 0.5 * Math.log((1 - eps) / eps);
    const wrong = APTS.map((p, k) => (aStumpPred(s, p) !== p.c ? k : -1)).filter((k) => k >= 0);
    const raw = w.map((wi, k) => wi * Math.exp(-alpha * p_c(k) * aStumpPred(s, APTS[k])));
    const Z = raw.reduce((a, b) => a + b, 0), wNext = raw.map((v) => v / Z);
    alphas.push(alpha); stumps.push(s);
    const score = (p: { x: number; y: number }) => stumps.reduce((a, st, j) => a + alphas[j] * aStumpPred(st, p), 0);
    const acc = APTS.filter((p) => (score(p) > 0 ? 1 : -1) === p.c).length / n;
    out.push({ m, w: [...w], stump: s, eps, alpha, wrong, wNext, acc });
    w = wNext;
  }
  function p_c(k: number) { return APTS[k].c; }
  return out;
})();
/** weighted-vote score after m rounds (m >= 1) at a point */
export const adaScore = (m: number, p: { x: number; y: number }) => ADA.slice(0, m).reduce((a, r) => a + r.alpha * aStumpPred(r.stump, p), 0);
export const adaProb = (m: number, x: number, y: number) => 1 / (1 + Math.exp(-2 * adaScore(m, { x, y })));
export const ADA_SINGLE_ACC = ADA[0].acc;
export const ADA_MAX_W = (r: ARound) => Math.max(...r.wNext);

/* ------------------------------------------------------------------ bagging vs boosting */
const rb = rng(23);
export const BAG_N = 25;
export const BAG_DEPTH = 4;
const deepTrees = Array.from({ length: BAG_N }, () => {
  const boot = Array.from({ length: LTRAIN.length }, () => LTRAIN[Math.floor(rb() * LTRAIN.length)]);
  return fitTree(boot.map((h) => ({ x: h.size, y: h.price })), BAG_DEPTH);
});
const single = fitTree(LTRAIN.map((h) => ({ x: h.size, y: h.price })), BAG_DEPTH);
const bagF = (s: number) => deepTrees.reduce((a, t) => a + t(s), 0) / BAG_N;
const bestRound = MAIN.rounds[BEST];
const boostF = (s: number) => MAIN.f(BEST, s);
export const CMP = [
  { name: 'one deep tree', f: single, train: mse(LTRAIN, single), val: mse(LVAL, single), test: mse(LTEST, single) },
  { name: `bagging: ${BAG_N} deep trees`, f: bagF, train: mse(LTRAIN, bagF), val: mse(LVAL, bagF), test: mse(LTEST, bagF) },
  { name: `boosting: ${BEST} stumps`, f: boostF, train: bestRound.train, val: bestRound.val, test: bestRound.test },
];
export const BAG_SPREAD = (() => { // variance reduction: how much the single trees disagree at one size, vs their average
  const at = [60, 100, 140, 180].map((s) => { const v = deepTrees.map((t) => t(s)), m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); });
  return at.reduce((a, b) => a + b, 0) / at.length;
})();
