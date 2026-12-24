/**
 * DPO and preference optimisation, part 1: the preference data, why RLHF is heavy, the DPO loss on one pair, the gradient on a three-reply policy.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: dpoStoryData.ts.
 */
import { Curve } from './ProbKit';
import { Arr, Axes, Cap, COL, Dot, Label, Node, R, SBar, Story, useRow, type Bx, type SceneDef } from './DpoKit';
import {
  ADAPTER, B_TRAIN, DPO_GB, H, H_BETAS, H_CASES, H_GAP, H_GL, H_GW, H_LOSS, H_MARGIN, H_RL, H_RW, H_SIG, H_WGT, LABEL_ACC, LN2, LORA_DPO_GB, MB, MODELS, N_PAIRS, P7, PD_ROWS, PD_SEQ_POS, PD_TOK, PPO_GB, ROLL, ROLL_STEPS,
  T_BETA, T_GAP1, T_H1, T_L0, T_L1, T_LR, T_P0, T_P1, T_STEP, T_W0, T_W1, W_TABLE, GB, f2, f3, f4, lossAt, nPairs, nt, pc, sig,
} from './dpoStoryData';

const sg = (x: number) => (x === 0 ? "0" : x > 0 ? `+${nt(x)}` : `−${nt(-x)}`);

/* ================= 1. preference data ================= */
const rowsData = [
  `prompt: "${PD_ROWS[0].prompt}"`,
  `chosen: "${PD_ROWS[0].chosen}"`,
  `rejected: "${PD_ROWS[0].rejected}"`,
  'a labeller ranks 3 answers 1st, 2nd, 3rd: pairs 1>2, 1>3, 2>3',
  `3 answers: 3 × 2 / 2 = ${nPairs(3)} pairs; 5 answers: 5 × 4 / 2 = ${nPairs(5)}; a tie gives none`,
  `made-up lengths: prompt ${PD_TOK.prompt} tokens, chosen ${PD_TOK.chosen}, rejected ${PD_TOK.rejected}`,
  'one pair is 4 sequences: 2 through the policy, 2 through the reference',
  `tokens: 2 × (${PD_TOK.prompt} + ${PD_TOK.chosen}) + 2 × (${PD_TOK.prompt} + ${PD_TOK.rejected}) = ${PD_SEQ_POS} positions`,
];
function DataPic() {
  const { on } = useRow();
  const sc = 0.04;
  return (
    <group>
      <Node x={-3.25} y={1.35} w={3.3} h={0.36} label={PD_ROWS[0].prompt} color={COL.slate} size={0.1} />
      {on(1) && <Node x={-3.25} y={0.8} w={3.3} h={0.36} label={PD_ROWS[0].chosen} color={COL.grn} size={0.073} />}
      {on(2) && <Node x={-3.25} y={0.25} w={3.3} h={0.36} label={PD_ROWS[0].rejected} color={COL.red} size={0.1} />}
      {on(1) && <Label position={[-5.3, 0.8, 0.1]} size={0.1} color={COL.grn} anchorX="left">✓</Label>}
      {on(2) && <Label position={[-5.3, 0.25, 0.1]} size={0.1} color={COL.red} anchorX="left">✗</Label>}
      {on(3) && ['1 > 2', '1 > 3', '2 > 3'].map((t, i) => <Node key={t} x={-4.3 + i * 1.05} y={-0.4} w={0.9} h={0.32} label={t} color={COL.vio} size={0.11} />)}
      {on(5) && (
        <group>
          <R x={-5.0} y={-1.0} w={PD_TOK.prompt * sc} h={0.16} color={COL.slate} opacity={0.8} />
          <R x={-5.0 + PD_TOK.prompt * sc} y={-1.0} w={PD_TOK.chosen * sc} h={0.16} color={COL.grn} opacity={0.8} />
          <R x={-5.0} y={-1.3} w={PD_TOK.prompt * sc} h={0.16} color={COL.slate} opacity={0.8} />
          <R x={-5.0 + PD_TOK.prompt * sc} y={-1.3} w={PD_TOK.rejected * sc} h={0.16} color={COL.red} opacity={0.8} />
          <Label position={[-5.0 + (PD_TOK.prompt + PD_TOK.chosen) * sc + 0.1, -0.92, 0.1]} size={0.095} color={COL.grn} anchorX="left">{`${PD_TOK.prompt + PD_TOK.chosen} tokens`}</Label>
          <Label position={[-5.0 + (PD_TOK.prompt + PD_TOK.rejected) * sc + 0.1, -1.22, 0.1]} size={0.095} color={COL.red} anchorX="left">{`${PD_TOK.prompt + PD_TOK.rejected} tokens`}</Label>
        </group>
      )}
      {on(7) && <Cap x={-3.2} y={-1.65} size={0.115} color={COL.org}>{`${PD_SEQ_POS} token positions to score for one pair`}</Cap>}
    </group>
  );
}
const right = Math.round(LABEL_ACC * 100);
const rowsDataGen = [
  `the dataset is ${N_PAIRS} pairs, each (prompt, chosen, rejected): nothing else`,
  `${N_PAIRS} pairs × 4 sequences = ${N_PAIRS * 4} sequences scored per pass`,
  `seeded toy: the labeller picks the truly better reply ${pc(LABEL_ACC, 1)} of the time`,
  `so about ${right} pairs point the right way and ${N_PAIRS - right} the wrong way`,
  'noisy pairs are normal: people disagree, and so do model judges',
  'the pairs can come from the model itself, an older one, or other sources',
];
function DataGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.12} color={COL.slate}>{`${N_PAIRS} pairs: green points the right way, red the wrong way`}</Cap>
      {on(0) && Array.from({ length: N_PAIRS }, (_, i) => (
        <R key={i} x={-5.0 + (i % 10) * 0.32} y={1.2 - Math.floor(i / 10) * 0.26} w={0.24} h={0.18} color={on(3) && i >= right ? COL.red : on(2) ? COL.grn : COL.slate} opacity={0.8} z={0.06} />
      ))}
    </group>
  );
}
export const dataDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One pair: prompt, chosen, rejected', name: '1 one pair', title: 'what a preference row is', tone: 'amber', rows: rowsData, Pic: DataPic },
  { k: 'gen', cap: '2 · The general view: a dataset of pairs', name: '2 the dataset', title: 'pairs, and how noisy they are', tone: 'violet', rows: rowsDataGen, Pic: DataGenPic },
];

