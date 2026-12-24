/**
 * Pure simulators for the multimodal-and-generative-models lesson, shared by scripts/gen-mmg-runs.ts (the baked runs) and mmgData.ts (the by-hand numbers). Seeded; imports only the rng.
 * World 1 (contrastive image-text training): K concepts, each a hidden vector. An "image" is a fixed mixing matrix applied to the concept plus noise, a "caption" is a different mixing
 * matrix plus noise. Two linear encoders are trained with the symmetric contrastive loss at a fixed temperature; the score is zero-shot top-1 over all K captions.
 * World 2 (diffusion): one-dimensional data that is an equal mix of two narrow bumps. The denoiser is the exact (ideal) one, derived from the two-bump formula, so any
 * failure comes from the sampler (few steps, large guidance), not from a badly trained network.
 */
import { rng } from './bandSim.ts';

const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/** Fisher-Yates shuffle of 0..n-1 */
export function shuffle(r: () => number, n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ================= world 1: contrastive image-text training ================= */
export const K = 48, DL = 12, DE = 8, SIGMA = 0.6, STEPS = 300, LR = 0.02, N_TEST = 20;
type Mat = number[][];
const rmat = (r: () => number, n: number, m: number, s: number): Mat => Array.from({ length: n }, () => Array.from({ length: m }, () => gauss(r) * s));
const mv = (W: Mat, x: number[]) => W.map((row) => row.reduce((s, w, j) => s + w * x[j], 0));
const nrm = (v: number[]) => Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
const dotp = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
const smax = (z: number[]) => { const m = Math.max(...z), e = z.map((x) => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };

export type World = { C: Mat; A: Mat; Bm: Mat };
export function makeWorld(seed: number): World {
  const r = rng(seed * 7919 + 11);
  return { C: rmat(r, K, DL, 1), A: rmat(r, DL, DL, 1 / Math.sqrt(DL)), Bm: rmat(r, DL, DL, 1 / Math.sqrt(DL)) };
}
const img = (w: World, k: number, r: () => number) => mv(w.A, w.C[k]).map((x) => x + SIGMA * gauss(r));
const cap = (w: World, k: number, r: () => number) => mv(w.Bm, w.C[k]).map((x) => x + SIGMA * gauss(r));

/** train two linear encoders with the symmetric contrastive loss (Adam); returns them and the mean batch loss of the last 20 steps */
export function trainClip(seed: number, B: number, tau: number, steps = STEPS, lr = LR) {
  const w = makeWorld(seed), r = rng(seed * 104729 + B * 31 + Math.round(tau * 1000));
  const Wi = rmat(r, DE, DL, 0.4), Wt = rmat(r, DE, DL, 0.4);
  const mI = Wi.map((x) => x.map(() => 0)), vI = mI.map((x) => x.map(() => 0)), mT = mI.map((x) => x.map(() => 0)), vT = mI.map((x) => x.map(() => 0));
  const tail: number[] = [];
  for (let st = 1; st <= steps; st++) {
    const ks = shuffle(r, K).slice(0, B), X = ks.map((k) => img(w, k, r)), Y = ks.map((k) => cap(w, k, r));
    const hi = X.map((x) => mv(Wi, x)), ht = Y.map((y) => mv(Wt, y)), z = hi.map((h) => h.map((x) => x / nrm(h))), u = ht.map((h) => h.map((x) => x / nrm(h)));
    const S = z.map((zi) => u.map((uj) => dotp(zi, uj) / tau)), rowP = S.map(smax), colP = u.map((_, j) => smax(S.map((row) => row[j])));
    let loss = 0; for (let i = 0; i < B; i++) loss += (-Math.log(rowP[i][i]) - Math.log(colP[i][i])) / 2 / B;
    if (st > steps - 20) tail.push(loss);
    const gI = Wi.map((x) => x.map(() => 0)), gT = Wt.map((x) => x.map(() => 0));
    for (let i = 0; i < B; i++) {
      const gz = new Array(DE).fill(0), gu = new Array(DE).fill(0);
      for (let j = 0; j < B; j++) {
        const g = (rowP[i][j] - (i === j ? 1 : 0) + colP[j][i] - (i === j ? 1 : 0)) / (2 * B) / tau;
        for (let k = 0; k < DE; k++) { gz[k] += g * u[j][k]; }
        void gu;
      }
      const gh = gz.map((x, k) => x - dotp(gz, z[i]) * z[i][k]).map((x) => x / nrm(hi[i]));
      for (let a = 0; a < DE; a++) for (let b = 0; b < DL; b++) gI[a][b] += gh[a] * X[i][b];
    }
    for (let j = 0; j < B; j++) {
      const gu = new Array(DE).fill(0);
      for (let i = 0; i < B; i++) {
        const g = (rowP[i][j] - (i === j ? 1 : 0) + colP[j][i] - (i === j ? 1 : 0)) / (2 * B) / tau;
        for (let k = 0; k < DE; k++) gu[k] += g * z[i][k];
      }
      const gh = gu.map((x, k) => x - dotp(gu, u[j]) * u[j][k]).map((x) => x / nrm(ht[j]));
      for (let a = 0; a < DE; a++) for (let b = 0; b < DL; b++) gT[a][b] += gh[a] * Y[j][b];
    }
    for (const [Wm, g, m, v] of [[Wi, gI, mI, vI], [Wt, gT, mT, vT]] as [Mat, Mat, Mat, Mat][]) {
      for (let a = 0; a < DE; a++) for (let b = 0; b < DL; b++) {
        m[a][b] = 0.9 * m[a][b] + 0.1 * g[a][b]; v[a][b] = 0.999 * v[a][b] + 0.001 * g[a][b] ** 2;
        Wm[a][b] -= (lr * (m[a][b] / (1 - 0.9 ** st))) / (Math.sqrt(v[a][b] / (1 - 0.999 ** st)) + 1e-8);
      }
    }
  }
  return { w, Wi, Wt, loss: tail.reduce((a, b) => a + b, 0) / tail.length };
}
/** zero-shot top-1: held-out noisy images of every concept against one fresh caption of every concept */
export function clipAccuracy(m: { w: World; Wi: Mat; Wt: Mat }, seed: number) {
  const r = rng(seed * 55711 + 3), caps = Array.from({ length: K }, (_, k) => { const h = mv(m.Wt, cap(m.w, k, r)); return h.map((x) => x / nrm(h)); });
  let hit = 0, n = 0;
  for (let k = 0; k < K; k++) for (let q = 0; q < N_TEST; q++) {
    const h = mv(m.Wi, img(m.w, k, r)), zi = h.map((x) => x / nrm(h)), s = caps.map((c) => dotp(zi, c));
    n++; if (s.indexOf(Math.max(...s)) === k) hit++;
  }
  return hit / n;
}

/* ================= world 2: diffusion with an ideal denoiser ================= */
export const T = 1000, BETA0 = 1e-4, BETA1 = 0.02, AMP = 1, SD = 0.15;
export const betas = Array.from({ length: T }, (_, t) => BETA0 + ((BETA1 - BETA0) * t) / (T - 1));
export const abar: number[] = []; { let a = 1; for (const b of betas) { a *= 1 - b; abar.push(a); } }
/** cumulative signal at step t (t = -1 means a clean sample) */
export const ab = (t: number) => (t < 0 ? 1 : abar[t]);
const sig = (x: number) => 1 / (1 + Math.exp(-x));
/** posterior mean of the clean value for one bump (centre m) given x_t */
const muM = (m: number, x: number, a: number) => (m / SD ** 2 + (Math.sqrt(a) * x) / (1 - a)) / (1 / SD ** 2 + a / (1 - a));
/** the ideal clean-value prediction: unconditional (both bumps) or for the + bump only */
export const x0Hat = (x: number, t: number, cond: boolean) => {
  const a = ab(t);
  if (cond) return muM(AMP, x, a);
  const pPlus = sig((2 * Math.sqrt(a) * AMP * x) / (a * SD ** 2 + 1 - a));
  return pPlus * muM(AMP, x, a) + (1 - pPlus) * muM(-AMP, x, a);
};
/** DDIM sampler with `S` evenly spaced steps from pure noise; `w` is the guidance scale towards the + bump (null = unconditional) */
export function sample(seed: number, S: number, n: number, w: number | null) {
  const r = rng(seed * 9973 + S * 7 + (w === null ? 1 : Math.round(w * 10) + 3)), out: number[] = [];
  for (let i = 0; i < n; i++) {
    let x = gauss(r);
    for (let k = 0; k < S; k++) {
      const t = Math.round((T - 1) * (S - k) / S), tn = k === S - 1 ? -1 : Math.round((T - 1) * (S - k - 1) / S), a = ab(t), an = ab(tn);
      const eu = (x - Math.sqrt(a) * x0Hat(x, t, false)) / Math.sqrt(1 - a);
      const ec = (x - Math.sqrt(a) * x0Hat(x, t, true)) / Math.sqrt(1 - a);
      const eps = w === null ? eu : eu + w * (ec - eu), x0 = (x - Math.sqrt(1 - a) * eps) / Math.sqrt(a);
      x = Math.sqrt(an) * x0 + Math.sqrt(1 - an) * eps;
    }
    out.push(x);
  }
  return out;
}
export const BAND = 3 * SD;
export function stats(xs: number[]) {
  const n = xs.length, mean = xs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  const onMode = xs.filter((x) => Math.abs(Math.abs(x) - AMP) < BAND).length / n, between = xs.filter((x) => Math.abs(x) < AMP - BAND).length / n;
  const plus = xs.filter((x) => Math.abs(x - AMP) < BAND).length / n, over = xs.filter((x) => x > AMP + BAND).length / n;
  const inPlus = xs.filter((x) => Math.abs(x - AMP) < BAND), mp = inPlus.reduce((a, b) => a + b, 0) / Math.max(1, inPlus.length);
  const sdPlus = Math.sqrt(inPlus.reduce((a, b) => a + (b - mp) ** 2, 0) / Math.max(1, inPlus.length));
  return { mean, sd, onMode, between, plus, over, sdPlus, absMean: xs.reduce((a, b) => a + Math.abs(b), 0) / n };
}
