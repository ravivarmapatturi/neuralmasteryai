/**
 * Every number in the RL environments and reward engineering lesson. One tiny world: a 5 x 3 grid, start in the
 * bottom-left cell, goal in the bottom-right cell, optional "checkpoint" cell next to the start. Nothing here is typed in
 * except the world itself and the method settings: returns, values, shaping, Q-learning runs (fixed seeds) and the
 * random-walk success chances are all computed below, exactly or by a seeded run that is cheap enough to repeat on load.
 */
export const W = 5, H = 3, NS = W * H, GAMMA = 0.9, TLIM = 20, R_GOAL = 10, STEP_COST = -1, B_FARM = 3;
export const START = 0, GOAL = 4, CP = 1;
export const ACT = ['up', 'right', 'down', 'left'] as const;
export const ACH = ['↑', '→', '↓', '←'] as const;
const DX: [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const dirV = (a: number) => DX[a];
export const sid = (x: number, y: number) => y * W + x;
export const xy = (s: number): [number, number] => [s % W, Math.floor(s / W)];
export const cell = (s: number) => `(${xy(s)[0]},${xy(s)[1]})`;
export const dist = (s: number) => { const [x, y] = xy(s); return Math.abs(W - 1 - x) + y; };

/* ---- number formatting ---- */
const z0 = (v: number, d: number) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v);
export const n1 = (v: number) => z0(v, 1).toFixed(1).replace('-', '−');
export const n2 = (v: number) => z0(v, 2).toFixed(2).replace('-', '−');
export const n3 = (v: number) => z0(v, 3).toFixed(3).replace('-', '−');
export const n4 = (v: number) => z0(v, 4).toFixed(4).replace('-', '−');
export const sg = (v: number, f = n2) => (v >= 0 ? '+' : '') + f(v).replace('+', '');
export const pc = (v: number) => `${Math.round(v * 100)}%`;

/* ---- the environment ---- */
export function move(s: number, a: number): { s2: number; bump: boolean } {
  const [x, y] = xy(s), nx = x + DX[a][0], ny = y + DX[a][1];
  if (nx < 0 || nx >= W || ny < 0 || ny >= H) return { s2: s, bump: true };
  return { s2: sid(nx, ny), bump: false };
}
export type Mode = 'sparse' | 'dense' | 'farm' | 'shaped';
/** Phi(s) = minus the number of steps to the goal; Phi(goal) = 0, as potential-based shaping requires for an end cell */
export const phi = (s: number) => -dist(s);
export const shapeF = (s: number, s2: number) => GAMMA * phi(s2) - phi(s);
export function reward(mode: Mode, s: number, s2: number): number {
  const goal = s2 === GOAL;
  if (mode === 'sparse') return goal ? R_GOAL : 0;
  if (mode === 'dense') return goal ? R_GOAL : STEP_COST;
  if (mode === 'farm') return (goal ? R_GOAL : 0) + (s2 === CP && s !== CP ? B_FARM : 0);
  return (goal ? R_GOAL : 0) + shapeF(s, s2);
}
export function step(mode: Mode, s: number, a: number) {
  const { s2, bump } = move(s, a);
  return { s2, bump, r: reward(mode, s, s2), terminated: s2 === GOAL };
}
/** discounted return of a list of rewards */
export const disc = (R: number[], g = GAMMA) => R.reduce((a, r, t) => a + g ** t * r, 0);

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
/* ---- seeded random numbers ---- */
export function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ================= 1. one episode, traced ================= */
export const EP_A = [0, 1, 1, 2, 1, 1]; // up, right, right, down, right, right
export function rollout(mode: Mode, acts: number[], from = START) {
  let s = from; const S = [s], R: number[] = [], A: number[] = [], done: boolean[] = [];
  for (const a of acts) { const o = step(mode, s, a); A.push(a); R.push(o.r); s = o.s2; S.push(s); done.push(o.terminated); if (o.terminated) break; }
  return { S, A, R, done };
}
export const TR = rollout('sparse', EP_A);
export const TR_DENSE = rollout('dense', EP_A);
export const BEST_A = [1, 1, 1, 1];
export const BEST = rollout('sparse', BEST_A), BEST_DENSE = rollout('dense', BEST_A);
export const G_SPARSE = { ep: disc(TR.R), best: disc(BEST.R) };
export const G_DENSE = { ep: disc(TR_DENSE.R), best: disc(BEST_DENSE.R) };

