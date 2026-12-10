import { useState } from 'react';
import { useVizTokens, FONT_FAMILY } from '../../theme/vizTokens';
import { VisualizationContainer, VisualizationHeader, PillSelect } from '../primitives';
import { SketchRect, SketchArrow } from '../../components/notebook/RoughShape';

type Step = 'symptoms' | 'walkback' | 'scores';

const CAUSES = [
  { label: 'Config v7.3', score: 87 },
  { label: 'Database', score: 8 },
  { label: 'Network', score: 3 },
  { label: 'App release', score: 2 },
];

export default function AiopsRcaDependencyWalkDiagram() {
  const t = useVizTokens();
  const [step, setStep] = useState<Step>('scores');

  return (
    <VisualizationContainer footer="Automated RCA combines the service dependency graph, failure onset order (20:14), and recent change events (20:13 config v7.3 cutting DB pool from 200 to 20). Walking upstream ranks config v7.3 first at 87% confidence.">
      <VisualizationHeader
        title="Walk upstream from symptoms to the change"
        description="Switch from downstream alerts to the dependency walkback and probable-cause confidence ranking."
      />
      <PillSelect<Step>
        label="RCA view"
        value={step}
        onChange={setStep}
        options={[
          { value: 'symptoms', label: '1. Symptoms' },
          { value: 'walkback', label: '2. Trace back' },
          { value: 'scores', label: '3. Ranked causes' },
        ]}
      />
      {step === 'scores' ? (
        <svg
          viewBox="0 0 340 210"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Ranked probable causes: config v7.3 87%, database 8%, network 3%, app release 2%"
        >
          {CAUSES.map((c, i) => {
            const y = 20 + i * 44;
            const w = Math.max(6, Math.round((c.score / 100) * 180));
            const top = i === 0;
            return (
              <g key={c.label}>
                <text x={10} y={y + 20} fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={top ? 700 : 400}>
                  {c.label}
                </text>
                <rect x={115} y={y + 3} width={180} height={24} rx={3} fill={t.surfaceAlt} />
                <rect x={115} y={y + 3} width={w} height={24} rx={3} fill={top ? t.accentPrimary : t.textMuted} />
                <SketchRect x={115} y={y + 3} width={180} height={24} color={top ? t.accentPrimary : t.border} roughness={1.1} strokeWidth={1.4} id={`rca-bar-${i}`} />
                <text x={302} y={y + 20} fill={top ? t.accentPrimary : t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={700}>
                  {c.score}%
                </text>
              </g>
            );
          })}
          <text x={10} y={200} fill={t.textSecondary} fontSize={14} fontFamily={FONT_FAMILY}>
            Pool dropped 200 → 20 at 20:13; errors rose 20:14.
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 340 220"
          width="100%"
          style={{ maxWidth: 620, display: 'block', margin: '0 auto' }}
          role="img"
          aria-label="Dependency chain from Mobile app to Checkout to Payment to Config v7.3"
        >
          {[
            { label: 'Mobile app (20:15)', x: 20, y: 16, warn: true },
            { label: 'Checkout (20:14)', x: 20, y: 66, warn: true },
            { label: 'Payment (20:14)', x: 20, y: 116, warn: true },
            { label: 'Config v7.3 (20:13)', x: 20, y: 166, warn: false },
          ].map((node, i) => {
            const c = i === 3 ? (step === 'walkback' ? t.accentPrimary : t.textMuted) : t.accentDanger;
            return (
              <g key={node.label}>
                <rect x={node.x} y={node.y} width={220} height={34} rx={4} fill={t.surfaceAlt} />
                <SketchRect x={node.x} y={node.y} width={220} height={34} color={c} roughness={1.2} strokeWidth={1.6} id={`rca-node-${i}`} />
                <text x={node.x + 110} y={node.y + 22} textAnchor="middle" fill={t.textPrimary} fontSize={15} fontFamily={FONT_FAMILY} fontWeight={i === 3 && step === 'walkback' ? 700 : 500}>
                  {node.label}
                </text>
                {i < 3 && step === 'walkback' && (
                  <SketchArrow points={[[256, node.y + 18], [256, node.y + 52]]} color={t.accentPrimary} strokeWidth={1.8} id={`rca-arr-${i}`} />
                )}
              </g>
            );
          })}
          {step === 'walkback' && (
            <text x={270} y={108} fill={t.accentPrimary} fontSize={14} fontFamily={FONT_FAMILY} fontWeight={700}>
              Walk up
            </text>
          )}
        </svg>
      )}
      <p role="status">
        {step === 'symptoms'
          ? 'Three downstream services alert together; guessing wastes bridge-call time.'
          : step === 'walkback'
            ? 'Walking upstream along traces finds Payment failed earliest, 1 minute after v7.3.'
            : 'Config v7.3 scores 87% confidence ahead of database (8%), network (3%), and app release (2%).'}
      </p>
    </VisualizationContainer>
  );
}
