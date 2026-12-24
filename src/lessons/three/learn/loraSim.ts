/** Pure simulator for the LoRA lesson, shared by scripts/gen-lora-runs.ts (the baked runs) and loraStoryData.ts. Seeded; no imports besides the rng. */
import { rng } from './bandSim.ts';

export const D = 32, K = 16;          // the adapted matrix W1 is D x K (512 weights); the head w2 has D weights
export const N_TR = 160, N_TE = 400;   // task-B training rows, test rows
export const NOISE = 0.05;            // label noise on the task-B training rows
export const SHIFT = 0.8;             // size of the task shift (a rank-2 change of W1)
export const STEPS = 300, EVERY = 10;
export const SCALE = 2;               // alpha / r with alpha = 2 r

const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
type M = number[][];
const zeros = (a: number, b: number): M => Array.from({ length: a }, () => new Array(b).fill(0));
const mm = (X: M, Y: M): M => X.map((row) => Y[0].map((_, j) => row.reduce((s, v, k) => s + v * Y[k][j], 0)));
const tr = (X: M): M => X[0].map((_, j) => X.map((r) => r[j]));

export type World = { W0: M; w2: number[]; dW: M; xTr: number[][]; yTr: number[]; xTe: number[][]; yTeB: number[]; yTeA: number[] };
export const fwd = (W: M, w2: number[], x: number[]) => { let o = 0; for (let i = 0; i < D; i++) { let a = 0; for (let k = 0; k < K; k++) a += W[i][k] * x[k]; o += w2[i] * Math.tanh(a); } return o; };

/** the pretrained model is W0, w2; task A is what it already does; task B adds a true rank-2 change dW to W1 */
export function world(seed: number): World {
  const r = rng(seed * 7919 + 11), g = () => gauss(r);
  const W0 = Array.from({ length: D }, () => Array.from({ length: K }, () => g() / Math.sqrt(K)));
  const w2 = Array.from({ length: D }, () => g() / Math.sqrt(D) * 1.5);
  const U = Array.from({ length: D }, () => [g(), g()]), V = Array.from({ length: 2 }, () => Array.from({ length: K }, () => g() / Math.sqrt(K)));
  const dW = mm(U, V).map((row) => row.map((v) => (v * SHIFT) / Math.sqrt(2)));
  const WB = W0.map((row, i) => row.map((v, k) => v + dW[i][k]));
  const xs = (n: number) => Array.from({ length: n }, () => Array.from({ length: K }, () => g()));
  const xTr = xs(N_TR), xTe = xs(N_TE);
  return { W0, w2, dW, xTr, yTr: xTr.map((x) => fwd(WB, w2, x) + NOISE * g()), xTe, yTeB: xTe.map((x) => fwd(WB, w2, x)), yTeA: xTe.map((x) => fwd(W0, w2, x)) };
}
export const mse = (W: M, w2: number[], X: number[][], Y: number[]) => X.reduce((s, x, n) => s + (fwd(W, w2, x) - Y[n]) ** 2, 0) / X.length;

