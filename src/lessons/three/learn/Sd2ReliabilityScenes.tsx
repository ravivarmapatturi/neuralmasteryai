/** Reliability overview companion: error budget burn, backup interval vs data loss, authentication vs authorization. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Sd2Pills, Sd2Tile, Sd2Wire } from './Sd2Kit';
import { access, BUDGET, burn, INCIDENTS, rpo, USERS } from './Sd2ReliabilityModel';
import { sd2Pct } from './Sd2Util';

/* ---------- 1. error budget ---------- */
function BudgetScene({ k }: { k: number }) {
  const t = useSceneTime();
  const b = burn(INCIDENTS[k]);
  const used = Math.min(1, b.share) * seg(t, 0.3, 3.3);
  const W = 7.6;
  return (
    <group>
      <Label position={[0, 1.7, 0]} size={0.15} color="#334155">{`SLO 99.9% over 30 days at 1 M requests/day: budget = ${BUDGET.toLocaleString('en-US')} failed requests`}</Label>
      <mesh position={[0, 0.6, 0]}><boxGeometry args={[W, 0.6, 0.2]} /><meshStandardMaterial color="#bbf7d0" /></mesh>
      <mesh position={[-W / 2 + (used * W) / 2, 0.6, 0.06]}><boxGeometry args={[Math.max(0.01, used * W), 0.62, 0.22]} /><meshStandardMaterial color="#f87171" /></mesh>
      <Label position={[0, -0.1, 0]} size={0.14} color="#475569">{`${INCIDENTS[k].name}: ${b.bad.toLocaleString('en-US')} failed requests`}</Label>
      <Label position={[0, -0.7, 0]} size={0.18} color="#b91c1c">{`budget used: ${sd2Pct(used)}`}</Label>
      <Label position={[0, -1.3, 0]} size={0.14} color="#334155">{`burn rate ${Math.round(b.burnRate)}× (error rate ÷ allowed 0.1%)`}</Label>
      <Label position={[0, -1.8, 0]} size={0.13} color="#475569">fast burns page someone now; slow burns open a ticket before the month is gone</Label>
    </group>
  );
}
export function Sd2BudgetMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={3.6} camera={[0, 0.2, 9.6]} caption={() => 'An SLO turns reliability into a budget you can spend and measure'}
      controls={<Sd2Pills label="Incident" options={[0, 1, 2]} value={k} onChange={setK} names={(v) => INCIDENTS[v].name} />}>
      <BudgetScene k={k} />
    </Movie3D>
  );
}

/* ---------- 2. backup interval vs data loss ---------- */
const OPTS = [24, 6, 5 / 60];
const optName = (h: number) => (h >= 1 ? `backup every ${h} h` : 'WAL archive every 5 min');
function RpoScene({ h }: { h: number }) {
  const t = useSceneTime();
  const res = useMemo(() => rpo(h), [h]);
  const span = 48; const x = (hr: number) => -4.2 + (hr / span) * 8.4;
  const show = Math.floor(seg(t, 0.2, 3.6) * res.sample.length);
  const marks = h >= 1 ? Array.from({ length: Math.floor(span / h) + 1 }, (_, i) => i * h) : [];
  return (
    <group>
      <Sd2Wire a={[x(0), 1.3, 0]} b={[x(span), 1.3, 0]} />
      {marks.map((m) => <Sd2Tile key={`m${m}`} p={[x(m), 1.3, 0]} w={0.12} h={0.4} color="#2563eb" />)}
      {h < 1 && <mesh position={[0, 1.3, 0]}><boxGeometry args={[8.4, 0.12, 0.1]} /><meshStandardMaterial color="#2563eb" /></mesh>}
      <Label position={[0, 1.85, 0]} size={0.14} color="#1d4ed8">{`${optName(h)} (first 48 h shown)`}</Label>
      {res.sample.slice(0, show).map((s, i) => {
        const at = s.at % span;
        const y = 0.75 - i * 0.17;
        return (
          <group key={`s${i}`}>
            <mesh position={[x(at - s.lost / 2), y, 0]}><boxGeometry args={[Math.max(0.03, (s.lost / span) * 8.4), 0.1, 0.1]} /><meshStandardMaterial color="#ef4444" /></mesh>
            <mesh position={[x(at), y, 0]}><sphereGeometry args={[0.05, 12, 12]} /><meshStandardMaterial color="#991b1b" /></mesh>
          </group>
        );
      })}
      <Label position={[0, -1.6, 0]} size={0.15} color="#0f172a">{`1,000 random failures: mean loss ${res.meanHours >= 1 ? `${res.meanHours.toFixed(1)} h` : `${(res.meanHours * 60).toFixed(1)} min`}, worst ${res.worstHours >= 1 ? `${res.worstHours.toFixed(1)} h` : `${(res.worstHours * 60).toFixed(1)} min`}`}</Label>
      <Label position={[0, -2.0, 0]} size={0.13} color="#475569">red = writes since the last copy; only a tested restore proves they are the only loss</Label>
    </group>
  );
}
export function Sd2RpoMovie() {
  const [h, setH] = useState(OPTS[0]);
  return (
    <Movie3D key={h} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'Recovery point: a failure loses everything since the last restorable copy'}
      controls={<Sd2Pills label="Backup policy" options={OPTS} value={h} onChange={setH} names={optName} />}>
      <RpoScene h={h} />
    </Movie3D>
  );
}

/* ---------- 3. authentication vs authorization ---------- */
function AuthScene({ authz }: { authz: boolean }) {
  const t = useSceneTime();
  const a = access(authz);
  const show = Math.floor(seg(t, 0.2, 3.2) * 16);
  return (
    <group>
      {USERS.map((u, i) => <Label key={`d${u}`} position={[-1.2 + i * 0.9, 1.75, 0]} size={0.13} color="#334155">{`${u}'s doc`}</Label>)}
      {USERS.map((u, i) => <Label key={`u${u}`} position={[-2.25, 1.1 - i * 0.7, 0]} size={0.14} color="#334155" anchorX="right">{`${u} (logged in)`}</Label>)}
      {a.grid.map((row, u) => row.map((ok, d) => {
        const k = u * 4 + d;
        const own = u === d;
        return k < show ? <Sd2Tile key={`g${k}`} p={[-1.2 + d * 0.9, 1.1 - u * 0.7, 0]} w={0.7} h={0.5} color={!ok ? '#e5e7eb' : own ? '#bbf7d0' : '#fecaca'} text={!ok ? '403' : own ? 'read' : 'LEAK'} size={0.11} /> : null;
      }))}
      <Label position={[0, -1.75, 0]} size={0.15} color={a.leaks ? '#b91c1c' : '#15803d'}>{`${a.allowed} reads allowed, ${a.leaks} of them someone else's document`}</Label>
    </group>
  );
}
export function Sd2AuthMovie() {
  const [z, setZ] = useState(false);
  return (
    <Movie3D key={String(z)} duration={3.4} camera={[0, 0.2, 9.6]} caption={() => 'Authentication says who you are; authorization decides what that identity may touch'}
      controls={<Sd2Pills label="Check" options={['authn', 'authz']} value={z ? 'authz' : 'authn'} onChange={(o) => setZ(o === 'authz')} names={(o) => (o === 'authn' ? 'logged-in check only' : '+ ownership check')} />}>
      <AuthScene authz={z} />
    </Movie3D>
  );
}
