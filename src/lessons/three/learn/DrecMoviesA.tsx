/**
 * Deep-recommender story movies, part 1: embedding lookup, the two towers, the in-batch softmax, ANN retrieval.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: drecStoryData.ts.
 */
import { ALL_SCORES, ANN, ANN_HITS, BATCH, BIG, BIGANN, BLOSS, BLOSSQ, BLOSS_MEAN, BP, BPQ, BS, BSQ, CLUSTER, GRAD_U0, ITEMS, ITEM_E, IV, ONE_HOT, ONE_ITEM, LOOKUP, QSHARE, S0_NEW, UPRE, IPRE, USERS, USER_E, UV, U0_NEW, WI, WU, dot, nz, v2 } from './drecStoryData';
import { Arr, Card, Cell, COL, Grid, Hbar, Label, Mv, Node, R, Vec, at, blue, dur, sp, useRow } from './DrecKit';
import { Axes, Dot, Seg, bx, by, type Bx } from './ProbKit';

const n3 = (v: number) => nz(v, 3);
const SHORT = ['Heist', 'Noir', 'Space', 'Robot', 'Rom', 'Cook'];
const itemRows = ITEM_E.map((r) => r.map((v) => nz(v, 1)));

/* ================= 1. embedding lookup ================= */
type E1 = 'hand' | 'table' | 'scale';
function E1Hand() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">one-hot of “Robot” (id 3) times the item table E (6 × 3, made-up)</Label>
      <Label position={[-4.2, 1.35, 0.1]} size={0.115} color={COL.slate}>one-hot</Label>
      {s(1) && ITEMS.map((n, i) => <group key={n}><Label position={[-4.75, 1.05 - i * 0.3, 0.1]} size={0.115} color={COL.slate} anchorX="left">{n}</Label><Cell x={-3.95} y={1.05 - i * 0.3} w={0.5} h={0.3} fill={ONE_HOT[i] ? '#fed7aa' : '#f1f5f9'} text={String(ONE_HOT[i])} /></group>)}
      <Grid x={-3.0} top={1.2} cw={0.62} ch={0.3} vals={itemRows} cols={['d1', 'd2', 'd3']} fill={(r) => (s(1) && r === ONE_ITEM ? '#fed7aa' : '#f1f5f9')} />
      <Label position={[-4.75, -1.1, 0.1]} size={0.13} color={COL.ink} anchorX="left">result:</Label>
      {[2, 3, 4].map((r, c) => s(r) && <Cell key={c} x={-3.75 + c * 0.7} y={-1.1} w={0.62} h={0.36} fill="#bbf7d0" text={nz(LOOKUP[c], 1)} size={0.14} />)}
      {s(6) && <Label position={[-1.5, -1.1, 0.1]} size={0.12} color={COL.org} anchorX="left">= row 3 of E, copied</Label>}
      <Card title="one-hot times a table" rows={['Robot is id 3 of the ids 0..5', `one-hot x = (${ONE_HOT.join(', ')})`, `col 1: 0×0.9+0×0.7+0×−0.2+1×0+… = ${nz(LOOKUP[0], 1)}`, `col 2: …+1×0.8+… = ${nz(LOOKUP[1], 1)}`, `col 3: …+1×0.7+… = ${nz(LOOKUP[2], 1)}`, <>{'x · E = '}{sp(COL.grn, v2(LOOKUP, 1))}</>, 'a one-hot picks one row: no', 'multiplying needed, just read it']} />
    </group>
  );
}
function E1Table() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">two ids, two lookups, six numbers go into the model</Label>
      <Label position={[-3.9, 1.33, 0.1]} size={0.115} color={COL.slate}>user table (4 × 3)</Label>
      <Grid x={-4.5} top={1.2} cw={0.62} ch={0.3} rows={USERS} vals={USER_E.map((r) => r.map((v) => nz(v, 1)))} fill={(r) => (s(1) && r === 0 ? '#bfdbfe' : '#f1f5f9')} />
      <Label position={[-1.1, 1.33, 0.1]} size={0.115} color={COL.slate}>item table (6 × 3)</Label>
      <Grid x={-1.9} top={1.2} cw={0.62} ch={0.3} rows={ITEMS} vals={itemRows} fill={(r) => (s(2) && r === ONE_ITEM ? '#fed7aa' : '#f1f5f9')} />
      {s(3) && <Label position={[-4.5, -0.3, 0.1]} size={0.13} color={COL.ink} anchorX="left">model input: (0.8, 0.3, −0.2 | 0, 0.8, 0.7)</Label>}
      {s(3) && [...USER_E[0], ...ITEM_E[ONE_ITEM]].map((v, i) => <Cell key={i} x={-4.2 + i * 0.58 + (i > 2 ? 0.15 : 0)} y={-0.8} w={0.55} h={0.36} fill={i < 3 ? '#bfdbfe' : '#fed7aa'} text={nz(v, 1)} />)}
      <Card title="a lookup per id" tone="blue" rows={['user Asha, id 0: row 0 of 4×3', `= ${v2(USER_E[0], 1)}`, 'item Robot, id 3: row 3 of 6×3', `= ${v2(ITEM_E[ONE_ITEM], 1)}`, 'six numbers go on, side by side', `table sizes: 4×3 = 12, 6×3 = 18`, 'training moves only the rows read', 'the rows start random, then learn']} />
    </group>
  );
}
function E1Scale() {
  const s = useRow();
  const batch = 1024, touched = batch * BIG.dim;
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">a real item table: one row per id</Label>
      <R x={-4.5} y={-1.4} w={1.6} h={2.8} color="#e2e8f0" z={0.03} />
      <Label position={[-3.7, 0.0, 0.1]} size={0.13} color={COL.slate}>1,000,000 rows</Label>
      {s(3) && <R x={-4.5} y={0.55} w={1.6} h={0.04} color={COL.org} z={0.06} />}
      {s(3) && <Label position={[-2.7, 0.55, 0.1]} size={0.12} color={COL.org} anchorX="left">← the one row a click reads</Label>}
      <Label position={[-4.75, -1.75, 0.1]} size={0.12} color={COL.slate} anchorX="left">each row has 64 numbers, one float is 4 bytes</Label>
      <Card title="why ids need care" tone="amber" rows={[`${BIG.ids.toLocaleString('en-US')} ids × ${BIG.dim} numbers`, `= ${BIG.params.toLocaleString('en-US')} parameters`, `× 4 bytes = ${(BIG.bytes / 1e6).toFixed(0)} MB`, `a batch of ${batch} clicks reads ${batch} rows`, `${batch} × ${BIG.dim} = ${touched.toLocaleString('en-US')} numbers move`, `that is ${nz((touched / BIG.params) * 100, 2)}% of the table`, 'rare ids get few updates: their rows', 'stay near random (a cold-start cousin)']} />
    </group>
  );
}
export function EmbMovie() {
  return <Mv<E1> keys={['hand', 'table', 'scale']} dur={{ hand: dur(8), table: dur(8), scale: dur(8) }}
    cap={{ hand: '1 · One-hot times table: reading one row', table: '2 · One lookup per id, then the model', scale: '3 · The same table at a million ids' }} names={{ hand: '1 by hand', table: '2 two ids', scale: '3 at scale' }}
    render={(k) => (k === 'hand' ? <E1Hand /> : k === 'table' ? <E1Table /> : <E1Scale />)} />;
}

