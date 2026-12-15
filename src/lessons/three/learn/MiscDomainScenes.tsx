/**
 * Other domains, computed: (1) z-score anomaly detection on a 240-transaction stream that drifts at t = 120, fixed vs
 * rolling baseline; (2) sim-to-real: a gain tuned in one simulator vs tuned over randomised friction, run on the "real" robot.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { at, Frame, Pills, Poly, type Box } from './ml1Plot';
import { MISC_FRAUD_T, miscDetect, miscSim2Real, miscTraj } from './MiscDomainMath';

type Mode = 'fixed' | 'rolling';
const FB: Box = { x0: -4.3, y0: -1.7, w: 8.6, h: 3.2, xr: [0, 240], yr: [20, 150] };
function FraudScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const r = miscDetect(mode), k = Math.floor(seg(t, 0.2, 4.2) * 240);
  return (
    <group>
      <Frame b={FB} title="transaction amounts; red = flagged, ring = real fraud" xl="time" />
      <Line points={[at(FB, 120, 20), at(FB, 120, 150)]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.1} gapSize={0.08} />
      <Label position={[at(FB, 120, 150)[0] + 0.1, 1.35, 0]} size={0.12} color="#475569" anchorX="left">spending drifts up</Label>
      {r.x.slice(0, k).map((v, i) => (
        <mesh key={`fx${i}`} position={at(FB, i, v, 0.05)}><sphereGeometry args={[r.flags[i] ? 0.06 : 0.035, 8, 6]} /><meshStandardMaterial color={r.flags[i] ? '#dc2626' : '#64748b'} /></mesh>
      ))}
      {MISC_FRAUD_T.filter((ft) => ft < k).map((ft) => (
        <mesh key={`fr${ft}`} position={at(FB, ft, r.x[ft], 0.08)}><torusGeometry args={[0.12, 0.02, 8, 24]} /><meshStandardMaterial color="#16a34a" /></mesh>
      ))}
      {k >= 239 && <Label position={[0, -2.2, 0]} size={0.14} color="#0f172a">{`${mode} baseline: ${r.caught} of 6 frauds caught, ${r.falseAlarms} false alarms`}</Label>}
    </group>
  );
}
export function MiscFraudMovie() {
  const [m, setM] = useState<Mode>('fixed');
  return (
    <Movie3D key={m} duration={4.8} camera={[0, 0, 10.4]} caption={() => (m === 'fixed' ? 'A frozen baseline: drift becomes an alarm storm' : 'A rolling baseline follows the drift and keeps the real frauds')}
      controls={<Pills label="Baseline" opts={['fixed', 'rolling'] as Mode[]} value={m} set={setM} name={(v) => (v === 'fixed' ? 'fixed (first 60)' : 'rolling (last 40)')} />}>
      <FraudScene mode={m} />
    </Movie3D>
  );
}

type Pol = 'sim' | 'rand';
const TB: Box = { x0: -4.2, y0: -1.7, w: 5.0, h: 3.4, xr: [0, 80], yr: [-1, 1.1] };
function SimScene({ pol }: { pol: Pol }) {
  const t = useSceneTime();
  const s = miscSim2Real(), k = pol === 'sim' ? s.kSim : s.kRand, g = seg(t, 0.2, 3.5);
  const tr = miscTraj(k, s.realF), best = miscTraj(s.kReal, s.realF), n = Math.max(1, Math.floor(g * 80));
  return (
    <group>
      <Frame b={TB} title="position on the real robot (friction 0.3), target 0" xl="control steps" />
      <Line points={[at(TB, 0, 0), at(TB, 80, 0)]} color="#cbd5e1" lineWidth={1} />
      <Poly b={TB} xy={best.slice(0, n + 1).map((v, i) => [i, v] as [number, number])} color="#94a3b8" width={1.6} />
      <Poly b={TB} xy={tr.slice(0, n + 1).map((v, i) => [i, v] as [number, number])} color={pol === 'sim' ? '#dc2626' : '#16a34a'} width={2.6} />
      <mesh position={[1.4, -1.2 + (tr[n] + 1) * 1.2, 0]}><boxGeometry args={[0.5, 0.3, 0.4]} /><meshStandardMaterial color={pol === 'sim' ? '#dc2626' : '#16a34a'} /></mesh>
      <Label anchorX="left" position={[2.0, 1.5, 0]} size={0.13} color="#0f172a">{pol === 'sim' ? 'tuned in one sim (friction 4.0)' : 'tuned over friction 0.2 to 4.2'}</Label>
      <Label anchorX="left" position={[2.0, 1.1, 0]} size={0.13} color="#334155">{`gain k = ${k.toFixed(1)}`}</Label>
      <Label anchorX="left" position={[2.0, 0.6, 0]} size={0.14} color={pol === 'sim' ? '#dc2626' : '#16a34a'}>{`real cost ${(pol === 'sim' ? s.cSim : s.cRand).toFixed(1)}`}</Label>
      <Label anchorX="left" position={[2.0, 0.2, 0]} size={0.12} color="#475569">{`best possible ${s.cBest.toFixed(1)} (grey, k ${s.kReal.toFixed(1)})`}</Label>
    </group>
  );
}
export function MiscSimMovie() {
  const [p, setP] = useState<Pol>('sim');
  return (
    <Movie3D key={p} duration={4} camera={[0, 0, 10.4]} caption={() => 'Randomised sims hold up better on the real robot'}
      controls={<Pills label="Training" opts={['sim', 'rand'] as Pol[]} value={p} set={setP} name={(v) => (v === 'sim' ? 'single simulator' : 'randomised friction')} />}>
      <SimScene pol={p} />
    </Movie3D>
  );
}
