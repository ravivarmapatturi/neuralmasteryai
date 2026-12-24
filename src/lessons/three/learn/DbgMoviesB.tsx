/**
 * Debugging training runs story movies, part 2: a forgotten zero_grad, leaked validation rows, dead ReLUs, gradient size per layer.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: dbgStoryData.ts + dbgRuns.json.
 */
import {
  ACC, DEAD_EX, DEAD_HI, DEAD_PRE, DEAD_UNITS, DEPTH, DEPTH_FACTOR, DEPTH_FIRST_LAST, DEPTH_KEYS, DEPTH_N, LEAK, LEAK_LOSS_MIX, LEAK_MIX, LRS, ZG, ZG_BUG, ZG_OK, af, deadTotal, depthRatio, nz, pc, sci, zgRun,
} from './dbgStoryData';
import { Bars, Chain, COL, CurveBox, FILL, Label, Note, PB, R as Rect, Story, Tab, tt, useRow, useSceneTime, xyOf, type Sc } from './DbgKit';

const f4 = (v: number) => nz(v, 4);

/* ================= 6. a forgotten zero_grad ================= */
function Z6Hand() {
  const t = useSceneTime();
  const n = 6, ok = zgRun(false, n), bug = zgRun(true, n);
  const pts = (r: typeof ok) => [ZG.w0, ...r.map((q) => q.wNext)].map((w, i) => [i, w] as [number, number]);
  return <CurveBox b={PB([0, n], [0, 2])} title="w after each update" xl="step" yl="w" xt={[0, 1, 2, 3, 4, 5, 6]} yt={[0, 0.5, 1, 1.5, 2]} prog={tt(t, 1.2, 6)} refs={[{ y: 0.5, color: COL.slate, label: 'answer 0.5' }]}
    series={[{ xy: pts(ok), color: COL.grn, name: 'gradient cleared' }, { xy: pts(bug), color: COL.red, name: 'gradient kept adding up' }]} />;
}
function Z6Pic() {
  const t = useSceneTime();
  return <CurveBox b={PB([0, 60], [0, 3])} title="the 1,412-weight net, 60 steps" xl="step" yl="loss" xt={[0, 20, 40, 60]} yt={[0, 1, 2, 3]} prog={tt(t, 0.3, 6)} series={[
    { xy: xyOf(ACC.ok.loss), color: COL.grn, name: 'right: train' }, { xy: xyOf(ACC.ok.vloss), color: COL.grn, name: 'right: val', width: 1.6 },
    { xy: xyOf(ACC.bug.loss), color: COL.red, name: 'forgot: train' }, { xy: xyOf(ACC.bug.vloss), color: COL.red, name: 'forgot: val', width: 1.6 }]} />;
}
export function ZeroGradMovie() {
  const L = (i: number) => `step ${i + 1}: g = ${nz(ZG_OK[i].g, 3)}; right w → ${nz(ZG_OK[i].wNext, 3)}; forgot G = ${nz(ZG_BUG[i].used, 3)}, w → ${nz(ZG_BUG[i].wNext, 4)}`;
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · One weight, three steps, with and without clearing', title: 'g adds up if never cleared', tone: 'teal', Draw: Z6Hand, rows: [
      `w = ${ZG.w0}, x = ${ZG.x}, y = ${ZG.y}, lr = ${ZG.lr}; the answer is w = 0.5`, L(0), L(1), L(2), 'g = (w·x − y)·x; the update uses G, the running sum', 'the forgetful run passes w = 0.5 at step 2'] },
    { key: 'pic', name: '2 the network', cap: '2 · The same mistake in the network', title: 'a bug that looks like a win', tone: 'rose', Draw: Z6Pic, rows: [
      `step 60 train loss: forgot ${f4(ACC.bug.loss[60] ?? 0)}, right ${f4(ACC.ok.loss[60] ?? 0)}`, `step 60 val loss: forgot ${f4(ACC.bug.vloss[60] ?? 0)}, right ${f4(ACC.ok.vloss[60] ?? 0)}`,
      `step 60 val accuracy: ${pc(ACC.bug.vacc[60], 2)} against ${pc(ACC.ok.vacc[60], 2)}`, 'the summed gradient acts like a growing step size', 'clue: val loss climbs while train falls'] },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 7. leaked validation rows ================= */
