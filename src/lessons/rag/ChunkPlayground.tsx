/**
 * Interactive chunking playground: the running-example document with every chunk highlighted on the text,
 * live metrics, the retrieval result for the module's question, and the strategy's real parameters as sliders.
 */
import { useMemo, useState } from 'react';
import { ANSWER, type Chunk, cutsAnswer, DOC, DOC_TITLE, holdsAnswer, parentChildSplit, QUESTION, RECURSIVE_SEPARATORS, retrieve, SENT_SIMS, stats, STRATEGIES, type StrategyId, tokenCount } from './ragWorld';
import './rag.css';

const HUES = ['--rag-c1', '--rag-c2', '--rag-c3', '--rag-c4', '--rag-c5', '--rag-c6'];
const hue = (i: number) => `var(${HUES[i % HUES.length]})`;

/** Splits the document into runs of characters that are covered by the same set of chunks. */
function segments(chunks: Chunk[]) {
  const cuts = new Set<number>([0, DOC.length, ANSWER.start, ANSWER.end]);
  chunks.forEach((c) => { cuts.add(c.start); cuts.add(c.end); });
  DOC.split('\n').reduce((pos, line) => { cuts.add(pos); cuts.add(pos + line.length); return pos + line.length + 1; }, 0);
  const pts = [...cuts].filter((x) => x >= 0 && x <= DOC.length).sort((a, b) => a - b);
  const out: { a: number; b: number; ids: number[] }[] = [];
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], b = pts[k + 1]; if (b <= a) continue;
    out.push({ a, b, ids: chunks.map((c, i) => (c.start <= a && c.end >= b ? i : -1)).filter((i) => i >= 0) });
  }
  return out;
}

function Tick({ ok }: { ok: boolean }) {
  return ok
    ? <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" opacity=".14" /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    : <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" opacity=".14" /><path d="M8 8l8 8M16 8l-8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;
}

