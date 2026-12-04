/**
 * Byte-pair encoding, computed for real on a tiny corpus.
 * Corpus: low ×5, lower ×2, newest ×6, widest ×3 (word frequencies), every word ends with "_" (end of word).
 */
import { RoundedBox } from '@react-three/drei';
import { useMemo, useState, type ReactElement } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Halo, PulseRing } from '../fx';

export const CORPUS: { word: string; n: number }[] = [
  { word: 'low', n: 5 }, { word: 'lower', n: 2 }, { word: 'newest', n: 6 }, { word: 'widest', n: 3 },
];
type Seg = string[];
export interface BpeState { segs: Seg[]; vocab: string[]; merges: [string, string][]; pairs: { a: string; b: string; count: number }[] }

function countPairs(segs: Seg[]) {
  const m = new Map<string, number>();
  segs.forEach((s, w) => { for (let i = 0; i < s.length - 1; i++) { const k = `${s[i]}\u0000${s[i + 1]}`; m.set(k, (m.get(k) ?? 0) + CORPUS[w].n); } });
  return [...m.entries()].map(([k, count]) => { const [a, b] = k.split('\u0000'); return { a, b, count }; })
    .sort((x, y) => y.count - x.count || (x.a + x.b).localeCompare(y.a + y.b));
}
const applyMerge = (s: Seg, a: string, b: string): Seg => {
  const out: Seg = [];
  for (let i = 0; i < s.length; i++) { if (i < s.length - 1 && s[i] === a && s[i + 1] === b) { out.push(a + b); i++; } else out.push(s[i]); }
  return out;
};
/** state after k merges */
export function bpe(k: number): BpeState {
  let segs: Seg[] = CORPUS.map((c) => [...c.word.split(''), '_']);
  const vocab = [...new Set(segs.flat())].sort();
  const merges: [string, string][] = [];
  for (let i = 0; i < k; i++) {
    const p = countPairs(segs)[0];
    if (!p || p.count < 2) break;
    merges.push([p.a, p.b]); vocab.push(p.a + p.b);
    segs = segs.map((s) => applyMerge(s, p.a, p.b));
  }
  return { segs, vocab, merges, pairs: countPairs(segs) };
}
/** encode a new word by replaying merges in learned order */
export function encode(word: string, merges: [string, string][]) {
  let s: Seg = [...word.split(''), '_'];
  const trace: Seg[] = [s];
  for (const [a, b] of merges) { const n = applyMerge(s, a, b); if (n.length !== s.length) { s = n; trace.push(s); } }
  return { pieces: s, trace };
}
export const tokensUsed = (st: BpeState) => st.segs.reduce((acc, s, w) => acc + s.length * CORPUS[w].n, 0);
const PIECE_COL = (p: string) => (p.length === 1 ? '#dbeafe' : p.length === 2 ? '#bbf7d0' : p.length === 3 ? '#fde68a' : '#fbcfe8');

