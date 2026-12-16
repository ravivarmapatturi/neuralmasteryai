/**
 * Agentic RAG and GraphRAG on 8 short (fictional) documents about people and companies.
 * Retrieval is real BM25 (shared with the chunking lesson). The agent's decisions are a scripted policy standing in
 * for an LLM: read the retrieved text, find the next missing entity, search again. The graph is built from
 * (subject, relation, object) triples extracted from the documents, and the multi-hop answer is found by real BFS.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { bm25, f2, rank } from './ChunkingScenes';

export const DOCS = [
  'Asha Rao founded Lumen Labs in 2017.',
  'Lumen Labs builds battery sensors.',
  'Orbit Corp acquired Lumen Labs in 2021.',
  'Orbit Corp is headquartered in Pune.',
  'Vikram Shah is the CEO of Orbit Corp.',
  'Asha Rao studied at IIT Madras.',
  'Nova Grid acquired Helio Power in 2020.',
  'Helio Power is headquartered in Chennai.',
];
export const QUESTION = "In which city is the company that acquired Asha Rao's startup headquartered?";
export const ANSWER = 'Pune';
export const TOPK = 2;
export const search = (q: string) => { const s = bm25(q, DOCS); return { s, top: rank(s).slice(0, TOPK) }; };

/** single-shot RAG: one retrieval with the full question */
export const ONE_SHOT = search(QUESTION);

/** the agent: each hop's query is built from what the previous hop found (scripted stand-in for LLM reasoning) */
export const AGENT = [
  { q: QUESTION, think: 'Found: Asha Rao founded Lumen Labs. Missing: who acquired Lumen Labs.' },
  { q: 'who acquired Lumen Labs', think: 'Found: Orbit Corp acquired Lumen Labs. Missing: where Orbit Corp is based.' },
  { q: 'Orbit Corp headquartered city', think: 'Found: Orbit Corp is headquartered in Pune. Enough evidence: answer.' },
].map((h) => ({ ...h, ...search(h.q) }));

/* ---------- knowledge graph ---------- */
export const TRIPLES: [string, string, string][] = [
  ['Asha Rao', 'founded', 'Lumen Labs'], ['Lumen Labs', 'builds', 'battery sensors'], ['Orbit Corp', 'acquired', 'Lumen Labs'],
  ['Orbit Corp', 'HQ in', 'Pune'], ['Vikram Shah', 'CEO of', 'Orbit Corp'], ['Asha Rao', 'studied at', 'IIT Madras'],
  ['Nova Grid', 'acquired', 'Helio Power'], ['Helio Power', 'HQ in', 'Chennai'],
];
export const CITIES = new Set(['Pune', 'Chennai']);
export const NODES = [...new Set(TRIPLES.flatMap(([a, , b]) => [a, b]))];
const ADJ = new Map<string, string[]>(NODES.map((n) => [n, []]));
TRIPLES.forEach(([a, , b]) => { ADJ.get(a)!.push(b); ADJ.get(b)!.push(a); });
/** BFS from the start entity until the first city; returns visit order with hop counts and the path */
export function bfs(start = 'Asha Rao') {
  const hop = new Map([[start, 0]]), parent = new Map<string, string>();
  const order = [start];
  const qu = [start];
  let found = '';
  while (qu.length && !found) {
    const u = qu.shift()!;
    for (const v of ADJ.get(u)!) {
      if (hop.has(v)) continue;
      hop.set(v, hop.get(u)! + 1); parent.set(v, u); order.push(v); qu.push(v);
      if (CITIES.has(v)) { found = v; break; }
    }
  }
  const path = [found];
  while (parent.has(path[0])) path.unshift(parent.get(path[0])!);
  return { order, hop, path, found };
}
/** communities = connected components (real GraphRAG uses Leiden clustering on a much larger graph) */
export const COMMUNITIES = (() => {
  const seen = new Set<string>(), out: string[][] = [];
  NODES.forEach((n) => { if (seen.has(n)) return; const c: string[] = [], st = [n]; seen.add(n); while (st.length) { const u = st.pop()!; c.push(u); ADJ.get(u)!.forEach((v) => { if (!seen.has(v)) { seen.add(v); st.push(v); } }); } out.push(c); });
  return out;
})();

