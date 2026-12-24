// Generates src/lessons/three/learn/ragRuns.json (seeded retrieval sweeps over chunk size, overlap and k). Run: node scripts/gen-rag-runs.ts
import { writeFileSync } from 'node:fs';
import { recallAt, D, F, DOC_LEN, Q_PER_WORLD } from '../src/lessons/three/learn/ragSim.ts';

const SEEDS = 10, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 4) => Number(v.toFixed(d));
const seeds = Array.from({ length: SEEDS }, (_, i) => i + 1);
const KS = [1, 2, 3, 5, 8], SIZES = [16, 32, 64, 128, 240];
const configs = [...SIZES.map((s) => ({ size: s, overlap: 0 })), ...SIZES.slice(0, 4).map((s) => ({ size: s, overlap: s / 4 }))];
const grid = configs.map((c) => {
  const runs = seeds.map((s) => recallAt(s, c.size, c.overlap, KS));
  return { ...c, chunks: runs[0].chunks, recall: KS.map((_, j) => ({ m: rd(mean(runs.map((r) => r.recall[j]))), sd: rd(sd(runs.map((r) => r.recall[j]))) })) };
});
writeFileSync(new URL('../src/lessons/three/learn/ragRuns.json', import.meta.url), JSON.stringify({ seeds: SEEDS, D, F, docLen: DOC_LEN, q: Q_PER_WORLD, ks: KS, grid }));
console.log(JSON.stringify(grid.map((g) => [g.size, g.overlap, g.chunks, ...g.recall.map((r) => `${r.m}±${r.sd}`)])));
