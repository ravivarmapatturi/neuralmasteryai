/**
 * Generalisation story numbers. The real 24 houses (linregData.ts) give the train/validation/test errors, ridge,
 * and cross-validation. A known curved pattern (so bias can be measured) is used for the many-refits bias-variance
 * and learning-curve demos. Lasso weights and early stopping are fitted on the real training houses.
 * Browser-safe: pure TypeScript.
 */
import { DEG_CURVE, DEGREES, LAMBDAS, LHOUSES, LTEST, LTRAIN, LVAL, lpoly, RIDGE8, type LHouse } from './linregData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
const Z = (s: number) => (s - 115) / 55;

/** polynomial least squares in z = (size − 115)/55; ridge λ·n on non-constant coefficients (same convention as lpoly) */
export function fitPoly(xs: number[], ys: number[], deg: number, lam = 1e-6): number[] {
  const m = deg + 1, n = xs.length, X = xs.map((x) => Array.from({ length: m }, (_, k) => Z(x) ** k));
  const A = Array.from({ length: m }, (_, i) => [...Array.from({ length: m }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && i > 0 ? lam * n : 0)), X.reduce((s, r, k) => s + r[i] * ys[k], 0)]);
  for (let c = 0; c < m; c++) {
    let p = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < m; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= m; k++) A[r][k] -= f * A[c][k]; }
  }
  return A.map((row, i) => row[m] / row[i]);
}
export const evalPoly = (th: number[], s: number) => th.reduce((a, w, k) => a + w * Z(s) ** k, 0);

