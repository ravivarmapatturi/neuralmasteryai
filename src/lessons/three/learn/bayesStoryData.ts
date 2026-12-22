/**
 * Data and exact computations for the generative-classifier story (lc-naive-bayes-lda-qda).
 * 24 flat listings: asking-price gap (% above a fair-value estimate) and size (m²) → sold within 30 days
 * (class "fast", y = 1) or not (class "slow", y = 0). Each class is drawn from its own tilted Gaussian cloud, so
 * the features are correlated inside a class and the two classes have different spreads. Split 16 train / 4 val / 4 test.
 * Everything shown in the lesson (priors, means, variances, likelihoods, boundaries, accuracies) is computed here.
 */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-9))) * Math.cos(2 * Math.PI * r());
export const sig = (z: number) => 1 / (1 + Math.exp(-z));

export type BL = { id: number; gap: number; size: number; y: 0 | 1; part: 'train' | 'val' | 'test' };
const SEED = 19;
export const BLIST: BL[] = (() => {
  const r = rng(SEED), out: BL[] = [];
  for (let i = 0; i < 24; i++) {
    const y = (r() < 0.55 ? 1 : 0) as 0 | 1;
    const z1 = gauss(r), z2 = gauss(r), rho = 0.7;
    const gap = y ? 1 + 4 * z1 : 10 + 6 * z1;
    const size = y ? 95 + 24 * (rho * z1 + Math.sqrt(1 - rho * rho) * z2) : 135 + 36 * (rho * z1 + Math.sqrt(1 - rho * rho) * z2);
    out.push({ id: i, gap: Math.round(Math.max(-9, Math.min(25, gap)) * 10) / 10, size: Math.round(Math.max(45, Math.min(185, size))), y, part: [2, 7].includes(i % 12) ? 'val' : [4, 11].includes(i % 12) ? 'test' : 'train' });
  }
  return out;
})();
export const BTRAIN = BLIST.filter((l) => l.part === 'train');
export const BVAL = BLIST.filter((l) => l.part === 'val');
export const BTEST = BLIST.filter((l) => l.part === 'test');

/* ---------- Bayes' rule on a single yes/no clue, counted from all 24 listings ---------- */
export const EVID_GAP = 5; // clue: asking price less than 5% above the estimate
const isE = (l: BL) => l.gap < EVID_GAP;
export const RULE = (() => {
  const n = BLIST.length, nF = BLIST.filter((l) => l.y).length, nS = n - nF;
  const eF = BLIST.filter((l) => l.y && isE(l)).length, eS = BLIST.filter((l) => !l.y && isE(l)).length;
  const prior = nF / n, likF = eF / nF, likS = eS / nS, pE = prior * likF + (1 - prior) * likS;
  const post = (prior * likF) / pE;
  return { n, nF, nS, eF, eS, prior, likF, likS, pE, post, direct: eF / (eF + eS), isE };
})();

/* ---------- per-class statistics, fitted on the training listings only ---------- */
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
export type Cov = [[number, number], [number, number]];
export type Cls = { y: 0 | 1; name: string; n: number; prior: number; mu: [number, number]; vg: number; vs: number; cgs: number; cov: Cov; corr: number };
const fit = (y: 0 | 1): Cls => {
  const ls = BTRAIN.filter((l) => l.y === y), g = ls.map((l) => l.gap), s = ls.map((l) => l.size);
  const mg = avg(g), ms = avg(s);
  const vg = avg(g.map((v) => (v - mg) ** 2)), vs = avg(s.map((v) => (v - ms) ** 2)), cgs = avg(g.map((v, i) => (v - mg) * (s[i] - ms)));
  return { y, name: y ? 'fast' : 'slow', n: ls.length, prior: ls.length / BTRAIN.length, mu: [mg, ms], vg, vs, cgs, cov: [[vg, cgs], [cgs, vs]], corr: cgs / Math.sqrt(vg * vs) };
};
export const FAST = fit(1), SLOW = fit(0);
export const CLS = [SLOW, FAST] as const;

