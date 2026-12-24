/**
 * Pure simulator for the RL-for-reasoning (GRPO) lesson, shared by scripts/gen-grpo-runs.ts (the baked runs) and grpoStoryData.ts.
 * A toy policy picks one of five reasoning "strategies" (a softmax over five logits). Each strategy has an ASSUMED chance of producing a
 * correct final answer on easy, medium and hard prompts, and an ASSUMED length in tokens. A verifier gives 1 or 0. Training is GRPO:
 * eight answers per prompt, advantages relative to the group, a clipped surrogate and a KL leash to the starting policy.
 * Everything is seeded; a Fisher-Yates shuffle is used for the deterministic prompt order.
 */
import { rng } from './bandSim.ts';

export const NSTRAT = 5;
export const STRAT = [
  { name: 'Immediate answer', short: 'guess', len: 12 },
  { name: 'Short working', short: 'short', len: 60 },
  { name: 'Step by step + check', short: 'check', len: 180 },
  { name: 'Ramble, no answer', short: 'ramble', len: 400 },
  { name: 'Memorised trick', short: 'trick', len: 40 },
] as const;
export const CLASS_NAME = ['easy', 'medium', 'hard'] as const;
/** share of training prompts in each class */
export const CLASS_W = [0.4, 0.4, 0.2];
/** assumed chance that each strategy gives a correct final answer, by prompt class (strict checker) */
export const PS: number[][] = [[0.70, 0.20, 0.00], [0.90, 0.50, 0.01], [0.97, 0.80, 0.04], [0.03, 0.03, 0.01], [0.55, 0.55, 0.12]];
/** assumed chance that a rambling answer is accepted by a LENIENT checker (the right number appears somewhere in a wall of numbers) */
export const LENIENT_RAMBLE = 0.85;
export const Z0 = [1.0, 0.6, -0.2, 0.3, -1.0];
export const G = 8, B = 8, EPS = 0.2, DELTA = 1e-4, EPOCHS = 2, STEPS = 150, EVERY = 5, LEN_REF = 100, MAX_TRIES = 6;
export const LR = 0.25;
export const KS = [1, 2, 4, 8, 16, 32, 64];

export type Cfg = { beta: number; filter: boolean; lenNorm: boolean; lenient: boolean; steps?: number; lr?: number };
export const MAIN_CFG: Cfg = { beta: 0.05, filter: false, lenNorm: false, lenient: false };

export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const entropyBits = (p: number[]) => -p.reduce((a, v) => a + (v > 0 ? v * Math.log2(v) : 0), 0);
export const klDiv = (p: number[], q: number[]) => p.reduce((a, v, i) => a + (v > 0 ? v * Math.log(v / q[i]) : 0), 0);
export const passAt = (q: number, k: number) => 1 - (1 - q) ** k;
/** chance that one sample is correct on a prompt of class c, under a table of strategy success chances */
export const qOf = (pi: number[], c: number, table: number[][] = PS) => pi.reduce((a, v, s) => a + v * table[s][c], 0);
export const checkTable = (lenient: boolean) => (lenient ? PS.map((r, s) => (s === 3 ? [LENIENT_RAMBLE, LENIENT_RAMBLE, LENIENT_RAMBLE] : r)) : PS);
export const meanLen = (pi: number[]) => pi.reduce((a, v, s) => a + v * STRAT[s].len, 0);

