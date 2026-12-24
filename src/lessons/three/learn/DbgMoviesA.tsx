/**
 * Debugging training runs story movies, part 1: step-0 loss, the one-batch test, a doubled softmax, the learning rate, shuffled labels.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: dbgStoryData.ts + dbgRuns.json.
 */
import {
  CFG, INIT, INIT_GAP, LN, LRS, NCLASS, ONE, ONE_BELOW, ONE_LEN, ONE_SAME, QUAD, QUAD_ETA, SH, SH_SAME_PC, SM_BEST, SM_CE, SM_CE2, SM_E, SM_E2, SM_FLOOR, SM_P, SM_Q, af, floorFor, GEO, nz, pc, quadLoss, quadRun,
} from './dbgStoryData';
import { Bars, Cell, COL, CurveBox, FILL, Label, Note, PB, R as Rect, Story, Tab, VB, tt, useRow, useSceneTime, xyOf, type Sc } from './DbgKit';

const f4 = (v: number) => nz(v, 4);
const list = (a: number[], d = 3) => `(${a.map((v) => nz(v, d)).join(', ')})`;

/* ================= 1. step-0 loss ================= */
function I1Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>four classes, nothing learned yet: every class gets the same share</Note>
      {[0, 1, 2, 3].map((k) => s(0) && <VB key={k} x={-4.4 + k * 0.62} y0={-0.7} w={0.46} h={0.25 * 2.2} color={COL.blu} label={'ABCD'[k]} text="0.25" />)}
      {s(1) && <Label position={[-3.1, 0.35, 0.2]} size={0.13} color={COL.red}>{`loss = −ln 0.25 = ${f4(LN.c4)}`}</Label>}
      <Tab x={-4.6} top={-1.3} cols={['ln C']} cw={1.1} lw={1.9} rows={[
        { label: '10 classes', cells: [{ t: f4(LN.c10), fill: FILL.blu }] },
        { label: '50,257 tokens', cells: [{ t: nz(LN.vocab, 3), fill: FILL.blu }] },
      ]} show={(i) => s(i + 2)} />
    </group>
  );
}
function I1Pic() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>loss at step 0, mean over the 64 training rows</Note>
      <Bars x0={-3.4} top={1.2} gap={0.62} W={2.6} max={INIT.big} show={(i) => s(i * 2)} items={[
        { label: 'ln 4: a blind guess', v: LN.c4, color: COL.grn, text: f4(LN.c4) },
        { label: 'our net, sane init', v: INIT.good, color: COL.blu, text: f4(INIT.good) },
        { label: 'output weights × 50', v: INIT.big, color: COL.red, text: f4(INIT.big) },
      ]} />
      {s(3) && <Label position={[-3.3, -0.85, 0.2]} size={0.12} color={COL.red} anchorX="left">far above ln C: the scale of the start is wrong</Label>}
      {s(4) && <Label position={[-3.3, -1.15, 0.2]} size={0.12} color={COL.amb} anchorX="left">far below ln C: the answer is leaking in</Label>}
    </group>
  );
}
export function InitMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · The loss of a blind guess', title: 'what step 0 should read', tone: 'teal', Draw: I1Hand, rows: [
      `${NCLASS} classes, nothing learned: 1/${NCLASS} each`, `loss = −ln(1/4) = ln 4 = ${f4(LN.c4)}`, `10 classes: ln 10 = ${f4(LN.c10)}`, `50,257 tokens: ln 50,257 = ${nz(LN.vocab, 3)}`,
      `our net on 64 rows: ${f4(INIT.good)}`, `that is ${f4(INIT_GAP)} above ln 4 (${pc(INIT_GAP / LN.c4, 1)})`] },
    { key: 'pic', name: '2 the picture', cap: '2 · Our network against the expected value', title: 'step 0 against ln C', tone: 'amber', Draw: I1Pic, rows: [
      `expected ln 4 = ${f4(LN.c4)}`, `healthy start: ${f4(INIT.good)}, ${pc(INIT_GAP / LN.c4, 1)} above`, `output weights × 50: ${f4(INIT.big)}`, `that is ${nz(INIT.big / LN.c4, 1)} × the blind guess: a bug`,
      'a start near 0.03: labels leak into the inputs', `validation loss at step 0: ${f4(INIT.goodVal)}`] },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 2. overfit one batch ================= */
