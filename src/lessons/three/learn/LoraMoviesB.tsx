/**
 * LoRA and PEFT, part 2: scale and merge, the seeded fine-tuning run (loss), forgetting, the choice of rank.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: loraStoryData.ts.
 */
import { Arr, Bar, SBar, Cap, COL, Label, Lines, Node, R, Story, Tbl, tt, useRow, type Bx, type SceneDef } from './LoraKit';
import {
  EX, G0, G_A0, G_S, G_W, G_WX, G_X, LOG_STEPS, L_QV, MAIN, M_ADAPT, M_ALPHA, M_BA, M_COL, M_DW, M_NAME, M_OUT, M_WP, ADAPT_MB, SEEDS, STEPS, N_TR, N_TE, NOISE, ci, f2, f3, nt, sqe, sqeA,
} from './loraStoryData';

const v = (a: number[]) => `(${a.map(nt).join(', ')})`;
const sumStr = (row: number[]) => row.map((w, k) => w * G_X[k]).map((t, k) => (k === 0 ? nt(t) : t < 0 ? `− ${nt(-t)}` : `+ ${nt(t)}`)).join(' ');
const mat = (m: number[][]) => `(${m.map((r) => v(r)).join(', ')})`;

/* ================= 5. scale and merge ================= */
const rowsMerge = [
  `after step 1: B = ${v(G0.B1)}ᵀ, A = ${v(G_A0)}, s = α/r = ${G_S}`,
  `BA = ${mat(M_BA)}`,
  `ΔW = s·BA = ${mat(M_DW)}`,
  `W' = W + ΔW = ${mat(M_WP)}`,
  `bypass: Wx + s·B(Ax) = ${v(G_WX)} + ${v(G0.B1.map((b) => G_S * b * G0.ax))} = ${v(G0.B1.map((b, i) => G_WX[i] + G_S * b * G0.ax))}`,
  `merged: W'x = (${sumStr(M_WP[0])}, ${sumStr(M_WP[1])}) = ${v(M_OUT)}`,
  'same answer, so the adapter can be folded into W at no cost',
];
function MergePic() {
  const { on } = useRow();
  return (
    <group>
      <Node x={-4.6} y={0.25} w={0.6} h={0.38} label="x" color={COL.slate} size={0.13} />
      <Node x={-3.1} y={1.0} w={1.1} h={0.38} label="W (frozen)" color={COL.blu} size={0.105} />
      {on(1) && <Node x={-3.75} y={-0.7} w={0.8} h={0.38} label="A (1×3)" color={COL.vio} size={0.105} />}
      {on(1) && <Node x={-2.45} y={-0.7} w={0.8} h={0.38} label="B (2×1)" color={COL.org} size={0.105} />}
      <Node x={-1.9} y={0.25} w={0.55} h={0.38} label="h" color={COL.grn} size={0.13} />
      <Arr a={[-4.3, 0.38]} b={[-3.68, 0.95]} color={COL.slate} />
      <Arr a={[-2.55, 0.95]} b={[-2.05, 0.4]} color={COL.blu} />
      {on(1) && <Arr a={[-4.45, 0.05]} b={[-3.95, -0.55]} color={COL.slate} />}
      {on(1) && <Arr a={[-3.35, -0.7]} b={[-2.85, -0.7]} color={COL.vio} />}
      {on(1) && <Arr a={[-2.2, -0.55]} b={[-1.95, 0.05]} color={COL.org} />}
      {on(1) && <Label position={[-3.1, -1.2, 0.1]} size={0.115} color={COL.org}>{`× s = ${G_S}`}</Label>}
      {on(4) && <Label position={[-1.55, 0.25, 0.1]} size={0.105} color={COL.grn} anchorX="left">{v(G0.B1.map((b, i) => G_WX[i] + G_S * b * G0.ax))}</Label>}
      {on(5) && <Cap x={-3.2} y={1.5} size={0.115} color={COL.grn}>{`merged W' alone gives ${v(M_OUT)}`}</Cap>}
    </group>
  );
}
const rowsMergeGen = [
  ...M_ALPHA.map(([r, a]) => `r = ${r}, α = ${a} (α = 2r): s = α/r = ${a / r}`),
  `an adapter of ${ci(L_QV)} values in 16 bit is ${f2(ADAPT_MB(L_QV), 1)} MB`,
  `${M_ADAPT} adapters = ${f2(ADAPT_MB(L_QV) * M_ADAPT, 1)} MB on top of one shared base`,
  'merge for one task; keep apart to swap adapters per request',
];
function MergeGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.6} top={1.3} cw={[0.8, 0.8, 1.6]} ch={0.36} size={0.12} head={['rank r', 'α', 's = α / r']} rows={M_ALPHA.map(([r, a]) => [String(r), String(a), String(a / r)])} show={(i) => on(i)} fill={() => '#f8fafc'} />
      {on(3) && <Cap x={-3.4} y={-0.15} size={0.115} color={COL.org}>the base W is loaded once</Cap>}
      {on(4) && [0, 1, 2].map((i) => <Node key={i} x={-4.4 + i * 1.1} y={-0.8} w={1.0} h={0.36} label={['adapter 1', 'adapter 2', 'adapter 3'][i]} color={[COL.blu, COL.grn, COL.vio][i]} size={0.1} />)}
      {on(5) && <Cap x={-3.4} y={-1.4} size={0.11} color={COL.slate}>a request picks one adapter</Cap>}
    </group>
  );
}
export const mergeDefs: SceneDef[] = [
  { k: 'hand', cap: "1 · The step-1 result, merged into W", name: '1 merge', title: 'folding B and A into W', tone: 'amber', rows: rowsMerge, Pic: MergePic },
  { k: 'gen', cap: '2 · The general view: the scale, and many adapters', name: '2 scale and swap', title: 'α / r and one shared base', tone: 'violet', rows: rowsMergeGen, Pic: MergeGenPic },
];

