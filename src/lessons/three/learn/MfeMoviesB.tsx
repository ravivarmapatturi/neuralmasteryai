/**
 * Matrix-factorization story, part 2: the seeded training run and its map, ALS (one row by hand), biases, implicit feedback.
 * Each scene order: arithmetic on one concrete example (card rows appear), then the picture, then the general view.
 */
import { Arr, Axes, COL, HBars, Label, Node, Poly, Pt, R, Seg, Story, TasteAxes, Tbl, Txt, bx, by, rateFill, tt, useRow, useSceneTime, Grid, MB, type Bx, type Sc } from './MfeKit';
import {
  ALS_FROM_INIT, ALS_ROUND, B, C, EPOCHS, H6, H8, HB, IALS, IALS_UNW, IN, LAM, MAP_COS, MU, N_OBS, P_IMP, PEN_OF, SEED, SEEDS_RMSE, SGD, SGD_UP_EPOCHS, SSE_OF, UN, UCOL, ICOL, W_IMP, WTOT, f1, f2, f3, fv,
} from './mfeStoryData';

const f4 = (v: number) => f2(v, 4);
const sn = (e: number) => SGD.snaps[e];

/* ================= 5. the seeded run ================= */
const PASSES = [0, 1, 5, 20, 50, 200];
const r5h = () => [...PASSES.map((e) => `pass ${e}: ${f1(SSE_OF(sn(e).U, sn(e).V))} + ${f2(PEN_OF(sn(e).U, sn(e).V))} = ${f1(SGD.lossC[e])}`), `RMSE on known cells: ${f2(SGD.rmseC[0])} → ${f3(SGD.rmseC[EPOCHS])}`, `pass = 12 updates, seed ${SEED}`];
function H5() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>loss = fit error + penalty, after each stretch of training</Txt>
      <Tbl x={-4.7} top={1.4} cw={[1.0, 1.3, 1.3, 1.3]} ch={0.36} size={0.13} head={['pass', 'fit', 'penalty', 'loss']}
        rows={PASSES.map((e) => [String(e), f1(SSE_OF(sn(e).U, sn(e).V)), f2(PEN_OF(sn(e).U, sn(e).V)), f1(SGD.lossC[e])])} show={(i) => on(i)} fill={(_, j) => (j === 3 ? '#dbeafe' : '#f8fafc')} />
      {on(6) && <Txt x={-4.85} y={-1.1} color={COL.slate}>{`fit error falls a lot; the penalty grows from ${f2(PEN_OF(sn(0).U, sn(0).V))} to ${f2(PEN_OF(sn(EPOCHS).U, sn(EPOCHS).V))}`}</Txt>}
    </group>
  );
}
const BC: Bx = { x0: -4.9, y0: -1.4, w: 6.2, h: 3.0, xr: [0, 100], yr: [0, 160] };
const plateau = SGD.lossC.slice(5, 11);
const r5p = () => [`start: loss ${f1(SGD.lossC[0])}`, `pass 5: ${f1(SGD.lossC[5])}`, `passes 5 to 10 sit near ${f1(Math.min(...plateau))}–${f1(Math.max(...plateau))}`, `pass 20: ${f1(SGD.lossC[20])}`, `pass 100: ${f2(SGD.lossC[100])}`, `pass 200: ${f2(SGD.lossC[EPOCHS])}`, `went up on ${SGD_UP_EPOCHS.length} of ${EPOCHS} passes`];
function P5() {
  const t = useSceneTime(), k = Math.max(2, Math.floor(tt(t, 0.5, 5.5) * 101));
  return (
    <group>
      <Axes b={BC} title="loss after each pass (first 100 passes)" xl="pass" yl="loss" xt={[0, 25, 50, 75, 100]} yt={[0, 50, 100, 150]} ts={0.1}>
        <Poly b={BC} xy={SGD.lossC.slice(0, k).map((v, i) => [i, v] as [number, number])} color={COL.blu} width={2.6} />
      </Axes>
      <Txt x={-3.2} y={0.95} size={0.11} color={COL.org}>flat stretch: all vectors first agree on one direction</Txt>
    </group>
  );
}
const r5g = () => [`Alice–Bob cosine ${f2(MAP_COS.aliceBob)}`, `Charlie–Diana cosine ${f2(MAP_COS.charlieDiana)}`, `Algebra–VecSearch ${f2(MAP_COS.algVec)}`, `TwoTower–GraphRAG ${f2(MAP_COS.ttGraph)}`, `Algebra–GraphRAG ${f2(MAP_COS.algGraph)}`, `20 other seeds: final RMSE ${f3(SEEDS_RMSE[0])}–${f3(SEEDS_RMSE[1])}`, 'the map is an arc, not two clean clusters'];
function G5() {
  const { on } = useRow();
  const trail = (k: number, kind: 'u' | 'i') => PASSES_T.map((e) => (kind === 'u' ? sn(e).U[k] : sn(e).V[k]));
  return (
    <group>
      <TasteAxes title={`start (small) to pass ${EPOCHS}`}>
        {UN.map((_, u) => <Poly key={`u${u}`} b={MB} xy={trail(u, 'u')} color={UCOL[u]} width={1.2} />)}
        {IN.map((_, i) => <Poly key={`i${i}`} b={MB} xy={trail(i, 'i')} color={ICOL[i]} width={1.2} />)}
        {UN.map((n, u) => <Pt key={n} v={sn(EPOCHS).U[u]} kind="u" k={u} label={n} dx={-0.05} dy={0.17} />)}
        {IN.map((n, i) => <Pt key={n} v={sn(EPOCHS).V[i]} kind="i" k={i} label={n} dx={0.0} dy={-0.17} />)}
      </TasteAxes>
      {on(5) && <Txt x={-1.3} y={-1.5} size={0.1} color={COL.slate}>circles = users, squares = items</Txt>}
    </group>
  );
}
const PASSES_T = [0, 1, 5, 20, 50, 200];
export function RunMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Loss at six moments of one run', title: 'training, in numbers', tone: 'blue', rows: r5h(), Draw: H5 },
    { key: 'pic', name: '2 the picture', cap: '2 · The loss curve', title: 'the curve', tone: 'amber', rows: r5p(), Draw: P5 },
    { key: 'gen', name: '3 the general view', cap: '3 · Where users and items ended up', title: 'the learned map', tone: 'violet', rows: r5g(), Draw: G5 },
  ];
  return <Story scenes={S} />;
}

