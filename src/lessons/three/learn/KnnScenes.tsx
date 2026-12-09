/**
 * k-NN on the shared 2-D toy (80 training points, wavy true boundary, 10% label noise; 600 test points).
 * (1) a query's k nearest neighbours and the vote-fraction map for k = 1, 5, 15, 45; (2) distance contrast collapsing with dimension.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { CURSE, KNN_KS, KNN_RES, knnPredict, TRAIN2 } from './ml1Math';
import { at, Bar3, Dots, f2, Frame, Heat, Pills, pc, type Box } from './ml1Plot';

const KF = KNN_KS.map((k) => knnPredict(k));
const B: Box = { x0: -4.4, y0: -2.1, w: 5.6, h: 3.75, xr: [-3, 3], yr: [-2, 2] };
const Q = { x: 0.4, y: 0.1 };

function KnnScene({ ki }: { ki: number }) {
  const t = useSceneTime();
  const k = KNN_KS[ki];
  const nb = TRAIN2.map((p, i) => ({ i, d: Math.hypot(p.x - Q.x, p.y - Q.y) })).sort((a, b) => a.d - b.d).slice(0, k);
  const shown = Math.ceil(seg(t, 0.3, 2.3) * k);
  const votes = nb.slice(0, shown).filter((n) => TRAIN2[n.i].c === 1).length;
  const R = KNN_RES[ki];
  return (
    <group>
      <Frame b={B} xl="x₁" yl="x₂" />
      {t > 2.5 && <Heat b={B} f={KF[ki]} res={48} />}
      <Dots b={B} pts={TRAIN2} r={0.06} />
      {nb.slice(0, shown).map((n) => <Line key={`n${n.i}`} points={[at(B, Q.x, Q.y, 0.07), at(B, TRAIN2[n.i].x, TRAIN2[n.i].y, 0.07)]} color="#111827" lineWidth={1} />)}
      <mesh position={at(B, Q.x, Q.y, 0.1)}><octahedronGeometry args={[0.12]} /><meshStandardMaterial color="#111827" /></mesh>
      <Label position={[3.0, 1.7, 0]} size={0.16} color="#334155">{`k = ${k}`}</Label>
      <Label position={[3.0, 1.3, 0]} size={0.13} color="#475569">{`query ◆: ${votes} of ${shown} neighbours orange`}</Label>
      <Label position={[3.0, 0.9, 0]} size={0.13} color="#475569">{`P(orange) = ${f2(shown ? votes / shown : 0)}`}</Label>
      <Label position={[3.0, 0.2, 0]} size={0.13} color="#334155">{`train accuracy ${pc(R.train)}`}</Label>
      <Label position={[3.0, -0.2, 0]} size={0.13} color="#c2410c">{`test accuracy ${pc(R.test)}`}</Label>
      <Label position={[3.0, -0.8, 0]} size={0.12} color="#475569">{k === 1 ? 'k = 1 memorises every noisy label' : k >= 45 ? 'k = 45 blurs the boundary away' : 'larger k = smoother map'}</Label>
    </group>
  );
}
export function KnnMovie({ start = 1 }: { start?: number }) {
  const [ki, setKi] = useState(start);
  return (
    <Movie3D key={ki} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Find the k closest training points, let them vote; the shading is the vote fraction everywhere'}
      controls={<Pills label="k" opts={[0, 1, 2, 3] as number[]} value={ki} set={setKi} name={(i) => `k = ${KNN_KS[i]}`} />}>
      <KnnScene ki={ki} />
    </Movie3D>
  );
}

function CurseScene() {
  const t = useSceneTime();
  return (
    <group>
      {CURSE.map((c, i) => {
        const h = (Math.log10(1 + c.contrast) / Math.log10(26)) * 3.2 * seg(t, 0.2 + i * 0.4, 1 + i * 0.4);
        return <Bar3 key={`c${c.d}`} x={-3 + i * 2} y0={-1.8} h={h} w={0.9} color={c.contrast > 1 ? '#16a34a' : '#dc2626'} top={f2(c.contrast)} bottom={`d = ${c.d}`} />;
      })}
      <Label position={[0, 2.2, 0]} size={0.15} color="#334155">(farthest − nearest) / nearest distance, 300 random points</Label>
      <Label position={[0, 1.85, 0]} size={0.12} color="#475569">as d grows, the nearest point is barely nearer than the farthest</Label>
    </group>
  );
}
export function CurseMovie() {
  return (
    <Movie3D duration={2.6} camera={[0, 0.2, 9.6]} caption={() => 'Curse of dimensionality: in high dimensions every point is almost equally far away'}>
      <CurseScene />
    </Movie3D>
  );
}