export type Method = { kind: 'frozen' } | { kind: 'head' } | { kind: 'full' } | { kind: 'lora'; r: number; lr?: number };
export type Curve = { step: number[]; tr: number[]; teB: number[]; teA: number[] };
/** gradient of the mean squared error wrt W1 (D x K) and w2 */
function grads(W: M, w2: number[], X: number[][], Y: number[]) {
  const G = zeros(D, K), g2 = new Array(D).fill(0), n = X.length;
  for (let t = 0; t < n; t++) {
    const x = X[t], h = new Array(D);
    let o = 0;
    for (let i = 0; i < D; i++) { let a = 0; for (let k = 0; k < K; k++) a += W[i][k] * x[k]; h[i] = Math.tanh(a); o += w2[i] * h[i]; }
    const e = (2 * (o - Y[t])) / n;
    for (let i = 0; i < D; i++) { g2[i] += e * h[i]; const d = e * w2[i] * (1 - h[i] * h[i]); for (let k = 0; k < K; k++) G[i][k] += d * x[k]; }
  }
  return { G, g2 };
}
/** Adam over a flat list of parameter arrays */
class Adam {
  m: number[][]; v: number[][]; t = 0; lr: number;
  constructor(lr: number, sizes: number[]) { this.lr = lr; this.m = sizes.map((s) => new Array(s).fill(0)); this.v = sizes.map((s) => new Array(s).fill(0)); }
  step(ps: number[][], gs: number[][]) {
    this.t++;
    ps.forEach((p, j) => { for (let i = 0; i < p.length; i++) { const g = gs[j][i]; this.m[j][i] = 0.9 * this.m[j][i] + 0.1 * g; this.v[j][i] = 0.999 * this.v[j][i] + 0.001 * g * g; p[i] -= (this.lr * (this.m[j][i] / (1 - 0.9 ** this.t))) / (Math.sqrt(this.v[j][i] / (1 - 0.999 ** this.t)) + 1e-8); } });
  }
}
export const trainable = (m: Method) => (m.kind === 'frozen' ? 0 : m.kind === 'head' ? D : m.kind === 'full' ? D * K + D : m.r * (D + K));
export const DEFAULT_LR = 0.01;
export const predict = (W: M, w2: number[], X: number[][]) => X.map((x) => fwd(W, w2, x));

export function run(w: World, m: Method, seed: number): { curve: Curve; Wf: M; w2f: number[] } {
  const r = rng(seed * 104729 + 5);
  const W = w.W0.map((row) => [...row]), w2 = [...w.w2];
  const curve: Curve = { step: [], tr: [], teB: [], teA: [] };
  const lr = m.kind === 'lora' && m.lr ? m.lr : DEFAULT_LR;
  let B: number[][] = [], A: number[][] = [], eff = W;
  const flat = (X: M) => X.flat();
  if (m.kind === 'lora') {
    B = zeros(D, m.r); A = Array.from({ length: m.r }, () => Array.from({ length: K }, () => gauss(r) / Math.sqrt(K)));
  }
  const rebuild = () => { if (m.kind !== 'lora') return W; const BA = mm(B, A); return w.W0.map((row, i) => row.map((v, k) => v + SCALE * BA[i][k])); };
  const opt = m.kind === 'frozen' ? null : m.kind === 'head' ? new Adam(lr, [D]) : m.kind === 'full' ? new Adam(lr, [D * K, D]) : new Adam(lr, [D * m.r, m.r * K]);
  const log = (s: number) => { eff = rebuild(); curve.step.push(s); curve.tr.push(mse(eff, w2, w.xTr, w.yTr)); curve.teB.push(mse(eff, w2, w.xTe, w.yTeB)); curve.teA.push(mse(eff, w2, w.xTe, w.yTeA)); };
  log(0);
  for (let s = 1; s <= STEPS; s++) {
    if (opt) {
      eff = rebuild();
      const { G, g2 } = grads(eff, w2, w.xTr, w.yTr);
      if (m.kind === 'head') opt.step([w2], [g2]);
      else if (m.kind === 'full') { const wf = flat(W); opt.step([wf, w2], [flat(G), g2]); for (let i = 0; i < D; i++) for (let k = 0; k < K; k++) W[i][k] = wf[i * K + k]; }
      else {
        const gB = mm(G, tr(A)).map((row) => row.map((v) => v * SCALE)), gA = mm(tr(B), G).map((row) => row.map((v) => v * SCALE));
        const rr = B[0].length, fb = flat(B), fa = flat(A); opt.step([fb, fa], [flat(gB), flat(gA)]);
        for (let i = 0; i < D; i++) for (let j = 0; j < rr; j++) B[i][j] = fb[i * rr + j];
        for (let j = 0; j < rr; j++) for (let k = 0; k < K; k++) A[j][k] = fa[j * K + k];
      }
    }
    if (s % EVERY === 0) log(s);
  }
  return { curve, Wf: rebuild(), w2f: w2 };
}
