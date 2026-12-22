/**
 * XGBoost / LightGBM / CatBoost as one continuous story. Every number the lesson shows is computed here, with our own
 * implementation of the second-order maths (no library calls):
 *  - the plain-boosting recap on the 16 training houses (from boostStoryData.ts)
 *  - XGBoost: gradient g and hessian h per house, w* = -G/(H+lambda), split gain, lambda and gamma, sparsity-aware default direction
 *  - histogram (quantile bin) split finding against the exact scan, on 1000 listings
 *  - LightGBM: leaf-wise vs level-wise growth with the same leaf budget, GOSS, EFB
 *  - CatBoost: naive vs ordered target statistics, symmetric (oblivious) trees
 *  - the hyperparameter knob (max depth, reg_lambda) on the houses
 */
import { BIGGEST, F0 as PLAIN_F0, LHOUSES, LR_MAIN, LTEST, LTRAIN, LVAL, MAIN, S1 as PLAIN_S1, type LHouse } from './boostStoryData';

export { LHOUSES, LTEST, LTRAIN, LVAL };
export type { LHouse };
export { BIGGEST, PLAIN_F0, PLAIN_S1, LR_MAIN };
export const PLAIN = MAIN;

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const mean = (a: number[]) => sum(a) / Math.max(1, a.length);
const sig = (z: number) => 1 / (1 + Math.exp(-z));
const corr = (a: number[], b: number[]) => {
  const ma = mean(a), mb = mean(b);
  const c = sum(a.map((v, i) => (v - ma) * (b[i] - mb))), va = sum(a.map((v) => (v - ma) ** 2)), vb = sum(b.map((v) => (v - mb) ** 2));
  return c / Math.sqrt(va * vb);
};

/* ------------------------------------------------------------------ the second-order tree engine */
export type Item = { x: number[]; g: number; h: number };
export type Opts = { lam: number; gam: number; mcw: number };
export type Split = { feat: number; th: number; gain: number; raw: number; GL: number; HL: number; GR: number; HR: number; nL: number; nR: number };

const sc = (G: number, H: number, lam: number) => (G * G) / (H + lam);
/** optimal leaf weight w* = -G / (H + lambda) */
export const leafW = (G: number, H: number, lam: number) => -G / (H + lam);
/** split gain = 1/2 [ GL^2/(HL+l) + GR^2/(HR+l) - (GL+GR)^2/(HL+HR+l) ] - gamma */
export const rawGain = (GL: number, HL: number, GR: number, HR: number, lam: number) => 0.5 * (sc(GL, HL, lam) + sc(GR, HR, lam) - sc(GL + GR, HL + HR, lam));

/** every exact candidate split of one feature (a threshold between each pair of distinct values), via prefix sums */
export function scanSplits(items: Item[], feat: number, o: Opts): Split[] {
  const s = [...items].sort((a, b) => a.x[feat] - b.x[feat]);
  const G = sum(s.map((i) => i.g)), H = sum(s.map((i) => i.h));
  const out: Split[] = [];
  let GL = 0, HL = 0;
  for (let i = 0; i < s.length - 1; i++) {
    GL += s[i].g; HL += s[i].h;
    if (s[i].x[feat] === s[i + 1].x[feat]) continue;
    const GR = G - GL, HR = H - HL;
    if (HL < o.mcw || HR < o.mcw) continue;
    const raw = rawGain(GL, HL, GR, HR, o.lam);
    out.push({ feat, th: (s[i].x[feat] + s[i + 1].x[feat]) / 2, gain: raw - o.gam, raw, GL, HL, GR, HR, nL: i + 1, nR: s.length - i - 1 });
  }
  return out;
}
/** one candidate split, computed directly */
export function splitAt(items: Item[], feat: number, th: number, o: Opts): Split | null {
  let GL = 0, HL = 0, GR = 0, HR = 0, nL = 0, nR = 0;
  for (const i of items) { if (i.x[feat] <= th) { GL += i.g; HL += i.h; nL++; } else { GR += i.g; HR += i.h; nR++; } }
  if (!nL || !nR || HL < o.mcw || HR < o.mcw) return null;
  const raw = rawGain(GL, HL, GR, HR, o.lam);
  return { feat, th, gain: raw - o.gam, raw, GL, HL, GR, HR, nL, nR };
}
export function bestSplit(items: Item[], o: Opts): { best: Split | null; evals: number } {
  let best: Split | null = null, evals = 0;
  const nf = items[0]?.x.length ?? 0;
  for (let f = 0; f < nf; f++) {
    const c = scanSplits(items, f, o);
    evals += c.length;
    for (const s of c) if (!best || s.gain > best.gain + 1e-12) best = s;
  }
  return { best, evals };
}

