/** TF-IDF search story, part 3: length normalisation, stop words, the limits that lead to BM25, the recap board. */
import { Arr, COL, HBars, Label, Node, Rect, Seg, Story, Tbl, Txt, useRow, type Sc } from './TfidfKit';
import {
  COS, COS_NOSTOP, DF, DOCS, DOT, DOT_RANK, K1, LEN, LN, N, NAME, NO_THE_SAME, NRM, QN, QUERY, RANK, SAT, SHARE_RANK, THE_ROW, TOTAL_POSTINGS, INDEX, W, df, f2, f3, idf, cnt,
} from './tfidfStoryData';

const L4 = LN[1], rk = (a: { d: number }[]) => a.map((r) => r.d).join(' ');
const apW = (d: number) => W[d][DOCS[0].length ? 0 : 0];
void apW;

/* ================= 9. length normalisation ================= */
const r9h = () => [`doc 4: ${L4.len} words, red ×${cnt(3, 'red')}, apple ×${cnt(3, 'apple')}`, `dot = ${f3(idf('red'))}×${f3(idf('red'))} + ${f3(idf('apple'))}×${f3(2 * idf('apple'))}`, `    = ${f3(L4.dot)}`, `|d4| = ${f3(L4.nrm)}  (many rare words)`, `cos = ${f3(L4.dot)} / (${f3(QN)} × ${f3(L4.nrm)})`, `    = ${f3(L4.cos)}`, `dot alone: ranked ${DOT_RANK.findIndex((r) => r.d === 4) + 1}rd; cosine: ${RANK.findIndex((r) => r.d === 4) + 1}th`];
function H9() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>a long page collects many words, so its vector is long</Txt>
      <Tbl x={-4.6} top={1.25} cw={[1.0, 1.0, 1.1, 1.1, 1.1]} ch={0.36} size={0.12} head={['doc', 'words', 'dot', '|d|', 'cosine']} rows={LN.map((r) => [`doc ${r.d}`, r.len, f3(r.dot), f3(r.nrm), f3(r.cos)])}
        show={(i, j) => on(i === 1 ? [1, 1, 2, 3, 5][j] : 6)} fill={(i) => (i === 1 ? '#fef3c7' : '#f8fafc')} />
      {on(6) && <Txt x={-4.85} y={-0.2} color={COL.blu}>dividing by |d| takes back what length gave it</Txt>}
    </group>
  );
}
const r9p = () => ['three ways to score', `dot only: ${rk(DOT_RANK)}`, `cosine: ${rk(RANK)}`, `count ÷ length: ${rk(SHARE_RANK)}`, 'three orders, one query'];
function P9() {
  const { on } = useRow();
  const cols = [DOT_RANK, RANK, SHARE_RANK];
  return (
    <group>
      {['dot only', 'cosine', 'count ÷ length'].map((h, c) => (
        <group key={h}>
          <Label position={[-4.0 + c * 1.9, 1.7, 0.1]} size={0.13} color={COL.ink}>{h}</Label>
          {cols[c].map((r, i) => on(1 + c) && <Node key={i} x={-4.0 + c * 1.9} y={1.3 - i * 0.4} w={1.5} h={0.3} label={`${i + 1}. doc ${r.d}`} size={0.115} color={r.d === 4 ? COL.org : COL.slate} fill={r.d === 4 ? '#ffedd5' : '#ffffff'} />)}
        </group>
      ))}
      {on(4) && <Txt x={-4.85} y={-1.4} color={COL.org}>orange: doc 4, the long page: its place moves with the rule</Txt>}
    </group>
  );
}
const r9g = () => ['without a length rule', 'long pages repeat more words', 'so they score higher by size', 'cosine divides by |d|', 'now the mix of words decides'];
function G9() {
  const { on } = useRow();
  const items = [{ label: 'doc 1 words', v: LEN[0], text: String(LEN[0]), color: COL.blu }, { label: 'doc 4 words', v: LEN[3], text: String(LEN[3]), color: COL.org }, { label: 'doc 1 |d|', v: NRM[0], text: f3(NRM[0]), color: COL.blu }, { label: 'doc 4 |d|', v: NRM[3], text: f3(NRM[3]), color: COL.org }];
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>length of the page and length of its vector</Txt>
      <HBars x={-4.85} top={1.25} w={6.2} items={items} max={20} bh={0.3} gap={0.18} size={0.12} labW={1.3} show={(i) => (on(i < 2 ? 1 : 3) ? 1 : 0)} />
    </group>
  );
}
export function LengthMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 the long page', cap: '1 · A long document by hand', title: 'doc 4 by hand', tone: 'blue', rows: r9h(), Draw: H9 },
    { key: 'pic', name: '2 three orders', cap: '2 · Three ways to score', title: 'rankings', tone: 'amber', rows: r9p(), Draw: P9 },
    { key: 'gen', name: '3 why divide', cap: '3 · Why divide by length', title: 'length', tone: 'violet', rows: r9g(), Draw: G9 },
  ];
  return <Story scenes={S} />;
}