/* ================= 6. the seeded fine-tuning run ================= */
const rowsRun = [
  `a seeded 32×16 net is the pretrained model; task B shifts W1 by a rank-2 change`,
  `${N_TR} training rows (noise ${NOISE}), ${N_TE} test rows, MSE loss`,
  ...EX.rows.map((r, i) => `test row ${r + 1}: target ${f3(EX.yB[i])}, frozen says ${f3(EX.frozen[i])}, error² ${f3(sqe[i])}`),
  `mean of these four = ${f3(sqe.reduce((a, b) => a + b, 0) / 4)}; the loss is this mean over all ${N_TE} rows`,
  `over all rows and ${SEEDS} seeded worlds the frozen model scores ${f3(MAIN.frozen.teB[0])}`,
];
function RunPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>four test rows: target (blue), frozen model (grey)</Cap>
      {EX.rows.map((r, i) => (on(2 + i) ? (
        <group key={r}>
          <SBar x={-4.7 + i * 0.85} y0={-0.1} w={0.26} v={EX.yB[i]} scale={0.42} color={COL.blu} text={f2(EX.yB[i], 2)} size={0.085} />
          <SBar x={-4.35 + i * 0.85} y0={-0.1} w={0.26} v={EX.frozen[i]} scale={0.42} color="#94a3b8" text={f2(EX.frozen[i], 2)} size={0.085} />
          <Cap x={-4.45 + i * 0.85} y={-1.3} size={0.1} color={COL.slate}>{`row ${r + 1}`}</Cap>
        </group>
      ) : null))}
      {on(6) && <Cap x={-3.3} y={-1.65} size={0.115} color={COL.org}>{`all rows, all worlds: ${f3(MAIN.frozen.teB[0])}`}</Cap>}
    </group>
  );
}
const KEYS6 = ['frozen', 'head', 'full', 'r2', 'r8'] as const;
const rowsRunGen = [
  `${STEPS} Adam steps, lr 0.01, full batch; LoRA scale s = 2, mean of ${SEEDS} worlds`,
  `step 0: every LoRA run equals the frozen model, ${f3(MAIN.r2.teB[0])}`,
  `test loss on B at the end: full ${f3(MAIN.full.finB)}, head only ${f3(MAIN.head.finB)}`,
  `LoRA: r=1 ${f3(MAIN.r1.finB)}, r=2 ${f3(MAIN.r2.finB)}, r=4 ${f3(MAIN.r4.finB)}, r=8 ${f3(MAIN.r8.finB)}`,
  `training loss: full ${f3(MAIN.full.finTr)}, r=2 ${f3(MAIN.r2.finTr)}: full memorised`,
  `spread over worlds is about ±${f2(MAIN.r2.finBsd, 2)}: read the trend, not the third digit`,
];
function RunGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.6);
  const b: Bx = { x0: -4.9, y0: -0.75, w: 3.2, h: 2.0, xr: [0, STEPS], yr: [0, 0.45] };
  return (
    <group>
      <Lines b={b} title="test loss on task B" xl="step" xt={[0, 100, 200, 300]} yt={[0, 0.2, 0.4]} p={p} series={KEYS6.map((k) => ({ xy: LOG_STEPS.map((s, j) => [s, Math.min(MAIN[k].teB[j], 0.45)] as [number, number]), color: M_COL[k] }))} />
      {KEYS6.map((k, i) => (
        <group key={k}>
          <R x={-4.95 + (i % 3) * 1.15} y={-1.5 - Math.floor(i / 3) * 0.28 - 0.05} w={0.22} h={0.1} color={M_COL[k]} z={0.05} />
          <Label position={[-4.7 + (i % 3) * 1.15, -1.5 - Math.floor(i / 3) * 0.28, 0.1]} size={0.095} color={COL.ink} anchorX="left">{M_NAME[k]}</Label>
        </group>
      ))}
    </group>
  );
}
export const runDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The loss, on four test rows', name: '1 the loss', title: 'what the loss number is', tone: 'amber', rows: rowsRun, Pic: RunPic },
  { k: 'gen', cap: '2 · The general view: five methods, ten seeded worlds', name: '2 five methods', title: 'the fine-tuning run', tone: 'violet', rows: rowsRunGen, Pic: RunGenPic },
];

