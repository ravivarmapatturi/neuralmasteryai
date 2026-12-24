/**
 * Search-autocomplete story movies, part 3: sharding and the prefix cache, offline evaluation, safety filtering, one request end to end.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: sacStoryData.ts, rows: sacRows.ts.
 */
import {
  BUD, E12_LIST, E12_SHOWN, D8, EV_ROWS, GROUPS, HAND5, HAND5_MRR, HIT_M, HIT_SHORT, K, LOAD_SHARD, MRR_K, PLACED, SF, SF_BIG_SPARE, SF_MEM, SPARE, BY_LETTER,
  ci, f2, nt, pc, shown, top, HIT,
} from './sacStoryData';
import { r9c, r9g, r9s, r10g, r10h, r10p, r11g, r11h, r11p, r12 } from './sacRows';
import { Arr, Bars, COL, Cell, Cols, Label, Mv, Node, dur, useRow } from './SacKit';
import { Card, Note, Pic } from './BertcFit';

/* ================= 9. sharding and cache ================= */
type C9 = 'shards' | 'cache' | 'hot';
function C9Shards() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>requests that reach the servers (3+ letters), by 3-letter group, and two ways to place them</Note>
      <Bars x0={-3.5} top={1.45} gap={0.25} W={1.5} h={0.15} max={GROUPS[0].load} show={(i) => s(i < 2 ? 3 : 6)} items={GROUPS.map((q) => ({ label: q.g, v: q.load, color: COL.blu, text: String(q.load) }))} />
      <Bars x0={-3.5} top={-0.25} gap={0.25} W={1.5} h={0.15} max={GROUPS[0].load * 2} show={() => s(4)} items={BY_LETTER.map((q) => ({ label: `by letter ${q.l}`, v: q.load, color: COL.red, text: String(q.load) }))} />
      <Bars x0={-3.5} top={-0.95} gap={0.25} W={1.5} h={0.15} max={GROUPS[0].load * 2} show={() => s(5)} items={PLACED.map((q, i) => ({ label: `placed, shard ${i + 1}`, v: q.load, color: COL.grn, text: String(q.load) }))} />
      <Card title="load by hand" tone="blue" rows={r9s} />
    </Pic>
  );
}
function C9Cache() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>share of all requests answered by a cache holding the m hottest prefixes</Note>
      <Bars x0={-3.4} top={1.3} gap={0.4} W={1.8} max={1} show={(i) => s([2, 3, 4, 5, 5, 5][i])} items={HIT_M.map((q) => ({ label: `m = ${q.m}`, v: q.hit, color: q.m <= 2 ? COL.org : COL.blu, text: pc(q.hit, 1) }))} />
      <Card title="hit rate by hand" tone="amber" rows={r9c} />
    </Pic>
  );
}
function C9Hot() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>where the requests sit</Note>
      <Bars x0={-3.4} top={1.2} gap={0.5} W={1.8} max={1} show={(i) => s(i === 0 ? 0 : i === 1 ? 1 : 3)} items={[
        { label: 'c and ca', v: HIT(2), color: COL.org, text: pc(HIT(2), 1) }, { label: 'c, ca, d, do', v: HIT_SHORT, color: COL.org, text: pc(HIT_SHORT, 1) },
        { label: '"car" of shard load', v: GROUPS[0].load / LOAD_SHARD, color: COL.red, text: pc(GROUPS[0].load / LOAD_SHARD, 1) }]} />
      {s(2) && <Label position={[-4.75, -0.7, 0.1]} size={0.12} color={COL.grn} anchorX="left">1-2 letter lists: copy to every box</Label>}
      {s(4) && <Label position={[-4.75, -1.1, 0.1]} size={0.12} color={COL.red} anchorX="left">a hot group: split deeper or replicate</Label>}
      <Card title="hot spots" tone="rose" rows={r9g} />
    </Pic>
  );
}
export function ShardMovie() {
  return <Mv<C9> keys={['shards', 'cache', 'hot']} dur={{ shards: dur(7), cache: dur(7), hot: dur(6) }}
    cap={{ shards: '1 · Spreading the long prefixes over two shards', cache: '2 · A small cache for the short ones', hot: '3 · Hot spots to plan for' }} names={{ shards: '1 by hand', cache: '2 the cache', hot: '3 hot spots' }}
    render={(k) => (k === 'shards' ? <C9Shards /> : k === 'cache' ? <C9Cache /> : <C9Hot />)} />;
}

