/**
 * Types-of-RAG story movies, part 3: choosing a type, the seeded toy experiment, and the whole run.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: rgtData.ts, rows: rgtRows.ts.
 */
import { RES, TR_M2, W1_DOCS, d2, f2, SEEDS } from './rgtData';
import { r10c, r10h, r10m, r10s, r11, r9g, r9h } from './rgtRows';
import { AMBF, Arr, BADF, COL, Cap, CapL, Cell, Grid, Hbar, NEUF, Node, OKF, Story, useRow, type SceneDef } from './RgtKit';

type K = 'plain' | 'graph2' | 'graph3' | 'loop';
const MS: [K, string][] = [['plain', 'plain'], ['graph2', 'graph 2'], ['graph3', 'graph 3'], ['loop', 'loop']];
const MCOL = [COL.slate, COL.org, COL.vio, COL.teal];

/* ================= 9. choosing ================= */
function ChoosePic() {
  const s = useRow();
  const show: Record<string, number> = { 'plain-S1': 0, 'loop-S1': 1, 'plain-M2': 2, 'graph2-M2': 3, 'loop-M2': 4 };
  const cell = (m: K, q: 'S1' | 'M2', what: 'acc' | 'tok') => {
    const r = show[`${m}-${q}`];
    if (r === undefined || !s(r)) return { t: '', fill: NEUF };
    const a = RES[m][q].acc;
    return what === 'acc' ? { t: d2(a), fill: a >= 0.9 ? OKF : a < 0.1 ? BADF : AMBF } : { t: f2(RES[m][q].tokens, 0), fill: NEUF };
  };
  const rows: K[] = ['plain', 'graph2', 'loop'];
  return (
    <group>
      <Grid x={-4.7} top={1.1} lw={0.75} cw={0.9} ch={0.36} size={0.1} rows={['plain', 'graph 2', 'loop']}
        cols={[
          { head: '1 doc: acc', show: true, cells: rows.map((m) => cell(m, 'S1', 'acc')) },
          { head: '1 doc: tokens', show: true, cells: rows.map((m) => cell(m, 'S1', 'tok')) },
          { head: '2 docs: acc', show: true, cells: rows.map((m) => cell(m, 'M2', 'acc')) },
          { head: '2 docs: tokens', show: true, cells: rows.map((m) => cell(m, 'M2', 'tok')) },
        ]} />
      {s(5) && <CapL x={-4.7} y={-0.3} color={COL.vio} size={0.1}>the graph also paid its reading calls once, before any question</CapL>}
      {s(6) && <CapL x={-4.7} y={-0.7} color={COL.slate} size={0.1}>blank = not on this card; all numbers: step 10</CapL>}
    </group>
  );
}
const FLOW: [string, string][] = [['names or codes missed?', 'hybrid keyword search'], ['chunks lost their source?', 'contextual chunks'], ['answer spans the corpus?', 'community summaries'], ['facts chain, length unknown?', 'capped loop or graph walk'], ['most questions need no docs?', 'reflection marks']];
function FlowPic() {
  const s = useRow(), y = (i: number) => 1.3 - i * 0.52;
  return (
    <group>
      {s(0) && <Node x={-3.6} y={y(0)} w={1.5} h={0.38} label="plain top-k" color={COL.slate} size={0.1} />}
      {s(0) && <CapL x={-2.6} y={y(0)} color={COL.slate} size={0.095}>measure it on real questions first</CapL>}
      {FLOW.map(([q, a], i) => s(i + 1) && (
        <group key={q}>
          <Arr a={[-3.6, y(i) - 0.2]} b={[-3.6, y(i + 1) + 0.2]} color={COL.slate} />
          <Node x={-3.5} y={y(i + 1)} w={2.4} h={0.38} label={q} color={COL.blu} size={0.09} />
          <Arr a={[-2.3, y(i + 1)]} b={[-1.95, y(i + 1)]} color={COL.grn} />
          <Cap x={-2.12} y={y(i + 1) + 0.15} color={COL.grn} size={0.08}>yes</Cap>
          <Node x={-0.95} y={y(i + 1)} w={1.9} h={0.38} label={a} color={COL.grn} size={0.09} />
        </group>
      ))}
    </group>
  );
}
export const chooseDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · What each way costs and wins, from the toy experiment', name: '1 the numbers', title: 'one fact, then two', tone: 'amber', note: 'acc = share of questions where every needed document was read; green ≥ .9, red < .1', rows: r9h, Pic: ChoosePic },
  { k: 'gen', cap: '2 · The general view: add one fix for one named failure', name: '2 the flowchart', title: 'choosing a type', tone: 'violet', note: 'top to bottom: ask the first question that is true of your failures', rows: r9g, Pic: FlowPic },
];

