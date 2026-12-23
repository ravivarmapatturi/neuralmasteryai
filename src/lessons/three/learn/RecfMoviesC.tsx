/**
 * Recommendation foundations, part 3: candidate generation, ranking and re-ranking, hold-out evaluation (precision, recall, coverage, novelty) and the summary.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: recfStoryData.ts.
 */
import { AT, Arr, Cap, Chips, COL, HBars, Label, Node, R as Rect, Story, Tbl, tt, useRow, type SceneDef } from './RecfKit';
import {
  BLEND, CAND, CF_SCORE, CON_SCORE, COVER, ICF, ICNT, IMEAN, ITEMS, LAMBDA, METHS, MCOL, MNAME, NEWI, NI, NOVEL, NU, PREC, R, RANKED, RECALL, REC_USERS, RERANKED, SHARE, SIMF, TRUTH, UCF, USERS, W_CF,
  f2, f3, hits, nRel, topk, blanks, KNOWN, UMEAN, CONTENT, REL,
} from './recfStoryData';

const nmx = (i: number) => (i === NEWI ? 'I7 new' : ITEMS[i]);
const row2 = RERANKED.log[1].rows;
const penOf = (i: number) => row2.find((r) => r.i === i) as (typeof row2)[number];

/* ================= 9. candidate generation, ranking, re-ranking ================= */
const rowsPipe = [
  `generate: ${CAND.map(nmx).join(', ')} (cheap lookups)`,
  `rank score = ${W_CF} × (rating / 5) + ${f2(1 - W_CF)} × content cosine`,
  ...CAND.map((i) => `${nmx(i)}: ${W_CF} × (${f3(CF_SCORE(i))} / 5) + ${f2(1 - W_CF)} × ${f3(CON_SCORE(i))} = ${f3(BLEND(i))}${i === NEWI ? ' *' : ''}`),
  `re-rank: score − ${LAMBDA} × (cosine to picks so far)`,
  `pick ${nmx(RANKED[0])}; I7 is like it: ${f3(BLEND(NEWI))} − ${LAMBDA}×${f3(SIMF(NEWI, RANKED[0]))} = ${f3(penOf(NEWI).adj)}`,
  `I4 is unlike it: ${f3(BLEND(3))} − ${LAMBDA}×${f3(SIMF(3, RANKED[0]))} = ${f3(penOf(3).adj)}`,
  `final: ${RERANKED.chosen.map(nmx).join(', ')}`,
];
function PipePic() {
  const { t, on } = useRow();
  return (
    <group>
      <Label position={[-4.5, 1.7, 0.1]} size={0.125} color={COL.slate}>1 generate</Label>
      <Label position={[-2.6, 1.7, 0.1]} size={0.125} color={COL.slate}>2 rank (blend score)</Label>
      <Label position={[-0.3, 1.7, 0.1]} size={0.125} color={COL.slate}>3 re-rank</Label>
      {on(0) && CAND.map((i, k) => <Node key={i} x={-4.5} y={1.15 - k * 0.55} w={1.1} h={0.38} label={nmx(i)} color={['#2563eb', '#64748b', '#ea580c'][k]} size={0.13} />)}
      {on(0) && <Arr a={[-3.92, 0.6]} b={[-3.65, 0.6]} color="#94a3b8" width={2} />}
      <HBars x={-3.6} top={1.4} w={2.3} max={1} bh={0.3} gap={0.25} size={0.12} labW={0.6}
        items={CAND.map((i) => ({ label: nmx(i).split(' ')[0], v: BLEND(i), text: f3(BLEND(i)), color: '#93c5fd' }))}
        show={(i) => (on(2 + i) ? tt(t, AT(2 + i), AT(2 + i) + 0.6) : 0)} />
      {on(2) && <Arr a={[-1.2, 0.6]} b={[-0.85, 0.6]} color="#94a3b8" width={2} />}
      {on(7) && RERANKED.chosen.map((i, k) => <Node key={i} x={-0.3} y={1.15 - k * 0.55} w={1.1} h={0.38} label={`${k + 1}  ${nmx(i)}`} color={['#16a34a', '#ea580c', '#64748b'][k]} size={0.13} />)}
      {on(5) && <Cap x={-2.6} y={-0.95} size={0.115} color={COL.org}>{`${nmx(NEWI)}: ${f3(BLEND(NEWI))} → ${f3(penOf(NEWI).adj)} after the similarity penalty`}</Cap>}
      {on(2) && <Cap x={-2.6} y={-1.3} size={0.105} color={COL.slate}>* I7 has no ratings, so its rating term uses Ana's mean (3.000)</Cap>}
      {on(7) && <Cap x={-2.6} y={-1.6} size={0.115} color={COL.grn}>the diverse item moved above the near-duplicate</Cap>}
    </group>
  );
}
const rowsFunnel = [
  'the catalogue: millions of items (illustrative)',
  'generate: cheap lookups keep a few hundred',
  'rank: a heavier model scores each of them',
  're-rank: rules and diversity choose the ten shown',
  'each stage can spend more per item on fewer items',
  'later lessons build each stage properly',
];
function FunnelPic() {
  const { on } = useRow();
  const bars = [['catalogue', 'millions', 5.0, '#cbd5e1'], ['candidates', 'hundreds', 2.6, '#93c5fd'], ['ranked', 'hundreds, scored', 2.6, '#a78bfa'], ['shown', 'about ten', 0.9, '#86efac']] as const;
  return (
    <group>
      {bars.map(([lab, sub, w, c], k) => (on(k) ? (
        <group key={lab}>
          <Rect x={-4.7} y={1.35 - k * 0.6} w={w} h={0.4} color={c} z={0.05} />
          <Label position={[-4.6, 1.55 - k * 0.6, 0.1]} size={0.12} color={COL.ink} anchorX="left">{lab}</Label>
          <Label position={[-4.7 + w + 0.1, 1.55 - k * 0.6, 0.1]} size={0.115} color={COL.slate} anchorX="left">{sub}</Label>
        </group>
      ) : null))}
      {on(5) && <Cap x={-2.4} y={-1.3} size={0.115} color={COL.slate}>bar widths are illustrative, not measured</Cap>}
    </group>
  );
}
export const pipeDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Ana: generate, rank, re-rank', name: '1 Ana', title: 'one list, three stages', tone: 'green', rows: rowsPipe, Pic: PipePic },
  { k: 'funnel', cap: '2 · The general view: a funnel', name: '2 the funnel', title: 'why three stages', tone: 'amber', rows: rowsFunnel, Pic: FunnelPic },
];

