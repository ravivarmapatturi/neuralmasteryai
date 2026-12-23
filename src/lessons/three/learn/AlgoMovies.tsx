/**
 * Algorithms & Data Structures, part 1: linear search, Big-O growth, arrays vs linked lists, the hash map, stacks and queues,
 * BFS vs DFS, binary search, sorting and the top-k heap. Numbers: algoStoryData.ts.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, Curve, FrameClear, Pills, type Box } from './ml1Plot';
import {
  ARR_BASE, ARR_STRIDE, ARRIVAL, BIGO_MAX, BIGO_NS, BIGO_YMAX, bigoFn, BIN, BUF, countsAt, fitN, FINDS, type Find, GADJ, GEDGES, GN, GOAL, GPOS, hashTable, HASH_SIZES,
  HEAP_TR, LIST_ADDR, linearLooks, LOGITS, MEM_EV, type MemOp, SEQ, SORT_COUNT, SORT_KINDS, SORT_NAME, SORT_BIGO, SORT_TRACE, type SortKind, TOPK_FINAL, VOCAB, WALKS, walkPath, hashOf, SORT_ALL_CMP,
} from './algoStoryData';
import { AMB, Ball, BLUE, Cell, clamp, cnt, f1, wordXY, GRN, GREY, INK, ORG, PALE, Readout, RED, Seg, SLATE, TEAL, VIO, wrap } from './AlgoKit';

const CAM: [number, number, number] = [0, 0, 10.4];
const mv = (dur: number, cap: string, node: React.ReactNode, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} once camera={CAM} caption={() => cap} controls={controls}>{node}</Movie3D>
);
const cellX = (i: number, n: number, w: number, cx = 0) => cx + (i - (n - 1) / 2) * w;

/* ============ 1. linear search: count the looks ============ */
function LinearScene({ w }: { w: Find }) {
  const t = useSceneTime(), looks = linearLooks(w), k = cnt(t, 0.5, 0.3, looks), done = k >= looks;
  const found = ARRIVAL.includes(w);
  return (
    <group>
      {ARRIVAL.map((x, i) => {
        const now = i === k - 1, seen = i < k - 1, hit = now && done && found, [cx, cy] = wordXY(i, 1.6);
        return <Cell key={x} x={cx} y={cy} w={0.88} h={0.44} text={x} color={hit ? GRN : now ? ORG : seen ? SLATE : INK} fill={hit ? '#dcfce7' : now ? '#ffedd5' : seen ? GREY : PALE} />;
      })}
      <Label position={[2.7, 0.45, 0]} size={0.12} color={SLATE}>looks counted (one square each)</Label>
      {Array.from({ length: 16 }, (_, i) => <Cell key={i} x={0.95 + (i % 8) * 0.5} y={-0.0 - Math.floor(i / 8) * 0.5} w={0.44} h={0.4} text={i < k ? String(i + 1) : ''} color={i < k ? ORG : SLATE} fill={i < k ? '#ffedd5' : PALE} />)}
      <Readout p={[-4.9, 0.4, 0]} lines={[
        [`find "${w}" in 16 words`, INK], ['(in the order they arrived)', SLATE], ['', INK],
        [k > 0 ? `look ${k}: "${ARRIVAL[Math.min(k, 16) - 1]}"` : 'start', ORG],
        [done ? (found ? `found after ${looks} looks` : `not there: all ${looks} looks`) : 'scanning…', done ? (found ? GRN : RED) : ORG],
        ['worst case: all 16 looks', INK], ['grows with n: O(n)', INK],
      ]} />
    </group>
  );
}
export function LinearMovie() {
  const [w, setW] = useState<Find>('owl');
  return mv(1 + 0.3 * linearLooks(w) + 1.2, 'A scan checks one word per look; the count of looks is the cost', <LinearScene w={w} />,
    <Pills label="Word to find" opts={FINDS} value={w} set={setW} name={(v) => (v === 'zebra' ? 'zebra (missing)' : v)} />, w);
}

