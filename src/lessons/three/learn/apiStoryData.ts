/**
 * Every number in the calling-the-LLM-API lesson.
 * Typed in and labelled where shown (assumed): the made-up messages, tool schema and answers, the toy tokenizer (6 characters a token, a mark is a token), 3 framing tokens a message
 * and 2 tokens that open the reply, the one end-of-answer token, the context window, the prices per million tokens, the 50,000 calls a day, the network, prefill and decode speeds,
 * the cache read and write prices, the rate limits, the toy server of the retry simulation (40 permits, refilling 40 a second, one second to answer), the timeout of 30 seconds,
 * the chance that a call times out and that a timed-out call had already run, the conversation sizes (500-token system prompt, 25-token question, 120-token answer).
 * Computed here: every token count, every cost, every time, every validation result (the validator is real code run on the strings), every request budget, every sum of a conversation.
 * Baked by scripts/gen-api-runs.ts into apiRuns.json: the retry simulation (200 clients, 50 seeds) and the seeded duplicate count. Nothing here is a real provider.
 */
import RUNS from './apiRuns.json';
import { tokenize, countTok, ceilingOf, RETRY, SRV, type Policy } from './apiSim';

export { RETRY, SRV, ceilingOf };
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
/** money: micro-dollars (millionths) kept as numbers, shown in dollars */
export const usd = (micro: number, d = 4) => `$${(Math.round(micro * 1000) / 1000 / 1e6).toFixed(d)}`;
export const usd2 = (v: number) => `$${ci(v)}`;

/* ================= 1. a request is one token sequence ================= */
export const FRAME = 3, OPEN = 2; // framing tokens a message costs, tokens that open the reply (assumed)
export const WINDOW = 8000; // context window in tokens (assumed)
export const SYS = 'You are a polite support bot for a parcel shop. Answer in one short paragraph.';
export const USER = 'Where is my parcel? Order 4417.';
export type Msg = { role: string; text: string };
export const MSGS1: Msg[] = [{ role: 'system', text: SYS }, { role: 'user', text: USER }];
export const msgTok = (m: Msg) => countTok(m.text) + FRAME;
export const reqTok = (ms: Msg[]) => sum(ms.map(msgTok)) + OPEN;
export const SYS_TOKS = tokenize(SYS), USER_TOKS = tokenize(USER);
/** word runs, extra pieces of long words and marks of a text: the three things the toy tokenizer counts */
export const breakdown = (s: string) => {
  const runs = s.match(/[A-Za-z0-9']+/g) ?? [], marks = (s.match(/[^\sA-Za-z0-9']/g) ?? []).length;
  const pieces = sum(runs.map((w) => Math.ceil(w.length / 6)));
  return { words: runs.length, extra: pieces - runs.length, marks, total: pieces + marks, longest: runs.filter((w) => w.length > 6) };
};
export const B_SYS = breakdown(SYS), B_USER = breakdown(USER);
export const IN1 = reqTok(MSGS1);
export const FRAMING = FRAME * MSGS1.length + OPEN;
export const BIG = { sys: 7900, cap: 300, fixedCap: 100 }; // an over-long request: prompt tokens and a max_tokens, then the cap that fits (assumed sizes)

/* ================= 2. the response and max_tokens ================= */
export const ANSWER = 'Order 4417 left our depot on Monday and should arrive on Thursday.';
export const ANS_TOKS = tokenize(ANSWER);
export const ANS_N = ANS_TOKS.length;
export const END_TOK = 1; // the model's end-of-answer token (assumed)
export const CAP_DEMO = 8;
export const cutAt = (toks: { end: number }[], text: string, cap: number) => text.slice(0, cap >= toks.length ? text.length : toks[cap - 1].end);
export const CUT_TEXT = cutAt(ANS_TOKS, ANSWER, CAP_DEMO);
/** the stop reason a cap gives: the end token itself has to fit */
export const stopFor = (n: number, cap: number) => (cap >= n + END_TOK ? 'end_turn' : 'max_tokens');
export const JSON_ANS = '{"status":"shipped","eta":"Thursday"}';
export const JSON_TOKS = tokenize(JSON_ANS);
export const JSON_N = JSON_TOKS.length;
const parses = (s: string) => { try { JSON.parse(s); return true; } catch { return false; } };
export const CAPS = [4, 8, 12, JSON_N - 1, JSON_N, JSON_N + END_TOK].map((cap) => {
  const text = cutAt(JSON_TOKS, JSON_ANS, cap);
  return { cap, text, parses: parses(text), stop: stopFor(JSON_N, cap), out: Math.min(cap, JSON_N + END_TOK) };
});

