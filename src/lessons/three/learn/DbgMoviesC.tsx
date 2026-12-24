/**
 * Debugging training runs story movies, part 3: tracing a NaN, the finite-difference gradient check, reading curves, the checklist and the sheet.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: dbgStoryData.ts + dbgRuns.json.
 */
import {
  ACC, CV, CV_STEP, EXP_MAX, GC, GCK, GC_EPS, GC_ERR, GC_G1, GC_G1_BUG, GC_H, GC_NUM, GC_OUT, INIT, LEAK, LEAK_MIX, LN, NAIVE, NAN, NAN_AT, SM_FLOOR, SH, bestVal, gcLoss, gcNum, gcRel, last, nz, pc, sci, af,
} from './dbgStoryData';
import { Bars, Cell, Chain, COL, CurveBox, FILL, Label, LogAxis, Note, PB, R as Rect, Seg, Story, Tab, bx, logX, tt, useRow, useSceneTime, xyOf, type Sc } from './DbgKit';

const f4 = (v: number) => nz(v, 4);

/* ================= 10. tracing a NaN ================= */
function N10Hand() {
  const s = useRow();
  const rows: [number, string][] = [[700, sci(Math.exp(700), 2)], [709, sci(Math.exp(709), 2)], [710, '∞'], [1000, '∞']];
  return (
    <group>
      <Note y={1.78}>e^z in 64-bit floats, the naive softmax numerator</Note>
      <Tab x={-4.6} top={1.3} cols={['naive e^z']} cw={1.6} lw={1.2} ch={0.4} show={(i) => s(i)} rows={rows.map(([z, v]) => ({ label: `z = ${z}`, cells: [{ t: v, fill: v === '∞' ? FILL.bad : FILL.ok }] }))} />
      {s(4) && <Label position={[-4.5, -0.6, 0.1]} size={0.12} color={COL.red} anchorX="left">{`∞ / (∞ + 1) = NaN`}</Label>}
    </group>
  );
}
function N10Pic() {
  const s = useRow();
  const z = NAN.run.maxZ as number[], X0 = -4.4, W = 3.6, Y = -0.2;
  return (
    <group>
      <Note y={1.78}>largest |logit| at each step, lr 10 (assumed), naive softmax</Note>
      <LogAxis x0={X0} y={Y} W={W} lo={0} hi={6} ticks={[0, 1, 2, 3, 4, 5, 6]} />
      {s(3) && <Seg a={[logX(X0, W, 0, 6, EXP_MAX), Y - 0.2]} b={[logX(X0, W, 0, 6, EXP_MAX), Y + 1.2]} color={COL.red} width={2} dashed />}
      {s(3) && <Label position={[logX(X0, W, 0, 6, EXP_MAX), Y + 1.35, 0.2]} size={0.1} color={COL.red}>{`e^z overflows above ${nz(EXP_MAX, 2)}`}</Label>}
      {z.map((v, i) => s(i === 0 ? 0 : i === 1 ? 1 : 2) && (
        <group key={i}>
          <Rect x={logX(X0, W, 0, 6, v) - 0.07} y={Y + 0.1} w={0.14} h={0.14} color={i === 2 ? COL.red : COL.blu} z={0.2} />
          <Label position={[logX(X0, W, 0, 6, v) + (i === 2 ? 0.1 : 0), Y + 0.45 + (i % 2) * 0.3, 0.2]} size={0.1} color={COL.ink} anchorX={i === 2 ? 'right' : 'center'}>{`step ${i}: ${Math.round(v).toLocaleString('en-US')}`}</Label>
        </group>
      ))}
    </group>
  );
}
export function NanMovie() {
  const st = NAN.stable.loss;
  const g = NAN.run.gn as number[];
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Where a NaN is born', title: 'exp overflows, then NaN', tone: 'teal', Draw: N10Hand, rows: [
      `logits (1000, 0): naive e^1000 = ${NAIVE.e1000 === Infinity ? '∞' : '?'} (float max 1.8e308)`, 'naive p = ∞ / (∞ + 1) = NaN', 'stable: subtract the max, (1000, 0) − 1000 = (0, −1000)',
      `e^0 = 1, e^−1000 = ${NAIVE.em1000}, so p = (1, 0)`, `overflow starts at z = ${nz(EXP_MAX, 2)}`, '−ln 0 = ∞: use log-softmax = z − max − ln Σ e^(z − max)'] },
    { key: 'pic', name: '2 the trace', cap: '2 · Walking back from the first NaN to its cause', title: 'which step, which tensor', tone: 'rose', Draw: N10Pic, rows: [
      `lr 10, naive softmax: step 0 loss ${f4(NAN.run.loss[0] ?? 0)}, ‖g‖ ${f4(g[0])}`, `step 1: loss ${f4(NAN.run.loss[1] ?? 0)}, ‖g‖ ${f4(g[1])}, largest |logit| ${nz((NAN.run.maxZ as number[])[1], 2)}`,
      `step ${NAN_AT}: largest |logit| ${nz((NAN.run.maxZ as number[])[2], 0)} > ${nz(EXP_MAX, 2)}, so e^z = ∞`, `step ${NAN_AT}: loss = NaN, the first bad number`,
      `stable softmax, same rate: step 2 loss ${nz(st[2] ?? 0, 1)}, finite but ruined`, `the warning was step 1: gradient ${nz(g[1] / g[0], 1)} × step 0`] },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 11. gradient check ================= */
