/**
 * Algorithms & Data Structures, part 2: BPE merges, the prefix trie, Dijkstra, the computation graph's topological order,
 * edit-distance dynamic programming, Viterbi, approximate nearest-neighbour search and the n x n cost of attention.
 */
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { Pills } from './ml1Plot';
import { CycleMovie } from './HandKit';
import {
  ANN_KINDS, ANN_NAME, ANN_Q, ANN_STATS, type AnnKind, attnCells, ATTN_NS, ATTN_WIN, type AttnMode, BPE, CENTRES, CG, CG_GRAD, CG_VAL, CORPUS, corpusTokens, DEDGES, DIJK, dijkPath, DN, DPOS, ED, ED_A, ED_B,
  IVF, KAHN, LAYERS, PTS, TRIE, TRIE_WORDS, tokenize, VT, hashOf,
} from './algoStoryData';
import { Ball, BLUE, Cell, cnt, f1, GRN, GREY, INK, ORG, PALE, Readout, RED, Rect, Seg, SLATE, TEAL, VIO, wrap } from './AlgoKit';

const CAM: [number, number, number] = [0, 0, 10.4];
const mv = (dur: number, cap: string, node: React.ReactNode, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} once camera={CAM} caption={() => cap} controls={controls}>{node}</Movie3D>
);
const sci = (v: number) => { const [m, e] = v.toExponential(1).split('e'); return `${m}e${Number(e)}`; };

/* ============ 10. BPE merges ============ */
const tokW = (s: string) => Math.max(0.42, 0.26 * s.length + 0.2);
function BpeScene() {
  const t = useSceneTime(), u = Math.max(0, (t - 0.6) / 1.7), idx = Math.min(7, Math.floor(u)), frac = idx >= 7 ? 1 : u - idx;
  const R = idx < 7 ? BPE.rounds[idx] : BPE.rounds[6];
  const before = idx === 0 ? BPE.start : BPE.rounds[Math.min(idx, 7) - 1].segs, merged = idx >= 7 || frac > 0.55;
  const segs = merged && idx < 7 ? R.segs : idx >= 7 ? BPE.rounds[6].segs : before;
  const vocabN = BPE.base.length + (merged || idx >= 7 ? Math.min(7, idx + 1) : idx);
  return (
    <group>
      {CORPUS.map((c, wi) => {
        let x = -0.3; const y = 1.4 - wi * 0.78;
        return (
          <group key={c.word}>
            {segs[wi].map((tk, ti) => {
              const w = tokW(tk), cx = x + w / 2; x += w + 0.08;
              const pair = !merged && idx < 7 && ti < segs[wi].length - 1 && tk === R.a && segs[wi][ti + 1] === R.b;
              const pair2 = !merged && idx < 7 && ti > 0 && tk === R.b && segs[wi][ti - 1] === R.a;
              const fresh = merged && idx < 7 && tk === R.merged;
              return <Cell key={ti} x={cx} y={y} w={w} h={0.46} text={tk} color={pair || pair2 ? ORG : fresh ? GRN : INK} fill={pair || pair2 ? '#ffedd5' : fresh ? '#dcfce7' : PALE} size={0.12} />;
            })}
            <Label position={[4.7, y, 0]} size={0.12} color={SLATE} anchorX="right">{`× ${c.n}`}</Label>
          </group>
        );
      })}
      <Readout p={[-4.9, 2.0, 0]} lines={[
        [idx >= 7 ? 'all 7 merges done' : `merge ${idx + 1}: count adjacent pairs`, INK], ['', INK],
        ...R.pairs.map((p, i): [string, string] => [`${i === 0 ? '▸ ' : '   '}${p.pair}   ${p.n}`, i === 0 && idx < 7 ? ORG : SLATE]),
        ['', INK], [idx >= 7 ? 'most frequent pair was merged' : `merge the top pair: "${R.merged}"`, idx >= 7 ? GRN : ORG],
        [`vocabulary: ${vocabN} tokens`, BLUE], [`corpus length: ${corpusTokens(segs)} tokens`, VIO], ['× = how often a word occurs', SLATE],
      ]} />
      <Label position={[1.9, -1.9, 0]} size={0.115} color={SLATE}>{`vocabulary: ${(idx >= 7 ? BPE.vocab : BPE.rounds[Math.max(0, merged ? idx : idx - 1)].vocab).slice(BPE.base.length).join('  ') || 'letters only'}`}</Label>
    </group>
  );
}
export const BpeMovie = () => mv(0.6 + 7 * 1.7 + 1.2, 'Byte-pair encoding: merge the most frequent neighbouring pair, again and again', <BpeScene />);

