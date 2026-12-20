/**
 * Generalization on the linear-regression houses (linregData.ts): underfit vs overfit polynomials, train vs
 * validation error against model complexity (bias–variance), ridge taming degree 8, and 4-fold cross-validation.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { at, Frame, type Box } from './ml1Plot';
import { DEG_CURVE, KFOLD, LAMBDAS, LHOUSES, LTRAIN, lpoly, RIDGE8 } from './linregData';

const INK = '#0f172a', TR = '#1d4ed8', VA = '#b45309';
const B: Box = { x0: -1.2, y0: -1.9, w: 5.6, h: 3.7, xr: [40, 190], yr: [20, 130] };
const pills = <T extends string | number>(opts: [T, string][], v: T, set: (x: T) => void, label: string) => (
  <div className="lsn-pills" role="group" aria-label={label}>{opts.map(([k, l]) => <button key={String(k)} type="button" aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>
);
function Houses() {
  return <>{LHOUSES.filter((h) => h.part !== 'test').map((h) => <mesh key={h.id} position={at(B, h.size, h.price, 0.05)}><sphereGeometry args={[0.075, 14, 14]} /><meshStandardMaterial color={h.part === 'train' ? TR : VA} /></mesh>)}</>;
}
function Fit({ f, grow }: { f: (x: number) => number; grow: number }) {
  const xs = Array.from({ length: 120 }, (_, k) => 45 + (k / 119) * 140).filter((_, k) => k / 119 <= grow);
  return xs.length > 1 ? <Line points={xs.map((x) => at(B, x, f(x), 0.04))} color="#dc2626" lineWidth={3} /> : null;
}
const Readout = ({ lines }: { lines: [string, string][] }) => (
  <group position={[-4.8, 0.7, 0]}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.13} color={c} anchorX="left">{txt}</Label>)}</group>
);

/* 1. underfit / good / overfit */
function FitScene({ d }: { d: number }) {
  const t = useSceneTime(), p = lpoly(d);
  const verdict = d === 0 ? 'underfit: too simple (high bias)' : d === 8 ? 'overfit: memorises noise (high variance)' : d === 1 ? 'good fit' : 'flexible fit';
  return (
    <group>
      <Frame b={B} title="blue: training houses · amber: validation" xl="size (m²)" yl="price (₹ lakh)" />
      <Houses /><Fit f={p.f} grow={seg(t, 0.3, 1.8)} />
      <Readout lines={[[`degree ${d}`, INK], [`training RMSE ${p.trainRmse.toFixed(2)}`, TR], [`validation RMSE ${p.valRmse.toFixed(2)}`, VA], [verdict, '#dc2626']]} />
    </group>
  );
}
export function FitMovie() {
  const [d, setD] = useState(1);
  return <Movie3D key={d} duration={2.2} once camera={[0, 0, 10.6]} caption={() => (d === 0 ? 'Underfitting' : d === 8 ? 'Overfitting' : 'A model that generalises')} controls={pills([[0, 'degree 0'], [1, 'degree 1'], [3, 'degree 3'], [8, 'degree 8']] as [number, string][], d, (x) => setD(Number(x)), 'Degree')}><FitScene d={d} /></Movie3D>;
}

