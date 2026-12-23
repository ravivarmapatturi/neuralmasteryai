/**
 * Activation-function story movies, part 2: ReLU nets as piecewise-linear curves, GELU/SiLU gates, smooth vs kinked fits,
 * softmax temperature, gated feed-forward blocks (GLU family), and the choosing guide. Numbers come from actStoryData.ts.
 */
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { DataCard } from '../iso';
import { Label } from '../parts';
import { Pills } from './ml1Plot';
import { advance } from './ActMovies';
import { Axes, COL, Curve, Dot, f2, f3, RD, Seg, bx, by, type Bx } from './ProbKit';
import {
  BIG_NAIVE, BIG_STABLE, CHOICES, CLASSES, DATA, FFN_GATED, FFN_PLAIN, GELU_APPROX, GLU_A, GLU_INFO, GLU_KEYS, GLU_V, LOGITS, MINS, PIECE_WIDTHS, Phi,
  SIGMOID_OUT, SIGMOID_SUM, SMOOTH_KEYS, SMOOTH_W, TEMPS, act, gluOut, pieceFit, sig, slopeJump, smoothFit, soft, softmax, type ActKey, type GluKey,
} from './actStoryData';

const CAM: [number, number, number] = [0, 0, 7.9];
const CX = 4.1;
const FIT: Bx = { x0: -4.6, y0: -1.75, w: 5.6, h: 3.4, xr: [-3, 3], yr: [-2.2, 2.2] };
const FX = [-3, -2, -1, 0, 1, 2, 3], FY = [-2, -1, 0, 1, 2];
const dots = (b: Bx) => DATA.map((p, i) => <Dot key={i} p={[bx(b, p.x), by(b, p.y)]} color={COL.slate} r={0.06} />);

/* ================= 7. ReLU nets are piecewise linear ================= */
function PieceScene({ h }: { h: number }) {
  const t = useSceneTime(), F = pieceFit(h), a = ease(seg(t, 0.3, 2.0)), ks = F.kinks;
  const edges = [-3, ...ks, 3];
  return (
    <group>
      <Axes b={FIT} title={`a ReLU network with ${h} hidden units`} xl="input x" yl="output y" xt={FX} yt={FY} />
      {edges.slice(0, -1).map((e, i) => <RD key={i} b={FIT} x0={e} x1={edges[i + 1]} y0={-2.2} y1={2.2} color={i % 2 ? '#bfdbfe' : '#fde68a'} opacity={0.35} z={0.015} />)}
      {dots(FIT)}
      <Curve b={FIT} f={F.f} to={lerp(-3, 3, a)} color={COL.red} width={3.2} n={260} />
      {ks.map((k) => <Seg key={k} a={[bx(FIT, k), by(FIT, -2.2)]} b={[bx(FIT, k), by(FIT, 2.2)]} color={COL.slate} dashed width={1} />)}
      <DataCard position={[CX, 0.95, 0]} tone="rose" title={`${h} ReLU units`} rows={[`bends (kinks) inside the data: ${ks.length}`, `straight pieces: ${ks.length + 1}`, `each unit adds at most one bend`]} />
      <DataCard position={[CX, -1.2, 0]} tone="slate" title="fit" rows={[`mean squared error = ${F.mse.toFixed(4)}`, `a unit's bend sits at x = −b / w`, 'between bends the curve is a line']} />
    </group>
  );
}
export function PieceMovie() {
  const [h, setH] = useState(8);
  return (
    <Movie3D key={h} duration={2.6} once onEnd={advance(PIECE_WIDTHS, h, setH)} camera={CAM} caption={() => 'Colours = straight pieces, dashes = bends'}
      controls={<Pills label="Width" opts={PIECE_WIDTHS} value={h} set={setH} name={(v) => `${v} units`} />}>
      <PieceScene h={h} />
    </Movie3D>
  );
}

