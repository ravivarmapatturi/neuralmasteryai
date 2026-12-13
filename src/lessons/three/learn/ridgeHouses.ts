/**
 * Ridge regression on the running house example: price from size and bedrooms, two features that move together.
 * Features are standardized with training statistics; ridge is solved exactly (2×2 normal equations + λI).
 * Bootstrap refits show how unstable the weights are without the penalty. Every number in the lesson comes from here.
 */
import { TRAIN, VAL, type House } from './housePrices';

const mean = (f: (h: House) => number, hs = TRAIN) => hs.reduce((s, h) => s + f(h), 0) / hs.length;
const MS = mean((h) => h.size), MB = mean((h) => h.beds), MY = mean((h) => h.price);
const SS = Math.sqrt(mean((h) => (h.size - MS) ** 2)), SB = Math.sqrt(mean((h) => (h.beds - MB) ** 2));
const z = (h: House): [number, number] => [(h.size - MS) / SS, (h.beds - MB) / SB];
export const CORR = mean((h) => z(h)[0] * z(h)[1]);

/** ridge weights (on standardized features, price in ₹ lakh per 1 standard deviation) */
export function ridge(hs: House[], lam: number): [number, number] | null {
  const my = mean((h) => h.price, hs);
  const A = [[lam, 0], [0, lam]], b = [0, 0];
  for (const h of hs) { const x = z(h), y = h.price - my; for (let i = 0; i < 2; i++) { b[i] += x[i] * y; for (let j = 0; j < 2; j++) A[i][j] += x[i] * x[j]; } }
  const d = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  if (Math.abs(d) < 1e-9) return null;
  return [(b[0] * A[1][1] - b[1] * A[0][1]) / d, (A[0][0] * b[1] - A[1][0] * b[0]) / d];
}
const rmse = (w: [number, number], hs: House[]) => Math.sqrt(hs.reduce((s, h) => { const x = z(h); return s + (MY + w[0] * x[0] + w[1] * x[1] - h.price) ** 2; }, 0) / hs.length);

export const LAMBDAS = [0, 1, 3, 10] as const;
export const FITS = LAMBDAS.map((lam) => { const w = ridge(TRAIN, lam)!; return { lam, w, train: rmse(w, TRAIN), val: rmse(w, VAL) }; });
/** weight path as λ grows from 0 to 100 */
export const PATH = Array.from({ length: 61 }, (_, i) => { const lam = i === 0 ? 0 : 10 ** (((i - 1) / 59) * 2); return { lam, w: ridge(TRAIN, lam)! }; });

/** 200 bootstrap refits per λ: how far the weights jump when the training houses change a little */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
export const BOOT = LAMBDAS.map((lam) => {
  const r = rng(7), ws: [number, number][] = [];
  for (let k = 0; k < 200; k++) { const w = ridge(Array.from({ length: TRAIN.length }, () => TRAIN[Math.floor(r() * TRAIN.length)]), lam); if (w) ws.push(w); }
  const sd = (i: 0 | 1) => { const m = ws.reduce((s, w) => s + w[i], 0) / ws.length; return Math.sqrt(ws.reduce((s, w) => s + (w[i] - m) ** 2, 0) / ws.length); };
  return { lam, ws, sdSize: sd(0), sdBeds: sd(1), minBeds: Math.min(...ws.map((w) => w[1])), negBeds: ws.filter((w) => w[1] < 0).length };
});