/* ============ 2. Big-O: growth curves, counted ============ */
const GB: Box = { x0: -0.1, y0: -1.9, w: 5.0, h: 3.7, xr: [0, BIGO_MAX], yr: [0, BIGO_YMAX] };
const curves = [
  { key: 'lin', name: 'O(n)', f: bigoFn.lin, c: BLUE }, { key: 'log', name: 'O(log n)', f: bigoFn.log, c: GRN },
  { key: 'nlogn', name: 'O(n log n)', f: bigoFn.nlogn, c: VIO }, { key: 'quad', name: 'O(n²)', f: bigoFn.quad, c: RED },
];
const LIM = Object.fromEntries(curves.map((c) => [c.key, fitN(c.f)]));
function BigOScene({ n }: { n: number }) {
  const t = useSceneTime(), cur = lerp(1, n, ease(seg(t, 0.4, 4.2))), r = Math.max(2, Math.round(cur)), c = countsAt(r);
  return (
    <group>
      <FrameClear b={GB} xl="n (input size)">
        {[0, 8, 16, 24, 32].map((v) => <Label key={v} position={[at(GB, v, 0)[0], GB.y0 - 0.2, 0.02]} size={0.1} color={SLATE}>{String(v)}</Label>)}
        {[0, 70, 140].map((v) => <Label key={v} position={[GB.x0 - 0.1, at(GB, 0, v)[1], 0.02]} size={0.1} color={SLATE} anchorX="right">{String(v)}</Label>)}
      </FrameClear>
      {curves.map((k) => <Curve key={k.key} b={GB} f={k.f} from={1} to={Math.min(cur, LIM[k.key])} color={k.c} width={3} />)}
      {curves.map((k) => (cur > LIM[k.key] ? <Label key={k.key} position={[at(GB, LIM[k.key], BIGO_YMAX)[0], GB.y0 + GB.h + 0.15, 0.1]} size={0.11} color={k.c}>{`${k.name} ↑`}</Label> : null))}
      {curves.map((k) => (k.f(cur) <= BIGO_YMAX ? <Ball key={k.key} p={at(GB, cur, k.f(cur), 0.1)} c={k.c} r={0.08} /> : null))}
      <Seg a={at(GB, cur, 0, 0.03)} b={at(GB, cur, BIGO_YMAX, 0.03)} c={SLATE} w={1} dashed />
      <Readout p={[-4.9, 1.9, 0]} lines={[
        [`n = ${r} items`, INK], ['counted by running the real code:', SLATE],
        [`scan a list        ${c.linear} looks`, BLUE], [`binary search      ${c.binary} looks`, GRN],
        [`merge sort         ${c.merge} compares`, VIO], [`bubble sort        ${c.bubble} compares`, RED],
        [`all pairs n × n    ${c.quad}`, RED], ['curves leave the chart at the top', SLATE],
      ]} />
    </group>
  );
}
export function BigOMovie() {
  const [n, setN] = useState<number>(32);
  return mv(5.5, 'Big-O is the shape of the growth: slow curves stay low, fast ones leave the chart', <BigOScene n={n} />,
    <Pills label="Largest n" opts={BIGO_NS} value={n as (typeof BIGO_NS)[number]} set={setN} name={(v) => `n up to ${v}`} />, n);
}

