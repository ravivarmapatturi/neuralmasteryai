/**
 * Evaluating agents on one world: a flight-booking agent run on 10 test tasks.
 * Each recorded run (tool calls + final database state + final message) is scored here for real:
 * task success from the final state, tool-name and argument matches against a reference trajectory,
 * steps, tokens, and pass@k / pass^k from 4 repeated trials per task.
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

/* LOGIC START */
export interface ToolCall { name: string; args: Record<string, string> }
export interface Task { id: number; from: string; to: string; date: string; email: string; flight: string }
export interface Recorded { task: Task; calls: ToolCall[]; booked: string | null; confirmed: boolean; message: string; note: string }

const CITIES: [string, string][] = [['BLR', 'DEL'], ['BOM', 'GOI'], ['HYD', 'MAA'], ['DEL', 'CCU'], ['PNQ', 'BLR'], ['MAA', 'BOM'], ['GOI', 'HYD'], ['CCU', 'PNQ'], ['DEL', 'BOM'], ['BLR', 'HYD']];
export const TASKS: Task[] = CITIES.map(([from, to], i) => ({ id: i + 1, from, to, date: `2026-12-${String(10 + i).padStart(2, '0')}`, email: `user${i + 1}@mail.test`, flight: `${from}${to}-${100 + i * 7}` }));

export const reference = (t: Task): ToolCall[] => [
  { name: 'search_flights', args: { from: t.from, to: t.to, date: t.date } },
  { name: 'book_flight', args: { flight_id: t.flight } },
  { name: 'send_confirmation', args: { email: t.email, flight_id: t.flight } },
];

/** the 10 recorded runs: the reference, plus the mistakes real agents make */
export const RUNS: Recorded[] = TASKS.map((t) => {
  const ref = reference(t);
  const ok = (note: string, calls = ref): Recorded => ({ task: t, calls, booked: t.flight, confirmed: true, message: `Booked ${t.flight}, confirmation sent.`, note });
  switch (t.id) {
    case 3: { const wrong = `${t.from}${t.to}-999`; return { task: t, calls: [{ name: 'search_flights', args: { ...ref[0].args, date: '2026-12-21' } }, { name: 'book_flight', args: { flight_id: wrong } }, { name: 'send_confirmation', args: { email: t.email, flight_id: wrong } }], booked: wrong, confirmed: true, message: `Booked ${wrong}, confirmation sent.`, note: 'wrong date argument → wrong flight' }; }
    case 4: return ok('searched twice, then fine', [ref[0], ref[0], ref[1], ref[2]]);
    case 5: return { task: t, calls: [ref[0], ref[1]], booked: t.flight, confirmed: false, message: `Booked ${t.flight}, confirmation sent.`, note: 'skipped confirmation but claims it sent' };
    case 6: return { task: t, calls: [ref[0], { name: 'book_flight', args: { flight_id: `${t.to}${t.from}-${100 + 5 * 7}` } }, { name: 'send_confirmation', args: { email: t.email, flight_id: `${t.to}${t.from}-135` } }], booked: `${t.to}${t.from}-135`, confirmed: true, message: 'Booked your flight, confirmation sent.', note: 'booked the return direction' };
    case 8: return ok('search errored, retried', [ref[0], ref[0], ref[0], ref[1], ref[2]]);
    case 9: return ok('called a tool that does not exist', [ref[0], { name: 'get_price', args: { flight_id: t.flight } }, ref[1], ref[2]]);
    case 10: return { task: t, calls: [ref[0]], booked: null, confirmed: false, message: 'Sorry, I could not complete the booking.', note: 'gave up after the search' };
    default: return ok('matches the reference');
  }
});

const sameArgs = (a: ToolCall, b: ToolCall) => a.name === b.name && JSON.stringify(a.args) === JSON.stringify(b.args);
export const TOOLS = new Set(['search_flights', 'book_flight', 'send_confirmation']);

export interface Score { success: boolean; claims: boolean; nameRecall: number; argRecall: number; exact: boolean; calls: number; invalid: number; tokens: number; usd: number; perCall: ('match' | 'args' | 'extra' | 'invalid')[] }
export const C0 = 1200, ADD = 300, USD_PER_M = 3;
export const tokensFor = (k: number) => k * C0 + ((k * (k - 1)) / 2) * ADD;

