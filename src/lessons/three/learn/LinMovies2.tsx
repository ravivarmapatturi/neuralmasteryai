/**
 * Linear attention story movies, part 2 (steps 5-9): what a fixed-size state can remember, the delta rule, a state-space model by
 * hand, discretisation, and the convolution view of the same recurrence. Arithmetic on one example first, then the picture, then
 * the general view. Numbers: linAttnStoryData.ts.
 */
import { Axes, BarCell, C, CAM, Cell, CycleMovie, Grid, Label, Poly, R, StepCard, VecRow, bx, by, divCol, ease, rows, seg, sp, useSceneTime, Dot, type Bx } from './AttnKit';
import { CARD } from './AttnMovies1';
import {
  A2, B2, C2, CONV_Y, DELTA_HAND, DISC_DELTAS, DM, KERNEL, KERNEL_V, MEM_PAIRS, MEM_S2, MEM_S3, RECALL, RECALL_N, SSM_LONG, SSM_LONG_X, SSM_RUN, XS, DA, euler, exactStep, fN, readS, recallAt, stepRun, zoh,
} from './linAttnStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const v2 = (v: number[]) => `(${v.map(fN).join(', ')})`;
const m2 = (M: number[][]) => `[[${M[0].map(fN).join(', ')}], [${M[1].map(fN).join(', ')}]]`;
const mixCol = (v: number) => divCol(v, 5);
const OK = '✓', NO = '✗';

/* ================= 5. what a fixed state can remember ================= */
type MemK = 'hand' | 'curve';
function MemHand() {
  const t = useSceneTime(), cw = 0.7, ch = 0.42, P = MEM_PAIRS;
  const S = t > 7.4 ? MEM_S3 : MEM_S2;
  const reads: { lab: string; k: number }[] = [{ lab: 'k1', k: 0 }, { lab: 'k2', k: 1 }, { lab: 'k3', k: 2 }];
  const show = (r: number) => (r < 2 ? t > 3.6 + r * 0.8 : t > 9.4);
  return (
    <group>
      {t > 0.3 && <Grid x={-5.2} y={1.6} m={S} cw={cw} ch={ch} fmt={fN} color={mixCol} title={t > 7.4 ? 'S after 3 pairs' : 'S after 2 pairs'} titleColor={t > 7.4 ? C.red : C.org} />}
      <Label position={[-3.3, 0.55, 0.1]} size={0.13} color={C.slate}>2 × 2 = only 4 numbers of memory</Label>
      {reads.map((r, i) => {
        const y = 1.45 - i * 0.62, s = i === 2 ? readS(P[2].k, MEM_S3) : readS(P[i].k, i < 2 && t > 7.4 ? MEM_S3 : MEM_S2), good = s.every((v, c) => Math.abs(v - P[i].v[c]) < 1e-9);
        return show(i) ? (
          <group key={i}>
            <Label position={[-1.7, y, 0.1]} size={0.13} color={C.ink} anchorX="left">{`read ${r.lab}:`}</Label>
            <Label position={[-0.6, y, 0.1]} size={0.14} color={good ? C.grn : C.red} anchorX="left">{`${v2(s)}  want ${v2(P[i].v)}  ${good ? OK : NO}`}</Label>
          </group>
        ) : null;
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="rose" title="S = Σ k vᵀ: write, then read" times={[0.4, 1.6, 2.8, 3.6, 5.6, 7.4, 8.4, 9.4, 10.6]} rows={rows(
        <>write k1 = (1, 0) → v = (3, 1)</>, <>write k2 = (0, 1) → v = (2, 4)</>, <>S = {sp(C.org, m2(MEM_S2))}</>, <>read k1: kᵀS = {sp(C.grn, v2(readS(P[0].k, MEM_S2)))} {OK}</>,
        <>write k3 = (0.6, 0.8) → v = (1, 5)</>, <>S = {sp(C.red, m2(MEM_S3))}</>, <>read k1 = {sp(C.red, v2(readS(P[0].k, MEM_S3)))}, want (3, 1)</>,
        <>read k3: 0.6·(3.6, 4)+0.8·(2.8, 8)</>, <>{'  = '}{sp(C.red, v2(readS(P[2].k, MEM_S3)))}, want (1, 5)</>)} />
    </group>
  );
}
function MemCurve() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 32], yr: [0, 2.2] }, prog = 32 * T(t, 0.4, 4.4);
  const pts = RECALL_N.map((n, i) => [n, RECALL.add[i]] as [number, number]);
  return (
    <group>
      <Axes b={b} title={`read-back error, ${DM}×${DM} state, additive writes (seeded)`} xl="pairs written" xt={[0, 8, 16, 24, 32]} yt={[0, 0.5, 1, 1.5, 2]} ts={0.12}>
        <Poly b={b} xy={pts.filter((p) => p[0] <= prog)} color={C.red} width={3} />
        {pts.filter((p) => p[0] <= prog).map((p) => <Dot key={p[0]} p={[bx(b, p[0]), by(b, p[1])]} r={0.07} color={C.red} z={0.12} />)}
      </Axes>
      {t > 5 && <Label position={[bx(b, 12), by(b, 0.45), 0.1]} size={0.12} color={C.slate} anchorX="left">error 1 = as big as the value itself</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="rose" title="more pairs, more blur" times={[0.6, 1.8, 3.0, 4.2, 5.4, 6.4]} rows={rows(
        <>1 pair: error {sp(C.grn, recallAt(RECALL.add, 1).toFixed(2))}</>, <>2 pairs: {sp(C.org, recallAt(RECALL.add, 2).toFixed(2))}</>, <>8 pairs: {sp(C.red, recallAt(RECALL.add, 8).toFixed(2))}</>,
        <>32 pairs: {sp(C.red, recallAt(RECALL.add, 32).toFixed(2))}</>, <>state: {DM}×{DM} = {DM * DM} numbers</>, 'a KV cache would keep all 32 exactly')} />
    </group>
  );
}
export function MemoryMovie() {
  return (
    <CycleMovie<MemK> keys={['hand', 'curve']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 12.4 : 8.4)}
      name={(k) => (k === 'hand' ? '1 three pairs in 2×2' : '2 error grows')}
      cap={(k) => (k === 'hand' ? '1 · Two pairs fit exactly; the third blurs everything' : '2 · The read-back error as pairs pile up in one state')}
      render={(k) => (k === 'hand' ? <MemHand /> : <MemCurve />)} />
  );
}

