import { useState } from 'react';
import { FONT_FAMILY, useVizTokens } from '../../theme/vizTokens';
import { PillSelect, VisualizationContainer, VisualizationHeader } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type Tab = 'beta' | 'models' | 'hack';

const BETA_ROWS = {
  '3.0': { kl: '0.030', er: '1.77', bestP: 0.27, paddedP: 0.17, label: 'β = 3.0 (tight anchor)' },
  '1.0': { kl: '0.207', er: '2.04', bestP: 0.42, paddedP: 0.17, label: 'β = 1.0 (balanced)' },
  '0.3': { kl: '0.979', er: '2.45', bestP: 0.82, paddedP: 0.08, label: 'β = 0.3 (aggressive)' },
} as const;

export default function TfRlhfPipelineAndKlDiagram() {
  const t = useVizTokens();
  const [tab, setTab] = useState<Tab>('beta');
  const [beta, setBeta] = useState<'3.0' | '1.0' | '0.3'>('1.0');
  const row = BETA_ROWS[beta];

  return (
    <VisualizationContainer footer="PPO-based RLHF holds four models in GPU memory (policy, reference, reward, critic) and optimizes reward minus beta*KL. On the 5-answer RLHF example, tightening beta from 0.3 to 3.0 drops KL drift from 0.98 to 0.03; when a reward model has length bias, shrinking beta too far pushes probability onto verbose wrong answers.">
      <VisualizationHeader
        title="RLHF: four models, KL budget, and length hacking"
        description="Sweep the KL penalty beta on the 5-answer worked example, inspect PPO's four models, or view reward hacking."
      />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <PillSelect<Tab>
          label="View"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'beta', label: 'KL sweep (5 answers)' },
            { value: 'models', label: 'PPO 4-model memory' },
            { value: 'hack', label: 'Length bias trap' },
          ]}
        />
        {tab === 'beta' && (
          <PillSelect<'3.0' | '1.0' | '0.3'>
            label="beta"
            value={beta}
            onChange={setBeta}
            options={[
              { value: '3.0', label: 'β = 3.0' },
              { value: '1.0', label: 'β = 1.0' },
              { value: '0.3', label: 'β = 0.3' },
            ]}
          />
        )}
      </div>

      {tab === 'beta' ? (
        <svg
          viewBox="0 0 360 225"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`RLHF policy at ${row.label}: best answer probability ${row.bestP}, KL ${row.kl}, expected reward ${row.er}`}
        >
          <text x={14} y={24} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
            {row.label} · KL = {row.kl} · E[r] = {row.er}
          </text>
          {[
            { name: 'SFT reference (best)', p: 0.20, color: t.textMuted },
            { name: 'RLHF best answer', p: row.bestP, color: t.accentPrimary },
            { name: 'RLHF padded answer', p: row.paddedP, color: t.accentWarn },
          ].map((item, i) => {
            const y = 44 + i * 44;
            const w = Math.max(8, Math.round(item.p * 145));
            return (
              <g key={item.name}>
                <text x={14} y={y + 18} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY}>
                  {item.name}
                </text>
                <rect x={160} y={y + 2} width={145} height={22} rx={3} fill={t.surfaceAlt} />
                <rect x={160} y={y + 2} width={w} height={22} rx={3} fill={item.color} />
                <SketchRect x={160} y={y + 2} width={145} height={22} color={item.color} roughness={1.1} strokeWidth={1.3} id={`rlhf-b-${i}`} />
                <text x={312} y={y + 18} fill={item.color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {Math.round(item.p * 100)}%
                </text>
              </g>
            );
          })}
          <text x={14} y={200} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            RM weights: helpful 2.01, polite 0.91
          </text>
        </svg>
      ) : tab === 'models' ? (
        <svg
          viewBox="0 0 360 220"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="PPO holds four models: Policy (trained), Reference (frozen), Reward Model (frozen), Value Critic (trained)"
        >
          {[
            { x: 14, y: 20, title: 'Policy π_θ', sub: 'Trained · samples', c: t.accentPrimary },
            { x: 188, y: 20, title: 'Reference π_ref', sub: 'Frozen · KL anchor', c: t.accentSecondary },
            { x: 14, y: 102, title: 'Reward Model r_φ', sub: 'Frozen · Bradley-Terry', c: t.accentWarn },
            { x: 188, y: 102, title: 'Value Critic V_ψ', sub: 'Trained · baseline', c: t.accentPurple },
          ].map((box, i) => (
            <g key={box.title}>
              <rect x={box.x} y={box.y} width={158} height={64} rx={4} fill={t.surfaceAlt} />
              <SketchRect x={box.x} y={box.y} width={158} height={64} color={box.c} roughness={1.2} strokeWidth={1.5} id={`ppo-m-${i}`} />
              <text x={box.x + 79} y={box.y + 26} textAnchor="middle" fill={box.c} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
                {box.title}
              </text>
              <text x={box.x + 79} y={box.y + 50} textAnchor="middle" fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
                {box.sub}
              </text>
            </g>
          ))}
          <text x={14} y={196} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Token signal: r - β·log(π / π_ref)
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 360 220"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Reward hacking with length bias: at beta=0.1 RM score rises to 1.27 while true quality drops from 0.77 to 0.46"
        >
          {[
            { label: 'β = 1.0 (safe)', metric: 'Qual 0.77 · RM 0.90', w: 92, c: t.accentPrimary },
            { label: 'β = 0.1 (gamed)', metric: 'Qual 0.46 · RM 1.27', w: 54, c: t.accentDanger },
            { label: 'β = 0.03 (collapse)', metric: 'Qual 0.30 · RM 1.38', w: 36, c: t.accentDanger },
          ].map((item, i) => {
            const y = 26 + i * 48;
            return (
              <g key={item.label}>
                <text x={14} y={y + 14} fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {item.label}
                </text>
                <rect x={14} y={y + 22} width={120} height={16} rx={3} fill={t.surfaceAlt} />
                <rect x={14} y={y + 22} width={item.w} height={16} rx={3} fill={item.c} />
                <SketchRect x={14} y={y + 22} width={120} height={16} color={item.c} roughness={1.0} strokeWidth={1.2} id={`hack-${i}`} />
                <text x={142} y={y + 34} fill={item.c} fontSize={14} fontFamily={FONT_FAMILY}>
                  {item.metric}
                </text>
              </g>
            );
          })}
          <text x={14} y={200} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Bias (+0.12/100w) picks 900-word error
          </text>
        </svg>
      )}

      <p role="status">
        {tab === 'beta'
          ? `${row.label}: best answer probability = ${Math.round(row.bestP * 100)}%, KL from SFT = ${row.kl}.`
          : tab === 'models'
            ? 'PPO keeps 4 models active (policy, reference, reward, value critic) and samples rollouts online.'
            : 'Under +0.12/100-word length bias, lowering beta from 1.0 to 0.1 drops true quality from 0.77 to 0.46 while proxy RM score rises.'}
      </p>
    </VisualizationContainer>
  );
}
