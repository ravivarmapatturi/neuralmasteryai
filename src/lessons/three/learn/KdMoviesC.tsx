/**
 * Knowledge distillation, part 3: matching a hidden layer, sequence-level distillation, forward and reverse KL with on- and off-policy data, what it costs.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: kdStoryData.ts.
 */
import { Arr, Bar, Cap, COL, Label, Node, PBars, R, Story, useRow, type SceneDef } from './KdKit';
import {
  BATCH, BW, C_BREAK, C_GEN, C_GEN_H, C_PROMPTS, C_SAVE, C_SERVE, C_SERVE_S, C_SERVE_T, C_TOKENS, DEV_GB, DEV_S, DEV_T, HH, HH1, HS, HS1, HT, H_GH, H_GS, H_LR, H_MSE, H_MSE1, H_RES, LAYERS_S, LAYERS_T, LAYER_MAP,
  MAIN, MEM_S, MEM_T, M_C, M_D, M_FWD_C, M_FWD_D, M_REV_C, M_REV_D, M_T, OP_L, OP_Q, OP_STAY, PROJ, Q_CE_SEQ, Q_KL_FULL, Q_KEEP_N, Q_KEEP_OK, Q_MEAN, Q_NLL, Q_P, Q_S, Q_T, Q_TOK, Q_WORDS, TOK_S, TOK_T, f2, f3, nt, pc, ci, GB,
} from './kdStoryData';

const vn = (a: number[], d = 2) => `(${a.map((x) => f2(x, d).replace(/0+$/, '').replace(/\.$/, '')).join(', ')})`;
const vf = (a: number[]) => `(${a.map((x) => f2(x, 2)).join(', ')})`;

/* ================= 9. a hidden layer ================= */
const rowsHid = [
  `student hidden h_s = ${vn(HS)}; teacher hidden h_t = ${vn(HT)}`,
  `P (3 × 2) lifts h_s to the teacher size; P = ${PROJ.map((r) => vn(r)).join(' ')}`,
  `P h_s = ${vn(HH)}`,
  `difference to h_t: ${vn(H_RES)}`,
  `MSE = (${H_RES.map((r) => f2(r * r, 2)).join(' + ')}) / 3 = ${f3(H_MSE)}`,
  `gradient on h_s = Pᵀ · (2/3) · diff = ${vn(H_GS, 3)}`,
  `step ${H_LR}: h_s becomes ${vn(HS1, 3)}; P h_s = ${vn(HH1, 3)}`,
  `MSE falls from ${f3(H_MSE)} to ${f3(H_MSE1)}`,
];
function HidPic() {
  const { on } = useRow();
  const bars = (x: number, base: number, s: number, v: number[], c: string, n: string, at: number) => on(at) && (
    <group>
      <R x={x - 0.1} y={base - 0.006} w={v.length * 0.5 + 0.05} h={0.012} color="#94a3b8" z={0.05} />
      {v.map((q, i) => <R key={i} x={x + 0.05 + i * 0.5} y={q >= 0 ? base : base + q * s} w={0.3} h={Math.max(Math.abs(q) * s, 0.012)} color={c} opacity={0.85} z={0.06} />)}
      {v.map((q, i) => <Label key={'l' + i} position={[x + 0.2 + i * 0.5, q >= 0 ? base + q * s + 0.12 : base + q * s - 0.12, 0.1]} size={0.085} color={COL.ink}>{f2(q, 2)}</Label>)}
      <Label position={[x + (v.length * 0.5) / 2 - 0.05, base + 0.95, 0.1]} size={0.105} color={c}>{n}</Label>
    </group>
  );
  return (
    <group>
      {bars(-5.0, 0.5, 0.6, HT, COL.vio, 'teacher h_t', 0)}
      {bars(-3.2, 0.5, 0.6, HH, COL.amb, 'P h_s before', 2)}
      {bars(-5.0, -1.3, 0.4, HH1, COL.grn, 'P h_s after a step', 6)}
      {on(4) && <Cap x={-2.6} y={-0.9} size={0.115} color={COL.red}>{`MSE ${f3(H_MSE)}${on(7) ? ` → ${f3(H_MSE1)}` : ''}`}</Cap>}
    </group>
  );
}
const rowsHidGen = [
  `a ${LAYERS_T}-layer teacher and a ${LAYERS_S}-layer student: which layers pair up?`,
  `one habit: student layer j matches teacher layer ${LAYERS_T / LAYERS_S}·j`,
  `student layers 1..${LAYERS_S} ↔ teacher layers ${LAYER_MAP.join(', ')}`,
  `loss = hard term + β · MSE(P h_student, h_teacher); P is learned too`,
  `seeded: hard + hidden ${f3(MAIN.feat.nll)}, hard alone ${f3(MAIN.hard.nll)}`,
  `with soft targets too: ${f3(MAIN.both.nll)} against ${f3(MAIN.kd.nll)} without the hidden term`,
];
function HidGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>teacher layers (top) and the student layers that copy them</Cap>
      {Array.from({ length: LAYERS_T }, (_, i) => <R key={i} x={-5.0 + i * 0.1} y={0.7} w={0.075} h={0.3} color={LAYER_MAP.includes(i + 1) ? COL.vio : '#cbd5e1'} z={0.06} />)}
      {on(2) && Array.from({ length: LAYERS_S }, (_, j) => (
        <group key={j}>
          <R x={-5.0 + (LAYER_MAP[j] - 1) * 0.1} y={-0.3 + 0.0} w={0.075} h={0.3} color={COL.grn} z={0.06} />
          <Arr a={[-4.96 + (LAYER_MAP[j] - 1) * 0.1, 0.65]} b={[-4.96 + (LAYER_MAP[j] - 1) * 0.1, 0.03]} color={COL.grn} width={1} />
        </group>
      ))}
      {on(2) && <Label position={[-3.4, -0.65, 0.1]} size={0.1} color={COL.grn}>student: 8 layers compared with 8 of the teacher's 32</Label>}
    </group>
  );
}
export const hidDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One hidden layer: project, compare, take a step', name: '1 one layer', title: 'matching a hidden layer, by hand', tone: 'amber', rows: rowsHid, Pic: HidPic },
  { k: 'gen', cap: '2 · The general view: which layers to match', name: '2 layers', title: 'hidden-state distillation', tone: 'violet', rows: rowsHidGen, Pic: HidGenPic },
];

