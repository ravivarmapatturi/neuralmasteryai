import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

const HAND = "'Itim', 'Comic Sans MS', cursive";

type ObsView = 'agent_trace' | 'checkout_trace' | 'tokens' | 'quality';

export function AzureObservabilityTraceDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<ObsView>('agent_trace');

  const width = 720;
  const height = 350;

  return (
    <VisualizationContainer
      title="Azure OpenTelemetry Agent Traces, Tokens & Groundedness"
      footer="End-to-end spans pinpoint exactly which tool or SQL dependency stalled, while token trimming and Foundry groundedness scores catch cost spikes and quality regressions before users complain."
    >
      <VisualizationHeader
        eyebrow="See inside the run"
        title="Traces, tokens and evaluation scores"
        description="Switch between the agent span waterfall, checkout SQL bottleneck, prompt history trimming, and Foundry groundedness checks."
      />

      <div style={{ marginTop: 8, marginBottom: 12 }}>
        <PillSelect
          label="Telemetry view"
          value={view}
          onChange={(v) => setView(v as ObsView)}
          options={[
            { value: 'agent_trace', label: 'Agent OTel trace (2,420 ms)' },
            { value: 'checkout_trace', label: 'Checkout trace (SQL bottleneck)' },
            { value: 'tokens', label: 'Trim history (6,000 -> 2,000)' },
            { value: 'quality', label: 'Foundry groundedness %' },
          ]}
        />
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
        aria-label="Interactive Azure observability telemetry diagram showing agent OpenTelemetry spans, checkout trace bottleneck, token trimming, and groundedness scores"
      >
        {view === 'agent_trace' && (
          <g>
            <text x={360} y={34} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              One trace per agent run: 3 child spans sum to 2,420 ms
            </text>
            {[
              { name: 'agent.run (root)', start: 0, dur: 2420, label: '2,420 ms total', color: t.textPrimary },
              { name: 'span: ai_search', start: 0, dur: 120, label: '120 ms (docs retrieved)', color: t.accentSecondary },
              { name: 'span: model.call', start: 120, dur: 1400, label: '1,400 ms (decides refund)', color: t.accentPurple },
              { name: 'span: refund_tool', start: 1520, dur: 900, label: '900 ms (flagged warn)', color: t.accentWarn },
            ].map((s, idx) => {
              const y = 62 + idx * 60;
              const x0 = 168;
              const scale = 300 / 2420;
              const bx = x0 + Math.round(s.start * scale);
              const bw = Math.max(22, Math.round(s.dur * scale));
              return (
                <g key={s.name}>
                  <text x={156} y={y + 24} textAnchor="end" fontSize={14} fontWeight={700} fontFamily={HAND} fill={s.color}>
                    {s.name}
                  </text>
                  <SketchRect x={bx} y={y + 4} width={bw} height={32} color={s.color} strokeWidth={1.8} id={`obs-a-${idx}`} />
                  <rect x={bx + 3} y={y + 7} width={Math.max(bw - 6, 4)} height={26} fill={s.color} opacity={0.18} rx={3} />
                  <text x={bx + bw + 12} y={y + 25} fontSize={14} fontWeight={700} fontFamily={HAND} fill={s.color}>
                    {s.label}
                  </text>
                </g>
              );
            })}
            <text x={360} y={326} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Every span records timing, token counts, and inputs so teams can replay why an agent ran a tool.
            </text>
          </g>
        )}

        {view === 'checkout_trace' && (
          <g>
            <text x={360} y={34} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Application Insights trace pinpoints slow SQL Query #9 (1,420 ms)
            </text>
            {[
              { name: 'App Gateway', ms: 12, w: 12, color: t.accentPrimary },
              { name: 'Checkout API', ms: 28, w: 18, color: t.accentSecondary },
              { name: 'Redis Cache', ms: 2, w: 8, color: t.accentPrimary },
              { name: 'Payment API', ms: 85, w: 32, color: t.accentPurple },
              { name: 'SQL Query #9', ms: 1420, w: 420, color: t.accentDanger },
            ].map((hop, idx) => {
              const y = 58 + idx * 50;
              return (
                <g key={hop.name}>
                  <text x={156} y={y + 24} textAnchor="end" fontSize={14} fontWeight={700} fontFamily={HAND} fill={hop.color}>
                    {hop.name}
                  </text>
                  <SketchRect x={170} y={y + 4} width={hop.w} height={30} color={hop.color} strokeWidth={1.8} id={`obs-c-${idx}`} />
                  <rect x={173} y={y + 7} width={Math.max(hop.w - 6, 4)} height={24} fill={hop.color} opacity={0.22} rx={3} />
                  <text x={170 + hop.w + 12} y={y + 24} fontSize={14} fontWeight={700} fontFamily={HAND} fill={hop.color}>
                    {hop.ms} ms {hop.ms === 1420 ? '(91.8% of 1,547 ms sum)' : ''}
                  </text>
                </g>
              );
            })}
            <text x={360} y={328} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              KQL in Log Analytics confirms a missing index on OrderDate; adding it cures the tail latency.
            </text>
          </g>
        )}

        {view === 'tokens' && (
          <g>
            <text x={360} y={36} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Input tokens per answer: resending full history vs. trimming to 2,000
            </text>
            {[
              { label: 'Before trim (full chat history)', tokens: 6000, w: 450, color: t.accentDanger },
              { label: 'After trim (recent window)', tokens: 2000, w: 150, color: t.accentPrimary },
            ].map((row, idx) => {
              const y = 84 + idx * 105;
              return (
                <g key={row.label}>
                  <text x={44} y={y} fontSize={15} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
                    {row.label}
                  </text>
                  <SketchRect x={44} y={y + 14} width={row.w} height={42} color={row.color} strokeWidth={2} id={`obs-t-${idx}`} />
                  <rect x={47} y={y + 17} width={row.w - 6} height={36} fill={row.color} opacity={0.22} rx={3} />
                  <text x={44 + row.w + 14} y={y + 40} fontSize={16} fontWeight={700} fontFamily={HAND} fill={row.color}>
                    {row.tokens.toLocaleString()} input tokens
                  </text>
                </g>
              );
            })}
            <SketchRect x={44} y={282} width={632} height={44} color={t.border} strokeWidth={1.2} id="obs-t-note" />
            <text x={360} y={309} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Trimming 6,000 → 2,000 input tokens cuts prompt size to one-third (66.7% fewer input tokens).
            </text>
          </g>
        )}

        {view === 'quality' && (
          <g>
            <text x={360} y={36} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Foundry groundedness evaluation catches a prompt regression
            </text>
            {[
              { ver: 'Version 1 (baseline)', pct: 92, color: t.accentSecondary },
              { ver: 'Version 2 (regression!)', pct: 78, color: t.accentDanger },
              { ver: 'Version 3 (fixed prompt)', pct: 94, color: t.accentPrimary },
            ].map((item, idx) => {
              const y = 72 + idx * 72;
              const bw = Math.round((item.pct / 100) * 380);
              return (
                <g key={item.ver}>
                  <text x={200} y={y + 26} textAnchor="end" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
                    {item.ver}
                  </text>
                  <SketchRect x={216} y={y + 4} width={bw} height={36} color={item.color} strokeWidth={1.8} id={`obs-q-${idx}`} />
                  <rect x={219} y={y + 7} width={bw - 6} height={30} fill={item.color} opacity={0.22} rx={3} />
                  <text x={216 + bw + 14} y={y + 27} fontSize={16} fontWeight={700} fontFamily={HAND} fill={item.color}>
                    {item.pct}%
                  </text>
                </g>
              );
            })}
            <line x1={216 + Math.round(0.85 * 380)} y1={62} x2={216 + Math.round(0.85 * 380)} y2={278} stroke={t.accentWarn} strokeWidth={2} strokeDasharray="5 4" />
            <text x={216 + Math.round(0.85 * 380)} y={298} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.accentWarn}>
              Alert threshold: 85%
            </text>
            <text x={360} y={328} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Automated alert fires when groundedness drops below 85%; Version 2 (78%) fails release gates.
            </text>
          </g>
        )}
      </svg>
    </VisualizationContainer>
  );
}

export default AzureObservabilityTraceDiagram;