/* ================= drawing ================= */
function DocRow({ i, y, score, hit }: { i: number; y: number; score: number; hit: boolean }) {
  return (
    <group position={[0, y, 0]}>
      <RoundedBox args={[4.2, 0.32, 0.05]} radius={0.04}><meshStandardMaterial color={hit ? '#fce7f3' : '#ffffff'} /></RoundedBox>
      {hit && <Line points={[[-2.1, -0.16, 0.03], [2.1, -0.16, 0.03], [2.1, 0.16, 0.03], [-2.1, 0.16, 0.03], [-2.1, -0.16, 0.03]]} color="#be185d" lineWidth={2} />}
      <Label position={[-2.05, 0, 0.04]} size={0.105} color="#0f172a" anchorX="left">{`D${i + 1} ${DOCS[i].length > 34 ? `${DOCS[i].slice(0, 32)}…` : DOCS[i]}`}</Label>
      <Label position={[2.2, 0, 0.04]} size={0.115} color="#be185d" anchorX="left">{f2(score)}</Label>
    </group>
  );
}
function Docs({ s, top, x = 2.35 }: { s: number[]; top: number[]; x?: number }) {
  return <group position={[x, 1.25, 0]}><Label position={[0, 0.35, 0]} size={0.12} color="#475569">{`BM25 over 8 documents, top ${TOPK} retrieved`}</Label>{DOCS.map((_, i) => <DocRow key={i} i={i} y={-i * 0.38} score={s[i]} hit={top.includes(i)} />)}</group>;
}

/* ---------- 1. single-shot vs agent loop ---------- */
function AgentScene({ mode }: { mode: number }) {
  const t = useSceneTime();
  if (mode === 0) {
    const r = ONE_SHOT;
    const hasHQ = r.top.some((i) => DOCS[i].includes('Orbit Corp is headquartered'));
    return (
      <group>
        <Label position={[0, 2.25, 0]} size={0.13} color="#b91c1c">{`question: "${QUESTION}"`}</Label>
        <Docs s={r.s} top={r.top} />
        <group position={[-2.5, 0.9, 0]}>
          <Label position={[0, 0.5, 0]} size={0.14} color="#334155">single-shot RAG</Label>
          <Label position={[0, 0.1, 0]} size={0.12} color="#475569" maxWidth={3.6}>{`one search, then answer from: ${r.top.map((i) => `D${i + 1}`).join(' + ')}`}</Label>
          {t > 0.6 && <Label position={[0, -0.6, 0]} size={0.13} color="#b91c1c" maxWidth={3.6}>{hasHQ ? 'the context happens to hold the answer' : 'the context never mentions Orbit Corp\'s city: the model must guess or refuse'}</Label>}
          {t > 0.6 && <Label position={[0, -1.4, 0]} size={0.12} color="#475569" maxWidth={3.6}>the answer needs 3 facts in 3 documents; the question names only the first entity</Label>}
        </group>
      </group>
    );
  }
  const k = Math.min(AGENT.length - 1, Math.floor(seg(t, 0, 4.5) * AGENT.length));
  const h = AGENT[k];
  return (
    <group>
      <Label position={[0, 2.25, 0]} size={0.13} color="#b91c1c">{`question: "${QUESTION}"`}</Label>
      <Docs s={h.s} top={h.top} x={2.1} />
      <group position={[-2.7, 1.3, 0]}>
        <Label position={[0, 0.3, 0]} size={0.14} color="#334155">{`agent loop, step ${k + 1} of ${AGENT.length}`}</Label>
        {AGENT.slice(0, k + 1).map((a, i) => (
          <group key={i} position={[0, -0.2 - i * 1.12, 0]}>
            <Label position={[0, 0, 0]} size={0.12} color="#6d28d9" maxWidth={3.8}>{`search: "${a.q.length > 24 ? `${a.q.slice(0, 22)}…` : a.q}"`}</Label>
            <Label position={[0, -0.5, 0]} size={0.105} color={i === AGENT.length - 1 ? '#15803d' : '#475569'} maxWidth={3.8}>{`judge: ${a.think}`}</Label>
          </group>
        ))}
        {k === AGENT.length - 1 && t > 4.6 && <Label position={[0, -3.55, 0]} size={0.14} color="#15803d">{`answer: ${ANSWER} (D1 → D3 → D4)`}</Label>}
      </group>
    </group>
  );
}
export function AgentMovie() {
  const [m, setM] = useState(1);
  return (
    <Movie3D key={m} duration={m ? 5 : 1.2} camera={[0, 0.2, 9.6]} caption={() => (m ? 'Retrieve, judge the gap, retrieve again' : 'One search with the whole question')}
      controls={<div className="lsn-pills" role="group" aria-label="Mode">{['single-shot', 'agent loop'].map((l, i) => <button key={l} type="button" aria-pressed={m === i} onClick={() => setM(i)}>{l}</button>)}</div>}>
      <AgentScene mode={m} />
    </Movie3D>
  );
}

