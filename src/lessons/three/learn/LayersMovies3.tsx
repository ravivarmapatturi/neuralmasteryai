/**
 * Layer-tour story movies, part 3: dropout, residual connection, output heads, and counting a whole stack.
 * Arithmetic on one tiny tensor first, then the picture, then the general view. Numbers: layersStoryData.ts.
 */
import {
  Arr, Axes, COL, CX, Curve, Dot, Label, Mat, Mv, Node, Op, Outline, Poly, Pulse, R, Seg, ShapeScene, StepCard, Sym, Vec, Wire, arr, dur, n2, sci, sp, terms, tt, useSceneTime, type Bx,
} from './LayersKit';
import {
  BLOCK, BLOCK_TOTAL, DR, DR_MASK, DR_MASKS, DR_MEAN, DR_OUT, DR_SCALE, DR_TRIALS, EMB_REAL, HD, HD_BIN, HD_CE, HD_SOFT, P, RS, RS_DEPTHS, RS_F, RS_PLAIN, RS_RES, RS_SLOPE, RS_Y, STK,
  STK_TOTAL, big, sig,
} from './layersStoryData';

const F = { from: 0.6, gap: 0.8 };
const OFF = '#e2e8f0';

/* ================= 9. dropout ================= */
type DrK = 'hand' | 'units' | 'gen';
function DrHand() {
  const t = useSceneTime(), cs = 0.42, top = 1.5, rv = Math.min(4, Math.max(0, Math.floor((t - 4.2) / 0.5) + 1));
  return (
    <group>
      <Vec x={-5.2} top={top} v={DR.h} cs={cs} name="h (4)" color="#dbeafe" />
      <Sym at={[-4.65, top - 2 * cs]}>×</Sym>
      <Vec x={-4.45} top={top} v={DR_MASK} cs={cs} name="mask" show={t >= 1.4} color="#f1f5f9" />
      {t >= 1.4 && DR_MASK.map((k, i) => <R key={i} x={-4.45} y={top - (i + 1) * cs} w={cs} h={cs} color={k ? '#16a34a' : '#dc2626'} opacity={0.25} z={0.1} />)}
      <Sym at={[-3.85, top - 2 * cs]}>×</Sym>
      {t >= 3.0 && <Label position={[-3.45, top - 2 * cs, 0.1]} size={0.24} color={COL.org}>{n2(DR_SCALE)}</Label>}
      <Sym at={[-3.0, top - 2 * cs]}>=</Sym>
      <Vec x={-2.75} top={top} v={DR_OUT} cs={cs} name="out (4)" color="#ffedd5" rev={rv} />
      <Label position={[-3.4, -0.4, 0.1]} size={0.13} color={COL.slate}>green = kept, red = dropped (a seeded draw)</Label>
      {t >= 7.6 && <Label position={[-3.4, -0.9, 0.1]} size={0.14} color={COL.org}>kept units are doubled to make up for the dropped ones</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="rose" title="Dropout(p = 0.5), by hand" {...F} rows={[
        <>h = {sp(COL.blu, arr(DR.h))}</>,
        <>keep each unit with chance {n2(1 - DR.p)}</>,
        <>mask = {sp(COL.grn, arr(DR_MASK))}</>,
        <>scale 1/(1 − {n2(DR.p)}) = {sp(COL.org, n2(DR_SCALE))}</>,
        <>out = h × mask × {n2(DR_SCALE)}</>,
        <>    = {sp(COL.org, arr(DR_OUT))}</>,
        <>test time: out = h = {arr(DR.h)}</>,
        <>params {sp(COL.red, '0')}, shape (4) → (4)</>]} />
    </group>
  );
}
function DrUnits() {
  const t = useSceneTime(), rows = [...DR_MASKS.map((m, i) => ({ name: `pass ${i + 1}`, m })), { name: 'test', m: [1, 1, 1, 1] }];
  return (
    <group>
      <Label position={[-2.6, 1.85, 0.1]} size={0.13} color={COL.slate}>each training pass draws a new mask; the test pass keeps everything</Label>
      {rows.map((r, k) => {
        const y = 1.2 - k * 0.7, on = t >= 0.8 + k * 1.4, test = k === rows.length - 1;
        return on ? (
          <group key={k}>
            <Label position={[-4.7, y, 0.1]} size={0.13} color={COL.slate} anchorX="right">{r.name}</Label>
            {DR.h.map((h, i) => (
              <group key={i}>
                <Dot p={[-4.2 + i * 0.95, y]} r={0.27} color={r.m[i] ? (test ? '#bfdbfe' : '#bbf7d0') : OFF} z={0.1} />
                <Label position={[-4.2 + i * 0.95, y, 0.16]} size={0.13} color={r.m[i] ? COL.ink : '#94a3b8'}>{r.m[i] ? n2(test ? h : h * DR_SCALE) : '×'}</Label>
              </group>
            ))}
          </group>
        ) : null;
      })}
      <StepCard position={[CX, 0.3, 0]} tone="rose" title="a new mask every pass" {...F} rows={[
        'training: units vanish at random',
        <>pass 1 keeps units {DR_MASKS[0].map((k, i) => (k ? i + 1 : 0)).filter(Boolean).join(', ')}</>,
        <>pass 2 keeps units {DR_MASKS[1].map((k, i) => (k ? i + 1 : 0)).filter(Boolean).join(', ')}</>,
        'kept values are doubled',
        'test: all units, no scaling',
        'no unit can lean on a neighbour']} />
    </group>
  );
}
function DrGen() {
  return (
    <ShapeScene title="the general view" tone="rose"
      flow={[{ label: 'h', sub: '(B, 4)' }, { label: 'Dropout(0.5)', layer: true, sub: '0 params' }, { label: 'h′', sub: '(B, 4)' }]}
      rows={[
        <>average of {big(DR_TRIALS)} random masks</>,
        <>(a seeded draw, approximate):</>,
        <>{sp(COL.org, arr(DR_MEAN))}</>,
        <>h itself: {sp(COL.blu, arr(DR.h))}</>,
        <>the ×2 keeps the average level</>,
        <>no parameters, only a switch:</>,
        <>on in model.train(), off in model.eval()</>]} />
  );
}
export function DropoutMovie() {
  return <Mv<DrK> keys={['hand', 'units', 'gen']} dur={{ hand: dur(8), units: dur(6, 0.8, 4.6), gen: dur(7) }}
    cap={{ hand: '1 · A random mask, then the survivors doubled', units: '2 · A fresh mask each pass, none at test time', gen: '3 · The average level stays right' }}
    names={{ hand: '1 by hand', units: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <DrHand /> : k === 'units' ? <DrUnits /> : <DrGen />)} />;
}

/* ================= 10. residual ================= */
type RsK = 'hand' | 'skip' | 'depth';
function RsHand() {
  const t = useSceneTime(), cs = 0.42, top = 1.55, top2 = -0.15, hi = t < 2.2 ? 0 : t < 3.0 ? 1 : 2;
  return (
    <group>
      <Mat x={-5.3} top={top} m={RS.W} cs={cs} name="F: W (3×3)" hi={t >= 1.4 ? hi : undefined} />
      <Sym at={[-3.82, top - 1.5 * cs]}>×</Sym>
      <Vec x={-3.55} top={top} v={RS.x} cs={cs} name="x" color="#dbeafe" />
      <Sym at={[-2.98, top - 1.5 * cs]}>=</Sym>
      <Vec x={-2.75} top={top} v={RS_F} cs={cs} name="F(x)" color="#f1f5f9" rev={t >= 3.8 ? 3 : t >= 3.0 ? 3 : t >= 2.2 ? 2 : t >= 1.4 ? 1 : 0} />
      <Vec x={-5.3} top={top2} v={RS.x} cs={cs} name="x" color="#dbeafe" />
      <Sym at={[-4.75, top2 - 1.5 * cs]}>+</Sym>
      <Vec x={-4.55} top={top2} v={RS_F} cs={cs} name="F(x)" color="#f1f5f9" show={t >= 3.8} />
      <Sym at={[-3.98, top2 - 1.5 * cs]}>=</Sym>
      <Vec x={-3.75} top={top2} v={RS_Y} cs={cs} name="y" color="#ffedd5" rev={t >= 5.4 ? 3 : 0} />
      {t >= 6.4 && <Label position={[-0.9, -0.7, 0.1]} size={0.14} color={COL.org}>y stays close to x: F only adds a small change</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="teal" title="y = x + F(x), by hand" {...F} rows={[
        <>x = {sp(COL.blu, arr(RS.x))}</>,
        <>F1 {terms(RS.W[0], RS.x)} = {n2(RS_F[0])}</>,
        <>F2 {terms(RS.W[1], RS.x)} = {n2(RS_F[1])}</>,
        <>F3 {terms(RS.W[2], RS.x)} = {n2(RS_F[2])}</>,
        <>F(x) = {sp(COL.slate, arr(RS_F))}</>,
        <>{RS.x.map((v, i) => `${n2(v)}${RS_F[i] < 0 ? ' − ' : ' + '}${n2(Math.abs(RS_F[i]))}`).join(', ')}</>,
        <>y = {sp(COL.org, arr(RS_Y))}</>,
        <>(3) + (3) → (3): same shape</>,
        <>the + has {sp(COL.red, '0')} params</>]} />
    </group>
  );
}
function RsSkip() {
  const t = useSceneTime(), y = 0.1;
  const road: [number, number][] = [[-4.5, y], [-4.5, 1.1], [-1.6, 1.1], [-1.6, y + 0.2]];
  return (
    <group>
      <Vec x={-5.2} top={y + 0.45} v={RS.x} name="x" color="#dbeafe" cs={0.3} />
      <Seg a={[-4.85, y]} b={[-4.5, y]} color={COL.slate} width={2} />
      <Arr a={[-4.5, y]} b={[-3.75, y]} color={COL.slate} />
      <Node x={-3.2} y={y} w={1.0} h={0.6} label="F" color={COL.blu} fill="#dbeafe" />
      <Arr a={[-2.7, y]} b={[-1.82, y]} color={COL.org} />
      <Op x={-1.6} y={y} label="+" />
      <Arr a={[-1.4, y]} b={[-1.02, y]} color={COL.org} />
      <Vec x={-0.75} top={y + 0.45} v={RS_Y} name="y" color="#ffedd5" cs={0.3} show={t >= 5.6} />
      <Wire pts={road} color={COL.grn} width={3} />
      <Label position={[-3.0, 1.35, 0.1]} size={0.13} color={COL.grn}>the skip: x travels untouched, no parameters</Label>
      <Label position={[-3.2, -0.5, 0.1]} size={0.12} color={COL.blu}>{`F(x) = ${arr(RS_F)}`}</Label>
      {t >= 5.0 && <Label position={[-1.6, -1.0, 0.1]} size={0.13} color={COL.org}>{`y = ${arr(RS_Y)}`}</Label>}
      <Pulse pts={[[-4.5, y], [-3.75, y], [-2.7, y], [-1.82, y]]} f={tt(t, 0.6, 3.4)} color={COL.blu} />
      <Pulse pts={road} f={tt(t, 0.6, 3.4)} color={COL.grn} />
      <Pulse pts={[[-1.4, y], [-1.02, y]]} f={tt(t, 4.0, 5.0)} color={COL.org} />
      <StepCard position={[CX, 0.3, 0]} tone="teal" title="two roads that meet" {...F} rows={[
        'x leaves on two roads',
        <>road 1 goes through {sp(COL.blu, 'F')}</>,
        <>road 2 {sp(COL.grn, 'skips')} F, nothing changes it</>,
        'they meet at the +',
        <>y = x + F(x)</>,
        'both roads need the same shape']} />
    </group>
  );
}
function RsDepth() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.5, w: 5.4, h: 3.2, xr: [0, 20], yr: [-20, 2] }, prog = 20 * tt(t, 0.6, 4.4);
  const pl: [number, number][] = Array.from({ length: 21 }, (_, d) => [d, -d * Math.log10(1 / RS_SLOPE)] as [number, number]).map(([d, y]) => [d, y / 1]);
  const pr: [number, number][] = Array.from({ length: 21 }, (_, d) => [d, d * Math.log10(1 + RS_SLOPE)] as [number, number]);
  const cut = (a: [number, number][]) => a.filter((p) => p[0] <= prog);
  return (
    <group>
      <Axes b={b} title="learning signal after d blocks (log10 scale)" xl="blocks d" xt={[0, 5, 10, 15, 20]} yt={[-20, -15, -10, -5, 0]} ts={0.11}>
        <Poly b={b} xy={cut(pl)} color={COL.red} width={3} />
        <Poly b={b} xy={cut(pr)} color={COL.grn} width={3} />
      </Axes>
      <Label position={[-1.5, -0.3, 0.1]} size={0.12} color={COL.red} anchorX="left">plain: 0.1 each block</Label>
      <Label position={[-3.0, 0.9, 0.1]} size={0.12} color={COL.grn} anchorX="left">residual: 1.1 each block</Label>
      <StepCard position={[CX, 0.3, 0]} tone="teal" title="why skips let us go deep" {...F} rows={[
        <>each block’s own slope: {n2(RS_SLOPE)} (illustrative)</>,
        <>plain: ×{n2(RS_SLOPE)} per block</>,
        <>after {RS_DEPTHS[2]}: {sp(COL.red, sci(RS_PLAIN[2]))}</>,
        <>residual: ×(1 + {n2(RS_SLOPE)}) = ×{n2(1 + RS_SLOPE)}</>,
        <>after {RS_DEPTHS[2]}: {sp(COL.grn, sci(RS_RES[2]))}</>,
        <>after {RS_DEPTHS[3]}: {sp(COL.red, sci(RS_PLAIN[3]))} against {sp(COL.grn, sci(RS_RES[3]))}</>,
        'the skip adds a 1 to every block']} />
    </group>
  );
}
export function ResidualMovie() {
  return <Mv<RsK> keys={['hand', 'skip', 'depth']} dur={{ hand: dur(9), skip: dur(6, 0.8, 3.6), depth: dur(7, 0.8, 3.4) }}
    cap={{ hand: '1 · Add the layer’s small change onto x', skip: '2 · Two roads that meet at a plus', depth: '3 · The signal survives twenty blocks' }}
    names={{ hand: '1 by hand', skip: '2 the picture', depth: '3 the general view' }} render={(k) => (k === 'hand' ? <RsHand /> : k === 'skip' ? <RsSkip /> : <RsDepth />)} />;
}

