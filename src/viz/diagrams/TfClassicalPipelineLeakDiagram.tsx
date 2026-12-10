import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type View = 'leakage' | 'search';

export default function TfClassicalPipelineLeakDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<View>('leakage');

  const bars =
    view === 'leakage'
      ? [
          { label: 'Leaky CV', pct: 66.8, text: '66.8% (false!)', color: t.accentDanger },
          { label: 'Strict fold CV', pct: 50.9, text: '50.9% (honest)', color: t.accentPrimary },
        ]
      : [
          { label: '5x5 grid (5 vals)', pct: 41.0, text: '41.0% hit', color: t.accentWarn },
          { label: '25 random draws', pct: 92.8, text: '92.8% hit', color: t.accentPrimary },
        ];

  const status =
    view === 'leakage'
      ? 'On 1,000 pure-noise rows (2,000 features), selecting top 20 features before CV reports 66.8% accuracy; inside-fold Pipeline reports 50.9%.'
      : 'With 25 evaluations when one knob matters, a 5x5 grid tests 5 values (41.0% chance of top 10%); 25 random draws hit 92.8%.';

  return (
    <VisualizationContainer footer="Leakage inflates CV scores even on pure random noise, while grid search repeats values along irrelevant knobs. Keep preprocessing inside CV folds and sample scale hyperparameters randomly on a log10 axis.">
      <VisualizationHeader
        title="Leakage vs. fold hygiene, and grid vs. random search"
        description="Compare what happens on the 1,000-row example when preprocessing leaks or when a 25-run tuning budget switches from a grid to random draws."
      />
      <PillSelect<View>
        label="Comparison view"
        value={view}
        onChange={setView}
        options={[
          { value: 'leakage', label: 'Pure-noise CV leakage' },
          { value: 'search', label: '25-run tuning budget' },
        ]}
      />
      <svg
        viewBox="0 0 340 165"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={status}
      >
        <text x={12} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          {view === 'leakage' ? '5-fold CV accuracy on pure coin-flip labels' : 'Probability of hitting a top-10% region (25 runs)'}
        </text>
        {bars.map((b, i) => {
          const y = 44 + i * 48;
          const w = Math.round((b.pct / 100) * 145);
          return (
            <g key={b.label}>
              <text x={12} y={y + 20} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
                {b.label}
              </text>
              <rect x={135} y={y + 3} width={145} height={24} rx={3} fill={t.surfaceAlt} />
              <rect x={135} y={y + 3} width={w} height={24} rx={3} fill={b.color} />
              <SketchRect x={135} y={y + 3} width={145} height={24} color={t.border} roughness={1.1} strokeWidth={1.3} id={`cml-${view}-${i}`} />
              <text x={286} y={y + 20} fill={b.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                {b.text.split(' ')[0]}
              </text>
            </g>
          );
        })}
        <text x={12} y={152} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          {view === 'leakage' ? 'True accuracy of coin flips is 50.0%; leakage fakes +16.8 pts.' : 'Grid tries 5 distinct values per axis; random tries 25.'}
        </text>
      </svg>
      <p role="status">{status}</p>
    </VisualizationContainer>
  );
}
