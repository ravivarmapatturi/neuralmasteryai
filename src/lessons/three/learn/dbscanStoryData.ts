/**
 * Data and exact computations for the DBSCAN / HDBSCAN story lesson (lc-dbscan-hdbscan).
 *  - 118 GPS pings from delivery bikes (km east / north of the depot): two curved roads (crescents), one market square
 *    (blob) and 8 stray pings (noise). The hidden group of each ping is kept ONLY to score the results.
 *  - Real k-means, real DBSCAN (core / border / noise, BFS waves), k-distance plot with an elbow, a grid index with a
 *    distance-check counter, and a simplified but real HDBSCAN (core distance, mutual reachability, Prim minimum
 *    spanning tree, single-linkage tree, condensed tree, stability selection).
 *  - Everything the lesson quotes is computed here; nothing is typed in by hand except the dataset recipe and the knob values.
 */

export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
export const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export type P = [number, number];
export const d2 = (a: P, b: P) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const dist = (a: P, b: P) => Math.sqrt(d2(a, b));

/* ---------- the running dataset ---------- */
export type DS = { pts: P[]; truth: number[] };
const crescents = (): DS => {
  const r = rng(21), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 40; i++) {
    const t = (Math.PI * i) / 39;
    pts.push([(Math.cos(t) - 0.5) * 1.4 + 0.085 * gauss(r), (Math.sin(t) - 0.25) * 1.4 + 0.75 + 0.085 * gauss(r)]); truth.push(0);
  }
  for (let i = 0; i < 40; i++) {
    const t = (Math.PI * i) / 39;
    pts.push([(1 - Math.cos(t) - 0.5) * 1.4 + 0.085 * gauss(r), (0.5 - Math.sin(t) - 0.25) * 1.4 + 0.75 + 0.085 * gauss(r)]); truth.push(1);
  }
  for (let i = 0; i < 30; i++) { pts.push([-0.4 + 0.2 * gauss(r), -1.7 + 0.2 * gauss(r)]); truth.push(2); }
  const keep: P[] = [];
  let guard = 0;
  while (keep.length < 8 && guard++ < 5000) {
    const q: P = [(r() * 2 - 1) * 2.35, (r() * 2 - 1) * 2.35];
    if (pts.some((p) => dist(p, q) < 0.5)) continue;
    if (keep.some((p) => dist(p, q) < 0.9)) continue;
    keep.push(q);
  }
  keep.forEach((q) => { pts.push(q); truth.push(-1); });
  return { pts, truth };
};
export const MAIN = crescents();
export const PTS = MAIN.pts;
export const TRUTH = MAIN.truth;
export const N = PTS.length;
export const N_NOISE_TRUE = TRUTH.filter((t) => t < 0).length;
export const GROUP_SIZES = [0, 1, 2].map((g) => TRUTH.filter((t) => t === g).length);

/** how well a labelling matches the hidden groups: greedy one-to-one matching of found clusters to true groups,
 *  counted over the true-group points only (the stray pings are not scored). Returns the fraction matched. */
export function agree(labels: number[], truth: number[]) {
  const gs = [...new Set(truth.filter((t) => t >= 0))], ls = [...new Set(labels.filter((l) => l >= 0))];
  const ov = new Map<string, number>();
  labels.forEach((l, i) => { if (l >= 0 && truth[i] >= 0) ov.set(`${truth[i]}|${l}`, (ov.get(`${truth[i]}|${l}`) ?? 0) + 1); });
  const usedG = new Set<number>(), usedL = new Set<number>();
  let ok = 0;
  for (let s = 0; s < Math.min(gs.length, ls.length); s++) {
    let best = -1, bg = -1, bl = -1;
    gs.forEach((g) => ls.forEach((l) => { if (usedG.has(g) || usedL.has(l)) return; const v = ov.get(`${g}|${l}`) ?? 0; if (v > best) { best = v; bg = g; bl = l; } }));
    if (best < 0) break;
    usedG.add(bg); usedL.add(bl); ok += best;
  }
  return ok / truth.filter((t) => t >= 0).length;
}

