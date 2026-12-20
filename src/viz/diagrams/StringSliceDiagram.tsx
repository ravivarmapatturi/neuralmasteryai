import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer } from '../primitives';

/** s = "PYTHON!": positive and negative indices, and s[start:stop:step] highlighted live (Python slice rules). */
const S = 'PYTHON!';
const N = S.length;

/** Python's slice.indices for a positive or negative step */
function pick(start: number | null, stop: number | null, step: number): number[] {
  const norm = (v: number | null, dflt: number, lo: number, hi: number) => {
    if (v === null) return dflt;
    const x = v < 0 ? v + N : v;
    return Math.min(Math.max(x, lo), hi);
  };
  const out: number[] = [];
  if (step > 0) {
    const a = norm(start, 0, 0, N), b = norm(stop, N, 0, N);
    for (let k = a; k < b; k += step) out.push(k);
  } else {
    const a = norm(start, N - 1, -1, N - 1), b = norm(stop, -1, -1, N - 1);
    for (let k = a; k > b; k += step) out.push(k);
  }
  return out;
}

const PRESETS: { code: string; a: number | null; b: number | null; c: number }[] = [
  { code: 's[0:2]', a: 0, b: 2, c: 1 },
  { code: 's[2:]', a: 2, b: null, c: 1 },
  { code: 's[-3:]', a: -3, b: null, c: 1 },
  { code: 's[:-1]', a: null, b: -1, c: 1 },
  { code: 's[::2]', a: null, b: null, c: 2 },
  { code: 's[::-1]', a: null, b: null, c: -1 },
];

export default function StringSliceDiagram() {
  const t = useVizTokens();
  const [p, setP] = useState(0);
  const pr = PRESETS[p];
  const idx = pick(pr.a, pr.b, pr.c);
  const result = idx.map((k) => S[k]).join('');
  const CW = 56, X0 = 30, W = X0 * 2 + CW * N;
  return (
    <VisualizationContainer footer="Indices count the gaps' left edges: s[i] is the character starting at i, and a slice s[a:b] takes characters from a up to but not including b. Negative indices count from the end (−1 is the last character). A slice never raises IndexError; it just stops at the ends. Strings are immutable, so a slice is always a new string.">
      <div role="group" aria-label="Slice" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        {PRESETS.map((q, j) => <button key={q.code} type="button" aria-pressed={p === j} onClick={() => setP(j)} style={{ padding: '4px 10px', borderRadius: 14, border: `1.5px solid ${t.textPrimary}`, background: p === j ? t.accentWarn : t.surface, color: t.textPrimary, cursor: 'pointer', fontFamily: 'monospace' }}>{q.code}</button>)}
      </div>
      <svg viewBox={`0 0 ${W} 150`} width="100%" style={{ maxWidth: W }} role="img" aria-label={`${pr.code} gives ${JSON.stringify(result)}`}>
        {S.split('').map((ch, k) => {
          const on = idx.includes(k), order = idx.indexOf(k);
          return (
            <g key={k}>
              <text x={X0 + k * CW + CW / 2} y={22} textAnchor="middle" fontSize={13} fill={t.accentPrimary} fontFamily="monospace">{k}</text>
              <rect x={X0 + k * CW + 3} y={32} width={CW - 6} height={50} rx={6} fill={on ? t.accentWarn : t.surfaceAlt} stroke={t.textPrimary} strokeWidth={1.6} />
              <text x={X0 + k * CW + CW / 2} y={66} textAnchor="middle" fontSize={24} fill={t.textPrimary} fontFamily="monospace">{ch}</text>
              <text x={X0 + k * CW + CW / 2} y={102} textAnchor="middle" fontSize={13} fill={t.accentDanger} fontFamily="monospace">{k - N}</text>
              {on && <text x={X0 + k * CW + CW / 2} y={130} textAnchor="middle" fontSize={12} fill={t.textSecondary}>{`#${order + 1}`}</text>}
            </g>
          );
        })}
      </svg>
      <div style={{ fontFamily: 'monospace', fontSize: 15, color: t.textPrimary }}>{`s = "${S}"   ${pr.code}  →  "${result}"`}</div>
      <p style={{ margin: '6px 0 0', color: t.textSecondary, fontSize: 14 }}>Top numbers: positive index. Red numbers: negative index. #k: the order the slice visits characters.</p>
    </VisualizationContainer>
  );
}
