/**
 * Regularization story movies: L2 weight decay, L1 sparsity, dropout, data augmentation and early stopping.
 * Each starts with one update / one forward pass worked by hand. Numbers: initRegStoryData.ts.
 */
import { Axes, C, CX, DataCard, Dot, Label, Poly, R, RD, Seg, bx, by, ease, f2, f3, lerp, seg, sp, useSceneTime, type Bx } from './LossKit';
import { CycleMovie, StepCard } from './HandKit';
import { rows } from './InitMovies';
import {
  DROP20, DROP4, IMG, L1_HAND, L1_LAM, L2_HAND, L2_LAM, REG_P, TRUE_W, decayPath, flipImg, getAug, getEarly, getFit, l1Step, shiftImg,
} from './initRegStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const f4 = (v: number) => v.toFixed(4);
const CAM: [number, number, number] = [0, 0, 7.9];

/* ---- a number line with a dot per stage ---- */
const NL: Bx = { x0: -4.6, y0: -0.2, w: 5.4, h: 0.1, xr: [0, 2.2], yr: [0, 1] };
function Line1({ y, stages, title }: { y: number; stages: { v: number; at: number; c: string; l: string }[]; title: string }) {
  const t = useSceneTime();
  return (
    <group>
      <Seg a={[bx(NL, 0), y]} b={[bx(NL, 2.2), y]} color="#64748b" width={1.6} />
      {[0, 0.5, 1, 1.5, 2].map((v) => <group key={v}><Seg a={[bx(NL, v), y - 0.05]} b={[bx(NL, v), y + 0.05]} color="#64748b" width={1.4} /><Label position={[bx(NL, v), y - 0.2, 0]} size={0.1} color="#64748b">{String(v)}</Label></group>)}
      <Label position={[bx(NL, 1.1), y + 0.55, 0]} size={0.13} color="#334155">{title}</Label>
      {stages.filter((s) => t >= s.at + 0.8).map((s, i) => <Dot key={`o${i}`} p={[bx(NL, s.v), y]} r={0.07} color={s.c} z={0.09} />)}
      {(() => { const last = [...stages].reverse().find((s) => t >= s.at) ?? stages[0]; const idx = stages.indexOf(last), prev = idx > 0 ? stages[idx - 1].v : last.v; const v = lerp(prev, last.v, T(t, last.at, last.at + 0.8)); return <group><Dot p={[bx(NL, v), y]} r={0.14} color={last.c} z={0.12} /><Label position={[bx(NL, v), y + 0.28, 0.1]} size={0.12} color={last.c}>{last.l}</Label></group>; })()}
    </group>
  );
}

