/**
 * RAG story movies, part 1: the question and the pages, chunking, vector search, keyword search.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: ragData.ts, rows: ragRows.ts.
 */
import { BM, BM_ORDER, BM_RANK, C2N, CH, COS, DENSE_ORDER, DENSE_RANK, DOC_WORDS, DOT, D1_N, D1_WORDS, FIX, HEAD, IDF, OVL, QN, QT, Q_VEC, SPAN_AT, SPAN_N, SPAN_SHARE, STRATS, TERM, ci, d3, pc, wc } from './ragData';
import { r1g, r1h, r2g, r2h, r3g, r3h, r4g, r4h } from './ragRows';
import { Arr, CCOL, COL, CTINT, Cap, CapL, Cell, FILLS, Hbar, Label, Node, R, Seg, Story, Tab, VB, useRow, type SceneDef } from './RagKit';

/* ================= 1. the question and the pages ================= */
function CorpusPic() {
  const s = useRow(), u = 3.7 / D1_N, x0 = -4.55;
  const pages = [
    { name: 'Rental terms', y: 1.15, segs: CH.slice(0, 3) }, { name: 'Battery guide', y: 0.5, segs: CH.slice(3, 5) }, { name: 'Old rental terms (replaced)', y: -0.15, segs: CH.slice(5, 6) },
  ];
  return (
    <group>
      {pages.map((p, i) => {
        let x = x0;
        return s(0) && (
          <group key={p.name}>
            <CapL x={x0} y={p.y + 0.27} color={COL.slate}>{`${p.name} · ${DOC_WORDS[i]} words`}</CapL>
            {p.segs.map((c) => { const w = wc(c.text) * u, cx = x; x += w + 0.03; return <R key={c.id} x={cx} y={p.y - 0.14} w={w} h={0.28} color={CTINT[CH.indexOf(c)]} z={0.05} />; })}
          </group>
        );
      })}
      {s(2) && <R x={x0 + SPAN_AT * u + 0.06} y={1.01} w={SPAN_N * u} h={0.28} color={COL.org} z={0.08} />}
      {s(2) && <Cap x={x0 + (SPAN_AT + SPAN_N / 2) * u + 0.06} y={1.62} color={COL.org}>the answer</Cap>}
      {s(3) && <Cap x={-1.6} y={0.5} color={COL.org} size={0.13}>{pc(SPAN_SHARE, 1)}</Cap>}
      {s(1) && <Node x={-2.9} y={-0.95} w={3.2} h={0.36} label="How many hours do I have to ask..." size={0.1} color={COL.blu} />}
      {s(5) && <Cap x={-2.9} y={-1.5} color={COL.red}>{`at ${ci(1e6)} pages: ${ci(1e9)} tokens`}</Cap>}
    </group>
  );
}
function PipePic() {
  const s = useRow();
  const row = (y: number, labels: string[], at: number, color: string, tag: string) => (
    <group>
      {s(at) && <CapL x={-4.75} y={y + 0.4} color={color}>{tag}</CapL>}
      {labels.map((l, i) => s(at) && (
        <group key={l}>
          <Node x={-4.15 + i * 1.5} y={y} w={1.15} h={0.4} label={l} size={0.105} color={color} />
          {i > 0 && <Arr a={[-4.15 + (i - 1) * 1.5 + 0.6, y]} b={[-4.15 + i * 1.5 - 0.6, y]} />}
        </group>
      ))}
    </group>
  );
  return (
    <group>
      {row(1.25, ['split', 'embed', 'store'], 0, COL.teal, 'offline, once')}
      {row(0.2, ['search', 'fuse', 'rerank'], 1, COL.blu, 'each question')}
      {row(-0.85, ['pack', 'prompt', 'check'], 2, COL.org, 'each question')}
      {s(3) && <Cap x={-2.4} y={-1.55} color={COL.red}>a miss at search stays a miss</Cap>}
    </group>
  );
}
export const corpusDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Three short pages and one question', name: '1 the pages', title: 'what the answer needs', tone: 'amber', note: 'the three made-up pages, one word = one token; orange is the sentence that answers', rows: r1h, Pic: CorpusPic },
  { k: 'gen', cap: '2 · The general view: the stages of a RAG system', name: '2 the stages', title: 'index once, answer many times', tone: 'violet', note: 'the stages this lesson works by hand, in the order they run', rows: r1g, Pic: PipePic },
];
export const pipeDefs = (rows: string[]): SceneDef[] => [{ k: 'pipe', cap: 'The pipeline you walked, stage by stage', name: 'the run', title: 'one question, every stage', tone: 'green', note: 'every number on the card was worked in the steps before', rows, Pic: PipePic }];

