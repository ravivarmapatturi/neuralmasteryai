/** Classical NLP story movies, part 2: smoothing and perplexity, naive Bayes, co-occurrence embeddings, one skip-gram step. */
import { AT, Arr, Seg, Card, Cap, Chips, COL, DUR, HBars, Label, Mv, Node, Tbl, n2, sp, useRow, sci } from './CnlpKit';
import {
  CLS, COOC_ROW, CTOT, DOCS, HELD, LABEL, LM_C, LM_D, LM_UNSEEN, N, NB_H, NB_HAND, NB_POST, NEIGH, PAIRS_SHOWN, PD, PC, PPL_C, PPL_D, PPL_UNIFORM, PRIOR, SG, SG_PAIRS, SG_LR, SG_U, SG_V, SG_WORDS,
  SIMS, V, VLM, VOCAB, WCOUNT, cB, cU, dot, n3, n4, norm, pw, sim, vi,
} from './cnlpStoryData';

/* ================= 5. smoothing and perplexity ================= */
type SK = 'add1' | 'ppl' | 'compare';
const rowsAdd = () => [
  `add 1 to every count; ${VLM} words`,
  `P(film|the) = (0+1)/(${cU('the')}+${VLM}) = ${n3(LM_C[1].p)}`,
  `P(was|film) = (0+1)/(${cU('film')}+${VLM}) = ${n3(LM_C[2].p)}`,
  `P(great|was) = (1+1)/(${cU('was')}+${VLM}) = ${n3(LM_C[3].p)}`,
  `P(the|<s>) = ${n3(LM_C[0].p)}, P(</s>|great) = ${n3(LM_C[4].p)}`,
  <>{'product = '}{sp(COL.blu, sci(PC))}</>,
  'not 0 any more: it can be scored'];
function SmAdd() {
  const { on } = useRow();
  const items = LM_C.map((r) => ({ label: `${r.a} → ${r.b}`, v: r.p, text: n3(r.p), color: r.c ? COL.blu : COL.org }));
  return (
    <group>
      <Chips words={['<s>', ...LM_UNSEEN, '</s>']} x={-4.8} y={1.5} color={COL.slate} size={0.11} />
      <HBars x={-4.8} top={1.0} w={5.2} items={items} max={0.18} bh={0.3} gap={0.16} size={0.12} labW={1.55} show={(i) => (on(Math.min(1 + i, 4)) ? 1 : 0)} />
      {on(5) && <Cap y={-1.3} x={-1.9} size={0.12}>orange: pairs never seen, now a small share</Cap>}
    </group>
  );
}
const rowsPpl = () => [
  `P = ${sci(PC)}, over ${LM_C.length} tokens`,
  `ppl = P^(−1/${LM_C.length})`,
  `    = (${sci(PC)})^(−0.2)`,
  <>{'    = '}{sp(COL.blu, n2(PPL_C))}</>,
  `guessing blindly: ${PPL_UNIFORM}`,
  `seen sentence (the plot was great): ${n2(PPL_D)}`,
  'lower perplexity = less surprised'];
