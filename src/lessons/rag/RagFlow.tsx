/**
 * The RAG pipeline as one connected flow. A rail on top always shows all stages and where we are; the panel
 * below shows that stage's real data for the running example (actual chunks, vector values, cosine scores,
 * the exact prompt text and the grounded answer).
 */
import { useMemo, useState } from 'react';
import { AXES, cosine, embed } from '../three/llm/ChunkingScenes';
import { characterSplit, type Chunk, DOC, DOC_TITLE, holdsAnswer, QUESTION, recursiveSplit, SECTIONS_MD } from './ragWorld';
import './rag.css';

export type FlowStage = 'docs' | 'chunk' | 'embed' | 'index' | 'query' | 'search' | 'prompt' | 'answer';
const RAIL: { id: FlowStage; label: string; phase: 'index' | 'query' }[] = [
  { id: 'docs', label: 'Load documents', phase: 'index' }, { id: 'chunk', label: 'Chunk', phase: 'index' }, { id: 'embed', label: 'Embed chunks', phase: 'index' }, { id: 'index', label: 'Store in index', phase: 'index' },
  { id: 'query', label: 'Embed question', phase: 'query' }, { id: 'search', label: 'Search top-k', phase: 'query' }, { id: 'prompt', label: 'Build prompt', phase: 'query' }, { id: 'answer', label: 'Generate answer', phase: 'query' },
];
const HUES = ['--rag-c1', '--rag-c2', '--rag-c3', '--rag-c4', '--rag-c5', '--rag-c6'];
const hue = (i: number) => `var(${HUES[i % HUES.length]})`;
const sectionOf = (c: Chunk) => SECTIONS_MD.find((s) => c.start >= s.start - 20 && c.start < s.end)?.heading ?? 'title';
const f2 = (v: number) => v.toFixed(2);

function Rail({ at }: { at: FlowStage }) {
  const idx = RAIL.findIndex((r) => r.id === at);
  return (
    <ol className="rag-rail" aria-label="RAG pipeline stages">
      {RAIL.map((r, i) => (
        <li key={r.id} data-phase={r.phase} data-state={i < idx ? 'done' : i === idx ? 'now' : 'todo'} aria-current={i === idx ? 'step' : undefined}>
          <span>{i + 1}</span>{r.label}
        </li>
      ))}
    </ol>
  );
}

function Vec({ v, compact = false }: { v: number[]; compact?: boolean }) {
  return (
    <span className="rag-vec" aria-label={`vector [${v.map(f2).join(', ')}]`}>
      {v.map((x, i) => <i key={i} style={{ '--v': Math.abs(x) } as React.CSSProperties} title={`${AXES[i]}: ${f2(x)}`}>{compact ? '' : f2(x)}</i>)}
    </span>
  );
}

export interface RagFlowProps { stage: FlowStage; k?: number; chunker?: 'recursive' | 'character-100'; interactiveK?: boolean }

