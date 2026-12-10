import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Stage = 'raw' | 'normalized' | 'enriched' | 'stale';

export default function AiopsNormalizationLayersDiagram() {
  const t = useVizTokens();
  const [stage, setStage] = useState<Stage>('enriched');

  const lines: Record<Stage, { heading: string; rows: string[]; accent: string; summary: string }> = {
    raw: {
      heading: '3 tools, 3 incompatible formats',
      rows: [
        'Tool A: sev=CRIT host=pay-03',
        'Tool B: severity=P1 node=payment-3',
        'Tool C: ts=1733237100 (UTC)',
      ],
      accent: t.accentDanger,
      summary: 'Raw records cannot be grouped until names, severities, and clocks agree.',
    },
    normalized: {
      heading: 'Parsed, converted, and mapped',
      rows: [
        'severity: critical (CRIT + P1)',
        'host: pay-03 (standard id)',
        'timestamp: 20:15 IST (UTC+05:30)',
      ],
      accent: t.accentSecondary,
      summary: 'All three records now share one schema, unit scale, and timezone.',
    },
    enriched: {
      heading: 'Enriched from service catalog',
      rows: [
        'service: payment · Mumbai',
        'owner: Payments-India',
        'change: config v7.3 at 20:13',
      ],
      accent: t.accentPrimary,
      summary: 'Catalog and deploy context link the 20:15 timeout to config v7.3.',
    },
    stale: {
      heading: 'Stale catalog trap',
      rows: [
        'pay-03 moved to Orders last month',
        'CMDB still lists Payments-India',
        'Alert pages the wrong on-call team',
      ],
      accent: t.accentWarn,
      summary: 'Enrichment misroutes incidents whenever catalog ownership drifts.',
    },
  };

  const active = lines[stage];

  return (
    <VisualizationContainer footer="Normalization aligns field names, severities, units, and timestamps into one schema. Enrichment joins service owner, region, and recent deploy events, provided deploy automation keeps the service catalog current.">
      <VisualizationHeader
        title="From raw tool alerts to enriched clues"
        description="Switch stages to follow the Diwali 20:15 alert through schema normalization, enrichment, and a stale-catalog failure."
      />
      <PillSelect<Stage>
        label="Pipeline stage"
        value={stage}
        onChange={setStage}
        options={[
          { value: 'raw', label: '1. Raw' },
          { value: 'normalized', label: '2. Normalized' },
          { value: 'enriched', label: '3. Enriched' },
          { value: 'stale', label: 'Stale catalog' },
        ]}
      />
      <svg
        viewBox="0 0 340 205"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={`${active.heading}: ${active.rows.join('; ')}`}
      >
        <rect x={12} y={14} width={316} height={152} rx={6} fill={t.surfaceAlt} />
        <SketchRect x={12} y={14} width={316} height={152} color={active.accent} roughness={1.4} strokeWidth={1.8} id={`norm-${stage}`} />
        <text x={28} y={44} fill={active.accent} fontSize={16} fontFamily={FONT_FAMILY} fontWeight={700}>
          {active.heading}
        </text>
        {active.rows.map((row, i) => (
          <text key={row} x={28} y={78 + i * 32} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY}>
            {row}
          </text>
        ))}
        <text x={14} y={192} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          {stage === 'stale' ? 'Automate CMDB updates from CI/CD.' : 'Order matters: normalize shape first.'}
        </text>
      </svg>
      <p role="status">{active.summary}</p>
    </VisualizationContainer>
  );
}
