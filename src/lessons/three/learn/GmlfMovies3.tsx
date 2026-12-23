/**
 * Graph ML foundations, part 3: node features and tasks, link prediction, random walks and embeddings, the recap board.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: gmlfStoryData.ts.
 */
import { AT, Cap, Chips, COL, Graph, GRP_COL, GRP_FILL, HBars, Label, MatT, Seg, Story, Tbl, heat, tt, useRow, type SceneDef } from './GmlfKit';
import {
  A2, CO_SHARE, COOC, COOC_TOT, DEG, DIAM, EDGES, EMB, GROUP, HAND, HID, LABEL, LAMBDA, M, N, NAMES, NBR_MEAN, NONEDGES, NONEDGES_H, PRF, READ_MEAN, SEED, WALKS, WIN, WLEN, WPN, X,
  BFS, cosine, f2, f3, lpScore, nbrs, rankH, vote,
} from './gmlfStoryData';

const gfill = (i: number) => GRP_FILL[GROUP[i]];
const gring = (i: number) => GRP_COL[GROUP[i]];
const L2 = (p: [number, number]) => `${NAMES[p[0]]}–${NAMES[p[1]]}`;
const LC = ['#fdba74', '#bfdbfe']; // label 0, label 1

/* ================= 9. features and tasks ================= */
const vC = vote(2), vD = vote(3), vE = vote(4);
const rowsVote = [
  'known labels: A = 1, B = 1, F = 0, G = 0',
  'C: neighbours A, B, D. known: A, B → 1, 1',
  `votes: 1 gets ${vC.one}, 0 gets ${vC.zero} → C = ${vC.pred}`,
  'D: neighbours C, E, F. known: F → 0',
  `votes: 0 gets ${vD.zero}, 1 gets ${vD.one} → D = ${vD.pred}`,
  `E: neighbours D, F, G. F, G are 0 → E = ${vE.pred}`,
  'so {A,B,C} = 1 and {D,E,F,G} = 0',
];
const PREDS: Record<number, number> = { 2: vC.pred, 3: vD.pred, 4: vE.pred };
function VotePic() {
  const { on } = useRow();
  const lab = (i: number) => (LABEL[i] >= 0 ? LABEL[i] : (i === 2 && on(2)) || (i === 3 && on(4)) || (i === 4 && on(5)) ? PREDS[i] : -1);
  return (
    <group>
      <Graph ox={-4.7} oy={0.1} fill={(i) => (lab(i) >= 0 ? LC[lab(i)] : '#f1f5f9')} ring={(i) => (lab(i) >= 0 ? (LABEL[i] >= 0 ? '#0f172a' : COL.vio) : '#cbd5e1')}
        sub={(i) => (lab(i) >= 0 ? `label ${lab(i)}` : '?')} subColor={COL.ink}
        ecol={(k) => ((on(1) && !on(3) && EDGES[k].includes(2)) || (on(3) && !on(5) && EDGES[k].includes(3)) || (on(5) && EDGES[k].includes(4)) ? COL.vio : undefined)} />
      {on(0) && <Cap x={-2.3} y={-1.3} size={0.125} color={COL.slate}>black ring: known label; violet ring: predicted</Cap>}
    </group>
  );
}
const nmC = NBR_MEAN(2);
const rowsFeat = [
  'each node also has features (made up)',
  `x_C = (${X[2][0]} posts per week, ${X[2][1]} year active)`,
  `C's neighbours A, B, D: (${X[0]}), (${X[1]}), (${X[3]})`,
  `their mean = ((${X[0][0]}+${X[1][0]}+${X[3][0]})/3, (${X[0][1]}+${X[1][1]}+${X[3][1]})/3) = (${f2(nmC[0])}, ${f2(nmC[1])})`,
  `graph task: mean of all 7 rows = (${f2(READ_MEAN[0])}, ${f2(READ_MEAN[1])})`,
  'tasks: label a node, score a pair, label a graph',
];
function FeatPic() {
  const { on } = useRow();
  const nbC = nbrs(2);
  return (
    <group>
      <Tbl x={-4.4} top={1.5} cw={[1.0, 0.9]} ch={0.27} size={0.12} head={['posts/wk', 'years']} side={NAMES} rows={X.map((r) => r.map(String))}
        fill={(i) => (on(1) && i === 2 ? '#fdba74' : on(2) && nbC.includes(i) ? '#bfdbfe' : '#f8fafc')} />
      {on(3) && <Label position={[-3.4, -0.55, 0.1]} size={0.115} color={COL.blu}>{`mean of A, B, D: ${f2(nmC[0])}, ${f2(nmC[1])}`}</Label>}
      {on(4) && <Label position={[-3.4, -0.85, 0.1]} size={0.115} color={COL.vio}>{`mean of all 7: ${f2(READ_MEAN[0])}, ${f2(READ_MEAN[1])}`}</Label>}
      <Graph ox={-1.7} oy={0.7} s={0.42} r={0.3} size={0.11} ring={(i) => (on(1) && i === 2 ? COL.org : on(2) && nbC.includes(i) ? COL.blu : undefined)} />
      {on(5) && <Chips words={['node: label', 'link: score a pair', 'graph: label the whole']} x={-4.5} y={-1.4} size={0.115} color={COL.vio} />}
    </group>
  );
}
export const taskDefs: SceneDef[] = [
  { k: 'vote', cap: '1 · Label unknown nodes by neighbour vote', name: '1 node labels', title: 'node classification', tone: 'violet', rows: rowsVote, Pic: VotePic },
  { k: 'feat', cap: '2 · The general view: features and three tasks', name: '2 features', title: 'features and tasks', tone: 'amber', rows: rowsFeat, Pic: FeatPic },
];

