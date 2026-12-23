/**
 * Data and exact computations for the GMM + spectral clustering story lesson (lc-gmm-spectral-clustering).
 *  - 60 delivery trips described by two numbers only: distance (km) and duration (minutes). Three hidden kinds of route
 *    (slow city, regular suburban, fast highway) were used to draw them, as tilted, elongated, slightly overlapping clouds.
 *    The hidden group is kept ONLY to score the clustering; no algorithm sees it.
 *  - Real k-means (Lloyd + k-means++), real EM for Gaussian mixtures (spherical / diagonal / tied / full covariance),
 *    BIC and AIC, density, anomaly score and sampling.
 *  - Spectral clustering with a real k-nearest-neighbour graph, the normalised graph Laplacian, its eigenvectors from a
 *    Jacobi eigen-solver, the eigengap, and k-means in the eigenvector space.
 *  - Two extra datasets (two crescents, two concentric rings) for the spectral part and the three-way comparison.
 * Everything the lesson text quotes is computed here and templated into the lesson.
 */

export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
export const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, v) => a + (v - m) ** 2, 0) / xs.length); };

export type P = [number, number];
/** a symmetric 2x2 covariance as [xx, xy, yy] */
export type Cov = [number, number, number];
export const d2 = (a: P, b: P) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const dist = (a: P, b: P) => Math.sqrt(d2(a, b));

/* ---------- the 60 trips ---------- */
export type Trip = { id: number; km: number; min: number; z: P; g: number };
const STRIPES: { c: P; s1: number; s2: number; deg: number }[] = [
  { c: [-0.68, 0.8], s1: 1.0, s2: 0.25, deg: 46 },   // slow stop-and-go route: steep, many minutes per km
  { c: [0.0, 0.0], s1: 1.0, s2: 0.25, deg: 40 },     // regular route
  { c: [0.68, -0.8], s1: 1.0, s2: 0.25, deg: 34 },  // fast direct route: flat
];
const KM0 = 40, KM_S = 15, MIN0 = 55, MIN_S = 20;
const rawTrips = (() => {
  const r = rng(7), out: { km: number; min: number; g: number }[] = [];
  for (let i = 0; i < 90; i++) {
    const g = i % 3, S = STRIPES[g], th = (S.deg * Math.PI) / 180;
    const u = S.s1 * gauss(r), v = S.s2 * gauss(r);
    const x = S.c[0] + u * Math.cos(th) - v * Math.sin(th), y = S.c[1] + u * Math.sin(th) + v * Math.cos(th);
    out.push({ g, km: Math.max(2, Math.round(KM0 + KM_S * x)), min: Math.max(5, Math.round(MIN0 + MIN_S * y)) });
  }
  return out;
})();
export const SCALE = { mk: mean(rawTrips.map((c) => c.km)), mm: mean(rawTrips.map((c) => c.min)), sk: sd(rawTrips.map((c) => c.km)), sm: sd(rawTrips.map((c) => c.min)) };
export const TRIPS: Trip[] = rawTrips.map((c, id) => ({ id, ...c, z: [(c.km - SCALE.mk) / SCALE.sk, (c.min - SCALE.mm) / SCALE.sm] }));
export const PTS: P[] = TRIPS.map((c) => c.z);
export const N = TRIPS.length;
export const TRUTH = TRIPS.map((c) => c.g);
export const RAW_RANGE = { km: [Math.min(...TRIPS.map((c) => c.km)), Math.max(...TRIPS.map((c) => c.km))], min: [Math.min(...TRIPS.map((c) => c.min)), Math.max(...TRIPS.map((c) => c.min))] };
export const toRaw = (z: P) => ({ km: z[0] * SCALE.sk + SCALE.mk, min: z[1] * SCALE.sm + SCALE.mm });
export const toZ = (km: number, min: number): P => [(km - SCALE.mk) / SCALE.sk, (min - SCALE.mm) / SCALE.sm];

/* ---------- matching a clustering to the hidden groups ---------- */
const perms = (n: number): number[][] => (n <= 1 ? [[0]] : perms(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));
/** best one-to-one relabelling of clusters to hidden groups (k clusters, k groups): returns the map cluster -> group and the share matched */
export function bestMatch(assign: number[], truth: number[], k: number) {
  let best = { map: Array.from({ length: k }, (_, i) => i), share: -1 };
  for (const p of perms(k)) {
    const share = assign.filter((a, i) => p[a] === truth[i]).length / assign.length;
    if (share > best.share) best = { map: p, share };
  }
  return best;
}
const relabel = (assign: number[], map: number[]) => assign.map((a) => map[a]);

