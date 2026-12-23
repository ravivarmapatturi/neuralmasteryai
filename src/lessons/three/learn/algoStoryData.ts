/**
 * Every number of the Algorithms & Data Structures lesson. One running example: a tiny language assistant that
 * reads a sentence, splits it into tokens (BPE merges, a prefix trie), looks tokens up (hash map), retrieves
 * similar documents (nearest-neighbour search), scores the next word (top-k heap) and learns (computation graph).
 * Everything is computed by really running the algorithm here: counted operations, no estimates, no randomness
 * except seeded generators.
 */
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
export const ceilLog2 = (n: number) => Math.ceil(Math.log2(n));

/* ---------- vocabulary shared by search, hash, heap ---------- */
export const VOCAB = ['ant', 'bat', 'cat', 'dog', 'eel', 'fox', 'gnu', 'hen', 'ibis', 'jay', 'kiwi', 'lynx', 'mole', 'newt', 'owl', 'pig'];
const r0 = rng(5);
export const ARRIVAL = VOCAB.map((w) => ({ w, k: r0() })).sort((a, b) => a.k - b.k).map((x) => x.w);
export const FINDS = ['owl', 'ant', 'zebra'] as const;
export type Find = (typeof FINDS)[number];
/** looks a linear scan makes (a missing word costs every look) */
export const linearLooks = (w: string) => { const i = ARRIVAL.indexOf(w); return i < 0 ? ARRIVAL.length : i + 1; };

/* ---------- 2. Big-O: operation counts of real algorithms ---------- */
export type SortTrace = { arr: number[]; a: number; b: number; done?: boolean }[];
export function binarySteps(arr: string[], target: string) {
  const out: { lo: number; hi: number; mid: number }[] = [];
  let lo = 0, hi = arr.length - 1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; out.push({ lo, hi, mid }); if (arr[mid] === target) break; if (arr[mid] < target) lo = mid + 1; else hi = mid - 1; }
  return out;
}
const numbers = (n: number, seed: number) => { const r = rng(seed); return Array.from({ length: n }, () => Math.floor(r() * 90) + 10); };
export function bubbleTrace(input: number[]): SortTrace {
  const x = [...input]; const tr: SortTrace = [];
  for (let i = 0; i < x.length; i++) for (let j = 0; j < x.length - 1 - i; j++) { tr.push({ arr: [...x], a: j, b: j + 1 }); if (x[j] > x[j + 1]) [x[j], x[j + 1]] = [x[j + 1], x[j]]; }
  tr.push({ arr: [...x], a: -1, b: -1, done: true }); return tr;
}
export function insertionTrace(input: number[]): SortTrace {
  const x = [...input]; const tr: SortTrace = [];
  for (let i = 1; i < x.length; i++) { let j = i; while (j > 0) { tr.push({ arr: [...x], a: j - 1, b: j }); if (x[j - 1] > x[j]) { [x[j - 1], x[j]] = [x[j], x[j - 1]]; j--; } else break; } }
  tr.push({ arr: [...x], a: -1, b: -1, done: true }); return tr;
}
export function mergeTrace(input: number[]): SortTrace {
  const x = [...input]; const tr: SortTrace = [];
  const rec = (lo: number, hi: number) => {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1; rec(lo, mid); rec(mid, hi);
    const L = x.slice(lo, mid), R = x.slice(mid, hi); let i = 0, j = 0, k = lo;
    while (i < L.length && j < R.length) { tr.push({ arr: [...x], a: lo + i, b: mid + j }); if (L[i] <= R[j]) x[k++] = L[i++]; else x[k++] = R[j++]; }
    while (i < L.length) x[k++] = L[i++];
    while (j < R.length) x[k++] = R[j++];
  };
  rec(0, x.length); tr.push({ arr: [...x], a: -1, b: -1, done: true }); return tr;
}
export function quickTrace(input: number[]): SortTrace {
  const x = [...input]; const tr: SortTrace = [];
  const rec = (lo: number, hi: number) => {
    if (lo >= hi) return;
    const piv = x[hi]; let i = lo;
    for (let j = lo; j < hi; j++) { tr.push({ arr: [...x], a: j, b: hi }); if (x[j] < piv) { [x[i], x[j]] = [x[j], x[i]]; i++; } }
    [x[i], x[hi]] = [x[hi], x[i]]; rec(lo, i - 1); rec(i + 1, hi);
  };
  rec(0, x.length - 1); tr.push({ arr: [...x], a: -1, b: -1, done: true }); return tr;
}
const cmpOf = (t: SortTrace) => t.length - 1;
export const countsAt = (n: number) => {
  const a = numbers(n, 21), missing = Array.from({ length: n }, (_, i) => `w${String(i).padStart(3, '0')}`);
  return { n, linear: n, binary: binarySteps(missing, 'zzz').length, bubble: cmpOf(bubbleTrace(a)), merge: cmpOf(mergeTrace(a)), quad: n * n, nlogn: n * Math.log2(n), log: Math.log2(n) };
};
export const BIGO_NS = [8, 16, 32] as const;
export const BIGO_MAX = 32, BIGO_YMAX = 140;
export const bigoFn = { lin: (n: number) => n, log: (n: number) => Math.log2(Math.max(1, n)), nlogn: (n: number) => n * Math.log2(Math.max(1, n)), quad: (n: number) => n * n };
/** last n (step 0.05) at which f still fits under the chart's top */
export const fitN = (f: (n: number) => number) => { let n = 1; while (n < BIGO_MAX && f(n + 0.05) <= BIGO_YMAX) n += 0.05; return n; };

