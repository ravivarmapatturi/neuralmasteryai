/**
 * Linear attention story movies, part 1 (steps 1-4): why softmax attention costs n x n, the kernel trick (phi instead of exp),
 * multiplying in the other order (state S) and the same thing as a running state. Each scene starts with the arithmetic on one
 * word ("down" or "sat" in "the cat sat down"), then the picture, then the general view. Numbers: linAttnStoryData.ts.
 */
import { Axes, BarTable, CAM, C, CycleMovie, Grid, Label, Poly, R, Seg, StepCard, VecRow, bx, by, divCol, ease, rows, seg, seqCol, sgn, sp, useSceneTime, type Bx } from './AttnKit';
import { CARD } from './AttnMovies1';
import { Outline } from './LossKit';
import {
  COST, HAND_D, HAND_N, KV_NUMBERS, LIN, MEM, OUTERS, PK, PQ, QI, QR, KR, RUN, SOFT, STATE_NUMBERS, TOK, TOK_COL, dotTerms, fN, qsTerms, big,
} from './linAttnStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const v2 = (v: number[]) => `(${v.map(fN).join(', ')})`;
const m2 = (M: number[][]) => `[[${M[0].map(fN).join(', ')}], [${M[1].map(fN).join(', ')}]]`;
const mixCol = (v: number) => divCol(v, 3);