/* ================= 10. stop words ================= */
const r10h = () => [`"the" is in ${df('the')} of ${N} docs`, `idf = ln(${N}/${df('the')}) = ${f3(idf('the'))}`, `doc 4 has "the" ×${THE_ROW[3].c}`, `weight = ${THE_ROW[3].c} × ${f3(idf('the'))} = ${f3(THE_ROW[3].wt)}`, `"is" is in ${df('is')} docs: idf ${f3(idf('is'))}`, `dropping "the": ranking ${NO_THE_SAME ? 'unchanged' : 'changes'}`];
function H10() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>count of "the" in each document, and what it adds to the vector</Txt>
      <Tbl x={-4.6} top={1.3} cw={[1.0, 1.2, 1.3]} ch={0.34} size={0.12} head={['doc', 'count', 'weight']} rows={THE_ROW.map((r) => [`doc ${r.d}`, r.c, f3(r.wt)])} show={() => on(3)} fill={(_, j) => (j === 2 ? '#dbeafe' : '#f8fafc')} />
      {on(5) && <Txt x={-4.85} y={-0.9} color={COL.blu}>no document gains or loses a point from "the"</Txt>}
    </group>
  );
}
const INV = ['the', 'is'];
const r10p = () => ['postings the index would store', `the: ${INDEX.the.length}, is: ${INDEX.is.length}`, `${INV.reduce((s, w) => s + INDEX[w].length, 0)} of ${TOTAL_POSTINGS} postings`, `cosines with both dropped, doc 1:`, `${f3(COS[0])} → ${f3(COS_NOSTOP[0])}`, '"is" had weight, so it moves a little'];
function P10() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.6} top={1.5} cw={[1.0, 1.7, 1.7]} ch={0.34} size={0.12} head={['doc', 'keep all', 'drop the, is']} rows={DOCS.map((_, i) => [`doc ${i + 1}`, f3(COS[i]), f3(COS_NOSTOP[i])])} show={() => on(4)} fill={(_, j) => (j === 2 ? '#dbeafe' : '#f8fafc')} />
    </group>
  );
}
const r10g = () => ['idf already does the job', 'in every doc: weight 0', 'in most docs: weight small', 'a stop list is a shortcut', 'it saves index space, not rank'];
function G10() {
  const { on } = useRow();
  const ws = ['the', 'is', 'red', 'apple', 'sweet'];
  const items = ws.map((w, i) => ({ label: `${w} (df ${df(w)})`, v: idf(w), text: f3(idf(w)), color: [COL.slate, COL.slate, COL.org, COL.blu, COL.vio][i] }));
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>common words fade by themselves</Txt>
      <HBars x={-4.85} top={1.25} w={6.2} items={items} max={2} bh={0.3} gap={0.18} size={0.12} labW={1.4} show={(i) => (on(1 + Math.min(i, 3)) ? 1 : 0)} />
    </group>
  );
}
export function StopMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 the word "the"', cap: '1 · What "the" is worth', title: 'weight of "the"', tone: 'blue', rows: r10h(), Draw: H10 },
    { key: 'pic', name: '2 drop them', cap: '2 · Drop the stop words', title: 'with and without', tone: 'amber', rows: r10p(), Draw: P10 },
    { key: 'gen', name: '3 why', cap: '3 · Idf as a soft stop list', title: 'soft stop list', tone: 'violet', rows: r10g(), Draw: G10 },
  ];
  return <Story scenes={S} />;
}

