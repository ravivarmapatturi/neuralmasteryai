/**
 * Pure simulator for the retrieval-architectures lesson, used by scripts/gen-rra-runs.ts (the baked runs). Seeded; imports only the rng and the shuffle.
 * The world: N points in DIM dimensions drawn around CL cluster centres (a stand-in for chunk embeddings). Queries are drawn the same way.
 * Three ways to find the 10 nearest points to a query by squared Euclidean distance: a flat scan (exact), an IVF index (k-means lists, probe the nearest nprobe),
 * and a small HNSW graph (layers, greedy descent, then a beam of width ef on the bottom layer). Work = number of point-to-query distances computed (centroid
 * distances included for IVF, upper layers included for HNSW). Only distance counts are measured: no memory traffic, no time.
 */
import { rng } from './bandSim.ts';
import { shuffle } from './ragSim.ts';

export const N = 2000, DIM = 16, CL = 20, SIGMA = 1.5, SPREAD = 2, Q_PER_WORLD = 100, TOPK = 10;
export const NLIST = 45, KM_ITERS = 8, HM = 8, HM0 = 16, HEFC = 40;

const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const d2 = (a: number[], b: number[]) => { let s = 0; for (let i = 0; i < a.length; i++) { const t = a[i] - b[i]; s += t * t; } return s; };

export type World = { pts: number[][]; qs: number[][] };
export function makeWorld(seed: number): World {
  const r = rng(seed * 104729 + 31), centres = Array.from({ length: CL }, () => Array.from({ length: DIM }, () => gauss(r) * SPREAD));
  const draw = () => { const c = centres[Math.floor(r() * CL)]; return c.map((v) => v + gauss(r) * SIGMA); };
  return { pts: Array.from({ length: N }, draw), qs: Array.from({ length: Q_PER_WORLD }, draw) };
}

/** the ids of the k nearest points, nearest first (ties by id) */
export const exactTop = (pts: number[][], q: number[], k: number) => pts.map((p, i) => [d2(p, q), i] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k).map((x) => x[1]);

/* ---------- IVF ---------- */
export type Ivf = { cent: number[][]; lists: number[][] };
export function buildIvf(r: () => number, pts: number[][]): Ivf {
  const start = shuffle(r, pts.length).slice(0, NLIST);
  let cent = start.map((i) => pts[i].slice()), lists: number[][] = [];
  for (let it = 0; it < KM_ITERS; it++) {
    lists = cent.map(() => []);
    pts.forEach((p, i) => { let b = 0, bd = Infinity; cent.forEach((c, j) => { const d = d2(p, c); if (d < bd) { bd = d; b = j; } }); lists[b].push(i); });
    cent = cent.map((c, j) => (lists[j].length ? c.map((_, k) => lists[j].reduce((s, i) => s + pts[i][k], 0) / lists[j].length) : c));
  }
  lists = cent.map(() => []);
  pts.forEach((p, i) => { let b = 0, bd = Infinity; cent.forEach((c, j) => { const d = d2(p, c); if (d < bd) { bd = d; b = j; } }); lists[b].push(i); });
  return { cent, lists };
}
export function ivfSearch(ix: Ivf, pts: number[][], q: number[], nprobe: number, k: number) {
  const order = ix.cent.map((c, j) => [d2(c, q), j] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, nprobe).map((x) => x[1]);
  const cand = order.flatMap((j) => ix.lists[j]);
  const top = cand.map((i) => [d2(pts[i], q), i] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k).map((x) => x[1]);
  return { top, work: ix.cent.length + cand.length };
}