/* ---------- densities ---------- */
export const pdf1 = (x: number, mu: number, v: number) => Math.exp(-((x - mu) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
const det2 = (c: Cov) => c[0][0] * c[1][1] - c[0][1] * c[1][0];
const inv2 = (c: Cov): Cov => { const d = det2(c); return [[c[1][1] / d, -c[0][1] / d], [-c[1][0] / d, c[0][0] / d]]; };
export const mvn = (g: number, s: number, mu: [number, number], c: Cov) => {
  const i = inv2(c), dx = g - mu[0], dy = s - mu[1];
  return Math.exp(-0.5 * (dx * (i[0][0] * dx + i[0][1] * dy) + dy * (i[1][0] * dx + i[1][1] * dy))) / (2 * Math.PI * Math.sqrt(det2(c)));
};
/** naive Bayes class-conditional density: product of the two 1-D bells */
export const nbLik = (c: Cls, g: number, s: number) => pdf1(g, c.mu[0], c.vg) * pdf1(s, c.mu[1], c.vs);
export const POOLED: Cov = (() => {
  const a = (i: 0 | 1, j: 0 | 1) => (FAST.n * FAST.cov[i][j] + SLOW.n * SLOW.cov[i][j]) / BTRAIN.length;
  return [[a(0, 0), a(0, 1)], [a(1, 0), a(1, 1)]];
})();
export const POOLED_CORR = POOLED[0][1] / Math.sqrt(POOLED[0][0] * POOLED[1][1]);

export type ModelKey = 'nb' | 'lda' | 'qda';
export const MODEL_KEYS: ModelKey[] = ['nb', 'lda', 'qda'];
export const MODEL_NAME: Record<ModelKey, string> = { nb: 'Naive Bayes', lda: 'LDA', qda: 'QDA' };
/** class-conditional density p(x | class) for each model */
export const lik = (m: ModelKey, c: Cls, g: number, s: number) => (m === 'nb' ? nbLik(c, g, s) : m === 'lda' ? mvn(g, s, c.mu, POOLED) : mvn(g, s, c.mu, c.cov));
export const joint = (m: ModelKey, c: Cls, g: number, s: number) => lik(m, c, g, s) * c.prior;
/** P(fast | x) by Bayes' rule */
export const pFast = (m: ModelKey, g: number, s: number) => { const a = joint(m, FAST, g, s), b = joint(m, SLOW, g, s); return a / (a + b); };
export const predict = (m: ModelKey, l: { gap: number; size: number }): 0 | 1 => (pFast(m, l.gap, l.size) >= 0.5 ? 1 : 0);
const accOn = (f: (l: BL) => 0 | 1, ls: BL[]) => ls.filter((l) => f(l) === l.y).length / ls.length;
const correct = (f: (l: BL) => 0 | 1, ls: BL[]) => ls.filter((l) => f(l) === l.y).length;
export const ACC = Object.fromEntries(MODEL_KEYS.map((m) => [m, { train: accOn((l) => predict(m, l), BTRAIN), val: accOn((l) => predict(m, l), BVAL), test: accOn((l) => predict(m, l), BTEST), valN: correct((l) => predict(m, l), BVAL), testN: correct((l) => predict(m, l), BTEST), trainN: correct((l) => predict(m, l), BTRAIN) }])) as Record<ModelKey, { train: number; val: number; test: number; valN: number; testN: number; trainN: number }>;
/** mean probability given to the class that was predicted, on training listings (how confident each model is) */
export const CONFID = Object.fromEntries(MODEL_KEYS.map((m) => [m, avg(BTRAIN.map((l) => { const p = pFast(m, l.gap, l.size); return Math.max(p, 1 - p); }))])) as Record<ModelKey, number>;

/* ---------- predicting one new listing with naive Bayes, step by step ---------- */
export const NEW = { gap: 6, size: 120 };
export const NEWCALC = (() => {
  const row = (c: Cls) => {
    const lg = pdf1(NEW.gap, c.mu[0], c.vg), ls = pdf1(NEW.size, c.mu[1], c.vs), like = lg * ls, score = like * c.prior;
    return { lg, ls, like, prior: c.prior, score };
  };
  const f = row(FAST), s = row(SLOW), total = f.score + s.score;
  return { f, s, total, pF: f.score / total, pS: s.score / total, pred: (f.score >= s.score ? 1 : 0) as 0 | 1 };
})();

/* ---------- where the naive independence assumption breaks ---------- */
export const CORNER = [FAST, SLOW].map((c) => {
  // a point one standard deviation above the mean on gap and one below on size: unlikely if the two rise together
  const g = c.mu[0] + Math.sqrt(c.vg), s = c.mu[1] - Math.sqrt(c.vs);
  const naive = nbLik(c, g, s), real = mvn(g, s, c.mu, c.cov);
  return { name: c.name, g, s, naive, real, ratio: naive / real };
});
export const NB_NEW_VS_QDA = { nb: pFast('nb', NEW.gap, NEW.size), lda: pFast('lda', NEW.gap, NEW.size), qda: pFast('qda', NEW.gap, NEW.size) };

/* ---------- multinomial naive Bayes on a tiny text example (real word counts) ---------- */
export const SPAM_MAILS: string[][] = [['win', 'free', 'prize', 'now'], ['free', 'money', 'win', 'now'], ['free', 'offer', 'now', 'now']];
export const HAM_MAILS: string[][] = [['meeting', 'report', 'tomorrow'], ['report', 'free', 'time'], ['meeting', 'now', 'report'], ['lunch', 'meeting', 'tomorrow']];
export const VOCAB = Array.from(new Set([...SPAM_MAILS, ...HAM_MAILS].flat()));
const countIn = (mails: string[][]) => Object.fromEntries(VOCAB.map((w) => [w, mails.flat().filter((x) => x === w).length])) as Record<string, number>;
export const TXT = (() => {
  const spam = countIn(SPAM_MAILS), ham = countIn(HAM_MAILS);
  const tS = Object.values(spam).reduce((a, b) => a + b, 0), tH = Object.values(ham).reduce((a, b) => a + b, 0);
  const nm = SPAM_MAILS.length + HAM_MAILS.length;
  return { spam, ham, tS, tH, V: VOCAB.length, pSpam: SPAM_MAILS.length / nm, pHam: HAM_MAILS.length / nm, nSpam: SPAM_MAILS.length, nHam: HAM_MAILS.length };
})();
export const MSG = ['win', 'meeting', 'free'];
export const ALPHAS = [0, 0.5, 1] as const;
export const wordP = (w: string, spam: boolean, a: number) => ((spam ? TXT.spam[w] : TXT.ham[w]) + a) / ((spam ? TXT.tS : TXT.tH) + a * TXT.V);
export const textScore = (a: number) => {
  const probs = MSG.map((w) => ({ w, s: wordP(w, true, a), h: wordP(w, false, a) }));
  const s = probs.reduce((x, p) => x * p.s, TXT.pSpam), h = probs.reduce((x, p) => x * p.h, TXT.pHam);
  return { probs, s, h, post: s + h > 0 ? s / (s + h) : null };
};
export const TXT0 = textScore(0), TXT1 = textScore(1);

/* ---------- logistic regression on the same listings, for the LDA comparison ---------- */
const zs = { mg: avg(BTRAIN.map((l) => l.gap)), ms: avg(BTRAIN.map((l) => l.size)) };
const sdz = { g: Math.sqrt(avg(BTRAIN.map((l) => (l.gap - zs.mg) ** 2))), s: Math.sqrt(avg(BTRAIN.map((l) => (l.size - zs.ms) ** 2))) };
export const LR = (() => {
  let w = [0, 0], b = 0;
  for (let e = 0; e < 1500; e++) {
    let g0 = 0, g1 = 0, gb = 0;
    for (const l of BTRAIN) { const x0 = (l.gap - zs.mg) / sdz.g, x1 = (l.size - zs.ms) / sdz.s, d = sig(w[0] * x0 + w[1] * x1 + b) - l.y; g0 += d * x0; g1 += d * x1; gb += d; }
    w = [w[0] - (0.5 * g0) / BTRAIN.length, w[1] - (0.5 * g1) / BTRAIN.length]; b -= (0.5 * gb) / BTRAIN.length;
  }
  // P(sold fast) is the class-1 probability, so use the same orientation as pFast
  const pf = (g: number, s: number) => sig(w[0] * ((g - zs.mg) / sdz.g) + w[1] * ((s - zs.ms) / sdz.s) + b);
  const pr = (l: { gap: number; size: number }) => (pf(l.gap, l.size) >= 0.5 ? 1 : 0) as 0 | 1;
  return { w, b, pf, train: accOn(pr, BTRAIN), val: accOn(pr, BVAL), test: accOn(pr, BTEST), valN: correct(pr, BVAL), testN: correct(pr, BTEST) };
})();

/* ---------- LDA: shared covariance → straight boundary, w = Σ⁻¹(μ_fast − μ_slow) ---------- */
export const LDA = (() => {
  const i = inv2(POOLED), d: [number, number] = [FAST.mu[0] - SLOW.mu[0], FAST.mu[1] - SLOW.mu[1]];
  const w: [number, number] = [i[0][0] * d[0] + i[0][1] * d[1], i[1][0] * d[0] + i[1][1] * d[1]];
  const mid: [number, number] = [(FAST.mu[0] + SLOW.mu[0]) / 2, (FAST.mu[1] + SLOW.mu[1]) / 2];
  const c0 = -(w[0] * mid[0] + w[1] * mid[1]) + Math.log(FAST.prior / SLOW.prior); // logit(P(fast|x)) = w·x + c0
  const gapAtMeanSize = (s: number) => -(w[1] * s + c0) / w[0];
  const lrW = [LR.w[0] / sdz.g, LR.w[1] / sdz.s], lrC = LR.b - LR.w[0] * zs.mg / sdz.g - LR.w[1] * zs.ms / sdz.s;
  const lrGap = (s: number) => -(lrW[1] * s + lrC) / lrW[0];
  const sMid = (FAST.mu[1] + SLOW.mu[1]) / 2;
  return { w, c0, gapAtMean: gapAtMeanSize(sMid), lrGapAtMean: lrGap(sMid), sMid, mid };
})();
/** LDA's log-odds are exactly linear: check against pFast */
export const LDA_LINEAR_CHECK = Math.abs(Math.log(pFast('lda', 4, 100) / (1 - pFast('lda', 4, 100))) - (LDA.w[0] * 4 + LDA.w[1] * 100 + LDA.c0));

/* ---------- LDA as dimensionality reduction: project onto w and measure class separation ---------- */
const sep = (proj: (l: BL) => number) => {
  const f = BTRAIN.filter((l) => l.y).map(proj), s = BTRAIN.filter((l) => !l.y).map(proj);
  const mf = avg(f), ms = avg(s), vf = avg(f.map((v) => (v - mf) ** 2)), vs = avg(s.map((v) => (v - ms) ** 2));
  return (mf - ms) ** 2 / (vf + vs);
};
export const PROJ = (() => {
  const n = Math.hypot(LDA.w[0], LDA.w[1]), u: [number, number] = [LDA.w[0] / n, LDA.w[1] / n];
  return { u, J: sep((l) => l.gap * u[0] + l.size * u[1]), Jgap: sep((l) => l.gap), Jsize: sep((l) => l.size), proj: (g: number, s: number) => g * u[0] + s * u[1] };
})();

/* ---------- geometry helpers for drawing ---------- */
export const ellipse = (mu: [number, number], c: Cov, k: number, n = 72): [number, number][] => {
  const tr = c[0][0] + c[1][1], d = det2(c), h = tr / 2, q = Math.sqrt(Math.max(0, h * h - d)), l1 = h + q, l2 = Math.max(1e-9, h - q);
  const th = 0.5 * Math.atan2(2 * c[0][1], c[0][0] - c[1][1]);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * 2 * Math.PI, u = k * Math.sqrt(l1) * Math.cos(a), v = k * Math.sqrt(l2) * Math.sin(a);
    return [mu[0] + u * Math.cos(th) - v * Math.sin(th), mu[1] + u * Math.sin(th) + v * Math.cos(th)] as [number, number];
  });
};
export const diagCov = (c: Cls): Cov => [[c.vg, 0], [0, c.vs]];
/** marching squares: line segments [x1,y1,x2,y2] where f = level */
export const contour = (f: (x: number, y: number) => number, level: number, xr: [number, number], yr: [number, number], n = 56) => {
  const segs: [number, number, number, number][] = [];
  const X = (i: number) => xr[0] + ((xr[1] - xr[0]) * i) / n, Y = (j: number) => yr[0] + ((yr[1] - yr[0]) * j) / n;
  const v = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => f(X(i), Y(j)) - level));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const pts: [number, number][] = [];
    const edge = (a: [number, number], b: [number, number]) => {
      const va = v[a[0]][a[1]], vb = v[b[0]][b[1]];
      if ((va < 0) !== (vb < 0)) { const t = va / (va - vb); pts.push([X(a[0]) + t * (X(b[0]) - X(a[0])), Y(a[1]) + t * (Y(b[1]) - Y(a[1]))]); }
    };
    edge([i, j], [i + 1, j]); edge([i + 1, j], [i + 1, j + 1]); edge([i, j + 1], [i + 1, j + 1]); edge([i, j], [i, j + 1]);
    if (pts.length === 2) segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
    else if (pts.length === 4) { segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]); segs.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]]); }
  }
  return segs;
};
export const GAP_RANGE: [number, number] = [-10, 26], SIZE_RANGE: [number, number] = [30, 200];
export const BOUNDARY = Object.fromEntries(MODEL_KEYS.map((m) => [m, contour((g, s) => pFast(m, g, s), 0.5, GAP_RANGE, SIZE_RANGE)])) as Record<ModelKey, [number, number, number, number][]>;
export const LR_BOUNDARY = contour((g, s) => LR.pf(g, s), 0.5, GAP_RANGE, SIZE_RANGE);

/** number formatting for tiny likelihoods: 3.41×10⁻³ */
export const sci = (v: number) => {
  if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v))), m = v / 10 ** e, sup = String(e).replace(/-/g, '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
  return `${m.toFixed(2)}×10${sup}`;
};
