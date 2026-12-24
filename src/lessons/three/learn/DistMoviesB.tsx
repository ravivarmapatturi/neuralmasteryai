/**
 * Distributed-training story movies, part 2: ZeRO, tensor parallel, pipeline parallel, the 3-D layout.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: distStoryData.ts.
 */
import {
  ACT_AR, CARD, GROUPS, L3, L3_DP_VOL, L3_GRAD_SHARD, L3_MEM, L3_P, L3_PER, L3_Z3, LINK_IN, LINK_NET, N70, PP, PP_BUSY, PP_GRID, PP_MS, PP_SLOTS, PP_TOTAL, R_A, R_B,
  TPB, TP_DEV, TP_H, TP_PRE, TP_SUM, TP_Y, Z70, Z7, ZG, Z_G, Z_LR, Z_MEAN, Z_NEW, Z_SUM, Z_W0, bubble, c, commDP, commZ3, coordOf, gb, inflight1, inflightG, nz, pc, rankOf, ringVol, tpVol, SHAPE, TOK_MICRO,
} from './distStoryData';
import { Arr, Bars, Card, Cell, COL, FILLS, Label, Mv, Node, Note, Outline, Strip, TINT, Tab, dur, sg, useRow } from './DistKit';

/* ================= 5. ZeRO ================= */
type B5 = 'table' | 'mech' | 'big';
function B5Table() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`a 7B model on ${ZG} GPUs: bytes per weight on each GPU, then per GPU`}</Note>
      <Tab x={-4.75} top={1.3} cols={['B / weight', 'GB / GPU']} lw={2.1} cw={1.0} ch={0.42} size={0.11} show={(i) => s(i + 1)}
        rows={Z7.map((z) => ({ label: z.n, cells: [{ t: nz(z.per, 2), fill: FILLS.blu }, { t: gb(z.bytes, 2), fill: z.bytes > CARD ? FILLS.bad : FILLS.ok }] }))} />
      {s(5) && <Label position={[-4.75, -0.6, 0.1]} size={0.13} color={COL.slate} anchorX="left">red: more than the 80 GB card (assumed), before activations</Label>}
      <Card title="who keeps what, 16 bytes = 2 + 2 + 12" rows={['plain: 2 + 2 + 12 = 16 bytes, 112 GB', `stage 1: Adam state split ${ZG} ways: 2 + 2 + 12 / ${ZG} = ${nz(Z7[1].per, 1)}`, `stage 2: gradients too: 2 + (2 + 12) / ${ZG} = ${nz(Z7[2].per, 2)}`, `stage 3: weights too: 16 / ${ZG} = ${nz(Z7[3].per, 0)} bytes`, `× 7 billion: ${Z7.map((z) => gb(z.bytes, 2)).join(', ')} GB`, 'the 12 optimiser bytes are the big win, and cost almost nothing']} />
    </group>
  );
}
function B5Mech() {
  const s = useRow();
  const cw = 0.4;
  const row = (y: number, label: string, v: number[], fill: (j: number) => string, show: boolean) => show && (
    <group>
      <Label position={[-4.75, y, 0.1]} size={0.11} color={COL.slate} anchorX="left">{label}</Label>
      {v.map((n, j) => <Cell key={j} x={-3.6 + (j + 0.5) * cw} y={y} w={cw} h={0.28} fill={fill(j)} text={String(n)} size={0.11} />)}
    </group>
  );
  const own = (j: number) => TINT[Math.floor(j / 2)];
  return (
    <group>
      <Note y={1.78}>{`8 weights, 4 GPUs: GPU j owns weights ${'2j and 2j+1'}, and only it updates them`}</Note>
      {row(1.4, 'weights', Z_W0, own, s(0))}
      {Z_G.map((g, i) => row(1.08 - i * 0.32, `grads GPU ${i}`, g, () => FILLS.neu, s(1)))}
      {row(-0.3, 'sum (to owner)', Z_SUM, own, s(2))}
      {row(-0.65, 'mean', Z_MEAN, own, s(3))}
      {row(-1.0, `new weights`, Z_NEW, own, s(4))}
      {s(5) && <Label position={[-4.75, -1.45, 0.1]} size={0.12} color={COL.red} anchorX="left">then an all-gather hands every GPU the new weights (ZeRO-1, 2)</Label>}
      <Card title="reduce-scatter, update a slice, all-gather" tone="blue" rows={['four GPUs each made gradients for all 8 weights', `GPU 1 owns weights 2, 3: sums ${Z_SUM[2]} and ${Z_SUM[3]}, only those arrive`, `means ${Z_MEAN[2]} and ${Z_MEAN[3]}; w = 10 − ${Z_LR} × mean`, `new: ${nz(Z_NEW[2], 1)} and ${nz(Z_NEW[3], 1)}; the rest of GPU 1's state is not touched`, 'all four owners did this at once for their own slice', `all-gather: every GPU holds [${Z_NEW.map((v) => nz(v, 1)).join(', ')}]`]} />
    </group>
  );
}
function B5Big() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>70 billion weights on 64 GPUs, and what the traffic does</Note>
      <Tab x={-4.75} top={1.3} cols={['GB / GPU', 'fits 80?']} lw={2.1} cw={0.95} ch={0.4} size={0.11} show={(i) => s(i + 1)}
        rows={Z70.map((z) => ({ label: z.n, cells: [{ t: nz(z.bytes / 1e9, 1) }, { t: z.bytes <= CARD ? 'yes' : 'no', fill: z.bytes <= CARD ? FILLS.ok : FILLS.bad }] }))} />
      {s(5) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`stage 3 leaves ${nz(80 - Z70[3].bytes / 1e9, 1)} GB of the card for activations`}</Label>}
      <Card title="memory saved, traffic paid" tone="amber" rows={[`70e9 × 16 / 64 = ${nz(Z70[3].bytes / 1e9, 1)} GB for stage 3`, `stage 1 and 2 move as much as plain data parallel`, `7B, 8 GPUs: plain sends 2 × 7/8 × 14 = ${gb(commDP(8), 1)} GB`, `stage 3 gathers weights twice and scatters gradients once`, `3 × 7/8 × 14 = ${gb(commZ3(8), 2)} GB, ${nz(commZ3(8) / commDP(8), 1)} × more`, 'hide it by fetching the next layer while computing this one']} />
    </group>
  );
}
export function ZeroDeepMovie() {
  return <Mv<B5> keys={['table', 'mech', 'big']} dur={{ table: dur(6), mech: dur(6), big: dur(6) }}
    cap={{ table: '1 · Three stages, 7B on 8 GPUs', mech: '2 · How a sharded update really runs', big: '3 · 70B on 64 GPUs, and the traffic' }} names={{ table: '1 by hand', mech: '2 the update', big: '3 big and cost' }}
    render={(k) => (k === 'table' ? <B5Table /> : k === 'mech' ? <B5Mech /> : <B5Big />)} />;
}

