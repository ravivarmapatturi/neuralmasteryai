/**
 * Distributed-training story movies, part 1: bytes per weight, data parallel, ring all-reduce, gradient accumulation.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: distStoryData.ts.
 */
import {
  ACCUM_RUN, ACT_CKPT, ACT_FULL, ACT_VEC, BYTES, B_PER_PARAM, CARD, CARDS7, CARDS70, CFGS, DP, DP_G, DP_MEAN, DP_NEW, DP_SUM, DP_TWO, DP_TWO_MEAN, DP_UNEVEN, DP_UNEVEN_MEAN,
  RING, RING_OWNER, RING_NS, RING_SUM, RN, SHAPE, STATE7, STATE70, SYNC_A, TOK_MICRO, TOTAL_7_CKPT, TOTAL_7_FULL, GRAD_BYTES7, c, gb, naiveRoot, nz, ringVol,
} from './distStoryData';
import { Arr, Bars, Card, COL, FILLS, Label, Mat, Mv, Node, Note, Strip, TINT, Tab, dur, sg, useRow } from './DistKit';

/* ================= 1. why one card is not enough ================= */
type A1 = 'hand' | 'big' | 'act';
function A1Hand() {
  const s = useRow();
  let run = 0;
  const rows = BYTES.map((b) => { run += b.b; return { ...b, run }; });
  return (
    <group>
      <Note y={1.78}>one weight, followed through one Adam training step</Note>
      <Tab x={-4.75} top={1.3} cols={['bytes', 'running']} lw={2.2} cw={0.8} ch={0.4} size={0.115} show={(i) => s(i + 1)}
        rows={rows.map((r, i) => ({ label: r.n, cells: [{ t: String(r.b), fill: i < 2 ? FILLS.blu : FILLS.amb }, { t: String(r.run), fill: FILLS.neu }] }))} />
      {s(6) && <Label position={[-4.75, -0.9, 0.1]} size={0.13} color={COL.red} anchorX="left">{`${B_PER_PARAM} bytes for each weight, and 12 of them are optimiser state`}</Label>}
      <Card title="count the bytes of one weight" rows={['forward pass uses the weight itself: 2 bytes', 'backward pass makes one gradient: 2 bytes', 'the update is kept in 32-bit: a master copy, 4 bytes', 'Adam keeps a running mean m of the gradient: 4 bytes', 'and a running mean v of its square: 4 bytes', `2 + 2 + 4 + 4 + 4 = ${B_PER_PARAM} bytes per weight`, 'this is before a single activation is stored']} />
    </group>
  );
}
function A1Big() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the same 16 bytes, times the number of weights, against an 80 GB card (assumed)</Note>
      <Bars x0={-2.9} top={1.2} gap={0.42} W={2.2} max={STATE70} show={(i) => s(i + 1)} items={[
        { label: '80 GB card', v: CARD, color: COL.slate, text: '80 GB' }, { label: '7B state', v: STATE7, color: COL.blu, text: `${gb(STATE7, 0)} GB` }, { label: '70B state', v: STATE70, color: COL.red, text: `${c(STATE70 / 1e9)} GB` }]} />
      {s(5) && <Label position={[-4.75, -0.4, 0.1]} size={0.13} color={COL.red} anchorX="left">{`cards needed just to hold it: ${CARDS7} for 7B, ${CARDS70} for 70B`}</Label>}
      <Card title="state of a whole model" tone="rose" rows={[`7 billion × ${B_PER_PARAM} bytes = ${gb(STATE7, 0)} GB`, `80 GB card: ${gb(STATE7, 0)} / 80 = ${nz(STATE7 / CARD, 2)}, so ${CARDS7} cards`, `70 billion × ${B_PER_PARAM} = ${c(STATE70 / 1e9)} GB`, `${c(STATE70 / 1e9)} / 80 = ${nz(STATE70 / CARD, 1)}, so ${CARDS70} cards`, 'one card cannot even hold the 7B state', 'that is the case for splitting the state, not only the data']} />
    </group>
  );
}
function A1Act() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>on top: activations kept for the backward pass (shape assumed: 4096 wide, 32 layers)</Note>
      <Bars x0={-2.9} top={1.2} gap={0.42} W={2.2} max={TOTAL_7_FULL} show={(i) => s(i + 1)} items={[
        { label: 'state 7B', v: STATE7, color: COL.blu, text: `${gb(STATE7, 0)} GB` }, { label: 'acts, all', v: ACT_FULL, color: COL.org, text: `${gb(ACT_FULL, 1)} GB` }, { label: 'acts, ckpt', v: ACT_CKPT, color: COL.grn, text: `${gb(ACT_CKPT, 1)} GB` }]} />
      {s(6) && <Label position={[-4.75, -0.4, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`total ${gb(TOTAL_7_FULL, 0)} GB, or ${gb(TOTAL_7_CKPT, 0)} GB if we recompute`}</Label>}
      <Card title="activations of one micro-batch" tone="amber" rows={[`tokens: ${SHAPE.micro} × ${c(SHAPE.seq)} = ${c(TOK_MICRO)}`, `one 16-bit vector a token: ${c(SHAPE.d)} × 2 = ${c(SHAPE.d * 2)} bytes`, `one layer keeps about ${SHAPE.saved} such vectors (assumed)`, `${c(TOK_MICRO)} × ${c(SHAPE.d * 2)} × ${SHAPE.saved} × ${SHAPE.L} = ${gb(ACT_FULL, 1)} GB`, `recompute: keep 1 vector a layer = ${gb(ACT_VEC * SHAPE.L, 1)} GB`, `plus one layer rebuilt at a time: ${gb(ACT_VEC * SHAPE.saved, 1)} GB`, 'cost: one extra forward pass, about a third more compute']} />
    </group>
  );
}
export function WhyMovie() {
  return <Mv<A1> keys={['hand', 'big', 'act']} dur={{ hand: dur(7), big: dur(6), act: dur(7) }}
    cap={{ hand: '1 · The bytes of one weight', big: '2 · A whole model against one card', act: '3 · Activations on top' }} names={{ hand: '1 by hand', big: '2 whole model', act: '3 activations' }}
    render={(k) => (k === 'hand' ? <A1Hand /> : k === 'big' ? <A1Big /> : <A1Act />)} />;
}