/* ================= 7. forgetting ================= */
const sumA = sqeA.reduce((a, b) => a + b, 0) / 4;
const rowsFg = [
  'task A is what the pretrained net already does: its loss on A is 0',
  ...EX.rows.map((r, i) => `row ${r + 1}: A target ${f3(EX.yA[i])}, after full fine-tune ${f3(EX.full[i])}, error² ${f3(sqeA[i])}`),
  `mean of these four = ${f3(sumA)}: the full fine-tune left task A`,
  `same rows on task B: error² ${f3(EX.rows.reduce((s, _, i) => s + (EX.full[i] - EX.yB[i]) ** 2, 0) / 4)} (frozen: ${f3(sqe.reduce((a, b) => a + b, 0) / 4)})`,
];
function FgPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>per row: task A target, tuned model, task B target</Cap>
      {EX.rows.map((r, i) => (on(1 + i) ? (
        <group key={r}>
          <SBar x={-4.55 + i * 0.85} y0={0.0} w={0.2} v={EX.yA[i]} scale={0.42} color={COL.amb} text="" />
          <SBar x={-4.31 + i * 0.85} y0={0.0} w={0.2} v={EX.full[i]} scale={0.42} color={COL.red} text="" />
          <SBar x={-4.07 + i * 0.85} y0={0.0} w={0.2} v={EX.yB[i]} scale={0.42} color={COL.blu} text="" />
          <Cap x={-4.31 + i * 0.85} y={-1.2} size={0.1} color={COL.slate}>{`row ${r + 1}`}</Cap>
        </group>
      ) : null))}
      {on(5) && <Cap x={-3.2} y={-1.6} size={0.115} color={COL.red}>the tuned model sits between A and B</Cap>}
      <Label position={[-4.95, 1.3, 0.1]} size={0.095} color={COL.amb} anchorX="left">A target</Label>
      <Label position={[-4.0, 1.3, 0.1]} size={0.095} color={COL.red} anchorX="left">tuned</Label>
      <Label position={[-3.3, 1.3, 0.1]} size={0.095} color={COL.blu} anchorX="left">B target</Label>
    </group>
  );
}
const FGK = ['frozen', 'head', 'full', 'r1', 'r2', 'r4', 'r8'] as const;
const rowsFgGen = [
  `loss on task A afterwards: head ${f3(MAIN.head.finA)}, full ${f3(MAIN.full.finA)}`,
  `LoRA: r=1 ${f3(MAIN.r1.finA)}, r=2 ${f3(MAIN.r2.finA)}, r=8 ${f3(MAIN.r8.finA)}; frozen is 0`,
  `A and B differ by ${f3(MAIN.frozen.teB[0])} of loss: learning B means leaving A`,
  'here LoRA does not forget less than full fine-tune: it is not lower',
  'head only moves least and forgets least, and also learns least on B',
  'in this world, no method protects A for free; see continual learning',
];
function FgGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>loss on A (dark) and on B (light) after tuning</Cap>
      {FGK.map((k, i) => (on(0) ? (
        <group key={k}>
          <Bar x={-4.7 + i * 0.46} y0={-1.0} w={0.17} h={MAIN[k].finA * 3.4} color={M_COL[k]} text={f2(MAIN[k].finA, 2)} size={0.078} op={0.95} />
          <Bar x={-4.5 + i * 0.46} y0={-1.0} w={0.17} h={MAIN[k].finB * 3.4} color={M_COL[k]} op={0.4} />
          <Label position={[-4.6 + i * 0.46, -1.2, 0.1]} size={0.08} color={COL.slate}>{['none', 'head', 'full', 'r=1', 'r=2', 'r=4', 'r=8'][i]}</Label>
        </group>
      ) : null))}
    </group>
  );
}
export const fgDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The same four rows, scored on task A', name: '1 task A', title: 'forgetting, by hand', tone: 'amber', rows: rowsFg, Pic: FgPic },
  { k: 'gen', cap: '2 · The general view: all methods on A and B', name: '2 all methods', title: 'who forgets what', tone: 'violet', rows: rowsFgGen, Pic: FgGenPic },
];

