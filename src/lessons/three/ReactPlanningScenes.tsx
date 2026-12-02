import { Line, QuadraticBezierLine } from '@react-three/drei';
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
  ToolPod,
  lerp3,
  samplePath,
  type Vec3,
} from './parts';

/* ---------- 1. A question no single call can answer ---------- */
function NoSingleCallScene() {
  const t = useSceneTime();
  const flyIn = ease(seg(t, 0.4, 1.7));
  const think = Math.sin(seg(t, 1.7, 2.9) * Math.PI);
  const guessOut = ease(seg(t, 2.9, 4.2));
  const blocked = ease(seg(t, 4.2, 5.5));

  return (
    <group>
      <Card
        position={[-3.15, 0.72, 0]}
        w={2.3}
        h={1.18}
        color="#eff6ff"
        border="#60a5fa"
        title="60 mugs by Fri < $450?"
        sub="Oak Cafe asks"
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.18}
      />

      {flyIn > 0.03 && flyIn < 0.97 && (
        <Packet position={[lerp(-1.95, -1.05, flyIn), 0.72 + Math.sin(flyIn * Math.PI) * 0.45, 0.3]} color="#3b82f6" />
      )}

      <ModelCore position={[-0.1, 0.72, 0]} label="Single LLM" sub="frozen weights" w={1.9} h={1.18} glow={think} />

      {guessOut > 0.04 && (
        <Line points={[[0.9, 0.72, 0], [lerp(0.9, 1.85, guessOut), 0.72, 0]]} color="#ef4444" lineWidth={3} />
      )}

      <Card
        position={[3.05, 0.72, 0]}
        w={2.35}
        h={1.18}
        color="#fee2e2"
        border="#ef4444"
        title="Sure, $300!"
        sub="guessed (unverified)"
        textColor="#991b1b"
        titleSize={0.21}
        subSize={0.18}
        scale={guessOut}
      />
      {guessOut > 0.75 && <CrossMark position={[4.05, 1.38, 0.3]} scale={0.78 * guessOut} />}

      <ToolPod
        position={[-2.15, -0.92, 0]}
        label="Warehouse DB"
        sub="live stock"
        color="#f1f5f9"
        border="#94a3b8"
        textColor="#475569"
        w={2.25}
        h={0.82}
        opacity={0.62}
      />
      <ToolPod
        position={[2.15, -0.92, 0]}
        label="Courier API"
        sub="rates & dates"
        color="#f1f5f9"
        border="#94a3b8"
        textColor="#475569"
        w={2.25}
        h={0.82}
        opacity={0.62}
      />

      {blocked > 0.05 && (
        <group>
          <Line points={[[-0.45, 0.05, 0], [-1.75, -0.48, 0]]} color="#ef4444" lineWidth={2.5} dashed dashScale={6} transparent opacity={blocked * 0.85} />
          <Line points={[[0.25, 0.05, 0], [1.75, -0.48, 0]]} color="#ef4444" lineWidth={2.5} dashed dashScale={6} transparent opacity={blocked * 0.85} />
          <CrossMark position={[-1.12, -0.25, 0.25]} scale={0.68 * blocked} />
          <CrossMark position={[1.02, -0.25, 0.25]} scale={0.68 * blocked} />
        </group>
      )}

      <Label position={[0, -1.85, 0]} size={0.2} color="#475569">
        One pass cannot read live stock or chain multiple checks together
      </Label>
    </group>
  );
}

/* ---------- 2. ReAct: Thought -> Action -> Observation ---------- */
const REACT_LOOP: Vec3[] = [
  [-3.0, 0.35, 0.38],
  [3.0, 0.35, 0.38],
  [0, -1.15, 0.38],
];

