/**
 * Pure simulator for the knowledge-distillation lesson, shared by scripts/gen-kd-runs.ts (the baked runs) and kdStoryData.ts.
 * Seeded; no imports besides the rng. A hidden "oracle" network defines the true class chances; labels are sampled from them.
 * A big teacher (hidden 64) learns from many labelled rows; a small student (hidden 8) learns from a few, either from hard labels or
 * from the teacher's softened outputs (and optionally the teacher's hidden layer).
 */
import { rng } from './bandSim.ts';

export const DIM = 20, CLS = 10, H_T = 64, H_S = 8;
export const N_TEACHER = 3000, N_POOL = 1000, N_TEST = 2000, N_STUDENT = 150;
export const STEPS = 300, EVERY = 10, LR = 0.01, TEACHER_STEPS = 40;
export const ORACLE_SCALE = 2.2;

const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/** deterministic Fisher-Yates shuffle of 0..n-1 */
export function shuffled(n: number, r: () => number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** a two-layer net with flat row-major weights */
export type Net = { H: number; W1: Float64Array; b1: Float64Array; W2: Float64Array; b2: Float64Array };
const mk = (H: number, r: () => number, s1: number, s2: number): Net => ({
  H, W1: Float64Array.from({ length: H * DIM }, () => gauss(r) * s1), b1: new Float64Array(H),
  W2: Float64Array.from({ length: CLS * H }, () => gauss(r) * s2), b2: new Float64Array(CLS),
});
export function forward(n: Net, x: Float64Array | number[]) {
  const h = new Float64Array(n.H), z = new Float64Array(CLS);
  for (let i = 0; i < n.H; i++) { let a = n.b1[i]; for (let k = 0; k < DIM; k++) a += n.W1[i * DIM + k] * x[k]; h[i] = Math.tanh(a); }
  for (let c = 0; c < CLS; c++) { let a = n.b2[c]; for (let i = 0; i < n.H; i++) a += n.W2[c * n.H + i] * h[i]; z[c] = a; }
  return { h, z };
}
export function softmax(z: ArrayLike<number>, T = 1): number[] {
  let m = -Infinity; for (let i = 0; i < z.length; i++) m = Math.max(m, z[i] / T);
  const e = Array.from(z as ArrayLike<number>, (v) => Math.exp(v / T - m)), s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

export type World = { oracle: Net; xT: number[][]; yT: number[]; xPool: number[][]; yPool: number[]; xTe: number[][]; yTe: number[]; pTe: number[][]; teacher: Net; tTe: number[][]; seed: number };

/** sample a class from a distribution */
const draw = (p: number[], r: () => number) => { let u = r(), c = 0; for (; c < p.length - 1; c++) { u -= p[c]; if (u <= 0) break; } return c; };

class Adam {
  m: Float64Array[]; v: Float64Array[]; t = 0; lr: number;
  constructor(lr: number, ps: Float64Array[]) { this.lr = lr; this.m = ps.map((p) => new Float64Array(p.length)); this.v = ps.map((p) => new Float64Array(p.length)); }
  step(ps: Float64Array[], gs: Float64Array[]) {
    this.t++;
    const c1 = 1 - 0.9 ** this.t, c2 = 1 - 0.999 ** this.t;
    ps.forEach((p, j) => { const g = gs[j], m = this.m[j], v = this.v[j]; for (let i = 0; i < p.length; i++) { m[i] = 0.9 * m[i] + 0.1 * g[i]; v[i] = 0.999 * v[i] + 0.001 * g[i] * g[i]; p[i] -= (this.lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + 1e-8); } });
  }
}

/** one backward pass: gz[r] is dLoss/dlogits for row r (already divided by the batch), gh optional extra dLoss/dhidden */
function backward(n: Net, X: number[][], gz: Float64Array[], gh?: Float64Array[]) {
  const gW1 = new Float64Array(n.W1.length), gb1 = new Float64Array(n.H), gW2 = new Float64Array(n.W2.length), gb2 = new Float64Array(CLS);
  X.forEach((x, r) => {
    const { h } = forward(n, x), g = gz[r], dh = new Float64Array(n.H);
    for (let c = 0; c < CLS; c++) { gb2[c] += g[c]; for (let i = 0; i < n.H; i++) { gW2[c * n.H + i] += g[c] * h[i]; dh[i] += n.W2[c * n.H + i] * g[c]; } }
    for (let i = 0; i < n.H; i++) {
      const d = (dh[i] + (gh ? gh[r][i] : 0)) * (1 - h[i] * h[i]); gb1[i] += d;
      for (let k = 0; k < DIM; k++) gW1[i * DIM + k] += d * x[k];
    }
  });
  return [gW1, gb1, gW2, gb2];
}
const params = (n: Net) => [n.W1, n.b1, n.W2, n.b2];

/** a world: oracle, labelled data, a trained teacher */
export function world(seed: number, tSteps = TEACHER_STEPS): World {
  const r = rng(seed * 7919 + 17), g = () => gauss(r);
  const oracle = mk(32, r, 1 / Math.sqrt(DIM) * 1.2, ORACLE_SCALE / Math.sqrt(32));
  const xs = (n: number) => Array.from({ length: n }, () => Array.from({ length: DIM }, g));
  const lab = (X: number[][]) => X.map((x) => draw(softmax(forward(oracle, x).z), r));
  const xT = xs(N_TEACHER), xPool = xs(N_POOL), xTe = xs(N_TEST);
  const yT = lab(xT), yPool = lab(xPool), yTe = lab(xTe);
  const pTe = xTe.map((x) => softmax(forward(oracle, x).z));
  const teacher = mk(H_T, r, 1 / Math.sqrt(DIM), 1 / Math.sqrt(H_T));
  const opt = new Adam(LR, params(teacher));
  for (let s = 0; s < tSteps; s++) {
    const gz = xT.map((x, i) => { const p = softmax(forward(teacher, x).z); p[yT[i]] -= 1; return Float64Array.from(p, (v) => v / xT.length); });
    opt.step(params(teacher), backward(teacher, xT, gz));
  }
  const tTe = xTe.map((x) => Array.from(forward(teacher, x).z));
  return { oracle, xT, yT, xPool, yPool, xTe, yTe, pTe, teacher, tTe, seed };
}

export type Metrics = { acc: number; nll: number; klO: number };
export function evaluate(n: Net, w: World): Metrics {
  let acc = 0, nll = 0, klO = 0;
  w.xTe.forEach((x, i) => {
    const p = softmax(forward(n, x).z), o = w.pTe[i];
    if (p.indexOf(Math.max(...p)) === w.yTe[i]) acc++;
    nll -= Math.log(p[w.yTe[i]]);
    for (let c = 0; c < CLS; c++) klO += o[c] * (Math.log(o[c]) - Math.log(p[c]));
  });
  const m = w.xTe.length; return { acc: acc / m, nll: nll / m, klO: klO / m };
}
export const teacherMetrics = (w: World) => evaluate(w.teacher, w);

export type Method = { T?: number; alpha: number; beta?: number; n?: number };
/** loss = alpha * CE(hard) + (1 - alpha) * T^2 * KL(teacher_T || student_T) + beta * MSE(P h_student, h_teacher). alpha = 1 and beta = 0 is plain hard-label training. */
export function train(w: World, m: Method, seed: number): { curve: { step: number[]; tr: number[]; te: number[]; acc: number[] }; net: Net; final: Metrics; trainAcc: number } {
  const r = rng(seed * 104729 + 3), n = m.n ?? N_STUDENT, T = m.T ?? 1, beta = m.beta ?? 0;
  const idx = shuffled(N_POOL, rng(w.seed * 31 + 7)).slice(0, n);
  const X = idx.map((i) => w.xPool[i]), Y = idx.map((i) => w.yPool[i]);
  const net = mk(H_S, r, 1 / Math.sqrt(DIM), 1 / Math.sqrt(H_S));
  const tl = X.map((x) => forward(w.teacher, x)), tp = tl.map((o) => softmax(o.z, T));
  const P = Float64Array.from({ length: H_T * H_S }, () => gauss(r) * 0.3), Pb = new Float64Array(H_T);
  const opt = new Adam(LR, beta > 0 ? [...params(net), P, Pb] : params(net));
  const curve = { step: [] as number[], tr: [] as number[], te: [] as number[], acc: [] as number[] };
  const log = (s: number) => {
    const e = evaluate(net, w); let tr = 0;
    X.forEach((x, i) => { tr -= Math.log(softmax(forward(net, x).z)[Y[i]]); });
    curve.step.push(s); curve.tr.push(tr / X.length); curve.te.push(e.nll); curve.acc.push(e.acc);
  };
  log(0);
  for (let s = 1; s <= STEPS; s++) {
    const gh: Float64Array[] | undefined = beta > 0 ? [] : undefined, gP = new Float64Array(P.length), gPb = new Float64Array(H_T);
    const gz = X.map((x, i) => {
      const o = forward(net, x), p = softmax(o.z), ps = softmax(o.z, T), g = new Float64Array(CLS);
      for (let c = 0; c < CLS; c++) g[c] = (m.alpha * (p[c] - (c === Y[i] ? 1 : 0)) + (1 - m.alpha) * T * (ps[c] - tp[i][c])) / n;
      if (beta > 0 && gh) {
        const d = new Float64Array(H_S);
        for (let a = 0; a < H_T; a++) {
          let q = Pb[a]; for (let j = 0; j < H_S; j++) q += P[a * H_S + j] * o.h[j];
          const e = (beta * 2 * (q - tl[i].h[a])) / (H_T * n);
          gPb[a] += e; for (let j = 0; j < H_S; j++) { gP[a * H_S + j] += e * o.h[j]; d[j] += P[a * H_S + j] * e; }
        }
        gh.push(d);
      }
      return g;
    });
    const gs = backward(net, X, gz, gh);
    opt.step(beta > 0 ? [...params(net), P, Pb] : params(net), beta > 0 ? [...gs, gP, gPb] : gs);
    if (s % EVERY === 0) log(s);
  }
  let ta = 0; X.forEach((x, i) => { const p = softmax(forward(net, x).z); if (p.indexOf(Math.max(...p)) === Y[i]) ta++; });
  return { curve, net, final: evaluate(net, w), trainAcc: ta / n };
}