/* ================= 8. GELU and SiLU: the input times a smooth gate ================= */
const GB: Bx = { x0: -4.6, y0: -1.75, w: 5.6, h: 3.4, xr: [-4, 4], yr: [-0.6, 3] };
function GateScene({ k }: { k: 'gelu' | 'silu' }) {
  const t = useSceneTime(), A = act(k), gate = k === 'gelu' ? Phi : sig, z = lerp(-4, 4, seg(t, 0.3, 4.6)), mn = MINS[k];
  return (
    <group>
      <Axes b={GB} title={k === 'gelu' ? 'GELU(z) = z × Φ(z)' : 'SiLU(z) = z × σ(z)'} xl="input z" xt={[-4, -3, -2, -1, 0, 1, 2, 3, 4]} yt={[0, 1, 2, 3]} />
      <Curve b={GB} f={(x) => x} color="#cbd5e1" width={1.6} />
      <Curve b={GB} f={gate} color={COL.amb} width={2.2} />
      <Curve b={GB} f={A.f} color={A.color} width={3.4} n={200} />
      <Label position={[bx(GB, -3.6), by(GB, 0.2), 0.1]} size={0.1} color={COL.amb} anchorX="left">gate (0 to 1)</Label>
      <Label position={[bx(GB, -3.8), by(GB, 2.6), 0.1]} size={0.1} color="#94a3b8" anchorX="left">grey: the input z itself</Label>
      <Dot p={[bx(GB, mn.at), by(GB, mn.v)]} color={COL.ink} r={0.07} z={0.12} />
      <Label position={[bx(GB, mn.at - 0.2), by(GB, mn.v - 0.3), 0.1]} size={0.1} color={COL.ink}>{`dip ${f3(mn.v)}`}</Label>
      <Seg a={[bx(GB, z), by(GB, -0.6)]} b={[bx(GB, z), by(GB, 3)]} color="#94a3b8" dashed width={1.2} />
      <Dot p={[bx(GB, z), by(GB, gate(z))]} color={COL.amb} r={0.09} z={0.12} />
      <Dot p={[bx(GB, z), by(GB, Math.min(3, A.f(z)))]} color={A.color} r={0.1} z={0.12} />
      <DataCard position={[CX, 0.95, 0]} tone="teal" title={`probe at z = ${z.toFixed(1)}`} rows={[`gate = ${f3(gate(z))}`, `z × gate = ${f3(A.f(z))}`, `slope = ${f3(A.d(z))}`]} />
      <DataCard position={[CX, -1.2, 0]} tone="slate" title={A.name} rows={[`lowest dip: ${f3(mn.v)} at z = ${mn.at.toFixed(2)}`, 'negatives squashed, not zeroed', k === 'gelu' ? `z·σ(1.702z) within ${GELU_APPROX.toFixed(3)}` : 'close to GELU everywhere']} />
    </group>
  );
}
export function GateMovie() {
  const [k, setK] = useState<'gelu' | 'silu'>('gelu');
  return (
    <Movie3D key={k} duration={5} once onEnd={advance(['gelu', 'silu'] as const, k, setK)} camera={CAM} caption={() => 'Input × a smooth gate between 0 and 1'}
      controls={<Pills label="Activation" opts={['gelu', 'silu'] as const} value={k} set={setK} name={(v) => act(v).name} />}>
      <GateScene k={k} />
    </Movie3D>
  );
}

/* ================= 9. smooth vs kinked fits on the same curve ================= */
const SF: Bx = { x0: -4.6, y0: 0.05, w: 5.6, h: 1.6, xr: [-3, 3], yr: [-2.2, 2.2] };
const SS: Bx = { x0: -4.6, y0: -1.8, w: 5.6, h: 1.5, xr: [-3, 3], yr: [-4, 4] };
function SmoothScene({ k }: { k: ActKey }) {
  const t = useSceneTime(), F = smoothFit(k), a = ease(seg(t, 0.3, 2.0)), A = act(k), eps = 0.01, d = (x: number) => (F.f(x + eps) - F.f(x - eps)) / (2 * eps);
  return (
    <group>
      <Axes b={SF} title={`the same ${SMOOTH_W}-unit network, ${A.name} units`} xt={[]} yt={[-2, 0, 2]} />
      <Axes b={SS} title="slope of the fitted curve" xl="input x" xt={FX} yt={[-4, 0, 4]} />
      {dots(SF)}
      <Curve b={SF} f={F.f} to={lerp(-3, 3, a)} color={A.color} width={3.2} n={300} />
      <Curve b={SS} f={d} to={lerp(-3, 3, a)} color={A.color} width={2.4} n={300} />
      <DataCard position={[CX, 0.95, 0]} tone={k === 'relu' ? 'rose' : 'teal'} title={A.name} rows={[`mean squared error = ${F.mse.toFixed(4)}`, `biggest jump in slope: ${slopeJump(F.f).toFixed(2)}`, k === 'relu' ? 'the slope is a staircase' : 'the slope changes gradually']} />
      <DataCard position={[CX, -1.2, 0]} tone="slate" title="why it matters" rows={['smooth slope → smooth loss surface', 'gradients change gently between steps', 'big models train more stably']} />
    </group>
  );
}
export function SmoothMovie() {
  const [k, setK] = useState<ActKey>('relu');
  return (
    <Movie3D key={k} duration={2.6} once onEnd={advance(SMOOTH_KEYS, k, setK)} camera={CAM} caption={() => 'Same data, same width: only the activation changes'}
      controls={<Pills label="Activation" opts={SMOOTH_KEYS} value={k} set={setK} name={(v) => act(v).name} />}>
      <SmoothScene k={k} />
    </Movie3D>
  );
}

