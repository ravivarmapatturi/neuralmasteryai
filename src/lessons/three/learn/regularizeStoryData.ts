/**
 * Ridge, lasso and elastic net on ONE running example (continues the linear-regression houses in linregData.ts).
 * The same 24 houses (16 train / 4 validation / 4 test) now carry six features, two of them awkward on purpose:
 *   size, bedrooms, bathrooms, age, street number (pure noise) and "size, second listing" (a near copy of size).
 * Everything the three lessons print (weights, errors, paths, coordinate-descent steps, CV curves, geometry)
 * is computed here from those houses. Features are standardised with training-set statistics only.
 *
 * Penalty conventions (kept identical in text and code):
 *   ridge        : Σ(y − ŷ)² + λ‖w‖²                       closed form (XᵀX + λI)⁻¹Xᵀy   (λ on the "sum" scale)
 *   lasso / enet : (1/2n)Σ(y − ŷ)² + λ(α‖w‖₁ + (1−α)/2‖w‖²)  coordinate descent            (λ on the "per-house" scale)
 * so ridge λ = n × (per-house λ with α = 0).
 */
import { LHOUSES } from './linregData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const mkGauss = (r: () => number) => () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

export const FEATS = ['size', 'bedrooms', 'bathrooms', 'age', 'street no.', 'size copy'];
export const FEAT_LONG = ['size (m²)', 'bedrooms', 'bathrooms', 'age (years)', 'street number', 'size (second listing)'];
export const P = FEATS.length;
export type Row = { id: number; x: number[]; y: number; part: 'train' | 'val' | 'test' };

const fr = rng(2024), fg = mkGauss(fr);
export const ROWS: Row[] = LHOUSES.map((h) => {
  const baths = Math.max(1, Math.min(4, Math.round(0.5 * h.beds + 0.6 + 0.5 * fg())));
  const age = Math.round(2 + fr() * 28);
  const street = Math.round(1 + fr() * 59);
  const copy = Math.round(h.size + 5 * fg());
  return { id: h.id, x: [h.size, h.beds, baths, age, street, copy], y: h.price, part: h.part };
});
export const TR = ROWS.filter((r) => r.part === 'train');
export const VA = ROWS.filter((r) => r.part === 'val');
export const TE = ROWS.filter((r) => r.part === 'test');
export const N = TR.length;

/* ---------- small linear algebra ---------- */
export function solve(A0: number[][], b0: number[]): number[] {
  const m = b0.length, M = A0.map((r, i) => [...r, b0[i]]);
  for (let c = 0; c < m; c++) {
    let p = c; for (let r = c + 1; r < m; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < m; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= m; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((row, i) => row[m] / row[i]);
}
/** eigenvalues + eigenvectors of a symmetric matrix (cyclic Jacobi) */
export function eigSym(A0: number[][]) {
  const m = A0.length, A = A0.map((r) => [...r]), V: number[][] = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) off += A[i][j] ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < m; p++) for (let q = p + 1; q < m; q++) {
      if (Math.abs(A[p][q]) < 1e-30) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < m; k++) { const kp = A[k][p], kq = A[k][q]; A[k][p] = c * kp - s * kq; A[k][q] = s * kp + c * kq; }
      for (let k = 0; k < m; k++) { const pk = A[p][k], qk = A[q][k]; A[p][k] = c * pk - s * qk; A[q][k] = s * pk + c * qk; }
      for (let k = 0; k < m; k++) { const kp = V[k][p], kq = V[k][q]; V[k][p] = c * kp - s * kq; V[k][q] = s * kp + c * kq; }
    }
  }
  const vals = A.map((r, i) => r[i]), order = vals.map((_, i) => i).sort((a, b) => vals[b] - vals[a]);
  return { values: order.map((i) => vals[i]), vectors: order.map((i) => V.map((r) => r[i])) };
}

/* ---------- the fitting machinery ---------- */
export type Method = 'ols' | 'ridge' | 'lasso' | 'enet';
export type Model = { w: number[]; b: number; cols: number[]; mu: number[]; sd: number[]; predict: (x: number[]) => number; rmse: (rows: Row[]) => number };
const softT = (z: number, g: number) => Math.sign(z) * Math.max(0, Math.abs(z) - g);
export const soft = softT;