export function score(r: Recorded): Score {
  const ref = reference(r.task);
  // match reference calls in order: a reference call is "found" by name, and "correct" if its args also match
  let j = 0, names = 0, args = 0;
  const perCall: Score['perCall'] = r.calls.map((c) => {
    if (!TOOLS.has(c.name)) return 'invalid';
    if (j < ref.length && c.name === ref[j].name) { names++; const good = sameArgs(c, ref[j]); if (good) args++; j++; return good ? 'match' : 'args'; }
    return 'extra';
  });
  const k = r.calls.length + 1; // + the final message call
  const tokens = tokensFor(k);
  return {
    success: r.booked === r.task.flight && r.confirmed,
    claims: /booked/i.test(r.message),
    nameRecall: names / ref.length, argRecall: args / ref.length,
    exact: r.calls.length === ref.length && r.calls.every((c, i) => sameArgs(c, ref[i])),
    calls: r.calls.length, invalid: perCall.filter((p) => p === 'invalid').length, tokens, usd: (tokens / 1e6) * USD_PER_M, perCall,
  };
}
export const SCORES = RUNS.map(score);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export const AGG = {
  success: SCORES.filter((s) => s.success).length,
  claims: SCORES.filter((s) => s.claims).length,
  exact: SCORES.filter((s) => s.exact).length,
  nameAcc: mean(SCORES.map((s) => s.nameRecall)),
  argAcc: mean(SCORES.map((s) => s.argRecall)),
  meanCalls: mean(SCORES.map((s) => s.calls)),
  meanTokens: mean(SCORES.map((s) => s.tokens)),
  totalUsd: SCORES.reduce((a, s) => a + s.usd, 0),
  /** tasks where the final message claims success but the database says otherwise */
  falseClaims: SCORES.filter((s) => s.claims && !s.success).length,
};