/* ---------- k-means ---------- */
export type Run = { cent: P[]; assign: number[]; inertia: number; iters: number };
const nearest = (p: P, cent: P[]) => { let b = 0, bd = Infinity; cent.forEach((c, j) => { const d = d2(p, c); if (d < bd) { bd = d; b = j; } }); return b; };
export function lloyd(pts: P[], init: P[], maxIt = 100): Run {
  let cent = init.map((c) => [...c] as P), assign: number[] = [], iters = 0;
  for (let it = 0; it < maxIt; it++) {
    iters++;
    const a = pts.map((p) => nearest(p, cent));
    const done = assign.length > 0 && a.every((v, i) => v === assign[i]);
    assign = a;
    if (done) break;
    cent = cent.map((c, j) => { const m = pts.filter((_, i) => assign[i] === j); return m.length ? ([mean(m.map((p) => p[0])), mean(m.map((p) => p[1]))] as P) : c; });
  }
  return { cent, assign, inertia: pts.reduce((s, p, i) => s + d2(p, cent[assign[i]]), 0), iters };
}
export function initPlusPlus(pts: P[], k: number, seed: number): P[] {
  const r = rng(seed), cent: P[] = [[...pts[Math.floor(r() * pts.length)]] as P];
  while (cent.length < k) {
    const w = pts.map((p) => Math.min(...cent.map((c) => d2(p, c))));
    let u = r() * w.reduce((a, b) => a + b, 0), pick = w.length - 1;
    for (let i = 0; i < w.length; i++) { u -= w[i]; if (u <= 0) { pick = i; break; } }
    cent.push([...pts[pick]] as P);
  }
  return cent;
}
export function kmeansBest(pts: P[], k: number, tries = 20): Run {
  let best: Run | null = null;
  for (let s = 1; s <= tries; s++) { const r = lloyd(pts, initPlusPlus(pts, k, 700 + s)); if (!best || r.inertia < best.inertia - 1e-12) best = r; }
  return best!;
}

/* ---------- Gaussian mixture by EM ---------- */
export type CovType = 'spherical' | 'diag' | 'tied' | 'full';
export const COV_TYPES: CovType[] = ['spherical', 'diag', 'tied', 'full'];
export const COV_NAME: Record<CovType, string> = { spherical: 'spherical', diag: 'diagonal', tied: 'tied', full: 'full' };
export type Params = { w: number[]; mu: P[]; cov: Cov[] };
export type EmIter = { params: Params; resp: number[][]; ll: number; next: Params };
export type Fit = { type: CovType; k: number; iters: EmIter[]; params: Params; resp: number[][]; ll: number; assign: number[]; nParams: number; bic: number; aic: number; init: Params };

