/**
 * Every number in the advanced-RL lesson. One tiny world throughout: the 5 x 3 cliff gridworld of the RL-fundamentals lesson
 * (γ = 0.9, goal +10, cliff −50), plus two one-step toys that isolate a single idea (a two-route choice, a throttle).
 *  - by-hand examples are exact arithmetic on stated numbers (hand-picked weights are labelled as such);
 *  - the experiments are seeded runs (mulberry-style generator, seeds fixed here), averaged over 20-200 runs;
 *  - nothing is typed in by hand: every figure shown in the lesson is read from this file. No browser imports.
 */
import RUNS from './arlRuns.json';
import { G_ROUTE, GP_IT, argmax, dot, dyna, gauss, gpRun, grad, mean, rewardA, softmax, TARGET_A, type Tx, type AcKind, type Cfg, DQN_CFG, AC_KINDS, AC_SEEDS, AC_EPS, AC_SM, DQN_SEEDS } from './arlSim.ts';
import { GAMMA, LIVE, START, isCliff, isGoal, isTerm, move, rng, sid, xy, VI, qOf, EDGE, rollout, returnsOf, NS } from './rlfStoryData.ts';

export { G_ROUTE, GP_IT, TARGET_A, rewardA, DQN_CFG, AC_KINDS, AC_SEEDS, AC_EPS, AC_SM, DQN_SEEDS, softmax, gauss, dot, mean, argmax, grad };
export type { Tx, AcKind, Cfg };
export { GAMMA, LIVE, START, sid, xy, isTerm, isGoal, isCliff, move, NS, VI, qOf, EDGE };
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) || r === 0 ? 0 : r).toFixed(d).replace('-', '−'); };
export const f1 = (v: number) => f(v, 1);
export const f3 = (v: number) => f(v, 3);
export const f4 = (v: number) => f(v, 4);
export const pc = (v: number, d = 0) => `${f(v * 100, d)}%`;
export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
export const ACTN = ['up', 'right', 'down', 'left'];

/* ================= 1. linear Q on features: one semi-gradient update ================= */
export const phi = (s: number): number[] => { const [x, y] = xy(s); return [1, x / 4, y / 2]; };
/** HAND-PICKED example weights (labelled in the lesson): rows are the actions up, right, down, left; columns the weights on (1, x/4, y/2) */
export const WA = [[1, 4, 0], [1, 6, 1], [0, 5, -1], [1, 3, 0]];
export const qw = (w: number[][], s: number, a: number) => dot(w[a], phi(s));
export const FA = (() => {
  const s = sid(3, 1), a = 1, s2 = sid(4, 1), r = 0, alpha = 0.1;
  const q = qw(WA, s, a), qn = [0, 1, 2, 3].map((k) => qw(WA, s2, k)), mx = Math.max(...qn), target = r + GAMMA * mx, delta = target - q;
  const step = phi(s).map((v) => alpha * delta * v);
  const wNew = WA.map((row, k) => (k === a ? row.map((v, i) => v + step[i]) : row));
  return { s, a, s2, r, alpha, q, qn, mx, target, delta, step, wNew, qAfter: qw(wNew, s, a), q2After: qw(wNew, s2, a), q2Before: qn[a], overlap: dot(phi(s), phi(s2)) };
})();
function solve(A: number[][], b: number[]) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    [M[i], M[p]] = [M[p], M[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const m = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= m * M[i][j]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
/** least-squares fit of the true values V* on a feature map, over the 12 live cells */
export function fitV(feat: (s: number) => number[]) {
  const X = LIVE.map(feat), y = LIVE.map((s) => VI.V[s]), d = X[0].length;
  const A = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0)));
  const w = solve(A, Array.from({ length: d }, (_, i) => X.reduce((s, r, k) => s + r[i] * y[k], 0)));
  const pred = new Array(NS).fill(0); LIVE.forEach((s, k) => { pred[s] = dot(w, X[k]); });
  const err = LIVE.map((s) => pred[s] - VI.V[s]);
  return { w, pred, rmse: Math.sqrt(mean(err.map((e) => e * e))), worst: LIVE[err.reduce((b, e, i) => (Math.abs(e) > Math.abs(err[b]) ? i : b), 0)], maxErr: Math.max(...err.map(Math.abs)) };
}
export const FIT1 = fitV(phi);
export const phi2 = (s: number): number[] => { const [x, y] = xy(s), u = x / 4, v = y / 2; return [1, u, v, u * u, u * v, v * v]; };
export const FIT2 = fitV(phi2);
export const VSTAR_SPAN = Math.max(...LIVE.map((s) => VI.V[s])) - Math.min(...LIVE.map((s) => VI.V[s]));

