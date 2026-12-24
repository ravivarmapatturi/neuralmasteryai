/**
 * Deep-network training story movies, part 3: one full run, a corrupted batch, evaluation mode, the recap.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: tdnpData.ts, rows: tdnpRows.ts.
 */
import * as D from './tdnpData';
import { t10g, t10h, t11g, t11h, t12, t9g, t9h } from './tdnpRows';
import { Axes, BADF, BLUF, COL, CapL, Cell, GridS, Hbar, NEUF, OKF, ORGF, AMBF, Outline, Poly, Seg, Story, pt, q, useRow, type Bx, type SceneDef } from './TdnpKit';

const Lbl = ({ x, y, c, children, s = 0.1 }: { x: number; y: number; c: string; children: string; s?: number }) => <CapL x={x} y={y} color={c} size={s}>{children}</CapL>;

/* ================= 9. one full run ================= */
function ShufflePic() {
  const s = useRow(), F = D.FY_STEPS;
  const states = [[0, 1, 2, 3, 4, 5], F[0].after, F[1].after, F[2].after, F[4].after];
  const at = [s(2), s(3), s(4), s(5), s(6)];
  const touched = [[], [F[0].i, F[0].j], [F[1].i, F[1].j], [F[2].i, F[2].j], [F[3].i, F[3].j, F[4].i, F[4].j]];
  const rows = ['start', 'place 5', 'place 4', 'place 3', 'places 2, 1'];
  return (
    <group>
      <Lbl x={-4.7} y={1.7} c={COL.slate}>the six row numbers, left to right = position 0..5</Lbl>
      <GridS x={-4.7} top={1.15} lw={1.0} cw={0.55} ch={0.34} rows={rows} cols={['0', '1', '2', '3', '4', '5']}
        cell={(i, j) => (at[i] ? { t: String(states[i][j]), fill: touched[i].includes(j) ? AMBF : NEUF } : null)} size={0.11} />
      {s(7) && <Outline x={-4.7 + 1.0} y={1.15 - 5 * 0.34 - 0.05} w={3 * 0.55} h={5 * 0.34 + 0.1} color={COL.grn} width={2} />}
      {s(7) && <Outline x={-4.7 + 1.0 + 3 * 0.55} y={1.15 - 5 * 0.34 - 0.05} w={3 * 0.55} h={5 * 0.34 + 0.1} color={COL.blu} width={2} />}
      {s(7) && <Lbl x={-4.7} y={-0.85} c={COL.grn}>green: batch 1</Lbl>}
      {s(7) && <Lbl x={-3.4} y={-0.85} c={COL.blu}>blue: batch 2</Lbl>}
    </group>
  );
}
const RB: Bx = { x0: -4.7, y0: -1.5, w: 5.6, h: 3.0, xr: [1, 40], yr: [0, 0.6] };
function RunPic() {
  const s = useRow(), B = D.R.base;
  return (
    <group>
      {s(0) && <Axes b={RB} xt={[1, 10, 20, 30, 40]} yt={[0, 0.2, 0.4, 0.6]} xl="epoch" yl="loss" />}
      {s(2) && <Poly b={RB} xy={B.trainLoss.map((v, i) => [i + 1, Math.min(v, 0.6)] as [number, number])} color={COL.blu} width={2.6} />}
      {s(2) && <Poly b={RB} xy={B.valLoss.map((v, i) => [i + 1, Math.min(v, 0.6)] as [number, number])} color={COL.org} width={2.6} />}
      {s(2) && <Lbl x={-4.55} y={-1.12} c={COL.blu}>train (dropout on)</Lbl>}
      {s(3) && <Lbl x={-2.6} y={-1.12} c={COL.org}>validation</Lbl>}
    </group>
  );
}
export const runDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Six rows, shuffled by hand', name: '1 by hand', title: 'a Fisher–Yates shuffle', tone: 'teal', note: 'the draws come from the seeded generator; amber cells are the two swapped', rows: t9h, Pic: ShufflePic },
  { k: 'gen', cap: '2 · The general view: forty epochs', name: '2 one run', title: 'one seeded training run', tone: 'violet', note: 'one seed of a 33-weight toy; blue includes dropout noise, orange does not', rows: t9g, Pic: RunPic },
];