type Prep = { Xs: number[][]; yc: number[]; ybar: number; mu: number[]; sd: number[] };
function prep(rows: Row[], cols: number[], scale = true): Prep {
  const n = rows.length, ybar = rows.reduce((s, r) => s + r.y, 0) / n;
  const mu = cols.map((c) => rows.reduce((s, r) => s + r.x[c], 0) / n);
  const sd = cols.map((c, k) => (scale ? Math.sqrt(rows.reduce((s, r) => s + (r.x[c] - mu[k]) ** 2, 0) / n) : 1));
  return { Xs: rows.map((r) => cols.map((c, k) => (r.x[c] - mu[k]) / sd[k])), yc: rows.map((r) => r.y - ybar), ybar, mu, sd };
}
function finish(pp: Prep, w: number[], cols: number[]): Model {
  const predict = (x: number[]) => pp.ybar + cols.reduce((s, c, k) => s + w[k] * (x[c] - pp.mu[k]) / pp.sd[k], 0);
  return { w, b: pp.ybar, cols, mu: pp.mu, sd: pp.sd, predict, rmse: (rows) => Math.sqrt(rows.reduce((s, r) => s + (predict(r.x) - r.y) ** 2, 0) / rows.length) };
}
export type CdStep = { sweep: number; j: number; rho: number; before: number; after: number; w: number[] };
/** coordinate descent for (1/2n)RSS + λ(α‖w‖₁ + (1−α)/2‖w‖²) on standardised columns; optionally records every single update */
export function cdSolve(Xs: number[][], yc: number[], lam: number, alpha: number, w0?: number[], rec?: CdStep[], maxSweeps = 20000) {
  const n = Xs.length, p = Xs[0].length, w = w0 ? [...w0] : new Array(p).fill(0);
  const r = yc.map((y, i) => y - Xs[i].reduce((s, v, j) => s + v * w[j], 0));
  let sweeps = 0;
  for (let sw = 1; sw <= maxSweeps; sw++) {
    let maxd = 0;
    for (let j = 0; j < p; j++) {
      let rho = 0; for (let i = 0; i < n; i++) rho += Xs[i][j] * (r[i] + Xs[i][j] * w[j]);
      rho /= n;
      const nw = softT(rho, lam * alpha) / (1 + lam * (1 - alpha)), d = nw - w[j];
      if (d !== 0) for (let i = 0; i < n; i++) r[i] -= Xs[i][j] * d;
      maxd = Math.max(maxd, Math.abs(d));
      if (rec) rec.push({ sweep: sw, j, rho, before: w[j], after: nw, w: w.map((v, k) => (k === j ? nw : v)) });
      w[j] = nw;
    }
    sweeps = sw;
    if (maxd < 1e-11) break;
  }
  return { w, sweeps };
}
export function fit(method: Method, lam: number, alpha = 1, rows: Row[] = TR, cols: number[] = FEATS.map((_, i) => i), scale = true): Model {
  const pp = prep(rows, cols, scale), n = rows.length, p = cols.length;
  if (method === 'ols' || method === 'ridge') {
    const l = method === 'ols' ? 0 : lam;
    const A = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => pp.Xs.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? l : 0)));
    const v = Array.from({ length: p }, (_, i) => pp.Xs.reduce((s, r, k) => s + r[i] * pp.yc[k], 0));
    return finish(pp, solve(A, v), cols);
  }
  void n;
  return finish(pp, cdSolve(pp.Xs, pp.yc, lam, method === 'lasso' ? 1 : alpha).w, cols);
}
const logGrid = (a: number, b: number, k: number) => Array.from({ length: k }, (_, i) => a * (b / a) ** (i / (k - 1)));
/** largest per-house λ for which every lasso weight is still 0 (for α-mix: divided by α) */
const PP = prep(TR, FEATS.map((_, i) => i));
export const LAM_MAX = Math.max(...FEATS.map((_, j) => Math.abs(PP.Xs.reduce((s, r, i) => s + r[j] * PP.yc[i], 0) / N)));
export const R_GRID = logGrid(0.01, 1000, 41);
export const L_GRID = logGrid(LAM_MAX * 1e-3, LAM_MAX * 1.05, 41);
export const enetGrid = (alpha: number) => logGrid((LAM_MAX / Math.max(alpha, 0.05)) * 1e-3, (LAM_MAX / Math.max(alpha, 0.05)) * 1.05, 41);

