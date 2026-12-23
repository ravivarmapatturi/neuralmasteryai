/**
 * Classical NLP story movies, part 1: tokens, bag of words, TF-IDF, the bigram language model.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view.
 */
import { AT, Card, Cap, Chips, COL, DUR, HBars, Label, Mv, Node, Arr, Tbl, chipXs, chipW, n2, sp, tt, useRow, type Bx } from './CnlpKit';
import {
  BOW, DF, DOCS, IDF, LABEL, N, RAW, STEM_DEMO, TFIDF, TF_EX, TOKENS, TOK_STEP, V, VOCAB, THE_ROW, LM_A, LM_B, PA, cU, cB, n3, n4, vi, BOW_SWAP, norm, TFIDF_COS,
} from './cnlpStoryData';

void ({} as Bx);

/* ================= 1. tokens ================= */
type TK = 'hand' | 'stem' | 'corpus';
const TOKC = (s: string) => (/^[a-z’]+$/.test(s) ? COL.blu : /^\d+$/.test(s) ? COL.vio : COL.red);
const rowsTok = () => [
  `text: ${TOK_STEP.s}`,
  'lowercase: "Dr" and "dr" match',
  `split on spaces: ${TOK_STEP.naive.length} pieces`,
  'but  who",  "dr.  pm!  keep marks',
  'punctuation: split it off',
  `keep don’t whole; . , ! " apart`,
  <>{`tokens: `}{sp(COL.blu, String(TOK_STEP.tokens.length))}</>];
function TokHand() {
  const { t, on } = useRow();
  const a = chipXs(TOK_STEP.naive, -4.8), b = chipXs(TOK_STEP.tokens, -4.8, 0.07, 0.085);
  return (
    <group>
      <Node x={-1.85} y={1.45} w={4.6} h={0.36} label={TOK_STEP.s} color="#475569" size={0.15} />
      {on(2) && <Cap y={0.85} x={-4.8} size={0.12}>split on spaces</Cap>}
      {on(2) && <Chips words={TOK_STEP.naive} x={-4.8} y={0.5} color={COL.slate} />}
      {on(2) && a.xs.map((x, i) => (TOK_STEP.naive[i].match(/[^a-z’0-9]/) ? <Label key={i} position={[x, 0.22, 0.1]} size={0.1} color={COL.red}>!</Label> : null))}
      {on(4) && <Cap y={-0.2} x={-4.8} size={0.12}>after the punctuation rule</Cap>}
      {on(4) && <Chips words={TOK_STEP.tokens} x={-4.8} y={-0.55} col={(i) => TOKC(TOK_STEP.tokens[i])} k={0.085} size={0.11} />}
      {on(4) && b.xs.map((x, i) => <Arr key={i} a={[x, 0.3 - 0.0]} b={[x, -0.37]} color="#cbd5e1" width={1} />)}
      {t > AT(6) && <Label position={[-1.9, -1.25, 0.1]} size={0.13} color={COL.blu}>{`${TOK_STEP.tokens.length} tokens: words blue, number violet, marks red`}</Label>}
    </group>
  );
}
const rowsStem = () => {
  const r = STEM_DEMO[0];
  return [`word: ${r.w}`, 'rule: cut ending "ing"', `stem: ${r.w.slice(0, -3)}  (not a word!)`, 'dictionary: running → run', `stem "better" = ${STEM_DEMO[3].stem}`, 'lemma "better" = good', 'stems: cheap, crude'];
};
function TokStem() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.0} top={1.3} cw={[1.5, 1.5, 1.5]} ch={0.36} size={0.14} head={['word', 'suffix stripped', 'dictionary form']} rows={STEM_DEMO.map((r) => [r.w, r.stem, r.lemma])} show={(i) => on(1 + i)}
        color={(i, j) => (j === 1 ? (r2ok(i) ? COL.grn : COL.red) : j === 2 ? COL.grn : undefined)} />
      {on(6) && <Cap y={-1.0} x={-2.0} size={0.13}>stemming cuts letters; lemmatising looks the word up</Cap>}
    </group>
  );
}
const r2ok = (i: number) => STEM_DEMO[i].stem === STEM_DEMO[i].lemma;
const rowsCorpus = () => [`${N} sentences`, 'lowercase, letters only', `${TOKENS} tokens in all`, `${V} different words (types)`, 'the appears most: 4 sentences'];
function TokCorpus() {
  const { on } = useRow();
  return (
    <group>
      {DOCS.map((d, i) => (
        <group key={i}>
          <Label position={[-4.85, 1.45 - i * 0.5, 0.1]} size={0.12} color={LABEL[i] === 'pos' ? COL.grn : COL.red} anchorX="left">{`${i + 1} ${LABEL[i]}`}</Label>
          {on(1) && <Chips words={d} x={-4.05} y={1.45 - i * 0.5} h={0.27} size={0.1} k={0.08} color={LABEL[i] === 'pos' ? COL.grn : COL.red} />}
        </group>
      ))}
      {on(3) && <Cap y={-1.75} x={-1.9} size={0.12}>{`the vocabulary: ${VOCAB.join(' ')}`}</Cap>}
    </group>
  );
}
export function TokensMovie() {
  return <Mv<TK> keys={['hand', 'stem', 'corpus']} dur={{ hand: DUR(rowsTok().length), stem: DUR(rowsStem().length), corpus: DUR(rowsCorpus().length) }}
    cap={{ hand: '1 · Tokenise one sentence', stem: '2 · Stem or lemmatise', corpus: '3 · Our six sentences' }}
    names={{ hand: '1 tokenise', stem: '2 stem · lemma', corpus: '3 the corpus' }}
    render={(k) => (k === 'hand' ? <><Card rows={rowsTok()} title="text to tokens" /><TokHand /></> : k === 'stem' ? <><Card rows={rowsStem()} title="stem versus lemma" tone="amber" /><TokStem /></> : <><Card rows={rowsCorpus()} title="the six sentences" tone="teal" /><TokCorpus /></>)} />;
}

