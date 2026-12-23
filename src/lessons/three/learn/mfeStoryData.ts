/**
 * Every number in the matrix-factorization lesson. One 4x4 rating table (made up, four gaps), rank 2.
 * Everything is computed here from the table and a fixed seed: the by-hand rows use values rounded the way a person would
 * (2 decimals for vectors, 3 for products) and every later row is computed from the rounded ones, so each line can be checked.
 * Typed in by hand (illustrative): the ratings, the view counts for the implicit step, the item tag features, lambda, step sizes.
 */
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const f1 = (v: number) => f2(v, 1);
const r2 = (v: number) => rh(v, 2), r3 = (v: number) => rh(v, 3);
export type V2 = [number, number];
export const fv = (v: V2, d = 2) => `(${f2(v[0], d)}, ${f2(v[1], d)})`;

/* ================= the table ================= */
export const UN = ['Alice', 'Bob', 'Charlie', 'Diana'];
export const IN = ['Algebra', 'VecSearch', 'TwoTower', 'GraphRAG'];
export const R: (number | null)[][] = [
  [5, 4, null, 1],
  [4, 5, 2, null],
  [null, 2, 5, 4],
  [1, null, 4, 5],
];
export const NU = 4, NI = 4, K = 2, LAM = 0.1;
export type Obs = { u: number; i: number; r: number };
export const OBS: Obs[] = R.flatMap((row, u) => row.map((r, i) => ({ u, i, r })).filter((x): x is Obs => x.r !== null));
export const GAPS = R.flatMap((row, u) => row.map((r, i) => ({ u, i, r })).filter((x) => x.r === null)).map(({ u, i }) => ({ u, i }));
export const N_OBS = OBS.length;
export const MU = OBS.reduce((s, o) => s + o.r, 0) / N_OBS;
export const PER = 3; // every user and every item has exactly 3 known ratings
export const dot = (a: V2, b: V2) => a[0] * b[0] + a[1] * b[1];
export const norm = (a: V2) => Math.hypot(a[0], a[1]);
export const cosv = (a: V2, b: V2) => dot(a, b) / (norm(a) * norm(b));
export const angle = (a: V2) => (Math.atan2(a[1], a[0]) * 180) / Math.PI;
/** hand dot product: two products rounded to 3 decimals, then their sum */
export const hd = (a: V2, b: V2) => { const p1 = r3(a[0] * b[0]), p2 = r3(a[1] * b[1]); return { p1, p2, s: r3(p1 + p2) }; };

export type F = V2[];
const cp = (F: F): F => F.map((v) => [...v] as V2);
const sse = (U: F, V: F) => OBS.reduce((s, o) => s + (o.r - dot(U[o.u], V[o.i])) ** 2, 0);
const pen = (U: F, V: F) => LAM * [...U, ...V].reduce((s, v) => s + v[0] ** 2 + v[1] ** 2, 0);
export const loss = (U: F, V: F) => sse(U, V) + pen(U, V);
export const rmse = (U: F, V: F) => Math.sqrt(sse(U, V) / N_OBS);

