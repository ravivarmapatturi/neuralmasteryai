import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Tab = 'cqrs' | 'snapshot';

export default function CqrsEventReplayDiagram() {
  const t = useVizTokens();
  const [tab, setTab] = useState<Tab>('cqrs');

  return (
    <VisualizationContainer footer="CQRS isolates 400 writes/s on 1 write store from 12,000 reads/s across 6 read replicas fed by projections. Event sourcing records order 981 as immutable events and uses periodic snapshots so replay reads 40 events instead of 1,200.">
      <VisualizationHeader
        title="Separate read scale from event replay"
        description="Switch between the CQRS read/write traffic split and event-sourcing replay with vs. without snapshots."
      />
      <PillSelect<Tab>
        label="Diagram view"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'cqrs', label: 'CQRS read/write split' },
          { value: 'snapshot', label: 'Snapshot replay cost' },
        ]}
      />
      {tab === 'cqrs' ? (
        <svg
          viewBox="0 0 340 215"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Write path: 400 writes/s on 1 write DB; Read path: 12,000 reads/s across 6 read replicas"
        >
          <rect x={12} y={16} width={150} height={150} rx={5} fill={t.surfaceAlt} />
          <SketchRect x={12} y={16} width={150} height={150} color={t.accentSecondary} roughness={1.3} strokeWidth={1.6} id="cqrs-write" />
          <text x={87} y={44} textAnchor="middle" fill={t.accentSecondary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            Command side
          </text>
          <text x={87} y={72} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            400 writes/s
          </text>
          <text x={87} y={98} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            1 write DB
          </text>
          <text x={87} y={124} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Validates rules
          </text>
          <text x={87} y={150} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Emits OrderPlaced
          </text>

          <rect x={178} y={16} width={150} height={150} rx={5} fill={t.surfaceAlt} />
          <SketchRect x={178} y={16} width={150} height={150} color={t.accentPrimary} roughness={1.3} strokeWidth={1.6} id="cqrs-read" />
          <text x={253} y={44} textAnchor="middle" fill={t.accentPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            Query side
          </text>
          <text x={253} y={72} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            12,000 reads/s
          </text>
          <text x={253} y={98} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            6 read replicas
          </text>
          <text x={253} y={124} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Projector view
          </text>
          <text x={253} y={150} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Eventual lag
          </text>

          <text x={170} y={196} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            30:1 read/write load scaled independently
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 340 190"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Order 981 replay without snapshot reads 1200 events vs 40 events with snapshot every 100 events"
        >
          {[
            { label: 'No snapshot', count: 1200, color: t.accentDanger },
            { label: 'With snapshot', count: 40, color: t.accentPrimary },
          ].map((row, i) => {
            const y = 26 + i * 54;
            const w = Math.max(8, Math.round((row.count / 1200) * 155));
            return (
              <g key={row.label}>
                <text x={10} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
                  {row.label}
                </text>
                <rect x={122} y={y + 3} width={155} height={24} rx={3} fill={t.surfaceAlt} />
                <rect x={122} y={y + 3} width={w} height={24} rx={3} fill={row.color} />
                <SketchRect x={122} y={y + 3} width={155} height={24} color={t.border} roughness={1.1} strokeWidth={1.3} id={`snap-${i}`} />
                <text x={285} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {row.count}
                </text>
              </g>
            );
          })}
          <text x={10} y={162} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Order 981 replay (snapshot every 100 events)
          </text>
        </svg>
      )}
      <p role="status">
        {tab === 'cqrs'
          ? '400 writes/s hit 1 write store while 12,000 reads/s spread across 6 read replicas (2,000 reads/s each).'
          : 'Snapshots shrink order 981 cold-load replay from 1,200 events down to 40 tail events.'}
      </p>
    </VisualizationContainer>
  );
}
