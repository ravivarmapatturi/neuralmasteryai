/** Delivery guarantees: where the crash lands relative to effect and progress, and the full crash-point matrix. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { CRASH_POINTS, crashRun, failureMatrix, type Order } from './Sd1Sim';

const ORDERS: Order[] = ['progress-first', 'effect-first', 'atomic'];
const NAME: Record<Order, string> = { 'progress-first': 'ack offset, then apply', 'effect-first': 'apply, then ack offset', atomic: 'apply + offset in one transaction' };
export const verdict = (n: number) => (n === 0 ? 'lost (at-most-once)' : n === 1 ? 'exactly one effect' : `${n} effects (at-least-once)`);
function CrashScene({ order }: { order: Order }) {
  const t = useSceneTime();
  const steps = order === 'progress-first' ? ['record progress', 'apply effect'] : order === 'effect-first' ? ['apply effect', 'record progress'] : ['effect + identity + progress'];
  const effects = crashRun(order, 1);
  const k = Math.min(4, Math.floor(t * 1.2) + 1);
  return (
    <group>
      <Label position={[0, 1.85, 0]} size={0.15} color="#334155">{`event 7, worker: ${NAME[order]}`}</Label>
      {steps.map((s, i) => (
        <group key={`s${i}`}>
          <Ball position={[-2.6 + i * 2.6, 0.9, 0]} r={0.28} color={i === 0 ? '#2563eb' : '#cbd5e1'} label={String(i + 1)} />
          <Label position={[-2.6 + i * 2.6, 0.35, 0]} size={0.13} color="#334155">{`${s}${i === 0 ? ' (durable)' : ''}`}</Label>
        </group>
      ))}
      {k >= 2 && <Label position={[2.6, 1.3, 0]} size={0.15} color="#dc2626">{steps.length > 1 ? 'crash here' : 'crash after commit'}</Label>}
      {k >= 3 && <Label position={[0, -0.5, 0]} size={0.14} color="#475569">{order === 'progress-first' ? 'recovery resumes after the recorded offset: skips event 7' : order === 'effect-first' ? 'no progress recorded: recovery handles event 7 again' : 'recovery sees identity 7 already committed: skips it'}</Label>}
      {k >= 4 && (
        <group>
          {effects.map((e, i) => <Ball key={`e${i}`} position={[-0.4 + i * 0.8, -1.2, 0]} r={0.22} color="#f97316" label={String(e)} />)}
          <Label position={[0, -1.9, 0]} size={0.18} color={effects.length === 1 ? '#15803d' : '#dc2626'}>{`committed effects: ${effects.length} → ${verdict(effects.length)}`}</Label>
        </group>
      )}
    </group>
  );
}
export function CrashMovie() {
  const [o, setO] = useState<Order>('effect-first');
  return (
    <Movie3D key={o} duration={3.6} camera={[0, 0.2, 9.6]} caption={() => 'The crash window moves when acknowledgement moves'}
      controls={<Pills label="Order" options={ORDERS} value={o} onChange={setO} />}>
      <CrashScene order={o} />
    </Movie3D>
  );
}

function MatrixScene() {
  const t = useSceneTime();
  const shown = Math.floor(t * 6);
  return (
    <group>
      {CRASH_POINTS.map((c, j) => <Label key={`c${j}`} position={[-0.6 + j * 1.9, 1.55, 0]} size={0.13} color="#334155">{`crash ${c}`}</Label>)}
      {ORDERS.map((o, i) => (
        <group key={`o${i}`}>
          <Label position={[-4.5, 0.8 - i * 1.0, 0]} size={0.13} color="#334155" anchorX="left">{NAME[o]}</Label>
          {failureMatrix(o).map((n, j) => i * 3 + j < shown && (
            <group key={`m${i}${j}`}>
              <mesh position={[-0.6 + j * 1.9, 0.8 - i * 1.0, 0]}><boxGeometry args={[1.6, 0.7, 0.12]} /><meshStandardMaterial color={n === 1 ? '#bbf7d0' : n === 0 ? '#fde68a' : '#fecaca'} /></mesh>
              <Label position={[-0.6 + j * 1.9, 0.8 - i * 1.0, 0.1]} size={0.14} color="#0f172a">{n === 1 ? '1 effect' : n === 0 ? '0: lost' : `${n}: duplicate`}</Label>
            </group>
          ))}
        </group>
      ))}
      <Label position={[0, -2.1, 0]} size={0.14} color="#475569">each cell is computed by crashing the worker there and running recovery</Label>
    </group>
  );
}
export function MatrixMovie() {
  return (
    <Movie3D duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'A failure matrix: every ordering × every crash point, run for real'}>
      <MatrixScene />
    </Movie3D>
  );
}
