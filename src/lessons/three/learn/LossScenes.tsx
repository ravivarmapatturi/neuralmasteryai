/**
 * Loss functions, run for real: gradient descent on one constant c under MSE / MAE / Huber / quantile,
 * cross-entropy vs squared-error gradients on a logit, and the focal-loss down-weighting curve.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Label, Plot2D, Scatter, fp, type Frame } from '../mech';

export const Y = [10, 11, 12, 13, 14, 100];
export type LossName = 'mse' | 'mae' | 'huber' | 'q90';
const sgn = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0);
/** per-point loss and derivative w.r.t. the prediction c */
export const LOSSES: Record<LossName, { label: string; color: string; l: (c: number, y: number) => number; g: (c: number, y: number) => number; lr: number }> = {
  mse: { label: 'MSE', color: '#2563eb', l: (c, y) => (c - y) ** 2, g: (c, y) => 2 * (c - y), lr: 0.05 },
  mae: { label: 'MAE', color: '#16a34a', l: (c, y) => Math.abs(c - y), g: (c, y) => sgn(c - y), lr: 1.5 },
  huber: { label: 'Huber δ=1', color: '#ea580c', l: (c, y) => { const e = Math.abs(c - y); return e <= 1 ? 0.5 * e * e : e - 0.5; }, g: (c, y) => Math.max(-1, Math.min(1, c - y)), lr: 1.5 },
  q90: { label: 'quantile 0.9', color: '#9333ea', l: (c, y) => Math.max(0.9 * (y - c), -0.1 * (y - c)), g: (c, y) => (y > c ? -0.9 : 0.1), lr: 20 },
};
const meanLoss = (k: LossName, c: number) => Y.reduce((s, y) => s + LOSSES[k].l(c, y), 0) / Y.length;
/** Gradient descent on c from c = 0, with a 1/sqrt(t) decaying step (needed for the non-smooth losses). */
export function fitConstant(k: LossName, steps = 2000) {
  let c = 0;
  const path = [c];
  for (let t = 1; t <= steps; t++) {
    const g = Y.reduce((s, y) => s + LOSSES[k].g(c, y), 0) / Y.length;
    c -= (LOSSES[k].lr / Math.sqrt(t)) * g;
    if (t % 20 === 0) path.push(c);
  }
  return { c, path };
}
export const FITS = (Object.keys(LOSSES) as LossName[]).map((k) => ({ k, ...fitConstant(k) }));
export const MEAN = Y.reduce((a, b) => a + b, 0) / Y.length;

/* ---------- 1. what each loss predicts ---------- */
const FC: Frame = { ox: -4.2, oy: -1.3, sx: 0.078, sy: 1, xMin: 0, xMax: 110, yMin: 0, yMax: 2.6 };
function ConstScene({ k }: { k: LossName }) {
  const t = useSceneTime();
  const fit = FITS.find((f) => f.k === k)!;
  const i = Math.min(fit.path.length - 1, Math.floor(seg(t, 0.8, 4.5) * fit.path.length));
  const c = fit.path[i];
  const Lmax = Math.max(...Array.from({ length: 111 }, (_, x) => meanLoss(k, x)));
  return (
    <group>
      <Plot2D f={FC} grow={seg(t, 0, 0.5)} xTicks={[0, 20, 40, 60, 80, 100]} yTicks={[]} grid={false} xLabel="the constant c" />
      <Curve f={FC} fn={(x) => (meanLoss(k, x) / Lmax) * 2.4} color={LOSSES[k].color} draw={seg(t, 0.2, 0.9)} width={3} />
      <Scatter f={FC} pts={Y.map((y) => [y, 0.05] as [number, number])} colors="#0f172a" size={0.08} />
      <Ball position={fp(FC, c, (meanLoss(k, c) / Lmax) * 2.4, 0.1)} r={0.13} color="#f59e0b" glow={0.6} />
      <Label position={[1.2, 2.15, 0]} size={0.17} color={LOSSES[k].color}>{`${LOSSES[k].label}: gradient descent lands at c = ${c.toFixed(2)}`}</Label>
      <Label position={[1.2, 1.8, 0]} size={0.14} color="#475569">{`data 10, 11, 12, 13, 14 and one outlier at 100 (mean ${MEAN.toFixed(2)})`}</Label>
      <Label position={[-4.2, 1.25, 0]} size={0.13} color="#475569" anchorX="left">curve = mean loss at each c</Label>
    </group>
  );
}
export function ConstMovie() {
  const [k, setK] = useState<LossName>('mse');
  return (
    <Movie3D key={k} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Fit one constant to six numbers: the loss decides which summary you get'}
      controls={<div className="lsn-pills" role="group" aria-label="Loss">{(Object.keys(LOSSES) as LossName[]).map((v) => <button key={v} type="button" aria-pressed={k === v} onClick={() => setK(v)}>{LOSSES[v].label}</button>)}</div>}>
      <ConstScene k={k} />
    </Movie3D>
  );
}

