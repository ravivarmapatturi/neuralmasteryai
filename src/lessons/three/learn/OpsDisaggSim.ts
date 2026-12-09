/** Toy mechanics for the disaggregation-prefix-caching-and-production companion. */
import { opsRng, pctl } from './OpsUtil.ts';

/* 1. a real radix tree over token ids (edges hold token runs; inserting splits edges) */
type RNode = { edge: number[]; kids: RNode[]; id: number };
let nextId = 0;
const mkNode = (edge: number[]): RNode => ({ edge, kids: [], id: nextId++ });
export function radixRun(reqs: number[][]) {
  nextId = 0;
  const root = mkNode([]);
  const out: { matched: number; total: number; nodes: number; tree: { path: string; len: number; depth: number }[] }[] = [];
  const count = (n: RNode): number => 1 + n.kids.reduce((s, k) => s + count(k), 0);
  const flat = (n: RNode, path: string, depth: number): { path: string; len: number; depth: number }[] =>
    n.kids.flatMap((k, i) => [{ path: `${path}${i}`, len: k.edge.length, depth }, ...flat(k, `${path}${i}.`, depth + 1)]);
  for (const seq of reqs) {
    let node = root, i = 0, matched = 0;
    for (;;) {
      const kid = node.kids.find((k) => k.edge[0] === seq[i]);
      if (!kid || i >= seq.length) break;
      let j = 0; while (j < kid.edge.length && i + j < seq.length && kid.edge[j] === seq[i + j]) j++;
      matched += j; i += j;
      if (j < kid.edge.length) { // split the edge
        const tail = mkNode(kid.edge.slice(j)); tail.kids = kid.kids; kid.edge = kid.edge.slice(0, j); kid.kids = [tail];
        node = kid; break;
      }
      node = kid;
    }
    if (i < seq.length) node.kids.push(mkNode(seq.slice(i)));
    out.push({ matched, total: seq.length, nodes: count(root) - 1, tree: flat(root, '', 0) });
  }
  return out;
}
const run = (start: number, len: number) => Array.from({ length: len }, (_, k) => start + k);
export const SEG = { sys: run(0, 1000), docA: run(10000, 2000), docB: run(20000, 1500), q1: run(30000, 3), a1q2: run(31000, 60), q3: run(32000, 5), sys2: run(40000, 800), q4: run(50000, 10) };
export const REQS = [
  { name: 'user 1: system + doc A + question', seq: [...SEG.sys, ...SEG.docA, ...SEG.q1] },
  { name: 'user 1, turn 2: same + answer + new question', seq: [...SEG.sys, ...SEG.docA, ...SEG.q1, ...SEG.a1q2] },
  { name: 'user 2: system + doc B + question', seq: [...SEG.sys, ...SEG.docB, ...SEG.q3] },
  { name: 'user 3: another app’s system prompt', seq: [...SEG.sys2, ...SEG.q4] },
];
export const MS_PER_TOKEN = 241.44 / 3003, OVERHEAD_MS = 1.2;
export const ttft = (newTokens: number) => OVERHEAD_MS + newTokens * MS_PER_TOKEN;

/* 2. colocated vs disaggregated: decode steps of 20 ms; prompts of 8,000 tokens arrive ~1/s and take 640 ms of prefill */
export function serve(mode: 'colocated' | 'disaggregated', seconds = 20, seed = 8) {
  const r = opsRng(seed);
  const arrivals: number[] = []; let t = 0;
  for (;;) { t += -Math.log(1 - r()); if (t > seconds) break; arrivals.push(t * 1000); }
  const prefillMs = 8000 * MS_PER_TOKEN;
  const kvBytes = 8000 * 131072, linkBps = 50e9; // 400 Gb/s fabric
  const transferMs = (kvBytes / linkBps) * 1000;
  const steps: { at: number; ms: number }[] = [];
  let now = 0, ai = 0;
  while (now < seconds * 1000) {
    let ms = 20;
    if (mode === 'colocated') while (ai < arrivals.length && arrivals[ai] <= now) { ms += prefillMs; ai++; } // prefill blocks the batch
    steps.push({ at: now, ms }); now += ms;
  }
  const tpot = steps.map((s) => s.ms);
  return { p50: pctl(tpot, 0.5), p99: pctl(tpot, 0.99), max: Math.max(...tpot), steps, transferMs, prefillMs, arrivals: arrivals.length };
}
