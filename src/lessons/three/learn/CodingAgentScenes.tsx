/** Agentic coding: the tool loop on a real in-memory repo, example vs property tests, parallel attempts. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball, Bars, Label } from '../mech';
import { CHECKS, FIXES, LOOP, PASS_AT } from './CodingAgentSim';

export { CHECKS, LOOP, PASS_AT } from './CodingAgentSim';

/* ---------- 1. the loop, run ---------- */
const TOOLS: Record<string, { pos: [number, number, number]; col: string }> = {
  run_tests: { pos: [-3.6, 1.2, 0], col: '#16a34a' }, grep: { pos: [-1.6, 1.2, 0], col: '#2563eb' },
  read: { pos: [-1.6, -0.8, 0], col: '#7c3aed' }, edit: { pos: [-3.6, -0.8, 0], col: '#f59e0b' },
};
function LoopScene() {
  const t = useSceneTime();
  const n = Math.min(LOOP.length, Math.floor(seg(t, 0.3, 7.3) * (LOOP.length + 0.999)));
  const cur = LOOP[n - 1];
  const prev = LOOP[n - 2];
  return (
    <group>
      {Object.entries(TOOLS).map(([k, v]) => (
        <group key={k}>
          <Ball position={v.pos} r={0.34} color={v.col} glow={cur?.tool === k ? 0.9 : 0} />
          <Label position={[v.pos[0], v.pos[1] - 0.55, 0]} size={0.13} color="#334155">{k}</Label>
        </group>
      ))}
      {cur && prev && prev.tool !== cur.tool && <Arrow from={TOOLS[prev.tool].pos} to={TOOLS[cur.tool].pos} color="#f59e0b" width={3} head={0.18} />}
      {LOOP.slice(0, n).map((s, i) => (
        <Label key={i} position={[-0.5, 1.9 - i * 0.55, 0]} size={0.12} color={s.out.startsWith('FAILED') || s.out.startsWith('error') ? '#b91c1c' : s.out === 'OK' ? '#15803d' : '#334155'} anchorX="left">{`${i + 1}. ${s.tool}(${s.args}) → ${s.out}`}</Label>
      ))}
      {n === LOOP.length && <Label position={[-2.6, -2.1, 0]} size={0.14} color="#15803d">tests pass: the check is satisfied, the agent stops</Label>}
    </group>
  );
}
export function LoopMovie() {
  return (
    <Movie3D duration={8} camera={[0, 0.2, 9.6]} caption={(t) => (t < 3 ? 'Start from the failing test; its message points at the bug' : t < 5.5 ? 'An edit must match exactly once: ambiguous edits are refused' : 'Re-run the test: the agent stops only on a real pass')}>
      <LoopScene />
    </Movie3D>
  );
}

/* ---------- 2. example test vs property test ---------- */
type Fix = keyof typeof FIXES;
function PropertyScene({ fix }: { fix: Fix }) {
  const t = useSceneTime();
  const c = CHECKS[fix];
  const shown = Math.floor(seg(t, 0.6, 3.6) * c.cases.length);
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.13} color="#334155">{FIXES[fix]}</Label>
      <Label position={[-2.8, 1.4, 0]} size={0.14} color={c.example ? '#15803d' : '#b91c1c'}>{`example test 200, 10 → 180: ${c.example ? 'pass' : 'fail'}`}</Label>
      <Label position={[1.9, 1.4, 0]} size={0.14} color="#334155">{`property: f(p, q) = p·(1 − q/100), ${c.cases.length} random inputs`}</Label>
      {c.cases.slice(0, shown).map((k, i) => (
        <Ball key={i} position={[-3.6 + (i % 10) * 0.8, 0.6 - Math.floor(i / 10) * 0.7, 0]} r={0.16} color={k.ok ? '#16a34a' : '#dc2626'} />
      ))}
      {shown === c.cases.length && <Label position={[0, -2.3, 0]} size={0.15} color={c.passed === c.cases.length ? '#15803d' : '#b91c1c'}>{`property holds on ${c.passed} of ${c.cases.length}`}</Label>}
    </group>
  );
}
export function PropertyMovie() {
  const [fix, setFix] = useState<Fix>('hard-coded');
  return (
    <Movie3D key={fix} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'A fixed example can be satisfied by a wrong fix; a property is checked on many inputs'}
      controls={<div className="lsn-pills" role="group" aria-label="Fix">{(Object.keys(FIXES) as Fix[]).map((f) => <button key={f} type="button" aria-pressed={fix === f} onClick={() => setFix(f)}>{`${f} fix`}</button>)}</div>}>
      <PropertyScene fix={fix} />
    </Movie3D>
  );
}

/* ---------- 3. parallel attempts ---------- */
function ParallelScene({ i }: { i: number }) {
  const t = useSceneTime();
  const r = PASS_AT[i];
  return (
    <group>
      <Bars values={r.rows.map((x) => x.ok)} labels={r.rows.map((x) => `${x.k} attempt${x.k > 1 ? 's' : ''}`)} x={0} y={-1.8} width={0.9} gap={0.8} maxH={3.4} scaleMax={1} colors="#2563eb" grow={seg(t, 0.2, 1.4)} fmt={(v) => `${(v * 100).toFixed(0)}%`} />
      <Label position={[0, 2.1, 0]} size={0.14} color="#334155">{`P(at least one passes the tests) = 1 − (1 − ${r.p})^k`}</Label>
    </group>
  );
}
export function ParallelMovie() {
  const [i, setI] = useState(0);
  return (
    <Movie3D key={i} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'Independent attempts in parallel, kept only if the tests pass'}
      controls={<div className="lsn-pills" role="group" aria-label="Single-attempt success">{PASS_AT.map((r, k) => <button key={r.p} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{`${r.p * 100}% per attempt`}</button>)}</div>}>
      <ParallelScene i={i} />
    </Movie3D>
  );
}
