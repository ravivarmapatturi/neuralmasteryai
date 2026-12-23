/**
 * Optimizer story movies, part 1: SGD, mini-batch noise, momentum, Nesterov. Every scene order is: the arithmetic on one
 * concrete update, then the picture, then the general view. Numbers: optStoryData.ts. Surface: a narrow valley.
 */
import {
  Arr, Axes, C, CARD_X, DataCard, Dot, Label, LossPlot, R, SB, Seg, Story, StepCard, Trail, VB, Valley, bx, by, clampTo, ease, lerp, q, qv, seg, sp, useSceneTime, type Bx,
} from './OptKit';
import {
  BATCH_G1, BATCH_IDS, BETAS, COLOR, EX, FULL_G1, FULL_RUN, HIT, L0, LR_LIMIT, LR_TRIO, MOM_PEAK, NES_PEAK, NOISE_RUNS, RUNS, SGD1, W0, lossAt, type V2,
} from './optStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const at = (p: V2): [number, number] => [bx(VB, p[0]), by(VB, p[1])];
const hit = (k: 'sgd' | 'mom' | 'nes' | 'ada' | 'rms' | 'adam') => (HIT[k] < 0 ? 'over 400' : String(HIT[k]));
/** the stats card shared by the "picture" scenes: live step, position and loss of one run */
const Live = ({ run, k, color, title, extra = [] }: { run: V2[]; k: number; color: string; title: string; extra?: string[] }) => {
  const i = Math.min(run.length - 1, Math.floor(k));
  return <DataCard position={[CARD_X, 0.8, 0]} tone="slate" title={title} rows={[<>{'step '}{sp(color, String(i))}</>, <>{'w = '}{sp(color, qv(run[i]))}</>, <>{'loss = '}{sp(color, q(lossAt(run[i]), 3))}</>, ...extra]} />;
};

