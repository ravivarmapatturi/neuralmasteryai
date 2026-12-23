/**
 * Extra exact computations for the movies that belong only to the GMM + spectral lesson (gmmStoryData.ts holds the
 * main story): the E-step and M-step on a single trip / component, k-means as the zero-variance limit, singular collapse
 * and the covariance floor, the spread of EM's random starts, k-nearest-neighbour vs RBF similarity graphs, a worked
 * Laplacian on a six-node graph and the eigenvectors of the normalised Laplacian on crescents and rings. Seeded.
 */
import {
  ALL_DS, DS_BY_KEY, FIT, FOCUS, ITS, K, KM, N, NIT, PTS, SPEC, TRUTH, alignFit, bestMatch, d2, det, eigSym, fitEm, initPlusPlus, initRound,
  kmeansBest, logDensity, logN, mainRuns, respOf, shapeOf, toRaw, type Cov, type DS, type P, type Params,
} from './gmmStoryData';

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const relabel = (assign: number[], map: number[]) => assign.map((a) => map[a]);

/* ---------- 1. the E-step on one trip ---------- */
const pdf = (p: P, mu: P, c: Cov) => Math.exp(logN(p, mu, c));
const mahal = (p: P, mu: P, c: Cov) => { const dx = p[0] - mu[0], dy = p[1] - mu[1]; return Math.sqrt(Math.max(0, (c[2] * dx * dx - 2 * c[1] * dx * dy + c[0] * dy * dy) / det(c))); };
/** a clear trip, a medium one and the most undecided one (by the final model) */
const finalTop = FIT.resp.map((r) => Math.max(...r));
const sureId = (() => { let b = 0; finalTop.forEach((t, i) => { if (t > finalTop[b] + 1e-12 && FIT.assign[i] === 0) b = i; }); return b; })();
const midId = (() => { let b = -1, bd = 9; finalTop.forEach((t, i) => { if (i !== FOCUS && t > 0.6 && t < 0.85 && Math.abs(t - 0.75) < bd) { bd = Math.abs(t - 0.75); b = i; } }); return b >= 0 ? b : FOCUS; })();
export const E_TRIPS = [{ key: 'sure', id: sureId, name: 'a clear trip' }, { key: 'mid', id: midId, name: 'a so-so trip' }, { key: 'focus', id: FOCUS, name: 'the undecided trip' }] as const;
export type ETrip = (typeof E_TRIPS)[number]['key'];
export const E_ROUNDS = [{ key: 'first', name: 'round 1 (rough clouds)', params: ITS[0].params }, { key: 'last', name: `round ${NIT} (settled)`, params: FIT.params }] as const;
export type ERound = (typeof E_ROUNDS)[number]['key'];
export const ESTEP = E_ROUNDS.flatMap((r) => E_TRIPS.map((t) => {
  const p = PTS[t.id], m = r.params;
  const part = m.w.map((w, k) => w * pdf(p, m.mu[k], m.cov[k]));
  const tot = part.reduce((a, b) => a + b, 0);
  return { round: r.key as ERound, trip: t.key as ETrip, id: t.id, z: p, raw: toRaw(p), params: m, part, tot, resp: part.map((v) => v / tot), maha: m.mu.map((mu, k) => mahal(p, mu, m.cov[k])), w: m.w };
}));
export const eOf = (r: ERound, t: ETrip) => ESTEP.find((e) => e.round === r && e.trip === t)!;

/* ---------- 2. the M-step on one component ---------- */
export const M_ROUNDS = [1, 2, NIT] as const;
export const MSTEP = M_ROUNDS.flatMap((r) => [0, 1, 2].map((c) => {
  const it = ITS[r - 1], resp = it.resp.map((v) => v[c]), nk = resp.reduce((a, b) => a + b, 0);
  const old = { mu: it.params.mu[c], cov: it.params.cov[c], w: it.params.w[c] }, nw = { mu: it.next.mu[c], cov: it.next.cov[c], w: it.next.w[c] };
  const half = resp.filter((v) => v > 0.5).length, faint = resp.filter((v) => v > 0.02 && v <= 0.5).length;
  const shift = Math.hypot(nw.mu[0] - old.mu[0], nw.mu[1] - old.mu[1]);
  return { round: r, c, resp, nk, old, nw, half, faint, shift, oldShape: shapeOf(old.cov), newShape: shapeOf(nw.cov), rawOld: toRaw(old.mu), rawNew: toRaw(nw.mu) };
}));
export const mOf = (r: number, c: number) => MSTEP.find((m) => m.round === r && m.c === c)!;

