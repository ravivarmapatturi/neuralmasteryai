// Generates src/lessons/three/learn/eflRuns.json (the seeded feedback-loop runs and the IPS estimator study). Run: node scripts/gen-efl-runs.ts
import { writeFileSync } from 'node:fs';
import { play, draw, estimate, CLIP, TRUE3, P_NEW, M, ROUNDS, type Pol } from '../src/lessons/three/learn/eflSim.ts';

const N = 200, SEED0 = 3000, CKS = [0, 4, 9, 14, 19, 29, 39, 49, 59, 69, 79, 89, 99];
const rd = (v: number, d = 4) => Number(v.toFixed(d));
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const out: Record<string, unknown> = { N, rounds: ROUNDS, M, ck: CKS.map((c) => c + 1) };
const pol: Record<string, unknown> = {};
for (const p of ['pop', 'ctr', 'slot', 'ctrslot'] as Pol[]) {
  const rs = Array.from({ length: N }, (_, i) => play(p, SEED0 + i));
  const at = (f: (r: (typeof rs)[number]) => number[]) => CKS.map((c) => rd(mean(rs.map((r) => f(r)[c]))));
  pol[p] = {
    gini: at((r) => r.gini), shareBest: at((r) => r.shareBest), bestInTop: at((r) => r.bestInTop), ctr: at((r) => r.ctr),
    cov: rd(mean(rs.map((r) => r.cov)), 2), covAll: rs.filter((r) => r.cov === M).length / N,
    ctrLast20: rd(mean(rs.map((r) => mean(r.ctr.slice(-20))))), ctrFirst10: rd(mean(rs.map((r) => mean(r.ctr.slice(0, 10))))), ctrAll: rd(mean(rs.map((r) => mean(r.ctr)))),
    bestEverTop: rs.filter((r) => r.bestInTop.some((v) => v === 1)).length / N, bestFinalTop: rs.filter((r) => r.bestInTop[ROUNDS - 1] === 1).length / N,
    share5: rd(mean(rs.map((r) => { const s = [...r.finalImp].sort((a, b) => b - a); const tot = s.reduce((x, y) => x + y, 0); return (s[0] + s[1] + s[2] + s[3] + s[4]) / tot; }))),
  };
}
out.pol = pol;
const truth = P_NEW.reduce((s, p, a) => s + p * TRUE3[a], 0), L = 500;
const study: Record<string, unknown> = { truth, logs: L };
for (const n of [20, 200]) {
  const ests = Array.from({ length: L }, (_, i) => estimate(draw(n, 9000 + i), CLIP));
  const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
  const one = (k: 'ips' | 'clipped' | 'snips') => { const v = ests.map((e) => e[k]); return { mean: rd(mean(v)), sd: rd(sd(v)), rmse: rd(Math.sqrt(mean(v.map((x) => (x - truth) ** 2)))), min: rd(Math.min(...v)), max: rd(Math.max(...v)) }; };
  study[`n${n}`] = { ips: one('ips'), clipped: one('clipped'), snips: one('snips') };
}
out.study = study;
writeFileSync(new URL('../src/lessons/three/learn/eflRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify(out, null, 1).slice(0, 4000));