/* ---------- the known pattern ---------- */
export const NOISE_SD = 7, N_TRAIN = 16;
export const truth = (s: number) => { const z = Z(s); return 70 + 23 * z + 8 * z * z - 3 * z ** 3; };
const g = rng(2024);
const gauss = () => { const u = Math.max(1e-9, g()), v = g(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const drawSet = (n: number) => { const xs = Array.from({ length: n }, () => 45 + g() * 150); return { xs, ys: xs.map((x) => truth(x) + NOISE_SD * gauss()) }; };
export const GRID = Array.from({ length: 36 }, (_, k) => 50 + (k / 35) * 140);

/* ---------- bias-variance by many refits ---------- */
const DRAWS = 300, GHOST = 14;
export const BV = DEGREES.map((d) => {
  const preds: number[][] = [], trainMse: number[] = [];
  for (let i = 0; i < DRAWS; i++) {
    const { xs, ys } = drawSet(N_TRAIN), th = fitPoly(xs, ys, d, 1e-3);
    preds.push(GRID.map((s) => evalPoly(th, s)));
    trainMse.push(mean(xs.map((x, k) => (evalPoly(th, x) - ys[k]) ** 2)));
  }
  const avg = GRID.map((_, j) => mean(preds.map((p) => p[j])));
  const bias2 = mean(GRID.map((s, j) => (avg[j] - truth(s)) ** 2));
  const variance = mean(GRID.map((_, j) => mean(preds.map((p) => (p[j] - avg[j]) ** 2))));
  const noise = NOISE_SD ** 2;
  return { d, bias2, variance, noise, total: bias2 + variance + noise, trainRmse: Math.sqrt(mean(trainMse)), testRmse: Math.sqrt(bias2 + variance + noise), ghosts: preds.slice(0, GHOST), avg };
});
export const BV_DEGREE_BEST = BV.reduce((a, b) => (b.total < a.total ? b : a)).d;

/* ---------- learning curves ---------- */
export const LC_SIZES = [8, 10, 14, 20, 30, 50, 80, 120];
export const LC_DEG = { simple: 1, complex: 6 };
export const LEARN = (() => {
  const run = (deg: number) => LC_SIZES.map((n) => {
    const tr: number[] = [], te: number[] = [];
    for (let i = 0; i < 60; i++) {
      const { xs, ys } = drawSet(n), th = fitPoly(xs, ys, deg, 1e-3);
      tr.push(mean(xs.map((x, k) => (evalPoly(th, x) - ys[k]) ** 2)));
      te.push(mean(GRID.map((s) => (evalPoly(th, s) - truth(s)) ** 2)) + NOISE_SD ** 2);
    }
    return { n, train: Math.sqrt(mean(tr)), test: Math.sqrt(mean(te)) };
  });
  return { simple: run(LC_DEG.simple), complex: run(LC_DEG.complex), floor: NOISE_SD };
})();

/* ---------- real-house errors by degree (validation curve) ---------- */
export const REAL_DEG = DEG_CURVE;
export const REAL_BEST = DEG_CURVE.reduce((a, b) => (b.val < a.val ? b : a)).d;

/* ---------- ridge on the real houses, degree 8 ---------- */
export const RIDGE = LAMBDAS.map((l, i) => {
  const th = fitPoly(LTRAIN.map((h) => h.size), LTRAIN.map((h) => h.price), 8, l);
  return { l, train: RIDGE8[i].train, val: RIDGE8[i].val, weights: th.slice(1), norm: Math.sqrt(th.slice(1).reduce((s, w) => s + w * w, 0)), f: lpoly(8, l).f };
});

/* ---------- lasso on the real houses, degree 8 (z^1..z^8 standardised) ---------- */
export const LASSO = (() => {
  const n = LTRAIN.length, ys = LTRAIN.map((h) => h.price), ym = mean(ys);
  const col = (k: number, hs: LHouse[]) => hs.map((h) => Z(h.size) ** k);
  const cm = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => mean(col(k, LTRAIN))), cs = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => sd(col(k, LTRAIN)));
  const feats = (hs: LHouse[]) => hs.map((h) => [1, 2, 3, 4, 5, 6, 7, 8].map((k, j) => (Z(h.size) ** k - cm[j]) / cs[j]));
  const X = feats(LTRAIN), yz = ys.map((y) => y - ym);
  const soft = (a: number, l: number) => Math.sign(a) * Math.max(0, Math.abs(a) - l);
  const fit = (lambda: number) => {
    const w = new Array(8).fill(0);
    for (let it = 0; it < 4000; it++) for (let j = 0; j < 8; j++) {
      let rho = 0; for (let i = 0; i < n; i++) { let p = 0; for (let k = 0; k < 8; k++) if (k !== j) p += w[k] * X[i][k]; rho += X[i][j] * (yz[i] - p); }
      w[j] = soft(rho / n, lambda) / (X.reduce((s, r) => s + r[j] * r[j], 0) / n);
    }
    return w;
  };
  const rmse = (w: number[], hs: LHouse[]) => Math.sqrt(mean(feats(hs).map((r, i) => (ym + r.reduce((s, v, j) => s + v * w[j], 0) - hs[i].price) ** 2)));
  const lambdas = [0.01, 1, 3, 8, 14];
  return { lambdas, paths: lambdas.map((l) => { const w = fit(l); return { l, w, nonzero: w.filter((v) => Math.abs(v) > 1e-6).length, train: rmse(w, LTRAIN), val: rmse(w, LVAL) }; }) };
})();

/* ---------- early stopping: gradient descent on the degree-8 features, no penalty ---------- */
export const EARLY = (() => {
  const m = 9, X = LTRAIN.map((h) => Array.from({ length: m }, (_, k) => Z(h.size) ** k)), y = LTRAIN.map((h) => h.price), n = X.length;
  const H = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => (2 / n) * X.reduce((s, r) => s + r[i] * r[j], 0)));
  let v = new Array(m).fill(1), lam = 1;
  for (let k = 0; k < 300; k++) { const w = H.map((row) => row.reduce((s, a, j) => s + a * v[j], 0)); lam = Math.sqrt(w.reduce((s, a) => s + a * a, 0)); v = w.map((a) => a / lam); }
  const lr = 0.9 / lam, EPOCHS = 4000, STEP = 40;
  let th = new Array(m).fill(0);
  const rm = (hs: LHouse[]) => Math.sqrt(mean(hs.map((h) => (th.reduce((a, w, k) => a + w * Z(h.size) ** k, 0) - h.price) ** 2)));
  const curve: { epoch: number; train: number; val: number }[] = [];
  const snaps: Record<number, number[]> = {};
  for (let e = 0; e <= EPOCHS; e++) {
    if (e % STEP === 0) { curve.push({ epoch: e, train: rm(LTRAIN), val: rm(LVAL) }); snaps[e] = [...th]; }
    const gr = new Array(m).fill(0);
    X.forEach((r, i) => { const err = r.reduce((a, x, k) => a + x * th[k], 0) - y[i]; r.forEach((x, k) => { gr[k] += (2 * err * x) / n; }); });
    th = th.map((w, k) => w - lr * gr[k]);
  }
  const best = curve.reduce((a, b) => (b.val < a.val ? b : a));
  return { lr, EPOCHS, STEP, curve, best, last: curve[curve.length - 1], snaps };
})();