/* ---------- 2. knowledge graph + BFS ---------- */
const POS: Record<string, [number, number, number]> = {
  'Asha Rao': [-3.6, 0.2, 0], 'IIT Madras': [-3.6, -1.2, 0], 'Lumen Labs': [-1.6, 0.2, 0], 'battery sensors': [-1.6, 1.5, 0],
  'Orbit Corp': [0.5, 0.2, 0], 'Vikram Shah': [0.5, 1.5, 0], Pune: [0.5, -1.2, 0],
  'Nova Grid': [2.6, 1.3, 0], 'Helio Power': [3.6, 0.1, 0], Chennai: [3.6, -1.2, 0],
};
function GraphScene() {
  const t = useSceneTime();
  const r = bfs();
  const vis = Math.floor(seg(t, 0.3, 3) * r.order.length);
  const shown = new Set(r.order.slice(0, vis));
  const done = t > 3.1;
  const onPath = (a: string, b: string) => done && r.path.some((n, i) => i > 0 && ((r.path[i - 1] === a && n === b) || (r.path[i - 1] === b && n === a)));
  return (
    <group>
      {COMMUNITIES.map((c, i) => { const xs = c.map((n) => POS[n][0]), ys = c.map((n) => POS[n][1]); const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2; return (
        <group key={i}>
          <RoundedBox args={[Math.max(...xs) - Math.min(...xs) + 1.5, Math.max(...ys) - Math.min(...ys) + 0.9, 0.02]} position={[cx, cy, -0.2]} radius={0.2}><meshStandardMaterial color={i ? '#f1f5f9' : '#f5f3ff'} /></RoundedBox>
          <Label position={[cx, Math.min(...ys) - 0.62, 0]} size={0.12} color="#64748b">{`community ${i + 1}: ${c.length} entities`}</Label>
        </group>); })}
      {TRIPLES.map(([a, rel, b]) => {
        const p = POS[a], q = POS[b], on = onPath(a, b);
        return (
          <group key={`${a}-${b}`}>
            <Line points={[p, q]} color={on ? '#16a34a' : '#94a3b8'} lineWidth={on ? 3.5 : 1.3} />
            <Label position={[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.16, 0.05]} size={0.11} color={on ? '#15803d' : '#64748b'}>{rel}</Label>
          </group>
        );
      })}
      {NODES.map((n) => {
        const h = r.hop.get(n), seen = shown.has(n);
        const col = done && n === r.found ? '#bbf7d0' : seen ? '#fde68a' : CITIES.has(n) ? '#e0f2fe' : '#ffffff';
        return (
          <group key={n} position={POS[n]}>
            <RoundedBox args={[1.45, 0.4, 0.1]} radius={0.08}><meshStandardMaterial color={col} /></RoundedBox>
            <Label position={[0, 0, 0.08]} size={0.12} color="#0f172a">{n}</Label>
            {seen && h !== undefined && <Label position={[0.55, 0.34, 0.08]} size={0.11} color="#b45309">{`hop ${h}`}</Label>}
          </group>
        );
      })}
      <Label position={[0, 2.25, 0]} size={0.13} color="#334155">{done ? `BFS from Asha Rao reaches the first city in ${r.path.length - 1} hops: ${r.path.join(' → ')}` : `BFS from "Asha Rao": visited ${vis} of ${NODES.length} entities`}</Label>
      <Label position={[0, -2.4, 0]} size={0.12} color="#475569">Chennai is never reached: it sits in another community with no edge to Asha Rao</Label>
    </group>
  );
}
export function GraphMovie() {
  return (
    <Movie3D duration={3.6} camera={[0, 0.2, 9.6]} caption={() => 'Triples form a graph; hops become paths'}>
      <GraphScene />
    </Movie3D>
  );
}
