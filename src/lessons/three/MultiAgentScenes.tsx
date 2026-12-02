import { Line, QuadraticBezierLine, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from './Movie3D';
import {
  Card,
  CheckMark,
  CrossMark,
  INK,
  Label,
  MeterBar,
  ModelCore,
  Packet,
  TCOL,
  ToolPod,
  lerp3,
  type Vec3,
} from './parts';

/* ---------- 1. One agent, too many jobs ---------- */
const CROWDED_TOOLS = [
  'Flights',
  'Hotels',
  'Trains',
  'Weather',
  'Budget',
  'Visa',
  'Email',
  'Calendar',
];

function OverloadedAgentScene() {
  const t = useSceneTime();
  const pile = ease(seg(t, 0.4, 3.4));
  const stress = seg(t, 2.8, 5.2);
  const failOut = ease(seg(t, 4.8, 6.3));
  const wobble = stress > 0.1 ? Math.sin(t * 18) * 0.05 * stress : 0;

  return (
    <group>
      <Label position={[-2.95, 1.82, 0]} size={0.2} color="#991b1b">Too many jobs in 1 context</Label>

      {CROWDED_TOOLS.map((tool, k) => {
        const col = k % 2;
        const row = Math.floor(k / 2);
        const startPos: Vec3 = [-3.65 + col * 1.35, 1.25 - row * 0.68, 0];
        const stackPos: Vec3 = [-2.95 + (k % 2) * 0.22, -0.78 + k * 0.28, (k % 3) * 0.08];
        const p = ease(seg(pile, k * 0.08, k * 0.08 + 0.45));
        return (
          <Card
            key={tool}
            position={lerp3(startPos, stackPos, p)}
            w={1.45}
            h={0.44}
            color={k > 4 && stress > 0.3 ? '#fecaca' : TCOL[k % TCOL.length]}
            title={tool}
            textColor={INK}
            titleSize={0.18}
          />
        );
      })}

      {/* Tangled wires */}
      {stress > 0.1 &&
        [-0.7, -0.25, 0.2, 0.65].map((dy, idx) => (
          <QuadraticBezierLine
            key={dy}
            start={[-1.9, dy, 0]}
            end={[-0.95, dy * 0.5, 0]}
            mid={[-1.4, dy + (idx % 2 === 0 ? 0.45 : -0.45), 0.3]}
            color="#ef4444"
            lineWidth={2.2}
            transparent
            opacity={stress * 0.85}
          />
        ))}

      <ModelCore
        position={[-0.05 + wobble, 0.35, 0]}
        label="1 Agent"
        sub={stress > 0.4 ? 'confused!' : 'overloaded'}
        color={stress > 0.4 ? '#fee2e2' : '#e0e7ff'}
        accent={stress > 0.4 ? '#ef4444' : '#6366f1'}
        textColor={stress > 0.4 ? '#991b1b' : '#3730a3'}
        w={1.95}
        h={1.3}
        glow={stress}
      />

      {failOut > 0.05 && (
        <Line points={[[0.98, 0.35, 0], [lerp(0.98, 1.95, failOut), 0.35, 0]]} color="#ef4444" lineWidth={3} />
      )}

      <Card
        position={[3.15, 0.35, 0]}
        w={2.3}
        h={1.25}
        color="#fee2e2"
        border="#ef4444"
        title="Wrong dates & $2,100"
        sub="missed $1,500 cap"
        textColor="#991b1b"
        titleSize={0.19}
        subSize={0.18}
        scale={failOut}
      />
      {failOut > 0.7 && <CrossMark position={[4.1, 1.1, 0.3]} scale={0.85} />}

      <MeterBar
        position={[0, -1.72, 0]}
        w={6.4}
        h={0.25}
        fill={0.35 + pile * 0.65}
        color={stress > 0.3 ? '#ef4444' : '#f59e0b'}
        label="Too many tools + huge instructions crowd the window and cause mistakes"
        labelColor="#991b1b"
        labelSize={0.19}
      />
    </group>
  );
}

/* ---------- 2. Split into specialists ---------- */
const SPECIALISTS = [
  {
    name: 'Flights',
    x: -2.95,
    color: '#dbeafe',
    border: '#3b82f6',
    tools: ['search_flights', 'check_fare'],
  },
  {
    name: 'Stays',
    x: 0.0,
    color: '#dcfce7',
    border: '#16a34a',
    tools: ['find_hotels', 'check_rates'],
  },
  {
    name: 'Guide',
    x: 2.95,
    color: '#fef3c7',
    border: '#f59e0b',
    tools: ['transit_map', 'food_spots'],
  },
];

function SpecialistsScene() {
  const t = useSceneTime();
  const split = ease(seg(t, 0.5, 2.5));
  const revealTools = ease(seg(t, 2.7, 4.6));

  return (
    <group>
      {SPECIALISTS.map((sp) => {
        const cx = lerp(0, sp.x, split);
        return (
          <group key={sp.name} position={[cx, 0, 0]}>
            <Card
              position={[0, 1.48, 0]}
              w={2.1}
              h={0.5}
              color="#f8fafc"
              border={sp.border}
              title="short prompt"
              textColor="#334155"
              titleSize={0.18}
              opacity={revealTools}
            />

            <ModelCore
              position={[0, 0.52, 0]}
              label={sp.name}
              sub="specialist"
              color={sp.color}
              accent={sp.border}
              textColor={INK}
              w={2.15}
              h={1.08}
              glow={revealTools * 0.25}
            />

            {sp.tools.map((tool, k) => (
              <Card
                key={tool}
                position={[0, -0.52 - k * 0.6, 0]}
                w={2.1}
                h={0.46}
                color="#ffffff"
                border={sp.border}
                title={tool}
                textColor={INK}
                titleSize={0.18}
                scale={revealTools}
              />
            ))}
          </group>
        );
      })}

      <Label position={[0, -1.82, 0]} size={0.21} color="#15803d">
        Each specialist gets one narrow role and only the tools it actually needs
      </Label>
    </group>
  );
}

/* ---------- 3. Delegate, then collect ---------- */
function OrchestratorScene() {
  const t = useSceneTime();
  const goalIn = ease(seg(t, 0.3, 1.3));
  const down1 = ease(seg(t, 1.4, 2.4));
  const up1 = ease(seg(t, 2.8, 3.8));
  const down2 = ease(seg(t, 4.0, 5.0));
  const up2 = ease(seg(t, 5.4, 6.3));
  const mergeOut = ease(seg(t, 6.2, 7.2));

  return (
    <group>
      <Card
        position={[-3.25, 1.3, 0]}
        w={2.15}
        h={0.88}
        color="#dbeafe"
        border="#3b82f6"
        title="Tokyo 3d < $1,500"
        sub="user goal"
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.18}
      />
      <Line points={[[-2.12, 1.3, 0], [-1.22, 1.3, 0]]} color="#3b82f6" lineWidth={2.5} />
      {goalIn > 0.05 && goalIn < 0.95 && <Packet position={[lerp(-2.12, -1.22, goalIn), 1.3, 0.3]} color="#3b82f6" />}

      <ModelCore
        position={[0, 1.3, 0]}
        label="Orchestrator"
        sub="splits & collects"
        w={2.3}
        h={1.04}
        glow={mergeOut * 0.4}
      />

      <Line points={[[1.2, 1.3, 0], [2.12, 1.3, 0]]} color="#16a34a" lineWidth={2.5} />
      <Card
        position={[3.25, 1.3, 0]}
        w={2.2}
        h={0.94}
        color="#dcfce7"
        border="#16a34a"
        title="Trip Plan: $1,100"
        sub="flight + stay"
        textColor="#14532d"
        titleSize={0.19}
        subSize={0.18}
        scale={mergeOut}
      />
      {mergeOut > 0.7 && <CheckMark position={[4.15, 1.9, 0.3]} scale={0.75} />}

      {/* Worker branches */}
      <Line points={[[-0.45, 0.72, 0], [-2.25, -0.45, 0]]} color="#3b82f6" lineWidth={3} />
      <Line points={[[0.45, 0.72, 0], [2.25, -0.45, 0]]} color="#16a34a" lineWidth={3} />

      <ToolPod
        position={[-2.25, -0.95, 0]}
        label="Flights worker"
        sub={up1 > 0.5 ? '$620 JL-62' : 'searches airfare'}
        color={up1 > 0.5 ? '#dbeafe' : '#ffffff'}
        border="#3b82f6"
        textColor={INK}
        w={2.35}
        h={0.95}
        spin={down1 > 0.7 && up1 < 0.2 ? t * 10 : 0}
      />

      <ToolPod
        position={[2.25, -0.95, 0]}
        label="Stays worker"
        sub={up2 > 0.5 ? '$480 Shinjuku' : 'searches hotels'}
        color={up2 > 0.5 ? '#dcfce7' : '#ffffff'}
        border="#16a34a"
        textColor={INK}
        w={2.35}
        h={0.95}
        spin={down2 > 0.7 && up2 < 0.2 ? t * 10 : 0}
      />

      {down1 > 0.04 && down1 < 0.96 && (
        <Packet position={lerp3([-0.45, 0.72, 0.3], [-2.25, -0.45, 0.3], down1)} color="#3b82f6" />
      )}
      {up1 > 0.04 && up1 < 0.96 && (
        <Packet position={lerp3([-2.25, -0.45, 0.3], [-0.45, 0.72, 0.3], up1)} color="#16a34a" />
      )}
      {down2 > 0.04 && down2 < 0.96 && (
        <Packet position={lerp3([0.45, 0.72, 0.3], [2.25, -0.45, 0.3], down2)} color="#16a34a" />
      )}
      {up2 > 0.04 && up2 < 0.96 && (
        <Packet position={lerp3([2.25, -0.45, 0.3], [0.45, 0.72, 0.3], up2)} color="#16a34a" />
      )}

      <Label position={[0, -1.85, 0]} size={0.2} color="#475569">
        The orchestrator assigns focused subtasks and merges the short answers
      </Label>
    </group>
  );
}

