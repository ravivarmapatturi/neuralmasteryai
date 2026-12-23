/**
 * Recommendation foundations, part 1: the matrix, explicit and implicit feedback, the popularity baseline and content-based scoring.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: recfStoryData.ts.
 */
import { AT, Cap, Chips, COL, HBars, Label, Node, Story, Tbl, tt, useRow, type SceneDef } from './RecfKit';
import { ITEM_LINES, MatGrid } from './RecfKit';
import {
  ANA_PN, ANA_PROF_ROWS, BLANK, CON_PICK, CONTENT, FDIM, FEAT, IMEAN, IMPL, INAME, ITEMS, KNOWN, NI, NU, POP_PICK, PROF, PROF_DEN, PROF_SUM, R, USERS, blanks, f2, f3, known, rh,
} from './recfStoryData';

const nm = (i: number) => `${ITEMS[i]} ${INAME[i]}`;
const ratingsOf = (i: number) => R.map((r) => r[i]).filter((v) => v > 0);
const vec = (v: number[], d = 2) => `(${v.map((x) => f2(x, d)).join(', ')})`;
const vi = (v: number[]) => `(${v.join(',')})`;

/* ================= 1. the matrix ================= */
const rowsCount = [
  'ratings run from 1 (disliked) to 5 (loved)',
  `Ana rated ${known(0).map((i) => ITEMS[i]).join(', ')}: ${known(0).length} of ${NI}`,
  `Ana's blanks: ${blanks(0).map((i) => ITEMS[i]).join(' and ')}`,
  `all ${NU} users together: ${KNOWN} rated cells`,
  `${NU} × ${NI} = ${NU * NI} cells, so ${NU * NI} − ${KNOWN} = ${BLANK} blank`,
  `the task: predict Ana's ${blanks(0).map((i) => ITEMS[i]).join(' and ')}, rank them`,
];
function CountPic() {
  const { on } = useRow();
  return (
    <group>
      <MatGrid m={R} hi={(u, i) => (on(4) && R[u][i] === 0 ? '#fdba74' : on(2) && u === 0 && R[u][i] === 0 ? '#fdba74' : on(1) && u === 0 && R[u][i] > 0 ? '#bfdbfe' : undefined)} />
      <Label position={[-2.4, -0.62, 0.1]} size={0.115} color={COL.slate}>{ITEM_LINES[0]}</Label>
      <Label position={[-2.4, -0.86, 0.1]} size={0.115} color={COL.slate}>{ITEM_LINES[1]}</Label>
      {on(3) && <Cap x={-2.4} y={-1.25} size={0.13} color={COL.blu}>{`${KNOWN} rated cells`}</Cap>}
      {on(4) && <Cap x={-2.4} y={-1.55} size={0.13} color={COL.org}>{`${BLANK} blank cells: these are what we fill in`}</Cap>}
    </group>
  );
}
const rowsGrid = [
  'rows are users, columns are items',
  'green cells: liked, red: disliked, grey: unknown',
  'a recommender fills the grey cells, then ranks',
  'popularity: one average per column',
  'content: compare item features to the profile',
  'CF: borrow similar users or similar items',
];
const METH = ['popular', 'content', 'user-user', 'item-item'];
function GridPic() {
  const { on } = useRow();
  return (
    <group>
      <MatGrid m={R} />
      <Label position={[-2.4, -0.62, 0.1]} size={0.115} color={COL.slate}>{ITEM_LINES[0]}</Label>
      <Label position={[-2.4, -0.86, 0.1]} size={0.115} color={COL.slate}>{ITEM_LINES[1]}</Label>
      {METH.map((m, k) => (on(3 + k - (k > 2 ? 1 : 0)) && k < 4 ? <Node key={m} x={-4.0 + k * 1.4} y={-1.45} w={1.25} h={0.4} label={m} color={['#64748b', '#7c3aed', '#2563eb', '#ea580c'][k]} size={0.13} /> : null))}
    </group>
  );
}
export const matDefs: SceneDef[] = [
  { k: 'count', cap: '1 · Count the cells', name: '1 count', title: 'one tiny matrix, counted', rows: rowsCount, Pic: CountPic },
  { k: 'grid', cap: '2 · The general view: fill the grey cells', name: '2 the task', title: 'what a recommender does', tone: 'teal', rows: rowsGrid, Pic: GridPic },
];

