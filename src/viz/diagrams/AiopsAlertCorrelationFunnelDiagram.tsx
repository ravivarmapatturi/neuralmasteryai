import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type View = 'raw' | 'dedupe' | 'balanced' | 'eager';

export default function AiopsAlertCorrelationFunnelDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<View>('balanced');

  const bars: Record<View, { rows: { label: string; count: number; color: string }[]; status: string }> = {
    raw: {
      rows: [
        { label: 'Payment', count: 1900, color: t.accentDanger },
        { label: 'Database', count: 620, color: t.accentWarn },
        { label: 'Load bal.', count: 480, color: t.accentSecondary },
        { label: 'Mobile app', count: 400, color: t.accentPurple },
      ],
      status: '3,400 raw alerts arrive across four layers in ten minutes.',
    },
    dedupe: {
      rows: [
        { label: 'Raw alerts', count: 3400, color: t.accentDanger },
        { label: 'After dedupe', count: 40, color: t.accentSecondary },
      ],
      status: 'Fingerprinting (service + check + host) collapses 3,400 repeats into 40 alerts.',
    },
    balanced: {
      rows: [
        { label: 'Raw storm', count: 3400, color: t.textMuted },
        { label: 'Checkout inc.', count: 1, color: t.accentPrimary },
        { label: 'Search disk', count: 1, color: t.accentWarn },
      ],
      status: 'Balanced correlation yields 1 checkout incident while keeping unrelated search disk-full separate.',
    },
    eager: {
      rows: [
        { label: 'Raw storm', count: 3400, color: t.textMuted },
        { label: 'Merged inc.', count: 1, color: t.accentDanger },
        { label: 'Hidden disk', count: 0, color: t.accentDanger },
      ],
      status: 'Over-eager grouping swallows the separate search disk-full alert into checkout.',
    },
  };

  const active = bars[view];

  return (
    <VisualizationContainer footer="Deduplication safely collapses exact fingerprint repeats (3,400 down to 40). Topology and time correlation then group those 40 into one checkout incident, while bounded windows prevent unrelated failures like search disk-full from being buried.">
      <VisualizationHeader
        title="Collapse duplicates, then group by topology"
        description="Inspect the Diwali 20:15 storm from 3,400 raw alerts through fingerprinting to balanced vs. over-eager correlation."
      />
      <PillSelect<View>
        label="Grouping stage"
        value={view}
        onChange={setView}
        options={[
          { value: 'raw', label: '1. Raw (3,400)' },
          { value: 'dedupe', label: '2. Dedupe (40)' },
          { value: 'balanced', label: '3. Balanced (1+1)' },
          { value: 'eager', label: 'Over-grouped' },
        ]}
      />
      <svg
        viewBox="0 0 340 220"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={active.status}
      >
        {active.rows.map((r, i) => {
          const y = 20 + i * 48;
          const w = r.count === 0 ? 0 : Math.max(12, Math.round((Math.log10(r.count + 1) / Math.log10(3401)) * 172));
          return (
            <g key={r.label}>
              <text x={10} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
                {r.label}
              </text>
              <rect x={118} y={y + 3} width={172} height={24} rx={3} fill={t.surfaceAlt} />
              {w > 0 && <rect x={118} y={y + 3} width={w} height={24} rx={3} fill={r.color} />}
              <SketchRect x={118} y={y + 3} width={172} height={24} color={t.border} roughness={1.1} strokeWidth={1.3} id={`corr-${view}-${i}`} />
              <text x={296} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                {r.count}
              </text>
            </g>
          );
        })}
        <text x={10} y={208} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          Log bar width · exact counts at right
        </text>
      </svg>
      <p role="status">{active.status}</p>
    </VisualizationContainer>
  );
}
