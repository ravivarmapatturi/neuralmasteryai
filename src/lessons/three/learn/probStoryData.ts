/**
 * Every number in the probability and statistics lesson, computed here (exact counting and exact formulas, seeded generators only
 * where a random-looking sample is shown). Running example: a spam filter and the inbox it protects, 100 emails, 20 of them spam.
 * Events as areas, conditioning, Bayes with a 1000-email grid, Bernoulli/binomial/Gaussian/softmax, expectation, joint tables,
 * covariance, law of large numbers, central limit theorem, confidence intervals, a p-value, MLE, MAP, entropy and cross-entropy.
 */

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const erf = (x: number) => {
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
};
export const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
export const pdfN = (x: number, mu = 0, sd = 1) => Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
const lgam = (z: number): number => {
  const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgam(1 - z);
  z -= 1; let x = 0.99999999999980993;
  g.forEach((c, i) => { x += c / (z + i + 1); });
  const t = z + g.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
};
export const betaPdf = (x: number, a: number, b: number) => (x <= 0 || x >= 1 ? 0 : Math.exp(lgam(a + b) - lgam(a) - lgam(b) + (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x)));
export const binomPmf = (n: number, p: number) => {
  const out = [Math.pow(1 - p, n)];
  for (let k = 1; k <= n; k++) out.push((out[k - 1] * (n - k + 1) * p) / (k * (1 - p)));
  return out;
};
export const log2 = (x: number) => Math.log(x) / Math.LN2;
export const entropy = (p: number[]) => -p.reduce((s, v) => s + (v > 0 ? v * log2(v) : 0), 0);

/* ================= 1. sample space as areas ================= */
export type Cat = 'SF' | 'S' | 'F' | 'N';
export type Rect = { x: number; y: number; w: number; h: number };
export const N = 100;
export const CATS: { id: Cat; spam: boolean; free: boolean; n: number; name: string }[] = [
  { id: 'SF', spam: true, free: true, n: 15, name: 'spam with "free"' },
  { id: 'S', spam: true, free: false, n: 5, name: 'spam without' },
  { id: 'F', spam: false, free: true, n: 10, name: 'good mail with "free"' },
  { id: 'N', spam: false, free: false, n: 70, name: 'good mail without' },
];
export const cnt = (id: Cat) => CATS.find((c) => c.id === id)!.n;
export const N_SPAM = cnt('SF') + cnt('S'), N_HAM = N - N_SPAM, N_FREE = cnt('SF') + cnt('F');
/** the inbox as a unit square: top band = spam, widths split by "free"; areas equal probabilities */
export const MOS: Record<Cat, Rect> = {
  SF: { x: 0, y: N_HAM / N, w: cnt('SF') / N_SPAM, h: N_SPAM / N },
  S: { x: cnt('SF') / N_SPAM, y: N_HAM / N, w: cnt('S') / N_SPAM, h: N_SPAM / N },
  F: { x: 0, y: 0, w: cnt('F') / N_HAM, h: N_HAM / N },
  N: { x: cnt('F') / N_HAM, y: 0, w: cnt('N') / N_HAM, h: N_HAM / N },
};
export type EvKey = 'spam' | 'free' | 'either' | 'both' | 'ham';
export const EVENTS: { key: EvKey; name: string; cats: Cat[]; count: number; p: number }[] = ([
  { key: 'spam', name: 'spam', cats: ['SF', 'S'] },
  { key: 'free', name: 'contains "free"', cats: ['SF', 'F'] },
  { key: 'either', name: 'spam OR "free"', cats: ['SF', 'S', 'F'] },
  { key: 'both', name: 'spam AND "free"', cats: ['SF'] },
  { key: 'ham', name: 'NOT spam', cats: ['F', 'N'] },
] as { key: EvKey; name: string; cats: Cat[] }[]).map((e) => { const count = e.cats.reduce((s, c) => s + cnt(c), 0); return { ...e, count, p: count / N }; });
export const P_SPAM = N_SPAM / N, P_FREE = N_FREE / N, P_BOTH = cnt('SF') / N, P_EITHER = P_SPAM + P_FREE - P_BOTH;

