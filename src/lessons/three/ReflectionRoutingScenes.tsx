import { Line, QuadraticBezierLine, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from './Movie3D';
import {
  ArrowHead,
  Card,
  CheckMark,
  CrossMark,
  INK,
  Label,
  MeterBar,
  ModelCore,
  Packet,
  ShieldBadge,
  ToolPod,
  lerp3,
} from './parts';

/* ---------- 1. One pass gives you a first draft ---------- */
function FirstDraftScene() {
  const t = useSceneTime();
  const flyIn = ease(seg(t, 0.4, 1.7));
  const glow = Math.sin(seg(t, 1.7, 2.8) * Math.PI);
  const draftOut = ease(seg(t, 2.8, 4.3));
  const flags = ease(seg(t, 4.4, 5.6));

  return (
    <group>
      <Card
        position={[-3.15, 0.72, 0]}
        w={2.3}
        h={1.18}
        color="#eff6ff"
        border="#60a5fa"
        title="Headphones snapped!"
        sub="Rule: <=60w + link"
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.18}
      />

      {flyIn > 0.04 && flyIn < 0.96 && (
        <Packet position={[lerp(-1.95, -1.1, flyIn), 0.72 + Math.sin(flyIn * Math.PI) * 0.4, 0.3]} color="#3b82f6" />
      )}

      <ModelCore position={[-0.15, 0.72, 0]} label="1-Pass LLM" sub="writes fast" w={1.85} h={1.18} glow={glow} />

      {draftOut > 0.04 && <Line points={[[0.82, 0.72, 0], [lerp(0.82, 1.68, draftOut), 0.72, 0]]} color="#f59e0b" lineWidth={3} />}

      <Card
        position={[3.0, 0.72, 0]}
        w={2.55}
        h={1.25}
        color="#fef3c7"
        border="#f59e0b"
        title="Draft 1 (94 words)"
        sub="stiff · forgot link"
        textColor="#92400e"
        titleSize={0.2}
        subSize={0.18}
        scale={draftOut}
      />

      {flags > 0.05 && (
        <group>
          <Card
            position={[1.85, -0.58, 0]}
            w={1.6}
            h={0.68}
            color="#fee2e2"
            border="#ef4444"
            title="Too long (94w)"
            textColor="#991b1b"
            titleSize={0.18}
            scale={flags}
          />
          <Card
            position={[3.7, -0.58, 0]}
            w={1.6}
            h={0.68}
            color="#fee2e2"
            border="#ef4444"
            title="No return link"
            textColor="#991b1b"
            titleSize={0.18}
            scale={flags}
          />
          <CrossMark position={[1.85, -0.05, 0.25]} scale={0.68 * flags} />
          <CrossMark position={[3.7, -0.05, 0.25]} scale={0.68 * flags} />
        </group>
      )}

      <Label position={[0, -1.75, 0]} size={0.2} color="#475569">
        A single pass rushes to finish and often misses checklist rules
      </Label>
    </group>
  );
}

