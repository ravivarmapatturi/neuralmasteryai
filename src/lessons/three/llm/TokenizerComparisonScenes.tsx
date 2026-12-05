/**
 * Comparing tokenizers on one fixed world: an English line, a Telugu word and a line of Python.
 * Every count is computed here from the strings and the stated rules (word, code point, toy subword, UTF-8 byte).
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const LINES = [
  { name: 'English', text: 'Hello, world!', color: '#2563eb' },
  { name: 'Telugu', text: 'నమస్కారం', color: '#db2777' },
  { name: 'Python', text: 'x=2+3', color: '#059669' },
] as const;

export type Mode = 'word' | 'char' | 'subword' | 'byte';
export const MODE_NAME: Record<Mode, string> = { word: 'whole words', char: 'characters (code points)', subword: 'sub-words (toy vocabulary)', byte: 'UTF-8 bytes' };
const TOY_SUBWORDS: Record<string, string[]> = {
  'Hello, world!': ['Hello', ',', ' world', '!'],
  'నమస్కారం': ['నమ', 'స్కా', 'రం'],
  'x=2+3': ['x', '=', '2', '+', '3'],
};
const enc = new TextEncoder();
export function split(text: string, mode: Mode, punct = false): string[] {
  if (mode === 'word') return punct ? text.match(/[\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}\s]/gu) ?? [] : text.split(' ').filter(Boolean);
  if (mode === 'char') return [...text];
  if (mode === 'subword') return TOY_SUBWORDS[text] ?? [...text];
  return Array.from(enc.encode(text)).map(String);
}
export const count = (mode: Mode, punct = false) => LINES.map((l) => split(l.text, mode, punct).length);
export const total = (mode: Mode, punct = false) => count(mode, punct).reduce((a, b) => a + b, 0);
export const MODES: Mode[] = ['word', 'subword', 'char', 'byte'];
const MODE_COLOR: Record<Mode, string> = { word: '#f59e0b', subword: '#8b5cf6', char: '#0ea5e9', byte: '#ef4444' };

/* ---------- the shared picture: three rows of token tiles ---------- */
function Rows({ mode, punct = false, glyph = false, extra }: { mode: Mode; punct?: boolean; glyph?: boolean; extra?: { pre: string; post: string } }) {
  const t = useSceneTime();
  const counts = count(mode, punct);
  return (
    <group>
      {LINES.map((l, r) => {
        const pieces = glyph && mode === 'char' ? [l.text] : split(l.text, mode, punct);
        const all = extra && r === 0 ? [extra.pre, ...pieces] : extra && r === 2 ? [...pieces, extra.post] : pieces;
        const n = all.length;
        const span = 7.4;
        const w = Math.min(1.25, span / n - 0.06);
        const y = 1.25 - r * 1.35;
        return (
          <group key={r}>
            <Label position={[-4.75, y + 0.05, 0]} size={0.15} color={l.color} anchorX="left">{l.name}</Label>
            <Label position={[-4.75, y - 0.22, 0]} size={0.13} color="#475569" anchorX="left">{`${counts[r] + (extra && r !== 1 ? 1 : 0)} tokens`}</Label>
            {all.map((p, i) => {
              const show = ease(seg(t, 0.2 + i * (1.6 / n), 0.5 + i * (1.6 / n)));
              const special = extra && ((r === 0 && i === 0) || (r === 2 && i === n - 1));
              const x = -3.35 + w / 2 + i * (w + 0.06);
              return (
                <group key={i} position={[x, y, 0]} scale={0.3 + 0.7 * show}>
                  <RoundedBox args={[w, 0.62, 0.18]} radius={0.06}>
                    <meshPhysicalMaterial color={special ? '#fde68a' : '#ffffff'} clearcoat={0.5} />
                  </RoundedBox>
                  <mesh position={[0, 0, -0.03]}><boxGeometry args={[w + 0.05, 0.67, 0.12]} /><meshStandardMaterial color={special ? '#d97706' : l.color} /></mesh>
                  <Label position={[0, 0.02, 0.12]} size={w < 0.4 ? 0.11 : 0.15} color="#0f172a">{p.replace(/ /g, '·')}</Label>
                </group>
              );
            })}
          </group>
        );
      })}
      <Label position={[0.35, -2.25, 0]} size={0.18} color={MODE_COLOR[mode]}>
        {`${MODE_NAME[mode]}: ${counts.join(' + ')}${extra ? ' + 2 special' : ''} = ${total(mode, punct) + (extra ? 2 : 0)} tokens`}
      </Label>
    </group>
  );
}