/* ================= 2. bag of words ================= */
type BK = 'hand' | 'matrix' | 'order';
const D2 = 1;
const rowsBowHand = () => [`vocabulary: ${V} words, A to Z`, `doc 2: ${DOCS[D2].join(' ')}`, ...DOCS[D2].map((w) => `count "${w}" = ${BOW[D2][vi(w)]}`), `the other ${V - DOCS[D2].length} words = 0`, <>{'vector '}{sp(COL.blu, `[${BOW[D2].join(',')}]`)}</>];
function BowHand() {
  const { on } = useRow(), cw = 0.5, x0 = -4.8;
  return (
    <group>
      <Chips words={DOCS[D2]} x={-3.4} y={1.45} color={COL.blu} />
      <Tbl x={x0} top={0.7} cw={cw} ch={0.4} size={0.14} head={VOCAB} headSize={0.085} rows={[BOW[D2]]} show={(_, j) => DOCS[D2].includes(VOCAB[j]) ? on(2 + DOCS[D2].indexOf(VOCAB[j])) : on(6)}
        fill={(_, j) => (BOW[D2][j] ? '#dbeafe' : '#f8fafc')} />
      {on(6) && <Cap y={-0.15} x={-1.8} size={0.13}>one number per vocabulary word</Cap>}
      {on(7) && <Cap y={-0.5} x={-1.8} size={0.13} color={COL.blu}>a sentence becomes a row of 12 counts</Cap>}
    </group>
  );
}
const rowsBowMat = () => ['6 sentences × 12 words', 'each row is one sentence', `column sums = word totals`, `"the": ${DF[vi('the')]} sentences, "great": ${DF[vi('great')]}`, 'most cells are 0 (sparse)'];
function BowMat() {
  const { on } = useRow(), cw = 0.42;
  return (
    <group>
      <Tbl x={-4.55} top={1.45} cw={cw} ch={0.34} size={0.12} head={VOCAB} headSize={0.075} side={DOCS.map((_, i) => `${i + 1} ${LABEL[i]}`)} rows={BOW}
        fill={(i, j) => (BOW[i][j] ? (LABEL[i] === 'pos' ? '#bbf7d0' : '#fecaca') : '#f8fafc')} show={(i) => on(1) && i < 6} color={(i, j) => (BOW[i][j] ? '#0f172a' : '#cbd5e1')} />
      {on(2) && <Tbl x={-4.55} top={-0.67} cw={cw} ch={0.3} size={0.12} side={['df']} rows={[DF]} fill={() => '#fef3c7'} />}
      {on(4) && <Cap y={-1.5} x={-1.9} size={0.125}>green rows are positive, red negative; blank is zero</Cap>}
    </group>
  );
}
const rowsOrder = () => [`A: ${BOW_SWAP.a.join(' ')}`, `B: ${BOW_SWAP.b.join(' ')}`, <>{'counts of A = counts of B'}</>, 'same vector, different order', 'order is lost: see sequence models'];
function BowOrder() {
  const { on } = useRow();
  return (
    <group>
      <Label position={[-4.6, 1.1, 0.1]} size={0.2} color={COL.ink}>A</Label>
      <Chips words={BOW_SWAP.a} x={-4.2} y={1.1} color={COL.blu} />
      <Label position={[-4.6, 0.2, 0.1]} size={0.2} color={COL.ink}>B</Label>
      <Chips words={BOW_SWAP.b} x={-4.2} y={0.2} color={COL.org} />
      {on(2) && <Tbl x={-4.2} top={-0.4} cw={[0.8, 0.8, 0.8]} ch={0.34} size={0.13} head={['great', 'plot', 'was']} rows={[[1, 1, 1], [1, 1, 1]]} side={['A', 'B']} fill={() => '#dcfce7'} />}
      {on(3) && <Label position={[-1.8, -1.45, 0.1]} size={0.13} color={COL.red}>the model cannot see which came first</Label>}
    </group>
  );
}
export function BowMovie() {
  return <Mv<BK> keys={['hand', 'matrix', 'order']} dur={{ hand: DUR(rowsBowHand().length), matrix: DUR(rowsBowMat().length), order: DUR(rowsOrder().length) }}
    cap={{ hand: '1 · Count one sentence', matrix: '2 · All six as a matrix', order: '3 · What counting throws away' }}
    names={{ hand: '1 one sentence', matrix: '2 the matrix', order: '3 order lost' }}
    render={(k) => (k === 'hand' ? <><Card rows={rowsBowHand()} title="count vector, by hand" /><BowHand /></> : k === 'matrix' ? <><Card rows={rowsBowMat()} title="document × word" tone="teal" /><BowMat /></> : <><Card rows={rowsOrder()} title="same words, new order" tone="rose" /><BowOrder /></>)} />;
}

