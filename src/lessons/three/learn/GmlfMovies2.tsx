/**
 * Graph ML foundations, part 2: A squared, centrality (degree, PageRank), the Laplacian and spectral clustering.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: gmlfStoryData.ts.
 */
import { AT, Cap, Col, COL, Graph, GRP_COL, GRP_FILL, HBars, Label, MatT, Seg, Story, Tbl, heat, tt, useRow, type SceneDef } from './GmlfKit';
import { A2, A3, ADJ, DAMP, DEG, EDGES, FIED, GROUP, LAMBDA, LAP, LV, N, NAMES, PR, PRF, PRITER, QUAD, SPEC, TRI, IND_LEFT, DEGSUM, f2, f3 } from './gmlfStoryData';

const TR3 = A3.reduce((s, r, i) => s + r[i], 0);
const gfill = (i: number) => GRP_FILL[GROUP[i]];
const gring = (i: number) => GRP_COL[GROUP[i]];

/* ================= 5. A squared ================= */
const dterms = NAMES.map((_, k) => ADJ[0][k] * ADJ[k][3]);
const rowsSq = [
  '(A²)[A][D] = sum over k of A[A][k] × A[k][D]',
  `k = B: A[A][B] × A[B][D] = ${ADJ[0][1]} × ${ADJ[1][3]} = ${dterms[1]}`,
  `k = C: A[A][C] × A[C][D] = ${ADJ[0][2]} × ${ADJ[2][3]} = ${dterms[2]}`,
  'k = A, D, E, F, G: A[A][k] = 0, so 0',
  `(A²)[A][D] = ${dterms[1]} + ${dterms[2]} = ${A2[0][3]}`,
  'the one 2-step walk: A, C, D',
];
function SqPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.1} top={1.5} cw={0.5} ch={0.3} size={0.12} head={NAMES} side={['A row', 'D col', 'times']}
        rows={[ADJ[0], NAMES.map((_, k) => ADJ[k][3]), dterms].map((r) => r.map(String))}
        show={(i, j) => (i < 2 ? true : j === 1 ? on(1) : j === 2 ? on(2) : on(3))}
        fill={(i, j) => (i === 2 ? (dterms[j] ? '#fdba74' : '#f1f5f9') : (j === 1 || j === 2) && on(1) ? '#dbeafe' : '#f8fafc')} />
      <Graph ox={-3.0} oy={-0.75} s={0.5} r={0.26} size={0.12} ecol={(k) => (on(5) && (k === 1 || k === 3) ? COL.org : '#cbd5e1')} ew={(k) => (on(5) && (k === 1 || k === 3) ? 4 : 2)}
        ring={(i) => (on(5) && (i === 0 || i === 2 || i === 3) ? COL.org : undefined)} />
      {on(4) && <Cap x={-2.0} y={0.28} size={0.125} color={COL.org}>one product is nonzero: through C</Cap>}
    </group>
  );
}
const rowsSq2 = [
  'A² = A × A: each entry counts 2-step walks',
  `row A of A²: (${A2[0].join(', ')})`,
  `(A²)[A][A] = ${A2[0][0]}: diagonal = degree (A-B-A, A-C-A)`,
  `(A²)[A][B] = ${A2[0][1]}: the walk A-C-B`,
  '0 means no 2-step walk (A to E: 0)',
  `trace of A³ = ${TR3}; ${TR3} / 6 = ${TRI} triangles`,
];
function Sq2Pic() {
  const { on } = useRow();
  return (
    <group>
      <MatT m={A2} x={-4.3} top={1.45} cw={0.5} ch={0.31} fill={(i, j) => (on(2) && i === j ? '#bbf7d0' : on(1) && i === 0 ? '#fdba74' : heat(A2[i][j], 4))} />
      {on(5) && <Cap x={-2.4} y={-1.1} size={0.125} color={COL.grn}>{`${TRI} triangles: ABC, DEF, EFG`}</Cap>}
      {on(2) && <Cap x={-2.4} y={-1.4} size={0.115} color={COL.slate}>green diagonal = the degrees 2, 2, 3, 3, 3, 3, 2</Cap>}
    </group>
  );
}
export const sqDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One entry of A², A to D', name: '1 by hand', title: 'A squared, by hand', tone: 'violet', rows: rowsSq, Pic: SqPic },
  { k: 'all', cap: '2 · The general view: the whole matrix', name: '2 whole matrix', title: 'A² for all pairs', tone: 'amber', rows: rowsSq2, Pic: Sq2Pic },
];

