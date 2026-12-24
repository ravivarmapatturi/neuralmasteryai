/**
 * Distributed-training story movies, part 3: communication against compute, failures and checkpoints, the clock on a whole run, the cheat sheet.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: distStoryData.ts.
 */
import {
  ACC_AS, CHIP_EFF, CKN, CK, CK_C, CK_LAST, CK_LOST, CK_LOST_S, CK_M, CK_OPT, CK_TAUS, CM_G, CM_VOL, GPUS_ROWS, GRAD_BYTES7, L3_DP_VOL, L3_GRAD_SHARD, L3_PER, LINK_IN, LINK_NET, MAX_REPLICAS,
  N70, PP, RUN, RUN_CEIL_TOKENS, RUN_F, STATE7, STATE70, STEP, TOK_MICRO, T_BWD, T_COMP, T_IN, T_NET, Z3_RATIO, Z70, Z7, bubble, c, clusterMtbfH, commDP, commZ3, daysAt, effNo, effOf, exposed,
  gb, nz, optInterval, pc, tpVol, waste,
} from './distStoryData';
import { Bars, Card, COL, FILLS, Label, Mv, Note, R, Tab, dur, useRow } from './DistKit';

const sci = (v: number, d = 2) => { const e = Math.floor(Math.log10(Math.abs(v))); return `${nz(v / 10 ** e, d)} × 10${String(e).replace(/\d/g, (x) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+x])}`; };

