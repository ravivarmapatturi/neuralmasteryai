/**
 * Scalable oversight, computed: (1) a debate judge summing noisy argument-strength readings into log-odds, 14 sampled
 * trajectories plus exact accuracy per round; (2) staged deployment: chance a rare issue surfaces at each stage.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { at, Frame, Pills, Poly, type Box } from './ml1Plot';
import { MISC_STAGES, miscDebatePaths, miscDetect, miscJudgeAcc } from './MiscOversightMath';

const EDGES = [0.5, 0.2, -0.2];
const DB: Box = { x0: -4.2, y0: -1.8, w: 4.6, h: 3.6, xr: [0, 6], yr: [-5, 5] };
function DebateScene({ edge, noise }: { edge: number; noise: number }) {
  const t = useSceneTime();
  const paths = miscDebatePaths(edge, noise), k = seg(t, 0.2, 4) * 6, kk = Math.floor(k);
  return (
    <group>
      <Frame b={DB} title="judge log-odds for the honest side" xl="debate round" />
      <Line points={[at(DB, 0, 0), at(DB, 6, 0)]} color="#64748b" lineWidth={1.2} dashed dashSize={0.1} gapSize={0.08} />
      {paths.map((p, i) => {
        const pts = p.slice(0, kk + 1).map((v, j) => [j, v] as [number, number]);
        const right = p[Math.max(1, kk)] > 0;
        return <Poly key={`dp${i}`} b={DB} xy={pts} color={right ? '#16a34a' : '#dc2626'} width={1.8} />;
      })}
      <Label position={[2.9, 1.8, 0]} size={0.14} color="#0f172a">{`edge ${edge > 0 ? '+' : ''}${edge}, noise ${noise}`}</Label>
      {[1, 2, 3, 4, 5, 6].map((r) => (
        <Label key={`ja${r}`} position={[2.9, 1.35 - r * 0.36, 0]} size={0.13} color={r <= Math.max(1, kk) ? '#0f172a' : '#cbd5e1'}>
          {`round ${r}: judge right ${(miscJudgeAcc(edge, r, noise) * 100).toFixed(1)}%`}
        </Label>
      ))}
      <Label position={[2.9, -1.4, 0]} size={0.12} color="#475569">green = currently favours honest</Label>
    </group>
  );
}
export function MiscDebateMovie({ startEdge = 0.5 }: { startEdge?: number }) {
  const [edge, setEdge] = useState<number>(startEdge);
  const [noise, setNoise] = useState<number>(1);
  return (
    <Movie3D key={`${edge}${noise}`} duration={4.5} camera={[0, 0.2, 9.6]} caption={() => (edge > 0 ? 'Each round nudges the judge; truth wins only if it argues better' : 'The dishonest side argues better: the judge converges on the wrong answer')}
      controls={<>
        <Pills label="Honest edge" opts={EDGES} value={edge} set={setEdge} name={(v) => (v > 0 ? `+${v}` : String(v))} />
        <Pills label="Noise" opts={[1, 0.3] as number[]} value={noise} set={setNoise} name={(v) => (v === 1 ? 'hard to compare' : 'easy to compare')} />
      </>}>
      <DebateScene edge={edge} noise={noise} />
    </Movie3D>
  );
}

const PS = [1 / 2000, 1 / 200000];
const SB: Box = { x0: -4.0, y0: -1.5, w: 5.6, h: 3.2, xr: [0, 4], yr: [0, 1] };
function StageScene({ p }: { p: number }) {
  const t = useSceneTime();
  const d = MISC_STAGES.map((s) => miscDetect(p, s.n));
  return (
    <group>
      <MsrBars b={SB} vals={d.map((v, i) => v * seg(t, 0.3 + i * 0.6, 0.9 + i * 0.6))} colors={['#94a3b8', '#2563eb', '#a855f7', '#dc2626']}
        labels={['internal', 'testers', 'limited', 'GA']} tops={d.map((v) => `${(v * 100).toFixed(1)}%`)} title="chance the issue has appeared by this stage" />
      <Label position={[3.0, 1.4, 0]} size={0.14} color="#0f172a">{`issue rate 1 in ${Math.round(1 / p).toLocaleString('en-US')}`}</Label>
      {MISC_STAGES.map((s, i) => (
        <Label key={`st${i}`} position={[3.0, 0.9 - i * 0.34, 0]} size={0.12} color="#334155">{`${s.name}: ${s.n.toLocaleString('en-US')}`}</Label>
      ))}
      <Label position={[3.0, -0.8, 0]} size={0.12} color="#475569">P(seen) = 1 − (1 − p)ⁿ</Label>
    </group>
  );
}
export function MiscStageMovie() {
  const [p, setP] = useState<number>(PS[0]);
  return (
    <Movie3D key={p} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Staged rollout catches common issues early; the rarest still surface after release'}
      controls={<Pills label="Issue rate" opts={PS} value={p} set={setP} name={(v) => `1 in ${Math.round(1 / v).toLocaleString('en-US')}`} />}>
      <StageScene p={p} />
    </Movie3D>
  );
}
