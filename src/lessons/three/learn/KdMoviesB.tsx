/**
 * Knowledge distillation, part 2: the seeded teacher and student runs (hard labels against distillation), the temperature and alpha sweeps, the amount of labelled data.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: kdStoryData.ts (baked by scripts/gen-kd-runs.ts).
 */
import { Axes, Bar, Cap, COL, Dot, Label, LinesT as Lines, R, Story, tt, useRow, type Bx, type SceneDef } from './KdKit';
import { Poly } from './KdKit';
import {
  AS, CLS, HARD_BEST, HARD_BEST_STEP, DIM, EX, EX_A, EX_L, EX_T, H_S, H_T, LOG_STEPS, MAIN, M_COL, M_KEYS, M_NAME, NS, N_STUDENT, N_TEACHER, N_TEST, ORACLE, SEEDS, STEPS, TEACHER, TS, f2, f3, nt, pc, ci,
} from './kdStoryData';

const d3 = (x: number) => f3(x).replace(/^0\./, '.');
const pf = (x: number) => (x < 0.001 ? x.toFixed(5) : d3(x));
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

/* ================= 6. the seeded run ================= */
const nllRow = (m: 'teacher' | 'hard' | 'kd', i: number) => -Math.log(EX[m][i][EX.y[i]]);
const rowsRun = [
  `teacher: ${DIM} inputs, ${H_T} hidden units, ${CLS} classes, trained on ${ci(N_TEACHER)} rows`,
  `student: ${H_S} hidden units; it only gets ${N_STUDENT} rows to learn from`,
  ...EX.rows.map((r, i) => `test row ${r + 1}, true class ${EX.y[i] + 1}: teacher ${pf(EX.teacher[i][EX.y[i]])}, hard ${pf(EX.hard[i][EX.y[i]])}, distilled ${pf(EX.kd[i][EX.y[i]])}`),
  `loss = −ln(chance of true class); row 2 hard: −ln ${pf(EX.hard[1][EX.y[1]])} = ${f2(nllRow('hard', 1), 2)}`,
  `mean of these 3 rows: hard ${f3(mean([0, 1, 2].map((i) => nllRow('hard', i))))}, distilled ${f3(mean([0, 1, 2].map((i) => nllRow('kd', i))))}`,
  `three rows only; the test loss is this mean over ${ci(N_TEST)} rows`,
];
function RunPic() {
  const { on } = useRow();
  const cols = [COL.vio, COL.red, COL.blu];
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>chance given to the true class: teacher, hard, distilled</Cap>
      {EX.rows.map((r, i) => (on(2 + i) ? (
        <group key={r}>
          {(['teacher', 'hard', 'kd'] as const).map((m, j) => <Bar key={m} x={-4.8 + i * 1.3 + j * 0.4} y0={-1.0} w={0.3} h={EX[m][i][EX.y[i]] * 2.0} color={cols[j]} text={EX[m][i][EX.y[i]] < 0.001 ? '≈0' : d3(EX[m][i][EX.y[i]])} size={0.08} />)}
          <Label position={[-4.4 + i * 1.3, -1.2, 0.1]} size={0.1} color={COL.slate}>{`row ${r + 1}`}</Label>
        </group>
      ) : null))}
    </group>
  );
}
const RB = { x0: -4.9, y0: -0.7, w: 3.3, h: 1.9 };
const sdTxt = (a: number, s: number) => `${f3(a)} ± ${f2(s, 3)}`;
const better = MAIN.kd.nll < MAIN.hard.nll;
const rowsRunGen = [
  `${STEPS} Adam steps, ${SEEDS} seeded worlds, ${ci(N_TEST)} test rows each`,
  `teacher: loss ${f3(TEACHER.nll)}, accuracy ${pc(TEACHER.acc, 1)}; labels are noisy`,
  `best possible on these noisy labels: loss ${f3(ORACLE.nll)}, accuracy ${pc(ORACLE.acc, 1)}`,
  `hard-label student: loss ${sdTxt(MAIN.hard.nll, MAIN.hard.nllSd)}, acc ${pc(MAIN.hard.acc, 1)}`,
  `distilled (T=4, α=0.3): loss ${sdTxt(MAIN.kd.nll, MAIN.kd.nllSd)}, acc ${pc(MAIN.kd.acc, 1)}`,
  `soft only: ${f3(MAIN.soft.nll)}; + hidden layer: ${f3(MAIN.feat.nll)}; both: ${f3(MAIN.both.nll)}`,
  `hard-label curve was best at step ${HARD_BEST_STEP} (${f3(HARD_BEST)}), then overfit`,
  `distilled beat hard labels in ${MAIN.kd.wins} of ${SEEDS} worlds on test loss`,
];
function RunGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.6);
  const ks = (['hard', 'kd', 'soft', 'both'] as const);
  const all = ks.flatMap((k) => MAIN[k].te);
  const lo = Math.floor(Math.min(...all) * 10) / 10 - 0.05, hi = Math.min(Math.ceil(Math.max(...all) * 10) / 10, lo + 1.3);
  const b: Bx = { ...RB, xr: [0, STEPS], yr: [lo, hi] };
  const yt = [lo, (lo + hi) / 2, hi].map((v) => [v, f2(v, 2)] as [number, string]);
  return (
    <group>
      <Lines b={b} title="test loss over the run (lower is better)" xl="training step" xt={[0, 100, 200, 300]} yt={yt} p={p}
        series={ks.map((k) => ({ xy: LOG_STEPS.map((s, i) => [s, Math.min(MAIN[k].te[i], hi)] as [number, number]), color: M_COL[k], width: 2.6 }))} size={0.095} />
      <Label position={[-3.3, 0.9, 0.1]} size={0.09} color={COL.red} anchorX="left">{`hard labels: ${f2(MAIN.hard.nll, 2)} at the end (cut off)`}</Label>
      {ks.map((k, i) => <Label key={k} position={[-4.85 + (i % 2) * 2.0, -1.42 - Math.floor(i / 2) * 0.22, 0.1]} size={0.09} color={M_COL[k]} anchorX="left">{M_NAME[k]}</Label>)}
    </group>
  );
}
export const runDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Three test rows: the chance given to the true class', name: '1 three rows', title: 'one world, three test rows', tone: 'amber', rows: rowsRun, Pic: RunPic },
  { k: 'gen', cap: `2 · The general view: ${SEEDS} seeded worlds, five ways to train`, name: '2 the run', title: 'hard labels against distillation', tone: 'violet', rows: rowsRunGen, Pic: RunGenPic },
];
void better;

