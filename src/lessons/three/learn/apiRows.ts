/**
 * The card rows of the calling-the-LLM-API story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: apiStoryData.ts. Per step: h = the arithmetic on one concrete example, p = the picture, g = the general view.
 */
import {
  PICK, ANSWER, ANS_N, BIG, BREAK_N, CALLS_DAY, CALL_CAP, CALL_IN, CALL_TOK, CAPS, CAP_DEMO, CEILS, CUM, CUM_ROWS, CUT_TEXT, C_CALL, C_DAY, C_IN, C_LONG, C_OUT, DAY_CACHED, DAY_NONE, DECODE, DROP_AT, E_START, E_TOTAL, E_TRIES,
  END_TOK, FRAME, FRAMING, FULL_COST, HITS, HIT_MIN, IN1, JOB, JSON_N, K_FIRST, K_HIT, K_NONE, LIM, MEM, NET, OPEN, OUT_LEN, OUT_X, PER_TURN, PREFILL, PREFIX, PRICE, Q_FAIL, RAN_P, REFUND, RETRY, RT, N_SEEDS,
  R_CROSS, R_NOW, R_ROWS, R_USED_TOK, SAVE_EACH, SRV, SUM_COST, SW_IN, SW_OUT, S_IN, S_OUT, TOT_ALONE, TOT_FULL, TOT_SUM, TOT_TRIM, TO, TO_EXP_OUT, TO_EXP_RAN, TO_MAX_OUT, TO_N, TO_OUT, TO_P, TO_RAN, TO_WORST,
  TRIM_COST, TR_J, TR_WAITS, T_COST, T_IN1, T_IN2, T_NEW, T_OUT1, T_OUT2, T_PIECES, T_REPEAT, T_SCHEMA_SHARE, T_TOTAL_IN, T_TOTAL_OUT, USER, VARY, V_EXPECT, V_FIX, V_OK, V_ONE, V_OUT, V_PARSE, V_REPAIR_IN, V_RES,
  V_WITHIN, WALL_TURN, WINDOW, B_SYS, B_USER, MSGS1, msgTok, ci, dropT, f2, f3, inFull, inTrim, pc, totalT, ttft, usd, usd2,
} from './apiStoryData';

const u1 = msgTok(MSGS1[0]), u2 = msgTok(MSGS1[1]);
const T = (n: number) => f2(n, 1);

/* ================= 1. a request is one token sequence ================= */
export const r1h = [
  `user text (made up): "${USER}"`,
  'toy tokenizer (assumed): 6 letters a token, a mark is a token',
  `${B_USER.words} words, none over 6 letters: ${B_USER.words} tokens`,
  `the marks "?" and ".": ${B_USER.marks} more tokens`,
  `text ${B_USER.total} + ${FRAME} framing (assumed) = ${u2} tokens`,
  `system text: ${B_SYS.words} words, "support" and "paragraph" split: +${B_SYS.extra}`,
  `${B_SYS.words} + ${B_SYS.extra} + ${B_SYS.marks} marks = ${B_SYS.total}; plus ${FRAME} framing = ${u1} tokens`,
];
export const r1p = [
  'the request is a list of messages, each with a role',
  `system ${u1} + user ${u2} = ${u1 + u2} tokens`,
  `plus ${OPEN} tokens that open the reply (assumed)`,
  `${u1} + ${u2} + ${OPEN} = ${IN1} tokens in`,
  'the model reads one sequence: roles are only markers inside it',
];
export const r1g = [
  'max_tokens caps the reply only; input and reply share a window',
  `window (assumed): ${ci(WINDOW)} tokens; rule: input + max_tokens <= window`,
  `${ci(BIG.sys)} + ${BIG.cap} = ${ci(BIG.sys + BIG.cap)} > ${ci(WINDOW)}: the request is refused`,
  'a refusal is a 400: do not retry the same request',
  `fix: max_tokens ${BIG.fixedCap} gives ${ci(BIG.sys + BIG.fixedCap)}, or trim the prompt`,
  `framing is ${FRAMING} of this request's ${IN1} tokens: small, not zero`,
];

