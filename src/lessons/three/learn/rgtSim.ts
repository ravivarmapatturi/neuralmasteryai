/**
 * Pure simulator for the types-of-RAG lesson, used by scripts/gen-rgt-runs.ts (the baked runs). Seeded; imports only the rng.
 * The world: NCO companies, each with one founder and one headquarters city, NCI cities each in one of NCY countries. Three kinds of one-sentence document:
 *   A  "P7 founded the company C7"      B  "the company C7 is based in T3"      C  "T3 is a city in Y1"
 * Three question kinds: S1 "which city is the company C7 based in" (1 document), M2 "which country is the company C7 based in" (2 documents),
 * M3 "which country is the company that P7 founded based in" (3 documents). A question is answered correctly when every gold document is among those read
 * (an assumption: a reader that has the evidence uses it). Three ways to gather documents:
 *   plain  the top K documents by word overlap with the question (idf-weighted)
 *   graph  an entity graph built by reading every document once (each document's link is missed with probability MISS), walked for H hops from the entity named
 *          in the question; every document behind a link walked is read
 *   loop   up to LMAX rounds of: retrieve the top TOPN unread documents for the current query, check, and (if not done) search again for the entities just found (each with a word for its type).
 *          The check follows the chain from the named entity to the answer type through the documents read; it wrongly says "enough" with probability CHK_ERR.
 * Cost: model calls, documents read, input tokens (PROMPT + question words + the words of every document the call is given) and latency (RETR_S per search,
 * CALL_S per model call, both assumed).
 */
import { rng } from './bandSim.ts';

export const NCO = 30, NCI = 10, NCY = 4, QPC = 30; // companies, cities, countries, questions per kind per world
export const K_PLAIN = 3, TOPN = 2, LMAX = 3, MISS = 0.1, CHK_ERR = 0.1;
export const PROMPT = 30, RETR_S = 0.1, CALL_S = 1.0;
export const STOP = new Set(['the', 'is', 'in', 'a', 'which', 'that', 'of']);

export type Doc = { id: number; kind: 'A' | 'B' | 'C'; text: string; a: string; b: string };
export type Kind = 'S1' | 'M2' | 'M3';
export type Q = { kind: Kind; text: string; anchor: string; answerType: 'T' | 'Y'; gold: number[] };
export type World = { docs: Doc[]; qs: Q[]; ct: number[]; cy: number[] };

export const words = (t: string) => t.toLowerCase().split(' ').filter(Boolean);
export const content = (t: string) => words(t).filter((w) => !STOP.has(w));
const nm = (p: string, i: number) => `${p}${String(i).padStart(2, '0')}`;

