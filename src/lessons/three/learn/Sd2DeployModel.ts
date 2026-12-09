/** Pure models for the deployment companion: canary cohorts, a rolling-update controller, weak zero-error evidence. */
import { sd2Rng } from './Sd2Util';

export const BASE_FAIL = 0.001, CANARY_FAIL = 0.05;
/** 10,000 requests; each goes to the canary with probability `share`. */
export function canaryStream(share: number, n = 10000, seed = 3) {
  const r = sd2Rng(seed);
  const c = { baseN: 0, baseBad: 0, canN: 0, canBad: 0 };
  const sample: { canary: boolean; bad: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const canary = r() < share; const bad = r() < (canary ? CANARY_FAIL : BASE_FAIL);
    if (canary) { c.canN++; if (bad) c.canBad++; } else { c.baseN++; if (bad) c.baseBad++; }
    if (i < 400) sample.push({ canary, bad });
  }
  return { ...c, baseRate: c.baseBad / c.baseN, canRate: c.canBad / c.canN, globalRate: (c.baseBad + c.canBad) / n, sample };
}
/** The page's exact cohort numbers. */
export const PAGE = { baseN: 9000, baseBad: 9, canN: 1000, canBad: 50, global: 59 / 10000 };

/** Rolling update of `replicas` pods with maxSurge / maxUnavailable; a new pod is ready `startup` ticks after creation. */
export interface Tick { t: number; oldReady: number; newStarting: number; newReady: number; total: number; ready: number }
export function rolling(replicas = 10, surge = 2, unavailable = 1, startup = 3): Tick[] {
  let old = replicas; const starting: number[] = []; let newReady = 0; const out: Tick[] = [];
  for (let t = 0; t < 60; t++) {
    // pods that finished starting become ready
    for (let i = starting.length - 1; i >= 0; i--) if (t - starting[i] >= startup) { starting.splice(i, 1); newReady++; }
    // create new pods within the surge limit
    while (newReady + starting.length < replicas && old + newReady + starting.length < replicas + surge) starting.push(t);
    // scale down old pods while ready pods stay at or above replicas - maxUnavailable
    while (old > 0 && old + newReady - 1 >= replicas - unavailable) old--;
    out.push({ t, oldReady: old, newStarting: starting.length, newReady, total: old + newReady + starting.length, ready: old + newReady });
    if (newReady === replicas && old === 0) break;
  }
  return out;
}

export const noFailureSeen = (p: number, n: number) => (1 - p) ** n;
