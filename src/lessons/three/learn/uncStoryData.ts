/**
 * Data and exact computations for the uncertainty / conformal-prediction story (lc-uncertainty-estimation-and-conformal-prediction).
 * Running example: house price (₹ lakh) against size (m²). The noise grows with size, and there are no houses at all
 * between 120 and 160 m². 60 training houses are shown; a further 99 calibration houses and 3000 fresh test houses
 * come from the same seeded process. Every number the lesson shows (coverage by region, quantile lines, ensemble
 * spread, conformal q̂, CQR widths, classification sets, coverage under shift) is computed here.
 */

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gaussFrom = (r: () => number) => () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const r1 = (v: number) => Math.round(v * 10) / 10;

/* ---------- the world: true mean price and noise level ---------- */
export const trueMean = (s: number) => 40 + 0.55 * s + 8 * Math.sin(s / 38);
export const noiseSd = (s: number) => 2 + 0.06 * (s - 30);
export const GAP: [number, number] = [120, 160];
export type House = { id: number; size: number; price: number };
function draw(n: number, seed: number): House[] {
  const r = rng(seed), g = gaussFrom(r);
  return Array.from({ length: n }, (_, id) => {
    const low = r() < 0.5;
    const size = low ? 30 + Math.floor(r() * 91) : 160 + Math.floor(r() * 91);
    return { id, size, price: r1(trueMean(size) + noiseSd(size) * g()) };
  });
}
export const TRAIN = draw(60, 7);
export const CAL = draw(99, 21);
export const TEST = draw(3000, 33);
export const SHOW_TEST = TEST.slice(0, 160);
export const N_TRAIN = TRAIN.length, N_CAL = CAL.length, N_TEST = TEST.length;

/** three regions of the size axis, used to check coverage region by region */
export const REG_EDGES = [90, 190] as const;
export const REG_NAMES = ['small (< 90 m²)', 'middle (90 to 190 m²)', 'large (190 m² and up)'] as const;
export const REG_SHORT = ['small', 'middle', 'large'] as const;
export const regOf = (s: number) => (s < REG_EDGES[0] ? 0 : s < REG_EDGES[1] ? 1 : 2);
export const REG_N = [0, 1, 2].map((k) => TEST.filter((h) => regOf(h.size) === k).length);
/** typical noise level (sd) in each region, from the true process */
export const REG_SD = [0, 1, 2].map((k) => {
  const hs = TEST.filter((h) => regOf(h.size) === k);
  return mean(hs.map((h) => noiseSd(h.size)));
});

/* ---------- small linear algebra: weighted least squares for polynomials ---------- */
const zOf = (s: number) => (s - 140) / 110;
function solve(A: number[][], b: number[]): number[] {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}
function polyFit(xs: number[], ys: number[], deg: number, w?: number[]): number[] {
  const m = deg + 1, A = Array.from({ length: m }, () => new Array(m).fill(0)), b = new Array(m).fill(0);
  xs.forEach((s, i) => {
    const z = zOf(s), wi = w ? w[i] : 1, f = Array.from({ length: m }, (_, k) => z ** k);
    for (let a = 0; a < m; a++) { b[a] += wi * f[a] * ys[i]; for (let c = 0; c < m; c++) A[a][c] += wi * f[a] * f[c]; }
  });
  for (let a = 0; a < m; a++) A[a][a] += 1e-9;
  return solve(A, b);
}
export const polyEval = (c: number[], s: number) => { const z = zOf(s); let v = 0, p = 1; for (const k of c) { v += k * p; p *= z; } return v; };

/* ---------- the point model: a cubic curve fitted to the 60 training houses ---------- */
export const DEG = 3;
export const FIT = polyFit(TRAIN.map((h) => h.size), TRAIN.map((h) => h.price), DEG);
export const predict = (s: number) => polyEval(FIT, s);
export const resid = (h: House) => h.price - predict(h.size);
export const TRAIN_RMSE = Math.sqrt(mean(TRAIN.map((h) => resid(h) ** 2)));
export const TEST_RMSE = Math.sqrt(mean(TEST.map((h) => resid(h) ** 2)));
export const NEW_SIZE = 200;
export const NEW_PRED = predict(NEW_SIZE);
export const NEAR_NEW = (() => {
  const ps = TEST.filter((h) => Math.abs(h.size - NEW_SIZE) <= 6).map((h) => h.price);
  return { n: ps.length, lo: Math.min(...ps), hi: Math.max(...ps), sd: Math.sqrt(mean(ps.map((p) => (p - mean(ps)) ** 2))) };
})();

