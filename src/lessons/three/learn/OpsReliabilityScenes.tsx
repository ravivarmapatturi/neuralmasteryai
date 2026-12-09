/** Scenes for lc-production-reliability: availability arithmetic, timeouts + retries, circuit breaker. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { PATHS, breaker, downMinPerMonth, flakyTrial, type Policy } from './OpsReliabilitySim';

/* ---------- 1. availability ---------- */
function AvailScene() {
  const t = useSceneTime();
  return (
    <group>
      <Bars values={PATHS.map((p) => downMinPerMonth(p.a))} labels={PATHS.map((p) => p.name)} x={0} y={-1.8} width={1.2} gap={1.6} maxH={3.2} scaleMax={360}
        colors={['#16a34a', '#dc2626', '#d97706']} grow={seg(t, 0.2, 1.8)} fmt={(v, i) => `${(PATHS[i].a * 100).toFixed(2)}%: ${v.toFixed(0)} min down`} />
      <Label position={[0, 2.0, 0]} size={0.14} color="#475569">serial parts multiply: 0.999³ × 0.995; a second LLM provider makes that link 1 − 0.005²</Label>
    </group>
  );
}
export function AvailMovie() {
  return (
    <Movie3D duration={2.2} camera={[0, 0.2, 9.6]} caption={() => 'Downtime per 30-day month for three request paths'}>
      <AvailScene />
    </Movie3D>
  );
}

/* ---------- 2. timeouts and retries ---------- */
const TF: Frame = { ox: -4.0, oy: -1.6, sx: 7.6 / 200, sy: 3.0 / 4, xMax: 200, yMax: 4 };
const ylog = (ms: number) => Math.log10(Math.max(10, ms));
function FlakyScene({ p }: { p: Policy }) {
  const t = useSceneTime();
  const r = useMemo(() => flakyTrial(p), [p]);
  const k = Math.floor(seg(t, 0.2, 4.2) * r.res.length + 0.001);
  return (
    <group>
      <Plot2D f={TF} xTicks={[50, 100, 150, 200]} yTicks={[1, 2, 3, 4]} xLabel="request" yLabel="log10(latency ms)" />
      {r.res.slice(0, k).map((x, i) => <Ball key={`f${i}`} position={fp(TF, i + 1, ylog(x.ms))} r={0.055} color={x.ok ? '#2563eb' : '#dc2626'} />)}
      <Label position={[1.4, 2.0, 0]} size={0.15} color="#334155">{`success ${(r.success * 100).toFixed(0)}%, median ${r.median.toFixed(0)} ms, worst ${Math.round(r.worst).toLocaleString('en-US')} ms`}</Label>
    </group>
  );
}
export function FlakyMovie() {
  const [p, setP] = useState<Policy>('no timeout');
  return (
    <Movie3D key={p} duration={4.6} camera={[0, 0.2, 9.6]} caption={() => 'Dependency: 78% answer in ~57 ms, 4% fail fast, 18% hang for 10 s'}
      controls={<Pills label="Policy" options={['no timeout', '1 s timeout', '1 s timeout + 3 attempts'] as const} value={p} onChange={setP} />}>
      <FlakyScene p={p} />
    </Movie3D>
  );
}

/* ---------- 3. circuit breaker ---------- */
const BF: Frame = { ox: -4.0, oy: -1.2, sx: 7.6 / 60, sy: 1, xMax: 60, yMax: 1 };
function BreakerScene({ on }: { on: boolean }) {
  const t = useSceneTime();
  const b = useMemo(() => breaker(on), [on]);
  const now = seg(t, 0.2, 5) * 60;
  return (
    <group>
      <Plot2D f={BF} xTicks={[10, 20, 30, 40, 50, 60]} yTicks={[]} xLabel="seconds (dependency down from 10 s to 40 s)" grid={false} />
      <mesh position={[fp(BF, 25, 0)[0], -0.5, -0.05]}><planeGeometry args={[30 * BF.sx, 1.3]} /><meshBasicMaterial color="#fee2e2" /></mesh>
      {b.timeline.filter((e) => e.t <= now).map((e) => (
        <mesh key={`e${e.t.toFixed(1)}`} position={[fp(BF, e.t, 0)[0], e.hit ? -0.25 : -0.85, 0]}>
          <boxGeometry args={[BF.sx * 0.08, 0.45, 0.05]} />
          <meshBasicMaterial color={e.hit ? (e.t >= 10 && e.t < 40 ? '#dc2626' : '#16a34a') : '#64748b'} />
        </mesh>
      ))}
      <Label position={[-4.3, 0.2, 0]} size={0.12} color="#334155" anchorX="left">calls reaching the dependency</Label>
      <Label position={[-4.3, -1.45, 0]} size={0.12} color="#334155" anchorX="left">{on ? 'failed fast by the open breaker' : ''}</Label>
      <Label position={[0, 1.6, 0]} size={0.16} color={b.wastedS > 20 ? '#dc2626' : '#15803d'}>{`${b.depCalls} calls hit the dependency; ${b.wastedS.toFixed(0)} s of callers’ time burned on timeouts`}</Label>
      <Label position={[0, 1.2, 0]} size={0.13} color="#475569">{on ? 'opens after 5 failures, tries one half-open call every 5 s, closes on the first success' : 'no breaker: every call during the outage waits 0.5 s and fails'}</Label>
    </group>
  );
}
export function BreakerMovie() {
  const [on, setOn] = useState(true);
  return (
    <Movie3D key={String(on)} duration={5.5} camera={[0, 0.2, 9.6]} caption={() => '10 calls per second to a dependency that goes down for 30 s'}
      controls={<Pills label="Breaker" options={[false, true]} value={on} onChange={setOn} fmt={(v) => (v ? 'circuit breaker' : 'no breaker')} />}>
      <BreakerScene on={on} />
    </Movie3D>
  );
}
