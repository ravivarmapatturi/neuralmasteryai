/**
 * LLM pretraining story movies, part 2: 16-bit arithmetic, bytes per parameter, sharding the state, splitting matrices and layers.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: ptrStoryData.ts.
 */
import {
  ACCUM, ACCUM_N, BF16, BIG_G, BYTES, B_PER_PARAM, CARD, COMM_DP, COMM_Z3, FP16, FP32, G16, G16BACK, G16S, G16S_UNITS, GPUS, GRAD_B, MEM7, N7, OVER, OVER_HALF, PP_M, PP_P, SCALE, TINY_G, TINY_PARAMS,
  TP, TP_COL, TP_ROW, TP_Y, UPD, W0, W_16, W_BF, W_32, Z_7B, Z_TINY, bubble, c, epsOf, gapAt, gb, maxOf, minNormal, minSub, nz, pc, ppGrid,
} from './ptrStoryData';
import { Bars, Card, Cell, COL, FILL, Label, LogAxis, Mv, Note, R, Seg, Strip, TINT, Tab, dur, logX, tt, useRow, useSceneTime } from './PtrKit';

const e1 = (v: number, d = 2) => { if (v === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(v))); return `${nz(v / 10 ** e, d)}e${e < 0 ? '−' : ''}${Math.abs(e)}`; };