/* ---------- k-means (for the "why not k-means" step) ---------- */
const nearestC = (p: P, cent: P[]) => { let b = 0, bd = Infinity; cent.forEach((c, j) => { const d = d2(p, c); if (d < bd) { bd = d; b = j; } }); return b; };
function lloyd(pts: P[], init: P[]) {
  let cent = init.map((c) => [...c] as P), assign: number[] = [];
  for (let it = 0; it < 80; it++) {
    const a = pts.map((p) => nearestC(p, cent));
    const next = cent.map((c, j) => { const m = pts.filter((_, i) => a[i] === j); return m.length ? ([mean(m.map((p) => p[0])), mean(m.map((p) => p[1]))] as P) : c; });
    const same = a.length === assign.length && a.every((v, i) => v === assign[i]);
    assign = a; cent = next;
    if (same) break;
  }
  const inertia = pts.reduce((s, p, i) => s + d2(p, cent[assign[i]]), 0);
  return { assign, cent, inertia };
}
export function kmeansBest(pts: P[], k: number, tries = 25) {
  let best: ReturnType<typeof lloyd> | null = null;
  for (let s = 1; s <= tries; s++) {
    const r = rng(900 + s), c0: P[] = [[...pts[Math.floor(r() * pts.length)]] as P];
    while (c0.length < k) {
      const w = pts.map((p) => Math.min(...c0.map((c) => d2(p, c)))), tot = w.reduce((a, b) => a + b, 0);
      let u = r() * tot, pick = w.length - 1;
      for (let i = 0; i < w.length; i++) { u -= w[i]; if (u <= 0) { pick = i; break; } }
      c0.push([...pts[pick]] as P);
    }
    const run = lloyd(pts, c0);
    if (!best || run.inertia < best.inertia - 1e-12) best = run;
  }
  return best!;
}
export const KM = kmeansBest(PTS, 3);
export const KM_MATCH = agree(KM.assign, TRUTH);
export const KM_SIZES = [0, 1, 2].map((c) => KM.assign.filter((a) => a === c).length);
/** share of each crescent that lands in its single largest k-means cluster */
export const KM_CRESCENT_SPLIT = [0, 1].map((g) => {
  const m = KM.assign.filter((_, i) => TRUTH[i] === g);
  return Math.max(...[0, 1, 2].map((c) => m.filter((a) => a === c).length)) / m.length;
});

/* ---------- DBSCAN ---------- */
export type Kind = 0 | 1 | 2; // 0 core, 1 border, 2 noise
export function neighbours(pts: P[], eps: number): number[][] {
  return pts.map((p) => { const out: number[] = []; pts.forEach((q, j) => { if (dist(p, q) <= eps) out.push(j); }); return out; });
}
export function dbscan(pts: P[], eps: number, minPts: number) {
  const nb = neighbours(pts, eps), n = pts.length;
  const core = nb.map((l) => l.length >= minPts);
  const labels = new Array<number>(n).fill(-1);
  let k = 0;
  for (let i = 0; i < n; i++) {
    if (labels[i] !== -1 || !core[i]) continue;
    labels[i] = k;
    const q = [i];
    while (q.length) {
      const c = q.shift()!;
      if (!core[c]) continue;
      nb[c].forEach((j) => { if (labels[j] === -1) { labels[j] = k; q.push(j); } });
    }
    k++;
  }
  const kind: Kind[] = labels.map((l, i) => (core[i] ? 0 : l >= 0 ? 1 : 2));
  return {
    labels, kind, k, nb, core, eps, minPts,
    nCore: kind.filter((x) => x === 0).length, nBorder: kind.filter((x) => x === 1).length, nNoise: kind.filter((x) => x === 2).length,
  };
}
export type Db = ReturnType<typeof dbscan>;
export const dbStats = (pts: P[], truth: number[], eps: number, mp: number) => {
  const r = dbscan(pts, eps, mp);
  return { ...r, match: agree(r.labels, truth), strayCaught: r.labels.filter((l, i) => truth[i] < 0 && l < 0).length, goodLost: r.labels.filter((l, i) => truth[i] >= 0 && l < 0).length };
};

