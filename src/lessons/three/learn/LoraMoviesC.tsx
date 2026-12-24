/**
 * LoRA and PEFT, part 3: the learning rate, which matrices to adapt, QLoRA memory with a worked 4-bit rounding, loss masking on one SFT row.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: loraStoryData.ts.
 */
import { Axes, Bar, Cap, COL, Dot, Label, Node, R, SBar, Seg, Story, useRow, type Bx, type SceneDef } from './LoraKit';
import {
  AD_ALL, AD_QV, BF16_7B, GB, G0, G_S, G_Y, G_WX, LR, LR_TRY, L_ALL, L_ALL_LAYER, L_ALL_R3, L_D, L_FF, L_LAYERS, L_LORA_MAT, L_MATS, L_QV, L_QV_LAYER, L_R, L_R_ALL, MAIN, MB, P7, Q4_7B, Q_BLOCK, Q_CONST_BYTES, Q_DEQ,
  Q_ERR, Q_MAX, Q_Q, Q_SC, Q_W, SEEDS, S_ALL, S_ANS0, S_MASKED, S_NLL, S_P, S_PROMPT_SUM, S_TOK, ci, f2, f3, nt, pc,
} from './loraStoryData';

const v = (a: number[]) => `(${a.map(nt).join(', ')})`;
const sg = (x: number) => String(nt(x));

/* ================= 9. the learning rate ================= */
const rowsLr = [
  `the row of step 4: B = (0, 0), dB = ${v(G0.dB)}, target y = ${v(G_Y)}`,
  ...LR_TRY.map((r) => `lr ${r.lr}: B = ${v(r.B1)}, h = ${v(r.h)}, loss ${nt(r.loss)}${r.loss === 0 ? ' (exact)' : r.loss > 5 ? ' (overshoot)' : ''}`),
  'too small crawls; too large jumps past the target',
  `the loss was 5 before any step: lr 0.1 made it ${nt(LR_TRY[2].loss)}`,
];
const LB: Bx = { x0: -4.9, y0: -1.2, w: 3.2, h: 2.5, xr: [-1, 8], yr: [-1.5, 3] };
function LrPic() {
  const { on } = useRow();
  const px = (x: number) => LB.x0 + ((x + 1) / 9) * LB.w, py = (y: number) => LB.y0 + ((y + 1.5) / 4.5) * LB.h;
  const col = [COL.org, COL.grn, COL.red];
  return (
    <group>
      <Axes b={LB} title="the output h = (h₁, h₂) of the one row" xl="h₁" yl="h₂" xt={[0, 3, 6]} yt={[-1, 1, 3]} ts={0.1}>
        <Dot p={[px(G_WX[0]), py(G_WX[1])]} r={0.08} color={COL.slate} z={0.12} />
        <Label position={[px(G_WX[0]) + 0.12, py(G_WX[1]) + 0.18, 0.1]} size={0.105} color={COL.slate} anchorX="left">start</Label>
        <Dot p={[px(G_Y[0]), py(G_Y[1])]} r={0.1} color={COL.blu} z={0.12} />
        <Label position={[px(G_Y[0]) + 0.12, py(G_Y[1]) - 0.24, 0.1]} size={0.105} color={COL.blu} anchorX="left">target</Label>
        {LR_TRY.map((r, i) => (on(1 + i) ? (
          <group key={r.lr}>
            <Seg a={[px(G_WX[0]), py(G_WX[1])]} b={[px(r.h[0]), py(r.h[1])]} color={col[i]} width={1.8} />
            <Dot p={[px(r.h[0]), py(r.h[1])]} r={0.07} color={col[i]} z={0.13} />
            <Label position={[px(r.h[0]), py(r.h[1]) + (i === 1 ? 0.24 : 0.2), 0.1]} size={0.1} color={col[i]}>{`lr ${r.lr}`}</Label>
          </group>
        ) : null))}
      </Axes>
    </group>
  );
}
const rowsLrGen = [
  `LoRA r=2, ${SEEDS} worlds, 300 Adam steps; test loss on B by learning rate:`,
  ...[0, 1, 2, 3].map((i) => `lr ${LR[i].lr}: ${f3(LR[i].finB)}  (training ${f3(LR[i].finTr)})`),
  `lr ${LR[4].lr}: ${f3(LR[4].finB)};  lr ${LR[5].lr}: ${f3(LR[5].finB)}, training ${f3(LR[5].finTr)}: unstable`,
  'a wide flat middle, 0.01 to 0.1: all within the spread of the worlds',
];
function LrGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-2.9} y={1.65} size={0.125} color={COL.slate}>test loss on task B by learning rate (LoRA r=2)</Cap>
      {LR.map((l, i) => (on(1 + (i < 4 ? i : 4)) ? <Bar key={l.lr} x={-4.6 + i * 0.56} y0={-1.0} w={0.4} h={Math.min(l.finB, 0.2) * 9} color={i === 5 ? COL.red : i === 0 ? COL.amb : COL.blu} text={f3(l.finB)} name={String(l.lr)} size={0.082} /> : null))}
      {on(5) && <Cap x={-3.2} y={-1.55} size={0.115} color={COL.slate}>learning rate (Adam)</Cap>}
    </group>
  );
}
export const lrDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One row, three learning rates', name: '1 three rates', title: 'a step size, by hand', tone: 'amber', rows: rowsLr, Pic: LrPic },
  { k: 'gen', cap: '2 · The general view: a sweep over ten seeded worlds', name: '2 the sweep', title: 'what the sweep shows', tone: 'violet', rows: rowsLrGen, Pic: LrGenPic },
];