/* ================= 6. the delta rule ================= */
type DelK = 'hand' | 'curve';
function DelHand() {
  const t = useSceneTime(), d = DELTA_HAND, cw = 0.8, ch = 0.42;
  return (
    <group>
      <Label position={[-4.0, 2.15, 0.1]} size={0.14} color="#334155">key (1, 0) was written with v = (3, 1); now the value changes to (5, 2)</Label>
      <Grid x={-5.2} y={1.55} m={d.S1} cw={cw} ch={ch} fmt={fN} color={mixCol} title="S before" />
      {t > 2.0 && <Grid x={-3.0} y={1.55} m={d.addS} cw={cw} ch={ch} fmt={fN} color={mixCol} title="add rule: S + k v'ᵀ" titleColor={C.red} />}
      {t > 3.2 && <Label position={[-3.0 + 0.8, 0.45, 0.1]} size={0.14} color={C.red}>{`reads ${v2(d.addRead)} ${NO} blur`}</Label>}
      {t > 5.0 && <Grid x={-0.4} y={1.55} m={d.delS} cw={cw} ch={ch} fmt={fN} color={mixCol} title="delta rule" titleColor={C.grn} />}
      {t > 7.0 && <Label position={[-0.4 + 0.8, 0.45, 0.1]} size={0.14} color={C.grn}>{`reads ${v2(d.delRead)} ${OK} update`}</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="green" title="delta rule: write only the error" times={[0.4, 1.8, 3.2, 4.4, 5.4, 6.4, 7.2]} rows={rows(
        <>S before reads k: {sp(C.slate, v2(d.read))}</>, <>add rule: S + k v'ᵀ</>, <>{'  '}reads {sp(C.red, v2(d.addRead))}, want (5, 2)</>,
        <>delta: error = v' - read</>, <>{'  = (5, 2) - (3, 1) = '}{sp(C.org, v2(d.err))}</>, <>S + k errᵀ: first row {sp(C.grn, v2(d.delS[0]))}</>, <>reads {sp(C.grn, v2(d.delRead))}: the update</>)} />
    </group>
  );
}
function DelCurve() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 32], yr: [0, 2.2] }, prog = 32 * T(t, 0.4, 4.4);
  const pa = RECALL_N.map((n, i) => [n, RECALL.add[i]] as [number, number]), pd = RECALL_N.map((n, i) => [n, RECALL.delta[i]] as [number, number]);
  return (
    <group>
      <Axes b={b} title={`read-back error, ${DM}×${DM} state (seeded, 30 trials)`} xl="pairs written" xt={[0, 8, 16, 24, 32]} yt={[0, 0.5, 1, 1.5, 2]} ts={0.12}>
        <Poly b={b} xy={pa.filter((p) => p[0] <= prog)} color={C.red} width={3} />
        <Poly b={b} xy={pd.filter((p) => p[0] <= prog)} color={C.grn} width={3} />
      </Axes>
      {t > 4.6 && <Label position={[bx(b, 17), by(b, 1.95), 0.1]} size={0.13} color={C.red} anchorX="left">additive</Label>}
      {t > 4.6 && <Label position={[bx(b, 17), by(b, 0.95), 0.1]} size={0.13} color={C.grn} anchorX="left">delta rule</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="green" title="lower error, same capacity" times={[0.6, 1.8, 3.0, 4.2, 5.4]} rows={rows(
        <>8 pairs: {sp(C.red, recallAt(RECALL.add, 8).toFixed(2))} → {sp(C.grn, recallAt(RECALL.delta, 8).toFixed(2))}</>, <>32 pairs: {sp(C.red, recallAt(RECALL.add, 32).toFixed(2))} → {sp(C.grn, recallAt(RECALL.delta, 32).toFixed(2))}</>,
        'the state can now edit old values', 'but it still has only 64 numbers', 'more than 8 random keys still clash')} />
    </group>
  );
}
export function DeltaMovie() {
  return (
    <CycleMovie<DelK> keys={['hand', 'curve']} label="Scene" camera={CAM} fit={7.4} dur={(k) => (k === 'hand' ? 9.8 : 8.0)}
      name={(k) => (k === 'hand' ? '1 overwrite by hand' : '2 add vs delta')}
      cap={(k) => (k === 'hand' ? '1 · Same key, new value: add blurs, the delta rule overwrites' : '2 · The delta rule lowers the error but does not add room')}
      render={(k) => (k === 'hand' ? <DelHand /> : <DelCurve />)} />
  );
}

/* ================= 7. a state-space model by hand ================= */
type SsmK = 'hand' | 'run';
function SsmHand() {
  const t = useSceneTime(), x0 = -4.2, dx = 1.35;
  const col = (k: number) => t > 0.8 + k * 1.8;
  return (
    <group>
      {['x', 'h₁', 'h₂', 'y'].map((l, k) => <Label key={l} position={[-4.9, [1.6, 1.15, 0.75, -0.2][k], 0.1]} size={0.15} color={[C.slate, C.blu, C.blu, C.grn][k]} anchorX="right">{l}</Label>)}
      {SSM_RUN.map((r, k) => (col(k) ? (
        <group key={k}>
          <Label position={[x0 + k * dx + 0.4, 2.0, 0.1]} size={0.13} color="#334155">{['the', 'cat', 'sat', 'down'][k]}</Label>
          <Cell x={x0 + k * dx} y={1.4} w={0.8} h={0.4} fill={divCol(r.x, 3)} text={fN(r.x)} />
          <Cell x={x0 + k * dx} y={0.95} w={0.8} h={0.4} fill={divCol(r.h[0], 5)} text={fN(r.h[0])} />
          <Cell x={x0 + k * dx} y={0.55} w={0.8} h={0.4} fill={divCol(r.h[1], 5)} text={fN(r.h[1])} />
          <Cell x={x0 + k * dx} y={-0.4} w={0.8} h={0.4} fill={divCol(r.y, 5)} text={fN(r.y)} />
        </group>
      ) : null))}
      {t > 1.2 && <Label position={[-2.2, 0.15, 0.1]} size={0.12} color={C.slate}>h_t = A h_t-1 + B x_t ;  y_t = C h_t</Label>}
      {t > 9.0 && <Label position={[-2.4, -1.0, 0.1]} size={0.14} color={C.blu}>the two numbers h are the memory of everything so far</Label>}
      <StepCard position={[CARD, 0.2, 0]} tone="blue" title="h = A h + B x, y = C h, by hand" times={[0.3, 1.0, 2.4, 3.8, 5.2, 6.4, 7.4, 8.4, 9.4]} rows={rows(
        <>A = [[0.5, 0.2], [0, 0.4]]</>, <>B = (1, 0.5)   C = (1, 2)</>, <>h1 = B·1 = {sp(C.blu, v2(SSM_RUN[0].h))}, y1 = {sp(C.grn, fN(SSM_RUN[0].y))}</>, <>h2 = A h1 = {sp(C.blu, v2(SSM_RUN[1].h))}, y2 = {sp(C.grn, fN(SSM_RUN[1].y))}</>,
        <>word 3 (x = 2), h2 = (0.6, 0.2):</>, <>A h2 = (0.3+0.04, 0+0.08) = {v2(SSM_RUN[2].ah)}</>, <>B x = (1×2, 0.5×2) = {v2(SSM_RUN[2].bx)}</>,
        <>h3 = {sp(C.blu, v2(SSM_RUN[2].h))}; y3 = 2.34+2×1.08 = {sp(C.grn, fN(SSM_RUN[2].y))}</>, <>word 4: h4 = {sp(C.blu, v2(SSM_RUN[3].h))}, y4 = {sp(C.grn, fN(SSM_RUN[3].y))}</>)} />
    </group>
  );
}
function SsmRun() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 16], yr: [0, 6] }, prog = 16 * T(t, 0.4, 5.4);
  const n = Math.floor(prog);
  return (
    <group>
      <Axes b={b} title="16 steps: inputs x (bars) and output y (line)" xl="step t" xt={[0, 4, 8, 12, 16]} yt={[0, 2, 4, 6]} ts={0.12}>
        {SSM_LONG_X.map((x, k) => (k < n && x > 0 ? <R key={k} x={bx(b, k + 0.3)} y={by(b, 0)} w={0.15} h={by(b, x) - by(b, 0)} color={C.slate} opacity={0.7} z={0.04} /> : null))}
        <Poly b={b} xy={SSM_LONG.map((r, k) => [k + 0.5, r.y] as [number, number]).filter((p) => p[0] <= prog)} color={C.grn} width={3} />
      </Axes>
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="what the state does over time" times={[0.8, 2.4, 4.0, 5.6, 7.0]} rows={rows(
        <>one input of 1 at step 1:</>, <>y = {sp(C.grn, KERNEL.slice(0, 4).map((k) => fN(k.k)).join(', '))} ...</>, 'halves each step: it fades away',
        <>an input of 2 at step 6 adds {sp(C.grn, '4')}</>, 'inputs add up: the model is linear')} />
    </group>
  );
}
export function SsmMovie() {
  return (
    <CycleMovie<SsmK> keys={['hand', 'run']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 11.6 : 9.0)}
      name={(k) => (k === 'hand' ? '1 four words by hand' : '2 a longer run')}
      cap={(k) => (k === 'hand' ? '1 · Two numbers of state, updated once per word' : '2 · Inputs push the state, the state fades by itself')}
      render={(k) => (k === 'hand' ? <SsmHand /> : <SsmRun />)} />
  );
}

