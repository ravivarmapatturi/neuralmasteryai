import { randn, rng, type P2 } from './ml2Common';
import { eigSym } from './gmmMath';

/* ---------- ICA: two sources, mixed, whitened, rotated ---------- */
export const T = 160;
export const SRC: P2[] = Array.from({ length: T }, (_, i) => [Math.sin(i * 0.21), ((i * 0.07) % 1) * 2 - 1]);
export const A_MIX = [[1.0, 0.6], [0.5, 1.0]];
export const MIXED: P2[] = SRC.map((s) => [A_MIX[0][0] * s[0] + A_MIX[0][1] * s[1], A_MIX[1][0] * s[0] + A_MIX[1][1] * s[1]]);
const mean = (X: P2[]) => [X.reduce((s, p) => s + p[0], 0) / X.length, X.reduce((s, p) => s + p[1], 0) / X.length];
const mu = mean(MIXED);
const Xc = MIXED.map((p): P2 => [p[0] - mu[0], p[1] - mu[1]]);
const C = [[0, 0], [0, 0]];
Xc.forEach((p) => { C[0][0] += p[0] * p[0] / T; C[0][1] += p[0] * p[1] / T; C[1][1] += p[1] * p[1] / T; });
C[1][0] = C[0][1];
const E = eigSym(C);
/** whitening: z = D^{-1/2} E^T x */
export const WHITE: P2[] = Xc.map((p) => [0, 1].map((k) => (E.vecs[k][0] * p[0] + E.vecs[k][1] * p[1]) / Math.sqrt(E.vals[k])) as P2);
const kurt = (v: number[]) => { const m = v.reduce((a, b) => a + b, 0) / v.length; const s2 = v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length; return v.reduce((a, b) => a + (b - m) ** 4, 0) / v.length / (s2 * s2) - 3; };
export const rot = (th: number) => WHITE.map((z): P2 => [Math.cos(th) * z[0] + Math.sin(th) * z[1], -Math.sin(th) * z[0] + Math.cos(th) * z[1]]);
/** non-Gaussianity score: sum of |excess kurtosis| of the two outputs */
export const nonGauss = (th: number) => { const R = rot(th); return Math.abs(kurt(R.map((p) => p[0]))) + Math.abs(kurt(R.map((p) => p[1]))); };
export const ANGLES = Array.from({ length: 91 }, (_, i) => (i / 90) * (Math.PI / 2));
export const BEST_TH = ANGLES.reduce((b, a) => (nonGauss(a) > nonGauss(b) ? a : b));
export const RECOVERED = rot(BEST_TH);
const corr = (a: number[], b: number[]) => { const ma = a.reduce((x, y) => x + y, 0) / a.length, mb = b.reduce((x, y) => x + y, 0) / b.length; let s = 0, sa = 0, sb = 0; a.forEach((v, i) => { s += (v - ma) * (b[i] - mb); sa += (v - ma) ** 2; sb += (b[i] - mb) ** 2; }); return s / Math.sqrt(sa * sb); };
/** best |correlation| of each true source with either recovered output */
export const ICA_CORR = [0, 1].map((k) => Math.max(...[0, 1].map((j) => Math.abs(corr(SRC.map((p) => p[k]), RECOVERED.map((p) => p[j]))))));
export const MIX_CORR = [0, 1].map((k) => Math.max(...[0, 1].map((j) => Math.abs(corr(SRC.map((p) => p[k]), MIXED.map((p) => p[j]))))));
export const KURT_SRC = [kurt(SRC.map((p) => p[0])), kurt(SRC.map((p) => p[1]))];