/* ---------- 3. arrays vs linked lists ---------- */
export const BUF = ARRIVAL.slice(0, 12);
const rLay = rng(9);
/** where each list node happens to sit in memory (a shuffled slot per node) */
export const LIST_ADDR = (() => { const slots = Array.from({ length: 12 }, (_, i) => 200 + 8 * i); for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rLay() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; } return slots; })();
export const ARR_BASE = 100, ARR_STRIDE = 8;
export type MemOp = 'read' | 'front' | 'middle';
export const MEM_K = 9, MEM_MID = 6;
/** one event per memory operation: the cell (array) or node (list, -1 = the new node) it touches */
export const MEM_EV: Record<MemOp, { arr: number[]; list: number[]; arrNote: string; listNote: string }> = {
  read: { arr: [MEM_K], list: Array.from({ length: MEM_K + 1 }, (_, i) => i), arrNote: `address = ${ARR_BASE} + ${MEM_K} × ${ARR_STRIDE} = ${ARR_BASE + MEM_K * ARR_STRIDE}: one jump`, listNote: `follow ${MEM_K} pointers from the head` },
  front: { arr: [...Array.from({ length: 12 }, (_, i) => 11 - i), 0], list: [-1, 0], arrNote: 'shift all 12 words right, then write', listNote: 'new node, point the head at it' },
  middle: { arr: [...Array.from({ length: 12 - MEM_MID }, (_, i) => 11 - i), MEM_MID], list: [...Array.from({ length: MEM_MID }, (_, i) => i), -1, MEM_MID - 1], arrNote: `shift the last ${12 - MEM_MID}, then write`, listNote: `walk ${MEM_MID} nodes, then 2 writes` },
};
export const memCost = (op: MemOp) => ({ arr: MEM_EV[op].arr.length, list: MEM_EV[op].list.length });

/* ---------- 4. hash map ---------- */
export const hashOf = (w: string, b: number) => [...w].reduce((s, c) => s + c.charCodeAt(0), 0) % b;
export const HASH_SIZES = [4, 8, 16] as const;
export const hashTable = (b: number) => {
  const buckets: string[][] = Array.from({ length: b }, () => []);
  for (const w of ARRIVAL) buckets[hashOf(w, b)].push(w);
  const probes = ARRIVAL.map((w) => buckets[hashOf(w, b)].indexOf(w) + 1);
  return { buckets, load: ARRIVAL.length / b, maxChain: Math.max(...buckets.map((x) => x.length)), empty: buckets.filter((x) => x.length === 0).length, avgProbes: probes.reduce((s, v) => s + v, 0) / probes.length };
};
export const HASH_ZEBRA = (b: number) => ({ bucket: hashOf('zebra', b), probes: Math.max(1, hashTable(b).buckets[hashOf('zebra', b)].length) });

