import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState, type ReactNode } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Label } from '../parts';

type Word = { text: string; count: number };
type Merge = { left: string; right: string; token: string; count: number };
const BASE: Word[] = [
  { text: 'sunset', count: 4 },
  { text: 'sunsets', count: 2 },
  { text: 'sunrise', count: 3 },
  { text: 'sunlit', count: 1 },
  { text: 'sunbeam', count: 2 },
];
const TARGETS = ['sunbeams', 'sunsetter'];
const f0 = (n: number) => Math.round(n).toString();
const PALETTE = ['#bfdbfe', '#ddd6fe', '#bbf7d0', '#fde68a', '#fecaca', '#bae6fd'];

function symbols(text: string) { return Array.from(text); }
function initialAlphabet(words: Word[]) {
  return [...new Set(words.flatMap((word) => symbols(word.text)))];
}
function pairCounts(words: Word[], rows: string[][]) {
  const counts = new Map<string, Merge>();
  rows.forEach((row, index) => {
    for (let i = 0; i + 1 < row.length; i++) {
      const left = row[i], right = row[i + 1], key = `${left}\u0000${right}`;
      const old = counts.get(key);
      counts.set(key, { left, right, token: left + right, count: (old?.count ?? 0) + words[index].count });
    }
  });
  return [...counts.values()].sort((a, b) => b.count - a.count || a.left.localeCompare(b.left) || a.right.localeCompare(b.right));
}
function applyMerge(row: string[], merge: Merge) {
  const next: string[] = [];
  for (let i = 0; i < row.length; i++) {
    if (row[i] === merge.left && row[i + 1] === merge.right) {
      next.push(merge.token);
      i++;
    } else next.push(row[i]);
  }
  return next;
}
function train(words: Word[], limit = 16) {
  const rows = words.map((word) => symbols(word.text));
  const merges: Merge[] = [];
  for (let i = 0; i < limit; i++) {
    const best = pairCounts(words, rows)[0];
    if (!best || best.count < 1) break;
    rows.forEach((row, j) => { rows[j] = applyMerge(row, best); });
    merges.push(best);
  }
  return { rows, merges, alphabet: initialAlphabet(words) };
}
function segmentWithMerges(text: string, merges: Merge[]) {
  let row = symbols(text);
  merges.forEach((merge) => { row = applyMerge(row, merge); });
  return row;
}
function stateFor(rounds: number, sunbeamCount = BASE[4].count) {
  const words = BASE.map((word, i) => i === 4 ? { ...word, count: sunbeamCount } : word);
  const learned = train(words);
  const applied = Math.max(0, Math.min(rounds, learned.merges.length));
  const rows = words.map((word) => segmentWithMerges(word.text, learned.merges.slice(0, applied)));
  const tokenTotal = rows.reduce((sum, row, i) => sum + row.length * words[i].count, 0);
  const vocab = [...learned.alphabet, ...learned.merges.slice(0, applied).map((merge) => merge.token)];
  return { words, learned, rows, tokenTotal, vocab, applied };
}
function encode(text: string, merges: Merge[]) { return segmentWithMerges(text, merges); }
function idsFor(words: Word[], merges: Merge[]) {
  const vocab = [...initialAlphabet(words), ...merges.map((merge) => merge.token)];
  return new Map(vocab.map((token, id) => [token, id]));
}

function PieceRow({ word, pieces, count, y, focus, highlight, pairToHighlight }: { word: string; pieces: string[]; count: number; y: number; focus?: boolean; highlight?: string; pairToHighlight?: [string, string] }) {
  const widths = pieces.map((piece) => Math.max(0.34, Math.min(0.92, 0.18 + piece.length * 0.105)));
  const gaps = 0.07;
  let cursor = -3.72;
  const tokens = pieces.map((piece, i) => {
    const w = widths[i], x = cursor + w / 2;
    cursor += w + gaps;
    return { piece, x, w, i };
  });
  const focusIndex = highlight ? pieces.lastIndexOf(highlight) : -1;
  const pairIndex = pairToHighlight ? pieces.findIndex((piece, i) => piece === pairToHighlight[0] && pieces[i + 1] === pairToHighlight[1]) : -1;
  return (
    <group>
      <Label position={[-4.45, y, 0.15]} size={0.18} color={focus ? '#b45309' : '#334155'} anchorX="left">{word}</Label>
      {tokens.map(({ piece, x, w, i }) => {
        const hot = i === focusIndex || (pairIndex >= 0 && (i === pairIndex || i === pairIndex + 1));
        return (
          <group key={`${word}-${i}`}>
            <RoundedBox args={[w, 0.42, 0.18]} radius={0.06} position={[x, y, 0]}>
              <meshPhysicalMaterial color={hot ? '#fcd34d' : PALETTE[(piece.length - 1) % PALETTE.length]} roughness={0.34} clearcoat={0.6} />
            </RoundedBox>
            <Label position={[x, y, 0.13]} size={Math.min(0.2, 0.3 / Math.max(1, piece.length / 3))} color="#172554">{piece}</Label>
          </group>
        );
      })}
      <Label position={[3.6, y, 0]} size={0.18} color="#64748b" anchorX="left">{`× ${count}`}</Label>
    </group>
  );
}