/* ---------- 4. Fan out in parallel (INTERACTIVE) ---------- */
const WORKERS = [
  { name: 'Flights', x: -3.0, color: '#3b82f6', bg: '#dbeafe', out: '$620' },
  { name: 'Stays', x: 0.0, color: '#16a34a', bg: '#dcfce7', out: '$480' },
  { name: 'Guide', x: 3.0, color: '#f59e0b', bg: '#fef3c7', out: '3-day map' },
];

function FanOutScene({ parallel }: { parallel: boolean }) {
  const t = useSceneTime();

  return (
    <group>
      <ModelCore position={[0, 1.38, 0]} label="Orchestrator" sub="fan-out" w={2.4} h={0.96} glow={0.2} />

      {WORKERS.map((w, idx) => {
        const start = parallel ? 0.5 : 0.35 + idx * 1.75;
        const down = ease(seg(t, start, start + 0.65));
        const work = seg(t, start + 0.65, start + 1.15);
        const up = ease(seg(t, start + 1.15, start + 1.7));

        return (
          <group key={w.name}>
            <Line points={[[idx === 0 ? -0.6 : idx === 2 ? 0.6 : 0, 0.85, 0], [w.x, 0.05, 0]]} color="#cbd5e1" lineWidth={2.5} />

            {down > 0.02 && work < 0.05 && (
              <Packet position={lerp3([0, 0.85, 0.3], [w.x, 0.05, 0.3], down)} color={w.color} />
            )}
            {up > 0.02 && up < 0.98 && (
              <Packet position={lerp3([w.x, 0.05, 0.3], [0, 0.85, 0.3], up)} color="#16a34a" />
            )}

            <ToolPod
              position={[w.x, -0.45, 0]}
              label={w.name}
              sub={up > 0.7 ? w.out : work > 0 && work < 1 ? 'working...' : 'ready'}
              color={up > 0.7 ? w.bg : '#ffffff'}
              border={w.color}
              textColor={INK}
              w={2.2}
              h={0.92}
              spin={work > 0 && work < 1 ? t * 10 : 0}
              glow={work > 0 && work < 1 ? 0.5 : 0}
            />
          </group>
        );
      })}

      <MeterBar
        position={[0, -1.7, 0]}
        w={6.4}
        h={0.26}
        fill={parallel ? Math.min(0.36, seg(t, 0.4, 2.4) * 0.36) : Math.min(1, seg(t, 0.35, 5.6))}
        color={parallel ? '#22c55e' : '#f59e0b'}
        label={
          parallel
            ? 'Parallel fan-out: all 3 specialists run in 1 wave (~2s illustrative)'
            : 'Sequential: specialists wait in line for 3 waves (~6s illustrative)'
        }
        labelColor={parallel ? '#15803d' : '#92400e'}
        labelSize={0.2}
      />
    </group>
  );
}

