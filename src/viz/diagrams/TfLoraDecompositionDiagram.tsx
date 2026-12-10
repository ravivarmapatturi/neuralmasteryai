import { useState } from 'react';
import { FONT_FAMILY, useVizTokens } from '../../theme/vizTokens';
import { PillSelect, VisualizationContainer, VisualizationHeader } from '../primitives';
import { SketchArrow, SketchRect } from '../../components/notebook/RoughShape';

type RankChoice = 'r1' | 'r2' | 'r4' | '7b';

const RANK_DATA: Record<'r1' | 'r2' | 'r4', { rank: number; params: number; err: string; note: string }> = {
  r1: { rank: 1, params: 16, err: '53.3%', note: 'Rank 1 misses second direction' },
  r2: { rank: 2, params: 32, err: '2.7%', note: 'Rank 2 captures rank-2 update' },
  r4: { rank: 4, params: 64, err: '1.7%', note: 'Rank 4 doubles params, tiny gain' },
};

export default function TfLoraDecompositionDiagram() {
  const t = useVizTokens();
  const [choice, setChoice] = useState<RankChoice>('r2');

  return (
    <VisualizationContainer footer="LoRA freezes W (init B=0 so delta W starts at 0) and learns B·A scaled by alpha/r. On the 8x8 rank-2 matrix from the 3D lesson, rank 1 has 53.3% relative error while rank 2 drops to 2.7%. On Llama-2-7B (32 layers, d=4096), r=16 on W_q and W_v trains 8,388,608 weights (0.12%).">
      <VisualizationHeader
        title="Low-rank adaptation: freeze W, train B·A"
        description="Inspect rank 1, 2, and 4 on the worked 8x8 matrix or view the 7B parameter savings at r=16."
      />
      <PillSelect<RankChoice>
        label="Rank view"
        value={choice}
        onChange={setChoice}
        options={[
          { value: 'r1', label: '8x8: r = 1' },
          { value: 'r2', label: '8x8: r = 2' },
          { value: 'r4', label: '8x8: r = 4' },
          { value: '7b', label: 'Llama-2-7B (r=16)' },
        ]}
      />

      {choice === '7b' ? (
        <svg
          viewBox="0 0 360 220"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Llama-2-7B LoRA parameter count across ranks 4, 8, 16, and 64 on query and value projections"
        >
          <text x={14} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            Llama-2-7B (6.74B): W_q &amp; W_v LoRA
          </text>
          {[
            { label: 'r = 4', params: '2.10M', pct: '0.03%', w: 18 },
            { label: 'r = 8', params: '4.19M', pct: '0.06%', w: 34 },
            { label: 'r = 16', params: '8.39M', pct: '0.12%', w: 66 },
            { label: 'r = 64', params: '33.55M', pct: '0.50%', w: 140 },
          ].map((row, i) => {
            const y = 44 + i * 36;
            const hi = row.label === 'r = 16';
            const c = hi ? t.accentPrimary : t.accentSecondary;
            return (
              <g key={row.label}>
                <text x={14} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={hi ? 700 : 400}>
                  {row.label}
                </text>
                <rect x={76} y={y + 2} width={145} height={22} rx={3} fill={t.surfaceAlt} />
                <rect x={76} y={y + 2} width={row.w} height={22} rx={3} fill={c} />
                <SketchRect x={76} y={y + 2} width={145} height={22} color={c} roughness={1.1} strokeWidth={1.3} id={`lora-7b-${i}`} />
                <text x={230} y={y + 18} fill={c} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {row.params} ({row.pct})
                </text>
              </g>
            );
          })}
          <text x={14} y={204} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            bf16 base ~13.5 GB · adapter ~17 MB
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 360 225"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`LoRA rank ${RANK_DATA[choice].rank} decomposition with ${RANK_DATA[choice].params} trainable parameters and ${RANK_DATA[choice].err} relative error`}
        >
          <rect x={14} y={20} width={118} height={96} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={14} y={20} width={118} height={96} color={t.textMuted} roughness={1.2} strokeWidth={1.5} id="lora-w" />
          <text x={73} y={54} textAnchor="middle" fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            Frozen W
          </text>
          <text x={73} y={78} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            8 x 8 = 64
          </text>
          <text x={73} y={102} textAnchor="middle" fill={t.textMuted} fontSize={14} fontFamily={FONT_FAMILY}>
            no gradients
          </text>

          <text x={146} y={74} textAnchor="middle" fill={t.textPrimary} fontSize={18} fontFamily={FONT_FAMILY} fontWeight={700}>
            +
          </text>

          <rect x={162} y={20} width={78} height={96} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={162} y={20} width={78} height={96} color={t.accentWarn} roughness={1.2} strokeWidth={1.6} id="lora-b" />
          <text x={201} y={54} textAnchor="middle" fill={t.accentWarn} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            B (8 x {RANK_DATA[choice].rank})
          </text>
          <text x={201} y={80} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            init = 0
          </text>

          <SketchArrow points={[[244, 68], [262, 68]]} color={t.accentPrimary} strokeWidth={1.8} id="lora-mul" />

          <rect x={266} y={32} width={80} height={72} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={266} y={32} width={80} height={72} color={t.accentPrimary} roughness={1.2} strokeWidth={1.6} id="lora-a" />
          <text x={306} y={62} textAnchor="middle" fill={t.accentPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            A ({RANK_DATA[choice].rank} x 8)
          </text>
          <text x={306} y={86} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Rand init
          </text>

          <rect x={14} y={134} width={332} height={46} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={14} y={134} width={332} height={46} color={RANK_DATA[choice].rank === 1 ? t.accentDanger : t.accentPrimary} roughness={1.1} strokeWidth={1.5} id="lora-res" />
          <text x={180} y={162} textAnchor="middle" fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            Trainable: {RANK_DATA[choice].params} / 64 · Error: {RANK_DATA[choice].err}
          </text>

          <text x={14} y={206} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            {RANK_DATA[choice].note}
          </text>
        </svg>
      )}

      <p role="status">
        {choice === '7b'
          ? 'Llama-2-7B at r=16 on W_q and W_v trains 8.39M weights (0.12% of 6.74B).'
          : `Rank ${RANK_DATA[choice].rank}: ${RANK_DATA[choice].params} trainable parameters on 8x8 matrix; error = ${RANK_DATA[choice].err}.`}
      </p>
    </VisualizationContainer>
  );
}
