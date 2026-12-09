/** Locks: a paused lease holder writes late (with and without fencing), and a late release (DEL vs compare-and-delete). */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { fencedWrites, lateRelease } from './Sd1Sim';

const X0 = -4.0, W = 8.0, H = 50;
const sx = (s: number) => X0 + (s / H) * W;
function Span({ from, to, y, color }: { from: number; to: number; y: number; color: string }) {
  return <mesh position={[(sx(from) + sx(to)) / 2, y, 0]}><boxGeometry args={[sx(to) - sx(from), 0.3, 0.1]} /><meshStandardMaterial color={color} /></mesh>;
}
type Mode = 'no fence' | 'fence at storage';
function FenceScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const now = Math.min(50, t * 12);
  const r = fencedWrites(mode === 'fence at storage');
  const seen = r.out.filter((e) => e.t <= now);
  const stored = seen.reduce((s, e) => (e.accepted ? e.value : s), 'v0');
  return (
    <group>
      <Label position={[X0, 1.85, 0]} size={0.14} color="#1d4ed8" anchorX="left">worker A: lease epoch 7 (0–30 s), then a 40 s GC pause</Label>
      <Span from={0} to={30} y={1.45} color="#93c5fd" />
      <Span from={5} to={40} y={1.05} color="#fcd34d" />
      <Label position={[sx(22), 1.05, 0.1]} size={0.12} color="#92400e">A paused</Label>
      <Label position={[X0, 0.55, 0]} size={0.14} color="#c2410c" anchorX="left">worker B: lease epoch 8 from 30 s</Label>
      <Span from={30} to={50} y={0.15} color="#fdba74" />
      {[0, 10, 20, 30, 40, 50].map((s) => <Label key={`s${s}`} position={[sx(s), -0.3, 0]} size={0.12} color="#64748b">{`${s}s`}</Label>)}
      {r.out.map((e) => e.t <= now && (
        <group key={`e${e.who}`}>
          <Ball position={[sx(e.t), e.who === 'A' ? 1.05 : 0.15, 0.2]} r={0.17} color={e.accepted ? '#16a34a' : '#dc2626'} />
          <Label position={[sx(e.t), e.who === 'A' ? -0.95 : -0.65, 0]} size={0.13} color={e.accepted ? '#15803d' : '#dc2626'}>{`${e.who} writes (epoch ${e.epoch}): ${e.accepted ? 'accepted' : 'rejected, 7 < 8'}`}</Label>
        </group>
      ))}
      <Label position={[0, -1.6, 0]} size={0.18} color={stored === 'A-stale' ? '#dc2626' : '#334155'}>{`storage holds: ${stored}`}</Label>
      {now >= 40 && <Label position={[0, -2.05, 0]} size={0.14} color="#475569">{mode === 'no fence' ? "A's stale write overwrote B's: two owners acted" : 'storage remembers the highest epoch (8) and refuses older ones'}</Label>}
    </group>
  );
}
export function FenceMovie() {
  const [m, setM] = useState<Mode>('no fence');
  return (
    <Movie3D key={m} duration={4.6} camera={[0, 0.2, 9.6]} caption={() => 'Lease expiry and worker lifetime are different clocks'}
      controls={<Pills label="Protection" options={['no fence', 'fence at storage'] as Mode[]} value={m} onChange={setM} />}>
      <FenceScene mode={m} />
    </Movie3D>
  );
}

type Rel = 'DEL nm:lock' | 'compare token, then delete';
function ReleaseScene({ rel }: { rel: Rel }) {
  const t = useSceneTime();
  const after = lateRelease(rel !== 'DEL nm:lock');
  const step = Math.min(3, Math.floor(t * 1.2) + 1);
  return (
    <group>
      <Label position={[0, 1.8, 0]} size={0.15} color="#334155">nm:lock</Label>
      <Ball position={[0, 0.9, 0]} r={0.5} color={step < 3 ? '#f97316' : after ? '#f97316' : '#cbd5e1'} label={step < 3 ? 'B' : after ? 'B' : 'free'} />
      {step >= 1 && <Label position={[-2.8, 0.9, 0]} size={0.13} color="#334155" maxWidth={2.4}>1. A's lease (token-A) expired while A was slow</Label>}
      {step >= 2 && <Label position={[2.8, 0.9, 0]} size={0.13} color="#334155" maxWidth={2.4}>2. B acquired: SET nm:lock token-B NX PX 30000</Label>}
      {step >= 3 && <Label position={[0, -0.4, 0]} size={0.14} color="#334155">{`3. A finishes and releases with: ${rel}`}</Label>}
      {step >= 3 && <Label position={[0, -1.2, 0]} size={0.18} color={after ? '#15803d' : '#dc2626'}>{after ? `lock still held by ${after}` : "B's lock deleted: a third worker can now acquire it"}</Label>}
    </group>
  );
}
export function ReleaseMovie() {
  const [r, setR] = useState<Rel>('DEL nm:lock');
  return (
    <Movie3D key={r} duration={2.8} camera={[0, 0.2, 9.6]} caption={() => 'Release must check ownership: only the token holder may delete'}
      controls={<Pills label="Release" options={['DEL nm:lock', 'compare token, then delete'] as Rel[]} value={r} onChange={setR} />}>
      <ReleaseScene rel={r} />
    </Movie3D>
  );
}
