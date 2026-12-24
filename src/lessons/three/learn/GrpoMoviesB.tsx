/**
 * RL for reasoning, part 2: the toy policy over five strategies (one update by hand, the seeded runs), pass@k and entropy collapse.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: grpoStoryData.ts (baked by scripts/gen-grpo-runs.ts).
 */
import { Cap, CBars, COL, CLS_COL, Label, LinesT as Lines, PBars, R, SCOL, SNAME, Story, tt, useRow, type Bx, type SceneDef } from './GrpoKit';
import { CEIL, CLASS_NAME, ENT_TERMS, H_UNIF, KS, LOG, MAIN, P1_0, PI0, PI1, PS, Q0, Q_EX, STEPS, passAt } from './grpoStoryData';
import { r6g, r6h, r7g, r7h, r8g, r8h } from './grpoRows';

/* ================= 6. one update ================= */
function UpdatePic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.75} size={0.12} color={COL.slate}>chance of each strategy: before and after one group</Cap>
      {on(2) && <PBars x={-5.0} y0={0.45} p={PI0} color={COL.slate} scale={1.0} gap={0.62} names={SNAME} size={0.09} />}
      {on(2) && <Label position={[-1.8, 0.9, 0.1]} size={0.1} color={COL.slate} anchorX="left">before</Label>}
      {on(7) && <PBars x={-5.0} y0={-1.1} p={PI1} color={COL.grn} scale={1.0} gap={0.62} names={SNAME} size={0.09} />}
      {on(7) && <Label position={[-1.8, -0.7, 0.1]} size={0.1} color={COL.grn} anchorX="left">after</Label>}
    </group>
  );
}
function StratPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.12} color={COL.slate}>chance of a right answer: easy (green), medium (amber), hard (red)</Cap>
      {SNAME.map((n, i) => (on(1 + i) ? (
        <group key={n}>
          <CBars x={-4.9 + i * 0.75} y0={-1.0} vals={PS[i]} colors={CLS_COL} scale={2.2} gap={0.22} w={0.18} size={0.065} digits={2} fmt={(v) => `${Math.round(v * 100)}`} />
          <Label position={[-4.65 + i * 0.75, -1.2, 0.1]} size={0.09} color={SCOL[i]}>{n}</Label>
        </group>
      ) : null))}
    </group>
  );
}
export const updDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One prompt, eight answers, one update of the five logits', name: '1 one update', title: 'a policy over strategies', tone: 'amber', rows: r6h, Pic: UpdatePic },
  { k: 'gen', cap: '2 · The general view: the five strategies of the toy', name: '2 the toy', title: 'what the toy assumes', tone: 'violet', rows: r6g, Pic: StratPic },
];

