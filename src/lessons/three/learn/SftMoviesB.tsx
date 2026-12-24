/**
 * Supervised fine-tuning story movies, part 2: the data mixture, epochs and learning-rate schedule, one softmax step by hand, the seeded run.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: sftStoryData.ts.
 */
import { useSceneTime } from '../Movie3D';
import {
  BASE0, BEST_E, CLOSED, FLOOR, GAP0, LRS, MAIN, MAX_E, S5, S5_BUDGET, S5_CAP, S5_CAPPED, S5_CAPPED_EP, S5_CAPPED_W, S5_EPOCHS, S5_EX, S5_READ, S5_TOK, S6, S6_BATCH2, S6_CURVE, S6_LRMIN, S6_RATIO, S6_SPE, S6_STEPS, S6_TOK, S6_TOK_STEP, S6_WARM, STEPS_PER_EPOCH,
  S7, S7_E, S7_G, S7_LOSS, S7_LOSSN, S7_P, S7_PN, S7_SUM, S7_WN, S7_Z, VAL0, ci, f2, f3, lrAt, nt, pc, ROWS_PER_EPOCH, SEEDS,
} from './sftStoryData';
import { Bars, Card, COL, FILLS, Label, Lines, Mv, Note, R, Tab, dur, useRow, type Bx } from './SftKit';

const d = (p: number) => nt(p).replace(/^0\./, '.');
const M = (v: number, dd = 1) => `${f2(v / 1e6, dd)} M`;
const e5 = (v: number) => `${f2(v * 1e5, 2)}e-5`;

/* ================= 5. data mixture ================= */
type B5 = 'natural' | 'target' | 'cap';
function B5Natural() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>four sources (sizes assumed); tokens = examples × average length</Note>
      <Tab x={-4.75} top={1.3} cols={['examples', 'avg tok', 'tokens', 'share']} lw={1.25} cw={0.85} ch={0.38} size={0.105} show={(i) => s(Math.min(i, 4))}
        rows={[...S5.map((q) => ({ label: q.name, cells: [{ t: ci(q.ex) }, { t: String(q.avg) }, { t: M(q.tok), fill: FILLS.blu }, { t: pc(q.tok / S5_TOK, 1), fill: FILLS.amb }] })), { label: 'total', cells: [{ t: ci(S5_EX) }, { t: '' }, { t: M(S5_TOK), fill: FILLS.ok }, { t: '100%' }] }]} />
      <Card title="how big is each source?" rows={[...S5.map((q) => `${q.name} ${ci(q.ex)} × ${q.avg} = ${M(q.tok)} tokens`), `total ${ci(S5_EX)} examples = ${M(S5_TOK)} tokens`, `token shares: ${S5.map((q) => pc(q.tok / S5_TOK, 1)).join(', ')}`]} />
    </group>
  );
}
function B5Target() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>read 40 M tokens with the weights we choose: how many passes over each source?</Note>
      <Bars x0={-2.9} top={1.25} gap={0.45} W={2.1} max={14} show={(i) => s(i + 1)} items={S5.map((q, i) => ({ label: q.name, v: S5_EPOCHS[i], color: S5_EPOCHS[i] > S5_CAP ? COL.red : COL.blu, text: f2(S5_EPOCHS[i], 1) }))} />
      {s(5) && <Label position={[-4.75, -0.7, 0.1]} size={0.13} color={COL.red} anchorX="left">{`red: over ${S5_CAP} passes (cap is a choice)`}</Label>}
      <Card title="weights → passes over each source" tone="rose" rows={[`budget ${M(S5_BUDGET, 0)}, weights ${S5.map((q) => d(q.w)).join(' ')} (chosen)`, ...S5.map((q, i) => `${q.name}: ${d(q.w)} × 40 = ${M(S5_READ[i], 0)}; of ${M(q.tok)} = ${f2(S5_EPOCHS[i], 2)} passes`), `${f2(S5_EPOCHS[3], 1)} passes over ${M(S5[3].tok)} will be memorised`]} />
    </group>
  );
}
function B5Cap() {
  const s = useRow();
  const gain = S5.map((_, i) => S5_CAPPED[i] - S5_READ[i]);
  return (
    <group>
      <Note y={1.78}>cap every source at 4 passes and hand the freed tokens to the others</Note>
      <Tab x={-4.75} top={1.3} cols={['before', 'after', 'passes', 'weight']} lw={1.25} cw={0.85} ch={0.4} size={0.105} show={(i) => s(i < 3 ? 3 : 4)}
        rows={S5.map((q, i) => ({ label: q.name, cells: [{ t: M(S5_READ[i], 1) }, { t: M(S5_CAPPED[i], 2), fill: i === 3 ? FILLS.bad : FILLS.ok }, { t: f2(S5_CAPPED_EP[i], 1) }, { t: pc(S5_CAPPED_W[i], 1), fill: FILLS.amb }] }))} />
      <Card title="cap, then redistribute" tone="green" rows={[`cap ${S5_CAP} passes: safety ${S5_CAP} × ${M(S5[3].tok)} = ${M(S5_CAPPED[3])}`, `${M(S5_READ[3], 0)} − ${M(S5_CAPPED[3])} = ${M(S5_READ[3] - S5_CAPPED[3])} are free`, `split in the ratio ${d(S5[0].w)} : ${d(S5[1].w)} : ${d(S5[2].w)}`, `chat +${M(gain[0], 2)}, code +${M(gain[1], 2)}, maths +${M(gain[2], 2)}`, `new weights ${S5_CAPPED_W.map((v) => pc(v, 1)).join(', ')}`, `maths now ${f2(S5_CAPPED_EP[2], 1)} passes, under the cap`]} />
    </group>
  );
}
export function MixMovie() {
  return <Mv<B5> keys={['natural', 'target', 'cap']} dur={{ natural: dur(6), target: dur(7), cap: dur(6) }}
    cap={{ natural: '1 · The sources as they are', target: '2 · Chosen weights and passes', cap: '3 · A cap on passes' }} names={{ natural: '1 sources', target: '2 weights', cap: '3 cap' }}
    render={(k) => (k === 'natural' ? <B5Natural /> : k === 'target' ? <B5Target /> : <B5Cap />)} />;
}

