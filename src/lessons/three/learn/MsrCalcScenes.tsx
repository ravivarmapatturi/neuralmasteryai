/**
 * Optimisation, run for real: four optimisers race down the ill-conditioned bowl ½(x² + 10y²) (path drawn step by step),
 * and Newton's method vs gradient descent on e^x − 2x with the error on a log scale.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { msrBowl, MSR_NEWTON, MSR_OPT_NAME, MSR_OPTS, MSR_XSTAR, msrF1, type MsrOpt } from './MsrCalcMath';
import { at, Curve, Dots, Frame, Pills, Poly, type Box } from './ml1Plot';

const BB: Box = { x0: -4.4, y0: -1.9, w: 5.8, h: 3.8, xr: [-4.6, 4.6], yr: [-1.9, 1.9] };
const LEVELS = [0.5, 2, 4.5, 8, 12.5];
function BowlScene({ o }: { o: MsrOpt }) {
  const t = useSceneTime();
  const R = MSR_OPTS[o];
  const n = Math.max(1, Math.round(seg(t, 0.3, 6) ** 1.6 * 100));
  const p = R.path.slice(0, n + 1), cur = p[p.length - 1];
  return (
    <group>
      <Frame b={BB} xl="x (flat direction, curvature 1)" yl="y" />
      {LEVELS.map((c) => (
        <Poly key={`lv${c}`} b={BB} color="#cbd5e1" width={1} xy={Array.from({ length: 81 }, (_, i) => { const a = (i / 80) * 2 * Math.PI; return [Math.sqrt(2 * c) * Math.cos(a), Math.sqrt(c / 5) * Math.sin(a)] as [number, number]; })} />
      ))}
      <Poly b={BB} xy={p} color="#ea580c" width={2.2} z={0.06} />
      <Dots b={BB} pts={[{ x: cur[0], y: cur[1] }]} r={0.08} colorOf={() => '#ea580c'} />
      <Dots b={BB} pts={[{ x: 0, y: 0 }]} r={0.06} colorOf={() => '#16a34a'} />
      <Label position={[3.0, 1.7, 0]} size={0.15} color="#0f172a">{MSR_OPT_NAME[o]}</Label>
      <Label position={[3.0, 1.25, 0]} size={0.13} color="#334155">{`step ${n}: f = ${msrBowl(cur[0], cur[1]).toExponential(2)}`}</Label>
      <Label position={[3.0, 0.85, 0]} size={0.13} color="#334155">{R.reached > 0 ? `f < 0.001 after ${R.reached} steps` : 'never reaches f < 0.001'}</Label>
      <Label position={[3.0, 0.2, 0]} size={0.12} color="#475569">y is 10x steeper than x:</Label>
      <Label position={[3.0, -0.1, 0]} size={0.12} color="#475569">condition number κ = 10</Label>
      <Label position={[3.0, -0.4, 0]} size={0.12} color="#475569">GD stable only for η &lt; 2/10 = 0.2</Label>
    </group>
  );
}
export function MsrBowlMovie({ start = 'gdSmall' as MsrOpt }) {
  const [o, setO] = useState<MsrOpt>(start);
  return (
    <Movie3D key={o} duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'Same start (−4, 1.5), same bowl, different update rules'}
      controls={<Pills label="Optimiser" opts={['gdSmall', 'gdBig', 'momentum', 'adam'] as MsrOpt[]} value={o} set={setO} name={(v) => MSR_OPT_NAME[v]} />}>
      <BowlScene o={o} />
    </Movie3D>
  );
}

const FB: Box = { x0: -4.4, y0: -1.9, w: 4.2, h: 3.8, xr: [-0.6, 2.2], yr: [0, 5.5] };
const EB: Box = { x0: 1.0, y0: -1.6, w: 3.4, h: 3.0, xr: [0, 6], yr: [-10, 1] };
const lg = (v: number) => Math.log10(Math.max(1e-10, v));
function NewtonScene() {
  const t = useSceneTime();
  const k = Math.min(6, Math.floor(seg(t, 0.3, 5.5) * 7));
  const N = MSR_NEWTON;
  return (
    <group>
      <Frame b={FB} title="f(x) = eˣ − 2x" xl="x" />
      <Curve b={FB} f={msrF1} color="#0f766e" />
      <Poly b={FB} xy={[[MSR_XSTAR, 0], [MSR_XSTAR, 5.5]]} color="#16a34a" width={1} />
      <Dots b={FB} pts={N.nt.slice(0, k + 1).map((x) => ({ x, y: msrF1(x) }))} r={0.06} colorOf={() => '#ea580c'} />
      <Dots b={FB} pts={N.gd.slice(0, k + 1).map((x) => ({ x, y: msrF1(x) + 0.0 }))} r={0.045} colorOf={() => '#2563eb'} />
      <Frame b={EB} title="log₁₀ |x − x*|" xl="iteration" />
      <Poly b={EB} xy={N.ntErr.slice(0, k + 1).map((e, i) => [i, lg(e)])} color="#ea580c" />
      <Poly b={EB} xy={N.gdErr.slice(0, k + 1).map((e, i) => [i, lg(e)])} color="#2563eb" />
      <Label position={[2.7, -2.35, 0]} size={0.12} color="#475569">{`orange Newton ${N.ntErr[k].toExponential(1)} · blue GD η=0.25 ${N.gdErr[k].toExponential(1)}`}</Label>
      <Label position={at(FB, 0.8, 5.0)} size={0.12} color="#16a34a">green line: x* = ln 2</Label>
    </group>
  );
}
export function MsrNewtonMovie() {
  return (
    <Movie3D duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Newton divides by the curvature: digits of accuracy double each step near the minimum'}>
      <NewtonScene />
    </Movie3D>
  );
}
