/**
 * Data and exact computations for the survival-analysis story (lc-survival-analysis).
 * 30 subscribers followed for at most 24 months. Two plans (A, B) and a weekly-logins score.
 * Churn times come from a true proportional-hazards model, then some subscribers are censored
 * (they moved away, or the study ended at month 24 while they were still subscribed).
 * Everything below is computed here, deterministically.
 */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

export const STUDY_END = 24;
export const H0_TRUE = 0.09, B_PLAN_TRUE = -0.8, B_USE_TRUE = -0.5, DROP_RATE = 0.035;

export type Sub = { id: number; group: 'A' | 'B'; b: 0 | 1; logins: number; z: number; time: number; event: 0 | 1; latent: number };

const SEED = 4;
const r = rng(SEED);
const normal = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const rawSubs = (() => {
  const out: { b: 0 | 1; zt: number; logins: number; T: number; C: number }[] = [];
  for (let i = 0; i < 30; i++) {
    const b = (i % 2) as 0 | 1;
    const zt = normal();
    const logins = Math.max(1, Math.round(6 + 2.5 * zt));
    const h = H0_TRUE * Math.exp(B_PLAN_TRUE * b + B_USE_TRUE * ((logins - 6) / 2.5));
    const T = -Math.log(Math.max(1e-9, r())) / h;
    const C = Math.min(STUDY_END, -Math.log(Math.max(1e-9, r())) / DROP_RATE);
    out.push({ b, zt, logins, T, C });
  }
  return out;
})();
const loginMean = rawSubs.reduce((a, q) => a + q.logins, 0) / rawSubs.length;
const loginSd = Math.sqrt(rawSubs.reduce((a, q) => a + (q.logins - loginMean) ** 2, 0) / rawSubs.length);
export const LOGIN_MEAN = loginMean, LOGIN_SD = loginSd;
const r1 = (v: number) => Math.max(0.1, Math.round(v * 10) / 10);
export const SUBS: Sub[] = rawSubs.map((q, i) => ({
  id: i, group: q.b ? 'B' : 'A', b: q.b, logins: q.logins, z: (q.logins - loginMean) / loginSd,
  time: r1(Math.min(q.T, q.C)), event: (q.T <= q.C ? 1 : 0) as 0 | 1, latent: q.T,
}));
export const N = SUBS.length;
export const SA = SUBS.filter((s) => s.b === 0), SB = SUBS.filter((s) => s.b === 1);
export const N_EVENTS = SUBS.filter((s) => s.event).length;
export const N_CENS = N - N_EVENTS;
export const N_CENS_END = SUBS.filter((s) => !s.event && s.time >= STUDY_END - 0.05).length;
/** rows in display order: plan A by time, then plan B by time */
export const ROWS: Sub[] = [...SA].sort((a, b) => a.time - b.time).concat([...SB].sort((a, b) => a.time - b.time));

/* ---------- Kaplan-Meier ---------- */
export type KMRow = { t: number; n: number; d: number; c: number; S: number; se: number; lo: number; hi: number; gw: number };
export function kaplanMeier(subs: Sub[]): KMRow[] {
  const times = [...new Set(subs.filter((s) => s.event).map((s) => s.time))].sort((a, b) => a - b);
  let S = 1, gw = 0, prev = 0;
  return times.map((t) => {
    const n = subs.filter((s) => s.time >= t).length, d = subs.filter((s) => s.event && s.time === t).length;
    const c = subs.filter((s) => !s.event && s.time >= prev && s.time < t).length;
    S *= 1 - d / n;
    gw += n > d ? d / (n * (n - d)) : 0;
    const se = S * Math.sqrt(gw);
    prev = t;
    return { t, n, d, c, S, se, lo: Math.max(0, S - 1.96 * se), hi: Math.min(1, S + 1.96 * se), gw };
  });
}
export const KM_ALL = kaplanMeier(SUBS), KM_A = kaplanMeier(SA), KM_B = kaplanMeier(SB);
export const KMS = { A: KM_A, B: KM_B };
export const survAt = (km: KMRow[], t: number) => { let s = 1; for (const q of km) { if (q.t <= t) s = q.S; else break; } return s; };
export const bandAt = (km: KMRow[], t: number) => { let lo = 1, hi = 1; for (const q of km) { if (q.t <= t) { lo = q.lo; hi = q.hi; } else break; } return { lo, hi }; };
export const medianOf = (km: KMRow[]): number | null => km.find((q) => q.S <= 0.5)?.t ?? null;
export const rmst = (km: KMRow[], tau = STUDY_END) => {
  let area = 0, prevT = 0, s = 1;
  for (const q of km) { if (q.t >= tau) break; area += s * (q.t - prevT); prevT = q.t; s = q.S; }
  return area + s * (tau - prevT);
};
/** censored subjects with the survival value where their tick sits on a curve */
export const censTicks = (subs: Sub[], km: KMRow[]) => subs.filter((s) => !s.event).map((s) => ({ id: s.id, t: s.time, S: survAt(km, s.time) }));

