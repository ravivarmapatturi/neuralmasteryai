/**
 * Semantic search on 12 FAQ answers: BM25 keyword search vs dense embedding search vs hybrid (RRF).
 * Embeddings are 3-D for display (axes: billing, account, delivery); BM25 is computed for real on the text.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../mech';

export const DOCS: { id: string; text: string; v: [number, number, number] }[] = [
  { id: 'A', text: 'Refunds are issued to your card within 5 days', v: [0.95, 0.05, 0.12] },
  { id: 'B', text: 'Cancel your subscription renewal in Settings', v: [0.7, 0.4, 0.0] },
  { id: 'C', text: 'Download invoices and receipts from Billing', v: [0.8, 0.2, 0.05] },
  { id: 'D', text: 'Reset your password from the sign-in page', v: [0.05, 0.95, 0.05] },
  { id: 'E', text: 'Turn on two-factor authentication', v: [0.0, 0.9, 0.1] },
  { id: 'F', text: 'Invite teammates to your workspace', v: [0.1, 0.7, 0.1] },
  { id: 'G', text: 'Track your parcel with the tracking number', v: [0.05, 0.05, 0.95] },
  { id: 'H', text: 'Change the delivery address before dispatch', v: [0.15, 0.1, 0.85] },
  { id: 'I', text: 'Error E1042 means the card was declined', v: [0.6, 0.15, 0.1] },
  { id: 'J', text: 'Locked out after too many sign-in attempts', v: [0.0, 0.85, 0.0] },
  { id: 'K', text: 'Return a damaged item for a replacement', v: [0.4, 0.0, 0.7] },
  { id: 'L', text: 'Update the card used for payments', v: [0.85, 0.15, 0.0] },
];
export const QUERIES: { id: string; text: string; v: [number, number, number] }[] = [
  { id: 'money', text: 'I paid but want my money returned', v: [0.92, 0.05, 0.15] },
  { id: 'code', text: 'error E1042', v: [0.85, 0.2, 0.05] },
  { id: 'login', text: "can't log in to my account", v: [0.05, 0.9, 0.05] },
];
const tok = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 1);
const STOP = new Set(['to', 'your', 'the', 'in', 'from', 'and', 'with', 'for', 'my', 'but', 'is', 'of', 'a', 'an', 'after', 'too', 'before', 'used', 'means', 'was', 'are', 'on', 'want', 'can']);
const docToks = DOCS.map((d) => tok(d.text).filter((w) => !STOP.has(w)));
const avgdl = docToks.reduce((s, d) => s + d.length, 0) / docToks.length;
/** Okapi BM25 with k1 = 1.2, b = 0.75 */
export function bm25(q: string) {
  const qt = tok(q).filter((w) => !STOP.has(w));
  return docToks.map((d) => qt.reduce((s, w) => {
    const df = docToks.filter((x) => x.includes(w)).length;
    if (!df) return s;
    const tf = d.filter((x) => x === w).length;
    const idf = Math.log(1 + (DOCS.length - df + 0.5) / (df + 0.5));
    return s + idf * ((tf * 2.2) / (tf + 1.2 * (1 - 0.75 + (0.75 * d.length) / avgdl)));
  }, 0));
}
const norm = (v: number[]) => Math.hypot(...v);
export const cosine = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0) / (norm(a) * norm(b));
export const dense = (qv: number[]) => DOCS.map((d) => cosine(qv, d.v));
export const rank = (scores: number[]) => [...scores.keys()].sort((a, b) => scores[b] - scores[a]);
/** reciprocal rank fusion with k = 60 */
export function rrf(...lists: number[][]) {
  const s = DOCS.map(() => 0);
  lists.forEach((l) => l.forEach((d, r) => { s[d] += 1 / (60 + r + 1); }));
  return s;
}
const f2 = (v: number) => v.toFixed(2);
const TOPIC_COL = (v: number[]) => (v[0] >= v[1] && v[0] >= v[2] ? ['#fde68a', '#b45309'] : v[1] >= v[2] ? ['#bfdbfe', '#1d4ed8'] : ['#bbf7d0', '#15803d']);

