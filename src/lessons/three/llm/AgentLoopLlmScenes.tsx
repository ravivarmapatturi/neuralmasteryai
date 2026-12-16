/**
 * The agent loop on one world: a trip planner fitting 3 nights under $900 without buying anything.
 * The run is simulated turn by turn; totals, budget checks, token growth and limits are computed here.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

/* ---------- the simulated run ---------- */
export const BUDGET = 900;
export const NIGHTS = 3;
export const PRICES = { flight: 540, transfer: 48, hotelA: 120, hotelB: 105, pass: 36 };
interface Choice { flight: number; hotel: number; ground: number; hotelName: string; groundName: string }
export const totalOf = (c: Choice) => c.flight + c.hotel + c.ground;
export interface Turn { call: number; action: string; obs: string; choice: Choice | null; done?: boolean }
export const TURNS: Turn[] = (() => {
  const t: Turn[] = [];
  const c1: Choice = { flight: PRICES.flight, hotel: 0, ground: PRICES.transfer, hotelName: '-', groundName: 'transfer' };
  t.push({ call: 1, action: 'search_trip(dest, dates)', obs: `flight $${PRICES.flight}, transfer $${PRICES.transfer}`, choice: c1 });
  const c2: Choice = { ...c1, hotel: NIGHTS * PRICES.hotelA, hotelName: 'Hotel A' };
  t.push({ call: 2, action: 'check_hotel("Hotel A")', obs: `$${PRICES.hotelA} / night × ${NIGHTS} = $${NIGHTS * PRICES.hotelA}`, choice: c2 });
  const c3: Choice = { ...c2, hotel: NIGHTS * PRICES.hotelB, hotelName: 'Hotel B' };
  t.push({ call: 3, action: 'check_hotel("Hotel B")', obs: `$${PRICES.hotelB} / night × ${NIGHTS} = $${NIGHTS * PRICES.hotelB}`, choice: c3 });
  const c4: Choice = { ...c3, ground: PRICES.pass, groundName: 'transit pass' };
  t.push({ call: 4, action: 'compare_ground()', obs: `transit pass $${PRICES.pass}`, choice: c4 });
  t.push({ call: 5, action: 'FINAL ANSWER', obs: 'itinerary, no purchase', choice: c4, done: true });
  return t;
})();
export const totals = TURNS.map((t) => (t.choice ? totalOf(t.choice) : 0));
export const C0 = 1000;
export const ADD = 200;
export const inputTokens = (k: number, c0 = C0, a = ADD) => Array.from({ length: k }, (_, i) => c0 + i * a);
export const sumTokens = (k: number, c0 = C0, a = ADD) => k * c0 + ((k * (k - 1)) / 2) * a;

export const C = { model: '#6366f1', harness: '#0ea5e9', tool: '#f59e0b', ok: '#16a34a', bad: '#dc2626', ink: '#0f172a', soft: '#475569' };

export function Box({ pos, w, h, color, title, sub, dim = false, glow = false }: { pos: Vec3; w: number; h: number; color: string; title: string; sub?: string; dim?: boolean; glow?: boolean }) {
  return (
    <group position={pos}>
      <RoundedBox args={[w, h, 0.2]} radius={0.08}><meshPhysicalMaterial color={dim ? '#f1f5f9' : '#ffffff'} clearcoat={0.5} /></RoundedBox>
      <mesh position={[0, 0, -0.03]}><boxGeometry args={[w + 0.07, h + 0.07, 0.12]} /><meshStandardMaterial color={dim ? '#cbd5e1' : color} /></mesh>
      {glow && <mesh position={[0, 0, -0.06]}><boxGeometry args={[w + 0.24, h + 0.24, 0.08]} /><meshStandardMaterial color={color} transparent opacity={0.3} /></mesh>}
      <Label position={[0, sub ? h / 2 - 0.22 : 0, 0.12]} size={0.15} color={dim ? '#94a3b8' : C.ink}>{title}</Label>
      {sub && <Label position={[0, h >= 0.8 ? h / 2 - 0.62 : -0.08, 0.12]} size={0.12} color={dim ? '#94a3b8' : C.soft} maxWidth={w - 0.2}>{sub}</Label>}
    </group>
  );
}
export function Packet({ path, p, color, text }: { path: Vec3[]; p: number; color: string; text?: string }) {
  if (p <= 0 || p >= 1) return null;
  const n = path.length - 1, k = Math.min(n - 1, Math.floor(p * n)), f = p * n - k;
  const a = path[k], b = path[k + 1];
  const pos: Vec3 = [lerp(a[0], b[0], f), lerp(a[1], b[1], f), 0.4];
  return (
    <group position={pos}>
      <mesh><sphereGeometry args={[0.15, 20, 20]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} /></mesh>
      {text && <Label position={[0, 0.32, 0]} size={0.12} color={color}>{text}</Label>}
    </group>
  );
}

