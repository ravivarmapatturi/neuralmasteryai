/** Small shared maths for the deep-recommenders story: no browser imports, so scripts/drec-bake.mjs can run it too. */
export const rd = (v: number, d = 3) => Number(v.toFixed(d));
export const nz = (v: number, d = 4) => { const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d); return (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t).replace('-', '−'); };
export const f3 = (v: number) => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3).replace('-', '−');
export const sig = (x: number) => 1 / (1 + Math.exp(-x));
export const relu = (x: number) => Math.max(0, x);
export function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const matVec = (W: number[][], x: number[]) => W.map((r) => dot(r, x));
export const order = (s: number[]) => s.map((_, i) => i).sort((a, b) => s[b] - s[a] || a - b);
/** binary-gain DCG@k of a ranked list of 0/1 hit flags */
export const dcgFlags = (flags: number[], k: number) => flags.slice(0, k).reduce((a, h, i) => a + h / Math.log2(i + 2), 0);
export const idcgN = (nPos: number, k: number) => dcgFlags(new Array(Math.min(nPos, k)).fill(1), k);