/* ---------- 1. one world, one machine ---------- */
export function IntroMovie() {
  const [m, setM] = useState<Mode>('word');
  return (
    <Movie3D key={m} duration={2.4} camera={[0, 0.1, 9.6]} caption={() => 'The same three lines, cut by a tokenizer into pieces it can number'}
      controls={<ModePills m={m} setM={setM} />}>
      <Rows mode={m} />
    </Movie3D>
  );
}
function ModePills({ m, setM }: { m: Mode; setM: (m: Mode) => void }) {
  return (
    <div className="lsn-pills" role="group" aria-label="Tokenizer">
      {MODES.map((k) => <button key={k} type="button" aria-pressed={m === k} onClick={() => setM(k)}>{MODE_NAME[k]}</button>)}
    </div>
  );
}

/* ---------- 2. whole words ---------- */
export function WordMovie() {
  const [punct, setPunct] = useState(false);
  return (
    <Movie3D key={String(punct)} duration={2.4} camera={[0, 0.1, 9.6]} caption={() => (punct ? 'Punctuation cut off as its own token' : 'Cut only at spaces: punctuation stays glued to words')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Punctuation">
          <button type="button" aria-pressed={!punct} onClick={() => setPunct(false)}>split at spaces only</button>
          <button type="button" aria-pressed={punct} onClick={() => setPunct(true)}>also split punctuation</button>
        </div>
      }>
      <Rows mode="word" punct={punct} />
    </Movie3D>
  );
}

/* ---------- 3. characters ---------- */
export function CharMovie() {
  const [glyph, setGlyph] = useState(false);
  return (
    <Movie3D key={String(glyph)} duration={2.4} camera={[0, 0.1, 9.6]} caption={() => (glyph ? 'What you see on screen' : 'What the computer stores: one tile per Unicode code point')}
      controls={
        <div className="lsn-pills" role="group" aria-label="View">
          <button type="button" aria-pressed={glyph} onClick={() => setGlyph(true)}>as you read it</button>
          <button type="button" aria-pressed={!glyph} onClick={() => setGlyph(false)}>code points</button>
        </div>
      }>
      <Rows mode="char" glyph={glyph} />
    </Movie3D>
  );
}

/* ---------- 4 + 5. sub-words, bytes ---------- */
export const SubwordMovie = () => (
  <Movie3D duration={2.4} camera={[0, 0.1, 9.6]} caption={() => 'Common pieces stay whole; rarer text is built from smaller known pieces'}>
    <Rows mode="subword" />
  </Movie3D>
);
export function ByteMovie() {
  const [b, setB] = useState(true);
  return (
    <Movie3D key={String(b)} duration={2.4} camera={[0, 0.1, 9.6]} caption={() => (b ? 'Each Telugu letter needs 3 bytes in UTF-8; English letters need 1' : 'The same text counted in code points')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Unit">
          <button type="button" aria-pressed={!b} onClick={() => setB(false)}>code points</button>
          <button type="button" aria-pressed={b} onClick={() => setB(true)}>UTF-8 bytes</button>
        </div>
      }>
      <Rows mode={b ? 'byte' : 'char'} />
    </Movie3D>
  );
}

/* ---------- 6. side by side ---------- */
function ColumnsScene({ hl }: { hl: Mode | null }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.2, 1.8));
  const mx = Math.max(...MODES.map((m) => total(m)));
  return (
    <group position={[0, -1.85, 0]}>
      <mesh position={[0, -0.05, 0]}><boxGeometry args={[9, 0.1, 1.6]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      {MODES.map((m, i) => {
        const x = -3.3 + i * 2.2;
        let base = 0;
        const on = !hl || hl === m;
        return (
          <group key={m} position={[x, 0, 0]}>
            {count(m).map((c, r) => {
              const h = (c / mx) * 3.6 * g;
              const y0 = base; base += h;
              return (
                <mesh key={r} position={[0, y0 + h / 2, 0]}>
                  <boxGeometry args={[1.2, Math.max(0.001, h), 0.7]} />
                  <meshStandardMaterial color={LINES[r].color} transparent opacity={on ? 1 : 0.25} />
                </mesh>
              );
            })}
            <Label position={[0, base + 0.25, 0]} size={0.2} color={on ? '#0f172a' : '#94a3b8'}>{String(total(m))}</Label>
            <Label position={[0, -0.32, 0.5]} size={0.14} color={on ? MODE_COLOR[m] : '#94a3b8'}>{m === 'char' ? 'characters' : m === 'byte' ? 'bytes' : m === 'word' ? 'words' : 'sub-words'}</Label>
          </group>
        );
      })}
      {LINES.map((l, r) => <Label key={r} position={[-4.6 + r * 1.2, 4.1, 0]} size={0.14} color={l.color} anchorX="left">{`■ ${l.name}`}</Label>)}
    </group>
  );
}
export function ColumnsMovie() {
  const [hl, setHl] = useState<Mode | null>(null);
  return (
    <Movie3D duration={2} camera={[0, 0.1, 9.6]} caption={() => 'Same text, four tokenizers: from 4 to 42 tokens'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Highlight">
          <button type="button" aria-pressed={hl === null} onClick={() => setHl(null)}>all</button>
          {MODES.map((k) => <button key={k} type="button" aria-pressed={hl === k} onClick={() => setHl(k)}>{MODE_NAME[k]}</button>)}
        </div>
      }>
      <ColumnsScene hl={hl} />
    </Movie3D>
  );
}