/* ---------- visuals ---------- */
const ROW_Y = (w: number) => 1.35 - w * 0.78;
function Tile({ text, x, y, w, hl = false, scale = 1 }: { text: string; x: number; y: number; w: number; hl?: boolean; scale?: number }) {
  return (
    <group position={[x, y, 0]} scale={scale}>
      {hl && <Halo position={[0, 0, -0.15]} size={w + 0.9} color="#f59e0b" />}
      <RoundedBox args={[w - 0.06, 0.48, 0.2]} radius={0.07}>
        <meshPhysicalMaterial color={hl ? '#f59e0b' : PIECE_COL(text)} clearcoat={1} roughness={0.3} />
      </RoundedBox>
      <Label position={[0, 0, 0.14]} size={0.2} color="#0f172a">{text}</Label>
    </group>
  );
}
const CH = 0.36;
function Row({ seg, y, hlPair, x0 = -3.0, fuse = 0 }: { seg: Seg; y: number; hlPair?: [string, string]; x0?: number; fuse?: number }) {
  let x = x0;
  const items: ReactElement[] = [];
  for (let i = 0; i < seg.length; i++) {
    const isPair = hlPair && i < seg.length - 1 && seg[i] === hlPair[0] && seg[i + 1] === hlPair[1];
    if (isPair) {
      const wa = seg[i].length * CH + 0.18, wb = seg[i + 1].length * CH + 0.18;
      const gap = 0.06 * (1 - ease(fuse));
      items.push(<Tile key={i} text={seg[i]} x={x + wa / 2} y={y} w={wa} hl />);
      items.push(<Tile key={i + 1} text={seg[i + 1]} x={x + wa + gap + wb / 2 - ease(fuse) * 0.0} y={y} w={wb} hl />);
      x += wa + wb + gap; i++;
    } else {
      const w = seg[i].length * CH + 0.18;
      items.push(<Tile key={i} text={seg[i]} x={x + w / 2} y={y} w={w} />);
      x += w;
    }
  }
  return <group>{items}</group>;
}
function CorpusLabels() {
  return (
    <group>
      {CORPUS.map((c, w) => (
        <group key={c.word}>
          <Label position={[-3.3, ROW_Y(w), 0]} size={0.2} color="#334155" anchorX="right">{c.word}</Label>
          <Label position={[-3.3, ROW_Y(w) - 0.27, 0]} size={0.13} color="#64748b" anchorX="right">{`× ${c.n}`}</Label>
        </group>
      ))}
      <Label position={[-4.2, 1.95, 0]} size={0.16} color="#334155">training words</Label>
    </group>
  );
}
function PairTable({ st, top = 6, hl = 0 }: { st: BpeState; top?: number; hl?: number }) {
  return (
    <group position={[3.6, 1.65, 0]}>
      <Label position={[0, 0.3, 0]} size={0.17} color="#334155">pair counts (× word frequency)</Label>
      {st.pairs.slice(0, top).map((p, i) => (
        <group key={p.a + p.b} position={[0, -i * 0.36, 0]}>
          <RoundedBox args={[2.1, 0.3, 0.06]} radius={0.05}><meshStandardMaterial color={i === 0 && hl ? '#fde68a' : '#f8fafc'} /></RoundedBox>
          <Label position={[-0.55, 0, 0.06]} size={0.15} color="#0f172a">{`${p.a} + ${p.b}`}</Label>
          <Label position={[0.75, 0, 0.06]} size={0.15} color={i === 0 ? '#b45309' : '#475569'}>{String(p.count)}</Label>
        </group>
      ))}
    </group>
  );
}