/* ============ 3. arrays vs linked lists: memory layout and access cost ============ */
const OPS: MemOp[] = ['read', 'front', 'middle'];
const OP_NAME: Record<MemOp, string> = { read: 'read item 9', front: 'insert at the front', middle: 'insert at position 6' };
const nodePos = (addr: number): [number, number] => { const s = (addr - 200) / 8; return [0.5 + (s % 6) * 0.8, -0.65 - Math.floor(s / 6) * 1.0]; };
function MemoryScene({ op }: { op: MemOp }) {
  const t = useSceneTime(), ev = MEM_EV[op], per = 0.32;
  const ka = cnt(t, 0.8, per, ev.arr.length), kl = cnt(t, 0.8, per, ev.list.length);
  const touchedA = new Set(ev.arr.slice(0, ka)), touchedL = new Set(ev.list.slice(0, kl));
  const newNode = touchedL.has(-1);
  return (
    <group>
      {BUF.map((w, i) => <Cell key={w} x={cellX(i, 12, 0.76)} y={1.55} w={0.7} h={0.7} text={w} color={touchedA.has(i) ? ORG : INK} fill={touchedA.has(i) ? '#ffedd5' : PALE} sub={`${ARR_BASE + i * ARR_STRIDE}`} />)}
      <Label position={[0, 1.0, 0]} size={0.12} color={BLUE}>{ev.arrNote}</Label>
      <Label position={[2.7, 0.55, 0]} size={0.12} color={VIO}>linked list (address below each node)</Label>
      {BUF.map((w, i) => {
        const [x, y] = nodePos(LIST_ADDR[i]);
        return (
          <group key={w}>
            <Cell x={x} y={y} w={0.7} h={0.7} text={w} color={touchedL.has(i) ? ORG : INK} fill={touchedL.has(i) ? '#ffedd5' : PALE} sub={`${LIST_ADDR[i]}`} />
            {i < BUF.length - 1 && (() => { const [x2, y2] = nodePos(LIST_ADDR[i + 1]); const dx = x2 - x, dy = y2 - y, d = Math.hypot(dx, dy); const k0 = 0.42 / d, k1 = 1 - 0.42 / d; return <Arrow from={[x + dx * k0, y + dy * k0, 0.05]} to={[x + dx * k1, y + dy * k1, 0.05]} color={touchedL.has(i + 1) ? ORG : SLATE} width={1.3} head={0.08} />; })()}
          </group>
        );
      })}
      {newNode && <Cell x={0.5} y={0.05} w={0.7} h={0.6} text="new" color={GRN} fill="#dcfce7" />}
      <Readout p={[-4.9, 0.4, 0]} lines={[
        [OP_NAME[op], INK], [`array:  ${ka} of ${ev.arr.length} steps`, BLUE], [`list:      ${kl} of ${ev.list.length} steps`, VIO], [ev.listNote, SLATE],
      ]} />
    </group>
  );
}
export function MemoryMovie() {
  const [op, setOp] = useState<MemOp>('read');
  return mv(5, 'The same job costs different steps depending on how the data sits in memory', <MemoryScene op={op} />,
    <Pills label="Operation" opts={OPS} value={op} set={setOp} name={(v) => OP_NAME[v]} />, op);
}

/* ============ 4. hash map: buckets, collisions, load factor ============ */
function HashScene({ b }: { b: number }) {
  const t = useSceneTime(), tab = hashTable(b), cw = Math.min(1.0, 9.6 / b), x0 = 4.9 - cw * b + cw / 2;
  const placed = ARRIVAL.map((w, i) => ({ w, i, bk: hashOf(w, b), slot: ARRIVAL.slice(0, i).filter((q) => hashOf(q, b) === hashOf(w, b)).length }));
  const look = ease(seg(t, 5.2, 6.0));
  return (
    <group>
      {Array.from({ length: b }, (_, j) => (
        <group key={j}>
          <Label position={[x0 + j * cw, -2.1, 0]} size={0.1} color={look > 0.9 && j === hashOf('owl', b) ? GRN : SLATE}>{String(j)}</Label>
          <Seg a={[x0 + j * cw - cw / 2 + 0.03, -1.9, 0]} b={[x0 + j * cw + cw / 2 - 0.03, -1.9, 0]} c={SLATE} w={1.4} />
        </group>
      ))}
      {placed.map((p) => {
        const a = ease(seg(t, 0.4 + p.i * 0.28, 0.9 + p.i * 0.28)); if (a <= 0) return null;
        const fy = -1.6 + p.slot * 0.4, hit = look > 0.9 && p.w === 'owl';
        return <Cell key={p.w} x={x0 + p.bk * cw} y={lerp(1.0, fy, a)} w={cw - 0.04} h={0.34} text={p.w} color={hit ? GRN : p.slot > 0 ? ORG : INK} fill={hit ? '#dcfce7' : p.slot > 0 ? '#ffedd5' : PALE} />;
      })}
      <Label position={[0.4, -2.35, 0]} size={0.11} color={SLATE}>{`bucket = (sum of letter codes) mod ${b}`}</Label>
      <Readout p={[-4.9, 2.0, 0]} lines={[
        [`${b} buckets, 16 words`, INK], [`load factor = 16 / ${b} = ${f1(tab.load)}`, tab.load > 0.75 ? RED : GRN], [`longest chain: ${tab.maxChain} words`, ORG], [`empty buckets: ${tab.empty}`, SLATE],
        [`avg looks per lookup: ${tab.avgProbes.toFixed(2)}`, BLUE], [look > 0.9 ? `"owl" lives in bucket ${hashOf('owl', b)}` : '', GRN], [tab.load > 0.75 ? 'above 0.75: time to resize' : 'below 0.75: chains stay short', tab.load > 0.75 ? RED : GRN],
      ]} />
    </group>
  );
}
export function HashMovie() {
  const [b, setB] = useState<number>(8);
  return mv(6.8, 'A hash sends each word to a bucket; two words in one bucket is a collision', <HashScene b={b} />,
    <Pills label="Buckets" opts={HASH_SIZES} value={b as (typeof HASH_SIZES)[number]} set={setB} name={(v) => `${v} buckets`} />, b);
}

