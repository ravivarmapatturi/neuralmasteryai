import { QuadraticBezierLine, RoundedBox, Text } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
import { Block, Bubble, Label, ModelBox, Tray, TRAY } from './ContextScenes';

const INK = '#1f2937';

/** A database drum with a label. */
function Store({ position, label, color = '#bae6fd', glow = 0, children }: { position: [number, number, number]; label: string; color?: string; glow?: number; children?: React.ReactNode }) {
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.95, 0.95, 1.5, 40]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow * 0.5} />
      </mesh>
      {[0.75, 0.25, -0.25].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.95, 0.025, 8, 48]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
      ))}
      <Label position={[0, -1.15, 0]} size={0.22}>{label}</Label>
      {children}
    </group>
  );
}

/** A small card that can fly between two points. */
function Card({ from, to, p, text, color, w = 1.9, h = 0.5, size = 0.17, opacity = 1 }: { from: [number, number, number]; to: [number, number, number]; p: number; text: string; color: string; w?: number; h?: number; size?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const e = ease(p);
  const pos: [number, number, number] = [lerp(from[0], to[0], e), lerp(from[1], to[1], e) + Math.sin(e * Math.PI) * 0.6, lerp(from[2], to[2], e)];
  return (
    <group position={pos}>
      <RoundedBox args={[w, h, 0.12]} radius={0.06}>
        <meshStandardMaterial color={color} transparent opacity={opacity} />
      </RoundedBox>
      <Text font={FONT} position={[0, 0, 0.07]} fontSize={size} color={INK} anchorX="center" anchorY="middle" maxWidth={w - 0.15} textAlign="center" fillOpacity={opacity}>{text}</Text>
    </group>
  );
}

/* ================= Lesson A: types of agent memory ================= */

function ForgetA() {
  const t = useSceneTime();
  const a = seg(t, 0.3, 1.1), b = seg(t, 1.3, 2.1), c = seg(t, 3, 3.8), d = seg(t, 4.1, 4.9);
  return (
    <group>
      <Label position={[-3, 2.1, 0]} size={0.26} color="#475569">Monday</Label>
      <Label position={[3, 2.1, 0]} size={0.26} color="#475569">Tuesday</Label>
      <Bubble position={[-3, 1.25, 0]} text="I always want a window seat." w={3.4} opacity={a} />
      <ModelBox position={[-3, 0, 0]} label="agent" glow={b * (1 - b) * 4} />
      <Bubble position={[-3, -1.25, 0]} text="Noted: window seat!" color="#dcfce7" ink="#14532d" opacity={b} />
      <Bubble position={[3, 1.25, 0]} text="Book my flight to Pune." w={3.2} opacity={c} />
      <ModelBox position={[3, 0, 0]} label="agent" glow={d * (1 - d) * 4} />
      <Bubble position={[3, -1.25, 0]} text="Aisle or window?" color="#fee2e2" ink="#991b1b" opacity={d} />
      {d > 0.6 && <Label position={[0, -2.1, 0.4]} size={0.24} color="#b91c1c">without memory, every day starts from zero</Label>}
    </group>
  );
}

function ThreadA() {
  const t = useSceneTime();
  const msgs = ['I always want a window seat.', 'Noted: window seat!', 'Also, I am vegetarian.', 'Got it.', 'Book my flight to Pune.'];
  const shown = Math.min(msgs.length, Math.floor(seg(t, 0.3, 4.3) * msgs.length + 0.999));
  const send = ease(seg(t, 4.6, 5.8));
  return (
    <group>
      <group position={[lerp(-2.2, -0.6, send), 0, 0]}>
        <RoundedBox args={[3.8, 3.9, 0.08]} radius={0.1} position={[0, 0, -0.1]}><meshStandardMaterial color="#f1f5f9" /></RoundedBox>
        <Label position={[0, 2.25, 0]} size={0.24} color="#475569">the thread (this chat)</Label>
        {msgs.slice(0, shown).map((m, k) => (
          <Bubble key={k} position={[k % 2 ? 0.3 : -0.3, 1.5 - k * 0.72, 0]} text={m} w={3.1} color={k % 2 ? '#dcfce7' : '#dbeafe'} ink={k % 2 ? '#14532d' : '#1e3a8a'} />
        ))}
      </group>
      <ModelBox position={[3.2, 0, 0]} label="agent" glow={send} />
      {send > 0.3 && <Label position={[3.2, -1.1, 0]} size={0.22} color="#15803d">"Window seat, veg meal. Booking now."</Label>}
    </group>
  );
}

function ScratchA() {
  const t = useSceneTime();
  const lines = ['goal: book Pune flight', 'step 1: search flights ✓', 'step 2: pick cheapest ✓', 'step 3: check seat = window', 'step 4: pay'];
  return (
    <group>
      <ModelBox position={[-3, 0.4, 0]} label="agent" glow={0.3 + 0.3 * Math.sin(t * 4)} />
      <group position={[1.4, 0, 0]}>
        <RoundedBox args={[4.4, 3.8, 0.08]} radius={0.1}><meshStandardMaterial color="#fef9c3" /></RoundedBox>
        <Label position={[0, 2.15, 0]} size={0.24} color="#854d0e">scratchpad (working memory)</Label>
        {lines.map((l, k) => {
          const s = seg(t, 0.4 + k * 0.9, 1.0 + k * 0.9);
          return s > 0 ? <Text key={k} font={FONT} position={[-1.95, 1.3 - k * 0.6, 0.06]} fontSize={0.24} color={INK} anchorX="left" fillOpacity={s}>{l}</Text> : null;
        })}
      </group>
      {t > 5 && <Label position={[1.4, -2.2, 0.3]} size={0.22} color="#475569">thrown away when the task ends</Label>}
      <QuadraticBezierLine start={[-2.1, 0.4, 0]} end={[-0.8, 0.4, 0]} mid={[-1.45, 0.9, 0]} color="#ca8a04" lineWidth={3} />
    </group>
  );
}

function FillA() {
  const t = useSceneTime();
  const n = Math.min(9, Math.floor(seg(t, 0.3, 5.3) * 9.999));
  const slots = 6, W = 1.45;
  const first = Math.max(0, n - slots);
  return (
    <group position={[0, 0.3, 0]}>
      <Tray label="context window" fill={Math.min(n, slots) / slots} />
      {Array.from({ length: n }, (_, k) => {
        const out = k < first;
        const x = -TRAY / 2 + W / 2 + (k - first) * (W + 0.05);
        return <Block key={k} x={out ? -3.2 + (k % 3) * 0.3 : x} y={out ? -1.8 : 0} z={out ? 0.6 + k * 0.05 : 0} w={W} color={k === 0 ? '#fca5a5' : '#f9a8d4'} text={k === 0 ? 'window seat' : `message ${k + 1}`} opacity={out ? 0.5 : 1} textSize={0.19} />;
      })}
      {first > 0 && <Label position={[1.3, -1.8, 0.6]} size={0.23} color="#b91c1c">← the preference was pushed out</Label>}
    </group>
  );
}

function OutsideA() {
  const t = useSceneTime();
  const write = seg(t, 0.8, 2.6), read = seg(t, 3.4, 5.2);
  return (
    <group>
      <ModelBox position={[-2.6, 0.2, 0]} label="agent" glow={read * (1 - read) * 4} />
      <Store position={[2.6, 0.2, 0]} label="long-term memory (a database)" glow={write > 0.9 ? 0.4 : 0} />
      <Card from={[-2.6, 0.9, 0.3]} to={[2.6, 1.2, 0.3]} p={write} text="Riya: window seat" color="#fde68a" opacity={write > 0 && read === 0 ? 1 : 0} />
      <Card from={[2.6, 1.2, 0.3]} to={[-2.6, -0.8, 0.3]} p={read} text="Riya: window seat" color="#bbf7d0" opacity={read > 0 ? 1 : 0} />
      <Label position={[0, 2.1, 0]} size={0.23} color="#475569">{read > 0 ? 'read back next week, in a brand new chat' : 'written down once'}</Label>
    </group>
  );
}

function KindScene({ items, color, title, icon }: { items: string[]; color: string; title: string; icon: 'timeline' | 'facts' | 'rules' }) {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[0, 2.15, 0]} size={0.28} color="#334155">{title}</Label>
      {icon === 'timeline' && (
        <mesh position={[0, -0.2, -0.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 8.6, 12]} /><meshStandardMaterial color="#94a3b8" /></mesh>
      )}
      {items.map((it, k) => {
        const s = ease(seg(t, 0.4 + k * 0.8, 1.2 + k * 0.8));
        const x = icon === 'timeline' ? -3.3 + k * 2.2 : -2.3 + (k % 2) * 4.6;
        const y = icon === 'timeline' ? (k % 2 ? 0.55 : -0.95) : 1.0 - Math.floor(k / 2) * 1.25;
        return (
          <group key={it} position={[x, lerp(y + 1.2, y, s), 0]} scale={0.6 + 0.4 * s}>
            {icon === 'timeline' && <mesh position={[0, k % 2 ? -0.4 : 0.42, 0]}><sphereGeometry args={[0.1, 16, 16]} /><meshStandardMaterial color={color} /></mesh>}
            <RoundedBox args={[icon === 'timeline' ? 2 : 3.9, 0.85, 0.16]} radius={0.08}><meshStandardMaterial color={color} transparent opacity={s} /></RoundedBox>
            <Text font={FONT} position={[0, 0, 0.09]} fontSize={0.2} color={INK} anchorX="center" anchorY="middle" maxWidth={icon === 'timeline' ? 1.85 : 3.7} textAlign="center" fillOpacity={s}>{it}</Text>
          </group>
        );
      })}
    </group>
  );
}

