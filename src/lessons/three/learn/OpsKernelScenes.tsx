/** Scenes for lc-hardware-acceleration-and-kernels: online softmax over tiles, HBM traffic, launch overhead. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { X, flashBytes, hbmUs, launchSim, onlineSoftmax, softmax, stdBytes } from './OpsKernelSim';

/* ---------- 1. online softmax ---------- */
function SoftScene({ tile }: { tile: number }) {
  const t = useSceneTime();
  const o = onlineSoftmax(X, tile);
  const k = Math.min(o.steps.length, Math.floor(seg(t, 0.3, 4) * (o.steps.length + 1)));
  const done = k >= o.steps.length && seg(t, 0.3, 4) >= 1;
  const ref = softmax(X);
  return (
    <group>
      {X.map((v, i) => {
        const tileIdx = Math.floor(i / tile);
        const active = tileIdx < k;
        return (
          <group key={`x${i}`} position={[-3.5 + i * 1.4, 1.3, 0]}>
            <mesh position={[0, 0, -0.05]}><boxGeometry args={[1.2, 0.6, 0.08]} /><meshStandardMaterial color={active ? ['#bfdbfe', '#fde68a', '#bbf7d0'][tileIdx % 3] : '#f1f5f9'} /></mesh>
            <Label position={[0, 0, 0]} size={0.18} color="#0f172a">{v.toFixed(1)}</Label>
            {done && <Label position={[0, -0.6, 0]} size={0.14} color="#15803d">{o.out[i].toFixed(4)}</Label>}
          </group>
        );
      })}
      {o.steps.slice(0, k).map((s, j) => (
        <Label key={`s${j}`} position={[-4.3, -0.1 - j * 0.38, 0]} size={0.13} color="#334155" anchorX="left">
          {`tile ${j + 1} [${s.tile.join(', ')}]: m = ${s.mNew}, rescale old sum by e^(m_old − m) = ${s.rescale.toFixed(4)}, d = ${s.d.toFixed(4)}`}
        </Label>
      ))}
      {done && <Label position={[0, -2.2, 0]} size={0.14} color="#15803d">{`max |online − full softmax| = ${o.maxErr.toExponential(1)}  (full: ${ref.map((v) => v.toFixed(3)).join(', ')})`}</Label>}
    </group>
  );
}
export function SoftmaxMovie() {
  const [tile, setTile] = useState(3);
  return (
    <Movie3D key={tile} duration={4.8} camera={[0, 0.2, 9.6]} caption={() => 'Softmax without ever holding the whole row: keep a running max m and running sum d'}
      controls={<Pills label="SRAM tile" options={[2, 3, 6]} value={tile} onChange={setTile} fmt={(v) => `tile of ${v}`} />}>
      <SoftScene tile={tile} />
    </Movie3D>
  );
}

/* ---------- 2. HBM traffic ---------- */
const HF: Frame = { ox: -3.8, oy: -1.7, sx: 7.2 / 16, sy: 3.3 / 700, xMax: 16, yMax: 700 };
function TrafficScene() {
  const t = useSceneTime();
  const draw = seg(t, 0.2, 3);
  return (
    <group>
      <Plot2D f={HF} xTicks={[4, 8, 12, 16]} yTicks={[200, 400, 600]} xLabel="sequence length N (thousands)" yLabel="µs just moving bytes over HBM (per head)" />
      <Curve f={HF} fn={(x) => hbmUs(stdBytes(x * 1024))} draw={draw} color="#dc2626" />
      <Curve f={HF} fn={(x) => hbmUs(flashBytes(x * 1024))} draw={draw} color="#16a34a" />
      {draw > 0.95 && <Label position={fp(HF, 13.5, 560)} size={0.13} color="#dc2626">standard: writes N×N scores</Label>}
      {draw > 0.95 && <Label position={fp(HF, 13.5, 90)} size={0.13} color="#15803d">tiled in SRAM (FlashAttention)</Label>}
      {draw > 0.95 && <Label position={[0.8, 1.95, 0]} size={0.14} color="#334155">{`N = 16K: ${hbmUs(stdBytes(16384)).toFixed(0)} µs vs ${hbmUs(flashBytes(16384)).toFixed(1)} µs (${(stdBytes(16384) / flashBytes(16384)).toFixed(1)}× less traffic)`}</Label>}
    </group>
  );
}
export function TrafficMovie() {
  return (
    <Movie3D duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'HBM at 3.35 TB/s, head dim 128, BF16, 228 KB SRAM per SM'}>
      <TrafficScene />
    </Movie3D>
  );
}

/* ---------- 3. launch overhead ---------- */
type Mode = 'eager' | 'fused' | 'CUDA graph';
function LaunchScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const all = (['eager', 'fused', 'CUDA graph'] as const).map((m) => launchSim(m));
  const s = launchSim(mode);
  const now = seg(t, 0.2, 3.5) * 250;
  const sc = 8.4 / 250;
  return (
    <group>
      <Label position={[-4.3, 1.75, 0]} size={0.13} color="#334155" anchorX="left">GPU timeline (µs): coloured = kernel running, gaps = waiting for the CPU</Label>
      {s.spans.filter((p) => p.start < now).map((p, i) => (
        <mesh key={`k${i}`} position={[-4.2 + ((p.start + Math.min(p.end, now)) / 2) * sc, 1.1, 0]}>
          <boxGeometry args={[Math.max(0.005, (Math.min(p.end, now) - p.start) * sc * 0.92), 0.5, 0.1]} />
          <meshStandardMaterial color={i % 2 ? '#2563eb' : '#60a5fa'} />
        </mesh>
      ))}
      <Bars values={all.map((x) => x.total)} labels={['eager (80 launches)', 'fused (40)', 'CUDA graph']} x={0} y={-1.9} width={1.1} gap={1.4} maxH={2.0} scaleMax={260}
        colors={['#dc2626', '#d97706', '#16a34a']} fmt={(v, i) => `${v.toFixed(0)} µs, ${(all[i].util * 100).toFixed(0)}% busy`} />
    </group>
  );
}
export function LaunchMovie() {
  const [m, setM] = useState<Mode>('eager');
  return (
    <Movie3D key={m} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'One batch-1 decode step: 80 small kernels, 3 µs of CPU per launch'}
      controls={<Pills label="Mode" options={['eager', 'fused', 'CUDA graph'] as const} value={m} onChange={setM} />}>
      <LaunchScene mode={m} />
    </Movie3D>
  );
}