/* ================= 6. centrality ================= */
const U = 1 / N, sA = U / DEG[0], sD = U / DEG[3], recv = 2 * sA + sD;
const rowsPr0 = [
  'PageRank: rank flows along links, split evenly',
  `start: every node 1 / ${N} = ${f3(U)}`,
  `C's neighbours: A (${DEG[0]} links), B (${DEG[1]}), D (${DEG[3]})`,
  `A sends ${f3(U)} / ${DEG[0]} = ${f3(sA)}; B the same`,
  `D sends ${f3(U)} / ${DEG[3]} = ${f3(sD)}`,
  `C receives ${f3(sA)} + ${f3(sA)} + ${f3(sD)} = ${f3(recv)}`,
  `PR(C) = ${f3((1 - DAMP) / N)} + ${DAMP} × ${f3(recv)} = ${f3(PR[1][2])}`,
];
function Pr0Pic() {
  const { on } = useRow();
  return (
    <group>
      <Graph ox={-4.7} oy={0.1} sub={(i) => (on(6) && i === 2 ? f3(PR[1][2]) : on(1) ? f3(U) : undefined)} subColor={COL.blu}
        ring={(i) => (on(2) && (i === 2 || i === 0 || i === 1 || i === 3) ? COL.org : undefined)} ecol={(k) => (on(2) && EDGES[k].includes(2) ? COL.org : undefined)} ew={(k) => (on(2) && EDGES[k].includes(2) ? 3.8 : 2.2)} />
      {on(5) && <Cap x={-2.3} y={-1.3} size={0.125} color={COL.org}>orange: the three nodes that feed C</Cap>}
      {on(6) && <Cap x={-2.3} y={-1.6} size={0.115} color={COL.slate}>{`${f3(1 - DAMP)} of rank jumps anywhere, ${DAMP} follows links`}</Cap>}
    </group>
  );
}
const ROUNDS = [0, 1, 2, 3, PRITER];
const rowsPr1 = [
  'repeat the same update for all seven nodes',
  `round 1: C rises to ${f3(PR[1][2])}, G falls to ${f3(PR[1][6])}`,
  `round 2: D ${f3(PR[2][3])}, C ${f3(PR[2][2])}`,
  `round 3: C ${f3(PR[3][2])}, D ${f3(PR[3][3])}`,
  `after ${PRITER} rounds no value moves by 0.0001`,
  `ranks add to 1 every time (${f3(PR[PRITER].reduce((a, b) => a + b, 0))})`,
];
function Pr1Pic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-3.8} top={1.5} cw={0.62} ch={0.34} size={0.12} head={NAMES} side={ROUNDS.map((r) => (r === 0 ? 'start' : `round ${r}`))}
        rows={ROUNDS.map((r) => PR[r].map((v) => f3(v)))} show={(i) => (i === 0 ? true : on(i))} fill={(i, j) => heat(PR[ROUNDS[i]][j] - 0.1, 0.1)} />
      {on(4) && <Cap x={-2.0} y={-0.5} size={0.125} color={COL.blu}>the rows settle: the last row is the answer</Cap>}
    </group>
  );
}
const rowsPr2 = [
  'degree centrality = degree / (7 − 1)',
  `C: ${DEG[2]} / 6 = ${f3(DEG[2] / 6)}; A: ${DEG[0]} / 6 = ${f3(DEG[0] / 6)}`,
  'degree ties C, D, E, F at 0.500',
  `PageRank: C ${f3(PRF[2])}, D ${f3(PRF[3])}, E ${f3(PRF[4])}, F ${f3(PRF[5])}`,
  'A and B have few links, so each sends C half its rank',
  'PageRank separates what degree ties',
];
function Pr2Pic() {
  const { t, on } = useRow();
  return (
    <group>
      <Label position={[-4.9, 1.65, 0.1]} size={0.13} color={COL.slate} anchorX="left">converged PageRank, with degree beside it</Label>
      <HBars x={-4.9} top={1.3} w={4.3} max={0.2} bh={0.26} gap={0.1} size={0.12} labW={0.5}
        items={NAMES.map((n, i) => ({ label: n, v: PRF[i], text: `${f3(PRF[i])}  (deg ${DEG[i]})`, color: on(2) && DEG[i] === 3 && !on(3) ? COL.org : i === 2 && on(3) ? COL.vio : '#94a3b8' }))}
        show={(i) => tt(t, AT(3), AT(3) + 0.8 + i * 0.05)} />
      {on(4) && <Cap x={-2.6} y={-1.45} size={0.125} color={COL.vio}>C leads: it is fed by two low-degree neighbours</Cap>}
    </group>
  );
}
export const prDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · PageRank of C, first round', name: '1 by hand', title: 'PageRank, by hand', tone: 'violet', rows: rowsPr0, Pic: Pr0Pic },
  { k: 'iter', cap: '2 · The picture: repeat until it settles', name: '2 iterate', title: 'all seven nodes', tone: 'violet', rows: rowsPr1, Pic: Pr1Pic },
  { k: 'cmp', cap: '3 · The general view: degree versus PageRank', name: '3 compare', title: 'two centralities', tone: 'amber', rows: rowsPr2, Pic: Pr2Pic },
];

