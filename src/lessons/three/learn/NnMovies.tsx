/**
 * Neural-network story movies, part 1: one neuron, why it fails on XOR, linear layers collapsing, the hidden layer warping the plane,
 * the forward pass with real numbers, the log loss. Numbers come from nnStoryData.ts.
 */
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import {
  Axes, Card, Bound, COL, Curve, Dot, DotsI, Heat, NetDiag, Outline, Pills, Poly, R, Scatter, Seg, SQ, TK, bx, by, f2, f3, nheat, pcol, type Bx,
} from './NnKit';
import {
  BLOBS, BL, C0, C1, COLLAPSE, FWD, G, HID_LINES, LIM, LOSSES, LOSS_MAX, NEURONS, NET2, NPTS, ONE, OUT_LINE, SCAN, SCAN_BEST, X, Y, sigm,
} from './nnStoryData';

const CAM: [number, number, number] = [0, 0, 7.9];
const A = SQ(-4.8), B = SQ(-1.55);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const sg = (v: number) => (v < 0 ? '−' : '+');
const sv = (v: number, d = 2) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`;

/* ================= 1. one neuron: weighted sum, bias, activation ================= */
const ZB: Bx = { ...B, xr: [-4, 4], yr: [0, 1] };
function NeuronScene({ k }: { k: string }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2)), m = ease(seg(t, 1.4, 3.0)), n = NEURONS.find((q) => q.key === k)!;
  const i0 = 0, x = X[i0], nrm = Math.hypot(n.w[0], n.w[1]);
  const zc = (z: number) => Math.max(-3.95, Math.min(3.95, z));
  return (
    <group>
      <Axes b={A} title="the data and one neuron" xl="x1" yl="x2" xt={TK} yt={TK}>
        <Heat b={A} vals={nheat(n.w, n.b)} opacity={0.5 * a} />
        <Scatter b={A} pts={X} />
        <Bound b={A} w={n.w} c={n.b} color={COL.ink} />
        <Seg a={[bx(A, 0), by(A, 0)]} b={[bx(A, (n.w[0] / nrm) * 1.1), by(A, (n.w[1] / nrm) * 1.1)]} color={COL.vio} width={3} z={0.12} />
        <Dot p={[bx(A, (n.w[0] / nrm) * 1.1), by(A, (n.w[1] / nrm) * 1.1)]} r={0.07} color={COL.vio} z={0.13} />
        <Dot p={[bx(A, x[0]), by(A, x[1])]} r={0.11} color={COL.ink} z={0.07} />
      </Axes>
      <Axes b={ZB} title="the activation: z to sigmoid(z)" xl="z = w1 x1 + w2 x2 + b" yl="output" xt={[-4, -2, 0, 2, 4]} yt={[0, 0.5, 1]}>
        <Curve b={ZB} f={sigm} color={COL.slate} width={2} />
        <Seg a={[bx(ZB, 0), by(ZB, 0)]} b={[bx(ZB, 0), by(ZB, 1)]} color="#94a3b8" width={1} dashed />
        <DotsI n={NPTS} r={0.042} z={0.09} pos={(i) => [bx(ZB, zc(n.z[i])), by(ZB, m * sigm(n.z[i])), Y[i] === 1 ? C1 : C0]} />
        <Dot p={[bx(ZB, zc(n.z[i0])), by(ZB, m * sigm(n.z[i0]))]} r={0.09} color={COL.ink} z={0.1} />
      </Axes>
      <Card at="top" tone="violet" title="the black point"
        rows={[`x = (${sv(x[0])}, ${sv(x[1])})`, `z = ${n.w[0]}·${sv(x[0])} ${sg(n.w[1])} ${Math.abs(n.w[1])}·${sv(x[1])} ${sg(n.b)} ${Math.abs(n.b)}`, `  = ${sv(n.z[i0])}`, `sigmoid(z) = ${f2(n.p[i0])}`, `true class: ${Y[i0]} (orange)`]} />
      <Card at="bottom" tone="slate" title={n.name}
        rows={[`w = (${n.w[0]}, ${n.w[1]}),  b = ${n.b}`, `line: ${n.w[0]}·x1 ${sg(n.w[1])} ${Math.abs(n.w[1])}·x2 ${sg(n.b)} ${Math.abs(n.b)} = 0`, `accuracy: ${pct(n.acc)} of 60`]} />
    </group>
  );
}
export function NeuronMovie() {
  const [k, setK] = useState('c');
  return (
    <Movie3D key={k} duration={3.4} once camera={CAM} caption={() => 'z = weighted sum + bias, then sigmoid; the line is where z = 0'}
      controls={<Pills label="Neuron" opts={NEURONS.map((q) => q.key)} value={k} set={setK} name={(v) => NEURONS.find((q) => q.key === v)!.name} />}>
      <NeuronScene k={k} />
    </Movie3D>
  );
}

/* ================= 2. where one neuron fails ================= */
const ACCB: Bx = { ...B, xr: [0, 400], yr: [0, 1] };
const ANGB: Bx = { ...B, xr: [0, 360], yr: [0.3, 0.9] };
function FailScene({ mode }: { mode: 'train' | 'scan' }) {
  const t = useSceneTime();
  if (mode === 'train') {
    const u = ease(seg(t, 0.3, 4.2)) * (ONE.snaps.length - 1), i = Math.min(ONE.snaps.length - 2, Math.floor(u)), f = u - i, s0 = ONE.snaps[i], s1 = ONE.snaps[i + 1];
    const w: [number, number] = [lerp(s0.w[0], s1.w[0], f), lerp(s0.w[1], s1.w[1], f)], b = lerp(s0.b, s1.b, f), ep = Math.round(lerp(s0.e, s1.e, f));
    const hist = ONE.hist.filter((h) => h.e <= ep);
    const cur = ONE.snaps[Math.round(u)];
    return (
      <group>
        <Axes b={A} title="one neuron, trained on the data" xl="x1" yl="x2" xt={TK} yt={TK}>
          <Heat b={A} vals={nheat(w, b)} opacity={0.5} />
          <Scatter b={A} pts={X} />
          <Bound b={A} w={w} c={b} />
        </Axes>
        <Axes b={ACCB} title="accuracy while it trains" xl="epoch" yl="accuracy" xt={[0, 100, 200, 300, 400]} yt={[0, 0.5, 0.75, 1]}>
          <Seg a={[bx(ACCB, 0), by(ACCB, 0.5)]} b={[bx(ACCB, 400), by(ACCB, 0.5)]} color="#94a3b8" width={1} dashed />
          <Poly b={ACCB} xy={hist.map((h) => [h.e, h.acc] as [number, number])} color={COL.grn} width={3} />
          <Dot p={[bx(ACCB, ep), by(ACCB, hist[hist.length - 1].acc)]} r={0.08} color={COL.grn} />
        </Axes>
        <Card at="top" tone="rose" title={`epoch ${ep}`} rows={[`w = (${sv(w[0])}, ${sv(w[1])}),  b = ${sv(b)}`, `loss ${f3(cur.loss)}  (0.693 = coin flip)`, `accuracy ${pct(cur.acc)}`]} />
        <Card at="bottom" tone="slate" title="after 400 epochs" rows={[`accuracy ${pct(ONE.final.acc)}`, 'the weights shrink toward 0:', 'no line is better than a coin']} />
      </group>
    );
  }
  const k = Math.min(SCAN.length - 1, Math.floor(ease(seg(t, 0.3, 4.2)) * SCAN.length)), s = SCAN[k], w: [number, number] = [Math.cos(s.th), Math.sin(s.th)];
  return (
    <group>
      <Axes b={A} title="the best line at each direction" xl="x1" yl="x2" xt={TK} yt={TK}>
        <Scatter b={A} pts={X} />
        <Bound b={A} w={w} c={-s.t} color={COL.vio} />
        <Seg a={[bx(A, 0), by(A, 0)]} b={[bx(A, w[0] * 0.9), by(A, w[1] * 0.9)]} color={COL.vio} width={3} z={0.12} />
      </Axes>
      <Axes b={ANGB} title="best accuracy of any line" xl="direction (degrees)" yl="accuracy" xt={[0, 90, 180, 270, 360]} yt={[0.5, 0.75]}>
        <Seg a={[bx(ANGB, 0), by(ANGB, SCAN_BEST)]} b={[bx(ANGB, 360), by(ANGB, SCAN_BEST)]} color={COL.red} width={1.2} dashed />
        <Poly b={ANGB} xy={SCAN.slice(0, k + 1).map((q) => [(q.th * 180) / Math.PI, q.acc] as [number, number])} color={COL.vio} width={3} />
        <Dot p={[bx(ANGB, (s.th * 180) / Math.PI), by(ANGB, s.acc)]} r={0.08} color={COL.vio} />
      </Axes>
      <Card at="top" tone="violet" title="spinning a line round" rows={[`direction ${Math.round((s.th * 180) / Math.PI)} degrees`, `best offset for it: accuracy ${pct(s.acc)}`]} />
      <Card at="bottom" tone="rose" title="the ceiling" rows={[`best of 120 directions: ${pct(SCAN_BEST)}`, 'one blob is always on the wrong side']} />
    </group>
  );
}
export function FailMovie() {
  const [m, setM] = useState<'train' | 'scan'>('train');
  return (
    <Movie3D key={m} duration={4.6} once camera={CAM} caption={() => (m === 'train' ? 'Training cannot help: a line is the wrong shape' : `No line beats ${pct(SCAN_BEST)}`)}
      controls={<Pills label="View" opts={['train', 'scan'] as const} value={m} set={setM} name={(v) => (v === 'train' ? 'train one neuron' : 'try every line')} />}>
      <FailScene mode={m} />
    </Movie3D>
  );
}

/* ================= 3. linear layers collapse into one ================= */
function CollapseScene({ d }: { d: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.0)), m = ease(seg(t, 1.2, 3.0)), c = COLLAPSE[d - 1];
  const ys = Array.from({ length: d }, (_, k) => 0.9 - k * 0.62 - (d === 1 ? 0.0 : 0));
  const yc = 0.15;
  const row = (r: number[]) => r.map((v) => sv(v)).join(', ');
  return (
    <group>
      <Axes b={A} title="stack of linear layers, before training" xl="x1" yl="x2" xt={TK} yt={TK}>
        <Heat b={A} vals={c.heat} opacity={0.5 * a} />
        <Scatter b={A} pts={X} />
        <Bound b={A} w={c.w} c={c.b} />
      </Axes>
      {ys.map((y, k) => {
        const yy = lerp(y, yc, m);
        return (
          <group key={k}>
            <R x={-1.4} y={yy - 0.2} w={2.4} h={0.4} color={k % 2 ? '#fde68a' : '#bfdbfe'} opacity={m > 0.95 && k > 0 ? 0 : 0.95} z={0.05 + k * 0.01} />
            <Outline x={-1.4} y={yy - 0.2} w={2.4} h={0.4} color="#475569" width={1.2} z={0.08 + k * 0.01} />
          </group>
        );
      })}
      {m < 0.9 && ys.map((y, k) => <Label key={k} position={[-0.2, lerp(y, yc, m), 0.2]} size={0.11} color={COL.ink}>{`linear layer ${k + 1}`}</Label>)}
      {m >= 0.9 && <Label position={[-0.2, yc, 0.2]} size={0.11} color={COL.ink}>{d === 1 ? 'one linear layer' : `${d} layers = one linear layer`}</Label>}
      <Card at="top" tone="violet" title="the weights" rows={[...c.layers.map((l, k) => `layer ${k + 1}: ${l.W.map((r) => `[${row(r)}]`).join(' ')}`), `product: w = (${sv(c.w[0])}, ${sv(c.w[1])}), b = ${sv(c.b)}`]} />
      <Card at="bottom" tone="rose" title="the result" rows={[...(d === 1 ? [] : ['W2 (W1 x + b1) + b2', '= (W2 W1) x + (W2 b1 + b2)']), `accuracy ${pct(c.accInit)} at start,`, `${pct(c.accDone)} after 400 epochs`]} />
    </group>
  );
}
export function CollapseMovie() {
  const [d, setD] = useState(2);
  return (
    <Movie3D key={d} duration={3.6} once camera={CAM} caption={() => 'Stacked linear layers are still one line'}
      controls={<Pills label="Linear layers" opts={[1, 2, 3] as number[]} value={d} set={setD} name={(v) => `${v} linear layer${v > 1 ? 's' : ''}`} />}>
      <CollapseScene d={d} />
    </Movie3D>
  );
}

/* ================= 4. the hidden layer warps the plane ================= */
const GRID_V = [-2, -1, 0, 1, 2];
const hmap = (x: [number, number]): [number, number] => { const h = HID_LINES.map((l) => Math.tanh(l.w[0] * x[0] + l.w[1] * x[1] + l.b)); return [h[0], h[1]]; };
const NETH = Array.from({ length: G * G }, (_, k) => { const h = hmap([-LIM + (((k % G) + 0.5) / G) * 2 * LIM, -LIM + ((Math.floor(k / G) + 0.5) / G) * 2 * LIM]); return sigm(OUT_LINE.v[0] * h[0] + OUT_LINE.v[1] * h[1] + OUT_LINE.c); });
function WarpScene() {
  const t = useSceneTime(), ln = ease(seg(t, 0.3, 1.4)), m = ease(seg(t, 1.8, 4.2)), fin = ease(seg(t, 4.4, 5.4));
  const P = (x: [number, number]): [number, number] => { const h = hmap(x); return [lerp(x[0], h[0], m), lerp(x[1], h[1], m)]; };
  const gridLines: [number, number][][] = [];
  GRID_V.forEach((g) => { gridLines.push(Array.from({ length: 25 }, (_, i) => [g, -LIM + (i / 24) * 2 * LIM] as [number, number])); gridLines.push(Array.from({ length: 25 }, (_, i) => [-LIM + (i / 24) * 2 * LIM, g] as [number, number])); });
  const cols = [COL.vio, COL.teal];
  return (
    <group>
      <Axes b={A} title="input space" xl="x1" yl="x2" xt={TK} yt={TK}>
        <Heat b={A} vals={NETH} opacity={0.45 * fin} />
        <Scatter b={A} pts={X} />
        {HID_LINES.map((l, j) => <Bound key={j} b={A} w={l.w} c={l.b} color={cols[j]} width={2.6 * ln + 0.01} />)}
      </Axes>
      <Axes b={B} title="hidden space (h1, h2)" xl="h1" yl="h2" xt={TK} yt={TK}>
        {gridLines.map((g, k) => <Poly key={k} b={B} xy={g.map((p) => P(p))} color="#94a3b8" width={1} z={0.04} />)}
        <Outline x={bx(B, -1)} y={by(B, -1)} w={bx(B, 1) - bx(B, -1)} h={by(B, 1) - by(B, -1)} color="#94a3b8" width={1} dashed z={0.05} />
        <Scatter b={B} pts={X.map((x) => P([x[0], x[1]]))} />
        <Bound b={B} w={OUT_LINE.v} c={OUT_LINE.c} color={COL.ink} width={2.8 * fin + 0.01} />
      </Axes>
      <Card at="top" tone="violet" title="what the hidden units do"
        rows={HID_LINES.map((l, j) => <span key={j} style={{ color: cols[j] }}>{`h${j + 1} = tanh(${sv(l.w[0], 1)}·x1 ${sg(l.w[1])} ${Math.abs(l.w[1]).toFixed(1)}·x2 ${sg(l.b)} ${Math.abs(l.b).toFixed(1)})`}</span>)} />
      <Card at="bottom" tone="slate" title="the output unit"
        rows={[`p = sigmoid(${sv(OUT_LINE.v[0], 1)}·h1 ${sg(OUT_LINE.v[1])} ${Math.abs(OUT_LINE.v[1]).toFixed(1)}·h2 ${sg(OUT_LINE.c)} ${Math.abs(OUT_LINE.c).toFixed(1)})`, 'one straight line in hidden space', 'is a curve back in input space']} />
      <Label position={[bx(B, 0), by(B, -2.2) - 0.62, 0.2]} size={0.11} color="#475569">dashed square: tanh keeps h between −1 and 1</Label>
    </group>
  );
}
export function WarpMovie() {
  return (
    <Movie3D duration={5.8} once camera={CAM} fit={6.3} caption={() => 'The hidden layer bends the plane until one line is enough'}>
      <WarpScene />
    </Movie3D>
  );
}

/* ================= 5. the forward pass with real numbers ================= */
const PNAME = (i: number) => `${BLOBS[BL[i]].name} (class ${Y[i]})`;
function FwdScene({ q }: { q: number }) {
  const t = useSceneTime(), f = FWD[q], L = NET2.L;
  const e0 = 0.35 + 0.65 * seg(t, 0.8, 1.8), e1 = 0.35 + 0.65 * seg(t, 2.6, 3.6);
  const showH = t > 1.9, showO = t > 3.7, showL = t > 4.6;
  const xs = f.x;
  return (
    <group>
      <NetDiag net={NET2}
        eop={(l) => (l === 0 ? e0 : e1)}
        ev={(l, j, k) => ({ text: sv(L[l].W[j][k]) })}
        nop={() => 1}
        nl={(l, j) => (l === 0 ? { text: sv(xs[j]) } : l === 1 ? (showH ? { text: sv(f.a1[j]) } : null) : showO ? { text: f2(f.p), color: COL.ink } : null)}
        fill={(l, j) => (l === 0 ? '#e2e8f0' : l === 1 ? (showH ? pcol((f.a1[j] + 1) / 2) : '#f1f5f9') : showO ? pcol(f.p) : '#f1f5f9')} />
      <Label position={[-4.85, 1.0, 0.1]} size={0.12} color="#475569">x1</Label>
      <Label position={[-4.85, -1.0, 0.1]} size={0.12} color="#475569">x2</Label>
      <Card at="top" tone="violet" title="hidden units"
        rows={showH ? [0, 1].flatMap((j) => [`z${j + 1} = ${sv(L[0].W[j][0])}·${sv(xs[0])} ${sg(L[0].W[j][1])} ${Math.abs(L[0].W[j][1]).toFixed(2)}·${sv(xs[1])} ${sg(L[0].b[j])} ${Math.abs(L[0].b[j]).toFixed(2)}`, `   = ${sv(f.z1[j])},  h${j + 1} = tanh = ${sv(f.a1[j])}`]) : [`inputs: x = (${sv(xs[0])}, ${sv(xs[1])})`, 'the 4 hidden edges light up...']} />
      <Card at="bottom" tone="rose" title="output unit and loss"
        rows={showO ? [`z = ${sv(L[1].W[0][0])}·${sv(f.a1[0])} ${sg(L[1].W[0][1])} ${Math.abs(L[1].W[0][1]).toFixed(2)}·${sv(f.a1[1])} ${sg(L[1].b[0])} ${Math.abs(L[1].b[0]).toFixed(2)}`, `  = ${sv(f.z2)},  p = sigmoid = ${f3(f.p)}`, showL ? `true class ${f.y}: loss = ${f3(f.loss)}` : 'is it close to the true class?'] : ['waiting for the hidden values']} />
    </group>
  );
}
export function FwdMovie() {
  const [q, setQ] = useState(0);
  return (
    <Movie3D key={q} duration={5.4} once camera={CAM} caption={() => `Forward pass of one point: ${PNAME(FWD[q].i)}`}
      controls={<Pills label="Point" opts={[0, 1, 2, 3] as number[]} value={q} set={setQ} name={(v) => PNAME(FWD[v].i)} />}>
      <FwdScene q={q} />
    </Movie3D>
  );
}

/* ================= 6. the log loss ================= */
const YM = Math.max(3, Math.ceil(LOSS_MAX));
const LA: Bx = { ...A, xr: [0, 1], yr: [0, YM] }, LB: Bx = { ...B, xr: [0, 61], yr: [0, YM] };
function LossScene({ k }: { k: string }) {
  const t = useSceneTime(), m = ease(seg(t, 0.4, 2.2)), mm = ease(seg(t, 2.4, 3.4)), s = LOSSES.find((l) => l.key === k)!;
  const order = s.per.map((_, i) => i).sort((a, b) => s.per[b] - s.per[a]);
  const w = (LB.w / 61) * 0.8;
  return (
    <group>
      <Axes b={LA} title="loss of one point" xl="probability p the net gives to class 1" yl="loss" xt={[0, 0.5, 1]} yt={Array.from({ length: YM + 1 }, (_, i) => i)}>
        <Curve b={LA} f={(p) => -Math.log(Math.max(p, 1e-6))} from={0.01} to={1} color={C1} width={2.4} />
        <Curve b={LA} f={(p) => -Math.log(Math.max(1 - p, 1e-6))} from={0} to={0.99} color={C0} width={2.4} />
        <DotsI n={NPTS} r={0.05} z={0.09} pos={(i) => [bx(LA, s.ps[i]), by(LA, Math.min(YM, m * s.per[i])), Y[i] === 1 ? C1 : C0]} />
      </Axes>
      <Axes b={LB} title="each point's loss, largest first" xl="60 points" yl="loss" xt={[]} yt={Array.from({ length: YM + 1 }, (_, i) => i)}>
        {order.map((i, r) => <R key={i} x={bx(LB, r + 0.6)} y={by(LB, 0)} w={w} h={by(LB, Math.min(YM, m * s.per[i])) - by(LB, 0)} color={Y[i] === 1 ? C1 : C0} z={0.05} />)}
        <Seg a={[bx(LB, 0), by(LB, s.mean * mm)]} b={[bx(LB, 61), by(LB, s.mean * mm)]} color={COL.ink} width={2} dashed z={0.1} />
      </Axes>
      <Card at="top" tone="rose" title={`the ${s.name} network`} rows={[`mean of the 60 losses = ${f3(s.mean)}`, `accuracy ${pct(s.acc)}`, 'dashed line = the mean']} />
      <Card at="bottom" tone="slate" title="loss = −ln(p of truth)" rows={['p = 0.98 gives 0.02', 'p = 0.50 gives 0.69', 'p = 0.10 gives 2.30', 'p = 0.01 gives 4.61']} />
    </group>
  );
}
export function LossMovie() {
  const [k, setK] = useState('init');
  return (
    <Movie3D key={k} duration={3.8} once camera={CAM} caption={() => 'Confident and right: small loss. Confident and wrong: huge'}
      controls={<Pills label="Network" opts={LOSSES.map((l) => l.key)} value={k} set={setK} name={(v) => LOSSES.find((l) => l.key === v)!.name} />}>
      <LossScene k={k} />
    </Movie3D>
  );
}