/* ================= 10. link prediction ================= */
const DG: [number, number] = [3, 6], sDG = lpScore(3, 6), e3 = 1 / Math.log(3);
const rowsLp = [
  'D and G have no edge. should there be one?',
  `N(D) = {${nbrs(3).map((i) => NAMES[i]).join(', ')}}; N(G) = {${nbrs(6).map((i) => NAMES[i]).join(', ')}}`,
  `common neighbours: {${sDG.cn.map((i) => NAMES[i]).join(', ')}}, count = ${sDG.n}`,
  `Jaccard = common / union = ${sDG.n} / ${sDG.union} = ${f3(sDG.jac)}`,
  'Adamic-Adar: shared nodes count 1/ln(deg)',
  `E has degree ${DEG[4]}: 1 / ln ${DEG[4]} = ${f3(e3)}; F the same`,
  `sum = ${f3(e3)} + ${f3(e3)} = ${f3(sDG.aa)}`,
];
function LpPic() {
  const { on } = useRow();
  return (
    <group>
      <Graph ox={-4.7} oy={0.1} ring={(i) => (on(1) && (i === 3 || i === 6) ? COL.org : on(2) && sDG.cn.includes(i) ? COL.grn : undefined)} fill={(i) => (on(2) && sDG.cn.includes(i) ? '#bbf7d0' : on(1) && (i === 3 || i === 6) ? '#ffedd5' : '#f8fafc')} />
      {on(1) && <Seg a={[-4.7 + 2.8 + 0.15, 0.15]} b={[-4.7 + 5.3 - 0.15, 0.15]} color={COL.org} width={2.6} dashed z={0.07} />}
      {on(1) && <Label position={[-1.1, 0.34, 0.12]} size={0.115} color={COL.org}>missing?</Label>}
      {on(2) && <Cap x={-2.3} y={-1.3} size={0.125} color={COL.grn}>green: the two nodes both D and G are linked to</Cap>}
      {on(6) && <Cap x={-2.3} y={-1.6} size={0.125} color={COL.slate}>a shared low-degree friend is stronger evidence</Cap>}
    </group>
  );
}
const SORT = NONEDGES.map(([i, j]) => ({ i, j, s: lpScore(i, j) })).sort((a, b) => b.s.aa - a.s.aa);
const zeros = SORT.filter((e) => e.s.n === 0).length;
const rowsRank = [
  `score all ${NONEDGES.length} pairs that have no edge`,
  `D–G: CN ${sDG.n}, Jaccard ${f3(sDG.jac)}, AA ${f3(sDG.aa)}: best`,
  `A–D, B–D: common C: ${lpScore(0, 3).n}, Jaccard ${f3(lpScore(0, 3).jac)}`,
  `C–E, C–F: common D: ${lpScore(2, 4).n}, Jaccard ${f3(lpScore(2, 4).jac)}`,
  `the other ${zeros} pairs share nobody: all 0`,
  `by AA: D–G first, then four tied at ${f3(lpScore(0, 3).aa)}`,
];
function RankPic() {
  const { on } = useRow();
  const vis = (i: number) => (i === 0 ? on(1) : i <= 2 ? on(2) : i <= 4 ? on(3) : on(4));
  return (
    <group>
      <Tbl x={-4.4} top={1.65} cw={[0.9, 0.55, 0.85, 0.75]} ch={0.235} size={0.115} head={['pair', 'CN', 'Jaccard', 'AA']}
        rows={SORT.map((e) => [L2([e.i, e.j]), String(e.s.n), f3(e.s.jac), f3(e.s.aa)])} show={vis} fill={(i) => (i === 0 ? '#fdba74' : '#f8fafc')} />
      {on(5) && <Cap x={-1.3} y={-1.6} size={0.12} color={COL.slate}>CN = common neighbours, AA = Adamic-Adar</Cap>}
    </group>
  );
}
const rH = rankH('n'), rJ = rankH('jac'), rA = rankH('aa');
const rowsHold = [
  `hide the real edge ${L2(HID)}, then score pairs`,
  `now N(D) = {${NAMES[2]}, ${NAMES[4]}}, N(F) = {${NAMES[4]}, ${NAMES[6]}}`,
  `common: E, so CN ${rH.score}, Jaccard ${f3(rJ.score)}, AA ${f3(rA.score)}`,
  `CN: ${rH.above} pairs above it, ${rH.ties - 1} tied with it`,
  `Jaccard: ${rJ.above} above, ${rJ.ties - 1} tied`,
  `AA: ${rA.above} above (${L2([rA.sc[0].i, rA.sc[0].j])}), ${rA.ties - 1} tied`,
  'a hidden bridge like C–D would score 0',
];
function HoldPic() {
  const { t, on } = useRow();
  return (
    <group>
      <Label position={[-4.9, 1.7, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`AA score of the ${rA.sc.length} pairs left without an edge (D–F hidden)`}</Label>
      <HBars x={-4.9} top={1.45} w={5.4} max={2} bh={0.14} gap={0.06} size={0.105} labW={0.7}
        items={rA.sc.map((e) => ({ label: L2([e.i, e.j]), v: e.s, text: f3(e.s), color: e.i === HID[0] && e.j === HID[1] ? COL.org : '#94a3b8' }))} show={(i) => tt(t, AT(2) + i * 0.04, AT(2) + 0.5 + i * 0.04)} />
      {on(5) && <Cap x={-2.4} y={-1.6} size={0.125} color={COL.org}>orange: the hidden edge, found near the top</Cap>}
    </group>
  );
}
void NONEDGES_H;
export const lpDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Score the missing pair D–G', name: '1 one pair', title: 'link scores, by hand', tone: 'violet', rows: rowsLp, Pic: LpPic },
  { k: 'rank', cap: '2 · The picture: rank all missing pairs', name: '2 ranking', title: 'ranking the pairs', tone: 'violet', rows: rowsRank, Pic: RankPic },
  { k: 'hold', cap: '3 · The general view: hide a real edge', name: '3 hold-out', title: 'hold-out test', tone: 'amber', rows: rowsHold, Pic: HoldPic },
];