/* ================= 10. hold-out, precision@k, recall@k ================= */
const ana = (k: number) => topk('item', 0, k);
const rowsHold = [
  'hold out: hide a rating, recommend, then check',
  `Ana's hidden ratings: ${blanks(0).map((i) => `${ITEMS[i]} = ${TRUTH[`0,${i}`]}`).join(', ')}`,
  `relevant = rated 4 or 5: ${blanks(0).filter((i) => REL(0, i)).map((i) => ITEMS[i]).join(', ')} only`,
  `item-item top 1: ${ITEMS[ana(1)[0]]} (${f3(ICF(0, ana(1)[0]))}), a hit`,
  `precision@1 = ${hits('item', 0, 1)} hit / 1 shown = ${f2(hits('item', 0, 1))}`,
  `recall@1 = ${hits('item', 0, 1)} hit / ${nRel(0)} relevant = ${f2(hits('item', 0, 1) / nRel(0))}`,
  `k = 2: ${ana(2).map((i) => ITEMS[i]).join(', ')}: precision@2 = ${hits('item', 0, 2)} / 2 = ${f2(hits('item', 0, 2) / 2)}, recall@2 = ${f2(hits('item', 0, 2) / nRel(0))}`,
];
function HoldPic() {
  const { on } = useRow();
  return (
    <group>
      <Label position={[-4.6, 1.6, 0.1]} size={0.125} color={COL.slate} anchorX="left">Ana's list from item-item CF, then her hidden rating</Label>
      {on(3) && ana(2).map((i, k) => (
        <group key={i}>
          <Node x={-4.0 + k * 0} y={1.05 - k * 0.7} w={1.1} h={0.42} label={`${k + 1}  ${ITEMS[i]}`} color={COL.blu} size={0.14} />
          {on(1) && <Label position={[-3.2, 1.05 - k * 0.7, 0.1]} size={0.125} color={COL.slate} anchorX="left">{`hidden rating ${TRUTH[`0,${i}`]}`}</Label>}
          {on(k === 0 ? 4 : 6) && <Node x={-1.2} y={1.05 - k * 0.7} w={1.2} h={0.38} label={REL(0, i) ? 'hit' : 'miss'} color={REL(0, i) ? COL.grn : COL.red} size={0.13} />}
        </group>
      ))}
      {on(5) && <Cap x={-3.1} y={-0.6} size={0.13} color={COL.ink}>precision asks: of what I showed, how much was good?</Cap>}
      {on(5) && <Cap x={-3.1} y={-0.9} size={0.13} color={COL.ink}>recall asks: of what was good, how much did I show?</Cap>}
    </group>
  );
}
const rowsUsersEval = [
  ...USERS.map((u, k) => `${u}: shown ${ITEMS[topk('item', k, 1)[0]]}, hidden ${TRUTH[`${k},${topk('item', k, 1)[0]}`]}, ${hits('item', k, 1) ? 'hit' : 'miss'}`),
  `precision@1 = ${PREC('item', 1) * NU} hits / ${NU} users = ${f2(PREC('item', 1))}`,
  `recall@1 over ${REC_USERS.map((u) => USERS[u]).join(', ')} (they have a relevant item) = ${f2(RECALL('item', 1))}`,
];
function UsersEvalPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.6} top={1.45} cw={[0.9, 0.9, 1.2, 1.1]} ch={0.36} size={0.12} head={['user', 'shown', 'hidden rating', 'result']}
        rows={USERS.map((_, k) => { const i = topk('item', k, 1)[0]; return [USERS[k], ITEMS[i], String(TRUTH[`${k},${i}`]), hits('item', k, 1) ? 'hit' : 'miss']; })}
        show={(i) => on(i)} fill={(i, j) => (j === 3 ? (hits('item', i, 1) ? '#bbf7d0' : '#fecaca') : '#f8fafc')} />
      {on(5) && <Cap x={-3.1} y={-0.7} size={0.13} color={COL.blu}>{`precision@1 = ${f2(PREC('item', 1))}`}</Cap>}
      {on(6) && <Cap x={-3.1} y={-1.0} size={0.13} color={COL.blu}>{`recall@1 = ${f2(RECALL('item', 1))}`}</Cap>}
    </group>
  );
}
const rowsMeth = [
  ...METHS.map((m) => `${MNAME[m]}: precision@1 ${PREC(m, 1) * NU} / ${NU} = ${f2(PREC(m, 1))}, recall@1 ${f2(RECALL(m, 1))}`),
  'same hidden ratings for every method',
  `${NU} users prove nothing: this shows the arithmetic only`,
];
function MethPic() {
  const { t, on } = useRow();
  return (
    <group>
      <Label position={[-4.7, 1.65, 0.1]} size={0.125} color={COL.slate} anchorX="left">precision@1</Label>
      <HBars x={-4.7} top={1.35} w={4.2} max={1} bh={0.2} gap={0.08} size={0.115} labW={1.4}
        items={METHS.map((m) => ({ label: MNAME[m], v: PREC(m, 1), text: f2(PREC(m, 1)), color: MCOL[m] }))} show={(i) => tt(t, AT(i), AT(i) + 0.6)} />
      <Label position={[-4.7, 0.02, 0.1]} size={0.125} color={COL.slate} anchorX="left">recall@1</Label>
      <HBars x={-4.7} top={-0.2} w={4.2} max={1} bh={0.2} gap={0.08} size={0.115} labW={1.4}
        items={METHS.map((m) => ({ label: MNAME[m], v: RECALL(m, 1), text: f2(RECALL(m, 1)), color: MCOL[m] }))} show={(i) => tt(t, AT(i), AT(i) + 0.6)} />
      {on(5) && <Cap x={-2.6} y={-1.6} size={0.115} color={COL.slate}>hidden ratings are made up; real systems hold out real behaviour</Cap>}
    </group>
  );
}
export const evalDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Ana: hide, recommend, check', name: '1 Ana', title: 'hold-out, by hand', rows: rowsHold, Pic: HoldPic },
  { k: 'users', cap: '2 · All five users, item-item CF', name: '2 five users', title: 'precision and recall @1', tone: 'teal', rows: rowsUsersEval, Pic: UsersEvalPic },
  { k: 'meth', cap: '3 · The general view: four methods', name: '3 four methods', title: 'same test, four methods', tone: 'amber', rows: rowsMeth, Pic: MethPic },
];