/* ================= 3. streaming ================= */
export const NET = 0.2, PREFILL = 8000, DECODE = 50; // seconds of network, input tokens per second, output tokens per second (assumed)
export const S_IN = 6400, S_OUT = 300;
export const ttft = (tin: number) => NET + tin / PREFILL;
export const totalT = (tin: number, tout: number) => ttft(tin) + tout / DECODE;
export const SW_IN = [800, 3200, 6400, 12800].map((t) => ({ tin: t, ttft: ttft(t), total: totalT(t, S_OUT) }));
export const SW_OUT = [50, 300, 1000].map((o) => ({ tout: o, total: totalT(S_IN, o) }));
export const DROP_AT = 180;
export const dropT = ttft(S_IN) + DROP_AT / DECODE;

/* ================= 4. cost of a call ================= */
export const PRICE = { in: 3, out: 15, cached: 0.3, write: 3.75 }; // dollars per million tokens (assumed)
export const CALLS_DAY = 50_000; // (assumed)
export const microOf = (tokens: number, price: number) => Math.round(tokens * price * 1000) / 1000;
export const callCost = (tin: number, tout: number) => microOf(tin, PRICE.in) + microOf(tout, PRICE.out);
export const C_IN = microOf(S_IN, PRICE.in), C_OUT = microOf(S_OUT, PRICE.out), C_CALL = C_IN + C_OUT;
export const C_LONG = callCost(S_IN, 3000);
export const OUT_X = PRICE.out / PRICE.in;
export const C_DAY = (C_CALL * CALLS_DAY) / 1e6;
export const OUT_LEN = [100, 300, 1000, 3000].map((o) => ({ tout: o, cost: callCost(S_IN, o), outShare: microOf(o, PRICE.out) / callCost(S_IN, o) }));

/* ================= 5. prompt caching ================= */
export const PREFIX = 6000, VARY = 400;
export const K_FIRST = microOf(PREFIX, PRICE.write) + microOf(VARY, PRICE.in) + C_OUT; // call that writes the cache
export const K_HIT = microOf(PREFIX, PRICE.cached) + microOf(VARY, PRICE.in) + C_OUT;
export const K_NONE = callCost(PREFIX + VARY, S_OUT);
export const CUM = (n: number) => ({ n, none: K_NONE * n, cached: n === 0 ? 0 : K_FIRST + K_HIT * (n - 1) });
export const BREAK_N = [1, 2, 3, 4, 5].find((n) => CUM(n).cached <= CUM(n).none)!;
export const CUM_ROWS = [1, 2, 5, 10, 50].map(CUM);
export const SAVE_EACH = K_NONE - K_HIT;
export const HIT_MIN = (K_FIRST - K_NONE) / (K_FIRST - K_HIT); // hit rate where caching stops losing money
export const avgAt = (h: number) => h * K_HIT + (1 - h) * K_FIRST;
export const HITS = [0, 0.25, 0.5, 0.9, 1].map((h) => ({ h, avg: avgAt(h) }));
export const DAY_NONE = (K_NONE * CALLS_DAY) / 1e6, DAY_CACHED = (K_HIT * CALLS_DAY) / 1e6;