function C11Hand() {
  const s = useRow();
  const items = ['x 1.5', `${nz(GC.w1 * GC.x, 1)}`, nz(GC_H, 4), nz(GC_OUT, 4), nz(gcLoss(GC.w1, GC.w2), 4)];
  const names = ['input', '× w1', 'tanh', '× w2', '½(out − y)²'];
  return (
    <group>
      <Note y={1.78}>out = w2 · tanh(w1 · x), loss = ½ (out − y)²</Note>
      <Chain y={0.95} x0={-4.7} w={0.82} gap={0.12} items={items} show={(i) => s(i === 0 ? 0 : 1)} />
      {names.map((n, i) => <Label key={n} position={[-4.7 + 0.41 + i * 0.94, 0.55, 0.1]} size={0.1} color={COL.slate}>{n}</Label>)}
      {s(2) && <Label position={[-4.6, 0.0, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`backprop dL/dw1 = ${f4(GC_G1)}`}</Label>}
      {s(3) && <Label position={[-4.6, -0.35, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`finite difference = ${f4(GC_NUM)}`}</Label>}
      {s(5) && <Label position={[-4.6, -0.7, 0.1]} size={0.12} color={COL.red} anchorX="left">{`bug: ${f4(GC_G1_BUG)} (no 1 − h²)`}</Label>}
    </group>
  );
}
function C11Pic() {
  const s = useRow();
  const [a, b] = GCK;
  return (
    <group>
      <Note y={1.78}>one weight, 8 rows, 6-8-4 network</Note>
      <Tab x={-4.7} top={1.3} cols={['backprop', 'numeric', 'error']} cw={1.05} lw={1.6} ch={0.42} size={0.1} show={(i) => s(i + 1)} rows={[
        { label: 'first layer, right', cells: [{ t: nz(a.ok, 5) }, { t: nz(a.num, 5) }, { t: sci(a.relOk, 1), fill: FILL.ok }] },
        { label: 'first layer, no mask', cells: [{ t: nz(a.bug, 5) }, { t: nz(a.num, 5) }, { t: sci(a.relBug, 1), fill: FILL.bad }] },
        { label: 'last layer, no mask', cells: [{ t: nz(b.bug, 5) }, { t: nz(b.num, 5) }, { t: sci(b.relBug, 1), fill: FILL.amb }] },
      ]} />
    </group>
  );
}
function C11Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the tiny model, central difference with different eps</Note>
      <Tab x={-4.7} top={1.3} cols={['numeric', 'error']} cw={1.15} lw={1.3} ch={0.36} size={0.1} show={(i) => s(i)} rows={GC_EPS.map((e) => {
        const r = gcRel(gcNum(e), GC_G1);
        return { label: `eps ${sci(e, 0)}`, cells: [{ t: nz(gcNum(e), 6) }, { t: sci(r, 1), fill: r < 1e-6 ? FILL.ok : FILL.amb }] };
      })} />
    </group>
  );
}
export function GradCheckMovie() {
  const rel = gcRel(GC_NUM, GC_G1), relBug = gcRel(GC_NUM, GC_G1_BUG);
  const errs = GC_EPS.map((e) => gcRel(gcNum(e), GC_G1)), best = errs.indexOf(Math.min(...errs));
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · One weight, checked two ways', title: 'finite difference by hand', tone: 'teal', Draw: C11Hand, rows: [
      `x = ${GC.x}, y = ${GC.y}, w1 = ${GC.w1}, w2 = ${GC.w2}`, `h = tanh(0.6) = ${f4(GC_H)}, out = ${f4(GC_OUT)}, err = ${f4(GC_ERR)}`, `backprop: err · w2 · (1 − h²) · x = ${f4(GC_G1)}`,
      `numeric: [L(0.4001) − L(0.3999)] / 0.0002 = ${f4(GC_NUM)}`, `relative error ${sci(rel, 1)}`, `forgot (1 − h²): ${f4(GC_G1_BUG)}, error ${nz(relBug, 2)}`] },
    { key: 'pic', name: '2 the network', cap: '2 · The same check on one weight of the network', title: 'check every layer', tone: 'amber', Draw: C11Pic, rows: [
      'one weight per row; 8 training rows', `right backward: error ${sci(GCK[0].relOk, 1)}`, `mask forgotten: ${nz(GCK[0].bug, 5)} against ${nz(GCK[0].num, 5)}, error ${nz(GCK[0].relBug, 2)}`,
      `last-layer weight: ${nz(GCK[1].bug, 4)} either way, bug unseen`, 'check one weight in every layer, early ones first'] },
    { key: 'gen', name: '3 choosing eps', cap: '3 · A step that is too big or too small spoils the check', title: 'the size of eps', tone: 'green', Draw: C11Gen, rows: [
      `eps ${sci(GC_EPS[0], 0)}: error ${sci(errs[0], 1)}, the step is too big`, `eps ${sci(GC_EPS[best], 0)}: error ${sci(errs[best], 1)}, the best here`, `eps ${sci(GC_EPS[GC_EPS.length - 1], 0)}: error ${sci(errs[errs.length - 1], 1)}, rounding`,
      'aim for 1e-4 to 1e-6, expect error under 1e-6'] },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 12. reading the curves ================= */