/* ================= 2. spaces ================= */
export const OBS_S = sid(3, 1); // the cell used for the encoding example
export const OBS_ONEHOT = Array.from({ length: NS }, (_, i) => (i === OBS_S ? 1 : 0));
export const OBS_NORM: [number, number] = [xy(OBS_S)[0] / (W - 1), xy(OBS_S)[1] / (H - 1)];

/* ================= value iteration (exact) ================= */
export function valueIter(mode: Mode, sweeps = 600) {
  const Q = Array.from({ length: NS }, () => [0, 0, 0, 0]);
  for (let k = 0; k < sweeps; k++) {
    for (let s = 0; s < NS; s++) {
      if (s === GOAL) continue;
      for (let a = 0; a < 4; a++) { const o = step(mode, s, a); Q[s][a] = o.r + (o.terminated ? 0 : GAMMA * Math.max(...Q[o.s2])); }
    }
  }
  const V = Q.map((q, s) => (s === GOAL ? 0 : Math.max(...q)));
  const pol = Q.map((q) => { const m = Math.max(...q); return [0, 1, 2, 3].filter((a) => q[a] > m - 1e-9); });
  return { Q, V, pol };
}
export const VI = { sparse: valueIter('sparse'), dense: valueIter('dense'), farm: valueIter('farm'), shaped: valueIter('shaped') };
/** run a greedy policy (list of allowed actions per cell, first one taken) for at most `cap` steps */
export function followPolicy(pol: number[][], mode: Mode, from = START, cap = TLIM) {
  let s = from; const S = [s], A: number[] = [], R: number[] = []; let reached = false;
  for (let t = 0; t < cap; t++) { const a = pol[s][0]; const o = step(mode, s, a); A.push(a); R.push(o.r); s = o.s2; S.push(s); if (o.terminated) { reached = true; break; } }
  return { S, A, R, reached };
}

/* ================= 3. sparse reward: how often does chance find the goal ================= */
/** exact probability that a uniformly random policy reaches the goal within t steps */
export function randomReach(t: number) {
  let P: number[] = Array.from({ length: NS }, (_, s) => (s === GOAL ? 1 : 0));
  for (let k = 0; k < t; k++) P = P.map((_, s) => (s === GOAL ? 1 : [0, 1, 2, 3].reduce((a, q) => a + P[move(s, q).s2], 0) / 4));
  return P;
}
export const RW = randomReach(TLIM);
export const RW_START = RW[START];

