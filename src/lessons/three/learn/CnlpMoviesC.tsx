/** Classical NLP story movies, part 3: byte-pair merges, HMM tagging with Viterbi, span scoring and classifier evaluation, the summary board. */
import { AT, Arr, Card, Cap, Chips, COL, DUR, HBars, Label, Mv, Node, Tbl, chipXs, n2, sp, useRow } from './CnlpKit';
import {
  ALL_PATHS, BPE, BPE_NEW, BPE_SEG, BPE_SEG2, BPE_WORDS, CONF, EMIT, GREEDY, HELD, HELD_PRED, HMM_WORDS, N_PATHS, NER, NER_GOLD, NER_PRED, NER_TOK, SP_GOLD, SP_OK, SP_PRED, START, TAGS, TRANS, VIT, n3, n4, spanText,
  spans, spanKey, PPL_C as PPL_C_, SG, TOKENS, TF_EX, NB_POST, sim, PA, VOCAB,
} from './cnlpStoryData';

/* ================= 9. byte-pair encoding ================= */
type BK = 'merge' | 'run' | 'new';
const B0 = BPE.steps[0];
const rowsMerge = () => [
  'words: low×5 lower×2 newest×6 widest×3',
  'start from single letters (_ ends a word)',
  `e + s: newest ${6} + widest ${3} = ${B0.count}`,
  `s + t: ${6} + ${3} = 9`, `l + o: low ${5} + lower ${2} = 7`,
  `top pair: ${B0.pair[0]} + ${B0.pair[1]} (${B0.count}); tie → A to Z`,
  <>{'merge → '}{sp(COL.blu, `"${B0.pair[0] + B0.pair[1]}"`)}{' is now one symbol'}</>];