/* ---------- 1. plain least squares ---------- */
export const OLS = fit('ols', 0);
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const corr = (a: number[], b: number[]) => {
  const ma = mean(a), mb = mean(b); let c = 0, va = 0, vb = 0;
  a.forEach((v, i) => { c += (v - ma) * (b[i] - mb); va += (v - ma) ** 2; vb += (b[i] - mb) ** 2; });
  return c / Math.sqrt(va * vb);
};
export const CORR_PAIR = corr(TR.map((r) => r.x[0]), TR.map((r) => r.x[5]));
export const CORR_SIZE_BEDS = corr(TR.map((r) => r.x[0]), TR.map((r) => r.x[1]));
export const CORR_BEDS_BATHS = corr(TR.map((r) => r.x[1]), TR.map((r) => r.x[2]));
export const CORR_NOISE = corr(TR.map((r) => r.x[4]), TR.map((r) => r.y));
export const CORR_Y = FEATS.map((_, j) => corr(TR.map((r) => r.x[j]), TR.map((r) => r.y)));
export const SD_Y = Math.sqrt(mean(TR.map((r) => (r.y - PP.ybar) ** 2)));
export const YBAR = PP.ybar;
export const STAT = { mu: PP.mu, sd: PP.sd };
const modelStats = (m: Model) => ({ w: m.w, train: m.rmse(TR), val: m.rmse(VA), test: m.rmse(TE), nz: m.w.filter((v) => Math.abs(v) > 1e-9).length });
export const OLS_S = modelStats(OLS);
/** the pair of near-duplicate columns: size and size copy */
export const OLS_PAIR_GAP = { size: OLS.w[0], copy: OLS.w[5], sum: OLS.w[0] + OLS.w[5], maxAbs: Math.max(...OLS.w.map(Math.abs)) };
export const OLS_OPPOSITE = Math.sign(OLS.w[0]) !== Math.sign(OLS.w[5]);
/** the same weights for a baseline that predicts the training mean price */
export const BASE_VAL = Math.sqrt(mean(VA.map((r) => (r.y - YBAR) ** 2)));
export const BASE_TEST = Math.sqrt(mean(TE.map((r) => (r.y - YBAR) ** 2)));

/* ---------- 2. 1-D picture of a penalty (size alone) ---------- */
export const ONE_D = (() => {
  const x = PP.Xs.map((r) => r[0]), w1 = x.reduce((s, v, i) => s + v * PP.yc[i], 0) / N;
  return { w1, n: N };
})();

/* ---------- 3. eigenvalues of XᵀX ---------- */
export const XTX = Array.from({ length: P }, (_, i) => Array.from({ length: P }, (_, j) => PP.Xs.reduce((s, r) => s + r[i] * r[j], 0)));
export const EIG = eigSym(XTX);
export const COND = EIG.values[0] / EIG.values[P - 1];
export const MIN_EIG = EIG.values[P - 1];
export const DET = EIG.values.reduce((a, b) => a * b, 1);

/* ---------- 4. 2-D geometry on the correlated pair (size, size copy) ---------- */
export const PAIR_COLS = [0, 5];
const PPP = prep(TR, PAIR_COLS);
const H = [[1, 0], [0, 1]].map((r, i) => r.map((_, j) => PPP.Xs.reduce((s, x) => s + x[i] * x[j], 0) / N));
const G = [0, 1].map((i) => PPP.Xs.reduce((s, x, k) => s + x[i] * PPP.yc[k], 0) / N);
export const PAIR_H = H;
const detH = H[0][0] * H[1][1] - H[0][1] * H[1][0];
export const PAIR_OLS: [number, number] = [(H[1][1] * G[0] - H[0][1] * G[1]) / detH, (-H[1][0] * G[0] + H[0][0] * G[1]) / detH];
const pairLoss = (w: number[]) => { const d = [w[0] - PAIR_OLS[0], w[1] - PAIR_OLS[1]]; return 0.5 * (d[0] * (H[0][0] * d[0] + H[0][1] * d[1]) + d[1] * (H[1][0] * d[0] + H[1][1] * d[1])); };
export const pairExcess = pairLoss;
const pairEig = eigSym(H);
/** points of the contour (w − w*)ᵀH(w − w*)/2 = c, as an ellipse around the least-squares point */
export function contour(c: number, k = 120): [number, number][] {
  const [e1, e2] = pairEig.vectors, [l1, l2] = pairEig.values, a = Math.sqrt((2 * c) / l1), b = Math.sqrt((2 * c) / l2);
  return Array.from({ length: k + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / k, u = a * Math.cos(t), v = b * Math.sin(t);
    return [PAIR_OLS[0] + u * e1[0] + v * e2[0], PAIR_OLS[1] + u * e1[1] + v * e2[1]] as [number, number];
  });
}
/** pair solution for any method at per-house λ (ridge: α = 0) */
export function pairSolve(lam: number, alpha: number, w0?: number[]) { return cdSolve(PPP.Xs, PPP.yc, lam, alpha, w0).w as [number, number]; }
export const PAIR_LMAX = Math.max(Math.abs(G[0]), Math.abs(G[1]));
/** dense paths on the pair, from large λ to small λ, for the animations */
export function pairPath(alpha: number, k = 48) {
  const top = (PAIR_LMAX / Math.max(alpha, 0.05)) * 1.05, grid = logGrid(top * 1e-3, top, k).reverse();
  let w: number[] | undefined;
  return grid.map((lam) => { w = pairSolve(lam, alpha, w); return { lam, w: [w[0], w[1]] as [number, number] }; });
}
export const PAIR_PATH = { ridge: pairPath(0), lasso: pairPath(1), mix: (a: number) => pairPath(a) };
export const pairNorm1 = (w: number[]) => Math.abs(w[0]) + Math.abs(w[1]);
export const pairNorm2 = (w: number[]) => w[0] ** 2 + w[1] ** 2;
export const PAIR_R = Math.max(Math.abs(PAIR_OLS[0]), Math.abs(PAIR_OLS[1])) * 1.25;
/** fixed λ for the 2-D lasso picture: the corner solution and a few facts about it */
export const PAIR_LASSO_LAM = PAIR_LMAX * 0.3;
export const PAIR_FITS = {
  ols: PAIR_OLS,
  ridge: pairSolve(PAIR_LASSO_LAM * 0.05, 0),
  lasso: pairSolve(PAIR_LASSO_LAM, 1),
  enet: pairSolve(PAIR_LASSO_LAM, 0.5),
};
export const PAIR_H_CORR = H[0][1];

