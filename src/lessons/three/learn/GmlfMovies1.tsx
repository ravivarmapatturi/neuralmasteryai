/**
 * Graph ML foundations, part 1: the graph itself, adjacency matrix and list, degree, BFS.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: gmlfStoryData.ts.
 */
import { AT, Cap, Col, COL, Graph, GRP_COL, GRP_FILL, Label, MatT, Seg, Story, tt, useRow, type SceneDef } from './GmlfKit';
import { ADJ, BFS, DEG, DEGSUM, DIAM, EDGES, GROUP, IND, M, N, NAMES, OUTD, STRENGTH, WEIGHT, f3, nbrs, pathTo } from './gmlfStoryData';

const en = (k: number) => NAMES[EDGES[k][0]] + NAMES[EDGES[k][1]];
const gfill = (i: number) => GRP_FILL[GROUP[i]];
const gring = (i: number) => GRP_COL[GROUP[i]];
const nb = (i: number) => nbrs(i).map((j) => NAMES[j]).join(' ');
const edgesOf = (i: number) => EDGES.map((e, k) => (e.includes(i) ? k : -1)).filter((k) => k >= 0);

/* ================= 1. the graph ================= */
const rowsCount = [
  `a node is one thing: ${N} nodes, ${NAMES.join(' ')}`,
  'an edge is one link between two nodes',
  `edges: ${EDGES.map((_, k) => en(k)).join(' ')}`,
  `count: ${M} edges`,
  'A touches B and C, so A has 2 edges',
  'two tight groups, tied by one edge, CD',
];
function CountPic() {
  const { t, on } = useRow();
  return (
    <group>
      <Graph ox={-4.7} oy={0.1} showN={(i) => on(0) && tt(t, AT(0), AT(0) + 0.4 + i * 0.1) > 0.2} showE={() => on(2)}
        ecol={(k) => (on(5) && k === 3 ? COL.red : on(4) && edgesOf(0).includes(k) ? COL.org : undefined)} ew={(k) => (on(5) && k === 3 ? 4 : on(4) && edgesOf(0).includes(k) ? 3.6 : 2.2)}
        fill={(i) => (on(5) ? gfill(i) : '#f8fafc')} ring={(i) => (on(5) ? gring(i) : on(4) && i === 0 ? COL.org : undefined)} />
      {on(3) && <Cap x={-2.3} y={-1.2} size={0.13} color={COL.blu}>{`${N} nodes, ${M} edges: a graph is just this pair`}</Cap>}
      {on(5) && <Cap x={-2.3} y={-1.55} size={0.125} color={COL.red}>CD is the only link between the two groups</Cap>}
    </group>
  );
}
const rowsVar = [
  'directed: each edge points one way (made up)',
  `C → B and C → D leave C: out-degree ${OUTD[2]}`,
  `A → C enters C: in-degree ${IND[2]}`,
  'weighted: each edge carries a number (made up)',
  `C's edges: CA ${WEIGHT[1]}, CB ${WEIGHT[2]}, CD ${WEIGHT[3]}`,
  `C's total weight = ${WEIGHT[1]} + ${WEIGHT[2]} + ${WEIGHT[3]} = ${STRENGTH[2]}`,
];
function VarPic() {
  const { on } = useRow();
  const hot = (k: number) => EDGES[k].includes(2);
  return (
    <group>
      <Label position={[-3.9, 1.2, 0.1]} size={0.13} color={COL.slate}>directed: who follows whom</Label>
      <Graph ox={-5.0} oy={0.2} s={0.42} r={0.3} size={0.12} dirs ring={(i) => (on(1) && i === 2 ? COL.org : undefined)}
        ecol={(k) => (on(2) && k === 1 ? COL.blu : on(1) && (k === 2 || k === 3) ? COL.org : undefined)} ew={(k) => (on(1) && hot(k) ? 3.4 : 2.2)} />
      <Label position={[-1.1, 1.2, 0.1]} size={0.13} color={COL.slate}>weighted: a number per edge</Label>
      <Graph ox={-2.2} oy={0.2} s={0.42} r={0.3} size={0.12} elabel={(k) => (on(3) ? String(WEIGHT[k]) : undefined)} ring={(i) => (on(4) && i === 2 ? COL.org : undefined)}
        ecol={(k) => (on(4) && hot(k) ? COL.org : undefined)} ew={(k) => (on(4) && hot(k) ? 3.4 : 2.2)} />
      {on(5) && <Cap x={-2.4} y={-0.9} size={0.13} color={COL.org}>{`strength of C = ${STRENGTH[2]}; in-degree + out-degree = ${IND[2] + OUTD[2]}`}</Cap>}
    </group>
  );
}
export const graphDefs: SceneDef[] = [
  { k: 'count', cap: '1 · Count nodes and edges', name: '1 count', title: 'a graph, by hand', rows: rowsCount, Pic: CountPic },
  { k: 'var', cap: '2 · The general view: directed and weighted', name: '2 variants', title: 'directed, weighted', tone: 'amber', rows: rowsVar, Pic: VarPic },
];

