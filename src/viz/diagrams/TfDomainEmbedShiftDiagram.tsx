import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Stage = 'before' | 'after';

export default function TfDomainEmbedShiftDiagram() {
  const t = useVizTokens();
  const [stage, setStage] = useState<Stage>('after');

  const isAfter = stage === 'after';
  const weights = isAfter ? ['0.51', '1.22', '0.54'] : ['1.00', '1.00', '0.005'];
  const recall = isAfter ? 100 : 0;
  const mnrl = isAfter ? '0.32' : '1.06';
  const status = isAfter
    ? 'After 40 MNRL steps: bank/dispute weight rises from 0.005 to 0.540, MNRL loss drops to 0.32, and held-out Recall@1 reaches 100%.'
    : 'Off-the-shelf weights [1.00, 1.00, 0.005] ignore the bank/dispute signal, leaving held-out Recall@1 at 0% (MNRL loss 1.06).';

  return (
    <VisualizationContainer footer="Domain fine-tuning reweights features so overlapping terms like refund and chargeback separate along the domain distinction that matters, lifting held-out Recall@1 from 0% to 100% on the payments benchmark.">
      <VisualizationHeader
        title="Payments embedding weights before vs. after fine-tuning"
        description="Toggle between the general starting weights and the domain-adapted weights after 40 MNRL steps."
      />
      <PillSelect<Stage>
        label="Model checkpoint"
        value={stage}
        onChange={setStage}
        options={[
          { value: 'before', label: 'General W0 (0%)' },
          { value: 'after', label: 'Fine-tuned (100%)' },
        ]}
      />
      <svg
        viewBox="0 0 340 200"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={status}
      >
        <text x={12} y={24} fill={isAfter ? t.accentPrimary : t.accentDanger} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          Held-out Recall@1: {recall}% · MNRL loss: {mnrl}
        </text>
        {[
          { name: 'Money terms', val: Number(weights[0]), color: t.accentSecondary },
          { name: 'Order terms', val: Number(weights[1]), color: t.accentPurple },
          { name: 'Bank / dispute', val: Number(weights[2]), color: isAfter ? t.accentPrimary : t.accentDanger },
        ].map((f, i) => {
          const y = 42 + i * 42;
          const w = Math.max(4, Math.round((f.val / 1.3) * 145));
          return (
            <g key={f.name}>
              <text x={12} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
                {f.name}
              </text>
              <rect x={125} y={y + 4} width={145} height={22} rx={3} fill={t.surfaceAlt} />
              <rect x={125} y={y + 4} width={w} height={22} rx={3} fill={f.color} />
              <SketchRect x={125} y={y + 4} width={145} height={22} color={t.border} roughness={1.1} strokeWidth={1.2} id={`dom-${stage}-${i}`} />
              <text x={278} y={y + 20} fill={f.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                {weights[i]}
              </text>
            </g>
          );
        })}
        <text x={12} y={184} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          {isAfter ? 'Re-embed all corpus docs before querying!' : 'Refund & chargeback collapse onto identical vectors.'}
        </text>
      </svg>
      <p role="status">{status}</p>
    </VisualizationContainer>
  );
}
