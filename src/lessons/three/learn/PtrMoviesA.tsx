/**
 * LLM pretraining story movies, part 1: clean the corpus, pack it into rows, count tokens per step, the learning-rate schedule.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: ptrStoryData.ts.
 */
import {
  ACC, ACC_MEANS, ACC_TRUE, ACC_WRONG, AFTER_EXACT, AFTER_NEAR, BS, DOCS, DOC_HASH, EXACT_KEEP, FUNNEL, HASH_MOD, J_CAT, J_TEA, LR, LR_PTS, MICRO_TOK, NEAR_T, PK_BIG, PK_DOCS, PK_PACK_UTIL, PK_PAD_ROWS,
  PK_PAD_UTIL, PK_PRED, PK_ROWS, PK_STREAM, PK_T, PK_TOTAL, QDOCS, QUAL, Q_LETTERS, Q_MIN_WORDS, Q_PASS, Q_UNIQUE, SEQS_PER_STEP, SHIFT, STEPS_TOTAL, TOKENS_TOTAL, TOK_PER_STEP, c, cosArg, lrAt, norm, nz, pc, sci, wordSums,
} from './ptrStoryData';
import { Axes, Bars, Card, Cell, Chain, COL, DOC_COL, FILL, Label, Mv, Note, Poly, R, Seg, Strip, TINT, Tab, bx, by, dur, tf, tt, useRow, useSceneTime, type Bx } from './PtrKit';

