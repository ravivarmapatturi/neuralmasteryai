/**
 * Reward soundness, run for real: REINFORCE trains a 4-way policy over actual solution programs, rewarded by a verifier
 * that executes them. Bars = policy probability per program; curves = verifier reward vs true correctness.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { MSR_PROGS, MSR_REWARD_TABLE, MSR_RL_RUNS, MSR_VER_NAME, type MsrVer } from './MsrRewardMath';
import { Frame, Pills, Poly, type Box } from './ml1Plot';

const PB: Box = { x0: -4.4, y0: -1.5, w: 4.8, h: 3.0, xr: [0, 4], yr: [0, 1] };
const CB: Box = { x0: 1.5, y0: -1.5, w: 2.9, h: 3.0, xr: [0, 300], yr: [0, 1] };
const SHORT = ['real', 'hard-code', 'return 0', 'buggy'];
const VI: Record<MsrVer, number> = { exit: 0, visible: 1, hidden: 2 };
function RewardScene({ v }: { v: MsrVer }) {
  const t = useSceneTime();
  const H = MSR_RL_RUNS[v], k = Math.round(seg(t, 0.3, 6) * 300), h = H[k];
  return (
    <group>
      <MsrBars b={PB} vals={h.probs} colors={['#16a34a', '#ea580c', '#94a3b8', '#a855f7']} labels={SHORT} tops={h.probs.map((p) => `${(p * 100).toFixed(0)}%`)} title={`policy after ${k} updates`} />
      {MSR_PROGS.map((_, i) => (
        <Label key={`rw${i}`} position={[PB.x0 + PB.w * ((i + 0.5) / 4), PB.y0 - 0.48, 0]} size={0.11} color={MSR_REWARD_TABLE[VI[v]][i] ? '#15803d' : '#b91c1c'}>{`reward ${MSR_REWARD_TABLE[VI[v]][i]}`}</Label>
      ))}
      <Frame b={CB} title="expected reward" xl="update" />
      <Poly b={CB} xy={H.slice(0, k + 1).map((q, i) => [i, q.proxy])} color="#2563eb" z={0.06} />
      <Poly b={CB} xy={H.slice(0, k + 1).map((q, i) => [i, q.truth])} color="#16a34a" />
      <Label position={[2.95, -2.15, 0]} size={0.12} color="#2563eb">{`blue verifier ${h.proxy.toFixed(2)}`}</Label>
      <Label position={[2.95, -2.45, 0]} size={0.12} color="#16a34a">{`green truly correct ${h.truth.toFixed(2)}`}</Label>
    </group>
  );
}
export function MsrRewardMovie({ start = 'visible' as MsrVer }) {
  const [v, setV] = useState<MsrVer>(start);
  return (
    <Movie3D key={v} duration={6.5} camera={[0, 0.2, 9.6]} caption={() => `Verifier: ${MSR_VER_NAME[v]}. The policy learns whatever the verifier pays for`}
      controls={<Pills label="Verifier" opts={['exit', 'visible', 'hidden'] as MsrVer[]} value={v} set={setV} name={(x) => MSR_VER_NAME[x]} />}>
      <RewardScene v={v} />
    </Movie3D>
  );
}