/* ---------- 2. Reflection: critique, then revise ---------- */
function ReflectionScene() {
  const t = useSceneTime();
  const scan = ease(seg(t, 0.5, 2.1));
  const criticDrops = ease(seg(t, 2.2, 3.6));
  const revise = ease(seg(t, 3.8, 5.8));
  const passDone = ease(seg(t, 5.7, 6.8));

  return (
    <group>
      <Card
        position={[-3.15, 0.88, 0]}
        w={2.3}
        h={1.08}
        color="#fef3c7"
        border="#f59e0b"
        title="Draft 1 (94w)"
        sub="stiff · no link"
        textColor="#92400e"
        titleSize={0.2}
        subSize={0.18}
      />

      <Line points={[[-1.95, 0.88, 0], [-1.15, 0.88, 0]]} color="#6366f1" lineWidth={2.8} />
      {scan > 0.04 && scan < 0.96 && <Packet position={[lerp(-1.95, -1.15, scan), 0.88, 0.3]} color="#6366f1" />}

      <ModelCore
        position={[0, 0.88, 0]}
        label="Critic + Revise"
        sub={revise > 0.3 ? 'rewriting...' : 'checks draft 1'}
        w={2.25}
        h={1.16}
        glow={Math.sin(seg(t, 1.8, 5.0) * Math.PI)}
      />

      {/* Critique notes emitted */}
      <Card
        position={[-1.3, -0.35, 0]}
        w={2.25}
        h={0.62}
        color="#fee2e2"
        border="#ef4444"
        title="Cut 34 words"
        textColor="#991b1b"
        titleSize={0.18}
        scale={criticDrops}
      />
      <Card
        position={[1.3, -0.35, 0]}
        w={2.25}
        h={0.62}
        color="#fee2e2"
        border="#ef4444"
        title="Add return link"
        textColor="#991b1b"
        titleSize={0.18}
        scale={criticDrops}
      />

      <Line points={[[1.18, 0.88, 0], [1.95, 0.88, 0]]} color="#16a34a" lineWidth={2.8} />
      {revise > 0.04 && revise < 0.96 && <Packet position={[lerp(1.18, 1.95, revise), 0.88, 0.3]} color="#16a34a" />}

      <Card
        position={[3.15, 0.88, 0]}
        w={2.3}
        h={1.08}
        color="#dcfce7"
        border="#16a34a"
        title="Draft 2 (52w)"
        sub="warm + link OK"
        textColor="#14532d"
        titleSize={0.2}
        subSize={0.18}
        scale={Math.max(0.01, revise)}
      />
      {passDone > 0.4 && <CheckMark position={[4.1, 1.52, 0.3]} scale={0.8 * passDone} />}

      <MeterBar
        position={[0, -1.65, 0]}
        w={5.8}
        h={0.25}
        fill={revise > 0.7 ? 1 : 0.33}
        color={revise > 0.7 ? '#22c55e' : '#f59e0b'}
        label={revise > 0.7 ? 'Draft 2 passes all 3 rules after self-critique' : 'Draft 1 fails 2 of 3 rules...'}
        labelColor={revise > 0.7 ? '#15803d' : '#92400e'}
        labelSize={0.19}
      />
    </group>
  );
}

