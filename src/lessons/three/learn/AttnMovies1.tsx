/**
 * Attention story movies, part 1: embeddings + positions, Q/K/V, one attention row (scores, softmax, mixing) and then the whole
 * matrix. Each scene order is: the arithmetic on one token of "the cat sat down", then the picture, then the general view.
 * Numbers: attnStoryData.ts.
 */
import { Axes, BarTable, CAM, C, CycleMovie, DataCard, Dot, Grid, Label, Poly, R, Seg, StepCard, VecRow, ColVec, bx, by, divCol, ease, f2, rows, seg, seqCol, sgn, sp, useSceneTime, v4, type Bx } from './AttnKit';
import {
  A_ALL, EMB, HAND, K, OUT_ALL, PE, PE_HEAT, Q, QI, S_ALL, TOK, TOK_COL, V, WQ, X, dotTerms, termsOf, waveAt,
} from './attnStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
export const CARD = 4.9;
const tokAt = (i: number) => TOK[i];
const argmax = (a: number[]) => a.indexOf(Math.max(...a));

/* ================= 1. token embeddings + positions ================= */
type EmbK = 'hand' | 'wave' | 'heat' | 'sum';
function EmbHand() {
  const t = useSceneTime(), i = 1, x0 = -4.2, cw = 0.66;
  const n = (a: number, gap = 0.3) => Math.max(0, Math.min(4, Math.floor((t - a) / gap) + 1));
  return (
    <group>
      <Label position={[-2.9, 2.05, 0.1]} size={0.15} color={TOK_COL[i]}>token "cat" at position 1</Label>
      <VecRow x={x0} y={1.1} v={EMB[i]} cw={cw} n={n(0.4)} label="e  token embedding" lc={C.slate} />
      {t > 1.9 && <Label position={[x0 - 0.35, 0.58, 0.1]} size={0.2} color={C.ink}>+</Label>}
      <VecRow x={x0} y={0.1} v={PE[i]} cw={cw} n={n(2.2)} label="p  position" lc={C.teal} />
      <Seg a={[x0 - 0.2, -0.38]} b={[x0 + 4 * cw + 0.1, -0.38]} color="#94a3b8" width={2} />
      <VecRow x={x0} y={-0.95} v={X[i]} cw={cw} n={n(4.6, 0.5)} label="x  input vector" lc={C.org} />
      {t > 6.4 && <Label position={[x0 + 2 * cw, -1.6, 0.1]} size={0.14} color={C.slate}>x is what attention receives for "cat"</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="teal" title="e + p for the token cat" times={[0.4, 2.2, 3.4, 4.6, 5.6]} rows={rows(
        <>e = {sp(C.slate, v4(EMB[i]))}</>,
        <>p = {sp(C.teal, v4(PE[i]))}</>,
        <>{'  '}sin 1, cos 1, sin 0.01, cos 0.01</>,
        <>x = e + p</>,
        <>{'  '}= {sp(C.org, v4(X[i]))}</>)} />
    </group>
  );
}
function EmbWave() {
  const t = useSceneTime(), b: Bx = { x0: -5.4, y0: -1.7, w: 7.2, h: 3.4, xr: [0, 12], yr: [-1.1, 1.1] }, prog = 12 * T(t, 0.4, 4.4);
  const cols = [C.blu, C.org, C.grn, C.vio];
  return (
    <group>
      <Axes b={b} title="the four position numbers, as the position p grows" xl="position p" xt={[0, 2, 4, 6, 8, 10, 12]} yt={[-1, 0, 1]} ts={0.12}>
        {cols.map((c, k) => <Poly key={k} b={b} xy={Array.from({ length: 121 }, (_, s) => [s / 10, waveAt(k, s / 10)] as [number, number]).filter((p) => p[0] <= prog)} color={c} width={3} />)}
        {t > 4.6 && [0, 1, 2, 3].map((p) => <group key={p}>{cols.map((c, k) => <Dot key={k} p={[bx(b, p), by(b, waveAt(k, p))]} r={0.07} color={c} z={0.12} />)}<Label position={[bx(b, p) + (p === 0 ? 0.25 : 0), by(b, p % 2 === 0 ? -0.95 : -0.75), 0.1]} size={0.13} color={TOK_COL[p]}>{TOK[p]}</Label></group>)}
      </Axes>
      <DataCard position={[CARD, 0.3, 0]} tone="teal" title="four waves, one per dimension" rows={rows(
        <>{sp(C.blu, 'dim 1')}  sin(p / 1)</>, <>{sp(C.org, 'dim 2')}  cos(p / 1)</>, <>{sp(C.grn, 'dim 3')}  sin(p / 100)</>, <>{sp(C.vio, 'dim 4')}  cos(p / 100)</>,
        'dims 1-2 turn fast, 3-4 turn slowly', 'dots = positions 0 to 3 (our words)', 'each position has its own pattern')} />
    </group>
  );
}
function EmbHeat() {
  const t = useSceneTime(), P = PE_HEAT(), cw = 0.34, ch = 0.115, x0 = -5.0, y0 = 1.7, nShow = Math.floor(24 * T(t, 0.3, 4.0));
  const wl = (i: number) => (2 * Math.PI * Math.pow(10000, (2 * i) / 16));
  return (
    <group>
      <Label position={[x0 + 8 * cw, y0 + 0.3, 0.1]} size={0.14} color="#334155">position code for 24 positions, d = 16</Label>
      {P.map((r, p) => (p < nShow ? r.map((v, k) => <R key={`${p}-${k}`} x={x0 + k * cw} y={y0 - (p + 1) * ch} w={cw - 0.01} h={ch - 0.01} color={divCol(v, 1)} z={0.03} />) : null))}
      <Label position={[x0 + 8 * cw, y0 - 24 * ch - 0.22, 0.1]} size={0.13} color={C.slate}>dimension 1 → 16 (fast waves on the left, slow on the right)</Label>
      <Label position={[x0 - 0.1, y0 - 0.1, 0.1]} size={0.13} color={C.slate} anchorX="right">p = 0</Label>
      <Label position={[x0 - 0.1, y0 - 24 * ch + 0.1, 0.1]} size={0.13} color={C.slate} anchorX="right">p = 23</Label>
      <DataCard position={[CARD, 0.3, 0]} tone="teal" title="wavelength of each pair" rows={rows(
        <>pair 1 repeats every {sp(C.blu, wl(0).toFixed(1))}</>, <>pair 2 repeats every {sp(C.blu, wl(1).toFixed(1))}</>, <>pair 8 repeats every {sp(C.blu, Math.round(wl(7)).toLocaleString('en-US'))}</>,
        'like the hands of a clock:', 'fast hand = fine position,', 'slow hand = rough position', 'our toy model uses d = 4')} />
    </group>
  );
}
function EmbSum() {
  const t = useSceneTime(), cw = 0.56, ch = 0.4, y0 = 1.3, gap = 0.3;
  const part = (a: number) => (i: number) => t > a + i * 0.4;
  return (
    <group>
      <Grid x={-4.9} y={y0} m={EMB} cw={cw} ch={ch} rows={TOK} rowCols={TOK_COL} show={part(0.3)} title="E  token embeddings" />
      {t > 2.2 && <Label position={[-4.9 + 4 * cw + gap / 2, y0 - 2 * ch, 0.1]} size={0.22} color={C.ink}>+</Label>}
      <Grid x={-4.9 + 4 * cw + gap} y={y0} m={PE} cw={cw} ch={ch} show={(i) => part(2.4)(i)} title="P  positions" />
      {t > 4.5 && <Label position={[-4.9 + 8 * cw + gap * 1.5, y0 - 2 * ch, 0.1]} size={0.22} color={C.ink}>=</Label>}
      <Grid x={-4.9 + 8 * cw + gap * 2} y={y0} m={X} cw={cw} ch={ch} show={(i) => part(4.6)(i)} title="X  input vectors" />
      <StepCard position={[CARD, 0.3, 0]} tone="teal" title="all four tokens at once" times={[0.6, 2.4, 4.6, 6.0]} rows={rows(
        'row i of E = embedding of word i', 'row i of P = code of position i', 'X = E + P, one row per word', 'X is the input of block 1')} />
    </group>
  );
}
export function EmbedMovie() {
  return (
    <CycleMovie<EmbK> keys={['hand', 'wave', 'heat', 'sum']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.4 : k === 'wave' ? 8.0 : k === 'heat' ? 7.0 : 8.0)}
      name={(k) => (k === 'hand' ? '1 one token' : k === 'wave' ? '2 the waves' : k === 'heat' ? '3 many dimensions' : '4 all words')}
      cap={(k) => (k === 'hand' ? '1 · "cat": add the position code to its embedding' : k === 'wave' ? '2 · Position numbers are sine and cosine waves' : k === 'heat' ? '3 · Same recipe at d = 16: every row is a new code' : '4 · All four words: X = E + P')}
      render={(k) => (k === 'hand' ? <EmbHand /> : k === 'wave' ? <EmbWave /> : k === 'heat' ? <EmbHeat /> : <EmbSum />)} />
  );
}

