/**
 * Running project for the ML-workflow story: "will this flat sell within 30 days?".
 * 200 listings (170 distinct flats + 30 duplicate listings of the same flat), 12 months of history, then 4 later
 * "production" months of 100 listings that drift. Everything shown in the lesson (leakage score, split estimates,
 * pipeline mistakes, model scores, cross-validation, slices, threshold costs, PSI, decay, retraining) is computed
 * here with seeded randomness. No Node-only APIs.
 */
export type Flat = {
  id: number; flat: number; month: number; seller: number; tier: number;
  size: number; age: number; floor: number; metro: number | null; ask: number; photos: number;
  closing: number; // % discount agreed at closing: only exists AFTER a sale (0 when unsold)
  sold: 0 | 1;
};

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const r = rng(2024);
const gauss = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d;
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export const N_SELLERS = 25;
const SELLER_EFFECT = Array.from({ length: N_SELLERS }, () => 0.6 * gauss());

/** how "late" the market is: k = 0 for history, 1..4 for the production months */
function make(month: number, k: number): Omit<Flat, 'id' | 'flat'> {
  const seller = 1 + Math.floor(r() * N_SELLERS);
  const tier = 1 + Math.floor(r() * 3);
  const size = round(45 + r() * 110);
  const age = round(r() * 35);
  const floor = 1 + round(r() * 14);
  const metro = r() < 0.12 ? null : round(0.2 + r() * 4.5, 1);
  const ask = Math.max(0.7, round(1 + 0.12 * gauss() + 0.03 * k, 2));
  const photos = Math.min(40, Math.max(1, round(2 + Math.exp(1.5 + 0.6 * gauss()))));
  const m = metro ?? 2.5;
  const logit = 0.2 - (12 + 0.3 * month) * (ask - 1) - 0.55 * (m - 2.5) + 0.08 * (Math.min(photos, 20) - 8) - 0.04 * (age - 15)
    - 6 * Math.max(0, ask - 1.1) * (m > 3 ? 1 : 0) + SELLER_EFFECT[seller - 1]
    // later months: cheaper localities slow down, premium ones speed up (the ranking itself changes)
    + k * (-0.35 - 1.1 * (tier === 3 ? 1 : 0) + 0.6 * (tier === 1 ? 1 : 0));
  const sold: 0 | 1 = r() < sigmoid(logit) ? 1 : 0;
  const closing = sold ? round(2 + 3 * r(), 1) : 0;
  return { month, seller, tier, size, age, floor, metro, ask, photos, closing, sold };
}

const BASE = Array.from({ length: 170 }, (_, i) => ({ flat: i + 1, ...make(Math.min(11, Math.floor((i * 12) / 170)), 0) }));
const TWINS = Array.from({ length: 30 }, () => {
  const o = BASE[Math.floor(r() * BASE.length)];
  return { ...o, month: Math.min(11, o.month + (r() < 0.5 ? 0 : 1)), ask: round(o.ask * (1 + (r() - 0.5) * 0.02), 2) };
});
export const HIST: Flat[] = [...BASE, ...TWINS].sort((a, b) => a.month - b.month || a.flat - b.flat).map((f, i) => ({ ...f, id: i + 1 }));
export const PROD_MONTHS = [12, 13, 14, 15];
export const PROD: Flat[] = PROD_MONTHS.flatMap((m, k) => Array.from({ length: 100 }, (_, i) => ({ flat: 1000 + k * 100 + i, id: 1000 + k * 100 + i, ...make(m, k + 1) })));

export const N = HIST.length;
export const TRAIN_END = 6, VAL_END = 9; // months 0-6 train, 7-9 validation, 10-11 test
export const TRAIN = HIST.filter((f) => f.month <= TRAIN_END);
export const VAL = HIST.filter((f) => f.month > TRAIN_END && f.month <= VAL_END);
export const TEST = HIST.filter((f) => f.month > VAL_END);
export const SOLD_RATE = HIST.reduce((s, f) => s + f.sold, 0) / N;
export const COST_FP = 3, COST_FN = 2; // ₹ thousand: said "will sell" but did not / said "will not sell" but it did

