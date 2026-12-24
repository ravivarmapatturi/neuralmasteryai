/** Heavy seeded training run for the sltr lesson. NOT imported by the browser: scripts/sltr-bake.mjs runs it and writes sltrBaked.json. */
import { NDOC, dcgOf, dNdcg, dot, ndcgOf, order, rd, rng, sig, TAU } from './sltrStoryData';

export const NQ_TRAIN = 150, NQ_TEST = 100, KEVAL = 10;
type Q = { x: number[][]; y: number[] };
function genQueries(n: number, seed: number): { x: number[][]; z: number[] }[] {
  const r = rng(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  return Array.from({ length: n }, () => {
    const raw: number[][] = [], z: number[] = [];
    for (let d = 0; d < NDOC; d++) {
      const m = r(), bm = 4 + 8 * (0.5 * m + 0.5 * r()), tt = Math.round(3 * (0.8 * m + 0.2 * r())) / 3, age = -120 * Math.log(1 - r()), fr = Math.exp(-age / TAU), q = r();
      raw.push([bm, tt, fr, q]);
      z.push(3 * m + 1.0 * q + 1.2 * fr * (m > 0.5 ? 1 : 0) + 0.8 * (q > 0.6 ? 1 : 0) + 0.35 * gauss());
    }
    const mx = Math.max(...raw.map((v) => v[0]));
    return { x: raw.map((v) => [rd(v[0] / mx), rd(v[1]), rd(v[2]), rd(v[3])]), z };
  });
}
const mk = (n: number, seed: number, cuts?: number[]) => {
  const g = genQueries(n, seed);
  const c = cuts ?? (() => { const zs = g.flatMap((q) => q.z).sort((a, b) => a - b); return [0.55, 0.78, 0.92].map((p) => zs[Math.floor(p * zs.length)]); })();
  return { qs: g.map((q): Q => ({ x: q.x, y: q.z.map((v) => (v > c[2] ? 3 : v > c[1] ? 2 : v > c[0] ? 1 : 0)) })), cuts: c };
};
const TR = mk(NQ_TRAIN, 2024), TE = mk(NQ_TEST, 99, TR.cuts);
export const TRAIN = TR.qs, TEST = TE.qs;
export const LABEL_MIX = [0, 1, 2, 3].map((l) => TRAIN.reduce((a, q) => a + q.y.filter((v) => v === l).length, 0) / (NQ_TRAIN * NDOC));

const ndcgQ = (s: number[], y: number[], k = KEVAL) => ndcgOf(order(s).map((i) => y[i]), k);
const meanNdcg = (qs: Q[], sc: (q: Q) => number[]) => qs.reduce((a, q) => a + ndcgQ(sc(q), q.y), 0) / qs.length;
const perQuery = (qs: Q[], sc: (q: Q) => number[]) => qs.map((q) => ndcgQ(sc(q), q.y));
const lin = (w: number[]) => (q: Q) => q.x.map((x) => dot(w, x));

function fitPointwise(): number[] {
  let w = [0, 0, 0, 0], b = 0; const n = NQ_TRAIN * NDOC;
  for (let it = 0; it < 600; it++) {
    const g = [0, 0, 0, 0]; let gb = 0;
    for (const q of TRAIN) q.x.forEach((x, d) => { const e = dot(w, x) + b - q.y[d]; for (let k = 0; k < 4; k++) g[k] += e * x[k]; gb += e; });
    w = w.map((v, k) => v - (0.8 * g[k]) / n); b -= (0.8 * gb) / n;
  }
  return w;
}
/** lambdas of one query for scores s; `weighted` multiplies by |ΔNDCG| (LambdaRank), else plain RankNet */
function lambdasQ(q: Q, s: number[], weighted: boolean) {
  const o = order(s), pos = new Array(NDOC).fill(0); o.forEach((d, k) => { pos[d] = k + 1; });
  const idcg = dcgOf([...q.y].sort((a, b) => b - a)), lam = new Array(NDOC).fill(0), hes = new Array(NDOC).fill(0);
  if (idcg === 0) return { lam, hes };
  for (let i = 0; i < NDOC; i++) for (let j = 0; j < NDOC; j++) if (q.y[i] > q.y[j]) {
    const rho = sig(s[j] - s[i]), d = weighted ? dNdcg(i, j, pos, q.y, idcg) : 1 / 10;
    lam[i] += rho * d; lam[j] -= rho * d; const h = rho * (1 - rho) * d; hes[i] += h; hes[j] += h;
  }
  return { lam, hes };
}
function fitLinear(weighted: boolean, lr: number, epochs: number): number[] {
  let w = [1, 0, 0, 0];
  for (let e = 0; e < epochs; e++) {
    const g = [0, 0, 0, 0];
    for (const q of TRAIN) { const { lam } = lambdasQ(q, q.x.map((x) => dot(w, x)), weighted); q.x.forEach((x, d) => { for (let k = 0; k < 4; k++) g[k] += lam[d] * x[k]; }); }
    w = w.map((v, k) => v + (lr * g[k]) / NQ_TRAIN);
  }
  return w;
}
type Node = { f: number; thr: number; l: Node | number; r: Node | number };
const evalTree = (n: Node | number, x: number[]): number => (typeof n === 'number' ? n : evalTree(x[n.f] <= n.thr ? n.l : n.r, x));
function buildTree(items: { x: number[]; lam: number; hes: number }[], depth: number): Node | number {
  const G = items.reduce((a, t) => a + t.lam, 0), H = items.reduce((a, t) => a + t.hes, 0), leaf = H > 1e-12 ? G / H : 0;
  if (depth === 0 || items.length < 40) return leaf;
  let best: { f: number; thr: number; gain: number } | null = null;
  for (let f = 0; f < 4; f++) {
    const srt = [...items].sort((a, b) => a.x[f] - b.x[f]); let gl = 0;
    for (let i = 0; i < srt.length - 1; i++) {
      gl += srt[i].lam; const n1 = i + 1, n2 = srt.length - n1;
      if (srt[i].x[f] === srt[i + 1].x[f] || n1 < 20 || n2 < 20) continue;
      const g = (gl * gl) / n1 + ((G - gl) * (G - gl)) / n2;
      if (!best || g > best.gain) best = { f, thr: (srt[i].x[f] + srt[i + 1].x[f]) / 2, gain: g };
    }
  }
  if (!best) return leaf;
  const b = best;
  return { f: b.f, thr: b.thr, l: buildTree(items.filter((t) => t.x[b.f] <= b.thr), depth - 1), r: buildTree(items.filter((t) => t.x[b.f] > b.thr), depth - 1) };
}
export const ROUNDS = 100, NU = 0.1, DEPTH = 2;
function fitMart() {
  const trees: (Node | number)[] = [];
  const st = TRAIN.map((q) => q.x.map(() => 0)), se = TEST.map((q) => q.x.map(() => 0));
  const curve: { r: number; train: number; test: number }[] = [];
  const ev = (qs: Q[], ss: number[][]) => qs.reduce((a, q, i) => a + ndcgQ(ss[i], q.y), 0) / qs.length;
  curve.push({ r: 0, train: ev(TRAIN, st), test: ev(TEST, se) });
  for (let r = 1; r <= ROUNDS; r++) {
    const items: { x: number[]; lam: number; hes: number }[] = [];
    TRAIN.forEach((q, qi) => { const { lam, hes } = lambdasQ(q, st[qi], true); q.x.forEach((x, d) => items.push({ x, lam: lam[d], hes: hes[d] })); });
    const t = buildTree(items, DEPTH); trees.push(t);
    TRAIN.forEach((q, qi) => q.x.forEach((x, d) => { st[qi][d] += NU * evalTree(t, x); }));
    TEST.forEach((q, qi) => q.x.forEach((x, d) => { se[qi][d] += NU * evalTree(t, x); }));
    if (r % 5 === 0 || r <= 5) curve.push({ r, train: ev(TRAIN, st), test: ev(TEST, se) });
  }
  return { trees, curve, testScores: se, trainScores: st };
}
export const MODELS = (() => {
  const wPoint = fitPointwise(), wRank = fitLinear(false, 6, 150), wLam = fitLinear(true, 40, 150), mart = fitMart();
  const sc = {
    bm25: (q: Q) => q.x.map((x) => x[0]), point: lin(wPoint), ranknet: lin(wRank), lambda: lin(wLam), mart: (q: Q) => q.x.map((x) => mart.trees.reduce<number>((a, t) => a + NU * evalTree(t, x), 0)),
  };
  const names = ['bm25', 'point', 'ranknet', 'lambda', 'mart'] as const;
  const test = Object.fromEntries(names.map((n) => [n, meanNdcg(TEST, sc[n])])) as Record<(typeof names)[number], number>;
  const train = Object.fromEntries(names.map((n) => [n, meanNdcg(TRAIN, sc[n])])) as Record<(typeof names)[number], number>;
  const pq = Object.fromEntries(names.map((n) => [n, perQuery(TEST, sc[n])])) as Record<(typeof names)[number], number[]>;
  return { names, wPoint, wRank, wLam, mart, test, train, pq, sc };
})();
export const paired = (a: number[], b: number[]) => {
  const d = a.map((v, i) => v - b[i]), n = d.length, m = d.reduce((x, y) => x + y, 0) / n, sd = Math.sqrt(d.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1)), se = sd / Math.sqrt(n);
  return { n, m, sd, se, z: m / se, lo: m - 1.96 * se, hi: m + 1.96 * se, better: d.filter((v) => v > 1e-9).length, worse: d.filter((v) => v < -1e-9).length, tie: d.filter((v) => Math.abs(v) <= 1e-9).length };
};


export const REC_K = [3, 5, 8, 10, 15, 20];
export const RECALL = REC_K.map((k) => {
  const rec = (sc: (q: Q) => number[]) => { let got = 0, all = 0; for (const q of TEST) { const o = order(sc(q)).slice(0, k); got += o.filter((d) => q.y[d] >= 2).length; all += q.y.filter((v) => v >= 2).length; } return got / all; };
  return { k, mart: rec(MODELS.sc.mart), bm25: rec(MODELS.sc.bm25) };
});
export function bake() {
  const m = MODELS;
  return {
    labelMix: LABEL_MIX, test: m.test, train: m.train, pq: m.pq, wPoint: m.wPoint, wRank: m.wRank, wLam: m.wLam, curve: m.mart.curve, recall: RECALL,
    ex: { bm25: order(m.sc.bm25(TEST[0])).map((i) => TEST[0].y[i]), mart: order(m.sc.mart(TEST[0])).map((i) => TEST[0].y[i]) },
    cfg: { rounds: ROUNDS, nu: NU, depth: DEPTH, nTrain: NQ_TRAIN, nTest: NQ_TEST, nDoc: NDOC, keval: KEVAL },
  };
}
