// Generates src/lessons/three/learn/mmgRuns.json (seeded contrastive-training runs and ideal-denoiser sampling runs). Run: node scripts/gen-mmg-runs.ts
import { writeFileSync } from 'node:fs';
import { trainClip, clipAccuracy, sample, stats, K } from '../src/lessons/three/learn/mmgSim.ts';

const SEEDS = 10, N = 2000, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 4) => Number(v.toFixed(d));
const ms = (a: number[]) => ({ m: rd(mean(a)), sd: rd(sd(a)) });
const seeds = Array.from({ length: SEEDS }, (_, i) => i + 1);

const TAUS = [0.01, 0.07, 0.5, 1.0], BATCHES = [2, 4, 8, 16, 32, 48], B_TAU = 0.07, T_BATCH = 16;
const tau = TAUS.map((t) => {
  const r = seeds.map((s) => { const m = trainClip(s, T_BATCH, t); return { acc: clipAccuracy(m, s), loss: m.loss }; });
  return { tau: t, acc: ms(r.map((x) => x.acc)), loss: ms(r.map((x) => x.loss)) };
});
const batch = BATCHES.map((b) => {
  const r = seeds.map((s) => { const m = trainClip(s, b, B_TAU); return { acc: clipAccuracy(m, s), loss: m.loss }; });
  return { B: b, acc: ms(r.map((x) => x.acc)), loss: ms(r.map((x) => x.loss)) };
});
const STEPS_LIST = [1, 2, 5, 10, 50, 1000];
const steps = STEPS_LIST.map((S) => {
  const st = seeds.map((s) => stats(sample(s, S, S >= 1000 ? 400 : N, null)));
  return { S, onMode: ms(st.map((x) => x.onMode)), between: ms(st.map((x) => x.between)), absMean: ms(st.map((x) => x.absMean)) };
});
const WS = [0, 1, 2, 4, 8];
const cfg = WS.map((w) => {
  const st = seeds.map((s) => stats(sample(s, 50, N, w)));
  return { w, plus: ms(st.map((x) => x.plus)), over: ms(st.map((x) => x.over)), mean: ms(st.map((x) => x.mean)), sdPlus: ms(st.map((x) => x.sdPlus)), sd: ms(st.map((x) => x.sd)) };
});
const out = { seeds: SEEDS, K, n: N, batchSteps: 300, tau, batch, steps, cfg };
writeFileSync(new URL('../src/lessons/three/learn/mmgRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify({ tau: tau.map((x) => [x.tau, x.acc.m, x.acc.sd, x.loss.m]), batch: batch.map((x) => [x.B, x.acc.m, x.acc.sd, x.loss.m]) }));
console.log(JSON.stringify(steps.map((x) => [x.S, x.onMode.m, x.between.m, x.absMean.m])));
console.log(JSON.stringify(cfg.map((x) => [x.w, x.plus.m, x.over.m, x.mean.m, x.sdPlus.m, x.sd.m])));
