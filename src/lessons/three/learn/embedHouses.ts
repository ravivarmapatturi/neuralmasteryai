/**
 * The neighbourhood houses with 6 features (size, price/m², bedrooms, age, km to centre, garden m²), standardized.
 * Two ways to draw them in 2-D: PCA (top-2 principal components) and a real t-SNE run. Seeded; computed on load.
 */
import { PTS } from './clusterHouses';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const r = rng(31);
const g = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
const EXTRA = [ // per neighbourhood: age (years), km to centre, garden m²
  { age: 85, km: 1.5, garden: 10 }, { age: 25, km: 12, garden: 180 }, { age: 6, km: 5, garden: 0 },
];
export const FEATS = ['size', 'price/m²', 'bedrooms', 'age', 'km to centre', 'garden'];
const RAW = PTS.map((p) => { const e = EXTRA[p.area]; return [p.size, p.ppm, Math.max(1, Math.round(p.size / 35 + 0.5 * g())), e.age + 12 * g(), Math.max(0.2, e.km + 2.5 * g()), Math.max(0, e.garden + 60 * g())]; });
const D = 6, N = RAW.length;
const mu = Array.from({ length: D }, (_, k) => RAW.reduce((s, x) => s + x[k], 0) / N);
const sd = Array.from({ length: D }, (_, k) => Math.sqrt(RAW.reduce((s, x) => s + (x[k] - mu[k]) ** 2, 0) / N));
export const X6 = RAW.map((x) => x.map((v, k) => (v - mu[k]) / sd[k]));
export const AREA = PTS.map((p) => p.area);

/* PCA to 2-D via power iteration on the 6×6 covariance */
const cov = Array.from({ length: D }, (_, i) => Array.from({ length: D }, (_, j) => X6.reduce((s, x) => s + x[i] * x[j], 0) / N));
function topEig(M: number[][], avoid?: number[]) {
  let v = Array.from({ length: D }, (_, i) => 1 / Math.sqrt(D) + i * 0.01);
  for (let it = 0; it < 300; it++) {
    let w = M.map((row) => row.reduce((s, m, j) => s + m * v[j], 0));
    if (avoid) { const d = w.reduce((s, x, i) => s + x * avoid[i], 0); w = w.map((x, i) => x - d * avoid[i]); }
    const n = Math.hypot(...w); v = w.map((x) => x / n);
  }
  return { v, l: v.reduce((s, x, i) => s + x * M[i].reduce((a, m, j) => a + m * v[j], 0), 0) };
}
const e1 = topEig(cov), e2 = topEig(cov, e1.v);
export const PCA_EXPLAINED = (e1.l + e2.l) / cov.reduce((s, row, i) => s + row[i], 0);
export const PCA2 = X6.map((x) => [x.reduce((s, v, i) => s + v * e1.v[i], 0), x.reduce((s, v, i) => s + v * e2.v[i], 0)] as [number, number]);

/* exact t-SNE (small n): Gaussian affinities with per-point σ from perplexity, Student-t in 2-D, gradient descent with early exaggeration */
export function tsne(perplexity: number, iters = 400, seed = 7) {
  const d2 = X6.map((a) => X6.map((b) => a.reduce((s, v, k) => s + (v - b[k]) ** 2, 0)));
  const P = Array.from({ length: N }, () => new Array(N).fill(0));
  for (let i = 0; i < N; i++) {
    let lo = 1e-4, hi = 1e4, beta = 1;
    for (let it = 0; it < 50; it++) {
      let sum = 0, H = 0; const row = d2[i].map((d, j) => (j === i ? 0 : Math.exp(-d * beta)));
      sum = row.reduce((a, b) => a + b, 0) || 1e-12;
      for (let j = 0; j < N; j++) { const p = row[j] / sum; if (p > 1e-12) H -= p * Math.log(p); }
      if (H > Math.log(perplexity)) lo = beta; else hi = beta;
      beta = hi >= 1e4 ? beta * 2 : (lo + hi) / 2;
      if (it === 49 || Math.abs(H - Math.log(perplexity)) < 1e-4) { for (let j = 0; j < N; j++) P[i][j] = row[j] / sum; break; }
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) { const v = (P[i][j] + P[j][i]) / (2 * N); P[i][j] = v; P[j][i] = v; }
  const rr = rng(seed); const Y = Array.from({ length: N }, () => [(rr() - 0.5) * 1e-2, (rr() - 0.5) * 1e-2]);
  const vel = Array.from({ length: N }, () => [0, 0]);
  const snaps: [number, number][][] = [];
  for (let it = 0; it < iters; it++) {
    const ex = it < 80 ? 12 : 1, mom = it < 80 ? 0.5 : 0.8;
    let Z = 0; const W = Array.from({ length: N }, () => new Array(N).fill(0));
    for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) { const w = 1 / (1 + (Y[i][0] - Y[j][0]) ** 2 + (Y[i][1] - Y[j][1]) ** 2); W[i][j] = w; W[j][i] = w; Z += 2 * w; }
    for (let i = 0; i < N; i++) {
      let gx = 0, gy = 0;
      for (let j = 0; j < N; j++) { if (i === j) continue; const m = (ex * P[i][j] - W[i][j] / Z) * W[i][j]; gx += 4 * m * (Y[i][0] - Y[j][0]); gy += 4 * m * (Y[i][1] - Y[j][1]); }
      vel[i][0] = mom * vel[i][0] - 100 * gx; vel[i][1] = mom * vel[i][1] - 100 * gy;
    }
    for (let i = 0; i < N; i++) { Y[i][0] += vel[i][0]; Y[i][1] += vel[i][1]; }
    if (it % 40 === 39) snaps.push(Y.map((y) => [y[0], y[1]] as [number, number]));
  }
  return { perplexity, Y: Y.map((y) => [y[0], y[1]] as [number, number]), snaps };
}
/** share of each point's 5 nearest neighbours (in a 2-D picture) that are from its own neighbourhood */
export function knnAgree(Y: [number, number][], k = 5) {
  let ok = 0;
  for (let i = 0; i < N; i++) { const nn = Y.map((y, j) => ({ j, d: (y[0] - Y[i][0]) ** 2 + (y[1] - Y[i][1]) ** 2 })).filter((o) => o.j !== i).sort((a, b) => a.d - b.d).slice(0, k); ok += nn.filter((o) => AREA[o.j] === AREA[i]).length; }
  return ok / (N * k);
}
