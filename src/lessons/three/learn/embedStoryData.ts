/**
 * Data and exact computations for the ICA + t-SNE + UMAP story lesson (lc-ica-tsne-umap).
 *  - ICA: a 240-sample sine tone and a sawtooth are mixed into two microphones; real whitening (eigen-decomposition),
 *    a real rotation search that maximises |excess kurtosis|, recovered sources and their correlation, and PCA for contrast.
 *  - t-SNE: real t-SNE (binary search for each point's Gaussian width from the perplexity, symmetrised p_ij, Student-t q_ij,
 *    gradient descent on KL(P||Q) with momentum, gains and early exaggeration) on 90 points in 3-D.
 *  - UMAP: a simplified but real UMAP-style method: k-nearest-neighbour graph, fuzzy weights from a local width, fuzzy
 *    union, then a layout by attraction along edges and repulsion from random points (the a, b curve is fitted from
 *    min_dist). Simplifications: random start (the real library starts from a spectral layout) and plain uniform
 *    negative sampling; the fuzzy cross-entropy is computed exactly over all pairs.
 *  - PCA to 2-D, and neighbour preservation (share of each point's 10 nearest neighbours kept) for all three.
 * Everything the lesson text quotes is computed here and templated into the lesson.
 */

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export type P = [number, number];
export type V3 = [number, number, number];

/** symmetric eigen-solver (cyclic Jacobi): eigenvalues sorted descending, vecs[k] is the k-th eigenvector */
function jacobi(m: number[][]) {
  const n = m.length, a = m.map((r) => [...r]), v: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-30) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
  return { vals: order.map((i) => a[i][i]), vecs: order.map((i) => v.map((r) => r[i])) };
}
const corr = (a: number[], b: number[]) => {
  const ma = mean(a), mb = mean(b);
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
  return sab / Math.sqrt(saa * sbb);
};

/* =====================================================================================================================
 * ICA
 * ===================================================================================================================== */
export const T = 240;
const std = (xs: number[]) => { const m = mean(xs), s = Math.sqrt(mean(xs.map((v) => (v - m) ** 2))); return xs.map((v) => (v - m) / s); };
const ICA_RNG = rng(11);
export const TONE_CYCLES = 4, SAW_CYCLES = 7;
export const S1 = std(Array.from({ length: T }, (_, i) => Math.sin(2 * Math.PI * TONE_CYCLES * (i / T))));
export const S2 = std(Array.from({ length: T }, (_, i) => 2 * ((SAW_CYCLES * (i / T) + 0.13) % 1) - 1));
export const MIX = [[0.85, 0.45], [0.35, 0.9]];
export const NOISE = 0.02;
const xr = (row: number[]) => S1.map((s, i) => row[0] * s + row[1] * S2[i] + NOISE * gauss(ICA_RNG));
export const X1 = xr(MIX[0]), X2 = xr(MIX[1]);
const kurt = (y: number[]) => mean(y.map((v) => v ** 4)) / mean(y.map((v) => v ** 2)) ** 2 - 3;
export const KURT = { s1: kurt(S1), s2: kurt(S2), x1: kurt(X1), x2: kurt(X2) };

