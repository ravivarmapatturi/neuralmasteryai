import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import AgentLoop3D from '../three/llm/AgentLoop3D';
import {
  ADD, BUDGET, C0, HarnessMovie, inputTokens, LimitMovie, NIGHTS, PRICES, SafeMovie, SingleVsLoopMovie, StateMovie, sumTokens, TokenMovie, totals, TripMovie, TURNS,
} from '../three/llm/AgentLoopLlmScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;

const FLOW = ['One vs loop', 'Harness', 'State', 'Act, observe', 'Problem', 'First fix', 'Second fix', 'Stop', 'History cost', 'Limits', 'Finish safely', 'Check', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="agent loop flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One answer versus a loop',
    body: (
      <>
        <p className="lsn-definition">An <b>AI agent</b> is a system in which a language model works toward a goal in a loop: at each step it decides on an action (often calling a tool), observes the result, and decides the next action, until the goal is met or a stop condition is reached.</p>
        <p><b>In plain words:</b> an agent is a model that keeps taking a small action, looking at the result, and deciding the next action until the job is done.</p>
        <p>A traveller asks: "Find me {NIGHTS} nights under ${BUDGET} total. Show the itinerary, but do not buy anything." A single LLM call can only answer from what it already knows, so it guesses a hotel.</p>
        <p>An <b>agent</b> is an LLM run in a <b>loop</b>. It decides on an action, the action runs, the result comes back, and it decides again with that new information. It stops when the goal is met or a limit is hit.</p>
        <ul className="lsn-defs">
          <li style={def('#6366f1')}><b>Decide</b>The model reads everything so far and proposes the next step.</li>
          <li style={def('#f59e0b')}><b>Act</b>A tool runs: a search, an API call, a calculation.</li>
          <li style={def('#0ea5e9')}><b>Observe</b>The tool's result is added to what the model sees next.</li>
        </ul>
      </>
    ),
    stage: at(0, <AgentLoop3D />),
    extra: { label: 'One answer vs a loop', node: <SingleVsLoopMovie /> },
    takeaway: 'Agent = LLM + tools + a loop that feeds results back until done.',
  },
  {
    title: 'The harness drives the loop',
    body: (
      <>
        <p>The model never runs anything. It only writes text, for example "call search_trip with these arguments". The <b>harness</b>, ordinary code you write around the model, does the rest:</p>
        <ol className="lsn-steps">
          <li>Sends the context to the model.</li>
          <li>Reads the reply: is it a tool request or a final answer?</li>
          <li>Checks the tool is allowed, runs it, and appends the result.</li>
          <li>Counts calls, time and cost, and stops the loop when a limit is hit.</li>
        </ol>
        <p>This split is why agents can be made safe: the model proposes, the harness decides what actually happens.</p>
      </>
    ),
    stage: at(1, <HarnessMovie />),
    takeaway: 'The model proposes actions; the harness executes, records and limits them.',
  },
  {
    title: 'State is what the next call can see',
    body: (
      <>
        <p>An LLM is <b>stateless</b>: each call starts from zero and knows only the input it is given. "Memory" within a task is just the harness re-sending the request plus every result so far. That growing record is the agent's <b>state</b>.</p>
        <p>Toggle "forget it". If the harness drops the ${PRICES.flight} flight result, call 2 cannot add up the trip. It may search again, wasting a call, or invent a number.</p>
      </>
    ),
    stage: at(2, <StateMovie />),
    takeaway: 'The model remembers nothing between calls; the harness must carry the state.',
  },
  {
    title: 'Act, then observe',
    body: (
      <>
        <p>Call 1: the model asks the trip-search tool for a flight and transfer. The <b>observation</b> comes back: flight ${PRICES.flight}, transfer ${PRICES.transfer}. The harness appends it.</p>
        <p>Running total ${totals[0]}, so ${BUDGET - totals[0]} is left for {NIGHTS} nights of hotel. There is no hotel yet, so the goal is not met and the loop continues. Drag the turn slider to replay any call.</p>
      </>
    ),
    stage: at(3, <TripMovie upto={1} />),
    takeaway: 'Each action returns an observation that changes what the model knows.',
  },
  {
    title: 'Problem: the obvious choice breaks the budget',
    body: (
      <>
        <p>Call 2: the model tries Hotel A at ${PRICES.hotelA} a night.</p>
        <span className="lsn-formula">{`hotel = ${NIGHTS} × $${PRICES.hotelA} = $${NIGHTS * PRICES.hotelA}\ntotal = $${PRICES.flight} + $${NIGHTS * PRICES.hotelA} + $${PRICES.transfer} = $${totals[1]}  (over by $${totals[1] - BUDGET})`}</span>
        <p>This is where a loop beats a single answer: the model <i>sees</i> the failure in the observation and can change course. A one-shot answer would have handed the traveller a trip they cannot afford.</p>
      </>
    ),
    stage: at(4, <TripMovie upto={2} />),
    takeaway: 'Observations reveal mistakes the model could not know in advance.',
  },
  {
    title: 'The fix almost works',
    body: (
      <>
        <p>Call 3: switch to Hotel B at ${PRICES.hotelB} a night.</p>
        <span className="lsn-formula">{`hotel = ${NIGHTS} × $${PRICES.hotelB} = $${NIGHTS * PRICES.hotelB}\ntotal = $${PRICES.flight} + $${NIGHTS * PRICES.hotelB} + $${PRICES.transfer} = $${totals[2]}  (still over by $${totals[2] - BUDGET})`}</span>
        <p>Good agents change one thing at a time and re-check, instead of throwing away everything found so far. The flight is still the best option, so it stays.</p>
      </>
    ),
    stage: at(5, <TripMovie upto={3} />),
    takeaway: 'Each turn adjusts the plan using the latest result, not from scratch.',
  },
  {
    title: 'The second fix reaches the goal',
    body: (
      <>
        <p>Call 4: compare ground transport. A transit pass costs ${PRICES.pass} instead of the ${PRICES.transfer} transfer.</p>
        <span className="lsn-formula">{`total = $${PRICES.flight} + $${NIGHTS * PRICES.hotelB} + $${PRICES.pass} = $${totals[3]}  ($${BUDGET - totals[3]} under budget)`}</span>
        <p>Every constraint is now satisfied. Four tool calls, each one informed by the last.</p>
      </>
    ),
    stage: at(6, <TripMovie upto={4} />),
    takeaway: 'The loop converges by repeatedly observing and correcting.',
  },
  {
    title: 'The stop condition',
    body: (
      <>
        <p>Call 5: instead of a tool request, the model returns a <b>final answer</b>. The harness recognises it and leaves the loop.</p>
        <p>A good stop condition is written as checks, not a feeling: total ≤ ${BUDGET}, exactly {NIGHTS} nights, nothing purchased. Agents fail in two opposite ways: stopping too early (answering before the budget is checked), or never stopping (searching forever for a slightly better deal).</p>
      </>
    ),
    stage: at(7, <TripMovie upto={5} />),
    takeaway: 'Finish when explicit success checks pass, not when the model sounds confident.',
  },
  {
    title: 'Every turn re-reads the whole history',
    body: (
      <>
        <p>Because the model is stateless, call 5 re-reads the request <i>and</i> all four earlier results. If the prompt starts at {C0.toLocaleString()} tokens and each turn adds {ADD}, the five calls read {inputTokens(5).map((v) => v.toLocaleString()).join(' + ')} = {sumTokens(5).toLocaleString()} input tokens.</p>
        <span className="lsn-formula">{'total input = K × C₀ + K(K − 1)/2 × A'}</span>
        <p>The second term grows with the <b>square</b> of the number of turns. Drag K to 10: cost does not double, it more than doubles. That is why long agent runs need prompt caching, summarising old turns, and trimming verbose tool output.</p>
      </>
    ),
    stage: at(8, <TokenMovie />),
    takeaway: 'Agent cost grows roughly quadratically with turns because history is re-sent.',
  },
  {
    title: 'Hard limits for loops that make no progress',
    body: (
      <>
        <p>Now the hotel tool breaks and returns "error: try again" every time. The model keeps retrying. Without a limit, the loop runs until the money or the patience runs out.</p>
        <p>Limits belong in the <b>harness</b>, as code: maximum calls, maximum time, maximum tokens or dollars, and a cap on retries per tool. "Please stop when done" in a prompt is a request, not a limit.</p>
        <p>When a limit fires, return a clearly labelled <b>partial result</b> (what was found, what failed) instead of nothing, and never pretend the task succeeded.</p>
      </>
    ),
    stage: at(9, <LimitMovie />),
    takeaway: 'Enforce max calls, time and cost in code; on a limit, return an honest partial result.',
  },
  {
    title: 'Finishing safely',
    body: (
      <>
        <p>Not all actions are equal. Searching is <b>read-only</b>: repeating it is harmless. Booking has a <b>side effect</b>: repeating it charges the card twice, and here the user said not to buy at all.</p>
        <p>Switch to "model tries to book": the harness blocks it. Real agents gate side-effecting tools behind explicit permission, a human approval step, or idempotency keys so a retry cannot repeat the effect.</p>
      </>
    ),
    stage: at(10, <SafeMovie />),
    takeaway: 'Read-only tools can run freely; side effects need permission and safe retries.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>What makes something an agent rather than one LLM call?</dt>
        <dd>A control loop: the model chooses an action, the harness runs an allowed tool, the result is fed back as an observation for the next call, and this repeats until a stop condition or a limit, as the trip planner did in {TURNS.length} calls.</dd>
        <dt>What does the harness do?</dt>
        <dd>Sends context, parses the reply, validates and runs tools, appends observations, keeps state, enforces limits and permissions. The model only proposes.</dd>
        <dt>Does the model remember earlier steps?</dt>
        <dd>No. Each call sees only what is sent; the harness must re-send the request and prior results, which is why dropping one breaks the next decision.</dd>
        <dt>Why does agent cost grow so fast?</dt>
        <dd>History is re-sent every call: total input ≈ K·C₀ + K(K−1)/2·A, quadratic in turns ({sumTokens(5).toLocaleString()} tokens for 5 calls here). Mitigate with prompt caching, summarisation and short tool outputs.</dd>
        <dt>How should an agent stop, and what if it never succeeds?</dt>
        <dd>Normally when explicit success checks pass. Otherwise a hard harness limit (calls, time, cost) ends it, and it returns a labelled partial result instead of claiming success.</dd>
        <dt>How do you handle tool errors and dangerous actions?</dt>
        <dd>Return errors to the model as observations with bounded retries; require permission or human approval for side-effecting tools, and make them idempotent.</dd>
      </dl>
    ),
    stage: at(11, <TripMovie upto={5} />),
    takeaway: 'Loop, harness, state, stop condition, limits, side effects: the six ideas interviewers probe.',
  },
  {
    title: 'Recap',
    body: (
      <ol className="lsn-steps">
        <li>An agent loops: decide → act → observe.</li>
        <li>The harness runs tools and owns state, limits and permissions.</li>
        <li>The model is stateless; context is re-sent every call.</li>
        <li>Observations let it fix mistakes: ${totals[1]} → ${totals[2]} → ${totals[3]}.</li>
        <li>Stop on explicit checks; hard limits catch loops that never finish.</li>
        <li>Cost grows quadratically with turns; side effects need permission.</li>
      </ol>
    ),
    stage: at(12, <SingleVsLoopMovie />),
    takeaway: 'Decide, act, observe, check, and always have a way out.',
  },
];

export default function AgentLoop({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
