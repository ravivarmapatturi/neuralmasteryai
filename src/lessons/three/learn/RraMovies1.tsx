/**
 * Retrieval-architecture story movies, part 1: the flat scan, the IVF lists, the HNSW walk, product quantisation.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: rraData.ts, rows: rraRows.ts.
 */
import {
  CB, CDIST, CENT, CODE, DB, DIST, EDGES0, ENTRY, FLAT_ORDER, GNAME, GREEDY_WORK, GROUPS, HN_TINY, IVF_TINY, NB, PQ_RATIO_B, PQ_BYTES_B, PQ_D, PTS, PM, PK, Q, TABLE, TRUTH, WALK0, WALK1, XHAT, XV,
  ci, d3, f2, gb, nt, pn, sub, FLAT_BYTES, FLAT_OPS, FLAT_SEC, ms,
} from './rraData';
import { r1g, r1h, r2g, r2h, r3g, r3h, r4g, r4h } from './rraRows';
import { Arr, COL, Cap, CapL, Cell, FILLS, GCOL, Hbar, MX, MY, Node, Story, Tab, TinyMap, useRow, type SceneDef } from './RraKit';

const big = (v: number) => (v >= 1e9 ? `${f2(v / 1e9, 2)} B` : v >= 1e6 ? `${f2(v / 1e6, 0)} M` : ci(v));
const grp = (i: number) => GROUPS.findIndex((g) => g.includes(i));
const at = (i: number): [number, number] => [MX(PTS[i][0]), MY(PTS[i][1])];

/* ================= 1. flat scan ================= */
function FlatPic() {
  const s = useRow();
  return (
    <TinyMap
      names={s(0)} col={() => COL.blu}
      toQ={[...(s(2) ? [{ i: 0, color: COL.slate }] : []), ...(s(1) ? [{ i: 2, color: COL.org }] : [])]}
      lab={(i) => (s(3) || (s(1) && i === 2) || (s(2) && i === 0) ? String(DIST[i]) : undefined)}
      rings={s(4) ? [{ ids: FLAT_ORDER.slice(0, 3), color: COL.grn }] : []}
    />
  );
}
function FlatGenPic() {
  const s = useRow();
  const row = (label: string, n: number, d: number, bytes: number, time: string) => ({ label, cells: [{ t: big(n) }, { t: ci(d) }, { t: big(n * d) }, { t: bytes >= 1e9 ? `${f2(bytes / 1e9, 2)} GB` : `${ci(bytes)} B` }, { t: time }] });
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>one question, every chunk compared (time: assumed 1 billion operations a second)</Cap>}
      {s(1) && <Tab x={-4.7} top={1.25} cols={['chunks', 'numbers', 'multiplies', 'memory', 'time']} lw={0.85} cw={0.7} ch={0.36} size={0.09}
        show={(i) => s(i + 1)}
        rows={[row('this lesson', 12, 2, 12 * 2 * 4, '24 ns'), row('1M × 768', 1_000_000, DB, 1_000_000 * DB * 4, ms((1_000_000 * DB) / 1e9)), row('10M × 768', NB, DB, FLAT_BYTES, ms(FLAT_SEC))]} />}
      {s(4) && <Cap x={-2.3} y={0.05} color={COL.red} size={0.11}>{`${f2(FLAT_OPS / 1e9, 2)} billion multiply-adds for one question`}</Cap>}
      {s(5) && <Cap x={-2.3} y={-0.4} color={COL.slate} size={0.1}>an index spends some recall to avoid most of this</Cap>}
    </group>
  );
}
export const flatDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One question against twelve chunks, every distance', name: '1 flat scan', title: 'exact search by hand', tone: 'amber', note: 'made-up 2-D points; the red dot is the question, orange = one distance, green = the three nearest', rows: r1h, Pic: FlatPic },
  { k: 'gen', cap: '2 · The general view: what the same sum costs at scale', name: '2 the cost', title: 'chunks × numbers, per question', tone: 'violet', note: 'rows 2 and 3 use assumed sizes', rows: r1g, Pic: FlatGenPic },
];