/* ---------- 3. k-means is the zero-variance limit ---------- */
export const HARD_V = [1.0, 0.3, 0.1, 0.03, 0.005];
export const HARD = HARD_V.map((v) => {
  const m: Params = { w: [1 / 3, 1 / 3, 1 / 3], mu: KM.cent, cov: [[v, 0, v], [v, 0, v], [v, 0, v]] };
  const resp = PTS.map((p) => respOf(p, m)), top = resp.map((r) => Math.max(...r));
  const ent = mean(resp.map((r) => -r.reduce((s, p) => s + (p > 1e-12 ? p * Math.log(p) : 0), 0)));
  const labels = resp.map((r) => r.indexOf(Math.max(...r)));
  return { v, sd: Math.sqrt(v), resp, mean: mean(top), unsure: top.filter((t) => t < 0.9).length, ent, agree: labels.filter((l, i) => l === KM.assign[i]).length / N, params: m };
});

/* ---------- 4. singular collapse and the covariance floor ---------- */
export const SPIKE_ID = FOCUS;
export const FLOORS = [1e-9, 1e-3, 5e-2] as const;
const spikeInit = (): Params => {
  const base = FIT.params;
  return { w: [...base.w.map((w) => w * 0.96), 0.04], mu: [...base.mu, PTS[SPIKE_ID]], cov: [...base.cov, [1e-4, 0, 1e-4] as Cov] };
};
export const COLLAPSE = FLOORS.map((reg) => {
  const f = fitEm(PTS, 4, 'full', spikeInit(), 1e-4, 200, reg);
  const sh = f.params.cov.map(shapeOf), last = 3;
  const resp = f.resp.map((r) => r[last]);
  return { reg, fit: f, params: f.params, ll: f.ll, w: f.params.w[last], sd: sh[last].short, sdLong: sh[last].long, members: resp.filter((v) => v > 0.5).length, mass: resp.reduce((a, b) => a + b, 0), iters: f.iters.length, shapes: sh };
});
/** log-likelihood of the three fitted clouds + one extra cloud centred on the spike trip, as that cloud's sd shrinks */
export const SPIKE_SD = Array.from({ length: 41 }, (_, i) => Math.pow(10, -0.2 - (i / 40) * 4.4));
export const SPIKE_CURVE = SPIKE_SD.map((s) => {
  const m: Params = { w: [...FIT.params.w.map((w) => w * 0.96), 0.04], mu: [...FIT.params.mu, PTS[SPIKE_ID]], cov: [...FIT.params.cov, [s * s, 0, s * s] as Cov] };
  return { sd: s, ll: PTS.reduce((a, p) => a + logDensity(p, m), 0) };
});
export const HONEST_LL = FIT.ll;

/* ---------- 5. EM's random starts ---------- */
const alignedRuns = mainRuns.map((r) => ({ run: r, m: bestMatch(r.assign, TRUTH, K).share }));
const byLl = [...alignedRuns].sort((a, b) => a.run.ll - b.run.ll);
export const START_LL = byLl.map((r) => r.run.ll);
const pickRun = (r: (typeof alignedRuns)[number]) => ({ fit: alignFit(r.run, TRUTH), ll: r.run.ll, match: r.m, rounds: r.run.iters.length, init: r.run.init });
export const STARTS = { best: pickRun(byLl[byLl.length - 1]), median: pickRun(byLl[Math.floor(byLl.length / 2)]), worst: pickRun(byLl[0]) };
export type StartKey = keyof typeof STARTS;
export const START_BEST = Math.max(...START_LL);
export const START_COUNT_BEST = START_LL.filter((v) => START_BEST - v < 1e-3).length;
export const START_BINS = (() => { const lo = Math.floor(Math.min(...START_LL)), hi = Math.ceil(START_BEST + 0.01), nb = 12, w = (hi - lo) / nb; return { lo, hi, w, counts: Array.from({ length: nb }, (_, b) => START_LL.filter((v) => v >= lo + b * w && (b === nb - 1 ? v <= hi : v < lo + (b + 1) * w)).length) }; })();