/* ================= 6. ALS ================= */
const h6 = H6;
const r6h = () => [`Alice rated ${h6.ix.map((i, k) => `${IN[i]} ${h6.y[k]}`).join(', ')}`, `their v (held fixed): ${h6.A.map((v) => fv(v)).join(' ')}`, `AᵀA = [[${f4(h6.a)}, ${f4(h6.b)}], [${f4(h6.b)}, ${f4(h6.d)}]]`, `+ λI (λ = ${LAM}): diagonal ${f4(h6.a2)}, ${f4(h6.d2)}`, `Aᵀr = (${f4(h6.p)}, ${f4(h6.q)})`, `det = ${f4(h6.a2)}×${f4(h6.d2)} − ${f4(h6.b)}² = ${f4(h6.det)}`, `u = (${f2(h6.x[0])}, ${f2(h6.x[1])})`, `check: u·v = ${h6.res.map((r) => f2(r.p)).join(', ')} for ${h6.y.join(', ')}`];
function H6c() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>fix every item vector, find the best u for Alice by a 2 × 2 solve</Txt>
      <Tbl x={-4.7} top={1.4} cw={[1.1, 0.8, 0.8, 0.8]} ch={0.34} size={0.12} head={['item', 'v₁', 'v₂', 'rating']} rows={h6.ix.map((i, k) => [IN[i], f2(h6.A[k][0]), f2(h6.A[k][1]), String(h6.y[k])])} show={() => on(1)} />
      {on(2) && <Txt x={-4.85} y={0.0} size={0.12}>{`AᵀA + λI = [[${f4(h6.a2)}, ${f4(h6.b)}], [${f4(h6.b)}, ${f4(h6.d2)}]]`}</Txt>}
      {on(4) && <Txt x={-4.85} y={-0.35} size={0.12}>{`right side Aᵀr = (${f4(h6.p)}, ${f4(h6.q)})`}</Txt>}
      {on(6) && <Txt x={-4.85} y={-0.8} size={0.17} color={COL.grn}>{`Alice's new vector (${f2(h6.x[0])}, ${f2(h6.x[1])})`}</Txt>}
      {on(7) && <Txt x={-4.85} y={-1.25} size={0.11} color={COL.slate}>far from 5, 4, 1: the item vectors are still the small start values</Txt>}
    </group>
  );
}
const BA: Bx = { x0: -4.9, y0: -1.4, w: 6.2, h: 3.0, xr: [0, 40], yr: [0, 45] };
const r6p = () => [`ALS round 1: loss ${f1(ALS_ROUND(1))}`, `round 5: ${f1(ALS_ROUND(5))}`, `round 10: ${f1(ALS_ROUND(10))}`, `round 40: ${f2(ALS_ROUND(40))}`, `SGD pass 40: ${f2(SGD.lossC[40])}`, `SGD pass 200: ${f2(SGD.lossC[EPOCHS])}`, 'a round = 8 solves, a pass = 12 nudges'];
function P6() {
  const t = useSceneTime(), k = Math.max(2, Math.floor(tt(t, 0.5, 5.5) * 41));
  return (
    <group>
      <Axes b={BA} title="loss: ALS rounds against SGD passes" xl="round / pass" xt={[0, 10, 20, 30, 40]} yt={[0, 10, 20, 30, 40]} ts={0.1}>
        <Poly b={BA} xy={SGD.lossC.slice(0, k).map((v, i) => [i, Math.min(v, 45)] as [number, number])} color={COL.blu} width={2.2} />
        <Poly b={BA} xy={Array.from({ length: Math.min(40, k - 1) }, (_, i) => [i + 1, ALS_ROUND(i + 1)] as [number, number])} color={COL.org} width={2.6} />
      </Axes>
      <Txt x={-4.6} y={1.35} size={0.11} color={COL.org}>— ALS</Txt>
      <Txt x={-4.6} y={1.15} size={0.11} color={COL.blu}>— SGD (clipped at 45)</Txt>
    </group>
  );
}
const alsUp = ALS_FROM_INIT.curve.slice(1).filter((v, k) => v > ALS_FROM_INIT.curve[k] + 1e-9).length;
const r6g = () => ['loop: fix V, solve every user', 'then fix U, solve every item', 'each solve is exact, so loss cannot rise', `ALS: loss rose on ${alsUp} of ${ALS_FROM_INIT.curve.length - 1} half-steps`, `SGD: loss rose on ${SGD_UP_EPOCHS.length} of ${EPOCHS} passes`, 'users are independent: solve them in parallel'];
function G6() {
  const { on } = useRow();
  return (
    <group>
      {on(0) && UN.map((n, u) => <Node key={n} x={-4.2} y={1.2 - u * 0.55} w={1.2} h={0.4} label={`${n} solve`} size={0.1} color={UCOL[u]} fill="#ffffff" />)}
      {on(1) && IN.map((n, i) => <Node key={n} x={-1.6} y={1.2 - i * 0.55} w={1.4} h={0.4} label={`${n} solve`} size={0.1} color={ICOL[i]} fill="#ffffff" />)}
      {on(1) && <Arr a={[-3.55, 0.3]} b={[-2.35, 0.3]} color={COL.slate} />}
      {on(1) && <Arr a={[-2.35, -0.2]} b={[-3.55, -0.2]} color={COL.slate} />}
      {on(5) && <Txt x={-4.85} y={-1.3} size={0.12} color={COL.slate}>four small independent systems per half-step</Txt>}
    </group>
  );
}
export function AlsMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Solve Alice exactly', title: 'one row, 2 × 2', tone: 'blue', rows: r6h(), Draw: H6c },
    { key: 'pic', name: '2 the picture', cap: '2 · ALS against SGD', title: 'loss curves', tone: 'amber', rows: r6p(), Draw: P6 },
    { key: 'gen', name: '3 the general view', cap: '3 · Alternate, never go up', title: 'the loop', tone: 'violet', rows: r6g(), Draw: G6 },
  ];
  return <Story scenes={S} />;
}

