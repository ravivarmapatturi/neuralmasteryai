/**
 * Data and exact computations for the model-evaluation-metrics story (lc-model-evaluation-metrics).
 * Running example: a model that predicts "will this flat sell within 30 days" for 60 held-out test listings, 20% of
 * which did. Every number the lesson shows (confusion cells, accuracy, precision, recall, F1, ROC/AUC, PR/AP,
 * calibration, Brier, log loss, multi-class averages, regression errors, cross-validation spread) is computed here.
 */
import { LERR, LFINAL, LHOUSES, LTEST, LVAL, lpoly, lpredict, type LHouse } from './linregData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
export const sig = (z: number) => 1 / (1 + Math.exp(-z));
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };

/* ---------- the 60 test examples: predicted probability p and the truth y ---------- */
export type Ex = { id: number; p: number; y: 0 | 1 };
export const N = 60, N_POS = 12, N_NEG = N - N_POS;
export const EXS: Ex[] = (() => {
  const r = rng(11), g = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const order = Array.from({ length: N }, (_, i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).map((o) => o.i);
  const pos = new Set(order.slice(0, N_POS));
  return Array.from({ length: N }, (_, i) => {
    const y = (pos.has(i) ? 1 : 0) as 0 | 1;
    const z = (y ? 0.9 : -2.0) + 1.3 * g();
    return { id: i, p: Math.round(sig(z) * 1000) / 1000, y };
  });
})();
/** ids from lowest score to highest; ties broken by id */
export const SORTED = [...EXS].sort((a, b) => a.p - b.p || a.id - b.id);
export const RANK = (() => { const m: Record<number, number> = {}; SORTED.forEach((e, k) => { m[e.id] = k; }); return m; })();
export const PREV = N_POS / N;

/** strip layout: x by score (0..1), stacked into levels so dots never overlap */
export const STRIP = (() => {
  const level: Record<number, number> = {}, placed: { x: number; l: number }[] = [];
  for (const e of SORTED) {
    let l = 0;
    while (placed.some((q) => q.l === l && Math.abs(q.x - e.p) < 0.026)) l++;
    placed.push({ x: e.p, l }); level[e.id] = l;
  }
  return { level, maxLevel: Math.max(...Object.values(level)) };
})();

/* ---------- confusion matrix at a threshold ---------- */
export type Cat = 'tp' | 'fn' | 'fp' | 'tn';
export const catOf = (e: Ex, t: number): Cat => (e.y ? (e.p >= t ? 'tp' : 'fn') : e.p >= t ? 'fp' : 'tn');
export function conf(t: number) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const e of EXS) { const c = catOf(e, t); if (c === 'tp') tp++; else if (c === 'fp') fp++; else if (c === 'fn') fn++; else tn++; }
  const precision = tp + fp ? tp / (tp + fp) : 1, recall = tp / (tp + fn), fpr = fp / (fp + tn);
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return { t, tp, fp, fn, tn, acc: (tp + tn) / N, precision, recall, fpr, f1, specificity: tn / (tn + fp) };
}
export const T0 = 0.5;
export const C0 = conf(T0);
export const THRESH = [0.2, 0.35, 0.5, 0.7] as const;
export const CONFS = THRESH.map(conf);
/** the lazy baseline that always says "will not sell" */
export const ALWAYS_NEG = { tp: 0, fp: 0, fn: N_POS, tn: N_NEG, acc: N_NEG / N, recall: 0 };
/** the threshold with the best F1 over the candidate thresholds (each distinct score) */
export const BEST_F1 = (() => {
  let best = conf(SORTED[0].p);
  for (const e of SORTED) { const c = conf(e.p); if (c.f1 > best.f1) best = c; }
  return best;
})();