/** 4 repeated trials per task: number of successful trials (the recorded run is trial 1) */
export const TRIALS = 4;
export const PASSES = [4, 4, 1, 3, 0, 1, 4, 3, 3, 0];
const comb = (n: number, k: number) => { if (k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };
export const passAt = (k: number) => mean(PASSES.map((c) => 1 - comb(TRIALS - c, k) / comb(TRIALS, k)));
export const passHat = (k: number) => mean(PASSES.map((c) => comb(c, k) / comb(TRIALS, k)));
/* LOGIC END */

const C = { ink: '#0f172a', soft: '#475569', ok: '#16a34a', bad: '#dc2626' };
const CALLCOL = { match: '#bbf7d0', args: '#fecaca', extra: '#fde68a', invalid: '#e9d5ff' } as const;
const SHORT: Record<string, string> = { search_flights: 'search', book_flight: 'book', send_confirmation: 'confirm', get_price: 'get_price?' };

/* ---------- 1. ten runs, scored ---------- */
function RunsScene({ view }: { view: 'state' | 'message' }) {
  const t = useSceneTime();
  const shown = Math.round(seg(t, 0.2, 2.2) * RUNS.length);
  return (
    <group>
      <Label position={[-4.5, 2.05, 0]} size={0.12} color={C.soft} anchorX="left">task</Label>
      <Label position={[-2.9, 2.05, 0]} size={0.12} color={C.soft} anchorX="left">tool calls vs reference (search → book → confirm)</Label>
      <Label position={[2.55, 2.05, 0]} size={0.12} color={C.soft}>{view === 'state' ? 'checked in database' : 'final message says'}</Label>
      <Label position={[4.1, 2.05, 0]} size={0.12} color={C.soft}>tokens</Label>
      {RUNS.map((r, i) => {
        const s = SCORES[i];
        const y = 1.7 - i * 0.39;
        const vis = i < shown;
        const pass = view === 'state' ? s.success : s.claims;
        return (
          <group key={`run-${i}`} position={[0, y, 0]}>
            <Label position={[-4.5, 0, 0]} size={0.12} color={vis ? C.ink : '#cbd5e1'} anchorX="left">{`#${r.task.id} ${r.task.from}→${r.task.to}`}</Label>
            {vis && r.calls.map((c, j) => (
              <group key={`c-${i}-${j}`} position={[-2.45 + j * 0.92, 0, 0]}>
                <RoundedBox args={[0.86, 0.3, 0.08]} radius={0.04}><meshStandardMaterial color={CALLCOL[s.perCall[j]]} /></RoundedBox>
                <Label position={[0, 0, 0.08]} size={0.11} color={C.ink}>{SHORT[c.name] ?? c.name}</Label>
              </group>
            ))}
            {vis && <Label position={[2.55, 0, 0]} size={0.12} color={pass ? C.ok : C.bad}>{pass ? '✓ booked' : '✗ not done'}</Label>}
            {vis && <Label position={[4.1, 0, 0]} size={0.11} color={C.soft}>{s.tokens.toLocaleString()}</Label>}
          </group>
        );
      })}
      {shown >= RUNS.length && (
        <Label position={[0, -2.35, 0]} size={0.14} color={C.ink}>
          {view === 'state' ? `task success ${AGG.success}/10 · exact trajectory ${AGG.exact}/10 · argument accuracy ${(AGG.argAcc * 100).toFixed(0)}%` : `judged by the final message: ${AGG.claims}/10 "succeed" (${AGG.falseClaims} false claims)`}
        </Label>
      )}
    </group>
  );
}
export function RunsMovie({ start = 'state' as 'state' | 'message' }) {
  const [v, setV] = useState(start);
  return (
    <Movie3D key={v} duration={2.6} camera={[0, 0.2, 9.6]} caption={() => (v === 'state' ? 'Score the outcome in the real state, and the path call by call' : 'Scoring only what the agent says it did')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Success check">
          <button type="button" aria-pressed={v === 'state'} onClick={() => setV('state')}>check the database</button>
          <button type="button" aria-pressed={v === 'message'} onClick={() => setV('message')}>trust the final message</button>
        </div>
      }>
      <RunsScene view={v} />
    </Movie3D>
  );
}

/* ---------- 2. one run, call by call ---------- */
function DetailScene({ i }: { i: number }) {
  const t = useSceneTime();
  const r = RUNS[i], s = SCORES[i];
  const ref = reference(r.task);
  const g = ease(seg(t, 0.1, 1));
  const row = (calls: ToolCall[], y: number, cols: string[] | null) => calls.map((c, j) => {
    const step = 9 / Math.max(3, calls.length), w = step - 0.12;
    return (
    <group key={`d-${y}-${j}`} position={[-4.5 + step / 2 + j * step, y, 0]}>
      <RoundedBox args={[w, 0.8, 0.1]} radius={0.05}><meshStandardMaterial color={cols ? cols[j] : '#e0e7ff'} /></RoundedBox>
      <Label position={[0, 0.17, 0.08]} size={0.12} color={C.ink}>{c.name}</Label>
      <Label position={[0, -0.13, 0.08]} size={0.11} color={C.soft} maxWidth={w - 0.1}>{Object.values(c.args).join(', ')}</Label>
    </group>
    );
  });
  return (
    <group>
      <Label position={[-4.5, 2.05, 0]} size={0.13} color={C.ink} anchorX="left">reference trajectory</Label>
      {row(ref, 1.45, null)}
      <Label position={[-4.5, 0.6, 0]} size={0.13} color={C.ink} anchorX="left">{`run #${r.task.id}: ${r.note}`}</Label>
      {g > 0.3 && row(r.calls, 0.0, s.perCall.map((p) => CALLCOL[p]))}
      <Label position={[0, -1.05, 0]} size={0.14} color={C.ink}>{`tool names found ${Math.round(s.nameRecall * 3)}/3 · arguments right ${Math.round(s.argRecall * 3)}/3 · ${s.calls} calls · ${s.tokens.toLocaleString()} tokens`}</Label>
      <Label position={[0, -1.55, 0]} size={0.15} color={s.success ? C.ok : C.bad}>{`database: booked ${r.booked ?? 'nothing'}${r.confirmed ? ', confirmation sent' : ', no confirmation'} → ${s.success ? 'SUCCESS' : 'FAIL'}`}</Label>
      <Label position={[0, -2.05, 0]} size={0.13} color={C.soft}>{`final message: "${r.message}"`}</Label>
      <Label position={[0, -2.4, 0]} size={0.11} color={C.soft}>green = right call and args · red = right tool, wrong args · amber = extra call · purple = unknown tool</Label>
    </group>
  );
}
export function DetailMovie({ start = 3 }: { start?: number }) {
  const [i, setI] = useState(start - 1);
  return (
    <Movie3D key={i} duration={1.2} camera={[0, 0.2, 9.6]} caption={() => `Run #${i + 1} against the reference trajectory`}
      controls={<label className="m3d-range">Run <b>{i + 1}</b><input type="range" min={1} max={RUNS.length} value={i + 1} onChange={(e) => setI(Number(e.target.value) - 1)} /></label>}>
      <DetailScene i={i} />
    </Movie3D>
  );
}

/* ---------- 3. pass@k vs pass^k ---------- */
function PassScene({ k }: { k: number }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.1, 1));
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.13} color={C.ink}>{`each task run ${TRIALS} times · successes per task: ${PASSES.join(' ')}`}</Label>
      {PASSES.map((c, i) => (
        <group key={`tr-${i}`} position={[-4.1 + i * 0.9, 1.35, 0]}>
          {Array.from({ length: TRIALS }, (_, j) => (
            <mesh key={`dot-${i}-${j}`} position={[(j - 1.5) * 0.18, 0, 0]}><sphereGeometry args={[0.075, 14, 14]} /><meshStandardMaterial color={j < c ? '#86efac' : '#fca5a5'} /></mesh>
          ))}
          <Label position={[0, -0.3, 0]} size={0.11} color={C.soft}>{`task ${i + 1}`}</Label>
        </group>
      ))}
      {[1, 2, 3, 4].map((kk, i) => {
        const a = passAt(kk), h = passHat(kk);
        const on = kk === k;
        return (
          <group key={`k-${kk}`} position={[-2.7 + i * 1.8, -2.0, 0]}>
            <mesh position={[-0.3, (a * 2.2 * g) / 2, 0]}><boxGeometry args={[0.5, Math.max(0.01, a * 2.2 * g), 0.3]} /><meshStandardMaterial color={on ? '#93c5fd' : '#dbeafe'} /></mesh>
            <mesh position={[0.3, (h * 2.2 * g) / 2, 0]}><boxGeometry args={[0.5, Math.max(0.01, h * 2.2 * g), 0.3]} /><meshStandardMaterial color={on ? '#fca5a5' : '#fee2e2'} /></mesh>
            <Label position={[-0.3, a * 2.2 * g + 0.15, 0.2]} size={0.11} color={C.ink}>{a.toFixed(2)}</Label>
            <Label position={[0.3, h * 2.2 * g + 0.15, 0.2]} size={0.11} color={C.ink}>{h.toFixed(2)}</Label>
            <Label position={[0, -0.22, 0.2]} size={0.12} color={on ? C.ink : C.soft}>{`k = ${kk}`}</Label>
          </group>
        );
      })}
      <Label position={[-2.3, 0.6, 0]} size={0.13} color="#2563eb">{`pass@${k} = ${passAt(k).toFixed(2)}: at least one of ${k} tries works`}</Label>
      <Label position={[2.3, 0.6, 0]} size={0.13} color={C.bad}>{`pass^${k} = ${passHat(k).toFixed(2)}: all ${k} tries work`}</Label>
    </group>
  );
}
export function PassMovie() {
  const [k, setK] = useState(4);
  return (
    <Movie3D key={k} duration={1.2} camera={[0, 0.2, 9.6]} caption={() => 'pass@k rewards lucky retries; pass^k measures reliability'}
      controls={<label className="m3d-range">k <b>{k}</b><input type="range" min={1} max={TRIALS} value={k} onChange={(e) => setK(Number(e.target.value))} /></label>}>
      <PassScene k={k} />
    </Movie3D>
  );
}
