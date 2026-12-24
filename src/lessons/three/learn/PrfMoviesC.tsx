/**
 * Prompt / RAG / fine-tune story movies, part 3: the seeded toy (knowledge task, style task, both together), the failure modes and the decision tree.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: prfStoryData.ts and prfRuns.json, rows: prfRows.ts.
 */
import { EPL, EPS, EX, KLIST, KS_, M, NSL, NSS, PATHS, SH_LIST, SH_RES, V_EX, K3, CHANCE, latOf, per1000, pc, usd, ci } from './prfStoryData';
import { r9g, r9h, r10g, r10h, r11g, r11h, r12f, r12g, r12h, r13g, r13h } from './prfRows';
import { Arr, BX, COL, Cap, Col, Label, Lines, Node, PCOL, PNAME, RevBars, Seg, PrfStory, Tbl, useRow, type SceneDef } from './PrfKit';

const BXL = { ...BX, x0: -5.2, w: 4.8 };

/* ================= 9. knowledge task ================= */
function TracePic() {
  const { on } = useRow();
  const e = EX.old;
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>{`one question about fact ${e.f}: the top ${K3} chunks, then three answers`}</Cap>
      {on(0) && <Node x={-5.0} y={0.2} w={1.0} h={0.55} label={`question ${e.f}`} size={0.1} color={COL.org} />}
      {e.top.map((t, i) => (on(i === 0 ? 0 : i) ? (
        <group key={t.i}>
          <Arr a={[-4.5, 0.2]} b={[-4.15, 0.8 - i * 0.6]} color={t.i === e.f ? COL.grn : COL.slate} width={1.6} />
          <Node x={-3.1} y={0.8 - i * 0.6} w={2.0} h={0.42} label={`#${t.i} · ${t.s.toFixed(2)} · value ${t.v}`} size={0.095} color={t.i === e.f ? COL.grn : COL.slate} />
        </group>
      ) : null))}
      {[['RAG', e.now, PCOL.R, 3], ['untouched', e.base, PCOL.P, 4], ['fine-tuned', e.tuned, PCOL.F, 5]].map(([n, v, c, r], i) => (on(r as number) ? (
        <Node key={n as string} x={-0.9} y={0.8 - i * 0.6} w={1.6} h={0.42} label={`${n}: ${v}${v === e.now ? ' ✓' : ' ✗'}`} size={0.1} color={c as string} />
      ) : null))}
    </group>
  );
}
function KnowPic() {
  const { on } = useRow();
  const items = [['prompt', M.kPo, M.kPu, PCOL.P], ['RAG', M.kRo, M.kRu, PCOL.R], ['fine-tune', M.kFo, M.kFu, PCOL.F], ['RAG + FT', M.kBo, M.kBu, PCOL.B]] as const;
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>right answers: unchanged facts (left bar), changed facts (right)</Cap>
      {items.map(([n, o, u, c], i) => (on(i + 1) ? (
        <group key={n}>
          <Col x={-5.0 + i * 1.2} y0={-1.2} w={0.42} h={o.m * 2.5} color={c} text={pc(o.m)} size={0.1} />
          <Col x={-5.0 + i * 1.2 + 0.46} y0={-1.2} w={0.42} h={u.m * 2.5} color={c} text={pc(u.m)} size={0.1} />
          <Label position={[-4.77 + i * 1.2, -1.4, 0.1]} size={0.11} color={COL.slate}>{n}</Label>
        </group>
      ) : null))}
      <Seg a={[-5.1, -1.2]} b={[0.0, -1.2]} color="#94a3b8" width={1.2} />
      <Seg a={[-5.1, -1.2 + CHANCE * 2.5]} b={[0.0, -1.2 + CHANCE * 2.5]} color={COL.red} width={1} dashed />
      <Label position={[0.05, -1.2 + CHANCE * 2.5, 0.1]} size={0.09} color={COL.red} anchorX="left">chance</Label>
    </group>
  );
}
export const knowDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One question, four answers', name: '1 one question', title: 'the knowledge task, traced', tone: 'violet', rows: r9h, Pic: TracePic },
  { k: 'gen', cap: '2 · All 48 facts, 8 seeded worlds', name: '2 results', title: 'knowledge: what the runs show', tone: 'green', rows: r9g, Pic: KnowPic },
];

