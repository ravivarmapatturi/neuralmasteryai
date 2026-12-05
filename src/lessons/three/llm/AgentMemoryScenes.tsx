/**
 * Agent memory on one world: a returning user over 3 sessions (12 user turns), then 4 questions that need old facts.
 * Three memory strategies are run for real: a recent-turns window, a rolling summary, and vector recall
 * (bag-of-words cosine, top-2). Tokens are estimated as ceil(characters / 4).
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

/* LOGIC START */
export const TURNS = [
  'Hi, my name is Priya and I live in Pune.',
  'I am allergic to peanuts, please remember that.',
  'Can you suggest a quick breakfast?',
  'Thanks, the oats idea was great.',
  'I started a new job as a nurse on night shifts.',
  'What should I eat before a night shift?',
  'My grocery budget is 3000 rupees a week.',
  'Any tips for sleeping during the day?',
  'I bought a new blender yesterday.',
  'Can you give me a smoothie recipe?',
  'Make it high protein please.',
  'Is it a good day for a run outside?',
];
export const SESSION_OF = (i: number) => Math.floor(i / 4);
export const tok = (s: string) => Math.ceil(s.length / 4);
export const TURN_TOK = TURNS.map(tok);
export const ALL_TOK = TURN_TOK.reduce((a, b) => a + b, 0);
export const BUDGET = 45;

export interface Probe { q: string; needs: number; key: RegExp; fact: string }
export const PROBES: Probe[] = [
  { q: 'Is peanut butter toast safe for me?', needs: 1, key: /peanut/i, fact: 'peanut allergy' },
  { q: 'Plan meals within my grocery budget.', needs: 6, key: /3000/, fact: '3000 / week budget' },
  { q: 'What should I eat after a night shift as a nurse?', needs: 4, key: /nurse/i, fact: 'works nights as a nurse' },
  { q: 'Did the oats breakfast work out for me?', needs: 3, key: /oats/i, fact: 'liked the oats idea' },
  { q: 'Which city is my weather for? Where do I live?', needs: 0, key: /pune/i, fact: 'lives in Pune' },
];

/** strategy 1: keep the most recent turns that fit the budget */
export function windowMemory(budget = BUDGET) {
  const kept: number[] = [];
  let used = 0;
  for (let i = TURNS.length - 1; i >= 0; i--) {
    if (used + TURN_TOK[i] > budget) break;
    kept.unshift(i); used += TURN_TOK[i];
  }
  return { kept, text: kept.map((i) => TURNS[i]).join(' '), used };
}

const STOP = new Set('a an the is it i to for of and on in me my you your can be what which do where as with that this please am are was at'.split(' '));
export const terms = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map((w) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w));
/** strategy 2: a rolling summary. At the end of each session the user's self-statements are compressed into short
 * notes (stop words dropped) and appended; if the notes exceed the budget, the oldest notes are dropped.
 * A real summariser is an LLM call; this rule keeps its two properties: it is short, and it only keeps what it
 * judged important at the time. */