/* ================= 11. output heads ================= */
type HdK = 'hand' | 'three' | 'gen';
function HdHand() {
  const t = useSceneTime(), cs = 0.45, top = 1.4, S = HD_SOFT;
  const e2 = (v: number) => n2(v);
  return (
    <group>
      {HD.z.map((_, i) => <Label key={i} position={[-4.85, top - (i + 0.5) * cs, 0.1]} size={0.13} color={COL.slate} anchorX="right">{`class ${i}`}</Label>)}
      <Vec x={-4.7} top={top} v={HD.z} cs={cs} name="z" color="#dbeafe" />
      <Sym at={[-3.72, top - 1.5 * cs]} size={0.18}>e^z →</Sym>
      <Vec x={-3.2} top={top} v={S.e} cs={cs} name="e^z" color="#fef3c7" show={t >= 1.6} />
      <Sym at={[-2.18, top - 1.5 * cs]} size={0.16}>{`÷ ${e2(S.sum)} →`}</Sym>
      <Vec x={-1.6} top={top} v={S.w} cs={cs} name="p" color="#dcfce7" show={t >= 3.4} />
      {t >= 6.2 && <Label position={[-3.3, -0.3, 0.1]} size={0.14} color={COL.red}>{`true class 0: loss = −ln(${e2(S.w[0])}) = ${e2(HD_CE)}`}</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="green" title="softmax head, by hand" {...F} rows={[
        <>z = {sp(COL.blu, arr(HD.z))}</>,
        <>e^z = {sp(COL.org, arr(S.e))}</>,
        <>sum = {S.e.map(n2).join(' + ')} = {sp(COL.slate, e2(S.sum))}</>,
        <>p = e^z / {e2(S.sum)}</>,
        <>  = {sp(COL.grn, arr(S.w))}</>,
        <>true class 0: −ln {e2(S.w[0])} = {sp(COL.red, e2(HD_CE))}</>,
        <>sigmoid(2) = {sp(COL.vio, e2(HD_BIN))} (one yes/no)</>,
        <>regression: no activation, 2</>,
        <>Linear(2, 3) params {sp(COL.red, String(P.linear(2, 3)))}</>]} />
    </group>
  );
}
function HdThree() {
  const t = useSceneTime(), S = HD_SOFT, base = -0.9, sc = 1.8;
  const bs: Bx = { x0: -3.0, y0: base, w: 1.7, h: 1.7, xr: [-4, 4], yr: [0, 1] };
  const px = (v: number) => bs.x0 + ((v + 4) / 8) * bs.w, py = (v: number) => bs.y0 + v * bs.h;
  const nl = (v: number) => -0.7 + ((v + 1) / 4) * 1.7;
  return (
    <group>
      <Label position={[-4.35, 1.5, 0.1]} size={0.13} color={COL.grn}>softmax: pick one of 3</Label>
      {S.w.map((p, i) => <group key={i}>
        <R x={-5.0 + i * 0.55} y={base} w={0.4} h={p * sc * (t >= 1 + i * 0.4 ? 1 : 0)} color={COL.grn} opacity={0.7} z={0.05} />
        <Label position={[-4.8 + i * 0.55, base + p * sc + 0.14, 0.1]} size={0.12} color={COL.ink}>{t >= 1 + i * 0.4 ? n2(p) : ''}</Label>
        <Label position={[-4.8 + i * 0.55, base - 0.14, 0.1]} size={0.11} color={COL.slate}>{String(i)}</Label>
      </group>)}
      <Seg a={[-5.1, base]} b={[-3.3, base]} color="#94a3b8" width={1.2} />
      <Axes b={bs} title="sigmoid: yes or no" xt={[-4, 0, 4]} yt={[0, 1]} ts={0.1}>
        <Curve b={bs} f={sig} color={COL.vio} width={2.6} />
        {t >= 3.0 && <Dot p={[px(HD.zbin), py(HD_BIN)]} r={0.08} color={COL.red} z={0.14} />}
      </Axes>
      {t >= 3.0 && <Label position={[px(HD.zbin) + 0.3, py(HD_BIN) - 0.18, 0.1]} size={0.12} color={COL.red}>{n2(HD_BIN)}</Label>}
      <Label position={[0.1, 1.5, 0.1]} size={0.13} color={COL.org}>none: a number</Label>
      <Seg a={[nl(-1), -0.1]} b={[nl(3), -0.1]} color="#94a3b8" width={1.5} />
      {[-1, 0, 1, 2, 3].map((v) => <Label key={v} position={[nl(v), -0.35, 0.1]} size={0.11} color={COL.slate}>{String(v)}</Label>)}
      {t >= 5.0 && <Dot p={[nl(HD.zreg), -0.1]} r={0.09} color={COL.org} z={0.14} />}
      <StepCard position={[CX, 0.3, 0]} tone="green" title="pick the head by the task" {...F} rows={[
        <>{sp(COL.grn, 'softmax')}: one class of many</>,
        'probabilities add up to 1',
        <>{sp(COL.vio, 'sigmoid')}: yes or no</>,
        'one probability, 0 … 1',
        <>{sp(COL.org, 'no activation')}: a number</>,
        'price, temperature, anything',
        'all three: Linear first']} />
    </group>
  );
}
function HdGen() {
  return (
    <ShapeScene title="the general view" tone="green"
      flow={[{ label: 'h', sub: '(B, 2)' }, { label: 'Linear(2, 3)', layer: true, sub: '9 params' }, { label: 'logits', sub: '(B, 3)' }, { label: 'softmax', layer: true, sub: '0 params' }]}
      rows={[
        <>2×3 + 3 = {sp(COL.red, String(P.linear(2, 3)))} params</>,
        <>softmax adds none</>,
        <>number of classes = outputs</>,
        <>512 → 1,000 classes:</>,
        <>512×1000 + 1000 = {sp(COL.red, big(P.linear(512, 1000)))}</>,
        <>frameworks fuse softmax and loss,</>,
        <>so the head can return logits</>]} />
  );
}
export function HeadsMovie() {
  return <Mv<HdK> keys={['hand', 'three', 'gen']} dur={{ hand: dur(9), three: dur(7, 0.8, 3.4), gen: dur(7) }}
    cap={{ hand: '1 · Logits to probabilities to a loss', three: '2 · Three heads: many classes, yes or no, a number', gen: '3 · A Linear layer sized by the answer' }}
    names={{ hand: '1 by hand', three: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <HdHand /> : k === 'three' ? <HdThree /> : <HdGen />)} />;
}

/* ================= 12. counting a stack ================= */
type SkK = 'hand' | 'real';
function SkHand() {
  const t = useSceneTime(), run: number[] = []; STK.reduce((s, r) => { run.push(s + r.p); return s + r.p; }, 0);
  return (
    <group>
      <Label position={[-5.3, 2.0, 0.1]} size={0.12} color={COL.slate} anchorX="left">layer</Label>
      <Label position={[-3.2, 2.0, 0.1]} size={0.12} color={COL.slate} anchorX="left">shape</Label>
      <Label position={[-1.2, 2.0, 0.1]} size={0.12} color={COL.slate} anchorX="left">params</Label>
      {STK.map((r, i) => {
        const y = 1.6 - i * 0.5, on = t >= 0.8 + i * 1.0;
        return on ? (
          <group key={r.name}>
            <Node x={-4.3} y={y} w={2.1} h={0.36} label={r.name} color={r.p ? COL.blu : COL.slate} fill={r.p ? '#dbeafe' : '#f8fafc'} size={0.12} />
            <Label position={[-3.2, y, 0.1]} size={0.12} color={COL.ink} anchorX="left">{r.shape}</Label>
            <Label position={[-1.2, y, 0.1]} size={0.12} color={r.p ? COL.red : COL.slate} anchorX="left">{r.p ? `${r.f} = ${r.p}` : '0'}</Label>
            {i > 0 && <Arr a={[-4.3, y + 0.32]} b={[-4.3, y + 0.2]} color={COL.slate} width={1.6} />}
          </group>
        ) : null;
      })}
      {t >= 7.2 && <Label position={[-3.0, -1.55, 0.1]} size={0.15} color={COL.org}>{`total: ${STK_TOTAL} learned numbers`}</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="slate" title="adding the counts" times={[0.8, 1.8, 2.8, 3.8, 4.8, 5.8, 7.2]} rows={[
        ...STK.map((r, i) => <>{r.p ? `${r.f} = ${r.p}` : `${r.name.split(' ')[0]}: 0`}{i > 0 ? sp(COL.slate, `  → ${run[i]}`) : ''}</>),
        <>total = {sp(COL.red, String(STK_TOTAL))}</>]} />
    </group>
  );
}
function SkReal() {
  const t = useSceneTime(), items = [{ name: 'Embedding 32,000×512', v: EMB_REAL, c: COL.red }, ...BLOCK.map((b) => ({ name: b.name, v: b.v, c: COL.blu }))];
  const mx = EMB_REAL;
  return (
    <group>
      <Label position={[-3.0, 2.0, 0.1]} size={0.13} color={COL.slate}>one block, d = 512, feed-forward 2,048 (bars to scale)</Label>
      {items.map((b, k) => {
        const y = 1.45 - k * 0.5, w = Math.max(0.03, (b.v / mx) * 2.2);
        return t >= 0.8 + k * 0.9 ? (
          <group key={b.name}>
            <Label position={[-5.35, y, 0.1]} size={0.115} color={COL.ink} anchorX="left">{b.name}</Label>
            <R x={-2.6} y={y - 0.12} w={w} h={0.24} color={b.c} opacity={0.75} z={0.04} />
            <Label position={[-2.6 + w + 0.1, y, 0.1]} size={0.115} color={b.c} anchorX="left">{big(b.v)}</Label>
          </group>
        ) : null;
      })}
      <StepCard position={[CX, 0.3, 0]} tone="slate" title="one real block" {...F} rows={[
        <>attention {big(BLOCK[0].v)}</>,
        <>feed-forward {big(BLOCK[2].v)} + {big(BLOCK[3].v)}</>,
        <>two LayerNorms {big(BLOCK[1].v + BLOCK[4].v)}</>,
        <>one block = {sp(COL.red, big(BLOCK_TOTAL))}</>,
        <>embedding = {sp(COL.red, big(EMB_REAL))}</>,
        <>that is {sp(COL.org, (EMB_REAL / BLOCK_TOTAL).toFixed(1))} blocks of weights</>,
        <>norms are tiny, matrices are big</>]} />
    </group>
  );
}
export function StackMovie() {
  void Outline;
  return <Mv<SkK> keys={['hand', 'real']} dur={{ hand: 11, real: dur(7, 0.8, 4.4) }}
    cap={{ hand: '1 · A six-layer model: shapes and a running total', real: '2 · A real block: matrices dominate, norms vanish' }}
    names={{ hand: '1 by hand', real: '2 real sizes' }} render={(k) => (k === 'hand' ? <SkHand /> : <SkReal />)} />;
}