export const det = (c: Cov) => c[0] * c[2] - c[1] * c[1];
export const logN = (p: P, mu: P, c: Cov) => {
  const dx = p[0] - mu[0], dy = p[1] - mu[1], d = det(c);
  return -Math.log(2 * Math.PI) - 0.5 * Math.log(d) - 0.5 * ((c[2] * dx * dx - 2 * c[1] * dx * dy + c[0] * dy * dy) / d);
};
export const lse = (xs: number[]) => { const m = Math.max(...xs); return m + Math.log(xs.reduce((s, x) => s + Math.exp(x - m), 0)); };
/** log of the mixture density at p */
export const logDensity = (p: P, m: Params) => lse(m.w.map((w, k) => Math.log(w) + logN(p, m.mu[k], m.cov[k])));
/** probability that p came from each component (the responsibilities) */
export const respOf = (p: P, m: Params) => { const l = m.w.map((w, k) => Math.log(w) + logN(p, m.mu[k], m.cov[k])), t = lse(l); return l.map((x) => Math.exp(x - t)); };
function eStep(pts: P[], m: Params) {
  let ll = 0;
  const resp = pts.map((p) => { const l = m.w.map((w, k) => Math.log(w) + logN(p, m.mu[k], m.cov[k])), t = lse(l); ll += t; return l.map((x) => Math.exp(x - t)); });
  return { resp, ll };
}
const REG = 1e-3;
function mStep(pts: P[], resp: number[][], type: CovType, reg = REG): Params {
  const k = resp[0].length, n = pts.length;
  const nk = Array.from({ length: k }, (_, j) => resp.reduce((s, r) => s + r[j], 0));
  const mu = nk.map((m, j) => [resp.reduce((s, r, i) => s + r[j] * pts[i][0], 0) / m, resp.reduce((s, r, i) => s + r[j] * pts[i][1], 0) / m] as P);
  const full: Cov[] = nk.map((m, j) => {
    let a = 0, b = 0, c = 0;
    pts.forEach((p, i) => { const dx = p[0] - mu[j][0], dy = p[1] - mu[j][1], r = resp[i][j]; a += r * dx * dx; b += r * dx * dy; c += r * dy * dy; });
    return [a / m + reg, b / m, c / m + reg] as Cov;
  });
  let cov: Cov[] = full;
  if (type === 'diag') cov = full.map((c) => [c[0], 0, c[2]] as Cov);
  else if (type === 'spherical') cov = full.map((c) => { const v = (c[0] + c[2]) / 2; return [v, 0, v] as Cov; });
  else if (type === 'tied') {
    const t: Cov = [0, 0, 0];
    full.forEach((c, j) => { t[0] += (nk[j] / n) * c[0]; t[1] += (nk[j] / n) * c[1]; t[2] += (nk[j] / n) * c[2]; });
    cov = full.map(() => [...t] as Cov);
  }
  return { w: nk.map((m) => m / n), mu, cov };
}
export const nParams = (k: number, type: CovType) => (k - 1) + 2 * k + (type === 'full' ? 3 * k : type === 'diag' ? 2 * k : type === 'spherical' ? k : 3);
export function fitEm(pts: P[], k: number, type: CovType, init: Params, tol = 1e-3, maxIt = 300, reg = REG): Fit {
  let params = init;
  const iters: EmIter[] = [];
  for (let i = 0; i < maxIt; i++) {
    const { resp, ll } = eStep(pts, params);
    const next = mStep(pts, resp, type, reg);
    iters.push({ params, resp, ll, next });
    if (i > 0 && ll - iters[i - 1].ll < tol) break;
    params = next;
  }
  const last = iters[iters.length - 1], n = pts.length, p = nParams(k, type);
  return { type, k, iters, params: last.params, resp: last.resp, ll: last.ll, assign: last.resp.map((r) => r.indexOf(Math.max(...r))), nParams: p, bic: -2 * last.ll + p * Math.log(n), aic: -2 * last.ll + 2 * p, init };
}
/** the usual start: k data points as centres, round clouds of the same size, equal weights */
export const initRound = (pts: P[], k: number, seed: number): Params => ({ w: Array.from({ length: k }, () => 1 / k), mu: initPlusPlus(pts, k, seed), cov: Array.from({ length: k }, () => [0.5, 0, 0.5] as Cov) });
export function fitBest(pts: P[], k: number, type: CovType, tries = 10) {
  let best: Fit | null = null;
  for (let s = 1; s <= tries; s++) { const f = fitEm(pts, k, type, initRound(pts, k, 900 + s)); if (!best || f.ll > best.ll + 1e-9) best = f; }
  return best!;
}
/** relabel the components of a finished fit (and its whole history) so component c is the hidden group c it matches best */
export function alignFit(f: Fit, truth: number[]): Fit {
  const { map } = bestMatch(f.assign, truth, f.k), inv: number[] = []; map.forEach((g, c) => { inv[g] = c; });
  const pp = (m: Params): Params => ({ w: inv.map((c) => m.w[c]), mu: inv.map((c) => m.mu[c]), cov: inv.map((c) => m.cov[c]) });
  const pr = (r: number[][]) => r.map((row) => inv.map((c) => row[c]));
  return { ...f, params: pp(f.params), resp: pr(f.resp), assign: relabel(f.assign, map), init: pp(f.init), iters: f.iters.map((it) => ({ params: pp(it.params), resp: pr(it.resp), ll: it.ll, next: pp(it.next) })) };
}