/* ---------- 1. one answer vs a loop ---------- */
function SingleVsLoopScene({ loop }: { loop: boolean }) {
  const t = useSceneTime();
  const user: Vec3 = [-3.7, 0.3, 0], model: Vec3 = [0, 0.3, 0];
  const stations: { pos: Vec3; name: string; col: string }[] = [
    { pos: [0, 1.75, 0], name: 'decide (model)', col: C.model }, { pos: [3.1, 0.3, 0], name: 'act (tool)', col: C.tool }, { pos: [0, -1.15, 0], name: 'observe (result)', col: C.harness },
  ];
  return (
    <group>
      <Box pos={user} w={2} h={1.1} color="#64748b" title="traveler" sub="3 nights under $900, do not buy" />
      {!loop ? (
        <>
          <Box pos={model} w={1.6} h={0.8} color={C.model} title="LLM" />
          <Line points={[[-2.7, 0.45, 0], [-0.8, 0.45, 0]]} color={C.soft} lineWidth={2} />
          <Packet path={[[-2.7, 0.45, 0], [-0.8, 0.45, 0]]} p={seg(t, 0.2, 1)} color={C.model} />
          {t > 1.2 && <Box pos={[2.9, 0.3, 0]} w={2.6} h={0.9} color={C.bad} title="one reply, then stop" sub='"Hotel A looks nice" (a guess)' />}
        </>
      ) : (
        <>
          {stations.map((s, i) => <Box key={i} pos={s.pos} w={2.1} h={0.62} color={s.col} title={s.name} />)}
          {[0, 1, 2].map((i) => {
            const a = stations[i].pos, b = stations[(i + 1) % 3].pos;
            return <Line key={i} points={[a, [(a[0] + b[0]) / 2 + (i === 2 ? -1.3 : 0.6), (a[1] + b[1]) / 2, 0], b]} color="#94a3b8" lineWidth={2} />;
          })}
          <Packet path={[...stations.map((s) => s.pos), stations[0].pos]} p={(t / 2.4) % 1} color={C.ok} text="state" />
          <Line points={[[-2.7, 0.45, 0], [-1.05, 1.6, 0]]} color={C.soft} lineWidth={2} />
          <Label position={[0, -2.05, 0]} size={0.15} color={C.ink}>repeat until the goal is met or a limit is hit</Label>
        </>
      )}
    </group>
  );
}
export function SingleVsLoopMovie() {
  const [loop, setLoop] = useState(true);
  return (
    <Movie3D key={String(loop)} duration={loop ? 7.2 : 2} loop={loop} camera={[0, 0.1, 9.6]} caption={() => (loop ? 'Agent: decide → act → observe, repeat' : 'One call answers from what it has')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Mode">
          <button type="button" aria-pressed={!loop} onClick={() => setLoop(false)}>single answer</button>
          <button type="button" aria-pressed={loop} onClick={() => setLoop(true)}>agent loop</button>
        </div>
      }>
      <SingleVsLoopScene loop={loop} />
    </Movie3D>
  );
}

