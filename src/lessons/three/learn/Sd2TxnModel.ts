/**
 * Write skew on an on-call roster. Alice and Bob each run: read roster -> write own row off-duty if the other is present -> commit.
 * We enumerate every interleaving of the two 3-op transactions and execute it under three concurrency rules.
 */
export type Mode = 'snapshot' | 'serializable' | 'lock';
export type Op = { who: 'A' | 'B'; kind: 'read' | 'write' | 'commit' };
export interface Run { ops: Op[]; final: { A: boolean; B: boolean }; onCall: number; aborted: ('A' | 'B')[]; log: string[] }

export function interleavings(): Op[][] {
  const out: Op[][] = [];
  const kinds: Op['kind'][] = ['read', 'write', 'commit'];
  const rec = (a: number, b: number, acc: Op[]) => {
    if (a === 3 && b === 3) { out.push(acc); return; }
    if (a < 3) rec(a + 1, b, [...acc, { who: 'A', kind: kinds[a] }]);
    if (b < 3) rec(a, b + 1, [...acc, { who: 'B', kind: kinds[b] }]);
  };
  rec(0, 0, []);
  return out;
}

const other = (w: 'A' | 'B') => (w === 'A' ? 'B' : 'A');
const nm = (w: 'A' | 'B') => (w === 'A' ? 'Alice' : 'Bob');

export type Retry = 'whole' | 'last';
export function execute(ops: Op[], mode: Mode, retry: Retry = 'whole'): Run {
  const db = { A: true, B: true };
  const snap: Record<string, { A: boolean; B: boolean } | null> = { A: null, B: null };
  const leave: Record<string, boolean> = { A: false, B: false };
  const committed: Record<string, number> = { A: Infinity, B: Infinity };
  const readAt: Record<string, number> = { A: -1, B: -1 };
  const aborted: ('A' | 'B')[] = []; const log: string[] = [];
  // lock mode: the guard row is taken at read and held to commit, so the second reader waits -> equivalent to running serially
  if (mode === 'lock') {
    const first = ops[0].who;
    const order: Op[] = [...ops.filter((o) => o.who === first), ...ops.filter((o) => o.who !== first)];
    return { ...execute(order, 'snapshot'), ops };
  }
  ops.forEach((o, i) => {
    const w = o.who;
    if (o.kind === 'read') { snap[w] = { ...db }; readAt[w] = i; log.push(`${nm(w)} reads: ${nm(other(w))} ${snap[w]![other(w)] ? 'on call' : 'off'}`); }
    if (o.kind === 'write') { leave[w] = snap[w]![other(w)]; log.push(`${nm(w)} ${leave[w] ? 'writes own row: off duty' : 'stays'}`); }
    if (o.kind === 'commit') {
      const ot = other(w);
      // SSI: both read before the other committed and both wrote a row the other read -> dangerous cycle, abort this one
      const concurrent = committed[ot] !== Infinity && readAt[w] < committed[ot];
      if (mode === 'serializable' && concurrent && leave[w] && leave[ot] && committed[ot] !== Infinity) {
        aborted.push(w); log.push(`${nm(w)} commit fails: serialization failure (40001)`);
        if (retry === 'last') { if (leave[w]) db[w] = false; log.push(`${nm(w)} re-sends only the UPDATE: stale decision -> leaves`); }
        else { const s = { ...db }; leave[w] = s[ot]; if (leave[w]) db[w] = false; log.push(`${nm(w)} retries whole txn: ${nm(ot)} is ${s[ot] ? 'on call' : 'off'} -> ${leave[w] ? 'leaves' : 'stays'}`); }
        committed[w] = i; return;
      }
      if (leave[w]) db[w] = false;
      committed[w] = i; log.push(`${nm(w)} commits`);
    }
  });
  return { ops, final: { ...db }, onCall: Number(db.A) + Number(db.B), aborted, log };
}

export function summary(mode: Mode) {
  const runs = interleavings().map((o) => execute(o, mode));
  return { total: runs.length, zero: runs.filter((r) => r.onCall === 0).length, aborts: runs.filter((r) => r.aborted.length).length, runs };
}
/** The page's schedule: both read, then Alice writes+commits, then Bob writes+commits. */
export const PAGE_SCHEDULE: Op[] = [
  { who: 'A', kind: 'read' }, { who: 'B', kind: 'read' }, { who: 'A', kind: 'write' }, { who: 'A', kind: 'commit' }, { who: 'B', kind: 'write' }, { who: 'B', kind: 'commit' },
];