/* ================= 2. explicit vs implicit ================= */
const lowCells = R.flat().filter((v) => v > 0 && v <= 2).length;
const rowsExplicit = [
  `Ana, explicit: ${R[0].map((v) => v || '?').join(' ')}`,
  'implicit feedback only logs "she opened it"',
  `opened ${known(0).map((i) => ITEMS[i]).join(', ')}: four 1s`,
  `I3 was rated 1, yet the log says 1 like I1 (rated 5)`,
  `${blanks(0).map((i) => ITEMS[i]).join(', ')}: never opened, or seen and skipped?`,
  'explicit blank = unknown; implicit 0 is ambiguous',
];
function ExplPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-3.9} top={1.3} cw={0.62} ch={0.4} size={0.13} head={ITEMS} side={['explicit', 'implicit']}
        rows={[R[0].map((v) => (v ? String(v) : '?')), IMPL[0].map(String)]}
        show={(i) => (i === 0 ? on(0) : on(2))}
        fill={(i, j) => (j === 2 && on(3) ? '#fdba74' : i === 0 ? (R[0][j] === 0 ? '#e2e8f0' : R[0][j] >= 4 ? '#bbf7d0' : R[0][j] === 3 ? '#fef3c7' : '#fecaca') : IMPL[0][j] ? '#bfdbfe' : '#e2e8f0')} />
      {on(3) && <Cap x={-2.0} y={0.2} size={0.125} color={COL.org}>{'I3: rated 1, but both rows say "touched it"'}</Cap>}
      {on(4) && <Cap x={-2.0} y={-0.3} size={0.125} color={COL.slate}>{'I4, I5: unknown in both rows'}</Cap>}
      {on(5) && <Cap x={-2.0} y={-0.8} size={0.125} color={COL.blu}>explicit is clearer; implicit is plentiful</Cap>}
    </group>
  );
}
const rowsImplAll = [
  `explicit: ${KNOWN} cells with a rating from 1 to 5`,
  `implicit: the same ${KNOWN} cells, each just 1`,
  `${lowCells} of them were rated 1 or 2, now look like likes`,
  'explicit blank: not rated',
  'implicit 0: not seen, or seen and not clicked',
  'so systems sample negatives from the 0s, with care',
];
function ImplAllPic() {
  const { on } = useRow();
  return (
    <group>
      <MatGrid m={R} x={-4.3} top={1.3} cw={0.4} ch={0.32} size={0.1} />
      {on(1) && <MatGrid m={IMPL} x={-1.8} top={1.3} cw={0.4} ch={0.32} size={0.1} side={false} text={(u, i) => (IMPL[u][i] ? '1' : '0')} hi={(u, i) => (on(2) && R[u][i] > 0 && R[u][i] <= 2 ? '#fdba74' : IMPL[u][i] ? '#bfdbfe' : '#e2e8f0')} />}
      <Label position={[-3.1, -0.55, 0.1]} size={0.12} color={COL.slate}>explicit</Label>
      {on(1) && <Label position={[-0.6, -0.55, 0.1]} size={0.11} color={COL.slate}>implicit (orange: was rated 1 or 2)</Label>}
    </group>
  );
}
export const explDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Ana, explicit then implicit', name: '1 Ana', title: 'one row, two views', rows: rowsExplicit, Pic: ExplPic },
  { k: 'all', cap: '2 · The general view: all five users', name: '2 whole matrix', title: 'what implicit loses', tone: 'amber', rows: rowsImplAll, Pic: ImplAllPic },
];

