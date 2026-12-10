import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type ContrastMode = 'untrained' | 'trained' | 'flat';

export default function TfContrastiveBatchMatrixDiagram() {
  const t = useVizTokens();
  const [mode, setMode] = useState<ContrastMode>('trained');

  const views: Record<
    ContrastMode,
    {
      title: string;
      rows: { label: string; cos: string; prob: number; positive?: boolean }[];
      status: string;
    }
  > = {
    untrained: {
      title: 'Step 0 (tau = 0.10): row 1 loss = 15.02',
      rows: [
        { label: 'A1 (true match)', cos: '-0.74', prob: 0.0, positive: true },
        { label: 'A2 (in-batch neg)', cos: '-0.49', prob: 0.0 },
        { label: 'A3 (in-batch neg)', cos: '+0.76', prob: 1.0 },
        { label: 'A4 (in-batch neg)', cos: '-0.94', prob: 0.0 },
      ],
      status: 'Untrained (step 0, tau = 0.10): Q1 scores +0.76 against wrong answer A3 and -0.74 against A1, giving row loss 15.02.',
    },
    trained: {
      title: 'Step 60 (tau = 0.10): row 1 loss = 0.012',
      rows: [
        { label: 'A1 (true match)', cos: '+0.77', prob: 0.988, positive: true },
        { label: 'A2 (in-batch neg)', cos: '-0.94', prob: 0.0 },
        { label: 'A3 (in-batch neg)', cos: '+0.33', prob: 0.012 },
        { label: 'A4 (in-batch neg)', cos: '-0.98', prob: 0.0 },
      ],
      status: 'Trained (step 60, tau = 0.10): A1 cosine reaches +0.77, softmax probability hits 0.988, and row 1 InfoNCE loss drops to 0.012.',
    },
    flat: {
      title: 'Step 60 (tau = 1.00): row 1 loss = 0.693',
      rows: [
        { label: 'A1 (true match)', cos: '+0.77', prob: 0.5, positive: true },
        { label: 'A2 (in-batch neg)', cos: '-0.94', prob: 0.091 },
        { label: 'A3 (in-batch neg)', cos: '+0.33', prob: 0.322 },
        { label: 'A4 (in-batch neg)', cos: '-0.98', prob: 0.087 },
      ],
      status: 'Large temperature (tau = 1.00): even with identical cosines, softmax flattens A1 probability to 0.500 and stalls loss at 0.693.',
    },
  };

  const active = views[mode];

  return (
    <VisualizationContainer footer="InfoNCE turns a batch of 4 pairs into a 4-way softmax classification. Small temperature tau = 0.10 sharpens cosine gaps so the matching pair claims 0.988 probability instead of stalling at 0.500.">
      <VisualizationHeader
        title="Q1 row probabilities and temperature sharpening"
        description="Inspect Q1 against its true answer A1 and three in-batch negatives before training, after training, and with tau raised to 1.0."
      />
      <PillSelect<ContrastMode>
        label="Batch state"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'untrained', label: 'Untrained (step 0)' },
          { value: 'trained', label: 'Trained (tau = 0.10)' },
          { value: 'flat', label: 'Warm tau (1.00)' },
        ]}
      />
      <svg
        viewBox="0 0 340 205"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={active.status}
      >
        <text x={12} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          {active.title}
        </text>
        {active.rows.map((r, i) => {
          const y = 40 + i * 38;
          const w = Math.max(3, Math.round(r.prob * 115));
          const barColor = r.positive ? t.accentPrimary : t.accentDanger;
          return (
            <g key={r.label}>
              <text x={12} y={y + 20} fill={r.positive ? t.accentPrimary : t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={r.positive ? 700 : 400}>
                {r.label}
              </text>
              <text x={142} y={y + 20} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
                {r.cos}
              </text>
              <rect x={188} y={y + 4} width={100} height={22} rx={3} fill={t.surfaceAlt} />
              <rect x={188} y={y + 4} width={Math.min(100, w)} height={22} rx={3} fill={barColor} />
              <SketchRect x={188} y={y + 4} width={100} height={22} color={t.border} roughness={1.1} strokeWidth={1.2} id={`cb-${mode}-${i}`} />
              <text x={294} y={y + 20} fill={barColor} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                {r.prob.toFixed(2)}
              </text>
            </g>
          );
        })}
      </svg>
      <p role="status">{active.status}</p>
    </VisualizationContainer>
  );
}
