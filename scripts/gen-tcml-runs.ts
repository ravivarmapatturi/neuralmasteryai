// Generates src/lessons/three/learn/tcmlRuns.json (every seeded run of the classical-model training lesson). Run: node scripts/gen-tcml-runs.ts
// World: 600 customers x 10 months of a made-up tabular table (6 features, about 10% positives). Customers split 360 train / 120 validation / 120 test.
// Each customer has a hidden effect that no feature measures directly, but one customer-constant feature (fp) is a fingerprint, so a random row split lets a model memorise it.
// Models: a majority-rate baseline, a logistic regression (standardised on the fit rows), and a gradient-boosted tree ensemble written below (logistic loss, 32-bin histograms,
// row subsample 0.8, 5 of 6 features per tree, early stopping on a held-out set of customers).
import { writeFileSync } from 'node:fs';

function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const rd = (v: number, d = 4) => Number(v.toFixed(d));
function shuffle<T>(a: T[], u: () => number): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); };
const sig = (z: number) => 1 / (1 + Math.exp(-z));

/* ---------------- the table ---------------- */
const NC = 600, NM = 10, F = 6;
const FEATS = ['fp', 'tenure', 'f1', 'f2', 'amt', 'noise'];
type Row = { x: number[]; y: number; c: number; m: number };
const world = rng(2024);
const rows: Row[] = [];
for (let c = 0; c < NC; c++) {
  const fp = world(), ten = gauss(world), eff = gauss(world) * 1.6;
  for (let m = 1; m <= NM; m++) {
    const f1 = gauss(world), f2 = gauss(world) + 0.12 * m, amt = 40 + 12 * gauss(world) + 2 * m, noise = gauss(world);
    const z = -3.4 + eff + 0.9 * f1 + 0.5 * (f2 - 0.6) + 0.9 * f1 * (f2 > 0.6 ? 1 : 0) + 0.9 * (amt > 58 ? 1 : 0) + 0.2 * ten;
    rows.push({ x: [fp, ten, f1, f2, amt, noise], y: world() < sig(z) ? 1 : 0, c, m });
  }
}
const ids = shuffle(Array.from({ length: NC }, (_, i) => i), rng(77));
const TR_C = new Set(ids.slice(0, 360)), VA_C = new Set(ids.slice(360, 480)), TE_C = new Set(ids.slice(480));
const sel = (s: Set<number>) => rows.filter((r) => s.has(r.c));
const TRAIN = sel(TR_C), VAL = sel(VA_C), TEST = sel(TE_C);
const DEV = [...TRAIN, ...VAL];
const rate = (a: Row[]) => mean(a.map((r) => r.y));

/* ---------------- metrics ---------------- */
function auc(p: number[], y: number[]) {
  const idx = p.map((_, i) => i).sort((a, b) => p[a] - p[b]);
  const rk = Array(p.length).fill(0);
  for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && p[idx[j + 1]] === p[idx[i]]) j++; const r = (i + j) / 2 + 1; for (let k = i; k <= j; k++) rk[idx[k]] = r; i = j + 1; }
  const np = y.reduce((s, v) => s + v, 0), nn = y.length - np;
  let sr = 0; y.forEach((v, i) => { if (v === 1) sr += rk[i]; });
  return (sr - (np * (np + 1)) / 2) / (np * nn);
}
const ll = (p: number[], y: number[]) => mean(p.map((q, i) => { const c = Math.min(1 - 1e-12, Math.max(1e-12, q)); return -(y[i] * Math.log(c) + (1 - y[i]) * Math.log(1 - c)); }));
function prf(p: number[], y: number[], th: number) {
  let tp = 0, fp = 0, fn = 0;
  p.forEach((q, i) => { const pr = q > th; if (pr && y[i] === 1) tp++; else if (pr) fp++; else if (y[i] === 1) fn++; });
  const prec = tp + fp ? tp / (tp + fp) : 0, rec = tp + fn ? tp / (tp + fn) : 0;
  return { prec, rec, f1: prec + rec ? (2 * prec * rec) / (prec + rec) : 0, flagged: tp + fp };
}

