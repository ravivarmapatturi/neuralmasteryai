/**
 * Loss-function story movies, part 1: what a loss is, squared error, absolute error, outliers and Huber.
 * Running example: six houses (size -> price) and a small model that is a little wrong about each. Numbers: lossStoryData.ts.
 */
import type { ReactNode } from 'react';
import {
  Area, Axes, C, CX, Curve, DataCard, Dot, Label, PB, R, Seg, Story, bx, by, ease, f2, f3, lerp, seg, sp, useSceneTime, BLANK, type Bx,
} from './LossKit';
import {
  A_BEST, AT_C0, ALL7, C0, CURVE_C, CGRID, C_BEST, CY, DELTA, GROW, HOUSES, LINE, MAE, MSE, SLOPES, hub, hubG, mseAt,
} from './lossStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const RB = PB([0, 8], [0, 7.5]);
const uy = RB.h / 7.5; // scene units per price unit
const px = (x: number) => bx(RB, x), py = (y: number) => by(RB, y);
const house = (id: string) => HOUSES.find((h) => h.id === id)!;
const sg = (v: number, d = 1) => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v).toFixed(d);

/** the six houses, the model's line and optional per-house decoration */
function RegPlot({ a = LINE.a, b = LINE.b, title, show = HOUSES.map((h) => h.id), dim, children }: { a?: number; b?: number; title: string; show?: string[]; dim?: string[]; children?: ReactNode }) {
  return (
    <Axes b={RB} title={title} xl="size (50 m² units)" yl="price (100k)" xt={[0, 1, 2, 3, 4, 5, 6, 7]} yt={[0, 2, 4, 6]}>
      <Seg a={[px(0), py(b)]} b={[px(7.6), py(b + a * 7.6)]} color={C.org} width={2.6} z={0.07} />
      {HOUSES.filter((h) => show.includes(h.id)).map((h) => (
        <group key={h.id}>
          <Dot p={[px(h.x), py(h.y)]} r={0.08} color={dim?.includes(h.id) ? '#94a3b8' : C.blu} />
          <Label position={[px(h.x) - 0.17, py(h.y) + 0.0, 0.1]} size={0.12} color={C.blu}>{h.id}</Label>
        </group>
      ))}
      {children}
    </Axes>
  );
}

