/**
 * Knowledge distillation, part 1: teacher and student sizes, softmax with a temperature, dark knowledge, the distillation loss, why T squared.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: kdStoryData.ts.
 */
import { Arr, Bar, Cap, COL, Label, Node, PBars, R, Story, useRow, type SceneDef } from './KdKit';
import {
  BW, BYTES, CE_HARD, DEV_GB, DEV_S, DEV_T, E_T1, E_T2, GB, G_RAW, G_SCALED, G_VEC2, H1, H2, H4, H_MAX, KD_A, KD_T, KL2, KL_TERMS, L_KD, L_SOFT, MEM_S, MEM_T, PS1, PS2, PT2, P1, P2, P4,
  P_S, P_T, RATIO_DOG_CAR, STEP_S, STEP_T, S_E1, S_E2, T_SET, VOCAB, W1, W2, W4, Z_S, Z_T, ent2, f2, f3, nt, soft,
} from './kdStoryData';

const d3 = (x: number) => f3(x).replace(/^0\./, '.');
const vv = (a: number[], d = 3) => `(${a.map((x) => (d === 3 ? d3(x) : f2(x, d))).join(', ')})`;
const vn = (a: number[]) => `(${a.map(nt).join(', ')})`;

/* ================= 1. teacher and student ================= */
const rowsSize = [
  `teacher: ${f2(P_T / 1e9, 0)} billion weights; student: ${f2(P_S / 1e9, 0)} billion (a tenth)`,
  `${BYTES} bytes per weight: teacher ${f2(MEM_T / GB, 0)} GB, student ${f2(MEM_S / GB, 0)} GB`,
  `one ${DEV_GB} GB device: student needs ${DEV_S}, teacher needs ${DEV_T}`,
  `a step reads every weight once: bytes / (${f2(BW / 1e12, 0)} TB/s × devices)`,
  `teacher: ${f2(MEM_T / GB, 0)} GB / (${f2(BW / 1e12, 0)} TB/s × ${DEV_T}) = ${f2(STEP_T * 1000, 0)} ms per step`,
  `student: ${f2(MEM_S / GB, 0)} GB / (${f2(BW / 1e12, 0)} TB/s × ${DEV_S}) = ${f2(STEP_S * 1000, 0)} ms per step`,
  `assumed: ${f2(BW / 1e12, 0)} TB/s, ${DEV_GB} GB per device, memory-bound; sizes are examples`,
];
function SizePic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>memory in GB (left pair) and ms per step (right pair)</Cap>
      {on(1) && <Bar x={-4.6} y0={-1.1} w={0.6} h={(MEM_T / GB) * 0.0165} color={COL.vio} text={`${f2(MEM_T / GB, 0)} GB`} name="teacher" size={0.11} />}
      {on(1) && <Bar x={-3.8} y0={-1.1} w={0.6} h={(MEM_S / GB) * 0.0165} color={COL.grn} text={`${f2(MEM_S / GB, 0)} GB`} name="student" size={0.11} />}
      {on(4) && <Bar x={-2.6} y0={-1.1} w={0.6} h={STEP_T * 1000 * 0.06} color={COL.vio} text={`${f2(STEP_T * 1000, 0)} ms`} name="teacher" size={0.11} />}
      {on(5) && <Bar x={-1.8} y0={-1.1} w={0.6} h={STEP_S * 1000 * 0.06} color={COL.grn} text={`${f2(STEP_S * 1000, 0)} ms`} name="student" size={0.11} />}
    </group>
  );
}
const rowsSizeGen = [
  'a small model trained alone on hard labels is usually worse',
  'so we let it learn from the big one instead of only from labels',
  'three signals can carry that knowledge to the student',
  '1  the teacher probabilities for every class (soft targets)',
  '2  the teacher hidden activations inside a layer',
  '3  the teacher own written answers (sequence level)',
];
function SizeGenPic() {
  const { on } = useRow();
  const sig = [['soft targets', COL.blu], ['hidden layers', COL.amb], ['written answers', COL.grn]] as const;
  return (
    <group>
      <Node x={-4.5} y={0.1} w={1.0} h={0.9} label="teacher" color={COL.vio} size={0.13} />
      <Node x={-1.9} y={0.1} w={1.0} h={0.9} label="student" color={COL.grn} size={0.13} />
      {sig.map(([n, c], i) => (on(3 + i) ? (
        <group key={n}>
          <Arr a={[-3.9, 0.7 - i * 0.6]} b={[-2.5, 0.7 - i * 0.6]} color={c} width={2.2} />
          <Label position={[-3.2, 0.9 - i * 0.6, 0.1]} size={0.115} color={c}>{n}</Label>
        </group>
      ) : null))}
      {on(2) && <Cap x={-3.2} y={-1.2} size={0.115} color={COL.slate}>the rest of the lesson works each one by hand</Cap>}
    </group>
  );
}
export const sizeDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Teacher and student: memory and time per step', name: '1 sizes', title: 'the arithmetic of size', tone: 'amber', rows: rowsSize, Pic: SizePic },
  { k: 'gen', cap: '2 · The general view: how knowledge can travel', name: '2 three signals', title: 'what the student can copy', tone: 'violet', rows: rowsSizeGen, Pic: SizeGenPic },
];

