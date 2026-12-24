/**
 * BERT-classifier story movies, part 2: learning rates and warm-up, the seeded run, class imbalance with a weighted loss and a threshold, multi-label.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: bertcStoryData.ts.
 */
import { useSceneTime } from '../Movie3D';
import {
  CURVES, IMB, LRS, LR_BODY, LR_HEAD, RUN_EPOCHS, RUN_FLIP, RUN_NOISE, S4_TOY, S5, S5_AREA, S5_AREA_HEAD, S5_AREA_REL, S5_BIGRATIO, S5_FIRST, S5_HEADRATIO, S5_SPE, S5_STEPS, S5_WARM,
  S7, S7_EX, S7_N, S7_POS, S7_SC, S7_SHARE, S7_THR, S7_W, S8, S8_BCE, S8_BCEM, S8_CE, S8_HEAD, S8_PRED, S8_SG, S8_SM, SEEDS, SIZES, WARM, BATCH, LEN,
  ci, f2, f3, lrAt, nt, pc, sum,
} from './bertcStoryData';
import { Bars, Card, COL, FILLS, Label, Lines, Mv, Note, Strip, Tab, dur, useRow, type Bx } from './SftKit';

const d = (p: number) => nt(p).replace(/^0\./, '.');
const r3 = (v: number) => f3(v).replace(/^0/, '');
const e5 = (v: number) => `${f2(v * 1e5, 2)}e-5`;