/* ---------- 5. stack and queue ---------- */
export const SEQ = ['the', 'cat', 'sat', 'on', 'mat'];

/* ---------- 6. BFS and DFS ---------- */
export const GN = ['0', '1', '2', '3', '4', '5', '6', '7', '8'];
export const GPOS: [number, number][] = [[0.5, 1.75], [-0.6, 0.55], [0.5, 0.45], [1.7, 0.55], [-0.6, -0.9], [0.55, -0.9], [2.4, -0.2], [0.0, -1.95], [1.8, -1.55]];
export const GEDGES: [number, number][] = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 5], [3, 6], [4, 7], [5, 7], [6, 8], [7, 8]];
export const GADJ = GN.map((_, i) => GEDGES.filter((e) => e.includes(i)).map((e) => (e[0] === i ? e[1] : e[0])).sort((a, b) => a - b));
export const GOAL = 8;
export type Walk = { node: number; frontier: number[]; seen: number[]; parent: number }[];
export function walk(kind: 'bfs' | 'dfs', start = 0): Walk {
  const out: Walk = []; const seen: number[] = [];
  const front: { n: number; p: number }[] = [{ n: start, p: -1 }];
  while (front.length) {
    const cur = kind === 'bfs' ? front.shift()! : front.pop()!;
    if (seen.includes(cur.n)) continue;
    seen.push(cur.n);
    const nb = GADJ[cur.n].filter((v) => !seen.includes(v) && !front.some((f) => f.n === v && kind === 'bfs'));
    const push = kind === 'bfs' ? nb : [...nb].reverse();
    for (const v of push) front.push({ n: v, p: cur.n });
    out.push({ node: cur.n, frontier: front.map((f) => f.n), seen: [...seen], parent: cur.p });
    if (cur.n === GOAL) break;
  }
  return out;
}
export const WALKS = { bfs: walk('bfs'), dfs: walk('dfs') };
export const walkPath = (w: Walk) => {
  const par = new Map<number, number>(); for (const s of w) par.set(s.node, s.parent);
  const p: number[] = []; let n = GOAL; while (n !== -1 && par.has(n)) { p.unshift(n); n = par.get(n)!; } return p;
};

/* ---------- 7. binary search ---------- */
export const BIN = Object.fromEntries(FINDS.map((f) => [f, binarySteps(VOCAB, f)])) as Record<Find, ReturnType<typeof binarySteps>>;

/* ---------- 8. sorting ---------- */
export const SORT_INPUT = numbers(16, 33);
export type SortKind = 'bubble' | 'insertion' | 'merge' | 'quick';
export const SORT_KINDS: SortKind[] = ['bubble', 'insertion', 'merge', 'quick'];
export const SORT_NAME: Record<SortKind, string> = { bubble: 'bubble sort', insertion: 'insertion sort', merge: 'merge sort', quick: 'quick sort' };
export const SORT_BIGO: Record<SortKind, string> = { bubble: 'O(n²)', insertion: 'O(n²)', merge: 'O(n log n)', quick: 'O(n log n) typical' };
export const SORT_TRACE: Record<SortKind, SortTrace> = { bubble: bubbleTrace(SORT_INPUT), insertion: insertionTrace(SORT_INPUT), merge: mergeTrace(SORT_INPUT), quick: quickTrace(SORT_INPUT) };
export const SORT_COUNT = Object.fromEntries(SORT_KINDS.map((k) => [k, cmpOf(SORT_TRACE[k])])) as Record<SortKind, number>;

