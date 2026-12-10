import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Regime = 'classical' | 'deep' | 'pretrain' | 'posttrain';

export default function TfLifecycleOverviewDiagram() {
  const t = useVizTokens();
  const [regime, setRegime] = useState<Regime>('deep');

  const data: Record<
    Regime,
    {
      title: string;
      rows: { label: string; value: string; color: string }[];
      status: string;
    }
  > = {
    classical: {
      title: 'Classical ML (tabular)',
      rows: [
        { label: 'Data', value: '1k–1M structured rows', color: t.accentSecondary },
        { label: 'Hardware', value: 'CPU · seconds to mins', color: t.accentPrimary },
        { label: 'Loss', value: 'Log-loss, MSE, tree splits', color: t.accentPurple },
        { label: 'Top risk', value: 'Fold leakage & test peeking', color: t.accentDanger },
      ],
      status: 'Classical ML wins on tabular data: fit inside CV folds, tune on log scales, test once.',
    },
    deep: {
      title: 'Deep nets & encoders',
      rows: [
        { label: 'Data', value: '10k–10M images / texts', color: t.accentSecondary },
        { label: 'Hardware', value: '1–8 GPUs · hours', color: t.accentPrimary },
        { label: 'Loss', value: 'Cross-entropy / InfoNCE', color: t.accentPurple },
        { label: 'Top risk', value: 'Bad LR, grad explosion, drift', color: t.accentDanger },
      ],
      status: 'Deep training needs pre-norm residuals, AdamW warmup, and loss-curve checks.',
    },
    pretrain: {
      title: 'LLM pretraining',
      rows: [
        { label: 'Data', value: '0.16T–15T packed tokens', color: t.accentSecondary },
        { label: 'Hardware', value: 'Cluster FSDP + 3D · weeks', color: t.accentPrimary },
        { label: 'Loss', value: 'Next-token cross-entropy', color: t.accentPurple },
        { label: 'Top risk', value: 'OOM, bubbles, dirty crawl data', color: t.accentDanger },
      ],
      status: 'Pretraining at 8B+ scale is governed by C ≈ 6ND, data filtering, and sharded VRAM.',
    },
    posttrain: {
      title: 'Fine-tuning & alignment',
      rows: [
        { label: 'Data', value: '1k–100k pairs / verifiers', color: t.accentSecondary },
        { label: 'Hardware', value: '1–8 GPUs (LoRA / DPO)', color: t.accentPrimary },
        { label: 'Loss', value: 'Masked SFT, DPO, GRPO', color: t.accentPurple },
        { label: 'Top risk', value: 'Reward hacking & forgetting', color: t.accentDanger },
      ],
      status: 'Post-training shapes format and judgment; reach for prompts or RAG first for fresh facts.',
    },
  };

  const active = data[regime];

  return (
    <VisualizationContainer footer="Each training regime differs in data volume, compute budget, objective, and failure mode. Pick the cheapest regime that closes your measured gap.">
      <VisualizationHeader
        title="Compare the four training regimes"
        description="Switch regimes to see what data, hardware, loss, and failure mode dominate each stage."
      />
      <PillSelect<Regime>
        label="Training regime"
        value={regime}
        onChange={setRegime}
        options={[
          { value: 'classical', label: 'Classical' },
          { value: 'deep', label: 'Deep nets' },
          { value: 'pretrain', label: 'Pretrain' },
          { value: 'posttrain', label: 'Fine-tune' },
        ]}
      />
      <svg
        viewBox="0 0 340 205"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={active.status}
      >
        <text x={14} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          {active.title}
        </text>
        {active.rows.map((r, i) => {
          const y = 38 + i * 40;
          return (
            <g key={r.label}>
              <rect x={12} y={y} width={316} height={32} rx={4} fill={t.surfaceAlt} />
              <SketchRect x={12} y={y} width={316} height={32} color={r.color} roughness={1.2} strokeWidth={1.4} id={`tf-ov-${regime}-${i}`} />
              <text x={24} y={y + 21} fill={r.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                {r.label}
              </text>
              <text x={110} y={y + 21} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
                {r.value}
              </text>
            </g>
          );
        })}
      </svg>
      <p role="status">{active.status}</p>
    </VisualizationContainer>
  );
}
