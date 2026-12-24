/**
 * Search-autocomplete story movies, part 1: traffic and the query log, building the trie, the prefix walk, top-k lists at each node.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: sacStoryData.ts, rows: sacRows.ts.
 */
import { BY_DEPTH, BY_LEN, INS, LOG, M4_KIDS, MEM, MEM_K, N_NODES, T1_AVG, T1_AVG3, T1_PEAK, T1_PEAK3, W3_HOPS, W3_PER, W3_SCAN, W3_BAD_HOPS, cnt, ci, groupOf, node, top, K } from './sacStoryData';
import { r1g, r1h, r1p, r2g, r2h, r2p, r3g, r3h, r3p, r4g, r4h, r4p } from './sacRows';
import { Arr, Bars, COL, Cell, Cols, Label, Mv, Node, Strip, Tree, dur, tx, ty, useRow } from './SacKit';
import { Card, Note, Pic } from './BertcFit';

const cum = (qi: number) => INS.slice(0, qi + 1).reduce((s, q) => s + q.made, 0);

/* ================= 1. traffic and the log ================= */
type A1 = 'qps' | 'log' | 'len';
function A1Qps() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>requests per second the suggestion service must answer</Note>
      <Bars x0={-3.0} top={1.2} gap={0.5} W={1.8} max={T1_PEAK} show={(i) => s(i + 2)} items={[
        { label: 'average', v: T1_AVG, color: COL.blu, text: ci(T1_AVG) }, { label: 'peak', v: T1_PEAK, color: COL.red, text: ci(T1_PEAK) },
        { label: '3 sent, average', v: T1_AVG3, color: COL.grn, text: ci(T1_AVG3) }, { label: '3 sent, peak', v: T1_PEAK3, color: COL.org, text: ci(T1_PEAK3) }]} />
      <Card title="traffic by hand" tone="blue" rows={r1h} />
    </Pic>
  );
}
function A1Log() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>the made-up query log: how often each query was searched</Note>
      <Bars x0={-3.2} top={1.4} gap={0.32} W={1.8} h={0.2} max={50} show={() => s(0)} items={LOG.map(([t, n]) => ({ label: t, v: n, color: t[0] === 'c' ? COL.blu : COL.org, text: String(n) }))} />
      {s(2) && <Label position={[-1.3, 1.1, 0.1]} size={0.11} color={COL.blu} anchorX="left">c-words</Label>}
      {s(2) && <Label position={[-1.3, 0.75, 0.1]} size={0.11} color={COL.org} anchorX="left">d-words</Label>}
      <Card title="the log" tone="teal" rows={r1p} />
    </Pic>
  );
}
function A1Len() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>requests that arrive for a prefix of each length, over the whole log</Note>
      <Bars x0={-3.2} top={1.3} gap={0.42} W={1.8} max={BY_LEN[0].req} show={(i) => s(i < 3 ? 1 : 2)} items={BY_LEN.map((q) => ({ label: `${q.len} letter${q.len > 1 ? 's' : ''}`, v: q.req, color: q.len <= 2 ? COL.org : COL.blu, text: String(q.req) }))} />
      <Card title="who sends the requests" tone="amber" rows={r1g} />
    </Pic>
  );
}
export function TrafficMovie() {
  return <Mv<A1> keys={['qps', 'log', 'len']} dur={{ qps: dur(6), log: dur(5), len: dur(6) }}
    cap={{ qps: '1 · Requests per second, by hand', log: '2 · The tiny query log used all lesson', len: '3 · Which prefixes get the requests' }} names={{ qps: '1 by hand', log: '2 the log', len: '3 prefixes' }}
    render={(k) => (k === 'qps' ? <A1Qps /> : k === 'log' ? <A1Log /> : <A1Len />)} />;
}

