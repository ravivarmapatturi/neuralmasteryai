/**
 * Extra exact computations for the DBSCAN / HDBSCAN lesson movies in DbscanMovies.tsx (the main story lives in dbscanStoryData.ts):
 * the crowded-region density map, neighbour-count histogram, one-way density reachability, border-ping order dependence (small toy),
 * an eps sweep that drives the map, the unit pitfall, cost vs data size and vs dimension, Prim's tree (raw vs mutual reachability),
 * which splits survive the minimum cluster size, stability areas, the min-cluster-size knob and a k-means / DBSCAN / HDBSCAN
 * comparison on moons, rings and blobs. Seeded, nothing typed by hand except dataset recipes and knob values.
 */
import {
  DB, EPS, EPS_SET, HDB_MCS, HV, MINPTS, MP_SET, N, PTS, TRUTH, VP, VT, agree, dbStats, dbscan, dist, gauss, hdbscan, kDist, kmeansBest, neighbours, rng, type P,
} from './dbscanStoryData';

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };

/* ---------- 1. crowded regions: how many pings lie within eps of every spot on the map ---------- */
export const DENS_RES = 50;
export const DENS_GRID = Array.from({ length: DENS_RES }, (_, j) => Array.from({ length: DENS_RES }, (_, i) => {
  const x = -2.5 + ((i + 0.5) / DENS_RES) * 5, y = -2.5 + ((j + 0.5) / DENS_RES) * 5;
  return PTS.filter((p) => Math.hypot(p[0] - x, p[1] - y) <= EPS).length;
}));
export const densAt = (x: number, y: number) => DENS_GRID[Math.min(DENS_RES - 1, Math.max(0, Math.floor(((y + 2.5) / 5) * DENS_RES)))][Math.min(DENS_RES - 1, Math.max(0, Math.floor(((x + 2.5) / 5) * DENS_RES)))];
export const DENS = MP_SET.map((m) => {
  const cells = DENS_GRID.flat().filter((c) => c >= m).length;
  const inside = PTS.map((_, i) => DB.nb[i].length >= m);
  const nIn = inside.filter(Boolean).length;
  return { m, area: cells * (5 / DENS_RES) ** 2, nIn, inside, strayIn: inside.filter((v, i) => v && TRUTH[i] < 0).length, roadIn: inside.filter((v, i) => v && TRUTH[i] >= 0).length, maxCount: Math.max(...DENS_GRID.flat()) };
});
export const DENS_MAP_AREA = 25;

/* ---------- 2. neighbour counts per ping for each eps, and the roles they give ---------- */
export const NB_COUNT = EPS_SET.map((e) => neighbours(PTS, e).map((l) => l.length));
export const NB_MAX = Math.max(...NB_COUNT.flat());
export const NB_BINS = 8; // counts are grouped in bins of this many pings wide for the histogram
export const nbHist = (ei: number) => {
  const nb = Math.ceil(NB_MAX / NB_BINS), h = new Array<number>(nb).fill(0);
  NB_COUNT[ei].forEach((c) => { h[Math.min(nb - 1, Math.floor((c - 1) / NB_BINS))]++; });
  return h;
};

