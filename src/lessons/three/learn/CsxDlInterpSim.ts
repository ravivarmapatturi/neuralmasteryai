/** Deep-learning interpretability toys: saturated saliency vs integrated gradients, probe vs ablation, superposition + a trained SAE. */

const rng = (seed: number) => { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
const sig = (z: number) => 1 / (1 + Math.exp(-z));

/* ---------- saliency vs integrated gradients on F(x) = sigmoid(w·x - 2) ---------- */
export const W = [3.0, 2.0, 0.5];
export const X = [2.0, 1.5, 1.0];
export const F = (x: number[]) => sig(x.reduce((s, v, i) => s + v * W[i], 0) - 2);
const grad = (x: number[]) => { const f = F(x); return W.map((w) => w * f * (1 - f)); };
export function attributions(steps = 40) {
  const sal = grad(X).map((g, i) => g * X[i]); // gradient × input at the endpoint
  const ig = [0, 0, 0];
  for (let k = 1; k <= steps; k++) {
    const a = (k - 0.5) / steps, g = grad(X.map((v) => a * v)); // midpoint Riemann sum
    g.forEach((gi, i) => { ig[i] += (X[i] * gi) / steps; });
  }
  const gap = F(X) - F([0, 0, 0]);
  return { sal, ig, fx: F(X), f0: F([0, 0, 0]), gap, salSum: sal.reduce((s, v) => s + v, 0), igSum: ig.reduce((s, v) => s + v, 0) };
}
export const pathF = (a: number) => F(X.map((v) => a * v));

/* ---------- probe vs causal ablation ---------- */
/** 60 tokens. Hidden h = [plural direction, sentiment direction, noise]. The output head reads only the sentiment direction. */
export const TOKENS = (() => {
  const r = rng(9);
  return Array.from({ length: 60 }, () => {
    const plural = r() < 0.5 ? 1 : 0, pos = r() < 0.5 ? 1 : 0;
    const h = [(plural ? 1 : -1) * (0.6 + r() * 0.6), (pos ? 1 : -1) * (0.6 + r() * 0.6), (r() - 0.5) * 1.6];
    return { plural, pos, h };
  });
})();
export const outputHead = (h: number[]) => (h[1] > 0 ? 1 : 0);
/** Least-squares linear probe for `plural` on all 3 hidden dims, thresholded at 0.5. */
export function probe() {
  // fit w minimizing sum (w·[1,h] - y)^2 via normal equations (4x4)
  const n = 4, A = Array.from({ length: n }, () => Array(n).fill(0)), b = Array(n).fill(0);
  TOKENS.forEach((t) => { const z = [1, ...t.h]; for (let i = 0; i < n; i++) { b[i] += z[i] * t.plural; for (let j = 0; j < n; j++) A[i][j] += z[i] * z[j]; } });
  const w = gaussSolve(A, b);
  const acc = TOKENS.filter((t) => ((w[0] + w[1] * t.h[0] + w[2] * t.h[1] + w[3] * t.h[2]) > 0.5 ? 1 : 0) === t.plural).length / TOKENS.length;
  return { w, acc };
}
export type Ablate = 'none' | 'plural direction' | 'sentiment direction';
export function ablate(which: Ablate) {
  const flips = TOKENS.filter((t) => {
    const h = [...t.h];
    if (which === 'plural direction') h[0] = 0;
    if (which === 'sentiment direction') h[1] = 0;
    return outputHead(h) !== outputHead(t.h);
  }).length;
  return { flips, rate: flips / TOKENS.length };
}
function gaussSolve(A: number[][], b: number[]) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}

/* ---------- superposition: 3 sparse features stored in 2 neurons; an SAE recovers them ---------- */
export const DIRS = [0, 1, 2].map((k) => [Math.cos(Math.PI / 2 + (k * 2 * Math.PI) / 3), Math.sin(Math.PI / 2 + (k * 2 * Math.PI) / 3)]);
export const SAMPLES = (() => {
  const r = rng(17);
  return Array.from({ length: 90 }, (_, i) => { const f = i % 3, m = 0.5 + r() * 0.8; return { f, m, h: [DIRS[f][0] * m, DIRS[f][1] * m] }; });
})();
/** Neuron k "fires" (activation > 0.2) for which features? Polysemantic if more than one. */
export function neuronResponds() {
  return [0, 1].map((k) => [0, 1, 2].filter((f) => SAMPLES.some((s) => s.f === f && Math.abs(s.h[k]) > 0.2)));
}
/** Tied sparse autoencoder: code = ReLU(E h + c), recon = Eᵀ code. Trained with plain gradient descent on MSE + λ·L1. */
export function trainSae(steps = 600, lr = 0.05, lam = 0.02) {
  const r = rng(5);
  // spread initialisation: three small vectors at evenly spaced angles from a random offset (avoids dead units)
  const off = r() * 2 * Math.PI;
  const E = [0, 1, 2].map((k) => [0.5 * Math.cos(off + (k * 2 * Math.PI) / 3), 0.5 * Math.sin(off + (k * 2 * Math.PI) / 3)]);
  const c = [0, 0, 0];
  const encode = (h: number[]) => E.map((e, k) => Math.max(0, e[0] * h[0] + e[1] * h[1] + c[k]));
  for (let s = 0; s < steps; s++) {
    const gE = E.map(() => [0, 0]), gc = [0, 0, 0];
    for (const smp of SAMPLES) {
      const z = encode(smp.h);
      const rec = [0, 1].map((d) => E.reduce((acc, e, k) => acc + e[d] * z[k], 0));
      const err = [rec[0] - smp.h[0], rec[1] - smp.h[1]];
      for (let k = 0; k < 3; k++) {
        // decoder part of tied weight
        for (let d = 0; d < 2; d++) gE[k][d] += 2 * err[d] * z[k];
        if (z[k] > 0) {
          const dz = 2 * (err[0] * E[k][0] + err[1] * E[k][1]) + lam;
          for (let d = 0; d < 2; d++) gE[k][d] += dz * smp.h[d];
          gc[k] += dz;
        }
      }
    }
    for (let k = 0; k < 3; k++) { for (let d = 0; d < 2; d++) E[k][d] -= (lr * gE[k][d]) / SAMPLES.length; c[k] -= (lr * gc[k]) / SAMPLES.length; }
  }
  const codes = SAMPLES.map((smp) => encode(smp.h));
  // match each SAE unit to the true feature it fires for most
  const unitFeat = [0, 1, 2].map((k) => { const tot = [0, 0, 0]; codes.forEach((z, i) => { tot[SAMPLES[i].f] += z[k]; }); return tot.indexOf(Math.max(...tot)); });
  const recovered = codes.filter((z, i) => z.some((v) => v > 0) && unitFeat[z.indexOf(Math.max(...z))] === SAMPLES[i].f).length / SAMPLES.length;
  const mse = SAMPLES.reduce((s, smp, i) => { const z = codes[i]; const rec = [0, 1].map((d) => E.reduce((a, e, k) => a + e[d] * z[k], 0)); return s + (rec[0] - smp.h[0]) ** 2 + (rec[1] - smp.h[1]) ** 2; }, 0) / SAMPLES.length;
  const avgActive = codes.reduce((s, z) => s + z.filter((v) => v > 1e-6).length, 0) / codes.length;
  return { E, c, unitFeat, recovered, mse, avgActive };
}
