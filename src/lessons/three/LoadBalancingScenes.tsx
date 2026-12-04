/**
 * Load balancing as a running simulation. Our example: a concert ticket sale opens, fans hit "Buy".
 * Every dot is one request; latency, errors and load are measured from the simulation, never typed in.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { lerp, useSceneTime } from './Movie3D';
import { Label, type Vec3 } from './parts';
import { Halo, PulseRing } from './fx';
import { rng } from './mech';

/* ---------- the simulation ---------- */
export type Policy = 'single' | 'random' | 'round-robin' | 'least-conn';
export interface SimConfig {
  policy: Policy;
  servers: number;
  rate: number; // requests per second
  heavy: number; // share of heavy requests (0..1)
  crashAt?: number; // server index servers-1 crashes at this time
  healthChecks?: boolean;
  lbDownAt?: number;
  standby?: boolean;
  duration?: number;
  seed?: number;
}
export interface Req { id: number; t0: number; heavy: boolean; server: number; atServer: number; start: number; end: number; failed: boolean; failAt: number; failWhere: 'lb' | 'server' | 'queue' }
const T_IN = 0.55, T_HOP = 0.45, T_BACK = 0.6, SLOTS = 2, TIMEOUT = 2.6, LIGHT = 0.45, HEAVY = 2.6, DETECT = 0.7, FAILOVER = 0.8;

export function simulate(c: SimConfig): Req[] {
  const D = c.duration ?? 12, r = rng(c.seed ?? 11);
  const arrivals: { t: number; heavy: boolean }[] = [];
  for (let t = 0.1; t < D - 2.5;) { t += -Math.log(1 - r()) / c.rate; arrivals.push({ t, heavy: r() < c.heavy }); }
  const n = c.policy === 'single' ? 1 : c.servers;
  const slots: number[][] = Array.from({ length: n }, () => Array(SLOTS).fill(0));
  const jobs: Req[][] = Array.from({ length: n }, () => []);
  let rr = 0;
  const dead = (s: number, t: number) => c.crashAt !== undefined && s === n - 1 && t >= c.crashAt;
  const known = (s: number, t: number) => c.crashAt !== undefined && s === n - 1 && c.healthChecks && t >= c.crashAt + DETECT;
  return arrivals.map((a, id) => {
    const atLb = a.t + T_IN;
    const lbDown = c.lbDownAt !== undefined && atLb >= c.lbDownAt && !(c.standby && atLb >= c.lbDownAt + FAILOVER);
    if (lbDown) return { id, t0: a.t, heavy: a.heavy, server: -1, atServer: atLb, start: Infinity, end: Infinity, failed: true, failAt: atLb, failWhere: 'lb' };
    const pool = Array.from({ length: n }, (_, s) => s).filter((s) => !known(s, atLb));
    let s = 0;
    if (c.policy === 'random') s = pool[Math.floor(r() * pool.length)];
    else if (c.policy === 'round-robin') { s = pool[rr % pool.length]; rr++; }
    else if (c.policy === 'least-conn') {
      const open = (k: number) => jobs[k].filter((j) => !j.failed && j.end > atLb).length;
      s = pool.reduce((b, k) => (open(k) < open(b) ? k : b), pool[0]);
    }
    const atServer = c.policy === 'single' ? a.t + T_IN : atLb + T_HOP;
    const cost = a.heavy ? HEAVY : LIGHT;
    if (dead(s, atServer)) {
      const q: Req = { id, t0: a.t, heavy: a.heavy, server: s, atServer, start: Infinity, end: Infinity, failed: true, failAt: atServer, failWhere: 'server' };
      jobs[s].push(q); return q;
    }
    const k = slots[s].indexOf(Math.min(...slots[s]));
    const start = Math.max(atServer, slots[s][k]);
    let q: Req;
    if (start - atServer > TIMEOUT) q = { id, t0: a.t, heavy: a.heavy, server: s, atServer, start: Infinity, end: Infinity, failed: true, failAt: atServer + TIMEOUT, failWhere: 'queue' };
    else {
      const end = start + cost;
      const killed = c.crashAt !== undefined && s === n - 1 && start < c.crashAt && end > c.crashAt;
      slots[s][k] = end;
      q = killed ? { id, t0: a.t, heavy: a.heavy, server: s, atServer, start, end: Infinity, failed: true, failAt: c.crashAt!, failWhere: 'server' }
        : { id, t0: a.t, heavy: a.heavy, server: s, atServer, start, end, failed: false, failAt: Infinity, failWhere: 'server' };
    }
    jobs[s].push(q);
    return q;
  });
}