/* ---------- ROC and AUC ---------- */
/** sweep the threshold from above the top score to the lowest: each step admits one more example */
export type RocPt = { k: number; t: number; tpr: number; fpr: number; precision: number; tp: number; fp: number };
export const SWEEP: RocPt[] = (() => {
  const desc = [...SORTED].reverse(), out: RocPt[] = [{ k: 0, t: 1.001, tpr: 0, fpr: 0, precision: 1, tp: 0, fp: 0 }];
  let tp = 0, fp = 0;
  desc.forEach((e, i) => {
    if (e.y) tp++; else fp++;
    out.push({ k: i + 1, t: e.p, tpr: tp / N_POS, fpr: fp / N_NEG, precision: tp / (tp + fp), tp, fp });
  });
  return out;
})();
/** trapezoid area under the ROC curve (one point per example: ties are negligible at 3 decimals, handled below) */
export const AUC = (() => { let a = 0; for (let i = 1; i < SWEEP.length; i++) a += ((SWEEP[i].fpr - SWEEP[i - 1].fpr) * (SWEEP[i].tpr + SWEEP[i - 1].tpr)) / 2; return a; })();
/** count pairs: a positive outranks a negative (ties count half) */
export const POSS = SORTED.filter((e) => e.y === 1), NEGS = SORTED.filter((e) => e.y === 0);
export const PAIRS = (() => {
  let wins = 0, ties = 0;
  const grid = POSS.map((a) => NEGS.map((b) => { if (a.p > b.p) { wins++; return 1; } if (a.p === b.p) { ties++; return 0.5; } return 0; }));
  const total = POSS.length * NEGS.length;
  return { grid, wins, ties, losses: total - wins - ties, total, frac: (wins + ties / 2) / total };
})();

/* ---------- precision-recall and average precision ---------- */
/** AP = sum over positives of (recall step) x (precision at that point) */
const apOf = (scale: number) => {
  let ap = 0, prev = 0;
  for (const s of SWEEP.slice(1)) { const rec = s.tp / N_POS, prec = s.tp / (s.tp + scale * s.fp); ap += (rec - prev) * prec; prev = rec; }
  return ap;
};
export const AP = apOf(1);
export const NEG_SCALE = 10;
/** the same scores with every negative repeated NEG_SCALE times (a 10x rarer positive class) */
export const PR_SCALED = SWEEP.map((s) => ({ recall: s.tp / N_POS, precision: s.tp + s.fp ? s.tp / (s.tp + NEG_SCALE * s.fp) : 1 }));
export const PR = SWEEP.map((s) => ({ recall: s.tp / N_POS, precision: s.precision }));
export const AP_SCALED = apOf(NEG_SCALE);
export const PREV_SCALED = N_POS / (N_POS + NEG_SCALE * N_NEG);
/** at recall of at least 75%: how precise are we, original vs scaled? and what the ROC curve says there */
export const AT_R = (() => {
  const i = SWEEP.findIndex((s) => s.tp / N_POS >= 0.75);
  const s = SWEEP[i];
  return { recall: s.tp / N_POS, fpr: s.fpr, prec: s.precision, precScaled: s.tp / (s.tp + NEG_SCALE * s.fp), tp: s.tp, fp: s.fp, t: s.t };
})();

/* ---------- calibration ---------- */
export const BIN_EDGES = [0, 0.2, 0.4, 0.6, 0.8, 1.0001];
export const BINS = BIN_EDGES.slice(0, -1).map((lo, b) => {
  const hi = BIN_EDGES[b + 1], xs = EXS.filter((e) => e.p >= lo && e.p < hi);
  return { b, lo, hi: Math.min(1, hi), n: xs.length, meanP: xs.length ? mean(xs.map((e) => e.p)) : (lo + hi) / 2, frac: xs.length ? xs.filter((e) => e.y).length / xs.length : 0, pos: xs.filter((e) => e.y).length };
});
export const BRIER = mean(EXS.map((e) => (e.p - e.y) ** 2));
const clampP = (p: number) => Math.min(1 - 1e-6, Math.max(1e-6, p));
export const LOGLOSS = mean(EXS.map((e) => -(e.y ? Math.log(clampP(e.p)) : Math.log(1 - clampP(e.p)))));
/** the no-skill forecast that always says "20%" */
export const BRIER_BASE = PREV * (1 - PREV);
export const LOGLOSS_BASE = -(PREV * Math.log(PREV) + (1 - PREV) * Math.log(1 - PREV));
/** expected calibration error: bin gap weighted by bin size */
export const ECE = BINS.reduce((s, b) => s + (b.n / N) * Math.abs(b.meanP - b.frac), 0);
/** the single worst log-loss example */
export const WORST_LL = EXS.map((e) => ({ id: e.id, p: e.p, y: e.y, ll: -(e.y ? Math.log(clampP(e.p)) : Math.log(1 - clampP(e.p))) })).reduce((a, b) => (b.ll > a.ll ? b : a));