/* ---------- 2. the harness drives ---------- */
function HarnessScene() {
  const t = useSceneTime();
  const model: Vec3 = [-3, 0.4, 0], harness: Vec3 = [0, 0.4, 0], tool: Vec3 = [3.2, 0.4, 0];
  const path: Vec3[] = [model, harness, tool, harness, model];
  const p = seg(t, 0.3, 6.3);
  const leg = Math.min(3, Math.floor(p * 4));
  const notes = ['model proposes: search_trip(...)', 'harness checks it is allowed, then runs it', 'tool returns: flight $540, transfer $48', 'harness appends the result to the context'];
  return (
    <group>
      <Box pos={model} w={1.9} h={0.9} color={C.model} title="LLM" sub="only writes text" glow={leg === 0} />
      <Box pos={harness} w={2.3} h={1.3} color={C.harness} title="harness (your code)" sub="runs tools, keeps state, enforces limits" glow={leg === 1 || leg === 3} />
      <Box pos={tool} w={1.9} h={0.9} color={C.tool} title="trip search tool" sub="a real API" glow={leg === 2} />
      <Line points={[[-2.05, 0.4, 0], [-1.15, 0.4, 0]]} color="#94a3b8" lineWidth={2} />
      <Line points={[[1.15, 0.4, 0], [2.25, 0.4, 0]]} color="#94a3b8" lineWidth={2} />
      <Packet path={path} p={p} color={leg < 2 ? C.model : C.tool} />
      <Label position={[0, -1.0, 0]} size={0.16} color={C.ink}>{t < 0.3 ? 'one turn' : notes[leg]}</Label>
      <mesh position={[0, -1.6, 0]}><boxGeometry args={[2.6, 0.08, 0.3]} /><meshStandardMaterial color={C.bad} /></mesh>
      <Label position={[0, -1.9, 0]} size={0.13} color={C.bad}>the harness also owns the off switch: max calls, time, cost</Label>
    </group>
  );
}
export const HarnessMovie = () => (
  <Movie3D duration={6.8} camera={[0, 0.1, 9.6]} caption={(t) => (t < 3.5 ? 'The model proposes; it never runs it' : 'The harness runs it, feeds back the result')}>
    <HarnessScene />
  </Movie3D>
);

/* ---------- 3. state = what the next call can see ---------- */
function StateScene({ append }: { append: boolean }) {
  const t = useSceneTime();
  const go = ease(seg(t, 0.6, 2.2));
  const cards = [`user: ${NIGHTS} nights under $${BUDGET}`, ...(append ? [`tool: flight $${PRICES.flight}, transfer $${PRICES.transfer}`] : [])];
  return (
    <group>
      <Label position={[-2.6, 2.0, 0]} size={0.15} color={C.harness}>context sent on call 2</Label>
      <mesh position={[-2.6, 0.55, -0.15]}><boxGeometry args={[4.2, 2.4, 0.1]} /><meshStandardMaterial color="#e0f2fe" /></mesh>
      {cards.map((c, i) => <Box key={i} pos={[-2.6, 1.25 - i * 0.75, 0]} w={3.8} h={0.55} color={i ? C.tool : '#64748b'} title={c} />)}
      {!append && <Box pos={[-2.6, -1.6, 0]} w={3.8} h={0.55} color="#cbd5e1" title="flight result: dropped by the harness" dim />}
      <Line points={[[-0.4, 0.55, 0], [lerp(-0.4, 1.6, go), 0.55, 0]]} color={C.harness} lineWidth={3} />
      <Box pos={[2.8, 0.55, 0]} w={2.2} h={1.1} color={C.model} title="LLM, call 2" sub="sees ONLY this context" />
      {go > 0.9 && (
        <Label position={[2.8, -0.55, 0]} size={0.15} color={append ? C.ok : C.bad}>
          {append ? `can add up: $${PRICES.flight} + hotel + $${PRICES.transfer}` : 'flight price? unknown: may search again or guess'}
        </Label>
      )}
    </group>
  );
}
export function StateMovie() {
  const [append, setAppend] = useState(true);
  return (
    <Movie3D key={String(append)} duration={2.6} camera={[0, 0.1, 9.6]} caption={() => 'Stateless: it sees only what is sent'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Append">
          <button type="button" aria-pressed={append} onClick={() => setAppend(true)}>append the flight result</button>
          <button type="button" aria-pressed={!append} onClick={() => setAppend(false)}>forget it</button>
        </div>
      }>
      <StateScene append={append} />
    </Movie3D>
  );
}

