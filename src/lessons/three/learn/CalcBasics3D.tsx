/**
 * Calculus for ML from first principles, on one running example: the loss curve L(w) = (w − 3)² + 1,
 * "how wrong a model is when its weight is w". Slope from a shrinking secant, tangents, gradient descent,
 * the chain rule as two machines, convex vs bumpy. Every number on the stage is computed here.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Curve, Frame, Pills, type Box } from './ml1Plot';

export const L = (w: number) => (w - 3) ** 2 + 1;
export const dL = (w: number) => 2 * (w - 3);
const f2 = (v: number) => (Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(2));

const B: Box = { x0: -4.4, y0: -1.6, w: 6.0, h: 3.6, xr: [-1, 7], yr: [0, 17] };
const X = (w: number) => B.x0 + ((w - B.xr[0]) / (B.xr[1] - B.xr[0])) * B.w;
const Y = (v: number) => B.y0 + ((Math.max(B.yr[0], Math.min(B.yr[1], v)) - B.yr[0]) / (B.yr[1] - B.yr[0])) * B.h;
const pt = (w: number, v = L(w), z = 0.05): Vec3 => [X(w), Y(v), z];
const C = { curve: '#2563eb', ball: '#ea580c', tan: '#7c3aed', sec: '#16a34a', ink: '#0f172a' };

function Ball({ w, color = C.ball }: { w: number; color?: string }) {
  return <mesh position={pt(w, L(w), 0.12)}><sphereGeometry args={[0.12, 20, 16]} /><meshStandardMaterial color={color} /></mesh>;
}
function Base({ title }: { title: string }) {
  return (
    <group>
      <Frame b={B} title={title} />
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.42, 0.02]} size={0.13} color="#475569">weight w</Label>
      <Label position={[B.x0 - 0.5, B.y0 + B.h / 2, 0.02]} size={0.13} color="#475569" anchorX="right">loss L(w)</Label>
      <Curve b={B} f={L} color={C.curve} width={3} />
      {[0, 1, 2, 3, 4, 5, 6].map((w) => <Label key={`x${w}`} position={[X(w), B.y0 - 0.14, 0.02]} size={0.11} color="#64748b">{String(w)}</Label>)}
      {[0, 5, 10, 15].map((v) => <Label key={`y${v}`} position={[B.x0 - 0.12, Y(v), 0.02]} size={0.11} color="#64748b" anchorX="right">{String(v)}</Label>)}
    </group>
  );
}
/** a straight line through (w0, L(w0)) with slope s, drawn over a short span */
function SlopeLine({ w0, s, span = 1.6, color }: { w0: number; s: number; span?: number; color: string }) {
  return <Line points={[pt(w0 - span, L(w0) - s * span, 0.06), pt(w0 + span, L(w0) + s * span, 0.06)]} color={color} lineWidth={2.4} />;
}

/* 1. the goal: the lowest point of the loss */
function GoalScene() {
  const t = useSceneTime();
  const w = lerp(0, 3, ease(seg(t, 0.8, 3.2)));
  return (
    <group position={[0, 0, 0]}>
      <Base title="L(w) = (w − 3)² + 1" />
      <Ball w={w} />
      <Label position={[X(3) + 1.3, Y(1) + 0.35, 0.1]} size={0.14} color="#15803d">lowest point: w = 3, L = 1</Label>
      <DataCard position={[3.7, 0.8, 0]} title="the model right now" tone="amber" rows={[`weight w = ${f2(w)}`, `loss L(w) = ${f2(L(w))}`, 'goal: make L as small', 'as possible']} />
    </group>
  );
}

/* 2. slope = rise / run between two points; shrink the gap → the tangent */
function SecantScene() {
  const t = useSceneTime();
  const w0 = 0;
  const h = lerp(2.5, 0.01, ease(seg(t, 0.6, 3.6)));
  const s = (L(w0 + h) - L(w0)) / h;
  return (
    <group>
      <Base title="How steep is the curve at w = 0?" />
      <SlopeLine w0={w0} s={s} span={Math.max(h, 0.6) + 0.4} color={C.sec} />
      <Line points={[pt(w0, L(w0), 0.07), pt(w0 + h, L(w0), 0.07), pt(w0 + h, L(w0 + h), 0.07)]} color="#64748b" lineWidth={1.4} dashed dashSize={0.07} gapSize={0.05} />
      <Ball w={w0} />
      <mesh position={pt(w0 + h, L(w0 + h), 0.12)}><sphereGeometry args={[0.09, 16, 12]} /><meshStandardMaterial color={C.sec} /></mesh>
      <DataCard position={[3.7, 0.7, 0]} title="slope = rise ÷ run" tone="green"
        rows={[`run h = ${h.toFixed(2)}`, `rise = L(${f2(w0 + h)}) − L(0) = ${(L(w0 + h) - L(w0)).toFixed(2)}`, `slope = ${s.toFixed(2)}`, h < 0.05 ? 'h → 0: the derivative = −6' : 'shrinking the gap…']} />
    </group>
  );
}

