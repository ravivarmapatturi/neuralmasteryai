import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect } from '../../components/notebook/RoughShape';

type PatternView = 'bff' | 'step0' | 'step2' | 'step4';

export default function BffStranglerMigrationDiagram() {
  const t = useVizTokens();
  const [view, setView] = useState<PatternView>('bff');

  const routeMap: Record<'step0' | 'step2' | 'step4', { migrated: number; items: { route: string; target: string; isNew: boolean }[] }> = {
    step0: {
      migrated: 0,
      items: [
        { route: '/products', target: 'ShopLegacy', isNew: false },
        { route: '/orders', target: 'ShopLegacy', isNew: false },
        { route: '/returns', target: 'ShopLegacy', isNew: false },
        { route: '/invoices', target: 'ShopLegacy', isNew: false },
      ],
    },
    step2: {
      migrated: 2,
      items: [
        { route: '/products', target: 'Catalog svc', isNew: true },
        { route: '/orders', target: 'Orders svc', isNew: true },
        { route: '/returns', target: 'ShopLegacy', isNew: false },
        { route: '/invoices', target: 'ShopLegacy', isNew: false },
      ],
    },
    step4: {
      migrated: 4,
      items: [
        { route: '/products', target: 'Catalog svc', isNew: true },
        { route: '/orders', target: 'Orders svc', isNew: true },
        { route: '/returns', target: 'Billing svc', isNew: true },
        { route: '/invoices', target: 'Billing svc', isNew: true },
      ],
    },
  };

  return (
    <VisualizationContainer footer="A mobile BFF trims 5 generic API calls (180 KB, 4s) into 1 screen-ready response (6 KB). In parallel, the Strangler Fig router shifts /products, /orders, /returns, and /invoices off ShopLegacy one reversible route at a time.">
      <VisualizationHeader
        title="Tailored client edges and route-by-route migration"
        description="Compare generic mobile over-fetching against an iOS BFF, then step the Strangler Fig router from 0/4 to 4/4 migrated routes."
      />
      <PillSelect<PatternView>
        label="Pattern view"
        value={view}
        onChange={setView}
        options={[
          { value: 'bff', label: 'BFF payload (180 -> 6 KB)' },
          { value: 'step0', label: 'Strangler 0/4' },
          { value: 'step2', label: 'Strangler 2/4' },
          { value: 'step4', label: 'Strangler 4/4' },
        ]}
      />
      {view === 'bff' ? (
        <svg
          viewBox="0 0 340 190"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Generic APIs download 180 KB in 5 calls vs iOS BFF returning 6 KB in 1 call"
        >
          {[
            { label: 'Generic APIs (5 calls): 180 KB', kb: 180, color: t.accentDanger },
            { label: 'iOS BFF (1 call): 6 KB', kb: 6, color: t.accentPrimary },
          ].map((row, i) => {
            const y = 24 + i * 66;
            const w = Math.max(10, Math.round((row.kb / 180) * 308));
            return (
              <g key={row.label}>
                <text x={14} y={y + 4} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={600}>
                  {row.label}
                </text>
                <rect x={14} y={y + 14} width={308} height={24} rx={3} fill={t.surfaceAlt} />
                <rect x={14} y={y + 14} width={w} height={24} rx={3} fill={row.color} />
                <SketchRect x={14} y={y + 14} width={308} height={24} color={t.border} roughness={1.1} strokeWidth={1.3} id={`bff-bar-${i}`} />
              </g>
            );
          })}
          <text x={14} y={172} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            96.7% smaller payload (cuts 4s mobile load)
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 340 210"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`Strangler Fig routing: ${routeMap[view].migrated} of 4 routes moved off ShopLegacy`}
        >
          {routeMap[view].items.map((item, i) => {
            const y = 14 + i * 42;
            const color = item.isNew ? t.accentPrimary : t.accentWarn;
            return (
              <g key={item.route}>
                <rect x={14} y={y} width={115} height={30} rx={4} fill={t.surfaceAlt} />
                <SketchRect x={14} y={y} width={115} height={30} color={t.border} roughness={1.1} strokeWidth={1.3} id={`str-r-${i}`} />
                <text x={71} y={y + 20} textAnchor="middle" fill={t.textPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={600}>
                  {item.route}
                </text>
                <rect x={150} y={y} width={174} height={30} rx={4} fill={t.surfaceAlt} />
                <SketchRect x={150} y={y} width={174} height={30} color={color} roughness={1.1} strokeWidth={1.5} id={`str-t-${view}-${i}`} />
                <text x={237} y={y + 20} textAnchor="middle" fill={color} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {item.target}
                </text>
              </g>
            );
          })}
          <text x={14} y={196} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            {routeMap[view].migrated === 4
              ? 'All 4 routes migrated; ShopLegacy receives 0 traffic and shuts down.'
              : `Moved ${routeMap[view].migrated} of 4 routes; rollback stays 1 router rule away.`}
          </text>
        </svg>
      )}
      <p role="status">
        {view === 'bff'
          ? 'iOS BFF turns 5 API calls (180 KB) into 1 internal fan-out returning 6 KB.'
          : `${routeMap[view].migrated} of 4 routes served by new services; ShopLegacy serves ${4 - routeMap[view].migrated}.`}
      </p>
    </VisualizationContainer>
  );
}