/* ================= 11. coverage and novelty ================= */
const lists = USERS.map((_, k) => topk('item', k, 1)[0]);
const distinct = [...new Set(lists)].sort((a, b) => a - b);
const novOf = (i: number) => -Math.log2(SHARE[i]);
const rowsCov = [
  `item-item top 1: ${USERS.map((u, k) => `${u} ${ITEMS[lists[k]]}`).join(', ')}`,
  `distinct items: ${distinct.map((i) => ITEMS[i]).join(', ')} = ${distinct.length}`,
  `coverage = ${distinct.length} / ${NI} = ${f3(COVER('item', 1))}`,
  'novelty of one item = −log2(share of users who rated it)',
  `${ITEMS[lists[0]]}: rated by ${ICNT[lists[0]]} of ${NU}, −log2(${f2(SHARE[lists[0]])}) = ${f3(novOf(lists[0]))}`,
  `the five: ${lists.map((i) => f3(novOf(i))).join(', ')}`,
  `mean novelty = ${f3(NOVEL('item', 1))}`,
];
function CovPic() {
  const { on } = useRow();
  return (
    <group>
      <Label position={[-4.6, 1.6, 0.1]} size={0.125} color={COL.slate} anchorX="left">items that appear in at least one list (lit)</Label>
      {ITEMS.map((it, i) => <Node key={it} x={-4.1 + i * 0.85} y={1.1} w={0.7} h={0.4} label={it} color={on(1) && distinct.includes(i) ? COL.grn : '#94a3b8'} fill={on(1) && distinct.includes(i) ? '#dcfce7' : '#ffffff'} size={0.13} />)}
      {on(2) && <Cap x={-3.2} y={0.65} size={0.125} color={COL.grn}>{`${distinct.length} lit of ${NI}`}</Cap>}
      <Label position={[-4.6, 0.2, 0.1]} size={0.125} color={COL.slate} anchorX="left">novelty of each shown item (bits)</Label>
      {lists.map((i, k) => (on(5) ? (
        <group key={k}>
          <Rect x={-4.4 + k * 0.95} y={-1.0} w={0.5} h={Math.max(0.02, novOf(i) * 0.9)} color={COL.vio} opacity={0.8} z={0.06} />
          <Label position={[-4.15 + k * 0.95, -1.0 + novOf(i) * 0.9 + 0.12, 0.1]} size={0.115} color={COL.ink}>{f3(novOf(i))}</Label>
          <Label position={[-4.15 + k * 0.95, -1.17, 0.1]} size={0.115} color={COL.slate}>{`${USERS[k]} ${ITEMS[i]}`}</Label>
        </group>
      ) : null))}
    </group>
  );
}
const tied = METHS.every((m) => Math.abs(COVER(m, 1) - COVER('item', 1)) < 1e-9 && Math.abs(NOVEL(m, 1) - NOVEL('item', 1)) < 1e-9);
const rowsContrast = [
  `suppose ${ITEMS[0]} is shown to all ${NU} (made up)`,
  `coverage = 1 / ${NI} = ${f3(1 / NI)}`,
  `novelty = −log2(${ICNT[0]}/${NU}) = ${f3(novOf(0))}`,
  `item-item: coverage ${f3(COVER('item', 1))}, novelty ${f3(NOVEL('item', 1))}`,
  tied ? 'the four methods tie on both numbers here' : 'the methods differ on both numbers here',
  `accuracy still separates them: ${f2(PREC('pop', 1))} to ${f2(PREC('item', 1))}`,
  'watch accuracy and spread together',
];
function ContrastPic() {
  const { on } = useRow();
  const H = 1.5;
  const items = [['coverage', 1 / NI, COVER('item', 1), 1], ['novelty (bits)', novOf(0), NOVEL('item', 1), 1]] as const;
  return (
    <group>
      {items.map(([lab, a, b, mx], k) => (
        <group key={lab}>
          <Label position={[-3.5 + k * 3.0, 1.6, 0.1]} size={0.125} color={COL.slate}>{lab}</Label>
          {on(k === 0 ? 1 : 2) && <Rect x={-4.1 + k * 3.0} y={-0.3} w={0.8} h={Math.max(0.02, (a / mx) * H)} color={COL.red} opacity={0.8} z={0.06} />}
          {on(k === 0 ? 1 : 2) && <Label position={[-3.7 + k * 3.0, -0.3 + (a / mx) * H + 0.13, 0.1]} size={0.12} color={COL.ink}>{f3(a)}</Label>}
          {on(3) && <Rect x={-3.0 + k * 3.0} y={-0.3} w={0.8} h={Math.max(0.02, (b / mx) * H)} color={COL.grn} opacity={0.8} z={0.06} />}
          {on(3) && <Label position={[-2.6 + k * 3.0, -0.3 + (b / mx) * H + 0.13, 0.1]} size={0.12} color={COL.ink}>{f3(b)}</Label>}
        </group>
      ))}
      <Label position={[-3.7, -0.5, 0.1]} size={0.115} color={COL.red}>one item for all</Label>
      <Label position={[-2.6, -0.5, 0.1]} size={0.115} color={COL.grn}>item-item</Label>
      <Label position={[-0.7, -0.5, 0.1]} size={0.115} color={COL.red}>one item for all</Label>
      <Label position={[0.4, -0.5, 0.1]} size={0.115} color={COL.grn}>item-item</Label>
    </group>
  );
}
export const covDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Coverage and novelty of one set of lists', name: '1 by hand', title: 'coverage and novelty, by hand', rows: rowsCov, Pic: CovPic },
  { k: 'contrast', cap: '2 · The general view: against a one-item list', name: '2 contrast', title: 'what accuracy misses', tone: 'amber', rows: rowsContrast, Pic: ContrastPic },
];