/* ---------------- metrics ---------------- */
export function auc(score: number[], y: number[]) {
  let num = 0, pairs = 0;
  for (let i = 0; i < y.length; i++) if (y[i] === 1) for (let j = 0; j < y.length; j++) if (y[j] === 0) { pairs++; num += score[i] > score[j] ? 1 : score[i] === score[j] ? 0.5 : 0; }
  return pairs ? num / pairs : 0.5;
}
export function confusion(p: number[], y: number[], t: number) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  p.forEach((v, i) => { const pred = v >= t ? 1 : 0; if (pred && y[i]) tp++; else if (pred && !y[i]) fp++; else if (!pred && y[i]) fn++; else tn++; });
  const n = y.length;
  return { tp, fp, fn, tn, n, acc: n ? (tp + tn) / n : 0, cost: n ? (COST_FP * fp + COST_FN * fn) / n : 0 };
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); };

/* ---------------- preprocessing pipeline ---------------- */
export const FEATS = ['size', 'age', 'floor', 'metro distance', 'metro missing', 'asking ratio', 'photos (log)', 'locality tier'];
const rawRow = (f: Flat, extra?: (f: Flat) => number[]) => [f.size, f.age, f.floor, f.metro ?? NaN, f.metro === null ? 1 : 0, f.ask, Math.log1p(f.photos), f.tier, ...(extra ? extra(f) : [])];
type Prep = { med: number; mu: number[]; sd: number[] };
function fitPrep(rows: Flat[], extra?: (f: Flat) => number[]): Prep {
  const raw = rows.map((f) => rawRow(f, extra));
  const metros = raw.map((x) => x[3]).filter((v) => !Number.isNaN(v)).sort((a, b) => a - b);
  const med = metros[Math.floor(metros.length / 2)];
  const filled = raw.map((x) => x.map((v, j) => (j === 3 && Number.isNaN(v) ? med : v)));
  const cols = filled[0].map((_, j) => filled.map((x) => x[j]));
  return { med, mu: cols.map(mean), sd: cols.map((c) => sd(c) || 1) };
}
function applyPrep(p: Prep, rows: Flat[], extra?: (f: Flat) => number[]): number[][] {
  return rows.map((f) => rawRow(f, extra).map((v, j) => ((j === 3 && Number.isNaN(v) ? p.med : v) - p.mu[j]) / p.sd[j]));
}

/* ---------------- models ---------------- */
function fitLogit(X: number[][], y: number[], epochs = 400, lr = 0.3, l2 = 0.02) {
  const d = X[0].length; let w = new Array(d).fill(0), b = 0;
  for (let e = 0; e < epochs; e++) {
    const gw = new Array(d).fill(0); let gb = 0;
    X.forEach((x, i) => { const err = sigmoid(x.reduce((s, v, j) => s + v * w[j], b)) - y[i]; x.forEach((v, j) => { gw[j] += err * v; }); gb += err; });
    w = w.map((v, j) => v - lr * (gw[j] / X.length + l2 * v)); b -= (lr * gb) / X.length;
  }
  return (Z: number[][]) => Z.map((x) => sigmoid(x.reduce((s, v, j) => s + v * w[j], b)));
}