/* ---------- 3. density reachability is one-way, density connectivity is two-way ---------- */
const coreOf = DB.core;
const owners = (b: number) => DB.nb[b].filter((j) => coreOf[j]);
const corePath = (from: number, to: number) => {
  const prev = new Map<number, number>([[from, -1]]);
  const q = [from];
  while (q.length) {
    const c = q.shift()!;
    if (c === to) break;
    DB.nb[c].forEach((j) => { if (coreOf[j] && !prev.has(j)) { prev.set(j, c); q.push(j); } });
  }
  if (!prev.has(to)) return [] as number[];
  const out: number[] = [];
  for (let c: number = to; c !== -1; c = prev.get(c)!) out.unshift(c);
  return out;
};
const borders = DB.kind.map((k, i) => (k === 1 ? i : -1)).filter((i) => i >= 0);
export const REACH = (() => {
  /* the pair of border pings in one cluster whose shortest chain of core pings is longest */
  let best = { a: borders[0], b: borders[0], path: [] as number[] };
  borders.forEach((a) => borders.forEach((b) => {
    if (a >= b || DB.labels[a] !== DB.labels[b]) return;
    const p = corePath(owners(a)[0], owners(b)[0]);
    if (p.length > best.path.length) best = { a, b, path: p };
  }));
  const b0 = best.a;
  return {
    border: b0, owner: owners(b0)[0], countBorder: DB.nb[b0].length, nOwners: owners(b0).length,
    reachedFromBorder: 0, // a non-core ping passes nothing on
    reachedFromOwner: DB.nb[owners(b0)[0]].length,
    pair: [best.a, best.b] as [number, number], path: best.path, hops: Math.max(0, best.path.length - 1), nBorders: borders.length,
    sameLabel: DB.labels[best.a] === DB.labels[best.b], coreCount: DB.nCore,
  };
})();

/* ---------- 4. order dependence: a border ping within eps of two clusters goes to whichever grows first ---------- */
export const TOY_EPS = 0.5, TOY_MP = 4;
export const TOY: P[] = (() => {
  const r = rng(5), out: P[] = [];
  [-1.3, -1.1, -0.9, -0.7, -0.5, -0.35].forEach((x) => out.push([x, 0.04 * gauss(r)]));
  [1.3, 1.1, 0.9, 0.7, 0.5, 0.35].forEach((x) => out.push([x, 0.04 * gauss(r)]));
  out.push([0, 0.02]);
  return out;
})();
export const TOY_MID = TOY.length - 1;
export function dbscanOrdered(pts: P[], eps: number, minPts: number, order: number[]) {
  const nb = neighbours(pts, eps), core = nb.map((l) => l.length >= minPts), labels = new Array<number>(pts.length).fill(-1);
  let k = 0;
  order.forEach((i) => {
    if (labels[i] !== -1 || !core[i]) return;
    labels[i] = k;
    const q = [i];
    while (q.length) { const c = q.shift()!; if (!core[c]) continue; nb[c].forEach((j) => { if (labels[j] === -1) { labels[j] = k; q.push(j); } }); }
    k++;
  });
  return { labels, core, nb, k };
}
const idx = (n: number) => Array.from({ length: n }, (_, i) => i);
export const TOY_RUNS = [idx(TOY.length), idx(TOY.length).reverse()].map((o) => dbscanOrdered(TOY, TOY_EPS, TOY_MP, o));
export const TOY_MID_NEIGH = TOY_RUNS[0].nb[TOY_MID].length;
export const TOY_MID_CORE_NEIGH = TOY_RUNS[0].nb[TOY_MID].filter((j) => TOY_RUNS[0].core[j]).length;
export const TOY_SAME_PARTITION = (() => {
  const a = TOY_RUNS[0].labels, b = TOY_RUNS[1].labels;
  return TOY.every((_, i) => i === TOY_MID || a[i] < 0 === b[i] < 0) && agree(a.map((l, i) => (i === TOY_MID ? -1 : l)), a.map((_, i) => (i < 6 ? 0 : i < 12 ? 1 : -1))) === agree(b.map((l, i) => (i === TOY_MID ? -1 : l)), b.map((_, i) => (i < 6 ? 0 : i < 12 ? 1 : -1)));
})();
/** how many border pings of the lesson's real data touch core pings of two different clusters, at several settings */
export const REAL_AMBIGUOUS = [[EPS, MINPTS], [0.3, 5], [0.5, 5], [0.9, 5]].map(([e, m]) => {
  const r = dbscan(PTS, e, m);
  return { eps: e, minPts: m, nBorder: r.nBorder, ambiguous: r.kind.filter((k, i) => k === 1 && new Set(r.nb[i].filter((j) => r.core[j]).map((j) => r.labels[j])).size > 1).length };
});