export const shuffled = <T,>(xs: T[], rng: () => number): T[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ================= seeded start, SGD run ================= */
export const SEED = 11;
const rngI = mulberry(SEED);
const initV2 = (): V2 => [r2(0.1 + 0.5 * rngI()), r2(0.1 + 0.5 * rngI())];
export const U_INIT: F = Array.from({ length: NU }, initV2);
export const V_INIT: F = Array.from({ length: NI }, initV2);
export const ETA = 0.05;
export const EPOCHS = 200;
export const sgdStep = (u: V2, v: V2, r: number, eta = ETA, lam = LAM) => {
  const e = r - dot(u, v), g = lam / PER;
  return { e, u: [u[0] + eta * (e * v[0] - g * u[0]), u[1] + eta * (e * v[1] - g * u[1])] as V2, v: [v[0] + eta * (e * u[0] - g * v[0]), v[1] + eta * (e * u[1] - g * v[1])] as V2 };
};
export const SGD = (() => {
  const rng = mulberry(SEED + 1), U = cp(U_INIT), V = cp(V_INIT);
  const lossC = [loss(U, V)], rmseC = [rmse(U, V)], snaps: Record<number, { U: F; V: F }> = { 0: { U: cp(U), V: cp(V) } };
  for (let ep = 1; ep <= EPOCHS; ep++) {
    const order = shuffled([...OBS.keys()], rng);
    for (const k of order) { const o = OBS[k], s = sgdStep(U[o.u], V[o.i], o.r); U[o.u] = s.u; V[o.i] = s.v; }
    lossC.push(loss(U, V)); rmseC.push(rmse(U, V));
    if ([1, 5, 20, 50, 200].includes(ep)) snaps[ep] = { U: cp(U), V: cp(V) };
  }
  return { U, V, lossC, rmseC, snaps };
})();
/** learned factors rounded to 2 decimals: the vectors every by-hand row after this uses */
export const UL: F = SGD.U.map((v) => [r2(v[0]), r2(v[1])] as V2);
export const VL: F = SGD.V.map((v) => [r2(v[0]), r2(v[1])] as V2);
export const predL = (u: number, i: number) => dot(UL[u], VL[i]);
export const RMSE_L = rmse(UL, VL), LOSS_L = loss(UL, VL), SSE_L = sse(UL, VL), PEN_L = pen(UL, VL);

/* ---- step 1: the table and its size ---- */
export const SPARSE = GAPS.length / (NU * NI);
export const PARAMS = (NU + NI) * K;

/* ---- step 2: predict a gap by hand (Alice x TwoTower) ---- */
export const GAP_A = { u: 0, i: 2 };
export const H2 = (() => {
  const u = UL[GAP_A.u], v = VL[GAP_A.i], d = hd(u, v);
  const others = GAPS.map((g) => ({ ...g, p: dot(UL[g.u], VL[g.i]) }));
  return { u, v, ...d, others, cosUV: cosv(u, v), nu: norm(u), nv: norm(v) };
})();
/** every predicted cell, filled table */
export const FILLED = R.map((row, u) => row.map((r, i) => (r === null ? predL(u, i) : r)));
export const HAND_ROW = (u: number) => IN.map((_, i) => hd(UL[u], VL[i]));

/* ---- step 3: the loss ---- */
export const H3 = (() => {
  const rows = OBS.map((o) => { const p = hd(UL[o.u], VL[o.i]).s, e = r3(o.r - p); return { ...o, p, e, e2: r3(e * e) }; });
  const alice = rows.filter((x) => x.u === 0);
  const sseHand = r3(rows.reduce((s, x) => s + x.e2, 0));
  const nrm2 = [...UL, ...VL].map((v) => r3(v[0] * v[0] + v[1] * v[1]));
  const sumNorm = r3(nrm2.reduce((a, b) => a + b, 0));
  const penHand = r3(LAM * sumNorm);
  return { rows, alice, sseHand, sumNorm, penHand, total: r3(sseHand + penHand), aliceSum: r3(alice.reduce((s, x) => s + x.e2, 0)) };
})();
/** what treating the four gaps as zeros does to the fit (same k, same lambda, same ALS) */
function solveRow(A: V2[], y: number[], w: number[] | null, lam: number, extra?: V2[]): V2 {
  let a = lam, b = 0, d = lam, p = 0, q = 0;
  A.forEach((v, k) => { const c = w ? w[k] : 1; a += c * v[0] * v[0]; b += c * v[0] * v[1]; d += c * v[1] * v[1]; p += c * v[0] * y[k]; q += c * v[1] * y[k]; });
  if (extra) { /* unused */ }
  const det = a * d - b * b;
  return [(d * p - b * q) / det, (a * q - b * p) / det];
}
export const alsRun = (Rm: (number | null)[][], V0: F, rounds: number, lam = LAM, W?: number[][]) => {
  let V = cp(V0), U: F = Array.from({ length: Rm.length }, () => [0, 0] as V2);
  const curve: number[] = [];
  const full = (Uu: F, Vv: F) => Rm.reduce((s, row, u) => s + row.reduce((t: number, r, i) => (r === null ? t : t + (W ? W[u][i] : 1) * (r - dot(Uu[u], Vv[i])) ** 2), 0), 0) + lam * [...Uu, ...Vv].reduce((s, v) => s + v[0] ** 2 + v[1] ** 2, 0);
  for (let k = 0; k < rounds; k++) {
    U = Rm.map((row, u) => { const ix = row.map((r, i) => (r === null ? -1 : i)).filter((i) => i >= 0); return solveRow(ix.map((i) => V[i]), ix.map((i) => row[i] as number), W ? ix.map((i) => W[u][i]) : null, lam); });
    curve.push(full(U, V));
    V = Array.from({ length: Rm[0].length }, (_, i) => { const ix = Rm.map((row, u) => (row[i] === null ? -1 : u)).filter((u) => u >= 0); return solveRow(ix.map((u) => U[u]), ix.map((u) => Rm[u][i] as number), W ? ix.map((u) => W[u][i]) : null, lam); });
    curve.push(full(U, V));
  }
  return { U, V, curve };
};
export const ZERO_FILL = (() => {
  const Rz = R.map((row) => row.map((r) => (r === null ? 0 : r)));
  const run = alsRun(Rz, V_INIT, 40);
  const gapPred = GAPS.map((g) => dot(run.U[g.u], run.V[g.i]));
  const obsRmse = Math.sqrt(OBS.reduce((s, o) => s + (o.r - dot(run.U[o.u], run.V[o.i])) ** 2, 0) / N_OBS);
  return { gapPred, mean: gapPred.reduce((a, b) => a + b, 0) / gapPred.length, obsRmse };
})();
export const MASKED_ALS = (() => { const run = alsRun(R, V_INIT, 40); const gapPred = GAPS.map((g) => dot(run.U[g.u], run.V[g.i])); return { ...run, gapPred, mean: gapPred.reduce((a, b) => a + b, 0) / gapPred.length, rmse: rmse(run.U, run.V) }; })();
/** leave one known rating out, refit with ALS, predict it: error per lambda */
export const LOO = [0.01, 0.1, 1].map((lam) => {
  const errs = OBS.map((o) => { const Rm = R.map((row) => [...row]); Rm[o.u][o.i] = null; const run = alsRun(Rm, V_INIT, 40, lam); return Math.abs(o.r - dot(run.U[o.u], run.V[o.i])); });
  return { lam, mae: errs.reduce((a, b) => a + b, 0) / errs.length, errs };
});

/* ---- step 4: one SGD update by hand (Alice x Algebra) ---- */
export const H4 = (() => {
  const o = { u: 0, i: 0, r: R[0][0] as number }, u = U_INIT[0], v = V_INIT[0], pr = hd(u, v), p = pr.s, e = r3(o.r - p), g = r3(LAM / PER);
  const ev_u: V2 = [r3(e * v[0]), r3(e * v[1])], ev_v: V2 = [r3(e * u[0]), r3(e * u[1])];
  const reg_u: V2 = [r3(g * u[0]), r3(g * u[1])], reg_v: V2 = [r3(g * v[0]), r3(g * v[1])];
  const un: V2 = [r3(u[0] + ETA * (ev_u[0] - reg_u[0])), r3(u[1] + ETA * (ev_u[1] - reg_u[1]))];
  const vn: V2 = [r3(v[0] + ETA * (ev_v[0] - reg_v[0])), r3(v[1] + ETA * (ev_v[1] - reg_v[1]))];
  const pn = hd(un, vn).s, en = r3(o.r - pn);
  return { o, u, v, pr, p, e, g, ev_u, ev_v, reg_u, reg_v, un, vn, pn, en };
})();

/* ---- step 5: the run ---- */
export const CK = [0, 1, 2, 3, 5, 10, 20, 50, 100, 200];
export const SGD_FINAL = { loss: SGD.lossC[EPOCHS], rmse: SGD.rmseC[EPOCHS] };
export const SGD_LOSS_NONINC = SGD.lossC.slice(1).every((v, k) => v <= SGD.lossC[k] + 1e-9);
export const SGD_UP_EPOCHS = SGD.lossC.slice(1).map((v, k) => (v > SGD.lossC[k] + 1e-9 ? k + 1 : -1)).filter((k) => k > 0);
export const ALS_FROM_INIT = alsRun(R, V_INIT, 40);
export const ALS_LOSS_MONO = ALS_FROM_INIT.curve.slice(1).every((v, k) => v <= ALS_FROM_INIT.curve[k] + 1e-9);
/** epochs for SGD to get below the loss ALS reaches after 10 rounds */
export const ALS_TARGET = ALS_FROM_INIT.curve[ALS_FROM_INIT.curve.length - 1];
export const SGD_NEAR = SGD.lossC.findIndex((v) => v < ALS_TARGET + 0.05);
/** do the users/items of the same taste group sit near each other in the learned map? */
export const MAP_COS = {
  aliceBob: cosv(SGD.U[0], SGD.U[1]), charlieDiana: cosv(SGD.U[2], SGD.U[3]), aliceCharlie: cosv(SGD.U[0], SGD.U[2]),
  algVec: cosv(SGD.V[0], SGD.V[1]), ttGraph: cosv(SGD.V[2], SGD.V[3]), algGraph: cosv(SGD.V[0], SGD.V[3]),
};
export const GROUP_OK = MAP_COS.aliceBob > MAP_COS.aliceCharlie && MAP_COS.algVec > MAP_COS.algGraph && MAP_COS.charlieDiana > MAP_COS.aliceCharlie;
/** several seeds: does the same grouping appear every time? (labelled as a robustness check) */
export const SEEDS = Array.from({ length: 20 }, (_, s) => {
  const r = mulberry(100 + s), mk = (): V2 => [r2(0.1 + 0.5 * r()), r2(0.1 + 0.5 * r())];
  const U = Array.from({ length: NU }, mk), V = Array.from({ length: NI }, mk), rr = mulberry(500 + s);
  for (let ep = 0; ep < EPOCHS; ep++) { for (const k of shuffled([...OBS.keys()], rr)) { const o = OBS[k], st = sgdStep(U[o.u], V[o.i], o.r); U[o.u] = st.u; V[o.i] = st.v; } }
  return { rmse: rmse(U, V), ok: cosv(U[0], U[1]) > cosv(U[0], U[2]) && cosv(V[0], V[1]) > cosv(V[0], V[3]) && cosv(U[2], U[3]) > cosv(U[0], U[2]) };
});
export const SEEDS_OK = SEEDS.filter((s) => s.ok).length;
export const SEEDS_RMSE = [Math.min(...SEEDS.map((s) => s.rmse)), Math.max(...SEEDS.map((s) => s.rmse))];

/* ---- step 6: ALS, one user row by hand (Alice, V fixed at the start values) ---- */
export const H6 = (() => {
  const u = 0, ix = R[u].map((r, i) => (r === null ? -1 : i)).filter((i) => i >= 0), A = ix.map((i) => V_INIT[i]), y = ix.map((i) => R[u][i] as number);
  const r4 = (v: number) => rh(v, 4);
  const a = r4(A.reduce((s, v) => s + v[0] * v[0], 0)), b = r4(A.reduce((s, v) => s + v[0] * v[1], 0)), d = r4(A.reduce((s, v) => s + v[1] * v[1], 0));
  const p = r4(A.reduce((s, v, k) => s + v[0] * y[k], 0)), q = r4(A.reduce((s, v, k) => s + v[1] * y[k], 0));
  const a2 = r4(a + LAM), d2 = r4(d + LAM), det = r4(a2 * d2 - b * b);
  const x: V2 = [r2((d2 * p - b * q) / det), r2((a2 * q - b * p) / det)];
  const exact = solveRow(A, y, null, LAM);
  const res = ix.map((i, k) => ({ i, y: y[k], p: hd(x, V_INIT[i]).s }));
  return { ix, A, y, a, b, d, p, q, a2, d2, det, x, exact, res };
})();
export const ALS_H = ALS_FROM_INIT;
export const ALS_RMSE0 = (() => { const run = alsRun(R, V_INIT, 1); return { rmse1: rmse(run.U, run.V), loss1: run.curve[0] }; })();

/* ---- step 7: biases ---- */
export const B = (() => {
  const itemB = IN.map((_, i) => { const xs = OBS.filter((o) => o.i === i); return xs.reduce((s, o) => s + (o.r - MU), 0) / xs.length; });
  const userB = UN.map((_, u) => { const xs = OBS.filter((o) => o.u === u); return xs.reduce((s, o) => s + (o.r - MU - itemB[o.i]), 0) / xs.length; });
  const bias = (u: number, i: number) => MU + userB[u] + itemB[i];
  const rmseBias = Math.sqrt(OBS.reduce((s, o) => s + (o.r - bias(o.u, o.i)) ** 2, 0) / N_OBS);
  const rmseMu = Math.sqrt(OBS.reduce((s, o) => s + (o.r - MU) ** 2, 0) / N_OBS);
  /** MF on the residual after the bias part (ALS, same lambda) */
  const Rres = R.map((row, u) => row.map((r, i) => (r === null ? null : r - bias(u, i))));
  const run = alsRun(Rres, V_INIT, 40);
  const rmseBiasMf = Math.sqrt(OBS.reduce((s, o) => s + (o.r - bias(o.u, o.i) - dot(run.U[o.u], run.V[o.i])) ** 2, 0) / N_OBS);
  const gapBias = GAPS.map((g) => bias(g.u, g.i)), gapFull = GAPS.map((g) => bias(g.u, g.i) + dot(run.U[g.u], run.V[g.i]));
  const loo = (use: 'mu' | 'bias' | 'mf' | 'both') => OBS.reduce((s, o) => {
    const Rm = R.map((row) => [...row]); Rm[o.u][o.i] = null;
    const xs = OBS.filter((x) => !(x.u === o.u && x.i === o.i)), mu = xs.reduce((a, x) => a + x.r, 0) / xs.length;
    const ib = IN.map((_, i) => { const ys = xs.filter((x) => x.i === i); return ys.reduce((a, x) => a + (x.r - mu), 0) / ys.length; });
    const ub = UN.map((_, u) => { const ys = xs.filter((x) => x.u === u); return ys.reduce((a, x) => a + (x.r - mu - ib[x.i]), 0) / ys.length; });
    const b = mu + ub[o.u] + ib[o.i];
    let pred = use === 'mu' ? mu : b;
    if (use === 'mf') pred = dot(alsRun(Rm, V_INIT, 40).U[o.u], alsRun(Rm, V_INIT, 40).V[o.i]);
    if (use === 'both') { const rr = Rm.map((row, u) => row.map((r, i) => (r === null ? null : r - (mu + ub[u] + ib[i])))); const run2 = alsRun(rr, V_INIT, 40); pred = b + dot(run2.U[o.u], run2.V[o.i]); }
    return s + Math.abs(o.r - pred);
  }, 0) / N_OBS;
  return { itemB, userB, bias, rmseBias, rmseMu, rmseBiasMf, gapBias, gapFull, looMu: loo('mu'), looBias: loo('bias'), looMf: loo('mf'), looBoth: loo('both') };
})();
export const HB = (() => {
  const u = 0, i = 2, ib = B.itemB[i], ub = B.userB[u];
  const iAlg = IN.map((_, j) => { const xs = OBS.filter((o) => o.i === j); return { j, vals: xs.map((o) => o.r), mean: xs.reduce((s, o) => s + o.r, 0) / xs.length }; });
  const uAl = OBS.filter((o) => o.u === 0).map((o) => ({ i: o.i, r: o.r, res: o.r - MU - B.itemB[o.i] }));
  return { u, i, ib, ub, iAlg, uAl, pred: MU + ub + ib };
})();

/* ================= step 8-9: implicit feedback ================= */
export const C: number[][] = [
  [3, 2, 0, 0],
  [2, 4, 1, 0],
  [0, 0, 5, 2],
  [1, 0, 2, 3],
]; // typed in: how many times each user opened each topic (0 = never seen)
export const ALPHA = 1;
export const P_IMP = C.map((row) => row.map((c) => (c > 0 ? 1 : 0)));
export const W_IMP = C.map((row) => row.map((c) => 1 + ALPHA * c));
export const ALPHA_BIG = 10;
export const IALS = (() => {
  const full = P_IMP.map((r) => [...r] as (number | null)[]);
  const run = alsRun(full, V_INIT, 15, LAM, W_IMP);
  const score = (u: number, i: number) => dot(run.U[u], run.V[i]);
  const unseen = C.flatMap((row, u) => row.map((c, i) => ({ u, i, c })).filter((x) => x.c === 0));
  return { ...run, score, unseen };
})();
export const IALS_UNW = (() => { const run = alsRun(P_IMP.map((r) => [...r] as (number | null)[]), V_INIT, 15, LAM); return { ...run, score: (u: number, i: number) => dot(run.U[u], run.V[i]) }; })();
export const UI: F = IALS.U.map((v) => [r2(v[0]), r2(v[1])] as V2);
export const VI: F = IALS.V.map((v) => [r2(v[0]), r2(v[1])] as V2);
export const H8 = (() => {
  const cells = [0, 1, 2, 3].map((i) => {
    const u = 0, p = P_IMP[u][i], w = W_IMP[u][i], est = hd(UI[u], VI[i]).s, err = r3(p - est), e2 = r3(err * err), l = r3(w * e2);
    return { u, i, c: C[u][i], p, w, est, err, e2, l };
  });
  return { cells, sum: r3(cells.reduce((s, c) => s + c.l, 0)), sumU: r3(cells.reduce((s, c) => s + c.e2, 0)) };
})();
export const WTOT = { pos: C.flat().filter((c) => c > 0).reduce((s, c) => s + 1 + ALPHA * c, 0), neg: C.flat().filter((c) => c === 0).length };

/* ---- negative sampling and a pairwise (BPR-style) update ---- */
export const sig = (x: number) => 1 / (1 + Math.exp(-x));
export const BPR = (() => {
  const rng = mulberry(SEED + 5), U = cp(U_INIT), V = cp(V_INIT), eta = 0.1, lam = 0.01;
  const pos = C.flatMap((row, u) => row.map((c, i) => ({ u, i, c })).filter((x) => x.c > 0));
  const negOf = (u: number) => C[u].map((c, i) => ({ c, i })).filter((x) => x.c === 0).map((x) => x.i);
  const auc = () => { let ok = 0, n = 0; C.forEach((row, u) => row.forEach((c, i) => { if (c > 0) negOf(u).forEach((j) => { n++; if (dot(U[u], V[i]) > dot(U[u], V[j])) ok++; }); })); return ok / n; };
  const aucC = [auc()];
  let first: { u: number; i: number; j: number } | null = null;
  const draws = [] as { u: number; i: number; j: number }[];
  for (let ep = 0; ep < 200; ep++) {
    for (const p of shuffled(pos, rng)) {
      const ng = negOf(p.u), j = ng[Math.floor(rng() * ng.length)], u = U[p.u], vi = V[p.i], vj = V[j];
      const x = dot(u, vi) - dot(u, vj), g = 1 - sig(x);
      U[p.u] = [u[0] + eta * (g * (vi[0] - vj[0]) - lam * u[0]), u[1] + eta * (g * (vi[1] - vj[1]) - lam * u[1])];
      V[p.i] = [vi[0] + eta * (g * u[0] - lam * vi[0]), vi[1] + eta * (g * u[1] - lam * vi[1])];
      V[j] = [vj[0] + eta * (-g * u[0] - lam * vj[0]), vj[1] + eta * (-g * u[1] - lam * vj[1])];
      if (ep === 0 && !first) first = { u: p.u, i: p.i, j };
      if (ep === 0) draws.push({ u: p.u, i: p.i, j });
    }
    if ([0, 4, 19, 199].includes(ep)) aucC.push(auc());
  }
  return { U, V, pos, aucC, first, draws, finalAuc: auc(), negOf };
})();
/** one pairwise update by hand, from the seeded start values: the first sampled (user 0 positive, negative) pair of the run */
export const HP = (() => {
  const d0 = BPR.draws.find((d) => d.u === 0)!, u = U_INIT[0], vi = V_INIT[d0.i], vj = V_INIT[d0.j], eta = 0.1;
  const si = hd(u, vi).s, sj = hd(u, vj).s, x = r3(si - sj), s = r3(sig(x)), l = r3(-Math.log(s)), g = r3(1 - s);
  const dvec: V2 = [r3(vi[0] - vj[0]), r3(vi[1] - vj[1])];
  const un: V2 = [r3(u[0] + eta * g * dvec[0]), r3(u[1] + eta * g * dvec[1])];
  const vin: V2 = [r3(vi[0] + eta * g * u[0]), r3(vi[1] + eta * g * u[1])];
  const vjn: V2 = [r3(vj[0] - eta * g * u[0]), r3(vj[1] - eta * g * u[1])];
  const xn = r3(hd(un, vin).s - hd(un, vjn).s), ln = r3(-Math.log(sig(xn)));
  return { i: d0.i, j: d0.j, u, vi, vj, eta, si, sj, x, s, l, g, dvec, un, vin, vjn, xn, ln };
})();
/** cost of treating every blank as a negative vs sampling m per positive, at a made-up catalogue size (arithmetic only) */
export const CATALOG = { users: 1_000_000, items: 100_000, posPerUser: 20, m: 4 };
export const COST = { full: CATALOG.users * CATALOG.items, sampled: CATALOG.users * CATALOG.posPerUser * (1 + CATALOG.m) };

/* ================= step 10: nearest neighbours and rotation ================= */
export const SIM = IN.map((_, a) => IN.map((_, b) => cosv(VL[a], VL[b])));
export const SIM_NN = IN.map((_, a) => { let best = -1, bs = -2; IN.forEach((_, b) => { if (b !== a && SIM[a][b] > bs) { bs = SIM[a][b]; best = b; } }); return { a, b: best, s: bs }; });
export const H10 = (() => { const a = VL[0], b = VL[1], d = hd(a, b).s, na = r3(Math.sqrt(r3(a[0] ** 2 + a[1] ** 2))), nb = r3(Math.sqrt(r3(b[0] ** 2 + b[1] ** 2))); return { a, b, d, na, nb, cos: r3(d / r3(na * nb)) }; })();
export const ROT_DEG = 40;
export const rot = (v: V2, deg = ROT_DEG): V2 => { const t = (deg * Math.PI) / 180; return [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t)]; };
export const ROT = (() => {
  const u = UL[GAP_A.u], v = VL[GAP_A.i], ur = rot(u), vr = rot(v);
  return { ur, vr, before: dot(u, v), after: dot(ur, vr), cosBefore: cosv(VL[0], VL[1]), cosAfter: cosv(rot(VL[0]), rot(VL[1])) };
})();
/** serving cost by arithmetic only */
export const SERVE = { items: 10_000_000, k: 64 };

