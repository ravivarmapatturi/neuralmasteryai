/** Idempotency: replaying k7 against a balance, and how many late retries outlive a retention window. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball, Bars } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { debitRun, duplicatesCharged, retryDelays } from './Sd1Sim';

export const DEBIT_KEYS = ['k7', 'k7', 'k8', 'k7'];
type Mode = 'apply every request' | 'durable key check';
function DebitScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const run = debitRun(mode === 'durable key check', DEBIT_KEYS);
  const k = Math.min(run.trace.length, Math.floor(t * 1.3) + 1);
  const bal = run.trace[k - 1].balance;
  return (
    <group>
      {run.trace.slice(0, k).map((s, i) => (
        <group key={`d${i}`}>
          <Ball position={[-3.6 + i * 1.4, 1.2, 0]} r={0.3} color={s.replay ? '#16a34a' : '#f97316'} label={s.key} />
          <Label position={[-3.6 + i * 1.4, 0.6, 0]} size={0.12} color="#334155">{s.replay ? 'replayed' : 'debit 10'}</Label>
          <Label position={[-3.6 + i * 1.4, 0.3, 0]} size={0.12} color="#475569">{`→ ${s.balance}`}</Label>
        </group>
      ))}
      <mesh position={[2.9, -1.0 + (bal / 100) * 1.2, 0]}><boxGeometry args={[0.9, (bal / 100) * 2.4, 0.3]} /><meshPhysicalMaterial color="#2563eb" clearcoat={1} /></mesh>
      <Label position={[2.9, -1.0 + (bal / 100) * 2.4 + 0.25, 0]} size={0.16} color="#334155">{`balance ${bal}`}</Label>
      <Label position={[-1.3, -0.9, 0]} size={0.14} color="#475569">k7 sent, timeout, k7 retried; then k8; then a late k7</Label>
      {k >= run.trace.length && <Label position={[-1.3, -1.4, 0]} size={0.16} color={run.balance === 80 ? '#15803d' : '#dc2626'}>{`final ${run.balance}: ${mode === 'durable key check' ? '2 real debits, 2 replays' : '4 debits for 2 intents'}`}</Label>}
    </group>
  );
}
export function DebitMovie() {
  const [m, setM] = useState<Mode>('apply every request');
  return (
    <Movie3D key={m} duration={3.4} camera={[0, 0.2, 9.6]} caption={() => 'Start at 100; each new intent debits 10; a retry must not debit again'}
      controls={<Pills label="Server" options={['apply every request', 'durable key check'] as Mode[]} value={m} onChange={setM} />}>
      <DebitScene mode={m} />
    </Movie3D>
  );
}

const RET = [300, 3600, 86400];
const RET_LABEL = ['5 min', '1 hour', '24 hours'];
function RetentionScene() {
  const t = useSceneTime();
  const vals = RET.map((r) => duplicatesCharged(r));
  return (
    <group>
      <Bars values={vals} labels={RET_LABEL} x={0} y={-1.4} width={1.0} gap={1.0} maxH={2.6} scaleMax={Math.max(...vals, 1)} colors={vals.map((v) => (v > 0 ? '#ef4444' : '#22c55e'))} grow={Math.min(1, t)} fmt={(v) => `${v} of ${retryDelays().length}`} />
      <Label position={[0, 1.75, 0]} size={0.15} color="#334155">retries arriving after the key record expired, so they look new and charge again</Label>
      <Label position={[0, -2.05, 0]} size={0.14} color="#475569">idempotency record retention</Label>
    </group>
  );
}
export function RetentionMovie() {
  return (
    <Movie3D duration={1.2} camera={[0, 0.2, 9.6]} caption={() => '40 client retries with a long-tailed delay (median about 2 minutes, some hours later)'}>
      <RetentionScene />
    </Movie3D>
  );
}