/* ================= 2. DQN: replay buffer, target network ================= */
/** behaviour: the edge route with probability 1-0.3, a random move with probability 0.3 (seeded), collected as stored transitions */
export function collect(n: number, seed: number, eps = 0.3): Tx[] {
  const r = rng(seed), out: Tx[] = []; let ep = 0;
  while (out.length < n) {
    let s = START; ep++;
    for (let t = 0; t < 40 && out.length < n; t++) {
      const a = r() < eps ? Math.floor(r() * 4) : EDGE[s], m = move(s, a), done = isTerm(m.s2);
      out.push({ s, a, r: m.r, s2: m.s2, done, ep }); s = m.s2; if (done) break;
    }
  }
  return out;
}
export const BUF = collect(60, 11);
export const BUF_SHOW = BUF.slice(0, 12);
/** the first stored transition that starts above the cliff and steps right (the one used by hand) */
export const DQ = (() => {
  const i = BUF.findIndex((t) => t.s === sid(3, 1) && t.a === 1 && !t.done);
  const tx = i >= 0 ? BUF[i] : { s: sid(3, 1), a: 1, r: 0, s2: sid(4, 1), done: false }, idx = i >= 0 ? i : -1;
  const wOn = FA.wNew, wTg = WA; // online net just took the update of step 1; the target net is the frozen copy from before it
  const qOn = qw(wOn, tx.s, tx.a), nextOn = [0, 1, 2, 3].map((k) => qw(wOn, tx.s2, k)), nextTg = [0, 1, 2, 3].map((k) => qw(wTg, tx.s2, k));
  const yTg = tx.r + GAMMA * Math.max(...nextTg), yOn = tx.r + GAMMA * Math.max(...nextOn);
  return { tx, idx, qOn, nextOn, nextTg, yTg, yOn, delta: yTg - qOn, loss: (yTg - qOn) ** 2, wOn, wTg };
})();
export const BATCH_IDX = (() => { const r = rng(5), p = new Set<number>(); while (p.size < 4) p.add(Math.floor(r() * BUF.length)); return [...p].sort((a, b) => a - b); })();
/** correlation of a batch: how many different episodes 8 transitions come from, consecutive vs random picks from a 400-transition buffer */
export const SPREAD = (() => {
  const B = collect(400, 21), r = rng(9), N = 400, k = 8; let cons = 0, rand = 0;
  for (let i = 0; i < N; i++) {
    const st = Math.floor(r() * (B.length - k)); cons += new Set(B.slice(st, st + k).map((t) => t.ep)).size;
    rand += new Set(Array.from({ length: k }, () => B[Math.floor(r() * B.length)].ep)).size;
  }
  return { cons: cons / N, rand: rand / N, k, N, buf: B.length, eps: B[B.length - 1].ep! };
})();
/** seeded DQN-style training of a linear Q on Gaussian-bump features: online-only, replay only, target only, both */
/* ================= 3. overestimation and Double DQN ================= */
const r2 = (v: number) => Math.round(v * 100) / 100;
/** one state with 3 actions whose TRUE value is 0 each; two networks give independent noisy estimates (N(0,1) noise, drawn here, rounded to 2 decimals) */
export const OV = (() => {
  let seed = 1, onl: number[] = [], tgt: number[] = [];
  for (; seed < 400; seed++) { const r = rng(seed); onl = [0, 1, 2].map(() => r2(gauss(r))); tgt = [0, 1, 2].map(() => r2(gauss(r))); if (argmax(onl) !== argmax(tgt) && Math.max(...tgt) > 0.3 && tgt[argmax(onl)] < 0) break; }
  const aStar = argmax(onl), reward = 0;
  const dqn = reward + GAMMA * Math.max(...tgt), dbl = reward + GAMMA * tgt[aStar], dqnSelf = reward + GAMMA * Math.max(...onl);
  return { seed, onl, tgt, aStar, aTg: argmax(tgt), dqn, dbl, dqnSelf };
})();
export const OV_N = 4000, OV_KS = [2, 3, 5, 10];
export const OV_GEN = OV_KS.map((K) => {
  const r = rng(100 + K); let single = 0, dbl = 0;
  for (let i = 0; i < OV_N; i++) {
    const a = Array.from({ length: K }, () => gauss(r)), b = Array.from({ length: K }, () => gauss(r));
    single += Math.max(...a) / OV_N; dbl += b[argmax(a)] / OV_N;
  }
  return { K, single, dbl };
});
/** exact for two actions: E[max of two N(0,1)] = 1/√π */
export const OV_EXACT2 = 1 / Math.sqrt(Math.PI);