/* ---------- HNSW ---------- */
export type Hnsw = { layers: Map<number, number[]>[]; entry: number; top: number };
export function buildHnsw(r: () => number, pts: number[][]): Hnsw {
  const mL = 1 / Math.log(HM), levels = pts.map(() => Math.floor(-Math.log(1 - r()) * mL));
  const layers: Map<number, number[]>[] = [];
  const g = (l: number) => { while (layers.length <= l) layers.push(new Map()); return layers[l]; };
  let entry = -1, top = -1;
  const dist = (a: number, b: number) => d2(pts[a], pts[b]);
  const searchLayer = (q: number, eps: number[], ef: number, l: number) => {
    const seen = new Set(eps), cand = eps.map((e) => [dist(q, e), e] as [number, number]), res = cand.slice();
    while (cand.length) {
      cand.sort((a, b) => a[0] - b[0]); const [dc, c] = cand.shift() as [number, number];
      res.sort((a, b) => a[0] - b[0]);
      if (res.length >= ef && dc > res[res.length - 1][0]) break;
      for (const e of g(l).get(c) ?? []) {
        if (seen.has(e)) continue; seen.add(e);
        const de = dist(q, e); res.sort((a, b) => a[0] - b[0]);
        if (res.length < ef || de < res[res.length - 1][0]) { cand.push([de, e]); res.push([de, e]); if (res.length > ef) { res.sort((a, b) => a[0] - b[0]); res.pop(); } }
      }
    }
    return res.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[1]);
  };
  for (const id of shuffle(r, pts.length)) {
    const lv = levels[id];
    for (let l = 0; l <= lv; l++) g(l).set(id, []);
    if (entry < 0) { entry = id; top = lv; continue; }
    let eps = [entry];
    for (let l = top; l > lv; l--) eps = searchLayer(id, eps, 1, l).slice(0, 1);
    for (let l = Math.min(top, lv); l >= 0; l--) {
      const found = searchLayer(id, eps, HEFC, l), mmax = l === 0 ? HM0 : HM, nb = found.slice(0, HM);
      g(l).set(id, nb.slice());
      for (const e of nb) {
        const list = g(l).get(e) as number[]; list.push(id);
        if (list.length > mmax) g(l).set(e, list.map((x) => [dist(e, x), x] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, mmax).map((x) => x[1]));
      }
      eps = found;
    }
    if (lv > top) { entry = id; top = lv; }
  }
  return { layers, entry, top };
}
export function hnswSearch(h: Hnsw, pts: number[][], q: number[], ef: number, k: number) {
  let work = 0;
  const memo = new Map<number, number>(), dist = (a: number) => { let v = memo.get(a); if (v === undefined) { v = d2(pts[a], q); memo.set(a, v); work++; } return v; };
  let cur = h.entry;
  for (let l = h.top; l > 0; l--) {
    for (let moved = true; moved;) {
      moved = false;
      for (const e of h.layers[l].get(cur) ?? []) if (dist(e) < dist(cur)) { cur = e; moved = true; }
    }
  }
  const seen = new Set([cur]), cand: [number, number][] = [[dist(cur), cur]], res: [number, number][] = [[dist(cur), cur]];
  while (cand.length) {
    cand.sort((a, b) => a[0] - b[0]); const [dc, c] = cand.shift() as [number, number];
    res.sort((a, b) => a[0] - b[0]);
    if (res.length >= ef && dc > res[res.length - 1][0]) break;
    for (const e of h.layers[0].get(c) ?? []) {
      if (seen.has(e)) continue; seen.add(e);
      const de = dist(e); res.sort((a, b) => a[0] - b[0]);
      if (res.length < ef || de < res[res.length - 1][0]) { cand.push([de, e]); res.push([de, e]); if (res.length > ef) { res.sort((a, b) => a[0] - b[0]); res.pop(); } }
    }
  }
  return { top: res.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k).map((x) => x[1]), work };
}

export const NPROBES = [1, 2, 3, 5, 8, 12, 20, 45], EFS = [10, 15, 20, 30, 50, 80, 120, 200];
const rec = (got: number[], truth: number[]) => got.filter((i) => truth.includes(i)).length / truth.length;

/** one seeded world: mean recall@10 and mean work per query for every setting */
export function runWorld(seed: number) {
  const w = makeWorld(seed), r = rng(seed * 6007 + 5), ivf = buildIvf(r, w.pts), hn = buildHnsw(r, w.pts);
  const truth = w.qs.map((q) => exactTop(w.pts, q, TOPK));
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  return {
    ivf: NPROBES.map((np) => { const rs = w.qs.map((q) => ivfSearch(ivf, w.pts, q, np, TOPK)); return { rec: mean(rs.map((x, i) => rec(x.top, truth[i]))), work: mean(rs.map((x) => x.work)) }; }),
    hnsw: EFS.map((ef) => { const rs = w.qs.map((q) => hnswSearch(hn, w.pts, q, ef, TOPK)); return { rec: mean(rs.map((x, i) => rec(x.top, truth[i]))), work: mean(rs.map((x) => x.work)) }; }),
    maxLevel: hn.top, listMin: Math.min(...ivf.lists.map((l) => l.length)), listMax: Math.max(...ivf.lists.map((l) => l.length)), layer0Edges: [...hn.layers[0].values()].reduce((s, l) => s + l.length, 0),
  };
}
