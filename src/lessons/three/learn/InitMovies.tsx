/**
 * Initialization story movies: symmetry, the variance of a sum of n products, and activation size through 50 layers.
 * Every scene that is watched in order starts with the arithmetic done by hand on one example. Numbers: initRegStoryData.ts.
 */
import type { ReactNode } from 'react';
import { Axes, C, CX, Dot, Label, Poly, R, RD, Seg, bx, by, ease, f2, f3, lerp, seg, sp, useSceneTime, type Bx } from './LossKit';
import { CycleMovie, StepCard } from './HandKit';
import {
  HIST_HI, HIST_LO, HIST_N, INITS, INIT_COL, INIT_NAME, SUMV, WIDTH, factor, getReluHalf, getSpread, getSums, getSym, histogram, SYM_HAND, SYM_X, type Init,
} from './initRegStoryData';
import { DataCard } from './LossKit';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const CAM: [number, number, number] = [0, 0, 7.9];
const sci = (v: number) => (v >= 0.01 && v < 1000 ? v.toPrecision(3) : v.toExponential(1));
export const rows = (...r: (ReactNode | false)[]) => r.map((x) => x || ' ');

/* ================= 1. symmetry ================= */
type SymK = 'hand' | 'train';
function SymHand() {
  const t = useSceneTime(), a = T(t, 0.3, 1.0);
  const X = [[-3.6, 0.7], [-3.6, -0.7]], H = [[-1.9, 0.9], [-1.9, -0.9]], O: [number, number] = [-0.2, 0];
  const h = SYM_HAND, g = T(t, 4.0, 5.2);
  const edge = (p: [number, number], q: [number, number], col: string, w = 2.4) => <Seg a={p} b={[lerp(p[0], q[0], a), lerp(p[1], q[1], a)]} color={col} width={w} />;
  return (
    <group>
      <Label position={[-1.9, 1.75, 0]} size={0.14} color="#334155">two hidden units, every weight 0.5</Label>
      {X.map((p, i) => <group key={i}>{H.map((q, j) => <group key={j}>{edge(p as [number, number], q as [number, number], C.blu)}</group>)}<Dot p={p as [number, number]} r={0.12} color={C.ink} /><Label position={[p[0] - 0.55, p[1], 0.1]} size={0.15} color={C.ink}>{`x${i + 1} = ${SYM_X[i]}`}</Label></group>)}
      {H.map((q, j) => <group key={j}>{edge(q as [number, number], O, C.org)}<Dot p={q as [number, number]} r={0.2} color={t > 1.4 ? C.grn : '#cbd5e1'} />{t > 1.4 && <Label position={[q[0] + 0.1, q[1] + (j === 0 ? 0.36 : -0.36), 0.1]} size={0.13} color={C.grn}>{`h${j + 1} = ${f2(h.h)}`}</Label>}</group>)}
      <Dot p={O} r={0.2} color={t > 2.6 ? C.red : '#cbd5e1'} />
      {t > 2.6 && <Label position={[O[0] + 0.5, O[1] + 0.3, 0.1]} size={0.14} color={C.red}>{`ŷ = ${f2(h.yhat)}`}</Label>}
      {g > 0.05 && <Seg a={[-1.1, 0.95]} b={[-1.1, -0.95]} color={C.vio} width={3} dashed />}
      {g > 0.5 && <Label position={[-0.95, -1.05, 0.1]} size={0.13} color={C.vio} anchorX="left">same push on both</Label>}
      <StepCard position={[3.9, 0.25, 0]} tone="rose" title="one update, all weights equal" times={[0.4, 1.6, 2.8, 4.0, 5.2, 6.4]} rows={rows(
        <>x = (1, 2), target 2, step 0.1</>,
        <>h = 0.5·1 + 0.5·2 = {sp(C.grn, '1.5')} (both)</>,
        <>ŷ = 0.5·1.5 + 0.5·1.5 = {sp(C.red, '1.50')}</>,
        <>e = 1.5 − 2 = {sp(C.red, '−0.50')}</>,
        <>grad out = e·h = {sp(C.vio, '−0.75')} (both)</>,
        <>weights 0.5 → {sp(C.vio, '0.575')}, {sp(C.vio, '(0.525, 0.55)')} (both)</>)} />
    </group>
  );
}
function SymTrain() {
  const t = useSceneTime(), S = getSym(), d = T(t, 0.5, 4.2);
  const bl: Bx = { x0: -4.9, y0: 0.15, w: 6, h: 1.35, xr: [0, 300], yr: [0, 1] }, bd: Bx = { x0: -4.9, y0: -1.85, w: 6, h: 1.35, xr: [0, 300], yr: [0, 3.2] };
  const upTo = Math.floor(300 * d);
  const pts = (arr: number[]): [number, number][] => arr.slice(0, upTo + 1).map((v, i) => [i, v]);
  return (
    <group>
      <Axes b={bl} title="loss: same data, same steps" xt={[0, 100, 200, 300]} yt={[0, 0.5, 1]} ts={0.1}>
        <Poly b={bl} xy={pts(S.equal.loss)} color={C.slate} width={3} /><Poly b={bl} xy={pts(S.random.loss)} color={C.blu} width={3} />
      </Axes>
      <Axes b={bd} title="how different the two hidden units are" xl="training step" xt={[0, 100, 200, 300]} yt={[0, 1, 2, 3]} ts={0.1}>
        <Poly b={bd} xy={pts(S.equal.dist)} color={C.slate} width={3} /><Poly b={bd} xy={pts(S.random.dist)} color={C.blu} width={3} />
      </Axes>
      <DataCard position={[CX + 0.3, 0.4, 0]} tone="slate" title="equal start vs random start" rows={rows(
        <>{sp(C.slate, 'equal ')}distance stays {S.equal.dist[300].toFixed(1)}</>,
        <>{sp(C.slate, 'equal ')}final loss {f3(S.equal.loss[300])}</>,
        <>{sp(C.blu, 'random ')}distance grows to {f2(S.random.dist[300])}</>,
        <>{sp(C.blu, 'random ')}final loss {f3(S.random.loss[300])}</>,
        'equal units are one unit in disguise')} />
    </group>
  );
}
export function SymMovie() {
  return (
    <CycleMovie<SymK> keys={['hand', 'train']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.2 : 6.0)}
      name={(k) => (k === 'hand' ? '1 worked example' : '2 train it')}
      cap={(k) => (k === 'hand' ? '1 · Equal weights: both units get the very same push' : '2 · Over training, equal units never separate; random ones do')}
      render={(k) => (k === 'hand' ? <SymHand /> : <SymTrain />)} />
  );
}