/* ================= 2. the two towers ================= */
type T2 = 'hand' | 'plane' | 'matrix';
const FIN = (x: number, a: number) => nz(x, a);
function T2Hand() {
  const s = useRow();
  const eu = USER_E[0], ei = ITEM_E[0];
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">Asha (user tower) and Heist (item tower), one dot product</Label>
      <Label position={[-4.75, 1.2, 0.1]} size={0.12} color={COL.blu} anchorX="left">user tower</Label>
      <Vec x={-4.7} top={1.0} v={eu} cs={0.3} show={s(0)} />
      {s(1) && <Arr a={[-3.75, 0.55]} b={[-3.2, 0.55]} color={COL.blu} />}
      {s(1) && <Node x={-2.8} y={0.55} w={0.8} h={0.4} label="W, ReLU" color={COL.blu} size={0.1} />}
      {s(1) && <Arr a={[-2.4, 0.55]} b={[-1.8, 0.55]} color={COL.blu} />}
      <Vec x={-1.7} top={0.85} v={UV[0]} cs={0.3} show={s(2)} name="u" />
      <Label position={[-4.75, -0.35, 0.1]} size={0.12} color={COL.org} anchorX="left">item tower</Label>
      <Vec x={-4.7} top={-0.55} v={ei} cs={0.3} show={s(3)} />
      {s(4) && <Arr a={[-3.75, -1.0]} b={[-3.1, -1.0]} color={COL.org} />}
      {s(4) && <Node x={-2.75} y={-1.0} w={0.8} h={0.4} label="W, ReLU" color={COL.org} size={0.1} />}
      {s(4) && <Arr a={[-2.4, -1.0]} b={[-1.8, -1.0]} color={COL.org} />}
      <Vec x={-1.7} top={-0.7} v={IV[0]} cs={0.3} show={s(5)} name="v" />
      {s(6) && <Node x={0.4} y={-0.1} w={0.9} h={0.45} label="u · v" color={COL.grn} size={0.14} />}
      {s(6) && <Arr a={[-1.3, 0.4]} b={[-0.1, 0]} color={COL.slate} />}
      {s(6) && <Arr a={[-1.3, -0.75]} b={[-0.1, -0.2]} color={COL.slate} />}
      {s(6) && <Label position={[1.4, -0.1, 0.1]} size={0.15} color={COL.grn}>{n3(dot(UV[0], IV[0]))}</Label>}
      <Card title="tower, tower, dot" rows={[`Asha's row ${v2(eu, 1)}`, `user: (1·0.8+0.5·0.3, 0.5·0.3−0.2) = ${v2(UPRE[0])}`, <>{'ReLU keeps positives: u = '}{sp(COL.blu, v2(UV[0]))}</>, `Heist's row ${v2(ei, 1)}`, `item: (0.9+0.5·−0.1, 0.2−0.05) = ${v2(IPRE[0])}`, <>{'v = '}{sp(COL.org, v2(IV[0]))}</>, <>{`u·v = ${n3(UV[0][0])}×${n3(IV[0][0])} + 0×${n3(IV[0][1])} = `}{sp(COL.grn, n3(dot(UV[0], IV[0])))}</>, 'W weights are made up here']} />
    </group>
  );
}
const PB: Bx = { x0: -4.5, y0: -1.5, w: 4.4, h: 3.0, xr: [-0.2, 1.3], yr: [-0.15, 1.3] };
function T2Plane() {
  const s = useRow();
  const u = UV[0];
  return (
    <group>
      <Axes b={PB} title="item vectors v and Asha's vector u" xt={[0, 0.5, 1]} yt={[0, 0.5, 1]} ts={0.1}>
        {IV.map((v, i) => s(1) && <group key={i}><Dot p={[bx(PB, v[0]), by(PB, v[1])]} r={0.09} color={COL.org} /><Label position={[bx(PB, v[0]) + 0.05, by(PB, v[1]) + 0.2, 0.2]} size={0.11} color={COL.ink}>{ITEMS[i]}</Label></group>)}
        {s(2) && <Seg a={[bx(PB, 0), by(PB, 0)]} b={[bx(PB, u[0]), by(PB, u[1])]} color={COL.blu} width={3} />}
        {s(2) && <Dot p={[bx(PB, u[0]), by(PB, u[1])]} r={0.1} color={COL.blu} />}
      </Axes>
      <Card title="scores along u" rows={[`u(Asha) = ${v2(u)}`, 'items drawn at their v', 'u points right: items far right win', ...[0, 1, 2].map((i) => `Asha · ${ITEMS[i]} = ${n3(dot(u, IV[i]))}`), 'Space has a tall v, but u has no up part', 'a dot product = length × alignment']} />
    </group>
  );
}
function T2Matrix() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">score of every user with every item: one dot product each</Label>
      <Grid x={-4.2} top={1.25} cw={0.72} ch={0.38} rows={USERS} cols={SHORT} vals={ALL_SCORES.map((r) => r.map((v) => nz(v, 2)))} shade={ALL_SCORES.map((r) => r.map((v) => v / 1.2))} hiRow={s(2) ? 0 : undefined} />
      {s(4) && <Label position={[-4.75, -0.65, 0.1]} size={0.13} color={COL.org} anchorX="left">item vectors never change per request: store them</Label>}
      <Card title="U times Vᵀ" tone="blue" rows={['4 users × 6 items = 24 dots', `Asha's row: ${ALL_SCORES[0].map((v) => nz(v, 2)).join(' ')}`, 'best for Asha: Heist', 'item vectors depend only on the item', 'so compute them once, offline', 'online: one user tower pass', 'then rank by dot product', 'that is retrieval, next steps']} />
    </group>
  );
}
export function TowerMovie() {
  return <Mv<T2> keys={['hand', 'plane', 'matrix']} dur={{ hand: dur(8), plane: dur(8), matrix: dur(8) }}
    cap={{ hand: '1 · Asha and Heist: two towers, one dot product', plane: '2 · Items as points, a user as a direction', matrix: '3 · Every user with every item' }} names={{ hand: '1 one pair', plane: '2 picture', matrix: '3 all pairs' }}
    render={(k) => (k === 'hand' ? <T2Hand /> : k === 'plane' ? <T2Plane /> : <T2Matrix />)} />;
}