/* ---------- 6. similarity graphs: k nearest neighbours vs RBF ---------- */
export type Graph = { key: string; label: string; W: number[][]; edges: [number, number, number][]; comps: number; cross: number; crossShare: number; total: number; match: number; vals: number[]; };
const GRAPH_DS = ['moons', 'rings'] as const;
export type GraphDs = (typeof GRAPH_DS)[number];
export const GRAPH_DS_KEYS = GRAPH_DS;
export const KNN_OPTS = [2, 5, 25] as const;
export const SIGMA_OPTS = [0.3, 0.7, 2.0] as const;
export const GRAPH_KEYS = [...KNN_OPTS.map((k) => `knn${k}`), ...SIGMA_OPTS.map((s) => `rbf${s}`)];
export const graphName = (g: string) => (g.startsWith('knn') ? `${g.slice(3)} nearest neighbours` : `RBF, sigma ${g.slice(3)}`);
function wKnn(pts: P[], k: number) {
  const n = pts.length, W = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  pts.forEach((p, i) => { pts.map((q, j) => ({ j, d: j === i ? Infinity : d2(p, q) })).sort((a, b) => a.d - b.d).slice(0, k).forEach(({ j }) => { W[i][j] = 1; W[j][i] = 1; }); });
  return W;
}
function wRbf(pts: P[], s: number) {
  const n = pts.length;
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Math.exp(-d2(pts[i], pts[j]) / (2 * s * s)))));
}
/** the whole spectral pipeline from any weight matrix W */
export function spectralFromW(ds: DS, W: number[][], thr = 1e-3) {
  const n = ds.pts.length, deg = W.map((r) => r.reduce((a, b) => a + b, 0)).map((d) => Math.max(d, 1e-12));
  const L = W.map((r, i) => r.map((w, j) => (i === j ? 1 : 0) - w / Math.sqrt(deg[i] * deg[j])));
  const { vals, vecs } = eigSym(L);
  const rows = Array.from({ length: n }, (_, i) => vecs.slice(0, ds.k).map((v) => v[i]));
  const unit = rows.map((r) => { const m = Math.sqrt(r.reduce((s, x) => s + x * x, 0)) || 1; return r.map((x) => x / m); });
  const km = kmeansBest(unit.map((r) => [r[0], r[1]] as P), ds.k, 20), mt = bestMatch(km.assign, ds.truth, ds.k);
  const seen = new Array<boolean>(n).fill(false); let comps = 0;
  for (let s = 0; s < n; s++) if (!seen[s]) { comps++; const st = [s]; seen[s] = true; while (st.length) { const u = st.pop()!; W[u].forEach((w, v) => { if (w > thr && !seen[v]) { seen[v] = true; st.push(v); } }); } }
  return { vals, vecs, unit, assign: relabel(km.assign, mt.map), match: mt.share, comps };
}
const buildGraph = (ds: DS, g: string): Graph => {
  const W = g.startsWith('knn') ? wKnn(ds.pts, +g.slice(3)) : wRbf(ds.pts, +g.slice(3));
  const thr = g.startsWith('knn') ? 0.5 : 0.05, edges: [number, number, number][] = [];
  let total = 0, cross = 0, crossN = 0;
  for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) {
    total += W[i][j]; if (ds.truth[i] !== ds.truth[j]) cross += W[i][j];
    if (W[i][j] > thr) { edges.push([i, j, W[i][j]]); if (ds.truth[i] !== ds.truth[j]) crossN++; }
  }
  const sp = spectralFromW(ds, W, thr);
  return { key: g, label: graphName(g), W, edges, comps: sp.comps, cross: crossN, crossShare: cross / total, total, match: sp.match, vals: sp.vals.slice(0, 4) };
};
export const GRAPHS: Record<string, Record<string, Graph>> = Object.fromEntries(GRAPH_DS.map((k) => [k, Object.fromEntries(GRAPH_KEYS.map((g) => [g, buildGraph(DS_BY_KEY[k], g)]))]));
export const gOf = (ds: string, g: string) => GRAPHS[ds][g];