/* ================= 2. building the trie ================= */
type A2 = 'build' | 'tree' | 'depth';
function A2Build() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>insert the queries one by one; reuse a node whenever the letter is already there</Note>
      <Cols x={-4.75} top={1.4} labels={INS.map((q) => q.term)} lw={0.8} cw={0.85} ch={0.3} s={s} cols={[
        { head: 'new nodes', at: 1, cells: INS.map((q, i) => ({ t: String(q.made), fill: q.made ? '#bbf7d0' : '#f1f5f9', at: groupOf(i) + 1 })) },
        { head: 'reused', at: 1, cells: INS.map((q, i) => ({ t: String(q.reused), fill: '#dbeafe', at: groupOf(i) + 1 })) },
        { head: 'nodes so far', at: 1, cells: INS.map((_, i) => ({ t: String(cum(i)), fill: '#fef3c7', at: groupOf(i) + 1 })) }]} />
      <Card title="inserting by hand" tone="green" rows={r2h} />
    </Pic>
  );
}
function A2Tree() {
  const s = useRow();
  const ca = node('ca');
  return (
    <Pic w={4.2}>
      <Note y={1.78}>the trie of the nine queries: every path from the root spells a prefix</Note>
      <Tree look={(n) => (s(2) && n.parent === ca.id ? { fill: '#dbeafe', edge: COL.blu } : s(3) && n.path.length === 4 && n.path.startsWith('car') ? { fill: '#ede9fe', edge: COL.vio } : s(4) && 'camera'.startsWith(n.path) && n.id ? { fill: '#fef3c7', edge: COL.org } : {})} />
      <Card title="reading the picture" tone="violet" rows={r2p} />
    </Pic>
  );
}
function A2Depth() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>for each depth: letters typed by all queries against nodes the trie needs</Note>
      {BY_DEPTH.map((q, i) => (
        <group key={q.depth}>
          {s(0) && <Label position={[-4.75, 1.3 - i * 0.5, 0.1]} size={0.11} color={COL.slate} anchorX="left">{`depth ${q.depth}`}</Label>}
          {s(1) && <Bars x0={-3.5} top={1.3 - i * 0.5 + 0.1} gap={0} W={1.4} h={0.14} max={9} items={[{ label: '', v: q.letters, color: COL.slate, text: `${q.letters} letter${q.letters > 1 ? 's' : ''}` }]} />}
          {s(0) && <Bars x0={-3.5} top={1.3 - i * 0.5 - 0.1} gap={0} W={1.4} h={0.14} max={9} items={[{ label: '', v: q.nodes, color: COL.blu, text: `${q.nodes} node${q.nodes > 1 ? 's' : ''}` }]} />}
        </group>
      ))}
      <Card title="how much sharing" tone="amber" rows={r2g} />
    </Pic>
  );
}
export function BuildMovie() {
  return <Mv<A2> keys={['build', 'tree', 'depth']} dur={{ build: dur(7), tree: dur(5), depth: dur(6) }}
    cap={{ build: '1 · Building the trie by hand', tree: '2 · The finished trie', depth: '3 · Where letters are shared' }} names={{ build: '1 by hand', tree: '2 the tree', depth: '3 sharing' }}
    render={(k) => (k === 'build' ? <A2Build /> : k === 'tree' ? <A2Tree /> : <A2Depth />)} />;
}