/* ================= 2. Q, K, V ================= */
type QkvK = 'hand' | 'all';
function QkvHand() {
  const t = useSceneTime(), gx = -2.8, gy = 1.8, cw = 0.66, ch = 0.38, x = X[QI], q = Q[QI];
  const c = Math.min(3, Math.max(0, Math.floor((t - 1.2) / 1.5))), nq = Math.max(0, Math.min(4, Math.floor((t - 1.2) / 1.5) + 1));
  return (
    <group>
      <Label position={[gx - 0.6, gy + 0.25, 0.1]} size={0.14} color={TOK_COL[QI]}>x (sat)</Label>
      <ColVec x={gx - 0.9} y={gy} v={x} cw={0.8} ch={ch} />
      <Grid x={gx} y={gy} m={WQ} cw={cw} ch={ch} title="W_Q  (learned)" hiCol={t > 1.2 ? c : undefined} size={0.11} />
      <VecRow x={gx} y={gy - 4 * ch - 0.3} v={q} cw={cw} ch={ch} n={nq} label="q" lc={C.org} />
      <StepCard position={[CARD, 0.4, 0]} tone="amber" title="q = x times W_Q, by hand" times={[0.4, 1.2, 2.7, 4.2, 5.7, 7.0]} rows={rows(
        <>x = {sp(TOK_COL[QI], v4(x))}</>,
        ...[0, 1, 2, 3].map((k) => <>q{k + 1}: {termsOf(x, WQ, k).map(sgn).join(' ')} = {sp(C.org, sgn(q[k]))}</>),
        <>each q = x · one column of W_Q</>)} />
    </group>
  );
}
function QkvAll() {
  const t = useSceneTime(), cw = 0.6, ch = 0.3, ax = -5.0, bxx = -2.0;
  const part = (a: number) => (i: number) => t > a + i * 0.25;
  return (
    <group>
      <Grid x={ax} y={1.75} m={X} cw={cw} ch={ch} rows={TOK} rowCols={TOK_COL} show={part(0.3)} hiRow={QI} title="X (inputs)" />
      <Grid x={bxx} y={1.75} m={Q} cw={cw} ch={ch} show={part(1.5)} hiRow={t > 2.8 ? QI : undefined} title="Q = X · W_Q" titleColor={C.org} />
      <Grid x={ax} y={0.0} m={K} cw={cw} ch={ch} rows={TOK} rowCols={TOK_COL} show={part(3.2)} hiRow={t > 4.5 ? QI : undefined} title="K = X · W_K" titleColor={C.blu} />
      <Grid x={bxx} y={0.0} m={V} cw={cw} ch={ch} show={part(4.9)} hiRow={t > 6.2 ? QI : undefined} title="V = X · W_V" titleColor={C.grn} />
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="one vector, three jobs" times={[0.6, 1.8, 3.4, 5.0, 6.6]} rows={rows(
        'same x, three different matrices', <>{sp(C.org, 'q')}  what this word looks for</>, <>{sp(C.blu, 'k')}  what this word advertises</>, <>{sp(C.grn, 'v')}  what it hands over if chosen</>, 'W_Q, W_K, W_V are all learned')} />
    </group>
  );
}
export function QkvMovie() {
  return (
    <CycleMovie<QkvK> keys={['hand', 'all']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : 8.4)}
      name={(k) => (k === 'hand' ? '1 one query by hand' : '2 Q, K, V for all words')}
      cap={(k) => (k === 'hand' ? '1 · "sat": four dot products turn x into q' : '2 · One x, three matrices: q, k and v')}
      render={(k) => (k === 'hand' ? <QkvHand /> : <QkvAll />)} />
  );
}

