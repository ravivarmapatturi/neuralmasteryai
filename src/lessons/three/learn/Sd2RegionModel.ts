/** Pure models for the multi-region companion: commit latency, quorum survival, async failover exposure. */
import { sd2Rng } from './Sd2Util';

export const LOCAL_MS = 2, REMOTE_FLUSH_MS = 2;
export function commitLatency(oneWay: number, waitRemote: boolean) {
  const remote = 2 * oneWay + REMOTE_FLUSH_MS;
  return { local: LOCAL_MS, remote, ack: waitRemote ? Math.max(LOCAL_MS, remote) : LOCAL_MS };
}

export type Placement = Record<string, number>;
export const PLACEMENTS: Placement[] = [{ A: 2, B: 1 }, { A: 1, B: 1, C: 1 }];
export function quorum(p: Placement, lost: string | null) {
  const total = Object.values(p).reduce((a, b) => a + b, 0);
  const majority = Math.floor(total / 2) + 1;
  const survivors = total - (lost ? p[lost] ?? 0 : 0);
  return { total, majority, survivors, ok: survivors >= majority };
}

/** Writes are acknowledged every 20 ms by the primary; each reaches the remote copy after a jittered lag. Primary dies at 1,000 ms. */
export const WRITE_GAP = 20, FAIL_AT = 1000;
export function asyncFailover(lag: number, sync = false) {
  const r = sd2Rng(9);
  const writes: { t: number; arrives: number; lost: boolean }[] = [];
  for (let t = WRITE_GAP; t <= FAIL_AT; t += WRITE_GAP) {
    const arrives = t + (lag === 0 ? 0 : lag * (0.5 + r()));
    writes.push({ t, arrives, lost: !sync && arrives > FAIL_AT });
  }
  return { writes, lost: writes.filter((w) => w.lost).length, acked: writes.length };
}
