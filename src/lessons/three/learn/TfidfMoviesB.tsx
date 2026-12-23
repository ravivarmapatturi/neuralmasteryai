/** TF-IDF search story, part 2: smoothed idf, tf-idf vectors, cosine similarity by hand, ranking the six documents. */
import { Arr, COL, blueHeat, Dot, HBars, Label, Node, Seg, Story, Tbl, Txt, useRow, type Sc } from './TfidfKit';
import {
  COS, COS_S, DOCS, H1 as HH1, H6, IDF, IDFS, IDF_UNSEEN, IDF_WORDS, N, NAME, NRM, NZ, Q, QN, QUERY, RANK, RANK_S, VOCAB, W, df, f2, f3, idf, idfs, vi,
} from './tfidfStoryData';

/* ================= 5. smoothed idf ================= */
const sm = (w: string) => `ln(${N + 1}/${df(w) + 1}) + 1 = ${f3(idfs(w))}`;
const r5h = () => ['smooth: ln((N+1)/(df+1)) + 1', `red: ${sm('red')}`, `sweet: ${sm('sweet')}`, `the: ${sm('the')}`, `unseen word, df = 0:`, `plain ln(${N}/0) cannot be computed`, `smooth: ln(${N + 1}/1) + 1 = ${f3(IDF_UNSEEN)}`];
function H5() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>add one to both counts, then add one to the whole thing</Txt>
      <Tbl x={-4.6} top={1.3} cw={[1.0, 1.1, 1.3, 1.3]} ch={0.36} size={0.13} head={['word', 'df', 'plain', 'smooth']}
        rows={['red', 'sweet', 'the'].map((w) => [w, df(w), f3(idf(w)), f3(idfs(w))])} show={(i) => on(1 + i)} fill={(_, j) => (j === 3 ? '#dbeafe' : j === 2 ? '#fef3c7' : '#f8fafc')} />
      {on(4) && <Txt x={-4.85} y={-0.3} color={COL.red}>a word nobody indexed has no plain idf</Txt>}
      {on(6) && <Txt x={-4.85} y={-0.65} color={COL.blu}>{`smooth gives it ${f3(IDF_UNSEEN)}`}</Txt>}
    </group>
  );
}
const r5p = () => ['plain against smooth', ...IDF_WORDS.slice(2).map((w) => `${w}: ${f3(idf(w))} vs ${f3(idfs(w))}`), 'the smooth floor is 1, never 0'];
function P5() {
  const { on } = useRow();
  const ws = IDF_WORDS.slice(0, 5);
  const items = ws.flatMap((w) => [{ label: `${w} plain`, v: idf(w), text: f3(idf(w)), color: COL.org }, { label: `${w} smooth`, v: idfs(w), text: f3(idfs(w)), color: COL.blu }]);
  return <HBars x={-4.85} top={1.6} w={6.2} items={items} max={2.6} bh={0.22} gap={0.08} size={0.1} labW={1.2} show={(i) => (on(Math.min(1 + Math.floor(i / 2), 4)) ? 1 : 0)} />;
}
const r5g = () => ['rank with plain idf', `  ${RANK.map((r) => r.d).join(' ')}`, 'rank with smooth idf', `  ${RANK_S.map((r) => r.d).join(' ')}`, `doc 1 cosine: ${f3(COS[0])} → ${f3(COS_S[0])}`, 'scores shift; order may too'];
function G5() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>same query, same documents, two idf recipes</Txt>
      <Tbl x={-4.6} top={1.3} cw={[1.1, 1.3, 1.3]} ch={0.34} size={0.12} head={['doc', 'plain', 'smooth']} rows={DOCS.map((_, i) => [`doc ${i + 1}`, f3(COS[i]), f3(COS_S[i])])} show={() => on(4)} fill={(_, j) => (j === 2 ? '#dbeafe' : j === 1 ? '#fef3c7' : '#f8fafc')} />
    </group>
  );
}
export function SmoothIdfMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Smoothing three words', title: 'smoothed idf', tone: 'blue', rows: r5h(), Draw: H5 },
    { key: 'pic', name: '2 side by side', cap: '2 · Plain against smooth', title: 'two recipes', tone: 'amber', rows: r5p(), Draw: P5 },
    { key: 'gen', name: '3 the ranking', cap: '3 · Does the ranking change?', title: 'cosines', tone: 'violet', rows: r5g(), Draw: G5 },
  ];
  return <Story scenes={S} />;
}