/* ============ 5. stack and queue ============ */
function StackQueueScene() {
  const t = useSceneTime(), pushed = cnt(t, 0.3, 0.5, 5), popped = cnt(t, 3.4, 0.5, 5);
  const stack = SEQ.slice(0, pushed - popped), queue = SEQ.slice(popped, pushed);
  const outS = [...SEQ].reverse().slice(0, popped), outQ = SEQ.slice(0, popped);
  return (
    <group>
      <Label position={[-2.7, 2.2, 0]} size={0.14} color={BLUE}>stack: last in, first out</Label>
      <Seg a={[-3.3, -1.25, 0]} b={[-3.3, 1.5, 0]} c={BLUE} w={2} /><Seg a={[-2.1, -1.25, 0]} b={[-2.1, 1.5, 0]} c={BLUE} w={2} /><Seg a={[-3.3, -1.25, 0]} b={[-2.1, -1.25, 0]} c={BLUE} w={2} />
      {stack.map((w, i) => <Cell key={w} x={-2.7} y={-1.0 + i * 0.5} w={1.0} h={0.42} text={w} color={i === stack.length - 1 ? ORG : INK} fill={i === stack.length - 1 ? '#ffedd5' : PALE} />)}
      {stack.length > 0 && <Label position={[-1.55, -1.0 + (stack.length - 1) * 0.5, 0]} size={0.11} color={ORG} anchorX="left">top</Label>}
      <Label position={[2.4, 2.2, 0]} size={0.14} color={VIO}>queue: first in, first out</Label>
      <Seg a={[-0.2, 1.2, 0]} b={[4.9, 1.2, 0]} c={VIO} w={2} /><Seg a={[-0.2, 0.2, 0]} b={[4.9, 0.2, 0]} c={VIO} w={2} />
      {queue.map((w, i) => <Cell key={w} x={0.4 + i * 1.0} y={0.7} w={0.9} h={0.42} text={w} color={i === 0 ? ORG : INK} fill={i === 0 ? '#ffedd5' : PALE} />)}
      <Label position={[-0.2, 1.5, 0]} size={0.11} color={ORG} anchorX="left">front: leaves first</Label>
      <Label position={[4.9, 1.5, 0]} size={0.11} color={SLATE} anchorX="right">back: joins here</Label>
      <Label position={[-4.6, -1.8, 0]} size={0.125} color={BLUE} anchorX="left">{`stack gave back:  ${outS.join('  ') || '…'}`}</Label>
      <Label position={[-4.6, -2.15, 0]} size={0.125} color={VIO} anchorX="left">{`queue gave back:  ${outQ.join('  ') || '…'}`}</Label>
      <Label position={[2.4, -0.55, 0]} size={0.12} color={SLATE}>{t < 3.4 ? `pushing the words: ${SEQ.slice(0, pushed).join(' ')}` : 'now take them out, one per tick'}</Label>
      <Label position={[2.4, -1.0, 0]} size={0.12} color={SLATE}>stack = undo history, the call stack, DFS</Label>
      <Label position={[2.4, -1.35, 0]} size={0.12} color={SLATE}>queue = waiting requests, batching, BFS</Label>
    </group>
  );
}
export const StackQueueMovie = () => mv(6.6, 'Same five words in, opposite order out: that single difference is DFS versus BFS', <StackQueueScene />);