/* ---------- region coverage helper ---------- */
export type Cov = { all: number; reg: number[] };
function coverage(inside: (h: House) => boolean, set: House[] = TEST): Cov {
  const hit = [0, 0, 0], n = [0, 0, 0];
  for (const h of set) { const k = regOf(h.size); n[k]++; if (inside(h)) hit[k]++; }
  return { all: (hit[0] + hit[1] + hit[2]) / (n[0] + n[1] + n[2]), reg: hit.map((v, k) => (n[k] ? v / n[k] : 0)) };
}
function avgWidth(widthAt: (s: number) => number, set: House[] = TEST) {
  const sum = [0, 0, 0], n = [0, 0, 0];
  for (const h of set) { const k = regOf(h.size); n[k]++; sum[k] += widthAt(h.size); }
  return { all: (sum[0] + sum[1] + sum[2]) / (n[0] + n[1] + n[2]), reg: sum.map((v, k) => v / n[k]) };
}

/* ---------- step 2: one constant-width interval from the residual spread ---------- */
export const Z90 = 1.645;
export const CONST_HALF = Z90 * TRAIN_RMSE;
export const CONST_COV = coverage((h) => Math.abs(resid(h)) <= CONST_HALF);
export const CONST_TRAIN_COV = coverage((h) => Math.abs(resid(h)) <= CONST_HALF, TRAIN).all;

/* ---------- step 3: quantile regression with the pinball loss ---------- */
export const pinball = (u: number, tau: number) => Math.max(tau * u, (tau - 1) * u);
/** fit a straight line for the tau-quantile by iteratively reweighted least squares; keeps snapshots for the animation */
function quantFit(set: House[], tau: number, iters = 60) {
  const xs = set.map((h) => h.size), ys = set.map((h) => h.price);
  let c = polyFit(xs, ys, 1);
  const snaps: number[][] = [c];
  for (let it = 1; it <= iters; it++) {
    const w = xs.map((s, i) => { const r = ys[i] - polyEval(c, s); return (r >= 0 ? tau : 1 - tau) / Math.max(Math.abs(r), 1e-3); });
    c = polyFit(xs, ys, 1, w);
    if (it <= 8 || it === iters) snaps.push(c);
  }
  return { c, snaps, loss: mean(set.map((h) => pinball(h.price - polyEval(c, h.size), tau))) };
}
export const Q10 = quantFit(TRAIN, 0.1), Q90 = quantFit(TRAIN, 0.9);
export const QSNAPS = Q10.snaps.map((c, i) => ({ lo: c, hi: Q90.snaps[i] }));
export const q10 = (s: number) => polyEval(Q10.c, s), q90 = (s: number) => polyEval(Q90.c, s);
export const QR_COV = coverage((h) => h.price >= q10(h.size) && h.price <= q90(h.size));
export const QR_TRAIN_COV = coverage((h) => h.price >= q10(h.size) && h.price <= q90(h.size), TRAIN).all;
export const QR_WIDTH = avgWidth((s) => q90(s) - q10(s));
export const PIN = { under: pinball(10, 0.9), over: pinball(-10, 0.9), underLo: pinball(10, 0.1), overLo: pinball(-10, 0.1) };

/* ---------- step 4: bootstrap ensemble of 20 refits ---------- */
export const N_ENS = 20;
/** the ensemble members are more flexible quartic curves, so they disagree where there is no data */
export const ENS_DEG = 4;
export const ENS = (() => {
  const r = rng(99), n = TRAIN.length;
  return Array.from({ length: N_ENS }, () => {
    const idx = Array.from({ length: n }, () => Math.floor(r() * n)), s = idx.map((i) => TRAIN[i]);
    return polyFit(s.map((h) => h.size), s.map((h) => h.price), ENS_DEG);
  });
})();
export const ensPreds = (s: number) => ENS.map((c) => polyEval(c, s));
export const ensLo = (s: number) => Math.min(...ensPreds(s)), ensHi = (s: number) => Math.max(...ensPreds(s));
export const ensRange = (s: number) => ensHi(s) - ensLo(s);
export const ensSd = (s: number) => { const p = ensPreds(s), m = mean(p); return Math.sqrt(mean(p.map((v) => (v - m) ** 2))); };
export const ENS_AT = [70, 110, 140, 170, 230].map((s) => ({ s, range: ensRange(s), sd: ensSd(s), gap: s > GAP[0] && s < GAP[1] }));
export const ENS_GAP = ENS_AT.find((e) => e.s === 140)!;
export const ENS_DATA_AVG = mean(TRAIN.map((h) => ensSd(h.size)));
/** largest spread strictly inside the span of the data (excluding the last 20 m² at each end, where every curve extrapolates) */
export const ENS_WORST = (() => { let w = { s: 30, sd: 0 }; for (let s = 50; s <= 230; s += 2) { const v = ensSd(s); if (v > w.sd) w = { s, sd: v }; } return w; })();

