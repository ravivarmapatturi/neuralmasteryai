/** Single vs multi-agent: context growth, the page's cost model, and fault tolerance by topology. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Label } from '../mech';
import { contextAt, KS, PROMPT, STEPS, TOPOLOGY_DROP } from './SingleMultiSim';

export { KS, TOPOLOGY_DROP } from './SingleMultiSim';

const pills = (vals: number[], cur: number, set: (k: number) => void) => (
  <div className="lsn-pills" role="group" aria-label="Subtasks">{vals.map((v, k) => <button key={v} type="button" aria-pressed={cur === k} onClick={() => set(k)}>{`${v} subtask${v > 1 ? 's' : ''}`}</button>)}</div>
);

/* ---------- 1. context growth ---------- */
const PX = 1 / 60000; // scene units per token for the context columns
function GrowthScene({ i }: { i: number }) {
  const t = useSceneTime();
  const k = KS[i].k;
  const p = seg(t, 0.3, 5.3);
  const singleCalls = Math.floor(p * k * STEPS);
  const subCalls = Math.floor(p * STEPS);
  const singleH = contextAt(singleCalls) * PX;
  return (
    <group>
      <group position={[-3.4, -2.0, 0]}>
        <mesh position={[0, singleH / 2, 0]}><boxGeometry args={[0.8, singleH, 0.3]} /><meshStandardMaterial color={singleH > 128000 * PX ? '#dc2626' : '#7c3aed'} /></mesh>
        <Label position={[0, -0.25, 0]} size={0.13} color="#334155">one agent</Label>
        <Label position={[0, Math.min(singleH, 4.0) + 0.2, 0]} size={0.13} color="#0f172a">{`${(contextAt(singleCalls) / 1000).toFixed(0)}K`}</Label>
      </group>
      {Array.from({ length: k }, (_, j) => {
        const h = contextAt(subCalls) * PX;
        const x = -1.6 + (k === 1 ? 2.4 : (j * 5.6) / (k - 1));
        return (
          <group key={j} position={[x, -2.0, 0]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[k > 5 ? 0.3 : 0.6, h, 0.3]} /><meshStandardMaterial color="#16a34a" /></mesh>
            {(k < 5 || j === 0) && <Label position={[0, h + 0.2, 0]} size={0.12} color="#0f172a">{`${(contextAt(subCalls) / 1000).toFixed(0)}K`}</Label>}
          </group>
        );
      })}
      <Label position={[1.2, -2.3, 0]} size={0.13} color="#334155">{`${k} sub-agent${k > 1 ? 's' : ''}, fresh context each, in parallel`}</Label>
      <Label position={[0, 2.1, 0]} size={0.14} color="#475569">{`model calls so far: one agent ${singleCalls} of ${k * STEPS}; each sub-agent ${subCalls} of ${STEPS} (prompt ${PROMPT / 1000}K + 2.5K per call)`}</Label>
    </group>
  );
}
export function GrowthMovie() {
  const [i, setI] = useState(2);
  return (
    <Movie3D key={i} duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Every call re-sends the whole history: one agent\'s context keeps growing; a sub-agent\'s stays bounded'}
      controls={pills(KS.map((x) => x.k), i, setI)}>
      <GrowthScene i={i} />
    </Movie3D>
  );
}

/* ---------- 2. tokens, peak context, time ---------- */
function CostScene({ i }: { i: number }) {
  const t = useSceneTime();
  const c = KS[i];
  const g = seg(t, 0.2, 1.4);
  const cols = ['#7c3aed', '#16a34a'];
  const lab = ['one', 'multi'];
  return (
    <group>
      <Label position={[-3.0, 2.0, 0]} size={0.14} color="#334155">input tokens</Label>
      <Bars values={[c.single.tokens, c.multi.tokens]} labels={lab} x={-3.0} y={-1.7} width={0.55} gap={0.35} maxH={3.0} scaleMax={8.3e6} colors={cols} grow={g} fmt={(v) => `${(v / 1e6).toFixed(2)}M`} />
      <Label position={[0, 2.0, 0]} size={0.14} color="#334155">peak context</Label>
      <Bars values={[c.single.peak, c.multi.peak]} labels={lab} x={0} y={-1.7} width={0.55} gap={0.35} maxH={3.0} scaleMax={210000} colors={cols} grow={g} fmt={(v) => `${(v / 1000).toFixed(0)}K`} />
      <Label position={[3.0, 2.0, 0]} size={0.14} color="#334155">wall-clock</Label>
      <Bars values={[c.single.time, c.multi.time]} labels={lab} x={3.0} y={-1.7} width={0.55} gap={0.35} maxH={3.0} scaleMax={490} colors={cols} grow={g} fmt={(v) => `${v}s`} />
    </group>
  );
}
export function CostMovie() {
  const [i, setI] = useState(0);
  return (
    <Movie3D key={i} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'The page\'s cost model: 8 calls per subtask, 6 s per call, 800-token summaries back to the orchestrator'}
      controls={pills(KS.map((x) => x.k), i, setI)}>
      <CostScene i={i} />
    </Movie3D>
  );
}

/* ---------- 3. topology and faulty agents ---------- */
function TopologyScene() {
  const t = useSceneTime();
  return (
    <group>
      <Bars values={TOPOLOGY_DROP.map((x) => x.drop)} labels={TOPOLOGY_DROP.map((x) => x.name)} x={0} y={-1.8} width={1.0} gap={0.9} maxH={3.4} scaleMax={50} colors={['#16a34a', '#f97316', '#dc2626']} grow={seg(t, 0.2, 1.4)} fmt={(v) => `−${v}%`} />
      <Label position={[0, 2.1, 0]} size={0.14} color="#334155">performance drop with a faulty agent injected (Huang et al., 2024, reported)</Label>
    </group>
  );
}
export function TopologyMovie() {
  return (
    <Movie3D duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'An orchestrator over workers degrades least: someone integrates and checks'}>
      <TopologyScene />
    </Movie3D>
  );
}
