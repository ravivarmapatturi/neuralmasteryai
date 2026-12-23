/**
 * Layer-tour story movies, part 2: pooling, recurrent cell, attention, batch norm against layer norm. Arithmetic on one tiny
 * tensor first, then the picture, then the general view. Numbers: layersStoryData.ts.
 */
import type { ReactNode } from 'react';
import {
  Arr, COL, CX, Cells, Label, Mat, Mv, Node, Outline, R, RowHi, Seg, ShapeScene, StepCard, Sym, Tint, Vec, Win, arr, divCol, dur, n2, sp, terms, useSceneTime,
} from './LayersKit';
import {
  AT, AT_D, AT_K, AT_OUT, AT_PARAMS, AT_Q, AT_RAW, AT_ROW, AT_S, AT_SQ, AT_V, AT_W_CAUSAL, AT_W_FREE, AVGP, BN_COLS, BN_OUT, BN_OUT2, CV_OUT, LN_OUT, LN_OUT2, LN_ROWS, MAXP, NB,
  NORM_PARAMS, P, POOL_LEN, RN, RN1, RN2, RN_PARAMS, SHIFTED, big, mean, r2, real, softmax,
} from './layersStoryData';

const F = { from: 0.6, gap: 0.8 };
const OFF = '#e2e8f0';

