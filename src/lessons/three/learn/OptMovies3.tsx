/**
 * Optimizer story movies, part 3: learning-rate schedules, the race, saddle points and plateaus, sharp vs flat minima, choosing.
 * Order in every movie: one concrete case worked by hand, then the picture, then the general view. Numbers: optStoryData.ts.
 */
import {
  Axes, C, CARD_X, DataCard, Dot, Label, LossPlot, Outline, Poly, R, SB, Seg, Story, StepCard, Trail, VB, Valley, bx, by, ease, f2, lerp, q, qv, seg, sp, useSceneTime, type Bx,
} from './OptKit';
import {
  COLOR, HIT, ORDER, PLATEAU, RUNS, SADDLE, SADDLE_AT, SCHED, SCHED_FIRST, SCHED_RUNS, SCOL, SHIFT, SKEYS, SNAME, WELL_AT, WELL_LR, W0, cosAt, lrMul, plateauF, saddleGrad, saddleLoss, wellLoss, type Kind, type V2,
} from './optStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const BIG = (xr: [number, number], yr: [number, number]): Bx => ({ x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr, yr });
const hit = (k: Kind) => (HIT[k] < 0 ? 'over 400' : String(HIT[k]));

/* ================= learning-rate schedules ================= */
type SchK = 'hand' | 'loss';
function SchScene({ k }: { k: SchK }) {
  const t = useSceneTime(), P = SCHED;
  if (k === 'hand') {
    const B = BIG([0, P.T], [0, 1.15]);
    const marks: [string, number, number, string][] = [['warm', 6, 1.4, SCOL.warm], ['cos', 60, 3.0, SCOL.cos], ['step', 70, 4.6, SCOL.step]];
    const full = T(t, 0.2, 1.4);
    return (
      <group>
        <Axes b={B} title="learning-rate multiplier over training" xl="step" yl="× peak lr" xt={[0, 30, 60, 90, 120]} yt={[0, 0.5, 1]} ts={0.11}>
          {SKEYS.map((s) => <Poly key={s} b={B} xy={Array.from({ length: Math.floor(P.T * full) + 1 }, (_, i) => [i, lrMul(s, i)] as [number, number])} color={SCOL[s]} width={s === 'const' ? 1.6 : 2.4} z={0.07} />)}
          {marks.map(([s, st, a, col]) => t > a ? <group key={s}><Seg a={[bx(B, st), by(B, 0)]} b={[bx(B, st), by(B, lrMul(s as 'warm', st))]} color={col} dashed z={0.09} /><Dot p={[bx(B, st), by(B, lrMul(s as 'warm', st))]} r={0.09} color={col} z={0.12} /></group> : null)}
          <Label position={[bx(B, 118), by(B, 1.06), 0.1]} size={0.12} color={C.slate} anchorX="right">constant</Label>
        </Axes>
        <StepCard position={[CARD_X, 0.2, 0]} tone="green" title="multiplier at one step" times={[0.4, 1.4, 2.6, 3.0, 4.4, 4.6, 5.6]} rows={[
          <>{'lr = peak × multiplier'}</>,
          <>{'warmup, t = 6:  6 ÷ 12 = '}{sp(C.red, f2(lrMul('warm', 6)))}</>,
          <>{'cosine, t = 60:'}</>,
          <>{'½(1 + cos(π·60/120)) = '}{sp(C.blu, f2(cosAt(60)))}</>,
          <>{'step decay, t = 70:'}</>,
          <>{'one drop passed (at 60): '}{sp(C.grn, f2(lrMul('step', 70)))}</>,
          <>{'then another at 90 → '}{sp(C.grn, f2(lrMul('step', 100)))}</>]} />
      </group>
    );
  }
  const n = P.T * T(t, 0.3, 6.6), RB = BIG([0, P.T], [-2, 1.5]);
  return (
    <group>
      <LossPlot b={RB} curves={SCHED_RUNS.map((s) => ({ loss: s.run.loss, color: SCOL[s.k] }))} k={n} xmax={P.T} title="noisy mini-batches, Adam, peak lr 0.3" ticks={[0, 60, 120]} />
      <DataCard position={[CARD_X, 0.5, 0]} tone="green" title="average loss, last 20" rows={SCHED_RUNS.map((s) => <>{sp(SCOL[s.k], SNAME[s.k].padEnd(16, ' '))}{q(s.floor, 3)}</>).concat([<>{'biggest early move: '}{sp(SCOL.warm, q(SCHED_FIRST[1].big))}{' vs '}{q(SCHED_FIRST[0].big)}</>])} />
    </group>
  );
}
export function ScheduleMovie() {
  return (
    <Story<SchK> order={['hand', 'loss']} dur={{ hand: 7.4, loss: 7.4 }}
      cap={{ hand: '1 · lr = peak × a multiplier that depends on the step', loss: '2 · What each schedule does to a noisy loss' }}
      names={{ hand: '1 by hand', loss: '2 loss curves' }} render={(k) => <SchScene k={k} />} />
  );
}

