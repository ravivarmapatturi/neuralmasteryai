/** Scalable oversight toys: a debate judge accumulating noisy log-odds, and staged-deployment detection odds. */
import { miscGauss, miscRng } from './MiscKit.ts';

/** standard normal CDF (Abramowitz-Stegun 7.1.26 via erf) */
export function miscPhi(z: number) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}
/** P(judge favours honest side after k rounds) = P(sum of k N(edge, noise²) > 0) */
export const miscJudgeAcc = (edge: number, k: number, noise = 1) => miscPhi((edge * Math.sqrt(k)) / noise);
/** sampled judge log-odds trajectories over 6 rounds */
export function miscDebatePaths(edge: number, noise = 1, n = 14, rounds = 6, seed = 2) {
  const r = miscRng(seed);
  return Array.from({ length: n }, () => {
    let s = 0;
    return [0, ...Array.from({ length: rounds }, () => (s += edge + noise * miscGauss(r)))];
  });
}
/** Monte-Carlo check of the analytic accuracy */
export function miscDebateSim(edge: number, noise = 1, trials = 10000, rounds = 6) {
  const paths = miscDebatePaths(edge, noise, trials, rounds, 7);
  return Array.from({ length: rounds }, (_, k) => paths.filter((p) => p[k + 1] > 0).length / trials);
}

export const MISC_STAGES = [{ name: 'internal', n: 50 }, { name: 'trusted testers', n: 2000 }, { name: 'limited release', n: 50000 }, { name: 'general availability', n: 2000000 }];
export const miscDetect = (p: number, n: number) => 1 - (1 - p) ** n;
