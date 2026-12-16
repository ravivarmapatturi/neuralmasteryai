/**
 * Multi-agent systems on one world: a research task split into N sub-questions.
 * A single agent works through every sub-question in one growing context; an orchestrator fans out to N workers,
 * each with a fresh context, then merges their short reports. Tokens, latency, dollars and success are computed
 * from the stated toy assumptions below (not measured on a real model).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

/* LOGIC START */
export const A = {
  prompt: 2000,        // tokens of system prompt + task at the start of any agent
  perStep: 1500,       // tokens each tool result adds to the context
  steps: 4,            // tool steps needed per sub-question (search, read, read, note)
  report: 400,         // tokens of a worker's report handed to the orchestrator
  baseSec: 1.0,        // seconds per LLM call before reading input
  readPerK: 0.1,       // extra seconds per 1,000 input tokens
  toolSec: 1.5,        // seconds per tool call
  pStep0: 0.99,        // chance a step is done right in an empty context
  pDrop: 0.02,         // chance lost per 10,000 tokens of context (errors rise with long, cluttered context)
  handoff: 0.9,        // chance a dependent hand-off keeps the detail the next worker needs
  usdPerM: 3,          // example input price, $ per million tokens
};
const callSec = (inTok: number) => A.baseSec + (inTok / 1000) * A.readPerK;
const pStep = (ctx: number) => Math.max(0, A.pStep0 - A.pDrop * (ctx / 10000));

export interface Result { tokens: number; seconds: number; success: number; calls: number; usd: number; maxCtx: number }

/** one agent doing `steps` tool steps from a starting context; returns its own counters */
function agentRun(startCtx: number, steps: number) {
  let ctx = startCtx, tokens = 0, seconds = 0, success = 1, calls = 0;
  for (let s = 0; s < steps; s++) {
    tokens += ctx; seconds += callSec(ctx) + A.toolSec; success *= pStep(ctx); calls++;
    ctx += A.perStep;
  }
  tokens += ctx; seconds += callSec(ctx); calls++; // final call writes the answer / report
  return { tokens, seconds, success, calls, maxCtx: ctx };
}

export function single(n: number): Result {
  const r = agentRun(A.prompt, n * A.steps);
  return { ...r, usd: (r.tokens / 1e6) * A.usdPerM };
}

export function multi(n: number, dependent = false): Result {
  const plan = { tokens: A.prompt, seconds: callSec(A.prompt), calls: 1 };
  const workers = Array.from({ length: n }, (_, i) => agentRun(A.prompt + (dependent ? i * A.report : 0), A.steps));
  const mergeIn = A.prompt + n * A.report;
  const merge = { tokens: mergeIn, seconds: callSec(mergeIn), calls: 1, success: pStep(mergeIn) };
  const wSec = dependent ? workers.reduce((a, w) => a + w.seconds, 0) : Math.max(...workers.map((w) => w.seconds));
  const handoffs = dependent ? Math.pow(A.handoff, n - 1) : 1;
  const tokens = plan.tokens + workers.reduce((a, w) => a + w.tokens, 0) + merge.tokens;
  return {
    tokens, seconds: plan.seconds + wSec + merge.seconds,
    success: workers.reduce((a, w) => a * w.success, 1) * merge.success * handoffs,
    calls: plan.calls + workers.reduce((a, w) => a + w.calls, 0) + merge.calls,
    usd: (tokens / 1e6) * A.usdPerM, maxCtx: Math.max(mergeIn, ...workers.map((w) => w.maxCtx)),
  };
}
export const N0 = 4;
export const S4 = single(N0);
export const M4 = multi(N0);
export const D4 = multi(N0, true);
/* LOGIC END */

const C = { orch: '#6366f1', work: '#0ea5e9', single: '#f59e0b', ok: '#16a34a', bad: '#dc2626', ink: '#0f172a', soft: '#475569' };
const FILL: Record<string, string> = { '#6366f1': '#e0e7ff', '#0ea5e9': '#e0f2fe', '#f59e0b': '#fef3c7' };