/* ============ 11. prefix trie tokenizer ============ */
const TR_Y = (d: number) => 1.7 - d * 0.58;
const TR_X = (x: number) => 1.9 + (x - (TRIE.leaves - 1) / 2) * Math.min(0.58, 5.4 / TRIE.leaves);
function TrieScene({ word }: { word: (typeof TRIE_WORDS)[number] }) {
  const t = useSceneTime(), tk = tokenize(word), ev = tk.toks.flatMap((q, qi) => q.path.map((id) => ({ id, qi }))), k = cnt(t, 0.5, 0.45, ev.length);
  const visited = new Map<string, number>(); ev.slice(0, k).forEach((e) => visited.set(e.id, e.qi));
  const doneTok = k >= ev.length ? tk.toks.length : k > 0 ? ev[k - 1].qi : 0;
  const cur = k > 0 ? ev[k - 1].id : '';
  const byId = new Map(TRIE.nodes.map((n) => [n.id, n]));
  const nodesDone = tk.toks.slice(0, doneTok).map((q) => q.tok);
  return (
    <group>
      {TRIE.nodes.filter((n) => n.parent !== null).map((n) => { const p = byId.get(n.parent!)!; const on = visited.has(n.id); return <Seg key={n.id} a={[TR_X(p.x), TR_Y(p.depth) - 0.2, 0]} b={[TR_X(n.x), TR_Y(n.depth) + 0.2, 0]} c={on ? ORG : '#94a3b8'} w={on ? 3 : 1.4} />; })}
      {TRIE.nodes.map((n) => {
        const on = visited.has(n.id), isCur = n.id === cur && k > 0;
        return <Cell key={n.id || 'root'} x={TR_X(n.x)} y={TR_Y(n.depth)} w={0.44} h={0.36} z={0.05} text={n.id === '' ? '•' : n.ch} color={isCur ? ORG : n.end ? GRN : on ? ORG : INK} fill={isCur ? '#fed7aa' : n.end ? '#dcfce7' : on ? '#ffedd5' : PALE} />;
      })}
      <Readout p={[-4.9, 1.9, 0]} lines={[
        [`word: "${word}"`, INK], ['walk letter by letter,', SLATE], ['keep the longest token', SLATE], ['green node = a token ends', GRN],
        [`tokens so far: ${nodesDone.join(' | ') || '…'}`, GRN], [k >= ev.length ? `result: ${tk.toks.map((q) => q.tok).join(' | ')}` : '', GRN], ['', INK],
        [`trie nodes touched: ${Math.min(k, ev.length)}`, ORG], [k >= ev.length ? `flat vocabulary scan: ${tk.scan} compares` : '', SLATE],
      ]} />
    </group>
  );
}
export function TrieMovie() {
  return <CycleMovie<(typeof TRIE_WORDS)[number]> keys={TRIE_WORDS} camera={CAM} label="Word" dur={(w) => 1 + 0.45 * tokenize(w).toks.reduce((s, q) => s + q.path.length, 0) + 1.2}
    cap={() => 'A trie shares prefixes, so the tokenizer finds the longest token in one walk'} name={(v) => v} render={(w) => <TrieScene word={w} />} />;
}

