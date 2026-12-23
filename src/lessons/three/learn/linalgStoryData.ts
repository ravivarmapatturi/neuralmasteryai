/**
 * Every number in the linear-algebra lesson, computed here (exact arithmetic on small integers, no randomness).
 * Running example: six houses, each a vector (size in 50 m² units, rooms). The same six arrows are carried through:
 * arrows, sums, dot products (a price model), cosine and norms, matrices as moves of the plane, a neural layer W x + b,
 * span/rank, determinant, inverse, eigenvectors, SVD, low-rank compression, quadratic forms and least squares.
 */
import { det, eig2, mul, POWER as POWER_RAW, qf, type M2 } from './MsrLinAlgMath';
import { svdJacobi } from './pcaStoryData';

export type V2 = [number, number];
export type { M2 };
export const RAD = Math.PI / 180;
export const dot2 = (a: V2, b: V2) => a[0] * b[0] + a[1] * b[1];
export const len2 = (a: V2) => Math.hypot(a[0], a[1]);
export const angDeg = (a: V2) => (Math.atan2(a[1], a[0]) * 180) / Math.PI;
export const cosOf = (a: V2, b: V2) => dot2(a, b) / (len2(a) * len2(b));
export const I2: M2 = [[1, 0], [0, 1]];
export const matMul = (A: M2, B: M2): M2 => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
];
export const lerpM = (A: M2, B: M2, k: number): M2 => [[A[0][0] + (B[0][0] - A[0][0]) * k, A[0][1] + (B[0][1] - A[0][1]) * k], [A[1][0] + (B[1][0] - A[1][0]) * k, A[1][1] + (B[1][1] - A[1][1]) * k]];
export const rotM = (deg: number): M2 => [[Math.cos(deg * RAD), -Math.sin(deg * RAD)], [Math.sin(deg * RAD), Math.cos(deg * RAD)]];
export const inv2 = (M: M2): M2 => { const d = det(M); return [[M[1][1] / d, -M[0][1] / d], [-M[1][0] / d, M[0][0] / d]]; };
export const trn = (M: M2): M2 => [[M[0][0], M[1][0]], [M[0][1], M[1][1]]];

/* ================= 1. the six houses ================= */
export const FEATURES = ['size (50 m² units)', 'rooms'] as const;
export const HOUSES: { id: string; v: V2 }[] = [
  { id: 'A', v: [1, 1] }, { id: 'B', v: [2, 1] }, { id: 'C', v: [2, 2] }, { id: 'D', v: [3, 2] }, { id: 'E', v: [4, 2] }, { id: 'F', v: [3, 3] },
];
export const H = (id: string) => HOUSES.find((h) => h.id === id)!.v;
export const VEC = HOUSES.map((h) => ({ id: h.id, v: h.v, len: len2(h.v), ang: angDeg(h.v) }));

/* ================= 2. add, scale, average ================= */
export const EXT: V2 = [1, 1];
export const ADD = (() => {
  const sum: V2 = [H('B')[0] + EXT[0], H('B')[1] + EXT[1]];
  const dbl: V2 = [2 * H('B')[0], 2 * H('B')[1]];
  const matchId = (p: V2) => HOUSES.find((h) => h.v[0] === p[0] && h.v[1] === p[1])?.id ?? '?';
  const mean: V2 = [HOUSES.reduce((s, h) => s + h.v[0], 0) / HOUSES.length, HOUSES.reduce((s, h) => s + h.v[1], 0) / HOUSES.length];
  const total: V2 = [HOUSES.reduce((s, h) => s + h.v[0], 0), HOUSES.reduce((s, h) => s + h.v[1], 0)];
  return { sum, dbl, sumId: matchId(sum), dblId: matchId(dbl), mean, total };
})();

/* ================= 3. dot product = a linear price model ================= */
export type WKey = 'size' | 'rooms' | 'both';
export const WOPTS: { key: WKey; name: string; w: V2 }[] = [
  { key: 'size', name: 'price from size only', w: [1, 0] },
  { key: 'rooms', name: 'price from rooms only', w: [0, 1] },
  { key: 'both', name: 'price = 2·size + 1·room', w: [2, 1] },
];
export const DOTS = WOPTS.map((o) => {
  const n = len2(o.w), u: V2 = [o.w[0] / n, o.w[1] / n];
  const rows = HOUSES.map((h) => { const d = dot2(o.w, h.v), sh = d / n; return { id: h.id, v: h.v, dot: d, shadow: sh, foot: [u[0] * sh, u[1] * sh] as V2 }; });
  return { ...o, n, u, rows, order: [...rows].sort((a, b) => b.dot - a.dot).map((r) => r.id) };
});

