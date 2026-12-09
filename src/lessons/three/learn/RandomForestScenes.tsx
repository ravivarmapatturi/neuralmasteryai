/**
 * Random forest on the shared 2-D toy: real bootstrap samples, fully grown Gini trees, one random feature per split,
 * majority vote, out-of-bag accuracy. Plus the variance of an average of B correlated trees.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { avgVar, FOREST_BS, FORESTS, TRAIN2 } from './ml1Math';
import { Dots, f2, Frame, Heat, Pills, pc, Poly, type Box } from './ml1Plot';

const FB: Box = { x0: -4.4, y0: -2.1, w: 5.6, h: 3.75, xr: [-3, 3], yr: [-2, 2] };
function ForestScene({ i }: { i: number }) {
  const F = FORESTS[i];
  return (
    <group>
      <Frame b={FB} xl="x₁" yl="x₂" />
      <Heat b={FB} f={F.vote} res={90} />
      <Dots b={FB} pts={TRAIN2} r={0.06} />
      <Label position={[3.0, 1.7, 0]} size={0.16} color="#334155">{`${F.B} tree${F.B > 1 ? 's' : ''}`}</Label>
      <Label position={[3.0, 1.3, 0]} size={0.13} color="#475569">shade = share of trees voting orange</Label>
      <Label position={[3.0, 0.7, 0]} size={0.13} color="#c2410c">{`test accuracy ${pc(F.test)}`}</Label>
      <Label position={[3.0, 0.3, 0]} size={0.13} color="#475569">{`one tree alone: ${pc(F.single)}`}</Label>
      {F.B >= 10 && <Label position={[3.0, -0.3, 0]} size={0.13} color="#334155">{`out-of-bag accuracy ${pc(F.oobAcc)}`}</Label>}
      <Label position={[3.0, -0.7, 0]} size={0.12} color="#475569">{`each tree misses ${pc(F.oobFrac)} of the rows`}</Label>
    </group>
  );
}
export function ForestMovie({ start = 2 }: { start?: number }) {
  const [i, setI] = useState(start);
  return (
    <Movie3D key={i} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Each tree sees a bootstrap sample and random features; the vote smooths their jagged boxes'}
      controls={<Pills label="Trees" opts={[0, 1, 2] as number[]} value={i} set={setI} name={(v) => `${FOREST_BS[v]} tree${FOREST_BS[v] > 1 ? 's' : ''}`} />}>
      <ForestScene i={i} />
    </Movie3D>
  );
}

const RHOS = [0, 0.3, 0.7];
const RC = ['#16a34a', '#ea580c', '#dc2626'];
const VB: Box = { x0: -3.6, y0: -2.0, w: 5.0, h: 3.8, xr: [1, 100], yr: [0, 1] };
function VarScene() {
  const t = useSceneTime();
  const n = Math.max(2, Math.round(seg(t, 0.3, 3.5) * 100));
  return (
    <group>
      <Frame b={VB} xl="number of trees B" yl="variance / σ²" />
      {RHOS.map((r, j) => <Poly key={`v${j}`} b={VB} xy={Array.from({ length: n }, (_, k) => [k + 1, avgVar(r, k + 1)] as [number, number])} color={RC[j]} width={2.4} />)}
      {RHOS.map((r, j) => <Label key={`l${j}`} position={[3.2, 1.4 - j * 0.45, 0]} size={0.13} color={RC[j]}>{`ρ = ${r}: ${f2(avgVar(r, n))} at B = ${n}`}</Label>)}
      <Label position={[3.2, -0.3, 0]} size={0.12} color="#475569">floor = ρ: more trees</Label>
      <Label position={[3.2, -0.6, 0]} size={0.12} color="#475569">cannot remove shared error</Label>
    </group>
  );
}
export function VarianceMovie() {
  return (
    <Movie3D duration={4} camera={[0, 0.2, 9.6]} caption={() => 'Var(average) = ρσ² + (1 − ρ)σ²/B: only decorrelating the trees lowers the floor'}>
      <VarScene />
    </Movie3D>
  );
}
