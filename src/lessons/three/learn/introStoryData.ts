/**
 * Data and exact computations for the two map lessons lc-supervised-learning and lc-unsupervised-learning.
 *  - One generator makes 124 flats (120 ordinary + 4 planted odd ones). Each flat has five numbers (size, distance to the
 *    city centre, age, floor, monthly maintenance), a price (a number target), a sold-fast flag (a yes/no target), six
 *    amenity flags and a hidden type that is used ONLY to score unsupervised results.
 *  - Supervised: the 120 ordinary flats are split 72 / 24 / 24. Linear fit, gradient descent, polynomial fits, and seven
 *    classifiers (logistic, naive Bayes, k-NN, kernel SVM, tree, forest, boosting) are implemented here and scored.
 *  - Unsupervised: k-means, PCA, isolation scores, association rules, silhouette, reconstruction error, label spreading,
 *    a masked-column task, hierarchical, DBSCAN and a Gaussian mixture are implemented here.
 * Everything is deterministic (seeded) and browser-safe.
 */

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, v) => a + (v - m) ** 2, 0) / xs.length); };
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export type P = [number, number];

/* ====================================================================== the flats */
export const FEATS = ['size', 'distance', 'age', 'floor', 'upkeep'] as const;
export const FEAT_NAME = ['size (sq m)', 'distance to centre (km)', 'age (years)', 'floor', 'upkeep (₹ hundred a month)'];
export const AMEN = ['lift', 'parking', 'gym', 'security', 'garden', 'power backup'];
export type Flat = { id: number; type: number; x: number[]; price: number; fast: number; odd: boolean; items: number[] };

const TYPES = [
  { size: [46, 9], dist: [2.2, 1.3], age: [13, 5], floor: [5, 2.5], am: [0.85, 0.4, 0.5, 0.9, 0.1, 0.7] },
  { size: [78, 11], dist: [5.2, 1.7], age: [8, 4], floor: [3, 2], am: [0.6, 0.8, 0.4, 0.7, 0.4, 0.5] },
  { size: [112, 13], dist: [8.8, 2.0], age: [4, 3], floor: [1.5, 1.2], am: [0.1, 0.95, 0.2, 0.4, 0.9, 0.3] },
];
const FLATS: Flat[] = (() => {
  const r = rng(2024), out: Flat[] = [];
  for (let i = 0; i < 120; i++) {
    const g = i % 3, T = TYPES[g];
    const size = Math.max(25, Math.round(T.size[0] + T.size[1] * gauss(r)));
    const dist = Math.max(0.3, Math.round((T.dist[0] + T.dist[1] * gauss(r)) * 10) / 10);
    const age = Math.max(0, Math.round(T.age[0] + T.age[1] * gauss(r)));
    const floor = Math.max(0, Math.round(T.floor[0] + T.floor[1] * gauss(r)));
    const upkeep = Math.max(4, Math.round(6 + 0.3 * size + 2.5 * gauss(r)));
    const price = Math.round((8 + 0.55 * size - 1.9 * dist - 0.25 * age + 3.2 * gauss(r)) * 10) / 10;
    const score = 0.7 - ((size - 74) / 24) ** 2 - 0.03 * (dist - 5) ** 2 + 0.4 * gauss(r);
    out.push({ id: i, type: g, x: [size, dist, age, floor, upkeep], price, fast: score > 0 ? 1 : 0, odd: false, items: T.am.map((p) => (r() < p ? 1 : 0)) });
  }
  const odd: number[][] = [[142, 0.6, 46, 19, 118], [158, 0.9, 52, 22, 131], [28, 14.5, 61, 0, 3], [35, 13.8, 58, 0, 4]];
  odd.forEach((x, k) => out.push({ id: 120 + k, type: -1, x, price: 0, fast: 0, odd: true, items: [1, 1, 1, 1, 1, 1].map(() => (r() < 0.5 ? 1 : 0)) }));
  return out;
})();
export const ALL = FLATS;                         // 124 flats, for the unsupervised lesson
export const SUP = FLATS.filter((f) => !f.odd);   // 120 ordinary flats, for the supervised lesson
export const NALL = ALL.length;

