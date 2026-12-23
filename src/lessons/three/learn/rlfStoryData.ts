/**
 * RL-fundamentals story data: one tiny 5 x 3 gridworld with a cliff, solved by hand-sized arithmetic and by seeded runs.
 * Everything is computed here (exact, or a seeded run labelled as such). No browser imports, so a script can run it.
 */
export const W = 5, H = 3, GAMMA = 0.9, R_GOAL = 10, R_CLIFF = -50, ALPHA = 0.5, EPS = 0.1;
export type P2 = [number, number];
export const ACT = ['up', 'right', 'down', 'left'] as const;
export const ACH = ['↑', '→', '↓', '←'] as const;
const DV: P2[] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const sid = (x: number, y: number) => y * W + x;
export const xy = (s: number): P2 => [s % W, Math.floor(s / W)];
export const isGoal = (s: number) => s === sid(4, 0);
export const isCliff = (s: number) => { const [x, y] = xy(s); return y === 0 && x >= 1 && x <= 3; };
export const isTerm = (s: number) => isGoal(s) || isCliff(s);
export const START = sid(0, 0);
export const NS = W * H;
export const LIVE = Array.from({ length: NS }, (_, s) => s).filter((s) => !isTerm(s));
export const rd = (v: number, d = 3) => Number(v.toFixed(d));
export const n2 = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−');
export const n3 = (v: number) => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3).replace('-', '−');
export const n4 = (v: number) => (Math.abs(v) < 0.00005 ? 0 : v).toFixed(4).replace('-', '−');
/** a short number: integers bare, else up to 4 decimals without trailing zeros */
export const nz = (v: number, d = 4) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace(/0+$/, '').replace(/\.$/, '').replace('-', '−');

/** one move: next state and the reward for entering it (walls: stay put) */
export function move(s: number, a: number): { s2: number; r: number } {
  const [x, y] = xy(s);
  const nx = Math.min(W - 1, Math.max(0, x + DV[a][0])), ny = Math.min(H - 1, Math.max(0, y + DV[a][1]));
  const s2 = sid(nx, ny);
  return { s2, r: isGoal(s2) ? R_GOAL : isCliff(s2) ? R_CLIFF : 0 };
}
/** the one-step lookahead r + γ V(s') */
export const back = (V: number[], s: number, a: number) => { const m = move(s, a); return m.r + (isTerm(m.s2) ? 0 : GAMMA * V[m.s2]); };

/* ---------- seeded random numbers ---------- */
export function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- 1-2. one trajectory and its return ---------- */
/** the edge route: up, then right along the row above the cliff, then down into the goal */
export const EDGE: number[] = LIVE.map(() => 0);
for (const s of LIVE) { const [x, y] = xy(s); EDGE[s] = y === 2 ? 2 : y === 0 ? 0 : x === 4 ? 2 : 1; }
export function rollout(pol: (s: number) => number, from = START, cap = 60) {
  const S = [from], A: number[] = [], Rw: number[] = [];
  let s = from;
  for (let t = 0; t < cap && !isTerm(s); t++) { const a = pol(s), m = move(s, a); A.push(a); Rw.push(m.r); s = m.s2; S.push(s); }
  return { S, A, R: Rw };
}
export const TRAJ = rollout((s) => EDGE[s]);
/** returns G_t = r + γ G_{t+1}, computed backwards, for any discount */
export const returnsOf = (Rw: number[], g = GAMMA) => { const G = new Array(Rw.length).fill(0); let acc = 0; for (let t = Rw.length - 1; t >= 0; t--) { acc = Rw[t] + g * acc; G[t] = acc; } return G; };
export const G_T = returnsOf(TRAJ.R);
export const G_BY_GAMMA = [0.5, 0.9, 1].map((g) => ({ g, G0: returnsOf(TRAJ.R, g)[0], horizon: g < 1 ? Math.round(1 / (1 - g)) : Infinity }));

/* ---------- 3-4. policies, V and Q ---------- */
export const uniform = (): number[][] => Array.from({ length: NS }, () => [0.25, 0.25, 0.25, 0.25]);
export const detPolicy = (p: number[]): number[][] => p.map((a) => [0, 1, 2, 3].map((k) => (k === a ? 1 : 0)));
/** iterative policy evaluation: V(s) = Σ π(a|s) [r + γ V(s')] until nothing moves */
export function evalPolicy(pi: number[][], start?: number[]) {
  let V = start ? [...start] : new Array(NS).fill(0), sweeps = 0;
  for (; sweeps < 5000; sweeps++) {
    const N = V.map((_v, s) => (isTerm(s) ? 0 : pi[s].reduce((a, p, k) => a + p * back(V, s, k), 0)));
    const d = Math.max(...N.map((v, s) => Math.abs(v - V[s])));
    V = N; if (d < 1e-13) break;
  }
  return { V, sweeps };
}
export const qOf = (V: number[], s: number) => [0, 1, 2, 3].map((a) => back(V, s, a));
export const V_EDGE = evalPolicy(detPolicy(EDGE)).V;
export const V_RAND = evalPolicy(uniform()).V;
export const CELL = sid(3, 1); // the cell above the cliff, used for every by-hand Bellman line
export const Q_EDGE = qOf(V_EDGE, CELL);
export const Q_RAND = qOf(V_RAND, CELL);