function DocView({ chunks, showPins = true }: { chunks: Chunk[]; showPins?: boolean }) {
  const segs = useMemo(() => segments(chunks), [chunks]);
  const firstSeg = new Map<number, number>();
  segs.forEach((s, k) => s.ids.forEach((id) => { if (!firstSeg.has(id) && chunks[id].start === s.a) firstSeg.set(id, k); }));
  return (
    <div className="rag-doc">
      <div className="rag-doc-bar"><b>{DOC_TITLE}.md</b><span>· {DOC.length} characters · {chunks.length} chunks</span></div>
      <div className="rag-doc-body">
        {segs.map((s, k) => {
          // display only: a blank line between paragraphs shows as one line break (offsets stay exact)
          const text = DOC.slice(s.a, s.b).replace(/\n\n/g, '\n');
          const lineStart = DOC.lastIndexOf('\n', s.a - 1) + 1;
          const line = DOC.slice(lineStart, DOC.indexOf('\n', s.a) < 0 ? DOC.length : DOC.indexOf('\n', s.a));
          const cls = line.startsWith('# ') ? 'rag-h1' : line.startsWith('## ') ? 'rag-h2' : '';
          const ans = s.a >= ANSWER.start && s.b <= ANSWER.end;
          const pins = showPins ? s.ids.filter((id) => firstSeg.get(id) === k) : [];
          const style = s.ids.length ? ({ '--c': hue(s.ids[0]), '--c2': hue(s.ids[s.ids.length - 1]) } as React.CSSProperties) : undefined;
          return (
            <span key={k}>
              {pins.map((id) => <span key={id} className="rag-pin" style={{ '--c': hue(id) } as React.CSSProperties} title={`chunk ${id + 1} starts here`}>{id + 1}</span>)}
              <span className={`rag-seg ${cls}`} data-c={s.ids.length === 1 ? '' : undefined} data-ov={s.ids.length > 1 ? '' : undefined} data-ans={ans ? '' : undefined} style={style}>{text}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

function SimChart({ threshold }: { threshold: number }) {
  const w = 320, h = 96, pad = 18, n = SENT_SIMS.length;
  const x = (i: number) => pad + (i * (w - 2 * pad)) / Math.max(1, n - 1);
  const y = (v: number) => h - pad - v * (h - 2 * pad);
  return (
    <svg className="rag-spark" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Similarity between each sentence and the next, with the cut threshold">
      <line x1={pad} x2={w - pad} y1={y(threshold)} y2={y(threshold)} stroke="var(--rag-bad)" strokeDasharray="4 3" />
      <text x={w - pad} y={y(threshold) - 4} textAnchor="end">cut below {threshold.toFixed(2)}</text>
      <polyline fill="none" stroke="var(--rag-accent)" strokeWidth="2" points={SENT_SIMS.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
      {SENT_SIMS.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={4} fill={v < threshold ? 'var(--rag-bad)' : 'var(--rag-accent)'} />)}
      <text x={pad} y={h - 3}>sentence 1→2</text><text x={w - pad} y={h - 3} textAnchor="end">{n}→{n + 1}</text>
    </svg>
  );
}

export interface ChunkPlaygroundProps {
  strategy?: StrategyId;
  /** Hide the strategy picker (a step about one strategy). */
  lock?: boolean;
  size?: number; overlap?: number; threshold?: number;
  /** Hide the sliders (a fixed illustration). */
  still?: boolean;
}

export default function ChunkPlayground({ strategy = 'recursive', lock = false, size, overlap, threshold, still = false }: ChunkPlaygroundProps) {
  const [sid, setSid] = useState<StrategyId>(strategy);
  const s = STRATEGIES.find((x) => x.id === sid)!;
  const [p, setP] = useState(() => ({ size: size ?? s.size?.def ?? 0, overlap: overlap ?? s.overlap?.def ?? 0, threshold: threshold ?? s.threshold?.def ?? 0 }));
  const pick = (id: StrategyId) => { const n = STRATEGIES.find((x) => x.id === id)!; setSid(id); setP({ size: n.size?.def ?? 0, overlap: n.overlap?.def ?? 0, threshold: n.threshold?.def ?? 0 }); };

  const chunks = useMemo(() => s.run(p), [s, p]);
  const st = stats(chunks);
  const r = useMemo(() => retrieve(chunks), [chunks]);
  const top = chunks[r.top];
  const holders = chunks.map((c, i) => (holdsAnswer(c) ? i + 1 : 0)).filter(Boolean);
  const cutters = chunks.map((c, i) => (cutsAnswer(c) ? i + 1 : 0)).filter(Boolean);
  const unit = s.unit === 'tokens' ? 'tokens' : 'chars';
  const len = (c: Chunk) => (s.unit === 'tokens' ? tokenCount(c) : c.end - c.start);
  const parents = sid === 'parent-child' ? parentChildSplit().parents : [];
  const topParent = sid === 'parent-child' && top?.parent !== undefined ? parents[top.parent] : undefined;

  const slider = (key: 'size' | 'overlap' | 'threshold', def?: { min: number; max: number; step: number; label: string }) => def && (
    <label className="rag-ctl" key={key}>
      <span><code>{def.label}</code><b>{key === 'threshold' ? p[key].toFixed(2) : p[key]}</b></span>
      <input type="range" min={def.min} max={key === 'overlap' && s.unit !== 'sentences' && def.max >= p.size ? Math.max(def.min, p.size - 10) : def.max} step={def.step} value={p[key]}
        onChange={(e) => setP((o) => ({ ...o, [key]: Number(e.target.value) }))} aria-label={def.label} />
    </label>
  );

  return (
    <div className="rag-stage">
      {!lock && (
        <div className="rag-tabs" role="group" aria-label="Chunking strategy">
          {STRATEGIES.map((x) => <button key={x.id} type="button" aria-pressed={x.id === sid} onClick={() => pick(x.id)}>{x.name}</button>)}
        </div>
      )}
      <div className="rag-head">
        <h3>{s.name}</h3><code>{s.lib}</code>
        <p>{s.oneLine}</p>
      </div>
      {sid === 'recursive' && (
        <div className="rag-ladder" aria-label="Separators tried in order">
          Tries separators in order:
          {RECURSIVE_SEPARATORS.map((x, i) => <code key={i} className={i <= 2 ? 'used' : ''}>{x === '' ? '"" (any char)' : JSON.stringify(x).replace(/\\n/g, '\\n')}</code>)}
        </div>
      )}
      <div className="rag-grid">
        <DocView chunks={chunks} />
        <div className="rag-side">
          <div className="rag-card">
            <h4>Result</h4>
            <div className="rag-metrics">
              <div className="rag-metric"><b>{st.n}</b><span>chunks</span></div>
              <div className="rag-metric"><b>{sid === 'parent-child' ? parents.length : `${s.unit === 'tokens' ? Math.round(chunks.reduce((a, c) => a + tokenCount(c), 0) / chunks.length) : st.avg}`}</b><span>{sid === 'parent-child' ? 'parent sections' : `avg ${unit} / chunk`}</span></div>
              <div className="rag-metric"><b>{st.dupPct}%</b><span>stored twice (overlap)</span></div>
            </div>
          </div>
          <div className="rag-card">
            <div className={`rag-verdict ${st.intact ? 'good' : 'bad'}`}>
              <Tick ok={st.intact} />
              <p>{st.intact
                ? <>The answer sentence is <b>whole</b> in chunk {holders.join(', ')}.</>
                : <>The answer sentence is <b>split</b> across chunks {cutters.join(' and ')}. No single chunk holds it.</>}</p>
            </div>
          </div>
          <div className="rag-card">
            <h4>Retrieval check</h4>
            <p className="rag-q">Question: <q>{QUESTION}</q></p>
            <div className={`rag-verdict ${holdsAnswer(topParent ?? top) ? 'good' : 'bad'}`}>
              <Tick ok={holdsAnswer(topParent ?? top)} />
              <p>Best match is <b>chunk {r.top + 1}</b> (similarity {r.scores[r.top].toFixed(2)}){topParent ? <>, so the model receives its whole <b>{topParent.heading}</b> section</> : null}. {holdsAnswer(topParent ?? top) ? 'It contains the full answer.' : 'It does not contain the full answer.'}</p>
            </div>
          </div>
          <div className="rag-card">
            <h4>Chunks</h4>
            <ol className="rag-list">
              {chunks.map((c, i) => (
                <li key={i} className={i === r.top ? 'top' : ''} style={{ '--c': hue(i) } as React.CSSProperties}>
                  <span className="rag-pin">{i + 1}</span>
                  <em title={c.text}>{c.text.replace(/\n+/g, ' ')}</em>
                  <small>{len(c)} {unit}</small>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
      {sid === 'semantic' && <div className="rag-card"><h4>Similarity of each sentence to the next</h4><SimChart threshold={p.threshold} /></div>}
      {!still && (s.size || s.overlap || s.threshold) && (
        <div className="rag-ctls">{slider('size', s.size)}{slider('overlap', s.overlap)}{slider('threshold', s.threshold)}</div>
      )}
    </div>
  );
}
