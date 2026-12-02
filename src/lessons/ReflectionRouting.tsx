import { useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  EvaluatorOptimizerMovie,
  FirstDraftMovie,
  OrchestratorDynamicMovie,
  ParallelAggregateMovie,
  PatternLadderMovie,
  QualityCostMovie,
  ReflectionMovie,
  RoutingMovie,
} from './three/ReflectionRoutingScenes';

/* ---------- step 8 extra: interactive pattern recommender ---------- */
function PatternPickerLab() {
  const [variedRequests, setVariedRequests] = useState(false);
  const [costlyMistakes, setCostlyMistakes] = useState(false);
  const [fixedParallel, setFixedParallel] = useState(false);
  const [dynamicSplit, setDynamicSplit] = useState(false);

  const patterns: { name: string; why: string; calls: string; color: string }[] = [];
  if (variedRequests) {
    patterns.push({
      name: 'Routing',
      why: 'Sends easy tickets to cheap lookups while saving big models for hard cases.',
      calls: '+1 tiny classifier call',
      color: '#dbeafe',
    });
  }
  if (fixedParallel) {
    patterns.push({
      name: 'Parallelization + Aggregation',
      why: 'Runs fixed independent checks at the same time to slash total wait.',
      calls: 'N calls in 1 parallel wave + 1 merge',
      color: '#fef3c7',
    });
  }
  if (costlyMistakes) {
    patterns.push({
      name: 'Evaluator-Optimizer',
      why: 'Catches missing links, length caps, or policy slips before buyers see them.',
      calls: '+2 calls per revision round',
      color: '#fee2e2',
    });
  }
  if (dynamicSplit) {
    patterns.push({
      name: 'Orchestrator-Workers',
      why: 'Decides which specialist workers to spawn only after reading the ticket.',
      calls: '1 orchestrator + dynamic workers + merge',
      color: '#ede9fe',
    });
  }

  return (
    <div className="lsn-sort">
      <p className="lsn-stats">Toggle the real pressures in your workflow to see which pattern earns its keep:</p>

      <label className="lsn-sort__row" style={{ cursor: 'pointer' }}>
        <span>Tickets range from trivial FAQ lookups to deep bug hunts</span>
        <input type="checkbox" checked={variedRequests} onChange={(e) => setVariedRequests(e.target.checked)} />
      </label>

      <label className="lsn-sort__row" style={{ cursor: 'pointer' }}>
        <span>Draft errors hurt trust, and rules are clearly checkable</span>
        <input type="checkbox" checked={costlyMistakes} onChange={(e) => setCostlyMistakes(e.target.checked)} />
      </label>

      <label className="lsn-sort__row" style={{ cursor: 'pointer' }}>
        <span>Every ticket needs the same 3 independent checks (tone, policy, facts)</span>
        <input type="checkbox" checked={fixedParallel} onChange={(e) => setFixedParallel(e.target.checked)} />
      </label>

      <label className="lsn-sort__row" style={{ cursor: 'pointer' }}>
        <span>Sub-tasks change unpredictably from one ticket to the next</span>
        <input type="checkbox" checked={dynamicSplit} onChange={(e) => setDynamicSplit(e.target.checked)} />
      </label>

      {patterns.length === 0 ? (
        <div className="lsn-calc__ok" style={{ padding: '0.75rem', borderRadius: 10, background: '#dcfce7', color: '#14532d' }}>
          <b>Recommended: Single well-prompted LLM call.</b> No extra pattern needed yet — fastest, cheapest, and easiest to debug.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.2rem' }}>
          {patterns.map((p) => (
            <div
              key={p.name}
              style={{
                padding: '0.6rem 0.8rem',
                borderRadius: 10,
                background: p.color,
                color: '#1f2937',
                border: '1px solid rgba(0,0,0,0.08)',
              }}
            >
              <b>{p.name}</b> <small style={{ opacity: 0.8 }}>({p.calls})</small>
              <div style={{ fontSize: '0.93rem', marginTop: '0.15rem' }}>{p.why}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'One pass gives you a first draft',
    body: (
      <p>
        Nora runs support at BrightShop, an online headphone store. When a buyer writes that their Studio-X headphones
        snapped on day two, Nora asks an LLM to write a warm refund reply under 60 words with a prepaid return link. On
        a single pass, the model produces a stiff 94-word draft and forgets the link completely.
      </p>
    ),
    stage: <FirstDraftMovie />,
    takeaway: 'Single-pass generation produces a first draft, often missing length rules or required details.',
  },
  {
    title: 'Reflection: critique, then revise',
    body: (
      <p>
        <b>Reflection</b> turns that one pass into Draft, Critique, and Revise. After writing Draft 1, the model puts on
        a critic's hat and checks it against Nora's checklist, spotting two exact fixes: cut 34 words and add the return
        link. Seeing both notes alongside Draft 1, it writes a crisp 52-word reply that hits every mark.
      </p>
    ),
    stage: <ReflectionMovie />,
    takeaway: 'Asking an agent to critique its own draft before answering catches obvious mistakes automatically.',
  },
  {
    title: 'Evaluator–optimizer: loop until it passes',
    body: (
      <p>
        In an <b>evaluator–optimizer</b> loop, a separate checker grades each draft against clear pass/fail rules and
        sends concrete feedback back to the writer whenever something fails. Draft 1 fails word count, Draft 2 forgets the
        link, and Draft 3 finally clears every rule. Toggle strict vs. relaxed rules below.
      </p>
    ),
    stage: <EvaluatorOptimizerMovie />,
    takeaway: 'An evaluator-optimizer loop iterates with targeted feedback until concrete rules pass.',
  },
  {
    title: 'Quality costs calls',
    body: (
      <p>
        Every critique-and-revise pass buys higher quality by spending more model calls, tokens, and seconds. The first
        revision fixes the largest mistakes; later passes deliver shrinking improvements while bills keep climbing
        steadily. Move the revision slider below to watch pass rate level off while cost climbs.
      </p>
    ),
    stage: <QualityCostMovie />,
    takeaway: 'Revision loops give diminishing quality gains while latency and token costs grow every round.',
  },
  {
    title: 'Routing: the right handler for each request',
    body: (
      <p>
        Most messages in BrightShop's inbox are simple questions like "Where is order #91?" Running a heavy agent and
        reflection loop on every ticket wastes both money and speed. A lightweight <b>Router</b> reads each request first
        and sends it down the cheapest capable lane: FAQ lookup, refund writer, or deep bug agent.
      </p>
    ),
    stage: <RoutingMovie />,
    takeaway: 'Route simple queries to fast, cheap paths and reserve heavy loops for hard tickets.',
  },
  {
    title: 'Parallelization: fan out, then aggregate',
    body: (
      <p>
        When a high-value $180 refund needs three separate checks — tone, 30-day warranty policy, and receipt match —
        running them one after another multiplies wait time. <b>Parallelization</b> fans all three fixed workers out at
        once, then feeds their outputs into an <b>Aggregator</b> that combines them into one verdict.
      </p>
    ),
    stage: <ParallelAggregateMovie />,
    takeaway: 'Run fixed independent checks in parallel, then aggregate their results into one final decision.',
  },
  {
    title: 'Orchestrator–workers: sub-tasks decided at runtime',
    body: (
      <p>
        Fixed fan-out works when every ticket needs the same three checks, yet customer requests vary wildly. One buyer
        asks only about warranty; the next asks to swap colors, change an address, and apply a promo code at once. An{' '}
        <b>Orchestrator</b> reads the ticket at runtime, invents the matching sub-tasks on the fly, and merges worker
        replies.
      </p>
    ),
    stage: <OrchestratorDynamicMovie />,
    takeaway: 'Use orchestrator-workers when you only discover which sub-tasks are needed after the request arrives.',
  },
  {
    title: 'Start simple; add patterns when they pay',
    body: (
      <p>
        Every extra router, evaluator, or orchestrator adds latency, cost, and new failure points. Start with a single
        clear prompt and clean tools; climb to routing, parallel checks, reflection, or dynamic orchestration only when
        measured bottlenecks prove the extra complexity pays off. Try the pattern picker tab to match your workload.
      </p>
    ),
    stage: <PatternLadderMovie />,
    extra: { label: '✎ Pick the right pattern', node: <PatternPickerLab /> },
    takeaway: 'Begin with one direct call and add agentic patterns only when they solve a proven bottleneck.',
  },
];

export default function ReflectionRouting({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