/* ================= 3. popularity baseline ================= */
const rowsPopHand = [
  'item average = sum of ratings / number of raters',
  `${ITEMS[3]}: (${ratingsOf(3).join(' + ')}) / ${ratingsOf(3).length} = ${f3(IMEAN[3])}`,
  `${ITEMS[4]}: (${ratingsOf(4).join(' + ')}) / ${ratingsOf(4).length} = ${f3(IMEAN[4])}`,
  `a tie; break it by the lower id: ${ITEMS[POP_PICK[0]]}`,
  `${ITEMS[0]} has the top average (${f3(IMEAN[0])}), but Ana rated it`,
  `Ana's list: ${ITEMS[POP_PICK[0]]}, then ${ITEMS[4]}`,
];
function PopHandPic() {
  const { t, on } = useRow();
  return (
    <group>
      <Label position={[-4.9, 1.65, 0.1]} size={0.13} color={COL.slate} anchorX="left">average rating of each item, over the people who rated it</Label>
      <HBars x={-4.9} top={1.3} w={5.1} max={4.4} bh={0.3} gap={0.14} size={0.12} labW={1.7}
        items={ITEMS.map((_, i) => ({ label: nm(i), v: IMEAN[i], text: f3(IMEAN[i]), color: (i === 3 && on(1)) || (i === 4 && on(2)) ? COL.org : '#94a3b8' }))}
        show={(i) => tt(t, 0.3 + i * 0.1, 0.9 + i * 0.1)} />
      {on(3) && <Cap x={-2.0} y={-1.35} size={0.125} color={COL.org}>orange: Ana's two blanks, tied</Cap>}
    </group>
  );
}
const rowsPopWho = [
  ...USERS.map((u, k) => `${u}: blanks ${blanks(k).map((i) => ITEMS[i]).join(', ')}, shown ${ITEMS[POP_PICK[k]]}`),
  'no one sees a list made for them',
];
function PopWhoPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.4} top={1.4} cw={[0.9, 1.4, 1.4]} ch={0.36} size={0.125} head={['user', 'blank cells', 'top pick']}
        rows={USERS.map((u, k) => [u, blanks(k).map((i) => ITEMS[i]).join(' '), ITEMS[POP_PICK[k]]])} show={(i) => on(i)}
        fill={(_i, j) => (j === 2 ? '#e2e8f0' : '#f8fafc')} />
      {on(5) && <Cap x={-2.7} y={-0.7} size={0.125} color={COL.red}>the same ranking, filtered only by what you have rated</Cap>}
    </group>
  );
}
export const popDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Ana: two item averages', name: '1 Ana', title: 'popularity, by hand', rows: rowsPopHand, Pic: PopHandPic },
  { k: 'who', cap: '2 · The general view: one list for everyone', name: '2 everyone', title: 'what it ignores', tone: 'rose', rows: rowsPopWho, Pic: PopWhoPic },
];

