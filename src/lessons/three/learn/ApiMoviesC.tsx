/**
 * Calling-the-LLM-API story movies, part 3: retries with backoff and jitter (a baked seeded simulation), timeouts and idempotency keys, conversation memory, one call end to end.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: apiStoryData.ts, rows: apiRows.ts.
 */
import {
  CEILS, C_CALL, E_START, E_TOTAL, E_TRIES, FULL_COST, MEM, N_SEEDS, PICK, POL_NAME, REFUND, RT, SEED1, SRV, SUM_COST, S_IN, S_OUT, TOT_ALONE, TOT_FULL, TOT_SUM, TOT_TRIM, TO, TO_OUT, TO_RAN, TO_WORST,
  TO_EXP_OUT, TO_EXP_RAN, TO_N, TO_MAX_OUT, TR_J, TR_WAITS, TRIM_COST, WALL_TURN, WINDOW, inFull, ci, f2, pc, totalT, ttft, usd,
} from './apiStoryData';
import { r9g, r9h, r9p, r10g, r10h, r10p, r11g, r11h, r11p, r12g, r12h, r12p } from './apiRows';
import { Arr, Bars, Blocks, COL, Cell, Cols, FILL, Label, Mv, Node, Say, VBars, dur, useRow } from './ApiKit';
import { Chain, Seg, R } from './SftKit';
import { Card, Note, Pic } from './BertcFit';
import type { Policy } from './apiSim';

const sec = (v: number) => `${f2(v, 1)} s`;
const POLS: Policy[] = ['none', 'fixed', 'exp', 'jitter'];

