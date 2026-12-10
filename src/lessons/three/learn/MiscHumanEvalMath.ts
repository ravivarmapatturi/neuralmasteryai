/** Human evaluation toys: Cohen's kappa on two rater pairs, a two-proportion power calculation, an Elo tournament. */
import { miscRng } from './MiscKit.ts';

/** 2x2 table [[yes/yes, yes/no],[no/yes, no/no]] for rater A (rows) vs rater B (cols) */
export type MiscTable = [[number, number], [number, number]];
export const MISC_KAPPA_TABLES: { name: string; t: MiscTable }[] = [
  { name: 'balanced task', t: [[40, 8], [7, 45]] },
  { name: 'skewed task (90% "good")', t: [[85, 5], [5, 5]] },
];
export function miscKappa(t: MiscTable) {
  const n = t[0][0] + t[0][1] + t[1][0] + t[1][1];
  const po = (t[0][0] + t[1][1]) / n;
  const aYes = (t[0][0] + t[0][1]) / n, bYes = (t[0][0] + t[1][0]) / n;
  const pe = aYes * bYes + (1 - aYes) * (1 - bYes);
  return { po, pe, kappa: (po - pe) / (1 - pe) };
}

/** per-group n for a two-proportion z-test via Cohen's h; alpha 0.05 two-sided, power 0.8 */
export const miscCohenH = (p1: number, p2: number) => Math.abs(2 * Math.asin(Math.sqrt(p1)) - 2 * Math.asin(Math.sqrt(p2)));
export const miscPowerN = (p1: number, p2 = 0.5, za = 1.959964, zb = 0.841621) => Math.ceil(((za + zb) / miscCohenH(p1, p2)) ** 2);

/** Elo on 4 systems with hidden Bradley-Terry strengths; random pairwise battles, K = 16 */
export const MISC_ELO_TRUE = [1300, 1200, 1100, 1000];
export function miscElo(games = 2000, K = 16, seed = 5) {
  const r = miscRng(seed);
  const R = [1000, 1000, 1000, 1000];
  const snaps: number[][] = [R.slice()];
  for (let g = 1; g <= games; g++) {
    const i = Math.floor(r() * 4); let j = Math.floor(r() * 3); if (j >= i) j++;
    const pTrue = 1 / (1 + 10 ** ((MISC_ELO_TRUE[j] - MISC_ELO_TRUE[i]) / 400));
    const s = r() < pTrue ? 1 : 0;
    const e = 1 / (1 + 10 ** ((R[j] - R[i]) / 400));
    R[i] += K * (s - e); R[j] -= K * (s - e);
    if (g % 50 === 0) snaps.push(R.slice());
  }
  return snaps;
}
