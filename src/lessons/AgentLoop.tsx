import { useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  ActMovie,
  AgentAnatomyMovie,
  BudgetLoopMovie,
  ChatbotOnceMovie,
  EndToEndLoopMovie,
  FinishMovie,
  ObserveLoopMovie,
  RunawayLoopMovie,
  ThinkMovie,
} from './three/AgentLoopScenes';

/* ---------- step 9 extra: interactive step-by-step agent trace ---------- */
type ScenarioKey = 'delayed' | 'out_of_stock' | 'api_down';

interface TraceEvent {
  phase: 'Think' | 'Act' | 'Observe' | 'Finish';
  text: string;
  bg: string;
}

const SCENARIOS: Record<ScenarioKey, { label: string; prompt: string; events: TraceEvent[] }> = {
  delayed: {
    label: 'Order #4821 delayed',
    prompt: 'Maya: "My order #4821 is late. Can you send a replacement?"',
    events: [
      { phase: 'Think', text: 'Model chooses tool: check_order(order_id="#4821")', bg: '#fef3c7' },
      { phase: 'Act', text: 'Runtime queries Orders DB for #4821', bg: '#e0e7ff' },
      { phase: 'Observe', text: 'Result added: {status: "delayed", item: "Runner M9"}', bg: '#dcfce7' },
      { phase: 'Think', text: 'Model chooses tool: check_stock(item="Runner M9")', bg: '#fef3c7' },
      { phase: 'Act', text: 'Runtime queries Warehouse inventory', bg: '#e0e7ff' },
      { phase: 'Observe', text: 'Result added: {in_stock: true, qty: 4}', bg: '#dcfce7' },
      { phase: 'Finish', text: 'Model replies: "Order #4821 is delayed, and Runner M9 is in stock to ship today."', bg: '#bbf7d0' },
    ],
  },
  out_of_stock: {
    label: 'Item sold out',
    prompt: 'Maya: "Can I swap order #4821 to Runner M9 Blue?"',
    events: [
      { phase: 'Think', text: 'Model chooses tool: check_order(order_id="#4821")', bg: '#fef3c7' },
      { phase: 'Act', text: 'Runtime queries Orders DB for #4821', bg: '#e0e7ff' },
      { phase: 'Observe', text: 'Result added: {status: "shipped", price: 110}', bg: '#dcfce7' },
      { phase: 'Think', text: 'Model chooses tool: check_stock(item="Runner M9 Blue")', bg: '#fef3c7' },
      { phase: 'Act', text: 'Runtime queries Warehouse inventory', bg: '#e0e7ff' },
      { phase: 'Observe', text: 'Result added: {in_stock: false, qty: 0}', bg: '#dcfce7' },
      { phase: 'Finish', text: 'Model replies: "Runner M9 Blue is out of stock, so I can offer a refund instead."', bg: '#bbf7d0' },
    ],
  },
  api_down: {
    label: 'Broken API (tests budget)',
    prompt: 'Maya: "Where is order #4821?"',
    events: [
      { phase: 'Think', text: 'Model chooses tool: check_order(order_id="#4821")', bg: '#fef3c7' },
      { phase: 'Act', text: 'Runtime calls Orders DB -> 504 timeout', bg: '#fee2e2' },
      { phase: 'Observe', text: 'Result added: {error: "Orders DB timed out"}', bg: '#fee2e2' },
      { phase: 'Think', text: 'Model retries: check_order(order_id="#4821")', bg: '#fef3c7' },
      { phase: 'Act', text: 'Runtime calls Orders DB -> 504 timeout', bg: '#fee2e2' },
      { phase: 'Observe', text: 'Result added: {error: "Orders DB timed out"}', bg: '#fee2e2' },
      { phase: 'Think', text: 'Model tries once more: check_order(order_id="#4821")', bg: '#fef3c7' },
      { phase: 'Act', text: 'Runtime calls Orders DB -> 504 timeout', bg: '#fee2e2' },
      { phase: 'Observe', text: 'Result added: {error: "Orders DB timed out"}', bg: '#fee2e2' },
    ],
  },
};