/* ================= 2. the response and max_tokens ================= */
export const r2h = [
  `"${ANSWER}"`,
  `${ANS_N} tokens of text by the toy tokenizer`,
  `+ ${END_TOK} end-of-answer token (assumed) = ${ANS_N + END_TOK} output tokens`,
  `max_tokens ${CAP_DEMO}: the model is stopped after ${CAP_DEMO} tokens`,
  `text kept: "${CUT_TEXT}"`,
  `stop_reason is max_tokens, usage shows ${CAP_DEMO} out`,
  `max_tokens ${ANS_N + END_TOK} or more lets the end token fit: end_turn`,
];
export const r2p = [
  `the ${ANS_N} text tokens, then the end token`,
  `a cap of ${CAP_DEMO} cuts after token ${CAP_DEMO}`,
  'the cut text reads like a normal answer, only shorter',
  'only stop_reason says it was cut',
  'you pay for the tokens that were produced',
];
export const r2g = [
  `a JSON answer: ${JSON_N} text tokens, ${JSON_N + END_TOK} with the end token`,
  `cap ${CAPS[0].cap}, ${CAPS[1].cap}, ${CAPS[2].cap}: JSON.parse fails every time`,
  `cap ${CAPS[3].cap}: only the last brace is missing, still fails`,
  `cap ${CAPS[4].cap}: the text is whole and parses, yet stop is max_tokens`,
  `cap ${CAPS[5].cap}: the end token fits, stop is end_turn`,
  'check stop_reason before you parse anything',
];

/* ================= 3. streaming ================= */
export const r3h = [
  `assumed: network ${NET} s, input ${ci(PREFILL)} tokens/s, output ${DECODE} tokens/s`,
  `a call with ${ci(S_IN)} tokens in and ${S_OUT} out`,
  `prefill: ${ci(S_IN)} / ${ci(PREFILL)} = ${T(S_IN / PREFILL)} s`,
  `first token: ${NET} + ${T(S_IN / PREFILL)} = ${T(ttft(S_IN))} s`,
  `decoding: ${S_OUT} / ${DECODE} = ${T(S_OUT / DECODE)} s`,
  `total: ${T(ttft(S_IN))} + ${T(S_OUT / DECODE)} = ${T(totalT(S_IN, S_OUT))} s`,
  `no streaming: first text at ${T(totalT(S_IN, S_OUT))} s; streaming: at ${T(ttft(S_IN))} s`,
];
export const r3p = [
  'both bars end at the same total time',
  `streaming shows the first words at ${T(ttft(S_IN))} s`,
  `then about ${DECODE} tokens appear every second`,
  `a reader sees ${T(totalT(S_IN, S_OUT) - ttft(S_IN))} s of text arriving, not a blank wait`,
  'the work done is the same; the wait feels shorter',
];
export const r3g = [
  `first token by prompt: ${[0, 2, 3].map((i) => `${ci(SW_IN[i].tin)} in ${T(SW_IN[i].ttft)} s`).join(', ')}`,
  `total by answer: ${SW_OUT.map((q) => `${ci(q.tout)} out ${T(q.total)} s`).join(', ')}`,
  `a long wait for the first token: a big prompt or a queue`,
  `a slow stream afterwards: decode speed or server load`,
  `if the stream drops at token ${DROP_AT}: ${T(dropT)} s, ${DROP_AT} tokens in hand`,
  'keep or retry? decide before it happens; usage arrives only at the end',
];

/* ================= 4. cost of a call ================= */
export const r4h = [
  `prices per million tokens (assumed): in $${PRICE.in}, out $${PRICE.out}`,
  `the call: ${ci(S_IN)} tokens in, ${S_OUT} tokens out`,
  `in: ${ci(S_IN)} x ${PRICE.in} / 1,000,000 = ${usd(C_IN)}`,
  `out: ${S_OUT} x ${PRICE.out} / 1,000,000 = ${usd(C_OUT)}`,
  `one call: ${usd(C_IN)} + ${usd(C_OUT)} = ${usd(C_CALL)}`,
  `${ci(CALLS_DAY)} calls a day (assumed): ${usd2(C_DAY)}`,
];
export const r4p = [
  `input is ${pc(C_IN / C_CALL)} of the bill here, output ${pc(C_OUT / C_CALL)}`,
  `but output is ${S_OUT} tokens against ${ci(S_IN)}`,
  `each output token costs ${OUT_X} input tokens (assumed prices)`,
  'the bar is the dollars, not the tokens',
];
export const r4g = [
  `same prompt, answers of ${OUT_LEN.map((q) => ci(q.tout)).join(', ')} tokens`,
  `cost a call: ${OUT_LEN.map((q) => usd(q.cost)).join(', ')}`,
  `at ${ci(OUT_LEN[3].tout)} out the answer is ${pc(OUT_LEN[3].outShare)} of the cost`,
  `${ci(OUT_LEN[3].tout)} out: ${usd(C_LONG)} a call, ${usd2((C_LONG * CALLS_DAY) / 1e6)} a day`,
  'a max_tokens cap is also a cost cap',
  'read the current price page: these prices are placeholders',
];

