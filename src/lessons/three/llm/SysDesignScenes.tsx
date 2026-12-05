/**
 * System design for an enterprise knowledge assistant (50,000 employees). Every capacity number
 * (QPS, tokens/s, concurrency, GPUs, index size, latency budget) is computed here from stated assumptions.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const C = { ing: '#fde68a', ingInk: '#92400e', idx: '#bfdbfe', idxInk: '#1d4ed8', ret: '#a7f3d0', retInk: '#065f46', gen: '#ddd6fe', genInk: '#6d28d9', grd: '#fecaca', grdInk: '#b91c1c', obs: '#e2e8f0', ink: '#0f172a', soft: '#475569' };
const Block = ({ pos, w, h, color }: { pos: Vec3; w: number; h: number; color: string }) => (
  <RoundedBox position={pos} args={[Math.max(0.02, w), Math.max(0.02, h), 0.12]} radius={Math.min(0.05, w / 2.2, h / 2.2)}><meshStandardMaterial color={color} /></RoundedBox>
);

/* ---------- assumptions ---------- */
export const A = {
  employees: 50000, dailyActive: 0.4, workHours: 8, peakFactor: 2,
  sysTok: 500, chunkTok: 500, questionTok: 100, historyTok: 400, outTok: 350,
  docs: 2_000_000, chunksPerDoc: 5, dims: 1024, headroom: 1.3,
};
/** per-GPU throughput assumptions (H100-class) for a dense model at acceptable latency */
export const MODEL_OPTS = {
  '8B': { prefill: 20000, decode: 2500, tpot: 0.03, ttft: 0.35 },
  '70B': { prefill: 2500, decode: 350, tpot: 0.05, ttft: 0.9 },
};
export type Opt = { queriesPerUser: number; model: keyof typeof MODEL_OPTS; topK: number; rerank: boolean };
export const BASE: Opt = { queriesPerUser: 8, model: '8B', topK: 6, rerank: true };
export const STAGE_MS = { embed: 20, search: 30, rerank: 150, guard: 40 };

export function capacity(o: Opt) {
  const m = MODEL_OPTS[o.model];
  const users = A.employees * A.dailyActive;
  const perDay = users * o.queriesPerUser;
  const avgQps = perDay / (A.workHours * 3600);
  const peakQps = avgQps * A.peakFactor;
  const inTok = A.sysTok + o.topK * A.chunkTok + A.questionTok + A.historyTok;
  const prefillTokS = peakQps * inTok, decodeTokS = peakQps * A.outTok;
  const gpuBusy = prefillTokS / m.prefill + decodeTokS / m.decode;
  const gpus = Math.ceil(gpuBusy * A.headroom);
  const latS = (STAGE_MS.embed + STAGE_MS.search + (o.rerank ? STAGE_MS.rerank : 0) + STAGE_MS.guard) / 1000 + m.ttft + A.outTok * m.tpot;
  const ttftS = (STAGE_MS.embed + STAGE_MS.search + (o.rerank ? STAGE_MS.rerank : 0)) / 1000 + m.ttft;
  const concurrent = peakQps * latS; // Little's law: L = λ × W
  return { users, perDay, avgQps, peakQps, inTok, prefillTokS, decodeTokS, gpuBusy, gpus, latS, ttftS, concurrent };
}
export function indexSize() {
  const chunks = A.docs * A.chunksPerDoc;
  return { chunks, fp32GB: (chunks * A.dims * 4) / 1e9, int8GB: (chunks * A.dims) / 1e9 };
}

