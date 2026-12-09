import { randn, rng } from './ml2Common';

/** Validation loss over (x = log10 learning rate in [-5,-1], y = dropout in [0,0.6]); x matters a lot, y barely. */
export const loss2 = (x: number, y: number) => 0.2 + 0.25 * (x + 2.2) ** 2 + 0.03 * (y - 0.3) ** 2;
export const X_RANGE: [number, number] = [-5, -1], Y_RANGE: [number, number] = [0, 0.6];
export const GRID: [number, number][] = [];
[-5, -3, -1].forEach((x) => [0, 0.3, 0.6].forEach((y) => GRID.push([x, y])));
export const randomPts = (seed: number, n = 9): [number, number][] => { const r = rng(seed); return Array.from({ length: n }, () => [X_RANGE[0] + r() * 4, r() * 0.6]); };
export const RAND = randomPts(12);
export const best = (pts: [number, number][]) => Math.min(...pts.map((p) => loss2(p[0], p[1])));
export const OPT = loss2(-2.2, 0.3);
/** average best loss over 200 random-search seeds vs the fixed grid */
export const AVG_RANDOM = Array.from({ length: 200 }, (_, s) => best(randomPts(1000 + s))).reduce((a, b) => a + b, 0) / 200;
export const GRID_BEST = best(GRID);
export const DISTINCT_X = { grid: new Set(GRID.map((p) => p[0])).size, random: RAND.length };

/** 1-D Bayesian optimization with a GP (RBF kernel) and expected improvement. */
export const f1 = (x: number) => Math.sin(3 * x) * 0.6 + 0.3 * (x - 0.3) ** 2 + 0.5; // minimize on [-2, 2]
const k = (a: number, b: number, l = 0.45) => Math.exp(-((a - b) ** 2) / (2 * l * l));
function solve(A: number[][], b: number[]) {
  const n = b.length; const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; for (let c = i; c <= n; c++) M[j][c] -= f * M[i][c]; } }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let c = i + 1; c < n; c++) s -= M[i][c] * x[c]; x[i] = s / M[i][i]; } return x;
}
const phi = (z: number) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
const Phi = (z: number) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
export const XS = Array.from({ length: 81 }, (_, i) => -2 + i * 0.05);
export type BoStep = { X: number[]; Y: number[]; mu: number[]; sd: number[]; ei: number[]; next: number };
export function bayesOpt(steps = 8): BoStep[] {
  const X = [-1.5, 0.2, 1.7]; const Y = X.map(f1); const out: BoStep[] = [];
  for (let s = 0; s < steps; s++) {
    const m = Y.reduce((a, b) => a + b, 0) / Y.length;
    const K = X.map((a) => X.map((b) => k(a, b) + (a === b ? 1e-6 : 0)));
    const alpha = solve(K, Y.map((y) => y - m));
    const mu: number[] = [], sd: number[] = [], ei: number[] = [];
    const yb = Math.min(...Y);
    XS.forEach((x) => {
      const ks = X.map((a) => k(a, x)); const v = solve(K, ks);
      const mean = m + ks.reduce((s, kk, i) => s + kk * alpha[i], 0);
      const varr = Math.max(1e-9, 1 - ks.reduce((s, kk, i) => s + kk * v[i], 0));
      const sdv = Math.sqrt(varr); const z = (yb - mean) / sdv;
      mu.push(mean); sd.push(sdv); ei.push((yb - mean) * Phi(z) + sdv * phi(z));
    });
    const next = XS[ei.indexOf(Math.max(...ei))];
    out.push({ X: [...X], Y: [...Y], mu, sd, ei, next });
    X.push(next); Y.push(f1(next));
  }
  return out;
}
export const BO = bayesOpt();
export const TRUE_MIN = Math.min(...XS.map(f1));

/** Successive halving: 27 configs, budget 1 → 3 → 9 → 27 epochs, keep the best third each round. */
const r2 = rng(808);
export const CONFIGS = Array.from({ length: 27 }, () => ({ final: 0.15 + 0.5 * r2(), speed: 0.5 + 2 * r2(), noise: randn(r2) }));
export const curve = (c: (typeof CONFIGS)[number], e: number) => c.final + (0.95 - c.final) * Math.exp(-e / (2 * c.speed)) + 0.01 * c.noise;
export const RUNGS = [1, 3, 9, 27];
export function halving() {
  let alive = CONFIGS.map((_, i) => i); const rounds: { budget: number; alive: number[] }[] = [];
  RUNGS.forEach((b, ri) => { rounds.push({ budget: b, alive: [...alive] }); if (ri < RUNGS.length - 1) alive = [...alive].sort((a, c) => curve(CONFIGS[a], b) - curve(CONFIGS[c], b)).slice(0, Math.max(1, Math.floor(alive.length / 3))); });
  const epochs = rounds.reduce((s, rd, i) => s + rd.alive.length * (rd.budget - (i ? RUNGS[i - 1] : 0)), 0);
  return { rounds, winner: rounds.at(-1)!.alive[0], epochs };
}
export const SH = halving();
export const TRUE_BEST = CONFIGS.map((c, i) => ({ i, v: curve(c, 27) })).sort((a, b) => a.v - b.v)[0];
export const FULL_EPOCHS = 27 * 27;
