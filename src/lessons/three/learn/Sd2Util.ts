/** Pure helpers shared by the sd2 companion models (no React, runnable in node). */
export function sd2Rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const sd2Round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
export const sd2Pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
