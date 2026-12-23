/**
 * Optimizer story movies, part 2: AdaGrad, RMSProp, Adam (with bias correction) and AdamW vs Adam + L2.
 * Order in every movie: one update worked by hand, then the picture, then the general view. Numbers: optStoryData.ts.
 */
import {
  Arr, Axes, C, CARD_X, DataCard, Dot, Label, LossPlot, Poly, R, SB, Seg, Story, StepCard, Trail, VB, Valley, bx, by, ease, lerp, q, qv, seg, sp, useSceneTime, type Bx,
} from './OptKit';
import { ADAM_W2, BIAS, COLOR, DECAY, DECAY_RUNS, DECAY_STEP, DECAY_STEPS, EFF, HIT, RUNS, SET, W0, type V2 } from './optStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const at = (p: V2): [number, number] => [bx(VB, p[0]), by(VB, p[1])];
const hit = (k: 'sgd' | 'ada' | 'rms' | 'adam') => (HIT[k] < 0 ? 'over 400' : String(HIT[k]));
const BIG = (xr: [number, number], yr: [number, number]): Bx => ({ x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr, yr });
/** a ball moving along a list of points: a line to each point, revealed one after another */
const Hops = ({ pts, from, gap, color }: { pts: V2[]; from: number; gap: number; color: string }) => {
  const t = useSceneTime();
  return (
    <group>
      {pts.slice(1).map((p, i) => { const a = T(t, from + i * gap, from + i * gap + gap * 0.8), s = pts[i]; return a > 0.02 ? <Seg key={i} a={at(s)} b={at([lerp(s[0], p[0], a), lerp(s[1], p[1], a)])} color={color} width={3} z={0.1} /> : null; })}
      {pts.map((p, i) => (i === 0 || t >= from + (i - 1) * gap + gap * 0.8 ? <Dot key={i} p={at(p)} r={0.075} color={color} z={0.12} /> : null))}
    </group>
  );
};

/* ================= AdaGrad ================= */
type AdaK = 'hand' | 'path' | 'eff';
function AdaScene({ k }: { k: AdaK }) {
  const t = useSceneTime(), R0 = RUNS.ada.rec, p = RUNS.ada.path;
  if (k === 'hand') {
    return (
      <group>
        <Valley title="AdaGrad, two steps (lr = 1)">
          <Hops pts={[p[0], p[1], p[2]]} from={1.6} gap={2.6} color={COLOR.ada} />
          <Label position={[bx(VB, -1.6), by(VB, 0.5), 0.1]} size={0.13} color={C.amb} anchorX="left">both weights move by about 1</Label>
        </Valley>
        <StepCard position={[CARD_X, 0.25, 0]} tone="amber" title="G = running sum of g²" times={[0.5, 1.2, 2.2, 3.4, 4.2, 5.2, 6.2, 7.0]} rows={[
          <>{'step 1: g = '}{sp(C.red, qv(R0[0].g, 0))}</>,
          <>{'G = '}{qv(R0[0].s!, 0)}</>,
          <>{'step = g/√G = '}{sp(C.amb, qv(R0[0].step, 1))}</>,
          <>{'w = '}{sp(C.amb, qv(R0[0].w, 1))}</>,
          <>{'step 2: g = '}{sp(C.red, qv(R0[1].g, 0))}</>,
          <>{'G = (16+9, 1600+3600)'}</>,
          <>{'  = '}{qv(R0[1].s!, 0)}{'  √ = '}{qv([Math.sqrt(R0[1].s![0]), Math.sqrt(R0[1].s![1])], 1)}</>,
          <>{'step '}{sp(C.amb, qv(R0[1].step, 2))}{' → w '}{sp(C.amb, qv(R0[1].w, 2))}</>]} />
      </group>
    );
  }
  if (k === 'path') {
    const n = 40 * T(t, 0.3, 6.5);
    return (
      <group>
        <Valley title="AdaGrad against plain SGD">
          <Trail pts={RUNS.sgd.path} k={n} color={C.slate} width={1.8} r={0.07} />
          <Trail pts={p} k={n} color={COLOR.ada} />
        </Valley>
        <DataCard position={[CARD_X, 0.8, 0]} tone="amber" title="steps until loss < 0.01" rows={[<>{sp(C.slate, 'SGD     ')}{`  ${hit('sgd')}`}</>, <>{sp(C.amb, 'AdaGrad ')}{`  ${hit('ada')}`}</>, 'steep w2 gets a small rate,', 'gentle w1 a larger one']} />
        <LossPlot b={SB} curves={[{ loss: RUNS.sgd.loss, color: C.slate }, { loss: RUNS.ada.loss, color: C.amb }]} k={n} xmax={40} title="loss (log scale)" ticks={[0, 20, 40]} />
      </group>
    );
  }
  const n = 160 * T(t, 0.3, 6.5), ef = EFF('ada'), B = BIG([0, 160], [-3, 0]);
  const lg = (v: number) => Math.log10(v), cut = (a: V2[], j: 0 | 1) => a.slice(0, Math.floor(n)).map((e, i) => [i, lg(e[j])] as [number, number]);
  return (
    <group>
      <Axes b={B} title="rate each weight uses, lr / √G (log10)" xl="step" xt={[0, 80, 160]} yt={[-3, -2, -1, 0]} ts={0.1}>
        <Seg a={[bx(B, 0), by(B, lg(SET.sgd.lr))]} b={[bx(B, 160), by(B, lg(SET.sgd.lr))]} color={C.slate} width={1.6} dashed z={0.05} />
        <Label position={[bx(B, 158), by(B, lg(SET.sgd.lr)) + 0.14, 0.1]} size={0.12} color={C.slate} anchorX="right">SGD uses 0.018 for both</Label>
        <Poly b={B} xy={cut(ef, 0)} color={C.blu} width={2.4} z={0.08} />
        <Poly b={B} xy={cut(ef, 1)} color={C.red} width={2.4} z={0.08} />
      </Axes>
      <DataCard position={[CARD_X, 0.5, 0]} tone="amber" title="rate = 1 / √G" rows={[
        <>{sp(C.blu, 'w1')}{` step 1: ${q(ef[0][0], 3)}`}</>, <>{sp(C.blu, 'w1')}{` step 160: ${q(ef[159][0], 3)}`}</>, <>{sp(C.red, 'w2')}{` step 1: ${q(ef[0][1], 3)}`}</>, <>{sp(C.red, 'w2')}{` step 160: ${q(ef[159][1], 3)}`}</>, 'G only grows, so the rate', 'only shrinks, never recovers']} />
    </group>
  );
}
export function AdaGradMovie() {
  return (
    <Story<AdaK> order={['hand', 'path', 'eff']} dur={{ hand: 9, path: 7, eff: 7 }}
      cap={{ hand: '1 · Divide each step by √ of the sum of past g²', path: '2 · The steep direction is tamed, the gentle one is free', eff: '3 · Each weight\'s own rate, step by step' }}
      names={{ hand: '1 by hand', path: '2 the path', eff: '3 rates shrink' }} render={(k) => <AdaScene k={k} />} />
  );
}

