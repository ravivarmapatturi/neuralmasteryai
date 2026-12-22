/**
 * Data and exact computations for the hyperparameter-optimisation story lesson (lc-hyperparameter-optimization).
 *  - A seeded two-moons classification set: 63 training points, 90 validation points, two fresh test sets of 400.
 *  - The model is an RBF kernel classifier fitted in one step (least-squares SVM: alpha = (K + I/C)^-1 y). It has the same two
 *    knobs as an RBF SVM, C (how hard it tries to fit every training point) and gamma (how local each point's influence is).
 *  - Every (C, gamma) cell of a 21 x 21 log-spaced lattice is trained once; the validation, test and fresh-test accuracy grids
 *    are cached. Every search below (manual, grid, random, Bayesian, halving) only READS those grids, so all numbers are exact.
 */

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
function gauss(r: () => number) { return Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r()); }

export type Pt = { x: number; y: number; c: 0 | 1 };
function moons(n: number, noise: number, seed: number): Pt[] {
  const r = rng(seed), out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const c = (i % 2) as 0 | 1, t = r() * Math.PI;
    const bx = c === 0 ? Math.cos(t) : 1 - Math.cos(t), by = c === 0 ? Math.sin(t) : 0.5 - Math.sin(t);
    out.push({ x: bx + noise * gauss(r), y: by + noise * gauss(r), c });
  }
  return out;
}
const NOISE = 0.3;
export const N_TRAIN = 63, N_VAL = 90, N_TEST = 400;
export const TRAIN = moons(N_TRAIN, NOISE, 5);
export const VAL = moons(N_VAL, NOISE, 6);
export const TEST = moons(N_TEST, NOISE, 7);
export const TEST2 = moons(N_TEST, NOISE, 8);

/* ---------- the two knobs: a 21 x 21 lattice, one cell every quarter of a decade ---------- */
export const NL = 21;
export const LC = Array.from({ length: NL }, (_, i) => -3 + i * 0.25); // log10 C: 0.001 .. 100
export const LG = Array.from({ length: NL }, (_, i) => -3 + i * 0.25); // log10 gamma: 0.001 .. 100
export const N_CELLS = NL * NL;
export const cOf = (ic: number) => 10 ** LC[ic];
export const gOf = (ig: number) => 10 ** LG[ig];
export const fmtKnob = (v: number) => (v >= 100 ? String(Math.round(v)) : v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1).replace(/\.0$/, '') : v >= 0.1 ? v.toFixed(2).replace(/0$/, '') : v >= 0.01 ? v.toFixed(2) : v.toFixed(3));

/* ---------- tiny linear algebra ---------- */
function cholesky(a: Float64Array, n: number) {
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
function solveChol(L: Float64Array, n: number, b: Float64Array) {
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k]; y[i] = s / L[i * n + i]; }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; }
  return x;
}
const d2 = (a: Pt, b: Pt) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const sgn = (c: number) => (c === 1 ? 1 : -1);

/** fit on the first `ntr` training points (or any list): returns alpha */
function fitAlpha(tr: Pt[], C: number, g: number) {
  const n = tr.length, A = new Float64Array(n * n), y = new Float64Array(n);
  for (let i = 0; i < n; i++) { y[i] = sgn(tr[i].c); for (let j = 0; j <= i; j++) { const v = Math.exp(-g * d2(tr[i], tr[j])); A[i * n + j] = v; A[j * n + i] = v; } A[i * n + i] += 1 / C; }
  cholesky(A, n);
  return solveChol(A, n, y);
}
const decide = (tr: Pt[], alpha: Float64Array, g: number, x: number, y: number) => { let s = 0; for (let i = 0; i < tr.length; i++) s += alpha[i] * Math.exp(-g * ((x - tr[i].x) ** 2 + (y - tr[i].y) ** 2)); return s; };
const accuracyOf = (tr: Pt[], alpha: Float64Array, g: number, ev: Pt[]) => ev.filter((p) => (decide(tr, alpha, g, p.x, p.y) >= 0 ? 1 : 0) === p.c).length / ev.length;

