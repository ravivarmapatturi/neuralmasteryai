/** Toy mechanics for the federated-learning companion: real FedAvg on a 2-parameter linear model. */
import { opsGauss, opsRng } from './OpsUtil.ts';

/* five hospitals/phones with different data (non-IID): different x ranges, slightly different true slopes, different sizes */
export const CLIENTS = [
  { n: 40, x0: 0, slope: 1.4 }, { n: 120, x0: 1, slope: 1.8 }, { n: 60, x0: 2, slope: 2.0 }, { n: 200, x0: 3, slope: 2.2 }, { n: 80, x0: 4, slope: 2.6 },
];
const g = opsGauss(opsRng(5));
const rr = opsRng(6);
/** x is centred (x0 + u − 2.5) so plain gradient descent is well conditioned */
export const DATA = CLIENTS.map((c) => Array.from({ length: c.n }, () => { const x = c.x0 + rr() - 2.5; return { x, y: c.slope * x + 0.5 + 0.2 * g() }; }));
const ALL = DATA.flat();

/** pooled least squares: the model you would get if all data were centralised */
export function pooled() {
  const n = ALL.length, sx = ALL.reduce((s, p) => s + p.x, 0), sy = ALL.reduce((s, p) => s + p.y, 0);
  const sxx = ALL.reduce((s, p) => s + p.x * p.x, 0), sxy = ALL.reduce((s, p) => s + p.x * p.y, 0);
  const w = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return { w, b: (sy - w * sx) / n };
}
export const mse = (w: number, b: number, pts = ALL) => pts.reduce((s, p) => s + (w * p.x + b - p.y) ** 2, 0) / pts.length;

function localTrain(w: number, b: number, pts: { x: number; y: number }[], steps: number, lr: number) {
  for (let s = 0; s < steps; s++) {
    let gw = 0, gb = 0;
    for (const p of pts) { const e = w * p.x + b - p.y; gw += e * p.x; gb += e; }
    w -= (lr * 2 * gw) / pts.length; b -= (lr * 2 * gb) / pts.length;
  }
  return { w, b };
}
/** FedAvg: each round every client trains `local` GD steps from the global model; the server averages, weighted by n_k */
export function fedAvg(local: number, rounds = 30, lr = 0.05) {
  let w = 0, b = 0;
  const N = ALL.length;
  const hist = [{ w, b, loss: mse(w, b), locals: CLIENTS.map(() => ({ w, b })) }];
  for (let r = 0; r < rounds; r++) {
    const locals = DATA.map((pts) => localTrain(w, b, pts, local, lr));
    w = locals.reduce((s, l, k) => s + (CLIENTS[k].n / N) * l.w, 0);
    b = locals.reduce((s, l, k) => s + (CLIENTS[k].n / N) * l.b, 0);
    hist.push({ w, b, loss: mse(w, b), locals });
  }
  return hist;
}

/* secure aggregation: pairwise masks m_ij added by i and subtracted by j cancel in the sum */
export const UPDATES = [0.82, -0.31, 0.47];
export function secureAgg(seed = 99) {
  const r = opsRng(seed);
  const n = UPDATES.length;
  const mask: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) mask[i][j] = Math.round((r() * 200 - 100) * 100) / 100;
  const masked = UPDATES.map((u, i) => u + mask[i].reduce((s, m) => s + m, 0) - mask.reduce((s, row) => s + row[i], 0));
  return { mask, masked, sum: masked.reduce((s, v) => s + v, 0), trueSum: UPDATES.reduce((s, v) => s + v, 0) };
}
