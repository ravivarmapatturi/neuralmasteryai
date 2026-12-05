/**
 * Prompt engineering on one support-ticket classification task. The "model" is a transparent toy: it counts
 * evidence words for each label using only what the prompt gives it. So every accuracy, parse rate, token
 * count and cost on screen is computed, not typed in.
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const LABELS = ['billing', 'bug', 'account'] as const;
export const TICKETS: { text: string; y: number }[] = [
  { text: 'I was charged twice for my subscription this month', y: 0 },
  { text: 'The app crashes when I upload a photo', y: 1 },
  { text: 'I cannot log in, the password reset email never arrives', y: 2 },
  { text: 'Please refund the extra payment on my card', y: 0 },
  { text: 'Export button does nothing, error 500', y: 1 },
  { text: 'How do I change the email on my profile?', y: 2 },
  { text: 'My invoice shows the wrong amount', y: 0 },
  { text: 'Page freezes after the latest update', y: 1 },
  { text: 'Delete my account and all my data', y: 2 },
  { text: 'Card was declined but money left my bank', y: 0 },
  { text: 'Login page shows a blank screen', y: 1 },
  { text: 'My two-factor code is not accepted', y: 2 },
];
/** prompt ingredients, added in this order (stage k = parts 0..k) */
export const PARTS = [
  { name: 'Instruction + data', text: 'Classify this support ticket as billing, bug or account.\nTicket: {ticket}' },
  { name: 'Persona', text: 'You are a senior support agent at a software company.' },
  { name: 'Context', text: 'billing = charges, payments, refunds, invoices, declined cards, bank money.\nbug = crashes, errors, freezes, broken buttons, blank screens or pages.\naccount = login, password, email, profile, deleting the account, two-factor codes.' },
  { name: 'Output format', text: 'Answer with exactly one word: billing, bug or account.' },
  { name: 'Audience + tone', text: 'The label is read by a routing script, so be brief and neutral.' },
];
const stem = (w: string) => w.toLowerCase().slice(0, 4);
const words = (s: string) => (s.match(/[A-Za-z]+/g) ?? ([] as string[])).filter((w) => w.length >= 4).map(stem);
/** evidence words the toy model can use for each label: only the label names, until the context part adds definitions */
export function cues(stage: number): string[][] {
  if (stage < 2) return [['bill'], ['bug'], ['acco']];
  return PARTS[2].text.split('\n').map((l) => words(l.split('=')[1]));
}
export function scores(text: string, stage: number) {
  const c = cues(stage), w = words(text);
  return c.map((cl) => w.filter((x) => cl.includes(x)).length);
}
/** toy reply: without a format rule it answers in a sentence and names every label it has evidence for */
export function respond(text: string, stage: number) {
  const s = scores(text, stage), m = Math.max(...s);
  if (stage >= 3) { const top = s.indexOf(m); return { out: LABELS[top] as string, pred: top, parsed: true }; }
  const hit = s.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0);
  if (hit.length === 0) return { out: `I think this is about ${LABELS[0]}.`, pred: 0, parsed: true };
  if (hit.length > 1) return { out: `This could be ${hit.map((i) => LABELS[i]).join(' or ')}.`, pred: -1, parsed: false };
  return { out: `This looks like a ${LABELS[hit[0]]} issue.`, pred: hit[0], parsed: true };
}
/** word-and-punctuation token count (close to BPE counts for plain English) */
export const countTokens = (s: string) => (s.match(/[A-Za-z]+|\d+|[^\sA-Za-z\d]/g) ?? ([] as string[])).length;
export function promptFor(stage: number, ticket: string) {
  return [1, 2, 4, 3, 0].filter((i) => i <= stage).map((i) => PARTS[i].text).join('\n').replace('{ticket}', ticket);
}
export function stageStats(stage: number) {
  const rows = TICKETS.map((t) => ({ ...respond(t.text, stage), y: t.y }));
  const tokens = TICKETS.reduce((a, t) => a + countTokens(promptFor(stage, t.text)), 0) / TICKETS.length;
  return { rows, correct: rows.filter((x) => x.pred === x.y).length, parsed: rows.filter((x) => x.parsed).length, tokens };
}
export const softmax = (s: number[], k = 1.2) => { const e = s.map((v) => Math.exp(v * k)); const z = e.reduce((a, b) => a + b, 0); return e.map((v) => v / z); };
/** example input price, $ per 1M tokens */
export const PRICE = 0.15;
export const costPerDay = (tokens: number, tickets = 100000) => (tokens * tickets * PRICE) / 1e6;
export const STATS = [0, 1, 2, 3, 4].map(stageStats);