/* ================= 4. content-based ================= */
const FD = FDIM.join(', ');
const rowsProf = [
  `item vectors, in order (${FD}), 1 = has it`,
  ...ANA_PROF_ROWS.map((p) => `${ITEMS[p.i]} ${vi(p.v)} × ${p.r} = ${vi(p.w)}`),
  `add up: ${vi(PROF_SUM(0))}; ratings add to ${PROF_DEN(0)}`,
  `profile = ${vi(PROF_SUM(0))} / ${PROF_DEN(0)} = ${vec(PROF(0))}`,
];
function ProfPic() {
  const { on } = useRow();
  const rows = [...ANA_PROF_ROWS.map((p) => p.w), PROF_SUM(0), PROF(0)];
  const side = [...ANA_PROF_ROWS.map((p) => `${ITEMS[p.i]} × ${p.r}`), 'sum', 'profile'];
  return (
    <group>
      <Tbl x={-3.2} top={1.4} cw={0.95} ch={0.3} size={0.125} head={FDIM} rows={rows.map((r, k) => r.map((v) => (k === 5 ? f2(v) : String(v))))} show={(k) => on(k + 1)}
        fill={(k) => (k === 5 ? '#ddd6fe' : k === 4 ? '#e2e8f0' : '#f8fafc')} />
      {side.map((s, k) => (on(k + 1) ? <Label key={s} position={[-3.28, 1.4 - (k + 0.5) * 0.3, 0.1]} size={0.115} color="#334155" anchorX="right">{s}</Label> : null))}
      {on(6) && <Cap x={-1.7} y={-0.7} size={0.125} color={COL.vio}>{'Ana leans scifi (0.75), then action (0.50)'}</Cap>}
    </group>
  );
}
const dot4 = FEAT[3].reduce((s, v, d) => s + v * PROF(0)[d], 0), dot5 = FEAT[4].reduce((s, v, d) => s + v * PROF(0)[d], 0);
const n5 = Math.sqrt(FEAT[4].reduce((s, v) => s + v * v, 0));
const rowsCos = [
  `|profile| = √(${f3(PROF(0)[0] ** 2)} + ${f3(PROF(0)[1] ** 2)} + ${f3(PROF(0)[2] ** 2)}) = ${f3(ANA_PN)}`,
  `${ITEMS[3]} ${vi(FEAT[3])}: dot = ${f3(dot4)}, |${ITEMS[3]}| = 1`,
  `cos = ${f3(dot4)} / (${f3(ANA_PN)} × 1) = ${f3(CONTENT(0, 3))}`,
  `${ITEMS[4]} ${vi(FEAT[4])}: dot = ${f3(dot5)}, |${ITEMS[4]}| = ${f3(n5)}`,
  `cos = ${f3(dot5)} / (${f3(ANA_PN)} × ${f3(n5)}) = ${f3(CONTENT(0, 4))}`,
  `${ITEMS[4]} ranks above ${ITEMS[3]} for Ana`,
];
function CosPic() {
  const { t, on } = useRow();
  return (
    <group>
      <Label position={[-4.9, 1.5, 0.1]} size={0.13} color={COL.slate} anchorX="left">cosine between Ana's profile and each blank item</Label>
      <HBars x={-4.9} top={1.1} w={5.6} max={1} bh={0.42} gap={0.3} size={0.13} labW={1.7}
        items={[3, 4].map((i) => ({ label: nm(i), v: CONTENT(0, i), text: f3(CONTENT(0, i)), color: i === 4 ? COL.vio : '#94a3b8' }))}
        show={(i) => (i === 0 ? tt(t, AT(2), AT(2) + 0.7) : tt(t, AT(4), AT(4) + 0.7))} />
      {on(5) && <Chips words={[ITEMS[4], ITEMS[3]]} x={-4.6} y={-0.35} color={COL.vio} size={0.14} />}
      {on(5) && <Label position={[-3.2, -0.35, 0.1]} size={0.12} color={COL.vio} anchorX="left">content ranking for Ana</Label>}
    </group>
  );
}
const rowsConAll = [
  ...USERS.map((u, k) => `${u}: profile ${vec(PROF(k))}, top ${ITEMS[CON_PICK[k]]}`),
  'needs no other user; can score a brand-new item',
  'but it only repeats what you already liked',
];
function ConAllPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.5} top={1.4} cw={[0.8, 2.0, 1.1]} ch={0.36} size={0.12} head={['user', 'profile', 'top pick']}
        rows={USERS.map((u, k) => [u, vec(PROF(k)), ITEMS[CON_PICK[k]]])} show={(i) => on(i)} fill={(_i, j) => (j === 2 ? '#ddd6fe' : '#f8fafc')} />
      {on(5) && <Cap x={-2.5} y={-0.7} size={0.125} color={COL.vio}>no other user was looked at</Cap>}
      {on(6) && <Cap x={-2.5} y={-1.0} size={0.125} color={COL.red}>a scifi fan only ever gets more scifi</Cap>}
    </group>
  );
}
export const conDefs: SceneDef[] = [
  { k: 'prof', cap: '1 · Build Ana\'s profile', name: '1 profile', title: 'user profile, by hand', tone: 'violet', rows: rowsProf, Pic: ProfPic },
  { k: 'cos', cap: '2 · Score her two blanks with cosine', name: '2 cosine', title: 'cosine, by hand', tone: 'violet', rows: rowsCos, Pic: CosPic },
  { k: 'all', cap: '3 · The general view: every user', name: '3 all users', title: 'content-based for all', tone: 'amber', rows: rowsConAll, Pic: ConAllPic },
];

export const MatMovie = () => <Story defs={matDefs} />;
export const ExplMovie = () => <Story defs={explDefs} />;
export const PopMovie = () => <Story defs={popDefs} />;
export const ConMovie = () => <Story defs={conDefs} />;
void rh;
