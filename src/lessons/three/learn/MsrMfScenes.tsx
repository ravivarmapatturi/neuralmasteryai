/**
 * Matrix factorisation, run for real on the Learn page's matrix (rank 2, λ = 0.1): (1) users and items in the 2-D latent space
 * moving with each ALS half-step, with an optional 40° rotation that leaves every prediction unchanged; (2) ALS vs SGD loss.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrArrow } from './MsrDraw';
import { MSR_ALS, MSR_ROT, MSR_SGD, msrPredict } from './MsrMfMath';
import { at, Frame, Pills, Poly, type Box } from './ml1Plot';

/** label offsets chosen so near-identical pairs (Alice/Bob, Charlie/Diana, and their items) sit on opposite sides */
const UOFF = [[0.12, -0.1], [0.12, 0.14], [0.12, 0.08], [-0.12, 0.12]];
const VOFF = [[0.1, -0.16], [-0.12, -0.06], [0.12, -0.1], [-0.12, 0.02]];
const LB: Box = { x0: -4.6, y0: -2.2, w: 5.2, h: 4.4, xr: [-2.5, 5], yr: [-2.5, 5] };
const UN = ['Alice', 'Bob', 'Charlie', 'Diana'], IN = ['Algebra', 'VecSearch', 'TwoTower', 'GraphRAG'];
type View = 'als' | 'rot';
function LatentScene({ v }: { v: View }) {
  const t = useSceneTime();
  const k = Math.min(MSR_ALS.length - 1, Math.floor(seg(t, 0.3, 6) ** 1.5 * MSR_ALS.length));
  const S = MSR_ALS[k];
  const U = v === 'rot' ? MSR_ROT.U2 : S.U, V = v === 'rot' ? MSR_ROT.V2 : S.V;
  const o = at(LB, 0, 0, 0.04);
  return (
    <group>
      <Frame b={LB} xl="latent factor 1" yl="factor 2" />
      <Poly b={LB} xy={[[-2.5, 0], [5, 0]]} color="#e2e8f0" width={1} />
      <Poly b={LB} xy={[[0, -2.5], [0, 5]]} color="#e2e8f0" width={1} />
      {U.map((p, i) => (
        <group key={`u${i}`}>
          <MsrArrow from={o} to={at(LB, p[0], p[1], 0.06)} color="#2563eb" width={2} />
          <Label position={[at(LB, p[0], p[1])[0] + UOFF[i][0], at(LB, p[0], p[1])[1] + UOFF[i][1], 0.1]} size={0.12} color="#1d4ed8" anchorX={UOFF[i][0] < 0 ? 'right' : 'left'}>{UN[i]}</Label>
        </group>
      ))}
      {V.map((p, i) => (
        <group key={`v${i}`}>
          <mesh position={at(LB, p[0], p[1], 0.08)}><boxGeometry args={[0.14, 0.14, 0.14]} /><meshStandardMaterial color="#ea580c" /></mesh>
          <Label position={[at(LB, p[0], p[1])[0] + VOFF[i][0], at(LB, p[0], p[1])[1] + VOFF[i][1], 0.1]} size={0.11} color="#c2410c" anchorX={VOFF[i][0] < 0 ? 'right' : 'left'}>{IN[i]}</Label>
        </group>
      ))}
      <Label position={[2.4, 1.8, 0]} size={0.15} color="#0f172a">{v === 'rot' ? 'same factors, rotated 40°' : `ALS step ${k + 1}: solved ${S.half}`}</Label>
      <Label position={[2.4, 1.35, 0]} size={0.13} color="#334155">{`loss ${S.loss.toFixed(3)}, RMSE ${S.rmse.toFixed(3)}`}</Label>
      <Label position={[2.4, 0.95, 0]} size={0.13} color="#ea580c">{`Alice · TwoTower = ${msrPredict(U, V, 0, 2).toFixed(3)}`}</Label>
      <Label position={[2.4, 0.4, 0]} size={0.12} color="#475569">blue arrows = users, orange = items</Label>
      <Label position={[2.4, 0.1, 0]} size={0.12} color="#475569">predicted rating = dot product</Label>
      <Label position={[2.4, -0.2, 0]} size={0.12} color="#475569">{v === 'rot' ? 'every dot product is unchanged' : 'two taste clusters emerge'}</Label>
    </group>
  );
}
export function MsrLatentMovie() {
  const [v, setV] = useState<View>('als');
  return (
    <Movie3D key={v} duration={6.5} camera={[0, 0, 10.4]} caption={() => 'ALS: fix items, solve users; then swap'}
      controls={<Pills label="View" opts={['als', 'rot'] as View[]} value={v} set={setV} name={(x) => (x === 'als' ? 'ALS iterations' : 'rotate by 40°')} />}>
      <LatentScene v={v} />
    </Movie3D>
  );
}

const CB: Box = { x0: -4.0, y0: -1.8, w: 5.4, h: 3.6, xr: [0, 200], yr: [0, 30] };
function LossScene() {
  const t = useSceneTime();
  const n = Math.max(2, Math.round(seg(t, 0.3, 5.5) * 200));
  return (
    <group>
      <Frame b={CB} title="regularised loss" xl="ALS half-steps / SGD epochs" />
      <Poly b={CB} xy={MSR_ALS.slice(0, Math.min(n, MSR_ALS.length)).map((s, i) => [i + 1, s.loss])} color="#2563eb" width={2.6} z={0.06} />
      <Poly b={CB} xy={MSR_SGD.loss.slice(0, n).map((l, i) => [i, Math.min(30, l)])} color="#ea580c" />
      <Label position={[3.0, 1.5, 0]} size={0.13} color="#2563eb">{`ALS: ${MSR_ALS[Math.min(n, MSR_ALS.length) - 1].loss.toFixed(2)}`}</Label>
      <Label position={[3.0, 1.1, 0]} size={0.13} color="#ea580c">{`SGD (lr 0.02): ${MSR_SGD.loss[n - 1].toFixed(2)}`}</Label>
      <Label position={[3.0, 0.5, 0]} size={0.12} color="#475569">{`SGD starts at ${MSR_SGD.loss[0].toFixed(1)} (off the chart)`}</Label>
      <Label position={[3.0, 0.2, 0]} size={0.12} color="#475569">ALS: every half-step is an exact solve</Label>
    </group>
  );
}
export function MsrMfLossMovie() {
  return (
    <Movie3D duration={6} camera={[0, 0, 10.4]} caption={() => 'ALS never raises loss; SGD needs many passes'}>
      <LossScene />
    </Movie3D>
  );
}