function TracePlayground() {
  const [scenario, setScenario] = useState<ScenarioKey>('delayed');
  const [maxTurns, setMaxTurns] = useState(3);
  const [shown, setShown] = useState(1);

  const data = SCENARIOS[scenario];
  const maxEvents = maxTurns * 3;
  const visible = data.events.slice(0, Math.min(shown, maxEvents));
  const usedTurns = visible.filter((e) => e.phase === 'Think' || e.phase === 'Finish').length;
  const hitLimit = shown >= maxEvents && visible[visible.length - 1]?.phase !== 'Finish';
  const finished = visible[visible.length - 1]?.phase === 'Finish';
  const canStep = !finished && !hitLimit && shown < data.events.length;

  return (
    <div className="lsn-tok">
      <div className="lsn-pills" role="group" aria-label="Choose a support ticket">
        {(Object.keys(SCENARIOS) as ScenarioKey[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={scenario === key}
            onClick={() => {
              setScenario(key);
              setShown(1);
            }}
          >
            {SCENARIOS[key].label}
          </button>
        ))}
      </div>

      <label className="m3d-range" style={{ marginTop: '0.7rem' }}>
        Max turns allowed <b>{maxTurns}</b>
        <input
          type="range"
          min={1}
          max={4}
          step={1}
          value={maxTurns}
          onChange={(e) => {
            setMaxTurns(Number(e.target.value));
            setShown(1);
          }}
        />
      </label>

      <div className="lsn-chat" style={{ marginTop: '0.7rem', minHeight: '11rem' }}>
        <p className="lsn-chat__you">{data.prompt}</p>
        {visible.map((ev, idx) => (
          <p
            key={idx}
            className="lsn-chat__bot"
            style={{ background: ev.bg, color: '#1f2937', borderColor: 'rgba(0,0,0,0.12)' }}
          >
            <b>{ev.phase}:</b> {ev.text}
          </p>
        ))}
        {hitLimit && (
          <p className="lsn-chat__bot" style={{ background: '#fef3c7', color: '#92400e', borderColor: '#f59e0b' }}>
            <b>Budget stop:</b> Reached max {maxTurns} {maxTurns === 1 ? 'turn' : 'turns'}. Loop halted safely.
          </p>
        )}
      </div>

      <div className="lsn-row">
        <button
          type="button"
          className="lsn-btn"
          disabled={!canStep}
          onClick={() => setShown((s) => s + 1)}
        >
          {finished ? 'Finished' : hitLimit ? 'Stopped at budget' : 'Next step →'}
        </button>
        <button type="button" className="lsn-btn lsn-btn--ghost" onClick={() => setShown(1)}>
          Reset
        </button>
        <span className="lsn-stats">
          Model turns used: <b>{usedTurns}</b> / {maxTurns}
        </span>
      </div>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'A chatbot answers once',
    body: (
      <p>
        Suppose Maya asks a shoe shop chatbot, "Where is my order #4821?" The app sends her message to an LLM, which runs
        one pass over its frozen weights and replies with text. Because it cannot inspect live databases or try a second
        step, it can only guess or say it does not know.
      </p>
    ),
    stage: <ChatbotOnceMovie />,
    takeaway: 'A plain chatbot makes one pass and stops; it cannot check live systems.',
  },
  {
    title: 'An agent = model + tools + loop',
    body: (
      <p>
        An <b>agent</b> keeps the same language model, yet gives it <b>tools</b> (actions like database lookups) and wraps
        both inside a repeating <b>loop</b>. Instead of stopping after one reply, the model can inspect real results and
        decide what to do next. Think, act, and observe repeat until the job is finished.
      </p>
    ),
    stage: <AgentAnatomyMovie />,
    takeaway: 'An agent is not a new kind of neural network; it is a model wired to tools inside a loop.',
  },
  {
    title: '1 · Think: the model picks an action',
    body: (
      <p>
        First, the app sends Maya's question along with short descriptions of available tools. In the <b>think</b> step,
        the model decides whether it already knows the answer or needs a tool first. For "Where is #4821?", it outputs a
        structured tool request instead of a chat message. Try switching Maya's question below.
      </p>
    ),
    stage: <ThinkMovie />,
    takeaway: 'During Think, the model chooses between calling a tool or answering directly.',
  },
  {
    title: '2 · Act: the runtime runs the tool',
    body: (
      <p>
        The model itself never opens a network socket or queries SQL—it only writes text. In the <b>act</b> step, your
        application runtime reads that tool request and executes the real function against your orders database. The
        database returns live facts: order #4821 is delayed, and the item is Runner M9.
      </p>
    ),
    stage: <ActMovie />,
    takeaway: 'Your code—not the LLM—runs every tool and talks to real APIs and databases.',
  },
  {
    title: '3 · Observe, then loop again',
    body: (
      <p>
        Next comes the <b>observe</b> step: the runtime wraps the tool output as a message and tacks it onto the
        conversation history. The model reads this new context on pass 2 and realizes it still needs stock levels before
        promising a replacement. So it picks a second tool call, <code>check_stock</code>, and loops again.
      </p>
    ),
    stage: <ObserveLoopMovie />,
    takeaway: 'Observations grow the prompt so each pass builds on real results from earlier steps.',
  },
  {
    title: '4 · Finish: an answer instead of a tool call',
    body: (
      <p>
        On pass 3, the prompt holds Maya's question, the delayed status, and confirmation that four pairs are ready to
        ship. The model sees it has everything needed, so it emits a plain-text reply instead of another tool call. That
        reply exits the loop and goes straight to Maya.
      </p>
    ),
    stage: <FinishMovie />,
    takeaway: 'The loop ends naturally the moment the model replies with text instead of a tool call.',
  },
  {
    title: 'Loops can run away',
    body: (
      <p>
        What happens when the orders database times out over and over? Without a stop rule, the model may see the error
        and keep retrying the same call turn after turn. Every retry repeats the growing prompt, burning tokens, latency,
        and money without moving closer to an answer.
      </p>
    ),
    stage: <RunawayLoopMovie />,
    takeaway: 'Unbounded loops turn transient tool failures into runaway token bills.',
  },
  {
    title: 'Put a budget on the loop',
    body: (
      <p>
        Every safe agent enforces hard limits: a maximum step count, a token cap, and a wall-clock timeout. When a tool
        keeps failing, the runtime halts at the budget wall and returns a polite fallback or escalates to a human. Adjust
        the max steps slider and toggle tool health below to see the guard in action.
      </p>
    ),
    stage: <BudgetLoopMovie />,
    takeaway: 'Always cap loop steps, tokens, and time so a stuck task fails safely.',
  },
  {
    title: 'The loop, end to end',
    body: (
      <p>
        Put together, every turn follows one rhythm: think with the model, act in your runtime, observe the result in the
        prompt, and repeat until the model answers or hits your budget. Open the trace tab to step through three support
        tickets turn by turn. Next, we zoom in on how tools are described and safely called.
      </p>
    ),
    stage: <EndToEndLoopMovie />,
    extra: { label: '✎ Step through a trace', node: <TracePlayground /> },
    takeaway: 'Think -> Act -> Observe -> Finish, bounded by strict budgets.',
  },
];

export default function AgentLoop({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