/* ================= 5. pooling ================= */
type PoolK = 'hand' | 'bars' | 'gen';
function PoolHand() {
  const t = useSceneTime(), cs = 0.5, top = 1.5;
  const mx = (i: number, j: number) => (i === 0 ? t >= 1.4 + j * 0.8 : t >= 3.8), av = (i: number, j: number) => (i === 0 ? t >= 1.4 + j * 0.8 : t >= 4.6);
  const wins: [number, number, number][] = [[0, 0, 1.4], [0, 2, 2.2], [1, 0, 3.8], [1, 2, 3.8]];
  return (
    <group>
      <Label position={[-4.2, top + 0.3, 0.1]} size={0.13} color={COL.slate}>conv output (2, 4)</Label>
      <Cells x={-5.2} top={top} cs={cs} g={CV_OUT} mode="div" m={3} numSize={0.14} />
      {wins.map(([r, c, a], k) => t >= a && <Win key={k} x={-5.2} top={top} cs={cs} r={r} c={c} h={1} w={2} color={k % 2 ? COL.grn : COL.org} />)}
      <Label position={[-2.0, top + 0.3, 0.1]} size={0.13} color={COL.org}>max (2, 2)</Label>
      <Cells x={-2.7} top={top} cs={cs} g={MAXP} mode="div" m={3} numSize={0.14} reveal={mx} />
      <Label position={[-0.4, top + 0.3, 0.1]} size={0.13} color={COL.grn}>average (2, 2)</Label>
      <Cells x={-1.1} top={top} cs={cs} g={AVGP} mode="div" m={3} numSize={0.14} reveal={av} />
      <Label position={[-2.4, -0.1, 0.1]} size={0.14} color={COL.slate}>each pair of neighbours becomes one number</Label>
      <StepCard position={[CX, 0.3, 0]} tone="amber" title="pooling, window 2, by hand" {...F} rows={[
        <>filter 1 output = {arr(CV_OUT[0])}</>,
        <>pair (1, 3): max {sp(COL.org, n2(MAXP[0][0]))}, mean {sp(COL.grn, n2(AVGP[0][0]))}</>,
        <>pair (−3, −2): max {sp(COL.org, n2(MAXP[0][1]))}, mean {sp(COL.grn, n2(AVGP[0][1]))}</>,
        <>filter 2 output = {arr(CV_OUT[1])}</>,
        <>max = {sp(COL.org, arr(MAXP[1]))}</>,
        <>means = {sp(COL.grn, arr(AVGP[1]))}</>,
        <>shape (2, 4) → (2, {POOL_LEN})</>,
        <>params {sp(COL.red, '0')}: nothing to learn</>]} />
    </group>
  );
}
function PoolBars() {
  const t = useSceneTime(), v = CV_OUT[0], x0 = -4.7, base = 0.3, sc = 0.38;
  const xs = (i: number) => x0 + i * 1.0;
  return (
    <group>
      <Label position={[-3.2, 1.85, 0.1]} size={0.13} color={COL.slate}>the four numbers of filter 1, as bars</Label>
      <Seg a={[x0 - 0.3, base]} b={[x0 + 3.7, base]} color="#94a3b8" width={1.2} />
      {v.map((a, i) => (
        <group key={i}>
          <R x={xs(i)} y={a >= 0 ? base : base + a * sc} w={0.6} h={Math.abs(a) * sc} color={COL.blu} opacity={0.65} z={0.05} />
          <Label position={[xs(i) + 0.3, a >= 0 ? base + a * sc + 0.15 : base + a * sc - 0.3, 0.1]} size={0.13} color={COL.ink}>{n2(a)}</Label>
        </group>
      ))}
      {[0, 1].map((k) => <Outline key={k} x={xs(2 * k) - 0.1} y={-1.5} w={1.8} h={3.2} color="#cbd5e1" width={1.2} z={0.03} dashed />)}
      {t >= 1.6 && [0, 1].map((k) => <Seg key={k} a={[xs(2 * k) - 0.05, base + MAXP[0][k] * sc]} b={[xs(2 * k) + 1.65, base + MAXP[0][k] * sc]} color={COL.org} width={3} z={0.1} />)}
      {t >= 3.2 && [0, 1].map((k) => <Seg key={k} a={[xs(2 * k) - 0.05, base + AVGP[0][k] * sc]} b={[xs(2 * k) + 1.65, base + AVGP[0][k] * sc]} color={COL.grn} width={3} z={0.1} dashed />)}
      <Label position={[-3.2, -1.7, 0.1]} size={0.12} color={COL.org}>orange line: max of the pair</Label>
      {t >= 3.2 && <Label position={[-0.4, -1.7, 0.1]} size={0.12} color={COL.grn}>green dashes: average</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="amber" title="max against average" {...F} rows={[
        'two pairs of neighbours',
        <>{sp(COL.org, 'max')} keeps the strongest hit</>,
        <>{sp(COL.org, `(${n2(MAXP[0][0])}, ${n2(MAXP[0][1])})`)}: loud, whatever else is near</>,
        <>{sp(COL.grn, 'average')} blends the pair</>,
        <>{sp(COL.grn, `(${n2(AVGP[0][0])}, ${n2(AVGP[0][1])})`)}: the typical level</>,
        'both halve the length']} />
    </group>
  );
}
function PoolGen() {
  return (
    <ShapeScene title="the general view" tone="amber"
      flow={[{ label: 'x', sub: '(B, 2, 4)' }, { label: 'MaxPool1d(2)', layer: true, sub: '0 params' }, { label: 'y', sub: '(B, 2, 2)' }]}
      rows={[
        <>shift the signal one place right:</>,
        <>filter 1 → {sp(COL.blu, arr(SHIFTED.conv))}</>,
        <>max pool → {sp(COL.org, arr(SHIFTED.max))}</>,
        <>before it was {sp(COL.org, arr(MAXP[0]))}</>,
        <>the peak 3 crossed into the next pair</>,
        <>a shift inside a pair is forgiven,</>,
        <>a shift across pairs is not</>,
        <>MaxPool2d(2): height, width halve</>]} />
  );
}
export function PoolMovie() {
  return <Mv<PoolK> keys={['hand', 'bars', 'gen']} dur={{ hand: dur(8), bars: dur(6, 0.8, 3.4), gen: dur(8) }}
    cap={{ hand: '1 · Four neighbour pairs, max and average', bars: '2 · Max keeps the peak, average blends', gen: '3 · Nothing to learn, a little shift tolerance' }}
    names={{ hand: '1 by hand', bars: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <PoolHand /> : k === 'bars' ? <PoolBars /> : <PoolGen />)} />;
}

/* ================= 6. recurrent ================= */
type RnK = 'hand' | 'two' | 'gen';
function RnHand() {
  const t = useSceneTime(), H = RN1, cs = 0.42, top = 1.55, top2 = 0.35, hi = t < 3.0 ? 0 : 1, rv = (t >= 5.4 ? 1 : 0) + (t >= 6.2 ? 1 : 0);
  return (
    <group>
      <Mat x={-4.8} top={top} m={RN.W} cs={cs} name="W" hi={t >= 1.4 ? hi : undefined} />
      <Sym at={[-3.82, top - cs]}>×</Sym>
      <Vec x={-3.55} top={top} v={H.h0} cs={cs} name="h(t−1)" color="#dbeafe" />
      <Sym at={[-2.88, top - cs]}>+</Sym>
      <Mat x={-2.6} top={top} m={RN.U} cs={cs} name="U" hi={t >= 1.4 ? hi : undefined} />
      <Sym at={[-1.6, top - cs]}>×</Sym>
      <Vec x={-1.33} top={top} v={H.x} cs={cs} name="x" color="#fee2e2" />
      <Sym at={[-0.66, top - cs]}>+</Sym>
      <Vec x={-0.39} top={top} v={RN.b} cs={cs} name="b" color="#f1f5f9" />
      <Sym at={[-4.6, top2 - cs]}>=</Sym>
      <Vec x={-4.38} top={top2} v={H.z} cs={cs} name="z" rev={(t >= 5.4 ? 1 : 0) + (t >= 6.2 ? 1 : 0)} />
      <Sym at={[-3.45, top2 - cs]} size={0.15}>tanh →</Sym>
      <Vec x={-2.75} top={top2} v={H.h} cs={cs} name="h(t)" color="#ffedd5" rev={rv} />
      <Label position={[-2.9, -0.85, 0.1]} size={0.13} color={COL.slate}>one row of W and of U per unit</Label>
      {t >= 8.2 && <Label position={[-2.9, -1.3, 0.1]} size={0.14} color={COL.org}>the new h is the next step’s old h</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="blue" title="RNN(2, 2): one step" {...F} rows={[
        <>h = {sp(COL.blu, arr(H.h0))}, x = {sp(COL.red, arr(H.x))}</>,
        <>Wh1 {terms(RN.W[0], H.h0)} = {n2(H.wh[0])}</>,
        <>Wh2 {terms(RN.W[1], H.h0)} = {n2(H.wh[1])}</>,
        <>Ux1 {terms(RN.U[0], H.x)} = {n2(H.ux[0])}</>,
        <>Ux2 {terms(RN.U[1], H.x)} = {n2(H.ux[1])}</>,
        <>z1 {n2(H.wh[0])} + {n2(H.ux[0])} + {n2(RN.b[0])} = {sp(COL.slate, n2(H.z[0]))}</>,
        <>z2 {n2(H.wh[1])} + {n2(H.ux[1])} − {n2(Math.abs(RN.b[1]))} = {sp(COL.slate, n2(H.z[1]))}</>,
        <>h = tanh(z) = {sp(COL.org, arr(H.h))}</>,
        <>shape (2) + (2) → (2)</>,
        <>params 4 + 4 + 2 = {sp(COL.red, String(RN_PARAMS.hand))}</>]} />
    </group>
  );
}
function RnTwo() {
  const t = useSceneTime(), y = 0.3;
  return (
    <group>
      <Label position={[-2.2, 1.55, 0.1]} size={0.13} color={COL.slate}>the same cell, used twice: same W, U and b</Label>
      <Outline x={-3.85} y={y - 0.4} w={4.0} h={0.8} color="#cbd5e1" width={1.2} z={0.02} dashed />
      <Vec x={-5.2} top={y + 0.3} v={RN1.h0} name="h0" color="#dbeafe" cs={0.3} />
      <Arr a={[-4.85, y]} b={[-3.85, y]} color={COL.slate} />
      {t >= 0.4 && <Node x={-3.2} y={y} w={1.2} h={0.6} label="cell" color={COL.blu} fill="#dbeafe" />}
      <Vec x={-3.35} top={-0.9} v={RN1.x} name="x1" color="#fee2e2" cs={0.3} />
      <Arr a={[-3.2, -0.88]} b={[-3.2, y - 0.32]} color={COL.red} />
      {t >= 1.8 && <Arr a={[-2.6, y]} b={[-2.05, y]} color={COL.org} />}
      <Vec x={-2.0} top={y + 0.3} v={RN1.h} name="h1" color="#ffedd5" cs={0.3} show={t >= 1.8} />
      {t >= 3.0 && <Arr a={[-1.65, y]} b={[-1.25, y]} color={COL.org} />}
      {t >= 3.0 && <Node x={-0.6} y={y} w={1.2} h={0.6} label="cell" color={COL.blu} fill="#dbeafe" />}
      <Vec x={-0.75} top={-0.9} v={RN2.x} name="x2" color="#fee2e2" cs={0.3} show={t >= 3.0} />
      {t >= 3.0 && <Arr a={[-0.6, -0.88]} b={[-0.6, y - 0.32]} color={COL.red} />}
      {t >= 4.6 && <Arr a={[0.02, y]} b={[0.4, y]} color={COL.org} />}
      <Vec x={0.45} top={y + 0.3} v={RN2.h} name="h2" color="#ffedd5" cs={0.3} show={t >= 4.6} />
      <StepCard position={[CX, 0.3, 0]} tone="blue" title="step 2 reuses the same numbers" {...F} rows={[
        <>h = {sp(COL.blu, arr(RN2.h0))}, x = {sp(COL.red, arr(RN2.x))}</>,
        <>W h = {arr(RN2.wh)}</>,
        <>U x = {arr(RN2.ux)}</>,
        <>z = {arr(RN2.z)}</>,
        <>h = tanh(z) = {sp(COL.org, arr(RN2.h))}</>,
        <>{sp(COL.red, '10')} numbers, however many steps</>]} />
    </group>
  );
}
function RnGen() {
  return (
    <ShapeScene title="the general view" tone="blue"
      flow={[{ label: 'x', sub: '(B, T, 2)' }, { label: 'recurrent cell', layer: true, sub: 'one cell, T times' }, { label: 'h', sub: '(B, T, 2)' }]}
      bars={[{ name: 'RNN(2, 2)', v: RN_PARAMS.rnn }, { name: 'GRU(2, 2)', v: RN_PARAMS.gru }, { name: 'LSTM(2, 2)', v: RN_PARAMS.lstm }, { name: 'LSTM 128 → 256', v: real('LSTM'), color: COL.red }]}
      rows={[
        <>PyTorch keeps two bias vectors:</>,
        <>RNN 2×(2+2) + 2×2 = {sp(COL.blu, String(RN_PARAMS.rnn))}</>,
        <>(our hand step has one: {RN_PARAMS.hand})</>,
        <>GRU: 3 blocks = {sp(COL.blu, String(RN_PARAMS.gru))}</>,
        <>LSTM: 4 blocks = {sp(COL.blu, String(RN_PARAMS.lstm))}</>,
        <>LSTM 128→256 = {sp(COL.red, big(real('LSTM')))}</>,
        <>GRU 128→256 = {sp(COL.red, big(real('GRU')))}</>,
        <>T = 5 or 500: the same numbers</>]} />
  );
}
export function RecurrentMovie() {
  return <Mv<RnK> keys={['hand', 'two', 'gen']} dur={{ hand: dur(10), two: dur(6, 0.8, 3.4), gen: dur(8) }}
    cap={{ hand: '1 · One step: W h + U x + b, then tanh', two: '2 · Step two reuses the very same numbers', gen: '3 · Gates multiply the count: 1, 3 or 4 blocks' }}
    names={{ hand: '1 by hand', two: '2 two steps', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <RnHand /> : k === 'two' ? <RnTwo /> : <RnGen />)} />;
}

/* ================= 7. attention ================= */
type AtK = 'hand' | 'mask' | 'gen';
function AtHand() {
  const t = useSceneTime(), cs = 0.38, top = 1.6, q = AT_Q[2], d = AT.words;
  return (
    <group>
      {d.map((w, i) => <Label key={w} position={[-5.0, top - (i + 0.5) * cs, 0.1]} size={0.13} color={i === 2 ? COL.red : COL.slate} anchorX="right">{w}</Label>)}
      <Mat x={-4.9} top={top} m={AT.X} cs={cs} name="X" />
      <Mat x={-3.6} top={top} m={AT_Q} cs={cs} name="Q" hi={t >= 1.4 ? 2 : undefined} show={t >= 0.9} />
      <Mat x={-2.4} top={top} m={AT_K} cs={cs} name="K" show={t >= 1.8} />
      <Mat x={-1.2} top={top} m={AT_V} cs={cs} name="V" show={t >= 2.2} />
      <Label position={[-3.6, 0.3, 0.1]} size={0.12} color={COL.slate}>scores for “sat”</Label>
      <Cells x={-4.4} top={0.15} cs={0.45} g={[AT_S[2]]} mode="div" m={3} numSize={0.13} reveal={() => t >= 4.6} />
      <Label position={[-2.0, 0.3, 0.1]} size={0.12} color={COL.slate}>weights</Label>
      <Cells x={-2.65} top={0.15} cs={0.45} g={[AT_ROW.w]} mode="div" m={1} numSize={0.13} reveal={() => t >= 6.2} />
      <Label position={[-0.1, 0.3, 0.1]} size={0.12} color={COL.slate}>out</Label>
      <Cells x={-0.55} top={0.15} cs={0.45} g={[AT_OUT]} mode="div" m={2} numSize={0.13} reveal={() => t >= 7.0} />
      {d.map((w, i) => <Label key={w} position={[-3.7 + i * 0.45, -0.5, 0.1]} size={0.11} color={COL.slate}>{w}</Label>)}
      {t >= 8.0 && <Label position={[-2.2, -1.1, 0.1]} size={0.14} color={COL.org}>“sat” reads a mix of all three words’ values</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="violet" title="one word reads: “sat”" {...F} rows={[
        <>x = {arr(AT.X[2])}, q = {sp(COL.red, arr(q))}</>,
        <>the {terms(q, AT_K[0])} = {sp(COL.vio, n2(AT_RAW[2][0]))}</>,
        <>cat {terms(q, AT_K[1])} = {sp(COL.vio, n2(AT_RAW[2][1]))}</>,
        <>sat {terms(q, AT_K[2])} = {sp(COL.vio, n2(AT_RAW[2][2]))}</>,
        <>÷ √{AT_D} ({n2(AT_SQ)}) = {sp(COL.vio, arr(AT_S[2]))}</>,
        <>e^ {arr(AT_ROW.e)} Σ {n2(AT_ROW.sum)}</>,
        <>w = {sp(COL.grn, arr(AT_ROW.w))}</>,
        <>out = Σ w·v = {sp(COL.org, arr(AT_OUT))}</>,
        <>params 4×(2×2+2) = {sp(COL.red, String(AT_PARAMS.toy))}</>,
        <>shape (3, 2) → (3, 2)</>]} />
    </group>
  );
}
function heat(g: number[][], x: number, top: number, title: string, color: string, causal: boolean) {
  const cs = 0.62;
  return (
    <group>
      <Label position={[x + 0.93, top + 0.55, 0.1]} size={0.13} color={color}>{title}</Label>
      {AT.words.map((w, j) => <Label key={w} position={[x + (j + 0.5) * cs, top + 0.2, 0.1]} size={0.12} color={COL.slate}>{w}</Label>)}
      {AT.words.map((w, i) => <Label key={w} position={[x - 0.1, top - (i + 0.5) * cs, 0.1]} size={0.12} color={i === 2 ? COL.red : COL.slate} anchorX="right">{w}</Label>)}
      <Cells x={x} top={top} cs={cs} g={g} mode="div" m={1} numSize={0.14} color={(v, i, j) => (causal && j > i ? OFF : divCol(v, 1))} />
      <Outline x={x - 0.02} y={top - 3 * cs - 0.02} w={cs * 3 + 0.04} h={cs + 0.04} color={COL.red} width={2.6} z={0.14} />
    </group>
  );
}
function AtMask() {
  const t = useSceneTime(), w1 = softmax(AT_S[1].slice(0, 2));
  return (
    <group>
      {heat(AT_W_FREE, -4.5, 1.4, 'free: all read all', COL.vio, false)}
      {t >= 3.2 && heat(AT_W_CAUSAL, -1.8, 1.4, 'causal: no peeking', COL.red, true)}
      <Label position={[-3.1, -1.0, 0.1]} size={0.12} color={COL.slate}>rows = who reads, columns = whom they read</Label>
      <StepCard position={[CX, 0.3, 0]} tone="violet" title="the mask, row by row" times={[0.6, 1.8, 3.2, 4.4, 5.6, 6.8]} rows={[
        <>free “sat” = {sp(COL.vio, arr(AT_W_FREE[2]))}</>,
        <>free “the” = {sp(COL.vio, arr(AT_W_FREE[0]))}</>,
        <>causal: future score → −∞</>,
        <>“cat” sees (the, cat) only:</>,
        <>{arr(AT_S[1].slice(0, 2))} → {sp(COL.red, arr(w1.w))}</>,
        <>e^−∞ = 0; each row sums to 1</>]} />
    </group>
  );
}
function AtGen() {
  return (
    <ShapeScene title="the general view" tone="violet"
      flow={[{ label: 'x', sub: '(B, T, d)' }, { label: 'Attention(d, h)', layer: true, sub: '4 projections' }, { label: 'y', sub: '(B, T, d)' }]}
      bars={[{ name: 'attention d = 2', v: AT_PARAMS.toy }, { name: 'attention d = 512', v: AT_PARAMS.real, color: COL.red }]}
      rows={[
        <>projections: Q, K, V and output</>,
        <>each is d×d plus d biases</>,
        <>d = 2: 4×(4 + 2) = {sp(COL.blu, String(AT_PARAMS.toy))}</>,
        <>d = 512: 4×(512² + 512)</>,
        <>= {sp(COL.red, big(AT_PARAMS.real))}</>,
        <>heads split d: count unchanged</>,
        <>T = 3 or 3,000: same numbers</>]} />
  );
}
export function AttnLayerMovie() {
  void P; void R; void RowHi; void Seg;
  return <Mv<AtK> keys={['hand', 'mask', 'gen']} dur={{ hand: dur(10), mask: 10.5, gen: dur(7) }}
    cap={{ hand: '1 · One word scores, softens and mixes the words', mask: '2 · Free against causal: a grid of weights', gen: '3 · Four d × d projections, any length' }}
    names={{ hand: '1 by hand', mask: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <AtHand /> : k === 'mask' ? <AtMask /> : <AtGen />)} />;
}

/* ================= 8. batch norm against layer norm ================= */
type NmK = 'bn' | 'ln' | 'cmp';
const EX = ['example 1', 'example 2', 'example 3'], FE = ['a', 'b', 'c'];
function NormBase({ ox, show, sel, kind }: { ox: number; show: (i: number, j: number) => boolean; sel: number; kind: 'bn' | 'ln' }) {
  const cs = 0.55, top = 1.4, out = kind === 'bn' ? BN_OUT : LN_OUT, col = kind === 'bn' ? COL.blu : COL.grn;
  return (
    <group>
      <Label position={[-4.1, top + 0.55, 0.1]} size={0.13} color={COL.slate}>batch of 3 examples × 3 features</Label>
      {FE.map((f, j) => <Label key={f} position={[-4.6 + (j + 0.5) * cs, top + 0.2, 0.1]} size={0.12} color={COL.slate}>{f}</Label>)}
      {EX.map((e, i) => <Label key={e} position={[-4.7, top - (i + 0.5) * cs, 0.1]} size={0.11} color={COL.slate} anchorX="right">{e}</Label>)}
      <Cells x={-4.6} top={top} cs={cs} g={NB.X} mode="div" m={8} numSize={0.15} />
      {kind === 'bn' ? <Tint x={-4.6} top={top} cs={cs} r={0} c={sel} h={3} w={1} color={col} /> : <Tint x={-4.6} top={top} cs={cs} r={sel} c={0} h={1} w={3} color={col} />}
      <Sym at={[-2.7, top - 1.5 * cs]} size={0.3}>→</Sym>
      <Label position={[ox + 0.8, top + 0.55, 0.1]} size={0.13} color={col}>{kind === 'bn' ? 'BatchNorm output' : 'LayerNorm output'}</Label>
      <Cells x={ox} top={top} cs={cs} g={out} mode="div" m={1.6} numSize={0.14} reveal={show} />
    </group>
  );
}
function normRows(a: number[], st: { m: number; v: number; s: number; z: number[] }, what: string): ReactNode[] {
  const sq = a.reduce((s, x) => s + (x - st.m) ** 2, 0);
  return [
    <>{what} = {sp(COL.blu, arr(a))}</>,
    <>mean ({a.map(n2).join('+')})/3 = {sp(COL.slate, n2(st.m))}</>,
    <>squares {a.map((x) => n2(r2((x - st.m) ** 2))).join(' + ')} = {n2(r2(sq))}</>,
    <>var = {n2(r2(sq))} / 3 = {sp(COL.slate, n2(st.v))}</>,
    <>std = √({n2(st.v)} + 10⁻⁵) = {sp(COL.slate, n2(st.s))}</>,
    ...a.map((x, i) => <>({n2(x)} − {n2(st.m)}) / {n2(st.s)} = {sp(COL.org, n2(st.z[i]))}</>),
  ];
}
function NormBn() {
  const t = useSceneTime(), a = NB.X.map((r) => r[0]);
  return (
    <group>
      <NormBase ox={-2.2} sel={0} kind="bn" show={(i, j) => j === 0 && t >= 4.6 + i * 0.8} />
      <Label position={[-3.3, -0.7, 0.1]} size={0.14} color={COL.blu}>one column = one feature, across the batch</Label>
      <StepCard position={[CX, 0.3, 0]} tone="blue" title="BatchNorm, feature a" {...F} rows={[
        ...normRows(a, BN_COLS[0], 'a'),
        <>y = γ·z + β, γ = 1, β = 0</>,
        <>params γ, β: 3 + 3 = {sp(COL.red, String(NORM_PARAMS.bn))}</>]} />
    </group>
  );
}
function NormLn() {
  const t = useSceneTime(), a = NB.X[0];
  return (
    <group>
      <NormBase ox={-2.2} sel={0} kind="ln" show={(i, j) => i === 0 && t >= 4.6 + j * 0.8} />
      <Label position={[-3.3, -0.7, 0.1]} size={0.14} color={COL.grn}>one row = one example, across its features</Label>
      <StepCard position={[CX, 0.3, 0]} tone="green" title="LayerNorm, example 1" {...F} rows={[
        ...normRows(a, LN_ROWS[0], 'row'),
        <>y = γ·z + β, γ = 1, β = 0</>,
        <>no batch needed, also at test time</>]} />
    </group>
  );
}
function NormCmp() {
  const t = useSceneTime(), cs = 0.5, top = 1.5;
  const stripes = (kind: 'bn' | 'ln', x: number) => [0, 1, 2].map((k) => <Tint key={k} x={x} top={top} cs={cs} r={kind === 'bn' ? 0 : k} c={kind === 'bn' ? k : 0} h={kind === 'bn' ? 3 : 1} w={kind === 'bn' ? 1 : 3} color={['#2563eb', '#16a34a', '#ea580c'][k]} opacity={0.22} />);
  return (
    <group>
      <Label position={[-4.0, top + 0.35, 0.1]} size={0.13} color={COL.blu}>BatchNorm: columns</Label>
      <Cells x={-5.2} top={top} cs={cs} g={BN_OUT} mode="div" m={1.6} numSize={0.14} />{stripes('bn', -5.2)}
      <Label position={[-1.3, top + 0.35, 0.1]} size={0.13} color={COL.grn}>LayerNorm: rows</Label>
      <Cells x={-2.4} top={top} cs={cs} g={LN_OUT} mode="div" m={1.6} numSize={0.14} />{stripes('ln', -2.4)}
      {t >= 3.4 && (
        <group>
          <Label position={[-3.8, -0.22, 0.1]} size={0.12} color={COL.slate}>example 1 after swapping example 3 (10, 1, 5): before above, after below</Label>
          <Cells x={-5.2} top={-0.42} cs={cs} g={[BN_OUT[0], BN_OUT2[0]]} mode="div" m={1.6} numSize={0.14} reveal={(i) => i === 0 || t >= 5.0} />
          <Cells x={-2.4} top={-0.42} cs={cs} g={[LN_OUT[0], LN_OUT2[0]]} mode="div" m={1.6} numSize={0.14} reveal={(i) => i === 0 || t >= 5.0} />
        </group>
      )}
      <StepCard position={[CX, 0.3, 0]} tone="slate" title="same formula, other axis" times={[0.6, 1.4, 3.4, 4.2, 5.0, 5.8, 6.8, 7.6]} rows={[
        <>BN: stats from the {sp(COL.blu, 'batch')}</>,
        <>LN: stats from {sp(COL.grn, 'one example')}</>,
        <>swap example 3 → (10, 1, 5)</>,
        <>BN ex. 1 {arr(BN_OUT[0])}</>,
        <>  → {sp(COL.red, arr(BN_OUT2[0]))} moved</>,
        <>LN ex. 1 {sp(COL.grn, arr(LN_OUT2[0]))} same</>,
        <>BN also keeps running mean, var</>,
        <>LayerNorm(512): {sp(COL.red, big(NORM_PARAMS.real))} params</>]} />
    </group>
  );
}
export function NormMovie() {
  void mean; void LN_OUT2; void AT_W_CAUSAL;
  return <Mv<NmK> keys={['bn', 'ln', 'cmp']} dur={{ bn: dur(12), ln: dur(12), cmp: 11.4 }}
    cap={{ bn: '1 · BatchNorm: one feature across the three examples', ln: '2 · LayerNorm: one example across its three features', cmp: '3 · Same batch, two axes, and what a new batch does' }}
    names={{ bn: '1 BatchNorm by hand', ln: '2 LayerNorm by hand', cmp: '3 side by side' }} render={(k) => (k === 'bn' ? <NormBn /> : k === 'ln' ? <NormLn /> : <NormCmp />)} />;
}
