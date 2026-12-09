/** Pure models for the WebSockets/SSE companion: replay windows, duplicate-safe apply, slow consumers. */
export const CURSOR = 41, LATEST = 45;
export function replay(cursor: number, latest: number, floor: number) {
  const required = Array.from({ length: latest - cursor }, (_, i) => cursor + 1 + i);
  const replayable = required.filter((e) => e >= floor);
  const missing = required.filter((e) => e < floor);
  return { required, replayable, missing, snapshotNeeded: missing.length > 0 };
}

export const REPLAYED = [42, 42, 43, 44, 45];
export function applyEvents(events: number[], dedupe: boolean, already = [41]) {
  const applied = new Set(already); const effects: number[] = [];
  for (const e of events) { if (dedupe && applied.has(e)) continue; effects.push(e); applied.add(e); }
  return { effects, cursor: Math.max(...applied) };
}

/** A room emits 50 updates/s over 5 keys (round robin); the client drains 30/s. Per-second buffer size for 10 s. */
export function slowConsumer(mode: 'queue' | 'coalesce', produced = 50, consumed = 30, seconds = 10, keys = 5, limit = 100) {
  let buf: number[] = []; let seq = 0; const rows: { s: number; buffered: number; overLimit: boolean }[] = [];
  for (let s = 1; s <= seconds; s++) {
    for (let i = 0; i < produced; i++) {
      const key = seq++ % keys;
      if (mode === 'coalesce') buf = buf.filter((k) => k !== key);
      buf.push(key);
    }
    buf.splice(0, Math.min(consumed, buf.length));
    rows.push({ s, buffered: buf.length, overLimit: buf.length > limit });
  }
  const firstOver = rows.find((r) => r.overLimit)?.s ?? null;
  return { rows, firstOver };
}