/* ---------- 5. sweep eps from 0.05 to 1.20: labels, clusters, noise and match for each minPts ---------- */
export const SW_EPS = Array.from({ length: 116 }, (_, i) => Math.round((0.05 + i * 0.01) * 100) / 100);
export const SWEEP = MP_SET.map((m) => {
  const rows = SW_EPS.map((e) => { const s = dbStats(PTS, TRUTH, e, m); return { eps: e, k: s.k, noise: s.nNoise, match: s.match, labels: s.labels }; });
  const bestMatch = Math.max(...rows.map((r) => r.match));
  const good = rows.filter((r) => r.k === 3 && r.match >= bestMatch - 1e-9);
  return { m, rows, bestMatch, lo: good.length ? good[0].eps : NaN, hi: good.length ? good[good.length - 1].eps : NaN, count: good.length, maxK: Math.max(...rows.map((r) => r.k)) };
});

/* ---------- 6. the unit pitfall: north measured in metres while east stays in kilometres ---------- */
const sx = sd(PTS.map((p) => p[0])), sy = sd(PTS.map((p) => p[1]));
const mx = mean(PTS.map((p) => p[0])), my = mean(PTS.map((p) => p[1]));
const PTS_M: P[] = PTS.map((p) => [p[0], p[1] * 1000]);
const PTS_Z: P[] = PTS.map((p) => [(p[0] - mx) / sx, (p[1] - my) / sy]);
const bestOver = (pts: P[], grid: number[]) => {
  let best = { eps: grid[0], match: -1, k: 0 };
  grid.forEach((e) => { const s = dbStats(pts, TRUTH, e, MINPTS); if (s.match > best.match + 1e-12) best = { eps: e, match: s.match, k: s.k }; });
  return best;
};
const GEO = Array.from({ length: 220 }, (_, i) => 0.02 * 1.06 ** i); // 0.02 .. about 7 000, a fine geometric grid
export const SCALE = (() => {
  const km = dbStats(PTS, TRUTH, EPS, MINPTS);
  const rawE = dbStats(PTS_M, TRUTH, EPS, MINPTS);
  const rawBest = bestOver(PTS_M, GEO);
  const zGrid = Array.from({ length: 100 }, (_, i) => 0.02 + i * 0.01);
  const zBest = bestOver(PTS_Z, zGrid);
  const zAt = dbStats(PTS_Z, TRUTH, zBest.eps, MINPTS);
  const rawAt = dbStats(PTS_M, TRUTH, rawBest.eps, MINPTS);
  const zGood = zGrid.filter((e) => { const s = dbStats(PTS_Z, TRUTH, e, MINPTS); return s.k === 3 && s.match >= zBest.match - 1e-9; });
  return {
    sx, sy, ratio: sy === 0 ? 0 : sx / sy,
    modes: [
      { name: 'both in km', eps: EPS, labels: km.labels, k: km.k, noise: km.nNoise, match: km.match, ax: EPS, ay: EPS },
      { name: 'north in metres', eps: EPS, labels: rawE.labels, k: rawE.k, noise: rawE.nNoise, match: rawE.match, ax: EPS, ay: EPS / 1000 },
      { name: 'north in metres, best eps', eps: rawBest.eps, labels: rawAt.labels, k: rawAt.k, noise: rawAt.nNoise, match: rawAt.match, ax: rawBest.eps, ay: rawBest.eps / 1000 },
      { name: 'standardised', eps: zBest.eps, labels: zAt.labels, k: zAt.k, noise: zAt.nNoise, match: zAt.match, ax: zBest.eps * sx, ay: zBest.eps * sy },
    ],
    zWindow: zGood.length ? [zGood[0], zGood[zGood.length - 1]] : [NaN, NaN], zCount: zGood.length,
  };
})();

