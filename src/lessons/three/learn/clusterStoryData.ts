/**
 * Data and exact computations for the clustering story lesson (lc-kmeans-hierarchical-clustering).
 *  - 30 customers described by two numbers only: visits per month and monthly spend (₹ hundred). No labels are
 *    given to the algorithms; the hidden group each customer was drawn from is kept ONLY to score the result.
 *  - Features are standardised on all 30 customers (unsupervised: there is no train/test split to protect).
 *  - Everything the lesson quotes (Lloyd iterations, inertia per iteration, bad/good starts, k-means++ statistics,
 *    elbow, silhouette, the limits datasets, agglomerative merges for four linkages, cuts, the new customer) is
 *    computed here with real implementations.
 */

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, v) => a + (v - m) ** 2, 0) / xs.length); };

export type P = [number, number];
export const d2 = (a: P, b: P) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const dist = (a: P, b: P) => Math.sqrt(d2(a, b));

/* ---------- the 30 customers ---------- */
export type Cust = { id: number; visits: number; spend: number; z: P; g: number };
const GROUPS: { c: [number, number]; s: [number, number] }[] = [
  { c: [5, 22], s: [1.9, 8] },   // occasional shoppers
  { c: [15, 50], s: [2.4, 10] }, // regular shoppers
  { c: [9, 98], s: [2.2, 13] },  // big spenders
];
const rawCust = (() => {
  const r = rng(11), out: { visits: number; spend: number; g: number }[] = [];
  for (let i = 0; i < 30; i++) {
    const g = i % 3, G = GROUPS[g];
    out.push({ g, visits: Math.max(1, Math.round(G.c[0] + G.s[0] * gauss(r))), spend: Math.max(5, Math.round(G.c[1] + G.s[1] * gauss(r))) });
  }
  return out;
})();
export const SCALE = {
  mv: mean(rawCust.map((c) => c.visits)), ms: mean(rawCust.map((c) => c.spend)),
  sv: sd(rawCust.map((c) => c.visits)), ss: sd(rawCust.map((c) => c.spend)),
};
export const CUST: Cust[] = rawCust.map((c, id) => ({ id, ...c, z: [(c.visits - SCALE.mv) / SCALE.sv, (c.spend - SCALE.ms) / SCALE.ss] }));
export const PTS: P[] = CUST.map((c) => c.z);
export const N = CUST.length;
export const RAW_RANGE = {
  visits: [Math.min(...CUST.map((c) => c.visits)), Math.max(...CUST.map((c) => c.visits))],
  spend: [Math.min(...CUST.map((c) => c.spend)), Math.max(...CUST.map((c) => c.spend))],
};
/** how much of the raw squared distance comes from spend (before scaling) between two random customers */
export const RAW_SHARE_SPEND = (() => {
  let a = 0, b = 0;
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { a += (CUST[i].spend - CUST[j].spend) ** 2; b += (CUST[i].visits - CUST[j].visits) ** 2; }
  return a / (a + b);
})();

/** how well a clustering matches the hidden groups: each cluster votes for its majority group (purity) */
export const purity = (assign: number[], truth: number[]) => {
  const m = new Map<number, Map<number, number>>();
  assign.forEach((c, i) => { const mm = m.get(c) ?? new Map<number, number>(); mm.set(truth[i], (mm.get(truth[i]) ?? 0) + 1); m.set(c, mm); });
  let ok = 0; m.forEach((mm) => { ok += Math.max(...mm.values()); });
  return ok / assign.length;
};
const TRUTH = CUST.map((c) => c.g);