function O2Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>8 training rows, their labels, and what loss means for them</Note>
      {ONE.labels.map((y, i) => s(0) && <Cell key={i} x={-4.2 + i * 0.52} y={1.1} w={0.46} h={0.4} fill={['#dbeafe', '#ffedd5', '#dcfce7', '#ede9fe'][y]} text={String(y)} size={0.14} />)}
      <Label position={[-4.45, 1.5, 0.1]} size={0.11} color={COL.slate} anchorX="left">row labels</Label>
      {[[1, 0, `${f4(ONE.ok.loss[0])}`], [2, ONE_BELOW.ok, '< 0.05'], [3, ONE_LEN, nz(ONE.ok.loss[ONE_LEN], 4)]].map(([i, st, v]) => s(i as number) && (
        <group key={i as number}>
          <Cell x={-3.6} y={0.35 - ((i as number) - 1) * 0.55} w={1.0} h={0.4} fill="#f1f5f9" text={`step ${st}`} size={0.12} />
          <Cell x={-2.55} y={0.35 - ((i as number) - 1) * 0.55} w={1.0} h={0.4} fill={FILL.amb} text={String(v)} size={0.12} />
        </group>
      ))}
    </group>
  );
}
function O2Pic() {
  const t = useSceneTime();
  return <CurveBox b={PB([0, ONE_LEN], [0, 1.6])} title="loss on the same 8 rows" xl="step" yl="loss" xt={[0, 50, 100, 150]} yt={[0, 0.5, 1, 1.5]} prog={tt(t, 0.3, 5)} series={[
    { xy: xyOf(ONE.ok.loss), color: COL.grn, name: 'correct' }, { xy: xyOf(ONE.nostep.loss), color: COL.red, name: 'no update (lr 0)' },
    { xy: xyOf(ONE.soft2.loss), color: COL.org, name: 'softmax twice' }, { xy: xyOf(ONE.shuffled.loss), color: COL.vio, name: 'labels shuffled' }]} />;
}
function O2Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>loss after 150 steps on 8 rows</Note>
      <Bars x0={-3.4} top={1.25} gap={0.5} W={2.4} max={1.4} show={(i) => s(i)} items={[
        { label: 'correct', v: ONE.ok.loss[ONE_LEN], color: COL.grn, text: f4(ONE.ok.loss[ONE_LEN]) },
        { label: 'shuffled labels', v: ONE.shuffled.loss[ONE_LEN], color: COL.vio, text: f4(ONE.shuffled.loss[ONE_LEN]) },
        { label: 'softmax twice', v: ONE.soft2.loss[ONE_LEN], color: COL.org, text: f4(ONE.soft2.loss[ONE_LEN]) },
        { label: 'no update', v: ONE.nostep.loss[ONE_LEN], color: COL.red, text: f4(ONE.nostep.loss[ONE_LEN]) },
      ]} />
    </group>
  );
}
export function OneBatchMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · What a loss of 1.309 means for 8 rows', title: 'memorise 8 rows', tone: 'teal', Draw: O2Hand, rows: [
      `8 rows, labels ${ONE.labels.join(' ')}; lr 0.2, plain descent`, `step 0: loss ${f4(ONE.ok.loss[0])}, e^−${nz(ONE.ok.loss[0], 3)} = ${pc(GEO(ONE.ok.loss[0]), 0)} on the right class`,
      `step ${ONE_BELOW.ok}: loss < 0.05, over ${pc(GEO(0.05), 0)} on the right class`, `step ${ONE_LEN}: loss ${f4(ONE.ok.loss[ONE_LEN])}, accuracy ${pc(ONE.ok.tacc[ONE_LEN], 0)}`] },
    { key: 'pic', name: '2 the picture', cap: '2 · The same 8 rows with four different pipelines', title: 'one batch, four pipelines', tone: 'amber', Draw: O2Pic, rows: [
      `correct: under 0.05 by step ${ONE_BELOW.ok}`, `no update: stays ${f4(ONE.nostep.loss[ONE_LEN])}`, `softmax twice: stalls near ${f4(ONE.soft2.loss[ONE_LEN])}`,
      `labels shuffled: also falls, by step ${ONE_BELOW.shuffled}`] },
    { key: 'gen', name: '3 what it catches', cap: '3 · What the test can and cannot see', title: 'reading the result', tone: 'green', Draw: O2Gen, rows: [
      'falls to ~0 fast: forward, loss, update work', 'flat at the start value: the update never ran', 'stalls at a floor: the loss gets the wrong input',
      `shuffled labels pass too (${ONE_SAME} of 8 kept a label)`, 'so it cannot catch label bugs: step 5'] },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 3. softmax twice ================= */
