/** Loops and graphs: the page's splitter -> workers -> gate -> merge run, unit-vs-batch retries, real vs fake edges. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball, Bars, Label } from '../mech';
import { DAG, GRAPH_RUN, RETRY, SECTIONS, SEQ, TASKS } from './LoopsGraphsSim';

export { DAG, GRAPH_RUN, RETRY, SEQ } from './LoopsGraphsSim';

/* ---------- 1. the graph, run ---------- */
const WY = [1.2, 0, -1.2];
function GraphRunScene() {
  const t = useSceneTime();
  const r1 = seg(t, 0.4, 2.2), g1 = seg(t, 2.4, 3.2), back = seg(t, 3.4, 4.4), r2 = seg(t, 4.6, 5.6), g2 = seg(t, 5.8, 6.4), m = seg(t, 6.6, 7.4);
  const calls = (r1 > 0.5 ? 3 : 0) + (r2 > 0.5 ? 1 : 0);
  const verdict = (s: string) => {
    if (s === 'pricing') return g2 > 0.5 ? 'pass' : g1 > 0.5 ? 'fail' : '';
    return g1 > 0.5 ? 'pass' : '';
  };
  return (
    <group>
      <Ball position={[-3.9, 0, 0]} r={0.3} color="#2563eb" />
      <Label position={[-3.9, -0.55, 0]} size={0.14} color="#1e40af">splitter</Label>
      {SECTIONS.map((s, i) => {
        const v = verdict(s);
        const col = v === 'pass' ? '#16a34a' : v === 'fail' ? '#dc2626' : '#7c3aed';
        return (
          <group key={s}>
            <Arrow from={[-3.55, 0, 0]} to={[-1.95, WY[i], 0]} color={r1 > 0.05 ? '#7c3aed' : '#cbd5e1'} width={2} head={0.16} />
            <Ball position={[-1.6, WY[i], 0]} r={0.28} color={col} glow={(r1 > 0 && r1 < 1) || (s === 'pricing' && r2 > 0 && r2 < 1) ? 0.8 : 0} />
            <Label position={[-1.6, WY[i] + 0.45, 0]} size={0.13} color="#334155">{`worker: ${s}`}</Label>
            <Arrow from={[-1.25, WY[i], 0]} to={[0.75, 0, 0]} color={v ? col : '#cbd5e1'} width={2} head={0.16} />
            {v && <Label position={[-0.3, WY[i] * 0.55 + 0.2, 0]} size={0.12} color={col}>{v === 'fail' ? 'no citation' : 'cited [1]'}</Label>}
          </group>
        );
      })}
      <mesh position={[1.1, 0, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.5, 0.5, 0.2]} /><meshStandardMaterial color="#f59e0b" /></mesh>
      <Label position={[1.1, -0.6, 0]} size={0.14} color="#b45309">gate: every section cited?</Label>
      {back > 0 && <Arrow from={[1.0, 0.4, 0]} to={[1.0 - 2.3 * back, 0.4 + 0.6 * back, 0]} color="#dc2626" width={3} head={0.18} />}
      {back > 0.9 && <Label position={[0.0, 1.35, 0]} size={0.13} color="#dc2626">short correction edge: only pricing, with "add a citation"</Label>}
      <Arrow from={[1.5, 0, 0]} to={[2.9, 0, 0]} color={m > 0 ? '#16a34a' : '#cbd5e1'} width={2} head={0.16} />
      <mesh position={[3.4, 0, 0]}><boxGeometry args={[0.7, 0.5, 0.3]} /><meshStandardMaterial color={m > 0.5 ? '#16a34a' : '#94a3b8'} /></mesh>
      <Label position={[3.4, -0.55, 0]} size={0.14} color="#334155">code node: merge</Label>
      <Label position={[0, -2.0, 0]} size={0.16} color="#0f172a">{`worker calls so far: ${calls}${m > 0.5 ? ` (final ${GRAPH_RUN.calls}: overview 1, pricing 2, risks 1)` : ''}`}</Label>
    </group>
  );
}
export function GraphRunMovie() {
  return (
    <Movie3D duration={8} camera={[0, 0.2, 9.6]} caption={(t) => (t < 2.3 ? 'The splitter fans three sections out to parallel workers: no edge joins them' : t < 5.7 ? 'The gate runs a real rule; only the failed unit goes back, with the reason' : 'All units pass; a code node merges them with no model call')}>
      <GraphRunScene />
    </Movie3D>
  );
}

