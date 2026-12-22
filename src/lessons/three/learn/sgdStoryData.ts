/**
 * Data and exact computations for the SGD story (lc-sgd-classifier-regressor).
 * Regression part: the same 16 training houses as the linear-regression story (size standardised: z = (size - mean) / std),
 * model price = w*z + b, squared error. Classification part: the 16 training listings of the logistic-regression story.
 * Everything (paths, losses, spreads, epochs, weights, errors) is computed here, seeded and deterministic.
 */
import { LHOUSES, LTEST, LTRAIN, LVAL, type LHouse } from './linregData';
import { GS, GTEST, GTRAIN, GVAL, type GL } from './logregStoryData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const mean = (a: number[]) => sum(a) / a.length;
const std = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };

export { LHOUSES, LTRAIN, LVAL, LTEST };
export const N = LTRAIN.length;
export const MX = mean(LTRAIN.map((h) => h.size)), SX = std(LTRAIN.map((h) => h.size));
export const zOf = (size: number) => (size - MX) / SX;
export const XZ = LTRAIN.map((h) => zOf(h.size)), XR = LTRAIN.map((h) => h.size), Y = LTRAIN.map((h) => h.price);
export const MEAN_PRICE = mean(Y);
/** price predicted by (w, b) in standardised-size units */
export const predZ = (size: number, w: number, b: number) => w * zOf(size) + b;
const rmseOf = (hs: LHouse[], w: number, b: number) => Math.sqrt(mean(hs.map((h) => (predZ(h.size, w, b) - h.price) ** 2)));

/** exact least squares on the training houses, in standardised units (the point every method heads for) */
export const MIN = (() => {
  const w = sum(XZ.map((z, i) => z * (Y[i] - MEAN_PRICE))) / sum(XZ.map((z) => z * z)), b = MEAN_PRICE;
  return { w, b, loss: mean(XZ.map((z, i) => (w * z + b - Y[i]) ** 2)) };
})();

/* ---------- the SGD runner (squared error on the houses) ---------- */
export type Pt = { w: number; b: number };
export type Run = {
  name: string; color: string; batch: number; lr: number;
  path: Pt[]; used: number[][]; epochEnd: number[]; epochLoss: number[]; updLoss: number[]; epochs: number;
};
export type RunOpts = {
  name?: string; color?: string; x?: number[]; y?: number[]; lr: (step: number, epoch: number) => number; batch: number;
  order: 'shuffle' | 'sorted' | 'fixed'; epochs: number; seed?: number; mom?: number; w0?: number; b0?: number; lrShow?: number;
};
export function runSgd(o: RunOpts): Run {
  const x = o.x ?? XZ, y = o.y ?? Y, n = x.length, r = rng(o.seed ?? 5);
  const asc = [...Array(n).keys()].sort((a, c) => y[a] - y[c]);
  let idx = [...Array(n).keys()];
  const shuf = () => { for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } };
  if (o.order === 'fixed') shuf();
  let w = o.w0 ?? 0, b = o.b0 ?? 0, vw = 0, vb = 0, step = 0;
  const L = () => { const v = mean(x.map((xi, i) => (w * xi + b - y[i]) ** 2)); return Number.isFinite(v) ? Math.min(v, 1e12) : 1e12; };
  const path: Pt[] = [{ w, b }], used: number[][] = [], epochEnd = [0], epochLoss = [L()], updLoss = [L()];
  for (let e = 0; e < o.epochs; e++) {
    if (o.order === 'shuffle') shuf();
    const order = o.order === 'sorted' ? asc : idx;
    for (let s = 0; s < n; s += o.batch) {
      const ids = order.slice(s, s + o.batch);
      let gw = 0, gb = 0;
      for (const i of ids) { const err = w * x[i] + b - y[i]; gw += 2 * err * x[i]; gb += 2 * err; }
      gw /= ids.length; gb /= ids.length;
      const lr = o.lr(step, e), m = o.mom ?? 0;
      vw = m * vw + gw; vb = m * vb + gb;
      w -= lr * vw; b -= lr * vb;
      if (!Number.isFinite(w) || Math.abs(w) > 1e8) w = 1e8 * Math.sign(w || 1);
      if (!Number.isFinite(b) || Math.abs(b) > 1e8) b = 1e8 * Math.sign(b || 1);
      step++; path.push({ w, b }); used.push(ids); updLoss.push(L());
    }
    epochEnd.push(path.length - 1); epochLoss.push(L());
  }
  return { name: o.name ?? '', color: o.color ?? '#dc2626', batch: o.batch, lr: o.lrShow ?? o.lr(0, 0), path, used, epochEnd, epochLoss, updLoss, epochs: o.epochs };
}
const dist = (p: Pt, q: Pt = MIN) => Math.hypot(p.w - q.w, p.b - q.b);
/** root-mean-square distance of the weight points visited in the last `eps` epochs from the exact minimum */
export const ballRadius = (run: Run, eps = 1) => {
  const from = run.epochEnd[run.epochs - eps], pts = run.path.slice(from + 1);
  return Math.sqrt(mean(pts.map((p) => dist(p) ** 2)));
};
const firstWithin = (run: Run, ratio: number) => { const k = run.epochLoss.findIndex((l) => l <= MIN.loss * ratio); return k < 0 ? null : k; };
const pathLength = (run: Run) => run.path.slice(1).reduce((s, p, i) => s + dist(p, run.path[i]), 0);

