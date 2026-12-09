/**
 * Pure simulations behind the sd1 system-design companion lessons.
 * Every number quoted in a lesson body comes from one of these functions.
 */

/* ---------- traffic, tails, budgets ---------- */
export const perSecond = (perDay: number) => perDay / 86400;
/** Probability that at least one of n independent calls is slow when each is slow with probability p. */
export const tailHit = (p: number, n: number) => 1 - Math.pow(1 - p, n);
/** Error-budget burn rate: observed failure rate divided by the allowed failure rate. */
export const burnRate = (failRate: number, slo: number) => failRate / (1 - slo);
/** Percent of a 30-day budget left after `day` days at a constant failure rate. */
export const budgetLeft = (failRate: number, slo: number, day: number) => Math.max(0, 100 * (1 - (burnRate(failRate, slo) * day) / 30));

/* ---------- zones and failure reserve ---------- */
export function placeZones(n: number, zones = 3): number[] {
  return Array.from({ length: zones }, (_, z) => Math.floor(n / zones) + (z < n % zones ? 1 : 0));
}
export function zoneLoss(n: number, peak = 6000, per = 1000) {
  const z = placeZones(n);
  const survivors = n - Math.max(...z);
  return { zones: z, survivors, healthy: peak / (n * per), afterLoss: peak / (survivors * per) };
}
export function minInstances(peak = 6000, per = 1000, target = 0.7) {
  for (let n = 3; n < 200; n++) if (zoneLoss(n, peak, per).afterLoss <= target) return n;
  return -1;
}

/* ---------- backlog during delayed capacity ---------- */
export function backlogAt(t: number, delay: number, arrive = 6000, before = 4000, after = 8000) {
  if (t <= delay) return (arrive - before) * t;
  const peak = (arrive - before) * delay;
  return Math.max(0, peak - (after - arrive) * (t - delay));
}
export const backlogPeak = (delay: number) => backlogAt(delay, delay);
export const drainSeconds = (delay: number, arrive = 6000, after = 8000) => backlogPeak(delay) / (after - arrive);
export const littleInFlight = (rate: number, seconds: number) => rate * seconds;

/* ---------- revocation vs cache lifetime ---------- */
export function firstViolation(lifetime: number, deadline = 60, horizon = 300): number | null {
  for (let s = 0; s <= horizon; s++) if (s >= deadline && s < lifetime) return s;
  return null;
}

/* ---------- load balancing by connection vs by request ---------- */
export const CONN_RATES = [100, 1, 1, 1];
export function balance(mode: 'connection' | 'request', backends = 2) {
  const load = new Array(backends).fill(0);
  if (mode === 'connection') CONN_RATES.forEach((r, i) => { load[i % backends] += r; });
  else { let k = 0; CONN_RATES.forEach((r) => { for (let q = 0; q < r; q++) load[k++ % backends] += 1; }); }
  return load;
}
/** Completions/s with n app replicas when each does `per`/s and a shared store caps total at `cap`. */
export const throughputWithStore = (n: number, per = 500, cap = 2000) => Math.min(n * per, cap);

/* ---------- token bucket and fixed window ---------- */
export interface Decision { t: number; ok: boolean; tokens: number }
export function tokenBucket(times: number[], capacity = 5, rate = 2): Decision[] {
  let tokens = capacity, last = 0;
  return times.map((t) => {
    tokens = Math.min(capacity, tokens + Math.max(0, t - last) * rate); last = t;
    const ok = tokens >= 1; if (ok) tokens -= 1;
    return { t, ok, tokens };
  });
}
export function fixedWindow(times: number[], limit = 5, window = 1): Decision[] {
  const used = new Map<number, number>();
  return times.map((t) => {
    const w = Math.floor(t / window), u = used.get(w) ?? 0, ok = u < limit;
    if (ok) used.set(w, u + 1);
    return { t, ok, tokens: limit - (used.get(w) ?? 0) };
  });
}
/** Ten requests around a window boundary: five at 0.90-0.98 s, five at 1.00-1.08 s. */
export const BOUNDARY_TIMES = [0.9, 0.92, 0.94, 0.96, 0.98, 1.0, 1.02, 1.04, 1.06, 1.08];
/** One tenant sprays `total` requests in one second spread across `gateways` gateways. */
export function sprayAdmitted(gateways: number, central: boolean, total = 100) {
  const times = Array.from({ length: total }, (_, i) => i / total);
  if (central) return tokenBucket(times).filter((d) => d.ok).length;
  let admitted = 0;
  for (let g = 0; g < gateways; g++) admitted += tokenBucket(times.filter((_, i) => i % gateways === g)).filter((d) => d.ok).length;
  return admitted;
}

