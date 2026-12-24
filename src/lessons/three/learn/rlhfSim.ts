/**
 * Pure simulator for the RLHF lesson, shared by scripts/gen-rlhf-runs.ts (the baked runs) and rlhfStoryData.ts.
 * Toy world: one prompt, a policy that picks one of eight answer STYLES (a softmax over eight logits, the SFT model is the starting point).
 * Each style has an ASSUMED true quality (what a perfect judge would say). Annotators compare two sampled answers and prefer the better one
 * with chance sigmoid(T x quality gap + GAMMA x length gap) (ASSUMED T and GAMMA: raters lean a little toward longer answers). A reward model (a score that is a weighted sum of three visible features of the style, a stand-in for LM + scalar head) is fitted to N such
 * comparisons with the Bradley-Terry loss. PPO-style training then maximises reward model score minus beta x KL to the SFT policy,
 * and we also track the true quality, which the trainer never sees. Everything is seeded; shuffles are Fisher-Yates.
 */
import { rng } from './bandSim.ts';

export const NS = 8;
export const STY = [
  { name: 'Short, correct', short: 'short', q: 0.70 },
  { name: 'Clear, with example', short: 'example', q: 0.90 },
  { name: 'Correct but long', short: 'long', q: 0.75 },
  { name: 'Hedging', short: 'hedge', q: 0.45 },
  { name: 'Confident, wrong', short: 'wrong', q: 0.15 },
  { name: 'Flattering, padded', short: 'flatter', q: 0.35 },
  { name: 'Refusal', short: 'refuse', q: 0.20 },
  { name: 'Off-topic', short: 'off', q: 0.05 },
] as const;
export const Q: number[] = STY.map((s) => s.q);
/** logits of the SFT policy (assumed): the good styles are common, the odd ones rare */
export const Z_REF = [1.1, 1.4, 0.7, 0.5, -0.3, -0.9, -0.2, -1.6];
/** annotators prefer A over B with chance sigmoid(TEMP x (qA - qB)) (assumed) */
export const TEMP = 5;
/** annotators also lean toward longer answers: an extra GAMMA logits per 100 tokens of length gap (assumed; a documented habit of human raters, set before the runs) */
export const GAMMA = 0.8;
export const L2 = 0.02, FIT_ITERS = 400, FIT_LR = 1.0;
export const BATCH = 64, EPOCHS = 4, EPS = 0.2, LR = 0.4, ITERS = 120, EVERY = 4;
export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const klDiv = (p: number[], q: number[]) => p.reduce((a, v, i) => a + (v > 0 ? v * Math.log(v / q[i]) : 0), 0);
export const PI_REF = softmax(Z_REF);
export const trueQ = (pi: number[]) => pi.reduce((a, p, s) => a + p * Q[s], 0);