const PART_FILL = ['#dbeafe', '#ede9fe', '#dcfce7', '#fef3c7', '#fce7f3'];
const PART_INK = ['#1d4ed8', '#6d28d9', '#15803d', '#b45309', '#be185d'];
const LAB_COL = ['#2563eb', '#dc2626', '#16a34a'];

function StagePills({ stage, set }: { stage: number; set: (s: number) => void }) {
  return (
    <div className="lsn-pills" role="group" aria-label="Prompt parts">
      {PARTS.map((p, i) => <button key={p.name} type="button" aria-pressed={stage === i} onClick={() => set(i)}>{`+ ${p.name}`}</button>)}
    </div>
  );
}

/* ---------- 1. ingredients → 12 tickets ---------- */
function IngredientsScene({ stage }: { stage: number }) {
  const t = useSceneTime();
  const st = STATS[stage];
  return (
    <group>
      <Label position={[-3.0, 1.95, 0]} size={0.15} color="#334155">prompt parts (tokens each)</Label>
      {PARTS.map((p, i) => {
        const on = i <= stage;
        return (
          <group key={p.name} position={[-3.0, 1.35 - i * 0.78, 0]}>
            <RoundedBox args={[2.9, 0.58, 0.12]} radius={0.07}><meshStandardMaterial color={on ? PART_FILL[i] : '#f1f5f9'} /></RoundedBox>
            <Label position={[0, 0, 0.1]} size={0.15} color={on ? PART_INK[i] : '#94a3b8'}>{`${p.name}: ${countTokens(p.text.replace('{ticket}', ''))}`}</Label>
          </group>
        );
      })}
      {st.rows.map((r, i) => {
        const show = seg(t, 0.2 + i * 0.12, 0.4 + i * 0.12);
        const ok = r.pred === r.y;
        const col = !r.parsed ? '#fef3c7' : ok ? '#dcfce7' : '#fee2e2';
        return (
          <group key={`t${i}`} position={[0.4 + (i % 4) * 1.05, 1.45 - Math.floor(i / 4) * 0.95, 0]} scale={0.3 + 0.7 * show}>
            <RoundedBox args={[0.95, 0.78, 0.12]} radius={0.07}><meshStandardMaterial color={col} /></RoundedBox>
            <Label position={[0, 0.17, 0.1]} size={0.13} color="#475569">{`T${i + 1} (${LABELS[r.y]})`}</Label>
            <Label position={[0, -0.13, 0.1]} size={0.14} color={!r.parsed ? '#b45309' : ok ? '#15803d' : '#b91c1c'}>{r.parsed ? `→ ${LABELS[r.pred]}` : '→ unparseable'}</Label>
          </group>
        );
      })}
      <Label position={[2.0, -1.45, 0]} size={0.17} color="#0f172a">{`accuracy ${st.correct}/12 · parsed ${st.parsed}/12`}</Label>
      <Label position={[2.0, -1.9, 0]} size={0.14} color="#475569">{`average prompt: ${st.tokens.toFixed(0)} tokens per ticket`}</Label>
      <Label position={[2.0, -2.3, 0]} size={0.13} color="#475569">green right · red wrong · amber reply could not be parsed</Label>
    </group>
  );
}
export function IngredientsMovie({ initialStage = 0 }: { initialStage?: number }) {
  const [stage, setStage] = useState(initialStage);
  const cap = ['Instruction only: the model has no evidence and falls back to the first label', 'A persona changes the voice, not the evidence: same 5/12', 'Definitions give evidence; answers improve but some replies name two labels', 'A strict format makes every reply one parseable word', 'Audience and tone add tokens but change no label here'];
  return (
    <Movie3D key={stage} duration={2.2} camera={[0, 0.2, 9.6]} caption={() => cap[stage]} controls={<StagePills stage={stage} set={setStage} />}>
      <IngredientsScene stage={stage} />
    </Movie3D>
  );
}

