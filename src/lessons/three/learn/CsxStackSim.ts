/** Technology ecosystem toys: one chat request traced through the layers, availability of a serial stack, sync vs queued backend. */

export const LAYERS = [
  { name: 'Frontend', ms: 12, avail: 0.9995 },
  { name: 'Network', ms: 40, avail: 0.9999 },
  { name: 'Identity & Auth', ms: 8, avail: 0.999 },
  { name: 'API layer', ms: 5, avail: 0.9995 },
  { name: 'Backend & Messaging', ms: 10, avail: 0.999 },
  { name: 'Data layer', ms: 35, avail: 0.999 },
  { name: 'AI / ML layer', ms: 900, avail: 0.995 },
  { name: 'Infrastructure', ms: 0, avail: 0.9995 },
];
export type Path = 'cache hit' | 'full RAG answer';
/** On a cache hit the backend answers from Redis (2 ms) and data/ML layers are skipped. */
export function trace(path: Path) {
  const hops = LAYERS.map((l) => {
    if (path === 'cache hit' && (l.name === 'Data layer' || l.name === 'AI / ML layer')) return { ...l, ms: 0, skipped: true };
    if (path === 'cache hit' && l.name === 'Backend & Messaging') return { ...l, ms: l.ms + 2, skipped: false };
    return { ...l, skipped: false };
  });
  return { hops, total: hops.reduce((s, h) => s + h.ms, 0) };
}

/** Every layer is in the request path, so availabilities multiply; a second independent replica per layer gives 1-(1-a)^2. */
export function availability(redundant: boolean) {
  const per = LAYERS.map((l) => (redundant ? 1 - (1 - l.avail) ** 2 : l.avail));
  const total = per.reduce((p, a) => p * a, 1);
  return { per, total, downtimeHoursPerYear: (1 - total) * 365 * 24 };
}

/** A burst of 60 jobs in 3 s hits a backend that completes 10 jobs/s. Synchronous callers time out after 2 s; a queue accepts all. */
export type Mode = 'synchronous' | 'queue';
export function burst(mode: Mode) {
  const arrivals = [20, 20, 20, 0, 0, 0, 0, 0];
  const cap = 10, timeout = 2;
  let waiting: number[] = []; // arrival second of each waiting job
  const timeline: { s: number; backlog: number; done: number; failed: number }[] = [];
  let done = 0, failed = 0;
  arrivals.forEach((a, s) => {
    for (let k = 0; k < a; k++) waiting.push(s);
    if (mode === 'synchronous') {
      const keep = waiting.filter((at) => s - at < timeout);
      failed += waiting.length - keep.length; waiting = keep;
    }
    const n = Math.min(cap, waiting.length);
    waiting = waiting.slice(n); done += n;
    timeline.push({ s: s + 1, backlog: waiting.length, done, failed });
  });
  if (mode === 'synchronous') { failed += waiting.length; waiting = []; }
  return { timeline, done, failed, drainedAt: timeline.find((t) => t.backlog === 0 && t.s >= 3)?.s ?? -1 };
}