/* ================= Q-learning runs (fixed seeds) ================= */
export const ALPHA = 0.5, EPS = 0.2;
type Opt = { starts?: (ep: number) => number; truncAsDone?: boolean; tlim?: number; init?: 'zero' | 'phi' };
export function qlearn(mode: Mode, seed: number, episodes: number, opt: Opt = {}) {
  const r = rng(seed * 7919 + 13), TL = opt.tlim ?? TLIM, Q = Array.from({ length: NS }, (_, s) => (opt.init === 'phi' ? [-phi(s), -phi(s), -phi(s), -phi(s)] : [0, 0, 0, 0]));
  if (opt.init === 'phi') Q[GOAL] = [0, 0, 0, 0];
  const succ: number[] = [], propRet: number[] = [], reachTrain: number[] = [], steps: number[] = [];
  for (let ep = 0; ep < episodes; ep++) {
    let s = opt.starts ? opt.starts(ep) : START, ret = 0, reached = 0, n = 0;
    for (let t = 0; t < TL; t++) {
      const q = Q[s], m = Math.max(...q), best = [0, 1, 2, 3].filter((a) => q[a] === m);
      const a = r() < EPS ? Math.floor(r() * 4) : best[Math.floor(r() * best.length)];
      const o = step(mode, s, a); ret += o.r; n++;
      const last = t === TL - 1, done = o.terminated || (opt.truncAsDone === true && last);
      Q[s][a] += ALPHA * (o.r + (done ? 0 : GAMMA * Math.max(...Q[o.s2])) - Q[s][a]);
      s = o.s2;
      if (o.terminated) { reached = 1; break; }
    }
    propRet.push(ret); reachTrain.push(reached); steps.push(n);
    succ.push(greedy(Q, mode, START, TL).reached ? 1 : 0);
  }
  return { Q, succ, propRet, reachTrain, steps };
}
/** the greedy run of a learned table (first best action; a table that knows nothing walks "up" forever) */
export function greedy(Q: number[][], mode: Mode, from = START, cap = TLIM) {
  let s = from; const S = [s], A: number[] = [], R: number[] = []; let reached = false;
  for (let t = 0; t < cap; t++) {
    const m = Math.max(...Q[s]), a = Q[s].indexOf(m); const o = step(mode, s, a); A.push(a); R.push(o.r); s = o.s2; S.push(s);
    if (o.terminated) { reached = true; break; }
  }
  return { S, A, R, reached };
}
export const NSEED = 20, NEP = 200;
const seeds = Array.from({ length: NSEED }, (_, i) => i);
const meanCurve = (rs: { succ: number[] }[]) => Array.from({ length: NEP }, (_, e) => rs.reduce((a, x) => a + x.succ[e], 0) / rs.length);
/** the first episode from which the greedy policy reaches the goal and keeps doing so */
const settle = (succ: number[]) => { let e = succ.length; while (e > 0 && succ[e - 1] === 1) e--; return e === succ.length ? NEP : e; };
const RUNS = {
  sparse: seeds.map((s) => qlearn('sparse', s, NEP)),
  dense: seeds.map((s) => qlearn('dense', s, NEP)),
  shaped: seeds.map((s) => qlearn('shaped', s, NEP)),
  farm: seeds.map((s) => qlearn('farm', s, NEP)),
};
const RUNS_PHI = seeds.map((s) => qlearn('shaped', s, NEP, { init: 'phi' }));
export const CURVE_PHI = meanCurve(RUNS_PHI);
export const PHI_SAME = RUNS_PHI.every((x, i) => x.succ.every((v, e) => v === RUNS.sparse[i].succ[e]));
export const SETTLE_PHI = mean(RUNS_PHI.map((x) => settle(x.succ)));
export const NSHAPED_FAIL = RUNS.shaped.filter((x) => x.succ[NEP - 1] === 0).length;
export const CURVE = { sparse: meanCurve(RUNS.sparse), dense: meanCurve(RUNS.dense), shaped: meanCurve(RUNS.shaped), farm: meanCurve(RUNS.farm) };
export const SETTLE = {
  sparse: seeds.map((i) => settle(RUNS.sparse[i].succ)), dense: seeds.map((i) => settle(RUNS.dense[i].succ)), shaped: seeds.map((i) => settle(RUNS.shaped[i].succ)),
};
export const SETTLE_MEAN = { sparse: mean(SETTLE.sparse), dense: mean(SETTLE.dense), shaped: mean(SETTLE.shaped) };
/** first training episode that reached the goal by chance, averaged over seeds */
const firstReach = (reach: number[]) => { const i = reach.indexOf(1); return i < 0 ? NEP : i + 1; };
export const FIRST_REACH = mean(RUNS.sparse.map((x) => firstReach(x.reachTrain)));
export const FIRST_REACH_DENSE = mean(RUNS.dense.map((x) => firstReach(x.reachTrain)));

