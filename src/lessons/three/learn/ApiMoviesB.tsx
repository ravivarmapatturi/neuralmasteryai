/**
 * Calling-the-LLM-API story movies, part 2: prompt caching, a tool-call round trip, validating structured output, rate-limit budgets.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: apiStoryData.ts, rows: apiRows.ts.
 */
import {
  CALL_CAP, CALL_IN, R_CROSS, CALL_TOK, CUM, HITS, HIT_MIN, JOB, K_FIRST, K_HIT, K_NONE, LIM, PREFIX, PRICE, Q_FAIL, R_NOW, R_ROWS, R_USED_TOK, S_OUT, TURN1,
  T_IN1, T_IN2, T_NEW, T_OUT1, T_OUT2, T_PIECES, T_REPEAT, T_COST, T_SCHEMA_SHARE, T_TOTAL_IN, VARY, V_EXPECT, V_FIX, V_OUT, V_ONE, V_OK, V_PARSE, V_REPAIR_IN, V_RES, V_WITHIN, C_OUT, DAY_CACHED, DAY_NONE,
  ci, f3, microOf, msgTok, pc, usd, usd2,
} from './apiStoryData';
import { r5g, r5h, r5p, r6g, r6h, r6p, r7g, r7h, r7p, r8g, r8h, r8p } from './apiRows';
import { Bars, Blocks, COL, Cell, Cols, FILL, Label, Mv, Outline, Say, VBars, dur, tf, useRow } from './ApiKit';
import { Chain, Seg, R } from './SftKit';
import { Card, Note, Pic } from './BertcFit';

