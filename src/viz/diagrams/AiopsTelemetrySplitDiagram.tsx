import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Mode = 'everything' | 'sampled';

export default function AiopsTelemetrySplitDiagram() {
  const t = useVizTokens();
  const [mode, setMode] = useState<Mode>('sampled');
  const sampled = mode === 'sampled';
  const dailyGb = sampled ? 600 : 4000;
  const maxGb = 4000;
  const barWidth = Math.round((dailyGb / maxGb) * 230);

  return (
    <VisualizationContainer footer="Collecting every debug log from 400 services generates 4,000 GB/day. Dropping debug noise and tail-sampling healthy traces cuts daily volume to 600 GB/day while preserving error traces, metrics, and deploy events across hot stream and cold store.">
      <VisualizationHeader
        title="Collect with purpose across two speeds"
        description="Compare unthrottled collection with sampled telemetry split between a live hot stream and a cold history store."
      />
      <PillSelect<Mode>
        label="Ingestion policy"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'everything', label: 'Collect everything (4,000 GB)' },
          { value: 'sampled', label: 'Sample & filter (600 GB)' },
        ]}
      />
      <svg
        viewBox="0 0 340 235"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={`Daily telemetry volume across 400 services is ${dailyGb} GB under ${mode} policy`}
      >
        <text x={12} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          Daily ingest from 400 services: {dailyGb.toLocaleString('en-US')} GB
        </text>
        <rect x={12} y={36} width={230} height={24} rx={3} fill={t.surfaceAlt} />
        <rect
          x={12}
          y={36}
          width={barWidth}
          height={24}
          rx={3}
          fill={sampled ? t.accentPrimary : t.accentDanger}
        />
        <SketchRect x={12} y={36} width={230} height={24} color={t.border} roughness={1.2} strokeWidth={1.5} id="ingest-bar" />
        <text x={252} y={54} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          {sampled ? '-85%' : '100%'}
        </text>

        <rect x={12} y={84} width={150} height={110} rx={4} fill={t.surfaceAlt} />
        <SketchRect x={12} y={84} width={150} height={110} color={t.accentWarn} roughness={1.3} strokeWidth={1.6} id="hot-stream" />
        <text x={87} y={108} textAnchor="middle" fill={t.accentWarn} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          Hot stream
        </text>
        <text x={87} y={132} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
          Age: seconds
        </text>
        <text x={87} y={154} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          Retention: hours
        </text>
        <text x={87} y={176} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          Live detection
        </text>

        <rect x={178} y={84} width={150} height={110} rx={4} fill={t.surfaceAlt} />
        <SketchRect x={178} y={84} width={150} height={110} color={t.accentSecondary} roughness={1.3} strokeWidth={1.6} id="cold-store" />
        <text x={253} y={108} textAnchor="middle" fill={t.accentSecondary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          Cold store
        </text>
        <text x={253} y={132} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
          Age: months
        </text>
        <text x={253} y={154} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          Cheap object tier
        </text>
        <text x={253} y={176} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          Baseline training
        </text>

        <text x={12} y={220} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          {sampled
            ? 'Errors, metrics, and deploy events stay at 100%.'
            : 'Debug noise crowds out queries and spikes cost.'}
        </text>
      </svg>
      <p role="status">
        {sampled
          ? 'Sampled policy: 600 GB/day across 400 services (3,400 GB/day debug noise dropped).'
          : 'Unfiltered policy: 4,000 GB/day overwhelms query latency and storage cost.'}
      </p>
    </VisualizationContainer>
  );
}