function CorpusScene({ rounds = 0, sunbeamCount = BASE[4].count, target, mode = 'corpus', focusIndex = -1 }: {
  rounds?: number; sunbeamCount?: number; target?: string; mode?: 'corpus' | 'vocabulary' | 'bpe' | 'ids'; focusIndex?: number;
}) {
  const state = stateFor(rounds, sunbeamCount);
  const lastMerge = state.learned.merges[state.applied - 1];
  const nextMerge = state.learned.merges[state.applied];
  const targetPieces = target ? encode(target, state.learned.merges.slice(0, state.applied)) : [];
  const idMap = idsFor(state.words, state.learned.merges.slice(0, state.applied));
  const chars = target ? symbols(target).length : 0;
  const isUnseen = target ? !state.words.some((word) => word.text === target) : false;
  const tokenSavings = target ? chars - targetPieces.length : 0;
  const focus = mode === 'bpe' && nextMerge;
  const pairRowIndex = focus ? state.rows.findIndex((row) => row.some((piece, j) => piece === focus.left && row[j + 1] === focus.right)) : -1;

  return (
    <group>
      <Label position={[-3.0, 2.12, 0]} size={0.22} color="#1e3a8a" anchorX="left">training corpus · pieces update as merges are learned</Label>
      {state.words.map((word, i) => (
        <PieceRow key={word.text} word={word.text} pieces={state.rows[i]} count={word.count} y={1.55 - i * 0.62} focus={focusIndex === i} highlight={lastMerge?.token} pairToHighlight={focus && i === pairRowIndex ? [focus.left, focus.right] : undefined} />
      ))}
      <Line points={[[2.85, 1.88, 0], [2.85, -1.45, 0]]} color="#cbd5e1" lineWidth={1.2} />
      <Label position={[3.1, 1.5, 0]} size={0.16} color="#475569" anchorX="left">{mode === 'vocabulary' ? 'character vocabulary' : 'vocabulary'}</Label>
      <Label position={[3.1, 1.16, 0]} size={0.23} color="#1d4ed8" anchorX="left">{`${f0(state.vocab.length)} pieces`}</Label>
      <Label position={[3.1, 0.65, 0]} size={0.16} color="#475569" anchorX="left">weighted corpus tokens</Label>
      <Label position={[3.1, 0.31, 0]} size={0.23} color="#b91c1c" anchorX="left">{`${f0(state.tokenTotal)}`}</Label>
      {state.applied === 0 && <Label position={[3.1, -0.2, 0]} size={0.15} color="#64748b" anchorX="left">one character per piece</Label>}
      {lastMerge && <Label position={[3.1, -0.2, 0]} size={0.15} color="#15803d" anchorX="left">{`last: ${lastMerge.token}`}</Label>}
      {focus && <Label position={[3.1, -0.58, 0]} size={0.15} color="#b45309" anchorX="left">{`next pair: ${focus.left} + ${focus.right}`}</Label>}
      {focus && <Label position={[3.1, -0.88, 0]} size={0.15} color="#b45309" anchorX="left">{`count = ${focus.count}`}</Label>}
      {mode === 'vocabulary' && (
        <group>
          <Label position={[-3.15, -1.72, 0]} size={0.15} color="#b91c1c" anchorX="left">{`whole-word vocabulary: ${state.words.length} entries · ${isUnseen ? 'no entry for ' + target : 'known word'}`}</Label>
          <Label position={[-3.15, -2.04, 0]} size={0.15} color="#1d4ed8" anchorX="left">{`character fallback: ${chars} pieces for ${target}`}</Label>
        </group>
      )}
      {mode === 'bpe' && <Label position={[-3.15, -2.03, 0]} size={0.15} color="#475569" anchorX="left">pair frequencies include each word’s × count</Label>}
      {target && (mode === 'ids' || mode === 'corpus') && (
        <group>
          <Label position={[-3.4, -1.86, 0]} size={0.17} color="#334155" anchorX="left">{`${target} → ${targetPieces.length} pieces${isUnseen ? ' · unseen word' : ''}${tokenSavings > 0 ? ` · ${f0(tokenSavings)} fewer than characters` : ''}`}</Label>
          {mode === 'ids' && targetPieces.map((piece, i) => {
            const x = -2.5 + i * 1.1;
            return <group key={`${piece}-${i}`}><Label position={[x, -2.12, 0]} size={0.16} color="#1d4ed8">{piece}</Label><Label position={[x, -2.34, 0]} size={0.14} color="#475569">{`ID ${idMap.get(piece) ?? '—'}`}</Label></group>;
          })}
        </group>
      )}
    </group>
  );
}