/* ================= 6. tensor parallel ================= */
type B6 = 'col' | 'mlp' | 'vol';
function B6Col() {
  const s = useRow();
  const cs = 0.42;
  const [W1, x] = [TPB.W1, TPB.x];
  return (
    <group>
      <Note y={1.78}>one matmul y = x · W cut by columns over two devices, then joined (all-gather)</Note>
      <Label position={[-4.75, 1.3, 0.1]} size={0.12} color={COL.slate} anchorX="left">x</Label>
      <Strip x={-4.4} y={1.3} w={cs} h={cs} size={0.14} items={x.map((v) => ({ t: String(v) }))} />
      <Label position={[-3.3, 1.3, 0.1]} size={0.12} color={COL.slate}>W</Label>
      {W1.map((row, r) => row.map((v, k) => <Cell key={`${r}${k}`} x={-3.05 + (k + 0.5) * cs} y={1.5 - (r + 0.5) * cs} w={cs} h={cs} fill={k < 2 ? TINT[0] : TINT[1]} text={sg(v)} size={0.14} />))}
      {s(2) && <Strip x={-3.05} y={0.1} w={cs} h={cs} size={0.14} items={TP_PRE.slice(0, 2).map((v) => ({ t: sg(v), fill: TINT[0] }))} />}
      {s(3) && <Strip x={-3.05 + 2 * cs} y={0.1} w={cs} h={cs} size={0.14} items={TP_PRE.slice(2).map((v) => ({ t: sg(v), fill: TINT[1] }))} />}
      {s(2) && <Label position={[-3.05 + cs, -0.25, 0.1]} size={0.11} color={COL.blu}>device 0</Label>}
      {s(3) && <Label position={[-3.05 + 3 * cs, -0.25, 0.1]} size={0.11} color={COL.org}>device 1</Label>}
      {s(4) && <Strip x={-3.05} y={-0.8} w={cs} h={cs} size={0.14} items={TP_PRE.map((v, k) => ({ t: sg(v), fill: TINT[k < 2 ? 0 : 1] }))} />}
      {s(4) && <Label position={[-4.75, -0.8, 0.1]} size={0.12} color={COL.red} anchorX="left">joined</Label>}
      <Card title="split the columns, then all-gather" rows={[`x = [${x.join(', ')}], W has 2 rows and 4 columns`, `device 0 holds columns 1-2: [2·1+1·2, 2·2+1·1] = [${TP_DEV[0].pre.join(', ')}]`, `device 1 holds columns 3-4: [2·3+1·(−4), 2·(−1)+1·1] = [${sg(TP_DEV[1].pre[0])}, ${sg(TP_DEV[1].pre[1])}]`, `all-gather: each device sends its half to the other`, `both now hold [${TP_PRE.map(sg).join(', ')}]`, 'no adding was needed: columns are independent']} />
    </group>
  );
}
function B6Mlp() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>skip the gather: the next matmul is cut by rows, so each device already has its input</Note>
      {TP_DEV.map((d, i) => (
        <group key={i}>
          {s(0) && <Node x={-4.0} y={1.1 - i * 0.9} w={1.3} h={0.55} label={`device ${i}`} color={i ? COL.org : COL.blu} size={0.12} />}
          {s(1) && <Node x={-2.4} y={1.1 - i * 0.9} w={1.5} h={0.55} label={`h = [${d.h.join(', ')}]`} color={i ? COL.org : COL.blu} size={0.11} />}
          {s(1) && <Arr a={[-3.35, 1.1 - i * 0.9]} b={[-3.15, 1.1 - i * 0.9]} color={COL.slate} />}
          {s(2) && <Node x={-0.6} y={1.1 - i * 0.9} w={1.6} h={0.55} label={`part [${d.part.join(', ')}]`} color={i ? COL.org : COL.blu} size={0.11} />}
          {s(2) && <Arr a={[-1.65, 1.1 - i * 0.9]} b={[-1.4, 1.1 - i * 0.9]} color={COL.slate} />}
        </group>
      ))}
      {s(3) && <Label position={[-0.6, -0.35, 0.1]} size={0.13} color={COL.red}>add: all-reduce</Label>}
      {s(4) && <Node x={-0.6} y={-0.9} w={1.8} h={0.5} label={`y = [${TP_SUM.join(', ')}]`} color={COL.grn} size={0.12} />}
      {s(5) && <Label position={[-4.75, -1.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`one device alone: h = [${TP_H.join(', ')}], y = [${TP_Y.join(', ')}]`}</Label>}
      <Card title="columns, then rows: one all-reduce" tone="blue" rows={[`activation is local: ReLU of [${TP_PRE.join(', ')}] is [${TP_H.join(', ')}]`, `device 0 has h = [${TP_DEV[0].h.join(', ')}] and W2 rows 1-2`, `part 0 = 4·[1, 0] + 5·[2, 1] = [${TP_DEV[0].part.join(', ')}]`, `part 1 = 2·[0, 3] + 0·[1, 1] = [${TP_DEV[1].part.join(', ')}]`, `add the two: [${TP_DEV[0].part[0]}+${TP_DEV[1].part[0]}, ${TP_DEV[0].part[1]}+${TP_DEV[1].part[1]}] = [${TP_SUM.join(', ')}]`, 'matches the one-device answer exactly']} />
    </group>
  );
}
function B6Vol() {
  const s = useRow();
  const rows = [2, 8];
  return (
    <group>
      <Note y={1.78}>{`a real block (assumed ${c(SHAPE.d)} wide, ${SHAPE.L} layers, ${c(TOK_MICRO)} tokens): what the all-reduces cost`}</Note>
      <Tab x={-4.75} top={1.3} cols={['GB sent', 'in node ms', 'across ms']} lw={0.9} cw={1.15} ch={0.4} size={0.115} show={(i) => s(i + 1)}
        rows={rows.map((t) => ({ label: `TP = ${t}`, cells: [{ t: gb(tpVol(t), 1) }, { t: nz((tpVol(t) / LINK_IN) * 1000, 0), fill: FILLS.ok }, { t: nz((tpVol(t) / LINK_NET) * 1000, 0), fill: FILLS.bad }] }))} />
      {s(5) && <Label position={[-4.75, -0.35, 0.1]} size={0.13} color={COL.red} anchorX="left">links assumed: 450 GB/s inside a node, 50 GB/s between nodes</Label>}
      <Card title="why tensor parallel stays in one node" tone="amber" rows={[`one all-reduce: ${c(TOK_MICRO)} × ${c(SHAPE.d)} × 2 = ${nz(ACT_AR / 1e6, 1)} MB`, `4 a layer (2 forward, 2 backward) × ${SHAPE.L} layers`, `TP = 8: 2 × 7/8 × ${nz(ACT_AR / 1e6, 1)} MB × ${4 * SHAPE.L} = ${gb(tpVol(8), 1)} GB`, `in a node: ${gb(tpVol(8), 1)} GB / 450 = ${nz((tpVol(8) / LINK_IN) * 1000, 0)} ms`, `between nodes: / 50 = ${nz((tpVol(8) / LINK_NET) * 1000, 0)} ms`, 'it sits on the critical path, so it needs the fast link']} />
    </group>
  );
}
export function TensorMovie() {
  return <Mv<B6> keys={['col', 'mlp', 'vol']} dur={{ col: dur(6), mlp: dur(6), vol: dur(6) }}
    cap={{ col: '1 · Columns: split, compute, gather', mlp: '2 · Columns then rows: one all-reduce', vol: '3 · What it costs, and where it must run' }} names={{ col: '1 columns', mlp: '2 two layers', vol: '3 cost' }}
    render={(k) => (k === 'col' ? <B6Col /> : k === 'mlp' ? <B6Mlp /> : <B6Vol />)} />;
}

