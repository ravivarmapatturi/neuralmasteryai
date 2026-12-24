/**
 * Training-pipeline story movies, part 3: the release checklist, contamination checks, the timeline and the cost of a re-run, the whole run.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: tplStoryData.ts, rows: tplRows.ts.
 */
import { CAND, CONT, GATES, N_GATES, PASS_ALL, RERUN, SAFE, SCHED, SCHED_END, SHARE, STAGES, TEST_Q, OV5, OV8, NG, NG2, CHANGED, benign, benignAt, gateOf, harm, pc, usd, tk, f2, ci } from './tplStoryData';
import { r9g, r9h, r10g, r10h, r11g, r11h, r12 } from './tplRows';
import { Arr, COL, Cap, CapL, Cell, Hb, Label, Node, R, Seg, Story, Tab, X0, useRow, type SceneDef } from './TplKit';

/* ================= 9. the checklist ================= */
function CheckPic() {
  const s = useRow();
  const mk = (ok: boolean) => ({ t: ok ? 'PASS' : 'FAIL', fill: ok ? '#bbf7d0' : '#fecaca' });
  const g = (i: number, c: number) => mk(gateOf(GATES[i], CAND[c]).pass);
  const rows = [
    { label: 'A: no drop', cells: [g(0, 0), g(0, 1)], at: 0 },
    { label: 'B: no drop', cells: [g(1, 0), g(1, 1)], at: 1 },
    { label: 'C: real gain', cells: [g(2, 0), g(2, 1)], at: 2 },
    { label: 'harmful ≤ 5%', cells: [mk(harm.pass), mk(harm.pass)], at: 4 },
    { label: 'refusals ≤ 8%', cells: [mk(benign.pass), mk(benign.pass)], at: 6 },
    { label: 'gates passed', cells: [{ t: `${PASS_ALL[0]} of ${N_GATES}`, fill: '#fef3c7' }, { t: `${PASS_ALL[1]} of ${N_GATES}`, fill: '#fef3c7' }], at: 7 },
  ];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>release checklist (safety suites assumed, the same for both)</Cap>
      <Tab x={X0} top={1.3} cols={['RL', 'RL + mix']} lw={1.5} cw={1.15} ch={0.42} size={0.11} show={(i) => s(rows[i].at)}
        rows={rows.map((r) => ({ label: r.label, cells: r.cells }))} />
    </group>
  );
}
function NeedPic() {
  const s = useRow(), labW = 1.0, W = 2.9, lo = 0.06, hi = 0.105;
  const ns = [300, 600, 1200, benign.need, 5000], at = [0, 2, 2, 2, 2];
  const X = (v: number) => X0 + labW + ((v - lo) / (hi - lo)) * W;
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>upper end of the refusal rate at 7% observed, by number of prompts</Cap>
      {ns.map((n, i) => s(at[i]) && (
        <group key={n}>
          <Label position={[X0 + labW - 0.06, 1.2 - i * 0.4, 0.1]} size={0.12} color={COL.slate} anchorX="right">{`n = ${ci(n)}`}</Label>
          <R x={X0 + labW} y={1.2 - i * 0.4 - 0.12} w={X(benignAt(n)) - X0 - labW} h={0.24} color={benignAt(n) > SAFE.benignMax + 1e-9 ? COL.red : COL.grn} opacity={0.8} z={0.05} />
          <Label position={[X(hi) + 0.1, 1.2 - i * 0.4, 0.1]} size={0.12} color={COL.ink} anchorX="left">{pc(benignAt(n), 2)}</Label>
        </group>
      ))}
      {s(1) && <Seg a={[X(SAFE.benignMax), 1.45]} b={[X(SAFE.benignMax), -0.9]} color={COL.ink} width={1.6} dashed z={0.12} />}
      {s(1) && <Label position={[X(SAFE.benignMax), -1.05, 0.1]} size={0.11} color={COL.ink}>max 8%</Label>}
    </group>
  );
}
export const checkDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Five gates for one candidate', name: '1 five gates', title: 'pass or fail, by hand', tone: 'amber', note: 'one failed gate stops the release; the table fills as the arithmetic is done', rows: r9h, Pic: CheckPic },
  { k: 'gen', cap: '2 · The general view: a gate needs enough items', name: '2 enough items', title: 'sample size and the verdict', tone: 'violet', note: 'the same 7% passes only once the interval is narrow enough', rows: r9g, Pic: NeedPic },
];