/* ================= 2. chunking ================= */
function ChunkPic() {
  const s = useRow(), W = 4.1, u = W / D1_N, x0 = -4.7, h = 0.26;
  const strip = (y: number, label: string, at: number, parts: { from: number; to: number }[], lanes = false) => (
    <group>
      {s(at) && <CapL x={x0} y={y + 0.3} color={COL.slate}>{label}</CapL>}
      {parts.map((p, i) => s(at) && <Cell key={i} x={x0 + ((p.from + p.to) / 2) * u} y={lanes && i === 1 ? y - 0.28 : y} w={(p.to - p.from) * u} h={h} fill={CTINT[i % 6 === 1 ? 1 : i % 3 === 0 ? 0 : 3]} text={`${p.to - p.from}`} size={0.1} />)}
    </group>
  );
  const bounds = (n: number, size: number, step: number) => Array.from({ length: n }, (_, i) => ({ from: i * step, to: Math.min(i * step + size, D1_N) }));
  return (
    <group>
      {s(0) && [0, D1_WORDS[0], D1_WORDS[0] + D1_WORDS[1]].map((a, i) => <Cell key={i} x={x0 + (a + D1_WORDS[i] / 2) * u} y={1.52} w={D1_WORDS[i] * u} h={0.2} fill={['#fef3c7', '#dcfce7', '#fce7f3'][i]} text={['Rentals', 'Refunds', 'Damage'][i]} size={0.095} />)}
      {strip(0.95, `fixed ${FIX}`, 2, bounds(3, FIX, FIX))}
      {strip(0.15, `overlap ${OVL}`, 5, bounds(3, FIX, FIX - OVL), true)}
      {strip(-0.7, 'by heading', 7, [{ from: 0, to: D1_WORDS[0] }, { from: D1_WORDS[0], to: D1_WORDS[0] + D1_WORDS[1] }, { from: D1_WORDS[0] + D1_WORDS[1], to: D1_N }])}
      {s(1) && <R x={x0 + SPAN_AT * u} y={-1.0} w={SPAN_N * u} h={2.4} color={COL.org} opacity={0.28} z={0.04} />}
      {s(1) && <Cap x={x0 + (SPAN_AT + SPAN_N / 2) * u} y={-1.2} color={COL.org}>the answer sentence</Cap>}
      {s(3) && <Seg a={[x0 + FIX * u, 1.25]} b={[x0 + FIX * u, 0.7]} color={COL.red} width={3} z={0.15} />}
      {s(3) && <Cap x={x0 + FIX * u + 0.5} y={1.32} color={COL.red}>cut</Cap>}
      {s(4) && <Cap x={-2.7} y={0.62} color={COL.red}>no chunk holds it whole</Cap>}
      {s(6) && <Cap x={-2.7} y={-0.5} color={COL.grn}>chunk 2 holds it</Cap>}
    </group>
  );
}
function ChunkGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Tab x={-4.7} top={1.5} cols={['chunks', 'stored', 'whole sentence']} lw={1.7} cw={0.85} ch={0.42} size={0.105}
        rows={STRATS.map((t) => ({ label: t.name, cells: [{ t: String(t.n) }, { t: String(t.stored), fill: t.stored > D1_N ? FILLS.amb : undefined }, { t: t.intact ? 'yes' : 'no', fill: t.intact ? FILLS.ok : FILLS.bad }] }))} show={(i) => s(i)} />}
      {s(3) && <Node x={-3.5} y={-0.55} w={2.4} h={0.36} label={HEAD(CH[1], 0)} size={0.1} color={COL.blu} />}
      {s(3) && <Cap x={-1.0} y={-0.55} color={COL.slate} size={0.095}>+ chunk text</Cap>}
      {s(5) && <Cap x={-2.7} y={-1.4} color={COL.vio}>small: precise · big: more context</Cap>}
    </group>
  );
}
export const chunkDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Cutting the 79-word page three ways', name: '1 three cuts', title: 'where the chunks end', tone: 'amber', note: 'numbers inside the boxes are words; orange marks the sentence that answers the question', rows: r2h, Pic: ChunkPic },
  { k: 'gen', cap: '2 · The general view: what each way of cutting costs', name: '2 the trade', title: 'cut, repeat or follow headings', tone: 'violet', note: 'stored = words kept in the index for page 1', rows: r2g, Pic: ChunkGenPic },
];