/* ================= 2. why RLHF is heavy ================= */
const rowsHeavy = [
  `a trained value costs ${B_TRAIN} bytes (2 + 2 + 4 + 4 + 4); a frozen one costs 2`,
  'RLHF with PPO holds 4 models; assume all 7 billion values each',
  `policy, trained: 7e9 × ${B_TRAIN} = ${f2((P7 * B_TRAIN) / GB, 0)} GB`,
  `value critic, trained: ${f2((P7 * B_TRAIN) / GB, 0)} GB`,
  `reward model and reference, frozen: 2 × ${f2((P7 * 2) / GB, 0)} GB`,
  `total: ${f2((P7 * MODELS[0].bytes) / GB, 0)} + ${f2((P7 * MODELS[1].bytes) / GB, 0)} + 14 + 14 = ${f2(PPO_GB, 0)} GB`,
  `DPO keeps 2 models: ${f2((P7 * B_TRAIN) / GB, 0)} + 14 = ${f2(DPO_GB, 0)} GB`,
  `DPO with LoRA: one 14 GB base + a ${f2((ADAPTER * B_TRAIN) / MB, 0)} MB adapter = ${f2(LORA_DPO_GB, 1)} GB`,
  'weights and optimiser state only; activations and caches are extra',
];
const SEGC = [COL.blu, COL.vio, COL.grn, COL.amb];
function HeavyPic() {
  const { on } = useRow();
  const s = 0.0068, y0 = -1.45;
  const stack = (x: number, items: { v: number; c: string; n: string }[], total: string, show: boolean) => {
    if (!show) return null;
    let y = y0;
    return (
      <group>
        {items.map((it) => { const h = (it.v * s); const el = (<group key={it.n}><R x={x - 0.4} y={y} w={0.8} h={h} color={it.c} opacity={0.85} z={0.06} />{h > 0.18 && <Label position={[x, y + h / 2, 0.1]} size={0.075} color="#ffffff">{it.n === 'value critic' ? 'critic' : it.n}</Label>}</group>); y += h; return el; })}
        <Label position={[x, y + 0.14, 0.1]} size={0.115} color={COL.ink}>{total}</Label>
      </group>
    );
  };
  const g = (b: number) => (P7 * b) / GB;
  return (
    <group>
      <Cap x={-3.2} y={1.72} size={0.115} color={COL.slate}>memory for weights and optimiser state, 7-billion models</Cap>
      {stack(-4.3, MODELS.map((m, i) => ({ v: g(m.bytes), c: SEGC[i], n: m.name })), `${f2(PPO_GB, 0)} GB`, on(5))}
      {stack(-2.9, MODELS.filter((m) => m.dpo).map((m) => ({ v: g(m.bytes), c: SEGC[MODELS.indexOf(m)], n: m.name })), `${f2(DPO_GB, 0)} GB`, on(6))}
      {stack(-1.7, [{ v: LORA_DPO_GB, c: COL.teal, n: '' }], `${f2(LORA_DPO_GB, 1)} GB`, on(7))}
      {MODELS.map((m, i) => <group key={m.name}><R x={-3.0} y={1.2 - i * 0.2} w={0.16} h={0.1} color={SEGC[i]} z={0.05} /><Label position={[-2.75, 1.25 - i * 0.2, 0.1]} size={0.09} color={COL.ink} anchorX="left">{`${m.name} (${m.role})`}</Label></group>)}
      <Label position={[-4.3, y0 - 0.17, 0.1]} size={0.1} color={COL.slate}>RLHF, PPO</Label>
      <Label position={[-2.9, y0 - 0.17, 0.1]} size={0.1} color={COL.slate}>DPO</Label>
      <Label position={[-1.7, y0 - 0.17, 0.1]} size={0.1} color={COL.slate}>DPO + LoRA</Label>
    </group>
  );
}
const rowsHeavyGen = [
  `RLHF writes answers token by token: ${ROLL.prompts} prompts × ${ROLL.tokens} tokens = ${ROLL_STEPS} steps`,
  'then it scores them with the reward model and the critic',
  'and subtracts a KL penalty against the reference',
  'DPO reads stored pairs: 4 forward passes per pair, nothing generated',
  'cheaper and simpler, but it learns only from the pairs it was given',
  'the cost of that is the subject of steps 7 and 10',
];
function HeavyGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.115} color={COL.red}>RLHF: one loop turn</Cap>
      {['sample', 'reward', 'critic + KL', 'update'].map((t, i) => (on(i < 3 ? i : 2) ? <Node key={t} x={-4.5 + i * 0.95} y={1.2} w={0.78} h={0.34} label={t} color={COL.red} size={0.068} /> : null))}
      {on(1) && [0, 1, 2].map((i) => <Arr key={i} a={[-4.1 + i * 0.95, 1.2]} b={[-4.0 + i * 0.95, 1.2]} color={COL.red} width={1.6} />)}
      <Cap x={-3.3} y={0.35} size={0.115} color={COL.grn}>DPO: one step</Cap>
      {on(3) && ['stored pair', '4 passes', 'update'].map((t, i) => <Node key={t} x={-4.4 + i * 1.2} y={-0.15} w={0.95} h={0.34} label={t} color={COL.grn} size={0.07} />)}
      {on(3) && [0, 1].map((i) => <Arr key={i} a={[-3.9 + i * 1.2, -0.15]} b={[-3.8 + i * 1.2, -0.15]} color={COL.grn} width={1.6} />)}
      {on(4) && <Cap x={-3.3} y={-1.0} size={0.12} color={COL.org}>no sampling: the data is fixed in advance</Cap>}
    </group>
  );
}
export const heavyDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Counting bytes for four models and for two', name: '1 bytes', title: 'memory, by model', tone: 'amber', rows: rowsHeavy, Pic: HeavyPic },
  { k: 'gen', cap: '2 · The general view: a loop against a lookup', name: '2 the loop', title: 'what each step does', tone: 'violet', rows: rowsHeavyGen, Pic: HeavyGenPic },
];