function V12Hand() {
  const t = useSceneTime();
  const sm = CV.small, bv = bestVal(sm), b = PB([0, 400], [0, 3.4]);
  return (
    <CurveBox b={b} title="64 rows, lr 0.1, no decay" xl="step" yl="loss" xt={[0, 100, 200, 300, 400]} yt={[0, 1, 2, 3]} prog={tt(t, 0.3, 5)} series={[
      { xy: xyOf(sm.loss, CV_STEP), color: COL.blu, name: 'train' }, { xy: xyOf(sm.vloss, CV_STEP), color: COL.org, name: 'validation' }]}>
      {t > 4 && <Seg a={[bx(b, bv.step), b.y0]} b={[bx(b, bv.step), b.y0 + b.h]} color={COL.grn} width={1.6} dashed />}
    </CurveBox>
  );
}
function V12Pic() {
  const s = useRow();
  const g = (r: { loss: (number | null)[]; vloss: (number | null)[] }) => (last(r.vloss) ?? 0) - (last(r.loss) ?? 0);
  return (
    <group>
      <Note y={1.78}>final gap = validation loss − train loss, step 400</Note>
      <Bars x0={-3.5} top={1.25} gap={0.5} W={2.4} max={g(CV.small)} show={(i) => s(i + 1)} items={[
        { label: '64 rows', v: g(CV.small), color: COL.red, text: f4(g(CV.small)) }, { label: '+ weight decay', v: g(CV.decay), color: COL.amb, text: f4(g(CV.decay)) },
        { label: '512 rows', v: g(CV.big), color: COL.grn, text: f4(g(CV.big)) }, { label: 'lr 0.002', v: g(CV.under), color: COL.blu, text: f4(g(CV.under)) }]} />
    </group>
  );
}
function V12Gen() {
  const s = useRow();
  const A = ['1 step-0 loss near ln C', '2 overfit 8 rows', '3 shapes, labels, loss input', '4 lr sweep and ‖g‖', '5 train and val share no row', '6 gradient check per layer', '7 train against val'];
  const fills = [FILL.ok, FILL.ok, FILL.blu, FILL.blu, FILL.amb, FILL.amb, FILL.vio];
  return (
    <group>
      <Note y={1.78}>the order that finds a bug fastest</Note>
      {A.map((t, i) => s(i) && <Cell key={t} x={-3.1} y={1.3 - i * 0.4} w={3.2} h={0.32} fill={fills[i]} text={t} size={0.12} />)}
    </group>
  );
}
export function CurvesMovie() {
  const sm = CV.small, bv = bestVal(sm), bb = bestVal(CV.big), bd = bestVal(CV.decay), bu = bestVal(CV.under);
  const gap = (r: { loss: (number | null)[]; vloss: (number | null)[] }) => (last(r.vloss) ?? 0) - (last(r.loss) ?? 0);
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · One overfit run, read off the numbers', title: 'the gap, by hand', tone: 'teal', Draw: V12Hand, rows: [
      '64 rows, 400 steps, lr 0.1, no decay', `train loss ${af(sm.loss, 0, 4)} → ${af(sm.loss, 100, 4)}`, `val loss: best ${f4(bv.v)} at step ${bv.step}, then ${af(sm.vloss, 100, 2)}`,
      `gap = ${af(sm.vloss, 100, 2)} − ${af(sm.loss, 100, 4)} = ${f4(gap(sm))}`, `train accuracy ${pc(last(sm.tacc), 0)}, val accuracy ${pc(last(sm.vacc), 2)}`, `the best moment is step ${bv.step}: stop there or add data`] },
    { key: 'pic', name: '2 four runs', cap: '2 · Four ways the same curves can look', title: 'the gap in four runs', tone: 'amber', Draw: V12Pic, rows: [
      `64 rows: best val ${f4(bv.v)}, final gap ${f4(gap(sm))}`, `weight decay 0.05: best val ${f4(bd.v)}, gap ${f4(gap(CV.decay))}`, `512 rows: best val ${f4(bb.v)} at step ${bb.step}, gap ${f4(gap(CV.big))}`,
      `lr 0.002: val ${f4(bu.v)}, gap ${f4(gap(CV.under))}, still falling`, 'a small gap at a high loss is underfitting'] },
    { key: 'gen', name: '3 the order', cap: '3 · The checklist, in the order that pays off', title: 'cheapest check first', tone: 'green', Draw: V12Gen, rows: [
      `1. step-0 loss near ln C = ${f4(LN.c4)}`, '2. overfit 8 rows to about 0', '3. print shapes, labels, loss input', '4. sweep lr, log ‖g‖', '5. no row in both train and val', '6. gradient-check a weight per layer', '7. then read train against val'] },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 13. interview sheet ================= */
