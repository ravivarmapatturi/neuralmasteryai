/** Scenes for lc-disaggregation-prefix-caching-and-production: a real radix prefix cache, colocated vs disaggregated decode. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Graph, Plot2D, fp, type Frame, type GEdge, type GNode } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { REQS, radixRun, serve, ttft } from './OpsDisaggSim';

export const RADIX = radixRun(REQS.map((r) => r.seq));

/* ---------- 1. radix tree ---------- */
function RadixScene() {
  const t = useSceneTime();
  const k = Math.min(REQS.length - 1, Math.floor(seg(t, 0.3, 6) * REQS.length));
  const snap = RADIX[k];
  const pos = new Map<string, [number, number, number]>();
  snap.tree.forEach((n, i) => pos.set(n.path, [-2.6 + n.depth * 2.3, 1.5 - i * 0.62, 0]));
  const nodes: GNode[] = [{ id: 'root', pos: [-4.1, 1.5, 0], label: '·', color: '#64748b', r: 0.16 },
    ...snap.tree.map((n) => ({ id: n.path, pos: pos.get(n.path)!, label: '', color: '#2563eb', r: 0.16 }))];
  const edges: GEdge[] = snap.tree.map((n) => ({ a: n.path.includes('.') ? n.path.slice(0, n.path.lastIndexOf('.')) : 'root', b: n.path }));
  const fresh = snap.total - snap.matched;
  return (
    <group>
      <Graph nodes={nodes} edges={edges} nodeR={0.16} />
      {snap.tree.map((n) => <Label key={`l${n.path}`} position={[pos.get(n.path)![0] + 0.25, pos.get(n.path)![1], 0]} size={0.13} color="#1e3a8a" anchorX="left">{`${n.len.toLocaleString('en-US')} tokens`}</Label>)}
      <Label position={[0, -1.35, 0]} size={0.15} color="#334155">{`request ${k + 1}: ${REQS[k].name}`}</Label>
      <Label position={[0, -1.75, 0]} size={0.15} color={snap.matched ? '#15803d' : '#dc2626'}>{`matched ${snap.matched.toLocaleString('en-US')} of ${snap.total.toLocaleString('en-US')} tokens → prefill only ${fresh.toLocaleString('en-US')}`}</Label>
      <Label position={[0, -2.15, 0]} size={0.14} color="#475569">{`TTFT ≈ ${ttft(fresh).toFixed(1)} ms instead of ${ttft(snap.total).toFixed(1)} ms`}</Label>
    </group>
  );
}
export function RadixMovie() {
  return (
    <Movie3D duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'Each edge holds a run of tokens; a new request walks the longest matching path and splits an edge where it diverges'}>
      <RadixScene />
    </Movie3D>
  );
}

/* ---------- 2. colocated vs disaggregated ---------- */
const SF: Frame = { ox: -3.8, oy: -1.7, sx: 7.4 / 20, sy: 3.2 / 1400, xMax: 20, yMax: 1400 };
function ServeScene({ mode }: { mode: 'colocated' | 'disaggregated' }) {
  const t = useSceneTime();
  const s = useMemo(() => serve(mode), [mode]);
  const now = seg(t, 0.2, 4.5) * 20000;
  const shown = s.steps.filter((x) => x.at <= now);
  return (
    <group>
      <Plot2D f={SF} xTicks={[5, 10, 15, 20]} yTicks={[350, 700, 1050, 1400]} xLabel="seconds" yLabel="time between tokens for streaming users (ms)" />
      <Curve f={SF} fn={() => 20} color="#16a34a" dashed />
      {shown.filter((x) => x.ms > 20).map((x) => <Ball key={`p${x.at.toFixed(0)}`} position={fp(SF, x.at / 1000, x.ms)} r={0.08} color="#dc2626" />)}
      <Label position={[1.2, 1.95, 0]} size={0.15} color={s.p99 > 100 ? '#dc2626' : '#15803d'}>{`TPOT p50 ${s.p50.toFixed(0)} ms, p99 ${s.p99.toFixed(0)} ms, worst ${s.max.toFixed(0)} ms`}</Label>
      <Label position={[1.2, 1.6, 0]} size={0.13} color="#475569">{mode === 'colocated' ? `${s.arrivals} 8K-token prompts each freeze the batch for ${s.prefillMs.toFixed(0)} ms` : `prefill runs on other GPUs; each prompt adds ${s.transferMs.toFixed(0)} ms of KV transfer to its own TTFT`}</Label>
    </group>
  );
}
export function ServeMovie() {
  const [m, setM] = useState<'colocated' | 'disaggregated'>('colocated');
  return (
    <Movie3D key={m} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Streaming users decode in 20 ms steps while long prompts keep arriving (~1 per second)'}
      controls={<Pills label="Placement" options={['colocated', 'disaggregated'] as const} value={m} onChange={setM} />}>
      <ServeScene mode={m} />
    </Movie3D>
  );
}
