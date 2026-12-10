import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type LoopMode = 'frozen' | 'validated' | 'blocked';

export default function AiopsFeedbackCalibrationDiagram() {
  const t = useVizTokens();
  const [mode, setMode] = useState<LoopMode>('validated');

  const data: Record<LoopMode, { bars: { label: string; pct: number; color: string }[]; status: string }> = {
    frozen: {
      bars: [
        { label: 'Month 1', pct: 61, color: t.textMuted },
        { label: 'Month 3', pct: 61, color: t.textMuted },
        { label: 'Month 6', pct: 61, color: t.accentDanger },
      ],
      status: 'Without post-incident labels, root-cause accuracy stays stuck at 61% and repeats misses.',
    },
    validated: {
      bars: [
        { label: 'Month 1', pct: 61, color: t.accentSecondary },
        { label: 'Month 3', pct: 72, color: t.accentSecondary },
        { label: 'Month 6', pct: 84, color: t.accentPrimary },
      ],
      status: 'Two-reviewer verdicts and golden-benchmark gating lift root-cause accuracy from 61% to 72% to 84%.',
    },
    blocked: {
      bars: [
        { label: 'Current prod', pct: 84, color: t.accentPrimary },
        { label: 'Noisy cand.', pct: 76, color: t.accentDanger },
        { label: 'Served live', pct: 84, color: t.accentPrimary },
      ],
      status: 'Golden-benchmark gate catches label drift (76% < 84%), blocks promotion, and keeps the 84% model live.',
    },
  };

  const active = data[mode];

  return (
    <VisualizationContainer footer="Post-incident reviews turn human verdicts on grouping, cause, and fix outcome into training labels. Testing candidates on a fixed golden incident benchmark prevents bad reviews from degrading production accuracy.">
      <VisualizationHeader
        title="How incident reviews improve models safely"
        description="Compare an uncalibrated frozen model, steady 61% -> 72% -> 84% refinement, and a blocked regression."
      />
      <PillSelect<LoopMode>
        label="Feedback regime"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'frozen', label: 'No feedback' },
          { value: 'validated', label: 'Validated loop' },
          { value: 'blocked', label: 'Regression blocked' },
        ]}
      />
      <svg
        viewBox="0 0 340 190"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={active.status}
      >
        {active.bars.map((b, i) => {
          const y = 20 + i * 48;
          const w = Math.round((b.pct / 100) * 185);
          return (
            <g key={b.label}>
              <text x={10} y={y + 20} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={600}>
                {b.label}
              </text>
              <rect x={115} y={y + 3} width={185} height={24} rx={3} fill={t.surfaceAlt} />
              <rect x={115} y={y + 3} width={w} height={24} rx={3} fill={b.color} />
              <SketchRect x={115} y={y + 3} width={185} height={24} color={t.border} roughness={1.1} strokeWidth={1.3} id={`fb-${mode}-${i}`} />
              <text x={306} y={y + 20} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
                {b.pct}%
              </text>
            </g>
          );
        })}
        <text x={10} y={176} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          Metric: correct root cause % on test set
        </text>
      </svg>
      <p role="status">{active.status}</p>
    </VisualizationContainer>
  );
}
