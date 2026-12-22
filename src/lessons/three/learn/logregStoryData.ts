/**
 * Data and exact computations for the logistic-regression story (lc-logistic-regression).
 * 24 listings: asking-price gap (% above a fair-value estimate) and size (m²) → sold within 30 days (1) or not (0).
 * Labels are drawn from a true sigmoid, so the classes overlap like real data. Split 16 train / 4 val / 4 test.
 */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
export const sig = (z: number) => 1 / (1 + Math.exp(-z));

export type GL = { id: number; gap: number; size: number; y: 0 | 1; part: 'train' | 'val' | 'test' };
export const GLIST: GL[] = (() => {
  const r = rng(31), out: GL[] = [];
  for (let i = 0; i < 24; i++) {
    const gap = Math.round((-8 + r() * 28) * 10) / 10, size = Math.round(45 + r() * 140);
    const p = sig(-(gap - 6) / 4.5 + 0.012 * (size - 115));
    const y = (r() < p ? 1 : 0) as 0 | 1;
    out.push({ id: i, gap, size, y, part: [2, 7].includes(i % 12) ? 'val' : [4, 11].includes(i % 12) ? 'test' : 'train' });
  }
  return out;
})();
export const GTRAIN = GLIST.filter((l) => l.part === 'train');
export const GVAL = GLIST.filter((l) => l.part === 'val');
export const GTEST = GLIST.filter((l) => l.part === 'test');

/* standardise on training */
const m = (f: (l: GL) => number) => GTRAIN.reduce((a, l) => a + f(l), 0) / GTRAIN.length;
const sd = (f: (l: GL) => number) => { const mu = m(f); return Math.sqrt(GTRAIN.reduce((a, l) => a + (f(l) - mu) ** 2, 0) / GTRAIN.length); };
export const GS = { mg: m((l) => l.gap), sg: sd((l) => l.gap), ms: m((l) => l.size), ss: sd((l) => l.size) };
const zg = (gap: number) => (gap - GS.mg) / GS.sg, zs = (size: number) => (size - GS.ms) / GS.ss;

/* a straight line through 0/1 labels (least squares on gap) */
export const OLS = (() => {
  const xs = GTRAIN.map((l) => l.gap), ys = GTRAIN.map((l) => l.y), mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const w = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const f = (gap: number) => my + w * (gap - mx);
  return { w, f, at25: f(25), atMinus10: f(-10) };
})();

/* 1 feature: p = σ(w·z(gap) + b), full-batch gradient descent on mean log loss */
export const LR1 = 0.5, EPOCHS1 = 60;
export const logloss = (p: number, y: number) => -(y * Math.log(Math.max(p, 1e-12)) + (1 - y) * Math.log(Math.max(1 - p, 1e-12)));
export const GD1 = (() => {
  let w = 0, b = 0; const out: { epoch: number; w: number; b: number; loss: number }[] = [];
  const L = () => GTRAIN.reduce((a, l) => a + logloss(sig(w * zg(l.gap) + b), l.y), 0) / GTRAIN.length;
  out.push({ epoch: 0, w, b, loss: L() });
  for (let e = 1; e <= EPOCHS1; e++) {
    let gw = 0, gb = 0;
    for (const l of GTRAIN) { const d = sig(w * zg(l.gap) + b) - l.y; gw += d * zg(l.gap); gb += d; }
    w -= (LR1 * gw) / GTRAIN.length; b -= (LR1 * gb) / GTRAIN.length;
    out.push({ epoch: e, w, b, loss: L() });
  }
  return out;
})();
export const FIN1 = GD1[EPOCHS1];
export const p1 = (gap: number, s = FIN1) => sig(s.w * zg(gap) + s.b);
/** gap at which p = 0.5 */
export const GAP50 = GS.mg - (FIN1.b / FIN1.w) * GS.sg;
/** per-listing loss with the trained model */
export const LOSSES = GTRAIN.map((l) => ({ id: l.id, gap: l.gap, y: l.y, p: p1(l.gap), loss: logloss(p1(l.gap), l.y) }));

/* thresholds → confusion on the training listings */
export const THRESH = [0.3, 0.5, 0.8] as const;
export const confusionAt = (th: number, ls: GL[] = GTRAIN, pf: (l: GL) => number = (l) => p1(l.gap)) => {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const l of ls) { const pr = pf(l) >= th ? 1 : 0; if (pr && l.y) tp++; else if (pr) fp++; else if (l.y) fn++; else tn++; }
  return { tp, fp, tn, fn, acc: (tp + tn) / ls.length, precision: tp + fp ? tp / (tp + fp) : 0, recall: tp + fn ? tp / (tp + fn) : 0 };
};
export const CONF = THRESH.map((t) => ({ t, ...confusionAt(t) }));

