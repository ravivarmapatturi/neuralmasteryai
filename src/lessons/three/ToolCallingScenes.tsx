import { Line, RoundedBox, Text } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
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
} from './parts';

/* ---------- 1. Tools are described, not coded into the model ---------- */
const SCHEMA_CARDS = [
  { name: 'get_weather', params: 'city, day', color: '#dbeafe', border: '#60a5fa' },
  { name: 'find_trains', params: 'from, to', color: '#dcfce7', border: '#34d399' },
  { name: 'book_ticket', params: 'train_id', color: '#fef3c7', border: '#fbbf24' },
];

function DescribeToolsScene() {
  const t = useSceneTime();
  const slidePrompt = ease(seg(t, 1.0, 3.3));
  const enterLlm = ease(seg(t, 3.6, 5.4));
  const glow = Math.sin(seg(t, 4.6, 6.4) * Math.PI);

  return (
    <group>
      <Label position={[-3.2, 1.78, 0]} size={0.21} color="#475569">Your App defines</Label>
      {SCHEMA_CARDS.map((s, k) => (
        <Card
          key={s.name}
          position={[-3.2, 1.05 - k * 0.92, 0]}
          w={2.2}
          h={0.76}
          color={s.color}
          border={s.border}
          title={s.name}
          sub={`args: ${s.params}`}
          textColor={INK}
          titleSize={0.2}
          subSize={0.18}
        />
      ))}

      {/* Prompt tray in center */}
      <group position={[0.05, 0.15, 0]}>
        <RoundedBox args={[2.5, 2.95, 0.14]} radius={0.08} position={[0, 0, -0.1]}>
          <meshStandardMaterial color="#eef2ff" roughness={0.5} />
        </RoundedBox>
        <Card
          position={[0, 1.02, 0.08]}
          w={2.2}
          h={0.62}
          color="#bfdbfe"
          border="#3b82f6"
          title="Leo: Rain in Seattle?"
          textColor="#1e3a8a"
          titleSize={0.18}
        />
        {SCHEMA_CARDS.map((s, k) => {
          const p = ease(seg(slidePrompt, k * 0.18, k * 0.18 + 0.64));
          const x = lerp(-3.2, 0, p);
          const y = lerp(1.05 - k * 0.92, 0.25 - k * 0.68, p);
          return (
            <Card
              key={s.name}
              position={[x, y, 0.12]}
              w={2.15}
              h={0.56}
              color={s.color}
              border={s.border}
              title={`schema: ${s.name}`}
              textColor={INK}
              titleSize={0.18}
              opacity={p}
            />
          );
        })}
        <Label position={[0, -1.72, 0]} size={0.2} color="#3730a3">prompt sent to model</Label>
      </group>

      {enterLlm > 0.04 && enterLlm < 0.96 && (
        <Packet position={[lerp(1.35, 2.25, enterLlm), 0.2, 0.35]} color="#6366f1" />
      )}
      {enterLlm > 0.1 && (
        <Line points={[[1.35, 0.2, 0], [lerp(1.35, 2.25, enterLlm), 0.2, 0]]} color="#6366f1" lineWidth={3} />
      )}

      <ModelCore
        position={[3.25, 0.2, 0]}
        label="LLM"
        sub="weights stay frozen"
        w={1.9}
        h={1.35}
        glow={glow}
      />

      <Label position={[0, -1.95, 0]} size={0.2} color="#475569">
        Tools are JSON descriptions in the prompt — never baked into model weights
      </Label>
    </group>
  );
}