/* ================= 1. what a loss is ================= */
type IntroK = 'one' | 'six' | 'tilt';
function IntroScene({ k }: { k: IntroK }) {
  const t = useSceneTime();
  if (k === 'one') {
    const h = house('C'), g = T(t, 0.8, 1.8), w = T(t, 2.2, 3.0);
    return (
      <group>
        <RegPlot title="house C: the model says 3.0, the truth is 2.4" dim={['A', 'B', 'D', 'E', 'F']}>
          <Dot p={[px(h.x), py(h.pred)]} r={0.08} color={C.org} />
          <Seg a={[px(h.x), py(h.y)]} b={[px(h.x), lerp(py(h.y), py(h.pred), g)]} color={C.red} width={4} dashed={false} z={0.09} />
          {w > 0.9 && <Label position={[px(h.x) + 0.62, (py(h.y) + py(h.pred)) / 2, 0.1]} size={0.13} color={C.red}>gap 0.6</Label>}
        </RegPlot>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title="one house, one error" rows={[
          <>{'truth       y = '}{sp(C.blu, h.y.toFixed(1))}</>,
          <>{'prediction  ŷ = '}{sp(C.org, h.pred.toFixed(1))}</>,
          g > 0.9 ? <>{'error  e = ŷ − y = '}{sp(C.red, h.e.toFixed(1))}</> : BLANK,
          w > 0.5 ? 'a loss turns e into a cost' : BLANK,
          w > 0.5 ? 'that is never negative' : BLANK]} />
      </group>
    );
  }
  if (k === 'six') {
    return (
      <group>
        <RegPlot title="six houses, six gaps">
          {HOUSES.map((h, i) => <Seg key={h.id} a={[px(h.x), py(h.y)]} b={[px(h.x), lerp(py(h.y), py(h.pred), T(t, 0.4 + i * 0.5, 1.0 + i * 0.5))]} color={C.red} width={4} z={0.09} />)}
        </RegPlot>
        <DataCard position={[CX, 0.35, 0]} tone="rose" title="errors e = ŷ − y" rows={[
          HOUSES.slice(0, 3).map((h, i) => (t > 0.9 + i * 0.5 ? `${h.id} ${sg(h.e)}` : `${h.id}  ·`)).join('   '),
          HOUSES.slice(3).map((h, i) => (t > 2.4 + i * 0.5 ? `${h.id} ${sg(h.e)}` : `${h.id}  ·`)).join('   '),
          t > 4.2 ? 'six errors, some up, some down' : BLANK,
          t > 4.2 ? 'training wants ONE number' : BLANK,
          t > 4.2 ? 'to push down: the loss' : BLANK]} />
      </group>
    );
  }
  /* tilt: the line turns, the loss follows */
  const a = lerp(0.1, A_BEST, ease(seg(t, 0.4, 3.6))) + (t > 4 ? 0 : 0), loss = mseAt(a);
  const SB: Bx = { x0: 2.3, y0: -1.75, w: 2.6, h: 1.45, xr: [0, 1.8], yr: [0, 12] };
  const wob = a;
  return (
    <group>
      <RegPlot a={wob} title="turn the line and watch the loss">
        {HOUSES.map((h) => <Seg key={h.id} a={[px(h.x), py(h.y)]} b={[px(h.x), py(LINE.b + wob * h.x)]} color={C.red} width={2.5} z={0.09} />)}
      </RegPlot>
      <DataCard position={[CX, 1.0, 0]} tone="rose" title="slope of the line" rows={[<>{'slope = '}{sp(C.org, f2(a))}</>, <>{'loss  = '}{sp(C.red, f2(loss))}</>, 'steeper or flatter: worse']} />
      <Axes b={SB} title="loss against slope" xl="slope" xt={[0, 0.9, 1.8]} yt={[0, 6, 12]} ts={0.1}>
        <Curve b={SB} f={(x) => mseAt(x)} color={C.slate} width={2.2} />
        <Dot p={[bx(SB, a), by(SB, Math.min(12, loss))]} r={0.075} color={C.red} />
      </Axes>
    </group>
  );
}
export function IntroMovie() {
  return (
    <Story<IntroK> order={['one', 'six', 'tilt']} dur={{ one: 4.2, six: 5.6, tilt: 5.0 }}
      cap={{ one: '1 · One house: the gap between prediction and truth', six: '2 · Six houses, six gaps', tilt: '3 · One number for all gaps: lowest at the best line' }}
      names={{ one: '1 one house', six: '2 six houses', tilt: '3 one number' }} render={(k) => <IntroScene k={k} />} />
  );
}

