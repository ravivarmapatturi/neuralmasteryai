/** Toy OS mechanics: a GIL scheduler, a lost-update race, and an LRU cache walk over an 8x8 matrix. */
export type Slot = 'cpu' | 'io' | 'ready' | 'start' | 'done';
export type Workload = 'CPU-bound' | 'I/O-bound';
export type Executor = '4 threads' | '4 processes';

const TASKS: Record<Workload, ('cpu' | 'io')[]> = {
  'CPU-bound': ['cpu', 'cpu', 'cpu', 'cpu'],
  'I/O-bound': ['cpu', 'io', 'io', 'io', 'cpu', 'io', 'io', 'io'],
};
export const WORKERS = 4;

/** Discrete-time scheduler. Threads share one GIL token for 'cpu' slots; processes get 4 cores but pay 1 startup slot. */
export function schedule(w: Workload, ex: Executor) {
  const plan = TASKS[w];
  const pos: number[] = Array(WORKERS).fill(0);
  const lanes: Slot[][] = Array.from({ length: WORKERS }, () => []);
  const tokens = ex === '4 threads' ? 1 : WORKERS;
  let t = 0, rr = 0;
  if (ex === '4 processes') { lanes.forEach((l) => l.push('start')); t = 1; }
  while (pos.some((p) => p < plan.length) && t < 100) {
    let free = tokens;
    const slot: Slot[] = Array(WORKERS).fill('done');
    for (let k = 0; k < WORKERS; k++) {
      const i = (rr + k) % WORKERS;
      if (pos[i] >= plan.length) continue;
      if (plan[pos[i]] === 'io') { slot[i] = 'io'; continue; }
      if (free > 0) { free--; slot[i] = 'cpu'; } else slot[i] = 'ready';
    }
    slot.forEach((s, i) => { lanes[i].push(s); if (s === 'cpu' || s === 'io') pos[i]++; });
    rr = (rr + 1) % WORKERS; t++;
  }
  const serial = WORKERS * plan.length;
  return { lanes, makespan: t, serial, speedup: serial / t };
}

/** Two threads each run counter += 1 three times as load / add / store; the OS switches every `q` micro-ops. */
export function race(locked: boolean, q = 2) {
  const ops = ['load', 'add', 'store'] as const;
  const trace: { id: 'A' | 'B'; op: string; counter: number; reg: number }[] = [];
  let counter = 0;
  const reg = { A: 0, B: 0 }, idx = { A: 0, B: 0 };
  let turn: 'A' | 'B' = 'A';
  const step = (who: 'A' | 'B') => {
    const op = ops[idx[who]++ % 3];
    if (op === 'load') reg[who] = counter; else if (op === 'add') reg[who] += 1; else counter = reg[who];
    trace.push({ id: who, op, counter, reg: reg[who] });
  };
  while (idx.A < 9 || idx.B < 9) {
    const quantum = locked ? 3 : q; // with a lock, the whole read-modify-write runs before the other thread may touch counter
    for (let k = 0; k < quantum; k++) if (idx[turn] < 9) step(turn);
    const other = turn === 'A' ? 'B' : 'A';
    if (idx[other] < 9) turn = other;
  }
  return { trace, final: counter, expected: 6 };
}

/** 8x8 float matrix stored row-major, 4 floats per cache line, LRU cache of 4 lines. */
export type Walk = 'row by row' | 'column by column';
export const HIT_NS = 1, MISS_NS = 100;
export function cacheWalk(walk: Walk) {
  const order: [number, number][] = [];
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) order.push(walk === 'row by row' ? [a, b] : [b, a]);
  const lru: number[] = [];
  const hits = order.map(([r, c]) => {
    const line = (r * 8 + c) >> 2;
    const i = lru.indexOf(line);
    if (i >= 0) { lru.splice(i, 1); lru.push(line); return true; }
    lru.push(line); if (lru.length > 4) lru.shift();
    return false;
  });
  const h = hits.filter(Boolean).length, m = 64 - h;
  return { order, hits, h, m, ns: h * HIT_NS + m * MISS_NS };
}