/* ---------- why naive approaches fail ---------- */
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export const NAIVE = (['A', 'B'] as const).map((g) => {
  const subs = SUBS.filter((s) => s.group === g), km = g === 'A' ? KM_A : KM_B;
  return {
    group: g,
    truth: mean(subs.map((s) => Math.min(s.latent, STUDY_END))),
    km: rmst(km),
    allAsEvents: mean(subs.map((s) => s.time)),
    dropCensored: mean(subs.filter((s) => s.event).map((s) => s.time)),
    nDropped: subs.filter((s) => !s.event).length,
    n: subs.length,
  };
});

/* ---------- interval hazard (events per subscriber-month) ---------- */
export const BIN = 4;
export const HAZ_BINS = Array.from({ length: STUDY_END / BIN }, (_, k) => {
  const a = k * BIN, b = a + BIN;
  const calc = (subs: Sub[]) => {
    let ev = 0, pm = 0;
    for (const s of subs) { if (s.time > a) pm += Math.min(s.time, b) - a; if (s.event && s.time > a && s.time <= b) ev++; }
    return { ev, pm, h: pm > 0 ? ev / pm : 0 };
  };
  return { a, b, all: calc(SUBS), A: calc(SA), B: calc(SB) };
});
export const H_MEAN = { A: SA.filter((s) => s.event).length / SA.reduce((a, s) => a + s.time, 0), B: SB.filter((s) => s.event).length / SB.reduce((a, s) => a + s.time, 0) };

/* ---------- Nelson-Aalen ---------- */
export const nelsonAalen = (km: KMRow[]) => { let H = 0; return km.map((q) => ({ t: q.t, H: (H += q.d / q.n) })); };
export const NA = { A: nelsonAalen(KM_A), B: nelsonAalen(KM_B) };
export const hAt = (na: { t: number; H: number }[], t: number) => { let h = 0; for (const q of na) { if (q.t <= t) h = q.H; else break; } return h; };
export const NA12 = { A: hAt(NA.A, 12), B: hAt(NA.B, 12), negLogA: -Math.log(survAt(KM_A, 12)), negLogB: -Math.log(survAt(KM_B, 12)) };

/* ---------- log-rank test (A vs B) ---------- */
export function erfc(x: number): number {
  const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
  const ans = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? ans : 2 - ans;
}
export const chi2p1 = (x: number) => erfc(Math.sqrt(x / 2));
export const LOGRANK = (() => {
  const times = [...new Set(SUBS.filter((s) => s.event).map((s) => s.time))].sort((a, b) => a - b);
  const rows = times.map((t) => {
    const n = SUBS.filter((s) => s.time >= t).length, nA = SA.filter((s) => s.time >= t).length;
    const d = SUBS.filter((s) => s.event && s.time === t).length, dA = SA.filter((s) => s.event && s.time === t).length;
    const E = (d * nA) / n, V = n > 1 ? (d * (nA / n) * (1 - nA / n) * (n - d)) / (n - 1) : 0;
    return { t, n, nA, nB: n - nA, d, dA, dB: d - dA, E_A: E, E_B: d - E, V };
  });
  const O_A = rows.reduce((a, q) => a + q.dA, 0), O_B = rows.reduce((a, q) => a + q.dB, 0);
  const E_A = rows.reduce((a, q) => a + q.E_A, 0), E_B = rows.reduce((a, q) => a + q.E_B, 0), V = rows.reduce((a, q) => a + q.V, 0);
  const chi2 = (O_B - E_B) ** 2 / V;
  return { rows, O_A, O_B, E_A, E_B, V, chi2, p: chi2p1(chi2), ratio: O_B / E_B / (O_A / E_A) };
})();
/** running (O_B - E_B) after each event time, for the drawing */
export const LR_CUM = (() => { let c = 0; return LOGRANK.rows.map((q) => (c += q.dB - q.E_B)); })();