function ReActCycleScene() {
  const t = useSceneTime();
  const buildA = ease(seg(t, 0.2, 1.0));
  const buildB = ease(seg(t, 0.8, 1.6));
  const buildC = ease(seg(t, 1.4, 2.2));
  const p = (t / 4.5) % 1;
  const pkt = samplePath(REACT_LOOP, p, true);

  const nearThought = Math.max(0, 1 - Math.hypot(pkt[0] + 3.0, pkt[1] - 0.35) / 1.5);
  const nearAction = Math.max(0, 1 - Math.hypot(pkt[0] - 3.0, pkt[1] - 0.35) / 1.5);
  const nearObs = Math.max(0, 1 - Math.hypot(pkt[0], pkt[1] + 1.15) / 1.5);

  return (
    <group>
      <Card
        position={[0, 1.72, 0]}
        w={4.5}
        h={0.56}
        color="#eff6ff"
        border="#3b82f6"
        title="Goal: 60 mugs by Fri under $450"
        textColor="#1e3a8a"
        titleSize={0.19}
      />

      <ModelCore
        position={[-3.0, 0.35, 0]}
        label="1. Thought"
        sub="Need mug stock first"
        w={2.35}
        h={1.15}
        glow={nearThought}
        scale={buildA}
      />

      <ToolPod
        position={[3.0, 0.35, 0]}
        label="2. Action"
        sub="check_stock(mugs)"
        color="#fef3c7"
        border="#f59e0b"
        textColor="#92400e"
        w={2.35}
        h={0.98}
        spin={t * (0.8 + nearAction * 4)}
        glow={nearAction}
        scale={buildB}
      />

      <Card
        position={[0, -1.15, 0]}
        w={2.95}
        h={0.92}
        color="#dcfce7"
        border="#16a34a"
        title="3. Observation"
        sub="A: 35 mugs, B: 40 mugs"
        textColor="#14532d"
        titleSize={0.21}
        subSize={0.18}
        glow={nearObs * 0.35}
        scale={buildC}
      />

      <Line points={[[-1.78, 0.35, 0], [1.75, 0.35, 0]]} color="#6366f1" lineWidth={3} />
      <ArrowHead position={[1.55, 0.35, 0]} angle={0} color="#6366f1" scale={0.78} />

      <Line points={[[2.35, -0.18, 0], [1.45, -0.78, 0]]} color="#f59e0b" lineWidth={3} />
      <ArrowHead position={[1.55, -0.72, 0]} angle={-2.55} color="#f59e0b" scale={0.78} />

      <Line points={[[-1.45, -0.78, 0], [-2.35, -0.18, 0]]} color="#16a34a" lineWidth={3} />
      <ArrowHead position={[-2.25, -0.25, 0]} angle={2.55} color="#16a34a" scale={0.78} />

      {buildC > 0.7 && <Packet position={pkt} color="#6366f1" radius={0.16} glow={0.7} />}

      <Label position={[0, -1.98, 0]} size={0.19} color="#475569">
        Thought -&gt; Action -&gt; Observation writes one interleaved reasoning trace
      </Label>
    </group>
  );
}

/* ---------- 3. Each observation steers the next thought (INTERACTIVE) ---------- */
type ObsKey = 'split' | 'plenty' | 'empty';

const OBS_CASES: Record<
  ObsKey,
  {
    label: string;
    obsText: string;
    thoughtText: string;
    actionTitle: string;
    actionSub: string;
    winner: 0 | 1 | 2;
    note: string;
  }
> = {
  split: {
    label: 'A: 35, B: 40 (split)',
    obsText: 'A: 35, B: 40 mugs',
    thoughtText: 'Need both: 35 + 25',
    actionTitle: 'quote_split',
    actionSub: 'from A (35) + B (25)',
    winner: 0,
    note: 'Neither warehouse holds 60 mugs alone, so the agent plans a two-box split.',
  },
  plenty: {
    label: 'A: 80 (plenty!)',
    obsText: 'A: 80 mugs in stock',
    thoughtText: 'A covers all 60 alone',
    actionTitle: 'quote_single',
    actionSub: 'from A (60 mugs)',
    winner: 1,
    note: 'Seeing 80 mugs in A, the agent skips B completely for a cheaper single shipment.',
  },
  empty: {
    label: 'A: 0, B: 0 (sold out)',
    obsText: 'A: 0, B: 0 mugs',
    thoughtText: 'Cannot fulfill — stop',
    actionTitle: 'reply_sold_out',
    actionSub: 'notify Oak Cafe',
    winner: 2,
    note: 'Zero inventory steers the model straight to an honest early exit instead of quoting shipping.',
  },
};

const BRANCH_CARDS = [
  { title: 'quote_split(A+B)', x: -2.95, color: '#dbeafe', border: '#3b82f6' },
  { title: 'quote_single(A)', x: 0, color: '#dcfce7', border: '#16a34a' },
  { title: 'reply_sold_out()', x: 2.95, color: '#fef3c7', border: '#f59e0b' },
];

function SteerThoughtScene({ obs }: { obs: ObsKey }) {
  const t = useSceneTime();
  const cfg = OBS_CASES[obs];
  const p1 = ease(seg(t, 0.4, 2.0));
  const thinkGlow = Math.sin(seg(t, 1.8, 3.4) * Math.PI);
  const p2 = ease(seg(t, 3.0, 4.6));
  const branchLit = ease(seg(t, 4.3, 5.5));

  return (
    <group>
      <Card
        position={[-3.1, 0.74, 0]}
        w={2.35}
        h={1.15}
        color="#dcfce7"
        border="#16a34a"
        title="Observation"
        sub={cfg.obsText}
        textColor="#14532d"
        titleSize={0.2}
        subSize={0.18}
      />

      <Line points={[[-1.88, 0.74, 0], [-1.22, 0.74, 0]]} color="#16a34a" lineWidth={2.8} />
      {p1 > 0.04 && p1 < 0.96 && <Packet position={[lerp(-1.88, -1.22, p1), 0.74, 0.3]} color="#16a34a" />}

      <ModelCore
        position={[0, 0.74, 0]}
        label="Next Thought"
        sub={p1 > 0.65 ? cfg.thoughtText : 'reading result...'}
        w={2.35}
        h={1.22}
        glow={thinkGlow}
      />

      <Line points={[[1.22, 0.74, 0], [1.88, 0.74, 0]]} color="#6366f1" lineWidth={2.8} />
      {p2 > 0.04 && p2 < 0.96 && <Packet position={[lerp(1.22, 1.88, p2), 0.74, 0.3]} color="#6366f1" />}

      <Card
        position={[3.1, 0.74, 0]}
        w={2.35}
        h={1.15}
        color={BRANCH_CARDS[cfg.winner].color}
        border={BRANCH_CARDS[cfg.winner].border}
        title={cfg.actionTitle}
        sub={cfg.actionSub}
        textColor={INK}
        titleSize={0.2}
        subSize={0.18}
        scale={0.7 + 0.3 * p2}
      />

      {BRANCH_CARDS.map((b, idx) => {
        const win = idx === cfg.winner;
        return (
          <group key={b.title} position={[b.x, -0.95, 0]}>
            <Card
              position={[0, 0, 0]}
              w={2.45}
              h={0.76}
              color={win && branchLit > 0.3 ? b.color : '#f1f5f9'}
              border={win && branchLit > 0.3 ? b.border : '#cbd5e1'}
              title={b.title}
              textColor={win ? INK : '#64748b'}
              titleSize={0.18}
              opacity={win ? 1 : 0.48}
              glow={win ? branchLit * 0.2 : 0}
            />
            {win && branchLit > 0.4 && <CheckMark position={[1.05, 0.45, 0.25]} scale={0.72 * branchLit} />}
          </group>
        );
      })}

      <Label position={[0, -1.85, 0]} size={0.19} color="#475569">
        Real observations steer the very next thought — nothing is hardcoded
      </Label>
    </group>
  );
}