/* ================= 7. biases ================= */
const sumR = N_OBS * MU;
const tt3 = HB.iAlg[2];
const r7h = () => [`mean of the ${N_OBS} known ratings: ${sumR}/${N_OBS} = ${f1(MU)}`, `TwoTower: ${tt3.vals.join(', ')} → mean ${f3(tt3.mean)}`, `item bias = ${f3(tt3.mean)} − ${f1(MU)} = ${f3(HB.ib)}`, `Alice minus mean minus item bias: ${HB.uAl.map((x) => f3(x.res)).join(', ')}`, `user bias = their mean = ${f3(HB.ub)}`, `${f1(MU)} + (${f3(HB.ub)}) + ${f3(HB.ib)} = ${f3(HB.pred)}`, 'full model: add u · v on top'];
function H7() {
  const { on } = useRow();
  const bx0 = [-4.9, -3.5, -2.1, -0.7];
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>Alice × TwoTower from biases alone</Txt>
      {on(0) && <Node x={bx0[0] + 0.6} y={0.9} w={1.2} h={0.5} label={`μ = ${f1(MU)}`} color={COL.slate} fill="#f1f5f9" size={0.13} />}
      {on(4) && <Node x={bx0[1] + 0.6} y={0.9} w={1.2} h={0.5} label={`b_u ${f3(HB.ub)}`} color={COL.blu} fill="#dbeafe" size={0.12} />}
      {on(2) && <Node x={bx0[2] + 0.6} y={0.9} w={1.2} h={0.5} label={`b_i +${f3(HB.ib)}`} color={COL.org} fill="#ffedd5" size={0.12} />}
      {on(5) && <Node x={bx0[3] + 0.6} y={0.9} w={1.2} h={0.5} label={`= ${f3(HB.pred)}`} color={COL.grn} fill="#dcfce7" size={0.14} />}
      {on(5) && [0, 1, 2].map((k) => <Label key={k} position={[bx0[k] + 1.3, 0.9, 0.1]} size={0.2} color={COL.slate}>{k === 2 ? '=' : '+'}</Label>)}
      {on(6) && <Txt x={-4.85} y={0.0} size={0.12} color={COL.slate}>ŷ = μ + b_u + b_i + u · v</Txt>}
    </group>
  );
}
const r7p = () => [`user biases: ${B.userB.map((v) => f2(v)).join(', ')}`, `item biases: ${B.itemB.map((v) => f2(v)).join(', ')}`, 'all within ±0.17 stars', `guess the mean: RMSE ${f3(B.rmseMu)}`, `mean + biases: ${f3(B.rmseBias)}`, `mean + biases + dot: ${f3(B.rmseBiasMf)}`, 'this table is balanced: biases barely help'];
function P7() {
  const { on } = useRow();
  const row = (name: string, v: number, y: number, c: string) => (
    <group key={name}>
      <Label position={[-3.3, y, 0.1]} size={0.1} color={c} anchorX="right">{name}</Label>
      <R x={v >= 0 ? -3.2 : -3.2 + v * 6} y={y - 0.09} w={Math.max(0.02, Math.abs(v) * 6)} h={0.18} color={c} opacity={0.8} z={0.05} />
      <Label position={[v >= 0 ? -3.2 + v * 6 + 0.08 : -3.2 + 0.08, y, 0.1]} size={0.09} color="#0f172a" anchorX="left">{`${v >= 0 ? '+' : ''}${f2(v)}`.replace('+-', '−')}</Label>
    </group>
  );
  return (
    <group>
      <Seg a={[-3.2, 1.7]} b={[-3.2, -1.7]} color="#cbd5e1" width={1.2} z={0.04} />
      {on(0) && UN.map((n, u) => row(n, B.userB[u], 1.6 - u * 0.32, UCOL[u]))}
      {on(1) && IN.map((n, i) => row(n, B.itemB[i], 0.2 - i * 0.32, ICOL[i]))}
      {on(2) && <Txt x={-4.85} y={-1.4} size={0.11} color={COL.slate}>bars: how much more (right) or less (left) generous than the mean</Txt>}
    </group>
  );
}
const r7g = () => ['hide one known rating, predict it', `guess the mean: ${f3(B.looMu)}`, `mean + biases: ${f3(B.looBias)}`, `dot product only: ${f3(B.looMf)}`, `biases + dot: ${f3(B.looBoth)}`, 'three ratings per user: bias estimates are noisy', 'biases pay when raters differ and counts are large'];
function G7() {
  const { on } = useRow();
  const items = [{ label: 'mean', v: B.looMu, text: f3(B.looMu), color: COL.slate }, { label: '+ biases', v: B.looBias, text: f3(B.looBias), color: COL.blu }, { label: 'dot only', v: B.looMf, text: f3(B.looMf), color: COL.amb }, { label: 'both', v: B.looBoth, text: f3(B.looBoth), color: COL.vio }];
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>average error on a hidden rating, λ = 0.1 (12 hold-outs)</Txt>
      <HBars x={-4.85} top={1.35} w={4.6} items={items} max={3.0} bh={0.34} gap={0.22} size={0.13} labW={1.1} show={(i) => (on(1 + i) ? 1 : 0)} />
    </group>
  );
}
export function BiasMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · A prediction from biases alone', title: 'μ + b_u + b_i', tone: 'blue', rows: r7h(), Draw: H7 },
    { key: 'pic', name: '2 the picture', cap: '2 · How big the biases are here', title: 'the biases', tone: 'teal', rows: r7p(), Draw: P7 },
    { key: 'gen', name: '3 the general view', cap: '3 · Do they help on a tiny table?', title: 'hold-outs again', tone: 'rose', rows: r7g(), Draw: G7 },
  ];
  return <Story scenes={S} />;
}