/* ================= 2. adjacency matrix and list ================= */
const rowsRow = [
  'row C asks: is C linked to A, B, ... G?',
  `A: yes → ${ADJ[2][0]}    B: yes → ${ADJ[2][1]}`,
  `C itself: no edge to itself → ${ADJ[2][2]}`,
  `D: yes → ${ADJ[2][3]}    E, F, G: no → 0, 0, 0`,
  `row C = (${ADJ[2].join(', ')})`,
  `row sum = ${DEG[2]}: C has ${DEG[2]} neighbours`,
];
function RowPic() {
  const { on } = useRow();
  const shown = (i: number, j: number) => i !== 2 || (j <= 1 ? on(1) : j === 2 ? on(2) : on(3));
  return (
    <group>
      <MatT m={ADJ} show={shown} fill={(i, j) => (i === 2 ? (ADJ[i][j] ? '#fdba74' : '#fff7ed') : ADJ[i][j] ? '#dbeafe' : '#f8fafc')} />
      <Graph ox={-0.75} oy={0.5} s={0.36} r={0.3} size={0.11} ring={(i) => (on(4) && (i === 2 || ADJ[2][i]) ? COL.org : undefined)} ecol={(k) => (on(4) && EDGES[k].includes(2) ? COL.org : undefined)} />
      {on(5) && <Cap x={-2.5} y={-1.0} size={0.125} color={COL.org}>{`row C lights up its ${DEG[2]} neighbours`}</Cap>}
    </group>
  );
}
const rowsList = [
  'adjacency list: each node keeps its neighbours',
  `A: ${nb(0)}      B: ${nb(1)}`,
  `C: ${nb(2)}    D: ${nb(3)}`,
  `E: ${nb(4)}    F: ${nb(5)}`,
  `G: ${nb(6)}`,
  `list holds ${DEGSUM} entries; matrix holds ${N * N} cells`,
  'undirected: A[i][j] = A[j][i], a mirror image',
];
function ListPic() {
  const { on } = useRow();
  return (
    <group>
      <MatT m={ADJ} x={-4.6} cw={0.4} ch={0.28} size={0.11} fill={(i, j) => (on(6) && ((i === 2 && j === 3) || (i === 3 && j === 2)) ? '#fdba74' : ADJ[i][j] ? '#dbeafe' : '#f8fafc')} />
      {NAMES.map((n, i) => (on(1 + Math.floor(i / 2)) ? <Label key={n} position={[-0.8, 1.35 - i * 0.3, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`${n}: ${nb(i)}`}</Label> : null))}
      <Label position={[-0.8, 1.68, 0.1]} size={0.12} color={COL.slate} anchorX="left">list (only the 1s)</Label>
      {on(5) && <Cap x={-2.3} y={-1.1} size={0.125} color={COL.blu}>{`the matrix has ${N * N - DEGSUM} zeros the list never stores`}</Cap>}
      {on(6) && <Cap x={-2.3} y={-1.4} size={0.125} color={COL.org}>orange: the mirror cells CD and DC</Cap>}
    </group>
  );
}
export const adjDefs: SceneDef[] = [
  { k: 'row', cap: '1 · Fill in row C of the matrix', name: '1 row C', title: 'adjacency row, by hand', tone: 'violet', rows: rowsRow, Pic: RowPic },
  { k: 'list', cap: '2 · The general view: matrix and list', name: '2 two layouts', title: 'matrix versus list', tone: 'amber', rows: rowsList, Pic: ListPic },
];

/* ================= 3. degree ================= */
const rowsDeg = [
  'degree = how many edges touch a node',
  `row C = (${ADJ[2].join(', ')})`,
  `sum of row C = ${DEG[2]}`,
  `check on the picture: CA, CB, CD → ${DEG[2]}`,
  `all: ${NAMES.map((n, i) => `${n} ${DEG[i]}`).join(', ')}`,
  `sum = ${DEG.join(' + ')} = ${DEGSUM}`,
  `${DEGSUM} = 2 × ${M} edges: each edge has two ends`,
];
function DegPic() {
  const { on } = useRow();
  return (
    <group>
      <Graph ox={-4.7} oy={0.1} sub={(i) => (on(4) ? `deg ${DEG[i]}` : on(2) && i === 2 ? `deg ${DEG[2]}` : undefined)} subColor={COL.blu}
        ring={(i) => (on(1) && !on(4) && i === 2 ? COL.org : undefined)} ecol={(k) => (on(3) && !on(4) && EDGES[k].includes(2) ? COL.org : undefined)} ew={(k) => (on(3) && EDGES[k].includes(2) ? 3.6 : 2.2)} />
      {on(5) && <Cap x={-2.3} y={-1.3} size={0.13} color={COL.blu}>{`degrees add up to ${DEGSUM}`}</Cap>}
      {on(6) && <Cap x={-2.3} y={-1.6} size={0.125} color={COL.org}>handshake rule: the sum is always twice the edges</Cap>}
    </group>
  );
}
const cnt = (d: number) => DEG.filter((v) => v === d).length;
const rowsDist = [
  'count how many nodes have each degree',
  `degree 2: ${NAMES.filter((_, i) => DEG[i] === 2).join(', ')} → ${cnt(2)} nodes`,
  `degree 3: ${NAMES.filter((_, i) => DEG[i] === 3).join(', ')} → ${cnt(3)} nodes`,
  `average degree = ${DEGSUM} / ${N} = ${f3(DEGSUM / N)}`,
  'real networks: a few hubs, many low-degree nodes',
  `here the largest degree is only ${Math.max(...DEG)}`,
];
function DistPic() {
  const { t, on } = useRow();
  return (
    <group>
      <Seg a={[-4.6, -0.95]} b={[-0.6, -0.95]} color="#94a3b8" width={1.6} />
      {[1, 2, 3, 4].map((d, k) => (
        <group key={d}>
          <Col x={-4.0 + k * 1.0} y0={-0.95} w={0.5} h={d === 2 && on(1) ? cnt(2) * 0.5 * tt(t, AT(1), AT(1) + 0.6) : d === 3 && on(2) ? cnt(3) * 0.5 * tt(t, AT(2), AT(2) + 0.6) : 0.012}
            color={d === 2 ? COL.blu : COL.org} text={d === 2 && on(1) ? String(cnt(2)) : d === 3 && on(2) ? String(cnt(3)) : '0'} name={`degree ${d}`} />
        </group>
      ))}
      <Label position={[-2.6, 1.55, 0.1]} size={0.13} color={COL.slate}>how many nodes have each degree</Label>
      {on(3) && <Seg a={[-4.6, -0.95 + (DEGSUM / N) * 0.5]} b={[-0.6, -0.95 + (DEGSUM / N) * 0.5]} color={COL.vio} width={2} dashed />}
      {on(3) && <Label position={[-0.35, -0.95 + (DEGSUM / N) * 0.5, 0.1]} size={0.115} color={COL.vio} anchorX="left">{`mean ${f3(DEGSUM / N)}`}</Label>}
      {on(5) && <Cap x={-2.6} y={-1.6} size={0.125} color={COL.slate}>no hub in this tiny graph</Cap>}
    </group>
  );
}
export const degDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Degree of C, then of everyone', name: '1 by hand', title: 'degree, by hand', tone: 'violet', rows: rowsDeg, Pic: DegPic },
  { k: 'dist', cap: '2 · The general view: degree distribution', name: '2 distribution', title: 'degree counts', tone: 'amber', rows: rowsDist, Pic: DistPic },
];

