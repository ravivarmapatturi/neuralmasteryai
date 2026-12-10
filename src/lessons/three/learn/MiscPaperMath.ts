/** Paper-reading toys: is a reported gain real (seeds, baseline tuning), and what an ablation table reveals. */
import { miscGauss, miscRng } from './MiscKit.ts';

/** toy benchmark accuracy: 70 + 3·A + 0.3·B + 1.5·A·C (+ 1.2 if the baseline is tuned) + seed noise (sd 0.8)
 * A = new attention block, B = extra regulariser, C = warm-up schedule (only helps with A) */
export function miscScore(A: number, B: number, C: number, seed: number, tunedBase = 0) {
  const r = miscRng(1000 + seed);
  return 70 + 3 * A + 0.3 * B + 1.5 * A * C + 1.2 * tunedBase + 0.8 * miscGauss(r);
}
const SEEDS = [1, 2, 3, 4, 5];
const stats = (xs: number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return { mean: m, sd: Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)), xs };
};
/** the paper's claim (best seed of method vs one baseline seed, untuned) vs a fair comparison */
export function miscClaim() {
  const method = SEEDS.map((s) => miscScore(1, 1, 1, s));
  const baseUntuned = SEEDS.map((s) => miscScore(0, 0, 0, s + 10));
  const baseTuned = SEEDS.map((s) => miscScore(0, 0, 0, s + 10, 1));
  return {
    method: stats(method), baseUntuned: stats(baseUntuned), baseTuned: stats(baseTuned),
    headline: Math.max(...method) - baseUntuned[0],
  };
}
/** remove one component at a time (5 seeds each) */
export function miscAblation() {
  const rows = [
    { name: 'full method', c: [1, 1, 1] },
    { name: '− attention block (A)', c: [0, 1, 1] },
    { name: '− regulariser (B)', c: [1, 0, 1] },
    { name: '− warm-up (C)', c: [1, 1, 0] },
    { name: 'baseline', c: [0, 0, 0] },
  ];
  return rows.map((r, i) => ({ ...r, ...stats(SEEDS.map((s) => miscScore(r.c[0], r.c[1], r.c[2], s + 20 * i))) }));
}