/* ================= RMSProp ================= */
type RmsK = 'hand' | 'path' | 'eff';
function RmsScene({ k }: { k: RmsK }) {
  const t = useSceneTime(), R0 = RUNS.rms.rec, p = RUNS.rms.path;
  if (k === 'hand') {
    const s = R0[0], sq: V2 = [Math.sqrt(s.s![0]), Math.sqrt(s.s![1])];
    return (
      <group>
        <Valley title="RMSProp, one step (lr 0.03, γ 0.9)">
          <Hops pts={[p[0], p[1]]} from={5.4} gap={1.6} color={COLOR.rms} />
          <Label position={[bx(VB, -3.3), by(VB, -0.1), 0.1]} size={0.13} color={C.vio} anchorX="left">both weights step the same size</Label>
        </Valley>
        <StepCard position={[CARD_X, 0.25, 0]} tone="violet" title="v = moving average of g²" times={[0.5, 1.4, 2.3, 3.2, 4.0, 4.8, 5.4, 6.2]} rows={[
          <>{'g = '}{sp(C.red, qv(s.g, 0))}</>,
          'v = 0.9·0 + 0.1·g²',
          <>{'  = 0.1·(16, 1600)'}</>,
          <>{'  = '}{sp(C.vio, qv(s.s!, 1))}</>,
          <>{'√v = '}{qv(sq, 2)}</>,
          <>{'step = 0.03·g/√v'}</>,
          <>{'     = '}{sp(C.vio, qv(s.step, 3))}</>,
          <>{'w = '}{sp(C.vio, qv(s.w, 3))}</>]} />
      </group>
    );
  }
  if (k === 'path') {
    const n = 80 * T(t, 0.3, 6.5);
    return (
      <group>
        <Valley title="RMSProp: equal-sized steps on both weights">
          <Trail pts={RUNS.sgd.path} k={n} color={C.slate} width={1.8} r={0.07} />
          <Trail pts={p} k={n} color={COLOR.rms} />
        </Valley>
        <DataCard position={[CARD_X, 0.8, 0]} tone="violet" title="RMSProp, lr = 0.03" rows={[<>{'loss < 0.01 at step '}{sp(C.vio, hit('rms'))}</>, <>{'step 80 loss: '}{sp(C.vio, q(RUNS.rms.loss[Math.min(80, Math.floor(n))], 3))}</>, 'every step is about lr long,', 'so it jitters near the floor']} />
        <LossPlot b={SB} curves={[{ loss: RUNS.sgd.loss, color: C.slate }, { loss: RUNS.rms.loss, color: C.vio }]} k={n} xmax={80} title="loss (log scale)" ticks={[0, 40, 80]} />
      </group>
    );
  }
  const n = 160 * T(t, 0.3, 6.5), ea = EFF('ada'), er = EFF('rms'), B = BIG([0, 160], [-3, 0]);
  const lg = (v: number) => Math.log10(v), cut = (a: V2[]) => a.slice(0, Math.floor(n)).map((e, i) => [i, lg(e[1])] as [number, number]);
  return (
    <group>
      <Axes b={B} title="steep weight's rate, log10: AdaGrad vs RMSProp" xl="step" xt={[0, 80, 160]} yt={[-3, -2, -1, 0]} ts={0.1}>
        <Poly b={B} xy={cut(ea)} color={C.amb} width={2.4} z={0.08} />
        <Poly b={B} xy={cut(er)} color={C.vio} width={2.4} z={0.08} />
      </Axes>
      <DataCard position={[CARD_X, 0.5, 0]} tone="violet" title="forgetting old gradients" rows={[
        <>{sp(C.amb, 'AdaGrad')}{` step 160: ${q(ea[159][1], 3)}`}</>, <>{sp(C.vio, 'RMSProp')}{` step 160: ${q(er[159][1], 3)}`}</>, 'a moving average lets the', 'rate climb back up when', 'the gradients get small']} />
    </group>
  );
}
export function RmsPropMovie() {
  return (
    <Story<RmsK> order={['hand', 'path', 'eff']} dur={{ hand: 8, path: 7, eff: 7 }}
      cap={{ hand: '1 · Like AdaGrad, but v is a moving average of g²', path: '2 · Steps of about lr on every weight: steady, slow here', eff: '3 · The rate can recover: old gradients fade' }}
      names={{ hand: '1 by hand', path: '2 the path', eff: '3 vs AdaGrad' }} render={(k) => <RmsScene k={k} />} />
  );
}