/* ================= 2. data parallel ================= */
type A2 = 'hand' | 'copies' | 'why';
function A2Hand() {
  const s = useRow();
  const [x, y] = [0, 1].map((k) => DP.ex.map((e) => e[k]));
  return (
    <group>
      <Note y={1.78}>{`one weight w = ${DP.w}, loss (w·x − y)², four workers with one example each`}</Note>
      <Tab x={-4.75} top={1.3} cols={['x', 'y', 'w·x − y', 'gradient']} lw={0.9} cw={0.8} ch={0.4} size={0.115} show={(i) => s(i + 1)}
        rows={DP.ex.map((_, i) => ({ label: `GPU ${i}`, cells: [{ t: String(x[i]) }, { t: String(y[i]) }, { t: sg(DP.w * x[i] - y[i]) }, { t: sg(DP_G[i]), fill: FILLS.amb }] }))} />
      {s(5) && <Label position={[-4.75, -0.65, 0.1]} size={0.13} color={COL.red} anchorX="left">{`all-reduce: ${DP_G.map(sg).join(' + ')} = ${sg(DP_SUM)}, mean ${sg(DP_MEAN)}`}</Label>}
      {s(6) && <Label position={[-4.75, -1.05, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`every GPU: w = ${DP.w} − ${DP.lr} × (${sg(DP_MEAN)}) = ${nz(DP_NEW, 3)}`}</Label>}
      <Card title="gradient of (w·x − y)² is 2x(w·x − y)" rows={[`GPU 0: 2 × 1 × (1 − 3) = ${sg(DP_G[0])}`, `GPU 1: 2 × 2 × (2 − 3) = ${sg(DP_G[1])}`, `GPU 2: 2 × 3 × (3 − 6) = ${sg(DP_G[2])}`, `GPU 3: 2 × 4 × (4 − 5) = ${sg(DP_G[3])}`, `sum = ${sg(DP_SUM)}; mean = ${sg(DP_SUM)} / 4 = ${sg(DP_MEAN)}`, `each GPU applies w − ${DP.lr} × mean = ${nz(DP_NEW, 3)}`]} />
    </group>
  );
}
function A2Copies() {
  const s = useRow();
  const ys = [1.1, 0.5, -0.1, -0.7];
  return (
    <group>
      <Note y={1.78}>four copies of the model, four slices of the batch, one shared answer</Note>
      {ys.map((y, i) => (
        <group key={i}>
          {s(0) && <Node x={-4.15} y={y} w={1.3} h={0.4} label={`GPU ${i}: w = ${DP.w}`} color={COL.blu} size={0.11} />}
          {s(1) && <Node x={-2.85} y={y} w={0.9} h={0.4} label={`g = ${sg(DP_G[i])}`} color={COL.org} size={0.11} />}
          {s(1) && <Arr a={[-3.5, y]} b={[-3.3, y]} color={COL.slate} />}
          {s(2) && <Arr a={[-2.4, y]} b={[-2.05, 0.2 + (y - 0.2) * 0.35]} color={COL.slate} />}
        </group>
      ))}
      {s(2) && <Node x={-1.55} y={0.2} w={0.95} h={0.9} label={`mean ${sg(DP_MEAN)}`} color={COL.red} size={0.12} />}
      {s(3) && <Label position={[-1.55, -0.45, 0.1]} size={0.11} color={COL.red}>all-reduce</Label>}
      {s(4) && ys.map((y, i) => <Arr key={i} a={[-1.05, 0.2 + (y - 0.2) * 0.35]} b={[-0.7, y]} color={COL.grn} />)}
      {s(4) && ys.map((y, i) => <Node key={i} x={-0.05} y={y} w={1.1} h={0.4} label={`w = ${nz(DP_NEW, 3)}`} color={COL.grn} size={0.11} />)}
      <Card title="what crosses the wires" tone="blue" rows={['each GPU holds the whole model: nothing is split', 'each reads a different slice of the batch', 'each works out a gradient alone, no talking', 'the gradients are averaged: one all-reduce', 'the same average goes back to every GPU', 'same start + same update = identical copies']} />
    </group>
  );
}
function A2Why() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>why it equals one big GPU: a mean of means, when the shards are equal</Note>
      <Tab x={-4.75} top={1.3} cols={['worker means', 'mean of them', '= 4 together?']} lw={1.3} cw={1.25} ch={0.46} size={0.11} show={(i) => s(i + 1)}
        rows={[
          { label: '4 × 1 example', cells: [{ t: DP_G.map(sg).join(', ') }, { t: sg(DP_MEAN) }, { t: '✓', fill: FILLS.ok }] },
          { label: '2 × 2 examples', cells: [{ t: DP_TWO.map(sg).join(', ') }, { t: sg(DP_TWO_MEAN) }, { t: '✓', fill: FILLS.ok }] },
          { label: '1 + 3 (uneven)', cells: [{ t: DP_UNEVEN.map(sg).join(', ') }, { t: sg(DP_UNEVEN_MEAN), fill: FILLS.bad }, { t: '✗', fill: FILLS.bad }] },
        ]} />
      {s(5) && <Label position={[-4.75, -0.4, 0.1]} size={0.13} color={COL.red} anchorX="left">unequal shards: weight each mean by its example count</Label>}
      <Card title="the same answer, split any equal way" tone="green" rows={[`one GPU with all 4 examples: (${DP_G.map(sg).join(' + ')}) / 4 = ${sg(DP_MEAN)}`, `2 workers of 2: means ${sg(DP_TWO[0])} and ${sg(DP_TWO[1])}, mean ${sg(DP_TWO_MEAN)}`, 'equal shards: the mean of means is the mean', `1 + 3: means ${sg(DP_UNEVEN[0])} and ${sg(DP_UNEVEN[1])} give ${sg(DP_UNEVEN_MEAN)}, wrong`, 'the cure: add sums and counts, divide once', 'data parallel is therefore exact, not an approximation']} />
    </group>
  );
}
export function DataParMovie() {
  return <Mv<A2> keys={['hand', 'copies', 'why']} dur={{ hand: dur(6), copies: dur(6), why: dur(6) }}
    cap={{ hand: '1 · Four gradients, one average', copies: '2 · Four copies that stay identical', why: '3 · Why it is exact' }} names={{ hand: '1 by hand', copies: '2 copies', why: '3 exactness' }}
    render={(k) => (k === 'hand' ? <A2Hand /> : k === 'copies' ? <A2Copies /> : <A2Why />)} />;
}

