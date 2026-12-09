/**
 * Ranking fundamentals, computed: (1) PageRank power iteration on the Learn page's 4-node graph (sphere size = rank);
 * (2) 20000 simulated impressions with 1/rank examination: raw CTR vs IPS-corrected relevance.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrArrow, MsrBars, MsrNode, type MsrP3 } from './MsrDraw';
import { MSR_CLICKS, MSR_D, MSR_PR, MSR_PR_EDGES, MSR_PR_NODES, MSR_REL } from './MsrRankFundMath';
import { type Box } from './ml1Plot';

const POS: MsrP3[] = [[-3.2, 1.2, 0], [-0.4, 1.2, 0], [-1.8, -0.9, 0], [0.9, -1.3, 0]];
const COL = ['#2563eb', '#ea580c', '#16a34a', '#a855f7'];
function PrScene() {
  const t = useSceneTime();
  const k = Math.min(40, Math.floor(seg(t, 0.3, 6) ** 1.8 * 41));
  const p = MSR_PR[k];
  const rad = (v: number) => 0.15 + Math.sqrt(v) * 0.75;
  return (
    <group>
      {MSR_PR_EDGES.map(([a, b], i) => {
        const A = POS[a], B = POS[b], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
        const ra = rad(p[a]) + 0.05, rb = rad(p[b]) + 0.08, side = a === 2 && b === 0 ? 0.12 : a === 0 && b === 2 ? -0.12 : 0;
        const nx = (-dy / L) * side, ny = (dx / L) * side;
        return <MsrArrow key={`e${i}`} from={[A[0] + (dx / L) * ra + nx, A[1] + (dy / L) * ra + ny, -0.1]} to={[B[0] - (dx / L) * rb + nx, B[1] - (dy / L) * rb + ny, -0.1]} color="#64748b" width={1.8} />;
      })}
      {MSR_PR_NODES.map((n, i) => <MsrNode key={`n${n}`} p={POS[i]} r={rad(p[i])} color={COL[i]} label={`${n}: ${p[i].toFixed(3)}`} />)}
      <Label position={[3.1, 1.6, 0]} size={0.15} color="#0f172a">{`iteration ${k}`}</Label>
      <Label position={[3.1, 1.15, 0]} size={0.13} color="#334155">{`d = ${MSR_D}, teleport (1 − d)/4 = 0.0375`}</Label>
      <Label position={[3.1, 0.6, 0]} size={0.12} color="#475569">C has 3 in-links, A only C's,</Label>
      <Label position={[3.1, 0.3, 0]} size={0.12} color="#475569">but C passes all its mass to A</Label>
      <Label position={[3.1, -0.2, 0]} size={0.12} color="#475569">D has no in-links:</Label>
      <Label position={[3.1, -0.5, 0]} size={0.12} color="#475569">teleport mass only</Label>
    </group>
  );
}
export function MsrPageRankMovie() {
  return (
    <Movie3D duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'PageRank: each node splits its score over its out-links, plus a small teleport to every node'}>
      <PrScene />
    </Movie3D>
  );
}

type Est = 'ctr' | 'ips';
const BB: Box = { x0: -4.2, y0: -1.7, w: 5.6, h: 3.4, xr: [0, 5], yr: [0, 0.8] };
function ClickScene({ e }: { e: Est }) {
  const t = useSceneTime();
  const g = seg(t, 0.3, 2.5), v = e === 'ctr' ? MSR_CLICKS.ctr : MSR_CLICKS.ips;
  return (
    <group>
      <MsrBars b={BB} vals={v.map((x) => x * g)} colors={e === 'ctr' ? '#93c5fd' : '#86efac'} labels={['pos 1', 'pos 2', 'pos 3', 'pos 4', 'pos 5']} tops={v.map((x) => x.toFixed(3))} title={e === 'ctr' ? 'raw click-through rate' : 'IPS: clicks ÷ P(examined)'} />
      {MSR_REL.map((r, i) => (
        <Label key={`rl${i}`} position={[BB.x0 + BB.w * ((i + 0.5) / 5), BB.y0 - 0.48, 0]} size={0.11} color="#b45309">{`true ${r}`}</Label>
      ))}
      <Label position={[3.1, 1.2, 0]} size={0.13} color="#334155">20000 impressions</Label>
      <Label position={[3.1, 0.85, 0]} size={0.13} color="#334155">P(examine position k) = 1/k</Label>
      <Label position={[3.1, 0.3, 0]} size={0.12} color="#475569">{e === 'ctr' ? 'best result (pos 4) looks worse' : 'dividing by 1/k recovers'}</Label>
      <Label position={[3.1, 0.0, 0]} size={0.12} color="#475569">{e === 'ctr' ? 'than pos 1, just for being low' : 'the true relevance order'}</Label>
    </group>
  );
}
export function MsrClickMovie() {
  const [e, setE] = useState<Est>('ctr');
  return (
    <Movie3D key={e} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Clicks measure relevance times attention; position bias hides the best result'}
      controls={<div className="lsn-pills" role="group" aria-label="Estimate">{(['ctr', 'ips'] as Est[]).map((x) => <button key={x} type="button" aria-pressed={e === x} onClick={() => setE(x)}>{x === 'ctr' ? 'raw CTR' : 'IPS-corrected'}</button>)}</div>}>
      <ClickScene e={e} />
    </Movie3D>
  );
}
