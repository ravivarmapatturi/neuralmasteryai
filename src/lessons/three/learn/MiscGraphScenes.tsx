/**
 * Graph ML, computed: (1) one GIN-style aggregation layer, sum vs mean, on a path and a star with identical features;
 * (2) node2vec 2nd-order biased walks on two communities joined by one bridge, q selectable.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Pills } from './ml1Plot';
import { MISC_COMM, MISC_G_PATH, MISC_G_STAR, miscAggregate, miscWalk, miscWalkStats, type MiscGraph } from './MiscGraphMath';

const VAL_COL = (v: number) => ['#94a3b8', '#94a3b8', '#2563eb', '#16a34a', '#ea580c'][Math.min(4, Math.round(v))];

function GraphView({ g, ox, h, grow, keyp }: { g: MiscGraph; ox: number; h: number[]; grow: number; keyp: string }) {
  const P = (i: number): [number, number, number] => [ox + g.pos[i][0] * 1.2, g.pos[i][1] * 1.4, 0];
  return (
    <group>
      {g.edges.map(([a, b], i) => <Line key={`${keyp}e${i}`} points={[P(a), P(b)]} color="#94a3b8" lineWidth={2} />)}
      {g.pos.map((_, i) => {
        const v = 1 + (h[i] - 1) * grow;
        return (
          <group key={`${keyp}n${i}`}>
            <mesh position={P(i)}><sphereGeometry args={[0.14 + 0.05 * v, 20, 16]} /><meshStandardMaterial color={VAL_COL(v)} /></mesh>
            <Label position={[P(i)[0], P(i)[1] + 0.48, 0.1]} size={0.14} color="#0f172a">{v.toFixed(grow < 1 ? 1 : 0)}</Label>
          </group>
        );
      })}
      <Label position={[ox, -1.55, 0]} size={0.14} color="#334155">{g.name}</Label>
    </group>
  );
}
type Agg = 'sum' | 'mean';
function AggScene({ agg }: { agg: Agg }) {
  const t = useSceneTime();
  const grow = seg(t, 0.5, 2.5);
  const a = miscAggregate(MISC_G_PATH, agg), b = miscAggregate(MISC_G_STAR, agg);
  const same = Math.abs(a.readout - b.readout) < 1e-9 && a.h.every((x) => x === a.h[0]) && b.h.every((x) => x === a.h[0]);
  return (
    <group>
      <GraphView g={MISC_G_PATH} ox={-2.3} h={a.h} grow={grow} keyp="a" />
      <GraphView g={MISC_G_STAR} ox={2.3} h={b.h} grow={grow} keyp="b" />
      <Label position={[0, 1.9, 0]} size={0.15} color="#0f172a">{`h_v ← h_v + ${agg}(neighbours), all features start at 1`}</Label>
      {grow > 0.99 && <>
        <Label position={[0, -2.0, 0]} size={0.14} color="#0f172a">{`node states: [${a.h.join(', ')}] vs [${b.h.join(', ')}]`}</Label>
        <Label position={[0, -2.35, 0]} size={0.14} color={same ? '#dc2626' : '#16a34a'}>{same ? 'identical: mean cannot tell the graphs apart' : 'different: sum keeps the neighbour count'}</Label>
      </>}
    </group>
  );
}
export function MiscAggMovie({ start = 'mean' as Agg }) {
  const [agg, setAgg] = useState<Agg>(start);
  return (
    <Movie3D key={agg} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'One aggregation layer on two different graphs with identical features'}
      controls={<Pills label="Aggregation" opts={['mean', 'sum'] as Agg[]} value={agg} set={setAgg} />}>
      <AggScene agg={agg} />
    </Movie3D>
  );
}

const QS = [0.5, 1, 2];
function WalkScene({ q }: { q: number }) {
  const t = useSceneTime();
  const g = MISC_COMM, w = miscWalk(1, q, 12, 7), st = miscWalkStats(1, q);
  const P = (i: number): [number, number, number] => [g.pos[i][0], g.pos[i][1] - 0.2, 0];
  const k = Math.floor(seg(t, 0.3, 5) * (w.length - 1));
  const visited = new Set(w.slice(0, k + 1));
  return (
    <group>
      {g.edges.map(([a, b], i) => <Line key={`we${i}`} points={[P(a), P(b)]} color="#cbd5e1" lineWidth={1.8} />)}
      {w.slice(0, k).map((v, i) => <Line key={`wp${i}`} points={[[P(v)[0], P(v)[1], 0.05], [P(w[i + 1])[0], P(w[i + 1])[1], 0.05]]} color="#dc2626" lineWidth={3.2} />)}
      {g.pos.map((_, i) => (
        <group key={`wn${i}`}>
          <mesh position={P(i)}><sphereGeometry args={[i === w[k] ? 0.24 : 0.17, 20, 16]} /><meshStandardMaterial color={visited.has(i) ? (i < 5 ? '#2563eb' : '#a855f7') : '#e2e8f0'} /></mesh>
          <Label position={[P(i)[0], P(i)[1] + 0.38, 0.1]} size={0.12} color="#334155">{String(i)}</Label>
        </group>
      ))}
      <Label position={[0, 1.95, 0]} size={0.14} color="#0f172a">{`walk (p = 1, q = ${q}): ${w.slice(0, k + 1).join(' → ')}`}</Label>
      <Label position={[0, -1.75, 0]} size={0.14} color="#0f172a">{`over 2,000 walks of 12 steps from node 0:`}</Label>
      <Label position={[0, -2.1, 0]} size={0.14} color="#334155">{`${(st.cross * 100).toFixed(1)}% of steps in the other community, ${st.distinct.toFixed(2)} distinct nodes`}</Label>
    </group>
  );
}
export function MiscWalkMovie() {
  const [q, setQ] = useState<number>(0.5);
  return (
    <Movie3D key={q} duration={5.5} camera={[0, 0.2, 9.6]} caption={() => (q < 1 ? 'Low q: the walk keeps moving outward, DFS-like, and crosses the bridge' : q > 1 ? 'High q: the walk circles its own community, BFS-like' : 'q = 1: an unbiased DeepWalk-style walk')}
      controls={<Pills label="q" opts={QS} value={q} set={setQ} name={(v) => `q = ${v}`} />}>
      <WalkScene q={q} />
    </Movie3D>
  );
}
