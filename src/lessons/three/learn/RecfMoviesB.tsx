/**
 * Recommendation foundations, part 2: user-user and item-item collaborative filtering, sparsity and cold start.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: recfStoryData.ts.
 */
import { Cap, COL, Label, Node, R as Rect, SBars, Story, Tbl, useRow, type SceneDef } from './RecfKit';
import {
  BLANK, COUNT_CO, COUNT_CO_SPARSE, FEAT, ICF, ICNT, IDET, IMEAN, INAME, IPRED, ISIM, ITEMS, KNOWN, NEW_CONTENT, NEW_FEAT, NI, NU, PAIRS, PAIRS_OK, PAIRS_OK_SPARSE, PROF, R, UCF, UDET, UMEAN, UPRED, USERS,
  USIM, f2, f3, known, norm, sum,
} from './recfStoryData';

const nm = (i: number) => `${ITEMS[i]} ${INAME[i]}`;
const sg = (v: number) => f3(v);
const BLU = COL.blu, ORG = COL.org;

/** two bars per group (one per series), up or down from the baseline */
function PairBars({ groups, a, b, an, bn, show, x = -4.6 }: { groups: string[]; a: number[]; b: number[]; an: string; bn: string; show: (s: 0 | 1) => boolean; x?: number }) {
  const base = 0.3, gw = 1.5, sc = 0.5;
  return (
    <group>
      <Rect x={x - 0.1} y={base - 0.006} w={groups.length * gw + 0.1} h={0.012} color="#94a3b8" z={0.05} />
      {groups.map((g, k) => {
        const cx = x + 0.7 + k * gw;
        return (
          <group key={g}>
            {[a[k], b[k]].map((v, s) => (show(s as 0 | 1) ? (
              <group key={s}>
                <Rect x={cx + (s ? 0.05 : -0.45)} y={v >= 0 ? base : base + v * sc} w={0.4} h={Math.max(Math.abs(v) * sc, 0.012)} color={s ? ORG : BLU} opacity={0.85} z={0.06} />
                <Label position={[cx + (s ? 0.25 : -0.25), v >= 0 ? base + v * sc + 0.13 : base + v * sc - 0.13, 0.1]} size={0.115} color={COL.ink}>{f2(v)}</Label>
              </group>
            ) : null))}
            <Label position={[cx, -1.25, 0.1]} size={0.125} color={COL.slate}>{g}</Label>
          </group>
        );
      })}
      <Label position={[x + 0.1, 1.85, 0.1]} size={0.125} color={BLU} anchorX="left">{`blue: ${an}`}</Label>
      <Label position={[x + 2.5, 1.85, 0.1]} size={0.125} color={ORG} anchorX="left">{`orange: ${bn}`}</Label>
    </group>
  );
}

