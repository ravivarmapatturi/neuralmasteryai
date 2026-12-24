// Generates src/lessons/three/learn/kdRuns.json (seeded teacher/student worlds: hard labels against distillation, sweeps of T, alpha and data size). Run: node scripts/gen-kd-runs.ts
import { writeFileSync } from 'node:fs';
import { world, train, teacherMetrics, evaluate, softmax, forward, STEPS, N_STUDENT, DIM, CLS, H_T, H_S, type Method } from '../src/lessons/three/learn/kdSim.ts';

const SEEDS = 10, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 5) => Number(v.toFixed(d));
const worlds = Array.from({ length: SEEDS }, (_, s) => world(100 + s));
const stat = (m: Method) => {
  const rs = worlds.map((w, s) => train(w, m, 500 + s));
  const f = (k: 'acc' | 'nll' | 'klO') => rs.map((r) => r.final[k]);
  const at = (k: 'tr' | 'te' | 'acc') => rs[0].curve.step.map((_, j) => rd(mean(rs.map((r) => r.curve[k][j]))));
  return { step: rs[0].curve.step, tr: at('tr'), te: at('te'), accC: at('acc'), acc: rd(mean(f('acc'))), accSd: rd(sd(f('acc'))), nll: rd(mean(f('nll'))), nllSd: rd(sd(f('nll'))), klO: rd(mean(f('klO'))), klOSd: rd(sd(f('klO'))), trainAcc: rd(mean(rs.map((r) => r.trainAcc))),
    wins: rs.filter((r, i) => r.final.nll < (hardRs[i]?.final.nll ?? Infinity)).length };
};
const hardRs = worlds.map((w, s) => train(w, { alpha: 1 }, 500 + s));
const tm = worlds.map(teacherMetrics);
const out: Record<string, unknown> = { seeds: SEEDS, steps: STEPS, nStudent: N_STUDENT, dim: DIM, cls: CLS, hT: H_T, hS: H_S };
out.teacher = { acc: rd(mean(tm.map((t) => t.acc))), nll: rd(mean(tm.map((t) => t.nll))), klO: rd(mean(tm.map((t) => t.klO))), nllSd: rd(sd(tm.map((t) => t.nll))) };
// oracle's own score (the best any model can do on sampled labels)
out.oracle = { acc: rd(mean(worlds.map((w) => w.xTe.reduce((s, _, i) => s + (w.pTe[i].indexOf(Math.max(...w.pTe[i])) === w.yTe[i] ? 1 : 0), 0) / w.xTe.length))), nll: rd(mean(worlds.map((w) => -w.xTe.reduce((s, _, i) => s + Math.log(w.pTe[i][w.yTe[i]]), 0) / w.xTe.length))) };
const main: Record<string, unknown> = {};
const MAIN: Record<string, Method> = { hard: { alpha: 1 }, kd: { T: 4, alpha: 0.3 }, soft: { T: 4, alpha: 0 }, feat: { alpha: 1, beta: 1 }, both: { T: 4, alpha: 0.3, beta: 1 } };
for (const [k, m] of Object.entries(MAIN)) main[k] = stat(m);
out.main = main; out.mainDef = MAIN;
out.tSweep = [1, 2, 4, 8, 16].map((T) => ({ T, ...stat({ T, alpha: 0.3 }), step: undefined, tr: undefined, te: undefined, accC: undefined }));
out.aSweep = [0, 0.3, 0.5, 0.7, 1].map((alpha) => ({ alpha, ...stat({ T: 4, alpha }), step: undefined, tr: undefined, te: undefined, accC: undefined }));
out.nSweep = [40, 80, 150, 300, 600].map((n) => ({ n, hard: { ...stat({ alpha: 1, n }), step: undefined, tr: undefined, te: undefined, accC: undefined }, kd: { ...stat({ T: 4, alpha: 0.3, n }), step: undefined, tr: undefined, te: undefined, accC: undefined } }));
// four test rows of world 0 for the by-hand teacher/student picture
{
  const w = worlds[0], rows = [0, 1, 2], hr = train(w, { alpha: 1 }, 500), kr = train(w, { T: 4, alpha: 0.3 }, 500);
  out.ex = { rows, y: rows.map((i) => w.yTe[i]), oracle: rows.map((i) => w.pTe[i].map((v) => rd(v))), teacher: rows.map((i) => softmax(w.tTe[i]).map((v) => rd(v))), hard: rows.map((i) => softmax(forward(hr.net, w.xTe[i]).z).map((v) => rd(v))), kd: rows.map((i) => softmax(forward(kr.net, w.xTe[i]).z).map((v) => rd(v))) };
  void evaluate;
}
writeFileSync(new URL('../src/lessons/three/learn/kdRuns.json', import.meta.url), JSON.stringify(out));
console.log('teacher', out.teacher, 'oracle', out.oracle);
for (const [k, v] of Object.entries(main) as [string, any][]) console.log(k, 'acc', v.acc, '±', v.accSd, 'nll', v.nll, '±', v.nllSd, 'klO', v.klO, 'trainAcc', v.trainAcc, 'wins', v.wins);
for (const t of out.tSweep as any[]) console.log('T', t.T, 'acc', t.acc, 'nll', t.nll, 'klO', t.klO);
for (const t of out.aSweep as any[]) console.log('alpha', t.alpha, 'acc', t.acc, 'nll', t.nll, 'klO', t.klO);
for (const t of out.nSweep as any[]) console.log('n', t.n, 'hard', t.hard.acc, t.hard.nll, 'kd', t.kd.acc, t.kd.nll);
