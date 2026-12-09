/**
 * Continual learning in a 2-parameter world, run with real gradient descent. Task A and task B are quadratic losses
 * with different centres and curvatures. Train A, then B: naive, EWC (Fisher = A's curvature), replay, joint.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Label, Plot2D, fp, type Frame, type Vec3 } from '../mech';

type P = [number, number];
/** Task A cares a lot about θ1 (curvature 4) and little about θ2 (0.05); task B the reverse-ish. */
export const TA = { c: [1, 1] as P, h: [4, 0.05] as P }, TB = { c: [-0.6, -1.2] as P, h: [0.4, 3] as P };
const loss = (t: typeof TA, p: P) => 0.5 * (t.h[0] * (p[0] - t.c[0]) ** 2 + t.h[1] * (p[1] - t.c[1]) ** 2);
const grad = (t: typeof TA, p: P): P => [t.h[0] * (p[0] - t.c[0]), t.h[1] * (p[1] - t.c[1])];
export const LA = (p: P) => loss(TA, p), LB = (p: P) => loss(TB, p);
export type Method = 'naive' | 'ewc' | 'replay' | 'joint';
export const METHODS: Method[] = ['naive', 'ewc', 'replay', 'joint'];
export const MCOL: Record<Method, string> = { naive: '#dc2626', ewc: '#2563eb', replay: '#16a34a', joint: '#7c3aed' };
export const MLABEL: Record<Method, string> = { naive: 'naive', ewc: 'EWC', replay: 'replay', joint: 'joint' };
/** Phase 1: 300 steps on A from (-1.5, 2). Phase 2: 300 steps on B with the method's extra term. lr 0.1. */
export function runCL(m: Method, lam = 1, replayW = 0.25) {
  let p: P = [-1.5, 2];
  const path: P[] = [p];
  for (let t = 0; t < 300; t++) { const g = m === 'joint' ? [grad(TA, p)[0] + grad(TB, p)[0], grad(TA, p)[1] + grad(TB, p)[1]] : grad(TA, p); p = [p[0] - 0.1 * g[0], p[1] - 0.1 * g[1]]; path.push(p); }
  const afterA = p, star = p;
  for (let t = 0; t < 300; t++) {
    let g = grad(TB, p);
    if (m === 'ewc') g = [g[0] + lam * TA.h[0] * (p[0] - star[0]), g[1] + lam * TA.h[1] * (p[1] - star[1])];
    if (m === 'replay') { const ga = grad(TA, p); g = [g[0] + replayW * ga[0], g[1] + replayW * ga[1]]; }
    if (m === 'joint') { const ga = grad(TA, p); g = [g[0] + ga[0], g[1] + ga[1]]; }
    p = [p[0] - 0.1 * g[0], p[1] - 0.1 * g[1]];
    path.push(p);
  }
  return { path, afterA, end: p, la: LA(p), lb: LB(p), laBefore: LA(afterA) };
}
export const CL = Object.fromEntries(METHODS.map((m) => [m, runCL(m)])) as Record<Method, ReturnType<typeof runCL>>;