/* ================= 4. cosine similarity (query house B) ================= */
export const QUERY = 'B';
export const COS = HOUSES.map((h) => {
  const q = H(QUERY);
  return { id: h.id, v: h.v, dot: dot2(q, h.v), nq: len2(q), nh: len2(h.v), cos: cosOf(q, h.v), ang: Math.acos(Math.min(1, cosOf(q, h.v))) / RAD };
});
export const COS_BY_DOT = [...COS].sort((a, b) => b.dot - a.dot).map((r) => r.id);
export const COS_BY_COS = [...COS].sort((a, b) => b.cos - a.cos || a.id.localeCompare(b.id)).map((r) => r.id);

/* ================= 5. norms of house D ================= */
export type PKey = 'l1' | 'l2' | 'linf';
export const normP = (v: V2, p: PKey) => (p === 'l1' ? Math.abs(v[0]) + Math.abs(v[1]) : p === 'l2' ? len2(v) : Math.max(Math.abs(v[0]), Math.abs(v[1])));
export const ballPts = (p: PKey, r: number): V2[] => (p === 'l1' ? [[r, 0], [0, r], [-r, 0], [0, -r], [r, 0]] : p === 'linf' ? [[r, r], [-r, r], [-r, -r], [r, -r], [r, r]]
  : Array.from({ length: 73 }, (_, i) => [r * Math.cos((i / 72) * 2 * Math.PI), r * Math.sin((i / 72) * 2 * Math.PI)] as V2));
export const NORMS = (['l1', 'l2', 'linf'] as PKey[]).map((p) => ({
  key: p, name: p === 'l1' ? 'L1 (add the sizes)' : p === 'l2' ? 'L2 (straight line)' : 'L∞ (biggest entry)',
  v: normP(H('D'), p), all: HOUSES.map((h) => ({ id: h.id, n: normP(h.v, p) })),
}));
export const DIST_BD = { diff: [H('D')[0] - H('B')[0], H('D')[1] - H('B')[1]] as V2, l2: len2([H('D')[0] - H('B')[0], H('D')[1] - H('B')[1]]) };

/* ================= 6. matrices as moves of the plane ================= */
export type TKey = 'stretch' | 'rotate' | 'shear' | 'flip' | 'squash';
export const TF: { key: TKey; name: string; M: M2 }[] = [
  { key: 'stretch', name: 'stretch', M: [[1.5, 0], [0, 0.5]] },
  { key: 'rotate', name: 'rotate 30°', M: rotM(30) },
  { key: 'shear', name: 'shear', M: [[1, 0.5], [0, 1]] },
  { key: 'flip', name: 'mirror', M: [[-1, 0], [0, 1]] },
  { key: 'squash', name: 'squash', M: [[1, 1], [0.5, 0.5]] },
];
export const tf = (k: TKey) => TF.find((t) => t.key === k)!;
/** the matrix part-way through the move: a rotation turns by an angle, every other move slides its entries */
export const matAt = (k: TKey, s: number): M2 => (k === 'rotate' ? rotM(30 * s) : lerpM(I2, tf(k).M, s));
export const TRANS = TF.map((t) => ({
  ...t, det: det(t.M), D: mul(t.M, H('D')), cols: [[t.M[0][0], t.M[1][0]], [t.M[0][1], t.M[1][1]]] as [V2, V2],
  out: HOUSES.map((h) => ({ id: h.id, v: mul(t.M, h.v) })),
  rowDot: [t.M[0][0] * 3 + t.M[0][1] * 2, t.M[1][0] * 3 + t.M[1][1] * 2],
}));

