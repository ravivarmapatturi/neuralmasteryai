/**
 * Matrix-factorization story, part 3: negative sampling with a pairwise update, embeddings as a similarity space, the two-tower link, a recap board.
 * Each scene order: arithmetic on one concrete example (card rows appear), then the picture, then the general view.
 */
import { Arr, COL, Label, Node, Pt, Story, TasteAxes, Tbl, Txt, VecBox, Axes, Seg, useRow, type Bx, type Sc } from './MfeKit';
import {
  BPR, CATALOG, COST, FEAT, H10, H2, H3, H4, H6, HP, HT, IN, LAM, NEW_ITEM, ROT, ROT_DEG, SERVE, SIM, SIM_NN, TAGS, TOWER, UL, UN, VL, ICOL, UCOL, f2, f3, fv, rot, cosv, predL, HB,
} from './mfeStoryData';

const NF = (n: number) => n.toLocaleString('en-US');
void Seg; void Label; void LAM;

/* ================= 9. negative sampling ================= */
const hp = HP;
const r9h = () => [`Alice: positive ${IN[hp.i]}, sampled negative ${IN[hp.j]}`, `scores ${f3(hp.si)} and ${f3(hp.sj)}`, `x = ${f3(hp.si)} − ${f3(hp.sj)} = ${f3(hp.x)}`, `σ(x) = ${f3(hp.s)}, loss −ln σ = ${f3(hp.l)}`, `g = 1 − σ = ${f3(hp.g)}`, `u ← u + ${hp.eta}·g·(v₊ − v₋) = ${fv(hp.un, 3)}`, `v₊ ← ${fv(hp.vin, 3)},  v₋ ← ${fv(hp.vjn, 3)}`, `new x = ${f3(hp.xn)}, loss ${f3(hp.ln)}`];
function H9() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>Alice viewed Algebra and VecSearch; the other two are unseen</Txt>
      {IN.map((n, i) => {
        const pos = i === hp.i, neg = i === hp.j, seen = i < 2;
        return <Node key={n} x={-4.4 + i * 1.25} y={1.1} w={1.15} h={0.5} label={n} size={0.12} color={pos ? COL.grn : neg && on(0) ? COL.red : COL.slate} fill={pos ? '#dcfce7' : neg && on(0) ? '#fee2e2' : seen ? '#f1f5f9' : '#ffffff'} />;
      })}
      {on(0) && <Txt x={-4.85} y={0.55} size={0.11} color={COL.slate}>green: a view we saw. red: an unseen item picked at random</Txt>}
      {on(3) && <Txt x={-4.85} y={0.0} size={0.14} color={COL.ink}>{`σ(x) = 1 / (1 + e^(−x)) = ${f3(hp.s)}`}</Txt>}
      {on(5) && <VecBox x={-3.9} y={-0.6} v={hp.un} name="new u" color={COL.blu} fill="#dbeafe" d={3} w={0.8} />}
      {on(7) && <Txt x={-4.85} y={-1.2} size={0.14} color={COL.grn}>{`the pair is a little better ordered: ${f3(hp.x)} → ${f3(hp.xn)}`}</Txt>}
    </group>
  );
}
const dr = BPR.draws.slice(0, 10);
const r9p = () => [`${BPR.pos.length} viewed cells = ${BPR.pos.length} pairs per pass`, 'each pair: one viewed, one random unseen', 'next pass draws new negatives', 'a blank is never called "disliked"', 'only the order inside a pair is trained'];
function P9() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>pairs drawn in the first pass (seeded)</Txt>
      <Tbl x={-4.7} top={1.5} cw={[1.2, 1.4, 1.5]} ch={0.26} size={0.11} head={['user', 'viewed', 'random unseen']} rows={dr.map((d) => [UN[d.u], IN[d.i], IN[d.j]])} show={(i) => on(Math.min(4, Math.floor(i / 2.5))) } fill={(_, j) => (j === 1 ? '#dcfce7' : j === 2 ? '#fee2e2' : '#f8fafc')} />
    </group>
  );
}
const aucAt = BPR.aucC;
const pairsN = BPR.pos.reduce((s, p) => s + BPR.negOf(p.u).length, 0);
const r9g = () => [`${pairsN} (viewed, unseen) pairs in this table`, `ordered right at the start: ${f2(aucAt[0] * 100, 0)}%`, `after 1 pass: ${f2(aucAt[1] * 100, 0)}%`, `after 5 passes: ${f2(aucAt[2] * 100, 0)}%`, `after 20 passes: ${f2(aucAt[3] * 100, 0)}%`, `all ${NF(CATALOG.users)} × ${NF(CATALOG.items)} cells = ${NF(COST.full)}`, `sampled: ${NF(CATALOG.users)}×${CATALOG.posPerUser}×${1 + CATALOG.m} = ${NF(COST.sampled)} per pass`];
function G9() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>share of training pairs the model orders correctly (not held out)</Txt>
      <Tbl x={-4.7} top={1.4} cw={[1.4, 1.6]} ch={0.36} size={0.13} head={['pass', 'pairs right']} rows={[0, 1, 5, 20].map((e, k) => [String(e), `${f2(aucAt[k] * 100, 0)}%`])} show={(i) => on(1 + i)} />
      {on(5) && <Txt x={-4.85} y={-0.4} color={COL.slate}>{`made-up catalogue: 1,000,000 users, 100,000 items,`}</Txt>}
      {on(5) && <Txt x={-4.85} y={-0.62} color={COL.slate}>{`20 views each, 4 sampled negatives per view`}</Txt>}
      {on(6) && <Txt x={-4.85} y={-1.0} size={0.14} color={COL.grn}>{`about ${NF(Math.round(COST.full / COST.sampled))} times fewer terms per pass`}</Txt>}
    </group>
  );
}
export function SamplingMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · One viewed item against one random unseen item', title: 'a pairwise update', tone: 'blue', rows: r9h(), Draw: H9 },
    { key: 'pic', name: '2 the picture', cap: '2 · The pairs of one pass', title: 'sampled pairs', tone: 'rose', rows: r9p(), Draw: P9 },
    { key: 'gen', name: '3 the general view', cap: '3 · It learns the order, and it is cheap', title: 'order and cost', tone: 'violet', rows: r9g(), Draw: G9 },
  ];
  return <Story scenes={S} />;
}