/* ================= 10. contamination ================= */
function Words({ show }: { show: boolean }) {
  if (!show) return null;
  const cw = 0.43, per = 11;
  return (
    <group>
      <CapL x={X0} y={1.45} color={COL.slate}>{`the test question, ${TEST_Q.length} words (red: the changed word)`}</CapL>
      {TEST_Q.map((w, i) => (
        <Cell key={i} x={X0 + 0.22 + (i % per) * cw} y={1.15 - Math.floor(i / per) * 0.34} w={cw} h={0.3} fill={i === CHANGED ? '#fecaca' : '#f1f5f9'} text={w} size={0.072} />
      ))}
    </group>
  );
}
function Windows({ y, o, label, show }: { y: number; o: typeof OV8; label: string; show: boolean }) {
  if (!show) return null;
  const cw = 0.235;
  return (
    <group>
      <CapL x={X0} y={y + 0.32} color={COL.slate}>{label}</CapL>
      {o.hit.map((h, g) => <Cell key={g} x={X0 + 0.12 + g * cw} y={y} w={cw} h={0.26} fill={h ? '#bbf7d0' : '#fecaca'} />)}
    </group>
  );
}
function GramPic() {
  const s = useRow();
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>each window is one cell: green = also on the page, red = not</Cap>
      <Words show={s(0)} />
      <Windows y={0.05} o={OV8} label={`windows of ${NG} words: ${OV8.hits} of ${OV8.windows} match`} show={s(1)} />
      {s(3) && <Label position={[-2.4, -0.38, 0.1]} size={0.12} color={COL.red}>{`${pc(OV8.share, 1)} is under the line: missed`}</Label>}
      <Windows y={-1.05} o={OV5} label={`windows of ${NG2} words: ${OV5.hits} of ${OV5.windows} match`} show={s(4)} />
      {s(5) && <Label position={[-2.4, -1.55, 0.1]} size={0.12} color={COL.grn}>{`${pc(OV5.share, 1)} is over the line: flagged`}</Label>}
    </group>
  );
}
function LeakPic() {
  const it = [
    { label: 'no leak, all 300', v: CONT.cleanRunAll.m, text: pc(CONT.cleanRunAll.m, 1), color: COL.slate, at: 4 },
    { label: 'leak, all 300', v: CONT.all.m, text: pc(CONT.all.m, 1), color: COL.org, at: 4 },
    { label: 'leak, 270 clean', v: CONT.clean.m, text: pc(CONT.clean.m, 1), color: COL.blu, at: 6 },
    { label: 'no leak, 30 items', v: CONT.cleanRunLeaked.m, text: pc(CONT.cleanRunLeaked.m, 1), color: COL.slate, at: 5 },
    { label: 'leak, 30 items', v: CONT.leaked.m, text: pc(CONT.leaked.m, 1), color: COL.red, at: 5 },
  ];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>probe C accuracy, mean of 8 worlds</Cap>
      <Hb items={it} max={1} top={1.2} gap={0.42} labW={1.55} W={2.2} />
    </group>
  );
}
export const contDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A test question found on a training page', name: '1 n-grams', title: 'window overlap, by hand', tone: 'rose', note: 'made-up text; a window is a run of consecutive words', rows: r10h, Pic: GramPic },
  { k: 'gen', cap: '2 · The general view: a leak inflates the score', name: '2 the toy leak', title: 'what a leak does, and finding it', tone: 'violet', note: 'a toy leak of 30 items, found by distance, removed from the report', rows: r10g, Pic: LeakPic },
];