export function FanOutMovie() {
  const [parallel, setParallel] = useState(true);

  return (
    <Movie3D
      duration={6.8}
      loop
      camera={[0, 1, 10]}
      caption={() =>
        parallel
          ? 'Fan-out: the orchestrator launches independent workers at the same time'
          : 'One by one: each specialist waits for the previous one to finish'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Dispatch mode">
            <button type="button" aria-pressed={parallel} onClick={() => setParallel(true)}>
              Parallel fan-out
            </button>
            <button type="button" aria-pressed={!parallel} onClick={() => setParallel(false)}>
              One by one
            </button>
          </div>
          <p className="m3d-controls__note">
            Flights, hotels, and city transit do not depend on each other, so fanning out finishes in the time of the slowest worker.
          </p>
        </>
      }
    >
      <FanOutScene parallel={parallel} />
    </Movie3D>
  );
}

/* ---------- 5. A reviewer closes the loop (INTERACTIVE) ---------- */
function ReviewerLoopScene({ strict }: { strict: boolean }) {
  const t = useSceneTime();

  // Strict: Draft1 ($1,680) -> Reviewer rejects -> feedback loop -> Draft2 ($1,390) -> Approved
  // Flexible: Draft1 ($1,680) -> Reviewer approves immediately
  const send1 = ease(seg(t, 0.4, 2.0));
  const check1 = ease(seg(t, 2.0, 3.0));
  const revise = strict ? ease(seg(t, 3.0, 4.4)) : 0;
  const send2 = strict ? ease(seg(t, 4.4, 5.8)) : 0;
  const approve = strict ? ease(seg(t, 5.8, 7.0)) : ease(seg(t, 3.0, 4.6));

  const draftPos = !strict
    ? lerp3([-2.2, 0.45, 0.25], [2.2, 0.45, 0.25], ease(seg(t, 0.4, 3.4)))
    : send2 > 0.05
      ? lerp3([-2.2, 0.45, 0.25], [2.2, 0.45, 0.25], send2)
      : lerp3([-2.2, 0.45, 0.25], [0, 0.45, 0.25], send1);

  return (
    <group>
      <ModelCore position={[-3.15, 0.45, 0]} label="Planner" sub={strict && revise > 0.6 ? 'cuts $290' : 'drafts trip'} w={1.9} h={1.2} />

      <Card
        position={[0, 0.45, 0]}
        w={2.15}
        h={1.25}
        color={strict && check1 > 0.3 && send2 < 0.6 ? '#fee2e2' : approve > 0.4 ? '#dcfce7' : '#eef2ff'}
        border={strict && check1 > 0.3 && send2 < 0.6 ? '#ef4444' : approve > 0.4 ? '#16a34a' : '#6366f1'}
        title="Reviewer"
        sub={strict ? 'cap: $1,500' : 'cap: $2,000'}
        textColor={INK}
        titleSize={0.21}
        subSize={0.18}
      />

      <Card
        position={[3.15, 0.45, 0]}
        w={2.2}
        h={1.2}
        color="#dcfce7"
        border="#16a34a"
        title="Approved Plan"
        sub={strict ? '$1,390 OK' : '$1,680 OK'}
        textColor="#14532d"
        titleSize={0.21}
        subSize={0.18}
        scale={approve}
      />

      <Line points={[[-2.12, 0.45, 0], [-1.12, 0.45, 0]]} color="#6366f1" lineWidth={2.5} />
      <Line points={[[1.12, 0.45, 0], [2.0, 0.45, 0]]} color="#16a34a" lineWidth={2.5} />

      {/* Travelling draft */}
      <Card
        position={[draftPos[0], draftPos[1] + 0.92, draftPos[2]]}
        w={2.05}
        h={0.56}
        color={strict && send2 < 0.1 ? '#fef3c7' : '#dcfce7'}
        border={strict && send2 < 0.1 ? '#f59e0b' : '#16a34a'}
        title={strict && send2 > 0.05 ? 'v2: $1,390' : 'v1: $1,680'}
        textColor={INK}
        titleSize={0.19}
      />

      {strict && check1 > 0.2 && send2 < 0.6 && <CrossMark position={[0.95, 1.48, 0.35]} scale={0.78 * check1} />}
      {approve > 0.5 && <CheckMark position={[3.95, 1.2, 0.35]} scale={0.85 * approve} />}

      {/* Feedback loop arc */}
      {strict && (
        <group>
          <QuadraticBezierLine start={[0, -0.25, 0]} end={[-3.15, -0.25, 0]} mid={[-1.58, -1.25, 0]} color="#ef4444" lineWidth={2.8} dashed dashScale={6} />
          {revise > 0.04 && revise < 0.96 && (
            <Packet
              position={[
                lerp(0, -3.15, revise),
                -0.25 - Math.sin(revise * Math.PI) * 0.72,
                0.3,
              ]}
              color="#ef4444"
            />
          )}
          <Label position={[-1.58, -1.32, 0]} size={0.19} color="#b91c1c">
            Over $1,500 — pick a cheaper hotel
          </Label>
        </group>
      )}
    </group>
  );
}

