/** Pure simulator for the supervised fine-tuning lesson, shared by scripts/gen-sft-runs.ts (the baked runs) and sftStoryData.ts. Seeded; no imports besides the rng. */
import { rng } from './bandSim.ts';

export const V = 8, D = 10;            // vocabulary of 8 tokens, 10 context features; the model is a V x D matrix W (80 weights): logits = W x
export const N_VAL = 400;              // held-out contexts for the SFT loss, and another 400 for the base-task loss
export const SHIFT = 1.5;              // size of the "assistant style" shift (a rank-1 change of the logits)
export const BATCH = 8;
export const EPOCHS = 30;
export const DEFAULT_LR = 0.01;

const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
type M = number[][];
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
const logits = (W: M, x: number[]) => W.map((row) => row.reduce((s, v, k) => s + v * x[k], 0));

/** Fisher-Yates shuffle with a seeded generator (in place) */
export function shuffle<T>(a: T[], r: () => number): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export type World = { W0: M; S: M; xVal: number[][]; xBase: number[][]; seed: number };
/** the pretrained model is W0: it IS the base distribution. The assistant behaviour adds a rank-1 shift S to the logits */
export function world(seed: number): World {
  const r = rng(seed * 7919 + 13), g = () => gauss(r);
  const W0 = Array.from({ length: V }, () => Array.from({ length: D }, () => g() * 0.9));
  const u = Array.from({ length: V }, () => g()), v = Array.from({ length: D }, () => g() / Math.sqrt(D));
  const S = u.map((a) => v.map((b) => a * b * SHIFT));
  const xs = (n: number) => Array.from({ length: n }, () => Array.from({ length: D }, () => g()));
  return { W0, S, xVal: xs(N_VAL), xBase: xs(N_VAL), seed };
}
export const pSft = (w: World, x: number[]) => softmax(logits(w.W0, x).map((z, i) => z + logits(w.S, x)[i]));
export const pBase = (w: World, x: number[]) => softmax(logits(w.W0, x));
const xent = (p: number[], q: number[]) => -p.reduce((s, a, i) => s + a * Math.log(q[i]), 0);
/** expected cross-entropy of model W against the true distributions: no sampling noise in the held-out numbers */
export const valSft = (w: World, W: M) => w.xVal.reduce((s, x) => s + xent(pSft(w, x), softmax(logits(W, x))), 0) / w.xVal.length;
export const valBase = (w: World, W: M) => w.xBase.reduce((s, x) => s + xent(pBase(w, x), softmax(logits(W, x))), 0) / w.xBase.length;

export type Row = { x: number[]; y: number; kind: 'sft' | 'noise' | 'replay' };
/** n assistant rows (a token sampled from the SFT distribution; a fraction `noise` has the token replaced by a random one) plus `replay` rows from the base distribution */
export function makeData(w: World, n: number, seed: number, noise = 0, replay = 0): Row[] {
  const r = rng(seed * 104729 + 7), g = () => gauss(r);
  const draw = (p: number[]) => { let u = r(), i = 0; for (; i < p.length - 1; i++) { u -= p[i]; if (u < 0) break; } return i; };
  const rows: Row[] = [];
  for (let i = 0; i < n; i++) {
    const x = Array.from({ length: D }, () => g());
    if (r() < noise) { draw(pSft(w, x)); rows.push({ x, y: Math.floor(r() * V), kind: 'noise' }); } else rows.push({ x, y: draw(pSft(w, x)), kind: 'sft' });
  }
  for (let i = 0; i < replay; i++) { const x = Array.from({ length: D }, () => g()); rows.push({ x, y: draw(pBase(w, x)), kind: 'replay' }); }
  return rows;
}
const rowCE = (W: M, row: Row) => -Math.log(softmax(logits(W, row.x))[row.y]);
export const trainLoss = (W: M, rows: Row[], kind?: Row['kind']) => { const rs = kind ? rows.filter((q) => q.kind === kind) : rows; return rs.reduce((s, q) => s + rowCE(W, q), 0) / Math.max(1, rs.length); };

export type Curve = { epoch: number[]; tr: number[]; val: number[]; base: number[] };
export type Opts = { lr?: number; epochs?: number; batch?: number; seed?: number };
/** full fine-tuning with Adam on cross-entropy; every epoch reshuffles the rows (Fisher-Yates) and visits each once */
export function train(w: World, rows: Row[], o: Opts = {}): { curve: Curve; W: M; W_at: M[] } {
  const lr = o.lr ?? DEFAULT_LR, E = o.epochs ?? EPOCHS, B = o.batch ?? BATCH, r = rng((o.seed ?? 1) * 6007 + 3);
  const W = w.W0.map((row) => [...row]);
  const m = W.map((row) => row.map(() => 0)), v = W.map((row) => row.map(() => 0));
  const curve: Curve = { epoch: [], tr: [], val: [], base: [] };
  const W_at: M[] = [];
  const log = (e: number) => { curve.epoch.push(e); curve.tr.push(trainLoss(W, rows)); curve.val.push(valSft(w, W)); curve.base.push(valBase(w, W)); W_at.push(W.map((q) => [...q])); };
  log(0);
  let t = 0;
  for (let e = 1; e <= E; e++) {
    const idx = shuffle(rows.map((_, i) => i), r);
    for (let s = 0; s < idx.length; s += B) {
      const bt = idx.slice(s, s + B), G = W.map((row) => row.map(() => 0));
      for (const i of bt) { const q = rows[i], p = softmax(logits(W, q.x)); for (let a = 0; a < V; a++) { const d = (p[a] - (a === q.y ? 1 : 0)) / bt.length; for (let k = 0; k < D; k++) G[a][k] += d * q.x[k]; } }
      t++;
      for (let a = 0; a < V; a++) for (let k = 0; k < D; k++) { const gr = G[a][k]; m[a][k] = 0.9 * m[a][k] + 0.1 * gr; v[a][k] = 0.999 * v[a][k] + 0.001 * gr * gr; W[a][k] -= (lr * (m[a][k] / (1 - 0.9 ** t))) / (Math.sqrt(v[a][k] / (1 - 0.999 ** t)) + 1e-8); }
    }
    log(e);
  }
  return { curve, W, W_at };
}
/** probabilities a model gives to each token at a context, and a token sampled from them (u in [0,1)) */
export const modelP = (W: M, x: number[]) => softmax(logits(W, x));
export const sampleTok = (p: number[], u: number) => { let i = 0; for (; i < p.length - 1; i++) { u -= p[i]; if (u < 0) break; } return i; };
/** greedy token of a model at a context */
export const argmax = (W: M, x: number[]) => { const z = logits(W, x); return z.indexOf(Math.max(...z)); };
export const probSft = (w: World, x: number[], tok: number) => pSft(w, x)[tok];
