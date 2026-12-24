// Generates src/lessons/three/learn/rraRuns.json (seeded recall@10 against work for a flat scan, an IVF index and a small HNSW graph). Run: node scripts/gen-rra-runs.ts
import { writeFileSync } from 'node:fs';
import { N, DIM, CL, SIGMA, Q_PER_WORLD, TOPK, NLIST, KM_ITERS, HM, HM0, HEFC, NPROBES, EFS, runWorld } from '../src/lessons/three/learn/rraSim.ts';

const SEEDS = 10, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 4) => Number(v.toFixed(d));
const runs = Array.from({ length: SEEDS }, (_, i) => runWorld(i + 1));
const agg = (key: 'ivf' | 'hnsw', n: number) => Array.from({ length: n }, (_, j) => ({ rec: rd(mean(runs.map((r) => r[key][j].rec))), sd: rd(sd(runs.map((r) => r[key][j].rec))), work: rd(mean(runs.map((r) => r[key][j].work)), 1) }));
const out = { seeds: SEEDS, N, dim: DIM, clusters: CL, sigma: SIGMA, q: Q_PER_WORLD, topk: TOPK, nlist: NLIST, kmIters: KM_ITERS, m: HM, m0: HM0, efc: HEFC, nprobes: NPROBES, efs: EFS,
  ivf: agg('ivf', NPROBES.length), hnsw: agg('hnsw', EFS.length), maxLevel: runs.map((r) => r.maxLevel), listMin: Math.min(...runs.map((r) => r.listMin)), listMax: Math.max(...runs.map((r) => r.listMax)), layer0Edges: rd(mean(runs.map((r) => r.layer0Edges)), 0) };
writeFileSync(new URL('../src/lessons/three/learn/rraRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify({ ivf: out.ivf.map((x) => [x.rec, x.sd, x.work]), hnsw: out.hnsw.map((x) => [x.rec, x.sd, x.work]), ml: out.maxLevel, l: [out.listMin, out.listMax], e: out.layer0Edges }));