/* ================= 5. prompt caching ================= */
type B5 = 'bars' | 'cum' | 'hit';
function B5Bars() {
  const s = useRow();
  const k = 4.4 / K_FIRST;
  const bar = (y: number, name: string, pre: number, total: number, on: boolean) => on && (
    <group>
      <Say x={-4.75} y={y + 0.3} color={COL.slate} size={0.11}>{name}</Say>
      <Blocks x={-4.75} y={y} k={k} h={0.34} parts={[{ n: pre, label: pre > 5000 ? `prefix ${usd(pre)}` : '', fill: pre > 5000 ? FILL.blu : FILL.ok }, { n: microOf(VARY, PRICE.in), label: '', fill: FILL.vio }, { n: C_OUT, label: '', fill: FILL.org }]} />
      <Say x={-4.75 + total * k + 0.08} y={y} color={COL.ink} size={0.12}>{usd(total)}</Say>
    </group>
  );
  return (
    <Pic>
      <Note>one call, three ways: blue = prefix, violet = question, orange = answer (prices assumed)</Note>
      {s(1) && <Say x={-4.75} y={1.6} color={COL.slate} size={0.11}>{`${ci(PREFIX)}-token prefix, ${VARY}-token question, ${S_OUT}-token answer`}</Say>}
      {bar(1.05, 'no cache', microOf(PREFIX, PRICE.in), K_NONE, s(2))}
      {bar(0.35, 'first call: writes the cache', microOf(PREFIX, PRICE.write), K_FIRST, s(3))}
      {bar(-0.35, 'later calls: read the cache', microOf(PREFIX, PRICE.cached), K_HIT, s(4))}
      {s(5) && <Say x={-4.75} y={-0.95} color={COL.grn} size={0.13}>{`each later call saves ${usd(K_NONE - K_HIT)}`}</Say>}
      <Card title="three bills for one call" tone="teal" rows={r5h} />
    </Pic>
  );
}
function B5Cum() {
  const s = useRow();
  const ns = [1, 2, 5, 10], top = CUM(10).none;
  const items = ns.flatMap((n) => [{ v: CUM(n).none, color: '#94a3b8', text: usd(CUM(n).none, 3), name: `${n} call${n > 1 ? 's' : ''}` }, { v: CUM(n).cached, color: COL.grn, text: usd(CUM(n).cached, 3), name: '' }]);
  return (
    <Pic>
      <Note>total spend after n calls: grey = no cache, green = cached prefix</Note>
      {s(0) && <Say x={-4.75} y={1.6} color={COL.slate} size={0.11}>spend after 1, 2, 5 and 10 calls</Say>}
      <VBars x0={-4.4} y0={-1.0} gap={0.66} bw={0.5} k={2.3 / top} size={0.1} show={(i) => (Math.floor(i / 2) === 0 ? s(1) : Math.floor(i / 2) === 1 ? s(2) : s(3))} items={items} />
      {s(1) && <Say x={-4.75} y={-1.5} color={COL.red} size={0.11}>call 1: the write costs more</Say>}
      <Card title="spend over many calls" tone="green" rows={r5p} />
    </Pic>
  );
}
function B5Hit() {
  const s = useRow();
  const k = 2.1 / K_FIRST;
  return (
    <Pic>
      <Note>average cost a call by cache hit rate; the line is the price with no cache</Note>
      {s(1) && <Cell x={-3.3} y={1.45} w={1.5} h={0.3} fill={FILL.bad} text="10:31:07" size={0.1} />}
      {s(1) && <Cell x={-1.2} y={1.45} w={2.5} h={0.3} fill={FILL.blu} text={`the same ${ci(PREFIX)} tokens`} size={0.1} />}
      {s(1) && <Say x={0.2} y={1.45} color={COL.red} size={0.11}>no hit</Say>}
      <VBars x0={-4.2} y0={-1.1} gap={0.9} bw={0.55} k={k} show={() => s(3)} items={HITS.map((q) => ({ v: q.avg, color: q.avg > K_NONE ? COL.red : COL.grn, text: usd(q.avg), name: pc(q.h) }))} />
      {s(2) && <Seg a={[-4.6, -1.1 + K_NONE * k]} b={[0.2, -1.1 + K_NONE * k]} color={COL.ink} width={2} dashed />}
      {s(2) && <Say x={-1.7} y={-1.1 + K_NONE * k + 0.17} color={COL.ink} size={0.1}>{`no cache ${usd(K_NONE)}`}</Say>}
      {s(5) && <Say x={-4.75} y={-1.6} color={COL.vio} size={0.12}>{`break-even hit rate ${f3(HIT_MIN)}`}</Say>}
      {s(6) && <Say x={-4.75} y={-1.9} color={COL.slate} size={0.11}>{`a day: ${usd2(DAY_NONE)} against ${usd2(DAY_CACHED)}`}</Say>}
      <Card title="when caching loses" tone="rose" rows={r5g} />
    </Pic>
  );
}
export function CacheMovie() {
  return <Mv<B5> keys={['bars', 'cum', 'hit']} dur={{ bars: dur(6), cum: dur(4), hit: dur(7) }}
    cap={{ bars: '1 · One call, three bills', cum: '2 · Spend over many calls', hit: '3 · The hit rate decides' }} names={{ bars: '1 by hand', cum: '2 many calls', hit: '3 hit rate' }}
    render={(k) => (k === 'bars' ? <B5Bars /> : k === 'cum' ? <B5Cum /> : <B5Hit />)} />;
}

