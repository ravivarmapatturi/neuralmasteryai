/**
 * Reading papers, computed: (1) the same toy experiment reported as a headline (best seed vs one untuned baseline run) and
 * fairly (5 seeds each, tuned baseline); (2) an ablation table, one component removed at a time, with seed spread.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { at, Frame, Pills, type Box } from './ml1Plot';
import { miscAblation, miscClaim } from './MiscPaperMath';

type View = 'headline' | 'fair';
const CB: Box = { x0: -4.0, y0: -1.7, w: 4.8, h: 3.5, xr: [0, 3], yr: [67, 77] };
function ClaimScene({ v }: { v: View }) {
  const t = useSceneTime();
  const c = miscClaim(), g = seg(t, 0.3, 2.2);
  const groups = v === 'headline'
    ? [{ name: 'method (best seed)', xs: [Math.max(...c.method.xs)], col: '#2563eb' }, { name: 'baseline (1 run)', xs: [c.baseUntuned.xs[0]], col: '#94a3b8' }]
    : [{ name: 'method', xs: c.method.xs, col: '#2563eb' }, { name: 'untuned base', xs: c.baseUntuned.xs, col: '#94a3b8' }, { name: 'tuned base', xs: c.baseTuned.xs, col: '#16a34a' }];
  const gap = v === 'headline' ? c.headline : c.method.mean - c.baseTuned.mean;
  return (
    <group>
      <Frame b={CB} title="benchmark accuracy (%)" />
      {[68, 70, 72, 74, 76].map((y) => <Label key={`cy${y}`} position={[-4.15, at(CB, 0, y)[1], 0]} size={0.11} color="#64748b" anchorX="right">{String(y)}</Label>)}
      {groups.map((gr, i) => {
        const x = 0.5 + i * (v === 'headline' ? 1.5 : 1);
        const m = gr.xs.reduce((a, b) => a + b, 0) / gr.xs.length;
        return (
          <group key={`cg${v}${i}`}>
            {gr.xs.map((y, j) => <mesh key={`cd${j}`} position={at(CB, x + (j - 2) * 0.06 * (gr.xs.length > 1 ? 1 : 0), 67 + (y - 67) * g, 0.06)}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color={gr.col} /></mesh>)}
            {gr.xs.length > 1 && g > 0.95 && <Line points={[at(CB, x - 0.25, m, 0.08), at(CB, x + 0.25, m, 0.08)]} color={gr.col} lineWidth={3} />}
            <Label position={[at(CB, x, 67)[0], -1.95, 0]} size={0.11} color="#334155">{gr.name}</Label>
          </group>
        );
      })}
      <Label position={[2.9, 1.2, 0]} size={0.15} color="#0f172a">{`reported gain: +${gap.toFixed(2)} points`}</Label>
      <Label position={[2.9, 0.7, 0]} size={0.12} color="#475569">{v === 'headline' ? 'best of 5 seeds vs a single untuned run' : 'mean of 5 seeds vs a tuned baseline'}</Label>
      {v === 'fair' && <Label position={[2.9, 0.3, 0]} size={0.12} color="#475569">{`method ${c.method.mean.toFixed(2)} ± ${c.method.sd.toFixed(2)}, tuned base ${c.baseTuned.mean.toFixed(2)} ± ${c.baseTuned.sd.toFixed(2)}`}</Label>}
    </group>
  );
}
export function MiscClaimMovie() {
  const [v, setV] = useState<View>('headline');
  return (
    <Movie3D key={v} duration={3} camera={[0, 0, 10.4]} caption={() => 'Table first: which baseline, how many seeds?'}
      controls={<Pills label="Report" opts={['headline', 'fair'] as View[]} value={v} set={setV} name={(x) => (x === 'headline' ? 'as in the abstract' : 'fair comparison')} />}>
      <ClaimScene v={v} />
    </Movie3D>
  );
}

const AB: Box = { x0: -1.0, y0: -1.8, w: 4.2, h: 3.4, xr: [68, 76], yr: [0, 5] };
function AblationScene() {
  const t = useSceneTime();
  const rows = miscAblation(), full = rows[0].mean;
  return (
    <group>
      <Label position={[1.1, 1.95, 0]} size={0.13} color="#0f172a">mean of 5 seeds, bar = ± 1 sd</Label>
      {rows.map((r, i) => {
        const y = 1.3 - i * 0.7, g = seg(t, 0.3 + i * 0.4, 0.9 + i * 0.4);
        const x1 = at(AB, 68 + (r.mean - 68) * g, 0)[0], x0 = at(AB, 68, 0)[0];
        const drop = full - r.mean;
        return (
          <group key={`ab${i}`}>
            <Label position={[-1.2, y, 0]} size={0.13} color="#0f172a" anchorX="right">{r.name}</Label>
            <mesh position={[(x0 + x1) / 2, y, 0]}><boxGeometry args={[Math.max(0.01, x1 - x0), 0.4, 0.2]} /><meshStandardMaterial color={i === 0 ? '#2563eb' : i === 4 ? '#94a3b8' : drop > 1 ? '#dc2626' : '#f59e0b'} /></mesh>
            {g > 0.95 && <Line points={[[at(AB, r.mean - r.sd, 0)[0], y, 0.15], [at(AB, r.mean + r.sd, 0)[0], y, 0.15]]} color="#0f172a" lineWidth={2} />}
            {g > 0.95 && <Label position={[3.9, y, 0]} size={0.12} color="#334155">{i === 0 ? r.mean.toFixed(2) : `${r.mean.toFixed(2)} (${drop >= 0 ? '−' : '+'}${Math.abs(drop).toFixed(2)})`}</Label>}
          </group>
        );
      })}
      <Label position={[1.1, -2.2, 0]} size={0.12} color="#475569">accuracy axis from 68% to 76%</Label>
      <Label position={[1.1, -2.5, 0]} size={0.12} color="#334155">red = drop beyond the noise (load-bearing) · amber = within noise</Label>
    </group>
  );
}
export function MiscAblationMovie() {
  return (
    <Movie3D duration={3.5} camera={[0, 0, 10.4]} caption={() => 'Remove one piece at a time'}>
      <AblationScene />
    </Movie3D>
  );
}
