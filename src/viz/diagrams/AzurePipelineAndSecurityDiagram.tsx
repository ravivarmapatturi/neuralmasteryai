import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

const HAND = "'Itim', 'Comic Sans MS', cursive";

type OpsView = 'adf' | 'secure_score' | 'sentinel';

export function AzurePipelineAndSecurityDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<OpsView>('adf');

  const width = 720;
  const height = 340;

  return (
    <VisualizationContainer
      title="Azure Data Factory Pipeline Retries, Defender Secure Score & Sentinel SOAR"
      footer="Data Factory orchestrates retries and Spark transforms across cloud and on-premises Integration Runtimes, while Defender for Cloud raises preventive Secure Score (58% -> 94%) and Sentinel SOAR locks stolen accounts in 45 seconds."
    >
      <VisualizationHeader
        eyebrow="Pipelines & defense"
        title="Automated ETL retries and 45-second threat response"
        description="Switch between the Data Factory 02:00 UTC Medallion pipeline, Defender Secure Score steps, and Sentinel incident timeline."
      />

      <div style={{ marginTop: 8, marginBottom: 12 }}>
        <PillSelect
          label="Workflow"
          value={view}
          onChange={(v) => setView(v as OpsView)}
          options={[
            { value: 'adf', label: 'Data Factory 02:00 ETL + retry' },
            { value: 'secure_score', label: 'Defender Secure Score (58% -> 94%)' },
            { value: 'sentinel', label: 'Sentinel 45s SOAR containment' },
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
        aria-label="Diagram of Azure Data Factory pipeline retries, Defender for Cloud Secure Score steps, and Microsoft Sentinel 45-second SOAR containment"
      >
        {view === 'adf' && (
          <g>
            <text x={360} y={32} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Contoso nightly 02:00 UTC sales pipeline (4.2 GB SQL → ADLS → Databricks)
            </text>
            {[
              { label: '02:00 Trigger', sub: 'Schedule / Event', color: t.accentSecondary },
              { label: 'Copy + Azure IR', sub: '4.2 GB SQL delta', color: t.accentPurple },
              { label: 'ADLS /bronze', sub: 'Parquet landed', color: t.accentPrimary },
              { label: 'Databricks Job', sub: 'Clean → /gold KPIs', color: t.accentPrimary },
            ].map((n, i) => {
              const x = 22 + i * 174;
              return (
                <g key={n.label}>
                  <SketchRect x={x} y={56} width={154} height={72} color={n.color} strokeWidth={1.8} id={`ops-adf-${i}`} />
                  <text x={x + 77} y={86} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={n.color}>{n.label}</text>
                  <text x={x + 77} y={110} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>{n.sub}</text>
                  {i < 3 && <path d={`M ${x + 157} 92 L ${x + 171} 92`} stroke={n.color} strokeWidth={2} />}
                </g>
              );
            })}

            <text x={44} y={168} fontSize={15} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Activity retry recovery (3 retries, 30s interval):
            </text>
            {[
              { t: '02:01 Copy starts', color: t.accentSecondary },
              { t: '02:04 Network blip', color: t.accentDanger },
              { t: '02:06 Retry 2/3 OK', color: t.accentPrimary },
              { t: '02:09 /gold ready', color: t.accentPrimary },
            ].map((e, i) => {
              const x = 34 + i * 168;
              return (
                <g key={e.t}>
                  <SketchRect x={x} y={184} width={150} height={52} color={e.color} strokeWidth={1.6} id={`ops-r-${i}`} />
                  <text x={x + 75} y={215} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={e.color}>{e.t}</text>
                  {i < 3 && <path d={`M ${x + 153} 210 L ${x + 165} 210`} stroke={e.color} strokeWidth={1.8} />}
                </g>
              );
            })}

            <text x={360} y={298} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Use Self-Hosted Integration Runtime (SHIR) to push on-prem ERP data over HTTPS without inbound firewall ports.
            </text>
          </g>
        )}

        {view === 'secure_score' && (
          <g>
            <text x={360} y={34} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Defender for Cloud CSPM: closing posture gaps lifts Secure Score
            </text>
            {[
              { label: 'Baseline (open RDP + blob)', pct: 58, color: t.accentDanger },
              { label: '+ Enforce MFA', pct: 72, color: t.accentWarn },
              { label: '- Close public RDP', pct: 80, color: t.accentSecondary },
              { label: '+ Lock Blob public access', pct: 86, color: t.accentSecondary },
              { label: '+ Encrypt VM disks', pct: 94, color: t.accentPrimary },
            ].map((s, idx) => {
              const y = 56 + idx * 48;
              const bw = Math.round((s.pct / 100) * 380);
              return (
                <g key={s.label}>
                  <text x={218} y={y + 24} textAnchor="end" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>{s.label}</text>
                  <SketchRect x={232} y={y + 4} width={bw} height={30} color={s.color} strokeWidth={1.8} id={`ops-sc-${idx}`} />
                  <rect x={235} y={y + 7} width={bw - 6} height={24} fill={s.color} opacity={0.22} rx={3} />
                  <text x={232 + bw + 12} y={y + 24} fontSize={15} fontWeight={700} fontFamily={HAND} fill={s.color}>{s.pct}%</text>
                </g>
              );
            })}
            <text x={360} y={318} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              CSPM prevents misconfigurations before attacks; Defender plans + Sentinel monitor live runtime threats.
            </text>
          </g>
        )}

        {view === 'sentinel' && (
          <g>
            <text x={360} y={34} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              From phishing login to automated Logic Apps containment in 45 seconds
            </text>
            {[
              { time: '00s', event: 'London login OK', note: 'Normal Entra session', color: t.accentPrimary },
              { time: '12s', event: 'Overseas IP login', note: 'Impossible travel', color: t.accentDanger },
              { time: '20s', event: 'Mass Blob scan', note: 'Defender Storage alert', color: t.accentDanger },
              { time: '32s', event: 'Sentinel Incident', note: 'Correlates user + IP', color: t.accentWarn },
              { time: '45s', event: 'SOAR Playbook', note: 'Revokes tokens + locks', color: t.accentPrimary },
            ].map((s, idx) => {
              const x = 22 + idx * 138;
              const y = 78;
              return (
                <g key={s.time}>
                  <SketchRect x={x} y={y} width={122} height={138} color={s.color} strokeWidth={1.8} id={`ops-sn-${idx}`} />
                  <rect x={x + 3} y={y + 3} width={116} height={132} fill={s.color} opacity={0.1} rx={4} />
                  <text x={x + 61} y={y + 30} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={s.color}>{s.time}</text>
                  <text x={x + 61} y={y + 68} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>{s.event}</text>
                  <text x={x + 61} y={y + 104} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>{s.note}</text>
                  {idx < 4 && <path d={`M ${x + 125} ${y + 69} L ${x + 135} ${y + 69}`} stroke={t.textMuted} strokeWidth={2} />}
                </g>
              );
            })}
            <SketchRect x={40} y={248} width={640} height={54} color={t.border} strokeWidth={1.2} id="ops-sn-note" />
            <text x={360} y={280} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Sentinel ingests Entra ID, Defender, and Firewall logs into Log Analytics so KQL analytic rules merge noise into 1 incident.
            </text>
          </g>
        )}
      </svg>
    </VisualizationContainer>
  );
}

export default AzurePipelineAndSecurityDiagram;
