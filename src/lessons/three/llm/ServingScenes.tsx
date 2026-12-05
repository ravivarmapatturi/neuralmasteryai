/**
 * Serving a 7B model (Llama-2-7B shapes) to many users on one GPU. KV-cache sizes, batching
 * schedules and paging waste are all computed by the functions in this file.
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const C = { w: '#c7d2fe', wInk: '#3730a3', kv: '#bbf7d0', kvInk: '#166534', free: '#e2e8f0', waste: '#fecaca', wasteInk: '#b91c1c', ink: '#0f172a', soft: '#475569', idle: '#f1f5f9' };
export const REQ_COLORS = ['#bfdbfe', '#fde68a', '#fbcfe8', '#ddd6fe', '#a7f3d0', '#fed7aa', '#c7d2fe', '#fecdd3'];
const Block = ({ pos, w, h, color }: { pos: Vec3; w: number; h: number; color: string }) => (
  <RoundedBox position={pos} args={[Math.max(0.02, w), Math.max(0.02, h), 0.1]} radius={Math.min(0.04, w / 2.2, h / 2.2)}><meshStandardMaterial color={color} /></RoundedBox>
);

/* ---------- 1. memory sizing for Llama-2-7B ---------- */
export const MODEL = { name: 'Llama-2-7B', params: 6.74e9, layers: 32, kvHeads: 32, dHead: 128, bytes: 2 };
/** K and V, per layer, per KV head, per head dimension, in fp16 */
export const kvBytesPerToken = (m = MODEL) => 2 * m.layers * m.kvHeads * m.dHead * m.bytes;
export const weightBytes = (m = MODEL) => m.params * m.bytes;
export const GPUS = [24, 40, 80];
export const USABLE = 0.9; // engines reserve ~10% for activations and fragmentation (vLLM default gpu_memory_utilization = 0.9)
export function sizing(gpuGB: number, ctx: number) {
  const usable = gpuGB * 1e9 * USABLE;
  const kvFree = Math.max(0, usable - weightBytes());
  const tokens = Math.floor(kvFree / kvBytesPerToken());
  return { usable, kvFree, tokens, fullSeqs: Math.floor(tokens / ctx), perSeqGB: (ctx * kvBytesPerToken()) / 1e9 };
}
export const GB = (b: number) => (b / 1e9).toFixed(1);

function MemoryScene({ gpu, ctx }: { gpu: number; ctx: number }) {
  const t = useSceneTime();
  const s = sizing(gpu, ctx);
  const W = 9 / 80; // 80 GB = 9 units
  const wW = (weightBytes() / 1e9) * W, kvW = (s.kvFree / 1e9) * W * seg(t, 0.3, 1.5), resW = gpu * (1 - USABLE) * W;
  const x0 = -4.5;
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.15} color={C.ink}>{`KV cache per token = 2 × ${MODEL.layers} layers × ${MODEL.kvHeads} heads × ${MODEL.dHead} dims × ${MODEL.bytes} bytes = ${(kvBytesPerToken() / 1024).toFixed(0)} KB`}</Label>
      <Block pos={[x0 + (gpu * W) / 2, 1.1, -0.05]} w={gpu * W} h={0.75} color={C.idle} />
      <Block pos={[x0 + wW / 2, 1.1, 0]} w={wW} h={0.6} color={C.w} />
      <Label position={[x0 + wW / 2, 1.1, 0.1]} size={0.12} color={C.wInk}>{`weights ${GB(weightBytes())} GB`}</Label>
      {kvW > 0.05 && <Block pos={[x0 + wW + kvW / 2, 1.1, 0]} w={kvW} h={0.6} color={C.kv} />}
      {kvW > 1.2 && <Label position={[x0 + wW + kvW / 2, 1.1, 0.1]} size={0.12} color={C.kvInk}>{`KV cache ${GB(s.kvFree)} GB`}</Label>}
      <Block pos={[x0 + gpu * W - resW / 2, 1.1, 0]} w={resW} h={0.6} color={C.free} />
      <Label position={[x0, 0.5, 0]} size={0.12} color={C.soft} anchorX="left">{`${gpu} GB GPU · ${Math.round(USABLE * 100)}% usable · grey = reserved`}</Label>
      <group position={[0, -0.5, 0]}>
        <Label position={[-4.4, 0.3, 0]} size={0.15} color={C.ink} anchorX="left">{`tokens of KV cache that fit: ${s.tokens.toLocaleString()}`}</Label>
        <Label position={[-4.4, -0.1, 0]} size={0.15} color={C.ink} anchorX="left">{`one ${ctx.toLocaleString()}-token conversation needs ${s.perSeqGB.toFixed(2)} GB`}</Label>
        <Label position={[-4.4, -0.5, 0]} size={0.15} color={s.fullSeqs >= 50 ? C.kvInk : C.wasteInk} anchorX="left">{`full-length conversations at once: ${s.fullSeqs}${s.fullSeqs >= 50 ? ' (50 users fit)' : ' (50 users do not all fit at full length)'}`}</Label>
      </group>
    </group>
  );
}
export function MemoryMovie() {
  const [g, setG] = useState(2);
  const [c, setC] = useState(4096);
  return (
    <Movie3D key={`${g}-${c}`} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Weights are fixed; everything left over holds the KV cache, and that sets how many users fit'}
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="GPU memory">{GPUS.map((v, i) => <button key={v} type="button" aria-pressed={g === i} onClick={() => setG(i)}>{`${v} GB GPU`}</button>)}</div>
          <div className="lsn-pills" role="group" aria-label="Context length">{[1024, 4096].map((v) => <button key={v} type="button" aria-pressed={c === v} onClick={() => setC(v)}>{`${v} tokens`}</button>)}</div>
        </div>
      }>
      <MemoryScene gpu={GPUS[g]} ctx={c} />
    </Movie3D>
  );
}

