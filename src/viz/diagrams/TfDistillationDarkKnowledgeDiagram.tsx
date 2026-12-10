import { useState } from 'react';
import { FONT_FAMILY, useVizTokens } from '../../theme/vizTokens';
import { PillSelect, VisualizationContainer, VisualizationHeader } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type View = 't1' | 't2' | 't4' | 'student';

const TOKENS = ['cat', 'kitten', 'dog', 'car', 'idea'] as const;

const SERIES: Record<View, { title: string; subtitle: string; probs: readonly number[] }> = {
  t1: {
    title: 'Teacher logits at T = 1',
    subtitle: 'Sharp peak hides dark knowledge',
    probs: [0.658, 0.296, 0.040, 0.004, 0.002],
  },
  t2: {
    title: 'Teacher logits at T = 2',
    subtitle: 'Softening reveals kitten & dog mass',
    probs: [0.488, 0.327, 0.120, 0.040, 0.024],
  },
  t4: {
    title: 'Teacher logits at T = 4',
    subtitle: 'High T spreads mass onto tail tokens',
    probs: [0.354, 0.290, 0.176, 0.101, 0.079],
  },
  student: {
    title: 'Student after 60 steps (T=2 distill)',
    subtitle: 'Hard student hits 0.971; soft fits all',
    probs: [0.661, 0.294, 0.037, 0.006, 0.003],
  },
};

export default function TfDistillationDarkKnowledgeDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<View>('t2');
  const current = SERIES[view];

  return (
    <VisualizationContainer footer="For 'The small ___ purred' (teacher logits [4.0, 3.2, 1.2, -1.0, -2.0]), dividing logits by temperature T > 1 exposes 'dark knowledge' about wrong tokens: kitten is much closer to cat than dog, and dog is closer than car. Training a student on hard labels collapses to cat 0.971 and 0.007 everywhere else; distilling at T=2 recovers cat 0.661, kitten 0.294, dog 0.037.">
      <VisualizationHeader
        title="Temperature reveals the teacher's dark knowledge"
        description="Toggle temperature T (1, 2, 4) on teacher probabilities or inspect the distilled student after 60 steps."
      />
      <PillSelect<View>
        label="Distribution"
        value={view}
        onChange={setView}
        options={[
          { value: 't1', label: 'Teacher T = 1' },
          { value: 't2', label: 'Teacher T = 2' },
          { value: 't4', label: 'Teacher T = 4' },
          { value: 'student', label: 'Distilled student' },
        ]}
      />

      <svg
        viewBox="0 0 360 250"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={`${current.title}: ${TOKENS.map((tok, i) => `${tok} ${current.probs[i].toFixed(3)}`).join(', ')}`}
      >
        <text x={14} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          {current.title}
        </text>
        {TOKENS.map((tok, i) => {
          const y = 44 + i * 34;
          const p = current.probs[i];
          const barW = Math.max(4, Math.round(p * 195));
          const color = i === 0 ? t.accentPrimary : i <= 2 ? t.accentSecondary : t.textMuted;
          return (
            <g key={tok}>
              <text x={14} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={i === 0 ? 700 : 400}>
                {tok}
              </text>
              <rect x={76} y={y + 2} width={195} height={22} rx={3} fill={t.surfaceAlt} />
              <rect x={76} y={y + 2} width={barW} height={22} rx={3} fill={color} />
              <SketchRect x={76} y={y + 2} width={195} height={22} color={color} roughness={1.1} strokeWidth={1.3} id={`distill-${i}`} />
              <text x={280} y={y + 18} fill={color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                {p.toFixed(3)}
              </text>
            </g>
          );
        })}
        <text x={14} y={232} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          {current.subtitle}
        </text>
      </svg>

      <p role="status">
        {current.title}: cat {current.probs[0].toFixed(3)}, kitten {current.probs[1].toFixed(3)}, dog {current.probs[2].toFixed(3)}, car {current.probs[3].toFixed(3)}, idea {current.probs[4].toFixed(3)}.
      </p>
    </VisualizationContainer>
  );
}
