/** Toy mechanics for the gpu-and-distributed-training companion. */

/* 1. ring all-reduce on N GPUs, each holding N gradient chunks: reduce-scatter then all-gather */
export const N_GPU = 4;
export const GRADS = [[1, 2, 3, 4], [10, 20, 30, 40], [100, 200, 300, 400], [1000, 2000, 3000, 4000]];
export function ringAllReduce(grads = GRADS) {
  const n = grads.length;
  let s = grads.map((g) => [...g]);
  const frames: { phase: string; step: number; state: number[][]; sends: { from: number; chunk: number }[] }[] = [{ phase: 'start', step: 0, state: s.map((r) => [...r]), sends: [] }];
  for (let k = 0; k < n - 1; k++) { // reduce-scatter: GPU i sends chunk (i - k) mod n to i+1, which adds it
    const sends = s.map((_, i) => ({ from: i, chunk: (((i - k) % n) + n) % n }));
    const next = s.map((r) => [...r]);
    for (const { from, chunk } of sends) next[(from + 1) % n][chunk] += s[from][chunk];
    s = next; frames.push({ phase: 'reduce-scatter', step: k + 1, state: s.map((r) => [...r]), sends });
  }
  for (let k = 0; k < n - 1; k++) { // all-gather: GPU i sends its complete chunk (i + 1 - k) mod n to i+1, which copies it
    const sends = s.map((_, i) => ({ from: i, chunk: (((i + 1 - k) % n) + n) % n }));
    const next = s.map((r) => [...r]);
    for (const { from, chunk } of sends) next[(from + 1) % n][chunk] = s[from][chunk];
    s = next; frames.push({ phase: 'all-gather', step: k + 1, state: s.map((r) => [...r]), sends });
  }
  return frames;
}
export const TRUE_SUM = GRADS[0].map((_, j) => GRADS.reduce((a, g) => a + g[j], 0));
/** bytes each GPU sends, as a multiple of the gradient size */
export const ringTraffic = (n: number) => (2 * (n - 1)) / n;

/* 2. memory per GPU: mixed-precision Adam = 2 (bf16 weights) + 2 (grads) + 12 (fp32 master + m + v) bytes/param */
export type Strat = 'DDP' | 'ZeRO-1' | 'ZeRO-2' | 'ZeRO-3 / FSDP';
export function memPerGpu(paramsB: number, gpus: number, s: Strat) {
  const w = 2, g = 2, o = 12;
  const parts = s === 'DDP' ? [w, g, o] : s === 'ZeRO-1' ? [w, g, o / gpus] : s === 'ZeRO-2' ? [w, g / gpus, o / gpus] : [w / gpus, g / gpus, o / gpus];
  return { weights: parts[0] * paramsB, grads: parts[1] * paramsB, optim: parts[2] * paramsB, total: parts.reduce((a, b) => a + b, 0) * paramsB };
}
export const STRATS: Strat[] = ['DDP', 'ZeRO-1', 'ZeRO-2', 'ZeRO-3 / FSDP'];

/* 3. pipeline parallelism (GPipe): p stages, m micro-batches; forward then backward slots */
export function gpipe(p: number, m: number) {
  const slots: { stage: number; t: number; mb: number; dir: 'F' | 'B' }[] = [];
  for (let s = 0; s < p; s++) for (let j = 0; j < m; j++) slots.push({ stage: s, t: s + j, mb: j, dir: 'F' });
  const fEnd = m + p - 1;
  for (let s = 0; s < p; s++) for (let j = 0; j < m; j++) slots.push({ stage: s, t: fEnd + (p - 1 - s) + j, mb: j, dir: 'B' });
  const total = 2 * (m + p - 1);
  return { slots, total, bubble: (p - 1) / (m + p - 1) };
}