/* ================= 2. softmax with a temperature ================= */
const rowsTemp = [
  `logits z = ${vn(Z_T)} for ${VOCAB.join(', ')}`,
  `T=1: e^z = ${vv(E_T1, 2)}, sum ${f2(S_E1, 2)}`,
  `p = e^z / sum = ${vv(P1)}`,
  `T=2: z / 2 = ${vn(Z_T.map((z) => z / 2))}`,
  `e^(z/2) = ${vv(E_T2, 2)}, sum ${f2(S_E2, 2)}`,
  `p = e^(z/2) / sum = ${vv(P2)}: flatter`,
  `T=4 gives ${vv(P4)}: flatter still`,
];
function TempPic() {
  const { on } = useRow();
  const g = [{ p: [1, 0, 0, 0, 0], n: 'hard label', c: COL.slate, at: 0 }, { p: P1, n: 'T = 1', c: COL.red, at: 2 }, { p: P2, n: 'T = 2', c: COL.amb, at: 5 }, { p: P4, n: 'T = 4', c: COL.grn, at: 6 }];
  return (
    <group>
      {g.map((r, i) => (on(r.at) ? <PBars key={r.n} x={-5.0} y0={0.95 - i * 0.78} p={r.p} color={r.c} scale={0.5} size={0.085} title={undefined} names={i === 3 ? VOCAB : undefined} /> : null))}
      {g.map((r, i) => (on(r.at) ? <Label key={r.n + 'l'} position={[-2.0, 1.15 - i * 0.78, 0.1]} size={0.105} color={r.c} anchorX="left">{r.n}</Label> : null))}
    </group>
  );
}
const TG = [0.25, 0.5, 1, 2, 4, 8, 100];
const rowsTempGen = [
  'p_i = e^(z_i / T) / Σ_j e^(z_j / T): divide the logits by T first',
  `largest chance of cat as T grows (5 words, 1/5 = ${nt(0.2)} is flat):`,
  ...TG.slice(0, 4).map((T) => `T = ${T}: ${f3(soft(Z_T, T)[0])}`),
  ...TG.slice(4).map((T) => `T = ${T}: ${f3(soft(Z_T, T)[0])}`),
  'T → 0 gives the hard label; T → ∞ gives all-equal',
];
function TempGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>chance of the top word (cat) at each temperature</Cap>
      {TG.map((T, i) => (on(2 + i) ? <Bar key={T} x={-4.9 + i * 0.5} y0={-1.0} w={0.32} h={soft(Z_T, T)[0] * 2.2} color={COL.blu} text={f2(soft(Z_T, T)[0], 2).replace(/^0/, '')} name={String(T)} size={0.085} /> : null))}
      {on(8) && <R x={-5.1} y={-1.0 + 0.2 * 2.2} w={3.6} h={0.012} color={COL.red} z={0.08} />}
      {on(8) && <Label position={[-1.5, -1.0 + 0.2 * 2.2 + 0.1, 0.1]} size={0.09} color={COL.red} anchorX="left">1/5</Label>}
    </group>
  );
}
export const tempDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Five logits, softened at T = 1, 2 and 4', name: '1 by hand', title: 'a softmax with a temperature', tone: 'amber', rows: rowsTemp, Pic: TempPic },
  { k: 'gen', cap: '2 · The general view: T sets how flat it is', name: '2 the dial', title: 'temperature as a dial', tone: 'violet', rows: rowsTempGen, Pic: TempGenPic },
];