/* ================= 10. sequence level ================= */
const rowsSeq = [
  `teacher wrote: "${Q_TOK.join(' ')}"; the student is trained to write it`,
  `student chance of each next word: ${Q_P.map((p) => nt(p)).join(', ')} (made up)`,
  `loss per word = −ln p: ${Q_P.map((_, i) => `${f3(Q_NLL[i])}`).join(', ')}`,
  `mean over the ${Q_TOK.length} words = ${f3(Q_MEAN)}: ordinary next-word training`,
  `at the last word the teacher had ${Q_WORDS.map((w, i) => `${w} ${nt(Q_T[i])}`).join(', ')}`,
  `written answer keeps only "${Q_WORDS[0]}": −ln ${nt(Q_S[0])} = ${f3(Q_CE_SEQ)}`,
  `full chances would give KL = ${f3(Q_KL_FULL)}, using all three words`,
  `the price: only text out of the teacher, no access to its chances`,
];
function SeqPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>the last word: teacher chances (violet), student (green)</Cap>
      {on(4) && <PBars x={-4.6} y0={0.55} p={Q_T} color={COL.vio} scale={0.9} gap={0.8} names={Q_WORDS} size={0.1} digits={2} />}
      {on(4) && <PBars x={-4.6} y0={-0.95} p={Q_S} color={COL.grn} scale={0.9} gap={0.8} names={Q_WORDS} size={0.1} digits={2} />}
      {on(5) && <Cap x={-3.3} y={-1.55} size={0.11} color={COL.red}>a written answer keeps only the word it picked</Cap>}
    </group>
  );
}
const rowsSeqGen = [
  'sequence level: the student trains on teacher text',
  'works with only the text (no logits, other vocabulary)',
  `a filter keeps the good ones: ${ci(Q_KEEP_OK)} of ${ci(Q_KEEP_N)} passed (made up)`,
  `so ${pc(Q_KEEP_OK / Q_KEEP_N)} of the teacher's text becomes training rows`,
  'the loss is the usual next-word loss: the earlier masking idea applies',
  'every wrong or odd answer that passes the filter is copied faithfully',
];
function SeqGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Node x={-4.4} y={0.5} w={1.0} h={0.45} label="teacher" color={COL.vio} size={0.12} />
      {on(1) && <Arr a={[-3.85, 0.5]} b={[-3.25, 0.5]} color={COL.vio} />}
      {on(1) && <Node x={-2.7} y={0.5} w={0.9} h={0.45} label="text" color={COL.slate} size={0.12} />}
      {on(2) && <Arr a={[-2.2, 0.5]} b={[-1.7, 0.5]} color={COL.org} />}
      {on(2) && <Node x={-1.3} y={0.5} w={0.7} h={0.45} label="filter" color={COL.org} size={0.11} />}
      {on(4) && <Arr a={[-1.3, 0.2]} b={[-1.3, -0.5]} color={COL.grn} />}
      {on(4) && <Node x={-1.3} y={-0.8} w={0.9} h={0.45} label="student" color={COL.grn} size={0.12} />}
      {on(3) && <Cap x={-3.3} y={-0.2} size={0.115} color={COL.org}>{`${pc(Q_KEEP_OK / Q_KEEP_N)} kept`}</Cap>}
    </group>
  );
}
export const seqDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A four-word answer: what the written text keeps', name: '1 four words', title: 'sequence-level distillation', tone: 'amber', rows: rowsSeq, Pic: SeqPic },
  { k: 'gen', cap: '2 · The general view: text in, filter, student', name: '2 the pipeline', title: 'the written-answer pipeline', tone: 'violet', rows: rowsSeqGen, Pic: SeqGenPic },
];

