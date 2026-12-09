/** Scenes for lc-pipeline-orchestration: idempotent writes, backoff + jitter retry storm, cache keys. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Curve, Graph, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { DAY_ROWS, TASKS, cacheKeys, rowsAfterRuns, reruns, storm, type Change } from './OpsPipelineSim';

/* ---------- 1. idempotency ---------- */
function IdemScene({ mode }: { mode: 'append' | 'overwrite' }) {
  const t = useSceneTime();
  const rows = rowsAfterRuns(3, mode);
  const k = Math.min(3, Math.floor(seg(t, 0.3, 3.3) * 3) + 1);
  const why = ['first run', 'retry after a timeout', 'manual rerun after a fix'];
  return (
    <group>
      <Bars values={rows.slice(0, k)} labels={why.slice(0, k)} x={-0.8} y={-1.6} width={1.1} gap={1.0} maxH={3.0} scaleMax={1800}
        colors={rows.slice(0, k).map((v) => (v > DAY_ROWS ? '#dc2626' : '#16a34a'))} fmt={(v) => `${v} rows`} />
      <Label position={[0, 2.0, 0]} size={0.15} color="#334155">{mode === 'append' ? "INSERT INTO features SELECT … WHERE day = '2026-10-22'" : 'overwrite s3://features/day=2026-10-22/'}</Label>
      <Label position={[3.5, 0.6, 0]} size={0.15} color={mode === 'append' ? '#dc2626' : '#15803d'}>{mode === 'append' ? `${rows[k - 1] / DAY_ROWS}× the real data` : 'same result every time'}</Label>
    </group>
  );
}
export function IdemMovie() {
  const [m, setM] = useState<'append' | 'overwrite'>('append');
  return (
    <Movie3D key={m} duration={3.8} camera={[0, 0.2, 9.6]} caption={() => 'The same task for logical date 2026-10-22 runs three times'}
      controls={<Pills label="Write mode" options={['append', 'overwrite'] as const} value={m} onChange={setM} fmt={(v) => (v === 'append' ? 'INSERT (append)' : 'overwrite partition')} />}>
      <IdemScene mode={m} />
    </Movie3D>
  );
}

/* ---------- 2. retry storm ---------- */
const SF: Frame = { ox: -4.0, oy: -1.7, sx: 7.6 / 480, sy: 3.3 / 200, xMax: 480, yMax: 200 };
function StormScene({ jitter }: { jitter: boolean }) {
  const t = useSceneTime();
  const s = useMemo(() => storm(jitter), [jitter]);
  const now = seg(t, 0.2, 4.5) * 480;
  return (
    <group>
      <Plot2D f={SF} xTicks={[30, 90, 210, 450]} yTicks={[50, 100, 150, 200]} xLabel="seconds after the database restart" yLabel="retries arriving in that second" />
      <Curve f={SF} fn={() => 15} color="#16a34a" dashed />
      <Label position={fp(SF, 470, 28)} size={0.12} color="#15803d" anchorX="right">database admits 15/s</Label>
      {s.load.slice(0, Math.floor(now) + 1).map((v, i) => (v > 0 ? (
        <mesh key={`l${i}`} position={fp(SF, i, v / 2)}><boxGeometry args={[Math.max(0.03, SF.sx), v * SF.sy, 0.05]} /><meshBasicMaterial color={v > 15 ? '#dc2626' : '#2563eb'} /></mesh>
      ) : null))}
      <Label position={[1.4, 1.9, 0]} size={0.15} color={s.dead ? '#dc2626' : '#15803d'}>{`200 tasks: ${s.ok} succeed, ${s.dead} give up after 4 retries`}</Label>
    </group>
  );
}
export function StormMovie() {
  const [j, setJ] = useState(false);
  return (
    <Movie3D key={String(j)} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'delay = min(300 s, 30 s · 2ⁿ); jitter waits a random time up to that delay'}
      controls={<Pills label="Jitter" options={[false, true]} value={j} onChange={setJ} fmt={(v) => (v ? 'full jitter' : 'no jitter')} />}>
      <StormScene jitter={j} />
    </Movie3D>
  );
}

/* ---------- 3. cache keys ---------- */
function CacheScene({ change }: { change: Change }) {
  const t = useSceneTime();
  const rr = reruns(change), keys = cacheKeys(change);
  const k = Math.floor(seg(t, 0.3, 3.3) * TASKS.length + 0.001);
  const xs = [-3.3, -1.1, 1.1, 3.3];
  return (
    <group>
      <Graph nodes={TASKS.map((n, i) => ({ id: n, pos: [xs[i], 0.4, 0], label: String(i + 1), color: i < k ? (rr[i] ? '#dc2626' : '#16a34a') : '#94a3b8' }))}
        edges={[0, 1, 2].map((i) => ({ a: TASKS[i], b: TASKS[i + 1], directed: true }))} nodeR={0.34} />
      {TASKS.map((n, i) => (
        <group key={n}>
          <Label position={[xs[i], 1.1, 0]} size={0.15} color="#334155">{n}</Label>
          <Label position={[xs[i], -0.3, 0]} size={0.12} color="#64748b">{`key ${keys[i]}`}</Label>
          {i < k && <Label position={[xs[i], -0.65, 0]} size={0.14} color={rr[i] ? '#dc2626' : '#15803d'}>{rr[i] ? 'rerun' : 'cache hit'}</Label>}
        </group>
      ))}
      <Label position={[0, -1.7, 0]} size={0.14} color="#475569">key = hash(code version + parameters + upstream key): a change flows to every task downstream</Label>
    </group>
  );
}
export function CacheMovie() {
  const [c, setC] = useState<Change>('feature code');
  return (
    <Movie3D key={c} duration={3.6} camera={[0, 0.2, 9.6]} caption={() => `Changed: ${c}`}
      controls={<Pills label="Change" options={['nothing', 'new data', 'feature code', 'train params'] as const} value={c} onChange={setC} />}>
      <CacheScene change={c} />
    </Movie3D>
  );
}