/* ================= 3. the prefix walk ================= */
type A3 = 'walk' | 'path' | 'scale';
function A3Walk() {
  const s = useRow();
  const ch = ['root', 'c', 'ca', 'car'];
  return (
    <Pic>
      <Note y={1.78}>three hops for three letters, then read; against comparing with every query</Note>
      {ch.map((t, i) => s(i + 0 === 0 ? 0 : i) && (
        <group key={t}>
          <Node x={-4.1 + i * 1.0} y={1.1} w={0.6} h={0.36} label={t} size={0.12} color={i === 3 ? COL.grn : COL.blu} />
          {i > 0 && <Arr a={[-4.1 + (i - 1) * 1.0 + 0.32, 1.1]} b={[-4.1 + i * 1.0 - 0.32, 1.1]} color={COL.blu} />}
        </group>
      ))}
      {s(4) && <Label position={[-0.55, 1.1, 0.1]} size={0.11} color={COL.grn} anchorX="left">{top('car', K).join(', ')}</Label>}
      {s(5) && <Strip x={-4.75} y={0.35} w={0.5} h={0.3} size={0.105} items={W3_PER.map((q) => ({ t: `${q.t}`, fill: q.c === 3 ? '#bbf7d0' : '#fecaca' }))} />}
      {s(5) && <Strip x={-4.75} y={0.02} w={0.5} h={0.3} size={0.11} items={W3_PER.map((q) => ({ t: String(q.c), fill: '#ffffff' }))} />}
      {s(5) && <Label position={[-4.75, -0.28, 0.1]} size={0.11} color={COL.red} anchorX="left">{`scan: ${W3_PER.map((q) => q.c).join(' + ')} = ${W3_SCAN} checks`}</Label>}
      {s(6) && <Node x={-4.1} y={-0.8} w={0.6} h={0.36} label="root" size={0.12} color={COL.blu} />}
      {s(6) && <Node x={-3.1} y={-0.8} w={0.6} h={0.36} label="c" size={0.12} color={COL.blu} />}
      {s(6) && <Arr a={[-3.78, -0.8]} b={[-3.42, -0.8]} color={COL.blu} />}
      {s(6) && <Node x={-2.1} y={-0.8} w={0.6} h={0.36} label="x ?" size={0.12} color={COL.red} />}
      {s(6) && <Label position={[-1.6, -0.8, 0.1]} size={0.11} color={COL.red} anchorX="left">{`stop after ${W3_BAD_HOPS} hop: no suggestions`}</Label>}
      <Card title="one lookup by hand" tone="green" rows={r3h} />
    </Pic>
  );
}
function A3Path() {
  const s = useRow();
  const on = new Set(['', 'c', 'ca', 'car']);
  return (
    <Pic w={4.2}>
      <Note y={1.78}>the walk for "car" in the trie, and the dead end of "cxr"</Note>
      <Tree look={(n) => (s(0) && on.has(n.path) ? { fill: '#bbf7d0', edge: COL.grn } : {})} />
      {s(1) && <Label position={[tx(node('c')) + 0.3, ty(node('c')) + 0.34, 0.12]} size={0.15} color={COL.red} anchorX="left">x ✗</Label>}
      {s(3) && <Label position={[-4.75, -1.45, 0.12]} size={0.12} color={COL.grn} anchorX="left">{`list read at car: ${top('car', K).join(', ')}`}</Label>}
      <Card title="reading the walk" tone="blue" rows={r3p} />
    </Pic>
  );
}
function A3Scale() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>work to find the completions of "car": hops against checks of a scan</Note>
      <Bars x0={-3.2} top={1.3} gap={0.5} W={1.8} max={W3_SCAN} show={(i) => s(i === 0 ? 0 : 3)} items={[{ label: 'trie walk', v: W3_HOPS, color: COL.grn, text: `${W3_HOPS} hops` }, { label: 'scan, toy log', v: W3_SCAN, color: COL.red, text: `${W3_SCAN} checks` }]} />
      {s(1) && <Label position={[-4.75, 0.1, 0.1]} size={0.13} color={COL.red} anchorX="left">scan of 10,000,000 queries: at least 10,000,000 checks</Label>}
      {s(2) && <Label position={[-4.75, -0.35, 0.1]} size={0.13} color={COL.grn} anchorX="left">trie walk: still 3 hops</Label>}
      <Card title="cost, in general" tone="amber" rows={r3g} />
    </Pic>
  );
}
export function WalkMovie() {
  return <Mv<A3> keys={['walk', 'path', 'scale']} dur={{ walk: dur(7), path: dur(4), scale: dur(5) }}
    cap={{ walk: '1 · Looking up "car", hop by hop', path: '2 · The same walk in the tree', scale: '3 · Walk against scan' }} names={{ walk: '1 by hand', path: '2 the path', scale: '3 cost' }}
    render={(k) => (k === 'walk' ? <A3Walk /> : k === 'path' ? <A3Path /> : <A3Scale />)} />;
}