/* ================= 7. composition: order matters ================= */
export const COMPOSE = (() => {
  const R = tf('rotate').M, S = tf('shear').M;
  const mk = (first: string, second: string, M1: M2, M2_: M2) => {
    const P = matMul(M2_, M1);
    return { first, second, M1, M2: M2_, P, D1: mul(M1, H('D')), D2: mul(P, H('D')), out: HOUSES.map((h) => ({ id: h.id, v: mul(P, h.v) })) };
  };
  const a = mk('rotate 30°', 'shear', R, S), b = mk('shear', 'rotate 30°', S, R);
  const gap = Math.hypot(a.D2[0] - b.D2[0], a.D2[1] - b.D2[1]);
  return { a, b, gap, same: gap < 1e-9 };
})();

/* ================= 8. a neural layer: h = ReLU(W x + b) ================= */
export const LAYER = (() => {
  const W: M2 = [[1, -1], [0.75, 0.5]], b: V2 = [-0.5, -2];
  const rows = HOUSES.map((h) => {
    const z = mul(W, h.v), zb: V2 = [z[0] + b[0], z[1] + b[1]], r: V2 = [Math.max(0, zb[0]), Math.max(0, zb[1])];
    return { id: h.id, v: h.v, z, zb, r, dead: [zb[0] < 0, zb[1] < 0] as [boolean, boolean] };
  });
  return { W, b, rows, offUnits: rows.reduce((s, r) => s + r.dead.filter(Boolean).length, 0), params: 4 + 2 };
})();

/* ================= 9. span and independence ================= */
const solve2 = (u: V2, v: V2, w: V2): V2 | null => { const d = u[0] * v[1] - v[0] * u[1]; if (Math.abs(d) < 1e-12) return null; return [(w[0] * v[1] - v[0] * w[1]) / d, (u[0] * w[1] - w[0] * u[1]) / d]; };
export type SpanKey = 'indep' | 'dep';
export const SPAN = (['indep', 'dep'] as SpanKey[]).map((k) => {
  const u: V2 = [2, 1], v: V2 = k === 'indep' ? [-1, 1.5] : [1, 0.5], w: V2 = [1, 2.5];
  const lattice: V2[] = [];
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) lattice.push([a * u[0] + b * v[0], a * u[1] + b * v[1]]);
  return { key: k, u, v, w, lattice, det: u[0] * v[1] - v[0] * u[1], coef: solve2(u, v, w), rank: Math.abs(u[0] * v[1] - v[0] * u[1]) > 1e-12 ? 2 : 1 };
});

/* ================= 10. rank loss ================= */
export const R2: M2 = [[1, -0.5], [0.5, 1]], R1: M2 = [[1, 0.5], [0.5, 0.25]];
export const sv2 = (M: M2) => { const a = M[0][0] ** 2 + M[1][0] ** 2, b = M[0][0] * M[0][1] + M[1][0] * M[1][1], c = M[0][1] ** 2 + M[1][1] ** 2, tr = a + c, d = a * c - b * b, s = Math.sqrt(Math.max(0, tr * tr / 4 - d)); return [Math.sqrt(Math.max(0, tr / 2 + s)), Math.sqrt(Math.max(0, tr / 2 - s))]; };
export const rankAt = (k: number) => { const M = lerpM(R2, R1, k), s = sv2(M); return { M, det: det(M), s1: s[0], s2: s[1], rank: s[1] > 1e-9 ? 2 : 1, out: HOUSES.map((h) => ({ id: h.id, v: mul(M, h.v) })) }; };
export const RANK_END = rankAt(1);
export const RANK_LINE_DIR: V2 = [1, 0.5];

/* ================= 11. determinant = area scale ================= */
export const DET = TF.map((t) => ({ key: t.key, name: t.name, M: t.M, det: det(t.M), area: Math.abs(det(t.M)), corners: [[0, 0], [t.M[0][0], t.M[1][0]], [t.M[0][0] + t.M[0][1], t.M[1][0] + t.M[1][1]], [t.M[0][1], t.M[1][1]]] as V2[] }));

/* ================= 12. inverse and solving A x = b ================= */
export const INV = (() => {
  const A: M2 = [[1, 0.5], [0.5, 1]], x = H('D'), b = mul(A, x), Ai = inv2(A), xr = mul(Ai, b);
  const S: M2 = [[1, 0.5], [0.5, 0.25]], bs: V2 = [3, 4];
  const cross = RANK_LINE_DIR[0] * bs[1] - RANK_LINE_DIR[1] * bs[0];
  return { A, x, b, Ai, xr, det: det(A), S, bs, offLine: Math.abs(cross) / len2(RANK_LINE_DIR), sx: mul(S, x), manyShift: [2, -4] as V2, sameOut: mul(S, [x[0] + 2, x[1] - 4]) };
})();

