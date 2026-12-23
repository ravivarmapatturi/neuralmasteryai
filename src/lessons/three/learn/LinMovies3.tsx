/**
 * Linear attention story movies, part 3 (steps 10-12): selective state-space models (input-dependent gates), the cost comparison of
 * attention / linear attention / SSMs, and when to use which including hybrid stacks. Numbers: linAttnStoryData.ts.
 */
import { Axes, BarTable, C, CAM, CycleMovie, Label, Poly, R, Seg, StepCard, bx, by, ease, rows, seg, sp, useSceneTime, type Bx } from './AttnKit';
import { CARD } from './AttnMovies1';
import {
  COST, D_REAL, FIX, HAND_D, HAND_N, HY, LONG, LONG_N, MARK_AT, MARK_KEPT, MEM, NS, SEL, SEL_X, TOK, TOK_COL, big,
} from './linAttnStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const f3 = (v: number) => v.toFixed(3);

/* ================= 10. selective SSM ================= */
type SelK = 'hand' | 'long';
function SelHand() {
  const t = useSceneTime(), n = t > 9.0 ? 4 : t > 6.4 ? 3 : t > 3.6 ? 2 : t > 0.6 ? 1 : 0;
  return (
    <group>
      <Label position={[-2.9, 2.05, 0.1]} size={0.14} color="#334155">one number of state; the gate Δ is read from each word</Label>
      <BarTable x={-4.7} y={1.7} rows={TOK} rowCols={TOK_COL} n={n} cw={1.4} ch={0.5} stages={[
        { head: 'gate Δ', vals: SEL.map((s) => s.d), max: 2.2, color: C.vio, text: (v) => f3(v) },
        { head: 'keep Ā', vals: SEL.map((s) => s.A), max: 1, color: C.blu, text: (v) => f3(v) },
        { head: 'h selective', vals: SEL.map((s) => s.h), max: 2.2, color: C.grn, text: (v) => f3(v) },
        { head: 'h fixed Δ', vals: FIX.map((s) => s.h), max: 2.2, color: C.red, text: (v) => f3(v) },
      ]} />
      {t > 10.4 && <Label position={[-2.4, -0.6, 0.1]} size={0.14} color={C.grn}>after "down", selective still holds 1.442; fixed holds 0.155</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="green" title="h = Ā h + Δ x, Ā = e^-Δ" times={[0.4, 1.4, 3.0, 4.2, 5.4, 6.6, 7.8, 9.0, 10.2]} rows={rows(
        <>Δ = softplus(u), u = -2, 2, -1, -2</>, <>cat: Δ = {sp(C.vio, f3(SEL[1].d))}, Ā = {sp(C.blu, f3(SEL[1].A))}</>, <>h2 = {f3(SEL[1].A)}×0 + {f3(SEL[1].B)}×1</>, <>{'   = '}{sp(C.grn, f3(SEL[1].h))}</>,
        <>sat: Δ = {f3(SEL[2].d)}, Ā = {f3(SEL[2].A)}</>, <>h3 = {f3(SEL[2].A)}×{f3(SEL[2].prev)} + {f3(SEL[2].B)}×{SEL_X[2]}</>, <>{'   = '}{sp(C.grn, f3(SEL[2].h))}</>,
        <>down: h4 = {f3(SEL[3].A)}×{f3(SEL[3].prev)} + {f3(SEL[3].B)}×({SEL_X[3]})</>, <>{'   = '}{sp(C.grn, f3(SEL[3].h))}   fixed: {sp(C.red, f3(FIX[3].h))}</>)} />
    </group>
  );
}
function SelLong() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.5, w: 6.0, h: 3.0, xr: [0, LONG_N], yr: [-0.2, 2.4] }, prog = LONG_N * T(t, 0.4, 5.4);
  const line = (a: number[]) => a.map((v, k) => [k + 0.5, v] as [number, number]).filter((p) => p[0] <= prog);
  return (
    <group>
      <Axes b={b} title={`state after each of ${LONG_N} words: one marked word, then noise (seeded)`} xl="word" xt={[0, 10, 20, 30, 40]} yt={[0, 1, 2]} ts={0.12}>
        <Seg a={[bx(b, MARK_AT + 0.5), by(b, -0.2)]} b={[bx(b, MARK_AT + 0.5), by(b, 2.4)]} color="#94a3b8" dashed width={1.5} />
        <Poly b={b} xy={line(LONG.fast)} color={C.red} width={2.5} />
        <Poly b={b} xy={line(LONG.slow)} color={C.org} width={2.5} />
        <Poly b={b} xy={line(LONG.sel)} color={C.grn} width={3} />
      </Axes>
      <Label position={[bx(b, MARK_AT + 1.2), by(b, 2.3), 0.1]} size={0.12} color={C.slate} anchorX="left">marked word</Label>
      {t > 5.8 && <Label position={[bx(b, 8), by(b, 0.9), 0.1]} size={0.13} color={C.grn} anchorX="left">selective</Label>}
      {t > 5.8 && <Label position={[bx(b, 14), by(b, 0.3), 0.1]} size={0.13} color={C.red} anchorX="left">fixed Ā = 0.9 / 0.99: flat at 0</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="green" title={`marked word's share at word ${LONG_N}`} times={[0.6, 2.4, 4.0, 5.6, 7.0]} rows={rows(
        <>fixed Ā = 0.9: {sp(C.red, MARK_KEPT.fast.toFixed(4))}</>, <>fixed Ā = 0.99: {sp(C.org, MARK_KEPT.slow.toFixed(4))}</>, <>selective: {sp(C.grn, MARK_KEPT.sel.toFixed(4))}</>,
        <>noise-level wiggle is about 0.02</>, 'only the selective state stays readable')} />
    </group>
  );
}
export function SelectiveMovie() {
  return (
    <CycleMovie<SelK> keys={['hand', 'long']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 12.6 : 9.0)}
      name={(k) => (k === 'hand' ? '1 four words by hand' : '2 forty words')}
      cap={(k) => (k === 'hand' ? '1 · The gate Δ depends on the word: cat is written, filler barely' : '2 · One marked word, then 35 noise words')}
      render={(k) => (k === 'hand' ? <SelHand /> : <SelLong />)} />
  );
}

