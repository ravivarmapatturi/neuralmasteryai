/**
 * Training-deep-networks movies, part 3: reading train/validation curves, early stopping, mixed precision with loss scaling,
 * gradient accumulation, the debugging checklist. Each: the arithmetic on one example, then the picture, then the general view.
 */
import {
  Axes, C, CARD, Dot, Head, Label, Legend, Movie, PB, R, Seg, StepCard, T, Trace, bx, by, lerp, sp, useSceneTime, FNT, type Bx,
} from './TrainKit';
import {
  ACC, ACCMEM, DBG, DBG_NAME, DLS, EARLY, FIT, FIT_NAME, FP16, LN2, MPG, MPH, f2, f3, f4, lg, mpCount, pc, sci, type DbgKey, type FitKey,
} from './trainStoryData';

const fix = (v: number, d = 2) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
const FK: FitKey[] = ['under', 'good', 'over'], FC = [C.slate, C.grn, C.red];
const last = <T,>(a: T[]) => a[a.length - 1];

/* ================= 10. reading train and validation curves ================= */
type FitK = 'hand' | 'curves' | 'gap';
function FitScene({ k }: { k: FitK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 3], yr: [0, 0.5] }, g = T(t, 0.8, 2.4);
    return (
      <group>
        <Axes b={B} title="loss at the end of training" xt={[]} yt={[0, 0.1, 0.2, 0.3, 0.4, 0.5]}>
          {FK.map((q, i) => { const tl = last(FIT[q].tl), vl = last(FIT[q].vl); return (
            <group key={q}>
              <R x={bx(B, i) + 0.1} y={B.y0} w={0.3} h={(tl / 0.5) * B.h * g} color={C.blu} opacity={0.85} z={0.05} />
              <R x={bx(B, i) + 0.6} y={B.y0} w={0.3} h={(vl / 0.5) * B.h * T(t, 2.6 + i * 0.4, 3.6 + i * 0.4)} color={C.org} opacity={0.85} z={0.05} />
              <Label position={[bx(B, i) + 0.5, B.y0 - 0.15, 0.1]} size={0.12} color={FNT}>{FIT_NAME[q]}</Label>
              <Label position={[bx(B, i) + 0.25, by(B, tl) + 0.14, 0.1]} size={0.11} color={C.blu}>{f2(tl)}</Label>
              <Label position={[bx(B, i) + 0.75, by(B, vl) + 0.14, 0.1]} size={0.11} color={C.org}>{f2(vl)}</Label>
            </group>
          ); })}
        </Axes>
        <Legend items={[[C.blu, 'training loss'], [C.org, 'validation loss']]} y={2.1} gap={2.1} />
        <StepCard position={CARD} tone="rose" title="the gap = validation − training" times={[0.8, 2.8, 3.4, 4.2, 5.0, 5.8]} rows={[
          <>{'small model: '}{sp(C.slate, `${f2(last(FIT.under.vl))} − ${f2(last(FIT.under.tl))} = ${f2(last(FIT.under.vl) - last(FIT.under.tl))}`)}</>,
          <>{'  both high: '}{sp(C.slate, 'underfit')}</>,
          <>{'braked: '}{sp(C.grn, `${f2(last(FIT.good.vl))} − ${f2(last(FIT.good.tl))} = ${f2(last(FIT.good.vl) - last(FIT.good.tl))}`)}</>,
          <>{'  both low: '}{sp(C.grn, 'good fit')}</>,
          <>{'no brakes: '}{sp(C.red, `${f2(last(FIT.over.vl))} − ${f2(last(FIT.over.tl))} = ${f2(last(FIT.over.vl) - last(FIT.over.tl))}`)}</>,
          <>{'  big gap: '}{sp(C.red, 'overfit')}</>]} />
      </group>
    );
  }
  if (k === 'curves') {
    const n = 59 * T(t, 0.4, 7.4), pw = 1.9;
    const pan = (q: FitKey, i: number) => {
      const d = FIT[q], B: Bx = { x0: -4.9 + i * 2.05, y0: -1.2, w: pw, h: 2.4, xr: [0, d.s.length - 1], yr: [0, 0.8] }, nn = Math.min(d.s.length - 1, Math.floor((n / 59) * (d.s.length - 1)));
      return (
        <Axes key={q} b={B} title={FIT_NAME[q]} xt={[]} yt={i ? [] : [0, 0.4, 0.8]} ts={0.1}>
          <Trace b={B} ys={d.tl} k={nn} color={C.blu} /><Trace b={B} ys={d.vl} k={nn} color={C.org} />
          <Head b={B} ys={d.tl} k={nn} color={C.blu} /><Head b={B} ys={d.vl} k={nn} color={C.org} />
        </Axes>
      );
    };
    const nOver = Math.min(FIT.over.s.length - 1, Math.floor((n / 59) * (FIT.over.s.length - 1)));
    return (
      <group>
        {FK.map(pan)}
        <Legend items={[[C.blu, 'training'], [C.org, 'validation']]} y={2.1} gap={1.6} />
        <Label position={[-1.9, -1.55, 0.1]} size={0.12} color={C.slate}>time runs left to right in every panel (steps of training)</Label>
        <StepCard position={CARD} tone="rose" title="read the shape" times={[0.4, 0.4, 3, 3, 5.6, 5.6]} rows={[
          <>{sp(C.slate, 'small: ')}{'both stay high'}</>, <>{'  → add capacity, train more'}</>,
          <>{sp(C.grn, 'braked: ')}{'both fall, stay close'}</>, <>{'  → keep going'}</>,
          <>{sp(C.red, 'no brakes: ')}{`val ${f2(Math.min(...FIT.over.vl))} → ${f2(FIT.over.vl[nOver])}`}</>, <>{'  → stop earlier, regularise'}</>]} />
      </group>
    );
  }
  const B = PB([0, FIT.over.s[FIT.over.s.length - 1]], [0, 0.25]), n = 59 * T(t, 0.4, 6.4);
  return (
    <group>
      <Axes b={B} title="validation loss − training loss" xl="training step" yl="gap" xt={[0, 150, 300, 450, 600]} yt={[0, 0.1, 0.2]}>
        {FK.map((q, i) => { const d = FIT[q], nn = Math.floor((n / 59) * (d.s.length - 1)), gap = d.vl.map((v, j) => v - d.tl[j]); return <group key={q}><Trace b={B} ys={gap} xs={d.s} k={nn} color={FC[i]} /><Head b={B} ys={gap} xs={d.s} k={nn} color={FC[i]} /></group>; })}
      </Axes>
      <Legend items={FK.map((q, i) => [FC[i], FIT_NAME[q]])} y={2.1} gap={2.1} />
      <StepCard position={CARD} tone="rose" title="a growing gap is the alarm" times={[0.3, 0.3, 0.3, 4.6, 4.6]} rows={[
        <>{sp(C.slate, 'gap stays near 0.01')}</>, <>{sp(C.grn, 'gap stays near 0.04')}</>, <>{sp(C.red, 'gap climbs to 0.19')}</>, 'if it climbs: more data, weight', 'decay, dropout, early stopping']} />
    </group>
  );
}
export function FitMovie() {
  return (
    <Movie<FitK> order={['hand', 'curves', 'gap']} dur={{ hand: 7, curves: 8.6, gap: 7.2 }}
      cap={{ hand: '1 · Underfit, good fit, overfit as two numbers each', curves: '2 · The same story as curves over time', gap: '3 · The gap between them is the alarm bell' }}
      names={{ hand: '1 two numbers', curves: '2 the curves', gap: '3 the gap' }} render={(k) => <FitScene k={k} />} />
  );
}