/* ================= 3. scores: q . k ================= */
type ScK = 'hand' | 'grid';
function ScoreHand() {
  const t = useSceneTime(), q = Q[QI], x0 = -4.6, cw = 0.62, ch = 0.4;
  return (
    <group>
      <VecRow x={x0} y={1.85} v={q} cw={cw} ch={ch} label="q (sat)" lc={C.org} />
      {TOK.map((tk, j) => {
        const a = 0.9 + j * 1.9, y = 1.15 - j * 0.62, tp = dotTerms(q, K[j]), np = Math.max(0, Math.min(4, Math.floor((t - a - 0.5) / 0.25) + 1));
        return (
          <group key={j}>
            {t > a && <VecRow x={x0} y={y} v={K[j]} cw={cw} ch={ch} label={`k ${tk}`} lc={TOK_COL[j]} fill={(v) => divCol(v, 2)} />}
            {t > a + 0.4 && <Label position={[x0 + 4 * cw + 0.2, y + ch / 2, 0.1]} size={0.16} color={C.ink}>×</Label>}
            {t > a + 0.5 && <VecRow x={x0 + 4 * cw + 0.45} y={y} v={tp} cw={cw} ch={ch} n={np} m={1.5} fill={(v) => divCol(v, 1.5)} />}
            {t > a + 1.4 && <>
              <Label position={[x0 + 8 * cw + 0.6, y + ch / 2, 0.1]} size={0.16} color={C.ink}>=</Label>
              <R x={x0 + 8 * cw + 0.78} y={y} w={Math.max(0, S_ALL[QI][j] / 6) * 1.2} h={ch} color={C.vio} opacity={0.5} z={0.03} />
              <Label position={[x0 + 8 * cw + 0.85, y + ch / 2, 0.1]} size={0.15} color={C.vio} anchorX="left">{sgn(S_ALL[QI][j])}</Label>
            </>}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.4, 0]} tone="violet" title="score = q · k, four times" times={[0.4, 1.0, 2.9, 4.8, 6.7]} rows={rows(
        <>q = {sp(C.org, v4(q))}</>,
        ...TOK.map((tk, j) => <>{tk.padEnd(5)}{dotTerms(q, K[j]).map(sgn).join(' ')}={sp(C.vio, sgn(S_ALL[QI][j]))}</>))} />
    </group>
  );
}
function ScoreGrid() {
  const t = useSceneTime(), n = Math.floor((t - 0.5) / 0.3);
  return (
    <group>
      <Label position={[-2.3, 2.05, 0.1]} size={0.15} color="#334155">Q Kᵀ: every query against every key</Label>
      <Grid x={-4.4} y={1.65} m={S_ALL} cw={0.9} ch={0.55} color={(v) => divCol(v, 6)} rows={TOK} rowCols={TOK_COL} cols={TOK} colCols={TOK_COL} show={(i, j) => i * 4 + j <= n} hiRow={t > 6.2 ? QI : undefined} />
      <Label position={[-4.5, 1.9, 0.1]} size={0.12} color={C.slate} anchorX="right">query ↓  key →</Label>
      <StepCard position={[CARD, 0.4, 0]} tone="violet" title="the whole grid at once" times={[0.6, 2.4, 4.4, 6.2, 7.2]} rows={rows(
        'cell (i, j) = q_i · k_j', '16 dot products = one product Q Kᵀ', <>the row of {sp(TOK_COL[QI], 'sat')} is the one we did</>,
        <>biggest: sat·cat = {sp(C.vio, sgn(S_ALL[QI][1]))}</>, 'n words give an n × n grid')} />
    </group>
  );
}
export function ScoreMovie() {
  return (
    <CycleMovie<ScK> keys={['hand', 'grid']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.2 : 9.0)}
      name={(k) => (k === 'hand' ? '1 one row by hand' : '2 every pair')}
      cap={(k) => (k === 'hand' ? '1 · "sat" against each word: multiply, then add' : '2 · Every pair of words: the grid of scores')}
      render={(k) => (k === 'hand' ? <ScoreHand /> : <ScoreGrid />)} />
  );
}

/* ================= 4. softmax ================= */
type SmK = 'hand' | 'grid';
function SoftHand() {
  const t = useSceneTime(), h = HAND, n = t > 8.4 ? 4 : t > 4.6 ? 3 : t > 2.6 ? 2 : t > 0.6 ? 1 : 0;
  return (
    <group>
      <BarTable x={-4.6} y={1.6} rows={TOK} rowCols={TOK_COL} n={n} cw={1.5} ch={0.5} stages={[
        { head: 'score s', vals: h.s, max: 6, color: C.vio },
        { head: 's ÷ 2', vals: h.sc, max: 6, color: C.blu },
        { head: 'e^x', vals: h.ex, max: 18, color: C.org, text: (v) => v.toFixed(2) },
        { head: `÷ ${h.sum} = w`, vals: h.w, max: 1, color: C.grn, text: (v) => v.toFixed(2) },
      ]} />
      {t > 6.6 && <Label position={[-2.0, -0.7, 0.1]} size={0.14} color={C.org}>{`sum = ${h.ex.map((v) => v.toFixed(2)).join(' + ')} = ${h.sum}`}</Label>}
      {t > 10.2 && <Label position={[-2.0, -1.2, 0.1]} size={0.15} color={C.grn}>the weights add up to about 1: a share for each word</Label>}
      <StepCard position={[CARD, 0.4, 0]} tone="green" title="softmax of one row, by hand" times={[0.6, 2.6, 4.6, 6.6, 7.4, 8.6, 9.2, 10.2]} rows={rows(
        <>s = {sp(C.vio, v4(h.s))}</>, <>s/2 = {sp(C.blu, v4(h.sc))}</>, <>{'e^x = '}{sp(C.org, `(${h.ex.map((v) => v.toFixed(2)).join(', ')})`)}</>,
        <>sum = {h.ex.map((v) => v.toFixed(2)).join('+')}</>, <>{'    = '}{sp(C.org, String(h.sum))}</>, <>w = e^x / {h.sum}</>,
        <>{'  = '}{sp(C.grn, `(${h.w.map((v) => v.toFixed(2)).join(', ')})`)}</>, <>sat gives {sp(C.grn, `${Math.round(h.w[1] * 100)}%`)} of its attention to cat</>)} />
    </group>
  );
}
function SoftGrid() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[-2.4, 2.05, 0.1]} size={0.15} color="#334155">attention weights A: each row is one word's shares</Label>
      <Grid x={-4.4} y={1.65} m={A_ALL} cw={0.9} ch={0.55} color={(v) => seqCol(v)} fmt={(v) => v.toFixed(2)} rows={TOK} rowCols={TOK_COL} cols={TOK} colCols={TOK_COL} show={(i) => t > 0.5 + i * 1.2} hiRow={t > 5.6 ? QI : undefined} />
      {A_ALL.map((r, i) => (t > 0.9 + i * 1.2 ? <Label key={i} position={[-0.7, 1.65 - (i + 0.5) * 0.55, 0.1]} size={0.13} color={C.slate} anchorX="left">{`sum ${f2(r.reduce((s, v) => s + v, 0))}`}</Label> : null))}
      <StepCard position={[CARD, 0.4, 0]} tone="green" title="reading the matrix" times={[0.8, 2.0, 3.2, 4.4, 5.8]} rows={rows(
        ...A_ALL.map((r, i) => <>{sp(TOK_COL[i], TOK[i].padEnd(5))}looks most at {sp(TOK_COL[argmax(r)], tokAt(argmax(r)))} ({r[argmax(r)].toFixed(2)})</>),
        'darker = a bigger share')} />
    </group>
  );
}
export function SoftmaxMovie() {
  return (
    <CycleMovie<SmK> keys={['hand', 'grid']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 12.6 : 8.2)}
      name={(k) => (k === 'hand' ? '1 one row by hand' : '2 the attention matrix')}
      cap={(k) => (k === 'hand' ? '1 · Divide by 2, e^x, divide by the sum: shares' : '2 · Each row of the grid becomes shares of 1')}
      render={(k) => (k === 'hand' ? <SoftHand /> : <SoftGrid />)} />
  );
}