/* ================= 3. the DPO loss on one pair ================= */
const rowsLoss = [
  `one pair, β = ${H.beta}; log-probs are sums over answer tokens (made up)`,
  `policy: chosen ${f2(H.piW, 1)}, rejected ${f2(H.piL, 1)}`,
  `reference: chosen ${f2(H.refW, 1)}, rejected ${f2(H.refL, 1)}`,
  `log-ratio chosen = ${f2(H.piW, 1)} − (${f2(H.refW, 1)}) = ${sg(H_RW)}`,
  `log-ratio rejected = ${f2(H.piL, 1)} − (${f2(H.refL, 1)}) = ${sg(H_RL)}`,
  `gap = ${nt(H_RW)} − (${nt(H_RL)}) = ${nt(H_GAP)}; margin h = β × gap = ${nt(H_MARGIN)}`,
  `σ(${nt(H_MARGIN)}) = ${f4(H_SIG)}; loss = −ln ${f4(H_SIG)} = ${f4(H_LOSS)}`,
  `at the start the gap is 0: σ = 0.5, loss = ln 2 = ${f4(LN2)}`,
];
const CB: Bx = { x0: -3.3, y0: -1.0, w: 1.7, h: 1.4, xr: [-6, 6], yr: [0, 1] };
function LossPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.105} color={COL.slate}>left: log-ratio of each answer; right: σ(h), the chance of ranking the pair right</Cap>
      {on(3) && <SBar x={-4.7} y0={0.45} w={0.34} v={H_RW} scale={0.4} color={COL.grn} text={sg(H_RW)} size={0.1} />}
      {on(4) && <SBar x={-4.0} y0={0.45} w={0.34} v={H_RL} scale={0.4} color={COL.red} text={sg(H_RL)} size={0.1} />}
      <Label position={[-4.7, 1.2, 0.1]} size={0.09} color={COL.grn}>chosen</Label>
      <Label position={[-4.0, 1.2, 0.1]} size={0.09} color={COL.red}>rejected</Label>
      <Axes b={CB} title="σ(h)" xl="h" xt={[-6, 0, 6]} yt={[0, 0.5, 1]} ts={0.085}>
        <Curve b={CB} f={(h) => sig(h)} color={COL.blu} />
        {on(5) && <Dot p={[CB.x0 + ((H_MARGIN + 6) / 12) * CB.w, CB.y0 + H_SIG * CB.h]} color={COL.org} r={0.07} />}
      </Axes>
      {on(6) && <Cap x={-2.45} y={-1.85} size={0.115} color={COL.org}>{`h = ${nt(H_MARGIN)}: loss ${f3(H_LOSS)}`}</Cap>}
    </group>
  );
}
const rowsLossGen = [
  ...H_CASES.map((c) => `gap ${c.gap === 0 ? '0' : sg(c.gap)}: h ${c.gap === 0 ? '0' : sg(c.margin)}, loss ${f3(c.loss)}, push ${f3(c.wgt)}`),
  'the loss falls as the gap grows, and the push (weight σ(−h)) shrinks',
  ...H_BETAS.map((b) => `β = ${b.beta}: same gap ${nt(H_GAP)}, h ${f2(b.margin, 3)}, loss ${f3(b.loss)}, push ${f3(b.wgt)}`),
];
const LB: Bx = { x0: -4.75, y0: -1.1, w: 3.1, h: 2.25, xr: [-10, 10], yr: [0, 3] };
function LossGenPic() {
  const { on } = useRow();
  const cols = [COL.teal, COL.blu, COL.red];
  return (
    <group>
      <Axes b={LB} title="loss against the log-ratio gap" xl="gap" xt={[-10, 0, 10]} yt={[0, 1, 2, 3]} ts={0.085}>
        {on(4) && [0.1, 0.5, 2].map((b, i) => <Curve key={b} b={LB} f={(g) => Math.min(3, lossAt(b, g))} color={cols[i]} />)}
        {on(2) && <Dot p={[LB.x0 + ((H_GAP + 10) / 20) * LB.w, LB.y0 + (lossAt(H.beta, H_GAP) / 3) * LB.h]} color={COL.org} r={0.07} />}
      </Axes>
      {[0.1, 0.5, 2].map((b, i) => (
        <group key={b}><R x={-4.7 + i * 1.0} y={-1.8} w={0.2} h={0.1} color={cols[i]} z={0.05} /><Label position={[-4.45 + i * 1.0, -1.75, 0.1]} size={0.09} color={COL.ink} anchorX="left">{`β = ${b}`}</Label></group>
      ))}
    </group>
  );
}
export const lossDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The DPO loss on one pair, step by step', name: '1 one pair', title: 'log-ratios, β, σ, loss', tone: 'amber', rows: rowsLoss, Pic: LossPic },
  { k: 'gen', cap: '2 · The general view: loss against the gap, and β', name: '2 the curve', title: 'what the loss rewards', tone: 'violet', rows: rowsLossGen, Pic: LossGenPic },
];

