/**
 * Pure, seeded simulators for the deep-network training lesson (used by scripts/gen-tdnp-runs.ts, which bakes tdnpRuns.json).
 *  - depth: a width-8, 50-block network in four wirings (plain sigmoid, plain ReLU with an oversized gain, pre-norm residual, post-norm residual);
 *    the gradient of one fixed direction of the output is carried back with each block's Jacobian, measured by central differences (eps 1e-5).
 *  - run: a 2-8-1 tanh network with dropout on the hidden layer, trained on two noisy half-moons with AdamW, global-norm clipping, warm-up + cosine
 *    rate and a Fisher-Yates reshuffle every epoch. Backward pass written by hand.
 */
import { rng } from './bandSim.ts';

export const D = 8, DEPTH = 50, ONE = 1e-5;
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const norm = (v: number[]) => Math.sqrt(v.reduce((a, b) => a + b * b, 0));
const sig = (x: number) => 1 / (1 + Math.exp(-x));

/* ---------- layer norm (no scale/shift) ---------- */
export const ln = (x: number[]) => {
  const m = x.reduce((a, b) => a + b, 0) / x.length;
  const v = x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length;
  const s = Math.sqrt(v + 1e-5);
  return x.map((a) => (a - m) / s);
};
const mv = (W: number[][], x: number[]) => W.map((r) => r.reduce((a, w, j) => a + w * x[j], 0));

export type Wiring = 'sigmoid' | 'relu' | 'pre' | 'post';
export const WIRINGS: Wiring[] = ['sigmoid', 'relu', 'pre', 'post'];
/** the assumed weight gain of each wiring (weights ~ N(0, gain^2 / D)) */
export const GAIN: Record<Wiring, number> = { sigmoid: 1, relu: 2, pre: 1, post: 1 };
/** residual branches are scaled by this (assumed) so a block adds a small change */
export const BRANCH = 0.5;

type Block = { W1: number[][]; W2: number[][] };
const mat = (r: () => number, g: number) => Array.from({ length: D }, () => Array.from({ length: D }, () => (gauss(r) * g) / Math.sqrt(D)));
export const makeNet = (seed: number, w: Wiring): Block[] => { const r = rng(seed * 977 + 13); return Array.from({ length: DEPTH }, () => ({ W1: mat(r, GAIN[w]), W2: mat(r, GAIN[w]) })); };
export const block = (w: Wiring, b: Block, x: number[]): number[] => {
  if (w === 'sigmoid') return mv(b.W1, x).map(sig);
  if (w === 'relu') return mv(b.W1, x).map((a) => Math.max(0, a));
  const f = mv(b.W2, mv(b.W1, w === 'pre' ? ln(x) : x).map(Math.tanh)).map((a) => a * BRANCH);
  const s = x.map((a, i) => a + f[i]);
  return w === 'pre' ? s : ln(s);
};
const jac = (w: Wiring, b: Block, x: number[]) => {
  const J: number[][] = Array.from({ length: D }, () => new Array(D).fill(0));
  for (let j = 0; j < D; j++) {
    const p = x.slice(), m = x.slice(); p[j] += ONE; m[j] -= ONE;
    const yp = block(w, b, p), ym = block(w, b, m);
    for (let i = 0; i < D; i++) J[i][j] = (yp[i] - ym[i]) / (2 * ONE);
  }
  return J;
};
/** gradient norm of f(x_L) = c.x_L (c a fixed unit vector) with respect to the input of every block (index 0 = the first block) */
export function gradNorms(w: Wiring, seed: number): number[] {
  const r = rng(seed * 31 + 7), net = makeNet(seed, w);
  let x = Array.from({ length: D }, () => gauss(r));
  const xs: number[][] = [];
  for (const b of net) { xs.push(x); x = block(w, b, x); }
  const c = Array.from({ length: D }, () => gauss(r)); let g = c.map((a) => a / norm(c)); // gradient of c.x_L for a fixed unit vector c
  const out = new Array(DEPTH).fill(0);
  out[DEPTH - 1] = norm(g);
  for (let l = DEPTH - 1; l >= 0; l--) {
    const J = jac(w, net[l], xs[l]);
    g = Array.from({ length: D }, (_, j) => J.reduce((a, row, i) => a + row[j] * g[i], 0));
    out[l] = norm(g);
  }
  return out; // out[l] = norm of the gradient arriving at the INPUT of block l (so out[0] is "layer 1")
}