/* ---------- 4–8. the trip run, turn by turn ---------- */
function TripScene({ upto }: { upto: number }) {
  const t = useSceneTime();
  const turn = TURNS[upto - 1];
  const tot = totals[upto - 1];
  const over = tot > BUDGET;
  const g = ease(seg(t, 0.2, 1.2));
  const sx = 7 / 1000;
  const parts = turn.choice ? [
    { k: 'flight', v: turn.choice.flight, col: '#60a5fa' }, { k: turn.choice.hotelName, v: turn.choice.hotel, col: '#a78bfa' }, { k: turn.choice.groundName, v: turn.choice.ground, col: '#34d399' },
  ].filter((p) => p.v > 0) : [];
  let x = -3.5;
  return (
    <group>
      {TURNS.map((tr, i) => (
        <Box key={i} pos={[-3.7 + i * 1.85, 1.75, 0]} w={1.75} h={0.82} color={tr.done ? C.ok : C.model} title={`call ${tr.call}`} sub={tr.action.replace('(dest, dates)', '').replace('("Hotel ', ' ').replace('")', '').replace('()', '').replace('FINAL ANSWER', 'final answer')} dim={i >= upto} glow={i === upto - 1} />
      ))}
      <Label position={[0, 0.95, 0]} size={0.15} color={C.tool}>{`observation: ${turn.obs}`}</Label>
      <Label position={[-4.7, 0.2, 0]} size={0.14} color={C.soft} anchorX="left">running total</Label>
      {parts.map((p, i) => {
        const w = p.v * sx * g;
        const cx = x + w / 2; x += w;
        return (
          <group key={i}>
            <mesh position={[cx, -0.35, 0]}><boxGeometry args={[Math.max(0.01, w), 0.55, 0.4]} /><meshStandardMaterial color={p.col} /></mesh>
            {g > 0.9 && <Label position={[cx, w < 1 ? -0.82 : -0.35, 0.3]} size={0.12} color={C.ink}>{`${p.k} $${p.v}`}</Label>}
          </group>
        );
      })}
      <mesh position={[-3.5 + BUDGET * sx, -0.35, 0.1]}><boxGeometry args={[0.05, 1.1, 0.5]} /><meshStandardMaterial color={C.bad} /></mesh>
      <Label position={[-3.5 + BUDGET * sx, 0.35, 0]} size={0.13} color={C.bad}>{`budget $${BUDGET}`}</Label>
      <Label position={[0, -1.42, 0]} size={0.2} color={over ? C.bad : C.ok}>
        {`total $${tot} → ${over ? `$${tot - BUDGET} over budget` : `$${BUDGET - tot} under budget`}`}
      </Label>
      <Label position={[0, -1.92, 0]} size={0.15} color={C.soft}>
        {turn.done ? 'stop condition met: under budget, 3 nights, nothing bought → final answer' : over ? 'the model reads this and changes ONE thing on the next call' : upto === 1 ? 'no hotel yet: keep going' : 'fits: ready to finish'}
      </Label>
      <Label position={[0, -2.32, 0]} size={0.13} color={C.soft}>{`context now holds ${upto} observation${upto > 1 ? 's' : ''}`}</Label>
    </group>
  );
}
export function TripMovie({ upto: start }: { upto: number }) {
  const [k, setK] = useState(start);
  return (
    <Movie3D key={k} duration={1.6} camera={[0, 0.1, 9.6]} caption={() => `Call ${k}: ${TURNS[k - 1].action}`}
      controls={<label className="m3d-range">Turn <b>{k}</b><input type="range" min={1} max={TURNS.length} value={k} onChange={(e) => setK(Number(e.target.value))} /></label>}>
      <TripScene upto={k} />
    </Movie3D>
  );
}