/* ================= 2. conditional probability ================= */
export type GKey = 'free' | 'spam' | 'ham';
export const COND: { key: GKey; given: string; ask: string; cats: Cat[]; yes: Cat[]; target: Partial<Record<Cat, Rect>>; nB: number; nAB: number; p: number; prior: number }[] = [
  { key: 'free', given: 'the email contains "free"', ask: 'spam', cats: ['SF', 'F'], yes: ['SF'], target: { SF: { x: 0, y: cnt('F') / N_FREE, w: 1, h: cnt('SF') / N_FREE }, F: { x: 0, y: 0, w: 1, h: cnt('F') / N_FREE } }, nB: N_FREE, nAB: cnt('SF'), p: cnt('SF') / N_FREE, prior: P_SPAM },
  { key: 'spam', given: 'the email is spam', ask: 'contains "free"', cats: ['SF', 'S'], yes: ['SF'], target: { SF: { x: 0, y: 0, w: cnt('SF') / N_SPAM, h: 1 }, S: { x: cnt('SF') / N_SPAM, y: 0, w: cnt('S') / N_SPAM, h: 1 } }, nB: N_SPAM, nAB: cnt('SF'), p: cnt('SF') / N_SPAM, prior: P_FREE },
  { key: 'ham', given: 'the email is good mail', ask: 'contains "free"', cats: ['F', 'N'], yes: ['F'], target: { F: { x: 0, y: 0, w: cnt('F') / N_HAM, h: 1 }, N: { x: cnt('F') / N_HAM, y: 0, w: cnt('N') / N_HAM, h: 1 } }, nB: N_HAM, nAB: cnt('F'), p: cnt('F') / N_HAM, prior: P_FREE },
];

/* ================= 3. Bayes and the base-rate fallacy (1000 emails) ================= */
export const N_BIG = 1000, SENS = 0.9, FPR = 0.1;
export const BAYES = [0.2, 0.05, 0.01].map((base) => {
  const nS = Math.round(N_BIG * base), nH = N_BIG - nS, tp = Math.round(nS * SENS), fn = nS - tp, fp = Math.round(nH * FPR), tn = nH - fp;
  return { base, nS, nH, tp, fn, fp, tn, flagged: tp + fp, post: tp / (tp + fp), missed: fn };
});
/** one dot per email: scattered home slot, and class by index (true positive, false negative, false positive, true negative) */
export const BAYES_HOME = (() => {
  const r = rng(7), slots = Array.from({ length: N_BIG }, (_, i) => i);
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  return slots;
})();

/* ================= 4. Bernoulli and binomial ================= */
export const BIN_N = [1, 5, 10, 20] as const, BIN_P = [0.2, 0.5] as const;
export const BIN = BIN_N.flatMap((n) => BIN_P.map((p) => ({ n, p, pmf: binomPmf(n, p), mean: n * p, sd: Math.sqrt(n * p * (1 - p)) })));
export const binOf = (n: number, p: number) => BIN.find((b) => b.n === n && b.p === p)!;

/* ================= 5. Gaussian ================= */
export const G_MU = [-2, 0, 2] as const, G_SD = [0.5, 1, 2] as const, G_K = [1, 2, 3] as const;
export const gBand = (k: number) => erf(k / Math.SQRT2);

