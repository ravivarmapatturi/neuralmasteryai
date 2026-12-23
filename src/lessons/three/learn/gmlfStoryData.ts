/**
 * Every number in the Graph ML Fundamentals lesson. One tiny made-up graph: 7 nodes (A to G), 9 undirected edges, two tight groups
 * {A,B,C} and {D,E,F,G} joined by the single edge C-D (plus D's two links into the second group).
 * All arithmetic is computed here, exactly. Typed in by hand and labelled where shown: the node layout, the made-up edge weights and
 * edge directions of the variants, the two made-up node features, the four known labels, the walk seed. Anything numerical-approximate
 * is marked: the eigen-decompositions (Jacobi rotations, shown rounded) and the PPMI embedding built from them.
 */
import { f2, f3, rh } from './bm25sStoryData';
export { f2, f3, rh };

export const NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
export const N = NAMES.length;
export const EDGES: [number, number][] = [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [4, 6], [5, 6]];
export const M = EDGES.length;
/** node layout in scene units (made up, for drawing only) */
export const POS: [number, number][] = [[-4.3, 0.85], [-4.3, -0.75], [-2.9, 0.05], [-1.5, 0.05], [-0.25, 0.85], [-0.25, -0.75], [1.0, 0.05]];
export const GROUP = [0, 0, 0, 1, 1, 1, 1];
export const nm = (i: number) => NAMES[i];

/** made-up weights, one per edge in EDGES order */
export const WEIGHT = [3, 1, 2, 1, 2, 1, 3, 1, 2];
/** made-up directions "who follows whom": true = first to second as listed, false = reversed */
export const DIRF = [true, true, false, true, true, false, true, false, true];
export const DIR: [number, number][] = EDGES.map(([a, b], k) => (DIRF[k] ? [a, b] : [b, a]));

export const zeros = (n = N) => Array.from({ length: n }, () => Array(n).fill(0) as number[]);
export const ADJ = (() => { const a = zeros(); for (const [i, j] of EDGES) { a[i][j] = 1; a[j][i] = 1; } return a; })();
export const ADJW = (() => { const a = zeros(); EDGES.forEach(([i, j], k) => { a[i][j] = WEIGHT[k]; a[j][i] = WEIGHT[k]; }); return a; })();
export const ADJD = (() => { const a = zeros(); for (const [i, j] of DIR) a[i][j] = 1; return a; })();
export const nbrs = (i: number) => ADJ[i].map((v, j) => (v ? j : -1)).filter((j) => j >= 0);
export const DEG = ADJ.map((r) => r.reduce((a, b) => a + b, 0));
export const STRENGTH = ADJW.map((r) => r.reduce((a, b) => a + b, 0));
export const OUTD = ADJD.map((r) => r.reduce((a, b) => a + b, 0));
export const IND = NAMES.map((_, j) => ADJD.reduce((a, r) => a + r[j], 0));
export const DEGSUM = DEG.reduce((a, b) => a + b, 0);
export const mm = (a: number[][], b: number[][]) => a.map((r) => b[0].map((_, j) => r.reduce((s, v, k) => s + v * b[k][j], 0)));

/* ================= BFS from A ================= */
export const BFS = (() => {
  const dist = Array(N).fill(-1) as number[], par = Array(N).fill(-1) as number[], order: number[] = [0], steps: { pop: number; added: number[] }[] = [];
  dist[0] = 0;
  for (let h = 0; h < order.length; h++) {
    const u = order[h], added: number[] = [];
    for (const v of nbrs(u)) if (dist[v] < 0) { dist[v] = dist[u] + 1; par[v] = u; order.push(v); added.push(v); }
    steps.push({ pop: u, added });
  }
  return { dist, par, order, steps };
})();
export const pathTo = (t: number) => { const p = [t]; while (BFS.par[p[0]] >= 0) p.unshift(BFS.par[p[0]]); return p; };
export const ECC = Math.max(...BFS.dist);
/** all-pairs shortest path length (BFS from each node) */
export const SP = (() => NAMES.map((_, s) => { const d = Array(N).fill(-1) as number[]; d[s] = 0; const q = [s]; for (let h = 0; h < q.length; h++) for (const v of nbrs(q[h])) if (d[v] < 0) { d[v] = d[q[h]] + 1; q.push(v); } return d; }))();
export const DIAM = Math.max(...SP.flat());