/* ---------- step 7 & 8: split conformal ---------- */
export const SCORES = CAL.map((h) => Math.abs(resid(h)));
export const SORTED_SCORES = [...SCORES].sort((a, b) => a - b);
export function qhatOf(scores: number[], alpha: number) {
  const sorted = [...scores].sort((a, b) => a - b), n = sorted.length, k = Math.ceil((n + 1) * (1 - alpha));
  return { n, k, q: k > n ? Infinity : sorted[k - 1] };
}
export const ALPHAS = [0.2, 0.1, 0.05] as const;
const TEST_ABS = TEST.map((h) => Math.abs(resid(h))).sort((a, b) => a - b);
const covAbs = (q: number) => { let lo = 0, hi = TEST_ABS.length; while (lo < hi) { const m = (lo + hi) >> 1; if (TEST_ABS[m] <= q) lo = m + 1; else hi = m; } return lo / TEST_ABS.length; };
/** repeating the whole calibration with 500 fresh sets of 99 houses: how much does the real coverage move? */
function redraw(alpha: number) {
  const covs: number[] = [];
  for (let t = 0; t < 500; t++) {
    const sc = draw(N_CAL, 5000 + t).map((h) => Math.abs(resid(h)));
    covs.push(covAbs(qhatOf(sc, alpha).q));
  }
  const sorted = [...covs].sort((a, b) => a - b);
  return { mean: mean(covs), min: sorted[0], max: sorted[sorted.length - 1], below: covs.filter((c) => c < 1 - alpha - 0.05).length / covs.length };
}
export const CONF = ALPHAS.map((alpha) => {
  const { n, k, q } = qhatOf(SCORES, alpha);
  return { alpha, n, k, q, cov: coverage((h) => Math.abs(resid(h)) <= q), width: 2 * q, redraw: redraw(alpha) };
});
export const CONF90 = CONF[1];
export const QHAT = CONF90.q;
/** coverage on the 99 calibration houses themselves, just to show it is close to the target */
export const CAL_COV90 = SCORES.filter((s) => s <= QHAT).length / N_CAL;
export const CONF_W = avgWidth(() => 2 * QHAT);

/* ---------- step 9: conformalised quantile regression (5% and 95% lines, then a conformal correction) ---------- */
export const Q05 = quantFit(TRAIN, 0.05), Q95 = quantFit(TRAIN, 0.95);
export const q05 = (s: number) => polyEval(Q05.c, s), q95 = (s: number) => polyEval(Q95.c, s);
export const CQR_RAW_COV = coverage((h) => h.price >= q05(h.size) && h.price <= q95(h.size));
export const CQR_RAW_WIDTH = avgWidth((s) => q95(s) - q05(s));
export const CQR_SCORES = CAL.map((h) => Math.max(q05(h.size) - h.price, h.price - q95(h.size)));
export const CQR_Q = qhatOf(CQR_SCORES, 0.1);
export const cqrLo = (s: number) => q05(s) - CQR_Q.q, cqrHi = (s: number) => q95(s) + CQR_Q.q;
export const CQR_COV = coverage((h) => h.price >= cqrLo(h.size) && h.price <= cqrHi(h.size));
export const CQR_WIDTH = avgWidth((s) => cqrHi(s) - cqrLo(s));

/* ---------- step 6 & 10: classification (budget / mid-range / premium) ---------- */
export const CLASSES = ['budget', 'mid-range', 'premium'] as const;
export const CLASS_COL = ['#2563eb', '#16a34a', '#ea580c'] as const;
export const BAND_EDGES = (() => { const p = TRAIN.map((h) => h.price).sort((a, b) => a - b); return [p[20], p[40]] as [number, number]; })();
export const bandOf = (price: number) => (price < BAND_EDGES[0] ? 0 : price < BAND_EDGES[1] ? 1 : 2);
const feats = (s: number) => { const z = zOf(s); return [1, z, z * z]; };
const softmax = (l: number[]) => { const m = Math.max(...l), e = l.map((v) => Math.exp(v - m)), t = e.reduce((a, b) => a + b, 0); return e.map((v) => v / t); };
export const W = (() => {
  const w = Array.from({ length: 3 }, () => [0, 0, 0]);
  for (let it = 0; it < 6000; it++) {
    const g = Array.from({ length: 3 }, () => [0, 0, 0]);
    for (const h of TRAIN) {
      const f = feats(h.size), p = softmax(w.map((row) => row.reduce((s, v, i) => s + v * f[i], 0))), y = bandOf(h.price);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) g[k][i] += ((p[k] - (k === y ? 1 : 0)) * f[i]) / TRAIN.length;
    }
    for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) w[k][i] -= 0.8 * (g[k][i] + 0.001 * w[k][i]);
  }
  return w;
})();
export const probs = (s: number) => softmax(W.map((row) => row.reduce((a, v, i) => a + v * feats(s)[i], 0)));
export const entropyBits = (p: number[]) => -p.reduce((s, v) => s + (v > 1e-12 ? v * Math.log2(v) : 0), 0);
export const MAX_ENT = Math.log2(3);
export const EX_SIZES = [35, 80, 115, 170, 205, 245];
export const EX = EX_SIZES.map((s) => { const p = probs(s); return { s, p, top: p.indexOf(Math.max(...p)), ent: entropyBits(p) }; });
export const TEST_ACC = TEST.filter((h) => { const p = probs(h.size); return p.indexOf(Math.max(...p)) === bandOf(h.price); }).length / N_TEST;
/** reliability of the top-class confidence on the test houses */
export const REL_EDGES = [0.33, 0.5, 0.65, 0.8, 0.9, 1.0001];
export const REL = REL_EDGES.slice(0, -1).map((lo, i) => {
  const hi = REL_EDGES[i + 1];
  const xs = TEST.filter((h) => { const m = Math.max(...probs(h.size)); return m >= lo && m < hi; });
  const conf = xs.length ? mean(xs.map((h) => Math.max(...probs(h.size)))) : 0;
  const acc = xs.length ? xs.filter((h) => { const p = probs(h.size); return p.indexOf(Math.max(...p)) === bandOf(h.price); }).length / xs.length : 0;
  return { lo, hi: Math.min(1, hi), n: xs.length, conf, acc };
});
export const ECE = REL.reduce((s, b) => s + (b.n / N_TEST) * Math.abs(b.conf - b.acc), 0);

