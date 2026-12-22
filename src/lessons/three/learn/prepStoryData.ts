/**
 * Data pre-processing story: ONE messy table of 30 flats (seeded, planted problems) and every number the lesson
 * shows, computed here: missing counts, imputation effects, duplicates, outliers, scaling, encoding, engineered
 * features, a train/test split with train-only fitting, feature-selection scores, correlation and VIF.
 * Browser-safe: pure TypeScript, no Node APIs.
 */
export type Flat = { id: number; size: number | null; beds: number; city: string | null; age: number | null; price: number };
type TrueFlat = { size: number; beds: number; city: string; age: number; price: number };

/* ---------- tiny maths kit ---------- */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
export const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
export const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
export const quantile = (a: number[], q: number) => {
  const s = [...a].sort((x, y) => x - y), p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p);
  return s[lo] + (s[hi] - s[lo]) * (p - lo);
};
export const median = (a: number[]) => quantile(a, 0.5);
export const skew = (a: number[]) => {
  const m = mean(a), n = a.length, m2 = a.reduce((s, v) => s + (v - m) ** 2, 0) / n, m3 = a.reduce((s, v) => s + (v - m) ** 3, 0) / n;
  return m3 / m2 ** 1.5;
};
export const corr = (a: number[], b: number[]) => {
  const ma = mean(a), mb = mean(b);
  let c = 0, va = 0, vb = 0;
  a.forEach((v, i) => { c += (v - ma) * (b[i] - mb); va += (v - ma) ** 2; vb += (b[i] - mb) ** 2; });
  return c / Math.sqrt(va * vb);
};
/** least squares with an intercept (tiny ridge on the weights for numerical safety); returns [intercept, ...weights] */
export function ols(X: number[][], y: number[], ridge = 1e-9): number[] {
  const m = X[0].length + 1, A = Array.from({ length: m }, () => new Array(m + 1).fill(0));
  X.forEach((row, k) => {
    const r = [1, ...row];
    for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) A[i][j] += r[i] * r[j]; A[i][m] += r[i] * y[k]; }
  });
  for (let i = 1; i < m; i++) A[i][i] += ridge * X.length;
  for (let c = 0; c < m; c++) {
    let p = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < m; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= m; k++) A[r][k] -= f * A[c][k]; }
  }
  return A.map((row, i) => row[m] / row[i]);
}
const olsPredict = (th: number[], row: number[]) => th[0] + row.reduce((s, v, i) => s + v * th[i + 1], 0);
const rmseOf = (th: number[], X: number[][], y: number[]) => Math.sqrt(mean(X.map((r, i) => (olsPredict(th, r) - y[i]) ** 2)));

/* ---------- the messy table ---------- */
export const CITIES = ['Mumbai', 'Delhi', 'Pune', 'Goa'];
const MULT: Record<string, number> = { Mumbai: 1.35, Delhi: 1.1, Pune: 0.9, Goa: 1.0 };
const r = rng(11);
const gauss = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const CITY_POOL = ['Mumbai', 'Delhi', 'Pune', 'Mumbai', 'Pune', 'Delhi', 'Mumbai', 'Pune', 'Delhi', 'Mumbai', 'Pune', 'Delhi', 'Mumbai', 'Pune', 'Delhi', 'Mumbai', 'Delhi', 'Pune', 'Mumbai', 'Delhi', 'Pune', 'Mumbai', 'Delhi', 'Pune', 'Mumbai', 'Goa', 'Goa'];

const BASE: TrueFlat[] = CITY_POOL.map((city, i) => {
  const size = i === 26 ? 215 : Math.round(40 + r() * 120);
  const beds = Math.max(1, Math.min(4, Math.round(size / 45 + (r() - 0.5))));
  const age = Math.round(r() * 28);
  const price = Math.round((0.55 * size + 7 * beds - 0.7 * age + 8) * MULT[city] * Math.exp(0.12 * gauss()));
  return { size, beds, city, age, price };
});
/** planted data-entry error: one price typed with an extra zero (x10) */
export const ERROR_BASE = 16;
BASE[ERROR_BASE] = { ...BASE[ERROR_BASE], price: BASE[ERROR_BASE].price * 10 };