/* ================= Adam ================= */
type AdamK = 'hand' | 'path' | 'bias';
function AdamScene({ k }: { k: AdamK }) {
  const t = useSceneTime(), a = ADAM_W2[0];
  if (k === 'hand') {
    const raw = a.m / Math.sqrt(a.s), rawStep = SET.adam.lr * raw, w0 = W0[1];
    const good = T(t, 6.0, 7.0), bad = T(t, 8.0, 9.0);
    const x = W0[0];
    return (
      <group>
        <Valley title="Adam on the steep weight w2: one update, worked by hand">
          <Dot p={at([x, w0])} r={0.07} color="#94a3b8" z={0.08} />
          {good > 0.02 && <Arr from={[x, w0]} to={[x, lerp(w0, w0 - a.step, good)]} color={C.grn} width={3.4} />}
          {good > 0.9 && <Label position={[bx(VB, x) + 0.12, by(VB, w0 - a.step / 2) , 0.1]} size={0.13} color={C.grn} anchorX="left">{`corrected step ${q(a.step)}`}</Label>}
          {bad > 0.02 && <Arr from={[x + 1.7, w0]} to={[x + 1.7, lerp(w0, w0 - rawStep, bad)]} color={C.red} width={2.4} />}
          {bad > 0.9 && <Label position={[bx(VB, x + 1.7) + 0.12, by(VB, w0 - rawStep / 2), 0.1]} size={0.13} color={C.red} anchorX="left">{`no correction: step ${q(rawStep)}`}</Label>}
          {bad > 0.9 && <Label position={[bx(VB, x + 1.7) + 0.12, by(VB, w0 - rawStep / 2) - 0.32, 0.1]} size={0.12} color={C.red} anchorX="left">{`(4 ÷ 1.26 = ${q(raw)}, × lr 0.3)`}</Label>}
        </Valley>
        <StepCard position={[CARD_X, 0.15, 0]} tone="rose" title="Adam on w2 = 0.4, lr = 0.3" times={[0.5, 1.4, 2.4, 3.4, 4.3, 5.2, 6.0, 7.2]} rows={[
          <>{'g = 100 · 0.4 = '}{sp(C.red, q(a.g, 0))}</>,
          <>{'m = 0.9·0 + 0.1·40 = '}{sp(C.blu, q(a.m, 1))}</>,
          <>{'v = 0.999·0 + 0.001·40²'}</>,
          <>{'  = '}{sp(C.vio, q(a.s, 1))}</>,
          <>{'m̂ = 4/(1−0.9) = '}{sp(C.blu, q(a.mh, 0))}</>,
          <>{'v̂ = 1.6/(1−0.999) = '}{sp(C.vio, q(a.sh, 0))}</>,
          <>{'step = 0.3·40/√1600 = '}{sp(C.grn, q(a.step, 2))}</>,
          <>{'w2 = 0.4 − 0.3 = '}{sp(C.grn, q(a.w, 2))}</>]} />
      </group>
    );
  }
  if (k === 'path') {
    const n = 60 * T(t, 0.3, 6.5);
    return (
      <group>
        <Valley title="Adam: steps about lr long on every weight">
          <Trail pts={RUNS.sgd.path} k={n} color={C.slate} width={1.8} r={0.07} />
          <Trail pts={RUNS.adam.path} k={n} color={COLOR.adam} />
        </Valley>
        <DataCard position={[CARD_X, 0.8, 0]} tone="rose" title="steps until loss < 0.01" rows={[<>{sp(C.slate, 'SGD ')}{`  ${hit('sgd')}`}</>, <>{sp(C.red, 'Adam')}{`  ${hit('adam')}`}</>, 'm: momentum on the slope', 'v: per-weight step size']} />
        <LossPlot b={SB} curves={[{ loss: RUNS.sgd.loss, color: C.slate }, { loss: RUNS.adam.loss, color: C.red }]} k={n} xmax={60} title="loss (log scale)" ticks={[0, 30, 60]} />
      </group>
    );
  }
  const n = 12 * T(t, 0.3, 6.0), B = BIG([0, 12], [0, 7]);
  const raw = BIAS.slice(0, Math.floor(n) + 1).map((r) => [r.t, r.raw] as [number, number]), fix = BIAS.slice(0, Math.floor(n) + 1).map((r) => [r.t, r.fixed] as [number, number]);
  return (
    <group>
      <Axes b={B} title="the size of the first steps, constant gradient 2" xl="step t" yl="m / √v" xt={[1, 4, 8, 12]} yt={[0, 2, 4, 6]} ts={0.11}>
        <Seg a={[bx(B, 0), by(B, 1)]} b={[bx(B, 12), by(B, 1)]} color={C.grn} width={1.4} dashed z={0.05} />
        {raw.length > 1 && <Poly b={B} xy={raw} color={C.red} width={2.6} z={0.08} />}
        {fix.length > 1 && <Poly b={B} xy={fix} color={C.grn} width={2.6} z={0.08} />}
        <Label position={[bx(B, 11.7), by(B, 4.6), 0.1]} size={0.12} color={C.red} anchorX="right">raw: 3.2 at t = 1, 6.5 at t = 10</Label>
        <Label position={[bx(B, 11.7), by(B, 1.35), 0.1]} size={0.12} color={C.grn} anchorX="right">corrected: exactly 1</Label>
      </Axes>
      <DataCard position={[CARD_X, 0.45, 0]} tone="rose" title="constant g = 2" rows={[
        ...[1, 2, 5, 10].map((tt) => { const r = BIAS[tt - 1]; return <>{`step ${tt}: raw `}{sp(C.red, q(r.raw))}{', fixed '}{sp(C.grn, q(r.fixed))}</>; }), 'm and v start at 0, so', 'early they are too small']} />
    </group>
  );
}
export function AdamMovie() {
  return (
    <Story<AdamK> order={['hand', 'path', 'bias']} dur={{ hand: 11, path: 7, bias: 7 }}
      cap={{ hand: '1 · Adam on one weight: g, m, v, m̂, v̂, step', path: '2 · Every weight moves about lr per step', bias: '3 · Why bias correction: m and v start at zero' }}
      names={{ hand: '1 by hand', path: '2 the path', bias: '3 bias correction' }} render={(k) => <AdamScene k={k} />} />
  );
}