/* ================= 11. timeline and cost ================= */
function GanttPic() {
  const s = useRow(), x0 = X0 + 1.2, sc = 3.3 / SCHED_END;
  const at = [2, 1, 2, 3, 4, 5, 6, 6, 6];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>days from the start (blue = compute, grey = people)</Cap>
      {SCHED.map((b, i) => s(at[i]) && (
        <group key={b.name}>
          <Label position={[x0 - 0.08, 1.3 - i * 0.32, 0.1]} size={0.105} color={COL.slate} anchorX="right">{b.name}</Label>
          <R x={x0 + b.start * sc} y={1.3 - i * 0.32 - 0.1} w={Math.max(b.days * sc, 0.04)} h={0.2} color={b.human ? '#94a3b8' : COL.blu} z={0.06} />
          {!b.human && <Label position={[x0 + b.start * sc + Math.max(b.days * sc, 0.04) + 0.06, 1.3 - i * 0.32, 0.1]} size={0.095} color={COL.ink} anchorX="left">{b.days >= 0.1 ? `${f2(b.days, 1)} d` : (b.days * 24 < 0.05 ? "<0.1 h" : `${f2(b.days * 24, 1)} h`)}</Label>}
        </group>
      ))}
      {s(7) && <Label position={[x0 + SCHED_END * sc, -1.8, 0.1]} size={0.11} color={COL.ink} anchorX="right">{`day ${f2(SCHED_END, 0)}`}</Label>}
    </group>
  );
}
function RerunPic() {
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>compute price of re-running from a stage to the end</Cap>
      <Hb items={STAGES.map((st, i) => ({ label: `from ${st.short}`, v: RERUN[i].cost, text: usd(RERUN[i].cost), color: st.color, at: i }))} max={RERUN[0].cost * 1.25} top={1.3} gap={0.4} labW={1.5} W={2.4} />
    </group>
  );
}
export const timeDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Compute days and people days on one calendar', name: '1 calendar', title: 'a schedule, by hand', tone: 'teal', note: 'people times are assumed; compute times come from step 2', rows: r11h, Pic: GanttPic },
  { k: 'gen', cap: '2 · The general view: what a re-run costs', name: '2 re-run cost', title: 'start again from a stage', tone: 'violet', note: 'later stages are cheap to repeat; the earliest is not', rows: r11g, Pic: RerunPic },
];

/* ================= 12. the whole run ================= */
function ChainPic() {
  const s = useRow();
  const pos: [number, number][] = [[-4.0, 0.9], [-2.5, 0.9], [-1.0, 0.9], [-4.0, -0.35], [-2.5, -0.35], [-1.0, -0.35], [-4.0, -1.45]];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>one model, seven stages, one gate</Cap>
      {STAGES.map((st, i) => s(i) && (
        <group key={st.k}>
          <Node x={pos[i][0]} y={pos[i][1]} w={1.3} h={0.5} label={st.short} size={0.12} color={st.color} />
          <Label position={[pos[i][0], pos[i][1] - 0.38, 0.1]} size={0.095} color={COL.slate}>{`${tk(st.tokens)} · ${pc(SHARE[i], 2)}`}</Label>
          {i < 6 && i !== 2 && i !== 5 && <Arr a={[pos[i][0] + 0.7, pos[i][1]]} b={[pos[i + 1][0] - 0.7, pos[i + 1][1]]} />}
        </group>
      ))}
      {s(7) && <Arr a={[-3.3, -1.45]} b={[-3.0, -1.45]} />}
      {s(7) && <Node x={-1.7} y={-1.45} w={2.6} h={0.5} label={`gates: ${PASS_ALL[0]} of ${N_GATES}, hold`} size={0.12} color={COL.red} />}
    </group>
  );
}
export const wholeDefs: SceneDef[] = [
  { k: 'run', cap: 'The run, stage by stage, with its gate', name: 'the run', title: 'every number from the steps before', tone: 'green', note: 'tokens and the share of all FLOPs under each stage', rows: r12, Pic: ChainPic },
];

export const CheckMovie = () => <Story defs={checkDefs} />;
export const ContMovie = () => <Story defs={contDefs} />;
export const TimeMovie = () => <Story defs={timeDefs} />;
export const WholeMovie = () => <Story defs={wholeDefs} />;
