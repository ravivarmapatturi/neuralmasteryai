import { useState } from 'react';
import { FONT_FAMILY, useVizTokens } from '../../theme/vizTokens';
import { PillSelect, VisualizationContainer, VisualizationHeader } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Tab = 'triage' | 'workload';

const OPTIONS = [
  { name: 'Prompt + shots', acc: '69.5%', cost: '$3,500', stale: 'Misses KB', bar: 104, tone: 'secondary' as const },
  { name: 'Frontier + RAG', acc: '94.5%', cost: '$3,300', stale: 'Live KB', bar: 142, tone: 'purple' as const },
  { name: '8B LoRA only', acc: '89.0%', cost: '$1,314', stale: 'Stale KB', bar: 134, tone: 'warn' as const },
  { name: '8B LoRA + RAG', acc: '96.5%', cost: '$1,364', stale: 'Live KB', bar: 145, tone: 'primary' as const },
];

export default function TfDecisionTriageDiagram() {
  const t = useVizTokens();
  const [tab, setTab] = useState<Tab>('triage');

  const getColor = (tone: 'primary' | 'secondary' | 'purple' | 'warn') =>
    tone === 'primary'
      ? t.accentPrimary
      : tone === 'secondary'
        ? t.accentSecondary
        : tone === 'purple'
          ? t.accentPurple
          : t.accentWarn;

  return (
    <VisualizationContainer footer="Start by diagnosing the failure mode: unclear instructions or schema call for prompting; private or weekly-changing facts call for RAG; consistent narrow behavior, low latency, or high-volume token cost calls for fine-tuning. On the illustrative 500k requests/month support workload (200 eval tickets), Frontier+RAG hits 94.5% at $3,300/mo while Fine-tuned 8B+RAG hits 96.5% at $1,364/mo.">
      <VisualizationHeader
        title="Diagnose the gap: Prompting, RAG, or Fine-tuning"
        description="Switch between the bottleneck diagnosis guide and the illustrative 500k-request/month support workload numbers."
      />
      <PillSelect<Tab>
        label="View"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'triage', label: 'Bottleneck triage' },
          { value: 'workload', label: '500k req/mo workload' },
        ]}
      />

      {tab === 'triage' ? (
        <svg
          viewBox="0 0 360 235"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Bottleneck triage: instruction clarity leads to prompting; fresh or private facts lead to RAG; narrow format, latency, or high volume leads to fine-tuning"
        >
          {[
            {
              title: '1. Prompting (hours)',
              need: 'Format, tone, or step clarity',
              limit: '$0 train',
              color: t.accentSecondary,
            },
            {
              title: '2. RAG (days)',
              need: 'Private or changing facts + citations',
              limit: 'Live KB',
              color: t.accentPurple,
            },
            {
              title: '3. Fine-tuning (days+)',
              need: 'Consistent skill, speed, small cost',
              limit: 'Frozen KB',
              color: t.accentPrimary,
            },
          ].map((row, i) => {
            const y = 16 + i * 66;
            return (
              <g key={row.title}>
                <rect x={14} y={y} width={332} height={54} rx={4} fill={t.surfaceAlt} />
                <SketchRect x={14} y={y} width={332} height={54} color={row.color} roughness={1.1} strokeWidth={1.5} id={`tri-${i}`} />
                <text x={24} y={y + 22} fill={row.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {row.title}
                </text>
                <text x={24} y={y + 42} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
                  {row.need}
                </text>
                <text x={334} y={y + 22} textAnchor="end" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
                  {row.limit}
                </text>
              </g>
            );
          })}
          <text x={14} y={224} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Combine RAG (facts) + LoRA (skill)
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 360 235"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Illustrative 500k monthly support workload: Prompt+Few-shot 69.5% at $3,500; Frontier+RAG 94.5% at $3,300; Fine-tune 8B only 89.0% static (stale KB) at $1,314; Fine-tune 8B+RAG 96.5% at $1,364"
        >
          <text x={14} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            Illustrative 500k req/mo · 200 tickets
          </text>
          {OPTIONS.map((opt, i) => {
            const y = 42 + i * 40;
            const c = getColor(opt.tone);
            return (
              <g key={opt.name}>
                <text x={14} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={i === 3 ? 700 : 400}>
                  {opt.name}
                </text>
                <rect x={144} y={y + 2} width={150} height={22} rx={3} fill={t.surfaceAlt} />
                <rect x={144} y={y + 2} width={opt.bar} height={22} rx={3} fill={c} />
                <SketchRect x={144} y={y + 2} width={150} height={22} color={c} roughness={1.1} strokeWidth={1.3} id={`wk-${i}`} />
                <text x={300} y={y + 18} fill={c} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {opt.acc}
                </text>
              </g>
            );
          })}
          <text x={14} y={216} fill={t.accentPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            Mo: $3.5k · $3.3k · $1.31k · $1.36k
          </text>
        </svg>
      )}

      <p role="status">
        {tab === 'triage'
          ? 'Prompting fixes instruction clarity, RAG supplies fresh/private facts, and fine-tuning changes behavior, latency, and volume unit cost.'
          : 'On the illustrative 500k/mo support example, Frontier+RAG reaches 94.5% ($3,300/mo) and Fine-tuned 8B+RAG reaches 96.5% ($1,364/mo) while preserving live KB freshness.'}
      </p>
    </VisualizationContainer>
  );
}
