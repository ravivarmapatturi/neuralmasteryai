import { useState } from 'react';
import { FONT_FAMILY, useVizTokens } from '../../theme/vizTokens';
import { PillSelect, VisualizationContainer, VisualizationHeader } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type View = 'compare' | 'beta' | 'family';

const BETA_ROWS = {
  '0.3': { loss: '0.149', kl: '1.530', topP: '98.6%', label: 'β = 0.3 (strong push)' },
  '1.0': { loss: '0.020', kl: '1.354', topP: '94.4%', label: 'β = 1.0 (worked default)' },
  '3.0': { loss: '0.003', kl: '0.812', topP: '75.5%', label: 'β = 3.0 (stronger anchor)' },
} as const;

export default function TfDpoObjectiveDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<View>('compare');
  const [beta, setBeta] = useState<'0.3' | '1.0' | '3.0'>('1.0');
  const b = BETA_ROWS[beta];

  return (
    <VisualizationContainer footer="DPO eliminates both the learned reward model and the PPO value critic by reparameterizing the KL-optimal reward as beta*log(pi/pi_ref). On the 8-pair example, DPO pushes the top answer higher than PPO at the same beta=1.0 (94% vs 42%), which is why over-training offline preference pairs can overfit without early stopping or IPO/KTO variants.">
      <VisualizationHeader
        title="DPO: implicit reward without a critic or RL loop"
        description="Compare DPO's 2-model setup against PPO, sweep beta on the 8 pairs, or inspect offline preference variants."
      />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <PillSelect<View>
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: 'compare', label: 'DPO vs. PPO' },
            { value: 'beta', label: 'Worked β sweep' },
            { value: 'family', label: 'IPO / KTO / ORPO' },
          ]}
        />
        {view === 'beta' && (
          <PillSelect<'0.3' | '1.0' | '3.0'>
            label="beta"
            value={beta}
            onChange={setBeta}
            options={[
              { value: '0.3', label: 'β = 0.3' },
              { value: '1.0', label: 'β = 1.0' },
              { value: '3.0', label: 'β = 3.0' },
            ]}
          />
        )}
      </div>

      {view === 'compare' ? (
        <svg
          viewBox="0 0 360 220"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="PPO uses 4 models and online rollouts; DPO uses 2 models (policy and reference) with an offline supervised-style loss"
        >
          <rect x={14} y={18} width={158} height={152} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={14} y={18} width={158} height={152} color={t.accentDanger} roughness={1.2} strokeWidth={1.5} id="dpo-ppo" />
          <text x={93} y={44} textAnchor="middle" fill={t.accentDanger} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            RLHF (PPO)
          </text>
          <text x={93} y={72} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            4 models in VRAM
          </text>
          <text x={93} y={98} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Reward + Critic nets
          </text>
          <text x={93} y={124} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Online rollouts
          </text>
          <text x={93} y={150} textAnchor="middle" fill={t.textMuted} fontSize={14} fontFamily={FONT_FAMILY}>
            Best P = 42% (β=1)
          </text>

          <rect x={188} y={18} width={158} height={152} rx={4} fill={t.surfaceAlt} />
          <SketchRect x={188} y={18} width={158} height={152} color={t.accentPrimary} roughness={1.2} strokeWidth={1.6} id="dpo-only" />
          <text x={267} y={44} textAnchor="middle" fill={t.accentPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            DPO
          </text>
          <text x={267} y={72} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
            2 models in VRAM
          </text>
          <text x={267} y={98} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Policy + frozen Ref
          </text>
          <text x={267} y={124} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Offline pairs (y_w, y_l)
          </text>
          <text x={267} y={150} textAnchor="middle" fill={t.accentPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
            Best P = 94% (β=1)
          </text>

          <text x={14} y={200} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            8 pairs, β=1: 2 models; stop early
          </text>
        </svg>
      ) : view === 'beta' ? (
        <svg
          viewBox="0 0 360 220"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`DPO worked example at ${b.label}: loss ${b.loss}, KL ${b.kl}, winning probability ${b.topP}`}
        >
          <text x={14} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            {b.label} (400 steps from loss 0.693)
          </text>
          {[
            { name: 'Final DPO loss', val: b.loss, bar: 18, c: t.accentSecondary },
            { name: 'KL from SFT', val: b.kl, bar: Math.round((parseFloat(b.kl) / 1.6) * 145), c: t.accentWarn },
            { name: 'Top answer prob', val: b.topP, bar: Math.round((parseFloat(b.topP) / 100) * 145), c: t.accentPrimary },
          ].map((row, i) => {
            const y = 46 + i * 44;
            return (
              <g key={row.name}>
                <text x={14} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
                  {row.name}
                </text>
                <rect x={140} y={y + 2} width={145} height={22} rx={3} fill={t.surfaceAlt} />
                <rect x={140} y={y + 2} width={Math.max(8, row.bar)} height={22} rx={3} fill={row.c} />
                <SketchRect x={140} y={y + 2} width={145} height={22} color={row.c} roughness={1.1} strokeWidth={1.3} id={`dpo-b-${i}`} />
                <text x={294} y={y + 18} fill={row.c} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {row.val}
                </text>
              </g>
            );
          })}
          <text x={14} y={200} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Train 1-2 epochs to prevent collapse
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 360 225"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Preference family: DPO uses pairs; IPO caps margin; KTO uses unpaired thumbs up or down; ORPO merges SFT and preference"
        >
          {[
            { name: 'DPO', data: 'Paired (y_w, y_l)', fix: 'No RM / RL', c: t.accentPrimary },
            { name: 'IPO', data: 'Paired (y_w, y_l)', fix: 'Caps margins', c: t.accentSecondary },
            { name: 'KTO', data: 'Unpaired (0/1)', fix: 'Binary ratings', c: t.accentPurple },
            { name: 'ORPO', data: 'Paired SFT+pref', fix: '1-stage SFT', c: t.accentWarn },
          ].map((item, i) => {
            const y = 20 + i * 44;
            return (
              <g key={item.name}>
                <rect x={14} y={y} width={332} height={36} rx={4} fill={t.surfaceAlt} />
                <SketchRect x={14} y={y} width={332} height={36} color={item.c} roughness={1.1} strokeWidth={1.3} id={`dpo-f-${i}`} />
                <text x={24} y={y + 23} fill={item.c} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {item.name}
                </text>
                <text x={82} y={y + 23} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
                  {item.data}
                </text>
                <text x={218} y={y + 23} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
                  {item.fix}
                </text>
              </g>
            );
          })}
          <text x={14} y={210} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Pick by data: paired vs. binary labels
          </text>
        </svg>
      )}

      <p role="status">
        {view === 'compare'
          ? 'DPO drops PPO’s reward model and value critic, training 2 models instead of 4.'
          : view === 'beta'
            ? `${b.label}: DPO loss reaches ${b.loss}, top-answer probability = ${b.topP}, KL = ${b.kl}.`
            : 'IPO bounds margins, KTO accepts unpaired binary ratings, and ORPO folds alignment into SFT.'}
      </p>
    </VisualizationContainer>
  );
}
