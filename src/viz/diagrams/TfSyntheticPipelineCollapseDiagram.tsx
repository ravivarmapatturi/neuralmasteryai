import { useState } from 'react';
import { FONT_FAMILY, useVizTokens } from '../../theme/vizTokens';
import { PillSelect, VisualizationContainer, VisualizationHeader } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Tab = 'funnel' | 'collapse';

const FUNNEL_ROWS = [
  { stage: '1. Generated from 3 seeds', count: 12, note: '100%', tone: 'secondary' as const },
  { stage: '2. Pass math verifier', count: 10, note: 'drops #5 (98!=99), #10 (72!=70)', tone: 'warn' as const },
  { stage: '3. Pass Jaccard < 0.60', count: 8, note: 'drops #2 (J=0.91), #7 (J=0.75)', tone: 'primary' as const },
];

const COLLAPSE_ROWS = [
  { gen: 'Gen 0 (real data)', sd: 1.000, mu: '0.000', tone: 'primary' as const },
  { gen: 'Gen 10 (self-fit)', sd: 0.302, mu: '-0.505', tone: 'secondary' as const },
  { gen: 'Gen 20 (self-fit)', sd: 0.094, mu: '-0.541', tone: 'warn' as const },
  { gen: 'Gen 40 (collapsed)', sd: 0.017, mu: '-0.484', tone: 'danger' as const },
];

export default function TfSyntheticPipelineCollapseDiagram() {
  const t = useVizTokens();
  const [tab, setTab] = useState<Tab>('funnel');

  const getColor = (tone: 'primary' | 'secondary' | 'warn' | 'danger') =>
    tone === 'primary'
      ? t.accentPrimary
      : tone === 'secondary'
        ? t.accentSecondary
        : tone === 'warn'
          ? t.accentWarn
          : t.accentDanger;

  return (
    <VisualizationContainer footer="In the worked synthetic math pipeline, a teacher writes 12 items from 3 seeds: programmatic verification removes 2 arithmetic errors (98 instead of 99, 72 instead of 70) and Jaccard deduplication (>= 0.60) removes 2 paraphrases (0.91 and 0.75), keeping 8 clean items. Without fresh real data, recursive self-training shrinks Gaussian spread sigma from 1.00 to 0.02 in 40 generations.">
      <VisualizationHeader
        title="Verify and deduplicate—or suffer model collapse"
        description="Inspect the 12-item filtering funnel or watch variance collapse over 40 synthetic-only generations."
      />
      <PillSelect<Tab>
        label="View"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'funnel', label: 'Filter funnel (12 → 8)' },
          { value: 'collapse', label: 'Model collapse (σ → 0.02)' },
        ]}
      />

      {tab === 'funnel' ? (
        <svg
          viewBox="0 0 360 225"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Synthetic data funnel: 12 generated items drop to 10 after math verification and 8 after Jaccard deduplication"
        >
          {FUNNEL_ROWS.map((row, i) => {
            const y = 20 + i * 56;
            const c = getColor(row.tone);
            const barW = Math.round((row.count / 12) * 185);
            return (
              <g key={row.stage}>
                <text x={14} y={y + 14} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {row.stage}
                </text>
                <rect x={14} y={y + 20} width={185} height={22} rx={3} fill={t.surfaceAlt} />
                <rect x={14} y={y + 20} width={barW} height={22} rx={3} fill={c} />
                <SketchRect x={14} y={y + 20} width={185} height={22} color={c} roughness={1.1} strokeWidth={1.3} id={`syn-f-${i}`} />
                <text x={208} y={y + 36} fill={c} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {row.count} / 12
                </text>
              </g>
            );
          })}
          <text x={14} y={206} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Drops 2 wrong + 2 dup (J ≥ 0.60)
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 360 230"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Model collapse over 40 generations of resampling 10 points: standard deviation falls from 1.000 to 0.302 at gen 10, 0.094 at gen 20, and 0.017 at gen 40"
        >
          {COLLAPSE_ROWS.map((row, i) => {
            const y = 22 + i * 42;
            const c = getColor(row.tone);
            const barW = Math.max(4, Math.round(row.sd * 145));
            return (
              <g key={row.gen}>
                <text x={14} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={i === 3 ? 700 : 400}>
                  {row.gen}
                </text>
                <rect x={146} y={y + 2} width={145} height={22} rx={3} fill={t.surfaceAlt} />
                <rect x={146} y={y + 2} width={barW} height={22} rx={3} fill={c} />
                <SketchRect x={146} y={y + 2} width={145} height={22} color={c} roughness={1.1} strokeWidth={1.3} id={`syn-c-${i}`} />
                <text x={298} y={y + 18} fill={c} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  σ {row.sd.toFixed(2)}
                </text>
              </g>
            );
          })}
          <text x={14} y={208} fill={t.accentDanger} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            Tails vanish without real human data
          </text>
        </svg>
      )}

      <p role="status">
        {tab === 'funnel'
          ? 'Verification + Jaccard deduplication keeps 8 of 12 generated examples (2 wrong answers and 2 duplicates rejected).'
          : 'Recursive self-training (10 samples/generation) collapses spread sigma from 1.00 to 0.30 (gen 10) and 0.02 (gen 40).'}
      </p>
    </VisualizationContainer>
  );
}