/* ---------- 9. context grows every call ---------- */
function TokenScene({ k, a }: { k: number; a: number }) {
  const ins = inputTokens(k, C0, a);
  const mx = Math.max(...inputTokens(10, C0, 600));
  return (
    <group position={[0, -1.7, 0]}>
      {ins.map((v, i) => {
        const h = (v / mx) * 3.4;
        const base = (C0 / mx) * 3.4;
        const x = -4.2 + i * (8.4 / Math.max(k, 1)) + 0.4;
        const w = Math.min(0.7, 8.4 / k - 0.12);
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, base / 2, 0]}><boxGeometry args={[w, base, 0.5]} /><meshStandardMaterial color="#94a3b8" /></mesh>
            <mesh position={[0, base + (h - base) / 2, 0]}><boxGeometry args={[w, Math.max(0.001, h - base), 0.5]} /><meshStandardMaterial color="#f59e0b" /></mesh>
            <Label position={[0, h + 0.18, 0]} size={0.11} color={C.ink}>{v.toLocaleString()}</Label>
            <Label position={[0, -0.22, 0.3]} size={0.11} color={C.soft}>{`call ${i + 1}`}</Label>
          </group>
        );
      })}
      <Label position={[0, 4.05, 0]} size={0.16} color={C.ink}>{`total input = K × C₀ + K(K−1)/2 × A = ${k}×${C0} + ${(k * (k - 1)) / 2}×${a} = ${sumTokens(k, C0, a).toLocaleString()} tokens`}</Label>
      <Label position={[0, 3.65, 0]} size={0.13} color={C.soft}>grey = the starting prompt (resent every call) · orange = history added by earlier turns</Label>
    </group>
  );
}
export function TokenMovie() {
  const [k, setK] = useState(5);
  const [a, setA] = useState(ADD);
  return (
    <Movie3D duration={1} camera={[0, 0.1, 9.6]} caption={() => `${k} calls: cost grows with turns squared`}
      controls={
        <>
          <label className="m3d-range">Calls K <b>{k}</b><input type="range" min={1} max={10} value={k} onChange={(e) => setK(Number(e.target.value))} /></label>
          <label className="m3d-range">Tokens added per turn A <b>{a}</b><input type="range" min={50} max={600} step={50} value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
        </>
      }>
      <TokenScene k={k} a={a} />
    </Movie3D>
  );
}