/* ---------- Lloyd's algorithm ---------- */
export type Iter = { cent: P[]; assign: number[]; inertia: number; next: P[]; changed: number; moved: number };
export type Run = { iters: Iter[]; cent: P[]; assign: number[]; inertia: number; init: P[] };
const nearest = (p: P, cent: P[]) => { let b = 0, bd = Infinity; cent.forEach((c, j) => { const d = d2(p, c); if (d < bd) { bd = d; b = j; } }); return b; };
const sse = (pts: P[], assign: number[], cent: P[]) => pts.reduce((s, p, i) => s + d2(p, cent[assign[i]]), 0);
export function lloyd(pts: P[], init: P[], maxIt = 60): Run {
  let cent = init.map((c) => [...c] as P), prev: number[] | null = null;
  const iters: Iter[] = [];
  for (let it = 0; it < maxIt; it++) {
    const assign = pts.map((p) => nearest(p, cent));
    const changed = prev ? assign.filter((a, i) => a !== prev![i]).length : pts.length;
    const inertia = sse(pts, assign, cent);
    const next = cent.map((c, j) => {
      const m = pts.filter((_, i) => assign[i] === j);
      return m.length ? ([mean(m.map((p) => p[0])), mean(m.map((p) => p[1]))] as P) : c;
    });
    const moved = cent.reduce((s, c, j) => s + dist(c, next[j]), 0);
    iters.push({ cent, assign, inertia, next, changed, moved });
    if (prev && changed === 0) break;
    prev = assign; cent = next;
  }
  const last = iters[iters.length - 1];
  return { iters, cent: last.cent, assign: last.assign, inertia: last.inertia, init: init.map((c) => [...c] as P) };
}
export function initRandom(pts: P[], k: number, seed: number): P[] {
  const r = rng(seed), idx: number[] = [];
  while (idx.length < k) { const i = Math.floor(r() * pts.length); if (!idx.includes(i)) idx.push(i); }
  return idx.map((i) => [...pts[i]] as P);
}
export function initPlusPlus(pts: P[], k: number, seed: number): P[] {
  const r = rng(seed), cent: P[] = [[...pts[Math.floor(r() * pts.length)]] as P];
  while (cent.length < k) {
    const w = pts.map((p) => Math.min(...cent.map((c) => d2(p, c))));
    const tot = w.reduce((a, b) => a + b, 0);
    let u = r() * tot, pick = w.length - 1;
    for (let i = 0; i < w.length; i++) { u -= w[i]; if (u <= 0) { pick = i; break; } }
    cent.push([...pts[pick]] as P);
  }
  return cent;
}
const bestOf = (pts: P[], k: number, tries = 20): Run => {
  let best: Run | null = null;
  for (let s = 1; s <= tries; s++) { const r = lloyd(pts, initPlusPlus(pts, k, 500 + s)); if (!best || r.inertia < best.inertia - 1e-12) best = r; }
  return best!;
};

/* ---------- silhouette ---------- */
export function silhouette(pts: P[], assign: number[]) {
  const ks = [...new Set(assign)];
  const s = pts.map((p, i) => {
    const own = pts.filter((_, j) => j !== i && assign[j] === assign[i]);
    if (!own.length) return 0;
    const a = mean(own.map((q) => dist(p, q)));
    const b = Math.min(...ks.filter((c) => c !== assign[i]).map((c) => mean(pts.filter((_, j) => assign[j] === c).map((q) => dist(p, q)))));
    return (b - a) / Math.max(a, b);
  });
  return { per: s, mean: mean(s) };
}