/* ---------- contour lines of the training loss on the (w, b) plane (marching squares) ---------- */
export function contourSegs(f: (x: number, y: number) => number, xr: [number, number], yr: [number, number], level: number, n = 70) {
  const out: [number, number, number, number][] = [];
  const X = (i: number) => xr[0] + ((xr[1] - xr[0]) * i) / n, Yy = (j: number) => yr[0] + ((yr[1] - yr[0]) * j) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const v00 = f(X(i), Yy(j)), v10 = f(X(i + 1), Yy(j)), v01 = f(X(i), Yy(j + 1)), v11 = f(X(i + 1), Yy(j + 1));
    const pts: [number, number][] = [];
    const cross = (a: number, b2: number, x1: number, y1: number, x2: number, y2: number) => {
      if ((a - level) * (b2 - level) < 0) { const t = (level - a) / (b2 - a); pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]); }
    };
    cross(v00, v10, X(i), Yy(j), X(i + 1), Yy(j));
    cross(v10, v11, X(i + 1), Yy(j), X(i + 1), Yy(j + 1));
    cross(v01, v11, X(i), Yy(j + 1), X(i + 1), Yy(j + 1));
    cross(v00, v01, X(i), Yy(j), X(i), Yy(j + 1));
    if (pts.length >= 2) out.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
    if (pts.length === 4) out.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]]);
  }
  return out;
}
export const lossZ = (w: number, b: number) => mean(XZ.map((z, i) => (w * z + b - Y[i]) ** 2));
const lossR = (w: number, b: number) => mean(XR.map((s, i) => (w * s + b - Y[i]) ** 2));
export const WIN_Z = { xr: [-2, 24] as [number, number], yr: [-5, 75] as [number, number] };
export const WIN_R = { xr: [-0.1, 0.9] as [number, number], yr: [-5, 75] as [number, number] };
const LEVELS = [1.15, 1.6, 3, 6, 12, 25, 50, 100, 200].map((k) => k * MIN.loss);
export const CONT_Z = LEVELS.map((l) => contourSegs(lossZ, WIN_Z.xr, WIN_Z.yr, l));
export const CONT_R = LEVELS.map((l) => contourSegs(lossR, WIN_R.xr, WIN_R.yr, l));
/** zoomed window around the minimum, for the noise ball */
export const WIN_ZOOM = { xr: [MIN.w - 4, MIN.w + 4] as [number, number], yr: [MIN.b - 4, MIN.b + 4] as [number, number] };
export const CONT_ZOOM = [1.02, 1.05, 1.1, 1.2, 1.4].map((k) => contourSegs(lossZ, WIN_ZOOM.xr, WIN_ZOOM.yr, k * MIN.loss));