/* ---------- three classes: support tickets (billing / bug / feature request) ---------- */
export const CLASSES = ['billing', 'bug', 'feature'] as const;
export const CM3 = (() => {
  const r = rng(5), truth = [30, 22, 8];
  const probs = [[0.8, 0.13, 0.07], [0.15, 0.75, 0.1], [0.2, 0.35, 0.45]];
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  truth.forEach((n, i) => { for (let k = 0; k < n; k++) { const u = r(); const j = u < probs[i][0] ? 0 : u < probs[i][0] + probs[i][1] ? 1 : 2; m[i][j]++; } });
  return m;
})();
export const M3 = (() => {
  const n = CM3.reduce((s, row) => s + row.reduce((a, b) => a + b, 0), 0);
  const per = CLASSES.map((name, c) => {
    const tp = CM3[c][c], rowSum = CM3[c].reduce((a, b) => a + b, 0), colSum = CM3.reduce((s, row) => s + row[c], 0);
    const precision = colSum ? tp / colSum : 0, recall = tp / rowSum, f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
    return { name, tp, support: rowSum, predicted: colSum, precision, recall, f1 };
  });
  const tpAll = per.reduce((s, c) => s + c.tp, 0);
  const macro = { precision: mean(per.map((c) => c.precision)), recall: mean(per.map((c) => c.recall)), f1: mean(per.map((c) => c.f1)) };
  const weighted = { precision: per.reduce((s, c) => s + c.precision * c.support, 0) / n, recall: per.reduce((s, c) => s + c.recall * c.support, 0) / n, f1: per.reduce((s, c) => s + c.f1 * c.support, 0) / n };
  /** micro: pool every TP/FP/FN first; for single-label multi-class, micro precision = micro recall = micro F1 = accuracy */
  const micro = { precision: tpAll / n, recall: tpAll / n, f1: tpAll / n };
  return { n, per, macro, weighted, micro, acc: tpAll / n };
})();

/* ---------- regression metrics on the house data (held-out houses, fitted line from the linear-regression lesson) ---------- */
export const HELD: LHouse[] = [...LVAL, ...LTEST];
export type RegMetrics = { mae: number; mse: number; rmse: number; r2: number; mape: number };
export function regMetrics(rows: { y: number; f: number }[]): RegMetrics {
  const ym = mean(rows.map((r) => r.y));
  const mae = mean(rows.map((r) => Math.abs(r.y - r.f))), mse = mean(rows.map((r) => (r.y - r.f) ** 2));
  const sst = rows.reduce((s, r) => s + (r.y - ym) ** 2, 0), sse = rows.reduce((s, r) => s + (r.y - r.f) ** 2, 0);
  return { mae, mse, rmse: Math.sqrt(mse), r2: 1 - sse / sst, mape: mean(rows.map((r) => Math.abs((r.y - r.f) / r.y))) };
}
export const REG_ROWS = HELD.map((h) => ({ id: h.id, size: h.size, y: h.price, f: lpredict(h.size, LFINAL.w, LFINAL.b) }));
/** one data-entry slip: the third held-out house's price recorded 45 lakh too high */
export const OUTLIER_IDX = 2, OUTLIER_SHIFT = 45;
export const REG_ROWS_OUT = REG_ROWS.map((r, i) => (i === OUTLIER_IDX ? { ...r, y: r.y + OUTLIER_SHIFT } : r));
export const REG_CLEAN = regMetrics(REG_ROWS), REG_OUT = regMetrics(REG_ROWS_OUT);
export const REG_RATIO = { mae: REG_OUT.mae / REG_CLEAN.mae, mse: REG_OUT.mse / REG_CLEAN.mse, rmse: REG_OUT.rmse / REG_CLEAN.rmse, mape: REG_OUT.mape / REG_CLEAN.mape };
/** the biggest single contribution to the squared error with the outlier, as a share of the total */
export const OUT_SHARE = (REG_ROWS_OUT[OUTLIER_IDX].y - REG_ROWS_OUT[OUTLIER_IDX].f) ** 2 / REG_ROWS_OUT.reduce((s, r) => s + (r.y - r.f) ** 2, 0);
export const REG_MEAN_BASE_R2 = 0; // predicting the mean gives R² = 0 by definition
export const LINREG_VAL_RMSE = LERR.valRmse, LINREG_TEST_RMSE = LERR.testRmse;