/* ================= 1. why softmax attention costs n x n ================= */
type CostK = 'hand' | 'grid';
function CostHand() {
  const t = useSceneTime(), h = SOFT[QI], x0 = -4.8;
  const n = t > 7.4 ? 3 : t > 4.4 ? 2 : t > 1.0 ? 1 : 0;
  return (
    <group>
      <Label position={[-2.9, 2.15, 0.1]} size={0.15} color={TOK_COL[QI]}>the last word "down" asks all 4 words (the factor 1/√d is already inside q)</Label>
      <BarTable x={x0} y={1.7} rows={TOK} rowCols={TOK_COL} n={n} cw={1.55} ch={0.5} stages={[
        { head: 'score q·k', vals: h.s, max: 3, color: C.vio },
        { head: 'e^score', vals: h.ex, max: 12, color: C.org, text: (v) => v.toFixed(2) },
        { head: `÷ ${h.sum} = weight`, vals: h.w, max: 1, color: C.grn, text: (v) => v.toFixed(2) },
      ]} />
      {t > 9.6 && <Label position={[-2.3, -0.6, 0.1]} size={0.14} color={C.org}>{`weights × values: (${h.out.map((v) => v.toFixed(2)).join(', ')}) is the new vector of "down"`}</Label>}
      {t > 10.6 && <Label position={[-2.3, -1.1, 0.1]} size={0.14} color={C.red}>every word needed its own e^score, and "down" needed all four of them</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="softmax attention, one word" times={[0.4, 1.0, 2.2, 3.4, 4.4, 5.6, 7.4, 8.4, 9.6]} rows={rows(
        <>q = {sp(C.org, `(${QR[QI].join(', ')})`)}</>,
        ...TOK.map((tk, j) => <>{tk.padEnd(5)}{dotTerms(QR[QI], KR[j]).map(sgn).join(' + ')} = {sp(C.vio, sgn(h.s[j]))}</>).slice(0, 3),
        <>down {dotTerms(QR[QI], KR[3]).map(sgn).join(' + ')} = {sp(C.vio, sgn(h.s[3]))}</>,
        <>e^s = {sp(C.org, `(${h.ex.map((v) => v.toFixed(2)).join(', ')})`)}</>,
        <>sum = {sp(C.org, String(h.sum))}</>,
        <>w = {sp(C.grn, `(${h.w.map((v) => v.toFixed(2)).join(', ')})`)}</>,
        <>out = Σ w·v = {sp(C.org, `(${h.out.map((v) => v.toFixed(2)).join(', ')})`)}</>)} />
    </group>
  );
}
function CostGrid() {
  const t = useSceneTime(), cs = 0.17, ns = [4, 8, 16], xs = [-5.4, -3.9, -1.9], yb = -1.5;
  return (
    <group>
      <Label position={[-3.3, 2.1, 0.1]} size={0.15} color="#334155">every word against every word: the score grid</Label>
      {ns.map((n, k) => {
        const g = T(t, 0.4 + k * 1.8, 1.6 + k * 1.8), shown = Math.floor(n * n * g);
        return (
          <group key={n}>
            {Array.from({ length: n * n }, (_, c) => (c < shown ? <R key={c} x={xs[k] + (c % n) * cs} y={yb + (n - 1 - Math.floor(c / n)) * cs} w={cs - 0.02} h={cs - 0.02} color={C.blu} opacity={0.6} z={0.03} /> : null))}
            <Outline x={xs[k]} y={yb} w={n * cs} h={n * cs} color="#475569" width={1.2} z={0.06} />
            {g > 0.95 && <Label position={[xs[k] + (n * cs) / 2, yb - 0.25, 0.1]} size={0.14} color="#334155">{`${n} words: ${n * n}`}</Label>}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="counting multiply-adds" times={[0.6, 2.0, 3.4, 4.8, 6.2, 7.4]} rows={rows(
        <>n = 4 words, d = 2 numbers</>, <>Q Kᵀ: 4×4 scores × 2 = {sp(C.blu, String(HAND_N * HAND_N * HAND_D))}</>, <>(scores) × V: 16 × 2 = {sp(C.blu, String(HAND_N * HAND_N * HAND_D))}</>,
        <>total 2 n² d = {sp(C.red, String(COST.quad(HAND_N, HAND_D)))}</>, <>8 words: {sp(C.red, String(COST.quad(8, HAND_D)))} (4 times more)</>, <>1,000 words, d = 128: {sp(C.red, big(COST.quad(1000, 128)))}</>)} />
    </group>
  );
}
export function CostMovie() {
  return (
    <CycleMovie<CostK> keys={['hand', 'grid']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 12.4 : 9.0)}
      name={(k) => (k === 'hand' ? '1 one word by hand' : '2 the grid grows')}
      cap={(k) => (k === 'hand' ? '1 · "down" scores all four words, then e^x and a sum' : '2 · Double the words and the grid gets four times bigger')}
      render={(k) => (k === 'hand' ? <CostHand /> : <CostGrid />)} />
  );
}

/* ================= 2. the kernel trick: phi instead of exp ================= */
type KerK = 'hand' | 'map' | 'weights';
function KerHand() {
  const t = useSceneTime(), q = PQ[QI], x0 = -4.7, cw = 0.6, ch = 0.4, l = LIN[QI];
  return (
    <group>
      <VecRow x={x0} y={1.95} v={QR[QI]} cw={cw} ch={ch} label="q raw" lc={C.org} />
      {t > 1.4 && <VecRow x={x0 + 3.3} y={1.95} v={q} cw={cw} ch={ch} label="φ(q) = q + 1" lc={C.org} labelRight fmt={(v) => v.toFixed(1)} />}
      {TOK.map((tk, j) => {
        const a = 2.6 + j * 1.7, y = 1.2 - j * 0.58, tp = dotTerms(q, PK[j]);
        return (
          <group key={j}>
            {t > a && <VecRow x={x0} y={y} v={PK[j]} cw={cw} ch={ch} label={`φ(k ${tk})`} lc={TOK_COL[j]} fmt={(v) => v.toFixed(1)} />}
            {t > a + 0.4 && <Label position={[x0 + 2 * cw + 0.2, y + ch / 2, 0.1]} size={0.16} color={C.ink}>×</Label>}
            {t > a + 0.5 && <VecRow x={x0 + 2 * cw + 0.4} y={y} v={tp} cw={0.7} ch={ch} m={6} />}
            {t > a + 1.1 && <>
              <Label position={[x0 + 2 * cw + 0.4 + 2 * 0.7 + 0.2, y + ch / 2, 0.1]} size={0.16} color={C.ink}>=</Label>
              <R x={x0 + 2 * cw + 0.4 + 2 * 0.7 + 0.4} y={y} w={(l.s[j] / 9) * 1.4} h={ch} color={C.vio} opacity={0.5} z={0.03} />
              <Label position={[x0 + 2 * cw + 0.4 + 2 * 0.7 + 0.45, y + ch / 2, 0.1]} size={0.15} color={C.vio} anchorX="left">{sgn(l.s[j])}</Label>
            </>}
          </group>
        );
      })}
      {t > 9.8 && <Label position={[-2.2, -1.35, 0.1]} size={0.14} color={C.grn}>{`weights = score ÷ ${l.den} = (${l.w.map((v) => v.toFixed(2)).join(', ')})`}</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="violet" title="φ(q)·φ(k) instead of e^(q·k)" times={[0.4, 1.4, 2.6, 3.8, 5.5, 7.2, 8.9, 9.8, 10.8, 12.0]} rows={rows(
        <>q = {sp(C.org, `(${QR[QI].join(', ')})`)}</>, <>φ(x) = x + 1  (x &gt; 0)</>, <>φ(q) = {sp(C.org, `(${q.map((v) => v.toFixed(1)).join(', ')})`)}</>,
        ...TOK.map((tk, j) => <>{tk.padEnd(5)}{dotTerms(q, PK[j]).map(sgn).join(' + ')} = {sp(C.vio, sgn(l.s[j]))}</>).slice(0, 3),
        <>down {dotTerms(q, PK[3]).map(sgn).join(' + ')} = {sp(C.vio, sgn(l.s[3]))}</>,
        <>sum = {sp(C.vio, String(l.den))}</>,
        <>num = Σ s·v = {sp(C.org, v2(l.num))}</>,
        <>out = num ÷ sum = {sp(C.grn, v2(l.out))}</>)} />
    </group>
  );
}
function KerMap() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.6, w: 6.0, h: 3.2, xr: [-3, 3], yr: [0, 4] }, prog = -3 + 6 * T(t, 0.4, 3.4);
  const ex = Array.from({ length: 121 }, (_, i) => [-3 + i * 0.05, Math.exp(-3 + i * 0.05)] as [number, number]);
  const el = Array.from({ length: 121 }, (_, i) => { const x = -3 + i * 0.05; return [x, x > 0 ? x + 1 : Math.exp(x)] as [number, number]; });
  return (
    <group>
      <Axes b={b} title="the exponential and the feature map φ" xl="x" xt={[-3, -2, -1, 0, 1, 2, 3]} yt={[0, 1, 2, 3, 4]} ts={0.12}>
        <Poly b={b} xy={ex.filter((p) => p[0] <= prog && p[1] <= 4)} color={C.red} width={3} />
        <Poly b={b} xy={el.filter((p) => p[0] <= prog)} color={C.blu} width={3} />
      </Axes>
      <Label position={[bx(b, 1.55), by(b, 3.75), 0.1]} size={0.13} color={C.red} anchorX="left">e^x (softmax): explodes</Label>
      <Label position={[bx(b, 1.2), by(b, 2.1), 0.1]} size={0.13} color={C.blu} anchorX="left">φ(x) = elu(x) + 1: gentle</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="violet" title="φ(x) = x + 1, or e^x if x ≤ 0" times={[0.6, 1.6, 2.6, 3.6, 4.6, 5.8, 6.8]} rows={rows(
        <>x = -2:  φ = e^-2 = {sp(C.blu, '0.14')}</>, <>x = -1:  φ = e^-1 = {sp(C.blu, '0.37')}</>, <>x =  0:  φ = {sp(C.blu, '1.00')}</>, <>x =  1:  φ = 1 + 1 = {sp(C.blu, '2.00')}</>,
        <>x =  2:  φ = 2 + 1 = {sp(C.blu, '3.00')}, e^2 = {sp(C.red, '7.39')}</>, 'φ is never negative or zero,', 'so every score stays above 0')} />
    </group>
  );
}
function KerWeights() {
  const t = useSceneTime(), cw = 0.62, ch = 0.5, pad = (r: number[]) => [0, 1, 2, 3].map((j) => r[j] ?? 0);
  const part = (a: number) => (i: number, j: number) => t > a + i * 0.7 && j <= i;
  return (
    <group>
      <Grid x={-5.0} y={1.4} m={SOFT.map((r) => pad(r.w))} cw={cw} ch={ch} color={(v) => seqCol(v)} fmt={(v) => v.toFixed(2)} rows={TOK} rowCols={TOK_COL} cols={TOK} colCols={TOK_COL} show={part(0.4)} title="softmax weights" titleColor={C.red} hiRow={t > 3.4 ? QI : undefined} />
      <Grid x={-2.0} y={1.4} m={LIN.map((r) => pad(r.w))} cw={cw} ch={ch} color={(v) => seqCol(v)} fmt={(v) => v.toFixed(2)} cols={TOK} colCols={TOK_COL} show={part(3.8)} title="linear weights φ(q)·φ(k) ÷ sum" titleColor={C.blu} hiRow={t > 7.0 ? QI : undefined} />
      <StepCard position={[CARD, 0.3, 0]} tone="violet" title="what changed in the weights" times={[0.6, 3.6, 7.0, 8.0, 9.0]} rows={rows(
        <>softmax row "down": peak {sp(C.red, '0.59')} on cat</>, <>linear row "down": at most {sp(C.blu, '0.30')}</>, 'a lower triangle: no peeking ahead',
        'linear weights are flatter:', 'the sharp "pick one word" is gone')} />
    </group>
  );
}
export function KernelMovie() {
  return (
    <CycleMovie<KerK> keys={['hand', 'map', 'weights']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 13.0 : k === 'map' ? 8.4 : 10.4)}
      name={(k) => (k === 'hand' ? '1 one word by hand' : k === 'map' ? '2 the feature map' : '3 all four rows')}
      cap={(k) => (k === 'hand' ? '1 · Same word, but score = φ(q)·φ(k): no exponential' : k === 'map' ? '2 · φ stays small and positive where e^x explodes' : '3 · Both methods side by side: linear weights are flatter')}
      render={(k) => (k === 'hand' ? <KerHand /> : k === 'map' ? <KerMap /> : <KerWeights />)} />
  );
}

/* ================= 3. reorder the multiplication: state S ================= */
type OrdK = 'hand' | 'paths';
function OrdHand() {
  const t = useSceneTime(), cw = 0.5, ch = 0.34, gap = 1.28, x0 = -5.4, y0 = 1.55, R_ = RUN[3];
  const nS = (a: number) => (i: number) => t > a + i * 0.15;
  return (
    <group>
      {OUTERS.map((M, j) => (
        <group key={j}>
          {t > 0.5 + j * 1.5 && <Grid x={x0 + j * gap} y={y0} m={M} cw={cw} ch={ch} fmt={(v) => fN(v)} color={mixCol} title={`${TOK[j]}`} titleColor={TOK_COL[j]} size={0.1} />}
          {j > 0 && t > 0.5 + j * 1.5 && <Label position={[x0 + j * gap - 0.15, y0 - ch, 0.1]} size={0.2} color={C.ink}>+</Label>}
        </group>
      ))}
      {t > 7.0 && <Label position={[x0 + 4 * gap - 0.1, y0 - ch, 0.1]} size={0.2} color={C.ink}>=</Label>}
      {t > 7.0 && <Grid x={x0 + 4 * gap + 0.2} y={y0} m={R_.S} cw={cw} ch={ch} fmt={fN} color={mixCol} show={nS(7.0)} title="S" titleColor={C.org} hiRow={undefined} size={0.1} />}
      {t > 0.3 && <Label position={[-3.0, 2.2, 0.1]} size={0.14} color="#334155">each word adds φ(k) vᵀ: a 2 × 2 grid, no matter how many words</Label>}
      {t > 8.8 && <VecRow x={-5.3} y={-0.55} v={PQ[QI]} cw={0.6} ch={0.4} label="φ(q)" lc={C.org} fmt={(v) => v.toFixed(1)} />}
      {t > 9.2 && <Label position={[-3.85, -0.35, 0.1]} size={0.2} color={C.ink}>×</Label>}
      {t > 9.2 && <Grid x={-3.6} y={-0.05} m={R_.S} cw={0.5} ch={0.34} fmt={fN} color={mixCol} size={0.1} />}
      {t > 10.4 && <Label position={[-2.3, -0.4, 0.1]} size={0.2} color={C.ink}>=</Label>}
      {t > 10.4 && <VecRow x={-2.1} y={-0.55} v={R_.num} cw={1.0} ch={0.4} label="num" lc={C.org} labelRight fmt={fN} />}
      {t > 12.4 && <VecRow x={-5.3} y={-1.5} v={R_.out} cw={0.9} ch={0.4} label="out = num ÷ den" lc={C.grn} labelRight />}
      <StepCard position={[CARD, 0.3, 0]} tone="amber" title="build S once, then read it" times={[0.6, 2.0, 3.4, 4.8, 6.6, 7.8, 8.8, 10.4, 11.2, 12.4, 13.2]} rows={rows(
        <>φ(k_cat) = (2.0, 1.2), v = (1.0, 0.8)</>, <>cat grid = {sp(C.org, m2(OUTERS[1]))}</>,
        <>S11 = {OUTERS.map((M) => fN(M[0][0])).join(' + ').replace(/\+ -/g, '- ')}</>, <>{'    = '}{sp(C.org, fN(RUN[3].S[0][0]))}  (other cells alike)</>,
        <>z = Σ φ(k) = {sp(C.org, v2(R_.z))}</>, <>S = {sp(C.org, m2(R_.S))}</>,
        <>num1 = {qsTerms(QI, 0).map(fN).join(' + ')} = {sp(C.org, fN(R_.num[0]))}</>, <>num2 = {qsTerms(QI, 1).map(fN).join(' + ')} = {sp(C.org, fN(R_.num[1]))}</>,
        <>den = φ(q)·z = {sp(C.org, String(R_.den))}</>, <>out = {sp(C.grn, v2(R_.out))}</>, <>the same as step 2</>)} />
    </group>
  );
}
function OrdPaths() {
  const t = useSceneTime(), cs = 0.34, y0 = 1.0, R_ = RUN[3];
  return (
    <group>
      <Label position={[-4.2, 2.1, 0.1]} size={0.14} color={C.red}>(φQ φKᵀ) V: grid first</Label>
      {Array.from({ length: 16 }, (_, c) => (t > 0.4 + c * 0.08 ? <R key={c} x={-5.2 + (c % 4) * cs} y={y0 + (3 - Math.floor(c / 4)) * cs - 0.4} w={cs - 0.04} h={cs - 0.04} color={C.blu} opacity={0.6} z={0.03} /> : null))}
      <Outline x={-5.2} y={y0 - 0.4} w={4 * cs} h={4 * cs} color="#475569" width={1.2} z={0.06} />
      {t > 2.0 && <Label position={[-4.5, y0 - 0.8, 0.1]} size={0.13} color={C.red}>n × n = 16 scores</Label>}
      <Label position={[-1.2, 2.1, 0.1]} size={0.14} color={C.grn}>φQ (φKᵀ V): state first</Label>
      {[0, 1, 2, 3].map((c) => (t > 2.6 + c * 0.2 ? <R key={c} x={-1.9 + (c % 2) * cs} y={y0 + (1 - Math.floor(c / 2)) * cs + 0.3} w={cs - 0.04} h={cs - 0.04} color={C.grn} opacity={0.6} z={0.03} /> : null))}
      <Outline x={-1.9} y={y0 + 0.3} w={2 * cs} h={2 * cs} color="#475569" width={1.2} z={0.06} />
      {t > 3.8 && <Label position={[-1.5, y0 - 0.1, 0.1]} size={0.13} color={C.grn}>S: 2 × 2, fixed</Label>}
      {t > 5.0 && <VecRow x={-4.9} y={-1.5} v={R_.out} cw={0.8} ch={0.4} label="out" lc={C.ink} />}
      {t > 5.4 && <Label position={[-3.3, -0.85, 0.1]} size={0.14} color={C.ink}>both orders: the same output</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="amber" title="two orders, same answer" times={[0.6, 2.2, 3.8, 5.4, 6.6, 7.8]} rows={rows(
        'grid first: n × n scores', <>cost 2 n² d = {sp(C.red, String(COST.quad(4, 2)))} at n = 4</>, 'state first: d × d numbers', <>cost 2 n d² = {sp(C.grn, String(COST.lin(4, 2)))} at n = 4</>,
        <>n = 8: {sp(C.red, String(COST.quad(8, 2)))} vs {sp(C.grn, String(COST.lin(8, 2)))}</>, 'n doubles: 4x vs only 2x')} />
    </group>
  );
}
export function OrderMovie() {
  return (
    <CycleMovie<OrdK> keys={['hand', 'paths']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 14.4 : 9.0)}
      name={(k) => (k === 'hand' ? '1 build S by hand' : '2 two orders')}
      cap={(k) => (k === 'hand' ? '1 · Add one 2×2 grid per word, then read it with φ(q)' : '2 · Skip the n×n grid: the same output from a fixed-size S')}
      render={(k) => (k === 'hand' ? <OrdHand /> : <OrdPaths />)} />
  );
}

/* ================= 4. the running state ================= */
type RunK = 'hand' | 'table' | 'memory';
function RunHand() {
  const t = useSceneTime(), i = 2, cw = 0.55, ch = 0.36, y0 = 1.55, P = RUN[i - 1], Q_ = RUN[i];
  return (
    <group>
      <Label position={[-3.0, 2.0, 0.1]} size={0.14} color={TOK_COL[i]}>the word "sat" arrives: update S, then read it with φ(q_sat)</Label>
      <Grid x={-5.3} y={y0} m={P.S} cw={cw} ch={ch} fmt={fN} color={mixCol} title="S before" titleColor={C.slate} size={0.11} />
      {t > 1.6 && <Label position={[-3.9, y0 - ch, 0.1]} size={0.2} color={C.ink}>+</Label>}
      {t > 1.6 && <Grid x={-3.6} y={y0} m={OUTERS[i]} cw={cw} ch={ch} fmt={fN} color={mixCol} title="φ(k) vᵀ of sat" titleColor={TOK_COL[i]} size={0.11} />}
      {t > 3.8 && <Label position={[-2.2, y0 - ch, 0.1]} size={0.2} color={C.ink}>=</Label>}
      {t > 3.8 && <Grid x={-1.9} y={y0} m={Q_.S} cw={cw} ch={ch} fmt={fN} color={mixCol} show={(a, b) => t > 3.8 + (a * 2 + b) * 0.2} title="S now" titleColor={C.org} size={0.11} />}
      {t > 6.2 && <VecRow x={-5.3} y={-0.55} v={PQ[i]} cw={0.6} ch={0.4} label="φ(q)" lc={C.org} fmt={(v) => v.toFixed(1)} />}
      {t > 7.2 && <VecRow x={-3.5} y={-0.55} v={Q_.num} cw={0.9} ch={0.4} label="num" lc={C.org} fmt={fN} />}
      {t > 9.0 && <VecRow x={-5.3} y={-1.4} v={Q_.out} cw={0.9} ch={0.4} label="y" lc={C.grn} />}
      <StepCard position={[CARD, 0.3, 0]} tone="green" title='word "sat": S_t = S_t-1 + φ(k) vᵀ' times={[0.4, 1.6, 2.8, 3.8, 5.0, 6.2, 7.2, 8.2, 9.0]} rows={rows(
        <>S before = {sp(C.slate, m2(P.S))}</>, <>φ(k) = (1.3, 1.8), v = (-0.3, 0.6)</>, <>add {sp(C.org, m2(OUTERS[i]))}</>, <>S now = {sp(C.org, m2(Q_.S))}</>,
        <>z now = {v2(P.z)} + (1.3, 1.8) = {sp(C.org, v2(Q_.z))}</>, <>num = φ(q)ᵀS = {sp(C.org, v2(Q_.num))}</>, <>den = φ(q)·z = {sp(C.org, String(Q_.den))}</>, <>y = num ÷ den</>, <>{'  = '}{sp(C.grn, v2(Q_.out))}</>)} />
    </group>
  );
}
function RunTable() {
  const t = useSceneTime(), x0 = -5.4, y0 = 1.7, rh = 0.5;
  const diff = Math.max(...RUN.flatMap((r, k) => r.out.map((v, c) => Math.abs(v - LIN[k].out[c]))));
  return (
    <group>
      {['word', 'S after the word', 'y (state)', 'y (grid)'].map((h, k) => <Label key={h} position={[[x0, x0 + 1.0, x0 + 4.4, x0 + 5.9][k], y0 + 0.2, 0.1]} size={0.13} color="#334155" anchorX="left">{h}</Label>)}
      {RUN.map((r, k) => (t > 0.5 + k * 1.6 ? (
        <group key={k}>
          <Label position={[x0, y0 - (k + 0.5) * rh, 0.1]} size={0.14} color={TOK_COL[k]} anchorX="left">{TOK[k]}</Label>
          <Label position={[x0 + 1.0, y0 - (k + 0.5) * rh, 0.1]} size={0.12} color={C.ink} anchorX="left">{m2(r.S)}</Label>
          <Label position={[x0 + 4.4, y0 - (k + 0.5) * rh, 0.1]} size={0.13} color={C.org} anchorX="left">{v2(r.out)}</Label>
          {t > 1.1 + k * 1.6 && <Label position={[x0 + 5.9, y0 - (k + 0.5) * rh, 0.1]} size={0.13} color={C.blu} anchorX="left">{v2(LIN[k].out)}</Label>}
        </group>
      ) : null))}
      <StepCard position={[CARD, -0.5, 0]} tone="green" title="two ways, the same eight numbers" times={[1.0, 2.6, 4.2, 6.6, 7.6]} rows={rows(
        'state: one 2×2 update per word', 'grid: a row of the n × n matrix', <>largest difference: {sp(C.grn, diff.toFixed(2))}</>, 'a linear-attention layer is an RNN:', 'the state S is its memory')} />
    </group>
  );
}
function RunMemory() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 16], yr: [0, 70] }, prog = 16 * T(t, 0.4, 4.2);
  const pts = Array.from({ length: 17 }, (_, n) => n).filter((n) => n <= prog);
  return (
    <group>
      <Axes b={b} title="numbers kept after n words (d = 2)" xl="words so far, n" xt={[0, 4, 8, 12, 16]} yt={[0, 20, 40, 60]} ts={0.12}>
        <Poly b={b} xy={pts.map((n) => [n, KV_NUMBERS(n)] as [number, number])} color={C.red} width={3} />
        <Poly b={b} xy={pts.map((n) => [n, STATE_NUMBERS] as [number, number])} color={C.grn} width={3} />
      </Axes>
      {t > 4.4 && <Label position={[bx(b, 7), by(b, KV_NUMBERS(7)) + 0.3, 0.1]} size={0.13} color={C.red} anchorX="right">keys and values: 4n</Label>}
      {t > 4.4 && <Label position={[bx(b, 8), by(b, STATE_NUMBERS) + 0.25, 0.1]} size={0.13} color={C.grn}>S and z: always 6</Label>}
      <Seg a={[bx(b, 4), by(b, 0)]} b={[bx(b, 4), by(b, 16)]} color="#94a3b8" dashed width={1.5} />
      <StepCard position={[CARD, 0.3, 0]} tone="green" title="memory while writing text" times={[0.6, 2.0, 3.4, 4.8, 6.0, 7.2]} rows={rows(
        <>4 words: keys + values = {sp(C.red, String(KV_NUMBERS(4)))}</>, <>4 words: S + z = {sp(C.grn, String(STATE_NUMBERS))}</>, <>16 words: {sp(C.red, String(KV_NUMBERS(16)))} vs {sp(C.grn, String(STATE_NUMBERS))}</>,
        <>1,000 words, d = 128:</>, <>{'  '}{sp(C.red, MEM.kv(1000, 128).toLocaleString('en-US'))} vs {sp(C.grn, MEM.lin(128).toLocaleString('en-US'))}</>, 'no growing KV cache')} />
    </group>
  );
}
export function RunMovie() {
  return (
    <CycleMovie<RunK> keys={['hand', 'table', 'memory']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 11.0 : k === 'table' ? 9.0 : 9.0)}
      name={(k) => (k === 'hand' ? '1 one update by hand' : k === 'table' ? '2 all four words' : '3 memory')}
      cap={(k) => (k === 'hand' ? '1 · One new word: add a 2×2 grid to S, then read S' : k === 'table' ? '2 · The running state gives the same outputs as the grid' : '3 · The state does not grow, a KV cache does')}
      render={(k) => (k === 'hand' ? <RunHand /> : k === 'table' ? <RunTable /> : <RunMemory />)} />
  );
}
