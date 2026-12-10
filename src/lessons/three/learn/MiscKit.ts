/** Shared helpers for the misc companion lessons: seeded RNG, gaussian, small stats. */
export function miscRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const miscGauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const miscMean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
export const miscRange = (n: number) => Array.from({ length: n }, (_, i) => i);