/** ellipse of constant density: k standard deviations, as a closed polyline */
export function ellipse(mu: P, c: Cov, k: number, n = 56): P[] {
  const tr = (c[0] + c[2]) / 2, df = Math.sqrt(((c[0] - c[2]) / 2) ** 2 + c[1] ** 2);
  const l1 = Math.max(1e-9, tr + df), l2 = Math.max(1e-9, tr - df), th = 0.5 * Math.atan2(2 * c[1], c[0] - c[2]);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * 2 * Math.PI, u = k * Math.sqrt(l1) * Math.cos(a), v = k * Math.sqrt(l2) * Math.sin(a);
    return [mu[0] + u * Math.cos(th) - v * Math.sin(th), mu[1] + u * Math.sin(th) + v * Math.cos(th)] as P;
  });
}
/** tilt (degrees from the x axis) and the long / short standard deviations of a covariance */
export function shapeOf(c: Cov) {
  const tr = (c[0] + c[2]) / 2, df = Math.sqrt(((c[0] - c[2]) / 2) ** 2 + c[1] ** 2);
  return { long: Math.sqrt(tr + df), short: Math.sqrt(Math.max(0, tr - df)), deg: (0.5 * Math.atan2(2 * c[1], c[0] - c[2]) * 180) / Math.PI };
}
export const mixParams = (a: Params, b: Params, u: number): Params => ({
  w: a.w.map((x, i) => x + (b.w[i] - x) * u),
  mu: a.mu.map((m, i) => [m[0] + (b.mu[i][0] - m[0]) * u, m[1] + (b.mu[i][1] - m[1]) * u] as P),
  cov: a.cov.map((c, i) => [c[0] + (b.cov[i][0] - c[0]) * u, c[1] + (b.cov[i][1] - c[1]) * u, c[2] + (b.cov[i][2] - c[2]) * u] as Cov),
});

/* ---------- the running story: k = 3 ---------- */
export const K = 3;
const KM_RAW = kmeansBest(PTS, K, 30);
const KM_MAP = bestMatch(KM_RAW.assign, TRUTH, K);
/** k-means with clusters named after the hidden group they match best */
export const KM = { ...KM_RAW, assign: relabel(KM_RAW.assign, KM_MAP.map), cent: KM_MAP.map.map((_, g) => KM_RAW.cent[KM_MAP.map.indexOf(g)]) as P[], match: KM_MAP.share };
export const KM_WRONG = KM.assign.map((a, i) => (a !== TRUTH[i] ? i : -1)).filter((i) => i >= 0);
/** mean distance from each centre to its members (the radius of the "round" cluster k-means draws) */
export const KM_RADIUS = [0, 1, 2].map((c) => { const m = PTS.filter((_, i) => KM.assign[i] === c); return Math.sqrt(mean(m.map((p) => d2(p, KM.cent[c])))); });
export const KM_SIZES = [0, 1, 2].map((c) => KM.assign.filter((a) => a === c).length);
/** k-means as a mixture: equal round clouds around the k-means centres, same radius for all, equal weights */
export const KM_LL = (() => {
  const v = mean(PTS.map((p, i) => d2(p, KM.cent[KM.assign[i]]))) / 2;
  const m: Params = { w: [1 / 3, 1 / 3, 1 / 3], mu: KM.cent, cov: [[v, 0, v], [v, 0, v], [v, 0, v]] };
  return PTS.reduce((s, p) => s + logDensity(p, m), 0);
})();

