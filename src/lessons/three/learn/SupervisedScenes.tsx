/**
 * Supervised learning on two toys: (1) the best constant under squared vs absolute loss on 9 skewed labels,
 * (2) linear, 4-NN and depth-3 tree models fitted to 24 points of y = sin(1.6x) + 0.5x + noise, tested inside and beyond the data.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { bestConstant, FAMILY, mse, S1, S1_FAR, S1_TEST, SKEW, truth1, type Model1 } from './ml1Math';
import { at, Curve, Dots, f2, f3, Frame, Pills, Poly, type Box } from './ml1Plot';

export const SQ = bestConstant('sq'), ABS = bestConstant('abs');
const avgModel: Model1 = (x) => (FAMILY[1].m(x) + FAMILY[2].m(x)) / 2;
export const AVG = { train: mse(avgModel, S1), test: mse(avgModel, S1_TEST), far: mse(avgModel, S1_FAR) };

/* ---------- 1. the loss decides the target ---------- */
function LossScene({ loss }: { loss: 'sq' | 'abs' }) {
  const t = useSceneTime();
  const R = loss === 'sq' ? SQ : ABS;
  const k = Math.max(2, Math.floor(seg(t, 0.3, 4) * R.curve.length));
  const shown = R.curve.slice(0, k);
  const cur = shown.at(-1)!;
  const line: Box = { x0: -4.3, y0: -0.2, w: 3.9, h: 0.01, xr: [0, 12.5], yr: [0, 1] };
  const plot: Box = { x0: 0.6, y0: -1.9, w: 3.8, h: 3.4, xr: [0, 12.5], yr: [0, loss === 'sq' ? 40 : 10] };
  return (
    <group>
      <Frame b={line} title="9 labels (one outlier at 12)" xl="label value y" />
      <Dots b={line} pts={SKEW.map((v) => ({ x: v, y: 0 }))} r={0.09} colorOf={() => '#2563eb'} scaleOf={(i) => (i > 0 && SKEW[i] === SKEW[i - 1] ? 0.7 : 1)} />
      <mesh position={at(line, cur[0], 0, 0.1)}><boxGeometry args={[0.05, 0.7, 0.05]} /><meshStandardMaterial color="#ea580c" /></mesh>
      <Label position={[mx2(line, cur[0]), 0.55, 0]} size={0.13} color="#c2410c">{`c = ${cur[0].toFixed(2)}`}</Label>
      <Label position={[-2.35, -1.2, 0]} size={0.14} color="#334155">{t > 4 ? `best constant: ${R.c.toFixed(2)} (${loss === 'sq' ? 'the mean' : 'the median'})` : 'sliding c across the line…'}</Label>
      <Label position={[-2.35, -1.6, 0]} size={0.12} color="#475569">{`mean = ${SQ.c.toFixed(2)}, median = ${ABS.c.toFixed(2)}`}</Label>
      <Frame b={plot} title={loss === 'sq' ? 'average squared error (y − c)²' : 'average absolute error |y − c|'} xl="constant prediction c" />
      <Poly b={plot} xy={shown} color="#ea580c" />
      <Label position={[2.5, -2.45, 0]} size={0.12} color="#475569">{`current loss ${f2(cur[1])}, minimum ${f2(R.L)}`}</Label>
    </group>
  );
}
const mx2 = (b: Box, v: number) => at(b, v, 0)[0];
export function LossTargetMovie() {
  const [l, setL] = useState<'sq' | 'abs'>('sq');
  return (
    <Movie3D key={l} duration={4.5} camera={[0, 0.2, 9.6]} caption={() => (l === 'sq' ? 'Squared error is minimised by the mean: the outlier at 12 drags it right' : 'Absolute error is minimised by the median: the outlier barely matters')}
      controls={<Pills label="Loss" opts={['sq', 'abs'] as const} value={l} set={setL} name={(v) => (v === 'sq' ? 'squared loss' : 'absolute loss')} />}>
      <LossScene loss={l} />
    </Movie3D>
  );
}

/* ---------- 2. model families inside and beyond the data ---------- */
const KINDS = ['linear', 'knn', 'tree', 'avg'] as const;
type Kind = (typeof KINDS)[number];
const NAME: Record<Kind, string> = { linear: 'linear', knn: '4-nearest neighbours', tree: 'tree (depth 3)', avg: 'average of k-NN + tree' };
function FamilyScene({ kind }: { kind: Kind }) {
  const t = useSceneTime();
  const fam = kind === 'avg' ? { m: avgModel, ...AVG } : FAMILY[KINDS.indexOf(kind)];
  const b: Box = { x0: -4.3, y0: -2.2, w: 8.4, h: 3.9, xr: [0, 4.5], yr: [-0.4, 3.2] };
  const reach = 3 + seg(t, 1, 3) * 1.5;
  return (
    <group>
      <Frame b={b} xl="input x (training data only covers 0 to 3)" />
      <mesh position={[(at(b, 3, 0)[0] + at(b, 4.5, 0)[0]) / 2, b.y0 + b.h / 2, -0.02]}><planeGeometry args={[at(b, 4.5, 0)[0] - at(b, 3, 0)[0], b.h]} /><meshStandardMaterial color="#fde68a" transparent opacity={0.45} /></mesh>
      <Label position={[at(b, 3.75, 0)[0], b.y0 + b.h - 0.2, 0]} size={0.13} color="#92400e">no training data here</Label>
      <Curve b={b} f={truth1} color="#94a3b8" width={1.4} />
      <Dots b={b} pts={S1} r={0.06} colorOf={() => '#2563eb'} />
      <Curve b={b} f={fam.m} to={reach} n={150} color="#ea580c" width={2.8} z={0.08} />
      <Label position={[-2.4, 2.2, 0]} size={0.15} color="#c2410c">{NAME[kind]}</Label>
      <Label position={[1.6, 2.2, 0]} size={0.13} color="#334155">{`MSE train ${f3(fam.train)} · inside ${f3(fam.test)} · beyond ${f3(fam.far)}`}</Label>
      <Label position={[-2.4, 1.85, 0]} size={0.12} color="#64748b">grey = true function</Label>
    </group>
  );
}
export function FamilyMovie({ start = 'linear' as Kind }) {
  const [k, setK] = useState<Kind>(start);
  return (
    <Movie3D key={k} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Same 24 points, different bets: watch what each model does once x passes 3'}
      controls={<Pills label="Model" opts={KINDS} value={k} set={setK} name={(v) => NAME[v]} />}>
      <FamilyScene kind={k} />
    </Movie3D>
  );
}