/* whitening (this is PCA with every axis rescaled to variance 1) */
const mc = (xs: number[]) => { const m = mean(xs); return xs.map((v) => v - m); };
const XC = [mc(X1), mc(X2)];
const COVX = (() => { const c = (a: number[], b: number[]) => mean(a.map((v, i) => v * b[i])); return [[c(XC[0], XC[0]), c(XC[0], XC[1])], [c(XC[1], XC[0]), c(XC[1], XC[1])]]; })();
const EIG = jacobi(COVX);
export const PCA_VALS = EIG.vals;
export const PCA_DIRS = EIG.vecs;
export const CORR_X = corr(XC[0], XC[1]);
export const Z: [number[], number[]] = [
  XC[0].map((_, i) => (EIG.vecs[0][0] * XC[0][i] + EIG.vecs[0][1] * XC[1][i]) / Math.sqrt(EIG.vals[0])),
  XC[0].map((_, i) => (EIG.vecs[1][0] * XC[0][i] + EIG.vecs[1][1] * XC[1][i]) / Math.sqrt(EIG.vals[1])),
];
export const Z_VAR = [mean(Z[0].map((v) => v * v)), mean(Z[1].map((v) => v * v))];
export const Z_CORR = corr(Z[0], Z[1]);
const proj = (th: number) => { const c = Math.cos(th), s = Math.sin(th); return Z[0].map((v, i) => c * v + s * Z[1][i]); };
export const SWEEP_DEG = Array.from({ length: 181 }, (_, i) => i);
export const SWEEP_K = SWEEP_DEG.map((d) => kurt(proj((d * Math.PI) / 180)));
const best = SWEEP_K.reduce((b, v, i) => (Math.abs(v) > Math.abs(SWEEP_K[b]) ? i : b), 0);
export const THETA = best;
export const KURT_BEST = SWEEP_K[best];
export const KURT_PERP = SWEEP_K[(best + 90) % 180];
const rec1 = proj((THETA * Math.PI) / 180), rec2 = proj(((THETA + 90) * Math.PI) / 180);
/* match recovered component to source (order and sign are arbitrary in ICA) */
const cA = [corr(rec1, S1), corr(rec1, S2)];
const swap = Math.abs(cA[1]) > Math.abs(cA[0]);
const flip = (y: number[], ref: number[]) => (corr(y, ref) < 0 ? y.map((v) => -v) : y);
export const REC = { toTone: flip(swap ? rec2 : rec1, S1), toSaw: flip(swap ? rec1 : rec2, S2), swapped: swap };
export const ICA_CORR = { tone: corr(REC.toTone, S1), saw: corr(REC.toSaw, S2), crossTone: corr(REC.toTone, S2), crossSaw: corr(REC.toSaw, S1) };
/* PCA comparison: its two axes are uncorrelated but each still holds a bit of both sources */
const pcs = [Z[0], Z[1]];
const pcSwap = Math.abs(corr(pcs[0], S2)) > Math.abs(corr(pcs[0], S1));
export const PCA_REC = { toTone: flip(pcSwap ? pcs[1] : pcs[0], S1), toSaw: flip(pcSwap ? pcs[0] : pcs[1], S2) };
export const PCA_CORR = { tone: corr(PCA_REC.toTone, S1), saw: corr(PCA_REC.toSaw, S2), toneOnSaw: corr(PCA_REC.toTone, S2), sawOnTone: corr(PCA_REC.toSaw, S1) };
/** angle of the recovered axis found by whitening+rotation versus the PCA axis (degrees apart) */
export const PCA_ANGLE_GAP = THETA > 90 ? 180 - THETA : THETA;
export const SRC_STD = { s1: S1, s2: S2 };
export const MIX_ANGLE = [MIX[0], MIX[1]].map((r) => Math.atan2(r[1], r[0]));
/* the two columns of the mixing matrix are the edges of the parallelogram: angles of the sources' directions in (x1,x2) */
export const EDGE_DEG = [Math.atan2(MIX[1][0], MIX[0][0]), Math.atan2(MIX[1][1], MIX[0][1])].map((v) => (v * 180) / Math.PI);
export const ICA_RANGE = Math.max(...X1.map(Math.abs), ...X2.map(Math.abs));

/* =====================================================================================================================
 * Datasets in 3-D
 * ===================================================================================================================== */
