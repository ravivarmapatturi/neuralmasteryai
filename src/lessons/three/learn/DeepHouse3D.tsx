/** Training deep networks (deepHouses.ts): gradient size reaching each layer, and training curves, per activation and depth. */
import { Edges, Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Pills } from './ml1Plot';
import { train, type Kind } from './deepHouses';

const KINDS = ['sigmoid', 'relu', 'residual'] as const;
const DEPTHS = [2, 6, 12] as const;
const NAME: Record<Kind, string> = { sigmoid: 'sigmoid', relu: 'ReLU', residual: 'ReLU + residual' };
const COL: Record<Kind, string> = { sigmoid: '#dc2626', relu: '#2563eb', residual: '#7c3aed' };

function GradScene({ run }: { run: ReturnType<typeof train> }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.6));
  const lg = (v: number) => Math.log10(Math.max(v, 1e-12));
  const H = (v: number) => ((lg(v) + 12) / 13) * 3.4 * a; // 1e-12 → 0, 10 → 3.4
  const bw = Math.min(0.5, 5.2 / run.depth);
  return (
    <group position={[0, -0.2, 0]}>
      <Line points={[[-4.6, -1.6, 0], [0.9, -1.6, 0]]} color="#64748b" lineWidth={1.4} />
      {[-12, -8, -4, 0].map((p) => <Label key={p} position={[-4.75, -1.6 + ((p + 12) / 13) * 3.4, 0]} size={0.11} color="#64748b" anchorX="right">{`1e${p}`}</Label>)}
      {run.gradNorms.map((g, l) => { const h = H(g), x = -4.3 + (l + 0.5) * (5.0 / run.depth); return (
        <group key={l}>
          <mesh position={[x, -1.6 + h / 2, 0]}><boxGeometry args={[bw * 0.8, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color={COL[run.kind]} transparent opacity={0.7} /><Edges color={COL[run.kind]} /></mesh>
          {run.depth <= 6 && <Label position={[x, -1.6 + h + 0.18, 0.1]} size={0.11} color="#0f172a">{g.toExponential(0)}</Label>}
        </group>); })}
      <Label position={[-1.8, -1.9, 0]} size={0.12} color="#475569">layer 1 (near the input) → last layer</Label>
      <DataCard position={[3.3, 0.7, 0]} title={`${NAME[run.kind]}, ${run.depth} layers`} tone={run.final.acc > 0.9 ? 'teal' : 'rose'}
        rows={['bar = size of the gradient', 'reaching that layer (log scale)', `first layer: ${run.gradNorms[0].toExponential(1)}`, `after 400 epochs: ${Math.round(run.final.acc * 100)}% accuracy`]} />
    </group>
  );
}

function CurveScene({ depth }: { depth: number }) {
  const t = useSceneTime();
  const runs = useMemo(() => KINDS.map((k) => train(k, depth)), [depth]);
  const n = Math.floor(seg(t, 0.2, 3.6) * 400);
  const x0 = -4.4, W = 5.2, y0 = -1.6, Hh = 3.4;
  const X = (e: number) => x0 + (e / 400) * W, Yv = (acc: number) => y0 + ((acc - 0.4) / 0.6) * Hh;
  return (
    <group>
      <Line points={[[x0, y0, 0], [x0 + W, y0, 0]]} color="#64748b" lineWidth={1.2} />
      <Line points={[[x0, y0, 0], [x0, y0 + Hh, 0]]} color="#64748b" lineWidth={1.2} />
      {[0.5, 0.67, 1].map((v) => <Label key={v} position={[x0 - 0.1, Yv(v), 0]} size={0.11} color="#64748b" anchorX="right">{`${Math.round(v * 100)}%`}</Label>)}
      <Line points={[[x0, Yv(0.667), 0.01], [x0 + W, Yv(0.667), 0.01]]} color="#cbd5e1" lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[x0 + W / 2, y0 - 0.25, 0]} size={0.12} color="#475569">epoch 0 → 400 (dashed: always say "no")</Label>
      {runs.map((r) => <Line key={r.kind} points={r.curve.slice(0, Math.max(2, n)).map((c, e) => [X(e), Yv(c.acc), 0.03] as Vec3)} color={COL[r.kind]} lineWidth={2.4} />)}
      {runs.map((r, i) => <Label key={r.kind} position={[1.3, 1.4 - i * 0.34, 0.03]} size={0.14} color={COL[r.kind]} anchorX="left">{`■ ${NAME[r.kind]}: ${Math.round(r.final.acc * 100)}%`}</Label>)}
      <Label position={[1.3, 0.3, 0.03]} size={0.12} color="#475569" anchorX="left">{`training accuracy, ${depth} layers`}</Label>
    </group>
  );
}

export function GradMovie({ kind: k0 = 'sigmoid' as Kind, depth: d0 = 12 }) {
  const [k, setK] = useState<Kind>(k0);
  const [d, setD] = useState<number>(d0);
  const run = useMemo(() => train(k, d), [k, d]);
  return (
    <Movie3D key={`${k}${d}`} duration={1.8} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'How much learning signal reaches each layer'}
      controls={<><Pills label="Activation" opts={KINDS} value={k} set={setK} name={(v) => NAME[v]} /><Pills label="Layers" opts={DEPTHS} value={d as (typeof DEPTHS)[number]} set={setD} name={(v) => `${v}`} /></>}>
      <GradScene run={run} />
    </Movie3D>
  );
}
export function CurveMovie({ depth: d0 = 12 }) {
  const [d, setD] = useState<number>(d0);
  return (
    <Movie3D key={d} duration={4} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Same task, same width: only the activation and connections differ'}
      controls={<Pills label="Layers" opts={DEPTHS} value={d as (typeof DEPTHS)[number]} set={setD} name={(v) => `${v}`} />}>
      <CurveScene depth={d} />
    </Movie3D>
  );
}