/* ================= 7. pass@1 and the run ================= */
function P1Pic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.12} color={COL.slate}>chance of a right answer by class, then pass@1</Cap>
      {Q0.map((q, i) => (on(1 + i) ? <group key={i}><CBars x={-4.6 + i * 0.65} y0={-1.0} vals={[q]} colors={[CLS_COL[i]]} scale={2.0} w={0.4} size={0.09} /><Label position={[-4.5 + i * 0.65, -1.2, 0.1]} size={0.09} color={COL.slate}>{CLASS_NAME[i]}</Label></group> : null))}
      {on(4) && <CBars x={-2.5} y0={-1.0} vals={[P1_0]} colors={[COL.blu]} scale={2.0} w={0.5} size={0.1} />}
      {on(4) && <Label position={[-2.4, -1.2, 0.1]} size={0.09} color={COL.slate}>pass@1</Label>}
      {on(5) && <R x={-4.9} y={-1.0 + CEIL * 2.0} w={3.0} h={0.012} color={COL.red} z={0.08} />}
      {on(5) && <Label position={[-1.8, -1.0 + CEIL * 2.0, 0.1]} size={0.085} color={COL.red} anchorX="left">ceiling</Label>}
    </group>
  );
}
const RB: Bx = { x0: -4.9, y0: -0.7, w: 3.3, h: 1.9, xr: [0, STEPS], yr: [0, 1] };
function RunPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.6);
  const xy = (v: number[]) => LOG.map((s, i) => [s, v[i]] as [number, number]);
  return (
    <group>
      <Lines b={RB} title="training: pass@1 and the step-by-step share" xl="training step" xt={[0, 50, 100, 150]} yt={[[0, '0'], [0.5, '.5'], [1, '1']]} p={p} size={0.095}
        series={[{ xy: xy(MAIN.p1), color: COL.blu }, { xy: xy(MAIN.pi[2]), color: COL.grn }, { xy: [[0, CEIL], [STEPS, CEIL]], color: COL.red, width: 1.4 }]} />
      <Label position={[-4.8, -1.4, 0.1]} size={0.09} color={COL.blu} anchorX="left">pass@1</Label>
      <Label position={[-3.6, -1.4, 0.1]} size={0.09} color={COL.grn} anchorX="left">step by step share</Label>
      <Label position={[-1.9, -1.4, 0.1]} size={0.09} color={COL.red} anchorX="left">ceiling</Label>
    </group>
  );
}
export const p1Defs: SceneDef[] = [
  { k: 'hand', cap: '1 · The starting pass@1 from the five chances', name: '1 pass@1', title: 'pass@1 at step 0', tone: 'amber', rows: r7h, Pic: P1Pic },
  { k: 'gen', cap: '2 · The general view: ten seeded runs', name: '2 the run', title: 'GRPO on the toy', tone: 'violet', rows: r7g, Pic: RunPic },
];

/* ================= 8. pass@k and entropy ================= */
function PkPic() {
  const { on } = useRow();
  const ks = [1, 4, 16, 64];
  return (
    <group>
      <Cap x={-3.2} y={1.75} size={0.11} color={COL.slate}>pass@k when q = 0.2 (top) and the five entropy terms in bits (bottom)</Cap>
      {on(1) && <CBars x={-4.9} y0={0.45} vals={ks.map((k) => passAt(Q_EX, k))} colors={[COL.blu]} scale={0.95} gap={0.62} w={0.38} size={0.09} names={ks.map((k) => `k=${k}`)} />}
      {on(4) && <CBars x={-4.9} y0={-1.15} vals={ENT_TERMS} colors={SCOL} scale={1.2} gap={0.62} w={0.38} size={0.09} names={SNAME} />}
    </group>
  );
}
const KB: Bx = { x0: -4.9, y0: -0.7, w: 3.3, h: 1.9, xr: [0, STEPS], yr: [0, 1] };
function CollapsePic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.6);
  const xy = (v: number[]) => LOG.map((s, i) => [s, v[i]] as [number, number]);
  const k64 = KS.indexOf(64);
  return (
    <group>
      <Lines b={KB} title="entropy collapses; pass@k does not fall" xl="training step" xt={[0, 50, 100, 150]} yt={[[0, '0'], [0.5, '.5'], [1, '1']]} p={p} size={0.095}
        series={[{ xy: xy(MAIN.ent.map((h) => h / H_UNIF)), color: COL.red }, { xy: xy(MAIN.pk[k64]), color: COL.grn }, { xy: xy(MAIN.p1), color: COL.blu }]} />
      <Label position={[-4.8, -1.4, 0.1]} size={0.09} color={COL.red} anchorX="left">entropy ÷ 2.32</Label>
      <Label position={[-3.4, -1.4, 0.1]} size={0.09} color={COL.grn} anchorX="left">pass@64</Label>
      <Label position={[-2.4, -1.4, 0.1]} size={0.09} color={COL.blu} anchorX="left">pass@1</Label>
    </group>
  );
}
export const pkDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · pass@k and entropy, worked on small numbers', name: '1 pass@k', title: 'pass@k and entropy by hand', tone: 'amber', rows: r8h, Pic: PkPic },
  { k: 'gen', cap: '2 · The general view: what the runs show', name: '2 collapse', title: 'entropy against pass@k', tone: 'violet', rows: r8g, Pic: CollapsePic },
];

export const UpdMovie = () => <Story defs={updDefs} />;
export const P1Movie = () => <Story defs={p1Defs} />;
export const PkMovie = () => <Story defs={pkDefs} />;