function S3Hand() {
  const s = useRow();
  const put = (x: number, v: number[], col: string, nm: string, on: boolean) => on && v.map((p, k) => <VB key={`${nm}${k}`} x={x + k * 0.58} y0={-1.0} w={0.4} h={p * 1.9} color={col} label={`${k + 1}`} text={nz(p, 3)} />);
  return (
    <group>
      <Note y={1.78}>logits (2, 1, 0, −1), the right class is class 1</Note>
      {put(-4.5, SM_P, COL.grn, 'p', s(2))}
      {s(2) && <Label position={[-3.5, 1.2, 0.2]} size={0.12} color={COL.grn}>p = softmax(z)</Label>}
      {put(-1.9, SM_Q, COL.amb, 'q', s(5))}
      {s(5) && <Label position={[-0.9, 1.2, 0.2]} size={0.12} color={COL.org}>q = softmax(p)</Label>}
    </group>
  );
}
function S3Pic() {
  const t = useSceneTime();
  const b = PB([0, ONE_LEN], [0, 1.6]);
  return <CurveBox b={b} title="8-row test, loss on the second softmax" xl="step" yl="loss" xt={[0, 50, 100, 150]} yt={[0, 0.5, 1, 1.5]} prog={tt(t, 0.3, 5)}
    refs={[{ y: SM_FLOOR, color: COL.red, label: `floor ${f4(SM_FLOOR)}` }]} series={[{ xy: xyOf(ONE.ok.loss), color: COL.grn, name: 'correct' }, { xy: xyOf(ONE.soft2.loss), color: COL.org, name: 'softmax twice' }]} />;
}
export function Softmax2Movie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · One example, loss computed both ways', title: 'softmax once, then twice', tone: 'teal', Draw: S3Hand, rows: [
      `e^z = ${list(SM_E)}, sum ${nz(SM_E.reduce((a, v) => a + v, 0), 3)}`, `p = ${list(SM_P)}`, `right loss: −ln ${nz(SM_P[0], 3)} = ${f4(SM_CE)}`,
      `bug: e^p = ${list(SM_E2)}`, `q = ${list(SM_Q)}`, `bug loss: −ln ${nz(SM_Q[0], 3)} = ${f4(SM_CE2)}`] },
    { key: 'pic', name: '2 the floor', cap: '2 · The best a doubled softmax can ever do', title: 'a floor on the loss', tone: 'rose', Draw: S3Pic, rows: [
      'most confident: z = (20, 0, 0, 0), p ≈ (1, 0, 0, 0)', `second softmax: e^1 = 2.718 against 1 + 1 + 1`, `q = 2.718 / 5.718 = ${f4(SM_BEST)}`,
      `loss can never go below −ln ${f4(SM_BEST)} = ${f4(SM_FLOOR)}`, `8-row test after 150 steps: ${f4(ONE.soft2.loss[ONE_LEN])}`, `10 classes: floor ln(1 + 9/e) = ${f4(floorFor(10))}`] },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 4. the learning rate ================= */
