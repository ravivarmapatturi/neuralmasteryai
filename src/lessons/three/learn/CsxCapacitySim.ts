/** The Learn page's capacity calculator, ported: Qwen2.5 shapes, H100 datasheet numbers, support-assistant traffic. */
export const H100 = { memoryGb: 80, bandwidthTbS: 3.35, bf16Tflops: 989 };
export const QWEN_72B = { paramsB: 72.7, layers: 80, kvHeads: 8, headDim: 128 };
export const QWEN_7B = { paramsB: 7.6, layers: 28, kvHeads: 4, headDim: 128 };
type Model = typeof QWEN_72B;

export const kvBytesPerToken = (m: Model, bytesPerValue = 2) => 2 * m.layers * m.kvHeads * m.headDim * bytesPerValue;

export const TRAFFIC = { perDay: 200_000, prompt: 2_000, output: 300, peak: 3 };
export const peakReqS = (TRAFFIC.perDay / 86_400) * TRAFFIC.peak;
export const peakOutTokS = peakReqS * TRAFFIC.output;

export function servingPlan(m: Model, nGpus: number, contextTokens: number, weightBytes: number, usable = 0.9) {
  const weights = m.paramsB * 1e9 * weightBytes;
  const memory = nGpus * H100.memoryGb * 1e9 * usable;
  const kvPerSeq = kvBytesPerToken(m) * contextTokens;
  const batch = Math.floor((memory - weights) / kvPerSeq);
  if (batch < 1) return { fits: false as const, weightsGb: weights / 1e9, memoryGb: memory / 1e9, kvPerSeqGb: kvPerSeq / 1e9 };
  const bw = nGpus * H100.bandwidthTbS * 1e12;
  const stepAt = (b: number) => (weights + b * kvPerSeq) / bw;
  return {
    fits: true as const, weightsGb: weights / 1e9, memoryGb: memory / 1e9, kvPerSeqGb: kvPerSeq / 1e9, batch,
    perUser: 1 / stepAt(batch), alone: 1 / stepAt(0), total: batch / stepAt(batch), stepAt,
  };
}
export const prefillSeconds = (m: Model, nGpus: number, promptTokens: number, util = 0.5) => (2 * m.paramsB * 1e9 * promptTokens) / (nGpus * H100.bf16Tflops * 1e12 * util);

export type CaseName = '72B BF16 ×2' | '72B FP8 ×2' | '72B BF16 ×4' | '7B BF16 ×1';
export const CASES: Record<CaseName, { m: Model; n: number; wb: number }> = {
  '72B BF16 ×2': { m: QWEN_72B, n: 2, wb: 2 },
  '72B FP8 ×2': { m: QWEN_72B, n: 2, wb: 1 },
  '72B BF16 ×4': { m: QWEN_72B, n: 4, wb: 2 },
  '7B BF16 ×1': { m: QWEN_7B, n: 1, wb: 2 },
};
export const GPU_HOUR = 2.5;
export function caseReport(c: CaseName) {
  const { m, n, wb } = CASES[c];
  const p = servingPlan(m, n, TRAFFIC.prompt + TRAFFIC.output, wb);
  const prefill = prefillSeconds(m, n, TRAFFIC.prompt);
  if (!p.fits) return { c, n, p, prefill, replicas: NaN, dollarsPerM: NaN };
  return { c, n, p, prefill, replicas: Math.ceil(peakOutTokS / p.total), dollarsPerM: (n * GPU_HOUR) / (p.total * 3600) * 1e6 };
}