/* ================= 5. learning rates and warm-up ================= */
type B5 = 'sched' | 'groups' | 'toy';
function B5Sched() {
  const s = useRow();
  const t = useSceneTime();
  const b: Bx = { x0: -4.6, y0: -1.4, w: 4.8, h: 2.7, xr: [0, S5_STEPS], yr: [0, 2.4] };
  const p = s(5) ? 1 : Math.min(1, Math.max(0.05, t / 4.5));
  const xy = Array.from({ length: 31 }, (_, j) => [j * 25, lrAt(j * 25) * 1e5] as [number, number]);
  return (
    <group>
      <Note y={1.78}>learning rate (in units of 1e-5) at each of the 750 steps</Note>
      <Lines b={b} title="learning rate × 1e-5" xl="step" xt={[0, 75, 375, 750]} yt={[0, 1, 2]} p={p} series={[{ xy, color: COL.blu }]} />
      <Card title="the warm-up and decay schedule" rows={[`${ci(S5.rows)} rows / batch ${S5.batch} = ${S5_SPE} steps; × ${S5.epochs} epochs = ${S5_STEPS}`, `warm-up: ${pc(S5.warmFrac)} of ${S5_STEPS} = ${S5_WARM} steps, peak ${e5(S5.peak)}`, `step 38: ${e5(S5.peak)} × 38 / 75 = ${e5(lrAt(38))}, halfway up`, `step 412: ${e5(S5.peak)} × (750 − 412) / 675 = ${e5(lrAt(412))}, halfway down`, `step 750: ${e5(lrAt(750))}; the shape is a tent: up ${S5_WARM}, down ${S5_STEPS - S5_WARM}`, `step 1 with warm-up ${f2(S5_FIRST.warm * 1e7, 2)}e-7 against ${e5(S5_FIRST.cold)} without`]} />
    </group>
  );
}
function B5Groups() {
  const s = useRow();
  const rel = (peak: number) => (0.5 * S5_STEPS * peak) / S5.weight;
  return (
    <group>
      <Note y={1.78}>furthest one weight can travel: area under the schedule ÷ typical weight 0.04 (assumed)</Note>
      <Bars x0={-2.9} top={1.3} gap={0.42} W={1.8} max={rel(S5.head)} show={(i) => s([2, 3, 4][i])} items={[
        { label: 'body, 2e-5', v: rel(S5.peak), color: COL.grn, text: pc(rel(S5.peak), 1) }, { label: 'body, 5e-4', v: rel(S5.big), color: COL.red, text: pc(rel(S5.big), 0) }, { label: 'head, 1e-3', v: rel(S5.head), color: COL.org, text: pc(rel(S5.head), 0) }]} />
      <Card title="how far a rate can push a weight" tone="rose" rows={['Adam moves a weight by about the learning rate each step', `area under the tent: ½ × ${S5_STEPS} × ${e5(S5.peak)} = ${S5_AREA.toExponential(1)}`, `÷ ${S5.weight} = ${pc(S5_AREA_REL, 1)} of a typical weight at most (a bound)`, `peak ${S5.big.toExponential(0)} is ${f2(S5_BIGRATIO, 0)} times bigger: up to ${f2(S5_BIGRATIO * S5_AREA_REL, 2)} × the weight`, `the new head can take ${S5.head.toExponential(0)}, ${f2(S5_HEADRATIO, 0)} times the body: ½ × ${S5_STEPS} × ${S5.head.toExponential(0)} = ${f2(S5_AREA_HEAD, 3)}`, 'small body rate keeps the pretrained features; the head must move']} />
    </group>
  );
}
function B5Toy() {
  const s = useRow();
  const w = WARM[0];
  return (
    <group>
      <Note y={1.78}>{`toy encoder (step 6), 128 sentences, full fine-tuning, body rate varied, mean of ${SEEDS} worlds`}</Note>
      <Tab x={-4.75} top={1.3} cols={['train acc', 'test acc', 'test loss']} lw={1.0} cw={0.95} ch={0.38} size={0.105} show={(i) => s(Math.min(i + 1, 3))}
        rows={LRS.map((l) => ({ label: `lr ${l.lr}`, cells: [{ t: r3(l.tr) }, { t: r3(l.te), fill: l.te === Math.max(...LRS.map((q) => q.te)) ? FILLS.ok : FILLS.neu }, { t: f3(l.nll), fill: l.nll > 0.6 ? FILLS.bad : FILLS.neu }] }))} />
      <Card title="too small, just right, too big" tone="amber" rows={[`${LRS.map((l) => l.lr).join(', ')}: the toy rates are not 2e-5`, `test accuracy: ${LRS.map((l) => r3(l.te)).join(', ')}`, `train accuracy reaches ${r3(LRS[3].tr)} from 0.01 up: memorised, not better`, `test loss: ${f3(LRS[2].nll)} at 0.003, ${f3(LRS[3].nll)} at 0.01, ${f3(LRS[4].nll)} at 0.03`, `warm-up at 0.03: loss ${f3(w.warm.nll)} against ${f3(w.cold.nll)} without; accuracy ${r3(w.warm.te)} against ${r3(w.cold.te)}`, 'warm-up helped the loss, hardly the accuracy: a modest effect here']} />
    </group>
  );
}
export function RateMovie() {
  return <Mv<B5> keys={['sched', 'groups', 'toy']} dur={{ sched: dur(6), groups: dur(6), toy: dur(6) }}
    cap={{ sched: '1 · The schedule, step by step', groups: '2 · How far a weight can move', toy: '3 · Five learning rates in the toy' }} names={{ sched: '1 schedule', groups: '2 reach', toy: '3 toy sweep' }}
    render={(k) => (k === 'sched' ? <B5Sched /> : k === 'groups' ? <B5Groups /> : <B5Toy />)} />;
}