/* ---------------- gradient-boosted trees ---------------- */
type Node = { f: number; thr: number; l: number; r: number; v: number }; // f = -1 for a leaf
type Cfg = { lr: number; depth: number; lambda: number; minLeaf: number };
const NB = 32, SUB = 0.8, NCOL = 5;
type Model = { base: number; trees: Node[][] };
function binEdges(a: Row[]): number[][] {
  return Array.from({ length: F }, (_, j) => { const v = a.map((r) => r.x[j]).sort((p, q) => p - q); const e: number[] = []; for (let b = 1; b < NB; b++) e.push(v[Math.floor((b * v.length) / NB)]); return e; });
}
const binOf = (e: number[], v: number) => { let b = 0; while (b < e.length && v > e[b]) b++; return b; }; // bin b holds v <= e[b]
function growTree(bx: number[][], g: number[], h: number[], idx: number[], cols: number[], edges: number[][], cfg: Cfg): Node[] {
  const nodes: Node[] = [];
  const build = (ix: number[], d: number): number => {
    let G = 0, H = 0; for (const i of ix) { G += g[i]; H += h[i]; }
    const me = nodes.length; nodes.push({ f: -1, thr: 0, l: -1, r: -1, v: (-G / (H + cfg.lambda)) * cfg.lr });
    if (d >= cfg.depth || ix.length < 2 * cfg.minLeaf) return me;
    let best = 0, bf = -1, bb = -1;
    for (const f of cols) {
      const hg = Array(NB).fill(0), hh = Array(NB).fill(0), hn = Array(NB).fill(0);
      for (const i of ix) { const b = bx[i][f]; hg[b] += g[i]; hh[b] += h[i]; hn[b]++; }
      let gl = 0, hl = 0, nl = 0;
      for (let b = 0; b < NB - 1; b++) {
        gl += hg[b]; hl += hh[b]; nl += hn[b];
        if (nl < cfg.minLeaf || ix.length - nl < cfg.minLeaf) continue;
        const gain = (gl * gl) / (hl + cfg.lambda) + ((G - gl) ** 2) / (H - hl + cfg.lambda) - (G * G) / (H + cfg.lambda);
        if (gain > best + 1e-12) { best = gain; bf = f; bb = b; }
      }
    }
    if (bf < 0) return me;
    const L = ix.filter((i) => bx[i][bf] <= bb), Rr = ix.filter((i) => bx[i][bf] > bb);
    nodes[me].f = bf; nodes[me].thr = edges[bf][bb];
    nodes[me].l = build(L, d + 1); nodes[me].r = build(Rr, d + 1);
    return me;
  };
  build(idx, 0);
  return nodes;
}
const walk = (t: Node[], x: number[]) => { let n = 0; while (t[n].f >= 0) n = x[t[n].f] <= t[n].thr ? t[n].l : t[n].r; return t[n].v; };
const rawAt = (m: Model, x: number[], k = m.trees.length) => { let z = m.base; for (let i = 0; i < k; i++) z += walk(m.trees[i], x); return z; };
const predict = (m: Model, a: Row[], k = m.trees.length) => a.map((r) => sig(rawAt(m, r.x, k)));
type Fit = { model: Model; best: number; stopped: number; trainCurve: number[]; valCurve: number[] };
/** fit on `fitRows`; if `es` is given track its log loss and stop after `patience` rounds without a new best (noStop keeps going to maxRounds but still records the best). wPos weights positives. */
function fitGbm(cfg: Cfg, fitRows: Row[], es: Row[] | null, seed: number, o: { maxRounds?: number; patience?: number; noStop?: boolean; wPos?: number; fixed?: number } = {}): Fit {
  const maxR = o.fixed ?? o.maxRounds ?? 300, pat = o.patience ?? 20, wp = o.wPos ?? 1, u = rng(seed);
  const edges = binEdges(fitRows), bx = fitRows.map((r) => r.x.map((v, j) => binOf(edges[j], v)));
  const w = fitRows.map((r) => (r.y === 1 ? wp : 1)), sw = w.reduce((s, v) => s + v, 0);
  const p0 = fitRows.reduce((s, r, i) => s + r.y * w[i], 0) / sw;
  const model: Model = { base: Math.log(p0 / (1 - p0)), trees: [] };
  const z = fitRows.map(() => model.base), ze = es ? es.map(() => model.base) : [];
  const trainCurve: number[] = [], valCurve: number[] = [];
  const yTr = fitRows.map((r) => r.y), yEs = es ? es.map((r) => r.y) : [];
  let best = 0, bestV = Infinity, stopped = maxR;
  for (let k = 1; k <= maxR; k++) {
    const g = z.map((q, i) => (sig(q) - yTr[i]) * w[i]), h = z.map((q, i) => sig(q) * (1 - sig(q)) * w[i]);
    const idx = fitRows.map((_, i) => i).filter(() => u() < SUB);
    const cols = shuffle([0, 1, 2, 3, 4, 5], u).slice(0, NCOL).sort((a, b) => a - b);
    const tree = growTree(bx, g, h, idx, cols, edges, cfg);
    model.trees.push(tree);
    fitRows.forEach((r, i) => { z[i] += walk(tree, r.x); });
    trainCurve.push(ll(z.map(sig), yTr));
    if (es) {
      es.forEach((r, i) => { ze[i] += walk(tree, r.x); });
      const v = ll(ze.map(sig), yEs); valCurve.push(v);
      if (v < bestV - 1e-9) { bestV = v; best = k; }
      if (k - best >= pat && stopped === maxR) { stopped = k; if (!o.noStop) break; }
    }
  }
  if (es && o.fixed === undefined) model.trees = model.trees.slice(0, best);
  return { model, best: es ? best : maxR, stopped, trainCurve, valCurve };
}
const BASE: Cfg = { lr: 0.1, depth: 3, lambda: 1, minLeaf: 10 };
const SPL: Cfg = { lr: 0.1, depth: 5, lambda: 1, minLeaf: 4 }; // a flexible model, for the split comparison only

