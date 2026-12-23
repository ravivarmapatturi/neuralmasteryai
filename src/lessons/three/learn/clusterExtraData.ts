/**
 * Extra exact computations for the clustering lesson movies that sit beside the main story (clusterStoryData.ts):
 * Voronoi cells, k-means++ D-squared probabilities, the two halves of a Lloyd round, three more ways k-means fails,
 * single-linkage chaining over a bridge, the number of clusters as a function of the cut height, mini-batch k-means
 * (cost vs quality, seed-averaged) and the gap statistic. Seeded; every number on screen is computed here.
 */
import {
  CUST, INIT_IDS, K, N, NIT, PTS, RUN, RUN_PP, TREES, byK, d2, dist, initPlusPlus, lloyd, purity, type Linkage, type P, type Run,
} from './clusterStoryData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sdOf = (xs: number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, v) => a + (v - m) ** 2, 0) / xs.length); };
const nearestOf = (p: P, cent: P[]) => { let b = 0, bd = Infinity; cent.forEach((c, j) => { const d = d2(p, c); if (d < bd) { bd = d; b = j; } }); return b; };
const sseOf = (pts: P[], assign: number[], cent: P[]) => pts.reduce((s, p, i) => s + d2(p, cent[assign[i]]), 0);
const bestRun = (pts: P[], k: number, tries: number, seed0 = 900): Run => {
  let best: Run | null = null;
  for (let s = 1; s <= tries; s++) { const r = lloyd(pts, initPlusPlus(pts, k, seed0 + s)); if (!best || r.inertia < best.inertia - 1e-12) best = r; }
  return best!;
};
const TRUTH = CUST.map((c) => c.g);

/* ---------- 1. Voronoi cells: the territory of each centre ---------- */
export const CELL_BOX = { lo: -2.5, hi: 2.5 };
export const CELL_RES = 60;
export type CellState = { key: string; name: string; cent: P[]; share: number[]; counts: number[]; mid: { a: number; b: number; p: P; d: number } };
const cellShare = (cent: P[]) => {
  const cnt = cent.map(() => 0);
  for (let j = 0; j < CELL_RES; j++) for (let i = 0; i < CELL_RES; i++) {
    const p: P = [CELL_BOX.lo + ((i + 0.5) / CELL_RES) * (CELL_BOX.hi - CELL_BOX.lo), CELL_BOX.lo + ((j + 0.5) / CELL_RES) * (CELL_BOX.hi - CELL_BOX.lo)];
    cnt[nearestOf(p, cent)]++;
  }
  return cnt.map((c) => c / (CELL_RES * CELL_RES));
};
const closestPair = (cent: P[]) => {
  let a = 0, b = 1, bd = Infinity;
  for (let i = 0; i < cent.length; i++) for (let j = i + 1; j < cent.length; j++) { const d = dist(cent[i], cent[j]); if (d < bd) { bd = d; a = i; b = j; } }
  return { a, b, p: [(cent[a][0] + cent[b][0]) / 2, (cent[a][1] + cent[b][1]) / 2] as P, d: bd / 2 };
};
const mkCell = (key: string, name: string, cent: P[]): CellState => ({
  key, name, cent, share: cellShare(cent), counts: cent.map((_, c) => PTS.filter((p) => nearestOf(p, cent) === c).length), mid: closestPair(cent),
});
const K6 = bestRun(PTS, 6, 20);
export const CELLS: CellState[] = [
  mkCell('start', 'starting centres', RUN.init),
  mkCell('r2', 'after round 1', RUN.iters[0].next),
  mkCell('final', 'final centres', RUN.cent),
  mkCell('k6', 'k = 6', K6.cent),
];
export type CellKey = 'start' | 'r2' | 'final' | 'k6';
/** how many customers would change owner between the starting cells and the final cells */
export const CELL_SWITCH = PTS.filter((p) => nearestOf(p, RUN.init) !== nearestOf(p, RUN.cent)).length;