/* ================= 12. summary ================= */
const rowsBoard = [
  `matrix: ${KNOWN} of ${NU * NI} cells rated, ${NU * NI - KNOWN} to fill`,
  `Ana, ${ITEMS[4]}: user-user ${f3(UCF(0, 4))}, item-item ${f3(ICF(0, 4))}`,
  `content cosine ${f3(CONTENT(0, 4))}; average rating ${f3(IMEAN[4])}`,
  `pipeline: ${RERANKED.chosen.map(nmx).join(', ')}`,
  `precision@1: item-item ${f2(PREC('item', 1))}, average ${f2(PREC('pop', 1))}`,
];
function BoardPic() {
  const { on } = useRow();
  const labs = ['matrix', 'predict', 'rank', 're-rank', 'measure'], xs = [-4.8, -3.55, -2.3, -1.05, 0.2];
  return (
    <group>
      <Label position={[-2.3, 1.7, 0.1]} size={0.13} color={COL.slate}>from ratings to a graded list</Label>
      {xs.map((x, i) => (on(i) ? <Node key={i} x={x + 0.5} y={0.9} w={1.05} h={0.5} label={labs[i]} color={['#64748b', '#2563eb', '#7c3aed', '#16a34a', '#ea580c'][i]} size={0.13} /> : null))}
      {xs.slice(0, 4).map((x, i) => (on(i + 1) ? <Arr key={i} a={[x + 1.04, 0.9]} b={[xs[i + 1] - 0.04, 0.9]} color="#94a3b8" width={2} /> : null))}
      {on(3) && <Chips words={RANKED.map(nmx)} x={-4.4} y={-0.2} color={COL.vio} size={0.14} />}
      {on(3) && <Label position={[-4.4, -0.6, 0.1]} size={0.12} color={COL.vio} anchorX="left">after ranking</Label>}
      {on(3) && <Chips words={RERANKED.chosen.map(nmx)} x={-4.4} y={-1.2} color={COL.grn} size={0.14} />}
      {on(3) && <Label position={[-4.4, -1.6, 0.1]} size={0.12} color={COL.grn} anchorX="left">after re-ranking</Label>}
    </group>
  );
}
export const boardDefs: SceneDef[] = [{ k: 'board', cap: 'Ratings, predictions, ranking and the check', name: 'the board', title: 'recommendation foundations', tone: 'green', rows: rowsBoard, Pic: BoardPic }];

export const PipeMovie = () => <Story defs={pipeDefs} />;
export const EvalMovie = () => <Story defs={evalDefs} />;
export const CovMovie = () => <Story defs={covDefs} />;
export const BoardMovie = () => <Story defs={boardDefs} />;
void [R, UMEAN];