/* ================= 6. the seeded run ================= */
type B6 = 'world' | 'sizes' | 'curves';
function B6World() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>a toy encoder: 50 words, 8 numbers per word, one hidden layer of 8, a 2-class head</Note>
      <Bars x0={-2.9} top={1.3} gap={0.42} W={1.5} max={S4_TOY.full} show={(i) => s(i + 2)} items={[
        { label: 'head only', v: S4_TOY.frozen, color: COL.blu, text: String(S4_TOY.frozen) }, { label: 'layer + head', v: S4_TOY.top, color: COL.org, text: String(S4_TOY.top) }, { label: 'everything', v: S4_TOY.full, color: COL.red, text: String(S4_TOY.full) }]} />
      <Card title="the world behind the runs" tone="violet" rows={[`a sentence = ${LEN} words; the label depends on a hidden 4-number meaning`, `pretrained word vectors = the meaning seen through noise (size ${RUN_NOISE}) and a ${RUN_FLIP * 100}% label flip`, `head only: 8 × 2 + 2 = ${S4_TOY.frozen} numbers; + layer 8 × 8 + 8 = ${S4_TOY.top}`, `everything: + 50 × 8 word vectors = ${S4_TOY.full}`, `batch ${BATCH}, Adam, ${RUN_EPOCHS} epochs, warm-up + decay, body ${LR_BODY}, head ${LR_HEAD}`, `Fisher-Yates shuffle every epoch; ${SEEDS} worlds averaged`]} />
    </group>
  );
}
function B6Sizes() {
  const s = useRow();
  const g = (n: number) => SIZES.find((q) => q.n === n)!;
  const gain = (q: (typeof SIZES)[0]) => q.full.te - q.frozen.te;
  return (
    <group>
      <Note y={1.78}>test accuracy, 400 new sentences; head = head only, layer = layer + head, all = everything</Note>
      <Tab x={-4.75} top={1.3} cols={['head', 'layer', 'all']} lw={0.9} cw={0.85} ch={0.36} size={0.105} show={(i) => s(Math.min(i + 1, 4))}
        rows={SIZES.map((q) => ({ label: `${q.n} rows`, cells: [{ t: r3(q.frozen.te) }, { t: r3(q.top.te) }, { t: r3(q.full.te), fill: gain(q) > 0.02 ? FILLS.ok : FILLS.neu }] }))} />
      <Card title="how much does opening the encoder help?" tone="green" rows={[`8 rows: ${r3(g(8).frozen.te)}, ${r3(g(8).top.te)}, ${r3(g(8).full.te)}: nothing helps much`, `64 rows: gain over head only ${f3(gain(g(64)))} (full), ${f3(g(64).top.te - g(64).frozen.te)} (layer)`, `256 rows: ${r3(g(256).frozen.te)} → ${r3(g(256).full.te)}, gain ${f3(gain(g(256)))}`, `spread over worlds at 256 (full): ±${f3(g(256).full.teSd)}`, 'the textbook effect appears only with enough rows', 'with 8 rows all three tie: a frozen encoder is the safe start']} />
    </group>
  );
}
function B6Curves() {
  const s = useRow();
  const t = useSceneTime();
  const b: Bx = { x0: -4.6, y0: -1.4, w: 4.8, h: 2.7, xr: [0, RUN_EPOCHS], yr: [0.5, 1] };
  const p = s(5) ? 1 : Math.min(1, Math.max(0.05, t / 5));
  const xy = (a: number[]) => a.map((v, e) => [e, v] as [number, number]);
  return (
    <group>
      <Note y={1.78}>128 rows: blue full train, red full test, grey head-only train, green head-only test</Note>
      <Lines b={b} title="accuracy" xl="epoch" xt={[0, 10, 20, 30]} yt={[0.5, 0.75, 1]} p={p} series={[{ xy: xy(CURVES.full.tr), color: COL.blu }, { xy: xy(CURVES.full.te), color: COL.red }, { xy: xy(CURVES.frozen.tr), color: COL.slate, width: 1.8 }, { xy: xy(CURVES.frozen.te), color: COL.grn, width: 1.8 }]} />
      <Card title="one run, 16 steps an epoch" rows={[`${CURVES.n} rows / ${BATCH} = ${CURVES.n / BATCH} steps; ${RUN_EPOCHS} epochs = ${(CURVES.n / BATCH) * RUN_EPOCHS}`, `epoch 0 (random head): test accuracy ${r3(CURVES.full.te[0])}`, `epoch ${RUN_EPOCHS}, full: train ${r3(CURVES.full.tr[RUN_EPOCHS])}, test ${r3(CURVES.full.te[RUN_EPOCHS])}`, `epoch ${RUN_EPOCHS}, head only: train ${r3(CURVES.frozen.tr[RUN_EPOCHS])}, test ${r3(CURVES.frozen.te[RUN_EPOCHS])}`, `gap train − test: full ${f3(CURVES.full.tr[RUN_EPOCHS] - CURVES.full.te[RUN_EPOCHS])}, head only ${f3(CURVES.frozen.tr[RUN_EPOCHS] - CURVES.frozen.te[RUN_EPOCHS])}`, `test loss ends ${f3(CURVES.frozen.nll[RUN_EPOCHS])} (head) and ${f3(CURVES.full.nll[RUN_EPOCHS])} (full)`]} />
    </group>
  );
}
export function BertRunMovie() {
  return <Mv<B6> keys={['world', 'sizes', 'curves']} dur={{ world: dur(6), sizes: dur(6), curves: dur(6) }}
    cap={{ world: '1 · The toy world, by counting', sizes: '2 · Head only, one layer, everything', curves: '3 · Train against test accuracy' }} names={{ world: '1 world', sizes: '2 data size', curves: '3 curves' }}
    render={(k) => (k === 'world' ? <B6World /> : k === 'sizes' ? <B6Sizes /> : <B6Curves />)} />;
}