export type Ds = { key: 'blobs' | 'scurve'; name: string; pts: V3[]; cls: number[]; u: number[]; view: V3[] };
const normalise = (pts: V3[]): V3[] => {
  const c = [0, 1, 2].map((a) => mean(pts.map((p) => p[a])));
  const r = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
  return pts.map((p) => [((p[0] - c[0]) / r) * 1.5, ((p[1] - c[1]) / r) * 1.5, ((p[2] - c[2]) / r) * 1.5]);
};
export const BLOB_SPEC = [
  { c: [0, 0, 0] as V3, sd: 0.35 },
  { c: [3.5, 0, 0.5] as V3, sd: 1.0 },
  { c: [-1, 6, 4] as V3, sd: 0.35 },
];
export const PER_BLOB = 30;
const blobs = (): Ds => {
  const r = rng(5), pts: V3[] = [], cls: number[] = [];
  for (let g = 0; g < 3; g++) for (let i = 0; i < PER_BLOB; i++) {
    const b = BLOB_SPEC[g];
    pts.push([b.c[0] + b.sd * gauss(r), b.c[1] + b.sd * gauss(r), b.c[2] + b.sd * gauss(r)]); cls.push(g);
  }
  return { key: 'blobs', name: '3 clusters', pts, cls, u: cls.map((c) => c / 2), view: normalise(pts) };
};
const scurve = (): Ds => {
  const r = rng(9), n = 90, pts: V3[] = [], u: number[] = [];
  const ts = Array.from({ length: n }, () => (r() * 3 - 1.5) * Math.PI).sort((a, b) => a - b);
  for (const t of ts) {
    pts.push([Math.sin(t) + 0.05 * gauss(r), 2 * r(), Math.sign(t) * (Math.cos(t) - 1) + 0.05 * gauss(r)]);
    u.push((t / Math.PI + 1.5) / 3);
  }
  return { key: 'scurve', name: 'S-curve sheet', pts, cls: u.map((v) => Math.min(4, Math.floor(v * 5))), u, view: normalise(pts) };
};
export const BLOBS = blobs();
export const SCURVE = scurve();
export const DATASETS: Ds[] = [BLOBS, SCURVE];
export const DS_BY_KEY: Record<string, Ds> = { blobs: BLOBS, scurve: SCURVE };
export const N = BLOBS.pts.length;

const sqd = (pts: V3[]) => {
  const n = pts.length, d = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i * n + j] = (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2 + (pts[i][2] - pts[j][2]) ** 2;
  return d;
};
const sqd2 = (pts: P[]) => {
  const n = pts.length, d = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i * n + j] = (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2;
  return d;
};
const D2 = new Map<string, Float64Array>(DATASETS.map((d) => [d.key, sqd(d.pts)]));
const nnList = (d: Float64Array, n: number, k: number) =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => j).filter((j) => j !== i).sort((a, b) => d[i * n + a] - d[i * n + b]).slice(0, k));
export const KNN_K = 10;
/** share of each point's KNN_K nearest neighbours in 3-D that are also among its KNN_K nearest in the 2-D map */
export function preservation(ds: Ds, map: P[]) {
  const n = map.length, a = nnList(D2.get(ds.key)!, n, KNN_K), b = nnList(sqd2(map), n, KNN_K);
  let hit = 0;
  for (let i = 0; i < n; i++) { const s = new Set(b[i]); hit += a[i].filter((j) => s.has(j)).length; }
  return hit / (n * KNN_K);
}

/* =====================================================================================================================
 * PCA to 2-D
 * ===================================================================================================================== */
export function pca2(ds: Ds): P[] {
  const c = [0, 1, 2].map((a) => mean(ds.pts.map((p) => p[a])));
  const cov = [0, 1, 2].map((a) => [0, 1, 2].map((b) => mean(ds.pts.map((p) => (p[a] - c[a]) * (p[b] - c[b])))));
  const e = jacobi(cov);
  return ds.pts.map((p) => [0, 1].map((k) => [0, 1, 2].reduce((s, a) => s + e.vecs[k][a] * (p[a] - c[a]), 0)) as P);
}

/* =====================================================================================================================
 * t-SNE
 * ===================================================================================================================== */
