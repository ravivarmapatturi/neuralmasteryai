/**
 * Running example for the time-series story: 4 years (48 months) of monthly sales with a trend, a yearly season,
 * noise and one holiday spike. Everything the lesson shows (time split, leakage test, decomposition, ACF, baselines,
 * exponential smoothing, AR, lag-feature models, walk-forward folds, horizon error, intervals, metrics) is computed here.
 */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const r = rng(11);
const gauss = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const N = 48, NTRAIN = 36, NTEST = N - NTRAIN, M = 12;
/** true recipe: sales = 100 + 1.5·t + season(month) + noise(σ=5) (+ a holiday spike of 28 in month 23) */
const seasonTrue = (m: number) => 22 * Math.sin((2 * Math.PI * (m - 2)) / 12) + (m === 11 ? 10 : 0);
export const HOLIDAY_T = 23, HOLIDAY_BUMP = 28;
export const Y: number[] = Array.from({ length: N }, (_, t) => {
  const v = 100 + 1.5 * t + seasonTrue(t % M) + 5 * gauss() + (t === HOLIDAY_T ? HOLIDAY_BUMP : 0);
  return Math.round(v * 10) / 10;
});
export const monthOf = (t: number) => t % M;
export const labelOf = (t: number) => `${MONTHS[t % M]} Y${Math.floor(t / M) + 1}`;
export const TRAIN = Y.slice(0, NTRAIN), TEST = Y.slice(NTRAIN);
export const YMIN = Math.min(...Y), YMAX = Math.max(...Y);

/* ---------------------------------------------------------------- small helpers */
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const mean = (a: number[]) => sum(a) / a.length;
const mae = (a: number[], f: number[]) => mean(a.map((v, i) => Math.abs(v - f[i])));
const rmse = (a: number[], f: number[]) => Math.sqrt(mean(a.map((v, i) => (v - f[i]) ** 2)));
const mape = (a: number[], f: number[]) => 100 * mean(a.map((v, i) => Math.abs((v - f[i]) / v)));
const smape = (a: number[], f: number[]) => 100 * mean(a.map((v, i) => (2 * Math.abs(v - f[i])) / (Math.abs(v) + Math.abs(f[i]))));
const MASE_SCALE = mean(TRAIN.slice(M).map((v, i) => Math.abs(v - TRAIN[i])));
const mase = (a: number[], f: number[]) => mae(a, f) / MASE_SCALE;

/** solve A x = b by Gaussian elimination with partial pivoting */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length, a = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(a[k][i]) > Math.abs(a[p][i])) p = k;
    [a[i], a[p]] = [a[p], a[i]];
    for (let k = i + 1; k < n; k++) { const f = a[k][i] / a[i][i]; for (let j = i; j <= n; j++) a[k][j] -= f * a[i][j]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = a[i][n]; for (let j = i + 1; j < n; j++) s -= a[i][j] * x[j]; x[i] = s / a[i][i]; }
  return x;
}
/** least squares (tiny ridge for stability) */
function ols(X: number[][], y: number[], ridge = 1e-6): number[] {
  const k = X[0].length;
  const A = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => sum(X.map((row) => row[i] * row[j])) + (i === j ? ridge : 0)));
  const b = Array.from({ length: k }, (_, i) => sum(X.map((row, n) => row[i] * y[n])));
  return solve(A, b);
}