/* ================= 11. random walks and embeddings ================= */
const W = HAND.w, step = (k: number) => { const ns = nbrs(W[k]), r = HAND.rs[k]; return `at ${NAMES[W[k]]} (${ns.map((i) => NAMES[i]).join(', ')}): floor(${f3(r)} × ${ns.length}) = ${Math.floor(r * ns.length)} → ${NAMES[W[k + 1]]}`; };
const rowsWalk = [
  `seed ${SEED} draws: ${HAND.rs.map(f3).join(', ')}`,
  ...[0, 1, 2, 3, 4].map(step),
  `walk: ${W.map((i) => NAMES[i]).join(' ')}`,
];
function WalkPic() {
  const { on } = useRow();
  const upto = [1, 2, 3, 4, 5].filter((r) => on(r)).length;
  const hot = (k: number) => { const [a, b] = EDGES[k]; for (let s = 0; s < upto; s++) if ((W[s] === a && W[s + 1] === b) || (W[s] === b && W[s + 1] === a)) return true; return false; };
  return (
    <group>
      <Graph ox={-4.7} oy={0.4} s={0.9} ecol={(k) => (hot(k) ? COL.org : undefined)} ew={(k) => (hot(k) ? 4 : 2)} ring={(i) => (i === W[upto] ? COL.red : W.slice(0, upto).includes(i) ? COL.org : undefined)} fill={(i) => (i === W[upto] ? '#fecaca' : '#f8fafc')} />
      <Chips words={W.slice(0, upto + 1).map((i) => NAMES[i])} x={-4.6} y={-1.2} size={0.15} color={COL.org} />
      {on(0) && <Label position={[-1.8, -1.65, 0.1]} size={0.115} color={COL.slate}>pick neighbour number floor(r × degree), counting from 0</Label>}
    </group>
  );
}
const pairsAll = (() => { let c = 0; for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) if (j - i <= WIN) c++; return c; })();
const ctx = [1, 2, 4, 5];
const rowsPairs = [
  'idea: nodes close in a walk get close vectors',
  `walk: ${W.map((i) => NAMES[i]).join(' ')} (positions 1 to ${W.length})`,
  `centre ${NAMES[W[3]]} (position 4), window ${WIN}: positions 2 to 6`,
  `context nodes: ${ctx.map((k) => NAMES[W[k]]).join(', ')}`,
  `training pairs: ${ctx.map((k) => `(${NAMES[W[3]]},${NAMES[W[k]]})`).join(' ')}`,
  `the whole walk gives ${pairsAll} pairs inside the window`,
  'skip-gram nudges each pair of vectors closer',
];
function PairPic() {
  const { on } = useRow();
  const xs = W.map((_, k) => -4.3 + k * 0.85), y = 0.7;
  return (
    <group>
      {W.map((v, k) => (
        <group key={k}>
          <Label position={[xs[k], y + 0.42, 0.1]} size={0.11} color={COL.slate}>{String(k + 1)}</Label>
          <Chips words={[NAMES[v]]} x={xs[k] - 0.21} y={y} size={0.16} color={k === 3 && on(2) ? COL.org : on(3) && ctx.includes(k) ? COL.blu : '#64748b'} fill={k === 3 && on(2) ? '#ffedd5' : on(3) && ctx.includes(k) ? '#dbeafe' : '#ffffff'} />
        </group>
      ))}
      {on(4) && <Chips words={ctx.map((k) => `(${NAMES[W[3]]},${NAMES[W[k]]})`)} x={-4.5} y={-0.6} size={0.13} color={COL.vio} k={0.1} />}
      {on(5) && <Cap x={-2.3} y={-1.3} size={0.125} color={COL.slate}>{`${pairsAll} = 5 pairs at distance 1 + 4 pairs at distance 2`}</Cap>}
    </group>
  );
}
const cosM = NAMES.map((_, i) => NAMES.map((_, j) => cosine(EMB[i], EMB[j])));
const rowsAll = [
  `${WPN} walks per node, length ${WLEN}: ${WALKS.length} walks`,
  `pairs in window ${WIN}: ${COOC_TOT / 2}`,
  `A–B ${COOC[0][1]} times; A–G ${COOC[0][6]} times`,
  `inside a group: ${(CO_SHARE * 100).toFixed(1)}% of pairs`,
  'approximate: PPMI, top 2 eigenvectors',
  `cos(A,B) = ${f2(cosM[0][1])}, cos(A,G) = ${f2(cosM[0][6])}`,
  'skip-gram trains on these same pairs',
];
function AllPic() {
  const { on } = useRow();
  return (
    <group>
      <MatT m={COOC} x={-4.65} top={1.6} cw={0.36} ch={0.25} size={0.078} show={() => on(1)} fill={(i, j) => heat(COOC[i][j], 180)} />
      <Label position={[-3.4, -0.35, 0.1]} size={0.115} color={COL.slate}>pair counts</Label>
      <MatT m={cosM} x={-1.85} top={1.6} cw={0.36} ch={0.25} size={0.09} text={(i, j) => f2(cosM[i][j], 1)} show={() => on(5)} fill={(i, j) => heat(cosM[i][j], 1)} />
      <Label position={[-0.6, -0.35, 0.1]} size={0.115} color={COL.slate}>cosine of 2D vectors</Label>
      {on(3) && <Cap x={-2.5} y={-0.85} size={0.125} color={COL.blu}>two dark blocks: the two groups</Cap>}
      {on(5) && <Cap x={-2.5} y={-1.15} size={0.125} color={COL.slate}>A–G is far apart (4 hops), A–B is close</Cap>}
      {on(4) && <Cap x={-2.5} y={-1.5} size={0.115} color={COL.org}>numerical and approximate; matrix shown to 1 place</Cap>}
    </group>
  );
}
export const walkDefs: SceneDef[] = [
  { k: 'walk', cap: '1 · One seeded walk from A', name: '1 a walk', title: 'random walk, by hand', tone: 'violet', rows: rowsWalk, Pic: WalkPic },
  { k: 'pairs', cap: '2 · Turn the walk into training pairs', name: '2 pairs', title: 'window pairs', tone: 'violet', rows: rowsPairs, Pic: PairPic },
  { k: 'all', cap: '3 · The general view: 140 walks', name: '3 many walks', title: 'embeddings', tone: 'amber', rows: rowsAll, Pic: AllPic },
];