/** conditional probabilities p_{j|i}: a Gaussian around every point, its width (sigma) found so that 2^entropy = perplexity */
export function condP(d: Float64Array, n: number, perp: number) {
  const P = new Float64Array(n * n), sigma = new Array<number>(n).fill(0), eff = new Array<number>(n).fill(0), target = Math.log(perp);
  for (let i = 0; i < n; i++) {
    let beta = 1 / (Array.from({ length: n }, (_, j) => d[i * n + j]).sort((a, b) => a - b)[Math.min(n - 1, 5)] + 1e-9), lo = 0, hi = Infinity, H = 0;
    for (let it = 0; it < 100; it++) {
      let sum = 0, dp = 0;
      for (let j = 0; j < n; j++) if (j !== i) { const p = Math.exp(-beta * d[i * n + j]); P[i * n + j] = p; sum += p; dp += d[i * n + j] * p; }
      H = Math.log(sum) + (beta * dp) / sum;
      const diff = H - target;
      if (Math.abs(diff) < 1e-6) break;
      if (diff > 0) { lo = beta; beta = hi === Infinity ? beta * 2 : (beta + hi) / 2; } else { hi = beta; beta = (beta + lo) / 2; }
    }
    let sum = 0;
    for (let j = 0; j < n; j++) if (j !== i) sum += P[i * n + j];
    for (let j = 0; j < n; j++) P[i * n + j] = j === i ? 0 : P[i * n + j] / sum;
    sigma[i] = Math.sqrt(1 / (2 * beta)); eff[i] = Math.exp(H);
  }
  return { P, sigma, eff };
}
export type Frame = { it: number; y: number[]; kl?: number };
export type TsneRun = { perp: number; seed: number; frames: Frame[]; kl: number[]; klFinal: number; exagIters: number; iters: number; Y: P[]; pres: number; pij: Float64Array };
export const TS_ITERS = 500, TS_EXAG = 12, TS_EXAG_ITERS = 120, TS_LR = 50, TS_EVERY = 5;
const tsneCache = new Map<string, TsneRun>();
export function tsne(ds: Ds, perp: number, seed = 1): TsneRun {
  const key = `${ds.key}|${perp}|${seed}`, hit = tsneCache.get(key);
  if (hit) return hit;
  const n = ds.pts.length, d = D2.get(ds.key)!, { P: cond } = condP(d, n, perp);
  const p = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) p[i * n + j] = Math.max(1e-12, (cond[i * n + j] + cond[j * n + i]) / (2 * n));
  for (let i = 0; i < n; i++) p[i * n + i] = 0;
  const r = rng(seed * 1000 + 17), y = new Float64Array(2 * n), vel = new Float64Array(2 * n), gain = new Float64Array(2 * n).fill(1);
  for (let i = 0; i < 2 * n; i++) y[i] = gauss(r);
  const w = new Float64Array(n * n), frames: Frame[] = [], kl: number[] = [];
  const snap = (it: number) => frames.push({ it, y: Array.from(y) });
  snap(0);
  for (let it = 1; it <= TS_ITERS; it++) {
    const ex = it <= TS_EXAG_ITERS ? TS_EXAG : 1, mom = it <= TS_EXAG_ITERS ? 0.5 : 0.8;
    let Z = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) { const q = 1 / (1 + (y[2 * i] - y[2 * j]) ** 2 + (y[2 * i + 1] - y[2 * j + 1]) ** 2); w[i * n + j] = q; Z += q; }
    let K = 0;
    const g = new Float64Array(2 * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) {
      const q = w[i * n + j] / Z, pij = p[i * n + j];
      K += pij * Math.log(pij / Math.max(q, 1e-12));
      const c = 4 * (ex * pij - q) * w[i * n + j];
      g[2 * i] += c * (y[2 * i] - y[2 * j]); g[2 * i + 1] += c * (y[2 * i + 1] - y[2 * j + 1]);
    }
    kl.push(K);
    for (let a = 0; a < 2 * n; a++) {
      gain[a] = Math.sign(g[a]) !== Math.sign(vel[a]) ? gain[a] + 0.2 : Math.max(0.01, gain[a] * 0.8);
      vel[a] = mom * vel[a] - TS_LR * gain[a] * g[a]; y[a] += vel[a];
    }
    let m0 = 0, m1 = 0;
    for (let i = 0; i < n; i++) { m0 += y[2 * i]; m1 += y[2 * i + 1]; }
    for (let i = 0; i < n; i++) { y[2 * i] -= m0 / n; y[2 * i + 1] -= m1 / n; }
    if (it % TS_EVERY === 0) snap(it);
  }
  const Y: P[] = Array.from({ length: n }, (_, i) => [y[2 * i], y[2 * i + 1]] as P);
  const run: TsneRun = { perp, seed, frames, kl, klFinal: kl[kl.length - 1], exagIters: TS_EXAG_ITERS, iters: TS_ITERS, Y, pres: preservation(ds, Y), pij: p };
  tsneCache.set(key, run);
  return run;
}

/* =====================================================================================================================
 * UMAP (simplified)
 * ===================================================================================================================== */
