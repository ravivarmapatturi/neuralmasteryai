import { randn, rng, type P2 } from './ml2Common';
import { eigSym } from './gmmMath';

/** 2-D correlated cloud, centred. */
const r = rng(55);
const raw: P2[] = Array.from({ length: 60 }, () => { const a = randn(r) * 1.4, b = randn(r) * 0.45; return [a * Math.cos(0.5) - b * Math.sin(0.5), a * Math.sin(0.5) + b * Math.cos(0.5)]; });
const m0 = raw.reduce((s, p) => s + p[0], 0) / raw.length, m1 = raw.reduce((s, p) => s + p[1], 0) / raw.length;
export const PX: P2[] = raw.map((p) => [p[0] - m0, p[1] - m1]);
export const varAlong = (th: number) => PX.reduce((s, p) => s + (p[0] * Math.cos(th) + p[1] * Math.sin(th)) ** 2, 0) / (PX.length - 1);
const C = [[0, 0], [0, 0]];
PX.forEach((p) => { C[0][0] += p[0] * p[0]; C[0][1] += p[0] * p[1]; C[1][1] += p[1] * p[1]; });
C[1][0] = C[0][1];
const n1 = PX.length - 1;
export const COV = C.map((row) => row.map((v) => v / n1));
const E = eigSym(COV);
/** eigenvalues descending */
export const LAM = [E.vals[1], E.vals[0]];
export const U1: P2 = [E.vecs[1][0], E.vecs[1][1]];
export const U2: P2 = [E.vecs[0][0], E.vecs[0][1]];
export const TH1 = Math.atan2(U1[1], U1[0]);
export const TOTAL = COV[0][0] + COV[1][1];
/** mean squared reconstruction error when keeping only direction th */
export const reconErr = (th: number) => PX.reduce((s, p) => { const c = p[0] * Math.cos(th) + p[1] * Math.sin(th); return s + (p[0] - c * Math.cos(th)) ** 2 + (p[1] - c * Math.sin(th)) ** 2; }, 0) / n1;

/** 6 features from 2 hidden factors + noise; feature 6 is in different units (×100). */
const r2 = rng(91);
const LOAD = [[1, 0.2], [0.9, 0.1], [0.8, -0.3], [0.1, 1], [-0.2, 0.9], [0.3, 0.7]];
export const FEAT = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6 (×100)'];
const Z = Array.from({ length: 200 }, () => [randn(r2), randn(r2)]);
const X6 = Z.map((z) => LOAD.map((l, j) => (l[0] * z[0] + l[1] * z[1] + 0.3 * randn(r2)) * (j === 5 ? 100 : 1)));
function covEig(X: number[][], standardize: boolean) {
  const d = X[0].length, n = X.length;
  const mu = Array.from({ length: d }, (_, j) => X.reduce((s, x) => s + x[j], 0) / n);
  const sd = Array.from({ length: d }, (_, j) => Math.sqrt(X.reduce((s, x) => s + (x[j] - mu[j]) ** 2, 0) / (n - 1)));
  const Xc = X.map((x) => x.map((v, j) => (v - mu[j]) / (standardize ? sd[j] : 1)));
  const S = Array.from({ length: d }, (_, a) => Array.from({ length: d }, (__, b) => Xc.reduce((s, x) => s + x[a] * x[b], 0) / (n - 1)));
  const e = eigSym(S); const vals = [...e.vals].reverse(); const tot = vals.reduce((a, b) => a + b, 0);
  const pc1 = e.vecs[d - 1];
  return { ratio: vals.map((v) => v / tot), cum: vals.map((_, i) => vals.slice(0, i + 1).reduce((a, b) => a + b, 0) / tot), pc1: pc1.map((v) => Math.abs(v)) };
}
export const SCREE = { raw: covEig(X6, false), std: covEig(X6, true) };