const SELF = /\b(my|I am|I'm|I started|I bought|I live)\b/i;
export function summaryMemory(budget = BUDGET) {
  let notes: string[] = [];
  const stages: string[] = [];
  for (let s = 0; s < 3; s++) {
    notes = [...notes, ...TURNS.slice(s * 4, s * 4 + 4).filter((t) => SELF.test(t)).map((t) => terms(t).join(' '))];
    while (notes.length && tok(notes.join('; ')) > budget) notes = notes.slice(1);
    stages.push(notes.join('; '));
  }
  const text = notes.join('; ');
  return { text, stages, used: tok(text) };
}

/** strategy 3: vector recall. Bag-of-words vectors, cosine similarity, top-k turns */
const vec = (s: string) => { const m = new Map<string, number>(); for (const w of terms(s)) m.set(w, (m.get(w) ?? 0) + 1); return m; };
export function cosine(a: string, b: string) {
  const x = vec(a), y = vec(b);
  let dot = 0; for (const [w, v] of x) dot += v * (y.get(w) ?? 0);
  const n = (m: Map<string, number>) => Math.sqrt([...m.values()].reduce((s, v) => s + v * v, 0));
  return dot === 0 ? 0 : dot / (n(x) * n(y));
}
export const K = 2;
export function vectorRecall(q: string, k = K) {
  const scores = TURNS.map((t) => cosine(q, t));
  const top = scores.map((s, i) => ({ s, i })).sort((a, b) => b.s - a.s || b.i - a.i).slice(0, k).filter((x) => x.s > 0).map((x) => x.i);
  return { scores, top, text: top.map((i) => TURNS[i]).join(' '), used: top.reduce((a, i) => a + TURN_TOK[i], 0) };
}

export type Strategy = 'window' | 'summary' | 'vector';
export function memoryFor(st: Strategy, p: Probe) {
  if (st === 'window') return windowMemory();
  if (st === 'summary') return summaryMemory();
  return vectorRecall(p.q);
}
export const answered = (st: Strategy, p: Probe) => p.key.test(memoryFor(st, p).text);
export const SCORE = (['window', 'summary', 'vector'] as Strategy[]).map((st) => ({ st, hits: PROBES.filter((p) => answered(st, p)).length, tokens: PROBES.map((p) => memoryFor(st, p).used) }));
export const PARAPHRASE_Q = 'Can I eat satay sauce?';
export const PARAPHRASE_SCORE = cosine(PARAPHRASE_Q, TURNS[1]);
/* LOGIC END */

const C = { ink: '#0f172a', soft: '#475569', ok: '#16a34a', bad: '#dc2626', keep: '#6366f1' };
const SES = ['#e0f2fe', '#fef3c7', '#dcfce7'];

/* ---------- 1. the conversation and the window ---------- */
function WindowScene({ budget }: { budget: number }) {
  const t = useSceneTime();
  const w = windowMemory(budget);
  const g = ease(seg(t, 0.2, 1.2));
  return (
    <group>
      {[0, 1, 2].map((s) => <Label key={`sh-${s}`} position={[-3.1 + s * 3.1, 2.05, 0]} size={0.14} color={C.ink}>{`session ${s + 1}`}</Label>)}
      {TURNS.map((tx, i) => {
        const s = SESSION_OF(i), r = i % 4;
        const inCtx = w.kept.includes(i) && g > 0.5;
        return (
          <group key={`turn-${i}`} position={[-3.1 + s * 3.1, 1.45 - r * 0.78, 0]}>
            <RoundedBox args={[2.95, 0.68, 0.12]} radius={0.05}><meshStandardMaterial color={inCtx ? SES[s] : '#f1f5f9'} /></RoundedBox>
            <Label position={[0, 0.03, 0.1]} size={0.11} color={inCtx ? C.ink : '#94a3b8'} maxWidth={2.8}>{tx}</Label>
            <Label position={[1.25, -0.24, 0.1]} size={0.11} color={C.soft}>{`${TURN_TOK[i]}t`}</Label>
          </group>
        );
      })}
      <Label position={[0, -1.75, 0]} size={0.15} color={C.ink}>{`window keeps the last ${w.kept.length} of ${TURNS.length} turns: ${w.used} of ${budget} tokens (whole chat = ${ALL_TOK})`}</Label>
      <Label position={[0, -2.2, 0]} size={0.13} color={C.soft}>
        {`facts still visible: ${PROBES.filter((p) => p.key.test(w.text)).map((p) => p.fact).join(', ') || 'none of the 4 key facts'}`}
      </Label>
    </group>
  );
}
export function WindowMovie() {
  const [b, setB] = useState(BUDGET);
  return (
    <Movie3D key={b} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => 'Short-term memory: only recent turns fit in the context window'}
      controls={<label className="m3d-range">Memory budget (tokens) <b>{b}</b><input type="range" min={15} max={ALL_TOK} step={5} value={b} onChange={(e) => setB(Number(e.target.value))} /></label>}>
      <WindowScene budget={b} />
    </Movie3D>
  );
}

