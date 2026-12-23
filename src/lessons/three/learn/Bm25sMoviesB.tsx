/**
 * BM25 story movies, part 2: length normalisation, the full score of every document, BM25 against TF-IDF ranking, tuning k1 and b.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: bm25sStoryData.ts.
 */
import { AT, Axes, Cap, Chips, COL, HBars, Label, Node, Poly, R, Seg, Story, Tbl, sp, tt, useRow, Col, DCOL, type SceneDef, type Bx } from './Bm25sKit';
import {
  AVG, B, BM, BM_ORDER, BM_RANK, BM_T, BS, DOCS, GRID, GRID_B, GRID_K1, ID, IDF, K1, K1_SPAM, LEN, LENX, LEN_CURVE, NAME, QUERY, SAT, TF, TFIDF, TFIDF_ORDER, TFIDF_RANK, bm25, f2, f3, kk, norm, tfPart,
} from './bm25sStoryData';

/* ================= 6. length normalisation ================= */
const L = LENX[1];
const rowsLenHand = [
  '"panel" once in d1 and once in d4',
  `d1: dl = ${LEN[0]}, 1 − ${B} + ${B} × ${LEN[0]}/${f2(AVG)} = ${f3(L.nShort)}`,
  `K = ${K1} × ${f3(L.nShort)} = ${f3(L.kShort)}`,
  <>{`part = 1 × 2.2 / (1 + ${f3(L.kShort)}) = `}{sp(COL.blu, f3(L.short))}</>,
  `d4: dl = ${LEN[3]}, 1 − ${B} + ${B} × ${LEN[3]}/${f2(AVG)} = ${f3(L.nLong)}`,
  `K = ${K1} × ${f3(L.nLong)} = ${f3(L.kLong)}`,
  <>{`part = 1 × 2.2 / (1 + ${f3(L.kLong)}) = `}{sp(COL.org, f3(L.long))}</>,
  `same count, the short page earns ${f2(L.short / L.long)}× more`,
];
function LenHandPic() {
  const { t, on } = useRow();
  return (
    <group>
      <Label position={[-4.9, 1.7, 0.1]} size={0.12} color={COL.slate} anchorX="left">d1 (4 words)</Label>
      <Chips words={DOCS[0]} x={-4.9} y={1.35} h={0.28} k={0.075} size={0.105} col={(i) => (DOCS[0][i] === 'panel' ? COL.blu : COL.slate)} />
      <Label position={[-4.9, 0.95, 0.1]} size={0.12} color={COL.slate} anchorX="left">d4 (25 words)</Label>
      {[0, 7, 13, 19].map((a, li) => <Chips key={li} words={DOCS[3].slice(a, [7, 13, 19, 25][li])} x={-4.9} y={0.6 - li * 0.3} h={0.25} k={0.075} size={0.095} col={(i) => (DOCS[3][i + a] === 'panel' ? COL.blu : COL.slate)} />)}
      <HBars x={-4.9} top={-0.75} w={5.4} max={1.6} bh={0.32} gap={0.18} size={0.13} labW={1.5}
        items={[{ label: 'd1 tf part', v: L.short, text: f3(L.short), color: COL.blu }, { label: 'd4 tf part', v: L.long, text: f3(L.long), color: COL.org }]}
        show={(i) => (i === 0 ? tt(t, AT(3), AT(3) + 0.7) : tt(t, AT(6), AT(6) + 0.7))} />
      {on(7) && <Cap y={-1.75} x={-2.0} size={0.13} color={COL.red}>a long page mentions everything once; a short one meant it</Cap>}
    </group>
  );
}
const rowsLenB = [
  'same two pages, three values of b',
  `b = 0: K = ${f3(LENX[0].kShort)} for both: ${f3(LENX[0].short)} and ${f3(LENX[0].long)}`,
  `b = 0.75: ${f3(LENX[1].short)} for d1, ${f3(LENX[1].long)} for d4`,
  `b = 1: ${f3(LENX[2].short)} for d1, ${f3(LENX[2].long)} for d4`,
  'b = 0 ignores length; b = 1 divides by it fully',
];
const LB: Bx = { x0: -4.5, y0: -1.2, w: 5.6, h: 2.7, xr: [0, 3], yr: [0, 1.7] };
function LenBPic() {
  const { on } = useRow();
  return (
    <group>
      <Axes b={LB} title="tf part of one mention, by b" yt={[0, 0.5, 1, 1.5]} ts={0.1} />
      {BS.map((b, i) => (on(1 + i) ? (
        <group key={b}>
          <Col x={LB.x0 + ((i + 0.3) / 3) * LB.w} y0={LB.y0} w={0.42} h={(LENX[i].short / 1.7) * LB.h} color="#93c5fd" text={f2(LENX[i].short)} />
          <Col x={LB.x0 + ((i + 0.7) / 3) * LB.w} y0={LB.y0} w={0.42} h={(LENX[i].long / 1.7) * LB.h} color="#fdba74" text={f2(LENX[i].long)} />
          <Label position={[LB.x0 + ((i + 0.5) / 3) * LB.w, LB.y0 - 0.17, 0.1]} size={0.13} color={COL.slate}>{`b = ${b}`}</Label>
        </group>) : null))}
      {on(4) && <Label position={[-2.0, -1.75, 0.2]} size={0.12} color={COL.slate}>blue d1 (4 words), orange d4 (25 words)</Label>}
    </group>
  );
}
const LC: Bx = { x0: -4.5, y0: -1.2, w: 5.6, h: 2.7, xr: [0, 40], yr: [0, 2.0] };
const rowsLenC = [
  'one mention, every document length',
  'dashed line: avgdl 9.5 (norm = 1)',
  `b = 0: flat at ${f3(LENX[0].short)}`,
  `b = 0.75: falls from ${f3(tfPart(1, 1, K1, 0.75))} at 1 word`,
  `b = 1: falls fastest, ${f3(tfPart(1, 40, K1, 1))} at 40 words`,
];
function LenCurvePic() {
  const { on } = useRow();
  return (
    <group>
      <Axes b={LC} title="tf part (count 1) against document length (words)" xt={[0, 10, 20, 30, 40]} yt={[0, 0.5, 1, 1.5]} ts={0.11}>
        {BS.map((b, i) => (on(2 + i) || (i === 0 && on(2)) ? <Poly key={b} b={LC} xy={LEN_CURVE(b)} color={[COL.slate, COL.blu, COL.org][i]} width={2.8} /> : null))}
        {on(1) && <Poly b={LC} xy={[[AVG, 0], [AVG, 2.0]]} color={COL.red} width={1.5} />}
      </Axes>
      {DOCS.map((d, i) => (on(4) ? <Node key={i} x={LC.x0 + (d.length / 40) * LC.w} y={LC.y0 + (tfPart(1, d.length) / 2.0) * LC.h} w={0.14} h={0.14} color={DCOL[i]} fill={DCOL[i]} /> : null))}
      {on(4) && <Label position={[-2.0, -1.75, 0.1]} size={0.115} color={COL.slate}>dots: the six documents at b = 0.75</Label>}
    </group>
  );
}
export const lenDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One mention in a short page and a long page', name: '1 by hand', title: 'length, by hand', tone: 'rose', rows: rowsLenHand, Pic: LenHandPic },
  { k: 'b', cap: '2 · The same pages for b = 0, 0.75, 1', name: '2 three b', title: 'three values of b', tone: 'amber', rows: rowsLenB, Pic: LenBPic },
  { k: 'curve', cap: '3 · Every length at once', name: '3 curve', title: 'the length curve', tone: 'teal', rows: rowsLenC, Pic: LenCurvePic },
];