/* ================= 10. which matrices ================= */
const qm = L_MATS[0], gm = L_MATS[4];
const rowsMods = [
  `q: ${ci(qm.d)} × ${ci(qm.d)}, r = ${L_R}: ${L_R} × (${ci(qm.d)} + ${ci(qm.d)}) = ${ci(qm.lora)}`,
  `gate: ${ci(gm.d)} × ${ci(gm.k)}, r = ${L_R}: ${L_R} × (${ci(gm.d)} + ${ci(gm.k)}) = ${ci(gm.lora)}`,
  `one layer, q and v: 2 × ${ci(L_LORA_MAT)} = ${ci(L_QV_LAYER)}`,
  `one layer, all seven: 4 × ${ci(L_LORA_MAT)} + 3 × ${ci(gm.lora)} = ${ci(L_ALL_LAYER)}`,
  `${L_LAYERS} layers: q and v ${ci(L_QV)}; all seven ${ci(L_ALL)}`,
  `all seven is ${f2(L_ALL / L_QV, 1)} times as many values as q and v`,
];
function ModsPic() {
  const { on } = useRow();
  const max = gm.lora;
  return (
    <group>
      <Cap x={-2.9} y={1.65} size={0.125} color={COL.slate}>values per adapter, r = 16 (example sizes)</Cap>
      {L_MATS.map((m, i) => (on(i < 4 ? Math.min(i, 1) : 1) ? <Bar key={m.name} x={-4.7 + i * 0.5} y0={-1.0} w={0.36} h={(m.lora / max) * 2.0} color={i < 4 ? COL.blu : COL.vio} text={`${f2(m.lora / 1000, 0)}k`} name={m.name} size={0.085} /> : null))}
      {on(4) && <Cap x={-3.3} y={-1.6} size={0.11} color={COL.org}>{`32 layers: q,v ${ci(L_QV)}; all seven ${ci(L_ALL)}`}</Cap>}
    </group>
  );
}
const rowsModsGen = [
  `budget A: q and v at r = ${L_R}: ${ci(L_QV)} values`,
  `budget B: all seven at r = ${L_R_ALL}: ${ci(L_ALL_R3)} values`,
  'about the same count: one is wider but thin, one is narrow but deep',
  'which is better depends on the task: try both on a small slice',
  'attention-only matches the original recipe; the MLP holds most weights',
];
function ModsGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-2.9} y={1.65} size={0.125} color={COL.slate}>two ways to spend about the same values</Cap>
      {on(0) && <Bar x={-4.3} y0={-1.0} w={0.7} h={(L_QV / L_ALL) * 2.0} color={COL.blu} text={ci(L_QV)} name="q,v r=16" size={0.095} />}
      {on(1) && <Bar x={-3.3} y0={-1.0} w={0.7} h={(L_ALL_R3 / L_ALL) * 2.0} color={COL.vio} text={ci(L_ALL_R3)} name="all r=3" size={0.095} />}
      {on(0) && <Bar x={-2.3} y0={-1.0} w={0.7} h={2.0} color="#cbd5e1" text={ci(L_ALL)} name="all r=16" size={0.095} />}
    </group>
  );
}
export const modsDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Counting one adapter per matrix', name: '1 per matrix', title: 'where the adapters go', tone: 'amber', rows: rowsMods, Pic: ModsPic },
  { k: 'gen', cap: '2 · The general view: the same budget, placed differently', name: '2 same budget', title: 'wide and thin, or narrow and deep', tone: 'violet', rows: rowsModsGen, Pic: ModsGenPic },
];