/** all 441 cells, trained on the first ntr training points; one kernel build per gamma, one Cholesky per cell */
function buildGrid(ntr: number, sets: Pt[][]) {
  const tr = TRAIN.slice(0, ntr), out = sets.map(() => Array.from({ length: NL }, () => new Array<number>(NL).fill(0)));
  const y = new Float64Array(ntr); tr.forEach((p, i) => { y[i] = sgn(p.c); });
  for (let ig = 0; ig < NL; ig++) {
    const g = gOf(ig), K = new Float64Array(ntr * ntr);
    for (let i = 0; i < ntr; i++) for (let j = 0; j <= i; j++) { const v = Math.exp(-g * d2(tr[i], tr[j])); K[i * ntr + j] = v; K[j * ntr + i] = v; }
    const Ks = sets.map((s) => { const m = new Float64Array(s.length * ntr); s.forEach((p, a) => tr.forEach((q, b) => { m[a * ntr + b] = Math.exp(-g * d2(p, q)); })); return m; });
    for (let ic = 0; ic < NL; ic++) {
      const A = Float64Array.from(K); for (let i = 0; i < ntr; i++) A[i * ntr + i] += 1 / cOf(ic);
      cholesky(A, ntr);
      const al = solveChol(A, ntr, y);
      sets.forEach((s, k) => {
        let ok = 0;
        for (let a = 0; a < s.length; a++) { let f = 0; for (let b = 0; b < ntr; b++) f += Ks[k][a * ntr + b] * al[b]; if ((f >= 0 ? 1 : 0) === s[a].c) ok++; }
        out[k][ic][ig] = ok / s.length;
      });
    }
  }
  return out;
}

const T0 = Date.now();
const [VAL_GRID, TEST_GRID, TEST2_GRID] = buildGrid(N_TRAIN, [VAL, TEST, TEST2]);
export { VAL_GRID, TEST_GRID, TEST2_GRID };
export const BUDGETS = [7, 21, 63] as const; // training points per halving rung (eta = 3)
const SH_GRIDS = [buildGrid(7, [VAL])[0], buildGrid(21, [VAL])[0], VAL_GRID];

export type Cell = { ic: number; ig: number; score: number };
const cell = (ic: number, ig: number): Cell => ({ ic, ig, score: VAL_GRID[ic][ig] });
const ALL: Cell[] = Array.from({ length: N_CELLS }, (_, k) => cell(Math.floor(k / NL), k % NL));
const argmax = (cs: Cell[]) => cs.reduce((b, c) => (c.score > b.score ? c : b), cs[0]);

/* ---------- the landscape ---------- */
/** the best score is shared by many cells; take the one whose neighbourhood is best, i.e. the middle of the plateau */
export const PEAK = (() => {
  const top = Math.max(...ALL.map((c) => c.score)), ties = ALL.filter((c) => c.score === top);
  const nb = (c: Cell) => { let s = 0, n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = c.ic + a, j = c.ig + b; if (i >= 0 && j >= 0 && i < NL && j < NL) { s += VAL_GRID[i][j]; n++; } } return s / n; };
  return ties.reduce((b, c) => (nb(c) > nb(b) ? c : b), ties[0]);
})();
export const PEAK_TEST = TEST_GRID[PEAK.ic][PEAK.ig];
export const WORST = ALL.reduce((m, c) => Math.min(m, c.score), 1);
export const DEFAULT = cell(LC.indexOf(0), LG.indexOf(0)); // C = 1, gamma = 1
export const NEAR_PEAK = ALL.filter((c) => c.score >= PEAK.score - 0.02).length; // cells within 2 points of the best
export const NEAR_PEAK_SHARE = NEAR_PEAK / N_CELLS;
export const SURF_LO = Math.floor(WORST * 20) / 20, SURF_HI = Math.min(1, Math.ceil(PEAK.score * 20) / 20);

