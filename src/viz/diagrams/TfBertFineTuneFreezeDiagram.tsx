import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type FreezeMode = 'head' | 'top2' | 'full';

export default function TfBertFineTuneFreezeDiagram() {
  const t = useVizTokens();
  const [mode, setMode] = useState<FreezeMode>('full');

  const configs: Record<
    FreezeMode,
    {
      trainable: string;
      pct: string;
      layersText: string;
      barPct: number;
      color: string;
      note: string;
      status: string;
    }
  > = {
    head: {
      trainable: '1,538 params',
      pct: '0.0014%',
      layersText: 'Embeddings + 12 layers frozen',
      barPct: 2,
      color: t.accentSecondary,
      note: 'Fastest & safe from forgetting, but encoder stays generic.',
      status: 'Head-only tuning trains 1,538 parameters (0.0014% of BERT-base), keeping all 12 encoder blocks frozen.',
    },
    top2: {
      trainable: '14,767,874 params',
      pct: '13.5%',
      layersText: 'Layers 11–12 + pooler + head',
      barPct: 14,
      color: t.accentWarn,
      note: 'Lower syntax stays fixed while top layers adapt to labels.',
      status: 'Top 2 layers + pooler + head trains 14,767,874 parameters (13.5% of BERT-base).',
    },
    full: {
      trainable: '109,483,778 params',
      pct: '100.0%',
      layersText: 'All embeddings + 12 layers + head',
      barPct: 100,
      color: t.accentPrimary,
      note: 'Best accuracy on thousands of labels; needs 2e-5 LR + warmup.',
      status: 'Full fine-tuning updates all 109,483,778 parameters (100% of BERT-base) using AdamW at lr = 2e-5 with 10% warmup.',
    },
  };

  const active = configs[mode];

  return (
    <VisualizationContainer footer="Comparing trainable parameter budgets on BERT-base (109.5M total): freezing leaves the encoder generic, while full fine-tuning adapts every block carefully under a 2e-5 learning rate and 10% warmup.">
      <VisualizationHeader
        title="How much of BERT-base gets updated"
        description="Switch freezing regimes to inspect exact trainable parameters and trade-offs on 2-class BERT-base."
      />
      <PillSelect<FreezeMode>
        label="Fine-tuning scope"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'head', label: 'Head only' },
          { value: 'top2', label: 'Top 2 + head' },
          { value: 'full', label: 'Full model' },
        ]}
      />
      <svg
        viewBox="0 0 340 190"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={active.status}
      >
        <text x={12} y={24} fill={active.color} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          Trainable: {active.trainable} ({active.pct})
        </text>
        <rect x={12} y={40} width={316} height={28} rx={4} fill={t.surfaceAlt} />
        <rect x={12} y={40} width={Math.max(6, Math.round((active.barPct / 100) * 316))} height={28} rx={4} fill={active.color} />
        <SketchRect x={12} y={40} width={316} height={28} color={t.border} roughness={1.2} strokeWidth={1.3} id={`bert-${mode}`} />

        <rect x={12} y={84} width={316} height={60} rx={4} fill={t.surfaceAlt} />
        <SketchRect x={12} y={84} width={316} height={60} color={active.color} roughness={1.2} strokeWidth={1.4} id={`bert-box-${mode}`} />
        <text x={24} y={108} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
          {active.layersText}
        </text>
        <text x={24} y={132} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          {active.note}
        </text>

        <text x={12} y={172} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          Standard recipe: AdamW 2e-5, 10% warmup, 3 epochs
        </text>
      </svg>
      <p role="status">{active.status}</p>
    </VisualizationContainer>
  );
}
