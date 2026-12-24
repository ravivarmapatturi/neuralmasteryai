// Generates src/lessons/three/learn/rgtRuns.json (seeded toy comparison: plain top-k, a 2-hop and a 3-hop graph walk, an iterative re-query loop). Run: node scripts/gen-rgt-runs.ts
import { writeFileSync } from 'node:fs';
import { METHODS, runWorld, NCO, NCI, NCY, QPC, K_PLAIN, TOPN, LMAX, MISS, CHK_ERR, PROMPT, RETR_S, CALL_S, type Agg, type Kind, type MethodId } from '../src/lessons/three/learn/rgtSim.ts';

const SEEDS = 10, KINDS: Kind[] = ['S1', 'M2', 'M3'];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 4) => Number(v.toFixed(d));
const runs = Array.from({ length: SEEDS }, (_, i) => runWorld(i + 1));
const agg = (m: MethodId, k: Kind) => {
  const f = (key: keyof Agg) => runs.map((r) => r.out[m][k][key]);
  return { acc: rd(mean(f('acc'))), sd: rd(sd(f('acc'))), docs: rd(mean(f('docs')), 2), calls: rd(mean(f('calls')), 2), tokens: rd(mean(f('tokens')), 1), latency: rd(mean(f('latency')), 2) };
};
const res = Object.fromEntries(METHODS.map((m) => [m, Object.fromEntries(KINDS.map((k) => [k, agg(m, k)]))]));
const sweep = [1, 2, 3, 4].map((L) => {
  const rs = Array.from({ length: SEEDS }, (_, i) => runWorld(i + 1, L));
  return { L, ...Object.fromEntries(KINDS.map((k) => [k, { acc: rd(mean(rs.map((r) => r.out.loop[k].acc))), tokens: rd(mean(rs.map((r) => r.out.loop[k].tokens)), 1), latency: rd(mean(rs.map((r) => r.out.loop[k].latency)), 2) }])) };
});
const out = { seeds: SEEDS, nco: NCO, nci: NCI, ncy: NCY, qpc: QPC, kPlain: K_PLAIN, topn: TOPN, lmax: LMAX, miss: MISS, chkErr: CHK_ERR, prompt: PROMPT, retrS: RETR_S, callS: CALL_S,
  res, rounds: KINDS.map((_, j) => rd(mean(runs.map((r) => r.rounds[j])), 2)), edgesMissed: rd(mean(runs.map((r) => r.edgesMissed)), 1), sweep };
writeFileSync(new URL('../src/lessons/three/learn/rgtRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify(out, null, 0));
