/** Batch GD vs SGD on the houses (sgdHouses.ts): the path across the (w, b) plane, and loss against number of updates. */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Frame, Pills, type Box } from './ml1Plot';
import { BEST, mse, MODE_NAME, MODES, RUNS, type Mode } from './sgdHouses';

const COL: Record<Mode, string> = { batch: '#2563eb', sgd: '#16a34a', sgdBig: '#dc2626', decay: '#7c3aed' };
const f2 = (v: number) => v.toFixed(2);
const P: Box = { x0: -4.4, y0: -1.8, w: 5.6, h: 3.8, xr: [-6, 26], yr: [-6, 76] };
const px = (w: number) => P.x0 + ((w - P.xr[0]) / (P.xr[1] - P.xr[0])) * P.w;
const py = (b: number) => P.y0 + ((b - P.yr[0]) / (P.yr[1] - P.yr[0])) * P.h;

function PlaneScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const R = RUNS[mode];
  const k = Math.min(R.path.length - 1, Math.floor(seg(t, 0.3, 5.5) * R.path.length));
  const cur = R.path[k];
  const epoch = R.epochEnds.findIndex((e) => e >= k) + 1;
  const rings = [5, 50, 200].map((lvl) => Array.from({ length: 73 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2; let lo = 0, hi = 80;
    for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (mse(BEST.w + m * Math.cos(a) * 0.32, BEST.b + m * Math.sin(a)) > lvl) hi = m; else lo = m; }
    return [px(BEST.w + lo * Math.cos(a) * 0.32), py(BEST.b + lo * Math.sin(a)), 0.01] as Vec3;
  }));
  return (
    <group>
      <Frame b={P} title="every update moves (w, b); rings = equal error" />
      {rings.map((pts, i) => <Line key={i} points={pts} color="#e2e8f0" lineWidth={1.2} />)}
      <Label position={[P.x0 + P.w / 2, P.y0 - 0.25, 0]} size={0.12} color="#475569">w: price per standard deviation of size →</Label>
      <Label position={[P.x0 - 0.15, P.y0 + P.h / 2, 0]} size={0.12} color="#475569" anchorX="right">b: base price</Label>
      <Line points={R.path.slice(0, k + 1).map((p) => [px(p.w), py(p.b), 0.04] as Vec3)} color={COL[mode]} lineWidth={2} />
      <mesh position={[px(cur.w), py(cur.b), 0.08]}><sphereGeometry args={[0.09, 14, 12]} /><meshStandardMaterial color={COL[mode]} /></mesh>
      <mesh position={[px(BEST.w), py(BEST.b), 0.06]}><circleGeometry args={[0.08, 5]} /><meshBasicMaterial color="#0f172a" /></mesh>
      <Label position={[px(BEST.w) + 0.35, py(BEST.b) + 0.22, 0.06]} size={0.11} color="#0f172a">best</Label>
      <DataCard position={[3.7, 0.7, 0]} title={MODE_NAME[mode]} tone="slate"
        rows={[`update ${k} (pass ${Math.max(1, epoch)} over the data)`, `w = ${f2(cur.w)}, b = ${f2(cur.b)}`, `training MSE = ${f2(cur.mse)}`, mode === 'batch' ? '1 update per pass, all 9 houses' : '1 update per house, 9 per pass']} />
    </group>
  );
}

function CurvesScene() {
  const t = useSceneTime();
  const u = Math.floor(seg(t, 0.2, 4.0) * 108);
  const C: Box = { x0: -4.4, y0: -1.8, w: 5.6, h: 3.8, xr: [0, 108], yr: [0, 4] };
  const cx = (i: number) => C.x0 + (i / 108) * C.w, cy = (v: number) => C.y0 + (Math.min(4, Math.log10(v)) / 4) * C.h;
  return (
    <group>
      <Frame b={C} title="training error vs work done (log scale)" />
      {[0, 27, 54, 81, 108].map((v) => <Label key={v} position={[cx(v), C.y0 - 0.14, 0.02]} size={0.11} color="#64748b">{String(v)}</Label>)}
      {[1, 10, 100, 1000].map((v) => <Label key={v} position={[C.x0 - 0.12, cy(v), 0.02]} size={0.11} color="#64748b" anchorX="right">{String(v)}</Label>)}
      <Label position={[C.x0 + C.w / 2, C.y0 - 0.42, 0]} size={0.12} color="#475569">houses looked at (9 per pass over the data)</Label>
      {MODES.map((m) => {
        const R = RUNS[m];
        const pts = m === 'batch' ? R.path.map((p, i) => [cx(i * 9), cy(p.mse), 0.03] as Vec3).filter((_, i) => i * 9 <= u) : R.path.slice(0, u + 1).map((p, i) => [cx(i), cy(p.mse), 0.03] as Vec3);
        return pts.length > 1 && <Line key={m} points={pts} color={COL[m]} lineWidth={2.2} />;
      })}
      {MODES.map((m, i) => <Label key={m} position={[2.2, 1.5 - i * 0.32, 0.03]} size={0.14} color={COL[m]} anchorX="left">{`■ ${MODE_NAME[m]}: ${f2(RUNS[m].finalMse)}`}</Label>)}
      <Label position={[2.2, 1.85, 0.03]} size={0.13} color="#475569" anchorX="left">error after 12 passes</Label>
    </group>
  );
}

export function PlaneMovie({ start = 'batch' as Mode }) {
  const [m, setM] = useState<Mode>(start);
  return (
    <Movie3D key={m} duration={6} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Each dot along the line is one update of the weights'}
      controls={<Pills label="Method" opts={MODES} value={m} set={setM} name={(v) => MODE_NAME[v]} />}>
      <PlaneScene mode={m} />
    </Movie3D>
  );
}
export function CurvesMovie() {
  return <Movie3D duration={4.4} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Batch GD: few smooth steps. SGD: many cheap, noisy steps.'}><CurvesScene /></Movie3D>;
}
