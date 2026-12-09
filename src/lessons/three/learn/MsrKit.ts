/** Shared helpers for the msr companion lessons: a seeded RNG and small numeric utilities. */
export function msrRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const msrGauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const msrSum = (a: number[]) => a.reduce((s, v) => s + v, 0);
export const msrMean = (a: number[]) => msrSum(a) / a.length;
export const msrSig = (z: number) => 1 / (1 + Math.exp(-z));
export const msrRange = (n: number) => Array.from({ length: n }, (_, i) => i);
export const msrQuantile = (a: number[], q: number) => {
  const s = [...a].sort((x, y) => x - y);
  const i = (s.length - 1) * q, lo = Math.floor(i);
  return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo);
};