/* ---------- the running k = 3 story ---------- */
export const K = 3;
const BEST = bestOf(PTS, K, 30);
export const BEST_INERTIA = BEST.inertia;
const reaches = (r: Run) => Math.abs(r.inertia - BEST.inertia) < 1e-6;
const randRuns = Array.from({ length: 300 }, (_, i) => ({ seed: i + 1, run: lloyd(PTS, initRandom(PTS, K, i + 1)) }));
const ppRuns = Array.from({ length: 300 }, (_, i) => ({ seed: i + 1, run: lloyd(PTS, initPlusPlus(PTS, K, i + 1)) }));
/** the main walk-through: first random start that reaches the best answer after at least 5 rounds */
const MAIN_SEED = (randRuns.find((x) => reaches(x.run) && x.run.iters.length >= 5) ?? randRuns.find((x) => reaches(x.run))!).seed;
export const RUN = randRuns[MAIN_SEED - 1].run;
export const NIT = RUN.iters.length;
/** the unluckiest random start: converges to the worst inertia of 300 */
const BAD = randRuns.reduce((b, c) => (c.run.inertia > b.run.inertia ? c : b));
/** a k-means++ start, the first seed that reaches the best answer */
const PP = ppRuns.find((x) => reaches(x.run))!;
export const RUN_BAD = BAD.run, RUN_PP = PP.run, RUN_GOOD = RUN;
export const INITS = [
  { key: 'good', name: 'lucky random start', run: RUN_GOOD },
  { key: 'bad', name: 'unlucky random start', run: RUN_BAD },
  { key: 'pp', name: 'k-means++ start', run: RUN_PP },
] as const;
export type InitKey = (typeof INITS)[number]['key'];
export const INIT_STATS = {
  runs: 300,
  randBest: randRuns.filter((x) => reaches(x.run)).length,
  ppBest: ppRuns.filter((x) => reaches(x.run)).length,
  randMeanIters: mean(randRuns.map((x) => x.run.iters.length)),
  ppMeanIters: mean(ppRuns.map((x) => x.run.iters.length)),
  randWorst: BAD.run.inertia,
  distinct: new Set(randRuns.map((x) => x.run.inertia.toFixed(4))).size,
};
export const FINAL_SIZES = [0, 1, 2].map((c) => RUN.assign.filter((a) => a === c).length);
export const FINAL_PURITY = purity(RUN.assign, TRUTH);
export const BAD_PURITY = purity(RUN_BAD.assign, TRUTH);
/** inertia after the very first assignment vs the last, and the biggest one-round drop */
export const INERTIA_DROPS = RUN.iters.map((it, i) => (i === 0 ? 0 : RUN.iters[i - 1].inertia - it.inertia));
export const TOTAL_VAR = sse(PTS, PTS.map(() => 0), [[mean(PTS.map((p) => p[0])), mean(PTS.map((p) => p[1]))]]);
/** the starting centres as customers, for the readout */
export const INIT_IDS = RUN.init.map((c) => PTS.findIndex((p) => p[0] === c[0] && p[1] === c[1]));

/* ---------- choosing k: elbow + silhouette ---------- */
export const KS_ALL = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export const KS_PILL = [2, 3, 4, 5] as const;
export const BY_K = KS_ALL.map((k) => {
  const r = bestOf(PTS, k, 20), sil = k >= 2 ? silhouette(PTS, r.assign) : null;
  return { k, run: r, inertia: r.inertia, sil: sil ? sil.mean : null, assign: r.assign, cent: r.cent, purity: purity(r.assign, TRUTH), sizes: Array.from({ length: k }, (_, c) => r.assign.filter((a) => a === c).length) };
});
export const byK = (k: number) => BY_K.find((b) => b.k === k)!;
export const K_SIL = BY_K.filter((b) => b.sil !== null).reduce((b, c) => (c.sil! > b.sil! ? c : b)).k;
/** the elbow: the k after which the extra drop is smaller than half of the previous drop */
export const DROPS = BY_K.map((b, i) => (i === 0 ? 0 : BY_K[i - 1].inertia - b.inertia));
export const K_ELBOW = (() => { for (let k = 2; k < 8; k++) if (DROPS[k] < 0.5 * DROPS[k - 1]) return k; return 3; })();

