/**
 * Prompt / RAG / fine-tune story movies, part 2: what fine-tuning costs and needs, the bill per 1,000 queries and the break-even, latency, freshness.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: prfStoryData.ts, rows: prfRows.ts.
 */
import { BE_PF, EXL, EXS, FT_AMORT, FT_LABEL, FT_TRAIN, GPU_MONTH, M, NSL, NSS, PATHS, UPD, UPD_FT_H, V_EX, ci, latOf, monthly, pc, usd } from './prfStoryData';
import { r5g, r5h, r6g, r6h, r7g, r7h, r8g, r8h } from './prfRows';
import { BX, COL, Cap, Label, Lines, PCOL, RevBars, Stack, PrfStory, useRow, type SceneDef } from './PrfKit';

const BXL = { ...BX, x0: -5.2, w: 4.8 };

/* ================= 5. fine-tuning cost and data ================= */
function BillPic() {
  return (
    <RevBars title="what fine-tuning costs (dollars): the labelling dwarfs the training" from={0} labW={2.0} items={[
      { label: 'training run', v: FT_TRAIN, at: 1, color: COL.grn, text: usd(FT_TRAIN, 0) },
      { label: 'labelling', v: FT_LABEL, at: 2, color: COL.org, text: usd(FT_LABEL, 0) },
      { label: 'GPU, one month', v: GPU_MONTH, at: 5, color: COL.blu, text: usd(GPU_MONTH, 0) },
      { label: 'one-time, a month', v: FT_AMORT, at: 4, color: COL.vio, text: usd(FT_AMORT) },
    ]} />
  );
}
function DataPic() {
  const { on } = useRow();
  const b = { ...BXL, xr: [0, 800] as [number, number], yr: [0, 1] as [number, number] };
  return (
    <group>
      <Lines b={b} title="share right, by training examples (toy)" xl="examples" xt={[0, 200, 400, 600, 800]} yt={[0, 0.25, 0.5, 0.75, 1]} p={on(1) ? 1 : 0.02} size={0.1} series={[
        { xy: NSL.map((n, i) => [n, NSS[i].sty.m] as [number, number]), color: COL.blu },
        { xy: EXL.map((e, i) => [e * 48, EXS[i].old.m] as [number, number]), color: COL.org },
      ]} />
      <Label position={[-4.6, 1.45, 0.1]} size={0.11} color={COL.blu} anchorX="left">style</Label>
      <Label position={[-3.8, 1.45, 0.1]} size={0.11} color={COL.org} anchorX="left">facts (48 × per fact)</Label>
    </group>
  );
}
export const ftDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The bill for one fine-tune', name: '1 the bill', title: 'training, labelling, serving', tone: 'green', rows: r5h, Pic: BillPic },
  { k: 'gen', cap: '2 · The general view: how much data', name: '2 data', title: 'data against what it learns', tone: 'violet', rows: r5g, Pic: DataPic },
];

/* ================= 6. cost per 1,000 and break-even ================= */
function MonthPic() {
  return (
    <RevBars title={`one month at ${ci(V_EX)} queries (dollars)`} from={0} labW={1.9} items={PATHS.map((p, i) => ({ label: p.short, v: monthly(p, V_EX), at: i, color: PCOL[p.k], text: usd(monthly(p, V_EX), 0) }))} />
  );
}
function BreakPic() {
  const { on } = useRow();
  const b = { ...BXL, xr: [0, 1000000] as [number, number], yr: [0, 6000] as [number, number] };
  return (
    <group>
      <Lines b={b} title="dollars a month, by queries (assumed)" xl="queries a month" xt={[0, 250000, 500000, 750000, 1000000]} yt={[0, 2000, 4000, 6000]} p={on(1) ? 1 : 0.02} size={0.1}
        series={PATHS.map((p) => ({ xy: [[0, p.fixed], [1000000, monthly(p, 1000000)]] as [number, number][], color: PCOL[p.k] }))} />
      {PATHS.map((p, i) => <Label key={p.k} position={[-4.9 + i * 1.1, 1.45, 0.1]} size={0.11} color={PCOL[p.k]} anchorX="left">{p.short}</Label>)}
      {on(5) && <Label position={[-2.3, -1.3, 0.1]} size={0.1} color={COL.ink}>{`break-even ${ci(BE_PF)}`}</Label>}
    </group>
  );
}
export const costDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A month at 500,000 queries', name: '1 the month', title: 'cost, by hand', tone: 'amber', rows: r6h, Pic: MonthPic },
  { k: 'gen', cap: '2 · The general view: pay per token against rent', name: '2 break-even', title: 'where the lines cross', tone: 'blue', rows: r6g, Pic: BreakPic },
];