/* 2 features with an L2 penalty */
export const LAMBDA2 = 0.01;
export const FIT2 = (() => {
  let w = [0, 0], b = 0;
  for (let e = 1; e <= 800; e++) {
    let g = [0, 0], gb = 0;
    for (const l of GTRAIN) { const x = [zg(l.gap), zs(l.size)], d = sig(w[0] * x[0] + w[1] * x[1] + b) - l.y; g = [g[0] + d * x[0], g[1] + d * x[1]]; gb += d; }
    w = [w[0] - 0.5 * (g[0] / GTRAIN.length + LAMBDA2 * w[0]), w[1] - 0.5 * (g[1] / GTRAIN.length + LAMBDA2 * w[1])]; b -= (0.5 * gb) / GTRAIN.length;
  }
  const p = (gap: number, size: number) => sig(w[0] * zg(gap) + w[1] * zs(size) + b);
  const acc = (ls: GL[]) => ls.filter((l) => (p(l.gap, l.size) >= 0.5 ? 1 : 0) === l.y).length / ls.length;
  return { w, b, p, train: acc(GTRAIN), val: acc(GVAL), test: acc(GTEST) };
})();
export const ACC1 = {
  train: GTRAIN.filter((l) => (p1(l.gap) >= 0.5 ? 1 : 0) === l.y).length / GTRAIN.length,
  val: GVAL.filter((l) => (p1(l.gap) >= 0.5 ? 1 : 0) === l.y).length / GVAL.length,
  test: GTEST.filter((l) => (p1(l.gap) >= 0.5 ? 1 : 0) === l.y).length / GTEST.length,
};
/** odds ratio: multiplying factor on the odds for +1 percentage point of gap */
export const ODDS_PER_PCT = Math.exp(FIN1.w / GS.sg);

export const NEW_G = { gap: 4, size: 120 };
export const NEW_P = p1(NEW_G.gap);

/* ---------- extra movies: regularisation, softmax, log-loss shape, log-odds check ---------- */

/** training listings that a single gap threshold separates perfectly (the overlapping ones removed) */
export const SEP = GTRAIN.filter((l) => (l.gap < GAP50 ? l.y === 1 : l.y === 0));
/** L2 strength knob (λ = 1 / C); 0 = no penalty */
export const LAMS = [0, 0.01, 0.1, 1] as const;
const fitSep = (lam: number, epochs: number) => {
  let w = 0, b = 0; const hist: { epoch: number; w: number }[] = [];
  for (let e = 1; e <= epochs; e++) {
    let gw = 0, gb = 0;
    for (const l of SEP) { const d = sig(w * zg(l.gap) + b) - l.y; gw += d * zg(l.gap); gb += d; }
    w -= 0.5 * (gw / SEP.length + lam * w); b -= (0.5 * gb) / SEP.length;
    if ([10, 50, 200, 1000, 3000].includes(e)) hist.push({ epoch: e, w });
  }
  const loss = SEP.reduce((a, l) => a + logloss(sig(w * zg(l.gap) + b), l.y), 0) / SEP.length;
  return { lam, w, b, hist, loss, gap50: GS.mg - (b / w) * GS.sg };
};
export const PENFITS = LAMS.map((lam) => fitSep(lam, 3000));
export const pSep = (gap: number, f: { w: number; b: number }) => sig(f.w * zg(gap) + f.b);

/* three-class version: how quickly did the flat sell? 0 = under 5 weeks', '5 to 8 weeks', 'slower */
export const KCLS = ['under 5 weeks', '5 to 8 weeks', 'slower'] as const;
export const SOFTL = (() => {
  const r = rng(77);
  return GLIST.map((l) => {
    const noise = (r() + r() + r() - 1.5) * 14;
    const days = 30 + 2.6 * l.gap + noise;
    return { ...l, k: (days < 32 ? 0 : days < 56 ? 1 : 2) as 0 | 1 | 2 };
  });
})();
const SOFTTR = SOFTL.filter((l) => l.part === 'train');
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const SOFT = (() => {
  const W = [0, 0, 0], B0 = [0, 0, 0];
  for (let e = 0; e < 1500; e++) {
    const gW = [0, 0, 0], gB = [0, 0, 0];
    for (const l of SOFTTR) {
      const p = softmax(W.map((w, k) => w * zg(l.gap) + B0[k]));
      for (let k = 0; k < 3; k++) { const d = p[k] - (l.k === k ? 1 : 0); gW[k] += d * zg(l.gap); gB[k] += d; }
    }
    for (let k = 0; k < 3; k++) { W[k] -= (0.5 * gW[k]) / SOFTTR.length; B0[k] -= (0.5 * gB[k]) / SOFTTR.length; }
  }
  const scores = (gap: number) => W.map((w, k) => w * zg(gap) + B0[k]);
  const probs = (gap: number) => softmax(scores(gap));
  const acc = SOFTTR.filter((l) => probs(l.gap).indexOf(Math.max(...probs(l.gap))) === l.k).length / SOFTTR.length;
  return { W, B: B0, scores, probs, acc };
})();
export const SOFT_GAPS = [-2, 7, 16] as const;

/* log-odds check: bin all 24 listings by gap into 4 equal groups, compare the observed log-odds with the fitted line */
export const BINS = (() => {
  const s = [...GLIST].sort((a, b) => a.gap - b.gap), out: { gap: number; n: number; sold: number; logodds: number; fitted: number; rate: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const g = s.slice(i * 6, i * 6 + 6), sold = g.filter((l) => l.y).length, gap = g.reduce((a, l) => a + l.gap, 0) / g.length;
    out.push({ gap, n: g.length, sold, rate: sold / g.length, logodds: Math.log((sold + 0.5) / (g.length - sold + 0.5)), fitted: FIN1.w * zg(gap) + FIN1.b });
  }
  return out;
})();
