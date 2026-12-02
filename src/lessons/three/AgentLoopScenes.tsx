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
  ToolPod,
  lerp3,
  samplePath,
  type Vec3,
} from './parts';

/* ---------- 1. A chatbot answers once ---------- */
function ChatbotOnceScene() {
  const t = useSceneTime();
  const flyIn = ease(seg(t, 0.4, 1.8));
  const think = Math.sin(seg(t, 1.8, 3.0) * Math.PI);
  const flyOut = ease(seg(t, 3.0, 4.4));
  const blocked = ease(seg(t, 4.4, 5.6));

  return (
    <group>
      <Card
        position={[-3.2, 0.55, 0]}
        w={2.15}
        h={1.08}
        color="#eff6ff"
        border="#60a5fa"
        title="Where is order #4821?"
        sub="Maya asks"
        textColor="#1e3a8a"
        titleSize={0.2}
        subSize={0.18}
      />

      {flyIn > 0.02 && flyIn < 0.98 && (
        <Packet position={[lerp(-2.1, -0.95, flyIn), 0.55 + Math.sin(flyIn * Math.PI) * 0.55, 0.35]} color="#3b82f6" />
      )}

      <ModelCore position={[0, 0.55, 0]} label="Chatbot LLM" sub="frozen weights" glow={think} />

      <Card
        position={[3.15, 0.55, 0]}
        w={2.35}
        h={1.08}
        color="#fee2e2"
        border="#ef4444"
        title="I cannot check live orders."
        sub="1 pass, then stops"
        textColor="#991b1b"
        titleSize={0.19}
        subSize={0.18}
        scale={flyOut}
      />

      {flyOut > 0.05 && (
        <Line
          points={[
            [0.98, 0.55, 0],
            [lerp(0.98, 1.92, flyOut), 0.55, 0],
          ]}
          color="#ef4444"
          lineWidth={3}
        />
      )}

      <ToolPod
        position={[3.15, -1.05, 0]}
        label="Orders DB"
        sub="unreachable"
        color="#f1f5f9"
        border="#94a3b8"
        textColor="#475569"
        w={2.1}
        h={0.82}
        opacity={0.55}
      />

      {blocked > 0.05 && (
        <group>
          <Line
            points={[
              [0.65, -0.1, 0],
              [2.05, -1.0, 0],
            ]}
            color="#ef4444"
            lineWidth={2.5}
            dashed
            dashScale={6}
            transparent
            opacity={blocked * 0.8}
          />
          <CrossMark position={[1.35, -0.55, 0.3]} scale={blocked * 0.85} />
        </group>
      )}

      <Label position={[0, -1.85, 0]} size={0.21} color="#475569">
        One text prompt in, one text reply out: no tools, no loop
      </Label>
    </group>
  );
}

/* ---------- 2. An agent = model + tools + loop ---------- */
const ANATOMY_LOOP: Vec3[] = [
  [0, 1.28, 0.45],
  [2.55, -0.4, 0.45],
  [-2.55, -0.4, 0.45],
];

