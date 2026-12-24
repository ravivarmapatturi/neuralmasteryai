// Generates src/lessons/three/learn/loraRuns.json (seeded tiny fine-tuning runs: full, head-only, LoRA at several ranks and learning rates). Run: node scripts/gen-lora-runs.ts
import { writeFileSync } from 'node:fs';
import { world, run, trainable, predict, STEPS, D, K, type Method } from '../src/lessons/three/learn/loraSim.ts';

const SEEDS = 10, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 5) => Number(v.toFixed(d));
const worlds = Array.from({ length: SEEDS }, (_, s) => world(100 + s));
const stat = (m: Method) => {
  const rs = worlds.map((w, s) => run(w, m, 500 + s).curve);
  const at = (k: 'tr' | 'teB' | 'teA') => rs[0].step.map((_, j) => rd(mean(rs.map((c) => c[k][j]))));
  const fin = (k: 'tr' | 'teB' | 'teA') => rs.map((c) => c[k][c[k].length - 1]);
  return { params: trainable(m), step: rs[0].step, tr: at('tr'), teB: at('teB'), teA: at('teA'), finB: rd(mean(fin('teB'))), finBsd: rd(sd(fin('teB'))), finA: rd(mean(fin('teA'))), finAsd: rd(sd(fin('teA'))), finTr: rd(mean(fin('tr'))),
    bestB: rd(mean(rs.map((c) => Math.min(...c.teB)))), stepBestB: rd(mean(rs.map((c) => c.step[c.teB.indexOf(Math.min(...c.teB))])), 1) };
};
const out: Record<string, unknown> = { seeds: SEEDS, steps: STEPS, D, K };
const main: Record<string, unknown> = {};
for (const [k, m] of Object.entries({ frozen: { kind: 'frozen' }, head: { kind: 'head' }, full: { kind: 'full' }, r1: { kind: 'lora', r: 1 }, r2: { kind: 'lora', r: 2 }, r4: { kind: 'lora', r: 4 }, r8: { kind: 'lora', r: 8 } } as Record<string, Method>)) main[k] = stat(m);
out.main = main;
const lrs = [0.001, 0.003, 0.01, 0.03, 0.1, 0.3];
out.lr = lrs.map((lr) => { const s = stat({ kind: 'lora', r: 2, lr }); return { lr, finB: s.finB, finA: s.finA, finTr: s.finTr, bestB: s.bestB, teB: s.teB }; });
// four test rows of the first seeded world: what each model predicts, against the task-B and task-A answers
{
  const w = worlds[0], rows = [0, 1, 2, 3], pr = (m: Method) => { const r = run(w, m, 500); return predict(r.Wf, r.w2f, rows.map((i) => w.xTe[i])).map((v) => rd(v)); };
  out.ex = { rows, yB: rows.map((i) => rd(w.yTeB[i])), yA: rows.map((i) => rd(w.yTeA[i])), frozen: pr({ kind: 'frozen' }), full: pr({ kind: 'full' }), r2: pr({ kind: 'lora', r: 2 }), head: pr({ kind: 'head' }) };
}
writeFileSync(new URL('../src/lessons/three/learn/loraRuns.json', import.meta.url), JSON.stringify(out));
const m = out.main as Record<string, any>;
for (const k of Object.keys(m)) console.log(k, m[k].params, 'tr', m[k].finTr.toFixed(4), 'B', m[k].finB.toFixed(4), '±', m[k].finBsd.toFixed(4), 'A', m[k].finA.toFixed(4), 'bestB', m[k].bestB.toFixed(4), '@', m[k].stepBestB);
for (const l of out.lr as any[]) console.log('lr', l.lr, 'B', l.finB.toFixed(4), 'A', l.finA.toFixed(4), 'tr', l.finTr.toFixed(4), 'best', l.bestB.toFixed(4));
