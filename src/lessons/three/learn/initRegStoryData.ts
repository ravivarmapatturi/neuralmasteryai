/**
 * Every number in the initialization / regularization / schedules lesson. Exact formulas and seeded random numbers;
 * the sizes are kept small (width 32, batch 32, 12 training points) so importing this file stays under ~50 ms.
 */
function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gaussOf = (r: () => number) => () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/** compute on first use, so importing this file stays instant */
const memo = <T,>(f: () => T) => { let v: T | undefined, done = false; return () => (done ? (v as T) : ((done = true), (v = f()))); };
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const mean = (a: number[]) => sum(a) / a.length;
const variance = (a: number[]) => { const m = mean(a); return mean(a.map((v) => (v - m) ** 2)); };

/* ================= 1. symmetry: a 2-unit ReLU layer, equal vs random start ================= */
/** the worked example: x = (1, 2), every weight 0.5, target 2 */
export const SYM_X = [1, 2], SYM_T = 2, SYM_LR = 0.1;
export const SYM_HAND = (() => {
  const w = 0.5, h = SYM_X[0] * w + SYM_X[1] * w; // both hidden units
  const yhat = w * h + w * h, e = yhat - SYM_T;
  const gOut = e * h, gIn = SYM_X.map((x) => e * w * x);
  return { h, yhat, e, gOut, gIn, wOut: w - SYM_LR * gOut, wIn: gIn.map((g) => w - SYM_LR * g) };
})();
/** 8 training points of y = |x1 + x2| (needs two different hidden units) */
const SYM_DATA = (() => { const r = rng(5), g = gaussOf(r); return Array.from({ length: 8 }, () => { const a = +(g() * 0.8).toFixed(2), b = +(g() * 0.8).toFixed(2); return { x: [a, b], y: Math.abs(a + b) }; }); })();
function symRun(equal: boolean) {
  const r = rng(3), g = gaussOf(r);
  let W = [[0.5, 0.5], [0.5, 0.5]], v = [0.5, 0.5];
  if (!equal) { W = [[0.5 + g() * 0.5, 0.5 + g() * 0.5], [0.5 + g() * 0.5, -0.5 + g() * 0.5]]; v = [0.5 + g() * 0.3, 0.5 + g() * 0.3]; }
  const dist: number[] = [], loss: number[] = [];
  for (let s = 0; s <= 300; s++) {
    const gW = [[0, 0], [0, 0]], gv = [0, 0]; let L = 0;
    for (const { x, y } of SYM_DATA) {
      const h = W.map((row) => Math.max(0, row[0] * x[0] + row[1] * x[1]));
      const e = v[0] * h[0] + v[1] * h[1] - y; L += e * e / SYM_DATA.length;
      for (let j = 0; j < 2; j++) { gv[j] += (2 * e * h[j]) / SYM_DATA.length; if (h[j] > 0) for (let k = 0; k < 2; k++) gW[j][k] += (2 * e * v[j] * x[k]) / SYM_DATA.length; }
    }
    dist.push(Math.hypot(W[0][0] - W[1][0], W[0][1] - W[1][1])); loss.push(L);
    for (let j = 0; j < 2; j++) { v[j] -= 0.1 * gv[j]; for (let k = 0; k < 2; k++) W[j][k] -= 0.1 * gW[j][k]; }
  }
  return { dist, loss };
}
export const getSym = memo(() => ({ equal: symRun(true), random: symRun(false) }));

/* ================= 2. variance of a sum of n products ================= */
export const SUMV = { n: 4, varX: 1, varW: 0.25, perProduct: 0.25, total: 1 };
/** z = sum of n products w*x, sampled 3000 times; per-choice std (1 / sqrt(n) = right, much smaller, much larger) */
export const NOUT = [4, 32];
export function sumSamples(n: number, sdW: number, count = 3000, seed = 3) {
  const g = gaussOf(rng(seed));
  return Array.from({ length: count }, () => { let z = 0; for (let i = 0; i < n; i++) z += g() * sdW * g(); return z; });
}
export const getSums = memo(() => [{ k: 'small', sdW: 0.1 }, { k: 'right', sdW: 1 / Math.sqrt(SUMV.n) }, { k: 'large', sdW: 1 }].map((c) => {
  const z = sumSamples(SUMV.n, c.sdW);
  return { ...c, z, std: Math.sqrt(variance(z)), theory: Math.sqrt(SUMV.n) * c.sdW };
}));
export const HIST_LO = -4, HIST_HI = 4, HIST_N = 32;
export const histogram = (z: number[]) => { const h = new Array(HIST_N).fill(0); for (const v of z) { const i = Math.floor(((v - HIST_LO) / (HIST_HI - HIST_LO)) * HIST_N); if (i >= 0 && i < HIST_N) h[i]++; } return h.map((c) => c / z.length); };
/** ReLU halves the second moment: z ~ N(0,1) measured before and after */
export const getReluHalf = memo(() => { const z = sumSamples(SUMV.n, 1 / Math.sqrt(SUMV.n), 6000, 9); const a = z.map((v) => Math.max(0, v)); return { z, a, before: mean(z.map((v) => v * v)), after: mean(a.map((v) => v * v)) }; });

