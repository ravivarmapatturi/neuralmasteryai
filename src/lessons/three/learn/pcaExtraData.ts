/**
 * Extra exact computations for the PCA lesson movies that sit beside the main story (pcaStoryData.ts):
 *  centring (an uncentred "PC1" points at the mean), the scale pitfall in real 2-D coordinates, covariance as an ellipse,
 *  SVD of a 2x2 map as rotate-stretch-rotate, scree with 20 features and five rules for k, image reconstruction (8x8 pixels)
 *  as k grows, kernel PCA on two rings, and whitening in stages. Seeded, nothing typed by hand.
 */
import { LAM, MEAN, N, PCV, SD, X, Z, jacobi, mean, svdJacobi } from './pcaStoryData';

export type P2 = [number, number];
type M = number[][];

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gaussOf = (r: () => number) => () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const sd1 = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
const RAD = 180 / Math.PI;
/** direction of an axis (a line, not an arrow) in degrees, folded into (-90, 90] */
export const axisDeg = (u: number[]) => { let a = Math.atan2(u[1], u[0]) * RAD; if (a > 90) a -= 180; if (a <= -90) a += 180; return a; };
const gapDeg = (a: number, b: number) => { let d = Math.abs(a - b) % 180; if (d > 90) d = 180 - d; return d; };
const cov2 = (pts: P2[]): M => {
  const mx = mean(pts.map((p) => p[0])), my = mean(pts.map((p) => p[1])), n = pts.length - 1;
  return [[pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0) / n, pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / n],
    [pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / n, pts.reduce((s, p) => s + (p[1] - my) ** 2, 0) / n]];
};
const covFull = (A: M): M => {
  const n = A.length, d = A[0].length, mu = Array.from({ length: d }, (_, j) => mean(A.map((r) => r[j])));
  return Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_, b) => A.reduce((s, r) => s + (r[a] - mu[a]) * (r[b] - mu[b]), 0) / (n - 1)));
};

/* ================= 1. centring ================= */
const g1 = gaussOf(rng(31));
const CEN_PTS: P2[] = Array.from({ length: 40 }, () => {
  const a = 1.25 * g1(), b = 0.35 * g1(), th = 2.4;
  return [4.0 + a * Math.cos(th) - b * Math.sin(th), 1.4 + a * Math.sin(th) + b * Math.cos(th)] as P2;
});
export const CEN = (() => {
  const n = CEN_PTS.length, mu: P2 = [mean(CEN_PTS.map((p) => p[0])), mean(CEN_PTS.map((p) => p[1]))];
  const m2: M = [[0, 0], [0, 0]];
  CEN_PTS.forEach((p) => { m2[0][0] += p[0] * p[0] / n; m2[0][1] += p[0] * p[1] / n; m2[1][1] += p[1] * p[1] / n; });
  m2[1][0] = m2[0][1];
  const raw = jacobi(m2), cen = jacobi(cov2(CEN_PTS));
  const uRaw = raw.vectors[0], uTrue = cen.vectors[0];
  const varAlong = (u: number[]) => CEN_PTS.reduce((s, p) => s + (dot([p[0] - mu[0], p[1] - mu[1]], u)) ** 2, 0) / (n - 1);
  const totalSpread = cen.values[0] + cen.values[1];
  return {
    pts: CEN_PTS, mean: mu, uRaw, uTrue,
    angMean: axisDeg(mu), angRaw: axisDeg(uRaw), angTrue: axisDeg(uTrue),
    gap: gapDeg(axisDeg(uRaw), axisDeg(uTrue)),
    energyRaw: raw.values[0] / (raw.values[0] + raw.values[1]),
    spreadRaw: varAlong(uRaw) / totalSpread, spreadTrue: varAlong(uTrue) / totalSpread,
    varRaw: varAlong(uRaw), varTrue: varAlong(uTrue), meanNorm: Math.hypot(mu[0], mu[1]),
  };
})();
/** the same thing for the 24 houses: scale each column by its spread but do NOT subtract the mean */
export const HCEN = (() => {
  const U = X.map((r) => r.map((v, j) => v / SD[j]));
  const m2: M = Array.from({ length: 3 }, (_, a) => Array.from({ length: 3 }, (_, b) => U.reduce((s, r) => s + r[a] * r[b], 0) / N));
  const e = jacobi(m2);
  const u = e.vectors[0], mu = MEAN.map((m, j) => m / SD[j]), mn = Math.hypot(...mu);
  const ang = (a: number[], b: number[]) => Math.acos(Math.min(1, Math.abs(dot(a, b) / (Math.hypot(...a) * Math.hypot(...b))))) * RAD;
  const varAlong = (v: number[]) => Z.reduce((s, r) => s + dot(r, v) ** 2, 0) / (N - 1);
  return { u, energy: e.values[0] / (e.values[0] + e.values[1] + e.values[2]), toMean: ang(u, mu), toPc1: ang(u, PCV[0]), varAlong: varAlong(u), meanOverSd: mu, meanNorm: mn };
})();