/* three settings of the same model on the same data: too stiff, balanced, too flexible */
const lowI = LG.indexOf(-3), highI = LG.indexOf(2);
const modelCache = new Map<string, { tr: Pt[]; alpha: Float64Array; g: number; trainAcc: number }>();
export function modelAt(ic: number, ig: number) {
  const key = `${ic},${ig}`;
  let m = modelCache.get(key);
  if (!m) { const g = gOf(ig), alpha = fitAlpha(TRAIN, cOf(ic), g); m = { tr: TRAIN, alpha, g, trainAcc: accuracyOf(TRAIN, alpha, g, TRAIN) }; modelCache.set(key, m); }
  return m;
}
/** decision value in [-inf, inf] at a plane point */
export const decisionAt = (ic: number, ig: number, x: number, y: number) => { const m = modelCache.get(`${ic},${ig}`) ?? (modelAt(ic, ig), modelCache.get(`${ic},${ig}`)!); return decide(m.tr, m.alpha, m.g, x, y); };
const setting = (name: string, ic: number, ig: number) => ({ name, ic, ig, C: cOf(ic), gamma: gOf(ig), train: modelAt(ic, ig).trainAcc, val: VAL_GRID[ic][ig], test: TEST_GRID[ic][ig] });
export const SETTINGS = [
  setting('too stiff', LC.indexOf(0), lowI),
  setting('balanced', PEAK.ic, PEAK.ig),
  setting('too flexible', LC.indexOf(2), highI),
];

/* ---------- manual tuning: one knob at a time, starting from the library defaults (C = 1, gamma = 1) ---------- */
export type ManualStep = { knob: 'start' | 'C' | 'gamma'; ic: number; ig: number; score: number; tried: number };
function manualFrom(start: Cell) {
  let cur = start, tried = 1, knob: 'C' | 'gamma' = 'C', stuck = 0;
  const steps: ManualStep[] = [{ knob: 'start', ic: cur.ic, ig: cur.ig, score: cur.score, tried }];
  for (let round = 0; round < 8 && stuck < 2; round++) {
    // sweep one knob across its whole range with the other held fixed, keep the best value
    const line = Array.from({ length: NL }, (_, k) => (knob === 'C' ? cell(k, cur.ig) : cell(cur.ic, k)));
    tried += NL - 1;
    const b = argmax(line);
    if (b.score > cur.score) { cur = b; stuck = 0; } else stuck++;
    steps.push({ knob, ic: cur.ic, ig: cur.ig, score: cur.score, tried });
    knob = knob === 'C' ? 'gamma' : 'C';
  }
  return { steps, final: cur, tried, gap: PEAK.score - cur.score };
}
export const MANUAL = manualFrom(DEFAULT);
export const MANUAL_B = manualFrom(cell(LC.indexOf(-2), LG.indexOf(-1.5))); // a different first guess: C = 0.01, gamma = 0.03

/* ---------- grid search ---------- */
const lin = (k: number) => Array.from({ length: k }, (_, i) => Math.round((i * (NL - 1)) / (k - 1)));
export const GRIDS = [3, 5, 7].map((k) => {
  const idx = lin(k), cells = idx.flatMap((ic) => idx.map((ig) => cell(ic, ig)));
  const best = argmax(cells);
  return { k, trials: cells.length, cells, best, gap: PEAK.score - best.score };
});

