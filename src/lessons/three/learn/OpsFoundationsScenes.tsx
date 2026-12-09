/** Scenes for lc-engineering-foundations: notebook hidden state, ranges vs lock, property tests, a load test. */
import { useMemo, useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { CELLS, LOAD_USERS, ORDERS, RELEASES, fuzz, install, loadTest, runCells } from './OpsFoundationsSim';
import { fmtN } from './OpsUtil';

/* ---------- 1. hidden state ---------- */
function NotebookScene({ mode }: { mode: keyof typeof ORDERS }) {
  const t = useSceneTime();
  const order = ORDERS[mode];
  const trace = runCells(order);
  const shown = Math.min(order.length, Math.floor(seg(t, 0.3, 4) * order.length + 0.001));
  const last = shown > 0 ? trace[shown - 1] : undefined;
  return (
    <group>
      {CELLS.map((c, i) => (
        <group key={`cell${i}`} position={[-3.2, 1.2 - i * 0.9, 0]}>
          <Label position={[0, 0, 0]} size={0.17} color="#334155" anchorX="left">{`cell ${i + 1}:  ${c}`}</Label>
        </group>
      ))}
      <Label position={[1.6, 1.85, 0]} size={0.14} color="#475569">execution order</Label>
      {order.slice(0, shown).map((c, k) => (
        <Ball key={`run${k}`} position={[0.4 + k * 0.8, 1.25 - c * 0.9, 0]} r={0.22} color={mode === 'rerun' && k === 2 ? '#dc2626' : '#2563eb'} label={String(k + 1)} />
      ))}
      <Label position={[0, -1.5, 0]} size={0.2} color={mode === 'rerun' ? '#dc2626' : '#15803d'}>
        {last ? `namespace now: x = ${last.x ?? '–'}, y = ${last.y ?? '–'}` : 'namespace empty'}
      </Label>
      <Label position={[0, -2.0, 0]} size={0.14} color="#475569">
        {mode === 'rerun' ? 'cell 2 ran twice: the screen says y = 41, a fresh top-to-bottom run gives y = 21' : 'fresh kernel, top to bottom: the only order a scheduler can reproduce'}
      </Label>
    </group>
  );
}
export function NotebookMovie() {
  const [m, setM] = useState<keyof typeof ORDERS>('rerun');
  return (
    <Movie3D key={m} duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Three real cells executed against one shared namespace'}
      controls={<Pills label="Run order" options={['fresh', 'rerun'] as const} value={m} onChange={setM} fmt={(v) => (v === 'fresh' ? 'restart and run all' : 'cell 2 re-run by hand')} />}>
      <NotebookScene mode={m} />
    </Movie3D>
  );
}

/* ---------- 2. ranges vs lock ---------- */
const mx = (m: number) => -4 + (m - 1) * (8 / 11);
function LockScene({ locked }: { locked: boolean }) {
  const t = useSceneTime();
  const installs = [3, 6, 10];
  const k = Math.floor(seg(t, 0.4, 3.4) * installs.length + 0.001);
  return (
    <group>
      <Line points={[[-4.2, 0.6, 0], [4.2, 0.6, 0]]} color="#334155" lineWidth={2} />
      {Array.from({ length: 12 }, (_, i) => <Label key={`m${i}`} position={[mx(i + 1), 0.3, 0]} size={0.12} color="#64748b">{`m${i + 1}`}</Label>)}
      {RELEASES.map((r) => (
        <group key={r.v}>
          <Ball position={[mx(r.month), 0.6, 0]} r={0.13} color="#7c3aed" />
          <Label position={[mx(r.month), 1.05, 0]} size={0.14} color="#6d28d9">{`scikit-learn ${r.v}`}</Label>
        </group>
      ))}
      <Label position={[0, 1.85, 0]} size={0.15} color="#334155">{locked ? 'uv.lock written in month 3 pins 1.7.2 (with its hash)' : 'pyproject.toml says only: scikit-learn>=1.7'}</Label>
      {installs.slice(0, k).map((m) => {
        const v = install(m, locked);
        return (
          <group key={`i${m}`} position={[mx(m), -0.6, 0]}>
            <Ball position={[0, 0, 0]} r={0.2} color={v === '1.7.2' ? '#16a34a' : '#dc2626'} />
            <Label position={[0, -0.45, 0]} size={0.14} color="#334155">{`install in m${m}`}</Label>
            <Label position={[0, -0.75, 0]} size={0.15} color={v === '1.7.2' ? '#15803d' : '#dc2626'}>{`gets ${v}`}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.2, 0]} size={0.14} color="#475569">{locked ? 'every machine, every month: the same bytes' : 'same code, three different libraries: models can differ'}</Label>
    </group>
  );
}
export function LockMovie() {
  const [l, setL] = useState(false);
  return (
    <Movie3D key={String(l)} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'A resolver picks the newest allowed version as of the install date'}
      controls={<Pills label="Install from" options={[false, true]} value={l} onChange={setL} fmt={(v) => (v ? 'lock file' : 'ranges only')} />}>
      <LockScene locked={l} />
    </Movie3D>
  );
}

/* ---------- 3. property-based test ---------- */
const sx = (s: number) => (Number.isNaN(s) ? 4.3 : s === Infinity ? 4.0 : s === -Infinity ? -4.3 : -3.6 + (s + 0.5) * 3.6);
function FuzzScene({ checked }: { checked: boolean }) {
  const t = useSceneTime();
  const res = useMemo(() => fuzz(checked), [checked]);
  const n = Math.floor(seg(t, 0.2, 4) * res.inputs.length);
  const seen = res.inputs.slice(0, n);
  const silent = seen.filter((p) => p.bad).length;
  return (
    <group>
      <Line points={[[-4.4, 0, 0], [4.4, 0, 0]]} color="#334155" lineWidth={2} />
      <mesh position={[sx(0.5), 0, -0.05]}><planeGeometry args={[3.6, 1.4]} /><meshBasicMaterial color="#dcfce7" /></mesh>
      {[-0.5, 0, 0.5, 1, 1.5].map((v) => <Label key={`t${v}`} position={[sx(v), -0.9, 0]} size={0.13} color="#64748b">{String(v)}</Label>)}
      <Label position={[sx(0.5), 0.95, 0]} size={0.13} color="#15803d">valid scores [0, 1]</Label>
      <Label position={[4.15, -0.9, 0]} size={0.12} color="#64748b">NaN / ∞</Label>
      {seen.map((p, i) => (
        <Ball key={`p${i}`} position={[sx(p.s), ((i * 37) % 11 - 5) * 0.11, 0]} r={0.06} color={p.bad ? '#dc2626' : p.s >= 0 && p.s <= 1 ? '#16a34a' : '#64748b'} />
      ))}
      <Label position={[0, 1.75, 0]} size={0.17} color={silent ? '#dc2626' : '#15803d'}>{`${n} generated inputs: ${silent} silently given a band`}</Label>
      <Label position={[0, -1.6, 0]} size={0.14} color="#475569">{checked ? `with the range check: ${res.raised} out-of-range inputs raise ValueError, 0 slip through` : `without it: NaN becomes "low", 1.4 becomes "high" — no example-based test caught it`}</Label>
    </group>
  );
}
export function FuzzMovie() {
  const [c, setC] = useState(false);
  return (
    <Movie3D key={String(c)} duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Property test: for every float, risk_band must either return a band for [0, 1] or raise'}
      controls={<Pills label="Version" options={[false, true]} value={c} onChange={setC} fmt={(v) => (v ? 'with range check' : 'no range check')} />}>
      <FuzzScene checked={c} />
    </Movie3D>
  );
}

/* ---------- 4. load test ---------- */
export const LOAD = LOAD_USERS.map((u) => ({ u, ...loadTest(u) }));
function LoadScene({ u }: { u: number }) {
  const t = useSceneTime();
  const r = LOAD.find((x) => x.u === u)!;
  return (
    <group>
      <Bars values={[r.p50, r.p90, r.p99, r.max]} labels={['p50', 'p90', 'p99', 'max']} x={-0.6} y={-1.8} width={0.9} gap={0.5} maxH={3.2} scaleMax={250}
        colors={['#2563eb', '#7c3aed', '#dc2626', '#64748b']} grow={seg(t, 0.2, 1.6)} fmt={(v) => `${v.toFixed(1)} ms`} />
      <Label position={[3.4, 1.4, 0]} size={0.16} color="#334155">{`${u} users, 2 workers`}</Label>
      <Label position={[3.4, 1.0, 0]} size={0.14} color="#475569">{`${fmtN(r.reqs)} requests in 30 s`}</Label>
      <Label position={[3.4, 0.65, 0]} size={0.14} color="#475569">{`${r.rps.toFixed(0)} req/s`}</Label>
      <Label position={[3.4, 0.3, 0]} size={0.14} color={r.p99 / r.p50 > 5 ? '#dc2626' : '#475569'}>{`p99 / p50 = ${(r.p99 / r.p50).toFixed(1)}×`}</Label>
    </group>
  );
}
export function LoadMovie() {
  const [u, setU] = useState<(typeof LOAD_USERS)[number]>(50);
  return (
    <Movie3D key={u} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Simulated closed-loop load test: users wait 50–200 ms between requests'}
      controls={<Pills label="Users" options={LOAD_USERS} value={u} onChange={setU} fmt={(v) => `${v} users`} />}>
      <LoadScene u={u} />
    </Movie3D>
  );
}
