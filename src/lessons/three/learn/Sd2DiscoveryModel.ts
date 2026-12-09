/** Pure models for the service discovery companion: stale client caches and draining. */
import { sd2Rng } from './Sd2Util';

export const REMOVED_AT = 5, HORIZON_S = 40, GAP_S = 0.5;
export interface Routed { t: number; to: string; failed: boolean; cacheSize: number }
/** A client caches the endpoint list at t=0 and refreshes every `ttl` s; round-robin over its cached list. A stops at 5 s. */
export function cachedRouting(ttl: number): Routed[] {
  let cached = ['A', 'B', 'C']; let nextRefresh = ttl; let rr = 0; const out: Routed[] = [];
  for (let t = 0; t < HORIZON_S; t += GAP_S) {
    if (t >= nextRefresh) { cached = t >= REMOVED_AT ? ['B', 'C'] : ['A', 'B', 'C']; nextRefresh += ttl; }
    const to = cached[rr++ % cached.length];
    out.push({ t, to, failed: to === 'A' && t >= REMOVED_AT, cacheSize: cached.length });
  }
  return out;
}
export const staleFailures = (ttl: number) => cachedRouting(ttl).filter((r) => r.failed).length;

/** Requests arrive at 8/s with exponential durations (mean 2 s; 5% are 60 s streams). The endpoint leaves discovery at 10 s and is killed after `grace` s. */
export const DRAIN_AT = 10;
export function drain(grace: number, seed = 8) {
  const r = sd2Rng(seed); const reqs: { start: number; end: number; dropped: boolean }[] = [];
  for (let t = 0; t < DRAIN_AT;) {
    t += -Math.log(1 - r()) / 8; if (t >= DRAIN_AT) break;
    const dur = r() < 0.05 ? 60 : -Math.log(1 - r()) * 2;
    reqs.push({ start: t, end: t + dur, dropped: t + dur > DRAIN_AT + grace });
  }
  const inflight = reqs.filter((q) => q.end > DRAIN_AT).length;
  return { reqs, inflight, dropped: reqs.filter((q) => q.dropped).length };
}
