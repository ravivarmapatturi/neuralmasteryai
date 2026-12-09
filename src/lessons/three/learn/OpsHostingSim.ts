/** Toy mechanics for the llm-hosting-and-serving-patterns companion. */
import { opsRng } from './OpsUtil.ts';

/* 1. memory: weights + KV cache for an 8B GQA model (128 KiB per token in BF16) */
export const WEIGHTS_GIB = (8.03e9 * 2) / 2 ** 30; // ≈ 15 GiB
export const KV_PER_TOKEN = 2 * 32 * 8 * 128 * 2;
export const memGiB = (seqs: number, ctx: number) => WEIGHTS_GIB + (seqs * ctx * KV_PER_TOKEN) / 2 ** 30;
/** how many full-length sequences fit, keeping 10% headroom for activations */
export const maxSeqs = (gpuGiB: number, ctx: number) => Math.max(0, Math.floor((gpuGiB * 0.9 - WEIGHTS_GIB) / ((ctx * KV_PER_TOKEN) / 2 ** 30)));

/* 2. cost per million output tokens vs utilization ($2.50/GPU-hour, 2,500 tok/s at full load) */
export const GPU_HOUR = 2.5, PEAK_TPS = 2500;
export const costPerM = (util: number) => (GPU_HOUR / (PEAK_TPS * 3600 * util)) * 1e6;

/* 3. multi-LoRA: one base + N adapters (r=16 on q,k,v,o of 32 layers, d=4096) vs N full copies */
export const adapterGiB = (r = 16) => (32 * 4 * 2 * 4096 * r * 2) / 2 ** 30;
export const multiLora = (n: number) => ({ shared: WEIGHTS_GIB + n * adapterGiB(), separate: n * WEIGHTS_GIB });

/* 4. routing: 8 tenants with 2,000-token prefixes, 4 replicas each caching 2 prefixes (LRU) */
export function route(policy: 'round robin' | 'prefix-aware', n = 4000, seed = 3) {
  const r = opsRng(seed);
  const caches: number[][] = [[], [], [], []];
  let hits = 0, prefillS = 0;
  const trace: { tenant: number; replica: number; hit: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const tenant = Math.floor(r() * 8);
    const rep = policy === 'round robin' ? i % 4 : tenant % 4;
    const c = caches[rep];
    const at = c.indexOf(tenant);
    const hit = at >= 0;
    if (hit) { hits++; c.splice(at, 1); } else { prefillS += 2000 * 0.0005; if (c.length >= 2) c.shift(); }
    c.push(tenant);
    prefillS += hit ? 100 * 0.0005 : 0;
    if (i < 48) trace.push({ tenant, replica: rep, hit });
  }
  return { hitRate: hits / n, prefillPerReq: prefillS / n, trace };
}