function K7Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>100 validation rows: amber = the row also sits in the training set</Note>
      {Array.from({ length: LEAK.nVal }, (_, i) => s(1) && <Rect key={i} x={-4.5 + (i % 20) * 0.2} y={1.35 - Math.floor(i / 20) * 0.2} w={0.17} h={0.17} color={i < LEAK.nLeak ? '#fbbf24' : '#93c5fd'} />)}
      {s(2) && <Label position={[-4.5, 0.15, 0.1]} size={0.12} color={COL.org} anchorX="left">{`${LEAK.nLeak} copies: the net recalls ${pc(LEAK.accLeaked, 0)} of them`}</Label>}
      {s(3) && <Label position={[-4.5, -0.15, 0.1]} size={0.12} color={COL.blu} anchorX="left">{`${LEAK.nVal - LEAK.nLeak} clean rows: ${pc(LEAK.accClean, 0)}`}</Label>}
      {s(4) && <Label position={[-4.5, -0.55, 0.1]} size={0.13} color={COL.red} anchorX="left">{`reported: ${pc(LEAK_MIX, 0)} (true: ${pc(LEAK.accClean, 0)})`}</Label>}
    </group>
  );
}
function K7Pic() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>accuracy of the same trained net on different row sets</Note>
      <Bars x0={-3.4} top={1.25} gap={0.5} W={2.4} max={1} show={(i) => s(i + 1)} items={[
        { label: 'train (64)', v: LEAK.accTrain, color: COL.slate, text: pc(LEAK.accTrain, 0) }, { label: 'val, all 100', v: LEAK.accAll, color: COL.amb, text: pc(LEAK.accAll, 0) },
        { label: 'val, 60 clean', v: LEAK.accClean, color: COL.blu, text: pc(LEAK.accClean, 0) }, { label: 'val, 40 copies', v: LEAK.accLeaked, color: COL.red, text: pc(LEAK.accLeaked, 0) }]} />
    </group>
  );
}
export function LeakMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Counting the copies, then blending the accuracies', title: 'a hash finds the copies', tone: 'teal', Draw: K7Hand, rows: [
      '64 training rows, 100 validation rows (assumed)', `hash each row's 6 numbers: ${LEAK.nLeak} validation hashes match training`, `accuracy on those ${LEAK.nLeak}: ${pc(LEAK.accLeaked, 0)}`,
      `accuracy on the other ${LEAK.nVal - LEAK.nLeak}: ${pc(LEAK.accClean, 0)}`, `blend: (${LEAK.nLeak}×1 + ${LEAK.nVal - LEAK.nLeak}×${nz(LEAK.accClean, 2)}) / ${LEAK.nVal} = ${pc(LEAK_MIX, 0)}`] },
    { key: 'pic', name: '2 the picture', cap: '2 · The copies lift validation, and the honest number hides', title: 'leakage inflates val', tone: 'rose', Draw: K7Pic, rows: [
      `val loss, all ${LEAK.nVal}: ${f4(LEAK.lossAll)}`, `val loss, ${LEAK.nVal - LEAK.nLeak} clean: ${f4(LEAK.lossClean)}`, `val loss, ${LEAK.nLeak} copies: ${f4(LEAK.lossLeaked)}`,
      `blend ${f4(LEAK_LOSS_MIX)}: ${pc(1 - LEAK_LOSS_MIX / LEAK.lossClean, 0)} lower than the honest loss`, 'fix: dedupe by hash, split by group or date'] },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 8. dead ReLUs ================= */
function D8Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>one unit, z = x₁ − x₂ − 3, on four inputs</Note>
      <Tab x={-4.6} top={1.3} cols={['z', 'ReLU', 'slope']} cw={0.85} lw={1.3} ch={0.4} show={(i) => s(i + 1)} rows={DEAD_EX.pts.map((p, i) => ({
        label: `(${p.map((v) => nz(v, 0)).join(', ')})`, cells: [{ t: nz(DEAD_PRE[i], 0), fill: FILL.bad }, { t: '0', fill: FILL.neu }, { t: '0', fill: FILL.neu }] }))} />
      {s(4) && <Label position={[-4.5, -0.55, 0.1]} size={0.13} color={COL.red} anchorX="left">no input switches it on: no gradient, no update</Label>}
    </group>
  );
}
function D8Pic() {
  const t = useSceneTime();
  const n = 12, L2 = DEAD_HI.slice(0, n + 1).map((d, i) => [i, d[1]] as [number, number]);
  return <CurveBox b={PB([0, n], [0, 32])} title="lr 3: dead units in layer 2 (of 32)" xl="step" yl="dead units" xt={[0, 2, 4, 6, 8, 10, 12]} yt={[0, 8, 16, 24, 32]} prog={tt(t, 0.3, 6)} series={[{ xy: L2, color: COL.red, name: 'dead in layer 2' }]} refs={[{ y: 32, color: COL.slate, label: 'all 32' }]} />;
}
export function DeadReluMovie() {
  const d = (i: number) => DEAD_HI[i];
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · A unit no input can switch on', title: 'a dead unit, by hand', tone: 'teal', Draw: D8Hand, rows: [
      'unit: z = x₁ − x₂ − 3, output max(0, z)', `(2, 1): 2 − 1 − 3 = ${nz(DEAD_PRE[0], 0)} → 0`, `(1, 2): 1 − 2 − 3 = ${nz(DEAD_PRE[1], 0)} → 0`, `(0, 0) → ${nz(DEAD_PRE[2], 0)}; (−1, −2) → ${nz(DEAD_PRE[3], 0)}; both give 0`,
      'ReLU slope below zero is 0, so the weight gradient is 0', 'no gradient, no update: it stays dead'] },
    { key: 'pic', name: '2 the network', cap: '2 · A learning rate of 3 kills layer 2 in seven steps', title: 'counting dead units', tone: 'rose', Draw: D8Pic, rows: [
      `step 0, before any update: ${d(0)[1]} of 32 dead in layer 2`, `step 2: ${d(2)[1]} of 32; step 4: ${d(4)[1]}; step 7: ${d(7)[1]} of 32`, `layer 1: ${d(7)[0]} dead; total ${deadTotal(d(7))} of ${DEAD_UNITS} = ${pc(deadTotal(d(7)) / DEAD_UNITS, 0)}`,
      `loss ${af(LRS.high.loss, 200, 4)} = ln 4, gradient norm ${af(LRS.high.gn, 200, 1)}`, `lr 0.1 and 0.5: ${deadTotal(LRS.ok.deadAt[200])} and ${deadTotal(LRS.mid.deadAt[200])} dead at step 200`, 'check: units with zero output on a whole batch'] },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 9. gradient size per layer ================= */