/** conformal sets. LAC: score = 1 - p(true class). APS: score = probability mass down to and including the true class. */
type Method = 'LAC' | 'APS';
const scoreOf = (m: Method, p: number[], y: number) => {
  if (m === 'LAC') return 1 - p[y];
  const order = [0, 1, 2].sort((a, b) => p[b] - p[a]);
  let c = 0; for (const k of order) { c += p[k]; if (k === y) return c; }
  return 1;
};
const setOf = (m: Method, p: number[], q: number): number[] => {
  const order = [0, 1, 2].sort((a, b) => p[b] - p[a]);
  if (m === 'LAC') { const s = [0, 1, 2].filter((k) => 1 - p[k] <= q); return s.length ? s : [order[0]]; }
  const out: number[] = []; let c = 0;
  for (const k of order) { c += p[k]; if (c <= q || out.length === 0) out.push(k); else break; }
  return out;
};
export const CLS_ALPHA = 0.1;
export const CLS = (['LAC', 'APS'] as Method[]).map((m) => {
  const scores = CAL.map((h) => scoreOf(m, probs(h.size), bandOf(h.price)));
  const { k, q } = qhatOf(scores, CLS_ALPHA);
  const rows = TEST.map((h) => { const p = probs(h.size), set = setOf(m, p, q); return { p, set, y: bandOf(h.price), top: Math.max(...p) }; });
  const grp = (f: (r: { top: number }) => boolean) => {
    const g = rows.filter(f);
    return { n: g.length, size: mean(g.map((r) => r.set.length)), cov: g.filter((r) => r.set.includes(r.y)).length / g.length };
  };
  return {
    method: m, k, q,
    cov: rows.filter((r) => r.set.includes(r.y)).length / rows.length, size: mean(rows.map((r) => r.set.length)),
    easy: grp((r) => r.top >= 0.9), hard: grp((r) => r.top < 0.6),
    ex: EX.map((e) => ({ ...e, set: setOf(m, e.p, q) })),
  };
});
export const SET_EASY_FRAC = TEST.filter((h) => Math.max(...probs(h.size)) >= 0.9).length / N_TEST;
export const SET_HARD_FRAC = TEST.filter((h) => Math.max(...probs(h.size)) < 0.6).length / N_TEST;
/** top-1 only (always answer with the single most likely class): the coverage that gives */
export const TOP1_COV = TEST.filter((h) => { const p = probs(h.size); return p.indexOf(Math.max(...p)) === bandOf(h.price); }).length / N_TEST;

/* ---------- step 11: when exchangeability breaks (prices drift up after calibration) ---------- */
export const SHIFTS = [0, 5, 10, 20] as const;
export const SHIFT = SHIFTS.map((d) => {
  const cov = coverage((h) => Math.abs(h.price + d - predict(h.size)) <= QHAT);
  const covCqr = coverage((h) => h.price + d >= cqrLo(h.size) && h.price + d <= cqrHi(h.size));
  const sc = CAL.map((h) => Math.abs(h.price + d - predict(h.size))), re = qhatOf(sc, 0.1);
  const recal = coverage((h) => Math.abs(h.price + d - predict(h.size)) <= re.q);
  return { d, cov, covCqr, newQ: re.q, recal };
});