/* ================= 11. early stopping ================= */
type EarlyK = 'hand' | 'curve' | 'result';
function EarlyScene({ k }: { k: EarlyK }) {
  const t = useSceneTime(), o = FIT.over;
  const B: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 600], yr: [0, 0.6] };
  if (k === 'hand') {
    const rows = EARLY.rows.slice(EARLY.bi - 1, EARLY.stop + 1), times = rows.map((_, i) => 0.6 + i * 1.3);
    return (
      <group>
        <Axes b={B} title="validation loss, checked every 10 steps" xl="training step" yl="validation loss" xt={[0, 150, 300, 450, 600]} yt={[0, 0.2, 0.4, 0.6]}>
          <Poly2 ys={o.vl.slice(0, EARLY.stop + 1)} xs={o.s} b={B} />
          {rows.map((r, i) => t >= times[i] && <Dot key={i} p={[bx(B, r.s), by(B, r.vl)]} r={0.09} color={r.bad === 0 ? C.grn : C.red} z={0.12} />)}
        </Axes>
        {[0, 1, 2].map((i) => <R key={i} x={-1.5 + i * 0.4} y={1.0} w={0.32} h={0.32} color={rows.some((r, j) => t >= times[j] && r.bad > i) ? C.red : '#e2e8f0'} z={0.08} />)}
        <Label position={[-1.5, 0.85, 0.1]} size={0.12} color={FNT} anchorX="left">bad checks in a row</Label>
        <StepCard position={CARD} tone="green" title="patience 3, row by row" times={[...times, times[times.length - 1] + 1.2]} rows={[
          ...rows.map((r) => <>{`step ${r.s}  val ${r.vl.toFixed(4)}  `}{r.bad === 0 ? sp(C.grn, 'best') : sp(C.red, `bad ${r.bad}`)}</>),
          <>{'3 bad in a row → '}{sp(C.red, 'stop')}{`, keep step ${EARLY.bestStep}`}</>]} />
      </group>
    );
  }
  const n = 59 * T(t, 0.4, 5.4), nn = Math.min(o.s.length - 1, Math.floor((n / 59) * (o.s.length - 1)));
  if (k === 'curve') {
    return (
      <group>
        <Axes b={B} title="validation loss: the best point, then the climb" xl="training step" yl="validation loss" xt={[0, 150, 300, 450, 600]} yt={[0, 0.2, 0.4, 0.6]}>
          <Trace b={B} ys={o.tl} xs={o.s} k={nn} color={C.blu} /><Trace b={B} ys={o.vl} xs={o.s} k={nn} color={C.org} />
          {nn >= EARLY.bi && <Dot p={[bx(B, EARLY.bestStep), by(B, EARLY.best)]} r={0.11} color={C.grn} z={0.13} />}
          {nn >= EARLY.stop && <Seg a={[bx(B, EARLY.stopStep), B.y0]} b={[bx(B, EARLY.stopStep), B.y0 + B.h]} color={C.red} dashed width={2} z={0.08} />}
          {nn >= EARLY.stop && <Label position={[bx(B, EARLY.stopStep) + 0.08, B.y0 + B.h - 0.12, 0.1]} size={0.12} color={C.red} anchorX="left">stop here</Label>}
          {nn >= EARLY.bi && <Label position={[bx(B, EARLY.bestStep) - 0.08, by(B, EARLY.best) - 0.22, 0.1]} size={0.12} color={C.grn} anchorX="right">best</Label>}
        </Axes>
        <Legend items={[[C.blu, 'training loss'], [C.org, 'validation loss']]} y={2.1} gap={2.1} />
        <StepCard position={CARD} tone="green" title="what the stopper does" times={[0.3, 2.4, 4.0, 5.6]} rows={[
          'watch validation loss only', <>{'best: step '}{sp(C.grn, String(EARLY.bestStep))}{`, loss ${f3(EARLY.best)}`}</>, <>{'3 bad checks → stop at '}{sp(C.red, String(EARLY.stopStep))}</>, <>{'restore the weights from step '}{sp(C.grn, String(EARLY.bestStep))}</>]} />
      </group>
    );
  }
  const g = T(t, 0.6, 2.4), M: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 2], yr: [0, 0.35] };
  const vals = [[EARLY.best, EARLY.bestVa, 'stopped at 270, restored'], [EARLY.endVl, EARLY.endVa, 'trained all 600']];
  return (
    <group>
      <Axes b={M} title="validation loss at the end (lower is better)" xt={[]} yt={[0, 0.1, 0.2, 0.3]}>
        {vals.map(([vl, , name], i) => (
          <group key={i}>
            <R x={bx(M, i) + 0.6} y={M.y0} w={1.2} h={((vl as number) / 0.35) * M.h * g} color={i ? C.red : C.grn} opacity={0.85} z={0.05} />
            <Label position={[bx(M, i) + 1.2, M.y0 - 0.15, 0.1]} size={0.12} color={FNT}>{name as string}</Label>
            {g > 0.95 && <Label position={[bx(M, i) + 1.2, by(M, vl as number) + 0.15, 0.1]} size={0.14} color={FNT}>{f3(vl as number)}</Label>}
          </group>
        ))}
      </Axes>
      <StepCard position={CARD} tone="green" title="stop early, win twice" times={[1.2, 1.2, 2.8, 2.8, 4.0]} rows={[
        <>{'val loss '}{sp(C.grn, f3(EARLY.best))}{' vs '}{sp(C.red, f3(EARLY.endVl))}</>, <>{'val accuracy '}{sp(C.grn, pc(EARLY.bestVa))}{' vs '}{sp(C.red, pc(EARLY.endVa))}</>,
        <>{'steps used: '}{sp(C.grn, '270')}{' of 600'}</>, <>{'compute saved: '}{sp(C.grn, `${Math.round((1 - 270 / 600) * 100)}%`)}</>, 'keep the best weights, not the last']} />
    </group>
  );
}
function Poly2({ ys, xs, b }: { ys: number[]; xs: number[]; b: Bx }) { return <Trace b={b} ys={ys} xs={xs} k={ys.length} color={C.org} />; }
export function EarlyMovie() {
  return (
    <Movie<EarlyK> order={['hand', 'curve', 'result']} dur={{ hand: 9, curve: 7, result: 6.4 }}
      cap={{ hand: '1 · Patience 3: count the bad checks', curve: '2 · Stop after the climb starts, keep the best weights', result: '3 · Better model, less than half the compute' }}
      names={{ hand: '1 counting', curve: '2 the curve', result: '3 the payoff' }} render={(k) => <EarlyScene k={k} />} />
  );
}

