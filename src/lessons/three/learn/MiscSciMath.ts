/** AI for science toys: a virtual screening funnel with a noisy surrogate, and a physics-informed fit of u' = −u. */
import { miscGauss, miscRng } from './MiscKit.ts';

/** 10,000 candidates, true activity z ~ N(0,1); real hits = top 1%. Surrogate score = ρ z + √(1−ρ²) ε.
 * Send the top 100 by score to the lab and count real hits. */
export function miscScreen(rho: number, n = 10000, budget = 100, seed = 4) {
  const r = miscRng(seed);
  const z = Array.from({ length: n }, () => miscGauss(r));
  const s = z.map((v) => rho * v + Math.sqrt(1 - rho * rho) * miscGauss(r));
  const cut = [...z].sort((a, b) => b - a)[Math.floor(n * 0.01) - 1];
  const idx = [...z.keys()].sort((a, b) => s[b] - s[a]).slice(0, budget);
  const found = idx.filter((i) => z[i] >= cut).length;
  const randomExpect = budget * 0.01;
  const sample = Array.from({ length: 300 }, (_, i) => ({ z: z[i], s: s[i], hit: z[i] >= cut }));
  const sCut = s[idx[idx.length - 1]];
  return { found, randomExpect, enrichment: found / randomExpect, sample, cut, sCut };
}

/** solve small symmetric system by Gaussian elimination */
function solve(A: number[][], b: number[]) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((row, i) => row[n] / row[i]);
}
/** u(x) = 1 + Σ a_k x^k (k = 1..4): the initial condition u(0) = 1 is built in */
export const miscPoly = (a: number[], x: number) => 1 + a.reduce((s, ak, k) => s + ak * x ** (k + 1), 0);
const K = 4;
/** physics loss: Σ (u' + u)² over 21 collocation points on [0, 2], no labelled data */
export function miscPinnFit() {
  const xs = Array.from({ length: 21 }, (_, i) => (2 * i) / 20);
  // residual r = u' + u = 1 + Σ a_k (k x^{k−1} + x^k): linear in a, so least squares is exact
  const rows = xs.map((x) => Array.from({ length: K }, (_, k) => (k + 1) * x ** k + x ** (k + 1)));
  const A = Array.from({ length: K }, (_, i) => Array.from({ length: K }, (_, j) => rows.reduce((s, r) => s + r[i] * r[j], 0)));
  const b = Array.from({ length: K }, (_, i) => -rows.reduce((s, r) => s + r[i], 0));
  return solve(A, b);
}
/** data-only fit: same polynomial fitted to 4 noisy measurements on [0, 0.6] (with a small ridge) */
export const MISC_DATA = [0.1, 0.25, 0.4, 0.6].map((x, i) => ({ x, y: Math.exp(-x) + [0.01, -0.015, 0.012, -0.01][i] }));
export function miscDataFit() {
  const rows = MISC_DATA.map((d) => Array.from({ length: K }, (_, k) => d.x ** (k + 1)));
  const A = Array.from({ length: K }, (_, i) => Array.from({ length: K }, (_, j) => rows.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? 1e-4 : 0)));
  const b = Array.from({ length: K }, (_, i) => rows.reduce((s, r, n) => s + r[i] * (MISC_DATA[n].y - 1), 0));
  return solve(A, b);
}
export const miscErrAt = (a: number[], x: number) => Math.abs(miscPoly(a, x) - Math.exp(-x));
