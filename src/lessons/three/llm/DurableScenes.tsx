/**
 * Durable agent workflows on one world: a 6-step refund agent whose worker crashes during step 4,
 * just after the payment provider has paid the refund but before the result is saved.
 * The workflow, the event history, the payment provider (with idempotency-key de-duplication) and the
 * retry-with-backoff policy all run here; every count and dollar amount shown is computed.
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

/* LOGIC START */
export const AMOUNT = 129;
export interface StepDef { name: string; kind: 'read' | 'llm' | 'human' | 'effect'; sec: number }
export const STEPS: StepDef[] = [
  { name: 'load order', kind: 'read', sec: 0.3 },
  { name: 'check policy (LLM)', kind: 'llm', sec: 2 },
  { name: 'human approval', kind: 'human', sec: 3600 },
  { name: 'refund payment', kind: 'effect', sec: 1 },
  { name: 'email customer', kind: 'effect', sec: 0.5 },
  { name: 'close ticket', kind: 'effect', sec: 0.2 },
];
export const CRASH_STEP = 3; // 0-based: step 4, refund payment

/** a payment provider that de-duplicates requests carrying an idempotency key it has seen before */
function makeProvider() {
  const refunds: { key: string | null; amount: number }[] = [];
  const seen = new Map<string, number>();
  return {
    refunds,
    refund(amount: number, key: string | null) {
      if (key && seen.has(key)) return `refund #${seen.get(key)} (duplicate ignored)`;
      refunds.push({ key, amount });
      if (key) seen.set(key, refunds.length);
      return `refund #${refunds.length}`;
    },
  };
}

export type Mode = 'restart' | 'replay' | 'replay+key';
export interface Exec { run: 1 | 2; step: number; how: 'executed' | 'replayed' | 'crashed' }
export interface Outcome { trace: Exec[]; history: string[]; refunds: number; refunded: number; humanAsks: number; llmCalls: number; seconds: number; emails: number }

export function simulate(mode: Mode): Outcome {
  const provider = makeProvider();
  const history: string[] = [];          // the durable event log (survives the crash)
  const trace: Exec[] = [];
  let humanAsks = 0, llmCalls = 0, seconds = 0, emails = 0;
  const wf = 'wf-refund-A17';
  const activity = (i: number) => {
    const s = STEPS[i];
    seconds += s.sec;
    if (s.kind === 'human') humanAsks++;
    if (s.kind === 'llm') llmCalls++;
    if (i === 3) return provider.refund(AMOUNT, mode === 'replay+key' ? `${wf}-step4` : null);
    if (i === 4) { emails++; return 'email sent'; }
    return 'ok';
  };
  // run 1: steps 1-3 complete and are logged; step 4's side effect happens, then the worker dies before logging it
  for (let i = 0; i < STEPS.length; i++) {
    const out = activity(i);
    if (i === CRASH_STEP) { trace.push({ run: 1, step: i, how: 'crashed' }); break; }
    history.push(`${STEPS[i].name}: ${out}`);
    trace.push({ run: 1, step: i, how: 'executed' });
  }
  // run 2: a new worker picks the workflow up
  const logged = mode === 'restart' ? 0 : history.length;
  if (mode === 'restart') history.length = 0;
  for (let i = 0; i < STEPS.length; i++) {
    if (i < logged) { trace.push({ run: 2, step: i, how: 'replayed' }); continue; } // result read from the log, not re-run
    const out = activity(i);
    history.push(`${STEPS[i].name}: ${out}`);
    trace.push({ run: 2, step: i, how: 'executed' });
  }
  return { trace, history, refunds: provider.refunds.length, refunded: provider.refunds.reduce((a, r) => a + r.amount, 0), humanAsks, llmCalls, seconds, emails };
}
export const OUT = { restart: simulate('restart'), replay: simulate('replay'), key: simulate('replay+key') };

/** retry with exponential backoff and a cap: delay_n = min(cap, base * 2^(n-1)) */
export function backoff(failures: number, base = 1, cap = 30, maxAttempts = 6) {
  const attempts: { n: number; ok: boolean; waitBefore: number }[] = [];
  let wait = 0;
  for (let n = 1; n <= maxAttempts; n++) {
    const ok = n > failures;
    attempts.push({ n, ok, waitBefore: n === 1 ? 0 : wait });
    if (ok) break;
    wait = Math.min(cap, base * 2 ** (n - 1));
  }
  const total = attempts.reduce((a, x) => a + x.waitBefore, 0);
  return { attempts, total, gaveUp: !attempts[attempts.length - 1].ok };
}
/* LOGIC END */

