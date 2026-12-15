/** Service discovery companion: a client's cached endpoint list after A leaves, and draining in-flight work. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Sd2Dot, Sd2Pills, Sd2Wire } from './Sd2Kit';
import { cachedRouting, DRAIN_AT, drain, HORIZON_S, REMOVED_AT } from './Sd2DiscoveryModel';

/* ---------- 1. stale cache ---------- */
const X = (s: number) => -3.6 + (s / HORIZON_S) * 7.9;
const LANE: Record<string, number> = { A: 1.2, B: 0.4, C: -0.4 };
function CacheScene({ ttl }: { ttl: number }) {
  const t = useSceneTime();
  const now = seg(t, 0.2, 5.2) * HORIZON_S;
  const routed = useMemo(() => cachedRouting(ttl), [ttl]);
  const seen = routed.filter((r) => r.t <= now);
  const fails = seen.filter((r) => r.failed).length;
  const refreshes = Array.from({ length: Math.floor((HORIZON_S - 0.01) / ttl) }, (_, i) => (i + 1) * ttl).filter((x) => x < HORIZON_S);
  return (
    <group>
      {Object.entries(LANE).map(([n, y]) => (
        <group key={n}>
          <Label position={[-4.0, y, 0]} size={0.15} color="#334155">{n}</Label>
          <Sd2Wire a={[X(0), y, 0]} b={[X(HORIZON_S), y, 0]} color="#e2e8f0" />
        </group>
      ))}
      <Sd2Wire a={[X(REMOVED_AT), 1.6, 0]} b={[X(REMOVED_AT), -0.8, 0]} color="#ef4444" width={3} />
      <Label position={[X(REMOVED_AT), 1.85, 0]} size={0.12} color="#b91c1c">A removed (5 s)</Label>
      {refreshes.map((r) => (
        <group key={`f${r}`}>
          <Sd2Wire a={[X(r), 1.6, 0]} b={[X(r), -0.8, 0]} color="#16a34a" dashed />
          <Label position={[X(r), -1.0, 0]} size={0.12} color="#15803d">{`refresh ${r} s`}</Label>
        </group>
      ))}
      {seen.map((r) => <Sd2Dot key={`q${r.t}`} p={[X(r.t), LANE[r.to], 0]} r={r.failed ? 0.09 : 0.06} color={r.failed ? '#ef4444' : '#3b82f6'} />)}
      <Label position={[0, -1.6, 0]} size={0.15} color="#0f172a">{`client time ${now.toFixed(0)} s — requests still sent to A after removal: ${fails}`}</Label>
      <Label position={[0, -2.35, 0]} size={0.12} color="#475569">dot = one request; red = sent to A after it was removed</Label>
      <Label position={[0, -2.0, 0]} size={0.13} color="#475569">{ttl >= HORIZON_S ? 'this cache never refreshes inside the 40 s window' : 'round-robin over the cached list; a refresh drops A'}</Label>
    </group>
  );
}
export function Sd2DiscoveryCacheMovie() {
  const [ttl, setTtl] = useState(30);
  return (
    <Movie3D key={ttl} duration={5.6} camera={[0, 0, 10.4]} caption={() => 'Registry delete ≠ client caches cleared'}
      controls={<Sd2Pills label="Cache TTL" options={[10, 30, 60]} value={ttl} onChange={setTtl} names={(v) => `cache ${v} s`} />}>
      <CacheScene ttl={ttl} />
    </Movie3D>
  );
}

/* ---------- 2. draining ---------- */
const DX = (s: number) => -3.4 + (Math.min(s, 45) / 45) * 7.6;
function DrainScene({ grace }: { grace: number }) {
  const t = useSceneTime();
  const d = useMemo(() => drain(grace), [grace]);
  const inflight = d.reqs.filter((q) => q.end > DRAIN_AT);
  const show = seg(t, 0.2, 3.0);
  const kill = DRAIN_AT + grace;
  return (
    <group>
      <Label position={[-4.3, 2.0, 0]} size={0.13} color="#475569" anchorX="left">{`${inflight.length} of ${d.reqs.length} requests are still running when the endpoint leaves discovery:`}</Label>
      <Sd2Wire a={[DX(DRAIN_AT), 1.8, 0]} b={[DX(DRAIN_AT), -1.85, 0]} color="#f59e0b" width={3} />
      <Label position={[DX(DRAIN_AT) - 0.1, -2.05, 0]} size={0.11} color="#b45309" anchorX="right">not ready (10 s)</Label>
      <Sd2Wire a={[DX(kill), 1.8, 0]} b={[DX(kill), -1.85, 0]} color="#dc2626" width={3} />
      <Label position={[DX(kill) + (kill > 35 ? -0.1 : 0.1), kill > 35 ? -2.3 : -2.05, 0]} size={0.11} color="#b91c1c" anchorX={kill > 35 ? 'right' : 'left'}>{`process killed (${kill} s)`}</Label>
      {inflight.map((q, i) => {
        const a = DX(q.start), b = DX(Math.min(q.end, kill));
        const w = (b - a) * show;
        return (
          <mesh key={`r${i}`} position={[a + w / 2, 1.6 - i * 0.165, 0]}>
            <boxGeometry args={[Math.max(0.02, w), 0.11, 0.06]} />
            <meshStandardMaterial color={q.dropped ? '#ef4444' : '#22c55e'} />
          </mesh>
        );
      })}
      <Label position={[0, -2.75, 0]} size={0.12} color="#475569">one bar per in-flight request: green finishes before the kill, red is cut off</Label>
      <Label position={[-2.2, -2.4, 0]} size={0.15} color={d.dropped ? '#b91c1c' : '#15803d'}>{`cut off: ${d.dropped}`}</Label>
    </group>
  );
}
export function Sd2DrainMovie() {
  const [g, setG] = useState(5);
  return (
    <Movie3D key={g} duration={3.4} camera={[0, 0, 10.4]} caption={() => 'Stop new work, finish in-flight, stop'}
      controls={<Sd2Pills label="Grace period" options={[0, 5, 30, 90]} value={g} onChange={setG} names={(v) => `grace ${v} s`} />}>
      <DrainScene grace={g} />
    </Movie3D>
  );
}