/* ---------- limits of k-means on three small extra datasets ---------- */
export type Lim = { key: string; name: string; pts: P[]; truth: number[]; k: number; run: Run; purity: number; sizes: number[]; note: Record<string, number | boolean> };
const moons = (() => {
  const r = rng(5), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 20; i++) {
    const t = (i / 19) * Math.PI;
    pts.push([Math.cos(t) + 0.07 * gauss(r), Math.sin(t) + 0.07 * gauss(r)]); truth.push(0);
    pts.push([1 - Math.cos(t) + 0.07 * gauss(r), 0.4 - Math.sin(t) + 0.07 * gauss(r)]); truth.push(1);
  }
  return { pts, truth };
})();
const sizes = (() => {
  const r = rng(8), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 44; i++) { pts.push([0.95 * gauss(r), 0.95 * gauss(r)]); truth.push(0); }
  for (let i = 0; i < 8; i++) { pts.push([3.4 + 0.22 * gauss(r), 0.3 + 0.22 * gauss(r)]); truth.push(1); }
  return { pts, truth };
})();
const outl = (() => {
  const r = rng(13), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 16; i++) { pts.push([-1.6 + 0.4 * gauss(r), 0.4 * gauss(r)]); truth.push(0); }
  for (let i = 0; i < 16; i++) { pts.push([1.6 + 0.4 * gauss(r), 0.4 * gauss(r)]); truth.push(1); }
  pts.push([7.2, 5.4], [7.8, 6.1], [6.9, 6.3]); truth.push(2, 2, 2);
  return { pts, truth };
})();
const mkLim = (key: string, name: string, d: { pts: P[]; truth: number[] }, k: number): Lim => {
  const run = bestOf(d.pts, k, 30);
  return { key, name, ...d, k, run, purity: purity(run.assign, d.truth), sizes: Array.from({ length: k }, (_, c) => run.assign.filter((a) => a === c).length), note: {} };
};
export const LIMS: Lim[] = [mkLim('moons', 'two crescents', moons, 2), mkLim('sizes', 'one big, one small', sizes, 2), mkLim('outliers', 'two groups and outliers', outl, 2)];
export const LIM_NOTES = {
  /** crescents: fraction of each true crescent that sits in one k-means cluster */
  moonsMixed: (() => { const l = LIMS[0]; return [0, 1].map((g) => { const m = l.run.assign.filter((_, i) => l.truth[i] === g); return Math.max(m.filter((a) => a === 0).length, m.filter((a) => a === 1).length) / m.length; }); })(),
  /** sizes: how many of the 8 small-cluster points are in their own cluster; how many big-cluster points were pulled in */
  sizesSmallOwn: (() => { const l = LIMS[1]; const c = l.run.assign.filter((_, i) => l.truth[i] === 1); const maj = c.filter((a) => a === 1).length >= c.length / 2 ? 1 : 0; return { maj, small: c.filter((a) => a === maj).length, pulled: l.run.assign.filter((a, i) => l.truth[i] === 0 && a === maj).length, bigTotal: l.truth.filter((t) => t === 0).length }; })(),
  /** outliers: do the two real groups still end up in different clusters? */
  outSplit: (() => { const l = LIMS[2]; const a = l.run.assign; const g0 = a.filter((_, i) => l.truth[i] === 0), g1 = a.filter((_, i) => l.truth[i] === 1); const m0 = g0.filter((x) => x === 0).length >= g0.length / 2 ? 0 : 1, m1 = g1.filter((x) => x === 0).length >= g1.length / 2 ? 0 : 1; return { separate: m0 !== m1, outlierCluster: a.slice(-3) }; })(),
};
/** the same outlier data run with k = 3, to show the cure is not simply "more clusters" */
export const OUT_K3 = (() => { const l = LIMS[2]; const run = bestOf(l.pts, 3, 30); return { run, purity: purity(run.assign, l.truth) }; })();