/* ---------- 2. one ticket's label distribution ---------- */
export const PICK = [0, 10, 11, 6];
function DistScene({ ticket, stage }: { ticket: number; stage: number }) {
  const t = useSceneTime();
  const g = seg(t, 0.1, 1.0);
  const tk = TICKETS[ticket];
  const s = scores(tk.text, stage), p = softmax(s);
  const r = respond(tk.text, stage);
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.16} color="#0f172a">{`T${ticket + 1}: "${tk.text}"`}</Label>
      {p.map((v, j) => (
        <group key={LABELS[j]} position={[-2.2 + j * 2.2, -1.5, 0]}>
          <mesh position={[0, (v * 2.6 * g) / 2, 0]}><boxGeometry args={[1.1, Math.max(0.02, v * 2.6 * g), 0.3]} /><meshStandardMaterial color={j === tk.y ? '#bbf7d0' : '#e2e8f0'} /></mesh>
          <Label position={[0, v * 2.6 * g + 0.22, 0]} size={0.16} color="#0f172a">{`${(v * 100).toFixed(0)}%`}</Label>
          <Label position={[0, -0.25, 0]} size={0.15} color={LAB_COL[j]}>{`${LABELS[j]} (evidence ${s[j]})`}</Label>
        </group>
      ))}
      <Label position={[0, -2.35, 0]} size={0.15} color={r.parsed ? '#334155' : '#b45309'}>{`reply: "${r.out}"${r.parsed ? '' : ' → the parser rejects it'}`}</Label>
    </group>
  );
}
export function DistMovie() {
  const [ticket, setTicket] = useState(10);
  const [stage, setStage] = useState(2);
  return (
    <Movie3D key={`${ticket}-${stage}`} duration={1.2} camera={[0, 0.2, 9.6]} caption={() => 'Label probabilities = softmax of the evidence the prompt lets the model see'}
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Ticket">{PICK.map((i) => <button key={i} type="button" aria-pressed={ticket === i} onClick={() => setTicket(i)}>{`T${i + 1}`}</button>)}</div>
          <StagePills stage={stage} set={setStage} />
        </div>
      }>
      <DistScene ticket={ticket} stage={stage} />
    </Movie3D>
  );
}

/* ---------- 3. tokens and cost ---------- */
function CostScene() {
  const t = useSceneTime();
  const max = STATS[4].tokens;
  return (
    <group>
      {STATS.map((st, i) => {
        const g = seg(t, 0.2 + i * 0.4, 0.8 + i * 0.4);
        const h = (st.tokens / max) * 2.9 * g;
        return (
          <group key={PARTS[i].name} position={[-3.6 + i * 1.8, -1.6, 0]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[1.0, Math.max(0.02, h), 0.3]} /><meshStandardMaterial color={PART_FILL[i]} /></mesh>
            <Label position={[0, h + 0.42, 0]} size={0.14} color="#0f172a">{`${st.tokens.toFixed(0)} tok`}</Label>
            <Label position={[0, h + 0.2, 0]} size={0.13} color="#b45309">{`$${costPerDay(st.tokens).toFixed(2)}/day`}</Label>
            <Label position={[0, -0.25, 0]} size={0.13} color={PART_INK[i]}>{`+ ${PARTS[i].name.split(' ')[0]}`}</Label>
            <Label position={[0, -0.55, 0]} size={0.13} color="#334155">{`${st.correct}/12 right`}</Label>
          </group>
        );
      })}
      <Label position={[0, 2.0, 0]} size={0.14} color="#475569">{`average input tokens per ticket · cost for 100,000 tickets a day at $${PRICE} per 1M input tokens`}</Label>
    </group>
  );
}
export function CostMovie() {
  return (
    <Movie3D duration={2.8} camera={[0, 0.2, 9.6]} caption={() => 'Every ingredient is paid for on every call: keep the ones that move accuracy'}>
      <CostScene />
    </Movie3D>
  );
}
