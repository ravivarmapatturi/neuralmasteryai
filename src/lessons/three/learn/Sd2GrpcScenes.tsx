/** gRPC companion: a deadline across a call chain, a bounded stream queue, and connection-level balancing. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Sd2Bar, Sd2Pills, Sd2Wire } from './Sd2Kit';
import { balance, BUDGET_MS, CLIENT_SHARE, deadlineChain, GATEWAY_MS, PREP_MS, streamQueue } from './Sd2GrpcModel';
import { sd2Pct } from './Sd2Util';

/* ---------- 1. deadline ---------- */
const TX = (ms: number) => -4.0 + (ms / 300) * 8.0;
function Seg({ a, b, y, color, text, below, left }: { a: number; b: number; y: number; color: string; text: string; below?: boolean; left?: boolean }) {
  if (b <= a) return null;
  return (
    <group>
      <mesh position={[(TX(a) + TX(b)) / 2, y, 0]}><boxGeometry args={[TX(b) - TX(a), 0.45, 0.2]} /><meshStandardMaterial color={color} /></mesh>
      <Label position={[left ? TX(a) + 0.05 : (TX(a) + TX(b)) / 2, below ? y - 0.42 : y + 0.42, 0]} size={0.12} color="#334155" anchorX={left ? 'left' : 'center'}>{text}</Label>
    </group>
  );
}
function DeadlineScene({ work, propagate }: { work: number; propagate: boolean }) {
  const t = useSceneTime();
  const d = deadlineChain(work, propagate);
  const now = seg(t, 0.2, 4.2) * 300;
  const cut = (x: number) => Math.min(x, now);
  return (
    <group>
      <Seg a={0} b={cut(GATEWAY_MS)} y={1.2} color="#93c5fd" text="gateway 30" below />
      <Seg a={GATEWAY_MS} b={cut(GATEWAY_MS + PREP_MS)} y={1.2} color="#a5b4fc" text="prep 50" />
      <Seg a={d.start} b={cut(Math.min(d.stopsAt, BUDGET_MS))} y={0.1} color={d.ok ? '#86efac' : '#fde68a'} text={`downstream (allowed ${d.allowance} ms)`} left />
      <Seg a={BUDGET_MS} b={cut(d.stopsAt)} y={0.1} color="#ef4444" text="nobody is waiting" />
      <Sd2Wire a={[TX(BUDGET_MS), 1.9, 0]} b={[TX(BUDGET_MS), -0.6, 0]} color="#dc2626" width={3} />
      <Label position={[TX(BUDGET_MS) + 0.1, -0.8, 0]} size={0.13} color="#b91c1c" anchorX="left">client deadline 200 ms</Label>
      {[0, 100, 200, 300].map((m) => <Label key={`t${m}`} position={[TX(m), -1.15, 0]} size={0.11} color="#64748b">{`${m} ms`}</Label>)}
      {now >= Math.max(d.stopsAt, BUDGET_MS) - 1 && (
        <Label position={[0, -1.75, 0]} size={0.15} color={d.wastedMs ? '#b91c1c' : '#15803d'}>
          {d.ok ? `done at ${d.stopsAt} ms, inside the budget` : d.wastedMs ? `client gave up at 200 ms; downstream kept working until ${d.stopsAt} ms (${d.wastedMs} ms wasted)` : 'downstream cancelled exactly at the client deadline: no wasted work'}
        </Label>
      )}
    </group>
  );
}
export function Sd2DeadlineMovie() {
  const [work, setWork] = useState(250);
  const [prop, setProp] = useState(false);
  return (
    <Movie3D key={`${work}-${prop}`} duration={4.6} camera={[0, 0, 10.4]} caption={() => 'One 200 ms budget for the whole call graph'}
      controls={<>
        <Sd2Pills label="Downstream work" options={[100, 250]} value={work} onChange={setWork} names={(v) => `downstream needs ${v} ms`} />
        <Sd2Pills label="Timeout policy" options={['fresh', 'prop']} value={prop ? 'prop' : 'fresh'} onChange={(o) => setProp(o === 'prop')} names={(o) => (o === 'fresh' ? 'fresh 200 ms timeout' : 'propagate deadline')} />
      </>}>
      <DeadlineScene work={work} propagate={prop} />
    </Movie3D>
  );
}