function BpeWords({ segs, y0 = 1.4, hi, tone = COL.blu }: { segs: { sym: string[]; n: number }[]; y0?: number; hi?: string; tone?: string }) {
  return (
    <group>
      {segs.map((s, r) => {
        const y = y0 - r * 0.62, { xs } = chipXs(s.sym, -4.0, 0.06, 0.14);
        return (
          <group key={r}>
            <Label position={[-4.75, y, 0.1]} size={0.12} color="#334155" anchorX="left">{`×${s.n}`}</Label>
            {s.sym.map((c, i) => <Node key={i} x={xs[i]} y={y} w={Math.max(0.36, 0.14 * c.length + 0.22)} h={0.3} label={c} color={c === hi ? COL.org : c.length > 1 ? tone : COL.slate} size={0.13} fill={c === hi ? '#ffedd5' : '#ffffff'} />)}
          </group>
        );
      })}
    </group>
  );
}
function BpeMerge() {
  const { on } = useRow();
  return (
    <group>
      <Label position={[-1.9, 1.85, 0.1]} size={0.12} color={COL.slate}>{on(5) ? 'after the first merge' : 'before any merge'}</Label>
      <BpeWords segs={on(5) ? B0.segs : BPE.start} y0={1.35} hi={on(5) ? 'es' : undefined} />
      {on(2) && !on(5) && <Cap y={-1.4} x={-1.9} size={0.12} color={COL.org}>count every neighbouring pair, weighted by word frequency</Cap>}
    </group>
  );
}
const rowsRun = () => ['repeat: count pairs, merge the top', ...BPE.steps.map((s, i) => `${i + 1}. ${s.pair[0]} + ${s.pair[1]} → ${s.pair[0] + s.pair[1]}   (${s.count})`), 'few merges: letters; many: whole words'];
function BpeRun() {
  const { on } = useRow(), last = BPE.steps[BPE.steps.length - 1], kk = [1, 2, 3, 4, 5, 6].filter((i) => on(i)).length;
  return (
    <group>
      <Label position={[-1.9, 1.85, 0.1]} size={0.12} color={COL.slate}>{`words after ${BPE.steps.length} merges`}</Label>
      <BpeWords segs={kk ? BPE.steps[kk - 1].segs : BPE.start} y0={1.35} />
      {on(7) && <Cap y={-1.4} x={-1.9} size={0.12}>{`vocabulary = ${new Set(last.segs.flatMap((s) => s.sym)).size} symbols, learned from counts alone`}</Cap>}
    </group>
  );
}
const rowsNew = () => [`new word: ${BPE_NEW}`, `letters: ${BPE_NEW.split('').join(' ')} _`, `after es, est, est_: ${BPE_SEG.trace[3].join(' ')}`, `after lo, low: ${BPE_SEG.trace[5].join(' ')}`, <>{`${BPE_NEW} = `}{sp(COL.blu, BPE_SEG.final.join(' + '))}</>, `"newer" = ${BPE_SEG2.final.join(' ')}`, 'never unknown: it falls to letters'];
function BpeNew() {
  const { on } = useRow();
  const rowsT = [BPE_SEG.trace[0], BPE_SEG.trace[3], BPE_SEG.trace[5]];
  return (
    <group>
      {rowsT.map((sy, r) => (on([1, 2, 3][r]) ? <group key={r}><Cap y={1.7 - r * 0.9} x={-4.0} size={0.11}>{['start', 'after merges 1-3', 'after merges 4-5'][r]}</Cap><SymRow sy={sy} y={1.4 - r * 0.9} /></group> : null))}
      {on(4) && <Cap y={-1.4} x={-1.9} size={0.125}>{`"${BPE_NEW}" was never seen, but its pieces were`}</Cap>}
    </group>
  );
}
function SymRow({ sy, y }: { sy: string[]; y: number }) {
  const { xs } = chipXs(sy, -4.6, 0.06, 0.14);
  return <group>{sy.map((c, i) => <Node key={i} x={xs[i]} y={y} w={Math.max(0.36, 0.14 * c.length + 0.22)} h={0.3} label={c} color={c.length > 1 ? COL.blu : COL.slate} size={0.13} />)}</group>;
}
export function BpeMovie() {
  return <Mv<BK> keys={['merge', 'run', 'new']} dur={{ merge: DUR(rowsMerge().length), run: DUR(rowsRun().length), new: DUR(rowsNew().length) }}
    cap={{ merge: '1 · Count pairs and merge the top one', run: '2 · Repeat', new: '3 · Split a word never seen' }}
    names={{ merge: '1 first merge', run: '2 six merges', new: '3 a new word' }}
    render={(k) => (k === 'merge' ? <><Card rows={rowsMerge()} title="first merge, by hand" /><BpeMerge /></> : k === 'run' ? <><Card rows={rowsRun()} title="six merges" tone="teal" /><BpeRun /></> : <><Card rows={rowsNew()} title="segment 'lowest'" tone="violet" /><BpeNew /></>)} />;
}

/* ================= 10. HMM tagging ================= */
type HK = 'cell' | 'trellis' | 'greedy';
const p1 = VIT.p[0][0], cm = VIT.p[1][1], cv = VIT.p[1][2], cn = VIT.p[1][3];
const rowsCell = () => [
  `start: PRON ${START[0]} × e(they|PRON) ${EMIT[0].they} = ${n2(p1)}`,
  `"can" as MODAL: ${n2(p1)}×${TRANS[0][1]}×${EMIT[1].can} = ${n4(cm)}`,
  `"can" as VERB: ${n2(p1)}×${TRANS[0][2]}×${EMIT[2].can} = ${n4(cv)}`,
  `"can" as NOUN: ${n2(p1)}×${TRANS[0][3]}×${EMIT[3].can} = ${n4(cn)}`,
  `"fish" VERB via MODAL: ${n4(cm)}×${TRANS[1][2]}×${EMIT[2].fish} = ${n4(VIT.p[2][2])}`,
  `"fish" NOUN via VERB: ${n4(cv)}×${TRANS[2][3]}×${EMIT[3].fish} = ${n4(VIT.p[2][3])}`,
  <>{'best: '}{sp(COL.blu, VIT.path.map((t) => TAGS[t]).join(' '))}</>];