/* ================= 9. retries, backoff and jitter ================= */
type C9 = 'one' | 'four' | 'peak';
function C9One() {
  const s = useRow();
  const X = (t: number) => -4.55 + t * 0.95, y = 0.45;
  return (
    <Pic>
      <Note>one client under full jitter (a seeded run of the toy server, 40 permits a second)</Note>
      {s(0) && <Say x={-4.75} y={1.55} color={COL.slate} size={0.11}>{`200 clients send together at t = 0; client ${PICK} is followed`}</Say>}
      {s(1) && <Say x={-4.75} y={1.2} color={COL.vio} size={0.11}>{`ceilings of the waits: ${CEILS.slice(0, 4).join(', ')} s`}</Say>}
      {s(2) && <R x={X(0)} y={y - 0.01} w={TR_J[TR_J.length - 1].t * 0.95} h={0.02} color="#94a3b8" z={0.04} />}
      {s(2) && TR_J.map((a, i) => <Cell key={i} x={X(a.t)} y={y} w={0.12} h={0.26} fill={a.ok ? FILL.ok : FILL.bad} z={0.08} />)}
      {s(3) && TR_WAITS.map((w, i) => <Say key={i} x={X(TR_J[i].t) + (i === 0 ? 0 : 0.1)} y={y - 0.3 - (i === 1 ? 0.0 : 0.3)} color={COL.vio} size={0.1}>{`wait ${f2(w.wait, 2)}`}</Say>)}
      {s(3) && TR_J.map((a, i) => <Say key={`t${i}`} x={X(a.t) - 0.12} y={y + 0.3 + (i % 2) * 0.25} color={COL.slate} size={0.09}>{f2(a.t, 1)}</Say>)}
      {s(4) && <Say x={-4.75} y={-0.75} color={COL.red} size={0.12}>429, 429, 429, then accepted</Say>}
      {s(5) && <R x={X(E_START)} y={y - 0.13} w={SRV.latency * 0.95} h={0.26} color={COL.grn} z={0.06} />}
      {s(5) && <Say x={-4.75} y={-1.15} color={COL.grn} size={0.12}>{`served from ${sec(E_START)} to ${sec(E_START + SRV.latency)}`}</Say>}
      <Card title="one client by hand" tone="violet" rows={r9h} />
    </Pic>
  );
}
function C9Four() {
  const s = useRow();
  const at = (j: number) => j + 1;
  return (
    <Pic>
      <Note>four ways to react to a 429, same 200 clients; mean of 50 seeded runs (toy server, assumed)</Note>
      {s(0) && <Say x={-4.75} y={-0.9} color={COL.slate} size={0.11}>{`the busiest second counts only after the opening burst`}</Say>}
      <Cols x={-4.75} top={1.35} lw={1.25} cw={1.1} ch={0.4} labels={POLS.map((p) => POL_NAME[p])} s={s} cols={[
        { head: 'succeed', at: 0, cells: POLS.map((p, j) => ({ t: p === 'jitter' ? pc(RT[p].success, 2) : pc(RT[p].success), fill: RT[p].success > 0.99 ? FILL.ok : FILL.bad, at: at(j) })) },
        { head: 'p95 wait', at: 0, cells: POLS.map((p, j) => ({ t: sec(RT[p].p95Lat), fill: FILL.neu, at: at(j) })) },
        { head: 'sent', at: 0, cells: POLS.map((p, j) => ({ t: f2(RT[p].sent, 0), fill: FILL.neu, at: at(j) })) },
        { head: 'busiest s', at: 0, cells: POLS.map((p, j) => ({ t: f2(RT[p].busiest, 0), fill: FILL.amb, at: at(j) })) },
      ]} />
      {s(4) && <Say x={-4.75} y={-0.5} color={COL.slate} size={0.11}>{`${N_SEEDS} runs of 200 clients, up to 5 retries each`}</Say>}
      <Card title="four policies" tone="blue" rows={r9p} />
    </Pic>
  );
}
function C9Peak() {
  const s = useRow();
  const E = SEED1.exp.perSecond, J = SEED1.jitter.perSecond;
  const secs = [1, 2, 3, 4, 5, 6, 7, 8];
  const items = secs.flatMap((t) => [{ v: E[t] ?? 0, color: '#94a3b8', text: (E[t] ?? 0) > 0 ? String(E[t]) : '', name: String(t) }, { v: J[t] ?? 0, color: COL.grn, text: (J[t] ?? 0) > 0 ? String(J[t]) : '', name: '' }]);
  return (
    <Pic>
      <Note>requests the server sees each second after the burst, one seeded run: grey = backoff, green = jitter</Note>
      {s(0) && <VBars x0={-4.5} y0={-0.9} gap={0.33} bw={0.28} k={1.8 / 160} size={0.09} items={items} />}
      {s(0) && <Say x={-4.75} y={-1.3} color={COL.slate} size={0.1}>second after the first</Say>}
      {s(5) && <Say x={-1.9} y={1.6} color={COL.grn} size={0.12}>jitter spreads the retries out</Say>}
      {s(4) && <Say x={-4.75} y={1.6} color={COL.org} size={0.12}>backoff retries in waves</Say>}
      <Card title="who gets there when" tone="green" rows={r9g} />
    </Pic>
  );
}
export function RetryMovie() {
  return <Mv<C9> keys={['one', 'four', 'peak']} dur={{ one: dur(6), four: dur(5), peak: dur(8) }}
    cap={{ one: '1 · One client, three 429s', four: '2 · Four policies, 200 clients', peak: '3 · Waves against a spread' }} names={{ one: '1 by hand', four: '2 four policies', peak: '3 the peak' }}
    render={(k) => (k === 'one' ? <C9One /> : k === 'four' ? <C9Four /> : <C9Peak />)} />;
}

