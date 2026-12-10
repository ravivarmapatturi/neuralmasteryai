/** Build-list toys: real BPE merges on a tiny corpus, why attention divides by √d_k, and data-parallel all-reduce. */
import { miscGauss, miscRng } from './MiscKit.ts';

export const MISC_BPE_CORPUS = ['low', 'low', 'low', 'lower', 'lowest', 'newer', 'newer', 'wider', 'new', 'new'];
/** run k merges; returns the merges and token count of the corpus after each */
export function miscBpe(k = 6) {
  let words = MISC_BPE_CORPUS.map((w) => [...w, '·']);
  const merges: { pair: string; count: number; tokens: number }[] = [];
  const tokens = () => words.reduce((a, w) => a + w.length, 0);
  const start = tokens();
  for (let m = 0; m < k; m++) {
    const counts = new Map<string, number>();
    for (const w of words) for (let i = 0; i < w.length - 1; i++) { const p = `${w[i]}\u0000${w[i + 1]}`; counts.set(p, (counts.get(p) ?? 0) + 1); }
    let best = '', bc = 0;
    for (const [p, c] of counts) if (c > bc) { best = p; bc = c; }
    if (!bc) break;
    const [a, b] = best.split('\u0000');
    words = words.map((w) => { const o: string[] = []; for (let i = 0; i < w.length; i++) { if (i < w.length - 1 && w[i] === a && w[i + 1] === b) { o.push(a + b); i++; } else o.push(w[i]); } return o; });
    merges.push({ pair: `${a} + ${b}`, count: bc, tokens: tokens() });
  }
  return { start, merges, final: words };
}

/** q·k for random unit-variance vectors has variance d; average max softmax weight over 8 keys, scaled or not */
export function miscAttnPeak(d: number, scaled: boolean, trials = 400, seed = 5) {
  const r = miscRng(seed + d);
  let peak = 0;
  for (let t = 0; t < trials; t++) {
    const q = Array.from({ length: d }, () => miscGauss(r));
    const s = Array.from({ length: 8 }, () => {
      let dot = 0; for (let i = 0; i < d; i++) dot += q[i] * miscGauss(r);
      return scaled ? dot / Math.sqrt(d) : dot;
    });
    const m = Math.max(...s), e = s.map((x) => Math.exp(x - m)), z = e.reduce((a, b) => a + b, 0);
    peak += Math.max(...e) / z;
  }
  return peak / trials;
}
/** one example's scores for drawing: 8 keys */
export function miscAttnRow(d: number, scaled: boolean, seed = 77) {
  const r = miscRng(seed);
  const q = Array.from({ length: d }, () => miscGauss(r));
  const s = Array.from({ length: 8 }, () => { let dot = 0; for (let i = 0; i < d; i++) dot += q[i] * miscGauss(r); return scaled ? dot / Math.sqrt(d) : dot; });
  const m = Math.max(...s), e = s.map((x) => Math.exp(x - m)), z = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / z);
}