/* ---------- ranked result list ---------- */
function Results({ scores, x, title, top = 5, fmt = f2, hl = -1, col = '#7c3aed' }: { scores: number[]; x: number; title: string; top?: number; fmt?: (v: number) => string; hl?: number; col?: string }) {
  const none = scores.every((v) => v === 0);
  // when nothing matches, still show the documents (all scoring 0) so the failure is visible
  const order = none ? scores.map((_, i) => i).slice(0, top + 1) : rank(scores).slice(0, top);
  const mx = Math.max(...scores, 1e-9);
  return (
    <group position={[x, 1.75, 0]}>
      <Label position={[0, 0.45, 0]} size={0.16} color="#334155">{title}</Label>
      {order.map((d, r) => (
        <group key={d} position={[0, -r * 0.6, 0]}>
          <RoundedBox args={[4.4, 0.5, 0.1]} radius={0.06}><meshStandardMaterial color={none ? '#f1f5f9' : d === hl ? '#fef3c7' : '#ffffff'} transparent opacity={none ? 0.8 : 1} /></RoundedBox>
          <Line points={[[-2.2, -0.25, 0.06], [2.2, -0.25, 0.06], [2.2, 0.25, 0.06], [-2.2, 0.25, 0.06], [-2.2, -0.25, 0.06]]} color={d === hl ? '#b45309' : '#cbd5e1'} lineWidth={d === hl ? 2.4 : 1} />
          <mesh position={[-2.15 + (scores[d] / mx) * 0.55, -0.17, 0.07]}><boxGeometry args={[Math.max(0.01, (scores[d] / mx) * 1.1), 0.06, 0.02]} /><meshBasicMaterial color={col} /></mesh>
          <Label position={[-2.1, 0.06, 0.08]} size={0.125} color="#0f172a" anchorX="left">{`${r + 1}. ${DOCS[d].id}  ${DOCS[d].text}`}</Label>
          <Label position={[2.12, -0.12, 0.08]} size={0.12} color={none ? '#b91c1c' : col} anchorX="right">{fmt(scores[d])}</Label>
        </group>
      ))}
      {scores.every((s) => s === 0) && <Label position={[0, -(top + 1) * 0.6 - 0.05, 0.1]} size={0.15} color="#b91c1c">every document scores 0: none shares a word with the query</Label>}
    </group>
  );
}
function QueryBox({ q }: { q: string }) {
  return (
    <group position={[0, -2.25, 0]}>
      <Label position={[0, 0, 0]} size={0.18} color="#b91c1c">{`query: "${q}"`}</Label>
    </group>
  );
}

/* ---------- 1. keyword search ---------- */
function KeywordScene({ qi }: { qi: number }) {
  const q = QUERIES[qi];
  const s = bm25(q.text);
  const answer = qi === 0 ? 0 : qi === 1 ? 8 : 3;
  return (
    <group>
      <QueryBox q={q.text} />
      <Results scores={s} x={-2.4} title="BM25 keyword ranking" hl={answer} col="#c2410c" />
      <group position={[2.6, 1.2, 0]}>
        <Label position={[0, 0.5, 0]} size={0.15} color="#334155">query words after stop-words</Label>
        <Label position={[0, 0.15, 0]} size={0.17} color="#c2410c">{tok(q.text).filter((w) => !STOP.has(w)).join(' · ')}</Label>
        <Label position={[0, -0.35, 0]} size={0.13} color="#475569">BM25 adds up, for each shared word,</Label>
        <Label position={[0, -0.6, 0]} size={0.13} color="#475569">how rare it is (IDF) × how often it appears (TF)</Label>
        <Label position={[0, -1.05, 0]} size={0.15} color={s[answer] > 0 ? '#15803d' : '#b91c1c'}>{s[answer] > 0 ? `the right answer ${DOCS[answer].id} is found` : `the right answer ${DOCS[answer].id} scores 0`}</Label>
      </group>
    </group>
  );
}
export function KeywordMovie() {
  const [qi, setQi] = useState(0);
  return (
    <Movie3D key={qi} duration={1} camera={[0, 0.2, 9.6]} caption={() => (qi === 0 ? 'Keyword search fails: "money returned" shares no word with "Refunds are issued"' : 'Keyword search shines when the exact word matters')}
      controls={<div className="lsn-pills" role="group" aria-label="Query">{QUERIES.map((q, i) => <button key={q.id} type="button" aria-pressed={qi === i} onClick={() => setQi(i)}>{q.text}</button>)}</div>}>
      <KeywordScene qi={qi} />
    </Movie3D>
  );
}

