import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer } from '../primitives';

/** grid = [[0, 0], [0, 0]]; copy it three ways, then set copy[0][0] = 9. Who sees the 9? */
type Mode = 'alias' | 'shallow' | 'deep';
const CODE: Record<Mode, string> = { alias: 'g2 = grid', shallow: 'g2 = grid.copy()   # or list(grid), grid[:]', deep: 'import copy;  g2 = copy.deepcopy(grid)' };
const NOTE: Record<Mode, string> = {
  alias: 'One outer list, two names. g2[0][0] = 9 changes grid too.',
  shallow: 'A new outer list, but it holds references to the SAME inner lists. g2[0][0] = 9 still changes grid[0][0].',
  deep: 'New outer list AND new inner lists. g2[0][0] = 9 leaves grid untouched.',
};

export default function CopyDepthDiagram() {
  const t = useVizTokens();
  const [m, setM] = useState<Mode>('shallow');
  const shared = m !== 'deep', sameOuter = m === 'alias';
  const box = (x: number, y: number, w: number, h: number, label: string, sub: string, hot = false) => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={7} fill={hot ? t.accentWarn : t.surfaceAlt} stroke={t.textPrimary} strokeWidth={1.6} />
      <text x={x + w / 2} y={y + 15} textAnchor="middle" fontSize={11} fill={t.textSecondary}>{sub}</text>
      <text x={x + w / 2} y={y + h - 10} textAnchor="middle" fontSize={15} fontFamily="monospace" fill={t.textPrimary}>{label}</text>
    </g>
  );
  const arrow = (x1: number, y1: number, x2: number, y2: number, k: string) => <path key={k} d={`M${x1},${y1} L${x2},${y2}`} stroke={t.accentPrimary} strokeWidth={2} markerEnd="url(#cd-arrow)" fill="none" />;
  return (
    <VisualizationContainer footer="A shallow copy duplicates only the outer container; the items inside are still shared references. With nested mutable items (lists of lists, dicts of lists) that is usually not what you want: use copy.deepcopy, or build the inner lists fresh.">
      <div role="group" aria-label="Copy mode" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        {(['alias', 'shallow', 'deep'] as Mode[]).map((k) => (
          <button key={k} type="button" aria-pressed={m === k} onClick={() => setM(k)} style={{ padding: '4px 12px', borderRadius: 14, border: `1.5px solid ${t.textPrimary}`, background: m === k ? t.accentWarn : t.surface, color: t.textPrimary, cursor: 'pointer' }}>
            {k === 'alias' ? 'g2 = grid' : k === 'shallow' ? 'shallow copy' : 'deep copy'}
          </button>
        ))}
      </div>
      <div style={{ fontFamily: 'monospace', fontSize: 13, background: t.surfaceAlt, borderRadius: 8, padding: '6px 10px', marginBottom: 6, color: t.textPrimary }}>{`grid = [[0, 0], [0, 0]];  ${CODE[m]};  g2[0][0] = 9`}</div>
      <svg viewBox="0 0 520 250" width="100%" style={{ maxWidth: 520 }} role="img" aria-label={NOTE[m]}>
        <defs><marker id="cd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill={t.accentPrimary} /></marker></defs>
        {box(20, 40, 60, 36, 'grid', 'name')}
        {box(20, 170, 60, 36, 'g2', 'name')}
        {box(140, 30, 110, 56, '[ • , • ]', 'outer list')}
        {arrow(80, 58, 138, 58, 'n1')}
        {sameOuter ? arrow(80, 188, 138, 80, 'n2') : (<>{box(140, 160, 110, 56, '[ • , • ]', 'outer list (copy)')}{arrow(80, 188, 138, 188, 'n2')}</>)}
        {box(340, 20, 130, 46, shared ? '[9, 0]' : '[0, 0]', 'inner list A', shared)}
        {box(340, 90, 130, 46, '[0, 0]', 'inner list B')}
        {arrow(220, 50, 338, 42, 'a1')}{arrow(232, 58, 338, 110, 'a2')}
        {!sameOuter && (shared
          ? (<>{arrow(220, 180, 338, 52, 'b1')}{arrow(232, 190, 338, 120, 'b2')}</>)
          : (<>{box(340, 160, 130, 36, '[9, 0]', 'new inner A', true)}{box(340, 205, 130, 36, '[0, 0]', 'new inner B')}{arrow(220, 180, 338, 178, 'b1')}{arrow(232, 192, 338, 222, 'b2')}</>))}
      </svg>
      <p style={{ margin: '4px 0 0', color: t.textPrimary, fontSize: 15 }}>{NOTE[m]}</p>
    </VisualizationContainer>
  );
}