export type Node = { id: number; depth: number; n: number; G: number; H: number; w: number; split: Split | null; order: number; left?: Node; right?: Node; items: Item[]; cand: Split | null };
const mk = (id: number, depth: number, items: Item[], o: Opts, maxDepth: number): Node => {
  const G = sum(items.map((i) => i.g)), H = sum(items.map((i) => i.h));
  const b = depth < maxDepth && items.length > 1 ? bestSplit(items, o).best : null;
  return { id, depth, n: items.length, G, H, w: leafW(G, H, o.lam), split: null, order: 0, items, cand: b && b.gain > 0 ? b : null };
};
export type Grown = { root: Node; nodes: Node[]; order: Node[]; leaves: (k: number) => Node[] };
/** grow a tree until `budget` leaves. 'level' splits the shallowest leaf first (level-wise), 'leaf' the leaf with the biggest gain (leaf-wise). */
export function grow(items: Item[], mode: 'level' | 'leaf', budget: number, o: Opts, maxDepth = 99): Grown {
  const root = mk(1, 0, items, o, maxDepth);
  const nodes = [root], order: Node[] = [];
  let live = [root], nextId = 2;
  for (let step = 1; step < budget; step++) {
    const ok = live.filter((l) => l.cand);
    if (!ok.length) break;
    const pick = mode === 'leaf' ? ok.reduce((a, b) => (b.cand!.gain > a.cand!.gain ? b : a)) : ok.reduce((a, b) => (b.depth < a.depth || (b.depth === a.depth && b.id < a.id) ? b : a));
    const s = pick.cand!;
    pick.split = s; pick.order = step; order.push(pick);
    pick.left = mk(nextId++, pick.depth + 1, pick.items.filter((i) => i.x[s.feat] <= s.th), o, maxDepth);
    pick.right = mk(nextId++, pick.depth + 1, pick.items.filter((i) => i.x[s.feat] > s.th), o, maxDepth);
    nodes.push(pick.left, pick.right);
    live = live.filter((l) => l !== pick).concat(pick.left, pick.right);
  }
  const leaves = (k: number) => nodes.filter((nd) => !(nd.split && nd.order <= k) && (nd.id === 1 || nodes.some((p) => p.split && p.order <= k && (p.left === nd || p.right === nd))));
  return { root, nodes, order, leaves };
}
export function predictNode(root: Node, x: number[], k = Infinity): number {
  let n = root;
  while (n.left && n.right && n.split && n.order <= k) n = x[n.split.feat] <= n.split.th ? n.left : n.right;
  return n.w;
}
/** which leaf (id) a row lands in */
export function leafOf(root: Node, x: number[], k = Infinity): Node {
  let n = root;
  while (n.left && n.right && n.split && n.order <= k) n = x[n.split.feat] <= n.split.th ? n.left : n.right;
  return n;
}

/* ------------------------------------------------------------------ recap: one plain boosting round */
export const RECAP = (() => {
  const r0 = PLAIN.rounds[0], r1 = PLAIN.rounds[1];
  return { f0: PLAIN_F0, s1: PLAIN_S1, eta: LR_MAIN, train0: r0.train, train1: r1.train, val0: r0.val, val1: r1.val, f1: (s: number) => PLAIN.f(1, s) };
})();

/* ------------------------------------------------------------------ XGBoost on the houses: "is it pricey?" with log loss */
export const PRICEY_T = 55;
export const XO: Opts = { lam: 1, gam: 0, mcw: 0 };
export const ETA_X = 0.5;
const yOf = (h: LHouse) => (h.price >= PRICEY_T ? 1 : 0);
export const P0 = mean(LTRAIN.map(yOf));
export const F0C = Math.log(P0 / (1 - P0));
const items1: Item[] = LTRAIN.map((h) => ({ x: [h.size], g: P0 - yOf(h), h: P0 * (1 - P0) }));
export const TREE1 = grow(items1, 'level', 2, XO);
export const F1 = (size: number) => F0C + ETA_X * predictNode(TREE1.root, [size]);