/* ---------- 2. the embedding space ---------- */
const SP = (v: number[]): Vec3 => [-2.6 + v[0] * 3.1 - v[1] * 1.5, -1.7 + v[1] * 3.2 + v[2] * 0.7, v[2] * 2.6 - 0.7];
function SpaceScene({ qi }: { qi: number }) {
  const t = useSceneTime();
  const q = QUERIES[qi];
  const s = dense(q.v);
  const top = rank(s).slice(0, 3);
  const g = ease(seg(t, 0.3, 1.6));
  const o: Vec3 = SP([0, 0, 0]);
  return (
    <group>
      <QueryBox q={q.text} />
      {[[1, 0, 0, 'billing', '#b45309'], [0, 1, 0, 'account', '#1d4ed8'], [0, 0, 1, 'delivery', '#15803d']].map(([a, b, c, n, col]) => (
        <group key={n as string}>
          <Line points={[o, SP([a as number, b as number, c as number])]} color="#cbd5e1" lineWidth={1.4} />
          <Label position={SP([(a as number) * 1.1, (b as number) * 1.1, (c as number) * 1.1])} size={0.13} color={col as string}>{n as string}</Label>
        </group>
      ))}
      {DOCS.map((d, i) => {
        const [fill, edge] = TOPIC_COL(d.v);
        const on = top.includes(i) && g > 0.9;
        return (
          <group key={d.id} position={SP(d.v)}>
            <mesh><sphereGeometry args={[on ? 0.13 : 0.09, 20, 20]} /><meshPhysicalMaterial color={on ? edge : fill} clearcoat={0.6} /></mesh>
            <Label position={[0.2, 0.12, 0]} size={0.12} color={edge} anchorX="left">{d.id}</Label>
          </group>
        );
      })}
      <Arrow from={o} to={SP(q.v.map((x) => x * g))} color="#dc2626" width={3} head={0.2} />
      {g > 0.9 && top.map((i) => <Line key={i} points={[SP(q.v), SP(DOCS[i].v)]} color="#dc2626" lineWidth={1.2} dashed dashSize={0.06} gapSize={0.05} />)}
      <Results scores={s} x={2.75} title="cosine similarity to the query" top={4} hl={top[0]} />
    </group>
  );
}
export function SpaceMovie() {
  const [qi, setQi] = useState(0);
  return (
    <Movie3D key={qi} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Embed the query with the same model; the nearest document vectors are the answers'}
      controls={<div className="lsn-pills" role="group" aria-label="Query">{QUERIES.map((q, i) => <button key={q.id} type="button" aria-pressed={qi === i} onClick={() => setQi(i)}>{q.text}</button>)}</div>}>
      <SpaceScene qi={qi} />
    </Movie3D>
  );
}

/* ---------- 3. keyword vs dense vs hybrid ---------- */
function HybridScene({ qi, view }: { qi: number; view: 'bm25' | 'dense' | 'hybrid' }) {
  const q = QUERIES[qi];
  const b = bm25(q.text), d = dense(q.v);
  const h = rrf(rank(b).filter((i) => b[i] > 0), rank(d));
  const answer = qi === 0 ? 0 : qi === 1 ? 8 : 3;
  const sc = view === 'bm25' ? b : view === 'dense' ? d : h;
  const pos = rank(sc).indexOf(answer) + 1;
  return (
    <group>
      <QueryBox q={q.text} />
      <Results scores={sc} x={-2.1} title={view === 'bm25' ? 'BM25 (keywords)' : view === 'dense' ? 'dense (meaning)' : 'hybrid: reciprocal rank fusion'} hl={answer} fmt={view === 'hybrid' ? (v) => v.toFixed(4) : f2} col={view === 'bm25' ? '#c2410c' : view === 'dense' ? '#7c3aed' : '#0f766e'} />
      <group position={[2.8, 1.0, 0]}>
        <Label position={[0, 0.5, 0]} size={0.16} color="#334155">{`right answer: ${DOCS[answer].id}`}</Label>
        <Label position={[0, 0.1, 0]} size={0.22} color={pos === 1 ? '#15803d' : pos <= 3 ? '#b45309' : '#b91c1c'}>{sc[answer] > 0 ? `ranked #${pos}` : 'not retrieved'}</Label>
        {view === 'hybrid' && <Label position={[0, -0.35, 0]} size={0.13} color="#475569">score = Σ 1 / (60 + rank in each list)</Label>}
      </group>
    </group>
  );
}
export function HybridMovie() {
  const [qi, setQi] = useState(1);
  const [view, setView] = useState<'bm25' | 'dense' | 'hybrid'>('dense');
  return (
    <Movie3D key={`${qi}${view}`} duration={1} camera={[0, 0.2, 9.6]} caption={() => (view === 'hybrid' ? 'Hybrid search adds up reciprocal ranks from both lists: each method covers the other’s blind spot' : view === 'dense' ? 'Dense search finds meaning but can miss exact codes, names and numbers' : 'Keyword search finds exact terms but misses paraphrases')}
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Query">{QUERIES.map((q, i) => <button key={q.id} type="button" aria-pressed={qi === i} onClick={() => setQi(i)}>{q.text}</button>)}</div>
          <div className="lsn-pills" role="group" aria-label="Method">
            <button type="button" aria-pressed={view === 'bm25'} onClick={() => setView('bm25')}>Keyword (BM25)</button>
            <button type="button" aria-pressed={view === 'dense'} onClick={() => setView('dense')}>Dense</button>
            <button type="button" aria-pressed={view === 'hybrid'} onClick={() => setView('hybrid')}>Hybrid (RRF)</button>
          </div>
        </div>
      }>
      <HybridScene qi={qi} view={view} />
    </Movie3D>
  );
}

