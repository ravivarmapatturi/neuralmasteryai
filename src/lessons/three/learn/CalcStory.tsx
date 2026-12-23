/**
 * Calculus & Optimization, part 1: the running example (a one-weight line fit), the derivative as a slope, the rules as
 * stacked rates (power, sum, product, chain) and backpropagation on a computation graph. Numbers: calcStoryData.ts.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, Curve, Frame, FrameClear, Pills, type Box } from './ml1Plot';
import {
  B_STAR, CH, CH_DW, chainNudge, D2L1, dL1, GRAPH, GRAPH_ALL, L1, L_STAR, PER_EX, PR, PR_K, prodGrow, SECANT, SQ_DX, SQ_SIDE, squareGrow, SUM_SLOPE, W0, W_STAR, XS, YS,
} from './calcStoryData';
import { Ball, BLUE, clipSeg, DataPanel, f2, GRN, INK, ORG, Readout, Rect, RED, SLATE, VIO, AMB, TEAL } from './CalcKit';

export const LB: Box = { x0: -0.6, y0: -1.75, w: 5.1, h: 3.7, xr: [-0.5, 2.5], yr: [0, 20] };
const wTicks = (b: Box) => [0, 1, 2].map((w) => <Label key={w} position={[at(b, w, b.yr[0])[0], b.y0 - 0.2, 0.02]} size={0.1} color={SLATE}>{String(w)}</Label>);
const lossFrame = (title = 'loss L(w) against the weight w') => (
  <FrameClear b={LB} title={title} xl="weight w">
    {wTicks(LB)}
    {[0, 10, 20].map((v) => <Label key={v} position={[LB.x0 - 0.1, at(LB, 0, v)[1], 0.02]} size={0.1} color={SLATE} anchorX="right">{String(v)}</Label>)}
  </FrameClear>
);
const pt = (w: number, v = L1(w), z = 0.08): Vec3 => at(LB, w, v, z) as Vec3;

/* ============ 0. the goal: fit one weight, the loss is a curve ============ */
function GoalScene() {
  const t = useSceneTime();
  const sweep = ease(seg(t, 0.5, 5.2)), fin = ease(seg(t, 5.6, 6.8));
  const w = lerp(lerp(-0.3, 2.45, sweep), W_STAR, fin);
  return (
    <group>
      <Readout lines={[
        ['model:  ŷ = w · x + 1.25', INK], [`weight  w = ${f2(w)}`, BLUE], [`loss  L = ${f2(L1(w))}`, RED],
        [fin > 0.95 ? `best: w = ${f2(W_STAR)}, L = ${L_STAR.toFixed(3)}` : 'sweeping w…', GRN],
      ]} p={[-4.9, 1.75, 0]} />
      <DataPanel w={w} b={B_STAR} box={{ x0: -4.5, y0: -1.75, w: 2.5, h: 1.8, xr: [0, 5], yr: [0, 7] }} title="the fitted line" />
      {lossFrame()}
      <Curve b={LB} f={L1} color={BLUE} width={3} />
      <Ball p={pt(w, L1(w), 0.12)} />
      <Line points={[pt(w, 0, 0.05), pt(w, L1(w), 0.05)]} color={ORG} lineWidth={1.2} />
      {fin > 0.95 && <Label position={[pt(W_STAR, 0)[0], LB.y0 + 0.35, 0.1]} size={0.12} color={GRN}>lowest loss</Label>}
    </group>
  );
}
export const GoalMovie = () => <Movie3D duration={7.5} once camera={[0, 0, 10.4]} caption={() => 'Each weight value is a line on the data and a point on the loss curve'}><GoalScene /></Movie3D>;

