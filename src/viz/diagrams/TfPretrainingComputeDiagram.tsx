import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Mode = 'scaling' | 'packing';

export default function TfPretrainingComputeDiagram() {
  const t = useVizTokens();
  const [mode, setMode] = useState<Mode>('scaling');

  const isScaling = mode === 'scaling';
  const status = isScaling
    ? 'For an 8B model, Chinchilla-optimal trains on 0.16T tokens (7.7e21 FLOPs); inference-aware Llama 3 8B trains on 15.0T tokens (7.2e23 FLOPs, 94x more).'
    : 'Packing documents [300, 500, 1100] with <eos> separators inside a 2,048-token window lifts useful token compute from 30.9% (padded) to 92.8%.';

  return (
    <VisualizationContainer footer="Production 8B LLMs deliberately train far past Chinchilla's 20 tokens/param optimum to cut serving cost, and pack multiple short documents into each sequence so hardware FLOPs aren't wasted on <pad> tokens.">
      <VisualizationHeader
        title="Scaling laws vs. overtraining, and sequence packing"
        description="Compare Chinchilla compute-optimal vs. overtraining on an 8B model, or padded vs. packed token utilization."
      />
      <PillSelect<Mode>
        label="Pretraining lever"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'scaling', label: '8B tokens & FLOPs' },
          { value: 'packing', label: 'Packing vs padding' },
        ]}
      />
      {isScaling ? (
        <svg
          viewBox="0 0 340 190"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={status}
        >
          <text x={12} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            8B parameter model: tokens per parameter
          </text>
          {[
            { label: 'Chinchilla (20x)', val: '0.16T · 7.7e21', w: 12, color: t.accentSecondary },
            { label: 'Overtrained (1,875x)', val: '15.0T · 7.2e23', w: 170, color: t.accentPrimary },
          ].map((r, i) => {
            const y = 46 + i * 52;
            return (
              <g key={r.label}>
                <text x={12} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
                  {r.label}
                </text>
                <rect x={156} y={y + 2} width={170} height={24} rx={3} fill={t.surfaceAlt} />
                <rect x={156} y={y + 2} width={r.w} height={24} rx={3} fill={r.color} />
                <SketchRect x={156} y={y + 2} width={170} height={24} color={t.border} roughness={1.1} strokeWidth={1.2} id={`pre-sc-${i}`} />
                <text x={156} y={y + 42} fill={r.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {r.val} FLOPs
                </text>
              </g>
            );
          })}
          <text x={12} y={176} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            15T tokens on 1,024 H100s (40% MFU) ≈ 20.6 days.
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 340 185"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={status}
        >
          <text x={12} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            Docs [300, 500, 1100] in 2,048-token context
          </text>
          {[
            { label: 'Padded (3 rows)', pct: 30.9, color: t.accentDanger },
            { label: 'Packed (1 row)', pct: 92.8, color: t.accentPrimary },
          ].map((r, i) => {
            const y = 46 + i * 50;
            const w = Math.round((r.pct / 100) * 145);
            return (
              <g key={r.label}>
                <text x={12} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
                  {r.label}
                </text>
                <rect x={135} y={y + 3} width={145} height={24} rx={3} fill={t.surfaceAlt} />
                <rect x={135} y={y + 3} width={w} height={24} rx={3} fill={r.color} />
                <SketchRect x={135} y={y + 3} width={145} height={24} color={t.border} roughness={1.1} strokeWidth={1.2} id={`pre-pk-${i}`} />
                <text x={286} y={y + 20} fill={r.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {r.pct}%
                </text>
              </g>
            );
          })}
          <text x={12} y={166} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Mask cross-doc attention at &lt;eos&gt; boundaries.
          </text>
        </svg>
      )}
      <p role="status">{status}</p>
    </VisualizationContainer>
  );
}