type Tree = { f: number; t: number; l: Tree; r: Tree } | { v: number };
function growTree(X: number[][], g: number[], h: number[], idx: number[], depth: number): Tree {
  const lam = 1, G = idx.reduce((s, i) => s + g[i], 0), H = idx.reduce((s, i) => s + h[i], 0);
  const leaf = { v: G / (H + lam) };
  if (depth === 0 || idx.length < 8) return leaf;
  let best = { gain: 1e-6, f: -1, t: 0 };
  for (let f = 0; f < X[0].length; f++) {
    const s = [...idx].sort((a, b) => X[a][f] - X[b][f]); let gl = 0, hl = 0;
    for (let k = 0; k < s.length - 1; k++) {
      gl += g[s[k]]; hl += h[s[k]];
      if (X[s[k]][f] === X[s[k + 1]][f] || k + 1 < 3 || s.length - k - 1 < 3) continue;
      const gain = (gl * gl) / (hl + lam) + ((G - gl) ** 2) / (H - hl + lam) - (G * G) / (H + lam);
      if (gain > best.gain) best = { gain, f, t: (X[s[k]][f] + X[s[k + 1]][f]) / 2 };
    }
  }
  if (best.f < 0) return leaf;
  return { f: best.f, t: best.t, l: growTree(X, g, h, idx.filter((i) => X[i][best.f] <= best.t), depth - 1), r: growTree(X, g, h, idx.filter((i) => X[i][best.f] > best.t), depth - 1) };
}
const walk = (t: Tree, x: number[]): number => ('v' in t ? t.v : walk(x[t.f] <= t.t ? t.l : t.r, x));
function fitBoost(X: number[][], y: number[], rounds = 60, depth = 3, lr = 0.15) {
  const p0 = Math.min(0.99, Math.max(0.01, mean(y))), F0 = Math.log(p0 / (1 - p0));
  const F = new Array(X.length).fill(F0), trees: Tree[] = [], all = X.map((_, i) => i);
  for (let m = 0; m < rounds; m++) {
    const p = F.map(sigmoid), g = p.map((q, i) => y[i] - q), h = p.map((q) => q * (1 - q));
    const t = growTree(X, g, h, all, depth); trees.push(t);
    X.forEach((x, i) => { F[i] += lr * walk(t, x); });
  }
  return (Z: number[][]) => Z.map((x) => sigmoid(trees.reduce((s, t) => s + lr * walk(t, x), F0)));
}
export type ModelKind = 'logistic' | 'boosted';
type Fit = (X: number[][], y: number[]) => (Z: number[][]) => number[];
const FITS: Record<ModelKind, Fit> = { logistic: (X, y) => fitLogit(X, y), boosted: (X, y) => fitBoost(X, y) };
export const MODEL_NAME: Record<ModelKind, string> = { logistic: 'logistic regression', boosted: 'boosted trees' };
const ys = (rows: Flat[]) => rows.map((f) => f.sold);

/** full pipeline: fit scaler/imputer on `fit` rows only, fit the model, return a predictor for any rows */
export function pipeline(kind: ModelKind, fit: Flat[], extra?: (f: Flat) => number[], prepRows: Flat[] = fit) {
  const prep = fitPrep(prepRows, extra), model = FITS[kind](applyPrep(prep, fit, extra), ys(fit));
  return (rows: Flat[]) => model(applyPrep(prep, rows, extra));
}
const aucOf = (pred: (rows: Flat[]) => number[], rows: Flat[]) => auc(pred(rows), ys(rows));

/* ---------------- 3. problem framing: baselines ---------------- */
export const FRAME = (() => {
  const valRate = mean(ys(VAL));
  const never = confusion(VAL.map(() => 0), ys(VAL), 0.5), always = confusion(VAL.map(() => 1), ys(VAL), 0.5);
  return { rate: SOLD_RATE, valRate, majorityAcc: Math.max(valRate, 1 - valRate), neverCost: never.cost, alwaysCost: always.cost };
})();

/* ---------------- 4. leakage trap ---------------- */
export const LEAK = (() => {
  const leakCol = (f: Flat) => [f.closing];
  const bad = pipeline('logistic', TRAIN, leakCol), good = pipeline('logistic', TRAIN);
  const pb = bad(VAL, ), pg = good(VAL);
  return {
    withAuc: auc(pb, ys(VAL)), withAcc: confusion(pb, ys(VAL), 0.5).acc,
    withoutAuc: auc(pg, ys(VAL)), withoutAcc: confusion(pg, ys(VAL), 0.5).acc,
    soldWithDiscount: HIST.filter((f) => f.sold && f.closing > 0).length, unsoldWithDiscount: HIST.filter((f) => !f.sold && f.closing > 0).length,
  };
})();

