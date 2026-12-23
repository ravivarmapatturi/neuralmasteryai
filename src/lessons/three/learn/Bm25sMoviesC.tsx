/**
 * BM25 story movies, part 3: fields (BM25F), hybrid with a dense retriever (score fusion and reciprocal rank fusion), the summary board.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: bm25sStoryData.ts.
 */
import { AT, Arr, Cap, Chips, COL, HBars, Label, Node, Seg, Story, Tbl, sp, tt, useRow, DCOL, type SceneDef } from './Bm25sKit';
import {
  ALPHA, BM, BM_MM, BM_ORDER, BM_RANK, DENSE, DENSE_MM, DENSE_RANK, FIELDS, FUSE, FUSE_ORDER, FUSE_RANK, F_A, F_B, GLUED, ID, IDF, K1, NAME, PAGES, RRF, RRF_K, RRF_ORDER, RRF_RANK, f2, f3, rrf,
} from './bm25sStoryData';

const f5 = (v: number) => f2(v, 5);

/* ================= 10. fields: BM25F ================= */
const rowsFHand = [
  `two fields: title (weight ${FIELDS.wT}) and body (weight ${FIELDS.wB}); made-up page A`,
  `"panel" is in the title once; title has ${PAGES[0].lT} words, average ${FIELDS.avgT}`,
  `title norm: 1 − ${FIELDS.bT} + ${FIELDS.bT} × ${PAGES[0].lT}/${FIELDS.avgT} = ${f3(F_A.nT)}`,
  `weighted count: ${FIELDS.wT} × 1 / ${f3(F_A.nT)} = ${f3(F_A.cT)}`,
  'body has no "panel": adds 0',
  `tf part: ${f3(F_A.tfp)} × ${f2(K1 + 1)} / (${f3(F_A.tfp)} + ${K1}) = ${f3(F_A.part)}`,
  <>{`score = ${f3(IDF[1])} × ${f3(F_A.part)} = `}{sp(COL.blu, f3(F_A.score))}</>,
];
function FHandPic() {
  const { on } = useRow();
  return (
    <group>
      <Label position={[-4.9, 1.7, 0.1]} size={0.13} color={COL.slate} anchorX="left">page A: one title, one body</Label>
      <Node x={-3.5} y={1.15} w={2.6} h={0.45} label="title: solar panel guide" color={COL.blu} size={0.13} />
      <Node x={-3.5} y={0.45} w={2.6} h={0.45} label={`body: ${PAGES[0].lB} words, no "panel"`} color={COL.slate} size={0.12} />
      {on(3) && <Arr a={[-2.1, 1.15]} b={[-1.5, 1.15]} color={COL.blu} width={2.5} />}
      {on(3) && <Node x={-0.85} y={1.15} w={1.1} h={0.45} label={`× ${FIELDS.wT} → ${f2(F_A.cT)}`} color={COL.blu} size={0.12} />}
      {on(4) && <Node x={-0.85} y={0.45} w={1.1} h={0.45} label="0" color={COL.slate} size={0.13} />}
      {on(5) && <Cap y={-0.3} x={-2.4} size={0.13} color={COL.blu}>add the weighted counts first, then saturate once</Cap>}
      {on(6) && <Cap y={-0.8} x={-2.4} size={0.13}>{`score ${f3(F_A.score)}`}</Cap>}
    </group>
  );
}
const rowsFCmp = [
  `page B: "panel" twice in the body, norm ${f3(F_B.nB)}`,
  `weighted count 2 / ${f3(F_B.nB)} = ${f3(F_B.tfp)}, part ${f3(F_B.part)}`,
  `B scores ${f3(IDF[1])} × ${f3(F_B.part)} = ${f3(F_B.score)}`,
  `A (title hit) ${f3(F_A.score)} beats B ${f3(F_B.score)}`,
  `glued into one field B wins: ${f3(GLUED[1].score)} against ${f3(GLUED[0].score)}`,
  'weights are chosen, then tuned on judged queries',
];
function FCmpPic() {
  const { t } = useRow();
  return (
    <group>
      <HBars x={-4.9} top={1.5} w={5.4} max={1.3} bh={0.32} gap={0.22} size={0.13} labW={2.3}
        items={[
          { label: 'A, fields (BM25F)', v: F_A.score, text: f3(F_A.score), color: COL.blu }, { label: 'B, fields (BM25F)', v: F_B.score, text: f3(F_B.score), color: COL.org },
          { label: 'A, glued together', v: GLUED[0].score, text: f3(GLUED[0].score), color: '#93c5fd' }, { label: 'B, glued together', v: GLUED[1].score, text: f3(GLUED[1].score), color: '#fdba74' },
        ]}
        show={(i) => tt(t, [AT(2), AT(2), AT(4), AT(4)][i], [AT(2), AT(2), AT(4), AT(4)][i] + 0.7)} />
    </group>
  );
}
export const fieldDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One made-up page with a title hit, by hand', name: '1 by hand', title: 'BM25F, by hand', tone: 'rose', rows: rowsFHand, Pic: FHandPic },
  { k: 'cmp', cap: '2 · Fields against one glued field', name: '2 compare', title: 'two pages, two ways', tone: 'amber', rows: rowsFCmp, Pic: FCmpPic },
];