/* ============ 1. secant -> tangent ============ */
function SecantScene() {
  const t = useSceneTime();
  const h = Math.exp(lerp(Math.log(2), Math.log(0.01), ease(seg(t, 0.6, 6.5))));
  const w1 = W0 + h, s = (L1(w1) - L1(W0)) / h;
  const seg2 = clipSeg(LB, W0, L1(W0), s, 1.3);
  return (
    <group>
      {lossFrame('two points on the curve')}
      <Curve b={LB} f={L1} color={BLUE} width={3} />
      <Line points={seg2} color={GRN} lineWidth={2.6} />
      <Line points={[pt(W0, L1(W0)), pt(w1, L1(W0))]} color={SLATE} lineWidth={1.4} dashed dashSize={0.06} gapSize={0.05} />
      <Line points={[pt(w1, L1(W0)), pt(w1, L1(w1))]} color={ORG} lineWidth={1.6} />
      <Ball p={pt(W0)} c={INK} r={0.1} /><Ball p={pt(w1, L1(w1), 0.1)} c={ORG} r={0.1} />
      <Readout lines={[
        [`step to the right  h = ${h >= 0.1 ? h.toFixed(2) : h.toFixed(3)}`, ORG], [`rise  = ${f2(L1(w1) - L1(W0))}`, INK], [`slope = rise ÷ h = ${f2(s)}`, GRN],
        ['', INK], ...SECANT.map((r): [string, string] => [`h = ${r.h}  →  slope ${f2(r.slope)}`, h <= r.h + 1e-9 ? GRN : '#cbd5e1']),
        [h < 0.0125 ? `limit: ${f2(dL1(W0))}  (the tangent)` : '', VIO],
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
export const SecantMovie = () => <Movie3D duration={7.5} once camera={[0, 0, 10.4]} caption={() => 'Shrink the step h: the green line turns into the tangent'}><SecantScene /></Movie3D>;

/* ============ 2. the derivative everywhere ============ */
const TB: Box = { x0: -0.6, y0: 0.4, w: 5.1, h: 1.75, xr: [-0.5, 2.5], yr: [0, 20] };
const DB2: Box = { x0: -0.6, y0: -2.05, w: 5.1, h: 1.55, xr: [-0.5, 2.5], yr: [-25, 25] };
function SlopeCurveScene() {
  const t = useSceneTime(), w = lerp(-0.4, 2.45, ease(seg(t, 0.5, 6.5))), s = dL1(w);
  const col = s < -0.4 ? RED : s > 0.4 ? GRN : VIO;
  const tl = (half: number): Vec3[] => clipSeg(TB, w, L1(w), s, half);
  return (
    <group>
      <Frame b={TB} title="the loss L(w) and its tangent" />
      <Curve b={TB} f={L1} color={BLUE} width={2.6} />
      <Line points={tl(0.4)} color={col} lineWidth={2.6} />
      <Ball p={at(TB, w, L1(w), 0.1) as Vec3} r={0.09} />
      <FrameClear b={DB2} title="the slope L′(w) at every w" xl="weight w">
        {wTicks(DB2)}
      </FrameClear>
      <Rect x0={DB2.x0} y0={at(DB2, 0, 0)[1] - 0.006} x1={DB2.x0 + DB2.w} y1={at(DB2, 0, 0)[1] + 0.006} c="#94a3b8" o={0.7} />
      <Curve b={DB2} f={dL1} color={VIO} width={2.6} />
      <Ball p={at(DB2, w, s, 0.1) as Vec3} c={col} r={0.09} />
      <Line points={[at(TB, w, 0, 0.03) as Vec3, at(DB2, w, 25, 0.03) as Vec3]} color="#cbd5e1" lineWidth={1} dashed dashSize={0.05} gapSize={0.05} />
      <Label position={[at(DB2, 1.75, -13)[0], at(DB2, 1.75, -13)[1], 0.1]} size={0.11} color={GRN}>slope = 0: flat, the bottom</Label>
      <Readout lines={[
        [`w = ${f2(w)}`, INK], [`slope L′ = ${f2(s)}`, col],
        [s < -0.4 ? 'negative: downhill is to the right' : s > 0.4 ? 'positive: downhill is to the left' : 'zero: flat, the bottom', col],
        ['', INK], ['L′(w) = 15 · (w − 1.05)', VIO], ['a straight line, since', SLATE], ['L is a parabola', SLATE],
      ]} p={[-4.9, 1.7, 0]} />
    </group>
  );
}
export const SlopeCurveMovie = () => <Movie3D duration={7.5} once camera={[0, 0, 10.4]} caption={() => 'The slope at every point is a new curve: the derivative'}><SlopeCurveScene /></Movie3D>;

/* ============ 3. power rule: the square grows ============ */
function PowerScene({ dx }: { dx: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.5, 2.5)), r = squareGrow(dx), S = SQ_SIDE, o: [number, number] = [-0.3, -1.85], d = dx * g;
  return (
    <group>
      <Rect x0={o[0]} y0={o[1]} x1={o[0] + S} y1={o[1] + S} c={BLUE} o={0.35} />
      <Rect x0={o[0] + S} y0={o[1]} x1={o[0] + S + d} y1={o[1] + S} c={GRN} o={0.55} />
      <Rect x0={o[0]} y0={o[1] + S} x1={o[0] + S} y1={o[1] + S + d} c={GRN} o={0.55} />
      <Rect x0={o[0] + S} y0={o[1] + S} x1={o[0] + S + d} y1={o[1] + S + d} c={RED} o={0.7} />
      <Label position={[o[0] + S / 2, o[1] + S / 2, 0.05]} size={0.14} color={INK}>{`e² = ${S * S}`}</Label>
      <Label position={[o[0] + S / 2, o[1] - 0.2, 0.05]} size={0.12} color={INK}>{`side e = ${S}`}</Label>
      <Label position={[o[0] + S + dx / 2, o[1] - 0.2, 0.05]} size={0.11} color={GRN}>{`+${dx}`}</Label>
      <Readout lines={[
        [`one example: error e = ${S}, loss e² = ${S * S}`, INK], [`nudge the error by dx = ${dx}`, GRN],
        [`two strips:  2·e·dx = ${f2(r.strip)}`, GRN], [`one corner:  dx² = ${f2(r.corner)}`, RED], [`total growth = ${f2(r.total)}`, INK],
        [`growth ÷ dx = ${f2(r.rate)}`, VIO], ['as dx → 0 the corner vanishes:', SLATE], ['rate → 2·e = 4  (power rule)', VIO],
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
export function PowerMovie() {
  const [dx, setDx] = useState(SQ_DX[1]);
  return <Movie3D key={dx} duration={3.2} once camera={[0, 0, 10.4]} caption={() => 'Squaring: the new area is two strips and a tiny corner'}
    controls={<Pills label="Nudge dx" opts={SQ_DX} value={dx} set={setDx} name={(v) => `dx = ${v}`} />}><PowerScene dx={dx} /></Movie3D>;
}

/* ============ 4. sum rule: four examples stacked ============ */
const SB: Box = { x0: -4.7, y0: -1.8, w: 5.2, h: 3.6, xr: [-0.5, 2.5], yr: [0, 40] };
const EXC = [BLUE, TEAL, AMB, ORG];
function SumScene() {
  const t = useSceneTime(), drop = (i: number) => ease(seg(t, 0.8 + i * 0.9, 1.6 + i * 0.9)), mean = ease(seg(t, 5.2, 6.4));
  const sc = 3.4 / 63, top = 1.75; let acc = 0;
  const mid = (i: number) => { const h = Math.abs(PER_EX[i].slope) * sc * drop(i); const y0 = top - acc; acc += h; return { y0, h }; };
  const bars = PER_EX.map((_, i) => mid(i));
  const total = bars.reduce((s, b) => s + b.h, 0);
  return (
    <group>
      <FrameClear b={SB} title="colours: each example · black: the average" xl="weight w">{wTicks(SB)}</FrameClear>
      {PER_EX.map((p, i) => (
        <group key={i}>
          <Curve b={SB} f={p.loss} color={EXC[i]} width={1.6} />
          <Line points={[at(SB, -0.15, p.loss(W0) - p.slope * 0.15, 0.07) as Vec3, at(SB, 0.25, p.loss(W0) + p.slope * 0.25, 0.07) as Vec3]} color={EXC[i]} lineWidth={2.4} />
        </group>
      ))}
      <Curve b={SB} f={L1} color={INK} width={3} />
      <Ball p={at(SB, W0, L1(W0), 0.12) as Vec3} c={INK} r={0.08} />
      <Label position={[2.9, 2.1, 0]} size={0.115} color={INK}>slopes at w = 0, stacked</Label>
      <Line points={[[1.65, top, 0.05], [2.35, top, 0.05]]} color={SLATE} lineWidth={1.4} />
      {PER_EX.map((p, i) => {
        const b = bars[i];
        return b.h > 0.001 && (
          <group key={i}>
            <Rect x0={1.75} y0={b.y0 - b.h} x1={2.25} y1={b.y0} c={EXC[i]} o={0.85} z={0.02} />
            <Label position={[2.35, b.y0 - b.h / 2, 0.05]} size={0.115} color={EXC[i]} anchorX="left">{`x=${XS[i]}: ${f2(p.slope)}`}</Label>
          </group>
        );
      })}
      {mean > 0 && (
        <group>
          <Rect x0={1.65} y0={top - total - 0.12} x1={2.35} y1={top - total - 0.1} c={INK} o={0.6} />
          <Label position={[2.0, top - total - 0.32, 0.05]} size={0.12} color={INK}>{`sum = ${f2(SUM_SLOPE)}`}</Label>
          <Rect x0={4.0} y0={top - (total / 4) * mean} x1={4.4} y1={top} c={INK} o={0.8} />
          <Label position={[4.35, top - (total / 4) * mean - 0.3, 0.05]} size={0.115} color={INK}>{`avg ${f2(SUM_SLOPE / 4)}`}</Label>
        </group>
      )}
      <Label position={[3.0, -2.25, 0]} size={0.115} color={VIO}>slope of the sum = sum of the slopes</Label>
    </group>
  );
}
export const SumMovie = () => <Movie3D duration={7.2} once camera={[0, 0, 10.4]} caption={() => 'The loss is an average, so its slope is the average of the four slopes'}><SumScene /></Movie3D>;

/* ============ 5. product rule: a rectangle grows ============ */
function ProductScene({ k }: { k: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.5, 2.6)), r = prodGrow(k), { u, v } = PR, sc = 1.3, o: [number, number] = [-0.2, -1.95];
  const du = r.du * g * sc, dv = r.dv * g * sc, U = u * sc, V = v * sc;
  return (
    <group>
      <Rect x0={o[0]} y0={o[1]} x1={o[0] + U} y1={o[1] + V} c={BLUE} o={0.35} />
      <Rect x0={o[0] + U} y0={o[1]} x1={o[0] + U + du} y1={o[1] + V} c={GRN} o={0.6} />
      <Rect x0={o[0]} y0={o[1] + V} x1={o[0] + U} y1={o[1] + V + dv} c={AMB} o={0.6} />
      <Rect x0={o[0] + U} y0={o[1] + V} x1={o[0] + U + du} y1={o[1] + V + dv} c={RED} o={0.8} />
      <Label position={[o[0] + U / 2, o[1] + V / 2, 0.05]} size={0.13} color={INK}>{`u · v = ${u * v}`}</Label>
      <Label position={[o[0] + U / 2, o[1] - 0.2, 0.05]} size={0.115} color={INK}>{`u = ${u}`}</Label>
      <Label position={[o[0] - 0.3, o[1] + V / 2, 0.05]} size={0.115} color={INK}>{`v = ${v}`}</Label>
      <Readout lines={[
        ['u·v: a gate u times a signal v', INK], [`nudge u by ${f2(r.du)}, v by ${f2(r.dv)}`, INK],
        [`green strip   v·du = ${f2(r.strips)}`, GRN], [`amber strip   u·dv = ${f2(r.stripV)}`, '#b45309'], [`red corner    du·dv = ${f2(r.corner)}`, RED],
        [`total growth = ${f2(r.total)}`, INK], [`corner share = ${(100 * r.corner / r.total).toFixed(1)}%`, RED], ['', INK], ['rule:  (u·v)′ = v·u′ + u·v′', VIO],
      ]} p={[-4.9, 1.75, 0]} />
    </group>
  );
}
export function ProductMovie() {
  const [k, setK] = useState(PR_K[0]);
  return <Movie3D key={k} duration={3.2} once camera={[0, 0, 10.4]} caption={() => 'Product: each factor changes while the other waits, plus a vanishing corner'}
    controls={<Pills label="Nudge size" opts={PR_K} value={k} set={setK} name={(v) => (v === 1 ? 'big nudge' : v === 0.5 ? 'half' : 'tiny')} />}><ProductScene k={k} /></Movie3D>;
}

/* ============ 6. chain rule: rates stack along the pipeline ============ */
function ChainScene({ dw }: { dw: number }) {
  const t = useSceneTime(), n = chainNudge(dw), ps = [-0.4, 1.7, 3.8];
  const stage = (i: number) => ease(seg(t, 0.8 + i * 1.2, 1.8 + i * 1.2));
  const names = ['weight w', 'ŷ = w · 4', '(ŷ − 5.5)²'];
  const vals = [`w = ${f2(CH.w)}`, `ŷ = ${f2(CH.yh)}`, `loss = ${f2(CH.l)}`];
  const nud = [n.dw, n.dyh, n.exact], first = n.first;
  const rate = [`×${CH.dyhdw}`, `×${f2(CH.dldE)}`];
  return (
    <group>
      {ps.map((x, i) => (
        <group key={i}>
          <Rect x0={x - 0.7} y0={0.35} x1={x + 0.7} y1={1.55} c={[BLUE, TEAL, ORG][i]} o={0.22} />
          <Label position={[x, 1.25, 0.05]} size={0.115} color={INK}>{names[i]}</Label>
          <Label position={[x, 0.75, 0.05]} size={0.14} color={INK}>{vals[i]}</Label>
          {stage(i) > 0 && (
            <group>
              <Rect x0={x - 0.7} y0={-0.2} x1={x - 0.7 + Math.min(1.4, Math.abs(nud[i]) * 0.3 * stage(i))} y1={-0.02} c={i === 2 ? RED : GRN} o={0.8} />
              <Label position={[x - 0.7, -0.42, 0.05]} size={0.115} color={i === 2 ? RED : '#15803d'} anchorX="left">{`nudge ${nud[i] < 0 ? '−' : '+'}${Math.abs(nud[i]).toFixed(i === 2 ? 3 : 2)}`}</Label>
            </group>
          )}
        </group>
      ))}
      {[0, 1].map((i) => <Arrow key={i} from={[ps[i] + 0.75, 0.95, 0]} to={[ps[i + 1] - 0.75, 0.95, 0]} color={VIO} label={rate[i]} />)}
      <Readout lines={[
        [`example 4: x = ${CH.x}, target ${CH.y}, w = 0, b = 0`, INK], [`nudge w by ${dw}`, GRN],
        [`ŷ moves ${f2(n.dyh)}  (×${CH.dyhdw})`, '#15803d'], [`rates predict ${f2(n.first)}`, VIO], [`   (×${CH.dyhdw} then ×${f2(CH.dldE)} = ×${f2(CH.total)})`, VIO],
        [`really moves ${n.exact.toFixed(4)}`, RED], ['', INK], ['chain rule: multiply the rates', VIO],
      ]} p={[-4.9, 1.75, 0]} />
      <Label position={[1.7, -1.35, 0]} size={0.115} color={SLATE}>{`rates say ${first.toFixed(4)}, real ${n.exact.toFixed(4)}`}</Label>
    </group>
  );
}
export function ChainMovie() {
  const [dw, setDw] = useState(CH_DW[0]);
  return <Movie3D key={dw} duration={5.2} once camera={[0, 0, 10.4]} caption={() => 'Chain rule: the nudge is multiplied by each stage’s rate'}
    controls={<Pills label="Nudge to w" opts={CH_DW} value={dw} set={setDw} name={(v) => `dw = ${v}`} />}><ChainScene dw={dw} /></Movie3D>;
}

/* ============ 7. backpropagation on a computation graph ============ */
function Node({ p, name, fwd, grad, kind = 'op', fwdOn, gradOn, off = [0, -0.62] }: { p: Vec3; name: string; fwd?: string; grad?: string; kind?: 'in' | 'op'; fwdOn: number; gradOn: number; off?: [number, number] }) {
  return (
    <group position={p}>
      <Rect x0={-0.42} y0={-0.27} x1={0.42} y1={0.27} c={kind === 'in' ? BLUE : AMB} o={0.3} z={0.02} />
      <Label position={[0, 0, 0.05]} size={0.13} color={INK}>{name}</Label>
      {fwd && fwdOn > 0.5 && <Label position={[off[0], off[1], 0.05]} size={0.12} color="#1d4ed8">{fwd}</Label>}
      {grad && gradOn > 0.5 && <Label position={[off[0], off[1] - 0.27, 0.05]} size={0.12} color={RED}>{grad}</Label>}
    </group>
  );
}
function GraphScene() {
  const t = useSceneTime(), G = GRAPH;
  const fw = (i: number) => (t > 0.8 + i * 0.55 ? 1 : 0), bw = (i: number) => (t > 5.2 + i * 0.7 ? 1 : 0);
  const X = [-4.2, -2.4, -0.6, 1.2, 3.0];
  const P = { w: [X[0], 0.9, 0], x: [X[0], -0.9, 0], mul: [X[1], 0, 0], b: [X[2], 1.5, 0], add: [X[2], 0, 0], y: [X[3], 1.5, 0], sub: [X[3], 0, 0], sq: [X[4], 0, 0] } as Record<string, Vec3>;
  const edges: [string, string][] = [['w', 'mul'], ['x', 'mul'], ['mul', 'add'], ['b', 'add'], ['add', 'sub'], ['y', 'sub'], ['sub', 'sq']];
  const edgeGradOn = (to: string) => (to === 'sq' ? bw(0) : to === 'sub' ? bw(1) : to === 'add' ? bw(2) : to === 'mul' ? bw(3) : 0);
  const mathLabel = bw(4) ? 1 : 0;
  return (
    <group>
      {edges.map(([a, c]) => {
        const A = P[a], C = P[c];
        const back = edgeGradOn(c) > 0 || (a === 'b' && bw(2)) || (a === 'y' && bw(1));
        return <Line key={a + c} points={[[A[0] + 0.45, A[1], 0.02], [C[0] - 0.45, C[1], 0.02]]} color={back ? RED : '#94a3b8'} lineWidth={back ? 2.4 : 1.6} />;
      })}
      <Node p={P.w} name="w" fwd={`${f2(G.w)}`} grad={`∂ = ${f2(G.gw)}`} kind="in" fwdOn={fw(0)} gradOn={bw(4)} off={[0, -0.55]} />
      <Node p={P.x} name="x" fwd={`${G.x}`} grad={`∂ = ${f2(G.gx)}`} kind="in" fwdOn={fw(0)} gradOn={bw(4)} off={[0, -0.55]} />
      <Node p={P.mul} name="×" fwd={`p = ${f2(G.p)}`} grad={`∂ = ${f2(G.gp)}`} fwdOn={fw(1)} gradOn={bw(3)} />
      <Node p={P.b} name="b" fwd={`${f2(G.b)}`} grad={`∂ = ${f2(G.gb)}`} kind="in" fwdOn={fw(0)} gradOn={bw(2)} off={[0.75, 0]} />
      <Node p={P.add} name="+" fwd={`ŷ = ${f2(G.yh)}`} grad={`∂ = ${f2(G.gyh)}`} fwdOn={fw(2)} gradOn={bw(2)} />
      <Node p={P.y} name="y" fwd={`${G.y}`} kind="in" fwdOn={fw(0)} gradOn={0} off={[0.7, 0]} />
      <Node p={P.sub} name="−" fwd={`e = ${f2(G.e)}`} grad={`∂ = ${f2(G.ge)}`} fwdOn={fw(3)} gradOn={bw(1)} />
      <Node p={P.sq} name="e²" fwd={`ℓ = ${f2(G.l)}`} grad={`∂ = ${G.gl}`} fwdOn={fw(4)} gradOn={bw(0)} />
      {bw(0) > 0 && <Label position={[(X[3] + X[4]) / 2, 0.42, 0.05]} size={0.105} color={RED}>×2e</Label>}
      {bw(3) > 0 && <Label position={[(X[0] + X[1]) / 2, 0.5, 0.05]} size={0.105} color={RED}>×x</Label>}
      <Label position={[0, 2.1, 0]} size={0.14} color={t < 5 ? '#1d4ed8' : RED}>{t < 5 ? 'forward pass: compute the loss, left to right' : 'backward pass: pass the slope back, right to left'}</Label>
      <Label position={[0, -2.35, 0]} size={0.12} color={INK}>{mathLabel ? `each node: (slope arriving) × (its own local slope).  Average the four examples: ∂L/∂w = ${f2(GRAPH_ALL.gw)}, ∂L/∂b = ${f2(GRAPH_ALL.gb)}` : 'blue = values, red = slopes of the loss with respect to each node'}</Label>
    </group>
  );
}
export const GraphMovie = () => <Movie3D duration={9.5} once camera={[0, 0, 10.4]} caption={() => 'Backprop: one forward pass, one backward pass, a slope for every weight'}><GraphScene /></Movie3D>;
void D2L1; void YS;