/* ---------- cross-validation: scores from k different splits, and their spread ---------- */
function kfoldHouse(k: number) {
  const scores = Array.from({ length: k }, (_, f) => {
    const val = LHOUSES.filter((_, i) => i % k === f), tr = LHOUSES.filter((_, i) => i % k !== f);
    return lpoly(1, 0, tr).rmse(val);
  });
  return { k, scores, mean: mean(scores), sd: sd(scores), min: Math.min(...scores), max: Math.max(...scores) };
}
export const CV_HOUSE = kfoldHouse(6);
export const CV_HOUSE_4 = kfoldHouse(4);
/** stratified 5-fold F1 of the classifier's scores at threshold 0.5: positives and negatives dealt out round-robin */
export const CV_F1 = (() => {
  const k = 5, pos = EXS.filter((e) => e.y === 1), neg = EXS.filter((e) => e.y === 0);
  const folds = Array.from({ length: k }, (_, f) => [...pos.filter((_, i) => i % k === f), ...neg.filter((_, i) => i % k === f)]);
  const scores = folds.map((fo) => {
    let tp = 0, fp = 0, fn = 0;
    for (const e of fo) { const c = catOf(e, T0); if (c === 'tp') tp++; else if (c === 'fp') fp++; else if (c === 'fn') fn++; }
    return tp ? (2 * tp) / (2 * tp + fp + fn) : 0;
  });
  const sizes = folds.map((fo) => ({ n: fo.length, pos: fo.filter((e) => e.y).length }));
  return { k, scores, sizes, mean: mean(scores), sd: sd(scores), min: Math.min(...scores), max: Math.max(...scores) };
})();

/* ---------- one-line example numbers for the scenarios table ---------- */
export const cost = (fpCost: number, fnCost: number, t: number) => { const c = conf(t); return c.fp * fpCost + c.fn * fnCost; };
/** threshold (over the candidate set) that minimises a total cost where a miss costs `ratio` times a false alarm */
export const bestThresholdFor = (ratio: number) => {
  let best = { t: 0.5, cost: Infinity };
  for (const e of SORTED) { const c = cost(1, ratio, e.p); if (c < best.cost) best = { t: e.p, cost: c }; }
  return { ...best, ...conf(best.t) };
};
export const MISS_COSTS = { cheapMiss: bestThresholdFor(1), dearMiss: bestThresholdFor(10) };

if (typeof process !== 'undefined' && process.argv[1]?.includes('metricsStoryData')) {
  const j = (x: unknown) => console.log(JSON.stringify(x, (_, v) => (typeof v === 'number' ? Math.round(v * 10000) / 10000 : v)));
  j({ pos: EXS.filter((e) => e.y).length, C0, ALWAYS_NEG, BEST_F1, CONFS: CONFS.map((c) => ({ t: c.t, tp: c.tp, fp: c.fp, fn: c.fn, tn: c.tn, p: c.precision, r: c.recall, f1: c.f1 })) });
  j({ AUC, PAIRS: { wins: PAIRS.wins, ties: PAIRS.ties, losses: PAIRS.losses, total: PAIRS.total, frac: PAIRS.frac }, maxLevel: STRIP.maxLevel });
  j({ AP, AP_SCALED, PREV, PREV_SCALED, AT_R });
  j({ BINS, BRIER, LOGLOSS, BRIER_BASE, LOGLOSS_BASE, ECE, WORST_LL });
  j({ CM3, per: M3.per, macro: M3.macro, micro: M3.micro, weighted: M3.weighted });
  j({ REG_CLEAN, REG_OUT, REG_RATIO, OUT_SHARE, held: REG_ROWS.map((r) => [r.size, r.y, r.f]) });
  j({ CV_HOUSE, CV_HOUSE_4, CV_F1, valRmse: LINREG_VAL_RMSE, testRmse: LINREG_TEST_RMSE });
  j({ MISS_COSTS });
}
