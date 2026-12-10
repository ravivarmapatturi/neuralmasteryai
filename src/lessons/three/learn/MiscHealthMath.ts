/** Healthcare AI toys: cost-weighted threshold on an imbalanced screening set, and PPV vs prevalence (Bayes). */
import { miscGauss, miscRng } from './MiscKit.ts';

/** 5,000 scans, 2% positive; model score ~ N(1.6, 1) for disease, N(0, 1) for normal, squashed to (0, 1) */
export function miscScans(n = 5000, prev = 0.02, seed = 9) {
  const r = miscRng(seed);
  return Array.from({ length: n }, () => {
    const pos = r() < prev;
    const z = (pos ? 1.6 : 0) + miscGauss(r);
    return { pos, s: 1 / (1 + Math.exp(-(z - 1.4))) };
  });
}
const SCANS = miscScans();
export function miscAtThreshold(th: number, costFN: number, costFP = 1) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const x of SCANS) { const p = x.s >= th; if (x.pos) { if (p) tp++; else fn++; } else if (p) fp++; else tn++; }
  return { th, tp, fp, fn, tn, cost: costFN * fn + costFP * fp, sens: tp / (tp + fn), acc: (tp + tn) / SCANS.length };
}
export function miscSweep(costFN: number) {
  const pts = Array.from({ length: 99 }, (_, i) => miscAtThreshold((i + 1) / 100, costFN));
  const best = pts.reduce((a, b) => (b.cost < a.cost ? b : a));
  return { pts, best, at05: miscAtThreshold(0.5, costFN), allNeg: miscAtThreshold(1.01, costFN) };
}
export const MISC_N_SCANS = SCANS.length;
export const MISC_N_POS = SCANS.filter((x) => x.pos).length;

/** positive predictive value from sensitivity, specificity and prevalence */
export const miscPpv = (prev: number, sens = 0.9, spec = 0.95) => (sens * prev) / (sens * prev + (1 - spec) * (1 - prev));
