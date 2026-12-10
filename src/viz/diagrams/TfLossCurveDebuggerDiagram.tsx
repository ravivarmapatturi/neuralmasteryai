import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Regime = 'healthy' | 'high' | 'low' | 'overfit';

export default function TfLossCurveDebuggerDiagram() {
  const t = useVizTokens();
  const [regime, setRegime] = useState<Regime>('healthy');

  const regimes: Record<
    Regime,
    {
      title: string;
      trainPts: string;
      valPts: string;
      metricA: string;
      metricB: string;
      fix: string;
      color: string;
      status: string;
    }
  > = {
    healthy: {
      title: 'Healthy (lr = 0.25): smooth decay',
      trainPts: '40,36 78,76 116,105 154,122 192,130 230,134 268,136 306,136',
      valPts: '40,32 78,70 116,99 154,116 192,124 230,128 268,130 306,130',
      metricA: 'Step 0 -> 30: 6.200 -> 0.003',
      metricB: 'Grad norm: 4.56 -> 0.05',
      fix: 'Keep schedule; add cosine decay near floor',
      color: t.accentPrimary,
      status: 'Healthy run (lr = 0.25): loss drops from 6.200 to 0.003 over 30 steps and gradient norm shrinks cleanly to 0.05.',
    },
    high: {
      title: 'Too high (lr = 0.95 > 2/H): diverges',
      trainPts: '40,128 78,118 116,102 154,84 192,62 230,42 268,26 306,22',
      valPts: '',
      metricA: 'Step 0 -> 30: 6.20 -> 774.54',
      metricB: 'Grad norm: 4.56 -> 58.38',
      fix: 'Cut LR 3-10x, add warmup, clip grad norm to 1.0',
      color: t.accentDanger,
      status: 'Diverging run (lr = 0.95): exceeds 2/lambda_max = 0.909 stability limit; loss blows up from 6.20 to 774.54.',
    },
    low: {
      title: 'Too low (lr = 0.005): crawls',
      trainPts: '40,36 78,40 116,44 154,48 192,52 230,56 268,60 306,63',
      valPts: '40,33 78,37 116,41 154,45 192,49 230,53 268,57 306,60',
      metricA: 'Step 0 -> 30: 6.200 -> 3.862',
      metricB: 'Grad norm: 4.56 -> 3.35',
      fix: 'Raise LR 10-50x or inspect zeroed/saturated grads',
      color: t.accentWarn,
      status: 'Underfitting / LR too low (lr = 0.005): after 30 steps loss barely moves from 6.200 to 3.862.',
    },
    overfit: {
      title: 'Overfitting (lam = 0): val climbs after step 16',
      trainPts: '40,56 78,108 116,125 154,132 192,135 230,136 268,136 306,136',
      valPts: '40,36 78,56 116,58 154,50 192,43 230,38 268,34 306,30',
      metricA: 'Step 16 -> 120 train: 0.54 -> 0.046',
      metricB: 'Val: 4.04 -> 4.92 (ridge=0.4 fixes to 3.99)',
      fix: 'Weight decay, dropout, more data, early stop at 16',
      color: t.accentPurple,
      status: 'Overfitting run: train loss drops from 3.36 to 0.046 while validation loss hits 4.04 at step 16 then climbs to 4.92.',
    },
  };

  const active = regimes[regime];

  return (
    <VisualizationContainer footer="Reading train loss, validation loss, and gradient norm together separates step-size divergence, underfitting stalls, and memorization before wasting another day of compute.">
      <VisualizationHeader
        title="Diagnose four loss-curve signatures"
        description="Switch regimes on the worked curves to inspect train vs. validation loss and the targeted fix."
      />
      <PillSelect<Regime>
        label="Training signature"
        value={regime}
        onChange={setRegime}
        options={[
          { value: 'healthy', label: 'Healthy' },
          { value: 'high', label: 'LR too high' },
          { value: 'low', label: 'LR too low' },
          { value: 'overfit', label: 'Overfitting' },
        ]}
      />
      <svg
        viewBox="0 0 340 218"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={active.status}
      >
        <text x={14} y={20} fill={active.color} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
          {active.title}
        </text>
        <rect x={28} y={28} width={296} height={116} rx={4} fill={t.surfaceAlt} />
        <SketchRect x={28} y={28} width={296} height={116} color={t.border} roughness={1.1} strokeWidth={1.3} id={`lc-frame-${regime}`} />
        <polyline points={active.trainPts} fill="none" stroke={active.color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        {active.valPts && (
          <polyline
            points={active.valPts}
            fill="none"
            stroke={t.accentSecondary}
            strokeWidth={2.5}
            strokeDasharray="6 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <text x={40} y={139} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          Step 0
        </text>
        <text x={256} y={139} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          Final step
        </text>
        <text x={14} y={165} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
          {active.metricA}
        </text>
        <text x={14} y={185} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
          {active.metricB}
        </text>
        <text x={14} y={206} fill={active.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
          Fix: {active.fix}
        </text>
      </svg>
      <p role="status">{active.status}</p>
    </VisualizationContainer>
  );
}
