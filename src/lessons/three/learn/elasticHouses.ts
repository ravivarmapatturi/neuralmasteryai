/**
 * Elastic net on the houses: size in m², the same size in ft² (a near-duplicate), bedrooms, and two useless columns.
 * Coordinate descent on train-standardized features with the elastic-net update. All lesson numbers come from here.
 */
import { HOUSES, SPLIT } from './housePrices';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const r = rng(13);
export const FEATS = ['size m²', 'size ft²', 'bedrooms', 'listing no.', 'weekday'] as const;
export const ROWS = HOUSES.map((h) => { const a = Math.floor(r() * 900) + 100, b = Math.floor(r() * 7); return { x: [h.size, Math.round(h.size * 10.76 + (r() - 0.5) * 200), h.beds, a, b], y: h.price }; });
const P = FEATS.length, TR = SPLIT.train as readonly number[], VA = SPLIT.val as readonly number[];
const mu = FEATS.map((_, k) => TR.reduce((a, i) => a + ROWS[i].x[k], 0) / TR.length);
const sd = FEATS.map((_, k) => Math.sqrt(TR.reduce((a, i) => a + (ROWS[i].x[k] - mu[k]) ** 2, 0) / TR.length));
const MY = TR.reduce((a, i) => a + ROWS[i].y, 0) / TR.length;
const Z = (i: number) => ROWS[i].x.map((v, k) => (v - mu[k]) / sd[k]);
export const CORR_SIZE = TR.reduce((a, i) => a + Z(i)[0] * Z(i)[1], 0) / TR.length;

/** minimise (1/2n)Σ(y − ŷ)² + λ[α Σ|w| + (1 − α)/2 Σ w²] */
export function elastic(lam: number, alpha: number) {
  const w = new Array(P).fill(0);
  for (let it = 0; it < 1500; it++) for (let j = 0; j < P; j++) {
    let rho = 0;
    for (const i of TR) { const z = Z(i); let p = MY; for (let k = 0; k < P; k++) if (k !== j) p += w[k] * z[k]; rho += z[j] * (ROWS[i].y - p); }
    rho /= TR.length;
    w[j] = (Math.sign(rho) * Math.max(0, Math.abs(rho) - lam * alpha)) / (1 + lam * (1 - alpha));
  }
  return w;
}
const rmse = (w: number[], ids: readonly number[]) => Math.sqrt(ids.reduce((a, i) => { const z = Z(i); return a + (MY + w.reduce((b, c, k) => b + c * z[k], 0) - ROWS[i].y) ** 2; }, 0) / ids.length);
export const LAM = 0.3;
export const ALPHAS = [1, 0.9, 0.5, 0] as const;
export const FITS = ALPHAS.map((alpha) => { const w = elastic(LAM, alpha); return { alpha, w, train: rmse(w, TR), val: rmse(w, VA), zeros: w.filter((v) => Math.abs(v) < 1e-9).length }; });