/* ================= 12. mixed precision ================= */
type MpK = 'hand' | 'range' | 'scale';
const XR: [number, number] = [-9, 5];
const LB = (): Bx => ({ x0: -4.9, y0: -0.2, w: 6.0, h: 0.8, xr: XR, yr: [0, 1] });
function MpScene({ k }: { k: MpK }) {
  const t = useSceneTime(), B = LB();
  const band = (b: Bx, y0: number, h: number) => (
    <group>
      <R x={bx(b, lg(FP16.minSub))} y={y0} w={bx(b, lg(FP16.minNormal)) - bx(b, lg(FP16.minSub))} h={h} color="#fde68a" opacity={0.9} z={0.03} />
      <R x={bx(b, lg(FP16.minNormal))} y={y0} w={bx(b, lg(FP16.max)) - bx(b, lg(FP16.minNormal))} h={h} color="#bbf7d0" opacity={0.9} z={0.03} />
    </group>
  );
  if (k === 'hand') {
    const m1 = T(t, 2.6, 3.6), m2 = T(t, 6.0, 7.0), e = lg(MPH.g), ticks = [-8, -6, -4, -2, 0, 2, 4];
    return (
      <group>
        <mesh position={[-1.9, 0.2, -0.04]}><planeGeometry args={[6.2, 2.6]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        <Label position={[-4.85, 1.3, 0.1]} size={0.13} color={FNT} anchorX="left">numbers on a log axis: what fp16 can hold</Label>
        {band(B, B.y0, B.h)}
        <Seg a={[B.x0, B.y0]} b={[B.x0 + B.w, B.y0]} color="#64748b" width={1.5} z={0.05} />
        {ticks.map((v) => <Label key={v} position={[bx(B, v), B.y0 - 0.15, 0.1]} size={0.11} color={C.slate}>{`1e${v}`}</Label>)}
        <Label position={[bx(B, -6.9), B.y0 + B.h + 0.18, 0.1]} size={0.1} color="#92400e">{'rough (subnormal)'}</Label>
        <Label position={[bx(B, -0.2), B.y0 + B.h + 0.18, 0.1]} size={0.1} color="#166534">{'fp16 sweet spot'}</Label>
        <Dot p={[bx(B, e + (lg(MPH.sc) - e) * m1 * (1 - m2)), B.y0 + B.h / 2]} r={0.12} color={t < 2.6 ? C.red : C.grn} z={0.12} />
        <Label position={[bx(B, e) - 0.05, B.y0 + B.h + 0.5, 0.1]} size={0.11} color={C.red} anchorX="left">{t < 2.6 ? 'g = 2.0e-8 lost' : ''}</Label>
        <StepCard position={CARD} tone="amber" title="loss scaling, by hand" times={[0.5, 1.6, 2.6, 4.2, 6.0, 7.4, 8.4]} rows={[
          <>{'g = '}{sp(C.red, '2.0e-8')}{' (fp32 keeps it)'}</>, <>{'fp16(g) = '}{sp(C.red, '0')}{'  below 6e-8'}</>,
          <>{'× 8192 → '}{sp(C.grn, sci(MPH.sc, 2))}</>, <>{'fp16 keeps '}{sp(C.grn, sci(MPH.sh, 3))}</>,
          <>{'÷ 8192 (fp32) = '}{sp(C.grn, sci(MPH.back, 3))}</>, <>{'but g = 9.0: × 8192 = '}{sp(C.red, MPH.bigSc.toLocaleString('en-US'))}</>,
          <>{'> 65,504 → inf: skip, halve'}</>]} />
        {t >= 7.4 && <Label position={[-1.9, -1.0, 0.1]} size={0.13} color={C.red}>{'a scale too big overflows: that step is skipped and the scale is halved'}</Label>}
      </group>
    );
  }
  if (k === 'range') {
    const stage = t < 2.8 ? 0 : t < 5.6 ? 1 : 2, scales = [1, 8192, 2 ** 20], names = ['scale 1', 'scale 8192', 'scale 2^20'];
    const sh = stage === 0 ? 0 : stage === 1 ? lg(8192) * T(t, 2.8, 3.8) : lg(8192) + (20 * Math.log10(2) - lg(8192)) * T(t, 5.6, 6.6);
    const RB: Bx = { x0: -4.9, y0: -1.3, w: 6.0, h: 2.2, xr: [-9, 6], yr: [0, 1] };
    const bins = Array.from({ length: 30 }, (_, i) => -9 + i * 0.5), counts = bins.map((lo) => MPG.filter((v) => lg(v) >= lo - sh && lg(v) < lo + 0.5 - sh).length);
    const c = mpCount(scales[stage]);
    return (
      <group>
        <Axes b={RB} title="280 real gradient values of the 6-layer net" xl="size of the value (log10)" xt={[-8, -6, -4, -2, 0, 2, 4, 6]} yt={[]} grid={false}>
          {band(RB, RB.y0, RB.h)}
          {counts.map((n, i) => <R key={i} x={bx(RB, bins[i]) + 0.02} y={RB.y0} w={(RB.w / 30) * 1.0 - 0.04} h={Math.min(1, n / 70) * RB.h} color={C.blu} opacity={0.85} z={0.06} />)}
          <Seg a={[bx(RB, lg(FP16.max)), RB.y0]} b={[bx(RB, lg(FP16.max)), RB.y0 + RB.h]} color={C.red} width={2.5} z={0.08} />
          <Label position={[bx(RB, lg(FP16.max)) + 0.08, RB.y0 + RB.h - 0.15, 0.1]} size={0.11} color={C.red} anchorX="left">max 65504</Label>
        </Axes>
        <StepCard position={CARD} tone="amber" title={names[stage]} times={[0.3, 0.3, 0.3, 3.6]} rows={[
          <>{'rough (subnormal): '}{sp(C.amb, `${c.sub}`)}</>, <>{'flushed to zero: '}{sp(C.red, `${c.under}`)}</>, <>{'overflow to inf: '}{sp(C.red, `${c.over}`)}</>,
          stage === 0 ? 'many values sit in the rough band' : stage === 1 ? 'all 280 in the sweet spot' : 'too much: the top values overflow']} />
      </group>
    );
  }
  const SB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 100], yr: [14, 22] }, n = 99 * T(t, 0.4, 6.4), i = Math.floor(n);
  const ys = DLS.sc.map((s) => Math.log2(s));
  return (
    <group>
      <Axes b={SB} title="dynamic loss scale over 100 steps (log2)" xl="training step" yl="log2 of the scale" xt={[0, 25, 50, 75, 100]} yt={[[14, '2^14'], [16, '2^16'], [18, '2^18'], [20, '2^20'], [22, '2^22']]}>
        <Trace b={SB} ys={ys} k={n} color={C.blu} />
        {DLS.skipped.map((s, j) => s && j <= n && <Dot key={j} p={[bx(SB, j), by(SB, ys[j])]} r={0.09} color={C.red} z={0.12} />)}
      </Axes>
      <StepCard position={CARD} tone="amber" title={`step ${i}`} times={[0.3, 0.3, 3.4, 3.4, 4.6]} rows={[
        <>{'scale = 2^'}{sp(C.blu, String(Math.log2(DLS.sc[i])))}</>, <>{'skipped so far: '}{sp(C.red, String(DLS.skipped.slice(0, i + 1).filter(Boolean).length))}</>,
        'overflow → skip, halve', '10 clean steps → double', <>{`${DLS.nSkip} skipped steps of 100`}</>]} />
    </group>
  );
}
export function MixedMovie() {
  return (
    <Movie<MpK> order={['hand', 'range', 'scale']} dur={{ hand: 9.4, range: 8.4, scale: 7.4 }}
      cap={{ hand: '1 · A tiny gradient survives if you scale it up first', range: '2 · Slide the whole histogram into fp16’s sweet spot', scale: '3 · The scale adjusts itself as training goes' }}
      names={{ hand: '1 by hand', range: '2 the range', scale: '3 dynamic scale' }} render={(k) => <MpScene k={k} />} />
  );
}