/* ================= 4-5. policy gradient on a two-route choice, then a baseline ================= */
/** at the start cell the policy picks one of two whole routes: the edge route (6 moves) or the top route (8 moves); each has one fixed return */
export const ROUTE_NAME = ['edge route', 'top route'];
export const PG_ALPHA = 0.05;
export const PG = (() => {
  const th = [0, 0], pi = softmax(th);
  let seed = 1, a = 0;
  for (; seed < 50; seed++) { const u = rng(seed)(); a = u < pi[0] ? 0 : 1; if (a === 1) break; }
  const g = grad(th, a), G = G_ROUTE[a], d = g.map((v) => PG_ALPHA * G * v), th2 = th.map((v, i) => v + d[i]), pi2 = softmax(th2);
  const V = pi[0] * G_ROUTE[0] + pi[1] * G_ROUTE[1], A = G - V, d2 = g.map((v) => PG_ALPHA * A * v), th3 = th.map((v, i) => v + d2[i]), pi3 = softmax(th3);
  const exact = [0, 1].map((i) => pi.reduce((s, p, k) => s + p * G_ROUTE[k] * grad(th, k)[i], 0));
  const r = rng(77); let acc = [0, 0]; const NS1 = 2000;
  for (let i = 0; i < NS1; i++) { const k = r() < pi[0] ? 0 : 1, gg = grad(th, k); acc = acc.map((v, j) => v + (G_ROUTE[k] * gg[j]) / NS1); }
  return { th, pi, a, seed, g, G, d, th2, pi2, V, A, d2, th3, pi3, exact, sampled: acc, NS1 };
})();
/** exact mean and standard deviation of the one-sample gradient on the edge-route logit, with and without the baseline V, at several policies */
export const PG_VAR = [0.2, 0.5, 0.8, 0.95].map((p0) => {
  const pi = [p0, 1 - p0], V = pi[0] * G_ROUTE[0] + pi[1] * G_ROUTE[1], th = [Math.log(p0 / (1 - p0)), 0];
  const stats = (b: number) => { const gs = [0, 1].map((k) => (G_ROUTE[k] - b) * grad(th, k)[0]), m = pi[0] * gs[0] + pi[1] * gs[1], v = pi[0] * gs[0] ** 2 + pi[1] * gs[1] ** 2 - m * m; return { m, sd: Math.sqrt(Math.max(0, v)) }; };
  return { p0, V, none: stats(0), base: stats(V) };
});
/** seeded learning runs of REINFORCE with and without the baseline: mean probability of the edge route after t updates */
export const PG_T = 300, PG_RUNS = 200;
export const PG_CK = [0, 25, 50, 100, 150, 200, 250, 300];
export function pgCurve(base: boolean, alpha = PG_ALPHA) {
  const acc = PG_CK.map(() => 0);
  for (let i = 0; i < PG_RUNS; i++) {
    const r = rng(2000 + i), th = [0, 0];
    for (let t = 0; t <= PG_T; t++) {
      const pi = softmax(th), k = PG_CK.indexOf(t); if (k >= 0) acc[k] += pi[0] / PG_RUNS;
      const a = r() < pi[0] ? 0 : 1, V = pi[0] * G_ROUTE[0] + pi[1] * G_ROUTE[1], adv = G_ROUTE[a] - (base ? V : 0), g = grad(th, a);
      th[0] += alpha * adv * g[0]; th[1] += alpha * adv * g[1];
    }
  }
  return acc;
}
export const PG_NOB = pgCurve(false), PG_B = pgCurve(true);