/* ---------- 6. value iteration, sweep by sweep ---------- */
export function valueIteration() {
  let V = new Array(NS).fill(0);
  const hist: number[][] = [[...V]];
  for (let k = 0; k < 60; k++) {
    const N = V.map((_v, s) => (isTerm(s) ? 0 : Math.max(...qOf(V, s))));
    const d = Math.max(...N.map((v, s) => Math.abs(v - V[s])));
    V = N; hist.push([...V]); if (d < 1e-12) break;
  }
  const greedy = (V: number[], s: number) => { const q = qOf(V, s); return q.reduce((b, v, a) => (v > q[b] + 1e-12 ? a : b), 0); };
  const pol = LIVE.reduce((p, s) => { p[s] = greedy(V, s); return p; }, new Array(NS).fill(-1) as number[]);
  return { hist, V, pol, sweeps: hist.length - 2 };
}
export const VI = valueIteration();

/* ---------- 7. policy iteration ---------- */
export function policyIteration() {
  let pi = uniform(), V = new Array(NS).fill(0);
  const rounds: { V: number[]; pol: number[]; changed: number; evalSweeps: number }[] = [];
  for (let k = 0; k < 20; k++) {
    const ev = evalPolicy(pi, V); V = ev.V;
    const pol = new Array(NS).fill(-1) as number[];
    for (const s of LIVE) { const q = qOf(V, s); pol[s] = q.reduce((b, v, a) => (v > q[b] + 1e-9 ? a : b), 0); }
    const prevPol = rounds.length ? rounds[rounds.length - 1].pol : null;
    const changed = prevPol ? LIVE.filter((s) => pol[s] !== prevPol[s]).length : LIVE.length;
    rounds.push({ V: [...V], pol, changed, evalSweeps: ev.sweeps });
    if (prevPol && changed === 0) break;
    pi = detPolicy(pol.map((a) => Math.max(a, 0)));
  }
  return rounds;
}
export const PI = policyIteration();

/* ---------- 8. Monte Carlo vs TD(0), by hand on the edge route, then seeded on the random policy ---------- */
export function handMcTd(episodes = 7) {
  const mc = new Array(NS).fill(0), td = new Array(NS).fill(0), mcFirst = [] as number[], tdFirst = [] as number[];
  const first: { mc: number[]; td: number[] } = { mc: [], td: [] };
  for (let e = 0; e < episodes; e++) {
    // Monte Carlo: after the episode, move each visited state toward its own return
    TRAJ.S.slice(0, -1).forEach((s, t) => { mc[s] += ALPHA * (G_T[t] - mc[s]); });
    // TD(0): after every step, move toward r + γ V(next) using the table as it stands
    TRAJ.S.slice(0, -1).forEach((s, t) => { const s2 = TRAJ.S[t + 1]; td[s] += ALPHA * (TRAJ.R[t] + (isTerm(s2) ? 0 : GAMMA * td[s2]) - td[s]); });
    mcFirst.push(mc[START]); tdFirst.push(td[START]);
    if (e === 0) { first.mc = [...mc]; first.td = [...td]; }
  }
  return { mcFirst, tdFirst, first };
}
export const MCTD = handMcTd();
/** TD(0) step-by-step during episode 1: the table after each of the six steps (only the last one is non-zero) */
export const TD_STEPS = (() => {
  const v = new Array(NS).fill(0), rows: { s: number; s2: number; r: number; before: number; target: number; after: number }[] = [];
  TRAJ.S.slice(0, -1).forEach((s, t) => { const s2 = TRAJ.S[t + 1], tg = TRAJ.R[t] + (isTerm(s2) ? 0 : GAMMA * v[s2]); const before = v[s]; v[s] += ALPHA * (tg - v[s]); rows.push({ s, s2, r: TRAJ.R[t], before, target: tg, after: v[s] }); });
  return rows;
})();
export const MC_STEPS = TRAJ.S.slice(0, -1).map((s, t) => ({ s, G: G_T[t], after: ALPHA * G_T[t] }));

