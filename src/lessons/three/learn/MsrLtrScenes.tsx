/**
 * Learning to rank, trained for real: (1) a linear scorer trained pointwise, pairwise (RankNet) and with LambdaRank weights on
 * 60 queries, test NDCG@5 per epoch and the learned weights; (2) |ΔNDCG@5| for swapping each adjacent pair in one ranked list.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { MSR_DEMO, MSR_LTR, type MsrLtrKind } from './MsrLtrMath';
import { Frame, Pills, Poly, type Box } from './ml1Plot';

const NAME: Record<MsrLtrKind, string> = { point: 'pointwise MSE', pair: 'RankNet (pairwise)', lambda: 'LambdaRank' };
const COL: Record<MsrLtrKind, string> = { point: '#ea580c', pair: '#2563eb', lambda: '#16a34a' };
const TB: Box = { x0: -4.4, y0: -1.9, w: 5.0, h: 3.7, xr: [0, 120], yr: [0.9, 1.0] };
function TrainScene({ k }: { k: MsrLtrKind }) {
  const t = useSceneTime();
  const e = Math.max(1, Math.round(seg(t, 0.3, 5.5) * 120)), h = MSR_LTR[k][e];
  return (
    <group>
      <Frame b={TB} title="test NDCG@5 (60 held-out queries)" xl="epoch" />
      {(Object.keys(NAME) as MsrLtrKind[]).map((q) => (
        <Poly key={`c${q}`} b={TB} xy={MSR_LTR[q].slice(0, e + 1).map((x, i) => [i, x.test])} color={COL[q]} width={q === k ? 3.2 : 1.2} z={q === k ? 0.08 : 0.04} />
      ))}
      <Label position={[3.0, 1.7, 0]} size={0.15} color={COL[k]}>{NAME[k]}</Label>
      <Label position={[3.0, 1.25, 0]} size={0.13} color="#334155">{`epoch ${e}: test NDCG@5 ${h.test.toFixed(3)}`}</Label>
      <Label position={[3.0, 0.85, 0]} size={0.13} color="#334155">{`weights: x₁ ${h.w[0].toFixed(2)}, x₂ ${h.w[1].toFixed(2)}`}</Label>
      <Label position={[3.0, 0.3, 0]} size={0.12} color="#475569">x₁ decides order within a query</Label>
      <Label position={[3.0, 0.0, 0]} size={0.12} color="#475569">x₂ = noisy query-level offset:</Label>
      <Label position={[3.0, -0.3, 0]} size={0.12} color="#475569">predicts grades, not the order</Label>
    </group>
  );
}
export function MsrLtrTrainMovie({ start = 'point' as MsrLtrKind }) {
  const [k, setK] = useState<MsrLtrKind>(start);
  return (
    <Movie3D key={k} duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Same model, same data, three losses: only the pairwise ones ignore the query offset'}
      controls={<Pills label="Loss" opts={['point', 'pair', 'lambda'] as MsrLtrKind[]} value={k} set={setK} name={(v) => NAME[v]} />}>
      <TrainScene k={k} />
    </Movie3D>
  );
}

const GC = ['#e2e8f0', '#bfdbfe', '#60a5fa', '#1d4ed8'];
const SB: Box = { x0: 0.2, y0: -1.9, w: 4.2, h: 3.4, xr: [0, 7], yr: [0, 0.06] };
function SwapScene() {
  const t = useSceneTime();
  const g = seg(t, 0.5, 3), D = MSR_DEMO;
  return (
    <group>
      {D.grades.map((gr, i) => (
        <group key={`dl${i}`} position={[-3.0, 1.6 - i * 0.48, 0]}>
          <mesh><boxGeometry args={[1.8, 0.38, 0.12]} /><meshStandardMaterial color={GC[gr]} /></mesh>
          <Label position={[0, 0, 0.1]} size={0.13} color={gr === 3 ? '#ffffff' : '#0f172a'}>{`#${i + 1}  grade ${gr}`}</Label>
        </group>
      ))}
      <Label position={[-1.6, -2.35, 0]} size={0.12} color="#475569">dashed line: NDCG@5 cutoff</Label>
      <mesh position={[-3.0, 1.6 - 4.5 * 0.48, 0]}><boxGeometry args={[2.2, 0.02, 0.02]} /><meshStandardMaterial color="#ef4444" /></mesh>
      <MsrBars b={SB} vals={D.swaps.map((v) => v * g)} colors="#16a34a" labels={D.swaps.map((_, i) => `${i + 1}↔${i + 2}`)} tops={D.swaps.map((v) => v.toFixed(3))} title="|ΔNDCG@5| if this pair swaps" />
    </group>
  );
}
export function MsrSwapMovie() {
  return (
    <Movie3D duration={3.5} camera={[0, 0.2, 9.6]} caption={() => "LambdaRank weights each pair's gradient by how much swapping it would change NDCG"}>
      <SwapScene />
    </Movie3D>
  );
}
