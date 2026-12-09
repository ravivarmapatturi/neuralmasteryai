/** Scenes for lc-llm-inference-optimization: decode roofline, KV-cache size per attention variant, speculative decoding. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { VARIANTS, crossoverBatch, decodeStep, expectedTokens, kvGiB, simulateSpec } from './OpsInferOptSim';

/* ---------- 1. roofline: throughput vs batch ---------- */
const RF: Frame = { ox: -3.8, oy: -1.7, sx: 7.2 / 600, sy: 3.3 / 130000, xMax: 600, yMax: 130000 };
function RooflineScene({ bpp }: { bpp: number }) {
  const t = useSceneTime();
  const b = Math.max(1, Math.round(seg(t, 0.3, 4.5) * 600));
  const d = decodeStep(b, bpp);
  return (
    <group>
      <Plot2D f={RF} xTicks={[100, 200, 300, 400, 500, 600]} yTicks={[40000, 80000, 120000]} xLabel="batch (sequences decoding together)" yLabel="tokens / s" />
      <Curve f={RF} fn={(x) => decodeStep(Math.max(1, x), 2).tokPerS} to={bpp === 2 ? b : 600} color="#2563eb" />
      {bpp === 1 && <Curve f={RF} fn={(x) => decodeStep(Math.max(1, x), 1).tokPerS} to={b} color="#16a34a" />}
      <Ball position={fp(RF, b, d.tokPerS)} r={0.1} color={d.bound === 'memory' ? '#2563eb' : '#dc2626'} />
      <Label position={[1.4, 1.95, 0]} size={0.15} color="#334155">{`batch ${b}: ${d.ms.toFixed(2)} ms per step, ${Math.round(d.tokPerS).toLocaleString('en-US')} tok/s`}</Label>
      <Label position={[1.4, 1.6, 0]} size={0.14} color={d.bound === 'memory' ? '#2563eb' : '#dc2626'}>{`${d.bound}-bound (crossover at batch ≈ ${Math.round(crossoverBatch(bpp))})`}</Label>
    </group>
  );
}
export function RooflineMovie() {
  const [bpp, setB] = useState(2);
  return (
    <Movie3D key={bpp} duration={5} camera={[0, 0.2, 9.6]} caption={() => '8 B model on an H100: a step costs max(weights ÷ bandwidth, FLOPs ÷ peak)'}
      controls={<Pills label="Weights" options={[2, 1]} value={bpp} onChange={setB} fmt={(v) => (v === 2 ? 'BF16 weights' : '8-bit weights')} />}>
      <RooflineScene bpp={bpp} />
    </Movie3D>
  );
}

/* ---------- 2. KV cache ---------- */
function KvScene({ ctx }: { ctx: number }) {
  const t = useSceneTime();
  const vals = VARIANTS.map((v) => kvGiB(v.kv, v.bytes, 32 * ctx));
  return (
    <group>
      <Bars values={vals} labels={VARIANTS.map((v) => v.name)} x={0} y={-1.8} width={1.1} gap={0.9} maxH={3.3} scaleMax={Math.max(...vals)}
        colors={['#dc2626', '#2563eb', '#16a34a', '#7c3aed']} grow={seg(t, 0.2, 1.6)} fmt={(v) => `${v.toFixed(1)} GiB`} />
      <Label position={[0, 2.05, 0]} size={0.14} color="#475569">{`32 sequences × ${ctx.toLocaleString('en-US')} tokens; per token = 2 × 32 layers × KV heads × 128 × bytes`}</Label>
    </group>
  );
}
export function KvMovie() {
  const [c, setC] = useState(8192);
  return (
    <Movie3D key={c} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'KV cache of an 8B-class model (32 layers, 32 query heads, head dim 128)'}
      controls={<Pills label="Context" options={[2048, 8192, 32768]} value={c} onChange={setC} fmt={(v) => `${v / 1024}K context`} />}>
      <KvScene ctx={c} />
    </Movie3D>
  );
}

/* ---------- 3. speculative decoding ---------- */
function SpecScene({ alpha }: { alpha: number }) {
  const t = useSceneTime();
  const g = 4;
  const sim = useMemo(() => simulateSpec(alpha, g, 24), [alpha]);
  const k = Math.floor(seg(t, 0.2, 4.5) * sim.perPass.length + 0.001);
  return (
    <group>
      {sim.perPass.slice(0, k).map((n, p) => (
        <group key={`p${p}`} position={[-4.1 + p * 0.355, -1.6, 0]}>
          {Array.from({ length: n }, (_, j) => (
            <mesh key={`p${p}-${j}`} position={[0, j * 0.34 + 0.17, 0]}><boxGeometry args={[0.28, 0.28, 0.2]} /><meshStandardMaterial color={j === n - 1 ? '#f59e0b' : '#16a34a'} /></mesh>
          ))}
        </group>
      ))}
      <Label position={[0, -2.05, 0]} size={0.13} color="#475569">each column = one target-model pass; green = accepted draft tokens, amber = the token the target adds</Label>
      <Label position={[0, 1.95, 0]} size={0.16} color="#334155">{`α = ${alpha}, γ = ${g}: formula ${expectedTokens(alpha, g).toFixed(2)} tokens/pass, simulated ${(k ? sim.perPass.slice(0, k).reduce((s, v) => s + v, 0) / k : 0).toFixed(2)}`}</Label>
    </group>
  );
}
export function SpecMovie() {
  const [a, setA] = useState(0.8);
  return (
    <Movie3D key={a} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'A draft proposes 4 tokens; the target verifies them all in one pass'}
      controls={<Pills label="Acceptance" options={[0.6, 0.8, 0.9]} value={a} onChange={setA} fmt={(v) => `α = ${v}`} />}>
      <SpecScene alpha={a} />
    </Movie3D>
  );
}
