/** Toy mechanics for the python concurrency-memory-and-performance companion. */

/* 1. scheduling 8 tasks under four executors (1 ms time steps).
 *    The GIL means only one thread runs Python bytecode at once; waiting on I/O releases it. */
export type Exec = 'sequential' | 'asyncio' | 'threads' | 'processes (4)';
export type Work = 'I/O-bound' | 'CPU-bound';
export const WORK: Record<Work, { cpu: number; io: number }[]> = {
  'I/O-bound': [{ cpu: 5, io: 0 }, { cpu: 0, io: 200 }, { cpu: 5, io: 0 }],
  'CPU-bound': [{ cpu: 200, io: 0 }],
};
export function schedule(exec: Exec, work: Work, tasks = 8) {
  const slots = exec === 'processes (4)' ? 4 : 1;
  const startup = exec === 'processes (4)' ? 40 : 0; // spawning workers + pickling
  const segs = Array.from({ length: tasks }, () => WORK[work].map((s) => ({ ...s })));
  const pos = new Array(tasks).fill(0), done = new Array(tasks).fill(-1);
  const lanes: { task: number; t: number; kind: 'cpu' | 'io' }[] = [];
  let t = 0;
  while (done.some((d) => d < 0) && t < 10000) {
    if (t >= startup) {
      // which tasks may run now?
      const eligible = exec === 'sequential' ? [done.findIndex((d) => d < 0)] : segs.map((_, i) => i).filter((i) => done[i] < 0);
      const gilBusy = new Set<number>(); // one GIL per process; 8 tasks on 4 worker processes = 2 per worker
      for (const i of eligible) {
        if (i < 0) continue;
        const s = segs[i][pos[i]];
        const gil = slots > 1 ? Math.floor(i / 2) : 0;
        if (s.cpu > 0) {
          if (gilBusy.has(gil)) continue;
          gilBusy.add(gil); s.cpu--; lanes.push({ task: i, t, kind: 'cpu' });
        } else if (s.io > 0) { s.io--; lanes.push({ task: i, t, kind: 'io' }); }
        if (s.cpu <= 0 && s.io <= 0) { pos[i]++; if (pos[i] >= segs[i].length) done[i] = t + 1; }
      }
    }
    t++;
  }
  return { makespan: Math.max(...done), lanes };
}

/* 2. reference counting + CPython's cycle detector (gc_refs = refcount − references from tracked objects) */
export type Obj = { id: string; refs: string[] };
export const OBJS: Obj[] = [{ id: 'model', refs: ['opt'] }, { id: 'opt', refs: ['model'] }, { id: 'cfg', refs: [] }, { id: 'logger', refs: ['cfg'] }];
export function gcState(externals: string[]) {
  const rc: Record<string, number> = {};
  for (const o of OBJS) rc[o.id] = externals.filter((e) => e === o.id).length;
  for (const o of OBJS) for (const r of o.refs) rc[r]++;
  // refcount frees: anything with rc 0 is freed immediately, recursively
  const alive = new Set(OBJS.map((o) => o.id));
  let changed = true;
  while (changed) {
    changed = false;
    for (const o of OBJS) if (alive.has(o.id) && rc[o.id] === 0) { alive.delete(o.id); for (const r of o.refs) rc[r]--; changed = true; }
  }
  const afterRefcount = [...alive];
  // cycle detector over survivors
  const gcRefs: Record<string, number> = {};
  for (const id of alive) gcRefs[id] = rc[id];
  for (const o of OBJS) if (alive.has(o.id)) for (const r of o.refs) if (alive.has(r)) gcRefs[r]--;
  const reachable = new Set(Object.keys(gcRefs).filter((id) => gcRefs[id] > 0));
  let grew = true;
  while (grew) { grew = false; for (const o of OBJS) if (reachable.has(o.id)) for (const r of o.refs) if (alive.has(r) && !reachable.has(r)) { reachable.add(r); grew = true; } }
  return { rc, afterRefcount, gcRefs, collected: afterRefcount.filter((id) => !reachable.has(id)) };
}

/* 3. cost model: interpreted loop vs one vectorized call (illustrative per-element costs) */
export const LOOP_NS = 50, VEC_NS = 1, CALL_US = 5;
export const loopMs = (n: number) => (n * (LOOP_NS + VEC_NS)) / 1e6;
export const vecMs = (n: number) => CALL_US / 1e3 + (n * VEC_NS) / 1e6;