function StaticMovie({ rounds, caption, target, mode, sunbeamCount, controls, duration = 4.5 }: {
  rounds: number; caption: string | ((t: number) => string); target?: string; mode?: 'corpus' | 'vocabulary' | 'bpe' | 'ids'; sunbeamCount?: number; controls?: ReactNode; duration?: number;
}) {
  return <Movie3D duration={duration} camera={[0, 0.4, 10]} caption={typeof caption === 'string' ? () => caption : caption} controls={controls}><CorpusScene rounds={rounds} target={target} mode={mode} sunbeamCount={sunbeamCount} /></Movie3D>;
}

export function WorldMovie() {
  return <StaticMovie rounds={0} mode="corpus" caption={`${BASE.length} rows are distinct word types; × counts how often each appears in training.`} />;
}

export function VocabularyMovie() {
  return <StaticMovie rounds={0} target="sunbeams" mode="vocabulary" caption="A whole-word table has no entry for this unseen word; character pieces can still spell it." />;
}

export function BpeMovie() {
  const rounds = 3;
  return <StaticMovie rounds={rounds} mode="bpe" caption={`The corpus is segmented after ${rounds} computed merges; the next pair is counted from the current rows.`} />;
}

export function MergeMovie() {
  const [rounds, setRounds] = useState(4);
  const max = train(BASE).merges.length;
  const state = stateFor(rounds);
  return <StaticMovie rounds={rounds} mode="corpus" duration={1.5} caption={() => `${rounds} of ${max} merge rules applied · ${state.tokenTotal} weighted corpus tokens · vocabulary ${state.vocab.length}`} controls={<label className="m3d-range">merges learned <b>{rounds}</b><input aria-label="Number of BPE merges" type="range" min={0} max={max} step={1} value={rounds} onChange={(e) => setRounds(Number(e.target.value))} /><span className="m3d-controls__note">The counts are recomputed from the same corpus.</span></label>} />;
}

export function FrequencyMovie() {
  const [count, setCount] = useState(BASE[4].count);
  const rounds = 4;
  const state = stateFor(rounds, count);
  const top = pairCounts(state.words, state.words.map((word) => symbols(word.text)))[0];
  return <StaticMovie rounds={rounds} sunbeamCount={count} mode="corpus" duration={1.5} caption={() => `sunbeam appears ${count} times · ${state.tokenTotal} weighted tokens after ${rounds} merges · first pair: ${top?.left}+${top?.right} (${top?.count})`} controls={<label className="m3d-range">training repeats for “sunbeam” <b>{count}</b><input aria-label="Training frequency of sunbeam" type="range" min={1} max={8} step={1} value={count} onChange={(e) => setCount(Number(e.target.value))} /><span className="m3d-controls__note">Changing frequency retrains the merge order.</span></label>} />;
}

export function EncodeMovie() {
  const [target, setTarget] = useState(TARGETS[0]);
  const rounds = train(BASE).merges.length;
  const pieces = encode(target, train(BASE).merges);
  return <StaticMovie rounds={rounds} target={target} mode="corpus" duration={1.5} caption={() => `${target} → ${pieces.join(' · ')} · ${pieces.length} tokens`} controls={<div className="lsn-pills" role="group" aria-label="Unseen word to encode">{TARGETS.map((word) => <button key={word} type="button" aria-pressed={target === word} onClick={() => setTarget(word)}>{word}</button>)}</div>} />;
}

export function IdMovie() {
  const rounds = train(BASE).merges.length;
  return <StaticMovie rounds={rounds} target="sunbeams" mode="ids" duration={1.5} caption="Each piece gets the integer ID used to look up its embedding row." />;
}

export function RecapMovie() {
  const t = useSceneTime();
  const max = train(BASE).merges.length;
  const rounds = Math.min(max, Math.floor((t / 8) * (max + 1)));
  const state = useMemo(() => stateFor(rounds), [rounds]);
  const caption = t < 1.5 ? 'Start with characters and weighted word counts' : t < 6.4 ? `Learn merge ${Math.max(1, rounds)} of ${max} · vocabulary ${state.vocab.length} · corpus tokens ${state.tokenTotal}` : 'Apply the learned pieces to new text, then look up each token ID';
  return <Movie3D duration={8} loop camera={[0, 0.4, 10]} caption={() => caption}><CorpusScene rounds={rounds} target="sunbeams" mode="ids" /></Movie3D>;
}