function SmPpl() {
  const { on } = useRow();
  return (
    <group>
      <Cap y={1.5} x={-1.9} size={0.13}>average surprise per token, as “how many equally likely choices”</Cap>
      <HBars x={-4.8} top={0.9} w={6.0} items={[
        { label: 'seen sentence', v: PPL_D, text: n2(PPL_D), color: COL.grn }, { label: 'new sentence', v: PPL_C, text: n2(PPL_C), color: COL.blu }, { label: 'blind guess', v: PPL_UNIFORM, text: String(PPL_UNIFORM), color: COL.slate }]}
      max={14} bh={0.38} gap={0.25} size={0.13} labW={1.35} show={(i) => (on(i === 0 ? 5 : i === 1 ? 3 : 4) ? 1 : 0)} />
    </group>
  );
}
const rowsCmp = () => ['add-one is the simplest fix', 'it takes mass from seen pairs', `"the" row: plot ${n2(cB('the', 'plot') / cU('the'))} → ${n2((cB('the', 'plot') + 1) / (cU('the') + VLM))}`, 'better: back off to shorter n-grams', 'or learn the next word: embeddings'];
function SmCmp() {
  const { on } = useRow();
  const ws = [...VOCAB, '</s>'], row = (f: (w: string) => number) => ws.map(f);
  const mle = row((w) => cB('the', w) / cU('the')), add = row((w) => (cB('the', w) + 1) / (cU('the') + VLM));
  const x0 = -4.7, cw = 0.44;
  return (
    <group>
      <Cap y={1.6} x={-1.9} size={0.12}>probability of each word after “the”</Cap>
      {ws.map((w, i) => (
        <group key={w}>
          <Label position={[x0 + (i + 0.5) * cw, -1.42 - (i % 2) * 0.14, 0.06]} size={0.078} color="#334155">{w}</Label>
          {on(1) && <Bar x={x0 + (i + 0.5) * cw} v={mle[i]} c={COL.slate} dx={-0.09} />}
          {on(2) && <Bar x={x0 + (i + 0.5) * cw} v={add[i]} c={COL.blu} dx={0.09} />}
        </group>
      ))}
      {on(1) && <Cap y={1.3} x={-3.0} size={0.11} color={COL.slate}>grey: counts only</Cap>}
      {on(2) && <Cap y={1.3} x={-0.9} size={0.11} color={COL.blu}>blue: add one</Cap>}
    </group>
  );
}
const Bar = ({ x, v, c, dx }: { x: number; v: number; c: string; dx: number }) => <group><Node x={x + dx} y={-1.2 + (v * 2.4) / 2} w={0.14} h={Math.max(0.01, v * 2.4)} color={c} fill={c} size={0.01} /></group>;
export function SmoothMovie() {
  return <Mv<SK> keys={['add1', 'ppl', 'compare']} dur={{ add1: DUR(rowsAdd().length), ppl: DUR(rowsPpl().length), compare: DUR(rowsCmp().length) }}
    cap={{ add1: '1 · Add one to every count', ppl: '2 · Perplexity of the new sentence', compare: '3 · What smoothing does to a row' }}
    names={{ add1: '1 add-one', ppl: '2 perplexity', compare: '3 the row' }}
    render={(k) => (k === 'add1' ? <><Card rows={rowsAdd()} title="add-one smoothing" /><SmAdd /></> : k === 'ppl' ? <><Card rows={rowsPpl()} title="perplexity, by hand" tone="violet" /><SmPpl /></> : <><Card rows={rowsCmp()} title="before and after" tone="teal" /><SmCmp /></>)} />;
}

/* ================= 6. naive Bayes ================= */
type NK = 'counts' | 'score' | 'post';
const rowsNbCount = () => [
  `${N / 2} positive, ${N / 2} negative sentences`,
  `pos tokens ${CTOT.pos}, neg ${CTOT.neg}, ${V} words`,
  `"great": pos ${WCOUNT.pos[vi('great')]}, neg ${WCOUNT.neg[vi('great')]}`,
  <>{`P(great|pos) = (${WCOUNT.pos[vi('great')]}+1)/(${CTOT.pos}+${V}) = `}{sp(COL.grn, n2(pw('great', 'pos')))}</>,
  <>{`P(great|neg) = (${WCOUNT.neg[vi('great')]}+1)/(${CTOT.neg}+${V}) = `}{sp(COL.red, n2(pw('great', 'neg')))}</>,
  'the +1 keeps unseen pairs above 0'];