export type GH = { id: number; size: number; price: number; y: number; p: number; g: number; h: number };
export const ROWS2: GH[] = [...LTRAIN].sort((a, b) => a.size - b.size).map((h) => {
  const p = sig(F1(h.size));
  return { id: h.id, size: h.size, price: h.price, y: yOf(h), p, g: p - yOf(h), h: p * (1 - p) };
});
export const ITEMS2: Item[] = ROWS2.map((r) => ({ x: [r.size], g: r.g, h: r.h }));
export const G2 = sum(ROWS2.map((r) => r.g)), H2 = sum(ROWS2.map((r) => r.h));
export const CANDS2 = scanSplits(ITEMS2, 0, XO);
export const BEST2 = CANDS2.reduce((a, b) => (b.gain > a.gain ? b : a));
const sorted2 = [...CANDS2].sort((a, b) => b.raw - a.raw);
/** three candidate cut points to compare: the best, a middling one and the worst */
export const CAND_PICK = [sorted2[0], sorted2[Math.floor(sorted2.length / 2)], sorted2[sorted2.length - 1]];
export const OBJ = (() => {
  const root = -0.5 * sc(G2, H2, XO.lam) + XO.gam, split = -0.5 * (sc(BEST2.GL, BEST2.HL, XO.lam) + sc(BEST2.GR, BEST2.HR, XO.lam)) + 2 * XO.gam;
  return { root, split, wRoot: leafW(G2, H2, XO.lam), wL: leafW(BEST2.GL, BEST2.HL, XO.lam), wR: leafW(BEST2.GR, BEST2.HR, XO.lam) };
})();
export const LAMS = [0, 1, 5, 20] as const;
export const LAM_ROWS = LAMS.map((lam) => ({ lam, wL: leafW(BEST2.GL, BEST2.HL, lam), wR: leafW(BEST2.GR, BEST2.HR, lam), raw: rawGain(BEST2.GL, BEST2.HL, BEST2.GR, BEST2.HR, lam) }));
const r2 = (v: number) => Math.round(v * 100) / 100;
export const GAMS = [0, r2(BEST2.raw * 0.5), r2(BEST2.raw * 1.5)];
export const sameCut = (c: Split, o: Opts) => rawGain(c.GL, c.HL, c.GR, c.HR, o.lam);

/* sparsity-aware default direction: four houses have no size recorded */
export const MISS_IDS = ROWS2.filter((_, i) => i % 4 === 1).map((r) => r.id);
export const SPARSE = (() => {
  const present = ROWS2.filter((r) => !MISS_IDS.includes(r.id)), miss = ROWS2.filter((r) => MISS_IDS.includes(r.id));
  const Gm = sum(miss.map((r) => r.g)), Hm = sum(miss.map((r) => r.h));
  const G = sum(ROWS2.map((r) => r.g)), H = sum(ROWS2.map((r) => r.h));
  let best: { th: number; dir: 'left' | 'right'; gain: number; gl: number; gr: number; GL: number; HL: number; GR: number; HR: number } | null = null;
  const xs = [...new Set(present.map((r) => r.size))].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const th = (xs[i] + xs[i + 1]) / 2;
    const pl = present.filter((r) => r.size <= th);
    const GLp = sum(pl.map((r) => r.g)), HLp = sum(pl.map((r) => r.h));
    const gl = rawGain(GLp + Gm, HLp + Hm, G - GLp - Gm, H - HLp - Hm, XO.lam);
    const gr = rawGain(GLp, HLp, G - GLp, H - HLp, XO.lam);
    const dir = gl >= gr ? 'left' : 'right', gain = Math.max(gl, gr);
    if (!best || gain > best.gain + 1e-12) {
      const toL = dir === 'left';
      best = { th, dir, gain, gl, gr, GL: GLp + (toL ? Gm : 0), HL: HLp + (toL ? Hm : 0), GR: G - GLp - (toL ? Gm : 0), HR: H - HLp - (toL ? Hm : 0) };
    }
  }
  return { miss, present, Gm, Hm, best: best! };
})();

