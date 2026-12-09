/** Scenes for lc-concurrency-memory-and-performance: GIL scheduling, refcount + cycle GC, loop vs vectorized. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Graph, type GNode } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { OBJS, gcState, loopMs, schedule, vecMs, type Exec, type Work } from './OpsPyConcSim';

/* ---------- 1. scheduling ---------- */
const EXECS: Exec[] = ['sequential', 'asyncio', 'threads', 'processes (4)'];
function SchedScene({ exec, work }: { exec: Exec; work: Work }) {
  const t = useSceneTime();
  const s = useMemo(() => schedule(exec, work), [exec, work]);
  const now = seg(t, 0.2, 4.5) * s.makespan;
  const sc = 8.2 / 1700;
  return (
    <group>
      {Array.from({ length: 8 }, (_, i) => <Label key={`t${i}`} position={[-4.45, 1.5 - i * 0.36, 0]} size={0.12} color="#334155" anchorX="left">{`task ${i + 1}`}</Label>)}
      {s.lanes.filter((l) => l.t <= now && l.t % 4 === 0).map((l) => (
        <mesh key={`${l.task}-${l.t}`} position={[-3.7 + l.t * sc, 1.5 - l.task * 0.36, 0]}>
          <boxGeometry args={[Math.max(0.012, 4 * sc), 0.24, 0.05]} /><meshBasicMaterial color={l.kind === 'cpu' ? '#ea580c' : '#93c5fd'} />
        </mesh>
      ))}
      <Label position={[0, -1.6, 0]} size={0.17} color="#334155">{`finished in ${s.makespan.toLocaleString('en-US')} ms`}</Label>
      <Label position={[0, -2.0, 0]} size={0.13} color="#475569">orange = running Python (needs a GIL), blue = waiting on I/O (GIL released); axis 0–1,700 ms</Label>
    </group>
  );
}
export function SchedMovie() {
  const [e, setE] = useState<Exec>('threads');
  const [w, setW] = useState<Work>('I/O-bound');
  return (
    <Movie3D key={`${e}${w}`} duration={4.8} camera={[0, 0.2, 9.6]} caption={() => `8 ${w} tasks under ${e}`}
      controls={<><Pills label="Workload" options={['I/O-bound', 'CPU-bound'] as const} value={w} onChange={setW} /><Pills label="Executor" options={EXECS} value={e} onChange={setE} /></>}>
      <SchedScene exec={e} work={w} />
    </Movie3D>
  );
}

/* ---------- 2. refcount + cycle collector ---------- */
const SCEN: Record<string, string[]> = { 'all in use': ['model', 'logger'], 'del logger': ['model'], 'del model too': [] };
const OP: Record<string, [number, number, number]> = { code: [-3.6, 0.3, 0], model: [-1.0, 1.0, 0], opt: [1.6, 1.0, 0], logger: [-1.0, -0.6, 0], cfg: [1.6, -0.6, 0] };
function GcScene({ scen }: { scen: string }) {
  const t = useSceneTime();
  const ext = SCEN[scen];
  const g = gcState(ext);
  const phase = seg(t, 0.5, 1.5) < 1 ? 0 : seg(t, 2, 3) < 1 ? 1 : 2;
  const col = (id: string) => (phase >= 1 && !g.afterRefcount.includes(id) ? '#cbd5e1' : phase >= 2 && g.collected.includes(id) ? '#f59e0b' : '#2563eb');
  const nodes: GNode[] = [{ id: 'code', pos: OP.code, label: '', color: '#334155', r: 0.3 }, ...OBJS.map((o) => ({ id: o.id, pos: OP[o.id], label: '', color: col(o.id), r: 0.3 }))];
  const edges = [...ext.map((x) => ({ a: 'code', b: x, directed: true })), ...OBJS.flatMap((o) => o.refs.map((r) => ({ a: o.id, b: r, directed: true })))];
  return (
    <group>
      <Graph nodes={nodes} edges={edges} nodeR={0.3} />
      {Object.keys(OP).map((id) => <Label key={`l${id}`} position={[OP[id][0], OP[id][1] + 0.5, 0]} size={0.14} color="#334155">{id === 'code' ? 'your variables' : id}</Label>)}
      <Label position={[0, -1.6, 0]} size={0.15} color="#334155">
        {phase === 0 ? 'refcount = number of references pointing at each object' : phase === 1 ? `refcount hits 0 → freed at once: ${OBJS.map((o) => o.id).filter((id) => !g.afterRefcount.includes(id)).join(', ') || 'nothing'}` : `cycle detector: ${g.collected.length ? `${g.collected.join(' ↔ ')} only reference each other → collected` : 'everything left is reachable from your variables'}`}
      </Label>
      <Label position={[0, -2.0, 0]} size={0.13} color="#475569">grey = freed by refcounting, amber = found by the cyclic GC</Label>
    </group>
  );
}
export function GcMovie() {
  const [s, setS] = useState('del model too');
  return (
    <Movie3D key={s} duration={3.6} camera={[0, 0.2, 9.6]} caption={() => 'model and optimizer reference each other: a cycle refcounting alone can never free'}
      controls={<Pills label="Scenario" options={Object.keys(SCEN)} value={s} onChange={setS} />}>
      <GcScene scen={s} />
    </Movie3D>
  );
}

/* ---------- 3. loop vs vectorized ---------- */
function VecScene({ n }: { n: number }) {
  const t = useSceneTime();
  return (
    <group>
      <Bars values={[loopMs(n), vecMs(n)]} labels={['Python for-loop', 'one NumPy call']} x={0} y={-1.8} width={1.4} gap={2.4} maxH={3.2}
        colors={['#dc2626', '#16a34a']} grow={seg(t, 0.2, 1.5)} fmt={(v) => `${v < 1 ? v.toFixed(3) : v.toFixed(1)} ms`} />
      <Label position={[0, 2.0, 0]} size={0.15} color="#334155">{`${n.toLocaleString('en-US')} elements: ${(loopMs(n) / vecMs(n)).toFixed(1)}× faster vectorized`}</Label>
    </group>
  );
}
export function VecMovie() {
  const [n, setN] = useState(1_000_000);
  return (
    <Movie3D key={n} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Cost model: ~50 ns interpreter overhead per loop iteration vs ~5 µs once per vectorized call (illustrative)'}
      controls={<Pills label="Size" options={[100, 10_000, 1_000_000]} value={n} onChange={setN} fmt={(v) => v.toLocaleString('en-US')} />}>
      <VecScene n={n} />
    </Movie3D>
  );
}
