/** LLM eval + serving toys: binomial confidence interval vs eval size, KV-cache memory, speculative decoding acceptance. */
import { miscRng } from './MiscKit.ts';

/** 95% half-width of an accuracy estimate */
export const miscCi = (p: number, n: number) => 1.96 * Math.sqrt((p * (1 - p)) / n);

/** bytes per token = 2 (K and V) x layers x kv heads x head dim x bytes */
export const miscKvBytes = (tokens: number, layers = 32, kvHeads = 8, headDim = 128, bytes = 2) => 2 * layers * kvHeads * headDim * tokens * bytes;
export const MISC_GIB = 1024 ** 3;
export const miscFit = (ctx: number, freeGB = 64) => Math.floor((freeGB * 1e9) / miscKvBytes(ctx));

export const miscSpecFormula = (a: number, k: number) => (1 - a ** (k + 1)) / (1 - a);
/** simulate passes: accept drafted tokens while coin < alpha, up to k, plus one target token */
export function miscSpecSim(a: number, k: number, passes = 20000, seed = 1) {
  const r = miscRng(seed);
  let total = 0;
  const hist = Array.from({ length: k + 2 }, () => 0);
  for (let i = 0; i < passes; i++) {
    let acc = 0;
    while (acc < k && r() < a) acc++;
    total += acc + 1; hist[acc + 1]++;
  }
  return { mean: total / passes, hist: hist.map((h) => h / passes) };
}
/** first few passes, for the animation: tokens accepted per pass */
export function miscSpecTrace(a: number, k: number, passes = 6, seed = 3) {
  const r = miscRng(seed);
  return Array.from({ length: passes }, () => { let acc = 0; while (acc < k && r() < a) acc++; return acc; });
}