/* ------------------------------------------------------------------ histogram split finding on 1000 listings */
export const BIG_N = 1000;
const rbig = rng(41);
export const BIG = Array.from({ length: BIG_N }, () => {
  const size = Math.round((40 + rbig() * 160) * 10) / 10;
  const price = 0.3 * size + 26 * sig((size - 150) / 5) + 6 * gauss(rbig) + 6;
  return { size, price };
});
const bigMean = mean(BIG.map((b) => b.price));
export const BIG_ITEMS: Item[] = BIG.map((b) => ({ x: [b.size], g: bigMean - b.price, h: 1 }));
const HO: Opts = { lam: 1, gam: 0, mcw: 5 };
export const EXACT = scanSplits(BIG_ITEMS, 0, HO);
export const EXACT_BEST = EXACT.reduce((a, b) => (b.gain > a.gain ? b : a));
export const UNIQUE_VALUES = new Set(BIG.map((b) => b.size)).size;
export const BINS = [4, 8, 16, 32, 64] as const;
export const CURVE = EXACT.filter((_, i) => i % Math.ceil(EXACT.length / 140) === 0).map((s) => ({ th: s.th, gain: s.raw }));
export const HIST = BINS.map((B) => {
  const xs = BIG.map((b) => b.size).sort((a, b) => a - b), edges: number[] = [];
  for (let k = 1; k < B; k++) { const i = Math.round((k * BIG_N) / B); const th = (xs[i - 1] + xs[i]) / 2; if (!edges.length || th > edges[edges.length - 1]) edges.push(th); }
  const cands = edges.map((th) => splitAt(BIG_ITEMS, 0, th, HO)).filter((s): s is Split => !!s);
  const best = cands.reduce((a, b) => (b.raw > a.raw ? b : a));
  const counts = Array.from({ length: edges.length + 1 }, (_, k) => BIG.filter((b) => b.size > (k ? edges[k - 1] : -Infinity) && b.size <= (k < edges.length ? edges[k] : Infinity)).length);
  return { B, edges, evals: cands.length, best, kept: best.raw / EXACT_BEST.raw, counts };
});

/* ------------------------------------------------------------------ two features, trees grown level-wise and leaf-wise */
const rg = rng(77);
const mkGrow = (n: number) => Array.from({ length: n }, () => {
  const size = Math.round(40 + rg() * 160), age = Math.round(rg() * 30);
  const price = 0.4 * size - 1.5 * age + (size > 130 ? 30 : 0) + (size > 100 && age < 6 ? 14 : 0) + 5 * gauss(rg) + 20;
  return { size, age, price };
});
export const GROW_TR = mkGrow(400), GROW_VA = mkGrow(200);
const growMean = mean(GROW_TR.map((r) => r.price));
const gi = (rows: { size: number; age: number; price: number }[]): Item[] => rows.map((r) => ({ x: [r.size, r.age], g: growMean - r.price, h: 1 }));
export const GROW_ITEMS = gi(GROW_TR), GROW_VAL_ITEMS = gi(GROW_VA);
export const GO: Opts = { lam: 1, gam: 0, mcw: 5 };
export const LEAF_BUDGET = 8;
export const FEAT_NAMES = ['size', 'age'] as const;
export const FEAT_UNIT = ['m²', 'yr'] as const;
const lossOf = (g: Grown, k: number, items: Item[]) => mean(items.map((i) => (-i.g - predictNode(g.root, i.x, k)) ** 2));
function summarise(g: Grown) {
  const steps = g.order.length;
  return { g, steps, train: Array.from({ length: steps + 1 }, (_, k) => lossOf(g, k, GROW_ITEMS)), val: Array.from({ length: steps + 1 }, (_, k) => lossOf(g, k, GROW_VAL_ITEMS)), depth: Math.max(...g.leaves(steps).map((l) => l.depth)) };
}
export const LEVEL = summarise(grow(GROW_ITEMS, 'level', LEAF_BUDGET, GO));
export const LEAFW = summarise(grow(GROW_ITEMS, 'leaf', LEAF_BUDGET, GO));
export const GROW_BASE = lossOf(grow(GROW_ITEMS, 'level', 1, GO), 0, GROW_ITEMS);

