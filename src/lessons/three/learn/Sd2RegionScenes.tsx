/** Multi-region companion: a remote acknowledgement round trip, voter placement vs region loss, and async failover exposure. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Sd2Bar, Sd2Dot, Sd2Pills, Sd2Wire } from './Sd2Kit';
import { asyncFailover, commitLatency, FAIL_AT, PLACEMENTS, quorum } from './Sd2RegionModel';

function Region({ p, name, dead = false, r = 0.75 }: { p: Vec3; name: string; dead?: boolean; r?: number }) {
  return (
    <group position={p}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r, r, 0.12, 40]} /><meshStandardMaterial color={dead ? '#e5e7eb' : '#e0f2fe'} /></mesh>
      <Label position={[0, r + 0.25, 0]} size={0.15} color={dead ? '#9ca3af' : '#0369a1'}>{dead ? `region ${name} (lost)` : `region ${name}`}</Label>
    </group>
  );
}

/* ---------- 1. latency ---------- */
function LatencyScene({ oneWay }: { oneWay: number }) {
  const t = useSceneTime();
  const L = commitLatency(oneWay, true);
  const ms = seg(t, 0.3, 4.3) * L.remote;
  const A: Vec3 = [-2.6, 1.0, 0], B: Vec3 = [2.6, 1.0, 0];
  const phase = ms < oneWay ? ms / oneWay : ms < oneWay + 2 ? 1 : Math.max(0, 1 - (ms - oneWay - 2) / oneWay);
  const px = A[0] + (B[0] - A[0]) * phase;
  const scale = 2.0 / 82;
  return (
    <group>
      <Region p={A} name="A (primary)" r={0.6} />
      <Region p={B} name="B (remote copy)" r={0.6} />
      <Sd2Wire a={A} b={B} dashed />
      {ms < L.remote && <Sd2Dot p={[px, 1.0, 0.15]} r={0.12} color={ms < oneWay ? '#2563eb' : ms < oneWay + 2 ? '#a855f7' : '#16a34a'} />}
      <Label position={[0, 0.15, 0]} size={0.14} color="#334155">{ms < oneWay ? 'write travels to B' : ms < oneWay + 2 ? 'B flushes to disk (2 ms)' : ms < L.remote ? 'acknowledgement returns' : 'remote durable ack received'}</Label>
      <Label position={[0, -0.2, 0]} size={0.13} color="#475569">{`elapsed: ${ms.toFixed(0)} ms`}</Label>
      <Sd2Bar x={-3.2} base={-1.95} h={L.local * scale + 0.03} w={0.9} color="#60a5fa" top={`${L.local} ms`} bottom="ack locally (async)" />
      <Sd2Bar x={3.2} base={-1.95} h={L.ack * scale * Math.min(1, ms / L.remote)} w={0.9} color="#f97316" top={`${ms >= L.remote ? L.ack : Math.round(ms)} ms`} bottom="wait for B (sync)" />
    </group>
  );
}
export function Sd2LatencyMovie() {
  const [o, setO] = useState(20);
  return (
    <Movie3D key={o} duration={4.8} camera={[0, 0.2, 9.6]} caption={() => 'Synchronous remote acknowledgement = max(local work, 2 × one-way + remote flush)'}
      controls={<Sd2Pills label="One-way delay" options={[5, 20, 40]} value={o} onChange={setO} names={(v) => `one-way ${v} ms`} />}>
      <LatencyScene oneWay={o} />
    </Movie3D>
  );
}