/* ---------- 9. heap: top-k next-word logits ---------- */
const rL = rng(14);
export const LOGITS = VOCAB.map((w) => ({ w, v: Math.round((rL() * 9 - 2.5) * 10) / 10 }));
export type HeapEv = { i: number; heap: { w: string; v: number }[]; note: string; cmp: number };
export function heapTrace(k: number): HeapEv[] {
  const h: { w: string; v: number }[] = []; let cmp = 0; const ev: HeapEv[] = [];
  const up = (i: number) => { while (i > 0) { const p = (i - 1) >> 1; cmp++; if (h[p].v > h[i].v) { [h[p], h[i]] = [h[i], h[p]]; i = p; } else break; } };
  const down = (i: number) => { for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length) { cmp++; if (h[l].v < h[m].v) m = l; } if (r < h.length) { cmp++; if (h[r].v < h[m].v) m = r; } if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } };
  LOGITS.forEach((c, i) => {
    let note: string;
    if (h.length < k) { h.push(c); up(h.length - 1); note = `heap not full: add ${c.w}`; }
    else { cmp++; if (c.v > h[0].v) { note = `${c.v} beats the top ${h[0].v}: replace it and sift down`; h[0] = c; down(0); } else note = `${c.v} is not above the top ${h[0].v}: skip`; }
    ev.push({ i, heap: h.map((x) => ({ ...x })), note, cmp });
  });
  return ev;
}
export const HEAP_KS = [3, 5] as const;
export const HEAP_TR = { 3: heapTrace(3), 5: heapTrace(5) } as Record<3 | 5, HeapEv[]>;
export const SORT_ALL_CMP = cmpOf(mergeTrace(LOGITS.map((l) => Math.round(l.v * 10))));
export const TOPK_FINAL = (k: 3 | 5) => [...LOGITS].sort((a, b) => b.v - a.v).slice(0, k);

/* ---------- 10. BPE merges ---------- */
export const CORPUS: { word: string; n: number }[] = [{ word: 'low', n: 5 }, { word: 'lower', n: 2 }, { word: 'newest', n: 6 }, { word: 'widest', n: 3 }];
export type BpeRound = { pairs: { pair: string; n: number }[]; merged: string; a: string; b: string; count: number; segs: string[][]; vocab: string[] };
export const BPE = (() => {
  let segs = CORPUS.map((c) => [...c.word]);
  const base = [...new Set(CORPUS.flatMap((c) => [...c.word]))].sort();
  const vocab = [...base]; const rounds: BpeRound[] = [];
  const start = segs.map((s) => [...s]);
  for (let m = 0; m < 7; m++) {
    const cnt = new Map<string, number>();
    segs.forEach((s, wi) => { for (let i = 0; i < s.length - 1; i++) { const k = `${s[i]}\u0001${s[i + 1]}`; cnt.set(k, (cnt.get(k) ?? 0) + CORPUS[wi].n); } });
    const list = [...cnt.entries()]; let best = list[0];
    for (const e of list) if (e[1] > best[1]) best = e;
    const [a, b] = best[0].split('\u0001');
    segs = segs.map((s) => { const o: string[] = []; for (let i = 0; i < s.length; i++) { if (i < s.length - 1 && s[i] === a && s[i + 1] === b) { o.push(a + b); i++; } else o.push(s[i]); } return o; });
    vocab.push(a + b);
    rounds.push({ pairs: list.sort((x, y) => y[1] - x[1]).slice(0, 4).map(([p, n]) => ({ pair: p.replace('\u0001', ' + '), n })), merged: a + b, a, b, count: best[1], segs: segs.map((s) => [...s]), vocab: [...vocab] });
  }
  return { start, base, rounds, vocab, merges: rounds.map((r) => [r.a, r.b] as [string, string]) };
})();
export const corpusTokens = (segs: string[][]) => segs.reduce((s, w, i) => s + w.length * CORPUS[i].n, 0);