/* ================= 6. categorical and softmax ================= */
export const CLASSES = ['spam', 'ads', 'social', 'work'] as const;
export const LOGITS = [2.0, 1.2, 0.0, 1.0];
export const TEMPS = [0.5, 1, 2, 5] as const;
export const softmax = (z: number[], T = 1) => { const m = Math.max(...z), e = z.map((v) => Math.exp((v - m) / T)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const SOFT = TEMPS.map((T) => ({ T, p: softmax(LOGITS, T), H: entropy(softmax(LOGITS, T)) }));

/* ================= 7. expectation and variance (links per email) ================= */
export type LKey = 'all' | 'spam' | 'ham';
const LC: Record<LKey, number[]> = { spam: [1, 3, 5, 6, 5], ham: [29, 32, 15, 4, 0], all: [30, 35, 20, 10, 5] };
export const LINKS = (['all', 'spam', 'ham'] as LKey[]).map((key) => {
  const c = LC[key], n = c.reduce((a, b) => a + b, 0), p = c.map((v) => v / n);
  const mean = p.reduce((s, v, k) => s + v * k, 0), ex2 = p.reduce((s, v, k) => s + v * k * k, 0), variance = ex2 - mean * mean;
  return { key, counts: c, n, p, mean, ex2, variance, sd: Math.sqrt(variance), sq: p.map((_, k) => (k - mean) ** 2) };
});
export const lk = (k: LKey) => LINKS.find((l) => l.key === k)!;

/* ================= 8. joint, marginal, independence ================= */
export type JKey = 'free' | 'week';
export const JOINT = ([
  { key: 'free', colName: 'has "free"', colNo: 'no "free"', c: [cnt('SF'), cnt('S'), cnt('F'), cnt('N')] },
  { key: 'week', colName: 'sent Mon-Fri', colNo: 'sent weekend', c: [14, 6, 56, 24] },
] as { key: JKey; colName: string; colNo: string; c: number[] }[]).map((j) => {
  const p = j.c.map((v) => v / N); // [spam&col, spam&not, ham&col, ham&not]
  const rS = p[0] + p[1], rH = p[2] + p[3], cY = p[0] + p[2], cN = p[1] + p[3];
  const exp = [rS * cY, rS * cN, rH * cY, rH * cN];
  return { ...j, p, rS, rH, cY, cN, exp, lift: p[0] / exp[0], gap: p.reduce((s, v, i) => s + Math.abs(v - exp[i]), 0) / 2 };
});
export const jt = (k: JKey) => JOINT.find((j) => j.key === k)!;

/* ================= 9. covariance and correlation ================= */
export type RKey = '-0.9' | '-0.5' | '0' | '0.5' | '0.9' | 'curve';
export const RHOS: RKey[] = ['-0.9', '-0.5', '0', '0.5', '0.9', 'curve'];
export const X_MEAN = 4, X_SD = 1.2, Y_MEAN = 30, Y_SD = 8;
export const SCATTER = (() => {
  const r = rng(21), half: number[] = [];
  while (half.length < 24) { const g = gauss(r); if (Math.abs(g) < 2.2) half.push(g); }
  let z = [...half, ...half.map((v) => -v)];
  const sd = Math.sqrt(z.reduce((s, v) => s + v * v, 0) / z.length); z = z.map((v) => v / sd);
  let e = z.map(() => gauss(r));
  const me = e.reduce((a, b) => a + b, 0) / e.length; e = e.map((v) => v - me);
  const pr = e.reduce((s, v, i) => s + v * z[i], 0) / z.length; e = e.map((v, i) => v - pr * z[i]);
  const se = Math.sqrt(e.reduce((s, v) => s + v * v, 0) / e.length); e = e.map((v) => v / se);
  const sq = z.map((v) => v * v), ms = sq.reduce((a, b) => a + b, 0) / sq.length, ss = Math.sqrt(sq.reduce((s, v) => s + (v - ms) ** 2, 0) / sq.length);
  return RHOS.map((key) => {
    const zy = key === 'curve' ? sq.map((v) => (v - ms) / ss) : z.map((v, i) => Number(key) * v + Math.sqrt(1 - Number(key) ** 2) * e[i]);
    const pts = z.map((v, i) => ({ x: X_MEAN + X_SD * v, y: Y_MEAN + Y_SD * zy[i] }));
    const n = pts.length, mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
    const cov = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / n;
    const sx = Math.sqrt(pts.reduce((s, p) => s + (p.x - mx) ** 2, 0) / n), sy = Math.sqrt(pts.reduce((s, p) => s + (p.y - my) ** 2, 0) / n);
    return { key, pts, n, mx, my, cov, sx, sy, corr: cov / (sx * sy) };
  });
})();
export const sc = (k: RKey) => SCATTER.find((s) => s.key === k)!;

/* ================= 10. law of large numbers ================= */
export const LLN_MAX = 2000, LLN_PS = [0.2, 0.5] as const;
export const LLN_NS = Array.from(new Set(Array.from({ length: 161 }, (_, k) => Math.max(1, Math.round(Math.pow(10, (k * Math.log10(LLN_MAX)) / 160)))))).sort((a, b) => a - b);
export const LLN = LLN_PS.map((p) => {
  const runs = [0, 1, 2, 3, 4].map((s) => {
    const r = rng(100 + s * 17 + Math.round(p * 10)); let sum = 0; const m: number[] = [];
    for (let i = 1; i <= LLN_MAX; i++) { sum += r() < p ? 1 : 0; m[i] = sum / i; }
    return LLN_NS.map((n) => [n, m[n]] as [number, number]);
  });
  const at = (n: number) => runs.map((rn) => rn[LLN_NS.indexOf(n)]?.[1]);
  return { p, runs, first: at(10), mid: at(100), last: at(LLN_MAX) };
});
export const llnOf = (p: number) => LLN.find((l) => l.p === p)!;

/* ================= 11. central limit theorem (exact sums of links per email) ================= */
export const CLT_N = [1, 2, 5, 30] as const;
export const CLT_BASE = lk('all');
const conv = (a: number[], b: number[]) => { const o = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y; })); return o; };
export const CLT = CLT_N.map((n) => {
  let pmf = [1]; for (let i = 0; i < n; i++) pmf = conv(pmf, CLT_BASE.p);
  const mean = n * CLT_BASE.mean, sd = Math.sqrt(n) * CLT_BASE.sd;
  let cum = 0, gap = 0; pmf.forEach((v, k) => { cum += v; gap = Math.max(gap, Math.abs(cum - Phi((k + 0.5 - mean) / sd))); });
  const skew = pmf.reduce((s, v, k) => s + v * ((k - mean) / sd) ** 3, 0);
  return { n, pmf, mean, sd, gap, skew };
});
export const cltOf = (n: number) => CLT.find((c) => c.n === n)!;