/** pick the first start whose EM run reaches the best log-likelihood found and takes at least 10 rounds, so the walk-through is meaningful */
export const mainRuns = Array.from({ length: 100 }, (_, i) => fitEm(PTS, K, 'full', initRound(PTS, K, 900 + i + 1)));
const BEST_LL = Math.max(...mainRuns.map((r) => r.ll));
const MAIN_SEED = (() => { const ok = mainRuns.findIndex((r) => BEST_LL - r.ll < 1e-3 && r.iters.length >= 10); return ok >= 0 ? ok : mainRuns.findIndex((r) => BEST_LL - r.ll < 1e-3); })();
export const FIT = alignFit(mainRuns[MAIN_SEED], TRUTH);
export const ITS = FIT.iters;
export const NIT = ITS.length;
export const LL = ITS.map((it) => it.ll);
export const EM_MATCH = bestMatch(FIT.assign, TRUTH, K).share;
export const EM_STATS = {
  runs: mainRuns.length,
  reachBest: mainRuns.filter((r) => BEST_LL - r.ll < 1e-3).length,
  worstLl: Math.min(...mainRuns.map((r) => r.ll)),
  bestLl: BEST_LL,
  neverDown: ITS.every((it, i) => i === 0 || it.ll >= ITS[i - 1].ll - 1e-9),
  gain: ITS.map((it, i) => (i === 0 ? 0 : it.ll - ITS[i - 1].ll)),
};
/** the rounds shown one by one in the story, then a fast-forward to the finished model */
export const NSHOW = Math.min(5, NIT - 1);
export const CHECKPOINTS = Array.from(new Set([1, 2, 3, 5, 10, NIT].filter((v) => v <= NIT))).sort((a, b) => a - b);
export const COMP_SIZES = [0, 1, 2].map((c) => FIT.assign.filter((a) => a === c).length);
export const COMP_RAW = FIT.params.mu.map((m) => toRaw(m));
export const COMP_SHAPE = FIT.params.cov.map(shapeOf);
export const INIT_SHAPE = FIT.init.cov.map(shapeOf);
export const TRUE_SIZES = [0, 1, 2].map((g) => TRUTH.filter((t) => t === g).length);
/** the most undecided trip at the end: its three probabilities are shown through the EM rounds */
export const FOCUS = (() => { let b = 0, bm = 2; FIT.resp.forEach((r, i) => { const m = Math.max(...r); if (m < bm) { bm = m; b = i; } }); return b; })();
export const FOCUS_RAW = toRaw(PTS[FOCUS]);
export const UNSURE_T = 0.9;
export const UNSURE = FIT.resp.map((r, i) => ({ i, top: Math.max(...r), r })).filter((x) => x.top < UNSURE_T).sort((a, b) => a.top - b.top);
export const SURE_N = N - UNSURE.length;
/** how many trips k-means labelled differently from the hidden group vs how many the mixture did */
export const EM_WRONG = FIT.assign.map((a, i) => (a !== TRUTH[i] ? i : -1)).filter((i) => i >= 0);
/** how many of the unsure trips had a hard k-means label that disagrees with the hidden group */
export const UNSURE_KM_WRONG = UNSURE.filter((u) => KM.assign[u.i] !== TRUTH[u.i]).length;
export const ENTROPY_UNSURE = UNSURE.length ? mean(UNSURE.map((u) => -u.r.reduce((s, p) => s + (p > 0 ? p * Math.log(p) : 0), 0))) : 0;

/* ---------- covariance types ---------- */
export const BY_TYPE = COV_TYPES.map((t) => {
  const f = alignFit(fitBest(PTS, K, t, 100), TRUTH);
  return { ...f, match: bestMatch(f.assign, TRUTH, K).share };
});
export const typeOf = (t: CovType) => BY_TYPE.find((b) => b.type === t)!;
export const BEST_TYPE_BIC = BY_TYPE.reduce((b, c) => (c.bic < b.bic ? c : b)).type;

/* ---------- choosing k ---------- */
export const KS = [1, 2, 3, 4, 5, 6] as const;
export const BY_K = KS.map((k) => {
  const f = fitBest(PTS, k, 'full', 100);
  return k === 3 ? alignFit(f, TRUTH) : f;
});
export const byK = (k: number) => BY_K.find((b) => b.k === k)!;
export const K_BIC = BY_K.reduce((b, c) => (c.bic < b.bic ? c : b)).k;
export const K_AIC = BY_K.reduce((b, c) => (c.aic < b.aic ? c : b)).k;
export const LL_FULL_K = BY_K.map((b) => b.ll);