/* ---------- the knobs ---------- */
export const MINPTS = 5;
export const EPS_SET = [0.15, 0.4, 0.9] as const;
export const EPS_NAME = ['too small', 'about right', 'too large'] as const;
export const MP_SET = [3, 5, 12] as const;
export const EPS = EPS_SET[1];
export const DB = dbStats(PTS, TRUTH, EPS, MINPTS);
export const GRID_RES = EPS_SET.map((e) => MP_SET.map((m) => dbStats(PTS, TRUTH, e, m)));
export const gridRes = (eps: number, mp: number) => GRID_RES[EPS_SET.indexOf(eps as (typeof EPS_SET)[number])][MP_SET.indexOf(mp as (typeof MP_SET)[number])];
/** the single window of eps (step 0.01) around the default that gives a perfect match, to show how wide the good range is */
export const EPS_WINDOW = (() => {
  const good: number[] = [];
  for (let e = 0.05; e <= 1.2; e += 0.01) { const s = dbStats(PTS, TRUTH, e, MINPTS); if (s.k === 3 && s.match >= DB.match - 1e-9) good.push(Math.round(e * 100) / 100); }
  return { lo: Math.min(...good), hi: Math.max(...good), count: good.length };
})();

/* ---------- examples for the neighbourhood step ---------- */
const firstWhere = (f: (i: number) => boolean) => { for (let i = 0; i < N; i++) if (f(i)) return i; return 0; };
export const EX_CORE = firstWhere((i) => DB.kind[i] === 0 && TRUTH[i] === 2);
export const EX_BORDER = firstWhere((i) => DB.kind[i] === 1);
export const EX_NOISE = firstWhere((i) => DB.kind[i] === 2);
export const EX = [EX_CORE, EX_BORDER, EX_NOISE];
export const EX_COUNT = EX.map((i) => DB.nb[i].length);
/** for the border example: the core point that claims it */
export const BORDER_OWNER = DB.nb[EX_BORDER].find((j) => DB.core[j])!;

/* ---------- BFS waves from a seed core point of each cluster ---------- */
export const SEED = Array.from({ length: DB.k }, (_, c) => {
  const cores = DB.labels.map((l, i) => (l === c && DB.core[i] ? i : -1)).filter((i) => i >= 0);
  return cores[0];
});
export const WAVE: number[] = (() => {
  const w = new Array<number>(N).fill(-1);
  SEED.forEach((s, c) => {
    w[s] = 0;
    let front = [s], t = 0;
    while (front.length) {
      t++;
      const next: number[] = [];
      front.forEach((a) => DB.nb[a].forEach((j) => {
        if (w[j] === -1 && DB.labels[j] === c) { w[j] = t; if (DB.core[j]) next.push(j); }
      }));
      front = next;
    }
  });
  return w;
})();
export const WAVES_OF = (c: number) => Math.max(...WAVE.filter((_, i) => DB.labels[i] === c));
export const WAVE_COUNT = Array.from({ length: DB.k }, (_, c) => WAVES_OF(c));
export const WAVE_SIZES = (c: number) => Array.from({ length: WAVES_OF(c) + 1 }, (_, t) => WAVE.filter((v, i) => v === t && DB.labels[i] === c).length);
export const CLUSTER_SIZES = Array.from({ length: DB.k }, (_, c) => DB.labels.filter((l) => l === c).length);

/* ---------- k-distance plot ---------- */
export function kDist(pts: P[], m: number) {
  const kd = pts.map((p) => { const ds = pts.map((q) => dist(p, q)).sort((a, b) => a - b); return ds[Math.min(ds.length - 1, m - 1)]; });
  const order = kd.map((_, i) => i).sort((a, b) => kd[a] - kd[b]);
  const sorted = order.map((i) => kd[i]);
  /* elbow: the point farthest from the straight line joining the first and last points of the curve (both axes scaled 0..1) */
  const nn = sorted.length, y0 = sorted[0], y1 = sorted[nn - 1];
  let best = 0, bi = 0;
  sorted.forEach((y, i) => {
    const x = i / (nn - 1), yn = (y - y0) / (y1 - y0 || 1);
    const d = Math.abs(yn - x) / Math.SQRT2;
    if (d > best) { best = d; bi = i; }
  });
  return { m, kd, order, sorted, elbowIdx: bi, elbow: sorted[bi] };
}
export const KD = MP_SET.map((m) => kDist(PTS, m));
export const kdFor = (m: number) => KD[MP_SET.indexOf(m as (typeof MP_SET)[number])];
export const KD_MAIN = kdFor(MINPTS);
export const KD_MAX = Math.max(...KD.map((k) => k.sorted[k.sorted.length - 1]));
export const KD_ABOVE = (m: number) => kdFor(m).kd.filter((v) => v > kdFor(m).elbow).length;
/** how many points have a k-distance at or below the chosen eps (these are the core points when k = minPts) */
export const KD_AT_EPS = KD_MAIN.kd.filter((v) => v <= EPS).length;