/* ---------- 5. ridge: coefficient path, λ knob ---------- */
export const RIDGE_PATH = R_GRID.map((lam) => { const m = fit('ridge', lam); return { lam, w: m.w, val: m.rmse(VA), train: m.rmse(TR) }; });
export const R_KNOB = [0, 0.3, 3, 30, 300].map((lam) => ({ lam, ...modelStats(lam === 0 ? OLS : fit('ridge', lam)) }));

/* ---------- 6. cross-validation ---------- */
const FOLDS = 4;
export const FOLD_IDS = Array.from({ length: FOLDS }, (_, f) => TR.filter((_, i) => i % FOLDS === f).map((r) => r.id));
function cv(method: Method, lam: number, alpha = 1) {
  const sc = Array.from({ length: FOLDS }, (_, f) => {
    const tr = TR.filter((_, i) => i % FOLDS !== f), ho = TR.filter((_, i) => i % FOLDS === f);
    return fit(method, lam, alpha, tr).rmse(ho);
  });
  const m = mean(sc), se = Math.sqrt(sc.reduce((s, v) => s + (v - m) ** 2, 0) / (FOLDS - 1)) / Math.sqrt(FOLDS);
  return { lam, mean: m, se, folds: sc };
}
const best = <T extends { mean: number }>(c: T[]) => c.reduce((a, b) => (b.mean < a.mean ? b : a));
export const CV_RIDGE = R_GRID.map((l) => cv('ridge', l));
export const BEST_RIDGE = best(CV_RIDGE);
export const CV_LASSO = L_GRID.map((l) => cv('lasso', l));
export const BEST_LASSO = best(CV_LASSO);
export const ALPHAS = [0.1, 0.5, 0.9];
export const CV_ENET = ALPHAS.map((a) => ({ alpha: a, curve: enetGrid(a).map((l) => cv('enet', l, a)) }));
export const BEST_ENET = (() => {
  let bestA = ALPHAS[0], bc = CV_ENET[0].curve[0];
  for (const e of CV_ENET) for (const c of e.curve) if (c.mean < bc.mean) { bc = c; bestA = e.alpha; }
  return { alpha: bestA, ...bc };
})();
/** one-standard-error rule: the largest λ whose CV error is within one SE of the best */
export const oneSe = (curve: { lam: number; mean: number; se: number }[]) => {
  const b = best(curve); return [...curve].reverse().find((c) => c.mean <= b.mean + b.se) ?? b;
};
export const SE1_RIDGE = oneSe(CV_RIDGE), SE1_LASSO = oneSe(CV_LASSO);