/* ---------- density, anomaly, new samples ---------- */
export const MODEL: Params = FIT.params;
export const LOGD = PTS.map((p) => logDensity(p, MODEL));
const sortedLd = [...LOGD].sort((a, b) => a - b);
export const ANOM_N = 3;
export const ANOM_THR = (sortedLd[ANOM_N - 1] + sortedLd[ANOM_N]) / 2;
export const ANOM_IDS = LOGD.map((v, i) => (v < ANOM_THR ? i : -1)).filter((i) => i >= 0);
export const PEAK_LD = Math.max(...LOGD);
export function sampleGmm(m: Params, n: number, seed: number) {
  const r = rng(seed), pts: P[] = [], comp: number[] = [];
  for (let i = 0; i < n; i++) {
    let u = r(), c = 0;
    for (; c < m.w.length - 1; c++) { u -= m.w[c]; if (u <= 0) break; }
    const S = m.cov[c], a = Math.sqrt(S[0]), b = S[1] / a, d = Math.sqrt(Math.max(1e-12, S[2] - b * b)), g1 = gauss(r), g2 = gauss(r);
    pts.push([m.mu[c][0] + a * g1, m.mu[c][1] + b * g1 + d * g2]); comp.push(c);
  }
  return { pts, comp };
}
export const SAMPLES = sampleGmm(MODEL, 45, 77);
export const SAMPLE_COUNTS = [0, 1, 2].map((c) => SAMPLES.comp.filter((x) => x === c).length);
export const SAMPLE_LD = mean(SAMPLES.pts.map((p) => logDensity(p, MODEL)));
export const TRAIN_LD = mean(LOGD);
/** two new trips: a typical one (the middle of the suburban cloud) and a strange one (far and very quick) */
export const TYPICAL = { km: Math.round(COMP_RAW[1].km), min: Math.round(COMP_RAW[1].min) };
export const ODD = { km: 70, min: 14 };
export const probe = (t: { km: number; min: number }) => { const z = toZ(t.km, t.min), ld = logDensity(z, MODEL); return { z, ld, resp: respOf(z, MODEL), anomalous: ld < ANOM_THR }; };
export const PROBE_TYPICAL = probe(TYPICAL), PROBE_ODD = probe(ODD);
export const ODD_FACTOR = Math.exp(PROBE_TYPICAL.ld - PROBE_ODD.ld);
export const density = (p: P) => Math.exp(logDensity(p, MODEL));
export const DENS_PEAK = (() => { let m = 0; for (let i = -30; i <= 30; i++) for (let j = -30; j <= 30; j++) m = Math.max(m, density([i / 10, j / 10])); return m; })();

/* ---------- the other datasets: crescents and rings ---------- */
export type DS = { key: string; name: string; pts: P[]; truth: number[]; k: number };
const moons: DS = (() => {
  const r = rng(5), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 30; i++) { const t = (i / 29) * Math.PI; pts.push([Math.cos(t) + 0.06 * gauss(r), Math.sin(t) + 0.06 * gauss(r)]); truth.push(0); }
  for (let i = 0; i < 30; i++) { const t = (i / 29) * Math.PI; pts.push([1 - Math.cos(t) + 0.06 * gauss(r), 0.4 - Math.sin(t) + 0.06 * gauss(r)]); truth.push(1); }
  return { key: 'moons', name: 'two crescents', pts, truth, k: 2 };
})();
const rings: DS = (() => {
  const r = rng(9), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 20; i++) { const a = ((i + 0.4 * r()) / 20) * 2 * Math.PI, rad = 1 + 0.07 * gauss(r); pts.push([rad * Math.cos(a), rad * Math.sin(a)]); truth.push(0); }
  for (let i = 0; i < 40; i++) { const a = ((i + 0.4 * r()) / 40) * 2 * Math.PI, rad = 3 + 0.1 * gauss(r); pts.push([rad * Math.cos(a), rad * Math.sin(a)]); truth.push(1); }
  return { key: 'rings', name: 'two rings', pts, truth, k: 2 };
})();
const blobs: DS = (() => {
  const r = rng(31), pts: P[] = [], truth: number[] = [], C: P[] = [[-3, -2], [3, -2.4], [0, 3]];
  C.forEach((c, g) => { for (let i = 0; i < 20; i++) { pts.push([c[0] + 0.55 * gauss(r), c[1] + 0.55 * gauss(r)]); truth.push(g); } });
  return { key: 'blobs', name: 'three clean blobs', pts, truth, k: 3 };
})();
const trips: DS = { key: 'trips', name: 'tilted routes', pts: PTS, truth: TRUTH, k: 3 };
export const SHAPES = [moons, rings] as const;
export const ALL_DS = [trips, moons, rings] as const;