/* ================= 10. a corrupted batch ================= */
function SpikePic() {
  const s = useRow(), S = D.SP, g = 1.4;
  return (
    <group>
      <Lbl x={-4.7} y={1.55} c={COL.slate}>gradient norm</Lbl>
      {s(1) && <Hbar x0={-3.4} y={1.15} len={0.2 * g} h={0.22} color={COL.blu} text="0.2" label="a normal step" lx={-3.5} />}
      {s(1) && <Hbar x0={-3.4} y={0.8} len={S.gnorm[D.SPI] * g} h={0.22} color={COL.red} text={q(S.gnorm[D.SPI], 2)} label="the bad batch" lx={-3.5} />}
      {s(2) && <Hbar x0={-3.4} y={0.45} len={1 * g} h={0.22} color={COL.grn} text="1.00" label="after the clip" lx={-3.5} />}
      {s(3) && <Lbl x={-4.7} y={-0.05} c={COL.slate}>AdamW step size</Lbl>}
      {s(4) && <Hbar x0={-3.4} y={-0.4} len={S.updBase[D.SPI] * 40} h={0.22} color={COL.blu} text={q(S.updBase[D.SPI], 4)} label="normal" lx={-3.5} />}
      {s(3) && <Hbar x0={-3.4} y={-0.75} len={S.updNo[D.SPI] * 40} h={0.22} color={COL.red} text={q(S.updNo[D.SPI], 4)} label="unclipped" lx={-3.5} />}
      {s(3) && <Hbar x0={-3.4} y={-1.1} len={S.updCl[D.SPI] * 40} h={0.22} color={COL.grn} text={q(S.updCl[D.SPI], 4)} label="clipped" lx={-3.5} />}
    </group>
  );
}
const SPB: Bx = { x0: -4.7, y0: -1.5, w: 5.6, h: 3.0, xr: [D.SPS - 4, D.SPS + 15], yr: [0, 0.08] };
function SpikeGenPic() {
  const s = useRow(), S = D.SP, xy = (a: number[]) => a.map((v, i) => [D.SPS - 4 + i, v] as [number, number]);
  return (
    <group>
      {s(0) && <Axes b={SPB} xt={[116, 120, 124, 128, 132]} yt={[0, 0.04, 0.08]} xl="training step" yl="step size" />}
      {s(0) && <Poly b={SPB} xy={xy(S.updBase)} color={COL.blu} width={2.6} />}
      {s(1) && <Poly b={SPB} xy={xy(S.updNo)} color={COL.red} width={2.6} />}
      {s(1) && <Poly b={SPB} xy={xy(S.updCl)} color={COL.grn} width={2.6} />}
      {s(0) && <Lbl x={-4.55} y={-1.12} c={COL.blu}>no bad batch</Lbl>}
      {s(1) && <Lbl x={-3.1} y={-1.12} c={COL.red}>unclipped</Lbl>}
      {s(1) && <Lbl x={-1.9} y={-1.12} c={COL.grn}>clipped</Lbl>}
      {s(0) && <Seg a={pt(SPB, D.SPS, 0)} b={pt(SPB, D.SPS, 0.08)} color={COL.slate} dashed width={1} z={0.05} />}
    </group>
  );
}
export const spikeDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One corrupted batch, clipped or not', name: '1 by hand', title: 'the step after a bad batch', tone: 'rose', note: 'the corrupted batch is assumed (labels flipped); the sizes come from the run', rows: t10h, Pic: SpikePic },
  { k: 'gen', cap: '2 · The general view: the steps around it', name: '2 around it', title: 'step size around step 120', tone: 'violet', note: 'blue run has no bad batch; red and green share the bad batch at step 120', rows: t10g, Pic: SpikeGenPic },
];

