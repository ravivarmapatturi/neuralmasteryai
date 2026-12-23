// Generates src/lessons/three/learn/bandRuns.json (every averaged run of the bandits lesson). Run: node scripts/gen-band-runs.ts
import { writeFileSync } from 'node:fs';
import { play, cumRegret, driftPlay, K, type Policy } from '../src/lessons/three/learn/bandSim.ts';

const N = 200, T = 1000, SEED0 = 1000;
const ck = [1, ...Array.from({ length: 100 }, (_, i) => (i + 1) * 10)];
const rd = (v: number, d = 3) => Number(v.toFixed(d));
const pct = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const POL: Record<string, Policy> = { greedy: { kind: 'greedy' }, eps01: { kind: 'eps', eps: 0.1 }, eps001: { kind: 'eps', eps: 0.01 }, eps03: { kind: 'eps', eps: 0.3 }, ucb: { kind: 'ucb', c: 1 }, ts: { kind: 'ts' } };
const out: Record<string, unknown> = { N, T, ck, seed0: SEED0 };
const pol: Record<string, unknown> = {};
for (const [name, p] of Object.entries(POL)) {
  const curves: number[][] = [], share = [0, 0, 0]; let stuck = 0; const pulls100 = [0, 0, 0];
  for (let i = 0; i < N; i++) {
    const { acts } = play(p, SEED0 + i, T), cr = cumRegret(acts);
    curves.push(ck.map((t) => cr[t - 1]));
    const cnt = [0, 0, 0]; for (const a of acts) cnt[a]++;
    for (let a = 0; a < K; a++) share[a] += cnt[a] / T / N;
    for (const a of acts.slice(0, 100)) pulls100[a] += 1 / N;
    if (cnt[2] / T < 0.1) stuck++;
  }
  pol[name] = {
    mean: ck.map((_, j) => rd(curves.reduce((s, c) => s + c[j], 0) / N)),
    p10: ck.map((_, j) => rd(pct(curves.map((c) => c[j]), 0.1))), p90: ck.map((_, j) => rd(pct(curves.map((c) => c[j]), 0.9))),
    runs: curves.slice(0, 5).map((c) => c.map((v) => rd(v))), share: share.map((v) => rd(v, 4)), pulls100: pulls100.map((v) => rd(v, 2)), stuck: stuck / N,
  };
}
out.pol = pol;
const drift: Record<string, number[]> = {};
for (const [name, a] of [['one_over_n', 0], ['alpha01', 0.1]] as const) {
  const curves: number[][] = [];
  for (let i = 0; i < N; i++) { const c = driftPlay(a, SEED0 + i, T); curves.push(ck.map((t) => c[t - 1])); }
  drift[name] = ck.map((_, j) => rd(curves.reduce((s, c) => s + c[j], 0) / N));
}
out.drift = drift;
writeFileSync(new URL('../src/lessons/three/learn/bandRuns.json', import.meta.url), JSON.stringify(out));