/* ================= 2. the scale pitfall in real size-price coordinates ================= */
export type ScaleKey = 'lakh' | 'rupee' | 'std';
export const SCALE2 = (['lakh', 'rupee', 'std'] as ScaleKey[]).map((key) => {
  const sx = key === 'std' ? SD[0] : 1, sy = key === 'std' ? SD[2] : key === 'rupee' ? 1e-5 : 1;
  const pts: P2[] = X.map((r) => [(r[0] - MEAN[0]) / sx, (r[2] - MEAN[2]) / sy]);
  const e = jacobi(cov2(pts));
  const C = cov2(pts);
  const label = key === 'lakh' ? 'size in m², price in ₹ lakh' : key === 'rupee' ? 'size in m², price in ₹' : 'both standardised';
  return { key, label, pts, u: e.vectors[0], ang: axisDeg(e.vectors[0]), share: e.values[0] / (e.values[0] + e.values[1]), varX: C[0][0], varY: C[1][1], w: [Math.abs(e.vectors[0][0]), Math.abs(e.vectors[0][1])] };
});

/* ================= 3. covariance as an ellipse ================= */
const gE = gaussOf(rng(77));
const std2 = (pts: P2[]): P2[] => {
  const mx = mean(pts.map((p) => p[0])), my = mean(pts.map((p) => p[1])), sx = sd1(pts.map((p) => p[0])), sy = sd1(pts.map((p) => p[1]));
  return pts.map((p) => [(p[0] - mx) / sx, (p[1] - my) / sy] as P2);
};
const synth = (rho: number): P2[] => std2(Array.from({ length: 40 }, () => { const a = gE(), b = gE(); return [a, rho * a + Math.sqrt(1 - rho * rho) * b] as P2; }));
export type EllKey = 'none' | 'mid' | 'houses' | 'strong';
export const ELL = ([['none', 'uncorrelated', synth(0)], ['mid', 'moderate', synth(0.55)], ['houses', 'houses: size, price', Z.map((r) => [r[0], r[2]] as P2)], ['strong', 'very strong', synth(0.95)]] as [EllKey, string, P2[]][]).map(([key, label, pts]) => {
  const c = cov2(pts), e = jacobi(c);
  return { key, label, pts, cov: c, lam: e.values, u1: e.vectors[0], u2: e.vectors[1], rho: c[0][1], ang: axisDeg(e.vectors[0]), tr: c[0][0] + c[1][1] };
});

/* ================= 4. SVD of a 2x2 map: rotate, stretch, rotate ================= */
export const SV2 = (() => {
  const rho = cov2(Z.map((r) => [r[0], r[2]] as P2))[0][1];
  const A: M = [[1, 0], [rho, Math.sqrt(1 - rho * rho)]]; // maps a unit circle onto the correlation ellipse: A Aᵀ = [[1,ρ],[ρ,1]]
  const sv = svdJacobi(A);
  const U = sv.U.map((r) => r.slice()), V = sv.V.map((r) => r.slice());
  const det = (m: M) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
  if (det(V) < 0) { V.forEach((r) => { r[1] = -r[1]; }); U.forEach((r) => { r[1] = -r[1]; }); }
  const VT: M = [[V[0][0], V[1][0]], [V[0][1], V[1][1]]];
  const rot = (m: M) => Math.atan2(m[1][0], m[0][0]);
  const rebuild = Math.max(...[0, 1].map((i) => Math.max(...[0, 1].map((j) => Math.abs(A[i][j] - (U[i][0] * sv.s[0] * VT[0][j] + U[i][1] * sv.s[1] * VT[1][j]))))));
  const eig = jacobi([[1, rho], [rho, 1]]);
  return {
    rho, A, U, VT, s: sv.s, thV: rot(VT), thU: rot(U), detU: det(U), detV: det(V), rebuild,
    eigGap: Math.max(Math.abs(sv.s[0] ** 2 - eig.values[0]), Math.abs(sv.s[1] ** 2 - eig.values[1])),
    cond: sv.s[0] / sv.s[1], area: sv.s[0] * sv.s[1],
  };
})();

