/**
 * LoRA and PEFT, part 1: full fine-tune against a frozen backbone, W' = W + BA by hand, parameter counts, one gradient step on B and A.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: loraStoryData.ts.
 */
import { Bar, Cap, COL, Label, R, Story, useRow, type SceneDef } from './LoraKit';
import { MatG } from './LoraKit';
import {
  AD_QV, B_TRAIN, FROZEN7, FULL7, GB, H_A, H_B, H_BA, H_BREAK, H_D, H_FULL, H_KK, H_LORA, H_W, H_WP, G0, G1, G_AFTER1, G_AFTER2, G_A0, G_S, G_W, G_WX, G_X, G_Y, G_LR, G_ZERO,
  L_ALL, L_D, L_FULL_MAT, L_LAYERS, L_LORA_MAT, L_QV, L_R, MB, P7, T_D, T_FULL, T_HEAD, T_K, T_RANK, T_W1, ADAPT_MB, ci, f2, f3, nt, pc,
} from './loraStoryData';

const v = (a: number[]) => `(${a.map(nt).join(', ')})`;

/* ================= 1. full fine-tune against a frozen backbone ================= */
const rowsFull = [
  `the layer W1 is ${T_D} × ${T_K}: ${T_D} × ${T_K} = ${T_W1} weights`,
  `plus an output head of ${T_HEAD} weights: ${T_FULL} in all`,
  `full fine-tune trains all of them: ${T_FULL} values`,
  `head only trains ${T_HEAD}; the ${T_W1} in W1 stay frozen`,
  `a trained value costs ${B_TRAIN} bytes: 2 weight + 2 grad + 4 + 4 + 4`,
  `full: ${T_FULL} × ${B_TRAIN} = ${ci(T_FULL * B_TRAIN)} bytes`,
  `head only: ${T_W1} × 2 + ${T_HEAD} × ${B_TRAIN} = ${ci(T_W1 * 2 + T_HEAD * B_TRAIN)} bytes`,
];
function FullPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.125} color={COL.slate}>values being trained (left pair), bytes of training state (right pair)</Cap>
      {on(2) && <Bar x={-4.6} y0={-1.0} w={0.6} h={T_FULL * 0.0042} color={COL.red} text={String(T_FULL)} name="full" size={0.115} />}
      {on(3) && <Bar x={-3.8} y0={-1.0} w={0.6} h={T_HEAD * 0.0042} color={COL.org} text={String(T_HEAD)} name="head" size={0.115} />}
      {on(5) && <Bar x={-2.7} y0={-1.0} w={0.6} h={T_FULL * B_TRAIN * 0.00026} color={COL.red} text={ci(T_FULL * B_TRAIN)} name="full" size={0.115} />}
      {on(6) && <Bar x={-1.9} y0={-1.0} w={0.6} h={(T_W1 * 2 + T_HEAD * B_TRAIN) * 0.00026} color={COL.org} text={ci(T_W1 * 2 + T_HEAD * B_TRAIN)} name="head" size={0.115} />}
      {on(6) && <Cap x={-3.3} y={-1.55} size={0.11} color={COL.slate}>frozen weights cost only their 2 bytes</Cap>}
    </group>
  );
}
const rowsFull7 = [
  `7 billion weights × ${B_TRAIN} bytes = ${f2(FULL7 / GB, 0)} GB to train all of them`,
  `frozen base: 7 billion × 2 bytes = ${f2(FROZEN7 / GB, 0)} GB (no grad, no Adam)`,
  `LoRA, r=${L_R} on q and v: ${ci(L_QV)} values × ${B_TRAIN} = ${f2(AD_QV / MB, 0)} MB`,
  `LoRA run: ${f2(FROZEN7 / GB, 0)} GB + ${f2(AD_QV / GB, 2)} GB = ${f2((FROZEN7 + AD_QV) / GB, 1)} GB, not ${f2(FULL7 / GB, 0)} GB`,
  `4 tasks, full copies: 4 × ${f2(FROZEN7 / GB, 0)} GB = ${f2((4 * FROZEN7) / GB, 0)} GB on disk`,
  `4 tasks, shared base: ${f2(FROZEN7 / GB, 0)} GB + 4 × ${f2(ADAPT_MB(L_QV), 1)} MB = ${f2((FROZEN7 + 4 * L_QV * 2) / GB, 2)} GB`,
  'activations are not counted here; they add to both',
];
function Full7Pic() {
  const { on } = useRow();
  const s = 0.0135;
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.125} color={COL.slate}>training memory for a 7-billion-weight model, in GB</Cap>
      {on(0) && <Bar x={-4.5} y0={-1.0} w={0.7} h={FULL7 / GB * s} color={COL.red} text={`${f2(FULL7 / GB, 0)} GB`} name="train all" size={0.115} />}
      {on(3) && <Bar x={-3.6} y0={-1.0} w={0.7} h={(FROZEN7 + AD_QV) / GB * s} color={COL.blu} text={`${f2((FROZEN7 + AD_QV) / GB, 1)} GB`} name="LoRA" size={0.115} />}
      {on(5) && <Bar x={-2.7} y0={-1.0} w={0.7} h={(4 * FROZEN7) / GB * s} color={COL.org} text={`${f2((4 * FROZEN7) / GB, 0)} GB`} name="4 copies" size={0.1} />}
      {on(5) && <Bar x={-1.8} y0={-1.0} w={0.7} h={(FROZEN7 + 4 * L_QV * 2) / GB * s} color={COL.grn} text={`${f2((FROZEN7 + 4 * L_QV * 2) / GB, 1)} GB`} name="shared" size={0.1} />}
    </group>
  );
}
export const fullDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A 32 × 16 layer: train it all, or freeze it', name: '1 one layer', title: 'counting the trained values', tone: 'amber', rows: rowsFull, Pic: FullPic },
  { k: 'gen', cap: '2 · The general view: a 7-billion-weight model', name: '2 at 7 billion', title: 'the same count at scale', tone: 'violet', rows: rowsFull7, Pic: Full7Pic },
];