/* ================= L2 ================= */
type L2K = 'hand' | 'shrink' | 'fit';
function L2Hand() {
  const h = L2_HAND;
  return (
    <group>
      <Line1 y={0.4} title="one weight, one update: w = 2.0, data wants it lower, decay shrinks it" stages={[
        { v: h.w, at: 0, c: C.ink, l: 'start 2.00' }, { v: h.w - h.lr * h.g, at: 2.6, c: C.blu, l: 'data pull 1.75' }, { v: h.next, at: 4.4, c: C.red, l: 'decay → 1.55' }]} />
      <StepCard position={[CX + 0.6, 0.2, 0]} tone="rose" title="one L2 update, by hand" times={[0.4, 1.4, 2.6, 4.4, 6.0]} rows={rows(
        <>w = 2.0, data gradient g = 0.5</>,
        <>step 0.5, decay strength λ = 0.2</>,
        <>data part: 0.5·0.5 = {sp(C.blu, '0.25')}</>,
        <>decay part: 0.5·0.2·2.0 = {sp(C.red, '0.20')}</>,
        <>w = 2.0 − 0.25 − 0.20 = {sp(C.ink, '1.55')}</>)} />
    </group>
  );
}
function L2Shrink() {
  const t = useSceneTime(), P = decayPath(), b: Bx = { x0: -4.9, y0: -1.6, w: 6, h: 3.2, xr: [0, 14], yr: [0, 2.2] };
  const d = Math.floor(14 * T(t, 0.4, 4.4));
  return (
    <group>
      <Axes b={b} title="with no data pull, the weight just decays" xl="step" yl="w" xt={[0, 2, 4, 6, 8, 10, 12, 14]} yt={[0, 0.5, 1, 1.5, 2]} ts={0.1}>
        <Poly b={b} xy={P.slice(0, d + 1).map((v, i) => [i, v] as [number, number])} color={C.red} width={3.4} />
        {P.slice(0, d + 1).map((v, i) => <Dot key={i} p={[bx(b, i), by(b, v)]} r={0.06} color={C.red} />)}
      </Axes>
      <StepCard position={[CX + 0.6, 0.2, 0]} tone="rose" title="weight decay is a shrink factor" times={[0.4, 1.2, 2.6, 4.0]} rows={rows(
        <>each step: w × (1 − 0.5·0.2)</>,
        <>= w × {sp(C.red, f2(L2_HAND.decay))}</>,
        <>after 7 steps: 2 × 0.9⁷ = {sp(C.red, f2(P[7]))}</>,
        <>after 14 steps: {sp(C.red, f2(P[14]))}</>)} />
    </group>
  );
}
function WeightBars({ sets, b, prog }: { sets: { w: number[]; c: string }[]; b: Bx; prog: number }) {
  const n = sets.length, gw = b.w / REG_P, bw = (gw * 0.82) / n;
  return (
    <Axes b={b} xl="weight number (1 to 10)" xt={[]} yt={[-2, -1, 0, 1, 2]} ts={0.1}>
      <Seg a={[b.x0, by(b, 0)]} b={[b.x0 + b.w, by(b, 0)]} color="#94a3b8" width={1.2} />
      {Array.from({ length: REG_P }, (_, i) => (
        <group key={i}>
          <Label position={[b.x0 + gw * (i + 0.5), b.y0 - 0.14, 0]} size={0.1} color="#64748b">{String(i + 1)}</Label>
          {sets.map((s, j) => { const v = s.w[i] * prog, x = b.x0 + gw * i + gw * 0.09 + bw * j; return <R key={j} x={x} y={Math.min(by(b, 0), by(b, v))} w={bw * 0.9} h={Math.abs(by(b, v) - by(b, 0))} color={s.c} opacity={0.9} z={0.05} />; })}
        </group>
      ))}
    </Axes>
  );
}
function L2Fit() {
  const t = useSceneTime(), F = getFit(), g = T(t, 0.4, 4.2), b: Bx = { x0: -4.9, y0: -1.5, w: 6.2, h: 3.0, xr: [0, 1], yr: [-2.2, 2.2] };
  const snap = (arr: number[][], k: number) => arr[Math.round(g * k)];
  const plain = snap(F.none.snaps, 3000), l2 = snap(F.l2.snaps, 600);
  return (
    <group>
      <Label position={[-1.8, 1.72, 0]} size={0.14} color="#334155">ten weights; only the first three really matter</Label>
      <WeightBars b={b} prog={1} sets={[{ w: TRUE_W, c: '#cbd5e1' }, { w: plain, c: C.slate }, { w: l2, c: C.red }]} />
      <DataCard position={[CX + 0.4, 0.4, 0]} tone="rose" title="14 training examples" rows={rows(
        <>{sp('#94a3b8', 'grey')} true   {sp(C.slate, 'dark')} plain   {sp(C.red, 'red')} L2</>,
        <>train loss  plain {f2(F.none.train)}  L2 {f2(F.l2.train)}</>,
        <>test loss   plain {f2(F.none.test)}  L2 {f2(F.l2.test)}</>,
        <>size of weights {f2(F.none.l2)} → {f2(F.l2.l2)}</>,
        'worse on train, better on new data')} />
    </group>
  );
}
export function L2Movie() {
  return (
    <CycleMovie<L2K> keys={['hand', 'shrink', 'fit']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 7.6 : k === 'shrink' ? 5.4 : 5.4)}
      name={(k) => (k === 'hand' ? '1 one update' : k === 'shrink' ? '2 shrinking' : '3 all ten weights')}
      cap={(k) => (k === 'hand' ? '1 · One weight, one update: the data pull and the decay' : k === 'shrink' ? '2 · Decay alone multiplies the weight by 0.9 every step' : `3 · Ten weights trained with and without L2 (λ = ${L2_LAM})`)}
      render={(k) => (k === 'hand' ? <L2Hand /> : k === 'shrink' ? <L2Shrink /> : <L2Fit />)} />
  );
}

