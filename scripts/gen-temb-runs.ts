// Generates src/lessons/three/learn/tembRuns.json (seeded tiny text-embedding worlds: random vs mined hard negatives, Matryoshka truncation, domain fine-tuning, quantisation). Run: node scripts/gen-temb-runs.ts
import { writeFileSync } from 'node:fs';
import { makeData, train, evalRet, initE, embed, dotp, C, S, GEN_T, D, B, STEPS, WARM, TAU, LR, L, V, T, N_TR, N_TEST_Q, type Arm } from '../src/lessons/three/learn/tembSim.ts';

const SEEDS = 10, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 4) => Number(v.toFixed(d));
const all = Array.from({ length: C }, (_, i) => i), gen = all.filter((c) => Math.floor(c / S) < GEN_T), dom = all.filter((c) => Math.floor(c / S) >= GEN_T);
const ms = (a: number[]) => ({ m: rd(mean(a)), sd: rd(sd(a)) });
const ARMS: Arm[] = ['random', 'naive', 'margin', 'oracle'];
const arms: Record<string, { r1: number[]; r5: number[]; mrr: number[]; fn: number[] }> = Object.fromEntries(ARMS.map((a) => [a, { r1: [], r5: [], mrr: [], fn: [] }]));
const init: number[] = [], mrlDims = [2, 4, 8, 16], plain: number[][] = [], mrl: number[][] = [], quant: Record<string, number[]> = { fp: [], int8: [], bin: [] };
let ex: unknown = null;
const dom0: number[] = [], dom1: number[] = [], dom2: number[] = [], gen0: number[] = [], gen1: number[] = [], gen2: number[] = [];
for (let s = 1; s <= SEEDS; s++) {
  const data = makeData(s);
  init.push(evalRet(initE(s), data, all, all).r1);
  let Er: number[][] = [];
  for (const arm of ARMS) {
    const stat = { mined: 0, fn: 0 }, E = train(data, { arm, seed: s, stat }), r = evalRet(E, data, all, all);
    arms[arm].r1.push(r.r1); arms[arm].r5.push(r.r5); arms[arm].mrr.push(r.mrr); arms[arm].fn.push(stat.mined ? stat.fn / stat.mined : 0);
    if (arm === 'random') Er = E;
  }
  const Em = train(data, { arm: 'random', seed: s, mrl: true });
  if (s === 1) {
    // one concrete query of class 15 (topic 2, sub-topic 3): its cosine with its own document, a same-topic document (class 16) and another topic's (class 40)
    const Eg2 = train(data, { arm: 'margin', seed: s }), q = data.teQ[15][0], pick = [15, 16, 40], E0 = initE(s);
    const cs = (E: number[][]) => pick.map((c) => rd(dotp(embed(E, q), embed(E, data.teD[c]))));
    const rank = (E: number[][]) => 1 + all.filter((c) => dotp(embed(E, q), embed(E, data.teD[c])) > dotp(embed(E, q), embed(E, data.teD[15]))).length;
    ex = { q, d: data.teD[15], before: cs(E0), random: cs(Er), margin: cs(Eg2), rankBefore: rank(E0), rankRandom: rank(Er), rankMargin: rank(Eg2), qDom: data.teQ[40][0] };
  }
  plain.push(mrlDims.map((d) => evalRet(Er, data, all, all, d).r1)); mrl.push(mrlDims.map((d) => evalRet(Em, data, all, all, d).r1));
  for (const q of ['fp', 'int8', 'bin'] as const) quant[q].push(evalRet(Er, data, all, all, D, q).r1);
  // domain: a general model trained on topics 0..5 only, then fine-tuned on the unseen domain (topics 6, 7)
  const Eg = train(data, { arm: 'random', seed: s, classes: gen });
  dom0.push(evalRet(Eg, data, dom, all).r1); gen0.push(evalRet(Eg, data, gen, all).r1);
  const Ed = train(data, { arm: 'random', seed: s + 50, classes: dom, E0: Eg, steps: 100, lr: 0.01 });
  dom1.push(evalRet(Ed, data, dom, all).r1); gen1.push(evalRet(Ed, data, gen, all).r1);
  const Ex = train(data, { arm: 'random', seed: s + 50, classes: dom, E0: Eg, steps: 100, lr: 0.01, mix: { classes: gen, every: 2 } });
  dom2.push(evalRet(Ex, data, dom, all).r1); gen2.push(evalRet(Ex, data, gen, all).r1);
  console.log('seed', s, 'done');
}
const out = {
  seeds: SEEDS, C, T, V, L, D, B, STEPS, WARM, TAU, LR, N_TR, N_TEST_Q, GEN_T,
  init: ms(init),
  arms: Object.fromEntries(ARMS.map((a) => [a, { r1: ms(arms[a].r1), r5: ms(arms[a].r5), mrr: ms(arms[a].mrr), fn: ms(arms[a].fn), wins: arms[a].r1.filter((v, i) => v > arms.random.r1[i]).length }])),
  mrlDims,
  plain: mrlDims.map((_, j) => ms(plain.map((r) => r[j]))), mrl: mrlDims.map((_, j) => ms(mrl.map((r) => r[j]))),
  quant: Object.fromEntries(Object.entries(quant).map(([k, v]) => [k, ms(v)])),
  ex,
  domain: { before: { dom: ms(dom0), gen: ms(gen0) }, ftDomain: { dom: ms(dom1), gen: ms(gen1) }, ftMixed: { dom: ms(dom2), gen: ms(gen2) } },
};
writeFileSync(new URL('../src/lessons/three/learn/tembRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify(out, null, 1));