/* ---------- 1. why not words or characters ---------- */
function UnitsScene({ mode }: { mode: 'word' | 'char' }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.4, 1.6));
  const words = ['low', 'lower', 'newest', 'widest'];
  return (
    <group>
      {words.map((w, i) => {
        const pieces = mode === 'word' ? [w] : w.split('');
        let x = -2.8;
        return (
          <group key={w}>
            {pieces.map((p, j) => { const wd = p.length * CH + 0.18; const el = <Tile key={j} text={p} x={x + wd / 2} y={ROW_Y(i) + 0.2} w={wd} scale={a} />; x += wd; return el; })}
          </group>
        );
      })}
      <group position={[0, -1.85, 0]}>
        <Label position={[-2.6, 0.25, 0]} size={0.17} color="#334155">{'new word: "lowest"'}</Label>
        {mode === 'word'
          ? <Tile text="[UNK]" x={-0.6} y={0.25} w={1.2} hl />
          : 'lowest'.split('').map((c, j) => <Tile key={j} text={c} x={-1.2 + j * 0.56} y={0.25} w={0.54} />)}
      </group>
      <group position={[3.3, 1.3, 0]}>
        {mode === 'word' ? (
          <>
            <Label position={[0, 0.3, 0]} size={0.2} color="#b91c1c">whole words</Label>
            <Label position={[0, -0.05, 0]} size={0.15} color="#334155">short sequences, but the vocabulary</Label>
            <Label position={[0, -0.3, 0]} size={0.15} color="#334155">must list every word (millions)</Label>
            <Label position={[0, -0.6, 0]} size={0.15} color="#b91c1c">unseen word → [UNK]: meaning lost</Label>
          </>
        ) : (
          <>
            <Label position={[0, 0.3, 0]} size={0.2} color="#b91c1c">single characters</Label>
            <Label position={[0, -0.05, 0]} size={0.15} color="#334155">tiny vocabulary, never unknown,</Label>
            <Label position={[0, -0.3, 0]} size={0.15} color="#334155">but sequences get ~4× longer</Label>
            <Label position={[0, -0.6, 0]} size={0.15} color="#b91c1c">→ attention cost grows with length²</Label>
          </>
        )}
      </group>
    </group>
  );
}
export function UnitsMovie() {
  const [mode, setMode] = useState<'word' | 'char'>('word');
  return (
    <Movie3D key={mode} duration={2.4} camera={[0, 0.3, 10]} caption={() => (mode === 'word' ? 'One token per word: an unknown word has no entry at all' : 'One token per character: nothing is unknown, but everything is long')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Unit">
          <button type="button" aria-pressed={mode === 'word'} onClick={() => setMode('word')}>Whole words</button>
          <button type="button" aria-pressed={mode === 'char'} onClick={() => setMode('char')}>Characters</button>
        </div>
      }>
      <UnitsScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 2-5. the BPE training loop ---------- */
function MergeScene({ k, phase }: { k: number; phase: 'count' | 'merge' | 'state' }) {
  const t = useSceneTime();
  const before = useMemo(() => bpe(k), [k]);
  const after = useMemo(() => bpe(k + 1), [k]);
  const best = before.pairs[0];
  const fuse = phase === 'merge' ? seg(t, 1.2, 2.4) : 0;
  const showAfter = phase === 'merge' && t > 2.6;
  const st = showAfter ? after : before;
  return (
    <group>
      <CorpusLabels />
      {st.segs.map((s, w) => <Row key={w} seg={s} y={ROW_Y(w)} hlPair={!showAfter && phase !== 'state' ? [best.a, best.b] : undefined} fuse={fuse} />)}
      {showAfter && st.segs.map((s, w) => s.includes(best.a + best.b) && <PulseRing key={w} position={[-1.4, ROW_Y(w), -0.1]} color="#f59e0b" radius={0.5} />)}
      <PairTable st={st} hl={phase !== 'state' && !showAfter ? 1 : 0} />
      <group position={[0, -2.05, 0]}>
        <Label position={[-1.2, 0, 0]} size={0.18} color="#334155">{`merges learned: ${showAfter ? k + 1 : k}`}</Label>
        <Label position={[1.4, 0, 0]} size={0.18} color="#2563eb">{`vocabulary: ${st.vocab.length}`}</Label>
        <Label position={[3.7, 0, 0]} size={0.18} color="#b91c1c">{`tokens in corpus: ${tokensUsed(st)}`}</Label>
      </group>
      {phase === 'merge' && <Label position={[0, 2.35, 0]} size={0.17} color="#b45309">{showAfter ? `new vocabulary entry "${(best.a + best.b)}" replaces every ${best.a} + ${best.b}` : `most frequent pair: ${best.a} + ${best.b} (${best.count} times)`}</Label>}
    </group>
  );
}
export function StartMovie() {
  return (
    <Movie3D duration={2} camera={[0, 0.3, 10]} caption={() => 'Start: every word split into single characters plus an end-of-word mark _. Count every neighbouring pair'}>
      <MergeScene k={0} phase="state" />
    </Movie3D>
  );
}
export function FirstMergeMovie() {
  return (
    <Movie3D duration={4.6} camera={[0, 0.3, 10]} caption={(t) => (t < 1.2 ? 'The top of the count table is the pair to merge' : t < 2.6 ? 'Glue those two pieces together everywhere they appear' : 'Recount: the table changes because the pieces changed')}>
      <MergeScene k={0} phase="merge" />
    </Movie3D>
  );
}
export function LoopMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={4.6} camera={[0, 0.3, 10]} caption={() => `Merge number ${k + 1}: count, take the top pair, glue it everywhere, recount`}
      controls={
        <label className="m3d-range">merges done so far <b>{k}</b>
          <input type="range" min={0} max={9} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
        </label>
      }>
      <MergeScene k={k} phase="merge" />
    </Movie3D>
  );
}