/* ---------- stateless sessions and optimistic versions ---------- */
export type Store = 'local' | 'shared';
export function lookupSession(store: Store, route: 'A' | 'B', restartedA: boolean): string | null {
  if (store === 'shared') return 'alice';
  if (route === 'B') return null;
  return restartedA ? null : 'alice';
}
export function versionRace(conditional: boolean) {
  const s = { theme: 'light', version: 7 };
  const log: string[] = [];
  const write = (expected: number, theme: string) => {
    if (conditional && s.version !== expected) { log.push(`${theme}: conflict (stored v${s.version}, expected v${expected})`); return; }
    s.theme = theme; s.version += 1; log.push(`${theme}: committed v${s.version}`);
  };
  write(7, 'dark');   // replica A
  write(7, 'large');  // replica B, read v7 before A wrote
  return { final: { ...s }, log };
}

/* ---------- HPA-style controller with startup delay ---------- */
export const hpaDesired = (replicas: number, metric: number, target: number, min = 3, max = 12) => Math.min(max, Math.max(min, Math.ceil(replicas * (metric / target))));
export interface HpaPoint { t: number; desired: number; ready: number; cpu: number }
/** Demand jumps from 240 to 540 CPU-% units at t=0 (needs 9 replicas at 60%). Controller runs every 15 s. */
export function hpaRun(startup: number, horizon = 300): HpaPoint[] {
  const demand = 540, target = 60;
  let desired = 4; const born: number[] = [0, 0, 0, 0].map(() => -1e9);
  const out: HpaPoint[] = [];
  for (let t = 0; t <= horizon; t += 5) {
    const ready = born.filter((b) => t - b >= startup).length;
    const cpu = Math.min(100, demand / Math.max(1, ready));
    if (t % 15 === 0) {
      const d = hpaDesired(ready, cpu, target);
      if (d > desired) { for (let k = desired; k < d; k++) born.push(t); desired = d; }
    }
    out.push({ t, desired, ready, cpu });
  }
  return out;
}

/* ---------- consistent hashing ---------- */
export const RING_KEYS = [10, 30, 45, 60, 90];
export function successor(pos: number, tokens: { at: number; owner: string }[]) {
  const s = [...tokens].sort((a, b) => a.at - b.at);
  return (s.find((x) => x.at >= pos) ?? s[0]).owner;
}
export const RING_BEFORE = [{ at: 20, owner: 'A' }, { at: 50, owner: 'B' }, { at: 80, owner: 'C' }];
export const RING_AFTER = [...RING_BEFORE, { at: 35, owner: 'D' }];
export const ringMoved = () => RING_KEYS.filter((k) => successor(k, RING_BEFORE) !== successor(k, RING_AFTER));
export function fnv(s: string) {
  let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16; // murmur3 finaliser spreads bits
  return h >>> 0;
}
const SPACE = 2 ** 32;
export function vnodeRing(owners: string[], perOwner: number) {
  return owners.flatMap((o) => Array.from({ length: perOwner }, (_, v) => ({ at: fnv(`${o}#${v}`), owner: o })));
}
export function ringStats(perOwner: number, nKeys = 3000) {
  const keys = Array.from({ length: nKeys }, (_, i) => fnv(`key-${i}`));
  const before = vnodeRing(['A', 'B', 'C'], perOwner), after = vnodeRing(['A', 'B', 'C', 'D'], perOwner);
  const ownB = keys.map((k) => successor(k, before)), ownA = keys.map((k) => successor(k, after));
  const moved = ownA.filter((o, i) => o !== ownB[i]).length / nKeys;
  const modMoved = keys.filter((k) => k % 3 !== k % 4).length / nKeys;
  const load = ['A', 'B', 'C', 'D'].map((o) => ownA.filter((x) => x === o).length / nKeys);
  return { moved, modMoved, load, space: SPACE };
}

