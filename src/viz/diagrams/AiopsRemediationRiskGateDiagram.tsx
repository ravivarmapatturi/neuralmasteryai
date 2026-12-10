import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect, SketchArrow } from '../../components/notebook/RoughShape';

type ActionMode = 'auto' | 'approval' | 'ratelimit';

export default function AiopsRemediationRiskGateDiagram() {
  const t = useVizTokens();
  const [mode, setMode] = useState<ActionMode>('approval');

  const config: Record<ActionMode, { steps: { label: string; color: string }[]; status: string }> = {
    auto: {
      steps: [
        { label: 'Trigger: stuck pod', color: t.accentSecondary },
        { label: 'Risk check: low (1/3 hr)', color: t.accentPrimary },
        { label: 'Runbook: restart pod', color: t.accentPrimary },
        { label: 'Verify: err < 0.5% 5m', color: t.accentPrimary },
      ],
      status: 'Low-risk runbook executes automatically inside the 3 actions/hour cap and verifies recovery.',
    },
    approval: {
      steps: [
        { label: 'Trigger: v7.3 (87%)', color: t.accentWarn },
        { label: 'Risk check: high -> ask', color: t.accentWarn },
        { label: '20:17 approved -> v7.2', color: t.accentPrimary },
        { label: '20:20 errors drop 0.1%', color: t.accentPrimary },
      ],
      status: 'Production config rollback requires one-click human approval at 20:17 before dropping errors to 0.1% by 20:20.',
    },
    ratelimit: {
      steps: [
        { label: 'Trigger: 4th restart/hr', color: t.accentDanger },
        { label: 'Rate limit: 3/hr hit', color: t.accentDanger },
        { label: 'Blocked: escalate human', color: t.accentWarn },
        { label: 'Blast radius contained', color: t.accentPrimary },
      ],
      status: 'Rate limit (max 3 actions/hour) stops a faulty loop from restarting every server in the fleet.',
    },
  };

  const active = config[mode];

  return (
    <VisualizationContainer footer="Automated remediation matches autonomy to risk: low-risk fixes run automatically, high-risk changes pause for one-click approval, every runbook carries an undo path, and rate limits cap actions at 3 per hour.">
      <VisualizationHeader
        title="Guard every automated fix before and after"
        description="Switch scenarios to inspect low-risk auto-execution, one-click human approval on config v7.3, and rate-limit protection."
      />
      <PillSelect<ActionMode>
        label="Runbook scenario"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'auto', label: 'Low risk (auto)' },
          { value: 'approval', label: 'Config v7.3 (HITL)' },
          { value: 'ratelimit', label: 'Rate limit hit' },
        ]}
      />
      <svg
        viewBox="0 0 340 225"
        width="100%"
        style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={active.status}
      >
        {active.steps.map((s, i) => {
          const y = 12 + i * 54;
          return (
            <g key={s.label}>
              <rect x={24} y={y} width={292} height={36} rx={5} fill={t.surfaceAlt} />
              <SketchRect x={24} y={y} width={292} height={36} color={s.color} roughness={1.2} strokeWidth={1.6} id={`rem-${mode}-${i}`} />
              <text x={170} y={y + 23} textAnchor="middle" fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={600}>
                {s.label}
              </text>
              {i < 3 && <SketchArrow points={[[170, y + 37], [170, y + 52]]} color={t.textMuted} strokeWidth={1.6} id={`rem-arr-${mode}-${i}`} />}
            </g>
          );
        })}
      </svg>
      <p role="status">{active.status}</p>
    </VisualizationContainer>
  );
}