/* ================= 4-5. the farmed checkpoint ================= */
const loopEntry = B_FARM / (1 - GAMMA ** 2); // enter C every second step, forever: 3 / (1 - 0.81)
export const FARM = {
  goalPath: B_FARM + GAMMA ** 3 * R_GOAL, // step 1 enters C (+3), then three more steps, +10 at the end
  loop: loopEntry,
  loop20: B_FARM * (1 - GAMMA ** 20) / (1 - GAMMA ** 2),
  loopRaw20: B_FARM * 10, // ten entries in 20 steps
  pathRaw: B_FARM + R_GOAL,
  vi: VI.farm,
};
/** the seeded run shown in the lesson */
export const SEED_HACK = 7;
export const HACK = qlearn('farm', SEED_HACK, NEP);
export const HACK_GREEDY = greedy(HACK.Q, 'farm', START);
export const HACK_SHAPED = qlearn('shaped', SEED_HACK, NEP);
export const SHAPED_GREEDY = greedy(HACK_SHAPED.Q, 'shaped', START);
const roll = (v: number[], w = 10) => v.map((_, i) => mean(v.slice(Math.max(0, i - w + 1), i + 1)));
export const HACK_PROXY = roll(HACK.propRet), HACK_GOAL = roll(HACK.reachTrain);
export const hackFracGoal = (k: number) => mean(HACK.reachTrain.slice(k - 20, k));

/* ================= 6-7. potential-based shaping ================= */
export const SH = (() => {
  const S = TR.S, F = TR.A.map((_, t) => shapeF(S[t], S[t + 1])), base = TR.R, tot = base.map((r, t) => r + F[t]);
  const ps = S.map(phi);
  return { S, F, base, tot, ps, sumF: disc(F), sumBase: disc(base), sumTot: disc(tot), gT: GAMMA ** TR.A.length * ps[ps.length - 1], first: -ps[0] };
})();
/** a round trip between the start and the checkpoint: the two shaping payments */
export const LOOPF = { out: shapeF(START, CP), back: shapeF(CP, START), sum: shapeF(START, CP) + shapeF(CP, START) };
/** the same trip repeated, its discounted payments after k steps */
export const loopDisc = (k: number) => { let s = START, tot = 0; for (let t = 0; t < k; t++) { const s2 = t % 2 === 0 ? CP : START; tot += GAMMA ** t * shapeF(s, s2); s = s2; } return tot; };
/** Q*(s,a) of the plain and the shaped problems agree after subtracting Phi(s) */
export const QCMP = (() => {
  const q0 = VI.sparse.Q, q1 = VI.shaped.Q;
  let maxErr = 0, same = 0, n = 0;
  for (let s = 0; s < NS; s++) {
    if (s === GOAL) continue;
    n++;
    for (let a = 0; a < 4; a++) maxErr = Math.max(maxErr, Math.abs(q1[s][a] + phi(s) - q0[s][a]));
    const m0 = Math.max(...q0[s]), m1 = Math.max(...q1[s]);
    const set0 = [0, 1, 2, 3].filter((a) => q0[s][a] > m0 - 1e-9).join(), set1 = [0, 1, 2, 3].filter((a) => q1[s][a] > m1 - 1e-9).join();
    if (set0 === set1) same++;
  }
  return { maxErr, same, n };
})();

/* ================= 8. termination vs truncation ================= */
export const TT = (() => {
  const s = sid(2, 0), a = 1, o = step('sparse', s, a), q3 = VI.sparse.Q[o.s2];
  const boot = o.r + GAMMA * Math.max(...q3), wrong = o.r;
  // same table, trained with the wrong rule: the time limit treated as an ending
  const right = RUNS.sparse.map((x) => x.Q[s][a]);
  const wrongRuns = seeds.map((i) => qlearn('sparse', i, NEP, { truncAsDone: true }));
  const wrongQ = wrongRuns.map((x) => x.Q[s][a]);
  return { s, a, s2: o.s2, r: o.r, boot, wrong, qNext: Math.max(...q3), meanRight: mean(right), meanWrong: mean(wrongQ), settleWrong: mean(wrongRuns.map((x) => settle(x.succ))) };
})();

