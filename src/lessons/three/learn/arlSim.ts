/** Pure simulators for the advanced-RL lesson (no module-level work): imported by arlStoryData.ts and by scripts/gen-arl-runs.ts, which bakes the slow averaged runs. */
import { GAMMA, LIVE, START, isCliff, isGoal, isTerm, move, rng, returnsOf, rollout, xy, NS } from './rlfStoryData.ts';

export const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const argmax = (v: number[]) => v.reduce((b, x, i) => (x > v[b] ? i : b), 0);
export const grad = (th: number[], a: number) => softmax(th).map((p, k) => (k === a ? 1 : 0) - p);

export const G_ROUTE = [GAMMA ** 5 * 10, GAMMA ** 7 * 10];
export type Tx = { s: number; a: number; r: number; s2: number; done: boolean; ep?: number };
export type Cfg = { replay: boolean; target: boolean };
export const RBF_W = 0.8;
/** 15 Gaussian bumps, one centred on each cell: neighbouring cells share features, so an update on one cell leaks into the next */
export const phiR = (s: number): number[] => { const [x, y] = xy(s); return Array.from({ length: NS }, (_, c) => { const [cx, cy] = xy(c); return Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * RBF_W ** 2)); }); };
const PHI_R = Array.from({ length: NS }, (_, s) => phiR(s));
export function trainFA(cfg: Cfg, seed: number, steps = 6000, alpha = 0.02) {
  const r = rng(seed), w = Array.from({ length: 4 }, () => new Array(NS).fill(0)); let wt = w.map((x) => [...x]);
  const buf: Tx[] = [], cap = 500, eps = 0.2;
  const Q = (ww: number[][], s: number) => [0, 1, 2, 3].map((a) => dot(ww[a], PHI_R[s]));
  let s = START, ep = 0;
  for (let t = 1; t <= steps; t++) {
    const a = r() < eps ? Math.floor(r() * 4) : argmax(Q(w, s)), m = move(s, a), done = isTerm(m.s2), tx: Tx = { s, a, r: m.r, s2: m.s2, done };
    buf.push(tx); if (buf.length > cap) buf.shift();
    const batch = cfg.replay ? Array.from({ length: 8 }, () => buf[Math.floor(r() * buf.length)]) : [tx];
    const grads = w.map((row) => row.map(() => 0));
    for (const b of batch) {
      const nq = Q(cfg.target ? wt : w, b.s2), y = b.r + (b.done ? 0 : GAMMA * Math.max(...nq)), d = y - dot(w[b.a], PHI_R[b.s]);
      PHI_R[b.s].forEach((v, i) => { grads[b.a][i] += (alpha * d * v) / batch.length; });
    }
    w.forEach((row, a) => row.forEach((_v, i) => { row[i] += grads[a][i]; }));
    if (cfg.target && t % 100 === 0) wt = w.map((x) => [...x]);
    s = done ? START : m.s2; if (done) ep++; if (t % 1 === 0 && !Number.isFinite(w[0][0])) break;
  }
  const ro = rollout((s0) => argmax(Q(w, s0)), START, 30), end = ro.S[ro.S.length - 1];
  const qmax = Math.max(...LIVE.map((s0) => Math.max(...Q(w, s0).map(Math.abs))));
  return { goal: isGoal(end), cliff: isCliff(end), G0: returnsOf(ro.R)[0] ?? 0, qmax, eps: ep };
}
export const DQN_SEEDS = 20;
export const DQN_CFG: { key: string; name: string; cfg: Cfg }[] = [
  { key: 'plain', name: 'neither', cfg: { replay: false, target: false } },
  { key: 'replay', name: 'replay only', cfg: { replay: true, target: false } },
  { key: 'target', name: 'target only', cfg: { replay: false, target: true } },
  { key: 'both', name: 'replay + target', cfg: { replay: true, target: true } },
];

