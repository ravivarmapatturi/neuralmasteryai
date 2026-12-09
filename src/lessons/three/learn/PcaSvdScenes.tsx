/** PCA / SVD companion: sweep a direction and watch projected variance, reconstruction residuals, and a scree plot (raw vs standardized). */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Bar, Dots, Frame, Pills, Poly, Seg, Title } from './ml2Plot';
import { FEAT, LAM, PX, reconErr, SCREE, TH1, TOTAL, varAlong } from './pcaMath';

const S = 0.75, OX = -2.0, OY = -0.2;
const at = (p: [number, number]): [number, number, number] => [OX + p[0] * S, OY + p[1] * S, 0];

function SweepScene() {
  const t = useSceneTime();
  const th = Math.min(t / 6, 1) * Math.PI;
  const shown = th > TH1 - 0.02 && th < TH1 + 0.25 ? TH1 : th;
  const u: [number, number] = [Math.cos(shown), Math.sin(shown)];
  const proj = PX.map((p) => { const c = p[0] * u[0] + p[1] * u[1]; return at([c * u[0], c * u[1]]); });
  const N = 60, x0 = 1.4, y0 = -1.7, W = 3.0, H = 3.2, vmax = LAM[0] * 1.05;
  const curve = Array.from({ length: N + 1 }, (_, i) => (i / N) * Math.PI).filter((a) => a <= th).map((a): [number, number, number] => [x0 + (a / Math.PI) * W, y0 + (varAlong(a) / vmax) * H, 0]);
  const v = varAlong(shown);
  return (
    <group>
      <Dots pts={PX.map((p) => at(p))} colors="#94a3b8" r={0.05} />
      <Dots pts={proj} colors="#2563eb" r={0.045} prefix="pj" />
      <Seg a={at([-2.4 * u[0], -2.4 * u[1]])} b={at([2.4 * u[0], 2.4 * u[1]])} color="#2563eb" w={2} />
      <Frame x0={x0} y0={y0} w={W} h={H} xl="direction angle 0 → 180°" yl="variance of the projection" />
      <Poly pts={curve} color="#ea580c" w={2.5} />
      <Title y={2.15}>{`angle ${(shown * 180 / Math.PI).toFixed(0)}°: projected variance ${v.toFixed(2)} (max ${LAM[0].toFixed(2)} at ${(TH1 * 180 / Math.PI).toFixed(0)}°)`}</Title>
    </group>
  );
}
export function SweepMovie() {
  return (
    <Movie3D duration={7} camera={[0, 0.2, 9.6]} caption={() => 'PC1 = the direction whose projections spread out the most (the top eigenvector of the covariance)'}>
      <SweepScene />
    </Movie3D>
  );
}

type Dir = 'PC1' | 'PC2';
function ReconScene({ d }: { d: Dir }) {
  const th = d === 'PC1' ? TH1 : TH1 + Math.PI / 2;
  const u: [number, number] = [Math.cos(th), Math.sin(th)];
  const at0 = (p: [number, number]): [number, number, number] => [p[0] * 1.1, -0.2 + p[1] * 1.1, 0];
  return (
    <group>
      <Seg a={at0([-(d === 'PC1' ? 3.6 : 1.9) * u[0], -(d === 'PC1' ? 3.6 : 1.9) * u[1]])} b={at0([(d === 'PC1' ? 3.6 : 1.9) * u[0], (d === 'PC1' ? 3.6 : 1.9) * u[1]])} color="#2563eb" w={2} />
      {PX.map((p, i) => { const c = p[0] * u[0] + p[1] * u[1]; return <Seg key={`res${i}`} a={at0(p)} b={at0([c * u[0], c * u[1]])} color="#dc2626" w={1} />; })}
      <Dots pts={PX.map(at0)} colors="#334155" r={0.05} />
      <Title y={2.15}>{`keep only ${d}: mean squared residual ${reconErr(th).toFixed(2)} = total ${TOTAL.toFixed(2)} − kept ${(TOTAL - reconErr(th)).toFixed(2)}`}</Title>
      <Label position={[0, -2.45, 0]} size={0.13} color="#475569">red = what is lost when each point is replaced by its projection</Label>
    </group>
  );
}
export function ReconMovie() {
  const [d, setD] = useState<Dir>('PC1');
  return (
    <Movie3D key={d} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Max variance kept = min reconstruction error lost: the same direction'}
      controls={<Pills value={d} options={['PC1', 'PC2'] as Dir[]} set={setD} label="Direction" />}>
      <ReconScene d={d} />
    </Movie3D>
  );
}

type Sc = 'standardized' | 'raw units';
function ScreeScene({ m }: { m: Sc }) {
  const s = m === 'raw units' ? SCREE.raw : SCREE.std;
  return (
    <group>
      <Label position={[-2.4, 2.0, 0]} size={0.14} color="#334155">explained variance per component</Label>
      {s.ratio.map((v, i) => <Bar key={`r${i}`} x={-4.0 + i * 0.65} y0={-1.6} h={v * 3.2} w={0.42} color={i < 2 ? '#2563eb' : '#93c5fd'} top={`${(v * 100).toFixed(0)}%`} label={`PC${i + 1}`} />)}
      <Poly pts={s.cum.map((c, i): [number, number, number] => [-4.0 + i * 0.65, -1.6 + c * 3.2, 0.15])} color="#ea580c" w={2} />
      <Label position={[2.6, 2.0, 0]} size={0.14} color="#334155">|loading| of each feature on PC1</Label>
      {s.pc1.map((v, i) => <Bar key={`l${i}`} x={0.6 + i * 0.68} y0={-1.6} h={v * 3.0} w={0.42} color={i === 5 ? '#dc2626' : '#16a34a'} top={v.toFixed(2)} label={FEAT[i]} />)}
      <Label position={[0, -2.45, 0]} size={0.13} color="#475569">{m === 'raw units' ? 'f6 is in units 100× larger, so PC1 is just f6' : `two hidden factors: the first 2 components keep ${(s.cum[1] * 100).toFixed(0)}%`}</Label>
    </group>
  );
}
export function ScreeMovie() {
  const [m, setM] = useState<Sc>('standardized');
  return (
    <Movie3D key={m} duration={1} camera={[0, 0.2, 9.6]} caption={() => '200 samples of 6 features driven by 2 hidden factors; orange line = cumulative'}
      controls={<Pills value={m} options={['standardized', 'raw units'] as Sc[]} set={setM} label="Scaling" />}>
      <ScreeScene m={m} />
    </Movie3D>
  );
}