/* split 72 / 24 / 24 */
const SHUF = (() => { const r = rng(5), a = SUP.map((f) => f.id); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
export const TRAIN = SHUF.slice(0, 72).map((i) => FLATS[i]);
export const VAL = SHUF.slice(72, 96).map((i) => FLATS[i]);
export const TEST = SHUF.slice(96).map((i) => FLATS[i]);
export const SPLIT = { train: TRAIN.length, val: VAL.length, test: TEST.length };
export const FAST_RATE = { all: mean(SUP.map((f) => f.fast)), train: mean(TRAIN.map((f) => f.fast)) };
export const PRICE_RANGE = [Math.min(...SUP.map((f) => f.price)), Math.max(...SUP.map((f) => f.price))];
export const SIZE_RANGE = [Math.min(...SUP.map((f) => f.x[0])), Math.max(...SUP.map((f) => f.x[0]))];
export const DIST_RANGE = [Math.min(...SUP.map((f) => f.x[1])), Math.max(...SUP.map((f) => f.x[1]))];

/* standardiser for size and distance, fitted on the training flats only */
export const ZS = { ms: mean(TRAIN.map((f) => f.x[0])), ss: sd(TRAIN.map((f) => f.x[0])), md: mean(TRAIN.map((f) => f.x[1])), sdd: sd(TRAIN.map((f) => f.x[1])) };
export const toZ = (f: Flat): P => [(f.x[0] - ZS.ms) / ZS.ss, (f.x[1] - ZS.md) / ZS.sdd];
export const fromZ = (z: P): P => [z[0] * ZS.ss + ZS.ms, z[1] * ZS.sdd + ZS.md];
const rows = (fs: Flat[]) => fs.map((f) => ({ z: toZ(f), y: f.fast }));
const TR = rows(TRAIN), VA = rows(VAL), TE = rows(TEST);

/* ====================================================================== regression */
function solve(A: number[][], b: number[]) {
  const m = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < m; c++) {
    let p = c; for (let r2 = c + 1; r2 < m; r2++) if (Math.abs(M[r2][c]) > Math.abs(M[p][c])) p = r2;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r2 = 0; r2 < m; r2++) if (r2 !== c) { const f = M[r2][c] / M[c][c]; for (let k = c; k <= m; k++) M[r2][k] -= f * M[c][k]; }
  }
  return M.map((row, i) => row[m] / row[i]);
}
export function ols(X: number[][], y: number[], ridge = 0) {
  const m = X[0].length;
  const A = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && i > 0 ? ridge : 0)));
  return solve(A, Array.from({ length: m }, (_, i) => X.reduce((s, r, k) => s + r[i] * y[k], 0)));
}
const rmse = (e: number[]) => Math.sqrt(mean(e.map((v) => v * v)));
/** price from size alone */
export const LIN1 = (() => {
  const th = ols(TRAIN.map((f) => [1, f.x[0]]), TRAIN.map((f) => f.price));
  const f = (s: number) => th[0] + th[1] * s;
  const err = (fs: Flat[]) => rmse(fs.map((h) => f(h.x[0]) - h.price));
  return { b: th[0], w: th[1], f, train: err(TRAIN), val: err(VAL), test: err(TEST) };
})();
/** price from size, distance and age */
export const LIN3 = (() => {
  const th = ols(TRAIN.map((f) => [1, f.x[0], f.x[1], f.x[2]]), TRAIN.map((f) => f.price));
  const pred = (h: Flat) => th[0] + th[1] * h.x[0] + th[2] * h.x[1] + th[3] * h.x[2];
  return { th, val: rmse(VAL.map((h) => pred(h) - h.price)), train: rmse(TRAIN.map((h) => pred(h) - h.price)), test: rmse(TEST.map((h) => pred(h) - h.price)) };
})();
/** price spread of a "predict the average" model, for scale */
export const MEAN_BASE = (() => { const m = mean(TRAIN.map((f) => f.price)); return { mean: m, val: rmse(VAL.map((h) => m - h.price)) }; })();
/** a worked prediction */
export const DEMO = { size: 72, dist: 3.5, age: 6, price: LIN3.th[0] + LIN3.th[1] * 72 + LIN3.th[2] * 3.5 + LIN3.th[3] * 6 };

/* ====================================================================== loss descent (standardised size and price, bias stays 0) */
export const PM = mean(TRAIN.map((f) => f.price)), PS = sd(TRAIN.map((f) => f.price));
export const DESC = (() => {
  const zs = TRAIN.map((f) => (f.x[0] - ZS.ms) / ZS.ss), zy = TRAIN.map((f) => (f.price - PM) / PS);
  const loss = (w: number) => mean(zs.map((s, i) => (zy[i] - w * s) ** 2));
  const grad = (w: number) => mean(zs.map((s, i) => -2 * s * (zy[i] - w * s)));
  const lr = 0.18, w0 = -0.7, steps: { w: number; loss: number; grad: number; rmse: number }[] = [];
  let w = w0;
  for (let i = 0; i <= 16; i++) { steps.push({ w, loss: loss(w), grad: grad(w), rmse: Math.sqrt(loss(w)) * PS }); w -= lr * grad(w); }
  const wBest = mean(zs.map((s, i) => s * zy[i])) / mean(zs.map((s) => s * s));
  return { loss, lr, w0, steps, wBest, lossBest: loss(wBest), rmseBest: Math.sqrt(loss(wBest)) * PS, PS };
})();
export const DESC_STEPS = [0, 1, 2, 4, 8, 16];