/* ================= 5. user-user CF ================= */
const D01 = UDET(0, 1);
const cen = (u: number, items: number[], c: number[]) => items.map((i, k) => `${R[u][i]} − ${f2(UMEAN[u])} = ${f2(c[k])}`).join(', ');
const rowsUsim = [
  `means: Ana ${f2(UMEAN[0])}, Ben ${f2(UMEAN[1])} (over what each rated)`,
  `both rated ${D01.co.map((i) => ITEMS[i]).join(', ')}`,
  `Ana centred: ${cen(0, D01.co, D01.cu)}`,
  `Ben centred: ${cen(1, D01.co, D01.cv)}`,
  `dot = ${D01.cu.map((x, k) => `${f2(x)}×${f2(D01.cv[k])}`).join(' + ')} = ${f2(D01.dot)}`,
  `|Ana| = ${f3(D01.nu)}, |Ben| = ${f3(D01.nv)}`,
  `sim = ${f2(D01.dot)} / (${f3(D01.nu)} × ${f3(D01.nv)}) = ${sg(D01.sim)}`,
];
function UsimPic() {
  const { on } = useRow();
  return (
    <group>
      <PairBars groups={D01.co.map((i) => ITEMS[i])} a={D01.cu} b={D01.cv} an="Ana − her mean" bn="Ben − his mean" show={(s) => (s === 0 ? on(2) : on(3))} />
      {on(6) && <Cap x={-3.3} y={-1.75} size={0.13} color={COL.grn}>{`same sign on all three items: sim ${sg(D01.sim)}`}</Cap>}
    </group>
  );
}
const P5 = UPRED(0, 4);
const rowsUpred = [
  `rated ${ITEMS[4]}: ${P5.parts.map((p) => `${USERS[p.v]} ${p.r}`).join(', ')}`,
  `similarity to Ana: ${P5.parts.map((p) => `${USERS[p.v]} ${sg(p.sim)}`).join(', ')}`,
  `deviations: ${P5.parts.map((p) => `${USERS[p.v]} ${f2(p.dev)}`).join(', ')} (r − own mean)`,
  `top = ${P5.parts.map((p) => `${sg(p.sim)}×${f2(p.dev)}`).join(' + ')} = ${f3(P5.num)}`,
  `bottom = ${P5.parts.map((p) => f3(Math.abs(p.sim))).join(' + ')} = ${f3(P5.den)}`,
  `adjustment = ${f3(P5.num)} / ${f3(P5.den)} = ${f3(P5.adj)}`,
  `prediction = ${f2(UMEAN[0])} + ${f3(P5.adj)} = ${f3(P5.pred)}`,
];
function UpredPic() {
  const { on } = useRow();
  const rows = [...P5.parts.map((p) => [USERS[p.v], sg(p.sim), f2(p.dev), f3(p.contrib)]), ['total', f3(P5.den), '', f3(P5.num)]];
  return (
    <group>
      <Tbl x={-4.5} top={1.4} cw={[0.85, 0.9, 0.95, 1.05]} ch={0.4} size={0.12} head={['neighbour', 'sim', 'r − mean', 'sim × dev']} rows={rows}
        show={(i, j) => (i === 3 ? (j === 1 ? on(4) : j === 3 ? on(3) : false) : j === 0 ? on(0) : j === 1 ? on(1) : j === 2 ? on(2) : on(3))}
        fill={(i, j) => (i === 3 ? '#e2e8f0' : j === 1 ? (P5.parts[i].sim < 0 ? '#fecaca' : '#bbf7d0') : '#f8fafc')} />
      {on(5) && <Cap x={-3.2} y={-0.8} size={0.13} color={COL.ink}>{`${f3(P5.num)} / ${f3(P5.den)} = ${f3(P5.adj)}`}</Cap>}
      {on(6) && <Cap x={-3.2} y={-1.2} size={0.15} color={COL.grn}>{`Ana, ${ITEMS[4]}: ${f3(P5.pred)} stars`}</Cap>}
    </group>
  );
}
const P4 = UPRED(0, 3);
const rowsUall = [
  'similarity of Ana to each other user',
  `${USERS[1]} ${sg(USIM[0][1])} and ${USERS[3]} ${sg(USIM[0][3])}: similar taste`,
  `${USERS[2]} ${sg(USIM[0][2])} and ${USERS[4]} ${sg(USIM[0][4])}: opposite taste`,
  `a negative neighbour's ratings count the other way`,
  `${ITEMS[3]}: ${f2(UMEAN[0])} + ${f3(P4.adj)} = ${f3(P4.pred)}`,
  `${ITEMS[4]}: ${f2(UMEAN[0])} + ${f3(P5.adj)} = ${f3(P5.pred)}`,
  `Ana's order: ${ITEMS[4]}, then ${ITEMS[3]}`,
];
function UallPic() {
  const { on } = useRow();
  return (
    <group>
      <Label position={[-4.7, 1.55, 0.1]} size={0.13} color={COL.slate} anchorX="left">similarity of Ana to each other user</Label>
      <SBars x={-4.6} base={0.4} scale={0.9} gap={1.1} bw={0.55} size={0.125} labelY={-0.85} digits={3}
        items={[1, 2, 3, 4].map((v) => ({ name: USERS[v], v: USIM[0][v], color: USIM[0][v] > 0 ? COL.grn : COL.red }))} show={(i) => on(i % 2 === 0 ? 1 : 2)} />
      {on(2) && <Cap x={-3.4} y={-1.3} size={0.12} color={COL.slate}>Cy's value comes from only two shared items: weak evidence</Cap>}
      {on(6) && <Node x={-2.9} y={-1.75} w={4.2} h={0.32} label={`${nm(4)} ${f2(P5.pred)}  >  ${nm(3)} ${f2(P4.pred)}`} color={COL.grn} size={0.115} />}
    </group>
  );
}
export const userDefs: SceneDef[] = [
  { k: 'sim', cap: '1 · How alike are Ana and Ben?', name: '1 similarity', title: 'user similarity, by hand', rows: rowsUsim, Pic: UsimPic },
  { k: 'pred', cap: '2 · Predict Ana on I5 from her neighbours', name: '2 prediction', title: 'weighted prediction, by hand', tone: 'green', rows: rowsUpred, Pic: UpredPic },
  { k: 'all', cap: '3 · The general view: all neighbours', name: '3 all users', title: 'who counts for Ana', tone: 'amber', rows: rowsUall, Pic: UallPic },
];

/* ================= 6. item-item CF ================= */
const I15 = IDET(4, 0);
const rowsIsim = [
  `${ITEMS[0]} and ${ITEMS[4]} were both rated by ${I15.co.map((u) => USERS[u]).join(' and ')}`,
  'centre each rating on that user\'s own mean',
  `${ITEMS[0]}: ${I15.co.map((u, k) => `${USERS[u]} ${R[u][0]} − ${f2(UMEAN[u])} = ${f2(I15.cj[k])}`).join(', ')}`,
  `${ITEMS[4]}: ${I15.co.map((u, k) => `${USERS[u]} ${R[u][4]} − ${f2(UMEAN[u])} = ${f2(I15.ci[k])}`).join(', ')}`,
  `dot = ${I15.ci.map((x, k) => `${f2(x)}×${f2(I15.cj[k])}`).join(' + ')} = ${f3(I15.dot)}`,
  `|${ITEMS[0]}| = |${ITEMS[4]}| = √${f3(I15.dot)} = ${f3(I15.ni)}`,
  `sim = ${f3(I15.dot)} / (${f3(I15.ni)} × ${f3(I15.nj)}) = ${sg(I15.sim)}`,
];
function IsimPic() {
  const { on } = useRow();
  return (
    <group>
      <PairBars groups={I15.co.map((u) => USERS[u])} a={I15.cj} b={I15.ci} an={`${ITEMS[0]} − user mean`} bn={`${ITEMS[4]} − user mean`} show={(s) => (s === 0 ? on(2) : on(3))} x={-4.4} />
      {on(6) && <Cap x={-3.2} y={-1.8} size={0.125} color={COL.org}>identical pairs, sim 1.000; but only two raters back it</Cap>}
    </group>
  );
}
const IP5 = IPRED(0, 4);
const rowsIpred = [
  `Ana rated ${known(0).map((j) => `${ITEMS[j]} ${R[0][j]}`).join(', ')}`,
  `sim(${ITEMS[4]}, ·): ${known(0).map((j) => `${ITEMS[j]} ${sg(ISIM[4][j])}`).join(', ')}`,
  `keep only positive similarities: ${IP5.parts.map((p) => ITEMS[p.j]).join(', ')}`,
  `top = ${IP5.parts.map((p) => `${sg(p.sim)}×${p.r}`).join(' + ')} = ${f3(IP5.num)}`,
  `bottom = ${IP5.parts.map((p) => sg(p.sim)).join(' + ')} = ${f3(IP5.den)}`,
  `prediction = ${f3(IP5.num)} / ${f3(IP5.den)} = ${f3(IP5.pred)}`,
];
function IpredPic() {
  const { on } = useRow();
  const js = known(0);
  return (
    <group>
      <Label position={[-4.7, 1.85, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`similarity of ${ITEMS[4]} to each item Ana rated`}</Label>
      <SBars x={-4.6} base={0.4} scale={0.75} gap={1.1} bw={0.55} size={0.125} labelY={-0.85} digits={3}
        items={js.map((j) => ({ name: `${ITEMS[j]} (${R[0][j]})`, v: ISIM[4][j], color: ISIM[4][j] > 0 ? (on(2) ? COL.grn : '#94a3b8') : on(2) ? '#e2e8f0' : COL.red }))} show={() => on(1)} />
      {on(5) && <Cap x={-3.3} y={-1.4} size={0.15} color={COL.grn}>{`Ana, ${ITEMS[4]}: ${f3(IP5.pred)} stars`}</Cap>}
    </group>
  );
}
const rowsIcmp = [
  `${ITEMS[3]}: item-item ${f2(ICF(0, 3))}, user-user ${f2(UCF(0, 3))}`,
  `${ITEMS[4]}: item-item ${f2(ICF(0, 4))}, user-user ${f2(UCF(0, 4))}`,
  `both methods put ${ITEMS[4]} first for Ana`,
  'item-item: table of item similarities, built offline',
  'item tastes drift slowly, there are fewer items than users',
  'the list can say "because you rated I1 and I2"',
];
function IcmpPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.4} top={1.4} cw={[1.7, 1.4, 1.4]} ch={0.42} size={0.125} head={['Ana, blank', 'user-user', 'item-item']}
        rows={[3, 4].map((i) => [nm(i), f2(UCF(0, i)), f2(ICF(0, i))])} show={(i) => on(i)} fill={(i, j) => (j === 0 ? '#f8fafc' : i === 1 ? '#bbf7d0' : '#fecaca')} />
      {on(3) && <Cap x={-3.3} y={-0.2} size={0.125} color={COL.blu}>precompute offline, look up at request time</Cap>}
      {on(5) && <Cap x={-3.3} y={-0.55} size={0.125} color={COL.grn}>{`because you rated ${ITEMS[0]} and ${ITEMS[1]}`}</Cap>}
    </group>
  );
}
export const itemDefs: SceneDef[] = [
  { k: 'sim', cap: '1 · How alike are I1 and I5?', name: '1 similarity', title: 'item similarity, by hand', rows: rowsIsim, Pic: IsimPic },
  { k: 'pred', cap: '2 · Predict Ana on I5 from her own ratings', name: '2 prediction', title: 'weighted prediction, by hand', tone: 'green', rows: rowsIpred, Pic: IpredPic },
  { k: 'cmp', cap: '3 · The general view: item-item next to user-user', name: '3 compared', title: 'why item-item is popular', tone: 'amber', rows: rowsIcmp, Pic: IcmpPic },
];

