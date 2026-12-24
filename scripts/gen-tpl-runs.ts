// Generates src/lessons/three/learn/tplRuns.json (a small network through five training stages on three probe tasks, 8 seeded worlds). Run: node scripts/gen-tpl-runs.ts
import { writeFileSync } from 'node:fs';
import { world, pipeline, acc, right, dist, PROBES, N_TEST, LEAK, D, type World } from '../src/lessons/three/learn/tplSim.ts';

const SEEDS = 8, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 5) => Number(v.toFixed(d));
const ms = (a: number[]) => ({ m: rd(mean(a)), sd: rd(sd(a)) });
const seeds = Array.from({ length: SEEDS }, (_, s) => 100 + s);
const runs = seeds.map((s) => { const w = world(s); return { w, plain: pipeline(w), mix: pipeline(w, false, true), leak: pipeline(w, true) }; });
// nets 0..4 are the five stages; the mixed-prompt RL variant is net 5
const scores = (w: World, nets: ReturnType<typeof pipeline>['nets']) => nets.map((n) => PROBES.map((k) => acc(n, w.test[k])));
const stage = runs.map((r) => [...scores(r.w, r.plain.nets), ...scores(r.w, [r.mix.nets[4]])]);
const out: Record<string, unknown> = { seeds: SEEDS, nTest: N_TEST, leak: LEAK };
out.stage = Array.from({ length: 6 }, (_, i) => PROBES.map((_, j) => ms(stage.map((s) => s[i][j]))));
// differences of a candidate against the preference checkpoint (net 3), over the 8 worlds
out.diffRl = PROBES.map((_, j) => ms(stage.map((s) => s[4][j] - s[3][j])));
out.diffMix = PROBES.map((_, j) => ms(stage.map((s) => s[5][j] - s[3][j])));
// one world in full: right counts and paired counts (before right, after wrong = lost; before wrong, after right = won)
{
  const r = runs[0], nets = [...r.plain.nets, r.mix.nets[4]];
  const rt = nets.map((n) => PROBES.map((k) => right(n, r.w.test[k])));
  out.w100 = { right: rt.map((x) => x.map((v) => v.reduce((a, b) => a + b, 0))) };
  const pair = (i: number, j: number) => PROBES.map((_, k) => { let lost = 0, won = 0; for (let t = 0; t < N_TEST; t++) { if (rt[i][k][t] && !rt[j][k][t]) lost++; if (!rt[i][k][t] && rt[j][k][t]) won++; } return { lost, won }; });
  out.pairs = { step: [pair(0, 1), pair(1, 2), pair(2, 3), pair(3, 4)], rl: pair(3, 4), mix: pair(3, 5), pre: pair(0, 4) };
}
// contamination: probe-C items copied (with tiny noise) into the RL prompts
const cont = runs.map((r) => {
  const idx = r.leak.leakIdx, clean = Array.from({ length: N_TEST }, (_, i) => i).filter((i) => !idx.includes(i));
  const t = r.w.test.C, on = (n: typeof r.leak.nets[0], ids: number[]) => acc(n, ids.map((i) => t[i]));
  const near = (i: number) => Math.min(...r.leak.rlX.map((x) => dist(x, t[i].x)));
  const dl = idx.map(near), dc = clean.map(near);
  return { all: on(r.leak.nets[4], [...Array(N_TEST).keys()]), leaked: on(r.leak.nets[4], idx), clean: on(r.leak.nets[4], clean), cleanRunLeaked: on(r.plain.nets[4], idx), cleanRunAll: acc(r.plain.nets[4], t), maxLeak: Math.max(...dl), minClean: Math.min(...dc), flagged: dc.concat(dl).filter((d) => d < 0.5).length };
});
out.cont = Object.fromEntries((['all', 'leaked', 'clean', 'cleanRunLeaked', 'cleanRunAll'] as const).map((k) => [k, ms(cont.map((c) => c[k]))]));
out.contDist = { maxLeak: rd(Math.max(...cont.map((c) => c.maxLeak))), minClean: rd(Math.min(...cont.map((c) => c.minClean))), flagged: cont.map((c) => c.flagged) };
out.dim = D;
writeFileSync(new URL('../src/lessons/three/learn/tplRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify(out, null, 0));