/* ================= 9. communication against compute ================= */
type C9 = 'hand' | 'overlap' | 'accum';
function C9Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`7B on ${CM_G} GPUs, one micro-batch of ${c(STEP.tokens)} tokens each, one all-reduce`}</Note>
      <Bars x0={-2.9} top={1.2} gap={0.42} W={2.2} max={T_COMP} show={(i) => s(i + 2)} items={[
        { label: 'compute', v: T_COMP, color: COL.blu, text: `${nz(T_COMP, 3)} s` }, { label: 'send, in node', v: T_IN, color: COL.grn, text: `${nz(T_IN, 3)} s` }, { label: 'send, between', v: T_NET, color: COL.red, text: `${nz(T_NET, 3)} s` }]} />
      {s(6) && <Label position={[-4.75, -0.4, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`if nothing overlaps: ${pc(effNo(T_COMP, T_IN), 1)} busy in a node, ${pc(effNo(T_COMP, T_NET), 1)} between nodes`}</Label>}
      <Card title="time = work / speed (chip and links assumed)" rows={[`FLOPs: 6 × 7e9 × ${c(STEP.tokens)} = ${sci(STEP.flops, 3)}`, `chip: 400 TFLOP/s effective: ${sci(STEP.flops, 2)} / 4e14 = ${nz(T_COMP, 3)} s`, `ring sends 2 × 7/8 × 14 = ${gb(CM_VOL, 1)} GB a GPU`, `450 GB/s inside a node: ${gb(CM_VOL, 1)} / 450 = ${nz(T_IN, 3)} s`, `50 GB/s between nodes: ${gb(CM_VOL, 1)} / 50 = ${nz(T_NET, 2)} s`, `busy share = ${nz(T_COMP, 2)} / (${nz(T_COMP, 2)} + ${nz(T_NET, 2)}) = ${pc(effNo(T_COMP, T_NET), 1)} between nodes`]} />
    </group>
  );
}
function C9Overlap() {
  const s = useRow();
  const k = 3.2, x0 = -4.7, h = 0.3;
  const fwd = T_COMP - T_BWD;
  return (
    <group>
      <Note y={1.78}>between-node case: send gradients while the backward pass is still running</Note>
      <Label position={[-4.75, 1.3, 0.1]} size={0.11} color={COL.slate} anchorX="left">no overlap</Label>
      {s(1) && <R x={x0} y={0.85} w={fwd * k} h={h} color="#93c5fd" />}
      {s(1) && <R x={x0 + fwd * k} y={0.85} w={T_BWD * k} h={h} color="#fdba74" />}
      {s(2) && <R x={x0 + T_COMP * k} y={0.85} w={T_NET * k} h={h} color="#fca5a5" />}
      {s(2) && <Label position={[x0 + (T_COMP + T_NET) * k + 0.1, 1.0, 0.1]} size={0.11} color={COL.red} anchorX="left">{`${nz(T_COMP + T_NET, 2)} s`}</Label>}
      <Label position={[-4.75, 0.35, 0.1]} size={0.11} color={COL.slate} anchorX="left">overlapped</Label>
      {s(3) && <R x={x0} y={-0.1} w={fwd * k} h={h} color="#93c5fd" />}
      {s(3) && <R x={x0 + fwd * k} y={-0.1} w={T_BWD * k} h={h} color="#fdba74" />}
      {s(4) && <R x={x0 + fwd * k} y={-0.5} w={T_NET * k} h={h} color="#fca5a5" />}
      {s(4) && <Label position={[x0 + T_COMP * k + 0.1, 0.05, 0.1]} size={0.11} color={COL.grn} anchorX="left">{`${nz(T_COMP + exposed(T_NET, T_BWD), 2)} s`}</Label>}
      {s(5) && <Label position={[-4.75, -1.0, 0.1]} size={0.12} color={COL.slate} anchorX="left">blue forward, orange backward, red sending (1 s = 3.2 units wide)</Label>}
      <Card title="hide the sending behind the backward pass" tone="green" rows={[`forward is 2 of the 6 units of work: ${nz(T_COMP - T_BWD, 3)} s`, `backward is the other 4: ${nz(T_BWD, 3)} s`, `layer gradients are ready one by one, last layer first`, `sending ${nz(T_NET, 2)} s fits inside the ${nz(T_BWD, 3)} s window`, `exposed time: max(0, ${nz(T_NET, 2)} − ${nz(T_BWD, 3)}) = ${nz(exposed(T_NET, T_BWD), 0)} s`, 'ideal case: real runs expose the last bucket at least']} />
    </group>
  );
}
function C9Accum() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>between nodes, no overlap: more micro-batches per all-reduce buys back the time</Note>
      <Tab x={-4.75} top={1.3} cols={['compute s', 'send s', 'busy']} lw={0.9} cw={1.1} ch={0.4} size={0.115} show={(i) => s(i + 1)}
        rows={ACC_AS.map((a) => ({ label: `accum ${a}`, cells: [{ t: nz(a * T_COMP, 2) }, { t: nz(T_NET, 2), fill: FILLS.bad }, { t: pc(effNo(a * T_COMP, T_NET), 1), fill: FILLS.ok }] }))} />
      {s(5) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.red} anchorX="left">{`stage-3 sharding sends ${nz(Z3_RATIO, 1)}× more: ${gb(commZ3(CM_G), 2)} GB against ${gb(commDP(CM_G), 1)} GB`}</Label>}
      <Card title="amortise the send" tone="amber" rows={[`accum 1: ${nz(T_COMP, 2)} / (${nz(T_COMP, 2)} + ${nz(T_NET, 2)}) = ${pc(effNo(T_COMP, T_NET), 1)}`, `accum 2: ${nz(2 * T_COMP, 2)} / (${nz(2 * T_COMP, 2)} + ${nz(T_NET, 2)}) = ${pc(effNo(2 * T_COMP, T_NET), 1)}`, `accum 4: ${nz(4 * T_COMP, 2)} / (${nz(4 * T_COMP, 2)} + ${nz(T_NET, 2)}) = ${pc(effNo(4 * T_COMP, T_NET), 1)}`, 'send once per update, compute a lot first', 'cost: a bigger global batch, so check it still trains well', 'the slow wire decides how much accumulation you need']} />
    </group>
  );
}
export function CommMovie() {
  return <Mv<C9> keys={['hand', 'overlap', 'accum']} dur={{ hand: dur(7), overlap: dur(6), accum: dur(6) }}
    cap={{ hand: '1 · Compute time against send time', overlap: '2 · Sending while still computing', accum: '3 · Compute more per send' }} names={{ hand: '1 by hand', overlap: '2 overlap', accum: '3 accumulate' }}
    render={(k) => (k === 'hand' ? <C9Hand /> : k === 'overlap' ? <C9Overlap /> : <C9Accum />)} />;
}

