/**
 * LoRA on one 8x8 weight matrix. The "ideal" fine-tuning update dW is (nearly) rank 2;
 * B (8 x r) and A (r x 8) are fitted to it with real gradient descent (B starts at zero, as in LoRA).
 */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

const N = 8;
const mk = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
const R0 = mk(7);
const u1 = Array.from({ length: N }, R0), v1 = Array.from({ length: N }, R0), u2 = Array.from({ length: N }, R0), v2 = Array.from({ length: N }, R0);
export const DW = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => 2 * u1[i] * v1[j] + u2[i] * v2[j] + 0.02 * R0()));
const RW = mk(3);
export const W0 = Array.from({ length: N }, () => Array.from({ length: N }, () => RW() * 1.2));

export type Fit = { A: number[][]; B: number[][]; P: number[][]; err: number };
export function fitLora(rank: number, steps = 3000, lr = 0.5): Fit[] {
  const rr = mk(11);
  let A = Array.from({ length: rank }, () => Array.from({ length: N }, () => rr() * 0.5));
  let B = Array.from({ length: N }, () => new Array(rank).fill(0));
  const nD = Math.sqrt(DW.flat().reduce((s, x) => s + x * x, 0));
  const snap = (): Fit => { const P = DW.map((_, i) => DW.map((__, j) => B[i].reduce((s, b, k) => s + b * A[k][j], 0))); const err = Math.sqrt(P.flat().reduce((s, p, q) => s + (p - DW.flat()[q]) ** 2, 0)) / nD; return { A: A.map((r) => [...r]), B: B.map((r) => [...r]), P, err }; };
  const out: Fit[] = [snap()];
  for (let t = 1; t <= steps; t++) {
    const P = out.length && t === 1 ? snap().P : DW.map((_, i) => DW.map((__, j) => B[i].reduce((s, b, k) => s + b * A[k][j], 0)));
    const E = P.map((row, i) => row.map((p, j) => p - DW[i][j]));
    const gB = B.map((_, i) => A.map((Ak) => E[i].reduce((s, e, j) => s + e * Ak[j], 0)));
    const gA = A.map((_, k) => DW.map((__, j) => E.reduce((s, Ei, i) => s + Ei[j] * B[i][k], 0)));
    B = B.map((row, i) => row.map((b, k) => b - lr * gB[i][k]));
    A = A.map((row, k) => row.map((a, j) => a - lr * gA[k][j]));
    if (t % 100 === 0) out.push(snap());
  }
  return out;
}
const col = (v: number) => (v >= 0 ? `hsl(18, 85%, ${Math.round(96 - Math.min(1, v / 0.6) * 50)}%)` : `hsl(220, 80%, ${Math.round(96 - Math.min(1, -v / 0.6) * 50)}%)`);
const f3 = (v: number) => v.toFixed(3);

function Grid({ m, cell = 0.26, pos, title, sub, grey = false }: { m: number[][]; cell?: number; pos: [number, number, number]; title: string; sub?: string; grey?: boolean }) {
  const rows = m.length, cols = m[0].length;
  return (
    <group position={pos}>
      {m.map((row, i) => row.map((v, j) => (
        <mesh key={`${i}-${j}`} position={[(j - (cols - 1) / 2) * cell, ((rows - 1) / 2 - i) * cell, 0]}>
          <boxGeometry args={[cell * 0.9, cell * 0.9, 0.06]} />
          <meshStandardMaterial color={grey ? `hsl(215, 15%, ${Math.round(80 - Math.max(-1, Math.min(1, v)) * 12)}%)` : col(v)} />
        </mesh>
      )))}
      <Label position={[0, (rows / 2) * cell + 0.25, 0]} size={0.14} color="#334155">{title}</Label>
      {sub && <Label position={[0, -(rows / 2) * cell - 0.22, 0]} size={0.11} color="#475569">{sub}</Label>}
    </group>
  );
}

/* ---------- 1. the idea ---------- */
function IdeaScene({ rank }: { rank: number }) {
  const t = useSceneTime();
  const hist = useMemo(() => fitLora(rank), [rank]);
  const k = Math.min(hist.length - 1, Math.floor(seg(t, 0.3, 5.5) * hist.length));
  const h = hist[k];
  return (
    <group>
      <Grid m={W0} pos={[-4.0, 0.3, 0]} title="W (frozen)" sub="8×8 = 64 numbers, never updated" grey />
      <Label position={[-2.55, 0.3, 0]} size={0.3} color="#334155">+</Label>
      <Grid m={h.B} pos={[-1.55, 0.3, 0]} title={`B (8×${rank})`} />
      <Label position={[-0.95 + rank * 0.1, 0.3, 0]} size={0.22} color="#334155">·</Label>
      <Grid m={h.A} pos={[0.6, 0.3, 0]} title={`A (${rank}×8)`} />
      <Label position={[1.85, 0.3, 0]} size={0.3} color="#334155">=</Label>
      <Grid m={h.P} pos={[3.2, 0.3, 0]} title="ΔW = B·A (learned)" />
      <Grid m={DW} pos={[3.2, -1.9, 0]} cell={0.12} title="target update" />
      <group position={[-1.5, -1.75, 0]}>
        <Label position={[0, 0, 0]} size={0.16} color="#334155">{`gradient step ${k * 100}: error ${(h.err * 100).toFixed(1)}%`}</Label>
        <Label position={[0, -0.4, 0]} size={0.15} color="#c2410c">{`trainable: ${2 * N * rank} numbers instead of ${N * N}`}</Label>
      </group>
    </group>
  );
}
export function IdeaMovie() {
  const [r, setR] = useState(2);
  return (
    <Movie3D key={r} duration={6} camera={[0, 0, 9.6]} caption={() => 'LoRA keeps W frozen and learns a low-rank update B·A (B starts at zero, so training starts from the original model)'}
      controls={<div className="lsn-pills" role="group" aria-label="Rank">{[1, 2, 4].map((v) => <button key={v} type="button" aria-pressed={r === v} onClick={() => setR(v)}>{`rank ${v}`}</button>)}</div>}>
      <IdeaScene rank={r} />
    </Movie3D>
  );
}

