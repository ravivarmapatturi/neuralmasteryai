/**
 * Extra exact computations for the unsupervised lesson's own movies (UnsupMovies.tsx). Everything runs on the same 124
 * flats as introStoryData.ts, is seeded, and is browser-safe:
 *  - k-means from many random starts (local minima), the elbow, per-flat silhouettes
 *  - a two-feature PCA angle sweep (variance kept by every possible axis)
 *  - a k-nearest-neighbour density score with a flagging threshold, and the masking effect of a small k
 *  - the amenity co-occurrence tables and rule counts at several support thresholds
 *  - pitfalls: raw versus standardised features, and k-means on uniform noise
 */
import { ALL, AMEN, KM, NC, PCA, RULES, SUP, XC, XZ, kmeans, silhouette, type P } from './introStoryData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const d2 = (a: number[], b: number[]) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);

/** k-means++ seeding, best of `tries` runs (same recipe as the shared file, repeated so it can take any points). */
function best(pts: number[][], k: number, seed: number, tries = 8) {
  const r = rng(seed); let b: ReturnType<typeof kmeans> | null = null;
  for (let t = 0; t < tries; t++) {
    const init: number[][] = [pts[Math.floor(r() * pts.length)]];
    while (init.length < k) {
      const d = pts.map((p) => Math.min(...init.map((c) => d2(p, c)))), tot = d.reduce((a, c) => a + c, 0);
      let u = r() * tot, i = 0; while (i < d.length - 1 && u > d[i]) { u -= d[i]; i++; }
      init.push(pts[i]);
    }
    const run = kmeans(pts, init);
    if (!b || run.inertia < b.inertia) b = run;
  }
  return b!;
}
const purityOf = (assign: number[], truth: number[]) => {
  const m = new Map<number, Map<number, number>>();
  assign.forEach((c, i) => { const mm = m.get(c) ?? new Map<number, number>(); mm.set(truth[i], (mm.get(truth[i]) ?? 0) + 1); m.set(c, mm); });
  let ok = 0; m.forEach((mm) => { ok += Math.max(...mm.values()); });
  return ok / assign.length;
};
const TRUTH = SUP.map((f) => f.type);

/* ====================================================================== 1. k-means from random starts */
export const STARTS = (() => {
  const r = rng(77), n = 16;
  const runs = Array.from({ length: n }, (_, s) => {
    const pick = [0, 0, 0].map(() => Math.floor(r() * NC));
    const run = kmeans(XC, pick.map((i) => XC[i]));
    return { s, inertia: run.inertia, rounds: run.iters.length, assign: run.assign, cent: run.cent };
  });
  const order = [...runs].sort((a, b) => a.inertia - b.inertia);
  const bestRun = order[0], worstRun = order[n - 1], medianRun = order[Math.floor(n / 2)];
  const distinct = new Set(runs.map((x) => x.inertia.toFixed(1))).size;
  const atBest = runs.filter((x) => Math.abs(x.inertia - bestRun.inertia) < 0.05).length;
  return { n, runs, bestRun, worstRun, medianRun, distinct, atBest, max: Math.max(...runs.map((x) => x.inertia)), plusplus: KM.run.inertia };
})();

/* ====================================================================== 2. PCA by an angle sweep on two features */
export const SWEEP = (() => {
  const P2: P[] = XC.map((p) => [p[0], p[1]]);
  const cxx = mean(P2.map((p) => p[0] * p[0])), cyy = mean(P2.map((p) => p[1] * p[1])), cxy = mean(P2.map((p) => p[0] * p[1]));
  const tot = cxx + cyy;
  const varAt = (deg: number) => { const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return c * c * cxx + 2 * c * s * cxy + s * s * cyy; };
  const theta1 = (0.5 * Math.atan2(2 * cxy, cxx - cyy) * 180) / Math.PI; // direction of most variance
  const lam1 = varAt(theta1), lam2 = tot - lam1;
  const curve = Array.from({ length: 73 }, (_, i) => ({ deg: i * 5, share: varAt(i * 5) / tot }));
  return { P2, tot, varAt, theta1, lam1, lam2, keep1: lam1 / tot, keepSize: varAt(0) / tot, keepDist: varAt(90) / tot, curve, corr: cxy / Math.sqrt(cxx * cyy) };
})();