/* ---------- 2. k-means++: probability of every customer being the next centre ---------- */
const ppC = [RUN_PP.init[0], RUN_PP.init[1], RUN_PP.init[2]];
const idOf = (c: P) => PTS.findIndex((p) => p[0] === c[0] && p[1] === c[1]);
export type PPState = { key: string; round: 2 | 3; mode: 'd2' | 'uniform'; have: P[]; probs: number[]; chosen: number; haveIds: number[]; pNewGroup: number; pChosen: number; maxP: number; maxId: number };
const ppState = (round: 2 | 3, mode: 'd2' | 'uniform'): PPState => {
  const have = ppC.slice(0, round - 1), haveIds = have.map(idOf);
  const w = PTS.map((p) => Math.min(...have.map((c) => d2(p, c))));
  const tot = w.reduce((a, b) => a + b, 0);
  const probs = mode === 'd2' ? w.map((x) => x / tot) : PTS.map(() => 1 / N);
  const covered = new Set(haveIds.map((i) => TRUTH[i]));
  const chosen = idOf(ppC[round - 1]);
  const maxP = Math.max(...probs);
  return {
    key: `${round}-${mode}`, round, mode, have, probs, chosen, haveIds, pChosen: probs[chosen], maxP, maxId: probs.indexOf(maxP),
    pNewGroup: probs.reduce((s, p, i) => s + (covered.has(TRUTH[i]) ? 0 : p), 0),
  };
};
export const PP_STATES = [ppState(2, 'd2'), ppState(2, 'uniform'), ppState(3, 'd2'), ppState(3, 'uniform')];
export const PP_FIRST = INIT_IDS.length ? idOf(ppC[0]) : 0;
export const PP_KEYS = PP_STATES.map((s) => s.key);

/* ---------- 3. the two halves of a Lloyd round ---------- */
export const HALF = RUN.iters.map((it, j) => {
  const afterAssign = it.inertia, afterUpdate = sseOf(PTS, it.assign, it.next);
  const nextAssign = j + 1 < RUN.iters.length ? RUN.iters[j + 1].inertia : afterUpdate;
  return { round: j + 1, afterAssign, afterUpdate, nextAssign, updateDrop: afterAssign - afterUpdate, assignDrop: afterUpdate - nextAssign, it };
});
/** staircase: A1, U1, A2, U2, ... (no repeated final point) */
export const STAIRS: { label: string; v: number; round: number; kind: 'assign' | 'update' }[] = HALF.flatMap((h) => [
  { label: `A${h.round}`, v: h.afterAssign, round: h.round, kind: 'assign' as const },
  { label: `U${h.round}`, v: h.afterUpdate, round: h.round, kind: 'update' as const },
]);