/* ================= 3. activation std through 50 layers, four inits ================= */
export type Init = 'small' | 'large' | 'xavier' | 'he';
export const INITS: Init[] = ['small', 'large', 'xavier', 'he'];
export const WIDTH = 32, DEPTH = 50, BATCH = 16;
export const INIT_SD: Record<Init, number> = { small: 0.01, large: 0.3, xavier: Math.sqrt(1 / WIDTH), he: Math.sqrt(2 / WIDTH) };
export const INIT_NAME: Record<Init, string> = { small: 'too small 0.01', large: 'too large 0.3', xavier: 'Xavier', he: 'He' };
export const INIT_COL: Record<Init, string> = { small: '#64748b', large: '#d97706', xavier: '#2563eb', he: '#dc2626' };
function spread(act: 'relu' | 'tanh', init: Init): number[] {
  const g = gaussOf(rng(1)), sd = INIT_SD[init];
  let X = Array.from({ length: BATCH }, () => Array.from({ length: WIDTH }, () => g()));
  const out: number[] = [];
  for (let l = 0; l < DEPTH; l++) {
    const W = Array.from({ length: WIDTH }, () => Array.from({ length: WIDTH }, () => g() * sd));
    X = X.map((x) => W.map((row) => { let z = 0; for (let j = 0; j < WIDTH; j++) z += row[j] * x[j]; return act === 'tanh' ? Math.tanh(z) : Math.max(0, z); }));
    const f = X.flat(); out.push(Math.sqrt(mean(f.map((v) => v * v)))); // root mean square of the layer's output
  }
  return out;
}
export const getSpread = memo(() => ({ relu: Object.fromEntries(INITS.map((i) => [i, spread('relu', i)])) as Record<Init, number[]>, tanh: Object.fromEntries(INITS.map((i) => [i, spread('tanh', i)])) as Record<Init, number[]> }));
/** the by-hand version: each layer multiplies the variance by n * Var(w) (times 1/2 for ReLU) */
export const factor = (i: Init, relu = true) => WIDTH * INIT_SD[i] ** 2 * (relu ? 0.5 : 1);

/* ================= 4-5. L2 and L1 on one small linear model ================= */
export const REG_P = 10;
const REG_TRUE = [1.5, -1, 0.8, 0, 0, 0, 0, 0, 0, 0];
const REG = (() => {
  const r = rng(21), g = gaussOf(r);
  const mk = (n: number) => Array.from({ length: n }, () => { const x = Array.from({ length: REG_P }, () => g()); return { x, y: sum(x.map((v, i) => v * REG_TRUE[i])) + 0.7 * g() }; });
  return { train: mk(14), test: mk(400) };
})();
const mse = (w: number[], d: { x: number[]; y: number }[]) => mean(d.map(({ x, y }) => (sum(x.map((v, i) => v * w[i])) - y) ** 2));
const grad = (w: number[]) => { const gr = new Array(REG_P).fill(0); for (const { x, y } of REG.train) { const e = sum(x.map((v, i) => v * w[i])) - y; for (let i = 0; i < REG_P; i++) gr[i] += (2 * e * x[i]) / REG.train.length; } return gr; };
/** gradient descent (weights start at 0); L2 adds lam*w to the gradient, L1 uses the soft-threshold step */
function fit(kind: 'none' | 'l2' | 'l1', lam: number, steps = 600, lr = 0.05) {
  let w = new Array(REG_P).fill(0);
  const snaps: number[][] = [w.slice()], norm = [sum(w.map((v) => Math.abs(v)))];
  for (let s = 0; s < steps; s++) {
    const gr = grad(w);
    w = w.map((v, i) => {
      if (kind === 'l2') return v - lr * (gr[i] + lam * v);
      const u = v - lr * gr[i];
      return kind === 'l1' ? Math.sign(u) * Math.max(0, Math.abs(u) - lr * lam) : u;
    });
    snaps.push(w.slice()); norm.push(sum(w.map((v) => Math.abs(v))));
  }
  return { w, snaps, norm, train: mse(w, REG.train), test: mse(w, REG.test), l1: sum(w.map((v) => Math.abs(v))), l2: Math.sqrt(sum(w.map((v) => v * v))) };
}
export const L2_LAM = 0.5, L1_LAM = 0.3;
export const getFit = memo(() => ({ none: fit('none', 0, 3000), l2: fit('l2', L2_LAM, 600), l1: fit('l1', L1_LAM, 600) }));
export const L2_HAND = { w: 2, g: 0.5, lr: 0.5, lam: 0.2, get decay() { return 1 - this.lr * this.lam; }, get next() { return this.w - this.lr * (this.g + this.lam * this.w); } };
export const L1_HAND = { w: [0.8, 0.08], g: [0.3, 0.05], lr: 0.5, lam: 0.2 };
export const l1Step = (w: number, g: number, lr: number, lam: number) => { const u = w - lr * g; return { u, out: Math.sign(u) * Math.max(0, Math.abs(u) - lr * lam) }; };
/** weights decaying with no data gradient at all: w_t = w0 (1 - lr lam)^t */
export const decayPath = (n = 14) => Array.from({ length: n + 1 }, (_, t) => L2_HAND.w * L2_HAND.decay ** t);
export const TRUE_W = REG_TRUE;

