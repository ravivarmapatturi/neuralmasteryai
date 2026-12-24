/**
 * RAG story movies, part 3: three failure modes, evaluation on a tiny set, the seeded sweep over chunk size and k.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: ragData.ts, rows: ragRows.ts.
 */
import { ARRIVE, CH, EDGE_ORDER, EV, EV_MEAN, GRID, HOURS_GAP, HOURS_NEW, HOURS_OLD, KS, MISS_COS, MISS_Q, RERANK, bmScores, d3, intactShare, nt } from './ragData';
import { r10a, r10b, r10c, r11g, r11h, r12c, r12g, r12h } from './ragRows';
import { Arr, COL, CTINT, Cap, CapL, Cell, FILLS, Hbar, Label, Node, R, Seg, Story, Tab, blue, useRow, type SceneDef } from './RagKit';

/* ================= 10. three failure modes ================= */
function MissPic() {
  const s = useRow(), kw = bmScores(MISS_Q), y = (i: number) => 1.1 - i * 0.42;
  return (
    <group>
      {s(0) && <Cap x={-3.2} y={1.62} color={COL.blu}>keyword score</Cap>}
      {s(0) && <Cap x={-1.1} y={1.62} color={COL.org}>cosine (assumed)</Cap>}
      {CH.map((c, i) => (
        <group key={c.id}>
          {s(2) && <Hbar x0={-3.9} y={y(i)} len={kw[i] * 0.7} h={0.26} color={i === 1 ? COL.red : COL.blu} text={d3(kw[i])} label={c.id} lx={-4.0} />}
          {s(4) && <Hbar x0={-1.9} y={y(i)} len={MISS_COS[i] * 1.2} h={0.26} color={i === 1 ? COL.grn : '#fdba74'} text={d3(MISS_COS[i])} />}
        </group>
      ))}
      {s(5) && <Cap x={-2.7} y={-1.55} color={COL.grn}>c2: lost by words, kept by meaning</Cap>}
    </group>
  );
}
function MiddlePic() {
  const s = useRow(), x = (i: number) => -4.0 + i * 0.95;
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.4} color={COL.slate}>as they arrive</CapL>}
      {ARRIVE.map((c, i) => s(0) && <Cell key={c} x={x(i)} y={0.95} w={0.85} h={0.5} fill={c === 'c2' ? '#fdba74' : CTINT[Number(c[1]) - 1]} text={c} size={0.13} />)}
      {s(1) && <R x={x(2) - 0.46} y={0.66} w={0.92} h={0.58} color={COL.red} opacity={0.18} z={0.04} />}
      {s(1) && <Cap x={x(2)} y={0.45} color={COL.red} size={0.1}>middle</Cap>}
      {s(3) && ARRIVE.map((c, i) => <Cap key={c} x={x(i)} y={0.2} size={0.095} color={COL.slate}>{nt(RERANK[c], 2)}</Cap>)}
      {s(4) && <CapL x={-4.7} y={-0.35} color={COL.slate}>edge order</CapL>}
      {EDGE_ORDER.map((c, i) => s(5) && <Cell key={c} x={x(i)} y={-0.85} w={0.85} h={0.5} fill={c === 'c2' ? '#fdba74' : CTINT[Number(c[1]) - 1]} text={c} size={0.13} />)}
      {s(5) && <Cap x={x(0)} y={-1.25} color={COL.grn} size={0.1}>best first</Cap>}
      {s(5) && <Cap x={x(4)} y={-1.25} color={COL.grn} size={0.1}>2nd best last</Cap>}
    </group>
  );
}
function ConflictPic() {
  const s = useRow(), k = 3.4 / HOURS_OLD;
  return (
    <group>
      {s(0) && <Node x={-3.6} y={1.35} w={1.7} h={0.5} label={`2025 · c2`} size={0.11} color={COL.org} fill="#ffedd5" />}
      {s(1) && <Node x={-1.7} y={1.35} w={1.7} h={0.5} label={`2023 · c6 replaced`} size={0.1} color={COL.red} fill="#fee2e2" />}
      {s(2) && <Hbar x0={-4.4} y={0.45} len={HOURS_NEW * k} h={0.3} color={COL.org} text={`${HOURS_NEW} h`} />}
      {s(2) && <Hbar x0={-4.4} y={-0.05} len={HOURS_OLD * k} h={0.3} color={COL.red} text={`${HOURS_OLD} h`} />}
      {s(2) && <Seg a={[-4.4 + HOURS_NEW * k, -0.38]} b={[-4.4 + HOURS_OLD * k, -0.38]} color={COL.slate} width={2.5} z={0.12} />}
      {s(2) && <Cap x={-4.4 + ((HOURS_NEW + HOURS_OLD) / 2) * k} y={-0.55} color={COL.slate} size={0.1}>{`${HOURS_GAP} h apart`}</Cap>}
      {s(5) && <Arr a={[-1.7, 1.05]} b={[-3.1, 1.05]} color={COL.grn} />}
      {s(5) && <Cap x={-2.4} y={0.82} color={COL.grn} size={0.1}>newer wins</Cap>}
    </group>
  );
}
export const failDefs: SceneDef[] = [
  { k: 'miss', cap: '1 · A miss: the question uses other words', name: '1 retrieval miss', title: 'the right chunk never comes back', tone: 'rose', note: 'a second question, searched by words and by meaning', rows: r10a, Pic: MissPic },
  { k: 'middle', cap: '2 · Lost in the middle: where a chunk sits', name: '2 middle', title: 'order inside the prompt', tone: 'amber', note: 'numbers under the top row are the assumed reranker scores', rows: r10b, Pic: MiddlePic },
  { k: 'conflict', cap: '3 · Conflicting sources: new page, old page', name: '3 conflict', title: 'two true-looking answers', tone: 'violet', note: 'the same refund rule in the 2025 terms and in the replaced 2023 terms', rows: r10c, Pic: ConflictPic },
];