/* ================= 7. class imbalance ================= */
type B7 = 'weights' | 'thresh' | 'run';
function B7Weights() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>1,000 tickets in 4 classes (sizes from the page); weight = N / (classes × class size)</Note>
      <Tab x={-4.75} top={1.3} cols={['tickets', 'weight', 'n × w']} lw={1.0} cw={0.9} ch={0.4} size={0.105} show={(i) => s(i + 1)}
        rows={S7.names.map((n, c) => ({ label: n, cells: [{ t: ci(S7.n[c]) }, { t: f3(S7_W[c]), fill: FILLS.amb }, { t: f2(S7.n[c] * S7_W[c], 0), fill: FILLS.ok }] }))} />
      {s(5) && <Label position={[-4.75, -0.6, 0.1]} size={0.13} color={COL.red} anchorX="left">{`one Security miss at p = .1: ${f2(S7_EX[1].loss, 2)} × ${f2(S7_W[3], 2)} = ${f2(S7_EX[1].wloss, 2)}`}</Label>}
      <Card title="weights that give every class an equal vote" tone="rose" rows={[`weight = ${ci(S7_N)} / (4 × size): ${S7_W.map((w) => f3(w)).join(', ')}`, `each class then totals n × w = ${f2(S7.n[0] * S7_W[0], 0)} of ${ci(S7_N)}: ${pc(S7_SHARE[0], 0)} each`, `General ticket at p = .9: −ln .9 = ${f3(S7_EX[0].loss)}, × ${f3(S7_W[0])} = ${f3(S7_EX[0].wloss)}`, `Security ticket at p = .1: −ln .1 = ${f3(S7_EX[1].loss)}, × ${f3(S7_W[3])} = ${f3(S7_EX[1].wloss)}`, `a Security miss now counts ${f2(S7_EX[1].wloss / S7_EX[0].wloss, 0)} times a General slip`, 'weights change what the loss rewards, not what the model can see']} />
    </group>
  );
}
function B7Thresh() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>ten tickets sorted by the score for the positive class (scores assumed); green = truly positive</Note>
      <Strip x={-4.75} y={1.35} w={0.4} h={0.3} size={0.095} show={() => s(1)} items={S7_SC.map((q) => ({ t: d(q[0]), fill: q[1] ? FILLS.ok : FILLS.neu }))} />
      <Tab x={-4.75} top={0.8} cols={['TP', 'FP', 'FN', 'prec', 'recall', 'F1']} lw={0.8} cw={0.6} ch={0.38} size={0.105} show={(i) => s(i + 2)}
        rows={S7_THR.map((q) => ({ label: `> ${q.t}`, cells: [{ t: String(q.tp) }, { t: String(q.fp) }, { t: String(q.fn) }, { t: f2(q.p, 2) }, { t: f2(q.r, 2) }, { t: f2(q.f1, 2), fill: q.f1 === Math.max(...S7_THR.map((z) => z.f1)) ? FILLS.ok : FILLS.neu }] }))} />
      <Card title="the threshold is a choice" tone="blue" rows={[`${S7_POS} of the 10 tickets are truly positive`, `above ${S7_THR[0].t}: TP ${S7_THR[0].tp}, FP ${S7_THR[0].fp}, FN ${S7_THR[0].fn}: precision ${f2(S7_THR[0].p, 2)}, recall ${f2(S7_THR[0].r, 2)}`, `above ${S7_THR[1].t}: TP ${S7_THR[1].tp}, FP ${S7_THR[1].fp}, FN ${S7_THR[1].fn}: ${f2(S7_THR[1].p, 2)}, ${f2(S7_THR[1].r, 2)}, F1 ${f2(S7_THR[1].f1, 2)}`, `above ${S7_THR[2].t}: TP ${S7_THR[2].tp}, FP ${S7_THR[2].fp}, FN ${S7_THR[2].fn}: ${f2(S7_THR[2].p, 2)}, ${f2(S7_THR[2].r, 2)}`, 'lowering the bar buys recall with precision', 'pick it on validation data, by what a miss and a false alarm cost']} />
    </group>
  );
}
function B7Run() {
  const s = useRow();
  const row = (label: string, c: { acc: number; prec: number; rec: number; macro: number }) => ({ label, cells: [{ t: r3(c.acc) }, { t: r3(c.prec) }, { t: r3(c.rec) }, { t: r3(c.macro), fill: FILLS.amb }] });
  return (
    <group>
      <Note y={1.78}>{`toy: ${IMB.trainN} training, ${IMB.testN} test sentences, about ${pc(IMB.pos)} positive (label flips lift it to ${pc(IMB.testPosMean / IMB.testN, 1)}), ${SEEDS} worlds`}</Note>
      <Tab x={-4.75} top={1.3} cols={['acc', 'prec', 'recall', 'macro-F1']} lw={1.4} cw={0.75} ch={0.4} size={0.1} show={(i) => s(i + 1)}
        rows={[{ label: 'always negative', cells: [{ t: r3(IMB.majAcc) }, { t: '0' }, { t: '0' }, { t: r3(IMB.majMacro), fill: FILLS.bad }] }, row('plain loss, 0.5', IMB.plain.thr05), row('weighted, 0.5', IMB.weighted.thr05), row('plain, tuned bar', IMB.plain.tuned), row('weighted, tuned', IMB.weighted.tuned)]} />
      <Card title="honest result: weights traded, did not win" tone="amber" rows={[`always negative: accuracy ${r3(IMB.majAcc)} yet macro-F1 ${r3(IMB.majMacro)}`, `weights ${f2(IMB.cwMean[0], 2)} and ${f2(IMB.cwMean[1], 2)} (n / (2 × class size), mean)`, `recall of the rare class: ${r3(IMB.plain.thr05.rec)} → ${r3(IMB.weighted.thr05.rec)} with weights`, `but precision ${r3(IMB.plain.thr05.prec)} → ${r3(IMB.weighted.thr05.prec)}; macro-F1 ${r3(IMB.plain.thr05.macro)} → ${r3(IMB.weighted.thr05.macro)}`, `val-tuned threshold: ${r3(IMB.plain.tuned.macro)} plain, ${r3(IMB.weighted.tuned.macro)} weighted`, 'no recipe beat the plain 0.5 here: the effect is recall for precision']} />
    </group>
  );
}
export function ImbalanceMovie() {
  return <Mv<B7> keys={['weights', 'thresh', 'run']} dur={{ weights: dur(6), thresh: dur(6), run: dur(6) }}
    cap={{ weights: '1 · Class weights, by hand', thresh: '2 · Moving the threshold, by hand', run: '3 · The seeded run, reported as it came out' }} names={{ weights: '1 weights', thresh: '2 threshold', run: '3 the run' }}
    render={(k) => (k === 'weights' ? <B7Weights /> : k === 'thresh' ? <B7Thresh /> : <B7Run />)} />;
}

