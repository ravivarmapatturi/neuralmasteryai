import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

const HAND = "'Itim', 'Comic Sans MS', cursive";

type ComputeView = 'stack' | 'vm_price' | 'fn_burst';

export function AzureComputeHostingSpectrumDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<ComputeView>('stack');

  const width = 720;
  const height = 350;

  return (
    <VisualizationContainer
      title="Azure Compute Responsibility Stack, VM Pricing & Serverless Burst"
      footer="Moving from VMs (IaaS) to App Service (PaaS) and Functions (Serverless) shifts OS patching and server capacity from your team to Azure, while Reserved Instances and scale-to-zero cut idle spend."
    >
      <VisualizationHeader
        eyebrow="Where code runs"
        title="Control vs. operational overhead on Azure"
        description="Compare who owns each layer across IaaS, PaaS, and Serverless, or inspect VM commitment discounts and 24-hour CPU bursts."
      />

      <div style={{ marginTop: 8, marginBottom: 12 }}>
        <PillSelect
          label="Comparison"
          value={view}
          onChange={(v) => setView(v as ComputeView)}
          options={[
            { value: 'stack', label: 'Who manages what (IaaS / PaaS / Serverless)' },
            { value: 'vm_price', label: 'VM pricing (% of Pay-As-You-Go)' },
            { value: 'fn_burst', label: 'Photo-resize 24h CPU profile' },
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
        aria-label="Azure compute comparison across Virtual Machines, App Service, and Azure Functions"
      >
        {view === 'stack' && (
          <g>
            {[
              { name: 'Virtual Machine (IaaS)', you: ['App & drivers', 'OS & patches', 'Disk & NSG rules'], az: ['Hypervisor host', 'Power, racks'], color: t.accentWarn },
              { name: 'App Service (PaaS)', you: ['Web code & slots', 'VNet link & auth'], az: ['Runtime (.NET/Py)', 'OS & TLS front end', 'Host VM pool'], color: t.accentSecondary },
              { name: 'Azure Functions', you: ['Short event fn', 'Trigger & bindings'], az: ['Scale 0 → N', 'Runtime & OS', 'Managed hardware'], color: t.accentPrimary },
            ].map((col, idx) => {
              const x = 24 + idx * 230;
              return (
                <g key={col.name}>
                  <text x={x + 106} y={32} textAnchor="middle" fontSize={15} fontWeight={700} fontFamily={HAND} fill={col.color}>
                    {col.name}
                  </text>
                  {col.you.map((item, j) => {
                    const y = 48 + j * 48;
                    return (
                      <g key={item}>
                        <SketchRect x={x} y={y} width={212} height={40} color={t.accentWarn} strokeWidth={1.6} id={`cmp-y-${idx}-${j}`} />
                        <rect x={x + 3} y={y + 3} width={206} height={34} fill={t.accentWarn} opacity={0.12} rx={3} />
                        <text x={x + 106} y={y + 25} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
                          You: {item}
                        </text>
                      </g>
                    );
                  })}
                  {col.az.map((item, j) => {
                    const y = 48 + (col.you.length + j) * 48;
                    return (
                      <g key={item}>
                        <SketchRect x={x} y={y} width={212} height={40} color={t.accentPrimary} strokeWidth={1.4} id={`cmp-a-${idx}-${j}`} />
                        <rect x={x + 3} y={y + 3} width={206} height={34} fill={t.accentPrimary} opacity={0.12} rx={3} />
                        <text x={x + 106} y={y + 25} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
                          Azure: {item}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
            <text x={360} y={328} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Amber layers stay your team&apos;s weekly responsibility; green layers are operated and patched by Azure.
            </text>
          </g>
        )}

        {view === 'vm_price' && (
          <g>
            <text x={360} y={36} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Relative Azure VM price (% of Pay-As-You-Go list rate from lesson)
            </text>
            {[
              { label: 'Pay-As-You-Go', pct: 100, note: 'Full flexibility, burst testing', color: t.textSecondary },
              { label: '1-Yr Reserved', pct: 60, note: 'Steady 12-month commitment', color: t.accentSecondary },
              { label: '3-Yr Reserved', pct: 38, note: '~60% cut for 24/7 ERP server', color: t.accentPrimary },
              { label: 'Spot VM', pct: 20, note: 'Up to 80% off, evictable batch', color: t.accentPurple },
            ].map((bar, idx) => {
              const y = 66 + idx * 60;
              const bw = Math.round((bar.pct / 100) * 250);
              return (
                <g key={bar.label}>
                  <text x={150} y={y + 26} textAnchor="end" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
                    {bar.label}
                  </text>
                  <SketchRect x={166} y={y + 4} width={bw} height={34} color={bar.color} strokeWidth={1.8} id={`cmp-p-${idx}`} />
                  <rect x={169} y={y + 7} width={bw - 6} height={28} fill={bar.color} opacity={0.2} rx={3} />
                  <text x={166 + bw + 12} y={y + 26} fontSize={14} fontWeight={700} fontFamily={HAND} fill={bar.color}>
                    {bar.pct}% — {bar.note}
                  </text>
                </g>
              );
            })}
            <text x={360} y={328} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Deploy 2+ VMs across Availability Zones for the 99.99% SLA; commit steady 24/7 VMs with Reservations.
            </text>
          </g>
        )}

        {view === 'fn_burst' && (
          <g>
            <text x={360} y={36} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Photo-resize VM CPU across 24 hours: paying for idle night hours
            </text>
            {[
              { hr: '00:00', cpu: 1 },
              { hr: '04:00', cpu: 0 },
              { hr: '09:00', cpu: 18 },
              { hr: '13:00', cpu: 24 },
              { hr: '17:00', cpu: 9 },
              { hr: '22:00', cpu: 1 },
            ].map((b, idx) => {
              const x = 68 + idx * 102;
              const maxH = 180;
              const bh = Math.max(8, Math.round((b.cpu / 25) * maxH));
              const y = 248 - bh;
              const hot = b.cpu >= 15;
              const color = hot ? t.accentPrimary : t.textMuted;
              return (
                <g key={b.hr}>
                  <SketchRect x={x} y={y} width={64} height={bh} color={color} strokeWidth={1.8} id={`cmp-f-${idx}`} />
                  <rect x={x + 3} y={y + 3} width={58} height={Math.max(bh - 6, 2)} fill={color} opacity={0.2} rx={3} />
                  <text x={x + 32} y={y - 8} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={color}>
                    {b.cpu}%
                  </text>
                  <text x={x + 32} y={272} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textPrimary}>
                    {b.hr}
                  </text>
                </g>
              );
            })}
            <text x={360} y={318} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Only ~40 seconds of daily thumbnail work runs on the Blob-triggered Function; Flex Consumption sleeps at zero cost overnight.
            </text>
          </g>
        )}
      </svg>
    </VisualizationContainer>
  );
}

export default AzureComputeHostingSpectrumDiagram;