/* ---------- 7. cost: distance checks, naive vs a grid of cells eps wide, for growing n; and what more features do ---------- */
function scaledData(per: number, seed: number): P[] {
  const r = rng(seed), pts: P[] = [];
  for (let i = 0; i < per; i++) { const t = (Math.PI * i) / (per - 1); pts.push([(Math.cos(t) - 0.5) * 1.4 + 0.085 * gauss(r), (Math.sin(t) - 0.25) * 1.4 + 0.75 + 0.085 * gauss(r)]); }
  for (let i = 0; i < per; i++) { const t = (Math.PI * i) / (per - 1); pts.push([(1 - Math.cos(t) - 0.5) * 1.4 + 0.085 * gauss(r), (0.5 - Math.sin(t) - 0.25) * 1.4 + 0.75 + 0.085 * gauss(r)]); }
  for (let i = 0; i < Math.round(per * 0.75); i++) pts.push([-0.4 + 0.2 * gauss(r), -1.7 + 0.2 * gauss(r)]);
  return pts;
}
export const COST_PER = [20, 40, 80, 160, 320] as const;
export const COST = COST_PER.map((per) => {
  const pts = scaledData(per, 77), n = pts.length, cell = (v: number) => Math.floor(v / EPS);
  const g = new Map<string, number[]>();
  pts.forEach((p, i) => { const key = `${cell(p[0])},${cell(p[1])}`; g.set(key, [...(g.get(key) ?? []), i]); });
  let checks = 0, same = true;
  const ref = neighbours(pts, EPS);
  pts.forEach((p, i) => {
    const out: number[] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) (g.get(`${cell(p[0]) + dx},${cell(p[1]) + dy}`) ?? []).forEach((j) => { checks++; if (dist(p, pts[j]) <= EPS) out.push(j); });
    if (out.sort((a, b) => a - b).join() !== ref[i].join()) same = false;
  });
  return { n, naive: n * n, grid: checks, same, ratio: (n * n) / checks, cells: g.size };
});
export const DIMS = [2, 10, 50, 200] as const;
export const DIM_BINS = 24;
export const DIMDATA = DIMS.map((d) => {
  const r = rng(300 + d), pts = Array.from({ length: N }, () => Array.from({ length: d }, () => r()));
  const dd = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, v, k) => s + (v - b[k]) ** 2, 0));
  const all: number[] = [], contrast: number[] = [];
  pts.forEach((a, i) => { const row: number[] = []; pts.forEach((b, j) => { if (i !== j) { row.push(dd(a, b)); if (i < j) all.push(dd(a, b)); } }); contrast.push((Math.max(...row) - Math.min(...row)) / Math.min(...row)); });
  const mu = mean(all), hist = new Array<number>(DIM_BINS).fill(0);
  all.forEach((v) => { hist[Math.min(DIM_BINS - 1, Math.floor((v / mu / 2) * DIM_BINS))]++; });
  return { d, mu, spread: sd(all) / mu, contrast: mean(contrast), hist, hmax: Math.max(...hist), cellsToScan: 3 ** d };
});

