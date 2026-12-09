/** Pure models for the observability companion: denominators, latency distributions, trace sampling. */
import { sd2Rng } from './Sd2Util';

export const GOOD = 980, BAD = 20;
export const successRatio = (includeFailures: boolean) => GOOD / (includeFailures ? GOOD + BAD : GOOD);

/** Teaching population: 900 fast, 80 slow, 20 failed attempts that timed out at 1,000 ms (the last 20). */
export const LATENCIES = [...Array(900).fill(10), ...Array(80).fill(200), ...Array(20).fill(1000)] as number[];
export function quantile(xs: number[], q: number) { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)]; }
export function latencyStats(includeFailures: boolean) {
  const xs = includeFailures ? LATENCIES : LATENCIES.slice(0, GOOD);
  return { n: xs.length, mean: xs.reduce((a, b) => a + b, 0) / xs.length, p50: quantile(xs, 0.5), p99: quantile(xs, 0.99) };
}
/** Two instances with very different traffic: averaging their p99s is not the fleet p99. */
export const INST_A = [...Array(990).fill(10), ...Array(10).fill(50)] as number[];
export const INST_B = [...Array(50).fill(10), ...Array(50).fill(800)] as number[];
export function fleetP99() {
  const a = quantile(INST_A, 0.99), b = quantile(INST_B, 0.99);
  return { a, b, averaged: (a + b) / 2, merged: quantile([...INST_A, ...INST_B], 0.99) };
}

/** Probability that none of `failures` independent failed requests is kept by a head sampler with probability p. */
export const missAll = (p: number, failures = BAD) => (1 - p) ** failures;
export function sampleTrials(p: number, trials = 2000, seed = 21) {
  const r = sd2Rng(seed); let none = 0; const rows: boolean[][] = [];
  for (let k = 0; k < trials; k++) {
    const row = Array.from({ length: BAD }, () => r() < p);
    if (!row.some(Boolean)) none++;
    if (k < 10) rows.push(row);
  }
  return { empiricalNone: none / trials, rows };
}