function AgentAnatomyScene() {
  const t = useSceneTime();
  const buildModel = ease(seg(t, 0.1, 0.9));
  const buildTools = ease(seg(t, 0.6, 1.4));
  const buildObs = ease(seg(t, 1.1, 1.9));
  const orbitP = (t / 4.2) % 1;
  const orb = samplePath(ANATOMY_LOOP, orbitP, true);
  const nearThink = Math.max(0, 1 - Math.hypot(orb[0], orb[1] - 1.28) / 1.6);
  const nearAct = Math.max(0, 1 - Math.hypot(orb[0] - 2.55, orb[1] + 0.4) / 1.6);

  return (
    <group>
      <Card
        position={[-3.2, 1.35, 0]}
        w={2.05}
        h={0.82}
        color="#dbeafe"
        border="#60a5fa"
        title="Order #4821 late"
        sub="user goal"
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.18}
      />
      <Line points={[[-2.12, 1.35, 0], [-1.05, 1.35, 0]]} color="#3b82f6" lineWidth={2.5} />
      <ArrowHead position={[-1.08, 1.35, 0]} angle={0} color="#3b82f6" scale={0.75} />

      <ModelCore
        position={[0, 1.28, 0]}
        label="1. Model (LLM)"
        sub="decides next step"
        w={2.05}
        h={1.08}
        glow={nearThink}
        scale={buildModel}
      />

      <ToolPod
        position={[2.55, -0.4, 0]}
        label="2. Tools"
        sub="orders · stock"
        color="#fef3c7"
        border="#f59e0b"
        textColor="#92400e"
        w={2.25}
        h={0.94}
        spin={t * (0.8 + nearAct * 4)}
        glow={nearAct}
        scale={buildTools}
      />

      <Card
        position={[-2.55, -0.4, 0]}
        w={2.25}
        h={0.94}
        color="#dcfce7"
        border="#22c55e"
        title="3. Observe"
        sub="add result to prompt"
        textColor="#14532d"
        titleSize={0.21}
        subSize={0.18}
        scale={buildObs}
      />

      <Card
        position={[3.2, 1.35, 0]}
        w={2.05}
        h={0.82}
        color="#f0fdf4"
        border="#16a34a"
        title="Final reply"
        sub="when done"
        textColor="#15803d"
        titleSize={0.19}
        subSize={0.18}
      />
      <Line points={[[1.08, 1.35, 0], [2.12, 1.35, 0]]} color="#16a34a" lineWidth={2.2} dashed dashScale={6} />
      <ArrowHead position={[2.08, 1.35, 0]} angle={0} color="#16a34a" scale={0.75} />

      {/* Loop triangle edges */}
      <Line points={[[0.95, 0.9, 0], [2.2, 0.1, 0]]} color="#6366f1" lineWidth={3} />
      <ArrowHead position={[1.7, 0.42, 0]} angle={-0.6} color="#6366f1" scale={0.8} />

      <Line points={[[1.4, -0.4, 0], [-1.4, -0.4, 0]]} color="#f59e0b" lineWidth={3} />
      <ArrowHead position={[-0.1, -0.4, 0]} angle={Math.PI} color="#f59e0b" scale={0.8} />

      <Line points={[[-2.2, 0.1, 0], [-0.95, 0.9, 0]]} color="#16a34a" lineWidth={3} />
      <ArrowHead position={[-1.55, 0.52, 0]} angle={0.58} color="#16a34a" scale={0.8} />

      {buildObs > 0.7 && <Packet position={orb} color="#6366f1" radius={0.16} glow={0.7} />}

      <Label position={[0, -1.7, 0]} size={0.22} color={INK}>
        Agent = Model + Tools + a Loop around them
      </Label>
    </group>
  );
}

/* ---------- 3. 1 · Think: the model picks an action (INTERACTIVE) ---------- */
type ThinkPresetKey = 'order' | 'stock' | 'policy';

const THINK_PRESETS: Record<
  ThinkPresetKey,
  {
    label: string;
    question: string;
    scores: [number, number, number];
    winner: 0 | 1 | 2;
    outputTitle: string;
    outputSub: string;
    isTool: boolean;
  }
> = {
  order: {
    label: 'Where is #4821?',
    question: 'Where is order #4821?',
    scores: [0.91, 0.14, 0.06],
    winner: 0,
    outputTitle: 'call: check_order',
    outputSub: 'order_id: "#4821"',
    isTool: true,
  },
  stock: {
    label: 'Size 9 in stock?',
    question: 'Is Runner M9 in stock?',
    scores: [0.18, 0.89, 0.09],
    winner: 1,
    outputTitle: 'call: check_stock',
    outputSub: 'item: "Runner M9"',
    isTool: true,
  },
  policy: {
    label: 'Return policy?',
    question: 'How long are returns?',
    scores: [0.05, 0.08, 0.94],
    winner: 2,
    outputTitle: 'answer: "30 days"',
    outputSub: 'no tool needed',
    isTool: false,
  },
};

const THINK_OPTIONS = ['check_order', 'check_stock', 'reply directly'];