/* ---------- 4. three more ways k-means fails ---------- */
export type Fail = { key: string; name: string; pts: P[]; truth: number[]; run: Run; purity: number; sizes: number[]; single: number; sSizes: number[]; note: string };
const agglomerate = (pts: P[], link: Linkage): { h: number; members: number[]; a: number; b: number }[] => {
  const live = new Map<number, number[]>(pts.map((_, i) => [i, [i]]));
  const out: { h: number; members: number[]; a: number; b: number }[] = [];
  const cd = (A: number[], B: number[]) => {
    if (link === 'single') { let m = Infinity; for (const i of A) for (const j of B) m = Math.min(m, dist(pts[i], pts[j])); return m; }
    if (link === 'complete') { let m = 0; for (const i of A) for (const j of B) m = Math.max(m, dist(pts[i], pts[j])); return m; }
    if (link === 'average') { let s = 0; for (const i of A) for (const j of B) s += dist(pts[i], pts[j]); return s / (A.length * B.length); }
    const ca: P = [mean(A.map((i) => pts[i][0])), mean(A.map((i) => pts[i][1]))], cb: P = [mean(B.map((i) => pts[i][0])), mean(B.map((i) => pts[i][1]))];
    return Math.sqrt((2 * A.length * B.length) / (A.length + B.length)) * dist(ca, cb);
  };
  let nid = pts.length;
  for (let s = 0; s < pts.length - 1; s++) {
    const ids = [...live.keys()].sort((x, y) => x - y);
    let best: [number, number] = [-1, -1], bd = Infinity;
    for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) { const d = cd(live.get(ids[x])!, live.get(ids[y])!); if (d < bd - 1e-12) { bd = d; best = [ids[x], ids[y]]; } }
    const members = [...live.get(best[0])!, ...live.get(best[1])!];
    live.delete(best[0]); live.delete(best[1]); live.set(nid, members);
    out.push({ h: bd, members, a: best[0], b: best[1] });
    nid++;
  }
  return out;
};
/** labels after cutting the generic merge list down to k clusters */
const cutLabels = (n: number, merges: { members: number[]; a: number; b: number }[], k: number) => {
  const owner = new Map<number, number[]>(Array.from({ length: n }, (_, i) => [i, [i]]));
  const top = new Set<number>(Array.from({ length: n }, (_, i) => i));
  for (let s = 0; s < n - k; s++) { const m = merges[s]; owner.set(n + s, m.members); top.delete(m.a); top.delete(m.b); top.add(n + s); }
  const lab = new Array<number>(n).fill(0);
  [...top].forEach((id, c) => owner.get(id)!.forEach((i) => { lab[i] = c; }));
  return lab;
};
const mkFail = (key: string, name: string, d: { pts: P[]; truth: number[] }, note: string): Fail => {
  const run = bestRun(d.pts, 2, 30);
  const lab = cutLabels(d.pts.length, agglomerate(d.pts, 'single'), 2);
  return {
    key, name, ...d, run, purity: purity(run.assign, d.truth), sizes: [0, 1].map((c) => run.assign.filter((a) => a === c).length),
    single: purity(lab, d.truth), sSizes: [0, 1].map((c) => lab.filter((a) => a === c).length), note,
  };
};
const spread = (() => {
  const r = rng(21), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 24; i++) { pts.push([-1.7 + 0.3 * gauss(r), 0.3 * gauss(r)]); truth.push(0); }
  for (let i = 0; i < 24; i++) { pts.push([1.3 + 1.25 * gauss(r), 1.25 * gauss(r)]); truth.push(1); }
  return { pts, truth };
})();
const stretched = (() => {
  const r = rng(22), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 22; i++) { pts.push([2.6 * gauss(r), 0.28 * gauss(r)]); truth.push(0); }
  for (let i = 0; i < 22; i++) { pts.push([2.6 * gauss(r), 1.5 + 0.28 * gauss(r)]); truth.push(1); }
  return { pts, truth };
})();
const rings = (() => {
  const r = rng(23), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 18; i++) { const t = (i / 18) * 2 * Math.PI + 0.1 * gauss(r), rr = 0.45 + 0.04 * gauss(r); pts.push([rr * Math.cos(t), rr * Math.sin(t)]); truth.push(0); }
  for (let i = 0; i < 30; i++) { const t = (i / 30) * 2 * Math.PI + 0.1 * gauss(r), rr = 1.7 + 0.07 * gauss(r); pts.push([rr * Math.cos(t), rr * Math.sin(t)]); truth.push(1); }
  return { pts, truth };
})();
export const FAILS: Fail[] = [
  mkFail('spread', 'tight group beside a loose one', spread, 'equal sizes, very different spread'),
  mkFail('stretched', 'two long strips', stretched, 'stretched groups'),
  mkFail('rings', 'ring inside a ring', rings, 'one group wraps the other'),
];

