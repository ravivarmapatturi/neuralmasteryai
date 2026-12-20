/** RNN on the monthly listings (rnnHouses.ts): the unrolled network, its forecast vs other methods, and the gradient fading back in time. */
import { Edges, Line } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Arrow, FlowDots } from '../kit/arch';
import { getRnn, RNN_H } from './rnnHouses';
import { MAE, MONTHS, SERIES, TEST, TRAIN_N } from './tsHouses';

const MN = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
function UnrollScene() {
  const t = useSceneTime();
  const r = useMemo(() => getRnn(), []);
  const N = 8, start = TRAIN_N - N, DX = 1.05, X0 = -3.68;
  const k = Math.min(N, Math.floor(seg(t, 0.3, 4.6) * (N + 0.99)));
  const flow = ((seg(t, 0.3, 4.6) * (N + 0.99)) % 1);
  return (
    <group>
      {Array.from({ length: N }, (_, i) => {
        const x = X0 + i * DX, on = i < k, h = r.hidden[start + i], m = start + i;
        return (
          <group key={i}>
            <group position={[x, 0.15, 0]}>
              <mesh><boxGeometry args={[0.62, 0.78, 0.22]} /><meshStandardMaterial color={on ? '#ede9fe' : '#f1f5f9'} /><Edges color={on ? '#7c3aed' : '#cbd5e1'} /></mesh>
              {on && h.map((v, j) => <mesh key={j} position={[-0.21 + (j % 4) * 0.14, (j < 4 ? 0.17 : -0.17) + (v * 0.26) / 2, 0.12]}><boxGeometry args={[0.1, Math.max(0.01, Math.abs(v) * 0.26), 0.02]} /><meshBasicMaterial color={v >= 0 ? '#7c3aed' : '#db2777'} /></mesh>)}
            </group>
            {on && <Arrow from={[x, -1.05, 0]} to={[x, -0.27, 0]} color="#2563eb" width={1.8} head={0.08} />}
            <Label position={[x, -1.25, 0]} size={0.12} color="#2563eb">{String(SERIES[m])}</Label>
            <Label position={[x, -1.52, 0]} size={0.11} color="#475569">{MN[m % 12]}</Label>
            {on && <Arrow from={[x, 0.56, 0]} to={[x, 1.2, 0]} color="#0f766e" width={1.6} head={0.08} />}
            {on && <Label position={[x, 1.38, 0]} size={0.1} color="#0f766e">ŷ</Label>}
            {i < N - 1 && i < k - 1 && <Arrow from={[x + 0.33, 0.15, 0]} to={[x + DX - 0.33, 0.15, 0]} color="#7c3aed" width={2.4} head={0.09} />}
            {i === k - 2 && <FlowDots from={[x + 0.33, 0.15, 0]} to={[x + DX - 0.33, 0.15, 0]} u={flow} n={2} color="#7c3aed" />}
          </group>
        );
      })}
      <Label position={[X0 - 0.55, 0.15, 0]} size={0.12} color="#7c3aed" anchorX="right">h from earlier months</Label>
      <Label position={[X0 + ((N - 1) * DX) / 2, 1.85, 0]} size={0.13} color="#334155">{`the same cell, once per month: ${RNN_H} hidden numbers (bars) carried along the purple arrows`}</Label>
      <Label position={[X0 + ((N - 1) * DX) / 2, -1.85, 0]} size={0.12} color="#475569">blue arrows: listings that month (plus month of year) go in; green arrows: next-month prediction ŷ</Label>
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
export const UnrollMovie = () => mv(<UnrollScene />, 4.6, 'One cell reused every month, memory carried forward');
export const RnnForecastMovie = () => mv(<ForecastScene />, 2.2, 'The RNN forecasts the held-out year from its own predictions');
export const GradBackMovie = () => mv(<GradScene />, 2.2, 'How much the last error reaches each earlier month');