/* ---------- 6. trade-off: vocabulary size vs sequence length ---------- */
function TradeScene() {
  const t = useSceneTime();
  const data = useMemo(() => Array.from({ length: 11 }, (_, k) => { const s = bpe(k); return { k, v: s.vocab.length, n: tokensUsed(s) }; }), []);
  const g = ease(seg(t, 0.3, 2.5));
  const mxN = data[0].n, mxV = data[10].v;
  return (
    <group>
      {data.map((d, i) => (
        <group key={i} position={[-4.2 + i * 0.58, -1.8, 0]}>
          <mesh position={[-0.12, (d.n / mxN) * 3 * g / 2, 0]}><boxGeometry args={[0.2, Math.max(0.01, (d.n / mxN) * 3 * g), 0.2]} /><meshPhysicalMaterial color="#ef4444" clearcoat={1} /></mesh>
          <mesh position={[0.12, (d.v / mxV) * 3 * g / 2, 0]}><boxGeometry args={[0.2, Math.max(0.01, (d.v / mxV) * 3 * g), 0.2]} /><meshPhysicalMaterial color="#2563eb" clearcoat={1} /></mesh>
          <Label position={[0, -0.22, 0]} size={0.13} color="#475569">{String(d.k)}</Label>
          {g > 0.95 && <Label position={[-0.12, (d.n / mxN) * 3 + 0.16, 0]} size={0.11} color="#b91c1c">{String(d.n)}</Label>}
          {g > 0.95 && <Label position={[0.14, (d.v / mxV) * 3 + 0.16, 0]} size={0.11} color="#1d4ed8">{String(d.v)}</Label>}
        </group>
      ))}
      <Label position={[-1.3, -2.35, 0]} size={0.15} color="#334155">number of merges</Label>
      <group position={[3.3, 2.2, 0]}>
        <Label position={[0, 0.3, 0]} size={0.17} color="#b91c1c">red: tokens to store the corpus</Label>
        <Label position={[0, 0, 0]} size={0.17} color="#1d4ed8">blue: vocabulary size</Label>
        <Label position={[0, -0.35, 0]} size={0.14} color="#475569">every merge: +1 vocabulary entry,</Label>
        <Label position={[0, -0.6, 0]} size={0.14} color="#475569">fewer tokens per text</Label>
        <Label position={[0, -0.95, 0]} size={0.14} color="#475569">GPT-2: 50,257 · Llama 3: 128,256</Label>
      </group>
    </group>
  );
}
export function TradeMovie() {
  return (
    <Movie3D duration={3} camera={[0, 0.3, 10]} caption={() => 'More merges = a bigger vocabulary and shorter sequences. Training stops at a chosen vocabulary size'}>
      <TradeScene />
    </Movie3D>
  );
}

