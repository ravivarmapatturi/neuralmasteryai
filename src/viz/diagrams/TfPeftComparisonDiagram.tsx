import { useState } from 'react';
import { FONT_FAMILY, useVizTokens } from '../../theme/vizTokens';
import { PillSelect, VisualizationContainer, VisualizationHeader } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Mode = 'variants' | 'serving';

const VARIANTS = [
  { name: 'Full fine-tune', pct: '100%', bar: 150, note: 'All weights' },
  { name: 'Adapters', pct: '~3.5%', bar: 92, note: 'Extra layers' },
  { name: 'DoRA', pct: '~0.2%', bar: 54, note: 'Mag + LoRA dir' },
  { name: 'LoRA (q,v)', pct: '0.12%', bar: 42, note: 'Low-rank BA' },
  { name: 'IA3', pct: '~0.03%', bar: 24, note: 'Rescale vectors' },
];

export default function TfPeftComparisonDiagram() {
  const t = useVizTokens();
  const [mode, setMode] = useState<Mode>('variants');

  return (
    <VisualizationContainer footer="PEFT methods differ in what parameters they add and whether those weights fold cleanly into W at inference. Merging eliminates latency overhead; keeping small adapters separate enables multi-tenant serving on one base GPU.">
      <VisualizationHeader
        title="PEFT parameter footprints and serving modes"
        description="Compare parameter-efficient adaptation families or switch to merged vs. multi-LoRA deployment."
      />
      <PillSelect<Mode>
        label="Mode"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'variants', label: 'PEFT variants' },
          { value: 'serving', label: 'Merge vs. Multi-LoRA' },
        ]}
      />

      {mode === 'variants' ? (
        <svg
          viewBox="0 0 360 235"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Illustrative trainable parameter percentages across Full fine-tune, Adapters, DoRA, LoRA, and IA3"
        >
          {VARIANTS.map((v, i) => {
            const y = 20 + i * 38;
            const c = i === 0 ? t.accentDanger : i === 3 ? t.accentPrimary : t.accentSecondary;
            return (
              <g key={v.name}>
                <text x={14} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={i === 3 ? 700 : 400}>
                  {v.name}
                </text>
                <rect x={122} y={y + 2} width={150} height={22} rx={3} fill={t.surfaceAlt} />
                <rect x={122} y={y + 2} width={v.bar} height={22} rx={3} fill={c} />
                <SketchRect x={122} y={y + 2} width={150} height={22} color={c} roughness={1.1} strokeWidth={1.3} id={`peft-v-${i}`} />
                <text x={280} y={y + 18} fill={c} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {v.pct}
                </text>
              </g>
            );
          })}
          <text x={14} y={220} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Illustrative %; DoRA tunes mag + dir
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 360 215"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Comparison of 4 full merged models (56 GB) against 1 shared 7B base plus 4 adapters (14.1 GB)"
        >
          <rect x={14} y={18} width={158} height={144} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={14} y={18} width={158} height={144} color={t.accentDanger} roughness={1.2} strokeWidth={1.5} id="peft-s-full" />
          <text x={93} y={44} textAnchor="middle" fill={t.accentDanger} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            4 Merged Models
          </text>
          <text x={93} y={72} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            4 x 14 GB = 56 GB
          </text>
          <text x={93} y={98} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Zero extra matmul
          </text>
          <text x={93} y={124} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            1 replica per task
          </text>

          <rect x={188} y={18} width={158} height={144} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={188} y={18} width={158} height={144} color={t.accentPrimary} roughness={1.2} strokeWidth={1.5} id="peft-s-multi" />
          <text x={267} y={44} textAnchor="middle" fill={t.accentPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            Multi-LoRA Serve
          </text>
          <text x={267} y={72} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            14 GB + 4 x 17 MB
          </text>
          <text x={267} y={98} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            One shared 7B base
          </text>
          <text x={267} y={124} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Swap adapter/req
          </text>

          <text x={14} y={194} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Merge for speed; Multi-LoRA for tasks
          </text>
        </svg>
      )}

      <p role="status">
        {mode === 'variants'
          ? 'LoRA trains ~0.12% of weights; DoRA decouples magnitude and direction; IA3 rescales activations.'
          : 'Serving 4 tasks as merged 7B models uses ~56 GB vs ~14.1 GB with one shared base plus 4 adapters.'}
      </p>
    </VisualizationContainer>
  );
}