/* ================= 11. evaluation ================= */
function EvalPic() {
  const s = useRow(), e = EV[5];
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.5} color={COL.slate}>needed</CapL>}
      {e.gold.map((c, i) => s(0) && <Node key={c} x={-3.3 + i * 0.85} y={1.5} w={0.7} h={0.34} label={c} size={0.11} color={COL.grn} />)}
      {s(1) && <CapL x={-4.7} y={0.85} color={COL.slate}>returned</CapL>}
      {e.top.map((c, i) => s(1) && <Cell key={c} x={-3.3 + i * 0.85} y={0.85} w={0.75} h={0.4} fill={s(2) ? (e.gold.includes(c) ? FILLS.ok : FILLS.bad) : FILLS.neu} text={c} size={0.12} />)}
      {s(3) && <Hbar x0={-3.8} y={0.0} len={e.prec * 3} h={0.28} color={COL.blu} text={d3(e.prec)} label="precision" lx={-3.9} />}
      {s(4) && <Hbar x0={-3.8} y={-0.5} len={e.rec * 3} h={0.28} color={COL.org} text="1" label="recall" lx={-3.9} />}
      {s(5) && <Hbar x0={-3.8} y={-1.0} len={e.faith * 3} h={0.28} color={COL.grn} text="1" label="faithful" lx={-3.9} />}
      {s(6) && <Cap x={-2.3} y={-1.5} color={COL.grn}>answer right (a reader says)</Cap>}
    </group>
  );
}
function EvalGenPic() {
  const s = useRow();
  const tint = (v: number) => (v >= 1 ? FILLS.ok : v === 0 ? FILLS.bad : FILLS.neu);
  return (
    <group>
      {s(0) && <Tab x={-4.7} top={1.5} cols={['precision', 'recall', 'faithful', 'right']} lw={0.7} cw={0.85} ch={0.33} size={0.105}
        rows={[...EV.map((e, i) => ({ label: `q${i + 1}`, cells: [{ t: d3(e.prec) || '0', fill: FILLS.neu }, { t: String(e.rec), fill: tint(e.rec) }, { t: d3(e.faith) === '1.000' ? '1' : d3(e.faith), fill: tint(e.faith) }, { t: e.correct ? 'yes' : 'no', fill: e.correct ? FILLS.ok : FILLS.bad }] })),
          { label: 'mean', cells: [{ t: d3(EV_MEAN.prec), fill: FILLS.blu }, { t: d3(EV_MEAN.rec), fill: FILLS.blu }, { t: d3(EV_MEAN.faith), fill: FILLS.blu }, { t: `${EV.filter((e) => e.correct).length}/6`, fill: FILLS.blu }] }]} />}
      {s(2) && <Cap x={-2.5} y={-1.1} color={COL.red} size={0.1}>q5: recall 0, answer made up</Cap>}
      {s(3) && <Cap x={-2.5} y={-1.4} color={COL.amb} size={0.1}>q2: faithful and wrong</Cap>}
    </group>
  );
}
export const evalDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Question 6: precision, recall and faithfulness', name: '1 one question', title: 'scoring one question', tone: 'amber', note: 'green = relevant chunk, red = not relevant; keyword search over the six chunks', rows: r11h, Pic: EvalPic },
  { k: 'gen', cap: '2 · The general view: six questions, four scores', name: '2 six questions', title: 'which stage failed', tone: 'violet', note: 'retrieval scores are computed; faithful and right are a reader\'s verdicts (assumed)', rows: r11g, Pic: EvalGenPic },
];