/* ---------- 2. CE vs squared error gradient on the logit ---------- */
const sig = (z: number) => 1 / (1 + Math.exp(-z));
/** label y = 1; derivatives w.r.t. the logit z */
export const gradCE = (z: number) => sig(z) - 1;
export const gradSE = (z: number) => 2 * (sig(z) - 1) * sig(z) * (1 - sig(z));
const FG: Frame = { ox: -4.2, oy: -0.4, sx: 0.62, sy: 1.6, xMin: -8, xMax: 4, yMin: -1.1, yMax: 0.3 };
function GradScene() {
  const t = useSceneTime();
  const zp = -6;
  return (
    <group>
      <Plot2D f={FG} grow={seg(t, 0, 0.5)} xTicks={[-8, -6, -4, -2, 0, 2, 4]} yTicks={[-1, -0.5, 0]} xLabel="logit z (true label is 1)" />
      <Curve f={FG} fn={gradCE} color="#2563eb" draw={seg(t, 0.4, 1.6)} width={4} />
      <Curve f={FG} fn={gradSE} color="#dc2626" draw={seg(t, 1.2, 2.4)} width={4} />
      <Scatter f={FG} pts={[[zp, gradCE(zp)], [zp, gradSE(zp)]]} colors={['#2563eb', '#dc2626']} show={seg(t, 2.4, 3)} size={0.11} />
      {t > 2.6 && <Label position={fp(FG, zp + 0.25, gradCE(zp) - 0.08, 0.1)} size={0.14} color="#2563eb" anchorX="left">{`cross-entropy: ${gradCE(zp).toFixed(4)}`}</Label>}
      {t > 2.6 && <Label position={fp(FG, zp + 0.25, gradSE(zp) + 0.12, 0.1)} size={0.14} color="#dc2626" anchorX="left">{`squared error: ${gradSE(zp).toFixed(4)}`}</Label>}
      <Label position={[0.4, 2.15, 0]} size={0.16} color="#334155">dLoss/dz for a sigmoid output: confidently wrong at z = −6 (p = 0.0025)</Label>
    </group>
  );
}
export function GradMovie() {
  return (
    <Movie3D duration={3.2} camera={[0, 0.2, 9.6]} caption={() => 'Blue: cross-entropy, p − y. Red: squared error, 2(p − y)·p(1 − p), which vanishes when the model is most wrong'}>
      <GradScene />
    </Movie3D>
  );
}

/* ---------- 3. focal loss ---------- */
export const focal = (pt: number, gamma: number) => -((1 - pt) ** gamma) * Math.log(pt);
const FF: Frame = { ox: -3.6, oy: -1.6, sx: 6.4, sy: 1.0, xMin: 0.02, xMax: 1, yMin: 0, yMax: 3.4 };
const GAMMAS = [0, 1, 2, 5];
const GCOL = ['#2563eb', '#16a34a', '#ea580c', '#9333ea'];
function FocalScene({ gamma }: { gamma: number }) {
  const t = useSceneTime();
  return (
    <group>
      <Plot2D f={FF} grow={seg(t, 0, 0.5)} xTicks={[0.2, 0.4, 0.6, 0.8, 1]} yTicks={[1, 2, 3]} xLabel="p_t, probability on the true class" />
      {GAMMAS.map((g, i) => <Curve key={`g${g}`} f={FF} fn={(p) => focal(p, g)} color={GCOL[i]} draw={seg(t, 0.4, 1.8)} width={g === gamma ? 5 : 1.5} from={0.03} />)}
      <Label position={[1.9, 2.0, 0]} size={0.16} color={GCOL[GAMMAS.indexOf(gamma)]}>{`γ = ${gamma}`}</Label>
      <Label position={[1.9, 1.65, 0]} size={0.14} color="#334155">{`easy (p_t = 0.9): ${focal(0.9, gamma).toFixed(4)}`}</Label>
      <Label position={[1.9, 1.35, 0]} size={0.14} color="#334155">{`hard (p_t = 0.1): ${focal(0.1, gamma).toFixed(3)}`}</Label>
      <Label position={[1.9, 1.05, 0]} size={0.14} color="#475569">{`easy weight vs plain CE: 1/${(1 / (0.1 ** gamma)).toFixed(0)}`}</Label>
    </group>
  );
}
export function FocalMovie() {
  const [g, setG] = useState(2);
  return (
    <Movie3D key={g} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Focal loss −(1 − p_t)^γ log p_t: easy examples fade, hard ones keep their weight'}
      controls={<div className="lsn-pills" role="group" aria-label="Gamma">{GAMMAS.map((v) => <button key={v} type="button" aria-pressed={g === v} onClick={() => setG(v)}>{`γ = ${v}`}</button>)}</div>}>
      <FocalScene gamma={g} />
    </Movie3D>
  );
}