/* ============ 6. BFS vs DFS ============ */
function WalkScene({ kind }: { kind: 'bfs' | 'dfs' }) {
  const W = WALKS[kind], t = useSceneTime(), k = cnt(t, 0.5, 0.8, W.length), s = W[Math.max(0, k - 1)], path = walkPath(W), end = k >= W.length;
  const P = (i: number): Vec3 => [GPOS[i][0] + 2.4, GPOS[i][1], 0];
  return (
    <group>
      {GEDGES.map(([a, b]) => { const onPath = end && path.includes(a) && path.includes(b) && Math.abs(path.indexOf(a) - path.indexOf(b)) === 1; return <Seg key={`${a}-${b}`} a={P(a)} b={P(b)} c={onPath ? GRN : '#94a3b8'} w={onPath ? 4 : 1.6} />; })}
      {GN.map((n, i) => {
        const seen = s.seen.includes(i) && k > 0, cur = s.node === i && k > 0, front = s.frontier.includes(i) && k > 0;
        return <Cell key={n} x={P(i)[0]} y={P(i)[1]} w={0.5} h={0.5} text={n} color={i === GOAL ? RED : cur ? ORG : front ? BLUE : seen ? GRN : INK} fill={cur ? '#ffedd5' : seen ? '#dcfce7' : front ? '#dbeafe' : PALE} z={0.05} />;
      })}
      <Label position={[P(GOAL)[0] + 0.5, P(GOAL)[1], 0.1]} size={0.11} color={RED} anchorX="left">goal</Label>
      <Label position={[P(0)[0] - 0.5, P(0)[1], 0.1]} size={0.11} color={SLATE} anchorX="right">start</Label>
      <Readout p={[-4.9, 1.9, 0]} lines={[
        [kind === 'bfs' ? 'BFS: take from a QUEUE' : 'DFS: take from a STACK', kind === 'bfs' ? VIO : BLUE],
        [kind === 'bfs' ? 'explore ring by ring' : 'dive deep, then back up', SLATE], ['', INK],
        [`visited so far: ${s.seen.length}`, GRN], [`waiting ${kind === 'bfs' ? '(front first)' : '(top first)'}:`, BLUE],
        [`  ${(kind === 'bfs' ? s.frontier : [...s.frontier].reverse()).join('  ') || 'none'}`, BLUE], ['', INK],
        [end ? `goal found: ${path.join(' → ')}` : 'searching…', end ? GRN : ORG], [end ? `${path.length - 1} hops, ${W.length} nodes visited` : '', end ? GRN : INK],
      ]} />
    </group>
  );
}
export function WalkMovie() {
  const [k, setK] = useState<'bfs' | 'dfs'>('bfs');
  return mv(0.8 * WALKS[k].length + 2, 'BFS spreads like ripples and finds the fewest hops; DFS dives and may take a long way round', <WalkScene kind={k} />,
    <Pills label="Walk" opts={['bfs', 'dfs'] as const} value={k} set={setK} name={(v) => (v === 'bfs' ? 'BFS (queue)' : 'DFS (stack)')} />, k);
}

