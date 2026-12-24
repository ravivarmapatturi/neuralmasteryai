/**
 * Pure simulator for the training-pipeline lesson, shared by scripts/gen-tpl-runs.ts (the baked runs) and tplStoryData.ts. Seeded; no imports.
 * One small network (12 features + a 3-way task tag, 64 tanh units, 6 classes) goes through five stages, each a different kind of training on different data:
 *  1 pretrain: cross-entropy on a general task (tag 0) plus a little of the reasoning task (tag 2)
 *  2 mid-training: the same objective, a mixture that leans on the reasoning task, with some of the general task replayed
 *  3 SFT: cross-entropy on demonstrations of the instruction task (tag 1), 12 percent of whose labels were written wrongly
 *  4 preference: a DPO-style pairwise loss, chosen = the right answer, rejected = the SFT model's own wrong answer
 *  5 RL: group-relative policy gradient on the reasoning task, reward 1 for the exact right answer (a checkable reward)
 * Three probe tasks (general A, instruction B, reasoning C) are scored after every stage. Everything here is a made-up toy, not a language model.
 */
export const D = 12, NC = 6, H = 64, IN = D + 3, N_TEST = 300;
export const FLIP = 0.12, LEAK = 30, LEAK_REP = 10;

export const rng = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/** Fisher-Yates shuffle with a seeded generator (in place) */
export function shuffle<T>(a: T[], r: () => number): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export type Net = { W1: number[][]; b1: number[]; W2: number[][]; b2: number[] };
export type Ex = { x: number[]; y: number };
export const STAGES = ['pretrain', 'mid-training', 'SFT', 'preference', 'RL'] as const;
export const PROBES = ['A', 'B', 'C'] as const;
const clone = (n: Net): Net => ({ W1: n.W1.map((r) => r.slice()), b1: n.b1.slice(), W2: n.W2.map((r) => r.slice()), b2: n.b2.slice() });
function fwd(n: Net, x: number[]) {
  const h = n.W1.map((row, j) => Math.tanh(row.reduce((s, w, i) => s + w * x[i], n.b1[j])));
  const z = n.W2.map((row, c) => row.reduce((s, w, j) => s + w * h[j], n.b2[c]));
  const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0);
  return { h, p: e.map((v) => v / s) };
}
/** one gradient step given dL/dz of the output scores */
function back(n: Net, x: number[], h: number[], dz: number[], lr: number) {
  const dh = h.map((hj, j) => (1 - hj * hj) * dz.reduce((s, d, c) => s + d * n.W2[c][j], 0));
  for (let c = 0; c < NC; c++) { for (let j = 0; j < H; j++) n.W2[c][j] -= lr * dz[c] * h[j]; n.b2[c] -= lr * dz[c]; }
  for (let j = 0; j < H; j++) { for (let k = 0; k < IN; k++) n.W1[j][k] -= lr * dh[j] * x[k]; n.b1[j] -= lr * dh[j]; }
}
export const predict = (n: Net, x: number[]) => { const { p } = fwd(n, x); let b = 0; for (let c = 1; c < NC; c++) if (p[c] > p[b]) b = c; return b; };
const logp = (p: number[], c: number) => Math.log(Math.max(p[c], 1e-12));
const tagged = (f: number[], tag: number) => [...f, ...[0, 1, 2].map((t) => (t === tag ? 1 : 0))];
const argmax = (a: number[]) => a.reduce((b, v, i) => (v > a[b] ? i : b), 0);
const dot = (row: number[], f: number[]) => row.reduce((s, w, i) => s + w * f[i], 0);

export type World = { seed: number; Ta: number[][]; Tb: number[][]; Tc: number[][]; base: Net; test: Record<'A' | 'B' | 'C', Ex[]> };
const feats = (r: () => number) => Array.from({ length: D }, () => gauss(r));
const labelA = (w: { Ta: number[][] }, f: number[]) => argmax(w.Ta.map((row) => dot(row, f)));
const labelB = (w: { Tb: number[][] }, f: number[]) => argmax(w.Tb.map((row) => dot(row, f)));
const labelC = (w: { Tc: number[][] }, f: number[]) => argmax(w.Tc.map((row) => dot(row, f.map((v) => v * v - 1))));
const LAB = { A: labelA, B: labelB, C: labelC };
const TAG = { A: 0, B: 1, C: 2 } as const;
export function world(seed: number): World {
  const r = rng(seed * 7919 + 101);
  const mat = (n: number, m: number, s: number) => Array.from({ length: n }, () => Array.from({ length: m }, () => gauss(r) * s));
  const Ta = mat(NC, D, 1), Tb = mat(NC, D, 1), Tc = mat(NC, D, 1);
  const base: Net = { W1: mat(H, IN, 1 / Math.sqrt(IN)), b1: Array(H).fill(0), W2: mat(NC, H, 1 / Math.sqrt(H)), b2: Array(NC).fill(0) };
  const w = { seed, Ta, Tb, Tc, base, test: { A: [], B: [], C: [] } as World['test'] };
  for (const k of PROBES) w.test[k] = Array.from({ length: N_TEST }, () => { const f = feats(r); return { x: tagged(f, TAG[k]), y: LAB[k](w, f) }; });
  return w;
}
/** n training examples of one task; `flip` of the labels are replaced by a different random class (a wrong demonstration) */
function gen(w: World, k: 'A' | 'B' | 'C', n: number, r: () => number, flip = 0): Ex[] {
  return Array.from({ length: n }, () => {
    const f = feats(r); let y = LAB[k](w, f);
    if (flip > 0 && r() < flip) y = (y + 1 + Math.floor(r() * (NC - 1))) % NC;
    return { x: tagged(f, TAG[k]), y };
  });
}
function ce(n: Net, data: Ex[], epochs: number, lr: number, r: () => number) {
  const idx = data.map((_, i) => i);
  for (let e = 0; e < epochs; e++) { shuffle(idx, r); for (const i of idx) { const { x, y } = data[i], { h, p } = fwd(n, x); back(n, x, h, p.map((v, c) => v - (c === y ? 1 : 0)), lr); } }
}
export const acc = (n: Net, ex: Ex[]) => ex.reduce((s, e) => s + (predict(n, e.x) === e.y ? 1 : 0), 0) / ex.length;
export const right = (n: Net, ex: Ex[]) => ex.map((e) => (predict(n, e.x) === e.y ? 1 : 0));