function G9Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>signal going back through the layers, each pass × 0.5 (assumed)</Note>
      <Chain y={0.9} x0={-4.7} w={0.72} gap={0.06} items={Array.from({ length: DEPTH_N }, (_, i) => nz(0.5 ** i, 4))} show={(i) => s(i === 0 ? 0 : 1)} colors={Array.from({ length: DEPTH_N }, () => COL.blu)} />
      {Array.from({ length: DEPTH_N }, (_, i) => <Label key={i} position={[-4.7 + 0.36 + i * 0.78, 0.55, 0.1]} size={0.1} color={COL.slate}>{`L${DEPTH_N - i}`}</Label>)}
      {s(3) && <Label position={[-4.5, -0.1, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`measured, weights × 0.5: layer 1 / layer 6 = ${nz(DEPTH_FIRST_LAST.small, 4)}`}</Label>}
      {s(5) && <Label position={[-4.5, -0.45, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`measured, weights × 2: layer 1 / layer 6 = ${nz(DEPTH_FIRST_LAST.big, 1)}`}</Label>}
    </group>
  );
}
function G9Pic() {
  const s = useRow();
  const fill = (v: number) => (v < 0.1 ? FILL.bad : v > 5 ? FILL.amb : FILL.ok);
  const nm: Record<(typeof DEPTH_KEYS)[number], string> = { small: 'weights × 0.5', good: 'weights × 1', big: 'weights × 2' };
  return (
    <group>
      <Note y={1.78}>signal reaching each layer, divided by the signal at layer 6</Note>
      <Tab x={-4.7} top={1.15} cols={Array.from({ length: DEPTH_N }, (_, i) => `L${i + 1}`)} cw={0.62} lw={1.15} ch={0.42} size={0.1} show={(i) => s(i + 1)}
        rows={DEPTH_KEYS.map((k) => ({ label: nm[k], cells: depthRatio(k).map((v) => ({ t: nz(v, v < 1 ? 3 : 1), fill: fill(v) })) }))} />
      {s(4) && <Label position={[-4.6, -0.2, 0.1]} size={0.12} color={COL.slate} anchorX="left">red: vanishing, amber: exploding, green: steady</Label>}
    </group>
  );
}
export function DepthMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Five passes, each one shrinking or doubling the signal', title: 'a power of the factor', tone: 'teal', Draw: G9Hand, rows: [
      `${DEPTH_N} weight layers: the gradient crosses ${DEPTH_N - 1} of them`, `each shrinks it by half: 0.5^${DEPTH_N - 1} = ${nz(DEPTH_FACTOR.half, 5)}`, `each doubles it: 2^${DEPTH_N - 1} = ${DEPTH_FACTOR.twice}`,
      `measured at layer 6: ${sci(DEPTH.small.da[DEPTH_N - 1], 2)}; at layer 1: ${sci(DEPTH.small.da[0], 2)}`, `ratio ${nz(DEPTH_FIRST_LAST.small, 4)} against ${nz(DEPTH_FACTOR.half, 4)} predicted`, `weights × 2: ratio ${nz(DEPTH_FIRST_LAST.big, 1)} against ${DEPTH_FACTOR.twice}`] },
    { key: 'pic', name: '2 the network', cap: '2 · Three initialisations of the same six-layer network', title: 'signal per layer, relative to layer 6', tone: 'amber', Draw: G9Pic, rows: [
      `weights × 0.5: layer 1 gets ${nz(depthRatio('small')[0], 3)} of layer 6`, `weights × 1: ${nz(Math.min(...depthRatio('good')), 2)} to ${nz(Math.max(...depthRatio('good')), 2)} across layers: steady`, `weights × 2: layer 1 gets ${nz(depthRatio('big')[0], 1)} × layer 6`,
      `step-0 loss: ${f4(DEPTH.small.loss0)}, ${f4(DEPTH.good.loss0)}, ${f4(DEPTH.big.loss0)}`, 'log ‖g‖ per layer: flat is healthy'] },
  ];
  return <Story scenes={scenes} />;
}