/* ================= 3. in-batch softmax ================= */
type S3 = 'hand' | 'push' | 'logq';
const BN = BATCH.map(([u, i]) => `${USERS[u]}-${ITEMS[i]}`);
function S3Hand() {
  const s = useRow();
  const e = BS[0].map((v) => Math.exp(v)), z = e.reduce((a, b) => a + b, 0);
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">a batch of three clicks; row = user, column = the three clicked items</Label>
      <Grid x={-3.6} top={1.3} cw={1.0} ch={0.38} rows={BATCH.map(([u]) => USERS[u])} cols={BATCH.map(([, i]) => ITEMS[i])} vals={BS.map((r) => r.map((v) => nz(v, 3)))} fill={(r, c) => (r === c ? '#bbf7d0' : '#f1f5f9')} hiRow={s(1) ? 0 : undefined} />
      {s(3) && <Label position={[-1.9, -0.1, 0.1]} size={0.12} color={COL.slate}>row 0 as probabilities</Label>}
      {BP[0].map((p, b) => s(3) && <Hbar key={b} x0={-3.6} y={-0.4 - b * 0.3} len={p * 3} h={0.2} color={b === 0 ? COL.grn : '#cbd5e1'} text={n3(p)} label={ITEMS[BATCH[b][1]]} lx={-3.7} />)}
      <Card title="softmax over the batch" tone="green" rows={['the diagonal = the real clicks', `row 0 scores: ${BS[0].map((v) => nz(v, 3)).join(', ')}`, `exp: ${e.map((v) => nz(v, 3)).join(', ')}, sum ${n3(z)}`, `P(Heist) = ${n3(e[0])} / ${n3(z)} = ${n3(BP[0][0])}`, <>{`loss = −ln ${n3(BP[0][0])} = `}{sp(COL.red, n3(BLOSS[0]))}</>, `rows 1, 2: ${n3(BLOSS[1])}, ${n3(BLOSS[2])}`, `batch loss = mean = ${n3(BLOSS_MEAN)}`, 'other clicks serve as the negatives']} />
    </group>
  );
}
function S3Push() {
  const s = useRow();
  const g = GRAD_U0, v0 = IV[0];
  const items = BATCH.map(([, i]) => IV[i]);
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">row 0 pulls Asha's vector toward Heist and away from the others</Label>
      <Axes b={PB} xt={[0, 0.5, 1]} yt={[0, 0.5, 1]} ts={0.1}>
        {items.map((v, i) => <group key={i}><Dot p={[bx(PB, v[0]), by(PB, v[1])]} r={0.09} color={i === 0 ? COL.grn : COL.slate} /><Label position={[bx(PB, v[0]) + 0.05, by(PB, v[1]) + 0.2, 0.2]} size={0.11} color={COL.ink}>{ITEMS[BATCH[i][1]]}</Label></group>)}
        <Dot p={[bx(PB, UV[0][0]), by(PB, UV[0][1])]} r={0.1} color={COL.blu} />
        {s(5) && <Arr a={[bx(PB, UV[0][0]), by(PB, UV[0][1])]} b={[bx(PB, U0_NEW[0]), by(PB, U0_NEW[1])]} color={COL.blu} width={3} />}
        {s(5) && <Dot p={[bx(PB, U0_NEW[0]), by(PB, U0_NEW[1])]} r={0.1} color="#93c5fd" />}
      </Axes>
      <Card title="gradient on u" tone="blue" rows={[`P = ${BP[0].map((p) => nz(p, 3)).join(', ')}`, 'gradient = Σ (P − target) · v', `= ${nz(BP[0][0] - 1, 3)}·${v2(v0)} + ${n3(BP[0][1])}·${v2(IV[2])}`, `  + ${n3(BP[0][2])}·${v2(IV[4])} = ${v2(g, 3)}`, 'step u ← u − 0.5 × gradient', <>{'new u = '}{sp(COL.blu, v2(U0_NEW, 3))}</>, `Asha·Heist: ${n3(BS[0][0])} → ${n3(S0_NEW)}`, '(same push goes to v and the tables)']} />
    </group>
  );
}
function S3LogQ() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">popular items show up as negatives more often: correct for it</Label>
      <Grid x={-3.6} top={1.3} cw={1.0} ch={0.38} rows={['q (share)', 'raw s', 's − ln q']} cols={BATCH.map(([, i]) => ITEMS[i])} vals={[QSHARE.map((q) => nz(q, 2)), BS[0].map((v) => nz(v, 3)), BSQ[0].map((v) => nz(v, 3))]} fill={(r) => (r === 2 ? '#fef3c7' : '#f1f5f9')} />
      {BPQ[0].map((p, b) => s(5) && <Hbar key={b} x0={-3.6} y={-0.5 - b * 0.3} len={p * 3} h={0.2} color={b === 0 ? COL.amb : '#cbd5e1'} text={n3(p)} label={ITEMS[BATCH[b][1]]} lx={-3.7} />)}
      <Card title="logQ correction" tone="amber" rows={['q = share of clicks (made-up):', `Heist ${QSHARE[0]}, Space ${QSHARE[1]}, Romcom ${QSHARE[2]}`, `s' = s − ln q: ${BATCH.map((_, b) => nz(-Math.log(QSHARE[b]), 3)).join(' ')} added`, `row 0 becomes ${BSQ[0].map((v) => nz(v, 3)).join(', ')}`, `P(Heist) = ${n3(BPQ[0][0])}`, <>{`loss ${n3(BLOSS[0])} → `}{sp(COL.red, n3(BLOSSQ[0]))}</>, 'a popular item as a negative now', 'counts for less: no over-pushing']} />
    </group>
  );
}
export function SoftmaxMovie() {
  return <Mv<S3> keys={['hand', 'push', 'logq']} dur={{ hand: dur(8), push: dur(8), logq: dur(8) }}
    cap={{ hand: '1 · Softmax loss of one row of the batch', push: '2 · The gradient moves the user vector', logq: '3 · Subtracting log q for popular items' }} names={{ hand: '1 loss', push: '2 the push', logq: '3 logQ' }}
    render={(k) => (k === 'hand' ? <S3Hand /> : k === 'push' ? <S3Push /> : <S3LogQ />)} />;
}
void BN; void blue; void FIN; void WU; void WI; void BLOSSQ;