/* ---------- 3. Evaluator-optimizer: loop until it passes (INTERACTIVE) ---------- */
function EvaluatorOptimizerScene({ strict }: { strict: boolean }) {
  const t = useSceneTime();

  // Strict: 3 attempts (v1: 94w fail -> v2: 56w no link fail -> v3: 52w + link pass)
  // Relaxed: 1 attempt (v1: 94w passes <=100w right away)
  const round = strict ? (t < 2.6 ? 1 : t < 5.2 ? 2 : 3) : 1;
  const subP = strict ? (round === 1 ? seg(t, 0.1, 2.5) : round === 2 ? seg(t, 2.6, 5.1) : seg(t, 5.2, 7.6)) : seg(t, 0.2, 4.5);

  const forward = ease(seg(subP, 0.0, 0.42));
  const check = seg(subP, 0.42, 0.68);
  const feedback = ease(seg(subP, 0.62, 0.98));

  const willPass = !strict || round === 3;
  const evalFail = !willPass && check > 0.2;
  const evalPass = willPass && check > 0.35;

  const draftLabel =
    round === 1 ? 'v1: 94w, no link' : round === 2 ? 'v2: 56w, no link' : 'v3: 52w + link';
  const feedbackMsg = round === 1 ? 'Too long (94w > 60w)' : 'Still missing link!';

  const pktX = !willPass
    ? lerp(-2.0, 0, forward)
    : lerp(-2.0, 2.0, ease(seg(subP, 0.0, 0.85)));

  return (
    <group>
      <ModelCore
        position={[-3.1, 0.65, 0]}
        label="Generator"
        sub={`writes v${round}`}
        w={2.0}
        h={1.18}
        glow={forward < 0.35 ? 0.35 : 0}
      />

      <ShieldBadge
        position={[0, 0.65, 0]}
        title="Evaluator"
        sub={strict ? 'cap <=60w + link' : 'cap <=100w'}
        color={evalFail ? '#fee2e2' : evalPass ? '#dcfce7' : '#eef2ff'}
        border={evalFail ? '#ef4444' : evalPass ? '#16a34a' : '#6366f1'}
        textColor={INK}
        w={2.25}
        h={1.32}
        glow={check > 0 && check < 1 ? 0.4 : 0}
      />

      <Card
        position={[3.15, 0.65, 0]}
        w={2.2}
        h={1.12}
        color="#dcfce7"
        border="#16a34a"
        title="Sent to buyer"
        sub={`approved v${round}`}
        textColor="#14532d"
        titleSize={0.2}
        subSize={0.18}
        scale={evalPass ? 1 : 0.35}
        opacity={evalPass ? 1 : 0.35}
      />

      <Line points={[[-2.05, 0.65, 0], [-1.18, 0.65, 0]]} color="#6366f1" lineWidth={2.8} />
      <Line points={[[1.18, 0.65, 0], [2.0, 0.65, 0]]} color={evalPass ? '#16a34a' : '#cbd5e1'} lineWidth={2.8} />

      {/* Travelling draft pill */}
      <Card
        position={[pktX, 1.58, 0.25]}
        w={2.15}
        h={0.56}
        color={evalPass ? '#dcfce7' : evalFail ? '#fee2e2' : '#fef3c7'}
        border={evalPass ? '#16a34a' : evalFail ? '#ef4444' : '#f59e0b'}
        title={draftLabel}
        textColor={INK}
        titleSize={0.18}
      />

      {evalFail && <CrossMark position={[0.92, 1.58, 0.35]} scale={0.78} />}
      {evalPass && <CheckMark position={[4.0, 1.32, 0.35]} scale={0.85} />}

      {/* Rejection feedback loop */}
      {strict && round < 3 && (
        <group>
          <QuadraticBezierLine
            start={[0, -0.05, 0]}
            end={[-3.1, -0.05, 0]}
            mid={[-1.55, -1.18, 0]}
            color="#ef4444"
            lineWidth={2.8}
            dashed
            dashScale={6}
          />
          {feedback > 0.04 && feedback < 0.96 && (
            <Packet
              position={[lerp(0, -3.1, feedback), -0.05 - Math.sin(feedback * Math.PI) * 0.72, 0.3]}
              color="#ef4444"
            />
          )}
          <Label position={[-1.55, -1.25, 0]} size={0.19} color="#b91c1c">
            {feedbackMsg}
          </Label>
        </group>
      )}

      <Label position={[0, -1.85, 0]} size={0.19} color="#475569">
        {strict
          ? `Pass ${round} of 3: keeps looping with feedback until every check passes`
          : 'Relaxed rule lets Draft 1 ship on the first pass'}
      </Label>
    </group>
  );
}

export function EvaluatorOptimizerMovie() {
  const [strict, setStrict] = useState(true);
  return (
    <Movie3D
      duration={7.8}
      loop
      camera={[0, 1, 10]}
      caption={(t) =>
        strict
          ? t < 2.6
            ? 'Attempt 1 fails word count -> Evaluator sends red feedback back'
            : t < 5.2
              ? 'Attempt 2 is short enough, yet misses the return link -> loops again'
              : 'Attempt 3 passes both rules and exits to the buyer'
          : 'With a relaxed 100-word limit, Draft 1 passes immediately'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Evaluator rubric">
            <button type="button" aria-pressed={strict} onClick={() => setStrict(true)}>
              Strict rubric (&lt;=60w + link)
            </button>
            <button type="button" aria-pressed={!strict} onClick={() => setStrict(false)}>
              Relaxed rubric (&lt;=100w)
            </button>
          </div>
          <p className="m3d-controls__note">
            Separating the Generator from an independent Evaluator keeps revisions focused until every hard check passes.
          </p>
        </>
      }
    >
      <EvaluatorOptimizerScene strict={strict} />
    </Movie3D>
  );
}