/* ================= 6. dropout: one layer of 4, all 16 masks ================= */
export const DROP4 = (() => {
  const h = [0.8, 0.5, 1.2, 0.3], w = [0.5, -1, 0.25, 2], p = 0.5, keep = 1 - p;
  const full = sum(h.map((v, i) => v * w[i]));
  const masks = Array.from({ length: 16 }, (_, m) => [0, 1, 2, 3].map((i) => (m >> i) & 1));
  const outs = masks.map((mk) => sum(h.map((v, i) => (mk[i] ? (v / keep) * w[i] : 0))));
  return { h, w, p, keep, full, masks, outs, avg: mean(outs), scaled: (m: number[]) => h.map((v, i) => (m[i] ? v / keep : 0)) };
})();
/** 20 activations, p = 0.5, averaged over 10,000 random masks */
export const DROP20 = (() => {
  const r = rng(8), a = Array.from({ length: 20 }, () => 0.2 + r() * 0.8);
  let tot = 0; for (let t = 0; t < 10000; t++) tot += sum(a.map((v) => (r() < 0.5 ? 0 : v / 0.5)));
  return { exact: sum(a), avg: tot / 10000 };
})();

/* ================= 7. augmentation: a 5x5 image, and input noise as a regulariser ================= */
export const IMG = ['.....', '.#...', '.#...', '.###.', '.....'].map((r) => [...r].map((c) => (c === '#' ? 1 : 0)));
export const shiftImg = (im: number[][], dx: number) => im.map((row) => row.map((_, c) => row[c - dx] ?? 0));
export const flipImg = (im: number[][]) => im.map((row) => [...row].reverse());
/** degree-9 polynomial regression on 10 noisy points of sin, with and without 4 jittered copies of each point */
const polyBasis = (x: number) => Array.from({ length: 10 }, (_, k) => x ** k);
function solve(A: number[][], b: number[]) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } }
  return M.map((row, i) => row[n] / row[i]);
}
export const getAug = memo(() => {
  const r = rng(33), g = gaussOf(r), f = (x: number) => Math.sin(Math.PI * x);
  const xs = Array.from({ length: 10 }, (_, i) => -0.9 + (1.8 * i) / 9), ys = xs.map((x) => f(x) + 0.25 * g());
  const polyFit = (px: number[], py: number[]) => {
    const B = px.map(polyBasis), A = Array.from({ length: 10 }, (_, i) => Array.from({ length: 10 }, (_, j) => sum(B.map((b) => b[i] * b[j])) + (i === j ? 1e-9 : 0)));
    return solve(A, Array.from({ length: 10 }, (_, i) => sum(B.map((b, k) => b[i] * py[k]))));
  };
  const ev = (c: number[], x: number) => sum(polyBasis(x).map((b, k) => b * c[k]));
  const ax: number[] = [], ay: number[] = [];
  for (let i = 0; i < xs.length; i++) for (let k = 0; k < 4; k++) { ax.push(xs[i] + 0.08 * g()); ay.push(ys[i]); }
  const plain = polyFit(xs, ys), aug = polyFit([...xs, ...ax], [...ys, ...ay]);
  const grid = Array.from({ length: 91 }, (_, i) => -0.9 + (1.8 * i) / 90);
  const err = (c: number[]) => mean(grid.map((x) => (ev(c, x) - f(x)) ** 2));
  return { xs, ys, ax, ay, f, plainFn: (x: number) => ev(plain, x), augFn: (x: number) => ev(aug, x), errPlain: err(plain), errAug: err(aug) };
});