/* ================= 7. Laplacian ================= */
const mi = (v: number) => String(v).replace('-', '−');
const rowsLap = [
  'L = D − A: degrees on the diagonal, minus links',
  `row C, diagonal: D[C][C] = deg C = ${DEG[2]}`,
  'row C, off-diagonal: −A, so −1 for A, B, D',
  'the others (E, F, G): 0',
  `row C = (${LAP[2].map(mi).join(', ')})`,
  `sum = −1 − 1 + ${DEG[2]} − 1 = ${LAP[2].reduce((a, b) => a + b, 0)}`,
  `every row sums to 0 (check A: 2 − 1 − 1 = ${LAP[0].reduce((a, b) => a + b, 0)})`,
];
function LapPic() {
  const { on } = useRow();
  const shown = (i: number, j: number) => i !== 2 || (j === 2 ? on(1) : ADJ[2][j] ? on(2) : on(3));
  return (
    <group>
      <MatT m={LAP} text={(i, j) => mi(LAP[i][j])} show={shown}
        fill={(i, j) => (i === j ? '#bbf7d0' : LAP[i][j] ? '#dbeafe' : i === 2 ? '#fff7ed' : '#f8fafc')} />
      {on(4) && <Cap x={-2.5} y={-0.95} size={0.125} color={COL.org}>row C: three −1s, one 3, zeros elsewhere</Cap>}
      {on(6) && <Cap x={-2.5} y={-1.25} size={0.125} color={COL.slate}>so L times (1, 1, ..., 1) is always 0</Cap>}
    </group>
  );
}
const xv = IND_LEFT, Lx = LV(xv);
const rowsQuad = [
  'give nodes a number: x = 1 on A, B, C; else 0',
  'score x·Lx = sum over edges of (x_i − x_j)²',
  'AB: (1−1)² = 0.  AC: 0.  BC: 0',
  'CD: (1−0)² = 1',
  'DE, DF, EF, EG, FG: (0−0)² = 0',
  `total = ${QUAD(xv)}: one edge joins the two sets`,
  `check: Lx = (${Lx.map(mi).join(', ')}); x·Lx = ${Lx.reduce((s, v, i) => s + v * xv[i], 0)}`,
];
function QuadPic() {
  const { on } = useRow();
  const lab = (k: number) => (on(2) && k <= 2 ? '0' : on(3) && k === 3 ? '1' : on(4) && k >= 4 ? '0' : undefined);
  return (
    <group>
      <Graph ox={-4.7} oy={0.1} fill={(i) => (on(0) ? (xv[i] ? '#dbeafe' : '#ffffff') : '#f8fafc')} ring={(i) => (on(0) ? (xv[i] ? COL.blu : '#64748b') : undefined)} sub={(i) => (on(0) ? `x = ${xv[i]}` : undefined)} subColor={COL.ink}
        elabel={lab} ecol={(k) => (on(3) && k === 3 ? COL.red : undefined)} ew={(k) => (on(3) && k === 3 ? 4 : 2.2)} />
      {on(5) && <Cap x={-2.3} y={-1.4} size={0.125} color={COL.red}>few cut edges means a small score</Cap>}
    </group>
  );
}
export const lapDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Build row C of L', name: '1 row C', title: 'Laplacian, by hand', tone: 'violet', rows: rowsLap, Pic: LapPic },
  { k: 'quad', cap: '2 · What L measures on a split', name: '2 what L measures', title: 'x·Lx, by hand', tone: 'violet', rows: rowsQuad, Pic: QuadPic },
];