/* ================= 12. recap ================= */
const rowsBoard = [
  `${N} nodes, ${M} edges, degrees sum to ${DEG.reduce((a, b) => a + b, 0)}`,
  `BFS: A to G is ${BFS.dist[6]} edges (diameter ${DIAM})`,
  `A²: A to D has ${A2[0][3]} two-step walk, through C`,
  `PageRank: C leads with ${f3(PRF[2])}`,
  `lambda 2 = ${f3(LAMBDA[1])}: the cut is the edge C–D`,
  `link score D–G: Adamic-Adar ${f3(sDG.aa)}`,
  `walks: ${(CO_SHARE * 100).toFixed(1)}% of pairs stay inside a group`,
];
function BoardPic() {
  const { on } = useRow();
  return (
    <group>
      <Graph ox={-4.7} oy={0.15} fill={(i) => (on(4) ? gfill(i) : '#f8fafc')} ring={(i) => (on(4) ? gring(i) : on(3) && i === 2 ? COL.vio : undefined)} sub={(i) => (on(3) ? f3(PRF[i]) : undefined)} subColor={COL.blu}
        ecol={(k) => (on(4) && k === 3 ? COL.red : on(1) && [7, 4, 3, 1].includes(k) ? COL.org : undefined)} ew={(k) => (on(4) && k === 3 ? 4 : on(1) && [7, 4, 3, 1].includes(k) ? 3.4 : 2.2)} />
      <Cap x={-2.3} y={-1.3} size={0.125} color={COL.slate}>one tiny graph, every tool of this lesson</Cap>
      <Cap x={-2.3} y={-1.6} size={0.115} color={COL.org}>orange: the BFS path A to G; red: the cut edge CD</Cap>
    </group>
  );
}
export const boardDefs: SceneDef[] = [
  { k: 'sum', cap: '1 · Everything measured on one graph', name: '1 recap', title: 'the lesson in numbers', tone: 'green', rows: rowsBoard, Pic: BoardPic },
];

export const TaskMovie = () => <Story defs={taskDefs} />;
export const LpMovie = () => <Story defs={lpDefs} />;
export const WalkMovie = () => <Story defs={walkDefs} />;
export const BoardMovie = () => <Story defs={boardDefs} />;
void [gfill, gring, DG, e3];