/* ---------- 2. three strategies, four questions ---------- */
function StrategyScene({ st }: { st: Strategy }) {
  const t = useSceneTime();
  const show = seg(t, 0.2, 1.6);
  const sum = summaryMemory();
  return (
    <group>
      {st === 'summary' && sum.stages.map((s, i) => i === 1 ? null : (
        <Label key={`stg-${i}`} position={[-4.5, i === 0 ? 2.05 : 1.55, 0]} size={0.11} color={i === 2 ? C.ink : '#94a3b8'} anchorX="left" maxWidth={9}>{`after session ${i + 1}: "${s}"`}</Label>
      ))}
      {st === 'window' && <Label position={[-4.5, 2.0, 0]} size={0.12} color={C.ink} anchorX="left" maxWidth={9}>{`memory sent: "${windowMemory().text}"`}</Label>}
      {st === 'vector' && <Label position={[-4.5, 2.0, 0]} size={0.12} color={C.ink} anchorX="left" maxWidth={9}>{`all ${TURNS.length} turns stored; each question retrieves its top ${K} turns by cosine similarity`}</Label>}
      {PROBES.map((p, i) => {
        const ok = answered(st, p);
        const m = memoryFor(st, p);
        const vis = show > (i + 1) / (PROBES.length + 1);
        return (
          <group key={`pr-${st}-${i}`} position={[0, 0.75 - i * 0.55, 0]}>
            <RoundedBox args={[9.0, 0.52, 0.1]} radius={0.05}><meshStandardMaterial color={!vis ? '#f8fafc' : ok ? '#dcfce7' : '#fee2e2'} /></RoundedBox>
            <Label position={[-4.35, 0, 0.1]} size={0.12} color={C.ink} anchorX="left">{p.q}</Label>
            {vis && <Label position={[4.35, 0, 0.1]} size={0.12} color={ok ? C.ok : C.bad} anchorX="right">{`${ok ? 'knows' : 'lost'}: ${p.fact} · ${m.used}t`}</Label>}
          </group>
        );
      })}
      {show >= 1 && (() => { const s = SCORE.find((x) => x.st === st)!; return <Label position={[0, -2.2, 0]} size={0.15} color={C.ink}>{`${s.hits} of ${PROBES.length} questions answerable · memory tokens per question: ${s.tokens.join(', ')}`}</Label>; })()}
    </group>
  );
}
export function StrategyMovie({ start = 'window' as Strategy }) {
  const [st, setSt] = useState<Strategy>(start);
  const caps: Record<Strategy, string> = { window: 'Window: keep recent turns, forget the rest', summary: 'Summary: compress old sessions, again and again', vector: 'Vector memory: store everything, recall by similarity' };
  return (
    <Movie3D key={st} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => caps[st]}
      controls={
        <div className="lsn-pills" role="group" aria-label="Strategy">
          {(['window', 'summary', 'vector'] as Strategy[]).map((s) => <button key={s} type="button" aria-pressed={st === s} onClick={() => setSt(s)}>{s}</button>)}
        </div>
      }>
      <StrategyScene st={st} />
    </Movie3D>
  );
}

/* ---------- 3. what vector recall scores ---------- */
function RecallScene({ pi }: { pi: number }) {
  const t = useSceneTime();
  const p = PROBES[pi];
  const r = vectorRecall(p.q);
  const g = ease(seg(t, 0.1, 1.1));
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.15} color={C.ink}>{`query: "${p.q}"`}</Label>
      <Label position={[0, 1.72, 0]} size={0.12} color={C.soft}>{`query terms: ${terms(p.q).join(', ')}`}</Label>
      {TURNS.map((tx, i) => {
        const y = 1.3 - i * 0.3;
        const w = r.scores[i] * 3.2 * g;
        const top = r.top.includes(i);
        return (
          <group key={`rc-${i}`}>
            <Label position={[-0.2, y, 0]} size={0.11} color={top ? C.ink : '#94a3b8'} anchorX="right">{tx}</Label>
            {w > 0.005 && <mesh position={[0 + w / 2, y, 0]}><boxGeometry args={[w, 0.2, 0.15]} /><meshStandardMaterial color={top ? '#a5b4fc' : '#e2e8f0'} /></mesh>}
            <Label position={[w + 0.35, y, 0.1]} size={0.11} color={top ? C.keep : '#94a3b8'}>{r.scores[i].toFixed(2)}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.35, 0]} size={0.13} color={p.key.test(r.text) ? C.ok : C.bad}>{`top ${K} recalled → ${p.key.test(r.text) ? `contains "${p.fact}"` : `misses "${p.fact}"`}`}</Label>
    </group>
  );
}
export function RecallMovie() {
  const [pi, setPi] = useState(0);
  return (
    <Movie3D key={pi} duration={1.3} camera={[0, 0.2, 9.6]} caption={() => 'Cosine similarity between the question and every stored turn'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Question">
          {PROBES.map((p, i) => <button key={p.fact} type="button" aria-pressed={pi === i} onClick={() => setPi(i)}>{p.fact}</button>)}
        </div>
      }>
      <RecallScene pi={pi} />
    </Movie3D>
  );
}
