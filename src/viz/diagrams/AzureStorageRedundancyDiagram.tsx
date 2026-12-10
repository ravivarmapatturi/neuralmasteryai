import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

const HAND = "'Itim', 'Comic Sans MS', cursive";

type StorageView = 'redundancy' | 'lifecycle' | 'iops' | 'hns';

export function AzureStorageRedundancyDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<StorageView>('redundancy');

  const width = 720;
  const height = 350;

  return (
    <VisualizationContainer
      title="Azure Storage Redundancy, Lifecycle Tiers, IOPS & Hierarchical Namespace"
      footer="Blob Storage replicates across zones or paired regions, slides aging files from Hot to Archive, Managed Disks scale up to 160k+ IOPS with three sync replicas, and ADLS Gen2 HNS makes directory renames O(1)."
    >
      <VisualizationHeader
        eyebrow="Storage mechanics"
        title="Durability, tiering, IOPS and real folders"
        description="Switch views to inspect LRS/ZRS/GRS replica placement, Blob lifecycle days, disk/file IOPS limits, and ADLS Gen2 HNS."
      />

      <div style={{ marginTop: 8, marginBottom: 12 }}>
        <PillSelect
          label="Storage view"
          value={view}
          onChange={(v) => setView(v as StorageView)}
          options={[
            { value: 'redundancy', label: 'LRS vs. ZRS vs. GRS copies' },
            { value: 'lifecycle', label: 'Blob lifecycle timeline' },
            { value: 'iops', label: 'Disk & Azure Files max IOPS' },
            { value: 'hns', label: 'Flat Blob vs. ADLS Gen2 HNS' },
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
        aria-label="Azure storage diagram showing LRS ZRS GRS replication, Blob lifecycle tiers, Managed Disk and Azure Files IOPS, and ADLS Gen2 Hierarchical Namespace"
      >
        {view === 'redundancy' && (
          <g>
            <text x={360} y={34} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Where Azure places your synchronous and geo-paired replicas
            </text>
            {['Zone 1', 'Zone 2', 'Zone 3', 'Paired Region'].map((col, c) => (
              <text key={col} x={210 + c * 126} y={70} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.accentSecondary}>
                {col}
              </text>
            ))}
            {[
              { name: 'LRS (3 copies)', cells: ['3x sync', '—', '—', '—'], color: t.textPrimary },
              { name: 'ZRS (3 copies)', cells: ['1x sync', '1x sync', '1x sync', '—'], color: t.accentPrimary },
              { name: 'GRS (6 copies)', cells: ['3x sync', '—', '—', '3x async'], color: t.accentPurple },
            ].map((row, r) => {
              const y = 88 + r * 68;
              return (
                <g key={row.name}>
                  <text x={136} y={y + 30} textAnchor="end" fontSize={14} fontWeight={700} fontFamily={HAND} fill={row.color}>
                    {row.name}
                  </text>
                  {row.cells.map((val, c) => {
                    const cx = 156 + c * 126;
                    const active = val !== '—';
                    return (
                      <g key={c}>
                        <SketchRect x={cx} y={y} width={108} height={48} color={active ? row.color : t.border} strokeWidth={active ? 1.8 : 1} id={`st-r-${r}-${c}`} />
                        {active && <rect x={cx + 3} y={y + 3} width={102} height={42} fill={row.color} opacity={0.14} rx={3} />}
                        <text x={cx + 54} y={y + 30} textAnchor="middle" fontSize={14} fontWeight={active ? 700 : 400} fontFamily={HAND} fill={active ? row.color : t.textMuted}>
                          {val}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
            <text x={360} y={326} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              ZRS survives an entire zone loss without downtime; GRS adds 3 copies hundreds of miles away in a paired region.
            </text>
          </g>
        )}

        {view === 'lifecycle' && (
          <g>
            <text x={360} y={36} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Contoso PDF receipt lifecycle: automated tiering and 7-year cleanup
            </text>
            {[
              { day: 'Day 0', tier: 'Hot', note: 'Instant reads', color: t.accentPrimary },
              { day: 'Day 30', tier: 'Cool', note: '30d min hold', color: t.accentSecondary },
              { day: 'Day 90', tier: 'Cold', note: '90d min hold', color: t.accentPurple },
              { day: 'Day 180', tier: 'Archive', note: 'Hours rehydrate', color: t.accentWarn },
              { day: 'Year 7', tier: 'Delete', note: 'Tax expiry', color: t.accentDanger },
            ].map((s, idx) => {
              const x = 22 + idx * 138;
              const y = 94;
              return (
                <g key={s.day}>
                  <SketchRect x={x} y={y} width={120} height={116} color={s.color} strokeWidth={1.8} id={`st-l-${idx}`} />
                  <rect x={x + 3} y={y + 3} width={114} height={110} fill={s.color} opacity={0.1} rx={4} />
                  <text x={x + 60} y={y + 28} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={s.color}>{s.day}</text>
                  <text x={x + 60} y={y + 62} textAnchor="middle" fontSize={17} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>{s.tier}</text>
                  <text x={x + 60} y={y + 92} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>{s.note}</text>
                  {idx < 4 && (
                    <path d={`M ${x + 123} ${y + 58} L ${x + 135} ${y + 58}`} stroke={t.textMuted} strokeWidth={2} />
                  )}
                </g>
              );
            })}
            <SketchRect x={40} y={248} width={640} height={54} color={t.border} strokeWidth={1.2} id="st-l-note" />
            <text x={360} y={280} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              14-day Soft Delete and Blob Versioning guard against accidental overwrites while lifecycle rules cut storage bills.
            </text>
          </g>
        )}

        {view === 'iops' && (
          <g>
            <text x={360} y={32} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Max IOPS by Managed Disk and Azure Files tier (from lesson benchmarks)
            </text>
            {[
              { label: 'Disk: Std HDD', val: '2,000 IOPS', w: 12, color: t.textMuted },
              { label: 'Disk: Std SSD', val: '6,000 IOPS', w: 20, color: t.textSecondary },
              { label: 'Files: Large Std', val: '10,000 IOPS', w: 30, color: t.accentSecondary },
              { label: 'Disk: Prem SSD v1', val: '20,000 IOPS', w: 54, color: t.accentSecondary },
              { label: 'Disk: Prem SSD v2', val: '80,000 IOPS (live)', w: 170, color: t.accentPrimary },
              { label: 'Files: Premium SSD', val: '100,000 IOPS', w: 210, color: t.accentPurple },
              { label: 'Disk: Ultra Disk', val: '160,000 IOPS (400k max)', w: 290, color: t.accentWarn },
            ].map((b, idx) => {
              const y = 52 + idx * 38;
              return (
                <g key={b.label}>
                  <text x={164} y={y + 22} textAnchor="end" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
                    {b.label}
                  </text>
                  <SketchRect x={176} y={y + 4} width={b.w} height={24} color={b.color} strokeWidth={1.6} id={`st-i-${idx}`} />
                  <rect x={178} y={y + 6} width={Math.max(b.w - 4, 4)} height={20} fill={b.color} opacity={0.22} rx={2} />
                  <text x={176 + b.w + 10} y={y + 21} fontSize={14} fontWeight={700} fontFamily={HAND} fill={b.color}>
                    {b.val}
                  </text>
                </g>
              );
            })}
            <text x={360} y={334} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Premium SSD v2 and Ultra Disk tune capacity, IOPS, and MB/s independently without VM reboots.
            </text>
          </g>
        )}

        {view === 'hns' && (
          <g>
            <text x={360} y={34} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Why Spark jobs require Hierarchical Namespace (HNS) on ADLS Gen2
            </text>
            <SketchRect x={26} y={56} width={316} height={232} color={t.accentWarn} strokeWidth={1.8} id="st-flat" />
            <text x={184} y={84} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.accentWarn}>
              Flat Blob Storage
            </text>
            <text x={44} y={118} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• &quot;/silver/part-001&quot; is just a string name</text>
            <text x={44} y={148} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Rename folder of 100,000 files:</text>
            <text x={58} y={176} fontSize={15} fontWeight={700} fontFamily={HAND} fill={t.accentWarn}>copies + deletes 100k objects O(N)</text>
            <text x={44} y={210} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Container-level RBAC / SAS only</text>
            <text x={44} y={240} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Slow directory listings in Spark</text>

            <SketchRect x={378} y={56} width={316} height={232} color={t.accentPrimary} strokeWidth={1.8} id="st-hns" />
            <text x={536} y={84} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.accentPrimary}>
              ADLS Gen2 (HNS Enabled)
            </text>
            <text x={396} y={118} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Real directory tree metadata</text>
            <text x={396} y={148} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Rename folder of 100,000 files:</text>
            <text x={410} y={176} fontSize={15} fontWeight={700} fontFamily={HAND} fill={t.accentPrimary}>1 atomic metadata op O(1)</text>
            <text x={396} y={210} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Per-folder POSIX ACLs + RBAC</text>
            <text x={396} y={240} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Zero-copy ABFS driver for Databricks</text>

            <text x={360} y={326} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Medallion zones (/bronze → /silver → /gold) keep raw files untouched while engines query curated Parquet.
            </text>
          </g>
        )}
      </svg>
    </VisualizationContainer>
  );
}

export default AzureStorageRedundancyDiagram;
