/**
 * Attention story movies, part 2: why divide by sqrt(d), the causal mask, multi-head attention, and output projection +
 * residual + layer norm. Same order everywhere: arithmetic on one word, then the picture, then the general view.
 */
import { Axes, BarTable, CAM, C, CycleMovie, Dot, Grid, Label, Poly, R, Seg, StepCard, VecRow, ColVec, bx, by, divCol, ease, f2, rows, seg, seqCol, sgn, sp, useSceneTime, v4, type Bx } from './AttnKit';
import { CARD } from './AttnMovies1';
import {
  A_MASKED, CONCAT, DH, HEADS, HEAD_A, LN1, MASK_HAND, MASK_HAND_I, MHA_OUT, QI, RES1, ROWS, SCALE_DIMS, SCALE_HAND, SCALE_RUN, TOK, TOK_COL, WO, X, termsOf,
} from './attnStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const nCells = (t: number, a: number, gap: number, max: number) => Math.max(0, Math.min(max, Math.floor((t - a) / gap) + 1));

/* ================= 6. why divide by sqrt(d) ================= */
type ScK = 'hand' | 'grow' | 'sat';
const seqFill = (v: number) => seqCol(v);
function ScaleHand() {
  const t = useSceneTime(), S = SCALE_HAND, cw = 0.66, ch = 0.4;
  const row = (y: number, a: number, cap: string, capCol: string, scores: number[], w: number[], fmtS: (v: number) => string) => (
    <group>
      {t > a && <Label position={[-4.4, y + ch + 0.16, 0.1]} size={0.14} color={capCol} anchorX="left">{cap}</Label>}
      {t > a && <VecRow x={-4.4} y={y} v={scores} cw={cw} ch={ch} fmt={fmtS} m={8} />}
      {t > a + 1.0 && <Label position={[-1.15, y + ch / 2, 0.1]} size={0.14} color={C.slate}>softmax →</Label>}
      {t > a + 1.4 && <VecRow x={-0.2} y={y} v={w} cw={cw} ch={ch} fill={seqFill} fmt={(v) => v.toFixed(2)} />}
    </group>
  );
  return (
    <group>
      {row(1.4, 0.4, 'd = 4: scores of one row', C.blu, S.s4, S.small.w, (v) => v.toFixed(1))}
      {row(0.15, 3.2, 'd = 64: scores are about 4 times bigger', C.red, S.big, S.raw64.w, (v) => v.toFixed(1))}
      {row(-1.1, 6.4, 'd = 64, divided by √64 = 8 first', C.grn, S.big.map((v) => v / 8), S.scaled64.w, (v) => v.toFixed(1))}
      {t > 8.8 && <Label position={[1.0, -1.1 - 0.25, 0.1]} size={0.15} color={C.grn}>the same weights as the d = 4 row</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="rose" title="d = 4 versus d = 64" times={[0.6, 1.8, 3.4, 4.6, 5.6, 6.6, 8.0]} rows={rows(
        <>d=4  scores {sp(C.blu, '(2, 1, 0, -1)')}</>, <>weights {sp(C.blu, v4(S.small.w))}</>, <>d=64 scores {sp(C.red, '(8, 4, 0, -4)')}</>,
        <>e^8 = {S.raw64.e[0].toFixed(2)}, sum {S.raw64.t.toFixed(2)}</>, <>weights {sp(C.red, v4(S.raw64.w))}</>, <>÷ √64 = ÷ 8: (1, 0.5, 0, -0.5)</>, <>weights {sp(C.grn, 'as for d = 4')}</>)} />
    </group>
  );
}
const dTicks: [number, string][] = SCALE_DIMS.map((d, i) => [i, String(d)]);
function ScaleGrow() {
  const t = useSceneTime(), R_ = SCALE_RUN(), b: Bx = { x0: -5.4, y0: -1.6, w: 7.0, h: 3.2, xr: [-0.3, 4.3], yr: [0, 18] }, p = 4 * T(t, 0.4, 4.0);
  const pts = (f: (r: typeof R_[number], i: number) => number): [number, number][] => { const o: [number, number][] = R_.map((r, i) => [i, f(r, i)] as [number, number]).filter((q) => q[0] <= p); return o; };
  return (
    <group>
      <Axes b={b} title="spread of q · k for random q and k (every entry about ±1)" xl="d = length of q and k" xt={dTicks} yt={[0, 4, 8, 12, 16]} ts={0.13}>
        <Poly b={b} xy={SCALE_DIMS.map((d, i) => [i, Math.sqrt(d)] as [number, number])} color="#94a3b8" width={2} />
        <Poly b={b} xy={pts((r) => r.std)} color={C.red} width={3.4} />
        {t > 4.4 && <Poly b={b} xy={pts((r) => r.std / Math.sqrt(r.d))} color={C.grn} width={3.4} />}
        {R_.map((r, i) => (i <= p ? <Dot key={i} p={[bx(b, i), by(b, r.std)]} r={0.08} color={C.red} z={0.12} /> : null))}
        {t > 4.4 && R_.map((r, i) => <Dot key={`g${i}`} p={[bx(b, i), by(b, r.std / Math.sqrt(r.d))]} r={0.08} color={C.grn} z={0.12} />)}
      </Axes>
      <StepCard position={[CARD, 0.3, 0]} tone="rose" title="300 random pairs per d" times={[0.6, 2.2, 3.6, 4.6, 6.0]} rows={rows(
        ...R_.slice(1).map((r) => <>d={String(r.d).padEnd(4)}spread {sp(C.red, r.std.toFixed(1))}   √d = {Math.sqrt(r.d)}</>),
        <>{sp(C.grn, 'green')}: spread ÷ √d stays near 1</>)} />
    </group>
  );
}
function ScaleSat() {
  const t = useSceneTime(), R_ = SCALE_RUN(), p = 4 * T(t, 0.4, 4.0);
  const b1: Bx = { x0: -5.4, y0: 0.2, w: 7.0, h: 1.5, xr: [-0.3, 4.3], yr: [0, 1] }, b2: Bx = { x0: -5.4, y0: -2.0, w: 7.0, h: 1.5, xr: [-0.3, 4.3], yr: [0, 1] };
  const line = (f: (r: typeof R_[number]) => number): [number, number][] => R_.map((r, i) => [i, f(r)] as [number, number]).filter((q) => q[0] <= p);
  const r256 = R_[4];
  return (
    <group>
      <Axes b={b1} title="the biggest weight in a row of 8 keys" xt={dTicks} yt={[0, 0.5, 1]} ts={0.12}>
        <Poly b={b1} xy={line((r) => r.maxU)} color={C.red} width={3.4} /><Poly b={b1} xy={line((r) => r.maxS)} color={C.grn} width={3.4} />
      </Axes>
      <Axes b={b2} title="how much the weights can still change (softmax gradient)" xl="d" xt={dTicks} yt={[0, 0.5, 1]} ts={0.12}>
        <Poly b={b2} xy={line((r) => r.grU)} color={C.red} width={3.4} /><Poly b={b2} xy={line((r) => r.grS)} color={C.grn} width={3.4} />
      </Axes>
      <StepCard position={[CARD, 0.3, 0]} tone="rose" title="d = 256, 8 keys" times={[0.6, 2.0, 3.4, 4.8, 6.0]} rows={rows(
        <>{sp(C.red, 'without ÷ √d')}</>, <>biggest weight {sp(C.red, r256.maxU.toFixed(2))}</>, <>gradient {sp(C.red, r256.grU.toFixed(2))}  (almost 0)</>,
        <>{sp(C.grn, 'with ÷ √d')}</>, <>biggest weight {sp(C.grn, r256.maxS.toFixed(2))}, gradient {sp(C.grn, r256.grS.toFixed(2))}</>)} />
    </group>
  );
}
export function ScaleMovie() {
  return (
    <CycleMovie<ScK> keys={['hand', 'grow', 'sat']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.4 : 8.4)}
      name={(k) => (k === 'hand' ? '1 one row, d = 4 vs 64' : k === 'grow' ? '2 the spread grows' : '3 softmax saturates')}
      cap={(k) => (k === 'hand' ? '1 · One row of scores at d = 4 and d = 64' : k === 'grow' ? '2 · q · k grows like √d; ÷ √d keeps it at 1' : '3 · Without ÷ √d softmax goes one-hot, learning stalls')}
      render={(k) => (k === 'hand' ? <ScaleHand /> : k === 'grow' ? <ScaleGrow /> : <ScaleSat />)} />
  );
}