export function metrics(reqs: Req[], t: number, n: number) {
  const done = reqs.filter((q) => !q.failed && q.end + T_BACK <= t);
  const lat = reqs.filter((q) => !q.failed && q.start <= t).map((q) => q.start - q.atServer).sort((a, b) => a - b);
  const p95 = lat.length ? lat[Math.min(lat.length - 1, Math.floor(lat.length * 0.95))] : 0;
  const failed = reqs.filter((q) => q.failed && q.failAt <= t).length;
  const finished = done.length + failed;
  const busy = Array.from({ length: n }, (_, s) => reqs.filter((q) => q.server === s && !q.failed && q.start <= t && q.end > t).length / SLOTS);
  const waiting = Array.from({ length: n }, (_, s) => reqs.filter((q) => q.server === s && q.atServer <= t && q.start > t && (q.failed ? q.failAt > t : true) && q.failWhere !== 'server').length);
  const served = Array.from({ length: n }, (_, s) => reqs.filter((q) => q.server === s && !q.failed && q.end <= t).length);
  return { p95, errors: finished ? failed / finished : 0, failed, done: done.length, busy, waiting, served };
}

/* ---------- the world ---------- */
const CROWD_X = -4.1, LB: Vec3 = [-1.4, 0.1, 0];
const serverPos = (s: number, n: number): Vec3 => (n === 1 ? [1.9, 0.1, 0] : [1.9, lerp(1.55, -1.35, s / (n - 1)), 0]);
const SERVER_COL = ['#2563eb', '#7c3aed', '#0d9488', '#db2777'];
const NAMES = ['A', 'B', 'C', 'D'];