export default function RagFlow({ stage, k: k0 = 3, chunker = 'recursive', interactiveK = false }: RagFlowProps) {
  const [k, setK] = useState(k0);
  const chunks = useMemo(() => (chunker === 'recursive' ? recursiveSplit(200, 20) : characterSplit(100, 0)), [chunker]);
  const vecs = useMemo(() => chunks.map((c) => embed(c.text)), [chunks]);
  const qv = useMemo(() => embed(QUESTION), []);
  const scores = vecs.map((v) => cosine(qv, v));
  const order = [...scores.keys()].sort((a, b) => scores[b] - scores[a]);
  const top = order.slice(0, k);
  const grounded = top.some((i) => holdsAnswer(chunks[i]));
  const prompt = [
    'SYSTEM: Answer the question using only the context below.',
    'Cite the context number you used, like [2]. If the context does not contain the answer, say you don\'t know.',
    '',
    ...top.map((i, n) => `[${n + 1}] (${DOC_TITLE} › ${sectionOf(chunks[i])})\n${chunks[i].text.replace(/\n+/g, ' ')}`),
    '',
    `QUESTION: ${QUESTION}`,
  ].join('\n');
  const citeN = top.findIndex((i) => holdsAnswer(chunks[i])) + 1;

  return (
    <div className="rag-stage">
      <Rail at={stage} />
      {stage === 'docs' && (
        <div className="rag-card">
          <h4>Input · 1 document</h4>
          <pre className="rag-pre">{DOC}</pre>
          <p className="rag-note">A loader reads each source (PDF, HTML, Markdown, a database export) into plain text plus metadata such as the file name and section. Here: one Markdown file, {DOC.length} characters, 3 sections.</p>
        </div>
      )}
      {stage === 'chunk' && (
        <div className="rag-card">
          <h4>Recursive character splitting · chunk_size 200 · chunk_overlap 20 → {chunks.length} chunks</h4>
          <ol className="rag-list rag-list-tall">{chunks.map((c, i) => <li key={i} style={{ '--c': hue(i) } as React.CSSProperties}><span className="rag-pin">{i + 1}</span><em style={{ whiteSpace: 'normal' }}>{c.text.replace(/\n+/g, ' ')}</em><small>{c.end - c.start} chars</small></li>)}</ol>
          <p className="rag-note">Each chunk becomes one searchable unit. The Chunking lesson compares seven ways to make these cuts.</p>
        </div>
      )}
      {stage === 'embed' && (
        <div className="rag-card">
          <h4>Each chunk → one embedding vector</h4>
          <div className="rag-vtable">
            <div className="rag-vrow rag-vhead"><span>chunk</span>{AXES.map((a) => <b key={a}>{a}</b>)}</div>
            {chunks.map((_c, i) => <div key={i} className="rag-vrow"><span><span className="rag-pin" style={{ '--c': hue(i) } as React.CSSProperties}>{i + 1}</span></span><Vec v={vecs[i]} /></div>)}
          </div>
          <p className="rag-note">An embedding model turns text into a list of numbers where similar meanings get similar numbers. Real models output 384 to 3,072 numbers per chunk with no readable labels. Here each chunk gets 8 numbers on named concept axes, so you can see why chunk 2 scores high on <i>request</i>, <i>approval</i> and <i>timing</i>.</p>
        </div>
      )}
      {stage === 'index' && (
        <div className="rag-card" style={{ overflowX: 'auto' }}>
          <h4>The vector index: one row per chunk</h4>
          <table className="rag-table">
            <thead><tr><th>id</th><th>vector (8 numbers)</th><th>text</th><th>metadata</th></tr></thead>
            <tbody>{chunks.map((c, i) => <tr key={i}><td><span className="rag-pin" style={{ '--c': hue(i) } as React.CSSProperties}>{i + 1}</span></td><td><Vec v={vecs[i]} compact /></td><td className="rag-clip">{c.text.replace(/\n+/g, ' ')}</td><td><code>section: {sectionOf(c)}</code></td></tr>)}</tbody>
          </table>
          <p className="rag-note">A vector database (pgvector, Qdrant, Weaviate, Pinecone, FAISS) stores each vector with its text and metadata. With 5 rows we can compare against every vector exactly ("flat" search). With millions of rows, an approximate index such as HNSW or IVF finds the nearest vectors in milliseconds; the Vector Databases lesson shows how.</p>
        </div>
      )}
      {stage === 'query' && (
        <div className="rag-card">
          <h4>The question goes through the same embedding model</h4>
          <p className="rag-q"><q>{QUESTION}</q></p>
          <div className="rag-vtable"><div className="rag-vrow rag-vhead"><span></span>{AXES.map((a) => <b key={a}>{a}</b>)}</div><div className="rag-vrow"><span><b>Q</b></span><Vec v={qv} /></div></div>
          <p className="rag-note">The question must be embedded with the <b>same model</b> as the chunks, otherwise the numbers mean different things and cannot be compared. Our question loads on <i>approval</i>, <i>timing</i> and <i>request</i>.</p>
        </div>
      )}
      {stage === 'search' && (
        <div className="rag-card">
          <h4>Cosine similarity of the question to every chunk</h4>
          <div className="rag-scores">
            {order.map((i, rank) => (
              <div key={i} className={`rag-score ${rank < k ? 'in' : ''}`}>
                <span className="rag-pin" style={{ '--c': hue(i) } as React.CSSProperties}>{i + 1}</span>
                <div className="rag-bar" style={{ '--c': hue(i) } as React.CSSProperties}><i style={{ width: `${Math.max(2, scores[i] * 100)}%` }} /></div>
                <b>{f2(scores[i])}</b>
                <em>{rank < k ? `top-${rank + 1}` : ''}{holdsAnswer(chunks[i]) ? ' · holds the answer' : ''}</em>
              </div>
            ))}
          </div>
          {interactiveK && <label className="rag-ctl" style={{ marginTop: 10 }}><span><code>top_k</code><b>{k}</b></span><input type="range" min={1} max={chunks.length} value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="top_k" /></label>}
          <p className="rag-note">Cosine similarity is 1 for the same direction and 0 for unrelated vectors. The k highest-scoring chunks go forward (top_k = {k}). A larger k gives more recall but a longer, noisier prompt; 3 to 10 is typical, often followed by a re-ranker.</p>
        </div>
      )}
      {stage === 'prompt' && (
        <div className="rag-card">
          <h4>The augmented prompt sent to the LLM (top_k = {k})</h4>
          <pre className="rag-pre rag-prompt">{prompt}</pre>
          <p className="rag-note">This is the "augmented" in RAG: an instruction, the retrieved chunks numbered so they can be cited, then the question. About {Math.round(prompt.split(/\s+/).length * 1.3)} tokens.</p>
        </div>
      )}
      {stage === 'answer' && (
        <div className="rag-card">
          <h4>Generation</h4>
          <div className={`rag-verdict ${grounded ? 'good' : 'bad'}`}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" opacity=".14" />{grounded ? <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M8 8l8 8M16 8l-8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />}</svg>
            <p>{grounded
              ? <><b>"A manager must approve a leave request within 2 days [{citeN}]."</b><br /><span className="rag-note">Context [{citeN}] contains "A manager approves the request within 2 days.", so the answer is grounded and the citation can be checked.</span></>
              : <><b>"I don't know. The provided context does not say how soon a manager must approve a request."</b><br /><span className="rag-note">None of the {k} retrieved chunks holds the whole answer sentence. Instructed to answer only from context, a well-behaved model declines; a careless prompt would let it guess. Retrieval failed, so generation cannot succeed.</span></>}</p>
          </div>
          {!grounded && (
            <div style={{ marginTop: 12 }}>
              <h4>What retrieval handed the model (top_k = {k})</h4>
              <pre className="rag-pre rag-prompt">{top.map((i, n) => `[${n + 1}] ${chunks[i].text.replace(/\n+/g, ' ')}`).join('\n')}</pre>
            </div>
          )}
          <p className="rag-note" style={{ marginTop: 10 }}>The answer shown is what a grounded LLM produces from exactly this prompt. Production systems then check it: is every claim supported by the cited chunk (faithfulness), and does it answer the question (relevance)? The Evaluating RAG lesson covers these checks.</p>
        </div>
      )}
    </div>
  );
}