function OnePromptA() {
  const t = useSceneTime();
  const parts = [
    { text: 'rules (procedural)', w: 1.7, color: '#c4b5fd', from: [-3.5, 2, 0] },
    { text: 'facts (semantic)', w: 1.6, color: '#93c5fd', from: [-1.2, 2.2, 0] },
    { text: 'past trips (episodic)', w: 1.9, color: '#fcd34d', from: [1.2, 2.2, 0] },
    { text: 'this thread', w: 1.6, color: '#f9a8d4', from: [3.5, 2, 0] },
    { text: 'new message', w: 1.3, color: '#86efac', from: [4, -2, 0] },
  ];
  let x = -TRAY / 2;
  return (
    <group position={[0, -0.4, 0]}>
      <Tray label="one prompt, built fresh for every call" />
      {parts.map((p, k) => {
        const cx = x + p.w / 2; x += p.w + 0.05;
        const s = ease(seg(t, 0.4 + k * 0.8, 1.2 + k * 0.8));
        return <Block key={p.text} x={lerp(p.from[0], cx, s)} y={lerp(p.from[1], 0, s)} w={p.w} color={p.color} text={p.text} textSize={0.18} opacity={Math.max(0.15, s)} />;
      })}
    </group>
  );
}

/* sorting game for the last step */
const SORT_ITEMS: { text: string; kind: 'episodic' | 'semantic' | 'procedural' }[] = [
  { text: 'Last March Riya flew Delhi to Goa and the flight was late.', kind: 'episodic' },
  { text: 'Riya is vegetarian.', kind: 'semantic' },
  { text: 'Always confirm the price before paying.', kind: 'procedural' },
  { text: 'Riya lives in Bengaluru.', kind: 'semantic' },
  { text: 'On 3 May Riya cancelled a hotel booking.', kind: 'episodic' },
  { text: 'If a flight is full, offer the next one first.', kind: 'procedural' },
];
export function MemorySortGame() {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const score = SORT_ITEMS.filter((it, k) => answers[k] === it.kind).length;
  return (
    <div className="lsn-sort">
      <p className="lsn-stats">Which kind of memory is each one? ({score}/{SORT_ITEMS.length} right)</p>
      {SORT_ITEMS.map((it, k) => (
        <div key={k} className="lsn-sort__row">
          <span>{it.text}</span>
          <span className="lsn-pills">
            {(['episodic', 'semantic', 'procedural'] as const).map((kind) => (
              <button key={kind} type="button" aria-pressed={answers[k] === kind} data-ok={answers[k] === kind ? String(kind === it.kind) : undefined} onClick={() => setAnswers((a) => ({ ...a, [k]: kind }))}>
                {kind}
              </button>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

export const ForgetMovieA = () => <Movie3D duration={5.6} camera={[0, 0.4, 10]} caption={(t) => (t < 2.8 ? 'Monday: you tell the travel agent a preference' : 'Tuesday: a new chat. The preference is gone')}><ForgetA /></Movie3D>;
export const ThreadMovieA = () => <Movie3D duration={6.4} camera={[0, 0.4, 10]} caption={(t) => (t < 4.6 ? 'The thread keeps every message of this one chat' : 'Each call sends the whole thread, so the agent remembers within the chat')}><ThreadA /></Movie3D>;
export const ScratchMovieA = () => <Movie3D duration={6} camera={[0, 0.4, 10]} caption={() => 'Working memory: notes the agent writes to itself while it works'}><ScratchA /></Movie3D>;
export const FillMovieA = () => <Movie3D duration={6} camera={[0, 0.8, 10]} caption={(t) => (t < 4 ? 'The thread keeps growing…' : 'The window is full; the earliest messages fall out')}><FillA /></Movie3D>;
export const OutsideMovieA = () => <Movie3D duration={6} camera={[0, 0.6, 10]} caption={(t) => (t < 3.2 ? 'Long-term memory is saved outside the model' : 'and read back when it is needed')}><OutsideA /></Movie3D>;
export const EpisodicMovieA = () => (
  <Movie3D duration={4.5} camera={[0, 0.4, 10]} caption={() => 'Episodic memory: things that happened, with a time'}>
    <KindScene icon="timeline" title="what happened" color="#fde68a" items={['Jan: Goa trip, booked', 'Mar: flight 2 h late', 'May: hotel cancelled', 'Jul: asked for refund']} />
  </Movie3D>
);
export const SemanticMovieA = () => (
  <Movie3D duration={4.5} camera={[0, 0.4, 10]} caption={() => 'Semantic memory: stable facts about the user and the world'}>
    <KindScene icon="facts" title="what is true" color="#bfdbfe" items={['seat: window', 'meal: vegetarian', 'home city: Bengaluru', 'loyalty tier: gold']} />
  </Movie3D>
);
export const ProceduralMovieA = () => (
  <Movie3D duration={4.5} camera={[0, 0.4, 10]} caption={() => 'Procedural memory: how to do the job well'}>
    <KindScene icon="rules" title="how to act" color="#ddd6fe" items={['confirm the price before paying', 'offer the next flight if full', 'never book without an ID check', 'send the ticket by email']} />
  </Movie3D>
);
export const OnePromptMovieA = () => <Movie3D duration={5} camera={[0, 0.8, 10]} caption={() => 'All kinds of memory end up as text in one prompt'}><OnePromptA /></Movie3D>;

/* ================= Lesson B: the memory pipeline ================= */

function TurnB() {
  const t = useSceneTime();
  const a = seg(t, 0.3, 1.2), b = seg(t, 1.5, 2.6), c = seg(t, 2.8, 3.8);
  return (
    <group>
      <Bubble position={[-3, 0.9, 0]} text="Move me to an aisle seat, my knee hurts." w={4} opacity={a} />
      <Card from={[-3, 0.9, 0.2]} to={[0, 0, 0.2]} p={b} text="message" color="#dbeafe" w={1.3} opacity={b > 0 && b < 1 ? 1 : 0} />
      <ModelBox position={[0.4, 0, 0]} label="agent" glow={b * (1 - b) * 4} />
      <Bubble position={[3, -0.9, 0]} text="Done: seat 14C, aisle." color="#dcfce7" ink="#14532d" opacity={c} />
      {c > 0.8 && <Label position={[0, -2.1, 0.3]} size={0.23} color="#475569">a normal turn. Now watch what memory does around it</Label>}
    </group>
  );
}

function ExtractB() {
  const t = useSceneTime();
  const cand = [
    { text: 'prefers aisle seat', keep: true },
    { text: 'has a knee problem', keep: true },
    { text: 'said "thanks"', keep: false },
  ];
  return (
    <group>
      <Bubble position={[-2.4, 1.5, 0]} text="Move me to an aisle seat, my knee hurts. Thanks!" w={4.6} />
      <mesh position={[-2.4, 0.5, 0]}><coneGeometry args={[0.5, 0.6, 4]} /><meshStandardMaterial color="#a78bfa" /></mesh>
      <Label position={[-2.4, -0.05, 0]} size={0.2} color="#6d28d9">extractor (a small LLM call)</Label>
      {cand.map((c, k) => {
        const p = seg(t, 1 + k * 0.8, 2 + k * 0.8);
        const drop = !c.keep && t > 4.2;
        return (
          <Card key={c.text} from={[-2.4, 0.5, 0.2]} to={[2.2, 1.2 - k * 0.9, 0.2]} p={p} text={c.text} color={c.keep ? '#fde68a' : '#e2e8f0'} opacity={p > 0 ? (drop ? 0.25 : 1) : 0} />
        );
      })}
      {t > 4.2 && <Label position={[2.2, -1.6, 0.3]} size={0.22} color="#475569">small talk is dropped; facts worth keeping stay</Label>}
    </group>
  );
}

function StoreB() {
  const t = useSceneTime();
  const p = seg(t, 0.6, 2.6);
  return (
    <group>
      <Card from={[-3.3, 1, 0.2]} to={[-3.3, 1, 0.2]} p={1} text="prefers aisle seat" color="#fde68a" />
      {p > 0 && (
        <group position={[lerp(-3.3, -0.4, ease(p)), 0, 0.2]}>
          {[0.42, -0.31, 0.77, 0.05, -0.6].map((v, k) => (
            <mesh key={k} position={[-0.6 + k * 0.3, v * 0.5, 0]}><boxGeometry args={[0.22, Math.abs(v) + 0.15, 0.22]} /><meshStandardMaterial color={v > 0 ? '#60a5fa' : '#f472b6'} /></mesh>
          ))}
          <Label position={[0, -0.9, 0]} size={0.2}>vector (embedding)</Label>
        </group>
      )}
      {t > 2.4 && ['user: riya', 'type: preference', 'date: 2 Dec', 'source: chat'].map((m, k) => (
        <Card key={m} from={[-0.4, 1.4, 0.2]} to={[-0.4 + (k % 2) * 1.9 - 0.95, 1.6 - Math.floor(k / 2) * 0.6 + 0.5, 0.2]} p={seg(t, 2.4 + k * 0.25, 3.2 + k * 0.25)} text={m} color="#e0f2fe" w={1.7} h={0.42} size={0.16} />
      ))}
      <Store position={[3.2, 0, 0]} label="memory store" glow={seg(t, 4.2, 5)} />
      {t > 4.2 && <Label position={[0.8, -1.7, 0.3]} size={0.22} color="#475569">text + vector + tags are saved together</Label>}
    </group>
  );
}

function ConsolidateB() {
  const t = useSceneTime();
  const bump = ease(seg(t, 1, 2.4));
  const decide = t > 2.8;
  return (
    <group>
      <Store position={[0, -0.3, -0.5]} label="memory store" />
      <Card from={[-1.6, 1.4, 0.3]} to={[-1.6, 1.4, 0.3]} p={1} text="prefers window seat (Mon)" color={decide ? '#e2e8f0' : '#bfdbfe'} opacity={decide ? 0.35 : 1} w={2.6} />
      <Card from={[3.6, 1.4, 0.3]} to={[1.6, 1.4, 0.3]} p={bump} text="prefers aisle seat (Tue)" color="#fde68a" w={2.6} />
      {decide && <Card from={[0, 1.6, 0.6]} to={[0, 0.55, 0.6]} p={seg(t, 2.8, 3.8)} text="seat: aisle (updated Tue; was window)" color="#bbf7d0" w={3.6} />}
      {decide && <Label position={[0, -2.2, 0.3]} size={0.22} color="#475569">update the old memory instead of storing a contradiction</Label>}
    </group>
  );
}

function RetrieveB() {
  const t = useSceneTime();
  const q = ease(seg(t, 0.4, 1.6));
  const hits = seg(t, 1.8, 2.8);
  const build = ease(seg(t, 3.2, 4.6));
  const mem = [
    { text: 'seat: aisle', hit: true, pos: [2.3, 1.2, 0] as [number, number, number] },
    { text: 'knee problem', hit: true, pos: [3.6, 0.3, 0] as [number, number, number] },
    { text: 'loyalty: gold', hit: false, pos: [2.2, -0.6, 0] as [number, number, number] },
    { text: 'likes jazz', hit: false, pos: [3.8, -1.3, 0] as [number, number, number] },
  ];
  return (
    <group>
      <Bubble position={[-3.1, 1.5, 0]} text="Book my return flight." w={3} />
      <Card from={[-3.1, 1.1, 0.2]} to={[1.5, 0.2, 0.3]} p={q} text="search memories" color="#ddd6fe" w={1.9} opacity={q > 0 && q < 1 ? 1 : 0} />
      {mem.map((m) => {
        const lit = m.hit && hits > 0.4;
        return (
          <group key={m.text} position={m.pos}>
            <mesh><sphereGeometry args={[0.22, 20, 20]} /><meshStandardMaterial color={lit ? '#22c55e' : '#94a3b8'} emissive={lit ? '#22c55e' : '#000'} emissiveIntensity={lit ? 0.5 : 0} /></mesh>
            <Label position={[0, 0.42, 0]} size={0.19} color={lit ? '#15803d' : '#64748b'}>{m.text}</Label>
          </group>
        );
      })}
      <group position={[-2.6, -1.1, 0]}>
        <RoundedBox args={[3.6, 1.4, 0.1]} radius={0.08}><meshStandardMaterial color="#f1f5f9" /></RoundedBox>
        <Label position={[0, 0.95, 0]} size={0.2} color="#475569">prompt</Label>
        {build > 0 && <Text font={FONT} position={[-1.6, 0.25, 0.06]} fontSize={0.19} color="#15803d" anchorX="left" fillOpacity={build}>Known: seat = aisle, knee problem</Text>}
        <Text font={FONT} position={[-1.6, -0.25, 0.06]} fontSize={0.19} color={INK} anchorX="left">User: Book my return flight.</Text>
      </group>
    </group>
  );
}

function SummaryB() {
  const t = useSceneTime();
  const s = ease(seg(t, 1.2, 3.2));
  return (
    <group>
      {Array.from({ length: 8 }, (_, k) => (
        <Card key={k} from={[-3.2, 1.7 - k * 0.42, 0]} to={[0, 0.2, 0]} p={s} text={`message ${k + 1}`} color="#f9a8d4" w={1.6} h={0.34} size={0.15} opacity={1 - s * 0.95} />
      ))}
      {s > 0.6 && <Card from={[0, 0.2, 0.2]} to={[2.6, 0.2, 0.2]} p={seg(t, 3, 4)} text="Summary: Riya changed to an aisle seat (knee). Flight to Pune booked, 14C." color="#fde68a" w={3.4} h={1.1} size={0.19} />}
      <Label position={[0, -2.1, 0.3]} size={0.22} color="#475569">{s > 0.6 ? '8 messages → 1 short summary, saved for later' : 'a long thread…'}</Label>
    </group>
  );
}

function ForgetB({ days, importance }: { days: number; importance: number }) {
  const t = useSceneTime();
  const mems = [
    { text: 'seat: aisle', imp: 0.9, age: 2 },
    { text: 'asked about weather', imp: 0.1, age: 40 },
    { text: 'liked a jazz playlist', imp: 0.3, age: 120 },
    { text: 'gold member', imp: 0.8, age: 30 },
    { text: 'one-off: hotel wifi issue', imp: 0.2, age: 15 },
  ];
  return (
    <group>
      <Label position={[0, 2.15, 0]} size={0.24} color="#475569">{`keep if: importance × freshness > ${importance.toFixed(2)}   (fades over ${days} days)`}</Label>
      {mems.map((m, k) => {
        const fresh = Math.exp(-m.age / days);
        const score = m.imp * fresh;
        const keep = score > importance;
        const fall = keep ? 0 : ease(seg(t, 0.5, 2));
        return (
          <group key={m.text} position={[-3.6 + k * 1.8, lerp(0.4, -1.6, fall), 0]}>
            <RoundedBox args={[1.65, 1.1, 0.16]} radius={0.08}><meshStandardMaterial color={keep ? '#bbf7d0' : '#e2e8f0'} transparent opacity={keep ? 1 : 0.45} /></RoundedBox>
            <Text font={FONT} position={[0, 0.15, 0.09]} fontSize={0.17} color={INK} anchorX="center" maxWidth={1.5} textAlign="center">{m.text}</Text>
            <Text font={FONT} position={[0, -0.33, 0.09]} fontSize={0.15} color="#475569" anchorX="center">{`score ${score.toFixed(2)}`}</Text>
          </group>
        );
      })}
    </group>
  );
}
export function ForgetMovieB() {
  const [days, setDays] = useState(90);
  const [cut, setCut] = useState(0.2);
  return (
    <Movie3D
      duration={2.5}
      camera={[0, 0.4, 10]}
      caption={() => 'Low-value, old memories are forgotten on purpose'}
      controls={
        <>
          <label className="m3d-range">Memory fades over <b>{days}</b> days<input type="range" min={7} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} /></label>
          <label className="m3d-range">Keep threshold <b>{cut.toFixed(2)}</b><input type="range" min={0.05} max={0.8} step={0.05} value={cut} onChange={(e) => setCut(Number(e.target.value))} /></label>
        </>
      }
    >
      <ForgetB days={days} importance={cut} />
    </Movie3D>
  );
}

function PrivacyB() {
  const t = useSceneTime();
  const mask = t > 1.5;
  const del = ease(seg(t, 3.2, 4.4));
  return (
    <group>
      <Store position={[0, -0.2, -0.6]} label="memory store (encrypted, per user)" />
      <Card from={[-2.8, 1.4, 0.3]} to={[-2.8, 1.4, 0.3]} p={1} text={mask ? 'card: **** **** **** 4821' : 'card: 4111 2233 4455 4821'} color={mask ? '#bbf7d0' : '#fecaca'} w={3.2} />
      <Card from={[2.8, 1.4, 0.3]} to={[2.8, 1.4, 0.3]} p={1} text="seat: aisle" color="#bfdbfe" w={2.2} />
      <Card from={[2.8, 0.4, 0.3]} to={[5.5, 0.4, 0.3]} p={del} text="knee problem (health)" color="#fde68a" w={2.6} opacity={1 - del} />
      <Label position={[-2.8, 0.7, 0.3]} size={0.2} color="#15803d">{mask ? 'secrets are masked before saving' : 'never store raw card numbers'}</Label>
      {t > 3 && <Bubble position={[2.4, -1.7, 0]} text='"Forget my health info." → deleted' w={3.8} color="#dcfce7" ink="#14532d" />}
    </group>
  );
}

export const TurnMovieB = () => <Movie3D duration={4.5} camera={[0, 0.4, 10]} caption={() => 'Step 0: an ordinary conversation turn'}><TurnB /></Movie3D>;
export const ExtractMovieB = () => <Movie3D duration={5.5} camera={[0, 0.4, 10]} caption={(t) => (t < 4.2 ? 'After the turn, an extractor pulls out facts worth remembering' : 'Only useful facts move on')}><ExtractB /></Movie3D>;
export const StoreMovieB = () => <Movie3D duration={5.5} camera={[0, 0.4, 10]} caption={(t) => (t < 2.4 ? 'Each memory is turned into a vector' : 'Tags say whose it is, what kind, and when')}><StoreB /></Movie3D>;
export const ConsolidateMovieB = () => <Movie3D duration={4.5} camera={[0, 0.6, 10]} caption={(t) => (t < 2.8 ? 'A new memory clashes with an old one' : 'Merge them into one up-to-date memory')}><ConsolidateB /></Movie3D>;
export const RetrieveMovieB = () => <Movie3D duration={5.2} camera={[0, 0.4, 10]} caption={(t) => (t < 1.8 ? 'Before answering, search the memories' : t < 3.2 ? 'The most relevant ones light up' : 'They are added to the prompt as plain text')}><RetrieveB /></Movie3D>;
export const SummaryMovieB = () => <Movie3D duration={4.5} camera={[0, 0.4, 10]} caption={() => 'Old parts of the thread become a short summary'}><SummaryB /></Movie3D>;
export const PrivacyMovieB = () => <Movie3D duration={5} camera={[0, 0.4, 10]} caption={(t) => (t < 3 ? 'Mask secrets before they are stored' : 'Users can ask for memories to be deleted')}><PrivacyB /></Movie3D>;