/* ================= 13. gradient accumulation ================= */
type AccK = 'hand' | 'time' | 'mem';
function AccScene({ k }: { k: AccK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 6], yr: [-0.05, 0.25] }, times = [0.8, 2.0, 3.2, 4.4], sums: number[] = [];
    ACC.micro.reduce((s, v, i) => { sums[i] = s + v; return s + v; }, 0);
    return (
      <group>
        <Axes b={B} title="gradient of one weight" xt={[]} yt={[-0.05, 0, 0.1, 0.2]}>
          {ACC.micro.map((v, i) => t >= times[i] && (
            <group key={i}>
              <R x={bx(B, i) + 0.12} y={by(B, Math.min(0, v))} w={0.75} h={Math.abs(by(B, v) - by(B, 0))} color={C.blu} opacity={0.85} z={0.05} />
              <Label position={[bx(B, i) + 0.5, B.y0 - 0.15, 0.1]} size={0.11} color={C.slate}>{`micro ${i + 1}`}</Label>
              <Label position={[bx(B, i) + 0.5, by(B, v) + (v < 0 ? -0.15 : 0.15), 0.1]} size={0.11} color={C.blu}>{v.toFixed(4)}</Label>
            </group>
          ))}
          {t >= 5.4 && <R x={bx(B, 4) + 0.12} y={by(B, 0)} w={0.75} h={(by(B, ACC.sumMean) - by(B, 0)) * T(t, 5.4, 6.2)} color={C.grn} opacity={0.9} z={0.05} />}
          {t >= 7 && <R x={bx(B, 5) + 0.12} y={by(B, 0)} w={0.75} h={by(B, ACC.full) - by(B, 0)} color={C.vio} opacity={0.9} z={0.05} />}
          <Label position={[bx(B, 4) + 0.5, B.y0 - 0.15, 0.1]} size={0.11} color={C.grn}>average</Label>
          <Label position={[bx(B, 5) + 0.5, B.y0 - 0.15, 0.1]} size={0.11} color={C.vio}>batch of 8</Label>
        </Axes>
        <StepCard position={[CARD[0] + 0.15, 0.4, 0]} tone="blue" title="4 micro-batches of 2 = batch of 8" times={[0.8, 2.0, 3.2, 4.4, 5.4, 7.0]} rows={[
          <>{'micro 1: '}{sp(C.blu, ACC.micro[0].toFixed(4))}</>, <>{'+ micro 2: '}{sp(C.blu, sums[1].toFixed(4))}</>, <>{'+ micro 3: '}{sp(C.blu, sums[2].toFixed(4))}</>, <>{'+ micro 4: '}{sp(C.blu, sums[3].toFixed(4))}</>,
          <>{'÷ 4 = '}{sp(C.grn, ACC.sumMean.toFixed(4))}</>, <>{'one batch of 8: '}{sp(C.vio, ACC.full.toFixed(4))}{' same'}</>]} />
      </group>
    );
  }
  if (k === 'time') {
    const row = (y: number, name: string) => <Label position={[-4.85, y + 0.55, 0.1]} size={0.12} color={FNT} anchorX="left">{name}</Label>;
    const buf = Math.min(4, Math.floor(Math.max(0, t - 1.2) / 1.1) + (t > 1.2 ? 1 : 0)), flush = t >= 6.0;
    const g = T(t, 0.4, 1.2);
    return (
      <group>
        <mesh position={[-1.9, 0, -0.04]}><planeGeometry args={[6.2, 3.6]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        {row(0.7, 'A. batch of 8 at once: memory holds 8 examples')}
        <R x={-4.7} y={0.15} w={1.5} h={0.8 * g} color={C.vio} opacity={0.85} z={0.05} />
        <Label position={[-3.95, 0.55, 0.12]} size={0.13} color="#fff">{g > 0.9 ? '8 examples' : ''}</Label>
        <Label position={[-3.0, 0.55, 0.1]} size={0.12} color={C.slate} anchorX="left">then one step</Label>
        {row(-0.8, 'B. 4 micro-batches of 2: memory holds only 2')}
        {[0, 1, 2, 3].map((i) => t >= 1.2 + i * 1.1 && <R key={i} x={-4.7 + i * 1.0} y={-0.8} w={0.9} h={0.4} color={C.blu} opacity={0.85} z={0.05} />)}
        {[0, 1, 2, 3].map((i) => t >= 1.2 + i * 1.1 && <Label key={i} position={[-4.25 + i * 1.0, -0.6, 0.12]} size={0.12} color="#fff">{`2 ex`}</Label>)}
        {flush && <R x={-0.7} y={-0.8} w={0.9} h={0.4} color={C.grn} opacity={0.9} z={0.05} />}
        {flush && <Label position={[-0.25, -0.6, 0.12]} size={0.12} color="#fff">step</Label>}
        <R x={-4.7} y={-1.4} w={4.0} h={0.12} color="#e2e8f0" z={0.04} />
        <R x={-4.7} y={-1.4} w={buf * 1.0 * (flush ? 0 : 1)} h={0.12} color={C.org} z={0.05} />
        <Label position={[-4.7, -1.62, 0.1]} size={0.11} color={C.slate} anchorX="left">gradient buffer: adds up, then is cleared after the step</Label>
        <StepCard position={CARD} tone="blue" title="same update, less memory" times={[0.4, 1.2, 4.0, 6.0, 6.8]} rows={[
          'forward + backward on 2', <>{'buffer holds '}{sp(C.org, `${buf}/4`)}{' of the sum'}</>, 'only after 4 passes:', <>{sp(C.grn, 'one optimizer step')}</>, 'then clear the buffer']} />
      </group>
    );
  }
  const B: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 5], yr: [0, 1.1] }, g = T(t, 0.4, 2.4);
  return (
    <group>
      <Axes b={B} title="effective batch 32, split into micro-batches" xl="micro-batch size × accumulation steps" xt={[]} yt={[[0, '0'], [0.5, '50%'], [1, '100%']]}>
        {ACCMEM.map((m, i) => (
          <group key={i}>
            <R x={bx(B, i) + 0.15} y={B.y0} w={0.7} h={(m.mem / 1.1) * B.h * g} color={C.blu} opacity={0.85} z={0.05} />
            <Label position={[bx(B, i) + 0.5, B.y0 - 0.15, 0.1]} size={0.12} color={FNT}>{`${m.micro} × ${m.k}`}</Label>
            {g > 0.95 && <Label position={[bx(B, i) + 0.5, by(B, m.mem) + 0.15, 0.1]} size={0.12} color={FNT}>{pc(m.mem)}</Label>}
          </group>
        ))}
      </Axes>
      <StepCard position={CARD} tone="blue" title="the trade" times={[1.4, 1.4, 3.0, 3.0, 4.2]} rows={[
        'memory ∝ micro-batch size', 'update = full batch of 32', 'cost: 32 forward passes of 1', 'instead of one of 32 (slower)', 'batch norm sees micro-batches']} />
    </group>
  );
}
export function AccumMovie() {
  return (
    <Movie<AccK> order={['hand', 'time', 'mem']} dur={{ hand: 8.6, time: 8, mem: 6.4 }}
      cap={{ hand: '1 · Average four small gradients, get the big-batch gradient', time: '2 · Add into a buffer, step once', mem: '3 · Memory falls with the micro-batch size' }}
      names={{ hand: '1 by hand', time: '2 timeline', mem: '3 memory' }} render={(k) => <AccScene k={k} />} />
  );
}

