/** Toy mechanics for the pipeline-orchestration companion. */
import { opsRng } from './OpsUtil.ts';

/* 1. idempotency: a day's partition written by INSERT (append) vs overwrite, across retries */
export const DAY_ROWS = 569;
export function rowsAfterRuns(runs: number, mode: 'append' | 'overwrite') {
  const out: number[] = []; let rows = 0;
  for (let k = 0; k < runs; k++) { rows = mode === 'append' ? rows + DAY_ROWS : DAY_ROWS; out.push(rows); }
  return out;
}

/* 2. backoff: delay_n = min(dmax, d0 * 2^n), plus a retry storm with and without full jitter */
export const backoff = (n: number, d0 = 30, dmax = 300) => Math.min(dmax, d0 * 2 ** n);
export const BACKOFF = [0, 1, 2, 3, 4].map((n) => backoff(n));
/** 200 tasks fail together at t=0 (shared DB restarts). Each retries up to 4 times; the DB admits 15 requests per second,
 *  the rest fail and back off again. Returns per-second load and how many tasks finally succeeded. */
export function storm(jitter: boolean, tasks = 200, cap = 15, horizon = 700) {
  const r = opsRng(5);
  const load = new Array(horizon).fill(0);
  let pending = Array.from({ length: tasks }, () => ({ at: 0, n: 0 }));
  let ok = 0, dead = 0;
  for (let s = 0; s < horizon; s++) {
    const now = pending.filter((p) => Math.floor(p.at) === s);
    load[s] = now.length;
    const admitted = now.slice(0, cap);
    ok += admitted.length;
    const failed = now.slice(cap);
    pending = pending.filter((p) => Math.floor(p.at) !== s);
    for (const p of failed) {
      if (p.n >= 4) { dead++; continue; }
      const d = backoff(p.n, 30);
      pending.push({ at: s + (jitter ? 1 + r() * d : d), n: p.n + 1 });
    }
  }
  return { load, ok, dead, peakAfterFirst: Math.max(...load.slice(1)) };
}

/* 3. caching: key = code version + params + upstream keys; change one thing, see what reruns */
export const TASKS = ['extract', 'features', 'train', 'evaluate'] as const;
export type Change = 'nothing' | 'new data' | 'feature code' | 'train params';
export function cacheKeys(change: Change) {
  const code = { extract: 'v1', features: change === 'feature code' ? 'v2' : 'v1', train: 'v1', evaluate: 'v1' };
  const params = { extract: change === 'new data' ? 'day=10-23' : 'day=10-22', features: '', train: change === 'train params' ? 'C=0.3' : 'C=1.0', evaluate: '' };
  const keys: string[] = [];
  TASKS.forEach((t, i) => {
    const s = `${t}|${code[t]}|${params[t]}|${i ? keys[i - 1] : ''}`;
    let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; // FNV-1a
    keys.push(h.toString(16).padStart(8, '0'));
  });
  return keys;
}
export function reruns(change: Change) {
  const a = cacheKeys('nothing'), b = cacheKeys(change);
  return TASKS.map((_, i) => a[i] !== b[i]);
}