/* ================= 11. hybrid ================= */
const mmRow = (i: number) => [BM[i], BM_MM[i], DENSE[i], DENSE_MM[i]];
const rowsFuseHand = [
  'BM25 scores run 0 to 1.22; cosines 0.30 to 0.83',
  `min-max squeezes each to 0..1: (x − min) / (max − min)`,
  `d1 BM25: ${f3(mmRow(0)[0])} → ${f3(mmRow(0)[1])}`,
  `d1 dense: (${f2(DENSE[0])} − 0.30) / (0.83 − 0.30) = ${f3(mmRow(0)[3])}`,
  `fused = ${ALPHA} × ${f3(mmRow(0)[1])} + ${ALPHA} × ${f3(mmRow(0)[3])} = ${f3(FUSE[0])}`,
  <>{`d2: ${ALPHA} × ${f3(BM_MM[1])} + ${ALPHA} × ${f3(DENSE_MM[1])} = `}{sp(COL.blu, f3(FUSE[1]))}</>,
];
function FuseHandPic() {
  const { t } = useRow();
  return (
    <group>
      <Label position={[-4.9, 1.65, 0.1]} size={0.12} color={COL.slate} anchorX="left">dense similarities are made-up numbers from an imagined embedding model</Label>
      <HBars x={-4.9} top={1.3} w={5.4} max={1.3} bh={0.28} gap={0.14} size={0.12} labW={1.9}
        items={[
          { label: 'd1 BM25 (scaled)', v: BM_MM[0], text: f3(BM_MM[0]), color: COL.blu }, { label: 'd1 dense (scaled)', v: DENSE_MM[0], text: f3(DENSE_MM[0]), color: COL.vio },
          { label: 'd1 fused', v: FUSE[0], text: f3(FUSE[0]), color: COL.grn }, { label: 'd2 fused', v: FUSE[1], text: f3(FUSE[1]), color: '#86efac' },
        ]}
        show={(i) => tt(t, [AT(2), AT(3), AT(4), AT(5)][i], [AT(2), AT(3), AT(4), AT(5)][i] + 0.7)} />
    </group>
  );
}
const rowsRrfHand = [
  `RRF(d) = Σ over lists 1 / (k + rank), k = ${RRF_K}`,
  `d2: BM25 rank ${BM_RANK[1]}, dense rank ${DENSE_RANK[1]}`,
  `1 / (${RRF_K} + ${BM_RANK[1]}) = ${f5(1 / (RRF_K + BM_RANK[1]))}`,
  `1 / (${RRF_K} + ${DENSE_RANK[1]}) = ${f5(1 / (RRF_K + DENSE_RANK[1]))}`,
  <>{`RRF(d2) = `}{sp(COL.blu, f5(RRF[1]))}</>,
  `d1: ranks ${BM_RANK[0]} and ${DENSE_RANK[0]}: ${f5(1 / (RRF_K + 1))} + ${f5(1 / (RRF_K + 3))} = ${f5(RRF[0])}`,
  'only ranks are used, so scales never matter',
];
function RrfHandPic() {
  const { on } = useRow();
  const bmO = BM_ORDER, dO = [...ID.keys()].sort((a, b) => DENSE_RANK[a] - DENSE_RANK[b]);
  const y = (r: number) => 1.45 - r * 0.42;
  return (
    <group>
      <Label position={[-3.6, 1.95, 0.1]} size={0.13} color={COL.slate}>BM25 list</Label>
      <Label position={[-0.2, 1.95, 0.1]} size={0.13} color={COL.slate}>dense list</Label>
      {bmO.map((d, r) => <Node key={`b${d}`} x={-3.6} y={y(r)} w={1.5} h={0.32} label={`${r + 1}. ${ID[d]} ${NAME[d]}`} color={DCOL[d]} size={0.11} />)}
      {dO.map((d, r) => <Node key={`d${d}`} x={-0.2} y={y(r)} w={1.5} h={0.32} label={`${r + 1}. ${ID[d]} ${NAME[d]}`} color={DCOL[d]} size={0.11} />)}
      {on(1) && [1, 0].map((d) => <Seg key={d} a={[-2.85, y(bmO.indexOf(d))]} b={[-0.95, y(dO.indexOf(d))]} color={DCOL[d]} width={3} />)}
    </group>
  );
}
const rowsHybAll = ID.map((id, i) => `${id}: RRF ${f5(RRF[i])}, rank ${RRF_RANK[i]}; fused ${f3(FUSE[i])}, rank ${FUSE_RANK[i]}`);
function HybAllPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.9} top={1.55} cw={[1.45, 0.7, 0.7, 0.9, 0.95, 0.95]} ch={0.36} size={0.115} headSize={0.095} head={['document', 'BM25', 'dense', 'fused', 'RRF', 'RRF rank']}
        rows={ID.map((_, i) => [`${ID[i]} ${NAME[i]}`, `#${BM_RANK[i]}`, `#${DENSE_RANK[i]}`, f3(FUSE[i]), f5(RRF[i]), `#${RRF_RANK[i]}`])} show={(i) => on(i)}
        fill={(i, j) => (j === 5 && RRF_RANK[i] === 1 ? '#bbf7d0' : j === 3 && FUSE_RANK[i] === 1 ? '#bbf7d0' : '#f8fafc')} />
      <Cap y={-1.0} x={-2.0} size={0.12}>{`fusion order: ${FUSE_ORDER.map((i) => ID[i]).join(' ')}; RRF order: ${RRF_ORDER.map((i) => ID[i]).join(' ')}`}</Cap>
      <Cap y={-1.35} x={-2.0} size={0.115}>two sensible fusions can disagree on the top two</Cap>
    </group>
  );
}
export const hybridDefs: SceneDef[] = [
  { k: 'fuse', cap: '1 · Score fusion of two retrievers, by hand', name: '1 score fusion', title: 'score fusion, by hand', tone: 'rose', rows: rowsFuseHand, Pic: FuseHandPic },
  { k: 'rrf', cap: '2 · Reciprocal rank fusion, by hand', name: '2 RRF', title: 'RRF, by hand', tone: 'rose', rows: rowsRrfHand, Pic: RrfHandPic },
  { k: 'all', cap: '3 · All six documents, both fusions', name: '3 all six', title: 'both fusions', tone: 'teal', rows: rowsHybAll, Pic: HybAllPic },
];