/* ================= 10. neighbours and rotation ================= */
const h10 = H10, A10 = VL[0], B10 = VL[1];
const sq = (v: number) => f3(v * v);
const r10h = () => [`Algebra ${fv(A10)}, VecSearch ${fv(B10)}`, `dot = ${f3(A10[0] * B10[0])} + ${f3(A10[1] * B10[1])} = ${f3(h10.d)}`, `|Algebra| = √(${sq(A10[0])} + ${sq(A10[1])}) = ${f3(h10.na)}`, `|VecSearch| = √(${sq(B10[0])} + ${sq(B10[1])}) = ${f3(h10.nb)}`, `cos = ${f3(h10.d)} / (${f3(h10.na)} × ${f3(h10.nb)}) = ${f3(h10.cos)}`, `Algebra–GraphRAG: cos ${f3(SIM[0][3])}`, `nearest to Algebra: ${IN[SIM_NN[0].b]}`];
function H10c() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>cosine: dot product divided by both lengths, so only direction counts</Txt>
      <VecBox x={-3.9} y={1.3} v={A10} name="Algebra" color={COL.grn} fill="#dcfce7" />
      <VecBox x={-3.9} y={0.7} v={B10} name="VecSearch" color={COL.amb} fill="#fef3c7" />
      {on(1) && <Txt x={-3.9} y={0.15} size={0.14} color={COL.vio}>{`dot ${f3(h10.d)}`}</Txt>}
      {on(4) && <Txt x={-3.9} y={-0.4} size={0.2} color={COL.grn}>{`cosine ${f3(h10.cos)}`}</Txt>}
      {on(4) && <Txt x={-4.85} y={-0.95} size={0.11} color={COL.slate}>1 = same direction, 0 = unrelated, −1 = opposite</Txt>}
    </group>
  );
}
const B10b: Bx = { x0: -4.9, y0: -1.7, w: 3.5, h: 3.4, xr: [-2, 2.6], yr: [-1, 2.6] };
const r10p = () => [`rotate every vector by ${ROT_DEG}°`, `Alice · TwoTower ${f3(ROT.before)} → ${f3(ROT.after)}`, `cos Algebra–VecSearch ${f3(ROT.cosBefore)} → ${f3(ROT.cosAfter)}`, 'the whole map spins; nothing between points changes', 'so one axis alone means nothing', 'angles and dot products do'];
function P10() {
  const { on } = useRow();
  return (
    <group>
      <Axes b={B10b} title="items before (solid) and after rotating 40° (small)" xl="hidden dim 1" yl="hidden dim 2" xt={[-2, -1, 0, 1, 2]} yt={[-1, 0, 1, 2]} ts={0.1}>
        {IN.map((n, i) => <Pt key={n} b={B10b} v={VL[i]} kind="i" k={i} arrow label={n} dy={i === 0 ? -0.16 : 0.05} size={0.09} />)}
        {on(0) && IN.map((_, i) => <Pt key={`r${i}`} b={B10b} v={rot(VL[i])} kind="i" k={i} arrow ghost />)}
      </Axes>
    </group>
  );
}
const r10g = () => ['cosine between every pair of items:', ...SIM_NN.map((x) => `${IN[x.a]} → ${IN[x.b]}  ${f2(x.s)}`), 'a plain dot product also counts length', `serve: ${NF(SERVE.items)} × ${SERVE.k} × 4 bytes ≈ ${f2((SERVE.items * SERVE.k * 4) / 1e9)} GB`, 'an approximate-neighbour index avoids scanning it'];
function G10() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>cosine between item vectors</Txt>
      <Tbl x={-4.2} top={1.4} cw={0.85} ch={0.42} size={0.12} head={IN} side={IN} rows={SIM.map((r) => r.map((v) => f2(v)))} show={() => on(1)} fill={(i, j) => (i === j ? '#f1f5f9' : SIM[i][j] > 0.7 ? '#bbf7d0' : SIM[i][j] < 0.3 ? '#fecaca' : '#fef3c7')} headSize={0.09} />
    </group>
  );
}
export function NeighbourMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · How close are two items?', title: 'cosine', tone: 'blue', rows: r10h(), Draw: H10c },
    { key: 'pic', name: '2 the picture', cap: '2 · Spin the map: nothing changes', title: 'rotation', tone: 'amber', rows: r10p(), Draw: P10 },
    { key: 'gen', name: '3 the general view', cap: '3 · Neighbours of every item', title: 'similarity table', tone: 'violet', rows: r10g(), Draw: G10 },
  ];
  return <Story scenes={S} />;
}