/* ================= 14. debugging ================= */
type DbgK = 'hand' | 'overfit' | 'list';
const DK: DbgKey[] = ['healthy', 'slow', 'raw', 'nozero', 'zeros'], DC = [C.grn, C.slate, C.org, C.red, C.vio];
function DbgScene({ k }: { k: DbgK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 5], yr: [0, 2] }, g = T(t, 0.6, 2.2);
    const first = DK.map((q) => DBG[q].loss[0]);
    return (
      <group>
        <Axes b={B} title="loss at step 0, two classes (bars cut at 1.7)" xt={[]} yt={[0, 0.5, 1, 1.5]}>
          {DK.map((q, i) => (
            <group key={q}>
              <R x={bx(B, i) + 0.12} y={B.y0} w={0.76} h={(Math.min(1.7, first[i]) / 2) * B.h * g} color={DC[i]} opacity={0.85} z={0.05} />
              <Label position={[bx(B, i) + 0.5, B.y0 - 0.15, 0.1]} size={0.11} color={FNT}>{DBG_NAME[q]}</Label>
              {g > 0.95 && <Label position={[bx(B, i) + 0.5, by(B, Math.min(1.7, first[i])) + 0.15, 0.1]} size={0.12} color={FNT}>{first[i].toFixed(2)}</Label>}
            </group>
          ))}
          <Seg a={[B.x0, by(B, LN2)]} b={[B.x0 + B.w, by(B, LN2)]} color={C.grn} dashed width={2} z={0.09} />
          <Label position={[B.x0 + B.w - 0.05, by(B, 1.9), 0.1]} size={0.12} color={C.grn} anchorX="right">green dashes: ln 2 = 0.693</Label>
        </Axes>
        <StepCard position={CARD} tone="rose" title="check 1: is the first loss sane?" times={[0.6, 1.6, 2.8, 3.8, 5.0]} rows={[
          'a coin-flip model, 2 classes:', <>{'loss = −ln(1/2) = '}{sp(C.grn, f3(LN2))}</>, <>{'healthy start: '}{sp(C.grn, f3(first[0]))}{' ✓'}</>,
          <>{'inputs ×400: '}{sp(C.red, f2(first[2]))}{' ✗ scale them'}</>, 'stuck at 0.693 later = see next']} />
      </group>
    );
  }
  if (k === 'overfit') {
    const B = PB([0, 120], [0, 1]), n = 119 * T(t, 0.4, 7), i = Math.floor(n);
    return (
      <group>
        <Axes b={B} title="train on the SAME 8 examples for 120 steps" xl="step" yl="loss" xt={[0, 30, 60, 90, 120]} yt={[0, 0.25, 0.5, 0.75, 1]}>
          {DK.map((q, j) => <group key={q}><Trace b={B} ys={DBG[q].loss} k={n} color={DC[j]} /><Head b={B} ys={DBG[q].loss} k={n} color={DC[j]} /></group>)}
        </Axes>
        <Legend items={DK.map((q, j) => [DC[j], DBG_NAME[q]])} y={2.1} xs={[-4.8, -3.55, -2.35, -0.95, -0.05]} />
        <StepCard position={CARD} tone="rose" title={`step ${i}`} times={[0.3, 0.3, 0.3, 0.3, 0.3]} rows={DK.map((q, j) => <>{sp(DC[j], DBG_NAME[q].padEnd(13))}{` ${DBG[q].loss[i].toFixed(3)}`}</>)} />
      </group>
    );
  }
  const B: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 5], yr: [0, 1] }, g = T(t, 0.4, 2.0);
  const fin = DK.map((q) => last(DBG[q].loss));
  return (
    <group>
      <Axes b={B} title="loss after 120 steps on 8 examples (a healthy net reaches ~0)" xt={[]} yt={[0, 0.25, 0.5, 0.75, 1]}>
        {DK.map((q, i) => (
          <group key={q}>
            <R x={bx(B, i) + 0.12} y={B.y0} w={0.76} h={Math.max(0.02, Math.min(1, fin[i])) * B.h * g} color={DC[i]} opacity={0.85} z={0.05} />
            <Label position={[bx(B, i) + 0.5, B.y0 - 0.15, 0.1]} size={0.11} color={FNT}>{DBG_NAME[q]}</Label>
            {g > 0.95 && <Label position={[bx(B, i) + 0.5, by(B, Math.min(0.98, fin[i])) + 0.15, 0.1]} size={0.12} color={FNT}>{fin[i].toFixed(3)}</Label>}
          </group>
        ))}
      </Axes>
      <StepCard position={[CARD[0] + 0.2, 0.4, 0]} tone="rose" title="symptom → suspect" times={[1.2, 2.2, 3.2, 4.2, 5.2]} rows={[
        <>{sp(C.grn, 'reaches ~0: ')}{'pipeline is sound'}</>, <>{sp(C.slate, 'barely moves: ')}{'lr too small'}</>, <>{sp(C.org, 'huge first loss: ')}{'unscaled input'}</>,
        <>{sp(C.red, 'rises, loss 0.88: ')}{'no zero_grad'}</>, <>{sp(C.vio, 'stuck at 0.693: ')}{'all-zero init'}</>]} />
    </group>
  );
}
export function DebugMovie() {
  return (
    <Movie<DbgK> order={['hand', 'overfit', 'list']} dur={{ hand: 7.4, overfit: 8.4, list: 7 }}
      cap={{ hand: '1 · Check the very first loss against ln(classes)', overfit: '2 · Healthy nets memorise 8 examples', list: '3 · What each failed signature usually means' }}
      names={{ hand: '1 first loss', overfit: '2 overfit one batch', list: '3 symptoms' }} render={(k) => <DbgScene k={k} />} />
  );
}
export { f4, fix, lerp, Movie };