function L4Hand() {
  const t = useSceneTime();
  const n = 6;
  const b = PB([0, n], [-3.2, 3.2]);
  return <CurveBox b={b} title="w after each update (start 1)" xl="step" yl="w" xt={[0, 1, 2, 3, 4, 5, 6]} yt={[-3, -2, -1, 0, 1, 2, 3]} prog={tt(t, 1.2, 6)} refs={[{ y: 0, color: COL.slate }]} series={[
    { xy: quadRun(QUAD_ETA[0], n).map((w, i) => [i, w] as [number, number]), color: COL.grn, name: 'η = 0.1' }, { xy: quadRun(QUAD_ETA[1], n).map((w, i) => [i, w] as [number, number]), color: COL.red, name: 'η = 1.1' },
    { xy: quadRun(QUAD_ETA[2], n).map((w, i) => [i, w] as [number, number]), color: COL.blu, name: 'η = 0.0005' }]} />;
}
const lrSeries = (): { xy: [number, number][]; color: string; name: string }[] => [
  { xy: xyOf(LRS.low.loss), color: COL.blu, name: 'lr 0.0005' }, { xy: xyOf(LRS.ok.loss), color: COL.grn, name: 'lr 0.1' }, { xy: xyOf(LRS.mid.loss), color: COL.org, name: 'lr 0.5' }, { xy: xyOf(LRS.high.loss), color: COL.red, name: 'lr 3' }];
function L4Pic() {
  const t = useSceneTime();
  return <CurveBox b={PB([0, 200], [0, 2.4])} title="training loss, 64 rows" xl="step" yl="loss" xt={[0, 50, 100, 150, 200]} yt={[0, 1, 2]} prog={tt(t, 0.3, 6)} refs={[{ y: LN.c4, color: COL.slate, label: 'ln 4' }]} series={lrSeries()} />;
}
function L4Gen() {
  const s = useRow();
  const ks = ['low', 'ok', 'mid', 'high'] as const;
  return (
    <group>
      <Note y={1.78}>step 200 of each run</Note>
      <Tab x={-4.7} top={1.3} cols={['loss', '‖g‖', 'val acc']} cw={0.95} lw={1.3} ch={0.42} rows={ks.map((k) => ({
        label: `lr ${LRS[k].lr}`, cells: [{ t: af(LRS[k].loss, 200, 3), fill: FILL.neu }, { t: af(LRS[k].gn, 200, 3), fill: k === 'high' ? FILL.bad : FILL.neu }, { t: pc(LRS[k].vacc[200] ?? 0, 1), fill: FILL.neu }] }))} show={(i) => s(i)} />
    </group>
  );
}
export function LrMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · One weight, three learning rates', title: 'w ← w(1 − 2η), by hand', tone: 'teal', Draw: L4Hand, rows: [
      `loss = ½·${QUAD.lam}·w² = w², gradient 2w, start w = ${QUAD.w0}`, `η = 0.1: factor ${nz(1 - 2 * 0.1, 2)}: w = ${quadRun(0.1).map((w) => nz(w, 3)).join(', ')}`,
      `η = 1.1: factor ${nz(1 - 2 * 1.1, 2)}: w = ${quadRun(1.1).map((w) => nz(w, 3)).join(', ')}`, `η = 0.0005: factor ${nz(1 - 2 * 0.0005, 4)}: w = ${quadRun(0.0005).map((w) => nz(w, 4)).join(', ')}`,
      `loss after 3 steps: ${nz(quadLoss(quadRun(0.1)[3]), 3)}, ${nz(quadLoss(quadRun(1.1)[3]), 3)}, ${nz(quadLoss(quadRun(0.0005)[3]), 3)}`, 'safe only if |1 − 2η| < 1: 0 < η < 1'] },
    { key: 'pic', name: '2 the network', cap: '2 · The same four rates on the 1,412-weight network', title: 'four rates, one network', tone: 'amber', Draw: L4Pic, rows: [
      `lr 0.0005: ${af(LRS.low.loss, 0, 4)} → ${af(LRS.low.loss, 200, 4)}, still slow`, `lr 0.1: ${af(LRS.ok.loss, 0, 4)} → ${af(LRS.ok.loss, 200, 3)}`, `lr 0.5: ${af(LRS.mid.loss, 200, 4)} on train, val ${af(LRS.mid.vloss, 200, 2)}`,
      `lr 3: ${af(LRS.high.loss, 200, 4)} = ln 4, never moves`] },
    { key: 'gen', name: '3 stuck at ln C', cap: '3 · Two kinds of stuck', title: 'is the gradient zero?', tone: 'green', Draw: L4Gen, rows: [
      `lr 0.0005 is at ${af(LRS.low.loss, 200, 3)}, ‖g‖ ${af(LRS.low.gn, 200, 3)}: moving, slowly`, `lr 3 is at ${af(LRS.high.loss, 200, 4)}, ‖g‖ ${af(LRS.high.gn, 200, 3)}: dead network`,
      'same loss, opposite fixes: print ‖g‖ first'] },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 5. shuffled labels ================= */
