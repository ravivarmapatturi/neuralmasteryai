/**
 * Lasso on the running house example, with two useless extra columns (listing number, weekday listed) next to size
 * and bedrooms. Coordinate descent with soft-thresholding on train-standardized features. All lesson numbers come from here.
 */
import { HOUSES, SPLIT } from './housePrices';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const r = rng(13);
export const FEATS = ['size', 'bedrooms', 'listing no.', 'weekday listed'] as const;
export const ROWS = HOUSES.map((h) => ({ x: [h.size, h.beds, Math.floor(r() * 900) + 100, Math.floor(r() * 7)], y: h.price }));
const TR = SPLIT.train as readonly number[], VA = SPLIT.val as readonly number[];
const mu = [0, 1, 2, 3].map((k) => TR.reduce((a, i) => a + ROWS[i].x[k], 0) / TR.length);
const sd = [0, 1, 2, 3].map((k) => Math.sqrt(TR.reduce((a, i) => a + (ROWS[i].x[k] - mu[k]) ** 2, 0) / TR.length));
const MY = TR.reduce((a, i) => a + ROWS[i].y, 0) / TR.length;
const Z = (i: number) => ROWS[i].x.map((v, k) => (v - mu[k]) / sd[k]);
export const soft = (rho: number, lam: number) => Math.sign(rho) * Math.max(0, Math.abs(rho) - lam);

/** minimise (1/2n)·Σ(y − ŷ)² + λ·Σ|w| by coordinate descent */
export function lasso(lam: number) {
  const w = [0, 0, 0, 0];
  for (let it = 0; it < 400; it++) for (let j = 0; j < 4; j++) {
    let rho = 0;
    for (const i of TR) { const z = Z(i); let p = MY; for (let k = 0; k < 4; k++) if (k !== j) p += w[k] * z[k]; rho += z[j] * (ROWS[i].y - p); }
    w[j] = soft(rho / TR.length, lam);
  }
  return w;
}
const rmse = (w: number[], ids: readonly number[]) => Math.sqrt(ids.reduce((a, i) => { const z = Z(i); return a + (MY + w.reduce((b, c, k) => b + c * z[k], 0) - ROWS[i].y) ** 2; }, 0) / ids.length);
export const LAMS = [0, 0.5, 2, 8] as const;
export const FITS = LAMS.map((lam) => { const w = lasso(lam); return { lam, w, train: rmse(w, TR), val: rmse(w, VA), kept: w.filter((v) => Math.abs(v) > 1e-9).length }; });
export const PATH = Array.from({ length: 49 }, (_, i) => { const lam = i * 0.25; return { lam, w: lasso(lam) }; });