/* ================= 5. mix the values ================= */
type MxK = 'hand' | 'all';
function MixHand() {
  const t = useSceneTime(), h = HAND, x0 = -4.6, cw = 0.62, ch = 0.4, sx = -1.5;
  return (
    <group>
      {TOK.map((tk, j) => {
        const y = 1.55 - j * 0.62, a = 2.2 + j * 1.3;
        return (
          <group key={j}>
            <Label position={[x0 - 0.85, y + ch / 2, 0.1]} size={0.13} color={TOK_COL[j]} anchorX="right">{`v ${tk}`}</Label>
            {t > 0.4 && <VecRow x={x0} y={y} v={V[j]} cw={cw} ch={ch} />}
            {t > 1.2 && <Label position={[x0 - 0.45, y + ch / 2, 0.1]} size={0.15} color={C.grn}>{`${h.w[j].toFixed(2)}×`}</Label>}
            {t > a && <Label position={[sx - 0.3, y + ch / 2, 0.1]} size={0.16} color={C.ink}>=</Label>}
            {t > a && <VecRow x={sx} y={y} v={h.terms[j]} cw={cw} ch={ch} m={1} />}
          </group>
        );
      })}
      {t > 6.8 && <Seg a={[sx - 0.1, -1.05]} b={[sx + 4 * cw + 0.1, -1.05]} color="#94a3b8" width={2} />}
      {t > 7.0 && <VecRow x={sx} y={-1.55} v={h.out} cw={cw} ch={ch} n={Math.max(0, Math.min(4, Math.floor((t - 7.0) / 0.4) + 1))} label="sum" lc={C.org} />}
      {t > 9.4 && <Label position={[-2.2, -2.15, 0.1]} size={0.14} color={C.org}>the new vector of "sat" is mostly the value of "cat"</Label>}
      <StepCard position={[CARD, 0.4, 0]} tone="amber" title="weights × values, then add" times={[1.2, 2.2, 3.5, 4.8, 6.1, 7.4, 9.4]} rows={rows(
        <>weights = {sp(C.grn, `(${h.w.map((v) => v.toFixed(2)).join(', ')})`)}</>,
        ...TOK.map((tk, j) => <>{h.w[j].toFixed(2)}×{tk.padEnd(5)}{v4(h.terms[j])}</>),
        <>sum {sp(C.org, v4(h.out))}</>, 'that is the output for "sat"')} />
    </group>
  );
}
function MixAll() {
  const t = useSceneTime(), cw = 0.56, ch = 0.4, y0 = 1.5, i = Math.min(3, Math.floor((t - 1.6) / 1.6)), shown = (r: number) => t > 1.6 + r * 1.6;
  return (
    <group>
      <Grid x={-4.9} y={y0} m={A_ALL} cw={cw} ch={ch} color={(v) => seqCol(v)} fmt={(v) => v.toFixed(2)} rows={TOK} rowCols={TOK_COL} title="A (weights)" hiRow={t > 1.6 ? i : undefined} />
      <Label position={[-2.4, y0 - 2 * ch, 0.1]} size={0.2} color={C.ink}>×</Label>
      <Grid x={-2.15} y={y0} m={V} cw={cw} ch={ch} title="V (values)" titleColor={C.grn} />
      <Label position={[0.35, y0 - 2 * ch, 0.1]} size={0.2} color={C.ink}>=</Label>
      <Grid x={0.6} y={y0} m={OUT_ALL} cw={cw} ch={ch} show={(r) => shown(r)} title="A V (new vectors)" titleColor={C.org} hiRow={t > 1.6 ? i : undefined} />
      <StepCard position={[CARD + 0.3, 0.4, 0]} tone="amber" title="new vector of every word" times={[1.6, 3.2, 4.8, 6.4, 7.6]} rows={rows(
        ...TOK.map((tk, r) => <>{sp(TOK_COL[r], tk.padEnd(5))}{v4(OUT_ALL[r])}</>), 'Out = A V: each word is now a mix')} />
    </group>
  );
}
export function MixMovie() {
  return (
    <CycleMovie<MxK> keys={['hand', 'all']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 11.8 : 9.0)}
      name={(k) => (k === 'hand' ? '1 one row by hand' : '2 all four words')}
      cap={(k) => (k === 'hand' ? '1 · Scale each value by its weight, then add' : '2 · The same for every row: A times V')}
      render={(k) => (k === 'hand' ? <MixHand /> : <MixAll />)} />
  );
}