/* ================= 3. TF-IDF ================= */
type FK = 'hand' | 'matrix' | 'cos';
const G = TF_EX[2], T0 = TF_EX[0], P0 = TF_EX[1];
const rowsTf = () => [
  `doc 2 has ${G.len} tokens`,
  `tf(great) = ${G.c}/${G.len} = ${n2(G.tf)}`,
  `df(great) = ${G.df} of ${N} sentences`,
  `idf = ln(${N}/${G.df}) = ${n3(G.idf)}`,
  <>{`tf-idf = ${n2(G.tf)} × ${n3(G.idf)} = `}{sp(COL.blu, n3(G.tfidf))}</>,
  `"the": ln(${N}/${T0.df}) = ${n3(T0.idf)} → ${n3(T0.tfidf)}`,
  `"plot": ln(${N}/${P0.df}) = ${n3(P0.idf)} → ${n3(P0.tfidf)}`];
function TfHand() {
  const { on } = useRow();
  const items = [T0, P0, G].map((r, i) => ({ label: `"${r.w}"`, v: r.tfidf, text: n3(r.tfidf), color: [COL.slate, COL.grn, COL.blu][i] }));
  return (
    <group>
      <Chips words={DOCS[D2]} x={-3.3} y={1.5} color={COL.blu} />
      {on(0) && <Cap y={1.05} x={-1.9} size={0.12}>every word has tf = 0.25: all counted once</Cap>}
      <HBars x={-4.8} top={0.55} w={6.0} items={items} max={0.3} bh={0.34} gap={0.2} size={0.14} show={(i) => (i === 2 ? (on(4) ? 1 : 0) : on(5 + i) ? 1 : 0)} labW={0.95} />
      {on(6) && <Cap y={-1.0} x={-1.9} size={0.125}>rarer across sentences, heavier in this one</Cap>}
    </group>
  );
}
const rowsTfMat = () => ['same recipe for every cell', `tf = count ÷ length, idf = ln(${N}/df)`, `"the" is in 4 of 6: weight low`, `"plot" is in 2 of 6: weight high`, 'darker cell = more telling word'];
function TfMat() {
  const { on } = useRow(), mx = Math.max(...TFIDF.flat());
  return (
    <group>
      <Tbl x={-4.55} top={1.45} cw={0.42} ch={0.34} size={0.1} head={VOCAB} headSize={0.075} side={DOCS.map((_, i) => String(i + 1))} rows={TFIDF.map((r) => r.map((v) => (v ? n2(v) : '')))}
        fill={(i, j) => { const a = TFIDF[i][j] / mx; return a ? `rgba(37,99,235,${0.08 + 0.4 * a})` : '#f8fafc'; }} show={() => on(1)} />
      {on(2) && <Tbl x={-4.55} top={-0.67} cw={0.42} ch={0.3} size={0.1} side={['idf']} rows={[IDF.map((v) => n2(v))]} fill={() => '#fef3c7'} />}
      {on(4) && <Cap y={-1.5} x={-1.9} size={0.125}>blue: how much a word tells this sentence apart</Cap>}
    </group>
  );
}
const a = TFIDF[0], b = TFIDF[2];
const SH = VOCAB.map((w, j) => ({ w, j })).filter((o) => a[o.j] && b[o.j]);
const rowsCos = () => [
  'sentence 1 vs sentence 3',
  `shared: ${SH.map((o) => o.w).join(', ')}`,
  `dot = ${SH.map((o) => `${n2(a[o.j])}×${n2(b[o.j])}`).join(' + ')}`,
  `    = ${n3(SH.reduce((s, o) => s + a[o.j] * b[o.j], 0))}`,
  `|1| = ${n3(norm(a))},  |3| = ${n3(norm(b))}`,
  <>{`cosine = ${n3(SH.reduce((s, o) => s + a[o.j] * b[o.j], 0))} / ${n3(norm(a) * norm(b))} = `}{sp(COL.blu, n2(TFIDF_COS.v))}</>,
  `with plain counts: ${n2(TFIDF_COS.cb)}`];
