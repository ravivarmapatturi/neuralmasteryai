/** Plan-and-execute: the real orchestration loop with a splice, ReAct vs P&E cost, plans as graphs. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball, Bars, Label } from '../mech';
import { COSTS, DAG_PLAN, GRAPH_WAVES, PLAN, SERIAL_WAVES, TRACE } from './PlanExecuteSim';

export { COSTS, GRAPH_WAVES, SERIAL_WAVES, TRACE } from './PlanExecuteSim';

/* ---------- 1. planner -> executor -> replanner, with the splice ---------- */
function LoopScene() {
  const t = useSceneTime();
  const shown = Math.min(TRACE.results.length, Math.floor(seg(t, 0.8, 6.0) * (TRACE.results.length + 0.999)));
  const spliced = shown >= 3;
  return (
    <group>
      <Ball position={[-3.9, 1.5, 0]} r={0.3} color="#2563eb" glow={t < 1 ? 0.8 : 0} />
      <Label position={[-3.9, 2.0, 0]} size={0.14} color="#1e40af">planner (1 big call)</Label>
      <Label position={[-3.9, 0.95, 0]} size={0.12} color="#475569">{`plan: ${PLAN.length} steps`}</Label>
      {TRACE.results.map((r, k) => {
        const x = -2.4 + k * 1.75, y = k === 3 ? -1.3 : 0;
        const vis = k < shown || (k === 3 && spliced);
        if (!vis) return null;
        const ran = k < shown;
        const col = !ran ? '#cbd5e1' : r.ok ? '#16a34a' : '#dc2626';
        return (
          <group key={r.step}>
            <Ball position={[x, y, 0]} r={0.26} color={col} glow={k === shown - 1 ? 0.7 : 0} />
            <Label position={[x, k === 3 ? y - 0.45 : y + (k % 2 ? 0.8 : 0.48), 0]} size={0.12} color="#334155">{r.step}</Label>
            {ran && (k === 3
              ? <Label position={[x + 0.4, y, 0]} size={0.12} color={col} anchorX="left">OK</Label>
              : <Label position={[r.ok ? x : x - 0.3, y - 0.45, 0]} size={0.12} color={col}>{r.ok ? 'OK' : `FAILED: ${r.reason}`}</Label>)}
            {k > 0 && k < 3 && <Arrow from={[x - 1.45, 0, 0]} to={[x - 0.32, 0, 0]} color="#94a3b8" width={2} head={0.14} />}
          </group>
        );
      })}
      {spliced && (
        <group>
          <Ball position={[1.1, -2.1, 0]} r={0.22} color="#f59e0b" />
          <Label position={[1.1, -2.45, 0]} size={0.12} color="#b45309">replanner: splice archive fetch after the failed step</Label>
          <Arrow from={[1.38, -0.1, 0]} to={[2.6, -1.15, 0]} color="#f59e0b" width={2.5} head={0.16} />
        </group>
      )}
      <Label position={[2.8, 1.9, 0]} size={0.14} color="#0f172a">{`executed ${shown} of ${TRACE.results.length} · replanner calls ${shown >= 3 ? TRACE.replans : 0}`}</Label>
    </group>
  );
}
export function LoopMovie() {
  return (
    <Movie3D duration={7} camera={[0, 0, 10.4]} caption={(t) => (t < 3.5 ? 'Executor runs steps; no big-model call between' : 'Dead page: a replacement step is spliced in')}>
      <LoopScene />
    </Movie3D>
  );
}

