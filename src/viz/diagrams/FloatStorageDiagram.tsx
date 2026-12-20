import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer } from '../primitives';

/**
 * What a float really stores. JavaScript numbers and Python floats are the same IEEE-754 doubles, so the exact
 * stored value is computed live here with toPrecision (exact up to 100 significant digits).
 */
const CASES: { label: string; v: number; note: string }[] = [
  { label: '0.1', v: 0.1, note: '0.1 has no exact binary form, so the nearest double is stored, a tiny bit above 0.1.' },
  { label: '0.2', v: 0.2, note: 'Same for 0.2: stored slightly above.' },
  { label: '0.1 + 0.2', v: 0.1 + 0.2, note: 'The two small errors add up: the sum lands on the double just above 0.3.' },
  { label: '0.3', v: 0.3, note: 'But typing 0.3 gives the double just BELOW 0.3, a different number. So 0.1 + 0.2 == 0.3 is False.' },
  { label: '0.5', v: 0.5, note: '0.5 = 1/2 is a power of two, so it is stored exactly. Halves, quarters, eighths are exact.' },
  { label: 'float(2**53 + 1)', v: 2 ** 53 + 1, note: 'Doubles have 53 bits of precision: above 2**53 not every integer fits, so the float rounds to 9007199254740992. (A Python int would stay exact.)' },
];

const exact = (v: number) => {
  const s = v.toPrecision(60);
  return s.includes('e') ? s : s.replace(/0+$/, '').replace(/\.$/, '');
};

export default function FloatStorageDiagram() {
  const t = useVizTokens();
  const [i, setI] = useState(2);
  const c = CASES[i];
  const shown = exact(c.v), repr = Number.isInteger(c.v) ? `${c.v}.0` : String(c.v);
  return (
    <VisualizationContainer footer="Python prints the shortest decimal that rounds back to the same float (here repr), which hides the error. The exact stored value is what arithmetic actually uses. Compare floats with math.isclose, and use decimal.Decimal or integer cents for money.">
      <div role="group" aria-label="Value" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        {CASES.map((k, j) => (
          <button key={k.label} type="button" aria-pressed={i === j} onClick={() => setI(j)} style={{ padding: '4px 10px', borderRadius: 14, border: `1.5px solid ${t.textPrimary}`, background: i === j ? t.accentWarn : t.surface, color: t.textPrimary, cursor: 'pointer', fontFamily: 'monospace' }}>{k.label}</button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '6px 12px', alignItems: 'baseline', color: t.textPrimary }}>
        <span style={{ color: t.textSecondary }}>you type</span><code style={{ fontSize: 15 }}>{c.label}</code>
        <span style={{ color: t.textSecondary }}>Python prints</span><code style={{ fontSize: 15 }}>{repr}</code>
        <span style={{ color: t.textSecondary }}>actually stored</span>
        <code style={{ fontSize: 14, wordBreak: 'break-all' }}>
          {shown.split('').map((ch, k) => <span key={k} style={{ background: k >= repr.length && repr.length < shown.length ? t.accentWarn : 'transparent' }}>{ch}</span>)}
        </code>
      </div>
      <p style={{ margin: '10px 0 0', color: t.textPrimary, fontSize: 15 }}>{c.note}</p>
    </VisualizationContainer>
  );
}