/* ---------- random search ---------- */
function shuffled(seed: number) { const r = rng(seed), a = ALL.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const drawCells = (seed: number, n: number) => shuffled(seed).slice(0, n).map((i) => ALL[i]);
export const RAND_SEED = 12;
export const RAND9 = drawCells(RAND_SEED, 9), RAND25 = drawCells(RAND_SEED, 25), RAND40 = drawCells(RAND_SEED, 40);
export const RAND_ONE = { nine: argmax(RAND9), twentyFive: argmax(RAND25), forty: argmax(RAND40) };

const bestSoFar = (cs: Cell[]) => { let b = -1; return cs.map((c) => (b = Math.max(b, c.score))); };
const RUNS = 1000, T_MAX = 40;
const randRuns = Array.from({ length: RUNS }, (_, s) => bestSoFar(drawCells(1000 + s, T_MAX)));
const pctile = (v: number[], q: number) => { const s = [...v].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
export const RAND_CURVE = Array.from({ length: T_MAX }, (_, t) => {
  const col = randRuns.map((r) => r[t]);
  return { t: t + 1, mean: col.reduce((a, b) => a + b, 0) / RUNS, lo: pctile(col, 0.1), hi: pctile(col, 0.9) };
});
export const RAND_RUNS = RUNS;

/* ---------- which knob matters? (main effect of each axis) ---------- */
const meanBy = (f: (c: Cell) => number, keys: number) => Array.from({ length: keys }, (_, k) => { const m = ALL.filter((c) => f(c) === k); return m.reduce((a, c) => a + c.score, 0) / m.length; });
const variance = (v: number[]) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length; };
const byC = meanBy((c) => c.ic, NL), byG = meanBy((c) => c.ig, NL);
const bestAlongC = Array.from({ length: NL }, (_, k) => Math.max(...ALL.filter((c) => c.ic === k).map((c) => c.score)));
const bestAlongG = Array.from({ length: NL }, (_, k) => Math.max(...ALL.filter((c) => c.ig === k).map((c) => c.score)));
export const IMPORTANCE = (() => {
  const vc = variance(byC), vg = variance(byG), axis: 'C' | 'gamma' = vg >= vc ? 'gamma' : 'C';
  return { vc, vg, axis, sdC: Math.sqrt(vc), sdG: Math.sqrt(vg), ratio: Math.max(vc, vg) / Math.max(1e-9, Math.min(vc, vg)), bestAlongC, bestAlongG };
})();
const axisOf = (c: Cell) => (IMPORTANCE.axis === 'gamma' ? c.ig : c.ic);
const distinct = (cs: Cell[]) => new Set(cs.map(axisOf)).size;
export const PROJECTION = {
  axis: IMPORTANCE.axis,
  grid: GRIDS[0], gridDistinct: distinct(GRIDS[0].cells),
  rand: RAND9, randDistinct: distinct(RAND9),
  bestAlong: IMPORTANCE.axis === 'gamma' ? bestAlongG : bestAlongC,
};

/* ---------- Gaussian process helpers (isotropic RBF kernel on the unit square) ---------- */
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
export const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
export const phi = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
type GP = { mu: number[]; sd: number[]; ei: number[]; best: number; mean: number; scale: number };
/** fits a GP to observed (coordinate, score) pairs and predicts on all candidates; scores are standardised first */
function gpStep(obsX: number[][], obsY: number[], cand: number[][], ell: number): GP {
  const n = obsX.length, m = obsY.reduce((a, b) => a + b, 0) / n;
  const sc = Math.max(0.02, Math.sqrt(obsY.reduce((a, b) => a + (b - m) ** 2, 0) / n));
  const y = Float64Array.from(obsY.map((v) => (v - m) / sc));
  const k = (a: number[], b: number[]) => Math.exp(-a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / (2 * ell * ell));
  const A = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) A[i * n + j] = k(obsX[i], obsX[j]) + (i === j ? 1e-3 : 0);
  cholesky(A, n);
  const al = solveChol(A, n, y), yb = Math.max(...y), mu: number[] = [], sd: number[] = [], ei: number[] = [];
  for (const c of cand) {
    const ks = new Float64Array(n); for (let i = 0; i < n; i++) ks[i] = k(c, obsX[i]);
    let mean = 0; for (let i = 0; i < n; i++) mean += ks[i] * al[i];
    const v = new Float64Array(n); let vv = 0;
    for (let i = 0; i < n; i++) { let s = ks[i]; for (let q = 0; q < i; q++) s -= A[i * n + q] * v[q]; v[i] = s / A[i * n + i]; vv += v[i] * v[i]; }
    const s = Math.sqrt(Math.max(1e-10, 1 - vv)), z = (mean - yb) / s;
    mu.push(mean * sc + m); sd.push(s * sc); ei.push(((mean - yb) * Phi(z) + s * phi(z)) * sc);
  }
  return { mu, sd, ei, best: Math.max(...obsY), mean: m, scale: sc };
}