/* ================= 5. prompt caching ================= */
export const r5h = [
  `prefix ${ci(PREFIX)} tokens, question ${VARY}, answer ${S_OUT} (assumed)`,
  `prices (assumed): read $${PRICE.cached.toFixed(2)}, write $${PRICE.write}, normal $${PRICE.in}`,
  `no cache: ${ci(PREFIX + VARY)} x ${PRICE.in} + ${S_OUT} x ${PRICE.out} = ${usd(K_NONE)}`,
  `first call writes: ${usd(K_FIRST)}`,
  `later calls read: ${ci(PREFIX)} x ${PRICE.cached} + ${VARY} x ${PRICE.in} + ${usd(C_OUT)} = ${usd(K_HIT)}`,
  `each later call saves ${usd(K_NONE)} - ${usd(K_HIT)} = ${usd(SAVE_EACH)}`,
];
export const r5p = [
  `spend after ${CUM_ROWS.slice(0, 4).map((q) => q.n).join(', ')} calls, with and without`,
  `call 1: cached ${usd(CUM(1).cached)} against ${usd(CUM(1).none)} (a loss)`,
  `call ${BREAK_N}: ${usd(CUM(BREAK_N).cached)} against ${usd(CUM(BREAK_N).none)}: ahead`,
  `after 10 calls: ${usd(CUM(10).cached, 3)} against ${usd(CUM(10).none, 3)}`,
];
export const r5g = [
  'a cache hit needs the same prefix, byte for byte',
  'a timestamp or user id at the start of the prompt breaks it',
  `a miss pays the write price: ${usd(K_FIRST)} a call, worse than ${usd(K_NONE)}`,
  `at hit rate ${HITS.map((q) => pc(q.h)).join(', ')}`,
  `average cost a call: ${HITS.map((q) => usd(q.avg)).join(', ')}`,
  `break-even hit rate: ${f3(HIT_MIN)} (about ${pc(HIT_MIN)})`,
  `a day: ${usd2(DAY_NONE)} without, ${usd2(DAY_CACHED)} with all hits`,
];

/* ================= 6. a tool call round trip ================= */
export const r6h = [
  'turn 1 sends: system text, the tool schema, the question',
  `system ${T_PIECES[0].n}, tool schema ${T_PIECES[1].n}, user ${T_PIECES[2].n} tokens (with framing)`,
  `${T_PIECES[0].n} + ${T_PIECES[1].n} + ${T_PIECES[2].n} + ${OPEN} opener = ${T_IN1} tokens in`,
  `the model asks for the tool: ${T_OUT1} tokens out, stop is tool_use`,
  'your code runs get_order and gets the order status',
  `turn 2 sends turn 1 again: ${T_REPEAT} tokens, plus the call and result: ${T_NEW}`,
  `${T_REPEAT} + ${T_NEW} + ${OPEN} = ${T_IN2} in; final answer ${T_OUT2} out, end_turn`,
];
export const r6p = [
  'five steps, two model calls, one run of your own code',
  `call 1: ${T_IN1} in, ${T_OUT1} out`,
  'the tool runs in your program, not in the model',
  `call 2: ${T_IN2} in, ${T_OUT2} out`,
  'the user sees only the last message',
];
export const r6g = [
  `two calls: ${T_IN1} + ${T_IN2} = ${T_TOTAL_IN} in, ${T_OUT1} + ${T_OUT2} = ${T_TOTAL_OUT} out`,
  `the schema is ${pc(T_SCHEMA_SHARE)} of turn 1 and is sent again every call`,
  `cost at the assumed prices: ${usd(T_COST)}`,
  'every extra tool round adds the whole history again',
  'the model proposes; your code decides whether to run it',
];

/* ================= 7. structured output validation ================= */
export const r7h = [
  `the model returns ${V_OUT[V_ONE]}`,
  'check 1, does it parse: JSON.parse works, yes',
  'check 2, is the key order_id there: yes',
  'check 3, is it an integer: "4417" is text, no',
  `result: ${V_RES[V_ONE].why}; the order lookup must not run`,
  'tool code rejects it instead of guessing',
];
export const r7p = [
  `six made-up outputs, three checks each, ${V_PARSE} parse`,
  `only ${V_OK} of 6 passes every check`,
  `${V_PARSE - V_OK} parse and still fail: a wrong type, a missing or extra key`,
  'the check is code, not a request to the model',
];
export const r7g = [
  `assume ${pc(Q_FAIL)} of attempts fail the check, independent (assumed)`,
  `within 1 try ${f3(V_WITHIN(1))}, within 2 ${f3(V_WITHIN(2))}, within 3 ${f3(V_WITHIN(3))}`,
  `expected attempts with a limit of 3: ${f3(V_EXPECT(3))}`,
  `a repair call sends the error too: ${V_REPAIR_IN} tokens in`,
  `"${V_FIX}" is part of it`,
  'cap the repairs, then fail loudly',
];