/* ---------------- 5. exploratory look ---------------- */
export const EDA = (() => {
  const missing = { metro: HIST.filter((f) => f.metro === null).length, closing: 0 };
  const asks = HIST.map((f) => f.ask), photos = HIST.map((f) => f.photos);
  const hist = (xs: number[], lo: number, hi: number, bins: number) => { const c = new Array(bins).fill(0); xs.forEach((v) => { c[Math.min(bins - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * bins)))]++; }); return c; };
  const sorted = [...photos].sort((a, b) => a - b);
  return {
    missing, askHist: hist(asks, 0.7, 1.4, 14), askLo: 0.7, askHi: 1.4, photoHist: hist(photos, 0, 40, 10),
    photoMedian: sorted[Math.floor(sorted.length / 2)], photoMax: sorted[sorted.length - 1], photoMean: mean(photos),
    tierCounts: [1, 2, 3].map((t) => HIST.filter((f) => f.tier === t).length),
    tierRate: [1, 2, 3].map((t) => mean(HIST.filter((f) => f.tier === t).map((f) => f.sold))),
    twins: N - new Set(HIST.map((f) => f.flat)).size,
  };
})();

/* ---------------- 6. split strategies ---------------- */
function shuffled<T>(xs: T[], seed: number) { const q = rng(seed), a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const SPLIT = (() => {
  const future = PROD.filter((f) => f.month === 12); // the next real month: the truth we want to predict
  const nTrain = TRAIN.length, nVal = VAL.length;
  const random = shuffled(HIST, 11);
  const flatIds = shuffled([...new Set(HIST.map((f) => f.flat))], 12), cut = Math.round((flatIds.length * nTrain) / N), cut2 = Math.round((flatIds.length * (nTrain + nVal)) / N);
  const gTrain = new Set(flatIds.slice(0, cut)), gVal = new Set(flatIds.slice(cut, cut2));
  const parts = {
    random: { train: random.slice(0, nTrain), val: random.slice(nTrain, nTrain + nVal) },
    grouped: { train: HIST.filter((f) => gTrain.has(f.flat)), val: HIST.filter((f) => gVal.has(f.flat)) },
    time: { train: TRAIN, val: VAL },
  };
  const out = {} as Record<'random' | 'grouped' | 'time', { nTrain: number; nVal: number; val: number; future: number; twinsAcross: number }>;
  (Object.keys(parts) as (keyof typeof parts)[]).forEach((k) => {
    const { train, val } = parts[k], pred = pipeline('boosted', train);
    const trainFlats = new Set(train.map((f) => f.flat));
    out[k] = { nTrain: train.length, nVal: val.length, val: aucOf(pred, val), future: aucOf(pred, future), twinsAcross: val.filter((f) => trainFlats.has(f.flat)).length };
  });
  return out;
})();

/* ---------------- 7. preprocessing: right vs wrong ---------------- */
export const PREP = (() => {
  const t = ys(TRAIN);
  // (a) scaler and imputer statistics from ALL months instead of train only
  const right = aucOf(pipeline('logistic', TRAIN), VAL);
  const wrong = aucOf(pipeline('logistic', TRAIN, undefined, HIST), VAL);
  // (b) target encoding of the seller (share of that seller's flats that sold): train rows only vs all rows including validation
  const rate = (rows: Flat[]) => { const base = mean(ys(rows)), m = new Map<number, number[]>(); rows.forEach((f) => m.set(f.seller, [...(m.get(f.seller) ?? []), f.sold])); return (s: number) => (m.has(s) ? mean(m.get(s)!) : base); };
  const encTrain = rate(TRAIN), encAll = rate(HIST);
  const encRight = aucOf(pipeline('logistic', TRAIN, (f) => [encTrain(f.seller)]), VAL);
  const encWrong = aucOf(pipeline('logistic', TRAIN, (f) => [encAll(f.seller)]), VAL);
  const trainNoEnc = auc(pipeline('logistic', TRAIN)(TRAIN), t);
  return { right, wrong, encRight, encWrong, trainNoEnc, medianTrain: fitPrep(TRAIN).med, medianAll: fitPrep(HIST).med };
})();

/* ---------------- 8. baseline vs stronger model ---------------- */
export const MODELS = (() => {
  const row = (kind: ModelKind) => { const p = pipeline(kind, TRAIN); return { kind, train: aucOf(p, TRAIN), val: aucOf(p, VAL), valAcc: confusion(p(VAL), ys(VAL), 0.5).acc, pred: p }; };
  const logistic = row('logistic'), boosted = row('boosted');
  const winner: ModelKind = boosted.val > logistic.val ? 'boosted' : 'logistic';
  return { logistic, boosted, winner, chosen: winner === 'boosted' ? boosted : logistic };
})();
export const CHOSEN = MODELS.winner;

/* ---------------- 9. cross-validation (5 folds, grouped by flat so duplicate listings stay together) ---------------- */
export const CV = (() => {
  const flats = shuffled([...new Set(TRAIN.map((f) => f.flat))], 21), K = 5;
  const foldOf = new Map<number, number>(); flats.forEach((id, i) => foldOf.set(id, i % K));
  const scores = (kind: ModelKind) => Array.from({ length: K }, (_, k) => {
    const tr = TRAIN.filter((f) => foldOf.get(f.flat) !== k), va = TRAIN.filter((f) => foldOf.get(f.flat) === k);
    return aucOf(pipeline(kind, tr), va);
  });
  const lg = scores('logistic'), bo = scores('boosted');
  return { k: K, logistic: lg, boosted: bo, lgMean: mean(lg), lgSd: sd(lg), boMean: mean(bo), boSd: sd(bo), chosen: CHOSEN === 'boosted' ? bo : lg };
})();

/* ---------------- 10. error analysis on validation ---------------- */
export const ERR = (() => {
  const p = MODELS.chosen.pred(VAL), y = ys(VAL), t = 0.5;
  const slice = (name: string, keep: (f: Flat) => boolean) => { const ix = VAL.map((f, i) => (keep(f) ? i : -1)).filter((i) => i >= 0); return { name, ...confusion(ix.map((i) => p[i]), ix.map((i) => y[i]), t) }; };
  const slices = [slice('tier 1', (f) => f.tier === 1), slice('tier 2', (f) => f.tier === 2), slice('tier 3', (f) => f.tier === 3), slice('metro known', (f) => f.metro !== null), slice('metro missing', (f) => f.metro === null)];
  const tiers = slices.slice(0, 3);
  const worst = [...tiers].sort((a, b) => b.cost - a.cost)[0];
  return { all: confusion(p, y, t), slices, tiers, worst };
})();

/* ---------------- 11. threshold from business cost, then the test set once ---------------- */
/** the deployed model: the chosen type refitted on train + validation months (0-9); the test months are untouched until the end */
export const DEV = [...TRAIN, ...VAL];
export const FINAL = pipeline(CHOSEN, DEV);
export const THR = (() => {
  // honest probabilities for every development flat: 5 grouped folds, each flat scored by a model that never saw it
  const flats = shuffled([...new Set(DEV.map((f) => f.flat))], 31), K = 5, foldOf = new Map<number, number>();
  flats.forEach((id, i) => foldOf.set(id, i % K));
  const oof = new Map<number, number>();
  for (let k = 0; k < K; k++) {
    const tr = DEV.filter((f) => foldOf.get(f.flat) !== k), va = DEV.filter((f) => foldOf.get(f.flat) === k), pr = pipeline(CHOSEN, tr)(va);
    va.forEach((f, i) => oof.set(f.id, pr[i]));
  }
  const p = DEV.map((f) => oof.get(f.id)!), y = ys(DEV);
  const grid = Array.from({ length: 19 }, (_, i) => round(0.05 + i * 0.05, 2));
  const curve = grid.map((t) => ({ t, ...confusion(p, y, t) }));
  const best = curve.reduce((a, b) => (b.cost < a.cost ? b : a));
  const pt = FINAL(TEST), yt = ys(TEST);
  return {
    curve, best, atHalf: curve.find((c) => c.t === 0.5)!, theory: COST_FP / (COST_FP + COST_FN), nDev: DEV.length,
    test: { ...confusion(pt, yt, best.t), auc: auc(pt, yt), n: TEST.length },
    testHalf: confusion(pt, yt, 0.5),
    testNever: confusion(pt.map(() => 0), yt, 0.5), testAlways: confusion(pt.map(() => 1), yt, 0.5),
  };
})();

/* ---------------- 12. deploy and monitor ---------------- */
const quantiles = (xs: number[], bins: number) => { const s = [...xs].sort((a, b) => a - b); return Array.from({ length: bins - 1 }, (_, i) => s[Math.floor(((i + 1) / bins) * s.length)]); };
function psi(ref: number[], cur: number[], bins = 5) {
  const cuts = quantiles(ref, bins), share = (xs: number[]) => { const c = new Array(bins).fill(0); xs.forEach((v) => { let b = 0; while (b < cuts.length && v > cuts[b]) b++; c[b]++; }); return c.map((x) => Math.max(x / xs.length, 1e-4)); };
  const e = share(ref), a = share(cur);
  return e.reduce((s, ei, i) => s + (a[i] - ei) * Math.log(a[i] / ei), 0);
}
export const PSI_ALERT = 0.25, AUC_FLOOR = 0.65;
export const MONITOR = (() => {
  const base = TRAIN;
  const feats: { name: string; get: (f: Flat) => number | null }[] = [
    { name: 'asking ratio', get: (f) => f.ask }, { name: 'size', get: (f) => f.size }, { name: 'photos', get: (f) => f.photos }, { name: 'locality tier', get: (f) => f.tier },
  ];
  const col = (rows: Flat[], g: (f: Flat) => number | null) => rows.map(g).filter((v): v is number => v !== null);
  const pred = FINAL;
  const prec = (p: number[], y: number[]) => { const c = confusion(p, y, THR.best.t); return c.tp + c.fp ? c.tp / (c.tp + c.fp) : 0; };
  const months = PROD_MONTHS.map((m) => {
    const rows = PROD.filter((f) => f.month === m), y = ys(rows), p = pred(rows);
    const psis = feats.map((ft) => ({ name: ft.name, psi: psi(col(base, ft.get), col(rows, ft.get), ft.name === 'locality tier' ? 3 : 5) }));
    return { month: m, n: rows.length, soldRate: mean(y), psiAsk: psis[0].psi, psis, auc: auc(p, y), cost: confusion(p, y, THR.best.t).cost, prec: prec(p, y), predRate: mean(p.map((v) => (v >= THR.best.t ? 1 : 0))), askMean: mean(rows.map((f) => f.ask)) };
  });
  // the noise floor: validation months against training months, no real change
  const quiet = psi(col(base, (f) => f.ask), col(VAL, (f) => f.ask));
  const trigger = months.find((mo) => mo.psiAsk > PSI_ALERT || mo.auc < AUC_FLOOR) ?? null;
  // retrain on every labelled month before the trigger month and score the months after it
  let retrained: { month: number; auc: number; cost: number; prec: number; oldAuc: number; oldCost: number; oldPrec: number }[] = [];
  let trainedOn = 0;
  if (trigger) {
    const upto = [...HIST, ...PROD.filter((f) => f.month <= trigger.month)]; trainedOn = upto.length;
    const np = pipeline(CHOSEN, upto);
    retrained = months.filter((mo) => mo.month > trigger.month).map((mo) => {
      const rows = PROD.filter((f) => f.month === mo.month), y = ys(rows), pn = np(rows);
      return { month: mo.month, auc: auc(pn, y), cost: confusion(pn, y, THR.best.t).cost, prec: prec(pn, y), oldAuc: mo.auc, oldCost: mo.cost, oldPrec: mo.prec };
    });
  }
  return { months, quiet, trigger, retrained, trainedOn, testAuc: THR.test.auc, testCost: THR.test.cost, testPrec: THR.test.tp / (THR.test.tp + THR.test.fp) };
})();

export const f2 = (v: number) => v.toFixed(2);
export const f3 = (v: number) => v.toFixed(3);
export const pct = (v: number) => `${Math.round(v * 100)}%`;