/* ================= 12. sampling and confidence intervals ================= */
export const CI_SAMPLES = [25, 100, 400] as const, CI_LEVELS = [{ key: '68', z: 1, name: '68%' }, { key: '95', z: 1.96, name: '95%' }, { key: '99', z: 2.576, name: '99%' }] as const;
export const CI_TRUE = 0.2, CI_COUNT = 40;
export const CI = CI_SAMPLES.map((n) => {
  const r = rng(n === 25 ? 51 : n === 100 ? 113 : 413), ests: number[] = [];
  for (let i = 0; i < CI_COUNT; i++) { let k = 0; for (let j = 0; j < n; j++) if (r() < CI_TRUE) k++; ests.push(k / n); }
  return {
    n,
    ests,
    levels: CI_LEVELS.map((L) => {
      const iv = ests.map((ph) => { const h = L.z * Math.sqrt((ph * (1 - ph)) / n); return { lo: ph - h, hi: ph + h, hit: ph - h <= CI_TRUE && CI_TRUE <= ph + h, ph }; });
      return { ...L, iv, covered: iv.filter((v) => v.hit).length, width: iv[0].hi - iv[0].lo };
    }),
  };
});
export const ciOf = (n: number) => CI.find((c) => c.n === n)!;

/* ================= 13. hypothesis test and p-value ================= */
export const H_N = 50, H_P0 = 0.8, H_OBS = [42, 44, 46, 48] as const, H_ALPHA = 0.05;
export const H_PMF = binomPmf(H_N, H_P0);
export const H_MEAN = H_N * H_P0, H_SD = Math.sqrt(H_N * H_P0 * (1 - H_P0));
export const HYP = H_OBS.map((obs) => { const p = H_PMF.slice(obs).reduce((a, b) => a + b, 0); return { obs, p, reject: p < H_ALPHA, rate: obs / H_N }; });
export const hyp = (o: number) => HYP.find((h) => h.obs === o)!;
export const H_CRIT = (() => { let k = H_N; let tail = 0; while (k >= 0 && tail + H_PMF[k] < H_ALPHA) { tail += H_PMF[k]; k--; } return k + 1; })();

/* ================= 14. maximum likelihood ================= */
export const MLE_DATA = [{ k: 2, n: 10 }, { k: 20, n: 100 }, { k: 200, n: 1000 }] as const;
export const ll = (k: number, n: number, t: number) => k * Math.log(t) + (n - k) * Math.log(1 - t);
export const MLE = MLE_DATA.map((d) => {
  const best = ll(d.k, d.n, d.k / d.n), rel = (t: number) => Math.exp(ll(d.k, d.n, Math.max(1e-6, Math.min(1 - 1e-6, t))) - best);
  let lo = d.k / d.n, hi = d.k / d.n; while (rel(lo) > 0.5 && lo > 0.0005) lo -= 0.0005; while (rel(hi) > 0.5 && hi < 0.9995) hi += 0.0005;
  return { ...d, theta: d.k / d.n, best, half: hi - lo, rel };
});
export const mleOf = (n: number) => MLE.find((m) => m.n === n)!;