/* ---------- cross-validation on the 20 houses that are not the test set ---------- */
const POOL = [...LTRAIN, ...LVAL].sort((a, b) => a.id - b.id);
export type Fold = { train: number[]; val: number[]; score: number };
const score = (tr: LHouse[], va: LHouse[]) => lpoly(1, 0, tr).rmse(va);
const mkFold = (tr: LHouse[], va: LHouse[]): Fold => ({ train: tr.map((h) => h.id), val: va.map((h) => h.id), score: score(tr, va) });
const summary = (folds: Fold[]) => ({ folds, mean: mean(folds.map((f) => f.score)), sd: sd(folds.map((f) => f.score)), min: Math.min(...folds.map((f) => f.score)), max: Math.max(...folds.map((f) => f.score)) });
export const CV_POOL = POOL.map((h) => h.id);
export type CvKind = 'holdout' | 'kfold' | 'stratified' | 'loo' | 'time';
export const CV = (() => {
  const K = 5, fold = (assign: (h: LHouse, i: number) => number) => Array.from({ length: K }, (_, f) => mkFold(POOL.filter((h, i) => assign(h, i) !== f), POOL.filter((h, i) => assign(h, i) === f)));
  const r = rng(99);
  const holdouts = Array.from({ length: 6 }, () => { const o = POOL.map((h) => ({ h, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.h); return mkFold(o.slice(4), o.slice(0, 4)); });
  const byPrice = [...POOL].sort((a, b) => a.price - b.price), rank = new Map(byPrice.map((h, i) => [h.id, i]));
  const tsEdges = [8, 11, 14, 17, 20];
  return {
    holdout: summary(holdouts),
    kfold: summary(fold((_, i) => i % K)),
    stratified: summary(fold((h) => (rank.get(h.id) as number) % K)),
    loo: summary(POOL.map((h) => mkFold(POOL.filter((x) => x.id !== h.id), [h]))),
    time: summary(tsEdges.slice(0, -1).map((e, i) => mkFold(POOL.slice(0, e), POOL.slice(e, tsEdges[i + 1])))),
    K,
  };
})();

/* ---------- nested CV: choose the degree inside, score outside ---------- */
export const NESTED = (() => {
  const choices = [1, 2, 3, 5, 8], K = 5, inner = 4;
  const sc = (d: number, tr: LHouse[], va: LHouse[]) => lpoly(d, 1e-3, tr).rmse(va);
  const outer = Array.from({ length: K }, (_, f) => {
    const tr = POOL.filter((_, i) => i % K !== f), va = POOL.filter((_, i) => i % K === f);
    const innerScores = choices.map((d) => mean(Array.from({ length: inner }, (_, q) => sc(d, tr.filter((_, i) => i % inner !== q), tr.filter((_, i) => i % inner === q)))));
    const bi = innerScores.indexOf(Math.min(...innerScores));
    return { degree: choices[bi], innerBest: innerScores[bi], outer: sc(choices[bi], tr, va) };
  });
  return { outer, meanOuter: mean(outer.map((o) => o.outer)), meanInner: mean(outer.map((o) => o.innerBest)) };
})();

/* ---------- the four diagnosis cases on the real houses ---------- */
export const DIAG = [0, 1, 3, 8].map((d) => ({ d, train: DEG_CURVE[d].train, val: DEG_CURVE[d].val, gap: DEG_CURVE[d].val - DEG_CURVE[d].train }));
export const TEST_AT = (d: number) => lpoly(d).rmse(LTEST);
export const HOUSES = LHOUSES;