export const M_RIDGE = fit('ridge', BEST_RIDGE.lam);
export const M_LASSO = fit('lasso', BEST_LASSO.lam);
export const M_ENET = fit('enet', BEST_ENET.lam, BEST_ENET.alpha);
export const S_RIDGE = modelStats(M_RIDGE), S_LASSO = modelStats(M_LASSO), S_ENET = modelStats(M_ENET);

/* ---------- 7. lasso path, drop order ---------- */
export const LASSO_PATH = (() => {
  const grid = [...logGrid(LAM_MAX * 1e-3, LAM_MAX * 1.05, 80)].reverse();
  let w: number[] | undefined;
  const rows = grid.map((lam) => {
    w = cdSolve(PP.Xs, PP.yc, lam, 1, w).w;
    return { lam, w: [...w] };
  });
  return rows.reverse(); // ascending λ
})();
/** per feature: the smallest λ on the grid from which its weight stays exactly 0 (its "exit" λ) */
export const EXIT = FEATS.map((_, j) => {
  let k = LASSO_PATH.length - 1;
  while (k >= 0 && Math.abs(LASSO_PATH[k].w[j]) <= 1e-9) k--;
  return k + 1 < LASSO_PATH.length ? LASSO_PATH[k + 1].lam : Infinity;
});
/** feature indices from first-to-leave to last-to-leave as λ grows */
export const DROP_ORDER = FEATS.map((_, j) => j).sort((a, b) => EXIT[a] - EXIT[b]);
export const ENTRY_LAM = EXIT;

/* ---------- 8. coordinate descent trace (real iterations, from all-zero) ---------- */
export const CD_LAM = BEST_LASSO.lam;
export const CD = (() => {
  const steps: CdStep[] = [];
  const res = cdSolve(PP.Xs, PP.yc, CD_LAM, 1, undefined, steps);
  const first = steps.filter((s) => s.sweep <= 3);
  return { steps: first, all: steps.length, sweeps: res.sweeps, final: res.w, rhos0: first.slice(0, P).map((s) => s.rho) };
})();

/* ---------- 9. scaling ---------- */
export const SCALE_LAM = 30;
export const SCALE = (() => {
  const sd = fit('ridge', SCALE_LAM), raw = fit('ridge', SCALE_LAM, 1, TR, FEATS.map((_, i) => i), false);
  return {
    lam: SCALE_LAM,
    ols: OLS.w, // per-sd weights
    std: sd.w,
    raw: raw.w.map((v, j) => v * STAT.sd[j]), // raw-unit weights converted to per-sd so they can be compared
    valStd: sd.rmse(VA), valRaw: raw.rmse(VA), testStd: sd.rmse(TE), testRaw: raw.rmse(TE),
    sdFeat: STAT.sd,
  };
})();

/* ---------- 10. bias and variance of ridge (60 bootstrap refits, scored on the 8 held-out houses) ---------- */
export const BV = (() => {
  const r = rng(99), B = 60, held = [...VA, ...TE];
  const boots = Array.from({ length: B }, () => Array.from({ length: N }, () => TR[Math.floor(r() * N)]));
  const lams = [0, 0.1, 0.3, 1, 3, 10, 30, 100, 300];
  return lams.map((lam) => {
    const preds = boots.map((bs) => { const m = lam === 0 ? fit('ols', 0, 1, bs) : fit('ridge', lam, 1, bs); return held.map((h) => m.predict(h.x)); });
    const meanP = held.map((_, i) => mean(preds.map((p) => p[i])));
    const variance = mean(held.map((_, i) => mean(preds.map((p) => (p[i] - meanP[i]) ** 2))));
    const bias2 = mean(held.map((h, i) => (meanP[i] - h.y) ** 2));
    return { lam, variance, bias2, total: variance + bias2 };
  });
})();

