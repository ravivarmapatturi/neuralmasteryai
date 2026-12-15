/**
 * RL fundamentals, run for real: (1) value iteration sweeping the 4x3 gridworld (column height = V, arrows = greedy policy);
 * (2) Q-learning vs SARSA trained for 500 episodes on a cliff walk, greedy route and online return curve.
 */
import { Line } from '@react-three/drei';
import { useState, type ReactElement } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrArrow } from './MsrDraw';
import { CW, DIR_NAME, GW, MSR_CLIFF, MSR_VI, msrCliff, msrGwTerminal, msrGwWall, type MsrTd } from './MsrRlFundMath';
import { Frame, Pills, Poly, type Box } from './ml1Plot';

const CELL = 1.05, GX = -4.3, GY = -1.6;
const DV: [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
function GridScene() {
  const t = useSceneTime();
  const k = Math.min(MSR_VI.hist.length - 1, Math.round(seg(t, 0.3, 5.5) ** 1.5 * (MSR_VI.hist.length - 1)));
  const V = MSR_VI.hist[k], done = k === MSR_VI.hist.length - 1;
  const cells: ReactElement[] = [];
  for (let x = 0; x < GW.W; x++) for (let y = 0; y < GW.H; y++) {
    const cx = GX + (x + 0.5) * CELL, cy = GY + (y + 0.5) * CELL, key = `c${x}-${y}`;
    if (msrGwWall(x, y)) { cells.push(<mesh key={key} position={[cx, cy, 0.2]}><boxGeometry args={[CELL * 0.92, CELL * 0.92, 0.4]} /><meshStandardMaterial color="#475569" /></mesh>); continue; }
    const v = V[x][y], h = Math.max(0.02, Math.abs(v) * 0.9), term = msrGwTerminal(x, y);
    cells.push(
      <group key={key}>
        <mesh position={[cx, cy, h / 2]}><boxGeometry args={[CELL * 0.9, CELL * 0.9, h]} /><meshStandardMaterial color={v >= 0 ? '#86efac' : '#fca5a5'} /></mesh>
        <Label position={[cx, cy + 0.28, h + 0.05]} size={0.14} color="#0f172a">{term ? (term > 0 ? '+1 goal' : '−1 pit') : v.toFixed(2)}</Label>
        {done && !term && MSR_VI.pol[x][y] >= 0 && (
          <MsrArrow from={[cx - DV[MSR_VI.pol[x][y]][0] * 0.25, cy - 0.1 - DV[MSR_VI.pol[x][y]][1] * 0.25, h + 0.06]} to={[cx + DV[MSR_VI.pol[x][y]][0] * 0.25, cy - 0.1 + DV[MSR_VI.pol[x][y]][1] * 0.25, h + 0.06]} color="#1d4ed8" />
        )}
      </group>,
    );
  }
  return (
    <group>
      <group rotation={[-0.35, 0, 0]}>{cells}</group>
      <Label position={[2.6, 1.6, 0]} size={0.15} color="#0f172a">{`value iteration, sweep ${k}`}</Label>
      <Label position={[2.6, 1.15, 0]} size={0.13} color="#334155">{`V(start, bottom-left) = ${V[0][0].toFixed(3)}`}</Label>
      <Label position={[2.6, 0.6, 0]} size={0.12} color="#475569">{`step reward ${GW.step}, γ = ${GW.gamma}`}</Label>
      <Label position={[2.6, 0.3, 0]} size={0.12} color="#475569">80% intended move, 10% each side</Label>
      <Label position={[2.6, -0.2, 0]} size={0.12} color="#1d4ed8">{done ? `arrows = greedy policy; next to the pit: ${DIR_NAME[MSR_VI.pol[3][0]]}` : 'height = V(s)'}</Label>
    </group>
  );
}
export function MsrGridMovie() {
  return (
    <Movie3D duration={6.5} camera={[0, 0, 10.4]} caption={() => 'Each sweep spreads value out from the goal'}>
      <GridScene />
    </Movie3D>
  );
}

const C2 = 0.62, CX = -4.4, CY = -0.7;
const RB: Box = { x0: 1.3, y0: -1.9, w: 3.1, h: 2.6, xr: [0, 500], yr: [-120, 0] };
const smooth = (a: number[], w = 25) => a.map((_, i) => { const s = a.slice(Math.max(0, i - w + 1), i + 1); return s.reduce((p, v) => p + v, 0) / s.length; });
function CliffScene({ kind }: { kind: MsrTd }) {
  const t = useSceneTime();
  const R = MSR_CLIFF[kind], n = Math.max(2, Math.round(seg(t, 0.3, 5) * 500));
  const pathN = Math.round(seg(t, 4.5, 6.5) * (R.path.length - 1));
  const sm = smooth(R.returns);
  const P = (x: number, y: number): [number, number, number] => [CX + (x + 0.5) * C2, CY + (y + 0.5) * C2, 0.1];
  return (
    <group>
      {Array.from({ length: CW.W * CW.H }, (_, i) => {
        const x = i % CW.W, y = Math.floor(i / CW.W);
        const col = msrCliff(x, y) ? '#fca5a5' : x === 7 && y === 0 ? '#86efac' : x === 0 && y === 0 ? '#bfdbfe' : '#f1f5f9';
        return <mesh key={`cw${i}`} position={[CX + (x + 0.5) * C2, CY + (y + 0.5) * C2, 0]}><boxGeometry args={[C2 * 0.94, C2 * 0.94, 0.06]} /><meshStandardMaterial color={col} /></mesh>;
      })}
      <Label position={[CX + 3.5 * C2 + C2 / 2, CY - 0.2, 0.1]} size={0.12} color="#b91c1c">cliff: −100, back to start</Label>
      <Label position={[CX + 0.5 * C2, CY - 0.2, 0.1]} size={0.12} color="#1d4ed8">S</Label>
      <Label position={[CX + 7.5 * C2, CY - 0.2, 0.1]} size={0.12} color="#15803d">G</Label>
      {pathN > 0 && <Line points={R.path.slice(0, pathN + 1).map(([x, y]) => P(x, y))} color="#ea580c" lineWidth={3.5} />}
      <Label position={[-1.9, 2.15, 0]} size={0.14} color="#0f172a">{`${kind === 'q' ? 'Q-learning' : 'SARSA'} greedy route: ${R.path.length - 1} steps`}</Label>
      <Frame b={RB} title={`return per episode (avg last 100: ${R.avgLast.toFixed(1)})`} xl="episode" />
      {[-50, -100].map((v) => <Label key={`ry${v}`} position={[RB.x0 - 0.08, RB.y0 + (RB.h * (v + 120)) / 120, 0]} size={0.11} color="#64748b" anchorX="right">{String(v)}</Label>)}
      <Poly b={RB} xy={sm.slice(0, n).map((v, i) => [i, Math.max(-120, v)])} color={kind === 'q' ? '#2563eb' : '#16a34a'} />
    </group>
  );
}
export function MsrCliffMovie() {
  const [k, setK] = useState<MsrTd>('q');
  return (
    <Movie3D key={k} duration={7} camera={[0, 0, 10.4]} caption={() => 'Same ε = 0.1; only the update target differs'}
      controls={<Pills label="Algorithm" opts={['q', 'sarsa'] as MsrTd[]} value={k} set={setK} name={(v) => (v === 'q' ? 'Q-learning (off-policy)' : 'SARSA (on-policy)')} />}>
      <CliffScene kind={k} />
    </Movie3D>
  );
}