/* ---------- spectral clustering ---------- */
const NN = 5;
export function knnGraph(pts: P[], k: number): number[][] {
  const n = pts.length, W = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  pts.forEach((p, i) => {
    pts.map((q, j) => ({ j, d: j === i ? Infinity : d2(p, q) })).sort((a, b) => a.d - b.d).slice(0, k).forEach(({ j }) => { W[i][j] = 1; W[j][i] = 1; });
  });
  return W;
}
/** Jacobi eigen-solver for a small symmetric matrix: eigenvalues ascending, vecs[i] is the i-th eigenvector */
export function eigSym(A0: number[][]) {
  const n = A0.length, A = A0.map((r) => [...r]), V: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 80; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-15) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => A[a][a] - A[b][b]);
  return { vals: order.map((i) => A[i][i]), vecs: order.map((i) => { const v = V.map((row) => row[i]), s = v.reduce((a, b) => a + b, 0) >= 0 ? 1 : -1; return v.map((x) => x * s); }) };
}
export type Spec = {
  pts: P[]; truth: number[]; k: number; W: number[][]; edges: [number, number][]; deg: number[]; vals: number[]; vecs: number[][];
  emb: P[]; assign: number[]; match: number; kmAssign: number[]; kmMatch: number; components: number; gapK: number; gaps: number[]; crossEdges: number;
};
export function spectral(ds: DS, kn = NN): Spec {
  const n = ds.pts.length, W = knnGraph(ds.pts, kn), deg = W.map((r) => r.reduce((a, b) => a + b, 0));
  const L = W.map((r, i) => r.map((w, j) => (i === j ? 1 : 0) - w / Math.sqrt(deg[i] * deg[j])));
  const { vals, vecs } = eigSym(L);
  const rows: number[][] = Array.from({ length: n }, (_, i) => vecs.slice(0, ds.k).map((v) => v[i]));
  const unit = rows.map((r) => { const m = Math.sqrt(r.reduce((s, x) => s + x * x, 0)) || 1; return r.map((x) => x / m); });
  const emb: P[] = unit.map((r) => (ds.k >= 3 ? [r[1], r[2]] : [r[0], r[1]]) as P);
  const km = kmeansBest(unit.map((r) => [r[0], r[1]] as P), ds.k, 20);
  const m = bestMatch(km.assign, ds.truth, ds.k);
  const kmRaw = kmeansBest(ds.pts, ds.k, 20), mr = bestMatch(kmRaw.assign, ds.truth, ds.k);
  const edges: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (W[i][j]) edges.push([i, j]);
  /* connected components of the graph */
  const seen = new Array<boolean>(n).fill(false); let comps = 0;
  for (let s = 0; s < n; s++) if (!seen[s]) { comps++; const st = [s]; seen[s] = true; while (st.length) { const u = st.pop()!; W[u].forEach((w, v) => { if (w && !seen[v]) { seen[v] = true; st.push(v); } }); } }
  const gaps = vals.slice(0, 8).map((v, i, a) => (i === 0 ? 0 : v - a[i - 1]));
  const gapK = gaps.indexOf(Math.max(...gaps.slice(1)));
  return {
    pts: ds.pts, truth: ds.truth, k: ds.k, W, edges, deg, vals, vecs, emb, assign: relabel(km.assign, m.map), match: m.share,
    kmAssign: relabel(kmRaw.assign, mr.map), kmMatch: mr.share, components: comps, gapK, gaps,
    crossEdges: edges.filter(([i, j]) => ds.truth[i] !== ds.truth[j]).length,
  };
}
export const SPEC = { trips: spectral(trips, 8), moons: spectral(moons), rings: spectral(rings), blobs: spectral(blobs, 6) } as Record<string, Spec>;
export const GAP_KEYS = ['blobs', 'trips', 'moons'] as const;
export const GAP_NAME: Record<string, string> = { blobs: 'three clean blobs', trips: 'tilted routes', moons: 'two crescents' };
export const DS_BY_KEY: Record<string, DS> = { trips, moons, rings, blobs };
export const SPEC_KEYS = ['moons', 'rings'] as const;
export const NN_K = NN;

