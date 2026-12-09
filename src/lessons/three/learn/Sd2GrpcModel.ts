/** Pure models for the gRPC companion: deadline propagation, stream backpressure, connection-level balancing. */
import { sd2Rng } from './Sd2Util';

export const BUDGET_MS = 200, GATEWAY_MS = 30, PREP_MS = 50;
/** The downstream call needs `work` ms. Returns when it stops and how much ran after the caller had already given up. */
export function deadlineChain(work: number, propagate: boolean) {
  const start = GATEWAY_MS + PREP_MS;
  const allowance = propagate ? BUDGET_MS - start : BUDGET_MS;
  const stopsAt = start + Math.min(work, allowance);
  const ok = start + work <= BUDGET_MS;
  return { start, allowance, stopsAt, ok, wastedMs: Math.max(0, stopsAt - BUDGET_MS) };
}

/** Producer 100 msg/s, consumer 60 msg/s, for 10 s; bounded queue rejects beyond `limit` (Infinity = unbounded). */
export function streamQueue(limit: number, produced = 100, consumed = 60, seconds = 10) {
  let q = 0; let rejected = 0; const rows: { s: number; queued: number; rejected: number }[] = [];
  for (let s = 1; s <= seconds; s++) {
    const offered = q + produced; const after = offered - Math.min(offered, consumed);
    const rej = Math.max(0, after - limit); rejected += rej; q = Math.min(limit, after);
    rows.push({ s, queued: q, rejected });
  }
  return rows;
}

/** 3 clients send 70% / 20% / 10% of 3,000 RPCs to 3 backends. */
export const CLIENT_SHARE = [0.7, 0.2, 0.1];
export function balance(perRequest: boolean, n = 3000, seed = 12) {
  const r = sd2Rng(seed); const load = [0, 0, 0]; let rr = 0;
  for (let i = 0; i < n; i++) {
    const u = r(); const client = u < 0.7 ? 0 : u < 0.9 ? 1 : 2;
    const backend = perRequest ? rr++ % 3 : client; // per-connection: each client's one HTTP/2 connection is pinned to one backend
    load[backend]++;
  }
  return load.map((l) => l / n);
}