function TfCos() {
  const { on } = useRow();
  const items = [{ label: '1 vs 3', v: TFIDF_COS.v, text: n2(TFIDF_COS.v), color: COL.grn }, { label: '1 vs 4', v: TFIDF_COS.v2, text: n2(TFIDF_COS.v2), color: COL.red }, { label: '1 vs 3 counts', v: TFIDF_COS.cb, text: n2(TFIDF_COS.cb), color: COL.slate }];
  return (
    <group>
      <Cap y={1.5} x={-1.9} size={0.13}>cosine similarity of tf-idf rows</Cap>
      <HBars x={-4.8} top={1.0} w={6.0} items={items} max={1} bh={0.34} gap={0.22} size={0.12} labW={1.3} show={(i) => (on(5 + (i > 0 ? 1 : 0)) ? 1 : 0)} />
      {on(6) && <Cap y={-1.0} x={-1.9} size={0.115}>sentence 4 is negative yet scores like 3: tiny corpus</Cap>}
      {on(6) && <Cap y={-1.3} x={-1.9} size={0.115}>real systems: see the tf-idf lesson (smoothed idf, BM25)</Cap>}
    </group>
  );
}
export function TfIdfMovie() {
  return <Mv<FK> keys={['hand', 'matrix', 'cos']} dur={{ hand: DUR(rowsTf().length), matrix: DUR(rowsTfMat().length), cos: DUR(rowsCos().length) }}
    cap={{ hand: '1 · One word, one sentence', matrix: '2 · Every cell', cos: '3 · Compare two sentences' }}
    names={{ hand: '1 by hand', matrix: '2 the matrix', cos: '3 cosine' }}
    render={(k) => (k === 'hand' ? <><Card rows={rowsTf()} title="tf-idf of 'great'" /><TfHand /></> : k === 'matrix' ? <><Card rows={rowsTfMat()} title="tf-idf matrix" tone="teal" /><TfMat /></> : <><Card rows={rowsCos()} title="cosine, by hand" tone="violet" /><TfCos /></>)} />;
}

/* ================= 4. bigram language model ================= */
type LK = 'count' | 'sent' | 'zero';
const rowsLmCount = () => [
  `"the" appears ${cU('the')} times`, ...THE_ROW.map((r) => `  "the" then "${r.w}": ${r.c}`),
  <>{`P(plot | the) = ${cB('the', 'plot')}/${cU('the')} = `}{sp(COL.blu, n2(cB('the', 'plot') / cU('the')))}</>,
  'a bigram model: one word of memory'];