const SHKEPT = SH.sameLabels;
function H5Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the 64 training rows: green kept their label by luck</Note>
      {Array.from({ length: CFG.nTrain }, (_, i) => s(1) && <Rect key={i} x={-4.5 + (i % 16) * 0.26} y={1.2 - Math.floor(i / 16) * 0.26} w={0.22} h={0.22} color={i < SHKEPT ? '#86efac' : '#cbd5e1'} />)}
      {s(1) && <Label position={[-4.5, 0.05, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`${SHKEPT} green of ${CFG.nTrain}: ${pc(SH_SAME_PC, 1)}, close to the 25% chance`}</Label>}
      {s(3) && <Label position={[-4.5, -0.45, 0.1]} size={0.12} color={COL.red} anchorX="left">best possible guess on new rows: 25% right, loss ln 4</Label>}
    </group>
  );
}
function H5Pic() {
  const t = useSceneTime();
  const dx = 3;
  return <CurveBox b={PB([0, 600], [0, 5])} title="64 rows, 600 steps" xl="step" yl="loss" xt={[0, 200, 400, 600]} yt={[0, 1, 2, 3, 4, 5]} prog={tt(t, 0.3, 6)} series={[
    { xy: xyOf(SH.run.loss, dx), color: COL.vio, name: 'shuffled: train', width: 2.4 }, { xy: xyOf(SH.run.vloss, dx), color: COL.vio, name: 'shuffled: val', dashed: true, width: 1.6 },
    { xy: xyOf(SH.ok.loss, dx), color: COL.grn, name: 'true labels: train' }, { xy: xyOf(SH.ok.vloss, dx), color: COL.grn, name: 'true labels: val', dashed: true, width: 1.6 }]} />;
}
export function ShuffledMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · What shuffled labels leave behind', title: 'nothing to learn', tone: 'teal', Draw: H5Hand, rows: [
      'shuffle the 64 labels (Fisher–Yates, seeded)', `${SHKEPT} of 64 keep their label by luck: ${pc(SH_SAME_PC, 1)}`, 'no input pattern predicts the label any more',
      'chance accuracy 1/4 = 25%, chance loss ln 4', 'the net has 1,412 weights: enough to memorise 64 rows'] },
    { key: 'pic', name: '2 the picture', cap: '2 · Train falls anyway, validation does not care', title: 'memorising noise', tone: 'rose', Draw: H5Pic, rows: [
      `shuffled train loss ${af(SH.run.loss, 0, 4)} → ${af(SH.run.loss, 200, 4)}`, `shuffled train accuracy ${pc(SH.run.tacc[0], 1)} → ${pc(SH.run.tacc[200], 0)}`, `shuffled val accuracy ${pc(SH.run.vacc[200], 2)}, chance 25%`,
      `true labels: val accuracy ${pc(SH.ok.vacc[200], 2)}`, `val loss ${af(SH.run.vloss, 200, 3)} shuffled, ${af(SH.ok.vloss, 200, 3)} true`, 'a falling train loss alone proves nothing'] },
  ];
  return <Story scenes={scenes} />;
}
