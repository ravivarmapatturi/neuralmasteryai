/** k-means and hierarchical clustering on the three-neighbourhood houses (clusterHouses.ts). */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Frame, Pills, type Box } from './ml1Plot';
import { ELBOW, MERGES, PTS, RUN_BAD, RUN_PP, SMALL, toRaw, purity } from './clusterHouses';

export const CCOL = ['#2563eb', '#ea580c', '#16a34a', '#7c3aed', '#db2777', '#0891b2'];
const B: Box = { x0: -4.4, y0: -1.8, w: 5.4, h: 3.8, xr: [30, 230], yr: [30, 120] };
const X = (s: number) => B.x0 + ((s - 30) / 200) * B.w, Y = (p: number) => B.y0 + ((p - 30) / 90) * B.h;
function Axes({ title }: { title: string }) {
  return (
    <group>
      <Frame b={B} title={title} />
      {[50, 100, 150, 200].map((v) => <Label key={v} position={[X(v), B.y0 - 0.14, 0]} size={0.11} color="#64748b">{String(v)}</Label>)}
      {[50, 75, 100].map((v) => <Label key={v} position={[B.x0 - 0.12, Y(v), 0]} size={0.11} color="#64748b" anchorX="right">{String(v)}</Label>)}
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.42, 0]} size={0.12} color="#475569">size (m²)</Label>
      <Label position={[B.x0 - 0.5, B.y0 + B.h / 2 + 0.4, 0]} size={0.12} color="#475569" anchorX="right">₹k per m²</Label>
    </group>
  );
}

export function RawScene() {
  const t = useSceneTime();
  const n = Math.floor(seg(t, 0.2, 1.6) * PTS.length);
  return (
    <group>
      <Axes title="150 houses, no labels" />
      {PTS.slice(0, n).map((p, i) => <mesh key={i} position={[X(p.size), Y(p.ppm), 0.05]}><circleGeometry args={[0.05, 10]} /><meshBasicMaterial color="#475569" /></mesh>)}
      <DataCard position={[3.6, 0.7, 0]} title="what we know" tone="slate" rows={['size and price per m²', 'nothing else', 'question: are there', 'natural groups?']} />
    </group>
  );
}

function LloydScene({ which }: { which: 'bad' | 'pp' }) {
  const t = useSceneTime();
  const run = which === 'bad' ? RUN_BAD : RUN_PP;
  const k = Math.min(run.length - 1, Math.floor(seg(t, 0.3, 4.5) * run.length));
  const st = run[k];
  return (
    <group>
      <Axes title={`k-means, round ${k + 1} of ${run.length}`} />
      {PTS.map((p, i) => <mesh key={i} position={[X(p.size), Y(p.ppm), 0.05]}><circleGeometry args={[0.05, 10]} /><meshBasicMaterial color={CCOL[st.assign[i]]} /></mesh>)}
      {st.cents.map((c, j) => {
        const trail = run.slice(0, k + 1).map((s) => { const r = toRaw(s.cents[j]); return [X(r.size), Y(r.ppm), 0.07] as Vec3; });
        const r = toRaw(c);
        return (
          <group key={j}>
            {trail.length > 1 && <Line points={trail} color={CCOL[j]} lineWidth={2} dashed dashSize={0.08} gapSize={0.05} />}
            <mesh position={[X(r.size), Y(r.ppm), 0.1]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.2, 0.2, 0.05]} /><meshStandardMaterial color={CCOL[j]} /></mesh>
          </group>
        );
      })}
      <DataCard position={[3.6, 0.7, 0]} title={which === 'bad' ? 'bad start: 3 suburb houses' : 'k-means++ start'} tone="violet"
        rows={['1. each house joins its nearest centre', '2. each centre moves to its houses\' mean', `inertia (sum of squared distances): ${st.inertia.toFixed(1)}`, `matches the neighbourhoods: ${Math.round(purity(st.assign) * 100)}%`]} />
    </group>
  );
}

function ElbowScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.6));
  const E: Box = { x0: -4.0, y0: -1.7, w: 4.8, h: 3.6, xr: [1, 6], yr: [0, 300] };
  const ex = (k: number) => E.x0 + ((k - 1) / 5) * E.w, ey = (v: number) => E.y0 + (v / 300) * E.h;
  const pts = ELBOW.map((e) => [ex(e.k), ey(e.inertia), 0.04] as Vec3);
  const n = Math.max(2, Math.ceil(pts.length * a));
  return (
    <group>
      <Frame b={E} title="inertia for each k (best of 5 starts)" />
      {ELBOW.map((e) => <Label key={e.k} position={[ex(e.k), E.y0 - 0.14, 0]} size={0.11} color="#64748b">{String(e.k)}</Label>)}
      <Label position={[E.x0 + E.w / 2, E.y0 - 0.42, 0]} size={0.12} color="#475569">number of clusters k</Label>
      <Line points={pts.slice(0, n)} color="#7c3aed" lineWidth={2.6} />
      {ELBOW.slice(0, n).map((e) => <group key={e.k}><mesh position={[ex(e.k), ey(e.inertia), 0.06]}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color="#7c3aed" /></mesh><Label position={[ex(e.k) + 0.05, ey(e.inertia) + 0.22, 0.06]} size={0.11} color="#0f172a">{e.inertia.toFixed(0)}</Label></group>)}
      {a > 0.95 && <Label position={[ex(3) + 0.25, ey(ELBOW[2].inertia) + 0.6, 0.06]} size={0.13} color="#16a34a" anchorX="left">the elbow: k = 3</Label>}
      <DataCard position={[3.2, 0.6, 0]} title="the elbow method" tone="slate" rows={['inertia always falls as k grows', 'look for where it stops', 'falling fast: here k = 3', 'then confirm with silhouette']} />
    </group>
  );
}

function DendroScene() {
  const t = useSceneTime();
  const k = Math.floor(seg(t, 0.3, 4.5) * MERGES.length);
  // leaf order from the final tree
  const kids = new Map<number, [number, number]>(); MERGES.forEach((m) => kids.set(m.id, [m.a, m.b]));
  const order: number[] = []; const walk = (id: number) => { const c = kids.get(id); if (!c) order.push(id); else { walk(c[0]); walk(c[1]); } }; walk(MERGES[MERGES.length - 1].id);
  const pos = new Map<number, [number, number]>(); order.forEach((leaf, i) => pos.set(leaf, [-4.2 + i * 0.5, -1.6]));
  const H = (h: number) => -1.6 + (h / 2.6) * 3.6;
  MERGES.forEach((m) => { const a = pos.get(m.a)!, b = pos.get(m.b)!; pos.set(m.id, [(a[0] + b[0]) / 2, H(m.h)]); });
  return (
    <group>
      {order.map((leaf) => { const p = pos.get(leaf)!; return <group key={leaf}><mesh position={[p[0], p[1] - 0.15, 0.05]}><circleGeometry args={[0.09, 12]} /><meshBasicMaterial color={CCOL[PTS[SMALL[leaf]].area]} /></mesh></group>; })}
      {MERGES.slice(0, k).map((m) => { const a = pos.get(m.a)!, b = pos.get(m.b)!, top = pos.get(m.id)![1]; return <Line key={m.id} points={[[a[0], a[1], 0.03], [a[0], top, 0.03], [b[0], top, 0.03], [b[0], b[1], 0.03]]} color="#334155" lineWidth={1.8} />; })}
      {k >= MERGES.length - 1 && <Line points={[[-4.5, H(1.4), 0.04], [1.6, H(1.4), 0.04]]} color="#dc2626" lineWidth={1.6} dashed dashSize={0.1} gapSize={0.07} />}
      {k >= MERGES.length - 1 && <Label position={[-4.4, H(1.4) + 0.18, 0.05]} size={0.12} color="#dc2626" anchorX="left">cut here → 3 clusters</Label>}
      <Label position={[-1.45, -2.1, 0]} size={0.12} color="#475569">12 houses (colour = true neighbourhood, unknown to the algorithm)</Label>
      <DataCard position={[3.5, 0.9, 0]} title={`merge ${k} of ${MERGES.length}`} tone="slate" rows={['start: every house alone', 'repeat: join the two closest groups', 'height = distance when joined', 'big jump = real gap between groups']} />
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap} controls={controls}>{node}</Movie3D>
);
export const RawMovie = () => mv(<RawScene />, 2, 'Unsupervised: only the features, no answers');
export function LloydMovie({ start = 'bad' as 'bad' | 'pp' }) {
  const [w, setW] = useState<'bad' | 'pp'>(start);
  const OPTS = ['bad', 'pp'] as const;
  return mv(<LloydScene which={w} />, 5, 'Diamonds = cluster centres; dashed = their path', <Pills label="Start" opts={OPTS} value={w} set={setW} name={(v) => (v === 'bad' ? 'bad start' : 'k-means++')} />, w);
}
export const ElbowMovie = () => mv(<ElbowScene />, 2, 'Choosing k with the elbow');
export const DendroMovie = () => mv(<DendroScene />, 5, 'Hierarchical clustering builds a tree of merges');
