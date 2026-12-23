/**
 * Every number in the bandits lesson. One 3-arm Bernoulli bandit with fixed true means (0.3, 0.5, 0.6).
 *  - the by-hand traces come from bandSim.ts with a fixed seed (one stream of luck that every policy shares);
 *  - the averages over 200 seeded runs of 1000 pulls are baked by scripts/gen-band-runs.ts into bandRuns.json;
 *  - the contextual, A/B and non-stationary examples are exact arithmetic or seeded runs, computed here.
 */
import RUNS from './bandRuns.json';
import { BEST, K, MEANS, MU_STAR, SWAP, cumRegret, play, rng, streams, type Tr } from './bandSim.ts';

export { MEANS, K, BEST, MU_STAR, SWAP };
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const n2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) || r === 0 ? 0 : r).toFixed(d).replace('-', '−'); };
export const n3 = (v: number) => n2(v, 3);
export const ARM = ['arm 1', 'arm 2', 'arm 3'];
export const ARM_COL = ['#2563eb', '#d97706', '#16a34a'];
export const GAP = MEANS.map((m) => MU_STAR - m);

export const SEED = 7;
export const UCB_C = 1;
export const EPS = 0.1;
/** the first pulls of every arm: the luck every policy meets */
export const STREAM = streams(SEED, 100);
export const HG = play({ kind: 'greedy' }, SEED, 12, true).trace;
export const HE = play({ kind: 'eps', eps: EPS }, SEED, 12, true, 1).trace;
export const HU = play({ kind: 'ucb', c: UCB_C }, SEED, 100, true, SEED).trace;
export const HT = play({ kind: 'ts' }, SEED, 100, true, SEED).trace;
export const LONG_G = play({ kind: 'greedy' }, SEED, 40, true).trace;
export const LONG_E = play({ kind: 'eps', eps: EPS }, SEED, 40, true, 1).trace;
export const RG = cumRegret(HG.map((s) => s.a));

/* ---------- step 2: the estimate of arm 3 ---------- */
const R3 = STREAM[2];
export const EST = (() => {
  const rows: { n: number; r: number; sum: number; avg: number; Qprev: number; Q: number }[] = [];
  let Q = 0, sum = 0;
  for (let n = 1; n <= 5; n++) { const r = R3[n - 1], prev = Q; sum += r; Q = Q + (r - Q) / n; rows.push({ n, r, sum, avg: sum / n, Qprev: prev, Q }); }
  return rows;
})();
/** running sample average of the first 100 pulls of arm 3 */
export const QTRACK = (() => { let s = 0; return R3.map((r, i) => (s += r) / (i + 1)); })();
/** weight each of the last 10 rewards gets: sample average vs constant step 0.1 (newest first) */
export const W_AVG = Array.from({ length: 10 }, () => 0.1);
export const W_CONST = Array.from({ length: 10 }, (_, k) => 0.1 * 0.9 ** k);
export const W_INIT = 0.9 ** 10;

/* ---------- greedy / epsilon-greedy readings ---------- */
export const sharePct = (v: number) => Math.round(v * 100);
export const P = RUNS.pol;
export const NRUN = RUNS.N, TMAX = RUNS.T;
export const CK = RUNS.ck as number[];
export const at = (curve: number[], t: number) => curve[CK.indexOf(t)];

/* ---------- UCB by hand: the decision at t = 4 and the bonus at larger t ---------- */
export const ucbBonus = (t: number, n: number) => UCB_C * Math.sqrt(Math.log(t) / n);
export const UCB_STAGES = [10, 30, 100].map((t) => HU[t - 1]);

/* ---------- Thompson: Beta posterior ---------- */
const lgam = (x: number): number => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const v of c) s += v / ++y; return -t + Math.log((2.5066282746310005 * s) / x); };
export const betaPdf = (a: number, b: number) => (x: number) => (x <= 0 || x >= 1 ? 0 : Math.exp(lgam(a + b) - lgam(a) - lgam(b) + (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x)));
export const betaMean = (a: number, b: number) => a / (a + b);
export const TS_STAGES = [3, 12, 100].map((t) => HT[t - 1]);

