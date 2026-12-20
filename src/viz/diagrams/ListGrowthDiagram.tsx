import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer } from '../primitives';

/**
 * A list is a growable array of references. CPython (3.9+) over-allocates when it runs out of room:
 * new capacity = (n + n // 8 + 6) & ~3 for the new size n. Capacities after each append are computed here.
 */
const grow = (n: number) => (n + (n >> 3) + 6) & ~3;
function simulate(appends: number) {
  let cap = 0, copies = 0;
  const events: number[] = [];
  for (let n = 1; n <= appends; n++) {
    if (n > cap) { copies += n - 1; cap = grow(n); events.push(n); }
  }
  return { cap, copies, events };
}

export default function ListGrowthDiagram() {
  const t = useVizTokens();
  const [n, setN] = useState(9);
  const { cap, copies, events } = simulate(n);
  const justGrew = events[events.length - 1] === n;
  const CELL = 22, PER = 20, rows = Math.max(1, Math.ceil(cap / PER));
  return (
    <VisualizationContainer footer="Each grey slot is spare capacity: room to append without moving anything. When the list is full, CPython enlarges the block (about 1.125× plus a little), moving the references if it cannot grow in place. Those moves are rare, so append costs O(1) on average (amortized). Inserting or deleting at the front is different: every later reference must shift, which is O(n).">
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, color: t.textPrimary, marginBottom: 8 }}>
        <span style={{ fontFamily: 'monospace' }}>{`after ${n} × append`}</span>
        <input type="range" min={0} max={60} value={n} onChange={(e) => setN(Number(e.target.value))} aria-label="number of appends" style={{ flex: 1 }} />
      </label>
      <svg viewBox={`0 0 ${PER * CELL + 10} ${rows * (CELL + 6) + 10}`} width="100%" style={{ maxWidth: PER * CELL + 10 }} role="img" aria-label={`${n} items, capacity ${cap}`}>
        {Array.from({ length: cap }, (_, k) => {
          const x = 5 + (k % PER) * CELL, y = 5 + Math.floor(k / PER) * (CELL + 6);
          const used = k < n;
          return <rect key={k} x={x} y={y} width={CELL - 3} height={CELL - 3} rx={3} fill={used ? t.accentPrimary : t.surfaceAlt} stroke={t.textPrimary} strokeWidth={1} opacity={used ? 0.9 : 1} />;
        })}
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 18px', marginTop: 8, color: t.textPrimary, fontFamily: 'monospace', fontSize: 14 }}>
        <span>{`len = ${n}`}</span><span>{`capacity = ${cap}`}</span><span>{`spare = ${cap - n}`}</span><span>{`worst-case reference moves so far = ${copies}`}</span>
      </div>
      <p style={{ margin: '6px 0 0', color: justGrew ? t.accentDanger : t.textSecondary, fontSize: 14 }}>
        {n === 0 ? 'An empty list owns no slots yet.' : justGrew ? `Append #${n} found the list full: the block was enlarged to ${cap} slots (if it cannot grow in place, the ${n - 1} references are moved to a new block).` : `Append #${n} used a spare slot: nothing moved.`}
        {` Capacity grew at appends ${events.length ? events.join(', ') : '–'}.`}
      </p>
    </VisualizationContainer>
  );
}