/* ================= 6. tf-idf vectors ================= */
const D1 = NZ(0);
const r6h = () => [`doc 1: ${DOCS[0].join(' ')}`, ...D1.map((o) => `${o.w}: ${o.c} × ${f3(o.idf)} = ${f3(o.wt)}`), `the other ${VOCAB.length - D1.length} words: 0`];
function H6c() {
  const { on } = useRow();
  const items = D1.map((o, i) => ({ label: o.w, v: o.wt, text: f3(o.wt), color: [COL.slate, COL.org, COL.blu, COL.teal, COL.vio][i] }));
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>weight = count × idf, one number per word of the document</Txt>
      <HBars x={-4.85} top={1.25} w={6.2} items={items} max={2} bh={0.3} gap={0.2} size={0.13} labW={0.8} show={(i) => (on(1 + i) ? 1 : 0)} />
    </group>
  );
}
const COLS = ['the', 'is', 'red', 'apple', 'green', 'sweet', 'car', 'tree'];
const r6p = () => ['every document gets a row', `${DOCS.length} rows, ${VOCAB.length} columns (${COLS.length} shown)`, 'most cells are 0', 'a rare word: big cell', '"the": always 0'];
function P6() {
  const { on } = useRow();
  const mx = Math.max(...W.flat());
  const rest = (d: number) => VOCAB.filter((w, j) => !COLS.includes(w) && W[d][j] > 0).length;
  const rows = W.map((r, d) => [...COLS.map((w) => f2(r[vi(w)], 2)), `${rest(d)} more`]);
  return (
    <group>
      <Tbl x={-4.6} top={1.45} cw={[0.55, 0.55, 0.55, 0.6, 0.6, 0.6, 0.55, 0.55, 0.8]} ch={0.34} size={0.11} head={[...COLS, 'others']} headSize={0.1} side={DOCS.map((_, i) => `doc ${i + 1}`)}
        rows={rows} fill={(i, j) => (j < COLS.length ? blueHeat(W[i][vi(COLS[j])] / mx) : '#f1f5f9')} color={(i, j) => (j < COLS.length && !W[i][vi(COLS[j])] ? '#cbd5e1' : undefined)} show={() => on(1)} />
      {on(4) && <Txt x={-4.85} y={-0.85} size={0.115} color={COL.slate}>the "the" column is all 0: it is in every document, so it weighs nothing</Txt>}
    </group>
  );
}
const r6g = () => ['the query is a tiny document', 'each query word, once', `red: 1 × ${f3(idf('red'))}`, `apple: 1 × ${f3(idf('apple'))}`, `other ${VOCAB.length - 2} words: 0`, `|q| = √(${f3(idf('red') ** 2)} + ${f3(idf('apple') ** 2)}) = ${f3(QN)}`];
function G6() {
  const { on } = useRow();
  const items = VOCAB.map((w, j) => ({ w, j })).filter((o) => QUERY.includes(o.w)).map((o, i) => ({ label: `q: ${o.w}`, v: Q[o.j], text: f3(Q[o.j]), color: [COL.org, COL.blu][i] }));
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>the query as a vector, built the same way</Txt>
      <HBars x={-4.85} top={1.25} w={6.2} items={items} max={2} bh={0.3} gap={0.2} size={0.13} labW={1.0} show={(i) => (on(2 + i) ? 1 : 0)} />
      {on(5) && <Txt x={-4.85} y={-0.2} color={COL.blu}>{`its length is ${f3(QN)}`}</Txt>}
    </group>
  );
}
export function VectorMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 one document', cap: '1 · Weigh document 1', title: 'tf-idf of doc 1', tone: 'blue', rows: r6h(), Draw: H6c },
    { key: 'pic', name: '2 the matrix', cap: '2 · All six rows', title: 'tf-idf matrix', tone: 'teal', rows: r6p(), Draw: P6 },
    { key: 'gen', name: '3 the query', cap: '3 · The query as a vector', title: 'query vector', tone: 'violet', rows: r6g(), Draw: G6 },
  ];
  return <Story scenes={S} />;
}

