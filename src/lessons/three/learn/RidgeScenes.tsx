/**
 * Ridge on a degree-9 polynomial fitted to 12 noisy points of sin(2πx) (Bishop's classic toy).
 * Every fit is a real solve of (XᵀX + λI)w = Xᵀy; the sweep re-solves it for 41 values of λ.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { RD, RIDGE_BEST, RIDGE_LAMS, RIDGE_SWEEP, ridgePoly, truthR } from './ml1Math';
import { Bar3, Curve, Dots, f3, Frame, Pills, Poly, type Box } from './ml1Plot';

export const RIDGE_FITS = RIDGE_LAMS.map((l) => ({ l, ...ridgePoly(l) }));
const lname = (l: number) => (l < 1e-6 ? 'λ ≈ 0' : `λ = ${l >= 1 ? l : l.toExponential(0).replace('e', 'e')}`);

function FitScene({ li }: { li: number }) {
  const t = useSceneTime();
  const F = RIDGE_FITS[li];
  const a = seg(t, 0.2, 2);
  const b: Box = { x0: -4.4, y0: -2.0, w: 4.8, h: 3.7, xr: [0, 1], yr: [-1.8, 1.8] };
  return (
    <group>
      <Frame b={b} xl="x" yl="y" />
      <Curve b={b} f={truthR} color="#94a3b8" width={1.4} />
      <Dots b={b} pts={RD} colorOf={() => '#2563eb'} />
      <Curve b={b} f={F.m} to={a} n={160} color="#ea580c" width={2.6} z={0.08} />
      <Label position={[-2.0, 2.15, 0]} size={0.14} color="#334155">{`train RMSE ${f3(F.train)} · test RMSE ${f3(F.test)}`}</Label>
      {F.w.slice(1).map((w, j) => {
        const h = Math.sign(w) * Math.min(1.6, Math.log10(1 + Math.abs(w)) * 0.6);
        return <Bar3 key={`w${j}`} x={1.0 + j * 0.4} y0={0} h={h * a} w={0.26} color={w >= 0 ? '#ea580c' : '#2563eb'} bottom={j % 2 === 0 ? `w${j + 1}` : undefined} />;
      })}
      <Label position={[2.6, 2.15, 0]} size={0.13} color="#334155">{`weights w1..w9 (log scale), ‖w‖ = ${F.norm.toFixed(F.norm > 10 ? 0 : 2)}`}</Label>
      <Label position={[2.6, -2.1, 0]} size={0.12} color="#475569">grey = true sin(2πx)</Label>
    </group>
  );
}
export function RidgeFitMovie({ start = 0 }: { start?: number }) {
  const [li, setLi] = useState(start);
  return (
    <Movie3D key={li} duration={2.5} camera={[0, 0.2, 9.6]} caption={() => 'Same 12 points, same degree-9 polynomial: only the penalty λ‖w‖² changes'}
      controls={<Pills label="Penalty" opts={[0, 1, 2, 3] as number[]} value={li} set={setLi} name={(i) => lname(RIDGE_LAMS[i])} />}>
      <FitScene li={li} />
    </Movie3D>
  );
}

function SweepScene() {
  const t = useSceneTime();
  const k = Math.max(2, Math.floor(seg(t, 0.3, 4) * RIDGE_SWEEP.length));
  const b: Box = { x0: -4.0, y0: -2.0, w: 7.6, h: 3.8, xr: [-9, 1], yr: [0, 0.6] };
  const s = RIDGE_SWEEP.slice(0, k);
  const cur = s.at(-1)!;
  return (
    <group>
      <Frame b={b} xl="log₁₀ λ   (left: no penalty, overfit · right: heavy penalty, underfit)" yl="RMSE" />
      <Poly b={b} xy={s.map((p) => [p.l10, p.train])} color="#2563eb" />
      <Poly b={b} xy={s.map((p) => [p.l10, p.test])} color="#ea580c" />
      <Label position={[-2.6, 2.15, 0]} size={0.14} color="#2563eb">train</Label>
      <Label position={[-1.6, 2.15, 0]} size={0.14} color="#ea580c">test</Label>
      <Label position={[1.6, 2.15, 0]} size={0.13} color="#334155">{`log λ = ${cur.l10.toFixed(2)}: test ${f3(cur.test)}`}</Label>
      {t > 4 && <mesh position={[b.x0 + ((RIDGE_BEST.l10 + 9) / 10) * b.w, b.y0 + (RIDGE_BEST.test / 0.6) * b.h, 0.08]}><sphereGeometry args={[0.1, 14, 12]} /><meshStandardMaterial color="#16a34a" /></mesh>}
      {t > 4 && <Label position={[b.x0 + ((RIDGE_BEST.l10 + 9) / 10) * b.w, b.y0 + (RIDGE_BEST.test / 0.6) * b.h - 0.35, 0]} size={0.12} color="#15803d">{`best: λ = 1e${RIDGE_BEST.l10}`}</Label>}
    </group>
  );
}
export function RidgeSweepMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Train error only rises with λ; test error dips first: that dip is the bias-variance trade'}>
      <SweepScene />
    </Movie3D>
  );
}