/* ================= 10. offline evaluation ================= */
type C10 = 'hand' | 'table' | 'k';
function C10Hand() {
  const s = useRow();
  const fr = (v: number) => (v === 0 ? '0' : v === 1 ? '1' : `1/${Math.round(1 / v)}`);
  return (
    <Pic>
      <Note y={1.78}>five searches of a seeded 20-search sample: was the query in the top 3, and what did it save</Note>
      <Cols x={-4.75} top={1.3} labels={[...HAND5.map((h) => h.q), 'total']} lw={0.8} cw={0.8} ch={0.32} s={s} cols={[
        { head: 'rr', at: 2, cells: [...HAND5.map((h) => ({ t: fr(h.rr), fill: h.rr ? '#bbf7d0' : '#fecaca' })), { t: nt(HAND5.reduce((a, h) => a + h.rr, 0)).slice(0, 5), fill: '#fef3c7', at: 3 }] },
        { head: 'typed', at: 4, cells: [...HAND5.map((h) => ({ t: String(h.typed), fill: '#dbeafe' })), { t: '', fill: '#ffffff' }] },
        { head: 'saved', at: 5, cells: [...HAND5.map((h) => ({ t: String(h.saved), fill: '#fef3c7' })), { t: String(HAND5.reduce((a, h) => a + h.saved, 0)), fill: '#fde68a', at: 6 }] }]} />
      {s(3) && <Label position={[-4.75, -1.0, 0.1]} size={0.13} color={COL.org} anchorX="left">{`MRR = ${f2(HAND5_MRR, 3)}`}</Label>}
      <Card title="scoring by hand" tone="green" rows={r10h} />
    </Pic>
  );
}
function C10Table() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>every query of the log: count, reciprocal rank at 2 letters, letters typed before the pick shows</Note>
      <Cols x={-4.75} top={1.4} labels={EV_ROWS.map((q) => q.q)} lw={0.8} cw={0.7} ch={0.26} size={0.1} s={s} cols={[
        { head: 'count', at: 0, cells: EV_ROWS.map((q) => ({ t: String(q.n), fill: '#f1f5f9' })) },
        { head: 'rr', at: 1, cells: EV_ROWS.map((q) => ({ t: q.rr === 0 ? '0' : f2(q.rr, 2), fill: q.rr ? '#bbf7d0' : '#fecaca' })) },
        { head: 'typed', at: 4, cells: EV_ROWS.map((q) => ({ t: String(q.typed), fill: '#dbeafe' })) },
        { head: 'saved', at: 4, cells: EV_ROWS.map((q) => ({ t: String(q.saved), fill: '#fef3c7' })) }]} />
      <Card title="the whole log" tone="teal" rows={r10p} />
    </Pic>
  );
}
function C10K() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>the same log scored with a longer list</Note>
      <Cols x={-4.75} top={1.3} labels={MRR_K.map((q) => `top ${q.k}`)} lw={0.9} cw={0.9} ch={0.34} s={s} cols={[
        { head: 'MRR', at: 0, cells: MRR_K.map((q, i) => ({ t: f2(q.mrr, 3), fill: '#dbeafe', at: i })) },
        { head: 'saved', at: 0, cells: MRR_K.map((q, i) => ({ t: pc(q.saved, 1), fill: '#fef3c7', at: i })) }]} />
      <Card title="longer lists" tone="violet" rows={r10g} />
    </Pic>
  );
}
export function EvalMovie() {
  return <Mv<C10> keys={['hand', 'table', 'k']} dur={{ hand: dur(7), table: dur(7), k: dur(6) }}
    cap={{ hand: '1 · MRR and keystrokes saved on five searches', table: '2 · The whole log, weighted', k: '3 · How long a list to show' }} names={{ hand: '1 by hand', table: '2 the log', k: '3 list length' }}
    render={(k) => (k === 'hand' ? <C10Hand /> : k === 'table' ? <C10Table /> : <C10K />)} />;
}

