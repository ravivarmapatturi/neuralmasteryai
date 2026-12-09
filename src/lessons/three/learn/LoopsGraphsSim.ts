/** Pure toy mechanics for the loops-and-graphs lesson (no React, runnable in node). */
export const mk = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** Returning only failed units vs returning the whole batch: Monte Carlo of worker calls per run. */
export function simulateCalls(mode: 'unit' | 'batch', p: number, units = 3, runs = 4000, seed = 5, maxRounds = 50): number {
  const r = mk(seed);
  let total = 0;
  for (let k = 0; k < runs; k++) {
    if (mode === 'unit') {
      for (let u = 0; u < units; u++) { let c = 0; do { c++; } while (r() < p && c < maxRounds); total += c; }
    } else {
      let rounds = 0, ok = false;
      while (!ok && rounds < maxRounds) { rounds++; ok = true; for (let u = 0; u < units; u++) if (r() < p) ok = false; }
      total += rounds * units;
    }
  }
  return total / runs;
}
export const exactUnit = (p: number, n = 3) => n / (1 - p);
export const exactBatch = (p: number, n = 3) => n / Math.pow(1 - p, n);
export const RETRY = [0.1, 0.3, 0.5].map((p) => ({ p, unit: simulateCalls('unit', p), batch: simulateCalls('batch', p), eu: exactUnit(p), eb: exactBatch(p) }));

/** The worked run from the page: rounds of worker calls with gate verdicts. */
export const SECTIONS = ['overview', 'pricing', 'risks'] as const;
export function runGraph() {
  const attempts: Record<string, number> = {};
  const rounds: { section: string; cited: boolean }[][] = [];
  let todo: string[] = [...SECTIONS];
  while (todo.length) {
    const round = todo.map((s) => { attempts[s] = (attempts[s] ?? 0) + 1; return { section: s, cited: !(s === 'pricing' && attempts[s] === 1) }; });
    rounds.push(round);
    todo = round.filter((d) => !d.cited).map((d) => d.section);
  }
  return { rounds, attempts, calls: Object.values(attempts).reduce((a, b) => a + b, 0) };
}
export const GRAPH_RUN = runGraph();

/** Real vs fake edges: same tasks, scheduled by typed order or by real data dependencies. */
export const TASKS = [
  { id: 'fetch docs', dur: 3, deps: [] as string[] },
  { id: 'summarise A', dur: 2, deps: ['fetch docs'] },
  { id: 'summarise B', dur: 2, deps: ['fetch docs'] },
  { id: 'write header', dur: 1, deps: [] as string[] },
  { id: 'compare A, B', dur: 1, deps: ['summarise A', 'summarise B'] },
];
export function schedule(real: boolean) {
  const start: Record<string, number> = {};
  let prevEnd = 0;
  for (const t of TASKS) {
    const s = real ? Math.max(0, ...t.deps.map((d) => start[d] + TASKS.find((x) => x.id === d)!.dur)) : prevEnd;
    start[t.id] = s; prevEnd = s + t.dur;
  }
  const makespan = Math.max(...TASKS.map((t) => start[t.id] + t.dur));
  return { start, makespan };
}
export const SEQ = schedule(false), DAG = schedule(true);
