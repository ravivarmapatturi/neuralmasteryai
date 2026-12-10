/**
 * LLM/agent frameworks, computed: (1) a LangGraph-style graph actually executed: a state token walks Plan → Act ⇄ Check
 * until confidence clears the threshold (or the loop cap), then the conditional Human branch; (2) model round trips for
 * JSON tool calls vs code-as-action as the number of tool uses grows.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { lerp, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { Pills } from './ml1Plot';
import { miscRoundTrips, miscRunGraph, type MiscStep } from './MiscAgentFwMath';

const POS: Record<MiscStep['node'], [number, number, number]> = { Plan: [-3.7, 0.6, 0], Act: [-1.5, 0.6, 0], Check: [0.8, 0.6, 0], Human: [2.4, -0.9, 0], End: [3.8, 0.6, 0] };
const NCOL: Record<MiscStep['node'], string> = { Plan: '#0f766e', Act: '#2563eb', Check: '#a855f7', Human: '#ea580c', End: '#16a34a' };
const EDGES: [MiscStep['node'], MiscStep['node']][] = [['Plan', 'Act'], ['Act', 'Check'], ['Check', 'End'], ['Check', 'Human'], ['Human', 'End']];
function GraphScene({ thr, risky }: { thr: number; risky: boolean }) {
  const t = useSceneTime();
  const r = miscRunGraph(thr, risky), n = r.trace.length;
  const f = seg(t, 0.3, 6) * (n - 1), i = Math.min(n - 2, Math.floor(f)), u = f - i;
  const a = POS[r.trace[i].node], b = POS[r.trace[Math.min(n - 1, i + 1)].node];
  const tok: [number, number, number] = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + (r.trace[i].node === 'Check' && r.trace[i + 1]?.node === 'Act' ? Math.sin(u * Math.PI) * 0.9 : 0), 0.35];
  const upto = r.trace.slice(0, i + 1), acts = upto.filter((s) => s.node === 'Act').length;
  const lastC = [...upto].reverse().find((s) => s.conf !== undefined)?.conf;
  return (
    <group>
      {EDGES.map(([p, q], k) => <Line key={`ae${k}`} points={[POS[p], POS[q]]} color={!risky && (p === 'Human' || q === 'Human') ? '#e2e8f0' : '#94a3b8'} lineWidth={2} />)}
      <Line points={[[0.8, 0.9, 0], [-0.35, 1.5, 0], [-1.5, 0.9, 0]]} color="#94a3b8" lineWidth={2} dashed dashSize={0.12} gapSize={0.08} />
      <Label position={[-0.35, 1.75, 0]} size={0.12} color="#475569">{`retry if conf < ${thr}`}</Label>
      {(Object.keys(POS) as MiscStep['node'][]).map((k) => (
        <group key={`an${k}`}>
          <mesh position={POS[k]}><sphereGeometry args={[0.32, 22, 16]} /><meshStandardMaterial color={!risky && k === 'Human' ? '#e2e8f0' : NCOL[k]} /></mesh>
          <Label position={[POS[k][0], POS[k][1] - 0.55, 0]} size={0.14} color="#0f172a">{k}</Label>
        </group>
      ))}
      <mesh position={tok}><sphereGeometry args={[0.13, 16, 12]} /><meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.4} /></mesh>
      <Label position={[-2.6, -1.6, 0]} size={0.14} color="#0f172a">{`Act passes: ${acts}`}</Label>
      <Label position={[0.2, -1.6, 0]} size={0.14} color="#0f172a">{`confidence: ${lastC === undefined ? '-' : lastC.toFixed(3)}`}</Label>
      {f >= n - 1.05 && <Label position={[0, -2.2, 0]} size={0.13} color={r.capped ? '#dc2626' : '#16a34a'}>{r.capped ? `loop cap hit at ${r.acts} passes: ${r.final.toFixed(3)} never reaches ${thr}` : `cleared ${thr} after ${r.acts} passes`}</Label>}
    </group>
  );
}
export function MiscAgentGraphMovie() {
  const [thr, setThr] = useState<number>(0.8);
  const [risky, setRisky] = useState(true);
  return (
    <Movie3D key={`${thr}${risky}`} duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'An explicit graph: the cycle and the branch are visible, not buried in a while loop'}
      controls={<>
        <Pills label="Threshold" opts={[0.6, 0.8, 0.95] as number[]} value={thr} set={setThr} name={(v) => String(v)} />
        <Pills label="Action" opts={['risky', 'safe']} value={risky ? 'risky' : 'safe'} set={(v) => setRisky(v === 'risky')} name={(v) => (v === 'risky' ? 'risky: human review' : 'safe: skip review')} />
      </>}>
      <GraphScene thr={thr} risky={risky} />
    </Movie3D>
  );
}

const NS = [1, 2, 3, 4, 5, 6];
function TripScene() {
  const t = useSceneTime();
  const g = seg(t, 0.3, 2.5), rt = NS.map(miscRoundTrips);
  const vals = NS.flatMap((_, i) => [rt[i].json * g, rt[i].code * g]);
  return (
    <group>
      <MsrBars b={{ x0: -4.2, y0: -1.6, w: 6.0, h: 3.3, xr: [0, 12], yr: [0, 7.5] }} vals={vals} colors={['#2563eb', '#16a34a']}
        labels={NS.flatMap((n) => [`${n}`, ''])} tops={NS.flatMap((_, i) => [String(rt[i].json), String(rt[i].code)])} title="model calls to finish a task" xl="tool uses needed" />
      <Label position={[3.4, 1.0, 0]} size={0.13} color="#2563eb">blue: JSON tool calls</Label>
      <Label position={[3.4, 0.6, 0]} size={0.13} color="#16a34a">green: code as action</Label>
      <Label position={[3.4, -0.1, 0]} size={0.12} color="#475569">one snippet calls every tool</Label>
      <Label position={[3.4, -0.4, 0]} size={0.12} color="#475569">(needs a sandbox to run it)</Label>
    </group>
  );
}
export function MiscTripsMovie() {
  return (
    <Movie3D duration={3} camera={[0, 0.2, 9.6]} caption={() => 'smolagents writes actions as code: fewer round trips when tools compose'}>
      <TripScene />
    </Movie3D>
  );
}