/* ================= 6. a tool call round trip ================= */
type B6 = 'count' | 'trip' | 'bill';
function B6Count() {
  const s = useRow();
  const k = 5.2 / T_IN2, x0 = -4.75;
  const fills = [FILL.vio, FILL.org, FILL.ok];
  return (
    <Pic>
      <Note>tokens of both calls of one tool round trip (toy tokenizer, assumed)</Note>
      {s(1) && <Say x={x0} y={1.6} color={COL.slate} size={0.11}>call 1</Say>}
      {s(2) && <Blocks x={x0} y={1.25} k={k} h={0.36} parts={[...T_PIECES.map((p, i) => ({ n: p.n, label: i === 1 ? `tool schema ${p.n}` : `${p.role === 'system' ? 'sys' : p.role} ${p.n}`, fill: fills[i] })), { n: 2, label: '', fill: FILL.amb }]} />}
      {s(2) && <Say x={x0 + T_IN1 * k + 0.1} y={1.25} color={COL.ink} size={0.12}>{`${T_IN1} in`}</Say>}
      {s(3) && <Cell x={x0 + 1.5} y={0.65} w={2.9} h={0.34} fill={FILL.amb} text={`tool_use · ${T_OUT1} out`} size={0.1} />}
      {s(4) && <Cell x={x0 + 1.5} y={0.15} w={2.9} h={0.34} fill={FILL.blu} text="your code runs get_order" size={0.1} />}
      {s(5) && <Say x={x0} y={-0.3} color={COL.slate} size={0.11}>call 2</Say>}
      {s(5) && <Blocks x={x0} y={-0.65} k={k} h={0.36} parts={[{ n: T_REPEAT, label: `turn 1 again ${T_REPEAT}`, fill: '#e2e8f0' }, { n: T_NEW, label: `call + result ${T_NEW}`, fill: FILL.amb }, { n: 2, label: '', fill: FILL.amb }]} />}
      {s(6) && <Say x={x0 + T_IN2 * k + 0.1} y={-0.65} color={COL.ink} size={0.12}>{`${T_IN2} in`}</Say>}
      {s(6) && <Cell x={x0 + 1.5} y={-1.25} w={2.9} h={0.34} fill={FILL.ok} text={`end_turn · ${T_OUT2} out`} size={0.1} />}
      <Card title="two calls by hand" tone="violet" rows={r6h} />
    </Pic>
  );
}
function B6Trip() {
  const s = useRow();
  const items = ['question', 'tool_use', 'run it', 'result', 'answer'];
  const w = 1.0, gap = 0.12, x0 = -4.75, cx = (i: number) => x0 + w / 2 + i * (w + gap);
  return (
    <Pic>
      <Note>the round trip: the model asks, your program runs the tool, the model answers</Note>
      <Chain y={1.0} items={items} x0={x0} w={w} gap={gap} colors={[COL.blu, COL.org, COL.slate, COL.vio, COL.grn]} show={(i) => s(i)} />
      {s(1) && <Seg a={[cx(0) - 0.4, 0.62]} b={[cx(1) + 0.4, 0.62]} color={COL.blu} width={2.4} />}
      {s(1) && <Say x={cx(0) - 0.4} y={0.4} color={COL.blu} size={0.11}>{`call 1: ${T_IN1} in, ${T_OUT1} out`}</Say>}
      {s(2) && <Say x={cx(2) - 0.4} y={1.5} color={COL.slate} size={0.11}>in your program</Say>}
      {s(3) && <Seg a={[cx(3) - 0.4, 0.62]} b={[cx(4) + 0.4, 0.62]} color={COL.grn} width={2.4} />}
      {s(3) && <Say x={cx(3) - 0.4} y={0.4} color={COL.grn} size={0.11}>{`call 2: ${T_IN2} in, ${T_OUT2} out`}</Say>}
      {s(4) && <Say x={x0} y={-0.3} color={COL.ink} size={0.12}>the user reads only the last box</Say>}
      <Card title="the round trip" tone="blue" rows={r6p} />
    </Pic>
  );
}
function B6Bill() {
  const s = useRow();
  const k = 5.0 / T_IN2, sch = msgTok(TURN1[1]);
  return (
    <Pic>
      <Note>input of each call; orange = the tool schema, sent again every time</Note>
      {s(0) && <Say x={-4.75} y={1.55} color={COL.slate} size={0.11}>{`two calls: ${T_TOTAL_IN} tokens in in all`}</Say>}
      {s(1) && <Say x={-4.75} y={1.1} color={COL.slate} size={0.11}>call 1</Say>}
      {s(1) && <Blocks x={-4.75} y={0.8} k={k} h={0.34} parts={[{ n: sch, label: `schema ${sch}`, fill: FILL.org }, { n: T_IN1 - sch, label: `rest ${T_IN1 - sch}`, fill: FILL.neu }]} />}
      {s(1) && <Say x={-4.75} y={0.2} color={COL.slate} size={0.11}>call 2</Say>}
      {s(1) && <Blocks x={-4.75} y={-0.1} k={k} h={0.34} parts={[{ n: sch, label: `schema ${sch}`, fill: FILL.org }, { n: T_IN2 - sch, label: `rest ${T_IN2 - sch}`, fill: FILL.neu }]} />}
      {s(2) && <Say x={-4.75} y={-0.7} color={COL.ink} size={0.13}>{`cost ${usd(T_COST)} (assumed prices)`}</Say>}
      {s(3) && <Say x={-4.75} y={-1.1} color={COL.red} size={0.12}>a third round adds all of this history again</Say>}
      {s(1) && <Say x={-4.75} y={-1.5} color={COL.slate} size={0.11}>{`the schema is ${pc(T_SCHEMA_SHARE)} of call 1`}</Say>}
      <Card title="what the round trip costs" tone="amber" rows={r6g} />
    </Pic>
  );
}
export function ToolMovie() {
  return <Mv<B6> keys={['count', 'trip', 'bill']} dur={{ count: dur(7), trip: dur(5), bill: dur(5) }}
    cap={{ count: '1 · Counting both calls', trip: '2 · The round trip', bill: '3 · What it costs' }} names={{ count: '1 by hand', trip: '2 the trip', bill: '3 the bill' }}
    render={(k) => (k === 'count' ? <B6Count /> : k === 'trip' ? <B6Trip /> : <B6Bill />)} />;
}