/* ================= 1. clean the corpus ================= */
type C1 = 'hash' | 'near' | 'filter' | 'funnel';
function C1Hash() {
  const s = useRow();
  const w0 = wordSums(DOCS[0]);
  return (
    <group>
      <Note y={1.78}>six toy documents; hash = letters added up, mod 97</Note>
      <Tab x={-4.75} top={1.35} cols={['hash', 'kept']} lw={2.8} cw={0.6} ch={0.34} show={(i) => s(i + 1)}
        rows={DOCS.map((d, i) => ({ label: `${i + 1} ${d}`, cells: [{ t: String(DOC_HASH[i]), fill: DOC_HASH.filter((h) => h === DOC_HASH[i]).length > 1 ? FILL.amb : FILL.neu }, tf(EXACT_KEEP[i])] }))} />
      {s(7) && <Label position={[-4.75, -0.95, 0.1]} size={0.12} color={COL.red} anchorX="left">same hash, then compare the cleaned text: equal means drop</Label>}
      <Card title="hash one document" rows={[`doc 1: ${w0.length} words, letters a=1 … z=26`, `${w0.join(' + ')} = ${w0.reduce((a, b) => a + b, 0)}`, `${w0.reduce((a, b) => a + b, 0)} mod ${HASH_MOD} = ${DOC_HASH[0]}`, `doc 4, cleaned to the same words: ${DOC_HASH[3]}`, `doc 2 and doc 6 clean to one text: ${DOC_HASH[1]}, ${DOC_HASH[5]}`, 'equal hash, equal text: keep the first only', 'this toy hash ignores order, so it can collide', `kept: docs ${AFTER_EXACT.map((i) => i + 1).join(', ')}`]} />
    </group>
  );
}
function C1Near() {
  const s = useRow();
  const A = norm(DOCS[0]).split(' '), B = norm(DOCS[4]).split(' ');
  const both = (w: string) => A.includes(w) && B.includes(w);
  const uni = [...new Set([...A, ...B])];
  return (
    <group>
      <Note y={1.78}>doc 1 and doc 5 differ by one word</Note>
      <Label position={[-4.75, 1.3, 0.1]} size={0.12} color={COL.slate} anchorX="left">doc 1 words</Label>
      <Strip x={-3.6} y={1.3} w={0.62} h={0.3} items={A.map((w) => ({ t: w, fill: both(w) ? TINT[2] : TINT[1] }))} show={() => s(1)} />
      <Label position={[-4.75, 0.75, 0.1]} size={0.12} color={COL.slate} anchorX="left">doc 5 words</Label>
      <Strip x={-3.6} y={0.75} w={0.62} h={0.3} items={B.map((w) => ({ t: w, fill: both(w) ? TINT[2] : TINT[0] }))} show={() => s(1)} />
      {s(3) && <Label position={[-4.75, 0.1, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`green: in both sets (${J_CAT.inter})`}</Label>}
      {s(4) && <Label position={[-4.75, -0.3, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`all different words in either set (${J_CAT.union}): ${uni.join(' ')}`}</Label>}
      {s(6) && <Label position={[-4.75, -0.9, 0.14]} size={0.16} color={COL.red} anchorX="left">{`${J_CAT.inter} / ${J_CAT.union} = ${nz(J_CAT.j, 3)}  is above ${NEAR_T}: drop doc 5`}</Label>}
      <Card title="word overlap (Jaccard)" tone="violet" rows={[`doc 1: ${J_CAT.a} different words`, `doc 5: ${J_CAT.b} different words`, `in both: ${J_CAT.inter}`, `in either: ${J_CAT.union}`, `${J_CAT.inter} / ${J_CAT.union} = ${nz(J_CAT.j, 3)}`, `threshold ${NEAR_T} (assumed): near-duplicate`, `doc 3 (tea) against doc 1: ${J_TEA.inter} / ${J_TEA.union} = ${nz(J_TEA.j, 0)}`, `kept after both passes: docs ${AFTER_NEAR.map((i) => i + 1).join(', ')}`]} />
    </group>
  );
}
function C1Filter() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>three rules (assumed), checked on six documents</Note>
      <Tab x={-4.75} top={1.35} cols={['words', 'letters', 'unique', 'keep']} lw={2.1} cw={0.7} ch={0.34} show={(i) => s(i + 1)}
        rows={QDOCS.map((d, i) => ({ label: d.length > 20 ? `${d.slice(0, 18)}…` : d, cells: [
          { t: String(QUAL[i].words), fill: QUAL[i].okWords ? FILL.ok : FILL.bad }, { t: pc(QUAL[i].letters, 0), fill: QUAL[i].okLetters ? FILL.ok : FILL.bad },
          { t: pc(QUAL[i].uniq, 0), fill: QUAL[i].okUniq ? FILL.ok : FILL.bad }, tf(QUAL[i].pass)] }))} />
      <Card title="score two documents" tone="amber" rows={[`"click here …": ${QUAL[1].words} words, ${QUAL[1].nUniq} different`, `${QUAL[1].nUniq} / ${QUAL[1].words} = ${pc(QUAL[1].uniq, 0)}, under ${pc(Q_UNIQUE, 0)}: reject`, `"water boils at 100 degrees": ${QUAL[4].words} words`, `letters ${QUAL[4].nLetters} of ${QUAL[4].nChars} marks = ${pc(QUAL[4].letters, 0)}: ok`, `${QUAL[4].nUniq} / ${QUAL[4].words} different = ${pc(QUAL[4].uniq, 0)}: ok`, `${Q_PASS} of ${QDOCS.length} documents pass all three`, `rules (assumed): ${Q_MIN_WORDS}+ words, ${pc(Q_LETTERS, 0)}+ letters, ${pc(Q_UNIQUE, 0)}+ unique`, 'blind spot: a good table of numbers fails']} />
    </group>
  );
}
function C1Funnel() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>per 1,000 crawled documents (shares kept assumed)</Note>
      <Bars x0={-2.9} top={1.25} gap={0.5} W={2.4} max={1000} show={(i) => s(i * 2 + 1)} items={FUNNEL.map((f, i) => ({ label: f.n, v: f.left, color: [COL.slate, COL.blu, COL.vio, COL.grn][i], text: c(f.left) }))} />
      <Card title="what is left to train on" tone="green" rows={['crawl: 1,000 documents', `exact copies: keep ${pc(FUNNEL[1].keep, 0)} → ${c(FUNNEL[1].left)}`, `near copies: keep ${pc(FUNNEL[2].keep, 0)} → ${c(FUNNEL[2].left)}`, `quality rules: keep ${pc(FUNNEL[3].keep, 0)} → ${c(FUNNEL[3].left)}`, `${pc(FUNNEL[3].left / 1000, 0)} of the crawl is training data`, 'at scale: MinHash estimates the overlap', 'tests are removed too (decontamination)']} />
    </group>
  );
}
export function CleanMovie() {
  return <Mv<C1> keys={['hash', 'near', 'filter', 'funnel']} dur={{ hash: dur(8), near: dur(8), filter: dur(8), funnel: dur(7) }}
    cap={{ hash: '1 · Exact copies: hash, then compare', near: '2 · Near copies: one changed word', filter: '3 · Quality rules on six documents', funnel: '4 · What survives a whole crawl' }} names={{ hash: '1 exact copies', near: '2 near copies', filter: '3 quality rules', funnel: '4 the funnel' }}
    render={(k) => (k === 'hash' ? <C1Hash /> : k === 'near' ? <C1Near /> : k === 'filter' ? <C1Filter /> : <C1Funnel />)} />;
}