/* ================= 8. implicit feedback ================= */
const UIv = H8;
const r8h = () => [`Alice's views: ${C[0].join(', ')}`, 'p = 1 if viewed else 0;  w = 1 + c', ...UIv.cells.map((c) => `${IN[c.i]}: p=${c.p}, w=${c.w}, ŷ=${f3(c.est)} → ${c.w}×(${c.p}−${f3(c.est)})² = ${f3(c.l)}`), `sum = ${f3(UIv.sum)}`, 'a zero means "not seen": weight 1, weak push'];
function H8c() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>views per topic; blue = more views = more confidence</Txt>
      <Grid x={-4.2} top={1.4} cs={0.9} ch={0.5} cells={(u, i) => ({ t: String(C[u][i]), fill: C[u][i] === 0 ? '#f1f5f9' : `rgb(${Math.round(219 - 30 * C[u][i])},${Math.round(234 - 22 * C[u][i])},254)`, color: C[u][i] === 0 ? COL.slate : COL.ink })} show={() => on(0)} hs={0.1} size={0.18} />
      {on(2) && <Txt x={-4.85} y={-0.75} size={0.11} color={COL.blu}>{`Alice's weights: ${UIv.cells.map((c) => c.w).join(', ')}`}</Txt>}
      {on(6) && <Txt x={-4.85} y={-1.5} size={0.15} color={COL.grn}>{`Alice's weighted loss ${f3(UIv.sum)}`}</Txt>}
    </group>
  );
}
const r8p = () => ['p = 1 where viewed, 0 elsewhere', `positive cells: weights add to ${WTOT.pos}`, `${WTOT.neg} zero cells: weight 1 each = ${WTOT.neg}`, 'all 16 cells are in the loss now', 'α = 1: 3 views → w = 4', 'α = 10: 3 views → w = 31', 'α says how far to trust a count'];
function P8() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>every cell: preference p and its weight w</Txt>
      <Grid x={-4.2} top={1.4} cs={0.9} ch={0.5} cells={(u, i) => ({ t: `${P_IMP[u][i]} × ${W_IMP[u][i]}`, fill: P_IMP[u][i] ? `rgb(${Math.round(219 - 14 * W_IMP[u][i])},${Math.round(234 - 12 * W_IMP[u][i])},254)` : '#f1f5f9', color: P_IMP[u][i] ? COL.ink : COL.slate })} show={() => on(0)} hs={0.1} size={0.14} />
      {on(3) && <Txt x={-4.85} y={-0.9} color={COL.slate}>each cell reads  p × w</Txt>}
    </group>
  );
}
const UNS = IALS.unseen;
const r8g = () => ['train on all 16 cells with the weights', 'then rank the never-viewed cells:', ...UNS.slice(0, 2).map((x) => `${UN[x.u]} × ${IN[x.i]}: ${f2(IALS.score(x.u, x.i))}`), `Alice: ${f2(IALS.score(0, 2))} > ${f2(IALS.score(0, 3))}, same order unweighted`, 'scores approximate 0 or 1, not stars', 'solving one user needs VᵀV once, not 16 cells'];
function G8() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>scores for the cells nobody viewed</Txt>
      <Tbl x={-4.7} top={1.4} cw={[1.5, 1.3, 1.5]} ch={0.34} size={0.12} head={['cell', 'weighted', 'all weights 1']} rows={UNS.map((x) => [`${UN[x.u]} × ${IN[x.i]}`, f2(IALS.score(x.u, x.i)), f2(IALS_UNW.score(x.u, x.i))])} show={() => on(1)} fill={(_, j) => (j === 1 ? '#dbeafe' : '#f8fafc')} />
      {on(4) && <Txt x={-4.85} y={-1.05} color={COL.slate}>on this tiny table the weights change the numbers, not the order</Txt>}
    </group>
  );
}
export function ImplicitMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Views become p and w', title: 'confidence', tone: 'blue', rows: r8h(), Draw: H8c },
    { key: 'pic', name: '2 the picture', cap: '2 · Every cell now counts', title: 'p × w', tone: 'teal', rows: r8p(), Draw: P8 },
    { key: 'gen', name: '3 the general view', cap: '3 · Ranking the unseen', title: 'unseen cells', tone: 'violet', rows: r8g(), Draw: G8 },
  ];
  return <Story scenes={S} />;
}
void bx; void by; void rateFill; void IALS;