/* ---------- regret on the greedy hand run ---------- */
export const RG_SUM = RG[RG.length - 1];

/* ---------- averaging by hand: greedy regret at T = 100 for five seeded runs ---------- */
export const GR5 = P.greedy.runs.map((c) => c[CK.indexOf(100)]);
export const GR5_MEAN = GR5.reduce((a, b) => a + b, 0) / GR5.length;

/* ---------- contextual (LinUCB, one article, two user types as one-hot contexts) ---------- */
export const CTX = (() => {
  const obs = [{ x: [1, 0], r: 1 }, { x: [1, 0], r: 0 }, { x: [0, 1], r: 1 }];
  const A = [1, 1], b = [0, 0];
  for (const o of obs) for (let i = 0; i < 2; i++) { A[i] += o.x[i] * o.x[i]; b[i] += o.r * o.x[i]; }
  const th = [b[0] / A[0], b[1] / A[1]], alpha = 1;
  const score = (x: number[]) => { const mean = th[0] * x[0] + th[1] * x[1], q = x[0] * x[0] / A[0] + x[1] * x[1] / A[1]; return { mean, q, bonus: alpha * Math.sqrt(q), total: mean + alpha * Math.sqrt(q) }; };
  return { obs, A, b, th, alpha, fan: score([1, 0]), cook: score([0, 1]) };
})();
export const CTX_MEANS = [[0.6, 0.3, 0.2], [0.2, 0.3, 0.6]];
export const CTX_BLIND = [0, 1, 2].map((a) => (CTX_MEANS[0][a] + CTX_MEANS[1][a]) / 2);
export const CTX_BEST_BLIND = Math.max(...CTX_BLIND);
export const CTX_BEST_AWARE = (Math.max(...CTX_MEANS[0]) + Math.max(...CTX_MEANS[1])) / 2;

/* ---------- non-stationary ---------- */
export const DRIFT_N = 100;
export const DRIFT_MEAN = 0.6, DRIFT_NEW = 0.2;
export const STY = (() => { // stylised: 100 pulls at the true mean 0.6 gave a sample average of exactly 0.6, then three zeros
  const out: { r: number; avg: number; con: number }[] = []; let avg = DRIFT_MEAN, con = DRIFT_MEAN, n = DRIFT_N;
  for (let i = 0; i < 3; i++) { n++; avg = avg + (0 - avg) / n; con = con + 0.1 * (0 - con); out.push({ r: 0, avg, con }); }
  return out;
})();
/** one arm whose mean falls from 0.6 to 0.2 after 150 pulls: sample average vs constant step 0.1 */
export const DRIFT_TRACK = (() => {
  const r = rng(11), N = 300, CH = 150; const avg: number[] = [], con: number[] = []; let s = 0, q = 0;
  for (let n = 1; n <= N; n++) { const rw = r() < (n <= CH ? DRIFT_MEAN : DRIFT_NEW) ? 1 : 0; s += rw; avg.push(s / n); q += n === 1 ? rw - q : 0.1 * (rw - q); con.push(q); }
  return { avg, con, N, CH };
})();
export const DR = RUNS.drift;

/* ---------- A/B test vs bandit ---------- */
export const AB_SPLIT = [333, 333, 334];
export const AB_REGRET = AB_SPLIT.reduce((s, n, a) => s + n * GAP[a], 0);
export const ETC = (() => { // test 100 pulls of each arm, then commit to the winner for the remaining 700
  const N = 1000; let wrong = 0, reg = 0;
  for (let i = 0; i < N; i++) {
    const S = streams(5000 + i, 100), sums = S.map((s) => s.reduce((a, b) => a + b, 0)), w = sums.indexOf(Math.max(...sums));
    if (w !== BEST) wrong++;
    reg += 100 * GAP.reduce((a, b) => a + b, 0) + (TMAX - 300) * GAP[w];
  }
  return { N, test: 100 * GAP.reduce((a, b) => a + b, 0), wrong: wrong / N, regret: reg / N };
})();

export type { Tr };
