/**
 * Naive Bayes vs LDA vs QDA on two 2-D Gaussian classes with different, correlated covariances
 * (40 training points per class, 500 test points per class). Each model is fitted for real from class means and covariances.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { GD_TRAIN, GEN_KINDS, genParams, GENS } from './ml1Math';
import { Bar3, Dots, Frame, Heat, Pills, pc, type Box } from './ml1Plot';

const GB: Box = { x0: -4.4, y0: -2.1, w: 5.6, h: 3.75, xr: [-3.2, 3.2], yr: [-2.6, 3.0] };
const NOTE = ['diagonal covariance per class: axis-aligned ellipses', 'one shared covariance: a straight boundary', 'own covariance per class: a curved boundary'];
function GenScene({ i }: { i: number }) {
  const G = GENS[i];
  return (
    <group>
      <Frame b={GB} xl="x₁" yl="x₂" />
      <Heat b={GB} f={G.f} res={70} />
      <Dots b={GB} pts={GD_TRAIN} r={0.06} />
      <Label position={[3.0, 1.7, 0]} size={0.16} color="#334155">{G.k}</Label>
      <Label position={[3.0, 1.3, 0]} size={0.12} color="#475569">{NOTE[i]}</Label>
      <Label position={[3.0, 0.7, 0]} size={0.13} color="#334155">{`train accuracy ${pc(G.train)}`}</Label>
      <Label position={[3.0, 0.3, 0]} size={0.13} color="#c2410c">{`test accuracy ${pc(G.test)}`}</Label>
      <Label position={[3.0, -0.3, 0]} size={0.12} color="#475569">{`parameters in 2-D: ${genParams(G.k, 2)}`}</Label>
    </group>
  );
}
export function GenMovie({ start = 0 }: { start?: number }) {
  const [i, setI] = useState(start);
  return (
    <Movie3D key={i} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Fit a Gaussian to each class, then classify with Bayes’ rule; shading = P(orange | x)'}
      controls={<Pills label="Model" opts={[0, 1, 2] as number[]} value={i} set={setI} name={(v) => GEN_KINDS[v]} />}>
      <GenScene i={i} />
    </Movie3D>
  );
}

const DS = [2, 10, 100];
const COL = ['#16a34a', '#2563eb', '#ea580c'];
function ParamScene({ d }: { d: number }) {
  const t = useSceneTime();
  const a = seg(t, 0.2, 1.5);
  return (
    <group>
      {GEN_KINDS.map((k, j) => {
        const n = genParams(k, d);
        return <Bar3 key={k} x={-2.6 + j * 2.6} y0={-1.6} h={(Math.log10(n) / 4.2) * 3.4 * a} w={1.0} color={COL[j]} top={n.toLocaleString('en-US')} bottom={k} />;
      })}
      <Label position={[0, 2.25, 0]} size={0.15} color="#334155">{`parameters to estimate, 2 classes, d = ${d} features (log-height bars)`}</Label>
    </group>
  );
}
export function ParamMovie() {
  const [d, setD] = useState(10);
  return (
    <Movie3D key={d} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'More flexible = more parameters to estimate from the same data'}
      controls={<Pills label="Features" opts={DS} value={d} set={setD} name={(v) => `d = ${v}`} />}>
      <ParamScene d={d} />
    </Movie3D>
  );
}
