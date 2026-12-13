/** RNN on the monthly listings (rnnHouses.ts): the unrolled network, its forecast vs other methods, and the gradient fading back in time. */
import { Edges, Line } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { getRnn, RNN_H } from './rnnHouses';
import { MAE, MONTHS, SERIES, TEST, TRAIN_N } from './tsHouses';

const MN = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
function UnrollScene() {
  const t = useSceneTime();
  const r = useMemo(() => getRnn(), []);
  const k = Math.min(12, Math.floor(seg(t, 0.3, 4.2) * 12.99));
  const start = TRAIN_N - 12;
  return (
    <group>
      {Array.from({ length: 12 }, (_, i) => {
        const x = -4.6 + i * 0.56, on = i < k, h = r.hidden[start + i];
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, 0.2, -0.02]}><planeGeometry args={[0.46, 1.4]} /><meshBasicMaterial color={on ? '#ede9fe' : '#f8fafc'} /></mesh>
            {on && h.map((v, j) => <mesh key={j} position={[-0.18 + (j % 4) * 0.12, 0.55 - Math.floor(j / 4) * 0.55 + (v * 0.22) / 2, 0.02]}><planeGeometry args={[0.09, Math.max(0.01, Math.abs(v) * 0.22)]} /><meshBasicMaterial color={v >= 0 ? '#7c3aed' : '#db2777'} /></mesh>)}
            <Label position={[0, -0.85, 0.02]} size={0.12} color="#2563eb">{String(SERIES[start + i])}</Label>
            <Label position={[0, -1.15, 0.02]} size={0.11} color="#475569">{MN[(start + i) % 12]}</Label>
            {i < 11 && on && <Line points={[[0.23, 0.2, 0.01], [0.33, 0.2, 0.01]]} color="#7c3aed" lineWidth={2.4} />}
          </group>
        );
      })}
      <Label position={[-2.95, 1.35, 0]} size={0.13} color="#334155">{`the same cell, once per month: ${RNN_H} hidden numbers carried forward`}</Label>
      <Label position={[-2.95, -1.5, 0]} size={0.12} color="#475569">listings that month (input, with the month of year)</Label>
      <DataCard position={[3.9, 0.6, 0]} title="a recurrent network" tone="violet" rows={['hidden state = its memory', 'h_t = tanh(W_h·h_(t−1) + W_x·x_t + b)', 'same weights every month', 'prediction = read-out of h_t']} />
    </group>
  );
}

function ForecastScene() {
  const t = useSceneTime();
  const r = useMemo(() => getRnn(), []);
  const a = ease(seg(t, 0.3, 1.8));
  const x0 = -4.6, W = 4.3, y0 = -1.4, Hh = 3.0, lo = 80, hi = 230;
  const X = (m: number) => x0 + (m / (MONTHS - 1)) * W, Y = (v: number) => y0 + ((v - lo) / (hi - lo)) * Hh;
  const SHORT = { snaive: 'last year', hw: 'Holt-Winters', reg: 'trend+season' } as const;
  const rows = [{ n: 'RNN', v: r.mae }, ...(['snaive', 'hw', 'reg'] as const).map((m) => ({ n: SHORT[m], v: MAE[m] }))];
  return (
    <group>
      <Line points={SERIES.slice(0, TRAIN_N).map((v, i) => [X(i), Y(v), 0.03] as Vec3)} color="#2563eb" lineWidth={1.8} />
      <Line points={TEST.map((v, i) => [X(TRAIN_N + i), Y(v), 0.03] as Vec3)} color="#94a3b8" lineWidth={1.8} dashed dashSize={0.08} gapSize={0.05} />
      <Line points={r.forecast.slice(0, Math.max(2, Math.round(12 * a))).map((v, i) => [X(TRAIN_N + i), Y(v), 0.05] as Vec3)} color="#7c3aed" lineWidth={2.6} />
      <Label position={[x0 + W / 2, y0 - 0.25, 0]} size={0.12} color="#475569">blue: training months · grey: real · purple: RNN forecast</Label>
      {rows.map((row, i) => { const h = (row.v / 15) * 1.6 * a, x = 1.1 + i * 0.9; return (
        <group key={row.n}>
          <mesh position={[x, -1.2 + h / 2, 0]}><boxGeometry args={[0.55, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color={i === 0 ? '#ddd6fe' : '#e2e8f0'} /><Edges color={i === 0 ? '#7c3aed' : '#64748b'} /></mesh>
          <Label position={[x, -1.2 + h + 0.18, 0.1]} size={0.12} color="#0f172a">{row.v.toFixed(1)}</Label>
          <Label position={[x, -1.45, 0]} size={0.1} color="#475569">{row.n}</Label>
        </group>); })}
      <Label position={[2.45, 1.0, 0]} size={0.12} color="#475569">mean absolute error on the held-out year</Label>
    </group>
  );
}

function GradScene() {
  const t = useSceneTime();
  const r = useMemo(() => getRnn(), []);
  const a = ease(seg(t, 0.2, 1.8));
  const g = r.gradBack;
  const H2 = (v: number) => ((Math.log10(Math.max(v, 1e-13)) + 13) / 12) * 3.2 * a;
  return (
    <group position={[0, -0.2, 0]}>
      <Line points={[[-4.6, -1.5, 0], [1.6, -1.5, 0]]} color="#64748b" lineWidth={1.4} />
      {[-12, -8, -4, -1].map((p) => <Label key={p} position={[-4.75, -1.5 + ((p + 13) / 12) * 3.2, 0]} size={0.11} color="#64748b" anchorX="right">{`1e${p}`}</Label>)}
      {g.map((v, k) => { const h = H2(v), x = -4.4 + k * 0.2; return <mesh key={k} position={[x, -1.5 + h / 2, 0]}><boxGeometry args={[0.15, Math.max(0.01, h), 0.2]} /><meshStandardMaterial color={k === 12 ? '#dc2626' : '#a78bfa'} /></mesh>; })}
      <Label position={[-4.4 + 12 * 0.2, -1.5 + H2(g[12]) + 0.25, 0.1]} size={0.12} color="#dc2626">12 months back</Label>
      <Label position={[-1.5, -1.8, 0]} size={0.12} color="#475569">months back from the last prediction →</Label>
      <DataCard position={[3.5, 0.7, 0]} title="the signal fades back in time" tone="rose" rows={[`1 month back: ${g[1].toExponential(1)}`, `12 months back: ${g[12].toExponential(1)}`, 'last year barely teaches', 'the network anything']} />
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string) => <Movie3D duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap}>{node}</Movie3D>;
export const UnrollMovie = () => mv(<UnrollScene />, 4.6, 'One cell, reused every month; its hidden state carries memory forward');
export const RnnForecastMovie = () => mv(<ForecastScene />, 2.2, 'The RNN forecasts the held-out year from its own predictions');
export const GradBackMovie = () => mv(<GradScene />, 2.2, 'How much the last error reaches each earlier month');