/* ================= 2. pack ================= */
type P2 = 'hand' | 'rows' | 'shift';
const cellsOf = (rows: number, x: number, top: number, sz: number, fill: (r: number, k: number) => string, show: (r: number) => boolean) => (
  <group>{Array.from({ length: rows }, (_, r) => show(r) && Array.from({ length: PK_T }, (_, k) => <Cell key={`${r}-${k}`} x={x + (k + 0.5) * sz} y={top - (r + 0.5) * sz} w={sz} h={sz} fill={fill(r, k)} />))}</group>
);
function P2Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>five documents, cut into rows of 8 tokens</Note>
      <Chain y={1.2} x0={-4.7} w={0.82} gap={0.05} items={PK_DOCS.map((d, i) => `doc ${i + 1}: ${d}`)} show={(i) => s(i)} colors={DOC_COL} />
      {s(5) && <Label position={[-4.75, 0.55, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`${PK_DOCS.join(' + ')} = ${PK_TOTAL} tokens in one stream`}</Label>}
      {s(6) && <Label position={[-4.75, 0.1, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`rows of ${PK_T}: ceil(${PK_TOTAL} / ${PK_T}) = ${PK_ROWS} rows, ${PK_ROWS * PK_T} slots`}</Label>}
      {s(7) && <Label position={[-4.75, -0.35, 0.14]} size={0.15} color={COL.red} anchorX="left">{`${PK_TOTAL} / ${PK_ROWS * PK_T} = ${pc(PK_PACK_UTIL, 2)} used, against ${pc(PK_PAD_UTIL, 0)} padded`}</Label>}
      <Card title="count the rows" rows={['an end marker closes each document', `tokens: ${PK_DOCS.join(' + ')} = ${PK_TOTAL}`, `packed: ceil(${PK_TOTAL} / ${PK_T}) = ${PK_ROWS} rows (${PK_ROWS * PK_T} slots)`, `${PK_ROWS * PK_T - PK_TOTAL} slots are padding`, `one document per row: ${PK_PAD_ROWS} rows (${PK_PAD_ROWS * PK_T} slots)`, `padded use: ${PK_TOTAL} / ${PK_PAD_ROWS * PK_T} = ${pc(PK_PAD_UTIL, 0)}`, `packed use: ${PK_TOTAL} / ${PK_ROWS * PK_T} = ${pc(PK_PACK_UTIL, 2)}`, 'tokens are words here; real models use pieces']} />
    </group>
  );
}
function P2Rows() {
  const s = useRow();
  const sz = 0.33;
  const padFill = (r: number, k: number) => (k < Math.min(PK_DOCS[r], PK_T) ? TINT[r] : '#e2e8f0');
  const packFill = (r: number, k: number) => { const i = r * PK_T + k; return i < PK_STREAM.length ? TINT[PK_STREAM[i].doc] : '#e2e8f0'; };
  return (
    <group>
      <Note y={1.78}>one cell is one token; grey cells are padding</Note>
      <Label position={[-4.7, 1.38, 0.1]} size={0.12} color={COL.slate} anchorX="left">one document per row</Label>
      {cellsOf(PK_PAD_ROWS, -4.7, 1.25, sz, padFill, (r) => s(r))}
      <Label position={[-1.7, 1.38, 0.1]} size={0.12} color={COL.slate} anchorX="left">packed</Label>
      {cellsOf(PK_ROWS, -1.7, 1.25, sz, packFill, (r) => s(r + 1))}
      {PK_STREAM.map((q, i) => q.eos && s(Math.floor(i / PK_T) + 1) && <R key={i} x={-1.7 + (i % PK_T) * sz + sz - 0.06} y={1.25 - (Math.floor(i / PK_T) + 1) * sz + 0.03} w={0.04} h={sz - 0.06} color={COL.ink} z={0.1} />)}
      {s(6) && <Label position={[-4.7, -0.5, 0.14]} size={0.14} color={COL.red} anchorX="left">{`${pc(PK_PAD_UTIL, 0)} useful`}</Label>}
      {s(6) && <Label position={[-1.7, -0.5, 0.14]} size={0.14} color={COL.grn} anchorX="left">{`${pc(PK_PACK_UTIL, 2)} useful`}</Label>}
      <Card title="same tokens, fewer rows" tone="green" rows={['black bars mark the end of a document', `padded: ${PK_PAD_ROWS} rows, ${PK_PAD_ROWS * PK_T - PK_TOTAL} slots wasted`, `packed: ${PK_ROWS} rows, ${PK_ROWS * PK_T - PK_TOTAL} slots wasted`, `the same job costs ${PK_PAD_ROWS} rows against ${PK_ROWS}`, `at 2,048 wide, 3 docs of 300, 500, 1,100:`, `${c(PK_BIG.tot)} tokens → ${pc(PK_BIG.packed, 1)} packed, ${pc(PK_BIG.padded, 1)} padded`, 'a doc may start mid-row or be cut by the row', 'mask attention at the end marker if you can']} />
    </group>
  );
}
function P2Shift() {
  const s = useRow();
  const n = SHIFT.length;
  return (
    <group>
      <Note y={1.78}>each token is predicted from the ones before it</Note>
      <Label position={[-4.75, 1.3, 0.1]} size={0.12} color={COL.slate} anchorX="left">row</Label>
      <Strip x={-4.0} y={1.3} w={0.75} h={0.32} items={SHIFT.map((t) => ({ t, fill: TINT[0] }))} show={() => s(1)} />
      <Label position={[-4.75, 0.55, 0.1]} size={0.12} color={COL.slate} anchorX="left">input</Label>
      <Strip x={-4.0} y={0.55} w={0.75} h={0.32} items={SHIFT.slice(0, n - 1).map((t) => ({ t, fill: TINT[0] }))} show={() => s(2)} />
      <Label position={[-4.75, 0.1, 0.1]} size={0.12} color={COL.slate} anchorX="left">target</Label>
      <Strip x={-4.0} y={0.1} w={0.75} h={0.32} items={SHIFT.slice(1).map((t) => ({ t, fill: TINT[1] }))} show={() => s(2)} />
      {SHIFT.slice(0, n - 1).map((_, i) => s(3 + i) && <Seg key={i} a={[-4.0 + (i + 0.5) * 0.75, 0.38]} b={[-4.0 + (i + 0.5) * 0.75, 0.27]} color={COL.red} width={2} />)}
      {s(7) && <Label position={[-4.75, -0.6, 0.14]} size={0.14} color={COL.red} anchorX="left">{`a row of ${PK_T} gives ${PK_PRED} guesses: each target from its past`}</Label>}
      <Card title="shift by one" tone="amber" rows={[`row: ${SHIFT.join(' ')}   (${n} tokens)`, `input: the first ${n - 1};  target: the last ${n - 1}`, `the → cat`, `the cat → sat`, `the cat sat → on`, `the cat sat on → mat`, `${n} tokens give ${n - 1} predictions, ${PK_T} give ${PK_PRED}`]} />
    </group>
  );
}
export function PackMovie() {
  return <Mv<P2> keys={['hand', 'rows', 'shift']} dur={{ hand: dur(8), rows: dur(8), shift: dur(7) }}
    cap={{ hand: '1 · Counting rows for five documents', rows: '2 · The same tokens, padded and packed', shift: '3 · Each row trains a guess at every position' }} names={{ hand: '1 by hand', rows: '2 padded or packed', shift: '3 shift by one' }}
    render={(k) => (k === 'hand' ? <P2Hand /> : k === 'rows' ? <P2Rows /> : <P2Shift />)} />;
}

