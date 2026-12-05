/**
 * QLoRA: 4-bit NormalFloat quantization of a frozen base + LoRA adapters in bf16.
 * NF4 levels are the real constants from the QLoRA paper / bitsandbytes.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const NF4 = [-1, -0.6961928, -0.5250731, -0.3949175, -0.2844414, -0.1847734, -0.0910500, 0, 0.0795803, 0.1609302, 0.2461123, 0.3379152, 0.4407098, 0.5626170, 0.7229568, 1];
export const INT4 = Array.from({ length: 16 }, (_, i) => -1 + (2 * i) / 15);
// 64 weights of one block, normally distributed (Box-Muller, fixed seed), like real LLM weights
let s = 5;
const u = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export const BLOCK = Array.from({ length: 64 }, () => Math.sqrt(-2 * Math.log(u() + 1e-9)) * Math.cos(2 * Math.PI * u()) * 0.02);
export const ABSMAX = Math.max(...BLOCK.map(Math.abs));
const nearest = (grid: number[], x: number) => grid.reduce((b, g) => (Math.abs(g - x) < Math.abs(b - x) ? g : b), grid[0]);
export const quant = (grid: number[]) => BLOCK.map((w) => nearest(grid, w / ABSMAX) * ABSMAX);
export const rmse = (grid: number[]) => Math.sqrt(quant(grid).reduce((a, q, i) => a + (q - BLOCK[i]) ** 2, 0) / BLOCK.length);
const X = (v: number) => v * 4.2;

/* ---------- 1. NF4 vs int4 grid ---------- */
function GridScene({ nf }: { nf: boolean }) {
  const t = useSceneTime();
  const a = seg(t, 0.4, 2.4);
  const grid = nf ? NF4 : INT4;
  const q = quant(grid);
  return (
    <group>
      <Line points={[[X(-1), 0, 0], [X(1), 0, 0]]} color="#94a3b8" lineWidth={1.4} />
      {grid.map((g, i) => (
        <group key={i} position={[X(g), 0, 0]}>
          <Line points={[[0, -0.25, 0], [0, 0.25, 0]]} color={nf ? '#7c3aed' : '#2563eb'} lineWidth={2.5} />
        </group>
      ))}
      {BLOCK.map((w, i) => {
        const x0 = X(w / ABSMAX), x1 = X(q[i] / ABSMAX);
        const y = 1.0 + (i % 8) * 0.11;
        const stack = q.slice(0, i).filter((v) => v === q[i]).length;
        const y1 = 0.35 + stack * 0.11;
        return (
          <mesh key={i} position={[x0 + (x1 - x0) * a, y + (y1 - y) * a, 0.05]}>
            <sphereGeometry args={[0.05, 10, 10]} /><meshStandardMaterial color="#c2410c" />
          </mesh>
        );
      })}
      <Label position={[0, 2.1, 0]} size={0.14} color="#334155">64 weights of one block, divided by its absmax, snap to the nearest of 16 levels</Label>
      <Label position={[0, -0.75, 0]} size={0.17} color={nf ? '#7c3aed' : '#2563eb'}>{nf ? 'NF4: levels are quantiles of a normal distribution, dense near 0 where weights are' : 'int4: 16 evenly spaced levels, many wasted in the sparse tails'}</Label>
      <Label position={[0, -1.25, 0]} size={0.2} color="#0f172a">{`RMS error: ${(rmse(grid) * 1000).toFixed(3)} × 10⁻³`}</Label>
      <Label position={[0, -1.7, 0]} size={0.13} color="#475569">{`int4 ${(rmse(INT4) * 1000).toFixed(3)} vs NF4 ${(rmse(NF4) * 1000).toFixed(3)} (× 10⁻³) on the same weights`}</Label>
    </group>
  );
}
export function GridMovie() {
  const [nf, setNf] = useState(true);
  return (
    <Movie3D key={String(nf)} duration={3} camera={[0, 0.3, 9.6]} caption={() => 'Quantization = store a 4-bit index into a fixed table of 16 values, plus one scale per block'}
      controls={<div className="lsn-pills" role="group" aria-label="Grid"><button type="button" aria-pressed={!nf} onClick={() => setNf(false)}>int4 (uniform)</button><button type="button" aria-pressed={nf} onClick={() => setNf(true)}>NF4</button></div>}>
      <GridScene nf={nf} />
    </Movie3D>
  );
}