/* ================= 8. discretisation ================= */
type DisK = 'hand' | 'curve';
function DisHand() {
  const t = useSceneTime(), z = zoh(0.5), e = euler(0.5), zr = stepRun(0.5, 2, 'zoh'), er = stepRun(0.5, 2, 'euler'), x0 = -3.9, cw = 0.85, ch = 0.4;
  const f3 = (v: number) => v.toFixed(3);
  return (
    <group>
      <Label position={[-2.9, 2.05, 0.1]} size={0.14} color="#334155">continuous: h' = a h + b x   with a = -1, b = 1, input x = 1 from rest</Label>
      {t > 1.0 && <VecRow x={x0} y={1.15} v={zr} cw={cw} ch={ch} fmt={f3} label="ZOH, Δ=0.5" lc={C.grn} />}
      {t > 5.0 && <VecRow x={x0} y={0.45} v={[0, 0.5, 1].map(exactStep)} cw={cw} ch={ch} fmt={f3} label="exact 1-e^-t" lc={C.blu} />}
      {t > 6.6 && <VecRow x={x0} y={-0.25} v={er} cw={cw} ch={ch} fmt={f3} label="Euler, Δ=0.5" lc={C.red} />}
      {[0, 1, 2].map((k) => <Label key={k} position={[x0 + k * cw + cw / 2, 1.7, 0.1]} size={0.12} color={C.slate}>{`t = ${k * 0.5}`}</Label>)}
      {t > 8.2 && <Label position={[-2.4, -1.0, 0.1]} size={0.14} color={C.red}>Euler reaches 0.750, the true value is 0.632</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="from continuous to one step" times={[0.4, 1.0, 2.0, 3.0, 4.0, 5.0, 6.6, 7.6]} rows={rows(
        <>Ā = e^(Δ a) = e^-0.5 = {sp(C.grn, z.A.toFixed(3))}</>, <>B̄ = (Ā - 1)/a · b = {sp(C.grn, z.B.toFixed(3))}</>, <>h1 = Ā·0 + B̄·1 = {sp(C.grn, zr[1].toFixed(3))}</>,
        <>h2 = {z.A.toFixed(3)}×{zr[1].toFixed(3)} + {z.B.toFixed(3)}</>, <>{'   = '}{sp(C.grn, zr[2].toFixed(3))}</>, <>exact: 1 - e^-1 = {sp(C.blu, exactStep(1).toFixed(3))}</>,
        <>Euler: Ā = 1 + Δa = {sp(C.red, e.A.toFixed(2))}, B̄ = {sp(C.red, e.B.toFixed(2))}</>, <>h2 = {sp(C.red, er[2].toFixed(3))}: off</>)} />
    </group>
  );
}
function DisCurve() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 4], yr: [0, 1.2] }, prog = 4 * T(t, 0.4, 3.6);
  const curve = Array.from({ length: 81 }, (_, i) => [i * 0.05, exactStep(i * 0.05)] as [number, number]).filter((p) => p[0] <= prog);
  const dots = (d: number, rule: 'zoh' | 'euler', col: string, r: number, from: number) => stepRun(d, Math.round(4 / d), rule).map((v, k) => (k * d <= prog && t > from ? <Dot key={`${rule}${d}${k}`} p={[bx(b, k * d), by(b, v)]} r={r} color={col} z={0.12} /> : null));
  return (
    <group>
      <Axes b={b} title="step response h(t) of h' = -h + 1" xl="time t" xt={[0, 1, 2, 3, 4]} yt={[0, 0.5, 1]} ts={0.12}>
        <Poly b={b} xy={curve} color={C.blu} width={3} />
        {dots(1, 'zoh', C.grn, 0.09, 4.0)}
        {dots(0.25, 'euler', C.org, 0.06, 6.0)}
        {dots(1, 'euler', C.red, 0.09, 7.4)}
      </Axes>
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="value at t = 1" times={[0.6, 4.0, 6.0, 7.4, 8.6]} rows={rows(
        <>exact: {sp(C.blu, exactStep(1).toFixed(3))}</>, <>ZOH, Δ = 1 (1 step): {sp(C.grn, stepRun(1, 1, 'zoh')[1].toFixed(3))}</>, <>Euler, Δ = 0.25 (4): {sp(C.org, stepRun(0.25, 4, 'euler')[4].toFixed(3))}</>,
        <>Euler, Δ = 1 (1 step): {sp(C.red, stepRun(1, 1, 'euler')[1].toFixed(3))}</>, 'ZOH is exact for constant input')} />
    </group>
  );
}
export function DiscMovie() {
  return (
    <CycleMovie<DisK> keys={['hand', 'curve']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.6 : 10.0)}
      name={(k) => (k === 'hand' ? '1 one step by hand' : '2 the curve')}
      cap={(k) => (k === 'hand' ? '1 · Turn h\' = a h + b x into Ā and B̄ for a step Δ' : '2 · Exact discretisation stays on the curve, Euler drifts off')}
      render={(k) => (k === 'hand' ? <DisHand /> : <DisCurve />)} />
  );
}
void DISC_DELTAS; void DA; void A2; void B2; void C2; void KERNEL_V;