const TAGC = [COL.blu, COL.vio, COL.org, COL.grn];
function HmmGrid({ upto, hi }: { upto: number; hi: boolean }) {
  const rows = VIT.p[0].map((_, t) => HMM_WORDS.map((_, i) => (i <= upto ? (VIT.p[i][t] ? n4(VIT.p[i][t]) : '0') : '')));
  return (
    <group>
      <Tbl x={-3.9} top={1.1} cw={1.25} ch={0.42} size={0.115} head={HMM_WORDS} headSize={0.15} side={[...TAGS]} rows={rows}
        fill={(t, i) => (hi && VIT.path[i] === t ? '#bfdbfe' : i <= upto && VIT.p[i][t] ? '#f1f5f9' : '#f8fafc')} color={(t) => TAGC[t]} />
      {hi && VIT.path.slice(1).map((t, k) => <Arr key={k} a={[-3.9 + 1.25 * (k + 0.5) + 0.35, 1.1 - (VIT.path[k] + 0.5) * 0.42]} b={[-3.9 + 1.25 * (k + 1.5) - 0.35, 1.1 - (t + 0.5) * 0.42]} color={COL.blu} width={2.4} />)}
    </group>
  );
}
function HmmCell() {
  const { on } = useRow();
  return (
    <group>
      <HmmGrid upto={on(4) ? 2 : on(1) ? 1 : 0} hi={on(6)} />
      <Cap y={-1.0} x={-1.9} size={0.12}>each cell: best probability of any path ending in that tag</Cap>
    </group>
  );
}
const rowsTrel = () => ['3 words × 4 tags = 12 cells', `brute force: ${N_PATHS} tag paths`, 'cell = best earlier cell × a × e', 'keep one back-pointer per cell', `last column: VERB ${n4(VIT.prob)}`, 'follow the pointers back:', <>{sp(COL.blu, VIT.path.map((t, i) => `${HMM_WORDS[i]}/${TAGS[t]}`).join(' '))}</>];
function HmmTrel() {
  const { on } = useRow();
  return (
    <group>
      <HmmGrid upto={2} hi={on(5)} />
      {on(4) && <Cap y={-1.0} x={-1.9} size={0.12}>{`only the best cell per tag is kept: 3 × 4² steps, not ${N_PATHS} paths`}</Cap>}
    </group>
  );
}
const rowsGreedy = () => [`greedy at "can": VERB ${n4(cv)} beats MODAL ${n4(cm)}`, `then "fish" must be NOUN: ${n4(GREEDY.prob)}`, <>{`Viterbi path ${n4(VIT.prob)} is `}{sp(COL.grn, `${n2(VIT.prob / GREEDY.prob)}×`)}{' larger'}</>, `greedy: ${GREEDY.path.map((t) => TAGS[t]).join(' ')}`, `Viterbi: ${VIT.path.map((t) => TAGS[t]).join(' ')}`, 'the best whole sentence wins'];
function HmmGreedy() {
  const { on } = useRow();
  return (
    <group>
      <Cap y={1.5} x={-1.9} size={0.12}>probability of the two tag paths for “they can fish”</Cap>
      <HBars x={-4.8} top={1.0} w={4.7} items={[{ label: 'greedy', v: GREEDY.prob, text: n4(GREEDY.prob), color: COL.red }, { label: 'Viterbi', v: VIT.prob, text: n4(VIT.prob), color: COL.grn }, { label: `3rd path`, v: ALL_PATHS[2].p, text: n4(ALL_PATHS[2].p), color: COL.slate }]} max={0.003} bh={0.36} gap={0.25} size={0.13} labW={1.0} show={(i) => (on(i === 0 ? 1 : i === 1 ? 2 : 5) ? 1 : 0)} />
      {on(5) && <Cap y={-0.95} x={-1.9} size={0.125}>a locally best tag can be a globally worse sentence</Cap>}
    </group>
  );
}
export function HmmMovie() {
  return <Mv<HK> keys={['cell', 'trellis', 'greedy']} dur={{ cell: DUR(rowsCell().length), trellis: DUR(rowsTrel().length), greedy: DUR(rowsGreedy().length) }}
    cap={{ cell: '1 · Fill the table, by hand', trellis: '2 · The whole trellis', greedy: '3 · Why not just pick the best tag per word' }}
    names={{ cell: '1 cells', trellis: '2 trellis', greedy: '3 greedy' }}
    render={(k) => (k === 'cell' ? <><Card rows={rowsCell()} title="Viterbi cells" /><HmmCell /></> : k === 'trellis' ? <><Card rows={rowsTrel()} title="trellis" tone="teal" /><HmmTrel /></> : <><Card rows={rowsGreedy()} title="greedy vs Viterbi" tone="rose" /><HmmGreedy /></>)} />;
}