/* ================= step 11: two-tower ================= */
export const TAGS = ['maths', 'retrieval', 'ranking', 'graphs'];
export const FEAT: number[][] = [[1, 0, 0, 0], [1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 1]]; // typed in: item tags
export const NEW_ITEM = { name: 'KG Retrieval', f: [0, 1, 0, 1] };
/** item tower (illustrative, no training): a tag's vector is the average of the learned vectors of the items that carry the tag; an item's vector is the average of its tags' vectors */
export const TOWER = (() => {
  const t: V2[] = TAGS.map((_, k) => { const ix = FEAT.map((f, i) => (f[k] ? i : -1)).filter((i) => i >= 0); return [r2(ix.reduce((s, i) => s + VL[i][0], 0) / ix.length), r2(ix.reduce((s, i) => s + VL[i][1], 0) / ix.length)] as V2; });
  const emb = (f: number[]): V2 => { const ix = f.map((x, k) => (x ? k : -1)).filter((k) => k >= 0); return [r2(ix.reduce((s, k) => s + t[k][0], 0) / ix.length), r2(ix.reduce((s, k) => s + t[k][1], 0) / ix.length)]; };
  const fit = VL.map((v, i) => { const e = emb(FEAT[i]); return { v, e, err: norm([v[0] - e[0], v[1] - e[1]]), cos: cosv(v, e) }; });
  return { t, emb, fit };
})();
export const HT = (() => {
  const f = NEW_ITEM.f, idx = f.map((x, k) => (x ? k : -1)).filter((k) => k >= 0), t = TOWER.t;
  const sum: V2 = [r3(idx.reduce((s, k) => s + t[k][0], 0)), r3(idx.reduce((s, k) => s + t[k][1], 0))];
  const v: V2 = [r3(sum[0] / idx.length), r3(sum[1] / idx.length)];
  const s = hd(UL[0], v);
  return { idx, sum, v, s, ix: [1, 2] };
})();

/* ================= exported helpers for the movies ================= */
export const SSE_OF = (U: F, V: F) => sse(U, V);
export const PEN_OF = (U: F, V: F) => pen(U, V);
export const ALS_ROUND = (r: number) => ALS_FROM_INIT.curve[2 * r - 1];
export const UCOL = ['#2563eb', '#0d9488', '#ea580c', '#7c3aed'];
export const ICOL = ['#16a34a', '#d97706', '#dc2626', '#db2777'];