function NbCount() {
  const { on } = useRow(), ws = ['great', 'plot', 'slow', 'boring'];
  return (
    <group>
      <Tbl x={-4.2} top={1.4} cw={[0.9, 0.9, 0.9, 0.9, 0.9]} ch={0.36} size={0.13} head={['word', 'in pos', 'in neg', 'P(w|pos)', 'P(w|neg)']}
        rows={ws.map((w) => [w, WCOUNT.pos[vi(w)], WCOUNT.neg[vi(w)], n2(pw(w, 'pos')), n2(pw(w, 'neg'))])}
        fill={(_, j) => (j === 1 || j === 3 ? '#dcfce7' : j === 2 || j === 4 ? '#fee2e2' : '#f8fafc')} show={(i) => on(2 + (i === 0 ? 0 : 3))} />
      {on(5) && <Cap y={-0.3} x={-1.9} size={0.125}>each word votes for a class, with a smoothed rate</Cap>}
    </group>
  );
}
const T = (c: 'pos' | 'neg') => NB_H[c].terms;
const rowsNbScore = () => [
  `test: ${NB_HAND.join(' ')}`,
  `"but": not in training, skipped`,
  `prior ln(½) = ${n2(NB_H.pos.lp)}`,
  `pos: ${T('pos').map((t) => n2(t.lg)).join(' ')}`,
  `neg: ${T('neg').map((t) => n2(t.lg)).join(' ')}`,
  <>{`pos total ${n2(NB_H.pos.total)}`}</>,
  <>{`neg total ${n2(NB_H.neg.total)}`}</>,
  <>{'higher wins: '}{sp(COL.grn, 'positive')}</>];
function NbScore() {
  const { on } = useRow();
  const lab = (c: 'pos' | 'neg') => ['prior', ...T(c).map((t) => t.w)];
  return (
    <group>
      <Chips words={NB_HAND} x={-3.5} y={1.55} color={COL.blu} />
      {(['pos', 'neg'] as const).map((c, r) => (
        <group key={c}>
          <Label position={[-4.6, 0.7 - r * 1.05, 0.1]} size={0.15} color={c === 'pos' ? COL.grn : COL.red}>{c}</Label>
          <Tbl x={-4.1} top={0.88 - r * 1.05} cw={0.8} ch={0.34} size={0.12} head={lab(c)} rows={[[NB_H[c].lp, ...T(c).map((t) => t.lg)].map((v) => n2(v))]} fill={() => (c === 'pos' ? '#dcfce7' : '#fee2e2')} show={() => on(c === 'pos' ? 3 : 4)} />
          {on(c === 'pos' ? 5 : 6) && <Label position={[-0.5, 0.7 - r * 1.05, 0.1]} size={0.14} color="#0f172a">{`= ${n2(NB_H[c].total)}`}</Label>}
        </group>
      ))}
      {on(7) && <Cap y={-1.5} x={-1.9} size={0.125}>add logs, because multiplying many small numbers underflows</Cap>}
    </group>
  );
}
const rowsNbPost = () => [
  `ln gap = ${n2(NB_H.pos.total - NB_H.neg.total)}`,
  `e^gap = ${n2(Math.exp(NB_H.pos.total - NB_H.neg.total))} : 1`,
  `P(pos) = ${n2(NB_POST.pos)}, P(neg) = ${n2(NB_POST.neg)}`,
  'a close call: "great" vs "slow"',
  'the "naive" part: words independent',
  'link: naive Bayes lesson'];
function NbPost() {
  const { on } = useRow();
  return (
    <group>
      <Cap y={1.4} x={-1.9} size={0.13}>{`probability of each class for “${NB_HAND.join(' ')}”`}</Cap>
      <HBars x={-4.8} top={0.8} w={6.0} items={[{ label: 'positive', v: NB_POST.pos, text: n2(NB_POST.pos), color: COL.grn }, { label: 'negative', v: NB_POST.neg, text: n2(NB_POST.neg), color: COL.red }]} max={1} bh={0.42} gap={0.3} size={0.14} labW={1.1} show={() => (on(2) ? 1 : 0)} />
      {on(3) && <Cap y={-0.6} x={-1.9} size={0.125}>one strong word each way: the model barely prefers positive</Cap>}
    </group>
  );
}
export function NbMovie() {
  return <Mv<NK> keys={['counts', 'score', 'post']} dur={{ counts: DUR(rowsNbCount().length), score: DUR(rowsNbScore().length), post: DUR(rowsNbPost().length) }}
    cap={{ counts: '1 · How often each class uses a word', score: '2 · Score a new sentence', post: '3 · From scores to probabilities' }}
    names={{ counts: '1 word rates', score: '2 score', post: '3 probability' }}
    render={(k) => (k === 'counts' ? <><Card rows={rowsNbCount()} title="word rates per class" tone="green" /><NbCount /></> : k === 'score' ? <><Card rows={rowsNbScore()} title="log score per class" /><NbScore /></> : <><Card rows={rowsNbPost()} title="class probabilities" tone="violet" /><NbPost /></>)} />;
}