export const UM_EPOCHS = 200, UM_EVERY = 4, UM_NEG = 5;
export const NNB_OPTS = [5, 15, 40] as const, MD_OPTS = [0, 0.1, 0.5] as const;
export const NNB_DEFAULT = 15, MD_DEFAULT = 0.1;
const abCache = new Map<number, { a: number; b: number }>();
/** fit the curve 1 / (1 + a x^(2b)) to "1 up to min_dist, then exp(-(x - min_dist))" */
export function fitAB(minDist: number) {
  const hit = abCache.get(minDist);
  if (hit) return hit;
  const xs = Array.from({ length: 90 }, (_, i) => 0.03 + (i * 3) / 90), ys = xs.map((x) => (x <= minDist ? 1 : Math.exp(-(x - minDist))));
  let best = { a: 1, b: 1, e: Infinity };
  for (let b = 0.5; b <= 1.8; b += 0.02) for (let la = -2.5; la <= 2.5; la += 0.04) {
    const a = Math.exp(la);
    let e = 0;
    for (let i = 0; i < xs.length; i++) e += (1 / (1 + a * xs[i] ** (2 * b)) - ys[i]) ** 2;
    if (e < best.e) best = { a, b, e };
  }
  abCache.set(minDist, best);
  return best;
}
export type Edge = { i: number; j: number; w: number };
export type UmapRun = {
  nn: number; minDist: number; a: number; b: number; edges: Edge[]; frames: Frame[]; loss: number[]; Y: P[]; pres: number; epochs: number; k: number;
  rho0: number; sigma0: number; wTop: number; wMed: number; nEdges: number; strong: number;
};
const umapCache = new Map<string, UmapRun>();
export function umapGraph(ds: Ds, nn: number) {
  const n = ds.pts.length, d = D2.get(ds.key)!, w = new Float64Array(n * n), target = Math.log2(nn);
  const nbrs = nnList(d, n, nn);
  const rhos: number[] = [], sigmas: number[] = [];
  for (let i = 0; i < n; i++) {
    const dist = nbrs[i].map((j) => Math.sqrt(d[i * n + j])), rho = dist[0];
    let lo = 0, hi = Infinity, s = 1;
    for (let it = 0; it < 80; it++) {
      const tot = dist.reduce((a, v) => a + Math.exp(-Math.max(0, v - rho) / s), 0);
      if (Math.abs(tot - target) < 1e-5) break;
      if (tot > target) { hi = s; s = (s + lo) / 2; } else { lo = s; s = hi === Infinity ? s * 2 : (s + hi) / 2; }
    }
    rhos.push(rho); sigmas.push(s);
    nbrs[i].forEach((j, q) => { w[i * n + j] = Math.exp(-Math.max(0, dist[q] - rho) / s); });
  }
  const edges: Edge[] = [], sym = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = w[i * n + j], b = w[j * n + i], u = a + b - a * b;
    sym[i * n + j] = sym[j * n + i] = u;
    if (u > 1e-3) edges.push({ i, j, w: u });
  }
  return { edges, sym, rhos, sigmas, direct: w };
}
export function umap(ds: Ds, nn: number, minDist: number, seed = 1): UmapRun {
  const key = `${ds.key}|${nn}|${minDist}|${seed}`, hit = umapCache.get(key);
  if (hit) return hit;
  const n = ds.pts.length, { a, b } = fitAB(minDist), g = umapGraph(ds, nn), r = rng(seed * 777 + 3);
  const y = new Float64Array(2 * n);
  for (let i = 0; i < 2 * n; i++) y[i] = (r() - 0.5) * 10;
  const clip = (v: number) => Math.max(-4, Math.min(4, v));
  const frames: Frame[] = [], loss: number[] = [];
  const lossNow = () => {
    let L = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const d2 = (y[2 * i] - y[2 * j]) ** 2 + (y[2 * i + 1] - y[2 * j + 1]) ** 2, q = Math.min(1 - 1e-6, Math.max(1e-6, 1 / (1 + a * d2 ** b))), wij = g.sym[i * n + j];
      L += (wij > 1e-9 ? wij * Math.log(wij / q) : 0) + (1 - wij > 1e-9 ? (1 - wij) * Math.log((1 - wij) / (1 - q)) : 0);
    }
    return L;
  };
  frames.push({ it: 0, y: Array.from(y) }); loss.push(lossNow());
  for (let ep = 1; ep <= UM_EPOCHS; ep++) {
    const alpha = 1 - (ep - 1) / UM_EPOCHS;
    for (const e of g.edges) {
      if (r() > e.w) continue;
      const i = e.i, j = e.j, dx = y[2 * i] - y[2 * j], dy = y[2 * i + 1] - y[2 * j + 1], d2 = dx * dx + dy * dy;
      const c = d2 > 0 ? (-2 * a * b * d2 ** (b - 1)) / (1 + a * d2 ** b) : 0;
      y[2 * i] += alpha * clip(c * dx); y[2 * i + 1] += alpha * clip(c * dy); y[2 * j] -= alpha * clip(c * dx); y[2 * j + 1] -= alpha * clip(c * dy);
      for (let s = 0; s < UM_NEG; s++) {
        const k = Math.floor(r() * n);
        if (k === i) continue;
        const rx = y[2 * i] - y[2 * k], ry = y[2 * i + 1] - y[2 * k + 1], rd = rx * rx + ry * ry;
        const cr = (2 * b) / ((0.001 + rd) * (1 + a * rd ** b));
        y[2 * i] += alpha * clip(cr * rx); y[2 * i + 1] += alpha * clip(cr * ry);
      }
    }
    if (ep % UM_EVERY === 0) { frames.push({ it: ep, y: Array.from(y) }); loss.push(lossNow()); }
  }
  const Y: P[] = Array.from({ length: n }, (_, i) => [y[2 * i], y[2 * i + 1]] as P);
  const ws = g.edges.map((e) => e.w).sort((p, q) => q - p);
  const run: UmapRun = {
    nn, minDist, a, b, edges: g.edges, frames, loss, Y, pres: preservation(ds, Y), epochs: UM_EPOCHS, k: nn,
    rho0: g.rhos[0], sigma0: g.sigmas[0], wTop: ws[0], wMed: ws[Math.floor(ws.length / 2)], nEdges: g.edges.length, strong: g.edges.filter((e) => e.w > 0.5).length,
  };
  umapCache.set(key, run);
  return run;
}