/** build the 30-row table: 27 distinct flats + 2 exact copies + 1 near copy (size and price off by 1) */
const ORDER: { from: number; kind: 'orig' | 'exact' | 'near' }[] = [];
for (let i = 0; i < 27; i++) {
  ORDER.push({ from: i, kind: 'orig' });
  if (i === 4 || i === 10) ORDER.push({ from: i, kind: 'exact' });
  if (i === 8) ORDER.push({ from: i, kind: 'near' });
}
const TRUTH: TrueFlat[] = ORDER.map((o) => {
  const b = BASE[o.from];
  return o.kind === 'near' ? { ...b, size: b.size + 1, price: b.price + 1 } : { ...b };
});
const MISS_SIZE = [2, 11, 17, 22], MISS_AGE = [1, 7, 15, 21, 25], MISS_CITY = [8, 18];
export const RAW: Flat[] = TRUTH.map((t, i) => ({
  id: i + 1, beds: t.beds, price: t.price,
  size: MISS_SIZE.includes(i) ? null : t.size,
  age: MISS_AGE.includes(i) ? null : t.age,
  city: MISS_CITY.includes(i) ? null : t.city,
}));
export const N_RAW = RAW.length;
export const FIRST_ORIG_OF = (id: number) => { const o = ORDER[id - 1]; return ORDER.findIndex((x, k) => x.from === o.from && x.kind === 'orig' && k >= 0) + 1; };

export const MISSING = {
  size: RAW.filter((f) => f.size === null).length,
  age: RAW.filter((f) => f.age === null).length,
  city: RAW.filter((f) => f.city === null).length,
  beds: 0, price: 0,
  rowsWithAny: RAW.filter((f) => f.size === null || f.age === null || f.city === null).length,
  cells: MISS_SIZE.length + MISS_AGE.length + MISS_CITY.length,
};

/* ---------- duplicates ---------- */
const keyOf = (f: Flat) => `${f.size}|${f.beds}|${f.city}|${f.age}|${f.price}`;
export const EXACT_DUP_IDS = RAW.map((f, i) => ({ f, i })).filter(({ f, i }) => RAW.findIndex((g) => keyOf(g) === keyOf(f)) !== i).map(({ f }) => f.id);
export const EXACT_PAIRS = EXACT_DUP_IDS.map((id) => ({ dup: id, of: RAW.findIndex((g) => keyOf(g) === keyOf(RAW[id - 1])) + 1 }));
const SIZE_SD_TRUE = sd(TRUTH.map((t) => t.size)), PRICE_SD_TRUE = sd(TRUTH.map((t) => t.price)), AGE_SD_TRUE = sd(TRUTH.map((t) => t.age));
/** near-duplicates: distance in standardised (size, price, age, beds) space between every pair of distinct rows, using the true values the seller would see */
export const NEAR = (() => {
  const dist = (a: TrueFlat, b: TrueFlat) => Math.sqrt(((a.size - b.size) / SIZE_SD_TRUE) ** 2 + ((a.price - b.price) / PRICE_SD_TRUE) ** 2 + ((a.age - b.age) / AGE_SD_TRUE) ** 2 + (a.beds - b.beds) ** 2 * 0.5 + (a.city === b.city ? 0 : 1));
  const pairs: { a: number; b: number; d: number }[] = [];
  for (let i = 0; i < TRUTH.length; i++) for (let j = i + 1; j < TRUTH.length; j++) if (keyOf({ id: 0, ...TRUTH[i] } as unknown as Flat) !== keyOf({ id: 0, ...TRUTH[j] } as unknown as Flat)) pairs.push({ a: i + 1, b: j + 1, d: dist(TRUTH[i], TRUTH[j]) });
  pairs.sort((x, y) => x.d - y.d);
  return { closest: pairs[0], second: pairs[1], third: pairs[2], threshold: 0.1 };
})();
export const NEAR_ID = NEAR.closest.b;
const dropIds = new Set([...EXACT_DUP_IDS, NEAR_ID]);
export const N_DEDUP = N_RAW - dropIds.size;
export const DEDUP = RAW.filter((f) => !dropIds.has(f.id));

