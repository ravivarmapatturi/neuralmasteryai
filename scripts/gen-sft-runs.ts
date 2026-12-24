// Generates src/lessons/three/learn/sftRuns.json (seeded tiny supervised fine-tuning worlds: learning-rate, data-size, noise and replay sweeps, a win-rate comparison). Run: node scripts/gen-sft-runs.ts
import { writeFileSync } from 'node:fs';
import { rng } from '../src/lessons/three/learn/bandSim.ts';
import { world, makeData, train, modelP, sampleTok, probSft, pSft, pBase, EPOCHS, V, D, BATCH, N_VAL, DEFAULT_LR } from '../src/lessons/three/learn/sftSim.ts';

const SEEDS = 10, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 5) => Number(v.toFixed(d));
const worlds = Array.from({ length: SEEDS }, (_, s) => world(100 + s));
type Cfg = { n: number; noise?: number; replay?: number; lr?: number; epochs?: number };
const go = (c: Cfg) => worlds.map((w, s) => train(w, makeData(w, c.n, 200 + s, c.noise ?? 0, c.replay ?? 0), { lr: c.lr ?? DEFAULT_LR, seed: s, epochs: c.epochs ?? EPOCHS }));
const stat = (c: Cfg) => {
  const rs = go(c), E = rs[0].curve.epoch.length;
  const at = (k: 'tr' | 'val' | 'base') => Array.from({ length: E }, (_, j) => rd(mean(rs.map((r) => r.curve[k][j]))));
  const val = at('val'), base = at('base'), tr = at('tr'), best = val.indexOf(Math.min(...val));
  const perBest = rs.map((r) => r.curve.val.indexOf(Math.min(...r.curve.val)));
  return { n: c.n, rows: c.n + (c.replay ?? 0), epoch: rs[0].curve.epoch, tr, val, base, best, bestVal: val[best], bestBase: base[best], finVal: val[E - 1], finValSd: rd(sd(rs.map((r) => r.curve.val[E - 1]))), finBase: base[E - 1], finTr: tr[E - 1],
    perBest, bestValSd: rd(sd(rs.map((r) => Math.min(...r.curve.val)))) };
};
const ent = (p: number[]) => -p.reduce((s, a) => s + a * Math.log(a), 0);
const out: Record<string, unknown> = { floor: { sft: rd(mean(worlds.map((w) => mean(w.xVal.map((x) => ent(pSft(w, x))))))), base: rd(mean(worlds.map((w) => mean(w.xBase.map((x) => ent(pBase(w, x))))))) }, seeds: SEEDS, epochs: EPOCHS, V, D, batch: BATCH, nVal: N_VAL, lr: DEFAULT_LR };
out.main = stat({ n: 48 });
out.lrs = [0.001, 0.003, 0.01, 0.03, 0.1].map((lr) => ({ lr, ...stat({ n: 48, lr }) }));
out.sizes = [12, 24, 48, 96, 192, 384].map((n) => stat({ n }));
out.quality = { clean48: stat({ n: 48 }), clean192: stat({ n: 192 }), noisy48: stat({ n: 48, noise: 0.4 }), noisy192: stat({ n: 192, noise: 0.4 }) };
// replay: the same 48 optimiser steps for every mix (rows per epoch differ, so the epochs differ)
out.replay = [0, 16, 48, 144].map((m) => { const rows = 48 + m, ep = Math.round((48 * BATCH) / rows); return { m, epochs: ep, ...stat({ n: 48, replay: m, epochs: ep }) }; });
// win rates: 200 held-out contexts of the first world; and all ten worlds pooled (2000)
{
  const EARLY = 6, rs = worlds.map((w, s) => train(w, makeData(w, 48, 200 + s), { seed: s })), big = worlds.map((w, s) => train(w, makeData(w, 384, 200 + s), { seed: s }));
  const judge = (w: (typeof worlds)[0], A: number[][], B: number[][], n: number) => {
    const res: ('W' | 'T' | 'L')[] = [], r = rng(w.seed * 31 + 5);
    for (let i = 0; i < n; i++) { const x = w.xVal[i], a = sampleTok(modelP(A, x), r()), b = sampleTok(modelP(B, x), r()); res.push(a === b ? 'T' : probSft(w, x, a) > probSft(w, x, b) ? 'W' : 'L'); }
    return res;
  };
  const tally = (r: string[]) => ({ win: r.filter((v) => v === 'W').length, tie: r.filter((v) => v === 'T').length, loss: r.filter((v) => v === 'L').length });
  const pairs: Record<string, [number, number, typeof rs]> = { tunedVsBase: [EARLY, 0, rs], overVsTuned: [EPOCHS, EARLY, rs], overVsBase: [EPOCHS, 0, rs], bigVsBase: [EARLY, 0, big] };
  const o: Record<string, unknown> = { early: EARLY };
  for (const [k, [a, b, rs]] of Object.entries(pairs)) {
    const first = judge(worlds[0], rs[0].W_at[a], rs[0].W_at[b], 200);
    const pooled = worlds.flatMap((w, s) => judge(w, rs[s].W_at[a], rs[s].W_at[b], 200));
    o[k] = { first: tally(first), pooled: tally(pooled), ex20: first.slice(0, 20).join('') };
  }
  out.win = o;
}
writeFileSync(new URL('../src/lessons/three/learn/sftRuns.json', import.meta.url), JSON.stringify(out));
const m = out.main as any;
console.log('main best', m.bestVal, '@', m.best, 'final', m.finVal, '±', m.finValSd, 'base0', m.base[0], 'baseFin', m.finBase, 'perBest', m.perBest.join(','));
for (const l of out.lrs as any[]) console.log('lr', l.lr, 'best', l.bestVal, '@', l.best, 'fin', l.finVal, 'finBase', l.finBase);
for (const s of out.sizes as any[]) console.log('n', s.n, 'best', s.bestVal, '@', s.best, 'fin', s.finVal, 'finBase', s.finBase);
for (const [k, s] of Object.entries(out.quality as any)) console.log(k, 'best', (s as any).bestVal, '@', (s as any).best, 'fin', (s as any).finVal);
for (const r of out.replay as any[]) console.log('replay', r.m, 'ep', r.epochs, 'val', r.finVal, 'base', r.finBase, 'tr', r.finTr);
console.log(JSON.stringify(out.win));
