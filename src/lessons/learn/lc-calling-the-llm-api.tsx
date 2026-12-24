import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { RequestMovie, ResponseMovie, StreamMovie, CostMovie } from '../three/learn/ApiMoviesA';
import { CacheMovie, ToolMovie, ValidateMovie, LimitMovie } from '../three/learn/ApiMoviesB';
import { RetryMovie, TimeoutMovie, MemoryMovie, EndMovie } from '../three/learn/ApiMoviesC';
import {
  ANS_N, BIG, BREAK_N, B_SYS, B_USER, CALLS_DAY, CALL_CAP, CALL_IN, CALL_TOK, CAPS, CAP_DEMO, CUM, C_CALL, C_DAY, C_IN, C_LONG, C_OUT, DAY_CACHED, DAY_NONE, DECODE, DROP_AT, END_TOK, E_START, E_TOTAL, FRAMING, FULL_COST,
  HIT_MIN, IN1, JOB, JSON_N, K_FIRST, K_HIT, K_NONE, LIM, MEM, MSGS1, NET, N_SEEDS, OUT_LEN, PER_TURN, PICK, PREFILL, PREFIX, PRICE, Q_FAIL, RAN_P, REFUND, RT, R_NOW, R_ROWS, S_IN, S_OUT, TOT_ALONE, TOT_FULL, TOT_TRIM,
  TO, TO_EXP_OUT, TO_EXP_RAN, TO_MAX_OUT, TO_N, TO_OUT, TO_P, TO_RAN, TO_WORST, TRIM_COST, TR_WAITS, T_COST, T_IN1, T_IN2, T_NEW, T_OUT1, T_OUT2, T_PIECES, T_REPEAT, T_SCHEMA_SHARE, USER, VARY, V_OK, V_PARSE,
  V_REPAIR_IN, V_WITHIN, WALL_TURN, WINDOW, OPEN, ci, dropT, f2, f3, inFull, inTrim, msgTok, pc, totalT, ttft, usd, usd2,
} from '../three/learn/apiStoryData';