/* ---------- 7. encode a new word ---------- */
function EncodeScene({ word }: { word: string }) {
  const t = useSceneTime();
  const st = useMemo(() => bpe(10), []);
  const { trace, pieces } = useMemo(() => encode(word, st.merges), [word, st]);
  const k = Math.min(trace.length - 1, Math.floor(seg(t, 0.5, 0.5 + trace.length * 0.9) * trace.length));
  return (
    <group>
      <Label position={[0, 2.3, 0]} size={0.18} color="#334155">{`encode "${word}" by replaying the learned merges, in the order they were learned`}</Label>
      {trace.slice(0, k + 1).map((s, i) => (
        <group key={i}>
          <Row seg={s} y={1.6 - i * 0.62} x0={-3.4} />
          <Label position={[-3.6, 1.6 - i * 0.62, 0]} size={0.13} color="#64748b" anchorX="right">{i === 0 ? 'start' : `step ${i}`}</Label>
        </group>
      ))}
      <group position={[3.4, 1.5, 0]}>
        <Label position={[0, 0.3, 0]} size={0.16} color="#334155">learned merge list</Label>
        {st.merges.map(([a, b], i) => <Label key={i} position={[0, -i * 0.27, 0]} size={0.13} color="#475569">{`${i + 1}. ${a} + ${b}`}</Label>)}
      </group>
      {k === trace.length - 1 && <Label position={[-1.0, -2.2, 0]} size={0.2} color="#15803d">{`${pieces.length} tokens: ${pieces.map((p) => p).join(' | ')}`}</Label>}
    </group>
  );
}
export function EncodeMovie() {
  const [word, setWord] = useState('lowest');
  return (
    <Movie3D key={word} duration={7} camera={[0, 0.3, 10]} caption={() => 'A word never seen in training is still built from known pieces: no unknown token'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Word to encode">
          {['lowest', 'newer', 'wider', 'slowest'].map((w) => <button key={w} type="button" aria-pressed={word === w} onClick={() => setWord(w)}>{w}</button>)}
        </div>
      }>
      <EncodeScene word={word} />
    </Movie3D>
  );
}

/* ---------- 8. pieces become ids ---------- */
function IdScene() {
  const t = useSceneTime();
  const st = useMemo(() => bpe(10), []);
  const { pieces } = useMemo(() => encode('lowest', st.merges), [st]);
  const ids = pieces.map((p) => st.vocab.indexOf(p));
  const a = ease(seg(t, 1.2, 2.6));
  return (
    <group>
      <group position={[-1.6, 0.4, 0]}>
        <Label position={[0, 1.85, 0]} size={0.16} color="#334155">{`vocabulary (${st.vocab.length} entries)`}</Label>
        {st.vocab.map((v, i) => {
          const col = Math.floor(i / 9), row = i % 9;
          const hit = ids.includes(i);
          return (
            <group key={v} position={[-1.6 + col * 1.6, 1.5 - row * 0.36, 0]}>
              <RoundedBox args={[1.45, 0.3, 0.06]} radius={0.05}><meshStandardMaterial color={hit && a > 0.5 ? '#fde68a' : '#f8fafc'} /></RoundedBox>
              <Label position={[-0.5, 0, 0.05]} size={0.13} color="#64748b">{String(i)}</Label>
              <Label position={[0.15, 0, 0.05]} size={0.14} color="#0f172a">{v}</Label>
            </group>
          );
        })}
      </group>
      <group position={[3.3, 0.6, 0]}>
        {pieces.map((p, i) => (
          <group key={i} position={[(i - (pieces.length - 1) / 2) * 0.95, 0.6, 0]}>
            <Tile text={p} x={0} y={0} w={0.85} />
            <Label position={[0, -0.5, 0]} size={0.22} color="#b45309">{a > 0.5 ? String(ids[i]) : '?'}</Label>
          </group>
        ))}
        <Label position={[0, -0.6, 0]} size={0.16} color="#334155">{a > 0.9 ? `"lowest" → [${ids.join(', ')}]` : 'look each piece up'}</Label>
        <Label position={[0, -1.0, 0]} size={0.14} color="#64748b">the model only ever sees these integers</Label>
      </group>
    </group>
  );
}
export function IdMovie() {
  return (
    <Movie3D duration={3.4} camera={[0, 0.3, 10]} caption={() => 'Each piece is replaced by its row number in the vocabulary: the token ID'}>
      <IdScene />
    </Movie3D>
  );
}
