/**
 * SGD on a 2-weight least-squares problem (50 samples, y = 1.5·a + 1.0·b + noise), drawn on the real loss surface.
 * (1) full-batch GD vs SGD with a constant step vs SGD with a decaying step; (2) the same GD with and without feature scaling.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { gdStepsToConverge, runSGD, sgdData, sgdLoss, sgdOpt } from './ml1Math';
import { Dots, f2, f3, Frame, Heat, Pills, Poly, type Box } from './ml1Plot';

export const D1 = sgdData(1), OPT1 = sgdOpt(D1);
export const MODES = ['full', 'const', 'decay'] as const;
type Mode = (typeof MODES)[number];
const MNAME: Record<Mode, string> = { full: 'full-batch GD', const: 'SGD, constant step', decay: 'SGD, decaying step' };
export const PATHS = MODES.map((m) => { const p = runSGD(D1, m, m === 'full' ? 0.5 : 0.1, m === 'full' ? 40 : 6); const w = p.at(-1)!; return { m, p, steps: p.length - 1, dist: Math.hypot(w[0] - OPT1[0], w[1] - OPT1[1]) }; });
const lossMap = (D: typeof D1) => (x: number, y: number) => 0.5 + 0.5 * Math.min(1, Math.log(1 + sgdLoss(D, x, y)) / 3);

const PB: Box = { x0: -4.4, y0: -2.1, w: 4.4, h: 4.0, xr: [-1.5, 2.5], yr: [-2, 2] };
const LM1 = lossMap(D1);
function PathScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const P = PATHS[MODES.indexOf(mode)];
  const k = Math.max(1, Math.floor(seg(t, 0.3, 5) * P.steps));
  const w = P.p[k];
  return (
    <group>
      <Frame b={PB} xl="weight w₁" yl="w₂" />
      <Heat b={PB} f={LM1} res={50} />
      <Poly b={PB} xy={P.p.slice(0, k + 1).map((q) => [q[0], q[1]] as [number, number])} color="#111827" width={1.6} z={0.05} />
      <Dots b={PB} pts={[{ x: OPT1[0], y: OPT1[1] }]} r={0.09} colorOf={() => '#16a34a'} />
      <Label position={[2.4, 1.7, 0]} size={0.16} color="#334155">{MNAME[mode]}</Label>
      <Label position={[2.4, 1.25, 0]} size={0.13} color="#475569">{`update ${k} of ${P.steps}`}</Label>
      <Label position={[2.4, 0.85, 0]} size={0.13} color="#475569">{`w = (${f2(w[0])}, ${f2(w[1])})`}</Label>
      <Label position={[2.4, 0.45, 0]} size={0.13} color="#475569">{`distance to optimum ${f3(Math.hypot(w[0] - OPT1[0], w[1] - OPT1[1]))}`}</Label>
      <Label position={[2.4, -0.2, 0]} size={0.12} color="#15803d">{`green = least-squares optimum (${f2(OPT1[0])}, ${f2(OPT1[1])})`}</Label>
      <Label position={[2.4, -0.6, 0]} size={0.12} color="#475569">{mode === 'full' ? 'each step averages all 50 gradients' : 'each step uses one random example'}</Label>
    </group>
  );
}
export function SgdPathMovie({ start = 'const' as Mode }) {
  const [m, setM] = useState<Mode>(start);
  return (
    <Movie3D key={m} duration={5.5} camera={[0, 0.2, 9.6]} caption={() => 'Darker = higher loss. SGD steps are noisy; only a shrinking step lets them settle'}
      controls={<Pills label="Optimizer" opts={MODES} value={m} set={setM} name={(v) => MNAME[v]} />}>
      <PathScene mode={m} />
    </Movie3D>
  );
}

/* ---------- feature scaling ---------- */
export const SCALE = [1, 5].map((s) => ({ s, ...gdStepsToConverge(s) }));
function gdPath(s: number, lr: number, n: number) {
  const D = sgdData(s);
  let w = [-1, -1.5];
  const out = [[...w]];
  for (let i = 0; i < n; i++) {
    const e = D.map((p) => w[0] * p.a + w[1] * p.b - p.y);
    w = [w[0] - lr * e.reduce((a, v, j) => a + v * D[j].a, 0) / D.length, w[1] - lr * e.reduce((a, v, j) => a + v * D[j].b, 0) / D.length];
    out.push([...w]);
  }
  return { D, out };
}
const SPATH = SCALE.map((c) => gdPath(c.s, c.lr, Math.max(c.steps, 2)));
const SB: Box = { x0: -4.4, y0: -2.1, w: 4.4, h: 4.0, xr: [-1.5, 2.5], yr: [-2, 2] };
const SMAPS = SPATH.map((p) => lossMap(p.D));
function ScaleScene({ i }: { i: number }) {
  const t = useSceneTime();
  const S = SPATH[i], C = SCALE[i];
  const k = Math.max(1, Math.floor(seg(t, 0.3, 4.5) * (S.out.length - 1)));
  return (
    <group>
      <Frame b={SB} xl="w₁" yl="w₂" />
      <Heat b={SB} f={SMAPS[i]} res={50} />
      <Poly b={SB} xy={S.out.slice(0, k + 1).map((q) => [q[0], q[1]] as [number, number])} color="#111827" width={1.8} z={0.05} />
      <Label position={[2.4, 1.7, 0]} size={0.16} color="#334155">{i === 0 ? 'both features scale 1' : 'feature b is 5× larger'}</Label>
      <Label position={[2.4, 1.25, 0]} size={0.13} color="#475569">{`condition number ${C.cond.toFixed(1)}`}</Label>
      <Label position={[2.4, 0.85, 0]} size={0.13} color="#475569">{`step size 1/λmax = ${f3(C.lr)}`}</Label>
      <Label position={[2.4, 0.45, 0]} size={0.13} color="#c2410c">{`GD steps to converge: ${C.steps}`}</Label>
    </group>
  );
}
export function ScalingMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Unscaled features stretch the bowl: the safe step is set by the steep direction, so the flat one crawls'}
      controls={<Pills label="Scaling" opts={[0, 1] as number[]} value={i} set={setI} name={(v) => (v === 0 ? 'standardised' : 'unscaled')} />}>
      <ScaleScene i={i} />
    </Movie3D>
  );
}
