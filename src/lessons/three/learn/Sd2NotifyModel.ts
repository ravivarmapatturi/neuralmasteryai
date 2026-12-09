/** Pure models for the notification-system companion: estimates, priority dispatch under a provider quota, receipts. */
export const DAILY = 50_000_000, BYTES_PER_INTENT = 400;
export const estimates = () => ({ avg: DAILY / 86400, peak: (DAILY / 86400) * 10, gbPerDay: (DAILY * BYTES_PER_INTENT) / 1e9 });

/** A 100,000-message campaign is queued at t=0; transactional messages arrive at `ongoing`/s; the provider accepts 1,000/s. */
export const QUOTA = 1000, CAMPAIGN = 100_000;
export function dispatch(separate: boolean, ongoing = 600, seconds = 1200) {
  // FIFO of batches {born, n, kind}
  let fifo: { born: number; n: number; kind: 'c' | 't' }[] = [{ born: 0, n: CAMPAIGN, kind: 'c' }];
  let tq: { born: number; n: number; kind?: 'c' | 't' }[] = [];
  let campaignDoneAt: number | null = null; let worstTxWait = 0; const series: { s: number; campaignLeft: number; txWait: number }[] = [];
  for (let s = 0; s < seconds; s++) {
    if (separate) tq.push({ born: s, n: ongoing }); else fifo.push({ born: s, n: ongoing, kind: 't' });
    let cap = QUOTA; let txWaitNow = 0;
    const take = (q: { born: number; n: number; kind?: 'c' | 't' }[], isTx: (b: { kind?: 'c' | 't' }) => boolean) => {
      while (cap > 0 && q.length) { const b = q[0]; const k = Math.min(cap, b.n); b.n -= k; cap -= k; if (isTx(b)) txWaitNow = Math.max(txWaitNow, s - b.born); if (b.n === 0) q.shift(); }
    };
    if (separate) { take(tq, () => true); take(fifo, () => false); } else take(fifo, (b) => b.kind === 't');
    worstTxWait = Math.max(worstTxWait, txWaitNow);
    const left = fifo.filter((b) => b.kind === 'c').reduce((a, b) => a + b.n, 0);
    if (left === 0 && campaignDoneAt === null) campaignDoneAt = s + 1;
    series.push({ s, campaignLeft: left, txWait: txWaitNow });
    if (campaignDoneAt !== null && s > campaignDoneAt + 20) break;
  }
  fifo = []; tq = [];
  return { campaignDoneAt, worstTxWait, series };
}

/** Provider receipts can arrive duplicated and out of order. States only move forward in this rank. */
export const RANK: Record<string, number> = { planned: 0, queued: 1, unknown: 2, accepted: 3, delivered: 4, bounced: 4 };
export const RECEIPTS = ['queued', 'unknown', 'accepted', 'delivered', 'accepted'];
export function foldReceipts(monotone: boolean) {
  let state = 'planned'; const trail: string[] = [];
  for (const r of RECEIPTS) { if (!monotone || RANK[r] >= RANK[state]) state = r; trail.push(state); }
  return { state, trail };
}

/** Intent identity: (event, recipient, channel, template version). */
export function planIntents(requests: [string, string, string, number][]) {
  const seen = new Set<string>(); return requests.map((r) => { const k = r.join('|'); const isNew = !seen.has(k); seen.add(k); return isNew; });
}
export const PLAN_REQUESTS: [string, string, string, number][] = [['e17', 'u3', 'email', 2], ['e17', 'u3', 'email', 2], ['e17', 'u3', 'push', 2]];