/* ================= 11. cost ================= */
type CstK = 'hand' | 'chart' | 'memory';
function CstHand() {
  const t = useSceneTime(), q = COST.quad(HAND_N, HAND_D), l = COST.lin(HAND_N, HAND_D), s = HAND_N * (4 + 2 + 2);
  const rowsD = [['softmax attention', q, C.red, 'QKᵀ 32 + (scores)V 32'], ['linear attention', l, C.blu, 'KᵀV 16 + φ(q)S 16'], ['SSM (our 2-number)', s, C.grn, '4 words × (4 + 2 + 2)']] as const;
  return (
    <group>
      <Label position={[-3.0, 2.15, 0.1]} size={0.14} color="#334155">multiply-adds for the four words of "the cat sat down" (d = 2)</Label>
      {rowsD.map(([name, v, col, how], i) => (t > 0.6 + i * 1.8 ? (
        <group key={name}>
          <Label position={[-5.2, 1.5 - i * 0.7, 0.1]} size={0.14} color={col} anchorX="left">{name}</Label>
          <R x={-2.6} y={1.35 - i * 0.7} w={(v / 64) * 2.8} h={0.32} color={col} opacity={0.6} z={0.03} />
          <Label position={[-2.5, 1.5 - i * 0.7, 0.1]} size={0.14} color="#0f172a" anchorX="left">{`${v}`}</Label>
          <Label position={[0.4, 1.5 - i * 0.7, 0.1]} size={0.12} color={C.slate} anchorX="left">{how}</Label>
        </group>
      ) : null))}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="grow the text, not the model" times={[0.6, 2.4, 4.2, 5.8, 7.0, 8.2]} rows={rows(
        <>n = 4: {sp(C.red, String(q))} vs {sp(C.blu, String(l))}, little gap</>, <>n = 1,000, d = 128:</>, <>attention {sp(C.red, big(COST.quad(1000, D_REAL)))}</>,
        <>linear {sp(C.blu, big(COST.lin(1000, D_REAL)))}</>, <>n = 32,768: {sp(C.red, big(COST.quad(32768, D_REAL)))} vs {sp(C.blu, big(COST.lin(32768, D_REAL)))}</>, <>equal at n = d = {D_REAL}</>)} />
    </group>
  );
}
const lg = (v: number) => Math.log10(v);
function CstChart() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.5, w: 6.0, h: 3.0, xr: [2, 6], yr: [5, 15] }, prog = 2 + 4 * T(t, 0.4, 4.6);
  const pts = Array.from({ length: 41 }, (_, i) => 2 + i * 0.1);
  const line = (f: (n: number) => number) => pts.filter((x) => x <= prog).map((x) => [x, lg(f(Math.pow(10, x)))] as [number, number]);
  return (
    <group>
      <Axes b={b} title={`multiply-adds per layer, d = ${D_REAL}, state N = 16 (log scales)`} xl="words n" xt={[[2, '100'], [3, '1k'], [4, '10k'], [5, '100k'], [6, '1M']]} yt={[[6, '1M'], [9, '1G'], [12, '1T'], [15, '1P']]} ts={0.12}>
        <Poly b={b} xy={line((n) => COST.quad(n, D_REAL))} color={C.red} width={3} />
        <Poly b={b} xy={line((n) => COST.lin(n, D_REAL))} color={C.blu} width={3} />
        <Poly b={b} xy={line((n) => COST.ssm(n, D_REAL))} color={C.grn} width={3} />
      </Axes>
      {t > 5 && <Label position={[bx(b, 5.9), by(b, lg(COST.quad(10 ** 5.9, D_REAL))) + 0.2, 0.1]} size={0.12} color={C.red} anchorX="right">attention n²</Label>}
      {t > 5 && <Label position={[bx(b, 5.9), by(b, lg(COST.lin(10 ** 5.9, D_REAL))) + 0.2, 0.1]} size={0.12} color={C.blu} anchorX="right">linear n d²</Label>}
      {t > 5 && <Label position={[bx(b, 5.9), by(b, lg(COST.ssm(10 ** 5.9, D_REAL))) - 0.25, 0.1]} size={0.12} color={C.grn} anchorX="right">SSM 3 n d N</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="at n = 1,000,000 words" times={[0.6, 2.2, 3.8, 5.4, 6.6]} rows={rows(
        <>attention {sp(C.red, big(COST.quad(1e6, D_REAL)))}</>, <>linear {sp(C.blu, big(COST.lin(1e6, D_REAL)))}</>, <>SSM {sp(C.grn, big(COST.ssm(1e6, D_REAL)))}</>, 'straight lines on a log chart:', 'slope 2 for attention, slope 1 for the rest')} />
    </group>
  );
}
function CstMem() {
  const t = useSceneTime();
  const n = t > 4.4 ? 3 : t > 2.8 ? 2 : t > 0.6 ? 1 : 0;
  return (
    <group>
      <Label position={[-2.9, 2.15, 0.1]} size={0.14} color="#334155">numbers kept per layer while writing (bar = number of digits)</Label>
      <BarTable x={-4.9} y={1.7} rows={NS.map(big)} rowCols={NS.map(() => C.slate)} n={n} cw={1.7} ch={0.5} stages={[
        { head: 'KV cache 2·n·d', vals: NS.map((x) => lg(MEM.kv(x, D_REAL))), max: 9, color: C.red, text: (_v, i) => big(MEM.kv(NS[i], D_REAL)) },
        { head: 'linear S, z', vals: NS.map(() => lg(MEM.lin(D_REAL))), max: 9, color: C.blu, text: () => big(MEM.lin(D_REAL)) },
        { head: 'SSM h', vals: NS.map(() => lg(MEM.ssm(D_REAL))), max: 9, color: C.grn, text: () => big(MEM.ssm(D_REAL)) },
      ]} />
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="d = 128, state N = 16" times={[0.6, 2.8, 4.4, 6.0]} rows={rows(
        <>KV cache: 2 × n × d, grows</>, <>linear: d² + d = {sp(C.blu, MEM.lin(D_REAL).toLocaleString('en-US'))}</>, <>SSM: d × N = {sp(C.grn, MEM.ssm(D_REAL).toLocaleString('en-US'))}</>, <>512k words: cache is {sp(C.red, big(MEM.kv(512000, D_REAL)))}</>)} />
    </group>
  );
}
export function CostCompareMovie() {
  return (
    <CycleMovie<CstK> keys={['hand', 'chart', 'memory']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.0 : k === 'chart' ? 9.0 : 9.0)}
      name={(k) => (k === 'hand' ? '1 count four words' : k === 'chart' ? '2 growth with n' : '3 memory')}
      cap={(k) => (k === 'hand' ? '1 · Four words: multiply-adds for each method' : k === 'chart' ? '2 · Work per layer as the text grows (counted, not measured)' : '3 · What each method must keep while generating')}
      render={(k) => (k === 'hand' ? <CstHand /> : k === 'chart' ? <CstChart /> : <CstMem />)} />
  );
}

