/** Deployment companion: a canary diluted by the global average, and a rolling update controller tick by tick. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Sd2Bar, Sd2Dot, Sd2Pills, Sd2Tile } from './Sd2Kit';
import { canaryStream, rolling } from './Sd2DeployModel';
import { sd2Pct } from './Sd2Util';

/* ---------- 1. canary cohorts ---------- */
function CanaryScene({ share, cohort }: { share: number; cohort: boolean }) {
  const t = useSceneTime();
  const c = useMemo(() => canaryStream(share), [share]);
  const show = Math.floor(seg(t, 0.2, 4.0) * c.sample.length);
  let bi = 0, ci = 0;
  const dots = c.sample.slice(0, show).map((s, i) => {
    const k = s.canary ? ci++ : bi++;
    const x = -4.3 + (k % 40) * 0.11, y = s.canary ? -0.4 - Math.floor(k / 40) * 0.11 : 1.75 - Math.floor(k / 40) * 0.11;
    return <Sd2Dot key={`q${i}`} p={[x, y, 0]} r={s.bad ? 0.06 : 0.035} color={s.bad ? '#ef4444' : s.canary ? '#f59e0b' : '#60a5fa'} />;
  });
  const sc = 30;
  return (
    <group>
      <Label position={[-4.3, 2.0, 0]} size={0.13} color="#1d4ed8" anchorX="left">baseline (old version) — first 400 requests</Label>
      <Label position={[-4.3, -0.15, 0]} size={0.13} color="#b45309" anchorX="left">{`canary (new version, ${share * 100}% of traffic)`}</Label>
      {dots}
      {cohort ? (
        <>
          <Sd2Bar x={1.3} base={-1.6} h={c.baseRate * sc + 0.03} color="#60a5fa" top={sd2Pct(c.baseRate, 2)} bottom="baseline" sub={`${c.baseBad}/${c.baseN}`} />
          <Sd2Bar x={2.6} base={-1.6} h={c.canRate * sc} color="#f59e0b" top={sd2Pct(c.canRate, 2)} bottom="canary" sub={`${c.canBad}/${c.canN}`} />
        </>
      ) : <Sd2Bar x={2.0} base={-1.6} h={c.globalRate * sc + 0.03} color="#94a3b8" bottom={`whole fleet: ${sd2Pct(c.globalRate, 2)}`} sub="alarm fires at 1%" />}
      <mesh position={[2.0, -1.6 + 0.01 * sc, 0.2]}><boxGeometry args={[2.6, 0.03, 0.03]} /><meshStandardMaterial color="#dc2626" /></mesh>
      <Label position={[3.5, -1.6 + 0.01 * sc + 0.15, 0]} size={0.11} color="#b91c1c">1% alarm</Label>
    </group>
  );
}
export function Sd2CanaryMovie() {
  const [share, setShare] = useState(0.1);
  const [cohort, setCohort] = useState(false);
  return (
    <Movie3D key={`${share}-${cohort}`} duration={4.4} camera={[0, 0, 10.4]} caption={() => 'Canary fails 5%, baseline 0.1%'}
      controls={<>
        <Sd2Pills label="Canary share" options={[0.01, 0.1, 0.3]} value={share} onChange={setShare} names={(v) => `${v * 100}% canary`} />
        <Sd2Pills label="View" options={['global', 'cohort']} value={cohort ? 'cohort' : 'global'} onChange={(o) => setCohort(o === 'cohort')} names={(o) => (o === 'global' ? 'global error rate' : 'compare cohorts')} />
      </>}>
      <CanaryScene share={share} cohort={cohort} />
    </Movie3D>
  );
}

/* ---------- 2. rolling update ---------- */
function RollingScene({ startup }: { startup: number }) {
  const t = useSceneTime();
  const ticks = useMemo(() => rolling(10, 2, 1, startup), [startup]);
  const k = Math.min(ticks.length - 1, Math.floor(seg(t, 0.2, 6.2) * ticks.length));
  const s = ticks[k];
  const pods = [
    ...Array(s.oldReady).fill('old'), ...Array(s.newReady).fill('new'), ...Array(s.newStarting).fill('start'),
  ] as ('old' | 'new' | 'start')[];
  return (
    <group>
      <Label position={[0, 1.95, 0]} size={0.14} color="#334155">replicas 10, maxSurge 2, maxUnavailable 1</Label>
      <Label position={[0, 1.55, 0]} size={0.11} color="#475569">v1 = old pod, v2 = new pod, boot = starting, faded = free surge slot</Label>
      {Array.from({ length: 12 }, (_, i) => {
        const kind = pods[i];
        return <Sd2Tile key={`pod${i}`} p={[-3.85 + i * 0.7, 0.8, 0]} w={0.6} h={0.9} color={!kind ? '#f8fafc' : kind === 'old' ? '#cbd5e1' : kind === 'new' ? '#86efac' : '#fde68a'}
          text={!kind ? '' : kind === 'old' ? 'v1' : kind === 'new' ? 'v2' : 'boot'} size={0.12} opacity={kind ? 1 : 0.4} />;
      })}
      <Label position={[0, -0.2, 0]} size={0.15} color="#0f172a">{`tick ${s.t}: ready ${s.ready} (old ${s.oldReady} + new ${s.newReady}), pods running ${s.total}`}</Label>
      <Label position={[0, -0.7, 0]} size={0.14} color="#475569">{`the controller never lets ready fall below ${Math.min(...ticks.map((x) => x.ready))} or pods exceed ${Math.max(...ticks.map((x) => x.total))}`}</Label>
      <Label position={[0, -1.3, 0]} size={0.15} color="#334155">{`rollout finishes after ${ticks.length} ticks (new pod ready ${startup} ticks after start)`}</Label>
    </group>
  );
}
export function Sd2RollingMovie() {
  const [st, setSt] = useState(3);
  return (
    <Movie3D key={st} duration={6.6} camera={[0, 0, 10.4]} caption={() => 'Surge new pods, retire old while ready'}
      controls={<Sd2Pills label="Startup time" options={[3, 8]} value={st} onChange={setSt} names={(v) => `startup ${v} ticks`} />}>
      <RollingScene startup={st} />
    </Movie3D>
  );
}
