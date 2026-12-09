/** Pure models for the Data Ownership companion: replica lag, hash-sharded hot keys, stale cache refill. */
import { sd2Rng } from './Sd2Util';

/* ---- replication: primary commits a new version every 100 ms; the replica replays it `lag` ms later ---- */
export const WRITE_EVERY = 100, WRITES = 10, READ_EVERY = 25, HORIZON = 1600;
export interface ReadProbe { t: number; primary: number; replica: number; stale: boolean }
export function replicaReads(lag: number): ReadProbe[] {
  const out: ReadProbe[] = [];
  for (let t = 0; t <= HORIZON; t += READ_EVERY) {
    const primary = Math.min(WRITES, Math.floor(t / WRITE_EVERY));
    const replica = Math.min(WRITES, Math.max(0, Math.floor((t - lag) / WRITE_EVERY)));
    out.push({ t, primary, replica, stale: replica < primary });
  }
  return out;
}
export const staleShare = (lag: number) => { const r = replicaReads(lag); return r.filter((p) => p.stale).length / r.length; };

/* ---- sharding: 1,000 keys hashed onto 4 shards, Zipf(1.1) traffic ---- */
export const KEYS = 1000, SHARDS = 4, REQUESTS = 100000;
const hash = (k: number) => { let h = (k + 1) * 2654435761; h = (h ^ (h >>> 16)) >>> 0; return h % SHARDS; };
export interface ShardStat { shard: number; keys: number; load: number; hotKey: boolean }
export function shardStats(): { shards: ShardStat[]; topKeyShare: number } {
  const w = Array.from({ length: KEYS }, (_, k) => 1 / (k + 1) ** 1.1);
  const tot = w.reduce((a, b) => a + b, 0);
  const r = sd2Rng(5);
  const shards = Array.from({ length: SHARDS }, (_, s) => ({ shard: s, keys: 0, load: 0, hotKey: hash(0) === s }));
  for (let k = 0; k < KEYS; k++) shards[hash(k)].keys++;
  // sample requests from the Zipf distribution
  const cdf: number[] = []; let acc = 0; for (const x of w) { acc += x / tot; cdf.push(acc); }
  let top = 0;
  for (let i = 0; i < REQUESTS; i++) {
    const u = r(); let lo = 0, hi = KEYS - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < u) lo = m + 1; else hi = m; }
    shards[hash(lo)].load++; if (lo === 0) top++;
  }
  return { shards, topKeyShare: top / REQUESTS };
}

/* ---- cache: a slow reader refills the cache with an old value after the writer deleted it ---- */
export interface CacheEvent { who: 'reader' | 'writer'; text: string; db: number; cache: number | null; rejected?: boolean }
export function cacheRace(fenced: boolean): CacheEvent[] {
  let db = 1; let cache: number | null = null; const ev: CacheEvent[] = [];
  const push = (who: CacheEvent['who'], text: string, rejected?: boolean) => ev.push({ who, text, db, cache, rejected });
  push('reader', 'cache miss');
  const readerSaw = db; push('reader', `reads DB: v${readerSaw}`);
  db = 2; push('writer', 'commits v2');
  cache = null; push('writer', 'deletes cache key');
  // reader finally writes what it read
  if (fenced && readerSaw < db) push('reader', `set v${readerSaw} refused (< v${db})`, true);
  else { cache = readerSaw; push('reader', `sets cache = v${readerSaw}`); }
  return ev;
}