/* ---------- 2. rank vs error ---------- */
export const RANK_ERR = [1, 2, 4].map((r) => ({ r, err: fitLora(r).at(-1)!.err }));
function RankScene() {
  return (
    <group>
      {RANK_ERR.map((x, i) => {
        const h = Math.max(0.03, x.err * 3.6);
        return (
          <group key={x.r} position={[-2.5 + i * 2.5, -1.4, 0]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.9, h, 0.3]} /><meshStandardMaterial color={x.err > 0.1 ? '#f87171' : '#4ade80'} /></mesh>
            <Label position={[0, h + 0.25, 0]} size={0.16} color="#0f172a">{`${(x.err * 100).toFixed(1)}%`}</Label>
            <Label position={[0, -0.3, 0]} size={0.15} color="#334155">{`rank ${x.r}`}</Label>
            <Label position={[0, -0.62, 0]} size={0.12} color="#475569">{`${2 * N * x.r} params`}</Label>
          </group>
        );
      })}
      <Label position={[0, 2.3, 0]} size={0.16} color="#334155">the needed update here has 2 strong directions:</Label>
      <Label position={[0, 1.95, 0]} size={0.14} color="#475569">rank 1 misses one of them; rank 2 captures it; rank 4 adds almost nothing</Label>
    </group>
  );
}
export function RankMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0, 9.6]} caption={() => 'Relative error ‖BA − ΔW‖ / ‖ΔW‖ after 3,000 real gradient steps'}>
      <RankScene />
    </Movie3D>
  );
}

/* ---------- 3. real model sizes ---------- */
export const D = 4096, LAYERS = 32;
export const loraParams = (r: number, mats: number) => LAYERS * mats * 2 * D * r;
function SizeScene({ r }: { r: number }) {
  const full = 6.74e9, lp = loraParams(r, 2);
  const W = 8;
  const w = Math.max(0.02, (lp / full) * W * 50);
  return (
    <group>
      <group position={[-4, 0.8, 0]}>
        <mesh position={[W / 2, 0, 0]}><boxGeometry args={[W, 0.5, 0.2]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
        <Label position={[W / 2, 0.5, 0]} size={0.15} color="#334155">Llama-2-7B: 6.74 B parameters (frozen)</Label>
      </group>
      <group position={[-4, -0.4, 0]}>
        <mesh position={[w / 2, 0, 0]}><boxGeometry args={[w, 0.5, 0.2]} /><meshStandardMaterial color="#f97316" /></mesh>
        <Label position={[w + 0.15, 0, 0]} size={0.15} color="#c2410c" anchorX="left">{`LoRA r=${r} on W_q, W_v: ${lp.toLocaleString('en-US')} (${((lp / full) * 100).toFixed(2)}%)  — bar drawn 50× larger`}</Label>
      </group>
      <Label position={[0, -1.4, 0]} size={0.14} color="#475569">{`per layer and matrix: B (4096×${r}) + A (${r}×4096) = ${(2 * D * r).toLocaleString('en-US')} vs 16,777,216 for the full matrix`}</Label>
      <Label position={[0, -1.85, 0]} size={0.14} color="#475569">gradients + Adam state only for these: the adapter file is a few MB to tens of MB</Label>
    </group>
  );
}
export function SizeMovie() {
  const [r, setR] = useState(16);
  return (
    <Movie3D key={r} duration={1} camera={[0, 0, 9.6]} caption={() => '32 layers × 2 matrices (query and value) × (B + A)'}
      controls={<div className="lsn-pills" role="group" aria-label="Rank">{[4, 8, 16, 64].map((v) => <button key={v} type="button" aria-pressed={r === v} onClick={() => setR(v)}>{`r=${v}`}</button>)}</div>}>
      <SizeScene r={r} />
    </Movie3D>
  );
}

/* ---------- 4. merge ---------- */
function MergeScene() {
  const t = useSceneTime();
  const a = seg(t, 0.5, 2.5);
  const fit = useMemo(() => fitLora(2).at(-1)!, []);
  const M = W0.map((row, i) => row.map((v, j) => v + a * fit.P[i][j]));
  return (
    <group>
      <Grid m={W0} pos={[-3.4, 0.2, 0]} title="W (frozen)" grey />
      <Label position={[-1.9, 0.2, 0]} size={0.3} color="#334155">+</Label>
      <Grid m={fit.P} pos={[-0.4, 0.2, 0]} title="B·A" />
      <Label position={[1.1, 0.2, 0]} size={0.3} color="#334155">=</Label>
      <Grid m={M} pos={[2.8, 0.2, 0]} title={a < 1 ? 'merging…' : 'W′ (one ordinary matrix)'} grey={false} />
      <Label position={[0, -1.6, 0]} size={0.15} color="#334155">after training, add B·A into W once: inference costs exactly the same as the base model</Label>
      <Label position={[0, -2.0, 0]} size={0.13} color="#475569">{`or keep adapters separate and swap them per customer/task on one shared base (e.g. W′[0][0] = ${f3(W0[0][0])} + (${f3(fit.P[0][0])}))`}</Label>
    </group>
  );
}
export function MergeMovie() {
  return (
    <Movie3D duration={3.5} camera={[0, 0, 9.6]} caption={() => 'Merge: W′ = W + (α/r)·B·A'}>
      <MergeScene />
    </Movie3D>
  );
}