/* ================= AdamW vs Adam + L2 ================= */
type WK = 'hand' | 'time';
const WCOL = [C.blu, C.grn, C.red];
const WN = ['A', 'B', 'C'];
function WScene({ k }: { k: WK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 6], yr: [-5.5, -0.5] };
    const bar = (x: number, v: number, col: string, s: number) => { const top = by(B, Math.log10(v)), bot = by(B, -5.5); return <R key={`${x}${col}`} x={bx(B, x)} y={bot} w={bx(B, 0.8) - bx(B, 0)} h={(top - bot) * s} color={col} opacity={0.6} z={0.05} />; };
    return (
      <group>
        <Axes b={B} title="how much weight shrinks per step (log scale)" xl="weight A, B, C" xt={[[1.2, 'A  g 0.01'], [3.2, 'B  g 1'], [5.2, 'C  g 100']]} yt={[[-5, '1e-5'], [-4, '1e-4'], [-3, '1e-3'], [-2, '1e-2'], [-1, '0.1']]} ts={0.12}>
          {DECAY_STEP.map((d, i) => bar(0.6 + i * 2, d.l2, C.red, T(t, 3.4 + i * 0.9, 4.2 + i * 0.9)))}
          {DECAY_STEP.map((d, i) => bar(1.4 + i * 2, d.w, C.grn, T(t, 6.6, 7.6)))}
          <Label position={[bx(B, 5.9), by(B, -1.0), 0.1]} size={0.13} color={C.red} anchorX="right">Adam + L2</Label>
          <Label position={[bx(B, 5.9), by(B, -1.5), 0.1]} size={0.13} color={C.grn} anchorX="right">AdamW</Label>
        </Axes>
        <StepCard position={[CARD_X, 0.25, 0]} tone="rose" title={`decay ${DECAY.lam}, lr ${DECAY.lr}, weight 1`} times={[0.5, 1.4, 2.4, 3.4, 4.3, 5.2, 6.6, 7.4]} rows={[
          'typical |g| of A, B, C:',
          '0.01,  1,  100  (= √v̂)',
          <>{'decay pull = λθ = '}{sp(C.red, '0.1')}</>,
          <>{'L2 pull ÷ √v̂, A: 0.1/0.01 = '}{sp(C.red, '10')}</>,
          <>{'B: 0.1/1 = '}{sp(C.red, '0.1')}</>,
          <>{'C: 0.1/100 = '}{sp(C.red, '0.001')}</>,
          <>{'AdamW: pull stays '}{sp(C.grn, '0.1')}</>,
          <>{'shrink = lr·0.1 = '}{sp(C.grn, '0.001')}{' each'}</>]} />
      </group>
    );
  }
  const n = DECAY_STEPS * T(t, 0.3, 6.5), A: Bx = { x0: -4.9, y0: -1.6, w: 2.9, h: 3.2, xr: [0, DECAY_STEPS], yr: [0, 1.3] }, Bb: Bx = { ...A, x0: -1.9 };
  const cut = (a: number[]) => a.slice(0, Math.floor(n) + 1).map((v, i) => [i, v] as [number, number]);
  return (
    <group>
      <Axes b={A} title="Adam + L2" xl="step" yl="weight" xt={[0, 150]} yt={[0, 0.5, 1]} ts={0.1}>
        {DECAY_RUNS.map((d, i) => <Poly key={i} b={A} xy={cut(d.l2)} color={WCOL[i]} width={2.2} z={0.08} />)}
      </Axes>
      <Axes b={Bb} title="AdamW" xl="step" xt={[0, 150]} yt={[0, 0.5, 1]} ts={0.1}>
        {DECAY_RUNS.map((d, i) => <Poly key={i} b={Bb} xy={cut(d.adamw)} color={WCOL[i]} width={2.2 + (2 - i) * 0.8} z={0.08 - i * 0.002} />)}
        <Label position={[bx(Bb, 296), by(Bb, 0.3), 0.1]} size={0.12} color={C.slate} anchorX="right">all three on one curve</Label>
      </Axes>
      <DataCard position={[CARD_X + 0.3, 0.45, 0]} tone="rose" title={`weights after ${DECAY_STEPS} steps`} rows={[
        'start at 1.0, noise |g|:', ...DECAY_RUNS.map((d, i) => <>{sp(WCOL[i], `${WN[i]} ${String(d.sc).padEnd(5, ' ')}`)}{` L2 ${q(d.l2[DECAY_STEPS])}  W ${q(d.adamw[DECAY_STEPS])}`}</>), 'L2 decay depends on g,', 'AdamW decay is uniform']} />
    </group>
  );
}
export function AdamWMovie() {
  return (
    <Story<WK> order={['hand', 'time']} dur={{ hand: 9, time: 7.4 }}
      cap={{ hand: '1 · L2 inside Adam is divided by √v̂: uneven decay', time: '2 · 300 steps: L2 decay follows g, AdamW does not' }}
      names={{ hand: '1 by hand', time: '2 over time' }} render={(k) => <WScene k={k} />} />
  );
}
