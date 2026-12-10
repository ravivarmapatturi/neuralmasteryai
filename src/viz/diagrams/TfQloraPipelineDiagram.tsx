import { useState } from 'react';
import { FONT_FAMILY, useVizTokens } from '../../theme/vizTokens';
import { PillSelect, VisualizationContainer, VisualizationHeader } from '../primitives';
import { SketchArrow, SketchRect } from '../../components/notebook/RoughShape';

type Tab = 'memory' | 'quant' | 'flow';

export default function TfQloraPipelineDiagram() {
  const t = useVizTokens();
  const [tab, setTab] = useState<Tab>('memory');

  return (
    <VisualizationContainer footer="QLoRA stores the frozen base in 4-bit NF4 with double-quantized block scales (~0.516 bytes/param total) and dequantizes on the fly to bf16 for matrix multiplication. A 65B model drops from 134.2 GB (bf16 LoRA) to 37.7 GB, fitting inside one 48 GB GPU.">
      <VisualizationHeader
        title="QLoRA: 4-bit storage, bf16 compute"
        description="Compare 65B memory footprints, NF4 vs. uniform int4 quantization error, and the runtime dequantize path."
      />
      <PillSelect<Tab>
        label="View"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'memory', label: '65B memory bill' },
          { value: 'quant', label: 'NF4 vs. int4 + DQ' },
          { value: 'flow', label: 'Runtime forward pass' },
        ]}
      />

      {tab === 'memory' ? (
        <svg
          viewBox="0 0 360 220"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="65B training state memory: Full fine-tuning 1040 GB, bf16 LoRA 134.2 GB, QLoRA NF4 37.7 GB fitting on one 48 GB GPU"
        >
          {[
            { label: 'Full FT (16B/p)', gb: '1,040 GB', bar: 144, color: t.accentDanger },
            { label: 'LoRA (bf16)', gb: '134.2 GB', bar: 74, color: t.accentWarn },
            { label: 'QLoRA (NF4)', gb: '37.7 GB', bar: 26, color: t.accentPrimary },
          ].map((row, i) => {
            const y = 32 + i * 44;
            return (
              <g key={row.label}>
                <text x={14} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={i === 2 ? 700 : 400}>
                  {row.label}
                </text>
                <rect x={122} y={y + 2} width={144} height={24} rx={3} fill={t.surfaceAlt} />
                <rect x={122} y={y + 2} width={row.bar} height={24} rx={3} fill={row.color} />
                <SketchRect x={122} y={y + 2} width={144} height={24} color={row.color} roughness={1.1} strokeWidth={1.3} id={`qlora-m-${i}`} />
                <text x={274} y={y + 18} fill={row.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {row.gb}
                </text>
              </g>
            );
          })}
          <text x={14} y={190} fill={t.accentPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            37.7 GB fits one 48 GB GPU; 7B = 4.1 GB
          </text>
        </svg>
      ) : tab === 'quant' ? (
        <svg
          viewBox="0 0 360 220"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="64-weight normal block quantization: uniform int4 RMSE 2.078e-3 vs NF4 RMSE 2.014e-3 and double quantization cutting scale cost from 0.500 to 0.127 bits per parameter"
        >
          <rect x={14} y={20} width={158} height={138} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={14} y={20} width={158} height={138} color={t.accentSecondary} roughness={1.2} strokeWidth={1.5} id="qlora-int4" />
          <text x={93} y={46} textAnchor="middle" fill={t.accentSecondary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            Uniform int4
          </text>
          <text x={93} y={76} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            Even grid [-1, 1]
          </text>
          <text x={93} y={104} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            RMS: 2.078e-3
          </text>
          <text x={93} y={132} textAnchor="middle" fill={t.textMuted} fontSize={14} fontFamily={FONT_FAMILY}>
            Tail bins underused
          </text>

          <rect x={188} y={20} width={158} height={138} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={188} y={20} width={158} height={138} color={t.accentPrimary} roughness={1.2} strokeWidth={1.6} id="qlora-nf4" />
          <text x={267} y={46} textAnchor="middle" fill={t.accentPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            NF4 + Double Quant
          </text>
          <text x={267} y={76} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            Normal quantiles
          </text>
          <text x={267} y={104} textAnchor="middle" fill={t.accentPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            RMS: 2.014e-3
          </text>
          <text x={267} y={132} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Scale: 0.127 b/param
          </text>

          <text x={14} y={194} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            64-weight block (absmax 0.0522)
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 360 225"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="QLoRA forward pass: 4-bit NF4 weight dequantized to bf16, added to bf16 LoRA adapters, with paged Adam states"
        >
          <rect x={14} y={20} width={140} height={54} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={14} y={20} width={140} height={54} color={t.accentPurple} roughness={1.2} strokeWidth={1.5} id="ql-f1" />
          <text x={84} y={44} textAnchor="middle" fill={t.accentPurple} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            Frozen W (NF4)
          </text>
          <text x={84} y={64} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            4.127 bits/param
          </text>

          <SketchArrow points={[[158, 47], [192, 47]]} color={t.accentSecondary} strokeWidth={1.8} id="ql-a1" />

          <rect x={196} y={20} width={150} height={54} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={196} y={20} width={150} height={54} color={t.accentSecondary} roughness={1.2} strokeWidth={1.5} id="ql-f2" />
          <text x={271} y={44} textAnchor="middle" fill={t.accentSecondary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            Dequant → bf16
          </text>
          <text x={271} y={64} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Compute W·x
          </text>

          <rect x={14} y={108} width={140} height={54} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={14} y={108} width={140} height={54} color={t.accentWarn} roughness={1.2} strokeWidth={1.5} id="ql-f3" />
          <text x={84} y={132} textAnchor="middle" fill={t.accentWarn} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            LoRA B·A (bf16)
          </text>
          <text x={84} y={152} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Paged Adam states
          </text>

          <SketchArrow points={[[158, 135], [192, 135]]} color={t.accentPrimary} strokeWidth={1.8} id="ql-a2" />

          <rect x={196} y={108} width={150} height={54} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={196} y={108} width={150} height={54} color={t.accentPrimary} roughness={1.2} strokeWidth={1.6} id="ql-f4" />
          <text x={271} y={132} textAnchor="middle" fill={t.accentPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            Output h
          </text>
          <text x={271} y={152} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Wx + (α/r)BAx
          </text>

          <text x={14} y={196} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Dequant +30% step time; saves ~72% VRAM
          </text>
        </svg>
      )}

      <p role="status">
        {tab === 'memory'
          ? '65B weights + states drop from 1,040 GB (full) and 134.2 GB (bf16 LoRA) to 37.7 GB with QLoRA.'
          : tab === 'quant'
            ? 'NF4 cuts 64-weight block RMS error from 2.078e-3 to 2.014e-3; double quantization shrinks scale overhead to 0.127 b/param.'
            : 'QLoRA stores W in 4-bit NF4, dequantizes to bf16 on the fly, and updates only bf16 LoRA adapters.'}
      </p>
    </VisualizationContainer>
  );
}