/** DPO-style loss on (prompt, chosen w, rejected l) against a frozen reference model */
export const BETA = 0.5;
function dpo(n: Net, ref: Net, pairs: { x: number[]; w: number; l: number }[], epochs: number, lr: number, r: () => number) {
  const idx = pairs.map((_, i) => i);
  for (let e = 0; e < epochs; e++) {
    shuffle(idx, r);
    for (const i of idx) {
      const { x, w, l } = pairs[i], { h, p } = fwd(n, x), q = fwd(ref, x).p;
      const m = BETA * ((logp(p, w) - logp(q, w)) - (logp(p, l) - logp(q, l)));
      const g = -(1 - 1 / (1 + Math.exp(-m))) * BETA;
      back(n, x, h, Array.from({ length: NC }, (_, c) => g * ((c === w ? 1 : 0) - (c === l ? 1 : 0))), lr);
    }
  }
}
/** group-relative policy gradient: for each prompt sample G answers, reward 1 for the exact label, advantage = (reward - group mean) / (group sd + 0.1) */
function grpo(n: Net, prompts: Ex[], epochs: number, lr: number, G: number, r: () => number) {
  const idx = prompts.map((_, i) => i);
  for (let e = 0; e < epochs; e++) {
    shuffle(idx, r);
    for (const i of idx) {
      const { x, y } = prompts[i], { p } = fwd(n, x);
      const acts = Array.from({ length: G }, () => { let u = r(), c = 0; while (c < NC - 1 && u > p[c]) { u -= p[c]; c++; } return c; });
      const rw = acts.map((a) => (a === y ? 1 : 0)), mu = rw.reduce((a, b) => a + b, 0) / G;
      const sd = Math.sqrt(rw.reduce((s, v) => s + (v - mu) ** 2, 0) / G);
      if (sd === 0) continue;
      for (let g = 0; g < G; g++) { const { h, p: pp } = fwd(n, x); const adv = (rw[g] - mu) / (sd + 0.1); back(n, x, h, pp.map((v, c) => -adv * ((c === acts[g] ? 1 : 0) - v)), lr); }
    }
  }
}

export type Run = { nets: Net[]; leakIdx: number[]; rlX: number[][] };
/** run the five stages; with `mix` the RL prompts also hold 500 instruction-task and 500 general-task prompts (same checkable reward), the usual fix when RL on one task hurts the others; with `leak` the RL prompts also contain LEAK of the probe-C test items (a contaminated run) */
export function pipeline(w: World, leak = false, mix = false): Run {
  const r = rng(w.seed * 31 + 7), nets: Net[] = [];
  let n = clone(w.base);
  ce(n, shuffle([...gen(w, 'A', 3000, r), ...gen(w, 'C', 300, r)], r), 25, 0.03, r); nets.push(clone(n));
  ce(n, shuffle([...gen(w, 'C', 1500, r), ...gen(w, 'A', 800, r)], r), 15, 0.02, r); nets.push(clone(n));
  ce(n, shuffle([...gen(w, 'B', 400, r, FLIP), ...gen(w, 'A', 400, r), ...gen(w, 'C', 150, r)], r), 20, 0.02, r); nets.push(clone(n));
  const ref = clone(n), pr = gen(w, 'B', 1200, r), pairs: { x: number[]; w: number; l: number }[] = [];
  for (const e of pr) { const a = predict(ref, e.x); if (a !== e.y) pairs.push({ x: e.x, w: e.y, l: a }); }
  dpo(n, ref, pairs, 6, 0.003, r); nets.push(clone(n));
  const leakIdx = leak ? shuffle(Array.from({ length: N_TEST }, (_, i) => i), r).slice(0, LEAK) : [];
  const rlp = [...gen(w, 'C', 1200, r), ...(mix ? [...gen(w, 'B', 500, r), ...gen(w, 'A', 500, r)] : []), ...leakIdx.flatMap((i) => Array.from({ length: LEAK_REP }, () => ({ x: w.test.C[i].x.map((v, k) => (k < D ? v + 0.02 * (r() - 0.5) : v)), y: w.test.C[i].y })))];
  grpo(n, shuffle(rlp, r), 4, 0.002, 8, r); nets.push(clone(n));
  return { nets, leakIdx, rlX: rlp.map((e) => e.x) };
}
/** the training-set examples the DPO stage saw: only the SFT model's wrong answers become pairs (count reported by the generator) */
export const dist = (a: number[], b: number[]) => Math.hypot(...a.slice(0, D).map((v, i) => v - b[i]));