/* ================= 6. epochs, batch, learning rate ================= */
type B6 = 'count' | 'schedule' | 'rules';
function B6Count() {
  const s = useRow();
  const W = 4.4, k = W / S6_STEPS, x0 = -4.5;
  return (
    <group>
      <Note y={1.78}>the length of one fine-tuning run (dataset size and lengths assumed)</Note>
      {s(2) && [0, 1, 2].map((e) => <R key={e} x={x0 + e * S6_SPE * k} y={0.8} w={S6_SPE * k - 0.03} h={0.4} color={['#dbeafe', '#ede9fe', '#dcfce7'][e]} z={0.05} />)}
      {s(2) && [0, 1, 2].map((e) => <Label key={e} position={[x0 + (e + 0.5) * S6_SPE * k, 1.0, 0.1]} size={0.12} color={COL.ink}>{`epoch ${e + 1}: ${S6_SPE}`}</Label>)}
      {s(5) && <R x={x0} y={0.45} w={S6_WARM * k} h={0.2} color={COL.org} z={0.05} />}
      {s(5) && <Label position={[x0 + S6_WARM * k + 0.1, 0.55, 0.1]} size={0.11} color={COL.org} anchorX="left">{`warm-up ${S6_WARM} steps`}</Label>}
      {s(2) && <Label position={[x0, 0.25, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`${ci(S6_STEPS)} steps`}</Label>}
      <Card title="steps, tokens, warm-up" tone="blue" rows={[`${ci(S6.n)} examples, batch ${S6.batch} (${S6.micro} × ${S6.accum} accumulation)`, `one epoch: ${ci(S6.n)} / ${S6.batch} = ${S6_SPE} steps`, `${S6.epochs} epochs: ${S6_SPE} × ${S6.epochs} = ${ci(S6_STEPS)} steps`, `a step reads ${S6.batch} × ${S6.avgTok} = ${ci(S6_TOK_STEP)} tokens`, `whole run: ${ci(S6_TOK_STEP)} × ${ci(S6_STEPS)} = ${M(S6_TOK)} tokens`, `warm-up 5%: ${ci(S6_STEPS)} × 0.05 = ${S6_WARM} steps`]} />
    </group>
  );
}
function B6Schedule() {
  const s = useRow();
  const t = useSceneTime();
  const b: Bx = { x0: -4.6, y0: -1.3, w: 4.6, h: 2.4, xr: [0, S6_STEPS], yr: [0, 2.2] };
  const p = s(5) ? 1 : Math.min(1, Math.max(0.05, t / 4));
  return (
    <group>
      <Note y={1.78}>warm up to the peak, then cosine down to 10% of it</Note>
      <Lines b={b} title="learning rate (×10⁻⁵)" xl="step" xt={[0, 400, 800, 1125]} yt={[0, 1, 2]} p={p} series={[{ xy: S6_CURVE.map(([x, y]) => [x, y * 1e5] as [number, number]), color: COL.blu }]} />
      <Card title="the schedule at six steps" rows={[`peak ${e5(S6.peak)}, floor ${e5(S6_LRMIN)}, warm-up ${S6_WARM}`, `step 28: ${e5(S6.peak)} × 28/${S6_WARM} = ${e5(lrAt(28))}`, `step 56: the peak, ${e5(lrAt(56))}`, `step 400: cos(π × 344/${S6_STEPS - S6_WARM}) = ${f3(Math.cos((Math.PI * 344) / (S6_STEPS - S6_WARM)))} → ${e5(lrAt(400))}`, `step 800: ${e5(lrAt(800))}; step ${ci(S6_STEPS)}: ${e5(lrAt(S6_STEPS))}`, 'floor + ½ (peak − floor)(1 + cos): smooth, never zero']} />
    </group>
  );
}
function B6Rules() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>our toy world: final held-out loss after 30 epochs at five learning rates</Note>
      <Bars x0={-2.9} top={1.25} gap={0.4} W={2.2} max={3.4} show={(i) => s(i < 1 ? 3 : 4)} items={LRS.map((l) => ({ label: `lr ${l.lr}`, v: l.finVal, color: l.finVal > VAL0 ? COL.red : COL.grn, text: f2(l.finVal, 2) }))} />
      {s(5) && <Label position={[-4.75, -0.9, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`before training: ${f2(VAL0, 2)}; red is worse than that`}</Label>}
      <Card title="how big a step?" tone="amber" rows={[`pretraining peak 3e-4 (assumed), SFT ${e5(S6.peak)}`, `${f2(S6_RATIO, 0)} times smaller: keep the pretrained weights near`, `batch ${S6_BATCH2.batch}: ${ci(S6.n)} / ${S6_BATCH2.batch} = ${f2(S6_BATCH2.spe, 1)} steps an epoch`, `rule of thumb (assumed): lr × √2 = ${e5(S6_BATCH2.lr)}`, `toy: lr 0.001 ends ${f2(LRS[0].finVal, 2)}, 0.1 ends ${f2(LRS[4].finVal, 2)}`, 'too large a step wrecks what pretraining built']} />
    </group>
  );
}
export function ScheduleMovie() {
  return <Mv<B6> keys={['count', 'schedule', 'rules']} dur={{ count: dur(6), schedule: dur(6), rules: dur(6) }}
    cap={{ count: '1 · Counting steps and tokens', schedule: '2 · The learning-rate schedule', rules: '3 · How big a step' }} names={{ count: '1 steps', schedule: '2 schedule', rules: '3 step size' }}
    render={(k) => (k === 'count' ? <B6Count /> : k === 'schedule' ? <B6Schedule /> : <B6Rules />)} />;
}

