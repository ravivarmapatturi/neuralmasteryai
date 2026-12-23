/**
 * TF-IDF search story, part 1: the six documents, the inverted index, term frequency, inverse document frequency.
 * Each scene order: arithmetic on one concrete example (card rows appear), then the picture, then the general view.
 */
import { Arr, Card, COL, blueHeat, HBars, Label, Node, Rect, Seg, Story, Tbl, Tiles, Txt, sp, useRow, type Sc } from './TfidfKit';
import {
  BOW, CAND, DF, DOCS, IDF_WORDS, INDEX, LEN, N, QUERY, RAW, SKIPPED, TF_EX, TOTAL_POSTINGS, V, VOCAB, cnt, df, f2, f3, idf, tfLog,
} from './tfidfStoryData';

void Card; void Arr; void Seg; void Rect;
const D4 = 3;

/* ================= 1. the setup ================= */
const r1h = () => [`doc 4: ${LEN[D4]} words`, `"apple" appears ${cnt(D4, 'apple')} times`, `"red" appears ${cnt(D4, 'red')} time`, `"the" appears ${cnt(D4, 'the')} times`, 'other words: once or never', `length = ${LEN[D4]} tokens`];
function H1() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.55} size={0.13} color={COL.ink}>{`query: "${QUERY.join(' ')}"`}</Txt>
      <Tiles words={DOCS[D4]} x={-4.85} y={1.05} per={9} />
      {on(1) && <Txt x={-4.85} y={0.15}>{`apple ×${cnt(D4, 'apple')}`}</Txt>}
      {on(2) && <Txt x={-4.85} y={-0.15}>{`red ×${cnt(D4, 'red')}`}</Txt>}
      {on(3) && <Txt x={-4.85} y={-0.45} color={COL.slate}>{`the ×${cnt(D4, 'the')}: a word in almost every sentence`}</Txt>}
      {on(5) && <Txt x={-4.85} y={-1.0} color={COL.blu}>{`${LEN[D4]} words in total: the length we divide by later`}</Txt>}
    </group>
  );
}
const r1p = () => [`${N} documents, one query`, ...DOCS.map((_, i) => `doc ${i + 1}: ${LEN[i]} words`)];
function P1() {
  const { on } = useRow();
  return (
    <group>
      {RAW.map((s, i) => on(1 + i) && (
        <group key={i}>
          <Label position={[-5.0, 1.6 - i * 0.55, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`${i + 1}`}</Label>
          <Txt x={-4.7} y={1.6 - i * 0.55} size={0.085} color={RAW[i].split(' ').some((w) => QUERY.includes(w)) ? COL.ink : COL.slate}>{s}</Txt>
        </group>
      ))}
    </group>
  );
}
const r1g = () => ['task: rank the documents', `query: ${QUERY.join(' ')}`, `${CAND.length} docs share a query word`, `doc ${SKIPPED[0]} shares none`, 'a score per document, then sort'];
function G1() {
  const { on } = useRow();
  return (
    <group>
      <Node x={-4.1} y={0.6} w={1.4} h={0.4} label={`${QUERY.join(' ')}`} color={COL.org} fill="#ffedd5" size={0.14} />
      <Arr a={[-3.4, 0.6]} b={[-2.6, 0.6]} color={COL.slate} />
      {DOCS.map((_, i) => (on(2) || on(3)) && <Node key={i} x={-1.9 + (i % 3) * 0.95} y={1.0 - Math.floor(i / 3) * 0.7} w={0.8} h={0.5} label={`doc ${i + 1}`} size={0.12} color={CAND.includes(i + 1) ? COL.grn : COL.slate} fill={CAND.includes(i + 1) ? '#dcfce7' : '#f1f5f9'} />)}
      {on(4) && <Txt x={-4.5} y={-0.6} color={COL.blu}>score every green document, sort high to low</Txt>}
    </group>
  );
}
export function SetupMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 one document', cap: '1 · Read one document', title: 'document 4', tone: 'blue', rows: r1h(), Draw: H1 },
    { key: 'pic', name: '2 six documents', cap: '2 · The six documents', title: 'the corpus', tone: 'teal', rows: r1p(), Draw: P1 },
    { key: 'gen', name: '3 the task', cap: '3 · Query in, ranking out', title: 'the task', tone: 'violet', rows: r1g(), Draw: G1 },
  ];
  return <Story scenes={S} />;
}