/* ================= 7. causal mask ================= */
type MkK = 'hand' | 'grid' | 'train';
function MaskHand() {
  const t = useSceneTime(), i = MASK_HAND_I, h = MASK_HAND, n = t > 7.0 ? 4 : t > 4.6 ? 3 : t > 2.4 ? 2 : t > 0.5 ? 1 : 0;
  const future = (j: number) => j > i;
  return (
    <group>
      <Label position={[-3.0, 2.15, 0.1]} size={0.15} color={TOK_COL[i]}>the row of "cat": it may look at the, cat, but not sat, down</Label>
      <BarTable x={-4.6} y={1.7} rows={TOK} rowCols={TOK_COL} n={n} cw={1.5} ch={0.5} stages={[
        { head: 's ÷ 2', vals: h.sc, max: 6, color: C.blu },
        { head: 'mask the future', vals: h.sc.map((v, j) => (future(j) ? 0 : v)), max: 6, color: C.vio, text: (v, j) => (future(j) ? '-∞' : sgn(v)), dimIf: future },
        { head: 'e^x', vals: h.ex, max: 4, color: C.org, text: (v) => v.toFixed(2), dimIf: future },
        { head: `÷ ${h.sum} = weight`, vals: h.w, max: 1, color: C.grn, text: (v) => v.toFixed(2), dimIf: future },
      ]} />
      <StepCard position={[CARD, 0.4, 0]} tone="violet" title="softmax with a mask, one row" times={[0.6, 2.4, 3.2, 4.6, 5.6, 7.0, 8.6]} rows={rows(
        <>s/2 = {sp(C.blu, v4(h.sc))}</>, <>sat, down are in the future:</>, <>set them to {sp(C.vio, '-∞')}</>,
        <>e^(-∞) = 0, so e^x =</>, <>{'  '}{sp(C.org, `(${h.ex.map((v) => v.toFixed(2)).join(', ')})`)}</>,
        <>sum = {h.ex[0].toFixed(2)} + {h.ex[1].toFixed(2)} = {h.sum}</>, <>w = {sp(C.grn, `(${h.w.map((v) => v.toFixed(2)).join(', ')})`)}</>)} />
    </group>
  );
}
function MaskGrid() {
  const t = useSceneTime(), cw = 0.56, ch = 0.42, y0 = 1.4;
  const SC = ROWS.map((r) => r.sc), part = (a: number) => (i: number) => t > a + i * 0.35;
  return (
    <group>
      <Grid x={-5.3} y={y0} m={SC} cw={cw} ch={ch} color={(v) => divCol(v, 3)} rows={TOK} rowCols={TOK_COL} cols={TOK} colCols={TOK_COL} show={(i) => part(0.3)(i)} title="s ÷ 2" />
      {t > 2.4 && <Label position={[-2.9, y0 - 2 * ch, 0.1]} size={0.2} color={C.slate}>→</Label>}
      <Grid x={-2.6} y={y0} m={SC} cw={cw} ch={ch} color={(v) => divCol(v, 3)} mask={(i, j) => j > i} show={(i) => part(2.6)(i)} title="mask: future = -∞" titleColor={C.vio} />
      {t > 5.0 && <Label position={[-0.2, y0 - 2 * ch, 0.1]} size={0.2} color={C.slate}>→</Label>}
      <Grid x={0.1} y={y0} m={A_MASKED} cw={cw} ch={ch} color={(v) => seqCol(v)} fmt={(v) => v.toFixed(2)} show={(i) => part(5.2)(i)} title="softmax" titleColor={C.grn} />
      <StepCard position={[CARD, 0.4, 0]} tone="violet" title="the mask is a triangle" times={[0.6, 2.8, 5.2, 7.0]} rows={rows(
        'above the diagonal = the future', 'those scores become -∞ before softmax', 'afterwards their weight is exactly 0', <>each row still adds up to 1</>)} />
    </group>
  );
}
function MaskTrain() {
  const t = useSceneTime(), next = ['cat', 'sat', 'down', '.'], cw = 0.95, ch = 0.46;
  const chip = (x: number, y: number, text: string, col: string, on: boolean, key: string) => (
    <group key={key}>
      <R x={x} y={y} w={cw - 0.1} h={ch} color={on ? col : '#e2e8f0'} opacity={on ? 0.85 : 1} z={0.03} />
      <Label position={[x + (cw - 0.1) / 2, y + ch / 2, 0.1]} size={0.14} color={on ? '#ffffff' : '#94a3b8'}>{on ? text : '?'}</Label>
    </group>
  );
  return (
    <group>
      {[0, 1, 2, 3].map((i) => {
        const y = 1.5 - i * 0.82, a = 0.5 + i * 1.5;
        return t > a ? (
          <group key={i}>
            <Label position={[-5.6, y + ch / 2, 0.1]} size={0.13} color={C.slate} anchorX="right">{`example ${i + 1}`}</Label>
            {TOK.map((tk, j) => chip(-5.3 + j * cw, y, tk, TOK_COL[j], j <= i, `${i}${j}`))}
            <Label position={[-5.3 + 4 * cw + 0.45, y + ch / 2, 0.1]} size={0.15} color={C.slate}>→ predict</Label>
            <R x={-5.3 + 4 * cw + 1.0} y={y} w={cw - 0.1} h={ch} color={C.org} opacity={0.85} z={0.03} />
            <Label position={[-5.3 + 4 * cw + 1.0 + (cw - 0.1) / 2, y + ch / 2, 0.1]} size={0.14} color="#ffffff">{next[i]}</Label>
          </group>
        ) : null;
      })}
      <StepCard position={[CARD, 0.4, 0]} tone="violet" title="one sentence, four examples" times={[0.6, 2.1, 3.6, 5.1, 6.6]} rows={rows(
        <>the → {sp(C.org, 'cat')}</>, <>the cat → {sp(C.org, 'sat')}</>, <>the cat sat → {sp(C.org, 'down')}</>, <>the cat sat down → {sp(C.org, '.')}</>, 'one pass computes all four at once')} />
    </group>
  );
}
export function MaskMovie() {
  return (
    <CycleMovie<MkK> keys={['hand', 'grid', 'train']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.2 : k === 'grid' ? 8.6 : 8.4)}
      name={(k) => (k === 'hand' ? '1 one row by hand' : k === 'grid' ? '2 the triangle' : '3 why we need it')}
      cap={(k) => (k === 'hand' ? '1 · "cat" may not look at later words' : k === 'grid' ? '2 · The mask for four words is a triangle' : '3 · Hidden words: one sentence, four examples')}
      render={(k) => (k === 'hand' ? <MaskHand /> : k === 'grid' ? <MaskGrid /> : <MaskTrain />)} />
  );
}