/* ================= 7. sparsity ================= */
const co01 = UDET(0, 1).co, co02 = UDET(0, 2).co;
const rowsSpars = [
  `Ana and Ben both rated ${co01.map((i) => ITEMS[i]).join(', ')}: ${co01.length}`,
  `Ana and Cy both rated ${co02.map((i) => ITEMS[i]).join(', ')}: ${co02.length}`,
  `${PAIRS} pairs of users; with 2 or more shared: ${PAIRS_OK}`,
  'now keep only each user\'s two highest ratings',
  `pairs with 2 or more shared items: ${PAIRS_OK_SPARSE} of ${PAIRS}`,
  'a similarity from one shared item is a coin flip',
];
function CountGrid({ m, x, on }: { m: number[][]; x: number; on: boolean }) {
  if (!on) return null;
  return <Tbl x={x} top={1.2} cw={0.5} ch={0.4} size={0.12} head={USERS} rows={m.map((r) => r.map(String))} fill={(i, j) => (i === j ? '#e2e8f0' : m[i][j] >= 2 ? '#bbf7d0' : m[i][j] === 1 ? '#fde68a' : '#fecaca')} />;
}
function SparsPic() {
  const { on } = useRow();
  return (
    <group>
      <CountGrid m={COUNT_CO} x={-4.6} on={on(0)} />
      <Label position={[-3.3, -1.05, 0.1]} size={0.12} color={COL.slate}>shared items per pair (diagonal = own ratings)</Label>
      <CountGrid m={COUNT_CO_SPARSE} x={-1.6} on={on(3)} />
      {on(3) && <Label position={[-0.3, -1.05, 0.1]} size={0.12} color={COL.red}>after dropping ratings</Label>}
    </group>
  );
}
const REAL_ITEMS = 100000, REAL_RATED = 20;
const rowsReal = [
  `this matrix: ${BLANK} of ${NU * NI} cells blank = ${f2((BLANK / (NU * NI)) * 100, 0)}%`,
  `a real shelf (made up): ${REAL_ITEMS.toLocaleString('en-US')} items`,
  `a user rates ${REAL_RATED}: ${REAL_RATED} / ${REAL_ITEMS.toLocaleString('en-US')} = ${f3((REAL_RATED / REAL_ITEMS) * 100)}% filled`,
  `two such users pick ${REAL_RATED} items each at random`,
  `expected shared: ${REAL_RATED} × ${REAL_RATED} / ${REAL_ITEMS.toLocaleString('en-US')} = ${(REAL_RATED * REAL_RATED) / REAL_ITEMS}`,
  'real tastes cluster, so overlap is higher, still tiny',
  'neighbour CF starves; factorising helps (see below)',
];
function RealPic() {
  const { on } = useRow();
  const fill1 = KNOWN / (NU * NI), fill2 = REAL_RATED / REAL_ITEMS, W = 3.0;
  return (
    <group>
      <Label position={[-4.7, 1.3, 0.1]} size={0.125} color={COL.slate} anchorX="left">share of cells that hold a rating</Label>
      <Rect x={-4.7} y={0.7} w={W} h={0.32} color="#e2e8f0" z={0.04} />
      <Rect x={-4.7} y={0.7} w={W * fill1} h={0.32} color={COL.blu} z={0.06} />
      <Label position={[-4.7 + W + 0.1, 0.86, 0.1]} size={0.12} color={COL.blu} anchorX="left">{`${f2(fill1 * 100, 0)}% (this matrix)`}</Label>
      {on(2) && <Rect x={-4.7} y={0.0} w={W} h={0.32} color="#e2e8f0" z={0.04} />}
      {on(2) && <Rect x={-4.7} y={0.0} w={Math.max(0.02, W * fill2)} h={0.32} color={COL.org} z={0.06} />}
      {on(2) && <Label position={[-4.7 + W + 0.1, 0.16, 0.1]} size={0.12} color={COL.org} anchorX="left">{`${f3(fill2 * 100)}% (made-up shelf)`}</Label>}
      {on(5) && <Cap x={-2.3} y={-0.8} size={0.125} color={COL.red}>the second bar is too thin to see: that is sparsity</Cap>}
    </group>
  );
}
export const sparseDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Count shared items, then drop ratings', name: '1 shared items', title: 'overlap, by hand', tone: 'rose', rows: rowsSpars, Pic: SparsPic },
  { k: 'real', cap: '2 · The general view: a real catalogue', name: '2 real scale', title: 'how empty real data is', tone: 'amber', rows: rowsReal, Pic: RealPic },
];

