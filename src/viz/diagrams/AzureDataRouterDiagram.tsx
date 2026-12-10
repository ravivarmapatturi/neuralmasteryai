import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

const HAND = "'Itim', 'Comic Sans MS', cursive";

type ViewMode = 'stores' | 'latency' | 'tiers' | 'partition';

const STORES = [
  { key: 'Cosmos DB', job: 'Chat threads & agent memory', detail: 'Reads last 20 msgs in a few ms by thread_id', colorKey: 'accentSecondary' as const },
  { key: 'Blob Storage', job: 'Original source PDFs & images', detail: 'Cheap object store; indexers read & citations link back', colorKey: 'accentPrimary' as const },
  { key: 'AI Search', job: 'Chunks + vectors (retrieval copy)', detail: 'Combines keyword, vector, filter & semantic rank', colorKey: 'accentPurple' as const },
  { key: 'SQL / Postgres', job: 'Products, prices & orders', detail: 'ACID tables + pgvector for price + similarity filters', colorKey: 'accentWarn' as const },
  { key: 'Redis', job: 'Semantic cache & sessions', detail: 'In-memory <1 ms sessions; 97% similar hits skip LLM', colorKey: 'accentDanger' as const },
];

export function AzureDataRouterDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<ViewMode>('stores');
  const [selectedStore, setSelectedStore] = useState<number>(0);

  const width = 720;
  const height = 350;

  return (
    <VisualizationContainer
      title="Azure Data Stores for AI Applications"
      footer="Each AI workload data type fits one Azure store best: Cosmos DB for chat history, Blob for source files, AI Search for indexed chunks, SQL/PostgreSQL for structured transactions, and Redis for semantic caching."
    >
      <VisualizationHeader
        eyebrow="Choose the store"
        title="One job per Azure data store"
        description="Switch views to compare store roles, cache vs. model latency, rough Blob tier costs, and Cosmos partition spreading."
      />

      <div style={{ marginTop: 8, marginBottom: 12 }}>
        <PillSelect
          label="View"
          value={view}
          onChange={(v) => setView(v as ViewMode)}
          options={[
            { value: 'stores', label: '5 AI data stores' },
            { value: 'latency', label: 'Cache hit vs. model call' },
            { value: 'tiers', label: 'Rough storage $/GB-mo' },
            { value: 'partition', label: 'Cosmos partition keys' },
          ]}
        />
      </div>

      {view === 'stores' && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          {STORES.map((s, idx) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setSelectedStore(idx)}
              style={{
                padding: '5px 12px',
                borderRadius: '255px 15px 225px 15px/15px 225px 15px 255px',
                border: `1.5px solid ${selectedStore === idx ? t[s.colorKey] : t.border}`,
                background: selectedStore === idx ? t.surfaceAlt : t.surface,
                color: selectedStore === idx ? t[s.colorKey] : t.textPrimary,
                fontFamily: HAND,
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {s.key}
            </button>
          ))}
        </div>
      )}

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
        aria-label="Diagram comparing Azure data stores, semantic cache latency, rough GB-month cost tiers, and Cosmos DB partition keys"
      >
        {view === 'stores' && (
          <g>
            <text x={360} y={32} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Support assistant workload routed by data shape
            </text>
            {STORES.map((s, i) => {
              const y = 52 + i * 56;
              const active = selectedStore === i;
              const color = t[s.colorKey];
              return (
                <g key={s.key}>
                  <SketchRect x={24} y={y} width={170} height={44} color={active ? color : t.border} strokeWidth={active ? 2.2 : 1.2} id={`adr-s-${i}`} />
                  {active && <rect x={27} y={y + 3} width={164} height={38} fill={color} opacity={0.12} rx={4} />}
                  <text x={109} y={y + 27} textAnchor="middle" fontSize={15} fontWeight={700} fontFamily={HAND} fill={active ? color : t.textPrimary}>
                    {s.key}
                  </text>
                  <path d={`M 200 ${y + 22} L 236 ${y + 22}`} stroke={active ? color : t.border} strokeWidth={2} />
                  <path d={`M 230 ${y + 17} L 238 ${y + 22} L 230 ${y + 27}`} fill="none" stroke={active ? color : t.border} strokeWidth={2} />
                  <SketchRect x={244} y={y} width={452} height={44} color={active ? color : t.border} strokeWidth={active ? 2 : 1.1} id={`adr-d-${i}`} />
                  <text x={260} y={y + 20} fontSize={14} fontWeight={700} fontFamily={HAND} fill={active ? color : t.textPrimary}>
                    {s.job}
                  </text>
                  <text x={260} y={y + 38} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
                    {s.detail}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {view === 'latency' && (
          <g>
            <text x={360} y={36} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Time to answer: full LLM call vs. Redis semantic cache hit (ms)
            </text>
            {[
              { label: 'Full model call', ms: 1800, color: t.accentWarn, w: 460 },
              { label: 'Redis semantic cache hit (97% match)', ms: 2, color: t.accentPrimary, w: 14 },
            ].map((row, idx) => {
              const y = 85 + idx * 105;
              return (
                <g key={row.label}>
                  <text x={40} y={y} fontSize={15} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
                    {row.label}
                  </text>
                  <SketchRect x={40} y={y + 14} width={row.w} height={44} color={row.color} strokeWidth={2} id={`adr-lat-${idx}`} />
                  <rect x={43} y={y + 17} width={Math.max(row.w - 6, 8)} height={38} fill={row.color} opacity={0.22} rx={3} />
                  <text x={40 + row.w + 14} y={y + 42} fontSize={16} fontWeight={700} fontFamily={HAND} fill={row.color}>
                    {row.ms} ms
                  </text>
                </g>
              );
            })}
            <SketchRect x={40} y={282} width={640} height={46} color={t.border} strokeWidth={1.2} id="adr-lat-note" />
            <text x={360} y={310} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              900× faster response when a repeat question matches a cached answer vector in Redis.
            </text>
          </g>
        )}

        {view === 'tiers' && (
          <g>
            <text x={360} y={36} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Rough storage cost per GB-month (illustrative USD scale from lesson)
            </text>
            {[
              { label: 'Premium SSD', val: '$0.150', w: 440, color: t.accentDanger },
              { label: 'Hot Blob', val: '$0.020', w: 120, color: t.accentSecondary },
              { label: 'Cool Blob', val: '$0.010', w: 72, color: t.accentPurple },
              { label: 'Archive Blob', val: '$0.002', w: 28, color: t.accentPrimary },
            ].map((bar, idx) => {
              const y = 66 + idx * 62;
              return (
                <g key={bar.label}>
                  <text x={150} y={y + 26} textAnchor="end" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
                    {bar.label}
                  </text>
                  <SketchRect x={166} y={y + 4} width={bar.w} height={34} color={bar.color} strokeWidth={1.8} id={`adr-tier-${idx}`} />
                  <rect x={169} y={y + 7} width={Math.max(bar.w - 6, 6)} height={28} fill={bar.color} opacity={0.2} rx={3} />
                  <text x={166 + bar.w + 14} y={y + 26} fontSize={15} fontWeight={700} fontFamily={HAND} fill={bar.color}>
                    {bar.val} / GB-mo
                  </text>
                </g>
              );
            })}
            <text x={360} y={330} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Move rarely read PDFs from Hot ($0.02) to Cool ($0.01) or Archive ($0.002); keep Premium SSD for VM OS/DB disks.
            </text>
          </g>
        )}

        {view === 'partition' && (
          <g>
            <text x={360} y={34} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Cosmos DB partition key decides whether load spreads or stalls
            </text>
            <SketchRect x={28} y={56} width={316} height={240} color={t.accentDanger} strokeWidth={1.8} id="adr-bad-part" />
            <text x={186} y={84} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.accentDanger}>
              Bad key: /country
            </text>
            <text x={48} y={118} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• India receives 70% of traffic</text>
            <text x={48} y={146} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• One hot physical partition</text>
            <text x={48} y={174} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Other shards sit nearly idle</text>
            <text x={48} y={202} fontSize={14} fontFamily={HAND} fill={t.accentDanger} fontWeight={700}>• 429 throttling at peak load</text>
            <SketchRect x={62} y={228} width={248} height={44} color={t.accentDanger} strokeWidth={1.5} id="adr-bad-bar" />
            <rect x={65} y={231} width={174} height={38} fill={t.accentDanger} opacity={0.28} rx={3} />
            <text x={186} y={255} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily={HAND} fill={t.textPrimary}>
              Partition 1: 70% load
            </text>

            <SketchRect x={376} y={56} width={316} height={240} color={t.accentPrimary} strokeWidth={1.8} id="adr-good-part" />
            <text x={534} y={84} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily={HAND} fill={t.accentPrimary}>
              Good key: /thread_id
            </text>
            <text x={396} y={118} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Millions of distinct chat threads</text>
            <text x={396} y={146} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• Writes spread evenly by hash</text>
            <text x={396} y={174} fontSize={14} fontFamily={HAND} fill={t.textSecondary}>• One thread stays in 1 partition</text>
            <text x={396} y={202} fontSize={14} fontFamily={HAND} fill={t.accentPrimary} fontWeight={700}>• Single-digit ms history reads</text>
            <SketchRect x={410} y={228} width={76} height={44} color={t.accentPrimary} strokeWidth={1.5} id="adr-g1" />
            <SketchRect x={496} y={228} width={76} height={44} color={t.accentPrimary} strokeWidth={1.5} id="adr-g2" />
            <SketchRect x={582} y={228} width={76} height={44} color={t.accentPrimary} strokeWidth={1.5} id="adr-g3" />
            <text x={448} y={255} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.accentPrimary} fontWeight={700}>~33%</text>
            <text x={534} y={255} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.accentPrimary} fontWeight={700}>~33%</text>
            <text x={620} y={255} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.accentPrimary} fontWeight={700}>~33%</text>

            <text x={360} y={328} textAnchor="middle" fontSize={14} fontFamily={HAND} fill={t.textSecondary}>
              Pick a high-cardinality partition key that matches how your agent queries conversations.
            </text>
          </g>
        )}
      </svg>
    </VisualizationContainer>
  );
}

export default AzureDataRouterDiagram;
