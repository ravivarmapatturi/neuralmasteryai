/** Toy mechanics for the edge-and-tinyml-architecture companion. */
import { opsGauss, opsRng } from './OpsUtil.ts';

/* 1. static arena planning: tensors with lifetimes [first, last] layer steps, greedy-by-size offset placement */
export const LAYERS = [
  { name: 'Conv2D', inKB: 12, outKB: 24, flashKB: 48 }, { name: 'Depthwise', inKB: 24, outKB: 24, flashKB: 16 },
  { name: 'Pointwise', inKB: 24, outKB: 16, flashKB: 32 }, { name: 'MaxPool', inKB: 16, outKB: 8, flashKB: 0 }, { name: 'Dense', inKB: 8, outKB: 1, flashKB: 14 },
];
export const TENSORS = [
  { name: 'input', kb: 12, first: 1, last: 1 },
  ...LAYERS.map((l, i) => ({ name: `${l.name} out`, kb: l.outKB, first: i + 1, last: Math.min(i + 2, LAYERS.length) })),
];
export const naiveKB = () => TENSORS.reduce((s, t) => s + t.kb, 0);
export const flashKB = () => LAYERS.reduce((s, l) => s + l.flashKB, 0);
export function planArena() {
  const order = [...TENSORS].sort((a, b) => b.kb - a.kb);
  const placed: { name: string; kb: number; first: number; last: number; offset: number }[] = [];
  for (const t of order) {
    const clash = placed.filter((p) => p.first <= t.last && t.first <= p.last).sort((a, b) => a.offset - b.offset);
    let off = 0;
    for (const p of clash) { if (off + t.kb <= p.offset) break; off = Math.max(off, p.offset + p.kb); }
    placed.push({ ...t, offset: off });
  }
  return { placed, peak: Math.max(...placed.map((p) => p.offset + p.kb)) };
}

/* 2. depthwise-separable vs standard convolution MACs */
export function convMacs(h: number, w: number, cin: number, cout: number, k = 3) {
  const standard = k * k * cin * cout * h * w;
  const separable = k * k * cin * h * w + cin * cout * h * w;
  return { standard, separable, ratio: standard / separable };
}

/* 3. INT8 symmetric per-tensor quantization of 1,000 weights */
export function quantize(n = 1000, seed = 13) {
  const g = opsGauss(opsRng(seed));
  const w = Array.from({ length: n }, () => 0.05 * g());
  const scale = Math.max(...w.map(Math.abs)) / 127;
  const q = w.map((v) => Math.max(-127, Math.min(127, Math.round(v / scale))));
  const deq = q.map((v) => v * scale);
  const err = w.map((v, i) => Math.abs(v - deq[i]));
  return { w, q, deq, scale, maxErr: Math.max(...err), rmsErr: Math.sqrt(err.reduce((s, e) => s + e * e, 0) / n), rms: Math.sqrt(w.reduce((s, v) => s + v * v, 0) / n) };
}