/* ================= 8. cold start ================= */
const NEWDOT = NEW_FEAT.reduce((s, v, d) => s + v * PROF(0)[d], 0), NEWN = norm(NEW_FEAT), PN = norm(PROF(0));
const rowsNewItem = [
  `new item I7 (made up): action + scifi, ${`(${NEW_FEAT.join(',')})`}`,
  'ratings of I7: 0',
  'item-item: needs shared raters, has none: 0 / 0',
  'user-user: no neighbour rated it: nothing to average',
  `content: dot with profile = ${f3(NEWDOT)}, |I7| = ${f3(NEWN)}`,
  `cos = ${f3(NEWDOT)} / (${f3(PN)} × ${f3(NEWN)}) = ${f3(NEW_CONTENT)}`,
  `content scores I7 at ${f3(NEW_CONTENT)}, above I5's 0.756`,
];
function ColdRows({ rows, on }: { rows: [string, string, string, boolean][]; on: (i: number) => boolean }) {
  return (
    <Tbl x={-4.6} top={1.35} cw={[1.2, 2.5, 1.3]} ch={0.44} size={0.12} head={['method', 'needs', 'result']} rows={rows.map((r) => [r[0], r[1], r[2]])} show={(i) => on(i)}
      fill={(i, j) => (j === 2 ? (rows[i][3] ? '#bbf7d0' : '#fecaca') : '#f8fafc')} />
  );
}
function NewItemPic() {
  const { on } = useRow();
  return (
    <group>
      <ColdRows on={(i) => on(i === 0 ? 2 : i === 1 ? 3 : 5)} rows={[['item-item', 'shared raters of I7', '0 / 0', false], ['user-user', 'a neighbour\'s rating of I7', 'none', false], ['content', 'its feature vector', f3(NEW_CONTENT), true]]} />
      {on(6) && <Cap x={-3.3} y={-0.3} size={0.13} color={COL.vio}>only the item's own features are needed</Cap>}
    </group>
  );
}
const rowsNewUser = [
  'new user Fay (made up): 0 ratings',
  'her mean rating: 0 / 0, undefined',
  'no shared items with anyone: no similarity',
  'content profile needs rated items: 0 / 0',
  `average rating needs only the items: ${ITEMS[0]} at ${f3(IMEAN[0])} first`,
  'so show the popular list, then ask her to rate a few',
];
function NewUserPic() {
  const { on } = useRow();
  return (
    <group>
      <ColdRows on={(i) => on(i === 0 ? 2 : i === 1 ? 3 : 4)} rows={[['user-user', 'her mean and shared items', '0 / 0', false], ['content', 'her rated items', '0 / 0', false], ['average', 'item averages only', `${ITEMS[0]} ${f2(IMEAN[0])}`, true]]} />
      {on(5) && <Cap x={-3.3} y={-0.3} size={0.13} color={COL.blu}>{`no ${ITEMS[0]} on her shelf yet: it is simply first`}</Cap>}
    </group>
  );
}
const rowsColdAll = [
  'average rating: new user works, new item fails',
  'content: new item works, new user fails',
  'user-user: both fail',
  'item-item: both fail',
  'a new item that nobody sees gets no ratings, so it stays unseen',
  'fixes: blend methods, ask, show it to a few on purpose',
];
function ColdAllPic() {
  const { on } = useRow();
  const ok = (b: boolean) => (b ? 'works' : 'fails');
  const data: [string, boolean, boolean][] = [['average rating', true, false], ['content', false, true], ['user-user', false, false], ['item-item', false, false]];
  return (
    <group>
      <Tbl x={-4.5} top={1.4} cw={[1.6, 1.4, 1.4]} ch={0.4} size={0.125} head={['method', 'new user', 'new item']} rows={data.map((d) => [d[0], ok(d[1]), ok(d[2])])} show={(i) => on(i)}
        fill={(i, j) => (j === 0 ? '#f8fafc' : data[i][j] ? '#bbf7d0' : '#fecaca')} />
      {on(4) && <Cap x={-3.0} y={-0.5} size={0.125} color={COL.red}>unseen item -&gt; no ratings -&gt; stays unseen</Cap>}
    </group>
  );
}
export const coldDefs: SceneDef[] = [
  { k: 'item', cap: '1 · A new item, I7', name: '1 new item', title: 'cold item, by hand', tone: 'violet', rows: rowsNewItem, Pic: NewItemPic },
  { k: 'user', cap: '2 · A new user, Fay', name: '2 new user', title: 'cold user, by hand', tone: 'violet', rows: rowsNewUser, Pic: NewUserPic },
  { k: 'all', cap: '3 · The general view: which method survives', name: '3 all methods', title: 'cold start table', tone: 'amber', rows: rowsColdAll, Pic: ColdAllPic },
];

export const UserMovie = () => <Story defs={userDefs} />;
export const ItemMovie = () => <Story defs={itemDefs} />;
export const SparseMovie = () => <Story defs={sparseDefs} />;
export const ColdMovie = () => <Story defs={coldDefs} />;
void [FEAT, ICNT, sum];