/* ================= 11. forward and reverse KL, on and off policy ================= */
const rowsFr = [
  `teacher over 4 words: ${vf(M_T)} (two good words)`,
  `student C picks one: ${vf(M_C)}`,
  `student D spreads: ${vf(M_D)}`,
  `forward KL(teacher ‖ C) = Σ t ln(t/c) = ${f3(M_FWD_C)}`,
  `forward KL(teacher ‖ D) = ${f3(M_FWD_D)}: forward prefers the spread`,
  `reverse KL(C ‖ teacher) = Σ c ln(c/t) = ${f3(M_REV_C)}`,
  `reverse KL(D ‖ teacher) = ${f3(M_REV_D)}: reverse prefers picking one`,
  'forward covers every teacher mode; reverse accepts missing one',
];
function FrPic() {
  const { on } = useRow();
  const mx = Math.max(M_FWD_C, M_FWD_D, M_REV_C, M_REV_D);
  const it = [{ n: 'fwd C', v: M_FWD_C, c: COL.red, at: 2 }, { n: 'fwd D', v: M_FWD_D, c: COL.red, at: 3 }, { n: 'rev C', v: M_REV_C, c: COL.blu, at: 4 }, { n: 'rev D', v: M_REV_D, c: COL.blu, at: 5 }];
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>lower is better: the two directions disagree</Cap>
      {it.map((r, i) => (on(r.at) ? <Bar key={r.n} x={-4.7 + i * 0.8 + (i > 1 ? 0.3 : 0)} y0={-1.0} w={0.5} h={(r.v / mx) * 2.3} color={r.c} text={f3(r.v)} name={r.n} size={0.1} /> : null))}
    </group>
  );
}
const rowsOp = [
  'off-policy: train on text the teacher wrote (a fixed set)',
  'on-policy: the student writes, the teacher scores each word',
  `assume each student word is on the teacher's path: chance ${OP_Q}`,
  ...OP_L.map((L, i) => `${L} words: ${OP_Q}^${L} = ${f3(OP_STAY[i])} that every word stays on-path`),
  'off-policy rows never show the student its own slips',
  'on-policy rows do, at the price of running the student while training',
];
function OpPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>chance a whole answer stays on the teacher's path</Cap>
      {OP_L.map((L, i) => (on(3 + i) ? <Bar key={L} x={-4.5 + i * 0.85} y0={-1.0} w={0.5} h={OP_STAY[i] * 2.4} color={COL.org} text={f2(OP_STAY[i], 2)} name={`${L} words`} size={0.1} /> : null))}
    </group>
  );
}
export const frDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A teacher with two good words: forward and reverse KL', name: '1 two directions', title: 'which way to measure the gap', tone: 'amber', rows: rowsFr, Pic: FrPic },
  { k: 'gen', cap: '2 · The general view: off-policy and on-policy rows', name: '2 on and off', title: 'whose text the student trains on', tone: 'violet', rows: rowsOp, Pic: OpPic },
];