/* =====================================================================================================================
 * The main t-SNE story (3 clusters, perplexity 30)
 * ===================================================================================================================== */
export const PERP_OPTS = [5, 30, 50] as const;
export const PERP = 30;
export const RUN = tsne(BLOBS, PERP, 1);
export const RUNS_PERP = PERP_OPTS.map((p) => tsne(BLOBS, p, 1));
export const FOCUS = PER_BLOB + 3; // a point inside the wide, sparse cluster
const COND30 = condP(D2.get('blobs')!, N, PERP);
export const FOCUS_SIGMA = COND30.sigma[FOCUS];
export const FOCUS_EFF = COND30.eff[FOCUS];
const focusRow = Array.from({ length: N }, (_, j) => ({ j, d: Math.sqrt(D2.get('blobs')![FOCUS * N + j]), p: COND30.P[FOCUS * N + j] })).filter((r) => r.j !== FOCUS).sort((a, b) => b.p - a.p);
export const FOCUS_ROW = focusRow;
export const FOCUS_SAME = focusRow.filter((r) => BLOBS.cls[r.j] === BLOBS.cls[FOCUS]).reduce((s, r) => s + r.p, 0);
export const FOCUS_TOP5 = focusRow.slice(0, 5).reduce((s, r) => s + r.p, 0);
export const FOCUS_MAXP = focusRow[0].p, FOCUS_MINP = focusRow[focusRow.length - 1].p;
export const FOCUS_NEAR_D = focusRow.reduce((m, r) => Math.min(m, r.d), Infinity), FOCUS_FAR_D = focusRow.reduce((m, r) => Math.max(m, r.d), 0);
export const PERP_SIGMA = PERP_OPTS.map((p) => condP(D2.get('blobs')!, N, p).sigma[FOCUS]);
/* kernels: Gaussian (high-dim) versus Student-t with one degree of freedom (low-dim) */
export const gaussK = (d: number, sigma = 1) => Math.exp(-(d * d) / (2 * sigma * sigma));
export const studentK = (d: number) => 1 / (1 + d * d);
export const TAIL_D = 3, TAIL_GAUSS = gaussK(TAIL_D), TAIL_T = studentK(TAIL_D), TAIL_RATIO = TAIL_T / TAIL_GAUSS;
/** low-dimensional neighbour weights of the focus point (normalised over all other points) at the random start and at the end */
const qRow = (y: number[]) => {
  const w = Array.from({ length: N }, (_, j) => (j === FOCUS ? 0 : 1 / (1 + (y[2 * FOCUS] - y[2 * j]) ** 2 + (y[2 * FOCUS + 1] - y[2 * j + 1]) ** 2))), s = w.reduce((a, b) => a + b, 0);
  return w.map((v) => v / s);
};
export const Q_START = qRow(RUN.frames[0].y), Q_END = qRow(RUN.frames[RUN.frames.length - 1].y);
export const QSAME_START = Q_START.reduce((s, q, j) => s + (BLOBS.cls[j] === BLOBS.cls[FOCUS] && j !== FOCUS ? q : 0), 0);
export const QSAME_END = Q_END.reduce((s, q, j) => s + (BLOBS.cls[j] === BLOBS.cls[FOCUS] && j !== FOCUS ? q : 0), 0);
export const KL_START = RUN.kl[0], KL_AFTER_EXAG = RUN.kl[TS_EXAG_ITERS - 1], KL_END = RUN.klFinal;
export const KL_MIN = Math.min(...RUN.kl), KL_MAX = Math.max(...RUN.kl);
export const PRES_START = (() => { const y = RUN.frames[0].y; return preservation(BLOBS, Array.from({ length: N }, (_, i) => [y[2 * i], y[2 * i + 1]] as P)); })();
const clusterSep = (Y: P[]) => {
  /* share of each point's 10 nearest neighbours in the map that lie in its own cluster */
  const nn = nnList(sqd2(Y), N, KNN_K);
  return nn.reduce((s, row, i) => s + row.filter((j) => BLOBS.cls[j] === BLOBS.cls[i]).length, 0) / (N * KNN_K);
};
export const SAME_CLUSTER = RUNS_PERP.map((r) => clusterSep(r.Y));
export const SAME_CLUSTER_START = (() => { const y = RUN.frames[0].y; return clusterSep(Array.from({ length: N }, (_, i) => [y[2 * i], y[2 * i + 1]] as P)); })();
/** how many separate islands a map shows: link points closer than a fraction of the map's width and count components */
export function islands(Y: P[], frac = 0.1) {
  const xs = Y.map((p) => p[0]), ys = Y.map((p) => p[1]), w = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), thr = (frac * w) ** 2;
  const par = Y.map((_, i) => i), find = (i: number): number => (par[i] === i ? i : (par[i] = find(par[i])));
  for (let i = 0; i < Y.length; i++) for (let j = i + 1; j < Y.length; j++) if ((Y[i][0] - Y[j][0]) ** 2 + (Y[i][1] - Y[j][1]) ** 2 < thr) par[find(i)] = find(j);
  return new Set(Y.map((_, i) => find(i))).size;
}
export const ISLANDS = RUNS_PERP.map((r) => islands(r.Y));

