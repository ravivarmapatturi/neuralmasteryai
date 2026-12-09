/** No-code builders: a workflow stored as data, walked by a real interpreter; silent drops at a switch. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball, Label } from '../mech';
import { DROPPED, EMAILS, OUTCOMES, VARIANTS, type Variant } from './NoCodeSim';

export { DROPPED, OUTCOMES } from './NoCodeSim';

const POS: Record<string, [number, number, number]> = {
  'New email': [-4.0, 0, 0], Classify: [-2.2, 0, 0], Route: [-0.4, 0, 0],
  'Post to #billing': [2.4, 1.3, 0], 'Open bug ticket': [2.4, 0, 0], 'Human inbox': [2.4, -1.3, 0],
};
const COL: Record<string, string> = { trigger: '#64748b', llm: '#7c3aed', switch: '#f59e0b', slack: '#2563eb', ticket: '#dc2626' };
const pills = (v: Variant, set: (x: Variant) => void) => (
  <div className="lsn-pills" role="group" aria-label="Workflow version">{(Object.keys(VARIANTS) as Variant[]).map((k) => <button key={k} type="button" aria-pressed={v === k} onClick={() => set(k)}>{k}</button>)}</div>
);

function CanvasScene({ v }: { v: Variant }) {
  const t = useSceneTime();
  const wf = VARIANTS[v];
  const per = 2.2, k = Math.min(EMAILS.length - 1, Math.floor(t / per));
  const o = OUTCOMES[v][k];
  const p = seg(t - k * per, 0.1, 1.6) * (o.trace.length - 1);
  const a = Math.floor(p), f = p - a;
  const A = POS[o.trace[a]], B = POS[o.trace[Math.min(a + 1, o.trace.length - 1)]];
  const tok: [number, number, number] = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f + 0.45, 0.3];
  const edges: [string, string, string?][] = [['New email', 'Classify'], ['Classify', 'Route']];
  Object.entries(wf.connections.Route as Record<string, string>).forEach(([lab, to]) => edges.push(['Route', to, lab]));
  const done = p >= o.trace.length - 1.001;
  return (
    <group>
      {edges.map(([x, y, lab]) => (
        <group key={`${x}-${y}`}>
          <Arrow from={[POS[x][0] + 0.35, POS[x][1], 0]} to={[POS[y][0] - 0.35, POS[y][1], 0]} color="#94a3b8" width={2} head={0.15} />
          {lab && <Label position={[(POS[x][0] + POS[y][0]) / 2 + 0.1, (POS[x][1] + POS[y][1]) / 2 + 0.2, 0]} size={0.12} color="#b45309">{lab}</Label>}
        </group>
      ))}
      {wf.nodes.map((n) => (
        <group key={n.name}>
          <mesh position={POS[n.name]}><boxGeometry args={[0.6, 0.6, 0.3]} /><meshStandardMaterial color={COL[n.type]} emissive={o.trace.includes(n.name) ? COL[n.type] : '#000000'} emissiveIntensity={o.trace.includes(n.name) ? 0.35 : 0} /></mesh>
          <Label position={[POS[n.name][0], POS[n.name][1] - 0.5, 0]} size={0.12} color="#334155">{n.name}</Label>
        </group>
      ))}
      <Ball position={tok} r={0.14} color="#f59e0b" glow={0.6} />
      <Label position={[0, 2.0, 0]} size={0.14} color="#0f172a">{`"${o.email}" → label: ${o.label}`}</Label>
      {done && <Label position={[0, -2.2, 0]} size={0.15} color={o.handled ? '#15803d' : '#b91c1c'}>{o.handled ? `handled by ${o.end}` : 'no branch matched: the run ends, no error, nobody told'}</Label>}
    </group>
  );
}
export function CanvasMovie() {
  const [v, setV] = useState<Variant>('original');
  return (
    <Movie3D key={v} duration={EMAILS.length * 2.2} camera={[0, 0.2, 9.6]} caption={() => 'The interpreter walks the stored graph: trigger → model call → switch → integration'} controls={pills(v, setV)}>
      <CanvasScene v={v} />
    </Movie3D>
  );
}

function OutcomeScene() {
  const t = useSceneTime();
  const vs = Object.keys(VARIANTS) as Variant[];
  const g = seg(t, 0.2, 1.4);
  return (
    <group>
      {EMAILS.map((e, j) => <Label key={e} position={[-1.2, 1.2 - j * 0.8, 0]} size={0.12} color="#334155" anchorX="right">{e}</Label>)}
      {vs.map((v, i) => (
        <group key={v}>
          <Label position={[0.0 + i * 1.7, 1.85, 0]} size={0.12} color="#334155">{v}</Label>
          {OUTCOMES[v].map((o, j) => <Ball key={o.email} position={[0.0 + i * 1.7, 1.2 - j * 0.8, 0]} r={0.2} scale={g} color={o.handled ? '#16a34a' : '#dc2626'} />)}
          <Label position={[0.0 + i * 1.7, -2.1, 0]} size={0.13} color={DROPPED[v] ? '#b91c1c' : '#15803d'}>{`${DROPPED[v]} dropped`}</Label>
        </group>
      ))}
    </group>
  );
}
export function OutcomeMovie() {
  return (
    <Movie3D duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Green: reached an action. Red: the switch had no branch, so the run quietly ended'}>
      <OutcomeScene />
    </Movie3D>
  );
}
