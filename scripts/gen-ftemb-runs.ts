// Generates src/lessons/three/learn/ftembRuns.json (seeded forgetting-guard runs, memorisation gap, BM25 baseline on the tiny text world). Run: node scripts/gen-ftemb-runs.ts
import { writeFileSync } from 'node:fs';
import { makeData, evalRet, train, initE, baseModel, tune, trainRecall, bm25Recall1, RECIPES, EPOCHS, EPOCH_STEPS, all, gen, dom } from '../src/lessons/three/learn/ftembSim.ts';

const SEEDS = 10, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 4) => Number(v.toFixed(d));
const ms = (a: number[]) => ({ m: rd(mean(a)), sd: rd(sd(a)) });
const curve: Record<string, { dom: number[][]; gen: number[][] }> = Object.fromEntries(RECIPES.map((r) => [r.id, { dom: [], gen: [] }]));
const memo: Record<string, { trainDom: number[]; testDom: number[] }> = Object.fromEntries(RECIPES.map((r) => [r.id, { trainDom: [], testDom: [] }]));
const bm = { all: [] as number[], dom: [] as number[], gen: [] as number[] }, base = { dom: [] as number[], gen: [] as number[], all: [] as number[] }, ft = { dom: [] as number[], all: [] as number[] }, scratch: number[] = [];
for (let s = 1; s <= SEEDS; s++) {
  const data = makeData(s), E0 = baseModel(data, s);
  base.dom.push(evalRet(E0, data, dom, all).r1); base.gen.push(evalRet(E0, data, gen, all).r1); base.all.push(evalRet(E0, data, all, all).r1);
  bm.all.push(bm25Recall1(data, all, all)); bm.dom.push(bm25Recall1(data, dom, all)); bm.gen.push(bm25Recall1(data, gen, all));
  for (const r of RECIPES) {
    const d: number[] = [evalRet(E0, data, dom, all).r1], g: number[] = [evalRet(E0, data, gen, all).r1];
    for (let e = 1; e <= EPOCHS; e++) { const E = tune(data, E0, s, r, e); d.push(evalRet(E, data, dom, all).r1); g.push(evalRet(E, data, gen, all).r1); if (e === EPOCHS) { memo[r.id].trainDom.push(trainRecall(E, data, dom, all)); memo[r.id].testDom.push(d[e]); if (r.id === 'coolmix') { ft.dom.push(d[e]); ft.all.push(evalRet(E, data, all, all).r1); } } }
    curve[r.id].dom.push(d); curve[r.id].gen.push(g);
  }
  scratch.push(evalRet(train(data, { arm: 'random', seed: s }), data, all, all).r1);
  void initE;
  console.log('seed', s);
}
const col = (rows: number[][]) => Array.from({ length: EPOCHS + 1 }, (_, e) => ms(rows.map((r) => r[e])));
const out = {
  seeds: SEEDS, epochs: EPOCHS, epochSteps: EPOCH_STEPS,
  recipes: RECIPES.map((r) => ({ ...r, dom: col(curve[r.id].dom), gen: col(curve[r.id].gen), trainDom: ms(memo[r.id].trainDom), testDom: ms(memo[r.id].testDom) })),
  bm25: { all: ms(bm.all), dom: ms(bm.dom), gen: ms(bm.gen) },
  base: { dom: ms(base.dom), gen: ms(base.gen), all: ms(base.all) },
  ftAll: ms(ft.all), scratchAll: ms(scratch),
};
writeFileSync(new URL('../src/lessons/three/learn/ftembRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify(out.recipes.map((r) => ({ id: r.id, dom: r.dom.map((x) => x.m), gen: r.gen.map((x) => x.m), trainDom: r.trainDom.m, testDom: r.testDom.m })), null, 0));
console.log(JSON.stringify({ bm25: out.bm25, base: out.base, ftAll: out.ftAll, scratch: out.scratchAll }));
