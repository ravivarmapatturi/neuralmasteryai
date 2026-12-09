/** Learning-to-rank companion: DCG contributions of real orderings, and pointwise / pairwise / LambdaRank training curves. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Bar, Frame, Pills, Poly, Seg, Title } from './ml2Plot';
import { DOCS, GRADES, ndcg, ORDERS, RANDOM_NDCG, RESULTS } from './ltrMath';

const GC = ['#cbd5e1', '#93c5fd', '#3b82f6', '#1e3a8a'];
type Ord = keyof typeof ORDERS;

function DcgScene({ o }: { o: Ord }) {
  const order = ORDERS[o];
  const rels = order.map((i) => GRADES[i]);
  return (
    <group>
      {order.map((d, p) => {
        const g = GRADES[d], gain = 2 ** g - 1, disc = 1 / Math.log2(p + 2), c = gain * disc;
        return (
          <group key={`r${p}`} position={[-3.6 + p * 1.45, 0, 0]}>
            <mesh position={[0, 1.45, 0]}><boxGeometry args={[0.9, 0.55, 0.15]} /><meshStandardMaterial color={GC[g]} /></mesh>
            <Label position={[0, 1.45, 0.1]} size={0.15} color={g >= 2 ? '#ffffff' : '#0f172a'}>{`${DOCS[d]} (rel ${g})`}</Label>
            <Label position={[0, 0.95, 0]} size={0.12} color="#475569">{`rank ${p + 1}`}</Label>
            <Bar x={0} y0={-1.7} h={c * 0.3} w={0.6} color="#16a34a" top={c.toFixed(2)} label={`${gain} × ${disc.toFixed(2)}`} />
          </group>
        );
      })}
      <Title y={2.2}>{`${o}: NDCG = ${ndcg(rels).toFixed(3)}, NDCG@3 = ${ndcg(rels, 3).toFixed(3)}`}</Title>
      <Label position={[0, -2.45, 0]} size={0.12} color="#475569">bar = gain (2^rel − 1) × discount 1/log₂(rank + 1); DCG is their sum, NDCG divides by the ideal</Label>
    </group>
  );
}
export function DcgMovie() {
  const [o, setO] = useState<Ord>('swap top two');
  return (
    <Movie3D key={o} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Mistakes at the top cost far more than mistakes lower down'}
      controls={<Pills value={o} options={Object.keys(ORDERS) as Ord[]} set={setO} label="Ordering" />}>
      <DcgScene o={o} />
    </Movie3D>
  );
}

const MC = ['#94a3b8', '#2563eb', '#ea580c'];
function TrainScene() {
  const t = useSceneTime();
  const n = RESULTS[0].curve.length;
  const k = Math.max(2, Math.floor(seg(t, 0.2, 4) * n));
  const x0 = -3.8, y0 = -1.7, W = 6.0, H = 3.4, lo = 0.3;
  const pt = (i: number, v: number): [number, number, number] => [x0 + (i / (n - 1)) * W, y0 + ((v - lo) / (1 - lo)) * H, 0];
  return (
    <group>
      <Frame x0={x0} y0={y0} w={W} h={H} xl="training epoch (linear scorer, 40 train queries)" yl="test NDCG@5 (20 queries)" />
      <Seg a={pt(0, RANDOM_NDCG)} b={pt(n - 1, RANDOM_NDCG)} color="#cbd5e1" dashed />
      <Label position={[x0 + W, pt(0, RANDOM_NDCG)[1] + 0.15, 0]} size={0.11} color="#64748b" anchorX="right">{`random order ${RANDOM_NDCG.toFixed(2)}`}</Label>
      {RESULTS.map((res, j) => (
        <group key={res.m}>
          <Poly pts={res.curve.slice(0, k).map((v, i) => pt(i, v))} color={MC[j]} w={2.5} />
          <Label position={[x0 + W + 0.15, 1.3 - j * 0.35, 0]} size={0.12} color={MC[j]} anchorX="left">{`${res.m} ${res.curve[k - 1].toFixed(3)}`}</Label>
        </group>
      ))}
    </group>
  );
}
export function TrainMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Three losses, same linear model: regression on grades, RankNet pairs, LambdaRank pairs weighted by |ΔNDCG|'}>
      <TrainScene />
    </Movie3D>
  );
}