const C = { ink: '#0f172a', soft: '#475569', ok: '#16a34a', bad: '#dc2626' };
const KIND: Record<StepDef['kind'], string> = { read: '#e0f2fe', llm: '#e0e7ff', human: '#fef3c7', effect: '#fce7f3' };
const HOW = { executed: '#bbf7d0', replayed: '#e2e8f0', crashed: '#fecaca' } as const;

/* ---------- 1. crash and recover, three ways ---------- */
function CrashScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const o = mode === 'restart' ? OUT.restart : mode === 'replay' ? OUT.replay : OUT.key;
  const shown = Math.round(seg(t, 0.2, 3.2) * o.trace.length);
  return (
    <group>
      {STEPS.map((s, i) => (
        <group key={`hd-${i}`} position={[-3.55 + i * 1.42, 1.95, 0]}>
          <RoundedBox args={[1.34, 0.5, 0.1]} radius={0.05}><meshStandardMaterial color={KIND[s.kind]} /></RoundedBox>
          <Label position={[0, 0, 0.08]} size={0.11} color={C.ink} maxWidth={1.3}>{`${i + 1}. ${s.name}`}</Label>
        </group>
      ))}
      {[1, 2].map((run) => <Label key={`run-${run}`} position={[-4.62, run === 1 ? 1.1 : 0.35, 0]} size={0.11} color={C.soft} anchorX="left">{`run ${run}`}</Label>)}
      {o.trace.slice(0, shown).map((e, k) => (
        <group key={`ev-${k}`} position={[-3.55 + e.step * 1.42, e.run === 1 ? 1.1 : 0.35, 0]}>
          <RoundedBox args={[1.34, 0.5, 0.1]} radius={0.05}><meshStandardMaterial color={HOW[e.how]} /></RoundedBox>
          <Label position={[0, 0, 0.08]} size={0.11} color={e.how === 'crashed' ? C.bad : C.ink}>{e.how === 'crashed' ? 'paid, then CRASH' : e.how}</Label>
        </group>
      ))}
      {shown >= o.trace.length && (
        <>
          <Label position={[0, -0.5, 0]} size={0.16} color={o.refunds > 1 ? C.bad : C.ok}>{`refunds paid: ${o.refunds} ($${o.refunded} for a $${AMOUNT} order)`}</Label>
          <Label position={[0, -1.0, 0]} size={0.14} color={o.humanAsks > 1 ? C.bad : C.ink}>{`human asked to approve: ${o.humanAsks}× · LLM policy calls: ${o.llmCalls} · emails sent: ${o.emails}`}</Label>
          <Label position={[0, -1.45, 0]} size={0.14} color={C.ink}>{`time spent: ${(o.seconds / 3600).toFixed(2)} hours (the human wait dominates)`}</Label>
          <Label position={[0, -2.05, 0]} size={0.12} color={C.soft} maxWidth={9}>{`event log after recovery: ${o.history.join(' · ')}`}</Label>
        </>
      )}
    </group>
  );
}
export function CrashMovie({ start = 'restart' as Mode }) {
  const [m, setM] = useState<Mode>(start);
  const caps: Record<Mode, string> = { restart: 'Naive restart: run everything again from step 1', replay: 'Replay the event log, but re-run step 4 without a key', 'replay+key': 'Replay the log, retry step 4 with an idempotency key' };
  return (
    <Movie3D key={m} duration={3.6} camera={[0, 0.2, 9.6]} caption={() => caps[m]}
      controls={
        <div className="lsn-pills" role="group" aria-label="Recovery">
          {(['restart', 'replay', 'replay+key'] as Mode[]).map((k) => <button key={k} type="button" aria-pressed={m === k} onClick={() => setM(k)}>{k === 'restart' ? 'restart from scratch' : k === 'replay' ? 'replay, no key' : 'replay + idempotency key'}</button>)}
        </div>
      }>
      <CrashScene mode={m} />
    </Movie3D>
  );
}

