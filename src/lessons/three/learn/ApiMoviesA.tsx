/**
 * Calling-the-LLM-API story movies, part 1: a request as one token sequence, the response and max_tokens, streaming, the cost of a call.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: apiStoryData.ts, rows: apiRows.ts.
 */
import {
  ANS_N, ANS_TOKS, BIG, CAPS, CAP_DEMO, CUT_TEXT, C_CALL, C_IN, C_OUT, DECODE, DROP_AT, FRAMING, IN1, MSGS1, NET, OPEN, OUT_LEN, PREFILL, SW_IN, SW_OUT, S_IN, S_OUT, SYS_TOKS, USER_TOKS, WINDOW, B_SYS, B_USER,
  CALLS_DAY, PRICE, ci, dropT, f2, msgTok, pc, totalT, ttft, usd,
} from './apiStoryData';
import { r1g, r1h, r1p, r2g, r2h, r2p, r3g, r3h, r3p, r4g, r4h, r4p } from './apiRows';
import { Bars, Blocks, COL, Cell, Cols, FILL, Label, Mv, Outline, Say, Toks, VBars, dur, useRow } from './ApiKit';
import { Seg, R } from './SftKit';
import { Card, Note, Pic } from './BertcFit';

const isMark = (t: string) => !/^[A-Za-z0-9']/.test(t);
const sec = (v: number) => `${f2(v, 1)} s`;

/* ================= 1. a request is one token sequence ================= */
type A1 = 'tok' | 'stack' | 'window';
function A1Tok() {
  const s = useRow();
  return (
    <Pic>
      <Note>one message, token by token (a toy tokenizer, assumed)</Note>
      {s(0) && <Say x={-4.75} y={1.5} color={COL.ink} size={0.13}>{`"${MSGS1[1].text}"`}</Say>}
      <Toks x={-4.75} y={0.95} toks={USER_TOKS.map((t) => t.t)} per={8} w={0.62} show={() => s(1)} fill={(i) => (s(3) && isMark(USER_TOKS[i].t) ? FILL.amb : s(2) ? FILL.ok : FILL.neu)} />
      {s(3) && <Say x={-4.75} y={0.55} color={COL.org} size={0.11}>amber: the two marks, one token each</Say>}
      {s(4) && <Blocks x={-4.75} y={0.0} k={0.5} h={0.34} parts={[{ n: 1, label: 'start', fill: FILL.blu }, { n: 1, label: 'role', fill: FILL.blu }, { n: B_USER.total, label: `${B_USER.total} text tokens`, fill: FILL.ok }, { n: 1, label: 'end', fill: FILL.blu }]} />}
      {s(4) && <Say x={-4.75} y={-0.35} color={COL.blu} size={0.12}>{`${B_USER.total} + 3 framing = ${msgTok(MSGS1[1])} tokens`}</Say>}
      {s(5) && <Toks x={-4.75} y={-0.85} toks={['suppor', 't', 'paragr', 'aph']} w={0.7} fill={() => FILL.amb} />}
      {s(5) && <Say x={-1.75} y={-0.85} color={COL.org} size={0.11}>two long words, two tokens each</Say>}
      {s(6) && <Say x={-4.75} y={-1.3} color={COL.vio} size={0.13}>{`system: ${B_SYS.total} + 3 = ${msgTok(MSGS1[0])} tokens`}</Say>}
      <Card title="tokens by hand" tone="blue" rows={r1h} />
    </Pic>
  );
}
function A1Stack() {
  const s = useRow();
  const k = 0.14, u1 = msgTok(MSGS1[0]), u2 = msgTok(MSGS1[1]);
  const parts = [{ n: 3, label: '', fill: FILL.blu }, { n: SYS_TOKS.length, label: `system text ${SYS_TOKS.length}`, fill: FILL.vio }, { n: 3, label: '', fill: FILL.blu }, { n: USER_TOKS.length, label: `user ${USER_TOKS.length}`, fill: FILL.ok }, { n: OPEN, label: '', fill: FILL.amb }];
  return (
    <Pic>
      <Note>the request as one sequence: blue = role markers, amber = the opening of the reply</Note>
      {s(0) && <Say x={-4.75} y={1.5} color={COL.slate}>messages in, one token sequence out of them</Say>}
      <Blocks x={-4.75} y={0.9} k={k} parts={parts} show={(i) => (i < 2 ? s(1) : i < 4 ? s(1) : s(2))} />
      {s(1) && <Say x={-4.75} y={0.5} color={COL.vio} size={0.11}>{`system ${u1}`}</Say>}
      {s(1) && <Say x={-4.75 + (3 + SYS_TOKS.length + 3) * k} y={0.5} color={COL.grn} size={0.11}>{`user ${u2}`}</Say>}
      {s(2) && <Say x={-4.75 + (u1 + u2) * k - 0.1} y={0.5} color={COL.org} size={0.11}>open 2</Say>}
      {s(3) && <Say x={-4.75} y={-0.2} color={COL.blu} size={0.14}>{`${u1} + ${u2} + ${OPEN} = ${IN1} tokens in`}</Say>}
      {s(4) && <Say x={-4.75} y={-0.7} color={COL.ink} size={0.12}>the model sees no roles, only these tokens in order</Say>}
      <Card title="the whole request" tone="teal" rows={r1p} />
    </Pic>
  );
}
function A1Window() {
  const s = useRow();
  const k = 5.2 / 8300, x0 = -4.75;
  return (
    <Pic>
      <Note>input and reply share one window: input + max_tokens must fit (window assumed)</Note>
      {s(0) && <Say x={x0} y={1.72} color={COL.slate}>max_tokens reserves room for the reply</Say>}
      {s(1) && <Outline x={x0} y={0.78} w={WINDOW * k} h={0.44} color={COL.slate} width={2.4} />}
      {s(1) && <Say x={x0} y={1.38} color={COL.slate} size={0.11}>{`window ${ci(WINDOW)}`}</Say>}
      {s(2) && <Blocks x={x0} y={1.0} k={k} h={0.36} parts={[{ n: BIG.sys, label: `${ci(BIG.sys)} in`, fill: FILL.blu }, { n: BIG.cap, label: '', fill: FILL.bad }]} />}
      {s(3) && <Say x={x0} y={0.45} color={COL.red} size={0.12}>{`${ci(BIG.sys)} + ${BIG.cap} = ${ci(BIG.sys + BIG.cap)}: over by ${ci(BIG.sys + BIG.cap - WINDOW)}, refused (400)`}</Say>}
      {s(4) && <Outline x={x0} y={-0.12} w={WINDOW * k} h={0.44} color={COL.slate} width={2.4} />}
      {s(4) && <Blocks x={x0} y={0.1} k={k} h={0.36} parts={[{ n: BIG.sys, label: `${ci(BIG.sys)} in`, fill: FILL.blu }, { n: BIG.fixedCap, label: '', fill: FILL.ok }]} />}
      {s(4) && <Say x={x0} y={-0.5} color={COL.grn} size={0.12}>{`max_tokens ${BIG.fixedCap}: ${ci(BIG.sys + BIG.fixedCap)} fits`}</Say>}
      {s(5) && <Say x={x0} y={-1.0} color={COL.slate} size={0.12}>{`role markers and openers add ${FRAMING} tokens to a request`}</Say>}
      <Card title="a limit on the whole call" tone="amber" rows={r1g} />
    </Pic>
  );
}
export function RequestMovie() {
  return <Mv<A1> keys={['tok', 'stack', 'window']} dur={{ tok: dur(7), stack: dur(5), window: dur(6) }}
    cap={{ tok: '1 · Counting one message by hand', stack: '2 · The request as one sequence', window: '3 · Input plus reply must fit' }} names={{ tok: '1 by hand', stack: '2 the sequence', window: '3 the window' }}
    render={(k) => (k === 'tok' ? <A1Tok /> : k === 'stack' ? <A1Stack /> : <A1Window />)} />;
}

/* ================= 2. the response and max_tokens ================= */
type A2 = 'cut' | 'obj' | 'caps';
function A2Cut() {
  const s = useRow();
  const toks = [...ANS_TOKS.map((t) => t.t), '⟨end⟩'];
  return (
    <Pic>
      <Note>the reply, token by token; the cap stops it after 8 (toy tokenizer, assumed)</Note>
      <Toks x={-4.75} y={1.2} toks={toks} per={8} w={0.62} show={(i) => (i < ANS_N ? s(1) : s(2))} fill={(i) => (i >= ANS_N ? (s(2) ? FILL.blu : FILL.neu) : s(3) ? (i < CAP_DEMO ? FILL.ok : FILL.bad) : FILL.neu)} />
      {s(1) && <Say x={-4.75} y={0.3} color={COL.slate} size={0.11}>{`${ANS_N} text tokens`}</Say>}
      {s(3) && <Say x={-4.75} y={-0.1} color={COL.red} size={0.11}>{`red: never generated, the cap of ${CAP_DEMO} stopped it`}</Say>}
      {s(4) && <Say x={-4.75} y={-0.55} color={COL.ink} size={0.12}>{`kept: "${CUT_TEXT}"`}</Say>}
      {s(5) && <Cell x={-3.35} y={-1.1} w={2.8} h={0.34} fill={FILL.bad} text={`stop_reason: max_tokens · out ${CAP_DEMO}`} size={0.1} />}
      {s(6) && <Cell x={-0.35} y={-1.1} w={2.5} h={0.34} fill={FILL.ok} text={`cap ${ANS_N + 1}: end_turn`} size={0.1} />}
      <Card title="a cut reply by hand" tone="rose" rows={r2h} />
    </Pic>
  );
}
function A2Obj() {
  const s = useRow();
  const row = (y: number, name: string, val: string, fill: string, on: boolean) => on && (
    <group>
      <Say x={-4.75} y={y} color={COL.slate} size={0.12}>{name}</Say>
      <Cell x={-1.35} y={y} w={4.4} h={0.38} fill={fill} text={val} size={0.1} />
    </group>
  );
  return (
    <Pic>
      <Note>the response object of the cut call: three fields matter</Note>
      {s(0) && <Say x={-4.75} y={1.5} color={COL.ink} size={0.13}>response</Say>}
      {row(1.0, 'content', `"${CUT_TEXT}"`, FILL.neu, s(1))}
      {row(0.45, 'stop_reason', 'max_tokens', FILL.bad, s(2))}
      {row(-0.1, 'usage', `in ${IN1} · out ${CAP_DEMO}`, FILL.blu, s(3))}
      {s(4) && <Say x={-4.75} y={-0.7} color={COL.org} size={0.12}>the text alone cannot tell you it was cut</Say>}
      <Card title="the response, field by field" tone="blue" rows={r2p} />
    </Pic>
  );
}
function A2Caps() {
  const s = useRow();
  const at = (i: number) => (i < 3 ? 1 : i - 1);
  return (
    <Pic>
      <Note>the JSON answer cut at six different caps</Note>
      {s(0) && <Say x={-4.75} y={1.6} color={COL.slate} size={0.11}>{`answer ${CAPS[4].cap} tokens, ${CAPS[5].cap} with the end token`}</Say>}
      <Cols x={-4.75} top={1.1} lw={1.0} cw={1.3} ch={0.36} labels={CAPS.map((c) => `cap ${c.cap}`)} s={s} cols={[
        { head: 'JSON.parse', at: 1, cells: CAPS.map((c, i) => ({ t: c.parses ? 'works' : 'fails', fill: c.parses ? FILL.ok : FILL.bad, at: at(i) })) },
        { head: 'stop_reason', at: 1, cells: CAPS.map((c, i) => ({ t: c.stop, fill: c.stop === 'end_turn' ? FILL.ok : FILL.amb, at: at(i) })) },
        { head: 'tokens out', at: 1, cells: CAPS.map((c, i) => ({ t: String(c.out), fill: FILL.neu, at: at(i) })) },
      ]} />
      {s(5) && <Say x={-4.75} y={-1.2} color={COL.red} size={0.12}>never parse before you read stop_reason</Say>}
      <Card title="every cap, same answer" tone="amber" rows={r2g} />
    </Pic>
  );
}
export function ResponseMovie() {
  return <Mv<A2> keys={['cut', 'obj', 'caps']} dur={{ cut: dur(7), obj: dur(5), caps: dur(6) }}
    cap={{ cut: '1 · One reply, cut at 8 tokens', obj: '2 · The response object', caps: '3 · Six caps on a JSON answer' }} names={{ cut: '1 by hand', obj: '2 the object', caps: '3 all caps' }}
    render={(k) => (k === 'cut' ? <A2Cut /> : k === 'obj' ? <A2Obj /> : <A2Caps />)} />;
}

/* ================= 3. streaming ================= */
type A3 = 'time' | 'bars' | 'sweep';
const TX = (t: number) => -4.75 + t * 0.66; // x of a time in seconds
function A3Time() {
  const s = useRow();
  const net = NET, pre = S_IN / PREFILL, dec = S_OUT / DECODE;
  const y = 0.6;
  return (
    <Pic>
      <Note>one call on a time axis in seconds (speeds assumed)</Note>
      {s(0) && <Say x={-4.75} y={1.55} color={COL.slate} size={0.11}>{`network ${net} s · prefill ${ci(PREFILL)}/s · decode ${DECODE}/s`}</Say>}
      {s(2) && <R x={TX(0)} y={y - 0.18} w={net * 0.66} h={0.36} color="#94a3b8" z={0.05} />}
      {s(2) && <R x={TX(net)} y={y - 0.18} w={pre * 0.66} h={0.36} color={COL.blu} z={0.05} />}
      {s(2) && <Say x={TX(net)} y={y - 0.45} color={COL.blu} size={0.1}>{`prefill ${f2(pre, 1)}`}</Say>}
      {s(3) && <Seg a={[TX(net + pre), y - 0.35]} b={[TX(net + pre), y + 0.5]} color={COL.red} width={2.4} />}
      {s(3) && <Say x={TX(net + pre) + 0.05} y={y + 0.5} color={COL.red} size={0.11}>{`first token ${sec(ttft(S_IN))}`}</Say>}
      {s(4) && <R x={TX(net + pre)} y={y - 0.18} w={dec * 0.66} h={0.36} color={COL.grn} z={0.05} />}
      {s(4) && <Say x={TX(2.6)} y={y - 0.45} color={COL.grn} size={0.1}>{`decode ${f2(dec, 1)}`}</Say>}
      {s(5) && <Seg a={[TX(totalT(S_IN, S_OUT)), y - 0.35]} b={[TX(totalT(S_IN, S_OUT)), y + 0.3]} color={COL.ink} width={2.4} />}
      {s(5) && <Say x={TX(totalT(S_IN, S_OUT)) - 1.5} y={y + 0.4} color={COL.ink} size={0.11}>{`done at ${sec(totalT(S_IN, S_OUT))}`}</Say>}
      {s(6) && <Say x={-4.75} y={-0.5} color={COL.ink} size={0.12}>{`without streaming the first text shows at ${sec(totalT(S_IN, S_OUT))}`}</Say>}
      {s(6) && <Say x={-4.75} y={-0.85} color={COL.grn} size={0.12}>{`with streaming it starts at ${sec(ttft(S_IN))}`}</Say>}
      <Card title="time to first token" tone="teal" rows={r3h} />
    </Pic>
  );
}
function A3Bars() {
  const s = useRow();
  const T = totalT(S_IN, S_OUT), w = (v: number) => v * 0.66, y1 = 1.1, y2 = 0.2;
  return (
    <Pic>
      <Note>what the reader sees over time, same call with and without streaming</Note>
      {s(0) && [0, 2, 4, 6].map((t) => <Say key={t} x={TX(t) - 0.04} y={-0.45} color={COL.slate} size={0.1}>{`${t}s`}</Say>)}
      {s(0) && <Say x={-4.75} y={1.6} color={COL.slate} size={0.11}>not streaming</Say>}
      {s(1) && <R x={TX(0)} y={y1 - 0.17} w={w(T)} h={0.34} color="#e2e8f0" z={0.05} />}
      {s(1) && <Label position={[TX(T / 2), y1, 0.1]} size={0.11} color={COL.slate}>blank page</Label>}
      {s(1) && <Cell x={TX(T) + 0.35} y={y1} w={0.7} h={0.34} fill={FILL.ok} text="all text" size={0.09} />}
      {s(2) && <Say x={-4.75} y={0.7} color={COL.slate} size={0.11}>streaming</Say>}
      {s(2) && <R x={TX(0)} y={y2 - 0.17} w={w(ttft(S_IN))} h={0.34} color="#e2e8f0" z={0.05} />}
      {s(2) && <R x={TX(ttft(S_IN))} y={y2 - 0.17} w={w(T - ttft(S_IN))} h={0.34} color={COL.grn} z={0.05} />}
      {s(2) && <Label position={[TX((T + ttft(S_IN)) / 2), y2, 0.1]} size={0.11} color="#ffffff">text arriving</Label>}
      {s(3) && <Seg a={[TX(ttft(S_IN)), -0.2]} b={[TX(T), -0.2]} color={COL.grn} width={2.2} />}
      {s(3) && <Say x={TX(ttft(S_IN)) + 0.6} y={-0.75} color={COL.grn} size={0.11}>{`${sec(T - ttft(S_IN))} of reading`}</Say>}
      {s(4) && <Say x={-4.75} y={-1.2} color={COL.slate} size={0.12}>same tokens, same bill, shorter felt wait</Say>}
      <Card title="what streaming changes" tone="green" rows={r3p} />
    </Pic>
  );
}
function A3Sweep() {
  const s = useRow();
  return (
    <Pic>
      <Note>first-token time grows with the prompt; total time with the answer</Note>
      {s(0) && <Say x={-4.75} y={1.55} color={COL.slate} size={0.11}>time to first token, by prompt size</Say>}
      {s(0) && <Bars x0={-3.1} top={1.25} gap={0.32} W={2.4} h={0.2} max={totalT(S_IN, 1000)} items={SW_IN.map((q) => ({ label: `${ci(q.tin)} in`, v: q.ttft, color: COL.blu, text: sec(q.ttft) }))} />}
      {s(1) && <Say x={-4.75} y={-0.2} color={COL.slate} size={0.11}>total time, by answer length (6,400 in)</Say>}
      {s(1) && <Bars x0={-3.1} top={-0.5} gap={0.32} W={2.4} h={0.2} max={totalT(S_IN, 1000)} items={SW_OUT.map((q) => ({ label: `${ci(q.tout)} out`, v: q.total, color: COL.grn, text: sec(q.total) }))} />}
      {s(4) && <Say x={-4.75} y={-1.6} color={COL.red} size={0.11}>{`a drop at token ${DROP_AT} (${sec(dropT)}): keep the text or start over?`}</Say>}
      <Card title="first token against total" tone="violet" rows={r3g} />
    </Pic>
  );
}
export function StreamMovie() {
  return <Mv<A3> keys={['time', 'bars', 'sweep']} dur={{ time: dur(7), bars: dur(5), sweep: dur(6) }}
    cap={{ time: '1 · One call on a time axis', bars: '2 · With and without streaming', sweep: '3 · What moves each time' }} names={{ time: '1 by hand', bars: '2 two ways', sweep: '3 what moves' }}
    render={(k) => (k === 'time' ? <A3Time /> : k === 'bars' ? <A3Bars /> : <A3Sweep />)} />;
}

/* ================= 4. the cost of a call ================= */
type A4 = 'bill' | 'tok' | 'long';
function A4Bill() {
  const s = useRow();
  const k = 5.2 / C_CALL;
  return (
    <Pic>
      <Note>dollars of one call at the assumed prices ($3 in, $15 out a million tokens)</Note>
      {s(0) && <Say x={-4.75} y={1.5} color={COL.slate} size={0.12}>{`${ci(S_IN)} tokens in · ${S_OUT} tokens out`}</Say>}
      {s(2) && <Blocks x={-4.75} y={0.9} k={k} h={0.42} parts={[{ n: C_IN, label: `in ${usd(C_IN)}`, fill: FILL.blu }]} />}
      {s(3) && <Blocks x={-4.75 + C_IN * k} y={0.9} k={k} h={0.42} parts={[{ n: C_OUT, label: usd(C_OUT), fill: FILL.org }]} />}
      {s(4) && <Say x={-4.75} y={0.35} color={COL.ink} size={0.14}>{`one call ${usd(C_CALL)}`}</Say>}
      {s(5) && <Say x={-4.75} y={-0.2} color={COL.red} size={0.13}>{`${ci(CALLS_DAY)} calls a day: $${ci((C_CALL * CALLS_DAY) / 1e6)}`}</Say>}
      <Card title="a call's price by hand" tone="amber" rows={r4h} />
    </Pic>
  );
}
function A4Tok() {
  const s = useRow();
  return (
    <Pic>
      <Note>the same call twice: counted in tokens, then in dollars</Note>
      {s(0) && <Say x={-4.75} y={1.5} color={COL.slate} size={0.11}>tokens</Say>}
      {s(0) && <Blocks x={-4.75} y={1.15} k={5.2 / (S_IN + S_OUT)} h={0.34} parts={[{ n: S_IN, label: `${ci(S_IN)} in`, fill: FILL.blu }, { n: S_OUT, label: '', fill: FILL.org }]} />}
      {s(1) && <Say x={-4.75} y={0.65} color={COL.slate} size={0.11}>dollars</Say>}
      {s(1) && <Blocks x={-4.75} y={0.3} k={5.2 / C_CALL} h={0.34} parts={[{ n: C_IN, label: `in ${pc(C_IN / C_CALL)}`, fill: FILL.blu }, { n: C_OUT, label: pc(C_OUT / C_CALL), fill: FILL.org }]} />}
      {s(2) && <Say x={-4.75} y={-0.35} color={COL.org} size={0.13}>{`an output token costs ${PRICE.out / PRICE.in} input tokens here`}</Say>}
      {s(3) && <Say x={-4.75} y={-0.8} color={COL.ink} size={0.12}>read your bill in dollars, not in tokens</Say>}
      <Card title="tokens against dollars" tone="blue" rows={r4p} />
    </Pic>
  );
}
function A4Long() {
  const s = useRow();
  const top = OUT_LEN[3].cost;
  return (
    <Pic>
      <Note>dollars of one call by answer length, same 6,400-token prompt</Note>
      {s(0) && <Say x={-4.75} y={1.55} color={COL.slate} size={0.11}>{`answers of ${OUT_LEN.map((q) => ci(q.tout)).join(', ')} tokens`}</Say>}
      {s(1) && <VBars x0={-4.2} y0={-1.0} gap={1.25} bw={0.6} k={2.3 / top} items={OUT_LEN.map((q, i) => ({ v: q.cost, color: [COL.blu, COL.blu, COL.org, COL.red][i], text: usd(q.cost), name: `${ci(q.tout)} out` }))} />}
      {s(2) && <Say x={-4.75} y={-1.5} color={COL.red} size={0.11}>{`at ${ci(OUT_LEN[3].tout)} out, ${pc(OUT_LEN[3].outShare)} of the bill is output`}</Say>}
      <Card title="longer answers" tone="rose" rows={r4g} />
    </Pic>
  );
}
export function CostMovie() {
  return <Mv<A4> keys={['bill', 'tok', 'long']} dur={{ bill: dur(6), tok: dur(4), long: dur(6) }}
    cap={{ bill: '1 · Pricing one call', tok: '2 · Tokens against dollars', long: '3 · Longer answers' }} names={{ bill: '1 by hand', tok: '2 two views', long: '3 long answers' }}
    render={(k) => (k === 'bill' ? <A4Bill /> : k === 'tok' ? <A4Tok /> : <A4Long />)} />;
}