export function SteerThoughtMovie() {
  const [obs, setObs] = useState<ObsKey>('split');
  const cfg = OBS_CASES[obs];
  return (
    <Movie3D
      duration={6.8}
      loop
      camera={[0, 1, 10]}
      caption={(t) =>
        t < 2.2
          ? `Observation arrives: "${cfg.obsText}"`
          : t < 4.5
            ? `Next Thought adapts: "${cfg.thoughtText}"`
            : `Model picks ${cfg.actionTitle} based on what it just saw`
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Choose warehouse stock result">
            {(Object.keys(OBS_CASES) as ObsKey[]).map((key) => (
              <button key={key} type="button" aria-pressed={obs === key} onClick={() => setObs(key)}>
                {OBS_CASES[key].label}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">{cfg.note}</p>
        </>
      }
    >
      <SteerThoughtScene obs={obs} />
    </Movie3D>
  );
}

/* ---------- 4. Act once more, then answer ---------- */
function ActAndAnswerScene() {
  const t = useSceneTime();
  const s1 = ease(seg(t, 0.2, 1.5));
  const s2 = ease(seg(t, 1.8, 3.6));
  const s3 = ease(seg(t, 4.0, 5.5));
  const ans = ease(seg(t, 5.6, 7.0));

  return (
    <group>
      <Card
        position={[-3.05, 0.95, 0]}
        w={2.45}
        h={0.96}
        color="#dcfce7"
        border="#16a34a"
        title="1. check_stock"
        sub="A: 35, B: 40 mugs"
        textColor="#14532d"
        titleSize={0.2}
        subSize={0.18}
        scale={s1}
      />

      <Line points={[[-1.78, 0.95, 0], [-1.25, 0.95, 0]]} color="#3b82f6" lineWidth={2.8} />
      {s2 > 0.04 && s2 < 0.45 && <Packet position={[lerp(-1.78, -1.25, s2 / 0.45), 0.95, 0.3]} color="#3b82f6" />}

      <ToolPod
        position={[0, 0.95, 0]}
        label="2. quote_split"
        sub={s2 > 0.55 ? '$410 · Thu 4 PM' : 'calling courier...'}
        color={s2 > 0.55 ? '#dbeafe' : '#fef3c7'}
        border={s2 > 0.55 ? '#3b82f6' : '#f59e0b'}
        textColor={INK}
        w={2.45}
        h={0.96}
        spin={s2 > 0.1 && s2 < 0.8 ? t * 10 : 0}
        scale={Math.max(0.01, s2)}
      />

      <Line points={[[1.25, 0.95, 0], [1.78, 0.95, 0]]} color="#6366f1" lineWidth={2.8} />
      {s3 > 0.04 && s3 < 0.45 && <Packet position={[lerp(1.25, 1.78, s3 / 0.45), 0.95, 0.3]} color="#6366f1" />}

      <ModelCore
        position={[3.05, 0.95, 0]}
        label="3. Decide"
        sub="$410 < $450, Thu OK"
        w={2.45}
        h={1.06}
        glow={s3 * 0.45}
        scale={Math.max(0.01, s3)}
      />

      {ans > 0.05 && (
        <QuadraticBezierLine
          start={[3.05, 0.35, 0]}
          end={[1.9, -0.72, 0]}
          mid={[3.15, -0.45, 0]}
          color="#16a34a"
          lineWidth={3}
        />
      )}

      <Card
        position={[0, -0.78, 0]}
        w={7.2}
        h={0.92}
        color="#dcfce7"
        border="#16a34a"
        title="Final Answer: Yes! Ship 35 from A + 25 from B."
        sub="Total $410 (under $450) · arrives Thursday 4 PM"
        textColor="#14532d"
        titleSize={0.21}
        subSize={0.18}
        scale={ans}
      />
      {ans > 0.7 && <CheckMark position={[3.88, -0.78, 0.3]} scale={0.85 * ans} />}

      <MeterBar
        position={[0, -1.78, 0]}
        w={5.8}
        h={0.24}
        fill={ans > 0.5 ? 1 : s3 > 0.5 ? 0.75 : s2 > 0.5 ? 0.5 : 0.25}
        color={ans > 0.5 ? '#22c55e' : '#6366f1'}
        label={ans > 0.5 ? '2 tool calls gave all the facts -> loop finishes cleanly' : 'gathering facts step by step...'}
        labelColor={ans > 0.5 ? '#15803d' : '#475569'}
        labelSize={0.19}
      />
    </group>
  );
}

/* ---------- 5. When the loop wanders ---------- */
const WANDER_NODES: { pos: Vec3; title: string; sub: string; color: string; border: string; start: number }[] = [
  { pos: [-3.05, 0.05, 0], title: '1. check_stock', sub: 'looked up mugs', color: '#dcfce7', border: '#16a34a', start: 0.7 },
  { pos: [2.95, 1.32, 0], title: '2. read_reviews', sub: 'side quest!', color: '#fef3c7', border: '#f59e0b', start: 1.9 },
  { pos: [2.95, 0.12, 0], title: '3. check_stock', sub: 'repeated call!', color: '#fee2e2', border: '#ef4444', start: 3.1 },
  { pos: [-3.05, -1.02, 0], title: '4. draft_email', sub: 'no promo code yet', color: '#fee2e2', border: '#ef4444', start: 4.3 },
  { pos: [2.95, -0.98, 0], title: '5. promo missing', sub: 'lost the thread', color: '#fee2e2', border: '#dc2626', start: 5.5 },
];

function LoopWandersScene() {
  const t = useSceneTime();
  const activeIdx = Math.min(WANDER_NODES.length - 1, Math.floor(seg(t, 0.7, 6.8) * WANDER_NODES.length));
  const drift = seg(t, 1.8, 7.2);
  const wobble = Math.sin(t * 14) * 0.04 * drift;

  const hopPoints: Vec3[] = [[0, 0.25, 0.3], ...WANDER_NODES.map((n) => [n.pos[0], n.pos[1], 0.3] as Vec3)];
  const pkt = samplePath(hopPoints, seg(t, 0.7, 6.8), false);

  return (
    <group>
      <Card
        position={[-3.05, 1.35, 0]}
        w={2.45}
        h={0.82}
        color="#dbeafe"
        border="#3b82f6"
        title="4-city Q3 mug promo"
        sub="stock, ship, code, email"
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.18}
      />

      <ModelCore
        position={[wobble, 0.25, 0]}
        label="ReAct"
        sub={drift > 0.35 ? 'wandering...' : 'no plan'}
        color={drift > 0.35 ? '#fee2e2' : '#e0e7ff'}
        accent={drift > 0.35 ? '#ef4444' : '#6366f1'}
        textColor={drift > 0.35 ? '#991b1b' : '#3730a3'}
        w={1.85}
        h={1.08}
        glow={drift * 0.55}
      />

      {WANDER_NODES.map((n, idx) => {
        const pop = ease(seg(t, n.start, n.start + 0.7));
        if (pop <= 0.02) return null;
        return (
          <group key={n.title}>
            <QuadraticBezierLine
              start={[0, 0.25, -0.05]}
              end={[n.pos[0] * 0.65, n.pos[1], -0.05]}
              mid={[n.pos[0] * 0.35, n.pos[1] + (idx % 2 === 0 ? 0.55 : -0.55), 0.2]}
              color={idx === 0 ? '#16a34a' : '#ef4444'}
              lineWidth={2.2}
              dashed
              dashScale={6}
            />
            <Card
              position={n.pos}
              w={2.35}
              h={0.72}
              color={n.color}
              border={n.border}
              title={n.title}
              sub={n.sub}
              textColor={INK}
              titleSize={0.18}
              subSize={0.18}
              scale={pop}
            />
          </group>
        );
      })}

      {t > 0.8 && <Packet position={pkt} color={activeIdx === 0 ? '#16a34a' : '#ef4444'} radius={0.15} />}
      {t > 6.1 && <CrossMark position={[4.25, -0.98, 0.3]} scale={0.78} />}

      <MeterBar
        position={[0, -1.85, 0]}
        w={6.0}
        h={0.25}
        fill={0.15 + seg(t, 0.7, 7.2) * 0.85}
        color={drift > 0.3 ? '#ef4444' : '#f59e0b'}
        label="Without an upfront roadmap, big tasks drift and repeat work"
        labelColor="#991b1b"
        labelSize={0.19}
      />
    </group>
  );
}

/* ---------- 6. Plan first, then execute ---------- */
const PLAN_STEPS = [
  '1. Check stock',
  '2. Quote shipping',
  '3. Make code MUG15',
  '4. Draft email',
];
const PLAN_YS = [1.38, 0.66, -0.06, -0.78];

function PlanExecuteScene() {
  const t = useSceneTime();
  const planGlow = Math.sin(seg(t, 0.2, 2.5) * Math.PI);
  const execPhase = seg(t, 2.8, 7.2);
  const currentExec = Math.min(3, Math.floor(execPhase * 4));
  const execPkt = Math.sin(((execPhase * 4) % 1) * Math.PI);

  return (
    <group>
      <ModelCore
        position={[-3.2, 0.35, 0]}
        label="1. Planner"
        sub="writes checklist"
        w={2.15}
        h={1.22}
        glow={planGlow}
      />

      <Label position={[-0.1, 1.95, 0]} size={0.2} color="#3730a3">
        Plan Checklist (no tools called yet)
      </Label>

      {PLAN_STEPS.map((label, idx) => {
        const drop = ease(seg(t, 0.35 + idx * 0.45, 1.05 + idx * 0.45));
        const done = t >= 2.8 + (idx + 1) * 1.05;
        const active = !done && t >= 2.8 + idx * 1.05;
        const pos = lerp3([-3.2, 0.35, 0.1], [-0.15, PLAN_YS[idx], 0], drop);
        return (
          <group key={label}>
            <Card
              position={pos}
              w={2.65}
              h={0.56}
              color={done ? '#dcfce7' : active ? '#fef3c7' : '#eef2ff'}
              border={done ? '#16a34a' : active ? '#f59e0b' : '#6366f1'}
              title={label}
              textColor={INK}
              titleSize={0.19}
              scale={drop}
            />
            {done && <CheckMark position={[1.45, PLAN_YS[idx], 0.25]} scale={0.72} />}
          </group>
        );
      })}

      <Line points={[[1.25, 0.35, 0], [1.95, 0.35, 0]]} color="#f59e0b" lineWidth={2.8} />

      <ToolPod
        position={[3.1, 0.35, 0]}
        label="2. Executor"
        sub={t < 2.8 ? 'waiting for plan' : t > 7.1 ? 'all 4 steps done!' : PLAN_STEPS[currentExec]}
        color={t > 7.1 ? '#dcfce7' : '#fef3c7'}
        border={t > 7.1 ? '#16a34a' : '#f59e0b'}
        textColor={INK}
        w={2.3}
        h={1.08}
        spin={t >= 2.8 && t <= 7.1 ? t * 9 : 0}
        glow={execPhase > 0 && t <= 7.1 ? 0.35 : 0}
      />

      {t >= 2.8 && t <= 7.1 && (
        <Packet position={[lerp(1.25, 2.0, execPkt), PLAN_YS[currentExec] * (1 - execPkt) + 0.35 * execPkt, 0.3]} color="#f59e0b" />
      )}

      <Label position={[0, -1.78, 0]} size={0.2} color="#15803d">
        Separate planning from execution so every step runs cleanly in order
      </Label>
    </group>
  );
}

/* ---------- 7. Independent steps run in parallel (INTERACTIVE) ---------- */
function ParallelPlanScene({ parallel }: { parallel: boolean }) {
  const t = useSceneTime();

  // Parallel: Wave 1 (1 & 3 together: 0.4..2.0), Wave 2 (2: 2.1..3.6), Wave 3 (4: 3.7..5.2)
  // Sequential: 1 (0.3..1.6), 2 (1.7..3.0), 3 (3.1..4.4), 4 (4.5..5.8)
  const w1 = parallel ? seg(t, 0.4, 2.0) : seg(t, 0.3, 1.6);
  const w2 = parallel ? seg(t, 2.1, 3.6) : seg(t, 1.7, 3.0);
  const w3 = parallel ? seg(t, 0.4, 2.0) : seg(t, 3.1, 4.4);
  const w4 = parallel ? seg(t, 3.7, 5.2) : seg(t, 4.5, 5.8);

  const p12 = parallel ? seg(t, 1.85, 2.25) : seg(t, 1.5, 1.85);
  const p24 = parallel ? seg(t, 3.45, 3.85) : seg(t, 2.9, 3.25);
  const p34 = parallel ? seg(t, 1.85, 3.85) : seg(t, 4.3, 4.65);

  const done1 = w1 >= 0.99;
  const done2 = w2 >= 0.99;
  const done3 = w3 >= 0.99;
  const done4 = w4 >= 0.99;

  return (
    <group>
      {/* Dependency edges */}
      <Line points={[[-1.95, 1.08, 0], [-1.2, 1.08, 0]]} color="#3b82f6" lineWidth={3} />
      <ArrowHead position={[-1.25, 1.08, 0]} angle={0} color="#3b82f6" scale={0.7} />

      <Line points={[[1.2, 1.08, 0], [2.05, 0.52, 0]]} color="#6366f1" lineWidth={3} />
      <ArrowHead position={[1.95, 0.58, 0]} angle={-0.55} color="#6366f1" scale={0.7} />

      <Line points={[[-1.95, -0.58, 0], [2.05, 0.02, 0]]} color="#16a34a" lineWidth={3} />
      <ArrowHead position={[1.95, 0.0, 0]} angle={0.15} color="#16a34a" scale={0.7} />

      <ToolPod
        position={[-3.15, 1.08, 0]}
        label="1. Stock"
        sub={done1 ? 'A:35, B:40' : w1 > 0 ? 'running...' : 'wave 1'}
        color={done1 ? '#dcfce7' : '#dbeafe'}
        border={done1 ? '#16a34a' : '#3b82f6'}
        textColor={INK}
        w={2.3}
        h={0.86}
        spin={w1 > 0 && !done1 ? t * 10 : 0}
        glow={w1 > 0 && !done1 ? 0.45 : 0}
      />

      <ToolPod
        position={[-3.15, -0.58, 0]}
        label="3. Promo code"
        sub={done3 ? 'MUG15 ready' : w3 > 0 ? 'running...' : parallel ? 'wave 1 too!' : 'waits for 2'}
        color={done3 ? '#dcfce7' : '#fef3c7'}
        border={done3 ? '#16a34a' : '#f59e0b'}
        textColor={INK}
        w={2.3}
        h={0.86}
        spin={w3 > 0 && !done3 ? t * 10 : 0}
        glow={w3 > 0 && !done3 ? 0.45 : 0}
      />

      <ToolPod
        position={[0, 1.08, 0]}
        label="2. Quote ship"
        sub={done2 ? '$410 · Thu' : w2 > 0 ? 'needs #1...' : 'waits for #1'}
        color={done2 ? '#dcfce7' : '#eef2ff'}
        border={done2 ? '#16a34a' : '#6366f1'}
        textColor={INK}
        w={2.35}
        h={0.86}
        spin={w2 > 0 && !done2 ? t * 10 : 0}
        glow={w2 > 0 && !done2 ? 0.45 : 0}
      />

      <ModelCore
        position={[3.15, 0.25, 0]}
        label="4. Email"
        sub={done4 ? 'sent!' : w4 > 0 ? 'merging...' : 'needs #2 + #3'}
        color={done4 ? '#dcfce7' : '#e0e7ff'}
        accent={done4 ? '#16a34a' : '#6366f1'}
        textColor={INK}
        w={2.25}
        h={1.12}
        glow={w4 > 0 && !done4 ? 0.5 : 0}
      />

      {p12 > 0.04 && p12 < 0.96 && <Packet position={[lerp(-1.95, -1.2, p12), 1.08, 0.25]} color="#3b82f6" />}
      {p24 > 0.04 && p24 < 0.96 && <Packet position={lerp3([1.2, 1.08, 0.25], [2.05, 0.52, 0.25], p24)} color="#6366f1" />}
      {p34 > 0.04 && p34 < 0.96 && <Packet position={lerp3([-1.95, -0.58, 0.25], [2.05, 0.02, 0.25], p34)} color="#16a34a" />}

      {done4 && <CheckMark position={[4.1, 0.95, 0.3]} scale={0.82} />}

      <MeterBar
        position={[0, -1.72, 0]}
        w={6.0}
        h={0.25}
        fill={parallel ? Math.min(0.72, seg(t, 0.4, 5.2) * 0.72) : seg(t, 0.3, 5.8)}
        color={parallel ? '#22c55e' : '#f59e0b'}
        label={
          parallel
            ? 'Parallel DAG: 1 & 3 run together -> 3 waves instead of 4'
            : 'Sequential: promo code waits behind shipping -> 4 full waves'
        }
        labelColor={parallel ? '#15803d' : '#92400e'}
        labelSize={0.19}
      />
    </group>
  );
}

export function ParallelPlanMovie() {
  const [parallel, setParallel] = useState(true);
  return (
    <Movie3D
      duration={6.8}
      loop
      camera={[0, 1, 10]}
      caption={() =>
        parallel
          ? 'Parallel DAG: independent Step 1 and Step 3 run at the same time'
          : 'Sequential: every step waits for the previous one, even when unrelated'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Execution mode">
            <button type="button" aria-pressed={parallel} onClick={() => setParallel(true)}>
              Parallel DAG (faster)
            </button>
            <button type="button" aria-pressed={!parallel} onClick={() => setParallel(false)}>
              One by one
            </button>
          </div>
          <p className="m3d-controls__note">
            Promo creation does not depend on inventory or shipping, so an explicit plan graph lets it run immediately in wave 1.
          </p>
        </>
      }
    >
      <ParallelPlanScene parallel={parallel} />
    </Movie3D>
  );
}

/* ---------- 8. Replan when reality disagrees ---------- */
function ReplanScene() {
  const t = useSceneTime();
  const step1Done = ease(seg(t, 0.3, 1.3));
  const step2Fail = ease(seg(t, 1.6, 2.8));
  const toReplanner = ease(seg(t, 2.9, 4.1));
  const newBranch = ease(seg(t, 4.3, 5.8));
  const finishOk = ease(seg(t, 6.0, 7.2));

  return (
    <group>
      <Card
        position={[-3.15, 1.32, 0]}
        w={2.25}
        h={0.84}
        color="#dcfce7"
        border="#16a34a"
        title="1. Check stock"
        sub="A: 35, B: 40"
        textColor="#14532d"
        titleSize={0.19}
        subSize={0.18}
      />
      {step1Done > 0.7 && <CheckMark position={[-2.1, 1.82, 0.25]} scale={0.72 * step1Done} />}

      <Line points={[[-1.98, 1.32, 0], [-1.3, 1.32, 0]]} color="#6366f1" lineWidth={2.8} />

      <Card
        position={[0, 1.32, 0]}
        w={2.5}
        h={0.84}
        color={step2Fail > 0.4 ? '#fee2e2' : '#fef3c7'}
        border={step2Fail > 0.4 ? '#ef4444' : '#f59e0b'}
        title="2. Ship from B"
        sub={step2Fail > 0.4 ? 'Storm! B closed' : 'booking courier...'}
        textColor={step2Fail > 0.4 ? '#991b1b' : INK}
        titleSize={0.19}
        subSize={0.18}
      />
      {step2Fail > 0.6 && <CrossMark position={[1.38, 1.78, 0.3]} scale={0.78 * step2Fail} />}

      <Line points={[[1.3, 1.32, 0], [1.98, 1.32, 0]]} color="#cbd5e1" lineWidth={2} dashed dashScale={6} />
      <Card
        position={[3.15, 1.32, 0]}
        w={2.25}
        h={0.84}
        color="#f1f5f9"
        border="#94a3b8"
        title="3. Confirm B"
        sub="cancelled"
        textColor="#64748b"
        titleSize={0.19}
        subSize={0.18}
        opacity={step2Fail > 0.5 ? 0.38 : 0.9}
      />

      {/* Error drops down to Replanner */}
      <Line points={[[0, 0.85, 0], [0, 0.25, 0]]} color="#ef4444" lineWidth={2.8} />
      {toReplanner > 0.04 && toReplanner < 0.96 && (
        <Packet position={[0, lerp(0.85, 0.25, toReplanner), 0.3]} color="#ef4444" />
      )}

      <ModelCore
        position={[0, -0.35, 0]}
        label="Replanner"
        sub={newBranch > 0.4 ? 'drops B -> picks C' : 'reads failure'}
        color="#eef2ff"
        accent="#6366f1"
        textColor="#3730a3"
        w={2.35}
        h={1.08}
        glow={toReplanner > 0.5 && newBranch < 0.8 ? 0.5 : 0}
      />

      {newBranch > 0.05 && (
        <Line points={[[1.22, -0.35, 0], [1.95, -0.35, 0]]} color="#16a34a" lineWidth={3} />
      )}
      {newBranch > 0.05 && newBranch < 0.95 && (
        <Packet position={[lerp(1.22, 1.95, newBranch), -0.35, 0.3]} color="#16a34a" />
      )}

      <Card
        position={[3.15, -0.35, 0]}
        w={2.35}
        h={1.05}
        color="#dcfce7"
        border="#16a34a"
        title="2b. Supplier C"
        sub="$440 · arrives Thu"
        textColor="#14532d"
        titleSize={0.19}
        subSize={0.18}
        scale={newBranch}
      />
      {finishOk > 0.4 && <CheckMark position={[4.15, 0.25, 0.3]} scale={0.8 * finishOk} />}

      <Label position={[0, -1.72, 0]} size={0.2} color="#475569">
        Reality breaks plans — a replanner updates only the remaining steps
      </Label>
    </group>
  );
}

/* ---------- 9. Choose the loop — and bound it (INTERACTIVE) ---------- */
function ChooseAndBoundScene({ mode, maxSteps }: { mode: 'react' | 'plan'; maxSteps: number }) {
  const t = useSceneTime();
  const needed = mode === 'react' ? 4 : 5;
  const allowed = Math.min(needed, maxSteps);
  const hitWall = maxSteps < needed;
  const shown = Math.min(allowed, Math.floor(seg(t, 0.3, 5.4) * allowed + 0.999));

  const labels =
    mode === 'react'
      ? ['Think 1', 'Stock', 'Quote', 'Answer']
      : ['Plan', 'Stock', 'Promo', 'Quote', 'Email'];

  return (
    <group>
      <Card
        position={[-3.1, 1.25, 0]}
        w={2.45}
        h={0.86}
        color="#dbeafe"
        border="#3b82f6"
        title={mode === 'react' ? 'Mystery order #704' : '4-city Q3 promo'}
        sub={mode === 'react' ? 'path unknown' : 'steps known upfront'}
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.18}
      />

      <ModelCore
        position={[0, 1.25, 0]}
        label={mode === 'react' ? 'ReAct Loop' : 'Plan + Execute'}
        sub={`step ${shown} of ${maxSteps}`}
        w={2.35}
        h={0.98}
        glow={hitWall && shown === allowed ? 0.1 : 0.35}
      />

      <Card
        position={[3.1, 1.25, 0]}
        w={2.4}
        h={0.86}
        color={hitWall ? '#fee2e2' : '#dcfce7'}
        border={hitWall ? '#ef4444' : '#16a34a'}
        title={hitWall ? 'Budget Wall' : 'Completed'}
        sub={hitWall ? `stopped at ${maxSteps}` : `finished in ${needed}`}
        textColor={hitWall ? '#991b1b' : '#14532d'}
        titleSize={0.19}
        subSize={0.18}
      />

      {/* Step tiles along middle row */}
      {labels.map((name, idx) => {
        const visible = idx < shown;
        const isLastBlocked = hitWall && idx === allowed - 1 && shown >= allowed;
        const x = -((labels.length - 1) * 1.44) / 2 + idx * 1.44;
        if (idx >= maxSteps && !visible) {
          return (
            <Card
              key={name}
              position={[x, -0.22, 0]}
              w={1.25}
              h={0.72}
              color="#f8fafc"
              border="#cbd5e1"
              title="blocked"
              textColor="#94a3b8"
              titleSize={0.18}
              opacity={0.45}
            />
          );
        }
        return (
          <group key={name}>
            <Card
              position={[x, -0.22, 0]}
              w={1.25}
              h={0.72}
              color={isLastBlocked ? '#fee2e2' : visible ? '#dcfce7' : '#eef2ff'}
              border={isLastBlocked ? '#ef4444' : visible ? '#16a34a' : '#cbd5e1'}
              title={name}
              textColor={isLastBlocked ? '#991b1b' : INK}
              titleSize={0.18}
              opacity={visible ? 1 : 0.35}
            />
            {isLastBlocked && <CrossMark position={[x, 0.34, 0.25]} scale={0.7} />}
            {!hitWall && idx === needed - 1 && visible && <CheckMark position={[x, 0.34, 0.25]} scale={0.72} />}
          </group>
        );
      })}

      <MeterBar
        position={[0, -1.65, 0]}
        w={6.2}
        h={0.26}
        fill={shown / maxSteps}
        color={hitWall && shown === allowed ? '#ef4444' : '#22c55e'}
        label={
          hitWall && shown === allowed
            ? `Budget cap (${maxSteps}) stopped the loop safely before runaway spend`
            : `Used ${shown} of ${maxSteps} allowed steps`
        }
        labelColor={hitWall && shown === allowed ? '#b91c1c' : '#15803d'}
        labelSize={0.19}
      />
    </group>
  );
}

export function ChooseAndBoundMovie() {
  const [mode, setMode] = useState<'react' | 'plan'>('react');
  const [maxSteps, setMaxSteps] = useState(5);

  return (
    <Movie3D
      duration={6.8}
      loop
      camera={[0, 1, 10]}
      caption={() =>
        mode === 'react'
          ? `ReAct adapts turn by turn (needs ~4 steps) · cap = ${maxSteps}`
          : `Plan-and-Execute maps all steps upfront (needs 5 steps) · cap = ${maxSteps}`
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Loop pattern">
            <button type="button" aria-pressed={mode === 'react'} onClick={() => setMode('react')}>
              ReAct (exploratory)
            </button>
            <button type="button" aria-pressed={mode === 'plan'} onClick={() => setMode('plan')}>
              Plan &amp; Execute (structured)
            </button>
          </div>
          <label className="m3d-range">
            Max step budget <b>{maxSteps}</b>
            <input
              type="range"
              min={2}
              max={6}
              step={1}
              value={maxSteps}
              onChange={(e) => setMaxSteps(Number(e.target.value))}
            />
          </label>
          <p className="m3d-controls__note">
            Lower the budget below the needed steps to see the safety cap halt execution cleanly.
          </p>
        </>
      }
    >
      <ChooseAndBoundScene mode={mode} maxSteps={maxSteps} />
    </Movie3D>
  );
}

/* ---------- static movie exports ---------- */
export const NoSingleCallMovie = () => (
  <Movie3D
    duration={6.5}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.2
        ? 'Oak Cafe asks a live inventory and shipping question'
        : t < 4.5
          ? 'A single LLM pass guesses from frozen weights'
          : 'Without tools or chaining, it cannot reach the warehouse or courier'
    }
  >
    <NoSingleCallScene />
  </Movie3D>
);