/* ====================================================================== under- and over-fitting on a small sample */
export const SMALL = TRAIN.slice(0, 12);
export function polyFit(degree: number, train: Flat[] = SMALL) {
  const z = (s: number) => (s - ZS.ms) / ZS.ss;
  const feats = (s: number) => Array.from({ length: degree + 1 }, (_, k) => z(s) ** k);
  const th = ols(train.map((h) => feats(h.x[0])), train.map((h) => h.price), 1e-8);
  const f = (s: number) => feats(s).reduce((a, v, k) => a + v * th[k], 0);
  const e = (fs: Flat[]) => rmse(fs.map((h) => f(h.x[0]) - h.price));
  return { degree, f, train: e(train), val: e(VAL) };
}
export const DEGS = [0, 1, 3, 9];
export const POLYS = DEGS.map((d) => polyFit(d));
export const POLY_BEST = POLYS.reduce((a, b) => (b.val < a.val ? b : a));

/* ====================================================================== classifiers on (size, distance), standardised */
type Row = { z: P; y: number };
export type Clf = { key: string; name: string; prob: (x: number, y: number) => number; train: number; val: number; test: number; lesson: string; slug: string };
const acc = (prob: (x: number, y: number) => number, rs: Row[]) => mean(rs.map((r) => ((prob(r.z[0], r.z[1]) >= 0.5 ? 1 : 0) === r.y ? 1 : 0)));
const mk = (key: string, name: string, slug: string, lesson: string, prob: (x: number, y: number) => number): Clf =>
  ({ key, name, slug, lesson, prob, train: acc(prob, TR), val: acc(prob, VA), test: acc(prob, TE) });

function logistic() {
  let w0 = 0, w1 = 0, b = 0;
  for (let it = 0; it < 800; it++) {
    let g0 = 0, g1 = 0, gb = 0;
    for (const r of TR) { const e = sigmoid(w0 * r.z[0] + w1 * r.z[1] + b) - r.y; g0 += e * r.z[0]; g1 += e * r.z[1]; gb += e; }
    w0 -= (0.5 * g0) / TR.length; w1 -= (0.5 * g1) / TR.length; b -= (0.5 * gb) / TR.length;
  }
  return { w0, w1, b, prob: (x: number, y: number) => sigmoid(w0 * x + w1 * y + b) };
}
export const LOGIT = logistic();

function naiveBayes() {
  const st = [0, 1].map((c) => {
    const rs = TR.filter((r) => r.y === c);
    return { prior: rs.length / TR.length, m: [0, 1].map((k) => mean(rs.map((r) => r.z[k]))), v: [0, 1].map((k) => Math.max(1e-3, sd(rs.map((r) => r.z[k])) ** 2)) };
  });
  const logp = (c: number, x: number, y: number) => Math.log(st[c].prior) + [x, y].reduce((s, v, k) => s - 0.5 * Math.log(2 * Math.PI * st[c].v[k]) - (v - st[c].m[k]) ** 2 / (2 * st[c].v[k]), 0);
  return (x: number, y: number) => sigmoid(logp(1, x, y) - logp(0, x, y));
}

function knn(k: number) {
  return (x: number, y: number) => {
    const d = TR.map((r) => ({ d: (r.z[0] - x) ** 2 + (r.z[1] - y) ** 2, y: r.y })).sort((a, b) => a.d - b.d);
    return mean(d.slice(0, k).map((q) => q.y));
  };
}

/** kernel SVM trained by the kernelised Pegasos update (hinge loss, RBF kernel) */
function svm() {
  const gamma = 1.1, lambda = 0.01, n = TR.length, r = rng(77), alpha = new Array(n).fill(0);
  const K = (a: P, b: P) => Math.exp(-gamma * ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2));
  const ys = TR.map((q) => (q.y ? 1 : -1));
  const dec = (p: P, t: number) => TR.reduce((s, q, j) => s + (alpha[j] ? alpha[j] * ys[j] * K(q.z, p) : 0), 0) / (lambda * t);
  for (let t = 1; t <= 6000; t++) { const i = Math.floor(r() * n); if (ys[i] * dec(TR[i].z, t) < 1) alpha[i] += 1; }
  const T = 6000;
  const f = (x: number, y: number) => dec([x, y], T);
  const nsv = alpha.filter((a) => a > 0).length;
  return { f, nsv, prob: (x: number, y: number) => sigmoid(2.2 * f(x, y)) };
}
export const SVM = svm();

