/**
 * Search/recommendation serving toy: Monte Carlo request latency through the pipeline (lognormal stage latencies), candidate
 * channels run sequentially vs in parallel, against a 100 ms budget; and a 4-level degradation ladder under rising load.
 */
import { msrGauss, msrQuantile, msrRng } from './MsrKit';

export type MsrStage = { name: string; med: number; sigma: number };
export const MSR_CHANNELS: MsrStage[] = [
  { name: 'ANN embeddings', med: 8, sigma: 0.35 },
  { name: 'BM25 lexical', med: 6, sigma: 0.3 },
  { name: 'graph / co-view', med: 10, sigma: 0.45 },
  { name: 'trending cache', med: 2, sigma: 0.2 },
];
export const MSR_PRE: MsrStage = { name: 'query understanding', med: 4, sigma: 0.3 };
export const MSR_POST: MsrStage[] = [
  { name: 'feature fetch', med: 9, sigma: 0.35 },
  { name: 'heavy ranker', med: 24, sigma: 0.3 },
  { name: 're-rank + rules', med: 3, sigma: 0.25 },
];
export const MSR_BUDGET = 100;
const ln = (r: () => number, s: MsrStage, load = 1) => s.med * Math.exp(s.sigma * msrGauss(r)) * load;
export type MsrMode = 'seq' | 'par';
export function msrSimulate(mode: MsrMode, n = 4000, seed = 8) {
  const r = msrRng(seed), tot: number[] = [], parts: number[][] = [];
  for (let k = 0; k < n; k++) {
    const pre = ln(r, MSR_PRE), ch = MSR_CHANNELS.map((c) => ln(r, c));
    const cand = mode === 'seq' ? ch.reduce((a, b) => a + b, 0) : Math.max(...ch);
    const post = MSR_POST.map((s) => ln(r, s));
    tot.push(pre + cand + post.reduce((a, b) => a + b, 0));
    parts.push([pre, cand, ...post]);
  }
  const p50 = msrQuantile(tot, 0.5), p99 = msrQuantile(tot, 0.99);
  const medParts = [0, 1, 2, 3, 4].map((j) => msrQuantile(parts.map((p) => p[j]), 0.5));
  const p99Parts = [0, 1, 2, 3, 4].map((j) => msrQuantile(parts.map((p) => p[j]), 0.99));
  return { tot, p50, p99, medParts, p99Parts, over: tot.filter((x) => x > MSR_BUDGET).length / n };
}
export const MSR_LAT = { seq: msrSimulate('seq'), par: msrSimulate('par') };

/** degradation ladder. Load ρ inflates every stage by 1/(1−ρ)·(1−ρ₀)/1 relative to ρ₀ = 0.5 */
export const MSR_LEVELS = [
  { name: 'L0 full pipeline', ranker: 24, channels: [0, 1, 2, 3] },
  { name: 'L1 light ranker', ranker: 7, channels: [0, 1, 2, 3] },
  { name: 'L2 drop slow channels', ranker: 7, channels: [1, 3] },
  { name: 'L3 cached popular list', ranker: 0, channels: [3] },
];
export const MSR_LOADS = [0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9];
export function msrLevelP99(level: number, rho: number, n = 2000) {
  const r = msrRng(31 + level), L = MSR_LEVELS[level], f = 0.5 / (1 - rho), tot: number[] = [];
  for (let k = 0; k < n; k++) {
    if (level === 3) { tot.push(ln(r, MSR_CHANNELS[3], f) + 1); continue; }
    const pre = ln(r, MSR_PRE, f), cand = Math.max(...L.channels.map((c) => ln(r, MSR_CHANNELS[c], f)));
    const post = ln(r, MSR_POST[0], f) + ln(r, { ...MSR_POST[1], med: L.ranker }, f) + ln(r, MSR_POST[2], f);
    tot.push(pre + cand + post);
  }
  return msrQuantile(tot, 0.99);
}
export const MSR_LADDER = MSR_LOADS.map((rho) => {
  const p99 = MSR_LEVELS.map((_, l) => msrLevelP99(l, rho));
  const pick = p99.findIndex((v) => v <= MSR_BUDGET);
  return { rho, p99, pick: pick < 0 ? 3 : pick };
});