function Node({ pos, w, h, color, title, sub }: { pos: Vec3; w: number; h: number; color: string; title: string; sub?: string }) {
  return (
    <group position={pos}>
      <RoundedBox args={[w, h, 0.16]} radius={0.06}><meshStandardMaterial color={FILL[color] ?? '#f1f5f9'} /></RoundedBox>
      <Label position={[0, sub ? 0.1 : 0, 0.12]} size={0.13} color={C.ink}>{title}</Label>
      {sub && <Label position={[0, -0.13, 0.12]} size={0.11} color={C.soft}>{sub}</Label>}
    </group>
  );
}
const fmt = (r: Result) => [`${(r.tokens / 1000).toFixed(0)}k tokens ($${r.usd.toFixed(2)})`, `${r.seconds.toFixed(0)} s`, `${(r.success * 100).toFixed(0)}% success`, `max context ${(r.maxCtx / 1000).toFixed(1)}k`];

/* ---------- 1. fan out vs one long context ---------- */
type Mode = 'single' | 'parallel' | 'dependent';
function FanScene({ n, mode }: { n: number; mode: Mode }) {
  const t = useSceneTime();
  const r = mode === 'single' ? single(n) : multi(n, mode === 'dependent');
  const orch: Vec3 = [-3.6, 0.6, 0], merge: Vec3 = [3.6, 0.6, 0];
  const ys = Array.from({ length: n }, (_, i) => (n === 1 ? 0.6 : 1.9 - (i * 2.6) / (n - 1)));
  const p = seg(t, 0.2, 2.6);
  return (
    <group>
      {mode === 'single' ? (
        <>
          <Node pos={[-3.6, 0.6, 0]} w={1.6} h={0.7} color={C.single} title="one agent" sub={`${n * A.steps} steps`} />
          {Array.from({ length: n * A.steps }, (_, i) => {
            const on = i < Math.round(p * n * A.steps);
            const w = 0.18 + i * (5.2 / (n * A.steps)) * 0.06;
            return <mesh key={`ctx-${i}`} position={[-2.3 + i * (6 / (n * A.steps)) + w / 2, 0.6, 0]}><boxGeometry args={[Math.max(0.05, 6 / (n * A.steps) - 0.04), 0.3 + (on ? i * (1.8 / (n * A.steps)) : 0), 0.2]} /><meshStandardMaterial color={on ? '#fcd34d' : '#f1f5f9'} /></mesh>;
          })}
          <Label position={[0.8, 2.0, 0]} size={0.13} color={C.soft}>bar height = context the next call must re-read</Label>
        </>
      ) : (
        <>
          <Node pos={orch} w={1.6} h={0.7} color={C.orch} title="orchestrator" sub="plan + split" />
          <Node pos={merge} w={1.6} h={0.7} color={C.orch} title="merge" sub={`${n} reports`} />
          {ys.map((y, i) => {
            const start = mode === 'dependent' ? i / n : 0, end = mode === 'dependent' ? (i + 1) / n : 1;
            const q = seg(p, start, end);
            return (
              <group key={`w-${i}`}>
                <Line points={[[orch[0] + 0.8, orch[1], 0], [-0.8, y, 0]]} color="#cbd5e1" lineWidth={1.5} />
                <Line points={[[0.8, y, 0], [merge[0] - 0.8, merge[1], 0]]} color="#cbd5e1" lineWidth={1.5} />
                <Node pos={[0, y, 0]} w={1.6} h={Math.min(0.6, 2.6 / n - 0.05)} color={C.work} title={`worker ${i + 1}`} sub={n <= 4 ? `${A.steps} steps, fresh` : undefined} />
                {q > 0 && q < 1 && <mesh position={[lerp(-0.8, 0.8, ease(q)), y + 0.36, 0.3]}><sphereGeometry args={[0.09, 16, 16]} /><meshStandardMaterial color={C.work} /></mesh>}
                {mode === 'dependent' && i > 0 && <Line points={[[0.4, ys[i - 1] - 0.3, 0.1], [0.4, y + 0.3, 0.1]]} color={C.bad} lineWidth={2} dashed dashSize={0.08} gapSize={0.06} />}
              </group>
            );
          })}
          {mode === 'dependent' && <Label position={[3.3, 1.7, 0]} size={0.12} color={C.bad} maxWidth={2.4}>each worker waits for the last one's hand-off</Label>}
        </>
      )}
      {p >= 1 && fmt(r).map((s, i) => <Label key={`m-${i}`} position={[-3.45 + i * 2.3, -1.55, 0]} size={0.14} color={i === 2 ? (r.success > 0.8 ? C.ok : C.bad) : C.ink}>{s}</Label>)}
      {p >= 1 && <Label position={[0, -2.1, 0]} size={0.13} color={C.soft}>{`${r.calls} LLM calls · toy assumptions: ${A.steps} tool steps per sub-question, +${A.perStep} tokens per result`}</Label>}
    </group>
  );
}
export function FanoutMovie({ start = 'parallel' as Mode }) {
  const [mode, setMode] = useState<Mode>(start);
  const [n, setN] = useState(N0);
  return (
    <Movie3D key={`${mode}-${n}`} duration={2.8} camera={[0, 0.2, 9.6]}
      caption={() => (mode === 'single' ? `One agent, ${n} sub-questions, one context` : mode === 'parallel' ? `Orchestrator fans out to ${n} parallel workers` : `Dependent parts: workers run in turn`)}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Setup">
            {(['single', 'parallel', 'dependent'] as Mode[]).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{m === 'single' ? 'single agent' : m === 'parallel' ? 'orchestrator + workers' : 'workers, dependent steps'}</button>)}
          </div>
          <label className="m3d-range">Sub-questions <b>{n}</b><input type="range" min={1} max={6} value={n} onChange={(e) => setN(Number(e.target.value))} /></label>
        </>
      }>
      <FanScene n={n} mode={mode} />
    </Movie3D>
  );
}