/* ---------- 11. prefix trie over the BPE vocabulary ---------- */
export type TNode = { id: string; ch: string; depth: number; x: number; end: boolean; parent: string | null };
export const TRIE = (() => {
  const toks = BPE.vocab;
  const ids = new Set<string>(['']);
  for (const t of toks) for (let i = 1; i <= t.length; i++) ids.add(t.slice(0, i));
  const kids = (p: string) => [...ids].filter((q) => q.length === p.length + 1 && q.startsWith(p)).sort();
  let leaf = 0; const nodes: TNode[] = [];
  const place = (id: string, parent: string | null): number => {
    const ks = kids(id); const idx = nodes.length; nodes.push({ id, ch: id.slice(-1), depth: id.length, x: 0, end: toks.includes(id), parent });
    if (!ks.length) nodes[idx].x = leaf++; else { const xs = ks.map((k) => place(k, id)); nodes[idx].x = (xs[0] + xs[xs.length - 1]) / 2; }
    return nodes[idx].x;
  };
  place('', null);
  return { nodes, leaves: leaf, maxDepth: Math.max(...nodes.map((n) => n.depth)) };
})();
export const TRIE_WORDS = ['lowest', 'newer', 'wider'] as const;
/** greedy longest match through the trie; counts the trie nodes touched and, for contrast, the vocabulary entries a flat scan would compare */
export function tokenize(word: string) {
  const out: { tok: string; path: string[] }[] = []; let touched = 0, pos = 0;
  const ids = new Set(TRIE.nodes.map((n) => n.id));
  while (pos < word.length) {
    let cur = '', best = '', path: string[] = [], bestPath: string[] = [];
    for (let i = pos; i < word.length; i++) { const nx = cur + word[i]; if (!ids.has(nx)) break; touched++; cur = nx; path.push(cur); if (BPE.vocab.includes(cur)) { best = cur; bestPath = [...path]; } }
    if (!best) { best = word[pos]; bestPath = [best]; }
    out.push({ tok: best, path: bestPath }); pos += best.length;
  }
  return { toks: out, touched, scan: out.length * BPE.vocab.length };
}

/* ---------- 12. Dijkstra on a small route graph ---------- */
export const DN = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
export const DPOS: [number, number][] = [[-0.6, 0], [0.5, 1.45], [0.5, -1.45], [1.9, 0.6], [1.9, -1.0], [3.4, 1.2], [3.6, -0.5]];
export const DEDGES: [number, number, number][] = [[0, 1, 4], [0, 2, 2], [1, 2, 1], [1, 3, 5], [2, 3, 8], [2, 4, 10], [3, 4, 2], [3, 5, 6], [4, 6, 3], [5, 6, 1]];
export type DEv = { node: number; dist: number[]; heap: { n: number; d: number }[]; relax: { to: number; nd: number; better: boolean }[]; settled: number[]; prev: number[] };
export const DIJK = (() => {
  const dist = DN.map(() => Infinity), prev = DN.map(() => -1), settled: number[] = []; dist[0] = 0;
  let heap = [{ n: 0, d: 0 }]; const ev: DEv[] = [];
  while (heap.length) {
    heap.sort((a, b) => a.d - b.d || a.n - b.n); const cur = heap.shift()!;
    if (settled.includes(cur.n)) continue;
    settled.push(cur.n); const relax: DEv['relax'] = [];
    for (const [a, b, w] of DEDGES) {
      const to = a === cur.n ? b : b === cur.n ? a : -1; if (to < 0 || settled.includes(to)) continue;
      const nd = dist[cur.n] + w; const better = nd < dist[to]; relax.push({ to, nd, better });
      if (better) { dist[to] = nd; prev[to] = cur.n; heap.push({ n: to, d: nd }); }
    }
    ev.push({ node: cur.n, dist: [...dist], heap: heap.map((h) => ({ ...h })).sort((a, b) => a.d - b.d), relax, settled: [...settled], prev: [...prev] });
  }
  return ev;
})();
export const DIJK_FINAL = DIJK[DIJK.length - 1];
export const dijkPath = (to: number) => { const p: number[] = []; let n = to; while (n >= 0) { p.unshift(n); n = DIJK_FINAL.prev[n]; } return p; };