/* ---------- step 2: full-batch GD recap (same settings as the linear-regression story) ---------- */
export const GD_EPOCHS = 20;
export const BATCH = runSgd({ name: 'full batch', color: '#2563eb', batch: N, order: 'fixed', epochs: 40, lr: () => 0.1 });
export const BATCH_LAST = BATCH.epochLoss[GD_EPOCHS];

/* ---------- step 3: one house at a time ---------- */
export const SGD_LR = 0.05;
export const SGD1 = runSgd({ name: 'SGD (1 example)', color: '#dc2626', batch: 1, order: 'shuffle', epochs: 40, lr: () => SGD_LR, seed: 11 });
export const ONE_PASS = { first: SGD1.epochLoss[1], batchFirst: BATCH.epochLoss[1], after20: SGD1.epochLoss[20] };
export const SGD_FINAL = (() => { const p = SGD1.path[SGD1.epochEnd[20]]; return { ...p, val: rmseOf(LVAL, p.w, p.b), test: rmseOf(LTEST, p.w, p.b), pred: predZ(120, p.w, p.b) }; })();
export const NEW_SIZE = 120;

/* ---------- step 4: paths on the loss contour: full batch vs SGD vs mini-batch ---------- */
export const PATH_EPOCHS = 15;
export const MINI4 = runSgd({ name: 'mini-batch (4)', color: '#16a34a', batch: 4, order: 'shuffle', epochs: PATH_EPOCHS, lr: () => 0.1, seed: 12 });
export const PATHS = [
  runSgd({ name: 'full batch (16)', color: '#2563eb', batch: N, order: 'fixed', epochs: PATH_EPOCHS, lr: () => 0.1 }),
  runSgd({ name: 'SGD (1)', color: '#dc2626', batch: 1, order: 'shuffle', epochs: PATH_EPOCHS, lr: () => SGD_LR, seed: 11 }),
  MINI4,
];
export const PATH_STATS = PATHS.map((r) => ({ name: r.name, updates: r.path.length - 1, loss5: r.epochLoss[5], loss15: r.epochLoss[PATH_EPOCHS], wiggle: pathLength(r) / dist(r.path[0]) }));

/* ---------- step 5: learning-rate pills ---------- */
export const LR_EPOCHS = 30;
export const LR_RUNS = ([
  ['too small', 0.0015, '#64748b'],
  ['good', 0.05, '#16a34a'],
  ['too large', 0.9, '#dc2626'],
] as const).map(([name, lr, color]) => runSgd({ name, color, batch: 1, order: 'shuffle', epochs: LR_EPOCHS, lr: () => lr, seed: 21 }));
export const LR_VALUES = [0.0015, 0.05, 0.9];

/* ---------- step 6: learning-rate schedules and the noise ball ---------- */
export const SCHED_EPOCHS = 100;
export const SCHED_DEF = [
  { name: 'constant', color: '#dc2626', note: 'α = 0.1', lr: () => 0.1 },
  { name: '1 / t decay', color: '#7c3aed', note: 'α = 0.1 / (1 + 0.02·t)', lr: (s: number) => 0.1 / (1 + 0.02 * s) },
  { name: 'step decay', color: '#0891b2', note: 'α halves every 20 passes', lr: (_s: number, e: number) => 0.1 / 2 ** Math.floor(e / 20) },
];
export const SCHED = SCHED_DEF.map((d) => {
  const run = runSgd({ name: d.name, color: d.color, batch: 1, order: 'shuffle', epochs: SCHED_EPOCHS, lr: d.lr, seed: 31 });
  const last = run.path.slice(run.epochEnd[SCHED_EPOCHS - 1] + 1);
  return { ...d, run, radius: ballRadius(run, 1), lastPts: last, finalLoss: run.epochLoss[SCHED_EPOCHS], lastLr: d.lr(run.path.length - 2, SCHED_EPOCHS - 1) };
});