export function ReviewerLoopMovie() {
  const [strict, setStrict] = useState(true);

  return (
    <Movie3D
      duration={7.5}
      loop
      camera={[0, 1, 10]}
      caption={(t) =>
        strict
          ? t < 3.5
            ? 'Draft 1 costs $1,680 — Reviewer rejects it as over budget'
            : 'Planner swaps hotels to $1,390 and Reviewer approves v2'
          : 'With a $2,000 budget, Draft 1 ($1,680) passes on the first check'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Budget rule">
            <button type="button" aria-pressed={strict} onClick={() => setStrict(true)}>
              Strict cap ($1,500)
            </button>
            <button type="button" aria-pressed={!strict} onClick={() => setStrict(false)}>
              Flexible cap ($2,000)
            </button>
          </div>
          <p className="m3d-controls__note">
            A separate reviewer checks rules with fresh eyes and sends concrete feedback back until the plan passes.
          </p>
        </>
      }
    >
      <ReviewerLoopScene strict={strict} />
    </Movie3D>
  );
}

/* ---------- 6. Coordinate through shared state ---------- */
function SharedStateScene() {
  const t = useSceneTime();
  const flightWrite = ease(seg(t, 0.6, 2.5));
  const stayRead = ease(seg(t, 2.8, 3.9));
  const stayWrite = ease(seg(t, 4.0, 5.4));
  const guideRead = ease(seg(t, 5.6, 7.0));

  const budgetLeft = stayWrite > 0.7 ? '$400' : flightWrite > 0.7 ? '$880' : '$1,500';
  const flightRow = flightWrite > 0.7 ? 'flight: JL-62 ($620)' : 'flight: pending';
  const stayRow = stayWrite > 0.7 ? 'stay: Shinjuku ($480)' : 'stay: pending';

  return (
    <group>
      {/* Central Shared State Board */}
      <group position={[0, 0.22, 0]}>
        <RoundedBox args={[2.75, 2.48, 0.24]} radius={0.1}>
          <meshStandardMaterial color="#eef2ff" emissive="#6366f1" emissiveIntensity={0.08} />
        </RoundedBox>
        <Label position={[0, 0.96, 0.16]} size={0.21} color="#3730a3">Shared Trip Board</Label>
        <Card
          position={[0, 0.42, 0.14]}
          w={2.42}
          h={0.48}
          color={stayWrite > 0.7 ? '#dcfce7' : '#ffffff'}
          border="#6366f1"
          title={`budget left: ${budgetLeft}`}
          titleSize={0.18}
          textColor={INK}
        />
        <Card
          position={[0, -0.14, 0.14]}
          w={2.42}
          h={0.48}
          color={flightWrite > 0.7 ? '#dbeafe' : '#f8fafc'}
          border="#3b82f6"
          title={flightRow}
          titleSize={0.18}
          textColor={INK}
        />
        <Card
          position={[0, -0.7, 0.14]}
          w={2.42}
          h={0.48}
          color={stayWrite > 0.7 ? '#dcfce7' : '#f8fafc'}
          border="#16a34a"
          title={stayRow}
          titleSize={0.18}
          textColor={INK}
        />
      </group>

      {/* Agents connecting only to the central board */}
      <Line points={[[-2.2, 0.65, 0], [-1.42, 0.45, 0]]} color="#3b82f6" lineWidth={3} />
      <ModelCore position={[-3.25, 0.68, 0]} label="Flights" sub="writes $620" color="#dbeafe" accent="#3b82f6" textColor="#1e3a8a" w={2.05} h={1.08} glow={flightWrite > 0.1 && flightWrite < 0.9 ? 0.5 : 0} />

      <Line points={[[2.2, 0.65, 0], [1.42, 0.45, 0]]} color="#16a34a" lineWidth={3} />
      <ModelCore position={[3.25, 0.68, 0]} label="Stays" sub="reads $880 left" color="#dcfce7" accent="#16a34a" textColor="#14532d" w={2.05} h={1.08} glow={stayRead > 0.1 && stayWrite < 0.9 ? 0.5 : 0} />

      <Line points={[[-2.2, -0.85, 0], [-1.42, -0.55, 0]]} color="#f59e0b" lineWidth={3} />
      <ModelCore position={[-3.25, -0.92, 0]} label="Guide" sub={guideRead > 0.5 ? 'plans on $400' : 'waits'} color="#fef3c7" accent="#f59e0b" textColor="#92400e" w={2.05} h={1.08} glow={guideRead * 0.45} />

      {flightWrite > 0.05 && flightWrite < 0.95 && <Packet position={lerp3([-2.15, 0.65, 0.3], [-1.4, 0.45, 0.3], flightWrite)} color="#3b82f6" />}
      {stayRead > 0.05 && stayRead < 0.95 && <Packet position={lerp3([1.4, 0.45, 0.3], [2.15, 0.65, 0.3], stayRead)} color="#6366f1" />}
      {stayWrite > 0.05 && stayWrite < 0.95 && <Packet position={lerp3([2.15, 0.65, 0.3], [1.4, 0.45, 0.3], stayWrite)} color="#16a34a" />}
      {guideRead > 0.05 && guideRead < 0.95 && <Packet position={lerp3([-1.4, -0.55, 0.3], [-2.15, -0.85, 0.3], guideRead)} color="#f59e0b" />}

      <Label position={[0, -1.82, 0]} size={0.2} color="#475569">
        Agents read and write one shared state board instead of wiring directly to each other
      </Label>
    </group>
  );
}

