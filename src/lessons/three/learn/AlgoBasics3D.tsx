/**
 * Algorithms & data structures from first principles, on one running example: a vocabulary of 16 words.
 * Linear search, Big-O growth, binary search, a hash map, sorting, a top-k heap and the n×n cost of attention.
 * Every count on the stage is computed by really running the algorithm here.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Pills } from './ml1Plot';

export const WORDS = ['ant', 'bat', 'cat', 'dog', 'eel', 'fox', 'gnu', 'hen', 'ibis', 'jay', 'kiwi', 'lynx', 'mole', 'newt', 'owl', 'pig'];
export const TARGET = 'owl';
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const rr = rng(5);
/** the same 16 words in arrival order (unsorted), as a tokenizer would first collect them */
export const UNSORTED = WORDS.map((w) => ({ w, k: rr() })).sort((a, b) => a.k - b.k).map((x) => x.w);
export const LINEAR_STEPS = UNSORTED.indexOf(TARGET) + 1;

export function binarySteps(arr: string[], target: string) {
  const out: { lo: number; hi: number; mid: number }[] = [];
  let lo = 0, hi = arr.length - 1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; out.push({ lo, hi, mid }); if (arr[mid] === target) break; if (arr[mid] < target) lo = mid + 1; else hi = mid - 1; }
  return out;
}
export const BIN = binarySteps(WORDS, TARGET);
export const BUCKETS = 8;
export const hash = (w: string) => [...w].reduce((s, c) => s + c.charCodeAt(0), 0) % BUCKETS;
export const TABLE = Array.from({ length: BUCKETS }, (_, b) => WORDS.filter((w) => hash(w) === b));

/** comparisons actually made by merge sort and by bubble sort on 16 random numbers */
const nums = Array.from({ length: 16 }, () => Math.floor(rr() * 90) + 10);
export const SORT_INPUT = nums;
export function mergeCount(a: number[]): { out: number[]; c: number } {
  if (a.length < 2) return { out: a, c: 0 };
  const m = a.length >> 1, L = mergeCount(a.slice(0, m)), R = mergeCount(a.slice(m));
  const out: number[] = []; let i = 0, j = 0, c = L.c + R.c;
  while (i < L.out.length && j < R.out.length) { c++; out.push(L.out[i] <= R.out[j] ? L.out[i++] : R.out[j++]); }
  return { out: [...out, ...L.out.slice(i), ...R.out.slice(j)], c };
}
export function bubbleCount(a: number[]) { const x = [...a]; let c = 0; for (let i = 0; i < x.length; i++) for (let j = 0; j < x.length - 1 - i; j++) { c++; if (x[j] > x[j + 1]) [x[j], x[j + 1]] = [x[j + 1], x[j]]; } return c; }
export const MERGE_C = mergeCount(nums).c, BUBBLE_C = bubbleCount(nums);

/** top-3 with a min-heap while scanning 16 candidate scores (the core of beam search) */
export const SCORES = Array.from({ length: 16 }, () => Math.round(rr() * 99));
export const TOPK = 3;
export const HEAP_TRACE = (() => {
  const heap: number[] = []; const trace: number[][] = [];
  for (const s of SCORES) { if (heap.length < TOPK) heap.push(s); else if (s > Math.min(...heap)) heap[heap.indexOf(Math.min(...heap))] = s; trace.push([...heap].sort((a, b) => a - b)); }
  return trace;
})();

const C = { ink: '#0f172a', soft: '#475569', hit: '#16a34a', look: '#ea580c', dim: '#e2e8f0', out: '#94a3b8', acc: '#7c3aed' };
const CW = 0.56;
const cellX = (i: number, n = 16) => -((n - 1) * CW) / 2 + i * CW - 0.4;
function Cell({ x, y, text, color, fill = '#f8fafc', w = CW - 0.06, size = 0.12 }: { x: number; y: number; text: string; color: string; fill?: string; w?: number; size?: number }) {
  return (
    <group position={[x, y, 0]}>
      <mesh><boxGeometry args={[w, 0.5, 0.06]} /><meshStandardMaterial color={fill} /><Edges color={color} /></mesh>
      <Label position={[0, 0, 0.05]} size={size} color={color}>{text}</Label>
    </group>
  );
}