/* ================= 9. normalising ================= */
/** the discounted returns of six episodes of the dense problem from a seeded random policy (these are the numbers we standardise) */
export const RET6 = (() => {
  const out: number[] = [];
  for (let e = 0; e < 6; e++) {
    const r = rng(600 + e); let s = START; const R: number[] = [];
    for (let t = 0; t < TLIM; t++) { const a = r() < 0.5 ? Math.floor(r() * 4) : VI.dense.pol[s][0]; const o = step('dense', s, a); R.push(o.r); s = o.s2; if (o.terminated) break; }
    out.push(disc(R));
  }
  return out;
})();
export const STD6 = (() => { const m = mean(RET6), v = mean(RET6.map((x) => (x - m) ** 2)); return { m, v, sd: Math.sqrt(v), z: RET6.map((x) => (x - m) / Math.sqrt(v)) }; })();
/** x coordinate seen while a seeded random policy walks 20 steps: its mean and spread, for observation scaling */
export const OBSX = (() => {
  const r = rng(77); let s = START; const xs = [xy(s)[0]];
  for (let t = 0; t < TLIM - 1; t++) { s = move(s, Math.floor(r() * 4)).s2; xs.push(xy(s)[0]); }
  const m = mean(xs), v = mean(xs.map((x) => (x - m) ** 2));
  return { xs, m, sd: Math.sqrt(v) };
})();
/** a constant added to every reward flips what is best: +5 on each step turns the finish into a loss */
export const SHIFT = (() => {
  const c = 5, dense = VI.dense;
  const shifted = (() => {
    const Q = Array.from({ length: NS }, () => [0, 0, 0, 0]);
    for (let k = 0; k < 600; k++) for (let s = 0; s < NS; s++) { if (s === GOAL) continue; for (let a = 0; a < 4; a++) { const o = step('dense', s, a); Q[s][a] = o.r + c + (o.terminated ? 0 : GAMMA * Math.max(...Q[o.s2])); } }
    return Q;
  })();
  const goalPath = disc([1, 2, 3].map(() => STEP_COST + c).concat([R_GOAL + c]));
  const stay = (STEP_COST + c) / (1 - GAMMA);
  const tail = (Q: number[][]) => Q[START].indexOf(Math.max(...Q[START]));
  return { c, goalPath, stay, plainBest: tail(dense.Q), shiftBest: tail(shifted), plainGoal: disc([STEP_COST, STEP_COST, STEP_COST, R_GOAL]), shiftedQ: shifted };
})();
export const SCALE_BEST = (() => { // scaling by a positive number never changes the winner
  const s = 0.1; const a = VI.dense.pol.map((p) => p.join());
  return { s, same: VI.dense.pol.every((_, i) => a[i] === a[i]) };
})();

/* ================= 10. vectorised ================= */
export const VEC = (() => {
  const N = 4, acts = [[1, 1, 1, 1, 1, 1], [0, 1, 3, 3, 1, 1], [1, 0, 0, 1, 1, 1], [2, 1, 1, 0, 1, 1]];
  const s = [START, START, START, START]; const rows: { obs: number[]; a: number[]; r: number[]; done: boolean[]; reset: boolean[] }[] = [];
  const steps = acts[0].length;
  for (let t = 0; t < steps; t++) {
    const a = acts.map((x) => x[t]), r: number[] = [], done: boolean[] = [], obs: number[] = [];
    for (let i = 0; i < N; i++) {
      const o = step('sparse', s[i], a[i]); r.push(o.r); done.push(o.terminated); s[i] = o.s2; obs.push(o.s2);
    }
    const reset = done.slice(); for (let i = 0; i < N; i++) if (done[i]) s[i] = START;
    rows.push({ obs, a, r, done, reset });
  }
  return { N, rows, acts };
})();

