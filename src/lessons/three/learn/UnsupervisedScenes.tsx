/** Unsupervised learning companion: one toy dataset read three ways, silhouette vs ARI on moons, and feature scaling. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { fitBox, type P2 } from './ml2Common';
import { colOf, Dots, Pills, Seg, Title } from './ml2Plot';
import { FAM_KM, FAM_SCORE, FAM_THR, FAM_X, JUDGE, MOON, MOON_DB, MOON_KM, PC, SC_RAW, SC_STD, SC_Y, SCALE, SCALE_ARI } from './unsupervisedMath';

type Fam = 'clusters' | 'reduce' | 'anomalies';
const famMap = fitBox(FAM_X, 0, -0.2, 7.6, 4.0);

function FamilyScene({ mode }: { mode: Fam }) {
  const t = useSceneTime();
  const a = seg(t, 0.3, 2.5);
  const P = FAM_X.map(famMap);
  if (mode === 'reduce') {
    const proj = FAM_X.map((p): P2 => { const s = (p[0] - PC.mx) * PC.ux + (p[1] - PC.my) * PC.uy; return [PC.mx + s * PC.ux, PC.my + s * PC.uy]; });
    const Q = FAM_X.map((p, i) => famMap([p[0] + (proj[i][0] - p[0]) * a, p[1] + (proj[i][1] - p[1]) * a]));
    const e1 = famMap([PC.mx - 3.9 * PC.ux, PC.my - 3.9 * PC.uy]), e2 = famMap([PC.mx + 3.9 * PC.ux, PC.my + 3.9 * PC.uy]);
    return (
      <group>
        <Seg a={e1} b={e2} color="#9333ea" w={2} />
        <Dots pts={Q} colors="#2563eb" />
        <Title y={2.15}>{`dimensionality reduction: 2 numbers per point → 1 coordinate along the purple line`}</Title>
        <Label position={[0, -2.45, 0]} size={0.13} color="#9333ea">{`that one direction keeps ${(PC.share * 100).toFixed(0)}% of the variance`}</Label>
      </group>
    );
  }
  if (mode === 'anomalies') {
    return (
      <group>
        {P.map((p, i) => <mesh key={`an${i}`} position={p}><sphereGeometry args={[FAM_SCORE[i] >= FAM_THR ? 0.06 + 0.06 * a : 0.06, 12, 10]} /><meshStandardMaterial color={FAM_SCORE[i] >= FAM_THR && a > 0.2 ? '#dc2626' : '#94a3b8'} /></mesh>)}
        <Title y={2.15}>anomaly detection: points where the density is low</Title>
        <Label position={[0, -2.45, 0]} size={0.13} color="#dc2626">{`score = distance to 5th nearest neighbour; the 3 red points score ≥ ${FAM_THR.toFixed(2)}`}</Label>
      </group>
    );
  }
  return (
    <group>
      <Dots pts={P} colors={FAM_KM.lab.map((l) => (a > 0.15 ? colOf(l) : '#94a3b8'))} />
      {FAM_KM.C.map((c, k) => <mesh key={`c${k}`} position={famMap(c)}><octahedronGeometry args={[0.14]} /><meshStandardMaterial color={colOf(k)} /></mesh>)}
      <Title y={2.15}>clustering: k-means with k = 3 groups the points</Title>
      <Label position={[0, -2.45, 0]} size={0.13} color="#475569">the outliers are still forced into a cluster: k-means has no notion of noise</Label>
    </group>
  );
}
export function FamilyMovie() {
  const [m, setM] = useState<Fam>('clusters');
  return (
    <Movie3D key={m} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'The same 78 unlabelled points, asked three different questions'}
      controls={<Pills value={m} options={['clusters', 'reduce', 'anomalies'] as Fam[]} set={setM} label="Family" />}>
      <FamilyScene mode={m} />
    </Movie3D>
  );
}

type Meth = 'k-means' | 'DBSCAN';
const moonMap = fitBox(MOON.X, 0, -0.1, 7.0, 3.6);
function JudgeScene({ m }: { m: Meth }) {
  const lab = m === 'k-means' ? MOON_KM : MOON_DB;
  const s = m === 'k-means' ? JUDGE.km : JUDGE.db;
  return (
    <group>
      <Dots pts={MOON.X.map(moonMap)} colors={lab.map(colOf)} />
      <Title y={2.15}>{`${m} on two half-moons`}</Title>
      <Label position={[-1.6, -2.4, 0]} size={0.15} color="#0f172a">{`silhouette ${s.sil.toFixed(2)}`}</Label>
      <Label position={[1.6, -2.4, 0]} size={0.15} color={s.ari > 0.9 ? '#16a34a' : '#dc2626'}>{`ARI vs truth ${s.ari.toFixed(2)}`}</Label>
    </group>
  );
}
export function JudgeMovie() {
  const [m, setM] = useState<Meth>('k-means');
  return (
    <Movie3D key={m} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Silhouette (no labels) prefers round blobs; ARI (needs labels) checks the real groups'}
      controls={<Pills value={m} options={['k-means', 'DBSCAN'] as Meth[]} set={setM} label="Method" />}>
      <JudgeScene m={m} />
    </Movie3D>
  );
}

type Sc = 'raw' | 'standardized';
function ScaleScene({ m }: { m: Sc }) {
  const X = m === 'raw' ? SC_RAW : SC_STD;
  const lab = m === 'raw' ? SCALE.raw : SCALE.std;
  const map = fitBox(m === 'raw' ? SC_RAW.map((p): P2 => [p[0], (p[1] - 50000) / 4000]) : X, 0, -0.1, 6.5, 3.4);
  const P = (m === 'raw' ? SC_RAW.map((p): P2 => [p[0], (p[1] - 50000) / 4000]) : X).map(map);
  const v = m === 'raw' ? SCALE_ARI.raw : SCALE_ARI.std;
  return (
    <group>
      <Dots pts={P} colors={lab.map(colOf)} />
      {P.map((p, i) => <mesh key={`ring${i}`} position={[p[0], p[1], -0.05]}><ringGeometry args={[0.08, 0.1, 16]} /><meshBasicMaterial color={SC_Y[i] ? '#0f172a' : '#cbd5e1'} /></mesh>)}
      <Label position={[0, -2.2, 0]} size={0.13} color="#475569">→ age (the true groups: under 30 vs over 50)</Label>
      <Label position={[-4.3, 0, 0]} size={0.13} color="#475569" anchorX="left">income ↑</Label>
      <Title y={2.15}>{m === 'raw' ? 'raw units: income spans 40,000, age spans 30, so distance is all income' : 'standardized: each feature has mean 0 and variance 1'}</Title>
      <Label position={[0, -2.5, 0]} size={0.14} color={v > 0.9 ? '#16a34a' : '#dc2626'}>{`k-means (k = 2) ARI vs true groups: ${v.toFixed(2)}`}</Label>
    </group>
  );
}
export function ScaleMovie() {
  const [m, setM] = useState<Sc>('raw');
  return (
    <Movie3D key={m} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Distances mix units: scale the features before clustering'}
      controls={<Pills value={m} options={['raw', 'standardized'] as Sc[]} set={setM} label="Scaling" />}>
      <ScaleScene m={m} />
    </Movie3D>
  );
}