/* ================= 5. scree with 20 features, five rules for k ================= */
export const SK = (() => {
  const d = 20, n = 300, r = rng(9), g = gaussOf(r);
  const load = Array.from({ length: d }, (_, j) => (j < 18 ? [0, 1, 2].map((f) => (f === j % 3 ? 0.78 + 0.1 * (r() - 0.5) : 0)) : [0, 0, 0]));
  const data: M = Array.from({ length: n }, () => {
    const f = [g(), g(), g()];
    return Array.from({ length: d }, (_, j) => dot(load[j], f) + (j < 18 ? 0.62 : 1) * g());
  });
  const stdz = (A: M): M => { const mu = A[0].map((_, j) => mean(A.map((x) => x[j]))), sd = A[0].map((_, j) => sd1(A.map((x) => x[j]))); return A.map((x) => x.map((v, j) => (v - mu[j]) / sd[j])); };
  const corrEig = (A: M) => jacobi(covFull(stdz(A))).values;
  const lam = corrEig(data);
  const base: number[][] = [];
  const rp = rng(1234);
  for (let b = 0; b < 30; b++) {
    const cols = Array.from({ length: d }, (_, j) => { const c = data.map((x) => x[j]); for (let i = n - 1; i > 0; i--) { const k = Math.floor(rp() * (i + 1)); [c[i], c[k]] = [c[k], c[i]]; } return c; });
    base.push(corrEig(Array.from({ length: n }, (_, i) => cols.map((c) => c[i]))));
  }
  const bmean = lam.map((_, i) => mean(base.map((e) => e[i])));
  const b95 = lam.map((_, i) => [...base.map((e) => e[i])].sort((a, b) => a - b)[28]);
  const cum = lam.map((_, i) => lam.slice(0, i + 1).reduce((s, v) => s + v, 0) / d);
  const k90 = cum.findIndex((c) => c >= 0.9) + 1, k95 = cum.findIndex((c) => c >= 0.95) + 1;
  const kaiser = lam.filter((l) => l > 1).length;
  let parallel = 0; while (parallel < d && lam[parallel] > b95[parallel]) parallel++;
  // elbow: the point farthest below the straight line from the first to the last eigenvalue
  const dist = lam.map((l, i) => (lam[0] + ((lam[d - 1] - lam[0]) * i) / (d - 1)) - l);
  const elbow = dist.indexOf(Math.max(...dist)) + 1;
  const rules = { elbow, k90, k95, kaiser, parallel } as const;
  const kept = (k: number) => cum[k - 1];
  return { d, n, lam, cum, bmean, b95, rules, truth: 3, kept, lostPerFeature: (k: number) => (1 - cum[k - 1]) };
})();
export type RuleKey = keyof typeof SK.rules;

/* ================= 6. reconstruction of 8x8 images ================= */
export const IMG = (() => {
  const S = 8, D = 64, per = 40, r = rng(2024), g = gaussOf(r);
  const kinds = ['bar across', 'bar down', 'diagonal', 'blob'];
  const make = (kind: number): number[] => {
    const px = new Array(D).fill(0), amp = 0.7 + 0.3 * r();
    const set = (y: number, x: number, v = amp) => { if (y >= 0 && y < S && x >= 0 && x < S) px[y * S + x] = v; };
    if (kind === 0) { const y = 1 + Math.floor(r() * 5), w = 1 + Math.floor(r() * 2); for (let x = 0; x < S; x++) for (let k = 0; k < w; k++) set(y + k, x); }
    if (kind === 1) { const x = 1 + Math.floor(r() * 5), w = 1 + Math.floor(r() * 2); for (let y = 0; y < S; y++) for (let k = 0; k < w; k++) set(y, x + k); }
    if (kind === 2) { const o = Math.floor(r() * 3) - 1; for (let i = 0; i < S; i++) set(i, i + o); }
    if (kind === 3) { const y = Math.floor(r() * 5), x = Math.floor(r() * 5); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) set(y + a, x + b); }
    return px.map((v) => v + 0.1 * g());
  };
  const cls: number[] = [], imgs: M = [];
  for (let i = 0; i < per * 4; i++) { const k = i % 4; cls.push(k); imgs.push(make(k)); }
  const mu = Array.from({ length: D }, (_, j) => mean(imgs.map((x) => x[j])));
  const C = covFull(imgs);
  const e = jacobi(C);
  const total = e.values.reduce((s, v) => s + v, 0);
  const cum = e.values.map((_, i) => e.values.slice(0, i + 1).reduce((s, v) => s + v, 0) / total);
  const ks = [0, 1, 2, 4, 8, 16, 32] as const;
  const recon = (x: number[], k: number) => {
    const out = mu.slice();
    for (let c = 0; c < k; c++) { const sc = dot(x.map((v, j) => v - mu[j]), e.vectors[c]); for (let j = 0; j < D; j++) out[j] += sc * e.vectors[c][j]; }
    return out;
  };
  const shown = [0, 1, 2, 3].map((k) => cls.indexOf(k) + 4 * 2); // the third example of each kind, so they are not the first draws
  const ex = shown.map((idx) => ({ idx, kind: cls[idx], img: imgs[idx], rec: ks.map((k) => recon(imgs[idx], k)) }));
  const avg = ks.map((k) => {
    const mse = mean(imgs.map((x) => { const q = recon(x, k); return mean(q.map((v, j) => (v - x[j]) ** 2)); }));
    return { k, mse, kept: k === 0 ? 0 : cum[k - 1] };
  });
  const exMse = ex.map((q) => ks.map((_, ki) => mean(q.rec[ki].map((v, j) => (v - q.img[j]) ** 2))));
  const k95 = cum.findIndex((c) => c >= 0.95) + 1;
  return { S, D, n: imgs.length, kinds, mu, vecs: e.vectors.slice(0, 8), lam: e.values, cum, ks, ex, exMse, avg, k95, total };
})();