type Node = { kind: 'leaf'; p: number } | { kind: 'split'; k: number; t: number; l: Node; r: Node };
function growTree(rs: Row[], depth: number, maxFeat: (() => number[]) | null, minLeaf = 2): Node {
  const p = mean(rs.map((q) => q.y));
  if (depth === 0 || rs.length < 2 * minLeaf || p === 0 || p === 1) return { kind: 'leaf', p };
  const gini = (a: Row[]) => { if (!a.length) return 0; const q = mean(a.map((x) => x.y)); return 2 * q * (1 - q); };
  let best = { g: Infinity, k: 0, t: 0 };
  for (const k of maxFeat ? maxFeat() : [0, 1]) {
    const v = [...new Set(rs.map((q) => q.z[k]))].sort((a, b) => a - b);
    for (let i = 0; i < v.length - 1; i++) {
      const t = (v[i] + v[i + 1]) / 2, L = rs.filter((q) => q.z[k] <= t), R = rs.filter((q) => q.z[k] > t);
      if (L.length < minLeaf || R.length < minLeaf) continue;
      const g = (L.length * gini(L) + R.length * gini(R)) / rs.length;
      if (g < best.g) best = { g, k, t };
    }
  }
  if (!isFinite(best.g)) return { kind: 'leaf', p };
  return { kind: 'split', k: best.k, t: best.t, l: growTree(rs.filter((q) => q.z[best.k] <= best.t), depth - 1, maxFeat, minLeaf), r: growTree(rs.filter((q) => q.z[best.k] > best.t), depth - 1, maxFeat, minLeaf) };
}
const walk = (n: Node, x: number, y: number): number => (n.kind === 'leaf' ? n.p : walk([x, y][n.k] <= n.t ? n.l : n.r, x, y));
export const TREE = growTree(TR, 3, null);
const forest = () => {
  const r = rng(31), trees: Node[] = [];
  for (let i = 0; i < 40; i++) {
    const boot = TR.map(() => TR[Math.floor(r() * TR.length)]);
    trees.push(growTree(boot, 5, () => [Math.floor(r() * 2)], 2));
  }
  return (x: number, y: number) => mean(trees.map((t) => walk(t, x, y)));
};
/** gradient boosting: small trees fitted to the residual of the log-loss, added with a learning rate */
const boosting = () => {
  const lr = 0.25, rounds = 40, F = new Array(TR.length).fill(Math.log(mean(TR.map((q) => q.y)) / (1 - mean(TR.map((q) => q.y)))));
  type RN = { kind: 'leaf'; v: number } | { kind: 'split'; k: number; t: number; l: RN; r: RN };
  const grow = (idx: number[], res: number[], depth: number): RN => {
    const v = mean(idx.map((i) => res[i]));
    if (depth === 0 || idx.length < 4) return { kind: 'leaf', v };
    let best = { s: Infinity, k: 0, t: 0 };
    for (const k of [0, 1]) {
      const vals = [...new Set(idx.map((i) => TR[i].z[k]))].sort((a, b) => a - b);
      for (let q = 0; q < vals.length - 1; q++) {
        const t = (vals[q] + vals[q + 1]) / 2, L = idx.filter((i) => TR[i].z[k] <= t), R = idx.filter((i) => TR[i].z[k] > t);
        if (L.length < 2 || R.length < 2) continue;
        const ml = mean(L.map((i) => res[i])), mr = mean(R.map((i) => res[i]));
        const s = L.reduce((a, i) => a + (res[i] - ml) ** 2, 0) + R.reduce((a, i) => a + (res[i] - mr) ** 2, 0);
        if (s < best.s) best = { s, k, t };
      }
    }
    if (!isFinite(best.s)) return { kind: 'leaf', v };
    return { kind: 'split', k: best.k, t: best.t, l: grow(idx.filter((i) => TR[i].z[best.k] <= best.t), res, depth - 1), r: grow(idx.filter((i) => TR[i].z[best.k] > best.t), res, depth - 1) };
  };
  const ev = (n: RN, x: number, y: number): number => (n.kind === 'leaf' ? n.v : ev([x, y][n.k] <= n.t ? n.l : n.r, x, y));
  const trees: RN[] = [], idx = TR.map((_, i) => i);
  for (let m = 0; m < rounds; m++) {
    const res = TR.map((q, i) => q.y - sigmoid(F[i]));
    const t = grow(idx, res, 2); trees.push(t);
    TR.forEach((q, i) => { F[i] += lr * 4 * ev(t, q.z[0], q.z[1]); });
  }
  const f0 = Math.log(mean(TR.map((q) => q.y)) / (1 - mean(TR.map((q) => q.y))));
  return { rounds, lr, prob: (x: number, y: number) => sigmoid(f0 + trees.reduce((s, t) => s + lr * 4 * ev(t, x, y), 0)) };
};
export const BOOST = boosting();

