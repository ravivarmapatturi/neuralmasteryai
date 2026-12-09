/** Consistent hashing: clockwise successor on a 0–100 ring, then virtual nodes on 3,000 real hashed keys. */
import { useMemo, useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { RING_AFTER, RING_BEFORE, RING_KEYS, ringStats, successor } from './Sd1Sim';

const COL: Record<string, string> = { A: '#3b82f6', B: '#f97316', C: '#16a34a', D: '#a855f7' };
const R = 1.7, CX = -1.4, CY = 0.0;
const at = (pos: number, r = R): [number, number, number] => {
  const a = Math.PI / 2 - (pos / 100) * Math.PI * 2;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a), 0];
};
function RingScene({ withD }: { withD: boolean }) {
  const t = useSceneTime();
  const tokens = withD ? RING_AFTER : RING_BEFORE;
  const circle = Array.from({ length: 73 }, (_, i) => at((i / 72) * 100));
  const grow = seg(t, 0.2, 1.4);
  return (
    <group>
      <Line points={circle} color="#cbd5e1" lineWidth={2} />
      <Label position={at(0, R + 0.3)} size={0.12} color="#64748b">0 / 100</Label>
      {tokens.map((tk) => (
        <group key={`t${tk.owner}`}>
          <Ball position={at(tk.at)} r={0.24} color={COL[tk.owner]} label={tk.owner} />
          <Label position={at(tk.at, R + 0.5)} size={0.13} color={COL[tk.owner]}>{`${tk.owner} @ ${tk.at}`}</Label>
        </group>
      ))}
      {RING_KEYS.map((k) => {
        const o = successor(k, tokens), old = successor(k, RING_BEFORE), moved = o !== old;
        return (
          <group key={`k${k}`}>
            <Ball position={at(k, R - 0.45)} r={0.13} color={COL[o]} scale={grow} glow={moved ? 1 : 0} />
            <Label position={at(k, R - 0.85)} size={0.12} color="#334155">{String(k)}</Label>
          </group>
        );
      })}
      <group position={[2.0, 1.4, 0]}>
        {RING_KEYS.map((k, i) => {
          const o = successor(k, tokens), moved = o !== successor(k, RING_BEFORE);
          return <Label key={`r${k}`} position={[0, -i * 0.36, 0]} size={0.14} color={moved ? '#a21caf' : '#334155'} anchorX="left">{`key ${k} → ${o}${moved ? '  (moved from B)' : ''}`}</Label>;
        })}
        <Label position={[0, -2.1, 0]} size={0.14} color="#475569" anchorX="left">{withD ? `moved: ${RING_KEYS.filter((k) => successor(k, RING_AFTER) !== successor(k, RING_BEFORE)).join(', ')} only` : 'owner = first token clockwise'}</Label>
      </group>
    </group>
  );
}
export function RingMovie() {
  const [d, setD] = useState(false);
  return (
    <Movie3D key={String(d)} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'Each key belongs to the first owner token at or after it, clockwise'}
      controls={<Pills label="Membership" options={['A, B, C', 'add D at 35']} value={d ? 'add D at 35' : 'A, B, C'} onChange={(v) => setD(v !== 'A, B, C')} />}>
      <RingScene withD={d} />
    </Movie3D>
  );
}

function VnodeScene({ per }: { per: number }) {
  const t = useSceneTime();
  const s = useMemo(() => ringStats(per), [per]);
  return (
    <group>
      <Bars values={s.load.map((v) => v * 100)} labels={['A', 'B', 'C', 'D (new)']} x={-1.8} y={-1.5} width={0.7} gap={0.45} maxH={3.0} scaleMax={60} colors={['#3b82f6', '#f97316', '#16a34a', '#a855f7']} grow={Math.min(1, t * 1.2)} fmt={(v) => `${v.toFixed(1)}%`} />
      <Label position={[-1.8, -2.15, 0]} size={0.13} color="#475569">share of 3,000 keys after D joins (ideal 25%)</Label>
      <Bars values={[s.moved * 100, s.modMoved * 100]} labels={['ring', 'hash % n']} x={2.9} y={-1.5} width={0.7} gap={0.5} maxH={3.0} scaleMax={100} colors={['#a855f7', '#ef4444']} grow={Math.min(1, t * 1.2)} fmt={(v) => `${v.toFixed(1)}%`} />
      <Label position={[2.9, -2.15, 0]} size={0.13} color="#475569">keys moved going 3 → 4 owners</Label>
    </group>
  );
}
export function VnodeMovie() {
  const [per, setPer] = useState(1);
  return (
    <Movie3D key={per} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => '3,000 keys hashed onto the ring; each owner gets 1 or 50 virtual tokens'}
      controls={<Pills label="Tokens per owner" options={[1, 50]} value={per} onChange={setPer} fmt={(v) => `${v} token${v > 1 ? 's' : ''} each`} />}>
      <VnodeScene per={per} />
    </Movie3D>
  );
}
