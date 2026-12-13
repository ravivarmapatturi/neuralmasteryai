/** Gradient boosting on the houses (boostHouses.ts): the prediction staircase round by round, residual sticks, and train/val curves. */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard, ISO } from '../iso';
import { Dots, Frame, Pills, type Box } from './ml1Plot';
import { TRAIN } from './housePrices';
import { BEST_ROUND, F0, FAST, ROUNDS, SLOW } from './boostHouses';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const B: Box = { x0: -4.4, y0: -1.7, w: 5.6, h: 3.7, xr: [45, 200], yr: [25, 105] };
const X = (s: number) => B.x0 + ((s - 45) / 155) * B.w, Y = (p: number) => B.y0 + ((p - 25) / 80) * B.h;

function RoundScene({ m }: { m: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.2));
  const pts: Vec3[] = [];
  for (let s = 45; s <= 200; s += 0.5) pts.push([X(s), Y(SLOW.predict(s, m)), 0.05]);
  const st = m > 0 ? SLOW.stumps[m - 1] : null;
  const c = SLOW.curve[m];
  return (
    <group>
      <Frame b={B} title={m === 0 ? 'round 0: predict the average for every house' : `after ${m} round${m > 1 ? 's' : ''}`} xl="size (m²)" yl="₹ lakh" />
      {TRAIN.map((h) => <Line key={h.id} points={[[X(h.size), Y(h.price), 0.03], [X(h.size), Y(h.price + (SLOW.predict(h.size, m) - h.price) * a), 0.03]]} color="#dc2626" lineWidth={2} />)}
      <Line points={pts} color="#7c3aed" lineWidth={2.6} />
      <Dots b={B} pts={TRAIN.map((h) => ({ x: h.size, y: h.price }))} r={0.08} colorOf={() => ISO.blue.edge} />
      <DataCard position={[3.6, 0.7, 0]} title={m === 0 ? `start: ₹${f1(F0)} L for all` : `round ${m}`} tone="violet"
        rows={[st && m <= 3 ? `new tree: size ≤ ${st.th}?` : 'red sticks = errors left', st && m <= 3 ? `left ${f1(st.lm)}, right +${f1(st.rm)} (× 0.3)` : 'each round fits a tiny tree', `training error ₹${f2(c.train)} L`, `validation error ₹${f2(c.val)} L`]} />
    </group>
  );
}

function CurveScene() {
  const t = useSceneTime();
  const u = Math.floor(seg(t, 0.2, 4.0) * 100);
  const C: Box = { x0: -4.4, y0: -1.7, w: 5.6, h: 3.7, xr: [0, 100], yr: [0, 20] };
  const cx = (i: number) => C.x0 + (i / 100) * C.w, cy = (v: number) => C.y0 + (v / 20) * C.h;
  const runs = [{ r: SLOW, col: '#7c3aed', n: 'rate 0.3' }, { r: FAST, col: '#ea580c', n: 'rate 1' }];
  return (
    <group>
      <Frame b={C} title="error by round (solid: validation, dashed: training)" />
      {[0, 25, 50, 75, 100].map((v) => <Label key={v} position={[cx(v), C.y0 - 0.14, 0.02]} size={0.11} color="#64748b">{String(v)}</Label>)}
      {[0, 5, 10, 15, 20].map((v) => <Label key={v} position={[C.x0 - 0.12, cy(v), 0.02]} size={0.11} color="#64748b" anchorX="right">{String(v)}</Label>)}
      <Label position={[C.x0 + C.w / 2, C.y0 - 0.42, 0]} size={0.12} color="#475569">rounds (trees added)</Label>
      {runs.map(({ r, col }, k) => (
        <group key={k}>
          <Line points={r.curve.slice(0, u + 1).map((c, i) => [cx(i), cy(c.val), 0.03] as Vec3)} color={col} lineWidth={2.4} />
          <Line points={r.curve.slice(0, u + 1).map((c, i) => [cx(i), cy(c.train), 0.03] as Vec3)} color={col} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
        </group>
      ))}
      <Line points={[[cx(BEST_ROUND), C.y0, 0.02], [cx(BEST_ROUND), C.y0 + C.h, 0.02]]} color="#16a34a" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[cx(BEST_ROUND) + 0.1, C.y0 + C.h - 0.2, 0.03]} size={0.12} color="#16a34a" anchorX="left">{`best: round ${BEST_ROUND}`}</Label>
      {runs.map(({ col, n, r }, k) => <Label key={n} position={[2.2, 1.4 - k * 0.32, 0.03]} size={0.14} color={col} anchorX="left">{`■ ${n}: best val ₹${f2(Math.min(...r.curve.map((c) => c.val)))} L`}</Label>)}
      <Label position={[2.2, 0.55, 0.03]} size={0.12} color="#475569" anchorX="left">{`rate 0.3 at round 100: train ₹${f2(SLOW.curve[100].train)}, val ₹${f2(SLOW.curve[100].val)}`}</Label>
    </group>
  );
}

export function RoundMovie({ start = 0 }: { start?: number }) {
  const [m, setM] = useState<number>(start);
  return (
    <Movie3D key={m} duration={1.6} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Purple: model so far · red: errors left to fix'}
      controls={<Pills label="Rounds" opts={ROUNDS} value={m as (typeof ROUNDS)[number]} set={setM} name={(v) => `${v}`} />}>
      <RoundScene m={m} />
    </Movie3D>
  );
}
export function BoostCurveMovie() {
  return <Movie3D duration={4.4} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Training error keeps falling; validation turns back up'}><CurveScene /></Movie3D>;
}