/* ================= 11. limits ================= */
const S5 = SAT.find((s) => s.c === 5)!, S1 = SAT[0], S2 = SAT[1];
const r11h = () => ['doc 6 repeats "apple"', `×1: 1 × ${f3(idf('apple'))} = ${f3(S1.lin)}`, `×2: 2 × ${f3(idf('apple'))} = ${f3(S2.lin)}`, `×5: 5 × ${f3(idf('apple'))} = ${f3(S5.lin)}`, 'weight grows in a straight line', `a curve, k = ${K1} (set by hand):`, `×5 counts ${f2(S5.satRaw)}, not 5`];
function H11() {
  const { on } = useRow();
  const items = SAT.slice(0, 5).map((s) => ({ label: `×${s.c}`, v: s.lin, text: f3(s.lin), color: COL.red }));
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>tf-idf weight of "apple" as the page repeats it</Txt>
      <HBars x={-4.85} top={1.25} w={6.2} items={items} max={2.2} bh={0.26} gap={0.14} size={0.12} labW={0.8} show={(i) => (on(i < 3 ? 1 + i : i === 3 ? 3 : 4) ? 1 : 0)} />
    </group>
  );
}
const r11p = () => ['same word, two growth rules', 'straight line: tf-idf', `curve (k = ${K1}): saturates`, `×10: ${f3(SAT[5].lin)} against ${f3(SAT[5].sat)}`, 'a 10th mention adds little news'];
function P11() {
  const { on } = useRow();
  const x0 = -4.5, y0 = -1.6, sx = 0.55, sy = 0.62;
  const pts = SAT.map((s, i) => ({ x: x0 + (i < 5 ? i : 5.8) * sx + 0.3, lin: s.lin, sat: s.sat }));
  return (
    <group>
      <Seg a={[x0, y0]} b={[x0 + 4.6, y0]} color={COL.slate} width={1.2} /><Seg a={[x0, y0]} b={[x0, y0 + 2.9]} color={COL.slate} width={1.2} />
      {pts.map((p, i) => (on(1 + (i > 4 ? 2 : 0)) || on(2)) && (
        <group key={i}>
          <Rect x={p.x - 0.2} y={y0} w={0.18} h={p.lin * sy} color={COL.red} opacity={0.8} z={0.06} />
          {on(2) && <Rect x={p.x} y={y0} w={0.18} h={p.sat * sy} color={COL.blu} opacity={0.85} z={0.06} />}
          <Label position={[p.x, y0 - 0.17, 0.1]} size={0.1} color={COL.slate}>{`×${SAT[i].c}`}</Label>
        </group>
      ))}
      {on(2) && <Txt x={-4.85} y={1.8} color={COL.red} size={0.11}>red: tf-idf, straight line</Txt>}
      {on(2) && <Txt x={-4.85} y={1.55} color={COL.blu} size={0.11}>blue: saturating curve (illustrative k)</Txt>}
    </group>
  );
}
const r11g = () => ['limit 1: no saturation', 'limit 2: no length model', 'cosine penalises length by |d|', 'but never asks what length is normal', 'next: BM25 fixes both'];
function G11() {
  const { on } = useRow();
  return (
    <group>
      <Node x={-3.6} y={0.9} w={2.6} h={0.55} label="no saturation" size={0.14} color={COL.red} />
      <Node x={-3.6} y={0.1} w={2.6} h={0.55} label="no length model" size={0.14} color={COL.red} />
      {on(4) && <Node x={-0.3} y={0.5} w={1.4} h={0.6} label="BM25" size={0.18} color={COL.grn} fill="#dcfce7" />}
      {on(4) && <Arr a={[-2.3, 0.9]} b={[-1.0, 0.6]} color={COL.slate} />}
      {on(4) && <Arr a={[-2.3, 0.1]} b={[-1.0, 0.4]} color={COL.slate} />}
      {on(2) && <Txt x={-4.85} y={-0.7} color={COL.slate}>{`today doc ${RANK[0].d} (${NAME[RANK[0].d - 1]}) wins at ${f3(RANK[0].c)}`}</Txt>}
    </group>
  );
}
export function LimitsMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 repeats', cap: '1 · Keep repeating a word', title: 'no saturation', tone: 'blue', rows: r11h(), Draw: H11 },
    { key: 'pic', name: '2 two rules', cap: '2 · Line against curve', title: 'growth', tone: 'amber', rows: r11p(), Draw: P11 },
    { key: 'gen', name: '3 to BM25', cap: '3 · The two gaps', title: 'what is missing', tone: 'violet', rows: r11g(), Draw: G11 },
  ];
  return <Story scenes={S} />;
}

/* ================= 12. recap ================= */
const r12 = () => ['1 index: word → documents', `2 tf: count in the document`, `3 idf: ln(N/df), ${f3(idf('red'))} for red`, `4 tf × idf per word`, `5 cosine with the query`, `6 sort: doc ${RANK[0].d} first, then ${RANK[1].d}, ${RANK[2].d}`];
function B12() {
  const { on } = useRow();
  const steps = ['index', 'tf', 'idf', 'tf × idf', 'cosine', 'sort'];
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>{`query "${QUERY.join(' ')}" through the whole pipeline`}</Txt>
      {steps.map((s, i) => on(i) && (
        <group key={s}>
          <Node x={-4.3 + (i % 3) * 1.9} y={0.8 - Math.floor(i / 3) * 1.0} w={1.55} h={0.5} label={s} size={0.14} color={[COL.teal, COL.blu, COL.org, COL.vio, COL.grn, COL.slate][i]} />
          {i % 3 < 2 && <Arr a={[-3.5 + (i % 3) * 1.9, 0.8 - Math.floor(i / 3) * 1.0]} b={[-2.7 + (i % 3) * 1.9, 0.8 - Math.floor(i / 3) * 1.0]} color={COL.slate} />}
        </group>
      ))}
    </group>
  );
}
export function BoardMovie() {
  const S: Sc[] = [{ key: 'hand', name: 'the pipeline', cap: 'Six moves from query to ranking', title: 'recap', tone: 'teal', rows: r12(), Draw: B12 }];
  return <Story scenes={S} />;
}
void DF; void NRM; void DOT; void COS_NOSTOP;