export type AcKind = 'mc' | 'base' | 'ac';
export function acRun(kind: AcKind, seed: number, episodes = 400, aT = 0.05, aV = 0.1) {
  const r = rng(seed), TH = Array.from({ length: NS }, () => [0, 0, 0, 0]), V = new Array(NS).fill(0), rets: number[] = [];
  for (let e = 0; e < episodes; e++) {
    const S: number[] = [START], A: number[] = [], R: number[] = []; let s = START;
    for (let t = 0; t < 40 && !isTerm(s); t++) {
      const pi = softmax(TH[s]); let u = r(), a = 0; while (a < 3 && u > pi[a]) { u -= pi[a]; a++; }
      const m = move(s, a); A.push(a); R.push(m.r); s = m.s2; S.push(s);
      if (kind === 'ac') {
        const sp = S[S.length - 2], d = m.r + (isTerm(s) ? 0 : GAMMA * V[s]) - V[sp], gg = grad(TH[sp], a);
        V[sp] += aV * d; TH[sp] = TH[sp].map((v, k) => v + aT * d * gg[k]);
      }
    }
    const G = returnsOf(R);
    if (kind !== 'ac') for (let t = 0; t < A.length; t++) {
      const sp = S[t], adv = G[t] - (kind === 'base' ? V[sp] : 0), gg = grad(TH[sp], A[t]);
      if (kind === 'base') V[sp] += aV * (G[t] - V[sp]);
      TH[sp] = TH[sp].map((v, k) => v + aT * adv * gg[k]);
    }
    rets.push(G[0] ?? 0);
  }
  const ro = rollout((s0) => argmax(TH[s0]), START, 30), end = ro.S[ro.S.length - 1];
  return { rets, goal: isGoal(end), cliff: isCliff(end), G0: returnsOf(ro.R)[0] ?? 0 };
}
export const AC_SEEDS = 20, AC_EPS = 400, AC_SM = 20;
export const AC_KINDS: { key: AcKind; name: string }[] = [{ key: 'mc', name: 'REINFORCE' }, { key: 'base', name: '+ baseline V(s)' }, { key: 'ac', name: 'actor-critic' }];

export const TARGET_A = 1.5;
export const rewardA = (a: number) => -((a - TARGET_A) ** 2);
export const GP_IT = 300;
export function gpRun(seed: number, iters = GP_IT, batch = 16, alpha = 0.05) {
  const r = rng(seed); let mu = 0, ls = 0; const out: { mu: number; sig: number }[] = [{ mu, sig: 1 }];
  for (let t = 0; t < iters; t++) {
    const sig = Math.exp(ls), xs = Array.from({ length: batch }, () => mu + sig * gauss(r)), rs = xs.map(rewardA), b = mean(rs);
    let gm = 0, gl = 0; xs.forEach((a, i) => { const A = rs[i] - b; gm += (A * (a - mu)) / sig ** 2 / batch; gl += (A * ((a - mu) ** 2 / sig ** 2 - 1)) / batch; });
    mu += alpha * gm; ls += alpha * gl; out.push({ mu, sig: Math.exp(ls) });
  }
  return out;
}

export type DynaUpd = { s: number; a: number; r: number; s2: number; done: boolean; q: number; target: number; qn: number };
export function dyna(n: number, seed: number, maxSteps = 3000, capture = false, stopAt = Infinity) {
  const r = rng(seed), Q = Array.from({ length: NS }, () => [0, 0, 0, 0]), model = new Map<number, Tx>(), keys: number[] = [];
  const alpha = 0.5, eps = 0.1;
  const upd = (tx: Tx): DynaUpd => { const q = Q[tx.s][tx.a], target = tx.r + (tx.done ? 0 : GAMMA * Math.max(...Q[tx.s2])); Q[tx.s][tx.a] = q + alpha * (target - q); return { ...tx, q, target, qn: Q[tx.s][tx.a] }; };
  const greedy = (s: number) => { const m = Math.max(...Q[s]), ties = [0, 1, 2, 3].filter((a) => Q[s][a] === m); return ties[Math.floor(r() * ties.length)]; };
  let s = START, found = -1; const cap: { real: DynaUpd; plan: DynaUpd[]; step: number } | null = null; let hand = cap as typeof cap;
  for (let t = 1; t <= maxSteps; t++) {
    const a = r() < eps ? Math.floor(r() * 4) : greedy(s), m = move(s, a), done = isTerm(m.s2), tx: Tx = { s, a, r: m.r, s2: m.s2, done };
    const real = upd(tx), key = s * 4 + a; if (!model.has(key)) keys.push(key); model.set(key, tx);
    const plan: DynaUpd[] = []; for (let k = 0; k < n; k++) plan.push(upd(model.get(keys[Math.floor(r() * keys.length)])!));
    if (capture && !hand && plan.some((u) => Math.abs(u.qn - u.q) > 1e-9)) hand = { real, plan, step: t };
    s = done ? START : m.s2;
    if (t >= stopAt) break;
    if (found < 0 && t % 5 === 0) { const ro = rollout((s0) => argmax(Q[s0]), START, 30); if (isGoal(ro.S[ro.S.length - 1]) && (returnsOf(ro.R)[0] ?? 0) > G_ROUTE[0] - 1e-6) { found = t; if (!capture && stopAt === Infinity) break; } }
  }
  return { Q, found: found < 0 ? maxSteps : found, solved: found >= 0, hand };
}