/* ================= A squared ================= */
export const A2 = mm(ADJ, ADJ);
/** the nonzero terms of the dot product for entry (i,j) of A^2 */
export const a2terms = (i: number, j: number) => NAMES.map((_, k) => ({ k, v: ADJ[i][k] * ADJ[k][j] })).filter((t) => t.v > 0);
export const A3 = mm(A2, ADJ);
export const TRI = A3.reduce((s, r, i) => s + r[i], 0) / 6;

/* ================= PageRank ================= */
export const DAMP = 0.85;
export const prStep = (p: number[]) => NAMES.map((_, v) => (1 - DAMP) / N + DAMP * nbrs(v).reduce((s, u) => s + p[u] / DEG[u], 0));
export const PR = (() => { const out = [Array(N).fill(1 / N) as number[]]; for (let k = 0; k < 60; k++) out.push(prStep(out[k])); return out; })();
export const PRF = PR[PR.length - 1];
export const PRITER = (() => { let k = 0; while (k < 59 && Math.max(...PR[k].map((v, i) => Math.abs(v - PR[k + 1][i]))) > 1e-4) k++; return k + 1; })();
export const argmax = (a: number[]) => a.indexOf(Math.max(...a));

/* ================= Laplacian and eigen-decomposition (numerical) ================= */
export const LAP = ADJ.map((r, i) => r.map((v, j) => (i === j ? DEG[i] : -v)));
/** Jacobi eigenvalue iteration for a symmetric matrix: returns eigenvalues ascending, eigenvectors as rows (numerical, ~1e-12) */
export function eigSym(S: number[][]): { vals: number[]; vecs: number[][] } {
  const n = S.length, a = S.map((r) => r.slice()), v: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] ** 2;
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  const idx = a.map((_, i) => i).sort((i, j) => a[i][i] - a[j][j]);
  return { vals: idx.map((i) => a[i][i]), vecs: idx.map((i) => v.map((r) => r[i])) };
}
export const EIG = eigSym(LAP);
export const LAMBDA = EIG.vals;
/** the second-smallest eigenvector (Fiedler vector), sign fixed so that A is negative */
export const FIED = (() => { const v = EIG.vecs[1].slice(); return v[0] > 0 ? v.map((x) => -x) : v; })();
export const LV = (v: number[]) => LAP.map((r) => r.reduce((s, x, j) => s + x * v[j], 0));
export const SPEC: number[] = FIED.map((x) => (x < 0 ? 0 : 1));
/** x^T L x = sum over edges of (x_i - x_j)^2 */
export const QUAD = (x: number[]) => EDGES.reduce((s, [i, j]) => s + (x[i] - x[j]) ** 2, 0);
export const IND_LEFT: number[] = GROUP.map((g) => (g === 0 ? 1 : 0));
export const CUT_EDGES = EDGES.filter(([i, j]) => GROUP[i] !== GROUP[j]);

/* ================= features, labels, tasks ================= */
export const FEATNAME = ['posts per week', 'years active'];
/** made-up node features */
export const X: number[][] = [[5, 1], [4, 2], [3, 1], [1, 3], [1, 4], [2, 5], [1, 2]];
/** made-up labels for four known nodes: 1 = "group one", 0 = "group zero"; -1 = unknown */
export const LABEL = [1, 1, -1, -1, -1, 0, 0];
export const vote = (v: number) => { const ns = nbrs(v).filter((u) => LABEL[u] >= 0); const one = ns.filter((u) => LABEL[u] === 1).length, zero = ns.length - one; return { ns, one, zero, pred: one > zero ? 1 : zero > one ? 0 : -1 }; };
export const READ_SUM = FEATNAME.map((_, d) => X.reduce((s, r) => s + r[d], 0));
export const READ_MEAN = READ_SUM.map((v) => v / N);
/** mean of the neighbours' features (the first step of message passing, previewed) */
export const NBR_MEAN = (v: number) => FEATNAME.map((_, d) => nbrs(v).reduce((s, u) => s + X[u][d], 0) / DEG[v]);