/* ================= 7. cosine similarity ================= */
const hp = HH1.parts, sq = (x: number) => x * x;
const nzs = NZ(0).map((o) => sq(o.wt));
const r7h = () => ['shared words: red, apple', `dot = ${f3(hp[0].q)}×${f3(hp[0].d)} + ${f3(hp[1].q)}×${f3(hp[1].d)}`, `    = ${f3(hp[0].q * hp[0].d)} + ${f3(hp[1].q * hp[1].d)} = ${f3(HH1.dot)}`, `|q| = ${f3(QN)}`, `|d1|² = ${nzs.map((v) => f3(v)).join(' + ')}`, `|d1| = ${f3(HH1.dn)}`, `cos = ${f3(HH1.dot)} / (${f3(QN)} × ${f3(HH1.dn)}) = ${f3(HH1.cos)}`];
function H7() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>cosine = dot product ÷ (length of query × length of document)</Txt>
      <Tbl x={-4.6} top={1.2} cw={[1.0, 1.2, 1.2, 1.3]} ch={0.36} size={0.13} head={['word', 'query', 'doc 1', 'product']}
        rows={hp.map((p) => [p.w, f3(p.q), f3(p.d), f3(p.q * p.d)])} show={(i) => on(1 + i)} fill={(_, j) => (j === 3 ? '#dbeafe' : '#f8fafc')} />
      {on(3) && <Txt x={-4.6} y={0.1} size={0.13} color={COL.blu}>{`sum of products = ${f3(HH1.dot)}`}</Txt>}
      {on(5) && <Txt x={-4.6} y={-0.35} size={0.13} color={COL.slate}>{`doc 1 is long: "is" and "sweet" add to its length (${f3(HH1.dn)})`}</Txt>}
      {on(6) && <Txt x={-4.6} y={-0.8} size={0.16} color={COL.blu}>{`cosine = ${f3(HH1.cos)}`}</Txt>}
    </group>
  );
}
const ORG: [number, number] = [-4.4, -1.55], UN = 1.55;
const pt = (r: number, a: number): [number, number] => [ORG[0] + r * UN, ORG[1] + a * UN];
const REDAP = (d: number) => [W[d][vi('red')], W[d][vi('apple')]];
const r7p = () => ['picture: red and apple axes only', `query q: (${f3(Q[vi('red')])}, ${f3(Q[vi('apple')])})`, `doc 1: same point, cosine < 1`, `doc 3: only red`, `doc 6: only apple`];
function P7() {
  const { on } = useRow();
  const arrows = [{ n: 'q', v: [Q[vi('red')], Q[vi('apple')]], c: COL.org, i: 1 }, { n: 'doc 1', v: REDAP(0), c: COL.blu, i: 2 }, { n: 'doc 3', v: REDAP(2), c: COL.grn, i: 3 }, { n: 'doc 6', v: REDAP(5), c: COL.red, i: 4 }];
  return (
    <group>
      <Arr a={ORG} b={pt(1.5, 0)} color={COL.slate} width={1.5} /><Arr a={ORG} b={pt(0, 2.15)} color={COL.slate} width={1.5} />
      <Label position={[ORG[0] + 0.9, ORG[1] - 0.2, 0.1]} size={0.11} color={COL.slate} anchorX="left">red weight</Label>
      <Label position={[ORG[0] + 1.1, pt(0, 2.15)[1] - 0.05, 0.1]} size={0.11} color={COL.slate} anchorX="left">apple weight</Label>
      {arrows.map((a) => on(a.i) && (
        <group key={a.n}>
          <Arr a={ORG} b={pt(a.v[0], a.v[1])} color={a.c} width={a.n === 'q' ? 3 : 2} />
          <Label position={[pt(a.v[0], a.v[1])[0] + 0.12, pt(a.v[0], a.v[1])[1] + (a.n === 'doc 1' ? -0.12 : 0.1), 0.1]} size={0.11} color={a.c} anchorX="left">{a.n}</Label>
        </group>
      ))}
      {on(2) && <Txt x={-4.85} y={-2.05} size={0.1} color={COL.slate}>doc 1 sits on q in this view; its other words tilt the full arrow away</Txt>}
    </group>
  );
}
const r7g = () => ['cos = dot / (|q| × |d|)', 'cos = 1: same direction', 'cos = 0: no shared word', `doc 5 (green bus): 0`, 'tf-idf weights are ≥ 0, so cos ≥ 0'];
function G7() {
  const { on } = useRow();
  const items = [{ label: 'identical mix', v: 1, text: '1', color: COL.grn }, { label: 'doc 1', v: COS[0], text: f3(COS[0]), color: COL.blu }, { label: 'doc 5', v: 0, text: '0', color: COL.slate }];
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>cosine measures the mix of words, not the amount</Txt>
      <HBars x={-4.85} top={1.25} w={6.2} items={items} max={1} bh={0.3} gap={0.22} size={0.13} labW={1.3} show={(i) => (on(1 + i) ? 1 : 0)} />
    </group>
  );
}
export function CosineMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Cosine of query and doc 1', title: 'cosine by hand', tone: 'blue', rows: r7h(), Draw: H7 },
    { key: 'pic', name: '2 arrows', cap: '2 · Query and documents as arrows', title: 'direction', tone: 'teal', rows: r7p(), Draw: P7 },
    { key: 'gen', name: '3 the scale', cap: '3 · What the number means', title: 'scale 0 to 1', tone: 'violet', rows: r7g(), Draw: G7 },
  ];
  return <Story scenes={S} />;
}
void Dot; void Seg; void Node; void NRM; void IDF; void IDFS; void NAME;