/* ---------- 2. return the unit, not the batch ---------- */
function RetryScene({ i }: { i: number }) {
  const t = useSceneTime();
  const row = RETRY[i];
  return (
    <group>
      <Bars values={[row.unit, row.batch]} labels={['return the unit', 'return the batch']} x={-1.4} y={-1.9} width={1.0} gap={1.0} maxH={3.4} scaleMax={24} colors={['#16a34a', '#dc2626']} grow={seg(t, 0.2, 1.6)} fmt={(v) => `${v.toFixed(2)} calls`} />
      <group position={[2.6, 0.9, 0]}>
        <Label position={[0, 0.4, 0]} size={0.15} color="#334155">{`3 units, each attempt fails ${Math.round(row.p * 100)}%`}</Label>
        <Label position={[0, 0.0, 0]} size={0.13} color="#475569">{`exact: 3/(1−p) = ${row.eu.toFixed(2)}`}</Label>
        <Label position={[0, -0.35, 0]} size={0.13} color="#475569">{`exact: 3/(1−p)³ = ${row.eb.toFixed(2)}`}</Label>
        <Label position={[0, -0.75, 0]} size={0.13} color="#475569">bars: 4,000 simulated runs</Label>
      </group>
    </group>
  );
}
export function RetryMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Average worker calls per run until every unit passes its gate'}
      controls={<div className="lsn-pills" role="group" aria-label="Failure rate">{RETRY.map((r, k) => <button key={r.p} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{`fail ${Math.round(r.p * 100)}%`}</button>)}</div>}>
      <RetryScene i={i} />
    </Movie3D>
  );
}

/* ---------- 3. real vs fake edges ---------- */
const COLS = ['#2563eb', '#7c3aed', '#9333ea', '#0891b2', '#f59e0b'];
function EdgesScene({ real }: { real: boolean }) {
  const t = useSceneTime();
  const s = real ? DAG : SEQ;
  const U = 0.85, x0 = -2.6;
  const clock = seg(t, 0.2, 3.2) * 9;
  return (
    <group>
      {TASKS.map((task, k) => {
        const st = s.start[task.id];
        const w = Math.max(0, Math.min(task.dur, clock - st)) * U;
        const y = 1.5 - k * 0.7;
        return (
          <group key={task.id}>
            <Label position={[x0 - 0.15, y, 0]} size={0.13} color="#334155" anchorX="right">{task.id}</Label>
            {w > 0.01 && <mesh position={[x0 + st * U + w / 2, y, 0]}><boxGeometry args={[w, 0.42, 0.2]} /><meshStandardMaterial color={COLS[k]} /></mesh>}
          </group>
        );
      })}
      {Array.from({ length: 10 }, (_, k) => <Label key={k} position={[x0 + k * U, -2.05, 0]} size={0.12} color="#64748b">{`${k}`}</Label>)}
      <mesh position={[x0 + s.makespan * U, -0.2, 0]}><boxGeometry args={[0.03, 3.9, 0.03]} /><meshStandardMaterial color="#dc2626" /></mesh>
      <Label position={[x0 + s.makespan * U, -2.4, 0]} size={0.14} color="#dc2626">{`finishes at t = ${s.makespan}`}</Label>
    </group>
  );
}
export function EdgesMovie() {
  const [real, setReal] = useState(true);
  return (
    <Movie3D key={String(real)} duration={3.6} camera={[0, 0.2, 9.6]} caption={() => (real ? 'Only edges that carry a named variable: independent work runs side by side' : 'Every task waits for the one typed above it: fake edges serialise the run')}
      controls={<div className="lsn-pills" role="group" aria-label="Edges">{[['typed order', false], ['real edges', true]].map(([l, v]) => <button key={String(l)} type="button" aria-pressed={real === v} onClick={() => setReal(v as boolean)}>{String(l)}</button>)}</div>}>
      <EdgesScene real={real} />
    </Movie3D>
  );
}