/* ---------- 2. cost vs ReAct ---------- */
function CostScene({ i }: { i: number }) {
  const t = useSceneTime();
  const c = COSTS[i];
  const g = seg(t, 0.2, 1.4);
  return (
    <group>
      <Bars values={[c.react.usd * 1000, c.pe.usd * 1000]} labels={['ReAct', 'plan-and-execute']} x={-1.6} y={-1.8} width={1.0} gap={1.2} maxH={3.3} scaleMax={190} colors={['#dc2626', '#16a34a']} grow={g} fmt={(v) => `$${(v / 1000).toFixed(4)}`} />
      <group position={[2.7, 0.9, 0]}>
        <Label position={[0, 0.45, 0]} size={0.14} color="#334155">{`${c.n} tool steps`}</Label>
        <Label position={[0, 0.05, 0]} size={0.12} color="#b91c1c">{`ReAct: ${c.react.bigCalls} big calls, ${c.react.bigTok.toLocaleString('en-US')} tokens`}</Label>
        <Label position={[0, -0.3, 0]} size={0.12} color="#15803d">{`P&E: ${c.pe.bigCalls} big + ${c.pe.smallCalls} small calls`}</Label>
        <Label position={[0, -0.65, 0]} size={0.12} color="#475569">big $3/M, small $0.25/M input (illustrative)</Label>
      </group>
    </group>
  );
}
export function CostMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={1.8} camera={[0, 0, 10.4]} caption={() => 'ReAct re-reads the transcript after each tool'}
      controls={<div className="lsn-pills" role="group" aria-label="Steps">{COSTS.map((c, k) => <button key={c.n} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{`${c.n} steps`}</button>)}</div>}>
      <CostScene i={i} />
    </Movie3D>
  );
}

/* ---------- 3. plans as graphs ---------- */
function WavesScene({ graph }: { graph: boolean }) {
  const t = useSceneTime();
  const W = graph ? GRAPH_WAVES : SERIAL_WAVES;
  const now = Math.floor(seg(t, 0.3, 3.3) * (W.length + 0.999));
  const pos: Record<string, [number, number, number]> = {};
  W.forEach((w, k) => w.forEach((id, j) => { pos[id] = [-3.4 + k * (graph ? 2.6 : 1.7), (graph ? (w.length - 1) / 2 - j : 0) * 1.2, 0]; }));
  return (
    <group>
      {DAG_PLAN.flatMap((s) => s.deps.map((d) => <Arrow key={`${d}-${s.id}`} from={[pos[d][0] + 0.3, pos[d][1], 0]} to={[pos[s.id][0] - 0.3, pos[s.id][1], 0]} color="#94a3b8" width={2} head={0.14} />))}
      {!graph && SERIAL_WAVES.slice(1, 3).map((w, k) => <Arrow key={`f${k}`} from={[pos[SERIAL_WAVES[k][0]][0] + 0.3, 0, 0]} to={[pos[w[0]][0] - 0.3, 0, 0]} color="#dc2626" width={2} head={0.14} />)}
      {W.map((w, k) => w.map((id) => (
        <group key={id}>
          <Ball position={pos[id]} r={0.26} color={k < now ? '#16a34a' : '#94a3b8'} glow={k === now - 1 ? 0.7 : 0} />
          <Label position={[pos[id][0], pos[id][1] + 0.46, 0]} size={0.12} color="#334155">{id}</Label>
        </group>
      )))}
      <Label position={[0, -2.1, 0]} size={0.15} color="#0f172a">{`${W.length} waves${graph ? ' (independent searches in parallel)' : ' (red edges are fake: no variable crosses them)'}`}</Label>
    </group>
  );
}
export function WavesMovie() {
  const [graph, setGraph] = useState(true);
  return (
    <Movie3D key={String(graph)} duration={3.8} camera={[0, 0, 10.4]} caption={() => (graph ? 'Planner emits a DAG; ready steps run together' : 'Basic pattern: a list, one step at a time')}
      controls={<div className="lsn-pills" role="group" aria-label="Plan shape">{[['list', false], ['DAG', true]].map(([l, v]) => <button key={String(l)} type="button" aria-pressed={graph === v} onClick={() => setGraph(v as boolean)}>{String(l)}</button>)}</div>}>
      <WavesScene graph={graph} />
    </Movie3D>
  );
}