/* ================= 11. two-tower ================= */
const ht = HT, tg = TOWER.t, ix = ht.idx;
const avg2 = (a: number, b: number) => f3((a + b) / 2);
const r11h = () => [`${NEW_ITEM.name}: new, no row in V, no ratings`, `tags: ${ix.map((k) => TAGS[k]).join(' + ')}`, `retrieval = avg(VecSearch, TwoTower) = (${avg2(VL[1][0], VL[2][0])}, ${avg2(VL[1][1], VL[2][1])}) ≈ ${fv(tg[1])}`, `graphs = GraphRAG = ${fv(tg[3])}`, `v = ((${f2(tg[1][0])} + ${f2(tg[3][0])})/2, (${f2(tg[1][1])} + ${f2(tg[3][1])})/2) = ${fv(ht.v, 3)}`, `Alice · v: ${f2(UL[0][0])}×${f3(ht.v[0])} = ${f3(ht.s.p1)}, ${f2(UL[0][1])}×${f3(ht.v[1])} = ${f3(ht.s.p2)}`, `sum = ${f3(ht.s.s)}`, 'a table of ids could not score it'];
function H11() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>a tag has a vector; an item is the average of its tags</Txt>
      {on(2) && <VecBox x={-3.9} y={1.3} v={tg[1]} name="retrieval" color={COL.amb} fill="#fef3c7" />}
      {on(3) && <VecBox x={-3.9} y={0.7} v={tg[3]} name="graphs" color={COL.red} fill="#fee2e2" />}
      {on(4) && <VecBox x={-3.9} y={0.0} v={ht.v} name="new item v" color={COL.org} fill="#ffedd5" d={3} w={0.8} />}
      {on(5) && <VecBox x={-3.9} y={-0.7} v={[ht.s.p1, ht.s.p2]} name="products" color={COL.vio} fill="#ede9fe" d={3} w={0.8} />}
      {on(6) && <Txt x={-3.9} y={-1.25} size={0.18} color={COL.grn}>{`Alice scores it ${f3(ht.s.s)}`}</Txt>}
    </group>
  );
}
const r11p = () => ['tower vector against learned vector:', ...IN.map((n, i) => `${n}: cos ${f2(TOWER.fit[i].cos)}, gap ${f2(TOWER.fit[i].err)}`), `new item lands at ${fv(ht.v)}`, 'untrained averages: only a sketch of a tower'];
function P11() {
  const { on } = useRow();
  return (
    <group>
      <TasteAxes title="learned items (solid), tower (small), new item">
        {IN.map((n, i) => <Pt key={n} v={VL[i]} kind="i" k={i} label={n} dy={i === 0 ? -0.16 : 0.05} size={0.09} />)}
        {on(1) && IN.map((_, i) => <Pt key={`t${i}`} v={TOWER.fit[i].e} kind="i" k={i} ghost />)}
        {on(5) && <Pt v={ht.v} kind="i" k={0} color={COL.org} label={NEW_ITEM.name} arrow size={0.1} />}
        <Pt v={UL[0]} kind="u" k={0} label="Alice" dy={0.12} size={0.09} />
      </TasteAxes>
    </group>
  );
}
const r11g = () => ['matrix factorization: u = row of U, by id', 'two-tower: u = f(user features)', 'two-tower: v = g(item features)', 'score is the same dot product u · v', 'a new item with tags has a vector at once', 'trained on logged clicks with sampled negatives'];
function G11() {
  const { on } = useRow();
  return (
    <group>
      {on(1) && <Node x={-4.1} y={1.2} w={1.5} h={0.42} label="user features" color={COL.blu} fill="#dbeafe" size={0.11} />}
      {on(1) && <Arr a={[-3.35, 1.2]} b={[-2.85, 1.2]} color={COL.slate} />}
      {on(1) && <Node x={-2.2} y={1.2} w={1.2} h={0.42} label="user tower" color={COL.blu} fill="#ffffff" size={0.11} />}
      {on(2) && <Node x={-4.1} y={0.4} w={1.5} h={0.42} label="item features" color={COL.org} fill="#ffedd5" size={0.11} />}
      {on(2) && <Arr a={[-3.35, 0.4]} b={[-2.85, 0.4]} color={COL.slate} />}
      {on(2) && <Node x={-2.2} y={0.4} w={1.2} h={0.42} label="item tower" color={COL.org} fill="#ffffff" size={0.11} />}
      {on(3) && <Arr a={[-1.55, 1.2]} b={[-0.9, 0.85]} color={COL.slate} />}
      {on(3) && <Arr a={[-1.55, 0.4]} b={[-0.9, 0.75]} color={COL.slate} />}
      {on(3) && <Node x={-0.35} y={0.8} w={1.0} h={0.42} label="u · v" color={COL.vio} fill="#ede9fe" size={0.13} />}
      {on(0) && <Txt x={-4.85} y={-0.4} size={0.11} color={COL.slate}>matrix factorization is this picture</Txt>}
      {on(0) && <Txt x={-4.85} y={-0.65} size={0.11} color={COL.slate}>with both towers replaced by id lookups</Txt>}
    </group>
  );
}
export function TowerMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Score a brand-new item', title: 'cold start', tone: 'blue', rows: r11h(), Draw: H11 },
    { key: 'pic', name: '2 the picture', cap: '2 · Where a tag-built item lands', title: 'tower sketch', tone: 'amber', rows: r11p(), Draw: P11 },
    { key: 'gen', name: '3 the general view', cap: '3 · The same dot, two towers', title: 'two-tower', tone: 'violet', rows: r11g(), Draw: G11 },
  ];
  return <Story scenes={S} />;
}