/* ============ 7. binary search ============ */
function BinaryScene({ w }: { w: Find }) {
  const t = useSceneTime(), S = BIN[w], k = cnt(t, 0.6, 1.0, S.length), s = S[Math.max(0, k - 1)], found = VOCAB.includes(w), done = k >= S.length;
  const dec = k > 0 ? (VOCAB[s.mid] === w ? 'that is the word' : VOCAB[s.mid] < w ? `"${w}" sorts after it: drop the left half` : `"${w}" sorts before it: drop the right half`) : '';
  return (
    <group>
      {VOCAB.map((x, i) => {
        const inR = k === 0 || (i >= s.lo && i <= s.hi), mid = k > 0 && i === s.mid, hit = mid && done && found, [cx, cy] = wordXY(i, 1.6);
        return <Cell key={x} x={cx} y={cy} w={0.88} h={0.44} text={x} color={hit ? GRN : mid ? ORG : inR ? INK : '#94a3b8'} fill={hit ? '#dcfce7' : mid ? '#ffedd5' : inR ? PALE : GREY} />;
      })}
      <Label position={[-4.9, 0.45, 0]} size={0.12} color={VIO} anchorX="left">words still possible at each look:</Label>
      {S.map((q, i) => {
        if (i >= k) return null;
        const n = q.hi - q.lo + 1;
        return (
          <group key={i}>
            <Label position={[-4.9, 0.05 - i * 0.36, 0]} size={0.11} color={SLATE} anchorX="left">{`look ${i + 1}`}</Label>
            <mesh position={[-3.9 + (n * 0.18) / 2, 0.05 - i * 0.36, 0]}><boxGeometry args={[n * 0.18, 0.2, 0.05]} /><meshStandardMaterial color="#c4b5fd" /></mesh>
            <Label position={[-3.9 + n * 0.18 + 0.12, 0.05 - i * 0.36, 0]} size={0.11} color={VIO} anchorX="left">{String(n)}</Label>
          </group>
        );
      })}
      <Readout p={[0.5, 0.45, 0]} lines={[
        [k > 0 ? `look ${k}: middle is "${VOCAB[s.mid]}"` : `find "${w}" in 16 sorted words`, INK],
        ...wrap(dec, 28).map((l): [string, string] => [l, ORG]),
        [done ? (found ? `found after ${S.length} looks` : `missing: proved in ${S.length} looks`) : '', done ? GRN : INK],
        [done ? `a scan needs ${linearLooks(w)} looks` : '', SLATE], ['a million words: at most 20', SLATE],
      ]} />
    </group>
  );
}
export function BinaryMovie() {
  const [w, setW] = useState<Find>('owl');
  return mv(1.2 + BIN[w].length * 1.0 + 1, 'Each look at the middle throws away half of what is left', <BinaryScene w={w} />,
    <Pills label="Word to find" opts={FINDS} value={w} set={setW} name={(v) => (v === 'zebra' ? 'zebra (missing)' : v)} />, w);
}

/* ============ 8. sorting, comparisons counted ============ */
function SortScene({ kind }: { kind: SortKind }) {
  const t = useSceneTime(), tr = SORT_TRACE[kind], k = Math.min(tr.length - 1, Math.floor(seg(t, 0.3, 6.3) * (tr.length - 1))), e = tr[k];
  return (
    <group>
      <Seg a={[-1.5, -1.9, 0]} b={[4.95, -1.9, 0]} c={SLATE} w={1.4} />
      {e.arr.map((v, i) => {
        const h = v * 0.034, x = cellX(i, 16, 0.4, 1.8), cmp = i === e.a || i === e.b;
        return (
          <group key={i}>
            <mesh position={[x, -1.9 + h / 2, 0]}><boxGeometry args={[0.28, h, 0.1]} /><meshStandardMaterial color={e.done ? '#86efac' : cmp ? '#fb923c' : '#93c5fd'} /></mesh>
            <Label position={[x, -2.12, 0]} size={0.09} color={cmp ? ORG : SLATE}>{String(v)}</Label>
          </group>
        );
      })}
      <Readout p={[-4.9, 2.0, 0]} lines={[
        [SORT_NAME[kind], INK], [`comparisons so far: ${k >= tr.length - 1 ? SORT_COUNT[kind] : k}`, ORG], [e.done ? 'sorted' : 'orange pair is being compared', e.done ? GRN : SLATE],
        [`growth: ${SORT_BIGO[kind]}`, VIO], ['', INK], ['totals on these numbers:', SLATE],
        ...SORT_KINDS.map((s): [string, string] => [`${s === kind ? '▸ ' : '   '}${SORT_NAME[s]}  ${SORT_COUNT[s]}`, s === kind ? ORG : INK]),
      ]} />
    </group>
  );
}
export function SortMovie() {
  const [k, setK] = useState<SortKind>('bubble');
  return mv(7.4, 'Same 16 numbers, four recipes: only the count of comparisons differs', <SortScene kind={k} />,
    <Pills label="Algorithm" opts={SORT_KINDS} value={k} set={setK} name={(v) => SORT_NAME[v]} />, k);
}