export const MODELS: Clf[] = [
  mk('logistic', 'Logistic regression', 'lc-logistic-regression', 'a straight boundary', LOGIT.prob),
  mk('bayes', 'Naive Bayes', 'lc-naive-bayes-lda-qda', 'a smooth boundary from class bell curves', naiveBayes()),
  mk('knn', 'k-nearest neighbours (k = 5)', 'lc-k-nearest-neighbors', 'a boundary that follows the local vote', knn(5)),
  mk('svm', 'Support vector machine (RBF)', 'lc-support-vector-machines', 'a curved margin', SVM.prob),
  mk('tree', 'Decision tree (depth 3)', 'lc-decision-tree', 'axis-aligned boxes', (x, y) => walk(TREE, x, y)),
  mk('forest', 'Random forest (40 trees)', 'lc-random-forest', 'many boxes averaged', forest()),
  mk('boost', 'Gradient boosting (40 rounds)', 'lc-boosting', 'boxes added one correction at a time', BOOST.prob),
];
export const MODEL = (k: string) => MODELS.find((m) => m.key === k)!;
export const BEST_MODEL = MODELS.reduce((a, b) => (b.val > a.val ? b : a));
export const SUP_BASE = { majority: Math.max(mean(VAL.map((f) => f.fast)), 1 - mean(VAL.map((f) => f.fast))) };
export const TREE_ROOT = (() => { const n = TREE; return n.kind === 'leaf' ? null : { k: n.k, t: n.t, real: fromZ([n.k === 0 ? n.t : 0, n.k === 1 ? n.t : 0]) }; })();
export const LOGIT_VAL_LOSS = mean(VA.map((r) => { const p = Math.min(1 - 1e-9, Math.max(1e-9, LOGIT.prob(r.z[0], r.z[1]))); return -(r.y ? Math.log(p) : Math.log(1 - p)); }));

/* the plotted points in standardised space */
export const PTS_TRAIN = TRAIN.map((f) => ({ z: toZ(f), y: f.fast, id: f.id }));
export const PTS_VAL = VAL.map((f) => ({ z: toZ(f), y: f.fast, id: f.id }));

/* ====================================================================== unsupervised: standardise all five features */
export const UM = FEATS.map((_, k) => mean(SUP.map((f) => f.x[k])));
export const US = FEATS.map((_, k) => sd(SUP.map((f) => f.x[k])));
/** all 124 flats on the same ruler (mean and spread of the 120 ordinary flats) */
export const XZ: number[][] = ALL.map((f) => f.x.map((v, k) => (v - UM[k]) / US[k]));
/** the 120 ordinary flats: clustering and PCA use these, because a few extreme flats drag centres and axes */
export const XC: number[][] = XZ.slice(0, 120);
export const NC = XC.length;
const D = 5;
const dist2 = (a: number[], b: number[]) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);

/* ---- k-means ---- */
export type KRun = { init: number[][]; iters: { cent: number[][]; assign: number[]; inertia: number; changed: number }[]; cent: number[][]; assign: number[]; inertia: number };
export function kmeans(pts: number[][], init: number[][], maxIt = 50): KRun {
  let cent = init.map((c) => [...c]), prev: number[] | null = null;
  const iters: KRun['iters'] = [];
  for (let it = 0; it < maxIt; it++) {
    const assign = pts.map((p) => { let b = 0, bd = Infinity; cent.forEach((c, j) => { const d = dist2(p, c); if (d < bd) { bd = d; b = j; } }); return b; });
    const changed = prev ? assign.filter((a, i) => a !== prev![i]).length : pts.length;
    iters.push({ cent, assign, inertia: pts.reduce((s, p, i) => s + dist2(p, cent[assign[i]]), 0), changed });
    if (prev && changed === 0) break;
    prev = assign;
    cent = cent.map((c, j) => { const m = pts.filter((_, i) => assign[i] === j); return m.length ? c.map((_, d) => mean(m.map((p) => p[d]))) : c; });
  }
  const last = iters[iters.length - 1];
  return { init, iters, cent: last.cent, assign: last.assign, inertia: last.inertia };
}
function kmeansBest(pts: number[][], k: number, seed: number, tries = 12): KRun {
  const r = rng(seed); let best: KRun | null = null;
  for (let t = 0; t < tries; t++) {
    const init: number[][] = [pts[Math.floor(r() * pts.length)]];
    while (init.length < k) {
      const d = pts.map((p) => Math.min(...init.map((c) => dist2(p, c)))), tot = d.reduce((a, b) => a + b, 0);
      let u = r() * tot, i = 0; while (i < d.length - 1 && u > d[i]) { u -= d[i]; i++; }
      init.push(pts[i]);
    }
    const run = kmeans(pts, init);
    if (!best || run.inertia < best.inertia) best = run;
  }
  return best!;
}
export const TYPE_NAMES = ['compact central flats', 'mid-size flats', 'large outer flats'];
const purity = (assign: number[], truth: number[]) => {
  const m = new Map<number, Map<number, number>>();
  assign.forEach((c, i) => { const mm = m.get(c) ?? new Map<number, number>(); mm.set(truth[i], (mm.get(truth[i]) ?? 0) + 1); m.set(c, mm); });
  let ok = 0; m.forEach((mm) => { ok += Math.max(...mm.values()); });
  return ok / assign.length;
};
const TRUTH = SUP.map((f) => f.type);
export const KM = (() => {
  const run = kmeansBest(XC, 3, 9);
  // show a rough start for the animation: three random flats from a different seed
  const r = rng(4), pick = [0, 0, 0].map(() => Math.floor(r() * NC));
  const demo = kmeans(XC, pick.map((i) => XC[i]));
  const total = XC.reduce((s, p) => s + dist2(p, XC[0].map((_, d) => mean(XC.map((q) => q[d])))), 0);
  const sizes = [0, 1, 2].map((c) => run.assign.filter((a) => a === c).length);
  const realCent = run.cent.map((c) => c.map((v, d) => v * US[d] + UM[d]));
  return { run, demo, total, sizes, realCent, purity: purity(run.assign, TRUTH) };
})();
/** size and distance of each flat, standardised on all 124, for drawing the flats on a 2-D plot */
export const DRAW: P[] = XC.map((p) => [p[0], p[1]]);