/* ---------- Bayesian optimisation on a 1-D slice (gamma varies, C held at the row containing the peak) ---------- */
const sliceC = PEAK.ic;
export const SLICE = { ic: sliceC, scores: Array.from({ length: NL }, (_, ig) => VAL_GRID[sliceC][ig]) };
export type BoIter = { obs: number[]; mu: number[]; sd: number[]; ei: number[]; next: number; best: number; bestIdx: number };
export const BO1 = (() => {
  const r = rng(77), cand = Array.from({ length: NL }, (_, i) => [i / (NL - 1)]);
  const obs: number[] = [];
  for (const q of [0.12, 0.5, 0.9]) obs.push(Math.round(q * (NL - 1)) + (r() < 0.5 ? 0 : 1) * 0); // three spread-out starting trials
  const iters: BoIter[] = [];
  for (let it = 0; it <= 8; it++) {
    const g = gpStep(obs.map((i) => cand[i]), obs.map((i) => SLICE.scores[i]), cand, 0.14);
    const free = g.ei.map((v, i) => (obs.includes(i) ? -1 : v)), next = free.indexOf(Math.max(...free));
    const bestIdx = obs.reduce((b, i) => (SLICE.scores[i] > SLICE.scores[b] ? i : b), obs[0]);
    iters.push({ obs: [...obs], mu: g.mu, sd: g.sd, ei: g.ei.map((v, i) => (obs.includes(i) ? 0 : v)), next, best: SLICE.scores[bestIdx], bestIdx });
    obs.push(next);
  }
  const sliceBest = Math.max(...SLICE.scores);
  return { iters, sliceBest, sliceBestIdx: SLICE.scores.indexOf(sliceBest), foundAt: iters.findIndex((s) => s.best >= sliceBest) };
})();

/* ---------- Bayesian optimisation in 2-D (all 441 cells are candidates) ---------- */
const CAND2 = ALL.map((c) => [c.ic / (NL - 1), c.ig / (NL - 1)]);
function runBO2(seed: number, budget: number) {
  const r = rng(500 + seed), obs: number[] = [];
  while (obs.length < 3) { const i = Math.floor(r() * N_CELLS); if (!obs.includes(i)) obs.push(i); }
  while (obs.length < budget) {
    const g = gpStep(obs.map((i) => CAND2[i]), obs.map((i) => ALL[i].score), CAND2, 0.22);
    const free = g.ei.map((v, i) => (obs.includes(i) ? -1 : v));
    obs.push(free.indexOf(Math.max(...free)));
  }
  return obs.map((i) => ALL[i]);
}
export const BO_RUNS = 12, BO_BUDGET = 25;
const boRuns = Array.from({ length: BO_RUNS }, (_, s) => runBO2(s, BO_BUDGET));
export const BO_ONE = boRuns[0];
const boBest = boRuns.map(bestSoFar);
export const BO_CURVE = Array.from({ length: BO_BUDGET }, (_, t) => ({ t: t + 1, mean: boBest.reduce((a, r) => a + r[t], 0) / BO_RUNS }));

/* ---------- the three strategies side by side ---------- */
export const GRID_CURVE = [2, 3, 4, 5, 6].map((k) => { const idx = lin(k), cs = idx.flatMap((ic) => idx.map((ig) => cell(ic, ig))); return { t: k * k, k, best: argmax(cs).score }; });
export const THRESH = PEAK.score - 0.02;
const firstHit = (run: number[]) => { const i = run.findIndex((v) => v >= THRESH); return i < 0 ? Infinity : i + 1; };
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
export const TO_THRESH = {
  grid: (GRID_CURVE.find((g) => g.best >= THRESH)?.t ?? Infinity) as number,
  randomMedian: median(randRuns.map(firstHit)),
  randomHit40: randRuns.filter((r) => firstHit(r) <= T_MAX).length / RUNS,
  boMedian: median(boBest.map(firstHit)),
  boHit25: boBest.filter((r) => firstHit(r) <= BO_BUDGET).length / BO_RUNS,
};
export const AT_BUDGET = (t: number) => ({
  random: RAND_CURVE[t - 1].mean,
  bo: BO_CURVE[Math.min(t, BO_BUDGET) - 1].mean,
  grid: [...GRID_CURVE].reverse().find((g) => g.t <= t)?.best ?? NaN,
});

