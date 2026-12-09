/** Scenes for lc-gpu-and-distributed-training: ring all-reduce, ZeRO memory, GPipe bubble. */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, type Vec3 } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { N_GPU, STRATS, gpipe, memPerGpu, ringAllReduce } from './OpsGpuSim';

const CH = ['#2563eb', '#16a34a', '#d97706', '#db2777'];

/* ---------- 1. ring all-reduce ---------- */
const FRAMES = ringAllReduce();
const GP: Vec3[] = [[-2.6, 1.1, 0], [2.6, 1.1, 0], [2.6, -1.3, 0], [-2.6, -1.3, 0]];
function RingScene() {
  const t = useSceneTime();
  const k = Math.min(FRAMES.length - 1, Math.floor(seg(t, 0.3, 6.3) * FRAMES.length));
  const f = FRAMES[k];
  return (
    <group>
      {GP.map((p, i) => (
        <group key={`g${i}`} position={p}>
          <mesh position={[0, 0, -0.1]}><boxGeometry args={[2.3, 0.95, 0.1]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
          <Label position={[0, 0.3, 0]} size={0.14} color="#334155">{`GPU ${i}`}</Label>
          {f.state[i].map((v, c) => <Label key={`v${i}-${c}`} position={[-0.8 + c * 0.53, -0.12, 0]} size={0.14} color={CH[c]}>{String(v)}</Label>)}
        </group>
      ))}
      {f.sends.map(({ from, chunk }) => {
        const a = GP[from], b = GP[(from + 1) % N_GPU];
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
        const ox = Math.abs(dx) > Math.abs(dy) ? 1.25 : 0, oy = Math.abs(dy) > Math.abs(dx) ? 0.55 : 0;
        const from3: Vec3 = [a[0] + (dx / L) * ox, a[1] + (dy / L) * oy, 0];
        const to3: Vec3 = [b[0] - (dx / L) * ox, b[1] - (dy / L) * oy, 0];
        return <Arrow key={`s${from}`} from={from3} to={to3} color={CH[chunk]} width={3} />;
      })}
      <Label position={[0, -0.1, 0]} size={0.16} color="#334155">{f.phase === 'start' ? 'each GPU has its own gradients' : `${f.phase}, step ${f.step} of ${N_GPU - 1}`}</Label>
      <Label position={[0, -2.3, 0]} size={0.13} color="#475569">{f.phase === 'all-gather' && f.step === N_GPU - 1 ? 'every GPU now holds 1111, 2222, 3333, 4444: the exact sum' : 'colour = gradient chunk; each step every GPU sends one chunk to its neighbour'}</Label>
    </group>
  );
}
export function RingMovie() {
  return (
    <Movie3D duration={7} camera={[0, 0.2, 9.6]} caption={() => 'Ring all-reduce: reduce-scatter (adds), then all-gather (copies)'}>
      <RingScene />
    </Movie3D>
  );
}

/* ---------- 2. memory per GPU ---------- */
function MemScene({ gpus }: { gpus: number }) {
  const t = useSceneTime();
  const g = seg(t, 0.2, 1.6);
  const sc = 3.6 / 120;
  return (
    <group>
      <Line points={[[-4.2, -1.9 + 80 * sc, 0.05], [4.2, -1.9 + 80 * sc, 0.05]]} color="#dc2626" lineWidth={2} dashed dashSize={0.1} gapSize={0.06} />
      <Label position={[4.2, -1.9 + 80 * sc + 0.2, 0]} size={0.12} color="#dc2626" anchorX="right">80 GB GPU</Label>
      {STRATS.map((s, i) => {
        const m = memPerGpu(7, gpus, s);
        const x = -3.0 + i * 2.0;
        const segs: [number, string][] = [[m.weights, '#64748b'], [m.grads, '#2563eb'], [m.optim, '#d97706']];
        let y = -1.9;
        return (
          <group key={s}>
            {segs.map(([v, c], j) => { const h = Math.max(0.01, v * sc * g); const yy = y + h / 2; y += h; return <mesh key={`m${i}-${j}`} position={[x, yy, 0]}><boxGeometry args={[0.9, h, 0.3]} /><meshStandardMaterial color={c} /></mesh>; })}
            <Label position={[x, y + 0.22, 0]} size={0.14} color={m.total > 80 ? '#dc2626' : '#15803d'}>{`${m.total.toFixed(1)} GB`}</Label>
            <Label position={[x, -2.15, 0]} size={0.13} color="#334155">{s}</Label>
          </group>
        );
      })}
      <Label position={[-4.3, 2.0, 0]} size={0.12} color="#64748b" anchorX="left">grey weights · blue gradients · orange Adam state</Label>
    </group>
  );
}
export function MemMovie() {
  const [g, setG] = useState(8);
  return (
    <Movie3D key={g} duration={2} camera={[0, 0.2, 9.6]} caption={() => `7 B parameters, mixed-precision Adam (16 bytes/param), ${g} GPUs`}
      controls={<Pills label="GPUs" options={[2, 8, 64]} value={g} onChange={setG} fmt={(v) => `${v} GPUs`} />}>
      <MemScene gpus={g} />
    </Movie3D>
  );
}

/* ---------- 3. GPipe bubble ---------- */
function PipeScene({ m }: { m: number }) {
  const t = useSceneTime();
  const p = 4;
  const g = gpipe(p, m);
  const now = seg(t, 0.2, 4.5) * g.total;
  const w = Math.min(0.42, 8.4 / g.total);
  return (
    <group>
      {Array.from({ length: p }, (_, s) => <Label key={`st${s}`} position={[-4.35, 1.1 - s * 0.7, 0]} size={0.13} color="#334155" anchorX="left">{`GPU ${s}`}</Label>)}
      {g.slots.filter((s) => s.t < now).map((s) => (
        <mesh key={`${s.dir}${s.stage}-${s.mb}`} position={[-3.6 + (s.t + 0.5) * w, 1.1 - s.stage * 0.7, 0]}>
          <boxGeometry args={[w * 0.9, 0.5, 0.1]} />
          <meshStandardMaterial color={s.dir === 'F' ? '#60a5fa' : '#f59e0b'} />
        </mesh>
      ))}
      <Label position={[0, -1.6, 0]} size={0.17} color={g.bubble > 0.3 ? '#dc2626' : '#15803d'}>{`idle (bubble) = (p − 1)/(m + p − 1) = ${(g.bubble * 100).toFixed(0)}%`}</Label>
      <Label position={[0, -2.05, 0]} size={0.13} color="#475569">blue forward, orange backward; empty cells are GPUs waiting</Label>
    </group>
  );
}
export function PipeMovie() {
  const [m, setM] = useState(4);
  return (
    <Movie3D key={m} duration={5} camera={[0, 0.2, 9.6]} caption={() => `Pipeline parallelism: 4 stages, ${m} micro-batch${m > 1 ? 'es' : ''}`}
      controls={<Pills label="Micro-batches" options={[1, 4, 16]} value={m} onChange={setM} fmt={(v) => `m = ${v}`} />}>
      <PipeScene m={m} />
    </Movie3D>
  );
}
