/**
 * Diffusion and flow matching on the Learn page's toy: points on a ring of radius 2.
 * The forward process uses the closed form; the reverse processes use the IDEAL (Bayes-optimal) noise / velocity
 * predictor for the 128 training points, computed exactly, in place of a trained network.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Label, Scatter, fp, gaussFn, rng, type Frame, type Vec3 } from '../mech';

type P = [number, number];
const NDATA = 128;
export const RING: P[] = Array.from({ length: NDATA }, (_, i) => { const a = (2 * Math.PI * (i + 0.5)) / NDATA; return [2 * Math.cos(a), 2 * Math.sin(a)]; });
export const T = 200;
export const BETAS = Array.from({ length: T }, (_, i) => 1e-4 + ((0.05 - 1e-4) * i) / (T - 1));
export const ABAR = BETAS.reduce<number[]>((acc, b, i) => { acc.push((i ? acc[i - 1] : 1) * (1 - b)); return acc; }, []);

/** posterior mean of the clean point given a noisy one, when the noisy one is a·x0 + s·noise */
function postMean(x: P, a: number, s: number): P {
  let mx = -Infinity;
  const lw = RING.map((d) => { const v = -((x[0] - a * d[0]) ** 2 + (x[1] - a * d[1]) ** 2) / (2 * s * s); if (v > mx) mx = v; return v; });
  let Z = 0, ex = 0, ey = 0;
  lw.forEach((v, i) => { const w = Math.exp(v - mx); Z += w; ex += w * RING[i][0]; ey += w * RING[i][1]; });
  return [ex / Z, ey / Z];
}
const NS = 400;
const noise0 = (() => { const g = gaussFn(rng(3)); return Array.from({ length: NS }, () => [g(), g()] as P); })();

/** DDPM ancestral sampling with the ideal ε-predictor, 200 steps. Returns snapshots every 20 steps. */
export function sampleDDPM() {
  const g = gaussFn(rng(4));
  let x = noise0.map((p) => [...p] as P);
  const snaps: P[][] = [x];
  for (let t = T - 1; t >= 0; t--) {
    const a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]);
    x = x.map((p) => {
      const m = postMean(p, a, s);
      const eps: P = [(p[0] - a * m[0]) / s, (p[1] - a * m[1]) / s];
      const c = BETAS[t] / s, k = 1 / Math.sqrt(1 - BETAS[t]), z = t > 0 ? Math.sqrt(BETAS[t]) : 0;
      return [k * (p[0] - c * eps[0]) + z * g(), k * (p[1] - c * eps[1]) + z * g()];
    });
    if (t % 20 === 0) snaps.push(x);
  }
  return snaps;
}
/** Flow matching: x_t = (1 - t) noise + t data; Euler with the ideal velocity, `steps` steps. */
export function sampleFlow(steps = 20) {
  let x = noise0.map((p) => [...p] as P);
  const snaps: P[][] = [x];
  for (let k = 0; k < steps; k++) {
    const t = k / steps, dt = 1 / steps;
    x = x.map((p) => { const m = postMean(p, t, 1 - t); return [p[0] + (dt * (m[0] - p[0])) / (1 - t), p[1] + (dt * (m[1] - p[1])) / (1 - t)]; });
    snaps.push(x);
  }
  return snaps;
}
/** fraction within 2 ± 0.25 and the min / max share per eighth of the circle */
export function ringStats(x: P[]) {
  const on = x.filter((p) => Math.abs(Math.hypot(p[0], p[1]) - 2) < 0.25).length / x.length;
  const oct = new Array(8).fill(0);
  x.forEach((p) => { oct[Math.floor(((Math.atan2(p[1], p[0]) + Math.PI) / (2 * Math.PI)) * 8) % 8]++; });
  const sh = oct.map((c) => c / x.length);
  return { on, min: Math.min(...sh), max: Math.max(...sh), shares: sh };
}
export const DDPM = sampleDDPM();
export const FLOW = sampleFlow(20);
export const FLOW2 = sampleFlow(2);
export const STATS = { noise: ringStats(noise0), ddpm: ringStats(DDPM.at(-1)!), flow: ringStats(FLOW.at(-1)!), flow2: ringStats(FLOW2.at(-1)!) };

const F: Frame = { ox: 0, oy: 0, sx: 0.55, sy: 0.55, xMin: 0, xMax: 1, yMin: 0, yMax: 1 };
const ringLine = (cx: number): Vec3[] => Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * Math.PI * 2; return [cx + 1.1 * Math.cos(a), -0.1 + 1.1 * Math.sin(a), -0.02]; });

