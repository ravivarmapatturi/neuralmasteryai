/** Time series on the agency's monthly listings (tsHouses.ts): forecasts per method, trend + season decomposition, leaky split. */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Pills } from './ml1Plot';
import { FORECASTS, LEAK, LEAK_IDX, MAE, METHOD_NAME, METHODS, MONTHS, REG_W, SERIES, TRAIN_N, type Method } from './tsHouses';

const x0 = -4.7, W = 5.7, y0 = -1.5, Hh = 3.4, lo = 80, hi = 230;
const X = (t: number) => x0 + (t / (MONTHS - 1)) * W, Y = (v: number) => y0 + ((v - lo) / (hi - lo)) * Hh;
function Axes() {
  return (
    <group>
      <mesh position={[(X(TRAIN_N - 0.5) + X(MONTHS - 1) + 0.1) / 2, y0 + Hh / 2, -0.03]}><planeGeometry args={[X(MONTHS - 1) - X(TRAIN_N - 0.5) + 0.1, Hh]} /><meshBasicMaterial color="#fef3c7" /></mesh>
      <Line points={[[x0, y0, 0], [x0 + W, y0, 0]]} color="#64748b" lineWidth={1.2} />
      {[0, 1, 2, 3, 4, 5].map((yr) => <Label key={yr} position={[X(yr * 12 + 6), y0 - 0.18, 0]} size={0.11} color="#64748b">{`year ${yr + 1}`}</Label>)}
      {[100, 150, 200].map((v) => <Label key={v} position={[x0 - 0.1, Y(v), 0]} size={0.11} color="#64748b" anchorX="right">{String(v)}</Label>)}
      <Label position={[X(TRAIN_N + 5.5), y0 + Hh + 0.15, 0]} size={0.12} color="#b45309">held out (test)</Label>
    </group>
  );
}
const series = (from: number, to: number): Vec3[] => SERIES.slice(from, to).map((v, i) => [X(from + i), Y(v), 0.03]);

function ForecastScene({ m }: { m: Method }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.6));
  const f = FORECASTS[m];
  const shown = Math.max(1, Math.round(f.length * a));
  return (
    <group>
      <Axes />
      <Line points={series(0, TRAIN_N)} color="#2563eb" lineWidth={2} />
      <Line points={series(TRAIN_N - 1, MONTHS)} color="#94a3b8" lineWidth={2} dashed dashSize={0.08} gapSize={0.05} />
      <Line points={[[X(TRAIN_N - 1), Y(SERIES[TRAIN_N - 1]), 0.05], ...f.slice(0, shown).map((v, i) => [X(TRAIN_N + i), Y(v), 0.05] as Vec3)]} color="#dc2626" lineWidth={2.6} />
      <DataCard position={[3.85, 0.9, 0]} title={METHOD_NAME[m]} tone="rose"
        rows={['blue: 5 years used to fit', 'grey dashed: what really happened', 'red: the forecast', `mean absolute error ${MAE[m].toFixed(1)} listings`]} />
    </group>
  );
}

function DecompScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.6)), b = ease(seg(t, 1.8, 3.0));
  const trend = (tt: number) => REG_W[0] + REG_W[1] * tt;
  const season = (m: number) => (m === 0 ? 0 : REG_W[1 + m]);
  const mean = Array.from({ length: 12 }, (_, m) => season(m)).reduce((s, v) => s + v, 0) / 12;
  const names = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  return (
    <group>
      <group position={[0, 0.4, 0]} scale={[1, 0.75, 1]}>
        <Axes />
        <Line points={series(0, TRAIN_N)} color="#cbd5e1" lineWidth={1.6} />
        {a > 0 && <Line points={[[X(0), Y(trend(0) + mean), 0.05], [X((TRAIN_N - 1) * a), Y(trend((TRAIN_N - 1) * a) + mean), 0.05]]} color="#2563eb" lineWidth={3} />}
      </group>
      {names.map((n, m) => { const v = (season(m) - mean) * b, h = (v / 40) * 1.2; return (
        <group key={m} position={[-4.3 + m * 0.42, -2.0, 0]}>
          <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.3, Math.max(0.01, Math.abs(h)), 0.2]} /><meshStandardMaterial color={v >= 0 ? '#bbf7d0' : '#fecaca'} /><Edges color={v >= 0 ? '#16a34a' : '#dc2626'} /></mesh>
          <Label position={[0, -0.85, 0]} size={0.11} color="#475569">{n}</Label>
        </group>); })}
      <DataCard position={[3.6, 0.7, 0]} title="trend + season + noise" tone="violet"
        rows={[`trend: +${REG_W[1].toFixed(2)} listings per month`, 'season (bars): spring busy,', 'winter quiet, same every year', 'what is left over = noise']} />
    </group>
  );
}

function LeakScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.6));
  const set = new Set(LEAK_IDX);
  return (
    <group>
      <group>
        <Line points={[[x0, y0, 0], [x0 + W, y0, 0]]} color="#64748b" lineWidth={1.2} />
        <Line points={SERIES.map((v, i) => [X(i), Y(v), 0.03] as Vec3)} color="#2563eb" lineWidth={1.6} />
        {SERIES.map((v, i) => set.has(i) && <mesh key={i} position={[X(i), Y(v), 0.06]} scale={a}><circleGeometry args={[0.09, 12]} /><meshBasicMaterial color="#dc2626" /></mesh>)}
      </group>
      <DataCard position={[3.6, 0.7, 0]} title="random split = peeking" tone="rose"
        rows={['red: 12 random test months', 'each has known months on', 'both sides, even later ones', `reported error ${LEAK.random.toFixed(1)}`, `honest naive error ${LEAK.honest.toFixed(1)}`]} />
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap} controls={controls}>{node}</Movie3D>
);
export function ForecastMovie({ start = 'naive' as Method }) {
  const [m, setM] = useState<Method>(start);
  return mv(<ForecastScene m={m} />, 2, 'New listings per month; the last 12 months are held out', <Pills label="Method" opts={METHODS} value={m} set={setM} name={(v) => METHOD_NAME[v]} />, m);
}
export const DecompMovie = () => mv(<DecompScene />, 3.4, 'Split the series into a trend and a yearly pattern');
export const LeakMovie = () => mv(<LeakScene />, 1.8, 'Why time series must be split by date');