const F: Frame = { ox: -2.0, oy: -2.2, sx: 1.0, sy: 1.05, xMin: -2, xMax: 2, yMin: -2, yMax: 2.4 };
const ellipse = (t: typeof TA, level: number): Vec3[] => Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * Math.PI * 2; return fp(F, Math.max(-2.2, Math.min(2.2, t.c[0] + Math.sqrt((2 * level) / t.h[0]) * Math.cos(a))), Math.max(-2.2, Math.min(2.6, t.c[1] + Math.sqrt((2 * level) / t.h[1]) * Math.sin(a))), -0.02); });
function PathScene({ m }: { m: Method }) {
  const t = useSceneTime();
  const r = CL[m];
  const n = Math.max(2, Math.floor(seg(t, 0.4, 5) * r.path.length));
  const pts = r.path.slice(0, n).map((p) => fp(F, p[0], p[1], 0.03));
  const phase2 = n > 301;
  return (
    <group>
      <Plot2D f={F} grow={seg(t, 0, 0.4)} xTicks={[-1, 0, 1, 2]} yTicks={[-1, 0, 1, 2]} grid={false} xLabel="θ₁" yLabel="θ₂" />
      {[0.05, 0.3].map((lv) => <Line key={`a${lv}`} points={ellipse(TA, lv)} color="#f59e0b" lineWidth={1.4} />)}
      {[0.05, 0.3].map((lv) => <Line key={`b${lv}`} points={ellipse(TB, lv)} color="#0891b2" lineWidth={1.4} />)}
      <Line points={pts} color={MCOL[m]} lineWidth={2.6} />
      <mesh position={pts[pts.length - 1]}><sphereGeometry args={[0.1, 16, 16]} /><meshStandardMaterial color={MCOL[m]} /></mesh>
      <Label position={fp(F, TA.c[0] + 0.15, TA.c[1] + 0.2, 0.05)} size={0.14} color="#b45309" anchorX="left">task A</Label>
      <Label position={fp(F, TB.c[0] - 0.15, TB.c[1] - 0.3, 0.05)} size={0.14} color="#0e7490" anchorX="right">task B</Label>
      <Label position={[2.6, 2.1, 0]} size={0.15} color="#334155" anchorX="left">{phase2 ? (m === 'joint' ? 'joint: both losses all along' : 'phase 2: training on B') : 'phase 1: training on A'}</Label>
      {t > 5 && <Label position={[2.6, 1.7, 0]} size={0.14} color={MCOL[m]} anchorX="left">{`task A loss: ${r.laBefore.toFixed(3)} → ${r.la.toFixed(3)}`}</Label>}
      {t > 5 && <Label position={[2.6, 1.4, 0]} size={0.14} color={MCOL[m]} anchorX="left">{`task B loss: ${r.lb.toFixed(3)}`}</Label>}
    </group>
  );
}
export function PathMovie() {
  const [m, setM] = useState<Method>('naive');
  return (
    <Movie3D key={m} duration={5.5} camera={[0, 0.2, 9.6]} caption={() => 'Two parameters, two tasks: orange ellipses are task A\'s loss contours, teal are task B\'s'}
      controls={<div className="lsn-pills" role="group" aria-label="Method">{METHODS.map((v) => <button key={v} type="button" aria-pressed={m === v} onClick={() => setM(v)}>{MLABEL[v]}</button>)}</div>}>
      <PathScene m={m} />
    </Movie3D>
  );
}

function ScoreScene() {
  const t = useSceneTime();
  return (
    <group>
      <Bars values={METHODS.map((m) => CL[m].la)} labels={METHODS.map((m) => MLABEL[m])} x={-2.3} y={-1.6} width={0.6} gap={0.35} maxH={3} scaleMax={Math.max(...METHODS.map((m) => Math.max(CL[m].la, CL[m].lb)))} colors={METHODS.map((m) => MCOL[m])} grow={seg(t, 0.2, 1.4)} fmt={(v) => v.toFixed(3)} />
      <Bars values={METHODS.map((m) => CL[m].lb)} labels={METHODS.map((m) => MLABEL[m])} x={2.3} y={-1.6} width={0.6} gap={0.35} maxH={3} scaleMax={Math.max(...METHODS.map((m) => Math.max(CL[m].la, CL[m].lb)))} colors={METHODS.map((m) => MCOL[m])} grow={seg(t, 0.6, 1.8)} fmt={(v) => v.toFixed(3)} />
      <Label position={[-2.3, 2.0, 0]} size={0.16} color="#b45309">task A loss at the end (forgetting)</Label>
      <Label position={[2.3, 2.0, 0]} size={0.16} color="#0e7490">task B loss at the end (learning)</Label>
    </group>
  );
}
export function ScoreMovie() {
  return (
    <Movie3D duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Stability vs plasticity: lower is better on both sides'}>
      <ScoreScene />
    </Movie3D>
  );
}
