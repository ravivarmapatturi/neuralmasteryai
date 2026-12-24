/**
 * Pure simulator for the DPO lesson, shared by scripts/gen-dpo-runs.ts (the baked runs) and dpoStoryData.ts. Seeded; no imports besides the rng.
 * World: P prompts, each with K candidate replies. A reply has D features (feature 0 is its length, standardised). The policy is a softmax over a
 * prompt's K replies of theta . features, so one parameter vector is shared by every prompt. The true quality of a reply is wStar . features
 * (wStar[0] = 0: length carries no quality). A labeller prefers a reply with probability sigmoid(difference of its score), where its score is
 * the quality plus lam * length-feature (lam = 0 is an unbiased labeller).
 */
import { rng } from './bandSim.ts';

export const D = 8, K = 6, P_TR = 40, P_TE = 200, N_PAIRS = 100, STEPS = 300, EVERY = 10, LR = 0.03, BATCH = 64;
export const LEN_MEAN = 70, LEN_SD = 30;

const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const sig = (z: number) => 1 / (1 + Math.exp(-z));
const dot = (a: number[], b: number[]) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

export type World = { wStar: number[]; thRef: number[]; trF: number[][][]; teF: number[][][]; trLen: number[][]; teLen: number[][] };
function prompts(r: () => number, n: number) {
  const F: number[][][] = [], L: number[][] = [];
  for (let p = 0; p < n; p++) {
    const fs: number[][] = [], ls: number[] = [];
    for (let k = 0; k < K; k++) {
      const len = Math.min(150, Math.max(10, Math.round(LEN_MEAN + LEN_SD * gauss(r))));
      fs.push([(len - LEN_MEAN) / LEN_SD, ...Array.from({ length: D - 1 }, () => gauss(r))]);
      ls.push(len);
    }
    F.push(fs); L.push(ls);
  }
  return { F, L };
}
export function world(seed: number): World {
  const r = rng(seed * 7919 + 17);
  const wStar = [0, ...Array.from({ length: D - 1 }, () => 0.5 * gauss(r))];
  const thRef = wStar.map((w, i) => (i === 0 ? 0 : 0.25 * w + 0.3 * gauss(r)));
  const tr = prompts(r, P_TR), te = prompts(r, P_TE);
  return { wStar, thRef, trF: tr.F, teF: te.F, trLen: tr.L, teLen: te.L };
}

/** log-probabilities of the K replies of one prompt */
export function logp(th: number[], F: number[][]): number[] {
  const z = F.map((f) => dot(th, f)), m = Math.max(...z), lz = m + Math.log(z.reduce((s, v) => s + Math.exp(v - m), 0));
  return z.map((v) => v - lz);
}
export const probs = (th: number[], F: number[][]) => logp(th, F).map(Math.exp);
const draw = (r: () => number, p: number[], not = -1) => { let u = r() * (not >= 0 ? 1 - p[not] : 1), a = 0; for (let k = 0; k < p.length; k++) { if (k === not) continue; a += p[k]; if (u < a) return k; } return p.length - 1 === not ? p.length - 2 : p.length - 1; };

export type Pair = { x: number; w: number; l: number };
/** score used by the labeller: quality plus lam times the length feature */
export const score = (W: World, f: number[], lam: number) => dot(W.wStar, f) + lam * f[0];
/** n labelled pairs: prompts uniform, two different replies drawn from policy th, the labeller picks one with a Bradley-Terry coin */
export function makePairs(W: World, th: number[], n: number, lam: number, seed: number): Pair[] {
  const r = rng(seed), out: Pair[] = [];
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * P_TR), p = probs(th, W.trF[x]), a = draw(r, p), b = draw(r, p, a);
    const aWins = r() < sig(score(W, W.trF[x][a], lam) - score(W, W.trF[x][b], lam));
    out.push(aWins ? { x, w: a, l: b } : { x, w: b, l: a });
  }
  return out;
}

export const dpoH = (W: World, th: number[], beta: number, q: Pair) => {
  const F = W.trF[q.x], lp = logp(th, F), lr = logp(W.thRef, F);
  return beta * ((lp[q.w] - lr[q.w]) - (lp[q.l] - lr[q.l]));
};

/** Adam on a vector; returns the update function */
function adam(n: number, lr: number) {
  const m = new Array(n).fill(0), v = new Array(n).fill(0); let t = 0;
  return (th: number[], g: number[]) => { t++; for (let i = 0; i < n; i++) { m[i] = 0.9 * m[i] + 0.1 * g[i]; v[i] = 0.999 * v[i] + 0.001 * g[i] * g[i]; th[i] -= (lr * (m[i] / (1 - 0.9 ** t))) / (Math.sqrt(v[i] / (1 - 0.999 ** t)) + 1e-8); } };
}
/** gradient of the mean DPO loss: -beta * sigmoid(-h) * (phi_w - phi_l), the log-normaliser cancels */
export function dpoGrad(W: World, th: number[], beta: number, pairs: Pair[]) {
  const g = new Array(D).fill(0);
  for (const q of pairs) { const wgt = beta * sig(-dpoH(W, th, beta, q)), F = W.trF[q.x]; for (let i = 0; i < D; i++) g[i] -= (wgt * (F[q.w][i] - F[q.l][i])) / pairs.length; }
  return g;
}
export const dpoLoss = (W: World, th: number[], beta: number, pairs: Pair[]) => pairs.reduce((s, q) => s - Math.log(sig(dpoH(W, th, beta, q))), 0) / pairs.length;

