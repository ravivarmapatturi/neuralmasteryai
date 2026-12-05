/**
 * Tracing one agent run that gave a wrong answer, then many runs on a dashboard. Span durations,
 * token sums, costs and percentiles are computed here (prices are stated assumptions).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const C = { llm: '#ddd6fe', llmInk: '#6d28d9', tool: '#bfdbfe', toolInk: '#1d4ed8', ret: '#fde68a', retInk: '#92400e', guard: '#bbf7d0', guardInk: '#166534', bad: '#fecaca', badInk: '#b91c1c', root: '#e2e8f0', ink: '#0f172a', soft: '#475569' };
const Block = ({ pos, w, h, color }: { pos: Vec3; w: number; h: number; color: string }) => (
  <RoundedBox position={pos} args={[Math.max(0.02, w), Math.max(0.02, h), 0.1]} radius={Math.min(0.04, w / 2.2, h / 2.2)}><meshStandardMaterial color={color} /></RoundedBox>
);

/* ---------- one trace ---------- */
export const PRICE = { inPerM: 3, outPerM: 15 }; // assumed $ per million tokens
export type Span = { id: string; parent?: string; name: string; kind: 'root' | 'llm' | 'tool' | 'ret' | 'guard'; start: number; end?: number; inTok?: number; outTok?: number; note?: string; bad?: boolean };
export const LEAVES: Span[] = [
  { id: 'root', name: 'agent.run "what is the refund window?"', kind: 'root', start: 0 },
  { id: 'plan', parent: 'root', name: 'chat plan (llm)', kind: 'llm', start: 0, end: 1.18, inTok: 900, outTok: 60, note: 'decides to call search_docs("refund window")' },
  { id: 'tool', parent: 'root', name: 'execute_tool search_docs', kind: 'tool', start: 1.18 },
  { id: 'emb', parent: 'tool', name: 'embed query', kind: 'ret', start: 1.2, end: 1.26 },
  { id: 'vs', parent: 'tool', name: 'vector search top-3', kind: 'ret', start: 1.26, end: 1.52, note: 'top hit: "Refund policy (2022): 14 days" — stale, the 2024 policy says 30', bad: true },
  { id: 'ans', parent: 'root', name: 'chat answer (llm)', kind: 'llm', start: 1.55, end: 4.31, inTok: 2400, outTok: 180, note: 'answers "14 days" faithfully from the stale doc' },
  { id: 'grd', parent: 'root', name: 'output guard', kind: 'guard', start: 4.31, end: 4.38 },
];
/** a parent span ends when its last child ends; tokens and cost roll up from children */
export function buildTrace() {
  const spans = LEAVES.map((s) => ({ ...s }));
  const kids = (id: string) => spans.filter((s) => s.parent === id);
  const fill = (s: Span): Span => {
    const ch = kids(s.id).map(fill);
    if (ch.length) {
      s.end = Math.max(...ch.map((c) => c.end!));
      s.inTok = ch.reduce((a, c) => a + (c.inTok ?? 0), 0);
      s.outTok = ch.reduce((a, c) => a + (c.outTok ?? 0), 0);
    }
    return s;
  };
  fill(spans[0]);
  const depth = (s: Span): number => (s.parent ? 1 + depth(spans.find((p) => p.id === s.parent)!) : 0);
  return spans.map((s) => ({ ...s, dur: s.end! - s.start, depth: depth(s), cost: ((s.inTok ?? 0) * PRICE.inPerM + (s.outTok ?? 0) * PRICE.outPerM) / 1e6 }));
}
export const TRACE = buildTrace();
export const ROOT = TRACE[0];
export const slowest = () => [...TRACE.slice(1)].filter((s) => !TRACE.some((c) => c.parent === s.id)).sort((a, b) => b.dur - a.dur)[0];

