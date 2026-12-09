/** Scenes for lc-language-fundamentals-and-oop: list vs generator pipelines, C3 MRO, a memoizing decorator. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars, Graph, type GNode } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { fibCalls, generatorPipeline, listPipeline, mro } from './OpsPyLangSim';

/* ---------- 1. list vs generator ---------- */
const OPS = ['read', 'transform', 'train'] as const;
const OC = { read: '#2563eb', transform: '#d97706', train: '#16a34a' };
function GenScene({ mode }: { mode: 'list' | 'generator' }) {
  const t = useSceneTime();
  const ev = mode === 'list' ? listPipeline(6) : generatorPipeline(6);
  const k = Math.floor(seg(t, 0.2, 5) * ev.length + 0.001);
  const cur = ev[Math.max(0, k - 1)];
  return (
    <group>
      {OPS.map((o, r) => <Label key={o} position={[-4.4, 1.4 - r * 0.8, 0]} size={0.14} color={OC[o]} anchorX="left">{o}</Label>)}
      {ev.slice(0, k).map((e, i) => (
        <Ball key={`e${i}`} position={[-2.9 + i * 0.4, 1.4 - OPS.indexOf(e.op) * 0.8, 0]} r={0.15} color={OC[e.op]} label={String(e.i)} />
      ))}
      <Label position={[-4.4, -1.0, 0]} size={0.14} color="#334155" anchorX="left">examples in memory:</Label>
      {Array.from({ length: k ? cur.live : 0 }, (_, j) => (
        <mesh key={`m${j}`} position={[-1.6 + j * 0.42, -1.0, 0]}><boxGeometry args={[0.34, 0.34, 0.2]} /><meshStandardMaterial color="#7c3aed" /></mesh>
      ))}
      <Label position={[0, -1.85, 0]} size={0.15} color={mode === 'list' ? '#dc2626' : '#15803d'}>
        {mode === 'list' ? 'list: read everything, then transform everything: memory grows with the dataset' : 'generator: each example flows read → transform → train, then is dropped'}
      </Label>
    </group>
  );
}
export function GenMovie() {
  const [m, setM] = useState<'list' | 'generator'>('generator');
  return (
    <Movie3D key={m} duration={5.5} camera={[0, 0.2, 9.6]} caption={() => 'The same 3-stage pipeline over 6 examples, executed for real'}
      controls={<Pills label="Pipeline" options={['list', 'generator'] as const} value={m} onChange={setM} />}>
      <GenScene mode={m} />
    </Movie3D>
  );
}

/* ---------- 2. MRO ---------- */
const MRO = mro('Model');
const NP: Record<string, [number, number, number]> = { Model: [0, 1.5, 0], Logging: [-1.8, 0.4, 0], Checkpointing: [1.8, 0.4, 0], Base: [0, -0.7, 0], object: [0, -1.7, 0] };
function MroScene() {
  const t = useSceneTime();
  const k = Math.floor(seg(t, 0.3, 4) * MRO.length + 0.001);
  const nodes: GNode[] = Object.keys(NP).map((c) => ({ id: c, pos: NP[c], label: MRO.indexOf(c) < k ? String(MRO.indexOf(c) + 1) : '', r: 0.27 }));
  return (
    <group>
      <Graph nodes={nodes} edges={[['Model', 'Logging'], ['Model', 'Checkpointing'], ['Logging', 'Base'], ['Checkpointing', 'Base'], ['Base', 'object']].map(([a, b]) => ({ a, b, directed: true }))}
        done={MRO.slice(0, k)} activeEdges={[]} />
      {Object.keys(NP).map((c) => <Label key={`n${c}`} position={[NP[c][0] + (NP[c][0] < 0 ? -0.4 : 0.4), NP[c][1], 0]} size={0.15} color="#334155" anchorX={NP[c][0] < 0 ? 'right' : 'left'}>{c}</Label>)}
      <Label position={[0, -2.25, 0]} size={0.15} color="#334155">{`Model.__mro__ = ${MRO.slice(0, k).join(' → ')}`}</Label>
    </group>
  );
}
export function MroMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'class Model(Logging, Checkpointing): C3 linearization visits Base once, after both mixins'}>
      <MroScene />
    </Movie3D>
  );
}

/* ---------- 3. decorator ---------- */
function MemoScene({ n }: { n: number }) {
  const t = useSceneTime();
  const a = fibCalls(n, false), b = fibCalls(n, true);
  return (
    <group>
      <Bars values={[Math.log10(a.calls), Math.log10(b.calls)]} labels={['fib (plain)', '@lru_cache fib']} x={0} y={-1.8} width={1.4} gap={2.4} maxH={3.2} scaleMax={5.6}
        colors={['#dc2626', '#16a34a']} grow={seg(t, 0.2, 1.5)} fmt={(_, i) => `${[a, b][i].calls.toLocaleString('en-US')} calls`} />
      <Label position={[0, 2.0, 0]} size={0.15} color="#334155">{`fib(${n}) = ${a.value.toLocaleString('en-US')} both ways; bar height is log10(calls)`}</Label>
    </group>
  );
}
export function MemoMovie() {
  const [n, setN] = useState(25);
  return (
    <Movie3D key={n} duration={2} camera={[0, 0.2, 9.6]} caption={() => '@lru_cache is just fib = lru_cache(fib): a wrapper that checks a dict before calling the original'}
      controls={<Pills label="n" options={[10, 20, 25]} value={n} onChange={setN} fmt={(v) => `fib(${v})`} />}>
      <MemoScene n={n} />
    </Movie3D>
  );
}