/** deterministic Fisher-Yates shuffle of 0..n-1 */
export function shuffled(n: number, r: () => number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** group-relative advantages: (r - mean) / (std + delta), population std; all zero when every reward is equal */
export function advantages(r: number[]): { mean: number; std: number; adv: number[] } {
  const mean = r.reduce((a, b) => a + b, 0) / r.length, std = Math.sqrt(r.reduce((a, b) => a + (b - mean) ** 2, 0) / r.length);
  return { mean, std, adv: r.map((v) => (v - mean) / (std + DELTA)) };
}

/** one clipped-surrogate gradient step on the logits for a list of samples (strategy index, advantage); returns new logits, gradient and clipped count */
export function gradStep(z: number[], zRef: number[], pOld: number[], samples: { s: number; A: number }[], total: number, beta: number, lenNorm: boolean, lr: number) {
  const p = softmax(z), pr = softmax(zRef), g = new Array(NSTRAT).fill(0);
  let clipped = 0;
  for (const { s, A } of samples) {
    const rho = p[s] / pOld[s];
    if ((A > 0 && rho > 1 + EPS) || (A < 0 && rho < 1 - EPS)) { clipped++; continue; }
    const w = lenNorm ? LEN_REF / STRAT[s].len : 1;
    for (let j = 0; j < NSTRAT; j++) g[j] += (w * A * rho * ((j === s ? 1 : 0) - p[j])) / total;
  }
  const kl = klDiv(p, pr);
  for (let j = 0; j < NSTRAT; j++) g[j] -= beta * p[j] * (Math.log(p[j] / pr[j]) - kl);
  return { z: z.map((v, j) => v + lr * g[j]), g, clipped };
}

export type Snap = { step: number; p1: number; chk: number; pk: number[]; ent: number; len: number; pi: number[]; kl: number; byClass: number[] };
export type Run = { curve: Snap[]; zero: number[]; clip: number[]; roll: number[]; rew: number[] };

export function snap(z: number[], zRef: number[], step: number, lenient: boolean): Snap {
  const pi = softmax(z), q = CLASS_W.map((_, c) => qOf(pi, c)), qc = CLASS_W.map((_, c) => qOf(pi, c, checkTable(lenient)));
  const mix = (f: (v: number) => number) => CLASS_W.reduce((a, w, c) => a + w * f(q[c]), 0);
  return { step, p1: mix((v) => v), chk: CLASS_W.reduce((a, w, c) => a + w * qc[c], 0), pk: KS.map((k) => mix((v) => passAt(v, k))), ent: entropyBits(pi), len: meanLen(pi), pi, kl: klDiv(pi, softmax(zRef)), byClass: q };
}

export function run(cfg: Cfg, seed: number): Run {
  const r = rng(seed), steps = cfg.steps ?? STEPS, lr = cfg.lr ?? LR, table = checkTable(cfg.lenient), zRef = Z0.slice();
  let z = Z0.slice();
  const out: Run = { curve: [], zero: [], clip: [], roll: [], rew: [] };
  const draw = (p: number[]) => { let u = r(), i = 0; for (; i < p.length - 1; i++) { u -= p[i]; if (u <= 0) break; } return i; };
  for (let t = 0; t <= steps; t++) {
    if (t % EVERY === 0 || t === steps) out.curve.push(snap(z, zRef, t, cfg.lenient));
    if (t === steps) break;
    const pOld = softmax(z), samples: { s: number; A: number }[] = [];
    let zero = 0, roll = 0, rewSum = 0;
    for (let b = 0; b < B; b++) {
      let picks: number[] = [], rw: number[] = [], tries = 0, mixed = false;
      do {
        tries++;
        const c = draw(CLASS_W);
        picks = Array.from({ length: G }, () => draw(pOld));
        rw = picks.map((s) => (r() < table[s][c] ? 1 : 0));
        mixed = rw.some((v) => v !== rw[0]);
      } while (cfg.filter && !mixed && tries < MAX_TRIES);
      roll += tries * G;
      const { std, adv } = advantages(rw);
      if (std === 0) zero++;
      rewSum += rw.reduce((a, v) => a + v, 0) / G;
      picks.forEach((s, i) => samples.push({ s, A: adv[i] }));
    }
    let clipped = 0;
    for (let e = 0; e < EPOCHS; e++) { const u = gradStep(z, zRef, pOld, samples, B * G, cfg.beta, cfg.lenNorm, lr); z = u.z; if (e === EPOCHS - 1) clipped = u.clipped; }
    out.zero.push(zero / B); out.clip.push(clipped / samples.length); out.roll.push(roll); out.rew.push(rewSum / B);
  }
  return out;
}
