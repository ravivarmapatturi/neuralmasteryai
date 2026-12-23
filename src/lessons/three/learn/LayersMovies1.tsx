/**
 * Layer-tour story movies, part 1: linear, activation, embedding, convolution. Every movie plays: the arithmetic on one tiny
 * tensor, then the picture, then the general view (shapes and real-size parameter counts). Numbers: layersStoryData.ts.
 */
import {
  Arr, Axes, Cells, COL, CX, Curve, Dot, Label, Mat, Mv, Node, Outline, R, RowHi, Seg, ShapeScene, StepCard, Sym, Vec, Win, arr, dur, n2, sp, terms, useSceneTime, type Bx,
} from './LayersKit';
import {
  ACT, ACT_OUT, COLLAPSE, CV, CV_LEN, CV_LONG_LEN, CV_OUT, E, EMB_OUT, IDS, LIN, LIN_BATCH, LIN_DOT, P, STACK2, VOCAB, Y, big, r2, real, ONEHOT,
} from './layersStoryData';

const F = { from: 0.6, gap: 0.8 };
const OFF = '#e2e8f0';

/* ================= 1. linear ================= */
type LinK = 'hand' | 'net' | 'gen';
function LinHand() {
  const t = useSceneTime(), cs = 0.42, top = 1.55, hi = t < 3.7 ? 0 : 1, rv = (t >= 3.0 ? 1 : 0) + (t >= 5.4 ? 1 : 0);
  const [d0, d1] = LIN_DOT;
  return (
    <group>
      <Mat x={-5.3} top={top} m={LIN.W} cs={cs} name="W  (2×3)" hi={t >= 0.9 ? hi : undefined} />
      <Sym at={[-3.82, top - cs]}>×</Sym>
      <Vec x={-3.6} top={top} v={LIN.x} cs={cs} name="x  (3)" color="#dbeafe" />
      <Sym at={[-3.05, top - cs]}>+</Sym>
      <Vec x={-2.85} top={top} v={LIN.b} cs={cs} name="b  (2)" color="#f1f5f9" />
      {t >= 0.9 && <RowHi x={-2.85} top={top} cs={cs} w={cs} i={hi} />}
      <Sym at={[-2.3, top - cs]}>=</Sym>
      <Vec x={-2.05} top={top} v={Y} cs={cs} name="y  (2)" color="#ffedd5" rev={rv} />
      <Label position={[-3.3, -0.1, 0.1]} size={0.14} color={COL.slate}>one row of W meets the whole x, then its own bias</Label>
      {t >= 8.2 && <Label position={[-3.3, -0.6, 0.1]} size={0.15} color={COL.org}>8 numbers are learned: 6 in W, 2 in b</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="blue" title="Linear(3, 2), by hand" {...F} rows={[
        <>x = {sp(COL.blu, arr(LIN.x))}</>,
        <>y1 {terms(LIN.W[0], LIN.x)}</>,
        <>   = {sp(COL.slate, n2(d0))}</>,
        <>   {n2(d0)} {LIN.b[0] < 0 ? '−' : '+'} {n2(Math.abs(LIN.b[0]))} = {sp(COL.org, n2(Y[0]))}</>,
        <>y2 {terms(LIN.W[1], LIN.x)}</>,
        <>   = {sp(COL.slate, n2(d1))}</>,
        <>   {n2(d1)} {LIN.b[1] < 0 ? '−' : '+'} {n2(Math.abs(LIN.b[1]))} = {sp(COL.org, n2(Y[1]))}</>,
        <>y = {sp(COL.org, arr(Y))}</>,
        <>shape (3) → (2)</>,
        <>params 3×2 + 2 = {sp(COL.red, String(P.linear(3, 2)))}</>]} />
    </group>
  );
}
function LinNet() {
  const t = useSceneTime(), xi: [number, number][] = [[-4.6, 1.2], [-4.6, 0.2], [-4.6, -0.8]], xo: [number, number][] = [[-1.4, 0.7], [-1.4, -0.3]];
  const col = (w: number) => (w >= 0 ? COL.org : COL.blu);
  return (
    <group>
      {xo.map((o, k) => {
        const at = 1.0 + k * 3.2, on = t >= at;
        return xi.map((p, j) => {
          const f = k === 0 ? 0.25 : 0.42, w = LIN.W[k][j];
          return on ? (
            <group key={`${k}${j}`}>
              <Seg a={p} b={o} color={col(w)} width={Math.abs(w) * 2 + 0.8} z={0.05} />
              <Label position={[p[0] + (o[0] - p[0]) * f, p[1] + (o[1] - p[1]) * f + 0.07, 0.12]} size={0.11} color={col(w)}>{n2(w)}</Label>
            </group>
          ) : null;
        });
      })}
      {xi.map((p, j) => <group key={j}><Dot p={p} r={0.21} color="#dbeafe" z={0.1} /><Label position={[p[0], p[1], 0.16]} size={0.13} color={COL.ink}>{n2(LIN.x[j])}</Label></group>)}
      {xo.map((o, k) => (
        <group key={k}>
          <Dot p={o} r={0.23} color={t >= 2.4 + k * 3.2 ? '#ffedd5' : '#f1f5f9'} z={0.1} />
          {t >= 2.4 + k * 3.2 && <Label position={[o[0], o[1], 0.16]} size={0.13} color={COL.ink}>{n2(Y[k])}</Label>}
          <Label position={[o[0] + 0.55, o[1], 0.12]} size={0.11} color={COL.slate} anchorX="left">{`+ b = ${n2(LIN.b[k])}`}</Label>
        </group>
      ))}
      <Label position={[-4.6, 1.75, 0.1]} size={0.13} color={COL.slate}>3 inputs</Label>
      <Label position={[-1.4, 1.75, 0.1]} size={0.13} color={COL.slate}>2 outputs</Label>
      <Label position={[-3.0, -1.5, 0.1]} size={0.13} color={COL.slate}>orange = positive weight, blue = negative, thicker = bigger</Label>
      <StepCard position={[CX, 0.3, 0]} tone="blue" title="the same arithmetic, drawn" {...F} rows={[
        '3 inputs, 2 outputs',
        'every input reaches every output',
        <>so {sp(COL.blu, '3 × 2 = 6')} weights (lines)</>,
        <>plus {sp(COL.slate, '2')} biases (one per output)</>,
        <>{sp(COL.red, '8')} learned numbers in all</>,
        <>output 1 = {sp(COL.org, n2(Y[0]))}, output 2 = {sp(COL.org, n2(Y[1]))}</>]} />
    </group>
  );
}
function LinGen() {
  return (
    <ShapeScene title="the general view" tone="blue" gap={0.8}
      flow={[{ label: 'x', sub: '(B, 3)' }, { label: 'Linear(3, 2)', layer: true, sub: '8 params' }, { label: 'y', sub: '(B, 2)' }]}
      bars={[{ name: 'Linear 3 → 2', v: P.linear(3, 2) }, { name: 'Linear 512 → 256', v: real('Linear') }, { name: 'Linear 1024 → 4096', v: P.linear(1024, 4096), color: COL.red }]}
      rows={[
        <>a batch of 2 rows:</>,
        <>(1, 2, −1) → {sp(COL.org, arr(LIN_BATCH[0]))}</>,
        <>(0, 1, 2) → {sp(COL.org, arr(LIN_BATCH[1]))}</>,
        <>same W and b for every row</>,
        <>params do not depend on B</>,
        <>d_in·d_out + d_out</>,
        <>512×256 + 256 = {sp(COL.red, big(real('Linear')))}</>,
        <>1024×4096 + 4096 = {sp(COL.red, big(P.linear(1024, 4096)))}</>]} />
  );
}
export function LinearMovie() {
  return <Mv<LinK> keys={['hand', 'net', 'gen']} dur={{ hand: dur(10), net: dur(6, 0.8, 3.4), gen: dur(8) }}
    cap={{ hand: '1 · One row of W meets the whole x, then adds its bias', net: '2 · Six lines and two biases, drawn', gen: '3 · Any batch size, the same 8 numbers' }}
    names={{ hand: '1 by hand', net: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <LinHand /> : k === 'net' ? <LinNet /> : <LinGen />)} />;
}

/* ================= 2. activation ================= */
type ActK = 'hand' | 'curve' | 'why';
const FORM = ['max(0, z)', '1 / (1 + e^−z)', '(e^z − e^−z) / (e^z + e^−z)', 'z × sigmoid(z)'];
function ActHand() {
  const t = useSceneTime(), cs = 0.46, top = 1.1, th = [1.4, 3.0, 3.8, 4.6];
  const e2 = r2(Math.exp(2)), em2 = r2(Math.exp(-2));
  return (
    <group>
      <Label position={[-3.1, 2.1, 0.1]} size={0.13} color={COL.slate}>the same two numbers, pushed through four activations</Label>
      <Label position={[-3.85, 1.55, 0.1]} size={0.15} color={COL.ink} anchorX="right">z</Label>
      <Cells x={-3.6} top={1.78} cs={cs} g={[Y]} mode="div" m={2.5} numSize={0.13} />
      {ACT_OUT.map((a, i) => (
        <group key={a.name}>
          <Label position={[-3.85, top - i * cs - cs / 2, 0.1]} size={0.14} color={ACT[i].c} anchorX="right">{a.name}</Label>
          <Cells x={-3.6} top={top - i * cs} cs={cs} g={[a.out]} mode="div" m={2.5} numSize={0.13} reveal={() => t >= th[i]} />
          {t >= th[i] && <Label position={[-2.55, top - i * cs - cs / 2, 0.1]} size={0.115} color={ACT[i].c} anchorX="left">{FORM[i]}</Label>}
        </group>
      ))}
      {t >= 6.4 && <Label position={[-3.1, -1.0, 0.1]} size={0.15} color={COL.org}>shape (2) in, shape (2) out, nothing learned</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="amber" title="four activations on z" {...F} rows={[
        <>z = {sp(COL.blu, arr(Y))}</>,
        <>ReLU    → {sp(COL.org, arr(ACT_OUT[0].out))}</>,
        <>sig(2)  1/(1+{n2(em2)}) = {sp(COL.blu, n2(ACT_OUT[1].out[0]))}</>,
        <>sig(−2) 1/(1+{n2(e2)}) = {sp(COL.blu, n2(ACT_OUT[1].out[1]))}</>,
        <>tanh    → {sp(COL.grn, arr(ACT_OUT[2].out))}</>,
        <>SiLU    {n2(Y[0])}×{n2(ACT_OUT[1].out[0])}, {n2(Y[1])}×{n2(ACT_OUT[1].out[1])}</>,
        <>        = {sp(COL.vio, arr(ACT_OUT[3].out))}</>,
        <>params 0, shape unchanged</>]} />
    </group>
  );
}
function ActCurve() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.6, w: 5.8, h: 3.3, xr: [-3, 3], yr: [-1.5, 2.5] };
  const X = (v: number) => b.x0 + ((v + 3) / 6) * b.w, Yp = (v: number) => b.y0 + ((v + 1.5) / 4) * b.h;
  return (
    <group>
      <Axes b={b} title="same inputs z = 2 and z = −2 on each curve" xl="z" xt={[-3, -2, -1, 0, 1, 2, 3]} yt={[-1, 0, 1, 2]} ts={0.11}>
        {ACT.map((a) => <Curve key={a.name} b={b} f={a.f} color={a.c} width={2.6} />)}
        <Seg a={[X(2), b.y0]} b={[X(2), b.y0 + b.h]} color="#cbd5e1" width={1} dashed />
        <Seg a={[X(-2), b.y0]} b={[X(-2), b.y0 + b.h]} color="#cbd5e1" width={1} dashed />
      </Axes>
      {ACT.map((a, k) => t >= 1.2 + k * 1.2 && [2, -2].map((z) => <Dot key={z} p={[X(z), Yp(a.f(z))]} r={0.08} color={a.c} z={0.14} />))}
      {ACT.map((a, k) => <Label key={a.name} position={[X(1.3), Yp(-0.4 - k * 0.27), 0.1]} size={0.12} color={a.c} anchorX="left">{a.name}</Label>)}
      <StepCard position={[CX, 0.3, 0]} tone="amber" title="what each curve does" {...F} rows={[
        'a dot = one of the two inputs',
        'its height = the number we computed',
        <>{sp(ACT[0].c, 'ReLU')}: 0 on the left, a line on the right</>,
        <>{sp(ACT[1].c, 'sigmoid')}: squeezed into 0 … 1</>,
        <>{sp(ACT[2].c, 'tanh')}: squeezed into −1 … 1</>,
        <>{sp(ACT[3].c, 'SiLU')}: smooth, a small dip below 0</>]} />
    </group>
  );
}
function ActWhy() {
  const C = COLLAPSE;
  return (
    <ShapeScene title="why a layer needs one" tone="amber"
      flow={[{ label: 'x', sub: '(3)' }, { label: 'W1', layer: true, sub: '(2×3)' }, { label: 'W2', layer: true, sub: '(2×2)' }, { label: 'y', sub: '(2)' }]}
      rows={[
        <>drop the biases, W2 = {sp(COL.slate, '[[1, 0.5], [−1, 1]]')}</>,
        <>W1 x = {sp(COL.blu, arr(C.lin))}</>,
        <>W2 (W1 x) = {sp(COL.org, arr(C.two))}</>,
        <>one matrix W2·W1 x = {sp(COL.org, arr(C.one))}</>,
        <>two layers collapsed into one</>,
        <>put ReLU in the middle:</>,
        <>ReLU(W1 x) = {sp(COL.blu, arr(C.lin.map((v) => Math.max(0, v))))}</>,
        <>W2 (…) = {sp(COL.red, arr(C.relu))}  not the same</>]} />
  );
}
export function ActivationMovie() {
  void STACK2;
  return <Mv<ActK> keys={['hand', 'curve', 'why']} dur={{ hand: dur(8), curve: dur(6, 0.8, 5.6), why: dur(8) }}
    cap={{ hand: '1 · Four activations on the same two numbers', curve: '2 · The same numbers as dots on four curves', why: '3 · Without one, two layers are secretly one' }}
    names={{ hand: '1 by hand', curve: '2 the curves', why: '3 why we need it' }} render={(k) => (k === 'hand' ? <ActHand /> : k === 'curve' ? <ActCurve /> : <ActWhy />)} />;
}