/* ---------- successive halving and Hyperband (eta = 3, rungs train on 7, 21, 63 points) ---------- */
const lookup = (rung: number, c: Cell) => SH_GRIDS[rung][c.ic][c.ig];
export type Rung = { budget: number; n: number; scores: number[]; cells: Cell[]; keep: number };
function successiveHalving(cells: Cell[], startRung: number) {
  let cur = cells, cost = 0;
  const rungs: Rung[] = [];
  for (let r = startRung; r < 3; r++) {
    const sc = cur.map((c) => lookup(r, c)), order = sc.map((_, i) => i).sort((a, b) => sc[b] - sc[a] || a - b);
    cost += cur.length * BUDGETS[r];
    const keep = r === 2 ? 1 : Math.max(1, Math.floor(cur.length / 3));
    rungs.push({ budget: BUDGETS[r], n: cur.length, scores: sc, cells: cur, keep });
    cur = order.slice(0, keep).map((i) => cur[i]);
  }
  return { rungs, winner: cur[0], cost };
}
export const SH_SEED = 3;
export const SH_CELLS = drawCells(900 + SH_SEED, 27);
export const SH_ONE = (() => {
  const run = successiveHalving(SH_CELLS, 0), full = SH_CELLS.map((c) => c.score), fullBest = Math.max(...full);
  return { ...run, fullCost: 27 * BUDGETS[2], fullBest, winnerScore: run.winner.score, fullBestCell: SH_CELLS[full.indexOf(fullBest)], speedup: (27 * BUDGETS[2]) / run.cost };
})();
export const SH_MANY = (() => {
  const N = 400; let hit = 0, exact = 0, sum = 0, sumBest = 0;
  for (let s = 0; s < N; s++) {
    const cs = drawCells(2000 + s, 27), run = successiveHalving(cs, 0), best = Math.max(...cs.map((c) => c.score));
    if (run.winner.score >= best - 0.02) hit++;
    if (run.winner.score >= best) exact++;
    sum += run.winner.score; sumBest += best;
  }
  return { runs: N, within2: hit / N, exact: exact / N, meanWinner: sum / N, meanFullBest: sumBest / N };
})();
export const HB = (() => {
  // three brackets: start 27 configs at 7 points, 9 configs at 21 points, 3 configs at 63 points: each costs about the same
  const sizes = [27, 9, 3], brackets = sizes.map((n, b) => { const run = successiveHalving(drawCells(3000 + b, n), b); return { start: BUDGETS[b], n, winner: run.winner, cost: run.cost, rungs: run.rungs }; });
  const best = brackets.reduce((a, b) => (b.winner.score > a.winner.score ? b : a), brackets[0]);
  return { brackets, best, totalCost: brackets.reduce((a, b) => a + b.cost, 0), fullCost: (27 + 9 + 3) * BUDGETS[2] };
})();

/* ---------- selection bias: the best of many validation scores is optimistic ---------- */
const LEAK_RUNS = 300;
export const LEAK = (() => {
  const ms = [1, 2, 4, 8, 16, 32, 64, 128, 441], rows = ms.map((m) => {
    let v = 0, t = 0; const S = LEAK_RUNS;
    for (let s = 0; s < S; s++) { const cs = m === 441 ? ALL : drawCells(7000 + s, m), w = argmax(cs); v += w.score; t += TEST_GRID[w.ic][w.ig]; }
    return { m, val: v / S, test: t / S, gap: (v - t) / S, runs: S };
  });
  const pick = PEAK, byTest = ALL.reduce((b, c) => (TEST_GRID[c.ic][c.ig] > TEST_GRID[b.ic][b.ig] ? c : b), ALL[0]);
  return {
    rows,
    pick: { val: pick.score, test: TEST_GRID[pick.ic][pick.ig], fresh: TEST2_GRID[pick.ic][pick.ig] },
    tunedOnTest: { reported: TEST_GRID[byTest.ic][byTest.ig], fresh: TEST2_GRID[byTest.ic][byTest.ig], cell: byTest },
  };
})();

