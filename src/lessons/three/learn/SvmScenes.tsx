/**
 * SVMs trained for real with dual coordinate descent (liblinear-style; the bias is an extra constant feature).
 * (1) 25 points in 2-D for C = 0.05, 1, 100: margin, support vectors; (2) 16 points on a line, not separable,
 * lifted by φ(x) = (x, x²/3) where a linear SVM separates them.
 */
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { LIFT, RING, SV, SVM_CS, SVMS } from './ml1Math';
import { at, Curve, Dots, f2, Frame, Pills, type Box } from './ml1Plot';

const MB: Box = { x0: -4.4, y0: -2.1, w: 5.6, h: 3.75, xr: [-3, 3.2], yr: [-2.2, 2.2] };
function MarginScene({ i }: { i: number }) {
  const S = SVMS[i];
  const [w1, w2, b] = S.w;
  const line = (off: number) => (x: number) => (off - b - w1 * x) / w2;
  const sv = new Set(S.sv);
  return (
    <group>
      <Frame b={MB} xl="x₁" yl="x₂" />
      <Curve b={MB} f={line(0)} color="#111827" width={2.6} />
      <Curve b={MB} f={line(1)} color="#ea580c" width={1.3} />
      <Curve b={MB} f={line(-1)} color="#2563eb" width={1.3} />
      <Dots b={MB} pts={SV} r={0.07} />
      {SV.map((p, k) => sv.has(k) && (
        <mesh key={`s${k}`} position={at(MB, p.x, p.y, 0.05)}><torusGeometry args={[0.13, 0.02, 8, 24]} /><meshStandardMaterial color="#111827" /></mesh>
      ))}
      <Label position={[3.0, 1.7, 0]} size={0.16} color="#334155">{`C = ${S.C}`}</Label>
      <Label position={[3.0, 1.3, 0]} size={0.13} color="#475569">{`margin width 2/‖w‖ = ${f2(S.width)}`}</Label>
      <Label position={[3.0, 0.9, 0]} size={0.13} color="#475569">{`support vectors (ringed): ${S.sv.length} of ${SV.length}`}</Label>
      <Label position={[3.0, 0.5, 0]} size={0.13} color="#475569">{`training errors: ${S.errors}`}</Label>
      <Label position={[3.0, -0.2, 0]} size={0.12} color="#475569">{S.C < 0.5 ? 'small C: wide, soft margin' : S.C > 10 ? 'large C: narrow, hard margin' : 'medium C'}</Label>
    </group>
  );
}
export function MarginMovie({ start = 1 }: { start?: number }) {
  const [i, setI] = useState(start);
  return (
    <Movie3D key={i} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'The boundary (black) sits midway between the margin lines; only ringed points define it'}
      controls={<Pills label="C" opts={[0, 1, 2] as number[]} value={i} set={setI} name={(v) => `C = ${SVM_CS[v]}`} />}>
      <MarginScene i={i} />
    </Movie3D>
  );
}

const LB: Box = { x0: -3.6, y0: -2.0, w: 7.2, h: 3.9, xr: [-3.2, 3.2], yr: [-0.6, 3.4] };
export const LIFT_T = Math.sqrt((3 * LIFT.w[2]) / -LIFT.w[1]);
function LiftScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.8, 2.6));
  const pts = RING.map((p) => ({ x: p.x, y: lerp(0, (p.x * p.x) / 3, a), c: p.c }));
  const h = -LIFT.w[2] / LIFT.w[1];
  return (
    <group>
      <Frame b={LB} xl="x (original single feature)" yl={a > 0.5 ? 'x²/3' : ''} />
      {a > 0.05 && <Curve b={LB} f={(x) => (x * x) / 3} color="#cbd5e1" width={1.2} />}
      <Dots b={LB} pts={pts} r={0.09} />
      {t > 3 && <Curve b={LB} f={() => h} color="#111827" width={2.4} />}
      <Label position={[0, 2.25, 0]} size={0.14} color="#334155">{a < 0.5 ? 'orange in the middle, blue at both ends: no single threshold works' : `lifted: the line x²/3 = ${f2(h)} separates them perfectly`}</Label>
      {t > 3 && <Label position={[0, 1.9, 0]} size={0.13} color="#c2410c">{`back in 1-D that is the rule |x| < ${f2(LIFT_T)}: a curved boundary from a linear SVM`}</Label>}
    </group>
  );
}
export function LiftMovie() {
  return (
    <Movie3D duration={4} camera={[0, 0.2, 9.6]} caption={() => 'Map x → (x, x²/3): a linear separator in the new space is a curved one in the old'}>
      <LiftScene />
    </Movie3D>
  );
}