/* ================= 2. mean squared error ================= */
type MseK = 'one' | 'six' | 'mean';
function SquareAt({ h, s, label }: { h: (typeof HOUSES)[number]; s: number; label?: string }) {
  const side = Math.abs(h.e) * uy * s, x0 = px(h.x), yb = Math.min(py(h.y), py(h.pred)); // square sits to the right of the gap
  return (
    <group>
      <R x={x0} y={yb} w={side} h={side} color={C.red} opacity={0.28} z={0.05} />
      <Seg a={[x0, yb]} b={[x0 + side, yb]} color={C.red} width={1.5} z={0.08} />
      <Seg a={[x0 + side, yb]} b={[x0 + side, yb + side]} color={C.red} width={1.5} z={0.08} />
      <Seg a={[x0, yb + side]} b={[x0 + side, yb + side]} color={C.red} width={1.5} z={0.08} />
      {label && s > 0.9 && <Label position={[x0 + side + 0.05, yb + side / 2, 0.1]} size={0.12} color={C.red} anchorX="left">{label}</Label>}
    </group>
  );
}
function MseScene({ k }: { k: MseK }) {
  const t = useSceneTime();
  if (k === 'one') {
    const h = house('D'), g = T(t, 0.4, 1.2), s = T(t, 1.8, 3.2);
    return (
      <group>
        <RegPlot title="house D: the error is −0.7, now square it" dim={['A', 'B', 'C', 'E', 'F']}>
          <Seg a={[px(h.x), py(h.y)]} b={[px(h.x), lerp(py(h.y), py(h.pred), g)]} color={C.red} width={4} z={0.09} />
          <SquareAt h={h} s={s} label={s > 0.9 ? '0.49' : undefined} />
        </RegPlot>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title="squared error of D" rows={[
          <>{'error  e = '}{sp(C.red, h.e.toFixed(1))}</>,
          s > 0.2 ? <>{'draw a square, side |e| = '}{sp(C.red, '0.7')}</> : BLANK,
          s > 0.9 ? <>{'e² = −0.7 × −0.7 = '}{sp(C.red, h.sq.toFixed(2))}</> : BLANK,
          s > 0.9 ? 'the area of the square' : BLANK]} />
      </group>
    );
  }
  if (k === 'six') {
    const sums = HOUSES.reduce<number[]>((acc, h) => [...acc, (acc[acc.length - 1] ?? 0) + h.sq], []);
    return (
      <group>
        <RegPlot title="a square on every gap: big gaps make big squares">
          {HOUSES.map((h, i) => <SquareAt key={h.id} h={h} s={T(t, 0.4 + i * 0.6, 1.2 + i * 0.6)} label={h.sq.toFixed(2)} />)}
        </RegPlot>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title="areas e²" rows={[
          HOUSES.slice(0, 3).map((h, i) => (t > 1.2 + i * 0.6 ? `${h.id} ${h.sq.toFixed(2)}` : `${h.id} ·`)).join('   '),
          HOUSES.slice(3).map((h, i) => (t > 3.0 + i * 0.6 ? `${h.id} ${h.sq.toFixed(2)}` : `${h.id} ·`)).join('   '),
          t > 4.8 ? <>{'total area = '}{sp(C.red, sums[5].toFixed(2))}</> : BLANK,
          t > 4.8 ? 'a −0.7 miss costs 2× a 0.5 one' : BLANK]} />
      </group>
    );
  }
  /* mean: squares stack into one bar, divide by six */
  const st = T(t, 0.6, 3.0), mn = T(t, 3.4, 4.6), u = 0.8; // 1 unit of squared error = u scene units
  let y = -1.6;
  const cols = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#8b5cf6'];
  return (
    <group>
      <RegPlot title="stack the six squares into one bar">
        {HOUSES.map((h) => <SquareAt key={h.id} h={h} s={1} />)}
      </RegPlot>
      {HOUSES.map((h, i) => { const hh = h.sq * u * st, yy = y; y += h.sq * u; return <R key={h.id} x={1.75} y={yy} w={0.5} h={hh} color={cols[i]} opacity={0.85} z={0.05} />; })}
      <Label position={[2.0, -1.85, 0.1]} size={0.12} color={C.ink}>sum</Label>
      {mn > 0 && <R x={2.45} y={-1.6} w={0.5} h={MSE * u * mn} color={C.red} opacity={0.9} z={0.05} />}
      {mn > 0 && <Seg a={[1.7, -1.6 + MSE * u]} b={[3.0, -1.6 + MSE * u]} color={C.ink} width={1.5} dashed z={0.09} />}
      <Label position={[2.7, -1.85, 0.1]} size={0.12} color={C.red}>mean</Label>
      <DataCard position={[CX + 0.35, 1.2, 0]} tone="rose" title="mean squared error" rows={[
        '0.04+0.25+0.36+0.49',
        '+0.36+0.49 = 1.99',
        mn > 0.5 ? <>{'1.99 ÷ 6 = '}{sp(C.red, f3(MSE))}</> : BLANK,
        mn > 0.5 ? 'MSE: average square' : BLANK]} />
    </group>
  );
}
export function MseMovie() {
  return (
    <Story<MseK> order={['one', 'six', 'mean']} dur={{ one: 4.6, six: 6.4, mean: 5.6 }}
      cap={{ one: '1 · Square one error: the area of a square', six: '2 · A square on every house', mean: '3 · Add the areas, divide by six: MSE' }}
      names={{ one: '1 one square', six: '2 six squares', mean: '3 the mean' }} render={(k) => <MseScene k={k} />} />
  );
}