/* ---------- 4. the pipeline ---------- */
function PipelineScene() {
  const t = useSceneTime();
  const st = Math.min(5, Math.floor(seg(t, 0.3, 8) * 6));
  const boxes: { x: number; y: number; name: string; c: [string, string] }[] = [
    { x: -3.6, y: 1.3, name: '12 documents', c: ['#f1f5f9', '#475569'] },
    { x: -1.2, y: 1.3, name: 'embedding model', c: ['#ede9fe', '#7c3aed'] },
    { x: 1.3, y: 1.3, name: 'vector index', c: ['#fef3c7', '#b45309'] },
    { x: -3.6, y: -0.9, name: 'user query', c: ['#fee2e2', '#b91c1c'] },
    { x: -1.2, y: -0.9, name: 'same embedding model', c: ['#ede9fe', '#7c3aed'] },
    { x: 1.3, y: -0.9, name: 'nearest-neighbour search', c: ['#fef3c7', '#b45309'] },
  ];
  return (
    <group>
      <Label position={[-1.2, 2.1, 0]} size={0.15} color="#475569">offline, once: index</Label>
      <Label position={[-1.2, -0.1, 0]} size={0.15} color="#475569">online, per query: search</Label>
      {boxes.map((b, i) => (
        <group key={i} position={[b.x, b.y, i <= st ? 0.12 : 0]}>
          <RoundedBox args={[2.1, 0.6, 0.3]} radius={0.06}><meshPhysicalMaterial color={b.c[0]} clearcoat={0.4} transparent opacity={i <= st ? 1 : 0.35} /></RoundedBox>
          <Line points={[[-1.05, -0.3, 0.16], [1.05, -0.3, 0.16], [1.05, 0.3, 0.16], [-1.05, 0.3, 0.16], [-1.05, -0.3, 0.16]]} color={b.c[1]} lineWidth={i === st ? 4 : 1.4} />
          <Label position={[0, 0, 0.2]} size={0.14} color="#0f172a">{b.name}</Label>
        </group>
      ))}
      {[[0, 1], [1, 2], [3, 4], [4, 5]].map(([a, b]) => <Arrow key={`${a}${b}`} from={[boxes[a].x + 1.08, boxes[a].y, 0.1]} to={[boxes[b].x - 1.08, boxes[b].y, 0.1]} color="#1e293b" width={2} head={0.15} />)}
      <Arrow from={[1.3, 0.98, 0.1]} to={[1.3, -0.58, 0.1]} color="#b45309" width={2} head={0.15} />
      <Arrow from={[2.38, -0.9, 0.1]} to={[3.3, -0.9, 0.1]} color="#1e293b" width={2} head={0.15} />
      <Label position={[4.0, -0.9, 0]} size={0.14} color="#15803d">top-k chunks</Label>
      <Label position={[0, -2.0, 0]} size={0.14} color="#475569">documents are embedded once; each query costs one embedding + one search (milliseconds)</Label>
    </group>
  );
}
export function PipelineMovie() {
  return (
    <Movie3D duration={8.5} camera={[0, 0.2, 9.6]} caption={(t) => (seg(t, 0.3, 8) < 0.5 ? 'Offline: embed every document once and store the vectors in an index' : 'Online: embed the query with the same model and find its nearest vectors')}>
      <PipelineScene />
    </Movie3D>
  );
}