/* ================= 7. pipeline parallel ================= */
type B7 = 'hand' | 'sched' | 'mem';
function B7Hand() {
  const s = useRow();
  const { p, m } = PP;
  return (
    <group>
      <Note y={1.78}>{`${p} stages, ${m} micro-batches, forward then backward: count the idle slots`}</Note>
      <Bars x0={-2.9} top={1.2} gap={0.4} W={2.2} max={0.5} show={(i) => s(i + 3)} items={PP_MS.map((q, i) => ({ label: `m = ${q}`, v: bubble(p, q), color: [COL.red, COL.org, COL.amb, COL.grn][i], text: pc(bubble(p, q), 1) }))} />
      {s(7) && <Label position={[-4.75, -0.7, 0.1]} size={0.13} color={COL.slate} anchorX="left">more micro-batches, smaller bubble, until memory runs out</Label>}
      <Card title={`bubble = (p − 1) / (m + p − 1), p = ${p}`} tone="violet" rows={[`first micro-batch needs ${p} slots to reach the last stage`, `${m} micro-batches enter one slot apart: ${m} + ${p} − 1 = ${m + p - 1} slots`, `each stage works ${m} of ${m + p - 1} slots, forward`, `idle: ${p - 1} of ${m + p - 1} = ${pc(bubble(p, m), 1)}`, `m = ${PP_MS.join(', ')} gives ${PP_MS.map((q) => pc(bubble(p, q), 1)).join(', ')}`, 'backward repeats the same shape, so the share is unchanged', 'assumes every slot takes the same time']} />
    </group>
  );
}
function B7Sched() {
  const s = useRow();
  const sz = 0.3, x0 = -4.0;
  return (
    <group>
      <Note y={1.78}>forward (blue) then backward (orange), 4 stages, 4 micro-batches; the digit is the micro-batch</Note>
      {PP_GRID.map((row, st) => (
        <group key={st}>
          <Label position={[-4.75, 1.2 - st * sz, 0.1]} size={0.11} color={COL.slate} anchorX="left">{`stage ${st + 1}`}</Label>
          {row.map((q, k) => <Cell key={k} x={x0 + (k + 0.5) * sz} y={1.2 - st * sz} w={sz} h={sz} fill={q ? (q.k === 'F' ? FILLS.blu : FILLS.org) : '#e2e8f0'} text={q ? String(q.mb + 1) : ''} size={0.11} />)}
        </group>
      ))}
      <Label position={[x0 + (PP_SLOTS * sz) / 2, 1.2 - 4 * sz + 0.05, 0.1]} size={0.11} color={COL.slate}>time slots →</Label>
      {s(5) && <Label position={[-4.75, -0.45, 0.12]} size={0.13} color={COL.red} anchorX="left">grey = bubble: a GPU with nothing to do</Label>}
      <Card title="count the picture" tone="violet" rows={['each stage does 4 forwards and 4 backwards: 8 busy', `the schedule is ${PP_SLOTS} slots wide: 4 + 3 forward, 4 + 3 backward`, `busy cells: 4 × 8 = ${PP_BUSY} of 4 × ${PP_SLOTS} = ${PP_TOTAL}`, `grey: ${PP_TOTAL - PP_BUSY} of ${PP_TOTAL} = ${pc((PP_TOTAL - PP_BUSY) / PP_TOTAL, 1)}`, `formula 3 / (4 + 3) = ${pc(bubble(4, 4), 1)}`, 'the same: the fill and the drain are the bubble']} />
    </group>
  );
}
function B7Mem() {
  const s = useRow();
  const { p, m } = PP;
  return (
    <group>
      <Note y={1.78}>{`micro-batches whose activations a stage holds at once (p = ${p}, m = ${m})`}</Note>
      <Tab x={-4.75} top={1.3} cols={['all forwards first', 'alternate']} lw={0.9} cw={1.5} ch={0.4} size={0.115} show={(i) => s(i + 1)}
        rows={Array.from({ length: p }, (_, st) => ({ label: `stage ${st + 1}`, cells: [{ t: String(inflightG(m)), fill: FILLS.bad }, { t: String(inflight1(p, m, st)), fill: FILLS.ok }] }))} />
      {s(5) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.grn} anchorX="left">same bubble, a quarter to half of the activation memory</Label>}
      <Card title="start backward as early as you can" tone="green" rows={[`all forwards first: a stage keeps all ${m} until backward starts`, 'alternate one forward, one backward once the pipe is full', `stage 1 waits ${p - 1} slots for its first backward: holds ${p}`, `stage ${p}: holds ${inflight1(p, m, p - 1)}, since backward comes right away`, `stage 1: ${m} falls to ${inflight1(p, m, 0)}`, 'the idle share is unchanged; only memory improves']} />
    </group>
  );
}
export function PipeMovie() {
  return <Mv<B7> keys={['hand', 'sched', 'mem']} dur={{ hand: dur(7), sched: dur(6), mem: dur(6) }}
    cap={{ hand: '1 · Counting the bubble', sched: '2 · The schedule as a picture', mem: '3 · Alternating forward and backward' }} names={{ hand: '1 by hand', sched: '2 schedule', mem: '3 memory' }}
    render={(k) => (k === 'hand' ? <B7Hand /> : k === 'sched' ? <B7Sched /> : <B7Mem />)} />;
}

