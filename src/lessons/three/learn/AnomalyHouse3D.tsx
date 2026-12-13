/** Anomaly detection on the houses + odd properties (anomalyHouses.ts): score maps per method, the z-score box, isolation cuts. */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import { Color } from 'three';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { DataCard } from '../iso';
import { Frame, Pills, type Box } from './ml1Plot';
import { AVG_PATH, DEMO_NORMAL, DEMO_ODD, DPTS, EVALS, IS_ODD, METHOD_NAME, SCORES, tracePath, ZPTS, type Method } from './anomalyHouses';
import { toRaw } from './clusterHouses';

const B: Box = { x0: -4.4, y0: -1.8, w: 5.4, h: 3.8, xr: [20, 235], yr: [30, 125] };
const X = (s: number) => B.x0 + ((s - 20) / 215) * B.w, Y = (p: number) => B.y0 + ((p - 30) / 95) * B.h;
function Axes({ title }: { title: string }) {
  return (<group><Frame b={B} title={title} /><Label position={[B.x0 + B.w / 2, B.y0 - 0.25, 0]} size={0.12} color="#475569">size (m²)</Label><Label position={[B.x0 - 0.15, B.y0 + B.h / 2, 0]} size={0.12} color="#475569" anchorX="right">₹k per m²</Label></group>);
}
const lo = new Color('#cbd5e1'), hi = new Color('#dc2626');
const METHODS = ['z', 'knn', 'iforest'] as const;

function ScoreScene({ m }: { m: Method }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.2));
  const s = SCORES[m], mn = Math.min(...s), mx = Math.max(...s);
  const E = EVALS.find((e) => e.m === m)!, top = new Set(E.order.slice(0, 6));
  return (
    <group>
      <Axes title={`${METHOD_NAME[m]}: redder = more unusual`} />
      {DPTS.map((p, i) => (
        <group key={i} position={[X(p.size), Y(p.ppm), 0.05]}>
          <mesh><circleGeometry args={[IS_ODD[i] ? 0.08 : 0.05, 12]} /><meshBasicMaterial color={lo.clone().lerp(hi, ((s[i] - mn) / (mx - mn)) * a)} /></mesh>
          {top.has(i) && a > 0.9 && <mesh><ringGeometry args={[0.11, 0.14, 18]} /><meshBasicMaterial color="#0f172a" /></mesh>}
        </group>
      ))}
      <DataCard position={[3.6, 0.7, 0]} title={METHOD_NAME[m]} tone="rose"
        rows={['ringed: the 6 highest scores', `real odd properties among them: ${E.top6} of 6`, `AUC ${E.auc.toFixed(3)}`, '(big dots = the 6 odd ones)']} />
    </group>
  );
}

function ZBoxScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.5));
  const c1 = toRaw([-2, -2]), c2 = toRaw([2, 2]);
  return (
    <group>
      <Axes title="flag anything beyond 2 standard deviations in either feature" />
      {DPTS.map((p, i) => <mesh key={i} position={[X(p.size), Y(p.ppm), 0.05]}><circleGeometry args={[IS_ODD[i] ? 0.08 : 0.05, 12]} /><meshBasicMaterial color={IS_ODD[i] ? '#dc2626' : '#64748b'} /></mesh>)}
      {a > 0 && <Line points={[[X(c1.size), Y(c1.ppm), 0.04], [X(c2.size), Y(c1.ppm), 0.04], [X(c2.size), Y(c2.ppm), 0.04], [X(c1.size), Y(c2.ppm), 0.04], [X(c1.size), Y(c1.ppm), 0.04]]} color="#2563eb" lineWidth={2.4} transparent opacity={a} />}
      <DataCard position={[3.6, 0.7, 0]} title="one feature at a time" tone="amber" rows={['blue box: within ±2 σ on both', 'one odd property sits inside it:', 'normal size, normal price,', 'but never seen together']} />
    </group>
  );
}

function IsoScene({ which }: { which: 'odd' | 'normal' }) {
  const t = useSceneTime();
  const i = which === 'odd' ? DEMO_ODD : DEMO_NORMAL;
  const cuts = tracePath(i);
  const k = Math.min(cuts.length, Math.floor(seg(t, 0.3, 4.0) * (cuts.length + 1)));
  // the box shrinks with every cut
  let box = [[-3, 3], [-3, 3]];
  const lines = cuts.slice(0, k).map((c) => {
    const seg2 = c.f === 0 ? [[c.th, box[1][0]], [c.th, box[1][1]]] : [[box[0][0], c.th], [box[0][1], c.th]];
    const side = ZPTS[i][c.f] < c.th ? 1 : 0; box = box.map((r, f) => (f === c.f ? (side ? [r[0], c.th] : [c.th, r[1]]) : r));
    return seg2.map((z) => { const r = toRaw(z as [number, number]); return [X(r.size), Y(r.ppm), 0.06] as [number, number, number]; });
  });
  const p = DPTS[i];
  return (
    <group>
      <Axes title={`one random tree isolating ${which === 'odd' ? 'an odd property' : 'an ordinary house'}`} />
      {DPTS.map((q, j) => <mesh key={j} position={[X(q.size), Y(q.ppm), 0.05]}><circleGeometry args={[0.045, 10]} /><meshBasicMaterial color="#94a3b8" /></mesh>)}
      {lines.map((l, j) => <Line key={j} points={l} color="#7c3aed" lineWidth={2} />)}
      <mesh position={[X(p.size), Y(p.ppm), 0.08]}><circleGeometry args={[0.11, 16]} /><meshBasicMaterial color={which === 'odd' ? '#dc2626' : '#2563eb'} /></mesh>
      <DataCard position={[3.6, 0.7, 0]} title="isolation by random cuts" tone="violet"
        rows={[`cut ${k} of ${cuts.length}`, 'each cut: random feature,', 'random value in the current box', `this tree: ${cuts.length} cuts to isolate it`, `average over 100 trees: ${AVG_PATH[i].toFixed(1)}`]} />
    </group>
  );
}

export function ScoreMovie({ start = 'z' as Method }) {
  const [m, setM] = useState<Method>(start);
  return (<Movie3D key={m} duration={1.6} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Each method gives every house an oddness score'} controls={<Pills label="Method" opts={METHODS} value={m} set={setM} name={(v) => METHOD_NAME[v]} />}><ScoreScene m={m} /></Movie3D>);
}
export const ZBoxMovie = () => <Movie3D duration={1.8} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Red = the 6 odd properties (known only to check)'}><ZBoxScene /></Movie3D>;
export function IsoMovie({ start = 'odd' as 'odd' | 'normal' }) {
  const [w, setW] = useState<'odd' | 'normal'>(start);
  const OPTS = ['odd', 'normal'] as const;
  return (<Movie3D key={w} duration={4.6} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Purple lines: the cuts, in order'} controls={<Pills label="Point" opts={OPTS} value={w} set={setW} name={(v) => (v === 'odd' ? 'odd property' : 'ordinary house')} />}><IsoScene which={w} /></Movie3D>);
}