/* ================= 3. ring all-reduce ================= */
type A3 = 'rs' | 'ag' | 'vol';
const gx = (k: number) => -4.7 + k * 1.3;
const desc = (r: number, i: number, phase: 'add' | 'put') => {
  const m = RING.msgs[r - 1][i], before = RING.states[r - 1][m.to][m.chunk], after = RING.states[r][m.to][m.chunk];
  return phase === 'add' ? `round ${r}: w${m.from} sends chunk ${m.chunk} (${m.value}) to w${m.to}: ${before} + ${m.value} = ${after}` : `round ${r}: w${m.from} sends chunk ${m.chunk} (${m.value}) to w${m.to}, which copies it`;
};
function A3Rs() {
  const s = useRow();
  const grid = (st: number, k: number, label: string, show: boolean) => show && (
    <Mat x={gx(k)} cs={0.27} top={1.3} v={RING.states[st]} label={label} fill={(r, j) => (st > 0 && RING.msgs[st - 1].some((m) => m.to === r && m.chunk === j) ? FILLS.amb : FILLS.neu)} />
  );
  return (
    <group>
      <Note y={1.78}>four workers (rows), each with four numbers (columns = chunks): add them up with a ring</Note>
      {grid(0, 0, 'start', s(0))}{grid(1, 1, 'round 1', s(2))}{grid(2, 2, 'round 2', s(4))}{grid(3, 3, 'round 3', s(5))}
      {s(6) && <Label position={[-4.7, -0.25, 0.1]} size={0.12} color={COL.red} anchorX="left">{`sums to find: ${RING_SUM.join(', ')} (column totals of the start)`}</Label>}
      <Card title="reduce-scatter: pass a chunk, add it" rows={[`4 workers, 4 chunks each; column sums are ${RING_SUM.join(', ')}`, desc(1, 0, 'add'), 'all four workers send at once, to the right neighbour', desc(2, 0, 'add'), desc(3, 0, 'add'), `done: chunk 0 sits on w${RING_OWNER[0]}, 1 on w${RING_OWNER[1]}, 2 on w${RING_OWNER[2]}, 3 on w${RING_OWNER[3]}`, 'each worker sent 3 numbers, one a round']} />
    </group>
  );
}
function A3Ag() {
  const s = useRow();
  const grid = (st: number, k: number, label: string, show: boolean) => show && (
    <Mat x={gx(k)} cs={0.27} top={1.3} v={RING.states[st]} label={label} fill={(r, j) => (st === 3 ? (RING_OWNER[j] === r ? FILLS.ok : FILLS.neu) : st < 6 ? (RING.msgs[st - 1].some((m) => m.to === r && m.chunk === j) ? FILLS.amb : FILLS.neu) : FILLS.ok)} />
  );
  return (
    <group>
      <Note y={1.78}>second half: each finished chunk is passed round the ring and copied, not added</Note>
      {grid(3, 0, 'reduced', s(0))}{grid(4, 1, 'round 4', s(1))}{grid(5, 2, 'round 5', s(3))}{grid(6, 3, 'round 6', s(4))}
      {s(5) && <Label position={[-4.7, -0.25, 0.1]} size={0.12} color={COL.grn} anchorX="left">{`every worker now holds ${RING_SUM.join(', ')}`}</Label>}
      <Card title="all-gather: pass a finished chunk, copy it" tone="green" rows={['start: each worker owns one finished chunk (green)', desc(4, 0, 'put'), desc(5, 0, 'put'), desc(6, 0, 'put'), `all 4 rows read ${RING_SUM.join(', ')}`, `numbers sent per worker: 3 + 3 = ${2 * (RN - 1)}, each ${nz(1 / RN, 2)} of a vector`]} />
    </group>
  );
}
function A3Vol() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`bytes each worker sends for 7B gradients (${gb(GRAD_BYTES7, 0)} GB, 16-bit)`}</Note>
      <Tab x={-4.75} top={1.3} cols={['ring: sent', 'one root: in']} lw={1.0} cw={1.55} ch={0.4} size={0.115} show={(i) => s(i + 1)}
        rows={RING_NS.map((n) => ({ label: `N = ${c(n)}`, cells: [{ t: `${gb(ringVol(n, GRAD_BYTES7), 1)} GB`, fill: FILLS.ok }, { t: `${c(naiveRoot(n, GRAD_BYTES7) / 1e9)} GB`, fill: FILLS.bad }] }))} />
      {s(5) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.slate} anchorX="left">the ring never needs more than 2 × the buffer, however many workers</Label>}
      <Card title="2(N − 1) / N of the buffer" tone="amber" rows={[`ring, N = 4: 6 chunks of 14 / 4 = 3.5 GB = ${gb(ringVol(4, GRAD_BYTES7), 0)} GB`, `formula 2 × 3 / 4 × 14 = ${gb(ringVol(4, GRAD_BYTES7), 0)} GB`, `N = 8: 2 × 7 / 8 × 14 = ${gb(ringVol(8, GRAD_BYTES7), 1)} GB`, 'as N grows the factor climbs toward 2, never past it', `one root takes (N − 1) × 14 = ${c(naiveRoot(8, GRAD_BYTES7) / 1e9)} GB at N = 8`, 'the busiest wire decides the time: the ring spreads the load']} />
    </group>
  );
}
export function RingMovie() {
  return <Mv<A3> keys={['rs', 'ag', 'vol']} dur={{ rs: dur(7), ag: dur(6), vol: dur(6) }}
    cap={{ rs: '1 · Reduce-scatter: add as you pass', ag: '2 · All-gather: pass the finished pieces', vol: '3 · What it costs on the wire' }} names={{ rs: '1 add', ag: '2 copy', vol: '3 volume' }}
    render={(k) => (k === 'rs' ? <A3Rs /> : k === 'ag' ? <A3Ag /> : <A3Vol />)} />;
}