const KCOL = { root: [C.root, C.ink], llm: [C.llm, C.llmInk], tool: [C.tool, C.toolInk], ret: [C.ret, C.retInk], guard: [C.guard, C.guardInk] } as const;
function TraceScene({ inspect }: { inspect: boolean }) {
  const t = useSceneTime();
  const X = (s: number) => -1.0 + (s / ROOT.end!) * 5.4;
  const shown = Math.round(seg(t, 0.2, 2.2) * TRACE.length);
  const bad = TRACE.find((s) => s.bad)!;
  return (
    <group>
      <Label position={[-4.6, 2.05, 0]} size={0.13} color={C.soft} anchorX="left">span (indent = child of)</Label>
      {[0, 1, 2, 3, 4].map((s) => <Label key={'ax' + s} position={[X(s), 2.05, 0]} size={0.12} color={C.soft}>{`${s}s`}</Label>)}
      {TRACE.slice(0, shown).map((s, i) => {
        const y = 1.65 - i * 0.42;
        const [fill, ink] = s.bad && inspect ? [C.bad, C.badInk] : KCOL[s.kind];
        const w = (s.dur / ROOT.end!) * 5.4;
        return (
          <group key={s.id}>
            <Label position={[-4.6 + s.depth * 0.25, y, 0]} size={0.12} color={ink} anchorX="left">{s.name.length > 28 ? s.name.slice(0, 26) + '…' : s.name}</Label>
            <Block pos={[X(s.start) + w / 2, y, 0]} w={w} h={0.3} color={fill} />
            <Label position={[X(s.end!) + 0.08, y, 0]} size={0.11} color={C.soft} anchorX="left">{`${s.dur.toFixed(2)}s${s.inTok ? ` · ${s.inTok + (s.outTok ?? 0)} tok` : ''}`}</Label>
          </group>
        );
      })}
      {inspect && t > 2.4 && (
        <group position={[0, -1.75, 0]}>
          <Block pos={[0, 0, -0.05]} w={9.2} h={0.95} color="#fff1f2" />
          <Label position={[-4.4, 0.22, 0.05]} size={0.13} color={C.badInk} anchorX="left">{`failing span: ${bad.name}`}</Label>
          <Label position={[-4.4, -0.15, 0.05]} size={0.12} color={C.ink} anchorX="left">{bad.note!}</Label>
        </group>
      )}
      {!inspect && t > 2.4 && (
        <Label position={[0, -1.75, 0]} size={0.14} color={C.ink}>{`run total ${ROOT.dur.toFixed(2)} s · ${ROOT.inTok! + ROOT.outTok!} tokens · $${ROOT.cost.toFixed(4)} · slowest span: ${slowest().name}`}</Label>
      )}
      <Line points={[[X(0), -1.1, 0], [X(ROOT.end!), -1.1, 0]]} color="#cbd5e1" lineWidth={1.5} />
    </group>
  );
}
export function TraceMovie({ start = false }: { start?: boolean }) {
  const [ins, setIns] = useState(start);
  return (
    <Movie3D key={String(ins)} duration={3} camera={[0, 0.2, 9.6]} caption={() => (ins ? 'The answer was faithful; the retrieval span returned a stale document' : 'A trace is a tree of timed spans: every LLM call, tool and retrieval in one run')}
      controls={<div className="lsn-pills" role="group" aria-label="View"><button type="button" aria-pressed={!ins} onClick={() => setIns(false)}>Whole trace</button><button type="button" aria-pressed={ins} onClick={() => setIns(true)}>Find the bad span</button></div>}>
      <TraceScene inspect={ins} />
    </Movie3D>
  );
}

/* ---------- dashboards over many traces ---------- */
function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const N_TRACES = 200;
/** run latency ≈ 4.4 s × lognormal noise; 8% of runs retry the tool, adding ~3 s */
export function traces(seed = 7) {
  const r = mulberry32(seed);
  return Array.from({ length: N_TRACES }, () => {
    const g = Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
    const retry = r() < 0.08;
    return { lat: 4.4 * Math.exp(0.25 * g) + (retry ? 3 : 0), retry };
  });
}
export const percentile = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.ceil(p * s.length) - 1]; };
export const TR = traces();
export const LAT = TR.map((x) => x.lat);
export const P50 = percentile(LAT, 0.5), P95 = percentile(LAT, 0.95), P99 = percentile(LAT, 0.99);
export const MEAN = LAT.reduce((a, b) => a + b, 0) / LAT.length;
export const RETRY_N = TR.filter((x) => x.retry).length;
export const BINS = Array.from({ length: 9 }, (_, i) => ({ lo: 2 + i, n: LAT.filter((l) => (i === 0 || l >= 2 + i) && (i === 8 || l < 3 + i)).length }));

function DashScene() {
  const t = useSceneTime();
  const max = Math.max(...BINS.map((b) => b.n));
  const X = (v: number) => -4 + ((v - 2) / 9) * 8;
  const g = seg(t, 0.2, 1.6);
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.15} color={C.ink}>{`${N_TRACES} runs: end-to-end latency histogram`}</Label>
      {BINS.map((b) => {
        const h = (b.n / max) * 3 * g;
        return (
          <group key={'b' + b.lo}>
            <Block pos={[X(b.lo + 0.5), -1.4 + h / 2, 0]} w={0.6} h={h} color={b.lo >= 7 ? C.bad : C.tool} />
            {b.n > 0 && <Label position={[X(b.lo + 0.5), -1.25 + h, 0.1]} size={0.11} color={C.soft}>{String(b.n)}</Label>}
            <Label position={[X(b.lo), -1.6, 0]} size={0.11} color={C.soft}>{b.lo === 2 ? '' : `${b.lo}`}</Label>
          </group>
        );
      })}
      {[['p50', P50, C.guardInk], ['p95', P95, C.retInk], ['p99', P99, C.badInk]].map(([n, v, col], i) => (
        t > 1.8 ? (
          <group key={n as string}>
            <Line points={[[X(v as number), -1.4, 0.1], [X(v as number), 1.5 - i * 0.05, 0.1]]} color={col as string} lineWidth={2.5} dashed dashSize={0.1} gapSize={0.06} />
            <Label position={[X(v as number), 1.65 - i * 0.3 + 0.0, 0.1]} size={0.13} color={col as string} anchorX="left">{`  ${n} ${(v as number).toFixed(2)} s`}</Label>
          </group>
        ) : null
      ))}
      <Label position={[0, -2.0, 0]} size={0.13} color={C.soft}>seconds</Label>
      <Label position={[0, -2.38, 0]} size={0.14} color={C.ink}>{`mean ${MEAN.toFixed(2)} s · ${RETRY_N} runs retried a tool (red tail)`}</Label>
    </group>
  );
}
export const DashMovie = () => (
  <Movie3D duration={2.6} camera={[0, 0.2, 9.6]} caption={(t) => (t < 1.8 ? 'Aggregate many traces into a latency distribution' : 'Percentiles show the tail that the average hides')}>
    <DashScene />
  </Movie3D>
);