/* ---------- 13. computation graph, topological order, backprop ---------- */
export const CG = {
  names: ['x', 'w', 'b', 'y', 'p', 'r', 'z', 'e', 'sq', 'L'],
  pos: [[-1.2, 1.5], [-1.2, 0.5], [-1.2, -0.5], [-1.2, -1.5], [0.0, 1.0], [0.0, -0.35], [1.25, 0.0], [2.45, 0.0], [3.55, 0.65], [4.55, 0.0]] as [number, number][],
  edges: [[0, 4], [1, 4], [4, 6], [2, 6], [6, 7], [3, 7], [7, 8], [1, 5], [8, 9], [5, 9]] as [number, number][],
  op: ['', '', '', '', 'w·x', 'w²', 'p+b', 'z−y', 'e²', 'sq+r'],
};
export const CG_VAL = (() => { const x = 2, w = 1.5, b = 0.5, y = 4; const p = w * x, z = p + b, e = z - y, sq = e * e, r = w * w, L = sq + r; return [x, w, b, y, p, r, z, e, sq, L]; })();
export const CG_GRAD = (() => {
  const v = CG_VAL, g = new Array(10).fill(0);
  g[9] = 1; g[8] = 1; g[5] = 1; g[7] = 2 * v[7] * g[8]; g[6] = g[7]; g[3] = -g[7]; g[4] = g[6]; g[2] = g[6];
  const wViaP = g[4] * v[0], wViaR = 2 * v[1] * g[5]; g[1] = wViaP + wViaR; g[0] = g[4] * v[1];
  return { g, wViaP, wViaR };
})();
export type KahnEv = { node: number; indeg: number[]; queue: number[]; order: number[] };
export const KAHN = (() => {
  const indeg = CG.names.map((_, i) => CG.edges.filter((e) => e[1] === i).length), ev: KahnEv[] = [], order: number[] = [];
  const q = indeg.map((d, i) => (d === 0 ? i : -1)).filter((i) => i >= 0);
  const init = [...q];
  while (q.length) {
    const n = q.shift()!; order.push(n);
    for (const [a, b] of CG.edges) if (a === n) { indeg[b]--; if (indeg[b] === 0) q.push(b); }
    ev.push({ node: n, indeg: [...indeg], queue: [...q], order: [...order] });
  }
  return { ev, order, init, indeg0: CG.names.map((_, i) => CG.edges.filter((e) => e[1] === i).length) };
})();

/* ---------- 14. edit distance (dynamic programming) ---------- */
export const ED_A = 'sunny', ED_B = 'snowy';
export const ED = (() => {
  const n = ED_A.length, m = ED_B.length; const t: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  const from: ('diag' | 'up' | 'left' | 'base')[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill('base'));
  for (let i = 0; i <= n; i++) t[i][0] = i; for (let j = 0; j <= m; j++) t[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const sub = t[i - 1][j - 1] + (ED_A[i - 1] === ED_B[j - 1] ? 0 : 1), del = t[i - 1][j] + 1, ins = t[i][j - 1] + 1;
    t[i][j] = Math.min(sub, del, ins); from[i][j] = t[i][j] === sub ? 'diag' : t[i][j] === del ? 'up' : 'left';
  }
  const path: [number, number][] = []; let i = n, j = m; path.push([i, j]);
  while (i > 0 || j > 0) { const f = from[i][j]; if (i === 0) j--; else if (j === 0) i--; else if (f === 'diag') { i--; j--; } else if (f === 'up') i--; else j--; path.push([i, j]); }
  let calls = 0; const rec = (a: number, b: number): number => { calls++; if (a === 0) return b; if (b === 0) return a; return Math.min(rec(a - 1, b) + 1, rec(a, b - 1) + 1, rec(a - 1, b - 1) + (ED_A[a - 1] === ED_B[b - 1] ? 0 : 1)); };
  rec(n, m);
  return { t, from, path: path.reverse(), dist: t[n][m], cells: n * m, calls };
})();

