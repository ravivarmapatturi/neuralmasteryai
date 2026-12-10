import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type OptMode = 'sgd32' | 'adam32' | 'adamMixed';

export default function TfTrainingStepMemoryDiagram() {
  const t = useVizTokens();
  const [mode, setMode] = useState<OptMode>('adamMixed');

  const configs: Record<
    OptMode,
    {
      total: number;
      items: { label: string; gb: number; color: string }[];
      status: string;
    }
  > = {
    sgd32: {
      total: 0.8,
      items: [
        { label: 'Weights (fp32)', gb: 0.4, color: t.accentSecondary },
        { label: 'Grads (fp32)', gb: 0.4, color: t.accentPurple },
        { label: 'FP32 master', gb: 0.0, color: t.accentWarn },
        { label: 'Optimizer m,v', gb: 0.0, color: t.accentPrimary },
      ],
      status: 'Plain FP32 SGD on 100M parameters uses 0.80 GB static VRAM (weights + gradients) before activations.',
    },
    adam32: {
      total: 1.6,
      items: [
        { label: 'Weights (fp32)', gb: 0.4, color: t.accentSecondary },
        { label: 'Grads (fp32)', gb: 0.4, color: t.accentPurple },
        { label: 'FP32 master', gb: 0.0, color: t.accentWarn },
        { label: 'AdamW m+v', gb: 0.8, color: t.accentDanger },
      ],
      status: 'Pure FP32 AdamW uses 1.60 GB static VRAM (16 bytes/param) and lacks bf16 Tensor-core speed.',
    },
    adamMixed: {
      total: 1.6,
      items: [
        { label: 'Weights (bf16)', gb: 0.2, color: t.accentSecondary },
        { label: 'Grads (bf16)', gb: 0.2, color: t.accentPurple },
        { label: 'FP32 master', gb: 0.4, color: t.accentWarn },
        { label: 'AdamW m+v', gb: 0.8, color: t.accentPrimary },
      ],
      status: 'Mixed-precision bf16 + fp32 AdamW uses 1.60 GB static VRAM for 100M parameters while accelerating forward/backward passes.',
    },
  };

  const active = configs[mode];
  const maxBar = 0.8;

  return (
    <VisualizationContainer footer="For a 100M-parameter model, AdamW stores two FP32 moments (0.80 GB) plus master weights (0.40 GB), dwarfing the 0.20 GB bf16 weights alone before activations are even counted.">
      <VisualizationHeader
        title="Static training VRAM for a 100M-parameter model"
        description="Switch optimizer precision setups to see where the 1.60 GB of static parameter, gradient, and optimizer state sits."
      />
      <PillSelect<OptMode>
        label="Precision & optimizer"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'sgd32', label: 'SGD fp32 (0.80 GB)' },
          { value: 'adam32', label: 'AdamW fp32 (1.60 GB)' },
          { value: 'adamMixed', label: 'Mixed bf16+fp32 (1.60 GB)' },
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
          Total static state: {active.total.toFixed(2)} GB (excl. activations)
        </text>
        {active.items.map((item, i) => {
          const y = 40 + i * 38;
          const w = item.gb === 0 ? 0 : Math.round((item.gb / maxBar) * 145);
          return (
            <g key={item.label}>
              <text x={12} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
                {item.label}
              </text>
              <rect x={128} y={y + 4} width={145} height={22} rx={3} fill={t.surfaceAlt} />
              {w > 0 && <rect x={128} y={y + 4} width={w} height={22} rx={3} fill={item.color} />}
              <SketchRect x={128} y={y + 4} width={145} height={22} color={t.border} roughness={1.1} strokeWidth={1.2} id={`mem-${mode}-${i}`} />
              <text x={282} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                {item.gb.toFixed(2)} GB
              </text>
            </g>
          );
        })}
      </svg>
      <p role="status">{active.status}</p>
    </VisualizationContainer>
  );
}