/* ---------- missing values ---------- */
export type MissMethod = 'drop' | 'mean' | 'median' | 'model' | 'flag';
const sizeObs = DEDUP.filter((f) => f.size !== null);
const sizeMissing = DEDUP.filter((f) => f.size === null);
const truthOf = (id: number) => TRUTH[id - 1];
const bedFit = ols(sizeObs.map((f) => [f.beds]), sizeObs.map((f) => f.size as number));
export const SIZE_MEAN_OBS = mean(sizeObs.map((f) => f.size as number)), SIZE_MED_OBS = median(sizeObs.map((f) => f.size as number));
export const SIZE_IMPUTED: Record<'mean' | 'median' | 'model', { id: number; value: number; truth: number }[]> = {
  mean: sizeMissing.map((f) => ({ id: f.id, value: SIZE_MEAN_OBS, truth: truthOf(f.id).size })),
  median: sizeMissing.map((f) => ({ id: f.id, value: SIZE_MED_OBS, truth: truthOf(f.id).size })),
  model: sizeMissing.map((f) => ({ id: f.id, value: olsPredict(bedFit, [f.beds]), truth: truthOf(f.id).size })),
};
const imputeRmse = (m: 'mean' | 'median' | 'model') => Math.sqrt(mean(SIZE_IMPUTED[m].map((x) => (x.value - x.truth) ** 2)));
const complete = DEDUP.filter((f) => f.size !== null && f.age !== null && f.city !== null);
const sizesWith = (m: 'mean' | 'median' | 'model') => DEDUP.map((f) => f.size ?? SIZE_IMPUTED[m].find((x) => x.id === f.id)!.value);
export const DEDUP_TRUE_SIZES = DEDUP.map((f) => truthOf(f.id).size);
export const MISS_EFFECT = {
  bedFit,
  trueMean: mean(DEDUP_TRUE_SIZES), trueSd: sd(DEDUP_TRUE_SIZES),
  drop: { rows: complete.length, lost: DEDUP.length - complete.length, mean: mean(complete.map((f) => f.size as number)), sd: sd(complete.map((f) => f.size as number)) },
  mean: { rows: DEDUP.length, mean: mean(sizesWith('mean')), sd: sd(sizesWith('mean')), rmse: imputeRmse('mean') },
  median: { rows: DEDUP.length, mean: mean(sizesWith('median')), sd: sd(sizesWith('median')), rmse: imputeRmse('median') },
  model: { rows: DEDUP.length, mean: mean(sizesWith('model')), sd: sd(sizesWith('model')), rmse: imputeRmse('model') },
  obsMean: SIZE_MEAN_OBS, obsSd: sd(sizeObs.map((f) => f.size as number)), obsMedian: SIZE_MED_OBS,
  modeCity: (() => { const c: Record<string, number> = {}; DEDUP.forEach((f) => { if (f.city) c[f.city] = (c[f.city] ?? 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; })(),
  medAge: median(DEDUP.filter((f) => f.age !== null).map((f) => f.age as number)),
  flag: (() => {
    const miss = DEDUP.filter((f) => f.age === null), have = DEDUP.filter((f) => f.age !== null);
    return { nMiss: miss.length, meanPriceMiss: mean(miss.map((f) => f.price)), meanPriceHave: mean(have.map((f) => f.price)) };
  })(),
};

/** the cleaned working table: duplicates removed, size by model, age by median, city by mode (every fill is also flagged) */
export type Clean = { id: number; size: number; beds: number; city: string; age: number; price: number; ageMissing: number; sizeMissing: number };
const CLEAN_ALL: Clean[] = DEDUP.map((f) => ({
  id: f.id, beds: f.beds, price: f.price,
  size: f.size ?? SIZE_IMPUTED.model.find((x) => x.id === f.id)!.value,
  age: f.age ?? MISS_EFFECT.medAge, city: f.city ?? MISS_EFFECT.modeCity,
  ageMissing: f.age === null ? 1 : 0, sizeMissing: f.size === null ? 1 : 0,
}));

/* ---------- outliers on price ---------- */
const PR = CLEAN_ALL.map((c) => c.price);
export const OUT = (() => {
  const q1 = quantile(PR, 0.25), q3 = quantile(PR, 0.75), iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr, m = mean(PR), s = sd(PR);
  const z = PR.map((p) => (p - m) / s);
  const errRow = CLEAN_ALL.find((c) => c.id === ORDER.findIndex((o, k) => o.from === ERROR_BASE && o.kind === 'orig' && k >= 0) + 1)!;
  const flaggedIqr = CLEAN_ALL.filter((c) => c.price > hi || c.price < lo).map((c) => c.id);
  const flaggedZ = CLEAN_ALL.filter((_, i) => Math.abs(z[i]) > 3).map((c) => c.id);
  const sorted = [...PR].sort((a, b) => a - b);
  return { q1, q3, iqr, lo, hi, m, s, z, min: sorted[0], max: sorted[sorted.length - 1], median: median(PR), flaggedIqr, flaggedZ, errId: errRow.id, errPrice: errRow.price, errZ: z[CLEAN_ALL.indexOf(errRow)] };
})();
export type OutMode = 'keep' | 'cap' | 'remove';
const lineFit = (rows: { size: number; price: number }[]) => {
  const th = ols(rows.map((x) => [x.size]), rows.map((x) => x.price));
  return { b: th[0], w: th[1], rmse: rmseOf(th, rows.map((x) => [x.size]), rows.map((x) => x.price)) };
};
const withCap = CLEAN_ALL.map((c) => ({ ...c, price: Math.min(c.price, OUT.hi) }));
export const OUT_FIX: Record<OutMode, { rows: { id: number; size: number; price: number }[]; fit: { b: number; w: number; rmse: number }; mean: number; sd: number }> = (() => {
  const keep = CLEAN_ALL.map((c) => ({ id: c.id, size: c.size, price: c.price }));
  const cap = withCap.map((c) => ({ id: c.id, size: c.size, price: c.price }));
  const remove = keep.filter((c) => c.id !== OUT.errId);
  const mk = (rows: typeof keep) => ({ rows, fit: lineFit(rows), mean: mean(rows.map((x) => x.price)), sd: sd(rows.map((x) => x.price)) });
  return { keep: mk(keep), cap: mk(cap), remove: mk(remove) };
})();
/** the table all later steps use: the planted error row removed, the genuine large flat kept */
export const CLEAN: Clean[] = CLEAN_ALL.filter((c) => c.id !== OUT.errId);
export const N_CLEAN = CLEAN.length;
export const BIG_FLAT = CLEAN.reduce((a, c) => (c.size > a.size ? c : a));

/* ---------- scaling ---------- */
const SZ = CLEAN.map((c) => c.size);
export const SCALE = (() => {
  const m = mean(SZ), s = sd(SZ), mn = Math.min(...SZ), mxv = Math.max(...SZ), med = median(SZ), q1 = quantile(SZ, 0.25), q3 = quantile(SZ, 0.75), iqr = q3 - q1;
  return {
    mean: m, sd: s, min: mn, max: mxv, median: med, q1, q3, iqr,
    raw: SZ, std: SZ.map((v) => (v - m) / s), minmax: SZ.map((v) => (v - mn) / (mxv - mn)), robust: SZ.map((v) => (v - med) / iqr),
    bigIdx: SZ.indexOf(BIG_FLAT.size),
  };
})();
/** why it matters: k-NN distance between two flats, and gradient descent with and without scaling */
export const WHY = (() => {
  const A = CLEAN[0], B = CLEAN.find((c) => c.beds !== A.beds && Math.abs(c.size - A.size) > 20) ?? CLEAN[1];
  const bs = sd(CLEAN.map((c) => c.beds));
  const dSize = A.size - B.size, dBeds = A.beds - B.beds;
  const rawSize = dSize ** 2 / (dSize ** 2 + dBeds ** 2);
  const zs = dSize / SCALE.sd, zb = dBeds / bs;
  const stdSize = zs ** 2 / (zs ** 2 + zb ** 2);
  // gradient descent on price = b + w1*size + w2*beds, MSE, raw vs standardised features
  const X = CLEAN.map((c) => [c.size, c.beds]), y = CLEAN.map((c) => c.price);
  const Z = CLEAN.map((c) => [(c.size - SCALE.mean) / SCALE.sd, (c.beds - mean(CLEAN.map((q) => q.beds))) / bs]);
  const best = ols(X, y), bestMse = mean(X.map((row, i) => (olsPredict(best, row) - y[i]) ** 2));
  const run = (F: number[][], lr: number, epochs: number) => {
    let th = [0, 0, 0]; const out: number[] = [];
    for (let e = 0; e <= epochs; e++) {
      out.push(mean(F.map((row, i) => (olsPredict(th, row) - y[i]) ** 2)));
      const g = [0, 0, 0];
      F.forEach((row, i) => { const err = olsPredict(th, row) - y[i]; g[0] += err; g[1] += err * row[0]; g[2] += err * row[1]; });
      th = th.map((v, k) => v - (lr * 2 * g[k]) / F.length);
    }
    return out;
  };
  // largest stable learning rate: 1 / largest eigenvalue of (2/n) F'F (power iteration)
  const lrMax = (F: number[][]) => {
    const rows = F.map((r2) => [1, ...r2]), n = rows.length;
    const H = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (2 / n) * rows.reduce((s, rw) => s + rw[i] * rw[j], 0)));
    let v = [1, 1, 1], lam = 1;
    for (let k = 0; k < 200; k++) { const w = H.map((row) => row.reduce((s, a, j) => s + a * v[j], 0)); lam = Math.sqrt(w.reduce((s, a) => s + a * a, 0)); v = w.map((a) => a / lam); }
    return 0.95 / lam;
  };
  const E = 60, lrRaw = lrMax(X), lrStd = lrMax(Z);
  const rawCurve = run(X, lrRaw, E), stdCurve = run(Z, lrStd, E);
  const firstWithin = (c: number[]) => { const i = c.findIndex((v) => v <= bestMse * 1.05); return i < 0 ? null : i; };
  return { A, B, dSize, dBeds, rawSize, stdSize, bestMse, E, lrRaw, lrStd, rawCurve, stdCurve, rawIters: firstWithin(rawCurve), stdIters: firstWithin(stdCurve) };
})();

/* ---------- encoding ---------- */
export const CITY_LIST = ['Delhi', 'Goa', 'Mumbai', 'Pune'];
export const ageBand = (a: number) => (a < 6 ? 'new' : a < 16 ? 'mid' : 'old');
export const BAND_CODE: Record<string, number> = { new: 0, mid: 1, old: 2 };
export const ENC = (() => {
  const byCity = CITY_LIST.map((c) => { const rows = CLEAN.filter((q) => q.city === c); return { city: c, n: rows.length, mean: rows.length ? mean(rows.map((q) => q.price)) : NaN }; });
  const naive = CLEAN.map((c) => byCity.find((b) => b.city === c.city)!.mean);
  const loo = CLEAN.map((c) => { const others = CLEAN.filter((q) => q.city === c.city && q.id !== c.id); return others.length ? mean(others.map((q) => q.price)) : mean(CLEAN.map((q) => q.price)); });
  const pr = CLEAN.map((c) => c.price);
  const goa = CLEAN.filter((c) => c.city === 'Goa').map((c) => ({ id: c.id, price: c.price, naive: naive[CLEAN.indexOf(c)], loo: loo[CLEAN.indexOf(c)] }));
  return { byCity, corrNaive: corr(naive, pr), corrLoo: corr(loo, pr), goa, sample: CLEAN.slice(0, 7) };
})();

/* ---------- feature engineering ---------- */
export const FE = (() => {
  const ratio = CLEAN.map((c) => c.size / c.beds), pr = CLEAN.map((c) => c.price), lg = pr.map((p) => Math.log(p));
  const hist = (a: number[], bins: number) => { const lo = Math.min(...a), hi = Math.max(...a), w = (hi - lo) / bins; const c = new Array(bins).fill(0); a.forEach((v) => { c[Math.min(bins - 1, Math.floor((v - lo) / w))]++; }); return { lo, hi, counts: c }; };
  return {
    ratio, corrSize: corr(CLEAN.map((c) => c.size), pr), corrBeds: corr(CLEAN.map((c) => c.beds), pr), corrRatio: corr(ratio, pr),
    skewPrice: skew(pr), skewLog: skew(lg), meanPrice: mean(pr), medianPrice: median(pr), histPrice: hist(pr, 8), histLog: hist(lg, 8),
  };
})();

/* ---------- split, and fitting on train only ---------- */
export const SPLIT = (() => {
  const g = rng(5), order = CLEAN.map((_, i) => ({ i, k: g() })).sort((a, b) => a.k - b.k).map((o) => o.i);
  const nTest = Math.round(N_CLEAN * 0.2), testIdx = new Set(order.slice(0, nTest));
  const train = CLEAN.filter((_, i) => !testIdx.has(i)), test = CLEAN.filter((_, i) => testIdx.has(i));
  const tz = (rows: Clean[]) => rows.map((c) => c.size);
  const mAll = mean(SZ), sAll = sd(SZ), mTr = mean(tz(train)), sTr = sd(tz(train));
  const diffs = test.map((c) => ({ id: c.id, size: c.size, zCorrect: (c.size - mTr) / sTr, zLeaky: (c.size - mAll) / sAll }));
  return { train, test, nTrain: train.length, nTest: test.length, mAll, sAll, mTr, sTr, diffs, maxShift: Math.max(...diffs.map((d) => Math.abs(d.zCorrect - d.zLeaky))), medAgeTrain: median(train.map((c) => c.age)), medAgeAll: median(CLEAN.map((c) => c.age)) };
})();

/* ---------- feature selection (train rows only) ---------- */
export const FEATS = ['size', 'size_sqft', 'beds', 'age', 'size_per_bed', 'city_Mumbai', 'city_Delhi', 'city_Pune'];
const featRow = (c: Clean) => [c.size, c.size * 10.764 + ((c.id * 7) % 5 - 2) * 0.8, c.beds, c.age, c.size / c.beds, c.city === 'Mumbai' ? 1 : 0, c.city === 'Delhi' ? 1 : 0, c.city === 'Pune' ? 1 : 0];
export const TRAIN_X = SPLIT.train.map(featRow), TRAIN_Y = SPLIT.train.map((c) => c.price);
const colOf = (X: number[][], j: number) => X.map((r2) => r2[j]);
/** mutual information (nats) between a feature binned into 3 equal-frequency groups and the price binned the same way */
const mutualInfo = (a: number[], b: number[]) => {
  const bin = (v: number[]) => { const q1 = quantile(v, 1 / 3), q2 = quantile(v, 2 / 3); return v.map((x) => (x <= q1 ? 0 : x <= q2 ? 1 : 2)); };
  const ba = new Set(a).size <= 2 ? a.map((x) => (x > 0 ? 1 : 0)) : bin(a), bb = bin(b), n = a.length;
  let mi = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const pij = ba.filter((x, k) => x === i && bb[k] === j).length / n, pi = ba.filter((x) => x === i).length / n, pj = bb.filter((x) => x === j).length / n;
    if (pij > 0) mi += pij * Math.log(pij / (pi * pj));
  }
  return mi;
};
export const FILTER = FEATS.map((f, j) => ({ f, corr: corr(colOf(TRAIN_X, j), TRAIN_Y), mi: mutualInfo(colOf(TRAIN_X, j), TRAIN_Y) }));
/** wrapper: forward selection, scored by leave-one-out RMSE */
const looRmse = (cols: number[]) => {
  const errs = TRAIN_X.map((_, i) => {
    const Xtr = TRAIN_X.filter((__, k) => k !== i).map((r2) => cols.map((c) => r2[c])), ytr = TRAIN_Y.filter((__, k) => k !== i);
    return (olsPredict(ols(Xtr, ytr, 1e-6), cols.map((c) => TRAIN_X[i][c])) - TRAIN_Y[i]) ** 2;
  });
  return Math.sqrt(mean(errs));
};
export const WRAPPER = (() => {
  const chosen: number[] = [], steps: { feature: string; cv: number }[] = [];
  let best = Infinity;
  for (let round = 0; round < FEATS.length; round++) {
    let bj = -1, bs = Infinity;
    for (let j = 0; j < FEATS.length; j++) if (!chosen.includes(j)) { const s = looRmse([...chosen, j]); if (s < bs) { bs = s; bj = j; } }
    if (bs >= best - 1e-9) break;
    chosen.push(bj); best = bs; steps.push({ feature: FEATS[bj], cv: bs });
  }
  return { steps, chosen: chosen.map((j) => FEATS[j]), allCv: looRmse(FEATS.map((_, j) => j)), baseline: Math.sqrt(mean(TRAIN_Y.map((y) => (y - mean(TRAIN_Y)) ** 2))) };
})();
/** embedded: lasso by coordinate descent on standardised features and target */
export const LASSO = (() => {
  const n = TRAIN_X.length, p = FEATS.length;
  const cols = FEATS.map((_, j) => colOf(TRAIN_X, j)), cm = cols.map(mean), cs = cols.map(sd);
  const Z = cols.map((c, j) => c.map((v) => (v - cm[j]) / cs[j])), ym = mean(TRAIN_Y), ys = sd(TRAIN_Y), yz = TRAIN_Y.map((v) => (v - ym) / ys);
  const soft = (a: number, l: number) => Math.sign(a) * Math.max(0, Math.abs(a) - l);
  const fit = (lambda: number) => {
    const w = new Array(p).fill(0);
    for (let it = 0; it < 3000; it++) for (let j = 0; j < p; j++) {
      let rho = 0; for (let i = 0; i < n; i++) { let pr = 0; for (let k = 0; k < p; k++) if (k !== j) pr += w[k] * Z[k][i]; rho += Z[j][i] * (yz[i] - pr); }
      w[j] = soft(rho / n, lambda) / (Z[j].reduce((s, v) => s + v * v, 0) / n);
    }
    return w;
  };
  const lambdas = [0.02, 0.1, 0.25, 0.5];
  return { lambdas, paths: lambdas.map((l) => ({ lambda: l, w: fit(l), nonzero: fit(l).filter((v) => Math.abs(v) > 1e-6).length })) };
})();
export const LASSO_PICK = 2;

