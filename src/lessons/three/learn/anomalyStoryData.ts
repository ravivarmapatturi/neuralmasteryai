/**
 * Data and exact computations for the anomaly detection story lesson (lc-anomaly-detection).
 *  - 200 card transactions, each described by two numbers: the hour of day it happened (0 to 24) and the amount (dollars).
 *    188 are ordinary (spending is a little larger later in the day). 12 were injected, of three kinds:
 *    3 GLOBAL outliers (huge amounts in the daytime), 3 CONTEXTUAL ones (a moderate amount that is normal at noon but not at
 *    3 a.m.) and 6 COLLECTIVE ones (a small tight cluster: each looks mild, together they are strange).
 *    The hidden kind is kept ONLY to score the detectors; no detector sees it.
 *  - Real z-score and IQR rules, Mahalanobis distance, Gaussian mixture density (EM), Isolation Forest (random trees),
 *    Local Outlier Factor, one-class SVM (SMO on the dual), a linear autoencoder (= PCA reconstruction error).
 *  - Thresholds, precision / recall, PR curves, average precision (PR-AUC) and ROC-AUC computed from the hidden labels.
 * Everything the lesson text quotes is computed here and templated into the lesson.
 */

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, v) => a + (v - m) ** 2, 0) / xs.length); };
const quantile = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b), p = (s.length - 1) * q, i = Math.floor(p); return s[i] + (s[Math.min(s.length - 1, i + 1)] - s[i]) * (p - i); };
const r1 = (v: number) => Math.round(v * 10) / 10;

export type P = [number, number];
export type Kind = 0 | 1 | 2 | 3;
export const KIND_NAME = ['normal', 'global outlier', 'contextual', 'collective'];
export const KIND_SHORT = ['normal', 'global', 'contextual', 'collective'];

