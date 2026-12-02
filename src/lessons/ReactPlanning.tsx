import { useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  ActAndAnswerMovie,
  ChooseAndBoundMovie,
  LoopWandersMovie,
  NoSingleCallMovie,
  ParallelPlanMovie,
  PlanExecuteMovie,
  ReActCycleMovie,
  ReplanMovie,
  SteerThoughtMovie,
} from './three/ReactPlanningScenes';

/* ---------- step 9 extra: interactive trace & budget lab ---------- */
type TraceScenarioKey = 'oak_order' | 'q3_promo' | 'storm_api';
type LoopStrategy = 'react' | 'plan';

interface TraceLine {
  tag: string;
  text: string;
  bg: string;
}

const TRACE_DATA: Record<
  TraceScenarioKey,
  {
    label: string;
    prompt: string;
    traces: Record<LoopStrategy, { note: string; lines: TraceLine[] }>;
  }
> = {
  oak_order: {
    label: 'Oak Cafe order (adaptive)',
    prompt: 'Oak Cafe: "Can we ship 60 ceramic mugs before Friday under $450?"',
    traces: {
      react: {
        note: 'Great fit: ReAct inspects stock first and pivots immediately to a split quote.',
        lines: [
          { tag: 'Thought', text: 'Need current mug inventory before pricing shipping.', bg: '#fef3c7' },
          { tag: 'Action', text: 'check_stock("ceramic_mug")', bg: '#e0e7ff' },
          { tag: 'Observation', text: '{warehouse_A: 35, warehouse_B: 40}', bg: '#dcfce7' },
          { tag: 'Thought', text: 'Neither has 60 alone; split 35 from A + 25 from B.', bg: '#fef3c7' },
          { tag: 'Action', text: 'quote_split(A=35, B=25, by="Friday")', bg: '#e0e7ff' },
          { tag: 'Observation', text: '{cost: "$410", arrives: "Thursday 4 PM"}', bg: '#dcfce7' },
          { tag: 'Finish', text: 'Reply: "Yes! Split 35+25 costs $410 and arrives Thursday."', bg: '#bbf7d0' },
        ],
      },
      plan: {
        note: 'Overkill here: a rigid upfront plan guessed single-warehouse shipping before seeing split stock.',
        lines: [
          { tag: 'Plan', text: '1. check_stock  2. quote_single(A)  3. reply', bg: '#e0e7ff' },
          { tag: 'Execute 1', text: 'check_stock -> {A: 35, B: 40}', bg: '#dcfce7' },
          { tag: 'Replan', text: 'Step 2 invalid (A only has 35); rewrite step 2 -> quote_split', bg: '#fef3c7' },
          { tag: 'Execute 2', text: 'quote_split -> {$410, Thursday 4 PM}', bg: '#dcfce7' },
          { tag: 'Finish', text: 'Reply: "Yes! Split 35+25 costs $410 and arrives Thursday."', bg: '#bbf7d0' },
        ],
      },
    },
  },
  q3_promo: {
    label: '4-city Q3 promo (structured)',
    prompt: 'Sam: "Launch the 4-city Q3 mug promo: stock, shipping, MUG15 code, and email."',
    traces: {
      react: {
        note: 'Wanders without a map: chases reviews and repeats a lookup, burning extra turns.',
        lines: [
          { tag: 'Thought', text: 'Let us check mug stock first.', bg: '#fef3c7' },
          { tag: 'Action', text: 'check_stock("ceramic_mug") -> 400 ready', bg: '#dcfce7' },
          { tag: 'Thought', text: 'Maybe check customer mug reviews to quote in the email.', bg: '#fef3c7' },
          { tag: 'Action', text: 'read_reviews("ceramic_mug") -> side quest!', bg: '#fee2e2' },
          { tag: 'Thought', text: 'Did I check stock for all 4 cities? Better check again.', bg: '#fef3c7' },
          { tag: 'Action', text: 'check_stock("ceramic_mug") -> duplicate call!', bg: '#fee2e2' },
          { tag: 'Finish', text: 'Sent incomplete email (forgot MUG15 code!)', bg: '#fee2e2' },
        ],
      },
      plan: {
        note: 'Clean win: Planner lists all 4 deliverables upfront and runs independent steps in parallel.',
        lines: [
          { tag: 'Plan', text: '1. Stock  2. Make MUG15 (parallel)  3. Ship rates  4. Draft email', bg: '#e0e7ff' },
          { tag: 'Wave 1', text: 'check_stock -> 400 ready | create_promo("MUG15") -> active', bg: '#dcfce7' },
          { tag: 'Wave 2', text: 'quote_bulk(4_cities) -> $390 flat', bg: '#dcfce7' },
          { tag: 'Wave 3', text: 'draft_email(stock, rates, "MUG15") -> complete!', bg: '#bbf7d0' },
        ],
      },
    },
  },
  storm_api: {
    label: 'Storm + failing API (budget test)',
    prompt: 'Sam: "Rebook Oak Cafe via Warehouse B right now!"',
    traces: {
      react: {
        note: 'Lower the max step budget to watch the guard halt repeated storm failures safely.',
        lines: [
          { tag: 'Thought', text: 'Book pickup at Warehouse B.', bg: '#fef3c7' },
          { tag: 'Action', text: 'book_pickup("B") -> 503 Storm Closure', bg: '#fee2e2' },
          { tag: 'Thought', text: 'Maybe Warehouse B just blinked; retry pickup.', bg: '#fef3c7' },
          { tag: 'Action', text: 'book_pickup("B") -> 503 Storm Closure', bg: '#fee2e2' },
          { tag: 'Thought', text: 'Try courier fallback endpoint for Warehouse B.', bg: '#fef3c7' },
          { tag: 'Action', text: 'courier_alt("B") -> 503 Road Blocked', bg: '#fee2e2' },
        ],
      },
      plan: {
        note: 'Without a replan cap, repeated replans could loop; the budget cap catches it cleanly.',
        lines: [
          { tag: 'Plan', text: '1. book_pickup("B")  2. send_tracking', bg: '#e0e7ff' },
          { tag: 'Execute 1', text: 'book_pickup("B") -> 503 Storm Closure', bg: '#fee2e2' },
          { tag: 'Replan 1', text: 'Try backup carrier at B -> 503 Road Blocked', bg: '#fee2e2' },
          { tag: 'Replan 2', text: 'Try express slot at B -> 503 Closed until Mon', bg: '#fee2e2' },
        ],
      },
    },
  },
};