/* ---- silhouette ---- */
export function silhouette(pts: number[][], assign: number[], k: number) {
  const n = pts.length, dm = pts.map((p) => pts.map((q) => Math.sqrt(dist2(p, q))));
  let s = 0;
  for (let i = 0; i < n; i++) {
    const own = pts.map((_, j) => j).filter((j) => j !== i && assign[j] === assign[i]);
    if (!own.length) continue;
    const a = mean(own.map((j) => dm[i][j]));
    let b = Infinity;
    for (let c = 0; c < k; c++) if (c !== assign[i]) { const m = pts.map((_, j) => j).filter((j) => assign[j] === c); if (m.length) b = Math.min(b, mean(m.map((j) => dm[i][j]))); }
    s += (b - a) / Math.max(a, b);
  }
  return s / n;
}
export const BYK = [2, 3, 4, 5, 6].map((k) => { const run = kmeansBest(XC, k, 100 + k, 8); return { k, inertia: run.inertia, sil: silhouette(XC, run.assign, k), assign: run.assign, cent: run.cent }; });
export const BEST_K = BYK.reduce((a, b) => (b.sil > a.sil ? b : a)).k;

/* ---- PCA by power iteration with deflation ---- */
function pca() {
  const C = Array.from({ length: D }, (_, i) => Array.from({ length: D }, (_, j) => mean(XC.map((r) => r[i] * r[j]))));
  const comps: number[][] = [], vals: number[] = [];
  const M = C.map((r) => [...r]);
  for (let c = 0; c < D; c++) {
    let v: number[] = Array.from({ length: D }, (_, i) => (i === c ? 1 : 0.3));
    for (let it = 0; it < 500; it++) {
      const w = M.map((r) => r.reduce((s, x, j) => s + x * v[j], 0)), nrm = Math.sqrt(w.reduce((s, x) => s + x * x, 0)) || 1;
      v = w.map((x) => x / nrm);
    }
    const lam = v.reduce((s, x, i) => s + x * M[i].reduce((a, b, j) => a + b * v[j], 0), 0);
    // sign convention: largest loading positive
    const big = v.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
    if (big < 0) v = v.map((x) => -x);
    comps.push(v); vals.push(lam);
    for (let i = 0; i < D; i++) for (let j = 0; j < D; j++) M[i][j] -= lam * v[i] * v[j];
  }
  const total = vals.reduce((a, b) => a + b, 0);
  const ratio = vals.map((v) => v / total);
  const proj = XC.map((r) => comps.map((c) => c.reduce((s, x, i) => s + x * r[i], 0)));
  const recon = [1, 2, 3, 4, 5].map((m) => mean(XC.map((r, n) => { const rec = r.map((_, i) => comps.slice(0, m).reduce((s, c, q) => s + proj[n][q] * c[i], 0)); return dist2(r, rec) / D; })));
  const cum = ratio.map((_, i) => ratio.slice(0, i + 1).reduce((a, b) => a + b, 0));
  return { comps, vals, ratio, cum, proj, recon, total };
}
export const PCA = pca();
export const MAP: P[] = PCA.proj.map((p) => [p[0], p[1]]);
export const MAP_RANGE = [Math.min(...MAP.flatMap((p) => p)), Math.max(...MAP.flatMap((p) => p))];