/* ================= 7. validating structured output ================= */
type B7 = 'one' | 'six' | 'retry';
function B7One() {
  const s = useRow();
  const v = V_RES[V_ONE];
  const chk = (x: number, label: string, ok: boolean, on: boolean) => on && <Cell x={x} y={0.7} w={1.75} h={0.42} fill={ok ? FILL.ok : FILL.bad} text={`${label} ${ok ? '✓' : '✗'}`} size={0.11} />;
  return (
    <Pic>
      <Note>one output, three checks, run as code (the validator is real)</Note>
      {s(0) && <Cell x={-1.9} y={1.4} w={5.2} h={0.44} fill={FILL.neu} text={V_OUT[V_ONE]} size={0.14} />}
      {chk(-3.8, 'parses', v.parse, s(1))}
      {chk(-1.9, 'key there', v.key, s(2))}
      {chk(0.0, 'integer', v.type, s(3))}
      {s(4) && <Cell x={-1.9} y={0.05} w={5.2} h={0.4} fill={FILL.bad} text={`rejected: ${v.why}`} size={0.11} />}
      {s(5) && <Say x={-4.75} y={-0.5} color={COL.slate} size={0.12}>the lookup never runs on a bad value</Say>}
      <Card title="three checks by hand" tone="rose" rows={r7h} />
    </Pic>
  );
}
function B7Six() {
  const s = useRow();
  const names = ['valid', 'string, not int', 'trailing comma', 'wrong key', 'extra key', 'prose around'];
  return (
    <Pic>
      <Note>six made-up outputs against three checks</Note>
      <Cols x={-4.75} top={1.4} lw={1.6} cw={1.15} ch={0.34} labels={names} s={s} cols={[
        { head: 'parses', at: 0, cells: V_RES.map((v) => ({ ...tf(v.parse), at: 0 })) },
        { head: 'key and int', at: 1, cells: V_RES.map((v) => ({ ...tf(v.key && v.type), at: 1 })) },
        { head: 'no extra key', at: 2, cells: V_RES.map((v) => ({ ...tf(v.parse && v.extra), at: 2 })) },
      ]} />
      {s(1) && <Say x={-4.75} y={-0.85} color={COL.org} size={0.12}>{`${V_PARSE} of 6 parse`}</Say>}
      {s(2) && <Say x={-4.75} y={-1.2} color={COL.red} size={0.12}>{`${V_OK} of 6 passes all three`}</Say>}
      <Card title="six outputs" tone="amber" rows={r7p} />
    </Pic>
  );
}
function B7Retry() {
  const s = useRow();
  return (
    <Pic>
      <Note>chance a valid answer arrives within k tries, if each try fails 10% of the time (assumed)</Note>
      {s(0) && <Say x={-4.75} y={1.55} color={COL.slate} size={0.11}>{`each try fails the check ${pc(Q_FAIL)} of the time`}</Say>}
      {s(1) && <Bars x0={-3.0} top={1.1} gap={0.34} W={2.4} h={0.22} max={1} items={[1, 2, 3].map((k) => ({ label: `within ${k}`, v: V_WITHIN(k), color: COL.grn, text: f3(V_WITHIN(k)) }))} />}
      {s(2) && <Say x={-4.75} y={0.0} color={COL.vio} size={0.12}>{`expected tries at most 3: ${f3(V_EXPECT(3))}`}</Say>}
      {s(3) && <Blocks x={-4.75} y={-0.55} k={4.6 / V_REPAIR_IN} h={0.32} parts={[{ n: T_REPEAT, label: `request ${T_REPEAT}`, fill: '#e2e8f0' }, { n: V_REPAIR_IN - T_REPEAT, label: `+ bad output, error ${V_REPAIR_IN - T_REPEAT}`, fill: FILL.bad }]} />}
      {s(3) && <Say x={-4.75} y={-0.95} color={COL.slate} size={0.11}>{`repair call: ${V_REPAIR_IN} tokens in`}</Say>}
      {s(4) && <Say x={-4.75} y={-1.3} color={COL.ink} size={0.11}>{`"${V_FIX}"`}</Say>}
      {s(5) && <Say x={-4.75} y={-1.65} color={COL.red} size={0.12}>after the last try, stop and report the failure</Say>}
      <Card title="repairing" tone="green" rows={r7g} />
    </Pic>
  );
}
export function ValidateMovie() {
  return <Mv<B7> keys={['one', 'six', 'retry']} dur={{ one: dur(6), six: dur(4), retry: dur(6) }}
    cap={{ one: '1 · One output, three checks', six: '2 · Six outputs', retry: '3 · Repairing and retrying' }} names={{ one: '1 by hand', six: '2 six outputs', retry: '3 repair' }}
    render={(k) => (k === 'one' ? <B7One /> : k === 'six' ? <B7Six /> : <B7Retry />)} />;
}

