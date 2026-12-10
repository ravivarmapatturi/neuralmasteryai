/** Software engineering practice toys: observer callbacks, test-suite cost, a sampling profiler, input reduction (ddmin). */

/* ---------- Observer: a training loop emits events; subscribers decide what to do ---------- */
export const VAL_LOSS = [0.92, 0.71, 0.60, 0.58, 0.61, 0.64, 0.66, 0.70];
export function runObservers(withEarlyStop: boolean) {
  const log: { epoch: number; who: string; what: string }[] = [];
  let best = Infinity, bad = 0, stoppedAt = -1;
  for (let e = 0; e < VAL_LOSS.length; e++) {
    const v = VAL_LOSS[e];
    log.push({ epoch: e + 1, who: 'logger', what: `val ${v.toFixed(2)}` });
    if (v < best) { best = v; bad = 0; log.push({ epoch: e + 1, who: 'checkpoint', what: 'saved best' }); } else bad++;
    if (withEarlyStop && bad >= 2) { log.push({ epoch: e + 1, who: 'early stop', what: 'stop: 2 epochs no gain' }); stoppedAt = e + 1; break; }
  }
  return { log, best, stoppedAt, epochsRun: stoppedAt > 0 ? stoppedAt : VAL_LOSS.length };
}

/* ---------- test suite shape: time per run and chance of a flaky red ---------- */
export type Shape = 'pyramid' | 'inverted';
export const TIERS = [{ name: 'unit', sec: 0.01, flake: 0.0001 }, { name: 'integration', sec: 1.5, flake: 0.002 }, { name: 'end-to-end', sec: 40, flake: 0.01 }];
export const COUNTS: Record<Shape, number[]> = { pyramid: [400, 40, 5], inverted: [20, 40, 60] };
export function suite(shape: Shape) {
  const c = COUNTS[shape];
  const secs = c.map((n, i) => n * TIERS[i].sec);
  const pGreen = c.reduce((p, n, i) => p * Math.pow(1 - TIERS[i].flake, n), 1);
  return { counts: c, secs, total: secs.reduce((s, v) => s + v, 0), pFlakyRed: 1 - pGreen };
}

/* ---------- step time with and without prefetching data workers ---------- */
export const LOAD_MS = 60, GPU_MS = 40;
export function stepTiming(workers: number) {
  const step = workers === 0 ? LOAD_MS + GPU_MS : Math.max(LOAD_MS / workers, GPU_MS);
  return { step, util: GPU_MS / step };
}

/** A sampling profiler: every 10 ms record which leaf function is on the stack. True times in ms. */
export const CALLS = [
  { fn: 'train_step', parent: '', ms: 0 },
  { fn: 'load_batch', parent: 'train_step', ms: 0 },
  { fn: 'json.loads', parent: 'load_batch', ms: 410 },
  { fn: 'augment', parent: 'load_batch', ms: 130 },
  { fn: 'forward', parent: 'train_step', ms: 280 },
  { fn: 'backward', parent: 'train_step', ms: 180 },
];
export function sampleProfile(seed = 7, periodMs = 25) {
  const leaves = CALLS.filter((c) => c.ms > 0);
  const total = leaves.reduce((s, c) => s + c.ms, 0);
  let x = seed;
  const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const counts: Record<string, number> = {};
  const n = Math.floor(total / periodMs);
  for (let k = 0; k < n; k++) {
    let at = rnd() * total; // random sample time
    for (const c of leaves) { if (at < c.ms) { counts[c.fn] = (counts[c.fn] ?? 0) + 1; break; } at -= c.ms; }
  }
  return { total, samples: n, leaves: leaves.map((c) => ({ fn: c.fn, parent: c.parent, trueShare: c.ms / total, estShare: (counts[c.fn] ?? 0) / n })) };
}

/* ---------- ddmin: shrink a failing input to a minimal one ---------- */
export const BIG_INPUT = [3, 7, 1, 9, 4, -2, 8, 5, 6, 2, 0, 11, NaN, 13, 10, 12];
/** The bug: preprocessing crashes only when a NaN and a negative value are both present. */
export const fails = (xs: number[]) => xs.some((v) => Number.isNaN(v)) && xs.some((v) => v < 0);
export function ddmin(input: number[]) {
  let cur = input, n = 2, tests = 0;
  const trail: number[][] = [cur];
  while (cur.length >= 2) {
    const size = Math.ceil(cur.length / n);
    const chunks = Array.from({ length: n }, (_, i) => cur.slice(i * size, (i + 1) * size)).filter((c) => c.length);
    let reduced = false;
    for (let i = 0; i < chunks.length && !reduced; i++) {
      tests++;
      if (fails(chunks[i])) { cur = chunks[i]; n = 2; reduced = true; break; }
    }
    for (let i = 0; i < chunks.length && !reduced; i++) {
      const comp = chunks.filter((_, j) => j !== i).flat();
      tests++;
      if (fails(comp)) { cur = comp; n = Math.max(n - 1, 2); reduced = true; }
    }
    if (reduced) { trail.push(cur); continue; }
    if (n >= cur.length) break;
    n = Math.min(cur.length, n * 2);
  }
  return { minimal: cur, tests, trail };
}