/* ================= 11. evaluation mode ================= */
function EvalPic() {
  const s = useRow();
  const rows = ['h', 'weight', 'h × w', 'mask', 'mask × h × w'];
  const hw = D.EH.map((h, i) => h * D.EW[i]), mhw = D.EH.map((h, i) => h * D.EM[i] * D.EW[i]);
  const val = (i: number, j: number): string => (j === 4 ? ['', '', q(D.ZEV, 2), '', q(D.ZTR, 2)][i] : [q(D.EH[j], 1), q(D.EW[j], 1), q(hw[j], 2), q(D.EM[j], 2), q(mhw[j], 2)][i]);
  const on = [s(0), s(0), s(1), s(2), s(3)];
  return (
    <group>
      <GridS x={-4.7} top={1.5} lw={1.25} cw={[0.65, 0.65, 0.65, 0.65, 0.75]} ch={0.34} rows={rows} cols={['u1', 'u2', 'u3', 'u4', 'z = Σ']}
        cell={(i, j) => (on[i] && (j < 4 || val(i, j)) ? { t: val(i, j), fill: i === 2 ? OKF : i === 4 ? BADF : i === 3 ? AMBF : NEUF } : null)} size={0.1} />
      {s(1) && <Lbl x={-4.7} y={-0.5} c={COL.grn}>{`eval: p = ${q(D.PEV)}`}</Lbl>}
      {s(3) && <Lbl x={-3.1} y={-0.5} c={COL.red}>{`train mode: p = ${q(D.PTR)}`}</Lbl>}
    </group>
  );
}
function EvalGenPic() {
  const s = useRow(), B = D.R.base, M = D.R.multi, k = 12;
  return (
    <group>
      {s(1) && <Hbar x0={-3.3} y={1.15} len={B.evalOff * k} h={0.24} color={COL.grn} text={q(B.evalOff)} label="seed 1, off" lx={-3.4} />}
      {s(1) && <Hbar x0={-3.3} y={0.8} len={B.evalOn * k} h={0.24} color={COL.red} text={q(B.evalOn)} label="seed 1, on" lx={-3.4} />}
      {s(2) && <Hbar x0={-3.3} y={0.2} len={M.off * k} h={0.24} color={COL.grn} text={q(M.off)} label="10 seeds, off" lx={-3.4} />}
      {s(2) && <Hbar x0={-3.3} y={-0.15} len={M.on * k} h={0.24} color={COL.red} text={q(M.on)} label="10 seeds, on" lx={-3.4} />}
      {s(3) && <Lbl x={-4.7} y={-0.7} c={COL.red}>{`dropout on is worse in ${M.onWorse} of 10`}</Lbl>}
    </group>
  );
}
export const evalDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The same input, in train mode and eval mode', name: '1 by hand', title: 'what dropout does at eval', tone: 'amber', note: 'the hidden outputs, weights and mask are assumed; the sums are computed', rows: t11h, Pic: EvalPic },
  { k: 'gen', cap: '2 · The general view: validation loss', name: '2 measured', title: 'dropout off against on', tone: 'violet', note: 'validation loss of the trained nets, lower is better; "on" is the mean of 50 masks', rows: t11g, Pic: EvalGenPic },
];

/* ================= 12. recap ================= */
function RecapPic() {
  const s = useRow();
  const rows = ['clip', 'AdamW', 'memory', 'bf16', 'depth', 'eval'];
  const vals = [`${q(D.GN0, 2)} becomes 1.00`, 'step 1 moves ±lr', `${D.BPP} B a weight`, '1e−8 is 0 in fp16', `${q(D.dl('pre', 0), 2)} against ${D.sc(D.dl('sigmoid', 0))}`, 'dropout off'];
  return (
    <group>
      <GridS x={-4.7} top={1.5} lw={0.9} cw={2.6} ch={0.36} rows={rows} cols={['the number to keep']}
        cell={(i) => (s(i) ? { t: vals[i], fill: OKF } : null)} size={0.11} />
    </group>
  );
}
export const recapDefs: SceneDef[] = [
  { k: 'recap', cap: 'The numbers to keep', name: 'recap', title: 'one line each', tone: 'teal', note: 'each pair is a number from an earlier step', rows: t12, Pic: RecapPic },
];
export const RunMovie = () => <Story defs={runDefs} />;
export const SpikeMovie = () => <Story defs={spikeDefs} />;
export const EvalMovie = () => <Story defs={evalDefs} />;
export const RecapMovie = () => <Story defs={recapDefs} />;
void NEUF; void BADF; void BLUF; void ORGF; void Cell; void Outline;