function ThinkScene({ preset }: { preset: ThinkPresetKey }) {
  const t = useSceneTime();
  const p = THINK_PRESETS[preset];
  const enter = ease(seg(t, 0.3, 1.7));
  const scoreReveal = ease(seg(t, 1.7, 3.4));
  const emit = ease(seg(t, 3.5, 5.1));
  const thinkGlow = Math.sin(seg(t, 1.4, 3.6) * Math.PI);

  return (
    <group>
      <Card
        position={[-3.2, 0.72, 0]}
        w={2.15}
        h={1.2}
        color="#eff6ff"
        border="#60a5fa"
        title={p.question}
        sub="+ tool descriptions"
        textColor="#1e3a8a"
        titleSize={0.19}
        subSize={0.18}
      />

      {enter > 0.04 && enter < 0.96 && (
        <Packet position={[lerp(-2.05, -1.15, enter), 0.72, 0.3]} color="#6366f1" />
      )}

      <ModelCore
        position={[-0.25, 0.72, 0]}
        label="1. Think"
        sub="scores next step"
        w={1.95}
        h={1.25}
        glow={thinkGlow}
      />

      {emit > 0.04 && (
        <Line
          points={[
            [0.78, 0.72, 0],
            [lerp(0.78, 1.95, emit), 0.72, 0],
          ]}
          color={p.isTool ? '#d97706' : '#16a34a'}
          lineWidth={3}
        />
      )}

      <Card
        position={[3.1, 0.72, 0]}
        w={2.3}
        h={1.2}
        color={p.isTool ? '#fef3c7' : '#dcfce7'}
        border={p.isTool ? '#f59e0b' : '#16a34a'}
        title={p.outputTitle}
        sub={p.outputSub}
        textColor={p.isTool ? '#92400e' : '#14532d'}
        titleSize={0.21}
        subSize={0.18}
        scale={emit}
        glow={emit > 0.9 ? 0.2 : 0}
      />

      {THINK_OPTIONS.map((name, idx) => {
        const isWin = idx === p.winner;
        const val = p.scores[idx] * scoreReveal;
        const x = -2.75 + idx * 2.75;
        return (
          <group key={name} position={[x, -1.05, 0]}>
            <MeterBar
              position={[0, 0, 0]}
              w={2.2}
              h={0.26}
              fill={val}
              color={isWin ? (p.isTool ? '#f59e0b' : '#22c55e') : '#94a3b8'}
              label={`${name}: ${Math.round(val * 100)}%`}
              labelColor={isWin ? INK : '#64748b'}
              labelSize={0.19}
            />
          </group>
        );
      })}
    </group>
  );
}