/* pitfalls: sizes and gaps in the original space versus in the map */
const rms = (pts: number[][], idx: number[]) => { const c = pts[0].map((_, a) => mean(idx.map((i) => pts[i][a]))); return Math.sqrt(mean(idx.map((i) => pts[i].reduce((s, v, a) => s + (v - c[a]) ** 2, 0)))); };
const centroid = (pts: number[][], idx: number[]) => pts[0].map((_, a) => mean(idx.map((i) => pts[i][a])));
const idxOf = (g: number) => Array.from({ length: PER_BLOB }, (_, i) => g * PER_BLOB + i);
const hyp = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));
export const SIZE_ORIG = [0, 1, 2].map((g) => rms(BLOBS.pts, idxOf(g)));
export const SIZE_MAP = [0, 1, 2].map((g) => rms(RUN.Y, idxOf(g)));
export const SIZE_RATIO_ORIG = SIZE_ORIG[1] / SIZE_ORIG[0], SIZE_RATIO_MAP = SIZE_MAP[1] / SIZE_MAP[0];
const PAIRS: [number, number][] = [[0, 1], [0, 2], [1, 2]];
export const GAP_ORIG = PAIRS.map(([a, b]) => hyp(centroid(BLOBS.pts, idxOf(a)), centroid(BLOBS.pts, idxOf(b))));
export const GAP_MAP = PAIRS.map(([a, b]) => hyp(centroid(RUN.Y, idxOf(a)), centroid(RUN.Y, idxOf(b))));
/** gaps as a share of the biggest gap, so the two spaces can be compared */
export const GAP_ORIG_REL = GAP_ORIG.map((g) => g / Math.max(...GAP_ORIG)), GAP_MAP_REL = GAP_MAP.map((g) => g / Math.max(...GAP_MAP));
export const SEEDS = [1, 2, 3];
export const SEED_RUNS = SEEDS.map((s) => tsne(BLOBS, PERP, s));
export const SEED_GAP_REL = SEED_RUNS.map((r) => { const g = PAIRS.map(([a, b]) => hyp(centroid(r.Y, idxOf(a)), centroid(r.Y, idxOf(b)))); return g.map((v) => v / Math.max(...g)); });
export const SEED_PRES = SEED_RUNS.map((r) => r.pres);
export const SEED_KL = SEED_RUNS.map((r) => r.klFinal);