/* ================= link prediction ================= */
export const NONEDGES: [number, number][] = (() => { const o: [number, number][] = []; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (!ADJ[i][j]) o.push([i, j]); return o; })();
export const commonN = (i: number, j: number, adj = ADJ) => NAMES.map((_, k) => k).filter((k) => adj[i][k] && adj[j][k]);
export const degOf = (k: number, adj = ADJ) => adj[k].reduce((a, b) => a + b, 0);
export const lpScore = (i: number, j: number, adj = ADJ) => {
  const cn = commonN(i, j, adj), union = NAMES.filter((_, k) => adj[i][k] || adj[j][k]).length;
  return { cn, n: cn.length, union, jac: cn.length / union, aa: cn.reduce((s, k) => s + 1 / Math.log(degOf(k, adj)), 0) };
};
/** hold-out: hide the real edge D-F and rank it among all pairs that now have no edge */
export const HID: [number, number] = [3, 5];
export const ADJH = ADJ.map((r, i) => r.map((v, j) => ((i === HID[0] && j === HID[1]) || (i === HID[1] && j === HID[0]) ? 0 : v)));
export const NONEDGES_H: [number, number][] = (() => { const o: [number, number][] = []; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (!ADJH[i][j]) o.push([i, j]); return o; })();
export const rankH = (key: 'n' | 'jac' | 'aa') => {
  const sc = NONEDGES_H.map(([i, j]) => ({ i, j, s: lpScore(i, j, ADJH)[key] })).sort((p, q) => q.s - p.s || p.i - q.i || p.j - q.j);
  const mine = sc.find((e) => e.i === HID[0] && e.j === HID[1]) as { s: number };
  return { sc, score: mine.s, above: sc.filter((e) => e.s > mine.s).length, ties: sc.filter((e) => e.s === mine.s).length };
};

/* ================= random walks (DeepWalk style) ================= */
export const mulberry = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const SEED = 7, WLEN = 8, WPN = 20, WIN = 2;
export const walk = (start: number, rnd: () => number, len = WLEN) => {
  const w = [start], rs: number[] = [];
  while (w.length < len) { const ns = nbrs(w[w.length - 1]), r = rnd(); rs.push(r); w.push(ns[Math.floor(r * ns.length)]); }
  return { w, rs };
};
/** the hand walk: first draw of the seeded generator, from A */
export const HAND = walk(0, mulberry(SEED), 6);
export const pairsAround = (w: number[], c: number) => w.map((v, k) => ({ k, v })).filter((p) => p.k !== c && Math.abs(p.k - c) <= WIN);
export const WALKS = (() => { const r = mulberry(SEED + 100); const out: number[][] = []; for (let k = 0; k < WPN; k++) for (let s = 0; s < N; s++) out.push(walk(s, r).w); return out; })();
export const COOC = (() => { const c = zeros(); for (const w of WALKS) for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length && j - i <= WIN; j++) { c[w[i]][w[j]]++; c[w[j]][w[i]]++; } return c; })();
export const COOC_TOT = COOC.flat().reduce((a, b) => a + b, 0);
export const CO_IN = COOC.reduce((s, r, i) => s + r.reduce((t, v, j) => t + (GROUP[i] === GROUP[j] ? v : 0), 0), 0);
export const CO_SHARE = CO_IN / COOC_TOT;
/** PPMI of the co-occurrence matrix, then the top two eigenvectors scaled by sqrt(eigenvalue): a 2D embedding (numerical) */
export const PPMI = (() => {
  const rs = COOC.map((r) => r.reduce((a, b) => a + b, 0));
  return COOC.map((r, i) => r.map((v, j) => (v > 0 ? Math.max(0, Math.log((v * COOC_TOT) / (rs[i] * rs[j]))) : 0)));
})();
export const EMB = (() => {
  const e = eigSym(PPMI), n = N, out: number[][] = Array.from({ length: n }, () => []);
  for (const k of [n - 1, n - 2]) { const v = e.vecs[k]; for (let i = 0; i < n; i++) out[i].push(v[i] * Math.sqrt(Math.max(0, e.vals[k]))); }
  return out;
})();
export const cosine = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));