/* ============ 12. Dijkstra ============ */
const DP = (i: number): Vec3 => [DPOS[i][0] + 0.8, DPOS[i][1], 0];
function DijkScene() {
  const t = useSceneTime(), k = cnt(t, 0.6, 1.4, DIJK.length), s = DIJK[Math.max(0, k - 1)], end = k >= DIJK.length, route = dijkPath(5);
  const dist = k > 0 ? s.dist : DN.map((_, i) => (i === 0 ? 0 : Infinity));
  const relaxTo = new Set(k > 0 ? s.relax.map((r) => r.to) : []);
  return (
    <group>
      {DEDGES.map(([a, b, w]) => {
        const hot = k > 0 && !end && ((s.node === a && relaxTo.has(b)) || (s.node === b && relaxTo.has(a)));
        const onRoute = end && route.some((r, i) => i > 0 && ((route[i - 1] === a && r === b) || (route[i - 1] === b && r === a)));
        const A = DP(a), B = DP(b), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, nx = -(B[1] - A[1]), ny = B[0] - A[0], L = Math.hypot(nx, ny);
        return (
          <group key={`${a}${b}`}>
            <Seg a={A} b={B} c={onRoute ? GRN : hot ? ORG : '#94a3b8'} w={onRoute ? 4 : hot ? 3 : 1.4} />
            <Label position={[mx + (nx / L) * 0.17, my + (ny / L) * 0.17, 0.1]} size={0.11} color={hot ? ORG : SLATE}>{String(w)}</Label>
          </group>
        );
      })}
      {DN.map((n, i) => {
        const set = k > 0 && s.settled.includes(i), cur = k > 0 && !end && s.node === i;
        return <Cell key={n} x={DP(i)[0]} y={DP(i)[1]} w={0.56} h={0.7} z={0.05} text={n} sub={Number.isFinite(dist[i]) ? String(dist[i]) : '∞'} color={cur ? ORG : set ? GRN : INK} fill={cur ? '#ffedd5' : set ? '#dcfce7' : PALE} />;
      })}
      <Readout p={[-4.9, 1.9, 0]} lines={[
        ['shortest route from A', INK], ['number under a node = best distance so far', SLATE], ['', INK],
        [k > 0 ? `settle ${DN[s.node]} (distance ${s.dist[s.node]})` : 'start at A (distance 0)', ORG],
        ...(k > 0 ? s.relax.map((r): [string, string] => [`  via ${DN[s.node]}: ${DN[r.to]} = ${r.nd} ${r.better ? '(better)' : '(no gain)'}`, r.better ? GRN : SLATE]) : []),
        ['', INK], [k > 0 ? `priority queue: ${s.heap.map((h) => `${DN[h.n]}${h.d}`).join(' ') || 'empty'}` : '', VIO],
        [end ? `A to F: ${route.map((r) => DN[r]).join(' → ')}, cost ${DIJK[DIJK.length - 1].dist[5]}` : '', GRN],
      ]} />
    </group>
  );
}
export const DijkMovie = () => mv(0.6 + DIJK.length * 1.4 + 1.2, 'Dijkstra: always settle the closest unsettled node next, using a priority queue', <DijkScene />);