/* ---------- 7. the Laplacian on a six-node graph ---------- */
export const TOY_POS: P[] = [[-1.5, 0.9], [-1.5, -0.9], [-0.55, 0], [0.55, 0], [1.5, 0.9], [1.5, -0.9]];
export const TOY_EDGES: [number, number][] = [[0, 1], [0, 2], [1, 2], [3, 4], [3, 5], [4, 5]];
export const TOY_BRIDGE: [number, number] = [2, 3];
export type ToyKey = 'bridge' | 'cut';
export const toyEdges = (k: ToyKey): [number, number][] => (k === 'bridge' ? [...TOY_EDGES, TOY_BRIDGE] : TOY_EDGES);
export const toyW = (k: ToyKey) => { const W = Array.from({ length: 6 }, () => new Array<number>(6).fill(0)); toyEdges(k).forEach(([i, j]) => { W[i][j] = 1; W[j][i] = 1; }); return W; };
export const toyL = (k: ToyKey) => { const W = toyW(k); return W.map((r, i) => r.map((w, j) => (i === j ? r.reduce((a, b) => a + b, 0) : -w))); };
const toyEig = (k: ToyKey) => eigSym(toyL(k));
export type ToyVec = 'ones' | 'split' | 'zigzag' | 'fiedler';
export const TOY_VECS: ToyVec[] = ['ones', 'split', 'zigzag', 'fiedler'];
export const TOY_VEC_NAME: Record<ToyVec, string> = { ones: 'all ones', split: 'left +1, right -1', zigzag: 'alternating', fiedler: 'eigenvector 2' };
export const toyVec = (v: ToyVec, k: ToyKey): number[] => (v === 'ones' ? [1, 1, 1, 1, 1, 1] : v === 'split' ? [1, 1, 1, -1, -1, -1] : v === 'zigzag' ? [1, -1, 1, -1, 1, -1] : toyEig(k).vecs[1].map((x) => x));
export const TOY = (['bridge', 'cut'] as ToyKey[]).flatMap((k) => TOY_VECS.map((v) => {
  const x = toyVec(v, k), L = toyL(k), Lx = L.map((r) => r.reduce((s, a, j) => s + a * x[j], 0)), form = x.reduce((s, xi, i) => s + xi * Lx[i], 0);
  const diffs = toyEdges(k).map(([i, j]) => (x[i] - x[j]) ** 2), norm = x.reduce((s, a) => s + a * a, 0);
  return { graph: k, vec: v, x, form, diffs, sumDiffs: diffs.reduce((a, b) => a + b, 0), norm, rayleigh: form / norm };
}));
export const toyOf = (k: ToyKey, v: ToyVec) => TOY.find((t) => t.graph === k && t.vec === v)!;
export const TOY_VALS = { bridge: toyEig('bridge').vals, cut: toyEig('cut').vals };

