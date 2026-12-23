/**
 * Extra exact computations for the Naive Bayes / LDA / QDA lesson movies that sit beside the main story (bayesStoryData.ts):
 * prior x likelihood bars, Laplace smoothing vs alpha, duplicated features and calibration, wide-range boundaries,
 * LDA as a projection with an angle sweep, and validation error vs training-set size. Seeded, nothing typed by hand.
 */
import {
  BTRAIN, FAST, POOLED, RULE, SLOW, TXT, VOCAB, MSG, contour, mvn, pdf1, textScore, wordP, type Cov, type Cls, type ModelKey,
} from './bayesStoryData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gaussOf = (r: () => number) => () => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-9))) * Math.cos(2 * Math.PI * r());
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

/* ---------- 1. Bayes' rule as bars: prior x likelihood = joint, joint / total = posterior ---------- */
export const PRIORS = [0.1, RULE.prior, 0.9] as const;
export const barsAt = (prior: number, clue: boolean) => {
  const lf = clue ? RULE.likF : 1 - RULE.likF, ls = clue ? RULE.likS : 1 - RULE.likS;
  const jf = prior * lf, js = (1 - prior) * ls, tot = jf + js;
  return { prior, clue, lf, ls, jf, js, tot, post: jf / tot };
};

/* ---------- 2. Laplace smoothing: posterior of the three-word message as alpha grows ---------- */
export const ALPHA_GRID = Array.from({ length: 61 }, (_, i) => 0.02 + (i / 60) * 4.98);
export const ALPHA_PICK = [0, 0.1, 0.5, 1, 2, 5] as const;
export const LAPLACE = (() => {
  const curve = ALPHA_GRID.map((a) => ({ a, post: textScore(a).post as number }));
  const at = (a: number) => ({ a, ...textScore(a), pWinHam: wordP('win', false, a), pMeetSpam: wordP('meeting', true, a) });
  return { curve, at, picks: ALPHA_PICK.map(at), limit: TXT.pSpam, zeros: VOCAB.filter((w) => TXT.spam[w] === 0 || TXT.ham[w] === 0).length, nWords: VOCAB.length, MSG };
})();

/* ---------- 3. duplicated feature: naive Bayes counts the same evidence again and again ---------- */
const populate = (n: number, seed: number) => {
  const r = rng(seed), g = gaussOf(r), out: { y: 0 | 1; gap: number; size: number }[] = [];
  for (let i = 0; i < n; i++) {
    const y = (r() < 0.55 ? 1 : 0) as 0 | 1, z1 = g(), z2 = g(), rho = 0.7, q = rho * z1 + Math.sqrt(1 - rho * rho) * z2;
    out.push({ y, gap: y ? 1 + 4 * z1 : 10 + 6 * z1, size: y ? 95 + 24 * q : 135 + 36 * q });
  }
  return out;
};
export const DUP_COPIES = [1, 2, 4, 8] as const;
export const DUP = (() => {
  const tr = populate(600, 7), te = populate(4000, 8);
  const f = tr.filter((l) => l.y), s = tr.filter((l) => !l.y);
  const mf = mean(f.map((l) => l.gap)), ms = mean(s.map((l) => l.gap));
  const vf = mean(f.map((l) => (l.gap - mf) ** 2)), vs = mean(s.map((l) => (l.gap - ms) ** 2)), pf = f.length / tr.length;
  const llr = (g: number) => Math.log(pdf1(g, mf, vf) / pdf1(g, ms, vs)); // evidence only
  const prior = Math.log(pf / (1 - pf));
  const rows = DUP_COPIES.map((c) => {
    const ps = te.map((l) => 1 / (1 + Math.exp(-(prior + c * llr(l.gap)))));
    const acc = mean(te.map((l, i) => ((ps[i] >= 0.5 ? 1 : 0) === l.y ? 1 : 0)));
    const conf = mean(ps.map((p) => Math.max(p, 1 - p)));
    const ll = -mean(te.map((l, i) => Math.log(Math.max(1e-12, l.y ? ps[i] : 1 - ps[i]))));
    const bins = Array.from({ length: 5 }, (_, b) => {
      const idx = ps.map((_, i) => i).filter((i) => Math.min(4, Math.floor(ps[i] * 5)) === b);
      return { b, n: idx.length, pred: idx.length ? mean(idx.map((i) => ps[i])) : NaN, real: idx.length ? mean(idx.map((i) => te[i].y)) : NaN };
    });
    const ece = bins.reduce((a, x) => a + (x.n ? (x.n / te.length) * Math.abs(x.pred - x.real) : 0), 0);
    const sureIdx = ps.map((_, i) => i).filter((i) => ps[i] > 0.99 || ps[i] < 0.01);
    const sureWrong = sureIdx.filter((i) => (ps[i] >= 0.5 ? 1 : 0) !== te[i].y).length;
    return { c, acc, conf, ll, bins, ece, sureShare: sureIdx.length / te.length, sureWrongRate: sureIdx.length ? sureWrong / sureIdx.length : 0 };
  });
  const gNew = 4, llrNew = llr(gNew);
  return { rows, prior, nTrain: tr.length, nTest: te.length, gNew, llrNew, postAt: (c: number) => 1 / (1 + Math.exp(-(prior + c * llrNew))) };
})();