/* ============ 13. computation graph, topological order, backprop ============ */
const CP = (i: number): Vec3 => [(CG.pos[i][0] + 1.2) * 0.8, CG.pos[i][1] * 1.05, 0];
type Dir = 'forward' | 'backward';
function TopoScene({ dir }: { dir: Dir }) {
  const t = useSceneTime(), n = CG.names.length, k = cnt(t, 0.6, 0.75, n);
  const order = dir === 'forward' ? KAHN.order : [...KAHN.order].reverse(), done = order.slice(0, k), cur = k > 0 ? order[k - 1] : -1;
  const ev = KAHN.ev[Math.max(0, k - 1)];
  const sub = (i: number) => {
    if (dir === 'forward') return done.includes(i) ? String(CG_VAL[i]) : `in ${k > 0 ? ev.indeg[i] : KAHN.indeg0[i]}`;
    return done.includes(i) ? (CG_GRAD.g[i] > 0 ? '+' : '') + String(CG_GRAD.g[i]) : '';
  };
  const ready = k > 0 ? ev.queue : KAHN.init;
  return (
    <group>
      {CG.edges.map(([a, b]) => { const hot = dir === 'forward' ? a === cur : b === cur; return <Arrow key={`${a}${b}`} from={dir === 'forward' ? CP(a) : CP(b)} to={dir === 'forward' ? CP(b) : CP(a)} color={hot ? ORG : '#94a3b8'} width={hot ? 2.6 : 1.3} head={0.09} />; })}
      {CG.names.map((nm, i) => <Cell key={nm} x={CP(i)[0]} y={CP(i)[1]} w={0.7} h={0.7} z={0.06} text={nm} sub={sub(i)} color={i === cur ? ORG : done.includes(i) ? GRN : INK} fill={i === cur ? '#ffedd5' : done.includes(i) ? '#dcfce7' : PALE} />)}
      {CG.op.map((o, i) => (o ? <Label key={i} position={[CP(i)[0], CP(i)[1] - 0.45, 0.1]} size={0.1} color={SLATE}>{o}</Label> : null))}
      <Readout p={[-4.9, 1.9, 0]} lines={dir === 'forward' ? [
        ['forward pass', INK], ['L = (w·x + b − y)² + w²', SLATE], ['', INK], ['take a node whose inputs', SLATE], ['are all done (in = 0)', SLATE], ['', INK],
        ['order so far:', GRN], [done.map((i) => CG.names[i]).join(' ') || '…', GRN], ['', INK], [`ready: ${k < n ? ready.map((i) => CG.names[i]).join(' ') || 'none' : 'none'}`, BLUE],
      ] : [
        ['backward pass', INK], ['reverse the same order', SLATE], ['', INK], ['order so far:', GRN], [done.map((i) => CG.names[i]).join(' ') || '…', GRN], ['', INK],
        ['number = slope of L', SLATE], ['with respect to the node', SLATE], ['', INK],
        [done.includes(1) ? `w: ${CG_GRAD.wViaP} + ${CG_GRAD.wViaR} = ${CG_GRAD.g[1]}` : 'w feeds p and r', done.includes(1) ? VIO : SLATE],
      ]} />
    </group>
  );
}
export function TopoMovie() {
  return <CycleMovie<Dir> keys={['forward', 'backward']} camera={CAM} label="Pass" dur={() => 0.6 + 10 * 0.75 + 1.2}
    cap={() => 'Topological order: every node waits for its inputs; backprop walks the same order in reverse'} name={(v) => (v === 'forward' ? 'forward (Kahn order)' : 'backward (reverse order)')} render={(d) => <TopoScene dir={d} />} />;
}

/* ============ 14. edit distance (dynamic programming) ============ */
const EC = 0.56, EX = (j: number) => 0.9 + j * EC, EY = (i: number) => 1.55 - i * EC;
function EditScene() {
  const t = useSceneTime(), n = ED_A.length, m = ED_B.length, fillN = cnt(t, 0.5, 0.2, n * m), fill = t < 0.5 ? 0 : fillN;
  const tb = cnt(t, 0.6 + n * m * 0.2 + 0.4, 0.4, ED.path.length);
  const cell = (i: number, j: number) => (i === 0 || j === 0 ? 0 : (i - 1) * m + j);
  const shown = (i: number, j: number) => (i === 0 || j === 0 ? true : cell(i, j) <= fill);
  const cur = fill > 0 && fill < n * m + 1 && tb === 0 ? [Math.floor((fill - 1) / m) + 1, ((fill - 1) % m) + 1] : null;
  const onPath = (i: number, j: number) => ED.path.slice(0, tb).some(([a, b]) => a === i && b === j);
  const T = ED.t;
  return (
    <group>
      {[...ED_B].map((c, j) => <Label key={`b${j}`} position={[EX(j + 1), EY(0) + 0.5, 0]} size={0.14} color={VIO}>{c}</Label>)}
      {[...ED_A].map((c, i) => <Label key={`a${i}`} position={[EX(0) - 0.5, EY(i + 1), 0]} size={0.14} color={BLUE}>{c}</Label>)}
      {Array.from({ length: (n + 1) * (m + 1) }, (_, q) => {
        const i = Math.floor(q / (m + 1)), j = q % (m + 1); if (!shown(i, j)) return <Cell key={q} x={EX(j)} y={EY(i)} w={EC - 0.06} h={EC - 0.06} text="" color="#cbd5e1" />;
        const isCur = cur && cur[0] === i && cur[1] === j, p = onPath(i, j);
        return <Cell key={q} x={EX(j)} y={EY(i)} w={EC - 0.06} h={EC - 0.06} text={String(T[i][j])} color={p ? GRN : isCur ? ORG : INK} fill={p ? '#bbf7d0' : isCur ? '#fed7aa' : i === 0 || j === 0 ? GREY : PALE} size={0.13} />;
      })}
      <Readout p={[-4.9, 1.9, 0]} lines={cur ? (() => {
        const [i, j] = cur, same = ED_A[i - 1] === ED_B[j - 1];
        return [
          [`"${ED_A}" → "${ED_B}": fewest edits`, INK], [`cell (${i}, ${j}): compare "${ED_A[i - 1]}" and "${ED_B[j - 1]}"`, ORG], ['', INK],
          [`from the diagonal: ${T[i - 1][j - 1]} + ${same ? 0 : 1} = ${T[i - 1][j - 1] + (same ? 0 : 1)}`, SLATE], [`from above (delete): ${T[i - 1][j]} + 1 = ${T[i - 1][j] + 1}`, SLATE], [`from the left (insert): ${T[i][j - 1]} + 1 = ${T[i][j - 1] + 1}`, SLATE],
          [`smallest wins: ${T[i][j]}`, GRN],
        ] as [string, string][];
      })() : [
        [`"${ED_A}" → "${ED_B}": fewest edits`, INK], [fill < n * m ? 'row 0 and column 0 are free:' : tb >= ED.path.length ? `distance = ${ED.dist} edits` : 'trace back along the cheapest cells', fill < n * m ? SLATE : GRN],
        [fill < n * m ? 'turn a word into nothing = its length' : '', SLATE], ['', INK],
        [fill >= n * m ? `table: ${ED.cells} cells computed once` : '', BLUE], [fill >= n * m ? `plain recursion: ${ED.calls} calls` : '', RED],
      ]} />
    </group>
  );
}
export const EditMovie = () => mv(0.6 + 25 * 0.2 + 0.4 + 6 * 0.4 + 1.2, 'Fill the table once; every cell reuses three neighbours instead of recomputing', <EditScene />);