/* 1. linear search: check one word at a time */
function LinearScene() {
  const t = useSceneTime();
  const k = Math.min(LINEAR_STEPS, Math.floor(seg(t, 0.3, 4.2) * LINEAR_STEPS) + 1);
  const found = k >= LINEAR_STEPS && t > 4.2;
  return (
    <group>
      <Label position={[-0.4, 2.0, 0]} size={0.15} color={C.soft}>{`vocabulary of 16 words, in the order they arrived: find "${TARGET}"`}</Label>
      {UNSORTED.map((w, i) => {
        const now = i === k - 1, seen = i < k - 1;
        return <Cell key={w} x={cellX(i)} y={1.3} text={w} color={found && now ? C.hit : now ? C.look : seen ? C.out : C.ink} fill={found && now ? '#dcfce7' : now ? '#ffedd5' : seen ? '#f1f5f9' : '#f8fafc'} />;
      })}
      <Line points={[[cellX(k - 1), 0.9, 0.05], [cellX(k - 1), 0.55, 0.05]]} color={C.look} lineWidth={2.4} />
      <Label position={[cellX(k - 1), 0.35, 0.05]} size={0.14} color={C.look}>{`step ${k}`}</Label>
      <DataCard position={[0, -1.1, 0]} title="linear search" tone="amber"
        rows={['look at each word in turn', `"${TARGET}" found after ${LINEAR_STEPS} looks`, 'worst case: all 16 looks', 'twice the words → twice the work: O(n)']} />
    </group>
  );
}