/* ================= 8. early stopping: gradient descent on the same degree-9 features ================= */
export const getEarly = memo(() => {
  const r = rng(44), g = gaussOf(r), f = (x: number) => Math.sin(Math.PI * x);
  const mk = (n: number) => { const xs = Array.from({ length: n }, () => r() * 1.8 - 0.9); return xs.map((x) => ({ b: Array.from({ length: 7 }, (_, k) => Math.cos(k * Math.acos(x))), y: f(x) + 0.35 * g() })); };
  const tr = mk(12), va = mk(200);
  const pred = (w: number[], b: number[]) => sum(b.map((v, k) => v * w[k]));
  const L = (w: number[], d: typeof tr) => mean(d.map(({ b, y }) => (pred(w, b) - y) ** 2));
  let w = new Array(7).fill(0); const train: number[] = [], val: number[] = [];
  for (let e = 0; e <= 400; e++) {
    train.push(L(w, tr)); val.push(L(w, va));
    const gr = new Array(7).fill(0); for (const { b, y } of tr) { const er = pred(w, b) - y; for (let k = 0; k < 7; k++) gr[k] += (2 * er * b[k]) / tr.length; }
    w = w.map((v, k) => v - 0.08 * gr[k]);
  }
  const best = val.indexOf(Math.min(...val)), patience = 30;
  let stop = val.length - 1, bestSoFar = Infinity, since = 0;
  for (let e = 0; e < val.length; e++) { if (val[e] < bestSoFar) { bestSoFar = val[e]; since = 0; } else if (++since >= patience) { stop = e; break; } }
  return { train, val, best, stop, patience, bestVal: val[best], lastVal: val[val.length - 1] };
});

/* ================= 9. schedules ================= */
export type Sched = 'constant' | 'step' | 'cosine' | 'warmup' | 'onecycle';
export const SCHEDS: Sched[] = ['constant', 'step', 'cosine', 'warmup', 'onecycle'];
export const SCHED_NAME: Record<Sched, string> = { constant: 'constant', step: 'step decay', cosine: 'cosine', warmup: 'warmup + cosine', onecycle: 'one-cycle' };
export const SCHED_COL: Record<Sched, string> = { constant: '#64748b', step: '#d97706', cosine: '#2563eb', warmup: '#16a34a', onecycle: '#dc2626' };
export const SCHED_T = 100, PEAK = 0.1, WARM = 10;
export function lrAt(k: Sched, t: number): number {
  const T = SCHED_T;
  if (k === 'constant') return PEAK;
  if (k === 'step') return PEAK * (t < 50 ? 1 : t < 75 ? 0.1 : 0.01);
  if (k === 'cosine') return 0.5 * PEAK * (1 + Math.cos((Math.PI * t) / T));
  if (k === 'warmup') return t < WARM ? (PEAK * (t + 1)) / WARM : 0.5 * PEAK * (1 + Math.cos((Math.PI * (t - WARM)) / (T - WARM)));
  const up = 30; // one-cycle: ramp to the peak over 30% of training, then glide to ~0
  return t < up ? PEAK * (0.1 + 0.9 * (t / up)) : 0.5 * PEAK * (1 + Math.cos((Math.PI * (t - up)) / (T - up)));
}
export const SCHED_HAND = { k: 'warmup' as Sched, t: 55, prog: (55 - WARM) / (SCHED_T - WARM), lr: lrAt('warmup', 55), early: lrAt('warmup', 4) };
/** noisy SGD on f(theta) = theta^2 / 2 with gradient theta + noise (same noise for every schedule), 100 steps, loss smoothed over 5 steps */
export const SCHED_LOSS = (() => {
  const out = {} as Record<Sched, number[]>;
  for (const k of SCHEDS) {
    const g = gaussOf(rng(61)); let th = 2; const raw: number[] = [];
    for (let t = 0; t < SCHED_T; t++) { th -= lrAt(k, t) * 6 * (th + 1.5 * g()); raw.push(0.5 * th * th); }
    out[k] = raw.map((_, i) => mean(raw.slice(Math.max(0, i - 4), i + 1)));
  }
  return out;
})();

/* ================= 10. why warmup: sharpness is high early, big steps then diverge ================= */
export const WARM_H = (t: number) => 2 + 18 * Math.exp(-t / 30);
export const WARM_LR = 0.15, WARM_STEPS = 60;
export const warmLr = (k: 'none' | 'warmup', t: number) => (k === 'none' ? WARM_LR : (WARM_LR * Math.min(1, (t + 1) / 40)));
export const WARM_RUN = (() => {
  const run = (k: 'none' | 'warmup') => { let th = 1; const path = [th], lr: number[] = []; for (let t = 0; t < WARM_STEPS; t++) { const a = warmLr(k, t); lr.push(a); th -= a * WARM_H(t) * th; path.push(th); } return { path, loss: path.map((v, t) => 0.5 * WARM_H(t) * v * v), lr }; };
  return { none: run('none'), warmup: run('warmup') };
})();
export const WARM_HAND = { h0: WARM_H(0), lr: WARM_LR, factor: 1 - WARM_LR * WARM_H(0), small: 1 - warmLr('warmup', 0) * WARM_H(0) };
