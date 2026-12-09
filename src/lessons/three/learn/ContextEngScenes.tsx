/** Context engineering: compress strategies over a 30-call session, skills progressive disclosure, cache-friendly ordering. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Label } from '../mech';
import { CACHE, CALLS, LIMIT, SESSIONS, SKILL_N, type Strategy } from './ContextEngSim';

export { CACHE, SESSIONS, SKILL_N } from './ContextEngSim';

/* ---------- 1. a session's context, call by call ---------- */
const SC: Record<Strategy, string> = { none: '#dc2626', trim: '#2563eb', compact: '#16a34a' };
function SessionScene({ s }: { s: Strategy }) {
  const t = useSceneTime();
  const run = SESSIONS[s];
  const n = Math.floor(seg(t, 0.2, 5.2) * CALLS);
  const H = 3.6 / 170000, x0 = -4.2, dx = 0.27, y0 = -2.0;
  return (
    <group>
      {run.ctx.slice(0, n).map((v, c) => (
        <mesh key={c} position={[x0 + c * dx, y0 + (v * H) / 2, 0]}><boxGeometry args={[0.2, v * H, 0.2]} /><meshStandardMaterial color={SC[s]} /></mesh>
      ))}
      <mesh position={[x0 + (CALLS * dx) / 2 - 0.1, y0 + LIMIT * H, 0.15]}><boxGeometry args={[CALLS * dx, 0.02, 0.02]} /><meshStandardMaterial color="#f59e0b" /></mesh>
      <Label position={[x0 + CALLS * dx, y0 + LIMIT * H + 0.18, 0]} size={0.12} color="#b45309" anchorX="right">60K: compaction trigger</Label>
      <Label position={[x0, y0 - 0.25, 0]} size={0.12} color="#64748b" anchorX="left">call 1</Label>
      <Label position={[x0 + (CALLS - 1) * dx, y0 - 0.25, 0]} size={0.12} color="#64748b">call 30</Label>
      <group position={[-1.6, 1.9, 0]}>
        <Label position={[0, 0, 0]} size={0.14} color="#0f172a">{`context now ${n ? (run.ctx[n - 1] / 1000).toFixed(1) : '0'}K · peak ${(run.peak / 1000).toFixed(0)}K`}</Label>
        <Label position={[0, -0.35, 0]} size={0.13} color="#475569">{`input tokens over 30 calls: ${(run.total / 1e6).toFixed(2)}M${s === 'compact' ? ` · ${run.compactions} compactions` : ''}`}</Label>
      </group>
    </group>
  );
}
export function SessionMovie() {
  const [s, setS] = useState<Strategy>('none');
  return (
    <Movie3D key={s} duration={5.6} camera={[0, 0.2, 9.6]} caption={() => (s === 'none' ? 'Every call adds a 5K file read and re-sends everything' : s === 'trim' ? 'Trim: tool results older than 3 calls become a 60-token placeholder' : 'Compact: near the limit, summarise to 4K and continue')}
      controls={<div className="lsn-pills" role="group" aria-label="Strategy">{(['none', 'trim', 'compact'] as Strategy[]).map((v) => <button key={v} type="button" aria-pressed={s === v} onClick={() => setS(v)}>{v === 'none' ? 'keep everything' : v}</button>)}</div>}>
      <SessionScene s={s} />
    </Movie3D>
  );
}

/* ---------- 2. skills: progressive disclosure ---------- */
function SkillsScene({ i }: { i: number }) {
  const t = useSceneTime();
  const r = SKILL_N[i];
  return (
    <group>
      <Bars values={[r.always, r.index, r.loaded]} labels={['all bodies always', 'descriptions only', 'after loading one']} x={0} y={-1.8} width={1.0} gap={1.0} maxH={3.4} scaleMax={56000} colors={['#dc2626', '#16a34a', '#2563eb']} grow={seg(t, 0.2, 1.4)} fmt={(v) => `${v.toLocaleString('en-US')} tok`} />
      <Label position={[0, 2.1, 0]} size={0.14} color="#334155">{`${r.n} skills: tokens in the prompt on every call`}</Label>
    </group>
  );
}
export function SkillsMovie() {
  const [i, setI] = useState(2);
  return (
    <Movie3D key={i} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'Stage 1 loads ~100 tokens per skill; stage 2 loads one body when a task matches its description'}
      controls={<div className="lsn-pills" role="group" aria-label="Skills">{SKILL_N.map((r, k) => <button key={r.n} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{`${r.n} skills`}</button>)}</div>}>
      <SkillsScene i={i} />
    </Movie3D>
  );
}

/* ---------- 3. cache-friendly ordering ---------- */
function CacheScene({ stable }: { stable: boolean }) {
  const t = useSceneTime();
  const c = stable ? CACHE.stable : CACHE.broken;
  const blocks = stable ? [['system', '#64748b'], ['tools', '#7c3aed'], ['history', '#2563eb'], ['new turn + date', '#f59e0b']] : [['date', '#f59e0b'], ['system', '#64748b'], ['tools', '#7c3aed'], ['history', '#2563eb'], ['new turn', '#f59e0b']];
  return (
    <group>
      {blocks.map(([l, col], k) => {
        const cached = stable && k < 3;
        return (
          <group key={l} position={[-3.6 + k * 1.75, 1.2, 0]}>
            <mesh><boxGeometry args={[1.6, 0.6, 0.25]} /><meshStandardMaterial color={col} transparent opacity={cached ? 0.45 : 1} /></mesh>
            <Label position={[0, 0.5, 0]} size={0.13} color="#334155">{l}</Label>
            <Label position={[0, -0.5, 0]} size={0.12} color={cached ? '#15803d' : '#b91c1c'}>{cached ? 'cache hit (10%)' : 'full price'}</Label>
          </group>
        );
      })}
      <Bars values={[c.raw, c.billed]} labels={['tokens sent', 'billed equivalent']} x={0} y={-2.0} width={1.0} gap={1.4} maxH={2.0} scaleMax={620000} colors={['#94a3b8', stable ? '#16a34a' : '#dc2626']} grow={seg(t, 0.4, 1.6)} fmt={(v) => `${(v / 1000).toFixed(0)}K`} />
    </group>
  );
}
export function CacheMovie() {
  const [stable, setStable] = useState(true);
  return (
    <Movie3D key={String(stable)} duration={2} camera={[0, 0.2, 9.6]} caption={() => (stable ? 'Stable first, changing last: each call re-uses the previous prefix' : 'A timestamp at the top changes the first token, so nothing after it is cached')}
      controls={<div className="lsn-pills" role="group" aria-label="Order">{[['stable first', true], ['date first', false]].map(([l, v]) => <button key={String(l)} type="button" aria-pressed={stable === v} onClick={() => setStable(v as boolean)}>{String(l)}</button>)}</div>}>
      <CacheScene stable={stable} />
    </Movie3D>
  );
}