/* ================= 3. vector search ================= */
function VecPic() {
  const s = useRow(), c2 = CH[1].vec;
  return (
    <group>
      {s(0) && ['refund', 'time', 'hardware'].map((a, i) => (
        <group key={a}>
          <VB x={-4.2 + i * 0.95 - 0.17} y0={-1.1} w={0.3} h={Q_VEC[i] * 1.8} color={COL.blu} text={String(Q_VEC[i])} />
          <VB x={-4.2 + i * 0.95 + 0.17} y0={-1.1} w={0.3} h={c2[i] * 1.8} color={COL.org} text={String(c2[i])} />
          <Cap x={-4.2 + i * 0.95} y={-1.3} size={0.1}>{a}</Cap>
        </group>
      ))}
      {s(0) && <CapL x={-1.9} y={1.4} color={COL.blu}>question</CapL>}
      {s(0) && <CapL x={-1.9} y={1.15} color={COL.org}>chunk 2</CapL>}
      {s(1) && <CapL x={-1.9} y={0.6} color={COL.ink}>{`dot  ${d3(DOT(Q_VEC, c2))}`}</CapL>}
      {s(3) && <CapL x={-1.9} y={0.3} color={COL.ink}>{`lengths  ${d3(QN)}, ${d3(C2N)}`}</CapL>}
      {s(4) && <CapL x={-1.9} y={-0.1} color={COL.org} size={0.14}>{`cosine  ${d3(COS[1])}`}</CapL>}
    </group>
  );
}
function VecGenPic() {
  const s = useRow(), y = (r: number) => 1.3 - r * 0.4;
  return (
    <group>
      {DENSE_ORDER.map((c, r) => s(0) && <Hbar key={c} x0={-3.9} y={y(r)} len={COS[c] * 2.9} h={0.24} color={CCOL[c]} text={d3(COS[c])} label={`c${c + 1}`} lx={-4.0} />)}
      {s(1) && <Seg a={[-4.6, y(1) - 0.2]} b={[-0.6, y(1) - 0.2]} color={COL.red} width={2.5} dashed z={0.15} />}
    </group>
  );
}
export const vecDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One cosine: the question against chunk 2', name: '1 one cosine', title: 'how close is chunk 2', tone: 'amber', note: 'made-up meaning numbers on three axes: refund, time, hardware', rows: r3h, Pic: VecPic },
  { k: 'gen', cap: '2 · The general view: all six chunks, nearest first', name: '2 top-k', title: 'nearest first, cut at k', tone: 'violet', note: 'cosine of the question with each chunk; the dashed line is k = 2', rows: r3g, Pic: VecGenPic },
];

/* ================= 4. keyword search ================= */
const TC = [COL.blu, COL.org, COL.grn, COL.vio];
function KeyPic() {
  const s = useRow(), y = (i: number) => 1.1 - i * 0.36, k = 0.65;
  return (
    <group>
      {QT.map((t, i) => s(0) && <CapL key={t} x={-4.4 + i * 1.05} y={1.62} color={TC[i]}>{t}</CapL>)}
      {CH.map((c, i) => {
        let x = -3.7;
        const at = i === 1 ? 5 : 7;
        return s(at) && (
          <group key={c.id}>
            <Label position={[-3.85, y(i), 0.1]} size={0.12} color={COL.ink} anchorX="right">{c.id}</Label>
            {QT.map((_, t) => { const w = TERM[t][i] * k, cx = x; x += w; return w > 0 && (i !== 1 || s(t === 0 ? 5 : 6)) ? <R key={t} x={cx} y={y(i) - 0.11} w={w} h={0.22} color={TC[t]} z={0.06} /> : null; })}
            {(i !== 1 || s(6)) && <Label position={[-3.7 + BM[i] * k + 0.1, y(i), 0.1]} size={0.11} color={COL.ink} anchorX="left">{d3(BM[i])}</Label>}
          </group>
        );
      })}
      {s(2) && <CapL x={-4.7} y={-1.25} color={COL.slate} size={0.1}>{`rarity (idf): hours ${d3(IDF[0])}, ride ${d3(IDF[3])}`}</CapL>}
    </group>
  );
}
function KeyGenPic() {
  const s = useRow(), y = (r: number) => 1.15 - r * 0.42;
  return (
    <group>
      {s(0) && <Cap x={-1.7} y={1.62} color={COL.blu}>by words</Cap>}
      {s(1) && <Cap x={-3.7} y={1.62} color={COL.vio}>by meaning</Cap>}
      {s(1) && DENSE_ORDER.map((c, r) => <Node key={c} x={-3.7} y={y(r)} w={0.8} h={0.3} label={`c${c + 1}`} size={0.11} color={CCOL[c]} />)}
      {s(0) && BM_ORDER.map((c, r) => <Node key={c} x={-1.7} y={y(r)} w={0.8} h={0.3} label={`c${c + 1}`} size={0.11} color={CCOL[c]} />)}
      {s(2) && CH.map((_, c) => <Seg key={c} a={[-3.3, y(DENSE_RANK[c] - 1)]} b={[-2.1, y(BM_RANK[c] - 1)]} color={c === 1 ? COL.org : '#cbd5e1'} width={c === 1 ? 3.5 : 1.2} z={0.07} />)}
      {s(2) && <Cap x={-2.7} y={-1.55} color={COL.org} size={0.1}>c2: third by meaning, first by words</Cap>}
    </group>
  );
}
export const keyDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Scoring chunk 2 by its words', name: '1 word scores', title: 'BM25 by hand, one chunk', tone: 'amber', note: 'each colour is one question word; the bar is the sum of the four parts', rows: r4h, Pic: KeyPic },
  { k: 'gen', cap: '2 · The general view: two orders for the same six chunks', name: '2 two orders', title: 'meaning against words', tone: 'violet', note: 'a line joins the same chunk in both lists', rows: r4g, Pic: KeyGenPic },
];

export const CorpusMovie = () => <Story defs={corpusDefs} />;
export const ChunkMovie = () => <Story defs={chunkDefs} />;
export const VecMovie = () => <Story defs={vecDefs} />;
export const KeyMovie = () => <Story defs={keyDefs} />;
export const RunMovie = ({ rows }: { rows: string[] }) => <Story defs={pipeDefs(rows)} />;