/* ================= 7. latency ================= */
const SEG = (p: (typeof PATHS)[number]) => { const l = latOf(p); return [{ name: 'wait', v: l.over, color: COL.slate, text: String(l.over) }, { name: 'search', v: l.retr, color: COL.vio, text: l.retr ? String(l.retr) : '' }, { name: 'read', v: l.read, color: COL.blu, text: String(Math.round(l.read)) }, { name: 'write', v: l.write, color: COL.org, text: String(l.write) }]; };
function TimePic() {
  const { on } = useRow();
  const l = latOf(PATHS[0]);
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>{`one prompted call, drawn to scale: ${ci(l.total)} ms in all`}</Cap>
      <Stack x={-5.6} y={0.5} scale={5.0 / l.total} h={0.5} size={0.1} show={(i) => on(i === 0 ? 1 : i === 1 ? 99 : i === 2 ? 2 : 4)} parts={SEG(PATHS[0])} />
      {on(5) && <Label position={[-4.0, -0.4, 0.1]} size={0.13} color={COL.ink}>{`total ${ci(l.total)} ms`}</Label>}
    </group>
  );
}
function PathsTimePic() {
  const { on } = useRow();
  const mx = Math.max(...PATHS.map((p) => latOf(p).total));
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>one answer, four paths (assumed speeds), same scale</Cap>
      {PATHS.map((p, i) => (on(i + 1) ? (
        <group key={p.k}>
          <Label position={[-5.6, 1.0 - i * 0.7, 0.1]} size={0.115} color={PCOL[p.k]} anchorX="left">{p.short}</Label>
          <Stack x={-4.4} y={0.85 - i * 0.7} scale={2.8 / mx} h={0.3} plain parts={SEG(p)} />
          <Label position={[-4.4 + (latOf(p).total / mx) * 2.8 + 0.1, 1.0 - i * 0.7, 0.1]} size={0.11} color={COL.ink} anchorX="left">{`${ci(latOf(p).total)} ms`}</Label>
        </group>
      ) : null))}
      <Label position={[-3.4, -1.7, 0.1]} size={0.1} color={COL.slate}>grey wait · violet search · blue read · orange write</Label>
    </group>
  );
}
export const latDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Where 2.9 seconds go', name: '1 the call', title: 'a latency budget, by hand', tone: 'rose', rows: r7h, Pic: TimePic },
  { k: 'gen', cap: '2 · The general view: four paths', name: '2 paths', title: 'wait, search, read, write', tone: 'violet', rows: r7g, Pic: PathsTimePic },
];

/* ================= 8. freshness ================= */
function HoursPic() {
  return (
    <RevBars title="hours until a changed rule is live (assumed)" from={0} labW={1.9} items={[
      { label: 'prompt edit', v: UPD.promptEditH, at: 1, color: PCOL.P, text: `${UPD.promptEditH} h` },
      { label: 'RAG re-embed', v: UPD.reindexH, at: 2, color: PCOL.R, text: `${UPD.reindexH} h` },
      { label: 'fine-tune again', v: UPD_FT_H, at: 3, color: PCOL.F, text: `${Math.round(UPD_FT_H * 100) / 100} h` },
    ]} />
  );
}
function FreshPic() {
  return (
    <RevBars title="toy: right answers on the 12 facts that changed after fine-tuning" from={1} labW={1.9} max={1} items={[
      { label: 'prompt', v: M.kPu.m, color: PCOL.P, text: pc(M.kPu.m) }, { label: 'RAG', v: M.kRu.m, color: PCOL.R, text: pc(M.kRu.m) },
      { label: 'fine-tune', v: M.kFu.m, color: PCOL.F, text: pc(M.kFu.m) }, { label: 'RAG + FT', v: M.kBu.m, color: PCOL.B, text: pc(M.kBu.m) },
    ]} />
  );
}
export const freshDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One rule changes on a Tuesday', name: '1 the change', title: 'time and cost to update', tone: 'teal', rows: r8h, Pic: HoursPic },
  { k: 'gen', cap: '2 · The general view: where facts live', name: '2 where', title: 'facts in the index, habits in the weights', tone: 'violet', rows: r8g, Pic: FreshPic },
];

export const FtMovie = () => <PrfStory defs={ftDefs} />;
export const CostMovie = () => <PrfStory defs={costDefs} />;
export const LatMovie = () => <PrfStory defs={latDefs} />;
export const FreshMovie = () => <PrfStory defs={freshDefs} />;