/* ================= 8. spectral clustering ================= */
const F = FIED, l2 = LAMBDA[1];
const rowsEig = [
  'eigenvector v of L: Lv only rescales v',
  `numerical solve (rounded): lambda 2 = ${f3(l2)}`,
  `v_A = ${f3(F[0])}, v_B = ${f3(F[1])}, v_C = ${f3(F[2])}`,
  'row A of L: 2·v_A − v_B − v_C',
  `= 2(${f3(F[0])}) − (${f3(F[1])}) − (${f3(F[2])}) = ${f3(LV(F)[0])}`,
  `lambda 2 × v_A = ${f3(l2)} × ${f3(F[0])} = ${f3(l2 * F[0])}`,
  'equal, so v is an eigenvector',
];
const vcol = (v: number) => (v < 0 ? GRP_FILL[0] : GRP_FILL[1]);
function EigPic() {
  const { on } = useRow();
  return (
    <group>
      <Graph ox={-4.7} oy={0.1} sub={(i) => (on(2) ? f3(F[i]) : undefined)} subColor={COL.ink} fill={(i) => (on(2) ? vcol(F[i]) : '#f8fafc')} ring={(i) => (on(2) ? (F[i] < 0 ? COL.blu : COL.org) : undefined)}
        ecol={(k) => (on(3) && EDGES[k].includes(0) ? COL.vio : undefined)} ew={(k) => (on(3) && EDGES[k].includes(0) ? 3.8 : 2.2)} />
      {on(6) && <Cap x={-2.3} y={-1.4} size={0.125} color={COL.vio}>numbers from a numerical solver, shown to 3 places</Cap>}
    </group>
  );
}
const rowsClu = [
  `eigenvalues of L (numerical): ${LAMBDA.map((v) => f2(v)).join(', ')}`,
  `one 0: one connected piece. next is small: ${f3(l2)}`,
  'a small lambda 2 means a cut with few edges',
  `Fiedler vector: A, B ${f3(F[0])}, C ${f3(F[2])}`,
  `D ${f3(F[3])}, E, F ${f3(F[4])}, G ${f3(F[6])}`,
  'below 0 → group 1: {A, B, C}',
  '0 or above → group 2: {D, E, F, G}',
];
function CluPic() {
  const { on } = useRow();
  const X0 = -2.4, SC = 4.0, pos = (i: number): [number, number] => [X0 + F[i] * SC, 0.8 - NAMES.slice(0, i).filter((_, j) => Math.abs(F[j] - F[i]) < 1e-9).length * 0.4];
  return (
    <group>
      <Label position={[-2.4, 1.6, 0.1]} size={0.125} color={COL.slate}>each node placed at its Fiedler value</Label>
      <Seg a={[-4.7, 0.2]} b={[-0.45, 0.2]} color="#94a3b8" width={1.4} z={0.05} />
      <Seg a={[X0, -0.15]} b={[X0, 1.35]} color="#94a3b8" width={1.6} dashed z={0.05} />
      <Label position={[X0, -0.3, 0.1]} size={0.11} color={COL.slate}>0</Label>
      {NAMES.map((n, i) => (on(3) && (i < 3 || on(4)) ? (
        <group key={n}>
          <Seg a={[pos(i)[0], 0.2]} b={[pos(i)[0], pos(i)[1] - 0.14]} color={on(5) && i < 3 ? COL.blu : on(6) && i >= 3 ? COL.org : '#cbd5e1'} width={1.2} z={0.05} />
          <Label position={[pos(i)[0], pos(i)[1], 0.2]} size={0.16} color={on(5) && i < 3 ? COL.blu : on(6) && i >= 3 ? COL.org : COL.ink}>{n}</Label>
        </group>
      ) : null))}
      {LAMBDA.map((v, k) => (on(0) ? <Col key={k} x={-4.3 + k * 0.62} y0={-1.65} w={0.34} h={Math.max(0.012, v * 0.19)} color={k === 1 ? COL.vio : '#94a3b8'} text={f2(v)} size={0.1} /> : null))}
      {on(1) && <Label position={[-2.3, -1.9, 0.1]} size={0.11} color={COL.slate}>the seven eigenvalues of L, smallest first</Label>}
    </group>
  );
}
export const eigDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Check the Fiedler vector on row A', name: '1 check', title: 'eigenvector, by hand', tone: 'violet', rows: rowsEig, Pic: EigPic },
  { k: 'clu', cap: '2 · The general view: cut by sign', name: '2 spectral clustering', title: 'spectral clustering', tone: 'amber', rows: rowsClu, Pic: CluPic },
];

export const SqMovie = () => <Story defs={sqDefs} />;
export const PrMovie = () => <Story defs={prDefs} />;
export const LapMovie = () => <Story defs={lapDefs} />;
export const EigMovie = () => <Story defs={eigDefs} />;
void [gfill, gring, SPEC, DEGSUM];