/* ================= 2. inverted index ================= */
const AP = INDEX.apple;
const r2h = () => [...DOCS.map((_, i) => (cnt(i, 'apple') ? `doc ${i + 1}: ×${cnt(i, 'apple')}, add (${i + 1}, ${cnt(i, 'apple')})` : `doc ${i + 1}: no apple, skip`)), <>{'apple → '}{sp(COL.blu, AP.map((p) => `${p.d}:${p.c}`).join('  '))}</>];
function H2() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>scan the documents in order, writing down where "apple" is</Txt>
      {DOCS.map((_, i) => (
        <group key={i}>
          <Node x={-4.3 + i * 0.95} y={1.0} w={0.8} h={0.42} label={`doc ${i + 1}`} size={0.12} color={on(i) ? (cnt(i, 'apple') ? COL.grn : COL.slate) : '#cbd5e1'} fill={on(i) && cnt(i, 'apple') ? '#dcfce7' : '#f8fafc'} />
          {on(i) && <Label position={[-4.3 + i * 0.95, 0.55, 0.1]} size={0.13} color={cnt(i, 'apple') ? COL.grn : COL.slate}>{String(cnt(i, 'apple'))}</Label>}
        </group>
      ))}
      {on(6) && <Txt x={-4.85} y={-0.2} size={0.15} color={COL.blu}>{`apple (df ${df('apple')}) → ${AP.map((p) => `${p.d}:${p.c}`).join('  ')}`}</Txt>}
      {on(6) && <Txt x={-4.85} y={-0.65}>each entry is (document, count): a posting</Txt>}
    </group>
  );
}
const SHOW = ['apple', 'red', 'sweet', 'green', 'is', 'the'];
const r2p = () => ['one list per word', ...SHOW.slice(0, 5).map((w) => `${w}: ${INDEX[w].length} postings`), `all ${V} words: ${TOTAL_POSTINGS} postings`];
function P2() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.85} top={1.5} cw={[1.0, 0.5, 4.3]} ch={0.34} size={0.12} head={['word', 'df', 'postings (doc:count)']} rows={SHOW.map((w) => [w, df(w), INDEX[w].map((p) => `${p.d}:${p.c}`).join('   ')])}
        show={(i) => on(1 + i)} fill={(_, j) => (j === 0 ? '#e0f2fe' : j === 1 ? '#fef3c7' : undefined)} />
      {on(6) && <Txt x={-4.85} y={-0.8}>the longer the list, the less the word tells documents apart</Txt>}
    </group>
  );
}
const r2g = () => [`red → ${INDEX.red.map((p) => p.d).join(', ')}`, `apple → ${INDEX.apple.map((p) => p.d).join(', ')}`, `union: ${CAND.join(', ')}`, `doc ${SKIPPED[0]} is never opened`, `${TOTAL_POSTINGS} postings stand for ${LEN.reduce((a, b) => a + b, 0)} word slots`];
function G2() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>a query only reads the lists of its own words</Txt>
      {DOCS.map((_, i) => (
        <Node key={i} x={-4.3 + i * 0.95} y={0.6} w={0.8} h={0.42} label={`doc ${i + 1}`} size={0.12}
          color={on(2) && CAND.includes(i + 1) ? COL.grn : on(2) ? COL.slate : '#94a3b8'} fill={on(2) && CAND.includes(i + 1) ? '#dcfce7' : on(2) ? '#e2e8f0' : '#ffffff'} />
      ))}
      {on(0) && <Txt x={-4.85} y={-0.3} color={COL.org}>{`red:   ${INDEX.red.map((p) => p.d).join('  ')}`}</Txt>}
      {on(1) && <Txt x={-4.85} y={-0.7} color={COL.blu}>{`apple: ${INDEX.apple.map((p) => p.d).join('  ')}`}</Txt>}
      {on(3) && <Txt x={-4.85} y={-1.3} color={COL.slate}>a scan of every document would have read all of them</Txt>}
    </group>
  );
}
export function IndexMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 build a list', cap: '1 · Build the list for "apple"', title: 'one posting list', tone: 'blue', rows: r2h(), Draw: H2 },
    { key: 'pic', name: '2 the index', cap: '2 · The inverted index', title: 'word to documents', tone: 'teal', rows: r2p(), Draw: P2 },
    { key: 'gen', name: '3 a lookup', cap: '3 · Look up the query', title: 'candidate documents', tone: 'violet', rows: r2g(), Draw: G2 },
  ];
  return <Story scenes={S} />;
}