/* ================= 5. mixed precision ================= */
type X5 = 'under' | 'master' | 'formats';
function X5Under() {
  const s = useRow();
  const X0 = -4.7, W = 4.7, Y = 0.15, lo = -9, hi = 6;
  const mk = (v: number, label: string, color: string, row: number, show: boolean) => show && (
    <group key={label}>
      <R x={logX(X0, W, lo, hi, v) - 0.05} y={Y - 0.05} w={0.1} h={0.1} color={color} z={0.2} />
      <Label position={[logX(X0, W, lo, hi, v), Y + 0.3 + row * 0.32, 0.1]} size={0.11} color={color}>{label}</Label>
    </group>
  );
  return (
    <group>
      <Note y={1.78}>fp16: the numbers it can hold, on a log axis</Note>
      <R x={logX(X0, W, lo, hi, minSub(FP16))} y={Y - 0.22} w={logX(X0, W, lo, hi, maxOf(FP16)) - logX(X0, W, lo, hi, minSub(FP16))} h={0.44} color={COL.grn} opacity={0.18} z={0.02} />
      <LogAxis x0={X0} y={Y - 0.3} W={W} lo={lo} hi={hi} ticks={[-8, -4, 0, 4]} />
      {mk(TINY_G, '1e-8 → 0', COL.red, 0, s(2))}
      {mk(TINY_G * SCALE, '×1024 → fits', COL.grn, 1, s(4))}
      {mk(OVER, '102,400 → inf', COL.red, 2, s(5))}
      {mk(OVER_HALF, '51,200 fits', COL.grn, 0, s(7))}
      <Label position={[-4.7, Y - 0.95, 0.1]} size={0.11} color={COL.grn} anchorX="left">green band: what fp16 can hold (5.96e-8 to 65,504)</Label>
      <Card title="loss scaling, one gradient" rows={[`g = ${e1(TINY_G, 0)}; fp16 steps are 2⁻²⁴ = ${e1(minSub(FP16))}`, `half a step ${e1(minSub(FP16) / 2)} > g: stored as ${G16}`, `×${SCALE}: ${e1(TINY_G * SCALE)} = ${nz(G16S_UNITS, 1)} steps → 172`, `172 × ${e1(minSub(FP16))} = ${e1(G16S)} stored`, `÷${SCALE} in fp32: ${e1(G16BACK, 4)} (error 0.12%)`, `g = ${BIG_G} × ${SCALE} = ${c(OVER)} > ${c(maxOf(FP16))}: inf`, 'an inf means: skip this step, halve the scale', `${BIG_G} × ${SCALE / 2} = ${c(OVER_HALF)} fits`]} />
    </group>
  );
}
function X5Master() {
  const s = useRow();
  const forms = [{ n: 'bf16', v: ACCUM.bf, col: COL.org }, { n: 'fp16', v: ACCUM.h16, col: COL.amb }, { n: 'fp32', v: ACCUM.f32, col: COL.grn }, { n: 'exact', v: ACCUM.exact, col: COL.slate }];
  return (
    <group>
      <Note y={1.78}>{`a weight at ${W0}, ${c(ACCUM_N)} updates of ${e1(UPD, 0)} each`}</Note>
      <Bars x0={-3.4} top={1.15} gap={0.5} W={2.4} max={1.6} show={(i) => s(i + 5)} items={forms.map((f) => ({ label: f.n, v: f.v, color: f.col, text: nz(f.v, 4) }))} />
      {s(1) && <Label position={[-4.75, -0.95, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`one update: ${W0} + ${e1(UPD, 0)} → bf16 ${nz(W_BF, 4)}, fp16 ${nz(W_16, 4)}, fp32 ${nz(W_32, 4)}`}</Label>}
      <Card title="why a master copy" tone="amber" rows={[`bf16 gap near ${W0}: 2⁻⁸ = ${nz(gapAt(W0, BF16), 5)}`, `half a gap ${nz(gapAt(W0, BF16) / 2, 5)} > ${e1(UPD, 0)}: stays ${W0}`, `fp16 gap 2⁻¹¹ = ${nz(gapAt(W0, FP16), 6)}: also stays`, `fp32 gap 2⁻²⁴ = ${e1(gapAt(W0, FP32))}: ${nz(W_32, 4)} kept`, `${c(ACCUM_N)} updates: bf16 ${nz(ACCUM.bf, 2)}, fp16 ${nz(ACCUM.h16, 2)}`, `fp32 ${nz(ACCUM.f32, 4)}, exact ${nz(ACCUM.exact, 1)}`, 'updates go to a fp32 copy; the maths reads 16-bit']} />
    </group>
  );
}
function X5Formats() {
  const s = useRow();
  const F = [FP16, BF16, FP32];
  return (
    <group>
      <Note y={1.78}>exponent bits give range, mantissa bits give digits</Note>
      <Tab x={-4.75} top={1.35} cols={['exponent', 'mantissa', 'largest', 'smallest', 'gap at 1']} lw={0.8} cw={0.98} ch={0.38} size={0.11} show={(i) => s(i + 1)}
        rows={F.map((f) => ({ label: f.name, cells: [{ t: `${f.exp} bits` }, { t: `${f.man} bits` }, { t: e1(maxOf(f), 2), fill: FILL.blu }, { t: e1(minNormal(f), 2), fill: FILL.amb }, { t: e1(epsOf(f), 2), fill: FILL.vio }] }))} />
      {s(5) && <Label position={[-4.75, -0.3, 0.1]} size={0.12} color={COL.slate} anchorX="left">smallest = smallest normal; fp16 reaches 5.96e-8</Label>}
      <Card title="which one" tone="blue" rows={['fp16: narrow range, finer digits', 'bf16: fp32 range, coarser digits', 'fp16 needs loss scaling (scene 1)', 'bf16 rarely does: 1e-8 is in range', 'both: maths in 16-bit, sums in fp32', 'both: the update lands on a fp32 copy', '16-bit halves the bytes read per weight']} />
    </group>
  );
}
export function PrecMovie() {
  return <Mv<X5> keys={['under', 'master', 'formats']} dur={{ under: dur(8), master: dur(7), formats: dur(7) }}
    cap={{ under: '1 · A small gradient vanishes unless it is scaled', master: '2 · An update smaller than the gap is lost', formats: '3 · The three formats side by side' }} names={{ under: '1 loss scaling', master: '2 master copy', formats: '3 formats' }}
    render={(k) => (k === 'under' ? <X5Under /> : k === 'master' ? <X5Master /> : <X5Formats />)} />;
}

/* ================= 6. bytes per parameter ================= */
type M6 = 'hand' | 'big' | 'scale';
const BCOL = [COL.blu, COL.amb, COL.grn, COL.vio, COL.org];
function M6Hand() {
  const s = useRow();
  const u = 0.33, X = -4.7, Y = 0.55;
  let acc = 0;
  return (
    <group>
      <Note y={1.78}>{`the run of step 9: ${c(TINY_PARAMS)} weights, bytes each`}</Note>
      {BYTES.map((b, i) => { const x = X + acc * u; acc += b.b; return s(i + 1) && (
        <group key={b.n}>
          <R x={x} y={Y} w={b.b * u - 0.03} h={0.45} color={BCOL[i]} z={0.05} />
          <Label position={[x + (b.b * u - 0.03) / 2, Y + 0.23, 0.1]} size={0.13} color="#ffffff">{`${b.b} B`}</Label>
          <Label position={[x + (b.b * u - 0.03) / 2, Y - 0.17 - (i % 2) * 0.22, 0.1]} size={0.1} color={BCOL[i]}>{['w', 'g', 'master', 'm', 'v'][i]}</Label>
        </group>
      ); })}
      {s(6) && <Label position={[-4.75, -0.35, 0.14]} size={0.15} color={COL.red} anchorX="left">{`${B_PER_PARAM} bytes for every weight`}</Label>}
      {s(7) && <Label position={[-4.75, -0.85, 0.14]} size={0.15} color={COL.ink} anchorX="left">{`${c(TINY_PARAMS)} × ${B_PER_PARAM} = ${c(TINY_PARAMS * B_PER_PARAM)} bytes`}</Label>}
      <Card title="count bytes for one weight" rows={BYTES.map((b) => `${b.n}: ${b.b} B × ${c(TINY_PARAMS)} = ${c(b.b * TINY_PARAMS)}`).concat([`${B_PER_PARAM} B a weight = ${c(TINY_PARAMS * B_PER_PARAM)} B`, 'w: the copy the maths reads; g: its gradient', 'm, v: Adam’s running averages of g and g²'])} />
    </group>
  );
}
function M6Big() {
  const s = useRow();
  const X = -3.3, W = 3.6, mx = 120e9, cum = BYTES.map((_, i) => BYTES.slice(0, i + 1).reduce((a, b) => a + b.b, 0) * N7);
  return (
    <group>
      <Note y={1.78}>a 7B-weight model, one kind of state at a time</Note>
      <Bars x0={X} top={1.2} gap={0.42} W={W} max={mx} show={(i) => s(i + 1)} items={BYTES.map((b, i) => ({ label: b.n.split(',')[0], v: cum[i], color: BCOL[i], text: `${gb(cum[i], 0)} GB` }))} />
      <Seg a={[X + (CARD / mx) * W, 1.45]} b={[X + (CARD / mx) * W, -0.95]} color={COL.red} width={2} dashed />
      <Label position={[X + (CARD / mx) * W, -1.12, 0.1]} size={0.12} color={COL.red}>one 80 GB card</Label>
      {s(7) && <Label position={[-4.75, -1.6, 0.12]} size={0.13} color={COL.red} anchorX="left">{`${gb(MEM7, 0)} GB of state before any activations: it does not fit`}</Label>}
      <Card title="a 7B model, running total" tone="rose" rows={BYTES.map((b, i) => `+ ${b.n}: ${gb(cum[i], 0)} GB`).concat([`${B_PER_PARAM} × 7e9 = ${gb(MEM7, 0)} GB against ${gb(CARD, 0)} GB`, 'activations come on top, and grow with the batch'])} />
    </group>
  );
}
function M6Scale() {
  const s = useRow();
  const Ns = [1e9, N7, 70e9];
  return (
    <group>
      <Note y={1.78}>state memory grows in a line with parameters</Note>
      <Bars x0={-3.0} top={1.2} gap={0.5} W={2.8} max={Ns[2] * B_PER_PARAM} show={(i) => s(i * 2 + 1)} items={Ns.map((n, i) => ({ label: `${n / 1e9} B weights`, v: n * B_PER_PARAM, color: [COL.grn, COL.amb, COL.red][i], text: `${c((n * B_PER_PARAM) / 1e9)} GB` }))} />
      <Card title="how many 80 GB cards" tone="amber" rows={Ns.map((n) => `${n / 1e9}e9 × ${B_PER_PARAM} = ${c((n * B_PER_PARAM) / 1e9)} GB → ${Math.ceil((n * B_PER_PARAM) / CARD)} cards`).concat(['a card count for the state alone', 'activations, buffers and slack on top', 'a model of any size needs sharding'])} />
    </group>
  );
}
export function MemMovie() {
  return <Mv<M6> keys={['hand', 'big', 'scale']} dur={{ hand: dur(8), big: dur(8), scale: dur(6) }}
    cap={{ hand: '1 · 16 bytes for every weight', big: '2 · The same count for a 7-billion-weight model', scale: '3 · Three model sizes' }} names={{ hand: '1 by hand', big: '2 a 7B model', scale: '3 sizes' }}
    render={(k) => (k === 'hand' ? <M6Hand /> : k === 'big' ? <M6Big /> : <M6Scale />)} />;
}

/* ================= 7. data parallel and ZeRO ================= */
type Z7 = 'hand' | 'big' | 'comm';
const ZCOL = [COL.red, COL.amb, COL.blu, COL.grn];
function Z7Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>8 weights, 4 GPUs: bytes held on each GPU</Note>
      <Bars x0={-2.9} top={1.2} gap={0.5} W={2.4} max={Z_TINY[0].bytes} show={(i) => s(i * 2 + 1)} items={Z_TINY.map((z, i) => ({ label: z.n.split(':')[0], v: z.bytes, color: ZCOL[i], text: `${z.bytes} B` }))} />
      <Card title="share the state out" rows={['8 weights × 16 B = 128 B in all', 'weights 16 B, gradients 16 B, optimiser 96 B', 'plain copy on every GPU: 128 B', `ZeRO-1: 16 + 16 + 96/4 = ${Z_TINY[1].bytes} B`, `ZeRO-2: 16 + 16/4 + 96/4 = ${Z_TINY[2].bytes} B`, `ZeRO-3: 16/4 + 16/4 + 96/4 = ${Z_TINY[3].bytes} B`, `ZeRO-3 = 128 / 4: each GPU keeps a quarter`, 'optimiser 12 B/weight is 75% of the 16']} />
    </group>
  );
}
function Z7Big() {
  const s = useRow();
  const X = -3.2, W = 3.4, mx = 120e9;
  return (
    <group>
      <Note y={1.78}>{`the 7B model on ${GPUS} GPUs: state held by each GPU`}</Note>
      <Bars x0={X} top={1.2} gap={0.5} W={W} max={mx} show={(i) => s(i * 2 + 1)} items={Z_7B.map((z, i) => ({ label: z.n.split(':')[0].replace('plain data parallel', 'plain DP'), v: z.bytes, color: ZCOL[i], text: `${gb(z.bytes, 1)} GB` }))} />
      <Seg a={[X + (CARD / mx) * W, 1.45]} b={[X + (CARD / mx) * W, -0.7]} color={COL.red} width={2} dashed />
      <Label position={[X + (CARD / mx) * W, -0.87, 0.1]} size={0.12} color={COL.red}>80 GB</Label>
      <Card title="bytes a weight, per GPU" tone="blue" rows={Z_7B.map((z, i) => `${['plain', 'ZeRO-1', 'ZeRO-2', 'ZeRO-3'][i]}: ${nz(z.per, 2)} B × 7e9 = ${gb(z.bytes, 1)} GB`).concat(['only plain data parallel misses 80 GB', `ZeRO-3: ${B_PER_PARAM} / ${GPUS} = ${B_PER_PARAM / GPUS} B a weight`, 'activations are extra, on every variant'])} />
    </group>
  );
}
function Z7Comm() {
  const s = useRow();
  const ag = ((GPUS - 1) * GRAD_B) / GPUS;
  return (
    <group>
      <Note y={1.78}>gradient-sized traffic sent by each GPU in one step</Note>
      <Bars x0={-3.0} top={1.2} gap={0.55} W={2.6} max={COMM_Z3} show={(i) => s(i * 2 + 4)} items={[{ label: 'plain DP', v: COMM_DP, color: COL.red, text: `${gb(COMM_DP, 2)} GB` }, { label: 'ZeRO-3', v: COMM_Z3, color: COL.grn, text: `${gb(COMM_Z3, 2)} GB` }]} />
      <Card title="what is sent" tone="violet" rows={[`bf16 gradients: 7e9 × 2 = ${gb(GRAD_B, 0)} GB`, `all-reduce: each GPU sends 2 × ${GPUS - 1}/${GPUS} × ${gb(GRAD_B, 0)}`, `  = ${gb(COMM_DP, 2)} GB`, `ZeRO-3 gathers weights twice (forward, backward)`, `and scatters gradients: 3 × ${GPUS - 1}/${GPUS} × ${gb(GRAD_B, 0)}`, `  3 × ${gb(ag, 2)} = ${gb(COMM_Z3, 2)} GB, ${nz(COMM_Z3 / COMM_DP, 1)}× the traffic`, 'less memory bought with more talking']} />
    </group>
  );
}
export function ZeroMovie() {
  return <Mv<Z7> keys={['hand', 'big', 'comm']} dur={{ hand: dur(8), big: dur(7), comm: dur(7) }}
    cap={{ hand: '1 · Eight weights on four GPUs', big: '2 · A 7B model on eight GPUs', comm: '3 · The cost: more traffic' }} names={{ hand: '1 by hand', big: '2 7B on 8 GPUs', comm: '3 traffic' }}
    render={(k) => (k === 'hand' ? <Z7Hand /> : k === 'big' ? <Z7Big /> : <Z7Comm />)} />;
}