/* ================= 8. rate limits ================= */
export const r8h = [
  `limits (assumed): ${LIM.rpm} requests a minute, ${ci(LIM.tpm)} tokens a minute`,
  `a call counts ${ci(CALL_IN)} in + ${CALL_CAP} output cap = ${ci(CALL_TOK)} tokens`,
  `by requests: ${LIM.rpm} calls a minute`,
  `by tokens: ${ci(LIM.tpm)} / ${ci(CALL_TOK)} = ${f2(LIM.tpm / CALL_TOK)}, so ${R_NOW.byTok}`,
  `the smaller one binds: ${R_NOW.calls} calls a minute`,
  `tokens used: ${R_NOW.calls} x ${ci(CALL_TOK)} = ${ci(R_USED_TOK)} of ${ci(LIM.tpm)}`,
];
export const r8p = [
  `requests: ${R_NOW.calls} of ${LIM.rpm} used`,
  `tokens: ${ci(R_USED_TOK)} of ${ci(LIM.tpm)} used`,
  'the token bar is nearly full: it is the limit that binds',
  `${ci(JOB)} documents: ${ci(JOB)} / ${R_NOW.calls} = ${f2(JOB / R_NOW.calls, 1)}, so ${R_ROWS[0].min} minutes`,
];
export const r8g = [
  `tokens a call: ${R_ROWS.map((q) => ci(q.t)).join(', ')}`,
  `calls a minute: ${R_ROWS.map((q) => q.calls).join(', ')}`,
  `the ${ci(JOB)}-document job: ${R_ROWS.map((q) => q.min).join(', ')} minutes`,
  `at ${ci(R_CROSS)} tokens a call both limits bind; below it requests do`,
  'trimming prompt and cap beats asking for a higher limit first',
];

/* ================= 9. retries, backoff and jitter ================= */
export const r9h = [
  `${RETRY.clients} clients send at t = 0; the server serves ${SRV.cap} a second (assumed)`,
  `full jitter: wait is random between 0 and the ceiling, ${CEILS.slice(0, 4).join(', ')}, ...`,
  `client ${PICK}: sent at ${TR_J.map((a) => f2(a.t, 1)).join(', ')} s`,
  `waits drawn: ${TR_WAITS.map((w) => f2(w.wait, 2)).join(', ')} s, ceilings ${TR_WAITS.map((w) => w.ceil).join(', ')}`,
  `three 429s, then accepted at ${f2(E_START, 1)} s`,
  `the answer takes ${SRV.latency} s more: done at ${f2(E_START + SRV.latency, 1)} s`,
];
export const r9p = [
  `${RETRY.clients} clients, ${N_SEEDS} seeded runs, up to ${RETRY.max} retries each`,
  `no retry: ${pc(RT.none.success)} succeed`,
  `fixed 1 s: ${pc(RT.fixed.success)}, busiest second ${f2(RT.fixed.busiest, 0)} requests`,
  `backoff, no jitter: ${pc(RT.exp.success)}, p95 ${f2(RT.exp.p95Lat, 1)} s`,
  `full jitter: ${pc(RT.jitter.success, 2)}, busiest second ${f2(RT.jitter.busiest, 0)}`,
];
export const r9g = [
  `mean wait of a success: ${f2(RT.fixed.meanLat, 1)} s fixed, ${f2(RT.exp.meanLat, 1)} backoff, ${f2(RT.jitter.meanLat, 1)} jitter`,
  `requests sent: ${f2(RT.fixed.sent, 0)} fixed, ${f2(RT.exp.sent, 0)} backoff, ${f2(RT.jitter.sent, 0)} jitter`,
  `p95 wait: ${f2(RT.fixed.p95Lat, 1)} s fixed, ${f2(RT.exp.p95Lat, 1)} backoff, ${f2(RT.jitter.p95Lat, 1)} jitter`,
  `jitter lost clients in a bad run: worst run ${pc(RT.jitter.worstSuccess, 1)}`,
  `fixed 1 s did as well here: the toy server drains steadily`,
  'jitter flattens the peak: the point when many clients fail together',
  'cap the tries; a 400 is never retried',
];