/* ================= 4. gradient accumulation and the global batch ================= */
type A4 = 'hand' | 'sync' | 'table';
function A4Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the same four examples on ONE GPU, one micro-batch at a time, adding as we go</Note>
      <Strip x={-4.7} y={0.9} w={0.9} h={0.4} size={0.12} items={DP_G.map((g, i) => ({ t: sg(g), fill: TINT[i] }))} show={(i) => s(i)} />
      <Label position={[-4.75, 1.25, 0.1]} size={0.11} color={COL.slate} anchorX="left">gradient of each micro-batch</Label>
      <Strip x={-4.7} y={0.2} w={0.9} h={0.4} size={0.12} items={ACCUM_RUN.map((g) => ({ t: sg(g), fill: FILLS.amb }))} show={(i) => s(i + 1)} />
      <Label position={[-4.75, 0.55, 0.1]} size={0.11} color={COL.slate} anchorX="left">running sum in the gradient buffer</Label>
      {s(5) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.red} anchorX="left">{`${sg(DP_SUM)} / 4 = ${sg(DP_MEAN)}, the same number four GPUs gave`}</Label>}
      <Card title="accumulate, then update once" rows={[`micro-batch 1: gradient ${sg(DP_G[0])}, buffer ${sg(ACCUM_RUN[0])}`, `micro-batch 2: ${sg(DP_G[1])}, buffer ${sg(ACCUM_RUN[0])} + (${sg(DP_G[1])}) = ${sg(ACCUM_RUN[1])}`, `micro-batch 3: ${sg(DP_G[2])}, buffer ${sg(ACCUM_RUN[2])}`, `micro-batch 4: ${sg(DP_G[3])}, buffer ${sg(ACCUM_RUN[3])}`, `divide by 4: ${sg(DP_MEAN)}; only now change w`, `w = ${DP.w} − ${DP.lr} × (${sg(DP_MEAN)}) = ${nz(DP_NEW, 3)}, as before`]} />
    </group>
  );
}
function A4Sync() {
  const s = useRow();
  const v = ringVol(8, GRAD_BYTES7);
  return (
    <group>
      <Note y={1.78}>{`on 8 GPUs, ${SYNC_A} micro-batches before each update: when do the GPUs talk?`}</Note>
      <Tab x={-4.75} top={1.3} cols={['all-reduces', 'GB sent a GPU']} lw={1.6} cw={1.4} ch={0.42} size={0.115} show={(i) => s(i + 1)}
        rows={[{ label: 'sync every micro-batch', cells: [{ t: String(SYNC_A), fill: FILLS.bad }, { t: gb(SYNC_A * v, 1), fill: FILLS.bad }] }, { label: 'sync on the last only', cells: [{ t: '1', fill: FILLS.ok }, { t: gb(v, 1), fill: FILLS.ok }] }]} />
      {s(4) && <Label position={[-4.75, -0.2, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`${SYNC_A}× less traffic, same result`}</Label>}
      <Card title="talk once, after the last micro-batch" tone="green" rows={[`each GPU adds its ${SYNC_A} gradients locally first`, `ring all-reduce of 14 GB sends ${gb(v, 1)} GB a GPU`, `after every micro-batch: ${SYNC_A} × ${gb(v, 1)} = ${gb(SYNC_A * v, 1)} GB`, `only after the last: ${gb(v, 1)} GB`, 'the sum of sums equals the sum of everything', 'frameworks call this skipping the sync on early micro-batches']} />
    </group>
  );
}
function A4Table() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>global batch = micro-batch × accumulation × GPUs; one target, four ways to reach it</Note>
      <Tab x={-4.75} top={1.3} cols={['micro', 'accum', 'GPUs', 'sequences']} lw={0.2} cw={1.0} ch={0.42} size={0.115} show={(i) => s(i + 1)}
        rows={CFGS.map((q) => ({ label: '', cells: [{ t: String(q.micro) }, { t: String(q.accum), fill: FILLS.amb }, { t: String(q.dp), fill: FILLS.blu }, { t: c(q.seqs), fill: FILLS.ok }] }))} />
      {s(5) && <Label position={[-4.75, -0.7, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`${c(CFGS[0].tokens)} tokens a step (4,096 a sequence)`}</Label>}
      <Card title="trade GPUs for patience" tone="violet" rows={['4 × 32 × 8 = 1,024 sequences', '4 × 8 × 32 = 1,024 sequences', '4 × 2 × 128 = 1,024 sequences', '4 × 1 × 256 = 1,024 sequences', 'fewer GPUs: more accumulation, so a longer step', 'same maths, same update; only the wall clock changes']} />
    </group>
  );
}
export function AccumMovie() {
  return <Mv<A4> keys={['hand', 'sync', 'table']} dur={{ hand: dur(6), sync: dur(6), table: dur(6) }}
    cap={{ hand: '1 · One GPU standing in for four', sync: '2 · Talk only at the end', table: '3 · The same global batch four ways' }} names={{ hand: '1 by hand', sync: '2 traffic', table: '3 global batch' }}
    render={(k) => (k === 'hand' ? <A4Hand /> : k === 'sync' ? <A4Sync /> : <A4Table />)} />;
}
