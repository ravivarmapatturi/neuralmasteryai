// Generates src/lessons/three/learn/rlhfRuns.json (seeded toy RLHF worlds over eight answer styles). Run: node scripts/gen-rlhf-runs.ts
import { writeFileSync } from 'node:fs';
import { run, MAIN_CFG, ITERS, EVERY, NS, type Cfg, type Run } from '../src/lessons/three/learn/rlhfSim.ts';

const SEEDS = 20, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 5) => Number(v.toFixed(d));
function stat(cfg: Cfg) {
  const rs: Run[] = Array.from({ length: SEEDS }, (_, s) => run(cfg, 100 + s));
  const n = rs[0].curve.length;
  const avg = (f: (c: Run['curve'][number]) => number) => Array.from({ length: n }, (_, j) => rd(mean(rs.map((r) => f(r.curve[j])))));
  const fin = (f: (c: Run['curve'][number]) => number) => rs.map((r) => f(r.curve[n - 1]));
  const tq = avg((c) => c.tq), bi = tq.indexOf(Math.max(...tq));
  return {
    it: rs[0].curve.map((c) => c.it), proxy: avg((c) => c.proxy), kl: avg((c) => c.kl), tq,
    pi: Array.from({ length: NS }, (_, s) => avg((c) => c.pi[s])),
    peak: bi,
    fin: { tq: rd(mean(fin((c) => c.tq))), tqSd: rd(sd(fin((c) => c.tq))), kl: rd(mean(fin((c) => c.kl))), proxy: rd(mean(fin((c) => c.proxy))) },
    clip: rd(mean(rs.map((r) => mean(r.clip)))),
  };
}
const out: Record<string, unknown> = { seeds: SEEDS, iters: ITERS, every: EVERY };
out.main = stat(MAIN_CFG);
out.betas = [0, 0.05, 0.3, 1, 3].map((beta) => ({ beta, ...stat({ ...MAIN_CFG, beta }) }));
out.ns = [20, 60, 200, 1000].map((n) => ({ n, ...stat({ ...MAIN_CFG, n }) }));
out.ens = [0, 1, 2].map((kappa) => ({ kappa, ...stat({ ...MAIN_CFG, m: 5, kappa }) }));
writeFileSync(new URL('../src/lessons/three/learn/rlhfRuns.json', import.meta.url), JSON.stringify(out));
const m = out.main as ReturnType<typeof stat>;
console.log('main', m.fin, 'peak idx', m.peak, 'it', m.it[m.peak], 'tq', m.tq[m.peak], 'kl', m.kl[m.peak], 'clip', m.clip);
for (const k of ['betas', 'ns', 'ens'] as const) for (const b of out[k] as (ReturnType<typeof stat> & Record<string, number>)[]) console.log(k, b.beta ?? b.n ?? b.kappa, 'peak', b.tq[b.peak], 'at kl', b.kl[b.peak], 'fin', b.fin);
