/** Scaling: shared-store bottleneck, and L4 (per-connection) vs L7 (per-request) balancing. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball, Bars, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { CONN_RATES, balance, throughputWithStore } from './Sd1Sim';

const F: Frame = { ox: -3.4, oy: -1.8, sx: 6.6 / 10, sy: 3.2 / 2500, xMax: 10, yMax: 2500 };
function BottleneckScene({ cap }: { cap: number }) {
  const t = useSceneTime();
  const n = Math.max(1, Math.min(10, Math.round(t * 2.5)));
  const done = throughputWithStore(n, 500, cap);
  return (
    <group>
      <Plot2D f={F} xTicks={[2, 4, 6, 8, 10]} yTicks={[500, 1000, 1500, 2000, 2500]} xLabel="application replicas" yLabel="completions/s" />
      <Curve f={F} fn={(x) => x * 500} to={5} color="#94a3b8" dashed />
      <Curve f={F} fn={(x) => throughputWithStore(x, 500, cap)} color="#2563eb" />
      <Ball position={fp(F, n, done, 0.1)} r={0.11} color="#2563eb" />
      <Label position={[1.5, 2.0, 0]} size={0.15} color="#334155">{`${n} replicas × 500/s = ${n * 500}/s offered → ${done}/s completed`}</Label>
      <Label position={[1.5, 1.7, 0]} size={0.13} color="#475569">{`shared store caps the path at ${cap}/s; extra replicas only add waiting`}</Label>
    </group>
  );
}
export function BottleneckMovie() {
  const [cap, setCap] = useState(2000);
  return (
    <Movie3D key={cap} duration={4.2} camera={[0, 0.2, 9.6]} caption={() => 'More replicas help only until the shared dependency saturates'}
      controls={<Pills label="Store limit" options={[2000, 1000]} value={cap} onChange={setCap} fmt={(v) => `store ${v}/s`} />}>
      <BottleneckScene cap={cap} />
    </Movie3D>
  );
}

type Mode = 'connection' | 'request';
function BalanceScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const load = balance(mode);
  const cols = ['#f97316', '#60a5fa', '#34d399', '#a78bfa'];
  return (
    <group>
      {CONN_RATES.map((r, i) => (
        <group key={`c${i}`}>
          <Ball position={[-3.6, 1.5 - i * 0.75, 0]} r={0.22} color={cols[i]} />
          <Label position={[-3.25, 1.5 - i * 0.75, 0]} size={0.13} color="#334155" anchorX="left">{`conn ${i + 1}: ${r} req/s`}</Label>
        </group>
      ))}
      <Bars values={load} labels={['backend A', 'backend B']} x={1.8} y={-1.3} width={1.0} gap={1.2} maxH={2.8} scaleMax={105} colors={load.map((v) => (v > 70 ? '#ef4444' : '#22c55e'))} grow={Math.min(1, t)} fmt={(v) => `${v} req/s`} />
      <Label position={[0, -2.1, 0]} size={0.15} color="#334155">
        {mode === 'connection' ? 'L4: each connection pinned to one backend (2 connections each)' : 'L7: each request routed on its own'}
      </Label>
    </group>
  );
}
export function BalanceMovie() {
  const [m, setM] = useState<Mode>('connection');
  return (
    <Movie3D key={m} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Four connections carrying 100, 1, 1 and 1 req/s across two backends'}
      controls={<Pills label="Balancing" options={['connection', 'request'] as Mode[]} value={m} onChange={setM} fmt={(v) => (v === 'connection' ? 'L4 per connection' : 'L7 per request')} />}>
      <BalanceScene mode={m} />
    </Movie3D>
  );
}
