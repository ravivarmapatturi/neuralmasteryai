/**
 * Vector-database basics for the RAG module: similarity metrics on two vectors you can turn and stretch,
 * metadata filtering (pre- vs post-filter) on the running example's chunks, and a database comparison table.
 */
import { useMemo, useState } from 'react';
import { cosine, embed } from '../three/llm/ChunkingScenes';
import { DOC_TITLE, QUESTION, recursiveSplit, SECTIONS_MD } from './ragWorld';
import './rag.css';

/* ---------- metrics ---------- */
export function MetricPlayground() {
  const [ang, setAng] = useState(40);
  const [len, setLen] = useState(1.6);
  const a = [1, 0];
  const r = (ang * Math.PI) / 180;
  const b = [len * Math.cos(r), len * Math.sin(r)];
  const dot = a[0] * b[0] + a[1] * b[1];
  const cos = dot / (Math.hypot(...a) * Math.hypot(...b));
  const l2 = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const S = 90, O = [40, 190];
  const P = (v: number[]) => [O[0] + v[0] * S, O[1] - v[1] * S];
  const [ax, ay] = P(a), [bx, by] = P(b);
  return (
    <div className="rag-stage">
      <div className="rag-head"><h3>Three ways to measure "close"</h3><p>A is a stored chunk vector, B is the query. Turn B (the angle) and stretch it (the length) and watch the three scores.</p></div>
      <div className="rag-grid">
        <div className="rag-card">
          <svg viewBox="0 0 300 220" style={{ width: '100%', height: 'auto' }} role="img" aria-label={`Vector A and vector B at ${ang} degrees`}>
            <defs><marker id="vb-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10z" fill="context-stroke" /></marker></defs>
            <line x1={O[0]} y1={O[1]} x2={290} y2={O[1]} stroke="var(--rag-paper-edge)" /><line x1={O[0]} y1={O[1]} x2={O[0]} y2={10} stroke="var(--rag-paper-edge)" />
            <path d={`M${O[0] + 30},${O[1]} A30,30 0 0 0 ${O[0] + 30 * Math.cos(r)},${O[1] - 30 * Math.sin(r)}`} fill="none" stroke="var(--rag-c5)" strokeWidth={2} />
            <text x={O[0] + 36} y={O[1] - 10} fontSize={11} fill="var(--rag-c5)">{ang}°</text>
            <line x1={bx} y1={by} x2={ax} y2={ay} stroke="var(--rag-c4)" strokeDasharray="4 3" strokeWidth={2} />
            <text x={(ax + bx) / 2 + 6} y={(ay + by) / 2} fontSize={11} fill="var(--rag-c4)">L2</text>
            <line x1={O[0]} y1={O[1]} x2={ax} y2={ay} stroke="var(--rag-c1)" strokeWidth={3} markerEnd="url(#vb-arr)" /><text x={ax + 4} y={ay + 16} fontSize={13} fontWeight={700} fill="var(--rag-c1)">A</text>
            <line x1={O[0]} y1={O[1]} x2={bx} y2={by} stroke="var(--rag-c2)" strokeWidth={3} markerEnd="url(#vb-arr)" /><text x={bx + 6} y={by} fontSize={13} fontWeight={700} fill="var(--rag-c2)">B</text>
          </svg>
        </div>
        <div className="rag-side">
          <div className="rag-card">
            <h4>Scores</h4>
            <div className="rag-metrics">
              <div className="rag-metric"><b>{cos.toFixed(2)}</b><span>cosine: angle only, −1 to 1</span></div>
              <div className="rag-metric"><b>{dot.toFixed(2)}</b><span>dot product: angle × length</span></div>
              <div className="rag-metric"><b>{l2.toFixed(2)}</b><span>L2 distance: lower = closer</span></div>
            </div>
          </div>
          <div className="rag-card"><p className="rag-note" style={{ margin: 0 }}>Stretch B and cosine stays put, but dot product and L2 change. Most text-embedding models output <b>normalized</b> vectors (length 1). Then all three rank results the same way, and dot product is the cheapest to compute. Use the metric the embedding model was trained with.</p></div>
        </div>
      </div>
      <div className="rag-ctls">
        <label className="rag-ctl"><span><code>angle between A and B</code><b>{ang}°</b></span><input type="range" min={0} max={180} value={ang} onChange={(e) => setAng(Number(e.target.value))} aria-label="angle" /></label>
        <label className="rag-ctl"><span><code>length of B</code><b>{len.toFixed(1)}</b></span><input type="range" min={0.3} max={2} step={0.1} value={len} onChange={(e) => setLen(Number(e.target.value))} aria-label="length" /></label>
      </div>
    </div>
  );
}