/* ---------- 4. Quality costs calls (INTERACTIVE) ---------- */
const QUALITY_BY_ROUND = [
  { passRate: 0.62, calls: 1, wait: 1.2 },
  { passRate: 0.84, calls: 3, wait: 3.4 },
  { passRate: 0.92, calls: 5, wait: 5.6 },
  { passRate: 0.94, calls: 7, wait: 7.8 },
];

function QualityCostScene({ rounds }: { rounds: number }) {
  const t = useSceneTime();
  const cfg = QUALITY_BY_ROUND[rounds];
  const grow = ease(seg(t, 0.2, 1.5));

  const callLabels = ['1. Draft 1', '2. Critic 1', '3. Revise 1', '4. Critic 2', '5. Revise 2', '6. Critic 3', '7. Revise 3'];
  const activeCalls = callLabels.slice(0, cfg.calls);

  const bars = [
    { label: 'Pass rate', val: `${Math.round(cfg.passRate * 100)}%`, frac: cfg.passRate, x: 0.8, color: '#22c55e' },
    { label: 'LLM calls', val: `${cfg.calls}`, frac: cfg.calls / 7, x: 2.15, color: '#f59e0b' },
    { label: 'Wait time', val: `${cfg.wait.toFixed(1)}s`, frac: cfg.wait / 8, x: 3.5, color: '#ec4899' },
  ];

  return (
    <group>
      <Label position={[-2.4, 1.78, 0]} size={0.2} color="#334155">
        {`${cfg.calls} ${cfg.calls === 1 ? 'model call' : 'model calls'} stacked`}
      </Label>

      {activeCalls.map((label, idx) => {
        const isCritic = label.includes('Critic');
        const y = -1.0 + idx * 0.4;
        const pop = ease(seg(t, idx * 0.15, idx * 0.15 + 0.5));
        return (
          <Card
            key={label}
            position={[-2.4, y, 0]}
            w={2.7}
            h={0.35}
            color={isCritic ? '#fee2e2' : idx === activeCalls.length - 1 ? '#dcfce7' : '#dbeafe'}
            border={isCritic ? '#ef4444' : idx === activeCalls.length - 1 ? '#16a34a' : '#3b82f6'}
            title={label}
            textColor={INK}
            titleSize={0.18}
            scale={pop}
          />
        );
      })}

      {/* Right bar chart */}
      <mesh position={[2.15, -1.12, 0]}>
        <boxGeometry args={[4.0, 0.1, 1.1]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>

      {bars.map((b) => {
        const h = Math.max(0.2, b.frac * 2.35 * grow);
        return (
          <group key={b.label} position={[b.x, -1.07, 0]}>
            <RoundedBox args={[0.78, h, 0.78]} radius={0.07} position={[0, h / 2, 0]}>
              <meshStandardMaterial color={b.color} roughness={0.4} />
            </RoundedBox>
            <Label position={[0, h + 0.28, 0]} size={0.21} color={INK}>
              {b.val}
            </Label>
            <Label position={[0, -0.35, 0.4]} size={0.19} color="#475569">
              {b.label}
            </Label>
          </group>
        );
      })}

      <Label position={[0, -1.92, 0]} size={0.19} color="#475569">
        Illustrative costs: round 1 boosts quality most; later rounds cost more for small gains
      </Label>
    </group>
  );
}

export function QualityCostMovie() {
  const [rounds, setRounds] = useState(1);
  const cfg = QUALITY_BY_ROUND[rounds];

  return (
    <Movie3D
      duration={5.5}
      camera={[0, 1, 10]}
      caption={() =>
        `${rounds} revision ${rounds === 1 ? 'round' : 'rounds'}: ~${Math.round(cfg.passRate * 100)}% pass rate, ${cfg.calls} calls, ~${cfg.wait.toFixed(1)}s (illustrative)`
      }
      controls={
        <>
          <label className="m3d-range">
            Revision rounds <b>{rounds}</b> ({cfg.calls} calls)
            <input
              type="range"
              min={0}
              max={3}
              step={1}
              value={rounds}
              onChange={(e) => setRounds(Number(e.target.value))}
            />
          </label>
          <p className="m3d-controls__note">
            Slide from 0 to 3 rounds: notice pass rate climbs 22 points on round 1, then only 2 points on round 3 while cost doubles.
          </p>
        </>
      }
    >
      <QualityCostScene rounds={rounds} />
    </Movie3D>
  );
}

/* ---------- 5. Routing: the right handler for each request (INTERACTIVE) ---------- */
type TicketKey = 'status' | 'refund' | 'crash';

const ROUTING_LANES: {
  key: TicketKey;
  label: string;
  ticket: string;
  y: number;
  handler: string;
  cost: string;
  color: string;
  border: string;
}[] = [
  {
    key: 'status',
    label: 'Where is order #91?',
    ticket: 'Where is order #91?',
    y: 1.25,
    handler: 'Fast FAQ / DB Lookup',
    cost: '$0.001 · 0.3s',
    color: '#dcfce7',
    border: '#16a34a',
  },
  {
    key: 'refund',
    label: 'Headphones snapped',
    ticket: 'Headphones snapped!',
    y: 0.15,
    handler: 'Refund + Critic Loop',
    cost: '$0.015 · 2.5s',
    color: '#fef3c7',
    border: '#f59e0b',
  },
  {
    key: 'crash',
    label: 'App crashes at pay',
    ticket: 'Checkout error 502',
    y: -0.95,
    handler: 'Bug Triage Agent',
    cost: '$0.040 · 6.0s',
    color: '#ede9fe',
    border: '#7c3aed',
  },
];

function RoutingScene({ ticket }: { ticket: TicketKey }) {
  const t = useSceneTime();
  const chosen = ROUTING_LANES.find((l) => l.key === ticket) ?? ROUTING_LANES[0];
  const enter = ease(seg(t, 0.3, 1.8));
  const route = ease(seg(t, 2.0, 4.2));

  return (
    <group>
      <Card
        position={[-3.3, 0.15, 0]}
        w={2.15}
        h={1.04}
        color="#eff6ff"
        border="#3b82f6"
        title={chosen.ticket}
        sub="incoming ticket"
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.18}
      />

      <Line points={[[-2.18, 0.15, 0], [-1.72, 0.15, 0]]} color="#3b82f6" lineWidth={2.8} />
      {enter > 0.04 && enter < 0.96 && <Packet position={[lerp(-2.18, -1.72, enter), 0.15, 0.3]} color="#3b82f6" />}

      <ModelCore
        position={[-0.75, 0.15, 0]}
        label="Router"
        sub="picks 1 lane"
        w={1.85}
        h={1.2}
        glow={enter > 0.7 && route < 0.4 ? 0.5 : 0}
      />

      {ROUTING_LANES.map((lane) => {
        const active = lane.key === ticket;
        const lit = active && route > 0.65;
        return (
          <group key={lane.key}>
            <Line
              points={[[0.22, 0.15, 0], [1.22, lane.y, 0]]}
              color={active ? lane.border : '#cbd5e1'}
              lineWidth={active ? 3.2 : 1.8}
            />
            {active && route > 0.04 && route < 0.96 && (
              <Packet position={lerp3([0.22, 0.15, 0.3], [1.22, lane.y, 0.3], route)} color={lane.border} />
            )}
            <Card
              position={[2.72, lane.y, 0]}
              w={2.95}
              h={0.82}
              color={lit ? lane.color : active ? '#ffffff' : '#f8fafc'}
              border={active ? lane.border : '#cbd5e1'}
              title={lane.handler}
              sub={lane.cost}
              textColor={active ? INK : '#64748b'}
              titleSize={0.19}
              subSize={0.18}
              opacity={active ? 1 : 0.45}
              glow={lit ? 0.22 : 0}
            />
            {lit && <CheckMark position={[4.35, lane.y, 0.28]} scale={0.68} />}
          </group>
        );
      })}

      <Label position={[0, -1.85, 0]} size={0.19} color="#475569">
        Easy tickets take the cheap lane; heavy loops run only when needed
      </Label>
    </group>
  );
}