/* ---------------- logistic regression (standardised on the fit rows) ---------------- */
function fitLr(fitRows: Row[], statRows: Row[] = fitRows, l2 = 0.01) {
  const mu = Array.from({ length: F }, (_, j) => mean(statRows.map((r) => r.x[j]))), sg = Array.from({ length: F }, (_, j) => sd(statRows.map((r) => r.x[j])));
  const Z = (r: Row) => r.x.map((v, j) => (v - mu[j]) / sg[j]);
  const Xs = fitRows.map(Z); let w = Array(F).fill(0), b = Math.log(rate(fitRows) / (1 - rate(fitRows)));
  for (let it = 0; it < 400; it++) {
    const gw = Array(F).fill(0); let gb = 0;
    Xs.forEach((x, i) => { const e = sig(b + x.reduce((s, v, j) => s + v * w[j], 0)) - fitRows[i].y; gb += e; x.forEach((v, j) => { gw[j] += e * v; }); });
    w = w.map((v, j) => v - 0.3 * (gw[j] / Xs.length + l2 * v)); b -= 0.3 * (gb / Xs.length);
  }
  return { mu, sg, w, b, predict: (a: Row[]) => a.map((r) => sig(b + Z(r).reduce((s, v, j) => s + v * w[j], 0))) };
}

/* ================= 1. split strategy ================= */
const futureTest = TEST.filter((r) => r.m >= 8);
const SEEDS_S = 10;
const splitRes: Record<string, { val: number[]; test: number[] }> = { random: { val: [], test: [] }, group: { val: [], test: [] }, time: { val: [], test: [] } };
for (const kind of ['random', 'group', 'time']) {
  const reps = kind === 'time' ? 1 : SEEDS_S;
  for (let s = 0; s < reps; s++) {
    let tr: Row[], va: Row[];
    if (kind === 'random') { const u = rng(100 + s), o = shuffle([...DEV], u), k = Math.floor(o.length * 0.75); tr = o.slice(0, k); va = o.slice(k); }
    else if (kind === 'group') { const u = rng(200 + s), cs = shuffle([...new Set(DEV.map((r) => r.c))], u), k = Math.floor(cs.length * 0.75), t = new Set(cs.slice(0, k)); tr = DEV.filter((r) => t.has(r.c)); va = DEV.filter((r) => !t.has(r.c)); }
    else { tr = DEV.filter((r) => r.m <= 7); va = DEV.filter((r) => r.m >= 8); }
    const f = fitGbm(SPL, tr, null, 300 + s, { fixed: 150 });
    splitRes[kind].val.push(auc(predict(f.model, va), va.map((r) => r.y)));
    splitRes[kind].test.push(auc(predict(f.model, futureTest), futureTest.map((r) => r.y)));
  }
}
const split = Object.fromEntries(Object.entries(splitRes).map(([k, v]) => [k, { n: v.val.length, val: rd(mean(v.val)), test: rd(mean(v.test)), gap: rd(mean(v.val) - mean(v.test)) }]));