/* ================= the race ================= */
type RaceK = 'hand' | 'paths' | 'loss';
const lab: Record<Kind, string> = { sgd: 'SGD', mom: 'momentum', nes: 'Nesterov', ada: 'AdaGrad', rms: 'RMSProp', adam: 'Adam' };
function RaceScene({ k }: { k: RaceK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const a = T(t, 4.2, 6.2);
    return (
      <group>
        <Valley title="the same first step, six rules">
          {ORDER.map((o) => { const s = RUNS[o].rec[0], to: V2 = [W0[0] - s.step[0] * a, W0[1] - s.step[1] * a]; return <group key={o}><Seg a={[bx(VB, W0[0]), by(VB, W0[1])]} b={[bx(VB, Math.max(-5, Math.min(5, to[0]))), by(VB, Math.max(-0.62, Math.min(0.62, to[1])))]} color={COLOR[o]} width={2.8} z={0.1} /><Dot p={[bx(VB, W0[0]), by(VB, W0[1])]} r={0.07} color="#475569" z={0.12} /></group>; })}
        </Valley>
        <StepCard position={[CARD_X, 0.2, 0]} tone="slate" title="step 1 from (−4, 0.4)" times={[0.4, 1.0, 1.6, 2.2, 2.8, 3.4, 4.0]} rows={[
          'g = (−4, 40); w moves by:',
          ...ORDER.map((o) => <>{sp(COLOR[o], lab[o].padEnd(9, ' '))}{qv([-RUNS[o].rec[0].step[0], -RUNS[o].rec[0].step[1]], 3)}</>)]} />
      </group>
    );
  }
  if (k === 'paths') {
    const n = 80 * T(t, 0.3, 7.0);
    return (
      <group>
        <Valley title="six optimizers, one valley, 80 steps">
          {ORDER.map((o) => <Trail key={o} pts={RUNS[o].path} k={n} color={COLOR[o]} width={2} r={0.07} />)}
        </Valley>
        <DataCard position={[CARD_X, 0.5, 0]} tone="slate" title={`step ${Math.floor(n)}: loss now`} rows={ORDER.map((o) => <>{sp(COLOR[o], lab[o].padEnd(9, ' '))}{RUNS[o].loss[Math.floor(n)] < 1e-3 ? '< 0.001' : q(RUNS[o].loss[Math.floor(n)], 3)}</>)} />
      </group>
    );
  }
  const n = 120 * T(t, 0.3, 7.0);
  return (
    <group>
      <LossPlot b={BIG([0, 120], [-2, 1.5])} curves={ORDER.map((o) => ({ loss: RUNS[o].loss, color: COLOR[o] }))} k={n} xmax={120} title="loss against step (log scale), all six" ticks={[0, 60, 120]} />
      <DataCard position={[CARD_X, 0.5, 0]} tone="slate" title="steps until loss < 0.01" rows={ORDER.map((o) => <>{sp(COLOR[o], lab[o].padEnd(9, ' '))}{hit(o)}</>).concat([<>{'lr set per optimizer, see'}</>, <>{'the cards in each movie'}</>])} />
    </group>
  );
}
export function RaceMovie() {
  return (
    <Story<RaceK> order={['hand', 'paths', 'loss']} dur={{ hand: 8, paths: 8, loss: 8 }}
      cap={{ hand: '1 · The same first step, taken by each rule', paths: '2 · Their whole paths over the same valley', loss: '3 · Loss against step for all six' }}
      names={{ hand: '1 first step', paths: '2 paths', loss: '3 loss curves' }} render={(k) => <RaceScene k={k} />} />
  );
}