/* ================= 2. W' = W + BA by hand ================= */
const s1 = (a: number[]) => a.map((x) => String(x).replace('-', '−')).join(', ');
const rowsBa = [
  `W is ${H_D} × ${H_KK} = ${H_FULL} frozen weights (small made-up integers)`,
  `B is ${H_D} × 1 = (${s1(H_B.map((r) => r[0]))})ᵀ; A is 1 × ${H_KK} = (${s1(H_A[0])})`,
  `(BA)[1,1] = 1 × 2 = 2;  (BA)[1,3] = 1 × 1 = 1;  (BA)[1,4] = 1 × −1 = −1`,
  `each row of BA is B's entry times A: 1·A, 2·A, 0·A, −1·A`,
  `row 1 of W' = (${s1(H_W[0])}) + (${s1(H_BA[0])}) = (${s1(H_WP[0])})`,
  `the other three rows add the same way: W' = W + BA`,
  `trained: B and A = ${H_D} + ${H_KK} = ${H_D + H_KK} values; a full update would be ${H_FULL}`,
];
function BaPic() {
  const { on } = useRow();
  const cw = 0.22, ch = 0.25;
  const fmt = (n: number) => String(n).replace('-', '−');
  return (
    <group>
      <Cap x={-4.35} y={1.55} size={0.115} color={COL.slate}>W (frozen)</Cap>
      <Cap x={-2.7} y={1.55} size={0.115} color={COL.org}>BA</Cap>
      <MatG x={-5.0} top={1.35} m={H_W} cw={cw} ch={ch} size={0.095} text={fmt} />
      <Label position={[-3.52, 0.85, 0.1]} size={0.17} color={COL.slate}>+</Label>
      {on(2) && <MatG x={-3.35} top={1.35} m={H_BA} cw={cw} ch={ch} size={0.095} text={fmt} fill={() => '#fed7aa'} show={(i) => (on(3) ? true : i === 0)} />}
      {on(4) && <Label position={[-4.5, -0.28, 0.1]} size={0.12} color={COL.grn} anchorX="left">{"= W' = W + BA"}</Label>}
      {on(4) && <MatG x={-4.5} top={-0.42} m={H_WP} cw={cw} ch={ch} size={0.095} text={fmt} fill={() => '#bbf7d0'} show={(i) => (on(5) ? true : i === 0)} />}
      {on(6) && <Cap x={-2.7} y={-1.7} size={0.12} color={COL.org}>{`train ${H_D + H_KK} numbers instead of ${H_FULL}`}</Cap>}
    </group>
  );
}
const rowsBaGen = [
  `every row of BA is a multiple of A: ${H_B.map((r) => r[0]).map(nt).join(', ')} times A`,
  'so BA has one independent row: its rank is 1',
  'with r = 2 it is a sum of two such products: rank at most 2',
  'rank is at most r, however large W is',
  'W + BA moves every weight, but along only r directions',
];
function BaGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.6} size={0.125} color={COL.slate}>the four rows of BA, as bar profiles</Cap>
      {H_BA.map((row, i) => (on(0) ? (
        <group key={i}>
          <Label position={[-4.95, 0.95 - i * 0.62, 0.1]} size={0.1} color={COL.slate} anchorX="left">{`row ${i + 1} (${nt(H_B[i][0])}×A)`}</Label>
          {row.map((x, j) => <R key={j} x={-3.5 + j * 0.3} y={(0.95 - i * 0.62) + (x >= 0 ? 0 : x * 0.05)} w={0.2} h={Math.max(Math.abs(x) * 0.05, 0.01)} color={x >= 0 ? COL.blu : COL.red} opacity={0.85} z={0.06} />)}
        </group>
      ) : null))}
      {on(1) && <Cap x={-3.2} y={-1.55} size={0.115} color={COL.org}>same shape every row, only the size changes</Cap>}
    </group>
  );
}
export const baDefs: SceneDef[] = [
  { k: 'hand', cap: "1 · A 4 × 6 matrix and a rank-1 update", name: "1 W' = W + BA", title: "W' = W + BA, by hand", tone: 'amber', rows: rowsBa, Pic: BaPic },
  { k: 'gen', cap: '2 · The general view: the update has rank at most r', name: '2 rank', title: 'what BA can and cannot be', tone: 'violet', rows: rowsBaGen, Pic: BaGenPic },
];

