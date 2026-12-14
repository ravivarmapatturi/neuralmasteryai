/**
 * Core ML frameworks, computed: (1) autograd on loss = (w·x + b − t)², forward values then reverse-mode gradients flowing
 * back; (2) a 5-run learning-rate sweep on the same loss, ranked like a tracking dashboard.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Frame, Pills, Poly, type Box } from './ml1Plot';
import { MISC_SWEEP, miscAutograd, miscTrain } from './MiscFwMath';

type Phase = 'forward' | 'backward';
function GraphScene({ phase }: { phase: Phase }) {
  const t = useSceneTime();
  const g = miscAutograd(), by = Object.fromEntries(g.nodes.map((n) => [n.id, n]));
  const order = phase === 'forward' ? g.nodes.map((n) => n.id) : [...g.nodes].reverse().map((n) => n.id);
  const shown = (id: string) => seg(t, 0.3 + order.indexOf(id) * 0.5, 0.7 + order.indexOf(id) * 0.5);
  return (
    <group>
      {g.nodes.flatMap((n) => n.from.map((f) => (
        <Line key={`ge${f}${n.id}`} points={[[by[f].pos[0], by[f].pos[1], 0], [n.pos[0], n.pos[1], 0]]} color={phase === 'backward' && shown(f) > 0 ? '#dc2626' : '#94a3b8'} lineWidth={phase === 'backward' && shown(f) > 0 ? 3 : 1.8} />
      )))}
      {g.nodes.map((n) => {
        const s = shown(n.id);
        return (
          <group key={`gn${n.id}`}>
            <mesh position={[n.pos[0], n.pos[1], 0]}><sphereGeometry args={[0.32, 22, 16]} /><meshStandardMaterial color={n.from.length ? '#2563eb' : '#0f766e'} /></mesh>
            <Label position={[n.pos[0], n.pos[1], 0.4]} size={0.13} color="#ffffff">{n.label}</Label>
            {s > 0.5 && phase === 'forward' && <Label position={[n.pos[0], n.pos[1] + 0.55, 0]} size={0.13} color="#0f172a">{`= ${n.val.toFixed(2)}`}</Label>}
            {s > 0.5 && phase === 'backward' && <Label position={[n.pos[0], n.pos[1] - 0.55, 0]} size={0.13} color="#dc2626">{`∂L = ${n.grad.toFixed(2)}`}</Label>}
          </group>
        );
      })}
      <Label position={[0, 1.95, 0]} size={0.14} color="#0f172a">{'loss = (w·x + b − t)²,  w 0.5, b 0.1, x 2, t 3'}</Label>
      <Label position={[0, -2.2, 0]} size={0.13} color="#334155">{phase === 'forward' ? `forward builds the graph and records values: loss ${g.L.toFixed(2)}` : `loss.backward(): ∂L/∂w = ${g.dw.toFixed(2)}, ∂L/∂b = ${g.db.toFixed(2)}`}</Label>
    </group>
  );
}
export function MiscAutogradMovie({ start = 'forward' as Phase }) {
  const [p, setP] = useState<Phase>(start);
  return (
    <Movie3D key={p} duration={4.2} camera={[0, 0, 10.4]} caption={() => (p === 'forward' ? 'Forward pass: each op stores its inputs' : 'Backward pass: the chain rule runs the graph in reverse')}
      controls={<Pills label="Pass" opts={['forward', 'backward'] as Phase[]} value={p} set={setP} />}>
      <GraphScene phase={p} />
    </Movie3D>
  );
}

const RCOL = ['#94a3b8', '#2563eb', '#16a34a', '#a855f7', '#dc2626'];
const SB: Box = { x0: -4.2, y0: -1.8, w: 4.8, h: 3.6, xr: [0, 25], yr: [-12, 3] };
const lg = (v: number) => Math.max(-12, Math.min(3, Math.log10(v + 1e-13)));
function SweepScene({ sort }: { sort: boolean }) {
  const t = useSceneTime();
  const runs = MISC_SWEEP.map((lr, i) => ({ lr, i, curve: miscTrain(lr) }));
  const k = Math.max(1, Math.floor(seg(t, 0.2, 3.5) * 25));
  const rows = sort ? [...runs].sort((a, b) => a.curve[25] - b.curve[25]) : runs;
  return (
    <group>
      <Frame b={SB} title="log₁₀ loss" xl="step" />
      {runs.map((r) => <Poly key={`sw${r.i}`} b={SB} xy={r.curve.slice(0, k + 1).map((v, j) => [j, lg(v)] as [number, number])} color={RCOL[r.i]} width={2.4} />)}
      <Label position={[2.9, 1.8, 0]} size={0.13} color="#0f172a">{sort ? 'sorted by final loss' : 'launch order'}</Label>
      {rows.map((r, j) => (
        <Label key={`sr${r.i}`} position={[2.9, 1.35 - j * 0.38, 0]} size={0.13} color={RCOL[r.i]}>{`run-${r.i + 1}  lr ${r.lr}: ${r.curve[k] < 1e-30 ? '< 1e-30' : r.curve[k].toExponential(1)}`}</Label>
      ))}
      <Label position={[2.9, -0.85, 0]} size={0.11} color="#475569">step factor on the error: 1 − 10·lr</Label>
      <Label position={[2.9, -1.15, 0]} size={0.11} color="#475569">diverges once lr &gt; 0.2</Label>
    </group>
  );
}
export function MiscSweepMovie() {
  const [s, setS] = useState(false);
  return (
    <Movie3D key={String(s)} duration={4} camera={[0, 0, 10.4]} caption={() => 'Five runs, one change each: the tracker ranks them'}
      controls={<Pills label="Table" opts={['launch', 'sorted']} value={s ? 'sorted' : 'launch'} set={(v) => setS(v === 'sorted')} />}>
      <SweepScene sort={s} />
    </Movie3D>
  );
}
