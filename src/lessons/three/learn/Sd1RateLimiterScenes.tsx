/** Rate limiter: one tenant sprays 100 requests in a second across 10 gateways; local buckets vs one owner. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Bars } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { sprayAdmitted, tokenBucket } from './Sd1Sim';

export const perGateway = (gateways = 10, total = 100) => {
  const times = Array.from({ length: total }, (_, i) => i / total);
  return Array.from({ length: gateways }, (_, g) => tokenBucket(times.filter((_, i) => i % gateways === g)).filter((d) => d.ok).length);
};
type Mode = 'bucket per gateway' | 'one owner per key';
function SprayScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const local = mode === 'bucket per gateway';
  const vals = local ? perGateway() : [sprayAdmitted(10, true)];
  const total = local ? sprayAdmitted(10, false) : sprayAdmitted(10, true);
  return (
    <group>
      <Bars values={vals} labels={local ? vals.map((_, i) => `g${i + 1}`) : ['owner shard']} x={0} y={-1.3} width={0.5} gap={0.25} maxH={2.4} scaleMax={10} colors={local ? '#f97316' : '#16a34a'} grow={Math.min(1, t * 1.3)} fmt={(v) => String(v)} />
      <Label position={[0, 1.75, 0]} size={0.17} color={total > 7 ? '#dc2626' : '#15803d'}>{`admitted in 1 s: ${total} of 100 (policy: burst 5, refill 2/s)`}</Label>
      <Label position={[0, -2.05, 0]} size={0.14} color="#475569">{local ? 'each of 10 gateways keeps its own bucket: 10 bursts + 10 refills' : 'all gateways ask the shard that owns tenant:route:policy-v3'}</Label>
    </group>
  );
}
export function SprayMovie() {
  const [m, setM] = useState<Mode>('bucket per gateway');
  return (
    <Movie3D key={m} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => 'One tenant, 100 requests in one second, spread round-robin over 10 gateways'}
      controls={<Pills label="Where the bucket lives" options={['bucket per gateway', 'one owner per key'] as Mode[]} value={m} onChange={setM} />}>
      <SprayScene mode={m} />
    </Movie3D>
  );
}