/* ============ 9. heap: top-k logits ============ */
const HPOS: Vec3[] = [[2.4, -0.05, 0], [1.4, -0.95, 0], [3.4, -0.95, 0], [0.9, -1.85, 0], [1.9, -1.85, 0]];
function HeapScene({ k }: { k: 3 | 5 }) {
  const tr = HEAP_TR[k], t = useSceneTime(), i = cnt(t, 0.4, 0.38, 16) - 1, ev = tr[Math.max(0, i)], c = LOGITS[Math.max(0, i)], done = i >= 15;
  const minV = ev.heap[0]?.v;
  return (
    <group>
      {LOGITS.map((l, j) => {
        const kept = j <= i && ev.heap.some((h) => h.w === l.w), now = j === i, [cx, cy] = wordXY(j, 1.7, 0.76);
        return <Cell key={l.w} x={cx} y={cy} w={0.88} h={0.7} text={l.w} sub={f1(l.v)} color={now ? ORG : kept ? GRN : j < i ? SLATE : INK} fill={now ? '#ffedd5' : kept ? '#dcfce7' : j < i ? GREY : PALE} size={0.11} subColor={now ? ORG : SLATE} />;
      })}
      <Label position={[2.4, 0.38, 0]} size={0.125} color={VIO}>{`heap: best ${k}, smallest on top`}</Label>
      {ev.heap.map((h, j) => {
        const p = HPOS[j], par = j === 0 ? null : HPOS[(j - 1) >> 1];
        return (
          <group key={j}>
            {par && <Seg a={[par[0], par[1] - 0.35, 0]} b={[p[0], p[1] + 0.35, 0]} c={SLATE} w={1.4} />}
            <Cell x={p[0]} y={p[1]} w={0.8} h={0.7} text={h.w} sub={f1(h.v)} color={j === 0 ? VIO : INK} fill={j === 0 ? '#ede9fe' : PALE} size={0.115} />
          </group>
        );
      })}
      <Readout p={[-4.9, 0.3, 0]} lines={[
        [i >= 0 ? `candidate: ${c.w}  (${f1(c.v)})` : 'start', ORG],
        ...wrap(ev.note, 26).map((l): [string, string] => [l, INK]),
        [`comparisons: ${ev.cmp}`, BLUE], [done ? `top ${k}: ${TOPK_FINAL(k).map((x) => x.w).join(', ')}` : minV !== undefined ? `smallest kept: ${f1(minV)}` : '', GRN],
        [done ? `sorting all: about ${SORT_ALL_CMP}` : '', SLATE],
      ]} />
    </group>
  );
}
export function HeapMovie() {
  const [k, setK] = useState<3 | 5>(3);
  return mv(7.4, 'Keep only the best few: compare each new logit with the heap top, never sort everything', <HeapScene k={k} />,
    <Pills label="Keep the best" opts={[3, 5] as const} value={k} set={setK} name={(v) => `top ${v}`} />, k);
}

void [AMB, TEAL, RED, clamp, Line, GADJ];
