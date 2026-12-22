/**
 * Small pure helpers shared by hpoStoryCompute.ts (the build-time script) and hpoStoryData.ts (what the lesson imports):
 * the knob lattice, a Cholesky solver, the RBF kernel classifier and the normal CDF. Nothing here runs at import time.
 */
export type Pt = { x: number; y: number; c: 0 | 1 };

/* ---------- the two knobs: a 21 x 21 lattice, one cell every quarter of a decade ---------- */
export const NL = 21;
export const LC = Array.from({ length: NL }, (_, i) => -3 + i * 0.25); // log10 C: 0.001 .. 100
export const LG = Array.from({ length: NL }, (_, i) => -3 + i * 0.25); // log10 gamma: 0.001 .. 100
export const N_CELLS = NL * NL;
export const cOf = (ic: number) => 10 ** LC[ic];
export const gOf = (ig: number) => 10 ** LG[ig];
export const fmtKnob = (v: number) => (v >= 100 ? String(Math.round(v)) : v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1).replace(/\.0$/, '') : v >= 0.1 ? v.toFixed(2).replace(/0$/, '') : v >= 0.01 ? v.toFixed(2) : v.toFixed(3));

/* ---------- tiny linear algebra ---------- */
export function cholesky(a: Float64Array, n: number) {
  for (let j = 0; j < n; j++) {
    let d = a[j * n + j];
    for (let k = 0; k < j; k++) d -= a[j * n + k] * a[j * n + k];
    d = Math.sqrt(Math.max(d, 1e-12)); a[j * n + j] = d;
    for (let i = j + 1; i < n; i++) {
      let s = a[i * n + j];
      for (let k = 0; k < j; k++) s -= a[i * n + k] * a[j * n + k];
      a[i * n + j] = s / d;
    }
  }
}
export function solveChol(L: Float64Array, n: number, b: Float64Array) {
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k]; y[i] = s / L[i * n + i]; }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; }
  return x;
}
export const d2 = (a: Pt, b: Pt) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export const sgn = (c: number) => (c === 1 ? 1 : -1);

/** fit on the first `ntr` training points (or any list): returns alpha */
export function fitAlpha(tr: Pt[], C: number, g: number) {
  const n = tr.length, A = new Float64Array(n * n), y = new Float64Array(n);
  for (let i = 0; i < n; i++) { y[i] = sgn(tr[i].c); for (let j = 0; j <= i; j++) { const v = Math.exp(-g * d2(tr[i], tr[j])); A[i * n + j] = v; A[j * n + i] = v; } A[i * n + i] += 1 / C; }
  cholesky(A, n);
  return solveChol(A, n, y);
}
export const decide = (tr: Pt[], alpha: Float64Array, g: number, x: number, y: number) => { let s = 0; for (let i = 0; i < tr.length; i++) s += alpha[i] * Math.exp(-g * ((x - tr[i].x) ** 2 + (y - tr[i].y) ** 2)); return s; };
export const accuracyOf = (tr: Pt[], alpha: Float64Array, g: number, ev: Pt[]) => ev.filter((p) => (decide(tr, alpha, g, p.x, p.y) >= 0 ? 1 : 0) === p.c).length / ev.length;
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
export const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
export const phi = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
