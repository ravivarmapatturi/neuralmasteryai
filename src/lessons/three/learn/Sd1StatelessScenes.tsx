/** Stateless services: where the session lives, and blind vs conditional writes from two replicas. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { lookupSession, versionRace, type Store } from './Sd1Sim';

type Route = 'route to A' | 'route to B' | 'restart A, route to A';
function SessionScene({ store, route }: { store: Store; route: Route }) {
  const t = useSceneTime();
  const target = route === 'route to B' ? 'B' : 'A';
  const restarted = route.startsWith('restart');
  const res = lookupSession(store, target, restarted);
  const go = seg(t, 0.3, 1.3);
  const A: [number, number, number] = [-0.2, 1.0, 0], B: [number, number, number] = [-0.2, -0.9, 0];
  const tp = target === 'A' ? A : B;
  return (
    <group>
      <Ball position={[-3.8, 0.05, 0]} r={0.3} color="#7c3aed" label="LB" />
      <Label position={[-3.8, -0.55, 0]} size={0.13} color="#334155">load balancer</Label>
      <Ball position={A} r={0.38} color={restarted ? '#fbbf24' : '#3b82f6'} label="A" />
      <Ball position={B} r={0.38} color="#3b82f6" label="B" />
      {store === 'local' && !restarted && <Label position={[-0.2, 1.65, 0]} size={0.13} color="#1d4ed8">A memory: s7 → alice</Label>}
      {store === 'local' && restarted && <Label position={[-0.2, 1.65, 0]} size={0.13} color="#b45309">A restarted: memory empty</Label>}
      {store === 'shared' && (
        <group>
          <Ball position={[3.2, 0.05, 0]} r={0.42} color="#16a34a" label="DB" />
          <Label position={[3.2, -0.65, 0]} size={0.13} color="#15803d">shared store: s7 → alice</Label>
          <Arrow from={[0.25, 0.85, 0]} to={[2.8, 0.25, 0]} color="#86efac" width={2} />
          <Arrow from={[0.25, -0.75, 0]} to={[2.8, -0.15, 0]} color="#86efac" width={2} />
        </group>
      )}
      {go > 0 && <Arrow from={[-3.45, 0.05, 0]} to={[-3.45 + (tp[0] - 0.4 + 3.45) * go, 0.05 + (tp[1] - 0.05) * go, 0]} color="#7c3aed" />}
      {go >= 1 && (
        <Label position={[0, -2.0, 0]} size={0.18} color={res ? '#15803d' : '#dc2626'}>
          {res ? `cookie s7 → user ${res}` : 'cookie s7 → no session: user logged out'}
        </Label>
      )}
    </group>
  );
}
export function SessionMovie() {
  const [store, setStore] = useState<Store>('local');
  const [route, setRoute] = useState<Route>('route to B');
  return (
    <Movie3D key={`${store}-${route}`} duration={1.8} camera={[0, 0, 10.4]} caption={() => 'Does it work on a different instance?'}
      controls={<>
        <Pills label="Session store" options={['local', 'shared'] as Store[]} value={store} onChange={setStore} fmt={(v) => (v === 'local' ? 'in instance memory' : 'shared store')} />
        <Pills label="Routing" options={['route to A', 'route to B', 'restart A, route to A'] as Route[]} value={route} onChange={setRoute} />
      </>}>
      <SessionScene store={store} route={route} />
    </Movie3D>
  );
}

type Mode = 'blind write' | 'version check';
function VersionScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const r = versionRace(mode === 'version check');
  const rows = [
    { x: -3, y: 1.2, c: '#3b82f6', txt: 'A reads v7 (theme light)' },
    { x: -3, y: 0.4, c: '#f97316', txt: 'B reads v7 (theme light)' },
    { x: 0.6, y: 1.2, c: '#3b82f6', txt: `A writes dark: ${r.log[0].split(': ')[1]}` },
    { x: 0.6, y: 0.4, c: r.log[1].includes('conflict') ? '#16a34a' : '#ef4444', txt: `B writes large: ${r.log[1].split(': ')[1]}` },
  ];
  const k = Math.min(4, Math.floor(t * 1.4) + 1);
  return (
    <group>
      {rows.slice(0, k).map((w, i) => (
        <group key={`w${i}`}>
          <Ball position={[w.x, w.y, 0]} r={0.16} color={w.c} />
          <Label position={[w.x + 0.3, w.y, 0]} size={0.13} color="#334155" anchorX="left">{w.txt}</Label>
        </group>
      ))}
      {k >= 4 && (
        <group>
          <Label position={[0, -0.8, 0]} size={0.18} color={r.final.theme === 'dark' ? '#15803d' : '#dc2626'}>{`stored: theme ${r.final.theme}, v${r.final.version}`}</Label>
          <Label position={[0, -1.25, 0]} size={0.14} color="#475569">{mode === 'blind write' ? "B's old snapshot silently overwrote A's accepted change" : 'B must re-read v8 and decide whether its change still applies'}</Label>
          <Label position={[0, -1.7, 0]} size={0.12} color="#64748b">{mode === 'blind write' ? 'UPDATE sessions SET theme = ? WHERE id = ?' : 'UPDATE sessions SET theme = ?, version = version + 1 WHERE id = ? AND version = 7'}</Label>
        </group>
      )}
    </group>
  );
}
export function VersionMovie() {
  const [m, setM] = useState<Mode>('blind write');
  return (
    <Movie3D key={m} duration={3.2} camera={[0, 0, 10.4]} caption={() => 'Two replicas update one session record'}
      controls={<Pills label="Write rule" options={['blind write', 'version check'] as Mode[]} value={m} onChange={setM} />}>
      <VersionScene mode={m} />
    </Movie3D>
  );
}