/* ================= 3. parameter counts ================= */
const rowsCount = [
  `W is ${H_D} × ${H_KK}: full update = ${H_D} × ${H_KK} = ${H_FULL} values`,
  `LoRA r = 1: 1 × (${H_D} + ${H_KK}) = ${H_LORA(1)} values`,
  `LoRA r = 2: 2 × (${H_D} + ${H_KK}) = ${H_LORA(2)} values`,
  `LoRA r = 3: 3 × (${H_D} + ${H_KK}) = ${H_LORA(3)} values: more than ${H_FULL}`,
  `break-even: r = ${H_FULL} / ${H_D + H_KK} = ${f2(H_BREAK, 1)}; below it LoRA saves`,
];
function CountPic() {
  const { on } = useRow();
  const items = [{ n: 'full', y: H_FULL, c: COL.red, at: 0 }, { n: 'r = 1', y: H_LORA(1), c: COL.grn, at: 1 }, { n: 'r = 2', y: H_LORA(2), c: COL.blu, at: 2 }, { n: 'r = 3', y: H_LORA(3), c: COL.red, at: 3 }];
  return (
    <group>
      <Cap x={-2.9} y={1.6} size={0.125} color={COL.slate}>values trained for one 4 × 6 matrix</Cap>
      {items.map((it, i) => (on(it.at) ? <Bar key={it.n} x={-4.5 + i * 0.85} y0={-1.0} w={0.6} h={it.y * 0.055} color={it.c} text={String(it.y)} name={it.n} size={0.12} /> : null))}
      {on(3) && <R x={-4.95} y={-1.0 + H_FULL * 0.055} w={3.2} h={0.012} color={COL.slate} z={0.08} />}
      {on(3) && <Cap x={-2.9} y={1.25} size={0.11} color={COL.slate}>the grey line is the 24 values of a full update</Cap>}
      {on(4) && <Cap x={-3.3} y={-1.55} size={0.115} color={COL.org}>a small r, or there is nothing to save</Cap>}
    </group>
  );
}
const rowsCountGen = [
  `the 32 × 16 matrix of the run: full ${T_W1}; r = 1, 2, 4, 8 give ${T_RANK.join(', ')}`,
  `one ${ci(L_D)} × ${ci(L_D)} matrix: full ${ci(L_FULL_MAT)} values`,
  `r = ${L_R}: ${L_R} × (${ci(L_D)} + ${ci(L_D)}) = ${ci(L_LORA_MAT)} values = ${pc(L_LORA_MAT / L_FULL_MAT, 2)}`,
  `q and v in ${L_LAYERS} layers: ${L_LAYERS} × 2 × ${ci(L_LORA_MAT)} = ${ci(L_QV)}`,
  `against 7 billion: ${pc(L_QV / P7, 2)} of the model is trained`,
];
function CountGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-2.9} y={1.6} size={0.125} color={COL.slate}>the 32 × 16 matrix: values by rank</Cap>
      {on(0) && <Bar x={-4.6} y0={-1.0} w={0.5} h={T_W1 * 0.0036} color={COL.red} text={String(T_W1)} name="full" size={0.115} />}
      {on(0) && T_RANK.map((y, i) => <Bar key={i} x={-3.8 + i * 0.62} y0={-1.0} w={0.45} h={y * 0.0036} color={COL.grn} text={String(y)} name={`r=${[1, 2, 4, 8][i]}`} size={0.1} />)}
      {on(2) && <Cap x={-2.9} y={-1.5} size={0.125} color={COL.org}>{`at 4096 × 4096, r = 16: ${pc(L_LORA_MAT / L_FULL_MAT, 2)} of the values`}</Cap>}
      {on(4) && <Cap x={-2.9} y={-1.78} size={0.125} color={COL.org}>{`whole model, q and v only: ${pc(L_QV / P7, 2)}`}</Cap>}
    </group>
  );
}
export const countDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Counting by rank on a 4 × 6 matrix', name: '1 count', title: 'd·k against r·(d + k)', tone: 'amber', rows: rowsCount, Pic: CountPic },
  { k: 'gen', cap: '2 · The general view: 32 × 16, then 4096 × 4096', name: '2 at scale', title: 'the same count, larger', tone: 'violet', rows: rowsCountGen, Pic: CountGenPic },
];