/* ---------- 2. memory ---------- */
export const memGB = (bP: number, mode: number) => {
  // mode 0 full FT 16 B/p; 1 LoRA bf16 base 2 B/p; 2 QLoRA NF4 base ~0.516 B/p (4 bits + double-quantised scales 0.127 bits)
  const base = [16, 2, (4 + 0.127) / 8][mode] * bP;
  const adapters = mode === 0 ? 0 : bP * 0.004 * 16; // ~0.4% params as adapters, 16 bytes each with Adam
  return base + adapters;
};
const MODES = ['Full fine-tuning', 'LoRA (bf16 base)', 'QLoRA (NF4 base)'];
const MC = ['#dc2626', '#c2410c', '#7c3aed'];
function MemScene({ bP }: { bP: number }) {
  const max = memGB(bP, 0);
  return (
    <group>
      {MODES.map((m, i) => {
        const g = memGB(bP, i), w = Math.max(0.03, (g / max) * 7);
        return (
          <group key={m} position={[-3.6, 1.1 - i * 1.0, 0]}>
            <mesh position={[w / 2, 0, 0]}><boxGeometry args={[w, 0.5, 0.2]} /><meshStandardMaterial color={MC[i]} /></mesh>
            <Label position={[-0.15, 0, 0]} size={0.14} color="#334155" anchorX="right">{m}</Label>
            <Label position={[w + 0.15, 0, 0]} size={0.15} color={MC[i]} anchorX="left">{`${g.toFixed(g < 10 ? 1 : 0)} GB`}</Label>
          </group>
        );
      })}
      {[24, 48, 80].map((c, ci) => c < max && <group key={c}>
        <Line points={[[-3.6 + (c / max) * 7, 1.55, 0.15], [-3.6 + (c / max) * 7, -1.35, 0.15]]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.1} gapSize={0.08} />
        <Label position={[-3.6 + (c / max) * 7 + 0.1, -1.55 - ci * 0.22, 0]} size={0.11} color="#475569" anchorX="left">{`${c} GB GPU`}</Label>
      </group>)}
      <Label position={[0, -2.35, 0]} size={0.13} color="#475569">weights + gradients + Adam states; activations come on top (kept small with gradient checkpointing)</Label>
    </group>
  );
}
export function MemMovie() {
  const [bP, setBP] = useState(65);
  return (
    <Movie3D key={bP} duration={1} camera={[0, 0, 9.6]} caption={() => 'QLoRA fine-tuned a 65 B model on one 48 GB GPU'}
      controls={<div className="lsn-pills" role="group" aria-label="Model size">{[7, 13, 33, 65].map((v) => <button key={v} type="button" aria-pressed={bP === v} onClick={() => setBP(v)}>{`${v} B`}</button>)}</div>}>
      <MemScene bP={bP} />
    </Movie3D>
  );
}

/* ---------- 3. forward pass ---------- */
function FlowScene() {
  const t = useSceneTime();
  const a = seg(t, 0.3, 1.5), b = seg(t, 1.5, 2.7), c = seg(t, 2.7, 3.9);
  const box = (x: number, y: number, w: number, fill: string, text: string, on: number) => on > 0 && (
    <group position={[x, y, 0]} scale={on}>
      <mesh><boxGeometry args={[w, 0.6, 0.15]} /><meshStandardMaterial color={fill} /></mesh>
      <Label position={[0, 0, 0.1]} size={0.13} color="#0f172a">{text}</Label>
    </group>
  );
  return (
    <group>
      {box(-3.4, 0.9, 2.6, '#ede9fe', 'W stored in NF4 (frozen)', 1)}
      {box(0, 0.9, 2.6, '#e0e7ff', 'dequantize to bf16 on the fly', a)}
      {box(3.4, 0.9, 2.4, '#f1f5f9', 'W x', b)}
      {box(0, -0.6, 2.6, '#ffedd5', 'LoRA: B·A x (bf16, trained)', b)}
      {box(3.4, -0.6, 2.4, '#dcfce7', 'h = Wx + (α/r)BAx', c)}
      {a > 0.9 && <Line points={[[-2.05, 0.9, 0], [-1.35, 0.9, 0]]} color="#475569" lineWidth={2} />}
      {b > 0.9 && <Line points={[[1.35, 0.9, 0], [2.15, 0.9, 0]]} color="#475569" lineWidth={2} />}
      {c > 0.9 && <Line points={[[3.4, 0.55, 0], [3.4, -0.25, 0]]} color="#475569" lineWidth={2} />}
      {c > 0.9 && <Line points={[[1.35, -0.6, 0], [2.15, -0.6, 0]]} color="#475569" lineWidth={2} />}
      <Label position={[0, -1.7, 0]} size={0.14} color="#475569">gradients flow through the dequantized W into B and A; W itself never changes</Label>
      <Label position={[0, -2.1, 0]} size={0.13} color="#475569">paged optimizers move Adam states to CPU RAM if a memory spike would crash the GPU</Label>
    </group>
  );
}
export function FlowMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0, 9.6]} caption={() => 'Storage is 4-bit; computation is bf16'}>
      <FlowScene />
    </Movie3D>
  );
}