/* ================= 3. tokens per step and accumulation ================= */
type B3 = 'step' | 'accum' | 'budget';
function B3Step() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>tokens read before the weights move once</Note>
      <Chain y={1.15} x0={-4.7} w={1.2} gap={0.08} items={[`${BS.micro} rows`, `× ${c(BS.seq)}`, `× ${BS.accum} rounds`, `× ${BS.dp} GPUs`]} show={(i) => s(i + 1)} colors={[COL.blu, COL.org, COL.grn, COL.vio]} />
      {s(5) && <Label position={[-4.75, 0.45, 0.14]} size={0.16} color={COL.red} anchorX="left">{`${c(TOK_PER_STEP)} tokens a step`}</Label>}
      {s(6) && <Label position={[-4.75, -0.1, 0.12]} size={0.13} color={COL.ink} anchorX="left">{`${c(SEQS_PER_STEP)} sequences; ${c(TOKENS_TOTAL / 1e9)} billion tokens need ${c(STEPS_TOTAL)} steps`}</Label>}
      <Card title="batch arithmetic" rows={[`micro-batch: ${BS.micro} × ${c(BS.seq)} = ${c(MICRO_TOK)} tokens`, `${BS.accum} rounds before one update: ${c(MICRO_TOK * BS.accum)}`, `${BS.dp} GPUs run the same: ${c(TOK_PER_STEP)}`, `sequences: ${BS.micro} × ${BS.accum} × ${BS.dp} = ${SEQS_PER_STEP}`, `budget ${c(TOKENS_TOTAL / 1e9)}e9 tokens (assumed)`, `${c(TOKENS_TOTAL / 1e9)}e9 / ${c(TOK_PER_STEP)} = ${c(STEPS_TOTAL)} steps`, 'memory holds one micro-batch at a time']} />
    </group>
  );
}
function B3Accum() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>one weight, four micro-batches: sum and token count</Note>
      <Tab x={-4.75} top={1.35} cols={['sum', 'tokens', 'mean']} lw={1.5} cw={0.8} ch={0.34} show={(i) => s(i + 1)}
        rows={ACC.sums.map((sm, i) => ({ label: `micro-batch ${i + 1}`, cells: [{ t: String(sm) }, { t: String(ACC.n[i]) }, { t: nz(ACC_MEANS[i], 2), fill: FILL.blu }] }))} />
      {s(6) && <Label position={[-4.75, -0.35, 0.12]} size={0.13} color={COL.grn} anchorX="left">{`right: ${ACC.sums.reduce((a, b) => a + b, 0)} / ${ACC.n.reduce((a, b) => a + b, 0)} = ${nz(ACC_TRUE, 3)}`}</Label>}
      {s(7) && <Label position={[-4.75, -0.75, 0.12]} size={0.13} color={COL.red} anchorX="left">{`wrong: average of the four means = ${nz(ACC_WRONG, 3)}`}</Label>}
      <Card title="accumulate, then average" tone="amber" rows={['want: the mean over every token in the step', `add the sums: ${ACC.sums.join(' + ')} = ${ACC.sums.reduce((a, b) => a + b, 0)}`, `add the counts: ${ACC.n.join(' + ')} = ${ACC.n.reduce((a, b) => a + b, 0)}`, `${ACC.sums.reduce((a, b) => a + b, 0)} / ${ACC.n.reduce((a, b) => a + b, 0)} = ${nz(ACC_TRUE, 3)}`, `mean of means: (${ACC_MEANS.map((m) => nz(m, 0)).join(' + ')}) / 4 = ${nz(ACC_WRONG, 3)}`, 'equal-sized micro-batches: both agree', 'padding or masks make them unequal']} />
    </group>
  );
}
function B3Budget() {
  const s = useRow();
  const batches = [131072, TOK_PER_STEP, 2097152];
  return (
    <group>
      <Note y={1.78}>{`${c(TOKENS_TOTAL / 1e9)} billion tokens at three batch sizes`}</Note>
      <Bars x0={-2.9} top={1.2} gap={0.5} W={1.8} max={TOKENS_TOTAL / batches[0]} show={(i) => s(i * 2 + 1)} items={batches.map((b, i) => ({ label: `${c(b)} per step`, v: TOKENS_TOTAL / b, color: [COL.org, COL.blu, COL.grn][i], text: `${c(TOKENS_TOTAL / b)} steps` }))} />
      <Card title="bigger batch, fewer steps" tone="blue" rows={[`${c(TOKENS_TOTAL / 1e9)}e9 / ${c(batches[0])} = ${c(TOKENS_TOTAL / batches[0])}`, `${c(TOKENS_TOTAL / 1e9)}e9 / ${c(batches[1])} = ${c(TOKENS_TOTAL / batches[1])}`, `${c(TOKENS_TOTAL / 1e9)}e9 / ${c(batches[2])} = ${c(TOKENS_TOTAL / batches[2])}`, 'a bigger batch averages away more noise', 'but a step is not 4× better at 4× the tokens', 'accumulation lets any GPU count reach the batch']} />
    </group>
  );
}
export function BatchMovie() {
  return <Mv<B3> keys={['step', 'accum', 'budget']} dur={{ step: dur(7), accum: dur(7), budget: dur(6) }}
    cap={{ step: '1 · Tokens in one optimiser step', accum: '2 · Accumulating micro-batches without a mistake', budget: '3 · Batch size sets the number of steps' }} names={{ step: '1 tokens a step', accum: '2 accumulate', budget: '3 the budget' }}
    render={(k) => (k === 'step' ? <B3Step /> : k === 'accum' ? <B3Accum /> : <B3Budget />)} />;
}

