/**
 * Elastic net vs lasso vs ridge on 60 samples where x2 = x1 + small noise (correlation ≈ 0.996), y = 2·x1 + 2·x2 + noise,
 * plus two pure-noise features. All three are fitted by the same real coordinate-descent loop at λ = 0.3.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { EN_FITS, EN_LAM } from './ml1Math';
import { Bar3, Dots, f2, Frame, Pills, Poly, type Box } from './ml1Plot';

const COL = ['#ea580c', '#f59e0b', '#64748b', '#94a3b8'];
function WeightsScene({ m }: { m: number }) {
  const t = useSceneTime();
  const F = EN_FITS[m];
  const k = Math.min(F.hist.length - 1, Math.floor(seg(t, 0.3, 4) ** 2 * 40));
  const w = F.hist[k];
  return (
    <group>
      {w.map((v, j) => <Bar3 key={`b${j}`} x={-3.3 + j * 1.25} y0={-1.3} h={v * 0.9} w={0.7} color={COL[j]} top={f2(v)} bottom={j < 2 ? `x${j + 1} (true 2)` : `x${j + 1} (noise)`} />)}
      <Label position={[-1.4, 2.2, 0]} size={0.15} color="#334155">{F.name}</Label>
      <Label position={[-1.4, 1.85, 0]} size={0.12} color="#475569">{`coordinate-descent sweep ${k}, λ = ${EN_LAM}`}</Label>
      <Label position={[-1.4, 1.5, 0]} size={0.12} color="#475569">{`x1 + x2 weights sum to ${f2(w[0] + w[1])}`}</Label>
    </group>
  );
}
function PathScene({ m }: { m: number }) {
  const t = useSceneTime();
  const F = EN_FITS[m];
  const k = Math.min(40, Math.max(2, Math.floor(seg(t, 0.3, 4) * 40)));
  const b: Box = { x0: 1.6, y0: -2.0, w: 2.8, h: 2.8, xr: [0, 3], yr: [0, 3] };
  const path = F.hist.slice(0, k).map((w) => [w[0], w[1]] as [number, number]);
  return (
    <group>
      <Frame b={b} title="(w1, w2) during the sweeps" xl="w1" yl="w2" />
      <Poly b={b} xy={[[0, 0], [3, 3]]} color="#cbd5e1" width={1} />
      <Poly b={b} xy={path} color="#ea580c" width={2.4} />
      <Dots b={b} pts={[{ x: path.at(-1)![0], y: path.at(-1)![1] }]} r={0.08} colorOf={() => '#111827'} />
    </group>
  );
}
export function ElasticMovie({ start = 0 }: { start?: number }) {
  const [m, setM] = useState(start);
  return (
    <Movie3D key={m} duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Two near-identical features that both matter: lasso favours one, the L2 term makes them share'}
      controls={<Pills label="Method" opts={[0, 1, 2] as number[]} value={m} set={setM} name={(i) => EN_FITS[i].name} />}>
      <group position={[-0.6, 0, 0]}><WeightsScene m={m} /></group>
      <PathScene m={m} />
    </Movie3D>
  );
}