/* ---------- 1. architecture with one request flowing through it ---------- */
const STAGES: { k: string; pos: Vec3; col: string; ink: string; sub: string }[] = [
  { k: 'ingest', pos: [-3.6, 1.4, 0], col: C.ing, ink: C.ingInk, sub: 'connectors, ACLs, chunk' },
  { k: 'index', pos: [-1.2, 1.4, 0], col: C.idx, ink: C.idxInk, sub: 'embeddings + BM25' },
  { k: 'retrieve', pos: [-3.6, -0.2, 0], col: C.ret, ink: C.retInk, sub: `hybrid + rerank, ${STAGE_MS.embed + STAGE_MS.search + STAGE_MS.rerank} ms` },
  { k: 'generate', pos: [-0.6, -0.2, 0], col: C.gen, ink: C.genInk, sub: 'LLM with citations' },
  { k: 'guard', pos: [2.4, -0.2, 0], col: C.grd, ink: C.grdInk, sub: `PII, permissions, ${STAGE_MS.guard} ms` },
  { k: 'observe', pos: [2.0, 1.4, 0], col: C.obs, ink: C.ink, sub: 'traces, evals, cost' },
];
function ArchScene() {
  const t = useSceneTime();
  const base = capacity(BASE);
  const path: Vec3[] = [[-4.6, -1.3, 0], STAGES[2].pos, STAGES[3].pos, STAGES[4].pos, [4.4, -1.3, 0]];
  const p = seg(t, 1.5, 5);
  const segN = path.length - 1;
  const k = Math.min(segN - 1, Math.floor(p * segN));
  const f = ease(p * segN - k);
  const dot: Vec3 = [lerp(path[k][0], path[k + 1][0], f), lerp(path[k][1], path[k + 1][1], f), 0.3];
  return (
    <group>
      {STAGES.map((s, i) => (
        <group key={s.k} position={s.pos} scale={seg(t, i * 0.2, 0.4 + i * 0.2)}>
          <Block pos={[0, 0, 0]} w={2.2} h={0.75} color={s.col} />
          <Label position={[0, 0.14, 0.1]} size={0.15} color={s.ink}>{s.k}</Label>
          <Label position={[0, -0.15, 0.1]} size={0.11} color={C.soft}>{s.sub}</Label>
        </group>
      ))}
      <Line points={[STAGES[0].pos, STAGES[1].pos]} color="#cbd5e1" lineWidth={2} />
      <Line points={[[-1.2, 1.0, 0], [-3.0, 0.2, 0]]} color="#cbd5e1" lineWidth={2} dashed dashSize={0.1} gapSize={0.06} />
      <Line points={path} color="#94a3b8" lineWidth={2} />
      {t > 1.5 && <mesh position={dot}><sphereGeometry args={[0.12, 16, 16]} /><meshStandardMaterial color="#6d28d9" /></mesh>}
      <Label position={[-4.6, -1.6, 0]} size={0.12} color={C.ink} anchorX="left">question</Label>
      <Label position={[4.6, -1.6, 0]} size={0.12} color={C.ink} anchorX="right">answer + sources</Label>
      <Label position={[0, -2.2, 0]} size={0.14} color={C.ink}>{`latency budget: first token ≈ ${base.ttftS.toFixed(2)} s, full answer ≈ ${base.latS.toFixed(1)} s (streamed)`}</Label>
    </group>
  );
}
export const ArchMovie = () => (
  <Movie3D duration={5.4} camera={[0, 0.2, 9.6]} caption={(t) => (t < 1.5 ? 'Offline: ingest documents with their permissions and index them' : 'Online: retrieve, generate with citations, guard, and observe every step')}>
    <ArchScene />
  </Movie3D>
);

/* ---------- 2. capacity estimate, worked through ---------- */
function CapScene({ q }: { q: number }) {
  const t = useSceneTime();
  const c = capacity({ ...BASE, queriesPerUser: q });
  const rows = [
    `${A.employees.toLocaleString()} employees × ${A.dailyActive * 100}% active = ${c.users.toLocaleString()} users a day`,
    `× ${q} questions = ${c.perDay.toLocaleString()} questions a day`,
    `÷ ${A.workHours} working hours = ${c.avgQps.toFixed(1)} QPS average, × ${A.peakFactor} peak = ${c.peakQps.toFixed(1)} QPS`,
    `input ${c.inTok.toLocaleString()} tokens (system + ${BASE.topK} chunks + question + history), output ${A.outTok}`,
    `peak: ${Math.round(c.prefillTokS).toLocaleString()} prompt tok/s + ${Math.round(c.decodeTokS).toLocaleString()} generated tok/s`,
    `GPU time: ${Math.round(c.prefillTokS).toLocaleString()} ÷ ${MODEL_OPTS[BASE.model].prefill.toLocaleString()} + ${Math.round(c.decodeTokS).toLocaleString()} ÷ ${MODEL_OPTS[BASE.model].decode.toLocaleString()} = ${c.gpuBusy.toFixed(2)} GPUs busy`,
    `× ${A.headroom} headroom → ${c.gpus} GPUs (8B model) · ${Math.round(c.concurrent)} answers streaming at once`,
  ];
  return (
    <group>
      {rows.map((r, i) => (
        <group key={'c' + i} position={[0, 1.85 - i * 0.6, 0]} scale={seg(t, 0.2 + i * 0.45, 0.5 + i * 0.45)}>
          <Block pos={[0, 0, -0.05]} w={9.2} h={0.46} color={i === rows.length - 1 ? C.gen : i % 2 ? '#f8fafc' : '#f1f5f9'} />
          <Label position={[-4.45, 0, 0.05]} size={0.13} color={i === rows.length - 1 ? C.genInk : C.ink} anchorX="left">{`${i + 1}. ${r}`}</Label>
        </group>
      ))}
    </group>
  );
}
export function CapMovie() {
  const [q, setQ] = useState(8);
  return (
    <Movie3D key={q} duration={3.6} camera={[0, 0.2, 9.6]} caption={() => 'Back-of-envelope capacity: users → QPS → tokens per second → GPUs'}
      controls={<div className="lsn-pills" role="group" aria-label="Questions per user">{[4, 8, 16].map((v) => <button key={v} type="button" aria-pressed={q === v} onClick={() => setQ(v)}>{`${v} questions/user/day`}</button>)}</div>}>
      <CapScene q={q} />
    </Movie3D>
  );
}