/* ================= 4. paths and BFS ================= */
const LV_COL = ['#0f172a', '#2563eb', '#0d9488', '#d97706', '#dc2626'];
const rowsBfs = [
  'BFS explores in rings, starting from A',
  'queue [A]. take A: B, C are new → distance 1',
  'take B: nothing new. take C: D is new → 2',
  'take D: E, F are new → distance 3',
  'take E: G is new → distance 4',
  `distances: ${NAMES.map((n, i) => `${n} ${BFS.dist[i]}`).join(', ')}`,
];
function BfsPic() {
  const { on } = useRow();
  const lvl = on(4) ? 4 : on(3) ? 3 : on(2) ? 2 : on(1) ? 1 : 0;
  return (
    <group>
      <Graph ox={-4.7} oy={0.1} sub={(i) => (BFS.dist[i] <= lvl && on(1) ? `dist ${BFS.dist[i]}` : i === 0 ? 'dist 0' : undefined)} subColor={COL.ink}
        fill={(i) => (BFS.dist[i] <= lvl ? '#ffffff' : '#e2e8f0')} ring={(i) => (BFS.dist[i] <= lvl ? LV_COL[BFS.dist[i]] : '#cbd5e1')}
        ecol={(k) => { const [a, b] = EDGES[k]; return BFS.dist[a] <= lvl && BFS.dist[b] <= lvl && Math.abs(BFS.dist[a] - BFS.dist[b]) === 1 ? LV_COL[Math.max(BFS.dist[a], BFS.dist[b])] : '#cbd5e1'; }} />
      {on(5) && <Cap x={-2.3} y={-1.4} size={0.125} color={COL.slate}>each colour is one ring of distance from A</Cap>}
    </group>
  );
}
const P = pathTo(6), PE = [7, 4, 3, 1];
const rowsPath = [
  'to rebuild a path, remember who found each node',
  `G was found by ${NAMES[BFS.par[6]]}`,
  `E was found by ${NAMES[BFS.par[4]]}`,
  `D was found by ${NAMES[BFS.par[3]]}`,
  `C was found by ${NAMES[BFS.par[2]]}`,
  `path ${P.map((i) => NAMES[i]).join(', ')}: ${P.length - 1} edges = distance ${BFS.dist[6]}`,
  `longest shortest distance over all pairs: ${DIAM}`,
];
function PathPic() {
  const { on } = useRow();
  const hot = (k: number) => PE.slice(0, Math.min(4, Math.max(0, [on(1), on(2), on(3), on(4)].filter(Boolean).length))).includes(k);
  const inP = (i: number) => (on(1) && i === 6) || (on(2) && i === 4) || (on(3) && i === 3) || (on(4) && (i === 2 || i === 0));
  return (
    <group>
      <Graph ox={-4.7} oy={0.1} ecol={(k) => (hot(k) ? COL.org : '#cbd5e1')} ew={(k) => (hot(k) ? 4 : 2)} ring={(i) => (inP(i) ? COL.org : '#94a3b8')} fill={(i) => (inP(i) ? '#ffedd5' : '#f8fafc')} />
      {on(5) && <Cap x={-2.3} y={-1.3} size={0.13} color={COL.org}>{`A, C, D, E, G is a shortest path: ${P.length - 1} edges`}</Cap>}
      {on(6) && <Cap x={-2.3} y={-1.6} size={0.125} color={COL.slate}>the diameter: how far apart the two farthest nodes are</Cap>}
    </group>
  );
}
export const bfsDefs: SceneDef[] = [
  { k: 'bfs', cap: '1 · BFS from A, step by step', name: '1 BFS', title: 'BFS, by hand', tone: 'violet', rows: rowsBfs, Pic: BfsPic },
  { k: 'path', cap: '2 · Walk back to read off a shortest path', name: '2 the path', title: 'shortest path', tone: 'amber', rows: rowsPath, Pic: PathPic },
];

export const GraphMovie = () => <Story defs={graphDefs} />;
export const AdjMovie = () => <Story defs={adjDefs} />;
export const DegMovie = () => <Story defs={degDefs} />;
export const BfsMovie = () => <Story defs={bfsDefs} />;