/* ================= 4. ANN ================= */
type A4 = 'hand' | 'plane' | 'big';
function A4Hand() {
  const s = useRow();
  const u = UV[0];
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">Asha: scan all six items, or only the cluster that looks closest</Label>
      <Grid x={-4.5} top={1.3} cw={0.72} ch={0.38} cols={SHORT} rows={['u · v', 'cluster']} vals={[IV.map((v) => nz(dot(u, v), 2)), CLUSTER.asg.map((a) => (a === 0 ? 'A' : 'B'))]} fill={(r, c) => (r === 1 ? (CLUSTER.asg[c] === 0 ? '#fed7aa' : '#bfdbfe') : s(1) && c === 0 ? '#bbf7d0' : '#f1f5f9')} />
      {s(3) && <Label position={[-4.75, 0.1, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`centres: A ${v2(CLUSTER.c[0])}  B ${v2(CLUSTER.c[1])}`}</Label>}
      {s(5) && <Label position={[-4.75, -0.3, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`all four users: ${ANN_HITS} of 4 got the exact best item`}</Label>}
      {s(5) && ANN.map((a, k) => <Label key={k} position={[-4.75, -0.65 - k * 0.27, 0.1]} size={0.115} color={a.exact === a.approx ? COL.grn : COL.red} anchorX="left">{`${USERS[k]}: exact ${ITEMS[a.exact]}, probe ${a.probed === 0 ? 'A' : 'B'} gives ${ITEMS[a.approx]}`}</Label>)}
      <Card title="exact against probing" tone="green" rows={['exact: 6 dot products, best Heist', `u·centres: A ${n3(dot(u, CLUSTER.c[0]))}, B ${n3(dot(u, CLUSTER.c[1]))}`, 'A is closer: probe only A', 'A holds Heist, Noir, Romcom: 3 dots', `cost 2 + 3 = ${ANN[0].dots} dots, not 6`, 'best in A: Heist, same answer', `all four users: ${ANN_HITS} of 4 exact`, 'probing can miss: it is approximate']} />
    </group>
  );
}
function A4Plane() {
  const s = useRow();
  return (
    <group>
      <Axes b={PB} title="items by cluster, centres as rings" xt={[0, 0.5, 1]} yt={[0, 0.5, 1]} ts={0.1}>
        {IV.map((v, i) => <group key={i}><Dot p={[bx(PB, v[0]), by(PB, v[1])]} r={0.09} color={CLUSTER.asg[i] === 0 ? COL.org : COL.blu} /><Label position={[bx(PB, v[0]) + 0.05, by(PB, v[1]) + 0.2, 0.2]} size={0.11} color={COL.ink}>{ITEMS[i]}</Label></group>)}
        {CLUSTER.c.map((c, k) => s(2) && <Dot key={k} p={[bx(PB, c[0]), by(PB, c[1])]} r={0.15} color={k === 0 ? '#fdba74' : '#93c5fd'} z={0.04} />)}
        {s(4) && <Seg a={[bx(PB, 0), by(PB, 0)]} b={[bx(PB, UV[0][0]), by(PB, UV[0][1])]} color={COL.vio} width={3} />}
      </Axes>
      <Card title="the index idea" tone="violet" rows={['group items near each other', 'orange = A, blue = B', 'a centre = the mean of its group', "Asha's arrow points toward A", 'only items in A are scored', 'a miss happens when the best item', 'sits across the border', 'real indexes use many small lists']} />
    </group>
  );
}
function A4Big() {
  const s = useRow();
  const per = Math.round(BIGANN.n / BIGANN.lists);
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">dot products per request, 10 million items</Label>
      <Hbar x0={-4.0} y={0.7} len={3.6} h={0.4} color="#94a3b8" text={BIGANN.brute.toLocaleString('en-US')} label="scan all" lx={-4.1} />
      {s(4) && <Hbar x0={-4.0} y={0.0} len={Math.max(3.6 * BIGANN.dots / BIGANN.brute, 0.04)} h={0.4} color={COL.grn} text={BIGANN.dots.toLocaleString('en-US')} label="probe 8 lists" lx={-4.1} />}
      <Card title="why an index" tone="green" rows={[`${BIGANN.n.toLocaleString('en-US')} items in ${BIGANN.lists.toLocaleString('en-US')} lists`, `each list ≈ ${per.toLocaleString('en-US')} items`, `step 1: ${BIGANN.lists.toLocaleString('en-US')} dots with the centres`, `step 2: probe 8 lists = 8 × ${per.toLocaleString('en-US')}`, `total ${BIGANN.dots.toLocaleString('en-US')} against ${BIGANN.brute.toLocaleString('en-US')}`, `about ${nz(BIGANN.brute / BIGANN.dots, 0)}× fewer dots`, 'price: some true best items missed', 'tune probes: recall against speed']} />
    </group>
  );
}
export function AnnMovie() {
  return <Mv<A4> keys={['hand', 'plane', 'big']} dur={{ hand: dur(8), plane: dur(8), big: dur(8) }}
    cap={{ hand: '1 · Exact scan against probing one cluster', plane: '2 · Clusters of item vectors', big: '3 · The same idea at ten million items' }} names={{ hand: '1 by hand', plane: '2 picture', big: '3 at scale' }}
    render={(k) => (k === 'hand' ? <A4Hand /> : k === 'plane' ? <A4Plane /> : <A4Big />)} />;
}
void R; void at; void BSQ; void ITEM_E; void ONE_HOT;
