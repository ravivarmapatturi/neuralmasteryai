/** Routing and the supervisor: a similarity router, the supervisor loop, and model cascades. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball, Bars, Label } from '../mech';
import { MODEL_ROUTING, ROUTED, SUP, THRESHOLD } from './RoutingSim';

export { MODEL_ROUTING, ROUTED, SUP, THRESHOLD } from './RoutingSim';

const RC: Record<string, string> = { billing: '#2563eb', technical: '#dc2626', sales: '#16a34a' };

/* ---------- 1. a similarity router ---------- */
function RouterScene({ i }: { i: number }) {
  const t = useSceneTime();
  const r = ROUTED[i];
  const keys = Object.keys(r.scores);
  const S = 9; // scene units per similarity unit
  const thrY = -1.6 + THRESHOLD * S;
  const ok = r.got === r.expected || (r.expected.includes('+') && r.expected.includes(r.got));
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.15} color="#0f172a">{`"${r.text}"`}</Label>
      <Bars values={keys.map((k) => r.scores[k])} labels={keys} x={-0.8} y={-1.6} width={0.9} gap={0.7} maxH={0.33 * S} scaleMax={0.33} colors={keys.map((k) => RC[k])} grow={seg(t, 0.2, 1.2)} fmt={(v) => v.toFixed(2)} />
      <mesh position={[-0.8, thrY, 0.2]}><boxGeometry args={[4.4, 0.025, 0.02]} /><meshStandardMaterial color="#f59e0b" /></mesh>
      <Label position={[-3.25, thrY, 0]} size={0.12} color="#b45309" anchorX="right">{`threshold ${THRESHOLD}`}</Label>
      <group position={[3.2, 0.2, 0]}>
        <Label position={[0, 0.4, 0]} size={0.14} color="#334155">{`routed to: ${r.got}`}</Label>
        <Label position={[0, 0.0, 0]} size={0.13} color="#475569">{`expected: ${r.expected}`}</Label>
        <Label position={[0, -0.4, 0]} size={0.14} color={ok ? '#15803d' : '#b91c1c'}>{r.got === 'fallback' ? 'below threshold → fallback' : ok ? (r.expected.includes('+') ? 'only half handled' : 'correct') : 'wrong specialist'}</Label>
      </group>
    </group>
  );
}
export function RouterMovie() {
  const [i, setI] = useState(6);
  return (
    <Movie3D key={i} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Cosine similarity to each route\'s example centroid (toy character-trigram vectors)'}
      controls={<div className="lsn-pills" role="group" aria-label="Request">{ROUTED.map((r, k) => <button key={r.text} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{`#${k + 1}`}</button>)}</div>}>
      <RouterScene i={i} />
    </Movie3D>
  );
}

/* ---------- 2. the supervisor loop ---------- */
const NP: Record<string, [number, number, number]> = { supervisor: [0, 0.6, 0], billing: [-2.8, -1.2, 0], technical: [2.8, -1.2, 0] };
function SupervisorScene() {
  const t = useSceneTime();
  const k = Math.min(SUP.log.length, Math.floor(seg(t, 0.3, 6.3) * (SUP.log.length + 0.999)));
  const cur = SUP.log[k - 1];
  const found = SUP.log.slice(0, k).filter((x) => x !== 'supervisor');
  return (
    <group>
      {(['billing', 'technical'] as const).map((n) => (
        <group key={n}>
          <Arrow from={[NP.supervisor[0] + (n === 'billing' ? -0.3 : 0.3), 0.35, 0]} to={[NP[n][0] + (n === 'billing' ? 0.3 : -0.3), -0.95, 0]} color={cur === n ? '#f59e0b' : '#cbd5e1'} width={cur === n ? 4 : 2} head={0.16} />
          <Ball position={NP[n]} r={0.3} color={found.includes(n) ? RC[n] : '#94a3b8'} glow={cur === n ? 0.8 : 0} />
          <Label position={[NP[n][0], NP[n][1] - 0.5, 0]} size={0.13} color="#334155">{n}</Label>
          {found.includes(n) && <Label position={[NP[n][0], NP[n][1] - 0.85, 0]} size={0.12} color={RC[n]}>{SUP.findings.find((f) => f.startsWith(n))!.split(': ')[1]}</Label>}
        </group>
      ))}
      <Ball position={NP.supervisor} r={0.36} color="#7c3aed" glow={cur === 'supervisor' ? 0.9 : 0} />
      <Label position={[0, 1.2, 0]} size={0.14} color="#5b21b6">supervisor: re-decides after every result</Label>
      <Label position={[0, 1.85, 0]} size={0.14} color="#0f172a">"I was charged, and now the export button crashes"</Label>
      <Label position={[0, -2.45, 0]} size={0.14} color="#0f172a">{`supervisor calls ${SUP.log.slice(0, k).filter((x) => x === 'supervisor').length} · specialist calls ${found.length}${k === SUP.log.length ? ' · both halves answered' : ''}`}</Label>
    </group>
  );
}
export function SupervisorMovie() {
  return (
    <Movie3D duration={7} camera={[0, 0.2, 9.6]} caption={(t) => (t < 6.4 ? 'Each specialist\'s result goes back to the supervisor, which chooses the next step' : 'Nothing left unanswered: the supervisor finishes')}>
      <SupervisorScene />
    </Movie3D>
  );
}

/* ---------- 3. routing between models ---------- */
const POL = [['all big', 'big'], ['all small', 'small'], ['cascade', 'cascade']] as const;
function ModelScene() {
  const t = useSceneTime();
  const g = seg(t, 0.2, 1.4);
  const v = POL.map(([, k]) => MODEL_ROUTING[k]);
  return (
    <group>
      <Label position={[-2.4, 2.0, 0]} size={0.14} color="#334155">quality (share answered correctly)</Label>
      <Bars values={v.map((x) => x.quality)} labels={POL.map(([l]) => l)} x={-2.4} y={-1.6} width={0.7} gap={0.45} maxH={3.0} scaleMax={1} colors={['#7c3aed', '#94a3b8', '#16a34a']} grow={g} fmt={(x) => `${(x * 100).toFixed(1)}%`} />
      <Label position={[2.4, 2.0, 0]} size={0.14} color="#334155">cost per request (small = 1)</Label>
      <Bars values={v.map((x) => x.cost)} labels={POL.map(([l]) => l)} x={2.4} y={-1.6} width={0.7} gap={0.45} maxH={3.0} scaleMax={15} colors={['#7c3aed', '#94a3b8', '#16a34a']} grow={g} fmt={(x) => x.toFixed(2)} />
    </group>
  );
}
export function ModelMovie() {
  return (
    <Movie3D duration={1.6} camera={[0, 0.2, 9.6]} caption={() => `Cascade: small model first, escalate when a check rejects (${(MODEL_ROUTING.cascade.escalated * 100).toFixed(1)}% escalated, 10,000 simulated requests)`}>
      <ModelScene />
    </Movie3D>
  );
}