/* ---------- 5. single-linkage chaining over a thin bridge ---------- */
export const CHAIN = (() => {
  const r = rng(31), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 14; i++) { pts.push([-2.0 + 0.4 * gauss(r), 0.4 * gauss(r)]); truth.push(0); }
  for (let i = 0; i < 14; i++) { pts.push([2.0 + 0.4 * gauss(r), 0.4 * gauss(r)]); truth.push(1); }
  const bridge = 4;
  for (let i = 0; i < bridge; i++) { pts.push([-1.0 + (2.0 * (i + 0.5)) / bridge + 0.04 * gauss(r), 0.08 * gauss(r)]); truth.push(2); }
  pts.push([0.2, 2.6]); truth.push(3);
  const n = pts.length, withBridge = pts.map((_, i) => i < 28 || i === n - 1 ? true : true);
  void withBridge;
  const clean = pts.filter((_, i) => truth[i] < 2), cleanTruth = truth.filter((t) => t < 2);
  const per = (['single', 'complete', 'average', 'ward'] as Linkage[]).map((link) => {
    const m = agglomerate(pts, link), lab = cutLabels(n, m, 2);
    const sizes = [0, 1].map((c) => lab.filter((a) => a === c).length);
    const mc = agglomerate(clean, link), labc = cutLabels(clean.length, mc, 2);
    /* purity w.r.t. the two real groups only (bridge and stray points are not scored) */
    const keep = truth.map((t) => t < 2);
    const lab2 = lab.filter((_, i) => keep[i]);
    return {
      link, lab, sizes, heights: m.slice(-6).map((x) => x.h), purity: purity(lab2, cleanTruth), cleanPurity: purity(labc, cleanTruth),
      lastGap: m[n - 2].h - m[n - 3].h, strayAlone: sizes.some((s) => s === 1),
    };
  });
  return { pts, truth, per, n, nBridge: bridge };
})();

/* ---------- 6. clusters as a function of the cut height ---------- */
export const CUTSTEP = (['single', 'complete', 'average', 'ward'] as Linkage[]).reduce((acc, link) => {
  const t = TREES[link];
  /* life[k] = the stretch of heights for which a cut gives exactly k clusters */
  const life = (k: number) => (k === 1 ? Infinity : t.merges[N - k].h - t.merges[N - k - 1].h);
  const ks = [2, 3, 4, 5, 6, 7, 8];
  const best = ks.reduce((b, k) => (life(k) > life(b) ? k : b), 2);
  acc[link] = { link, maxH: t.maxH, heights: t.merges.map((m) => m.h), life: ks.map((k) => ({ k, life: life(k), lo: t.merges[N - k - 1].h, hi: t.merges[N - k].h })), best, ratio: life(best) / Math.max(1e-9, ks.filter((k) => k !== best).reduce((m, k) => Math.max(m, life(k)), 0)) };
  return acc;
}, {} as Record<Linkage, { link: Linkage; maxH: number; heights: number[]; life: { k: number; life: number; lo: number; hi: number }[]; best: number; ratio: number }>);
/** clusters left when the dendrogram is cut at height h (counts the merges at or below h) */
export const clustersAt = (link: Linkage, h: number) => N - CUTSTEP[link].heights.filter((x) => x <= h).length;

