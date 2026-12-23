/**
 * LLM evaluation + serving story movies, part 2: paired comparison and the bootstrap, one decoding step, memory-bound decoding, the KV cache.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: evsStoryData.ts.
 */
import {
  ATT_128K_VS_W, ATT_VS_W, BALANCE, BATCH_ROWS, BOOT1000, BOOT50, DRAW, EXPS, EXPS_SUM, FLOP_TOK, FREE_B, HW, KV_CTX, KV_N, KV_TOK, LOGIT, LOSS_LYON, LOSS_PARIS, MODEL, NUC, NUC_P, PAIR1000, PAIR50, PPL_PARIS,
  P_T05, P_T1, P_T2, TOPK, TOPK_MASS, TOPK_P, TOPP, T_FLOP, T_READ, TOK_S_1, VOC, W_BYTES, c, entropy, gb, hist, kvWork, nz, pairCi, pairDiff, pairSe, pairVar, pc, unpairedSe,
} from './evsStoryData';
import { Bars, Card, Chain, COL, FILL, Label, Mv, Note, R, Tab, VB, dur, sp, useRow } from './EvsKit';

/* ================= 5. paired comparison and bootstrap ================= */
type B5 = 'hand' | 'boot' | 'wide';
const sg = (v: number, d = 3) => (v >= 0 ? '+' : '−') + nz(Math.abs(v), d);
function B5Hand() {
  const s = useRow();
  const P = PAIR50;
  const cell = (t: number, fill: string) => ({ t: String(t), fill });
  return (
    <group>
      <Note y={1.78}>the same 50 questions, both systems: four cells</Note>
      <Tab x={-4.75} top={1.3} cols={['v2 right', 'v2 wrong']} lw={1.1} cw={1.1} ch={0.5} size={0.16} show={(i) => s(i + 1)}
        rows={[{ label: 'v1 right', cells: [cell(P.both, FILL.neu), cell(P.only1, FILL.bad)] }, { label: 'v1 wrong', cells: [cell(P.only2, FILL.ok), cell(P.none, FILL.neu)] }]} />
      {s(3) && <Label position={[-4.75, 0.0, 0.1]} size={0.13} color={COL.grn} anchorX="left">green: v2 wins the question, red: v1 wins it</Label>}
      {s(5) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.ink} anchorX="left">only these 11 questions can move the difference</Label>}
      {s(7) && <Label position={[-4.75, -1.0, 0.1]} size={0.13} color={COL.red} anchorX="left">{`gap 0.02, interval (${sg(pairCi(P)[0])}, ${sg(pairCi(P)[1])})`}</Label>}
      <Card title="paired, by hand" tone="violet" rows={[`both ${P.both} · only v2 ${P.only2} · only v1 ${P.only1} · neither ${P.none}`, `v2: ${P.both}+${P.only2} = 35; v1: ${P.both}+${P.only1} = 34`, 'per question d = +1, −1 or 0', `mean d = (${P.only2} − ${P.only1}) / ${P.n} = ${nz(pairDiff(P), 2)}`, `spread = 11/50 − 0.02² = ${nz(pairVar(P), 4)}`, `SE = sqrt(${nz(pairVar(P), 4)} / 50) = ${nz(pairSe(P), 4)}`, `0.02 ± 1.96 × ${nz(pairSe(P), 4)}`, 'same data, interval of the difference']} />
    </group>
  );
}
function B5Boot() {
  const s = useRow();
  const bins = 24, lo = -0.25, hi = 0.3, h = hist(BOOT50.diffs, lo, hi, bins), mx = Math.max(...h);
  const bx0 = -4.6, bw = 0.18;
  return (
    <group>
      <Note y={1.78}>resample the 50 differences, 4,000 times (seeded)</Note>
      {BOOT50.first.map((r, i) => s(i + 1) && <Label key={i} position={[-4.75, 1.45 - i * 0.28, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`resample ${i + 1}: +1 × ${r.plus}, −1 × ${r.minus}  →  mean ${sg(r.diff, 2)}`}</Label>)}
      {s(4) && h.map((v, i) => <VB key={i} x={bx0 + i * bw + bw / 2} y0={-1.5} w={bw - 0.02} h={(v / mx) * 1.5} color={bx0 + i * bw + bw / 2 < px0(BOOT50.lo, lo, hi, bx0, bw, bins) || bx0 + i * bw + bw / 2 > px0(BOOT50.hi, lo, hi, bx0, bw, bins) ? COL.org : COL.blu} />)}
      {s(5) && <Label position={[px0(0, lo, hi, bx0, bw, bins), -1.72, 0.1]} size={0.11} color={COL.slate}>0</Label>}
      {s(6) && <Label position={[-4.75, 0.45, 0.1]} size={0.13} color={COL.red} anchorX="left">{`middle 95%: ${sg(BOOT50.lo, 2)} to ${sg(BOOT50.hi, 2)}`}</Label>}
      <Card title="the bootstrap" tone="blue" rows={['draw 50 questions, with repeats', 'mean of the 50 d values: one difference', `3 shown: ${BOOT50.first.map((r) => sg(r.diff, 2)).join('  ')}`, 'repeat 4,000 times: a histogram', 'cut off 2.5% at each end', `${sg(BOOT50.lo, 2)} to ${sg(BOOT50.hi, 2)}`, `${pc(BOOT50.below0, 0)} of resamples are 0 or less`, 'no formula needed, same story']} />
    </group>
  );
}
const px0 = (v: number, lo: number, hi: number, x0: number, w: number, bins: number) => x0 + ((v - lo) / (hi - lo)) * bins * w;
function B5Wide() {
  const s = useRow();
  const ax = (v: number) => -4.5 + ((v + 0.15) / 0.35) * 4.2;
  const rows = [{ k: 'n = 50', P: PAIR50, y: 0.8, col: COL.org }, { k: 'n = 1,000', P: PAIR1000, y: 0.2, col: COL.grn }];
  return (
    <group>
      <Note y={1.78}>95% interval of the gain (v2 minus v1), in accuracy</Note>
      <R x={ax(-0.15)} y={-0.35} w={ax(0.2) - ax(-0.15)} h={0.02} color={COL.grid} z={0.04} />
      <R x={ax(0) - 0.01} y={-0.4} w={0.02} h={1.5} color={COL.slate} z={0.06} />
      <Label position={[ax(0), -0.62, 0.1]} size={0.12} color={COL.slate}>0 (no gain)</Label>
      {rows.map((r, i) => s(i * 3 + 1) && <group key={r.k}><R x={ax(pairCi(r.P)[0])} y={r.y} w={ax(pairCi(r.P)[1]) - ax(pairCi(r.P)[0])} h={0.28} color={r.col} opacity={0.5} z={0.05} /><Label position={[ax(pairCi(r.P)[1]) + 0.1, r.y + 0.14, 0.1]} size={0.12} color={r.col} anchorX="left">{`${r.k}: ${sg(pairDiff(r.P), 3)}`}</Label></group>)}
      <Card title="more pairs, narrower" tone="green" rows={[`50: gap ${sg(pairDiff(PAIR50), 3)}, SE ${nz(pairSe(PAIR50), 4)}`, `   interval ${sg(pairCi(PAIR50)[0])} to ${sg(pairCi(PAIR50)[1])}`, `1,000: gap ${sg(pairDiff(PAIR1000), 3)}, SE ${nz(pairSe(PAIR1000), 4)}`, `   interval ${sg(pairCi(PAIR1000)[0])} to ${sg(pairCi(PAIR1000)[1])}`, `bootstrap: ${sg(BOOT1000.lo, 2)} to ${sg(BOOT1000.hi, 2)}`, `unpaired SE would be ${nz(unpairedSe(PAIR1000), 4)}`, 'pairing cancels shared easy and hard', '(counts are assumed; the intervals computed)']} />
    </group>
  );
}
export function PairMovie() {
  return <Mv<B5> keys={['hand', 'boot', 'wide']} dur={{ hand: dur(8), boot: dur(8), wide: dur(8) }}
    cap={{ hand: '1 · Fifty questions in four cells', boot: '2 · Resample the differences', wide: '3 · 50 pairs against 1,000 pairs' }} names={{ hand: '1 by hand', boot: '2 bootstrap', wide: '3 more pairs' }}
    render={(k) => (k === 'hand' ? <B5Hand /> : k === 'boot' ? <B5Boot /> : <B5Wide />)} />;
}

/* ================= 6. one decoding step ================= */
type D6 = 'hand' | 'temp' | 'cut' | 'loss';
const f3 = (v: number) => nz(v, 3);
function D6Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{'prompt "The capital of France is"'}</Note>
      <Tab x={-4.75} top={1.35} cols={['logit z', 'e^z', 'p = e^z/sum']} lw={0.9} cw={1.15} ch={0.34} show={(i) => s(i + 1)}
        rows={VOC.map((w, i) => ({ label: w, cells: [{ t: nz(LOGIT[i], 1), fill: FILL.neu }, { t: nz(EXPS[i], 2), fill: FILL.amb }, { t: f3(P_T1[i]), fill: FILL.blu }] }))} />
      {s(6) && <Label position={[-4.75, -0.6, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`sum of e^z = ${nz(EXPS_SUM, 2)}; the p column adds to 1`}</Label>}
      {s(7) && <Label position={[-4.75, -1.1, 0.1]} size={0.14} color={COL.red} anchorX="left">greedy = the biggest p: Paris</Label>}
      <Card title="softmax, by hand" rows={['logits (assumed): 4.0 2.5 2.0 1.0 0.5', 'step 1: e^z for each score', `e^4 = ${nz(EXPS[0], 2)}, e^2.5 = ${nz(EXPS[1], 2)}, e^2 = ${nz(EXPS[2], 2)}`, `e^1 = ${nz(EXPS[3], 2)}, e^0.5 = ${nz(EXPS[4], 2)}`, `step 2: sum = ${nz(EXPS_SUM, 2)}`, `step 3: p = e^z / ${nz(EXPS_SUM, 2)}`, `Paris ${f3(P_T1[0])}, Lyon ${f3(P_T1[1])}, the ${f3(P_T1[2])}`, 'every p is positive and they sum to 1']} />
    </group>
  );
}
function D6Temp() {
  const s = useRow();
  const sets = [{ k: 'T = 0.5', p: P_T05, d: DRAW.t05 }, { k: 'T = 1', p: P_T1, d: DRAW.t1 }, { k: 'T = 2', p: P_T2, d: DRAW.t2 }];
  return (
    <group>
      <Note y={1.78}>divide every logit by T before the softmax</Note>
      <Tab x={-4.75} top={1.35} cols={VOC} lw={0.9} cw={0.7} ch={0.34} show={(i) => s(i * 2 + 1)}
        rows={sets.map((q) => ({ label: q.k, cells: q.p.map((v, j) => ({ t: nz(v, 2), fill: j === 0 ? FILL.blu : FILL.neu })) }))} />
      <Note y={0.0}>1,000 seeded draws at each temperature (count of Paris):</Note>
      {sets.map((q, i) => s(i * 2 + 2) && <Label key={q.k} position={[-4.75, -0.4 - i * 0.35, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`${q.k}: Paris ${q.d[0]}, others ${1000 - q.d[0]}`}</Label>)}
      <Card title="temperature" tone="amber" rows={['T = 0.5: logits become 8, 5, 4, 2, 1', `Paris takes ${pc(P_T05[0], 1)}`, 'T = 1: unchanged', `Paris ${pc(P_T1[0], 1)}`, 'T = 2: logits become 2, 1.25, 1, .5, .25', `Paris ${pc(P_T2[0], 1)}, flatter`, `entropy ${nz(entropy(P_T05), 2)} / ${nz(entropy(P_T1), 2)} / ${nz(entropy(P_T2), 2)} bits`, 'T → 0 is greedy; large T is noise']} />
    </group>
  );
}
function D6Cut() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>cut the tail, then renormalise what is left (T = 1)</Note>
      <Tab x={-4.75} top={1.35} cols={VOC} lw={0.9} cw={0.7} ch={0.34} show={(i) => s(i * 2 + 1)}
        rows={[{ label: 'full', cells: P_T1.map((v) => ({ t: nz(v, 3), fill: FILL.neu })) }, { label: `top-${TOPK}`, cells: TOPK_P.map((v) => ({ t: nz(v, 3), fill: v > 0 ? FILL.ok : FILL.bad })) }, { label: `top-p ${TOPP}`, cells: NUC_P.map((v) => ({ t: nz(v, 3), fill: v > 0 ? FILL.ok : FILL.bad })) }]} />
      {s(6) && <Label position={[-4.75, 0.1, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`1,000 draws, top-${TOPK}: Paris ${DRAW.k[0]}, Lyon ${DRAW.k[1]}`}</Label>}
      {s(7) && <Label position={[-4.75, -0.3, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`1,000 draws, top-p: Paris ${DRAW.pp[0]}, Lyon ${DRAW.pp[1]}, the ${DRAW.pp[2]}`}</Label>}
      <Card title="top-k and top-p" tone="green" rows={[`top-${TOPK}: keep the 2 biggest`, `${nz(P_T1[0], 3)} + ${nz(P_T1[1], 3)} = ${nz(TOPK_MASS, 3)}`, `divide: Paris ${nz(TOPK_P[0], 3)}, Lyon ${nz(TOPK_P[1], 3)}`, `top-p ${TOPP}: add until the sum reaches ${TOPP}`, NUC.map((q) => nz(q.cum, 3)).join(' → ') + ' (3 words)', `divide by ${nz(NUC[NUC.length - 1].cum, 3)}`, 'top-p adapts: sure model, few words', 'unsure model, many words']} />
    </group>
  );
}
function D6Loss() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>training scores this against the word that came next</Note>
      <Bars x0={-2.9} top={1.2} gap={0.5} W={2.2} max={2} show={(i) => s(i * 2 + 1)} items={[{ label: 'true word: Paris', v: LOSS_PARIS, color: COL.grn, text: nz(LOSS_PARIS, 3) }, { label: 'true word: Lyon', v: LOSS_LYON, color: COL.org, text: nz(LOSS_LYON, 3) }]} />
      <Card title="cross-entropy, one token" tone="rose" rows={[`loss = −ln p(true word)`, `true = Paris: −ln ${f3(P_T1[0])} = ${nz(LOSS_PARIS, 3)}`, `true = Lyon: −ln ${f3(P_T1[1])} = ${nz(LOSS_LYON, 3)}`, 'less likely truth, bigger loss', `perplexity = e^loss = ${nz(PPL_PARIS, 2)}`, 'about 1.44 equally likely words', 'average this over millions of tokens', 'low perplexity ≠ a useful app']} />
    </group>
  );
}
export function DecodeMovie() {
  return <Mv<D6> keys={['hand', 'temp', 'cut', 'loss']} dur={{ hand: dur(8), temp: dur(8), cut: dur(8), loss: dur(8) }}
    cap={{ hand: '1 · From five scores to five chances', temp: '2 · Temperature reshapes the chances', cut: '3 · Top-k and top-p cut the tail', loss: '4 · The training loss on the same distribution' }} names={{ hand: '1 softmax', temp: '2 temperature', cut: '3 top-k, top-p', loss: '4 the loss' }}
    render={(k) => (k === 'hand' ? <D6Hand /> : k === 'temp' ? <D6Temp /> : k === 'cut' ? <D6Cut /> : <D6Loss />)} />;
}