/* ------------------------------------------------------------------ GOSS */
export const GOSS_N = 40, GOSS_A = 0.2, GOSS_B = 0.1;
const GITEMS = BIG_ITEMS.slice(0, GOSS_N);
const gOrder = [...GITEMS.keys()].sort((a, b) => Math.abs(GITEMS[b].g) - Math.abs(GITEMS[a].g));
export const GOSS_TOP = Math.round(GOSS_A * GOSS_N), GOSS_SAMPLE = Math.round(GOSS_B * GOSS_N), GOSS_WEIGHT = (1 - GOSS_A) / GOSS_B;
const sampleGoss = (seed: number) => {
  const r = rng(seed), rest = gOrder.slice(GOSS_TOP);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return rest.slice(0, GOSS_SAMPLE);
};
const sampleUni = (seed: number, k: number) => {
  const r = rng(seed), all = [...GITEMS.keys()];
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all.slice(0, k);
};
const GO2: Opts = { lam: 1, gam: 0, mcw: 2 };
export const GOSS_SPLIT = scanSplits(GITEMS, 0, GO2).reduce((a, b) => (b.raw > a.raw ? b : a));
const weightedGain = (w: number[]) => {
  let GL = 0, HL = 0, GR = 0, HR = 0;
  GITEMS.forEach((it, i) => { if (!w[i]) return; if (it.x[0] <= GOSS_SPLIT.th) { GL += w[i] * it.g; HL += w[i] * it.h; } else { GR += w[i] * it.g; HR += w[i] * it.h; } });
  return { GL, HL, GR, HR, raw: rawGain(GL, HL, GR, HR, GO2.lam) };
};
const wFrom = (kept: number[], sampled: number[], ws: number) => { const w = Array(GOSS_N).fill(0); kept.forEach((i) => (w[i] = 1)); sampled.forEach((i) => (w[i] = ws)); return w; };
export const GOSS_SAMPLED = sampleGoss(5);
export const GOSS_KEPT = gOrder.slice(0, GOSS_TOP);
export const GOSS_ROWS = gOrder.map((i) => ({ i, size: GITEMS[i].x[0], g: GITEMS[i].g, role: GOSS_KEPT.includes(i) ? 'kept' as const : GOSS_SAMPLED.includes(i) ? 'sampled' as const : 'dropped' as const }));
export const GOSS_EST = weightedGain(wFrom(GOSS_KEPT, GOSS_SAMPLED, GOSS_WEIGHT));
export const GOSS_FULL = weightedGain(Array(GOSS_N).fill(1));
export const GOSS_USED = GOSS_TOP + GOSS_SAMPLE;
export const GOSS_TRIALS = 300;
export const GOSS_ERR = (() => {
  let a = 0, u = 0;
  for (let t = 0; t < GOSS_TRIALS; t++) {
    a += Math.abs(weightedGain(wFrom(GOSS_KEPT, sampleGoss(100 + t), GOSS_WEIGHT)).raw - GOSS_FULL.raw);
    u += Math.abs(weightedGain(wFrom([], sampleUni(900 + t, GOSS_USED), GOSS_N / GOSS_USED)).raw - GOSS_FULL.raw);
  }
  return { goss: a / GOSS_TRIALS, uniform: u / GOSS_TRIALS };
})();

/* ------------------------------------------------------------------ EFB */
export const EFB_NAMES = ['nbhd_A', 'nbhd_B', 'nbhd_C', 'pool', 'garden', 'lift'];
export const EFB_ROWS = 12;
export const EFB_X: number[][] = (() => {
  const X = Array.from({ length: EFB_ROWS }, () => Array(6).fill(0) as number[]);
  for (let r = 0; r < EFB_ROWS; r++) X[r][r % 3] = 1;
  [[1, 2], [5, 3], [9, 1]].forEach(([r, v]) => (X[r][3] = v));
  [[0, 1], [4, 1], [6, 2], [10, 1]].forEach(([r, v]) => (X[r][4] = v));
  [[2, 1], [7, 1], [4, 1]].forEach(([r, v]) => (X[r][5] = v));
  return X;
})();
export const EFB = (() => {
  const nf = EFB_NAMES.length, nz = (f: number) => EFB_X.map((row, r) => (row[f] ? r : -1)).filter((r) => r >= 0);
  const maxv = (f: number) => Math.max(...EFB_X.map((r) => r[f]));
  const conflict = (a: number, b: number) => nz(a).filter((r) => nz(b).includes(r)).length;
  const order = [...Array(nf).keys()].sort((a, b) => nz(b).length - nz(a).length || a - b);
  const bundles: number[][] = [];
  for (const f of order) {
    const home = bundles.find((b) => b.every((o) => conflict(f, o) === 0));
    if (home) home.push(f); else bundles.push([f]);
  }
  bundles.forEach((b) => b.sort((x, y) => x - y));
  const offs = bundles.map((b) => { let o = 0; return b.map((f) => { const cur = o; o += maxv(f); return cur; }); });
  const merged = EFB_X.map((row) => bundles.map((b, bi) => { for (let k = 0; k < b.length; k++) if (row[b[k]]) return row[b[k]] + offs[bi][k]; return 0; }));
  const conflictPairs = [] as { a: number; b: number; rows: number[] }[];
  for (let a = 0; a < nf; a++) for (let b = a + 1; b < nf; b++) { const c = nz(a).filter((r) => nz(b).includes(r)); if (c.length) conflictPairs.push({ a, b, rows: c }); }
  return { bundles, offs, merged, conflictPairs, nonzero: EFB_X.flat().filter(Boolean).length };
})();