/* ================= L1 ================= */
type L1K = 'hand' | 'path' | 'fit';
function L1Hand() {
  const [a, c] = L1_HAND.w, [ga, gc] = L1_HAND.g, A = l1Step(a, ga, L1_HAND.lr, L1_HAND.lam), Bq = l1Step(c, gc, L1_HAND.lr, L1_HAND.lam);
  return (
    <group>
      <Line1 y={0.9} title="a large weight: 0.80 loses a fixed 0.10" stages={[{ v: a, at: 0, c: C.ink, l: 'start 0.80' }, { v: A.u, at: 2.2, c: C.blu, l: 'data 0.65' }, { v: A.out, at: 3.8, c: C.red, l: 'shrunk 0.55' }]} />
      <Line1 y={-0.7} title="a tiny weight: 0.08 hits zero and stays there" stages={[{ v: c, at: 0, c: C.ink, l: 'start 0.08' }, { v: Bq.u, at: 2.2, c: C.blu, l: 'data 0.055' }, { v: Bq.out, at: 3.8, c: C.red, l: 'clipped to 0' }]} />
      <StepCard position={[CX + 0.6, 0.2, 0]} tone="amber" title="one L1 update, by hand" times={[0.4, 1.8, 3.6, 5.0, 6.2]} rows={rows(
        <>step 0.5, λ = 0.2: fixed cut 0.5·0.2 = {sp(C.red, '0.10')}</>,
        <>data first: 0.80 − 0.5·0.30 = {sp(C.blu, '0.65')}</>,
        <>then cut 0.10 → {sp(C.red, '0.55')}</>,
        <>0.08 − 0.5·0.05 = {sp(C.blu, '0.055')}</>,
        <>cut 0.10 → below 0, so {sp(C.red, '0')}</>)} />
    </group>
  );
}
function L1Path() {
  const t = useSceneTime(), F = getFit(), b: Bx = { x0: -4.9, y0: -1.5, w: 6, h: 3.0, xr: [0, 600], yr: [-1.6, 1.8] };
  const d = Math.floor(600 * T(t, 0.4, 4.6));
  const zero = F.l1.w.filter((v) => v === 0).length;
  return (
    <group>
      <Axes b={b} title="ten weights over 600 steps of training with L1" xl="step" xt={[0, 200, 400, 600]} yt={[-1, 0, 1]} ts={0.1}>
        {Array.from({ length: REG_P }, (_, i) => <Poly key={i} b={b} xy={F.l1.snaps.slice(0, d + 1).filter((_, s) => s % 6 === 0).map((w, s) => [s * 6, w[i]] as [number, number])} color={TRUE_W[i] !== 0 ? C.blu : C.org} width={TRUE_W[i] !== 0 ? 3.2 : 1.8} />)}
      </Axes>
      <DataCard position={[CX + 0.4, 0.4, 0]} tone="amber" title="L1 pushes weights to exactly 0" rows={rows(
        <>{sp(C.blu, 'blue')}: 3 weights that matter</>,
        <>{sp(C.org, 'orange')}: 7 that are only noise</>,
        t > 4.6 && <>{zero} of 10 end at exactly 0</>,
        t > 4.6 && 'L2 would only make them small')} />
    </group>
  );
}
function L1Fit() {
  const t = useSceneTime(), F = getFit(), g = T(t, 0.4, 3.0), b: Bx = { x0: -4.9, y0: -1.5, w: 6.2, h: 3.0, xr: [0, 1], yr: [-2.2, 2.2] };
  return (
    <group>
      <Label position={[-1.8, 1.72, 0]} size={0.14} color="#334155">final weights: truth, L2, L1</Label>
      <WeightBars b={b} prog={g} sets={[{ w: TRUE_W, c: '#cbd5e1' }, { w: F.l2.w, c: C.red }, { w: F.l1.w, c: C.amb }]} />
      <DataCard position={[CX + 0.4, 0.4, 0]} tone="amber" title={`L1, strength ${L1_LAM}`} rows={rows(
        <>test loss: plain {f2(F.none.test)}</>,
        <>L2 {f2(F.l2.test)}   L1 {sp(C.amb, f2(F.l1.test))}</>,
        <>weights left: {F.l1.w.filter((v) => v !== 0).length} of 10</>,
        'L1 also picks the features')} />
    </group>
  );
}
export function L1Movie() {
  return (
    <CycleMovie<L1K> keys={['hand', 'path', 'fit']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 7.4 : 6.0)}
      name={(k) => (k === 'hand' ? '1 one update' : k === 'path' ? '2 weights to zero' : '3 L1 vs L2')}
      cap={(k) => (k === 'hand' ? '1 · L1 subtracts a fixed amount, so small weights land on zero' : k === 'path' ? '2 · Most of the useless weights are driven to exactly zero' : '3 · Same data: L2 shrinks everything, L1 deletes')}
      render={(k) => (k === 'hand' ? <L1Hand /> : k === 'path' ? <L1Path /> : <L1Fit />)} />
  );
}