/* ---------- the comparison: k-means / GMM / spectral on all three datasets ---------- */
export type Method = 'kmeans' | 'gmm' | 'spectral';
export const METHODS: Method[] = ['kmeans', 'gmm', 'spectral'];
export const METHOD_NAME: Record<Method, string> = { kmeans: 'k-means', gmm: 'GMM (full)', spectral: 'spectral' };
export const COMPARE = ALL_DS.map((ds) => {
  const km = kmeansBest(ds.pts, ds.k, 20), kmm = bestMatch(km.assign, ds.truth, ds.k);
  const g = fitBest(ds.pts, ds.k, "full", 40), gm = bestMatch(g.assign, ds.truth, ds.k);
  const sp = SPEC[ds.key];
  return {
    ds,
    res: {
      kmeans: { assign: relabel(km.assign, kmm.map), match: kmm.share },
      gmm: { assign: relabel(g.assign, gm.map), match: gm.share, fit: g },
      spectral: { assign: sp.assign, match: sp.match },
    } as Record<Method, { assign: number[]; match: number }>,
  };
});
export const cmp = (key: string) => COMPARE.find((c) => c.ds.key === key)!;

/** time and size: how the cost grows with the number of points */
export const COST = { n: N, k: K, gmmOps: N * K * NIT, specOps: N * N };

if (typeof process !== 'undefined' && process.argv[1]?.includes('gmmStoryData')) {
  const f = (v: number) => v.toFixed(3);
  console.log('ranges', RAW_RANGE, 'scale', SCALE);
  console.log('trips', TRIPS.slice(0, 6).map((c) => `${c.km}km ${c.min}min g${c.g}`).join(' | '));
  console.log('kmeans match', f(KM.match), 'sizes', KM_SIZES, 'wrong', KM_WRONG.length, 'radius', KM_RADIUS.map(f), 'KM_LL', f(KM_LL));
  console.log('EM seed', MAIN_SEED, 'NIT', NIT, 'bestLL', f(BEST_LL), 'finalLL', f(FIT.ll), 'match', f(EM_MATCH), 'stats', EM_STATS.runs, EM_STATS.reachBest, f(EM_STATS.worstLl), 'neverDown', EM_STATS.neverDown);
  console.log('LL', LL.map(f).join(', '));
  console.log('comp raw', COMP_RAW, 'sizes', COMP_SIZES, 'true', TRUE_SIZES, 'w', FIT.params.w.map(f));
  console.log('shapes', COMP_SHAPE, 'init', INIT_SHAPE[0]);
  console.log('focus', FOCUS, FOCUS_RAW, 'resp@init', ITS[0].resp[FOCUS].map(f), 'resp@end', FIT.resp[FOCUS].map(f));
  console.log('unsure', UNSURE.length, UNSURE.map((u) => f(u.top)).join(','), 'kmWrongAmongUnsure', UNSURE_KM_WRONG, 'emWrong', EM_WRONG.length);
  console.log('types', BY_TYPE.map((b) => `${b.type}: ll=${f(b.ll)} p=${b.nParams} bic=${f(b.bic)} aic=${f(b.aic)} match=${f(b.match)} iters=${b.iters.length}`), 'bestBIC', BEST_TYPE_BIC);
  console.log('byK', BY_K.map((b) => `k${b.k}: ll=${f(b.ll)} bic=${f(b.bic)} aic=${f(b.aic)}`), 'K_BIC', K_BIC, 'K_AIC', K_AIC);
  console.log('anom', ANOM_IDS, f(ANOM_THR), 'samples', SAMPLE_COUNTS, f(SAMPLE_LD), f(TRAIN_LD), 'typ', TYPICAL, f(PROBE_TYPICAL.ld), 'odd', f(PROBE_ODD.ld), PROBE_ODD.anomalous, 'factor', ODD_FACTOR.toExponential(2));
  Object.entries(SPEC).forEach(([k, s]) => console.log('spec', k, 'gaps', s.gaps.map(f).join(','), 'edges', s.edges.length, 'cross', s.crossEdges, 'components', s.components, 'vals', s.vals.slice(0, 6).map(f).join(','), 'gapK', s.gapK, 'match', f(s.match), 'kmeansRaw', f(s.kmMatch)));
  console.log('compare', COMPARE.map((c) => `${c.ds.key}: ${METHODS.map((m) => `${m}=${f(c.res[m].match)}`).join(' ')}`));
}