/* ================= 3. dark knowledge ================= */
const rowsDark = [
  'a hard label says: cat 1, and the four others 0, all equally wrong',
  `teacher at T=1, wrong words only: ${vv(WRONG_P(P1))}  (sum ${d3(WRONG_P(P1).reduce((a, b) => a + b, 0))})`,
  `renormalised over the four wrong words: ${vv(W1)}`,
  `dog : car = e^(1.2 − (−1.0)) = ${f2(RATIO_DOG_CAR[0], 1)} to 1 at T=1`,
  `at T=2 it is ${f2(RATIO_DOG_CAR[1], 1)} to 1, at T=4 ${f2(RATIO_DOG_CAR[2], 1)} to 1`,
  `information in the wrong-word ranking: T=1 ${f2(H1, 2)} bits of ${f2(H_MAX, 2)}`,
  `T=2: ${f2(H2, 2)} bits, T=4: ${f2(H4, 2)} bits (all equal would be ${f2(H_MAX, 0)})`,
];
function WRONG_P(p: number[]) { return [1, 2, 3, 4].map((i) => p[i]); }
function DarkPic() {
  const { on } = useRow();
  const names = VOCAB.slice(1);
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>the four wrong words, as shares of the wrong-word chance</Cap>
      {on(2) && <PBars x={-5.0} y0={0.55} p={W1} color={COL.red} scale={0.6} gap={0.7} names={names} size={0.09} />}
      {on(2) && <Label position={[-2.0, 0.85, 0.1]} size={0.105} color={COL.red} anchorX="left">T = 1</Label>}
      {on(4) && <PBars x={-5.0} y0={-0.75} p={W2} color={COL.amb} scale={0.6} gap={0.7} names={names} size={0.09} />}
      {on(4) && <Label position={[-2.0, -0.4, 0.1]} size={0.105} color={COL.amb} anchorX="left">T = 2</Label>}
      {on(6) && <Label position={[-3.0, -1.55, 0.1]} size={0.105} color={COL.slate}>{`a hard label would be four equal bars: ${f2(H_MAX, 0)} bits`}</Label>}
    </group>
  );
}
const rowsDarkGen = [
  `entropy of the whole teacher answer, in bits (5 words: at most ${f2(Math.log2(5), 2)})`,
  `hard label: ${f2(ent2([1, 0, 0, 0, 0]), 2)} bits left to learn from (just "cat")`,
  `teacher at T=1: ${f2(ent2(P1), 2)} bits;  T=2: ${f2(ent2(P2), 2)};  T=4: ${f2(ent2(P4), 2)}`,
  'the extra bits: kitten is closer than dog, dog than car',
  'a student sees that on every row, not only on rows of that word',
  'this is dark knowledge: the teacher view of wrong answers',
];
function DarkGenPic() {
  const { on } = useRow();
  const it = [{ n: 'hard', v: 0, c: COL.slate }, { n: 'T=1', v: ent2(P1), c: COL.red }, { n: 'T=2', v: ent2(P2), c: COL.amb }, { n: 'T=4', v: ent2(P4), c: COL.grn }];
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>bits of information in one teacher answer</Cap>
      {it.map((r, i) => (on(i === 0 ? 1 : 2) ? <Bar key={r.n} x={-4.5 + i * 0.85} y0={-1.0} w={0.5} h={r.v * 0.95} color={r.c} text={f2(r.v, 2)} name={r.n} size={0.105} /> : null))}
    </group>
  );
}
export const darkDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · What the wrong words say', name: '1 wrong words', title: 'dark knowledge, by hand', tone: 'amber', rows: rowsDark, Pic: DarkPic },
  { k: 'gen', cap: '2 · The general view: bits in a soft answer', name: '2 bits', title: 'why soft answers teach more', tone: 'violet', rows: rowsDarkGen, Pic: DarkGenPic },
];