/* ================= 10. failures and checkpoints ================= */
type C10 = 'hand' | 'mtbf' | 'interval';
function C10Hand() {
  const s = useRow();
  const W = 4.4, x0 = -4.6, frac = CK_LOST / CK.every;
  return (
    <group>
      <Note y={1.78}>{`70B on ${c(CK.n)} GPUs, a checkpoint every ${CK.every} steps (assumed), a failure at step ${c(CK.failAt)}`}</Note>
      {s(0) && <R x={x0} y={0.5} w={W} h={0.3} color="#bbf7d0" />}
      {s(0) && <Label position={[x0, 0.95, 0.1]} size={0.11} color={COL.grn} anchorX="left">{`saved at ${c(CK_LAST)}`}</Label>}
      {s(0) && <Label position={[x0 + W, 0.95, 0.1]} size={0.11} color={COL.slate} anchorX="right">{`next save ${c(CK_LAST + CK.every)}`}</Label>}
      {s(2) && <R x={x0} y={0.5} w={W * frac} h={0.3} color="#fca5a5" z={0.05} />}
      {s(2) && <Label position={[x0 + W * frac, 0.15, 0.1]} size={0.11} color={COL.red}>{`failure at ${c(CK.failAt)}`}</Label>}
      {s(4) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.red} anchorX="left">{`red work is thrown away: ${CK_LOST} steps = ${c(CK_LOST_S)} s on ${c(CK.n)} GPUs`}</Label>}
      <Card title="a failure costs the work since the last save" tone="rose" rows={[`last checkpoint: ${c(CK.failAt)} rounded down to ${CK.every}s = ${c(CK_LAST)}`, `failure at ${c(CK.failAt)}: lost ${c(CK.failAt)} − ${c(CK_LAST)} = ${CK_LOST} steps`, `at ${CK.step} s a step (assumed): ${CK_LOST} × ${CK.step} = ${c(CK_LOST_S)} s`, 'then reload the state and resume from step 4,300', 'on average a failure lands halfway: interval / 2 is lost', 'the cost of saving is the other half of the bill']} />
    </group>
  );
}
function C10Mtbf() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`one GPU fails about once in ${c(50000)} hours (assumed); a cluster fails far more often`}</Note>
      <Tab x={-4.75} top={1.3} cols={['hours', 'between failures']} lw={1.2} cw={1.4} ch={0.42} size={0.115} show={(i) => s(i + 1)}
        rows={CKN.map((n) => ({ label: `${c(n)} GPUs`, cells: [{ t: nz(clusterMtbfH(n), 1), fill: clusterMtbfH(n) < 10 ? FILLS.bad : FILLS.ok }, { t: clusterMtbfH(n) < 24 ? `every ${nz(clusterMtbfH(n) * 60, 0)} min` : `every ${nz(clusterMtbfH(n) / 24, 1)} days` }] }))} />
      {s(5) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.slate} anchorX="left">any one of N GPUs dying stops the whole job</Label>}
      <Card title="failures per hour add up" tone="amber" rows={[`1 GPU: 1 / 50,000 per hour`, `N GPUs: N / 50,000 per hour, so a failure every 50,000 / N hours`, `8: ${c(clusterMtbfH(8))} h; 64: ${nz(clusterMtbfH(64), 0)} h`, `1,024: 50,000 / 1,024 = ${nz(clusterMtbfH(1024), 1)} h = ${c(CK_M)} s`, `16,384: ${nz(clusterMtbfH(16384), 2)} h`, 'assumes independent failures, which is optimistic']} />
    </group>
  );
}
function C10Interval() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`saving costs C = ${nz(CK_C, 1)} s (840 GB at 100 GB/s, assumed); how often to save?`}</Note>
      <Tab x={-4.75} top={1.3} cols={['save', 'lost', 'total']} lw={1.0} cw={1.0} ch={0.4} size={0.115} show={(i) => s(i + 1)}
        rows={CK_TAUS.map((t) => ({ label: `${c(t)} s`, cells: [{ t: pc(CK_C / t, 2) }, { t: pc(t / (2 * CK_M), 2) }, { t: pc(waste(CK_C, CK_M, t), 2), fill: t === CK_TAUS[2] ? FILLS.ok : FILLS.neu }] }))} />
      {s(6) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.grn} anchorX="left">too often wastes time saving, too rarely wastes time redoing</Label>}
      <Card title="balance the two shares of time" tone="green" rows={[`save share: C / interval; lost share: interval / (2 × ${c(CK_M)})`, `they are equal at interval = sqrt(2 × C × M)`, `sqrt(2 × ${nz(CK_C, 1)} × ${c(CK_M)}) = ${c(CK_OPT)} s`, `${c(CK_OPT)} s / ${CK.step} s = ${c(CK_OPT / CK.step)} steps`, `waste there: ${pc(waste(CK_C, CK_M, CK_OPT), 2)} of the run`, 'a first-order rule: ignores restart time and slow saves']} />
    </group>
  );
}
export function FaultMovie() {
  return <Mv<C10> keys={['hand', 'mtbf', 'interval']} dur={{ hand: dur(6), mtbf: dur(6), interval: dur(6) }}
    cap={{ hand: '1 · What one failure costs', mtbf: '2 · More GPUs, more failures', interval: '3 · How often to save' }} names={{ hand: '1 by hand', mtbf: '2 failure rate', interval: '3 interval' }}
    render={(k) => (k === 'hand' ? <C10Hand /> : k === 'mtbf' ? <C10Mtbf /> : <C10Interval />)} />;
}