/* ================= 2. scaler fitted on train only or on everything (time split on DEV) ================= */
const trT = DEV.filter((r) => r.m <= 7), vaT = DEV.filter((r) => r.m >= 8);
const col = (a: Row[], j: number) => a.map((r) => r.x[j]);
const sc = { amtTrain: { mean: rd(mean(col(trT, 4)), 3), sd: rd(sd(col(trT, 4)), 3) }, amtAll: { mean: rd(mean(col(DEV, 4)), 3), sd: rd(sd(col(DEV, 4)), 3) }, nTrain: trT.length, nAll: DEV.length };
const zTr = col(vaT, 4).map((v) => (v - mean(col(trT, 4))) / sd(col(trT, 4))), zAll = col(vaT, 4).map((v) => (v - mean(col(DEV, 4))) / sd(col(DEV, 4)));
const lrOk = fitLr(trT), lrAll = (() => { const s = DEV; const m = fitLr(s); return m; })();
const yV = vaT.map((r) => r.y);
const scaler = { ...sc, meanZValTrain: rd(mean(zTr), 3), meanZValAll: rd(mean(zAll), 3), aucTrainOnly: rd(auc(lrOk.predict(vaT), yV)), llTrainOnly: rd(ll(lrOk.predict(vaT), yV)), aucAllFit: rd(auc(lrAll.predict(vaT), yV)), llAllFit: rd(ll(lrAll.predict(vaT), yV)), nVal: vaT.length };

/* ================= 5. baselines ================= */
const yT = TRAIN.map((r) => r.y), yVal = VAL.map((r) => r.y);
const pri = rate(TRAIN);
const lr = fitLr(TRAIN);
const innerC = (a: Row[], seed: number, frac = 0.15) => { const cs = shuffle([...new Set(a.map((r) => r.c))].sort((p, q) => p - q), rng(seed)), k = Math.round(cs.length * frac), s = new Set(cs.slice(0, k)); return { fit: a.filter((r) => !s.has(r.c)), es: a.filter((r) => s.has(r.c)) }; };
const inn = innerC(TRAIN, 5);
const base = fitGbm(BASE, inn.fit, inn.es, 11);
const pBase = predict(base.model, VAL), pLr = lr.predict(VAL);
const bootSe = (p: number[], y: number[], B = 200) => { const u = rng(4040), a: number[] = []; for (let b = 0; b < B; b++) { const ix = Array.from({ length: p.length }, () => Math.floor(u() * p.length)); a.push(auc(ix.map((i) => p[i]), ix.map((i) => y[i]))); } return sd(a); };
const baselines = {
  nTrain: TRAIN.length, nVal: VAL.length, nTest: TEST.length, posTrain: yT.reduce((s, v) => s + v, 0), posVal: yVal.reduce((s, v) => s + v, 0), priorTrain: rd(pri), priorVal: rd(rate(VAL)),
  constant: { ll: rd(ll(VAL.map(() => pri), yVal)), auc: 0.5, acc: rd(1 - rate(VAL)) },
  lr: { ll: rd(ll(pLr, yVal)), auc: rd(auc(pLr, yVal)), se: rd(bootSe(pLr, yVal)), coef: lr.w.map((v) => rd(v, 3)), bias: rd(lr.b, 3) },
  gbm: { ll: rd(ll(pBase, yVal)), auc: rd(auc(pBase, yVal)), se: rd(bootSe(pBase, yVal)), rounds: base.best, nFit: inn.fit.length, nEs: inn.es.length },
};

/* ================= 6. early stopping curve ================= */
const curveFit = fitGbm(BASE, inn.fit, inn.es, 11, { maxRounds: 300, noStop: true });
const early = { train: curveFit.trainCurve.map((v) => rd(v)), val: curveFit.valCurve.map((v) => rd(v)), best: curveFit.best, stopped: curveFit.stopped, patience: 20, max: 300, bestVal: rd(curveFit.valCurve[curveFit.best - 1]), finalVal: rd(curveFit.valCurve[299]), finalTrain: rd(curveFit.trainCurve[299]) };