/* ================= 12. summary board ================= */
const rowsBoard = [
  `idf: solar ${f3(IDF[0])}, panel ${f3(IDF[1])}`,
  `tf part ceiling k1 + 1 = ${f2(K1 + 1)}`,
  'long pages: divide by 1 − b + b · dl/avgdl',
  `BM25 order: ${BM_ORDER.map((i) => ID[i]).join(' ')}`,
  `RRF with dense: ${RRF_ORDER.map((i) => ID[i]).join(' ')}`,
];
function BoardPic() {
  const { on } = useRow();
  const xs = [-4.8, -3.45, -2.1, -0.75];
  const labs = ['idf', 'tf part', 'length', 'sum'];
  return (
    <group>
      <Label position={[-1.5, 1.7, 0.1]} size={0.14} color={COL.slate}>one BM25 term, left to right</Label>
      {xs.map((x, i) => (on(i) ? <Node key={i} x={x + 0.5} y={0.8} w={1.05} h={0.5} label={labs[i]} color={DCOL[i]} size={0.13} /> : null))}
      {xs.slice(0, 3).map((x, i) => (on(i + 1) ? <Arr key={i} a={[x + 1.04, 0.8]} b={[xs[i + 1] - 0.04, 0.8]} color="#94a3b8" width={2} /> : null))}
      {on(3) && <Chips words={BM_ORDER.map((i) => ID[i])} x={-4.4} y={-0.2} color={COL.blu} size={0.14} />}
      {on(3) && <Label position={[-4.4, -0.65, 0.1]} size={0.12} color={COL.blu} anchorX="left">BM25 ranking</Label>}
      {on(4) && <Chips words={RRF_ORDER.map((i) => ID[i])} x={-4.4} y={-1.2} color={COL.grn} size={0.14} />}
      {on(4) && <Label position={[-4.4, -1.65, 0.1]} size={0.12} color={COL.grn} anchorX="left">after fusing with the dense list</Label>}
    </group>
  );
}
export const boardDefs: SceneDef[] = [{ k: 'board', cap: 'The pieces of BM25 and what we ranked', name: 'the board', title: 'BM25 in one place', tone: 'green', rows: rowsBoard, Pic: BoardPic }];

export const FieldMovie = () => <Story defs={fieldDefs} />;
export const HybridMovie = () => <Story defs={hybridDefs} />;
export const BoardMovie = () => <Story defs={boardDefs} />;
void [rrf];