/* ---------- 15. Viterbi ---------- */
export const VT = (() => {
  const tags = ['D', 'N', 'V'], words = ['the', 'dog', 'saw', 'the', 'cat', 'run'];
  const start = [0.6, 0.3, 0.1];
  const trans = [[0.1, 0.8, 0.1], [0.3, 0.2, 0.5], [0.4, 0.4, 0.2]];
  const emit: Record<string, number[]> = { the: [0.7, 0.001, 0.001], dog: [0.001, 0.4, 0.02], saw: [0.001, 0.05, 0.3], cat: [0.001, 0.4, 0.02], run: [0.001, 0.1, 0.25] };
  const T = words.length, S = tags.length;
  const best: number[][] = [], back: number[][] = [];
  best.push(tags.map((_, s) => start[s] * emit[words[0]][s])); back.push(tags.map(() => -1));
  let ops = S;
  for (let t = 1; t < T; t++) {
    const row: number[] = [], bp: number[] = [];
    for (let s = 0; s < S; s++) { let bv = -1, bi = 0; for (let p = 0; p < S; p++) { ops++; const v = best[t - 1][p] * trans[p][s]; if (v > bv) { bv = v; bi = p; } } row.push(bv * emit[words[t]][s]); bp.push(bi); }
    best.push(row); back.push(bp);
  }
  let s = best[T - 1].indexOf(Math.max(...best[T - 1])); const path = [s];
  for (let t = T - 1; t > 0; t--) { s = back[t][s]; path.unshift(s); }
  return { tags, words, start, trans, emit, best, back, path, prob: Math.max(...best[T - 1]), ops, paths: S ** T, T, S };
})();

