/** PCA on the neighbourhood houses (pcaHouses.ts): sweeping a direction, projecting onto PC1, explained variance. */
import { Edges, Line } from '@react-three/drei';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { CCOL } from './ClusterHouse3D';
import { PTS, Z } from './clusterHouses';
import { PC, RECON_MSE, SCORES, varAt } from './pcaHouses';

const S = 0.82, OX = -1.6, OY = 0.1;
const P = (x: number, y: number, z = 0.05): Vec3 => [OX + x * S, OY + y * S, z];
function Plane() {
  return (
    <group>
      <Line points={[P(-3.2, 0, 0), P(3.2, 0, 0)]} color="#cbd5e1" lineWidth={1} />
      <Line points={[P(0, -3, 0), P(0, 3, 0)]} color="#cbd5e1" lineWidth={1} />
      <Label position={[OX + 3.3 * S, OY - 0.2, 0]} size={0.11} color="#64748b" anchorX="left">size</Label>
      <Label position={[OX + 0.1, OY + 3.0 * S, 0]} size={0.11} color="#64748b" anchorX="left">price per m²</Label>
    </group>
  );
}

function SweepScene() {
  const t = useSceneTime();
  const th = lerp(0, PC.ang, ease(seg(t, 0.3, 4.0)));
  const u = [Math.cos(th), Math.sin(th)];
  return (
    <group>
      <Plane />
      {Z.map((z, i) => { const s = z[0] * u[0] + z[1] * u[1]; return (
        <group key={i}>
          <mesh position={P(z[0], z[1])}><circleGeometry args={[0.045, 8]} /><meshBasicMaterial color="#64748b" /></mesh>
          <mesh position={P(s * u[0], s * u[1], 0.07)}><circleGeometry args={[0.035, 8]} /><meshBasicMaterial color="#7c3aed" /></mesh>
        </group>); })}
      <Line points={[P(-3.3 * u[0], -3.3 * u[1], 0.06), P(3.3 * u[0], 3.3 * u[1], 0.06)]} color="#7c3aed" lineWidth={2.4} />
      <DataCard position={[3.4, 0.7, 0]} title={`direction ${Math.round((th * 180) / Math.PI)}°`} tone="violet"
        rows={['purple dots: each house', 'projected onto the line', `spread along it: ${varAt(th).toFixed(2)}`, `largest at ${Math.round((PC.ang * 180) / Math.PI)}°: ${PC.l1.toFixed(2)}`]} />
    </group>
  );
}

function ProjectScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.4, 2.4));
  const u = PC.u1;
  return (
    <group>
      <Plane />
      <Line points={[P(-3.3 * u[0], -3.3 * u[1], 0.03), P(3.3 * u[0], 3.3 * u[1], 0.03)]} color="#7c3aed" lineWidth={2} />
      {Z.map((z, i) => { const s = SCORES[i]; return <mesh key={i} position={P(lerp(z[0], s * u[0], a), lerp(z[1], s * u[1], a))}><circleGeometry args={[0.05, 8]} /><meshBasicMaterial color={CCOL[PTS[i].area]} /></mesh>; })}
      <Label position={P(2.9 * u[0] + 0.2, 2.9 * u[1] + 0.2, 0.06)} size={0.12} color="#7c3aed">PC1</Label>
      <DataCard position={[3.4, 0.7, 0]} title="two numbers → one" tone="violet"
        rows={['each house keeps only its', 'position along PC1', 'colours (hidden neighbourhoods)', 'still mostly separate in 1-D']} />
    </group>
  );
}

function ExplainedScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const bars = [{ n: 'PC1', v: PC.explained, c: '#7c3aed' }, { n: 'PC2', v: 1 - PC.explained, c: '#94a3b8' }];
  return (
    <group position={[0, -0.3, 0]}>
      <Line points={[[-4.2, -1.5, 0], [-0.4, -1.5, 0]]} color="#64748b" lineWidth={1.4} />
      {bars.map((b, i) => { const h = b.v * 3.4 * a, x = -3.4 + i * 1.7; return (
        <group key={b.n}>
          <mesh position={[x, -1.5 + h / 2, 0]}><boxGeometry args={[1.0, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color={b.c} transparent opacity={0.6} /><Edges color={b.c} /></mesh>
          <Label position={[x, -1.5 + h + 0.22, 0.1]} size={0.16} color={b.c}>{`${(b.v * 100).toFixed(1)}%`}</Label>
          <Label position={[x, -1.78, 0]} size={0.14} color="#0f172a">{b.n}</Label>
        </group>); })}
      <DataCard position={[2.6, 0.6, 0]} title="explained variance" tone="violet"
        rows={[`eigenvalues ${PC.l1.toFixed(3)} and ${PC.l2.toFixed(3)}`, 'share of the total spread', `keep PC1 only: lose ${((1 - PC.explained) * 100).toFixed(1)}%`, `reconstruction error ${RECON_MSE.toFixed(3)} = λ₂`]} />
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string) => <Movie3D duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap}>{node}</Movie3D>;
export const SweepMovie = () => mv(<SweepScene />, 4.4, 'Turn a line until the houses spread out most along it');
export const ProjectMovie = () => mv(<ProjectScene />, 2.8, 'Projecting every house onto PC1');
export const ExplainedMovie = () => mv(<ExplainedScene />, 1.8, 'How much of the spread each component keeps');