/* ================= SGD ================= */
type SgdK = 'hand' | 'path' | 'lr';
function SgdScene({ k }: { k: SgdK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const s = SGD1, newW = s.w, dirA = T(t, 1.6, 2.6), stepA = T(t, 3.6, 4.4), ball = T(t, 5.2, 6.4);
    const dir: V2 = [W0[0] - s.g[0] * 0.012, W0[1] - s.g[1] * 0.012]; // downhill direction, drawn short
    const here: V2 = [lerp(W0[0], newW[0], ball), lerp(W0[1], newW[1], ball)];
    return (
      <group>
        <Valley title="one SGD step on the valley, worked by hand">
          <Dot p={at(W0)} r={0.06} color="#94a3b8" z={0.08} />
          {dirA > 0.05 && <Arr from={W0} to={[lerp(W0[0], dir[0], dirA), lerp(W0[1], dir[1], dirA)]} color={C.red} />}
          {stepA > 0.05 && <Arr from={[W0[0] + 0.3, W0[1] - 0.04]} to={[W0[0] + 0.3 + (newW[0] - W0[0]) * stepA * 4, W0[1] - 0.04 + (newW[1] - W0[1]) * stepA]} color={C.org} width={2.4} />}
          <Dot p={at(here)} r={0.09} color={C.org} z={0.12} />
          {ball > 0.9 && <Label position={[bx(VB, newW[0]) + 0.3, by(VB, newW[1]) - 0.1, 0.1]} size={0.13} color={C.org} anchorX="left">w2 jumps past the floor</Label>}
        </Valley>
        <StepCard position={[CARD_X, 0.3, 0]} tone="slate" title="one update, lr = 0.018" times={[0.6, 1.6, 2.4, 3.6, 4.4, 5.2, 6.0]} rows={[
          <>{'w = '}{sp(C.blu, qv(W0))}</>,
          'slopes g = (1·w1, 100·w2)',
          <>{'      = '}{sp(C.red, qv(s.g))}</>,
          'step = lr · g',
          <>{'     = '}{sp(C.org, qv(s.step, 3))}</>,
          <>{'w − step = '}{sp(C.org, qv(newW, 3))}</>,
          <>{'loss  '}{q(L0, 1)}{' → '}{sp(C.org, q(s.loss, 1))}</>]} />
      </group>
    );
  }
  if (k === 'path') {
    const n = 50 * T(t, 0.3, 6.3), run = RUNS.sgd;
    return (
      <group>
        <Valley title="SGD: zig-zag across the wall, crawl along the floor">
          <Trail pts={run.path} k={n} color={COLOR.sgd} />
        </Valley>
        <Live run={run.path} k={n} color={COLOR.sgd} title="plain SGD, lr = 0.018" extra={[`reaches loss < 0.01 at step ${hit('sgd')}`]} />
        <LossPlot b={SB} curves={[{ loss: run.loss, color: COLOR.sgd }]} k={n} xmax={50} title="loss (log scale)" ticks={[0, 25, 50]} />
      </group>
    );
  }
  const n = 60 * T(t, 0.3, 6.3);
  return (
    <group>
      <Valley title="three learning rates, same start">
        {LR_TRIO.map((x, i) => <Trail key={i} pts={x.run.path} k={n} color={[C.slate, C.grn, C.red][i]} cut />)}
        <Label position={[bx(VB, -0.2), by(VB, 0.5), 0.1]} size={0.13} color={C.red} anchorX="left">too big: leaves the valley</Label>
        <Label position={[bx(VB, -4.6), by(VB, -0.5), 0.1]} size={0.13} color={C.slate} anchorX="left">too small: barely moves</Label>
      </Valley>
      <DataCard position={[CARD_X, 0.8, 0]} tone="slate" title="the learning-rate limit" rows={[
        <>{'curvature 100: need lr < '}{sp(C.red, q(LR_LIMIT, 2))}</>,
        <>{sp(C.slate, '0.004')}{`  loss ${q(LR_TRIO[0].run.loss[60], 2)} after 60`}</>, <>{sp(C.grn, '0.018')}{`  loss ${q(LR_TRIO[1].run.loss[60], 2)} after 60`}</>, <>{sp(C.red, '0.0205')}{`  loss ${Math.round(LR_TRIO[2].run.loss[60]).toLocaleString('en-US')} (blows up)`}</>]} />
      <LossPlot b={SB} curves={LR_TRIO.map((x, i) => ({ loss: x.run.loss, color: [C.slate, C.grn, C.red][i] }))} k={n} xmax={60} title="loss (log scale)" ticks={[0, 30, 60]} />
    </group>
  );
}
export function SgdMovie() {
  return (
    <Story<SgdK> order={['hand', 'path', 'lr']} dur={{ hand: 7.2, path: 7, lr: 7 }}
      cap={{ hand: '1 · One SGD step: slope × learning rate, subtract', path: '2 · Many steps: zig-zag across, crawl along', lr: '3 · The learning rate: too small, just right, too big' }}
      names={{ hand: '1 one step', path: '2 the path', lr: '3 learning rate' }} render={(k) => <SgdScene k={k} />} />
  );
}