/* ---------- 3. trade-off toggles ---------- */
export const VARIANTS: { name: string; o: Opt; quality: string }[] = [
  { name: 'baseline', o: BASE, quality: 'reference' },
  { name: 'drop reranker', o: { ...BASE, rerank: false }, quality: 'usually lower precision of top chunks' },
  { name: 'top-k 3', o: { ...BASE, topK: 3 }, quality: 'risk: answer chunk not retrieved' },
  { name: '70B model', o: { ...BASE, model: '70B' }, quality: 'usually better reasoning' },
];
function TradeScene({ v }: { v: number }) {
  const t = useSceneTime();
  const all = VARIANTS.map((x) => capacity(x.o));
  const maxG = Math.max(...all.map((c) => c.gpus)), maxL = Math.max(...all.map((c) => c.latS));
  const g = ease(seg(t, 0.2, 1.4));
  return (
    <group>
      <Label position={[-2.3, 2.0, 0]} size={0.15} color={C.ink}>GPUs at peak</Label>
      <Label position={[2.3, 2.0, 0]} size={0.15} color={C.ink}>seconds per full answer</Label>
      {VARIANTS.map((x, i) => {
        const c = all[i];
        const y = 1.4 - i * 0.85;
        const on = i === v;
        const gw = (c.gpus / maxG) * 3.2 * g, lw = (c.latS / maxL) * 3.2 * g;
        return (
          <group key={x.name}>
            <Label position={[-4.6, y + 0.27, 0]} size={0.13} color={on ? C.genInk : C.soft} anchorX="left">{x.name}</Label>
            <Block pos={[-3.9 + gw / 2, y, 0]} w={gw} h={0.3} color={on ? C.gen : C.obs} />
            <Label position={[-3.8 + gw, y, 0.1]} size={0.12} color={C.ink} anchorX="left">{String(c.gpus)}</Label>
            <Block pos={[0.9 + lw / 2, y, 0]} w={lw} h={0.3} color={on ? C.ret : C.obs} />
            <Label position={[1.0 + lw, y, 0.1]} size={0.12} color={C.ink} anchorX="left">{c.latS.toFixed(1)}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.15, 0]} size={0.14} color={C.genInk}>{`${VARIANTS[v].name}: quality effect: ${VARIANTS[v].quality}`}</Label>
      <Label position={[0, -2.48, 0]} size={0.12} color={C.soft}>quality is not computed here: measure it with your eval set before choosing</Label>
    </group>
  );
}
export function TradeMovie() {
  const [v, setV] = useState(0);
  return (
    <Movie3D key={v} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Every design choice moves cost, latency and quality together'}
      controls={<div className="lsn-pills" role="group" aria-label="Variant">{VARIANTS.map((x, i) => <button key={x.name} type="button" aria-pressed={v === i} onClick={() => setV(i)}>{x.name}</button>)}</div>}>
      <TradeScene v={v} />
    </Movie3D>
  );
}
