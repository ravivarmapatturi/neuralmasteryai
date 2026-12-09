import { randn, rng } from './ml2Common';

/** 8 users × 8 movies; true taste = 2 hidden factors (action vs romance, light vs serious). */
export const MOVIES = ['Heat', 'Ronin', 'Speed', 'Alien', 'Notebook', 'Amelie', 'Up', 'Titanic'];
export const USERS = ['Ana', 'Ben', 'Cara', 'Dev', 'Eli', 'Fay', 'Gus', 'Hana'];
const r = rng(17);
const IF = [[1, 0.2], [0.9, -0.1], [0.8, 0.6], [0.7, -0.6], [-0.9, -0.2], [-0.7, 0.7], [-0.2, 0.9], [-0.8, -0.5]];
const UF0 = [[1, 0], [0.8, 0.5], [-0.9, 0.1], [-0.6, 0.7], [0.1, 0.9], [0.9, -0.6], [-1, -0.4], [0.3, -0.8]];
/** 40 users: the 8 named ones plus 32 more with random tastes */
export const NU = 40;
const UF = [...UF0, ...Array.from({ length: NU - 8 }, () => { const a = r() * 2 * Math.PI; return [Math.cos(a), Math.sin(a)]; })];
export const TRUE = UF.map((u) => IF.map((v) => Math.max(1, Math.min(5, 3 + 1.6 * (u[0] * v[0] + u[1] * v[1]) + 0.3 * randn(r)))));
/** observed ratings (about 60%), the rest split into a held-out test set */
export const OBS: [number, number, number][] = [];
export const TEST: [number, number, number][] = [];
TRUE.forEach((row, u) => row.forEach((v, i) => { const x = r(); const rt = Math.round(v); if (x < 0.6) OBS.push([u, i, rt]); else if (x < 0.85) TEST.push([u, i, rt]); }));
const rmse = (pred: (u: number, i: number) => number) => Math.sqrt(TEST.reduce((s, [u, i, y]) => s + (pred(u, i) - y) ** 2, 0) / TEST.length);
export const MU = OBS.reduce((s, x) => s + x[2], 0) / OBS.length;
/** baseline: global mean + regularized user and item biases */
const bu = new Array(NU).fill(0), bi = new Array(8).fill(0);
for (let it = 0; it < 20; it++) {
  for (let i = 0; i < 8; i++) { const rs = OBS.filter((x) => x[1] === i); bi[i] = rs.reduce((s, [u, , y]) => s + y - MU - bu[u], 0) / (rs.length + 5); }
  for (let u = 0; u < NU; u++) { const rs = OBS.filter((x) => x[0] === u); bu[u] = rs.reduce((s, [, i, y]) => s + y - MU - bi[i], 0) / (rs.length + 5); }
}
export const BASE = { mean: rmse(() => MU), bias: rmse((u, i) => MU + bu[u] + bi[i]) };

/** Matrix factorization by SGD: r̂ = μ + b_u + b_i + p_u·q_i */
export function mf(k = 2, epochs = 60, lr = 0.05, lam = 0.05) {
  const rr = rng(5);
  const P = UF.map(() => Array.from({ length: k }, () => 0.1 * randn(rr))), Q = MOVIES.map(() => Array.from({ length: k }, () => 0.1 * randn(rr)));
  const b1 = [...bu], b2 = [...bi];
  const pred = (u: number, i: number) => MU + b1[u] + b2[i] + P[u].reduce((s, p, f) => s + p * Q[i][f], 0);
  const hist: { epoch: number; train: number; test: number; P: number[][]; Q: number[][] }[] = [];
  for (let e = 0; e <= epochs; e++) {
    if (e > 0) for (const [u, i, y] of OBS) {
      const err = y - pred(u, i);
      b1[u] += lr * (err - lam * b1[u]); b2[i] += lr * (err - lam * b2[i]);
      for (let f = 0; f < k; f++) { const pu = P[u][f], qi = Q[i][f]; P[u][f] += lr * (err * qi - lam * pu); Q[i][f] += lr * (err * pu - lam * qi); }
    }
    if (e % 5 === 0) hist.push({ epoch: e, train: Math.sqrt(OBS.reduce((s, [u, i, y]) => s + (pred(u, i) - y) ** 2, 0) / OBS.length), test: rmse(pred), P: P.map((x) => [...x]), Q: Q.map((x) => [...x]) });
  }
  return hist;
}
export const MF = mf();
const fin = MF.at(-1)!;
/** retrieval: score every movie for a user by dot product of embeddings */
export const topK = (u: number, k = 3) => MOVIES.map((_, i) => ({ i, s: fin.P[u].reduce((a, p, f) => a + p * fin.Q[i][f], 0) })).sort((a, b) => b.s - a.s).slice(0, k);
export const rated = (u: number, i: number) => OBS.some((x) => x[0] === u && x[1] === i);