/* ================= 4. the loss on one example ================= */
const rowsLoss = [
  `student logits ${vn(Z_S)} (made up); the true word is cat`,
  `student p at T=1: ${vv(PS1)}`,
  `hard term: CE = −ln p(cat) = −ln ${d3(PS1[0])} = ${f3(CE_HARD)}`,
  `T=${KD_T}: teacher ${vv(PT2)}`,
  `T=${KD_T}: student ${vv(PS2)}`,
  `KL = Σ p_t · ln(p_t / p_s) = ${f3(KL2)}`,
  `soft term = T² × KL = ${KD_T * KD_T} × ${f3(KL2)} = ${f3(L_SOFT)}`,
  `loss = ${nt(KD_A)} × ${f3(CE_HARD)} + ${nt(1 - KD_A)} × ${f3(L_SOFT)} = ${f3(L_KD)}`,
];
function LossPic() {
  const { on } = useRow();
  return (
    <group>
      {on(3) && <PBars x={-5.0} y0={0.7} p={PT2} color={COL.vio} scale={0.8} names={VOCAB} size={0.085} />}
      {on(3) && <Label position={[-2.1, 1.1, 0.1]} size={0.105} color={COL.vio} anchorX="left">teacher T=2</Label>}
      {on(4) && <PBars x={-5.0} y0={-0.65} p={PS2} color={COL.grn} scale={0.8} names={VOCAB} size={0.085} />}
      {on(4) && <Label position={[-2.1, -0.25, 0.1]} size={0.105} color={COL.grn} anchorX="left">student T=2</Label>}
      {on(7) && <Cap x={-3.2} y={-1.7} size={0.115} color={COL.red}>{`total loss ${f3(L_KD)}`}</Cap>}
    </group>
  );
}
const rowsLossGen = [
  'L = α · CE(y, p_s) + (1 − α) · T² · KL(p_t^T ‖ p_s^T)',
  `KL is a sum over words; the terms for this example, p_t ln(p_t/p_s):`,
  ...KL_TERMS.map((k, i) => `${VOCAB[i]}: ${f3(k)}`),
  `sum ${f3(KL2)}: only where the student disagrees does it cost`,
];
function LossGenPic() {
  const { on } = useRow();
  const s = 4;
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>each word's share of the KL (can be below zero)</Cap>
      <R x={-5.0} y={-0.006} w={3.2} h={0.012} color="#94a3b8" z={0.05} />
      {KL_TERMS.map((k, i) => (on(2 + i) && k < 0 ? <Label key={'n' + i} position={[-4.7 + i * 0.78, 0.15, 0.1]} size={0.085} color={COL.slate}>{VOCAB[i]}</Label> : null))}
      {KL_TERMS.map((k, i) => (on(2 + i) ? <Bar key={i} x={-4.7 + i * 0.78} y0={k >= 0 ? 0 : k * s} w={0.4} h={Math.abs(k) * s} color={k >= 0 ? COL.org : COL.blu} text={f3(k)} name={k >= 0 ? VOCAB[i] : undefined} size={0.085} /> : null))}
    </group>
  );
}
export const lossDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One example: hard term, soft term, total', name: '1 one loss', title: 'the distillation loss, by hand', tone: 'amber', rows: rowsLoss, Pic: LossPic },
  { k: 'gen', cap: '2 · The general view: KL as a sum over words', name: '2 the sum', title: 'where the cost sits', tone: 'violet', rows: rowsLossGen, Pic: LossGenPic },
];