/* ================= 10. style task ================= */
function StyleTracePic() {
  const { on } = useRow();
  const s = EX.style, near = s.d.indexOf(Math.min(...s.d));
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>{`three shots in the prompt, one new ticket (true label ${s.truth})`}</Cap>
      {s.d.map((d, i) => (on(i === 0 ? 0 : i) ? (
        <group key={i}>
          <Node x={-4.7} y={1.0 - i * 0.7} w={1.7} h={0.46} label={`shot ${i + 1} · label ${s.labels[i]}`} size={0.1} color={i === near && on(3) ? COL.grn : COL.slate} />
          <Label position={[-3.7, 1.0 - i * 0.7, 0.1]} size={0.1} color={COL.slate} anchorX="left">{`distance² ${d.toFixed(1)}`}</Label>
        </group>
      ) : null))}
      {on(3) && <Node x={-1.0} y={0.6} w={1.6} h={0.46} label={`prompt says ${s.answer} ✗`} size={0.1} color={PCOL.P} />}
      {on(5) && <Node x={-1.0} y={-0.1} w={1.6} h={0.46} label={`fine-tuned ${s.tuned} ✗`} size={0.1} color={PCOL.F} />}
      {on(5) && <Label position={[-3.2, -1.4, 0.1]} size={0.1} color={COL.slate}>both miss this ticket; the average tells the story</Label>}
    </group>
  );
}
function StyleLinesPic() {
  const { on } = useRow();
  const b = { ...BXL, xr: [0, 800] as [number, number], yr: [0, 1] as [number, number] };
  return (
    <group>
      <Lines b={b} title="style right, by examples used" xl="examples" xt={[0, 200, 400, 600, 800]} yt={[0, 0.25, 0.5, 0.75, 1]} p={on(1) ? 1 : 0.02} size={0.1} series={[
        { xy: SH_LIST.map((n, i) => [n, SH_RES[i].m] as [number, number]), color: COL.blu },
        { xy: NSL.map((n, i) => [n, NSS[i].sty.m] as [number, number]), color: COL.grn },
      ]} />
      <Label position={[-4.5, 1.45, 0.1]} size={0.11} color={COL.blu} anchorX="left">prompt shots</Label>
      <Label position={[-3.2, 1.45, 0.1]} size={0.11} color={COL.grn} anchorX="left">fine-tuned</Label>
    </group>
  );
}
export const styleDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One ticket, three shots', name: '1 one ticket', title: 'the style task, traced', tone: 'amber', rows: r10h, Pic: StyleTracePic },
  { k: 'gen', cap: '2 · Shots against training examples', name: '2 results', title: 'style: what the runs show', tone: 'green', rows: r10g, Pic: StyleLinesPic },
];

/* ================= 11. both ================= */
function BothPic() {
  return (
    <RevBars title="share of tickets with the right fact AND the right format (toy)" from={1} labW={1.5} max={1} items={[
      { label: 'prompt', v: M.bP.m, color: PCOL.P, text: pc(M.bP.m) }, { label: 'RAG', v: M.bR.m, color: PCOL.R, text: pc(M.bR.m) },
      { label: 'fine-tune', v: M.bF.m, color: PCOL.F, text: pc(M.bF.m) }, { label: 'RAG + FT', v: M.bB.m, color: PCOL.B, text: pc(M.bB.m) },
    ]} />
  );
}
function BoardPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>{`scoreboard: toy quality, cost at ${ci(V_EX)} a month`}</Cap>
      <Tbl x={-4.9} top={1.25} cw={[0.85, 0.8, 0.8, 1.0, 0.8]} ch={0.42} size={0.1} sideW={1.0} head={['fact', 'style', 'both', '$ per 1,000', 'ms']} side={PATHS.map((p) => p.short)}
        show={(i) => on(i)} rows={PATHS.map((p, i) => [pc([M.kP, M.kR, M.kF, M.kB][i].m), pc([M.sP, M.sR, M.sF, M.sB][i].m), pc([M.bP, M.bR, M.bF, M.bB][i].m), usd(per1000(p, V_EX)), ci(latOf(p).total)])} />
    </group>
  );
}
export const bothDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A good answer needs both', name: '1 both', title: 'fact times format', tone: 'blue', rows: r11h, Pic: BothPic },
  { k: 'gen', cap: '2 · The four paths side by side', name: '2 board', title: 'quality, cost, speed', tone: 'violet', rows: r11g, Pic: BoardPic },
];