export const ReActCycleMovie = () => (
  <Movie3D
    duration={7.2}
    loop
    camera={[0, 1, 10]}
    caption={() => 'ReAct interleaves Thought (reason), Action (tool), and Observation (real output)'}
  >
    <ReActCycleScene />
  </Movie3D>
);

export const ActAndAnswerMovie = () => (
  <Movie3D
    duration={8.0}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.5
        ? 'Turn 1 returned split stock (A:35, B:40)'
        : t < 5.5
          ? 'Turn 2 calls quote_split and gets $410, arriving Thursday'
          : 'Turn 3 sees every constraint satisfied and sends the final answer'
    }
  >
    <ActAndAnswerScene />
  </Movie3D>
);

export const LoopWandersMovie = () => (
  <Movie3D
    duration={7.8}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 3.0
        ? 'On a multi-part promo launch, ReAct improvises one call at a time'
        : 'Side quests and repeated lookups burn turns while forgetting the coupon'
    }
  >
    <LoopWandersScene />
  </Movie3D>
);

export const PlanExecuteMovie = () => (
  <Movie3D
    duration={8.0}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.8
        ? '1. Planner writes the full 4-step checklist before calling any tool'
        : '2. Executor ticks off steps 1 through 4 in clean order'
    }
  >
    <PlanExecuteScene />
  </Movie3D>
);

export const ReplanMovie = () => (
  <Movie3D
    duration={8.0}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.8
        ? 'Step 2 hits a storm closing Warehouse B until Monday'
        : t < 5.0
          ? 'Executor escalates the failure to the Replanner'
          : 'Replanner drops Warehouse B and swaps in Supplier C ($440, Thu)'
    }
  >
    <ReplanScene />
  </Movie3D>
);
