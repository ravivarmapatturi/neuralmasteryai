/**
 * Paper timeline, computed: (1) the lineage as a chain where each node answers its predecessor's limitation;
 * (2) backprop gain through a plain vs residual stack of 100 layers (AlexNet → ResNet);
 * (3) information path and per-layer cost, recurrence vs self-attention (Seq2Seq → Transformer).
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Frame, Pills, Poly, type Box } from './ml1Plot';
import { MISC_LINEAGE, miscDepthGrad, miscLayerCost } from './MiscTimelineMath';

function LineageScene({ k }: { k: number }) {
  const t = useSceneTime();
  const X = (i: number) => -4.0 + i * 1.0;
  const Y = (i: number) => 0.4 + Math.sin(i * 1.1) * 0.35;
  const L = MISC_LINEAGE[k];
  return (
    <group>
      {MISC_LINEAGE.slice(1).map((_, i) => <Line key={`ll${i}`} points={[[X(i), Y(i), 0], [X(i + 1), Y(i + 1), 0]]} color="#94a3b8" lineWidth={2} />)}
      {MISC_LINEAGE.map((p, i) => (
        <group key={`ln${i}`}>
          <mesh position={[X(i), Y(i), 0]} scale={i === k ? 1 + 0.15 * Math.sin(t * 4) : 1}><sphereGeometry args={[i === k ? 0.24 : 0.16, 20, 16]} /><meshStandardMaterial color={i === k ? '#dc2626' : i < k ? '#2563eb' : '#cbd5e1'} /></mesh>
          <Label position={[X(i), Y(i) + (i % 2 ? -0.45 : 0.45), 0]} size={0.11} color="#334155">{String(p.y)}</Label>
        </group>
      ))}
      <Label position={[0, -0.9, 0]} size={0.16} color="#0f172a">{`${L.y} ${L.p}`}</Label>
      <Label position={[0, -1.35, 0]} size={0.13} color="#16a34a">{`answered: ${L.a}`}</Label>
      <Label position={[0, -1.75, 0]} size={0.13} color="#dc2626">{`left open: ${L.o}`}</Label>
      {(() => { const src = MISC_LINEAGE.find((e) => e.p === MISC_LINEAGE[k].r); return src ? <Label position={[0, -2.15, 0]} size={0.12} color="#475569">{`responding to ${src.p}: "${src.o}"`}</Label> : null; })()}
    </group>
  );
}
export function MiscLineageMovie() {
  const [k, setK] = useState<number>(2);
  return (
    <Movie3D key={k} duration={2} loop camera={[0, 0, 10.4]} caption={() => 'Each paper answers an earlier limitation'}
      controls={<Pills label="Paper" opts={MISC_LINEAGE.map((_, i) => i)} value={k} set={setK} name={(i) => MISC_LINEAGE[i].p} />}>
      <LineageScene k={k} />
    </Movie3D>
  );
}

const DB: Box = { x0: -4.2, y0: -1.8, w: 5.0, h: 3.6, xr: [0, 100], yr: [-10, 0.5] };
function DepthScene() {
  const t = useSceneTime();
  const d = miscDepthGrad(100), n = Math.max(1, Math.floor(seg(t, 0.2, 4) * 100));
  const lg = (v: number) => Math.max(-10, Math.log10(v));
  return (
    <group>
      <Frame b={DB} title="log₁₀ gradient reaching layer 1" xl="layers stacked" />
      <Poly b={DB} xy={d.plainT.slice(0, n + 1).map((v, i) => [i, lg(v)] as [number, number])} color="#dc2626" width={2.6} />
      <Poly b={DB} xy={d.resT.slice(0, n + 1).map((v, i) => [i, lg(v)] as [number, number])} color="#16a34a" width={2.6} />
      <Label position={[2.9, 1.3, 0]} size={0.13} color="#0f172a">{`after ${n} layers`}</Label>
      <Label position={[2.9, 0.85, 0]} size={0.13} color="#dc2626">{`plain: ${d.plainT[n].toExponential(1)}`}</Label>
      <Label position={[2.9, 0.45, 0]} size={0.13} color="#16a34a">{`residual: ${d.resT[n].toFixed(2)}`}</Label>
      <Label position={[2.9, -0.2, 0]} size={0.11} color="#475569">plain layer gain ~ U(0.6, 1.0)</Label>
      <Label position={[2.9, -0.5, 0]} size={0.11} color="#475569">residual: 1 + branch, identity path</Label>
    </group>
  );
}
export function MiscDepthMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0, 10.4]} caption={() => 'AlexNet → ResNet: the identity path keeps the gradient'}>
      <DepthScene />
    </Movie3D>
  );
}

const NS = [8, 16];
type Arch = 'rnn' | 'attn';
function PathScene({ arch, n }: { arch: Arch; n: number }) {
  const t = useSceneTime();
  const X = (i: number) => -4.0 + (i * 8.0) / (n - 1);
  const hop = seg(t, 0.3, 3.5);
  const reached = arch === 'rnn' ? Math.floor(hop * (n - 1)) : n - 1;
  const cost = miscLayerCost(2048);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={`pt${i}`} position={[X(i), -0.4, 0]}><boxGeometry args={[0.3, 0.3, 0.3]} /><meshStandardMaterial color={i === 0 ? '#2563eb' : i <= reached && hop > 0.05 ? '#93c5fd' : '#e2e8f0'} /></mesh>
      ))}
      {arch === 'rnn'
        ? Array.from({ length: reached }, (_, i) => <Line key={`rh${i}`} points={[[X(i) + 0.15, -0.4, 0], [X(i + 1) - 0.15, -0.4, 0]]} color="#dc2626" lineWidth={3} />)
        : hop > 0.05 && Array.from({ length: n - 1 }, (_, i) => {
          const j = i + 1, mid = (X(0) + X(j)) / 2, h = 0.3 + (j / n) * 1.4;
          return <Line key={`ah${j}`} points={[[X(0), -0.25, 0], [mid, -0.25 + h * hop, 0], [X(j), -0.25, 0]]} color="#16a34a" lineWidth={1.6} />;
        })}
      <Label position={[0, 1.95, 0]} size={0.14} color="#0f172a">{arch === 'rnn' ? `recurrence: token 1 reaches token ${n} after ${n - 1} sequential steps` : `self-attention: every token reaches every other in 1 step`}</Label>
      <Label position={[0, -1.3, 0]} size={0.13} color="#334155">{`per-layer FLOPs at n = 2,048, d = 512: attention ${(cost.attn / cost.rnn).toFixed(1)}× recurrence`}</Label>
      <Label position={[0, -1.7, 0]} size={0.12} color="#475569">but attention runs all positions in parallel; recurrence cannot</Label>
    </group>
  );
}
export function MiscPathMovie() {
  const [arch, setArch] = useState<Arch>('rnn');
  const [n, setN] = useState<number>(8);
  return (
    <Movie3D key={`${arch}${n}`} duration={4} camera={[0, 0, 10.4]} caption={() => 'Seq2Seq → Transformer: constant path length, quadratic cost'}
      controls={<>
        <Pills label="Model" opts={['rnn', 'attn'] as Arch[]} value={arch} set={setArch} name={(v) => (v === 'rnn' ? 'RNN' : 'attention')} />
        <Pills label="Tokens" opts={NS} value={n} set={setN} name={(v) => String(v)} />
      </>}>
      <PathScene arch={arch} n={n} />
    </Movie3D>
  );
}