/* ====================================================================== 3. density: k-nearest-neighbour score */
const proj2 = (z: number[]): P => [PCA.comps[0].reduce((s, c, i) => s + c * z[i], 0), PCA.comps[1].reduce((s, c, i) => s + c * z[i], 0)];
export const MAP_ALL: P[] = XZ.map(proj2);
export const MAP_ALL_RANGE = [Math.min(...MAP_ALL.flatMap((p) => p)), Math.max(...MAP_ALL.flatMap((p) => p))];
function knnScore(k: number) {
  return XZ.map((p, i) => mean(XZ.map((q, j) => (j === i ? Infinity : d2(p, q))).sort((a, b) => a - b).slice(0, k).map(Math.sqrt)));
}
export const DENS = (() => {
  const planted = ALL.filter((f) => f.odd).map((f) => f.id);
  const byK = [1, 5].map((k) => {
    const score = knnScore(k);
    const order = score.map((s, i) => ({ i, s })).sort((a, b) => b.s - a.s);
    const at = (m: number) => { const top = order.slice(0, m); const caught = top.filter((t) => planted.includes(t.i)).length; return { m, caught, falseAlarms: m - caught }; };
    return { k, score, order, medianScore: [...score].sort((a, b) => a - b)[Math.floor(score.length / 2)], at: [2, 4, 6, 10].map(at) };
  });
  return { planted, byK };
})();

/* ====================================================================== 4. co-occurrence tables */
export const COOC = (() => {
  const n = ALL.length, cnt = AMEN.map((_, i) => ALL.filter((f) => f.items[i]).length);
  const both = AMEN.map((_, a) => AMEN.map((_, b) => ALL.filter((f) => f.items[a] && f.items[b]).length));
  const conf = both.map((row, a) => row.map((v) => v / cnt[a]));
  const lift = both.map((row, a) => row.map((v, b) => (v / cnt[a]) / (cnt[b] / n)));
  let hi = { a: 0, b: 1, v: -Infinity }, lo = { a: 0, b: 1, v: Infinity };
  for (let a = 0; a < AMEN.length; a++) for (let b = 0; b < AMEN.length; b++) if (a !== b) {
    if (lift[a][b] > hi.v) hi = { a, b, v: lift[a][b] };
    if (lift[a][b] < lo.v) lo = { a, b, v: lift[a][b] };
  }
  const rulesAt = [0.05, 0.1, 0.2, 0.3].map((sup) => {
    let c = 0, up = 0;
    for (let a = 0; a < AMEN.length; a++) for (let b = 0; b < AMEN.length; b++) {
      if (a === b || both[a][b] / n < sup) continue;
      c++; if (lift[a][b] >= 1.2) up++;
    }
    return { sup, rules: c, liftOver: up };
  });
  return { n, cnt, both, conf, lift, hi, lo, rulesAt, topPair: RULES.top[0] };
})();