/* =====================================================================================================================
 * UMAP story and parameter pills
 * ===================================================================================================================== */
export const UM = umap(BLOBS, NNB_DEFAULT, MD_DEFAULT);
export const UM_NNB = NNB_OPTS.map((k) => umap(BLOBS, k, MD_DEFAULT));
export const UM_MD = MD_OPTS.map((m) => umap(BLOBS, NNB_DEFAULT, m));
export const UM_ISLANDS_NNB = UM_NNB.map((u) => islands(u.Y)), UM_ISLANDS_MD = UM_MD.map((u) => islands(u.Y));
export const UM_SAME_NNB = UM_NNB.map((u) => clusterSep(u.Y)), UM_SAME = clusterSep(UM.Y);
export const UM_LOSS_START = UM.loss[0], UM_LOSS_END = UM.loss[UM.loss.length - 1];
export const UM_FOCUS_EDGES = UM.edges.filter((e) => e.i === FOCUS || e.j === FOCUS).sort((p, q) => q.w - p.w);
export const UM_FOCUS_SAME = UM_FOCUS_EDGES.filter((e) => BLOBS.cls[e.i] === BLOBS.cls[e.j]).length;
export const UM_BIG_EDGE_CROSS = UM.edges.filter((e) => BLOBS.cls[e.i] !== BLOBS.cls[e.j]).length;
export const UM_RANGE = (() => { const f = UM.frames[UM.frames.length - 1].y; return Math.max(...f.map(Math.abs)); })();

/* =====================================================================================================================
 * Comparison on both datasets
 * ===================================================================================================================== */
export type Compare = { ds: Ds; pca: P[]; tsne: P[]; umap: P[]; pres: { pca: number; tsne: number; umap: number } };
export const COMPARE: Compare[] = DATASETS.map((ds) => {
  const pca = pca2(ds), ts = tsne(ds, PERP, 1), um = umap(ds, NNB_DEFAULT, MD_DEFAULT);
  return { ds, pca, tsne: ts.Y, umap: um.Y, pres: { pca: preservation(ds, pca), tsne: ts.pres, umap: um.pres } };
});
export const CMP = (k: string) => COMPARE.find((c) => c.ds.key === k)!;
export const PCA_VAR_KEPT = (() => {
  const c = [0, 1, 2].map((a) => mean(BLOBS.pts.map((p) => p[a])));
  const e = jacobi([0, 1, 2].map((a) => [0, 1, 2].map((b) => mean(BLOBS.pts.map((p) => (p[a] - c[a]) * (p[b] - c[b]))))));
  return (e.vals[0] + e.vals[1]) / (e.vals[0] + e.vals[1] + e.vals[2]);
})();
export const S_PCA_VAR_KEPT = (() => {
  const ds = SCURVE, c = [0, 1, 2].map((a) => mean(ds.pts.map((p) => p[a])));
  const e = jacobi([0, 1, 2].map((a) => [0, 1, 2].map((b) => mean(ds.pts.map((p) => (p[a] - c[a]) * (p[b] - c[b]))))));
  return (e.vals[0] + e.vals[1]) / (e.vals[0] + e.vals[1] + e.vals[2]);
})();
/** operation counts, to compare cost honestly: pairs touched per step */
export const COST = { pcaOps: 3 * 3 * N, tsnePairs: N * (N - 1), tsneSteps: TS_ITERS, umapEdges: UM.nEdges, umapEpochs: UM_EPOCHS, umapNeg: UM_NEG };