/* ================= 7. co-occurrence embeddings ================= */
type EK = 'window' | 'cos' | 'rank';
const A = 'great', Bw = 'loved';
const va = COOC_ROW(A), vb = COOC_ROW(Bw), nz = VOCAB.map((w, j) => ({ w, j })).filter((o) => va[o.j] || vb[o.j]);
const rowsWin = () => [`"${A}" has neighbours:`, ...[...new Set(NEIGH(A))].map((w) => `  ${w} × ${NEIGH(A).filter((x) => x === w).length}`), `"${Bw}" has neighbours:`, ...[...new Set(NEIGH(Bw))].map((w) => `  ${w} × ${NEIGH(Bw).filter((x) => x === w).length}`), 'each word = a row of counts'];
function EmWin() {
  const { on } = useRow();
  return (
    <group>
      {[A, Bw].map((w, r) => (
        <group key={w}>
          <Label position={[-4.65, 1.35 - r * 1.2, 0.1]} size={0.14} color={r ? COL.org : COL.blu}>{w}</Label>
          <Tbl x={-4.2} top={1.5 - r * 1.2} cw={0.42} ch={0.36} size={0.11} head={VOCAB} headSize={0.07} rows={[COOC_ROW(w)]} fill={(_, j) => (COOC_ROW(w)[j] ? (r ? '#fed7aa' : '#bfdbfe') : '#f8fafc')} show={() => on(r ? 4 : 1)} color={(_, j) => (COOC_ROW(w)[j] ? '#0f172a' : '#cbd5e1')} />
        </group>
      ))}
      {on(6) && <Cap y={-1.0} x={-1.9} size={0.125}>neighbour counts within one word, left or right</Cap>}
    </group>
  );
}
const dt = nz.filter((o) => va[o.j] && vb[o.j]);
const rowsCosE = () => [
  `${A} = (${nz.map((o) => va[o.j]).join(',')})`,
  `${Bw} = (${nz.map((o) => vb[o.j]).join(',')})`,
  `on: ${nz.map((o) => o.w).join(' ')}`,
  `dot = ${dt.map((o) => `${va[o.j]}×${vb[o.j]}`).join(' + ')} = ${dot(va, vb)}`,
  `|${A}| = √${dot(va, va)} = ${n2(norm(va))}`,
  `|${Bw}| = √${dot(vb, vb)} = ${n2(norm(vb))}`,
  <>{`cos = ${dot(va, vb)}/(${n2(norm(va))}×${n2(norm(vb))}) = `}{sp(COL.blu, n2(sim(A, Bw)))}</>];