/* ================= 10. the experiment ================= */
const t2 = TR_M2, gold2 = new Set(t2.q.gold);
const sh = (id: number) => `${W1_DOCS[id].a}–${W1_DOCS[id].b}`;
function ExpHandPic() {
  const s = useRow();
  const lanes: [string, number[], boolean, number][] = [['plain', t2.plain.read, t2.plain.ok, t2.plain.cost.tokens], ['graph 2', t2.g2.read, t2.g2.ok, t2.g2.cost.tokens], ['loop', t2.loop.read, t2.loop.ok, t2.loop.cost.tokens]];
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.45} color={COL.slate} size={0.095}>{`world 1: ${t2.q.text}`}</CapL>}
      {s(2) && <CapL x={-4.7} y={1.2} color={COL.grn} size={0.1}>{`needs: ${t2.q.gold.map(sh).join('  and  ')}`}</CapL>}
      {lanes.map(([n, docs, ok, tok], i) => s(i + 3) && (
        <group key={n}>
          <CapL x={-4.7} y={0.75 - i * 0.62} color={MCOL[i === 2 ? 3 : i]} size={0.1}>{n}</CapL>
          {docs.map((d, j) => <Cell key={d} x={-3.5 + j * 0.78} y={0.75 - i * 0.62} w={0.76} h={0.28} fill={gold2.has(d) ? OKF : NEUF} text={sh(d)} size={0.075} />)}
          {s(6) && <CapL x={-4.7} y={0.5 - i * 0.62} color={ok ? COL.grn : COL.red} size={0.1}>{`${ok ? 'answered' : 'not answered'}, ${tok} tokens`}</CapL>}
        </group>
      ))}
      {s(1) && <CapL x={-4.7} y={-1.3} color={COL.slate} size={0.09}>green chip = a document the question needs</CapL>}
    </group>
  );
}
function barsFor(kind: 'S1' | 'M2' | 'M3', y0: number, from: number, to: number, show: boolean) {
  return show && MS.slice(from, to).map(([m, n], i) => {
    const r = RES[m][kind], j = from + i;
    return <Hbar key={`${kind}${m}`} x0={-3.6} y={y0 - j * 0.27} len={r.acc * 3} h={0.2} color={MCOL[j]} text={`${d2(r.acc)} ± ${d2(r.sd)}`} label={n} lx={-3.7} />;
  });
}
function ExpSinglePic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.4} color={COL.slate} size={0.1}>accuracy, question needing 1 document</CapL>}
      {barsFor('S1', 1.15, 0, 1, s(1))}{barsFor('S1', 1.15, 1, 2, s(2))}{barsFor('S1', 1.15, 2, 4, s(3))}
      {s(4) && <CapL x={-4.7} y={-0.3} color={COL.slate} size={0.1}>the missed links cost the graph about one in ten</CapL>}
      {s(5) && <CapL x={-4.7} y={-0.7} color={COL.grn} size={0.1}>plain is as good here and reads least</CapL>}
    </group>
  );
}
function ExpMultiPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.4} color={COL.slate} size={0.1}>accuracy, 2 documents needed</CapL>}
      {barsFor('M2', 1.2, 0, 2, s(1))}{barsFor('M2', 1.2, 2, 4, s(2))}
      {s(3) && <CapL x={-4.7} y={0.0} color={COL.slate} size={0.1}>accuracy, 3 documents needed</CapL>}
      {barsFor('M3', -0.35, 0, 2, s(3))}{barsFor('M3', -0.35, 2, 4, s(4))}
    </group>
  );
}
function ExpCostPic() {
  const s = useRow(), kinds = ['S1', 'M2', 'M3'] as const;
  return (
    <group>
      <Grid x={-4.7} top={1.12} lw={0.85} cw={0.85} ch={0.3} size={0.1} rows={MS.map((m) => m[1])}
        cols={[...kinds.map((q, j) => ({ head: `${j + 1} doc${j ? 's' : ''}: tok`, show: s(1), cells: MS.map(([m]) => ({ t: f2(RES[m][q].tokens, 0), fill: NEUF })) })), { head: '3 docs: s', show: s(3), cells: MS.map(([m]) => ({ t: f2(RES[m].M3.latency, 1), fill: NEUF })) }]} />
      {s(4) && <CapL x={-4.7} y={-0.3} color={COL.red} size={0.1}>toy: one-sentence documents and word overlap</CapL>}
      {s(5) && <CapL x={-4.7} y={-0.6} color={COL.amb} size={0.1}>miss rate, wrong-"enough" rate, search and call times: assumed</CapL>}
      {s(6) && <CapL x={-4.7} y={-0.9} color={COL.slate} size={0.1}>links missed per world, from the seeded runs</CapL>}
      {s(7) && <CapL x={-4.7} y={-1.2} color={COL.slate} size={0.1}>accuracy = needed documents were read</CapL>}
    </group>
  );
}
export const expDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One question from the toy world, three ways', name: '1 one question', title: 'plain, graph, loop on one question', tone: 'amber', note: 'seeded world 1; the first 2-document question, not picked for its result', rows: r10h, Pic: ExpHandPic },
  { k: 'one', cap: '2 · Measured: questions needing one document', name: '2 one document', title: `${SEEDS} worlds, 1 document`, tone: 'teal', note: 'bar = mean accuracy over 10 seeded worlds; ± = spread between worlds', rows: r10s, Pic: ExpSinglePic },
  { k: 'multi', cap: '3 · Measured: questions needing two or three documents', name: '3 several documents', title: `${SEEDS} worlds, 2 and 3 documents`, tone: 'rose', note: 'bar = mean accuracy; the 3-document loop result moves a lot between worlds', rows: r10m, Pic: ExpMultiPic },
  { k: 'cost', cap: '4 · The general view: cost, and what this toy is', name: '4 cost and honesty', title: 'tokens per question, and the caveats', tone: 'violet', note: 'tokens = prompt + question + every document each call reads', rows: r10c, Pic: ExpCostPic },
];

