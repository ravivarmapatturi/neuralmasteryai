/**
 * Running example for the linear-regression story: 24 houses with realistic scatter (price is NOT a perfect line
 * of size). Size in m², bedrooms, price in ₹ lakh. Everything the lesson shows (split, gradient-descent epochs,
 * residuals, MSE, predictions, validation/test error, the two-feature fit) is computed here.
 */
export type LHouse = { id: number; size: number; beds: number; price: number; part: 'train' | 'val' | 'test' };

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const r = rng(7);
const gauss = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

/** true relationship + noise: price ≈ 0.42·size + 6·beds + 4 + ε, ε ~ N(0, 7²) */
const RAW = Array.from({ length: 24 }, (_, i) => {
  const size = Math.round(45 + r() * 150);
  const beds = Math.max(1, Math.min(5, Math.round(size / 40 + (r() - 0.5))));
  const price = Math.round(0.42 * size + 6 * beds + 4 + 7 * gauss());
  return { id: i + 1, size, beds, price };
});
/** fixed split: every 6th house → validation, every 6th (offset 3) → test, the rest → train (16 / 4 / 4) */
export const LHOUSES: LHouse[] = RAW.map((h, i) => ({ ...h, part: i % 6 === 2 ? 'val' : i % 6 === 5 ? 'test' : 'train' }));
export const LTRAIN = LHOUSES.filter((h) => h.part === 'train');
export const LVAL = LHOUSES.filter((h) => h.part === 'val');
export const LTEST = LHOUSES.filter((h) => h.part === 'test');

export const lpredict = (size: number, w: number, b: number) => w * size + b;
export const lmse = (hs: LHouse[], w: number, b: number) => hs.reduce((s, h) => s + (lpredict(h.size, w, b) - h.price) ** 2, 0) / hs.length;

/** closed-form least squares on the training houses (the target gradient descent should reach) */
const n = LTRAIN.length;
const MX = LTRAIN.reduce((s, h) => s + h.size, 0) / n, MY = LTRAIN.reduce((s, h) => s + h.price, 0) / n;
const SX = Math.sqrt(LTRAIN.reduce((s, h) => s + (h.size - MX) ** 2, 0) / n);
const W_LS = LTRAIN.reduce((s, h) => s + (h.size - MX) * (h.price - MY), 0) / LTRAIN.reduce((s, h) => s + (h.size - MX) ** 2, 0);
export const LFIT = { w: W_LS, b: MY - W_LS * MX };

/** batch gradient descent on MSE with size standardized (z = (size − mean)/std), lr 0.1, from w = b = 0 */
export const LR = 0.1, EPOCHS = 40;
export const LGD: { epoch: number; w: number; b: number; mse: number }[] = (() => {
  let w = 0, b = 0;
  const out = [];
  for (let e = 0; e <= EPOCHS; e++) {
    const W = w / SX, B = b - (w * MX) / SX;
    out.push({ epoch: e, w: W, b: B, mse: lmse(LTRAIN, W, B) });
    let gw = 0, gb = 0;
    for (const h of LTRAIN) { const z = (h.size - MX) / SX, err = w * z + b - h.price; gw += err * z; gb += err; }
    w -= (LR * 2 * gw) / n; b -= (LR * 2 * gb) / n;
  }
  return out;
})();
export const LFINAL = LGD[LGD.length - 1];

export const LERR = {
  trainMse: lmse(LTRAIN, LFINAL.w, LFINAL.b),
  valRmse: Math.sqrt(lmse(LVAL, LFINAL.w, LFINAL.b)),
  testRmse: Math.sqrt(lmse(LTEST, LFINAL.w, LFINAL.b)),
};
/** a new house the model has never seen */
export const NEW_SIZE = 120;
export const NEW_PRED = lpredict(NEW_SIZE, LFINAL.w, LFINAL.b);

/** two features (size, beds) by the normal equations on the training houses */
export const LFIT2 = (() => {
  const X = LTRAIN.map((h) => [1, h.size, h.beds]), y = LTRAIN.map((h) => h.price);
  const A = [0, 1, 2].map((i) => [0, 1, 2].map((j) => X.reduce((s, row) => s + row[i] * row[j], 0)));
  const v = [0, 1, 2].map((i) => X.reduce((s, row, k) => s + row[i] * y[k], 0));
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A);
  const th = [0, 1, 2].map((c) => det(A.map((row, i) => row.map((x, j) => (j === c ? v[i] : x)))) / D); // Cramer's rule
  const pred = (h: LHouse) => th[0] + th[1] * h.size + th[2] * h.beds;
  const rm = (hs: LHouse[]) => Math.sqrt(hs.reduce((s, h) => s + (pred(h) - h.price) ** 2, 0) / hs.length);
  return { b: th[0], wSize: th[1], wBeds: th[2], valRmse: rm(LVAL), testRmse: rm(LTEST) };
})();

