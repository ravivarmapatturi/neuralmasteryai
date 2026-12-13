/**
 * Anomaly detection on the neighbourhood houses + 6 odd properties (dbscanHouses.ts). Three real detectors, each giving
 * every house an "oddness" score: per-feature z-score, distance to the 5th nearest neighbour, and an Isolation Forest.
 * The 6 odd properties are known only for checking.
 */
import { toZ } from './clusterHouses';
import { DPTS } from './dbscanHouses';

const Z = DPTS.map((p) => toZ(p.size, p.ppm));
export const IS_ODD = DPTS.map((p) => p.area === -1);
const N = Z.length;

/** 1. z-score: the most extreme single feature, in standard deviations */
export const ZSCORE = Z.map((z) => Math.max(Math.abs(z[0]), Math.abs(z[1])));
/** 2. k-NN distance: how far you must go to find 5 neighbours */
export const KNN = Z.map((a, i) => Z.map((b, j) => (i === j ? Infinity : Math.hypot(a[0] - b[0], a[1] - b[1]))).sort((x, y) => x - y)[4]);
/** 3. Isolation Forest: random axis-aligned cuts; anomalies get isolated in few cuts */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
type T = { f: number; th: number; l: T; r: T } | { size: number };
const cF = (n: number) => (n <= 1 ? 0 : 2 * (Math.log(n - 1) + 0.5772156649) - (2 * (n - 1)) / n);
function build(idx: number[], depth: number, maxD: number, r: () => number): T {
  if (idx.length <= 1 || depth >= maxD) return { size: idx.length };
  const f = r() < 0.5 ? 0 : 1, vals = idx.map((i) => Z[i][f]), lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 1e-9) return { size: idx.length };
  const th = lo + r() * (hi - lo);
  return { f, th, l: build(idx.filter((i) => Z[i][f] < th), depth + 1, maxD, r), r: build(idx.filter((i) => Z[i][f] >= th), depth + 1, maxD, r) };
}
const pathLen = (x: number[], t: T, d = 0): number => ('size' in t ? d + cF(t.size) : pathLen(x, x[t.f] < t.th ? t.l : t.r, d + 1));
export const N_TREES = 100, SUB = 64;
const r = rng(5);
const FOREST = Array.from({ length: N_TREES }, () => { const idx = Array.from({ length: SUB }, () => Math.floor(r() * N)); return build(idx, 0, Math.ceil(Math.log2(SUB)), r); });
export const AVG_PATH = Z.map((z) => FOREST.reduce((s, t) => s + pathLen(z, t), 0) / N_TREES);
export const IFOREST = AVG_PATH.map((h) => 2 ** (-h / cF(SUB)));
/** a single tree to animate: one whose path lengths for the two demo houses are close to their forest averages */
export const DEMO_ODD = DPTS.findIndex((p) => p.area === -1 && p.size === 220), DEMO_NORMAL = 20;

export type Method = 'z' | 'knn' | 'iforest';
export const SCORES: Record<Method, number[]> = { z: ZSCORE, knn: KNN, iforest: IFOREST };
export const METHOD_NAME: Record<Method, string> = { z: 'z-score', knn: 'k-NN distance', iforest: 'Isolation Forest' };
export function evaluate(m: Method) {
  const s = SCORES[m], order = s.map((_, i) => i).sort((a, b) => s[b] - s[a]);
  const top6 = order.slice(0, 6).filter((i) => IS_ODD[i]).length;
  let auc = 0; const pos = s.filter((_, i) => IS_ODD[i]), neg = s.filter((_, i) => !IS_ODD[i]);
  for (const p of pos) for (const q of neg) auc += p > q ? 1 : p === q ? 0.5 : 0;
  return { m, top6, auc: auc / (pos.length * neg.length), order };
}
export const EVALS = (['z', 'knn', 'iforest'] as Method[]).map(evaluate);
export { DPTS };

/** the cuts one tree makes on the way to isolating a point (for the animation) */
export function tracePath(i: number, t: T = DEMO_TREE()) {
  const x = Z[i]; const cuts: { f: number; th: number }[] = []; let node = t;
  while (!('size' in node)) { cuts.push({ f: node.f, th: node.th }); node = x[node.f] < node.th ? node.l : node.r; }
  return cuts;
}
export const ZPTS = Z;
let demo: T | null = null;
function DEMO_TREE(): T {
  if (demo) return demo;
  const depth = (i: number, t: T): number => { let n = t, d = 0; while (!('size' in n)) { n = Z[i][n.f] < n.th ? n.l : n.r; d++; } return d; };
  const target = [Math.round(AVG_PATH[DEMO_ODD]), Math.round(AVG_PATH[DEMO_NORMAL])];
  demo = FOREST.reduce((b, t) => (Math.abs(depth(DEMO_ODD, t) - target[0]) + Math.abs(depth(DEMO_NORMAL, t) - target[1]) < Math.abs(depth(DEMO_ODD, b) - target[0]) + Math.abs(depth(DEMO_NORMAL, b) - target[1]) ? t : b), FOREST[0]);
  return demo;
}