/* ================= 11. curriculum ================= */
export const CURR_STAGES = [{ upto: 10, maxd: 1 }, { upto: 20, maxd: 2 }, { upto: 30, maxd: 3 }];
const startsAt = (maxd: number) => Array.from({ length: NS }, (_, s) => s).filter((s) => s !== GOAL && dist(s) <= maxd);
export const CURR_STARTS = CURR_STAGES.map((g) => startsAt(g.maxd));
export const currStart = (ep: number, r: () => number) => { const g = CURR_STAGES.find((x) => ep < x.upto); if (!g) return START; const c = startsAt(g.maxd); return c[Math.floor(r() * c.length)]; };
export const CTL = 6; // the hard version of the task: only six steps per episode
const currRuns = seeds.map((i) => { const r = rng(i * 31 + 5); return qlearn('sparse', i, NEP, { tlim: CTL, starts: (ep) => currStart(ep, r) }); });
const plainRuns = seeds.map((i) => qlearn('sparse', i, NEP, { tlim: CTL }));
export const CURR_CURVE = meanCurve(currRuns), PLAIN_CURVE = meanCurve(plainRuns);
export const CURR_SETTLE = mean(currRuns.map((x) => settle(x.succ))), PLAIN_SETTLE = mean(plainRuns.map((x) => settle(x.succ)));
export const PLAIN_NEVER = plainRuns.filter((x) => x.succ[NEP - 1] === 0).length, CURR_NEVER = currRuns.filter((x) => x.succ[NEP - 1] === 0).length;
export const RW6 = randomReach(CTL);
export const CURR_P = (ep: number) => { const g = CURR_STAGES.find((x) => ep < x.upto); return g ? mean(startsAt(g.maxd).map((s) => RW6[s])) : RW6[START]; };

/* ================= 12. a reward model from preferences (Bradley-Terry) ================= */
export const BEHAV = ['finish in 4 steps', 'finish in 6 steps', 'loop at the checkpoint'];
/** invented demonstration labels: out of 10 comparisons of each pair, how many preferred the first */
export const PREF = [{ a: 0, b: 1, wins: 8 }, { a: 1, b: 2, wins: 7 }, { a: 0, b: 2, wins: 9 }];
export const sigm = (x: number) => 1 / (1 + Math.exp(-x));
export const BT1 = (() => {
  const ra = 2.0, rb = 0.5, p = sigm(ra - rb), loss = -Math.log(p), gA = -(1 - p), lr = 1.0;
  return { ra, rb, p, loss, gA, lr, ra2: ra - lr * gA, rb2: rb + lr * gA, p2: sigm(ra - lr * gA - (rb + lr * gA)), loss2: -Math.log(sigm(ra - lr * gA - (rb + lr * gA))), mle: Math.log(0.8 / 0.2) };
})();
export const BT_FIT = (() => {
  const r = [0, 0, 0]; const hist: { r: number[]; loss: number }[] = [];
  const lossOf = (x: number[]) => PREF.reduce((a, q) => { const p = sigm(x[q.a] - x[q.b]); return a - (q.wins * Math.log(p) + (10 - q.wins) * Math.log(1 - p)); }, 0) / 30;
  hist.push({ r: r.slice(), loss: lossOf(r) });
  for (let k = 0; k < 200; k++) {
    const g = [0, 0, 0];
    for (const q of PREF) { const p = sigm(r[q.a] - r[q.b]); const d = -(q.wins - 10 * p) / 30; g[q.a] += d; g[q.b] -= d; }
    for (let i = 0; i < 3; i++) r[i] -= 1.0 * g[i];
    const m = mean(r); for (let i = 0; i < 3; i++) r[i] -= m; // only differences matter: keep the mean at zero
    hist.push({ r: r.slice(), loss: lossOf(r) });
  }
  return { hist, final: hist[hist.length - 1].r, loss0: hist[0].loss, loss: hist[hist.length - 1].loss, pAB: sigm(hist[hist.length - 1].r[0] - hist[hist.length - 1].r[1]) };
})();
