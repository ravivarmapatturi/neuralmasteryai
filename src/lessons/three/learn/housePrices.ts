/**
 * The running example for the linear-regression lesson: 15 houses (size in m², bedrooms, price in ₹ lakh),
 * a fixed train / validation / test split, and every number the lesson shows (fits, errors, gradient descent).
 */
export interface House { id: number; size: number; beds: number; price: number }

export const HOUSES: House[] = [
  { id: 1, size: 55, beds: 1, price: 38 }, { id: 2, size: 70, beds: 2, price: 47 }, { id: 3, size: 82, beds: 2, price: 49 },
  { id: 4, size: 95, beds: 2, price: 58 }, { id: 5, size: 105, beds: 3, price: 63 }, { id: 6, size: 118, beds: 3, price: 64 },
  { id: 7, size: 125, beds: 3, price: 72 }, { id: 8, size: 140, beds: 3, price: 75 }, { id: 9, size: 150, beds: 4, price: 82 },
  { id: 10, size: 165, beds: 4, price: 86 }, { id: 11, size: 175, beds: 4, price: 95 }, { id: 12, size: 190, beds: 5, price: 97 },
  { id: 13, size: 62, beds: 1, price: 40 }, { id: 14, size: 132, beds: 3, price: 71 }, { id: 15, size: 182, beds: 4, price: 92 },
];

/** fixed random split: 9 train, 3 validation, 3 test (indices into HOUSES) */
export const SPLIT = { train: [0, 1, 3, 4, 6, 8, 9, 11, 12], val: [2, 7, 14], test: [5, 10, 13] } as const;
export type Part = keyof typeof SPLIT;
export const partOf = (i: number): Part => (SPLIT.train as readonly number[]).includes(i) ? 'train' : (SPLIT.val as readonly number[]).includes(i) ? 'val' : 'test';
const rows = (p: Part) => SPLIT[p].map((i) => HOUSES[i]);

/** least squares for price = w·size + b on the training houses */
function fit1(hs: House[]) {
  const n = hs.length, mx = hs.reduce((s, h) => s + h.size, 0) / n, my = hs.reduce((s, h) => s + h.price, 0) / n;
  const w = hs.reduce((s, h) => s + (h.size - mx) * (h.price - my), 0) / hs.reduce((s, h) => s + (h.size - mx) ** 2, 0);
  return { w, b: my - w * mx };
}
export const FIT = fit1(rows('train'));
export const predict = (h: House, w = FIT.w, b = FIT.b) => w * h.size + b;
export const mse = (hs: House[], w = FIT.w, b = FIT.b) => hs.reduce((s, h) => s + (predict(h, w, b) - h.price) ** 2, 0) / hs.length;
export const rmse = (hs: House[], w?: number, b?: number) => Math.sqrt(mse(hs, w, b));
export const ERR = { train: rmse(rows('train')), val: rmse(rows('val')), test: rmse(rows('test')) };
export const TRAIN = rows('train'), VAL = rows('val'), TEST = rows('test');

/** three hand-drawn guesses shown before learning, plus their training MSE */
export const GUESSES = [
  { w: 0.2, b: 40, name: 'too flat' },
  { w: 0.65, b: 5, name: 'too steep' },
  { w: FIT.w, b: FIT.b, name: 'best fit' },
].map((g) => ({ ...g, mse: mse(TRAIN, g.w, g.b) }));

/** batch gradient descent on MSE, size standardized with training mean/std; returns (w, b) in original units per step */
const SM = TRAIN.reduce((s, h) => s + h.size, 0) / TRAIN.length;
const SS = Math.sqrt(TRAIN.reduce((s, h) => s + (h.size - SM) ** 2, 0) / TRAIN.length);
export const SIZE_SCALE = { mean: SM, std: SS };
export function gd(lr: number, steps = 60) {
  let w = 0, b = 0; // in standardized units: price = w·z + b
  const hist: { w: number; b: number; mse: number }[] = [];
  for (let k = 0; k <= steps; k++) {
    const W = w / SS, B = b - (w * SM) / SS;
    hist.push({ w: W, b: B, mse: mse(TRAIN, W, B) });
    let gw = 0, gb = 0;
    for (const h of TRAIN) { const e = w * ((h.size - SM) / SS) + b - h.price; gw += e * ((h.size - SM) / SS); gb += e; }
    w -= (lr * 2 * gw) / TRAIN.length; b -= (lr * 2 * gb) / TRAIN.length;
  }
  return hist;
}
export const LRS = [0.02, 0.2, 1.05] as const;
export const GD_RUNS = LRS.map((lr) => ({ lr, hist: gd(lr) }));

/** two features (size, bedrooms): solve the 3×3 normal equations on the training houses */
function solve3(A: number[][], y: number[]) {
  const M = A.map((r, i) => [...r, y[i]]);
  for (let c = 0; c < 3; c++) {
    const p = M.slice(c).reduce((best, r, k) => (Math.abs(r[c]) > Math.abs(M[best][c]) ? c + k : best), c);
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[3] / r[i]);
}
const X = (h: House) => [1, h.size, h.beds];
const XtX = [0, 1, 2].map((i) => [0, 1, 2].map((j) => TRAIN.reduce((s, h) => s + X(h)[i] * X(h)[j], 0)));
const Xty = [0, 1, 2].map((i) => TRAIN.reduce((s, h) => s + X(h)[i] * h.price, 0));
const th = solve3(XtX, Xty);
export const FIT2 = { b: th[0], wSize: th[1], wBeds: th[2] };
const pred2 = (h: House) => FIT2.b + FIT2.wSize * h.size + FIT2.wBeds * h.beds;
const rmse2 = (hs: House[]) => Math.sqrt(hs.reduce((s, h) => s + (pred2(h) - h.price) ** 2, 0) / hs.length);
export const ERR2 = { train: rmse2(TRAIN), val: rmse2(VAL), test: rmse2(TEST) };

/** least-squares polynomial of a given degree in size (size scaled to about −1..1), fitted on the training houses */
const sx = (s: number) => (s - 122.5) / 67.5;
export function polyFit(d: number) {
  const n = d + 1, A = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  for (const h of TRAIN) { const ph = Array.from({ length: n }, (_, k) => sx(h.size) ** k); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += ph[i] * ph[j]; A[i][n] += ph[i] * h.price; } }
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
  }
  const w = A.map((r, i) => r[n] / r[i]);
  const f = (size: number) => w.reduce((s, c, k) => s + c * sx(size) ** k, 0);
  const err = (hs: House[]) => Math.sqrt(hs.reduce((s, h) => s + (f(h.size) - h.price) ** 2, 0) / hs.length);
  return { d, f, train: err(TRAIN), val: err(VAL) };
}
export const DEGREES = [0, 1, 3, 8] as const;
export const POLY = DEGREES.map(polyFit);