/* ---------- multicollinearity ---------- */
export const NUMF = [0, 1, 2, 3, 4];
export const NUMF_NAMES = NUMF.map((j) => FEATS[j]);
export const CORRMAT = NUMF.map((a) => NUMF.map((b) => corr(colOf(TRAIN_X, a), colOf(TRAIN_X, b))));
const vif = (cols: number[]) => cols.map((j) => {
  const others = cols.filter((k) => k !== j), y = colOf(TRAIN_X, j), th = ols(TRAIN_X.map((r2) => others.map((k) => r2[k])), y, 1e-10);
  const pred = TRAIN_X.map((r2) => olsPredict(th, others.map((k) => r2[k]))), ym = mean(y);
  const r2 = 1 - y.reduce((s, v, i) => s + (v - pred[i]) ** 2, 0) / y.reduce((s, v) => s + (v - ym) ** 2, 0);
  return 1 / Math.max(1e-6, 1 - r2);
});
export const VIF = vif(NUMF);
export const VIF_AFTER = (() => { const keep = [0, 2, 3, 4]; return { names: keep.map((j) => FEATS[j]), vif: vif(keep) }; })();
export const VIF_AFTER2 = (() => { const keep = [0, 3, 4]; return { names: keep.map((j) => FEATS[j]), vif: vif(keep) }; })();
export const COLLIN_FIT = (() => {
  const all = ols(TRAIN_X.map((r2) => [r2[0], r2[1]]), TRAIN_Y, 1e-10), one = ols(TRAIN_X.map((r2) => [r2[0]]), TRAIN_Y, 1e-10);
  return { wSizeBoth: all[1], wSqftBoth: all[2], wSizeOnly: one[1] };
})();

/* ---------- pipeline counts ---------- */
export const PIPE = { raw: N_RAW, dedup: N_DEDUP, clean: N_CLEAN, train: SPLIT.nTrain, test: SPLIT.nTest, features: FEATS.length, kept: WRAPPER.chosen.length };