export const MCTD_RUNS = 100, MCTD_EPS = 200, MCTD_ALPHA = 0.1;
/** seeded: estimate V of the random policy by constant-α Monte Carlo and by TD(0); mean RMS error over live states, per episode */
export function mcVsTd() {
  const errMc = new Array(MCTD_EPS + 1).fill(0), errTd = new Array(MCTD_EPS + 1).fill(0);
  const rms = (V: number[]) => Math.sqrt(LIVE.reduce((a, s) => a + (V[s] - V_RAND[s]) ** 2, 0) / LIVE.length);
  for (let run = 0; run < MCTD_RUNS; run++) {
    const r = rng(1000 + run), mc = new Array(NS).fill(0), td = new Array(NS).fill(0);
    errMc[0] += rms(mc); errTd[0] += rms(td);
    for (let e = 0; e < MCTD_EPS; e++) {
      const S = [START], Rw: number[] = [], A: number[] = [];
      let s = START;
      while (!isTerm(s) && S.length < 200) { const a = Math.floor(r() * 4), m = move(s, a); A.push(a); Rw.push(m.r); s = m.s2; S.push(s);
        // TD(0) updates as the episode unfolds
        const s0 = S[S.length - 2]; td[s0] += MCTD_ALPHA * (m.r + (isTerm(s) ? 0 : GAMMA * td[s]) - td[s0]);
      }
      const G = returnsOf(Rw);
      S.slice(0, -1).forEach((s0, t) => { mc[s0] += MCTD_ALPHA * (G[t] - mc[s0]); });
      errMc[e + 1] += rms(mc); errTd[e + 1] += rms(td);
    }
  }
  return { mc: errMc.map((v) => v / MCTD_RUNS), td: errTd.map((v) => v / MCTD_RUNS) };
}
export const MCTD_CURVE = mcVsTd();

/* ---------- 9-11. Q-learning and SARSA, seeded ---------- */
export type Kind = 'q' | 'sarsa';
export type Upd = { s: number; a: number; r: number; s2: number; a2: number; q: number; qn: number[]; target: { q: number; sarsa: number }; ep: number; t: number };
export function train(kind: Kind, eps: number, seed: number, episodes = 300, alpha = ALPHA, behaviour = eps) {
  const r = rng(seed), Q = Array.from({ length: NS }, () => [0, 0, 0, 0]);
  const greedy = (s: number) => { const m = Math.max(...Q[s]), ties = [0, 1, 2, 3].filter((a) => Q[s][a] === m); return ties[Math.floor(r() * ties.length)]; };
  const act = (s: number) => (r() < behaviour ? Math.floor(r() * 4) : greedy(s));
  const rets: number[] = [], firstExplore: Upd[] = [];
  for (let e = 0; e < episodes; e++) {
    let s = START, a = act(s), G = 0, disc = 1;
    for (let t = 0; t < 60; t++) {
      const m = move(s, a), term = isTerm(m.s2), a2 = term ? 0 : act(m.s2);
      G += disc * m.r; disc *= GAMMA;
      const qn = [...Q[m.s2]], tq = m.r + (term ? 0 : GAMMA * Math.max(...Q[m.s2])), ts = m.r + (term ? 0 : GAMMA * Q[m.s2][a2]);
      if (!term && m.r === 0 && Math.max(...qn) > 0 && qn[a2] < Math.max(...qn) && firstExplore.length < 1) firstExplore.push({ s, a, r: m.r, s2: m.s2, a2, q: Q[s][a], qn, target: { q: tq, sarsa: ts }, ep: e, t });
      Q[s][a] += alpha * ((kind === 'q' ? tq : ts) - Q[s][a]);
      s = m.s2; a = a2;
      if (term) break;
    }
    rets.push(G);
  }
  return { Q, rets, upd: firstExplore[0] };
}
/** follow the greedy policy of a Q table from the start */
export function greedyRoute(Q: number[][]) {
  const pol = (s: number) => Q[s].reduce((b, v, a) => (v > Q[s][b] ? a : b), 0);
  const ro = rollout(pol, START, 30);
  const end = ro.S[ro.S.length - 1];
  return { S: ro.S, steps: ro.A.length, G0: returnsOf(ro.R)[0] ?? 0, done: isGoal(end), cliff: isCliff(end), rowMax: Math.max(...ro.S.map((s) => xy(s)[1])) };
}
export const SEEDS = 20, CURVE_EPS = 300, SMOOTH = 10;
export const RUN_Q = train('q', EPS, 7), RUN_S = train('sarsa', EPS, 7);
export const ROUTE_Q = greedyRoute(RUN_Q.Q), ROUTE_S = greedyRoute(RUN_S.Q);
/** mean return curve over SEEDS runs, smoothed by a trailing window */
export function curve(kind: Kind, eps: number, episodes = CURVE_EPS) {
  const acc = new Array(episodes).fill(0), routes = { goal: 0, cliff: 0, row1: 0, row2: 0, loop: 0 };
  let g0 = 0;
  for (let sd = 0; sd < SEEDS; sd++) {
    const t = train(kind, eps, 100 + sd, episodes);
    t.rets.forEach((v, i) => { acc[i] += v / SEEDS; });
    const g = greedyRoute(t.Q);
    g0 += g.G0 / SEEDS;
    if (g.done) { routes.goal++; if (g.rowMax === 2) routes.row2++; else routes.row1++; } else if (g.cliff) routes.cliff++; else routes.loop++;
  }
  const sm = acc.map((_, i) => { const s = acc.slice(Math.max(0, i - SMOOTH + 1), i + 1); return s.reduce((p, v) => p + v, 0) / s.length; });
  return { sm, avgLast: acc.slice(-50).reduce((p, v) => p + v, 0) / 50, routes, greedyG0: g0 };
}
export const CUR_Q = curve('q', EPS), CUR_S = curve('sarsa', EPS);
export const EPS_LIST = [0, 0.1, 0.3];
export const CUR_EPS = EPS_LIST.map((e) => ({ eps: e, ...curve('q', e) }));
/** off-policy: learn from purely random behaviour (ε = 1), target greedy (Q-learning) vs the policy actually run (SARSA) */
export const OFF = (() => {
  const q = train('q', 0, 55, 2000, 0.3, 1), s = train('sarsa', 0, 55, 2000, 0.3, 1);
  const agree = (Q: number[][]) => LIVE.filter((st) => Q[st].reduce((b, v, a) => (v > Q[st][b] ? a : b), 0) === VI.pol[st]).length;
  return { q: { Q: q.Q, route: greedyRoute(q.Q), agree: agree(q.Q) }, s: { Q: s.Q, route: greedyRoute(s.Q), agree: agree(s.Q) } };
})();
/** ε-greedy action probabilities for the start state of a trained Q-learning table */
export const EG_Q = RUN_Q.Q[START];
export const epsProbs = (q: number[], eps: number) => { const m = Math.max(...q), g = q.indexOf(m); return q.map((_, a) => (a === g ? 1 - eps : 0) + eps / 4); };