/* ---------- 8. the tree: Prim's growth order on raw distance vs on mutual reachability ---------- */
const primRaw = (pts: P[]) => {
  const n = pts.length, inT = new Array(n).fill(false), best = new Array(n).fill(Infinity), from = new Array(n).fill(-1), edges: { a: number; b: number; w: number }[] = [];
  best[0] = 0;
  for (let it = 0; it < n; it++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!inT[i] && (u < 0 || best[i] < best[u])) u = i;
    inT[u] = true;
    if (from[u] >= 0) edges.push({ a: from[u], b: u, w: best[u] });
    for (let v = 0; v < n; v++) if (!inT[v]) { const w = dist(pts[u], pts[v]); if (w < best[v]) { best[v] = w; from[v] = u; } }
  }
  return edges;
};
const mstStats = (edges: { a: number; b: number; w: number }[]) => {
  const ws = edges.map((e) => e.w).sort((a, b) => b - a), cross = edges.filter((e) => VT[e.a] >= 0 && VT[e.b] >= 0 && VT[e.a] !== VT[e.b]);
  const stray = edges.filter((e) => VT[e.a] < 0 || VT[e.b] < 0);
  const within = edges.filter((e) => VT[e.a] >= 0 && VT[e.a] === VT[e.b]).map((e) => e.w).sort((a, b) => a - b);
  return {
    total: ws.reduce((s, v) => s + v, 0), top: ws.slice(0, 3), median: [...ws].sort((a, b) => a - b)[Math.floor(ws.length / 2)],
    nCross: cross.length, crossMin: cross.length ? Math.min(...cross.map((e) => e.w)) : NaN, nStray: stray.length, strayMax: Math.max(...stray.map((e) => e.w)),
    withinMax: within[within.length - 1], withinMedian: within[Math.floor(within.length / 2)],
  };
};
export const MST_RAW = primRaw(VP);
export const MST_MR = HV.edges;
export const MST = { raw: { edges: MST_RAW, ...mstStats(MST_RAW) }, mr: { edges: MST_MR, ...mstStats(MST_MR) } };

/* ---------- 9. condensing: of all splits when the scale is lowered, which keep at least the minimum cluster size on both sides ---------- */
export const SPLITS = (() => {
  const n = VP.length, kids = HV.kids, size = new Array<number>(n + kids.length).fill(1);
  kids.forEach(([a, b], k) => { size[n + k] = size[a] + size[b]; });
  /* top-down: the last merge is the first split */
  return kids.map(([a, b], k) => ({ scale: HV.height[k], small: Math.min(size[a], size[b]), big: Math.max(size[a], size[b]) })).reverse();
})();
export const MCS_SET = [3, 8, 20, 33, 40] as const;
export const SPLIT_REAL = (m: number) => SPLITS.filter((s) => s.small >= m).length;
export const SPLIT_ONES = SPLITS.filter((s) => s.small === 1).length;

/* ---------- 10. stability: cluster size over 1/scale, whose area is the stability score ---------- */
export const PROFILE = HV.cl.map((c) => {
  const lamBirth = c.birth, lamDeath = c.children.length ? c.split : Math.max(...c.fell.map((p) => HV.chains[p][HV.chains[p].length - 1].leave));
  /* exact: pings x time inside the cluster, from each ping's own enter / leave */
  const members: { enter: number; leave: number }[] = [];
  for (let p = 0; p < VP.length; p++) { const e = HV.chains[p].find((x) => x.id === c.id); if (e) members.push({ enter: e.enter, leave: e.leave }); }
  const area = members.reduce((s, m) => s + (m.leave - m.enter), 0);
  /* the descendants contribute to this node's profile only when the node is kept; the step curve counts all pings alive in the node itself */
  const steps = 60, pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) { const l = lamBirth + (lamDeath - lamBirth) * (i / steps); pts.push([l, members.filter((m) => m.enter <= l && l < m.leave).length]); }
  return { id: c.id, lamBirth, lamDeath, area, pts, stab: c.stab, size: c.size, children: c.children, kept: HV.keep[c.id], childSum: c.children.reduce((s, k) => s + HV.bestVal[k], 0) };
});
export const LAM_MAX = Math.max(...PROFILE.map((p) => p.lamDeath));

/* ---------- 11. the minimum cluster size knob on two datasets ---------- */
export const MCS_RES = [VP, PTS].map((pts, di) => MCS_SET.map((m) => {
  const h = hdbscan(pts, MINPTS, m), truth = di === 0 ? VT : TRUTH;
  return { m, labels: h.labels, k: h.k, noise: h.nNoise, match: agree(h.labels, truth), nCond: h.cl.length, sizes: Array.from({ length: h.k }, (_, c) => h.labels.filter((l) => l === c).length) };
}));