/* ================= 3. mean absolute error ================= */
type MaeK = 'one' | 'six' | 'grow';
function MaeScene({ k }: { k: MaeK }) {
  const t = useSceneTime();
  if (k === 'one') {
    const h = house('D'), g = T(t, 0.4, 1.4), n = T(t, 2.0, 3.2);
    return (
      <group>
        <RegPlot title="house D: the error is −0.7, now drop the sign" dim={['A', 'B', 'C', 'E', 'F']}>
          <Seg a={[px(h.x), py(h.y)]} b={[px(h.x), lerp(py(h.y), py(h.pred), g)]} color={C.red} width={4} z={0.09} />
          {n > 0.9 && <Label position={[px(h.x) - 0.15, (py(h.y) + py(h.pred)) / 2 - 0.05, 0.1]} size={0.12} color={C.red} anchorX="right">length 0.7</Label>}
        </RegPlot>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title="absolute error of D" rows={[
          <>{'error  e = '}{sp(C.red, h.e.toFixed(1))}</>,
          n > 0.2 ? 'ignore the direction,' : BLANK,
          n > 0.2 ? 'keep only the length of the gap' : BLANK,
          n > 0.9 ? <>{'|e| = |−0.7| = '}{sp(C.red, h.ab.toFixed(1))}</> : BLANK]} />
      </group>
    );
  }
  if (k === 'six') {
    return (
      <group>
        <RegPlot title="the length of every gap, then the average">
          {HOUSES.map((h, i) => <Seg key={h.id} a={[px(h.x), py(h.y)]} b={[px(h.x), lerp(py(h.y), py(h.pred), T(t, 0.4 + i * 0.5, 1.0 + i * 0.5))]} color={C.red} width={4} z={0.09} />)}
        </RegPlot>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title="mean absolute error" rows={[
          '0.2+0.5+0.6+0.7',
          '+0.6+0.7 = 3.3',
          t > 3.8 ? <>{'3.3 ÷ 6 = '}{sp(C.red, f2(MAE))}</> : BLANK,
          t > 3.8 ? 'in the same units as price' : BLANK]} />
      </group>
    );
  }
  /* grow: error 1..5, square vs absolute */
  const GB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 6], yr: [0, 25] };
  const gr = T(t, 0.4, 3.0);
  return (
    <group>
      <Axes b={GB} title="the same error under both losses" xl="size of the error e" yl="cost" xt={[1, 2, 3, 4, 5]} yt={[0, 5, 10, 15, 20, 25]}>
        {GROW.map((q, i) => (
          <group key={q.e}>
            <R x={bx(GB, q.e) - 0.3} y={GB.y0} w={0.28} h={(q.sq / 25) * GB.h * gr} color={C.red} opacity={0.8} z={0.05} />
            <R x={bx(GB, q.e) + 0.02} y={GB.y0} w={0.28} h={(q.ab / 25) * GB.h * gr} color={C.blu} opacity={0.85} z={0.05} />
            {gr > 0.9 && i >= 2 && <Label position={[bx(GB, q.e) - 0.16, by(GB, q.sq) + 0.14, 0.1]} size={0.11} color={C.red}>{String(q.sq)}</Label>}
          </group>
        ))}
      </Axes>
      <Label position={[-4.7, 1.15, 0.1]} size={0.13} color={C.red} anchorX="left">e² squared</Label>
      <Label position={[-4.7, 0.92, 0.1]} size={0.13} color={C.blu} anchorX="left">|e| absolute</Label>
      <DataCard position={[CX, 0.5, 0]} tone="rose" title="e = 1, 2, 3, 4, 5" rows={[
        <>{'squared:   '}{sp(C.red, '1  4  9  16  25')}</>,
        <>{'absolute:  '}{sp(C.blu, '1  2  3  4   5')}</>,
        gr > 0.9 ? 'doubling a miss: ×4 under MSE' : BLANK,
        gr > 0.9 ? '                ×2 under MAE' : BLANK]} />
    </group>
  );
}
export function MaeMovie() {
  return (
    <Story<MaeK> order={['one', 'six', 'grow']} dur={{ one: 4.4, six: 5.2, grow: 5.2 }}
      cap={{ one: '1 · One error: keep only its length', six: '2 · Average the lengths: MAE', grow: '3 · Squared grows fast, absolute grows in step' }}
      names={{ one: '1 one gap', six: '2 six gaps, mean', grow: '3 squared vs absolute' }} render={(k) => <MaeScene k={k} />} />
  );
}