/* ================= 10. softmax temperature ================= */
const BB: Bx = { x0: -4.6, y0: -1.75, w: 5.6, h: 3.4, xr: [0.4, 4.6], yr: [0, 1] };
const BCOL = [COL.blu, COL.org, COL.grn, COL.vio];
function SoftScene({ T }: { T: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.4)), S = soft(T);
  return (
    <group>
      <Axes b={BB} title={`softmax(scores / T)  with  T = ${T}`} yl="probability" xt={[]} yt={[0, 0.25, 0.5, 0.75, 1]} />
      {S.p.map((p, i) => (
        <group key={i}>
          <RD b={BB} x0={i + 1 - 0.32} x1={i + 1 + 0.32} y0={0} y1={p * a} color={BCOL[i]} opacity={0.85} />
          <Label position={[bx(BB, i + 1), by(BB, Math.min(0.96, p * a + 0.05)), 0.1]} size={0.12} color={COL.ink}>{`${(p * 100).toFixed(1)}%`}</Label>
          <Label position={[bx(BB, i + 1), by(BB, 0) - 0.22, 0.1]} size={0.13} color={COL.ink}>{CLASSES[i]}</Label>
          <Label position={[bx(BB, i + 1), by(BB, 0) - 0.42, 0.1]} size={0.1} color={COL.slate}>{`score ${LOGITS[i]}`}</Label>
        </group>
      ))}
      <DataCard position={[CX, 1.2, 0]} tone="teal" title={`temperature ${T}`} rows={[`top class: ${(S.top * 100).toFixed(1)}%`, `entropy: ${f2(S.ent)} bits`, T < 1 ? 'sharper: winner takes nearly all' : T > 1 ? 'flatter: scores matter less' : 'plain softmax']} />
      <DataCard position={[CX, -0.95, 0]} tone="rose" title="two traps" rows={['scores 1000, 1001, 1002:', `naive e^z: ${BIG_NAIVE.map((v) => (Number.isNaN(v) ? 'NaN' : f2(v))).join(', ')}`, `minus the max: ${BIG_STABLE.map((v) => f2(v)).join(', ')}`, `sigmoids on the 4 scores sum to ${f2(SIGMOID_SUM)}`]} />
    </group>
  );
}
export function SoftMovie() {
  const [T, setT] = useState(1);
  return (
    <Movie3D key={T} duration={1.8} once onEnd={advance(TEMPS, T, setT)} camera={CAM} caption={() => 'Temperature divides the scores before the exponential'}
      controls={<Pills label="Temperature" opts={TEMPS} value={T} set={setT} name={(v) => `T = ${v}`} />}>
      <SoftScene T={T} />
    </Movie3D>
  );
}

/* ================= 11. gated feed-forward blocks ================= */
const LB: Bx = { x0: -4.6, y0: -1.75, w: 5.6, h: 3.4, xr: [-2, 2], yr: [-3, 4] };
function GluScene({ k }: { k: GluKey }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 2.4)), G = GLU_INFO[k], to = lerp(-2, 2, a);
  return (
    <group>
      <Axes b={LB} title={`${G.name}(x) = ${G.gname}(a) × v`} xl="input x" xt={[-2, -1, 0, 1, 2]} yt={[-2, 0, 2, 4]} />
      <Curve b={LB} f={GLU_A} to={to} color="#cbd5e1" width={1.4} />
      <Curve b={LB} f={(x) => G.gate(GLU_A(x))} to={to} color={COL.amb} width={2.2} />
      <Curve b={LB} f={GLU_V} to={to} color={COL.blu} width={2.2} />
      <Curve b={LB} f={(x) => gluOut(k, x)} to={to} color={G.color} width={3.6} n={200} />
      <DataCard position={[CX, 0.8, 0]} tone="green" title={`${G.name}`} rows={['grey: a = W₁x (gate input)', `amber: ${G.gname}(a), the gate`, 'blue: v = W₃x (the value)', 'thick: gate × value = output', `at x = 1: ${f2(G.gate(GLU_A(1)))} × ${f2(GLU_V(1))} = ${f2(gluOut(k, 1))}`]} />
      <DataCard position={[CX, -1.7, 0]} tone="slate" title="parameters, d = 512" rows={[`plain: 2 × d × 4d = ${FFN_PLAIN.params.toLocaleString('en-US')}`, `gated: 3 × d × ${FFN_GATED.hidden} = ${FFN_GATED.params.toLocaleString('en-US')}`, 'width cut to 8d/3 to match']} />
    </group>
  );
}
export function GluMovie() {
  const [k, setK] = useState<GluKey>('swiglu');
  return (
    <Movie3D key={k} duration={2.8} once onEnd={advance(GLU_KEYS, k, setK)} camera={CAM} caption={() => 'Two projections: one gates the other'}
      controls={<Pills label="Gate" opts={GLU_KEYS} value={k} set={setK} name={(v) => GLU_INFO[v].name} />}>
      <GluScene k={k} />
    </Movie3D>
  );
}