/* ---------- nested cross-validation (5 outer folds, 3 inner folds, a 5 x 5 grid of configurations) ---------- */
export const NESTED = (() => {
  const data = [...TRAIN, ...VAL], n = data.length, idx5 = lin(5);
  const cfgs = idx5.flatMap((ic) => idx5.map((ig) => ({ ic, ig })));
  const foldOf = (i: number, k: number) => i % k;
  const cv = (rows: Pt[], ic: number, ig: number, k: number) => {
    let ok = 0;
    for (let f = 0; f < k; f++) {
      const tr = rows.filter((_, i) => foldOf(i, k) !== f), te = rows.filter((_, i) => foldOf(i, k) === f);
      ok += accuracyOf(tr, fitAlpha(tr, cOf(ic), gOf(ig)), gOf(ig), te) * te.length;
    }
    return ok / rows.length;
  };
  // non-nested: choose by 3-fold CV on all the data and report that same best CV score
  const plain = cfgs.map((c) => ({ ...c, score: cv(data, c.ic, c.ig, 3) })), plainBest = plain.reduce((b, c) => (c.score > b.score ? c : b), plain[0]);
  // nested: for each of 5 outer folds, choose by inner 3-fold CV on the rest, then score on the held-out outer fold
  const outer: { cfg: { ic: number; ig: number }; inner: number; score: number }[] = [];
  for (let f = 0; f < 5; f++) {
    const tr = data.filter((_, i) => foldOf(i, 5) !== f), te = data.filter((_, i) => foldOf(i, 5) === f);
    const inner = cfgs.map((c) => ({ ...c, score: cv(tr, c.ic, c.ig, 3) })), b = inner.reduce((x, c) => (c.score > x.score ? c : x), inner[0]);
    outer.push({ cfg: { ic: b.ic, ig: b.ig }, inner: b.score, score: accuracyOf(tr, fitAlpha(tr, cOf(b.ic), gOf(b.ig)), gOf(b.ig), te) });
  }
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const nestedScore = mean(outer.map((o) => o.score));
  return { n, configs: cfgs.length, plainBest, plainScore: plainBest.score, outer, nestedScore, optimism: plainBest.score - nestedScore, fits: cfgs.length * 3 + 5 * (cfgs.length * 3 + 1) };
})();

/* ---------- search spaces: C sampled linearly vs on a log scale ---------- */
export const SPACE = (() => {
  const lo = 1e-3, hi = 100, S = 4000, r = rng(4242);
  const decadeShare = (draw: () => number) => { const c = [0, 0, 0, 0, 0]; for (let s = 0; s < S; s++) { const v = draw(), d = Math.min(4, Math.floor(Math.log10(v) + 3)); c[d]++; } return c.map((k) => k / S); };
  const linDraw = () => lo + r() * (hi - lo), logDraw = () => 10 ** (-3 + r() * 5);
  const lin1 = decadeShare(linDraw), log1 = decadeShare(logDraw);
  // random search on the lattice, drawing C either way (gamma always log), 20 trials, averaged
  const snap = (logv: number) => Math.min(NL - 1, Math.max(0, Math.round((logv + 3) / 0.25)));
  const run = (kind: 'lin' | 'log', seed: number) => { const q = rng(seed); let best = -1; for (let t = 0; t < 20; t++) { const v = kind === 'lin' ? lo + q() * (hi - lo) : 10 ** (-3 + q() * 5); best = Math.max(best, VAL_GRID[snap(Math.log10(v))][Math.floor(q() * NL)]); } return best; };
  const avg = (kind: 'lin' | 'log') => { let s = 0; for (let i = 0; i < 600; i++) s += run(kind, 9000 + i); return s / 600; };
  return { lo, hi, decades: ['0.001-0.01', '0.01-0.1', '0.1-1', '1-10', '10-100'], lin: lin1, log: log1, bestLin: avg('lin'), bestLog: avg('log'), samples: S };
})();

export const COMPUTE_MS = Date.now() - T0;