/* ---------- Cox proportional hazards (Breslow ties), Newton's method ---------- */
type Mat = number[][];
function solve(A: Mat, b: number[]): number[] {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    [M[i], M[p]] = [M[p], M[i]];
    for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}
const inverse = (A: Mat): Mat => { const n = A.length; const cols = Array.from({ length: n }, (_, j) => solve(A, Array.from({ length: n }, (_, i) => (i === j ? 1 : 0)))); return A.map((_, i) => cols.map((c) => c[i])); };
const xOf = (s: Sub, cols: ('b' | 'z')[]) => cols.map((c) => s[c] as number);
const EVENT_TIMES = [...new Set(SUBS.filter((s) => s.event).map((s) => s.time))].sort((a, b) => a - b);

function coxEval(beta: number[], cols: ('b' | 'z')[]) {
  const p = cols.length;
  let ll = 0; const U = new Array(p).fill(0); const I: Mat = Array.from({ length: p }, () => new Array(p).fill(0));
  for (const t of EVENT_TIMES) {
    const risk = SUBS.filter((s) => s.time >= t), ev = SUBS.filter((s) => s.event && s.time === t), d = ev.length;
    let S0 = 0; const S1 = new Array(p).fill(0); const S2: Mat = Array.from({ length: p }, () => new Array(p).fill(0));
    for (const s of risk) {
      const x = xOf(s, cols), w = Math.exp(x.reduce((a, v, k) => a + v * beta[k], 0));
      S0 += w; for (let i = 0; i < p; i++) { S1[i] += w * x[i]; for (let j = 0; j < p; j++) S2[i][j] += w * x[i] * x[j]; }
    }
    for (const s of ev) { const x = xOf(s, cols); ll += x.reduce((a, v, k) => a + v * beta[k], 0); for (let i = 0; i < p; i++) U[i] += x[i]; }
    ll -= d * Math.log(S0);
    for (let i = 0; i < p; i++) { U[i] -= (d * S1[i]) / S0; for (let j = 0; j < p; j++) I[i][j] += d * (S2[i][j] / S0 - (S1[i] * S1[j]) / (S0 * S0)); }
  }
  return { ll, U, I };
}
export function fitCox(cols: ('b' | 'z')[]) {
  let beta = new Array(cols.length).fill(0);
  const steps: { iter: number; beta: number[]; ll: number; U: number[] }[] = [];
  let ev = coxEval(beta, cols);
  steps.push({ iter: 0, beta: [...beta], ll: ev.ll, U: ev.U });
  for (let it = 1; it <= 10; it++) {
    const delta = solve(ev.I, ev.U);
    beta = beta.map((v, k) => v + delta[k]);
    ev = coxEval(beta, cols);
    steps.push({ iter: it, beta: [...beta], ll: ev.ll, U: ev.U });
    if (Math.max(...delta.map(Math.abs)) < 1e-7) break;
  }
  const cov = inverse(ev.I), se = cols.map((_, k) => Math.sqrt(cov[k][k]));
  const terms = cols.map((c, k) => ({
    name: c, beta: beta[k], se: se[k], hr: Math.exp(beta[k]), lo: Math.exp(beta[k] - 1.96 * se[k]), hi: Math.exp(beta[k] + 1.96 * se[k]),
    z: beta[k] / se[k], p: erfc(Math.abs(beta[k] / se[k]) / Math.SQRT2),
  }));
  return { cols, beta, steps, cov, se, terms, ll: ev.ll, ll0: steps[0].ll, lrChi2: 2 * (ev.ll - steps[0].ll) };
}
export const COX = fitCox(['b', 'z']);
export const COX_PLAN = fitCox(['b']);
export const COX_ITERS = COX.steps.length - 1;
export const PLAN = COX.terms[0], USE = COX.terms[1];
/** the log partial likelihood at any (beta_plan, beta_use) */
export const llAt = (bp: number, bu: number) => coxEval([bp, bu], ['b', 'z']).ll;
export const eta = (b: number, z: number, beta = COX.beta) => beta[0] * b + beta[1] * z;