/* ================= 13. eigenvectors ================= */
export type EKey = 'sym' | 'shear' | 'rot';
export const EIGM: { key: EKey; name: string; M: M2 }[] = [
  { key: 'sym', name: 'symmetric', M: [[2, 1], [1, 2]] },
  { key: 'shear', name: 'shear', M: [[1, 0.5], [0, 1]] },
  { key: 'rot', name: 'rotation 90°', M: [[0, -1], [1, 0]] },
];
export const EIG = EIGM.map((e) => {
  const ev = eig2(e.M), dirs = ev ? (ev[0].l === ev[1].l && Math.abs(e.M[0][1]) > 0 && Math.abs(e.M[1][0]) < 1e-12 ? [ev[0]] : ev) : [];
  const spokes = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI, v: V2 = [Math.cos(a), Math.sin(a)]; return { v, out: mul(e.M, v) }; });
  return { ...e, ev: dirs, det: det(e.M), trace: e.M[0][0] + e.M[1][1], checks: dirs.map((d) => ({ ...d, Av: mul(e.M, d.v) })), spokes };
});

/* ================= 14. power iteration ================= */
export const POWER = POWER_RAW;
export const POWER_STEPS = [0, 1, 2, 3, 4, 6, 8];

/* ================= 15. SVD of a 2x2: turn, stretch, turn ================= */
export type SKey = 'sym' | 'shear' | 'rank1';
export const SVDM: { key: SKey; name: string; M: M2 }[] = [
  { key: 'shear', name: 'shear', M: [[1, 1], [0, 1]] },
  { key: 'sym', name: 'symmetric', M: [[2, 1], [1, 2]] },
  { key: 'rank1', name: 'rank 1', M: [[0.5, 1], [1, 2]] },
];
export const SVD2 = SVDM.map((m) => {
  const a = m.M[0][0] ** 2 + m.M[1][0] ** 2, b = m.M[0][0] * m.M[0][1] + m.M[1][0] * m.M[1][1], c = m.M[0][1] ** 2 + m.M[1][1] ** 2;
  const e = eig2([[a, b], [b, c]])!, v1 = e[0].v, v2: V2 = [-v1[1], v1[0]], s1 = Math.sqrt(Math.max(0, e[0].l)), s2 = Math.sqrt(Math.max(0, e[1].l));
  const m1 = mul(m.M, v1), u1: V2 = [m1[0] / s1, m1[1] / s1];
  const m2 = mul(m.M, v2), u2: V2 = s2 > 1e-9 ? [m2[0] / s2, m2[1] / s2] : [-u1[1], u1[0]];
  const thV = angDeg(v1), thU = angDeg(u1);
  const Vt = rotM(-thV), U = rotM(thU), Sg: M2 = [[s1, 0], [0, s2]];
  const back = matMul(U, matMul(Sg, Vt));
  return { ...m, s1, s2, v1, v2, u1, u2, thV, thU, rank: s2 > 1e-9 ? 2 : 1, resid: Math.max(...[0, 1].flatMap((i) => [0, 1].map((j) => Math.abs(back[i][j] - m.M[i][j])))) };
});
export const svdStage = (k: SKey, t: number): M2 => {
  const s = SVD2.find((q) => q.key === k)!;
  const p1 = Math.min(1, t), p2 = Math.min(1, Math.max(0, t - 1)), p3 = Math.min(1, Math.max(0, t - 2));
  const Vt = rotM(-s.thV * p1), Sg: M2 = [[1 + (s.s1 - 1) * p2, 0], [0, 1 + (s.s2 - 1) * p2]], U = rotM(s.thU * p3);
  return matMul(U, matMul(Sg, Vt));
};