/* ================= 8. rate limits ================= */
type B8 = 'min' | 'gauge' | 'table';
function B8Min() {
  const s = useRow();
  return (
    <Pic>
      <Note>one minute of budget: two limits, the smaller one decides (limits assumed)</Note>
      {s(0) && <Say x={-4.75} y={1.55} color={COL.slate} size={0.11}>{`${LIM.rpm} requests and ${ci(LIM.tpm)} tokens a minute`}</Say>}
      {s(1) && <Blocks x={-4.75} y={1.1} k={0.0025} h={0.34} parts={[{ n: CALL_IN, label: `${ci(CALL_IN)} in`, fill: FILL.blu }, { n: CALL_CAP, label: `cap ${CALL_CAP}`, fill: FILL.amb }]} />}
      {s(1) && <Say x={-4.75 + CALL_TOK * 0.0025 + 0.1} y={1.1} color={COL.ink} size={0.12}>{`${ci(CALL_TOK)} a call`}</Say>}
      {s(2) && <Bars x0={-3.4} top={0.35} gap={0.4} W={2.6} h={0.24} max={LIM.rpm} show={(i) => (i === 0 ? s(2) : s(3))} items={[{ label: 'by requests', v: LIM.rpm, color: COL.blu, text: `${LIM.rpm} calls` }, { label: 'by tokens', v: R_NOW.byTok, color: COL.org, text: `${R_NOW.byTok} calls` }]} />}
      {s(4) && <Say x={-4.75} y={-0.65} color={COL.red} size={0.14}>{`binds: ${R_NOW.calls} calls a minute`}</Say>}
      {s(5) && <Say x={-4.75} y={-1.05} color={COL.slate} size={0.12}>{`${R_NOW.calls} x ${ci(CALL_TOK)} = ${ci(R_USED_TOK)} tokens`}</Say>}
      <Card title="a minute's budget by hand" tone="blue" rows={r8h} />
    </Pic>
  );
}
function B8Gauge() {
  const s = useRow();
  const g = (y: number, name: string, used: number, cap: number, color: string, text: string, on: boolean) => on && (
    <group>
      <Say x={-4.75} y={y + 0.32} color={COL.slate} size={0.11}>{name}</Say>
      <R x={-4.75} y={y - 0.16} w={5.0} h={0.32} color="#e2e8f0" z={0.04} />
      <R x={-4.75} y={y - 0.16} w={(5.0 * used) / cap} h={0.32} color={color} z={0.05} />
      <Say x={-4.75 + (5.0 * used) / cap - 1.5} y={y} color="#ffffff" size={0.11}>{text}</Say>
    </group>
  );
  return (
    <Pic>
      <Note>how much of each limit one minute of this traffic uses</Note>
      {g(1.1, 'requests a minute', R_NOW.calls, LIM.rpm, COL.blu, `${R_NOW.calls} of ${LIM.rpm}`, s(0))}
      {g(0.3, 'tokens a minute', R_USED_TOK, LIM.tpm, COL.org, `${ci(R_USED_TOK)} of ${ci(LIM.tpm)}`, s(1))}
      {s(2) && <Say x={-4.75} y={-0.4} color={COL.red} size={0.13}>the token gauge is full first</Say>}
      {s(3) && <Say x={-4.75} y={-0.85} color={COL.ink} size={0.13}>{`${ci(JOB)} documents: ${R_ROWS[0].min} minutes`}</Say>}
      <Card title="two gauges" tone="amber" rows={r8p} />
    </Pic>
  );
}
function B8Table() {
  const s = useRow();
  return (
    <Pic>
      <Note>smaller calls raise the rate until the request limit binds</Note>
      <Cols x={-4.75} top={1.4} lw={1.5} cw={1.25} ch={0.34} labels={R_ROWS.map((q) => `${ci(q.t)} tokens`)} s={s} cols={[
        { head: 'calls a minute', at: 1, cells: R_ROWS.map((q) => ({ t: String(q.calls), fill: q.binding === 'requests' ? FILL.blu : FILL.amb })) },
        { head: '1,000 documents', at: 2, cells: R_ROWS.map((q) => ({ t: `${q.min} min`, fill: FILL.neu })) },
      ]} />
      {s(3) && <Outline x={-4.75} y={1.4 - 4 * 0.34} w={3.5} h={0.34} color={COL.red} width={2.4} />}
      {s(3) && <Say x={-4.75} y={-1.0} color={COL.red} size={0.12}>{`both limits bind at ${ci(R_CROSS)} tokens a call`}</Say>}
      {s(4) && <Label position={[-4.75, -1.4, 0.1]} size={0.12} color={COL.slate} anchorX="left">amber: tokens bind, blue: requests bind</Label>}
      <Card title="trimming the call" tone="green" rows={r8g} />
    </Pic>
  );
}
export function LimitMovie() {
  return <Mv<B8> keys={['min', 'gauge', 'table']} dur={{ min: dur(6), gauge: dur(4), table: dur(5) }}
    cap={{ min: '1 · One minute of budget', gauge: '2 · Two gauges', table: '3 · Smaller calls, faster job' }} names={{ min: '1 by hand', gauge: '2 gauges', table: '3 call size' }}
    render={(k) => (k === 'min' ? <B8Min /> : k === 'gauge' ? <B8Gauge /> : <B8Table />)} />;
}