/* ================= 4. initialisation and one gradient step ================= */
const lossAt = (l: number) => nt(l);
const rowsGrad = [
  `W (2×3) frozen; x = ${v(G_X)}; target y = ${v(G_Y)}; s = α/r = ${G_S}`,
  `B = (0, 0)ᵀ; A = ${v(G_A0)}; Ax = 1 + 2 − 0.5 = ${nt(G0.ax)}`,
  `h = Wx + s·B·(Ax) = ${v(G_WX)} + 0 = ${v(G0.h)}; loss ½|h − y|² = ${lossAt(G0.loss)}`,
  `e = h − y = ${v(G0.e)}; dB = s·e·(Ax) = ${G_S} × ${v(G0.e)} × ${nt(G0.ax)} = ${v(G0.dB)}`,
  `dA = s·(Bᵀe)·xᵀ = 0, because B = 0: A cannot move at step 1`,
  `B ← 0 − ${G_LR} × ${v(G0.dB)} = ${v(G0.B1)}`,
  `h = ${v(G_WX)} + ${G_S} × ${v(G0.B1)} × ${nt(G0.ax)} = ${v(G1.h)}; loss ${lossAt(G_AFTER1.loss)}`,
  `step 2: Bᵀe = ${nt(G1.e[0] * G0.B1[0] + G1.e[1] * G0.B1[1])}, dA = ${v(G1.dA)}`,
  `A ← ${v(G1.A1)}, B ← ${v(G1.B1)}; loss ${f3(G_AFTER2.loss)}`,
];
function GradPic() {
  const { on } = useRow();
  const steps = [
    { y: 0.95, tag: 'step 0', b: [0, 0], a: G_A0, l: lossAt(G0.loss), show: true },
    { y: 0.1, tag: 'step 1', b: G0.B1, a: G_A0, l: lossAt(G_AFTER1.loss), show: on(6) },
    { y: -0.75, tag: 'step 2', b: G1.B1, a: G1.A1, l: f3(G_AFTER2.loss), show: on(8) },
  ];
  return (
    <group>
      <Cap x={-3.0} y={1.65} size={0.125} color={COL.slate}>B, A and the loss after each step</Cap>
      {steps.map((st) => (st.show ? (
        <group key={st.tag}>
          <Label position={[-4.95, st.y + 0.18, 0.1]} size={0.12} color={COL.slate} anchorX="left">{st.tag}</Label>
          <Label position={[-4.95, st.y - 0.05, 0.1]} size={0.105} color={COL.blu} anchorX="left">{`B = ${v(st.b)}`}</Label>
          <Label position={[-4.95, st.y - 0.25, 0.1]} size={0.105} color={COL.vio} anchorX="left">{`A = ${v(st.a)}`}</Label>
          <Label position={[-2.4, st.y - 0.05, 0.1]} size={0.12} color={COL.red} anchorX="left">{`loss ${st.l}`}</Label>
        </group>
      ) : null))}
      {on(4) && <Cap x={-3.2} y={-1.35} size={0.115} color={COL.org}>step 1 moved B only; step 2 moves both</Cap>}
      <Cap x={-3.2} y={-1.6} size={0.105} color={COL.slate}>{`W (${G_W.length} × ${G_W[0].length}) never changes`}</Cap>
    </group>
  );
}
const rowsGradGen = [
  `A = 0 and B = 0: dB = ${v(G_ZERO.dB)} and dA = 0, nothing ever moves`,
  `A random, B = 0: dB = ${v(G0.dB)} at once; dA is 0 only for step 1`,
  'BA = 0 at step 0, so the model starts as the pretrained one',
  'only B and A get gradients; W gets none, so it needs no Adam state',
];
function GradGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.65} size={0.125} color={COL.slate}>three ways to start</Cap>
      {[
        { y: 0.95, a: 'A = 0, B = 0', b: 'dB = 0 and dA = 0: stuck', c: COL.red, at: 0 },
        { y: 0.1, a: 'A random, B = 0', b: 'dB moves now, dA from step 2', c: COL.grn, at: 1 },
        { y: -0.75, a: 'with B = 0 in both', b: 'BA = 0: the pretrained model', c: COL.blu, at: 2 },
      ].map((r) => (on(r.at) ? (
        <group key={r.a}>
          <R x={-5.0} y={r.y - 0.3} w={3.4} h={0.66} color={r.c} opacity={0.14} z={0.04} />
          <Label position={[-4.9, r.y + 0.12, 0.1]} size={0.12} color={r.c} anchorX="left">{r.a}</Label>
          <Label position={[-4.9, r.y - 0.14, 0.1]} size={0.105} color={COL.ink} anchorX="left">{r.b}</Label>
        </group>
      ) : null))}
    </group>
  );
}
export const gradDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One training row, two gradient steps', name: '1 two steps', title: 'a step on B and A, by hand', tone: 'amber', rows: rowsGrad, Pic: GradPic },
  { k: 'gen', cap: '2 · The general view: why B starts at zero', name: '2 the start', title: 'why this start works', tone: 'violet', rows: rowsGradGen, Pic: GradGenPic },
];

export const FullMovie = () => <Story defs={fullDefs} />;
export const BaMovie = () => <Story defs={baDefs} />;
export const CountMovie = () => <Story defs={countDefs} />;
export const GradMovie = () => <Story defs={gradDefs} />;
void FULL7; void L_ALL; void G_W;
