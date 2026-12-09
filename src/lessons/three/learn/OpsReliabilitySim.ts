/** Toy mechanics for the production-reliability companion. */
import { opsGauss, opsRng, pctl } from './OpsUtil.ts';

/* 1. availability arithmetic */
export const serial = (...a: number[]) => a.reduce((p, x) => p * x, 1);
export const redundant = (a: number, n: number) => 1 - (1 - a) ** n;
export const downMinPerMonth = (a: number) => (1 - a) * 30 * 24 * 60;
export const PATHS = [
  { name: 'API alone', a: serial(0.999) },
  { name: 'API + features + model + LLM', a: serial(0.999, 0.999, 0.999, 0.995) },
  { name: 'same, LLM with fallback', a: serial(0.999, 0.999, 0.999, redundant(0.995, 2)) },
];

/* 2. a flaky dependency: 78% answer in ~57 ms, 4% fail fast, 18% hang for 10 s */
export type Policy = 'no timeout' | '1 s timeout' | '1 s timeout + 3 attempts';
export function flakyTrial(policy: Policy, n = 200, seed = 21) {
  const r = opsRng(seed), g = opsGauss(r);
  const attempt = (timeout: number | null) => {
    const u = r();
    const fast = 57 * Math.exp(0.25 * g());
    if (u < 0.78) return { ok: true, ms: fast };
    if (u < 0.82) return { ok: false, ms: 20 };
    return timeout === null ? { ok: true, ms: 10000 + fast } : { ok: false, ms: timeout };
  };
  const res: { ok: boolean; ms: number }[] = [];
  for (let i = 0; i < n; i++) {
    if (policy === 'no timeout') { res.push(attempt(null)); continue; }
    const tries = policy === '1 s timeout' ? 1 : 3;
    let ms = 0, ok = false;
    for (let k = 0; k < tries && !ok; k++) {
      const a = attempt(1000); ms += a.ms; ok = a.ok;
      if (!ok && k < tries - 1) ms += r() * 100 * 2 ** k; // jittered backoff
    }
    res.push({ ok, ms });
  }
  const ms = res.map((x) => x.ms);
  return { success: res.filter((x) => x.ok).length / n, median: pctl(ms, 0.5), worst: Math.max(...ms), res };
}

/* 3. circuit breaker: dependency down from 10 s to 40 s; 10 calls/s; a failing call burns a 0.5 s timeout */
export function breaker(useBreaker: boolean, threshold = 5, coolS = 5) {
  let state: 'closed' | 'open' | 'half-open' = 'closed', fails = 0, openedAt = 0;
  let wastedS = 0, depCalls = 0, fastFails = 0;
  const timeline: { t: number; state: string; hit: boolean }[] = [];
  for (let i = 0; i < 600; i++) {
    const t = i / 10;
    const down = t >= 10 && t < 40;
    if (useBreaker && state === 'open') {
      if (t - openedAt >= coolS) state = 'half-open';
      else { fastFails++; timeline.push({ t, state, hit: false }); continue; }
    }
    depCalls++;
    if (down) {
      wastedS += 0.5; fails++;
      if (useBreaker && (state === 'half-open' || fails >= threshold)) { state = 'open'; openedAt = t; }
    } else { fails = 0; if (state === 'half-open') state = 'closed'; }
    timeline.push({ t, state, hit: true });
  }
  return { wastedS, depCalls, fastFails, timeline };
}