function EmCos() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.55} top={1.5} cw={0.62} ch={0.34} size={0.12} head={nz.map((o) => o.w)} headSize={0.09} side={[A, Bw]} rows={[nz.map((o) => va[o.j]), nz.map((o) => vb[o.j])]}
        fill={(i, j) => (va[nz[j].j] && vb[nz[j].j] ? '#bbf7d0' : i ? '#ffedd5' : '#dbeafe')} show={() => on(2)} />
      {on(3) && <Cap y={0.6} x={-1.9} size={0.115} color={COL.grn}>green: words both have beside them (dot product only counts these)</Cap>}
      {on(6) && <Cap y={0.1} x={-1.9} size={0.15} color={COL.blu}>{`similarity ${n2(sim(A, Bw))}`}</Cap>}
      {on(6) && <Cap y={-0.4} x={-1.9} size={0.115}>1 = same direction, 0 = nothing in common</Cap>}
    </group>
  );
}
const rowsRank = () => ['all pairs scored the same way', ...SIMS.slice(0, 4).map((s) => `${s.a} · ${s.b}: ${n2(s.s)}`), ...PAIRS_SHOWN.slice(0, 1).map((p) => `${p[0]} · ${p[1]}: ${n2(sim(p[0], p[1]))}`), 'only 26 tokens: mostly noise'];
function EmRank() {
  const { on } = useRow();
  const show = [...SIMS.slice(0, 5), ...PAIRS_SHOWN.slice(0, 1).map((p) => ({ a: p[0], b: p[1], s: sim(p[0], p[1]) }))];
  return (
    <group>
      <Cap y={1.6} x={-1.9} size={0.12}>cosine of co-occurrence rows, six sentences</Cap>
      <HBars x={-4.8} top={1.25} w={6.0} items={show.map((s, i) => ({ label: `${s.a} · ${s.b}`, v: s.s, text: n2(s.s), color: i === 5 ? COL.red : COL.blu }))} max={1} bh={0.28} gap={0.14} size={0.12} labW={1.5} show={(i) => (on(1 + Math.min(i, 4)) ? 1 : 0)} />
      {on(6) && <Cap y={-1.45} x={-1.9} size={0.115}>words sharing neighbours land close: here by syntax as much as by meaning</Cap>}
    </group>
  );
}
export function EmbedMovie() {
  return <Mv<EK> keys={['window', 'cos', 'rank']} dur={{ window: DUR(rowsWin().length), cos: DUR(rowsCosE().length), rank: DUR(rowsRank().length) }}
    cap={{ window: '1 · A word is the company it keeps', cos: '2 · Compare two words', rank: '3 · All pairs, ranked' }}
    names={{ window: '1 neighbours', cos: '2 cosine', rank: '3 ranking' }}
    render={(k) => (k === 'window' ? <><Card rows={rowsWin()} title="neighbour counts" tone="teal" /><EmWin /></> : k === 'cos' ? <><Card rows={rowsCosE()} title="cosine, by hand" /><EmCos /></> : <><Card rows={rowsRank()} title="most similar pairs" tone="violet" /><EmRank /></>)} />;
}

/* ================= 8. skip-gram ================= */
type GK = 'pairs' | 'score' | 'update';
const rowsPairs = () => ['window 1 over: the plot was great', ...SG_PAIRS.slice(0, 4).map((p, i) => `pair ${i + 1}: (${p[0]}, ${p[1]})`), `... ${SG_PAIRS.length} pairs`, 'task: given the centre, guess the neighbour', 'we follow (was, great), pair 5'];
function SgPairs() {
  const { on } = useRow(), ws = ['the', 'plot', 'was', 'great'], xs = ws.map((_, i) => -4.2 + i * 1.3);
  return (
    <group>
      {ws.map((w, i) => <Node key={w} x={xs[i]} y={1.4} w={0.95} h={0.38} label={w} color={w === 'was' && on(5) ? COL.org : COL.blu} size={0.14} />)}
      {SG_PAIRS.map(([c, o], i) => {
        if (!(i < 4 ? on(1 + i) : on(5))) return null;
        const ci = ws.indexOf(c), oi = ws.indexOf(o), y = 0.95 - 0.2 * i, col = c === 'was' && o === 'great' ? COL.org : COL.slate;
        return (
          <group key={i}>
            <Seg a={[xs[ci], 1.2]} b={[xs[ci], y]} color={col} width={1.4} z={0.05} />
            <Arr a={[xs[ci], y]} b={[xs[oi], y]} color={col} width={1.8} />
            <Label position={[(xs[ci] + xs[oi]) / 2, y + 0.09, 0.1]} size={0.085} color="#334155">{String(i + 1)}</Label>
          </group>
        );
      })}
      {on(1) && <Cap y={-0.4} x={-1.9} size={0.12}>each numbered arrow: centre word → a word beside it</Cap>}
      {on(7) && <Cap y={-0.85} x={-1.9} size={0.12} color={COL.org}>pair 5, centre “was”, target “great”: the one we train on</Cap>}
    </group>
  );
}
const f = (v: number[]) => `(${v.map((x) => n2(x)).join(', ')})`;
const rowsSgScore = () => [
  <>{'u(was) = '}{sp(COL.org, f(SG.u))}</>,
  ...SG_WORDS.map((w, j) => `${w} ${f(SG_V[w])}·u = ${n2(SG.z[j])}`),
  `e^z summed = ${n2(SG.sumE)}`,
  <>{`P(great|was) = ${n2(SG.e[SG.jt])}/${n2(SG.sumE)} = `}{sp(COL.blu, n3(SG.p[SG.jt]))}</>];