/* ================= mini-batch noise ================= */
type NoiseK = 'hand' | 'path' | 'batch';
const NB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 7], yr: [-9, 1.5] };
function NoiseScene({ k }: { k: NoiseK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const bars = T(t, 0.3, 1.6), full = T(t, 3.0, 3.8), bat = T(t, 4.4, 5.4);
    const mid = (x: number) => bx(NB, x);
    return (
      <group>
        <Axes b={NB} title="slope of the loss on w1, one number per example" xl="example" yl="slope" xt={EX.map((e, i) => [i + 1, e.id] as [number, string])} yt={[-8, -6, -4, -2, 0]} ts={0.13}>
          {EX.map((e, i) => <R key={e.id} x={mid(i + 0.7)} y={by(NB, 0) + (by(NB, e.g) - by(NB, 0)) * bars} w={bx(NB, 0.6) - bx(NB, 0)} h={(by(NB, 0) - by(NB, e.g)) * bars} color={BATCH_IDS.includes(i) && bat > 0.1 ? C.org : C.blu} opacity={0.55} z={0.05} />)}
          {full > 0.05 && <Seg a={[mid(0.4), by(NB, FULL_G1)]} b={[mid(0.4) + (mid(6.6) - mid(0.4)) * full, by(NB, FULL_G1)]} color={C.grn} width={2.4} dashed z={0.09} />}
          {bat > 0.05 && <Seg a={[mid(0.4), by(NB, BATCH_G1)]} b={[mid(0.4) + (mid(6.6) - mid(0.4)) * bat, by(NB, BATCH_G1)]} color={C.org} width={2.4} z={0.09} />}
          {full > 0.9 && <Label position={[mid(6.95), by(NB, FULL_G1) + 0.17, 0.1]} size={0.12} color={C.grn} anchorX="right">{`full mean ${q(FULL_G1)}`}</Label>}
          {bat > 0.9 && <Label position={[mid(6.95), by(NB, BATCH_G1) - 0.16, 0.1]} size={0.12} color={C.org} anchorX="right">{`batch {b, d} ${q(BATCH_G1)}`}</Label>}
        </Axes>
        <StepCard position={[CARD_X, 0.3, 0]} tone="amber" title="slope of w1 at the start" times={[0.6, 1.8, 2.6, 3.0, 4.2, 4.6, 5.6]} rows={[
          <>{'a '}{q(EX[0].g, 1)}{'   b '}{q(EX[1].g, 1)}{'   c '}{q(EX[2].g, 1)}</>,
          <>{'d '}{q(EX[3].g, 1)}{'   e '}{q(EX[4].g, 1)}{'   f '}{q(EX[5].g, 1)}</>,
          '(sum of six) ÷ 6',
          <>{'full gradient = '}{sp(C.grn, q(FULL_G1))}</>,
          <>{'batch of 2: (b + d) ÷ 2'}</>,
          <>{'= ('}{q(EX[1].g, 1)}{' + '}{q(EX[3].g, 1)}{') ÷ 2'}</>,
          <>{'= '}{sp(C.org, q(BATCH_G1))}{' (off by 76%)'}</>]} />
      </group>
    );
  }
  if (k === 'path') {
    const n = 60 * T(t, 0.3, 6.3), nz = NOISE_RUNS[0].run;
    return (
      <group>
        <Valley title="full batch against one example per step">
          <Trail pts={FULL_RUN.path} k={n} color={C.slate} />
          <Trail pts={nz.path} k={n} color={C.red} />
        </Valley>
        <DataCard position={[CARD_X, 0.8, 0]} tone="rose" title={`step ${Math.min(60, Math.floor(n))}`} rows={[
          <>{sp(C.slate, 'full batch')}{`  loss ${q(FULL_RUN.loss[Math.floor(n)], 2)}`}</>, <>{sp(C.red, 'batch of 1')}{`  loss ${q(nz.loss[Math.floor(n)], 2)}`}</>, 'noisy steps wander,', 'but on average go downhill']} />
        <LossPlot b={SB} curves={[{ loss: FULL_RUN.loss, color: C.slate }, { loss: nz.loss, color: C.red }]} k={n} xmax={60} title="loss (log scale)" ticks={[0, 30, 60]} />
      </group>
    );
  }
  const n = 120 * T(t, 0.3, 6.5), cols = [C.red, C.amb, C.blu, C.grn];
  const RB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 120], yr: [-2, 1.5] };
  return (
    <group>
      <LossPlot b={RB} curves={NOISE_RUNS.map((r, i) => ({ loss: r.run.loss, color: cols[i] }))} k={n} xmax={120} title="loss for four batch sizes (log scale)" ticks={[0, 60, 120]} />
      <DataCard position={[CARD_X, 0.45, 0]} tone="rose" title="where the noise leaves the ball" rows={[
        'average loss, last 40 steps', ...NOISE_RUNS.map((r, i) => <>{sp(cols[i], `batch ${String(r.B).padEnd(2, ' ')}`)}{`   ${q(r.tail, 2)}`}</>), 'noise shrinks like 1/√batch']} />
    </group>
  );
}
export function NoiseMovie() {
  return (
    <Story<NoiseK> order={['hand', 'path', 'batch']} dur={{ hand: 7, path: 7, batch: 7.4 }}
      cap={{ hand: '1 · A batch gradient averages a few examples', path: '2 · One example per step: a noisy walk downhill', batch: '3 · Bigger batches, calmer loss: noise ∝ 1/√batch' }}
      names={{ hand: '1 one batch', path: '2 noisy path', batch: '3 batch sizes' }} render={(k) => <NoiseScene k={k} />} />
  );
}