/* ================= 2. IVF ================= */
function IvfPic() {
  const s = useRow(), lists = (n: number) => IVF_TINY[n - 1].lists;
  const probed = s(7) ? lists(2) : s(4) ? lists(1) : [];
  return (
    <TinyMap
      names col={(i) => GCOL[grp(i)]}
      boxes={s(0) ? GROUPS.map((g, k) => ({ ids: g, color: probed.includes(k) ? COL.grn : '#cbd5e1' })) : []}
      cents={s(1) ? CENT.map((c, k) => ({ at: [MX(c[0]), MY(c[1])] as [number, number], name: GNAME[k], color: GCOL[k] })) : []}
      raw={s(3) ? CENT.map((c, k) => ({ a: [MX(c[0]), MY(c[1])] as [number, number], b: [MX(Q[0]), MY(Q[1])] as [number, number], color: GCOL[k], text: String(CDIST[k]) })) : []}
      rings={[...(s(5) ? [{ ids: IVF_TINY[0].top, color: COL.grn }] : []), ...(s(6) ? [{ ids: TRUTH.filter((i) => !IVF_TINY[0].top.includes(i)), color: COL.red }] : [])]}
      lab={(i) => (s(7) && IVF_TINY[1].top.includes(i) ? String(DIST[i]) : undefined)}
    />
  );
}
function IvfGenPic() {
  const s = useRow(), k = 0.2;
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>distances computed, and recall of the true top 3</Cap>}
      {s(1) && <Hbar x0={-3.7} y={1.1} len={12 * k} h={0.3} color={COL.slate} text="12 · recall 1" label="flat" lx={-3.8} />}
      {IVF_TINY.map((r, i) => s(i + 2) && <Hbar key={r.np} x0={-3.7} y={0.6 - i * 0.5} len={r.work * k} h={0.3} color={r.rec === 1 ? COL.grn : COL.org} text={`${r.work} · recall ${d3(r.rec) === '1.000' ? '1' : d3(r.rec)}`} label={`nprobe ${r.np}`} lx={-3.8} />)}
      {s(5) && <Cap x={-2.3} y={-1.2} color={COL.blu} size={0.1}>tiny lists save little: 3 centroids cost as much as they skip</Cap>}
      {s(4) && <Cap x={-2.3} y={-0.9} color={COL.slate} size={0.1}>{`at 10M chunks: 4,096 + 16 × 2,441 lists scanned instead of 10M`}</Cap>}
    </group>
  );
}
export const ivfDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Three lists, one question, nprobe 1 then 2', name: '1 lists', title: 'IVF by hand', tone: 'amber', note: 'colour = list; dashed box = list, green box = list scanned; green ring = found, red ring = a true neighbour missed', rows: r2h, Pic: IvfPic },
  { k: 'gen', cap: '2 · The general view: work against recall as nprobe grows', name: '2 work and recall', title: 'more lists, more work', tone: 'violet', note: 'bars: distances computed on the tiny set, centroids included', rows: r2g, Pic: IvfGenPic },
];