/* ================= 12. failure modes ================= */
function MissPic() {
  const { on } = useRow();
  const k3 = KS_[KLIST.indexOf(K3)], v = [['right chunk found', k3.recall.m, COL.grn], ['confident wrong', k3.cw.m, COL.red], ['weak: own guess', k3.fb.m, COL.amb]] as const;
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>{`what happens to 1,000 questions at k = ${K3}`}</Cap>
      {v.map(([n, x, c], i) => (on(i + 1) ? <Col key={n} x={-4.0 + i * 1.7} y0={-1.1} w={0.8} h={x * 2.6} color={c} text={pc(x, 1)} name={n} size={0.105} /> : null))}
    </group>
  );
}
function ForgetPic() {
  return (
    <RevBars title="general task right (toy): before, tuned, tuned with a mix" from={0} labW={2.1} max={1} items={[
      { label: 'before', v: M.gBase.m, at: 0, color: COL.slate, text: pc(M.gBase.m) },
      { label: 'after tuning', v: M.gFt.m, at: 2, color: COL.red, text: pc(M.gFt.m) },
      { label: 'with 1,000 mixed in', v: M.gRp.m, at: 3, color: COL.grn, text: pc(M.gRp.m) },
    ]} />
  );
}
function ForgetLinesPic() {
  const { on } = useRow();
  const b = { ...BXL, xr: [0, 100] as [number, number], yr: [0, 1] as [number, number] };
  return (
    <group>
      <Lines b={b} title="general task right, by passes" xl="passes" xt={[0, 25, 50, 75, 100]} yt={[0, 0.25, 0.5, 0.75, 1]} p={on(1) ? 1 : 0.02} size={0.1} series={[
        { xy: EPL.map((e, i) => [e, EPS[i].g.m] as [number, number]), color: COL.red },
        { xy: EPL.map((e, i) => [e, EPS[i].gr.m] as [number, number]), color: COL.grn },
        { xy: [[0, M.gBase.m], [100, M.gBase.m]], color: COL.slate, width: 1.4 },
      ]} />
      <Label position={[-4.0, 0.0, 0.1]} size={0.11} color={COL.red} anchorX="left">tuning only</Label>
      <Label position={[-2.7, 0.0, 0.1]} size={0.11} color={COL.grn} anchorX="left">with a mix</Label>
      <Label position={[-1.4, 0.0, 0.1]} size={0.11} color={COL.slate} anchorX="left">before</Label>
    </group>
  );
}
export const failDefs: SceneDef[] = [
  { k: 'miss', cap: '1 · Retrieval misses and sure-looking mistakes', name: '1 retrieval', title: '1,000 questions, k = 3', tone: 'rose', rows: r12h, Pic: MissPic },
  { k: 'forget', cap: '2 · Forgetting, on the main numbers', name: '2 forgetting', title: 'what fine-tuning took away', tone: 'amber', rows: r12f, Pic: ForgetPic },
  { k: 'gen', cap: '3 · The general view: passes and a mix', name: '3 sweep', title: 'forgetting, by passes', tone: 'violet', rows: r12g, Pic: ForgetLinesPic },
];


/* ================= 13. the decision ================= */
function TreePic({ walk }: { walk: boolean }) {
  const { on } = useRow();
  const q: [string, string, string, string][] = [
    ['wrong facts?', 'changing or private', 'add RAG', PCOL.R],
    ['wrong format?', 'a habit to teach', 'prompt shots first', PCOL.P],
    ['still short, or high volume?', 'past break-even', 'fine-tune a small model', PCOL.F],
    ['both needs?', 'facts and habit', 'RAG + fine-tuned', PCOL.B],
  ];
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>{walk ? 'the tree applied to the 100 test tickets' : 'the decision tree, top to bottom'}</Cap>
      {q.map(([a, b, c, col], i) => ((!walk || on(i + (i === 0 ? 0 : 1))) ? (
        <group key={a}>
          <Node x={-4.3} y={1.15 - i * 0.78} w={2.0} h={0.5} label={a} size={0.1} color={col} />
          <Arr a={[-3.25, 1.15 - i * 0.78]} b={[-2.05, 1.15 - i * 0.78]} color={col} />
          <Label position={[-2.65, 1.43 - i * 0.78, 0.1]} size={0.08} color={COL.slate}>{b}</Label>
          <Node x={-0.95} y={1.15 - i * 0.78} w={2.0} h={0.5} label={c} size={0.1} color={col} />
        </group>
      ) : null))}
      <Label position={[-3.0, -1.85, 0.1]} size={0.095} color={COL.slate}>{`${PNAME.P}, ${PNAME.R}, ${PNAME.F}, ${PNAME.B}: the four paths priced above`}</Label>
    </group>
  );
}
const TreeWalk = () => <TreePic walk />;
const TreeAll = () => <TreePic walk={false} />;
export const decideDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The tree on the running case', name: '1 our case', title: 'deciding, by hand', tone: 'teal', rows: r13h, Pic: TreeWalk },
  { k: 'gen', cap: '2 · The general view: the tree', name: '2 the tree', title: 'prompt, RAG, fine-tune, or both', tone: 'violet', rows: r13g, Pic: TreeAll },
];

export const KnowMovie = () => <PrfStory defs={knowDefs} />;
export const StyleMovie = () => <PrfStory defs={styleDefs} />;
export const BothMovie = () => <PrfStory defs={bothDefs} />;
export const FailMovie = () => <PrfStory defs={failDefs} />;
export const DecideMovie = () => <PrfStory defs={decideDefs} />;