/* ---------- 4. covariance bookkeeping: parameter counts, pooling ---------- */
export const PARAMS = (d: number, k: number) => ({ nb: 2 * d * k, lda: d * k + (d * (d + 1)) / 2, qda: d * k + (k * d * (d + 1)) / 2 });
export const PCOUNT = PARAMS(2, 2);
/** straight vs curved boundary seen from far away (wide window around the data) */
export const WIDE = (() => {
  const xr: [number, number] = [-45, 75], yr: [number, number] = [-130, 390];
  const pf = (m: ModelKey) => (g: number, s: number) => {
    const lik = (c: Cls) => (m === 'lda' ? mvn(g, s, c.mu, POOLED) : mvn(g, s, c.mu, c.cov)) * c.prior;
    const a = lik(FAST), b = lik(SLOW);
    return a / (a + b);
  };
  return { xr, yr, lda: contour(pf('lda'), 0.5, xr, yr, 96), qda: contour(pf('qda'), 0.5, xr, yr, 96), pf };
})();
/** QDA's boundary crosses the straight LDA line: points at which each model flips, along the size axis at the mean gap */
export const CURVE = (() => {
  const sizes = Array.from({ length: 121 }, (_, i) => WIDE.yr[0] + (i / 120) * (WIDE.yr[1] - WIDE.yr[0]));
  const qda = WIDE.pf('qda');
  let flips = 0, prev = qda(5, sizes[0]) >= 0.5;
  for (const s of sizes) { const c = qda(5, s) >= 0.5; if (c !== prev) flips++; prev = c; }
  return { flipsAlongSize: flips };
})();

/* ---------- 5. LDA as a projection: direction sweep in standardised units ---------- */
const MG = mean(BTRAIN.map((l) => l.gap)), MS = mean(BTRAIN.map((l) => l.size));
const SDG = Math.sqrt(mean(BTRAIN.map((l) => (l.gap - MG) ** 2))), SDS = Math.sqrt(mean(BTRAIN.map((l) => (l.size - MS) ** 2)));
export const zOfL = (l: { gap: number; size: number }): [number, number] => [(l.gap - MG) / SDG, (l.size - MS) / SDS];
export const PSWEEP = (() => {
  const Dz = [(FAST.mu[0] - SLOW.mu[0]) / SDG, (FAST.mu[1] - SLOW.mu[1]) / SDS];
  const Sz: Cov = [[POOLED[0][0] / SDG ** 2, POOLED[0][1] / (SDG * SDS)], [POOLED[1][0] / (SDG * SDS), POOLED[1][1] / SDS ** 2]];
  const J = (th: number) => { const u = [Math.cos(th), Math.sin(th)]; const v = u[0] * u[0] * Sz[0][0] + 2 * u[0] * u[1] * Sz[0][1] + u[1] * u[1] * Sz[1][1]; return (u[0] * Dz[0] + u[1] * Dz[1]) ** 2 / v; };
  const curve = Array.from({ length: 91 }, (_, i) => ({ deg: i * 2, J: J((i * 2 * Math.PI) / 180) }));
  const best = curve.reduce((a, b) => (b.J > a.J ? b : a));
  // PCA direction of all training points (ignores the labels)
  const Z = BTRAIN.map(zOfL), c: Cov = [[mean(Z.map((z) => z[0] * z[0])), mean(Z.map((z) => z[0] * z[1]))], [mean(Z.map((z) => z[0] * z[1])), mean(Z.map((z) => z[1] * z[1]))]];
  const pca = ((0.5 * Math.atan2(2 * c[0][1], c[0][0] - c[1][1])) * 180) / Math.PI;
  const pcaDeg = (pca + 180) % 180;
    const Jat = (deg: number) => J((deg * Math.PI) / 180);
  const mahal = Dz[0] * (Sz[1][1] * Dz[0] - Sz[0][1] * Dz[1]) / (Sz[0][0] * Sz[1][1] - Sz[0][1] ** 2) + Dz[1] * (Sz[0][0] * Dz[1] - Sz[0][1] * Dz[0]) / (Sz[0][0] * Sz[1][1] - Sz[0][1] ** 2);
  return { curve, best, Jat, pcaDeg, mahal, Z, jMax: best.J, J };
})();