/* ================= 12. recap board ================= */
const r12 = () => [`table: ${12} of 16 known`, `blank filled: ${f3(H2.s)}`, `loss ${f3(H3.total)} = ${f3(H3.sseHand)} + ${f3(H3.penHand)}`, `SGD: ${f3(H4.p)} → ${f3(H4.pn)}`, `ALS: Alice = (${f2(H6.x[0])}, ${f2(H6.x[1])})`, `biases alone: ${f3(HB.pred)}`, `cosine ${f3(H10.cos)}`];
function B12() {
  const { on } = useRow();
  const N = (x: number, y: number, l: string, c: string, f: string, k: number) => on(k) && <Node x={x} y={y} w={1.55} h={0.5} label={l} color={c} fill={f} size={0.11} />;
  return (
    <group>
      {N(-4.1, 1.2, 'table with gaps', COL.slate, '#f1f5f9', 0)}
      {N(-2.1, 1.2, 'u · v fills a blank', COL.blu, '#dbeafe', 1)}
      {N(-0.1, 1.2, 'loss: known + λ', COL.red, '#fee2e2', 2)}
      {N(-4.1, 0.2, 'SGD or ALS', COL.grn, '#dcfce7', 3)}
      {N(-2.1, 0.2, 'ALS: exact rows', COL.teal, '#ccfbf1', 4)}
      {N(-0.1, 0.2, 'add biases', COL.amb, '#fef3c7', 5)}
      {N(-4.1, -0.8, 'item neighbours', COL.vio, '#ede9fe', 6)}
      {[0, 1].map((k) => on(k + 1) && <Arr key={k} a={[-3.3 + k * 2, 1.2]} b={[-2.9 + k * 2, 1.2]} color={COL.slate} />)}
    </group>
  );
}
export function BoardMovie() {
  const S: Sc[] = [{ key: 'gen', name: 'the whole path', cap: 'From a table with holes to a map of tastes', title: 'recap in numbers', tone: 'teal', rows: r12(), Draw: B12 }];
  return <Story scenes={S} />;
}
void cosv; void predL; void ICOL; void UCOL; void FEAT; void Seg;
