/**
 * LLM eval and serving, computed: (1) 95% interval half-width vs eval-set size, with v1 68% vs v2 70%;
 * (2) KV-cache GiB per sequence for Llama 3.1 8B and how many fit in 64 GB; (3) speculative decoding passes simulated.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { at, Curve, Frame, Pills, type Box } from './ml1Plot';
import { MISC_GIB, miscCi, miscFit, miscKvBytes, miscSpecFormula, miscSpecSim, miscSpecTrace } from './MiscServeMath';

const NS = [50, 100, 900, 1000];
const CB: Box = { x0: -4.2, y0: -1.8, w: 4.8, h: 3.6, xr: [0, 1100], yr: [0, 0.2] };
function CiScene({ n }: { n: number }) {
  const t = useSceneTime();
  const g = seg(t, 0.2, 2.5), h = miscCi(0.7, n);
  const lo = 0.7 - h, hi = 0.7 + h, x = (v: number) => 2.6 + (v - 0.7) * 6;
  return (
    <group>
      <Frame b={CB} title="95% half-width at p = 0.7" xl="questions in the eval set" yl="± points" />
      <Curve b={CB} f={(m) => miscCi(0.7, Math.max(10, m))} from={20} to={20 + 1080 * g} color="#2563eb" width={2.6} />
      <mesh position={at(CB, n, h, 0.08)}><sphereGeometry args={[0.1, 16, 12]} /><meshStandardMaterial color="#dc2626" /></mesh>
      <Label position={[at(CB, n, h)[0] + 0.15, at(CB, n, h)[1] + 0.3, 0.1]} size={0.13} color="#dc2626" anchorX="left">{`n = ${n}: ±${(h * 100).toFixed(1)}`}</Label>
      <Line points={[[x(0.55), -0.4, 0], [x(0.85), -0.4, 0]]} color="#94a3b8" lineWidth={1.4} />
      <mesh position={[(x(lo) + x(hi)) / 2, -0.4, 0]}><boxGeometry args={[Math.max(0.02, (x(hi) - x(lo)) * g), 0.22, 0.1]} /><meshStandardMaterial color="#93c5fd" /></mesh>
      <mesh position={[x(0.68), -0.4, 0.1]}><sphereGeometry args={[0.08, 14, 10]} /><meshStandardMaterial color="#ea580c" /></mesh>
      <mesh position={[x(0.7), -0.4, 0.1]}><sphereGeometry args={[0.08, 14, 10]} /><meshStandardMaterial color="#16a34a" /></mesh>
      <Label position={[x(0.55), -0.8, 0]} size={0.12} color="#475569">55%</Label>
      <Label position={[x(0.85), -0.8, 0]} size={0.12} color="#475569">85%</Label>
      <Label position={[2.6, 0.3, 0]} size={0.13} color="#0f172a">v2 = 70% (green), v1 = 68% (orange)</Label>
      <Label position={[2.6, -1.35, 0]} size={0.14} color={h > 0.02 ? '#dc2626' : '#16a34a'}>{h > 0.02 ? "2 points is inside the noise" : '2 points is near the noise edge'}</Label>
      <Label position={[2.6, 1.0, 0]} size={0.13} color="#334155">{`interval ${(lo * 100).toFixed(1)}% to ${(hi * 100).toFixed(1)}%`}</Label>
    </group>
  );
}
export function MiscCiMovie() {
  const [n, setN] = useState<number>(50);
  return (
    <Movie3D key={n} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'The interval shrinks as 1/√n: a third of the width costs nine times the questions'}
      controls={<Pills label="Eval size" opts={NS} value={n} set={setN} name={(v) => `n = ${v}`} />}>
      <CiScene n={n} />
    </Movie3D>
  );
}

const CTX = [4096, 32768, 131072];
const KB: Box = { x0: -4.2, y0: -1.7, w: 4.6, h: 3.3, xr: [0, 3], yr: [0, 17] };
function KvScene({ ctx }: { ctx: number }) {
  const t = useSceneTime();
  const g = seg(t, 0.2, 2), gib = CTX.map((c) => miscKvBytes(c) / MISC_GIB), fit = miscFit(ctx);
  const shown = Math.min(fit, 40), k = Math.floor(seg(t, 1.2, 3.5) * shown);
  return (
    <group>
      <MsrBars b={KB} vals={gib.map((v) => v * g)} colors={CTX.map((c) => (c === ctx ? '#dc2626' : '#94a3b8'))} labels={['4K', '32K', '128K']} tops={gib.map((v) => `${v.toFixed(1)} GiB`)} title="KV cache per sequence, Llama 3.1 8B (bf16)" />
      <Label position={[2.7, 1.9, 0]} size={0.13} color="#0f172a">64 GB free after 16 GB of weights</Label>
      {Array.from({ length: k }, (_, i) => (
        <mesh key={`kv${i}`} position={[1.2 + (i % 8) * 0.42, 1.4 - Math.floor(i / 8) * 0.42, 0]}><boxGeometry args={[0.34, 0.34, 0.2]} /><meshStandardMaterial color="#2563eb" /></mesh>
      ))}
      <Label position={[2.7, -1.0, 0]} size={0.15} color="#0f172a">{`${fit} sequences of ${ctx.toLocaleString('en-US')} tokens fit`}</Label>
      {fit > 40 && <Label position={[2.7, -1.4, 0]} size={0.12} color="#475569">(first 40 drawn)</Label>}
      <Label position={[2.7, -1.8, 0]} size={0.12} color="#475569">2 × 32 layers × 8 KV heads × 128 × 2 B = 128 KiB/token</Label>
    </group>
  );
}
export function MiscKvMovie() {
  const [c, setC] = useState<number>(4096);
  return (
    <Movie3D key={c} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'Batch size, and so cost per token, is set by how much KV cache fits'}
      controls={<Pills label="Context" opts={CTX} value={c} set={setC} name={(v) => `${v / 1024}K tokens`} />}>
      <KvScene ctx={c} />
    </Movie3D>
  );
}

const ALPHAS = [0.6, 0.8, 0.9];
function SpecScene({ a }: { a: number }) {
  const t = useSceneTime();
  const tr = miscSpecTrace(a, 4), sim = miscSpecSim(a, 4);
  return (
    <group>
      <Label position={[-3.0, 1.95, 0]} size={0.13} color="#0f172a">draft k = 4 tokens, target verifies in one pass</Label>
      {tr.map((acc, p) => {
        const show = seg(t, 0.3 + p * 0.6, 0.8 + p * 0.6);
        const y = 1.4 - p * 0.6;
        return (
          <group key={`sp${p}`}>
            <Label position={[-4.3, y, 0]} size={0.12} color="#475569" anchorX="left">{`pass ${p + 1}`}</Label>
            {Array.from({ length: 5 }, (_, i) => {
              const isTarget = i === acc, used = i <= acc;
              const col = isTarget ? '#2563eb' : i < acc ? '#16a34a' : '#fecaca';
              return (
                <mesh key={`sp${p}-${i}`} position={[-3.1 + i * 0.5, y, 0]} scale={Math.max(0.001, show)}>
                  <boxGeometry args={[0.4, 0.4, used ? 0.3 : 0.08]} />
                  <meshStandardMaterial color={col} />
                </mesh>
              );
            })}
            {show > 0.9 && <Label position={[-0.4, y, 0]} size={0.12} color="#334155" anchorX="left">{`${acc} accepted + 1 = ${acc + 1}`}</Label>}
          </group>
        );
      })}
      <Label position={[3.0, 1.0, 0]} size={0.14} color="#0f172a">{`α = ${a}`}</Label>
      <Label position={[3.0, 0.5, 0]} size={0.13} color="#334155">{`formula: ${miscSpecFormula(a, 4).toFixed(2)} tokens/pass`}</Label>
      <Label position={[3.0, 0.1, 0]} size={0.13} color="#334155">{`20,000 simulated: ${sim.mean.toFixed(2)}`}</Label>
      <Label position={[3.0, -0.6, 0]} size={0.12} color="#16a34a">green: drafted and accepted</Label>
      <Label position={[3.0, -0.9, 0]} size={0.12} color="#2563eb">blue: the target's own token</Label>
      <Label position={[3.0, -1.2, 0]} size={0.12} color="#ef4444">pink: rejected / never checked</Label>
    </group>
  );
}
export function MiscSpecMovie() {
  const [a, setA] = useState<number>(0.8);
  return (
    <Movie3D key={a} duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Each pass yields 1 to k+1 tokens; output distribution equals the target model'}
      controls={<Pills label="Acceptance" opts={ALPHAS} value={a} set={setA} name={(v) => `α = ${v}`} />}>
      <SpecScene a={a} />
    </Movie3D>
  );
}