/** what you get if you simply take the elbow of the k-distance plot as eps */
export const ELBOW_DB = dbStats(PTS, TRUTH, KD_MAIN.elbow, MINPTS);

/* ---------- spatial index: distance checks, naive vs a grid with cell size eps ---------- */
export const COMPLEXITY = (() => {
  const cell = (v: number) => Math.floor(v / EPS);
  const g = new Map<string, number[]>();
  PTS.forEach((p, i) => { const key = `${cell(p[0])},${cell(p[1])}`; g.set(key, [...(g.get(key) ?? []), i]); });
  let checks = 0, same = true;
  const nb = PTS.map((p, i) => {
    const out: number[] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) (g.get(`${cell(p[0]) + dx},${cell(p[1]) + dy}`) ?? []).forEach((j) => { checks++; if (dist(p, PTS[j]) <= EPS) out.push(j); });
    return out.sort((a, b) => a - b).join() === DB.nb[i].join() ? out : (same = false, out);
  });
  const cellsUsed = g.size, maxPerCell = Math.max(...[...g.values()].map((v) => v.length));
  return { naive: N * N, naivePairs: (N * (N - 1)) / 2, grid: checks, cellsUsed, maxPerCell, same: same && nb.length === N, ratio: (N * N) / checks };
})();

/* ---------- new points: DBSCAN has no predict, so use "nearest core point within eps" ---------- */
export const QUERIES: P[] = [[-0.7, 1.55], [1.75, -1.55], [0.1, -1.5]];
export const QUERY_INFO = QUERIES.map((q) => {
  let bi = -1, bd = Infinity;
  PTS.forEach((p, i) => { if (!DB.core[i]) return; const d = dist(p, q); if (d < bd) { bd = d; bi = i; } });
  return { q, core: bi, d: bd, label: bd <= EPS ? DB.labels[bi] : -1 };
});

/* ---------- varying-density dataset ---------- */
export const VARY: DS = (() => {
  const r = rng(33), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 32; i++) { pts.push([-1.7 + 0.11 * gauss(r), 0.7 + 0.11 * gauss(r)]); truth.push(0); }
  for (let i = 0; i < 32; i++) { pts.push([-0.85 + 0.11 * gauss(r), 0.7 + 0.11 * gauss(r)]); truth.push(1); }
  for (let i = 0; i < 36; i++) { pts.push([1.3 + 0.5 * gauss(r), -0.5 + 0.5 * gauss(r)]); truth.push(2); }
  const keep: P[] = [];
  let guard = 0;
  while (keep.length < 5 && guard++ < 5000) {
    const q: P = [(r() * 2 - 1) * 2.3, (r() * 2 - 1) * 2.3];
    if (pts.some((p) => dist(p, q) < 0.55) || keep.some((p) => dist(p, q) < 0.9)) continue;
    keep.push(q);
  }
  keep.forEach((q) => { pts.push(q); truth.push(-1); });
  return { pts, truth };
})();
export const VP = VARY.pts, VT = VARY.truth, VN = VP.length;
export const V_SIZES = [0, 1, 2].map((g) => VT.filter((t) => t === g).length);
/** every single eps from 0.05 to 1.20: what the best one achieves */
export const V_SWEEP = (() => {
  const out: { eps: number; k: number; noise: number; match: number }[] = [];
  for (let e = 0.05; e <= 1.2001; e += 0.01) { const s = dbStats(VP, VT, e, MINPTS); out.push({ eps: Math.round(e * 100) / 100, k: s.k, noise: s.nNoise, match: s.match }); }
  return out;
})();
export const V_BEST = V_SWEEP.reduce((b, c) => (c.match > b.match + 1e-12 ? c : b));
export const V_EPS = [0.22, 0.45, 0.9] as const;
export const V_EPS_NAME = ['small ε', 'middle ε', 'large ε'] as const;
export const V_DB = V_EPS.map((e) => dbStats(VP, VT, e, MINPTS));