/* ---------- step 7: shuffling ---------- */
export const SHUF_EPOCHS = 15;
const swing = (r: Run) => { const seg = r.updLoss.slice(r.epochEnd[r.epochs - 1]); return Math.max(...seg) - Math.min(...seg); };
export const SHUF = [
  runSgd({ name: 'sorted by price, no shuffle', color: '#ea580c', batch: 1, order: 'sorted', epochs: SHUF_EPOCHS, lr: () => SGD_LR }),
  runSgd({ name: 'shuffled every pass', color: '#16a34a', batch: 1, order: 'shuffle', epochs: SHUF_EPOCHS, lr: () => SGD_LR, seed: 41 }),
].map((r) => ({ run: r, swing: swing(r), loss: r.epochLoss[SHUF_EPOCHS], radius: ballRadius(r, 1) }));

/* ---------- step 8: mini-batch size ---------- */
export const MB_EPOCHS = 15;
export const MB_SIZES = [1, 4, 16] as const;
export const MB = MB_SIZES.map((bs, k) => {
  const run = runSgd({ name: `batch ${bs}`, color: ['#dc2626', '#16a34a', '#2563eb'][k], batch: bs, order: 'shuffle', epochs: MB_EPOCHS, lr: () => (bs === 1 ? SGD_LR : 0.1), seed: 51 });
  return { bs, run, updates: run.path.length - 1, perEpoch: N / bs, radius: ballRadius(run, 3), loss5: run.epochLoss[5], first: firstWithin(run, 1.5) };
});

/* ---------- step 9: momentum ---------- */
export const MOM_EPOCHS = 20;
export const MOM = [
  { name: 'plain', mom: 0, color: '#dc2626' }, { name: 'momentum 0.8', mom: 0.8, color: '#7c3aed' },
].map((d) => {
  const run = runSgd({ name: d.name, color: d.color, batch: 4, order: 'shuffle', epochs: MOM_EPOCHS, lr: () => 0.02, mom: d.mom, seed: 61 });
  return { ...d, run, loss5: run.epochLoss[5], loss10: run.epochLoss[10], first: firstWithin(run, 1.2), wiggle: pathLength(run) / dist(run.path[0]) };
});

/* ---------- step 13: feature scaling (batch GD, each with the biggest sensible step 1 / λmax) ---------- */
const hessMax = (x: number[]) => { const a = 2 * mean(x.map((v) => v * v)), c = 2 * mean(x), d = 2; const tr = a + d, det = a * d - c * c; return { max: tr / 2 + Math.sqrt(tr * tr / 4 - det), min: tr / 2 - Math.sqrt(tr * tr / 4 - det) }; };
const batchGD = (x: number[], lr: number, cap: number, keep: number) => {
  let w = 0, b = 0; const pts: Pt[] = [{ w, b }]; const L = () => mean(x.map((xi, i) => (w * xi + b - Y[i]) ** 2));
  const ref = (() => { const mx = mean(x), my = mean(Y); const ww = sum(x.map((v, i) => (v - mx) * (Y[i] - my))) / sum(x.map((v) => (v - mx) ** 2)); return mean(x.map((v, i) => (ww * (v - mx) + my - Y[i]) ** 2)); })();
  let reach: number | null = null, loss40 = 0, lossKeep = 0;
  for (let e = 1; e <= cap; e++) {
    let gw = 0, gb = 0; for (let i = 0; i < N; i++) { const er = w * x[i] + b - Y[i]; gw += 2 * er * x[i]; gb += 2 * er; }
    w -= (lr * gw) / N; b -= (lr * gb) / N;
    if (e <= keep) pts.push({ w, b });
    if (e === 40) loss40 = L();
    if (e === keep) lossKeep = L();
    if (reach === null && L() <= ref * 1.01) { reach = e; if (e > keep && cap > 0) break; }
  }
  return { pts, reach, loss40, lossKeep, ref };
};
const hz = hessMax(XZ), hr = hessMax(XR);
export const SCALE = (() => {
  const keep = 60;
  const z = batchGD(XZ, 1 / hz.max, 2_000_000, keep), r = batchGD(XR, 1 / hr.max, 2_000_000, keep);
  return { z, r, kappaZ: hz.max / hz.min, kappaR: hr.max / hr.min, keep };
})();