/* ================= 12. the seeded sweep ================= */
function CutPic() {
  const s = useRow(), u = 0.2, x0 = -4.5, starts = [0, 4, 8, 12];
  return (
    <group>
      {starts.map((st, i) => s(2) && (
        <group key={st}>
          <R x={x0} y={1.3 - i * 0.42 - 0.13} w={16 * u} h={0.26} color="#f1f5f9" z={0.04} />
          <R x={x0 + st * u} y={1.3 - i * 0.42 - 0.13} w={8 * u} h={0.26} color={st + 8 <= 16 ? COL.grn : COL.red} opacity={0.8} z={0.07} />
          <Label position={[x0 + 21 * u, 1.3 - i * 0.42, 0.1]} size={0.1} color={st + 8 <= 16 ? COL.grn : COL.red} anchorX="left">{st + 8 <= 16 ? `start ${st}: whole` : `start ${st}: cut`}</Label>
        </group>
      ))}
      {s(2) && <Seg a={[x0 + 16 * u, 1.55]} b={[x0 + 16 * u, -0.3]} color={COL.slate} width={2} dashed z={0.12} />}
      {s(2) && <Cap x={x0 + 8 * u} y={1.62} color={COL.slate} size={0.1}>one 16-word chunk</Cap>}
      {[16, 32, 64, 128].map((z, i) => (s(i + 3 > 5 ? 5 : i + 3) && (i < 2 || s(5)) ? <Hbar key={z} x0={-3.7} y={-0.7 - i * 0.36} len={intactShare(z) * 3} h={0.24} color={COL.blu} text={d3(intactShare(z))} label={`size ${z}`} lx={-3.8} /> : null))}
    </group>
  );
}
const cell = (v: number) => ({ t: d3(v), fill: blue((v - 0.7) / 0.3) });
function GridPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Tab x={-4.7} top={1.5} cols={KS.map((k) => `k=${k}`)} lw={1.35} cw={0.58} ch={0.28} size={0.095}
        rows={GRID.map((g) => ({ label: `size ${g.size}${g.overlap ? ` +${g.overlap} ov` : ''}`, cells: g.recall.map((r) => cell(r.m)) }))} />}
      {s(1) && <Cap x={-2.0} y={-1.4} color={COL.slate} size={0.1}>mean recall over 10 seeded worlds</Cap>}
    </group>
  );
}
function CostPic() {
  const s = useRow();
  const rows = [{ size: 240, o: 0, l: 'size 240', c: COL.slate, at: 1 }, { size: 128, o: 0, l: 'size 128', c: COL.blu, at: 2 }, { size: 32, o: 8, l: 'size 32 + 8', c: COL.org, at: 3 }];
  const k = 3.0 / 480;
  return (
    <group>
      {s(0) && <Cap x={-2.5} y={1.62} color={COL.slate}>words sent at k = 2</Cap>}
      {rows.map((r, i) => s(r.at) && <Hbar key={r.l} x0={-3.7} y={1.1 - i * 0.55} len={2 * r.size * k} h={0.3} color={r.c} text={`${2 * r.size} · ${d3(GRID.find((g) => g.size === r.size && g.overlap === r.o)!.recall[1].m)}`} label={r.l} lx={-3.8} />)}
      {s(4) && <Cap x={-2.5} y={-0.8} color={COL.org} size={0.1}>same recall, 7.5 times fewer words</Cap>}
      {s(6) && <Cap x={-2.5} y={-1.3} color={COL.red} size={0.1}>word matching only: no dense, no reranker</Cap>}
    </group>
  );
}
export const sweepDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Where a chunk boundary falls', name: '1 boundaries', title: 'a ceiling worked by hand', tone: 'amber', note: 'a fact is 8 words; the chunk is 16; green = whole inside, red = cut by the boundary', rows: r12h, Pic: CutPic },
  { k: 'grid', cap: '2 · Measured recall, chunk size against k', name: '2 the grid', title: 'ten seeded worlds', tone: 'violet', note: 'rows: chunk size (words) and overlap; columns: how many chunks are returned', rows: r12g, Pic: GridPic },
  { k: 'cost', cap: '3 · Recall against the words sent', name: '3 cost', title: 'what each recall costs', tone: 'teal', note: 'words sent to the model = k × chunk size', rows: r12c, Pic: CostPic },
];

export const FailMovie = () => <Story defs={failDefs} />;
export const EvalMovie = () => <Story defs={evalDefs} />;
export const SweepMovie = () => <Story defs={sweepDefs} />;
