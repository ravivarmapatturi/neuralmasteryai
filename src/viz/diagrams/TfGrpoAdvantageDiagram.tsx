import { useState } from 'react';
import { FONT_FAMILY, useVizTokens } from '../../theme/vizTokens';
import { PillSelect, VisualizationContainer, VisualizationHeader } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type StepKey = 's0' | 's30' | 's60' | 'cmp';

const STEPS = {
  s0: {
    title: 'Step 0 · mean 0.62, std 0.48',
    acc: 0.339,
    len: 83,
    probs: [
      { label: 'Immediate answer', p: 0.579, acc: '25%' },
      { label: 'Short working', p: 0.213, acc: '55%' },
      { label: 'Step-by-step', p: 0.078, acc: '90%' },
      { label: 'Rambles (no ans)', p: 0.129, acc: '5%' },
    ],
  },
  s30: {
    title: 'Step 30 · mean 0.75, std 0.43',
    acc: 0.585,
    len: 125,
    probs: [
      { label: 'Immediate answer', p: 0.151, acc: '25%' },
      { label: 'Short working', p: 0.405, acc: '55%' },
      { label: 'Step-by-step', p: 0.356, acc: '90%' },
      { label: 'Rambles (no ans)', p: 0.088, acc: '5%' },
    ],
  },
  s60: {
    title: 'Step 60 · mean 0.88, std 0.33',
    acc: 0.831,
    len: 169,
    probs: [
      { label: 'Immediate answer', p: 0.036, acc: '25%' },
      { label: 'Short working', p: 0.080, acc: '55%' },
      { label: 'Step-by-step', p: 0.864, acc: '90%' },
      { label: 'Rambles (no ans)', p: 0.021, acc: '5%' },
    ],
  },
} as const;

export default function TfGrpoAdvantageDiagram() {
  const t = useVizTokens();
  const [step, setStep] = useState<StepKey>('s60');

  return (
    <VisualizationContainer footer="On the 3D lesson's math verification task (G=8 rollouts per prompt, reward 1 if verified else 0), only final correctness is rewarded—never length. Yet across 60 GRPO updates, step-by-step reasoning climbs from 7.8% to 86.4% while expected accuracy jumps from 33.9% to 83.1% and mean response length grows from 83 to 169 tokens.">
      <VisualizationHeader
        title="GRPO: group-normalized advantage grows reasoning"
        description="Step through the 60-step GRPO training run or compare PPO's 4 models against GRPO + verifiable reward."
      />
      <PillSelect<StepKey>
        label="Stage"
        value={step}
        onChange={setStep}
        options={[
          { value: 's0', label: 'Step 0' },
          { value: 's30', label: 'Step 30' },
          { value: 's60', label: 'Step 60' },
          { value: 'cmp', label: 'GRPO vs. PPO' },
        ]}
      />

      {step === 'cmp' ? (
        <svg
          viewBox="0 0 360 220"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="PPO needs 4 models including critic and learned RM; GRPO with verifiable reward needs only 2 models (policy and reference)"
        >
          <rect x={14} y={18} width={158} height={148} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={14} y={18} width={158} height={148} color={t.accentDanger} roughness={1.2} strokeWidth={1.5} id="grpo-ppo" />
          <text x={93} y={44} textAnchor="middle" fill={t.accentDanger} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            PPO + RM
          </text>
          <text x={93} y={72} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            4 large models
          </text>
          <text x={93} y={98} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Learned critic baseline
          </text>
          <text x={93} y={124} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Learned reward model
          </text>
          <text x={93} y={150} textAnchor="middle" fill={t.textMuted} fontSize={14} fontFamily={FONT_FAMILY}>
            1 rollout / prompt
          </text>

          <rect x={188} y={18} width={158} height={148} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={188} y={18} width={158} height={148} color={t.accentPrimary} roughness={1.2} strokeWidth={1.6} id="grpo-rlvr" />
          <text x={267} y={44} textAnchor="middle" fill={t.accentPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            GRPO + RLVR
          </text>
          <text x={267} y={72} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            2 models (no critic)
          </text>
          <text x={267} y={98} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Group mean/std base
          </text>
          <text x={267} y={124} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Code / math verifier
          </text>
          <text x={267} y={150} textAnchor="middle" fill={t.accentPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            G = 8 rollouts / prompt
          </text>

          <text x={14} y={196} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            No critic; trades G rollouts for VRAM
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 360 235"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`${STEPS[step].title}: accuracy ${Math.round(STEPS[step].acc * 100)}%, mean length ${STEPS[step].len} tokens`}
        >
          <text x={14} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            {STEPS[step].title}
          </text>
          {STEPS[step].probs.map((row, i) => {
            const y = 44 + i * 36;
            const barW = Math.max(4, Math.round(row.p * 120));
            const c = i === 2 ? t.accentPrimary : i === 3 ? t.accentDanger : t.accentSecondary;
            return (
              <g key={row.label}>
                <text x={14} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={i === 2 ? 700 : 400}>
                  {row.label}
                </text>
                <rect x={165} y={y + 2} width={120} height={22} rx={3} fill={t.surfaceAlt} />
                <rect x={165} y={y + 2} width={barW} height={22} rx={3} fill={c} />
                <SketchRect x={165} y={y + 2} width={120} height={22} color={c} roughness={1.1} strokeWidth={1.3} id={`grpo-s-${i}`} />
                <text x={292} y={y + 18} fill={c} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {(row.p * 100).toFixed(1)}%
                </text>
              </g>
            );
          })}
          <text x={14} y={214} fill={t.accentPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            Accuracy: {(STEPS[step].acc * 100).toFixed(1)}% · Mean len: {STEPS[step].len} tok
          </text>
        </svg>
      )}

      <p role="status">
        {step === 'cmp'
          ? 'GRPO drops PPO’s critic network and uses G group rollouts to normalize rewards.'
          : `${STEPS[step].title}: expected accuracy ${(STEPS[step].acc * 100).toFixed(1)}%, mean length ${STEPS[step].len} tokens.`}
      </p>
    </VisualizationContainer>
  );
}
