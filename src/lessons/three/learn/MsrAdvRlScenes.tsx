/**
 * Advanced RL, computed: (1) overestimation bias: 10 actions with true value 0 seen through noisy critics; the max of one critic
 * is biased up, TD3's min of twin critics is not (histograms over 4000 trials); (2) PPO's clipped surrogate vs the probability ratio.
 */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { MSR_EPS, MSR_TD3, MSR_TRIALS, msrPpo } from './MsrAdvRlMath';
import { Curve, Frame, Pills, Poly, type Box } from './ml1Plot';

type Est = 'single' | 'clipped';
const QB: Box = { x0: -4.4, y0: -0.2, w: 4.4, h: 2.0, xr: [0, 10], yr: [-2.5, 2.5] };
const HB: Box = { x0: -4.4, y0: -2.2, w: 4.4, h: 1.4, xr: [-3, 4], yr: [0, 1] };
function OverScene({ e }: { e: Est }) {
  const t = useSceneTime();
  const trial = Math.min(5, Math.floor(seg(t, 0.2, 3) * 6));
  const n = Math.max(1, Math.round(seg(t, 2.5, 6) * MSR_TRIALS));
  const S = MSR_TD3.show[trial];
  const a = S.q1.indexOf(Math.max(...S.q1));
  const vals = e === 'single' ? MSR_TD3.single : MSR_TD3.clipped;
  const hist = useMemo(() => {
    const c = new Array(28).fill(0);
    for (const v of vals.slice(0, n)) { const k = Math.floor((v + 3) / 0.25); if (k >= 0 && k < 28) c[k]++; }
    const m = Math.max(...c, 1);
    return c.map((x) => x / m);
  }, [vals, n]);
  const mean = vals.slice(0, n).reduce((s, v) => s + v, 0) / n;
  return (
    <group>
      <MsrBars b={QB} vals={S.q1} colors={S.q1.map((_, i) => (i === a ? '#ea580c' : '#93c5fd'))} title={`trial ${trial + 1}: critic 1's Q for 10 actions (all truly 0)`} />
      <Poly b={QB} xy={[[0, 0], [10, 0]]} color="#475569" width={1} z={0.1} />
      <MsrBars b={HB} vals={hist} colors={e === 'single' ? '#fdba74' : '#86efac'} width={0.95} xl="target value estimate" />
      <Poly b={HB} xy={[[0, 0], [0, 1]]} color="#475569" width={1.2} z={0.12} />
      <Label position={[HB.x0 + (HB.w * 3) / 7, HB.y0 + HB.h + 0.13, 0]} size={0.11} color="#475569">true value 0</Label>
      <Label position={[2.7, 1.6, 0]} size={0.14} color="#0f172a">{e === 'single' ? 'target = max of critic 1' : 'target = min(Q₁, Q₂) at argmax Q₁'}</Label>
      <Label position={[2.7, 1.15, 0]} size={0.13} color="#334155">{`this trial: Q₁ = ${S.q1[a].toFixed(2)}, Q₂ = ${S.q2[a].toFixed(2)}`}</Label>
      <Label position={[2.7, 0.5, 0]} size={0.13} color="#334155">{`${n} trials, mean estimate ${mean.toFixed(3)}`}</Label>
      <Label position={[2.7, 0.1, 0]} size={0.12} color="#475569">true value is 0</Label>
      <Label position={[2.7, -0.3, 0]} size={0.12} color="#475569">bootstrapping copies this bias</Label>
      <Label position={[2.7, -0.6, 0]} size={0.12} color="#475569">into every earlier state</Label>
    </group>
  );
}
export function MsrOverMovie() {
  const [e, setE] = useState<Est>('single');
  return (
    <Movie3D key={e} duration={6.5} camera={[0, 0, 10.4]} caption={() => 'Max over noisy estimates picks the noise'}
      controls={<Pills label="Target" opts={['single', 'clipped'] as Est[]} value={e} set={setE} name={(v) => (v === 'single' ? 'one critic (DQN-style max)' : 'TD3 clipped double-Q')} />}>
      <OverScene e={e} />
    </Movie3D>
  );
}

type Sign = 'pos' | 'neg';
const PB: Box = { x0: -4.0, y0: -1.9, w: 5.0, h: 3.8, xr: [0, 2], yr: [-2.2, 2.2] };
function PpoScene({ s }: { s: Sign }) {
  const t = useSceneTime();
  const A = s === 'pos' ? 1 : -1, end = 0.01 + seg(t, 0.3, 4) * 1.99;
  return (
    <group>
      <Frame b={PB} xl="probability ratio r = π_new / π_old" yl="objective" />
      <Poly b={PB} xy={[[0, 0], [2, 0]]} color="#cbd5e1" width={1} />
      <Poly b={PB} xy={[[1 - MSR_EPS, -2.2], [1 - MSR_EPS, 2.2]]} color="#e2e8f0" width={1} />
      <Poly b={PB} xy={[[1 + MSR_EPS, -2.2], [1 + MSR_EPS, 2.2]]} color="#e2e8f0" width={1} />
      {[0.8, 1.2, 2].map((r) => <Label key={`px${r}`} position={[PB.x0 + (PB.w * r) / 2 + 0.06, PB.y0 + 0.15, 0]} size={0.11} color="#64748b" anchorX="left">{`r = ${r}`}</Label>)}
      <Curve b={PB} f={(r) => r * A} to={end} color="#94a3b8" width={1.4} />
      <Curve b={PB} f={(r) => msrPpo(r, A)} to={end} color="#ea580c" width={3} z={0.08} />
      <Label position={[3.0, 1.6, 0]} size={0.15} color="#0f172a">{`advantage A = ${A > 0 ? '+1' : '−1'}`}</Label>
      <Label position={[3.0, 1.15, 0]} size={0.13} color="#ea580c">orange: min(rA, clip(r, 0.8, 1.2)A)</Label>
      <Label position={[3.0, 0.8, 0]} size={0.13} color="#64748b">grey: unclipped rA</Label>
      <Label position={[3.0, 0.2, 0]} size={0.12} color="#475569">{A > 0 ? 'flat above r = 1.2: no reward for' : 'flat below r = 0.8: no reward for'}</Label>
      <Label position={[3.0, -0.1, 0]} size={0.12} color="#475569">{A > 0 ? 'pushing a good action further' : 'pushing a bad action further down'}</Label>
      <Label position={[3.0, -0.6, 0]} size={0.12} color="#475569">{`at r = 1.5: ${msrPpo(1.5, A).toFixed(2)} (unclipped ${(1.5 * A).toFixed(2)})`}</Label>
    </group>
  );
}
export function MsrPpoMovie() {
  const [s, setS] = useState<Sign>('pos');
  return (
    <Movie3D key={s} duration={4.5} camera={[0, 0, 10.4]} caption={() => "PPO's clip caps each update at ±20%"}
      controls={<Pills label="Advantage" opts={['pos', 'neg'] as Sign[]} value={s} set={setS} name={(v) => (v === 'pos' ? 'A > 0' : 'A < 0')} />}>
      <PpoScene s={s} />
    </Movie3D>
  );
}