/* ---------- 7. Across companies: Agent2Agent (A2A) ---------- */
function A2AScene() {
  const t = useSceneTime();
  const discover = ease(seg(t, 0.4, 1.9));
  const submit = ease(seg(t, 2.0, 3.6));
  const ask = ease(seg(t, 3.8, 5.0));
  const reply = ease(seg(t, 5.0, 6.2));
  const artifact = ease(seg(t, 6.3, 8.1));

  const taskStatus = artifact > 0.6 ? 'COMPLETED' : ask > 0.3 && reply < 0.7 ? 'INPUT_REQUIRED' : submit > 0.4 ? 'WORKING' : 'IDLE';

  return (
    <group>
      {/* Company boundary */}
      <mesh position={[-0.1, 0.1, 0]}>
        <boxGeometry args={[0.06, 3.25, 0.15]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      <Label position={[-2.35, 1.85, 0]} size={0.21} color="#1e3a8a">Company A: TripDesk</Label>
      <Label position={[2.2, 1.85, 0]} size={0.21} color="#92400e">Company B: Airline Agent</Label>

      <ModelCore position={[-2.75, 0.15, 0]} label="Trip Agent" sub="client" w={2.1} h={1.25} />

      <ModelCore
        position={[2.05, 0.15, 0]}
        label="Airline Agent"
        sub={taskStatus}
        color="#fef3c7"
        accent="#d97706"
        textColor="#92400e"
        w={2.25}
        h={1.25}
        glow={submit > 0.5 && artifact < 0.7 ? 0.35 : 0}
      />

      {/* Opaque private internals */}
      <Card
        position={[3.85, 0.15, 0]}
        w={1.05}
        h={1.55}
        color="#cbd5e1"
        border="#64748b"
        title="private tools"
        textColor="#334155"
        titleSize={0.18}
        opacity={0.72}
      />

      {/* Agent card at top right */}
      <Card
        position={[lerp(2.05, -2.55, discover * 0.9), 1.32, 0.15]}
        w={2.1}
        h={0.62}
        color="#dbeafe"
        border="#3b82f6"
        title="Agent Card: book_seat"
        textColor="#1e3a8a"
        titleSize={0.18}
        opacity={discover > 0.05 && submit < 0.3 ? 1 : 0.45}
      />

      {/* Task #t91 */}
      {submit > 0.05 && artifact < 0.2 && (
        <Card
          position={[lerp(-1.55, 1.3, submit), lerp(0.35, 1.35, submit), 0.95]}
          w={2.15}
          h={0.62}
          color="#fef3c7"
          border="#f59e0b"
          title="Task #t91: Tokyo May 12"
          textColor="#92400e"
          titleSize={0.18}
        />
      )}

      {/* Clarification exchange */}
      {ask > 0.05 && reply < 0.9 && (
        <Card
          position={[lerp(0.95, -1.5, ask), -0.55, 0.95]}
          w={2.15}
          h={0.58}
          color="#fce7f3"
          border="#ec4899"
          title="Window or aisle?"
          textColor="#831843"
          titleSize={0.18}
        />
      )}
      {reply > 0.05 && artifact < 0.4 && (
        <Card
          position={[lerp(-1.5, 0.95, reply), -0.55, 1.0]}
          w={1.95}
          h={0.58}
          color="#e0e7ff"
          border="#6366f1"
          title='Reply: "Window"'
          textColor="#3730a3"
          titleSize={0.18}
        />
      )}

      {/* Returned Artifact */}
      {artifact > 0.05 && (
        <Card
          position={[lerp(1.4, -2.75, artifact), -1.25, 0.32]}
          w={2.35}
          h={0.78}
          color="#dcfce7"
          border="#16a34a"
          title="Artifact: Ticket 14A"
          sub="COMPLETED"
          textColor="#14532d"
          titleSize={0.19}
          subSize={0.18}
        />
      )}
      {artifact > 0.8 && <CheckMark position={[-1.4, -1.25, 0.4]} scale={0.85} />}

      <Label position={[0, -1.92, 0]} size={0.2} color="#475569">
        A2A shares Agent Cards, Tasks, and Artifacts without exposing private internals
      </Label>
    </group>
  );
}

/* ---------- 8. The price of many agents (INTERACTIVE) ---------- */
type TopologyKey = 'single' | 'team3' | 'reviewed';

const TOPOLOGIES: Record<
  TopologyKey,
  { label: string; calls: number; tokens: number; wait: number; note: string }
> = {
  single: {
    label: '1 agent',
    calls: 2,
    tokens: 1.0,
    wait: 1.4,
    note: 'Lowest cost & latency; best when a handful of tools fit cleanly.',
  },
  team3: {
    label: 'Orchestrator + 3',
    calls: 5,
    tokens: 3.2,
    wait: 2.5,
    note: 'Higher accuracy on big tasks, yet every handoff repeats context.',
  },
  reviewed: {
    label: 'Team + 2 reviews',
    calls: 9,
    tokens: 5.8,
    wait: 4.8,
    note: 'Safest quality check, at almost 6x tokens and slower delivery.',
  },
};

function MultiAgentCostScene({ topology }: { topology: TopologyKey }) {
  const t = useSceneTime();
  const cfg = TOPOLOGIES[topology];
  const pulse = (t * 0.9) % 1;

  const metrics = [
    { label: 'LLM calls', val: `${cfg.calls}`, frac: cfg.calls / 9, x: 0.65, color: '#60a5fa' },
    { label: 'Tokens', val: `${cfg.tokens.toFixed(1)}x`, frac: cfg.tokens / 6, x: 2.0, color: '#fbbf24' },
    { label: 'Wait time', val: `${cfg.wait.toFixed(1)}s`, frac: cfg.wait / 5, x: 3.35, color: '#f472b6' },
  ];

  return (
    <group>
      {/* Left mini topology diagram */}
      <Label position={[-2.45, 1.72, 0]} size={0.21} color={INK}>{cfg.label}</Label>
      {topology === 'single' ? (
        <group>
          <ModelCore position={[-2.45, 0.25, 0]} label="1 Agent" sub="3 tools" w={2.15} h={1.2} glow={0.25} />
          <Packet position={[-2.45 + Math.cos(pulse * Math.PI * 2) * 1.35, 0.25 + Math.sin(pulse * Math.PI * 2) * 0.8, 0.3]} color="#3b82f6" />
        </group>
      ) : (
        <group>
          <ModelCore position={[-2.45, 0.95, 0]} label="Orch" w={1.55} h={0.82} />
          {[-3.45, -2.45, -1.45].map((wx, k) => (
            <group key={k}>
              <Line points={[[-2.45, 0.5, 0], [wx, -0.35, 0]]} color="#94a3b8" lineWidth={2} />
              <Card position={[wx, -0.58, 0]} w={0.84} h={0.54} color={TCOL[k]} title={`W${k + 1}`} titleSize={0.18} textColor={INK} />
              <Packet position={lerp3([-2.45, 0.5, 0.2], [wx, -0.35, 0.2], (pulse + k * 0.2) % 1)} radius={0.1} color={TCOL[k]} />
            </group>
          ))}
          {topology === 'reviewed' && (
            <group>
              <Line points={[[-1.65, 0.95, 0], [-0.95, 0.95, 0]]} color="#ef4444" lineWidth={2.5} />
              <Card position={[-0.95, 0.1, 0]} w={1.15} h={0.62} color="#fee2e2" border="#ef4444" title="Review" titleSize={0.18} textColor="#991b1b" />
            </group>
          )}
        </group>
      )}

      {/* Right 3D bar chart */}
      <mesh position={[2.0, -1.12, 0]}>
        <boxGeometry args={[4.1, 0.1, 1.2]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      {metrics.map((m) => {
        const h = Math.max(0.18, m.frac * 2.35);
        return (
          <group key={m.label} position={[m.x, -1.07, 0]}>
            <RoundedBox args={[0.78, h, 0.78]} radius={0.07} position={[0, h / 2, 0]}>
              <meshStandardMaterial color={m.color} roughness={0.4} />
            </RoundedBox>
            <Label position={[0, h + 0.28, 0]} size={0.22} color={INK}>{m.val}</Label>
            <Label position={[0, -0.38, 0.45]} size={0.19} color="#475569">{m.label}</Label>
          </group>
        );
      })}

      <Label position={[0, -1.9, 0]} size={0.19} color="#475569">
        Illustrative costs — start with 1 agent and split only when needed
      </Label>
    </group>
  );
}

export function MultiAgentCostMovie() {
  const [topology, setTopology] = useState<TopologyKey>('team3');
  const cfg = TOPOLOGIES[topology];

  return (
    <Movie3D
      duration={6}
      loop
      camera={[0, 1, 10]}
      caption={() => `${cfg.label}: ~${cfg.calls} LLM calls · ${cfg.tokens.toFixed(1)}x tokens · ~${cfg.wait.toFixed(1)}s (illustrative)`}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose team layout">
            {(Object.keys(TOPOLOGIES) as TopologyKey[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={topology === key}
                onClick={() => setTopology(key)}
              >
                {TOPOLOGIES[key].label}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">{cfg.note}</p>
        </>
      }
    >
      <MultiAgentCostScene topology={topology} />
    </Movie3D>
  );
}

/* ---------- exported movies ---------- */
export const OverloadedAgentMovie = () => (
  <Movie3D
    duration={7}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 3.4
        ? '8 different tools and long rules pile into one agent prompt'
        : 'Crowded context leads to tool confusion and missed rules'
    }
  >
    <OverloadedAgentScene />
  </Movie3D>
);

export const SpecialistsMovie = () => (
  <Movie3D
    duration={6.8}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.6
        ? 'Split the overloaded prompt into focused specialist agents'
        : 'Flights, Stays, and Guide each keep a short prompt and 2 tools'
    }
  >
    <SpecialistsScene />
  </Movie3D>
);

export const OrchestratorMovie = () => (
  <Movie3D
    duration={7.5}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 3.9
        ? 'Orchestrator sends the flight subtask to the Flights worker'
        : t < 6.2
          ? 'Next it collects hotel pricing from the Stays worker'
          : 'Orchestrator combines both short replies into one trip plan'
    }
  >
    <OrchestratorScene />
  </Movie3D>
);

export const SharedStateMovie = () => (
  <Movie3D
    duration={7.5}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.8
        ? 'Flights writes JL-62 ($620) to the shared board, leaving $880'
        : t < 5.5
          ? 'Stays reads $880 remaining before picking a $480 hotel'
          : 'Guide reads the updated board without talking to Flights or Stays directly'
    }
  >
    <SharedStateScene />
  </Movie3D>
);

export const A2AMovie = () => (
  <Movie3D
    duration={8.5}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.0
        ? '1. TripDesk reads the Airline Agent Card to learn its skills'
        : t < 3.8
          ? '2. TripDesk submits Task #t91 across company boundaries'
          : t < 6.3
            ? '3. Airline asks "Window or aisle?" (input-required) and receives a reply'
            : '4. Task finishes and returns the Ticket 14A artifact'
    }
  >
    <A2AScene />
  </Movie3D>
);
