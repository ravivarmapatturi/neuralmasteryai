/** Vision tasks: IoU tracking association with an ID switch, greedy vs optimal matching, stereo depth error. */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Plot2D, fp, type Frame as PFrame } from '../mech';
import { Label } from '../parts';
import { Pills, Rule } from './CsxKit';
import { TRACKS, TRAP, associate, depthErr, detections, greedy, optimal, type Box, type Frame } from './CsxVisionTaskSim';

const S = 0.014, OX = -3.9, OY = 1.9;
const bx = (b: Box, color: string, dashed = false, key = '') => {
  const p = (x: number, y: number): [number, number, number] => [OX + x * S, OY - y * S, 0];
  return <Line key={key} points={[p(b[0], b[1]), p(b[2], b[1]), p(b[2], b[3]), p(b[0], b[3]), p(b[0], b[1])]} color={color} lineWidth={3} dashed={dashed} dashSize={0.08} gapSize={0.05} />;
};
function TrackScene({ f }: { f: Frame }) {
  const t = useSceneTime();
  const a = associate(f), dets = detections(f);
  const show = seg(t, 0.5, 1.2) >= 1;
  return (
    <group>
      {Object.entries(TRACKS).map(([n, b]) => (
        <group key={n}>
          {bx(b, '#64748b', true, `t${n}`)}
          <Label position={[OX + b[0] * S + 0.4, OY - b[1] * S + 0.17, 0]} size={0.12} color="#475569">{`${n} (frame t)`}</Label>
        </group>
      ))}
      {dets.map((d, i) => (
        <group key={`d${i}`}>
          {bx(d, '#2563eb', false, `d${i}`)}
          <Label position={[OX + d[2] * S - 0.15, OY - d[3] * S - 0.17, 0]} size={0.12} color="#2563eb">{`det ${i}`}</Label>
        </group>
      ))}
      {show && a.matches.map((m) => (
        <Label key={m.track} position={[0.4, -1.25 - (m.track === 'car_7' ? 0 : 0.36), 0]} size={0.15} color={m.ok ? '#15803d' : '#dc2626'}>
          {`${m.track} ↔ det ${m.det}: IoU ${m.iou.toFixed(3)} ${m.ok ? '≥ 0.3, matched' : '< 0.3, rejected → ID switch'}`}
        </Label>
      ))}
      {show && <Label position={[0.4, -1.97, 0]} size={0.13} color="#475569">{`unmatched detections start new tracks: det ${a.newTracks.join(', det ')}`}</Label>}
      <Label position={[0.4, -2.32, 0]} size={0.12} color="#475569">dashed = last frame's tracks, solid = this frame's detections</Label>
    </group>
  );
}
export function TrackMovie() {
  const [f, setF] = useState<Frame>('normal motion');
  return (
    <Movie3D key={f} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'SORT-style association: IoU between every track and detection, best one-to-one assignment'}
      controls={<Pills label="Motion" options={['normal motion', 'car_7 moves fast'] as Frame[]} value={f} onChange={setF} />}>
      <TrackScene f={f} />
    </Movie3D>
  );
}

type Algo = 'greedy' | 'optimal (Hungarian)';
function AssignScene({ algo }: { algo: Algo }) {
  const t = useSceneTime();
  const r = algo === 'greedy' ? greedy(TRAP) : optimal(TRAP);
  const tp = [[-2.2, 0.9], [-2.2, -0.5]], dp = [[1.6, 0.9], [1.6, -0.5]];
  const g = seg(t, 0.4, 1.2);
  return (
    <group>
      {TRAP.flatMap((row, i) => row.map((v, j) => v > 0 && (
        <group key={`e${i}${j}`}>
          <Rule a={[tp[i][0], tp[i][1]]} b={[dp[j][0], dp[j][1]]} color="#cbd5e1" />
          <Label position={[(tp[i][0] + dp[j][0]) / 2 + (i === j ? 0 : (i ? -0.6 : 0.6)), (tp[i][1] + dp[j][1]) / 2 + 0.15, 0]} size={0.12} color="#64748b">{v.toFixed(2)}</Label>
        </group>
      )))}
      {g >= 1 && r.pairs.map(([i, j]) => <Rule key={`p${i}${j}`} a={[tp[i][0], tp[i][1]]} b={[dp[j][0], dp[j][1]]} color="#16a34a" width={5} />)}
      {['A', 'B'].map((n, i) => <Ball key={n} position={[tp[i][0], tp[i][1], 0.05]} r={0.26} color="#64748b" label={n} />)}
      {['1', '2'].map((n, j) => <Ball key={n} position={[dp[j][0], dp[j][1], 0.05]} r={0.26} color="#2563eb" label={n} />)}
      <Label position={[0, -1.4, 0]} size={0.16} color="#1e293b">{`${algo}: total IoU ${r.total.toFixed(2)}, ${r.pairs.length} of 2 tracks matched`}</Label>
      <Label position={[0, -1.85, 0]} size={0.13} color="#475569">{algo === 'greedy' ? 'takes A–1 (0.60) first, leaving B with nothing' : 'A–2 + B–1 = 0.50 + 0.55 beats A–1 alone'}</Label>
    </group>
  );
}
export function AssignMovie() {
  const [a, setA] = useState<Algo>('greedy');
  return (
    <Movie3D key={a} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => 'Two tracks, two detections: the highest single IoU is not the best assignment'}
      controls={<Pills label="Matcher" options={['greedy', 'optimal (Hungarian)'] as Algo[]} value={a} onChange={setA} />}>
      <AssignScene algo={a} />
    </Movie3D>
  );
}

const DF: PFrame = { ox: -3.6, oy: -1.7, sx: 6.6 / 10, sy: 2.8 / 1.5, xMin: 0, xMax: 10, yMin: 0, yMax: 1.5 };
function DepthScene({ B }: { B: number }) {
  const t = useSceneTime();
  return (
    <group>
      <Plot2D f={DF} xTicks={[2, 4, 6, 8, 10]} yTicks={[0.5, 1, 1.5]} xLabel="true depth Z (m)" yLabel="error per pixel of disparity (m)" />
      <Curve f={DF} fn={(z) => depthErr(z, 0.12)} draw={seg(t, 0, 1.2)} color="#dc2626" />
      {B !== 0.12 && <Curve f={DF} fn={(z) => depthErr(z, B)} draw={seg(t, 0, 1.2)} color="#16a34a" />}
      {[1, 5, 10].map((z) => <Ball key={`z${z}`} position={fp(DF, z, depthErr(z, B), 0.05)} r={0.08} color={B === 0.12 ? '#dc2626' : '#16a34a'} />)}
      <Label position={[0.3, 1.85, 0]} size={0.14} color="#1e293b">{`f = 700 px, B = ${B} m: ${(depthErr(1, B) * 100).toFixed(1)} cm at 1 m, ${depthErr(10, B).toFixed(2)} m at 10 m`}</Label>
      <Label position={[0, -2.55, 0]} size={0.12} color="#475569">Z = fB / d, so δZ ≈ Z² / (fB) per pixel of disparity error</Label>
    </group>
  );
}
export function DepthMovie() {
  const [B, setB] = useState(0.12);
  return (
    <Movie3D key={B} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Stereo depth error grows with the square of distance'}
      controls={<Pills label="Baseline" options={[0.12, 0.24]} value={B} onChange={setB} fmt={(v) => `baseline ${v} m`} />}>
      <DepthScene B={B} />
    </Movie3D>
  );
}
