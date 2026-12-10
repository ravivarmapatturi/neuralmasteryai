import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

const HAND = "'Itim', 'Comic Sans MS', cursive";

type NetView = 'private_link' | 'hub_udr' | 'hybrid_bw';

export function AzureVnetPrivateLinkDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<NetView>('private_link');

  const width = 720;
  const height = 350;

  return (
    <VisualizationContainer
      title="Azure VNet Private Endpoints, Hub Firewall UDRs & Hybrid Gateway Throughput"
      footer="Private Endpoints assign PaaS services a real 10.x IP via Private DNS so public access shuts off completely, while Hub UDRs (0.0.0.0/0 -> Azure Firewall) inspect all spoke egress and hybrid VPN/ExpressRoute paths."
    >
      <VisualizationHeader
        eyebrow="Private networking"
        title="Keep PaaS private and inspect hub egress"
        description="Switch views to trace Private Endpoint DNS resolution, spoke 0.0.0.0/0 routing through Azure Firewall, or VPN vs. ExpressRoute throughput."
      />

      <div style={{ marginTop: 8, marginBottom: 12 }}>
        <PillSelect
          label="Network path"
          value={view}
          onChange={(v) => setView(v as NetView)}
          options={[
            { value: 'private_link', label: 'Private Endpoint vs. Service Endpoint' },
            { value: 'hub_udr', label: 'Hub Firewall UDR (0.0.0.0/0)' },
            { value: 'hybrid_bw', label: 'VPN vs. ExpressRoute Gbps' },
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
        aria-label="Azure virtual network diagram showing Private Endpoint DNS resolution, Hub Firewall UDR routing, and VPN vs ExpressRoute throughput"
      >
        {view === 'private_link' && (
          <g>
            <text x={360} y={32} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Private Endpoint pulls Orders SQL inside 10.10.2.0/24 via Private DNS
            </text>
            {[
              { title: 'Web Subnet', sub: '10.10.1.0/24 (NIC .10)', color: t.accentSecondary },
              { title: 'Private DNS', sub: 'orders... → 10.10.2.15', color: t.accentPurple },
              { title: 'Private Endpoint', sub: 'NIC 10.10.2.15', color: t.accentPrimary },
              { title: 'Orders SQL DB', sub: 'Public IP disabled', color: t.accentPrimary },
            ].map((n, i) => {
              const x = 22 + i * 174;
              return (
                <g key={n.title}>
                  <SketchRect x={x} y={60} width={154} height={72} color={n.color} strokeWidth={1.8} id={`vn-pe-${i}`} />
                  <text x={x + 77} y={90} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={n.color}>{n.title}</text>
                  <text x={x + 77} y={114} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>{n.sub}</text>
                  {i < 3 && <path d={`M ${x + 157} 96 L ${x + 171} 96`} stroke={t.accentPrimary} strokeWidth={2} />}
                </g>
              );
            })}

            <SketchRect x={24} y={162} width={324} height={130} color={t.accentPrimary} strokeWidth={1.6} id="vn-pe-pro" />
            <text x={186} y={188} textAnchor="middle" fontSize={15} fontWeight={700} fontFamily={HAND} fill={t.accentPrimary}>Private Endpoint (Recommended)</text>
            <text x={40} y={216} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Real 10.x IP inside your VNet subnet</text>
            <text x={40} y={242} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Works across peered VNets &amp; VPN/ExRt</text>
            <text x={40} y={268} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Public endpoint stays 100% turned off</text>

            <SketchRect x={372} y={162} width={324} height={130} color={t.accentWarn} strokeWidth={1.6} id="vn-se-con" />
            <text x={534} y={188} textAnchor="middle" fontSize={15} fontWeight={700} fontFamily={HAND} fill={t.accentWarn}>Service Endpoint (Simpler, limited)</text>
            <text x={388} y={216} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Routes over Azure backbone, public IP stays</text>
            <text x={388} y={242} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Blocked from on-prem VPN/ExpressRoute</text>
            <text x={388} y={268} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Consumes zero subnet IPs, no Private DNS</text>

            <text x={360} y={326} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Azure reserves 5 IPs per subnet (.0, .1, .2, .3, last): a /24 gives 251 usable IPs.
            </text>
          </g>
        )}

        {view === 'hub_udr' && (
          <g>
            <text x={360} y={34} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Hub-and-Spoke routing: UDR forces 0.0.0.0/0 egress through Azure Firewall
            </text>
            {[
              { label: 'ERP Spoke', sub: '10.20.1.0/24', color: t.accentSecondary },
              { label: 'UDR Route', sub: '0.0.0.0/0 → 10.0.1.4', color: t.accentWarn },
              { label: 'Azure Firewall', sub: 'Hub L3–L7 FQDN check', color: t.accentPrimary },
              { label: 'api.stripe.com', sub: 'Allowed & logged', color: t.accentPurple },
            ].map((n, i) => {
              const x = 22 + i * 174;
              return (
                <g key={n.label}>
                  <SketchRect x={x} y={66} width={154} height={74} color={n.color} strokeWidth={1.8} id={`vn-u-${i}`} />
                  <text x={x + 77} y={96} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={n.color}>{n.label}</text>
                  <text x={x + 77} y={120} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>{n.sub}</text>
                  {i < 3 && <path d={`M ${x + 157} 103 L ${x + 171} 103`} stroke={n.color} strokeWidth={2} />}
                </g>
              );
            })}

            <SketchRect x={34} y={176} width={652} height={116} color={t.border} strokeWidth={1.3} id="vn-hub-box" />
            <text x={360} y={204} textAnchor="middle" fontSize={15} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Hub VNet (10.0.0.0/16) connects hybrid sites via Gateway Transit
            </text>
            <text x={58} y={236} fontSize={14} fontFamily={HAND} fill={t.accentSecondary}>• 40 retail stores → VPN Gateway (IPsec over internet)</text>
            <text x={58} y={266} fontSize={14} fontFamily={HAND} fill={t.accentPrimary}>• Head Office (400 staff) → 1 Gbps ExpressRoute (private fiber)</text>

            <text x={360} y={326} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              GatewaySubnet UDRs list exact spoke prefixes (10.10.0.0/16, 10.20.0.0/16) → Firewall IP so return traffic inspects symmetrically.
            </text>
          </g>
        )}

        {view === 'hybrid_bw' && (
          <g>
            <text x={360} y={34} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Max hybrid gateway throughput (Gbps, lesson comparison)
            </text>
            {[
              { label: 'VPN Gw1', gbps: '0.65 Gbps (internet IPsec)', w: 12, color: t.textMuted },
              { label: 'ExpressRoute 1G', gbps: '1 Gbps (private fiber)', w: 20, color: t.accentSecondary },
              { label: 'VPN Gw5', gbps: '10 Gbps (top VPN SKU)', w: 96, color: t.accentPurple },
              { label: 'ExpressRoute 10G', gbps: '10 Gbps (99.95% SLA fiber)', w: 96, color: t.accentPrimary },
              { label: 'ExpressRoute Direct', gbps: '100 Gbps (dedicated ports)', w: 270, color: t.accentWarn },
            ].map((b, idx) => {
              const y = 58 + idx * 48;
              return (
                <g key={b.label}>
                  <text x={174} y={y + 24} textAnchor="end" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>{b.label}</text>
                  <SketchRect x={188} y={y + 4} width={b.w} height={30} color={b.color} strokeWidth={1.8} id={`vn-bw-${idx}`} />
                  <rect x={191} y={y + 7} width={Math.max(b.w - 6, 4)} height={24} fill={b.color} opacity={0.22} rx={3} />
                  <text x={188 + b.w + 12} y={y + 24} fontSize={14} fontWeight={700} fontFamily={HAND} fill={b.color}>{b.gbps}</text>
                </g>
              );
            })}
            <text x={360} y={326} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Use VPN Gateway for fast branch tunnels and ExpressRoute for predictable private fiber latency; pair VPN as failover.
            </text>
          </g>
        )}
      </svg>
    </VisualizationContainer>
  );
}

export default AzureVnetPrivateLinkDiagram;