/* ---------- 2. quorum placement ---------- */
function QuorumScene({ pi, lost }: { pi: number; lost: string | null }) {
  const p = PLACEMENTS[pi];
  const names = Object.keys(p);
  const q = quorum(p, lost && p[lost] ? lost : null);
  const xs = names.length === 2 ? [-1.8, 1.8] : [-3, 0, 3];
  return (
    <group>
      {names.map((n, i) => (
        <group key={n}>
          <Region p={[xs[i], 0.5, 0]} name={n} dead={lost === n} r={0.9} />
          {Array.from({ length: p[n] }, (_, k) => <Sd2Dot key={`v${n}${k}`} p={[xs[i] + (k - (p[n] - 1) / 2) * 0.55, 0.5, 0.15]} r={0.2} color={lost === n ? '#cbd5e1' : '#7c3aed'} />)}
        </group>
      ))}
      <Label position={[0, -1.1, 0]} size={0.15} color="#334155">{`${q.total} voters, majority needs ${q.majority}; surviving voters: ${q.survivors}`}</Label>
      <Label position={[0, -1.6, 0]} size={0.17} color={q.ok ? '#15803d' : '#b91c1c'}>{q.ok ? 'a majority remains: writes can continue' : 'no majority: writes must stop'}</Label>
    </group>
  );
}
export function Sd2QuorumMovie() {
  const [pi, setPi] = useState(0);
  const [lost, setLost] = useState<string>('none');
  return (
    <Movie3D key={`${pi}-${lost}`} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Count voters per failure domain: two regions do not make the tolerance symmetric'}
      controls={<>
        <Sd2Pills label="Placement" options={[0, 1]} value={pi} onChange={setPi} names={(v) => (v === 0 ? 'A:2, B:1' : 'A:1, B:1, C:1')} />
        <Sd2Pills label="Lose region" options={['none', 'A', 'B', 'C']} value={lost} onChange={setLost} names={(v) => (v === 'none' ? 'no loss' : `lose ${v}`)} />
      </>}>
      <QuorumScene pi={pi} lost={lost === 'none' ? null : lost} />
    </Movie3D>
  );
}

/* ---------- 3. async failover exposure ---------- */
const fx = (ms: number) => -4.2 + (ms / 1300) * 8.4;
function AsyncScene({ lag }: { lag: number }) {
  const t = useSceneTime();
  const now = seg(t, 0.2, 5.0) * 1300;
  const res = useMemo(() => asyncFailover(lag), [lag]);
  const failed = now >= FAIL_AT;
  return (
    <group>
      <Label position={[-4.3, 1.55, 0]} size={0.14} color="#1d4ed8" anchorX="left">primary in A: acknowledges a write every 20 ms</Label>
      <Label position={[-4.3, 0.05, 0]} size={0.14} color="#7c3aed" anchorX="left">{`async copy in B: arrives ${lag} ms later (±50%)`}</Label>
      <Sd2Wire a={[fx(0), 1.15, 0]} b={[fx(1300), 1.15, 0]} />
      <Sd2Wire a={[fx(0), -0.35, 0]} b={[fx(1300), -0.35, 0]} />
      <Sd2Wire a={[fx(FAIL_AT), 1.7, 0]} b={[fx(FAIL_AT), -1.0, 0]} color="#ef4444" width={3} />
      <Label position={[fx(FAIL_AT) + 0.1, -1.2, 0]} size={0.13} color="#b91c1c" anchorX="left">A fails at 1,000 ms</Label>
      {res.writes.filter((w) => w.t <= now).map((w) => <Sd2Dot key={`p${w.t}`} p={[fx(w.t), 1.15, 0]} r={0.06} color={failed && w.lost ? '#ef4444' : '#3b82f6'} />)}
      {res.writes.filter((w) => !w.lost && w.arrives <= now).map((w) => <Sd2Dot key={`b${w.t}`} p={[fx(w.arrives), -0.35, 0]} r={0.06} color="#8b5cf6" />)}
      {failed && <Label position={[0, -1.8, 0]} size={0.15} color={res.lost ? '#b91c1c' : '#15803d'}>{`${res.lost} of ${res.acked} acknowledged writes never reached B: promoting B loses them`}</Label>}
    </group>
  );
}
export function Sd2AsyncMovie() {
  const [lag, setLag] = useState(50);
  return (
    <Movie3D key={lag} duration={5.4} camera={[0, 0.2, 9.6]} caption={() => 'Asynchronous replication: a shorter write path in exchange for recovery exposure'}
      controls={<Sd2Pills label="Replication lag" options={[0, 50, 200]} value={lag} onChange={setLag} names={(v) => `lag ${v} ms`} />}>
      <AsyncScene lag={lag} />
    </Movie3D>
  );
}