/* ---------- 12. advantage: one return against its baseline, then a group of four ---------- */
/** the behaviour policy of this step: ε = 0.3 around the greedy action of the trained Q-learning table */
export const PI_BEH = (() => RUN_Q.Q.map((q, s) => (isTerm(s) ? [0.25, 0.25, 0.25, 0.25] : epsProbs(q, 0.3))))();
export const V_BEH = evalPolicy(PI_BEH).V;
export const GROUP = (() => {
  const eps: { G: number; len: number; S: number[] }[] = [];
  const r = rng(77);
  const pick = (s: number) => { let u = r(), a = 0; for (; a < 3; a++) { u -= PI_BEH[s][a]; if (u < 0) break; } return a; };
  while (eps.length < 4) { const ro = rollout(pick, START, 80); eps.push({ G: returnsOf(ro.R)[0] ?? 0, len: ro.A.length, S: ro.S }); }
  const mean = eps.reduce((a, e) => a + e.G, 0) / 4, sd = Math.sqrt(eps.reduce((a, e) => a + (e.G - mean) ** 2, 0) / 4);
  return { eps, mean, sd, adv: eps.map((e) => (sd > 1e-9 ? (e.G - mean) / sd : 0)), base: eps.map((e) => e.G - V_BEH[START]) };
})();

/* ---------- 10. ε-greedy, drawn with a seeded generator ---------- */
export const EG_DRAWS = (() => {
  const r = rng(12), g = EG_Q.indexOf(Math.max(...EG_Q)), out: { u: number; explore: boolean; a: number }[] = [];
  for (let i = 0; i < 6; i++) { const u = r(), explore = u < EPS; out.push({ u, explore, a: explore ? Math.floor(r() * 4) : g }); }
  return out;
})();

/* ---------- 11. what SARSA prices in: the same route, run with ε = 0.1 of random moves ---------- */
export const SAFE: number[] = LIVE.map(() => 0);
for (const s of LIVE) { const [x, y] = xy(s); SAFE[s] = y === 2 ? (x === 4 ? 2 : 1) : y === 1 && x === 4 ? 2 : 0; }
export const epsPolicy = (det: number[], eps: number): number[][] => det.map((a) => [0, 1, 2, 3].map((k) => (k === a ? 1 - eps : 0) + eps / 4));
export const RISK = {
  edge0: V_EDGE, safe0: evalPolicy(detPolicy(SAFE)).V,
  edgeE: evalPolicy(epsPolicy(EDGE, EPS)).V, safeE: evalPolicy(epsPolicy(SAFE, EPS)).V,
};
