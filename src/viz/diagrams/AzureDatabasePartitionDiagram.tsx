import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

const HAND = "'Itim', 'Comic Sans MS', cursive";

type DbView = 'cosmos_hash' | 'latency' | 'sql_flavors';

export function AzureDatabasePartitionDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<DbView>('cosmos_hash');
  const [selectedPart, setSelectedPart] = useState<'a-g' | 'h-n' | 'o-z'>('h-n');

  const width = 720;
  const height = 340;

  return (
    <VisualizationContainer
      title="Azure SQL Flavours, Cosmos DB Partition Routing & Global Latency"
      footer="Azure SQL offers single-DB PaaS, Managed Instance for cross-DB ERPs, and SQL on VM for OS control; Cosmos DB hashes partition keys like /customerId to hit one shard in under 10 ms locally."
    >
      <VisualizationHeader
        eyebrow="Database internals"
        title="Partition hashing, regional latency & SQL options"
        description="Inspect how Cosmos DB routes customerId=k92 directly to Partition H-N, compare transatlantic vs. local writes, or compare Azure SQL deployment options."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginTop: 8, marginBottom: 12 }}>
        <PillSelect
          label="View"
          value={view}
          onChange={(v) => setView(v as DbView)}
          options={[
            { value: 'cosmos_hash', label: 'Cosmos partition routing' },
            { value: 'latency', label: 'NY vs. UK cart write latency' },
            { value: 'sql_flavors', label: 'SQL DB vs. MI vs. VM' },
          ]}
        />
        {view === 'cosmos_hash' && (
          <PillSelect
            label="Sample key"
            value={selectedPart}
            onChange={(v) => setSelectedPart(v as 'a-g' | 'h-n' | 'o-z')}
            options={[
              { value: 'h-n', label: 'customerId = k92' },
              { value: 'a-g', label: 'customerId = a14' },
              { value: 'o-z', label: 'customerId = t88' },
            ]}
          />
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
        aria-label="Azure database diagram illustrating Cosmos DB partition routing, regional latency comparison, and Azure SQL options"
      >
        {view === 'cosmos_hash' && (
          <g>
            <text x={360} y={34} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Direct single-partition read/write via /customerId hash
            </text>

            <SketchRect x={24} y={122} width={166} height={74} color={t.accentSecondary} strokeWidth={2} id="db-api" />
            <text x={107} y={154} textAnchor="middle" fontSize={15} fontWeight={700} fontFamily={HAND} fill={t.accentSecondary}>Carts API</text>
            <text x={107} y={178} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              key = {selectedPart === 'h-n' ? 'k92' : selectedPart === 'a-g' ? 'a14' : 't88'}
            </text>

            <path d="M 194 159 L 246 159" stroke={t.accentSecondary} strokeWidth={2.2} />
            <path d="M 238 154 L 248 159 L 238 164" fill="none" stroke={t.accentSecondary} strokeWidth={2.2} />

            <SketchRect x={252} y={122} width={166} height={74} color={t.accentPurple} strokeWidth={2} id="db-gw" />
            <text x={335} y={154} textAnchor="middle" fontSize={15} fontWeight={700} fontFamily={HAND} fill={t.accentPurple}>Cosmos Router</text>
            <text x={335} y={178} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>Hashes key → shard</text>

            {[
              { id: 'a-g', label: 'Partition A–G', sub: 'Range 1 (a14)', y: 54 },
              { id: 'h-n', label: 'Partition H–N', sub: 'Range 2 (k92)', y: 132 },
              { id: 'o-z', label: 'Partition O–Z', sub: 'Range 3 (t88)', y: 210 },
            ].map((p) => {
              const hit = p.id === selectedPart;
              const color = hit ? t.accentPrimary : t.border;
              return (
                <g key={p.id}>
                  <path d={`M 422 159 L 478 ${p.y + 32}`} stroke={hit ? t.accentPrimary : t.border} strokeWidth={hit ? 2.4 : 1.1} strokeDasharray={hit ? undefined : '4 4'} />
                  <SketchRect x={482} y={p.y} width={214} height={64} color={color} strokeWidth={hit ? 2.2 : 1.1} id={`db-p-${p.id}`} />
                  {hit && <rect x={485} y={p.y + 3} width={208} height={58} fill={t.accentPrimary} opacity={0.14} rx={4} />}
                  <text x={589} y={p.y + 28} textAnchor="middle" fontSize={15} fontWeight={700} fontFamily={HAND} fill={hit ? t.accentPrimary : t.textMuted}>
                    {p.label} {hit ? '✓ HIT' : ''}
                  </text>
                  <text x={589} y={p.y + 50} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
                    {p.sub}
                  </text>
                </g>
              );
            })}

            <text x={360} y={314} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Single-partition reads cost ~1 RU per 1 KB item; cross-partition scans fan out across all shards.
            </text>
          </g>
        )}

        {view === 'latency' && (
          <g>
            <text x={360} y={36} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Cart write round-trip latency: single-region SQL vs. multi-region Cosmos DB
            </text>
            {[
              { label: 'Single UK SQL (from New York)', ms: 145, w: 420, color: t.accentDanger },
              { label: 'Cosmos DB US East (New York)', ms: 9, w: 32, color: t.accentPrimary },
              { label: 'Cosmos DB UK South (London)', ms: 8, w: 28, color: t.accentSecondary },
            ].map((b, idx) => {
              const y = 76 + idx * 72;
              return (
                <g key={b.label}>
                  <text x={246} y={y + 26} textAnchor="end" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
                    {b.label}
                  </text>
                  <SketchRect x={260} y={y + 4} width={b.w} height={36} color={b.color} strokeWidth={1.8} id={`db-l-${idx}`} />
                  <rect x={263} y={y + 7} width={Math.max(b.w - 6, 4)} height={30} fill={b.color} opacity={0.22} rx={3} />
                  <text x={260 + b.w + 12} y={y + 27} fontSize={16} fontWeight={700} fontFamily={HAND} fill={b.color}>
                    {b.ms} ms
                  </text>
                </g>
              );
            })}
            <text x={360} y={316} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Multi-region writes drop New York cart latency from 145 ms to 9 ms (16× lower) while Change Feed syncs search.
            </text>
          </g>
        )}

        {view === 'sql_flavors' && (
          <g>
            <text x={360} y={36} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Three ways to run SQL Server on Azure
            </text>
            {['Deployment option', 'OS patching', 'Cross-DB joins', 'OS / RDP', 'Best fit'].map((h, i) => {
              const xs = [24, 210, 326, 444, 536];
              return <text key={h} x={xs[i] + 8} y={76} fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.accentSecondary}>{h}</text>;
            })}
            {[
              { name: 'Azure SQL Database', os: 'Managed', xdb: 'No', rdp: 'No', fit: 'Modern single-DB apps', color: t.accentPrimary },
              { name: 'SQL Managed Instance', os: 'Managed', xdb: 'Yes', rdp: 'No', fit: 'ERP lift (SQL Agent/CLR)', color: t.accentSecondary },
              { name: 'SQL Server on VM', os: 'You patch', xdb: 'Yes', rdp: 'Yes', fit: 'Legacy OS / host drivers', color: t.accentWarn },
            ].map((r, idx) => {
              const y = 96 + idx * 66;
              const xs = [24, 210, 326, 444, 536];
              return (
                <g key={r.name}>
                  <SketchRect x={20} y={y} width={680} height={52} color={r.color} strokeWidth={1.6} id={`db-f-${idx}`} />
                  <text x={xs[0] + 10} y={y + 32} fontSize={14} fontWeight={700} fontFamily={HAND} fill={r.color}>{r.name}</text>
                  <text x={xs[1] + 8} y={y + 32} fontSize={14} fontFamily={HAND} fill={t.textPrimary}>{r.os}</text>
                  <text x={xs[2] + 8} y={y + 32} fontSize={14} fontFamily={HAND} fill={t.textPrimary}>{r.xdb}</text>
                  <text x={xs[3] + 8} y={y + 32} fontSize={14} fontFamily={HAND} fill={t.textPrimary}>{r.rdp}</text>
                  <text x={xs[4] + 8} y={y + 32} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>{r.fit}</text>
                </g>
              );
            })}
            <text x={360} y={316} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Single Azure SQL DB includes 35-day PITR logs (every 5–10 min), Entra ID token auth, Serverless, and Hyperscale (&gt;100 TB).
            </text>
          </g>
        )}
      </svg>
    </VisualizationContainer>
  );
}

export default AzureDatabasePartitionDiagram;
