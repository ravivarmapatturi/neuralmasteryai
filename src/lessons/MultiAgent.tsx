import { useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  A2AMovie,
  FanOutMovie,
  MultiAgentCostMovie,
  OrchestratorMovie,
  OverloadedAgentMovie,
  ReviewerLoopMovie,
  SharedStateMovie,
  SpecialistsMovie,
} from './three/MultiAgentScenes';

/* ---------- step 8 extra: interactive multi-agent cost & call estimator ---------- */
function TeamCostEstimator() {
  const [subtasks, setSubtasks] = useState(3);
  const [specialists, setSpecialists] = useState(3);
  const [reviews, setReviews] = useState(1);
  const [parallel, setParallel] = useState(true);

  // Illustrative model: 1 agent needs ~1 + subtasks calls; multi-agent adds orchestrator + review rounds
  const singleCalls = 1 + subtasks;
  const singleTokensK = Math.round((1.4 + subtasks * 0.9) * 10) / 10;

  const teamCalls = 1 + specialists * (1 + reviews) + reviews + 1;
  const teamTokensK = Math.round((1.8 + specialists * 1.6 * (1 + reviews) + reviews * 1.1) * 10) / 10;
  const waveEstimate = parallel ? 2 + reviews * 2 : 1 + specialists + reviews * 2;
  const shouldSplit = subtasks >= 3 && specialists >= 2;

  return (
    <div className="lsn-calc">
      <label className="m3d-range">
        Distinct subtasks <b>{subtasks}</b>
        <input type="range" min={1} max={6} value={subtasks} onChange={(e) => setSubtasks(Number(e.target.value))} />
      </label>

      <label className="m3d-range">
        Specialist agents <b>{specialists}</b>
        <input type="range" min={1} max={5} value={specialists} onChange={(e) => setSpecialists(Number(e.target.value))} />
      </label>

      <label className="m3d-range">
        Reviewer passes <b>{reviews}</b>
        <input type="range" min={0} max={3} value={reviews} onChange={(e) => setReviews(Number(e.target.value))} />
      </label>

      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem' }}>
        <input type="checkbox" checked={parallel} onChange={(e) => setParallel(e.target.checked)} />
        Fan out workers in parallel
      </label>

      <div className="lsn-bars" style={{ marginTop: '0.4rem' }}>
        <div className="lsn-bar">
          <span className="lsn-bar__lab">1 agent</span>
          <span className="lsn-bar__track">
            <span className="lsn-bar__fill" style={{ width: `${Math.min(100, (singleCalls / 22) * 100)}%`, background: '#60a5fa' }} />
          </span>
          <span>{singleCalls} calls</span>
        </div>
        <div className="lsn-bar" data-hi={teamCalls > singleCalls * 2 || undefined}>
          <span className="lsn-bar__lab">Multi-agent</span>
          <span className="lsn-bar__track">
            <span className="lsn-bar__fill" style={{ width: `${Math.min(100, (teamCalls / 22) * 100)}%`, background: '#f59e0b' }} />
          </span>
          <span>{teamCalls} calls</span>
        </div>
      </div>

      <p className="lsn-stats">
        Illustrative estimate: 1 agent ≈ <b>{singleTokensK}k tokens</b> ({singleCalls} calls) vs. multi-agent ≈{' '}
        <b>{teamTokensK}k tokens</b> ({teamCalls} calls, ~{waveEstimate} serial waves).
      </p>

      <p className={shouldSplit ? 'lsn-calc__ok' : 'lsn-calc__bad'}>
        {shouldSplit
          ? 'Splitting helps here: multiple distinct tool sets justify orchestrator coordination.'
          : 'Stay with 1 agent: for few subtasks or one specialist, extra agents add cost without enough payoff.'}
      </p>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'One agent, too many jobs',
    body: (
      <p>
        Suppose TripDesk tries to plan an entire three-day Tokyo trip using one agent loaded with flights, hotels,
        transit maps, visa rules, budget math, and email tools. Because every rule and tool schema sits in one crowded
        prompt, the model mixes up dates, picks the wrong tool, and blows past the $1,500 budget.
      </p>
    ),
    stage: <OverloadedAgentMovie />,
    takeaway: 'Crowding too many unrelated tools and rules into one prompt hurts reliability.',
  },
  {
    title: 'Split into specialists',
    body: (
      <p>
        The fix is division of labor: split that overloaded generalist into focused <b>specialist agents</b>. Now the
        Flights agent sees only airfare tools, the Stays agent sees only hotel tools, and the Guide agent sees only
        transit and dining tools. Shorter prompts and smaller tool menus mean fewer mistakes.
      </p>
    ),
    stage: <SpecialistsMovie />,
    takeaway: 'A specialist agent has one clear job, a short prompt, and only a couple of matching tools.',
  },
  {
    title: 'Delegate, then collect',
    body: (
      <p>
        In the <b>orchestrator-worker</b> pattern, one coordinator breaks the big goal into clean subtasks and hands each
        to the right specialist. Each worker runs its own focused loop and returns only a short summary, not all of its
        raw search clutter. The orchestrator combines those clean results into one trip plan.
      </p>
    ),
    stage: <OrchestratorMovie />,
    takeaway: 'An orchestrator isolates noisy sub-work inside specialists and collects only concise results.',
  },
  {
    title: 'Fan out in parallel',
    body: (
      <p>
        Flights, hotels, and sightseeing maps do not depend on one another, so there is no reason to run them one after
        another. With <b>parallel fan-out</b>, the orchestrator dispatches all three workers at the same time and waits
        only for the slowest one to return. Switch between both modes below.
      </p>
    ),
    stage: <FanOutMovie />,
    takeaway: 'Run independent specialists in parallel so multi-agent teams stay responsive.',
  },
  {
    title: 'A reviewer closes the loop',
    body: (
      <p>
        Even specialists miss constraints, such as drafting a $1,680 itinerary when the cap is $1,500. Adding a{' '}
        <b>reviewer</b> checks each draft against hard rules and rejects anything out of bounds with concrete feedback.
        The planner revises to $1,390 and passes on the second try. Toggle the budget cap below.
      </p>
    ),
    stage: <ReviewerLoopMovie />,
    takeaway: 'Separating creation from review catches constraint violations before the user sees them.',
  },
  {
    title: 'Coordinate through shared state',
    body: (
      <p>
        When specialists talk directly to each other in every direction, message wiring turns chaotic fast. A cleaner
        pattern stores facts in one <b>shared state</b> board that every agent reads and updates. After Flights writes a
        $620 fare, Stays immediately reads the remaining $880 budget before picking a hotel.
      </p>
    ),
    stage: <SharedStateMovie />,
    takeaway: 'Shared state gives every specialist the latest facts without tangled agent-to-agent wiring.',
  },
  {
    title: 'Across companies: Agent2Agent (A2A)',
    body: (
      <p>
        What if TripDesk needs an external airline agent run by a completely different company? The{' '}
        <b>Agent2Agent (A2A)</b> protocol lets agents advertise skills with an Agent Card, submit long-running tasks,
        answer clarifying questions, and return finished artifacts without exposing private tools or prompts.
      </p>
    ),
    stage: <A2AMovie />,
    takeaway: 'A2A connects independent agents across companies via Agent Cards, Tasks, and Artifacts.',
  },
  {
    title: 'The price of many agents',
    body: (
      <p>
        Every extra agent and review round adds model calls, repeated prompt tokens, and network hops. Multi-agent teams
        shine when tasks split cleanly or demand high reliability, yet a single agent with good tools is faster and
        cheaper for simpler work. Compare layouts below or open the estimator tab.
      </p>
    ),
    stage: <MultiAgentCostMovie />,
    extra: { label: '✎ Team cost estimator', node: <TeamCostEstimator /> },
    takeaway: 'Start with one well-tooled agent; add specialists only when context or isolation truly demands it.',
  },
];

export default function MultiAgent({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