/* 2. bias–variance: error vs complexity */
const EB: Box = { x0: -3.6, y0: -1.8, w: 6.6, h: 3.6, xr: [0, 8], yr: [0, 28] };
function CurveScene() {
  const t = useSceneTime(), n = Math.max(1, Math.ceil(seg(t, 0.3, 3.0) * DEG_CURVE.length));
  const pts = DEG_CURVE.slice(0, n);
  return (
    <group>
      <Frame b={EB} title="error against model complexity" xl="polynomial degree →" yl="RMSE" />
      {[0, 2, 4, 6, 8].map((d) => <Label key={d} position={[at(EB, d, 0)[0], EB.y0 - 0.42, 0]} size={0.1} color="#64748b">{String(d)}</Label>)}
      <Line points={pts.map((p) => at(EB, p.d, p.train, 0.04))} color={TR} lineWidth={3} />
      <Line points={pts.map((p) => at(EB, p.d, p.val, 0.04))} color={VA} lineWidth={3} />
      {pts.map((p) => <group key={p.d}><mesh position={at(EB, p.d, p.train, 0.05)}><sphereGeometry args={[0.06, 12, 12]} /><meshStandardMaterial color={TR} /></mesh><mesh position={at(EB, p.d, p.val, 0.05)}><sphereGeometry args={[0.06, 12, 12]} /><meshStandardMaterial color={VA} /></mesh></group>)}
      <Label position={[3.3, at(EB, 8, DEG_CURVE[8].train)[1], 0]} size={0.12} color={TR} anchorX="left">training</Label>
      <Label position={[3.3, at(EB, 8, DEG_CURVE[8].val)[1] + 0.2, 0]} size={0.12} color={VA} anchorX="left">validation</Label>
      {n >= 3 && <Label position={[at(EB, 0.5, 0)[0], at(EB, 0, 24)[1], 0]} size={0.12} color="#dc2626" anchorX="left">← underfit (high bias)</Label>}
      {n >= DEG_CURVE.length && <Label position={[at(EB, 5, 0)[0], at(EB, 0, 24)[1], 0]} size={0.12} color="#dc2626" anchorX="left">overfit (high variance) →</Label>}
    </group>
  );
}
export const BiasVarianceMovie = () => <Movie3D duration={3.4} once camera={[0, 0, 10.2]} caption={() => 'Training error keeps falling; validation error does not'}><CurveScene /></Movie3D>;

/* 3. ridge regularization on degree 8 */
function RidgeScene({ l }: { l: number }) {
  const t = useSceneTime(), p = lpoly(8, l), r = RIDGE8.find((x) => x.l === l)!;
  return (
    <group>
      <Frame b={B} title="degree-8 polynomial with a ridge penalty" xl="size (m²)" yl="price (₹ lakh)" />
      <Houses /><Fit f={p.f} grow={seg(t, 0.3, 1.8)} />
      <Readout lines={[[`λ = ${l}`, INK], [`training RMSE ${r.train.toFixed(2)}`, TR], [`validation RMSE ${r.val.toFixed(2)}`, VA], ['loss = MSE + λ·Σ w²', '#475569']]} />
    </group>
  );
}
export function RidgeMovie() {
  const [l, setL] = useState(0);
  return <Movie3D key={l} duration={2.2} once camera={[0, 0, 10.6]} caption={() => (l === 0 ? 'No penalty: wild curve' : `Penalty λ = ${l}: smoother curve`)} controls={pills(LAMBDAS.map((x) => [x, `λ = ${x}`]) as [number, string][], l, (x) => setL(Number(x)), 'Lambda')}><RidgeScene l={l} /></Movie3D>;
}

/* 4. k-fold cross-validation */
function KFoldScene() {
  const t = useSceneTime(), f = Math.min(KFOLD.k - 1, Math.floor(seg(t, 0.3, 4.3) * KFOLD.k));
  return (
    <group>
      {Array.from({ length: KFOLD.k }, (_, row) => (
        <group key={row} position={[-3.6, 1.3 - row * 0.85, 0]}>
          <Label position={[-0.6, 0, 0]} size={0.12} color={INK} anchorX="right">{`round ${row + 1}`}</Label>
          {LTRAIN.map((h, i) => {
            const fold = KFOLD.folds.findIndex((fo) => fo.includes(h.id)), isVal = fold === row;
            return (
              <mesh key={h.id} position={[i * 0.36, 0, 0]}>
                <boxGeometry args={[0.3, 0.42, 0.12]} />
                <meshStandardMaterial color={row > f ? '#e2e8f0' : isVal ? '#fcd34d' : '#93c5fd'} />
                <Edges color="#475569" />
              </mesh>
            );
          })}
          {row <= f && <Label position={[6.2, 0, 0]} size={0.13} color={VA} anchorX="left">{`validation RMSE ${KFOLD.scores[row].toFixed(1)}`}</Label>}
        </group>
      ))}
      {f >= KFOLD.k - 1 && <Label position={[0, -2.1, 0]} size={0.14} color={INK}>{`mean over ${KFOLD.k} folds = ${KFOLD.mean.toFixed(1)}: every house is validated exactly once`}</Label>}
      <Label position={[0, 2.1, 0]} size={0.12} color="#475569">16 training houses · amber = held out this round · blue = trained on</Label>
    </group>
  );
}
export const KFoldMovie = () => <Movie3D duration={4.8} once camera={[0, 0, 10.2]} caption={() => '4-fold cross-validation'}><KFoldScene /></Movie3D>;