/* ---------- 10. limits stop a stuck loop ---------- */
function LimitScene({ maxCalls }: { maxCalls: number }) {
  const t = useSceneTime();
  const STUCK = 12;
  const calls = Math.min(STUCK, Math.floor(seg(t, 0.3, 6) * STUCK) + 1);
  const stopped = calls > maxCalls;
  const shown = Math.min(calls, maxCalls);
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.15} color={C.soft}>hotel tool keeps returning "error: try again"; the model keeps retrying</Label>
      {Array.from({ length: STUCK }, (_, i) => (
        <Box key={i} pos={[-4.15 + (i % 6) * 1.66, 1.2 - Math.floor(i / 6) * 0.9, 0]} w={1.5} h={0.72} color={i < shown ? C.bad : '#cbd5e1'} title={`call ${i + 1}`} sub={i < shown ? 'error' : ''} dim={i >= shown} />
      ))}
      <mesh position={[-4.15 + ((maxCalls - 1) % 6) * 1.66 + 0.83, 1.2 - Math.floor((maxCalls - 1) / 6) * 0.9, 0.2]}><boxGeometry args={[0.08, 0.9, 0.3]} /><meshStandardMaterial color={C.ink} /></mesh>
      <Label position={[0, -0.75, 0]} size={0.18} color={stopped ? C.ok : C.bad}>{stopped ? `harness limit: ${maxCalls} calls reached → STOP` : `${shown} calls so far, no progress…`}</Label>
      {stopped && <Label position={[0, -1.3, 0]} size={0.15} color={C.ink}>return a labelled partial result: "flight $540 + transfer $48 found; hotels unavailable"</Label>}
      <Label position={[0, -1.85, 0]} size={0.13} color={C.soft}>a prompt saying "stop when done" is not a limit; the harness counter is</Label>
    </group>
  );
}
export function LimitMovie() {
  const [m, setM] = useState(6);
  return (
    <Movie3D key={m} duration={6.4} camera={[0, 0.1, 9.6]} caption={() => 'No progress + no limit = runs forever'}
      controls={<label className="m3d-range">Max calls <b>{m}</b><input type="range" min={2} max={11} value={m} onChange={(e) => setM(Number(e.target.value))} /></label>}>
      <LimitScene maxCalls={m} />
    </Movie3D>
  );
}

/* ---------- 11. finishing safely ---------- */
function SafeScene({ ask }: { ask: boolean }) {
  const t = useSceneTime();
  const p = ease(seg(t, 0.3, 1.8));
  const checks = [`total $${totals[4]} ≤ $${BUDGET}`, `${NIGHTS} nights`, 'nothing purchased'];
  return (
    <group>
      <Box pos={[-3.2, 0.9, 0]} w={2.4} h={0.9} color={C.model} title="model output" sub={ask ? 'book_trip(...)' : 'final itinerary'} />
      <Box pos={[0.4, 0.9, 0]} w={2.2} h={1.0} color={C.harness} title="harness check" sub={ask ? 'side effect! needs permission' : 'does it meet the goal?'} glow />
      <Line points={[[-2, 0.9, 0], [lerp(-2, -0.7, p), 0.9, 0]]} color="#94a3b8" lineWidth={3} />
      {ask ? (
        <>
          <Box pos={[3.5, 0.9, 0]} w={2.2} h={0.9} color={C.bad} title="BLOCKED" sub="user said: do not buy" />
          <Label position={[0, -0.6, 0]} size={0.16} color={C.bad}>actions with side effects (buy, send, delete) need explicit permission</Label>
          <Label position={[0, -1.1, 0]} size={0.14} color={C.soft}>a retried search is harmless; a retried purchase charges twice</Label>
        </>
      ) : (
        <>
          {checks.map((c, i) => <Label key={i} position={[3.0, 1.35 - i * 0.42, 0]} size={0.15} color={C.ok} anchorX="left">{`✓ ${c}`}</Label>)}
          <Label position={[0, -0.7, 0]} size={0.16} color={C.ok}>{`answer: flight $${PRICES.flight} + Hotel B $${NIGHTS * PRICES.hotelB} + pass $${PRICES.pass} = $${totals[4]}`}</Label>
          <Label position={[0, -1.2, 0]} size={0.14} color={C.soft}>a "final answer" is only a stop signal; the success checks are what make it correct</Label>
        </>
      )}
    </group>
  );
}
export function SafeMovie() {
  const [ask, setAsk] = useState(false);
  return (
    <Movie3D key={String(ask)} duration={2.2} camera={[0, 0.1, 9.6]} caption={() => (ask ? 'If the model tries to buy, the harness refuses' : 'Finish: verify the goal before returning')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Output">
          <button type="button" aria-pressed={!ask} onClick={() => setAsk(false)}>model returns itinerary</button>
          <button type="button" aria-pressed={ask} onClick={() => setAsk(true)}>model tries to book</button>
        </div>
      }>
      <SafeScene ask={ask} />
    </Movie3D>
  );
}
