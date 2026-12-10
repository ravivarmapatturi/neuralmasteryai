import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, VizButton, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

const HAND = "'Itim', 'Comic Sans MS', cursive";

const STEPS = [
  {
    title: '1. Shopper sends question',
    detail: '"Will trail boots hold up in Scottish rain, and are size 9s left in Leeds?"',
    active: 0,
  },
  {
    title: '2. Prompt Shields inspect input',
    detail: 'Azure AI Content Safety blocks direct jailbreaks and indirect document injections before the LLM runs.',
    active: 1,
  },
  {
    title: '3. Chat Model chooses tools',
    detail: 'Inside the Foundry Agent loop, the LLM emits typed calls for AI Search (care docs) and Orders API (Leeds stock).',
    active: 2,
  },
  {
    title: '4. Tools execute and return JSON',
    detail: 'Foundry runs the tools using Entra ID (no hardcoded keys) and feeds real facts back to the model.',
    active: 3,
  },
  {
    title: '5. Grounded, cited reply returned',
    detail: 'The agent cites 3 in-stock size-9 waterproof picks under 2 seconds, while OTel logs every span.',
    active: 4,
  },
];

export function AzureFoundryAgentLoopDiagram() {
  const t = useVizTokens();
  const [mode, setMode] = useState<'loop' | 'matrix'>('loop');
  const [stepIdx, setStepIdx] = useState<number>(4);

  const width = 720;
  const height = 340;
  const step = STEPS[stepIdx];

  const nodes = [
    { label: 'Shopper Query', sub: 'Size 9 rain?' },
    { label: 'Prompt Shield', sub: 'Injection gate' },
    { label: 'Foundry Agent', sub: 'Model loop' },
    { label: 'Search & Orders', sub: 'Entra tool call' },
    { label: 'Cited Reply', sub: '3 Leeds picks' },
  ];

  return (
    <VisualizationContainer
      title="Microsoft Foundry Agent Execution & Platform Choice"
      footer="Microsoft Foundry separates model reasoning from tool execution inside a guarded, Entra-authenticated loop, while evaluations (200+ test questions) and OpenTelemetry traces track every release."
    >
      <VisualizationHeader
        eyebrow="Step through the agent"
        title="Inside a Microsoft Foundry agent run"
        description="Step through the five runtime stages or switch to the pro-code vs. low-code comparison matrix."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 8, marginBottom: 12 }}>
        <PillSelect
          label="View"
          value={mode}
          onChange={(v) => setMode(v as 'loop' | 'matrix')}
          options={[
            { value: 'loop', label: '5-stage agent loop' },
            { value: 'matrix', label: 'Foundry vs. Copilot' },
          ]}
        />
        {mode === 'loop' && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <VizButton variant="secondary" onClick={() => setStepIdx((i) => Math.max(0, i - 1))}>
              Prev
            </VizButton>
            <span style={{ fontFamily: HAND, fontSize: 15, color: t.textPrimary, fontWeight: 700 }}>
              Step {stepIdx + 1} / {STEPS.length}
            </span>
            <VizButton variant="primary" onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}>
              Next
            </VizButton>
          </div>
        )}
      </div>

      <svg
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{
          minWidth: width,
          display: 'block',
          border: `1.5px solid ${t.border}`,
          borderRadius: '255px 15px 225px 15px/15px 225px 15px 255px',
          background: t.surface,
        }}
        role="img"
        aria-label="Microsoft Foundry five-stage agent loop and Copilot comparison matrix"
      >
        {mode === 'loop' ? (
          <g>
            {nodes.map((n, i) => {
              const x = 22 + i * 138;
              const y = 52;
              const w = 122;
              const h = 78;
              const isCurrent = i === step.active;
              const isDone = i <= step.active;
              const color = i === 1 ? t.accentWarn : isCurrent ? t.accentPrimary : isDone ? t.accentSecondary : t.border;
              return (
                <g key={n.label}>
                  <SketchRect x={x} y={y} width={w} height={h} color={color} strokeWidth={isCurrent ? 2.4 : 1.3} id={`fnd-n-${i}`} />
                  {isCurrent && <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill={color} opacity={0.14} rx={4} />}
                  <text x={x + w / 2} y={y + 32} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={isDone ? color : t.textMuted}>
                    {n.label}
                  </text>
                  <text x={x + w / 2} y={y + 56} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
                    {n.sub}
                  </text>
                  {i < nodes.length - 1 && (
                    <path d={`M ${x + w + 2} ${y + h / 2} L ${x + w + 14} ${y + h / 2}`} stroke={i < step.active ? t.accentSecondary : t.border} strokeWidth={2} />
                  )}
                </g>
              );
            })}

            <SketchRect x={24} y={162} width={672} height={92} color={t.accentSecondary} strokeWidth={1.6} id="fnd-detail" />
            <text x={44} y={194} fontSize={17} fontWeight={700} fontFamily={HAND} fill={t.accentSecondary}>
              {step.title}
            </text>
            <text x={44} y={224} fontSize={15} fontFamily={HAND} fill={t.textPrimary}>
              {step.detail}
            </text>

            <text x={360} y={295} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Hierarchy: Foundry Resource (billing &amp; RBAC) → Foundry Project (workspace) → Models + Agent Service + Evals
            </text>
          </g>
        ) : (
          <g>
            <text x={360} y={36} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Choosing between Microsoft Foundry, Copilot Studio &amp; M365 Copilot
            </text>
            {['Platform', 'Code control', 'Model choice', 'Billing model', 'Best fit'].map((hdr, c) => {
              const xs = [24, 178, 304, 434, 558];
              return (
                <text key={hdr} x={xs[c] + 8} y={78} fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.accentSecondary}>
                  {hdr}
                </text>
              );
            })}
            {[
              { name: 'Microsoft Foundry', code: 'Full pro-code', mod: 'Any catalog model', bill: 'API / tokens', fit: 'Custom apps & CI evals', color: t.accentPrimary },
              { name: 'Copilot Studio', code: 'Low-code flows', mod: 'Managed', bill: 'Messages', fit: 'Internal SharePoint bots', color: t.accentPurple },
              { name: 'M365 Copilot', code: 'No code', mod: 'SaaS built-in', bill: 'Per seat', fit: 'Outlook, Word, Excel', color: t.accentWarn },
            ].map((row, r) => {
              const y = 96 + r * 68;
              const xs = [24, 178, 304, 434, 558];
              return (
                <g key={row.name}>
                  <SketchRect x={20} y={y} width={680} height={54} color={row.color} strokeWidth={1.6} id={`fnd-m-${r}`} />
                  <text x={xs[0] + 10} y={y + 33} fontSize={14} fontWeight={700} fontFamily={HAND} fill={row.color}>{row.name}</text>
                  <text x={xs[1] + 8} y={y + 33} fontSize={14} fontFamily={HAND} fill={t.textPrimary}>{row.code}</text>
                  <text x={xs[2] + 8} y={y + 33} fontSize={14} fontFamily={HAND} fill={t.textPrimary}>{row.mod}</text>
                  <text x={xs[3] + 8} y={y + 33} fontSize={14} fontFamily={HAND} fill={t.textPrimary}>{row.bill}</text>
                  <text x={xs[4] + 8} y={y + 33} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>{row.fit}</text>
                </g>
              );
            })}
          </g>
        )}
      </svg>
    </VisualizationContainer>
  );
}

export default AzureFoundryAgentLoopDiagram;