/* ---------- step 10: SGDClassifier losses on the listings ---------- */
export type ClsName = 'hinge' | 'log_loss' | 'modified_huber' | 'perceptron';
const lse = (m: number) => (m > 30 ? m : Math.log(1 + Math.exp(-m)) + (m > 30 ? 0 : 0));
export const CLS_LOSS: Record<ClsName, { label: string; note: string; f: (m: number) => number; d: (m: number) => number }> = {
  hinge: { label: 'hinge', note: 'a linear support vector machine', f: (m) => Math.max(0, 1 - m), d: (m) => (m < 1 ? -1 : 0) },
  log_loss: { label: 'log loss', note: 'logistic regression', f: (m) => lse(m), d: (m) => -1 / (1 + Math.exp(m)) },
  modified_huber: { label: 'modified Huber', note: 'smooth, tolerant to outliers', f: (m) => (m >= -1 ? Math.max(0, 1 - m) ** 2 : -4 * m), d: (m) => (m >= 1 ? 0 : m >= -1 ? -2 * (1 - m) : -4) },
  perceptron: { label: 'perceptron', note: 'only counts mistakes', f: (m) => Math.max(0, -m), d: (m) => (m <= 0 ? -1 : 0) },
};
export const CLS_NAMES = ['hinge', 'log_loss', 'modified_huber', 'perceptron'] as const;
const gz = (l: GL) => (l.gap - GS.mg) / GS.sg, sz = (l: GL) => (l.size - GS.ms) / GS.ss;
export const CLS_EPOCHS = 60, CLS_ALPHA = 0.001;
export const CLS = CLS_NAMES.map((name) => {
  const L = CLS_LOSS[name], r = rng(71);
  let w1 = 0, w2 = 0, b = 0, step = 0;
  const idx = GTRAIN.map((_, i) => i);
  const meanLoss = () => mean(GTRAIN.map((l) => L.f((l.y ? 1 : -1) * (w1 * gz(l) + w2 * sz(l) + b))));
  const err = (ls: GL[]) => ls.filter((l) => (w1 * gz(l) + w2 * sz(l) + b >= 0 ? 1 : 0) !== l.y).length;
  const losses = [meanLoss()], errs = [err(GTRAIN)];
  for (let e = 0; e < CLS_EPOCHS; e++) {
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (const k of idx) {
      const l = GTRAIN[k], y = l.y ? 1 : -1, f = w1 * gz(l) + w2 * sz(l) + b, g = y * L.d(y * f), lr = 0.2 / (1 + 0.02 * step);
      w1 -= lr * (g * gz(l) + CLS_ALPHA * w1); w2 -= lr * (g * sz(l) + CLS_ALPHA * w2); b -= lr * g; step++;
    }
    losses.push(meanLoss()); errs.push(err(GTRAIN));
  }
  /** boundary in (gap, size): w1*(gap-mg)/sg + w2*(size-ms)/ss + b = 0 */
  const sizeAt = (gap: number) => GS.ms + (GS.ss * -(w1 * ((gap - GS.mg) / GS.sg) + b)) / w2;
  return {
    name, ...L, w: [w1, w2], b, losses, errs, sizeAt,
    train: 1 - err(GTRAIN) / GTRAIN.length, val: 1 - err(GVAL) / GVAL.length, test: 1 - err(GTEST) / GTEST.length,
    nTrainWrong: err(GTRAIN),
  };
});