function TraceBudgetLab() {
  const [scenario, setScenario] = useState<TraceScenarioKey>('oak_order');
  const [strategy, setStrategy] = useState<LoopStrategy>('react');
  const [budget, setBudget] = useState(5);
  const [shown, setShown] = useState(1);

  const info = TRACE_DATA[scenario];
  const run = info.traces[strategy];
  const visible = run.lines.slice(0, Math.min(shown, budget));
  const lastTag = visible[visible.length - 1]?.tag;
  const finished = lastTag === 'Finish' || lastTag === 'Wave 3';
  const hitCap = shown >= budget && !finished;
  const canStep = !finished && !hitCap && shown < run.lines.length;

  return (
    <div className="lsn-tok">
      <div className="lsn-pills" role="group" aria-label="Choose a scenario">
        {(Object.keys(TRACE_DATA) as TraceScenarioKey[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={scenario === key}
            onClick={() => {
              setScenario(key);
              setShown(1);
            }}
          >
            {TRACE_DATA[key].label}
          </button>
        ))}
      </div>

      <div className="lsn-pills" role="group" aria-label="Choose strategy" style={{ marginTop: '0.5rem' }}>
        <button
          type="button"
          aria-pressed={strategy === 'react'}
          onClick={() => {
            setStrategy('react');
            setShown(1);
          }}
        >
          ReAct loop
        </button>
        <button
          type="button"
          aria-pressed={strategy === 'plan'}
          onClick={() => {
            setStrategy('plan');
            setShown(1);
          }}
        >
          Plan &amp; Execute
        </button>
      </div>

      <label className="m3d-range" style={{ marginTop: '0.6rem' }}>
        Max step budget <b>{budget}</b>
        <input
          type="range"
          min={2}
          max={7}
          step={1}
          value={budget}
          onChange={(e) => {
            setBudget(Number(e.target.value));
            setShown(1);
          }}
        />
      </label>

      <div className="lsn-chat" style={{ marginTop: '0.6rem', minHeight: '10rem' }}>
        <p className="lsn-chat__you">{info.prompt}</p>
        {visible.map((ev, idx) => (
          <p
            key={idx}
            className="lsn-chat__bot"
            style={{ background: ev.bg, color: '#1f2937', borderColor: 'rgba(0,0,0,0.12)' }}
          >
            <b>{ev.tag}:</b> {ev.text}
          </p>
        ))}
        {hitCap && (
          <p className="lsn-chat__bot" style={{ background: '#fef3c7', color: '#92400e', borderColor: '#f59e0b' }}>
            <b>Budget cap reached:</b> Halted cleanly after {budget} steps so the agent cannot spin forever.
          </p>
        )}
      </div>

      <div className="lsn-row">
        <button type="button" className="lsn-btn" disabled={!canStep} onClick={() => setShown((s) => s + 1)}>
          {finished ? 'Finished' : hitCap ? 'Stopped by budget' : 'Next step →'}
        </button>
        <button type="button" className="lsn-btn lsn-btn--ghost" onClick={() => setShown(1)}>
          Reset
        </button>
        <span className="lsn-stats">
          Steps used: <b>{visible.length}</b> / {budget}
        </span>
      </div>

      <p className="lsn-note">{run.note}</p>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'A question no single call can answer',
    body: (
      <p>
        Sam runs BrewSupply, an online coffee-gear shop. A buyer at Oak Cafe asks: "Can we ship 60 ceramic mugs before
        Friday under $450?" One plain LLM call only has frozen training weights — it cannot read today's warehouse
        shelves or query courier quotes, so it can only guess. Multi-part questions need live lookups chained together.
      </p>
    ),
    stage: <NoSingleCallMovie />,
    takeaway: 'A single LLM pass guesses from memory; real operations require live tool calls across multiple steps.',
  },
  {
    title: 'ReAct: Thought → Action → Observation',
    body: (
      <p>
        <b>ReAct</b> (Reason + Act) turns one big question into a readable loop. First, the model writes a{' '}
        <b>Thought</b> explaining what it needs next: "Check current mug stock first." Then your runtime runs the{' '}
        <b>Action</b> (<code>check_stock</code>) and feeds the warehouse reply back as an <b>Observation</b>.
      </p>
    ),
    stage: <ReActCycleMovie />,
    takeaway: 'ReAct makes the model state why it needs a tool, run it, and read the real result.',
  },
  {
    title: 'Each observation steers the next thought',
    body: (
      <p>
        In ReAct, the path is never locked ahead of time — each new observation steers the very next thought. When{' '}
        <code>check_stock</code> returns 35 mugs in Warehouse A and 40 in Warehouse B, the agent realizes neither site
        holds 60 alone and shifts to pricing a split shipment. Switch the stock outcome below to watch the next action pivot.
      </p>
    ),
    stage: <SteerThoughtMovie />,
    takeaway: 'Every tool result directly reshapes what the agent thinks and asks for next.',
  },
  {
    title: 'Act once more, then answer',
    body: (
      <p>
        Guided by the split-stock observation, the agent takes one more action: <code>quote_split(A=35, B=25)</code>. The
        courier API returns "$410 total, arrives Thursday 4 PM." Now the trace holds every fact needed — 60 mugs, under
        $450, before Friday — so on turn 3 the model outputs a clear final reply and stops.
      </p>
    ),
    stage: <ActAndAnswerMovie />,
    takeaway: 'ReAct stops naturally the moment its accumulated observations answer the whole goal.',
  },
  {
    title: 'When the loop wanders',
    body: (
      <p>
        ReAct is agile on short lookups, yet wide open-ended jobs can pull it off course. Suppose Sam asks for a 4-city Q3
        mug promo covering stock, shipping, a coupon code, and a launch email. Without a roadmap, the model spots a
        distracting hint, chases mug reviews, checks stock twice, and forgets the coupon entirely.
      </p>
    ),
    stage: <LoopWandersMovie />,
    takeaway: 'Without an upfront plan, open-ended ReAct loops easily chase side quests and miss steps.',
  },
  {
    title: 'Plan first, then execute',
    body: (
      <p>
        <b>Plan-and-Execute</b> separates thinking ahead from running tools. First, a <b>Planner</b> reads the Q3 promo
        goal and writes a complete four-step checklist before calling a single API. Next, an <b>Executor</b> works down
        that list one step at a time, ticking each deliverable off until every item is finished.
      </p>
    ),
    stage: <PlanExecuteMovie />,
    takeaway: 'Write a numbered plan upfront when the task has several distinct deliverables to cover.',
  },
  {
    title: 'Independent steps run in parallel',
    body: (
      <p>
        Writing the plan out first reveals which steps truly wait on others and which stand alone. Quoting shipping
        needs the stock counts from step 1, yet creating promo code <code>MUG15</code> needs neither. Running independent
        branches in parallel finishes the checklist in fewer waves. Compare both modes below.
      </p>
    ),
    stage: <ParallelPlanMovie />,
    takeaway: 'An explicit plan graph shows which steps can fire together to cut total waiting time.',
  },
  {
    title: 'Replan when reality disagrees',
    body: (
      <p>
        Real operations hit surprises mid-flight. Suppose step 2 tries to book Warehouse B and gets a storm alert: closed
        until Monday. Instead of crashing or finishing a broken route, the executor hands the failure to a{' '}
        <b>Replanner</b>, which drops Warehouse B and patches in backup Supplier C ($440, arrives Thursday).
      </p>
    ),
    stage: <ReplanMovie />,
    takeaway: 'Treat plans as living drafts: replan the remaining steps whenever an observation breaks an assumption.',
  },
  {
    title: 'Choose the loop — and bound it',
    body: (
      <p>
        Use <b>ReAct</b> when each clue decides the next question, and <b>Plan-and-Execute</b> when you already know the
        shape of the deliverables. Either way, wrap every loop in strict caps on steps, tokens, and replans so failures
        halt safely. Adjust the budget slider below or test all three scenarios in the interactive trace lab.
      </p>
    ),
    stage: <ChooseAndBoundMovie />,
    extra: { label: '✎ Trace & budget lab', node: <TraceBudgetLab /> },
    takeaway: 'Pick ReAct for discovery, Plan-and-Execute for structured work, and always enforce a step budget.',
  },
];

export default function ReactPlanning({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