/* ================= 7. decoding is memory-bound ================= */
type M7 = 'hand' | 'batch' | 'flat';
function M7Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>one token: read every weight once</Note>
      {s(3) && <R x={-4.5} y={0.9} w={4.2} h={0.35} color={COL.org} z={0.05} />}
      {s(3) && <Label position={[-4.5, 1.45, 0.1]} size={0.12} color={COL.org} anchorX="left">{`read the weights: ${nz(T_READ * 1000, 2)} ms`}</Label>}
      {s(6) && <R x={-4.5} y={0.1} w={Math.max(0.03, (T_FLOP / T_READ) * 4.2)} h={0.35} color={COL.blu} z={0.05} />}
      {s(6) && <Label position={[-4.5, 0.65, 0.1]} size={0.12} color={COL.blu} anchorX="left">{`do the arithmetic: ${nz(T_FLOP * 1000, 3)} ms`}</Label>}
      {s(7) && <Label position={[-4.75, -0.5, 0.1]} size={0.14} color={COL.red} anchorX="left">the chip waits for memory, not for maths</Label>}
      <Card title="one token, batch of 1" rows={[`weights: ${MODEL.params / 1e9} B × ${MODEL.wB} bytes = ${gb(W_BYTES, 0)} GB`, 'every token reads all of them once', `memory speed ${HW.bw / 1e12} TB/s (assumed)`, `${gb(W_BYTES, 0)}e9 / ${HW.bw / 1e12}e12 = ${nz(T_READ * 1000, 2)} ms`, <>{`1 / ${nz(T_READ * 1000, 2)} ms = `}{sp(COL.red, `${nz(TOK_S_1, 0)} tokens/s`)}</>, `maths: 2 × 8e9 = ${nz(FLOP_TOK / 1e9, 0)} GFLOP a token`, `chip ${HW.flops / 1e12} TFLOP/s: ${nz(T_FLOP * 1000, 3)} ms`, `${pc(T_FLOP / T_READ, 1)} of the time is maths`]} />
    </group>
  );
}
function M7Batch() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>serve b requests together: one read feeds b tokens</Note>
      <Bars x0={-2.9} top={1.25} gap={0.45} W={2.4} max={BATCH_ROWS[3].tokS} show={(i) => s(i * 2 + 1)} items={BATCH_ROWS.map((r, i) => ({ label: `b = ${r.b}`, v: r.tokS, color: [COL.slate, COL.blu, COL.teal, COL.grn][i], text: `${c(r.tokS)} /s` }))} />
      <Card title="batching reuses a read" tone="green" rows={['one read = 4.78 ms whatever b is', `b = 1: ${c(BATCH_ROWS[0].tokS)} tokens/s`, `b = 8: 8 × ${nz(TOK_S_1, 0)} = ${c(BATCH_ROWS[1].tokS)}`, `b = 64: ${c(BATCH_ROWS[2].tokS)}`, `b = 256: ${c(BATCH_ROWS[3].tokS)}`, 'each user still gets 209 tokens/s', 'cost per token falls almost 1 / b', 'what stops us? next steps']} />
    </group>
  );
}
function M7Flat() {
  const s = useRow();
  const row = [1, 8, 64, 256, Math.round(BALANCE)];
  return (
    <group>
      <Note y={1.78}>FLOPs done per byte read, against what the chip affords</Note>
      <Bars x0={-2.9} top={1.25} gap={0.4} W={2.4} max={BALANCE} show={(i) => s(i + 1)} items={row.map((b, i) => ({ label: i === 4 ? 'chip balance' : `b = ${b}`, v: b, color: i === 4 ? COL.red : COL.blu, text: String(b) }))} />
      <Card title="where it turns to maths" tone="amber" rows={[`b = 1: 2 FLOP per 2-byte weight = 1 per byte`, `b: b FLOP per byte read`, `chip: ${HW.flops / 1e12}e12 / ${HW.bw / 1e12}e12 = ${nz(BALANCE, 0)} per byte`, `compute-bound only past b ≈ ${nz(BALANCE, 0)}`, 'before that: memory-bound', 'but each request brings a KV cache', 'it runs out of memory first']} />
    </group>
  );
}
export function BoundMovie() {
  return <Mv<M7> keys={['hand', 'batch', 'flat']} dur={{ hand: dur(8), batch: dur(8), flat: dur(7) }}
    cap={{ hand: '1 · Reading the weights costs 300 times the maths', batch: '2 · Batching shares one read between requests', flat: '3 · How far batching can go before maths limits it' }} names={{ hand: '1 by hand', batch: '2 batching', flat: '3 the balance' }}
    render={(k) => (k === 'hand' ? <M7Hand /> : k === 'batch' ? <M7Batch /> : <M7Flat />)} />;
}