/* ================= 8. ranking ================= */
const r8h = () => ['doc 6: apple ×5, nothing else', `red: ${f3(H6.parts[0].q)} × ${f3(H6.parts[0].d)} = 0`, `apple: ${f3(H6.parts[1].q)} × ${f3(H6.parts[1].d)} = ${f3(H6.parts[1].q * H6.parts[1].d)}`, `dot = ${f3(H6.dot)}`, `|d6| = ${f3(H6.dn)}  (one word)`, `cos = ${f3(H6.dot)} / (${f3(QN)} × ${f3(H6.dn)})`, `    = ${f3(H6.cos)}`];
function H8() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>{`doc 6: "${DOCS[5].join(' ')}"`}</Txt>
      <Tbl x={-4.6} top={1.2} cw={[1.0, 1.2, 1.2, 1.3]} ch={0.36} size={0.13} head={['word', 'query', 'doc 6', 'product']}
        rows={H6.parts.map((p) => [p.w, f3(p.q), f3(p.d), f3(p.q * p.d)])} show={(i) => on(1 + i)} fill={(_, j) => (j === 3 ? '#dbeafe' : '#f8fafc')} />
      {on(6) && <Txt x={-4.6} y={0.1} size={0.16} color={COL.blu}>{`cosine = ${f3(H6.cos)}`}</Txt>}
    </group>
  );
}
const COLR = [COL.red, COL.blu, COL.grn, COL.org, COL.vio, COL.slate];
const r8p = () => ['score all six, sort', ...RANK.slice(0, 5).map((r, i) => `${i + 1}. doc ${r.d}: ${f3(r.c)}`)];
function P8() {
  const { on } = useRow();
  const items = RANK.map((r, i) => ({ label: `doc ${r.d} ${NAME[r.d - 1]}`, v: r.c, text: f3(r.c), color: COLR[i] }));
  return <HBars x={-4.85} top={1.5} w={6.4} items={items} max={0.6} bh={0.3} gap={0.15} size={0.11} labW={2.0} show={(i) => (on(Math.min(i + 1, 5)) ? 1 : 0)} />;
}
const r8g = () => ['look up the lists: 5 candidates', 'score each with cosine', 'sort high to low', 'return the top k', `winner doc ${RANK[0].d} is keyword spam`];
function G8() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>the whole search, in four moves</Txt>
      {['index lookup', 'cosine', 'sort', 'top k'].map((s, i) => on(i) && (
        <group key={s}>
          <Node x={-4.1 + i * 1.5} y={0.7} w={1.25} h={0.5} label={s} size={0.12} color={[COL.teal, COL.blu, COL.org, COL.grn][i]} fill="#ffffff" />
          {i < 3 && <Arr a={[-3.45 + i * 1.5, 0.7]} b={[-3.0 + i * 1.5, 0.7]} color={COL.slate} />}
        </group>
      ))}
      {on(4) && <Txt x={-4.85} y={-0.2} color={COL.red}>the top result says "apple" five times and nothing else: a limit, see later</Txt>}
    </group>
  );
}
export function RankMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 doc 6', cap: '1 · Score one more document', title: 'cosine of doc 6', tone: 'blue', rows: r8h(), Draw: H8 },
    { key: 'pic', name: '2 the ranking', cap: '2 · All six scored', title: 'the ranking', tone: 'teal', rows: r8p(), Draw: P8 },
    { key: 'gen', name: '3 the pipeline', cap: '3 · Query to results', title: 'search pipeline', tone: 'violet', rows: r8g(), Draw: G8 },
  ];
  return <Story scenes={S} />;
}