/* 3. the derivative everywhere: tangent lines at several weights */
const TAN_W = [0, 1.5, 3, 4.5, 6];
function TangentScene() {
  const t = useSceneTime();
  const k = Math.min(TAN_W.length, Math.floor(seg(t, 0.4, 3.4) * TAN_W.length + 0.999));
  return (
    <group>
      <Base title="L′(w) = 2(w − 3): the slope at every w" />
      {TAN_W.slice(0, k).map((w) => (
        <group key={w}>
          <SlopeLine w0={w} s={dL(w)} span={0.7} color={C.tan} />
          <mesh position={pt(w, L(w), 0.1)}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color={C.tan} /></mesh>
          <Label position={[X(w) + (w === 3 ? 0 : w < 3 ? -0.35 : 0.35), Y(L(w)) + (w === 3 ? 0.32 : 0.2), 0.1]} size={0.13} color={C.tan}>{`slope ${f2(dL(w))}`}</Label>
        </group>
      ))}
      <DataCard position={[3.7, 0.7, 0]} title="read the sign" tone="violet" rows={['negative: downhill is to the right', 'zero: at the bottom', 'positive: downhill is to the left', 'so: step against the slope']} />
    </group>
  );
}

/* 4. gradient descent: w ← w − α·L′(w) */
export const LRS = [0.1, 0.4, 1.05] as const;
export function gdPath(lr: number, steps = 12, w0 = 0) { const out = [w0]; for (let i = 0; i < steps; i++) out.push(out[i] - lr * dL(out[i])); return out; }
function GDScene({ lr }: { lr: number }) {
  const t = useSceneTime();
  const path = gdPath(lr);
  const k = Math.min(path.length - 1, Math.floor(seg(t, 0.4, 5.4) * (path.length - 1)));
  const w = path[k];
  const vis = path.slice(0, k + 1).filter((v) => v > -1 && v < 7);
  return (
    <group>
      <Base title={`gradient descent, learning rate α = ${lr}`} />
      {vis.map((v, i) => <mesh key={i} position={pt(v, L(v), 0.08)}><sphereGeometry args={[0.05, 10, 8]} /><meshStandardMaterial color="#94a3b8" /></mesh>)}
      {vis.length > 1 && <Line points={vis.map((v) => pt(v, L(v), 0.07))} color="#94a3b8" lineWidth={1.2} />}
      {w > -1 && w < 7 && <Ball w={w} />}
      <DataCard position={[3.7, 0.7, 0]} title={`step ${k}`} tone={Math.abs(w - 3) < 0.05 ? 'green' : Math.abs(w - 3) > 3 ? 'rose' : 'amber'}
        rows={[`w = ${w.toFixed(2)}`, `slope L′(w) = ${dL(w).toFixed(2)}`, `next w = w − ${lr} × slope`, `loss = ${L(w).toFixed(2)}`, Math.abs(w - 3) > 3 ? 'too big a step: it flies off' : Math.abs(w - 3) < 0.05 ? 'arrived at the bottom' : ' ']} />
    </group>
  );
}