/* ---------- CAP and PACELC ---------- */
export function partitionRead(policy: 'progress' | 'linearizable') {
  const a: number = 8, b: number = 7; // A accepted 8 during the cut, B never heard of it
  return policy === 'progress' ? { a, read: b as number | null, respects: b === a } : { a, read: null as number | null, respects: true };
}
export const remoteAckMs = (oneWay: number, flush = 2) => oneWay + flush + oneWay;
export const localAckMs = (flush = 2) => flush;

/* ---------- quorum, retries, sagas ---------- */
export const majority = (n: number) => Math.floor(n / 2) + 1;
export const sideCanCommit = (side: number, n: number) => side >= majority(n);
export const retryAmplification = (attempts: number, depth: number) => Math.pow(attempts, depth);
export const SAGA = ['reserve seat', 'charge card', 'issue ticket'];
export const SAGA_UNDO = ['release seat', 'refund card', 'void ticket'];
export function sagaRun(failAt: number | null) {
  const log: { step: string; kind: 'do' | 'fail' | 'undo' }[] = [];
  for (let i = 0; i < SAGA.length; i++) {
    if (i === failAt) { log.push({ step: SAGA[i], kind: 'fail' }); for (let j = i - 1; j >= 0; j--) log.push({ step: SAGA_UNDO[j], kind: 'undo' }); return log; }
    log.push({ step: SAGA[i], kind: 'do' });
  }
  return log;
}

/* ---------- locks, leases, fencing ---------- */
export interface LockEvent { t: number; who: 'A' | 'B'; epoch: number; value: string; accepted: boolean }
/** A holds a 30 s lease with epoch 7, pauses until t=40; B acquires epoch 8 at t=30 and writes at t=35; A's late write lands at t=40. */
export function fencedWrites(fence: boolean) {
  let stored = 'v0', highest = 0;
  const events = [{ t: 35, who: 'B' as const, epoch: 8, value: 'B-write' }, { t: 40, who: 'A' as const, epoch: 7, value: 'A-stale' }];
  const out: LockEvent[] = events.map((e) => {
    const accepted = !fence || e.epoch >= highest;
    if (accepted) { stored = e.value; highest = Math.max(highest, e.epoch); }
    return { ...e, accepted };
  });
  return { stored, out };
}
export function lateRelease(compareToken: boolean) {
  let holder: string | null = 'token-B'; // A's lease expired, B now holds the lock
  const releaseBy = 'token-A';
  if (!compareToken || holder === releaseBy) holder = null;
  return holder;
}

/* ---------- idempotency ---------- */
export function debitRun(guarded: boolean, keys: string[]) {
  let balance = 100; const done = new Map<string, number>();
  const trace = keys.map((k) => {
    if (guarded && done.has(k)) return { key: k, balance, replay: true, result: done.get(k)! };
    balance -= 10; done.set(k, balance);
    return { key: k, balance, replay: false, result: balance };
  });
  return { balance, trace };
}
/** 40 retries with lognormal delays (median ~2 min, long tail); how many land after a record expired and charge again. */
export function retryDelays(n = 40) {
  let s = 12345; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return Array.from({ length: n }, () => {
    const g = Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
    return 120 * Math.exp(1.6 * g);
  });
}
export const duplicatesCharged = (retentionSec: number) => retryDelays().filter((d) => d > retentionSec).length;

/* ---------- delivery guarantees ---------- */
export type Order = 'progress-first' | 'effect-first' | 'atomic';
/**
 * Event 7 is handled by a worker that crashes after `crashAfter` durable steps (0, 1 or 2; 2 = no crash).
 * Recovery re-reads from the last progress mark and handles the event again; the atomic path commits
 * effect + identity + progress in one transaction and checks the identity before acting.
 */
export function crashRun(order: Order, crashAfter = 1) {
  const effects: number[] = []; let progress = false;
  const seq: ('effect' | 'progress' | 'both')[] = order === 'progress-first' ? ['progress', 'effect'] : order === 'effect-first' ? ['effect', 'progress'] : ['both'];
  const apply = (x: 'effect' | 'progress' | 'both') => { if (x !== 'progress') effects.push(7); if (x !== 'effect') progress = true; };
  seq.slice(0, Math.min(seq.length, crashAfter)).forEach(apply);
  if (!progress) seq.forEach(apply); // recovery replays from the last progress mark
  return effects;
}
export const CRASH_POINTS = ['before any write', 'after first write', 'after both writes'];
export const failureMatrix = (order: Order) => CRASH_POINTS.map((_, k) => crashRun(order, k).length);