/* ================= saddle point and plateau ================= */
type SadK = 'hand' | 'paths' | 'plateau';
const SC: Record<string, string> = { sgd: C.slate, mom: C.blu, adam: C.red };
function SaddleScene({ k }: { k: SadK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B = BIG([-1.5, 1.5], [-0.35, 0.5]), run = SADDLE[0].noisy!, n = Math.min(70, 70 * T(t, 2.4, 8.5)), i = Math.floor(n);
    const y = run.path[i][1], f = saddleLoss([0, y]);
    return (
      <group>
        <Axes b={B} title="slice of the surface along w2 (w1 = 0)" xl="w2" yl="loss" xt={[-1, 0, 1]} yt={[-0.25, 0, 0.25]} ts={0.12}>
          <Poly b={B} xy={Array.from({ length: 121 }, (_, j) => { const w = -1.5 + (3 * j) / 120; return [w, saddleLoss([0, w])] as [number, number]; })} color="#94a3b8" width={2.4} z={0.06} />
          <Dot p={[bx(B, y), by(B, f)]} r={0.1} color={C.red} z={0.12} />
          <Label position={[bx(B, 0), by(B, 0.4), 0.1]} size={0.13} color={C.slate}>saddle: flat in the slice, a hill</Label>
          <Label position={[bx(B, 1), by(B, -0.32), 0.1]} size={0.12} color={C.grn}>floor</Label>
          <Label position={[bx(B, -1), by(B, -0.32), 0.1]} size={0.12} color={C.grn}>floor</Label>
        </Axes>
        <StepCard position={[CARD_X, 0.15, 0]} tone="rose" title="at the saddle (0, 0)" times={[0.5, 1.3, 2.0, 3.0, 4.0, 5.0, 6.0, 7.2]} rows={[
          <>{'gradient = (w1, −w2 + w2³)'}</>,
          <>{'at (0, 0): '}{sp(C.red, qv(SADDLE_AT.g, 0))}</>,
          <>{'step = lr · 0 = 0: plain GD stays'}</>,
          <>{'a noisy batch adds g2 = '}{sp(C.org, '+0.05')}</>,
          <>{'w2 = 0 − 0.1·0.05 = '}{sp(C.org, '−0.005')}</>,
          <>{'next g2 = '}{sp(C.org, q(saddleGrad([0, -0.005])[1], 4))}{', w2 = '}{sp(C.org, q(-0.005 - 0.1 * saddleGrad([0, -0.005])[1], 4))}</>,
          <>{'each step the push grows ×1.1'}</>,
          <>{'step '}{String(i)}{': w2 = '}{sp(C.red, q(y, 3))}</>]} />
      </group>
    );
  }
  if (k === 'paths') {
    const B = BIG([-0.5, 2.2], [-1.4, 1.4]), n = 80 * T(t, 0.3, 7.0);
    return (
      <group>
        <Axes b={B} title="from (2, 0): down the w1 slope, then off the saddle" xl="w1" yl="w2" xt={[0, 1, 2]} yt={[-1, 0, 1]} ts={0.12}>
          <Dot p={[bx(B, 0), by(B, 0)]} r={0.08} color="#0f172a" z={0.08} /><Label position={[bx(B, 0.06), by(B, 0.14), 0.1]} size={0.12} color="#0f172a" anchorX="left">saddle</Label>
          <Dot p={[bx(B, 0), by(B, 1)]} r={0.08} color={C.grn} z={0.08} /><Dot p={[bx(B, 0), by(B, -1)]} r={0.08} color={C.grn} z={0.08} />
          <Label position={[bx(B, 0.08), by(B, 1.0), 0.1]} size={0.12} color={C.grn} anchorX="left">floor</Label>
          <Trail b={B} pts={SADDLE[0].exact!.path} k={n} color="#0f172a" width={1.8} r={0.07} />
          {SADDLE.map((s) => <Trail key={s.k} b={B} pts={s.noisy!.path} k={n} color={SC[s.k]} width={2.2} r={0.08} />)}
        </Axes>
        <DataCard position={[CARD_X, 0.45, 0]} tone="rose" title="steps to get off the saddle" rows={[
          <>{sp('#0f172a', 'exact gradient')}{'  never'}</>, ...SADDLE.map((s) => <>{sp(SC[s.k], (s.k === 'sgd' ? 'noisy SGD' : s.k === 'mom' ? 'noisy momentum' : 'noisy Adam').padEnd(16, ' '))}{s.noisy!.loss.findIndex((l) => l < -0.2)}</>), 'noise 0.05 on the slope']} />
      </group>
    );
  }
  const B = BIG([-5, 5], [-1.2, 0.3]), n = 200 * T(t, 0.3, 7.2);
  return (
    <group>
      <Axes b={B} title="a plateau: almost no slope far from the well" xl="w" xt={[-4, -2, 0, 2, 4]} yt={[-1, 0]} ts={0.12}>
        <Poly b={B} xy={Array.from({ length: 161 }, (_, j) => { const w = -5 + (10 * j) / 160; return [w, plateauF(w)] as [number, number]; })} color="#94a3b8" width={2.4} z={0.06} />
        {PLATEAU.map((p, j) => { const i = Math.min(p.path.length - 1, Math.floor(n)), w = p.path[i], col = SC[p.kind]; return <group key={p.kind}><Seg a={[bx(B, 5), by(B, -0.85 - 0.14 * j)]} b={[bx(B, w), by(B, -0.85 - 0.14 * j)]} color={col} width={2.2} z={0.08} /><Dot p={[bx(B, w), by(B, -0.85 - 0.14 * j)]} r={0.08} color={col} z={0.12} /></group>; })}
        <Label position={[bx(B, 4.7), by(B, 0.2), 0.1]} size={0.12} color={C.slate} anchorX="right">start w = 4.5, slope ≈ 0.001</Label>
      </Axes>
      <DataCard position={[CARD_X, 0.45, 0]} tone="rose" title={`step ${Math.min(200, Math.floor(n))}: position w`} rows={[
        ...PLATEAU.map((p) => <>{sp(SC[p.kind], (p.kind === 'sgd' ? 'SGD' : p.kind === 'mom' ? 'momentum' : 'Adam'))}{'  '}{q(p.path[Math.min(p.path.length - 1, Math.floor(n))], 2)}</>), 'reaches the well (|w| < 0.5):', ...PLATEAU.map((p) => <>{sp(SC[p.kind], p.kind === 'sgd' ? 'SGD' : p.kind === 'mom' ? 'momentum' : 'Adam')}{p.hit < 0 ? '  not in 400 steps' : `  step ${p.hit}`}</>)]} />
    </group>
  );
}
export function SaddleMovie() {
  return (
    <Story<SadK> order={['hand', 'paths', 'plateau']} dur={{ hand: 9.4, paths: 8, plateau: 8 }}
      cap={{ hand: '1 · On a saddle the gradient is zero; noise pushes', paths: '2 · Exact gradient sits; noise, momentum, Adam leave', plateau: '3 · A plateau: momentum and Adam cross, SGD crawls' }}
      names={{ hand: '1 by hand', paths: '2 saddle paths', plateau: '3 plateau' }} render={(k) => <SaddleScene k={k} />} />
  );
}

