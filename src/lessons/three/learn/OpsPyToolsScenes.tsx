/** Scenes for lc-packaging-testing-and-tooling: specifier resolution, pytest fixture scopes, logging levels. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { LEVELS, NUMPY, RECORDS, SCENARIOS, emitted, pytestRun, resolveNumpy, satisfies, type Scope } from './OpsPyToolsSim';

/* ---------- 1. resolver ---------- */
function ResolveScene({ scen }: { scen: string }) {
  const t = useSceneTime();
  const reqs = SCENARIOS[scen];
  const res = resolveNumpy(scen);
  const k = Math.floor(seg(t, 0.3, 3.3) * (reqs.length + 1) + 0.001);
  const cx = (j: number) => -1.2 + j * 1.25;
  return (
    <group>
      {NUMPY.map((v, j) => <Label key={`v${v}`} position={[cx(j), 1.9, 0]} size={0.14} color="#334155">{`numpy ${v}`}</Label>)}
      {reqs.slice(0, k).map((r, i) => (
        <group key={r.who}>
          <Label position={[-4.4, 1.3 - i * 0.6, 0]} size={0.13} color="#334155" anchorX="left">{`${r.who}: numpy${r.spec}`}</Label>
          {NUMPY.map((v, j) => (
            <mesh key={`c${i}-${j}`} position={[cx(j), 1.3 - i * 0.6, 0]}><boxGeometry args={[1.05, 0.42, 0.08]} /><meshStandardMaterial color={satisfies(v, r.spec) ? '#86efac' : '#e2e8f0'} /></mesh>
          ))}
        </group>
      ))}
      {k > reqs.length && (
        <group>
          <Label position={[-4.4, 1.3 - reqs.length * 0.6 - 0.15, 0]} size={0.14} color="#0f172a" anchorX="left">all together</Label>
          {NUMPY.map((v, j) => (
            <mesh key={`a${j}`} position={[cx(j), 1.3 - reqs.length * 0.6 - 0.15, 0]}><boxGeometry args={[1.05, 0.42, 0.08]} /><meshStandardMaterial color={res.allowed.includes(v) ? (v === res.pick ? '#16a34a' : '#86efac') : '#fecaca'} /></mesh>
          ))}
          <Label position={[0, -1.6, 0]} size={0.16} color={res.pick ? '#15803d' : '#dc2626'}>{res.pick ? `resolver picks the newest allowed: numpy ${res.pick} → written to uv.lock` : 'no version satisfies everyone: resolution fails before anything is installed'}</Label>
        </group>
      )}
    </group>
  );
}
export function ResolveMovie() {
  const [s, setS] = useState('compatible');
  return (
    <Movie3D key={s} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'A resolver intersects every requirement on a package, then picks the newest version left'}
      controls={<Pills label="Scenario" options={Object.keys(SCENARIOS)} value={s} onChange={setS} />}>
      <ResolveScene scen={s} />
    </Movie3D>
  );
}

/* ---------- 2. fixture scopes ---------- */
function PytestScene({ scope }: { scope: Scope }) {
  const t = useSceneTime();
  const r = pytestRun(scope);
  const k = Math.floor(seg(t, 0.3, 3.8) * r.items.length + 0.001);
  return (
    <group>
      {r.items.slice(0, k).map((it, i) => (
        <group key={`${it.file}-${it.id}`} position={[0, 1.75 - i * 0.42, 0]}>
          <Label position={[-4.4, 0, 0]} size={0.12} color="#64748b" anchorX="left">{it.file}</Label>
          <Label position={[-2.3, 0, 0]} size={0.13} color="#334155" anchorX="left">{it.id}</Label>
          {it.setup && <mesh position={[1.5, 0, 0]}><boxGeometry args={[2.0, 0.28, 0.08]} /><meshStandardMaterial color="#f59e0b" /></mesh>}
          {it.setup && <Label position={[1.5, 0, 0.06]} size={0.11} color="#7c2d12">load dataset (2 s)</Label>}
          <mesh position={[it.setup ? 2.65 : 0.6, 0, 0]}><boxGeometry args={[0.25, 0.28, 0.08]} /><meshStandardMaterial color="#16a34a" /></mesh>
        </group>
      ))}
      <Label position={[0, -2.25, 0]} size={0.15} color="#334155">{`${r.items.length} test items, fixture set up ${r.setups}×: ${r.seconds.toFixed(1)} s`}</Label>
    </group>
  );
}
export function PytestMovie() {
  const [s, setS] = useState<Scope>('function');
  return (
    <Movie3D key={s} duration={4.3} camera={[0, 0.2, 9.6]} caption={() => `@pytest.fixture(scope="${s}") on an expensive dataset; parametrize makes 3 items from one test`}
      controls={<Pills label="Scope" options={['function', 'module', 'session'] as const} value={s} onChange={setS} />}>
      <PytestScene scope={s} />
    </Movie3D>
  );
}

/* ---------- 3. logging levels ---------- */
const LC = { DEBUG: '#64748b', INFO: '#2563eb', WARNING: '#d97706', ERROR: '#dc2626' };
function LogScene({ level }: { level: (typeof LEVELS)[number] }) {
  const t = useSceneTime();
  const out = emitted(level);
  const k = Math.floor(seg(t, 0.2, 3.5) * RECORDS.length + 0.001);
  return (
    <group>
      {RECORDS.slice(0, k).map((r, i) => {
        const on = out.includes(r);
        return (
          <group key={`r${i}`} position={[0, 1.8 - i * 0.42, 0]}>
            <Label position={[-4.2, 0, 0]} size={0.13} color={on ? LC[r.level] : '#cbd5e1'} anchorX="left">{`${r.level.padEnd(8)} trainer: ${r.msg}`}</Label>
            <Label position={[4.2, 0, 0]} size={0.12} color={on ? '#15803d' : '#94a3b8'} anchorX="right">{on ? 'emitted' : 'dropped'}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.25, 0]} size={0.15} color="#334155">{`level=${level}: ${out.length} of ${RECORDS.length} records reach the handler`}</Label>
    </group>
  );
}
export function LogMovie() {
  const [l, setL] = useState<(typeof LEVELS)[number]>('INFO');
  return (
    <Movie3D key={l} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'logging.basicConfig(level=…) filters records without touching the code that logs them'}
      controls={<Pills label="Level" options={LEVELS} value={l} onChange={setL} />}>
      <LogScene level={l} />
    </Movie3D>
  );
}
