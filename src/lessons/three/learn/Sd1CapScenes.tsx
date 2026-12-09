/** CAP: one register, two replicas, a cut, a completed write, then a read on the other side. PACELC: ack latency vs distance. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { localAckMs, partitionRead, remoteAckMs } from './Sd1Sim';

type Policy = 'progress' | 'linearizable';
function PartitionScene({ policy }: { policy: Policy }) {
  const t = useSceneTime();
  const r = partitionRead(policy);
  const cut = seg(t, 0.4, 1.0), w = seg(t, 1.2, 2.0), rd = seg(t, 2.4, 3.2);
  return (
    <group>
      <Ball position={[-2.2, 0.4, 0]} r={0.5} color="#3b82f6" label={w >= 1 ? '8' : '7'} />
      <Label position={[-2.2, 1.2, 0]} size={0.15} color="#334155">replica A</Label>
      <Ball position={[2.2, 0.4, 0]} r={0.5} color="#3b82f6" label="7" />
      <Label position={[2.2, 1.2, 0]} size={0.15} color="#334155">replica B</Label>
      <mesh position={[0, 0.4, 0]} scale={[1, cut, 1]}><boxGeometry args={[0.08, 2.4, 0.1]} /><meshStandardMaterial color="#dc2626" /></mesh>
      {cut >= 1 && <Label position={[0, 1.85, 0]} size={0.14} color="#dc2626">network partition</Label>}
      {w > 0 && <Arrow from={[-4.2, -0.9, 0]} to={[-4.2 + 1.6 * w, -0.9 + 0.9 * w, 0]} color="#16a34a" />}
      {w >= 1 && <Label position={[-3.2, -1.35, 0]} size={0.13} color="#15803d">client 1: write 8 → OK</Label>}
      {rd > 0 && <Arrow from={[4.2, -0.9, 0]} to={[4.2 - 1.6 * rd, -0.9 + 0.9 * rd, 0]} color="#7c3aed" />}
      {rd >= 1 && <Label position={[3.0, -1.35, 0]} size={0.13} color="#6d28d9">client 2 (later): read</Label>}
      {rd >= 1 && (
        <Label position={[0, -2.0, 0]} size={0.17} color={r.respects ? '#15803d' : '#dc2626'}>
          {r.read === null ? 'B refuses: it cannot prove it has the latest value (unavailable, but correct)' : `B answers ${r.read}: available, but violates the completed write of ${r.a}`}
        </Label>
      )}
    </group>
  );
}
export function PartitionMovie() {
  const [p, setP] = useState<Policy>('progress');
  return (
    <Movie3D key={p} duration={3.6} camera={[0, 0.2, 9.6]} caption={() => 'A write completes on one side of a cut; a later read starts on the other side'}
      controls={<Pills label="B's policy" options={['progress', 'linearizable'] as Policy[]} value={p} onChange={setP} fmt={(v) => (v === 'progress' ? 'answer anyway' : 'linearizable')} />}>
      <PartitionScene policy={p} />
    </Movie3D>
  );
}

const F: Frame = { ox: -3.6, oy: -1.8, sx: 7 / 100, sy: 3.2 / 220, xMax: 100, yMax: 220 };
function PacelcScene({ oneWay }: { oneWay: number }) {
  const t = useSceneTime();
  const draw = Math.min(1, t / 1.5);
  return (
    <group>
      <Plot2D f={F} xTicks={[25, 50, 75, 100]} yTicks={[50, 100, 150, 200]} xLabel="one-way distance to the other region (ms)" yLabel="write ack latency (ms)" />
      <Curve f={F} fn={(x) => remoteAckMs(x)} draw={draw} color="#dc2626" />
      <Curve f={F} fn={() => localAckMs()} draw={draw} color="#16a34a" />
      {draw >= 1 && <Ball position={fp(F, oneWay, remoteAckMs(oneWay), 0.1)} r={0.11} color="#dc2626" />}
      <Label position={[1.4, 2.0, 0]} size={0.15} color="#dc2626">{`wait for remote copy: ${oneWay} + 2 + ${oneWay} = ${remoteAckMs(oneWay)} ms`}</Label>
      <Label position={[1.4, 1.68, 0]} size={0.15} color="#15803d">{`ack after local flush: ${localAckMs()} ms (remote copy lags)`}</Label>
    </group>
  );
}
export function PacelcMovie() {
  const [ow, setOw] = useState(20);
  return (
    <Movie3D key={ow} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Else (no partition): latency or consistency? Every synchronous copy pays a round trip'}
      controls={<Pills label="One-way latency" options={[20, 50, 80]} value={ow} onChange={setOw} fmt={(v) => `${v} ms one way`} />}>
      <PacelcScene oneWay={ow} />
    </Movie3D>
  );
}
