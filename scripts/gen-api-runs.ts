// Generates src/lessons/three/learn/apiRuns.json (seeded toy retry simulation and a seeded duplicate-side-effect count for the calling-the-LLM-API lesson; assumptions are in apiSim.ts). Run: node scripts/gen-api-runs.ts
import { writeFileSync } from 'node:fs';
import { POLICIES, RETRY, simulate, type Policy } from '../src/lessons/three/learn/apiSim.ts';
import { rng } from '../src/lessons/three/learn/bandSim.ts';

const SEEDS = 50;
const rd = (v: number, d = 4) => Number(v.toFixed(d));
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const pct = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)] : 0; };
const retry: Record<string, unknown> = {};
for (const p of POLICIES as Policy[]) {
  const rows = Array.from({ length: SEEDS }, (_, s) => simulate(p, s + 1));
  const allLat = rows.flatMap((r) => r.latency);
  retry[p] = {
    success: rd(mean(rows.map((r) => r.done.length / RETRY.clients))),
    worstSuccess: rd(Math.min(...rows.map((r) => r.done.length / RETRY.clients))),
    meanLat: rd(mean(allLat), 2), medLat: rd(pct(allLat, 0.5), 2), p95Lat: rd(pct(allLat, 0.95), 2),
    sent: rd(mean(rows.map((r) => r.sent)), 1), rejected: rd(mean(rows.map((r) => r.rejected)), 1),
    busiest: rd(mean(rows.map((r) => Math.max(0, ...r.perSecond.slice(1)))), 1), seconds: rd(mean(rows.map((r) => Math.max(...r.latency))), 1),
  };
}
const S1 = Object.fromEntries((POLICIES as Policy[]).map((p) => [p, simulate(p, 1)])) as Record<Policy, ReturnType<typeof simulate>>;
/* one client to follow by hand: the first one that needs at least four tries under full jitter in seed 1 */
const pick = S1.jitter.trace.findIndex((t) => t.length >= 4);
const one = (p: Policy) => ({ perSecond: S1[p].perSecond.slice(0, 40), trace: S1[p].trace[pick], ok: S1[p].done.length });
const out = { n: RETRY.clients, seeds: SEEDS, pick, retry, seed1: Object.fromEntries((POLICIES as Policy[]).map((p) => [p, one(p)])) } as Record<string, unknown>;
/* duplicate side effects: 10,000 refund calls; each times out with chance 0.01 (assumed); a timed-out call had already run with chance 0.6 (assumed) */
const r = rng(907);
let timeouts = 0, ran = 0;
for (let i = 0; i < 10000; i++) if (r() < 0.01) { timeouts++; if (r() < 0.6) ran++; }
out.timeout = { n: 10000, timeouts, ran };
writeFileSync(new URL('../src/lessons/three/learn/apiRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify(out.retry, null, 1), out.timeout);