/* ================= 11. NER spans and evaluation ================= */
type NK = 'spans' | 'conf';
const miss = SP_GOLD.filter((g) => !SP_OK.some((p) => spanKey(p) === spanKey(g)))[0], wrong = SP_PRED.filter((p) => !SP_OK.some((q) => spanKey(q) === spanKey(p)))[0];
const rowsSpans = () => [
  `gold spans: ${SP_GOLD.length}, predicted: ${SP_PRED.length}`,
  `"${spanText(miss)}" ≠ "${spanText(wrong)}"`,
  `exact matches: ${NER.tp}`,
  `precision = ${NER.tp}/${SP_PRED.length} = ${n2(NER.prec)}`,
  `recall = ${NER.tp}/${SP_GOLD.length} = ${n2(NER.rec)}`,
  <>{`F1 = 2PR/(P+R) = `}{sp(COL.blu, n2(NER.f1))}</>,
  `token accuracy = ${NER.nRight}/${NER.nTok} = ${n2(NER.acc)}`];
function NerSpans() {
  const { on } = useRow(), cw = 0.64, x0 = -4.8;
  return (
    <group>
      <Tbl x={x0} top={1.4} cw={cw} ch={0.36} size={0.095} head={NER_TOK} headSize={0.085} side={['gold', 'model']} rows={[NER_GOLD, NER_PRED]}
        fill={(i, j) => (i === 1 && NER_PRED[j] !== NER_GOLD[j] ? '#fecaca' : NER_GOLD[j] === 'O' ? '#f8fafc' : '#dbeafe')} show={(i) => (i === 0 ? on(0) : on(1))} color={(i, j) => (NER_PRED[j] !== NER_GOLD[j] && i === 1 ? COL.red : '#0f172a')} />
      {on(1) && spans(NER_PRED).map((s) => <Label key={spanKey(s)} position={[x0 + (s.s + (s.e - s.s + 1) / 2) * cw, 0.35, 0.1]} size={0.1} color={SP_OK.some((q) => spanKey(q) === spanKey(s)) ? COL.grn : COL.red}>{`${s.lab} ${SP_OK.some((q) => spanKey(q) === spanKey(s)) ? 'ok' : 'wrong'}`}</Label>)}
      {on(5) && <Cap y={-0.4} x={-1.9} size={0.125}>one wrong tag breaks a whole entity: 8 of 9 tokens right, F1 only 0.75</Cap>}
    </group>
  );
}
const tps = HELD.filter((h, i) => h.y === 'pos' && HELD_PRED[i] === 'pos').length;
const rowsConf = () => [`${HELD.length} held-out sentences`, `predicted pos: ${CONF.tp + CONF.fp}, right: ${CONF.tp}`, `precision = ${CONF.tp}/${CONF.tp + CONF.fp} = ${n2(CONF.prec)}`, `recall = ${CONF.tp}/${CONF.tp + CONF.fn} = ${n2(CONF.rec)}`, <>{`F1 = 2×${n2(CONF.prec)}×${n2(CONF.rec)}/(${n2(CONF.prec)}+${n2(CONF.rec)}) = `}{sp(COL.blu, n2(CONF.f1))}</>, `accuracy = ${CONF.tp + CONF.tn}/${HELD.length} = ${n2(CONF.acc)}`];
function NerConf() {
  const { on } = useRow();
  void tps;
  return (
    <group>
      {HELD.map((h, i) => (
        <group key={i}>
          <Label position={[-4.85, 1.5 - i * 0.34, 0.1]} size={0.095} color="#334155" anchorX="left">{h.text}</Label>
          {on(1) && <Label position={[-2.05, 1.5 - i * 0.34, 0.1]} size={0.1} anchorX="left" color={h.y === HELD_PRED[i] ? COL.grn : COL.red}>{`${h.y} → ${HELD_PRED[i]}`}</Label>}
        </group>
      ))}
      {on(1) && <Cap y={1.82} x={0.16} size={0.1}>model says</Cap>}{on(1) && <Tbl x={-0.15} top={1.4} cw={0.62} ch={0.42} size={0.13} headSize={0.11} head={['pos', 'neg']} side={['is pos', 'is neg']} rows={[[CONF.tp, CONF.fn], [CONF.fp, CONF.tn]]} fill={(i, j) => (i === j ? '#bbf7d0' : '#fecaca')} />}
      {on(5) && <Cap y={-1.0} x={-1.9} size={0.12}>the false positive: “great acting, terrible ending” is negative, but “great” won</Cap>}
    </group>
  );
}
export function EvalMovie() {
  return <Mv<NK> keys={['spans', 'conf']} dur={{ spans: DUR(rowsSpans().length), conf: DUR(rowsConf().length) }}
    cap={{ spans: '1 · Score entities by exact span', conf: '2 · Score a classifier on held-out text' }}
    names={{ spans: '1 NER spans', conf: '2 classifier' }}
    render={(k) => (k === 'spans' ? <><Card rows={rowsSpans()} title="span precision and recall" /><NerSpans /></> : <><Card rows={rowsConf()} title="precision and recall" tone="green" /><NerConf /></>)} />;
}