/* ================= 7. temperature and alpha ================= */
const rowsSweep = [
  'the one example of step 4: student and teacher logits as before',
  ...EX_T.map((T, i) => `T=${T}: α=0 → ${f3(EX_L[i][0])}, α=0.3 → ${f3(EX_L[i][1])}, α=1 → ${f3(EX_L[i][2])}`),
  'α = 1 is the hard term alone, so T cannot change it',
  'α = 0 is the soft term alone: it grows with T because of T²',
  'the loss value is not the quality: it only says how far apart they are',
];
function SweepPic() {
  const { on } = useRow();
  const mx = Math.max(...EX_L.flat());
  const cols = [COL.vio, COL.blu, COL.slate];
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>loss on the one example: α = 0 (violet), 0.3 (blue), 1 (grey)</Cap>
      {EX_T.map((T, i) => (on(1 + i) ? (
        <group key={T}>
          {EX_A.map((a, j) => <Bar key={a} x={-4.8 + i * 1.35 + j * 0.42} y0={-1.0} w={0.3} h={(EX_L[i][j] / mx) * 2.1} color={cols[j]} text={f2(EX_L[i][j], 2)} size={0.075} />)}
          <Label position={[-4.38 + i * 1.35, -1.2, 0.1]} size={0.1} color={COL.slate}>{`T=${T}`}</Label>
        </group>
      ) : null))}
    </group>
  );
}
type SP = { x: number; v: number; sd: number; label: string };
function Sweep({ b, pts, title, xl, color, p, base }: { b: Bx; pts: SP[]; title: string; xl: string; color: string; p: number; base?: number }) {
  const n = Math.max(1, Math.ceil(p * pts.length));
  const px = (i: number) => b.x0 + ((i + 0.5) / pts.length) * b.w, py = (v: number) => b.y0 + ((v - b.yr[0]) / (b.yr[1] - b.yr[0])) * b.h;
  const yt = [b.yr[0], (b.yr[0] + b.yr[1]) / 2, b.yr[1]].map((v) => [v, f2(v, 2)] as [number, string]);
  return (
    <Axes b={{ ...b, xr: [0, pts.length] }} title={title} xl={xl} xt={pts.map((q, i) => [i + 0.5, q.label] as [number, string])} yt={yt} ts={0.09}>
      {base !== undefined && <R x={b.x0} y={py(base)} w={b.w} h={0.012} color={COL.red} z={0.08} />}
      {pts.slice(0, n).map((q, i) => (
        <group key={i}>
          <R x={px(i) - 0.012} y={py(q.v - q.sd)} w={0.024} h={py(q.v + q.sd) - py(q.v - q.sd)} color={color} opacity={0.5} z={0.09} />
          <Dot p={[px(i), py(q.v)]} r={0.06} color={color} z={0.12} />
        </group>
      ))}
      {pts.slice(0, n).length > 1 && <Poly b={{ ...b, xr: [0, pts.length] }} xy={pts.slice(0, n).map((q, i) => [i + 0.5, q.v] as [number, number])} color={color} width={1.6} />}
    </Axes>
  );
}
const axis = (vals: number[]) => { const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.25 + 0.01; return [lo - pad, hi + pad] as [number, number]; };
const tVals = TS.map((r) => r.nll), aVals = AS.map((r) => r.nll);
const bestT = TS.reduce((a, r) => (r.nll < a.nll ? r : a)), bestA = AS.reduce((a, r) => (r.nll < a.nll ? r : a));
const rowsSweepGen = [
  `${SEEDS} worlds, ${N_STUDENT} rows; dots: mean test loss, bars: ± spread`,
  `α = 0.3, test loss at T = ${TS.map((r) => r.T).join(', ')}:`,
  `${TS.map((r) => f2(r.nll, 2)).join(', ')}`,
  `best T here: ${bestT.T}; the whole range spans ${f3(Math.max(...tVals) - Math.min(...tVals))}`,
  `T = 4, test loss at α = ${AS.map((r) => nt(r.alpha)).join(', ')}:`,
  `${AS.map((r) => f2(r.nll, 2)).join(', ')}`,
  `best α here: ${nt(bestA.alpha)}; α = 1 is plain hard labels`,
  `spread over worlds ±${f2(MAIN.kd.nllSd, 3)}: read the trend, not the digits`,
];
function SweepGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.2);
  const ba: Bx = { x0: -4.9, y0: 0.4, w: 3.2, h: 0.9, xr: [0, 1], yr: axis(tVals.map((v, i) => v - TS[i].nllSd).concat(tVals.map((v, i) => v + TS[i].nllSd))) };
  const bb: Bx = { x0: -4.9, y0: -1.25, w: 3.2, h: 0.8, xr: [0, 1], yr: axis(aVals.map((v, i) => v - AS[i].nllSd).concat(aVals.map((v, i) => v + AS[i].nllSd))) };
  return (
    <group>
      <Sweep b={ba} pts={TS.map((r) => ({ x: r.T, v: r.nll, sd: r.nllSd, label: String(r.T) }))} title="temperature T (α = 0.3)" xl="" color={COL.blu} p={p} />
      <Sweep b={bb} pts={AS.map((r) => ({ x: r.alpha, v: r.nll, sd: r.nllSd, label: nt(r.alpha) }))} title="weight α on the hard label (T = 4)" xl="" color={COL.grn} p={p} />
    </group>
  );
}
export const sweepDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The one example at three temperatures and three α', name: '1 nine losses', title: 'T and α on one example', tone: 'amber', rows: rowsSweep, Pic: SweepPic },
  { k: 'gen', cap: '2 · The general view: sweeping T and α on the seeded runs', name: '2 two sweeps', title: 'tuning the two knobs', tone: 'violet', rows: rowsSweepGen, Pic: SweepGenPic },
];