/* ---------------------------------------------------------------- 2. time split vs random split (leakage) */
/** the model: predict a month by averaging the nearest TRAINING month before it and the nearest one after it (only the one before if there is none after) */
function neighbourPredict(isTrain: boolean[], t: number) {
  let lo = -1, hi = -1;
  for (let k = t - 1; k >= 0; k--) if (isTrain[k]) { lo = k; break; }
  for (let k = t + 1; k < N; k++) if (isTrain[k]) { hi = k; break; }
  const a = lo >= 0 ? Y[lo] : Y[hi];
  const b = hi >= 0 ? Y[hi] : Y[lo];
  return { pred: (a + b) / 2, lo, hi };
}
/** 12 test months picked at random (seeded shuffle) */
const shuf = rng(5);
const order = Array.from({ length: N }, (_, i) => i);
for (let i = N - 1; i > 0; i--) { const j = Math.floor(shuf() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
const RAND_TEST = order.slice(0, NTEST).sort((a, b) => a - b);
const randTrainMask = Y.map((_, t) => !RAND_TEST.includes(t));
const timeTrainMask = Y.map((_, t) => t < NTRAIN);
export const LEAK = (() => {
  const randRows = RAND_TEST.map((t) => ({ t, ...neighbourPredict(randTrainMask, t), actual: Y[t] }));
  const timeRows = Array.from({ length: NTEST }, (_, k) => NTRAIN + k).map((t) => ({ t, ...neighbourPredict(timeTrainMask, t), actual: Y[t] }));
  return {
    randTest: RAND_TEST,
    randRows, timeRows,
    randMae: mae(randRows.map((q) => q.actual), randRows.map((q) => q.pred)),
    timeMae: mae(timeRows.map((q) => q.actual), timeRows.map((q) => q.pred)),
    /** how many random test months have a training month AFTER them (that is, a peek into the future) */
    peeks: randRows.filter((q) => q.hi >= 0).length,
  };
})();

/* ---------------------------------------------------------------- 3. decomposition (additive, centred 2×12 moving average) */
export const DECOMP = (() => {
  const trend: (number | null)[] = Array.from({ length: N }, (_, t) => (t >= 6 && t <= N - 7 ? (0.5 * Y[t - 6] + sum(Y.slice(t - 5, t + 6)) + 0.5 * Y[t + 6]) / 12 : null));
  const byMonth: number[][] = Array.from({ length: M }, () => []);
  Y.forEach((v, t) => { const tr = trend[t]; if (tr !== null) byMonth[t % M].push(v - tr); });
  const raw = byMonth.map(mean), centre = mean(raw);
  const season = raw.map((v) => v - centre);
  const resid: (number | null)[] = Y.map((v, t) => (trend[t] === null ? null : v - (trend[t] as number) - season[t % M]));
  const rv = resid.filter((v): v is number => v !== null);
  const peak = season.indexOf(Math.max(...season)), low = season.indexOf(Math.min(...season));
  const spike = resid.map((v, t) => ({ v: v ?? 0, t })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
  const tv = trend.filter((v): v is number => v !== null);
  return {
    trend, season, resid, peak, low, spike,
    slope: (tv[tv.length - 1] - tv[0]) / (tv.length - 1),
    residSd: Math.sqrt(mean(rv.map((v) => v * v))),
    seasonRange: Math.max(...season) - Math.min(...season),
  };
})();

/* ---------------------------------------------------------------- 4. stationarity: differencing and the ACF */
export const D1 = Y.slice(1).map((v, i) => v - Y[i]);
export const D12 = Y.slice(M).map((v, i) => v - Y[i]);
export function acf(x: number[], maxLag: number): number[] {
  const m = mean(x), den = sum(x.map((v) => (v - m) ** 2));
  return Array.from({ length: maxLag }, (_, i) => { const k = i + 1; let s = 0; for (let t = 0; t + k < x.length; t++) s += (x[t] - m) * (x[t + k] - m); return s / den; });
}
export const MAXLAG = 24;
export const SERIES_KINDS = ['raw', 'diff1', 'diff12'] as const;
export type SeriesKind = (typeof SERIES_KINDS)[number];
export const SERIES_OF: Record<SeriesKind, number[]> = { raw: Y, diff1: D1, diff12: D12 };
export const ACFS: Record<SeriesKind, number[]> = { raw: acf(Y, MAXLAG), diff1: acf(D1, MAXLAG), diff12: acf(D12, MAXLAG) };
export const BAND = (kind: SeriesKind) => 1.96 / Math.sqrt(SERIES_OF[kind].length);
export const SPIKE12 = (() => { const a = ACFS.diff1; return { lag12: a[11], lag6: a[5], lag1: a[0], lag24: a[23] }; })();
const halfMean = (x: number[]) => { const h = Math.floor(x.length / 2); return [mean(x.slice(0, h)), mean(x.slice(h))]; };
export const STAT = { raw: halfMean(Y), diff1: halfMean(D1), diff12: halfMean(D12) };

/* ---------------------------------------------------------------- 5. baselines (fit on the first 36 months, forecast the last 12) */
export const FC_NAIVE = Array.from({ length: NTEST }, () => TRAIN[NTRAIN - 1]);
export const FC_SNAIVE = Array.from({ length: NTEST }, (_, h) => TRAIN[NTRAIN - M + h]);
export const MA_LEN = 12;
export const FC_MA = Array.from({ length: NTEST }, () => mean(TRAIN.slice(NTRAIN - MA_LEN)));
export const BASE_KINDS = ['naive', 'snaive', 'ma'] as const;
export type BaseKind = (typeof BASE_KINDS)[number];
export const FC_BASE: Record<BaseKind, number[]> = { naive: FC_NAIVE, snaive: FC_SNAIVE, ma: FC_MA };
export const BASE_ERR = { naive: mae(TEST, FC_NAIVE), snaive: mae(TEST, FC_SNAIVE), ma: mae(TEST, FC_MA) };

/* ---------------------------------------------------------------- 6. exponential smoothing */
export const ALPHAS = [0.1, 0.3, 0.6, 0.9] as const;
export function ses(y: number[], a: number): number[] {
  const lv: number[] = [y[0]];
  for (let t = 1; t < y.length; t++) lv.push(a * y[t] + (1 - a) * lv[t - 1]);
  return lv;
}
export const SES = ALPHAS.map((a) => {
  const level = ses(TRAIN, a), last = level[NTRAIN - 1];
  const fc = Array.from({ length: NTEST }, () => last);
  const oneStep = mean(TRAIN.slice(1).map((v, i) => Math.abs(v - level[i])));
  return { a, level, last, fc, err: mae(TEST, fc), oneStep };
});

export type HwParams = { a: number; b: number; g: number };
export type HwRun = { level: number[]; trend: number[]; season: number[][]; fitted: number[]; start: number; forecast: (h: number) => number };
/** additive Holt-Winters run over y (needs at least 24 points: year 1 gives the starting season, years 1-2 the starting trend) */
export function holtWinters(y: number[], p: HwParams): HwRun {
  const m1 = mean(y.slice(0, M)), m2 = mean(y.slice(M, 2 * M));
  const trend0 = (m2 - m1) / M;
  let level = m1 + trend0 * 5.5, trend = trend0;
  let season = Array.from({ length: M }, (_, i) => y[i] - (m1 + trend0 * (i - 5.5)));
  const L: number[] = [], T: number[] = [], S: number[][] = [], F: number[] = [];
  for (let t = M; t < y.length; t++) {
    const s = season[t % M], pred = level + trend + s;
    F[t] = pred;
    const nl = p.a * (y[t] - s) + (1 - p.a) * (level + trend);
    const nt = p.b * (nl - level) + (1 - p.b) * trend;
    season = season.slice(); season[t % M] = p.g * (y[t] - nl) + (1 - p.g) * s;
    level = nl; trend = nt;
    L[t] = level; T[t] = trend; S[t] = season;
  }
  const n = y.length, lastSeason = season;
  return { level: L, trend: T, season: S, fitted: F, start: M, forecast: (h) => level + h * trend + lastSeason[(n + h - 1) % M] };
}
/** pick α, β, γ by grid search on the one-step error inside the training months */
export const HW_PARAMS: HwParams = (() => {
  let best = { a: 0.1, b: 0.01, g: 0.1 }, bestErr = Infinity;
  for (const a of [0.1, 0.3, 0.5, 0.7]) for (const b of [0.01, 0.05, 0.1, 0.2]) for (const g of [0.1, 0.3, 0.5, 0.7]) {
    const run = holtWinters(TRAIN, { a, b, g });
    let e = 0; for (let t = run.start; t < NTRAIN; t++) e += Math.abs(TRAIN[t] - run.fitted[t]);
    if (e < bestErr) { bestErr = e; best = { a, b, g }; }
  }
  return best;
})();
export const HW = (() => {
  const run = holtWinters(TRAIN, HW_PARAMS);
  const fc = Array.from({ length: NTEST }, (_, h) => run.forecast(h + 1));
  return { run, fc, err: mae(TEST, fc), oneStep: mean(TRAIN.slice(run.start).map((v, i) => Math.abs(v - run.fitted[run.start + i]))) };
})();

/* ---------------------------------------------------------------- 7. AR on the seasonally differenced series */
export const AR_ORDERS = [1, 2, 3] as const;
/** fit z_t = c + φ1·z(t−1) + … + φp·z(t−p) with z_t = y_t − y_(t−12), on the training months; forecast by feeding predictions back in */
export const AR = AR_ORDERS.map((p) => {
  const z = (t: number, y: number[]) => y[t] - y[t - M];
  const rows: number[][] = [], tgt: number[] = [];
  for (let t = M + p; t < NTRAIN; t++) { rows.push([1, ...Array.from({ length: p }, (_, i) => z(t - 1 - i, Y))]); tgt.push(z(t, Y)); }
  const coef = ols(rows, tgt);
  const resid = tgt.map((v, i) => v - sum(coef.map((c, k) => c * rows[i][k])));
  const ext = [...TRAIN];
  for (let t = NTRAIN; t < N; t++) {
    const zhat = coef[0] + sum(Array.from({ length: p }, (_, i) => coef[1 + i] * z(t - 1 - i, ext)));
    ext.push(ext[t - M] + zhat);
  }
  const fc = ext.slice(NTRAIN);
  return { p, coef, resid, fc, err: mae(TEST, fc), residAcf: acf(resid, 12), nRows: rows.length, band: 1.96 / Math.sqrt(resid.length) };
});

/* ---------------------------------------------------------------- 8. machine-learning approach: lag features -> regression / boosting */
export type FeatRow = { t: number; month: number; lag1: number; lag2: number; lag12: number; roll3: number; y: number };
const featRow = (y: number[], t: number): FeatRow => ({ t, month: (t % M) + 1, lag1: y[t - 1], lag2: y[t - 2], lag12: y[t - 12], roll3: (y[t - 1] + y[t - 2] + y[t - 3]) / 3, y: y[t] });
export const FEAT_ROWS: FeatRow[] = Array.from({ length: NTRAIN - M }, (_, i) => featRow(Y, M + i));
const linX = (f: FeatRow) => [1, f.lag1, f.lag12, Math.sin((2 * Math.PI * f.month) / 12), Math.cos((2 * Math.PI * f.month) / 12)];
export const LIN = (() => {
  const coef = ols(FEAT_ROWS.map(linX), FEAT_ROWS.map((f) => f.y), 1e-3);
  const ext = [...TRAIN];
  for (let t = NTRAIN; t < N; t++) { const f = featRow([...ext, 0], t); ext.push(sum(coef.map((c, k) => c * linX(f)[k]))); }
  const fc = ext.slice(NTRAIN);
  return { coef, fc, err: mae(TEST, fc), names: ['intercept', 'last month', 'same month last year', 'month (sin)', 'month (cos)'] };
})();

type Stump = { f: number; th: number; l: number; r: number };
/** boosting with stumps on the stationary target z = y − lag12, features: month, z(t−1), z(t−2) */
const bx = (y: number[], t: number) => [(t % M) + 1, y[t - 1] - y[t - 1 - M], y[t - 2] - y[t - 2 - M]];
export const BOOST_ROUNDS = 80, BOOST_LR = 0.1;
export const BOOST = (() => {
  const idx = Array.from({ length: NTRAIN - 2 * M }, (_, i) => 2 * M + i);
  const X = idx.map((t) => bx(Y, t)), tgt = idx.map((t) => Y[t] - Y[t - M]);
  const base = mean(tgt);
  const pred = tgt.map(() => base);
  const stumps: Stump[] = [];
  const trainMae: number[] = [mean(tgt.map((v, i) => Math.abs(v - pred[i])))];
  for (let m = 0; m < BOOST_ROUNDS; m++) {
    const res = tgt.map((v, i) => v - pred[i]);
    let best: (Stump & { sse: number }) | null = null;
    for (let f = 0; f < 3; f++) {
      const vals = [...new Set(X.map((x) => x[f]))].sort((a, b) => a - b);
      for (let k = 0; k + 1 < vals.length; k++) {
        const th = (vals[k] + vals[k + 1]) / 2;
        const L = res.filter((_, i) => X[i][f] <= th), R = res.filter((_, i) => X[i][f] > th);
        const l = mean(L), rr = mean(R);
        const sse = sum(L.map((v) => (v - l) ** 2)) + sum(R.map((v) => (v - rr) ** 2));
        if (!best || sse < best.sse) best = { f, th, l, r: rr, sse };
      }
    }
    const s = best!;
    stumps.push({ f: s.f, th: s.th, l: s.l, r: s.r });
    X.forEach((x, i) => { pred[i] += BOOST_LR * (x[s.f] <= s.th ? s.l : s.r); });
    trainMae.push(mean(tgt.map((v, i) => Math.abs(v - pred[i]))));
  }
  const zhat = (x: number[]) => base + BOOST_LR * sum(stumps.map((s) => (x[s.f] <= s.th ? s.l : s.r)));
  const ext = [...TRAIN];
  for (let t = NTRAIN; t < N; t++) ext.push(ext[t - M] + zhat(bx(ext, t)));
  const fc = ext.slice(NTRAIN);
  return { fc, err: mae(TEST, fc), trainMae, first: stumps[0], nTrain: idx.length };
})();
/** the methods side by side (used again in the metrics step) */
export const METHODS = [
  { id: 'naive', name: 'naive', fc: FC_NAIVE },
  { id: 'snaive', name: 'seasonal naive', fc: FC_SNAIVE },
  { id: 'hw', name: 'Holt-Winters', fc: HW.fc },
  { id: 'ar', name: 'seasonal AR', fc: AR[1].fc },
  { id: 'lin', name: 'lag regression', fc: LIN.fc },
  { id: 'boost', name: 'boosting', fc: BOOST.fc },
];
export const ML_KINDS = ['lin', 'boost'] as const;
export type MlKind = (typeof ML_KINDS)[number];

/* ---------------------------------------------------------------- 9. walk-forward (expanding window) validation */
export const WF_START = 24, WF_H = 3;
export const WF = (() => {
  const folds = [];
  for (let o = WF_START; o + WF_H <= N; o += WF_H) {
    const train = Y.slice(0, o), actual = Y.slice(o, o + WF_H);
    const run = holtWinters(train, HW_PARAMS);
    const hw = Array.from({ length: WF_H }, (_, h) => run.forecast(h + 1));
    const sn = Array.from({ length: WF_H }, (_, h) => train[o - M + h]);
    folds.push({ origin: o, actual, hw, sn, hwErr: mae(actual, hw), snErr: mae(actual, sn) });
  }
  return { folds, hwMean: mean(folds.map((f) => f.hwErr)), snMean: mean(folds.map((f) => f.snErr)), worst: folds.reduce((a, b) => (b.hwErr > a.hwErr ? b : a)) };
})();

/* ---------------------------------------------------------------- 10. horizon: error grows, intervals widen */
export const HORIZONS = Array.from({ length: M }, (_, i) => i + 1);
export const HZ = (() => {
  const errs: number[][] = HORIZONS.map(() => []), snErrs: number[][] = HORIZONS.map(() => []);
  for (let o = WF_START; o < N; o++) {
    const run = holtWinters(Y.slice(0, o), HW_PARAMS);
    for (const h of HORIZONS) {
      if (o + h > N) continue;
      errs[h - 1].push(Y[o + h - 1] - run.forecast(h));
      snErrs[h - 1].push(Y[o + h - 1] - Y[o + h - 1 - M]);
    }
  }
  const mae_ = errs.map((e) => mean(e.map(Math.abs))), sd = errs.map((e) => Math.sqrt(mean(e.map((v) => v * v)))), sn = snErrs.map((e) => mean(e.map(Math.abs)));
  const Z80 = 1.2816;
  const lo = HW.fc.map((f, i) => f - Z80 * sd[i]), hi = HW.fc.map((f, i) => f + Z80 * sd[i]);
  const covered = TEST.filter((v, i) => v >= lo[i] && v <= hi[i]).length;
  return { mae: mae_, sd, sn, counts: errs.map((e) => e.length), lo, hi, covered, z: Z80 };
})();

/* ---------------------------------------------------------------- 11. metrics */
export const METRIC_KINDS = ['MAE', 'RMSE', 'MAPE', 'sMAPE', 'MASE'] as const;
export type MetricKind = (typeof METRIC_KINDS)[number];
export const METRICS = METHODS.map((m) => ({
  id: m.id, name: m.name,
  v: { MAE: mae(TEST, m.fc), RMSE: rmse(TEST, m.fc), MAPE: mape(TEST, m.fc), sMAPE: smape(TEST, m.fc), MASE: mase(TEST, m.fc) } as Record<MetricKind, number>,
}));
export const MASE_SCALE_VALUE = MASE_SCALE;
export const BEST_BY = (k: MetricKind) => METRICS.reduce((a, b) => (b.v[k] < a.v[k] ? b : a)).name;
/** a worked example for one month so the formulas are not abstract */
export const EXAMPLE = (() => { const i = 0, a = TEST[i], f = HW.fc[i]; return { label: labelOf(NTRAIN + i), a, f, abs: Math.abs(a - f), pct: (100 * Math.abs(a - f)) / a, sym: (200 * Math.abs(a - f)) / (a + f) }; })();