/** deterministic Fisher-Yates */
export function shuffled(r: () => number, n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function makeWorld(seed: number): World {
  const r = rng(seed * 7919 + 17);
  const ct = Array.from({ length: NCO }, () => Math.floor(r() * NCI)), cy = Array.from({ length: NCI }, () => Math.floor(r() * NCY));
  const raw: Omit<Doc, 'id'>[] = [];
  const idxA: number[] = [], idxB: number[] = [], idxC: number[] = [];
  for (let i = 0; i < NCO; i++) { idxA.push(raw.length); raw.push({ kind: 'A', text: `${nm('P', i)} founded the company ${nm('C', i)}`, a: nm('P', i), b: nm('C', i) }); }
  for (let i = 0; i < NCO; i++) { idxB.push(raw.length); raw.push({ kind: 'B', text: `the company ${nm('C', i)} is based in ${nm('T', ct[i])}`, a: nm('C', i), b: nm('T', ct[i]) }); }
  for (let j = 0; j < NCI; j++) { idxC.push(raw.length); raw.push({ kind: 'C', text: `${nm('T', j)} is a city in ${nm('Y', cy[j])}`, a: nm('T', j), b: nm('Y', cy[j]) }); }
  const order = shuffled(r, raw.length); // order[newPos] = old index
  const newOf = new Map<number, number>(order.map((old, pos) => [old, pos]));
  const docs: Doc[] = order.map((old, pos) => ({ ...raw[old], id: pos }));
  const qs: Q[] = [];
  for (const kind of ['S1', 'M2', 'M3'] as Kind[]) {
    const pick = shuffled(r, NCO).slice(0, QPC);
    for (const i of pick) {
      const a = newOf.get(idxA[i]) as number, b = newOf.get(idxB[i]) as number, c = newOf.get(idxC[ct[i]]) as number;
      if (kind === 'S1') qs.push({ kind, text: `which city is the company ${nm('C', i)} based in`, anchor: nm('C', i), answerType: 'T', gold: [b] });
      else if (kind === 'M2') qs.push({ kind, text: `which country is the company ${nm('C', i)} based in`, anchor: nm('C', i), answerType: 'Y', gold: [b, c] });
      else qs.push({ kind, text: `which country is the company that ${nm('P', i)} founded based in`, anchor: nm('P', i), answerType: 'Y', gold: [a, b, c] });
    }
  }
  return { docs, qs, ct, cy };
}

/* ---------- word-overlap retrieval ---------- */
export type Index = { df: Map<string, number>; n: number; toks: string[][] };
export function makeIndex(docs: Doc[]): Index {
  const toks = docs.map((d) => [...new Set(content(d.text))]);
  const df = new Map<string, number>();
  toks.forEach((t) => t.forEach((w) => df.set(w, (df.get(w) ?? 0) + 1)));
  return { df, n: docs.length, toks };
}
export const idf = (ix: Index, w: string) => Math.log((ix.n + 1) / ((ix.df.get(w) ?? 0) + 0.5));
export function scores(ix: Index, q: string[]) {
  const qs = new Set(q);
  return ix.toks.map((t) => t.reduce((s, w) => s + (qs.has(w) ? idf(ix, w) : 0), 0));
}
/** ids of the top n documents not in `skip`, best first, ties by position */
export function top(ix: Index, q: string[], n: number, skip: Set<number> = new Set()) {
  const sc = scores(ix, q);
  return sc.map((s, i) => [s, i] as [number, number]).filter(([, i]) => !skip.has(i)).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, n).map((x) => x[1]);
}

export type Cost = { calls: number; docs: number; tokens: number; latency: number };
const docTok = (d: Doc) => words(d.text).length;
const qTok = (q: Q) => words(q.text).length;
const call = (q: Q, ds: Doc[]) => PROMPT + qTok(q) + ds.reduce((s, d) => s + docTok(d), 0);
export type Out = { ok: boolean; read: number[]; cost: Cost; rounds?: number };

export function plain(w: World, ix: Index, q: Q, k = K_PLAIN): Out {
  const read = top(ix, content(q.text), k);
  const ds = read.map((i) => w.docs[i]);
  return { ok: q.gold.every((g) => read.includes(g)), read, cost: { calls: 1, docs: read.length, tokens: call(q, ds), latency: RETR_S + CALL_S } };
}

/** the entity graph: one edge per document that was not missed while reading the corpus */
export function buildGraph(w: World, r: () => number) {
  const edges = w.docs.map((d) => ({ doc: d.id, a: d.a, b: d.b, ok: r() >= MISS }));
  return edges;
}
export function graphWalk(w: World, edges: ReturnType<typeof buildGraph>, q: Q, hops: number): Out {
  const used = new Set<number>(), seen = new Set<string>([q.anchor]);
  let frontier = [q.anchor];
  for (let h = 0; h < hops; h++) {
    const next: string[] = [];
    for (const node of frontier) {
      for (const e of edges) {
        if (!e.ok || used.has(e.doc) || (e.a !== node && e.b !== node)) continue;
        used.add(e.doc);
        const other = e.a === node ? e.b : e.a;
        if (!seen.has(other)) { seen.add(other); next.push(other); }
      }
    }
    frontier = next;
  }
  const read = [...used].sort((a, b) => a - b), ds = read.map((i) => w.docs[i]);
  return { ok: q.gold.every((g) => used.has(g)), read, cost: { calls: 1, docs: read.length, tokens: call(q, ds), latency: RETR_S + CALL_S } };
}