/* ================= 4. learning-rate schedule ================= */
type L4 = 'hand' | 'curve';
const LRB: Bx = { x0: -4.6, y0: -1.35, w: 4.3, h: 2.6, xr: [0, LR.total], yr: [0, 3.3e-4] };
const lrCurve = Array.from({ length: 101 }, (_, i) => [i * 10, lrAt(Math.max(1, i * 10))] as [number, number]);
function L4Hand() {
  const s = useRow();
  const pts = [25, 50, 325, 550, 775];
  return (
    <group>
      <Axes b={LRB} title="learning rate by step" xl="step" yl="lr" xt={[0, 100, 325, 550, 775, 1000]} yt={[[0, '0'], [1.5e-4, '1.5e-4'], [3e-4, '3e-4']]} ts={0.1}>
        <Poly b={LRB} xy={lrCurve} color="#cbd5e1" width={1.5} />
        {pts.map((p, i) => s(i + 2) && <R key={p} x={bx(LRB, p) - 0.05} y={by(LRB, lrAt(p)) - 0.05} w={0.1} h={0.1} color={p <= LR.warm ? COL.blu : COL.org} z={0.2} />)}
      </Axes>
      <Card title="four values, by hand" rows={[`peak ${sci(LR.peak, 0)}, floor ${sci(LR.min, 0)}, warm-up ${LR.warm}, ${c(LR.total)} steps`, `step 25: ${sci(LR.peak, 0)} × 25/${LR.warm} = ${sci(lrAt(25))}`, `step 50: ${sci(LR.peak, 0)} × 50/${LR.warm} = ${sci(lrAt(50))}`, `step 325: (325−100)/900 = ${nz(cosArg(325), 2)}, cos(π/4) = 0.7071`, `  ${sci(LR.min, 0)} + ½ × ${sci(LR.peak - LR.min, 1)} × 1.7071 = ${sci(lrAt(325))}`, `step 550: cos(π/2) = 0 → ${sci(lrAt(550))}`, `step 775: cos(3π/4) = −0.7071 → ${sci(lrAt(775))}`]} />
    </group>
  );
}
function L4Curve() {
  const t = useSceneTime(), s = useRow();
  const n = Math.max(2, Math.floor(tt(t, 0.4, 5.4) * 100) + 1);
  return (
    <group>
      <Axes b={LRB} title="learning rate by step" xl="step" yl="lr" xt={[0, 100, 325, 550, 775, 1000]} yt={[[0, '0'], [1.5e-4, '1.5e-4'], [3e-4, '3e-4']]} ts={0.1}>
        <R x={bx(LRB, 0)} y={LRB.y0} w={bx(LRB, LR.warm) - bx(LRB, 0)} h={LRB.h} color={COL.blu} opacity={0.1} z={0.01} />
        <Poly b={LRB} xy={lrCurve.slice(0, n)} color={COL.org} width={3} />
        {LR_PTS.map((p) => t > 5.6 && <R key={p} x={bx(LRB, p) - 0.04} y={by(LRB, lrAt(p)) - 0.04} w={0.08} h={0.08} color={COL.ink} z={0.2} />)}
      </Axes>
      {s(6) && <Label position={[bx(LRB, 120), by(LRB, 0.4e-4), 0.2]} size={0.11} color={COL.blu} anchorX="left">← warm-up</Label>}
      <Card title="the shape" tone="amber" rows={['up: lr × t / 100, a straight line', 'down: half a cosine, no sudden drop', `${sci(LR.peak, 0)} → ${sci(LR.min, 0)}: a tenth of the peak`, 'the schedule is a function of the step', 'so a resumed run must save the step', 'real runs warm up for thousands of steps', 'does warm-up help? step 9 measures it']} />
    </group>
  );
}
export function LrMovie() {
  return <Mv<L4> keys={['hand', 'curve']} dur={{ hand: dur(7), curve: dur(7) }}
    cap={{ hand: '1 · Four learning rates worked out', curve: '2 · The whole schedule' }} names={{ hand: '1 by hand', curve: '2 the curve' }}
    render={(k) => (k === 'hand' ? <L4Hand /> : <L4Curve />)} />;
}