/* ---------- 12. k-means vs DBSCAN vs HDBSCAN on moons, rings and blobs ---------- */
function strays(pts: P[], truth: number[], seed: number, n = 6) {
  const r = rng(seed), keep: P[] = [];
  let guard = 0;
  while (keep.length < n && guard++ < 5000) {
    const q: P = [(r() * 2 - 1) * 2.35, (r() * 2 - 1) * 2.35];
    if (pts.some((p) => dist(p, q) < 0.45) || keep.some((p) => dist(p, q) < 0.9)) continue;
    keep.push(q);
  }
  keep.forEach((q) => { pts.push(q); truth.push(-1); });
}
const moons = () => {
  const r = rng(41), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 55; i++) { const t = (Math.PI * i) / 54; pts.push([-0.8 + 1.6 * Math.cos(t) + 0.08 * gauss(r), -0.5 + 1.6 * Math.sin(t) + 0.08 * gauss(r)]); truth.push(0); }
  for (let i = 0; i < 55; i++) { const t = (Math.PI * i) / 54; pts.push([0.8 - 1.6 * Math.cos(t) + 0.08 * gauss(r), 0.5 - 1.6 * Math.sin(t) + 0.08 * gauss(r)]); truth.push(1); }
  strays(pts, truth, 4);
  return { pts, truth, k: 2, name: 'two moons' };
};
const rings = () => {
  const r = rng(42), pts: P[] = [], truth: number[] = [];
  for (let i = 0; i < 50; i++) { const t = (2 * Math.PI * i) / 50; pts.push([0.8 * Math.cos(t) + 0.07 * gauss(r), 0.8 * Math.sin(t) + 0.07 * gauss(r)]); truth.push(0); }
  for (let i = 0; i < 70; i++) { const t = (2 * Math.PI * i) / 70; pts.push([2.0 * Math.cos(t) + 0.07 * gauss(r), 2.0 * Math.sin(t) + 0.07 * gauss(r)]); truth.push(1); }
  strays(pts, truth, 5, 4);
  return { pts, truth, k: 2, name: 'two rings' };
};
const blobs = () => {
  const r = rng(43), pts: P[] = [], truth: number[] = [];
  ([[-1.5, 1.1], [1.5, 1.0], [0, -1.5]] as P[]).forEach((c, g) => { for (let i = 0; i < 40; i++) { pts.push([c[0] + 0.33 * gauss(r), c[1] + 0.33 * gauss(r)]); truth.push(g); } });
  strays(pts, truth, 6);
  return { pts, truth, k: 3, name: 'three round blobs' };
};
export const CMP = [moons(), rings(), blobs()].map((d) => {
  const km = kmeansBest(d.pts, d.k, 25), kd = kDist(d.pts, MINPTS);
  const dbE = dbStats(d.pts, d.truth, kd.elbow, MINPTS);
  const grid = Array.from({ length: 120 }, (_, i) => 0.03 + i * 0.01);
  let bestE = grid[0], bestM = -1;
  grid.forEach((e) => { const s = dbStats(d.pts, d.truth, e, MINPTS); if (s.match > bestM + 1e-12) { bestM = s.match; bestE = e; } });
  const hd = hdbscan(d.pts, MINPTS, 10);
  return {
    ...d, n: d.pts.length, nStray: d.truth.filter((t) => t < 0).length,
    km: { labels: km.assign, match: agree(km.assign, d.truth) },
    db: { labels: dbE.labels, eps: kd.elbow, k: dbE.k, noise: dbE.nNoise, match: dbE.match, bestEps: bestE, bestMatch: bestM },
    hd: { labels: hd.labels, k: hd.k, noise: hd.nNoise, match: agree(hd.labels, d.truth) },
  };
});
export { HDB_MCS };