/* ================= 10. timeouts and idempotency ================= */
type C10 = 'count' | 'lanes' | 'budget';
function C10Count() {
  const s = useRow();
  return (
    <Pic>
      <Note>refund calls that time out; expected counts from the assumed chances, then one seeded run</Note>
      {s(0) && <Say x={-4.75} y={1.6} color={COL.slate} size={0.11}>{`each refund is $${REFUND}; timeout ${TO.limit} s`}</Say>}
      {s(1) && <Cell x={-3.9} y={1.1} w={1.7} h={0.4} fill={FILL.blu} text={`${ci(TO_N)} calls`} size={0.11} />}
      {s(1) && <Cell x={-2.0} y={1.1} w={1.7} h={0.4} fill={FILL.amb} text={`${ci(TO_EXP_OUT)} time out`} size={0.11} />}
      {s(2) && <Cell x={-0.1} y={1.1} w={1.7} h={0.4} fill={FILL.bad} text={`${ci(TO_EXP_RAN)} had run`} size={0.11} />}
      {s(3) && <Say x={-4.75} y={0.6} color={COL.red} size={0.13}>{`blind retry: ${ci(TO_EXP_RAN)} x $${REFUND} = $${ci(TO_EXP_RAN * REFUND)} paid twice`}</Say>}
      {s(4) && <Cell x={-3.9} y={0.05} w={1.7} h={0.4} fill={FILL.blu} text="seeded run" size={0.11} />}
      {s(4) && <Cell x={-2.0} y={0.05} w={1.7} h={0.4} fill={FILL.amb} text={`${TO_OUT} time out`} size={0.11} />}
      {s(4) && <Cell x={-0.1} y={0.05} w={1.7} h={0.4} fill={FILL.bad} text={`${TO_RAN} had run`} size={0.11} />}
      {s(5) && <Say x={-4.75} y={-0.5} color={COL.grn} size={0.13}>{`with a key: ${TO_RAN} replayed, 0 refunded twice`}</Say>}
      <Card title="duplicate refunds by hand" tone="rose" rows={r10h} />
    </Pic>
  );
}
function C10Lanes() {
  const s = useRow();
  const cx = -3.6, sx = -0.6;
  return (
    <Pic>
      <Note>the client cannot tell a lost request from a lost reply</Note>
      <Node x={cx} y={1.45} w={1.3} h={0.34} label="client" color={COL.blu} size={0.12} />
      <Node x={sx} y={1.45} w={1.3} h={0.34} label="server" color={COL.vio} size={0.12} />
      {s(0) && <Arr a={[cx + 0.3, 1.0]} b={[sx - 0.3, 1.0]} color={COL.blu} />}
      {s(0) && <Say x={cx + 0.4} y={1.15} color={COL.blu} size={0.1}>refund 4417, key K</Say>}
      {s(1) && <Cell x={sx} y={0.6} w={1.7} h={0.3} fill={FILL.ok} text="refund runs" size={0.1} />}
      {s(1) && <Seg a={[sx - 0.3, 0.3]} b={[cx + 0.3, 0.3]} color={COL.red} width={2} dashed />}
      {s(1) && <Say x={cx + 0.3} y={0.12} color={COL.red} size={0.1}>reply lost</Say>}
      {s(2) && <Cell x={cx} y={0.55} w={1.6} h={0.3} fill={FILL.amb} text="timeout, 30 s" size={0.1} />}
      {s(3) && <Arr a={[cx + 0.3, -0.35]} b={[sx - 0.3, -0.35]} color={COL.red} />}
      {s(3) && <Say x={cx + 0.4} y={-0.2} color={COL.red} size={0.1}>retry, no key</Say>}
      {s(3) && <Cell x={sx} y={-0.7} w={1.7} h={0.3} fill={FILL.bad} text="refund runs again" size={0.1} />}
      {s(4) && <Arr a={[cx + 0.3, -1.25]} b={[sx - 0.3, -1.25]} color={COL.grn} />}
      {s(4) && <Say x={cx + 0.4} y={-1.1} color={COL.grn} size={0.1}>retry, same key K</Say>}
      {s(4) && <Cell x={sx} y={-1.6} w={1.7} h={0.3} fill={FILL.ok} text="replays result" size={0.1} />}
      <Card title="a lost reply" tone="amber" rows={r10p} />
    </Pic>
  );
}
function C10Budget() {
  const s = useRow();
  const k = 5.2 / TO_WORST;
  return (
    <Pic>
      <Note>the worst case: three tries that all run to the timeout, with waits between (assumed)</Note>
      {s(0) && <Blocks x={-4.75} y={1.1} k={k} h={0.4} parts={[{ n: TO.limit, label: `try 1 · ${TO.limit} s`, fill: FILL.blu }, { n: TO.waits[0], label: '', fill: FILL.amb }, { n: TO.limit, label: `try 2 · ${TO.limit} s`, fill: FILL.blu }, { n: TO.waits[1], label: '', fill: FILL.amb }, { n: TO.limit, label: `try 3 · ${TO.limit} s`, fill: FILL.blu }]} />}
      {s(0) && <Say x={-4.75} y={0.7} color={COL.ink} size={0.13}>{`${TO_WORST} s before the caller gives up`}</Say>}
      {s(1) && <Say x={-4.75} y={0.2} color={COL.slate} size={0.12}>{`${TO.limit} s covers an answer of about ${ci(TO_MAX_OUT)} tokens`}</Say>}
      {s(3) && <Say x={-4.75} y={-0.3} color={COL.grn} size={0.12}>one key per operation, reused on every retry</Say>}
      {s(4) && <Say x={-4.75} y={-0.75} color={COL.slate} size={0.12}>text is safe to repeat; a refund is not</Say>}
      <Card title="how long to wait" tone="teal" rows={r10g} />
    </Pic>
  );
}
export function TimeoutMovie() {
  return <Mv<C10> keys={['count', 'lanes', 'budget']} dur={{ count: dur(6), lanes: dur(5), budget: dur(5) }}
    cap={{ count: '1 · Counting double refunds', lanes: '2 · A lost reply', budget: '3 · The wait budget' }} names={{ count: '1 by hand', lanes: '2 lost reply', budget: '3 budget' }}
    render={(k) => (k === 'count' ? <C10Count /> : k === 'lanes' ? <C10Lanes /> : <C10Budget />)} />;
}

