/**
 * Hybrid search lab on the running example: the policy's 10 sentences as chunks, three questions, keyword
 * (BM25) ranking, vector (dense) ranking and their reciprocal rank fusion, with the fusion constant k live.
 */
import { useMemo, useState } from 'react';
import { bm25, cosine, embed, QUESTIONS, rank, SENTS } from '../three/llm/ChunkingScenes';
import './rag.css';

const QS = [
  ...QUESTIONS.map((q) => ({ q: q.q, gold: q.gold, why: '' })),
  { q: 'Where do I submit the request, which portal?', gold: 3, why: 'exact keywords' },
];
QS[0].why = 'module question'; QS[1].why = 'different words, same meaning'; QS[2].why = 'paraphrase: "boss", "holiday"';

function RankCol({ title, sub, order, scores, gold, fmt }: { title: string; sub: string; order: number[]; scores: number[]; gold: number; fmt: (v: number) => string }) {
  return (
    <div className="rag-card">
      <h4>{title}</h4><p className="rag-note" style={{ margin: '0 0 8px' }}>{sub}</p>
      <ol className="rag-list" style={{ maxHeight: 'none' }}>
        {order.slice(0, 5).map((i, r) => (
          <li key={i} className={i === gold ? 'top' : ''}>
            <span className="rag-pin" style={{ '--c': i === gold ? 'var(--rag-good)' : 'var(--rag-soft)' } as React.CSSProperties}>{r + 1}</span>
            <em title={SENTS[i].t}>{SENTS[i].t}</em><small>{fmt(scores[i])}</small>
          </li>
        ))}
      </ol>
      <p className="rag-note" style={{ marginTop: 6 }}>Correct sentence at rank <b>{order.indexOf(gold) + 1}</b></p>
    </div>
  );
}

export default function HybridLab({ initial = 0 }: { initial?: number }) {
  const [qi, setQi] = useState(initial);
  const [k, setK] = useState(60);
  const texts = SENTS.map((s) => s.t);
  const { q, gold } = QS[qi];
  const r = useMemo(() => {
    const bs = bm25(q, texts); const qv = embed(q); const ds = texts.map((t) => cosine(qv, embed(t)));
    const bo = rank(bs), dor = rank(ds);
    const fused = Array(texts.length).fill(0);
    [bo, dor].forEach((l) => l.forEach((d, rr) => { fused[d] += 1 / (k + rr + 1); }));
    return { bs, ds, bo, dor, fused, fo: rank(fused) };
  }, [q, k, texts]);
  return (
    <div className="rag-stage">
      <div className="rag-tabs" role="group" aria-label="Question">
        {QS.map((x, i) => <button key={i} type="button" aria-pressed={i === qi} onClick={() => setQi(i)}>{x.why}</button>)}
      </div>
      <div className="rag-head"><h3>"{q}"</h3><p>The policy's 10 sentences are the chunks. The green row is the sentence that answers the question.</p></div>
      <div className="rag-grid rag-grid3">
        <RankCol title="Keyword · BM25" sub="Counts matching words, weighted by rarity" order={r.bo} scores={r.bs} gold={gold} fmt={(v) => v.toFixed(2)} />
        <RankCol title="Vector · cosine" sub="Compares meaning vectors" order={r.dor} scores={r.ds} gold={gold} fmt={(v) => v.toFixed(2)} />
        <RankCol title={`Hybrid · RRF (k = ${k})`} sub="Sums 1 / (k + rank) from both lists" order={r.fo} scores={r.fused} gold={gold} fmt={(v) => v.toFixed(4)} />
      </div>
      <div className="rag-ctls"><label className="rag-ctl"><span><code>RRF constant k</code><b>{k}</b></span><input type="range" min={1} max={100} value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="RRF k" /></label></div>
    </div>
  );
}