/* ================= 7. imbalance ================= */
const nPos = inn.fit.filter((r) => r.y === 1).length, nNeg = inn.fit.length - nPos, wPos = rd(nNeg / nPos, 2);
const under = (() => { const u = rng(31), pos = inn.fit.filter((r) => r.y === 1), neg = shuffle(inn.fit.filter((r) => r.y === 0), u).slice(0, pos.length); return [...pos, ...neg]; })();
const methods: Record<string, { p: number[] }> = {
  plain: { p: pBase },
  weight: { p: predict(fitGbm(BASE, inn.fit, inn.es, 11, { wPos }).model, VAL) },
  under: { p: predict(fitGbm(BASE, under, inn.es, 11).model, VAL) },
};
const imb: Record<string, unknown> = {};
for (const [k, m] of Object.entries(methods)) { const a = prf(m.p, yVal, 0.5); imb[k] = { auc: rd(auc(m.p, yVal)), ll: rd(ll(m.p, yVal)), prec: rd(a.prec), rec: rd(a.rec), f1: rd(a.f1), flagged: a.flagged, meanP: rd(mean(m.p)) }; }
const thr = prf(pBase, yVal, pri);
imb.threshold = { th: rd(pri), auc: rd(auc(pBase, yVal)), prec: rd(thr.prec), rec: rd(thr.rec), f1: rd(thr.f1), flagged: thr.flagged };
const imbalance = { nPos, nNeg, wPos, nUnder: under.length, methods: imb, allNegAcc: rd(1 - rate(VAL)) };

/* ================= 8. random search with grouped CV ================= */
const NCFG = 24, K = 4;
const cfgR = rng(555);
const lu = (lo: number, hi: number) => Math.exp(Math.log(lo) + cfgR() * (Math.log(hi) - Math.log(lo)));
const DEPTHS = [2, 3, 4], LEAVES = [5, 10, 20, 40];
const CFGS: Cfg[] = Array.from({ length: NCFG }, () => ({ lr: rd(lu(0.02, 0.3), 4), depth: DEPTHS[Math.floor(cfgR() * 3)], lambda: rd(lu(0.01, 30), 3), minLeaf: LEAVES[Math.floor(cfgR() * 4)] }));
const cvCs = shuffle([...new Set(TRAIN.map((r) => r.c))].sort((a, b) => a - b), rng(909)); // customers in train
const FOLD_OF = new Map<number, number>(); cvCs.forEach((c, i) => FOLD_OF.set(c, i % K));
const search = CFGS.map((cfg, ci) => {
  const fold: number[] = [], rounds: number[] = [];
  for (let k = 0; k < K; k++) {
    const trk = TRAIN.filter((r) => FOLD_OF.get(r.c) !== k), vak = TRAIN.filter((r) => FOLD_OF.get(r.c) === k), inn2 = innerC(trk, 40 + k);
    const f = fitGbm(cfg, inn2.fit, inn2.es, 600 + ci * 10 + k);
    fold.push(auc(predict(f.model, vak), vak.map((r) => r.y))); rounds.push(f.best);
  }
  const full = innerC(TRAIN, 5), f = fitGbm(cfg, full.fit, full.es, 700 + ci);
  return { cfg, cv: rd(mean(fold)), cvSd: rd(sd(fold)), cvSe: rd(sd(fold) / Math.sqrt(K)), folds: fold.map((v) => rd(v)), rounds: rounds.map((v) => v), fresh: rd(auc(predict(f.model, VAL), yVal)), bestRound: f.best, nodes: f.model.trees.reduce((s, t) => s + t.length, 0) };
});
const order = search.map((_, i) => i).sort((a, b) => search[b].cv - search[a].cv);
const winner = order[0];
const bestSoFar: number[] = []; search.forEach((s, i) => bestSoFar.push(i === 0 ? s.cv : Math.max(bestSoFar[i - 1], s.cv)));
const within = order.filter((i) => search[i].cv >= search[winner].cv - search[winner].cvSe);
const searchOut = { nCfg: NCFG, folds: K, runs: search, order, winner, bestSoFar: bestSoFar.map((v) => rd(v)), withinOneSe: within, meanCv: rd(mean(search.map((s) => s.cv))), meanFresh: rd(mean(search.map((s) => s.fresh))) };