function Person({ position, color }: { position: Vec3; color: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.22, 0]}>
        <sphereGeometry args={[0.085, 16, 16]} />
        <meshPhysicalMaterial color="#fcd9b6" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <capsuleGeometry args={[0.08, 0.14, 6, 12]} />
        <meshPhysicalMaterial color={color} roughness={0.4} clearcoat={0.6} />
      </mesh>
    </group>
  );
}
function Crowd({ fans }: { fans: string }) {
  const cols = ['#f97316', '#22c55e', '#3b82f6', '#a855f7', '#eab308', '#ef4444'];
  return (
    <group>
      <RoundedBox args={[1.5, 0.08, 1.4]} radius={0.04} position={[CROWD_X, -1.05, 0]}>
        <meshStandardMaterial color="#e2e8f0" />
      </RoundedBox>
      {Array.from({ length: 15 }, (_, i) => (
        <Person key={i} position={[CROWD_X - 0.5 + (i % 5) * 0.25, -0.88 + Math.floor(i / 5) * 0.48, 0.3 - Math.floor(i / 5) * 0.3]} color={cols[i % cols.length]} />
      ))}
      <Label position={[CROWD_X, -1.45, 0]} size={0.17} color="#334155">{fans}</Label>
    </group>
  );
}
function Server({ position, name, color, busy, waiting, served, down }: { position: Vec3; name: string; color: string; busy: number; waiting: number; served: number; down: boolean }) {
  const hot = busy >= 0.99 && waiting > 0;
  return (
    <group position={position}>
      {hot && <Halo position={[0, 0, -0.3]} size={2.2} color="#ef4444" strength={Math.min(1, waiting / 6)} />}
      <RoundedBox args={[1.05, 0.7, 0.55]} radius={0.06}>
        <meshPhysicalMaterial color={down ? '#94a3b8' : color} clearcoat={1} roughness={0.25} />
      </RoundedBox>
      {[0.16, 0, -0.16].map((y, k) => (
        <mesh key={k} position={[0.28, y, 0.29]}>
          <boxGeometry args={[0.3, 0.05, 0.01]} />
          <meshBasicMaterial color={down ? '#475569' : busy > k / 3 ? '#4ade80' : '#1e293b'} toneMapped={false} />
        </mesh>
      ))}
      <Label position={[-0.22, 0, 0.32]} size={0.26} color="#ffffff">{name}</Label>
      {/* load bar */}
      <group position={[1.05, 0, 0]}>
        <mesh position={[0, 0, 0]}><boxGeometry args={[0.16, 0.66, 0.1]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
        <mesh position={[0, -0.33 + (0.66 * Math.min(1, busy)) / 2, 0.02]}>
          <boxGeometry args={[0.16, Math.max(0.01, 0.66 * Math.min(1, busy)), 0.11]} />
          <meshBasicMaterial color={busy > 0.99 ? '#ef4444' : busy > 0.49 ? '#f59e0b' : '#22c55e'} toneMapped={false} />
        </mesh>
      </group>
      <Label position={[1.95, 0.14, 0]} size={0.15} color={down ? '#b91c1c' : '#334155'} anchorX="left">{down ? 'DOWN' : `${Math.round(Math.min(1, busy) * 100)}% busy`}</Label>
      <Label position={[1.95, -0.14, 0]} size={0.13} color={waiting > 0 ? '#b91c1c' : '#64748b'} anchorX="left">{waiting > 0 ? `${waiting} waiting` : `${served} served`}</Label>
    </group>
  );
}
function Balancer({ position, label, down = false, ghost = false }: { position: Vec3; label: string; down?: boolean; ghost?: boolean }) {
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.32, 6]} />
        <meshPhysicalMaterial color={down ? '#94a3b8' : '#f59e0b'} clearcoat={1} roughness={0.25} transparent opacity={ghost ? 0.45 : 1} />
      </mesh>
      <Label position={[0, 0, 0.22]} size={0.17} color="#ffffff">LB</Label>
      <Label position={[0, -0.72, 0]} size={0.14} color={down ? '#b91c1c' : '#92400e'}>{label}</Label>
    </group>
  );
}
function Cross({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      {[Math.PI / 4, -Math.PI / 4].map((r) => (
        <mesh key={r} rotation={[0, 0, r]}><boxGeometry args={[0.26, 0.06, 0.06]} /><meshBasicMaterial color="#dc2626" toneMapped={false} /></mesh>
      ))}
    </group>
  );
}

/** Where a request dot is at time t (or null when not visible). */
function dotState(q: Req, t: number, n: number, single: boolean, queueIdx: number): { pos: Vec3; kind: 'go' | 'wait' | 'work' | 'back' | 'fail' } | null {
  if (t < q.t0) return null;
  const crowd: Vec3 = [CROWD_X + 0.75, -0.4, 0.2];
  const srv = q.server >= 0 ? serverPos(q.server, n) : LB;
  const door: Vec3 = [srv[0] - 0.62, srv[1], 0.3];
  if (q.failed && t >= q.failAt) return t < q.failAt + 0.7 ? { pos: q.failWhere === 'lb' ? LB : door, kind: 'fail' } : null;
  if (single) {
    if (t < q.atServer) return { pos: lerpV(crowd, door, (t - q.t0) / T_IN), kind: 'go' };
  } else {
    const atLb = q.t0 + T_IN;
    if (t < atLb) return { pos: lerpV(crowd, LB, (t - q.t0) / T_IN), kind: 'go' };
    if (t < q.atServer) return { pos: lerpV(LB, door, (t - atLb) / T_HOP), kind: 'go' };
  }
  if (t < q.start) return { pos: [door[0] - 0.05 - (queueIdx % 6) * 0.17, door[1] - 0.18 + Math.floor(queueIdx / 6) * 0.17, 0.35], kind: 'wait' };
  if (t < q.end) return { pos: [srv[0] - 0.25 + (q.id % 2) * 0.2, srv[1] + 0.05, 0.36], kind: 'work' };
  if (t < q.end + T_BACK) {
    const u = (t - q.end) / T_BACK;
    const back: Vec3 = [CROWD_X + 0.75, -0.75, 0.2];
    const mid: Vec3 = single ? [(srv[0] + back[0]) / 2, -1.9, 0.2] : [LB[0], -1.2, 0.2];
    return { pos: u < 0.5 ? lerpV([srv[0] - 0.5, srv[1] - 0.2, 0.3], mid, u * 2) : lerpV(mid, back, (u - 0.5) * 2), kind: 'back' };
  }
  return null;
}
const lerpV = (a: Vec3, b: Vec3, u: number): Vec3 => { const k = Math.max(0, Math.min(1, u)); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };

function MetricsStrip({ m, n }: { m: ReturnType<typeof metrics>; n: number }) {
  const items: [string, string, boolean][] = [
    ['p95 wait in line', `${(m.p95 * 1000).toFixed(0)} ms`, m.p95 > 0.5],
    ['errors', `${Math.round(m.errors * 100)}%`, m.errors > 0.02],
    ['served', String(m.done), false],
    ['servers', String(n), false],
  ];
  return (
    <group position={[0, -2.15, 0]}>
      {items.map(([k, v, bad], i) => (
        <group key={k} position={[-3.3 + i * 2.2, 0, 0]}>
          <RoundedBox args={[1.95, 0.5, 0.1]} radius={0.08}>
            <meshPhysicalMaterial color={bad ? '#fee2e2' : '#f8fafc'} clearcoat={0.6} />
          </RoundedBox>
          <Label position={[-0.85, 0, 0.08]} size={0.13} color="#64748b" anchorX="left">{k}</Label>
          <Label position={[0.85, 0, 0.08]} size={0.2} color={bad ? '#b91c1c' : '#0f172a'} anchorX="right">{v}</Label>
        </group>
      ))}
    </group>
  );
}

function World({ cfg, fans, lbLabel }: { cfg: SimConfig; fans: string; lbLabel: string }) {
  const t = useSceneTime();
  const reqs = useMemo(() => simulate(cfg), [cfg]);
  const single = cfg.policy === 'single';
  const n = single ? 1 : cfg.servers;
  const m = metrics(reqs, t, n);
  const crashed = (s: number) => cfg.crashAt !== undefined && s === n - 1 && t >= cfg.crashAt;
  const lbDown = cfg.lbDownAt !== undefined && t >= cfg.lbDownAt && !(cfg.standby && t >= cfg.lbDownAt + FAILOVER);
  const standbyActive = cfg.standby && cfg.lbDownAt !== undefined && t >= cfg.lbDownAt + FAILOVER;
  // queue index per server
  const qIdx = new Map<number, number>();
  for (let s = 0; s < n; s++) reqs.filter((q) => q.server === s && q.atServer <= t && q.start > t && !(q.failed && q.failAt <= t)).sort((a, b) => a.atServer - b.atServer).forEach((q, i) => qIdx.set(q.id, i));
  const lbPos: Vec3 = standbyActive ? [LB[0], LB[1] - 1.5, 0] : LB;
  return (
    <group>
      <Crowd fans={fans} />
      {/* wires */}
      {single ? (
        <Line points={[[CROWD_X + 0.8, -0.4, 0], [serverPos(0, 1)[0] - 0.6, serverPos(0, 1)[1], 0]]} color="#cbd5e1" lineWidth={2} dashed dashSize={0.12} gapSize={0.08} />
      ) : (
        <>
          <Line points={[[CROWD_X + 0.8, -0.4, 0], [LB[0] - 0.5, LB[1], 0]]} color="#cbd5e1" lineWidth={2} dashed dashSize={0.12} gapSize={0.08} />
          {Array.from({ length: n }, (_, s) => {
            const sp = serverPos(s, n);
            const cut = cfg.healthChecks && crashed(s) && t >= (cfg.crashAt ?? 0) + DETECT;
            return <Line key={s} points={[[LB[0] + 0.5, LB[1], 0], [sp[0] - 0.6, sp[1], 0]]} color={cut ? '#fca5a5' : '#cbd5e1'} lineWidth={2} dashed dashSize={cut ? 0.05 : 0.12} gapSize={cut ? 0.12 : 0.08} />;
          })}
          <Balancer position={LB} label={lbLabel} down={lbDown || !!standbyActive} ghost={!!standbyActive} />
          {cfg.standby && <Balancer position={[LB[0], LB[1] - 1.5, 0]} label={standbyActive ? 'standby → ACTIVE' : 'standby (idle)'} ghost={!standbyActive} />}
          {standbyActive && <PulseRing position={lbPos} color="#16a34a" radius={0.6} />}
        </>
      )}
      {Array.from({ length: n }, (_, s) => (
        <Server key={s} position={serverPos(s, n)} name={NAMES[s]} color={SERVER_COL[s]} busy={m.busy[s]} waiting={m.waiting[s]} served={m.served[s]} down={crashed(s)} />
      ))}
      {cfg.healthChecks && !single && Array.from({ length: n }, (_, s) => {
        const ph = (t * 1.4 + s * 0.33) % 1;
        const sp = serverPos(s, n);
        const p = lerpV([LB[0] + 0.5, LB[1] + 0.12, 0.1], [sp[0] - 0.6, sp[1] + 0.12, 0.1], ph);
        return <mesh key={`hc${s}`} position={p}><octahedronGeometry args={[0.06]} /><meshBasicMaterial color={crashed(s) ? '#ef4444' : '#16a34a'} toneMapped={false} /></mesh>;
      })}
      {reqs.map((q) => {
        const st = dotState(q, t, n, single, qIdx.get(q.id) ?? 0);
        if (!st) return null;
        if (st.kind === 'fail') return <Cross key={q.id} position={[st.pos[0], st.pos[1] + 0.3, 0.4]} />;
        const col = st.kind === 'back' ? '#22c55e' : q.heavy ? '#f97316' : '#3b82f6';
        return (
          <mesh key={q.id} position={st.pos} scale={q.heavy ? 1.45 : 1}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshBasicMaterial color={col} toneMapped={false} />
          </mesh>
        );
      })}
      <MetricsStrip m={m} n={n} />
    </group>
  );
}