/* ---------- 1. forward process ---------- */
function ForwardScene() {
  const t = useSceneTime();
  const g = gaussFn(rng(8));
  const eps = RING.map(() => [g(), g()] as P);
  const steps = [0, 20, 60, 199];
  return (
    <group>
      {steps.map((st, j) => {
        const cx = -3.4 + j * 2.3, a = Math.sqrt(ABAR[st]), s = Math.sqrt(1 - ABAR[st]);
        const on = seg(t, 0.3 + j * 0.6, 0.9 + j * 0.6);
        const pts = RING.map((d, i) => [a * d[0] + (st ? s : 0) * eps[i][0], a * d[1] + (st ? s : 0) * eps[i][1]] as P);
        return (
          <group key={`f${st}`} position={[cx, -0.1, 0]}>
            <Scatter f={{ ...F, sx: 0.4, sy: 0.4 }} pts={pts} colors="#2563eb" size={0.045} show={on} />
            <Label position={[0, 1.75, 0]} size={0.15} color="#334155">{`t = ${st === 0 ? 0 : st + 1}`}</Label>
            <Label position={[0, -1.75, 0]} size={0.13} color="#475569">{`√ᾱ = ${a.toFixed(2)}`}</Label>
          </group>
        );
      })}
      <Label position={[0, 2.2, 0]} size={0.15} color="#334155">x_t = √ᾱ_t·x_0 + √(1 − ᾱ_t)·ε, in one jump from the clean ring</Label>
    </group>
  );
}
export function ForwardMovie() {
  return (
    <Movie3D duration={3.2} camera={[0, 0.2, 9.6]} caption={() => 'The fixed forward process: 200 steps of small Gaussian noise (β from 1e-4 to 0.05) destroy the ring'}>
      <ForwardScene />
    </Movie3D>
  );
}

/* ---------- 2. reverse: DDPM vs flow matching ---------- */
function ReverseScene({ kind }: { kind: 'ddpm' | 'flow' | 'flow2' }) {
  const t = useSceneTime();
  const snaps = kind === 'ddpm' ? DDPM : kind === 'flow' ? FLOW : FLOW2;
  const k = Math.min(snaps.length - 1, Math.floor(seg(t, 0.4, 4.4) * snaps.length));
  const st = STATS[kind];
  const steps = kind === 'ddpm' ? 200 : kind === 'flow' ? 20 : 2;
  return (
    <group>
      <group position={[-1.6, -0.1, 0]}>
        <Line points={ringLine(0)} color="#cbd5e1" lineWidth={1.5} />
        <Scatter f={F} pts={snaps[k]} colors={kind === 'ddpm' ? '#7c3aed' : '#dc2626'} size={0.04} />
      </group>
      <Label position={[-1.6, 2.2, 0]} size={0.15} color="#334155">{`${kind === 'ddpm' ? 'DDPM' : 'flow matching'}: ${steps} network calls, step ${Math.round((k / (snaps.length - 1)) * steps)}`}</Label>
      <Bars values={st.shares} labels={['1', '2', '3', '4', '5', '6', '7', '8']} x={3.1} y={-1.7} width={0.17} gap={0.06} maxH={1.6} scaleMax={0.25} colors="#f59e0b" grow={seg(t, 4.4, 5)} fmt={() => ''} />
      {t > 4.4 && <Label position={[3.1, 1.2, 0]} size={0.14} color="#334155">{`on the ring: ${(st.on * 100).toFixed(0)}%`}</Label>}
      {t > 4.4 && <Label position={[3.1, 0.9, 0]} size={0.13} color="#475569">{`share per eighth: ${st.min.toFixed(3)}–${st.max.toFixed(3)}`}</Label>}
      <Label position={[3.1, -2.25, 0]} size={0.12} color="#475569">eighths of the circle (ideal 0.125)</Label>
    </group>
  );
}
export function ReverseMovie() {
  const [k, setK] = useState<'ddpm' | 'flow' | 'flow2'>('ddpm');
  return (
    <Movie3D key={k} duration={5.2} camera={[0, 0.2, 9.6]} caption={() => 'The same 400 noise points, carried back to the data by the ideal noise (DDPM) or velocity (flow) predictor'}
      controls={<div className="lsn-pills" role="group" aria-label="Sampler">{(['ddpm', 'flow', 'flow2'] as const).map((v) => <button key={v} type="button" aria-pressed={k === v} onClick={() => setK(v)}>{v === 'ddpm' ? 'DDPM, 200 steps' : v === 'flow' ? 'flow, 20 steps' : 'flow, 2 steps'}</button>)}</div>}>
      <ReverseScene kind={k} />
    </Movie3D>
  );
}
export { fp };