/* ================= 8. tensor and pipeline parallel ================= */
type T8 = 'col' | 'row' | 'pipe' | 'map';
const cs = 0.42;
function MatCells({ x, top, colFill, show = () => true }: { x: number; top: number; colFill: (r: number, k: number) => string; show?: (r: number) => boolean }) {
  return <group>{TP.W.map((row, r) => show(r) && row.map((v, k) => <Cell key={`${r}${k}`} x={x + (k + 0.5) * cs} y={top - (r + 0.5) * cs} w={cs} h={cs} fill={colFill(r, k)} text={String(v)} size={0.14} />))}</group>;
}
function T8Col() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>y = x · W, W cut into a left and a right half</Note>
      <Label position={[-4.75, 1.2, 0.1]} size={0.12} color={COL.slate} anchorX="left">x</Label>
      <Strip x={-4.4} y={1.2} w={cs} h={cs} items={TP.x.map((v) => ({ t: String(v) }))} size={0.14} />
      <Label position={[-3.3, 1.2, 0.1]} size={0.12} color={COL.slate}>W</Label>
      <MatCells x={-3.05} top={1.4} colFill={(_, k) => (k < 2 ? TINT[0] : TINT[1])} />
      <Label position={[-4.75, -0.2, 0.1]} size={0.12} color={COL.slate} anchorX="left">y</Label>
      <Strip x={-3.05} y={-0.2} w={cs} h={cs} items={TP_Y.map((v, k) => ({ t: String(v), fill: k < 2 ? TINT[0] : TINT[1] }))} size={0.14} show={(k) => s(k < 2 ? 3 : 4)} />
      {s(3) && <Label position={[-3.05 + cs, -0.65, 0.1]} size={0.11} color={COL.blu}>GPU 0</Label>}
      {s(4) && <Label position={[-3.05 + 3 * cs, -0.65, 0.1]} size={0.11} color={COL.org}>GPU 1</Label>}
      {s(5) && <Label position={[-4.75, -1.1, 0.13]} size={0.14} color={COL.red} anchorX="left">each half is complete: join them, no adding</Label>}
      <Card title="split the columns" rows={[`x = [${TP.x.join(', ')}], W has 2 rows, 4 columns`, `one GPU: y = [${TP_Y.join(', ')}]`, `GPU 0 holds columns 1-2 of W`, `  [1×1+2×5, 1×2+2×6] = [${TP_COL[0].join(', ')}]`, `GPU 1 holds columns 3-4`, `  [1×3+2×7, 1×4+2×8] = [${TP_COL[1].join(', ')}]`, `join: [${TP_COL.flat().join(', ')}]; no GPU waits for another`]} />
    </group>
  );
}
function T8Row() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>cut W into top and bottom halves instead</Note>
      <Label position={[-4.75, 1.2, 0.1]} size={0.12} color={COL.slate} anchorX="left">x</Label>
      <Strip x={-4.4} y={1.2} w={cs} h={cs} items={TP.x.map((v, i) => ({ t: String(v), fill: TINT[i] }))} size={0.14} />
      <Label position={[-3.3, 1.2, 0.1]} size={0.12} color={COL.slate}>W</Label>
      <MatCells x={-3.05} top={1.4} colFill={(r) => TINT[r]} />
      <Label position={[-4.75, 0.0, 0.1]} size={0.12} color={COL.blu} anchorX="left">GPU 0</Label>
      <Strip x={-3.05} y={0.0} w={cs} h={cs} items={TP_ROW[0].map((v) => ({ t: String(v), fill: TINT[0] }))} size={0.14} show={() => s(2)} />
      <Label position={[-4.75, -0.5, 0.1]} size={0.12} color={COL.org} anchorX="left">GPU 1</Label>
      <Strip x={-3.05} y={-0.5} w={cs} h={cs} items={TP_ROW[1].map((v) => ({ t: String(v), fill: TINT[1] }))} size={0.14} show={() => s(3)} />
      <Label position={[-4.75, -1.1, 0.1]} size={0.12} color={COL.ink} anchorX="left">sum</Label>
      <Strip x={-3.05} y={-1.1} w={cs} h={cs} items={TP_Y.map((v) => ({ t: String(v), fill: '#fecaca' }))} size={0.14} show={() => s(5)} />
      <Card title="split the rows" tone="amber" rows={[`GPU 0: 1 × [1, 2, 3, 4] = [${TP_ROW[0].join(', ')}]`, `GPU 1: 2 × [5, 6, 7, 8] = [${TP_ROW[1].join(', ')}]`, `neither is the answer; add them`, `[${TP_Y.join(', ')}]: one all-reduce (sum over GPUs)`, 'a transformer MLP cuts columns, then rows', 'so a whole block needs one all-reduce']} />
    </group>
  );
}
function T8Pipe() {
  const t = useSceneTime(), s = useRow();
  const m = 4, p = PP_P, g = ppGrid(p, m), slots = m + p - 1, sz = 0.46;
  const upto = Math.floor(tt(t, 0.4, 5.5) * slots + 0.001);
  return (
    <group>
      <Note y={1.78}>four stages, four micro-batches: who works when</Note>
      {g.map((row, st) => (
        <group key={st}>
          <Label position={[-4.75, 1.2 - st * sz, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`stage ${st + 1}`}</Label>
          {row.map((mb, k) => k < upto && <Cell key={k} x={-3.6 + (k + 0.5) * sz} y={1.2 - st * sz} w={sz} h={sz} fill={mb < 0 ? '#e2e8f0' : TINT[mb]} text={mb < 0 ? '' : String(mb + 1)} size={0.14} />)}
        </group>
      ))}
      <Label position={[-3.6 + (slots * sz) / 2, 1.2 - p * sz + 0.1, 0.1]} size={0.11} color={COL.slate}>time slots →</Label>
      {s(6) && <Label position={[-4.75, -1.05, 0.12]} size={0.13} color={COL.red} anchorX="left">grey cells are the bubble: GPUs with nothing to do</Label>}
      <Card title="count the bubble" tone="violet" rows={[`${p} stages, ${m} micro-batches enter one slot apart`, 'stage s does micro-batch t − s', `slots to finish: ${m} + ${p} − 1 = ${m + p - 1}`, `busy: ${p} × ${m} = ${p * m} of ${p} × ${m + p - 1} = ${p * (m + p - 1)}`, `idle share: ${p - 1} / ${m + p - 1} = ${pc(bubble(p, m), 1)}`, `m = ${PP_M.join(', ')}: ${PP_M.map((q) => pc(bubble(p, q), 1)).join(', ')}`, 'more micro-batches shrink the bubble']} />
    </group>
  );
}
function T8Map() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>four ways to split one run</Note>
      <Tab x={-4.75} top={1.2} cols={['splits', 'sends', 'link']} lw={1.35} cw={1.3} ch={0.42} size={0.11} show={(i) => s(i + 1)}
        rows={[['data parallel', 'the batch', 'gradients', 'any'], ['ZeRO', 'the state', 'weights', 'fast'], ['tensor', 'a matrix', 'partial sums', 'one node'], ['pipeline', 'the layers', 'activations', 'any']].map((r, i) => ({ label: r[0], cells: [{ t: r[1], fill: TINT[i] }, { t: r[2], fill: TINT[i] }, { t: r[3], fill: TINT[i] }] }))} />
      <Card title="combine them" tone="green" rows={['data parallel: copies, each on a part of the batch', 'ZeRO: stop keeping every copy of the state', 'tensor: split one matrix across GPUs', 'pipeline: split the stack of layers into stages', 'big runs multiply them, e.g. 8 × 4 × 16 = 512', 'the link column is the usual practice, not a law']} />
    </group>
  );
}
export function ParMovie() {
  return <Mv<T8> keys={['col', 'row', 'pipe', 'map']} dur={{ col: dur(7), row: dur(6), pipe: dur(7), map: dur(6) }}
    cap={{ col: '1 · Splitting a matrix by columns', row: '2 · Splitting a matrix by rows', pipe: '3 · Splitting the layers: a pipeline', map: '4 · Which split sends what' }} names={{ col: '1 columns', row: '2 rows', pipe: '3 pipeline', map: '4 the four' }}
    render={(k) => (k === 'col' ? <T8Col /> : k === 'row' ? <T8Row /> : k === 'pipe' ? <T8Pipe /> : <T8Map />)} />;
}