/* ================= 3. term frequency ================= */
const [T1, T4, T6] = TF_EX;
const r3h = () => [`doc 4: apple ×${T4.c}, ${T4.len} words`, `raw: tf = ${T4.raw}`, `log: 1 + ln ${T4.c} = ${f3(T4.log)}`, `share: ${T4.c}/${T4.len} = ${f3(T4.norm)}`, `doc 6: apple ×${T6.c}, ${T6.len} words`, `raw ${T6.raw}, log ${f3(T6.log)}, share ${f3(T6.norm)}`];
function H3() {
  const { on } = useRow();
  const items = [
    { label: 'raw', v: T4.raw, text: String(T4.raw), color: COL.slate }, { label: 'log', v: T4.log, text: f3(T4.log), color: COL.blu }, { label: 'share', v: T4.norm * 10, text: f3(T4.norm), color: COL.grn }];
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>doc 4, the word "apple": three ways to turn 2 mentions into a weight</Txt>
      <HBars x={-4.85} top={1.2} w={6} items={items} max={3} bh={0.3} gap={0.2} size={0.13} labW={0.8} show={(i) => (on(1 + i) ? 1 : 0)} />
      {on(3) && <Txt x={-4.85} y={-0.5} color={COL.slate}>share bar drawn ten times larger so it is visible</Txt>}
      {on(5) && <Txt x={-4.85} y={-1.1} size={0.125} color={COL.blu}>{`doc 6 says "apple" ${T6.c} times in ${T6.len} words: share ${f3(T6.norm)}`}</Txt>}
    </group>
  );
}
const r3p = () => ['three documents, three rules', `doc ${T1.d}: ×${T1.c} in ${T1.len} words`, `doc ${T4.d}: ×${T4.c} in ${T4.len} words`, `doc ${T6.d}: ×${T6.c} in ${T6.len} words`, 'read across: same word, three scales'];
function P3() {
  const { on } = useRow();
  const mx = [5, 2.7, 1];
  return (
    <group>
      <Tbl x={-4.4} top={1.3} cw={[0.9, 1.2, 1.2, 1.2]} ch={0.42} size={0.14} head={['doc', 'raw', 'log', 'share']}
        rows={TF_EX.map((r) => [`doc ${r.d}`, String(r.raw), f3(r.log), f3(r.norm)])} show={(i) => on(1 + i)}
        fill={(i, j) => { const r = TF_EX[i]; const v = [0, r.raw / mx[0], r.log / mx[1], r.norm / mx[2]][j]; return j ? blueHeat(v) : '#e0f2fe'; }} />
      {on(4) && <Txt x={-4.4} y={-0.5}>darker = bigger weight within its own column</Txt>}
    </group>
  );
}
const r3g = () => ['doc 6 against doc 1, "apple"', `raw: ${T6.raw} / ${T1.raw} = ${f2(T6.raw / T1.raw, 1)} times`, `log: ${f3(T6.log)} / ${f3(T1.log)} = ${f2(T6.log / T1.log, 1)} times`, `share: ${f3(T6.norm)} / ${f3(T1.norm)} = ${f2(T6.norm / T1.norm, 1)} times`, 'log damps repeats the most'];
function G3() {
  const { on } = useRow();
  const items = [{ label: 'raw', v: T6.raw / T1.raw, text: f2(T6.raw / T1.raw, 1), color: COL.slate }, { label: 'log', v: T6.log / T1.log, text: f2(T6.log / T1.log, 1), color: COL.blu }, { label: 'share', v: T6.norm / T1.norm, text: f2(T6.norm / T1.norm, 1), color: COL.grn }];
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>how many times heavier is the spam page than the sweet-apple page?</Txt>
      <HBars x={-4.85} top={1.2} w={6} items={items} max={5.5} bh={0.3} gap={0.22} size={0.13} labW={0.8} show={(i) => (on(1 + i) ? 1 : 0)} />
      {on(4) && <Txt x={-4.85} y={-0.7} color={COL.blu}>{`variants: raw, 1 + ln count (0 if absent), count ÷ length`}</Txt>}
    </group>
  );
}
export function TfMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · One word, three rules', title: 'tf of "apple"', tone: 'blue', rows: r3h(), Draw: H3 },
    { key: 'pic', name: '2 side by side', cap: '2 · Three documents', title: 'tf variants', tone: 'teal', rows: r3p(), Draw: P3 },
    { key: 'gen', name: '3 the general view', cap: '3 · How much do repeats count?', title: 'repeat ratio', tone: 'violet', rows: r3g(), Draw: G3 },
  ];
  return <Story scenes={S} />;
}
void tfLog;