/* ================= 11. safety ================= */
type C11 = 'filter' | 'lists' | 'spare';
const cellRow = (x: number, y: number, items: string[], blocked = false) => items.map((t, i) => <Cell key={`${t}${i}`} x={x + i * 0.72} y={y} w={0.7} h={0.3} fill={blocked && t === SF.block ? '#fecaca' : '#dbeafe'} text={t} size={0.105} />);
function C11Filter() {
  const s = useRow();
  const a = top('ca', K), b = top('ca', K + SPARE);
  return (
    <Pic>
      <Note y={1.78}>the stored list of "ca" with 3 entries, and with 3 + 2 spare, after the filter</Note>
      <Label position={[-4.75, 1.4, 0.1]} size={0.11} color={COL.slate} anchorX="left">3 stored</Label>
      {s(1) && cellRow(-4.4, 1.05, a, true)}
      {s(1) && <Label position={[-4.75, 0.55, 0.1]} size={0.11} color={COL.slate} anchorX="left">filtered</Label>}
      {s(1) && cellRow(-4.4, 0.25, a.filter((t) => t !== SF.block))}
      {s(1) && <Label position={[-2.3, 0.25, 0.1]} size={0.11} color={COL.red} anchorX="left">only 2</Label>}
      <Label position={[-4.75, -0.35, 0.1]} size={0.11} color={COL.slate} anchorX="left">3 + 2 stored</Label>
      {s(2) && cellRow(-4.4, -0.7, b, true)}
      {s(3) && <Label position={[-4.75, -1.1, 0.1]} size={0.11} color={COL.slate} anchorX="left">shown (first 3)</Label>}
      {s(3) && cellRow(-4.4, -1.45, shown('ca', K + SPARE))}
      <Card title="blocking one term" tone="rose" rows={r11h} />
    </Pic>
  );
}
function C11Lists() {
  const s = useRow();
  const ps = ['c', 'ca', 'car'];
  return (
    <Pic>
      <Note y={1.78}>three lists that held the blocked word: stored (red = blocked) and shown</Note>
      {ps.map((p, i) => (
        <group key={p}>
          {s(i + 1) && <Label position={[-4.75, 1.2 - i * 0.85, 0.1]} size={0.12} color={COL.ink} anchorX="left">{p}</Label>}
          {s(i + 1) && cellRow(-4.2, 1.3 - i * 0.85, top(p, K + SPARE), true)}
          {s(4) && cellRow(-4.2, 1.3 - i * 0.85 - 0.36, shown(p, K + SPARE)).map((e) => e)}
        </group>
      ))}
      <Card title="three lists" tone="amber" rows={r11p} />
    </Pic>
  );
}
function C11Spare() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>list memory without and with two spare entries per node</Note>
      <Bars x0={-3.2} top={1.2} gap={0.45} W={1.5} max={SF_MEM.spare} show={() => s(0)} items={[{ label: 'toy, 3 stored', v: SF_MEM.plain, color: COL.blu, text: `${SF_MEM.plain} B` }, { label: 'toy, 3 + 2', v: SF_MEM.spare, color: COL.org, text: `${SF_MEM.spare} B` }]} />
      <Bars x0={-3.2} top={0.1} gap={0.45} W={1.5} max={SF_BIG_SPARE / 1e6 + 400} show={() => s(2)} items={[{ label: '5 M nodes, k 10', v: 400, color: COL.blu, text: '400 MB' }, { label: 'spare adds', v: SF_BIG_SPARE / 1e6, color: COL.org, text: `+${ci(SF_BIG_SPARE / 1e6)} MB` }]} />
      <Card title="the price of spares" tone="green" rows={r11g} />
    </Pic>
  );
}
export function SafetyMovie() {
  return <Mv<C11> keys={['filter', 'lists', 'spare']} dur={{ filter: dur(7), lists: dur(6), spare: dur(5) }}
    cap={{ filter: '1 · Blocking "car" without a rebuild', lists: '2 · Three lists, before and after', spare: '3 · What spare entries cost' }} names={{ filter: '1 by hand', lists: '2 lists', spare: '3 memory' }}
    render={(k) => (k === 'filter' ? <C11Filter /> : k === 'lists' ? <C11Lists /> : <C11Spare />)} />;
}

/* ================= 12. one request ================= */
type C12 = 'walk';
function C12Walk() {
  const s = useRow();
  const xs = [-3.9, -2.2, -0.5], ys = [0.9, -0.3];
  const L = ['type "car"', `wait ${D8.wait} ms`, 'shard 1', 'walk 3 hops', 'filter', `inside ${BUD.ui} ms`];
  return (
    <Pic>
      <Note y={1.78}>one request from the third keystroke to the screen</Note>
      {L.map((t, i) => s(i) && (
        <group key={t}>
          <Node x={xs[i % 3]} y={ys[Math.floor(i / 3)]} w={1.3} h={0.5} label={t} size={0.11} color={[COL.slate, COL.blu, COL.org, COL.grn, COL.red, COL.vio][i]} />
          {i % 3 > 0 && <Arr a={[xs[i % 3] - 0.97, ys[Math.floor(i / 3)]]} b={[xs[i % 3] - 0.68, ys[Math.floor(i / 3)]]} />}
        </group>
      ))}
      {s(3) && <Label position={[-4.75, -1.0, 0.1]} size={0.11} color={COL.slate} anchorX="left">{`stored: ${E12_LIST.join(', ')}`}</Label>}
      {s(4) && <Label position={[-4.75, -1.35, 0.1]} size={0.11} color={COL.grn} anchorX="left">{`shown: ${E12_SHOWN.join(', ')}`}</Label>}
      <Card title="the whole path" tone="teal" rows={r12} />
    </Pic>
  );
}
export function RequestMovie() {
  return <Mv<C12> keys={['walk']} dur={{ walk: dur(6) }} cap={{ walk: '1 · One keystroke, start to finish' }} names={{ walk: '1 the path' }} render={() => <C12Walk />} />;
}