/* ---------- HDBSCAN (simplified but real) ---------- */
export type Edge = { a: number; b: number; w: number };
export type CCluster = { id: number; parent: number; birth: number; birthNode: number; size: number; children: number[]; stab: number; split: number; fell: number[] };
export function hdbscan(pts: P[], m: number, mcs: number) {
  const n = pts.length;
  const D = pts.map((p) => pts.map((q) => dist(p, q)));
  const core = D.map((row) => [...row].sort((a, b) => a - b)[Math.min(n - 1, m - 1)]);
  const mr = (i: number, j: number) => Math.max(core[i], core[j], D[i][j]);
  /* Prim's algorithm on the complete mutual-reachability graph */
  const inT = new Array(n).fill(false), best = new Array(n).fill(Infinity), from = new Array(n).fill(-1);
  const edges: Edge[] = [];
  best[0] = 0;
  for (let it = 0; it < n; it++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!inT[i] && (u < 0 || best[i] < best[u])) u = i;
    inT[u] = true;
    if (from[u] >= 0) edges.push({ a: from[u], b: u, w: best[u] });
    for (let v = 0; v < n; v++) if (!inT[v]) { const w = mr(u, v); if (w < best[v]) { best[v] = w; from[v] = u; } }
  }
  /* single-linkage tree: merge MST edges from the lightest up */
  const sorted = [...edges].sort((x, y) => x.w - y.w);
  const comp = Array.from({ length: n }, (_, i) => i), uf = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => (uf[x] === x ? x : (uf[x] = find(uf[x])));
  const kids: [number, number][] = [], height: number[] = [];
  sorted.forEach((e) => {
    const ra = find(e.a), rb = find(e.b);
    const id = n + kids.length;
    kids.push([comp[ra], comp[rb]]); height.push(e.w);
    uf[rb] = ra; comp[ra] = id;
  });
  const sizeMemo = new Map<number, number>();
  const size = (x: number): number => (x < n ? 1 : (sizeMemo.get(x) ?? (() => { const [a, b] = kids[x - n]; const s = size(a) + size(b); sizeMemo.set(x, s); return s; })()));
  const leaves = (x: number): number[] => (x < n ? [x] : [...leaves(kids[x - n][0]), ...leaves(kids[x - n][1])]);
  const lam = (w: number) => 1 / Math.max(w, 1e-9);
  /* condense: a split only counts when BOTH sides have at least mcs points; smaller sides "fall out" of the parent */
  const cl: CCluster[] = [];
  const fellIn = new Array<number>(n).fill(0), fellLam = new Array<number>(n).fill(0);
  const mk = (parent: number, birth: number, node: number): CCluster => { const c = { id: cl.length, parent, birth, birthNode: node, size: size(node), children: [], stab: 0, split: Infinity, fell: [] as number[] }; cl.push(c); return c; };
  const fall = (c: CCluster, node: number, l: number) => { leaves(node).forEach((p) => { fellIn[p] = c.id; fellLam[p] = l; c.fell.push(p); }); c.stab += size(node) * (l - c.birth); };
  const walk = (node: number, c: CCluster) => {
    if (node < n) { fall(c, node, c.birth); return; }
    const [a, b] = kids[node - n], l = lam(height[node - n]), sa = size(a), sb = size(b);
    if (sa >= mcs && sb >= mcs) {
      c.stab += size(node) * (l - c.birth); c.split = l;
      const ca = mk(c.id, l, a), cb = mk(c.id, l, b);
      c.children = [ca.id, cb.id];
      walk(a, ca); walk(b, cb);
    } else if (sa < mcs && sb < mcs) { fall(c, node, l); }
    else if (sa < mcs) { fall(c, a, l); walk(b, c); }
    else { fall(c, b, l); walk(a, c); }
  };
  const root = mk(-1, 0, n + kids.length - 1);
  walk(root.birthNode, root);
  /* choose the most stable clusters: keep a cluster if it is at least as stable as its chosen descendants */
  const bestVal = new Array<number>(cl.length).fill(0), keep = new Array<boolean>(cl.length).fill(false);
  for (let i = cl.length - 1; i >= 0; i--) {
    const c = cl[i], childSum = c.children.reduce((s, k) => s + bestVal[k], 0);
    if (i === 0) { bestVal[i] = childSum; keep[i] = false; continue; }
    if (c.children.length === 0 || c.stab >= childSum) { bestVal[i] = c.stab; keep[i] = true; } else { bestVal[i] = childSum; keep[i] = false; }
  }
  const selected: number[] = [];
  const pick = (i: number) => { if (keep[i]) { selected.push(i); return; } cl[i].children.forEach(pick); };
  cl[0].children.forEach(pick);
  const labels = new Array<number>(n).fill(-1);
  selected.forEach((cid, li) => leaves(cl[cid].birthNode).forEach((p) => { labels[p] = li; }));
  /* the chain of condensed clusters each point belongs to, with the lambda at which it enters and leaves each one */
  const chain = (p: number) => {
    const ids: number[] = [];
    for (let c = fellIn[p]; c >= 0; c = cl[c].parent) ids.unshift(c);
    return ids.map((id, i) => ({ id, enter: cl[id].birth, leave: i === ids.length - 1 ? fellLam[p] : cl[ids[i + 1]].birth }));
  };
  const chains = pts.map((_, p) => chain(p));
  /** the condensed cluster a point sits in when the distance scale is t (null = already fallen out as noise) */
  const clusterAt = (p: number, t: number) => { const l = lam(t); const e = chains[p].find((x) => x.enter <= l && l < x.leave); return e ? e.id : null; };
  return { core, edges, sorted, kids, height, cl, selected, labels, chains, clusterAt, bestVal, keep, k: selected.length, nNoise: labels.filter((l) => l < 0).length, maxW: height[height.length - 1], minW: height[0] };
}
export const HDB_MCS = 8;
export const HV = hdbscan(VP, MINPTS, HDB_MCS);
export const HV_MATCH = agree(HV.labels, VT);
export const HV_SIZES = Array.from({ length: HV.k }, (_, c) => HV.labels.filter((l) => l === c).length);
export const HV_STRAY = HV.labels.filter((l, i) => VT[i] < 0 && l < 0).length;
export const HV_GOODLOST = HV.labels.filter((l, i) => VT[i] >= 0 && l < 0).length;
export const HM = hdbscan(PTS, MINPTS, 10);
export const HM_MATCH = agree(HM.labels, TRUTH);
export const V_BEST_DB = dbStats(VP, VT, V_BEST.eps, MINPTS);
/** core distances: dense vs sparse groups */
export const V_CORE_BY_GROUP = [0, 1, 2].map((g) => mean(HV.core.filter((_, i) => VT[i] === g)));
export const V_CORE_RANGE = [Math.min(...HV.core), Math.max(...HV.core)];
const groupIdx = (g: number) => VP.map((_, i) => i).filter((i) => VT[i] === g);
/** example points: a core-distance example in each group, and two pairs for mutual reachability */
export const V_EX = [groupIdx(0)[5], groupIdx(2)[6]];
export const V_PAIR = (() => {
  const [a1, b1] = [groupIdx(0)[3], groupIdx(0)[9]];
  let a2 = 0, b2 = 0, bd2 = Infinity;
  const g2 = groupIdx(2);
  g2.forEach((i) => g2.forEach((j) => { if (j > i && dist(VP[i], VP[j]) < bd2) { bd2 = dist(VP[i], VP[j]); a2 = i; b2 = j; } }));
  const mk = (a: number, b: number) => ({ a, b, d: dist(VP[a], VP[b]), ca: HV.core[a], cb: HV.core[b], mr: Math.max(HV.core[a], HV.core[b], dist(VP[a], VP[b])) });
  return [mk(a1, b1), mk(a2, b2)];
})();
export const V_MST_TOTAL = HV.edges.reduce((s, e) => s + e.w, 0);
export const V_MST_TOP = [...HV.edges].sort((x, y) => y.w - x.w).slice(0, 3).map((e) => e.w);
export const V_MST_MEDIAN = [...HV.edges].sort((x, y) => x.w - y.w)[Math.floor(HV.edges.length / 2)].w;
export const V_MST_CROSS = HV.edges.filter((e) => VT[e.a] !== VT[e.b]).length;
export const V_TREE_LEVELS = HV.cl.length;
export const V_COND_BIRTH_DIST = HV.cl.map((c) => (c.birth > 0 ? 1 / c.birth : Infinity));
export const V_STAB = HV.cl.map((c) => ({ id: c.id, size: c.size, stab: c.stab, childSum: c.children.reduce((s, k) => s + HV.bestVal[k], 0), kept: HV.keep[c.id], parent: c.parent }));