/* Breslow baseline cumulative hazard and predicted survival */
export const BASE_H0 = (() => {
  let H = 0;
  return EVENT_TIMES.map((t) => {
    const d = SUBS.filter((s) => s.event && s.time === t).length;
    const S0 = SUBS.filter((s) => s.time >= t).reduce((a, s) => a + Math.exp(eta(s.b, s.z)), 0);
    H += d / S0;
    return { t, H };
  });
})();
export const predictS = (b: number, z: number, t: number) => Math.exp(-hAt(BASE_H0, t) * Math.exp(eta(b, z)));
export const predictCurve = (b: number, z: number) => [{ t: 0, S: 1 }, ...BASE_H0.map((q) => ({ t: q.t, S: Math.exp(-q.H * Math.exp(eta(b, z))) }))];
export const SCENARIOS = [
  { id: 'a-low', label: 'plan A, few logins', b: 0, logins: 3 },
  { id: 'b-avg', label: 'plan B, average logins', b: 1, logins: Math.round(LOGIN_MEAN) },
  { id: 'b-high', label: 'plan B, many logins', b: 1, logins: 10 },
].map((s) => {
  const z = (s.logins - LOGIN_MEAN) / LOGIN_SD, curve = predictCurve(s.b, z);
  const med = curve.find((q) => q.S <= 0.5)?.t ?? null;
  return { ...s, z, curve, risk: eta(s.b, z), hrVsAvgA: Math.exp(eta(s.b, z)), s6: predictS(s.b, z, 6), s12: predictS(s.b, z, 12), s24: predictS(s.b, z, 24), median: med };
});

/* ---------- proportional-hazards checks ---------- */
const lls = (km: KMRow[], t: number) => { const s = survAt(km, t); return s > 0 && s < 1 ? Math.log(-Math.log(s)) : null; };
export const LL_TIMES = [2, 3, 4, 6, 8, 10, 12, 15, 18];
export const LOGLOG = (['A', 'B'] as const).map((g) => ({ g, pts: LL_TIMES.map((t) => ({ t, lt: Math.log(t), v: lls(KMS[g], t) })).filter((q) => q.v !== null) as { t: number; lt: number; v: number }[] }));
export const LL_GAPS = (() => {
  const gaps: { t: number; gap: number }[] = [];
  for (const t of LL_TIMES) { const a = lls(KM_A, t), b = lls(KM_B, t); if (a !== null && b !== null) gaps.push({ t, gap: b - a }); }
  return gaps;
})();
export const LL_GAP_MEAN = mean(LL_GAPS.map((g) => g.gap));
export const LL_GAP_RANGE = [Math.min(...LL_GAPS.map((g) => g.gap)), Math.max(...LL_GAPS.map((g) => g.gap))];
/** scaled-free Schoenfeld residuals for the plan covariate */
export const SCHOEN = (() => {
  const out: { t: number; r: number }[] = [];
  for (const t of EVENT_TIMES) {
    const risk = SUBS.filter((s) => s.time >= t);
    let S0 = 0, S1 = 0;
    for (const s of risk) { const w = Math.exp(eta(s.b, s.z)); S0 += w; S1 += w * s.b; }
    for (const s of SUBS.filter((q) => q.event && q.time === t)) out.push({ t, r: s.b - S1 / S0 });
  }
  return out;
})();
const corr = (xs: number[], ys: number[]) => {
  const mx = mean(xs), my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2; });
  return sxy / Math.sqrt(sxx * syy);
};
export const SCHOEN_TREND = (() => {
  const xs = SCHOEN.map((q) => q.t), ys = SCHOEN.map((q) => q.r);
  const rr = corr(xs, ys), n = xs.length;
  const mx = mean(xs), my = mean(ys);
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return { r: rr, n, slope, intercept: my - slope * mx, p: erfc(Math.abs(rr * Math.sqrt(n - 1)) / Math.SQRT2) };
})();