/* ---------- 8. eigenvectors of the normalised Laplacian on crescents and rings ---------- */
export const EIG_DS = ['moons', 'rings'] as const;
export type EigDs = (typeof EIG_DS)[number];
export const EIG_J = [1, 2, 3, 4] as const;
export const EIG = Object.fromEntries(EIG_DS.map((key) => {
  const S = SPEC[key], ds = DS_BY_KEY[key];
  const byJ = EIG_J.map((j) => {
    const v = S.vecs[j - 1], g0 = v.filter((_, i) => ds.truth[i] === 0), g1 = v.filter((_, i) => ds.truth[i] === 1);
    const m0 = mean(g0), m1 = mean(g1), sd = (a: number[], m: number) => Math.sqrt(mean(a.map((x) => (x - m) ** 2)));
    const within = Math.sqrt((sd(g0, m0) ** 2 + sd(g1, m1) ** 2) / 2);
    const lo = Math.min(...v), hi = Math.max(...v);
    const split = Math.max(Math.min(...g0) - Math.max(...g1), Math.min(...g1) - Math.max(...g0)) > 0;
    return { j, val: S.vals[j - 1], v, m0, m1, within, gap: Math.abs(m0 - m1), ratio: Math.abs(m0 - m1) / Math.max(within, 1e-9), lo, hi, split };
  });
  const rows = S.vecs.slice(0, ds.k).map((_, a) => S.vecs[a]);
  const unit = Array.from({ length: S.pts.length }, (_, i) => { const r = rows.map((v) => v[i]), m = Math.hypot(...r) || 1; return r.map((x) => x / m); });
  return [key, { byJ, unit, assign: S.assign, match: S.match, kmMatch: S.kmMatch }];
})) as Record<EigDs, { byJ: { j: number; val: number; v: number[]; m0: number; m1: number; within: number; gap: number; ratio: number; lo: number; hi: number; split: boolean }[]; unit: number[][]; assign: number[]; match: number; kmMatch: number }>;
void ALL_DS; void initPlusPlus; void initRound; void N;

if (typeof process !== 'undefined' && process.argv[1]?.includes('gmmExtraData')) {
  const f = (v: number) => v.toFixed(3);
  console.log('E ids', E_TRIPS.map((t) => t.id), ESTEP.map((e) => `${e.round}/${e.trip}: part=${e.part.map((v) => v.toExponential(2))} resp=${e.resp.map(f)} maha=${e.maha.map(f)}`));
  console.log('M', MSTEP.map((m) => `r${m.round} c${m.c}: nk=${f(m.nk)} half=${m.half} faint=${m.faint} shift=${f(m.shift)} w ${f(m.old.w)}->${f(m.nw.w)} long ${f(m.oldShape.long)}->${f(m.newShape.long)}`));
  console.log('HARD', HARD.map((h) => `v=${h.v}: mean=${f(h.mean)} unsure=${h.unsure} ent=${f(h.ent)} agree=${f(h.agree)}`));
  console.log('COLLAPSE honest', f(HONEST_LL), COLLAPSE.map((c) => `reg=${c.reg}: ll=${f(c.ll)} w=${f(c.w)} sd=${c.sd.toExponential(2)} long=${f(c.sdLong)} members=${c.members} mass=${f(c.mass)} iters=${c.iters}`));
  console.log('SPIKE', SPIKE_CURVE.filter((_, i) => i % 8 === 0).map((c) => `${c.sd.toExponential(1)}:${f(c.ll)}`).join(' '));
  console.log('STARTS', START_LL.length, 'best', f(START_BEST), 'count', START_COUNT_BEST, ['best', 'median', 'worst'].map((k) => { const s = STARTS[k as StartKey]; return `${k}: ll=${f(s.ll)} match=${f(s.match)} rounds=${s.rounds}`; }), START_BINS.counts);
  console.log('GRAPHS', Object.entries(GRAPHS).map(([d, o]) => Object.values(o).map((g) => `${d}/${g.key}: edges=${g.edges.length} comps=${g.comps} cross=${g.cross} share=${f(g.crossShare)} match=${f(g.match)} vals=${g.vals.map(f)}`)));
  console.log('TOY', TOY.map((t) => `${t.graph}/${t.vec}: form=${f(t.form)} sum=${f(t.sumDiffs)} ray=${f(t.rayleigh)}`), TOY_VALS.bridge.map(f), TOY_VALS.cut.map(f));
  console.log('EIG', EIG_DS.map((k) => EIG[k].byJ.map((b) => `${k}${b.j}: val=${f(b.val)} gap=${f(b.gap)} within=${f(b.within)} ratio=${b.ratio.toFixed(1)} split=${b.split}`)));
}