/* ================= 11. QLoRA ================= */
const rowsQ = [
  `8 weights: ${Q_W.map(sg).join(', ')}`,
  `largest |w| = ${nt(Q_MAX)}; scale = ${nt(Q_MAX)} / 7 = ${nt(Q_SC)}`,
  `q = round(w / ${nt(Q_SC)}) = (${Q_Q.map(sg).join(', ')})`,
  'stored: 8 numbers of 4 bits = 4 bytes, plus one scale',
  `back: q × ${nt(Q_SC)} = (${Q_DEQ.map(nt).join(', ')})`,
  `largest error ${f2(Math.max(...Q_ERR), 3)} (weight ${Q_ERR.indexOf(Math.max(...Q_ERR)) + 1}); none exceeds ${f3(Q_SC / 2)}`,
  'a simplified grid: real 4-bit formats place their levels differently',
];
function QPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-2.9} y={1.65} size={0.125} color={COL.slate}>original (blue) and after rounding to 4 bits (orange)</Cap>
      {Q_W.map((w, i) => (on(0) ? (
        <group key={i}>
          <SBar x={-4.8 + i * 0.42} y0={0.15} w={0.14} v={w} scale={0.9} color={COL.blu} text="" />
          {on(4) && <SBar x={-4.64 + i * 0.42} y0={0.15} w={0.14} v={Q_DEQ[i]} scale={0.9} color={COL.org} text="" />}
        </group>
      ) : null))}
      {on(2) && Q_Q.map((q, i) => <Label key={i} position={[-4.72 + i * 0.42, -1.1, 0.1]} size={0.085} color={COL.vio}>{String(q).replace('-', '−')}</Label>)}
    </group>
  );
}
const rowsQGen = [
  `bf16 base: 7 billion × 2 bytes = ${f2(BF16_7B / GB, 1)} GB`,
  `4-bit base: 7 billion × 0.5 byte = ${f2((P7 * 0.5) / GB, 1)} GB`,
  `scales: 4 bytes per ${Q_BLOCK} weights = ${f2(Q_CONST_BYTES, 4)} byte each: ${f2((P7 * Q_CONST_BYTES) / GB, 2)} GB`,
  `quantised base: ${f2(Q4_7B / GB, 2)} GB, frozen, read-only`,
  `adapters, 16 bytes a value: q,v ${f2(AD_QV / MB, 0)} MB; all seven ${f2(AD_ALL / MB, 0)} MB`,
  `total: ${f2((Q4_7B + AD_QV) / GB, 2)} GB with q,v, against ${f2((BF16_7B + AD_QV) / GB, 1)} GB for bf16 LoRA`,
  'activations and optimiser paging are not counted; block sizes vary',
];
function QGenPic() {
  const { on } = useRow();
  const s = 0.11;
  return (
    <group>
      <Cap x={-2.9} y={1.65} size={0.125} color={COL.slate}>memory for the 7-billion-weight base plus q,v adapters (GB)</Cap>
      {on(0) && <Bar x={-4.4} y0={-1.0} w={0.8} h={((BF16_7B + AD_QV) / GB) * s} color={COL.blu} text={`${f2((BF16_7B + AD_QV) / GB, 1)}`} name="bf16 LoRA" size={0.115} />}
      {on(5) && <Bar x={-3.3} y0={-1.0} w={0.8} h={((Q4_7B + AD_QV) / GB) * s} color={COL.grn} text={`${f2((Q4_7B + AD_QV) / GB, 2)}`} name="4-bit + LoRA" size={0.115} />}
      {on(5) && <Cap x={-3.3} y={-1.6} size={0.11} color={COL.grn}>adapters stay 16 bit: the only part trained</Cap>}
    </group>
  );
}
export const qDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Rounding eight weights to 4 bits', name: '1 round to 4 bits', title: '4-bit rounding, by hand', tone: 'amber', rows: rowsQ, Pic: QPic },
  { k: 'gen', cap: '2 · The general view: memory for 7 billion weights', name: '2 memory', title: 'QLoRA memory', tone: 'violet', rows: rowsQGen, Pic: QGenPic },
];

