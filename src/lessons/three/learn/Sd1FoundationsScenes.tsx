/** Foundations: tail amplification over many calls, and error-budget burn over 30 days. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { budgetLeft, burnRate, tailHit } from './Sd1Sim';

const TF: Frame = { ox: -3.6, oy: -1.9, sx: 7 / 100, sy: 3.4, xMax: 100, yMax: 1 };
function TailScene({ p }: { p: number }) {
  const t = useSceneTime();
  const n = Math.max(1, Math.min(100, Math.round(t * 25)));
  return (
    <group>
      <Plot2D f={TF} xTicks={[25, 50, 75, 100]} yTicks={[0.25, 0.5, 0.75, 1]} xLabel="required backend calls per user request" yLabel="P(user waits on a slow call)" />
      <Curve f={TF} fn={(x) => tailHit(p, x)} to={n} color="#dc2626" />
      <Ball position={fp(TF, n, tailHit(p, n), 0.1)} r={0.1} color="#dc2626" />
      <Label position={[-0.6, 1.2, 0]} size={0.16} color="#334155">{`${n} calls: ${(tailHit(p, n) * 100).toFixed(1)}% of requests hit a slow call`}</Label>
      <Label position={[-0.6, 0.85, 0]} size={0.13} color="#475569">{`each call is slow ${(p * 100).toFixed(1)}% of the time (its own p${100 - p * 100})`}</Label>
    </group>
  );
}
export function TailMovie() {
  const [p, setP] = useState(0.01);
  return (
    <Movie3D key={p} duration={4.4} camera={[0, 0.2, 9.6]} caption={() => 'A rare slow call becomes common when one request waits for many calls: 1 − (1 − p)ⁿ'}
      controls={<Pills label="Slow-call rate" options={[0.01, 0.001]} value={p} onChange={setP} fmt={(v) => `${v * 100}% slow`} />}>
      <TailScene p={p} />
    </Movie3D>
  );
}

const BF: Frame = { ox: -3.6, oy: -1.9, sx: 7 / 30, sy: 3.4 / 100, xMax: 30, yMax: 100 };
function BudgetScene({ fail }: { fail: number }) {
  const t = useSceneTime();
  const day = Math.min(30, t * 7);
  const left = budgetLeft(fail, 0.999, day);
  const out = 30 / burnRate(fail, 0.999);
  return (
    <group>
      <Plot2D f={BF} xTicks={[10, 20, 30]} yTicks={[25, 50, 75, 100]} xLabel="day of the 30-day window" yLabel="error budget left (%)" />
      <Curve f={BF} fn={(x) => budgetLeft(fail, 0.999, x)} to={day} color={burnRate(fail, 0.999) > 1 ? '#dc2626' : '#16a34a'} />
      <Ball position={fp(BF, day, left, 0.1)} r={0.1} color="#2563eb" />
      <Label position={[1.6, 2.0, 0]} size={0.16} color="#334155">{`SLO 99.9%, observed failures ${(fail * 100).toFixed(2)}%`}</Label>
      <Label position={[1.6, 1.7, 0]} size={0.15} color="#c2410c">{`burn rate ${burnRate(fail, 0.999).toFixed(1)}×  →  budget gone ${out >= 30 ? 'only at day 30' : `on day ${out.toFixed(1)}`}`}</Label>
    </group>
  );
}
export function BudgetMovie() {
  const [f, setF] = useState(0.02);
  return (
    <Movie3D key={f} duration={4.6} camera={[0, 0.2, 9.6]} caption={() => 'Burn rate = observed failure rate ÷ allowed failure rate (0.1% for 99.9%)'}
      controls={<Pills label="Failure rate" options={[0.0005, 0.001, 0.02]} value={f} onChange={setF} fmt={(v) => `${(v * 100).toFixed(2)}% failing`} />}>
      <BudgetScene fail={f} />
    </Movie3D>
  );
}
