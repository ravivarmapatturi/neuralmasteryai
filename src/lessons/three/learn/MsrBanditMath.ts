/** Bandit toy: 3 Bernoulli arms (0.3, 0.5, 0.6); ε-greedy, UCB1 and Thompson sampling over 1000 pulls, averaged over 100 seeds; IPS off-policy estimate. */
import { msrRng } from './MsrKit';

export const MSR_ARMS = [0.3, 0.5, 0.6];
export type MsrAlg = 'greedy' | 'eps' | 'ucb' | 'ts';
export const MSR_ALG_NAME: Record<MsrAlg, string> = { greedy: 'greedy', eps: 'ε-greedy 0.1', ucb: 'UCB1', ts: 'Thompson' };
const T = 1000, RUNS = 100;
function betaSample(r: () => number, a: number, b: number) {
  // gamma via Marsaglia-Tsang (shape >= 1 here since a, b >= 1)
  const g = (k: number) => { const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x, v; do { x = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); v = 1 + c * x; } while (v <= 0); v = v ** 3; const u = r(); if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v; } };
  const x = g(a), y = g(b);
  return x / (x + y);
}
function run(alg: MsrAlg, seed: number) {
  const r = msrRng(seed), n = [0, 0, 0], s = [0, 0, 0], regret: number[] = [];
  let reg = 0;
  for (let t = 0; t < T; t++) {
    let a: number;
    if (alg === 'ucb') a = t < 3 ? t : [0, 1, 2].reduce((b, i) => (s[i] / n[i] + Math.sqrt((2 * Math.log(t)) / n[i]) > s[b] / n[b] + Math.sqrt((2 * Math.log(t)) / n[b]) ? i : b), 0);
    else if (alg === 'ts') { const th = [0, 1, 2].map((i) => betaSample(r, 1 + s[i], 1 + n[i] - s[i])); a = th.indexOf(Math.max(...th)); }
    else { const eps = alg === 'eps' ? 0.1 : 0; a = t < 3 ? t : r() < eps ? Math.floor(r() * 3) : [0, 1, 2].reduce((b, i) => (s[i] / n[i] > s[b] / n[b] ? i : b), 0); }
    const rew = r() < MSR_ARMS[a] ? 1 : 0;
    n[a]++; s[a] += rew; reg += 0.6 - MSR_ARMS[a]; regret.push(reg);
  }
  return { regret, n };
}
export const MSR_BANDIT = (['greedy', 'eps', 'ucb', 'ts'] as MsrAlg[]).reduce((o, alg) => {
  const runs = Array.from({ length: RUNS }, (_, i) => run(alg, 1000 + i));
  const regret = Array.from({ length: T }, (_, t) => runs.reduce((p, x) => p + x.regret[t], 0) / RUNS);
  const share = [0, 1, 2].map((i) => runs.reduce((p, x) => p + x.n[i], 0) / (RUNS * T));
  const stuck = runs.filter((x) => x.n[2] < T / 2).length / RUNS;
  o[alg] = { regret, share, stuck };
  return o;
}, {} as Record<MsrAlg, { regret: number[]; share: number[]; stuck: number }>);
/** off-policy evaluation: 3000 logged rounds from a uniform policy; estimate value of "always arm 2" and of "always arm 0" with IPS */
export const MSR_IPS = (() => {
  const r = msrRng(77), logs: { a: number; rew: number; p: number }[] = [];
  for (let t = 0; t < 3000; t++) { const a = Math.floor(r() * 3); logs.push({ a, rew: r() < MSR_ARMS[a] ? 1 : 0, p: 1 / 3 }); }
  const ips = (target: number) => logs.reduce((s, l) => s + (l.a === target ? l.rew / l.p : 0), 0) / logs.length;
  const logged = logs.reduce((s, l) => s + l.rew, 0) / logs.length;
  return { logged, arm2: ips(2), arm0: ips(0) };
})();