/* ================= 12. which to use, and hybrids ================= */
type PickK = 'hand' | 'pick';
function PickHand() {
  const t = useSceneTime(), cs = 0.3, x0 = -5.2, g = HY.full / 2 ** 30, h = HY.hybrid / 2 ** 30;
  const row = (y: number, hyb: boolean, label: string) => (
    <group>
      <Label position={[x0, y + 0.45, 0.1]} size={0.13} color="#334155" anchorX="left">{label}</Label>
      {Array.from({ length: HY.layers }, (_, i) => { const attn = !hyb || i % 8 === 7; return t > 0.6 + i * 0.05 + (hyb ? 3.2 : 0) ? <R key={i} x={x0 + (i % 16) * cs + (i < 16 ? 0 : 0)} y={y - (i < 16 ? 0 : 0.34)} w={cs - 0.04} h={0.28} color={attn ? C.red : C.grn} opacity={0.7} z={0.03} /> : null; })}
    </group>
  );
  return (
    <group>
      {row(1.25, false, 'all 32 layers attention (red)')}
      {row(-0.05, true, 'hybrid: 4 attention (red), 28 state-space (green)')}
      {t > 7.8 && <Label position={[-2.8, -1.4, 0.1]} size={0.14} color={C.slate}>assumed configuration: 32 layers, width 4096, 16-bit numbers, 32,768 words</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="amber" title="KV cache at 32,768 words" times={[0.6, 1.8, 3.2, 5.2, 6.4, 7.6]} rows={rows(
        <>per layer per word: 2×4096×2 B</>, <>{'  = '}{HY.kvPerLayerToken.toLocaleString('en-US')} B</>, <>32 layers: {sp(C.red, `${g.toFixed(0)} GB`)}</>,
        <>4 attention layers: {sp(C.grn, `${h.toFixed(0)} GB`)}</>, <>28 SSM layers: 28×4096×16×2 B</>, <>{'  = '}{sp(C.grn, `${(HY.ssmState / 1e6).toFixed(1)} MB`)}, fixed</>)} />
    </group>
  );
}
const PICKS: [string, string, string][] = [
  ['Short chats and prompts (a few thousand words)', 'attention', C.red], ['Copy or look up one exact item far back', 'attention layers', C.red],
  ['Endless streams: audio, sensors, logs', 'state-space', C.grn], ['Very long documents, memory-limited device', 'hybrid', C.org], ['Fast training and cheap generation, some blur is fine', 'linear / SSM', C.blu],
];
function PickTable() {
  const t = useSceneTime(), y0 = 1.5, rh = 0.62;
  return (
    <group>
      <Label position={[-3.0, 2.05, 0.1]} size={0.13} color={C.slate}>rule of thumb (a judgement from the costs above, not a measurement)</Label>
      {PICKS.map(([task, pick, col], i) => (t > 0.5 + i * 1.5 ? (
        <group key={task}>
          <Label position={[-5.3, y0 - i * rh, 0.1]} size={0.13} color={C.ink} anchorX="left">{task}</Label>
          <R x={-0.9} y={y0 - i * rh - 0.17} w={1.8} h={0.34} color={col} opacity={0.22} z={0.03} />
          <Label position={[0.0, y0 - i * rh, 0.1]} size={0.14} color={col}>{pick}</Label>
        </group>
      ) : null))}
      <StepCard position={[CARD, 0.3, 0]} tone="amber" title="how to choose" times={[0.8, 2.4, 4.0, 5.6, 7.2]} rows={rows(
        'exact recall needed → attention', 'length unbounded → state', 'memory tight → state or hybrid', 'a few attention layers give', 'the recall; the rest give the speed')} />
    </group>
  );
}
export function PickMovie() {
  return (
    <CycleMovie<PickK> keys={['hand', 'pick']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.0 : 9.6)}
      name={(k) => (k === 'hand' ? '1 hybrid memory' : '2 which to use')}
      cap={(k) => (k === 'hand' ? '1 · 4 attention layers instead of 32: cache 16 GB → 2 GB' : '2 · Match the method to what the task needs to remember')}
      render={(k) => (k === 'hand' ? <PickHand /> : <PickTable />)} />
  );
}