/* ---------- step 11: SGDRegressor losses (one mistyped listing in the training set) ---------- */
export const OUTLIER = { id: 99, size: 100, price: 150 };
const XO = [...XZ, zOf(OUTLIER.size)], YO = [...Y, OUTLIER.price];
export const REG_DELTA = 10, REG_EPS = 3, REG_EPOCHS = 200;
export type RegName = 'squared' | 'huber' | 'epsilon';
export const REG_LOSS: Record<RegName, { label: string; formula: string; d: (e: number) => number; f: (e: number) => number }> = {
  squared: { label: 'squared error', formula: 'e²', f: (e) => e * e, d: (e) => 2 * e },
  huber: { label: `Huber (δ = ${REG_DELTA})`, formula: 'e² near 0, |e| far away', f: (e) => (Math.abs(e) <= REG_DELTA ? e * e : 2 * REG_DELTA * Math.abs(e) - REG_DELTA ** 2), d: (e) => (Math.abs(e) <= REG_DELTA ? 2 * e : 2 * REG_DELTA * Math.sign(e)) },
  epsilon: { label: `ε-insensitive (ε = ${REG_EPS})`, formula: 'max(0, |e| − ε)', f: (e) => Math.max(0, Math.abs(e) - REG_EPS), d: (e) => (Math.abs(e) > REG_EPS ? 2 * Math.sign(e) : 0) },
};
export const REG_NAMES = ['squared', 'huber', 'epsilon'] as const;
export const REG = REG_NAMES.map((name) => {
  const L = REG_LOSS[name], r = rng(81), n = XO.length, idx = [...Array(n).keys()];
  let w = 0, b = MEAN_PRICE, step = 0;
  for (let e = 0; e < REG_EPOCHS; e++) {
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (const k of idx) { const g = L.d(w * XO[k] + b - YO[k]), lr = 0.05 / (1 + 0.02 * step); w -= lr * g * XO[k]; b -= lr * g; step++; }
  }
  return { name, ...L, w, b, val: rmseOf(LVAL, w, b), test: rmseOf(LTEST, w, b), clean: rmseOf([...LVAL, ...LTEST], w, b), slope: w / SX };
});
export const REG_REF = (() => { const w = sum(XZ.map((z, i) => z * (Y[i] - MEAN_PRICE))) / sum(XZ.map((z) => z * z)); return { w, b: MEAN_PRICE, clean: rmseOf([...LVAL, ...LTEST], w, MEAN_PRICE) }; })();
/** the same squared-error fit when the outlier is in the data (closed form), to compare with the robust losses */
export const REG_OLS_OUT = (() => { const my = mean(YO), w = sum(XO.map((z, i) => z * (YO[i] - my))) / sum(XO.map((z) => (z - mean(XO)) * z)); return { w, b: my - w * mean(XO) }; })();