/* ================= 3. HNSW ================= */
function HnswPic() {
  const s = useRow(), w0 = WALK0.steps[0], dim = (i: number) => (s(7) && (i === ENTRY || WALK1.steps[0].seen.includes(i) || w0.seen.includes(i) || i === WALK0.end || WALK0.steps[1].seen.includes(i)) ? COL.blu : '#94a3b8');
  const lab = (i: number) => (s(1) && i === ENTRY ? '25' : s(2) && WALK1.steps[0].seen.includes(i) ? String(DIST[i]) : s(5) && w0.seen.includes(i) ? String(DIST[i]) : s(6) && WALK0.steps[1].seen.includes(i) && i === 0 ? String(DIST[i]) : undefined);
  return (
    <group>
      <TinyMap
        names col={dim} lab={lab}
        edges={[...(s(0) ? EDGES0.map(([a, b]) => ({ a, b, color: '#cbd5e1' })) : []), ...(s(3) ? [{ a: ENTRY, b: WALK1.end, color: COL.grn, w: 3.5 }] : []), ...(s(5) ? [{ a: WALK1.end, b: WALK0.end, color: COL.grn, w: 3.5 }] : [])]}
        rings={[...(s(0) ? [{ ids: [3, 6, 10], color: COL.vio }] : []), ...(s(8) ? [{ ids: HN_TINY[1].top, color: COL.grn, w: 3.4 }] : [])]}
      />
      {s(0) && <CapL x={-4.5} y={1.62} color={COL.vio} size={0.1}>purple ring: also on the top layer</CapL>}
      {s(7) && <CapL x={-4.5} y={-1.9} color={COL.slate} size={0.1}>{`${GREEDY_WORK} dark points had their distance computed`}</CapL>}
    </group>
  );
}
function HnswGenPic() {
  const s = useRow(), k = 0.2;
  const rows = [{ l: 'flat', w: 12, t: 'recall 1', c: COL.slate }, { l: 'ef 1', w: HN_TINY[0].work, t: `${HN_TINY[0].hit} of 3 true`, c: COL.org }, { l: 'ef 3', w: HN_TINY[1].work, t: `${HN_TINY[1].hit} of 3 true`, c: COL.grn }];
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>top layers hop far; the bottom layer finishes the search</Cap>}
      {[3, 6, 10].map((i, j) => s(0) && <Node key={i} x={-3.7 + j * 1.5} y={1.1} w={1.0} h={0.34} label={pn(i)} size={0.11} color={COL.vio} />)}
      {s(0) && <CapL x={-4.7} y={1.4} color={COL.vio} size={0.1}>top layer</CapL>}
      {s(0) && PTS.map((_, i) => <Node key={i} x={-4.35 + i * 0.37} y={0.45} w={0.33} h={0.3} label={String(i + 1)} size={0.09} color={COL.blu} />)}
      {s(0) && <CapL x={-4.7} y={0.15} color={COL.blu} size={0.1}>bottom layer: every chunk</CapL>}
      {s(0) && [3, 6, 10].map((i, j) => <Arr key={i} a={[-3.7 + j * 1.5, 0.92]} b={[-4.35 + i * 0.37, 0.62]} color={COL.vio} />)}
      {rows.map((r, i) => s(i + 3) && <Hbar key={r.l} x0={-3.7} y={-0.3 - i * 0.45} len={r.w * k} h={0.28} color={r.c} text={`${r.w} · ${r.t}`} label={r.l} lx={-3.8} />)}
      {s(5) && <Cap x={-2.3} y={-1.7} color={COL.slate} size={0.1}>distances computed on the tiny set</Cap>}
    </group>
  );
}
export const hnswDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A greedy walk on a tiny graph', name: '1 greedy walk', title: 'HNSW by hand', tone: 'amber', note: 'grey lines = links (assumed); green arrows = the moves; numbers = squared distance to q', rows: r3h, Pic: HnswPic },
  { k: 'gen', cap: '2 · The general view: layers, and a beam of width ef', name: '2 layers and ef', title: 'a wider beam, more checks', tone: 'violet', note: 'the beam keeps the ef best candidates instead of one', rows: r3g, Pic: HnswGenPic },
];