/* ------------------------------------------------------------------ CatBoost: ordered target statistics */
export const CATS = ['Hillview', 'Lakeside', 'Old Town', 'Riverside', 'Market'] as const;
const CAT_BASE = [95, 82, 58, 70, 120], CAT_N = [8, 6, 4, 1, 1];
const rc = rng(5);
export type CatRow = { k: number; cat: number; price: number };
export const CAT_ROWS: CatRow[] = (() => {
  const rows: CatRow[] = [];
  CAT_N.forEach((n, c) => { for (let i = 0; i < n; i++) rows.push({ k: 0, cat: c, price: Math.round(CAT_BASE[c] + 14 * gauss(rc)) }); });
  for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(rc() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]]; }
  return rows.map((r, k) => ({ ...r, k: k + 1 }));
})();
const rt = rng(19);
export const CAT_TEST: CatRow[] = Array.from({ length: 80 }, (_, k) => {
  const u = rt(), cat = u < 0.38 ? 0 : u < 0.66 ? 1 : u < 0.84 ? 2 : u < 0.92 ? 3 : 4;
  return { k: k + 1, cat, price: Math.round(CAT_BASE[cat] + 14 * gauss(rt)) };
});
export const CAT_PRIOR = mean(CAT_ROWS.map((r) => r.price)), CAT_A = 1;
export const CAT_ENC = (() => {
  const naive = CAT_ROWS.map((r) => mean(CAT_ROWS.filter((o) => o.cat === r.cat).map((o) => o.price)));
  const ordered = CAT_ROWS.map((r, i) => {
    const before = CAT_ROWS.slice(0, i).filter((o) => o.cat === r.cat), s = sum(before.map((o) => o.price));
    return { enc: (s + CAT_PRIOR * CAT_A) / (before.length + CAT_A), before: before.length, sum: s, prices: before.map((o) => o.price) };
  });
  const fullEnc = CATS.map((_, c) => { const rs = CAT_ROWS.filter((r) => r.cat === c); return (sum(rs.map((r) => r.price)) + CAT_PRIOR * CAT_A) / (rs.length + CAT_A); });
  const naiveFull = CATS.map((_, c) => mean(CAT_ROWS.filter((r) => r.cat === c).map((r) => r.price)));
  const y = CAT_ROWS.map((r) => r.price), yt = CAT_TEST.map((r) => r.price);
  return {
    naive, ordered, fullEnc, naiveFull,
    trainNaive: corr(naive, y), trainOrdered: corr(ordered.map((o) => o.enc), y),
    testNaive: corr(CAT_TEST.map((r) => naiveFull[r.cat]), yt), testOrdered: corr(CAT_TEST.map((r) => fullEnc[r.cat]), yt),
  };
})();
export const CAT_COUNTS = CAT_N;