/* ================= 4. the gradient on a three-reply policy ================= */
const rowsGrad = [
  '3 replies A, B, C with logits z = (0, 0, 0): π = (⅓, ⅓, ⅓) = the reference',
  `pair: A chosen, B rejected; β = ${T_BETA}; learning rate ${T_LR}`,
  `gap = 0, so h = 0: σ(−h) = ${nt(T_W0)}, loss = ln 2 = ${f4(T_L0)}`,
  `push = β × σ(−h) = ${T_BETA} × ${nt(T_W0)} = ${nt(T_BETA * T_W0)}`,
  `z_A += ${T_LR} × ${nt(T_BETA * T_W0)} = +${nt(T_STEP)}; z_B −= ${nt(T_STEP)}; z_C stays`,
  `π = (${T_P1.map(f4).join(', ')})`,
  `gap = ln(${f4(T_P1[0])}/⅓) − ln(${f4(T_P1[1])}/⅓) = ${f2(T_GAP1, 2)}; h = ${nt(T_H1)}`,
  `loss = −ln σ(${nt(T_H1)}) = ${f4(T_L1)}; the next push is β × ${f4(T_W1)}`,
];
function GradPic() {
  const { on } = useRow();
  const names = ['A', 'B', 'C'], cols = [COL.grn, COL.red, COL.slate];
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.115} color={COL.slate}>probability of each reply: before (grey), after (colour)</Cap>
      {names.map((n, i) => (
        <group key={n}>
          <R x={-4.7 + i * 1.1} y={-1.0} w={0.38} h={T_P0[i] * 2.6} color="#94a3b8" opacity={0.6} z={0.06} />
          {on(5) && <R x={-4.3 + i * 1.1} y={-1.0} w={0.38} h={T_P1[i] * 2.6} color={cols[i]} opacity={0.85} z={0.06} />}
          {on(5) && <Label position={[-4.1 + i * 1.1, -1.0 + T_P1[i] * 2.6 + 0.13, 0.1]} size={0.095} color={COL.ink}>{f2(T_P1[i], 2)}</Label>}
          <Label position={[-4.3 + i * 1.1, -1.17, 0.1]} size={0.11} color={COL.slate}>{n}</Label>
        </group>
      ))}
      {on(4) && <Cap x={-3.3} y={1.35} size={0.11} color={COL.org}>{`z: A ${sg(T_STEP)}, B ${sg(-T_STEP)}, C 0`}</Cap>}
    </group>
  );
}
const rowsGradGen = [
  'gradient: −β · σ(−h) · (∇ log π(chosen) − ∇ log π(rejected))',
  'the weight σ(−h) is large when the pair is ranked wrong, small when right',
  ...W_TABLE.map((r) => `h = ${sg(r.h)}: weight ${f4(r.w)}, loss ${f3(r.loss)}`),
  'so the pairs the model already gets right barely move it',
];
const WB: Bx = { x0: -4.6, y0: -1.0, w: 2.9, h: 2.0, xr: [-5, 5], yr: [0, 1] };
function GradGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Axes b={WB} title="weight σ(−h) against the margin h" xl="h" xt={[-4, 0, 4]} yt={[0, 0.5, 1]} ts={0.085}>
        <Curve b={WB} f={(h) => sig(-h)} color={COL.blu} />
        {W_TABLE.map((r, i) => (on(2 + i) ? <Dot key={r.h} p={[WB.x0 + ((r.h + 5) / 10) * WB.w, WB.y0 + r.w * WB.h]} color={COL.org} r={0.07} /> : null))}
      </Axes>
      {on(7) && <Cap x={-3.2} y={-1.75} size={0.115} color={COL.org}>wrong pairs get the big push</Cap>}
    </group>
  );
}
export const gradDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One step on a three-reply policy', name: '1 one step', title: 'what the gradient moves', tone: 'amber', rows: rowsGrad, Pic: GradPic },
  { k: 'gen', cap: '2 · The general view: the weight on each pair', name: '2 the weight', title: 'which pairs push hardest', tone: 'violet', rows: rowsGradGen, Pic: GradGenPic },
];

export const DataMovie = () => <Story defs={dataDefs} />;
export const HeavyMovie = () => <Story defs={heavyDefs} />;
export const LossMovie = () => <Story defs={lossDefs} />;
export const GradMovie = () => <Story defs={gradDefs} />;
void H_WGT; void H_GW; void H_GL; void sig;
