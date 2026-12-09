/**
 * Exposure feedback loops, simulated: (1) share of impressions per item over 5000 requests (mean of 40 runs) under greedy,
 * ε-greedy and Thompson, where item 8 is new and truly best; (2) 40 IPS estimates from ε-greedy logs vs the truth.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { MSR_CK, MSR_CTR, MSR_EXP, MSR_EXP_IPS, MSR_EXP_NAME, type MsrExp } from './MsrExploreMath';
import { Dots, Frame, Pills, Poly, type Box } from './ml1Plot';

const BB: Box = { x0: -4.4, y0: -1.6, w: 5.6, h: 3.4, xr: [0, 8], yr: [0, 1] };
function ExposureScene({ p }: { p: MsrExp }) {
  const t = useSceneTime();
  const E = MSR_EXP[p], k = Math.min(E.shareHist.length - 1, Math.floor(seg(t, 0.3, 6) * E.shareHist.length));
  const s = E.shareHist[k];
  return (
    <group>
      <MsrBars b={BB} vals={s} colors={MSR_CTR.map((_, i) => (i === 7 ? '#16a34a' : '#93c5fd'))} labels={MSR_CTR.map((_, i) => (i === 7 ? 'new' : `#${i + 1}`))} tops={s.map((v) => `${(v * 100).toFixed(0)}%`)} title={`share of impressions after ${(k + 1) * MSR_CK} requests`} />
      {MSR_CTR.map((c, i) => <Label key={`tc${i}`} position={[BB.x0 + BB.w * ((i + 0.5) / 8), BB.y0 - 0.46, 0]} size={0.11} color="#b45309">{c.toFixed(2)}</Label>)}
      <Label position={[3.0, 1.6, 0]} size={0.14} color="#0f172a">{MSR_EXP_NAME[p]}</Label>
      <Label position={[3.0, 1.15, 0]} size={0.13} color="#334155">{`realised CTR ${(E.ctr * 100).toFixed(2)}%`}</Label>
      <Label position={[3.0, 0.75, 0]} size={0.13} color="#16a34a">{`runs that found the new item: ${(E.found * 100).toFixed(0)}%`}</Label>
      <Label position={[3.0, 0.2, 0]} size={0.12} color="#475569">orange numbers = true CTR</Label>
      <Label position={[3.0, -0.1, 0]} size={0.12} color="#475569">items #1-7: 200 logged impressions</Label>
      <Label position={[3.0, -0.4, 0]} size={0.12} color="#475569">new item: none, best true CTR 0.09</Label>
    </group>
  );
}
export function MsrExposureMovie({ start = 'greedy' as MsrExp }) {
  const [p, setP] = useState<MsrExp>(start);
  return (
    <Movie3D key={p} duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'What you show decides what you learn: an item never shown never earns clicks'}
      controls={<Pills label="Policy" opts={['greedy', 'eps', 'ts'] as MsrExp[]} value={p} set={setP} name={(v) => MSR_EXP_NAME[v]} />}>
      <ExposureScene p={p} />
    </Movie3D>
  );
}

const IB: Box = { x0: -4.0, y0: -1.8, w: 5.2, h: 3.4, xr: [0, 0.2], yr: [0, 2] };
function IpsScene() {
  const t = useSceneTime();
  const n = Math.max(1, Math.round(seg(t, 0.3, 4.5) * 40));
  const X = MSR_EXP_IPS;
  return (
    <group>
      <Frame b={IB} title="IPS estimate of a never-deployed policy, 40 log sets" xl="estimated CTR" />
      <Dots b={IB} pts={X.e8.slice(0, n).map((v, i) => ({ x: v, y: 1.5 + ((i % 5) - 2) * 0.08 }))} r={0.05} colorOf={() => '#16a34a'} />
      <Dots b={IB} pts={X.e3.slice(0, n).map((v, i) => ({ x: v, y: 0.5 + ((i % 5) - 2) * 0.08 }))} r={0.05} colorOf={() => '#2563eb'} />
      <Poly b={IB} xy={[[0.09, 1.2], [0.09, 1.8]]} color="#0f172a" width={2} z={0.08} />
      <Poly b={IB} xy={[[0.06, 0.2], [0.06, 0.8]]} color="#0f172a" width={2} z={0.08} />
      <Label position={[-3.6, IB.y0 + 1.5 * 1.7 + 0.45, 0]} size={0.12} color="#16a34a" anchorX="left">always show the new item (true 0.09)</Label>
      <Label position={[-3.6, IB.y0 + 0.5 * 1.7 + 0.45, 0]} size={0.12} color="#2563eb" anchorX="left">always show item #3 (true 0.06)</Label>
      <Label position={[3.0, 1.2, 0]} size={0.13} color="#16a34a">{`mean ${X.mean8.toFixed(4)}, range ${X.min8.toFixed(3)}-${X.max8.toFixed(3)}`}</Label>
      <Label position={[3.0, 0.8, 0]} size={0.13} color="#2563eb">{`mean ${X.mean3.toFixed(4)}, range ${X.min3.toFixed(3)}-${X.max3.toFixed(3)}`}</Label>
      <Label position={[3.0, 0.2, 0]} size={0.12} color="#475569">unbiased on average,</Label>
      <Label position={[3.0, -0.1, 0]} size={0.12} color="#475569">but explored actions had p = 0.006:</Label>
      <Label position={[3.0, -0.4, 0]} size={0.12} color="#475569">each click weighs 160×</Label>
    </group>
  );
}
export function MsrExpIpsMovie() {
  return (
    <Movie3D duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Counterfactual evaluation: IPS on logged propensities, one dot per log set'}>
      <IpsScene />
    </Movie3D>
  );
}
