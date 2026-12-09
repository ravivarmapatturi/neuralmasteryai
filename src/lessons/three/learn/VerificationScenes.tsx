/** Verification loops: cheap-first funnel, mutation testing, diagnostic envelopes. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars, Label } from '../mech';
import { CHEAP_FIRST, ENV, ENV_BYTES, EXPENSIVE_FIRST, LAYERS, MUTANTS, MUTATION, PATCHES, RAW_BYTES, RAW_LINES } from './VerificationSim';

export { CHEAP_FIRST, ENV, ENV_BYTES, EXPENSIVE_FIRST, FAULT_COUNTS, MUTATION, RAW_BYTES, RAW_LINES } from './VerificationSim';

const FC: Record<string, string> = { 'syntax/type': '#f59e0b', logic: '#dc2626', contract: '#7c3aed', none: '#16a34a' };

/* ---------- 1. the funnel ---------- */
function FunnelScene({ cheap }: { cheap: boolean }) {
  const t = useSceneTime();
  const r = cheap ? CHEAP_FIRST : EXPENSIVE_FIRST;
  const order = cheap ? [0, 1, 2] : [2, 1, 0];
  const g = seg(t, 0.2, 1.8);
  return (
    <group>
      {PATCHES.map((f, i) => <Ball key={i} position={[-4.3 + (i % 10) * 0.2, 1.5 - Math.floor(i / 10) * 0.2, 0]} r={0.07} color={FC[f]} />)}
      <Label position={[-3.4, 1.95, 0]} size={0.12} color="#334155">100 candidate patches</Label>
      {order.map((li, k) => (
        <group key={li} position={[-0.6 + k * 1.9, 0, 0]}>
          <mesh position={[0, 0.9, 0]}><boxGeometry args={[1.4, 0.45, 0.25]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
          <Label position={[0, 0.9, 0.2]} size={0.12} color="#0f172a">{`${LAYERS[li].name} (${LAYERS[li].secs}s)`}</Label>
          <Label position={[0, 0.35, 0]} size={0.12} color="#b91c1c">{`stops ${Math.round(r.stoppedAt[li] * g)}`}</Label>
        </group>
      ))}
      <Label position={[1.3, -0.5, 0]} size={0.13} color="#15803d">{`${r.passed} pass all three layers`}</Label>
      <Label position={[0, -1.6, 0]} size={0.17} color={cheap ? '#15803d' : '#b91c1c'}>{`total verification time: ${Math.round(r.secs * g)} s`}</Label>
      <Label position={[0, -2.1, 0]} size={0.12} color="#475569">orange syntax/type · red logic · purple contract · green good (illustrative timings)</Label>
    </group>
  );
}
export function FunnelMovie() {
  const [cheap, setCheap] = useState(true);
  return (
    <Movie3D key={String(cheap)} duration={2.2} camera={[0, 0.2, 9.6]} caption={() => (cheap ? 'Cheapest layer first, halt at the first failure' : 'Slow behavioural probe first: every broken patch pays 8 s before failing')}
      controls={<div className="lsn-pills" role="group" aria-label="Order">{[['cheap first', true], ['expensive first', false]].map(([l, v]) => <button key={String(l)} type="button" aria-pressed={cheap === v} onClick={() => setCheap(v as boolean)}>{String(l)}</button>)}</div>}>
      <FunnelScene cheap={cheap} />
    </Movie3D>
  );
}

/* ---------- 2. mutation testing ---------- */
function MutationScene({ i }: { i: number }) {
  const t = useSceneTime();
  const m = MUTATION[i];
  const n = Math.floor(seg(t, 0.3, 2.8) * (MUTANTS.length + 0.999));
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.13} color="#334155">{'price(p, q) = q >= 10 ? p·q·0.9 : p·q   — tests: ' + m.suite}</Label>
      {MUTANTS.map((mu, k) => (
        <group key={mu.name} position={[-3.6 + k * 1.8, 0.2, 0]}>
          <Ball position={[0, 0, 0]} r={0.32} color={k >= n ? '#94a3b8' : m.killed[k] ? '#16a34a' : '#dc2626'} />
          <Label position={[0, 0.55, 0]} size={0.12} color="#334155">{mu.name}</Label>
          {k < n && <Label position={[0, -0.55, 0]} size={0.12} color={m.killed[k] ? '#15803d' : '#b91c1c'}>{m.killed[k] ? 'killed' : 'survived'}</Label>}
        </group>
      ))}
      {n >= MUTANTS.length && <Label position={[0, -1.7, 0]} size={0.16} color={m.score === MUTANTS.length ? '#15803d' : '#b91c1c'}>{`mutation score ${m.score} / ${MUTANTS.length}; passes the real code: ${m.passesOriginal}`}</Label>}
    </group>
  );
}
export function MutationMovie() {
  const [i, setI] = useState(0);
  return (
    <Movie3D key={i} duration={3.2} camera={[0, 0.2, 9.6]} caption={() => 'Plant a fault; if the tests still pass, they were not testing it'}
      controls={<div className="lsn-pills" role="group" aria-label="Test suite">{MUTATION.map((m, k) => <button key={m.suite} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{m.suite}</button>)}</div>}>
      <MutationScene i={i} />
    </Movie3D>
  );
}

/* ---------- 3. the diagnostic envelope ---------- */
function EnvelopeScene() {
  const t = useSceneTime();
  const g = seg(t, 0.6, 2.0);
  return (
    <group>
      <Bars values={[RAW_BYTES, ENV_BYTES]} labels={[`raw pytest (${RAW_LINES} lines)`, 'envelope']} x={-2.2} y={-1.9} width={1.0} gap={1.0} maxH={3.2} scaleMax={RAW_BYTES} colors={['#94a3b8', '#16a34a']} grow={g} fmt={(v) => `${v} B`} />
      <group position={[2.6, 0.9, 0]}>
        <Label position={[0, 0.5, 0]} size={0.13} color="#334155">kept by three regexes:</Label>
        <Label position={[0, 0.1, 0]} size={0.12} color="#1e40af">{`test: ${ENV.test}`}</Label>
        <Label position={[0, -0.25, 0]} size={0.12} color="#5b21b6">{`at: ${ENV.location}`}</Label>
        <Label position={[0, -0.6, 0]} size={0.12} color="#b91c1c" maxWidth={3.6}>{ENV.error}</Label>
      </group>
    </group>
  );
}
export function EnvelopeMovie() {
  return (
    <Movie3D duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'Parse the failure into test, location and error; drop the terminal noise'}>
      <EnvelopeScene />
    </Movie3D>
  );
}
