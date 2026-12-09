/**
 * Logistic regression on 40 points in 2-D (two overlapping Gaussian classes), trained with real batch gradient descent
 * on the mean log-loss (lr 0.5, 300 steps). Scenes: score → sigmoid, the moving decision boundary, and why log-loss beats squared error.
 */
import { useMemo } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { LG, LOG_HIST, sig } from './ml1Math';
import { Curve, Dots, f2, f3, Frame, Heat, Poly, type Box } from './ml1Plot';

const stepAt = (t: number) => Math.min(LOG_HIST.length - 1, Math.round(seg(t, 0.3, 5) ** 2 * (LOG_HIST.length - 1)));

const SB: Box = { x0: -4.4, y0: -1.9, w: 4.6, h: 3.6, xr: [-6, 6], yr: [-0.15, 1.15] };
const LB: Box = { x0: 1.2, y0: -1.9, w: 3.2, h: 3.6, xr: [0.001, 1], yr: [0, 4.6] };
function SigmoidScene() {
  const t = useSceneTime();
  const k = stepAt(t);
  const w = LOG_HIST[k].w;
  const pts = LG.map((p) => ({ x: Math.max(-6, Math.min(6, w[0] + w[1] * p.x + w[2] * p.y)), y: p.c * 1 + (p.c ? -0.04 : 0.04), c: p.c }));
  return (
    <group>
      <Frame b={SB} title={`step ${k}: score z = ${f2(w[0])} + ${f2(w[1])}·x₁ + ${f2(w[2])}·x₂`} xl="score z" yl="P(y=1)" />
      <Curve b={SB} f={sig} color="#0f766e" width={2.6} />
      <Dots b={SB} pts={pts} r={0.07} />
      <Frame b={LB} title="loss for a true positive" xl="predicted p" />
      <Curve b={LB} f={(p) => -Math.log(p)} from={0.01} color="#ea580c" width={2.4} />
      <Curve b={LB} f={(p) => (1 - p) ** 2} color="#2563eb" width={2.4} />
      <Label position={[3.4, 1.0, 0]} size={0.13} color="#ea580c">−log p (log-loss)</Label>
      <Label position={[3.4, 0.6, 0]} size={0.13} color="#2563eb">(1 − p)² (squared)</Label>
      <Label position={[3.4, 0.2, 0]} size={0.12} color="#475569">{`at p = 0.01: ${f2(-Math.log(0.01))} vs ${f2(0.99 ** 2)}`}</Label>
    </group>
  );
}
export function SigmoidMovie() {
  return (
    <Movie3D duration={5.5} camera={[0, 0.2, 9.6]} caption={() => 'Training stretches the scores apart so the sigmoid turns them into confident probabilities'}>
      <SigmoidScene />
    </Movie3D>
  );
}

const BB: Box = { x0: -4.4, y0: -2.1, w: 5.0, h: 4.0, xr: [-3, 3.2], yr: [-2.6, 2.6] };
const CB: Box = { x0: 1.6, y0: -1.6, w: 2.8, h: 2.6, xr: [0, 300], yr: [0.25, 0.7] };
function BoundaryScene() {
  const t = useSceneTime();
  const k = stepAt(t);
  const w = LOG_HIST[k].w;
  const f = useMemo(() => (x: number, y: number) => sig(w[0] + w[1] * x + w[2] * y), [w]);
  const line = (x: number) => (Math.abs(w[2]) < 1e-6 ? 99 : -(w[0] + w[1] * x) / w[2]);
  return (
    <group>
      <Frame b={BB} xl="x₁" yl="x₂" />
      {k > 0 && <Heat b={BB} f={f} res={40} />}
      {k > 0 && <Curve b={BB} f={line} color="#111827" width={2.2} />}
      <Dots b={BB} pts={LG} r={0.07} />
      <Label position={[-1.9, 2.25, 0]} size={0.14} color="#334155">boundary: P(y=1) = 0.5, i.e. z = 0</Label>
      <Frame b={CB} title={`mean log-loss ${f3(LOG_HIST[k].L)}`} xl="gradient step" />
      <Poly b={CB} xy={LOG_HIST.slice(0, k + 1).filter((_, i) => i % 3 === 0 || i === k).map((h, i) => [i === 0 ? 0 : Math.min(k, i * 3), h.L])} color="#ea580c" />
    </group>
  );
}
export function BoundaryMovie() {
  return (
    <Movie3D duration={5.5} camera={[0, 0.2, 9.6]} caption={() => 'Gradient descent on log-loss rotates and sharpens the linear boundary'}>
      <BoundaryScene />
    </Movie3D>
  );
}