/* ---------- 2. stream backpressure ---------- */
function QueueScene({ bounded }: { bounded: boolean }) {
  const t = useSceneTime();
  const rows = streamQueue(bounded ? 120 : Infinity);
  const k = Math.floor(seg(t, 0.2, 4.2) * rows.length);
  const sc = 2.9 / 400;
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.14} color="#334155">producer 100 msg/s, consumer 60 msg/s: 40 msg/s pile up somewhere</Label>
      {rows.slice(0, k).map((r) => <Sd2Bar key={`q${r.s}`} x={-3.6 + (r.s - 1) * 0.8} base={-1.5} h={r.queued * sc} w={0.55} color={r.queued >= 120 && bounded ? '#f59e0b' : '#60a5fa'} top={`${r.queued}`} bottom={`${r.s}s`} />)}
      {bounded && <mesh position={[0.825, -1.5 + 120 * sc, 0.2]}><boxGeometry args={[6.35, 0.03, 0.03]} /><meshStandardMaterial color="#dc2626" /></mesh>}
      {bounded && <Label position={[4.1, -1.5 + 120 * sc, 0]} size={0.12} color="#b91c1c" anchorX="left">cap 120</Label>}
      {k === rows.length && <Label position={[0, -2.2, 0]} size={0.15} color="#0f172a">{bounded ? `queue capped at 120; ${rows.at(-1)!.rejected} messages refused (visible to the producer)` : `unbounded: ${rows.at(-1)!.queued} messages buffered in memory after 10 s, still growing`}</Label>}
    </group>
  );
}
export function Sd2StreamMovie() {
  const [b, setB] = useState(true);
  return (
    <Movie3D key={String(b)} duration={4.6} camera={[0, 0, 10.4]} caption={() => 'A stream moves the queue; bound it'}
      controls={<Sd2Pills label="Queue" options={['bounded', 'unbounded']} value={b ? 'bounded' : 'unbounded'} onChange={(o) => setB(o === 'bounded')} />}>
      <QueueScene bounded={b} />
    </Movie3D>
  );
}

/* ---------- 3. connection-level balancing ---------- */
function BalanceScene({ perRequest }: { perRequest: boolean }) {
  const t = useSceneTime();
  const g = seg(t, 0.2, 1.4);
  const load = balance(perRequest);
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.14} color="#334155">{`3 clients send ${CLIENT_SHARE.map((s) => `${s * 100}%`).join(' / ')} of 3,000 RPCs over long-lived HTTP/2 connections`}</Label>
      {load.map((l, i) => <Sd2Bar key={`b${i}`} x={-2.4 + i * 2.4} base={-1.5} h={l * 3.8 * g} w={1.1} color={l > 0.5 ? '#f97316' : '#60a5fa'} top={sd2Pct(l)} bottom={`backend ${i + 1}`} />)}
      <Label position={[0, -2.2, 0]} size={0.14} color="#475569">{perRequest ? 'per-RPC balancing (client-side LB or an L7 proxy) spreads every call' : 'an L4 balancer picks a backend once per connection: the busy client pins one backend'}</Label>
    </group>
  );
}
export function Sd2BalanceMovie() {
  const [p, setP] = useState(false);
  return (
    <Movie3D key={String(p)} duration={1.6} camera={[0, 0, 10.4]} caption={() => 'One connection, many RPCs: what balances?'}
      controls={<Sd2Pills label="Balancing" options={['conn', 'rpc']} value={p ? 'rpc' : 'conn'} onChange={(o) => setP(o === 'rpc')} names={(o) => (o === 'conn' ? 'per connection' : 'per RPC')} />}>
      <BalanceScene perRequest={p} />
    </Movie3D>
  );
}