/* ================= 7. one softmax step by hand ================= */
type B7 = 'forward' | 'update' | 'world';
const v2 = (a: number[]) => `(${a.map((q) => d(q)).join(', ')})`;
function B7Forward() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>3 tokens, 2 features, one training row; the true next token is Paris</Note>
      <Tab x={-4.75} top={1.3} cols={['W row', 'z', 'e^z', 'p']} lw={0.9} cw={0.95} ch={0.42} size={0.105} show={(i) => s([2, 3, 3][i])}
        rows={S7.names.map((n, a) => ({ label: n, cells: [{ t: v2(S7.W[a]) }, { t: nt(S7_Z[a]) }, { t: f3(S7_E[a]) }, { t: s(4) ? d(S7_P[a]) : '', fill: a === S7.y ? FILLS.ok : FILLS.neu }] }))} />
      {s(5) && <Label position={[-4.75, -0.4, 0.1]} size={0.14} color={COL.red} anchorX="left">{`loss = −ln ${d(S7_P[0])} = ${f3(S7_LOSS)}`}</Label>}
      <Card title="forward pass on one row" rows={[`x = ${v2(S7.x)}; true token ${S7.names[S7.y]}`, `z = W x: ${S7_Z.map((z, a) => `${S7.names[a]} ${nt(z)}`).join(', ')}`, `e^z = ${S7_E.map(f3).join(', ')}`, `sum ${f3(S7_SUM)}; p = e^z / sum`, `p = ${S7_P.map(d).join(', ')}`, `loss −ln p(${S7.names[S7.y]}) = ${f3(S7_LOSS)}`]} />
    </group>
  );
}
function B7Update() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>chance of each token before (grey) and after (green) one step of size 0.5</Note>
      <Bars x0={-2.9} top={1.25} gap={0.38} W={2.2} max={0.6} show={(i) => s(i % 2 === 0 ? 1 : 5)} items={S7.names.flatMap((n, a) => [{ label: `${n} before`, v: S7_P[a], color: COL.slate, text: d(S7_P[a]) }, { label: `${n} after`, v: S7_PN[a], color: COL.grn, text: d(S7_PN[a]) }])} />
      <Card title="gradient step on the weights" tone="green" rows={[`gradient of row a = (p − target) × x, target 1 for ${S7.names[S7.y]}`, `${S7.names[0]}: (${d(S7_P[0])} − 1) × ${v2(S7.x)} = ${v2(S7_G[0])}`, `Rome ${v2(S7_G[1])}, Lyon ${v2(S7_G[2])}`, `new row = old − 0.5 × gradient: ${S7.names[0]} ${v2(S7_WN[0])}`, `Rome ${v2(S7_WN[1])}, Lyon ${v2(S7_WN[2])}`, `${S7.names[0]} chance ${d(S7_P[0])} → ${d(S7_PN[0])}, loss ${f3(S7_LOSS)} → ${f3(S7_LOSSN)}`]} />
    </group>
  );
}
function B7World() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the seeded world of the next step: the same softmax, bigger</Note>
      <Bars x0={-2.9} top={1.25} gap={0.45} W={2.2} max={1.3} show={(i) => s([1, 3, 3, 4][i])} items={[
        { label: 'best possible', v: FLOOR.sft, color: COL.grn, text: f3(FLOOR.sft) }, { label: 'start, new task', v: VAL0, color: COL.red, text: f3(VAL0) },
        { label: 'start, old task', v: BASE0, color: COL.blu, text: f3(BASE0) }, { label: 'gap to close', v: GAP0, color: COL.org, text: f3(GAP0) }]} />
      <Card title="the world behind the run" tone="violet" rows={['8 tokens, 10 features, 80 weights; the same softmax', `the pretrained weights are the old task: its floor is ${f3(FLOOR.base)}`, 'new behaviour = old logits + a rank-1 shift (size 1.5)', `start on the new task ${f3(VAL0)}, best possible ${f3(FLOOR.sft)}`, `gap ${f3(VAL0)} − ${f3(FLOOR.sft)} = ${f3(GAP0)} nats to close`, `from ${ROWS_PER_EPOCH} sampled rows; batch 8; Adam; shuffled with Fisher-Yates`]} />
    </group>
  );
}
export function SoftmaxStepMovie() {
  return <Mv<B7> keys={['forward', 'update', 'world']} dur={{ forward: dur(6), update: dur(6), world: dur(6) }}
    cap={{ forward: '1 · One row, forward', update: '2 · One gradient step', world: '3 · The toy world' }} names={{ forward: '1 forward', update: '2 update', world: '3 the world' }}
    render={(k) => (k === 'forward' ? <B7Forward /> : k === 'update' ? <B7Update /> : <B7World />)} />;
}