/* ================= 8. the choice of rank ================= */
const RK = ['r1', 'r2', 'r4', 'r8'] as const;
const rowsRank = [
  'the shift of W1 is rank 2 by construction (two columns times two rows)',
  ...RK.map((k) => `${M_NAME[k]}: ${MAIN[k].params} values; test loss on B ${f3(MAIN[k].finB)}`),
  `training rows: ${N_TR}; r=8 has ${MAIN.r8.params} values to fit them`,
  `r = 1 and r = 2 are level (${f3(MAIN.r1.finB)}, ${f3(MAIN.r2.finB)}); r = 8 is worse`,
];
function RankPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-2.9} y={1.65} size={0.125} color={COL.slate}>test loss on task B by rank (lower is better)</Cap>
      {RK.map((k, i) => (on(1 + i) ? <Bar key={k} x={-4.5 + i * 0.85} y0={-1.0} w={0.55} h={MAIN[k].finB * 14} color={M_COL[k]} text={f3(MAIN[k].finB)} name={`r=${[1, 2, 4, 8][i]}`} size={0.115} /> : null))}
      {on(6) && <Cap x={-3.3} y={-1.55} size={0.115} color={COL.org}>more rank, more room to fit noise</Cap>}
    </group>
  );
}
const rowsRankGen = [
  `training loss by rank: ${RK.map((k) => f3(MAIN[k].finTr)).join(', ')}`,
  `test loss by rank: ${RK.map((k) => f3(MAIN[k].finB)).join(', ')}`,
  'training loss keeps falling with rank; test loss does not',
  'extra rank mostly fits noise in the rows',
  `spread over worlds ±${f2(MAIN.r2.finBsd, 2)}: r = 1, 2 and 4 are not clearly apart`,
  'a real task has no known rank, so sweep it and keep the smallest that works',
];
function RankGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-2.9} y={1.65} size={0.125} color={COL.slate}>training loss (dark) and test loss (light), by rank</Cap>
      {RK.map((k, i) => (on(0) ? (
        <group key={k}>
          <Bar x={-4.6 + i * 0.85} y0={-1.0} w={0.3} h={MAIN[k].finTr * 14} color={M_COL[k]} text={f3(MAIN[k].finTr)} size={0.085} />
          {on(1) && <Bar x={-4.3 + i * 0.85} y0={-1.0} w={0.3} h={MAIN[k].finB * 14} color={M_COL[k]} text={f3(MAIN[k].finB)} size={0.085} op={0.45} />}
          <Cap x={-4.45 + i * 0.85} y={-1.2} size={0.1} color={COL.slate}>{`r=${[1, 2, 4, 8][i]}`}</Cap>
        </group>
      ) : null))}
    </group>
  );
}
export const rankDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Four ranks on a rank-2 shift', name: '1 four ranks', title: 'choosing r', tone: 'amber', rows: rowsRank, Pic: RankPic },
  { k: 'gen', cap: '2 · The general view: fit against generalisation', name: '2 fit and test', title: 'rank and overfitting', tone: 'violet', rows: rowsRankGen, Pic: RankGenPic },
];

export const MergeMovie = () => <Story defs={mergeDefs} />;
export const RunMovie = () => <Story defs={runDefs} />;
export const ForgetMovie = () => <Story defs={fgDefs} />;
export const RankMovie = () => <Story defs={rankDefs} />;
void G_W;