/* ================= 2. the variance of a sum of n products ================= */
type VarK = 'hand' | 'hist' | 'relu';
function VarHand() {
  const t = useSceneTime(), n = SUMV.n, b: Bx = { x0: -4.5, y0: -1.6, w: 5.2, h: 3.2, xr: [0, 6], yr: [0, 1.2] };
  const bw = 0.62;
  return (
    <group>
      <Axes b={b} title="variance of z = w₁x₁ + w₂x₂ + w₃x₃ + w₄x₄" yt={[0, 0.25, 0.5, 0.75, 1]} xt={[]} ts={0.1}>
        {Array.from({ length: n }, (_, i) => {
          const g = T(t, 0.6 + i * 0.8, 1.2 + i * 0.8), stack = T(t, 4.2 + i * 0.1, 5.6);
          const x = lerp(bx(b, 0.4 + i * 1.0), bx(b, 4.8), stack), y0 = lerp(by(b, 0), by(b, 0.25 * i), stack), h = (by(b, 0.25) - by(b, 0)) * g;
          return <group key={i}><R x={x} y={y0} w={bw} h={h} color={[C.blu, C.org, C.grn, C.vio][i]} opacity={0.85} z={0.05} />{g > 0.9 && stack < 0.1 && <Label position={[x + bw / 2, y0 + h + 0.12, 0.1]} size={0.12} color={C.ink}>0.25</Label>}</group>;
        })}
        {t > 5.6 && <Label position={[bx(b, 4.8) + bw + 0.1, by(b, 0.5), 0.1]} size={0.15} color={C.red} anchorX="left">total 1.00</Label>}
      </Axes>
      <StepCard position={[CX + 0.6, 0.2, 0]} tone="violet" title="variance of a sum" times={[0.4, 1.4, 3.6, 5.6, 6.6, 7.6]} rows={rows(
        <>Var(w) = 0.25, Var(x) = 1, n = {n}</>,
        <>one product: 0.25 × 1 = {sp(C.blu, '0.25')}</>,
        <>{n} independent products, add:</>,
        <>{n} × 0.25 = {sp(C.red, '1.00')}</>,
        <>Var(z) = n · Var(w) · Var(x)</>,
        <>want Var(z) = 1 → Var(w) = {sp(C.grn, '1/n')}</>)} />
    </group>
  );
}
function HistRow({ b, z, color, grow, label }: { b: Bx; z: number[]; color: string; grow: number; label: string }) {
  const h = histogram(z), w = (HIST_HI - HIST_LO) / HIST_N, mx = Math.max(...h);
  return (
    <Axes b={b} title={label} xt={[-4, -2, 0, 2, 4]} yt={[]} ts={0.09}>
      {h.map((v, i) => <RD key={i} b={b} x0={HIST_LO + i * w + 0.02} x1={HIST_LO + (i + 1) * w - 0.02} y0={0} y1={(v / mx) * 0.95 * grow} color={color} opacity={0.8} />)}
    </Axes>
  );
}
function VarHist() {
  const t = useSceneTime(), S = getSums();
  const bs = (i: number): Bx => ({ x0: -4.9, y0: 0.95 - i * 1.3, w: 6, h: 0.6, xr: [HIST_LO, HIST_HI], yr: [0, 1] });
  const cols = [C.slate, C.grn, C.org];
  const lab = ['Var(w) = 0.01', 'Var(w) = 1/n = 0.25', 'Var(w) = 1'];
  return (
    <group>
      {S.map((s, i) => <HistRow key={s.k} b={bs(i)} z={s.z} color={cols[i]} grow={T(t, 0.4 + i * 1.4, 1.6 + i * 1.4)} label={`${lab[i]}: std of z = ${f2(s.std)}`} />)}
      <DataCard position={[CX + 0.3, 0.4, 0]} tone="violet" title={`3000 draws, n = ${SUMV.n}`} rows={rows(
        <>formula √(n·Var(w)) vs measured</>,
        t > 1.6 && <>{sp(C.slate, 'small')}  {f2(S[0].theory)} vs {f2(S[0].std)}</>,
        t > 3.0 && <>{sp(C.grn, 'right')}  {f2(S[1].theory)} vs {f2(S[1].std)}</>,
        t > 4.4 && <>{sp(C.org, 'large')}  {f2(S[2].theory)} vs {f2(S[2].std)}</>,
        t > 4.8 && 'n·Var(w) = 1 keeps the std at 1')} />
    </group>
  );
}
function VarRelu() {
  const t = useSceneTime(), R2 = getReluHalf();
  const bt: Bx = { x0: -4.9, y0: 0.4, w: 6, h: 1.1, xr: [HIST_LO, HIST_HI], yr: [0, 1] }, bb: Bx = { x0: -4.9, y0: -1.3, w: 6, h: 1.1, xr: [HIST_LO, HIST_HI], yr: [0, 1] };
  return (
    <group>
      <HistRow b={bt} z={R2.z} color={C.blu} grow={T(t, 0.3, 1.4)} label="z, before ReLU: half the values are negative" />
      {t > 2.4 && <HistRow b={bb} z={R2.a.filter((v) => v > 0)} color={C.red} grow={T(t, 2.4, 3.6)} label="after ReLU the negative half becomes 0 (the pile at 0 is cut off)" />}
      <StepCard position={[CX + 0.6, 0.3, 0]} tone="rose" title="ReLU halves the second moment" times={[0.6, 2.4, 3.8, 5.0, 6.0]} rows={rows(
        <>mean of z² = {sp(C.blu, f2(R2.before))}</>,
        <>negative half becomes 0</>,
        <>mean of relu(z)² = {sp(C.red, f2(R2.after))}</>,
        <>about half: 0.53 ≈ 1.03 / 2</>,
        <>so double the variance: 2/n (He)</>)} />
    </group>
  );
}
export function VarMovie() {
  return (
    <CycleMovie<VarK> keys={['hand', 'hist', 'relu']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : k === 'hist' ? 6.4 : 7.4)}
      name={(k) => (k === 'hand' ? '1 by hand' : k === 'hist' ? '2 three choices' : '3 ReLU halves it')}
      cap={(k) => (k === 'hand' ? '1 · Four products, four variances, added up' : k === 'hist' ? '2 · Draw 3000 sums for three choices of Var(w)' : '3 · ReLU keeps only the positive half, so Var(w) is doubled')}
      render={(k) => (k === 'hand' ? <VarHand /> : k === 'hist' ? <VarHist /> : <VarRelu />)} />
  );
}