function SgScore() {
  const { on } = useRow();
  return (
    <group>
      <Cap y={1.55} x={-1.9} size={0.125}>score of every word as the neighbour of “was”</Cap>
      <HBars x={-4.8} top={1.2} w={5.4} items={SG_WORDS.map((w, j) => ({ label: w, v: SG.p[j], text: n3(SG.p[j]), color: j === SG.jt ? COL.org : COL.slate }))} max={0.5} bh={0.26} gap={0.1} size={0.13} labW={0.95} show={(i) => (on(8) ? 1 : on(1 + i) ? 0.35 : 0)} />
      {on(8) && <Cap y={-1.15} x={-1.9} size={0.115}>nearly flat: the vectors have not learned anything yet</Cap>}
    </group>
  );
}
const rowsSgUp = () => [
  `error = P − target, "great" is 1`,
  `great: ${n3(SG.p[SG.jt])} − 1 = ${n3(SG.err[SG.jt])}`,
  `grad u = Σ error × v = ${f(SG.gu)}`,
  `u(was) − ${SG_LR} × grad`,
  <>{'new u = '}{sp(COL.org, f(SG.u2))}</>,
  `each v moves too: v − ${SG_LR}·error·u`,
  <>{`P(great|was): ${n3(SG.p[SG.jt])} → `}{sp(COL.blu, n3(SG.p2[SG.jt]))}</>,
  `loss ${n3(SG.loss)} → ${n3(SG.loss2)}`];
function SgUp() {
  const { on } = useRow();
  return (
    <group>
      <Cap y={1.55} x={-1.9} size={0.125}>chance of each neighbour, before and after one step</Cap>
      <HBars x={-4.8} top={1.2} w={6.0} items={SG_WORDS.flatMap((w, j) => [{ label: `${w} before`, v: SG.p[j], text: n3(SG.p[j]), color: '#cbd5e1' }, { label: `${w} after`, v: SG.p2[j], text: n3(SG.p2[j]), color: j === SG.jt ? COL.org : COL.blu }])}
        max={0.5} bh={0.17} gap={0.06} size={0.095} labW={1.2} show={(i) => (on(i % 2 ? 6 : 1) ? 1 : 0)} />
    </group>
  );
}
export function SkipMovie() {
  return <Mv<GK> keys={['pairs', 'score', 'update']} dur={{ pairs: DUR(rowsPairs().length), score: DUR(rowsSgScore().length), update: DUR(rowsSgUp().length) }}
    cap={{ pairs: '1 · Make training pairs', score: '2 · Score every neighbour', update: '3 · One gradient step' }}
    names={{ pairs: '1 pairs', score: '2 score', update: '3 update' }}
    render={(k) => (k === 'pairs' ? <><Card rows={rowsPairs()} title="skip-gram pairs" tone="teal" /><SgPairs /></> : k === 'score' ? <><Card rows={rowsSgScore()} title="softmax over 6 words" /><SgScore /></> : <><Card rows={rowsSgUp()} title="update the vector" tone="violet" /><SgUp /></>)} />;
}
void AT; void CLS; void DOCS; void HELD; void LABEL; void LM_D; void PD; void PPL_D; void PRIOR; void n4; void SG_U;