/* ================= 8. multi-label ================= */
type B8 = 'sm' | 'loss' | 'when';
function B8Sm() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the same three logits (assumed) read two ways</Note>
      <Bars x0={-2.9} top={1.3} gap={0.36} W={2.2} max={1} show={(i) => s(i < 3 ? 2 : 3)} items={[
        ...S8.names.map((n, i) => ({ label: `${n} softmax`, v: S8_SM[i], color: COL.blu, text: d(S8_SM[i]) })),
        ...S8.names.map((n, i) => ({ label: `${n} sigmoid`, v: S8_SG[i], color: COL.org, text: d(S8_SG[i]) }))]} />
      <Card title="one winner, or each label on its own" tone="blue" rows={[`logits ${S8.names.map((n, i) => `${n} ${S8.z[i]}`).join(', ')}`, `softmax: e^z = ${S8.z.map((z) => f2(Math.exp(z), 3)).join(', ')} → ${S8_SM.map(d).join(', ')}`, `they sum to ${f3(sum(S8_SM))}: the classes compete`, `sigmoid 1 / (1 + e^−z): ${S8_SG.map(d).join(', ')}`, `they sum to ${f3(sum(S8_SG))}: each label is its own yes or no`, `above .5: ${S8.names.filter((_, i) => S8_PRED[i]).join(' and ')}`]} />
    </group>
  );
}
function B8Loss() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>a ticket that is truly both Billing and Outage (labels 1, 1, 0)</Note>
      <Tab x={-4.75} top={1.3} cols={['sigmoid', 'truth', '−ln']} lw={1.1} cw={0.95} ch={0.4} size={0.105} show={(i) => s(i + 1)}
        rows={S8.names.map((n, i) => ({ label: n, cells: [{ t: d(S8_SG[i]) }, { t: String(S8.y[i]) }, { t: f3(S8_BCE[i]), fill: FILLS.amb }] }))} />
      {s(4) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`mean over labels: ${f3(S8_BCEM)}`}</Label>}
      <Card title="binary cross-entropy, label by label" tone="green" rows={[`Billing: truth 1, −ln ${d(S8_SG[0])} = ${f3(S8_BCE[0])}`, `Outage: truth 1, −ln ${d(S8_SG[1])} = ${f3(S8_BCE[1])}`, `Security: truth 0, −ln (1 − ${d(S8_SG[2])}) = ${f3(S8_BCE[2])}`, `mean of the three = ${f3(S8_BCEM)}`, `softmax, half-and-half target: loss ${f3(S8_CE)} for these logits`, 'even a perfect softmax stays at ln 2 = 0.693, never zero']} />
    </group>
  );
}
function B8When() {
  const s = useRow();
  const rows: [string, string, string][] = [['activation', 'softmax', 'sigmoid each'], ['loss', 'cross-entropy', 'binary CE'], ['decision', 'largest chance', 'each > its bar'], ['chances sum to', '1', `up to ${S8.names.length}`], ['head, 3 labels', ci(S8_HEAD), ci(S8_HEAD)]];
  return (
    <group>
      <Note y={1.78}>one head, two ways of reading it</Note>
      <Tab x={-4.75} top={1.3} cols={['multi-class', 'multi-label']} lw={1.35} cw={1.25} ch={0.4} size={0.105} show={(i) => s(i + 1)}
        rows={rows.map(([l, a, b]) => ({ label: l, cells: [{ t: a, fill: FILLS.blu }, { t: b, fill: FILLS.amb }] }))} />
      <Card title="which one do you have?" tone="amber" rows={['one right answer per text (a ticket has one team): softmax', 'several can be true at once (topics, tags): sigmoid per label', `the head is the same size: 768 × 3 + 3 = ${ci(S8_HEAD)}`, 'only the activation, the loss and the decision rule change', 'multi-label has one threshold per label (rare tags want lower bars)', 'score each label with its own precision and recall']} />
    </group>
  );
}
export function MultiLabelMovie() {
  return <Mv<B8> keys={['sm', 'loss', 'when']} dur={{ sm: dur(6), loss: dur(6), when: dur(6) }}
    cap={{ sm: '1 · Softmax against sigmoid', loss: '2 · The loss for two true labels', when: '3 · Choosing between them' }} names={{ sm: '1 two readings', loss: '2 loss', when: '3 choose' }}
    render={(k) => (k === 'sm' ? <B8Sm /> : k === 'loss' ? <B8Loss /> : <B8When />)} />;
}