/* ================= momentum ================= */
type MomK = 'hand' | 'ball' | 'beta';
function MomScene({ k }: { k: MomK }) {
  const t = useSceneTime(), R0 = RUNS.mom.rec, p = RUNS.mom.path;
  if (k === 'hand') {
    const a = T(t, 1.4, 2.4), b = T(t, 4.4, 5.6);
    const s1 = R0[0], s2 = R0[1];
    return (
      <group>
        <Valley title="momentum, two steps by hand (lr 0.01, β 0.9)">
          <Dot p={at(p[0])} r={0.06} color="#94a3b8" z={0.08} />
          {a > 0.02 && <Seg a={at(p[0])} b={at([lerp(p[0][0], p[1][0], a), lerp(p[0][1], p[1][1], a)])} color={C.blu} width={3} z={0.1} />}
          <Dot p={at(a > 0.5 ? p[1] : p[0])} r={0.075} color={C.blu} z={0.12} />
          {b > 0.02 && <Seg a={at(p[1])} b={at([lerp(p[1][0], p[2][0], b), lerp(p[1][1], p[2][1], b)])} color={C.blu} width={3} z={0.1} />}
          {b > 0.5 && <Dot p={at(p[2])} r={0.09} color={C.blu} z={0.12} />}
          {b > 0.9 && <Label position={[bx(VB, p[2][0]) + 0.15, by(VB, p[2][1]) - 0.18, 0.1]} size={0.13} color={C.blu} anchorX="left">velocity carries it on</Label>}
        </Valley>
        <StepCard position={[CARD_X, 0.25, 0]} tone="blue" title="velocity v remembers old slopes" times={[0.6, 1.4, 2.6, 3.6, 4.2, 4.8, 5.6]} rows={[
          <>{'step 1:  v = g = '}{sp(C.red, qv(s1.g))}</>,
          <>{'w = w − 0.01·v = '}{sp(C.blu, qv(s1.w))}</>,
          <>{'step 2:  g = '}{sp(C.red, qv(s2.g))}</>,
          'v = 0.9·v + g',
          <>{'  = 0.9·'}{qv(s1.v!)}{' + g'}</>,
          <>{'  = '}{sp(C.blu, qv(s2.v!))}</>,
          <>{'w = '}{sp(C.blu, qv(s2.w, 3))}</>]} />
      </group>
    );
  }
  if (k === 'ball') {
    const n = 70 * T(t, 0.3, 6.8), i = Math.min(70, Math.floor(n)), r = R0[Math.max(0, i - 1)];
    return (
      <group>
        <Valley title="a rolling ball: speeds up, overshoots, returns">
          <Trail pts={RUNS.sgd.path} k={n} color={C.slate} width={1.6} r={0.06} />
          <Trail pts={p} k={n} color={C.blu} />
          {i > 0 && <Arr from={p[i]} to={clampTo(VB, [p[i][0] - r.v![0] * 0.06, p[i][1] - r.v![1] * 0.004])} color={C.red} width={2.2} />}
          <Label position={[bx(VB, MOM_PEAK) + 0.1, by(VB, 0.18), 0.1]} size={0.12} color={C.blu} anchorX="left">{`overshoot ${q(MOM_PEAK)}`}</Label>
        </Valley>
        <Live run={p} k={n} color={C.blu} title="momentum vs plain SGD" extra={[`loss < 0.01 at step ${hit('mom')}`, `(plain SGD: step ${hit('sgd')})`]} />
        <LossPlot b={SB} curves={[{ loss: RUNS.sgd.loss, color: C.slate }, { loss: RUNS.mom.loss, color: C.blu }]} k={n} xmax={70} title="loss (log scale)" ticks={[0, 35, 70]} />
      </group>
    );
  }
  const n = 200 * T(t, 0.3, 6.8), cols = [C.slate, C.amb, C.blu, C.red];
  const RB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 200], yr: [-2, 1.5] };
  return (
    <group>
      <LossPlot b={RB} curves={BETAS.map((x, i) => ({ loss: x.run.loss, color: cols[i] }))} k={n} xmax={200} title="how much to remember: β = 0, 0.5, 0.9, 0.99" ticks={[0, 100, 200]} />
      <DataCard position={[CARD_X, 0.45, 0]} tone="blue" title="steps until loss < 0.01" rows={BETAS.map((x, i) => <>{sp(cols[i], `β = ${String(x.b).padEnd(4, ' ')}`)}{`  ${x.run.hit}`}</>).concat([<>{' '}</>, 'too little: no help', 'too much: rings for ages'] as never)} />
    </group>
  );
}
export function MomentumMovie() {
  return (
    <Story<MomK> order={['hand', 'ball', 'beta']} dur={{ hand: 7, ball: 7.4, beta: 7.4 }}
      cap={{ hand: '1 · v = 0.9 × old v + new slope; step along v', ball: '2 · A ball: it gathers speed and overshoots', beta: '3 · How much to remember: β = 0, 0.5, 0.9, 0.99' }}
      names={{ hand: '1 by hand', ball: '2 rolling ball', beta: '3 choose β' }} render={(k) => <MomScene k={k} />} />
  );
}

