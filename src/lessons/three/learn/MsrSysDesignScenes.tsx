/**
 * Serving a search/recommendation request, simulated: (1) a timeline of median stage latencies (4000 Monte Carlo requests) with
 * candidate channels run one after another vs in parallel, against a 100 ms budget; (2) p99 per degradation level as load rises.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { MSR_BUDGET, MSR_CHANNELS, MSR_LADDER, MSR_LAT, MSR_LEVELS, MSR_POST, MSR_PRE, type MsrMode } from './MsrSysDesignMath';
import { Pills, type Box } from './ml1Plot';

const X0 = -4.3, SC = 0.072, Y = 0.6;
const CC = ['#60a5fa', '#34d399', '#fbbf24', '#f472b6'];
const PC = ['#cbd5e1', '#fb923c', '#94a3b8'];
const LEGEND: [string, string][] = [[MSR_PRE.name, '#a5b4fc'], ...MSR_CHANNELS.map((c, i) => [c.name, CC[i]] as [string, string]), ...MSR_POST.map((c, i) => [c.name, PC[i]] as [string, string])];
function Block({ x, w, y, h = 0.36, color }: { x: number; w: number; y: number; h?: number; color: string }) {
  return <mesh position={[x + w / 2, y, 0]}><boxGeometry args={[Math.max(0.02, w - 0.02), h, 0.2]} /><meshStandardMaterial color={color} /></mesh>;
}
function TimelineScene({ mode }: { mode: MsrMode }) {
  const t = useSceneTime();
  const L = MSR_LAT[mode], g = seg(t, 0.3, 4);
  const pre = MSR_PRE.med * SC;
  let x = X0 + pre;
  const chans = MSR_CHANNELS.map((c, i) => {
    const w = c.med * SC, b = { x: mode === 'seq' ? x : X0 + pre, w, y: mode === 'seq' ? Y : Y - 0.45 * i + 0.45 * 1.5, i };
    if (mode === 'seq') x += w;
    return b;
  });
  const candEnd = mode === 'seq' ? x : X0 + pre + Math.max(...MSR_CHANNELS.map((c) => c.med)) * SC;
  let px = candEnd;
  const post = MSR_POST.map((s) => { const b = { x: px, w: s.med * SC }; px += b.w; return b; });
  const cut = X0 + g * 9.2;
  const vis = (bx: number) => bx < cut;
  return (
    <group>
      {vis(X0) && <Block x={X0} w={pre} y={Y} color="#a5b4fc" />}
      {chans.map((b) => vis(b.x) && <Block key={`c${b.i}`} x={b.x} w={b.w} y={b.y} h={mode === 'seq' ? 0.36 : 0.32} color={CC[b.i]} />)}
      {post.map((b, i) => vis(b.x) && <Block key={`p${i}`} x={b.x} w={b.w} y={Y} color={PC[i]} />)}
      {LEGEND.map(([name, col], i) => (
        <group key={`lg${i}`} position={[3.2, 1.9 - i * 0.29, 0]}>
          <mesh><boxGeometry args={[0.16, 0.16, 0.1]} /><meshStandardMaterial color={col} /></mesh>
          <Label position={[0.15, 0, 0.05]} size={0.11} color="#334155" anchorX="left">{name}</Label>
        </group>
      ))}
      <Line points={[[X0 + MSR_BUDGET * SC, -1.0, 0.1], [X0 + MSR_BUDGET * SC, 2.0, 0.1]]} color="#ef4444" lineWidth={2} dashed dashSize={0.12} gapSize={0.08} />
      <Label position={[X0 + MSR_BUDGET * SC, -1.2, 0]} size={0.12} color="#b91c1c">100 ms budget</Label>
      <Line points={[[X0, -0.6, 0], [X0 + 120 * SC, -0.6, 0]]} color="#64748b" lineWidth={1.2} />
      {[0, 20, 40, 60, 80, 100, 120].map((ms) => <Label key={`t${ms}`} position={[X0 + ms * SC, -0.8, 0]} size={0.11} color="#475569">{`${ms}`}</Label>)}
      <Label position={[-1.2, -1.6, 0]} size={0.14} color="#0f172a">{`4000 simulated requests: p50 ${L.p50.toFixed(1)} ms, p99 ${L.p99.toFixed(1)} ms`}</Label>
      <Label position={[-1.2, -2.0, 0]} size={0.13} color="#334155">{`candidate stage: median ${L.medParts[1].toFixed(1)} ms, p99 ${L.p99Parts[1].toFixed(1)} ms; over budget ${(L.over * 100).toFixed(1)}%`}</Label>
    </group>
  );
}
export function MsrTimelineMovie({ start = 'seq' as MsrMode }) {
  const [m, setM] = useState<MsrMode>(start);
  return (
    <Movie3D key={m} duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Median latency per stage, left to right; the candidate channels decide whether p99 fits'}
      controls={<Pills label="Channels" opts={['seq', 'par'] as MsrMode[]} value={m} set={setM} name={(v) => (v === 'seq' ? 'channels one after another' : 'channels in parallel')} />}>
      <TimelineScene mode={m} />
    </Movie3D>
  );
}

const LB: Box = { x0: -4.2, y0: -1.7, w: 5.4, h: 3.4, xr: [0, 4], yr: [0, 300] };
function LadderScene({ li }: { li: number }) {
  const t = useSceneTime();
  const R = MSR_LADDER[li], g = seg(t, 0.3, 2.5);
  return (
    <group>
      <MsrBars b={LB} vals={R.p99.map((v) => Math.min(300, v) * g)} colors={R.p99.map((_, i) => (i === R.pick ? '#16a34a' : '#cbd5e1'))} labels={['L0', 'L1', 'L2', 'L3']} tops={R.p99.map((v) => `${v.toFixed(0)} ms`)} title={`p99 latency per level at utilisation ${R.rho}`} />
      <Line points={[[LB.x0, LB.y0 + (MSR_BUDGET / 300) * LB.h, 0.12], [LB.x0 + LB.w, LB.y0 + (MSR_BUDGET / 300) * LB.h, 0.12]]} color="#ef4444" lineWidth={2} dashed dashSize={0.12} gapSize={0.08} />
      {MSR_LEVELS.map((l, i) => <Label key={`lv${i}`} position={[3.0, 1.4 - i * 0.36, 0]} size={0.12} color={i === R.pick ? '#15803d' : '#475569'}>{l.name}</Label>)}
      <Label position={[3.0, -0.3, 0]} size={0.13} color="#0f172a">{`serve at: ${MSR_LEVELS[R.pick].name}`}</Label>
      <Label position={[3.0, -0.7, 0]} size={0.12} color="#475569">lowest level whose p99 fits 100 ms</Label>
      <Label position={[3.0, -1.0, 0]} size={0.12} color="#475569">queueing: latency × 0.5/(1 − ρ)</Label>
    </group>
  );
}
export function MsrLadderMovie() {
  const [li, setLi] = useState(1);
  return (
    <Movie3D key={li} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Under load, step down the ladder instead of timing out'}
      controls={<Pills label="Utilisation" opts={MSR_LADDER.map((_, i) => i)} value={li} set={setLi} name={(v) => `ρ = ${MSR_LADDER[v].rho}`} />}>
      <LadderScene li={li} />
    </Movie3D>
  );
}