/* ---------- 11. limits of lasso ---------- */
export const PAIR_BOOT = (() => {
  const r = rng(321), B = 200, lam = PAIR_LASSO_LAM;
  const cnt = { lasso: { size: 0, copy: 0, both: 0 }, enet: { size: 0, copy: 0, both: 0 } };
  const avg = { lasso: [0, 0], enet: [0, 0], ridge: [0, 0] };
  const pts: Record<'lasso' | 'enet', [number, number][]> = { lasso: [], enet: [] };
  for (let b = 0; b < B; b++) {
    const rows = Array.from({ length: N }, () => TR[Math.floor(r() * N)]), pp = prep(rows, PAIR_COLS);
    for (const [name, a] of [['lasso', 1], ['enet', 0.5]] as const) {
      const w = cdSolve(pp.Xs, pp.yc, lam, a).w, s = Math.abs(w[0]) > 1e-9, c = Math.abs(w[1]) > 1e-9;
      pts[name].push([w[0], w[1]]);
      if (s && c) cnt[name].both++; else if (s) cnt[name].size++; else if (c) cnt[name].copy++;
      avg[name][0] += Math.abs(w[0]) / B; avg[name][1] += Math.abs(w[1]) / B;
    }
    const wr = cdSolve(pp.Xs, pp.yc, lam * 0.05, 0).w; avg.ridge[0] += Math.abs(wr[0]) / B; avg.ridge[1] += Math.abs(wr[1]) / B;
  }
  return { B, cnt, avg, lam, pts };
})();
/** n < p: the same six features but only 4 training houses */
export const NLP = (() => {
  const rows = TR.slice(0, 4), pp = prep(rows, FEATS.map((_, i) => i));
  const lam = 0.02, m = finish(pp, cdSolve(pp.Xs, pp.yc, lam, 1).w, FEATS.map((_, i) => i));
  const mE = finish(pp, cdSolve(pp.Xs, pp.yc, lam, 0.5).w, FEATS.map((_, i) => i));
  return { n: rows.length, w: m.w, nz: m.w.filter((v) => Math.abs(v) > 1e-6).length, wE: mE.w, nzE: mE.w.filter((v) => Math.abs(v) > 1e-6).length, lam };
})();

/* ---------- 12. helpers used by the scenes ---------- */
export const valOf = (w: number[], rows: Row[] = VA) => Math.sqrt(mean(rows.map((r) => (YBAR + w.reduce((s, v, j) => s + (v * (r.x[j] - PP.mu[j])) / PP.sd[j], 0) - r.y) ** 2)));
/** elastic-net path on all six features, ascending λ (warm-started from the strongest penalty); α = 1 is the lasso */
export function enetPath(alpha: number, k = 60) {
  const top = (LAM_MAX / Math.max(alpha, 0.05)) * 1.05, grid = logGrid(top * 1e-3, top, k).reverse();
  let w: number[] | undefined;
  const rows = grid.map((lam) => { w = cdSolve(PP.Xs, PP.yc, lam, alpha, w).w; return { lam, w: [...w], val: valOf(w), nz: w.filter((v) => Math.abs(v) > 1e-9).length }; });
  return rows.reverse();
}
export const LASSO_KNOB = [0.05, 0.3, BEST_LASSO.lam, 3].map((lam) => ({ lam, ...modelStats(fit('lasso', lam)) }));
export const RIDGE_PATH_MAX = Math.max(...RIDGE_PATH.flatMap((r) => r.w.map(Math.abs)));
/** smallest |weight| on the ridge path at the strongest penalty tried: still not zero */
export const RIDGE_MIN_AT_END = Math.min(...RIDGE_PATH[RIDGE_PATH.length - 1].w.map(Math.abs));
export const RIDGE_NZ_ALL = RIDGE_PATH.every((r) => r.w.every((v) => Math.abs(v) > 1e-9));

/** the 2-D picture's medium settings (what the geometry movies land on by default) */
export const PAIR_MED = { ridge: pairSolve(PAIR_LMAX * 0.15, 0), lasso: pairSolve(PAIR_LMAX * 0.15, 1), lasso0: pairSolve(PAIR_LMAX * 0.03, 1), lassoStrong: pairSolve(PAIR_LMAX * 0.5, 1), lam: PAIR_LMAX * 0.15 };

/* ---------- 13. extras for the deepened lasso and elastic-net stories (all seeded, exact) ---------- */
/** Euclidean projection of c onto the L1 ball of radius t (what a diamond does to a round loss centre) */
function projL1(c: [number, number], t: number): [number, number] {
  const a = [Math.abs(c[0]), Math.abs(c[1])];
  if (a[0] + a[1] <= t) return c;
  const u = [...a].sort((x, y) => y - x);
  let th = (u[0] - t) / 1;
  if (u[1] > th) th = (u[0] + u[1] - t) / 2;
  return [Math.sign(c[0]) * Math.max(0, a[0] - th), Math.sign(c[1]) * Math.max(0, a[1] - th)];
}
const projL2 = (c: [number, number], t: number): [number, number] => { const n = Math.hypot(c[0], c[1]); return n <= t ? c : [(c[0] * t) / n, (c[1] * t) / n]; };
/** 400 random loss centres outside the unit budget; where does the penalty region catch them? (round loss contours) */
export const CORNER = (() => {
  const r = rng(77), pts: { c: [number, number]; l1: [number, number]; l2: [number, number] }[] = [];
  while (pts.length < 400) {
    const c: [number, number] = [(r() - 0.5) * 4, (r() - 0.5) * 4];
    if (Math.abs(c[0]) + Math.abs(c[1]) <= 1.05) continue;
    pts.push({ c, l1: projL1(c, 1), l2: projL2(c, 1) });
  }
  const sparse = (k: 'l1' | 'l2') => pts.filter((p) => Math.abs(p[k][0]) < 1e-9 || Math.abs(p[k][1]) < 1e-9).length;
  return { pts, n: pts.length, sparseL1: sparse('l1'), sparseL2: sparse('l2') };
})();