/* ================= 11. a clock on the whole run ================= */
type C11 = 'hand' | 'scale' | 'limit';
function C11Hand() {
  const s = useRow();
  const days = daysAt(8, effOf(8));
  return (
    <group>
      <Note y={1.78}>7B weights, 1 trillion tokens (assumed): how long on one node of 8 GPUs?</Note>
      <Bars x0={-2.9} top={1.1} gap={0.45} W={2.2} max={daysAt(8, 1)} show={(i) => s(i + 4)} items={[
        { label: 'perfect', v: daysAt(8, 1), color: COL.blu, text: `${nz(daysAt(8, 1), 1)} d` }, { label: 'with sends', v: days, color: COL.org, text: `${nz(days, 1)} d` }]} />
      <Card title="FLOPs / (GPUs × speed × busy share)" rows={[`FLOPs: 6 × 7e9 × 1e12 = ${sci(RUN_F, 1)}`, `8 GPUs × 4e14 = ${sci(8 * CHIP_EFF, 1)} FLOP/s`, `${sci(RUN_F, 1)} / ${sci(8 * CHIP_EFF, 1)} = ${c(RUN_F / (8 * CHIP_EFF))} s = ${nz(daysAt(8, 1), 1)} days`, `in a node the busy share is ${pc(effOf(8), 1)} (no overlap)`, `${nz(daysAt(8, 1), 1)} / ${nz(effOf(8), 3)} = ${nz(days, 1)} days`, 'about five months: one node is not enough']} />
    </group>
  );
}
function C11Scale() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>days to train, by number of GPUs (busy share from step 9: in a node, then accum 4 between)</Note>
      <Bars x0={-2.9} top={1.2} gap={0.45} W={2.2} max={daysAt(8, effOf(8))} show={(i) => s(i + 1)} items={GPUS_ROWS.map((g, i) => ({ label: `${c(g)} GPUs`, v: daysAt(g, effOf(g)), color: [COL.red, COL.org, COL.amb, COL.grn][i], text: `${nz(daysAt(g, effOf(g)), daysAt(g, effOf(g)) < 10 ? 2 : 1)} d` }))} />
      {s(5) && <Label position={[-4.75, -0.9, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`8× the GPUs gives ${nz(daysAt(8, effOf(8)) / daysAt(64, effOf(64)), 1)}× the speed here: the sends take their share`}</Label>}
      <Card title="same FLOPs, more GPUs" tone="green" rows={GPUS_ROWS.map((g) => `${c(g)} GPUs at ${pc(effOf(g), 1)}: ${nz(daysAt(g, effOf(g)), 2)} days`).concat(['speed-up is sub-linear because of the sends', 'in practice failures and restarts cost extra'])} />
    </group>
  );
}
function C11Limit() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>a ceiling on data parallel: the global batch cannot grow without limit</Note>
      <Tab x={-4.75} top={1.3} cols={['per GPU', 'GPUs', 'tokens a step']} lw={1.2} cw={1.1} ch={0.4} size={0.115} show={(i) => s(i + 1)}
        rows={[256, 512, 1024].map((g) => ({ label: `${c(g)} replicas`, cells: [{ t: c(TOK_MICRO) }, { t: c(g) }, { t: c(g * TOK_MICRO), fill: g * TOK_MICRO > RUN_CEIL_TOKENS ? FILLS.bad : FILLS.ok }] }))} />
      {s(4) && <Label position={[-4.75, -0.35, 0.1]} size={0.13} color={COL.red} anchorX="left">{`past ${c(MAX_REPLICAS)} replicas the step is bigger than the ceiling`}</Label>}
      <Card title="then split the model, not the batch" tone="violet" rows={[`ceiling: ${c(RUN_CEIL_TOKENS)} tokens a step (assumed)`, `each replica reads ${c(TOK_MICRO)} tokens a micro-batch`, `${c(RUN_CEIL_TOKENS)} / ${c(TOK_MICRO)} = ${c(MAX_REPLICAS)} replicas at most`, `4,096 GPUs = ${c(MAX_REPLICAS)} replicas × 8 GPUs each`, 'the 8 inside a replica are tensor or pipeline parallel', 'this is why large runs use all three splits']} />
    </group>
  );
}
export function ClockMovie() {
  return <Mv<C11> keys={['hand', 'scale', 'limit']} dur={{ hand: dur(6), scale: dur(7), limit: dur(6) }}
    cap={{ hand: '1 · How long on one node', scale: '2 · More GPUs, fewer days', limit: '3 · Why data parallel alone stops' }} names={{ hand: '1 by hand', scale: '2 scaling', limit: '3 the ceiling' }}
    render={(k) => (k === 'hand' ? <C11Hand /> : k === 'scale' ? <C11Scale /> : <C11Limit />)} />;
}