/* ================= 6. actor-critic on the cliff grid ================= */
/** hand example: the critic's guesses are hand-picked and labelled; the actor has logits at the cell above the cliff */
export const AC = (() => {
  const s = sid(3, 1), a = 1, s2 = sid(4, 1), r = 0, Vs = 7, Vs2 = 9, beta = 0.2, alpha = 0.1, th = [0, 0.4, -0.5, -0.2];
  const pi = softmax(th), delta = r + GAMMA * Vs2 - Vs, g = th.map((_, k) => (k === a ? 1 : 0) - pi[k]), th2 = th.map((v, k) => v + alpha * delta * g[k]), pi2 = softmax(th2), Vn = Vs + beta * delta;
  return { s, a, s2, r, Vs, Vs2, beta, alpha, th, pi, delta, g, th2, pi2, Vn };
})();

/* ================= 7. PPO clip on the two-route choice ================= */
export const EPS_CLIP = 0.2;
export function ppoRun(adv: number, clip: boolean, steps: number, alpha = 0.3) {
  const a = adv >= 0 ? 0 : 1, th = [0, 0], pi0 = softmax(th)[a], rows: { k: number; p: number; ratio: number; unclipped: number; clipped: number; active: boolean }[] = [];
  for (let k = 0; k <= steps; k++) {
    const p = softmax(th)[a], ratio = p / pi0, cl = Math.min(1 + EPS_CLIP, Math.max(1 - EPS_CLIP, ratio)), obj = Math.min(ratio * adv, cl * adv), unclipped = ratio * adv;
    const active = !clip || (adv >= 0 ? ratio < 1 + EPS_CLIP : ratio > 1 - EPS_CLIP);
    rows.push({ k, p, ratio, unclipped, clipped: obj, active });
    if (active) { const g = grad(th, a); th[0] += alpha * adv * ratio * g[0]; th[1] += alpha * adv * ratio * g[1]; }
  }
  return rows;
}
export const PPO_ADV = (G_ROUTE[0] - (0.5 * G_ROUTE[0] + 0.5 * G_ROUTE[1]));
export const PPO_UP = ppoRun(PPO_ADV, true, 8), PPO_FREE = ppoRun(PPO_ADV, false, 30), PPO_CLIP30 = ppoRun(PPO_ADV, true, 30), PPO_DOWN = ppoRun(-PPO_ADV, true, 8);
export const PPO_STOP = PPO_UP.findIndex((x) => !x.active);

/* ================= 8. continuous actions: Gaussian policy ================= */
export const GP = (() => {
  const mu = 0, ls = 0, sig = Math.exp(ls), alpha = 0.05, eps = r2(gauss(rng(4))), a = r2(mu + sig * eps), r = rewardA(a);
  const b = -((mu - TARGET_A) ** 2 + sig ** 2), A = r - b, gMu = (a - mu) / sig ** 2, gLs = (a - mu) ** 2 / sig ** 2 - 1;
  return { mu, ls, sig, alpha, eps, a, r, b, A, gMu, gLs, mu2: mu + alpha * A * gMu, ls2: ls + alpha * A * gLs, sig2: Math.exp(ls + alpha * A * gLs) };
})();
export const gpdf = (x: number, mu: number, sig: number) => Math.exp(-((x - mu) ** 2) / (2 * sig * sig)) / (sig * Math.sqrt(2 * Math.PI));