/* ================= 3. embedding ================= */
type EmbK = 'hand' | 'onehot' | 'gen';
function EmbHand() {
  const t = useSceneTime(), cs = 0.36, top = 1.55, sel = t < 3.0 ? IDS[0] : IDS[1], rv = (t >= 2.2 ? 1 : 0) + (t >= 3.8 ? 1 : 0);
  const rowY = (i: number) => top - (i + 0.5) * cs;
  return (
    <group>
      <Label position={[-3.6, top + 0.35, 0.1]} size={0.13} color={COL.slate}>the table E, one row per word (5 × 3)</Label>
      {VOCAB.map((w, i) => <Label key={w} position={[-4.55, rowY(i), 0.1]} size={0.13} color={i === sel ? COL.red : COL.slate} anchorX="right">{`${i} ${w}`}</Label>)}
      <Cells x={-4.4} top={top} cs={cs} g={E} mode="div" m={1} numSize={0.115} />
      {t >= 0.9 && <Outline x={-4.42} y={top - (sel + 1) * cs - 0.02} w={cs * 3 + 0.04} h={cs + 0.04} color={COL.red} width={2.8} z={0.14} />}
      {t >= 1.5 && <Arr a={[-3.3, rowY(sel)]} b={[-1.95, top - 0.1 - ((t < 3.0 ? 0 : 1) + 0.5) * cs]} color={COL.red} />}
      <Label position={[-1.2, top + 0.35, 0.1]} size={0.13} color={COL.slate}>output (2, 3)</Label>
      <Cells x={-1.9} top={top - 0.1} cs={cs} g={EMB_OUT} mode="div" m={1} numSize={0.115} reveal={(i) => i < rv} />
      <Label position={[-4.0, -0.55, 0.1]} size={0.14} color={COL.slate}>ids (3, 4)  =  “not good”</Label>
      {t >= 6.4 && <Label position={[-3.0, -1.1, 0.1]} size={0.14} color={COL.org}>a number goes in, a row of 3 numbers comes out</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="teal" title="Embedding(5, 3), by hand" {...F} rows={[
        <>ids = {sp(COL.red, '(3, 4)')} “not good”</>,
        <>id 3 → row 3 of E</>,
        <>   = {sp(COL.org, arr(EMB_OUT[0]))}</>,
        <>id 4 → row 4 of E</>,
        <>   = {sp(COL.org, arr(EMB_OUT[1]))}</>,
        <>(0,0,0,1,0) × E = row 3</>,
        <>shape (2) → (2, 3)</>,
        <>params 5×3 = {sp(COL.red, String(P.embedding(5, 3)))}</>]} />
    </group>
  );
}
function EmbOneHot() {
  const t = useSceneTime(), cs = 0.4, sel = IDS[0], oh = ONEHOT(sel);
  return (
    <group>
      <Label position={[-4.3, 0.65, 0.1]} size={0.12} color={COL.slate}>one-hot of id 3</Label>
      <Cells x={-5.3} top={0.5} cs={cs} g={[oh]} mode="div" m={1} numSize={0.13} />
      <Sym at={[-3.0, 0.3]}>×</Sym>
      <Label position={[-2.0, 1.8, 0.1]} size={0.12} color={COL.slate}>E (5 × 3)</Label>
      <Cells x={-2.7} top={1.65} cs={0.38} g={E} mode="div" m={1} numSize={0.115} />
      {t >= 1.6 && VOCAB.map((_, i) => (i === sel ? null : <R key={i} x={-2.7} y={1.65 - (i + 1) * 0.38} w={1.14} h={0.38} color={OFF} opacity={Math.min(0.85, (t - 1.6) * 0.7)} z={0.12} />))}
      <Outline x={-2.72} y={1.65 - (sel + 1) * 0.38 - 0.02} w={1.18} h={0.42} color={COL.red} width={2.8} z={0.16} />
      <Sym at={[-1.3, 0.3]}>=</Sym>
      <Label position={[-0.35, 0.65, 0.1]} size={0.12} color={COL.slate}>row 3</Label>
      <Cells x={-1.0} top={0.5} cs={cs} g={[E[sel]]} mode="div" m={1} numSize={0.13} reveal={() => t >= 3.2} />
      {t >= 4.6 && <Label position={[-3.1, -0.85, 0.1]} size={0.14} color={COL.org}>only the 1 matters, so code skips the multiplying and reads row 3</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="teal" title="a lookup is a one-hot product" {...F} rows={[
        'a word is a row number',
        'as a one-hot: a 1 in that place',
        'the 1 selects one row of E',
        'every zero wipes out its row',
        'so we just read the row',
        'rows are learned like weights']} />
    </group>
  );
}
function EmbGen() {
  return (
    <ShapeScene title="the general view" tone="teal"
      flow={[{ label: 'ids', sub: '(B, T) whole numbers' }, { label: 'Embedding(V, d)', layer: true, sub: 'V×d params' }, { label: 'vectors', sub: '(B, T, d)' }]}
      bars={[{ name: 'Embedding 5 × 3', v: P.embedding(5, 3) }, { name: 'Linear 512 → 256', v: real('Linear') }, { name: 'Embedding 32,000 × 512', v: real('Embedding'), color: COL.red }]}
      rows={[
        <>no multiplying, only reading</>,
        <>cost grows with memory, not maths</>,
        <>5 × 3 = {sp(COL.blu, String(P.embedding(5, 3)))}</>,
        <>32,000 × 512 = {sp(COL.red, big(real('Embedding')))}</>,
        <>often the biggest single tensor</>]} />
  );
}
export function EmbeddingMovie() {
  return <Mv<EmbK> keys={['hand', 'onehot', 'gen']} dur={{ hand: dur(8), onehot: dur(6, 0.8, 3.6), gen: dur(5) }}
    cap={{ hand: '1 · Two ids, two rows of the table', onehot: '2 · Reading a row is a product with a one-hot', gen: '3 · V × d numbers, whatever the sentence length' }}
    names={{ hand: '1 by hand', onehot: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <EmbHand /> : k === 'onehot' ? <EmbOneHot /> : <EmbGen />)} />;
}

/* ================= 4. convolution ================= */
type CvK = 'hand' | 'slide' | 'gen';
const XC = -5.2, CSZ = 0.5;
function CvBase({ pos, rv, show }: { pos: number; rv: number[]; show: boolean }) {
  return (
    <group>
      <Label position={[XC + 1.5, 2.12, 0.1]} size={0.13} color={COL.slate}>signal x (length 6)</Label>
      <Cells x={XC} top={1.85} cs={CSZ} g={[CV.x]} mode="div" m={3} numSize={0.14} />
      {show && <Win x={XC} top={1.85} cs={CSZ} r={0} c={pos} h={1} w={3} />}
      {[0, 1].map((c) => {
        const top = 0.95 - c * 0.75;
        return (
          <group key={c}>
            <Label position={[XC + 0.75, top + 0.14, 0.1]} size={0.12} color={c ? COL.grn : COL.blu}>{`filter ${c + 1}  (+ bias ${n2(CV.b[c])})`}</Label>
            <Cells x={XC} top={top} cs={CSZ} g={[CV.F[c]]} mode="div" m={1} numSize={0.14} color={() => (c ? '#dcfce7' : '#dbeafe')} />
            <Sym at={[-3.35, top - CSZ / 2]} size={0.25}>→</Sym>
            <Label position={[-1.9, top + 0.14, 0.1]} size={0.12} color={COL.slate}>{`out ${c + 1}`}</Label>
            <Cells x={-3.0} top={top} cs={CSZ} g={[CV_OUT[c]]} mode="div" m={3} numSize={0.14} reveal={(_, j) => j < rv[c]} />
            {show && rv[c] > 0 && <Win x={-3.0} top={top} cs={CSZ} r={0} c={Math.min(pos, rv[c] - 1)} h={1} w={1} color={c ? COL.grn : COL.blu} />}
          </group>
        );
      })}
    </group>
  );
}
function CvHand() {
  const t = useSceneTime(), w0 = CV.x.slice(0, 3);
  const [t0, t1] = [CV_OUT[0][0], CV_OUT[1][0]];
  return (
    <group>
      <CvBase pos={0} rv={[t >= 2.2 ? 1 : 0, t >= 5.0 ? 1 : 0]} show />
      {t >= 6.9 && <Label position={[-3.3, -1.45, 0.1]} size={0.14} color={COL.org}>slide the window one place: the same 3 + 3 weights again</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="green" title="Conv1d(1, 2, k=3), by hand" {...F} rows={[
        <>window 1 = {sp(COL.org, arr(w0))}</>,
        <>f1 = {arr(CV.F[0])}</>,
        <>{terms(CV.F[0], w0)} = {sp(COL.blu, n2(t0))}</>,
        <>+ bias {n2(CV.b[0])} → {sp(COL.blu, n2(t0))}</>,
        <>f2 = {arr(CV.F[1])}</>,
        <>{terms(CV.F[1], w0)} = {sp(COL.grn, n2(r2(t1 - CV.b[1])))}</>,
        <>+ bias {n2(CV.b[1])} → {sp(COL.grn, n2(t1))}</>,
        <>(6 − 3)/1 + 1 = {sp(COL.org, String(CV_LEN))} windows</>,
        <>shape (1, 6) → (2, {CV_LEN})</>,
        <>params 2×1×3 + 2 = {sp(COL.red, String(P.conv(1, 2, 3, 1)))}</>]} />
    </group>
  );
}
function CvSlide() {
  const t = useSceneTime(), times = [0.6, 2.1, 3.6, 5.1, 6.6, 7.8];
  const pos = Math.max(0, [2.1, 3.6, 5.1].filter((a) => t >= a).length), rv = Math.min(CV_LEN, pos + (t >= 0.6 ? 1 : 0));
  return (
    <group>
      <CvBase pos={pos} rv={[rv, rv]} show />
      <StepCard position={[CX, 0.3, 0]} tone="green" title="one filter, four positions" times={times} rows={[
        ...Array.from({ length: CV_LEN }, (_, i) => <>{`${i + 1}: ${arr(CV.x.slice(i, i + 3))} → ${n2(CV_OUT[0][i])}, ${n2(CV_OUT[1][i])}`}</>),
        <>the same {sp(COL.red, '8')} numbers every time</>,
        <>so any length works</>]} />
    </group>
  );
}
function CvGen() {
  return (
    <ShapeScene title="the general view" tone="green"
      flow={[{ label: 'x', sub: '(B, 1, 6)' }, { label: 'Conv1d(1, 2, 3)', layer: true, sub: '8 params' }, { label: 'y', sub: `(B, 2, ${CV_LEN})` }]}
      bars={[{ name: 'Conv1d 1 → 2, k3', v: P.conv(1, 2, 3, 1) }, { name: 'Conv2d 3 → 64, k3', v: P.conv(3, 64, 3, 2) }, { name: 'Conv1d 64 → 128, k5', v: P.conv(64, 128, 5, 1), color: COL.red }]}
      rows={[
        <>length 6 → output length {sp(COL.blu, String(CV_LEN))}</>,
        <>length 600 → output length {sp(COL.blu, String(CV_LONG_LEN(600)))}</>,
        <>the weights stay {sp(COL.red, '8')}</>,
        <>out·in·k + out channels</>,
        <>Conv2d(3,64,3): 64×3×9 + 64 = {sp(COL.red, big(P.conv(3, 64, 3, 2)))}</>,
        <>output (n + 2p − k)/s + 1</>]} />
  );
}
export function ConvMovie() {
  return <Mv<CvK> keys={['hand', 'slide', 'gen']} dur={{ hand: dur(10), slide: 11, gen: dur(6) }}
    cap={{ hand: '1 · One window, two filters, by hand', slide: '2 · The window slides: one filter, four positions', gen: '3 · Size depends on the filter, not on the signal' }}
    names={{ hand: '1 by hand', slide: '2 sliding', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <CvHand /> : k === 'slide' ? <CvSlide /> : <CvGen />)} />;
}
void Node;