/* ---------- 2. static vs continuous batching ---------- */
export const OUT_LENS = [12, 40, 8, 25, 30, 6, 18, 35, 10, 22, 14, 28];
export const SLOTS = 4;
export type Run = { req: number; slot: number; start: number; end: number };
export function schedule(mode: 'static' | 'continuous') {
  const runs: Run[] = [];
  if (mode === 'static') {
    let t = 0;
    for (let b = 0; b < OUT_LENS.length; b += SLOTS) {
      const batch = OUT_LENS.slice(b, b + SLOTS);
      batch.forEach((len, k) => runs.push({ req: b + k, slot: k, start: t, end: t + len }));
      t += Math.max(...batch);
    }
  } else {
    const free = Array(SLOTS).fill(0);
    OUT_LENS.forEach((len, i) => {
      const slot = free.indexOf(Math.min(...free));
      runs.push({ req: i, slot, start: free[slot], end: free[slot] + len });
      free[slot] += len;
    });
  }
  const steps = Math.max(...runs.map((r) => r.end));
  const tokens = OUT_LENS.reduce((a, b) => a + b, 0);
  return { runs, steps, tokens, util: tokens / (steps * SLOTS), meanFinish: runs.reduce((s, r) => s + r.end, 0) / runs.length };
}
function BatchScene({ mode }: { mode: 'static' | 'continuous' }) {
  const t = useSceneTime();
  const s = schedule(mode), st = schedule('static');
  const X = (step: number) => -3.6 + (step / st.steps) * 8.0;
  const now = seg(t, 0.2, 4.2) * st.steps;
  return (
    <group>
      {Array.from({ length: SLOTS }, (_, k) => (
        <group key={'slot' + k}>
          <Label position={[-3.75, 1.4 - k * 0.7, 0]} size={0.13} color={C.soft} anchorX="right">{`slot ${k + 1}`}</Label>
          <Block pos={[X(st.steps / 2), 1.4 - k * 0.7, -0.05]} w={8.0} h={0.5} color={C.idle} />
        </group>
      ))}
      {s.runs.map((r) => {
        const vis = Math.min(r.end, now) - r.start;
        if (vis <= 0) return null;
        const w = (vis / st.steps) * 8.0;
        return (
          <group key={'r' + r.req}>
            <Block pos={[X(r.start) + w / 2, 1.4 - r.slot * 0.7, 0]} w={w - 0.02} h={0.44} color={REQ_COLORS[r.req % REQ_COLORS.length]} />
            {w > 0.32 && <Label position={[X(r.start) + w / 2, 1.4 - r.slot * 0.7, 0.08]} size={0.11} color={C.ink}>{`R${r.req + 1}`}</Label>}
          </group>
        );
      })}
      <Label position={[0, -1.4, 0]} size={0.15} color={C.ink}>{`${OUT_LENS.length} requests, ${s.tokens} output tokens, ${SLOTS} slots`}</Label>
      <Label position={[0, -1.8, 0]} size={0.15} color={mode === 'static' ? C.wasteInk : C.kvInk}>{`finished after ${s.steps} decode steps · slots busy ${Math.round(s.util * 100)}% · mean finish step ${s.meanFinish.toFixed(1)}`}</Label>
      <Label position={[0, -2.2, 0]} size={0.13} color={C.soft}>{mode === 'static' ? 'grey gaps: a slot waits for the longest request in its batch' : 'a new request joins the moment a slot frees up'}</Label>
    </group>
  );
}
export function BatchMovie() {
  const [m, setM] = useState<'static' | 'continuous'>('static');
  return (
    <Movie3D key={m} duration={4.6} camera={[0, 0.2, 9.6]} caption={() => (m === 'static' ? 'Static batching: the whole batch waits for its slowest member' : 'Continuous batching: finished requests leave, new ones join every step')}
      controls={<div className="lsn-pills" role="group" aria-label="Batching"><button type="button" aria-pressed={m === 'static'} onClick={() => setM('static')}>Static batching</button><button type="button" aria-pressed={m === 'continuous'} onClick={() => setM('continuous')}>Continuous batching</button></div>}>
      <BatchScene mode={m} />
    </Movie3D>
  );
}

