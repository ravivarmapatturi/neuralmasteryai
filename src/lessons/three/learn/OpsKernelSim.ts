/** Toy mechanics for the hardware-acceleration-and-kernels companion. */
import { opsRng } from './OpsUtil.ts';

/* 1. online softmax across SRAM tiles (the page's worked example) */
export const X = [1.2, 3.4, 2.1, 0.8, 4.5, 2.9];
export function softmax(x: number[]) { const m = Math.max(...x); const e = x.map((v) => Math.exp(v - m)); const s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); }
export function onlineSoftmax(x: number[], tile: number) {
  let m = -Infinity, d = 0;
  const steps: { tile: number[]; mLocal: number; mNew: number; rescale: number; d: number }[] = [];
  for (let i = 0; i < x.length; i += tile) {
    const t = x.slice(i, i + tile);
    const mLocal = Math.max(...t), mNew = Math.max(m, mLocal);
    const rescale = Number.isFinite(m) ? Math.exp(m - mNew) : 0;
    d = d * rescale + t.reduce((s, v) => s + Math.exp(v - mNew), 0);
    m = mNew;
    steps.push({ tile: t, mLocal, mNew, rescale, d });
  }
  const out = x.map((v) => Math.exp(v - m) / d);
  const maxErr = Math.max(...out.map((v, i) => Math.abs(v - softmax(x)[i])));
  return { steps, out, maxErr };
}

/* 2. HBM traffic for attention at head dim 128, BF16 (order-of-magnitude model from Dao et al. 2022) */
export const D = 128, SRAM_ELEMS = (228 * 1024) / 2;
export const stdBytes = (n: number) => (4 * n * D + 4 * n * n) * 2; // read Q,K,V, write O + write/read S and P
export const flashBytes = (n: number) => (4 * n * D + (n * n * D * D) / SRAM_ELEMS) * 2;
export const hbmUs = (bytes: number) => (bytes / 3.35e12) * 1e6;

/* 3. launch overhead: CPU issues each kernel in 3 us; the GPU runs a kernel once issued and the previous one is done */
export function launchSim(mode: 'eager' | 'fused' | 'CUDA graph', seed = 4) {
  const r = opsRng(seed);
  const base = Array.from({ length: 80 }, () => 0.8 + r() * 2.4); // us of GPU work per kernel at batch 1
  const kernels = mode === 'fused' ? Array.from({ length: 40 }, (_, i) => base[2 * i] + base[2 * i + 1] - 0.6) : base;
  const launch = mode === 'CUDA graph' ? 0 : 3;
  let cpu = mode === 'CUDA graph' ? 5 : 0, gpu = 0, busy = 0;
  const spans: { start: number; end: number }[] = [];
  for (const k of kernels) {
    cpu += launch;
    const start = Math.max(cpu, gpu);
    gpu = start + k; busy += k;
    spans.push({ start, end: gpu });
  }
  return { total: gpu, busy, util: busy / gpu, spans, count: kernels.length };
}