/* ---------- the training run ---------- */
export const NTR = 96, NVA = 48, BATCH = 16, EPOCHS = 40, HID = 8, NP = 2 * HID + HID + HID + 1;
export const STEPS_PER_EPOCH = NTR / BATCH, TOTAL = STEPS_PER_EPOCH * EPOCHS;
export const LR = 0.03, WD = 0.01, B1 = 0.9, B2 = 0.999, EPS = 1e-8, CLIP = 1.0, WARM = 12, DROP = 0.2;

export function moons(seed: number, n: number): { x: number[][]; y: number[] } {
  const r = rng(seed * 101 + 5), x: number[][] = [], y: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % 2, a = Math.PI * r();
    x.push(c === 0 ? [Math.cos(a) + 0.15 * gauss(r), Math.sin(a) + 0.15 * gauss(r)] : [1 - Math.cos(a) + 0.15 * gauss(r), 0.5 - Math.sin(a) + 0.15 * gauss(r)]);
    y.push(c);
  }
  return { x, y };
}
/** Fisher-Yates: walk i from n-1 down to 1, swap a[i] with a[j], j drawn from 0..i */
export function fisherYates(n: number, r: () => number): { order: number[]; js: number[] } {
  const a = Array.from({ length: n }, (_, i) => i), js: number[] = [];
  for (let i = n - 1; i >= 1; i--) { const j = Math.floor(r() * (i + 1)); js.push(j); [a[i], a[j]] = [a[j], a[i]]; }
  return { order: a, js };
}

type Params = { W1: number[][]; b1: number[]; w2: number[]; b2: number };
const flat = (p: Params) => [...p.W1.flat(), ...p.b1, ...p.w2, p.b2];
const unflat = (v: number[]): Params => ({ W1: Array.from({ length: HID }, (_, h) => [v[2 * h], v[2 * h + 1]]), b1: v.slice(2 * HID, 3 * HID), w2: v.slice(3 * HID, 4 * HID), b2: v[4 * HID] });
export const initParams = (seed: number): number[] => { const r = rng(seed * 53 + 1); return flat({ W1: Array.from({ length: HID }, () => [gauss(r) * 0.7, gauss(r) * 0.7]), b1: new Array(HID).fill(0), w2: Array.from({ length: HID }, () => gauss(r) * 0.5), b2: 0 }); };
const bce = (z: number, y: number) => Math.max(z, 0) - z * y + Math.log1p(Math.exp(-Math.abs(z)));

/** mean loss and gradient of a batch; masks (one per row, HID long, already scaled by 1/(1-DROP)) switch dropout on */
export function lossGrad(pv: number[], xs: number[][], ys: number[], masks?: number[][]): { loss: number; grad: number[]; acc: number } {
  const p = unflat(pv), g = new Array(NP).fill(0);
  let loss = 0, hit = 0;
  xs.forEach((x, n) => {
    const a = p.W1.map((w, h) => Math.tanh(w[0] * x[0] + w[1] * x[1] + p.b1[h]));
    const m = masks ? masks[n] : new Array(HID).fill(1);
    const hh = a.map((v, h) => v * m[h]);
    const z = hh.reduce((s, v, h) => s + v * p.w2[h], 0) + p.b2;
    loss += bce(z, ys[n]); hit += (z > 0 ? 1 : 0) === ys[n] ? 1 : 0;
    const dz = (sig(z) - ys[n]) / xs.length;
    for (let h = 0; h < HID; h++) {
      g[3 * HID + h] += dz * hh[h];
      const da = dz * p.w2[h] * m[h] * (1 - a[h] * a[h]);
      g[2 * h] += da * x[0]; g[2 * h + 1] += da * x[1]; g[2 * HID + h] += da;
    }
    g[4 * HID] += dz;
  });
  return { loss: loss / xs.length, grad: g, acc: hit / xs.length };
}
export const lrAt = (t: number) => (t < WARM ? (LR * (t + 1)) / WARM : 0.5 * LR * (1 + Math.cos((Math.PI * (t - WARM)) / (TOTAL - WARM))));