const FLOW = ['Request', 'Response', 'Streaming', 'Cost', 'Caching', 'Tool call', 'Validation', 'Rate limits', 'Retries', 'Timeouts', 'Memory', 'End to end'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="calling the API flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const DL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const SIM_NOTE = 'This step uses a seeded toy server and toy clients, with the server\'s capacity typed in by hand. It is not any real provider, and it can only show what those assumptions imply.';
const T1 = (v: number) => f2(v, 1);
const [U_SYS, U_USER] = [msgTok(MSGS1[0]), msgTok(MSGS1[1])];

const STEPS: LessonStep[] = [
  {
    title: 'A request is messages that become one token sequence',
    body: (
      <>
        <p className="lsn-definition"><b>An API call</b> to a language model is one request made of role-tagged messages, and one reply that arrives with a usage count and a reason it stopped. Everything you pay for and everything that can go wrong is in that exchange.</p>
        <p><b>In plain words:</b> you hand over a stack of notes, the model reads them in order, and it writes the next note.</p>
        <p>{`The lesson follows one made-up parcel shop's support bot. To count by hand it uses a toy tokenizer (assumed): six letters a token, one token per punctuation mark. The user's message "${USER}" has ${B_USER.words} words and ${B_USER.marks} marks, so ${B_USER.total} tokens. Each message also costs ${U_USER - B_USER.total} framing tokens (assumed): a start marker, the role and an end marker, so the message is ${U_USER} tokens. The system message has ${B_SYS.words} words, ${B_SYS.longest.length} of them (${B_SYS.longest.map((w) => `"${w}"`).join(', ')}) longer than six letters and so split in two, plus ${B_SYS.marks} marks: ${B_SYS.words} + ${B_SYS.extra} + ${B_SYS.marks} = ${B_SYS.total} tokens, ${U_SYS} with framing. Add ${OPEN} tokens that open the reply (assumed) and the request is ${U_SYS} + ${U_USER} + ${OPEN} = ${IN1} tokens.`}</p>
        <p>{`The roles are only markers inside one sequence; the model never sees a list. One more rule applies to the whole call: input and reply share a context window. With a window of ${ci(WINDOW)} tokens (assumed), a ${ci(BIG.sys)}-token prompt with max_tokens ${BIG.cap} needs ${ci(BIG.sys + BIG.cap)} and is refused with a 400, a mistake in the request that retrying cannot fix. Lowering max_tokens to ${BIG.fixedCap} makes it fit. What goes inside the messages is the subject of `}<LL to="lc-prompt-engineering">prompt engineering</LL>{`; this lesson is about everything around them.`}</p>
      </>
    ),
    stage: at(0, <RequestMovie />),
    takeaway: `${IN1} tokens in, ${FRAMING} of them framing; input plus max_tokens must fit the window.`,
  },
  {
    title: 'The response object, stop reasons and max_tokens',
    body: (
      <>
        <p>{`The reply carries three things worth reading: the content, the stop reason and the usage. Take the answer "Order 4417 left our depot on Monday and should arrive on Thursday." It is ${ANS_N} tokens of text, plus ${END_TOK} end-of-answer token (assumed), so ${ANS_N + END_TOK} tokens out. Set max_tokens to ${CAP_DEMO} and the model is stopped after ${CAP_DEMO} tokens: the content is "Order 4417 left our depot on Monday and", the stop reason is max_tokens and usage says ${CAP_DEMO} out. The text reads like a normal answer; only the stop reason tells you it was cut.`}</p>
        <p>{`This matters most for structured output. A JSON answer of ${JSON_N} tokens fails JSON.parse at caps ${CAPS[0].cap}, ${CAPS[1].cap}, ${CAPS[2].cap} and even at ${CAPS[3].cap}, where only the last brace is missing. At ${CAPS[4].cap} the text is whole and parses, yet the stop reason is still max_tokens, because the end token did not fit. Only at ${CAPS[5].cap} does it read end_turn. The habit is one line: look at the stop reason before you parse. Providers name the values differently ("stop", "length"), but the idea is the same.`}</p>
        <p>{`Output tokens are billed as produced, so a cap is also a ceiling on what one call can cost. How the model picks each token is covered in `}<LL to="lc-evaluation-and-serving">LLM evaluation and serving</LL>{`.`}</p>
      </>
    ),
    stage: at(1, <ResponseMovie />),
    takeaway: `Cap ${CAP_DEMO} cuts a ${ANS_N + END_TOK}-token answer; the stop reason is the only sign.`,
  },
  {
    title: 'Streaming: time to first token against total time',
    body: (
      <>
        <p>{`A call has three time costs. Assume ${NET} s of network, ${ci(PREFILL)} input tokens a second when the model reads the prompt and ${DECODE} output tokens a second when it writes (all assumed). A call with ${ci(S_IN)} tokens in and ${S_OUT} out reads for ${ci(S_IN)} / ${ci(PREFILL)} = ${T1(S_IN / PREFILL)} s, so the first token appears at ${NET} + ${T1(S_IN / PREFILL)} = ${T1(ttft(S_IN))} s. Writing ${S_OUT} tokens takes ${S_OUT} / ${DECODE} = ${T1(S_OUT / DECODE)} s more, so the call ends at ${T1(totalT(S_IN, S_OUT))} s.`}</p>
        <p>{`Without streaming the reader stares at a blank page for ${T1(totalT(S_IN, S_OUT))} s. With streaming the first words show at ${T1(ttft(S_IN))} s and the rest arrive as they are written. The work and the bill are the same; only the felt wait changes. The two times answer different questions: a slow first token points at a long prompt or a queue, a slow stream afterwards points at decoding speed or load, which is the split explained in `}<LL to="lc-evaluation-and-serving">LLM evaluation and serving</LL>{`.`}</p>
        <p>{`Streaming has a catch: the connection can drop partway. At token ${DROP_AT}, ${T1(dropT)} s in, you hold half an answer and no usage count, because that arrives at the end. Decide beforehand whether to show the partial text, start again or ask the model to continue.`}</p>
      </>
    ),
    stage: at(2, <StreamMovie />),
    takeaway: `First token at ${T1(ttft(S_IN))} s, last at ${T1(totalT(S_IN, S_OUT))} s: streaming moves what you see, not what you pay.`,
  },
  {
    title: 'What one call costs, from the usage block',
    body: (
      <>
        <p>{`Bills are tokens times a price. Take placeholder prices of $${PRICE.in} per million input tokens and $${PRICE.out} per million output tokens (assumed; read the current price page before you use any number here). A call with ${ci(S_IN)} tokens in and ${S_OUT} out costs ${ci(S_IN)} × ${PRICE.in} / 1,000,000 = ${usd(C_IN)} for the input and ${S_OUT} × ${PRICE.out} / 1,000,000 = ${usd(C_OUT)} for the output: ${usd(C_CALL)} in all. At ${ci(CALLS_DAY)} calls a day (assumed) that is ${usd2(C_DAY)} a day.`}</p>
        <p>{`Notice what dominates. The input is ${pc(C_IN / C_CALL)} of the bill, yet an output token costs ${PRICE.out / PRICE.in} input tokens, so the output share climbs fast with answer length: at ${ci(OUT_LEN[3].tout)} tokens out the same call costs ${usd(C_LONG)}, ${usd2((C_LONG * CALLS_DAY) / 1e6)} a day. That is why a max_tokens cap is also a cost cap, and why the usage block, not the request, is what you log. How to trade cost against latency across a whole service is in `}<LL to="lc-evaluation-and-serving">LLM evaluation and serving</LL>{`.`}</p>
      </>
    ),
    stage: at(3, <CostMovie />),
    takeaway: `${usd(C_CALL)} a call at assumed prices; output tokens are the dear ones.`,
  },
  {
    title: 'Prompt caching on a repeated prefix',
    body: (
      <>
        <p>{`Many calls begin with the same long prefix: instructions, tool definitions, a document. A provider can store its processed form and charge less to reuse it. Assume a ${ci(PREFIX)}-token prefix, a ${VARY}-token question and a ${S_OUT}-token answer, with a cache read priced at $${PRICE.cached.toFixed(2)} and a cache write at $${PRICE.write} per million (all assumed). With no cache a call costs ${usd(K_NONE)}. The first call writes the cache and costs ${usd(K_FIRST)}, more than before. Every later call reads it: ${ci(PREFIX)} × ${PRICE.cached} plus the question and the answer is ${usd(K_HIT)}, saving ${usd(K_NONE - K_HIT)} each time.`}</p>
        <p>{`The write premium is paid back at call ${BREAK_N}: ${usd(CUM(BREAK_N).cached)} against ${usd(CUM(BREAK_N).none)}. After 10 calls it is ${usd(CUM(10).cached, 3)} against ${usd(CUM(10).none, 3)}. The catch is that a hit needs the same prefix, byte for byte. A timestamp or user id at the start breaks it, every call pays the write price, and caching becomes more expensive than none. If a fraction h of calls hit, the average is h × ${usd(K_HIT)} + (1 − h) × ${usd(K_FIRST)}, which beats ${usd(K_NONE)} only above h = ${f3(HIT_MIN)}. At the assumed volume that is ${usd2(DAY_NONE)} a day against ${usd2(DAY_CACHED)} with every call hitting.`}</p>
        <p>{`So put stable text first and anything that varies last. The same rule is why a long prompt of retrieved passages, as in `}<LL to="lc-rag">RAG</LL>{`, caches poorly: the passages change on every question.`}</p>
      </>
    ),
    stage: at(4, <CacheMovie />),
    takeaway: `${usd(K_NONE)} to ${usd(K_HIT)} a call on a hit; below a ${pc(HIT_MIN)} hit rate caching loses.`,
  },
  {
    title: 'A tool call, traced turn by turn',
    body: (
      <>
        <p>{`A tool call is two model calls with your own code in between. The prompt says "Where is order 4417?" and declares a tool, get_order, that takes an integer order number. Turn 1 sends the system text (${T_PIECES[0].n} tokens with framing), the tool schema (${T_PIECES[1].n}) and the question (${T_PIECES[2].n}), plus the ${OPEN} opening tokens: ${T_IN1} tokens in. The model does not answer; it asks for the tool, ${T_OUT1} tokens out, and the stop reason is tool_use. Your program runs get_order and gets {"status":"shipped","eta":"Thursday"}.`}</p>
        <p>{`Turn 2 must send everything again, because the model keeps nothing between calls: the ${T_REPEAT} tokens of turn 1, the tool call and the result (${T_NEW} more), and the opener, ${T_IN2} tokens in. The model now writes the final answer, ${T_OUT2} tokens out, stop reason end_turn. In all: ${T_IN1 + T_IN2} tokens in, ${T_OUT1 + T_OUT2} out, ${usd(T_COST)} at the assumed prices. The schema alone is ${pc(T_SCHEMA_SHARE)} of turn 1 and goes out again on every call.`}</p>
        <p>{`Two lessons follow. The model only proposes a tool call; your code decides whether to run it, which matters for safety. And every extra round re-sends the whole history, so long tool loops grow quickly, the subject of the memory step below. Tool use as a design for agents is covered on the `}<DL to="agents/agent-fundamentals">agent fundamentals</DL>{` page.`}</p>
      </>
    ),
    stage: at(5, <ToolMovie />),
    takeaway: `Two calls, ${T_IN1 + T_IN2} tokens in; the model asks, your code acts.`,
  },
  {
    title: 'Validating structured output before you trust it',
    body: (
      <>
        <p>{`When the model's text feeds your code, check it with code. Take the tool arguments {"order_id":"4417"}. Does it parse? Yes. Is the key there? Yes. Is it an integer? No, "4417" is text, so it is rejected and the order lookup does not run. Three checks, each a few lines, run on the real string.`}</p>
        <p>{`Six made-up outputs show the spread: ${V_PARSE} parse, only ${V_OK} passes every check. A string where a number belongs, a missing key, an extra key, a trailing comma and prose around the JSON each fail a different test. A format request or a schema in the prompt lowers the failure rate but never to zero, so the validator stays.`}</p>
        <p>{`When validation fails you can ask again, sending the bad output and the error message back: that repair call is ${V_REPAIR_IN} tokens in here. Suppose each try fails the check ${pc(Q_FAIL)} of the time and tries are independent (assumed). A valid answer arrives within one try with chance ${f3(V_WITHIN(1))}, within two ${f3(V_WITHIN(2))}, within three ${f3(V_WITHIN(3))}. Cap the repairs and then fail loudly. How often a prompt gets the format right is measured in `}<LL to="lc-prompt-engineering">prompt engineering</LL>{`.`}</p>
      </>
    ),
    stage: at(6, <ValidateMovie />),
    takeaway: `${V_OK} of 6 outputs pass; parsing alone lets ${V_PARSE - V_OK} bad ones through.`,
  },
  {
    title: 'Rate limits: requests a minute and tokens a minute',
    body: (
      <>
        <p>{`Providers cap how fast you may call. Assume two limits: ${LIM.rpm} requests a minute and ${ci(LIM.tpm)} tokens a minute, where a call counts its input plus its output cap (assumed). A call with ${ci(CALL_IN)} tokens in and a cap of ${CALL_CAP} counts ${ci(CALL_TOK)}. By requests you could make ${LIM.rpm} calls a minute; by tokens ${ci(LIM.tpm)} / ${ci(CALL_TOK)} = ${f2(LIM.tpm / CALL_TOK)}, so ${R_NOW.byTok}. The smaller binds: ${R_NOW.calls} calls a minute, using ${ci(R_NOW.calls * CALL_TOK)} of the ${ci(LIM.tpm)} tokens.`}</p>
        <p>{`For a job of ${ci(JOB)} documents that means ${JOB} / ${R_NOW.calls} = ${f2(JOB / R_NOW.calls, 1)}, so ${R_ROWS[0].min} minutes. Shrink each call to ${ci(R_ROWS[2].t)} tokens and the rate is ${R_ROWS[2].calls} a minute, ${R_ROWS[2].min} minutes. At ${ci(LIM.tpm / LIM.rpm)} tokens a call both limits bind at ${LIM.rpm} a minute, and below that the request limit takes over, so trimming further does nothing. Trimming the prompt and the cap is often a better first move than asking for a higher limit.`}</p>
        <p>{`A 429 means you went over, and the next step is to wait and try again, which is where the next step starts.`}</p>
      </>
    ),
    stage: at(7, <LimitMovie />),
    takeaway: `${R_NOW.calls} calls a minute, set by tokens not requests; ${R_ROWS[0].min} minutes for ${ci(JOB)} documents.`,
  },
  {
    title: 'Retries with backoff and jitter: a seeded simulation',
    body: (
      <>
        <p>{`Retry what can succeed later: a 429 or a 5xx. Never retry a 400 or a 401. Backoff waits longer after each failure: the ceiling doubles from 1 s (1, 2, 4, 8, up to a cap). Full jitter then waits a random time between 0 and that ceiling. Follow client ${PICK} in one run of a toy server (assumed: 40 permits, refilling 40 a second; 200 clients send at the same instant). It is sent at 0.0 s and rejected, waits ${f2(TR_WAITS[0].wait)} s (ceiling ${TR_WAITS[0].ceil}), is rejected, waits ${f2(TR_WAITS[1].wait)} s (ceiling ${TR_WAITS[1].ceil}), is rejected, waits ${f2(TR_WAITS[2].wait)} s (ceiling ${TR_WAITS[2].ceil}) and is accepted at ${T1(E_START)} s.`}</p>
        <p>{`Over ${N_SEEDS} seeded runs of 200 clients, with up to 5 retries, the four policies score: no retry ${pc(RT.none.success)} succeed; a fixed 1 s retry ${pc(RT.fixed.success)} with a p95 wait of ${T1(RT.fixed.p95Lat)} s; backoff without jitter ${pc(RT.exp.success)} but a p95 of ${T1(RT.exp.p95Lat)} s; full jitter ${pc(RT.jitter.success, 2)}, p95 ${T1(RT.jitter.p95Lat)} s. ${SIM_NOTE}`}</p>
        <p>{`Report what it shows. Here a plain fixed 1 s retry did as well as jitter on success and on p95 wait, because this server drains at a steady rate. Backoff without jitter was slowest, since it leaves permits idle between its waves. Jitter's gain is the peak: after the opening burst the busiest second sees about ${ci(RT.jitter.busiest)} requests against ${ci(RT.exp.busiest)} for the others, and ${ci(RT.jitter.sent)} requests are sent in all against ${ci(RT.fixed.sent)}. It also cost something: in the worst run ${pc(RT.jitter.worstSuccess, 1)} succeeded, so a client can run out of tries. Jitter helps when many clients fail together and the server is fragile; cap the number of tries either way.`}</p>
      </>
    ),
    stage: at(8, <RetryMovie />),
    takeaway: `Toy server: jitter flattens the peak (${ci(RT.jitter.busiest)} against ${ci(RT.exp.busiest)} a second) but did not beat a fixed retry on speed.`,
  },
  {
    title: 'Timeouts, and why retries need idempotency keys',
    body: (
      <>
        <p>{`A timeout is the dangerous failure, because the call may have run. Take a refund tool of $${REFUND} with ${TO.limit} s timeouts. Suppose ${pc(TO_P)} of ${ci(TO_N)} calls time out and ${pc(RAN_P)} of those had already run (both assumed): ${ci(TO_EXP_OUT)} time out and ${ci(TO_EXP_RAN)} had run, so retrying blindly pays ${ci(TO_EXP_RAN)} refunds twice, $${ci(TO_EXP_RAN * REFUND)}. In the seeded run there are ${TO_OUT} timeouts and ${TO_RAN} had run, $${ci(TO_RAN * REFUND)} paid twice.`}</p>
        <p>{`The fix is an idempotency key: one id per logical operation, sent on every try. The server stores the result under the key and, if it sees the key again, replays the result instead of running the refund. The ${TO_RAN} retries become ${TO_RAN} replays and no one is refunded twice. Plain text generation is safe to repeat; anything with a side effect is not.`}</p>
        <p>{`The timeout itself is arithmetic. Three tries of ${TO.limit} s with waits of ${TO.waits.join(' and ')} s can hold the caller for ${TO.attempts} × ${TO.limit} + ${TO.waits.join(' + ')} = ${TO_WORST} s. A ${TO.limit} s timeout covers an answer of about (${TO.limit} − ${T1(ttft(S_IN))}) × ${DECODE} = ${ci(TO_MAX_OUT)} tokens when you do not stream. Set it from the longest answer you allow, and decide the total budget before the first try.`}</p>
      </>
    ),
    stage: at(9, <TimeoutMovie />),
    takeaway: `${TO_RAN} double refunds without a key, none with one; worst-case wait ${TO_WORST} s.`,
  },
  {
    title: 'Conversation memory grows every turn',
    body: (
      <>
        <p>{`The model forgets between calls, so a chat is rebuilt each turn from the whole history. Assume a ${MEM.sys}-token system prompt, a ${MEM.user}-token question and a ${MEM.asst}-token answer each turn. Turn 1 sends ${MEM.sys} + ${MEM.user} = ${inFull(1)} tokens. Turn 2 adds the old pair: ${MEM.sys} + ${PER_TURN} + ${MEM.user} = ${inFull(2)}. Turn 3 sends ${inFull(3)}. Turn 20 sends ${MEM.sys} + 19 × ${PER_TURN} + ${MEM.user} = ${ci(inFull(20))}. Each turn adds ${PER_TURN} tokens to the request.`}</p>
        <p>{`What you pay is the sum: over ${MEM.turns} turns ${ci(TOT_FULL)} tokens in, against ${ci(TOT_ALONE)} if no turn remembered anything, and it grows with the square of the turns. At ${ci(WINDOW)} tokens the full history would hit the window at turn ${WALL_TURN}. Keeping only the last ${MEM.keep} turns holds the request at ${ci(inTrim(MEM.keep + 1))} and the total to ${ci(TOT_TRIM)}; a ${MEM.summary}-token summary of the rest costs a little more and keeps the gist. The cost over ${MEM.turns} turns is ${usd(FULL_COST)} full against ${usd(TRIM_COST)} trimmed. A stable history is also a cacheable prefix, which links this step back to caching. What an assistant remembers, and what retrieval adds, is part of `}<LL to="lc-rag">RAG</LL>{`.`}</p>
        <p>{`Trimming forgets old facts and summaries can blur them, so choose by what the conversation needs.`}</p>
      </>
    ),
    stage: at(10, <MemoryMovie />),
    takeaway: `Each turn adds ${PER_TURN} tokens; ${MEM.turns} turns cost ${ci(TOT_FULL)} in, trimmed ${ci(TOT_TRIM)}.`,
  },
  {
    title: 'One call end to end, and the interview check',
    body: (
      <>
        <p>{`Put one call through everything. It is built from messages with a cap, sent, and answered 429 three times; the jitter trace of the retry step accepts it at ${T1(E_START)} s. The first token comes ${T1(ttft(S_IN))} s later and the last at ${T1(totalT(S_IN, S_OUT))} s, so the user waited ${T1(E_START)} + ${T1(totalT(S_IN, S_OUT))} = ${T1(E_TOTAL)} s. The stop reason is read, the output validated, a tool run if asked. Billed once (rejected calls cost nothing, assumed): ${usd(C_CALL)}. Log the model, the tokens in, out and cached, both times, the stop reason, the retries and the cost.`}</p>
        <dl className="lsn-qa"><dt>What does a stop reason of max_tokens mean?</dt><dd>The reply was cut by your cap, so the text may be incomplete; check it before you parse.</dd></dl>
        <dl className="lsn-qa"><dt>Why stream?</dt><dd>It shortens the felt wait to the time to first token; it does not change the work or the cost.</dd></dl>
        <dl className="lsn-qa"><dt>What makes a prompt cache hit?</dt><dd>The same prefix, byte for byte, so stable text first and varying text last.</dd></dl>
        <dl className="lsn-qa"><dt>Which errors do you retry?</dt><dd>429 and 5xx, with backoff and a cap on tries; never a 400 or 401.</dd></dl>
        <dl className="lsn-qa"><dt>Why jitter?</dt><dd>It spreads retries so clients that failed together do not return together; measure whether it helps your case.</dd></dl>
        <dl className="lsn-qa"><dt>How do you make a retry safe after a timeout?</dt><dd>Send an idempotency key so the server replays instead of repeating a side effect.</dd></dl>
        <dl className="lsn-qa"><dt>Why does a chat get dearer each turn?</dt><dd>The whole history is sent again, so the total grows with the square of the turns; trim or summarise.</dd></dl>
      </>
    ),
    stage: at(11, <EndMovie />),
    takeaway: 'Count tokens, read the stop reason, retry the right errors, key your side effects, log every call.',
  },
];

export default function LcCallingTheLlmApi({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
