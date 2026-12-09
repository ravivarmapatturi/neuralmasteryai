/** Advanced RL toy: max-operator overestimation with one noisy critic vs TD3's clipped double-Q, and PPO's clipped surrogate. */
import { msrGauss, msrMean, msrRng } from './MsrKit';

export const MSR_NA = 10, MSR_TRIALS = 4000;
/** every action's true Q is 0; each critic sees it with N(0, 1) error */
export const MSR_TD3 = (() => {
  const r = msrRng(21), single: number[] = [], dbl: number[] = [], clipped: number[] = [];
  const show: { q1: number[]; q2: number[] }[] = [];
  for (let k = 0; k < MSR_TRIALS; k++) {
    const q1 = Array.from({ length: MSR_NA }, () => msrGauss(r)), q2 = Array.from({ length: MSR_NA }, () => msrGauss(r));
    const a = q1.indexOf(Math.max(...q1));
    single.push(q1[a]);
    dbl.push(q2[a]);
    clipped.push(Math.min(q1[a], q2[a]));
    if (k < 6) show.push({ q1, q2 });
  }
  return { single, dbl, clipped, show, mSingle: msrMean(single), mDbl: msrMean(dbl), mClip: msrMean(clipped) };
})();
/** PPO clipped surrogate per sample, ε = 0.2 */
export const MSR_EPS = 0.2;
export const msrPpo = (ratio: number, A: number) => Math.min(ratio * A, Math.max(1 - MSR_EPS, Math.min(1 + MSR_EPS, ratio)) * A);
