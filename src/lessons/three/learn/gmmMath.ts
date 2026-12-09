import { ari, kmeans, randn, rng, type P2 } from './ml2Common';

export type G = { w: number; mu: P2; S: [number, number, number] }; // S = [sxx, sxy, syy]
const pdf = (x: P2, g: G) => {
  const [a, b, c] = g.S; const det = a * c - b * b; const dx = x[0] - g.mu[0], dy = x[1] - g.mu[1];
  return Math.exp(-0.5 * (c * dx * dx - 2 * b * dx * dy + a * dy * dy) / det) / (2 * Math.PI * Math.sqrt(det));
};
export type EMStep = { comps: G[]; resp: number[][]; ll: number };
export function em(X: P2[], init: G[], iters: number): EMStep[] {
  let comps = init; const out: EMStep[] = [];
  for (let t = 0; t <= iters; t++) {
    const raw = X.map((x) => comps.map((g) => g.w * pdf(x, g)));
    const ll = raw.reduce((s, r) => s + Math.log(r.reduce((a, b) => a + b, 0)), 0);
    const resp = raw.map((r) => { const s = r.reduce((a, b) => a + b, 0); return r.map((v) => v / s); });
    out.push({ comps, resp, ll });
    comps = comps.map((_, k) => {
      const Nk = resp.reduce((s, r) => s + r[k], 0);
      const mu: P2 = [X.reduce((s, x, i) => s + resp[i][k] * x[0], 0) / Nk, X.reduce((s, x, i) => s + resp[i][k] * x[1], 0) / Nk];
      const S: [number, number, number] = [0, 0, 0];
      X.forEach((x, i) => { const dx = x[0] - mu[0], dy = x[1] - mu[1]; S[0] += resp[i][k] * dx * dx; S[1] += resp[i][k] * dx * dy; S[2] += resp[i][k] * dy * dy; });
      return { w: Nk / X.length, mu, S: [S[0] / Nk + 1e-6, S[1] / Nk, S[2] / Nk + 1e-6] };
    });
  }
  return out;
}

/** Three elongated, overlapping clusters. */
const r = rng(41);
const mk = (cx: number, cy: number, sx: number, sy: number, rot: number, n: number): P2[] => Array.from({ length: n }, () => {
  const u = sx * randn(r), v = sy * randn(r); return [cx + u * Math.cos(rot) - v * Math.sin(rot), cy + u * Math.sin(rot) + v * Math.cos(rot)];
});
export const GX: P2[] = [...mk(-0.6, 0.9, 1.5, 0.15, 0.35, 40), ...mk(-0.3, 0.1, 1.5, 0.15, 0.35, 40), ...mk(2.0, -1.2, 0.35, 0.35, 0, 30)];
export const GY = [...Array(40).fill(0), ...Array(40).fill(1), ...Array(30).fill(2)];
const INIT: G[] = [[-1, 1], [1, 1], [0, -0.5]].map((m) => ({ w: 1 / 3, mu: m as P2, S: [0.5, 0, 0.5] }));
export const EM_RUN = em(GX, INIT, 60);
export const EM_LAB = EM_RUN.at(-1)!.resp.map((p) => p.indexOf(Math.max(...p)));
export const EM_ARI = ari(GY, EM_LAB);
export const KM_ARI = ari(GY, kmeans(GX, 3, 1).lab);

/** BIC for k = 1..5 (full covariance: 6k − 1 parameters). */
export const BIC = [1, 2, 3, 4, 5].map((k) => {
  const km = kmeans(GX, k, 2);
  const init: G[] = km.C.map((c) => ({ w: 1 / k, mu: c, S: [0.5, 0, 0.5] }));
  const ll = em(GX, init, 60).at(-1)!.ll; const p = 6 * k - 1;
  return { k, ll, bic: -2 * ll + p * Math.log(GX.length) };
});

/** Ellipse outline (2 standard deviations) of a component. */
export function ellipse(g: G, s = 2): P2[] {
  const [a, b, c] = g.S; const tr = a + c, det = a * c - b * b; const l1 = tr / 2 + Math.sqrt(tr * tr / 4 - det), l2 = tr / 2 - Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const th = 0.5 * Math.atan2(2 * b, a - c);
  return Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * 2 * Math.PI; const u = s * Math.sqrt(l1) * Math.cos(t), v = s * Math.sqrt(Math.max(l2, 1e-9)) * Math.sin(t); return [g.mu[0] + u * Math.cos(th) - v * Math.sin(th), g.mu[1] + u * Math.sin(th) + v * Math.cos(th)]; });
}

/** Jacobi eigen-decomposition of a symmetric matrix. Returns eigenvalues (ascending) and eigenvectors (columns as arrays). */
export function eigSym(A0: number[][]): { vals: number[]; vecs: number[][] } {
  const n = A0.length; const A = A0.map((r) => [...r]); const V: number[][] = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2;
    if (off < 1e-18) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-14) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]); const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
    }
  }
  const idx = A.map((_, i) => i).sort((i, j) => A[i][i] - A[j][j]);
  return { vals: idx.map((i) => A[i][i]), vecs: idx.map((i) => V.map((row) => row[i])) };
}

/** Two concentric rings: k-means fails, spectral clustering succeeds. */
const r2 = rng(77);
export const RX: P2[] = [];
export const RY: number[] = [];
[[0.6, 30], [1.8, 50]].forEach(([rad, n], k) => { for (let i = 0; i < n; i++) { const t = (2 * Math.PI * i) / n; RX.push([rad * Math.cos(t) + 0.06 * randn(r2), rad * Math.sin(t) + 0.06 * randn(r2)]); RY.push(k); } });
export const SIGMA = 0.3;
const Wm = RX.map((a) => RX.map((b) => Math.exp(-((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / (2 * SIGMA * SIGMA))));
RX.forEach((_, i) => { Wm[i][i] = 0; });
const deg = Wm.map((row) => row.reduce((a, b) => a + b, 0));
/** normalized Laplacian L = I − D^{-1/2} W D^{-1/2} */
const L = Wm.map((row, i) => row.map((w, j) => (i === j ? 1 : 0) - w / Math.sqrt(deg[i] * deg[j])));
export const SPEC = eigSym(L);
/** spectral embedding: first two eigenvectors, rows normalized (Ng–Jordan–Weiss) */
export const EMB: P2[] = RX.map((_, i) => { const a = SPEC.vecs[0][i], b = SPEC.vecs[1][i]; const nrm = Math.hypot(a, b) || 1; return [a / nrm, b / nrm]; });
export const SPEC_LAB = kmeans(EMB, 2, 1).lab;
export const RING_KM = kmeans(RX, 2, 1).lab;
export const RING_ARI = { km: ari(RY, RING_KM), spec: ari(RY, SPEC_LAB), gap: SPEC.vals[2] - SPEC.vals[1], vals: SPEC.vals.slice(0, 4) };