/* ================= 12. what it costs ================= */
const rowsCost = [
  `make data: ${ci(C_PROMPTS)} prompts × ${C_TOKENS} tokens = ${ci(C_GEN)} teacher tokens`,
  `teacher: ${f2(MEM_T / GB, 0)} GB / (${f2(BW / 1e12, 0)} TB/s × ${DEV_T}) = ${f2((MEM_T / (BW * DEV_T)) * 1000, 0)} ms per step`,
  `${BATCH} sequences share a step: ${f2(TOK_T * 1000, 2)} device-ms per token`,
  `data cost: ${ci(C_GEN)} × ${f2(TOK_T * 1000, 2)} ms = ${f2(C_GEN_H, 1)} device-hours`,
  `student: ${f2(MEM_S / GB, 0)} GB on ${DEV_S} device: ${f2(TOK_S * 1000, 3)} device-ms per token`,
  `serving ${f2(C_SERVE / 1e9, 0)} billion tokens: teacher ${f2(C_SERVE_T, 0)} h, student ${f2(C_SERVE_S, 0)} h`,
  `saved ${f2(C_SAVE, 0)} device-hours; the data pays back after ${ci(C_BREAK)} tokens`,
  `assumed: ${DEV_GB} GB devices, batch ${BATCH}, memory-bound; no training cost`,
];
function CostPic() {
  const { on } = useRow();
  const s = 2.3 / C_SERVE_T;
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>device-hours to serve a billion tokens, and to make the data</Cap>
      {on(3) && <Bar x={-4.6} y0={-1.0} w={0.6} h={Math.max(C_GEN_H * s, 0.02)} color={COL.amb} text={f2(C_GEN_H, 0)} name="data" size={0.11} />}
      {on(5) && <Bar x={-3.5} y0={-1.0} w={0.6} h={C_SERVE_T * s} color={COL.vio} text={f2(C_SERVE_T, 0)} name="teacher" size={0.11} />}
      {on(5) && <Bar x={-2.4} y0={-1.0} w={0.6} h={C_SERVE_S * s} color={COL.grn} text={f2(C_SERVE_S, 0)} name="student" size={0.11} />}
    </group>
  );
}
const rowsCostGen = [
  'savings come from serving: the data and training cost is paid once',
  'the saving per token is fixed, so break-even is a count',
  `here ${ci(C_BREAK)} tokens; at a billion a day that is ${f2((C_BREAK / C_SERVE) * 1440, 0)} minutes`,
  'memory is the cliff: 140 GB did not fit one device, 14 GB does',
  'quality is the other side: measure the student, not the savings alone',
  'distillation shrinks layers; quantisation shrinks bits; both stack',
];
function CostGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.6} size={0.12} color={COL.slate}>teacher against student, per token</Cap>
      {on(0) && <Node x={-4.0} y={0.6} w={1.5} h={0.45} label={`${f2(TOK_T * 1000, 2)} ms`} color={COL.vio} size={0.12} />}
      {on(0) && <Label position={[-3.0, 0.6, 0.1]} size={0.1} color={COL.vio} anchorX="left">teacher, device-ms</Label>}
      {on(0) && <Node x={-4.0} y={-0.15} w={1.5} h={0.45} label={`${f2(TOK_S * 1000, 3)} ms`} color={COL.grn} size={0.12} />}
      {on(0) && <Label position={[-3.0, -0.15, 0.1]} size={0.1} color={COL.grn} anchorX="left">student, device-ms</Label>}
      {on(2) && <Cap x={-3.2} y={-1.0} size={0.115} color={COL.org}>{`${f2(TOK_T / TOK_S, 0)} times fewer device-seconds`}</Cap>}
    </group>
  );
}
export const costDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Make the data once, serve for a long time', name: '1 the bill', title: 'what distillation costs and saves', tone: 'amber', rows: rowsCost, Pic: CostPic },
  { k: 'gen', cap: '2 · The general view: break-even and the limits', name: '2 break-even', title: 'when it pays', tone: 'violet', rows: rowsCostGen, Pic: CostGenPic },
];

export const HidMovie = () => <Story defs={hidDefs} />;
export const SeqMovie = () => <Story defs={seqDefs} />;
export const FrMovie = () => <Story defs={frDefs} />;
export const CostMovie = () => <Story defs={costDefs} />;
void H_GH; void HH;
