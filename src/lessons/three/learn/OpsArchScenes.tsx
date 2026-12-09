/** Scenes for lc-mlops-architecture-and-roadmap: lifecycle DAG + lineage, canary z-test, drift-triggered retraining. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Graph, Plot2D, fp, type Frame, type GNode } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { EDGES, STAGES, canary, driftWeeks, lineage, topoOrder } from './OpsArchSim';

const POS: [number, number, number][] = [[-4, 0.9, 0], [-2.7, -0.6, 0], [-1.4, 0.9, 0], [-0.1, -0.6, 0], [1.2, 0.9, 0], [2.5, -0.6, 0], [3.4, 0.9, 0], [4.1, -0.9, 0]];

/* ---------- 1. lifecycle DAG ---------- */
function DagScene({ mode }: { mode: 'build' | 'lineage' }) {
  const t = useSceneTime();
  const order = topoOrder();
  const k = Math.floor(seg(t, 0.3, 4.2) * order.length + 0.001);
  const lin = lineage(6);
  const nodes: GNode[] = STAGES.map((_, i) => ({ id: String(i), pos: POS[i], label: String(i + 1), r: 0.26 }));
  const active = mode === 'build' ? order.slice(0, k).map(String) : lin.slice(0, k).map(String);
  return (
    <group>
      <Graph nodes={nodes} edges={EDGES.map(([a, b]) => ({ a: String(a), b: String(b), directed: true }))} done={active} active={mode === 'lineage' ? ['6'] : []} />
      {STAGES.map((s, i) => <Label key={`s${i}`} position={[POS[i][0], POS[i][1] + (POS[i][1] > 0 ? 0.48 : -0.5), 0]} size={0.13} color="#334155">{s}</Label>)}
      <Label position={[0, -2.1, 0]} size={0.15} color="#475569">
        {mode === 'build' ? `topological order: a stage runs only after every input exists (${Math.min(k, order.length)}/${order.length})` : `lineage of one prediction from "serving": ${lin.length} upstream stages, each with a version`}
      </Label>
    </group>
  );
}
export function DagMovie() {
  const [m, setM] = useState<'build' | 'lineage'>('build');
  return (
    <Movie3D key={m} duration={4.8} camera={[0, 0.2, 9.6]} caption={() => (m === 'build' ? 'The architecture is a graph: Kahn’s algorithm finds the run order' : 'Walking the edges backwards answers “what produced this prediction?”')}
      controls={<Pills label="View" options={['build', 'lineage'] as const} value={m} onChange={setM} fmt={(v) => (v === 'build' ? 'run order' : 'lineage')} />}>
      <DagScene mode={m} />
    </Movie3D>
  );
}

/* ---------- 2. canary with a z-test ---------- */
const CF: Frame = { ox: -3.8, oy: -1.7, sx: 6.4 / 20000, sy: 3.2 / 3, xMax: 20000, yMax: 3 };
function CanaryScene({ err }: { err: number }) {
  const t = useSceneTime();
  const h = useMemo(() => canary(err), [err]);
  const k = Math.min(h.length, Math.floor(seg(t, 0.3, 4) * h.length) + 1);
  const cur = h[k - 1];
  return (
    <group>
      <Plot2D f={CF} xTicks={[5000, 10000, 15000, 20000]} yTicks={[1, 2, 3]} xLabel="requests seen" yLabel="z-score (canary worse)" />
      <Curve f={CF} fn={() => 2.33} color="#dc2626" dashed />
      <Label position={fp(CF, 20000, 2.55)} size={0.12} color="#dc2626" anchorX="right">rollback line z = 2.33</Label>
      {h.slice(0, k).map((p) => <Ball key={`c${p.req}`} position={fp(CF, p.req, Math.max(0, p.z))} r={0.09} color={p.decision === 'rollback' ? '#dc2626' : '#2563eb'} />)}
      <Label position={[3.5, 1.55, 0]} size={0.14} color="#334155">{`canary ${(cur.cRate * 100).toFixed(2)}% errors`}</Label>
      <Label position={[3.5, 1.2, 0]} size={0.14} color="#334155">{`baseline ${(cur.bRate * 100).toFixed(2)}%`}</Label>
      <Label position={[3.5, 0.85, 0]} size={0.16} color={cur.decision === 'rollback' ? '#dc2626' : cur.decision === 'promote' ? '#15803d' : '#475569'}>{cur.decision}</Label>
    </group>
  );
}
export function CanaryMovie() {
  const [e, setE] = useState(0.03);
  return (
    <Movie3D key={e} duration={4.5} camera={[0, 0.2, 9.6]} caption={() => '5% of traffic goes to the candidate; every 2,000 requests a two-proportion z-test decides'}
      controls={<Pills label="Candidate" options={[0.01, 0.03]} value={e} onChange={setE} fmt={(v) => (v === 0.01 ? 'good model (1% errors)' : 'bad model (3% errors)')} />}>
      <CanaryScene err={e} />
    </Movie3D>
  );
}

/* ---------- 3. drift-triggered retraining ---------- */
export const DRIFT = driftWeeks();
const DF: Frame = { ox: -3.8, oy: -1.7, sx: 7 / 12, sy: 3.2 / 0.3, xMax: 12, yMax: 0.3 };
function DriftScene() {
  const t = useSceneTime();
  const k = Math.floor(seg(t, 0.3, 4.5) * DRIFT.length + 0.001);
  return (
    <group>
      <Plot2D f={DF} xTicks={[2, 4, 6, 8, 10, 12]} yTicks={[0.1, 0.2, 0.3]} xLabel="week" yLabel="PSI vs training data" />
      <Curve f={DF} fn={() => 0.2} color="#dc2626" dashed />
      {DRIFT.slice(0, k).map((d) => (
        <group key={`w${d.week}`}>
          <Ball position={fp(DF, d.week, d.psi)} r={0.1} color={d.retrain ? '#dc2626' : '#2563eb'} />
          {d.retrain && <Label position={fp(DF, d.week, d.psi + 0.035)} size={0.13} color="#dc2626">retrain</Label>}
        </group>
      ))}
      <Label position={[0, 2.0, 0]} size={0.14} color="#475569">feature mean drifts 0.08σ per week; PSI over 0.2 retrains on the latest week and resets the reference</Label>
    </group>
  );
}
export function DriftMovie() {
  return (
    <Movie3D duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Capstone 2: an orchestrated DAG checks drift weekly and retrains past a threshold'}>
      <DriftScene />
    </Movie3D>
  );
}