/* ------------------------------------------------------------------ symmetric (oblivious) tree on the two-feature data */
export const SYM_DEPTH = 3;
export const SYM = (() => {
  const cuts = [0, 1].map((f) => { const xs = [...new Set(GROW_ITEMS.map((i) => i.x[f]))].sort((a, b) => a - b); return Array.from({ length: 24 }, (_, k) => xs[Math.min(xs.length - 1, Math.round(((k + 1) * xs.length) / 25))] - 0.5); });
  let idx = GROW_ITEMS.map(() => 0);
  const levels: { feat: number; th: number }[] = [];
  const sse = (assign: number[], nb: number) => {
    let tot = 0;
    for (let b = 0; b < nb; b++) { const m = GROW_ITEMS.filter((_, i) => assign[i] === b); if (!m.length) continue; const G = sum(m.map((i) => i.g)), H = sum(m.map((i) => i.h)); tot -= sc(G, H, GO.lam); }
    return tot;
  };
  for (let d = 0; d < SYM_DEPTH; d++) {
    let best = { feat: 0, th: 0, v: Infinity };
    for (const f of [0, 1]) for (const th of cuts[f]) {
      const assign = idx.map((v, i) => v * 2 + (GROW_ITEMS[i].x[f] <= th ? 1 : 0));
      const ok = new Set(assign).size > new Set(idx).size && [...Array(2 ** (d + 1)).keys()].filter((b) => assign.filter((a) => a === b).length > 0).length > 0;
      const v = ok ? sse(assign, 2 ** (d + 1)) : Infinity;
      if (v < best.v) best = { feat: f, th, v };
    }
    levels.push({ feat: best.feat, th: best.th });
    idx = idx.map((v, i) => v * 2 + (GROW_ITEMS[i].x[best.feat] <= best.th ? 1 : 0));
  }
  const nLeaf = 2 ** SYM_DEPTH;
  const leaves = Array.from({ length: nLeaf }, (_, b) => { const m = GROW_ITEMS.filter((_, i) => idx[i] === b); const G = sum(m.map((i) => i.g)), H = sum(m.map((i) => i.h)); return { b, n: m.length, w: leafW(G, H, GO.lam) }; });
  const leafIdx = (x: number[]) => levels.reduce((v, l) => v * 2 + (x[l.feat] <= l.th ? 1 : 0), 0);
  const pred = (x: number[]) => leaves[leafIdx(x)].w;
  const loss = (items: Item[]) => mean(items.map((i) => (-i.g - pred(i.x)) ** 2));
  const newX = [150, 4];
  return { levels, leaves, leafIdx, loss: loss(GROW_ITEMS), lossVal: loss(GROW_VAL_ITEMS), newX, newLeaf: leafIdx(newX), bits: levels.map((l) => (newX[l.feat] <= l.th ? 1 : 0)) };
})();

/* ------------------------------------------------------------------ hyperparameter knob: max depth and reg_lambda on the houses */
export const HP_ROUNDS = 40, HP_ETA = 0.3;
export const HP_DEPTHS = [1, 2, 3] as const, HP_LAMS = [0, 1, 10] as const;
const hpTr = LTRAIN.map((h) => ({ x: [h.size], y: h.price })), hpVal = LVAL.map((h) => ({ x: [h.size], y: h.price })), hpTest = LTEST.map((h) => ({ x: [h.size], y: h.price }));
const hpF0 = mean(hpTr.map((r) => r.y));
export function hpRun(depth: number, lam: number) {
  const trees: Grown[] = [];
  const o: Opts = { lam, gam: 0, mcw: 1 };
  const f = (m: number, s: number) => { let v = hpF0; for (let k = 0; k < m; k++) v += HP_ETA * predictNode(trees[k].root, [s]); return v; };
  const mse = (rs: { x: number[]; y: number }[], m: number) => mean(rs.map((r) => (f(m, r.x[0]) - r.y) ** 2));
  const train = [mse(hpTr, 0)], val = [mse(hpVal, 0)], test = [mse(hpTest, 0)];
  for (let m = 1; m <= HP_ROUNDS; m++) {
    trees.push(grow(hpTr.map((r) => ({ x: r.x, g: f(m - 1, r.x[0]) - r.y, h: 1 })), 'level', 2 ** depth, o, depth));
    train.push(mse(hpTr, m)); val.push(mse(hpVal, m)); test.push(mse(hpTest, m));
  }
  let best = 0; val.forEach((v, i) => { if (v < val[best] - 1e-12) best = i; });
  return { depth, lam, train, val, test, best, f };
}
export const HP_GRID = HP_DEPTHS.flatMap((d) => HP_LAMS.map((l) => hpRun(d, l)));
export const hpGet = (d: number, l: number) => HP_GRID.find((r) => r.depth === d && r.lam === l)!;