/* ================= 11. conversation memory ================= */
type C11 = 'turns' | 'climb' | 'trim';
function C11Turns() {
  const s = useRow();
  const k = 4.2 / inFull(20), x0 = -4.15;
  const row = (t: number, y: number, on: boolean) => on && (
    <group>
      <Say x={-4.75} y={y} color={COL.slate} size={0.11}>{`turn ${t}`}</Say>
      <Blocks x={x0} y={y} k={k} h={0.3} parts={[{ n: MEM.sys, label: t === 20 ? `system ${MEM.sys}` : '', fill: FILL.vio }, { n: (t - 1) * (MEM.user + MEM.asst), label: t === 1 ? '' : t === 20 ? `${t - 1} old pairs of ${MEM.user + MEM.asst}` : '', fill: FILL.blu }, { n: MEM.user, label: '', fill: FILL.ok }]} />
      <Say x={x0 + inFull(t) * k + 0.08} y={y} color={COL.ink} size={0.11}>{ci(inFull(t))}</Say>
    </group>
  );
  return (
    <Pic>
      <Note>input tokens of turns 1, 2, 3 and 20: violet system, blue old pairs, green the new question</Note>
      {s(0) && <Say x={-4.75} y={1.6} color={COL.slate} size={0.11}>every call sends the whole conversation again</Say>}
      {row(1, 1.2, s(1))}
      {row(2, 0.75, s(2))}
      {row(3, 0.3, s(3))}
      {row(20, -0.4, s(4))}
      <Card title="a growing request" tone="blue" rows={r11h} />
    </Pic>
  );
}
function C11Climb() {
  const s = useRow();
  const ts = Array.from({ length: 20 }, (_, i) => i + 1);
  return (
    <Pic>
      <Note>input tokens a turn: a straight climb, so the running total curves upward</Note>
      {s(1) && <VBars x0={-4.5} y0={-1.0} gap={0.27} bw={0.2} k={2.4 / inFull(20)} size={0.09} items={ts.map((t) => ({ v: inFull(t), color: t % 5 === 0 || t === 1 ? COL.blu : '#93c5fd', text: t === 20 || t === 1 ? ci(inFull(t)) : '', name: t === 1 || t % 5 === 0 ? String(t) : '' }))} />}
      {s(1) && <Say x={-4.75} y={-1.4} color={COL.slate} size={0.1}>turn</Say>}
      {s(2) && <Say x={-4.75} y={1.6} color={COL.red} size={0.13}>{`total ${ci(TOT_FULL)} tokens in over ${MEM.turns} turns`}</Say>}
      {s(3) && <Say x={-4.75} y={1.25} color={COL.slate} size={0.12}>{`alone: ${ci(TOT_ALONE)}`}</Say>}
      <Card title="the climb" tone="violet" rows={r11p} />
    </Pic>
  );
}
function C11Trim() {
  const s = useRow();
  return (
    <Pic>
      <Note>tokens sent over 20 turns: full history, last 6 turns kept, or a summary of the older ones</Note>
      {s(0) && <Bars x0={-3.1} top={1.35} gap={0.42} W={2.8} h={0.26} max={TOT_FULL} items={[
        { label: 'full history', v: TOT_FULL, color: COL.red, text: ci(TOT_FULL) }, { label: 'keep last 6', v: TOT_TRIM, color: COL.grn, text: ci(TOT_TRIM) },
        { label: s(1) ? 'summary + 6' : '', v: s(1) ? TOT_SUM : 0, color: COL.vio, text: s(1) ? ci(TOT_SUM) : '' }, { label: 'no memory', v: TOT_ALONE, color: COL.slate, text: ci(TOT_ALONE) }]} />}
      {s(2) && <Say x={-4.75} y={-0.5} color={COL.ink} size={0.11}>{`cost: ${usd(FULL_COST)} full, ${usd(TRIM_COST)} kept, ${usd(SUM_COST)} summary`}</Say>}
      {s(3) && <Say x={-4.75} y={-0.95} color={COL.red} size={0.12}>{`full history hits the ${ci(WINDOW)} window at turn ${WALL_TURN}`}</Say>}
      {s(4) && <Say x={-4.75} y={-1.4} color={COL.slate} size={0.11}>forgetting and blurring are the price of a short request</Say>}
      <Card title="trimming the history" tone="green" rows={r11g} />
    </Pic>
  );
}
export function MemoryMovie() {
  return <Mv<C11> keys={['turns', 'climb', 'trim']} dur={{ turns: dur(5), climb: dur(4), trim: dur(5) }}
    cap={{ turns: '1 · Four turns, counted', climb: '2 · Twenty turns', trim: '3 · Trim or summarise' }} names={{ turns: '1 by hand', climb: '2 the climb', trim: '3 trimming' }}
    render={(k) => (k === 'turns' ? <C11Turns /> : k === 'climb' ? <C11Climb /> : <C11Trim />)} />;
}