/* ================= 3. through 50 layers ================= */
type DepthK = 'hand' | 'relu' | 'tanh';
const LOW = -12;
function DepthHand() {
  const t = useSceneTime(), S = getSpread().relu, b: Bx = { x0: -4.9, y0: -1.6, w: 6, h: 3.2, xr: [0, 4], yr: [-6, 1.5] };
  const vis = 4 * T(t, 0.6, 5.0);
  const ln = (i: Init): [number, number][] => {
    const P: [number, number][] = [[0, 0], ...[1, 2, 3, 4].map((l) => [l, Math.log10(S[i][l - 1])] as [number, number])];
    const out = P.filter((p) => p[0] <= vis);
    const j = out.length;
    if (j < P.length) out.push([vis, lerp(P[j - 1][1], P[j][1], (vis - P[j - 1][0]) / (P[j][0] - P[j - 1][0]))]);
    return out;
  };
  return (
    <group>
      <Axes b={b} title="log₁₀ of the signal size, first four layers (ReLU)" xl="layer" xt={[0, 1, 2, 3, 4]} yt={[-6, -4, -2, 0]} ts={0.1}>
        {(['small', 'xavier', 'he'] as Init[]).map((i) => <Poly key={i} b={b} xy={ln(i)} color={INIT_COL[i]} width={3.4} />)}
      </Axes>
      <StepCard position={[CX + 0.6, 0.2, 0]} tone="teal" title={`n = ${WIDTH}, ReLU: variance per layer`} times={[0.5, 1.8, 3.2, 4.6, 5.6, 6.6]} rows={rows(
        <>{sp(INIT_COL.small, 'sd 0.01')}: 32·0.0001/2 = {sp(INIT_COL.small, factor('small').toFixed(4))}</>,
        <>layer 1 std: 1 × √{factor('small').toFixed(4)} = {sp(INIT_COL.small, f2(Math.sqrt(factor('small'))))}</>,
        <>layer 2 std: {sp(INIT_COL.small, f2(Math.sqrt(factor('small'))))}² = {sp(INIT_COL.small, sci(S.small[1]))}</>,
        <>{sp(INIT_COL.he, 'He')}: 32·(2/32)/2 = {sp(INIT_COL.he, f2(factor('he')))}</>,
        <>so the std stays near 1 ({f2(S.he[0])})</>,
        <>{sp(INIT_COL.xavier, 'Xavier')}: 32·(1/32)/2 = {sp(INIT_COL.xavier, f2(factor('xavier')))}</>)} />
    </group>
  );
}
function DepthRun({ act }: { act: 'relu' | 'tanh' }) {
  const t = useSceneTime(), S = getSpread()[act], b: Bx = { x0: -4.9, y0: -1.6, w: 6, h: 3.2, xr: [0, 50], yr: [LOW, 4] };
  const d = T(t, 0.4, 4.4), upTo = Math.floor(50 * d);
  const path = (i: Init): [number, number][] => S[i].slice(0, upTo).map((v, k) => [k + 1, Math.log10(v)] as [number, number]).filter((p) => p[1] >= LOW);
  return (
    <group>
      <Axes b={b} title={`${act === 'relu' ? 'ReLU' : 'tanh'}: log₁₀ of the signal size after each layer`} xl="layer" xt={[0, 10, 20, 30, 40, 50]} yt={[-12, -8, -4, 0, 4]} ts={0.1}>
        {INITS.map((i) => <Poly key={i} b={b} xy={path(i)} color={INIT_COL[i]} width={3.4} />)}
        {t > 4.4 && <Seg a={[bx(b, 0), by(b, 0)]} b={[bx(b, 50), by(b, 0)]} color="#94a3b8" width={1} dashed />}
      </Axes>
      <DataCard position={[CX + 0.3, 0.85, 0]} tone="teal" title="signal size after layer 50" rows={rows(...INITS.map((i) => <>{sp(INIT_COL[i], INIT_NAME[i].padEnd(15))}{sci(S[i][49])}</>))} />
      <DataCard position={[CX + 0.3, -0.85, 0]} tone="slate" title="reading it" rows={rows(
        act === 'relu' ? 'too small: gone by layer 15' : 'tanh squashes: large init sticks at ±1',
        act === 'relu' ? 'too large: explodes' : 'but small and Xavier still fade',
        act === 'relu' ? 'He stays within 10x of 1' : 'He (2/n) stays near 0.5')} />
    </group>
  );
}
export function DepthMovie() {
  return (
    <CycleMovie<DepthK> keys={['hand', 'relu', 'tanh']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.6 : 6.4)}
      name={(k) => (k === 'hand' ? '1 first layers by hand' : k === 'relu' ? '2 50 layers, ReLU' : '3 50 layers, tanh')}
      cap={(k) => (k === 'hand' ? '1 · Each layer multiplies the variance by one fixed factor' : k === 'relu' ? '2 · The same factor, 50 times over, with ReLU' : '3 · With tanh the squashing keeps the large start bounded')}
      render={(k) => (k === 'hand' ? <DepthHand /> : <DepthRun act={k} />)} />
  );
}