/* ================= 8. the run ================= */
type B8 = 'curves' | 'epochs' | 'lr';
function B8Curves() {
  const s = useRow();
  const t = useSceneTime();
  const b: Bx = { x0: -4.6, y0: -1.4, w: 4.8, h: 2.7, xr: [0, MAX_E], yr: [0.4, 1.6] };
  const p = s(5) ? 1 : Math.min(1, Math.max(0.05, t / 5));
  const xy = (a: number[]) => MAIN.epoch.map((e, j) => [e, Math.min(a[j], 1.6)] as [number, number]);
  return (
    <group>
      <Note y={1.78}>answer-token loss, mean of 10 worlds: blue train, red new task held out, green old task</Note>
      <Lines b={b} title="loss" xl="epoch" xt={[0, 10, 20, 30]} yt={[0.5, 1, 1.5]} p={p} series={[{ xy: xy(MAIN.tr), color: COL.blu }, { xy: xy(MAIN.val), color: COL.red }, { xy: xy(MAIN.base), color: COL.grn, width: 1.8 }]} />
      <Card title="one run, six steps an epoch" rows={[`${ROWS_PER_EPOCH} rows / 8 = ${STEPS_PER_EPOCH} steps; ${MAX_E} epochs = ${MAX_E * STEPS_PER_EPOCH}`, `epoch 0: train ${f3(MAIN.tr[0])}, held-out ${f3(VAL0)} (floor ${f3(FLOOR.sft)})`, `epoch ${BEST_E}: held-out ${f3(MAIN.bestVal)}, ${pc(CLOSED(MAIN.bestVal), 0)} of the gap closed`, `epoch ${MAX_E}: train ${f3(MAIN.finTr)} but held-out ${f3(MAIN.finVal)}`, `${f3(MAIN.finVal)} is worse than before training, ${f3(VAL0)}`, `spread over ${SEEDS} worlds at the end: ±${f3(MAIN.finValSd)}`]} />
    </group>
  );
}
function B8Epochs() {
  const s = useRow();
  const E = [0, 1, 3, 6, 10, 20, 30];
  return (
    <group>
      <Note y={1.78}>the same run as a table (mean of 10 worlds)</Note>
      <Tab x={-4.75} top={1.3} cols={['train', 'new task', 'old task']} lw={0.95} cw={0.9} ch={0.34} size={0.105} show={(i) => s(Math.min(i + 1, 3))}
        rows={E.map((e) => ({ label: `epoch ${e}`, cells: [{ t: f3(MAIN.tr[e]) }, { t: f3(MAIN.val[e]), fill: e === BEST_E ? FILLS.ok : e > BEST_E ? FILLS.bad : FILLS.neu }, { t: f3(MAIN.base[e]), fill: e > 0 ? FILLS.amb : FILLS.neu }] }))} />
      <Card title="reading the table" tone="amber" rows={[`train falls every epoch: ${f3(MAIN.tr[0])} → ${f3(MAIN.finTr)}`, `new task falls to ${f3(MAIN.bestVal)} at epoch ${BEST_E}, then rises`, `old task: ${f3(BASE0)} → ${f3(MAIN.base[BEST_E])} at ${BEST_E}, ${f3(MAIN.finBase)} at ${MAX_E}`, `gap, held-out − train: ${f3(MAIN.val[BEST_E] - MAIN.tr[BEST_E])} at ${BEST_E}, ${f3(MAIN.finVal - MAIN.finTr)} at ${MAX_E}`, `best epoch of each world: ${MAIN.perBest.join(', ')}`, 'one epoch count does not fit every world: watch held-out loss']} />
    </group>
  );
}
function B8Lr() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>same 48 rows, five learning rates (Adam)</Note>
      <Tab x={-4.75} top={1.3} cols={['best at', 'best', 'end', 'end, old']} lw={0.9} cw={0.85} ch={0.4} size={0.105} show={(i) => s(i + 1)}
        rows={LRS.map((l) => ({ label: `lr ${l.lr}`, cells: [{ t: `epoch ${l.best}` }, { t: f3(l.bestVal), fill: FILLS.ok }, { t: f3(l.finVal), fill: l.finVal > VAL0 ? FILLS.bad : FILLS.neu }, { t: f3(l.finBase), fill: l.finBase > BASE0 + 0.05 ? FILLS.bad : FILLS.neu }] }))} />
      <Card title="the step size changes everything else" tone="rose" rows={['same data, same model, five step sizes', ...LRS.map((l) => `lr ${l.lr}: best ${f3(l.bestVal)} at epoch ${l.best}, end ${f3(l.finVal)}`), `lr 0.1 never improves (best = start ${f3(VAL0)})`]} />
    </group>
  );
}
export function RunMovie() {
  return <Mv<B8> keys={['curves', 'epochs', 'lr']} dur={{ curves: dur(6), epochs: dur(6), lr: dur(7) }}
    cap={{ curves: '1 · Train loss against held-out loss', epochs: '2 · The same run as a table', lr: '3 · Five learning rates' }} names={{ curves: '1 curves', epochs: '2 table', lr: '3 learning rate' }}
    render={(k) => (k === 'curves' ? <B8Curves /> : k === 'epochs' ? <B8Epochs /> : <B8Lr />)} />;
}