/* ================= 4. idf ================= */
const nm = (w: string) => `"${w}"`;
const r4h = () => [`N = ${N} documents`, `${nm('red')} in ${df('red')}: ln(${N}/${df('red')}) = ${f3(idf('red'))}`, `${nm('apple')} in ${df('apple')}: ln(${N}/${df('apple')}) = ${f3(idf('apple'))}`, `${nm('sweet')} in ${df('sweet')}: ln(${N}/${df('sweet')}) = ${f3(idf('sweet'))}`, `${nm('the')} in ${df('the')}: ln(${N}/${df('the')}) = ${f3(idf('the'))}`, 'rarer word, bigger idf'];
function H4() {
  const { on } = useRow();
  const ws = ['red', 'apple', 'sweet', 'the'];
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>idf = ln(N ÷ df): how many documents contain the word</Txt>
      {ws.map((w, k) => on(1 + k) && (
        <group key={w}>
          <Label position={[-4.85, 1.1 - k * 0.5, 0.1]} size={0.13} color={COL.ink} anchorX="left">{w}</Label>
          {BOW.map((r, d) => <Node key={d} x={-3.6 + d * 0.5} y={1.1 - k * 0.5} w={0.42} h={0.3} label={r[VOCAB.indexOf(w)] ? String(d + 1) : ''} size={0.11} color={r[VOCAB.indexOf(w)] ? COL.grn : '#cbd5e1'} fill={r[VOCAB.indexOf(w)] ? '#dcfce7' : '#f8fafc'} />)}
          <Label position={[-0.35, 1.1 - k * 0.5, 0.1]} size={0.13} color={COL.blu} anchorX="left">{`df ${df(w)} → ${f3(idf(w))}`}</Label>
        </group>
      ))}
    </group>
  );
}
const r4p = () => ['five words, rarest to commonest', ...IDF_WORDS.slice(0, 4).map((w) => `${w}: df ${df(w)}, idf ${f3(idf(w))}`), `the: df ${df('the')}, idf ${f3(idf('the'))}`];
function P4() {
  const { on } = useRow();
  const items = IDF_WORDS.map((w, i) => ({ label: w, v: idf(w), text: f3(idf(w)), color: [COL.vio, COL.blu, COL.org, COL.teal, COL.slate][i] }));
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>idf of five words</Txt>
      <HBars x={-4.85} top={1.25} w={6.2} items={items} max={2} bh={0.3} gap={0.2} size={0.13} labW={0.8} show={(i) => (on(1 + i) ? 1 : 0)} />
    </group>
  );
}
const dfs = [1, 2, 3, 4, 5, 6];
const r4g = () => ['idf = ln(N / df)', `df = 1: ln ${N} = ${f3(Math.log(N))}  (the maximum)`, `df = ${N}: ln 1 = 0  (in every doc)`, `ten times the docs adds ln 10 = ${f3(Math.log(10))}`, 'idf is a property of the word'];
function G4() {
  const { on } = useRow();
  const items = dfs.map((d) => ({ label: `df ${d}`, v: Math.log(N / d), text: f3(Math.log(N / d)), color: COL.blu }));
  return (
    <group>
      <Txt x={-4.85} y={1.82} size={0.13} color={COL.ink}>{`idf as df grows, N = ${N}`}</Txt>
      <HBars x={-4.85} top={1.3} w={6.2} items={items} max={2} bh={0.26} gap={0.1} size={0.12} labW={0.8} show={() => (on(1) ? 1 : 0)} />
    </group>
  );
}
export function IdfMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Four words', title: 'idf by hand', tone: 'blue', rows: r4h(), Draw: H4 },
    { key: 'pic', name: '2 the picture', cap: '2 · Rare words weigh more', title: 'idf bars', tone: 'teal', rows: r4p(), Draw: P4 },
    { key: 'gen', name: '3 the curve', cap: '3 · Idf against df', title: 'the shape', tone: 'violet', rows: r4g(), Draw: G4 },
  ];
  return <Story scenes={S} />;
}
void DF;