/* ---- isolation forest ---- */
export const ISO = (() => {
  const r = rng(13), nTrees = 100, psi = 64, hlim = Math.ceil(Math.log2(psi));
  type IN = { kind: 'leaf'; size: number } | { kind: 'split'; k: number; t: number; l: IN; r: IN };
  const build = (idx: number[], depth: number): IN => {
    if (depth >= hlim || idx.length <= 1) return { kind: 'leaf', size: idx.length };
    const k = Math.floor(r() * D), vals = idx.map((i) => XZ[i][k]), lo = Math.min(...vals), hi = Math.max(...vals);
    if (lo === hi) return { kind: 'leaf', size: idx.length };
    const t = lo + r() * (hi - lo);
    return { kind: 'split', k, t, l: build(idx.filter((i) => XZ[i][k] < t), depth + 1), r: build(idx.filter((i) => XZ[i][k] >= t), depth + 1) };
  };
  const cfun = (n: number) => (n <= 1 ? 0 : 2 * (Math.log(n - 1) + 0.5772156649) - (2 * (n - 1)) / n);
  const len = (nd: IN, p: number[], d: number): number => (nd.kind === 'leaf' ? d + cfun(nd.size) : len(p[nd.k] < nd.t ? nd.l : nd.r, p, d + 1));
  const trees: IN[] = [];
  for (let t = 0; t < nTrees; t++) {
    const a = ALL.map((_, i) => i);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    trees.push(build(a.slice(0, psi), 0));
  }
  const score = XZ.map((p) => 2 ** (-mean(trees.map((t) => len(t, p, 0))) / cfun(psi)));
  const order = score.map((s, i) => ({ i, s })).sort((a, b) => b.s - a.s);
  const top = order.slice(0, 6);
  const planted = ALL.filter((f) => f.odd).map((f) => f.id);
  const caught = top.slice(0, 4).filter((t) => planted.includes(t.i)).length;
  return { score, order, top, planted, caught, nTrees, psi, medianScore: [...score].sort((a, b) => a - b)[Math.floor(NALL / 2)], maxNormal: Math.max(...score.filter((_, i) => !ALL[i].odd)), minOdd: Math.min(...planted.map((i) => score[i])) };
})();

/* ---- association rules over the six amenity flags ---- */
export type Rule = { a: number; b: number; support: number; conf: number; lift: number };
export const RULES = (() => {
  const n = NALL, cnt = AMEN.map((_, i) => ALL.filter((f) => f.items[i]).length), out: Rule[] = [];
  for (let a = 0; a < AMEN.length; a++) for (let b = 0; b < AMEN.length; b++) {
    if (a === b) continue;
    const both = ALL.filter((f) => f.items[a] && f.items[b]).length;
    if (both / n < 0.1) continue;
    const conf = both / cnt[a];
    out.push({ a, b, support: both / n, conf, lift: conf / (cnt[b] / n) });
  }
  const top = out.filter((r) => r.conf >= 0.6).sort((x, y) => y.lift - x.lift).slice(0, 5);
  return { all: out, top, freq: cnt.map((c) => c / n), n };
})();

/* ---- the same clustering through different methods, drawn on the PCA map ---- */
function avgLinkage(pts: number[][], k: number) {
  const n = pts.length, dm = pts.map((p) => pts.map((q) => Math.sqrt(dist2(p, q))));
  let cl: number[][] = pts.map((_, i) => [i]);
  while (cl.length > k) {
    let bi = 0, bj = 1, bd = Infinity;
    for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) {
      let s = 0; for (const a of cl[i]) for (const b of cl[j]) s += dm[a][b];
      const d = s / (cl[i].length * cl[j].length);
      if (d < bd) { bd = d; bi = i; bj = j; }
    }
    cl[bi] = [...cl[bi], ...cl[bj]]; cl = cl.filter((_, i) => i !== bj);
  }
  const lab = new Array(n).fill(0); cl.forEach((c, ci) => c.forEach((i) => { lab[i] = ci; }));
  return lab;
}
function dbscan(pts: number[][], eps: number, minPts: number) {
  const n = pts.length, lab: number[] = new Array(n).fill(-2);
  const nb = (i: number) => pts.map((_, j) => j).filter((j) => dist2(pts[i], pts[j]) <= eps * eps);
  let c = -1;
  for (let i = 0; i < n; i++) {
    if (lab[i] !== -2) continue;
    const N = nb(i);
    if (N.length < minPts) { lab[i] = -1; continue; }
    c++; lab[i] = c;
    const q = [...N];
    while (q.length) {
      const j = q.pop()!;
      if (lab[j] === -1) lab[j] = c;
      if (lab[j] !== -2) continue;
      lab[j] = c;
      const M = nb(j); if (M.length >= minPts) q.push(...M);
    }
  }
  return lab;
}
function gmm(pts: number[][], k: number, init: number[][]) {
  const n = pts.length;
  let mu = init.map((c) => [...c]), vr = init.map(() => new Array(D).fill(1)), pi = new Array(k).fill(1 / k);
  let resp: number[][] = [];
  for (let it = 0; it < 60; it++) {
    resp = pts.map((p) => {
      const lp = mu.map((m, j) => Math.log(pi[j]) + p.reduce((s, v, d) => s - 0.5 * Math.log(2 * Math.PI * vr[j][d]) - (v - m[d]) ** 2 / (2 * vr[j][d]), 0));
      const mx = Math.max(...lp), e = lp.map((v) => Math.exp(v - mx)), s = e.reduce((a, b) => a + b, 0);
      return e.map((v) => v / s);
    });
    const Nk = Array.from({ length: k }, (_, j) => resp.reduce((s, r) => s + r[j], 0));
    pi = Nk.map((v) => v / n);
    mu = Nk.map((nk, j) => pts[0].map((_, d) => pts.reduce((s, p, i) => s + resp[i][j] * p[d], 0) / nk));
    vr = Nk.map((nk, j) => pts[0].map((_, d) => Math.max(1e-3, pts.reduce((s, p, i) => s + resp[i][j] * (p[d] - mu[j][d]) ** 2, 0) / nk)));
  }
  return resp.map((r) => r.indexOf(Math.max(...r)));
}
export type Method = { key: string; name: string; slug: string; lesson: string; lab: number[]; groups: number; noise: number; purity: number; sil: number };
export const METHODS: Method[] = (() => {
  const mkm = (key: string, name: string, slug: string, lesson: string, lab: number[]): Method => {
    const ks = [...new Set(lab.filter((v) => v >= 0))];
    const keep = lab.map((_, i) => i).filter((i) => lab[i] >= 0);
    const remap = lab.map((v) => ks.indexOf(v));
    return { key, name, slug, lesson, lab: remap, groups: ks.length, noise: lab.filter((v) => v < 0).length, purity: purity(keep.map((i) => remap[i]), keep.map((i) => TRUTH[i])), sil: ks.length > 1 ? silhouette(keep.map((i) => XC[i]), keep.map((i) => remap[i]), ks.length) : 0 };
  };
  return [
    mkm('kmeans', 'k-means (k = 3)', 'lc-kmeans-hierarchical-clustering', 'groups round blobs around centres', KM.run.assign),
    mkm('hier', 'Hierarchical (average link, cut at 3)', 'lc-kmeans-hierarchical-clustering', 'merges the closest groups into a tree', avgLinkage(XC, 3)),
    mkm('dbscan', 'DBSCAN', 'lc-dbscan-hdbscan', 'grows groups from dense regions and leaves noise', dbscan(XC, 0.8, 4)),
    mkm('gmm', 'Gaussian mixture', 'lc-gmm-spectral-clustering', 'soft groups with their own spread', gmm(XC, 3, KM.run.cent)),
  ];
})();