/* ================= 9. model-based: Dyna-Q ================= */
export const DYNA_NS = [0, 5, 20], DYNA_SEEDS = 20, DYNA_CAP = 3000;
export const DYNA_HAND = dyna(5, 7, 400, true).hand!;
export const DYNA_AT = 250;
export const DQN_RES = RUNS.dqn as { key: string; name: string; goal: number; cliff: number; qmax: number; qmaxWorst: number; G0: number }[];
export const AC_RES = RUNS.ac as { key: AcKind; name: string; sm: number[]; goal: number; cliff: number; last: number; at100: number; at200: number }[];
export const DYNA_RES = RUNS.dyna as { n: number; steps: number; solved: number; med: number; seeds: number; cap: number }[];
export const GP_RUNS = 20;
export const GP_AVG = (() => {
  const runs = Array.from({ length: GP_RUNS }, (_, i) => gpRun(900 + i)), n = GP_IT + 1;
  return Array.from({ length: n }, (_, t) => ({ mu: mean(runs.map((x) => x[t].mu)), sig: mean(runs.map((x) => x[t].sig)) }));
})();
export const DYNA_PIC = [0, 20].map((n) => dyna(n, 7, DYNA_AT, false, DYNA_AT).Q);

/* ================= 10. offline RL: data without the dangerous actions ================= */
/** a cautious logging policy: the edge route, or (30%) a random move that never steps into the cliff; 300 stored transitions */
export const LOG = (() => {
  const r = rng(31), out: Tx[] = [];
  while (out.length < 300) {
    let s = START;
    for (let t = 0; t < 40 && out.length < 300; t++) {
      const safe = [0, 1, 2, 3].filter((a) => !isCliff(move(s, a).s2));
      const a = r() < 0.3 ? safe[Math.floor(r() * safe.length)] : EDGE[s], m = move(s, a), done = isTerm(m.s2);
      out.push({ s, a, r: m.r, s2: m.s2, done }); s = m.s2; if (done) break;
    }
  }
  return out;
})();
export const SEEN = Array.from({ length: NS }, (_, s) => [0, 1, 2, 3].map((a) => LOG.some((t) => t.s === s && t.a === a)));
export const UNSEEN_CLIFF = LIVE.reduce((c, s) => c + [0, 1, 2, 3].filter((a) => !SEEN[s][a] && isCliff(move(s, a).s2)).length, 0);
export const GUESS = 8;
/** fitted Q iteration on the log. Unseen pairs keep a guess (a network has to say something there); `limit` restricts the max to actions the log contains */
export function fqi(guess: number, limit: boolean, sweeps = 200) {
  const Q = Array.from({ length: NS }, (_, s) => [0, 1, 2, 3].map((a) => (SEEN[s][a] ? 0 : guess)));
  for (let k = 0; k < sweeps; k++) {
    const N = Q.map((q) => [...q]);
    for (const t of LOG) { const nx = t.done ? 0 : Math.max(...[0, 1, 2, 3].filter((a) => !limit || SEEN[t.s2][a]).map((a) => Q[t.s2][a])); N[t.s][t.a] = t.r + GAMMA * nx; }
    for (let s = 0; s < NS; s++) Q[s] = N[s];
  }
  const pol = (s: number) => argmax(Q[s].map((q, a) => (limit && !SEEN[s][a] ? -1e9 : q)));
  const ro = rollout(pol, START, 30), end = ro.S[ro.S.length - 1];
  return { Q, pol, G0: returnsOf(ro.R)[0] ?? 0, route: ro.S, goal: isGoal(end), cliff: isCliff(end) };
}
export const OFF_NAIVE = fqi(GUESS, false), OFF_SAFE = fqi(GUESS, true), OFF_ZERO = fqi(0, false);
export const OFF_LOGGER = (() => { const ro = rollout((s) => EDGE[s], START, 30); return returnsOf(ro.R)[0]; })();

