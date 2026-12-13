/**
 * Time series running example: the agency's monthly new listings over 6 years (72 months): rising trend, a yearly
 * season (busy spring, quiet winter) and noise. Train on the first 60 months, forecast the last 12. Seeded.
 */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const r = rng(41);
const g = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
export const MONTHS = 72, TRAIN_N = 60, H = 12;
export const SERIES = Array.from({ length: MONTHS }, (_, t) => Math.round(120 + 1.2 * t + 25 * Math.sin((2 * Math.PI * (t - 1)) / 12) + 6 * g()));
export const TRAIN = SERIES.slice(0, TRAIN_N), TEST = SERIES.slice(TRAIN_N);
const mae = (f: number[]) => f.reduce((s, v, i) => s + Math.abs(v - TEST[i]), 0) / H;

export type Method = 'naive' | 'snaive' | 'ma' | 'hw' | 'reg';
export const METHOD_NAME: Record<Method, string> = { naive: 'naive', snaive: 'seasonal naive', ma: 'moving average', hw: 'Holt-Winters', reg: 'trend + season regression' };
const last = TRAIN[TRAIN_N - 1];
const naive = new Array(H).fill(last);
const snaive = Array.from({ length: H }, (_, h) => TRAIN[TRAIN_N - 12 + h]);
const ma = new Array(H).fill(TRAIN.slice(-12).reduce((a, b) => a + b, 0) / 12);
/** additive Holt-Winters: level, trend, 12 seasonal terms, fixed smoothing weights */
function holtWinters(a = 0.3, b = 0.05, gm = 0.3) {
  let L = TRAIN.slice(0, 12).reduce((s, v) => s + v, 0) / 12;
  let T = (TRAIN.slice(12, 24).reduce((s, v) => s + v, 0) - TRAIN.slice(0, 12).reduce((s, v) => s + v, 0)) / 144;
  const S = TRAIN.slice(0, 12).map((v) => v - L);
  const fit: number[] = [];
  for (let t = 0; t < TRAIN_N; t++) {
    const y = TRAIN[t], s = S[t % 12];
    fit.push(L + T + s);
    const L0 = L; L = a * (y - s) + (1 - a) * (L + T); T = b * (L - L0) + (1 - b) * T; S[t % 12] = gm * (y - L) + (1 - gm) * s;
  }
  return Array.from({ length: H }, (_, h) => L + (h + 1) * T + S[(TRAIN_N + h) % 12]);
}
/** fitted weights: [intercept, slope per month, then 11 month effects relative to January] */
export const REG_W: number[] = [];
/** least squares: y = c + d·t + Σ month dummies */
function regression() {
  const X = TRAIN.map((_, t) => [1, t, ...Array.from({ length: 11 }, (_, m) => (t % 12 === m + 1 ? 1 : 0))]);
  const p = X[0].length, A = Array.from({ length: p }, () => new Array(p + 1).fill(0));
  X.forEach((x, i) => { for (let j = 0; j < p; j++) { for (let k = 0; k < p; k++) A[j][k] += x[j] * x[k]; A[j][p] += x[j] * TRAIN[i]; } });
  for (let c = 0; c < p; c++) { let q = c; for (let rr = c + 1; rr < p; rr++) if (Math.abs(A[rr][c]) > Math.abs(A[q][c])) q = rr; [A[c], A[q]] = [A[q], A[c]]; for (let rr = 0; rr < p; rr++) if (rr !== c) { const f = A[rr][c] / A[c][c]; for (let k = c; k <= p; k++) A[rr][k] -= f * A[c][k]; } }
  const w = A.map((row, i) => row[p] / row[i]);
  REG_W.push(...w);
  return Array.from({ length: H }, (_, h) => { const t = TRAIN_N + h, x = [1, t, ...Array.from({ length: 11 }, (_, m) => (t % 12 === m + 1 ? 1 : 0))]; return x.reduce((s, v, j) => s + v * w[j], 0); });
}
export const FORECASTS: Record<Method, number[]> = { naive, snaive, ma, hw: holtWinters(), reg: regression() };
export const MAE: Record<Method, number> = Object.fromEntries(Object.entries(FORECASTS).map(([k, f]) => [k, mae(f)])) as Record<Method, number>;
export const METHODS: Method[] = ['naive', 'snaive', 'ma', 'hw', 'reg'];

export const LEAK_IDX: number[] = [];
/** leakage demo: a random split lets the model peek at the future; compare the error it reports with the honest time split */
export const LEAK = (() => {
  const rr = rng(9), idx = SERIES.map((_, i) => i).sort(() => rr() - 0.5), testIdx = new Set(idx.slice(0, 12));
  // "model": average of the two neighbouring months that are in the training set (interpolation)
  const pred = (i: number) => { let lo = i - 1, hi = i + 1; while (lo >= 0 && testIdx.has(lo)) lo--; while (hi < MONTHS && testIdx.has(hi)) hi++; const vals = [lo >= 0 ? SERIES[lo] : null, hi < MONTHS ? SERIES[hi] : null].filter((v): v is number => v !== null); return vals.reduce((a, b) => a + b, 0) / vals.length; };
  LEAK_IDX.push(...testIdx);
  const random = [...testIdx].reduce((s, i) => s + Math.abs(pred(i) - SERIES[i]), 0) / 12;
  return { random, honest: MAE.naive };
})();