/* ---------- 2. retry with backoff ---------- */
function BackoffScene({ failures }: { failures: number }) {
  const t = useSceneTime();
  const b = backoff(failures);
  const g = seg(t, 0.2, 2.2);
  const span = Math.max(8, b.total + 2);
  const x = (sec: number) => -4.2 + (sec / span) * 8.4;
  let clock = 0;
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.14} color={C.ink}>{`step 5 (email) fails ${failures}× with a timeout, then works · delay = min(30 s, 1 s × 2^(n−1))`}</Label>
      <mesh position={[0, 0.3, 0]}><boxGeometry args={[8.6, 0.03, 0.05]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
      {b.attempts.map((a, i) => {
        clock += a.waitBefore;
        const px = x(clock);
        const vis = g >= i / b.attempts.length;
        return vis ? (
          <group key={`at-${i}`}>
            {a.waitBefore > 0 && <mesh position={[(x(clock - a.waitBefore) + px) / 2, 0.3, 0]}><boxGeometry args={[Math.max(0.02, px - x(clock - a.waitBefore)), 0.16, 0.1]} /><meshStandardMaterial color="#fde68a" /></mesh>}
            {a.waitBefore > 0 && <Label position={[(x(clock - a.waitBefore) + px) / 2, 0.62, 0]} size={0.11} color={C.soft}>{`wait ${a.waitBefore}s`}</Label>}
            <mesh position={[px, 0.3, 0.1]}><sphereGeometry args={[0.13, 16, 16]} /><meshStandardMaterial color={a.ok ? '#86efac' : '#fca5a5'} /></mesh>
            <Label position={[px, i % 2 ? -0.35 : -0.05, 0]} size={0.11} color={a.ok ? C.ok : C.bad}>{`#${a.n} ${a.ok ? 'ok' : 'fail'}`}</Label>
          </group>
        ) : null;
      })}
      {g >= 1 && <Label position={[0, -1.1, 0]} size={0.16} color={b.gaveUp ? C.bad : C.ok}>{b.gaveUp ? `gave up after ${b.attempts.length} attempts (${b.total} s of waiting) → escalate to a human` : `succeeded on attempt ${b.attempts.length} after ${b.total} s of waiting`}</Label>}
      <Label position={[0, -1.7, 0]} size={0.13} color={C.soft}>the retry is safe only because the email activity also uses an idempotency key</Label>
    </group>
  );
}
export function BackoffMovie() {
  const [f, setF] = useState(2);
  return (
    <Movie3D key={f} duration={2.5} camera={[0, 0.2, 9.6]} caption={() => 'Transient failures: retry, waiting longer each time'}
      controls={<label className="m3d-range">Failures before it works <b>{f}</b><input type="range" min={0} max={6} value={f} onChange={(e) => setF(Number(e.target.value))} /></label>}>
      <BackoffScene failures={f} />
    </Movie3D>
  );
}

/* ---------- 3. the event history ---------- */
function HistoryScene({ k }: { k: number }) {
  const t = useSceneTime();
  const o = OUT.key;
  const g = ease(seg(t, 0.1, 0.8));
  const lines = ['workflow started: refund order A17', ...o.history.slice(0, 3).map((h) => `completed ${h}`), 'step 4 started … worker crashed (no result recorded)', 'new worker: replay steps 1-3 from history, call nothing', ...o.history.slice(3).map((h) => `completed ${h}`)];
  return (
    <group>
      <Label position={[-4.4, 2.05, 0]} size={0.14} color={C.ink} anchorX="left">event history (stored in a database, append-only)</Label>
      {lines.slice(0, k).map((l, i) => (
        <group key={`hl-${i}`} position={[0, 1.55 - i * 0.42, 0]}>
          <RoundedBox args={[8.8, 0.34, 0.06]} radius={0.04}><meshStandardMaterial color={/crash/.test(l) ? '#fee2e2' : /replay/.test(l) ? '#f1f5f9' : '#ecfdf5'} /></RoundedBox>
          <Label position={[-4.3, 0, 0.06]} size={0.12} color={i === k - 1 && g < 1 ? '#64748b' : C.ink} anchorX="left">{`${i + 1}. ${l}`}</Label>
        </group>
      ))}
    </group>
  );
}
export function HistoryMovie() {
  const total = 3 + OUT.key.history.length;
  const [k, setK] = useState(total);
  return (
    <Movie3D key={k} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'The log is the truth: a new worker rebuilds state by replaying it'}
      controls={<label className="m3d-range">Events <b>{k}</b><input type="range" min={1} max={total} value={k} onChange={(e) => setK(Number(e.target.value))} /></label>}>
      <HistoryScene k={k} />
    </Movie3D>
  );
}