/* ================= 8. the KV cache ================= */
type K8 = 'hand' | 'work' | 'fit';
function K8Hand() {
  const s = useRow();
  const per = MODEL.kvHeads * MODEL.dHead;
  return (
    <group>
      <Note y={1.78}>what one token leaves in memory (model shape assumed)</Note>
      <Chain y={0.9} x0={-4.7} w={0.7} gap={0.04} items={['key', 'value', '× 32', '65,536', '× 2 B', '128 KiB']} show={(i) => s(i + 1)} colors={[COL.blu, COL.org, COL.slate, COL.vio, COL.slate, COL.red]} />
      {s(7) && <Label position={[-4.75, 0.1, 0.1]} size={0.14} color={COL.red} anchorX="left">{`a 4,096-token chat holds ${nz((4096 * KV_TOK) / 2 ** 30, 2)} GiB`}</Label>}
      <Card title="bytes per token" rows={['each layer keeps a key and a value', `key: ${MODEL.kvHeads} heads × ${MODEL.dHead} = ${c(per)} numbers`, `key + value = ${c(2 * per)}`, `× ${MODEL.layers} layers = ${c(2 * per * MODEL.layers)} numbers`, `× ${MODEL.wB} bytes = ${c(KV_TOK)} B`, `= ${KV_TOK / 1024} KiB for every token`, `4,096 × 128 KiB = ${nz((4096 * KV_TOK) / 2 ** 30, 2)} GiB`, 'grows with every word generated']} />
    </group>
  );
}
function K8Work() {
  const s = useRow();
  const w4 = kvWork(4), w100 = kvWork(KV_N);
  return (
    <group>
      <Note y={1.78}>key/value projections computed to write n tokens</Note>
      <Bars x0={-2.9} top={1.1} gap={0.5} W={2.4} max={w100.noCache} show={(i) => s(i * 2 + 4)} items={[{ label: 'no cache', v: w100.noCache, color: COL.red, text: c(w100.noCache) }, { label: 'cache', v: w100.cache, color: COL.grn, text: c(w100.cache) }]} />
      {s(1) && <Label position={[-4.75, 0.0, 0.1]} size={0.13} color={COL.ink} anchorX="left">n = 4 tokens, no cache: step 1 redoes 1, step 2 redoes 2, ...</Label>}
      {s(3) && <Label position={[-4.75, -0.4, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`1 + 2 + 3 + 4 = ${w4.noCache} projections against ${w4.cache} with a cache`}</Label>}
      <Card title="recompute or remember" tone="blue" rows={['n = 4: without a cache each step', 'redoes every earlier token', `1 + 2 + 3 + 4 = ${w4.noCache}; cache: ${w4.cache}`, `n = 100: n(n+1)/2 = ${c(w100.noCache)}`, `cache: ${w100.cache}`, `${nz(w100.noCache / w100.cache, 1)}× less projection work`, 'price: memory, 128 KiB a token', 'time is traded for bytes']} />
    </group>
  );
}
function K8Fit() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`after the weights, ${gb(FREE_B, 0)} GB of 80 GB is left for caches`}</Note>
      <Bars x0={-2.9} top={1.15} gap={0.4} W={2.1} max={KV_CTX[2].bytes} show={(i) => s(i * 2 + 1)} items={KV_CTX.map((q, i) => ({ label: `${c(q.len)} tokens`, v: q.bytes, color: [COL.grn, COL.amb, COL.red][i], text: `${nz(q.bytes / 2 ** 30, 1)} GiB` }))} />
      <Bars x0={-2.9} top={-0.35} gap={0.4} W={2.1} max={KV_CTX[0].fit} show={(i) => s(i * 2 + 2)} items={KV_CTX.map((q, i) => ({ label: 'fit together', v: q.fit, color: [COL.grn, COL.amb, COL.red][i], text: String(q.fit) }))} />
      <Card title="how many fit" tone="rose" rows={[`free: 80 − ${gb(W_BYTES, 0)} = ${gb(FREE_B, 0)} GB`, `4,096: 0.54 GB each → ${KV_CTX[0].fit} chats`, `32,768: 4.3 GB each → ${KV_CTX[1].fit}`, `131,072: 17.2 GB each → ${KV_CTX[2].fit}`, `reading a 4K cache = ${pc(ATT_VS_W, 1)} of the weights`, `at 128K it is ${pc(ATT_128K_VS_W, 0)} of them`, 'memory, not maths, caps the batch']} />
    </group>
  );
}
export function KvMovie() {
  return <Mv<K8> keys={['hand', 'work', 'fit']} dur={{ hand: dur(8), work: dur(8), fit: dur(7) }}
    cap={{ hand: '1 · 128 KiB for every token', work: '2 · Remember instead of recompute', fit: '3 · How many conversations fit' }} names={{ hand: '1 by hand', work: '2 why cache', fit: '3 how many fit' }}
    render={(k) => (k === 'hand' ? <K8Hand /> : k === 'work' ? <K8Work /> : <K8Fit />)} />;
}