/* ---------- step 12: regularisation penalties in the update (size + bedrooms, both standardised) ---------- */
const BEDS = LTRAIN.map((h) => h.beds), MBd = mean(BEDS), SBd = std(BEDS);
const X2 = LTRAIN.map((h, i) => [XZ[i], (h.beds - MBd) / SBd]);
export const PEN_ALPHA = 2, PEN_EPOCHS = 600;
export const PENALTIES = [
  { name: 'no penalty', l1: 0, l2: 0 }, { name: 'L2 (ridge)', l1: 0, l2: 1 }, { name: 'L1 (lasso)', l1: 1, l2: 0 }, { name: 'elastic net (50/50)', l1: 0.5, l2: 0.5 },
];
export const PEN = PENALTIES.map((p) => {
  const r = rng(91), idx = [...Array(N).keys()];
  let w = [0, 0], b = MEAN_PRICE, step = 0;
  for (let e = 0; e < PEN_EPOCHS; e++) {
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (const k of idx) {
      const err = w[0] * X2[k][0] + w[1] * X2[k][1] + b - Y[k], lr = 0.02 / (1 + 0.01 * step);
      w = w.map((wi, j) => {
        let v = wi - lr * (2 * err * X2[k][j] + PEN_ALPHA * p.l2 * wi);
        const t = lr * PEN_ALPHA * p.l1; v = Math.sign(v) * Math.max(0, Math.abs(v) - t); // L1: soft-threshold after the step
        return v;
      });
      b -= lr * 2 * err; step++;
    }
  }
  const pred = (h: LHouse) => w[0] * zOf(h.size) + w[1] * ((h.beds - MBd) / SBd) + b;
  const rm = (hs: LHouse[]) => Math.sqrt(mean(hs.map((h) => (pred(h) - h.price) ** 2)));
  return { ...p, w, b, val: rm(LVAL), test: rm(LTEST), train: rm(LTRAIN) };
});
export const FEATURES = ['size', 'bedrooms'] as const;

/* ---------- step 14: online learning with partial_fit ---------- */
export const CHUNKS = 8, CHUNK_N = 10, DRIFT_AT = 5, DRIFT = 18;
export const STREAM = (() => {
  const r = rng(101), g = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  let w = 0, b = 0, step = 0;
  const out: { k: number; pts: { size: number; price: number }[]; before: { w: number; b: number }; after: { w: number; b: number }; rmseBefore: number; rmseAfter: number }[] = [];
  for (let k = 0; k < CHUNKS; k++) {
    const pts = Array.from({ length: CHUNK_N }, () => {
      const size = Math.round(45 + r() * 150), beds = Math.max(1, Math.min(5, Math.round(size / 40 + (r() - 0.5))));
      return { size, price: Math.round(0.42 * size + 6 * beds + 4 + 7 * g() + (k >= DRIFT_AT ? DRIFT : 0)) };
    });
    const before = { w, b }, rm = () => Math.sqrt(mean(pts.map((p) => (predZ(p.size, w, b) - p.price) ** 2)));
    const rmseBefore = rm();
    const idx = pts.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (const i of idx) { const z = zOf(pts[i].size), e = w * z + b - pts[i].price; const lr = 0.05; w -= lr * 2 * e * z; b -= lr * 2 * e; step++; }
    out.push({ k, pts, before, after: { w, b }, rmseBefore, rmseAfter: rm() });
  }
  return out;
})();

/* ---------- step 15: cost to get close to the best fit (examples processed until within 10% of the minimum loss) ---------- */
export const COST = [
  { name: 'full batch (16)', color: '#2563eb', run: BATCH, bs: N },
  { name: 'mini-batch (4)', color: '#16a34a', run: MINI4, bs: 4 },
  { name: 'SGD (1)', color: '#dc2626', run: SGD1, bs: 1 },
].map(({ name, color, run, bs }) => {
  const k = run.updLoss.findIndex((l) => l <= MIN.loss * 1.1);
  return { name, color, updates: k < 0 ? null : k, examples: k < 0 ? null : k * bs, bs };
});

/** the two scaling runs as Run objects (path = weights after each epoch), for the contour plot */
export const SCALE_RUNS: Run[] = ([['standardised size', '#16a34a', SCALE.z.pts, lossZ], ['raw size (m²)', '#dc2626', SCALE.r.pts, lossR]] as const).map(([name, color, pts, lf]) => ({
  name, color, batch: N, lr: 0, path: pts, used: [], epochEnd: pts.map((_, i) => i), epochLoss: pts.map((p) => lf(p.w, p.b)), updLoss: pts.map((p) => lf(p.w, p.b)), epochs: pts.length - 1,
}));
export const MIN_RAW = { w: MIN.w / SX, b: MIN.b - (MIN.w / SX) * MX };