/* ---------- 7. special tokens ---------- */
export function SpecialMovie() {
  const [on, setOn] = useState(true);
  return (
    <Movie3D key={String(on)} duration={2.4} camera={[0, 0.1, 9.6]} caption={() => (on ? 'The chat template wraps the message in role markers: each is ONE reserved token' : 'Just the text, no template')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Template">
          <button type="button" aria-pressed={!on} onClick={() => setOn(false)}>text only</button>
          <button type="button" aria-pressed={on} onClick={() => setOn(true)}>with chat template</button>
        </div>
      }>
      <Rows mode="subword" extra={on ? { pre: '<|user|>', post: '<|assistant|>' } : undefined} />
    </Movie3D>
  );
}

/* ---------- 8. context and cost ---------- */
export const WINDOW = 64;
export const PRICE_PER_M = 2;
export const withTemplate = (m: Mode) => total(m) + 2;
export const cost = (n: number) => (n * PRICE_PER_M) / 1_000_000;
function BudgetScene({ m }: { m: Mode }) {
  const n = withTemplate(m);
  const t = useSceneTime();
  const fill = Math.round(n * ease(seg(t, 0.2, 2)));
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.17} color="#0f172a">{`a tiny ${WINDOW}-token context window`}</Label>
      {Array.from({ length: WINDOW }, (_, i) => (
        <mesh key={i} position={[-4.2 + (i % 16) * 0.56, 1.25 - Math.floor(i / 16) * 0.56, 0]}>
          <boxGeometry args={[0.48, 0.48, 0.16]} />
          <meshStandardMaterial color={i < fill ? MODE_COLOR[m] : '#f1f5f9'} />
        </mesh>
      ))}
      <Label position={[0, -1.15, 0]} size={0.18} color={MODE_COLOR[m]}>{`${MODE_NAME[m]} + 2 role markers = ${n} used · ${WINDOW - n} left for the answer`}</Label>
      <Label position={[0, -1.65, 0]} size={0.17} color="#0f172a">{`cost at an illustrative $${PRICE_PER_M} per million input tokens: ${n} × $${PRICE_PER_M} / 1,000,000 = $${cost(n).toFixed(6)}`}</Label>
      <Label position={[0, -2.15, 0]} size={0.15} color="#475569">{`the same request through the byte tokenizer costs ${(withTemplate('byte') / withTemplate('subword')).toFixed(1)}× the sub-word one`}</Label>
    </group>
  );
}
export function BudgetMovie() {
  const [m, setM] = useState<Mode>('subword');
  return (
    <Movie3D key={m} duration={2.4} camera={[0, 0.1, 9.6]} caption={() => 'Tokens are what you pay for and what fills the window'}
      controls={<ModePills m={m} setM={setM} />}>
      <BudgetScene m={m} />
    </Movie3D>
  );
}

