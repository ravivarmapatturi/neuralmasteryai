/** GMM on the neighbourhood houses (gmmHouses.ts): EM rounds with soft colours and ellipses, the unsure houses, and BIC. */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import { Color } from 'three';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Frame, Pills, type Box } from './ml1Plot';
import { CCOL } from './ClusterHouse3D';
import { PTS, toRaw } from './clusterHouses';
import { BICS, GMM, UNSURE } from './gmmHouses';

const B: Box = { x0: -4.4, y0: -1.8, w: 5.4, h: 3.8, xr: [30, 230], yr: [30, 120] };
const X = (s: number) => B.x0 + ((s - 30) / 200) * B.w, Y = (p: number) => B.y0 + ((p - 30) / 90) * B.h;
const COLS = [0, 1, 2].map((k) => new Color(CCOL[k]));
const blend = (r: number[]) => r.reduce((c, v, k) => c.add(COLS[k].clone().multiplyScalar(v)), new Color(0, 0, 0));
function ellipse(m: [number, number], S: [[number, number], [number, number]]): Vec3[] {
  const a = S[0][0], b = S[0][1], c = S[1][1], tr = a + c, dt = a * c - b * b, l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - dt)), l2 = tr / 2 - Math.sqrt(Math.max(0, tr * tr / 4 - dt));
  const ang = Math.abs(b) < 1e-9 ? (a >= c ? 0 : Math.PI / 2) : Math.atan2(l1 - a, b);
  return Array.from({ length: 49 }, (_, i) => { const t = (i / 48) * Math.PI * 2, u = 1.5 * Math.sqrt(l1) * Math.cos(t), v = 1.5 * Math.sqrt(Math.max(0, l2)) * Math.sin(t); const r = toRaw([m[0] + u * Math.cos(ang) - v * Math.sin(ang), m[1] + u * Math.sin(ang) + v * Math.cos(ang)]); return [X(r.size), Y(r.ppm), 0.04] as Vec3; });
}
const ROUNDS = [0, 1, 3, 39] as const;

function EmScene({ round, unsure = false }: { round: number; unsure?: boolean }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.2));
  const h = GMM.hist[round];
  return (
    <group>
      <Frame b={B} title={round === 39 ? 'EM finished (40 rounds)' : `EM round ${round + 1}`} />
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.25, 0]} size={0.12} color="#475569">size (m²)</Label>
      <Label position={[B.x0 - 0.15, B.y0 + B.h / 2, 0]} size={0.12} color="#475569" anchorX="right">₹k per m²</Label>
      {PTS.map((p, i) => <mesh key={i} position={[X(p.size), Y(p.ppm), 0.05]}><circleGeometry args={[unsure && UNSURE.some((u) => u.i === i) ? 0.09 : 0.05, 12]} /><meshBasicMaterial color={blend(h.resp[i])} /></mesh>)}
      {h.means.map((m, j) => <Line key={j} points={ellipse(m, h.covs[j])} color={CCOL[j]} lineWidth={2.2} transparent opacity={a} />)}
      {unsure && UNSURE.map((u, ui) => { const p = PTS[u.i], r = GMM.last.resp[u.i]; const order = r.map((v, k) => [v, k]).sort((x, y) => y[0] - x[0]); return <Label key={u.i} position={[X(p.size) + (ui % 2 ? -0.15 : 0.15), Y(p.ppm) + (ui % 2 ? -0.25 : 0.22), 0.08]} size={0.11} color="#0f172a" anchorX={ui % 2 ? 'right' : 'left'}>{`${Math.round(order[0][0] * 100)}% / ${Math.round(order[1][0] * 100)}%`}</Label>; })}
      <DataCard position={[3.6, 0.7, 0]} title={unsure ? 'soft membership' : 'expectation–maximisation'} tone="violet"
        rows={unsure ? ['colour = mix of membership chances', `${UNSURE.length} houses below 90% sure:`, 'they sit between neighbourhoods', 'k-means would hide this'] : ['E: each house gets a chance per cluster', 'M: refit each ellipse to those chances', `log-likelihood ${h.ll.toFixed(1)}`, 'higher = data explained better']} />
    </group>
  );
}

function BicScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const lo = 600, hi = 710;
  return (
    <group position={[0, -0.2, 0]}>
      <Line points={[[-4.6, -1.6, 0], [1.4, -1.6, 0]]} color="#64748b" lineWidth={1.4} />
      {BICS.map((b, i) => { const h = ((b.bic - lo) / (hi - lo)) * 3.2 * a, x = -4.0 + i * 1.2, best = b.k === 3; return (
        <group key={b.k}>
          <mesh position={[x, -1.6 + h / 2, 0]}><boxGeometry args={[0.7, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color={best ? '#bbf7d0' : '#e9d5ff'} /><Edges color={best ? '#16a34a' : '#7c3aed'} /></mesh>
          <Label position={[x, -1.6 + h + 0.2, 0.1]} size={0.13} color="#0f172a">{b.bic.toFixed(0)}</Label>
          <Label position={[x, -1.85, 0]} size={0.13} color="#0f172a">{`k = ${b.k}`}</Label>
        </group>); })}
      <Label position={[-1.6, 2.2, 0]} size={0.12} color="#475569">{`BIC (bars start at ${lo}; lower is better)`}</Label>
      <DataCard position={[3.4, 0.6, 0]} title="choosing k with BIC" tone="green" rows={['fit + a penalty per parameter', 'more clusters fit better,', 'but cost more parameters', 'lowest here: k = 3']} />
    </group>
  );
}

export function EmMovie({ start = 0 }: { start?: number }) {
  const [r, setR] = useState<number>(start);
  return (
    <Movie3D key={r} duration={1.6} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Each ellipse is one Gaussian; colours blend by membership'}
      controls={<Pills label="EM round" opts={ROUNDS} value={r as (typeof ROUNDS)[number]} set={setR} name={(v) => (v === 39 ? 'final' : `${v + 1}`)} />}>
      <EmScene round={r} />
    </Movie3D>
  );
}
export const UnsureMovie = () => <Movie3D duration={1.6} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Big dots: houses the model is not sure about'}><EmScene round={39} unsure /></Movie3D>;
export const BicMovie = () => <Movie3D duration={1.8} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Pick k with the lowest BIC'}><BicScene /></Movie3D>;
