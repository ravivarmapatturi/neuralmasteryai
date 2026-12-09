/**
 * Bandits, simulated: cumulative regret of greedy, ε-greedy, UCB1 and Thompson sampling on 3 Bernoulli arms (100 seeds x 1000 pulls),
 * with the chosen algorithm's pull share per arm; and an IPS estimate of two never-deployed policies from uniform logs.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { MSR_ALG_NAME, MSR_ARMS, MSR_BANDIT, MSR_IPS, type MsrAlg } from './MsrBanditMath';
import { Frame, Pills, Poly, type Box } from './ml1Plot';

const COL: Record<MsrAlg, string> = { greedy: '#94a3b8', eps: '#2563eb', ucb: '#a855f7', ts: '#16a34a' };
const RB: Box = { x0: -4.4, y0: -1.9, w: 4.6, h: 3.7, xr: [0, 1000], yr: [0, 100] };
const SB: Box = { x0: 1.4, y0: -1.6, w: 3.0, h: 2.6, xr: [0, 3], yr: [0, 1] };
function RegretScene({ alg }: { alg: MsrAlg }) {
  const t = useSceneTime();
  const n = Math.max(2, Math.round(seg(t, 0.3, 5.5) * 1000));
  const B = MSR_BANDIT[alg];
  return (
    <group>
      <Frame b={RB} title={`cumulative regret, mean of 100 runs: ${B.regret[n - 1].toFixed(1)}`} xl="pull t" />
      {(Object.keys(COL) as MsrAlg[]).map((a) => (
        <Poly key={`rg${a}`} b={RB} xy={MSR_BANDIT[a].regret.slice(0, n).filter((_, i) => i % 10 === 0 || i === n - 1).map((v, i, arr) => [i === arr.length - 1 ? n - 1 : i * 10, v])} color={COL[a]} width={a === alg ? 3.2 : 1.2} z={a === alg ? 0.08 : 0.04} />
      ))}
      <MsrBars b={SB} vals={B.share} colors={['#fca5a5', '#fcd34d', '#86efac']} labels={MSR_ARMS.map((p) => `p = ${p}`)} tops={B.share.map((s) => `${(s * 100).toFixed(0)}%`)} title={`${MSR_ALG_NAME[alg]}: share of pulls`} />
      <Label position={[2.9, -2.35, 0]} size={0.12} color="#475569">{`runs stuck on a worse arm: ${(B.stuck * 100).toFixed(0)}%`}</Label>
    </group>
  );
}
export function MsrRegretMovie({ start = 'eps' as MsrAlg }) {
  const [a, setA] = useState<MsrAlg>(start);
  return (
    <Movie3D key={a} duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Regret = reward lost vs always pulling the best arm (p = 0.6); flatter is better'}
      controls={<Pills label="Algorithm" opts={['greedy', 'eps', 'ucb', 'ts'] as MsrAlg[]} value={a} set={setA} name={(v) => MSR_ALG_NAME[v]} />}>
      <RegretScene alg={a} />
    </Movie3D>
  );
}

const IB: Box = { x0: -3.6, y0: -1.7, w: 5.0, h: 3.2, xr: [0, 5], yr: [0, 0.8] };
function IpsScene() {
  const t = useSceneTime();
  const g = seg(t, 0.3, 3);
  const vals = [MSR_IPS.logged, MSR_IPS.arm2, MSR_ARMS[2], MSR_IPS.arm0, MSR_ARMS[0]];
  return (
    <group>
      <MsrBars b={IB} vals={vals.map((v) => v * g)} colors={['#94a3b8', '#2563eb', '#86efac', '#ea580c', '#fcd34d']} labels={['logged', 'IPS arm 3', 'true arm 3', 'IPS arm 1', 'true arm 1']} tops={vals.map((v) => v.toFixed(3))} title="value per round" />
      <Label position={[3.2, 1.2, 0]} size={0.13} color="#334155">3000 logs, uniform policy</Label>
      <Label position={[3.2, 0.85, 0]} size={0.13} color="#334155">each arm logged with p = 1/3</Label>
      <Label position={[3.2, 0.3, 0]} size={0.12} color="#475569">IPS: keep rounds where the log</Label>
      <Label position={[3.2, 0.0, 0]} size={0.12} color="#475569">matches the new policy,</Label>
      <Label position={[3.2, -0.3, 0]} size={0.12} color="#475569">weight reward by 1 / p</Label>
    </group>
  );
}
export function MsrIpsMovie() {
  return (
    <Movie3D duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Off-policy evaluation: score a policy you never deployed, using logged propensities'}>
      <IpsScene />
    </Movie3D>
  );
}