/* ================= 8. multi-head attention ================= */
type HdK = 'hand' | 'pattern' | 'concat';
const HEAD_COL = [C.vio, C.teal];
const HEAD_NOTE = ['looks for the noun "cat"', 'looks one word back'];
function HeadsHand() {
  const t = useSceneTime();
  const panel = (h: number, y: number, a: number) => {
    const r = HEADS[h].rows[QI], q = HEADS[h].Qh[QI];
    return (
      <group>
        {t > a && <Label position={[-5.0, y + 0.95, 0.1]} size={0.15} color={HEAD_COL[h]} anchorX="left">{`head ${h + 1} (columns ${2 * h + 1}-${2 * h + 2}): ${HEAD_NOTE[h]}`}</Label>}
        {t > a && <><Label position={[-5.0, y + 0.35, 0.1]} size={0.13} color={C.org} anchorX="left">q (sat)</Label><VecRow x={-5.0} y={y - 0.2} v={q} cw={0.66} ch={0.4} /></>}
        {t > a + 1.2 && <BarTable x={-3.0} y={y + 0.35} rows={['the', 'cat', 'sat']} rowCols={TOK_COL} n={1} cw={1.6} ch={0.38} stages={[{ head: 'weight', vals: r.w.slice(0, 3), max: 1, color: HEAD_COL[h], text: (v) => v.toFixed(2) }]} />}
        {t > a + 2.6 && <VecRow x={0.0} y={y - 0.2} v={r.out} cw={0.66} ch={0.4} label="out" lc={C.org} />}
      </group>
    );
  };
  return (
    <group>
      {panel(0, 1.2, 0.4)}
      {panel(1, -1.1, 5.0)}
      {[0, 1].map((h) => {
        const r = HEADS[h].rows[QI], q = HEADS[h].Qh[QI], a = h === 0 ? 0.4 : 5.0;
        return (
          <StepCard key={h} position={[CARD, h === 0 ? 1.15 : -1.1, 0]} tone={h === 0 ? 'violet' : 'teal'} title={`head ${h + 1}: ${DH} numbers each, √${DH}`} times={[a + 0.2, a + 1.2, a + 2.4, a + 3.4]} rows={rows(
            <>q = {sp(C.org, v4(q))}</>, <>s/√2 = {sp(HEAD_COL[h], v4(r.sc.slice(0, 3)))}</>, <>w = {sp(HEAD_COL[h], v4(r.w.slice(0, 3)))}</>, <>out = {sp(C.org, v4(r.out))}</>)} />
        );
      })}
    </group>
  );
}
function HeadsPattern() {
  const t = useSceneTime(), cw = 0.72, ch = 0.5;
  return (
    <group>
      {[0, 1].map((h) => (
        <Grid key={h} x={-5.1 + h * 3.4} y={1.55} m={HEAD_A[h]} cw={cw} ch={ch} color={(v) => seqCol(v, HEAD_COL[h])} fmt={(v) => v.toFixed(2)} mask={(i, j) => j > i} rows={h === 0 ? TOK : undefined} rowCols={TOK_COL} cols={TOK} colCols={TOK_COL}
          show={(i) => t > 0.4 + h * 2.4 + i * 0.4} title={`head ${h + 1}`} titleColor={HEAD_COL[h]} />
      ))}
      <StepCard position={[CARD, 0.4, 0]} tone="violet" title="two heads, two habits" times={[1.6, 4.0, 5.6, 6.8]} rows={rows(
        <>{sp(HEAD_COL[0], 'head 1')} every word → {sp(C.org, 'cat')}</>, <>{sp(HEAD_COL[1], 'head 2')} every word → one back</>, 'different columns of W_Q and W_K', 'real models: 12 to 96 heads')} />
    </group>
  );
}
function HeadsConcat() {
  const t = useSceneTime(), cw = 0.66, ch = 0.42, y0 = 1.4;
  const o1 = HEADS[0].rows.map((r) => r.out), o2 = HEADS[1].rows.map((r) => r.out), part = (a: number) => (i: number) => t > a + i * 0.3;
  return (
    <group>
      <Grid x={-5.0} y={y0} m={o1} cw={cw} ch={ch} rows={TOK} rowCols={TOK_COL} show={part(0.3)} title="head 1 out" titleColor={HEAD_COL[0]} hiRow={QI} />
      <Grid x={-3.4} y={y0} m={o2} cw={cw} ch={ch} show={part(1.8)} title="head 2 out" titleColor={HEAD_COL[1]} hiRow={QI} />
      {t > 3.4 && <Label position={[-1.55, y0 - 2 * ch, 0.1]} size={0.2} color={C.slate}>→</Label>}
      <Grid x={-1.1} y={y0} m={CONCAT} cw={cw} ch={ch} show={part(3.6)} title="concat: 4 numbers per word" titleColor={C.org} hiRow={QI} />
      <StepCard position={[CARD, 0.4, 0]} tone="violet" title="glue the heads side by side" times={[0.8, 2.2, 3.8, 5.4]} rows={rows(
        <>{sp(HEAD_COL[0], 'head 1')} gives 2 numbers per word</>, <>{sp(HEAD_COL[1], 'head 2')} gives 2 more</>, <>2 + 2 = 4 = d again</>, 'real: 12 heads × 64 = 768')} />
    </group>
  );
}
export function HeadsMovie() {
  return (
    <CycleMovie<HdK> keys={['hand', 'pattern', 'concat']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.0 : k === 'pattern' ? 8.2 : 8.0)}
      name={(k) => (k === 'hand' ? '1 two heads for "sat"' : k === 'pattern' ? '2 their patterns' : '3 glue them')}
      cap={(k) => (k === 'hand' ? '1 · Split q, k, v in two: two small attentions' : k === 'pattern' ? '2 · The two heads attend to different things' : '3 · Put the heads\' outputs side by side')}
      render={(k) => (k === 'hand' ? <HeadsHand /> : k === 'pattern' ? <HeadsPattern /> : <HeadsConcat />)} />
  );
}