/* ================= 5. why T squared ================= */
const rowsSq = [
  'the KL gradient on student logit i is (p_s,i − p_t,i) / T, both at T',
  `T=2: p_s − p_t = ${vv(PS2.map((p, i) => p - PT2[i]))}`,
  `divide by T: ${vv(G_VEC2)}`,
  `size of that vector at T=2: ${f3(G_RAW[1])}`,
  ...T_SET.map((T, i) => `T=${T}: size ${f3(G_RAW[i])}; × T² = ${f3(G_SCALED[i])}`),
  'the hard term is not scaled, so T² keeps the two comparable',
];
const SQ_AT = [0, 1, 2, 3, 4, 5, 6, 7];
function SqPic() {
  const { on } = useRow();
  const mx = Math.max(...G_SCALED);
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>gradient size: plain KL (blue) and × T² (orange)</Cap>
      {T_SET.map((T, i) => (on(4 + i) ? (
        <group key={T}>
          <Bar x={-4.9 + i * 1.05} y0={-1.0} w={0.3} h={(G_RAW[i] / mx) * 2.0} color={COL.blu} text={f3(G_RAW[i])} name="" size={0.064} />
          <Bar x={-4.4 + i * 1.05} y0={-1.0} w={0.3} h={(G_SCALED[i] / mx) * 2.0} color={COL.org} text={f3(G_SCALED[i])} name="" size={0.075} />
          <Label position={[-4.65 + i * 1.05, -1.18, 0.1]} size={0.1} color={COL.slate}>{`T=${T}`}</Label>
        </group>
      ) : null))}
    </group>
  );
}
const rowsSqGen = [
  'at large T each p moves by about (z_i − v_i) / (K T), K classes',
  'the gradient is that over T again: it scales like 1 / T²',
  'so without T² a high temperature mutes the soft term',
  `from the numbers above: T=1 to T=8, plain size ×${f2(G_RAW[3] / G_RAW[0], 3)}`,
  `with T²: ×${f2(G_SCALED[3] / G_SCALED[0], 2)}: far less change, not exactly flat`,
  'it keeps α and T from fighting each other when you tune them',
];
function SqGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.6} size={0.12} color={COL.slate}>the same loss weighting at every temperature</Cap>
      {on(2) && <Node x={-4.0} y={0.5} w={1.6} h={0.5} label="without T²" color={COL.blu} size={0.115} />}
      {on(2) && <Label position={[-2.8, 0.5, 0.1]} size={0.1} color={COL.blu} anchorX="left">soft term fades as T grows</Label>}
      {on(4) && <Node x={-4.0} y={-0.4} w={1.6} h={0.5} label="with T²" color={COL.org} size={0.115} />}
      {on(4) && <Label position={[-2.8, -0.4, 0.1]} size={0.1} color={COL.org} anchorX="left">soft term stays level</Label>}
      {on(3) && <Label position={[-4.9, 0.0, 0.1]} size={0.1} color={COL.blu} anchorX="left">{`T = 1 to 8: size ×${f2(G_RAW[3] / G_RAW[0], 3)}`}</Label>}
      {on(4) && <Label position={[-4.9, -0.9, 0.1]} size={0.1} color={COL.org} anchorX="left">{`T = 1 to 8 with T²: ×${f2(G_SCALED[3] / G_SCALED[0], 2)}`}</Label>}
    </group>
  );
}
export const sqDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The gradient at T = 1, 2, 4, 8, by hand', name: '1 gradients', title: 'why the soft term gets T²', tone: 'amber', rows: rowsSq, Pic: SqPic },
  { k: 'gen', cap: '2 · The general view: the 1 / T² rule', name: '2 the rule', title: 'what T² is for', tone: 'violet', rows: rowsSqGen, Pic: SqGenPic },
];

export const SizeMovie = () => <Story defs={sizeDefs} />;
export const TempMovie = () => <Story defs={tempDefs} />;
export const DarkMovie = () => <Story defs={darkDefs} />;
export const LossMovie = () => <Story defs={lossDefs} />;
export const SqMovie = () => <Story defs={sqDefs} />;
void SQ_AT; void W2; void W4;