/** the pull ρ_j of each feature (with the other weights held at their current lasso values) along the lasso path, ascending λ.
 *  KKT: a weight is exactly 0 precisely when its pull is inside the dead zone |ρ| ≤ λ. */
export const SIEVE = (() => {
  const Xs = PP.Xs, yc = PP.yc, n = N;
  return LASSO_PATH.map((row) => {
    const res = yc.map((y, i) => y - Xs[i].reduce((s, v, j) => s + v * row.w[j], 0));
    const rho = FEATS.map((_, j) => { let a = 0; for (let i = 0; i < n; i++) a += Xs[i][j] * (res[i] + Xs[i][j] * row.w[j]); return a / n; });
    return { lam: row.lam, w: row.w, rho };
  });
})();

/** the lasso path on the CV grid with the cross-validation error, number of weights kept and the validation error */
export const PATH_CV = (() => {
  let w: number[] | undefined;
  const rows = [...L_GRID].reverse().map((lam) => {
    w = cdSolve(PP.Xs, PP.yc, lam, 1, w).w;
    return { lam, w: [...w], nz: w.filter((v) => Math.abs(v) > 1e-9).length, val: valOf(w) };
  }).reverse();
  return rows.map((r, i) => ({ ...r, cv: CV_LASSO[i].mean, se: CV_LASSO[i].se }));
})();

/** why standardising matters for the L1 penalty: initial pulls and the order features leave, standardised vs raw units */
export const SCALE_L1 = (() => {
  const ppR = prep(TR, FEATS.map((_, i) => i), false);
  const pull = (pp: Prep) => FEATS.map((_, j) => Math.abs(pp.Xs.reduce((s, r, i) => s + r[j] * pp.yc[i], 0) / N));
  const lmaxR = Math.max(...pull(ppR));
  const grid = logGrid(lmaxR * 1e-3, lmaxR * 1.05, 80).reverse();
  /* lasso on raw columns: each update divides by the column's own mean square, because the columns are no longer unit-variance */
  const vr = FEATS.map((_, j) => ppR.Xs.reduce((s, r) => s + r[j] ** 2, 0) / N);
  const rawSolve = (lam: number, w0: number[]) => {
    const w = [...w0], r = ppR.yc.map((y, i) => y - ppR.Xs[i].reduce((s, v, j) => s + v * w[j], 0));
    for (let sw = 0; sw < 20000; sw++) {
      let md = 0;
      for (let j = 0; j < P; j++) {
        let rho = 0; for (let i = 0; i < N; i++) rho += ppR.Xs[i][j] * (r[i] + ppR.Xs[i][j] * w[j]);
        rho /= N;
        const nw = softT(rho, lam) / vr[j], d = nw - w[j];
        if (d !== 0) for (let i = 0; i < N; i++) r[i] -= ppR.Xs[i][j] * d;
        md = Math.max(md, Math.abs(d)); w[j] = nw;
      }
      if (md < 1e-11) break;
    }
    return w;
  };
  let w: number[] = new Array(P).fill(0);
  const rows = grid.map((lam) => { w = rawSolve(lam, w); return { lam, w: [...w] }; }).reverse();
  const exit = FEATS.map((_, j) => { let k = rows.length - 1; while (k >= 0 && Math.abs(rows[k].w[j]) <= 1e-9) k--; return k + 1 < rows.length ? rows[k + 1].lam : Infinity; });
  const order = FEATS.map((_, j) => j).sort((a, b) => exit[a] - exit[b]);
  const pStd = pull(PP), pRaw = pull(ppR);
  const rank = (v: number[]) => FEATS.map((_, j) => j).sort((a, b) => v[b] - v[a]);
  return { pStd, pRaw, rankStd: rank(pStd), rankRaw: rank(pRaw), dropStd: DROP_ORDER, dropRaw: order, sd: PP.sd };
})();