/* ================= Nesterov ================= */
type NesK = 'hand' | 'path' | 'loss';
function NesScene({ k }: { k: NesK }) {
  const t = useSceneTime(), M = RUNS.mom.rec, N = RUNS.nes.rec;
  if (k === 'hand') {
    const look = T(t, 2.0, 3.0), out = T(t, 5.0, 6.2);
    const p1 = M[0].w, lk = N[1].look!, mo = M[1].w, ne = N[1].w;
    return (
      <group>
        <Valley title="step 2: momentum looks here, Nesterov looks ahead">
          <Dot p={at(p1)} r={0.08} color="#64748b" z={0.1} />
          {look > 0.05 && <Arr from={p1} to={[lerp(p1[0], lk[0], look), lerp(p1[1], lk[1], look)]} color={C.slate} width={2.2} />}
          {look > 0.9 && <><Dot p={at(lk)} r={0.17} color="#475569" z={0.1} /><Dot p={at(lk)} r={0.13} color="#ffffff" z={0.11} /></>}
          {look > 0.9 && <Label position={[bx(VB, lk[0]) + 0.18, by(VB, lk[1]) + 0.45, 0.1]} size={0.12} color="#475569" anchorX="left">look-ahead point (grey ring)</Label>}
          {out > 0.05 && <Dot p={at(mo)} r={0.09} color={C.blu} z={0.12} />}
          {out > 0.05 && <Dot p={at(ne)} r={0.09} color={C.grn} z={0.12} />}
          {out > 0.9 && <Label position={[bx(VB, mo[0]) + 0.16, by(VB, mo[1]) - 0.0, 0.1]} size={0.13} color={C.blu} anchorX="left">{`momentum: w2 ${q(mo[1])}`}</Label>}
          {out > 0.9 && <Label position={[bx(VB, ne[0]) + 0.16, by(VB, ne[1]) + 0.02, 0.1]} size={0.13} color={C.grn} anchorX="left">{`Nesterov: w2 ${q(ne[1])}`}</Label>}
        </Valley>
        <StepCard position={[CARD_X, 0.2, 0]} tone="teal" title="step 2, both versions" times={[0.5, 1.6, 2.6, 3.6, 4.4, 5.2, 5.8, 6.4]} rows={[
          <>{'w = '}{qv(p1)}{'  v = '}{qv(M[0].v!, 0)}</>,
          <>{'momentum: g at w = '}{sp(C.blu, qv(M[1].g, 2))}</>,
          <>{'look-ahead = w − lr·0.9·v'}</>,
          <>{'            = '}{sp(C.slate, qv(lk, 3))}</>,
          <>{'Nesterov: g there = '}{sp(C.grn, qv(N[1].g, 3))}</>,
          <>{'v = 0.9·v + g = '}{sp(C.grn, qv(N[1].v!, 3))}</>,
          <>{'w2: '}{sp(C.blu, q(mo[1]))}{' (momentum)'}</>,
          <>{'w2: '}{sp(C.grn, q(ne[1]))}{' (Nesterov)'}</>]} />
      </group>
    );
  }
  if (k === 'path') {
    const n = 50 * T(t, 0.3, 6.5);
    return (
      <group>
        <Valley title="Nesterov brakes before the overshoot">
          <Trail pts={RUNS.mom.path} k={n} color={C.blu} width={1.8} r={0.07} />
          <Trail pts={RUNS.nes.path} k={n} color={C.grn} />
        </Valley>
        <DataCard position={[CARD_X, 0.8, 0]} tone="teal" title="how far past the bottom" rows={[<>{sp(C.blu, 'momentum')}{`  overshoot ${q(MOM_PEAK)}`}</>, <>{sp(C.grn, 'Nesterov')}{`  overshoot ${q(NES_PEAK)}`}</>, <>{'loss < 0.01 at step '}{sp(C.blu, hit('mom'))}{' vs '}{sp(C.grn, hit('nes'))}</>]} />
        <LossPlot b={SB} curves={[{ loss: RUNS.mom.loss, color: C.blu }, { loss: RUNS.nes.loss, color: C.grn }]} k={n} xmax={50} title="loss (log scale)" ticks={[0, 25, 50]} />
      </group>
    );
  }
  const n = 120 * T(t, 0.3, 6.5), RB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 120], yr: [-2, 1.5] };
  return (
    <group>
      <LossPlot b={RB} curves={(['sgd', 'mom', 'nes'] as const).map((c) => ({ loss: RUNS[c].loss, color: COLOR[c] }))} k={n} xmax={120} title="SGD, momentum, Nesterov on the valley" ticks={[0, 60, 120]} />
      <DataCard position={[CARD_X, 0.45, 0]} tone="teal" title="steps until loss < 0.01" rows={(['sgd', 'mom', 'nes'] as const).map((c) => <>{sp(COLOR[c], c === 'sgd' ? 'SGD     ' : c === 'mom' ? 'momentum' : 'Nesterov')}{`  ${hit(c)}`}</>).concat([<>{' '}</>, 'same memory β = 0.9,', 'same cost per step'] as never)} />
    </group>
  );
}
export function NesterovMovie() {
  return (
    <Story<NesK> order={['hand', 'path', 'loss']} dur={{ hand: 8, path: 7, loss: 7 }}
      cap={{ hand: '1 · Read the slope at the look-ahead point', path: '2 · The look-ahead sees the wall and brakes early', loss: '3 · Same memory, fewer steps' }}
      names={{ hand: '1 by hand', path: '2 the path', loss: '3 loss curves' }} render={(k) => <NesScene k={k} />} />
  );
}
