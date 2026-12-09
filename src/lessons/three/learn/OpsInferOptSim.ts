/** Toy mechanics for the llm-inference-optimization companion (8B model on an H100, as on the page). */
import { opsRng } from './OpsUtil.ts';

/* 1. roofline of one decode step */
export const PARAMS = 8e9, PEAK = 989e12, BW = 3.35e12;
export const RIDGE = PEAK / BW;
export function decodeStep(batch: number, bytesPerParam = 2) {
  const tc = (2 * PARAMS * batch) / PEAK, tm = (PARAMS * bytesPerParam) / BW;
  const step = Math.max(tc, tm);
  return { ms: step * 1000, tokPerS: batch / step, bound: tm > tc ? 'memory' : 'compute' };
}
export const crossoverBatch = (bytesPerParam = 2) => (PARAMS * bytesPerParam / BW) * PEAK / (2 * PARAMS);

/* 2. KV cache per token: 2 (K and V) x layers x kv_heads x head_dim x bytes */
export const LAYERS = 32, QHEADS = 32, HEAD_DIM = 128;
export const VARIANTS = [
  { name: 'MHA', kv: 32, bytes: 2 }, { name: 'GQA (8 KV heads)', kv: 8, bytes: 2 },
  { name: 'GQA + FP8 cache', kv: 8, bytes: 1 }, { name: 'MQA', kv: 1, bytes: 2 },
];
export const kvBytesPerToken = (kv: number, bytes: number) => 2 * LAYERS * kv * HEAD_DIM * bytes;
export const kvGiB = (kv: number, bytes: number, tokens: number) => (kvBytesPerToken(kv, bytes) * tokens) / 2 ** 30;

/* 3. speculative decoding: draft gamma tokens, each accepted with prob alpha until the first rejection; the target pass
 *    always adds one token of its own (the correction or a bonus) */
export const expectedTokens = (a: number, g: number) => (1 - a ** (g + 1)) / (1 - a);
export const speedup = (a: number, g: number, c: number) => expectedTokens(a, g) / (g * c + 1);
export function simulateSpec(alpha: number, gamma: number, passes = 400, seed = 17) {
  const r = opsRng(seed);
  const perPass: number[] = [];
  for (let p = 0; p < passes; p++) {
    let acc = 0; while (acc < gamma && r() < alpha) acc++;
    perPass.push(acc + 1);
  }
  return { perPass, mean: perPass.reduce((s, v) => s + v, 0) / passes };
}
