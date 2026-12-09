/** Matrix factorisation on the Learn page's 4x4 matrix, rank 2, λ = 0.1: ALS from the page's V, vs SGD, plus a rotation check. */
export const MSR_MF_R: (number | null)[][] = [
  [5, 4, null, 1],
  [4, 5, 2, null],
  [null, 2, 5, 4],
  [1, null, 4, 5],
];
export const MSR_V0: [number, number][] = [[0.9, 0.1], [0.8, 0.2], [0.2, 0.8], [0.1, 0.9]];
const LAM = 0.1;
type F = [number, number][];
const obs = () => MSR_MF_R.flatMap((row, u) => row.map((r, i) => ({ u, i, r })).filter((x): x is { u: number; i: number; r: number } => x.r !== null));
const dot = (a: [number, number], b: [number, number]) => a[0] * b[0] + a[1] * b[1];
export const msrRmse = (U: F, V: F) => { const o = obs(); return Math.sqrt(o.reduce((s, x) => s + (x.r - dot(U[x.u], V[x.i])) ** 2, 0) / o.length); };
export const msrLoss = (U: F, V: F) => obs().reduce((s, x) => s + (x.r - dot(U[x.u], V[x.i])) ** 2, 0) + LAM * [...U, ...V].reduce((s, f) => s + f[0] ** 2 + f[1] ** 2, 0);
/** ridge solve for one row: (Aᵀ A + λI)⁻¹ Aᵀ y in 2-D */
function solve(A: [number, number][], y: number[]): [number, number] {
  let a = LAM, b = 0, d = LAM, p = 0, q = 0;
  A.forEach((v, k) => { a += v[0] * v[0]; b += v[0] * v[1]; d += v[1] * v[1]; p += v[0] * y[k]; q += v[1] * y[k]; });
  const det = a * d - b * b;
  return [(d * p - b * q) / det, (a * q - b * p) / det];
}
export const MSR_ALS = (() => {
  let V: F = MSR_V0.map((v) => [...v] as [number, number]), U: F = [[0, 0], [0, 0], [0, 0], [0, 0]];
  const steps: { U: F; V: F; loss: number; rmse: number; half: 'U' | 'V' }[] = [];
  for (let it = 0; it < 40; it++) {
    U = MSR_MF_R.map((row) => { const idx = row.map((r, i) => (r === null ? -1 : i)).filter((i) => i >= 0); return solve(idx.map((i) => V[i]), idx.map((i) => row[i] as number)); });
    steps.push({ U: U.map((x) => [...x] as [number, number]), V: V.map((x) => [...x] as [number, number]), loss: msrLoss(U, V), rmse: msrRmse(U, V), half: 'U' });
    V = [0, 1, 2, 3].map((i) => { const us = [0, 1, 2, 3].filter((u) => MSR_MF_R[u][i] !== null); return solve(us.map((u) => U[u]), us.map((u) => MSR_MF_R[u][i] as number)); });
    steps.push({ U: U.map((x) => [...x] as [number, number]), V: V.map((x) => [...x] as [number, number]), loss: msrLoss(U, V), rmse: msrRmse(U, V), half: 'V' });
  }
  return steps;
})();
export const MSR_ALS_FINAL = MSR_ALS[MSR_ALS.length - 1];
export const msrPredict = (U: F, V: F, u: number, i: number) => dot(U[u], V[i]);
/** SGD from U = 0.5·(1,1)-ish small init and the same V0, lr 0.02 */
export const MSR_SGD = (() => {
  const U: F = [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], V: F = MSR_V0.map((v) => [...v] as [number, number]);
  const o = obs(), loss: number[] = [msrLoss(U, V)];
  for (let ep = 0; ep < 200; ep++) {
    for (const x of o) {
      const e = x.r - dot(U[x.u], V[x.i]), u = [...U[x.u]], v = [...V[x.i]];
      for (let k = 0; k < 2; k++) { U[x.u][k] += 0.02 * (e * v[k] - LAM * u[k]); V[x.i][k] += 0.02 * (e * u[k] - LAM * v[k]); }
    }
    loss.push(msrLoss(U, V));
  }
  return { loss, rmse: msrRmse(U, V) };
})();
/** rotate both factor sets by 40°: predictions unchanged */
export const MSR_ROT = (() => {
  const c = Math.cos((40 * Math.PI) / 180), s = Math.sin((40 * Math.PI) / 180);
  const rot = (f: F): F => f.map(([x, y]) => [c * x - s * y, s * x + c * y]);
  const { U, V } = MSR_ALS_FINAL, U2 = rot(U), V2 = rot(V);
  return { before: msrPredict(U, V, 0, 2), after: msrPredict(U2, V2, 0, 2), U2, V2 };
})();