/* ================= 8. how much labelled data ================= */
const rowsData = [
  `each of the ${N_STUDENT} labelled rows gives the student one number: a class id`,
  `the teacher gives ${CLS} chances for the same row`,
  `so ${N_STUDENT} rows carry ${N_STUDENT} numbers hard, ${ci(N_STUDENT * CLS)} soft`,
  `the extra ${ci(N_STUDENT * (CLS - 1))} numbers rank the wrong classes`,
  'with only 40 rows the gap between the two ought to be largest',
  'with many rows each class id is seen often and the gap should close',
  'now the seeded runs answer that, instead of the guess',
];
function DataPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>{`numbers carried by the ${N_STUDENT} labelled rows`}</Cap>
      {on(0) && <Bar x={-4.2} y0={-1.0} w={0.8} h={N_STUDENT * 0.0013} color={COL.red} text={String(N_STUDENT)} name="hard labels" size={0.12} />}
      {on(2) && <Bar x={-2.8} y0={-1.0} w={0.8} h={N_STUDENT * CLS * 0.0013} color={COL.blu} text={ci(N_STUDENT * CLS)} name="soft targets" size={0.12} />}
    </group>
  );
}
const better8 = NS.map((r) => r.hard.nll - r.kd.nll);
const rowsDataGen = [
  `test loss, hard labels → distilled, ${SEEDS} worlds each:`,
  ...NS.map((r) => `n = ${r.n}: ${f3(r.hard.nll)} → ${f3(r.kd.nll)}  (accuracy ${pc(r.hard.acc, 1)} → ${pc(r.kd.acc, 1)})`),
  `teacher: ${f3(TEACHER.nll)} on ${ci(N_TEACHER)} rows; the student gap to it shrinks with n`,
];
function DataGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.2);
  const all = NS.flatMap((r) => [r.hard.nll, r.kd.nll]);
  const lo = Math.min(...all, TEACHER.nll) - 0.05, hi = Math.max(...all) + 0.05;
  const b: Bx = { x0: -4.9, y0: -0.75, w: 3.3, h: 1.95, xr: [0, NS.length - 1], yr: [lo, hi] };
  const yt = [lo, (lo + hi) / 2, hi].map((v) => [v, f2(v, 2)] as [number, string]);
  const ser = (k: 'hard' | 'kd', c: string) => ({ xy: NS.map((r, i) => [i, r[k].nll] as [number, number]), color: c, width: 2.6 });
  return (
    <group>
      <Lines b={b} title="test loss against labelled rows n" xl="n (rows)" xt={NS.map((r, i) => [i, String(r.n)] as [number, string])} yt={yt} p={p} series={[ser('hard', COL.red), ser('kd', COL.blu)]} size={0.095} />
      <Label position={[-4.85, -1.55, 0.1]} size={0.09} color={COL.red} anchorX="left">hard labels</Label>
      <Label position={[-3.6, -1.55, 0.1]} size={0.09} color={COL.blu} anchorX="left">distilled</Label>
    </group>
  );
}
export const dataDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Counting what a row teaches', name: '1 numbers per row', title: 'hard label against soft targets', tone: 'amber', rows: rowsData, Pic: DataPic },
  { k: 'gen', cap: '2 · The general view: from 40 rows to 600', name: '2 more rows', title: 'does the gap close?', tone: 'violet', rows: rowsDataGen, Pic: DataGenPic },
];
void better8; void M_KEYS;

export const RunMovie = () => <Story defs={runDefs} />;
export const SweepMovie = () => <Story defs={sweepDefs} />;
export const DataMovie = () => <Story defs={dataDefs} />;