/* ================= 16. low rank: an 8x8 picture ================= */
export const PIC_ROWS = ['..####..', '.#....#.', '#.#..#.#', '#......#', '#.#..#.#', '#..##..#', '.#....#.', '..####..'];
export const PIC = PIC_ROWS.map((r) => r.split('').map((c) => (c === '#' ? 1 : 0)));
export const LOWRANK = (() => {
  const { U, s, V } = svdJacobi(PIC);
  const rank = s.filter((x) => x > 1e-9).length;
  const total = Math.sqrt(s.reduce((a, x) => a + x * x, 0));
  const recon = (k: number) => PIC.map((_, i) => PIC[0].map((__, j) => { let v = 0; for (let t = 0; t < k; t++) v += s[t] * U[i][t] * V[j][t]; return v; }));
  const ks = Array.from({ length: Math.min(6, rank) }, (_, i) => i + 1);
  const steps = ks.map((k) => {
    const R = recon(k);
    const err = Math.sqrt(PIC.reduce((a, row, i) => a + row.reduce((b, v, j) => b + (v - R[i][j]) ** 2, 0), 0));
    const tail = Math.sqrt(s.slice(k).reduce((a, x) => a + x * x, 0));
    const hit = PIC.reduce((a, row, i) => a + row.reduce((b, v, j) => b + ((R[i][j] > 0.5 ? 1 : 0) === v ? 1 : 0), 0), 0);
    return { k, R, err, tail, hit, store: k * (8 + 8 + 1), energy: s.slice(0, k).reduce((a, x) => a + x * x, 0) / (total * total) };
  });
  return { s, rank, steps, full: 64, ks };
})();

/* ================= 17. quadratic forms and curvature ================= */
export type QKey = 'pd' | 'indef' | 'psd';
export const QUADM: { key: QKey; name: string; M: M2 }[] = [
  { key: 'pd', name: 'positive definite', M: [[2, 1], [1, 2]] },
  { key: 'psd', name: 'positive semi-definite', M: [[1, 1], [1, 1]] },
  { key: 'indef', name: 'indefinite', M: [[1, 2], [2, 1]] },
];
export const QUAD = QUADM.map((q) => {
  const ev = eig2(q.M)!, pts: V2[] = [[1, 0.5], [-1, 1], [0.5, -1.2], [-1.4, -0.6], [1.4, 1.2], [0, 1.5], [1.6, -0.8], [-0.4, -0.3]];
  return {
    ...q, l1: ev[0].l, l2: ev[1].l, ev, kind: ev[1].l > 1e-9 ? 'bowl' : ev[1].l > -1e-9 ? 'trough' : 'saddle',
    at: (x: number, y: number) => qf(q.M, x, y), grads: pts.map((p) => ({ p, g: [2 * (q.M[0][0] * p[0] + q.M[0][1] * p[1]), 2 * (q.M[1][0] * p[0] + q.M[1][1] * p[1])] as V2 })),
    minAt: ev[1].v, minVal: qf(q.M, ev[1].v[0], ev[1].v[1]),
  };
});

/* ================= 18. least squares = projection onto the column space ================= */
export const LSQ = (() => {
  const ids = ['A', 'B', 'D'], xs = ids.map((i) => H(i)[0]), y = [3, 7, 5];
  const ones = [1, 1, 1];
  const XtX: M2 = [[3, xs.reduce((a, v) => a + v, 0)], [xs.reduce((a, v) => a + v, 0), xs.reduce((a, v) => a + v * v, 0)]];
  const Xty: V2 = [y.reduce((a, v) => a + v, 0), xs.reduce((a, v, i) => a + v * y[i], 0)];
  const beta = mul(inv2(XtX), Xty);
  const hat = xs.map((x) => beta[0] + beta[1] * x), res = y.map((v, i) => v - hat[i]);
  const d3 = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
  return {
    ids, xs, y, ones, XtX, Xty, beta, hat, res, resNorm: Math.sqrt(d3(res, res)), yNorm: Math.sqrt(d3(y, y)), hatNorm: Math.sqrt(d3(hat, hat)),
    orth: [d3(res, ones), d3(res, xs)], pythag: d3(hat, hat) + d3(res, res) - d3(y, y),
    guess: y.map((_, i) => 0.5 + 2 * xs[i]).map((g, i) => y[i] - g), // an arbitrary other line, for comparison
  };
})();
export const LSQ_OTHER = (() => {
  const b0 = LSQ.beta[0] + 0.8, b1 = LSQ.beta[1] - 0.4, hat = LSQ.xs.map((x) => b0 + b1 * x), r = LSQ.y.map((v, i) => v - hat[i]);
  return { b0, b1, hat, err: Math.sqrt(r.reduce((s, v) => s + v * v, 0)) };
})();
