/** Toy mechanics for the python language-fundamentals-and-oop companion (run with real JS generators, which share Python's semantics). */

/* 1. list pipeline vs generator pipeline: event trace + peak number of examples held in memory */
export type Ev = { op: 'read' | 'transform' | 'train'; i: number; live: number };
export function listPipeline(n: number): Ev[] {
  const ev: Ev[] = []; const raw: number[] = [];
  for (let i = 0; i < n; i++) { raw.push(i); ev.push({ op: 'read', i, live: raw.length }); }
  const done: number[] = [];
  for (const i of raw) { done.push(i); ev.push({ op: 'transform', i, live: raw.length + done.length }); }
  for (const i of done) ev.push({ op: 'train', i, live: raw.length + done.length });
  return ev;
}
export function generatorPipeline(n: number): Ev[] {
  const ev: Ev[] = []; let live = 0;
  function* read() { for (let i = 0; i < n; i++) { live = 1; ev.push({ op: 'read', i, live }); yield i; } }
  function* transform(src: Generator<number>) { for (const i of src) { ev.push({ op: 'transform', i, live }); yield i; } }
  for (const i of transform(read())) { ev.push({ op: 'train', i, live }); live = 0; }
  return ev;
}
export const peak = (ev: Ev[]) => ev.reduce((m, e) => Math.max(m, e.live), 0);

/* 2. C3 linearization (Python's MRO) */
export const CLASSES: Record<string, string[]> = { object: [], Base: ['object'], Logging: ['Base'], Checkpointing: ['Base'], Model: ['Logging', 'Checkpointing'] };
export function mro(cls: string): string[] {
  const parents = CLASSES[cls];
  if (!parents.length) return [cls];
  const seqs = [...parents.map((p) => mro(p)), [...parents]];
  const out = [cls];
  while (seqs.some((s) => s.length)) {
    const live = seqs.filter((s) => s.length);
    const head = live.map((s) => s[0]).find((h) => live.every((s) => !s.slice(1).includes(h)));
    if (!head) throw new Error('inconsistent MRO');
    out.push(head);
    for (const s of live) if (s[0] === head) s.shift();
  }
  return out;
}

/* 3. a decorator: memoization (functools.lru_cache) wrapped around a recursive function */
export function fibCalls(n: number, cached: boolean) {
  let calls = 0; const cache = new Map<number, number>();
  const raw = (k: number): number => { calls++; return k < 2 ? k : f(k - 1) + f(k - 2); };
  const f = cached ? (k: number) => { if (!cache.has(k)) cache.set(k, raw(k)); return cache.get(k)!; } : raw;
  const value = f(n);
  return { value, calls };
}