/* ================= 7. the full score ================= */
const T1 = BM_T[0];
const rowsScoreHand = [
  'score = Σ over query words: idf × tf part',
  `d1: dl ${LEN[0]}, "solar" 1, "panel" 1`,
  `tf part (count 1, dl ${LEN[0]}) = ${f3(tfPart(1, LEN[0]))} for both words`,
  `solar: ${f3(IDF[0])} × ${f3(tfPart(1, LEN[0]))} = ${f3(T1[0])}`,
  `panel: ${f3(IDF[1])} × ${f3(tfPart(1, LEN[0]))} = ${f3(T1[1])}`,
  <>{`score(d1) = ${f3(T1[0])} + ${f3(T1[1])} = `}{sp(COL.blu, f3(BM[0]))}</>,
];
function ScoreHandPic() {
  const { t, on } = useRow();
  const W = 4.4, sc = (v: number) => (v / 1.4) * W;
  return (
    <group>
      <Label position={[-4.9, 1.5, 0.1]} size={0.13} color={COL.slate} anchorX="left">the score is a stack of one slice per query word</Label>
      {on(3) && <R x={-4.5} y={0.6} w={sc(T1[0]) * tt(t, AT(3), AT(3) + 0.7)} h={0.5} color="#fdba74" z={0.06} />}
      {on(3) && <Label position={[-4.5 + sc(T1[0]) / 2, 0.85, 0.2]} size={0.11} color={COL.ink}>{`solar ${f3(T1[0])}`}</Label>}
      {on(4) && <R x={-4.5 + sc(T1[0])} y={0.6} w={sc(T1[1]) * tt(t, AT(4), AT(4) + 0.7)} h={0.5} color="#93c5fd" z={0.06} />}
      {on(4) && <Label position={[-4.5 + sc(T1[0]) + sc(T1[1]) / 2, 0.85, 0.2]} size={0.11} color={COL.ink}>{`panel ${f3(T1[1])}`}</Label>}
      {on(5) && <Label position={[-4.5 + sc(BM[0]) + 0.15, 0.85, 0.2]} size={0.14} color={COL.blu} anchorX="left">{`= ${f3(BM[0])}`}</Label>}
      <Label position={[-4.9, 0.85, 0.1]} size={0.13} color={COL.ink} anchorX="left">d1</Label>
      {on(5) && <Chips words={DOCS[0]} x={-4.5} y={-0.2} h={0.3} k={0.09} size={0.12} col={(i) => (QUERY.includes(DOCS[0][i]) ? COL.blu : COL.slate)} />}
    </group>
  );
}
const rowsScoreAll = ID.map((id, i) => (TF[i][0] + TF[i][1] === 0 ? `${id}: no query word, 0` : `${id}: ${f3(BM_T[i][0])} + ${f3(BM_T[i][1])} = ${f3(BM[i])}`));
function ScoreAllPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.9} top={1.55} cw={[1.4, 0.55, 0.55, 0.6, 0.95, 0.95, 0.85]} ch={0.36} size={0.12} headSize={0.1} head={['document', 'dl', 'solar', 'panel', 'solar term', 'panel term', 'score']}
        rows={DOCS.map((_d, i) => [`${ID[i]} ${NAME[i]}`, LEN[i], TF[i][0], TF[i][1], f3(BM_T[i][0]), f3(BM_T[i][1]), f3(BM[i])])} show={(i) => on(i)}
        fill={(_, j) => (j === 6 ? '#dbeafe' : '#f8fafc')} color={(_i, j) => (j === 6 ? COL.blu : undefined)} />
      <Cap y={-1.0} x={-2.0} size={0.12}>idf: solar 0.241, panel 0.693. d6 matches nothing, so 0.</Cap>
    </group>
  );
}
export const scoreDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The full score of d1, term by term', name: '1 d1 by hand', title: 'score of d1', rows: rowsScoreHand, Pic: ScoreHandPic },
  { k: 'all', cap: '2 · Every document', name: '2 all six', title: 'all six scores', tone: 'teal', rows: rowsScoreAll, Pic: ScoreAllPic },
];