/* ---------- 2. The model replies with a tool call ---------- */
function ToolCallOutputScene() {
  const t = useSceneTime();
  const enter = ease(seg(t, 0.4, 1.8));
  const think = Math.sin(seg(t, 1.8, 3.1) * Math.PI);
  const emit = ease(seg(t, 3.1, 4.9));

  return (
    <group>
      <Card
        position={[-3.25, 0.45, 0]}
        w={2.1}
        h={1.2}
        color="#eff6ff"
        border="#60a5fa"
        title="Rain in Seattle?"
        sub="+ 3 tool schemas"
        textColor="#1e3a8a"
        titleSize={0.2}
        subSize={0.18}
      />

      {enter > 0.04 && enter < 0.96 && (
        <Packet position={[lerp(-2.15, -1.5, enter), 0.45, 0.3]} color="#6366f1" />
      )}

      <ModelCore position={[-0.6, 0.45, 0]} label="LLM" sub="reads menu" w={1.8} h={1.25} glow={think} />

      {/* Skipped plain-text answer */}
      <Card
        position={[2.45, -1.05, 0]}
        w={2.45}
        h={0.78}
        color="#f1f5f9"
        border="#cbd5e1"
        title="Maybe bring an umbrella..."
        textColor="#64748b"
        titleSize={0.18}
        opacity={1 - emit * 0.65}
      />
      {emit > 0.3 && <CrossMark position={[0.95, -0.7, 0.25]} scale={0.65 * emit} />}

      {/* Structured tool call output */}
      {emit > 0.05 && (
        <Line points={[[0.35, 0.55, 0], [lerp(0.35, 1.1, emit), 0.65, 0]]} color="#d97706" lineWidth={3.2} />
      )}

      <group position={[2.65, 0.68, 0]} scale={emit}>
        <RoundedBox args={[3.15, 1.85, 0.22]} radius={0.1}>
          <meshStandardMaterial color="#fef3c7" emissive="#f59e0b" emissiveIntensity={0.14} />
        </RoundedBox>
        <Text font={FONT} position={[0, 0.66, 0.13]} fontSize={0.22} color="#92400e" anchorX="center">
          Tool Call (JSON)
        </Text>
        <Card position={[0, 0.2, 0.14]} w={2.7} h={0.44} color="#ffffff" border="#f59e0b" title='id: "call_1"' titleSize={0.18} textColor={INK} />
        <Card position={[0, -0.26, 0.14]} w={2.7} h={0.44} color="#ffffff" border="#f59e0b" title='name: "get_weather"' titleSize={0.18} textColor={INK} />
        <Card position={[0, -0.72, 0.14]} w={2.7} h={0.44} color="#ffffff" border="#f59e0b" title='args: {"city": "Seattle"}' titleSize={0.18} textColor={INK} />
      </group>

      <Label position={[0, -1.9, 0]} size={0.2} color="#475569">
        Instead of guessing text, the model emits a call name and JSON arguments
      </Label>
    </group>
  );
}