/* ================= 6. a tool call round trip ================= */
export const T_SCHEMA = '{"name":"get_order","description":"Look up an order by number.","parameters":{"order_id":"integer"}}';
export const T_SYS = 'You are a polite support bot.';
export const T_USER = 'Where is order 4417?';
export const T_CALL = '{"tool":"get_order","order_id":4417}';
export const T_RESULT = '{"status":"shipped","eta":"Thursday"}';
export const T_FINAL = 'It shipped and should arrive on Thursday.';
export const TURN1: Msg[] = [{ role: 'system', text: T_SYS }, { role: 'tools', text: T_SCHEMA }, { role: 'user', text: T_USER }];
export const TURN2: Msg[] = [...TURN1, { role: 'assistant', text: T_CALL }, { role: 'tool', text: T_RESULT }];
export const T_IN1 = reqTok(TURN1), T_IN2 = reqTok(TURN2);
export const T_OUT1 = countTok(T_CALL) + END_TOK, T_OUT2 = countTok(T_FINAL) + END_TOK;
export const T_PIECES = TURN1.map((m) => ({ role: m.role, n: msgTok(m) }));
export const T_REPEAT = reqTok(TURN1) - OPEN; // the tokens of turn 1 that are sent again in turn 2 (the opener is not part of the history)
export const T_NEW = T_IN2 - T_REPEAT - OPEN;
export const T_TOTAL_IN = T_IN1 + T_IN2, T_TOTAL_OUT = T_OUT1 + T_OUT2;
export const T_COST = callCost(T_TOTAL_IN, T_TOTAL_OUT);
export const T_SCHEMA_SHARE = msgTok(TURN1[1]) / T_IN1;

/* ================= 7. structured output validation ================= */
export const V_OUT = ['{"order_id":4417}', '{"order_id":"4417"}', '{"order_id":4417,}', '{"id":4417}', '{"order_id":4417,"note":"hi"}', 'Sure! {"order_id":4417}'];
export type Verdict = { parse: boolean; key: boolean; type: boolean; extra: boolean; ok: boolean; why: string };
/** the real check: parse, the required key, an integer, and no key the schema does not list */
export function validate(s: string): Verdict {
  let o: unknown;
  try { o = JSON.parse(s); } catch { return { parse: false, key: false, type: false, extra: false, ok: false, why: 'not valid JSON' }; }
  const rec = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
  const key = 'order_id' in rec, type = key && Number.isInteger(rec.order_id), extra = Object.keys(rec).every((k) => k === 'order_id');
  const why = !key ? 'key order_id missing' : !type ? 'order_id is not an integer' : !extra ? 'a key the schema does not list' : 'valid';
  return { parse: true, key, type, extra, ok: key && type && extra, why };
}
export const V_RES = V_OUT.map(validate);
export const V_PARSE = V_RES.filter((v) => v.parse).length, V_OK = V_RES.filter((v) => v.ok).length;
export const V_ONE = 1; // the output followed by hand: index into V_OUT
export const Q_FAIL = 0.1; // chance one attempt fails validation, attempts independent (assumed)
export const V_WITHIN = (k: number) => 1 - Q_FAIL ** k;
export const V_EXPECT = (k: number) => sum(Array.from({ length: k }, (_, i) => Q_FAIL ** i)); // expected attempts when at most k are made
export const V_FIX = 'Error: order_id must be an integer.';
export const V_REPAIR_MSGS: Msg[] = [...TURN1, { role: 'assistant', text: V_OUT[1] }, { role: 'user', text: V_FIX }];
export const V_REPAIR_IN = reqTok(V_REPAIR_MSGS);
export const V_REPAIR_COST = callCost(V_REPAIR_IN, countTok(V_OUT[0]) + END_TOK);

/* ================= 8. rate limits ================= */
export const LIM = { rpm: 50, tpm: 40000 }; // requests a minute and tokens a minute (assumed)
export const CALL_IN = 1500, CALL_CAP = 300; // a call counts its input plus its output cap against the token limit (assumed)
export const perMin = (tokensPerCall: number) => { const byTok = Math.floor(LIM.tpm / tokensPerCall); return { byTok, byReq: LIM.rpm, calls: Math.min(byTok, LIM.rpm), binding: byTok < LIM.rpm ? 'tokens' : byTok > LIM.rpm ? 'requests' : 'both' }; };
export const CALL_TOK = CALL_IN + CALL_CAP;
export const R_NOW = perMin(CALL_TOK);
export const JOB = 1000; // documents to process (assumed)
export const jobMin = (calls: number) => Math.ceil(JOB / calls);
export const R_USED_TOK = R_NOW.calls * CALL_TOK;
export const R_ROWS = [CALL_TOK, CALL_TOK - 150, 1100, 800, 700, 400].map((t) => ({ t, ...perMin(t), min: jobMin(perMin(t).calls) }));
export const R_CROSS = LIM.tpm / LIM.rpm; // tokens a call at which both limits bind

