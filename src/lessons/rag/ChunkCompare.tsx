/** Every chunking strategy run on the same document at its default settings, scored side by side. */
import { holdsAnswer, retrieve, stats, STRATEGIES, tokenCount } from './ragWorld';
import './rag.css';

const WHEN: Record<string, string> = {
  character: 'Almost never alone; a baseline to compare against.',
  recursive: 'Default for plain text and mixed documents.',
  token: 'When you must stay under a model\'s token limit exactly.',
  sentence: 'Short factual text: FAQs, policies, support answers.',
  structure: 'Docs with headings: Markdown, HTML, wikis, well-parsed PDFs.',
  semantic: 'Long text with no headings where topics drift (transcripts, essays).',
  'parent-child': 'When answers need surrounding context but search needs precision.',
};

function Mark({ ok }: { ok: boolean }) {
  return <span style={{ color: ok ? 'var(--rag-good)' : 'var(--rag-bad)', fontWeight: 700 }}>{ok ? 'Yes' : 'No'}</span>;
}

export default function ChunkCompare() {
  const rows = STRATEGIES.map((s) => {
    const c = s.run({ size: s.size?.def ?? 0, overlap: s.overlap?.def ?? 0, threshold: s.threshold?.def ?? 0 });
    const st = stats(c); const r = retrieve(c);
    const avgTok = Math.round(c.reduce((a, x) => a + tokenCount(x), 0) / c.length);
    return { s, n: c.length, avgTok, intact: st.intact, topOk: holdsAnswer(c[r.top]) || s.id === 'parent-child', dup: st.dupPct };
  });
  return (
    <div className="rag-stage">
      <div className="rag-head"><h3>Seven strategies, one document</h3><p>Each strategy at its default settings on the leave policy. "Top match holds answer" asks: for our question, does the best-matching chunk contain the whole answer sentence?</p></div>
      <div className="rag-card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.86rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--rag-soft)', fontSize: '.74rem', textTransform: 'uppercase', letterSpacing: '.05em' }}>
              <th style={{ padding: '6px 8px' }}>Strategy</th><th>Chunks</th><th>Avg tokens</th><th>Overlap</th><th>Answer whole</th><th>Top match holds answer</th><th style={{ minWidth: 220 }}>Use it for</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ s, n, avgTok, intact, topOk, dup }) => (
              <tr key={s.id} style={{ borderTop: '1px solid var(--rag-paper-edge)' }}>
                <td style={{ padding: '8px' }}><b>{s.name}</b><br /><code style={{ fontSize: '.72rem', color: 'var(--rag-soft)' }}>{s.lib}</code></td>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>{n}</td><td style={{ fontVariantNumeric: 'tabular-nums' }}>{avgTok}</td><td>{dup}%</td>
                <td><Mark ok={intact} /></td><td><Mark ok={topOk} /></td><td style={{ color: 'var(--rag-soft)', padding: '8px 4px' }}>{WHEN[s.id]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