/* ================= 11. RLHF ================= */
export const RM = (() => {
  const rc = 1.2, rr = 0.4, p = sigmoid(rc - rr), loss = -Math.log(p), gap = rc - rr, pi = 0.3, pref = 0.2, beta = 0.1, lr = Math.log(pi / pref), shaped = rc - beta * lr;
  return { rc, rr, gap, p, loss, dgap: -(1 - p), pi, pref, beta, lr, shaped };
})();
/** a tiny reward model: Bradley-Terry fit by gradient descent on seeded preference pairs; features = (helpfulness, length), where length partly tracks helpfulness in the data */
export const RMFIT = (() => {
  const r = rng(61), sample = () => { const h = gauss(r), l = 0.6 * h + 0.8 * gauss(r); return [h, l]; };
  const pairs = (n: number) => Array.from({ length: n }, () => { const a = sample(), b = sample(), pa = sigmoid(2 * (a[0] - b[0])); return r() < pa ? { w: a, l: b } : { w: b, l: a }; });
  const train = pairs(200), test = pairs(400); let w = [0, 0];
  for (let it = 0; it < 400; it++) {
    let g = [0, 0]; for (const p of train) { const d = [p.w[0] - p.l[0], p.w[1] - p.l[1]], c = 1 - sigmoid(dot(w, d)); g = [g[0] + c * d[0], g[1] + c * d[1]]; }
    w = [w[0] + (0.5 * g[0]) / train.length, w[1] + (0.5 * g[1]) / train.length];
  }
  const acc = (ps: typeof train) => ps.filter((p) => dot(w, p.w) > dot(w, p.l)).length / ps.length, maxL = Math.max(...train.flatMap((p) => [Math.abs(p.w[1]), Math.abs(p.l[1])]));
  return { maxL, w, train: acc(train), test: acc(test), nTrain: train.length, nTest: test.length };
})();
/** four candidate replies, described by (true helpfulness, length). The reward model scores them with the weights just fitted; the true value is helpfulness alone */
export const CANDS = [{ name: 'short, right', h: 1.0, l: -0.5 }, { name: 'clear, right', h: 1.2, l: 0.2 }, { name: 'padded, vague', h: -0.5, l: 12 }, { name: 'short, wrong', h: -1.0, l: -0.6 }];
export const CAND_SCORE = CANDS.map((c) => dot(RMFIT.w, [c.h, c.l]));
/** KL-regularised optimum: π ∝ π_ref · exp(score / β) (exact), reference = uniform */
export const klOpt = (beta: number) => softmax(CAND_SCORE.map((s) => s / beta));
export const KL_BETAS = [10, 1, 0.3, 0.05];
export const KL_ROWS = KL_BETAS.map((b) => { const pi = klOpt(b), q = pi.reduce((s, p, i) => s + p * CANDS[i].h, 0), kl = pi.reduce((s, p) => s + (p > 0 ? p * Math.log(p / 0.25) : 0), 0); return { beta: b, pi, trueQ: q, kl, rm: pi.reduce((s, p, i) => s + p * CAND_SCORE[i], 0) }; });
export const REF_Q = mean(CANDS.map((c) => c.h));

/* ================= extra picture data ================= */
/** 24 seeded trials of three actions that are all truly worth 0: the noisy estimates and which one the max picks */
export const OV_TRIALS = (() => { const r = rng(8); return Array.from({ length: 24 }, () => { const v = [0, 1, 2].map(() => gauss(r)); return { v, top: argmax(v) }; }); })();
export const OV_TRIALS_MEAN = mean(OV_TRIALS.map((t) => Math.max(...t.v)));
/** the first 24 single-sample gradients on the edge-route logit at pi = (0.5, 0.5), and their running mean */
export const PG_SAMPLES = (() => {
  const r = rng(12), th = [0, 0], pi = softmax(th); let acc = 0;
  return Array.from({ length: 24 }, (_, i) => { const a = r() < pi[0] ? 0 : 1, g = G_ROUTE[a] * grad(th, a)[0]; acc += g; return { a, g, run: acc / (i + 1) }; });
})();
export const PG_EXACT0 = PG.exact[0];
/** how many cells have a non-zero value after the real steps, with and without imagined updates */
export const DYNA_NZ = DYNA_PIC.map((Q) => LIVE.filter((s) => Math.max(...Q[s]) > 0).length);
export const DYNA_MAXV = DYNA_PIC.map((Q) => Math.max(...LIVE.map((s) => Math.max(...Q[s]))));
/** the two eight-transition batches drawn in the replay picture (60 stored transitions, colour = episode) */
export const PIC_CONS = Array.from({ length: 8 }, (_, i) => 18 + i);
export const PIC_RAND = (() => { const r = rng(15), p = new Set<number>(); while (p.size < 8) p.add(Math.floor(r() * BUF.length)); return [...p].sort((a, b) => a - b); })();
export const epsOf = (idx: number[]) => new Set(idx.map((i) => BUF[i].ep)).size;
