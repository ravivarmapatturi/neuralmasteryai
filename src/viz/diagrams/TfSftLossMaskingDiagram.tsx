import { useState } from 'react';
import { FONT_FAMILY, useVizTokens } from '../../theme/vizTokens';
import { PillSelect, VisualizationContainer, VisualizationHeader } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type View = 'masked' | 'unmasked' | 'memory';

const TOKEN_ROWS = [
  { token: 'Capital', role: 'user', p: 0.02, loss: 3.91 },
  { token: 'France', role: 'user', p: 0.05, loss: 3.00 },
  { token: '<|assistant|>', role: 'special', p: 0.95, loss: 0.05 },
  { token: 'The', role: 'assistant', p: 0.35, loss: 1.05 },
  { token: 'Paris', role: 'assistant', p: 0.30, loss: 1.20 },
  { token: '<|end|>', role: 'special', p: 0.20, loss: 1.61 },
] as const;

const MEMORY_BARS = [
  { label: 'Weights (bf16)', gb: 14, bytes: '2 B/p', tone: 'secondary' as const },
  { label: 'Gradients (bf16)', gb: 14, bytes: '2 B/p', tone: 'purple' as const },
  { label: 'Adam m + v', gb: 56, bytes: '8 B/p', tone: 'warn' as const },
  { label: 'fp32 master', gb: 28, bytes: '4 B/p', tone: 'danger' as const },
];

export default function TfSftLossMaskingDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<View>('masked');

  const toneColor = (tone: 'secondary' | 'purple' | 'warn' | 'danger') =>
    tone === 'secondary'
      ? t.accentSecondary
      : tone === 'purple'
        ? t.accentPurple
        : tone === 'warn'
          ? t.accentWarn
          : t.accentDanger;

  return (
    <VisualizationContainer footer="On the 12-token Paris example from the 3D lesson, averaging cross-entropy over all 11 predicted tokens gives 1.32, skewed by unpredictable prompt words like Capital (3.91). Masking prompt tokens with label -100 focuses gradients on the 6 response tokens (mean loss 0.90).">
      <VisualizationHeader
        title="Loss masking and the 7B full fine-tuning bill"
        description="Toggle between unmasked loss, prompt-masked SFT loss (-100), and the 16 bytes/parameter memory footprint."
      />
      <PillSelect<View>
        label="View"
        value={view}
        onChange={setView}
        options={[
          { value: 'masked', label: 'Masked prompt (-100)' },
          { value: 'unmasked', label: 'All tokens (unmasked)' },
          { value: 'memory', label: '7B memory (112 GB)' },
        ]}
      />

      {view === 'memory' ? (
        <svg
          viewBox="0 0 360 235"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="7B full fine-tuning memory breakdown: 14 GB weights, 14 GB gradients, 56 GB Adam states, 28 GB fp32 master weights totaling 112 GB"
        >
          <text x={14} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            7B full fine-tuning state: 112 GB
          </text>
          {MEMORY_BARS.map((bar, i) => {
            const y = 42 + i * 38;
            const c = toneColor(bar.tone);
            const w = Math.round((bar.gb / 56) * 145);
            return (
              <g key={bar.label}>
                <text x={14} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
                  {bar.label}
                </text>
                <rect x={140} y={y + 2} width={145} height={22} rx={3} fill={t.surfaceAlt} />
                <rect x={140} y={y + 2} width={w} height={22} rx={3} fill={c} />
                <SketchRect x={140} y={y + 2} width={145} height={22} color={c} roughness={1.1} strokeWidth={1.3} id={`sft-mem-${i}`} />
                <text x={294} y={y + 18} fill={c} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {bar.gb} GB
                </text>
              </g>
            );
          })}
          <text x={14} y={214} fill={t.accentDanger} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            16 B/param exceeds one 80 GB GPU
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 360 250"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`SFT token loss bars in ${view} mode showing prompt tokens ignored when masked`}
        >
          <text x={14} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            {view === 'masked'
              ? 'Response-only mean loss: 0.90 (6 tokens)'
              : 'All-token mean loss: 1.32 (11 tokens)'}
          </text>
          {TOKEN_ROWS.map((row, i) => {
            const y = 42 + i * 30;
            const isPrompt = row.role === 'user' || (row.role === 'special' && row.token === '<|assistant|>');
            const ignored = view === 'masked' && isPrompt;
            const barW = Math.max(6, Math.round((row.loss / 4.0) * 145));
            const color = ignored
              ? t.textMuted
              : isPrompt
                ? t.accentDanger
                : t.accentPrimary;
            return (
              <g key={row.token}>
                <text x={14} y={y + 16} fill={ignored ? t.textMuted : t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
                  {row.token}
                </text>
                <rect x={118} y={y + 2} width={145} height={19} rx={3} fill={t.surfaceAlt} />
                <rect x={118} y={y + 2} width={ignored ? 0 : barW} height={19} rx={3} fill={color} />
                <SketchRect x={118} y={y + 2} width={145} height={19} color={ignored ? t.border : color} roughness={1.0} strokeWidth={1.2} id={`sft-tok-${i}`} />
                <text x={272} y={y + 16} fill={color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={ignored ? 400 : 700}>
                  {ignored ? 'masked' : row.loss.toFixed(2)}
                </text>
              </g>
            );
          })}
          <text x={14} y={238} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            {view === 'masked'
              ? 'Label = -100 hides prompt gradients'
              : 'Unmasked loss trains on user prompt'}
          </text>
        </svg>
      )}

      <p role="status">
        {view === 'masked'
          ? 'Masked SFT: prompt labels set to -100, mean response loss = 0.90 across 6 target tokens.'
          : view === 'unmasked'
            ? 'Unmasked SFT: mean loss = 1.32 across 11 tokens, dominated by prompt surprise.'
            : 'Full fine-tuning 7B state = 112 GB (14 GB weights + 14 GB grads + 56 GB Adam + 28 GB fp32 master).'}
      </p>
    </VisualizationContainer>
  );
}