/* ================= 12. choosing guide ================= */
const wrap = (t: string, n = 34) => { const out: string[] = []; let cur = ''; t.split(' ').forEach((w) => { if ((cur + ' ' + w).trim().length > n) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) out.push(cur); return out; };
const CB: Bx = { x0: -4.6, y0: -1.75, w: 5.6, h: 3.4, xr: [-4, 4], yr: [-1.5, 3] };
function ChooseScene({ i }: { i: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.8)), C = CHOICES[i], to = lerp(-4, 4, a);
  const fn = (key: string) => (key === 'swiglu' ? act('silu').f : key === 'linear' ? (z: number) => z : act(key as ActKey).f);
  const nm = (key: string) => (key === 'swiglu' ? 'SwiGLU (SiLU gate)' : key === 'linear' ? 'linear (none)' : key === 'softmax' ? 'softmax' : act(key as ActKey).name);
  const isSoft = C.pick === 'softmax';
  return (
    <group>
      {isSoft ? (
        <>
          <Axes b={BB} title="the same four scores" yl="output" xt={[]} yt={[0, 0.5, 1]} />
          {CLASSES.map((c, j) => (
            <group key={c}>
              <RD b={BB} x0={j + 1 - 0.34} x1={j + 1} y0={0} y1={softmax(LOGITS)[j] * a} color={COL.grn} opacity={0.85} />
              <RD b={BB} x0={j + 1} x1={j + 1 + 0.34} y0={0} y1={SIGMOID_OUT[j] * a} color={COL.red} opacity={0.6} />
              <Label position={[bx(BB, j + 1), by(BB, 0) - 0.22, 0.1]} size={0.13} color={COL.ink}>{c}</Label>
            </group>
          ))}
          <Label position={[bx(BB, 1.2), by(BB, 0.97), 0.1]} size={0.11} color={COL.grn} anchorX="left">green: softmax (sums to 1)</Label>
          <Label position={[bx(BB, 1.2), by(BB, 0.87), 0.1]} size={0.11} color={COL.red} anchorX="left">red: sigmoids (sum to 2.9)</Label>
        </>
      ) : (
        <>
          <Axes b={CB} title={`recommended vs avoid`} xl="input z" xt={[-4, -2, 0, 2, 4]} yt={[-1, 0, 1, 2, 3]} />
          <Curve b={CB} f={fn(C.avoid)} to={to} color={COL.red} width={2.4} n={200} />
          <Curve b={CB} f={fn(C.pick)} to={to} color={COL.grn} width={3.4} n={200} />
          <Label position={[bx(CB, -3.8), by(CB, 2.75), 0.1]} size={0.11} color={COL.grn} anchorX="left">{`pick: ${nm(C.pick)}`}</Label>
          <Label position={[bx(CB, -3.8), by(CB, 2.4), 0.1]} size={0.11} color={COL.red} anchorX="left">{`avoid: ${nm(C.avoid)}`}</Label>
        </>
      )}
      <DataCard position={[CX, 0.95, 0]} tone="green" title={C.place} rows={[`use ${nm(C.pick)}`, ...wrap(C.why)]} />
      <DataCard position={[CX, -1.2, 0]} tone="slate" title="the number behind it" rows={wrap(C.fact)} />
    </group>
  );
}
export function ChooseMovie() {
  const [i, setI] = useState(0);
  return (
    <Movie3D key={i} duration={2.2} once onEnd={advance(CHOICES.map((_, j) => j), i, setI)} camera={CAM} caption={() => 'Pick by the job the layer has'}
      controls={<Pills label="Where" opts={CHOICES.map((_, j) => j)} value={i} set={setI} name={(j) => CHOICES[j].place} />}>
      <ChooseScene i={i} />
    </Movie3D>
  );
}