/* ---------- concordance index ---------- */
export function cIndex(risk: (s: Sub) => number) {
  let conc = 0, tied = 0, disc = 0;
  for (const i of SUBS) {
    if (!i.event) continue;
    for (const j of SUBS) {
      if (j.id === i.id || !(i.time < j.time)) continue;
      const a = risk(i), b = risk(j);
      if (a > b) conc++; else if (a === b) tied++; else disc++;
    }
  }
  const total = conc + tied + disc;
  return { conc, tied, disc, total, c: (conc + 0.5 * tied) / total };
}
export const C_FULL = cIndex((s) => eta(s.b, s.z));
export const C_PLAN = cIndex((s) => s.b * COX_PLAN.beta[0]);
export const C_USE = cIndex((s) => USE.beta * s.z);
export const ALL_PAIRS = (N * (N - 1)) / 2;
/** a handful of real pairs for the picture: first 6 events in time order, each with the next subscriber still at risk */
export const PAIR_SAMPLE = (() => {
  const evs = [...SUBS].filter((s) => s.event).sort((a, b) => a.time - b.time).slice(0, 6);
  return evs.map((i) => {
    const j = [...SUBS].filter((s) => s.time > i.time).sort((a, b) => a.time - b.time)[0];
    const ri = eta(i.b, i.z), rj = eta(j.b, j.z);
    return { i, j, ri, rj, ok: ri > rj ? 'concordant' : ri === rj ? 'tied' : 'discordant' };
  });
})();

/* ---------- headline numbers used by the lesson text ---------- */
export const MED = { A: medianOf(KM_A), B: medianOf(KM_B), all: medianOf(KM_ALL) };
export const S12 = { A: survAt(KM_A, 12), B: survAt(KM_B, 12) };
export const S24 = { A: survAt(KM_A, 24), B: survAt(KM_B, 24) };
export const EXAMPLE_NEW = SCENARIOS[1];

if (typeof process !== 'undefined' && process.argv[1]?.includes('survStoryData')) {
  const f = (v: number | null, d = 3) => (v === null ? 'null' : v.toFixed(d));
  console.log('N', N, 'events', N_EVENTS, 'cens', N_CENS, 'cens at end', N_CENS_END, 'login mean/sd', f(LOGIN_MEAN, 2), f(LOGIN_SD, 2));
  console.log('NAIVE', NAIVE.map((q) => `${q.group}: truth ${f(q.truth, 2)} km ${f(q.km, 2)} all ${f(q.allAsEvents, 2)} drop ${f(q.dropCensored, 2)} (dropped ${q.nDropped}/${q.n})`));
  console.log('KM_A rows', KM_A.length, 'median', MED.A, 'S12', f(S12.A), 'KM_B rows', KM_B.length, 'median', MED.B, 'S12', f(S12.B), 'S24', f(S24.A), f(S24.B));
  console.log('H_MEAN', f(H_MEAN.A, 4), f(H_MEAN.B, 4));
  console.log('LOGRANK O_A', LOGRANK.O_A, 'E_A', f(LOGRANK.E_A, 2), 'O_B', LOGRANK.O_B, 'E_B', f(LOGRANK.E_B, 2), 'V', f(LOGRANK.V, 2), 'chi2', f(LOGRANK.chi2), 'p', f(LOGRANK.p, 4));
  console.log('NA12', NA12);
  console.log('COX steps', COX.steps.map((s) => `${s.iter}: ${s.beta.map((v) => v.toFixed(4))} ll ${s.ll.toFixed(4)}`));
  console.log('COX terms', COX.terms, 'LR chi2', f(COX.lrChi2), 'plan-only', COX_PLAN.terms[0]);
  console.log('PH: gaps', LL_GAPS.map((g) => `${g.t}:${g.gap.toFixed(2)}`), 'mean', f(LL_GAP_MEAN, 2), 'schoen', SCHOEN_TREND);
  console.log('SCEN', SCENARIOS.map((s) => `${s.label} z ${f(s.z, 2)} risk ${f(s.risk, 2)} S6 ${f(s.s6, 2)} S12 ${f(s.s12, 2)} S24 ${f(s.s24, 2)} med ${s.median}`));
  console.log('C', f(C_FULL.c), C_FULL.total, C_FULL.conc, C_FULL.tied, C_FULL.disc, 'plan', f(C_PLAN.c), 'use', f(C_USE.c));
  console.log('HAZ_BINS', HAZ_BINS.map((b) => `${b.a}-${b.b}: all ${b.all.h.toFixed(3)} A ${b.A.h.toFixed(3)} B ${b.B.h.toFixed(3)}`));
  console.log('EVENT TIMES', EVENT_TIMES.length, 'ties', N_EVENTS - EVENT_TIMES.length);
}