/* ================= 9. convolution view = recurrence view ================= */
type ConK = 'hand' | 'both';
function ConHand() {
  const t = useSceneTime(), x0 = -4.4, cw = 1.0, ch = 0.42, ks = KERNEL.slice(0, 4).map((k) => k.k), rev = [...ks].reverse(), cy = CONV_Y[3];
  return (
    <group>
      <Label position={[-2.6, 2.05, 0.1]} size={0.14} color="#334155">output for the 4th word: slide the kernel over the inputs</Label>
      {t > 0.4 && <><Label position={[x0 - 0.1, 1.65, 0.1]} size={0.13} color={C.blu} anchorX="right">K</Label>{rev.map((k, i) => <BarCell key={i} x={x0 + i * cw} y={1.45} w={cw} h={ch} v={k} max={2} text={`K${3 - i} = ${fN(k)}`} color={C.blu} />)}</>}
      {t > 3.4 && <><Label position={[x0 - 0.1, 0.95, 0.1]} size={0.13} color={C.slate} anchorX="right">x</Label>{XS.map((x, i) => <BarCell key={i} x={x0 + i * cw} y={0.75} w={cw} h={ch} v={x} max={2} text={`x${i + 1} = ${fN(x)}`} color={C.slate} />)}</>}
      {t > 6.0 && <><Label position={[x0 - 0.1, 0.25, 0.1]} size={0.13} color={C.org} anchorX="right">K·x</Label>{cy.terms.map((v, i) => <BarCell key={i} x={x0 + i * cw} y={0.05} w={cw} h={ch} v={v} max={2} text={fN(v)} color={C.org} />)}</>}
      {t > 8.4 && <Label position={[-2.4, -0.7, 0.1]} size={0.16} color={C.grn}>{`sum = ${cy.terms.map(fN).join(' + ')} = ${fN(cy.y)}`}</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="y = Σ K_k · x, K_k = C Aᵏ B" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4, 6.0, 8.4, 9.4]} rows={rows(
        <>K0 = C B = 1×1 + 2×0.5 = {sp(C.blu, fN(KERNEL[0].k))}</>, <>A B = {v2(KERNEL_V[1])}</>, <>K1 = C·A B = {sp(C.blu, fN(KERNEL[1].k))}</>, <>A²B = {v2(KERNEL_V[2])}</>, <>K2 = {sp(C.blu, fN(KERNEL[2].k))}</>,
        <>A³B = (0.186, 0.032), K3 = {sp(C.blu, fN(KERNEL[3].k))}</>, <>y4 = K3·1 + K2·0 + K1·2 + K0·0</>, <>{'   = '}{sp(C.grn, fN(cy.y))}</>, <>recurrence gave y4 = {sp(C.grn, fN(SSM_RUN[3].y))}: same</>)} />
    </group>
  );
}
function ConBoth() {
  const t = useSceneTime(), x0 = -5.2, y0 = 1.6, rh = 0.5;
  const same = CONV_Y.every((c, k) => Math.abs(c.y - SSM_RUN[k].y) < 1e-9);
  return (
    <group>
      {['word', 'recurrence: h then y', 'convolution: Σ K x'].map((h, k) => <Label key={h} position={[[x0, x0 + 1.0, x0 + 4.4][k], y0 + 0.2, 0.1]} size={0.13} color="#334155" anchorX="left">{h}</Label>)}
      {CONV_Y.map((c, k) => (t > 0.6 + k * 1.4 ? (
        <group key={k}>
          <Label position={[x0, y0 - (k + 0.5) * rh, 0.1]} size={0.14} color="#334155" anchorX="left">{['the', 'cat', 'sat', 'down'][k]}</Label>
          <Label position={[x0 + 1.0, y0 - (k + 0.5) * rh, 0.1]} size={0.13} color={C.org} anchorX="left">{`h = ${v2(SSM_RUN[k].h)}  y = ${fN(SSM_RUN[k].y)}`}</Label>
          <Label position={[x0 + 4.4, y0 - (k + 0.5) * rh, 0.1]} size={0.13} color={C.blu} anchorX="left">{`${c.terms.map(fN).join('+')} = ${fN(c.y)}`}</Label>
        </group>
      ) : null))}
      {t > 6.6 && <Label position={[-2.4, -0.7, 0.1]} size={0.15} color={same ? C.grn : C.red}>{same ? 'all four outputs agree exactly' : 'mismatch'}</Label>}
      <StepCard position={[CARD, -0.2, 0]} tone="blue" title="same numbers, two ways to compute" times={[1.0, 2.4, 3.8, 5.2, 6.6]} rows={rows(
        'recurrence: one word at a time,', 'keeps only h: cheap for generating', 'convolution: all outputs at once,', 'fast for training on a known text', 'only works while A, B, C stay fixed')} />
    </group>
  );
}
export function ConvMovie() {
  return (
    <CycleMovie<ConK> keys={['hand', 'both']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 11.4 : 9.0)}
      name={(k) => (k === 'hand' ? '1 y4 by hand' : '2 all four outputs')}
      cap={(k) => (k === 'hand' ? '1 · The kernel C Aᵏ B turns the recurrence into a sum' : '2 · Recurrence and convolution give the same outputs')}
      render={(k) => (k === 'hand' ? <ConHand /> : <ConBoth />)} />
  );
}
