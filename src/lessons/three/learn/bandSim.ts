/** Pure bandit simulator shared by scripts/gen-band-runs.ts (the averaged runs) and bandStoryData.ts (the by-hand traces). No imports. */
export const MEANS = [0.3, 0.5, 0.6];
export const K = 3;
export const BEST = 2;
export const MU_STAR = 0.6;

export function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
function gamma(r: () => number, a: number): number {
  if (a < 1) return gamma(r, a + 1) * Math.pow(1 - r(), 1 / a);
  const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) { let x: number, v: number; do { x = gauss(r); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = 1 - r(); if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v; }
}
export const betaSample = (r: () => number, a: number, b: number) => { const x = gamma(r, a), y = gamma(r, b); return x / (x + y); };

/** the n-th pull of arm a always pays stream[a][n-1]: every policy meets the same luck */
export function streams(seed: number, T: number): number[][] {
  return MEANS.map((m, a) => { const r = rng(seed * 7919 + a * 104729 + 13); return Array.from({ length: T }, () => (r() < m ? 1 : 0)); });
}
export type Policy = { kind: 'greedy' } | { kind: 'eps'; eps: number } | { kind: 'ucb'; c: number } | { kind: 'ts' };
export type Tr = { t: number; a: number; r: number; Qb: number[]; nb: number[]; Q: number[]; n: number[]; score?: number[]; u?: number; v?: number; explore?: boolean; ab?: [number, number][]; abAfter?: [number, number][]; samp?: number[]; init?: boolean };
const argmax = (v: number[]) => v.reduce((bi, x, i) => (x > v[bi] ? i : bi), 0);

export function play(p: Policy, seed: number, T: number, record = false, pseed = seed): { acts: number[]; rew: number[]; trace: Tr[] } {
  const S = streams(seed, T), pr = rng(pseed * 31 + 7);
  const Q = [0, 0, 0], n = [0, 0, 0], ab: [number, number][] = [[1, 1], [1, 1], [1, 1]];
  const acts: number[] = [], rew: number[] = [], trace: Tr[] = [];
  for (let t = 1; t <= T; t++) {
    const Qb = [...Q], nb = [...n], abb = ab.map((x) => [...x] as [number, number]);
    let a: number, score: number[] | undefined, u: number | undefined, v: number | undefined, explore: boolean | undefined, samp: number[] | undefined, init = false;
    if (p.kind === 'ts') { samp = ab.map(([x, y]) => betaSample(pr, x, y)); a = argmax(samp); }
    else if (t <= K) { a = t - 1; init = true; }
    else if (p.kind === 'greedy') a = argmax(Q);
    else if (p.kind === 'eps') { u = pr(); v = pr(); explore = u < p.eps; a = explore ? Math.floor(v * K) : argmax(Q); }
    else { score = Q.map((q, i) => q + p.c * Math.sqrt(Math.log(t) / n[i])); a = argmax(score); }
    const r = S[a][n[a]]; n[a]++; Q[a] += (r - Q[a]) / n[a]; ab[a][0] += r; ab[a][1] += 1 - r;
    acts.push(a); rew.push(r);
    if (record) trace.push({ t, a, r, Qb, nb, Q: [...Q], n: [...n], score, u, v, explore, samp, init, ab: abb, abAfter: ab.map((x) => [...x] as [number, number]) });
  }
  return { acts, rew, trace };
}
/** cumulative pseudo-regret: sum of (mu* - mu of the arm pulled) */
export const cumRegret = (acts: number[]) => { let s = 0; return acts.map((a) => (s += MU_STAR - MEANS[a])); };

/* ---------- non-stationary world: at SWAP the best and worst arms trade places ---------- */
export const SWAP = 500;
export const meansAt = (t: number) => (t <= SWAP ? MEANS : [MEANS[2], MEANS[1], MEANS[0]]);
/** epsilon-greedy (eps = 0.1) whose estimate moves by 1/n (alpha = 0) or by a constant step alpha; returns cumulative pseudo-regret against the best arm of the moment */
export function driftPlay(alpha: number, seed: number, T: number): number[] {
  const r = rng(seed * 977 + 3), Q = [0, 0, 0], n = [0, 0, 0]; let s = 0; const out: number[] = [];
  for (let t = 1; t <= T; t++) {
    const m = meansAt(t), u = r(), v = r(), w = r();
    const a = t <= K ? t - 1 : u < 0.1 ? Math.floor(v * K) : argmax(Q);
    const rw = w < m[a] ? 1 : 0; n[a]++; Q[a] += (alpha > 0 ? alpha : 1 / n[a]) * (rw - Q[a]);
    s += Math.max(...m) - m[a]; out.push(s);
  }
  return out;
}