/* 2. Big-O: how step counts grow with n */
const NS = [16, 256, 4096] as const;
export const growth = (n: number) => [
  { name: 'O(1)', v: 1, eg: 'hash lookup' }, { name: 'O(log n)', v: Math.log2(n), eg: 'binary search' }, { name: 'O(n)', v: n, eg: 'scan a list' },
  { name: 'O(n log n)', v: n * Math.log2(n), eg: 'good sort' }, { name: 'O(n²)', v: n * n, eg: 'all pairs (attention)' },
];
function GrowthScene({ n }: { n: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const rows = growth(n);
  const H = (v: number) => (Math.log10(v + 1) / Math.log10(4096 * 4096 + 1)) * 3.6 * a;
  return (
    <group position={[0, 0.3, 0]}>
      <Line points={[[-4.7, -1.7, 0], [2.0, -1.7, 0]]} color="#64748b" lineWidth={1.4} />
      {rows.map((r, i) => {
        const x = -4.1 + i * 1.4, h = H(r.v);
        return (
          <group key={r.name}>
            <mesh position={[x, -1.7 + h / 2, 0]}><boxGeometry args={[0.8, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color="#c7d2fe" /><Edges color="#4f46e5" /></mesh>
            <Label position={[x, -1.7 + h + 0.2, 0.1]} size={0.13} color={C.ink}>{Math.round(r.v).toLocaleString('en-US')}</Label>
            <Label position={[x, -1.95, 0]} size={0.13} color={C.acc}>{r.name}</Label>
          </group>
        );
      })}
      <DataCard position={[3.7, 0.9, 0]} title={`steps for n = ${n.toLocaleString('en-US')}`} tone="violet"
        rows={['bar height on a log scale', 'O(…) = how steps grow as n grows', 'constants are ignored:', '2n and 5n are both O(n)']} />
    </group>
  );
}

/* 3. binary search on the sorted list */
function BinaryScene() {
  const t = useSceneTime();
  const k = Math.min(BIN.length - 1, Math.floor(seg(t, 0.4, 4.4) * BIN.length));
  const s = BIN[k];
  const done = WORDS[s.mid] === TARGET && t > 4.4;
  return (
    <group>
      <Label position={[-0.4, 2.0, 0]} size={0.15} color={C.soft}>{`the same 16 words, sorted A → Z: find "${TARGET}"`}</Label>
      {WORDS.map((w, i) => {
        const inRange = i >= s.lo && i <= s.hi, mid = i === s.mid;
        return <Cell key={w} x={cellX(i)} y={1.3} text={w} color={mid ? (done ? C.hit : C.look) : inRange ? C.ink : C.out} fill={mid ? (done ? '#dcfce7' : '#ffedd5') : inRange ? '#f8fafc' : '#e2e8f0'} />;
      })}
      <Line points={[[cellX(s.lo) - 0.26, 0.85, 0.05], [cellX(s.hi) + 0.26, 0.85, 0.05]]} color={C.acc} lineWidth={3} />
      <Label position={[(cellX(s.lo) + cellX(s.hi)) / 2, 0.6, 0.05]} size={0.13} color={C.acc}>{`still possible: ${s.hi - s.lo + 1} words`}</Label>
      <DataCard position={[0, -1.1, 0]} title={`binary search, look ${k + 1}`} tone="violet"
        rows={[`look at the middle word: "${WORDS[s.mid]}"`, WORDS[s.mid] === TARGET ? 'found it' : WORDS[s.mid] < TARGET ? `"${TARGET}" comes after it → drop the left half` : `"${TARGET}" comes before it → drop the right half`, `16 → 8 → 4 → 2 → 1: at most ${Math.ceil(Math.log2(17))} looks`, 'twice the words → one more look: O(log n)']} />
    </group>
  );
}

/* 4. hash map: compute the bucket, go straight there */
function HashScene() {
  const t = useSceneTime();
  const fly = ease(seg(t, 1.4, 2.6));
  const b = hash(TARGET);
  const sum = [...TARGET].reduce((s, c) => s + c.charCodeAt(0), 0);
  return (
    <group>
      {TABLE.map((ws, i) => (
        <group key={i}>
          <Cell x={-4.2} y={1.9 - i * 0.55} text={`bucket ${i}`} color={i === b && fly > 0.9 ? C.hit : C.soft} fill={i === b && fly > 0.9 ? '#dcfce7' : '#f1f5f9'} w={1.1} />
          {ws.map((w, j) => <Cell key={w} x={-3.15 + j * 0.62} y={1.9 - i * 0.55} text={w} color={w === TARGET && fly > 0.9 ? C.hit : C.ink} w={0.56} />)}
        </group>
      ))}
      <group position={[lerp(1.6, -1.2, fly), lerp(1.9, 1.9 - b * 0.55, fly) + 0.5 * Math.sin(fly * Math.PI), 0.2]}>
        <Cell x={0} y={0} text={`"${TARGET}"`} color={C.look} fill="#ffedd5" w={0.8} />
      </group>
      <DataCard position={[3.3, 0.6, 0]} title="hash map" tone="green"
        rows={[`hash("${TARGET}") = sum of letter codes`, `= ${sum}`, `${sum} mod ${BUCKETS} = bucket ${b}`, `then check its ${TABLE[b].length} words (a collision)`, 'on average a few looks: O(1)']} />
    </group>
  );
}

/* 5. sorting: comparisons really made */
function SortScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.8));
  const bars = [{ name: 'simple sort (bubble)', c: BUBBLE_C, col: '#fecaca', e: '#dc2626', big: 'O(n²)' }, { name: 'merge sort', c: MERGE_C, col: '#bbf7d0', e: '#16a34a', big: 'O(n log n)' }];
  return (
    <group position={[0, -0.3, 0]}>
      {SORT_INPUT.map((v, i) => <Cell key={i} x={cellX(i)} y={2.1} text={String(v)} color={C.ink} />)}
      <Label position={[-0.4, 2.55, 0]} size={0.14} color={C.soft}>16 relevance scores to sort</Label>
      <Line points={[[-4.4, -1.7, 0], [0.2, -1.7, 0]]} color="#64748b" lineWidth={1.4} />
      {bars.map((b, i) => {
        const h = (b.c / BUBBLE_C) * 3.0 * a, x = -3.4 + i * 2.2;
        return (
          <group key={b.name}>
            <mesh position={[x, -1.7 + h / 2, 0]}><boxGeometry args={[1.1, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color={b.col} /><Edges color={b.e} /></mesh>
            <Label position={[x, -1.7 + h + 0.22, 0.1]} size={0.15} color={b.e}>{`${b.c} comparisons`}</Label>
            <Label position={[x, -1.95, 0]} size={0.13} color={C.ink}>{b.name}</Label>
            <Label position={[x, -2.22, 0]} size={0.12} color={b.e}>{b.big}</Label>
          </group>
        );
      })}
      <DataCard position={[3.2, 0.3, 0]} title="counted, not estimated" tone="slate"
        rows={[`bubble: compare neighbours, ${BUBBLE_C}`, `merge: sort halves, merge: ${MERGE_C}`, 'at 1 million items:', 'n² ≈ 10¹² vs n log n ≈ 2×10⁷']} />
    </group>
  );
}

/* 6. top-k with a heap (beam search keeps the k best) */
function HeapScene() {
  const t = useSceneTime();
  const k = Math.min(SCORES.length - 1, Math.floor(seg(t, 0.3, 5.0) * SCORES.length));
  const heap = HEAP_TRACE[k];
  const min = heap[0];
  return (
    <group>
      {SCORES.map((s, i) => <Cell key={i} x={cellX(i)} y={1.8} text={String(s)} color={i === k ? C.look : i < k ? C.out : C.ink} fill={i === k ? '#ffedd5' : i < k ? '#f1f5f9' : '#f8fafc'} />)}
      <Label position={[-0.4, 2.3, 0]} size={0.14} color={C.soft}>16 candidate scores, read one at a time</Label>
      <Label position={[-1.4, 0.95, 0]} size={0.14} color={C.acc}>{`the heap: best ${TOPK} so far, smallest on top`}</Label>
      {heap.map((v, i) => {
        const p: Vec3 = i === 0 ? [-1.4, 0.3, 0] : [-1.4 + (i === 1 ? -0.7 : 0.7), -0.5, 0];
        return (
          <group key={i}>
            {i > 0 && <Line points={[[-1.4, 0.05, 0], [p[0], p[1] + 0.25, 0]]} color="#94a3b8" lineWidth={1.4} />}
            <Cell x={p[0]} y={p[1]} text={String(v)} color={i === 0 ? C.acc : C.ink} fill={i === 0 ? '#ede9fe' : '#f8fafc'} w={0.7} size={0.15} />
          </group>
        );
      })}
      <DataCard position={[2.6, -0.2, 0]} title={`score ${SCORES[k]}`} tone="violet"
        rows={[heap.length < TOPK ? 'heap not full: add it' : SCORES[k] >= min && heap.includes(SCORES[k]) ? `beats the top (${min}) → swap in` : `≤ smallest kept → ignore`, 'compare with the top only: fast', 'cost: O(n log k), not a full sort', 'beam search does this per word']} />
    </group>
  );
}

/* 7. attention: every token looks at every token */
const AN = [4, 8, 16] as const;
function AttnScene({ n }: { n: number }) {
  const t = useSceneTime();
  const shown = Math.floor(seg(t, 0.2, 2.2) * n * n);
  const s = Math.min(0.26, 3.6 / n);
  return (
    <group>
      {Array.from({ length: n * n }, (_, i) => {
        const r = Math.floor(i / n), c = i % n;
        return i < shown && <mesh key={i} position={[-2.6 + (c - (n - 1) / 2) * s, 0.2 - (r - (n - 1) / 2) * s, 0]}><planeGeometry args={[s * 0.88, s * 0.88]} /><meshBasicMaterial color={r === c ? '#7c3aed' : '#c4b5fd'} /></mesh>;
      })}
      <Label position={[-2.6, 2.4, 0]} size={0.14} color={C.soft}>{`${n} tokens: each one scores every token`}</Label>
      <DataCard position={[2.6, 0.5, 0]} title={`n = ${n} tokens`} tone="violet"
        rows={[`pairs to score: ${n} × ${n} = ${n * n}`, 'double the text → 4× the work', 'O(n²): why long context is costly', 'FlashAttention, sparse attention', 'exist to tame this']} />
    </group>
  );
}

const movie = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap} controls={controls}>{node}</Movie3D>
);
export const LinearMovie = () => movie(<LinearScene />, 4.8, 'An algorithm is a recipe; its cost is how many steps it takes');
export function GrowthMovie() {
  const [n, setN] = useState<number>(16);
  return movie(<GrowthScene n={n} />, 1.8, 'Big-O: how the step count grows when the input grows', <Pills label="n" opts={NS} value={n as (typeof NS)[number]} set={setN} name={(v) => v.toLocaleString('en-US')} />, n);
}
export const BinaryMovie = () => movie(<BinaryScene />, 5, 'Sorted data lets you throw away half the words with each look');
export const HashMovie = () => movie(<HashScene />, 3.2, 'A hash map turns the word into its bucket number and looks only there');
export const SortMovie = () => movie(<SortScene />, 2.2, 'Same 16 numbers, two sorting algorithms, real comparison counts');
export const HeapMovie = () => movie(<HeapScene />, 5.6, 'Keep the best 3 without sorting everything');
export function AttnMovie() {
  const [n, setN] = useState<number>(8);
  return movie(<AttnScene n={n} />, 2.6, 'Self-attention compares every pair of tokens', <Pills label="tokens" opts={AN} value={n as (typeof AN)[number]} set={setN} name={(v) => `${v}`} />, n);
}