/* ---------- the 200 transactions ---------- */
export type Tx = { id: number; hour: number; amount: number; kind: Kind; z: P };
const raw = (() => {
  const r = rng(11), out: { hour: number; amount: number; kind: Kind }[] = [];
  for (let i = 0; i < 188; i++) {
    let h = 14 + 3.6 * gauss(r);
    while (h < 6.5 || h > 23.4) h = 14 + 3.6 * gauss(r);
    const a = Math.max(6, 50 + 3.2 * (h - 14) + (r() < 0.14 ? 24 : 11) * gauss(r));
    out.push({ hour: r1(h), amount: Math.round(a), kind: 0 });
  }
  const odd: { hour: number; amount: number; kind: Kind }[] = [
    { hour: 12.4, amount: 205, kind: 1 }, { hour: 15.8, amount: 172, kind: 1 }, { hour: 17.1, amount: 148, kind: 1 },
    { hour: 2.6, amount: 70, kind: 2 }, { hour: 3.1, amount: 78, kind: 2 }, { hour: 3.9, amount: 64, kind: 2 },
    { hour: 20.8, amount: 104, kind: 3 }, { hour: 21.3, amount: 112, kind: 3 }, { hour: 21.6, amount: 99, kind: 3 },
    { hour: 22.0, amount: 108, kind: 3 }, { hour: 22.4, amount: 102, kind: 3 }, { hour: 22.9, amount: 110, kind: 3 },
  ];
  const all = [...out, ...odd];
  /* deterministic shuffle so ids are not ordered by kind */
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
})();
export const S = {
  mh: mean(raw.map((c) => c.hour)), sh: sd(raw.map((c) => c.hour)),
  ma: mean(raw.map((c) => c.amount)), sa: sd(raw.map((c) => c.amount)),
};
export const TX: Tx[] = raw.map((c, id) => ({ id, ...c, z: [(c.hour - S.mh) / S.sh, (c.amount - S.ma) / S.sa] as P }));
export const N = TX.length;
export const LABEL = TX.map((t) => (t.kind > 0 ? 1 : 0));
export const N_ANOM = LABEL.reduce<number>((a, b) => a + b, 0);
export const PREV = N_ANOM / N;
export const KIND_N = [0, 1, 2, 3].map((k) => TX.filter((t) => t.kind === k).length);
export const IDS_OF = (k: Kind) => TX.filter((t) => t.kind === k).map((t) => t.id);
export const YMAX = Math.ceil(Math.max(...TX.map((t) => t.amount)) / 20) * 20 + 20;
export const toZ = (hour: number, amount: number): P => [(hour - S.mh) / S.sh, (amount - S.ma) / S.sa];
export const toRaw = (z: P) => ({ hour: z[0] * S.sh + S.mh, amount: z[1] * S.sa + S.ma });
export const fmtHour = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.min(59, Math.round((h % 1) * 60))).padStart(2, '0')}`;
export const NORMAL_CENTRE = (() => {
  const nm = TX.filter((t) => t.kind === 0), c: P = [quantile(nm.map((t) => t.hour), 0.5), quantile(nm.map((t) => t.amount), 0.5)];
  const dd = (t: Tx) => (t.hour - c[0]) ** 2 / 9 + (t.amount - c[1]) ** 2 / 400;
  return nm.reduce((b, t) => (dd(t) < dd(b) ? t : b));
})();

/* ---------- scoring helpers ---------- */
export type Caught = { flag: number[]; byKind: number[]; fp: number; tp: number; precision: number; recall: number };
export function judge(flag: number[]): Caught {
  const byKind = [0, 1, 2, 3].map((k) => flag.filter((i) => TX[i].kind === k).length);
  const tp = flag.filter((i) => LABEL[i] === 1).length;
  return { flag, byKind, fp: flag.length - tp, tp, precision: flag.length ? tp / flag.length : 1, recall: tp / N_ANOM };
}
/** ids sorted from most to least anomalous (ties broken by id) */
export const rankIds = (score: number[]) => score.map((_, i) => i).sort((a, b) => score[b] - score[a] || a - b);
export const topM = (score: number[], m: number) => judge(rankIds(score).slice(0, m));
export type Curve = { r: number; p: number }[];
export function prCurve(score: number[]) {
  const order = rankIds(score), pts: Curve = [{ r: 0, p: 1 }];
  let tp = 0, ap = 0;
  order.forEach((i, n) => {
    if (LABEL[i]) { tp++; ap += tp / (n + 1) / N_ANOM; }
    pts.push({ r: tp / N_ANOM, p: tp / (n + 1) });
  });
  return { pts, ap };
}
export function rocAuc(score: number[]) {
  let wins = 0;
  const pos = score.filter((_, i) => LABEL[i]), neg = score.filter((_, i) => !LABEL[i]);
  for (const a of pos) for (const b of neg) wins += a > b ? 1 : a === b ? 0.5 : 0;
  return wins / (pos.length * neg.length);
}
export const BUDGET = N_ANOM;

/* ---------- 1. one-feature rules on the amount ---------- */
const amounts = TX.map((t) => t.amount), hours = TX.map((t) => t.hour);
const q1 = quantile(amounts, 0.25), q3 = quantile(amounts, 0.75), iqr = q3 - q1, med = quantile(amounts, 0.5);
export const Z_THR = 3;
export const RULE = {
  mean: S.ma, sd: S.sa, zHi: S.ma + Z_THR * S.sa, zLo: S.ma - Z_THR * S.sa,
  q1, q3, iqr, med, fenceHi: q3 + 1.5 * iqr, fenceLo: q1 - 1.5 * iqr,
  z: judge(TX.filter((t) => Math.abs(t.amount - S.ma) / S.sa > Z_THR).map((t) => t.id)),
  iqrRes: judge(TX.filter((t) => t.amount > q3 + 1.5 * iqr || t.amount < q1 - 1.5 * iqr).map((t) => t.id)),
  zScoreOf: (id: number) => (TX[id].amount - S.ma) / S.sa,
};
const hq1 = quantile(hours, 0.25), hq3 = quantile(hours, 0.75), hiqr = hq3 - hq1;
export const HOUR_RULE = {
  z: judge(TX.filter((t) => Math.abs(t.hour - S.mh) / S.sh > Z_THR).map((t) => t.id)),
  iqrRes: judge(TX.filter((t) => t.hour > hq3 + 1.5 * hiqr || t.hour < hq1 - 1.5 * hiqr).map((t) => t.id)),
  fenceLo: hq1 - 1.5 * hiqr,
};
export const AMOUNT_Z_SCORE = amounts.map((a) => Math.abs(a - S.ma) / S.sa);
export const AMOUNT_IQR_SCORE = amounts.map((a) => Math.abs(a - med) / iqr);

/* ---------- 2. Mahalanobis vs Euclidean ---------- */
export type Cov = [number, number, number];
const covOf = (pts: P[], mu: P): Cov => {
  let a = 0, b = 0, c = 0;
  for (const p of pts) { const dx = p[0] - mu[0], dy = p[1] - mu[1]; a += dx * dx; b += dx * dy; c += dy * dy; }
  return [a / pts.length, b / pts.length, c / pts.length];
};
const RAW_PTS: P[] = TX.map((t) => [t.hour, t.amount] as P);
const MU: P = [mean(hours), mean(amounts)];
const COV = covOf(RAW_PTS, MU);
const DET = COV[0] * COV[2] - COV[1] ** 2;
const md2 = (p: P, mu: P = MU, c: Cov = COV) => {
  const dx = p[0] - mu[0], dy = p[1] - mu[1], d = c[0] * c[2] - c[1] ** 2;
  return (c[2] * dx * dx - 2 * c[1] * dx * dy + c[0] * dy * dy) / d;
};
export const CORR = COV[1] / Math.sqrt(COV[0] * COV[2]);
const MD = RAW_PTS.map((p) => Math.sqrt(md2(p)));
const EUC = TX.map((t) => Math.hypot(t.z[0], t.z[1]));
export const MAH_THR = Math.sqrt(-2 * Math.log(0.01)); // chi-square, 2 degrees of freedom, 99%: d^2 = -2 ln 0.01
const mahFlag = judge(TX.filter((t) => MD[t.id] > MAH_THR).map((t) => t.id));
function ellipseOf(mu: P, c: Cov, k: number, n = 80): P[] {
  const tr = c[0] + c[2], dt = c[0] * c[2] - c[1] ** 2, disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - dt));
  const l1 = tr / 2 + disc, l2 = tr / 2 - disc;
  const th = Math.abs(c[1]) < 1e-12 ? (c[0] >= c[2] ? 0 : Math.PI / 2) : Math.atan2(l1 - c[0], c[1]);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / n, u = k * Math.sqrt(l1) * Math.cos(a), v = k * Math.sqrt(Math.max(l2, 0)) * Math.sin(a);
    return [mu[0] + u * Math.cos(th) - v * Math.sin(th), mu[1] + u * Math.sin(th) + v * Math.cos(th)] as P;
  });
}
export const MAH = {
  mu: MU, cov: COV, det: DET, corr: CORR, d: MD, thr: MAH_THR, res: mahFlag,
  euclid: EUC, euclidRes: topM(EUC, mahFlag.flag.length),
  /** the ellipse of constant Mahalanobis distance k, in raw (hour, amount) units */
  ellipse: (k: number, n = 80): P[] => ellipseOf(MU, COV, k, n),
};
/** a contour of constant Euclidean distance in the scaled space, drawn in raw units (an axis-aligned ellipse) */
export const euclidContour = (rad: number, n = 80): P[] => Array.from({ length: n + 1 }, (_, i) => {
  const a = (2 * Math.PI * i) / n;
  return [S.mh + rad * S.sh * Math.cos(a), S.ma + rad * S.sa * Math.sin(a)] as P;
});
export const EUC_RADIUS = (() => { const s = [...EUC].sort((a, b) => b - a), m = mahFlag.flag.length; return (s[m - 1] + s[m]) / 2; })();
export const CTX_FOCUS = TX.find((t) => t.kind === 2)!;
export const FOCUS_COMPARE = {
  id: CTX_FOCUS.id, euclid: EUC[CTX_FOCUS.id], euclidRank: rankIds(EUC).indexOf(CTX_FOCUS.id) + 1,
  mahal: MD[CTX_FOCUS.id], mahalRank: rankIds(MD).indexOf(CTX_FOCUS.id) + 1,
  expectedAmount: MU[1] + (COV[1] / COV[0]) * (CTX_FOCUS.hour - MU[0]),
};

/* ---------- 3. Gaussian mixture density (EM, full covariance) ---------- */
export type Comp = { w: number; mu: P; cov: Cov };
const logN = (p: P, c: Comp) => {
  const dx = p[0] - c.mu[0], dy = p[1] - c.mu[1], d = c.cov[0] * c.cov[2] - c.cov[1] ** 2;
  return -Math.log(2 * Math.PI) - 0.5 * Math.log(d) - 0.5 * ((c.cov[2] * dx * dx - 2 * c.cov[1] * dx * dy + c.cov[0] * dy * dy) / d);
};
const lse = (xs: number[]) => { const m = Math.max(...xs); return m + Math.log(xs.reduce((s, x) => s + Math.exp(x - m), 0)); };
const mixLog = (p: P, cs: Comp[]) => lse(cs.map((c) => Math.log(c.w) + logN(p, c)));
function fitGmm(pts: P[], k: number, seed: number): { comps: Comp[]; ll: number } {
  const r = rng(seed), n = pts.length;
  let comps: Comp[] = Array.from({ length: k }, () => ({ w: 1 / k, mu: [...pts[Math.floor(r() * n)]] as P, cov: [1, 0, 1] as Cov }));
  let ll = -Infinity;
  for (let it = 0; it < 300; it++) {
    const resp = pts.map((p) => { const l = comps.map((c) => Math.log(c.w) + logN(p, c)), t = lse(l); return l.map((x) => Math.exp(x - t)); });
    const nl = pts.reduce((s, p) => s + mixLog(p, comps), 0);
    const nk = comps.map((_, j) => resp.reduce((s, q) => s + q[j], 0));
    comps = comps.map((_, j) => {
      const mu: P = [resp.reduce((s, q, i) => s + q[j] * pts[i][0], 0) / nk[j], resp.reduce((s, q, i) => s + q[j] * pts[i][1], 0) / nk[j]];
      let a = 0, b = 0, c = 0;
      pts.forEach((p, i) => { const dx = p[0] - mu[0], dy = p[1] - mu[1], q = resp[i][j]; a += q * dx * dx; b += q * dx * dy; c += q * dy * dy; });
      return { w: nk[j] / n, mu, cov: [a / nk[j] + 1e-3, b / nk[j], c / nk[j] + 1e-3] as Cov };
    });
    if (Math.abs(nl - ll) < 1e-7) { ll = nl; break; }
    ll = nl;
  }
  return { comps, ll: pts.reduce((s, p) => s + mixLog(p, comps), 0) };
}
const Z_PTS = TX.map((t) => t.z);
export type GmmFit = { k: number; comps: Comp[]; ll: number; bic: number; ld: number[]; score: number[]; thr: number; res: Caught };
export const GMMS: GmmFit[] = [1, 2, 3].map((k) => {
  let best = fitGmm(Z_PTS, k, 100);
  for (let s = 1; s < 30; s++) { const f = fitGmm(Z_PTS, k, 100 + s); if (f.ll > best.ll) best = f; }
  const np = (k - 1) + 5 * k, ld = Z_PTS.map((p) => mixLog(p, best.comps)), score = ld.map((v) => -v);
  const m = Math.round(0.06 * N), sorted = [...ld].sort((a, b) => a - b);
  const thr = (sorted[m - 1] + sorted[m]) / 2;
  return { k, comps: best.comps, ll: best.ll, bic: -2 * best.ll + np * Math.log(N), ld, score, thr, res: judge(TX.filter((t) => ld[t.id] < thr).map((t) => t.id)) };
});
export const GMM_BEST = GMMS.reduce((b, g) => (g.bic < b.bic ? g : b));
export const gmmLogDensityRaw = (g: GmmFit, hour: number, amount: number) => mixLog(toZ(hour, amount), g.comps);
export const gmmPeak = (g: GmmFit) => Math.max(...g.ld);
/** a component's ellipse (k standard deviations) in raw units */
export const gmmEllipse = (c: Comp, k: number): P[] => ellipseOf(c.mu, c.cov, k).map((q) => { const r = toRaw(q); return [r.hour, r.amount] as P; });

/* ---------- 4. Isolation Forest ---------- */
const HARM = 0.5772156649;
export const cFn = (n: number) => (n > 2 ? 2 * (Math.log(n - 1) + HARM) - (2 * (n - 1)) / n : n === 2 ? 1 : 0);
export const N_TREES = 100, PSI = 64;
type Cell = [number, number, number, number];
type INode = { cell: Cell; idx: number[]; depth: number; feat?: 0 | 1; v?: number; lo?: INode; hi?: INode };
function buildTree(idx: number[], depth: number, limit: number, cell: Cell, r: () => number): INode {
  const node: INode = { cell, idx, depth };
  if (depth >= limit || idx.length <= 1) return node;
  const feats = ([0, 1] as const).filter((f) => { const vs = idx.map((i) => RAW_PTS[i][f]); return Math.max(...vs) > Math.min(...vs); });
  if (!feats.length) return node;
  const feat = feats[Math.floor(r() * feats.length)], vs = idx.map((i) => RAW_PTS[i][feat]);
  const lo = Math.min(...vs), hi = Math.max(...vs), v = lo + r() * (hi - lo);
  node.feat = feat; node.v = v;
  const cl: Cell = feat === 0 ? [cell[0], v, cell[2], cell[3]] : [cell[0], cell[1], cell[2], v];
  const ch: Cell = feat === 0 ? [v, cell[1], cell[2], cell[3]] : [cell[0], cell[1], v, cell[3]];
  node.lo = buildTree(idx.filter((i) => RAW_PTS[i][feat] < v), depth + 1, limit, cl, r);
  node.hi = buildTree(idx.filter((i) => RAW_PTS[i][feat] >= v), depth + 1, limit, ch, r);
  return node;
}
export type Cut = { feat: 0 | 1; v: number; cell: Cell; keep: 'lo' | 'hi'; left: number };
function pathOf(root: INode, p: P) {
  let n = root; const cuts: Cut[] = [];
  while (n.feat !== undefined && n.lo && n.hi) {
    const keep = p[n.feat] < n.v! ? 'lo' : 'hi', child = keep === 'lo' ? n.lo : n.hi;
    cuts.push({ feat: n.feat, v: n.v!, cell: n.cell, keep, left: child.idx.length });
    n = child;
  }
  return { cuts, leaf: n, h: n.depth + cFn(n.idx.length) };
}
const LIMIT = Math.ceil(Math.log2(PSI));
const forest = (() => {
  const r = rng(2024), trees: { root: INode; sample: number[] }[] = [];
  for (let t = 0; t < N_TREES; t++) {
    const pool = Array.from({ length: N }, (_, i) => i);
    for (let i = 0; i < PSI; i++) { const j = i + Math.floor(r() * (N - i)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const sample = pool.slice(0, PSI).sort((a, b) => a - b);
    trees.push({ root: buildTree(sample, 0, LIMIT, [0, 24, 0, YMAX], r), sample });
  }
  return trees;
})();
const H = forest.map((t) => RAW_PTS.map((p) => pathOf(t.root, p).h)); // [tree][point]
const AVG_H = RAW_PTS.map((_, i) => mean(H.map((row) => row[i])));
const C_PSI = cFn(PSI);
const IF_SCORE = AVG_H.map((h) => 2 ** (-h / C_PSI));
const DEMO_ODD = IDS_OF(1)[0], DEMO_NORMAL = NORMAL_CENTRE.id;
const demoTree = (() => {
  const cand = forest.map((_, k) => k).filter((k) => forest[k].sample.includes(DEMO_ODD) && forest[k].sample.includes(DEMO_NORMAL));
  const pool = cand.length ? cand : forest.map((_, k) => k);
  const dev = (k: number) => Math.abs(H[k][DEMO_ODD] - AVG_H[DEMO_ODD]) + Math.abs(H[k][DEMO_NORMAL] - AVG_H[DEMO_NORMAL]);
  return pool.reduce((b, k) => (dev(k) < dev(b) ? k : b));
})();
const mkPath = (id: number) => { const p = pathOf(forest[demoTree].root, RAW_PTS[id]); return { id, cuts: p.cuts, leafSize: p.leaf.idx.length, depth: p.leaf.depth, h: p.h }; };
export const ISO = {
  nTrees: N_TREES, psi: PSI, cPsi: C_PSI, limit: LIMIT,
  avgH: AVG_H, score: IF_SCORE, res: topM(IF_SCORE, BUDGET),
  demoSample: forest[demoTree].sample, demoTreeIndex: demoTree,
  odd: mkPath(DEMO_ODD), normal: mkPath(DEMO_NORMAL),
  oddH: H.map((row) => row[DEMO_ODD]), normalH: H.map((row) => row[DEMO_NORMAL]),
  avgByKind: [0, 1, 2, 3].map((k) => mean(TX.filter((t) => t.kind === k).map((t) => AVG_H[t.id]))),
  scoreByKind: [0, 1, 2, 3].map((k) => mean(TX.filter((t) => t.kind === k).map((t) => IF_SCORE[t.id]))),
  hist: (arr: number[], bins = 12): number[] => { const out: number[] = Array(bins).fill(0); arr.forEach((h) => { out[Math.min(bins - 1, Math.floor(h))]++; }); return out; },
};
export const ISO_ODD_ID = DEMO_ODD, ISO_NORMAL_ID = DEMO_NORMAL;

/* ---------- 5. Local Outlier Factor ---------- */
export type LofRes = { k: number; kdist: number[]; lrd: number[]; lof: number[]; nbrs: number[][] };
const zd = (a: number, b: number) => Math.hypot(TX[a].z[0] - TX[b].z[0], TX[a].z[1] - TX[b].z[1]);
export function lofRun(k: number): LofRes {
  const ids = TX.map((t) => t.id);
  const nbrs = ids.map((i) => ids.filter((j) => j !== i).sort((a, b) => zd(i, a) - zd(i, b) || a - b).slice(0, k));
  const kdist = nbrs.map((nb, i) => zd(i, nb[k - 1]));
  const lrd = nbrs.map((nb, i) => 1 / mean(nb.map((o) => Math.max(kdist[o], zd(i, o)))));
  const lof = nbrs.map((nb, i) => mean(nb.map((o) => lrd[o])) / lrd[i]);
  return { k, kdist, lrd, lof, nbrs };
}
export const LOF_K = 10;
export const LOF = lofRun(LOF_K);
export const LOF_BY_K = [3, 5, 10, 20].map((k) => { const r = lofRun(k); return { k, res: topM(r.lof, BUDGET), ap: prCurve(r.lof).ap }; });
/** two points whose k-th neighbour is about equally far, one beside a dense crowd (high LOF) and one in a sparse region (LOF near 1) */
export const LOF_DEMO = (() => {
  const ids = TX.map((t) => t.id), normalIds = TX.filter((t) => t.kind === 0).map((t) => t.id);
  const sparseC = normalIds.filter((i) => LOF.lof[i] < 1.3 && LOF.lof[i] > 0.8);
  const sparse = sparseC.reduce((b, i) => (LOF.kdist[i] > LOF.kdist[b] ? i : b));
  const denseC = ids.filter((i) => LOF.lof[i] > 1.4 && i !== sparse && TX[i].kind !== 3);
  const dense = (denseC.length ? denseC : ids.filter((i) => i !== sparse)).reduce((b, i) => (Math.abs(LOF.kdist[i] - LOF.kdist[sparse]) < Math.abs(LOF.kdist[b] - LOF.kdist[sparse]) ? i : b));
  const detail = (i: number) => {
    const nb = LOF.nbrs[i], reach = nb.map((o) => Math.max(LOF.kdist[o], zd(i, o)));
    return { id: i, nb, d: nb.map((o) => zd(i, o)), reach, meanReach: mean(reach), lrd: LOF.lrd[i], nbLrd: mean(nb.map((o) => LOF.lrd[o])), lof: LOF.lof[i], kdist: LOF.kdist[i] };
  };
  return { dense: detail(dense), sparse: detail(sparse) };
})();

/* ---------- 6. One-class SVM (RBF, SMO on the dual) and a linear autoencoder ---------- */
export const OC_NU = 0.06, OC_GAMMA = 0.5;
const rbf = (a: P, b: P) => Math.exp(-OC_GAMMA * ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2));
const OC = (() => {
  const n = N, C = 1 / (OC_NU * n), K = Z_PTS.map((a) => Z_PTS.map((b) => rbf(a, b)));
  const alpha: number[] = Array(n).fill(0);
  let rem = 1;
  for (let i = 0; i < n && rem > 1e-12; i++) { alpha[i] = Math.min(C, rem); rem -= alpha[i]; }
  const G = alpha.map((_, i) => K[i].reduce((s, v, j) => s + v * alpha[j], 0));
  let iters = 0;
  for (; iters < 20000; iters++) {
    let bi = -1, bj = -1;
    for (let i = 0; i < n; i++) {
      if (alpha[i] < C - 1e-12 && (bi < 0 || G[i] < G[bi])) bi = i;
      if (alpha[i] > 1e-12 && (bj < 0 || G[i] > G[bj])) bj = i;
    }
    if (bi < 0 || bj < 0 || G[bj] - G[bi] < 1e-7) break;
    const eta = K[bi][bi] + K[bj][bj] - 2 * K[bi][bj], d = Math.min((G[bj] - G[bi]) / Math.max(eta, 1e-12), alpha[bj], C - alpha[bi]);
    alpha[bi] += d; alpha[bj] -= d;
    for (let t = 0; t < n; t++) G[t] += d * (K[t][bi] - K[t][bj]);
  }
  const free = alpha.map((a, i) => (a > 1e-9 && a < C - 1e-9 ? G[i] : null)).filter((v): v is number => v !== null);
  const rho = free.length ? mean(free) : (Math.max(...G.filter((_, i) => alpha[i] > 1e-9)) + Math.min(...G.filter((_, i) => alpha[i] < C - 1e-9))) / 2;
  const sv = alpha.map((a, i) => (a > 1e-9 ? i : -1)).filter((i) => i >= 0);
  const g = (p: P) => sv.reduce((s, i) => s + alpha[i] * rbf(Z_PTS[i], p), 0);
  return { alpha, rho, sv, g, iters, C };
})();
const OC_SCORE = Z_PTS.map((p) => OC.rho - OC.g(p));
export const OCSVM = {
  nu: OC_NU, gamma: OC_GAMMA, rho: OC.rho, nSv: OC.sv.length, iters: OC.iters, score: OC_SCORE,
  res: judge(TX.filter((t) => OC_SCORE[t.id] > 0).map((t) => t.id)),
  top: topM(OC_SCORE, BUDGET),
  /** the decision value at any raw (hour, amount): negative inside the learned region */
  decisionRaw: (hour: number, amount: number) => OC.rho - OC.g(toZ(hour, amount)),
};
const ZC = covOf(Z_PTS, [0, 0]);
const AE = (() => {
  const tr = ZC[0] + ZC[2], dt = ZC[0] * ZC[2] - ZC[1] ** 2, disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - dt)), l1 = tr / 2 + disc, l2 = tr / 2 - disc;
  const th = Math.atan2(l1 - ZC[0], ZC[1]), v: P = [Math.cos(th), Math.sin(th)];
  const proj = Z_PTS.map((p) => p[0] * v[0] + p[1] * v[1]);
  const rec = Z_PTS.map((_, i) => [proj[i] * v[0], proj[i] * v[1]] as P);
  const err = Z_PTS.map((p, i) => (p[0] - rec[i][0]) ** 2 + (p[1] - rec[i][1]) ** 2);
  return { v, explained: l1 / (l1 + l2), rec, err, proj };
})();
export const AUTOENC = {
  explained: AE.explained, dir: AE.v, err: AE.err, rec: AE.rec.map((z) => toRaw(z)), res: topM(AE.err, BUDGET),
  errByKind: [0, 1, 2, 3].map((k) => mean(TX.filter((t) => t.kind === k).map((t) => AE.err[t.id]))),
  line: (): P[] => [-4, 4].map((s) => { const r = toRaw([AE.v[0] * s, AE.v[1] * s]); return [r.hour, r.amount] as P; }),
};

/* ---------- all detectors, one table ---------- */
export type MethodKey = 'z' | 'iqr' | 'euclid' | 'mahal' | 'gmm' | 'iforest' | 'lof' | 'ocsvm' | 'ae';
export const METHOD_KEYS: MethodKey[] = ['z', 'iqr', 'euclid', 'mahal', 'gmm', 'iforest', 'lof', 'ocsvm', 'ae'];
export const METHOD_NAME: Record<MethodKey, string> = {
  z: 'z-score (amount)', iqr: 'IQR (amount)', euclid: 'Euclidean', mahal: 'Mahalanobis', gmm: 'Gaussian mixture', iforest: 'Isolation Forest', lof: 'LOF', ocsvm: 'one-class SVM', ae: 'autoencoder',
};
export const SCORES: Record<MethodKey, number[]> = {
  z: AMOUNT_Z_SCORE, iqr: AMOUNT_IQR_SCORE, euclid: EUC, mahal: MD, gmm: GMM_BEST.score, iforest: IF_SCORE, lof: LOF.lof, ocsvm: OC_SCORE, ae: AE.err,
};
export const PR = Object.fromEntries(METHOD_KEYS.map((m) => [m, prCurve(SCORES[m])])) as Record<MethodKey, ReturnType<typeof prCurve>>;
export const AUC = Object.fromEntries(METHOD_KEYS.map((m) => [m, rocAuc(SCORES[m])])) as Record<MethodKey, number>;
export const AP = Object.fromEntries(METHOD_KEYS.map((m) => [m, PR[m].ap])) as Record<MethodKey, number>;
export const BUDGETS = [6, 12, 18];
export const byBudget = (m: MethodKey, budget: number) => topM(SCORES[m], budget);

/* ---------- the contamination knob (Isolation Forest) and accuracy under imbalance ---------- */
export const KNOB = [0.02, 0.04, 0.06, 0.08, 0.12, 0.2];
export const knobAt = (c: number) => {
  const m = Math.round(c * N), res = topM(IF_SCORE, m), fn = N_ANOM - res.tp, tn = N - N_ANOM - res.fp;
  const f1 = res.precision + res.recall > 0 ? (2 * res.precision * res.recall) / (res.precision + res.recall) : 0;
  return { c, m, ...res, fn, tn, f1, accuracy: (res.tp + tn) / N, thr: IF_SCORE[rankIds(IF_SCORE)[m - 1]] };
};
export const KNOBS = KNOB.map(knobAt);
export const ALWAYS_NORMAL = { accuracy: (N - N_ANOM) / N, recall: 0, precision: 0 };
export const EVAL_AT = knobAt(PREV);
