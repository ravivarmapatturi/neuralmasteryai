/** Conformal prediction companion: calibration-score quantile, and split conformal vs quantile regression vs CQR on heteroscedastic data. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Bar, Dots, Frame, Pills, Poly, Seg, Title } from './ml2Plot';
import { ALPHA, BANDS, CAL_SCORES, EVAL, MEAN, Q_ABS, TEST } from './conformalMath';

type V3 = [number, number, number];

const ord = (n: number) => (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
function QuantileScene() {
  const t = useSceneTime();
  const a = seg(t, 0.3, 3);
  const sorted = [...CAL_SCORES].sort((p, q) => p - q);
  const n = sorted.length, k = Math.ceil((n + 1) * (1 - ALPHA)) - 1;
  const shown = Math.floor(a * n);
  const x0 = -4.2, W = 8.0, y0 = -1.7, H = 3.4, mx = sorted[n - 1];
  return (
    <group>
      {sorted.slice(0, shown).map((s, i) => (i % 3 === 0 ? <Bar key={`c${i}`} x={x0 + (i / n) * W} y0={y0} h={(s / mx) * H} w={0.07} color={i <= k ? '#93c5fd' : '#f97316'} /> : null))}
      {a > 0.95 && <Seg a={[x0, y0 + (Q_ABS / mx) * H, 0]} b={[x0 + W, y0 + (Q_ABS / mx) * H, 0]} color="#dc2626" dashed />}
      {a > 0.95 && <Label position={[x0 + 0.1, y0 + (Q_ABS / mx) * H + 0.2, 0]} size={0.13} color="#dc2626" anchorX="left">{`q̂ = ${Q_ABS.toFixed(3)}: the ⌈(n+1)(1−α)⌉ = ${k + 1}${ord(k + 1)} smallest of ${n}`}</Label>}
      <Title y={2.2}>{`${n} calibration residuals |y − ŷ|, sorted; interval = ŷ ± q̂ for 1 − α = ${1 - ALPHA}`}</Title>
      <Label position={[0, -2.4, 0]} size={0.12} color="#475569">orange = the 10% of calibration points the interval is allowed to miss</Label>
    </group>
  );
}
export function QuantileMovie() {
  return (
    <Movie3D duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Split conformal: one quantile of held-out residuals turns any model into a calibrated interval'}>
      <QuantileScene />
    </Movie3D>
  );
}

type M = 'split conformal' | 'raw quantile regression' | 'CQR';
function BandScene({ m }: { m: M }) {
  const b = BANDS[m]; const e = EVAL[m];
  const x0 = -4.0, W = 6.0, y0 = -0.2, sy = 0.72;
  const at = (x: number, y: number): V3 => [x0 + (x / 3) * W, y0 + Math.max(-2.8, Math.min(2.6, y)) * sy, 0];
  const xs = Array.from({ length: 61 }, (_, i) => i * 0.05);
  const pts = TEST.slice(0, 250);
  return (
    <group>
      <Dots pts={pts.map(([x, y]) => at(x, y))} colors={pts.map(([x, y]) => { const [l, h] = b(x); return y >= l && y <= h ? '#94a3b8' : '#dc2626'; })} r={0.035} />
      <Poly pts={xs.map((x) => at(x, b(x)[0]))} color="#2563eb" w={2.5} />
      <Poly pts={xs.map((x) => at(x, b(x)[1]))} color="#2563eb" w={2.5} />
      <Poly pts={xs.map((x) => at(x, MEAN(x)))} color="#0f172a" w={1.5} />
      <Frame x0={x0} y0={-2.2} w={W} h={0.01} xl="x (noise grows to the right)" />
      <Label position={[2.4, 1.5, 0]} size={0.13} color="#0f172a" anchorX="left">coverage (target 0.90)</Label>
      <Label position={[2.4, 1.15, 0]} size={0.13} color="#334155" anchorX="left">{`overall ${e.all.toFixed(3)}`}</Label>
      <Label position={[2.4, 0.85, 0]} size={0.13} color={Math.abs(e.low - 0.9) > 0.05 ? '#dc2626' : '#16a34a'} anchorX="left">{`x < 1: ${e.low.toFixed(3)}`}</Label>
      <Label position={[2.4, 0.55, 0]} size={0.13} color={Math.abs(e.high - 0.9) > 0.05 ? '#dc2626' : '#16a34a'} anchorX="left">{`x ≥ 2: ${e.high.toFixed(3)}`}</Label>
      <Label position={[2.4, 0.2, 0]} size={0.13} color="#334155" anchorX="left">{`mean width ${e.width.toFixed(2)}`}</Label>
      <Title y={2.2}>{m}</Title>
    </group>
  );
}
export function BandMovie() {
  const [m, setM] = useState<M>('split conformal');
  return (
    <Movie3D key={m} duration={1} camera={[0, 0.2, 9.6]} caption={() => '1,000 test points (250 drawn); red = outside the 90% interval'}
      controls={<Pills value={m} options={['split conformal', 'raw quantile regression', 'CQR'] as M[]} set={setM} label="Method" />}>
      <BandScene m={m} />
    </Movie3D>
  );
}