export function ThinkMovie() {
  const [preset, setPreset] = useState<ThinkPresetKey>('order');
  const info = THINK_PRESETS[preset];
  return (
    <Movie3D
      duration={6.5}
      camera={[0, 1, 10]}
      caption={(t) =>
        t < 1.8
          ? `Question and tool menu enter the model`
          : t < 3.6
            ? `Model scores each option for "${info.question}"`
            : info.isTool
              ? `It picks a tool call: ${info.outputTitle}`
              : `No tool needed — it chooses to answer directly`
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Pick a customer question">
            {(Object.keys(THINK_PRESETS) as ThinkPresetKey[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={preset === key}
                onClick={() => setPreset(key)}
              >
                {THINK_PRESETS[key].label}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Switch Maya's question to watch the model pick a different tool — or skip tools altogether.
          </p>
        </>
      }
    >
      <ThinkScene preset={preset} />
    </Movie3D>
  );
}

/* ---------- 4. 2 · Act: the runtime runs the tool ---------- */
function ActScene() {
  const t = useSceneTime();
  const sendCall = ease(seg(t, 0.4, 1.9));
  const runTool = seg(t, 1.9, 4.0);
  const dbHit = ease(seg(t, 2.4, 3.6));
  const resultBack = ease(seg(t, 4.1, 5.7));

  return (
    <group>
      {/* Boundary wall */}
      <mesh position={[-1.15, 0.1, 0]}>
        <boxGeometry args={[0.06, 3.2, 0.2]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      <Label position={[-2.75, 1.8, 0]} size={0.21} color="#475569">Model (text only)</Label>
      <Label position={[1.6, 1.8, 0]} size={0.21} color="#92400e">Your App Runtime (runs code)</Label>

      <ModelCore
        position={[-2.8, 0.55, 0]}
        label="LLM"
        sub="waiting..."
        w={1.9}
        h={1.2}
        opacity={0.78}
      />

      {/* Call flying across the boundary */}
      <Card
        position={[lerp(-2.5, 0.85, sendCall), 0.65 + Math.sin(sendCall * Math.PI) * 0.4, 0.25]}
        w={2.05}
        h={0.76}
        color="#fef3c7"
        border="#f59e0b"
        title="check_order(#4821)"
        textColor="#92400e"
        titleSize={0.18}
        opacity={sendCall > 0.05 ? 1 - seg(t, 2.0, 2.5) : 0}
      />

      <ToolPod
        position={[0.85, 0.65, 0]}
        label="check_order"
        sub={runTool > 0.05 && runTool < 1 ? 'running...' : 'function'}
        w={2.1}
        h={0.95}
        spin={runTool * 12}
        glow={runTool > 0 && runTool < 1 ? 0.6 : 0}
      />

      {/* Request beam to DB */}
      {runTool > 0.1 && (
        <Line points={[[1.95, 0.65, 0], [2.75, 0.65, 0]]} color="#f59e0b" lineWidth={3} />
      )}
      {dbHit > 0.05 && dbHit < 0.95 && (
        <Packet position={[lerp(1.95, 2.85, dbHit), 0.65, 0.25]} color="#f59e0b" />
      )}

      {/* Orders DB cylinder */}
      <group position={[3.45, 0.65, 0]}>
        <mesh>
          <cylinderGeometry args={[0.68, 0.68, 1.1, 20]} />
          <meshStandardMaterial
            color={dbHit > 0.5 ? '#bbf7d0' : '#e2e8f0'}
            emissive="#22c55e"
            emissiveIntensity={dbHit > 0.5 && resultBack < 0.8 ? 0.3 : 0}
          />
        </mesh>
        <Label position={[0, -0.85, 0]} size={0.2} color={INK}>Orders DB</Label>
      </group>

      {/* Raw result card */}
      <Card
        position={[lerp(3.2, 1.35, resultBack), -1.05, 0.1]}
        w={2.95}
        h={0.95}
        color="#dcfce7"
        border="#16a34a"
        title='{"status": "delayed"}'
        sub='item: "Runner M9"'
        textColor="#14532d"
        titleSize={0.2}
        subSize={0.18}
        scale={resultBack}
      />

      <Label position={[0, -1.9, 0]} size={0.2} color="#475569">
        The model never touches your database — your code runs the tool
      </Label>
    </group>
  );
}

/* ---------- 5. 3 · Observe, then loop again ---------- */
function ObserveLoopScene() {
  const t = useSceneTime();
  const snapObs = ease(seg(t, 0.5, 2.2));
  const enterLlm = ease(seg(t, 2.5, 4.2));
  const pass2 = ease(seg(t, 4.4, 6.2));
  const obsPos = lerp3([2.6, -1.1, 0.3], [-3.0, 0.82, 0.15], snapObs);

  return (
    <group>
      <Label position={[-3.0, 1.65, 0]} size={0.21} color="#3730a3">Context sent to Pass 2</Label>

      {/* Prompt stack */}
      <Card position={[-3.0, -0.78, 0]} w={2.3} h={0.62} color="#dbeafe" border="#60a5fa" title="Maya: order #4821?" titleSize={0.18} textColor="#1e3a8a" />
      <Card position={[-3.0, 0.02, 0]} w={2.3} h={0.62} color="#fef3c7" border="#f59e0b" title="call: check_order" titleSize={0.18} textColor="#92400e" />
      <Card
        position={obsPos}
        w={2.3}
        h={0.66}
        color="#dcfce7"
        border="#16a34a"
        title="obs: delayed · M9"
        titleSize={0.18}
        textColor="#14532d"
        glow={snapObs > 0.8 ? 0.2 : 0}
      />

      {enterLlm > 0.05 && enterLlm < 0.95 && (
        <Packet position={[lerp(-1.75, -0.65, enterLlm), 0.1, 0.35]} color="#16a34a" radius={0.16} />
      )}
      {enterLlm > 0.15 && (
        <Line points={[[-1.75, 0.1, 0], [lerp(-1.75, -0.65, enterLlm), 0.1, 0]]} color="#16a34a" lineWidth={3} />
      )}

      <ModelCore
        position={[0.35, 0.15, 0]}
        label="LLM"
        sub="Pass 2"
        w={1.9}
        h={1.25}
        glow={Math.sin(seg(t, 3.6, 5.2) * Math.PI)}
      />

      {pass2 > 0.05 && (
        <Line points={[[1.35, 0.35, 0], [lerp(1.35, 2.25, pass2), 0.65, 0]]} color="#f59e0b" lineWidth={3} />
      )}

      <Card
        position={[3.2, 0.72, 0]}
        w={2.2}
        h={0.98}
        color="#fef3c7"
        border="#f59e0b"
        title="call 2: check_stock"
        sub='item: "Runner M9"'
        textColor="#92400e"
        titleSize={0.19}
        subSize={0.18}
        scale={pass2}
      />

      <Card
        position={[3.2, -0.75, 0]}
        w={2.2}
        h={0.86}
        color="#d1fae5"
        border="#10b981"
        title="obs 2: 4 in stock"
        sub="ready to ship"
        textColor="#065f46"
        titleSize={0.19}
        subSize={0.18}
        scale={ease(seg(t, 5.7, 7.1))}
      />

      <Label position={[0, -1.8, 0]} size={0.2} color="#475569">
        The result becomes a new prompt block, so the model can take another step
      </Label>
    </group>
  );
}

/* ---------- 6. 4 · Finish: an answer instead of a tool call ---------- */
function FinishScene() {
  const t = useSceneTime();
  const enter = ease(seg(t, 0.4, 2.1));
  const decide = ease(seg(t, 2.4, 4.3));
  const done = ease(seg(t, 4.4, 6.0));
  const pulse = Math.sin(seg(t, 1.8, 3.4) * Math.PI);

  return (
    <group>
      {/* 4 stacked context blocks on the left */}
      {[
        { title: 'Maya: order #4821?', color: '#dbeafe', y: -1.15 },
        { title: 'obs 1: delayed', color: '#fef3c7', y: -0.4 },
        { title: 'obs 2: 4 in stock', color: '#d1fae5', y: 0.35 },
        { title: 'Pass 3 input', color: '#e0e7ff', y: 1.1 },
      ].map((b) => (
        <Card key={b.title} position={[-3.15, b.y, 0]} w={2.25} h={0.62} color={b.color} title={b.title} titleSize={0.18} textColor={INK} />
      ))}

      {enter > 0.04 && enter < 0.96 && (
        <Packet position={[lerp(-1.95, -1.15, enter), 0.1, 0.3]} color="#6366f1" />
      )}

      <ModelCore
        position={[-0.25, 0.1, 0]}
        label="LLM"
        sub={done > 0.5 ? 'DONE' : 'Pass 3'}
        w={1.85}
        h={1.25}
        glow={pulse}
      />

      <Card
        position={[-0.25, 1.48, 0]}
        w={1.8}
        h={0.58}
        color={done > 0.5 ? '#dcfce7' : '#e0e7ff'}
        border={done > 0.5 ? '#16a34a' : '#6366f1'}
        title={done > 0.5 ? 'Loop complete' : 'Loop running'}
        textColor={done > 0.5 ? '#15803d' : '#3730a3'}
        titleSize={0.19}
      />

      {/* Top branch: no more tool calls */}
      <Line points={[[0.75, 0.5, 0], [2.05, 1.15, 0]]} color="#94a3b8" lineWidth={2} dashed dashScale={6} transparent opacity={1 - decide * 0.55} />
      <ToolPod
        position={[3.05, 1.2, 0]}
        label="More tools"
        sub="not needed"
        color="#f1f5f9"
        border="#94a3b8"
        textColor="#64748b"
        w={2.05}
        h={0.82}
        opacity={1 - decide * 0.62}
      />
      {decide > 0.4 && <CrossMark position={[1.45, 0.85, 0.25]} scale={0.65 * decide} />}

      {/* Bottom branch: final reply */}
      {decide > 0.05 && (
        <Line points={[[0.75, -0.25, 0], [lerp(0.75, 1.9, decide), -0.65, 0]]} color="#16a34a" lineWidth={3.5} />
      )}
      <Card
        position={[3.0, -0.7, 0]}
        w={2.45}
        h={1.25}
        color="#dcfce7"
        border="#16a34a"
        title="Replacement ships today!"
        sub="answer -> exit loop"
        textColor="#14532d"
        titleSize={0.2}
        subSize={0.18}
        scale={decide}
        glow={done * 0.2}
      />
      {done > 0.2 && <CheckMark position={[4.1, 0.05, 0.35]} scale={done * 0.85} />}
    </group>
  );
}

/* ---------- 7. Loops can run away ---------- */
function RunawayLoopScene() {
  const t = useSceneTime();
  const phase = (t * (0.45 + t * 0.09)) % 1;
  const retries = Math.min(6, Math.floor(seg(t, 0.4, 6.4) * 6.99));
  const angle = phase * Math.PI * 2;
  const px = -1.75 + Math.cos(angle) * 1.35;
  const py = 0.35 + Math.sin(angle) * 0.85;
  const budgetFrac = Math.min(1, seg(t, 0.3, 6.6));

  return (
    <group>
      <ModelCore position={[-3.15, 0.35, 0]} label="LLM" sub="keeps retrying" w={1.75} h={1.15} glow={0.35} />
      <ToolPod
        position={[-0.35, 0.35, 0]}
        label="check_order"
        sub="error: timeout"
        color="#fee2e2"
        border="#ef4444"
        textColor="#991b1b"
        w={2.05}
        h={0.95}
        spin={t * 9}
        glow={0.4}
      />

      <QuadraticBezierLine start={[-2.25, 0.95, 0]} end={[-0.35, 0.9, 0]} mid={[-1.3, 1.5, 0]} color="#ef4444" lineWidth={2.5} />
      <QuadraticBezierLine start={[-0.35, -0.2, 0]} end={[-2.25, -0.2, 0]} mid={[-1.3, -0.85, 0]} color="#ef4444" lineWidth={2.5} />
      <Packet position={[px, py, 0.35]} color="#ef4444" radius={0.16} glow={0.75} />

      <Label position={[2.65, 1.85, 0]} size={0.21} color="#991b1b">Wasted steps piling up</Label>
      {Array.from({ length: retries }, (_, k) => (
        <Card
          key={k}
          position={[2.65, -0.85 + k * 0.44, 0]}
          w={2.4}
          h={0.38}
          color={k > 3 ? '#fecaca' : '#fee2e2'}
          border="#ef4444"
          title={`try ${k + 1}: timeout error`}
          textColor="#991b1b"
          titleSize={0.18}
        />
      ))}

      <MeterBar
        position={[0, -1.72, 0]}
        w={6.8}
        h={0.26}
        fill={budgetFrac}
        color={budgetFrac > 0.6 ? '#ef4444' : '#f59e0b'}
        label={`steps: ${retries + 1} · tokens & cost climbing with no stop rule`}
        labelColor="#991b1b"
        labelSize={0.2}
      />
    </group>
  );
}

/* ---------- 8. Put a budget on the loop (INTERACTIVE) ---------- */
function BudgetLoopScene({ maxSteps, stuck }: { maxSteps: number; stuck: boolean }) {
  const t = useSceneTime();
  const finishStep = stuck ? maxSteps : Math.min(2, maxSteps);
  const progress = seg(t, 0.3, 5.4);
  const currentStep = Math.min(finishStep, Math.max(1, Math.ceil(progress * finishStep)));
  const hitEnd = t >= 5.2;

  const slotW = Math.min(0.68, 4.6 / maxSteps);
  const startX = -((maxSteps - 1) * (slotW + 0.14)) / 2 - 0.6;
  const gateX = startX + maxSteps * (slotW + 0.14) - 0.15;

  const cycleT = ((t * 1.4) % 1);
  const activePos: Vec3 = hitEnd
    ? [stuck ? gateX - 0.25 : 0.05, -0.45, 0.35]
    : [lerp(-2.8, 0.15, Math.sin(cycleT * Math.PI)), -0.45 + Math.sin(cycleT * Math.PI) * 0.45, 0.35];

  return (
    <group>
      <Label position={[-0.6, 1.88, 0]} size={0.21} color={INK}>
        {`Step budget: max ${maxSteps} steps`}
      </Label>

      {Array.from({ length: maxSteps }, (_, k) => {
        const sx = startX + k * (slotW + 0.14);
        const used = k < currentStep;
        const atCap = stuck && k === maxSteps - 1 && hitEnd;
        return (
          <Card
            key={k}
            position={[sx, 1.25, 0]}
            w={slotW}
            h={0.62}
            color={atCap ? '#fee2e2' : used ? (stuck ? '#fef3c7' : '#dcfce7') : '#f1f5f9'}
            border={atCap ? '#ef4444' : used ? (stuck ? '#f59e0b' : '#16a34a') : '#cbd5e1'}
            title={String(k + 1)}
            textColor={INK}
            titleSize={0.22}
          />
        );
      })}

      {/* Red budget stop wall */}
      <group position={[gateX, 1.25, 0]}>
        <RoundedBox args={[0.16, 0.95, 0.3]} radius={0.04}>
          <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={stuck && hitEnd ? 0.6 : 0.15} />
        </RoundedBox>
        <Label position={[0.45, 0, 0]} size={0.19} color="#dc2626" anchorX="left">STOP</Label>
      </group>

      <ModelCore position={[-2.9, -0.45, 0]} label="LLM" sub={`step ${currentStep}`} w={1.8} h={1.15} />
      <ToolPod
        position={[0.15, -0.45, 0]}
        label="check_order"
        sub={stuck ? 'timeout' : 'status: OK'}
        color={stuck ? '#fee2e2' : '#dcfce7'}
        border={stuck ? '#ef4444' : '#16a34a'}
        textColor={stuck ? '#991b1b' : '#14532d'}
        w={2.15}
        h={0.95}
        spin={hitEnd ? 0 : t * 7}
      />

      <Line points={[[-1.95, -0.45, 0], [-0.95, -0.45, 0]]} color="#6366f1" lineWidth={2.5} />
      {!hitEnd && <Packet position={activePos} color={stuck ? '#ef4444' : '#22c55e'} />}

      <Card
        position={[3.0, -0.45, 0]}
        w={2.45}
        h={1.25}
        color={stuck ? '#fef3c7' : '#dcfce7'}
        border={stuck ? '#d97706' : '#16a34a'}
        title={stuck ? 'Budget reached!' : 'Solved cleanly!'}
        sub={stuck ? 'safe fallback reply' : `stopped at step ${finishStep}/${maxSteps}`}
        textColor={stuck ? '#92400e' : '#14532d'}
        titleSize={0.21}
        subSize={0.18}
        scale={hitEnd ? 1 : 0.85}
      />

      <MeterBar
        position={[0, -1.75, 0]}
        w={6.4}
        h={0.25}
        fill={currentStep / maxSteps}
        color={stuck && hitEnd ? '#ef4444' : '#22c55e'}
        label={`steps used: ${currentStep} of ${maxSteps}${stuck && hitEnd ? ' (stopped by limit)' : ''}`}
        labelColor={stuck && hitEnd ? '#b91c1c' : '#15803d'}
        labelSize={0.2}
      />
    </group>
  );
}

export function BudgetLoopMovie() {
  const [maxSteps, setMaxSteps] = useState(4);
  const [stuck, setStuck] = useState(true);

  return (
    <Movie3D
      duration={7}
      loop
      camera={[0, 1, 10]}
      caption={(t) =>
        t < 5.2
          ? stuck
            ? `Tool keeps timing out — counting up toward max ${maxSteps} steps`
            : `Tool works — solving order #4821 within budget`
          : stuck
            ? `Hit max ${maxSteps} steps: stop rule halts the loop safely`
            : `Finished before hitting the limit`
      }
      controls={
        <>
          <label className="m3d-range">
            Max steps <b>{maxSteps}</b>
            <input
              type="range"
              min={2}
              max={8}
              step={1}
              value={maxSteps}
              onChange={(e) => setMaxSteps(Number(e.target.value))}
            />
          </label>
          <div className="lsn-pills" role="group" aria-label="Tool health">
            <button type="button" aria-pressed={stuck} onClick={() => setStuck(true)}>
              Stuck tool
            </button>
            <button type="button" aria-pressed={!stuck} onClick={() => setStuck(false)}>
              Healthy tool
            </button>
          </div>
          <p className="m3d-controls__note">
            Every production agent adds hard caps (max steps, max tokens, timeout) so errors cannot drain your budget.
          </p>
        </>
      }
    >
      <BudgetLoopScene maxSteps={maxSteps} stuck={stuck} />
    </Movie3D>
  );
}

/* ---------- 9. The loop, end to end ---------- */
const CYCLE_STATIONS: Vec3[] = [
  [0, 1.32, 0.35],
  [3.05, 0.05, 0.35],
  [0, -1.25, 0.35],
  [-3.05, 0.05, 0.35],
];

function EndToEndLoopScene() {
  const t = useSceneTime();
  // Pass 1 (0..3.4): Think -> Act -> Observe -> Think
  // Pass 2 (3.4..6.8): Think -> Act -> Observe -> Think
  // Finish (6.8..9.0): Think -> Finish
  const inPass1 = t < 3.4;
  const inPass2 = t >= 3.4 && t < 6.8;
  const inFinish = t >= 6.8;

  const pktPos: Vec3 = inPass1
    ? samplePath([CYCLE_STATIONS[0], CYCLE_STATIONS[1], CYCLE_STATIONS[2], CYCLE_STATIONS[0]], seg(t, 0.1, 3.35), false)
    : inPass2
      ? samplePath([CYCLE_STATIONS[0], CYCLE_STATIONS[1], CYCLE_STATIONS[2], CYCLE_STATIONS[0]], seg(t, 3.45, 6.7), false)
      : samplePath([CYCLE_STATIONS[0], CYCLE_STATIONS[3]], seg(t, 6.85, 8.5), false);

  const stageText = inPass1
    ? 'Pass 1: check_order(#4821)'
    : inPass2
      ? 'Pass 2: check_stock(M9)'
      : 'Finish: reply to Maya';

  return (
    <group>
      {/* Cycle rails */}
      <Line points={[[0.95, 1.15, 0], [2.6, 0.5, 0]]} color="#6366f1" lineWidth={3} />
      <ArrowHead position={[1.9, 0.78, 0]} angle={-0.38} color="#6366f1" scale={0.78} />

      <Line points={[[2.6, -0.45, 0], [0.95, -1.1, 0]]} color="#f59e0b" lineWidth={3} />
      <ArrowHead position={[1.7, -0.8, 0]} angle={-2.75} color="#f59e0b" scale={0.78} />

      <Line points={[[0, -0.75, 0], [0, 0.72, 0]]} color="#16a34a" lineWidth={2.5} dashed dashScale={6} />
      <ArrowHead position={[0, 0.55, 0]} angle={Math.PI / 2} color="#16a34a" scale={0.72} />

      <Line points={[[-0.95, 1.15, 0], [-2.55, 0.55, 0]]} color="#15803d" lineWidth={3} />
      <ArrowHead position={[-1.85, 0.82, 0]} angle={-2.78} color="#15803d" scale={0.78} />

      <ModelCore
        position={[0, 1.32, 0]}
        label="1. Think"
        sub="LLM chooses"
        w={2.05}
        h={1.02}
        glow={Math.hypot(pktPos[0], pktPos[1] - 1.32) < 1.2 ? 0.55 : 0}
      />

      <ToolPod
        position={[3.05, 0.05, 0]}
        label="2. Act"
        sub={inPass1 ? 'check_order' : 'check_stock'}
        w={2.15}
        h={0.96}
        spin={!inFinish ? t * 6 : 0}
        glow={Math.hypot(pktPos[0] - 3.05, pktPos[1] - 0.05) < 1.3 ? 0.55 : 0}
      />

      <Card
        position={[0, -1.25, 0]}
        w={2.35}
        h={0.9}
        color="#fef3c7"
        border="#f59e0b"
        title="3. Observe"
        sub="append result"
        textColor="#92400e"
        titleSize={0.21}
        subSize={0.18}
        glow={Math.hypot(pktPos[0], pktPos[1] + 1.25) < 1.2 ? 0.25 : 0}
      />

      <Card
        position={[-3.05, 0.05, 0]}
        w={2.25}
        h={1.04}
        color="#dcfce7"
        border="#16a34a"
        title="4. Finish"
        sub={inFinish ? 'ships today!' : 'or stop limit'}
        textColor="#14532d"
        titleSize={0.21}
        subSize={0.18}
        glow={inFinish ? 0.25 : 0}
      />

      <Card
        position={[0, 0.05, 0.1]}
        w={2.45}
        h={0.62}
        color="#ffffff"
        border="#cbd5e1"
        title={stageText}
        textColor={INK}
        titleSize={0.18}
      />

      <Packet position={pktPos} color={inFinish ? '#16a34a' : '#6366f1'} radius={0.16} glow={0.75} />
    </group>
  );
}

/* ---------- exported movies ---------- */
export const ChatbotOnceMovie = () => (
  <Movie3D
    duration={6.5}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.2
        ? 'Maya asks about her late order #4821'
        : t < 4.5
          ? 'A plain chatbot replies once from frozen weights'
          : 'Without tools or a loop, it cannot look up live data'
    }
  >
    <ChatbotOnceScene />
  </Movie3D>
);

export const AgentAnatomyMovie = () => (
  <Movie3D
    duration={7.5}
    loop
    camera={[0, 1, 10]}
    caption={() => 'An agent puts an LLM inside a Think -> Act -> Observe loop with tools'}
  >
    <AgentAnatomyScene />
  </Movie3D>
);

export const ActMovie = () => (
  <Movie3D
    duration={6.5}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.1
        ? 'The model outputs a structured request, not finished text'
        : t < 4.2
          ? 'Your runtime runs check_order(#4821) against the database'
          : 'Live order data comes back as a JSON result'
    }
  >
    <ActScene />
  </Movie3D>
);

export const ObserveLoopMovie = () => (
  <Movie3D
    duration={7.5}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.4
        ? 'The order status is appended to the prompt as an observation'
        : t < 4.4
          ? 'The updated prompt goes back into the model for Pass 2'
          : 'Seeing the delay, the model calls check_stock next'
    }
  >
    <ObserveLoopScene />
  </Movie3D>
);

export const FinishMovie = () => (
  <Movie3D
    duration={6.8}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.4
        ? 'Now the prompt holds both observations'
        : t < 4.4
          ? 'Instead of picking another tool, the model picks Answer'
          : 'A helpful reply goes to Maya and the loop stops'
    }
  >
    <FinishScene />
  </Movie3D>
);

export const RunawayLoopMovie = () => (
  <Movie3D
    duration={7.5}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 3.5
        ? 'When a tool fails repeatedly, the model may keep retrying'
        : 'Every extra turn adds tokens, time, and money with no exit'
    }
  >
    <RunawayLoopScene />
  </Movie3D>
);

export const EndToEndLoopMovie = () => (
  <Movie3D
    duration={9}
    loop
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 3.4
        ? 'Pass 1: Think -> Act (check_order) -> Observe'
        : t < 6.8
          ? 'Pass 2: Think -> Act (check_stock) -> Observe'
          : 'Pass 3: Answer instead of a tool call — loop complete'
    }
  >
    <EndToEndLoopScene />
  </Movie3D>
);