/* ---------- t-SNE on 4 clusters in 10-D ---------- */
const r = rng(202);
const D = 10;
const CENT = [0, 1, 2, 3].map((k) => Array.from({ length: D }, (_, j) => (k === 1 ? 2 : k === 2 ? 12 : k === 3 ? 13 : 0) * (j === 0 ? 1 : 0) + (k === 3 ? 3 * (j === 1 ? 1 : 0) : 0)));
export const HY: number[] = [];
export const HX: number[][] = [];
CENT.forEach((c, k) => { for (let i = 0; i < 15; i++) { HX.push(c.map((v) => v + 0.6 * randn(r))); HY.push(k); } });
const N = HX.length;
const sq = (a: number[], b: number[]) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);
const DIST = HX.map((a) => HX.map((b) => sq(a, b)));
function affinities(perp: number) {
  const P = HX.map(() => new Array(N).fill(0));
  for (let i = 0; i < N; i++) {
    let lo = 1e-4, hi = 1e4, beta = 1;
    for (let it = 0; it < 60; it++) {
      const row = DIST[i].map((d, j) => (j === i ? 0 : Math.exp(-d * beta)));
      const s = row.reduce((a, b) => a + b, 0) || 1e-12;
      const H = -row.reduce((a, p) => (p > 0 ? a + (p / s) * Math.log(p / s) : a), 0);
      if (H > Math.log(perp)) { lo = beta; beta = hi > 9e3 ? beta * 2 : (beta + hi) / 2; } else { hi = beta; beta = (beta + lo) / 2; }
      P[i] = row.map((p) => p / s);
    }
  }
  return P.map((row, i) => row.map((v, j) => (v + P[j][i]) / (2 * N)));
}
export type Emb = P2[];
export function tsne(perp: number, iters = 400, seed = 3): Emb[] {
  const P = affinities(perp); const rr = rng(seed);
  let Y: P2[] = HX.map(() => [randn(rr) * 1e-2, randn(rr) * 1e-2]);
  let V: P2[] = Y.map(() => [0, 0]); const out: Emb[] = [Y];
  for (let t = 0; t < iters; t++) {
    const ex = t < 100 ? 12 : 1; const mom = t < 100 ? 0.5 : 0.8;
    const num = Y.map((a) => Y.map((b) => 1 / (1 + (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2)));
    let Z = 0; num.forEach((row, i) => row.forEach((v, j) => { if (i !== j) Z += v; }));
    const G: P2[] = Y.map((a, i) => { let gx = 0, gy = 0; Y.forEach((b, j) => { if (i === j) return; const m = (ex * P[i][j] - num[i][j] / Z) * num[i][j]; gx += 4 * m * (a[0] - b[0]); gy += 4 * m * (a[1] - b[1]); }); return [gx, gy]; });
    V = V.map((v, i) => [mom * v[0] - 100 * G[i][0], mom * v[1] - 100 * G[i][1]]);
    Y = Y.map((y, i) => [y[0] + V[i][0], y[1] + V[i][1]]);
    if ((t + 1) % 20 === 0) out.push(Y.map((p) => [...p] as P2));
  }
  return out;
}
export const PERPS = [3, 10, 30];
export const RUNS = PERPS.map((p) => tsne(p));
/** PCA of the same 10-D data for comparison */
const mu10 = Array.from({ length: D }, (_, j) => HX.reduce((s, x) => s + x[j], 0) / N);
const Xc10 = HX.map((x) => x.map((v, j) => v - mu10[j]));
const C10 = Array.from({ length: D }, (_, a) => Array.from({ length: D }, (__, b) => Xc10.reduce((s, x) => s + x[a] * x[b], 0) / (N - 1)));
const E10 = eigSym(C10);
export const PCA2: P2[] = Xc10.map((x) => [E10.vecs[D - 1].reduce((s, v, j) => s + v * x[j], 0), E10.vecs[D - 2].reduce((s, v, j) => s + v * x[j], 0)]);
/** distance between cluster centres: original 10-D vs an embedding */
export function centreGaps(Y: P2[] | number[][]) {
  const cen = [0, 1, 2, 3].map((k) => { const m = Y.filter((_, i) => HY[i] === k); return m[0].map((_, j) => m.reduce((s, p) => s + p[j], 0) / m.length); });
  const d = (a: number, b: number) => Math.sqrt(sq(cen[a], cen[b]));
  return { near: d(0, 1), far: d(0, 2), ratio: d(0, 2) / d(0, 1) };
}
export const GAPS = { orig: centreGaps(HX), pca: centreGaps(PCA2), tsne: centreGaps(RUNS[2].at(-1)!) };