/* ================= 7. kernel PCA on two rings ================= */
export const KP = (() => {
  const gk = gaussOf(rng(5)), per = 30;
  const pts: P2[] = [], cls: number[] = [];
  for (let c = 0; c < 2; c++) for (let i = 0; i < per; i++) {
    const th = ((i + 0.5 * c) / per) * 2 * Math.PI, rad = (c ? 2.4 : 1.0) + 0.09 * gk();
    pts.push([rad * Math.cos(th), rad * Math.sin(th)]); cls.push(c);
  }
  const n = pts.length;
  const bestCut = (v: number[]) => {
    const s = [...v].sort((a, b) => a - b); let best = 0, cut = s[0];
    for (let i = 0; i < n - 1; i++) {
      const th = (s[i] + s[i + 1]) / 2, hi1 = v.reduce((q, x, k) => q + ((x > th ? 1 : 0) === cls[k] ? 1 : 0), 0);
      const a = Math.max(hi1, n - hi1) / n; if (a > best) { best = a; cut = th; }
    }
    return { acc: best, cut };
  };
  const mu = [mean(pts.map((p) => p[0])), mean(pts.map((p) => p[1]))];
  const le = jacobi(cov2(pts));
  const lp = pts.map((p) => le.vectors.map((u) => (p[0] - mu[0]) * u[0] + (p[1] - mu[1]) * u[1]));
  const lin = { u1: le.vectors[0], p1: lp.map((q) => q[0]), p2: lp.map((q) => q[1]), cut1: bestCut(lp.map((q) => q[0])), cut2: bestCut(lp.map((q) => q[1])), share: le.values[0] / (le.values[0] + le.values[1]) };
  const gammas = [0.05, 0.5, 3] as const;
  const kern = gammas.map((gm) => {
    const K: M = pts.map((a) => pts.map((b) => Math.exp(-gm * ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2))));
    const rm = K.map((row) => mean(row)), tm = mean(rm);
    const Kc = K.map((row, i) => row.map((v, j) => v - rm[i] - rm[j] + tm));
    const e = jacobi(Kc), total = e.values.reduce((s, v) => s + v, 0);
    const coord = (k: number) => e.vectors[k].map((v) => v * Math.sqrt(Math.max(0, e.values[k])));
    const c = [0, 1, 2].map(coord);
    return { gamma: gm, c, cuts: c.map((v) => bestCut(v)), share: [0, 1, 2].map((k) => e.values[k] / total) };
  });
  return { pts, cls, n, lin, kern, gammas };
})();
export type KpKey = 'linear' | 0 | 1 | 2;

/* ================= 8. whitening in stages on the (size, price) pair ================= */
export const WH2 = (() => {
  const zp: P2[] = Z.map((r) => [r[0], r[2]] as P2), c = cov2(zp), e = jacobi(c);
  const sc = zp.map((p) => [p[0] * e.vectors[0][0] + p[1] * e.vectors[0][1], p[0] * e.vectors[1][0] + p[1] * e.vectors[1][1]] as P2);
  const wh = sc.map((p) => [p[0] / Math.sqrt(e.values[0]), p[1] / Math.sqrt(e.values[1])] as P2);
  return {
    stages: [zp, sc, wh] as P2[][], covs: [c, cov2(sc), cov2(wh)], lam: e.values, u1: e.vectors[0], u2: e.vectors[1],
    amp3: LAM.map((l) => 1 / Math.sqrt(l)), sd3: LAM.map((l) => Math.sqrt(l)), maxOff: Math.abs(cov2(wh)[0][1]),
  };
})();
