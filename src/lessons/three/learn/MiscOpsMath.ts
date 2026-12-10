/** Serving/MLOps toys: static vs continuous batching step simulation, and a semantic cache over toy embeddings. */

/** 8 requests, output lengths in decode steps, all queued at t = 0; batch has 4 slots */
export const MISC_REQS = [12, 3, 4, 9, 2, 6, 3, 5];
export type MiscSlot = { req: number; start: number; end: number; slot: number };
export function miscBatch(mode: 'static' | 'continuous', slots = 4) {
  const out: MiscSlot[] = [];
  if (mode === 'static') {
    let t = 0;
    for (let i = 0; i < MISC_REQS.length; i += slots) {
      const group = MISC_REQS.slice(i, i + slots);
      group.forEach((len, j) => out.push({ req: i + j, start: t, end: t + len, slot: j }));
      t += Math.max(...group);
    }
  } else {
    const free = Array.from({ length: slots }, () => 0);
    MISC_REQS.forEach((len, i) => {
      let s = 0; for (let j = 1; j < slots; j++) if (free[j] < free[s]) s = j;
      out.push({ req: i, start: free[s], end: free[s] + len, slot: s }); free[s] += len;
    });
  }
  const total = Math.max(...out.map((o) => o.end));
  const meanLatency = out.reduce((a, o) => a + o.end, 0) / out.length;
  const busy = MISC_REQS.reduce((a, b) => a + b, 0);
  return { out, total, meanLatency, util: busy / (total * slots) };
}

/** toy 3-d unit embeddings: [refund topic, shipping topic, negation/cancel intent] */
export const MISC_CACHE = [
  { q: "what's your refund policy", v: [0.95, 0.1, 0.05] },
  { q: 'cancel my order', v: [0.2, 0.55, 0.81] },
];
export const MISC_INCOMING = [
  { q: 'how do refunds work', v: [0.9, 0.2, 0.1], same: 0 },
  { q: 'where is my parcel', v: [0.1, 0.98, 0.05], same: -1 },
  { q: "don't cancel my order", v: [0.25, 0.6, 0.74], same: -1 },
];
const norm = (v: number[]) => Math.hypot(...v);
export const miscCos = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0) / (norm(a) * norm(b));
export function miscCacheLookup(thr: number) {
  return MISC_INCOMING.map((r) => {
    const sims = MISC_CACHE.map((c) => miscCos(r.v, c.v));
    const best = sims.indexOf(Math.max(...sims));
    const hit = sims[best] >= thr;
    return { ...r, sims, best, hit, correct: hit ? best === r.same : r.same === -1 };
  });
}
