/** State continuity: two-pass compaction, crash-safe atomic writes, resuming from an on-disk checklist. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars, Label } from '../mech';
import { COMPACT, CRASH, HISTORY, NEXT, STATE } from './StateContinuitySim';

export { COMPACT, CRASH, NEXT } from './StateContinuitySim';

/* ---------- 1. two-pass compaction ---------- */
const RC: Record<string, string> = { system: '#64748b', user: '#2563eb', tool: '#f59e0b', agent: '#7c3aed' };
function CompactScene({ pass }: { pass: number }) {
  const t = useSceneTime();
  const vals = [COMPACT.raw, COMPACT.pass1, COMPACT.pass2][pass];
  const g = seg(t, 0.2, 1.4);
  const H = 3.2 / 380;
  return (
    <group>
      {HISTORY.map((m, i) => {
        const h = Math.max(0.03, vals[i] * H * g);
        return (
          <group key={i} position={[-3.6 + i * 1.2, -1.8, 0]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.7, h, 0.3]} /><meshStandardMaterial color={RC[m.role]} /></mesh>
            <Label position={[0, h + 0.2, 0]} size={0.12} color="#334155">{`${vals[i]}`}</Label>
            <Label position={[0, -0.25, 0]} size={0.12} color="#475569">{m.role}</Label>
          </group>
        );
      })}
      <Label position={[0, 2.0, 0]} size={0.15} color={COMPACT.totals[pass] <= COMPACT.budget ? '#15803d' : '#b91c1c'}>{`history total: ${COMPACT.totals[pass]} tokens (budget ${COMPACT.budget})`}</Label>
    </group>
  );
}
export function CompactMovie() {
  const [p, setP] = useState(0);
  return (
    <Movie3D key={p} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => (p === 0 ? 'Six turns; two verbose pytest logs dominate' : p === 1 ? 'Pass 1: tool traces older than the last two turns become one marker' : 'Pass 2: still over budget, so long recent traces shrink too')}
      controls={<div className="lsn-pills" role="group" aria-label="Pass">{['raw', 'pass 1', 'pass 2'].map((l, k) => <button key={l} type="button" aria-pressed={p === k} onClick={() => setP(k)}>{l}</button>)}</div>}>
      <CompactScene pass={p} />
    </Movie3D>
  );
}

/* ---------- 2. crash during a write ---------- */
function CrashScene({ atomic }: { atomic: boolean }) {
  const t = useSceneTime();
  const r = atomic ? CRASH.atomic : CRASH.direct;
  const g = seg(t, 0.2, 1.6);
  return (
    <group>
      <Bars values={[r.corrupt, r.old, r.fresh]} labels={['unparseable', 'previous state', 'new state']} x={0} y={-1.8} width={1.0} gap={1.0} maxH={3.3} scaleMax={1000} colors={['#dc2626', '#2563eb', '#16a34a']} grow={g} fmt={(v) => `${v}`} />
      <Label position={[0, 2.05, 0]} size={0.14} color="#334155">{`${r.n} simulated crashes at a random byte while updating feature_list.json`}</Label>
    </group>
  );
}
export function CrashMovie() {
  const [atomic, setAtomic] = useState(false);
  return (
    <Movie3D key={String(atomic)} duration={2} camera={[0, 0.2, 9.6]} caption={() => (atomic ? 'Write a temp file, fsync, os.replace: the target is always a whole file' : 'Overwrite in place: a crash leaves truncated JSON')}
      controls={<div className="lsn-pills" role="group" aria-label="Write method">{[['direct overwrite', false], ['temp + rename', true]].map(([l, v]) => <button key={String(l)} type="button" aria-pressed={atomic === v} onClick={() => setAtomic(v as boolean)}>{String(l)}</button>)}</div>}>
      <CrashScene atomic={atomic} />
    </Movie3D>
  );
}

/* ---------- 3. resume from the file ---------- */
const SC: Record<string, string> = { passed: '#16a34a', in_progress: '#f59e0b', pending: '#94a3b8' };
function ResumeScene() {
  const t = useSceneTime();
  const scan = Math.floor(seg(t, 1.0, 3.5) * (STATE.checklist.length + 0.999));
  return (
    <group>
      <Label position={[-1.5, 2.0, 0]} size={0.14} color="#334155">fresh session, empty context: read feature_list.json</Label>
      {STATE.checklist.map((c, i) => {
        const isNext = c.id === NEXT && scan > i;
        return (
          <group key={c.id} position={[-2.6, 1.1 - i * 0.8, 0]}>
            <Ball position={[0, 0, 0]} r={0.2} color={SC[c.status]} glow={isNext ? 0.9 : 0} />
            <Label position={[0.4, 0, 0]} size={0.13} color="#0f172a" anchorX="left">{`${c.id}: ${c.status}`}</Label>
            {scan > i && <Label position={[4.4, 0, 0]} size={0.12} color={isNext ? '#b45309' : '#15803d'} anchorX="right">{c.status === 'passed' ? 'skip, already passed' : isNext ? '← resume here' : ''}</Label>}
          </group>
        );
      })}
    </group>
  );
}
export function ResumeMovie() {
  return (
    <Movie3D duration={4} camera={[0, 0.2, 9.6]} caption={() => 'The file, not a summary, says what is done: nothing redone, nothing reverted'}>
      <ResumeScene />
    </Movie3D>
  );
}