/* ---------- metadata filtering ---------- */
const CH = recursiveSplit(200, 20);
const sectionOf = (start: number) => SECTIONS_MD.find((s) => start >= s.start - 20 && start < s.end)?.heading ?? 'title';
const ROWS = CH.map((c, i) => ({ i, text: c.text.replace(/\n+/g, ' '), section: sectionOf(c.start), score: cosine(embed(QUESTION), embed(c.text)) }));

export function FilterDemo() {
  const [mode, setMode] = useState<'none' | 'post' | 'pre'>('post');
  const [k, setK] = useState(2);
  const want = 'Carryover';
  const ranked = useMemo(() => [...ROWS].sort((a, b) => b.score - a.score), []);
  const result = mode === 'none' ? ranked.slice(0, k) : mode === 'post' ? ranked.slice(0, k).filter((r) => r.section === want) : ranked.filter((r) => r.section === want).slice(0, k);
  return (
    <div className="rag-stage">
      <div className="rag-head"><h3>Metadata filter: section = {want}</h3><p>The user asked the module's question but only has access to the {want} section (a permission rule stored as metadata). Each chunk row carries <code>section</code> metadata.</p></div>
      <div className="rag-tabs" role="group" aria-label="Filtering mode">
        {([['none', 'No filter'], ['post', 'Post-filter (search, then filter)'], ['pre', 'Pre-filter (filter, then search)']] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}
      </div>
      <div className="rag-card" style={{ overflowX: 'auto' }}>
        <table className="rag-table">
          <thead><tr><th>rank</th><th>chunk</th><th>section</th><th>similarity</th><th>returned?</th></tr></thead>
          <tbody>{ranked.map((r, n) => {
            const back = result.includes(r);
            return <tr key={r.i} style={{ opacity: back ? 1 : 0.45 }}><td>{n + 1}</td><td className="rag-clip">{r.text}</td><td><code>{r.section}</code></td><td style={{ fontVariantNumeric: 'tabular-nums' }}>{r.score.toFixed(2)}</td><td style={{ color: back ? 'var(--rag-good)' : 'var(--rag-soft)', fontWeight: 700 }}>{back ? 'yes' : '—'}</td></tr>;
          })}</tbody>
        </table>
      </div>
      <div className={`rag-verdict ${mode === 'post' && result.length < k ? 'bad' : 'good'}`} style={{ padding: '0 4px' }}>
        <p>{mode === 'none' ? `Top ${k} ignores permissions: it returns chunks from sections this user may not see.`
          : mode === 'post' ? `Post-filter took the top ${k} first, then dropped the rows outside ${want}: ${result.length} of ${k} results survive${result.length < k ? ', so the model gets fewer chunks than asked for (or none)' : ''}.`
            : `Pre-filter restricted the search to ${want} rows first, so it returns the best ${Math.min(k, result.length)} allowed chunks.`}</p>
      </div>
      <div className="rag-ctls"><label className="rag-ctl"><span><code>top_k</code><b>{k}</b></span><input type="range" min={1} max={ROWS.length} value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="top_k" /></label></div>
    </div>
  );
}

/* ---------- choosing a database ---------- */
export function DbTable() {
  const rows: [string, string, string, string][] = [
    ['pgvector (PostgreSQL)', 'HNSW, IVFFlat', 'Full SQL WHERE clauses alongside vectors', 'You already run Postgres; up to tens of millions of vectors'],
    ['Qdrant', 'HNSW', 'Rich payload filters during search', 'Dedicated vector search with heavy filtering'],
    ['Weaviate', 'HNSW', 'Filters plus built-in hybrid (BM25 + vector)', 'Hybrid search out of the box'],
    ['Milvus', 'HNSW, IVF, DiskANN, GPU indexes', 'Scalar filters', 'Very large collections (billions), self-hosted'],
    ['Pinecone', 'Managed (proprietary)', 'Metadata filters', 'Fully managed, no infrastructure to run'],
    ['Elasticsearch / OpenSearch', 'HNSW', 'Full query DSL; BM25 in the same engine', 'You already run search; hybrid keyword + vector'],
    ['FAISS (library)', 'Flat, IVF, HNSW, PQ', 'None built in (you add it)', 'Embedded in your own service, research, GPUs'],
  ];
  return (
    <div className="rag-stage">
      <div className="rag-head"><h3>Choosing where to store vectors</h3><p>All of these store vector + text + metadata and run approximate nearest-neighbour search. The differences are operations, filtering and scale.</p></div>
      <div className="rag-card" style={{ overflowX: 'auto' }}>
        <table className="rag-table"><thead><tr><th>Option</th><th>Index types</th><th>Filtering</th><th>Pick it when</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]}><td><b>{r[0]}</b></td><td>{r[1]}</td><td>{r[2]}</td><td style={{ color: 'var(--rag-soft)' }}>{r[3]}</td></tr>)}</tbody></table>
      </div>
      <p className="rag-note">For {DOC_TITLE}-sized data, anything works. Decide by what you already operate, how you filter, and expected scale.</p>
    </div>
  );
}