/* ================= 12. cheat sheet ================= */
type Q12 = 'memory' | 'traffic' | 'time';
const sheet = (cols: string[], rows: [string, string, string][], title: string, note: string, how: string[]) => {
  return function Sheet() {
    const s = useRow();
    return (
      <group>
        <Note y={1.78}>{note}</Note>
        <Tab x={-4.75} top={1.3} cols={cols} lw={2.0} cw={1.3} ch={0.4} size={0.105} show={(i) => s(i + 1)} rows={rows.map(([l, a, b]) => ({ label: l, cells: [{ t: a, fill: FILLS.blu }, { t: b, fill: FILLS.amb }] }))} />
        <Card title={title} tone="green" rows={how} />
      </group>
    );
  };
};
const MemSheet = sheet(['7B, 8 GPUs', '70B, 64 GPUs'], [
  ['full state', `${gb(STATE7, 0)} GB`, `${c(STATE70 / 1e9)} GB`], ['plain data parallel', `${gb(Z7[0].bytes, 0)} GB`, `${c(Z70[0].bytes / 1e9)} GB`], ['ZeRO stage 1', `${gb(Z7[1].bytes, 1)} GB`, `${nz(Z70[1].bytes / 1e9, 1)} GB`], ['ZeRO stage 3', `${gb(Z7[3].bytes, 0)} GB`, `${nz(Z70[3].bytes / 1e9, 1)} GB`], ['3-D layout (64)', 'n/a', `${nz(L3_PER / 1e9, 1)} GB`],
], 'count the bytes', 'per GPU, before activations; 16 bytes a weight', ['16 bytes = 2 weight + 2 gradient + 12 Adam', 'stage 1 shards the 12, stage 2 the 2, stage 3 the last 2', 'per GPU = 16 N / GPUs at stage 3', '3-D: weights over 32, Adam over 64']);
const TrafficSheet = sheet(['GB a GPU', 'seconds, 50 GB/s'], [
  ['ring, 7B, 8 GPUs', gb(commDP(8), 2), nz(commDP(8) / LINK_NET, 2)], ['stage 3, 7B, 8', gb(commZ3(8), 2), nz(commZ3(8) / LINK_NET, 2)], ['tensor 8, one micro-batch', gb(tpVol(8), 1), nz(tpVol(8) / LINK_NET, 2)], ['3-D data group, 70B', gb(L3_DP_VOL, 2), nz(L3_DP_VOL / LINK_NET, 3)],
], 'price the wire', 'volumes sent per GPU; the 50 GB/s link is assumed', ['ring all-reduce: 2(N − 1)/N of the buffer', 'stage 3: three passes, 1.5 times as much', 'tensor parallel: 4 all-reduces a layer, needs the fast link', 'time = bytes / link speed, then hide it behind compute']);
const TimeSheet = sheet(['value', 'rule'], [
  ['bubble, p 4, m 8', pc(bubble(PP.p, PP.m), 1), '(p−1)/(m+p−1)'], ['busy share, accum 4', pc(effNo(4 * T_COMP, T_NET), 1), 'comp/(comp+send)'], ['save interval', `${c(CK_OPT)} s`, 'sqrt(2 C M)'], ['days, 4,096 GPUs', nz(daysAt(4096, effOf(4096)), 2), '6ND / (G × speed)'],
], 'price the time', 'schedule, overlap, failure and run length', ['bubble shrinks as micro-batches grow', 'accumulate to hide a slow wire', 'save more often as the cluster grows', 'days = 6ND / (GPUs × speed × busy share)']);
export function SheetMovie() {
  return <Mv<Q12> keys={['memory', 'traffic', 'time']} dur={{ memory: dur(5), traffic: dur(4), time: dur(4) }}
    cap={{ memory: '1 · Memory side by side', traffic: '2 · Traffic side by side', time: '3 · Time side by side' }} names={{ memory: '1 memory', traffic: '2 traffic', time: '3 time' }}
    render={(k) => (k === 'memory' ? <MemSheet /> : k === 'traffic' ? <TrafficSheet /> : <TimeSheet />)} />;
}
void N70; void GRAD_BYTES7; void L3_GRAD_SHARD; void LINK_IN; void CK_LAST; void CK_C; void RUN; void bubble; void optInterval;