/* ---------- agglomerative (hierarchical) clustering ---------- */
export type Linkage = 'single' | 'complete' | 'average' | 'ward';
export const LINKS: Linkage[] = ['single', 'complete', 'average', 'ward'];
export const LINK_NAME: Record<Linkage, string> = { single: 'single (closest pair)', complete: 'complete (farthest pair)', average: 'average (all pairs)', ward: 'Ward (least extra spread)' };
export type Merge = { id: number; a: number; b: number; h: number; members: number[] };
const clusterDist = (A: number[], B: number[], link: Linkage): number => {
  const ds = A.flatMap((i) => B.map((j) => dist(PTS[i], PTS[j])));
  if (link === 'single') return Math.min(...ds);
  if (link === 'complete') return Math.max(...ds);
  if (link === 'average') return mean(ds);
  const ca: P = [mean(A.map((i) => PTS[i][0])), mean(A.map((i) => PTS[i][1]))], cb: P = [mean(B.map((i) => PTS[i][0])), mean(B.map((i) => PTS[i][1]))];
  return Math.sqrt((2 * A.length * B.length) / (A.length + B.length)) * dist(ca, cb);
};
export function agglo(link: Linkage) {
  const live = new Map<number, number[]>(PTS.map((_, i) => [i, [i]]));
  const merges: Merge[] = [];
  for (let step = 0; step < N - 1; step++) {
    let best: [number, number] = [-1, -1], bd = Infinity;
    const ids = [...live.keys()].sort((x, y) => x - y);
    for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) {
      const d = clusterDist(live.get(ids[x])!, live.get(ids[y])!, link);
      if (d < bd - 1e-12) { bd = d; best = [ids[x], ids[y]]; }
    }
    const id = N + step, members = [...live.get(best[0])!, ...live.get(best[1])!].sort((p, q) => p - q);
    live.delete(best[0]); live.delete(best[1]); live.set(id, members);
    merges.push({ id, a: best[0], b: best[1], h: bd, members });
  }
  /* dendrogram layout: leaves left to right in merge order, parents above the middle of the children */
  const kids = new Map<number, [number, number]>(merges.map((m) => [m.id, [m.a, m.b]]));
  const order: number[] = [];
  const walk = (n: number) => { const c = kids.get(n); if (!c) { order.push(n); return; } walk(c[0]); walk(c[1]); };
  walk(merges[merges.length - 1].id);
  const x = new Map<number, number>(order.map((leaf, i) => [leaf, i]));
  merges.forEach((m) => x.set(m.id, (x.get(m.a)! + x.get(m.b)!) / 2));
  const hOf = (n: number) => (n < N ? 0 : merges[n - N].h);
  const labelsAt = (k: number): number[] => {
    const lab = PTS.map((_, i) => i);
    const owner = new Map<number, number[]>(PTS.map((_, i) => [i, [i]]));
    for (let s = 0; s < N - k; s++) { const m = merges[s]; owner.set(m.id, m.members); }
    const top = new Set<number>(PTS.map((_, i) => i));
    for (let s = 0; s < N - k; s++) { top.delete(merges[s].a); top.delete(merges[s].b); top.add(merges[s].id); }
    const ids = [...top].sort((p, q) => Math.min(...owner.get(p)!) - Math.min(...owner.get(q)!));
    ids.forEach((id, c) => owner.get(id)!.forEach((i) => { lab[i] = c; }));
    return lab;
  };
  const cutH = (k: number) => (k <= 1 ? merges[N - 2].h * 1.08 : (merges[N - k - 1].h + merges[N - k].h) / 2);
  return { link, merges, order, x, hOf, labelsAt, cutH, maxH: merges[N - 2].h };
}
export type Tree = ReturnType<typeof agglo>;
export const TREES: Record<Linkage, Tree> = { single: agglo('single'), complete: agglo('complete'), average: agglo('average'), ward: agglo('ward') };
export const treeInfo = (l: Linkage, k = 3) => {
  const t = TREES[l], lab = t.labelsAt(k);
  return {
    lab, purity: purity(lab, TRUTH), cutH: t.cutH(k), maxH: t.maxH,
    sizes: Array.from({ length: k }, (_, c) => lab.filter((a) => a === c).length),
    jump: k >= 2 ? t.merges[N - k].h - t.merges[N - k - 1].h : 0,
    lastTwo: [t.merges[N - 3].h, t.merges[N - 2].h],
  };
};
export const LINK_INFO = LINKS.map((l) => ({ link: l, ...treeInfo(l, 3) }));
export const CUT_INFO = KS_PILL.map((k) => ({ k, ...treeInfo('average', k) }));
/** do k-means (k = 3) and average-linkage hierarchical agree on which customers belong together? */
export const AGREE = (() => {
  const a = RUN.assign, b = TREES.average.labelsAt(3);
  let same = 0, tot = 0;
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { tot++; if ((a[i] === a[j]) === (b[i] === b[j])) same++; }
  return same / tot;
})();