/* ---------- 16. approximate nearest neighbour ---------- */
const rP = rng(77);
const gauss = () => (rP() + rP() + rP() + rP() - 2) * 0.9;
export const CENTRES: [number, number][] = [[1.8, 2], [5, 1.6], [8.2, 2.2], [2, 5], [5, 5.4], [8, 5], [3.4, 8.2], [7, 8.1]];
export const PTS: [number, number][] = CENTRES.flatMap(([cx, cy]) => Array.from({ length: 30 }, () => [cx + gauss(), cy + gauss()] as [number, number]));
export const dist2 = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const rQ = rng(101);
export const QUERIES: [number, number][] = Array.from({ length: 41 }, () => [rQ() * 10, rQ() * 9.5 + 0.2] as [number, number]);
const trueNN = (q: [number, number]) => { let bi = 0, bd = Infinity; PTS.forEach((p, i) => { const d = dist2(p, q); if (d < bd) { bd = d; bi = i; } }); return bi; };
export const IVF = (() => {
  let cen = CENTRES.map((_, c) => [...PTS[c * 30 + 15]] as [number, number]); let cell = PTS.map(() => 0);
  for (let it = 0; it < 8; it++) {
    cell = PTS.map((p) => { let bi = 0, bd = Infinity; cen.forEach((c, i) => { const d = dist2(p, c); if (d < bd) { bd = d; bi = i; } }); return bi; });
    cen = cen.map((c, i) => { const m = PTS.filter((_, j) => cell[j] === i); return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length] as [number, number] : c; });
  }
  return { cen, cell };
})();
export type AnnRes = { found: number; computed: number[]; path: number[]; cells: number[]; extra: number };
export type AnnKind = 'brute' | 'ivf1' | 'ivf2' | 'layers';
export const ANN_KINDS: AnnKind[] = ['brute', 'ivf1', 'ivf2', 'layers'];
export const ANN_NAME: Record<AnnKind, string> = { brute: 'brute force', ivf1: 'cells, probe 1', ivf2: 'cells, probe 2', layers: 'layers' };
const LAYER_STEP = [30, 6, 1];
const layerIdx = (l: number) => PTS.map((_, i) => i).filter((i) => i % LAYER_STEP[l] === 0);
const knn = (ids: number[], m: number) => new Map(ids.map((i) => [i, ids.filter((j) => j !== i).sort((a, b) => dist2(PTS[i], PTS[a]) - dist2(PTS[i], PTS[b]) || a - b).slice(0, m)]));
export const LAYERS = [layerIdx(0).map((i) => i), layerIdx(1), layerIdx(2)];
const LG = [knn(LAYERS[0], 4), knn(LAYERS[1], 5), knn(LAYERS[2], 8)];
export function annSearch(kind: AnnKind, q: [number, number]): AnnRes {
  const comp = new Set<number>(); const D = (i: number) => { comp.add(i); return dist2(PTS[i], q); };
  if (kind === 'brute') { let bi = 0, bd = Infinity; PTS.forEach((_, i) => { const d = D(i); if (d < bd) { bd = d; bi = i; } }); return { found: bi, computed: [...comp], path: [], cells: [], extra: 0 }; }
  if (kind === 'ivf1' || kind === 'ivf2') {
    const np = kind === 'ivf1' ? 1 : 2; const cd = IVF.cen.map((c) => dist2(c, q));
    const cells = cd.map((d, i) => ({ d, i })).sort((a, b) => a.d - b.d).slice(0, np).map((x) => x.i);
    let bi = -1, bd = Infinity; PTS.forEach((_, i) => { if (cells.includes(IVF.cell[i])) { const d = D(i); if (d < bd) { bd = d; bi = i; } } });
    return { found: bi, computed: [...comp], path: [], cells, extra: IVF.cen.length };
  }
  const path: number[] = []; let cur = LAYERS[0][0]; D(cur);
  const EF = [1, 3, 8];
  for (let l = 0; l < 3; l++) {
    const pool = [{ i: cur, d: dist2(PTS[cur], q) }]; const done = new Set<number>(), seen = new Set([cur]);
    for (;;) {
      const next = pool.filter((p) => !done.has(p.i)).sort((x, y) => x.d - y.d)[0];
      pool.sort((x, y) => x.d - y.d);
      if (!next || (pool.length >= EF[l] && next.d > pool[EF[l] - 1].d)) break;
      done.add(next.i); path.push(next.i);
      for (const nb of LG[l].get(next.i) ?? []) if (!seen.has(nb)) { seen.add(nb); pool.push({ i: nb, d: D(nb) }); }
    }
    pool.sort((x, y) => x.d - y.d); cur = pool[0].i;
  }
  return { found: cur, computed: [...comp], path, cells: [], extra: 0 };
}
export const ANN_STATS = Object.fromEntries(ANN_KINDS.map((k) => {
  const rs = QUERIES.map((q) => annSearch(k, q)); const ok = rs.filter((r, i) => r.found === trueNN(QUERIES[i])).length;
  return [k, { avg: rs.reduce((s, r) => s + r.computed.length + r.extra, 0) / rs.length, recall: ok / rs.length }];
})) as Record<AnnKind, { avg: number; recall: number }>;
export const ANN_Q = (() => {
  const good = QUERIES.findIndex((q) => annSearch('ivf1', q).found !== trueNN(q) && annSearch('ivf2', q).found === trueNN(q) && annSearch('layers', q).found === trueNN(q));
  const alt = QUERIES.findIndex((q) => annSearch('ivf1', q).found !== trueNN(q));
  const i = good >= 0 ? good : alt >= 0 ? alt : 0; return { i, q: QUERIES[i], truth: trueNN(QUERIES[i]), res: Object.fromEntries(ANN_KINDS.map((k) => [k, annSearch(k, QUERIES[i])])) as Record<AnnKind, AnnRes> };
})();

/* ---------- 17. attention pair counts ---------- */
export type AttnMode = 'full' | 'causal' | 'window';
export const ATTN_NS = [4, 8, 16] as const;
export const ATTN_WIN = 4;
export const attnCells = (n: number, m: AttnMode) => {
  const cells: [number, number][] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m === 'full' || (m === 'causal' && c <= r) || (m === 'window' && c <= r && r - c < ATTN_WIN)) cells.push([r, c]);
  return cells;
};