/* ================= 15. MAP and priors ================= */
const prior = (mode: number, s: number) => ({ a: 1 + s * mode, b: 1 + s * (1 - mode) });
export const PRIORS = [
  { key: 'flat', name: 'no opinion', ...prior(0.5, 0), note: 'Beta(1, 1): every rate equally likely' },
  { key: 'weak', name: 'expect 0.2, weakly', ...prior(0.2, 10), note: 'worth about 10 earlier emails' },
  { key: 'strong', name: 'expect 0.5, firmly', ...prior(0.5, 40), note: 'worth about 40 earlier emails' },
] as { key: string; name: string; a: number; b: number; note: string }[];
export const MAP_DATA = [{ k: 3, n: 10 }, { k: 30, n: 100 }] as const;
export const MAP = PRIORS.flatMap((pr) => MAP_DATA.map((d) => {
  const a2 = pr.a + d.k, b2 = pr.b + d.n - d.k;
  const f = (t: number) => ({ pr: betaPdf(t, pr.a, pr.b), lik: Math.exp(ll(d.k, d.n, Math.min(0.9999, Math.max(1e-4, t))) - ll(d.k, d.n, d.k / d.n)), po: betaPdf(t, a2, b2) });
  const xs = Array.from({ length: 201 }, (_, i) => i / 200);
  const mp = Math.max(...xs.map((x) => f(x).pr)), mpo = Math.max(...xs.map((x) => f(x).po));
  return { prior: pr.key, ...d, a2, b2, mle: d.k / d.n, map: (a2 - 1) / (a2 + b2 - 2), priorMode: pr.a > 1 ? (pr.a - 1) / (pr.a + pr.b - 2) : NaN, f, scalePr: 1 / Math.max(mp, 1e-9), scalePo: 1 / mpo };
}));
export const mapOf = (pr: string, n: number) => MAP.find((m) => m.prior === pr && m.n === n)!;

/* ================= 16. entropy ================= */
export const ENT = [
  { key: 'certain', name: 'nearly certain', p: [0.97, 0.01, 0.01, 0.01] },
  { key: 'inbox', name: 'our inbox mix', p: [0.2, 0.25, 0.15, 0.4] },
  { key: 'uniform', name: 'all equal', p: [0.25, 0.25, 0.25, 0.25] },
].map((e) => ({ ...e, surprise: e.p.map((v) => -log2(v)), parts: e.p.map((v) => -v * log2(v)), H: entropy(e.p) }));
export const entOf = (k: string) => ENT.find((e) => e.key === k)!;

/* ================= 17. cross-entropy, KL and log loss ================= */
export const TRUTHS = [
  { key: 'inbox', name: 'inbox mix', p: [0.2, 0.25, 0.15, 0.4] },
  { key: 'one', name: 'one spam email', p: [1, 0, 0, 0] },
];
export const MODELS: Record<string, { name: string; q: Record<string, number[]> }> = {
  good: { name: 'good model', q: { inbox: [0.2, 0.25, 0.15, 0.4], one: [0.9, 0.04, 0.03, 0.03] } },
  unsure: { name: 'unsure model', q: { inbox: [0.3, 0.2, 0.2, 0.3], one: [0.4, 0.2, 0.2, 0.2] } },
  wrong: { name: 'confidently wrong', q: { inbox: [0.02, 0.03, 0.05, 0.9], one: [0.02, 0.03, 0.05, 0.9] } },
};
export const CE = TRUTHS.flatMap((t) => Object.entries(MODELS).map(([mk, m]) => {
  const q = m.q[t.key], H = entropy(t.p), ce = -t.p.reduce((s, v, i) => s + (v > 0 ? v * log2(q[i]) : 0), 0);
  return { truth: t.key, model: mk, p: t.p, q, H, ce, kl: ce - H };
}));
export const ceOf = (t: string, m: string) => CE.find((c) => c.truth === t && c.model === m)!;