/* ================= 4. product quantisation ================= */
const PC = [COL.blu, COL.org, COL.grn, COL.vio];
function PqPic() {
  const s = useRow(), px = (m: number) => -3.8 + m * 1.05;
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.62} color={COL.slate} size={0.1}>x</CapL>}
      {[0, 1, 2, 3].map((m) => s(1) && <Cell key={m} x={px(m)} y={1.4} w={0.95} h={0.34} fill={s(m + 2) ? '#e0f2fe' : FILLS.neu} text={`(${sub(XV, m).join(',')})`} size={0.11} color={PC[m]} />)}
      {[0, 1, 2, 3].map((m) => s(m + 2) && <Arr key={m} a={[px(m), 1.2]} b={[px(m), 0.88]} color={PC[m]} />)}
      {[0, 1, 2, 3].map((m) => s(m + 2) && <Cell key={m} x={px(m)} y={0.7} w={0.95} h={0.32} fill={FILLS.ok} text={`id ${CODE[m]}`} size={0.12} />)}
      {s(6) && <CapL x={-4.7} y={0.38} color={COL.grn} size={0.1}>stored: 4 ids, 1 byte</CapL>}
      {s(7) && [0, 1, 2, 3].map((m) => <Cell key={m} x={px(m)} y={0.1} w={0.95} h={0.3} fill={FILLS.amb} text={`(${sub(XHAT, m).join(',')})`} size={0.11} />)}
      {s(7) && <CapL x={-4.7} y={-0.17} color={COL.amb} size={0.1}>x̂ rebuilt from the ids</CapL>}
      {s(9) && <Tab x={-4.7} top={-0.62} cols={Array.from({ length: PK }, (_, j) => `entry ${j}`)} lw={0.85} cw={0.7} ch={0.25} size={0.1}
        show={(i) => (i < 2 ? s(9) : s(10))}
        rows={Array.from({ length: PM }, (_, m) => ({ label: `piece ${m + 1}`, lc: PC[m], cells: CB[m].map((_, j) => ({ t: String(TABLE[m][j]), fill: s(11) && CODE[m] === j ? FILLS.ok : FILLS.neu })) }))} />}
      {s(11) && <Cap x={-2.2} y={-1.9} color={COL.grn} size={0.11}>{`green cells added: ${CODE.map((j, m) => TABLE[m][j]).join(' + ')} = ${PQ_D}`}</Cap>}
    </group>
  );
}
function PqGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>bytes held for one chunk</Cap>}
      {s(3) && <Hbar x0={-3.4} y={1.1} len={3.2} h={0.3} color={COL.slate} text={`${ci(DB * 4)} B`} label="768 numbers" lx={-3.5} />}
      {s(3) && <Hbar x0={-3.4} y={0.65} len={3.2 / PQ_RATIO_B} h={0.3} color={COL.grn} text={`${PQ_BYTES_B} B`} label="96 codes" lx={-3.5} />}
      {s(3) && <Cap x={-2.0} y={0.25} color={COL.grn} size={0.11}>{`${PQ_RATIO_B}× smaller (assumed sizes)`}</Cap>}
      {s(4) && <Hbar x0={-3.4} y={-0.3} len={3.2} h={0.3} color={COL.slate} text={`${f2(FLAT_OPS / 1e9, 2)} B ops`} label="flat scan" lx={-3.5} />}
      {s(5) && <Hbar x0={-3.4} y={-0.75} len={(3.2 * 960e6) / FLAT_OPS} h={0.3} color={COL.grn} text="0.96 B lookups" label="PQ scan" lx={-3.5} />}
      {s(6) && <Cap x={-2.0} y={-1.3} color={COL.red} size={0.1}>the distance is to x̂, not x: close, not exact</Cap>}
    </group>
  );
}
export const pqDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One vector into four ids, then a distance by lookup', name: '1 one vector', title: 'product quantisation by hand', tone: 'amber', note: 'blue, orange, green, violet = the four pieces; table cells are squared distances from the query piece', rows: r4h, Pic: PqPic },
  { k: 'gen', cap: '2 · The general view: memory and scan cost', name: '2 memory and scan', title: 'smaller, and cheaper to scan', tone: 'violet', note: 'sizes assumed: 768 numbers cut into 96 pieces of 8, 256 entries each', rows: r4g, Pic: PqGenPic },
];

export const FlatMovie = () => <Story defs={flatDefs} />;
export const IvfMovie = () => <Story defs={ivfDefs} />;
export const HnswMovie = () => <Story defs={hnswDefs} />;
export const PqMovie = () => <Story defs={pqDefs} />;
void at; void gb; void nt;