/* ---- semi-supervised: a handful of labels on top of unlabelled structure ---- */
export const SEMI = (() => {
  const normal = SUP.map((f) => f.id), r = rng(21);
  const pool = [...normal]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const labelled = pool.slice(0, 6), rest = pool.slice(6);
  const xs = (i: number) => XZ[i], y = (i: number) => ALL[i].fast;
  // only the labelled flats, 1-nearest neighbour
  const nn = (i: number) => { let b = labelled[0], bd = Infinity; for (const l of labelled) { const d = dist2(xs(i), xs(l)); if (d < bd) { bd = d; b = l; } } return y(b); };
  const nnAcc = mean(rest.map((i) => (nn(i) === y(i) ? 1 : 0)));
  // cluster first (k = 6 so groups are small), each cluster takes the majority label of its labelled flats, else the nearest labelled flat
  const run = kmeansBest(XC, 6, 55, 8);
  const lab = (i: number) => {
    const inC = labelled.filter((l) => run.assign[l] === run.assign[i]);
    if (!inC.length) return nn(i);
    return mean(inC.map(y)) >= 0.5 ? 1 : 0;
  };
  const clAcc = mean(rest.map((i) => (lab(i) === y(i) ? 1 : 0)));
  const covered = new Set(labelled.map((l) => run.assign[l])).size;
  const predNN = SUP.map((f) => nn(f.id)), predCL = SUP.map((f) => lab(f.id));
  return { labelled, predNN, predCL, nLab: labelled.length, nUnlab: rest.length, nnAcc, clAcc, covered, clusters: 6, fullVal: BEST_MODEL.val, positives: labelled.filter((l) => y(l) === 1).length };
})();

/* ---- self-supervised flavour: hide one column and predict it from the others, no labels used ---- */
export const MASKED = (() => {
  const idx = ALL.map((_, i) => i).filter((i) => !ALL[i].odd), tr = idx.filter((_, k) => k % 2 === 0), te = idx.filter((_, k) => k % 2 === 1);
  const target = 0, others = [1, 2, 3, 4];
  const th = ols(tr.map((i) => [1, ...others.map((o) => ALL[i].x[o])]), tr.map((i) => ALL[i].x[target]));
  const pred = (i: number) => th[0] + others.reduce((s, o, k) => s + th[k + 1] * ALL[i].x[o], 0);
  const m = mean(te.map((i) => ALL[i].x[target]));
  const ssRes = te.reduce((s, i) => s + (pred(i) - ALL[i].x[target]) ** 2, 0), ssTot = te.reduce((s, i) => s + (ALL[i].x[target] - m) ** 2, 0);
  return { r2: 1 - ssRes / ssTot, rmse: Math.sqrt(ssRes / te.length), n: tr.length, hidden: FEAT_NAME[target] };
})();

/* a quick reference of hidden-type recovery by PCA-map position */
export const MAP_TYPE_SPREAD = TYPE_NAMES.map((_, g) => { const ps = MAP.filter((_, i) => SUP[i].type === g); return [mean(ps.map((p) => p[0])), mean(ps.map((p) => p[1]))] as P; });

export const pct = (v: number) => `${Math.round(v * 100)}%`;
