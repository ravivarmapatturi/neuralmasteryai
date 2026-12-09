import { randn, rng } from './ml2Common';

/* ---------- generalization: polynomial degree vs train / validation error ---------- */
const r = rng(64);
const truth = (x: number) => Math.sin(2.5 * x);
export const TR = Array.from({ length: 14 }, () => { const x = r() * 2 - 1; return [x, truth(x) + 0.25 * randn(r)] as [number, number]; });
export const VA = Array.from({ length: 60 }, () => { const x = r() * 2 - 1; return [x, truth(x) + 0.25 * randn(r)] as [number, number]; });
function lstsq(A: number[][], b: number[], ridge = 1e-8) {
  const d = A[0].length; const M = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (__, j) => A.reduce((s, row) => s + row[i] * row[j], 0) + (i === j ? ridge : 0)));
  const v = Array.from({ length: d }, (_, i) => A.reduce((s, row, k) => s + row[i] * b[k], 0));
  for (let i = 0; i < d; i++) { let p = i; for (let j = i + 1; j < d; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; [v[i], v[p]] = [v[p], v[i]]; for (let j = i + 1; j < d; j++) { const f = M[j][i] / M[i][i]; for (let c = i; c < d; c++) M[j][c] -= f * M[i][c]; v[j] -= f * v[i]; } }
  const w = new Array(d).fill(0); for (let i = d - 1; i >= 0; i--) { let s = v[i]; for (let c = i + 1; c < d; c++) s -= M[i][c] * w[c]; w[i] = s / M[i][i]; } return w;
}
export const polyFit = (deg: number) => lstsq(TR.map(([x]) => Array.from({ length: deg + 1 }, (_, k) => x ** k)), TR.map((p) => p[1]));
export const polyEval = (w: number[], x: number) => w.reduce((s, c, k) => s + c * x ** k, 0);
const mse = (w: number[], D: [number, number][]) => D.reduce((s, [x, y]) => s + (polyEval(w, x) - y) ** 2, 0) / D.length;
export const DEGREES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
export const CURVE = DEGREES.map((d) => { const w = polyFit(d); return { d, train: mse(w, TR), val: mse(w, VA) }; });
export const BEST_DEG = CURVE.reduce((a, b) => (b.val < a.val ? b : a)).d;

/* ---------- leakage: feature selection on pure noise ---------- */
const r2 = rng(2024);
export const NS = 50, NF = 1000, KSEL = 10, FOLDS = 5;
const Xn = Array.from({ length: NS }, () => Array.from({ length: NF }, () => randn(r2)));
const yn = Array.from({ length: NS }, (_, i) => i % 2);
const corrAbs = (idx: number[], f: number) => { const m = idx.reduce((s, i) => s + Xn[i][f], 0) / idx.length, my = idx.reduce((s, i) => s + yn[i], 0) / idx.length; let c = 0, a = 0, b = 0; idx.forEach((i) => { c += (Xn[i][f] - m) * (yn[i] - my); a += (Xn[i][f] - m) ** 2; b += (yn[i] - my) ** 2; }); return Math.abs(c / Math.sqrt(a * b)); };
const select = (idx: number[]) => Array.from({ length: NF }, (_, f) => ({ f, c: corrAbs(idx, f) })).sort((p, q) => q.c - p.c).slice(0, KSEL).map((x) => x.f);
const perm = Array.from({ length: NS }, (_, i) => (i * 17) % NS);
export const FOLD_OF = perm.map((_, i) => i % FOLDS);
function nearestCentroid(train: number[], test: number[], feats: number[]) {
  const cen = [0, 1].map((c) => feats.map((f) => { const m = train.filter((i) => yn[i] === c); return m.reduce((s, i) => s + Xn[i][f], 0) / m.length; }));
  return test.filter((i) => { const d = cen.map((cc) => feats.reduce((s, f, k) => s + (Xn[i][f] - cc[k]) ** 2, 0)); return (d[1] < d[0] ? 1 : 0) === yn[i]; }).length / test.length;
}
const all = Array.from({ length: NS }, (_, i) => i);
const leakFeats = select(all);
export const LEAK = Array.from({ length: FOLDS }, (_, k) => { const te = all.filter((i) => FOLD_OF[i] === k), tr = all.filter((i) => FOLD_OF[i] !== k); return nearestCentroid(tr, te, leakFeats); });
export const CLEAN = Array.from({ length: FOLDS }, (_, k) => { const te = all.filter((i) => FOLD_OF[i] === k), tr = all.filter((i) => FOLD_OF[i] !== k); return nearestCentroid(tr, te, select(tr)); });
export const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