function LmCount() {
  const { on } = useRow();
  const items = THE_ROW.map((r, i) => ({ label: r.w, v: r.c, text: `${r.c}/${cU('the')} = ${n2(r.c / cU('the'))}`, color: [COL.blu, COL.slate, COL.slate][i] }));
  return (
    <group>
      <Node x={-4.1} y={1.2} w={0.9} h={0.4} label="the" color={COL.blu} size={0.16} />
      <Cap y={1.2} x={-0.9} size={0.125}>what follows the word “the” in our six sentences</Cap>
      <HBars x={-4.8} top={0.6} w={6.0} items={items} max={4} bh={0.34} gap={0.2} size={0.14} labW={0.9} show={(i) => (on(1 + i) ? 1 : 0)} />
      {on(4) && <Cap y={-1.4} x={-1.9} size={0.13}>counts, divided by 4, are probabilities</Cap>}
    </group>
  );
}
const rowsLmSent = () => [...LM_A.map((r) => `P(${r.b} | ${r.a}) = ${r.c}/${r.ca}`), <>{`product = `}{sp(COL.blu, `1/36 = ${n4(PA)}`)}</>, 'markers <s> </s> frame the sentence'];
function LmSent() {
  const { on } = useRow();
  const seq = ['<s>', ...LM_A.map((r) => r.b)];
  const xs = seq.map((_, i) => -4.5 + i * 0.97);
  return (
    <group>
      {seq.map((w, i) => <Node key={i} x={xs[i]} y={0.7} w={0.8} h={0.36} label={w} color={i === 0 || i === seq.length - 1 ? COL.slate : COL.blu} size={0.13} />)}
      {LM_A.map((r, i) => (on(i) ? (
        <group key={i}>
          <Arr a={[xs[i] + 0.41, 0.7]} b={[xs[i + 1] - 0.41, 0.7]} color={COL.org} width={2} />
          <Label position={[(xs[i] + xs[i + 1]) / 2, 0.38, 0.1]} size={0.11} color={COL.org}>{`${r.c}/${r.ca}`}</Label>
        </group>
      ) : null))}
      {on(5) && <Cap y={-0.5} x={-2.2} size={0.15} color={COL.blu}>{`1/3 × 1/2 × 1 × 1/2 × 1/3 = ${n4(PA)}`}</Cap>}
      {on(6) && <Cap y={-1.0} x={-2.2} size={0.12}>multiply the next-word probabilities along the sentence</Cap>}
    </group>
  );
}
const rowsLmZero = () => ['new sentence: the film was great', ...LM_B.slice(0, 2).map((r) => `P(${r.b} | ${r.a}) = ${r.c}/${r.ca} = ${n2(r.p)}`), 'any 0 factor → product is 0', <>{'P(sentence) = '}{sp(COL.red, '0')}</>, 'a fine sentence called impossible', 'the fix is smoothing: next'];
function LmZero() {
  const { on } = useRow();
  const seq = ['<s>', 'the', 'film', 'was', 'great', '</s>'], xs = seq.map((_, i) => -4.7 + i * 1.0);
  return (
    <group>
      {seq.map((w, i) => <Node key={i} x={xs[i]} y={0.7} w={0.75} h={0.36} label={w} color={i === 2 && on(2) ? COL.red : COL.blu} size={0.12} />)}
      {on(1) && <Label position={[(xs[1] + xs[2]) / 2, 0.38, 0.1]} size={0.12} color={COL.red}>0/4</Label>}
      {on(1) && <Arr a={[xs[1] + 0.38, 0.7]} b={[xs[2] - 0.38, 0.7]} color={COL.red} width={2.4} />}
      {on(4) && <Cap y={-0.4} x={-2.2} size={0.17} color={COL.red}>P = 0</Cap>}
      {on(5) && <Cap y={-0.95} x={-2.2} size={0.12}>“film” never followed “the” in six sentences, so the count is 0</Cap>}
    </group>
  );
}
export function NgramMovie() {
  return <Mv<LK> keys={['count', 'sent', 'zero']} dur={{ count: DUR(rowsLmCount().length), sent: DUR(rowsLmSent().length), zero: DUR(rowsLmZero().length) }}
    cap={{ count: '1 · Count what follows a word', sent: '2 · Chain the probabilities', zero: '3 · One unseen pair ruins it' }}
    names={{ count: '1 count', sent: '2 a sentence', zero: '3 the zero' }}
    render={(k) => (k === 'count' ? <><Card rows={rowsLmCount()} title="P(next | the)" /><LmCount /></> : k === 'sent' ? <><Card rows={rowsLmSent()} title="sentence probability" tone="teal" /><LmSent /></> : <><Card rows={rowsLmZero()} title="unseen bigram" tone="rose" /><LmZero /></>)} />;
}
void tt; void RAW; void chipW;