/* ================= 12. one call end to end ================= */
type C12 = 'time' | 'flow' | 'log';
function C12Time() {
  const s = useRow();
  const X = (t: number) => -4.6 + t * 0.4, y = 0.8, T = totalT(S_IN, S_OUT);
  return (
    <Pic>
      <Note>one call from the first try to the last token (jitter trace of step 9, speeds of step 3)</Note>
      {s(0) && <Say x={-4.75} y={1.55} color={COL.slate} size={0.11}>{`${ci(S_IN)} tokens in, ${S_OUT} out`}</Say>}
      {s(1) && <R x={X(0)} y={y - 0.18} w={E_START * 0.4} h={0.36} color="#cbd5e1" z={0.05} />}
      {s(1) && TR_J.slice(0, -1).map((a, i) => <Cell key={i} x={X(a.t)} y={y + 0.3} w={0.16} h={0.2} fill={FILL.bad} z={0.08} />)}
      {s(1) && <Say x={X(0)} y={y - 0.45} color={COL.slate} size={0.1}>{`${E_TRIES - 1} x 429`}</Say>}
      {s(2) && <Say x={X(E_START) - 0.3} y={y + 0.5} color={COL.grn} size={0.1}>{`accepted ${sec(E_START)}`}</Say>}
      {s(3) && <R x={X(E_START)} y={y - 0.18} w={ttft(S_IN) * 0.4} h={0.36} color={COL.blu} z={0.05} />}
      {s(3) && <R x={X(E_START + ttft(S_IN))} y={y - 0.18} w={(T - ttft(S_IN)) * 0.4} h={0.36} color={COL.grn} z={0.05} />}
      {s(3) && <Say x={X(E_START + ttft(S_IN)) - 0.1} y={y - 0.45} color={COL.grn} size={0.1}>stream</Say>}
      {s(4) && <Say x={-4.75} y={-0.2} color={COL.ink} size={0.13}>{`the user waited ${sec(E_TOTAL)} in all`}</Say>}
      {s(5) && <Say x={-4.75} y={-0.65} color={COL.red} size={0.13}>{`billed once: ${usd(C_CALL)}`}</Say>}
      <Card title="one call, start to end" tone="teal" rows={r12h} />
    </Pic>
  );
}
function C12Flow() {
  const s = useRow();
  const items = ['build', 'send', 'stream', 'check', 'tools'], sub = ['messages, cap', 'retry 429, 5xx', 'show text', 'stop, validate', 'run, loop'];
  return (
    <Pic>
      <Note>the call as five habits, in the order they happen</Note>
      <Chain y={1.0} items={items} x0={-4.75} w={1.0} gap={0.12} colors={[COL.blu, COL.org, COL.grn, COL.vio, COL.red]} show={(i) => s(i)} />
      {items.map((_, i) => s(i) && <Label key={i} position={[-4.75 + 0.5 + i * 1.12, 0.55, 0.1]} size={0.09} color={COL.slate}>{sub[i]}</Label>)}
      {s(4) && <Say x={-4.75} y={-0.1} color={COL.ink} size={0.12}>a tool answer goes back to build: the loop of step 6</Say>}
      <Card title="the checklist" tone="blue" rows={r12p} />
    </Pic>
  );
}
function C12Log() {
  const s = useRow();
  const rows: [string, string][] = [['model', 'name as sent'], ['tokens', `in ${ci(S_IN)} · out ${S_OUT} · cached 0`], ['time', `first ${sec(ttft(S_IN))} · total ${sec(totalT(S_IN, S_OUT))}`], ['stop', 'end_turn'], ['retries', String(E_TRIES - 1)], ['cost', usd(C_CALL)]];
  return (
    <Pic>
      <Note>one log line per call: enough to answer why the bill moved</Note>
      {rows.map(([a, b], i) => s(i) && (
        <group key={a}>
          <Say x={-4.75} y={1.45 - i * 0.45} color={COL.slate} size={0.12}>{a}</Say>
          <Cell x={-1.7} y={1.45 - i * 0.45} w={3.9} h={0.34} fill={[FILL.neu, FILL.blu, FILL.vio, FILL.ok, FILL.amb, FILL.org][i]} text={b} size={0.11} />
        </group>
      ))}
      <Card title="what to log" tone="amber" rows={r12g} />
    </Pic>
  );
}
export function EndMovie() {
  return <Mv<C12> keys={['time', 'flow', 'log']} dur={{ time: dur(6), flow: dur(5), log: dur(6) }}
    cap={{ time: '1 · One call, timed', flow: '2 · The five habits', log: '3 · The log line' }} names={{ time: '1 by hand', flow: '2 the habits', log: '3 the log' }}
    render={(k) => (k === 'time' ? <C12Time /> : k === 'flow' ? <C12Flow /> : <C12Log />)} />;
}