export function RoutingMovie() {
  const [ticket, setTicket] = useState<TicketKey>('status');
  const chosen = ROUTING_LANES.find((l) => l.key === ticket) ?? ROUTING_LANES[0];

  return (
    <Movie3D
      duration={6.2}
      loop
      camera={[0, 1, 10]}
      caption={() => `Router sends "${chosen.ticket}" to ${chosen.handler} (${chosen.cost})`}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Pick an incoming support ticket">
            {ROUTING_LANES.map((l) => (
              <button key={l.key} type="button" aria-pressed={ticket === l.key} onClick={() => setTicket(l.key)}>
                {l.label}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            A small classifier routes easy questions to fast lookups while reserving expensive multi-step agents for tough bugs.
          </p>
        </>
      }
    >
      <RoutingScene ticket={ticket} />
    </Movie3D>
  );
}

/* ---------- 6. Parallelization: fan out, then aggregate ---------- */
const CHECK_WORKERS = [
  { name: 'Tone Check', y: 1.32, result: 'warm (pass)', color: '#3b82f6', bg: '#dbeafe' },
  { name: 'Policy Check', y: 0.22, result: 'day 2 <= 30d', color: '#16a34a', bg: '#dcfce7' },
  { name: 'Fact Check', y: -0.88, result: 'SKU valid', color: '#f59e0b', bg: '#fef3c7' },
];

function ParallelAggregateScene() {
  const t = useSceneTime();
  const fanOut = ease(seg(t, 0.4, 1.8));
  const work = seg(t, 1.8, 3.8);
  const fanIn = ease(seg(t, 3.9, 5.4));
  const done = ease(seg(t, 5.4, 6.6));

  return (
    <group>
      <Card
        position={[-3.35, 0.22, 0]}
        w={2.0}
        h={1.1}
        color="#eff6ff"
        border="#3b82f6"
        title="Refund Claim"
        sub="$180 Studio-X"
        textColor="#1e3a8a"
        titleSize={0.2}
        subSize={0.18}
      />

      {CHECK_WORKERS.map((w) => {
        const running = work > 0 && work < 1;
        const finished = work >= 1;
        return (
          <group key={w.name}>
            <Line points={[[-2.3, 0.22, 0], [-1.25, w.y, 0]]} color={w.color} lineWidth={2.5} />
            <Line points={[[1.25, w.y, 0], [2.15, 0.22, 0]]} color={w.color} lineWidth={2.5} />

            {fanOut > 0.04 && fanOut < 0.96 && (
              <Packet position={lerp3([-2.3, 0.22, 0.3], [-1.25, w.y, 0.3], fanOut)} color={w.color} />
            )}
            {fanIn > 0.04 && fanIn < 0.96 && (
              <Packet position={lerp3([1.25, w.y, 0.3], [2.15, 0.22, 0.3], fanIn)} color="#16a34a" />
            )}

            <ToolPod
              position={[0, w.y, 0]}
              label={w.name}
              sub={finished ? w.result : running ? 'checking...' : 'ready'}
              color={finished ? w.bg : '#ffffff'}
              border={w.color}
              textColor={INK}
              w={2.45}
              h={0.82}
              spin={running ? t * 10 : 0}
              glow={running ? 0.45 : 0}
            />
          </group>
        );
      })}

      <ModelCore
        position={[3.25, 0.22, 0]}
        label="Aggregator"
        sub={done > 0.5 ? 'All 3 passed!' : 'waits for all 3'}
        color={done > 0.5 ? '#dcfce7' : '#eef2ff'}
        accent={done > 0.5 ? '#16a34a' : '#6366f1'}
        textColor={INK}
        w={2.25}
        h={1.2}
        glow={done * 0.35}
      />
      {done > 0.6 && <CheckMark position={[4.15, 0.98, 0.3]} scale={0.82 * done} />}

      <MeterBar
        position={[0, -1.82, 0]}
        w={6.0}
        h={0.24}
        fill={seg(t, 0.4, 5.4)}
        color={done > 0.5 ? '#22c55e' : '#3b82f6'}
        label="All 3 fixed checks run at once, then merge into one final decision"
        labelColor="#334155"
        labelSize={0.19}
      />
    </group>
  );
}

/* ---------- 7. Orchestrator-workers: sub-tasks decided at runtime ---------- */
const DYNAMIC_THREE = [
  { x: -2.95, title: 'Swap SKU', sub: 'Studio-X Black', color: '#dbeafe', border: '#3b82f6' },
  { x: 0, title: 'Update Addr', sub: '14 Pine St', color: '#fef3c7', border: '#f59e0b' },
  { x: 2.95, title: 'Apply Promo', sub: 'SAVE15 credit', color: '#dcfce7', border: '#16a34a' },
];

function OrchestratorDynamicScene() {
  const t = useSceneTime();
  const secondTicket = t >= 4.0;
  const localT = secondTicket ? t - 4.0 : t;
  const spawn = ease(seg(localT, 0.6, 1.8));
  const merge = ease(seg(localT, 2.2, 3.4));

  return (
    <group>
      <Card
        position={[-3.1, 1.18, 0]}
        w={2.45}
        h={0.88}
        color="#eff6ff"
        border="#3b82f6"
        title={secondTicket ? 'Ticket B: Swap + Addr + Promo' : 'Ticket A: Warranty check?'}
        sub={secondTicket ? 'needs 3 workers' : 'needs 1 worker'}
        textColor="#1e3a8a"
        titleSize={0.18}
        subSize={0.18}
      />

      <Line points={[[-1.82, 1.18, 0], [-1.22, 1.18, 0]]} color="#6366f1" lineWidth={2.8} />

      <ModelCore
        position={[0, 1.18, 0]}
        label="Orchestrator"
        sub={secondTicket ? 'spawns 3 live' : 'spawns 1 live'}
        w={2.35}
        h={1.06}
        glow={spawn > 0.2 && merge < 0.8 ? 0.4 : 0}
      />

      <Line points={[[1.22, 1.18, 0], [1.95, 1.18, 0]]} color="#16a34a" lineWidth={2.8} />

      <Card
        position={[3.15, 1.18, 0]}
        w={2.3}
        h={0.88}
        color="#dcfce7"
        border="#16a34a"
        title={secondTicket ? '3 tasks done!' : 'Warranty OK!'}
        sub="merged reply"
        textColor="#14532d"
        titleSize={0.19}
        subSize={0.18}
        scale={Math.max(0.01, merge)}
      />

      {!secondTicket ? (
        <group>
          <Line points={[[0, 0.6, 0], [0, -0.1, 0]]} color="#3b82f6" lineWidth={3} />
          <ToolPod
            position={[0, -0.58, 0]}
            label="Warranty Worker"
            sub={merge > 0.4 ? 'active 2 yrs' : 'running...'}
            color="#dbeafe"
            border="#3b82f6"
            textColor={INK}
            w={2.6}
            h={0.92}
            spin={spawn > 0.3 && merge < 0.7 ? t * 10 : 0}
            scale={spawn}
          />
        </group>
      ) : (
        <group>
          {DYNAMIC_THREE.map((w) => (
            <group key={w.title}>
              <Line points={[[0, 0.6, 0], [w.x, -0.1, 0]]} color={w.border} lineWidth={2.5} />
              <ToolPod
                position={[w.x, -0.58, 0]}
                label={w.title}
                sub={w.sub}
                color={w.color}
                border={w.border}
                textColor={INK}
                w={2.35}
                h={0.92}
                spin={spawn > 0.3 && merge < 0.7 ? t * 10 : 0}
                scale={spawn}
              />
            </group>
          ))}
        </group>
      )}

      <Label position={[0, -1.78, 0]} size={0.19} color="#475569">
        {secondTicket
          ? 'Ticket B arrived with 3 mixed asks -> Orchestrator creates 3 matching workers live'
          : 'Ticket A only needed 1 lookup -> Orchestrator spawns just 1 worker'}
      </Label>
    </group>
  );
}

/* ---------- 8. Start simple; add patterns when they pay ---------- */
const LADDER_RUNGS = [
  { x: -3.15, y: -0.78, h: 0.72, title: '1. Single Call', sub: 'Start here', color: '#dcfce7', border: '#16a34a' },
  { x: -1.05, y: -0.45, h: 1.0, title: '2. + Router', sub: 'Cut cost', color: '#dbeafe', border: '#3b82f6' },
  { x: 1.05, y: -0.08, h: 1.34, title: '3. + Eval / Fan', sub: 'Speed & rules', color: '#fef3c7', border: '#f59e0b' },
  { x: 3.15, y: 0.32, h: 1.66, title: '4. Orchestrator', sub: 'Dynamic tasks', color: '#ede9fe', border: '#7c3aed' },
];

function PatternLadderScene() {
  const t = useSceneTime();
  const active = Math.min(3, Math.floor(seg(t, 0.4, 6.2) * 4));

  return (
    <group>
      <Label position={[0, 1.82, 0]} size={0.21} color="#334155">
        Only climb to the next pattern when data proves the current one falls short
      </Label>

      {LADDER_RUNGS.map((r, idx) => {
        const reached = idx <= active;
        const glow = idx === active ? 0.25 : 0;
        return (
          <group key={r.title}>
            <Card
              position={[r.x, r.y, 0]}
              w={1.92}
              h={r.h}
              color={reached ? r.color : '#f1f5f9'}
              border={reached ? r.border : '#cbd5e1'}
              title={r.title}
              sub={r.sub}
              textColor={reached ? INK : '#64748b'}
              titleSize={0.18}
              subSize={0.18}
              glow={glow}
            />
            {idx < 3 && (
              <ArrowHead position={[r.x + 1.05, r.y + r.h * 0.25, 0.2]} angle={0.32} color={reached ? r.border : '#cbd5e1'} scale={0.7} />
            )}
          </group>
        );
      })}

      <MeterBar
        position={[0, -1.78, 0]}
        w={6.0}
        h={0.25}
        fill={(active + 1) / 4}
        color={LADDER_RUNGS[active].border}
        label={`Complexity & cost level: ${active + 1} / 4 — earn every extra moving part`}
        labelColor="#475569"
        labelSize={0.19}
      />
    </group>
  );
}

/* ---------- static movie exports ---------- */
export const FirstDraftMovie = () => (
  <Movie3D
    duration={6.5}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.6
        ? 'Nora asks for a refund reply under 60 words with a return link'
        : 'One single pass rushes out 94 words and forgets the link completely'
    }
  >
    <FirstDraftScene />
  </Movie3D>
);

export const ReflectionMovie = () => (
  <Movie3D
    duration={7.2}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.2
        ? 'Draft 1 enters a self-critique pass'
        : t < 4.2
          ? 'The critic spots two concrete flaws: too long and no link'
          : 'Rewriting with that critique produces a crisp 52-word reply'
    }
  >
    <ReflectionScene />
  </Movie3D>
);

export const ParallelAggregateMovie = () => (
  <Movie3D
    duration={7.2}
    loop
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.0
        ? 'A refund claim fans out to three independent checkers at once'
        : t < 4.2
          ? 'Tone, Policy, and Fact workers run simultaneously'
          : 'Aggregator combines all three verdicts into one approval'
    }
  >
    <ParallelAggregateScene />
  </Movie3D>
);

export const OrchestratorDynamicMovie = () => (
  <Movie3D
    duration={8.0}
    loop
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 4.0
        ? 'Simple ticket: Orchestrator inspects it live and spawns just 1 worker'
        : 'Complex 3-part ticket: Orchestrator spawns 3 tailored workers on the fly'
    }
  >
    <OrchestratorDynamicScene />
  </Movie3D>
);

export const PatternLadderMovie = () => (
  <Movie3D
    duration={7.0}
    loop
    camera={[0, 1, 10]}
    caption={() => 'Start with one good prompt; climb the complexity ladder only where bottlenecks pay'}
  >
    <PatternLadderScene />
  </Movie3D>
);