/** selection stability: 200 resamples of the 16 training houses, which features survive? lasso at its CV λ, elastic net at its CV (λ, α) */
export const STAB = (() => {
  const r = rng(555), B = 200, cols = FEATS.map((_, i) => i);
  const cnt = { lasso: new Array(P).fill(0), enet: new Array(P).fill(0), ridge: new Array(P).fill(0) };
  const sizes = { lasso: new Array(P + 1).fill(0), enet: new Array(P + 1).fill(0) };
  for (let b = 0; b < B; b++) {
    const rows = Array.from({ length: N }, () => TR[Math.floor(r() * N)]), pp = prep(rows, cols);
    for (const [name, lam, a] of [['lasso', BEST_LASSO.lam, 1], ['enet', BEST_ENET.lam, BEST_ENET.alpha]] as const) {
      const w = cdSolve(pp.Xs, pp.yc, lam, a).w; let k = 0;
      w.forEach((v, j) => { if (Math.abs(v) > 1e-9) { cnt[name][j]++; k++; } });
      sizes[name][k]++;
    }
    cnt.ridge.forEach((_, j) => cnt.ridge[j]++);
  }
  return { B, cnt, sizes };
})();

/** 2-D grid: cross-validation error for every (λ, l1_ratio) cell, plus the number of weights kept on the full fit */
export const GRID_RATIOS = [0.1, 0.25, 0.5, 0.75, 0.9, 1];
export const GRID_LAMS = logGrid(LAM_MAX * 1e-3, LAM_MAX * 1.2, 28);
export const GRID = (() => {
  const cells = GRID_RATIOS.map((a) => GRID_LAMS.map((lam) => {
    const c = cv('enet', lam, a), m = fit('enet', lam, a);
    return { lam, alpha: a, cv: c.mean, se: c.se, nz: m.w.filter((v) => Math.abs(v) > 1e-9).length };
  }));
  let bi = 0, bj = 0;
  cells.forEach((row, i) => row.forEach((c, j) => { if (c.cv < cells[bi][bj].cv) { bi = i; bj = j; } }));
  const all = cells.flat(), cvMin = cells[bi][bj].cv, cvMax = Math.max(...all.map((c) => c.cv));
  return { cells, bi, bj, best: cells[bi][bj], cvMin, cvMax, cvTop: Math.min(cvMax, cvMin * 2.2) };
})();

/** the mixed constraint family: every shape passes through the same four axis points (±R0, 0), (0, ±R0). */
export const MORPH_R0 = 3;
export const morphPen = (alpha: number, w: number[]) => alpha * (Math.abs(w[0]) + Math.abs(w[1])) + ((1 - alpha) / 2) * (w[0] ** 2 + w[1] ** 2);
export function morphShape(alpha: number, k = 240): [number, number][] {
  const R = MORPH_R0, tt = alpha * R + ((1 - alpha) / 2) * R * R;
  return Array.from({ length: k + 1 }, (_, i) => {
    const th = (2 * Math.PI * i) / k, c = Math.abs(Math.cos(th)) + Math.abs(Math.sin(th));
    const rr = alpha >= 0.999 ? tt / c : (-alpha * c + Math.sqrt(alpha * alpha * c * c + 2 * (1 - alpha) * tt)) / (1 - alpha);
    return [rr * Math.cos(th), rr * Math.sin(th)] as [number, number];
  });
}
/** share of 600 random round-loss centres (outside the shape) whose nearest allowed point is an exact corner on an axis */
export const MORPH = (() => {
  const r = rng(4242), cs: [number, number][] = [];
  while (cs.length < 600) { const c: [number, number] = [(r() - 0.5) * 4 * MORPH_R0, (r() - 0.5) * 4 * MORPH_R0]; if (Math.abs(c[0]) + Math.abs(c[1]) > 1.1 * MORPH_R0 + 1) cs.push(c); }
  return Array.from({ length: 21 }, (_, i) => {
    const a = i / 20, sh = morphShape(a, 1440);
    let hit = 0;
    for (const c of cs) {
      let bd = Infinity, bk = 0;
      for (let k = 0; k < 1440; k++) { const d = (sh[k][0] - c[0]) ** 2 + (sh[k][1] - c[1]) ** 2; if (d < bd) { bd = d; bk = k; } }
      if (a > 0 && bk % 360 === 0) hit++;
    }
    return { alpha: a, sparse: hit / cs.length };
  });
})();