/* ============ 15. Viterbi ============ */
const VX = (c: number) => -0.1 + c * 0.98, VY = (s: number) => 0.85 - s * 0.9;
function ViterbiScene() {
  const t = useSceneTime(), cols = cnt(t, 0.5, 0.9, VT.T), bt = cnt(t, 0.5 + VT.T * 0.9 + 0.5, 0.35, VT.T);
  const path = (c: number) => bt > 0 && VT.path[c] !== undefined && VT.T - 1 - c < bt;
  return (
    <group>
      {VT.words.map((w, c) => <Label key={c} position={[VX(c), 1.75, 0]} size={0.14} color={c < cols ? INK : '#94a3b8'}>{w}</Label>)}
      {VT.tags.map((g, s) => <Label key={g} position={[-0.8, VY(s), 0]} size={0.14} color={BLUE}>{g}</Label>)}
      {Array.from({ length: VT.T }, (_, c) => (c < cols ? VT.tags.map((_g, s) => {
        const b = VT.back[c][s], onP = path(c) && VT.path[c] === s;
        return (
          <group key={`${c}${s}`}>
            {c > 0 && <Arrow from={[VX(c) - 0.4, VY(s), 0.02]} to={[VX(c - 1) + 0.4, VY(b), 0.02]} color={onP && path(c - 1) ? GRN : '#cbd5e1'} width={onP ? 2.4 : 1} head={0.06} />}
            <Cell x={VX(c)} y={VY(s)} w={0.78} h={0.5} z={0.05} text={sci(VT.best[c][s])} size={0.1} color={onP ? GRN : INK} fill={onP ? '#bbf7d0' : PALE} />
          </group>
        );
      }) : null))}
      <Readout p={[-4.9, 1.9, 0]} lines={[
        ['D determiner', INK], ['N noun, V verb', INK], ['', INK], ['cell = best probability of', SLATE], ['a tagging ending here;', SLATE], ['arrow = best previous tag', SLATE], ['', INK],
        [`${VT.S} tags, ${VT.T} words`, BLUE], [`all paths: ${VT.S}^${VT.T} = ${VT.paths}`, RED], [`Viterbi products: ${VT.ops}`, GRN],
        [bt >= VT.T ? `best tags: ${VT.path.map((i) => VT.tags[i]).join(' ')}` : '', GRN],
      ]} />
    </group>
  );
}
export const ViterbiMovie = () => mv(0.5 + VT.T * 0.9 + 0.5 + VT.T * 0.35 + 1.2, 'Viterbi: keep only the best way to reach each tag, then follow the arrows back', <ViterbiScene />);