/* ================= 9. final refit ================= */
const W = CFGS[winner];
const dev = [...TRAIN, ...VAL], yTest = TEST.map((r) => r.y);
const FS = 5;
const fin: Record<string, { auc: number[]; ll: number[]; rounds: number[] }> = { trainOnly: { auc: [], ll: [], rounds: [] }, refitSame: { auc: [], ll: [], rounds: [] }, refitScaled: { auc: [], ll: [], rounds: [] } };
const nBest: number[] = [];
const scale = dev.length / TRAIN.length;
for (let s = 0; s < FS; s++) {
  const a = innerC(TRAIN, 5), f0 = fitGbm(W, a.fit, a.es, 800 + s);
  nBest.push(f0.best);
  const p0 = predict(f0.model, TEST); fin.trainOnly.auc.push(auc(p0, yTest)); fin.trainOnly.ll.push(ll(p0, yTest)); fin.trainOnly.rounds.push(f0.best);
  const r1 = Math.max(1, f0.best), r2 = Math.round(f0.best * scale);
  const m1 = fitGbm(W, dev, null, 800 + s, { fixed: r1 }).model, m2 = fitGbm(W, dev, null, 800 + s, { fixed: r2 }).model;
  const p1 = predict(m1, TEST), p2 = predict(m2, TEST);
  fin.refitSame.auc.push(auc(p1, yTest)); fin.refitSame.ll.push(ll(p1, yTest)); fin.refitSame.rounds.push(r1);
  fin.refitScaled.auc.push(auc(p2, yTest)); fin.refitScaled.ll.push(ll(p2, yTest)); fin.refitScaled.rounds.push(r2);
}
const final = {
  cfg: W, scale: rd(scale, 4), nTrain: TRAIN.length, nDev: dev.length, seeds: FS, nTest: TEST.length, posTest: yTest.reduce((s, v) => s + v, 0),
  ...Object.fromEntries(Object.entries(fin).map(([k, v]) => [k, { auc: rd(mean(v.auc)), aucSd: rd(sd(v.auc)), ll: rd(mean(v.ll)), rounds: v.rounds.map((x) => x) }])),
  lrTest: (() => { const m = fitLr(dev), p = m.predict(TEST); return { auc: rd(auc(p, yTest)), ll: rd(ll(p, yTest)) }; })(),
  constTest: rd(ll(TEST.map(() => rate(dev)), yTest)),
};

/* ================= 10. reproducibility ================= */
const cvBase = innerC(TRAIN, 5);
const rep = (seed: number) => { const f = fitGbm(W, cvBase.fit, cvBase.es, seed); const p = predict(f.model, VAL); return { auc: auc(p, yVal), best: f.best, sum: p.reduce((s, v) => s + v, 0) }; };
const same1 = rep(1234), same2 = rep(1234);
const seedRuns = Array.from({ length: 10 }, (_, s) => rep(2000 + s));
const gapTop = rd(search[order[0]].cv - search[order[1]].cv);
const repro = { same: { a: rd(same1.auc, 6), b: rd(same2.auc, 6), identical: same1.sum === same2.sum }, seeds: seedRuns.map((r) => rd(r.auc)), seedMean: rd(mean(seedRuns.map((r) => r.auc))), seedSd: rd(sd(seedRuns.map((r) => r.auc))), seedMin: rd(Math.min(...seedRuns.map((r) => r.auc))), seedMax: rd(Math.max(...seedRuns.map((r) => r.auc))), bestRounds: seedRuns.map((r) => r.best), gapTop };

/* ================= 11. artefact ================= */
const finModel = fitGbm(W, dev, null, 800, { fixed: Math.round(nBest[0] * scale) }).model;
const nodes = finModel.trees.reduce((s, t) => s + t.length, 0), leaves = finModel.trees.reduce((s, t) => s + t.filter((n) => n.f < 0).length, 0);
const ceilModel = fitGbm(W, dev, null, 800, { fixed: 300 }).model;
const art = { trees: finModel.trees.length, nodes, leaves, internal: nodes - leaves, depth: W.depth, ceilTrees: 300, ceilNodes: ceilModel.trees.reduce((s, t) => s + t.length, 0) };

const out = { cfg: { nCust: NC, nMonths: NM, nFeat: F, feats: FEATS, nRows: rows.length, posRate: rd(rate(rows)), nTrain: TRAIN.length, nVal: VAL.length, nTest: TEST.length, trainCust: TR_C.size, valCust: VA_C.size, testCust: TE_C.size, base: BASE, sub: SUB, ncol: NCOL, bins: NB },
  split, scaler, baselines, early, imbalance, search: searchOut, final, repro, art };
writeFileSync(new URL('../src/lessons/three/learn/tcmlRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify({ cfg: out.cfg, split, scaler, baselines, early: { best: early.best, stopped: early.stopped, bestVal: early.bestVal, finalVal: early.finalVal }, imbalance, search: { winner, cv: search[winner], meanCv: searchOut.meanCv, meanFresh: searchOut.meanFresh, within: within.length, bestSoFar: searchOut.bestSoFar }, final, repro, art }, null, 1));
