/**
 * AI for science, computed: (1) a virtual screen of 10,000 candidates where a surrogate of correlation ρ picks 100 for the
 * lab; (2) a degree-4 polynomial fitted to u' = −u by the physics residual alone vs by 4 measurements alone.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { at, Curve, Dots, Frame, Pills, type Box } from './ml1Plot';
import { MISC_DATA, miscDataFit, miscErrAt, miscPinnFit, miscPoly, miscScreen } from './MiscSciMath';

const RHOS = [0.3, 0.6, 0.9];
const SB: Box = { x0: -4.2, y0: -1.8, w: 4.4, h: 3.6, xr: [-3.5, 3.5], yr: [-3.5, 3.5] };
function ScreenScene({ rho }: { rho: number }) {
  const t = useSceneTime();
  const s = miscScreen(rho), k = Math.floor(seg(t, 0.2, 2.5) * s.sample.length);
  return (
    <group>
      <Frame b={SB} title="300 of 10,000 candidates" xl="true activity (lab)" yl="surrogate score" />
      <Dots b={SB} pts={s.sample.slice(0, k).map((p) => ({ x: p.z, y: p.s }))} r={0.045} colorOf={(i) => (s.sample[i].hit ? '#dc2626' : '#94a3b8')} />
      {seg(t, 2.5, 3) > 0 && <>
        <Line points={[at(SB, s.cut, -3.5), at(SB, s.cut, 3.5)]} color="#dc2626" lineWidth={1.4} dashed dashSize={0.1} gapSize={0.08} />
        <Line points={[at(SB, -3.5, s.sCut), at(SB, 3.5, s.sCut)]} color="#2563eb" lineWidth={1.6} />
      </>}
      <Label position={[2.6, 1.4, 0]} size={0.13} color="#dc2626">red: real hits (top 1%)</Label>
      <Label position={[2.6, 1.05, 0]} size={0.13} color="#2563eb">above blue: sent to the lab (top 100)</Label>
      <Label position={[2.6, 0.3, 0]} size={0.15} color="#0f172a">{`ρ = ${rho}: ${s.found} hits in 100 tests`}</Label>
      <Label position={[2.6, -0.15, 0]} size={0.13} color="#334155">{`random picking: ${s.randomExpect} expected`}</Label>
      <Label position={[2.6, -0.6, 0]} size={0.15} color="#16a34a">{`${s.enrichment.toFixed(0)}× enrichment`}</Label>
    </group>
  );
}
export function MiscScreenMovie() {
  const [rho, setRho] = useState<number>(0.6);
  return (
    <Movie3D key={rho} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'A fast imperfect predictor decides which expensive experiments to run'}
      controls={<Pills label="Surrogate quality" opts={RHOS} value={rho} set={setRho} name={(v) => `ρ = ${v}`} />}>
      <ScreenScene rho={rho} />
    </Movie3D>
  );
}

type Fit = 'data' | 'physics';
const PB: Box = { x0: -4.2, y0: -1.8, w: 5.0, h: 3.6, xr: [0, 2], yr: [-0.6, 1.2] };
function PinnScene({ fit }: { fit: Fit }) {
  const t = useSceneTime();
  const a = fit === 'physics' ? miscPinnFit() : miscDataFit(), g = seg(t, 0.3, 3);
  return (
    <group>
      <Frame b={PB} title="u(x) for u′ = −u, u(0) = 1" xl="x" />
      <Curve b={PB} f={(x) => Math.exp(-x)} color="#cbd5e1" width={4} />
      <Curve b={PB} f={(x) => miscPoly(a, x)} to={Math.max(0.01, 2 * g)} color={fit === 'physics' ? '#16a34a' : '#dc2626'} width={2.6} z={0.06} />
      {fit === 'data' && <Dots b={PB} pts={MISC_DATA.map((d) => ({ x: d.x, y: d.y }))} r={0.07} colorOf={() => '#0f172a'} />}
      {fit === 'physics' && Array.from({ length: 21 }, (_, i) => (
        <mesh key={`cp${i}`} position={at(PB, (2 * i) / 20, -0.6, 0.05)}><sphereGeometry args={[0.035, 8, 6]} /><meshStandardMaterial color="#16a34a" /></mesh>
      ))}
      <Label position={[3.0, 1.4, 0]} size={0.13} color="#0f172a">{fit === 'physics' ? 'loss = Σ (u′ + u)² at 21 points' : 'loss = Σ (u − y)² on 4 measurements'}</Label>
      <Label position={[3.0, 1.0, 0]} size={0.12} color="#475569">{fit === 'physics' ? 'no labelled data at all' : 'all data in x ≤ 0.6'}</Label>
      {[0.5, 1, 2].map((x, i) => (
        <Label key={`pe${x}`} position={[3.0, 0.3 - i * 0.38, 0]} size={0.13} color="#334155">{`error at x = ${x}: ${miscErrAt(a, x) < 0.001 ? miscErrAt(a, x).toExponential(1) : miscErrAt(a, x).toFixed(3)}`}</Label>
      ))}
      <Label position={[3.0, -1.1, 0]} size={0.12} color="#94a3b8">grey: exact e^(−x)</Label>
    </group>
  );
}
export function MiscPinnMovie() {
  const [fit, setFit] = useState<Fit>('data');
  return (
    <Movie3D key={fit} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => (fit === 'physics' ? 'The equation itself is the training signal' : 'Fits the data, then extrapolates into nonsense')}
      controls={<Pills label="Loss" opts={['data', 'physics'] as Fit[]} value={fit} set={setFit} name={(v) => (v === 'data' ? 'data only' : 'physics residual')} />}>
      <PinnScene fit={fit} />
    </Movie3D>
  );
}