if (typeof process !== 'undefined' && process.argv[1]?.includes('dbscanStoryData')) {
  const f = (v: number) => v.toFixed(3);
  console.log('N', N, 'groups', GROUP_SIZES, 'stray', N_NOISE_TRUE);
  console.log('kmeans match', f(KM_MATCH), KM_SIZES, 'crescent split', KM_CRESCENT_SPLIT.map(f));
  console.log('DBSCAN', EPS, MINPTS, 'k', DB.k, 'core/border/noise', DB.nCore, DB.nBorder, DB.nNoise, 'match', f(DB.match), 'strayCaught', DB.strayCaught, 'goodLost', DB.goodLost, 'sizes', CLUSTER_SIZES);
  console.log('eps window', EPS_WINDOW);
  console.log('grid', EPS_SET.map((e, i) => MP_SET.map((m, j) => `${e}/${m}: k${GRID_RES[i][j].k} n${GRID_RES[i][j].nNoise} m${GRID_RES[i][j].match.toFixed(2)}`).join(' | ')));
  console.log('examples', EX, EX_COUNT, 'owner', BORDER_OWNER, 'seeds', SEED, 'waves', WAVE_COUNT, WAVE_SIZES(0));
  console.log('kdist elbows', KD.map((k) => `${k.m}: ${f(k.elbow)} idx ${k.elbowIdx}/${N} above ${KD_ABOVE(k.m)}`), 'at eps', KD_AT_EPS, 'max', f(KD_MAX));
  console.log('complexity', COMPLEXITY);
  console.log('queries', QUERY_INFO.map((q) => `core ${q.core} d=${f(q.d)} label ${q.label}`));
  console.log('VARY sizes', V_SIZES, 'best eps', V_BEST, 'DB per eps', V_EPS.map((e, i) => `${e}: k${V_DB[i].k} noise ${V_DB[i].nNoise} match ${V_DB[i].match.toFixed(2)}`));
  console.log('sweep', V_SWEEP.filter((_, i) => i % 5 === 0).map((s) => `${s.eps}:k${s.k}/n${s.noise}/${s.match.toFixed(2)}`).join(' '));
  console.log('HDBSCAN V k', HV.k, 'sizes', HV_SIZES, 'match', f(HV_MATCH), 'noise', HV.nNoise, 'stray', HV_STRAY, 'lost', HV_GOODLOST, 'cond clusters', HV.cl.length);
  console.log('cond', V_STAB, HV.cl.map((c) => `${c.id}: birthDist ${c.birth > 0 ? f(1 / c.birth) : 'inf'} size ${c.size}`));
  console.log('HDBSCAN main k', HM.k, 'match', f(HM_MATCH), 'noise', HM.nNoise);
  console.log('core by group', V_CORE_BY_GROUP.map(f), 'range', V_CORE_RANGE.map(f), 'pairs', V_PAIR, 'ex', V_EX);
  console.log('MST total', f(V_MST_TOTAL), 'top', V_MST_TOP.map(f), 'median', f(V_MST_MEDIAN), 'cross edges', V_MST_CROSS, 'edges', HV.edges.length);
}