/* ================= 8. the ranking, against TF-IDF ================= */
const rowsRankHand = [
  'the spam page d3: "solar" eight times',
  `TF-IDF: 8 × ${f3(Math.log(6 / 5))} = ${f3(TFIDF[2])}, rank ${TFIDF_RANK[2]}`,
  `BM25: ${f3(IDF[0])} × ${f3(SAT.part)} = ${f3(BM[2])}`,
  `the short guide d1 scores ${f3(BM[0])}`,
  `d3 falls from rank ${TFIDF_RANK[2]} to rank ${BM_RANK[2]}`,
  <>{'d4, the long page, climbs from a tie to rank '}{sp(COL.grn, String(BM_RANK[3]))}</>,
];
function RankHandPic() {
  const { t } = useRow();
  return (
    <group>
      <HBars x={-4.9} top={1.5} w={5.4} max={1.6} bh={0.3} gap={0.14} size={0.12} labW={1.9}
        items={[
          { label: 'd3 TF-IDF', v: TFIDF[2], text: f3(TFIDF[2]), color: COL.slate }, { label: 'd3 BM25', v: BM[2], text: f3(BM[2]), color: COL.org },
          { label: 'd1 TF-IDF', v: TFIDF[0], text: f3(TFIDF[0]), color: COL.slate }, { label: 'd1 BM25', v: BM[0], text: f3(BM[0]), color: COL.blu },
          { label: 'd4 TF-IDF', v: TFIDF[3], text: f3(TFIDF[3]), color: COL.slate }, { label: 'd4 BM25', v: BM[3], text: f3(BM[3]), color: COL.grn },
        ]}
        show={(i) => tt(t, [AT(1), AT(2), AT(3), AT(3), AT(5), AT(5)][i], [AT(1), AT(2), AT(3), AT(3), AT(5), AT(5)][i] + 0.6)} />
    </group>
  );
}
const rowsRankCmp = [
  `TF-IDF order: ${TFIDF_ORDER.map((i) => ID[i]).join(' ')} (d1, d2, d4 tied)`,
  `BM25 order: ${BM_ORDER.map((i) => ID[i]).join(' ')}`,
  'd3 drops three places',
  'the tie is broken: shorter pages first',
  'both put d6 last: no query word',
];
function RankCmpPic() {
  const { on } = useRow();
  const y = (r: number) => 1.45 - r * 0.46;
  return (
    <group>
      <Label position={[-3.6, 1.95, 0.1]} size={0.13} color={COL.slate}>raw TF-IDF</Label>
      <Label position={[-0.2, 1.95, 0.1]} size={0.13} color={COL.slate}>BM25</Label>
      {TFIDF_ORDER.map((d, r) => <Node key={`l${d}`} x={-3.6} y={y(r)} w={1.5} h={0.34} label={`${ID[d]} ${NAME[d]}`} color={DCOL[d]} size={0.115} />)}
      {on(1) && BM_ORDER.map((d, r) => <Node key={`r${d}`} x={-0.2} y={y(r)} w={1.5} h={0.34} label={`${ID[d]} ${NAME[d]}`} color={DCOL[d]} size={0.115} />)}
      {on(2) && ID.map((_, d) => <Seg key={d} a={[-2.85, y(TFIDF_ORDER.indexOf(d))]} b={[-0.95, y(BM_ORDER.indexOf(d))]} color={DCOL[d]} width={d === 2 ? 3.5 : 1.8} />)}
    </group>
  );
}
export const rankDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The spam page and the long page, by hand', name: '1 by hand', title: 'spam and long page', tone: 'rose', rows: rowsRankHand, Pic: RankHandPic },
  { k: 'cmp', cap: '2 · The two rankings side by side', name: '2 side by side', title: 'TF-IDF against BM25', tone: 'teal', rows: rowsRankCmp, Pic: RankCmpPic },
];