/* ================= dropout ================= */
type DropK = 'hand' | 'all';
function DropHand() {
  const t = useSceneTime(), D = DROP4, mk = [1, 0, 1, 0], sc = D.scaled(mk), bw = 0.5, gx = (i: number) => -4.2 + i * 1.25;
  const prod = D.h.map((v, i) => v * D.w[i]);
  const zMask = sc.reduce((s, v, i) => s + v * D.w[i], 0);
  return (
    <group>
      <Label position={[-2.1, 1.75, 0]} size={0.14} color="#334155">four activations h, then the next layer's weights w</Label>
      {D.h.map((v, i) => {
        const keep = mk[i] === 1, m = T(t, 2.0, 2.8), s = T(t, 3.8, 4.8), height = 0.9 * v;
        return (
          <group key={i}>
            <R x={gx(i)} y={-0.9} w={bw} h={height} color="#cbd5e1" opacity={0.9} z={0.04} />
            <Label position={[gx(i) + bw / 2, -1.12, 0.1]} size={0.12} color={C.ink}>{`h = ${v}`}</Label>
            <Label position={[gx(i) + bw / 2, -1.36, 0.1]} size={0.12} color="#64748b">{`w = ${D.w[i]}`}</Label>
            {m > 0.1 && !keep && <><Seg a={[gx(i) - 0.05, -0.9]} b={[gx(i) + bw + 0.05, -0.9 + height]} color={C.red} width={3} /><Seg a={[gx(i) - 0.05, -0.9 + height]} b={[gx(i) + bw + 0.05, -0.9]} color={C.red} width={3} /></>}
            {keep && s > 0.02 && <R x={gx(i)} y={-0.9} w={bw} h={height * (1 + s)} color={C.amb} opacity={0.55} z={0.06} />}
            {keep && s > 0.9 && <Label position={[gx(i) + bw / 2, -0.9 + height * 2 + 0.14, 0.1]} size={0.12} color={C.amb}>{`${(v * 2).toFixed(1)}`}</Label>}
          </group>
        );
      })}
      <StepCard position={[CX + 0.6, 0.2, 0]} tone="amber" title="dropout p = 0.5, one forward pass" times={[0.4, 1.8, 3.4, 5.4, 7.0, 8.2]} rows={rows(
        <>no dropout: z = Σ h·w = {sp(C.ink, f2(D.full))}</>,
        <>mask (1, 0, 1, 0): drop units 2, 4</>,
        <>keep → ÷(1−p): 0.8→{sp(C.amb, '1.6')}  1.2→{sp(C.amb, '2.4')}</>,
        <>z = 1.6·0.5 + 2.4·0.25 = {sp(C.amb, f2(zMask))}</>,
        <>another mask (0,1,0,1): z = {sp(C.red, f2(D.outs[10]))}</>,
        <>one pass is noisy; the mean?</>)} />
      <Label position={[-2.1, -1.7, 0]} size={0.11} color="#64748b">{`products h·w: ${prod.map((v) => v.toFixed(2)).join('  ')}`}</Label>
    </group>
  );
}
function DropAll() {
  const t = useSceneTime(), D = DROP4, b: Bx = { x0: -4.9, y0: -1.3, w: 6, h: 2.9, xr: [0, 16], yr: [-1.5, 3] };
  const n = Math.floor(16 * T(t, 0.4, 4.4)), g = T(t, 4.6, 5.6);
  return (
    <group>
      <Axes b={b} title="the output z for each of the 16 possible masks" xl="mask number (which units are kept)" xt={[]} yt={[-1, 0, 1, 2, 3]} ts={0.1}>
        <Seg a={[bx(b, 0), by(b, 0)]} b={[bx(b, 16), by(b, 0)]} color="#94a3b8" width={1} />
        {D.outs.slice(0, n).map((v, i) => <RD key={i} b={b} x0={i + 0.15} x1={i + 0.85} y0={Math.min(0, v)} y1={Math.max(0, v)} color={C.amb} opacity={0.85} />)}
        {g > 0.02 && <Seg a={[bx(b, 0), by(b, D.avg)]} b={[bx(b, 16 * g), by(b, D.avg)]} color={C.red} width={3} />}
        {g > 0.95 && <Label position={[bx(b, 0) + 0.1, by(b, 2.8), 0.1]} size={0.13} color={C.red} anchorX="left">{`red line = average ${f2(D.avg)}`}</Label>}
      </Axes>
      <StepCard position={[CX + 0.6, 0.2, 0]} tone="amber" title="a crowd of 16 thinner networks" times={[0.6, 2.4, 4.8, 5.8, 6.8]} rows={rows(
        <>each mask is a different network</>,
        <>all share the same weights</>,
        <>mean of the 16 outputs = {sp(C.red, f2(D.avg))}</>,
        <>the full network gives {sp(C.ink, f2(D.full))}</>,
        <>20 units, 10,000 masks: {f2(DROP20.avg)} vs {f2(DROP20.exact)}</>)} />
    </group>
  );
}
export function DropoutMovie() {
  return (
    <CycleMovie<DropK> keys={['hand', 'all']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.6 : 8.0)}
      name={(k) => (k === 'hand' ? '1 one forward pass' : '2 all 16 masks')}
      cap={(k) => (k === 'hand' ? '1 · Drop half the units, double the survivors, and compute z' : '2 · Averaging every mask gives exactly the full network')}
      render={(k) => (k === 'hand' ? <DropHand /> : <DropAll />)} />
  );
}