/* ============ 16. approximate nearest neighbour ============ */
const AB = { x0: -0.2, y0: -2.15, w: 5.0, h: 4.35, xr: [-0.3, 10.3] as [number, number], yr: [-0.2, 10.4] as [number, number] };
const ap = (p: [number, number], z = 0.02): Vec3 => [AB.x0 + ((p[0] - AB.xr[0]) / (AB.xr[1] - AB.xr[0])) * AB.w, AB.y0 + ((p[1] - AB.yr[0]) / (AB.yr[1] - AB.yr[0])) * AB.h, z];
const CCOL = ['#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#0d9488', '#dc2626', '#db2777', '#65a30d'];
function AnnScene({ kind }: { kind: AnnKind }) {
  const t = useSceneTime(), r = ANN_Q.res[kind], shown = Math.floor(seg(t, 0.5, 5.0) * r.computed.length), set = new Set(r.computed.slice(0, shown));
  const q = ANN_Q.q, ok = r.found === ANN_Q.truth, done = shown >= r.computed.length, lay = kind === 'layers';
  const pathPts = r.path.slice(0, Math.floor(seg(t, 0.5, 5.0) * r.path.length) + 1);
  return (
    <group>
      <mesh position={[AB.x0 + AB.w / 2, AB.y0 + AB.h / 2, -0.02]}><planeGeometry args={[AB.w, AB.h]} /><meshBasicMaterial color="#f8fafc" /></mesh>
      {PTS.map((p, i) => {
        const on = set.has(i), cell = kind === 'ivf1' || kind === 'ivf2' ? CCOL[IVF.cell[i]] : '#94a3b8', inCell = r.cells.includes(IVF.cell[i]);
        return <Ball key={i} p={ap(p, on ? 0.06 : 0.03)} c={on ? ORG : kind.startsWith('ivf') && !inCell ? '#cbd5e1' : cell} r={on ? 0.075 : 0.05} />;
      })}
      {kind.startsWith('ivf') && IVF.cen.map((c, i) => <mesh key={i} position={ap(c, 0.08)} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.16, 0.16, 0.05]} /><meshStandardMaterial color={r.cells.includes(i) ? INK : '#64748b'} /></mesh>)}
      {lay && LAYERS[0].map((i) => <Ball key={`l${i}`} p={ap(PTS[i], 0.09)} c={VIO} r={0.1} />)}
      {lay && pathPts.slice(1).map((id, i) => <Seg key={i} a={ap(PTS[pathPts[i]], 0.07)} b={ap(PTS[id], 0.07)} c={VIO} w={1.6} />)}
      <mesh position={ap(PTS[ANN_Q.truth], 0.07)}><ringGeometry args={[0.13, 0.17, 24]} /><meshBasicMaterial color={GRN} /></mesh>
      {done && <mesh position={ap(PTS[r.found], 0.07)}><ringGeometry args={[0.2, 0.24, 24]} /><meshBasicMaterial color={ok ? BLUE : RED} /></mesh>}
      <mesh position={ap(q, 0.12)} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.24, 0.24, 0.05]} /><meshStandardMaterial color={RED} /></mesh>
      <Label position={[ap(q)[0] + 0.2, ap(q)[1] + 0.2, 0.15]} size={0.115} color={RED} anchorX="left">query</Label>
      <Readout p={[-4.9, 2.0, 0]} lines={[
        [`${ANN_NAME[kind]}`, INK], [`240 stored vectors, 1 query`, SLATE], ['', INK],
        [`distances computed: ${Math.min(shown, r.computed.length) + (done ? r.extra : 0)}`, ORG], [done ? (ok ? 'found the true nearest (green ring)' : 'missed the true nearest') : 'searching…', done ? (ok ? GRN : RED) : ORG], ['', INK],
        ['over 41 different queries:', SLATE], [`avg ${ANN_STATS[kind].avg.toFixed(0)} distances`, ORG], [`right ${(ANN_STATS[kind].recall * 100).toFixed(0)}% of the time`, ANN_STATS[kind].recall > 0.99 ? GRN : RED],
      ]} />
    </group>
  );
}
export function AnnMovie() {
  return <CycleMovie<AnnKind> keys={ANN_KINDS} camera={CAM} label="Method" dur={() => 7} cap={() => 'Approximate search skips most of the vectors and accepts a small chance of missing the best one'}
    name={(v) => ANN_NAME[v]} render={(k) => <AnnScene kind={k} />} />;
}