/* ================= 9. output projection, residual, layer norm ================= */
type AnK = 'proj' | 'ln' | 'all';
function AnProj() {
  const t = useSceneTime(), gx = -2.6, gy = 1.6, cw = 0.66, ch = 0.36, cat = CONCAT[QI], o = MHA_OUT[QI], x = X[QI], r = RES1[QI];
  const c = Math.min(3, Math.max(0, Math.floor((t - 1.2) / 1.4))), nq = nCells(t, 1.2, 1.4, 4);
  return (
    <group>
      <Label position={[gx - 0.5, gy + 0.25, 0.1]} size={0.13} color={C.org}>concat (sat)</Label>
      <ColVec x={gx - 0.9} y={gy} v={cat} cw={0.8} ch={ch} />
      <Grid x={gx} y={gy} m={WO} cw={cw} ch={ch} title="W_O  (mixes the heads)" hiCol={t > 1.2 ? c : undefined} size={0.11} />
      <VecRow x={gx} y={gy - 4 * ch - 0.4} v={o} cw={cw} ch={ch} n={nq} label="o" lc={C.org} />
      {t > 7.0 && <><Label position={[gx - 0.4, -0.55, 0.1]} size={0.18} color={C.ink}>+</Label><VecRow x={gx} y={-0.72} v={x} cw={cw} ch={ch} label="x (input)" lc={C.slate} /></>}
      {t > 8.2 && <Seg a={[gx - 0.2, -1.1]} b={[gx + 4 * cw + 0.1, -1.1]} color="#94a3b8" width={2} />}
      {t > 8.4 && <VecRow x={gx} y={-1.6} v={r} cw={cw} ch={ch} n={nCells(t, 8.4, 0.35, 4)} label="r = x + o" lc={C.teal} />}
      <StepCard position={[CARD, 0.4, 0]} tone="teal" title="output projection, then residual" times={[0.4, 1.2, 2.6, 4.0, 5.4, 7.0, 8.4]} rows={rows(
        ...[0, 1, 2, 3].map((k) => <>o{k + 1}: {termsOf(cat, WO, k).map(sgn).join(' ')} = {sp(C.org, sgn(o[k]))}</>),
        <>x = {sp(C.slate, v4(x))}</>, <>r = x + o {sp(C.teal, v4(r))}</>)} />
    </group>
  );
}
function AnLn() {
  const t = useSceneTime(), r = RES1[QI], l = LN1[QI], x0 = -4.6, cw = 0.66, ch = 0.4, sq = l.dev.map((d) => +(d * d).toFixed(2));
  return (
    <group>
      <VecRow x={x0} y={1.7} v={r} cw={cw} ch={ch} label="r" lc={C.teal} />
      {t > 2.0 && <Label position={[x0 + 2 * cw, 1.2, 0.1]} size={0.14} color={C.slate}>{`mean = ${l.mu.toFixed(2)}: subtract it from every number`}</Label>}
      {t > 2.4 && <VecRow x={x0} y={0.45} v={l.dev} cw={cw} ch={ch} n={nCells(t, 2.4, 0.3, 4)} label="r - mean" lc={C.slate} />}
      {t > 5.0 && <Label position={[x0 + 2 * cw, -0.05, 0.1]} size={0.14} color={C.slate}>{`spread: std = ${l.sd.toFixed(2)}: divide every number by it`}</Label>}
      {t > 6.0 && <VecRow x={x0} y={-1.3} v={l.out} cw={cw} ch={ch} n={nCells(t, 6.0, 0.35, 4)} label="LN(r)" lc={C.org} />}
      <StepCard position={[CARD, 0.4, 0]} tone="teal" title="layer norm of one vector" times={[0.4, 2.0, 2.6, 4.0, 5.0, 6.0, 7.6]} rows={rows(
        <>r = {sp(C.teal, v4(r))}</>, <>mean = {r.reduce((s, v) => s + v, 0).toFixed(2)} / 4 = {sp(C.slate, l.mu.toFixed(2))}</>, <>r - mean = {v4(l.dev)}</>,
        <>squares {sq.map((v) => v.toFixed(2)).join(' ')}</>, <>var = mean of squares = {sp(C.slate, l.va.toFixed(2))}</>, <>std = √var = {sp(C.slate, l.sd.toFixed(2))}</>,
        <>÷ std = {sp(C.org, v4(l.out))}</>)} />
    </group>
  );
}
function AnAll() {
  const t = useSceneTime(), cw = 0.62, ch = 0.42, y0 = 1.4, mean = (v: number[]) => v.reduce((s, a) => s + a, 0) / v.length, std = (v: number[]) => Math.sqrt(mean(v.map((a) => (a - mean(v)) ** 2)));
  const outs = LN1.map((l) => l.out);
  return (
    <group>
      <Grid x={-5.0} y={y0} m={RES1} cw={cw} ch={ch} rows={TOK} rowCols={TOK_COL} show={(i) => t > 0.3 + i * 0.3} title="r = x + attention out" />
      {t > 2.2 && <Label position={[-2.1, y0 - 2 * ch, 0.1]} size={0.14} color={C.slate}>layer norm →</Label>}
      <Grid x={-1.2} y={y0} m={outs} cw={cw} ch={ch} show={(i) => t > 2.6 + i * 0.6} title="LN(r)" titleColor={C.org} />
      {outs.map((o, i) => (t > 2.6 + i * 0.6 ? <Label key={i} position={[1.4, y0 - (i + 0.5) * ch, 0.1]} size={0.13} color={C.slate} anchorX="left">{`mean ${f2(mean(o))}  std ${f2(std(o))}`}</Label> : null))}
      <StepCard position={[CARD + 0.2, 0.4, 0]} tone="teal" title="every row is rescaled alone" times={[0.6, 2.6, 4.6, 6.0]} rows={rows(
        'before: sizes differ from word to word', 'after: mean 0 and std 1 in each row', 'numbers stay in a steady range', 'so the next layer gets tidy input')} />
    </group>
  );
}
export function AddNormMovie() {
  return (
    <CycleMovie<AnK> keys={['proj', 'ln', 'all']} label="Scene" camera={CAM} dur={(k) => (k === 'proj' ? 10.6 : k === 'ln' ? 10.0 : 8.4)}
      name={(k) => (k === 'proj' ? '1 project + add x' : k === 'ln' ? '2 layer norm by hand' : '3 all four words')}
      cap={(k) => (k === 'proj' ? '1 · Mix heads with W_O, then add the input back' : k === 'ln' ? '2 · Layer norm: subtract mean, divide by spread' : '3 · Every word ends with mean 0 and std 1')}
      render={(k) => (k === 'proj' ? <AnProj /> : k === 'ln' ? <AnLn /> : <AnAll />)} />
  );
}