/* ================= augmentation ================= */
type AugK = 'hand' | 'fit';
function Grid5({ im, x, y, color, label, show }: { im: number[][]; x: number; y: number; color: string; label: string; show: number }) {
  const c = 0.22;
  return (
    <group>
      {im.map((row, r) => row.map((v, cc) => <R key={`${r}${cc}`} x={x + cc * c} y={y - r * c} w={c * 0.92} h={c * 0.92} color={v ? color : '#e2e8f0'} opacity={0.2 + 0.8 * show} z={0.05} />))}
      <Label position={[x + (5 * c) / 2, y - 5 * c - 0.1, 0.1]} size={0.12} color="#334155">{label}</Label>
    </group>
  );
}
function AugHand() {
  const t = useSceneTime(), g = (a: number) => T(t, a, a + 0.8);
  return (
    <group>
      <Label position={[-2.0, 1.7, 0]} size={0.14} color="#334155">one picture of the letter L, three more made from it</Label>
      <Grid5 im={IMG} x={-4.6} y={0.9} color={C.blu} label="original" show={g(0.3)} />
      <Grid5 im={shiftImg(IMG, 1)} x={-3.0} y={0.9} color={C.org} label="shifted right 1" show={g(1.8)} />
      <Grid5 im={flipImg(IMG)} x={-1.4} y={0.9} color={C.vio} label="mirrored" show={g(3.2)} />
      <Grid5 im={shiftImg(flipImg(IMG), -1)} x={0.2} y={0.9} color={C.grn} label="mirrored + left 1" show={g(4.6)} />
      <StepCard position={[CX + 0.7, 0.2, 0]} tone="teal" title="one example becomes four" times={[0.4, 1.8, 3.2, 4.6, 6.0]} rows={rows(
        <>L: pixels at (1,1) (2,1) (3,1..3)</>,
        <>shift right 1: column + 1</>,
        <>mirror: column c → 4 − c</>,
        <>mirror then left 1: both</>,
        <>1 label "L", 4 different inputs</>)} />
    </group>
  );
}
function AugFit() {
  const t = useSceneTime(), A = getAug(), g = T(t, 0.4, 3.2), b: Bx = { x0: -4.9, y0: -1.5, w: 6, h: 3.0, xr: [-1, 1], yr: [-1.6, 1.6] };
  const xs = Array.from({ length: 81 }, (_, i) => -0.9 + (1.8 * i) / 80), cut = Math.floor(80 * g);
  return (
    <group>
      <Axes b={b} title="degree-9 curve through 10 noisy points" xt={[-1, 0, 1]} yt={[-1, 0, 1]} ts={0.1}>
        <Poly b={b} xy={xs.map((x) => [x, A.f(x)] as [number, number])} color="#94a3b8" width={2} />
        <Poly b={b} xy={xs.slice(0, cut + 1).map((x) => [x, Math.max(-1.6, Math.min(1.6, A.plainFn(x)))] as [number, number])} color={C.slate} width={3.2} />
        {t > 3.4 && <Poly b={b} xy={xs.map((x) => [x, A.augFn(x)] as [number, number])} color={C.grn} width={3.4} />}
        {A.xs.map((x, i) => <Dot key={i} p={[bx(b, x), by(b, A.ys[i])]} r={0.08} color={C.ink} />)}
        {t > 3.4 && A.ax.map((x, i) => <Dot key={`a${i}`} p={[bx(b, x), by(b, A.ay[i])]} r={0.04} color={C.grn} />)}
      </Axes>
      <DataCard position={[CX + 0.5, 0.4, 0]} tone="teal" title="plain vs 4 jittered copies each" rows={rows(
        <>{sp('#94a3b8', 'grey')} the true curve</>,
        <>{sp(C.slate, 'dark')} 10 points: error {sp(C.slate, f2(A.errPlain))}</>,
        t > 3.4 && <>{sp(C.grn, 'green')} +40 copies: error {sp(C.grn, f3(A.errAug))}</>,
        t > 3.4 && 'same labels, nudged inputs')} />
    </group>
  );
}
export function AugMovie() {
  return (
    <CycleMovie<AugK> keys={['hand', 'fit']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 7.6 : 6.0)}
      name={(k) => (k === 'hand' ? '1 one picture, four inputs' : '2 what it does to a fit')}
      cap={(k) => (k === 'hand' ? '1 · Shift or mirror it: same label, new input' : '2 · Nudged copies calm the curve down')}
      render={(k) => (k === 'hand' ? <AugHand /> : <AugFit />)} />
  );
}