/* ---------- 9. failure → fix → new problem ---------- */
export const RARE = 'Zorblaxian';
const KNOWN_WORDS = ['Hello', 'world', 'the', 'cat'];
const RARE_PIECES = ['Zor', 'bl', 'ax', 'ian'];
type Fallback = 'word' | 'subword' | 'byte';
function RareScene({ f }: { f: Fallback }) {
  const t = useSceneTime();
  const pieces = f === 'word' ? [RARE] : f === 'subword' ? RARE_PIECES : Array.from(enc.encode(RARE)).map(String);
  const known = f !== 'word' || KNOWN_WORDS.includes(RARE);
  const go = ease(seg(t, 0.3, 2.2));
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.17} color="#0f172a">{`a brand-new word: "${RARE}"`}</Label>
      <mesh position={[0, 0.4, 0]}><boxGeometry args={[0.12, 2.0, 1.2]} /><meshStandardMaterial color={known ? '#16a34a' : '#dc2626'} transparent opacity={0.55} /></mesh>
      <Label position={[0, 1.6, 0]} size={0.14} color={known ? '#15803d' : '#b91c1c'}>{known ? 'vocabulary gate: every piece is known' : 'vocabulary gate: not in the word list'}</Label>
      {pieces.map((p, i) => {
        const n = pieces.length;
        const w = Math.min(2.6, 4 / n - 0.05);
        const blocked = !known;
        const x0 = -4.3 + w / 2 + i * (w + 0.05);
        const x = blocked ? Math.min(x0 + go * 3, -0.8) : x0 + go * 4.6;
        return (
          <group key={i} position={[x, 0.4, 0]}>
            <RoundedBox args={[w, 0.55, 0.18]} radius={0.06}><meshStandardMaterial color={blocked ? '#fecaca' : f === 'byte' ? '#fee2e2' : '#ede9fe'} /></RoundedBox>
            <Label position={[0, 0, 0.12]} size={w < 0.4 ? 0.1 : 0.15} color="#0f172a">{p}</Label>
          </group>
        );
      })}
      <Label position={[0, -1.2, 0]} size={0.18} color={!known ? '#b91c1c' : f === 'byte' ? '#b45309' : '#6d28d9'}>
        {!known ? 'PROBLEM: no id for it, so it becomes [UNK] and its meaning is lost'
          : f === 'subword' ? `FIX: built from ${pieces.length} known pieces, nothing is lost`
            : `ALWAYS WORKS, but ${pieces.length} tokens for one word: the sequence gets long`}
      </Label>
    </group>
  );
}
export function RareMovie() {
  const [f, setF] = useState<Fallback>('word');
  return (
    <Movie3D key={f} duration={2.6} camera={[0, 0.1, 9.6]} caption={() => (f === 'word' ? 'Problem: a word the vocabulary never saw' : f === 'subword' ? 'Fix: split into known sub-word pieces' : 'Byte fallback: can spell anything, at a length cost')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Strategy">
          {(['word', 'subword', 'byte'] as Fallback[]).map((k) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)}>{k === 'word' ? 'whole word' : k === 'subword' ? 'sub-words' : 'byte fallback'}</button>)}
        </div>
      }>
      <RareScene f={f} />
    </Movie3D>
  );
}

/* ---------- 10. measure your real workload ---------- */
export const WORKLOADS = [
  { name: 'English request', text: 'My order has not arrived yet, can you check it?' },
  { name: 'Telugu request', text: 'నా ఆర్డర్ ఇంకా రాలేదు' },
  { name: 'Python snippet', text: 'def area(r):\n    return 3.14 * r * r' },
  { name: 'Order number', text: '4839201758392017' },
];
export const wl = WORKLOADS.map((w) => ({ ...w, words: w.text.split(/\s+/).filter(Boolean).length, chars: [...w.text].length, bytes: enc.encode(w.text).length }));
function WorkloadScene({ k }: { k: number }) {
  const mx = Math.max(...wl.map((w) => w.bytes));
  return (
    <group position={[0, -1.9, 0]}>
      {wl.map((w, i) => {
        const x = -3.3 + i * 2.2;
        const on = i === k;
        return (
          <group key={i} position={[x, 0, 0]}>
            {(['words', 'chars', 'bytes'] as const).map((u, j) => {
              const h = (w[u] / mx) * 3.4;
              const col = u === 'words' ? '#f59e0b' : u === 'chars' ? '#0ea5e9' : '#ef4444';
              return (
                <group key={u} position={[-0.45 + j * 0.45, 0, 0]}>
                  <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.38, Math.max(0.01, h), 0.4]} /><meshStandardMaterial color={col} transparent opacity={on ? 1 : 0.3} /></mesh>
                  <Label position={[0, h + 0.18, 0]} size={0.12} color={on ? '#0f172a' : '#94a3b8'}>{String(w[u])}</Label>
                </group>
              );
            })}
            <Label position={[0, -0.3, 0.3]} size={0.13} color={on ? '#0f172a' : '#94a3b8'}>{w.name}</Label>
          </group>
        );
      })}
      <Label position={[0, 4.15, 0]} size={0.14} color="#475569">orange = words · blue = characters · red = UTF-8 bytes</Label>
      <Label position={[0, 3.8, 0]} size={0.15} color="#0f172a">{`"${wl[k].text.replace('\n', ' ⏎ ')}"`}</Label>
    </group>
  );
}
export function WorkloadMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D duration={1} camera={[0, 0.1, 9.6]} caption={() => `${wl[k].name}: ${wl[k].words} words, ${wl[k].chars} characters, ${wl[k].bytes} bytes. Measure with the real tokenizer.`}
      controls={
        <div className="lsn-pills" role="group" aria-label="Workload">
          {wl.map((w, i) => <button key={i} type="button" aria-pressed={k === i} onClick={() => setK(i)}>{w.name}</button>)}
        </div>
      }>
      <WorkloadScene k={k} />
    </Movie3D>
  );
}