/* 5. chain rule: two machines in a row; slopes multiply */
function Machine({ at, label, sub, on }: { at: Vec3; label: string; sub: string; on: boolean }) {
  return (
    <group position={at}>
      <mesh><boxGeometry args={[1.5, 0.9, 0.3]} /><meshStandardMaterial color={on ? '#ede9fe' : '#f1f5f9'} /></mesh>
      <Label position={[0, 0.12, 0.2]} size={0.18} color={C.tan}>{label}</Label>
      <Label position={[0, -0.18, 0.2]} size={0.12} color="#475569">{sub}</Label>
    </group>
  );
}
function ChainScene() {
  const t = useSceneTime();
  const a = seg(t, 0.4, 1.4) > 0, b = seg(t, 1.6, 2.6) > 0, c = seg(t, 2.8, 3.8) > 0, d = seg(t, 4.0, 5.0) > 0;
  const x = 1, u = 2 * x + 1, y = u * u;
  return (
    <group position={[0, 0.4, 0]}>
      <Label position={[-4.6, 0.6, 0]} size={0.2} color={C.ink}>x = 1</Label>
      <Line points={[[-4.1, 0.6, 0], [-3.55, 0.6, 0]]} color="#94a3b8" lineWidth={2} />
      <Machine at={[-2.7, 0.6, 0]} label="u = 2x + 1" sub="machine 1" on={a} />
      <Line points={[[-1.9, 0.6, 0], [-1.05, 0.6, 0]]} color="#94a3b8" lineWidth={2} />
      {a && <Label position={[-1.45, 0.9, 0]} size={0.17} color={C.ink}>{`u = ${u}`}</Label>}
      <Machine at={[-0.2, 0.6, 0]} label="y = u²" sub="machine 2" on={b} />
      <Line points={[[0.6, 0.6, 0], [1.2, 0.6, 0]]} color="#94a3b8" lineWidth={2} />
      {b && <Label position={[1.75, 0.6, 0]} size={0.2} color={C.ink}>{`y = ${y}`}</Label>}
      {c && <Label position={[-2.7, -0.2, 0]} size={0.15} color={C.sec}>slope of machine 1 = 2</Label>}
      {c && <Label position={[-0.2, -0.2, 0]} size={0.15} color={C.sec}>{`slope of machine 2 = 2u = ${2 * u}`}</Label>}
      {d && <Label position={[-1.4, -0.75, 0]} size={0.18} color={C.tan}>{`dy/dx = 2 × ${2 * u} = ${2 * 2 * u}: slopes multiply`}</Label>}
      {d && <Label position={[-1.4, -1.2, 0]} size={0.14} color="#475569">{`check: x = 1.01 → y = ${((2 * 1.01 + 1) ** 2).toFixed(4)}, up by ${(((2 * 1.01 + 1) ** 2 - y) / 0.01).toFixed(2)} per unit`}</Label>}
      <DataCard position={[3.8, 0.4, 0]} title="the chain rule" tone="violet" rows={['dy/dx = (dy/du) × (du/dx)', 'a network is many machines', 'in a row: backpropagation', 'multiplies their slopes,', 'from the loss backwards']} />
    </group>
  );
}

/* 6. convex vs bumpy */
const bumpy = (w: number) => 0.35 * (w - 3) ** 2 + 2.2 * Math.cos(2.4 * w) + 4;
const dBumpy = (w: number) => 0.7 * (w - 3) - 5.28 * Math.sin(2.4 * w);
function walk(f: (w: number) => number, d: (w: number) => number, w0: number) { let w = w0; for (let i = 0; i < 200; i++) w -= 0.05 * d(w); return { w, v: f(w) }; }
export const BUMPY_RUNS = [0.2, 3.3, 5.6].map((w0) => ({ w0, ...walk(bumpy, dBumpy, w0) }));
function ConvexScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.6, 3.0));
  const R: Box = { ...B, x0: -4.6, w: 6.0, yr: [0, 12] };
  const ry = (v: number) => R.y0 + ((v - R.yr[0]) / (R.yr[1] - R.yr[0])) * R.h;
  const rx = (w: number) => R.x0 + ((w - R.xr[0]) / (R.xr[1] - R.xr[0])) * R.w;
  const cols = ['#ea580c', '#16a34a', '#7c3aed'];
  return (
    <group>
      <Frame b={R} title="a bumpy (non-convex) loss" xl="weight w" yl="loss" />
      <Curve b={R} f={bumpy} color={C.curve} width={3} />
      {BUMPY_RUNS.map((r, i) => {
        const w = lerp(r.w0, r.w, a);
        return (
          <group key={i}>
            <mesh position={[rx(w), ry(bumpy(w)) + 0.12, 0.12]}><sphereGeometry args={[0.11, 16, 12]} /><meshStandardMaterial color={cols[i]} /></mesh>
            {a > 0.98 && <Label position={[rx(r.w), ry(r.v) - 0.3, 0.12]} size={0.12} color={cols[i]}>{`loss ${r.v.toFixed(2)}`}</Label>}
          </group>
        );
      })}
      <DataCard position={[3.7, 0.7, 0]} title="three starts, three answers" tone="amber"
        rows={BUMPY_RUNS.map((r) => `start ${r.w0} → loss ${r.v.toFixed(2)}${r.v < 2.1 ? ' (the lowest)' : ' (stuck)'}`).concat(['convex bowl: every start', 'reaches the same bottom'])} />
    </group>
  );
}