/** Bradley-Terry reward model: w-hat . features fitted to the pairs (logistic regression, small L2) */
export function fitRM(W: World, pairs: Pair[]) {
  const w = new Array(D).fill(0), up = adam(D, 0.05);
  for (let s = 0; s < 500; s++) {
    const g = w.map((v) => 0.01 * v);
    for (const q of pairs) { const F = W.trF[q.x], d = F[q.w].map((v, i) => v - F[q.l][i]), c = sig(-dot(w, d)); for (let i = 0; i < D; i++) g[i] -= (c * d[i]) / pairs.length; }
    up(w, g);
  }
  return w;
}

export type Snap = { step: number; q: number; kl: number; win: number; len: number; cho: number; rej: number; fell: number };
/** exact evaluation on the held-out prompts, plus chosen / rejected log-ratios on the training pairs */
export function evalPolicy(W: World, th: number[], pairs: Pair[], lam = 0) {
  let q = 0, kl = 0, win = 0, winL = 0, len = 0;
  for (let p = 0; p < P_TE; p++) {
    const F = W.teF[p], lp = logp(th, F), lr = logp(W.thRef, F), pi = lp.map(Math.exp), pr = lr.map(Math.exp);
    const ql = F.map((f) => dot(W.wStar, f)), sl = F.map((f) => score(W, f, lam));
    for (let a = 0; a < K; a++) {
      q += pi[a] * ql[a]; kl += pi[a] * (lp[a] - lr[a]); len += pi[a] * W.teLen[p][a];
      for (let b = 0; b < K; b++) { win += pi[a] * pr[b] * sig(ql[a] - ql[b]); winL += pi[a] * pr[b] * sig(sl[a] - sl[b]); }
    }
  }
  let cho = 0, rej = 0, fell = 0, both = 0;
  for (const pr of pairs) { const F = W.trF[pr.x], lp = logp(th, F), lr = logp(W.thRef, F), c = lp[pr.w] - lr[pr.w], j = lp[pr.l] - lr[pr.l]; cho += c / pairs.length; rej += j / pairs.length; if (c < 0) fell += 1 / pairs.length; if (c < 0 && j < 0) both += 1 / pairs.length; }
  return { q: q / P_TE, kl: kl / P_TE, win: win / P_TE, winL: winL / P_TE, len: len / P_TE, cho, rej, fell, both };
}

export type Run = { th: number[]; curve: Snap[] };
const snap = (W: World, th: number[], pairs: Pair[], step: number, lam: number): Snap => { const e = evalPolicy(W, th, pairs, lam); return { step, q: e.q, kl: e.kl, win: e.win, len: e.len, cho: e.cho, rej: e.rej, fell: e.fell }; };

/** DPO: full-batch Adam on the offline pairs, from the reference policy; th0 lets a later round continue from the current policy */
export function trainDPO(W: World, pairs: Pair[], beta: number, steps = STEPS, th0?: number[], lam = 0): Run {
  const th = (th0 ?? W.thRef).slice(), up = adam(D, LR), curve: Snap[] = [snap(W, th, pairs, 0, lam)];
  for (let s = 1; s <= steps; s++) { up(th, dpoGrad(W, th, beta, pairs)); if (s % EVERY === 0) curve.push(snap(W, th, pairs, s, lam)); }
  return { th, curve };
}
/** reward model, then sampled policy gradient on the model's score minus a KL penalty (no critic, no clipping): the "PPO-style" baseline */
export function trainRMPG(W: World, pairs: Pair[], beta: number, seed: number, steps = STEPS, lam = 0): Run & { w: number[] } {
  const w = fitRM(W, pairs), th = W.thRef.slice(), up = adam(D, LR), r = rng(seed), curve: Snap[] = [snap(W, th, pairs, 0, lam)];
  for (let s = 1; s <= steps; s++) {
    const xs: number[] = [], ys: number[] = [], A: number[] = [];
    for (let b = 0; b < BATCH; b++) {
      const x = Math.floor(r() * P_TR), F = W.trF[x], lp = logp(th, F), lr = logp(W.thRef, F), y = draw(r, lp.map(Math.exp));
      xs.push(x); ys.push(y); A.push(dot(w, F[y]) - beta * (lp[y] - lr[y]));
    }
    const mA = A.reduce((a, c) => a + c, 0) / BATCH, g = new Array(D).fill(0);
    for (let b = 0; b < BATCH; b++) { const F = W.trF[xs[b]], p = probs(th, F), adv = A[b] - mA; for (let i = 0; i < D; i++) { let pb = 0; for (let k = 0; k < K; k++) pb += p[k] * F[k][i]; g[i] -= (adv * (F[ys[b]][i] - pb)) / BATCH; } }
    up(th, g); if (s % EVERY === 0) curve.push(snap(W, th, pairs, s, lam));
  }
  return { th, curve, w };
}