/* ================= sharp vs flat minima ================= */
type FlatK = 'hand' | 'sweep' | 'lr';
const WX = () => Array.from({ length: 201 }, (_, j) => { const w = -2.5 + (6 * j) / 200; return w; }).map((w) => [w, wellLoss(w)] as [number, number]);
function FlatScene({ k }: { k: FlatK }) {
  const t = useSceneTime();
  const S = WELL_AT.sharp, F = WELL_AT.flat;
  if (k === 'hand') {
    const B = BIG([-2.5, 3.5], [0, 1.1]), sh = SHIFT * T(t, 1.0, 2.2), g = T(t, 3.2, 4.0);
    const eS = Math.exp(-(SHIFT ** 2) / (2 * 0.12 ** 2)), eF = Math.exp(-(SHIFT ** 2) / (2 * 0.7 ** 2));
    return (
      <group>
        <Axes b={B} title="train (grey) and shifted test (orange) loss" xl="weight" xt={[-2, -1, 0, 1, 2, 3]} yt={[0, 0.5, 1]} ts={0.11}>
          <Poly b={B} xy={WX()} color="#94a3b8" width={2.2} z={0.06} />
          <Poly b={B} xy={Array.from({ length: 201 }, (_, j) => { const w = -2.5 + (6 * j) / 200; return [w, wellLoss(w, sh)] as [number, number]; })} color={C.org} width={2.6} z={0.07} />
          {g > 0.05 && <Seg a={[bx(B, -1), by(B, 0.1)]} b={[bx(B, -1), lerp(by(B, 0.1), by(B, S.test), g)]} color={C.red} width={3.4} z={0.1} />}
          {g > 0.05 && <Seg a={[bx(B, 1.5), by(B, 0.1)]} b={[bx(B, 1.5), lerp(by(B, 0.1), by(B, F.test), g)]} color={C.red} width={3.4} z={0.1} />}
          <Dot p={[bx(B, -1), by(B, 0.1)]} r={0.08} color="#0f172a" z={0.12} /><Dot p={[bx(B, 1.5), by(B, 0.1)]} r={0.08} color="#0f172a" z={0.12} />
          <Label position={[bx(B, -1.1), by(B, 1.02), 0.1]} size={0.13} color="#334155" anchorX="right">sharp</Label>
          <Label position={[bx(B, 1.5), by(B, 1.02), 0.1]} size={0.13} color="#334155">flat</Label>
        </Axes>
        <StepCard position={[CARD_X, 0.2, 0]} tone="amber" title={`test curve shifts by ${SHIFT}`} times={[0.4, 2.6, 3.4, 4.2, 5.0, 5.8, 6.6, 7.2]} rows={[
          'both minima: train loss 0.10',
          <>{'sharp (width 0.12), off by 0.25:'}</>,
          <>{'  e^(−0.25²/(2·0.12²)) = '}{q(eS)}</>,
          <>{'  loss = 1 − 0.9·'}{q(eS)}{' = '}{sp(C.red, q(S.test))}</>,
          <>{'flat (width 0.70), off by 0.25:'}</>,
          <>{'  e^(−0.25²/(2·0.7²)) = '}{q(eF)}</>,
          <>{'  loss = 1 − 0.9·'}{q(eF)}{' = '}{sp(C.grn, q(F.test))}</>,
          <>{'sharp loses '}{sp(C.red, q(S.test - S.train))}{', flat '}{sp(C.grn, q(F.test - F.train))}</>]} />
      </group>
    );
  }
  if (k === 'sweep') {
    const B = BIG([0, 0.6], [0, 1]), n = 0.6 * T(t, 0.3, 6.5), pts = (w: number, m: number) => Array.from({ length: 61 }, (_, j) => (j * 0.01 <= m ? [j * 0.01, wellLoss(w, j * 0.01)] as [number, number] : null)).filter(Boolean) as [number, number][];
    return (
      <group>
        <Axes b={B} title="loss at each minimum as the test data drifts" xl="shift of the data" xt={[0, 0.2, 0.4, 0.6]} yt={[0, 0.5, 1]} ts={0.11}>
          <Poly b={B} xy={pts(-1, n)} color={C.red} width={2.6} z={0.08} />
          <Poly b={B} xy={pts(1.5, n)} color={C.grn} width={2.6} z={0.08} />
          <Label position={[bx(B, 0.58), by(B, 0.95), 0.1]} size={0.13} color={C.red} anchorX="right">sharp minimum</Label>
          <Label position={[bx(B, 0.58), by(B, 0.32), 0.1]} size={0.13} color={C.grn} anchorX="right">flat minimum</Label>
        </Axes>
        <DataCard position={[CARD_X, 0.5, 0]} tone="amber" title={`shift = ${f2(n)}`} rows={[<>{sp(C.red, 'sharp  ')}{q(wellLoss(-1, n))}</>, <>{sp(C.grn, 'flat   ')}{q(wellLoss(1.5, n))}</>, 'same train loss (0.10)', 'the flat one barely moves']} />
      </group>
    );
  }
  const B = BIG([0, 60], [-1.25, -0.7]), n = 60 * T(t, 0.3, 6.5);
  return (
    <group>
      <Axes b={B} title="started inside the sharp well: weight over 60 steps" xl="step" xt={[0, 30, 60]} yt={[-1.1, -1, -0.9]} ts={0.11}>
        {WELL_LR.map((r, i) => <Poly key={i} b={B} xy={r.path.slice(0, Math.floor(n) + 1).map((w, j) => [j, w] as [number, number])} color={i === 0 ? C.grn : C.red} width={2.4} z={0.08} />)}
        <Label position={[bx(B, 58), by(B, -1.17), 0.1]} size={0.13} color={C.grn} anchorX="right">lr 0.02: settles at −1</Label>
        <Label position={[bx(B, 58), by(B, -0.75), 0.1]} size={0.13} color={C.red} anchorX="right">lr 0.05: bounces forever</Label>
      </Axes>
      <DataCard position={[CARD_X, 0.5, 0]} tone="amber" title="sharp well: lr < 2 / curvature" rows={[
        <>{'curvature = 0.9 / 0.12² = '}{sp(C.red, q(S.curv, 1))}</>, <>{'limit = 2 / '}{q(S.curv, 1)}{' = '}{sp(C.red, q(WELL_LR[0].limit, 3))}</>, <>{sp(C.grn, 'lr 0.02')}{'  below: stays'}</>, <>{sp(C.red, 'lr 0.05')}{'  above: ' + q(WELL_LR[1].path[59]) + ' / ' + q(WELL_LR[1].path[58])}</>, `flat well limit: ${q(2 / F.curv, 2)}`]} />
    </group>
  );
}
export function FlatMovie() {
  return (
    <Story<FlatK> order={['hand', 'sweep', 'lr']} dur={{ hand: 9, sweep: 7, lr: 7 }}
      cap={{ hand: '1 · Same train loss; shifted test data hurts the sharp one', sweep: '2 · More drift, more cost for the sharp minimum', lr: '3 · A big learning rate cannot stay in a sharp well' }}
      names={{ hand: '1 by hand', sweep: '2 data drift', lr: '3 learning rate' }} render={(k) => <FlatScene k={k} />} />
  );
}

