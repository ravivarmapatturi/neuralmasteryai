// Generates src/lessons/three/learn/grpoRuns.json (seeded toy GRPO worlds over five reasoning strategies). Run: node scripts/gen-grpo-runs.ts
import { writeFileSync } from 'node:fs';
import { run, MAIN_CFG, KS, STEPS, EVERY, NSTRAT, type Cfg, type Run } from '../src/lessons/three/learn/grpoSim.ts';

const SEEDS = 10, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 5) => Number(v.toFixed(d));
const windowed = (xs: number[], at: number[]) => at.map((s) => mean(xs.slice(Math.max(0, s - EVERY), Math.max(s, 1))));
function stat(cfg: Cfg) {
  const rs: Run[] = Array.from({ length: SEEDS }, (_, s) => run(cfg, 100 + s));
  const n = rs[0].curve.length, at = rs[0].curve.map((c) => c.step);
  const avg = (f: (c: Run['curve'][number]) => number) => Array.from({ length: n }, (_, j) => rd(mean(rs.map((r) => f(r.curve[j])))));
  const fin = (f: (c: Run['curve'][number]) => number) => rs.map((r) => f(r.curve[n - 1]));
  const reach = (thr: number) => rs.map((r) => { const j = r.curve.findIndex((c) => c.p1 >= thr); return j < 0 ? null : r.curve[j].step; });
  const reached = reach(0.65), got = reached.filter((v): v is number => v !== null);
  return {
    step: at, p1: avg((c) => c.p1), chk: avg((c) => c.chk), ent: avg((c) => c.ent), len: avg((c) => c.len), kl: avg((c) => c.kl),
    pk: KS.map((_, i) => avg((c) => c.pk[i])), pi: Array.from({ length: NSTRAT }, (_, s) => avg((c) => c.pi[s])), byClass: [0, 1, 2].map((k) => avg((c) => c.byClass[k])),
    zeroW: windowed(Array.from({ length: STEPS }, (_, t) => mean(rs.map((r) => r.zero[t]))), at).map((v) => rd(v)),
    rewW: windowed(Array.from({ length: STEPS }, (_, t) => mean(rs.map((r) => r.rew[t]))), at).map((v) => rd(v)),
    fin: { p1: rd(mean(fin((c) => c.p1))), p1sd: rd(sd(fin((c) => c.p1))), chk: rd(mean(fin((c) => c.chk))), ent: rd(mean(fin((c) => c.ent))), entSd: rd(sd(fin((c) => c.ent))), len: rd(mean(fin((c) => c.len)), 2), kl: rd(mean(fin((c) => c.kl))), pk: KS.map((_, i) => rd(mean(fin((c) => c.pk[i])))), pi: Array.from({ length: NSTRAT }, (_, s) => rd(mean(fin((c) => c.pi[s])))) },
    zero: rd(mean(rs.map((r) => mean(r.zero)))), clip: rd(mean(rs.map((r) => mean(r.clip)))), roll: rd(mean(rs.map((r) => mean(r.roll))), 2),
    reachN: got.length, reachStep: got.length ? rd(mean(got), 2) : null,
  };
}
const out: Record<string, unknown> = { seeds: SEEDS, steps: STEPS, every: EVERY, ks: KS };
out.main = stat(MAIN_CFG);
out.filter = stat({ ...MAIN_CFG, filter: true });
out.lenNorm = stat({ ...MAIN_CFG, lenNorm: true });
out.lenient = stat({ ...MAIN_CFG, lenient: true });
out.betas = [0, 0.05, 0.3, 1].map((beta) => ({ beta, ...stat({ ...MAIN_CFG, beta }) }));
out.lrs = [0.25, 3, 10].map((lr) => ({ lr, ...stat({ ...MAIN_CFG, lr }) }));
writeFileSync(new URL('../src/lessons/three/learn/grpoRuns.json', import.meta.url), JSON.stringify(out));
const m = out.main as ReturnType<typeof stat>;
console.log('main final', m.fin, 'zero', m.zero, 'clip', m.clip);
for (const k of ['filter', 'lenNorm', 'lenient'] as const) { const v = out[k] as ReturnType<typeof stat>; console.log(k, v.fin.p1, v.fin.chk, v.fin.len, v.fin.ent, 'zero', v.zero, 'roll', v.roll, 'reach', v.reachN, v.reachStep); }
console.log('main reach', m.reachN, m.reachStep);
for (const b of out.betas as ReturnType<typeof stat>[]) console.log('beta', (b as any).beta, b.fin.p1, b.fin.ent, b.fin.kl);
for (const b of out.lrs as ReturnType<typeof stat>[]) console.log('lr', (b as any).lr, b.fin.p1, b.fin.ent, 'clip', b.clip);