/* ---------- 2. the trade-off across N ---------- */
type Metric = 'seconds' | 'tokens' | 'success';
function TradeScene({ metric }: { metric: Metric }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.1, 1.2));
  const ns = [1, 2, 3, 4, 5, 6];
  const rows = ns.map((n) => ({ n, s: single(n)[metric], m: multi(n)[metric], d: multi(n, true)[metric] }));
  const mx = Math.max(...rows.flatMap((r) => [r.s, r.m, r.d]));
  const f = (v: number) => (metric === 'success' ? `${(v * 100).toFixed(0)}%` : metric === 'tokens' ? `${(v / 1000).toFixed(0)}k` : `${v.toFixed(0)}s`);
  const cols = [{ k: 's' as const, c: '#fcd34d', name: 'single agent' }, { k: 'm' as const, c: '#a5b4fc', name: 'orchestrator, parallel' }, { k: 'd' as const, c: '#fca5a5', name: 'orchestrator, dependent' }];
  return (
    <group position={[0, -1.7, 0]}>
      {rows.map((r, i) => (
        <group key={`n-${r.n}`} position={[-3.6 + i * 1.45, 0, 0]}>
          {cols.map((c, j) => {
            const h = (r[c.k] / mx) * 3.0 * g;
            return (
              <group key={`b-${r.n}-${c.k}`} position={[-0.38 + j * 0.38, 0, 0]}>
                <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.32, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color={c.c} /></mesh>
                {g > 0.9 && <Label position={[0, h + 0.13, 0.2]} size={0.085} color={C.ink}>{f(r[c.k])}</Label>}
              </group>
            );
          })}
          <Label position={[0, -0.25, 0.2]} size={0.12} color={C.soft}>{`N = ${r.n}`}</Label>
        </group>
      ))}
      {cols.map((c, j) => <group key={`lg-${j}`} position={[-3.4 + j * 2.9, 3.85, 0]}><mesh position={[-0.2, 0, 0]}><boxGeometry args={[0.22, 0.22, 0.05]} /><meshStandardMaterial color={c.c} /></mesh><Label position={[0, 0, 0]} size={0.13} color={C.ink} anchorX="left">{c.name}</Label></group>)}
    </group>
  );
}
export function TradeoffMovie() {
  const [m, setM] = useState<Metric>('seconds');
  const caps: Record<Metric, string> = { seconds: 'Latency: parallel workers finish sooner', tokens: 'Tokens: every agent re-reads its prompt', success: 'Success: shorter contexts help; hand-offs hurt' };
  return (
    <Movie3D key={m} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => caps[m]}
      controls={
        <div className="lsn-pills" role="group" aria-label="Metric">
          {(['seconds', 'tokens', 'success'] as Metric[]).map((k) => <button key={k} type="button" aria-pressed={m === k} onClick={() => setM(k)}>{k === 'seconds' ? 'latency' : k}</button>)}
        </div>
      }>
      <TradeScene metric={m} />
    </Movie3D>
  );
}