/* ================= 12. SFT loss masking ================= */
const rowsMask = [
  `one row of 10 tokens: ${S_TOK.join(' ')}`,
  `prompt: tokens 1 to ${S_ANS0}; answer: tokens ${S_ANS0 + 1} and ${S_ANS0 + 2}`,
  `model's chance for the true token (made up): ${S_TOK[8]} → ${f2(S_P[8])}, ${S_TOK[9]} → ${f2(S_P[9])}`,
  `loss = −ln p: −ln ${f2(S_P[8])} = ${f3(S_NLL[8])}; −ln ${f2(S_P[9])} = ${f3(S_NLL[9])}`,
  `masked loss (answer only) = (${f3(S_NLL[8])} + ${f3(S_NLL[9])}) / 2 = ${f3(S_MASKED)}`,
  `unmasked: (${f3(S_PROMPT_SUM)} + ${f3(S_NLL[8] + S_NLL[9])}) / 10 = ${f3(S_ALL)}`,
  'masked: the gradient comes only from the answer tokens',
];
function MaskPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>tokens of one row; loss −ln p underneath</Cap>
      {S_TOK.map((tk, i) => (
        <group key={i}>
          <Node x={-4.8 + i * 0.37} y={0.7} w={0.33} h={0.34} label={tk.replace('<end>', 'end')} color={i >= S_ANS0 ? COL.grn : '#94a3b8'} size={0.09} />
          {(i >= S_ANS0 ? on(3) : on(5)) && <Label position={[-4.8 + i * 0.37, 0.28, 0.1]} size={0.075} color={i >= S_ANS0 ? COL.grn : COL.slate}>{f2(S_NLL[i], 1)}</Label>}
        </group>
      ))}
      {on(1) && <Cap x={-3.2} y={-0.25} size={0.115} color={COL.slate}>grey: prompt, no loss when masked</Cap>}
      {on(1) && <Cap x={-3.2} y={-0.5} size={0.115} color={COL.grn}>green: answer, the only tokens that teach</Cap>}
      {on(4) && <Bar x={-4.0} y0={-1.5} w={0.6} h={S_MASKED * 0.4} color={COL.grn} text={f3(S_MASKED)} name="masked" size={0.105} />}
      {on(5) && <Bar x={-3.0} y0={-1.5} w={0.6} h={S_ALL * 0.4} color="#94a3b8" text={f3(S_ALL)} name="unmasked" size={0.105} />}
    </group>
  );
}
const rowsMaskGen = [
  'a row is a prompt template, then the answer, then an end token',
  'labels for the prompt are set to "ignore": no loss, no gradient',
  'without an end token the model never learns when to stop',
  'adapters, full tuning and QLoRA all train on this same loss',
  'preference pairs and rewards are the next stage: DPO and RLHF',
];
function MaskGenPic() {
  const { on } = useRow();
  return (
    <group>
      {[
        { x: -4.1, w: 1.6, l: 'prompt', c: '#94a3b8', note: 'loss ignored', at: 0 },
        { x: -2.7, w: 1.0, l: 'answer', c: COL.grn, note: 'loss kept', at: 1 },
        { x: -1.9, w: 0.6, l: 'end', c: COL.grn, note: 'kept', at: 2 },
      ].map((b) => (on(b.at) ? (
        <group key={b.l}>
          <Node x={b.x} y={0.5} w={b.w} h={0.5} label={b.l} color={b.c} size={0.12} />
          <Label position={[b.x, 0.05, 0.1]} size={0.105} color={b.c}>{b.note}</Label>
        </group>
      ) : null))}
    </group>
  );
}
export const maskDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One training row, with and without the mask', name: '1 one row', title: 'loss masking, by hand', tone: 'amber', rows: rowsMask, Pic: MaskPic },
  { k: 'gen', cap: '2 · The general view: what a training row looks like', name: '2 the format', title: 'the training format', tone: 'violet', rows: rowsMaskGen, Pic: MaskGenPic },
];

export const LrMovie = () => <Story defs={lrDefs} />;
export const ModsMovie = () => <Story defs={modsDefs} />;
export const QMovie = () => <Story defs={qDefs} />;
export const MaskMovie = () => <Story defs={maskDefs} />;
void MAIN; void L_D; void L_FF; void G_S; void pc; void R;