/* ================= 10. timeouts and idempotency ================= */
export const r10h = [
  `a refund call of $${REFUND}, timeout ${TO.limit} s (assumed)`,
  `${ci(TO_N)} calls; ${pc(TO_P)} time out (assumed): ${ci(TO_EXP_OUT)} expected`,
  `${pc(RAN_P)} of timed-out calls had already run (assumed): ${f2(TO_EXP_RAN, 0)}`,
  `retrying blind: ${f2(TO_EXP_RAN, 0)} refunds twice = $${ci(TO_EXP_RAN * REFUND)} expected`,
  `seeded run: ${TO_OUT} timeouts, ${TO_RAN} had run: $${ci(TO_RAN * REFUND)} paid twice`,
  `with an idempotency key: ${TO_RAN} replays, 0 double refunds`,
];
export const r10p = [
  'the client sends the call and waits',
  'the server runs it but the reply is lost',
  'at the timeout the client cannot tell which happened',
  'blind retry: the refund runs again',
  'keyed retry: the server returns the first result',
];
export const r10g = [
  `worst wait: ${TO.attempts} x ${TO.limit} + ${TO.waits.join(' + ')} = ${TO_WORST} s`,
  `a ${TO.limit} s timeout covers about ${ci(TO_MAX_OUT)} output tokens, not streaming`,
  `(${TO.limit} - ${T(ttft(S_IN))}) x ${DECODE} = ${ci(TO_MAX_OUT)}`,
  'one key per logical operation, reused on every retry',
  'plain text generation is safe to repeat; tool side effects are not',
];

/* ================= 11. conversation memory ================= */
export const r11h = [
  `system ${MEM.sys}, question ${MEM.user}, answer ${MEM.asst} tokens (assumed)`,
  `turn 1 sends ${MEM.sys} + ${MEM.user} = ${inFull(1)} tokens`,
  `turn 2 adds the old pair: ${MEM.sys} + ${PER_TURN} + ${MEM.user} = ${inFull(2)}`,
  `turn 3: ${inFull(3)}; each turn adds ${PER_TURN}`,
  `turn 20: ${MEM.sys} + 19 x ${PER_TURN} + ${MEM.user} = ${ci(inFull(20))}`,
];
export const r11p = [
  `input grows ${PER_TURN} tokens a turn: a straight climb`,
  `total over ${MEM.turns} turns: ${ci(TOT_FULL)} tokens in`,
  `without memory it would be ${MEM.turns} x ${MEM.sys + MEM.user} = ${ci(TOT_ALONE)}`,
  `the sum grows with the square of the turns`,
];
export const r11g = [
  `keep the last ${MEM.keep} turns: input stops at ${ci(inTrim(MEM.keep + 1))}; total ${ci(TOT_TRIM)}`,
  `or a ${MEM.summary}-token summary of the rest: total ${ci(TOT_SUM)}`,
  `cost over ${MEM.turns} turns: ${usd(FULL_COST)} full, ${usd(TRIM_COST)} kept, ${usd(SUM_COST)} summary`,
  `window ${ci(WINDOW)}: the full history hits it at turn ${WALL_TURN}`,
  'trimming forgets old facts; summarising may blur them',
];

/* ================= 12. one call end to end ================= */
export const r12h = [
  `the ${ci(S_IN)}-token call of step 4, ${S_OUT} tokens out`,
  `tries: ${E_TRIES}; the first three are 429s, which cost nothing (assumed)`,
  `accepted at ${f2(E_START, 1)} s (the jitter trace of step 9)`,
  `first token ${T(ttft(S_IN))} s later, the last at ${T(totalT(S_IN, S_OUT))} s`,
  `the user waited ${f2(E_START, 1)} + ${T(totalT(S_IN, S_OUT))} = ${f2(E_TOTAL, 1)} s in all`,
  `billed once: ${usd(C_CALL)}`,
];
export const r12p = [
  'build the request: messages, cap, tools',
  'send; on 429 or 5xx wait and try again',
  'stream; show text as it comes',
  'stop reason, then validate',
  'run a tool if asked and loop',
];
export const r12g = [
  'model name as sent, and the request id',
  `tokens in ${ci(S_IN)}, out ${S_OUT}, cached 0`,
  `time to first token ${T(ttft(S_IN))} s, total ${T(totalT(S_IN, S_OUT))} s`,
  'stop reason: end_turn',
  `retries: ${E_TRIES - 1}`,
  `cost ${usd(C_CALL)}; the day's total comes from these lines`,
];