function Q13Draw() {
  const s = useRow();
  const rows: [string, string][] = [['loss stuck at ln C', 'is ‖g‖ zero?'], ['loss floor near 0.74', 'the loss input'], ['train 0, val chance', 'labels, leakage'], ['loss goes NaN', 'step before it'], ['layer ratio 30×', 'init scale'], ['train up, val down', 'zero_grad']];
  return (
    <group>
      <Note y={1.78}>what you see, and what to look at first</Note>
      <Tab x={-4.7} top={1.3} cols={['look first']} cw={1.7} lw={2.1} ch={0.4} size={0.11} show={(i) => s(i)} rows={rows.map(([a, b]) => ({ label: a, cells: [{ t: b, fill: FILL.blu }] }))} />
    </group>
  );
}
export function SheetMovie() {
  const scenes: Sc[] = [
    { key: 'sheet', name: 'the sheet', cap: 'The numbers worth remembering', title: 'numbers from this lesson', tone: 'teal', Draw: Q13Draw, rows: [
      `blind guess, 4 classes: ln 4 = ${f4(LN.c4)}; ours ${f4(INIT.good)}`, `softmax twice, 4 classes: loss floor ${f4(SM_FLOOR)}`, `shuffled labels: val accuracy ${pc(SH.run.vacc[200], 1)} against 25% chance`,
      `leaked val: ${pc(LEAK_MIX, 0)} reported, ${pc(LEAK.accClean, 0)} honest`, `forgot zero_grad: val loss ${f4(ACC.bug.vloss[60] ?? 0)} against ${f4(ACC.ok.vloss[60] ?? 0)}`, `exp overflows above z = ${nz(EXP_MAX, 2)}`] },
  ];
  return <Story scenes={scenes} />;
}