export type Opts = { clip: number | null; spikeAt?: number; spikeFlip?: boolean; noDropout?: boolean; decay?: 'decoupled' | 'l2' };
export interface RunOut {
  trainLoss: number[]; valLoss: number[]; valAcc: number[]; gnorm: number[]; clipped: number; maxJump: number; jumps: number[]; upd: number[]; lossAfter: number[]; params: number[]; evalOn: number; evalOff: number;
}
export function train(seed: number, o: Opts): RunOut {
  const tr = moons(seed, NTR), va = moons(seed + 500, NVA), r = rng(seed * 7 + 3), rd = rng(seed * 11 + 9);
  let w = initParams(seed);
  const m = new Array(NP).fill(0), v = new Array(NP).fill(0);
  const out: RunOut = { trainLoss: [], valLoss: [], valAcc: [], gnorm: [], clipped: 0, maxJump: 0, jumps: [], upd: [], lossAfter: [], params: [], evalOn: 0, evalOff: 0 };
  let t = 0;
  for (let e = 0; e < EPOCHS; e++) {
    const { order } = fisherYates(NTR, r);
    let el = 0;
    for (let b = 0; b < STEPS_PER_EPOCH; b++) {
      const idx = order.slice(b * BATCH, (b + 1) * BATCH);
      const spike = o.spikeAt === t;
      const xs = idx.map((i) => tr.x[i]), ys = idx.map((i) => (spike && o.spikeFlip ? 1 - tr.y[i] : tr.y[i]));
      const masks = o.noDropout ? undefined : idx.map(() => Array.from({ length: HID }, () => (rd() < DROP ? 0 : 1 / (1 - DROP))));
      const { loss, grad } = lossGrad(w, xs, ys, masks);
      el += loss;
      const gn = norm(grad);
      out.gnorm.push(gn);
      let g = grad;
      if (o.clip !== null && gn > o.clip) { g = grad.map((a) => (a * o.clip!) / gn); out.clipped++; }
      const lr = lrAt(t), wdv = o.decay === 'l2' ? 0 : WD;
      if (o.decay === 'l2') g = g.map((a, i) => a + WD * w[i]);
      const w0 = w.slice();
      for (let i = 0; i < NP; i++) {
        m[i] = B1 * m[i] + (1 - B1) * g[i]; v[i] = B2 * v[i] + (1 - B2) * g[i] * g[i];
        const mh = m[i] / (1 - B1 ** (t + 1)), vh = v[i] / (1 - B2 ** (t + 1));
        w[i] = w[i] - lr * (mh / (Math.sqrt(vh) + EPS) + wdv * w[i]);
      }
      out.upd.push(norm(w.map((a, i) => a - w0[i])));
      t++;
      if (o.spikeAt !== undefined && t > o.spikeAt && t <= o.spikeAt + 2) out.lossAfter.push(loss);
    }
    out.trainLoss.push(el / STEPS_PER_EPOCH);
    const vl = lossGrad(w, va.x, va.y);
    out.valLoss.push(vl.loss); out.valAcc.push(vl.acc);
  }
  out.params = w;
  const re = rng(seed * 19 + 2); let on = 0;
  for (let k = 0; k < 50; k++) on += lossGrad(w, va.x, va.y, va.x.map(() => Array.from({ length: HID }, () => (re() < DROP ? 0 : 1 / (1 - DROP))))).loss;
  out.evalOn = on / 50; out.evalOff = out.valLoss[EPOCHS - 1];
  return out;
}
export { norm };