/* ================= 4. one outlier: MSE vs MAE vs Huber, fitting a constant ================= */
const CBX: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [1, 10], yr: [0, 7] };
const cx = (v: number) => bx(CBX, v), cy = (i: number) => by(CBX, i + 1);
type OutK = 'one' | 'slide' | 'shape';
function OutScene({ k }: { k: OutK }) {
  const t = useSceneTime();
  if (k === 'one') {
    const g = T(t, 0.6, 1.8), s = T(t, 2.4, 3.6), s3 = T(t, 4.0, 5.0);
    return (
      <group>
        <Axes b={CBX} title="six prices for similar houses; one guess c = 4" xl="price (100k)" xt={[2, 4, 6, 8, 10]} grid>
          <Seg a={[cx(C0), CBX.y0]} b={[cx(C0), CBX.y0 + CBX.h]} color={C.org} width={2.6} z={0.07} />
          {CY.map((y, i) => (
            <group key={i}>
              <Seg a={[cx(y), cy(i)]} b={[lerp(cx(y), cx(C0), g), cy(i)]} color={y > 8 ? C.red : C.slate} width={y > 8 ? 4 : 3} z={0.09} />
              <Dot p={[cx(y), cy(i)]} r={0.08} color={y > 8 ? C.red : C.blu} />
            </group>
          ))}
          <Label position={[cx(9) , cy(5) + 0.26, 0.1]} size={0.12} color={C.red}>mis-keyed 9.0</Label>
        </Axes>
        <DataCard position={[CX, 0.55, 0]} tone="rose" title="c = 4: the three costs" rows={[
          <>{'errors  1 .8 .6 .4 .2 '}{sp(C.red, '−5')}</>,
          s > 0.5 ? <>{'MSE   '}{sp(C.red, '27.2')}{' ÷ 6 = '}{sp(C.red, f2(AT_C0.mse))}</> : BLANK,
          s > 0.5 ? <>{'      (the 25 is the outlier)'}</> : BLANK,
          s3 > 0.5 ? <>{'MAE    '}{sp(C.blu, '8.0')}{' ÷ 6 = '}{sp(C.blu, f2(AT_C0.mae))}</> : BLANK,
          s3 > 0.5 ? <>{'Huber  '}{sp(C.grn, '5.6')}{' ÷ 6 = '}{sp(C.grn, f2(AT_C0.hub))}</> : BLANK]} />
      </group>
    );
  }
  if (k === 'slide') {
    const LB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [2, 7], yr: [0, 12] };
    const c = lerp(2.2, 6.8, ease(seg(t, 0.4, 5.0))), i = Math.round((c - 1) / 0.05);
    const vm = CURVE_C.mse[i], va = CURVE_C.mae[i], vh = CURVE_C.hub[i];
    return (
      <group>
        <Axes b={LB} title="the cost of each guess c" xl="guess c" yl="loss" xt={[2, 3, 4, 5, 6, 7]} yt={[0, 4, 8, 12]}>
          <Curve b={LB} f={(x) => CURVE_C.mse[Math.round((x - 1) / 0.05)] ?? 0} color={C.red} />
          <Curve b={LB} f={(x) => CURVE_C.mae[Math.round((x - 1) / 0.05)] ?? 0} color={C.blu} />
          <Curve b={LB} f={(x) => CURVE_C.hub[Math.round((x - 1) / 0.05)] ?? 0} color={C.grn} />
          <Seg a={[bx(LB, c), LB.y0]} b={[bx(LB, c), LB.y0 + LB.h]} color={C.slate} width={1.2} dashed z={0.06} />
          {t > 5.4 && [['mse', C.red], ['mae', C.blu], ['hub', C.grn]].map(([key, col]) => {
            const m = C_BEST[key as 'mse' | 'mae' | 'hub'], v = CURVE_C[key as 'mse' | 'mae' | 'hub'][Math.round((m - 1) / 0.05)];
            return <Dot key={key} p={[bx(LB, m), by(LB, v)]} r={0.09} color={col} z={0.12} />;
          })}
        </Axes>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title={`guess c = ${c.toFixed(1)}`} rows={[
          <>{'MSE    '}{sp(C.red, f2(vm))}</>, <>{'MAE    '}{sp(C.blu, f2(va))}</>, <>{'Huber  '}{sp(C.grn, f2(vh))}</>,
          t > 5.4 ? <>{'lowest at c ='}</> : BLANK,
          t > 5.4 ? <>{sp(C.red, `${C_BEST.mse.toFixed(2)}`)}{' / '}{sp(C.blu, `${C_BEST.mae.toFixed(2)}`)}{' / '}{sp(C.grn, `${C_BEST.hub.toFixed(2)}`)}</> : BLANK,
          t > 5.4 ? 'mean / median / near median' : BLANK]} />
      </group>
    );
  }
  const SB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [-4, 4], yr: [0, 16] };
  const e = lerp(-3.8, 3.8, ease(seg(t, 0.4, 5.0))), dr = (v: number) => Math.min(16, v);
  return (
    <group>
      <Axes b={SB} title="cost against the size of one error" xl="error e" yl="cost" xt={[-4, -2, 0, 2, 4]} yt={[0, 4, 8, 12, 16]}>
        <Curve b={SB} f={(x) => x * x} color={C.red} />
        <Curve b={SB} f={Math.abs} color={C.blu} />
        <Curve b={SB} f={(x) => hub(x)} color={C.grn} width={3.4} />
        <Seg a={[bx(SB, e), SB.y0]} b={[bx(SB, e), SB.y0 + SB.h]} color={C.slate} width={1.2} dashed z={0.06} />
        <Dot p={[bx(SB, e), by(SB, dr(e * e))]} r={0.07} color={C.red} z={0.12} />
        <Dot p={[bx(SB, e), by(SB, Math.abs(e))]} r={0.07} color={C.blu} z={0.12} />
        <Dot p={[bx(SB, e), by(SB, hub(e))]} r={0.07} color={C.grn} z={0.12} />
        <Area b={SB} f={(x) => hub(x)} from={-DELTA} to={DELTA} color={C.grn} opacity={0.14} />
      </Axes>
      <DataCard position={[CX, 0.5, 0]} tone="rose" title={`error e = ${e.toFixed(1)}`} rows={[
        <>{'MSE   cost '}{sp(C.red, f2(e * e))}{'  push '}{sp(C.red, f2(2 * e))}</>,
        <>{'MAE   cost '}{sp(C.blu, f2(Math.abs(e)))}{'  push '}{sp(C.blu, f2(Math.sign(e)))}</>,
        <>{'Huber cost '}{sp(C.grn, f2(hub(e)))}{'  push '}{sp(C.grn, f2(hubG(e)))}</>,
        'Huber = square inside ±1,', 'a straight line outside']} />
    </group>
  );
}
export function OutlierMovie() {
  return (
    <Story<OutK> order={['one', 'slide', 'shape']} dur={{ one: 6.0, slide: 6.6, shape: 5.8 }}
      cap={{ one: '1 · One guess, three bills: the outlier dominates MSE', slide: '2 · Slide the guess: each loss has its own best value', shape: '3 · Huber: round near zero, straight far out' }}
      names={{ one: '1 one guess', slide: '2 slide the guess', shape: '3 loss shapes' }} render={(k) => <OutScene k={k} />} />
  );
}
void ALL7; void CGRID; void SLOPES;