/* ================= 8. the 3-D layout ================= */
type B8 = 'hand' | 'grid' | 'mem';
function B8Hand() {
  const s = useRow();
  const a = GROUPS(R_A), b = GROUPS(R_B);
  return (
    <group>
      <Note y={1.78}>{`${L3_P} GPUs = ${L3.tp} tensor × ${L3.pp} pipeline × ${L3.dp} data; rank = dp × 32 + pp × 8 + tp`}</Note>
      <Tab x={-4.75} top={1.3} cols={['dp', 'pp', 'tp', 'tensor group']} lw={0.9} cw={0.62} ch={0.42} size={0.105} show={(i) => s(i + 1)}
        rows={[a, b].map((g, i) => ({ label: `rank ${i ? R_B : R_A}`, cells: [{ t: String(g.q.dp) }, { t: String(g.q.pp), fill: TINT[g.q.pp] }, { t: String(g.q.tp) }, { t: `${g.tp[0]}..${g.tp[7]}`, fill: FILLS.blu }] }))} />
      <Tab x={-4.75} top={0.1} cols={['pipeline group', 'data group']} lw={0.9} cw={1.55} ch={0.42} size={0.105} show={(i) => s(i + 4)}
        rows={[a, b].map((g, i) => ({ label: `rank ${i ? R_B : R_A}`, cells: [{ t: g.pp.join(', '), fill: FILLS.org }, { t: g.dp.join(', '), fill: FILLS.vio }] }))} />
      <Card title="find a rank's three friends" rows={[`rank ${R_A}: ${R_A} = 1 × 32 + 5, so dp 1, rest 5`, `5 = 0 × 8 + 5: pp 0, tp 5`, `tensor group: same dp, pp: ranks ${a.tp[0]} to ${a.tp[7]} (one node)`, `pipeline group: same dp, tp: ${a.pp.join(', ')}`, `data group: same pp, tp: ${a.dp.join(', ')}`, `rank ${R_B}: 50 = 32 + 2 × 8 + 2: dp 1, pp 2, tp 2`, `its data group is ${b.dp.join(' and ')}`]} />
    </group>
  );
}
function B8Grid() {
  const s = useRow();
  const cw = 0.3, ch = 0.25, x0 = -3.6, top = 1.5;
  return (
    <group>
      <Note y={1.78}>each row is one node of 8 GPUs; colour = pipeline stage; rows 0-3 and 4-7 are two data replicas</Note>
      {Array.from({ length: L3_P / 8 }, (_, node) => (
        <group key={node}>
          <Label position={[-4.75, top - (node + 0.5) * ch, 0.1]} size={0.1} color={COL.slate} anchorX="left">{`node ${node}`}</Label>
          {Array.from({ length: 8 }, (_, t) => { const r = node * 8 + t, q = coordOf(r); return s(Math.floor(node / 2)) && <Cell key={t} x={x0 + (t + 0.5) * cw} y={top - (node + 0.5) * ch} w={cw} h={ch} fill={TINT[q.pp]} text={String(r)} size={0.085} />; })}
        </group>
      ))}
      {s(4) && <Outline x={x0 + 5 * cw} y={top - (4 + 1) * ch} w={cw} h={ch} color={COL.red} width={2.6} z={0.14} />}
      {s(4) && <Label position={[-4.75, -0.65, 0.1]} size={0.12} color={COL.red} anchorX="left">{`red box: rank ${R_A}; its tensor group is its row`}</Label>}
      <Card title="who talks over which wire" tone="green" rows={['tensor groups: one node row, every layer, fast link', 'pipeline groups: down a column of stage colours', 'one small hand-off per micro-batch between stages', 'data groups: the same slot in the other replica', `gradients cross only at the end of a step`, `${L3_P} GPUs = ${L3.tp} × ${L3.pp} × ${L3.dp} = ${L3.tp * L3.pp * L3.dp}`]} />
    </group>
  );
}
function B8Mem() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>70B weights on these 64 GPUs: what each holds and what each link carries</Note>
      <Tab x={-4.75} top={1.3} cols={['GB / GPU']} lw={2.4} cw={1.1} ch={0.42} size={0.11} show={(i) => s(i + 1)}
        rows={[{ label: 'weights + gradients', cells: [{ t: nz(L3_MEM.wg / 1e9, 3), fill: FILLS.blu }] }, { label: 'Adam state, split by data', cells: [{ t: nz(L3_MEM.opt / 1e9, 3), fill: FILLS.amb }] }, { label: 'total', cells: [{ t: nz(L3_PER / 1e9, 3), fill: FILLS.ok }] }, { label: 'full ZeRO-3 on 64, for contrast', cells: [{ t: nz(L3_Z3 / 1e9, 1) }] }]} />
      {s(5) && <Label position={[-4.75, -0.8, 0.1]} size={0.13} color={COL.slate} anchorX="left">3-D leaves a little more per GPU, but traffic stays near its wire</Label>}
      <Card title="split the model 32 ways, the optimiser 64" tone="amber" rows={[`weights + gradients: 4 × 70e9 / 32 = ${nz(L3_MEM.wg / 1e9, 3)} GB`, `Adam state: 12 × 70e9 / 64 = ${nz(L3_MEM.opt / 1e9, 3)} GB`, `total ${nz(L3_PER / 1e9, 3)} GB, well under the 80 GB card`, `a stage hand-off: ${nz(ACT_AR / 1e6, 1)} MB a micro-batch`, `data all-reduce: gradient shard ${nz(L3_GRAD_SHARD / 1e9, 3)} GB, 2 replicas`, `ring sends 2 × 1/2 × ${nz(L3_GRAD_SHARD / 1e9, 3)} = ${nz(L3_DP_VOL / 1e9, 3)} GB`]} />
    </group>
  );
}
export function LayoutMovie() {
  return <Mv<B8> keys={['hand', 'grid', 'mem']} dur={{ hand: dur(7), grid: dur(6), mem: dur(6) }}
    cap={{ hand: '1 · Where a rank sits', grid: '2 · The 64 GPUs on a grid of nodes', mem: '3 · Memory and traffic of the layout' }} names={{ hand: '1 by hand', grid: '2 the grid', mem: '3 cost' }}
    render={(k) => (k === 'hand' ? <B8Hand /> : k === 'grid' ? <B8Grid /> : <B8Mem />)} />;
}
void N70; void rankOf; void ringVol;