/* ---------- 3. Your code runs the tool ---------- */
function RuntimeRunsToolScene() {
  const t = useSceneTime();
  const flyCall = ease(seg(t, 0.4, 1.9));
  const spin = seg(t, 1.9, 4.2);
  const apiHit = ease(seg(t, 2.3, 3.6));
  const wrapResult = ease(seg(t, 4.2, 5.9));

  return (
    <group>
      <mesh position={[-1.2, 0.1, 0]}>
        <boxGeometry args={[0.06, 3.2, 0.2]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      <Label position={[-2.8, 1.8, 0]} size={0.21} color="#475569">Model side</Label>
      <Label position={[1.65, 1.8, 0]} size={0.21} color="#92400e">Your App Code</Label>

      <ModelCore position={[-2.85, 0.55, 0]} label="LLM" sub="waits for result" w={1.85} h={1.2} opacity={0.8} />

      <Card
        position={[lerp(-2.4, 0.75, flyCall), 0.6 + Math.sin(flyCall * Math.PI) * 0.4, 0.26]}
        w={2.1}
        h={0.76}
        color="#fef3c7"
        border="#f59e0b"
        title='get_weather("Seattle")'
        textColor="#92400e"
        titleSize={0.18}
        opacity={flyCall > 0.05 ? 1 - seg(t, 1.9, 2.4) : 0}
      />

      <ToolPod
        position={[0.75, 0.6, 0]}
        label="get_weather"
        sub={spin > 0.05 && spin < 1 ? 'running handler' : 'Python / TS'}
        w={2.1}
        h={0.95}
        spin={spin * 11}
        glow={spin > 0 && spin < 1 ? 0.55 : 0}
      />

      {spin > 0.1 && <Line points={[[1.85, 0.6, 0], [2.65, 0.6, 0]]} color="#3b82f6" lineWidth={3} />}
      {apiHit > 0.05 && apiHit < 0.95 && <Packet position={[lerp(1.85, 2.75, apiHit), 0.6, 0.25]} color="#3b82f6" />}

      <Card
        position={[3.45, 0.6, 0]}
        w={1.7}
        h={1.2}
        color={apiHit > 0.5 ? '#dbeafe' : '#f1f5f9'}
        border="#3b82f6"
        title="Weather API"
        sub={apiHit > 0.5 ? '200 OK' : 'external'}
        textColor="#1e3a8a"
        titleSize={0.21}
        subSize={0.18}
        glow={apiHit > 0.4 && wrapResult < 0.7 ? 0.22 : 0}
      />

      <Card
        position={[lerp(3.2, 1.45, wrapResult), -1.02, 0.1]}
        w={2.95}
        h={0.96}
        color="#dcfce7"
        border="#16a34a"
        title='call_1 -> {rain_mm: 12}'
        sub="temp_c: 11"
        textColor="#14532d"
        titleSize={0.19}
        subSize={0.18}
        scale={wrapResult}
      />

      <Label position={[0, -1.9, 0]} size={0.2} color="#475569">
        Your code looks up the matching function, calls the API, and captures the output
      </Label>
    </group>
  );
}

/* ---------- 4. Send the result back; the model answers ---------- */
function ResultBackScene() {
  const t = useSceneTime();
  const snapBack = ease(seg(t, 0.4, 2.3));
  const enterLlm = ease(seg(t, 2.5, 4.3));
  const answer = ease(seg(t, 4.5, 6.3));
  const resultPos = lerp3([2.6, -1.05, 0.28], [-3.0, 0.85, 0.1], snapBack);

  return (
    <group>
      <Label position={[-3.0, 1.65, 0]} size={0.21} color="#3730a3">Messages sent back</Label>

      <Card position={[-3.0, -0.85, 0]} w={2.45} h={0.65} color="#dbeafe" border="#60a5fa" title="user: Rain in Seattle?" titleSize={0.18} textColor="#1e3a8a" />
      <Card position={[-3.0, 0.0, 0]} w={2.45} h={0.65} color="#fef3c7" border="#f59e0b" title="call_1: get_weather" titleSize={0.18} textColor="#92400e" />
      <Card
        position={resultPos}
        w={2.45}
        h={0.68}
        color="#dcfce7"
        border="#16a34a"
        title="result(call_1): 12 mm"
        titleSize={0.18}
        textColor="#14532d"
      />

      {snapBack > 0.7 && (
        <Line points={[[-4.25, 0.0, 0.2], [-4.25, 0.85, 0.2]]} color="#16a34a" lineWidth={3.5} />
      )}

      {enterLlm > 0.05 && enterLlm < 0.95 && (
        <Packet position={[lerp(-1.7, -0.65, enterLlm), 0.15, 0.35]} color="#16a34a" />
      )}
      {enterLlm > 0.1 && (
        <Line points={[[-1.7, 0.15, 0], [lerp(-1.7, -0.65, enterLlm), 0.15, 0]]} color="#16a34a" lineWidth={3} />
      )}

      <ModelCore
        position={[0.35, 0.15, 0]}
        label="LLM"
        sub="reads result"
        w={1.9}
        h={1.25}
        glow={Math.sin(seg(t, 3.6, 5.2) * Math.PI)}
      />

      {answer > 0.05 && (
        <Line points={[[1.35, 0.15, 0], [lerp(1.35, 2.05, answer), 0.15, 0]]} color="#16a34a" lineWidth={3} />
      )}

      <Card
        position={[3.15, 0.15, 0]}
        w={2.35}
        h={1.3}
        color="#dcfce7"
        border="#16a34a"
        title="Pack a raincoat!"
        sub="12 mm rain tomorrow"
        textColor="#14532d"
        titleSize={0.21}
        subSize={0.18}
        scale={answer}
        glow={answer * 0.2}
      />
      {answer > 0.6 && <CheckMark position={[4.15, 0.92, 0.3]} scale={answer * 0.85} />}

      <Label position={[0, -1.85, 0]} size={0.2} color="#475569">
        Matching call_1 links the tool result back so the model writes a grounded reply
      </Label>
    </group>
  );
}

/* ---------- 5. Parallel tool calls (INTERACTIVE) ---------- */
const PARALLEL_TOOLS = [
  { name: 'weather(Seattle)', y: 1.15, color: '#60a5fa' },
  { name: 'weather(Portland)', y: 0.25, color: '#34d399' },
  { name: 'calendar(9am)', y: -0.65, color: '#fbbf24' },
];

function ParallelCallsScene({ parallel }: { parallel: boolean }) {
  const t = useSceneTime();
  const totalTime = parallel ? 1.2 : 3.6;

  return (
    <group>
      <ModelCore position={[-3.1, 0.25, 0]} label="LLM" sub="3 tool calls" w={1.9} h={1.35} glow={0.2} />

      {PARALLEL_TOOLS.map((tool, idx) => {
        const start = parallel ? 0.5 : 0.4 + idx * 1.65;
        const out = ease(seg(t, start, start + 0.7));
        const run = seg(t, start + 0.7, start + 1.15);
        const back = ease(seg(t, start + 1.15, start + 1.6));
        const active = out > 0 && back < 1;

        return (
          <group key={tool.name}>
            <Line points={[[-2.1, 0.25 + (1 - idx) * 0.35, 0], [1.75, tool.y, 0]]} color="#cbd5e1" lineWidth={2.5} />

            {out > 0.02 && run < 0.05 && (
              <Packet position={[lerp(-2.0, 1.75, out), lerp(0.25, tool.y, out), 0.3]} color={tool.color} />
            )}

            <ToolPod
              position={[2.9, tool.y, 0]}
              label={tool.name}
              sub={back > 0.8 ? 'returned' : active ? 'running...' : 'idle'}
              color={back > 0.8 ? '#dcfce7' : '#ffffff'}
              border={tool.color}
              textColor={INK}
              w={2.5}
              h={0.76}
              spin={run > 0 && run < 1 ? t * 10 : 0}
              glow={run > 0 && run < 1 ? 0.5 : 0}
            />

            {back > 0.02 && back < 0.98 && (
              <Packet position={[lerp(1.75, -2.0, back), lerp(tool.y, 0.25, back), 0.3]} color="#16a34a" />
            )}
          </group>
        );
      })}

      <MeterBar
        position={[0, -1.72, 0]}
        w={6.4}
        h={0.26}
        fill={parallel ? Math.min(0.35, seg(t, 0.4, 2.2) * 0.35) : Math.min(1, seg(t, 0.4, 5.4))}
        color={parallel ? '#22c55e' : '#f59e0b'}
        label={
          parallel
            ? `Parallel: 3 calls at once -> 1 round (~${totalTime}s illustrative)`
            : `Sequential: 1 by 1 -> 3 rounds (~${totalTime}s illustrative)`
        }
        labelColor={parallel ? '#15803d' : '#92400e'}
        labelSize={0.2}
      />
    </group>
  );
}

export function ParallelCallsMovie() {
  const [parallel, setParallel] = useState(true);

  return (
    <Movie3D
      duration={6.2}
      loop
      camera={[0, 1, 10]}
      caption={() =>
        parallel
          ? 'Parallel: model emits 3 calls in one message and all 3 run together'
          : 'Sequential: waiting for each call in order multiplies total wait time'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Execution mode">
            <button type="button" aria-pressed={parallel} onClick={() => setParallel(true)}>
              Parallel (1 round)
            </button>
            <button type="button" aria-pressed={!parallel} onClick={() => setParallel(false)}>
              Sequential (3 rounds)
            </button>
          </div>
          <p className="m3d-controls__note">
            Independent lookups like two cities and your calendar can run at the same time; each call keeps its own id.
          </p>
        </>
      }
    >
      <ParallelCallsScene parallel={parallel} />
    </Movie3D>
  );
}

/* ---------- 6. When a tool call goes wrong (INTERACTIVE) ---------- */
function ToolErrorsScene({ mode }: { mode: 'bad_args' | 'timeout' }) {
  const t = useSceneTime();
  const isBadArgs = mode === 'bad_args';

  // Bad args: try 1 rejected at schema check (0.4..2.4), retry fixed (3.0..5.8)
  const badFly = ease(seg(t, 0.4, 1.8));
  const badReject = ease(seg(t, 1.8, 3.0));
  const fixFly = ease(seg(t, 3.4, 5.6));

  // Timeout: valid passes schema (0.4..2.0), API errors (2.0..3.6), error returns (3.6..5.2), honest reply (5.2..6.6)
  const okFly = ease(seg(t, 0.4, 2.2));
  const errBack = ease(seg(t, 2.8, 4.6));
  const honest = ease(seg(t, 4.8, 6.4));

  return (
    <group>
      <ModelCore position={[-3.15, 0.5, 0]} label="LLM" sub={isBadArgs && fixFly > 0.1 ? 'fixes args' : 'calls tool'} w={1.85} h={1.25} />

      <Card
        position={[0.0, 0.5, 0]}
        w={2.05}
        h={1.15}
        color={isBadArgs && badReject > 0.2 && fixFly < 0.2 ? '#fee2e2' : '#eef2ff'}
        border={isBadArgs && badReject > 0.2 && fixFly < 0.2 ? '#ef4444' : '#6366f1'}
        title="Schema Check"
        sub={isBadArgs ? 'city required' : 'valid args'}
        textColor={INK}
        titleSize={0.2}
        subSize={0.18}
      />

      <ToolPod
        position={[3.15, 0.5, 0]}
        label="Weather API"
        sub={!isBadArgs && okFly > 0.7 ? '504 timeout' : isBadArgs && fixFly > 0.8 ? '200 OK' : 'service'}
        color={!isBadArgs && okFly > 0.7 ? '#fee2e2' : isBadArgs && fixFly > 0.8 ? '#dcfce7' : '#ffffff'}
        border={!isBadArgs && okFly > 0.7 ? '#ef4444' : isBadArgs && fixFly > 0.8 ? '#16a34a' : '#94a3b8'}
        textColor={INK}
        w={2.15}
        h={0.98}
      />

      <Line points={[[-2.15, 0.5, 0], [-1.08, 0.5, 0]]} color="#94a3b8" lineWidth={2.5} />
      <Line points={[[1.08, 0.5, 0], [2.05, 0.5, 0]]} color="#94a3b8" lineWidth={2.5} />

      {isBadArgs ? (
        <group>
          {badFly > 0.05 && fixFly < 0.1 && (
            <Card
              position={[lerp(-2.0, -0.1, badFly), 1.48, 0.2]}
              w={2.1}
              h={0.58}
              color="#fee2e2"
              border="#ef4444"
              title='city: "" (invalid)'
              textColor="#991b1b"
              titleSize={0.18}
            />
          )}
          {badReject > 0.1 && fixFly < 0.3 && <CrossMark position={[0, 1.05, 0.35]} scale={0.75 * badReject} />}
          {fixFly > 0.05 && (
            <Card
              position={[lerp(-2.0, 2.7, fixFly), -0.38, 0.25]}
              w={2.2}
              h={0.58}
              color="#dcfce7"
              border="#16a34a"
              title='retry: city="Seattle"'
              textColor="#14532d"
              titleSize={0.18}
            />
          )}
          {fixFly > 0.85 && <CheckMark position={[3.95, 1.15, 0.35]} scale={0.85} />}
          <Card
            position={[0, -1.32, 0]}
            w={5.8}
            h={0.75}
            color="#fef3c7"
            border="#f59e0b"
            title="Validation error goes back to the model so it can self-correct"
            textColor="#92400e"
            titleSize={0.19}
          />
        </group>
      ) : (
        <group>
          {okFly > 0.05 && errBack < 0.2 && (
            <Packet position={[lerp(-2.1, 2.2, okFly), 0.5, 0.3]} color="#3b82f6" />
          )}
          {okFly > 0.7 && <CrossMark position={[3.15, 1.25, 0.35]} scale={0.85} />}
          {errBack > 0.05 && errBack < 0.95 && (
            <Packet position={[lerp(2.1, -2.1, errBack), -0.1, 0.3]} color="#ef4444" />
          )}
          <Card
            position={[0, -1.25, 0]}
            w={5.6}
            h={0.95}
            color="#f0fdf4"
            border="#16a34a"
            title='Model tells Leo: "Weather service is down right now."'
            sub="Honest error reply instead of guessing"
            textColor="#14532d"
            titleSize={0.19}
            subSize={0.18}
            scale={honest}
          />
        </group>
      )}
    </group>
  );
}

export function ToolErrorsMovie() {
  const [mode, setMode] = useState<'bad_args' | 'timeout'>('bad_args');

  return (
    <Movie3D
      duration={7.2}
      loop
      camera={[0, 1, 10]}
      caption={() =>
        mode === 'bad_args'
          ? 'Schema rejection returns an error string so the model fixes its own arguments'
          : 'When an API fails, returning the error lets the model report the failure honestly'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Failure scenario">
            <button type="button" aria-pressed={mode === 'bad_args'} onClick={() => setMode('bad_args')}>
              Bad arguments
            </button>
            <button type="button" aria-pressed={mode === 'timeout'} onClick={() => setMode('timeout')}>
              API timeout
            </button>
          </div>
          <p className="m3d-controls__note">
            Never crash silently on tool errors: return a short error message inside the tool result so the model can recover.
          </p>
        </>
      }
    >
      <ToolErrorsScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 7. Read tools vs. act tools (INTERACTIVE) ---------- */
interface SafetyTool {
  id: string;
  label: string;
  kind: 'read' | 'act';
  detail: string;
}

const SAFETY_TOOLS: SafetyTool[] = [
  { id: 'weather', label: 'get_weather', kind: 'read', detail: 'read only · safe' },
  { id: 'trains', label: 'find_trains', kind: 'read', detail: 'read only · safe' },
  { id: 'book', label: 'book_ticket ($180)', kind: 'act', detail: 'charges money' },
  { id: 'email', label: 'send_email', kind: 'act', detail: 'emails customer' },
];

function ReadVsActScene({
  tool,
  decision,
}: {
  tool: SafetyTool;
  decision: 'pending' | 'approved' | 'denied';
}) {
  const t = useSceneTime();
  const approach = ease(seg(t, 0.3, 2.0));
  const pass = ease(seg(t, 2.2, 4.4));
  const isRead = tool.kind === 'read';
  const canPass = isRead || decision === 'approved';
  const isDenied = !isRead && decision === 'denied';
  const isWaiting = !isRead && decision === 'pending';

  const cardX = canPass
    ? lerp(-2.9, 2.95, ease(seg(t, 0.3, 4.4)))
    : isDenied
      ? lerp(-1.1, -2.5, ease(seg(t, 2.2, 4.0)))
      : lerp(-2.9, -1.15, approach);

  return (
    <group>
      <Line points={[[-3.3, 0.35, -0.2], [3.3, 0.35, -0.2]]} color="#cbd5e1" lineWidth={4} />

      <ModelCore position={[-3.2, 0.35, 0]} label="LLM" sub="requests tool" w={1.75} h={1.2} />

      {/* Central Policy Gate */}
      <group position={[0, 0.35, 0]}>
        <RoundedBox args={[2.1, 1.5, 0.25]} radius={0.1}>
          <meshStandardMaterial
            color={canPass ? '#dcfce7' : isDenied ? '#fee2e2' : '#fef3c7'}
            emissive={isWaiting ? '#f59e0b' : canPass ? '#22c55e' : '#ef4444'}
            emissiveIntensity={isWaiting ? 0.15 + 0.15 * Math.sin(t * 5) : 0.12}
          />
        </RoundedBox>
        <Text font={FONT} position={[0, 0.25, 0.15]} fontSize={0.21} color={INK} anchorX="center">
          {isRead ? 'Read Gate' : 'Approval Gate'}
        </Text>
        <Text font={FONT} position={[0, -0.2, 0.15]} fontSize={0.18} color={canPass ? '#15803d' : isDenied ? '#991b1b' : '#92400e'} anchorX="center">
          {isRead ? 'auto-run' : decision === 'approved' ? 'approved' : decision === 'denied' ? 'blocked' : 'ask human'}
        </Text>
      </group>

      <ToolPod
        position={[3.15, 0.35, 0]}
        label="Runtime"
        sub={canPass && pass > 0.6 ? 'executed' : isDenied ? 'stopped' : 'standing by'}
        color={canPass && pass > 0.6 ? '#dcfce7' : '#ffffff'}
        border={canPass && pass > 0.6 ? '#16a34a' : '#94a3b8'}
        textColor={INK}
        w={2.0}
        h={1.0}
        spin={canPass && pass > 0.2 && pass < 0.95 ? t * 10 : 0}
      />

      {/* Moving tool card */}
      <Card
        position={[cardX, 1.42, 0.25]}
        w={2.25}
        h={0.78}
        color={isRead ? '#dbeafe' : '#fef3c7'}
        border={isRead ? '#3b82f6' : '#f59e0b'}
        title={tool.label}
        sub={tool.detail}
        textColor={INK}
        titleSize={0.18}
        subSize={0.18}
      />

      {canPass && pass > 0.7 && <CheckMark position={[3.95, 1.15, 0.35]} scale={0.85} />}
      {isDenied && <CrossMark position={[0, 1.35, 0.35]} scale={0.85} />}

      <Label position={[0, -1.45, 0]} size={0.21} color={isRead ? '#15803d' : isDenied ? '#b91c1c' : '#92400e'}>
        {isRead
          ? 'Read tools only inspect data — safe to run automatically'
          : isWaiting
            ? 'Act tools change the real world — pause until the user approves'
            : decision === 'approved'
              ? 'User confirmed — action proceeds'
              : 'User denied — action blocked before it can run'}
      </Label>
    </group>
  );
}

export function ReadVsActMovie() {
  const [toolId, setToolId] = useState('book');
  const [decision, setDecision] = useState<'pending' | 'approved' | 'denied'>('pending');
  const tool = SAFETY_TOOLS.find((s) => s.id === toolId) ?? SAFETY_TOOLS[0];

  return (
    <Movie3D
      duration={6}
      loop
      camera={[0, 1, 10]}
      caption={() =>
        tool.kind === 'read'
          ? `${tool.label} is a read tool: runs right away with no prompt`
          : decision === 'pending'
            ? `${tool.label} is an act tool: paused at the confirmation gate`
            : decision === 'approved'
              ? `${tool.label} approved: executes cleanly`
              : `${tool.label} denied: blocked safely before running`
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Pick a tool">
            {SAFETY_TOOLS.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={toolId === s.id}
                onClick={() => {
                  setToolId(s.id);
                  setDecision('pending');
                }}
              >
                {s.label} ({s.kind})
              </button>
            ))}
          </div>
          {tool.kind === 'act' && (
            <div className="lsn-row" style={{ marginTop: 0 }}>
              <button type="button" className="lsn-btn" onClick={() => setDecision('approved')}>
                Approve action
              </button>
              <button type="button" className="lsn-btn lsn-btn--ghost" onClick={() => setDecision('denied')}>
                Deny
              </button>
            </div>
          )}
        </>
      }
    >
      <ReadVsActScene tool={tool} decision={decision} />
    </Movie3D>
  );
}

/* ---------- 8. The tool-calling handshake ---------- */
const HANDSHAKE_COLS = [
  { x: -3.3, label: 'User', color: '#3b82f6' },
  { x: -1.1, label: 'Your App', color: '#6366f1' },
  { x: 1.1, label: 'LLM', color: '#8b5cf6' },
  { x: 3.3, label: 'Tool / API', color: '#f59e0b' },
];

const HANDSHAKE_STEPS: { from: number; to: number; y: number; text: string; color: string }[] = [
  { from: 0, to: 1, y: 1.15, text: 'Rain in Seattle?', color: '#3b82f6' },
  { from: 1, to: 2, y: 0.58, text: 'prompt + schemas', color: '#6366f1' },
  { from: 2, to: 1, y: 0.0, text: 'call_1: get_weather', color: '#f59e0b' },
  { from: 1, to: 3, y: -0.58, text: 'run -> {12 mm}', color: '#d97706' },
  { from: 1, to: 2, y: -1.15, text: 'result(call_1)', color: '#16a34a' },
  { from: 2, to: 0, y: -1.7, text: 'Pack a raincoat!', color: '#15803d' },
];

function HandshakeScene() {
  const t = useSceneTime();

  return (
    <group>
      {HANDSHAKE_COLS.map((c) => (
        <group key={c.label} position={[c.x, 0, 0]}>
          <Card position={[0, 1.78, 0]} w={1.75} h={0.54} color="#ffffff" border={c.color} title={c.label} titleSize={0.2} textColor={INK} />
          <Line points={[[0, 1.45, -0.1], [0, -1.85, -0.1]]} color="#cbd5e1" lineWidth={2} dashed dashScale={6} />
        </group>
      ))}

      {HANDSHAKE_STEPS.map((st, k) => {
        const start = 0.2 + k * 1.28;
        const p = ease(seg(t, start, start + 1.15));
        if (p <= 0.02) return null;
        const x1 = HANDSHAKE_COLS[st.from].x;
        const x2 = HANDSHAKE_COLS[st.to].x;
        const curX = lerp(x1, x2, p);
        const angle = x2 > x1 ? 0 : Math.PI;
        return (
          <group key={st.text}>
            <Line points={[[x1, st.y, 0], [curX, st.y, 0]]} color={st.color} lineWidth={3} />
            <ArrowHead position={[curX, st.y, 0]} angle={angle} color={st.color} scale={0.68} />
            {p > 0.1 && p < 0.95 && <Packet position={[curX, st.y, 0.2]} color={st.color} radius={0.12} />}
            <Label position={[(x1 + x2) / 2, st.y + 0.22, 0.2]} size={0.18} color={st.color}>
              {st.text}
            </Label>
          </group>
        );
      })}
    </group>
  );
}

/* ---------- exported movies ---------- */
export const DescribeToolsMovie = () => (
  <Movie3D
    duration={7}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.8
        ? 'Your app writes a JSON menu describing each tool'
        : 'Those descriptions travel inside the prompt — model weights never change'
    }
  >
    <DescribeToolsScene />
  </Movie3D>
);

