/** WebSockets/SSE companion: reconnect replay against a retention floor, duplicate-safe apply, and a slow consumer. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Sd2Bar, Sd2Pills, Sd2Tile, Sd2Wire } from './Sd2Kit';
import { applyEvents, CURSOR, LATEST, REPLAYED, replay, slowConsumer } from './Sd2StreamModel';

/* ---------- 1. replay window ---------- */
const EX = (e: number) => -3.6 + (e - 38) * 1.0;
function ReplayScene({ floor }: { floor: number }) {
  const t = useSceneTime();
  const r = replay(CURSOR, LATEST, floor);
  const p = seg(t, 0.8, 3.6);
  return (
    <group>
      <Label position={[-4.3, 1.95, 0]} size={0.14} color="#334155" anchorX="left">{`server event log (retained from ${floor}; grey = deleted)`}</Label>
      {Array.from({ length: 8 }, (_, i) => 38 + i).map((e) => (
        <Sd2Tile key={`e${e}`} p={[EX(e), 1.3, 0]} w={0.8} h={0.55} color={e < floor ? '#e5e7eb' : e <= CURSOR ? '#dbeafe' : '#fde68a'} text={`${e}`} size={0.12} textColor={e < floor ? '#6b7280' : '#0f172a'} />
      ))}
      <Sd2Wire a={[EX(CURSOR) + 0.5, 1.9, 0]} b={[EX(CURSOR) + 0.5, -1.3, 0]} color="#2563eb" width={3} />
      <Label position={[EX(CURSOR) + 0.6, -1.45, 0]} size={0.12} color="#1d4ed8" anchorX="left">client cursor: last applied 41</Label>
      <Label position={[-4.3, -0.3, 0]} size={0.14} color="#334155" anchorX="left">after reconnect, client receives:</Label>
      {r.required.map((e) => {
        const ok = r.replayable.includes(e);
        return <Sd2Tile key={`c${e}`} p={[EX(e), 1.3 - p * 1.6, 0]} w={0.8} h={0.55} color={ok ? '#bbf7d0' : '#fecaca'} text={ok ? `${e}` : `${e}?`} size={0.13} opacity={p > 0.05 ? 1 : 0} />;
      })}
      {p >= 1 && <Label position={[0, -2.0, 0]} size={0.15} color={r.snapshotNeeded ? '#b91c1c' : '#15803d'}>{r.snapshotNeeded ? `events ${r.missing.join(', ')} expired: send an explicit resync + snapshot, not 44 and 45 alone` : `all of ${r.required.join(', ')} replayed: gap-free recovery`}</Label>}
    </group>
  );
}
export function Sd2ReplayMovie() {
  const [f, setF] = useState(40);
  return (
    <Movie3D key={f} duration={4} camera={[0, 0, 10.4]} caption={() => 'The cursor and retention decide replay'}
      controls={<Sd2Pills label="Retention floor" options={[40, 44]} value={f} onChange={setF} names={(v) => `history kept from ${v}`} />}>
      <ReplayScene floor={f} />
    </Movie3D>
  );
}

/* ---------- 2. duplicate-safe apply ---------- */
function DedupeScene({ dedupe }: { dedupe: boolean }) {
  const t = useSceneTime();
  const k = Math.floor(seg(t, 0.2, 3.6) * (REPLAYED.length + 1));
  const res = applyEvents(REPLAYED.slice(0, k), dedupe);
  return (
    <group>
      <Label position={[-2.4, 1.9, 0]} size={0.14} color="#334155">replay delivers (42 arrives twice)</Label>
      {REPLAYED.map((e, i) => <Sd2Tile key={`r${i}`} p={[-4.0 + i * 0.8, 1.25, 0]} w={0.65} h={0.5} color={i < k ? '#e2e8f0' : '#fde68a'} text={`${e}`} size={0.13} />)}
      <Label position={[2.4, 1.9, 0]} size={0.14} color="#334155">effects applied by the client</Label>
      {res.effects.map((e, i) => <Sd2Tile key={`f${i}`} p={[0.8 + i * 0.75, 1.25, 0]} w={0.6} h={0.5} color={res.effects.indexOf(e) !== i ? '#fecaca' : '#bbf7d0'} text={`${e}`} size={0.13} />)}
      <Label position={[0, -0.3, 0]} size={0.15} color="#0f172a">{`cursor now ${res.cursor}; effects: ${res.effects.length}`}</Label>
      {k > REPLAYED.length - 1 && <Label position={[0, -0.9, 0]} size={0.15} color={dedupe ? '#15803d' : '#b91c1c'}>{dedupe ? 'event IDs already applied are skipped: each effect happens once' : 'no membership check: event 42 applied twice (e.g. a counter double-increments)'}</Label>}
    </group>
  );
}
export function Sd2DedupeMovie() {
  const [d, setD] = useState(true);
  return (
    <Movie3D key={String(d)} duration={4} camera={[0, 0, 10.4]} caption={() => 'Replay overlaps; apply idempotently'}
      controls={<Sd2Pills label="Apply rule" options={['check', 'blind']} value={d ? 'check' : 'blind'} onChange={(o) => setD(o === 'check')} names={(o) => (o === 'check' ? 'skip applied IDs' : 'apply everything')} />}>
      <DedupeScene dedupe={d} />
    </Movie3D>
  );
}

/* ---------- 3. slow consumer ---------- */
function SlowScene({ mode }: { mode: 'queue' | 'coalesce' }) {
  const t = useSceneTime();
  const r = slowConsumer(mode);
  const k = Math.floor(seg(t, 0.2, 4.0) * r.rows.length);
  const sc = 2.8 / 200;
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.14} color="#334155">a room publishes 50 updates/s over 5 keys; this client drains only 30/s</Label>
      {r.rows.slice(0, k).map((row) => <Sd2Bar key={`s${row.s}`} x={-3.6 + (row.s - 1) * 0.8} base={-1.4} h={row.buffered * sc} w={0.55} color={row.overLimit ? '#ef4444' : '#60a5fa'} top={`${row.buffered}`} bottom={`${row.s}s`} />)}
      {mode === 'queue' && <mesh position={[1.65, -1.4 + 100 * sc, 0.2]}><boxGeometry args={[4.7, 0.03, 0.03]} /><meshStandardMaterial color="#dc2626" /></mesh>}
      {mode === 'queue' && <Label position={[4.1, -1.4 + 100 * sc, 0]} size={0.12} color="#b91c1c" anchorX="left">limit 100</Label>}
      {k === r.rows.length && <Label position={[0, -2.2, 0]} size={0.14} color="#0f172a">{mode === 'queue' ? `per-connection buffer passes the 100-message limit at ${r.firstOver} s: disconnect with a resumable cursor` : 'coalescing keeps only the newest state per key: at most 5 pending, nothing lost for a latest-value view'}</Label>}
    </group>
  );
}
export function Sd2SlowMovie() {
  const [m, setM] = useState<'queue' | 'coalesce'>('queue');
  return (
    <Movie3D key={m} duration={4.4} camera={[0, 0, 10.4]} caption={() => 'Bound slow consumers without hiding loss'}
      controls={<Sd2Pills label="Buffer policy" options={['queue', 'coalesce'] as ('queue' | 'coalesce')[]} value={m} onChange={setM} names={(o) => (o === 'queue' ? 'queue every delta' : 'coalesce latest state')} />}>
      <SlowScene mode={m} />
    </Movie3D>
  );
}