/* ============ 17. attention: n x n ============ */
function AttnScene({ n, mode }: { n: number; mode: AttnMode }) {
  const t = useSceneTime(), cells = attnCells(n, mode), shown = Math.floor(seg(t, 0.4, 3.0) * cells.length), s = Math.min(0.42, 3.6 / n);
  const set = new Set(cells.slice(0, shown).map(([r, c]) => r * n + c));
  const N = 1000, big = mode === 'full' ? N * N : mode === 'causal' ? (N * (N + 1)) / 2 : ATTN_WIN * N - (ATTN_WIN * (ATTN_WIN - 1)) / 2;
  return (
    <group>
      <Label position={[2.4, -2.1, 0]} size={0.12} color={SLATE}>row = token asking, column = token looked at</Label>
      {Array.from({ length: n * n }, (_, i) => {
        const r = Math.floor(i / n), c = i % n, on = set.has(i);
        return <mesh key={i} position={[2.4 + (c - (n - 1) / 2) * s, -0.15 - (r - (n - 1) / 2) * s, 0]}><planeGeometry args={[s * 0.88, s * 0.88]} /><meshBasicMaterial color={on ? (r === c ? VIO : '#a78bfa') : '#e2e8f0'} /></mesh>;
      })}
      <Readout p={[-4.9, 1.9, 0]} lines={[
        [`${n} tokens`, INK], [`pairs scored: ${Math.min(shown, cells.length)} of ${n * n}`, VIO], [mode === 'full' ? `full: n × n = ${n * n}` : mode === 'causal' ? `causal: n(n+1)/2 = ${cells.length}` : `window of ${ATTN_WIN}: ${cells.length}`, ORG], ['', INK],
        ['double the text:', SLATE], [mode === 'window' ? 'about double the work' : 'about four times the work', mode === 'window' ? GRN : RED], ['', INK],
        [`at 1,000 tokens: ${big.toLocaleString('en-US')} pairs`, BLUE], [mode === 'window' ? 'grows in step with n' : 'grows like n²', mode === 'window' ? GRN : RED],
      ]} />
    </group>
  );
}
const ATTN_SEQ: [number, AttnMode][] = [[8, 'full'], [8, 'causal'], [8, 'window'], [16, 'full']];
export function AttnMovie() {
  const [n, setN] = useState<number>(8); const [m, setM] = useState<AttnMode>('full');
  const onEnd = () => {
    const i = ATTN_SEQ.findIndex(([a, c]) => a === n && c === m);
    if (i >= 0 && i < ATTN_SEQ.length - 1) setTimeout(() => { setN((cn) => (cn === n ? ATTN_SEQ[i + 1][0] : cn)); setM((cm) => (cm === m ? ATTN_SEQ[i + 1][1] : cm)); }, 1800);
  };
  return (
    <Movie3D key={`${n}${m}`} duration={4.4} once camera={CAM} onEnd={onEnd} caption={() => 'Attention scores every pair: the grid is the cost, and skipping cells is how long context gets cheaper'}
      controls={<>
        <Pills label="Tokens" opts={ATTN_NS} value={n as (typeof ATTN_NS)[number]} set={setN} name={(v) => `${v} tokens`} />
        <Pills label="Which pairs" opts={['full', 'causal', 'window'] as const} value={m} set={setM} name={(v) => (v === 'full' ? 'all pairs' : v === 'causal' ? 'only earlier tokens' : `window of ${ATTN_WIN}`)} />
      </>}>
      <AttnScene n={n} mode={m} />
    </Movie3D>
  );
}

void [ease, lerp, hashOf, Rect, TEAL, GREY, f1, wrap, CENTRES, mv];