/* ================= choosing ================= */
type ChK = 'table' | 'recipe';
const ROWS: { when: string; pick: string; why: string; col: string }[] = [
  { when: 'smooth problem, time to tune', pick: 'SGD + momentum 0.9', why: `${hit('mom')} steps vs ${hit('sgd')} for plain SGD`, col: C.blu },
  { when: 'weights on very different scales', pick: 'Adam / AdamW', why: `one lr moves w1 and w2: ${hit('adam')} steps`, col: C.red },
  { when: 'rare features, sparse gradients', pick: 'AdaGrad / Adam', why: 'rarely seen weights keep big rates', col: C.amb },
  { when: 'noisy target, RL', pick: 'RMSProp / Adam', why: 'forgets old gradients, tracks change', col: C.vio },
  { when: 'transformers and LLMs', pick: 'AdamW + warmup + cosine', why: `see the recipe: floor ${q(SCHED_RUNS[1].floor, 2)} vs ${q(SCHED_RUNS[0].floor, 2)} constant`, col: C.grn },
];
function ChooseScene({ k }: { k: ChK }) {
  const t = useSceneTime();
  if (k === 'table') {
    return (
      <group>
        {ROWS.map((r, i) => {
          const a = T(t, 0.4 + i * 1.3, 1.0 + i * 1.3), y = 1.2 - i * 0.7;
          return (
            <group key={r.when}>
              <R x={-4.9} y={y - 0.3} w={9.8 * a} h={0.6} color={r.col} opacity={0.14} z={0.03} />
              <Outline x={-4.9} y={y - 0.3} w={9.8 * a} h={0.6} color={r.col} width={1.4} />
              {a > 0.95 && <Label position={[-4.8, y + 0.1, 0.1]} size={0.15} color="#0f172a" anchorX="left">{r.when}</Label>}
              {a > 0.95 && <Label position={[-4.8, y - 0.13, 0.1]} size={0.125} color="#475569" anchorX="left">{r.why}</Label>}
              {a > 0.95 && <Label position={[4.8, y + 0.1, 0.1]} size={0.15} color={r.col} anchorX="right">{r.pick}</Label>}
            </group>
          );
        })}
      </group>
    );
  }
  const a = SCHED_RUNS[1], c = SCHED_RUNS[0], n = SCHED.T * T(t, 0.3, 6.5), mini: Bx = { ...SB, h: 0.9, xr: [0, SCHED.T], yr: [0, 1.15] };
  return (
    <group>
      <LossPlot b={BIG([0, SCHED.T], [-2, 1.5])} curves={[{ loss: c.run.loss, color: C.slate }, { loss: a.run.loss, color: C.red }]} k={n} xmax={SCHED.T} title="the default recipe against a constant rate" ticks={[0, 60, 120]} />
      <DataCard position={[CARD_X, 0.8, 0]} tone="green" title="warmup + cosine" rows={[<>{sp(C.red, 'warmup + cosine')}{`  ${q(a.floor, 3)}`}</>, <>{sp(C.slate, 'constant lr    ')}{`  ${q(c.floor, 3)}`}</>, 'loss, last 20 steps', 'start small, decay to ≈ 0']} />
      <Axes b={mini} title="multiplier" xt={[0, 60, 120]} yt={[0, 1]} ts={0.1}>
        <Poly b={mini} xy={Array.from({ length: SCHED.T + 1 }, (_, i) => [i, lrMul('const', i)] as [number, number])} color={C.slate} width={1.6} z={0.07} />
        <Poly b={mini} xy={Array.from({ length: SCHED.T + 1 }, (_, i) => [i, lrMul('warm', i)] as [number, number])} color={C.red} width={2} z={0.07} />
        <Seg a={[bx(mini, n), by(mini, 0)]} b={[bx(mini, n), by(mini, 1.15)]} color="#0f172a" width={1} z={0.09} />
      </Axes>
    </group>
  );
}
export function ChooseMovie() {
  return (
    <Story<ChK> order={['table', 'recipe']} dur={{ table: 8.4, recipe: 7.4 }}
      cap={{ table: '1 · Which optimizer for which situation', recipe: '2 · The default recipe: AdamW, warmup, cosine decay' }}
      names={{ table: '1 situations', recipe: '2 default recipe' }} render={(k) => <ChooseScene k={k} />} />
  );
}