/* ====================================================================== 5. judging: elbow and per-flat silhouette */
function silPoints(pts: number[][], assign: number[], k: number) {
  const dm = pts.map((p) => pts.map((q) => Math.sqrt(d2(p, q))));
  return pts.map((_, i) => {
    const own = pts.map((_, j) => j).filter((j) => j !== i && assign[j] === assign[i]);
    const a = own.length ? mean(own.map((j) => dm[i][j])) : 0;
    let b = Infinity;
    for (let c = 0; c < k; c++) if (c !== assign[i]) { const m = pts.map((_, j) => j).filter((j) => assign[j] === c); if (m.length) b = Math.min(b, mean(m.map((j) => dm[i][j]))); }
    return own.length ? (b - a) / Math.max(a, b) : 0;
  });
}
export const ELBOW = (() => {
  const k1 = KM.total;
  const rows = [2, 3, 4, 5, 6].map((k) => {
    const run = best(XC, k, 100 + k, 8), sil = silhouette(XC, run.assign, k), pts = silPoints(XC, run.assign, k);
    const groups = Array.from({ length: k }, (_, c) => pts.filter((_, i) => run.assign[i] === c).sort((a, b) => b - a));
    return { k, inertia: run.inertia, sil, assign: run.assign, groups, negative: pts.filter((v) => v < 0).length };
  });
  const inertias = [k1, ...rows.map((r) => r.inertia)];
  const drops = rows.map((r, i) => inertias[i] - r.inertia);
  const rel = rows.map((_, i) => drops[i] / inertias[i]);
  return { k1, rows, drops, inertias, rel };
})();

/* ====================================================================== 6. pitfall: scale */
export const SCALE = (() => {
  const raw = ALL.slice(0, NC).map((f) => [...f.x]);
  const vars = raw[0].map((_, d) => mean(raw.map((r) => (r[d] - mean(raw.map((q) => q[d]))) ** 2)));
  const totV = vars.reduce((a, b) => a + b, 0);
  const rawRun = best(raw, 3, 31, 8), scaledRun = best(XC, 3, 32, 8);
  let same = 0, tot = 0;
  for (let i = 0; i < NC; i++) for (let j = i + 1; j < NC; j++) { tot++; if ((rawRun.assign[i] === rawRun.assign[j]) === (scaledRun.assign[i] === scaledRun.assign[j])) same++; }
  const sizes = (a: number[]) => [0, 1, 2].map((c) => a.filter((v) => v === c).length).sort((x, y) => y - x);
  return {
    share: vars.map((v) => v / totV), rawAssign: rawRun.assign, scaledAssign: scaledRun.assign,
    rawPurity: purityOf(rawRun.assign, TRUTH), scaledPurity: purityOf(scaledRun.assign, TRUTH),
    rawSil: silhouette(XC, rawRun.assign, 3), scaledSil: silhouette(XC, scaledRun.assign, 3),
    pairAgree: same / tot, rawSizes: sizes(rawRun.assign), scaledSizes: sizes(scaledRun.assign),
  };
})();

/* ====================================================================== 7. pitfall: clusters in noise */
export const NOISE = (() => {
  const lo = XC[0].map((_, d) => Math.min(...XC.map((r) => r[d]))), hi = XC[0].map((_, d) => Math.max(...XC.map((r) => r[d])));
  const draw = (seed: number) => { const r = rng(seed); return Array.from({ length: NC }, () => lo.map((l, d) => l + r() * (hi[d] - l))); };
  const pts = draw(555);
  const byK = [2, 3, 4, 5, 6].map((k) => { const run = best(pts, k, 600 + k, 8); return { k, assign: run.assign, sil: silhouette(pts, run.assign, k), inertia: run.inertia }; });
  const total = (p: number[][]) => { const m = p[0].map((_, d) => mean(p.map((r) => r[d]))); return p.reduce((s, r) => s + d2(r, m), 0); };
  const tot = total(pts), k3 = byK[1];
  const many = Array.from({ length: 30 }, (_, i) => { const p = draw(900 + i); return silhouette(p, best(p, 3, 950 + i, 4).assign, 3); });
  const realSil = ELBOW.rows[1].sil;
  return {
    pts, map: pts.map(proj2), byK, k3, tot, realSil, many, manyMean: mean(many), manyMax: Math.max(...many), manyMin: Math.min(...many),
    explainedNoise: 1 - k3.inertia / tot, explainedReal: 1 - ELBOW.rows[1].inertia / KM.total, beatCount: many.filter((v) => v >= realSil).length,
  };
})();
