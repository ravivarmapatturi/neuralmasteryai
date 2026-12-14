/**
 * Autonomous loops, computed: (1) a worker ping-ponging between router.py and handler.py under a step cap, a cycle
 * breaker and a budget cap, with real fingerprints; (2) 1,000 tasks graded by the author vs a fresh evaluator.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { Pills } from './ml1Plot';
import { miscGrading, miscRunLoop, type MiscGuard } from './MiscLoopMath';

const GNAME: Record<MiscGuard, string> = { cap: 'step cap only (15)', cycle: 'cycle breaker (repeat 2)', budget: 'budget cap ($2.50)' };
function LoopScene({ g }: { g: MiscGuard }) {
  const t = useSceneTime();
  const r = miscRunLoop(g), k = Math.ceil(seg(t, 0.2, 4.2) * r.log.length);
  const first = new Map<string, number>();
  return (
    <group>
      {r.log.slice(0, k).map((e, i) => {
        const repeat = first.has(e.hash); if (!repeat) first.set(e.hash, i);
        const x = -4.1 + i * 0.58, a = e.file === 'router.py';
        return (
          <group key={`lt${i}`}>
            <mesh position={[x, a ? 0.9 : 0.1, 0]}><boxGeometry args={[0.46, 0.5, 0.3]} /><meshStandardMaterial color={repeat ? '#f59e0b' : a ? '#2563eb' : '#a855f7'} /></mesh>
            <Label position={[x, -0.4, 0]} size={0.11} color="#475569">{String(e.turn)}</Label>
            <mesh position={[x, -1.75 + (e.usd / 3.5) * 0.9, 0]}><boxGeometry args={[0.4, (e.usd / 3.5) * 1.8, 0.2]} /><meshStandardMaterial color="#dc2626" /></mesh>
          </group>
        );
      })}
      <Label position={[-4.35, 1.5, 0]} size={0.12} color="#2563eb" anchorX="left">router.py</Label>
      <Label position={[-2.8, 1.5, 0]} size={0.12} color="#a855f7" anchorX="left">handler.py</Label>
      <Label position={[-1.2, 1.5, 0]} size={0.12} color="#b45309" anchorX="left">amber = repeat</Label>
      <Label position={[0.9, 1.5, 0]} size={0.12} color="#334155" anchorX="left">{`hashes: ${r.log[0].hash}, ${r.log[1].hash}`}</Label>
      <Label position={[-4.35, -0.75, 0]} size={0.11} color="#475569" anchorX="left">numbers = turn; red = total $ (0.21 per turn, assumed)</Label>
      {k >= r.log.length && <>
        <Label position={[0, -2.25, 0]} size={0.14} color={g === 'cycle' ? '#16a34a' : '#dc2626'}>{`${r.log.length} turns, $${r.usd.toFixed(2)}: ${r.reason}`}</Label>
      </>}
    </group>
  );
}
export function MiscLoopMovie({ start = 'cap' as MiscGuard }) {
  const [g, setG] = useState<MiscGuard>(start);
  return (
    <Movie3D key={g} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Same oscillating worker, three supervisors'}
      controls={<Pills label="Guard" opts={['cap', 'cycle', 'budget'] as MiscGuard[]} value={g} set={setG} name={(v) => GNAME[v]} />}>
      <LoopScene g={g} />
    </Movie3D>
  );
}

const PF = [0.6, 0.3];
function GradeScene({ p }: { p: number }) {
  const t = useSceneTime();
  const s = miscGrading(p), g = seg(t, 0.3, 2.3);
  return (
    <group>
      <MsrBars b={{ x0: -4.2, y0: -1.6, w: 4.4, h: 3.2, xr: [0, 2], yr: [0, 1] }} vals={[s.selfBugRate * g, s.evalBugRate * g]} colors={['#dc2626', '#16a34a']}
        labels={['author grades itself', 'fresh evaluator']} tops={[s.selfBugRate, s.evalBugRate].map((v) => `${(v * 100).toFixed(1)}%`)} title="buggy patches shipped, 1,000 tasks" />
      <Label position={[2.6, 1.2, 0]} size={0.14} color="#0f172a">{`each attempt correct with p = ${p}`}</Label>
      <Label position={[2.6, 0.7, 0]} size={0.12} color="#334155">evaluator sees only the diff + spec</Label>
      <Label position={[2.6, 0.35, 0]} size={0.12} color="#334155">and runs the tests</Label>
      <Label position={[2.6, -0.2, 0]} size={0.13} color="#0f172a">{`mean attempts: ${s.evalMeanAttempts.toFixed(2)}`}</Label>
      <Label position={[2.6, -0.6, 0]} size={0.13} color="#0f172a">{`escalated after 5 rejections: ${(s.escalated * 100).toFixed(1)}%`}</Label>
      <Label position={[2.6, -1.2, 0]} size={0.11} color="#64748b">toy: the author always says "verified"</Label>
    </group>
  );
}
export function MiscGradeMovie() {
  const [p, setP] = useState<number>(0.6);
  return (
    <Movie3D key={p} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Separate the checker from the author; pay in retries, not in shipped bugs'}
      controls={<Pills label="Worker skill" opts={PF} value={p} set={setP} name={(v) => `p = ${v}`} />}>
      <GradeScene p={p} />
    </Movie3D>
  );
}