/* ---------- 7. mini-batch k-means: cost against quality ---------- */
const bigData = (n: number, seed: number): P[] => {
  const r = rng(seed), out: P[] = [];
  const C: [P, number][] = [[PTS.length ? RUN.cent[0] : [0, 0], 0.55], [RUN.cent[1], 0.55], [RUN.cent[2], 0.55]];
  for (let i = 0; i < n; i++) { const [c, s] = C[i % 3]; out.push([c[0] + s * gauss(r), c[1] + s * gauss(r)]); }
  return out;
};
export const MB_N = 12000;
const BIG = bigData(MB_N, 41);
export const MB_SHOW = BIG.filter((_, i) => i % 40 === 0);
export const MB_BATCHES = [10, 50, 200, 1000] as const;
export const MB_ITERS = 60;
const miniBatch = (pts: P[], init: P[], b: number, T: number, seed: number) => {
  const r = rng(seed), cent = init.map((c) => [...c] as P), cnt = cent.map(() => 0), trail: P[][] = [cent.map((c) => [...c] as P)];
  for (let t = 0; t < T; t++) {
    const idx = Array.from({ length: b }, () => Math.floor(r() * pts.length)), a = idx.map((i) => nearestOf(pts[i], cent));
    idx.forEach((i, j) => { const c = a[j]; cnt[c]++; const eta = 1 / cnt[c]; cent[c] = [cent[c][0] + eta * (pts[i][0] - cent[c][0]), cent[c][1] + eta * (pts[i][1] - cent[c][1])]; });
    trail.push(cent.map((c) => [...c] as P));
  }
  const assign = pts.map((p) => nearestOf(p, cent));
  return { cent, trail, inertia: sseOf(pts, assign, cent), ops: b * cent.length * T };
};
const MB_SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
export const MB = (() => {
  const full = MB_SEEDS.map((s) => { const init = initPlusPlus(BIG, K, s); const run = lloyd(BIG, init); return { inertia: run.inertia, ops: MB_N * K * run.iters.length, iters: run.iters.length, run }; });
  const fullIn = mean(full.map((f) => f.inertia)), fullOps = mean(full.map((f) => f.ops));
  const rows = MB_BATCHES.map((b) => {
    const runs = MB_SEEDS.map((s) => miniBatch(BIG, initPlusPlus(BIG, K, s), b, MB_ITERS, 100 + s));
    const ins = runs.map((x) => x.inertia), rel = ins.map((v, i) => v / full[i].inertia - 1);
    return { b, meanInertia: mean(ins), worse: mean(rel), worst: Math.max(...rel), best: Math.min(...rel), ops: runs[0].ops, saving: fullOps / runs[0].ops, trail: runs[0].trail, cent: runs[0].cent };
  });
  return { fullIn, fullOps, fullIters: mean(full.map((f) => f.iters)), rows, fullCent: full[0].run.cent, fullTrailStart: full[0].run.init, seeds: MB_SEEDS.length };
})();

/* ---------- 8. gap statistic ---------- */
export const GAP_KS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export const GAP_B = 30;
export const GAP = (() => {
  const lo: P = [Math.min(...PTS.map((p) => p[0])), Math.min(...PTS.map((p) => p[1]))], hi: P = [Math.max(...PTS.map((p) => p[0])), Math.max(...PTS.map((p) => p[1]))];
  const logW = (pts: P[], k: number) => Math.log(bestRun(pts, k, k === 1 ? 1 : 6, 300).inertia);
  const data = GAP_KS.map((k) => logW(PTS, k));
  const refSets = Array.from({ length: GAP_B }, (_, b) => { const r = rng(700 + b); return PTS.map((): P => [lo[0] + r() * (hi[0] - lo[0]), lo[1] + r() * (hi[1] - lo[1])]); });
  const refLogs = refSets.map((s) => GAP_KS.map((k) => logW(s, k)));
  const refMean = GAP_KS.map((_, i) => mean(refLogs.map((x) => x[i])));
  const refSd = GAP_KS.map((_, i) => sdOf(refLogs.map((x) => x[i])));
  const gap = GAP_KS.map((_, i) => refMean[i] - data[i]);
  const s = refSd.map((x) => x * Math.sqrt(1 + 1 / GAP_B));
  /* Tibshirani rule: the smallest k with gap(k) >= gap(k+1) - s(k+1) */
  let pick: number = GAP_KS[GAP_KS.length - 1];
  for (let i = 0; i < GAP_KS.length - 1; i++) if (gap[i] >= gap[i + 1] - s[i + 1]) { pick = GAP_KS[i]; break; }
  const argmax = GAP_KS[gap.indexOf(Math.max(...gap))];
  return { data, refMean, refSd, gap, s, pick, argmax, refExample: refSets[0], refSil: byK(3).inertia };
})();
export { NIT };