/* ================= 11. the whole run ================= */
function RunPic() {
  const s = useRow(), names = ['hybrid', 'context', 'graph', 'summaries', 'reflection', 'loop', 'measured'];
  const pos = (i: number): [number, number] => (i < 4 ? [-4.0 + i * 1.3, 0.9] : [-3.4 + (i - 4) * 1.5, -0.4]);
  const col = [COL.blu, COL.vio, COL.org, COL.teal, COL.red, COL.grn, COL.slate];
  return (
    <group>
      {names.map((n, i) => s(i) && (
        <group key={n}>
          <Node x={pos(i)[0]} y={pos(i)[1]} w={1.15} h={0.42} label={n} size={0.1} color={col[i]} />
          {i > 0 && i !== 4 && <Arr a={[pos(i - 1)[0] + 0.6, pos(i - 1)[1]]} b={[pos(i)[0] - 0.6, pos(i)[1]]} />}
        </group>
      ))}
      {s(4) && <Cap x={-2.3} y={1.4} color={COL.slate} size={0.1}>merge, label, link, summarise, decide, repeat</Cap>}
    </group>
  );
}
export const runDefs: SceneDef[] = [{ k: 'run', cap: 'The numbers you walked, one per idea', name: 'the run', title: 'one example per type', tone: 'green', note: 'every number on the card was worked in the steps before', rows: r11, Pic: RunPic }];

export const ChooseMovie = () => <Story defs={chooseDefs} />;
export const ExpMovie = () => <Story defs={expDefs} />;
export const RunMovie = () => <Story defs={runDefs} />;