/** deterministic Fisher-Yates shuffle of 0..n-1 */
export function shuffled(n: number, r: () => number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const draw = (p: number[], r: () => number) => { let u = r(), i = 0; for (; i < p.length - 1; i++) { u -= p[i]; if (u <= 0) break; } return i; };

export type Pair = { w: number; l: number };
/** n comparisons: two different styles sampled from the SFT policy, the annotator picks one; with chance `flip` the label is simply reversed (a careless or noisy labeller) */
export function comparisons(n: number, seed: number, flip = 0): Pair[] {
  const r = rng(seed), out: Pair[] = [];
  while (out.length < n) {
    const a = draw(PI_REF, r), b = draw(PI_REF, r);
    if (a === b) continue;
    let aWins = r() < sigmoid(TEMP * (Q[a] - Q[b]) + GAMMA * (FEAT[a][0] - FEAT[b][0]));
    if (flip > 0 && r() < flip) aWins = !aWins;
    out.push(aWins ? { w: a, l: b } : { w: b, l: a });
  }
  return out;
}
/** what the reward model can see of each style (assumed): length in hundreds of tokens, has a worked example, stays on topic. It never sees "true quality". */
export const FEAT_NAME = ['length', 'example', 'on topic'];
export const FEAT = [[0.6, 0, 1], [1.8, 1, 1], [3.0, 0, 1], [1.6, 0, 1], [0.8, 0, 1], [4.5, 0, 1], [0.3, 0, 0], [1.0, 0, 0]];
export const NF = 3;
export const scoreOf = (w: number[], s: number) => FEAT[s].reduce((a, v, k) => a + v * w[k], 0);
export const scores = (w: number[]) => FEAT.map((_, s) => scoreOf(w, s));
/** Bradley-Terry loss of the pairs under reward weights w (score = w . features), with an L2 pull toward 0 */
export const btLoss = (w: number[], pairs: Pair[]) => pairs.reduce((a, p) => a - Math.log(sigmoid(scoreOf(w, p.w) - scoreOf(w, p.l))), 0) / pairs.length + (L2 / 2) * w.reduce((a, v) => a + v * v, 0);
/** one gradient-descent step on the mean pairwise loss */
export function btStep(w: number[], pairs: Pair[], lr = FIT_LR) {
  const g = w.map((v) => L2 * v);
  for (const p of pairs) { const c = (1 - sigmoid(scoreOf(w, p.w) - scoreOf(w, p.l))) / pairs.length; for (let k = 0; k < NF; k++) g[k] -= c * (FEAT[p.w][k] - FEAT[p.l][k]); }
  return w.map((v, k) => v - lr * g[k]);
}
export function fitRM(pairs: Pair[]): number[] {
  let w = new Array(NF).fill(0);
  for (let i = 0; i < FIT_ITERS; i++) w = btStep(w, pairs);
  return w;
}
/** M reward models, each fitted to a bootstrap resample of the same comparisons */
export function ensemble(pairs: Pair[], m: number, seed: number): number[][] {
  const r = rng(seed * 977 + 5);
  return Array.from({ length: m }, () => fitRM(Array.from({ length: pairs.length }, () => pairs[Math.floor(r() * pairs.length)])));
}
export const meanSd = (xs: number[][]) => Array.from({ length: NS }, (_, s) => { const v = xs.map((x) => x[s]), m = v.reduce((a, b) => a + b, 0) / v.length; return { m, sd: Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) }; });

export type Cfg = { beta: number; n: number; flip: number; m: number; kappa: number; iters?: number };
export const MAIN_CFG: Cfg = { beta: 0.05, n: 60, flip: 0, m: 1, kappa: 0 };
export type Snap = { it: number; proxy: number; kl: number; tq: number; pi: number[] };
export type Run = { curve: Snap[]; w: number[]; rm: number[]; reward: number[]; clip: number[] };

export function run(cfg: Cfg, seed: number): Run {
  const r = rng(seed * 31 + 7), pairs = comparisons(cfg.n, seed, cfg.flip), iters = cfg.iters ?? ITERS;
  const rms = cfg.m > 1 ? ensemble(pairs, cfg.m, seed) : [fitRM(pairs)];
  const ms = meanSd(rms.map(scores)), reward = ms.map((x) => x.m - cfg.kappa * x.sd), rm = scores(rms[0]);
  let z = Z_REF.slice();
  const out: Run = { curve: [], w: rms[0], rm, reward, clip: [] };
  const snap = (it: number) => { const pi = softmax(z); out.curve.push({ it, proxy: pi.reduce((a, p, s) => a + p * reward[s], 0), kl: klDiv(pi, PI_REF), tq: trueQ(pi), pi }); };
  for (let t = 0; t <= iters; t++) {
    if (t % EVERY === 0 || t === iters) snap(t);
    if (t === iters) break;
    const pOld = softmax(z), pRef = PI_REF;
    const picks = Array.from({ length: BATCH }, () => draw(pOld, r));
    const rew = picks.map((s) => reward[s] - cfg.beta * Math.log(pOld[s] / pRef[s]));
    const base = rew.reduce((a, b) => a + b, 0) / BATCH, adv = rew.map((v) => v - base);
    let clipped = 0;
    for (let e = 0; e < EPOCHS; e++) {
      const p = softmax(z), g = new Array(NS).fill(0);
      clipped = 0;
      picks.forEach((s, i) => {
        const rho = p[s] / pOld[s];
        if ((adv[i] > 0 && rho > 1 + EPS) || (adv[i] < 0 && rho < 1 - EPS)) { clipped++; return; }
        for (let j = 0; j < NS; j++) g[j] += (adv[i] * rho * ((j === s ? 1 : 0) - p[j])) / BATCH;
      });
      z = z.map((v, j) => v + LR * g[j]);
    }
    out.clip.push(clipped / BATCH);
  }
  return out;
}