/* ---------- 3. PagedAttention: contiguous reservation vs blocks ---------- */
export const SEQ_LENS = [300, 1200, 90, 640, 2048, 410];
export const MAX_LEN = 2048, BLOCK = 16;
export function waste(mode: 'contiguous' | 'paged') {
  const used = SEQ_LENS.reduce((a, b) => a + b, 0);
  const reserved = mode === 'contiguous' ? SEQ_LENS.length * MAX_LEN : SEQ_LENS.reduce((s, l) => s + Math.ceil(l / BLOCK) * BLOCK, 0);
  return { used, reserved, wasted: reserved - used, frac: (reserved - used) / reserved };
}
export const SHARED_PREFIX = 1000, USERS = 50;
export const prefixSavedGB = () => ((USERS - 1) * SHARED_PREFIX * kvBytesPerToken()) / 1e9;
function PagedScene({ mode }: { mode: 'contiguous' | 'paged' }) {
  const t = useSceneTime();
  const w = waste(mode);
  const scale = 7.6 / MAX_LEN;
  return (
    <group>
      {SEQ_LENS.map((len, i) => {
        const y = 1.6 - i * 0.5;
        const res = mode === 'contiguous' ? MAX_LEN : Math.ceil(len / BLOCK) * BLOCK;
        const g = seg(t, 0.2 + i * 0.15, 1 + i * 0.15);
        return (
          <group key={'s' + i}>
            <Label position={[-3.65, y, 0]} size={0.12} color={C.soft} anchorX="right">{`req ${i + 1}`}</Label>
            <Block pos={[-3.5 + (res * scale) / 2, y, -0.03]} w={res * scale} h={0.36} color={C.waste} />
            <Block pos={[-3.5 + (len * scale * g) / 2, y, 0.02]} w={len * scale * g} h={0.36} color={C.kv} />
            <Label position={[-3.5 + res * scale + 0.1, y, 0]} size={0.12} color={C.ink} anchorX="left">{`${len}`}</Label>
          </group>
        );
      })}
      <Label position={[0, -1.6, 0]} size={0.15} color={C.ink}>{`tokens used ${w.used.toLocaleString()} · slots reserved ${w.reserved.toLocaleString()}`}</Label>
      <Label position={[0, -2.0, 0]} size={0.16} color={w.frac > 0.1 ? C.wasteInk : C.kvInk}>{`wasted ${w.wasted.toLocaleString()} token slots = ${(w.frac * 100).toFixed(1)}% of reserved memory`}</Label>
      <Label position={[0, -2.38, 0]} size={0.13} color={C.soft}>{mode === 'contiguous' ? `each request reserves room for ${MAX_LEN} tokens up front` : `memory handed out in ${BLOCK}-token blocks as the request grows`}</Label>
    </group>
  );
}
export function PagedMovie() {
  const [m, setM] = useState<'contiguous' | 'paged'>('contiguous');
  return (
    <Movie3D key={m} duration={2.2} camera={[0, 0.2, 9.6]} caption={() => (m === 'contiguous' ? 'Reserving the maximum length per request leaves most memory empty (red)' : 'PagedAttention: small blocks on demand, waste only in the last block')}
      controls={<div className="lsn-pills" role="group" aria-label="Allocation"><button type="button" aria-pressed={m === 'contiguous'} onClick={() => setM('contiguous')}>Contiguous</button><button type="button" aria-pressed={m === 'paged'} onClick={() => setM('paged')}>Paged blocks</button></div>}>
      <PagedScene mode={m} />
    </Movie3D>
  );
}