/* ================= 9. tuning k1 and b ================= */
const rowsTuneHand = [
  'move k1 and watch d3 (spam) and d1 (guide)',
  ...[0.5, 1.2, 3].map((k1) => { const r = K1_SPAM.find((o) => o.k1 === k1)!; return `k1 = ${k1}: d3 ${f3(r.spam)}, d1 ${f3(r.short)}`; }),
  'the spam score climbs, the guide climbs less',
  `at k1 = 2, b = ${B}, d3 ranks ${GRID[1][2].spamRank}th, above d4`,
];
const TB: Bx = { x0: -4.5, y0: -1.2, w: 5.6, h: 2.7, xr: [0, 5], yr: [0, 1.6] };
const kcurve = (i: number): [number, number][] => Array.from({ length: 51 }, (_, n) => { const k1 = 0.1 + (n * 4.9) / 50; return [k1, bm25(i, k1)] as [number, number]; });
function TuneHandPic() {
  const { on } = useRow();
  return (
    <group>
      <Axes b={TB} title="score against k1 (b = 0.75)" xl="k1" xt={[0, 1, 2, 3, 4, 5]} yt={[0, 0.5, 1, 1.5]} ts={0.11}>
        <Poly b={TB} xy={kcurve(0)} color={COL.blu} width={2.8} />
        {on(1) && <Poly b={TB} xy={kcurve(2)} color={COL.org} width={2.8} />}
        {on(1) && <Poly b={TB} xy={kcurve(3)} color={COL.grn} width={2.8} />}
        {on(1) && <Poly b={TB} xy={[[1.2, 0], [1.2, 1.6]]} color={COL.red} width={1.2} />}
      </Axes>
      <Label position={[0.45, TB.y0 + (bm25(0, 5) / 1.6) * TB.h + 0.05, 0.2]} size={0.12} color={COL.blu} anchorX="left">d1 guide</Label>
      <Label position={[0.45, TB.y0 + (bm25(2, 5) / 1.6) * TB.h + 0.05, 0.2]} size={0.12} color={COL.org} anchorX="left">d3 spam</Label>
      <Label position={[0.45, TB.y0 + (bm25(3, 5) / 1.6) * TB.h - 0.2, 0.2]} size={0.12} color={COL.grn} anchorX="left">d4 long</Label>
      {on(1) && <Label position={[TB.x0 + (1.2 / 5) * TB.w + 0.08, TB.y0 + 0.12, 0.2]} size={0.11} color={COL.red} anchorX="left">default 1.2</Label>}
    </group>
  );
}
const rowsTuneGrid = [
  'rows b, columns k1: BM25 order',
  'b = 0: lengths ignored; d4 stays third',
  `b = 0.75, k1 ≤ 1.2: spam d3 is ${GRID[1][1].spamRank}th`,
  `k1 = 2 with b above 0: d3 passes d4`,
  'defaults 1.2, 0.75: a start, not a law',
  'pick on judged queries, not by eye',
];
function TuneGridPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-3.7} top={1.4} cw={[1.4, 1.4, 1.4]} ch={0.6} size={0.12} head={GRID_K1.map((k) => `k1 = ${k}`)} side={GRID_B.map((b) => `b = ${b}`)}
        rows={GRID.map((row) => row.map((c) => c.ord.map((i) => ID[i].slice(1)).join(' ')))} show={(i) => on(1 + i)}
        fill={(i, j) => (GRID[i][j].spamRank === 3 ? '#fed7aa' : '#f8fafc')} />
      {on(3) && <Cap y={-0.7} x={-1.5} size={0.12} color={COL.org}>orange: spam d3 climbs to third</Cap>}
      <Cap y={-1.1} x={-1.5} size={0.11}>cells list document numbers, best first</Cap>
    </group>
  );
}
export const tuneDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Three values of k1 on two documents', name: '1 by hand', title: 'k1 on d3 and d1', tone: 'rose', rows: rowsTuneHand, Pic: TuneHandPic },
  { k: 'grid', cap: '2 · Nine settings of k1 and b', name: '2 the grid', title: 'k1 and b together', tone: 'amber', rows: rowsTuneGrid, Pic: TuneGridPic },
];

export const LenMovie = () => <Story defs={lenDefs} />;
export const ScoreMovie = () => <Story defs={scoreDefs} />;
export const RankMovie = () => <Story defs={rankDefs} />;
export const TuneMovie = () => <Story defs={tuneDefs} />;
void [kk, norm];