/* ---------- a new customer: which cluster does it join? ---------- */
export const NEWC = { visits: 12, spend: 60 };
export const NEWZ: P = [(NEWC.visits - SCALE.mv) / SCALE.sv, (NEWC.spend - SCALE.ms) / SCALE.ss];
export const NEW_D = RUN.cent.map((c) => dist(NEWZ, c));
export const NEW_K = NEW_D.indexOf(Math.min(...NEW_D));
/** hierarchical: average distance from the new point to every member of each average-linkage cluster */
export const NEW_H = (() => {
  const lab = TREES.average.labelsAt(3);
  const d = [0, 1, 2].map((c) => mean(PTS.filter((_, i) => lab[i] === c).map((p) => dist(NEWZ, p))));
  return { d, best: d.indexOf(Math.min(...d)), lab };
})();
/** cluster centres back in the original units (visits, spend), for plain-language names */
export const CENT_RAW = RUN.cent.map((c) => ({ visits: c[0] * SCALE.sv + SCALE.mv, spend: c[1] * SCALE.ss + SCALE.ms }));
/** time and cost: points × centres × iterations distance computations */
export const COST = { n: N, k: K, iters: NIT, ops: N * K * NIT };

if (typeof process !== 'undefined' && process.argv[1]?.includes('clusterStoryData')) {
  const f = (v: number) => v.toFixed(3);
  console.log('customers', CUST.map((c) => `${c.id}:g${c.g} ${c.visits}v ${c.spend}h`).join(' | '));
  console.log('scale', SCALE, 'ranges', RAW_RANGE, 'rawShareSpend', f(RAW_SHARE_SPEND));
  console.log('best inertia', f(BEST_INERTIA), 'total var', f(TOTAL_VAR), 'main seed', MAIN_SEED, 'init ids', INIT_IDS, 'NIT', NIT);
  console.log('iters', RUN.iters.map((it, i) => `${i + 1}: J=${f(it.inertia)} changed=${it.changed} moved=${f(it.moved)}`).join(' | '));
  console.log('final sizes', FINAL_SIZES, 'purity', FINAL_PURITY, 'centres raw', CENT_RAW);
  console.log('bad seed', BAD.seed, 'iters', RUN_BAD.iters.length, 'inertia', f(RUN_BAD.inertia), 'purity', BAD_PURITY, 'sizes', [0, 1, 2].map((c) => RUN_BAD.assign.filter((a) => a === c).length));
  console.log('pp seed', PP.seed, 'iters', RUN_PP.iters.length, 'inertia', f(RUN_PP.inertia));
  console.log('stats', INIT_STATS);
  console.log('BY_K', BY_K.map((b) => `k${b.k}: J=${f(b.inertia)} sil=${b.sil === null ? '-' : f(b.sil)} pur=${b.purity.toFixed(2)} sizes=${b.sizes}`).join(' | '), 'K_SIL', K_SIL, 'K_ELBOW', K_ELBOW, 'drops', DROPS.map(f).join(','));
  console.log('LIMS', LIMS.map((l) => `${l.key}: J=${f(l.run.inertia)} purity=${l.purity.toFixed(2)} sizes=${l.sizes}`), LIM_NOTES, 'OUT_K3', OUT_K3.purity, OUT_K3.run.assign.join(''));
  console.log('LINK_INFO', LINK_INFO.map((l) => `${l.link}: purity=${l.purity.toFixed(2)} sizes=${l.sizes} cutH=${f(l.cutH)} max=${f(l.maxH)} jump=${f(l.jump)} last2=${l.lastTwo.map(f)}`));
  console.log('CUT_INFO', CUT_INFO.map((c) => `k${c.k}: purity=${c.purity.toFixed(2)} sizes=${c.sizes} cutH=${f(c.cutH)}`));
  console.log('avg merges first 5 / last 3', TREES.average.merges.slice(0, 5).map((m) => f(m.h)), TREES.average.merges.slice(-3).map((m) => f(m.h)), 'AGREE', f(AGREE));
  console.log('new', NEWZ, 'dists', NEW_D.map(f), NEW_K, 'hier', NEW_H.d.map(f), NEW_H.best);
}