/* ================= 4. top-k at each node ================= */
type A4 = 'merge' | 'lists' | 'memory';
const ys = [1.2, 0.6, 0.0, -0.6];
function A4Merge() {
  const s = useRow();
  const at = [1, 1, 2, 1];
  const merged = top('ca', K);
  return (
    <Pic>
      <Note y={1.78}>each child of "ca" sends its best three up; the best three of those stay</Note>
      {M4_KIDS.map((q, i) => s(at[i]) && (
        <group key={q.path}>
          <Node x={-4.35} y={ys[i]} w={0.55} h={0.3} label={q.path} size={0.11} color={COL.blu} />
          <Label position={[-3.95, ys[i], 0.1]} size={0.105} color={COL.ink} anchorX="left">{q.list.map((t) => `${t} ${cnt(t)}`).join(', ')}</Label>
          {s(3) && <Arr a={[-2.0, ys[i]]} b={[-1.25, 0.3 + (1.5 - i) * 0.1]} color="#94a3b8" />}
        </group>
      ))}
      {s(3) && <Node x={-0.75} y={0.3} w={0.8} h={0.4} label="ca" size={0.13} color={COL.vio} />}
      {s(4) && merged.map((t, i) => <Cell key={t} x={-0.75} y={-0.2 - i * 0.3} w={1.3} h={0.26} fill="#bbf7d0" text={`${t} ${cnt(t)}`} size={0.105} />)}
      {s(6) && <Label position={[-4.75, -1.3, 0.1]} size={0.11} color={COL.red} anchorX="left">no lists: visit every node below "c" to find these</Label>}
      <Card title="merging by hand" tone="violet" rows={r4h} />
    </Pic>
  );
}
function A4Lists() {
  const s = useRow();
  const ps = ['c', 'ca', 'car', 'cam', 'd'];
  return (
    <Pic>
      <Note y={1.78}>the list stored at some nodes (top 3, with counts)</Note>
      <Cols x={-4.75} top={1.3} labels={ps} lw={0.6} cw={0.95} ch={0.34} size={0.105} s={s} cols={[0, 1, 2].map((j) => ({ head: `no. ${j + 1}`, at: 0, cells: ps.map((p, i) => { const t = top(p, K)[j]; return { t: t ? `${t} ${cnt(t)}` : '·', fill: t ? ['#bbf7d0', '#dbeafe', '#fef3c7'][j] : '#f1f5f9', at: i }; }) }))} />
      <Card title="the stored lists" tone="teal" rows={r4p} />
    </Pic>
  );
}
function A4Memory() {
  const s = useRow();
  return (
    <Pic>
      <Note y={1.78}>memory for the references: nodes × list length × bytes (assumed 8 B each)</Note>
      <Bars x0={-3.2} top={1.2} gap={0.45} W={1.8} max={MEM.big} show={(i) => s(i === 3 ? 2 : 3)} items={MEM_K.map((q) => ({ label: `5 M nodes, k ${q.k}`, v: q.big, color: q.k === 10 ? COL.red : COL.blu, text: `${ci(q.big / 1e6)} MB` }))} />
      {s(1) && <Label position={[-4.75, -0.8, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`this toy: ${N_NODES} nodes × 3 × 8 = ${ci(MEM.bytes)} bytes`}</Label>}
      <Card title="the memory bill" tone="rose" rows={r4g} />
    </Pic>
  );
}
export function TopKMovie() {
  return <Mv<A4> keys={['merge', 'lists', 'memory']} dur={{ merge: dur(7), lists: dur(6), memory: dur(5) }}
    cap={{ merge: '1 · Building the list of "ca" from its children', lists: '2 · Lists stored along the trie', memory: '3 · What the lists cost' }} names={{ merge: '1 by hand', lists: '2 lists', memory: '3 memory' }}
    render={(k) => (k === 'merge' ? <A4Merge /> : k === 'lists' ? <A4Lists /> : <A4Memory />)} />;
}