/** assumption checks on the 1-feature fit, computed on the training houses */
export const LRESID = LTRAIN.map((h) => ({ size: h.size, fitted: lpredict(h.size, LFINAL.w, LFINAL.b), r: h.price - lpredict(h.size, LFINAL.w, LFINAL.b) }));
const corr = (a: number[], b: number[]) => {
  const ma = a.reduce((s, v) => s + v, 0) / a.length, mb = b.reduce((s, v) => s + v, 0) / b.length;
  const c = a.reduce((s, v, i) => s + (v - ma) * (b[i] - mb), 0);
  return c / Math.sqrt(a.reduce((s, v) => s + (v - ma) ** 2, 0) * b.reduce((s, v) => s + (v - mb) ** 2, 0));
};
/** size–bedrooms correlation (multicollinearity) and spread of residuals in the smaller vs larger half of houses */
export const LCHECK = (() => {
  const sorted = [...LRESID].sort((a, b) => a.size - b.size), half = sorted.length / 2;
  const sd = (xs: { r: number }[]) => Math.sqrt(xs.reduce((s, x) => s + x.r ** 2, 0) / xs.length);
  return {
    corrSizeBeds: corr(LTRAIN.map((h) => h.size), LTRAIN.map((h) => h.beds)),
    sdSmall: sd(sorted.slice(0, half)), sdLarge: sd(sorted.slice(half)),
    meanResid: LRESID.reduce((s, x) => s + x.r, 0) / LRESID.length,
  };
})();

/** normal equation pieces for price = b + w·size on the 16 training houses: XᵀX (2×2), its inverse, Xᵀy, θ = (XᵀX)⁻¹Xᵀy */
export const LNORMAL = (() => {
  const sx = LTRAIN.reduce((s, h) => s + h.size, 0), sxx = LTRAIN.reduce((s, h) => s + h.size * h.size, 0);
  const sy = LTRAIN.reduce((s, h) => s + h.price, 0), sxy = LTRAIN.reduce((s, h) => s + h.size * h.price, 0);
  const XtX = [[n, sx], [sx, sxx]], det = n * sxx - sx * sx;
  const inv = [[sxx / det, -sx / det], [-sx / det, n / det]];
  const Xty = [sy, sxy];
  const theta = [inv[0][0] * sy + inv[0][1] * sxy, inv[1][0] * sy + inv[1][1] * sxy];
  return { XtX, det, inv, Xty, theta };
})();

/** least squares on polynomial features of standardized size (Gaussian elimination with partial pivoting) */
export function lpoly(degree: number, lambda = 0, train: LHouse[] = LTRAIN) {
  const z = (s: number) => (s - MX) / SX;
  const feats = (s: number) => Array.from({ length: degree + 1 }, (_, k) => z(s) ** k);
  const X = train.map((h) => feats(h.size)), y = train.map((h) => h.price), m = degree + 1;
  const M = Array.from({ length: m }, (_, i) => [...Array.from({ length: m }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && i > 0 ? lambda * train.length : 0)), X.reduce((s, r, k) => s + r[i] * y[k], 0)]);
  for (let c = 0; c < m; c++) {
    let p = c; for (let r2 = c + 1; r2 < m; r2++) if (Math.abs(M[r2][c]) > Math.abs(M[p][c])) p = r2;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r2 = 0; r2 < m; r2++) if (r2 !== c) { const f = M[r2][c] / M[c][c]; for (let k = c; k <= m; k++) M[r2][k] -= f * M[c][k]; }
  }
  const th = M.map((row, i) => row[m] / row[i]);
  const f = (s: number) => feats(s).reduce((a, v, k) => a + v * th[k], 0);
  const rm = (hs: LHouse[]) => Math.sqrt(hs.reduce((s, h) => s + (f(h.size) - h.price) ** 2, 0) / hs.length);
  return { f, trainRmse: rm(train), valRmse: rm(LVAL), rmse: rm };
}

/** generalization numbers: error vs degree, ridge on degree 8, 4-fold CV of the straight line on the 16 training houses */
export const DEGREES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
export const DEG_CURVE = DEGREES.map((d) => { const p = lpoly(d); return { d, train: p.trainRmse, val: p.valRmse }; });
export const LAMBDAS = [0, 0.01, 0.1, 1];
export const RIDGE8 = LAMBDAS.map((l) => { const p = lpoly(8, l); return { l, train: p.trainRmse, val: p.valRmse }; });
export const KFOLD = (() => {
  const k = 4, folds = Array.from({ length: k }, (_, f) => LTRAIN.filter((_, i) => i % k === f));
  const scores = folds.map((val, f) => { const tr = LTRAIN.filter((_, i) => i % k !== f); return lpoly(1, 0, tr).rmse(val); });
  return { k, folds: folds.map((fo) => fo.map((h) => h.id)), scores, mean: scores.reduce((a, b) => a + b, 0) / k };
})();