/** does the documents read contain a chain from the named entity to an entity of the answer type? */
export function chainDone(w: World, read: number[], q: Q) {
  const ent = new Set<string>([q.anchor]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const i of read) {
      const d = w.docs[i];
      if (ent.has(d.a) && !ent.has(d.b)) { ent.add(d.b); grew = true; } else if (ent.has(d.b) && !ent.has(d.a)) { ent.add(d.a); grew = true; }
    }
  }
  return [...ent].some((e) => e[0] === q.answerType);
}
const TYPEWORD: Record<string, string> = { t: 'city', c: 'company' };
export type Round = { query: string[]; got: number[]; checkTokens: number; enough: boolean; falseStop: boolean };
export function loop(w: World, ix: Index, q: Q, r: () => number, lmax = LMAX, errP = CHK_ERR): Out & { trace: Round[] } {
  const read: number[] = [], trace: Round[] = [];
  const known = new Set<string>([q.anchor.toLowerCase()]);
  let query = content(q.text), calls = 0, tokens = 0, rounds = 0;
  for (let k = 0; k < lmax; k++) {
    rounds++;
    const got = top(ix, query, TOPN, new Set(read));
    read.push(...got);
    const ds = read.map((i) => w.docs[i]);
    const checkTokens = call(q, ds);
    calls++; tokens += checkTokens;
    const real = chainDone(w, read, q), falseStop = !real && r() < errP, enough = real || falseStop;
    trace.push({ query, got, checkTokens, enough, falseStop });
    if (enough) break;
    // re-query: the entities this round turned up that were not known yet, each with a word for its type (a city is searched as "T3 city")
    const fresh: string[] = [];
    got.forEach((i) => [w.docs[i].a.toLowerCase(), w.docs[i].b.toLowerCase()].forEach((e) => { if (!known.has(e)) { known.add(e); fresh.push(e); } }));
    if (fresh.length) query = fresh.flatMap((e) => (TYPEWORD[e[0]] ? [e, TYPEWORD[e[0]]] : [e]));
  }
  const ds = read.map((i) => w.docs[i]);
  calls++; tokens += call(q, ds);
  return { ok: q.gold.every((g) => read.includes(g)), read, rounds, trace, cost: { calls, docs: read.length, tokens, latency: rounds * RETR_S + calls * CALL_S } };
}

export type MethodId = 'plain' | 'graph2' | 'graph3' | 'loop';
export const METHODS: MethodId[] = ['plain', 'graph2', 'graph3', 'loop'];
export type Agg = { acc: number; docs: number; calls: number; tokens: number; latency: number };
export function runWorld(seed: number, lmax = LMAX) {
  const w = makeWorld(seed), ix = makeIndex(w.docs), rr = rng(seed * 31 + 5), edges = buildGraph(w, rr), rl = rng(seed * 57 + 11);
  const res: Record<MethodId, Record<Kind, Out[]>> = { plain: { S1: [], M2: [], M3: [] }, graph2: { S1: [], M2: [], M3: [] }, graph3: { S1: [], M2: [], M3: [] }, loop: { S1: [], M2: [], M3: [] } };
  for (const q of w.qs) {
    res.plain[q.kind].push(plain(w, ix, q));
    res.graph2[q.kind].push(graphWalk(w, edges, q, 2));
    res.graph3[q.kind].push(graphWalk(w, edges, q, 3));
    res.loop[q.kind].push(loop(w, ix, q, rl, lmax));
  }
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const agg = (os: Out[]): Agg => ({ acc: mean(os.map((o) => (o.ok ? 1 : 0))), docs: mean(os.map((o) => o.cost.docs)), calls: mean(os.map((o) => o.cost.calls)), tokens: mean(os.map((o) => o.cost.tokens)), latency: mean(os.map((o) => o.cost.latency)) });
  const out = {} as Record<MethodId, Record<Kind, Agg>>;
  for (const m of METHODS) out[m] = { S1: agg(res[m].S1), M2: agg(res[m].M2), M3: agg(res[m].M3) };
  const rounds = (['S1', 'M2', 'M3'] as Kind[]).map((k) => mean((res.loop[k] as (Out & { rounds: number })[]).map((o) => o.rounds as number)));
  return { out, rounds, edgesMissed: edges.filter((e) => !e.ok).length };
}