/* ================= 9. retries, backoff and jitter (baked simulation) ================= */
export const POL_NAME: Record<Policy, string> = { none: 'no retry', fixed: 'fixed 1 s', exp: 'backoff', jitter: 'full jitter' };
export const RT = RUNS.retry as Record<Policy, { success: number; worstSuccess: number; meanLat: number; medLat: number; p95Lat: number; sent: number; rejected: number; busiest: number; seconds: number }>;
export const SEED1 = RUNS.seed1 as unknown as Record<Policy, { perSecond: number[]; trace: { t: number; ok: boolean }[]; ok: number }>;
export const PICK = RUNS.pick;
export const TR_J = SEED1.jitter.trace;
export const TR_WAITS = TR_J.slice(1).map((a, i) => ({ ceil: ceilingOf('jitter', i), wait: rh(a.t - TR_J[i].t, 3) }));
export const N_CLIENTS = RUNS.n, N_SEEDS = RUNS.seeds;
export const RETRY_SAMPLE = sum(Array.from({ length: RETRY.max }, (_, a) => ceilingOf('exp', a)));
export const CEILS = Array.from({ length: 7 }, (_, a) => ceilingOf('exp', a));

/* ================= 10. timeouts and idempotency ================= */
export const TO = { limit: 30, attempts: 3, waits: [1, 2] }; // seconds, tries, waits before tries 2 and 3 (assumed)
export const TO_WORST = TO.limit * TO.attempts + sum(TO.waits);
export const TO_MAX_OUT = Math.floor((TO.limit - ttft(S_IN)) * DECODE);
export const REFUND = 20; // dollars (assumed)
export const TO_P = 0.01, RAN_P = 0.6; // a call times out; a timed-out call had already run (assumed)
export const TO_N = RUNS.timeout.n, TO_OUT = RUNS.timeout.timeouts, TO_RAN = RUNS.timeout.ran;
export const TO_EXP_OUT = TO_N * TO_P, TO_EXP_RAN = TO_EXP_OUT * RAN_P;

/* ================= 11. conversation memory ================= */
export const MEM = { sys: 500, user: 25, asst: 120, turns: 20, keep: 6, summary: 200 }; // tokens (assumed)
export const PER_TURN = MEM.user + MEM.asst;
export const inFull = (t: number) => MEM.sys + (t - 1) * PER_TURN + MEM.user;
export const inTrim = (t: number) => MEM.sys + Math.min(t - 1, MEM.keep) * PER_TURN + MEM.user;
export const inSum = (t: number) => MEM.sys + (t - 1 > MEM.keep ? MEM.summary : 0) + Math.min(t - 1, MEM.keep) * PER_TURN + MEM.user;
export const TURNS = Array.from({ length: MEM.turns }, (_, i) => i + 1);
export const TOT_FULL = sum(TURNS.map(inFull)), TOT_TRIM = sum(TURNS.map(inTrim)), TOT_SUM = sum(TURNS.map(inSum));
export const TOT_ALONE = MEM.turns * (MEM.sys + MEM.user);
export const TOT_OUT = MEM.turns * MEM.asst;
export const FULL_COST = callCost(TOT_FULL, TOT_OUT), TRIM_COST = callCost(TOT_TRIM, TOT_OUT), SUM_COST = callCost(TOT_SUM, TOT_OUT);
export const WALL_TURN = TURNS.concat(Array.from({ length: 80 }, (_, i) => MEM.turns + 1 + i)).find((t) => inFull(t) + MEM.asst > WINDOW)!;
export const FIRST_LOSS = MEM.keep + 1; // turn at which the first old turn is dropped

/* ================= 12. one call, end to end ================= */
export const E_TRIES = TR_J.length, E_START = TR_J[TR_J.length - 1].t;
export const E_TOTAL = E_START + totalT(S_IN, S_OUT);
export const E_COST = C_CALL;
