import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type DistMode = 'ddp' | 'zero1' | 'zero2' | 'zero3' | 'bubble';

export default function TfDistributedMemoryDiagram() {
  const t = useVizTokens();
  const [mode, setMode] = useState<DistMode>('zero3');

  const vramConfigs: Record<
    Exclude<DistMode, 'bubble'>,
    { params: number; grads: number; opt: number; total: number; fits80: boolean; status: string }
  > = {
    ddp: {
      params: 14.0,
      grads: 14.0,
      opt: 84.0,
      total: 112.0,
      fits80: false,
      status: 'Plain DDP on 8 GPUs stores 112.0 GB static state on every GPU (OOM on an 80 GB GPU).',
    },
    zero1: {
      params: 14.0,
      grads: 14.0,
      opt: 10.5,
      total: 38.5,
      fits80: true,
      status: 'ZeRO-1 shards the 84 GB FP32 optimizer + master state across 8 GPUs: 38.50 GB static VRAM per GPU.',
    },
    zero2: {
      params: 14.0,
      grads: 1.75,
      opt: 10.5,
      total: 26.25,
      fits80: true,
      status: 'ZeRO-2 shards optimizer state and gradients across 8 GPUs: 26.25 GB static VRAM per GPU.',
    },
    zero3: {
      params: 1.75,
      grads: 1.75,
      opt: 10.5,
      total: 14.0,
      fits80: true,
      status: 'FSDP / ZeRO-3 shards parameters, gradients, and optimizer state across 8 GPUs: 14.00 GB static VRAM per GPU.',
    },
  };

  const maxGb = 112;

  return (
    <VisualizationContainer footer="For a 7B model in bf16 + fp32 AdamW (112 GB total static state), sharding across 8 GPUs drops per-GPU VRAM from 112.0 GB (DDP OOM on 80 GB) to 14.0 GB (FSDP/ZeRO-3).">
      <VisualizationHeader
        title="Per-GPU static VRAM for a 7B model on 8 GPUs"
        description="Compare DDP and ZeRO-1/2/3 sharding against an 80 GB GPU limit, or inspect pipeline bubble overhead."
      />
      <PillSelect<DistMode>
        label="Distributed mode"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'ddp', label: 'DDP' },
          { value: 'zero1', label: 'ZeRO-1' },
          { value: 'zero2', label: 'ZeRO-2' },
          { value: 'zero3', label: 'FSDP / ZeRO-3' },
          { value: 'bubble', label: 'Pipeline bubble' },
        ]}
      />
      {mode !== 'bubble' ? (
        (() => {
          const cfg = vramConfigs[mode];
          const bars = [
            { label: 'Params (bf16)', val: cfg.params, color: t.accentSecondary },
            { label: 'Grads (bf16)', val: cfg.grads, color: t.accentPurple },
            { label: 'Opt + master', val: cfg.opt, color: t.accentWarn },
            { label: 'Total / GPU', val: cfg.total, color: cfg.fits80 ? t.accentPrimary : t.accentDanger },
          ];
          return (
            <>
              <svg
                viewBox="0 0 340 205"
                width="100%"
                style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
                role="img"
                aria-label={cfg.status}
              >
                <text x={12} y={24} fill={cfg.fits80 ? t.accentPrimary : t.accentDanger} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {cfg.fits80 ? `Fits 80 GB GPU (${cfg.total.toFixed(2)} GB static)` : `OOM on 80 GB GPU (${cfg.total.toFixed(1)} GB static)`}
                </text>
                {bars.map((b, i) => {
                  const y = 40 + i * 38;
                  const w = Math.max(4, Math.round((b.val / maxGb) * 140));
                  return (
                    <g key={b.label}>
                      <text x={12} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
                        {b.label}
                      </text>
                      <rect x={125} y={y + 4} width={140} height={22} rx={3} fill={t.surfaceAlt} />
                      <rect x={125} y={y + 4} width={w} height={22} rx={3} fill={b.color} />
                      <SketchRect x={125} y={y + 4} width={140} height={22} color={t.border} roughness={1.1} strokeWidth={1.2} id={`dist-${mode}-${i}`} />
                      <text x={272} y={y + 20} fill={b.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                        {b.val.toFixed(2)} GB
                      </text>
                    </g>
                  );
                })}
              </svg>
              <p role="status">{cfg.status}</p>
            </>
          );
        })()
      ) : (
        <>
          <svg
            viewBox="0 0 340 175"
            width="100%"
            style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
            role="img"
            aria-label="With 4 pipeline stages, 4 micro-batches lose 42.9% of time to pipeline bubbles versus 15.8% with 16 micro-batches."
          >
            <text x={12} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
              Pipeline idle bubble (p = 4 stages): (p - 1) / (p - 1 + m)
            </text>
            {[
              { label: 'm = 4 micro-batches', pct: 42.9, color: t.accentDanger },
              { label: 'm = 16 micro-batches', pct: 15.8, color: t.accentPrimary },
            ].map((row, i) => {
              const y = 46 + i * 50;
              const w = Math.round((row.pct / 50) * 125);
              return (
                <g key={row.label}>
                  <text x={12} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
                    {row.label}
                  </text>
                  <rect x={162} y={y + 3} width={125} height={24} rx={3} fill={t.surfaceAlt} />
                  <rect x={162} y={y + 3} width={w} height={24} rx={3} fill={row.color} />
                  <SketchRect x={162} y={y + 3} width={125} height={24} color={t.border} roughness={1.1} strokeWidth={1.2} id={`bub-${i}`} />
                  <text x={294} y={y + 20} fill={row.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                    {row.pct}%
                  </text>
                </g>
              );
            })}
            <text x={12} y={160} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
              More micro-batches shrink bubble waste, but need more activation VRAM.
            </text>
          </svg>
          <p role="status">
            For 4 pipeline stages, 4 micro-batches idle 42.9% of GPU time in bubbles; 16 micro-batches cut bubble idle to 15.8%.
          </p>
        </>
      )}
    </VisualizationContainer>
  );
}