/* ================= early stopping ================= */
type EarlyK = 'hand' | 'curves';
function EarlyHand() {
  const t = useSceneTime(), E = getEarly(), b: Bx = { x0: -4.9, y0: -1.5, w: 6, h: 3.0, xr: [E.best - 4, E.best + 36], yr: [E.val[E.best] * 0.98, E.val[E.best + 36] * 1.02] };
  const k = Math.floor(36 * T(t, 0.4, 5.6));
  const pts = Array.from({ length: k + 1 }, (_, i) => [E.best + i, E.val[E.best + i]] as [number, number]);
  const v1 = E.val[E.best + 1], v10 = E.val[E.best + 10];
  return (
    <group>
      <Axes b={b} title="validation loss right after its lowest point" xl="epoch" xt={[E.best, E.best + 10, E.best + 20, E.best + 30]} yt={[]} ts={0.1}>
        <Poly b={b} xy={pts} color={C.red} width={3.2} />
        <Dot p={[bx(b, E.best), by(b, E.val[E.best])]} r={0.12} color={C.grn} />
        {k > 0 && <Dot p={[bx(b, E.best + k), by(b, E.val[E.best + k])]} r={0.09} color={C.red} />}
      </Axes>
      <StepCard position={[CX + 0.6, 0.2, 0]} tone="rose" title="patience = 30, by hand" times={[0.4, 1.4, 2.4, 4.4, 5.8]} rows={rows(
        <>best so far: epoch {E.best}, {sp(C.grn, f4(E.val[E.best]))}</>,
        <>epoch {E.best + 1}: {f4(v1)} → wait 1</>,
        <>epoch {E.best + 10}: {f4(v10)} → wait 10</>,
        <>epoch {E.best + 30}: still no better, wait 30</>,
        <>stop, and keep epoch {E.best}'s weights</>)} />
    </group>
  );
}
function EarlyCurves() {
  const t = useSceneTime(), E = getEarly(), b: Bx = { x0: -4.9, y0: -1.5, w: 6, h: 3.0, xr: [0, 400], yr: [0, 0.6] };
  const k = Math.floor(400 * T(t, 0.4, 4.6)), cut = (a: number[]) => a.slice(0, k + 1).map((v, i) => [i, Math.min(0.6, v)] as [number, number]).filter((_, i) => i % 2 === 0);
  return (
    <group>
      <Axes b={b} title="training loss keeps falling; validation loss turns back up" xl="epoch" xt={[0, 100, 200, 300, 400]} yt={[0, 0.2, 0.4, 0.6]} ts={0.1}>
        <Poly b={b} xy={cut(E.train)} color={C.blu} width={3} /><Poly b={b} xy={cut(E.val)} color={C.red} width={3} />
        {t > 4.6 && <Seg a={[bx(b, E.best), by(b, 0)]} b={[bx(b, E.best), by(b, 0.6)]} color={C.grn} width={2} dashed />}
      </Axes>
      <DataCard position={[CX + 0.5, 0.4, 0]} tone="rose" title="12 points, a flexible model" rows={rows(
        <>{sp(C.blu, 'blue')} training loss → {f2(E.train[400])}</>,
        <>{sp(C.red, 'red')} validation loss</>,
        t > 4.6 && <>lowest at epoch {sp(C.grn, String(E.best))}: {f3(E.bestVal)}</>,
        t > 4.6 && <>at epoch 400: {f3(E.lastVal)}</>,
        t > 4.6 && <>stopping saves {f3(E.lastVal - E.bestVal)}</>)} />
    </group>
  );
}
export function EarlyMovie() {
  return (
    <CycleMovie<EarlyK> keys={['hand', 'curves']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.0 : 7.0)}
      name={(k) => (k === 'hand' ? '1 the patience rule' : '2 the full curves')}
      cap={(k) => (k === 'hand' ? '1 · Wait 30 epochs with no gain, then stop' : '2 · Training improves while unseen data gets worse')}
      render={(k) => (k === 'hand' ? <EarlyHand /> : <EarlyCurves />)} />
  );
}
