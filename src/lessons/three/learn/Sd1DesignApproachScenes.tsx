/** Design approach: a revocation promise checked second by second against a cache lifetime, and the refill race. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { firstViolation } from './Sd1Sim';

const X0 = -4.2, W = 8.4, H = 300;
const sx = (s: number) => X0 + (s / H) * W;
function Bar({ from, to, y, color }: { from: number; to: number; y: number; color: string }) {
  if (to <= from) return null;
  return <mesh position={[(sx(from) + sx(to)) / 2, y, 0]}><boxGeometry args={[sx(to) - sx(from), 0.36, 0.12]} /><meshStandardMaterial color={color} /></mesh>;
}
function RevocationScene({ life }: { life: number }) {
  const t = useSceneTime();
  const now = Math.min(300, Math.round(t * 70));
  const v = firstViolation(life);
  const cached = now < life, late = now >= 60;
  return (
    <group>
      <Label position={[X0, 1.75, 0]} size={0.15} color="#334155" anchorX="left">origin record: revoked at second 0</Label>
      <Bar from={0} to={300} y={1.3} color="#94a3b8" />
      <Label position={[X0, 0.75, 0]} size={0.15} color="#334155" anchorX="left">{`edge cache: entry filled just before revocation, lives ${life} s`}</Label>
      <Bar from={0} to={Math.min(60, life)} y={0.3} color="#fbbf24" />
      <Bar from={60} to={life} y={0.3} color="#ef4444" />
      <Bar from={life} to={300} y={0.3} color="#e2e8f0" />
      <mesh position={[sx(60), 0.8, 0.1]}><boxGeometry args={[0.03, 1.6, 0.02]} /><meshStandardMaterial color="#1d4ed8" /></mesh>
      <Label position={[sx(60), -0.25, 0]} size={0.13} color="#1d4ed8">60 s promise</Label>
      {[0, 100, 200, 300].map((s) => <Label key={`t${s}`} position={[sx(s), -0.6, 0]} size={0.12} color="#64748b">{`${s} s`}</Label>)}
      <Ball position={[sx(now), 0.3, 0.2]} r={0.12} color="#2563eb" />
      <Label position={[0, -1.3, 0]} size={0.17} color={cached && late ? '#dc2626' : '#334155'}>
        {`second ${now}: edge ${cached ? 'still redirects' : 'misses → origin says revoked'}${cached && late ? ' → promise violated' : ''}`}
      </Label>
      <Label position={[0, -1.75, 0]} size={0.14} color="#475569">{v === null ? `no second in 0–300 breaks the 60 s bound with a ${life} s lifetime` : `first forbidden response at second ${v}; violations continue until second ${life - 1}`}</Label>
    </group>
  );
}
export function RevocationMovie() {
  const [life, setLife] = useState(300);
  return (
    <Movie3D key={life} duration={4.6} camera={[0, 0.2, 9.6]} caption={() => 'Check the promise second by second: does a cached copy outlive the revocation deadline?'}
      controls={<Pills label="Cache lifetime" options={[300, 60, 30]} value={life} onChange={setLife} fmt={(v) => `cache ${v} s`} />}>
      <RevocationScene life={life} />
    </Movie3D>
  );
}

/* ---------- the refill race: an older read repopulates the cache after the purge ---------- */
export type Guard = 'no version' | 'version check';
export function refillRace(guard: Guard) {
  // t1: reader fetches link (v1, active) from origin. t2: owner revokes (origin v2). t3: purge clears edge. t4: slow reader writes its v1 copy into the edge.
  let edge: { v: number; active: boolean } | null = { v: 1, active: true };
  const origin = { v: 2, active: false };
  edge = null; // purge at t3
  const fill = { v: 1, active: true };
  const accepted = guard === 'no version' || fill.v >= origin.v;
  if (accepted) edge = fill;
  return { accepted, edgeServes: edge?.active ?? false, origin };
}
function RaceScene({ guard }: { guard: Guard }) {
  const t = useSceneTime();
  const r = refillRace(guard);
  const steps = [
    { x: -3.2, txt: 't1 slow read gets v1 (active)', c: '#2563eb' },
    { x: -1.1, txt: 't2 owner revokes → origin v2', c: '#7c3aed' },
    { x: 1.0, txt: 't3 purge clears the edge', c: '#16a34a' },
    { x: 3.1, txt: `t4 slow read fills v1: ${r.accepted ? 'accepted' : 'rejected (v1 < v2)'}`, c: r.accepted ? '#dc2626' : '#16a34a' },
  ];
  const k = Math.min(4, Math.floor(t * 1.2) + 1);
  return (
    <group>
      {steps.slice(0, k).map((s, i) => (
        <group key={`s${i}`}>
          <Ball position={[s.x, 0.9 - (i % 2) * 0.9, 0]} r={0.2} color={s.c} />
          <Label position={[s.x, 0.4 - (i % 2) * 0.9 + (i % 2 ? -0.05 : 1.05), 0]} size={0.13} color="#334155" maxWidth={2.0}>{s.txt}</Label>
        </group>
      ))}
      <mesh position={[0, 0.45, -0.1]}><boxGeometry args={[7.4, 0.03, 0.02]} /><meshStandardMaterial color="#94a3b8" /></mesh>
      {k >= 4 && <Label position={[0, -1.5, 0]} size={0.17} color={r.edgeServes ? '#dc2626' : '#15803d'}>{r.edgeServes ? 'edge now serves a revoked link until the entry expires' : 'edge stays empty; next read sees the revocation'}</Label>}
      {k >= 4 && <Label position={[0, -1.95, 0]} size={0.13} color="#475569">a purge alone is not enough: the fill must carry a version the edge can compare</Label>}
    </group>
  );
}
export function RaceMovie() {
  const [g, setG] = useState<Guard>('no version');
  return (
    <Movie3D key={g} duration={3.6} camera={[0, 0.2, 9.6]} caption={() => 'An older in-flight read can refill the cache after the purge'}
      controls={<Pills label="Cache fill rule" options={['no version', 'version check'] as Guard[]} value={g} onChange={setG} />}>
      <RaceScene guard={g} />
    </Movie3D>
  );
}