const LEGEND = 'blue = request · orange = heavy request · green = response · × = failed';
function SimMovie({ cfg, fans = '6 fans/s clicking Buy', lbLabel = 'load balancer', caption, controls }: { cfg: SimConfig; fans?: string; lbLabel?: string; caption: string; controls?: React.ReactNode }) {
  return (
    <Movie3D duration={cfg.duration ?? 12} loop camera={[0, 0.3, 9.8]} caption={() => caption} controls={<>{controls}<p className="m3d-controls__note">{LEGEND}</p></>}>
      <World cfg={cfg} fans={fans} lbLabel={lbLabel} />
    </Movie3D>
  );
}

/* ---------- steps ---------- */
export function OneServerMovie() {
  const [rate, setRate] = useState(6);
  const cfg = useMemo<SimConfig>(() => ({ policy: 'single', servers: 1, rate, heavy: 0 }), [rate]);
  return (
    <SimMovie cfg={cfg} fans={`${rate} fans/s clicking Buy`} caption="One server can work on 2 requests at a time. Beyond ~4 per second, a line forms and waits grow"
      controls={<label className="m3d-range">fans per second <b>{rate}</b><input type="range" min={1} max={9} step={1} value={rate} onChange={(e) => setRate(Number(e.target.value))} /></label>} />
  );
}
export function AddBalancerMovie() {
  const cfg = useMemo<SimConfig>(() => ({ policy: 'random', servers: 3, rate: 6, heavy: 0 }), []);
  return <SimMovie cfg={cfg} lbLabel="picks at random" caption="Same 6 fans per second, now spread over 3 servers by one front door: the line disappears" />;
}
export function PolicyMovie({ initial = 'round-robin', heavy = 0 }: { initial?: Policy; heavy?: number }) {
  const [policy, setPolicy] = useState<Policy>(initial);
  const cfg = useMemo<SimConfig>(() => ({ policy, servers: 3, rate: 5, heavy, seed: 23 }), [policy, heavy]);
  const label = policy === 'random' ? 'picks at random' : policy === 'round-robin' ? 'round robin: A, B, C, A…' : 'least connections';
  const cap = heavy === 0
    ? (policy === 'round-robin' ? 'Round robin hands out requests in turn: every server gets exactly one third' : 'Random is fair on average but can stack two requests on one server by chance')
    : policy === 'least-conn' ? 'Least connections sends each request to the server with the fewest open requests: heavy work spreads out'
      : 'Some requests take 6× longer. Round robin ignores that, so one server piles up while others sit idle';
  return (
    <SimMovie cfg={cfg} lbLabel={label} caption={cap}
      controls={
        <div className="lsn-pills" role="group" aria-label="Balancing rule">
          {(['random', 'round-robin', 'least-conn'] as Policy[]).map((p) => (
            <button key={p} type="button" aria-pressed={policy === p} onClick={() => setPolicy(p)}>{p === 'least-conn' ? 'least connections' : p.replace('-', ' ')}</button>
          ))}
        </div>
      } />
  );
}
export function CrashMovie() {
  const [hc, setHc] = useState(false);
  const cfg = useMemo<SimConfig>(() => ({ policy: 'least-conn', servers: 3, rate: 5, heavy: 0.1, crashAt: 4, healthChecks: hc, seed: 5 }), [hc]);
  return (
    <SimMovie cfg={cfg} lbLabel={hc ? 'health checks on' : 'no health checks'}
      caption={hc ? 'Every 0.7 s the balancer pings each server (green diamonds). C stops answering, so it is taken out of the pool' : 'Server C crashes at 4 s. The balancer keeps sending it requests, and each one fails'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Health checks">
          <button type="button" aria-pressed={!hc} onClick={() => setHc(false)}>No health checks</button>
          <button type="button" aria-pressed={hc} onClick={() => setHc(true)}>Health checks on</button>
        </div>
      } />
  );
}
export function LbFailMovie() {
  const [standby, setStandby] = useState(false);
  const cfg = useMemo<SimConfig>(() => ({ policy: 'least-conn', servers: 3, rate: 5, heavy: 0.1, healthChecks: true, lbDownAt: 4.5, standby, seed: 9 }), [standby]);
  return (
    <SimMovie cfg={cfg} lbLabel="active"
      caption={standby ? 'A standby balancer watches the active one. When it dies, the standby takes over the same address within ~1 s' : 'Now the balancer itself dies at 4.5 s. Every server is healthy, yet every request fails'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Standby balancer">
          <button type="button" aria-pressed={!standby} onClick={() => setStandby(false)}>One balancer</button>
          <button type="button" aria-pressed={standby} onClick={() => setStandby(true)}>Active + standby</button>
        </div>
      } />
  );
}
export function PlaygroundMovie() {
  const [policy, setPolicy] = useState<Policy>('least-conn');
  const [servers, setServers] = useState(3);
  const [rate, setRate] = useState(6);
  const [heavy, setHeavy] = useState(0.15);
  const cfg = useMemo<SimConfig>(() => ({ policy, servers, rate, heavy, healthChecks: true, seed: 31 }), [policy, servers, rate, heavy]);
  return (
    <SimMovie cfg={cfg} fans={`${rate} fans/s clicking Buy`} lbLabel={policy === 'least-conn' ? 'least connections' : policy.replace('-', ' ')}
      caption="Your turn: find the fewest servers that keep the p95 wait under 500 ms and errors at 0%"
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Rule">
            {(['random', 'round-robin', 'least-conn'] as Policy[]).map((p) => <button key={p} type="button" aria-pressed={policy === p} onClick={() => setPolicy(p)}>{p === 'least-conn' ? 'least connections' : p.replace('-', ' ')}</button>)}
          </div>
          <label className="m3d-range">servers <b>{servers}</b><input type="range" min={2} max={4} step={1} value={servers} onChange={(e) => setServers(Number(e.target.value))} /></label>
          <label className="m3d-range">fans per second <b>{rate}</b><input type="range" min={2} max={12} step={1} value={rate} onChange={(e) => setRate(Number(e.target.value))} /></label>
          <label className="m3d-range">heavy requests <b>{Math.round(heavy * 100)}%</b><input type="range" min={0} max={0.5} step={0.05} value={heavy} onChange={(e) => setHeavy(Number(e.target.value))} /></label>
        </div>
      } />
  );
}