/* 8. Newton vs gradient descent on f(x) = e^x − 2x (minimum at x = ln 2) */
const fN = (x: number) => Math.exp(x) - 2 * x, dfN = (x: number) => Math.exp(x) - 2;
export const NEWTON_X = (() => { const o = [2]; for (let i = 0; i < 6; i++) o.push(o[i] - dfN(o[i]) / Math.exp(o[i])); return o; })();
export const GD_X = (() => { const o = [2]; for (let i = 0; i < 6; i++) o.push(o[i] - 0.25 * dfN(o[i])); return o; })();
function NewtonScene() {
  const t = useSceneTime();
  const k = Math.min(5, Math.floor(seg(t, 0.4, 5.4) * 5.999));
  const NB: Box = { x0: -4.4, y0: -1.6, w: 6.0, h: 3.6, xr: [-0.5, 2.2], yr: [0, 6] };
  const nx = (x: number) => NB.x0 + ((x - NB.xr[0]) / (NB.xr[1] - NB.xr[0])) * NB.w;
  const ny = (v: number) => NB.y0 + ((v - NB.yr[0]) / (NB.yr[1] - NB.yr[0])) * NB.h;
  const star = Math.log(2);
  const err = (x: number) => Math.abs(x - star);
  const ex = (v: number) => (v < 1e-6 ? '< 0.000001' : v.toFixed(6));
  return (
    <group>
      <Frame b={NB} title="f(x) = eˣ − 2x, lowest at x = ln 2 ≈ 0.693" />
      <Curve b={NB} f={fN} color={C.curve} width={3} />
      {[0, 0.5, 1, 1.5, 2].map((x) => <Label key={x} position={[nx(x), NB.y0 - 0.14, 0.02]} size={0.11} color="#64748b">{String(x)}</Label>)}
      <Line points={[[nx(star), NB.y0, 0.03], [nx(star), NB.y0 + NB.h, 0.03]]} color="#15803d" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
      <mesh position={[nx(NEWTON_X[k]), ny(fN(NEWTON_X[k])) + 0.13, 0.12]}><sphereGeometry args={[0.12, 18, 14]} /><meshStandardMaterial color={C.tan} /></mesh>
      <mesh position={[nx(GD_X[k]), ny(fN(GD_X[k])) + 0.13, 0.14]}><sphereGeometry args={[0.1, 18, 14]} /><meshStandardMaterial color={C.ball} /></mesh>
      <DataCard position={[3.8, 0.6, 0]} title={`after step ${k}: distance to the bottom`} tone="violet"
        rows={[`Newton (purple): ${ex(err(NEWTON_X[k]))}`, `gradient descent (orange): ${ex(err(GD_X[k]))}`, 'Newton: correct digits', 'roughly double each step']} />
    </group>
  );
}

const movie = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap} controls={controls}>{node}</Movie3D>
);
export const GoalMovie = () => movie(<GoalScene />, 3.6, 'Training = moving the weight until the loss is as small as possible');
export const SecantMovie = () => movie(<SecantScene />, 4, 'Slope between two points; bring them together and you get the slope at one point');
export const TangentMovie = () => movie(<TangentScene />, 3.8, 'The derivative gives the slope at every point');
export function GD1Movie() {
  const [lr, setLr] = useState<number>(0.1);
  return movie(<GDScene lr={lr} />, 6, 'Each step: look at the slope, step the other way', <Pills label="Learning rate α" opts={LRS} value={lr as (typeof LRS)[number]} set={setLr} name={(v) => `${v}`} />, lr);
}
export const ChainMovie = () => movie(<ChainScene />, 5.4, 'Two machines in a row: their slopes multiply');
export const NewtonMovie = () => movie(<NewtonScene />, 6, 'Both start at x = 2; Newton also uses the curvature and closes in much faster');
export const ConvexMovie = () => movie(<ConvexScene />, 3.4, 'On a bumpy loss, where you start decides where you end');