/* ---------- 6. validation error vs training-set size (same generating process, 40 repeats each) ---------- */
export const SIZES = [6, 10, 16, 24, 40, 80, 160, 400] as const;
type Fit = { mu: [number, number]; cov: Cov; prior: number };
const cov2 = (pts: { gap: number; size: number }[], mu: [number, number]): Cov => {
  const n = pts.length, a = pts.reduce((x, p) => x + (p.gap - mu[0]) ** 2, 0) / n, d = pts.reduce((x, p) => x + (p.size - mu[1]) ** 2, 0) / n, b = pts.reduce((x, p) => x + (p.gap - mu[0]) * (p.size - mu[1]), 0) / n;
  return [[a + 1e-3, b], [b, d + 1e-3]];
};
export const SAMPLE = (() => {
  const val = populate(3000, 99);
  const err = (pred: (l: { gap: number; size: number }) => 0 | 1, set: typeof val) => set.filter((l) => pred(l) !== l.y).length / set.length;
  const mk = (m: ModelKey, fs: [Fit, Fit]) => {
    const [a, b] = fs;
    return (l: { gap: number; size: number }): 0 | 1 => {
      const li = (f: Fit, cv: Cov) => Math.log(f.prior) + Math.log(mvn(l.gap, l.size, f.mu, cv));
      if (m === 'nb') {
        const lp = (f: Fit) => Math.log(f.prior) + Math.log(pdf1(l.gap, f.mu[0], f.cov[0][0])) + Math.log(pdf1(l.size, f.mu[1], f.cov[1][1]));
        return lp(a) >= lp(b) ? 1 : 0;
      }
      return li(a, a.cov) >= li(b, b.cov) ? 1 : 0;
    };
  };
  const rows = SIZES.map((n, k) => {
    const acc: Record<ModelKey, { val: number[]; train: number[] }> = { nb: { val: [], train: [] }, lda: { val: [], train: [] }, qda: { val: [], train: [] } };
    for (let rep = 0; rep < 40; rep++) {
      let tr = populate(n, 1000 * (k + 1) + rep), s = 0;
      while (tr.filter((l) => l.y).length < 3 || tr.filter((l) => !l.y).length < 3) tr = populate(n, 50000 + 1000 * (k + 1) + rep + 7919 * ++s);
      const f = tr.filter((l) => l.y), sl = tr.filter((l) => !l.y);
      const mf: [number, number] = [mean(f.map((l) => l.gap)), mean(f.map((l) => l.size))], ms: [number, number] = [mean(sl.map((l) => l.gap)), mean(sl.map((l) => l.size))];
      const cf = cov2(f, mf), cs = cov2(sl, ms), pf = f.length / n;
      const pooledC: Cov = [[(f.length * cf[0][0] + sl.length * cs[0][0]) / n, (f.length * cf[0][1] + sl.length * cs[0][1]) / n], [(f.length * cf[1][0] + sl.length * cs[1][0]) / n, (f.length * cf[1][1] + sl.length * cs[1][1]) / n]];
      const fits: Record<ModelKey, [Fit, Fit]> = {
        nb: [{ mu: mf, cov: [[cf[0][0], 0], [0, cf[1][1]]], prior: pf }, { mu: ms, cov: [[cs[0][0], 0], [0, cs[1][1]]], prior: 1 - pf }],
        lda: [{ mu: mf, cov: pooledC, prior: pf }, { mu: ms, cov: pooledC, prior: 1 - pf }],
        qda: [{ mu: mf, cov: cf, prior: pf }, { mu: ms, cov: cs, prior: 1 - pf }],
      };
      for (const m of ['nb', 'lda', 'qda'] as ModelKey[]) { const p = mk(m, fits[m]); acc[m].val.push(err(p, val)); acc[m].train.push(err(p, tr)); }
    }
    return { n, nb: mean(acc.nb.val), lda: mean(acc.lda.val), qda: mean(acc.qda.val), nbT: mean(acc.nb.train), ldaT: mean(acc.lda.train), qdaT: mean(acc.qda.train) };
  });
  // the unreachable floor: the true class shapes (Bayes error), estimated on the same validation set
  const truth: [Fit, Fit] = [{ mu: [1, 95], cov: [[16, 0.7 * 4 * 24], [0.7 * 4 * 24, 576]], prior: 0.55 }, { mu: [10, 135], cov: [[36, 0.7 * 6 * 36], [0.7 * 6 * 36, 1296]], prior: 0.45 }];
  const bayes = err(mk('qda', truth), val);
  const winner = (r: (typeof rows)[number]) => (['nb', 'lda', 'qda'] as ModelKey[]).reduce((a, m) => (r[m] < r[a] ? m : a), 'nb' as ModelKey);
  return { rows, bayes, winner, reps: 40, nVal: val.length };
})();