export const ToolCallOutputMovie = () => (
  <Movie3D
    duration={6.5}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.8
        ? 'Prompt and tool schemas enter the LLM'
        : 'The model replies with a structured JSON call: name + arguments'
    }
  >
    <ToolCallOutputScene />
  </Movie3D>
);

export const RuntimeRunsToolMovie = () => (
  <Movie3D
    duration={6.8}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.2
        ? 'The call crosses from the model into your application code'
        : t < 4.4
          ? 'Your handler runs the Weather API and reads the live response'
          : 'Your code wraps the output under call_1'
    }
  >
    <RuntimeRunsToolScene />
  </Movie3D>
);

export const ResultBackMovie = () => (
  <Movie3D
    duration={7}
    camera={[0, 1, 10]}
    caption={(t) =>
      t < 2.4
        ? 'The tool result joins the message history with matching call_1'
        : t < 4.5
          ? 'The model reads the forecast inside its prompt'
          : 'Now the model writes a final answer for Leo'
    }
  >
    <ResultBackScene />
  </Movie3D>
);

export const HandshakeMovie = () => (
  <Movie3D
    duration={8.5}
    loop
    camera={[0, 1, 10]}
    caption={(t) => {
      const idx = Math.min(5, Math.floor((t / 8.2) * 6));
      return [
        '1. Leo sends a question to your app',
        '2. App sends question + tool schemas to the LLM',
        '3. LLM replies with call_1: get_weather',
        '4. Your app runs the API and gets {12 mm}',
        '5. App returns result(call_1) to the LLM',
        '6. LLM delivers the final grounded reply',
      ][idx];
    }}
  >
    <HandshakeScene />
  </Movie3D>
);