/* ================= 12. board ================= */
type BD = 'board';
const SG_P1 = SG.p[SG.jt], SG_P2 = SG.p2[SG.jt];
const TOOLS: [string, string, string][] = [
  ['tokens', `${TOKENS} tokens`, COL.blu], ['bag of words', `6 × ${VOCAB.length} counts`, COL.teal], ['tf-idf', `great, doc 2: ${n3(TF_EX[2].tfidf)}`, COL.vio], ['bigram LM', `P = ${n4(PA)}`, COL.org], ['smoothing', `ppl ${n2(PPL_C_)}`, COL.red], ['naive Bayes', `${Math.round(NB_POST.pos * 100)}% positive`, COL.grn],
  ['co-occurrence', `cos ${n2(sim('great', 'loved'))}`, COL.blu], ['skip-gram', `p ${n3(SG_P1)} → ${n3(SG_P2)}`, COL.vio], ['BPE', `${BPE_NEW} = ${BPE_SEG.final.join(' + ')}`, COL.org], ['HMM tagger', VIT.path.map((t) => TAGS[t]).join(' '), COL.teal], ['span F1', n2(NER.f1), COL.red], ['classifier F1', n2(CONF.f1), COL.grn]];
function Board() {
  const t = useRow().t;
  return (
    <group>
      {TOOLS.map(([a, b, c], i) => {
        const col = i % 3, row = Math.floor(i / 3), x = -4.0 + col * 2.35, y = 1.45 - row * 0.8;
        return t >= 0.3 + i * 0.35 ? <group key={a}><Node x={x} y={y} w={2.15} h={0.62} color={c} fill="#ffffff" /><Label position={[x, y + 0.14, 0.2]} size={0.125} color={c}>{a}</Label><Label position={[x, y - 0.14, 0.2]} size={0.105} color="#475569">{b}</Label></group> : null;
      })}
      <Label position={[-1.55, -1.85, 0.1]} size={0.12} color={COL.slate}>every number comes from the six-sentence corpus</Label>
    </group>
  );
}
export function BoardMovie() {
  return <Mv<BD> keys={['board']} dur={{ board: 6 }} cap={{ board: 'Twelve classical tools, one corpus' }} names={{ board: 'the toolbox' }} render={() => <Board />} />;
}
void AT; void Chips; void BPE_WORDS; void NER; void n4;
