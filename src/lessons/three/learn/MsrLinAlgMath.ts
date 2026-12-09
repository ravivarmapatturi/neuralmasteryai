/** Linear algebra toy: three 2x2 matrices acting on the unit circle, their eigen/singular values, and power iteration. */
export type M2 = [[number, number], [number, number]];
export type MsrMatKey = 'sym' | 'shear' | 'rank1';
export const MSR_MATS: Record<MsrMatKey, { name: string; M: M2 }> = {
  sym: { name: 'symmetric', M: [[2, 1], [1, 2]] },
  shear: { name: 'shear', M: [[1, 1], [0, 1]] },
  rank1: { name: 'rank 1', M: [[0.5, 1], [1, 2]] },
};
export const mul = (M: M2, v: [number, number]): [number, number] => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
export const det = (M: M2) => M[0][0] * M[1][1] - M[0][1] * M[1][0];
/** real eigenvalues of a 2x2 (null if complex), largest first, with unit eigenvectors */
export function eig2(M: M2) {
  const tr = M[0][0] + M[1][1], d = det(M), disc = (tr * tr) / 4 - d;
  if (disc < -1e-12) return null;
  const s = Math.sqrt(Math.max(0, disc));
  return [tr / 2 + s, tr / 2 - s].map((l) => {
    let v: [number, number] = Math.abs(M[0][1]) > 1e-12 ? [M[0][1], l - M[0][0]] : Math.abs(M[1][0]) > 1e-12 ? [l - M[1][1], M[1][0]] : Math.abs(l - M[0][0]) < 1e-9 ? [1, 0] : [0, 1];
    const n = Math.hypot(v[0], v[1]);
    v = [v[0] / n, v[1] / n];
    return { l, v };
  });
}
export function svd2(M: M2) {
  const a = M[0][0] ** 2 + M[1][0] ** 2, b = M[0][0] * M[0][1] + M[1][0] * M[1][1], c = M[0][1] ** 2 + M[1][1] ** 2;
  return eig2([[a, b], [b, c]])!.map((e) => {
    const u = mul(M, e.v), n = Math.hypot(u[0], u[1]);
    return { s: Math.sqrt(Math.max(0, e.l)), v: e.v, u: (n > 1e-9 ? [u[0] / n, u[1] / n] : [0, 0]) as [number, number] };
  });
}
export const rank2 = (M: M2) => svd2(M).filter((x) => x.s > 1e-9).length;
/** power iteration on the symmetric matrix from v0 = (1, 0) */
export const POWER = (() => {
  const M = MSR_MATS.sym.M;
  let v: [number, number] = [1, 0];
  const out: { v: [number, number]; ray: number; angErr: number }[] = [];
  for (let k = 0; k <= 8; k++) {
    const Mv = mul(M, v), ray = v[0] * Mv[0] + v[1] * Mv[1];
    out.push({ v, ray, angErr: (Math.abs(Math.atan2(v[1], v[0]) - Math.PI / 4) * 180) / Math.PI });
    const n = Math.hypot(Mv[0], Mv[1]);
    v = [Mv[0] / n, Mv[1] / n];
  }
  return out;
})();
/** quadratic forms x^T A x: positive definite vs indefinite */
export const QF = { pd: [[2, 1], [1, 2]] as M2, indef: [[1, 2], [2, 1]] as M2 };
export const qf = (A: M2, x: number, y: number) => A[0][0] * x * x + 2 * A[0][1] * x * y + A[1][1] * y * y;
