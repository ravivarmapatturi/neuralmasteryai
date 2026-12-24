/**
 * Foundation-model internals story movies, part 3: FLOPs a token and to train, the pretraining objective, scaling and emergence, the cheat sheet.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: fmiStoryData.ts.
 */
import {
  ATTN_CTX, BIG, BIG_ATTN, BIG_FLOPS_TOK, BIG_KV, BIG_LAYER, BIG_TOTAL, BIG_TRAIN_F, BIG_TRAIN_S, BIG_TRAIN_S_CLUSTER, CHIP, CURVE_ROWS, DOUBLE_CUT, EMERGE, PRE, PRE_BATCH, PRE_BITS, PRE_LOSS,
  PRE_MEAN, PRE_PPL, PRE_PROD, PRE_SUM, PRE_UNIFORM, SCALE_C, SCALE_CHECK, SCALE_D, SCALE_N, SM, SM_ATTN, SM_ATTN_N, SM_FLOPS_TOK, SM_LAYER, SM_MATMUL, SM_TOTAL, SM_TRAIN_F, SM_TRAIN_S, TOK_PER_PARAM, TRAIN_BIG, TRAIN_SM,
  attnTermFlops, c, matmulFlops, nz, pc,
} from './fmiStoryData';
import { Bars, Card, COL, FILL, Label, Mv, Note, Tab, dur, sci, useRow } from './FmiKit';


/* ================= 9. FLOPs a token, and to train ================= */
type F9 = 'hand' | 'attn' | 'train';
function F9Hand() {
  const s = useRow();
  const L = SM_LAYER;
  const parts = [{ n: 'attention, 4 layers', f: 2 * SM.L * L.attn, col: COL.blu }, { n: 'gated MLP, 4 layers', f: 2 * SM.L * L.mlp, col: COL.vio }, { n: 'output layer', f: 2 * SM.V * SM.d, col: COL.org }];
  return (
    <group>
      <Note y={1.78}>FLOPs for one new token through the small model (matrix parts only)</Note>
      <Bars x0={-2.9} top={1.2} gap={0.45} W={2.2} max={parts[2].f} show={(i) => s(i + 4)} items={parts.map((p) => ({ label: p.n, v: p.f, color: p.col, text: c(p.f) }))} />
      {s(7) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.red} anchorX="left">{`sum = ${c(SM_FLOPS_TOK)} = 2 × ${c(SM_MATMUL)} weights it is multiplied by`}</Label>}
      <Card title="a multiply and an add per weight" rows={['one number times one weight: 1 multiply + 1 add = 2', `x (1×64) times Wq (64×64): 64×64 = ${c(64 * 64)} weights`, `FLOPs = 2 × 64 × 64 = ${c(matmulFlops(64, 64))}`, `attention matrices a layer: ${c(L.attn)} → ${c(2 * L.attn)} FLOPs`, `gated MLP a layer: ${c(L.mlp)} → ${c(2 * L.mlp)} FLOPs`, `4 layers + output: 2 × (${c(SM.L * (L.attn + L.mlp))} + ${c(SM.V * SM.d)})`, `= ${c(SM_FLOPS_TOK)} ≈ 2 × parameters`, 'the input table costs nothing: it is an index']} />
    </group>
  );
}
function F9Attn() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>extra attention FLOPs a token = 4 × context × width × layers</Note>
      <Bars x0={-2.9} top={1.2} gap={0.42} W={2.2} max={1.2} show={(i) => s(i + 3)} items={ATTN_CTX.map((n, i) => ({ label: `8B-class, ${c(n)} tokens`, v: Math.min(1.2, attnTermFlops(n, BIG.heads * BIG.dh, BIG.L) / BIG_FLOPS_TOK), color: [COL.grn, COL.grn, COL.amb, COL.red][i], text: pc(attnTermFlops(n, BIG.heads * BIG.dh, BIG.L) / BIG_FLOPS_TOK, 1) }))} />
      <Card title="when 2 × parameters stops being enough" tone="amber" rows={[`small model at ${c(SM_ATTN_N)} tokens: 4 × 1024 × 64 × 4 = ${c(SM_ATTN)}`, `against its ${c(SM_FLOPS_TOK)} for the weights: ${pc(SM_ATTN / SM_FLOPS_TOK, 0)}`, `8B-class, 4,096 tokens: ${c(BIG_ATTN)} FLOPs`, `against ${c(BIG_FLOPS_TOK)}: ${pc(BIG_ATTN / BIG_FLOPS_TOK, 1)}`, 'the extra grows in step with the context', 'long context on a narrow model: attention dominates', 'KV-cache reads grow the same way (see evaluation and serving)']} />
    </group>
  );
}
function F9Train() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>training: forward 2N, backward about 4N, so 6 × N × D (published rule of thumb)</Note>
      <Bars x0={-2.9} top={1.2} gap={0.42} W={2.2} max={1} show={(i) => s(i + 4)} items={[{ label: 'forward, per token', v: 1 / 3, color: COL.blu, text: '2N' }, { label: 'backward, per token', v: 2 / 3, color: COL.org, text: '4N' }, { label: 'total, per token', v: 1, color: COL.red, text: '6N' }]} />
      {s(7) && <Label position={[-4.75, -0.3, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`8B-class, 10¹² tokens: ${sci(BIG_TRAIN_F, 2)} FLOPs`}</Label>}
      <Card title="a small run and a big run" tone="rose" rows={[`small: N = ${c(TRAIN_SM.N)}, D = ${sci(TRAIN_SM.D, 0)} tokens (assumed)`, `6 × ${c(TRAIN_SM.N)} × ${sci(TRAIN_SM.D, 0)} = ${sci(SM_TRAIN_F, 3)} FLOPs`, `a chip does ${sci(CHIP.flops, 0)} FLOP/s at ${pc(CHIP.use, 0)} use (assumed)`, `${sci(SM_TRAIN_F, 3)} / ${sci(CHIP.flops * CHIP.use, 1)} = ${nz(SM_TRAIN_S, 1)} seconds`, `big: 6 × ${sci(TRAIN_BIG.N, 3)} × ${sci(TRAIN_BIG.D, 0)} = ${sci(BIG_TRAIN_F, 3)}`, `one chip: ${nz(BIG_TRAIN_S / (365 * 86400), 2)} years; ${c(TRAIN_BIG.chips)} chips: ${nz(BIG_TRAIN_S_CLUSTER / 86400, 2)} days`, 'ideal scaling: real runs lose time to communication']} />
    </group>
  );
}
export function FlopMovie() {
  return <Mv<F9> keys={['hand', 'attn', 'train']} dur={{ hand: dur(8), attn: dur(7), train: dur(7) }}
    cap={{ hand: '1 · Two FLOPs per weight, per token', attn: '2 · The part that grows with context', train: '3 · Training: six times N times D' }} names={{ hand: '1 by hand', attn: '2 context', train: '3 training' }}
    render={(k) => (k === 'hand' ? <F9Hand /> : k === 'attn' ? <F9Attn /> : <F9Train />)} />;
}

/* ================= 10. the pretraining objective ================= */
type O10 = 'hand' | 'bars' | 'batch';
function O10Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`one sentence, ${PRE.p.length} predictions (the model's chances are assumed)`}</Note>
      <Tab x={-4.75} top={1.35} cols={['chance', '−ln p']} lw={2.4} cw={0.9} ch={0.34} size={0.105} show={(i) => s(i + 1)}
        rows={PRE.p.map((p, i) => ({ label: `${PRE.text.slice(0, i + 1).join(' ')} → ${PRE.text[i + 1]}`.replace('the cat sat on the', '… on the'), cells: [{ t: nz(p, 2), fill: FILL.blu }, { t: nz(PRE_LOSS[i], 3), fill: p < 0.1 ? FILL.bad : FILL.neu }] }))} />
      {s(7) && <Label position={[-4.75, -0.95, 0.1]} size={0.13} color={COL.red} anchorX="left">{`sum = ${nz(PRE_SUM, 3)}; mean = ${nz(PRE_MEAN, 3)}`}</Label>}
      <Card title="loss = −ln of the true next token" rows={['row 1: after "the", true next is "cat": chance 0.04', `−ln 0.04 = ${nz(PRE_LOSS[0], 3)}`, `−ln 0.25 = ${nz(PRE_LOSS[1], 3)}; −ln 0.3 = ${nz(PRE_LOSS[2], 3)}`, `−ln 0.6 = ${nz(PRE_LOSS[3], 3)}; −ln 0.12 = ${nz(PRE_LOSS[4], 3)}; −ln 0.5 = ${nz(PRE_LOSS[5], 3)}`, `sum = ${nz(PRE_SUM, 3)}; mean = ${nz(PRE_SUM, 3)} / 6 = ${nz(PRE_MEAN, 3)}`, `perplexity = e^${nz(PRE_MEAN, 3)} = ${nz(PRE_PPL, 2)}`, `bits a token = ${nz(PRE_MEAN, 3)} / ln 2 = ${nz(PRE_BITS, 2)}`, `e^−${nz(PRE_SUM, 3)} = ${sci(PRE_PROD, 2)} = chance of the whole sentence`]} />
    </group>
  );
}
function O10Bars() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>loss at each position: the rare word costs the most</Note>
      <Bars x0={-2.9} top={1.25} gap={0.34} W={2.2} max={4} show={(i) => s(i + 1)} items={PRE.p.map((_, i) => ({ label: `${PRE.text[i]} → ${PRE.text[i + 1]}`, v: PRE_LOSS[i], color: PRE_LOSS[i] > 2 ? COL.red : PRE_LOSS[i] > 1 ? COL.amb : COL.grn, text: nz(PRE_LOSS[i], 2) }))} />
      <Card title="which words hurt" tone="amber" rows={['cat after "the": 0.04 chance, loss 3.22', 'mat after "...on the": 0.12 chance, loss 2.12', '</s> after "mat": 0.5, loss 0.69: a coin flip', 'on after "sat": 0.6, loss 0.51: easy', 'loss is large exactly where the model was surprised', 'a confident wrong guess is punished hardest']} />
    </group>
  );
}
function O10Batch() {
  const s = useRow();
  const n = PRE_BATCH.seqs * PRE_BATCH.len;
  return (
    <group>
      <Note y={1.78}>average loss: where training starts, and where our sentence sits</Note>
      <Bars x0={-2.9} top={1.2} gap={0.45} W={2.2} max={PRE_UNIFORM} show={(i) => s(i * 2 + 3)} items={[{ label: 'untrained: ln 4000', v: PRE_UNIFORM, color: COL.red, text: nz(PRE_UNIFORM, 3) }, { label: 'our sentence', v: PRE_MEAN, color: COL.grn, text: nz(PRE_MEAN, 3) }]} />
      <Card title="every position is a training example" tone="green" rows={['the mask hides later words, so one pass scores all 6', 'a 6-token sentence gives 6 separate predictions', `${PRE_BATCH.seqs} sequences × ${c(PRE_BATCH.len)} tokens = ${c(n)} predictions a step`, `an untrained model guesses evenly: 1/4000 each`, `loss = −ln(1/4000) = ${nz(PRE_UNIFORM, 3)}`, `perplexity ${c(SM.V)}: as unsure as 4,000 equal choices`, 'training lowers the mean; the sampling step comes after']} />
    </group>
  );
}
export function ObjMovie() {
  return <Mv<O10> keys={['hand', 'bars', 'batch']} dur={{ hand: dur(8), bars: dur(6), batch: dur(7) }}
    cap={{ hand: '1 · One sentence, six losses', bars: '2 · Where the loss comes from', batch: '3 · Every position trains at once' }} names={{ hand: '1 by hand', bars: '2 per word', batch: '3 whole batch' }}
    render={(k) => (k === 'hand' ? <O10Hand /> : k === 'bars' ? <O10Bars /> : <O10Batch />)} />;
}

/* ================= 11. scaling idea and emergence ================= */
type S11 = 'hand' | 'curve' | 'emerge';
function S11Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>spend a fixed compute budget: how big a model, how much text?</Note>
      <Bars x0={-2.9} top={1.1} gap={0.5} W={2.2} max={SCALE_D} show={(i) => s(i * 2 + 4)} items={[{ label: 'parameters N', v: SCALE_N, color: COL.blu, text: `${nz(SCALE_N / 1e9, 2)} B` }, { label: 'training tokens D', v: SCALE_D, color: COL.org, text: `${nz(SCALE_D / 1e9, 1)} B` }]} />
      {s(7) && <Label position={[-4.75, -0.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">budget and ratio are inputs; the 20 is a published rule of thumb</Label>}
      <Card title="split the budget" rows={[`budget C = ${sci(SCALE_C, 0)} FLOPs (assumed)`, `rule of thumb, approximate: D ≈ ${TOK_PER_PARAM} × N`, `C = 6 × N × D = 6 × N × 20N = 120 N²`, `N = sqrt(${sci(SCALE_C, 0)} / 120) = ${sci(SCALE_N, 3)}`, `D = 20 × ${sci(SCALE_N, 3)} = ${sci(SCALE_D, 3)}`, `check: 6 × N × D = ${sci(SCALE_CHECK, 2)}`, 'the best ratio shifts with data quality and goals', 'inference-heavy models train past it on purpose']} />
    </group>
  );
}
function S11Curve() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>an assumed curve: loss = floor + (N / 10⁸)^(−0.3), floor 1.7</Note>
      <Tab x={-4.75} top={1.3} cols={['gap above floor', 'loss']} lw={1.3} cw={1.15} ch={0.36} show={(i) => s(i + 1)}
        rows={CURVE_ROWS.map((r, i) => ({ label: `${nz(r.N / 1e6, 0)} M weights`, cells: [{ t: nz(r.red, 3), fill: FILL.blu }, { t: nz(r.loss, 3), fill: i === 0 ? FILL.neu : FILL.ok }] }))} />
      {s(5) && <Label position={[-4.75, -0.5, 0.1]} size={0.12} color={COL.red} anchorX="left">each doubling removes the same share of the remaining gap</Label>}
      <Card title="a power law, by hand" tone="violet" rows={[`doubling N: gap × 2^−0.3 = ${nz(DOUBLE_CUT, 4)}`, `gap 1.000 → ${nz(CURVE_ROWS[1].red, 3)} → ${nz(CURVE_ROWS[2].red, 3)} → ${nz(CURVE_ROWS[3].red, 3)}`, `loss 2.700 → ${nz(CURVE_ROWS[1].loss, 3)} → ${nz(CURVE_ROWS[2].loss, 3)} → ${nz(CURVE_ROWS[3].loss, 3)}`, `first doubling gains ${nz(CURVE_ROWS[0].loss - CURVE_ROWS[1].loss, 3)}, the third ${nz(CURVE_ROWS[2].loss - CURVE_ROWS[3].loss, 3)}`, 'exponent 0.3 and floor 1.7 are assumed shapes', 'real constants are measured per setup, not borrowed', 'a smooth fall, with ever smaller returns']} />
    </group>
  );
}
function S11Emerge() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>a smooth skill looks like a jump when the test is all-or-nothing</Note>
      <Tab x={-4.75} top={1.3} cols={['per token', 'all 5 right']} lw={0.7} cw={1.2} ch={0.36} show={(i) => s(i + 1)}
        rows={EMERGE.map((r, i) => ({ label: `size ${i + 1}`, cells: [{ t: nz(r.p, 2), fill: FILL.blu }, { t: nz(r.em, 3), fill: r.em < 0.5 ? FILL.bad : r.em < 0.9 ? FILL.amb : FILL.ok }] }))} />
      {s(6) && <Label position={[-4.75, -0.7, 0.1]} size={0.12} color={COL.red} anchorX="left">per-token chance rose 0.80 → 0.99, steadily; exact match jumped</Label>}
      <Card title="p to the fifth" tone="rose" rows={['an answer is 5 tokens, all must be right', `0.80^5 = ${nz(EMERGE[0].em, 3)}`, `0.90^5 = ${nz(EMERGE[1].em, 3)}`, `0.95^5 = ${nz(EMERGE[2].em, 3)}; 0.98^5 = ${nz(EMERGE[3].em, 3)}`, `0.99^5 = ${nz(EMERGE[4].em, 3)}`, 'per-token chances are assumed, the powers exact', 'before calling it sudden, plot a smooth metric too']} />
    </group>
  );
}
export function ScaleMovie() {
  return <Mv<S11> keys={['hand', 'curve', 'emerge']} dur={{ hand: dur(8), curve: dur(7), emerge: dur(7) }}
    cap={{ hand: '1 · Split a compute budget', curve: '2 · Each doubling, a smaller gain', emerge: '3 · A smooth rise that looks like a jump' }} names={{ hand: '1 by hand', curve: '2 the curve', emerge: '3 emergence' }}
    render={(k) => (k === 'hand' ? <S11Hand /> : k === 'curve' ? <S11Curve /> : <S11Emerge />)} />;
}

/* ================= 12. cheat sheet ================= */
type Q12 = 'size' | 'compute' | 'memory';
const sheet = (rows: [string, string, string][], title: string, note: string, how: string[]) => {
  return function Sheet() {
    const s = useRow();
    return (
      <group>
        <Note y={1.78}>{note}</Note>
        <Tab x={-4.75} top={1.3} cols={['small model', '8B-class']} lw={1.7} cw={1.5} ch={0.4} size={0.105} show={(i) => s(i + 1)} rows={rows.map(([l, a, b]) => ({ label: l, cells: [{ t: a, fill: FILL.blu }, { t: b, fill: FILL.amb }] }))} />
        <Card title={title} tone="green" rows={how} />
      </group>
    );
  };
};
const SizeSheet = sheet([
  ['one layer', c(SM_LAYER.total), c(BIG_LAYER.total)], ['tables', c(2 * SM_TOTAL.embed), c(2 * BIG_TOTAL.embed)], ['all weights', c(SM_TOTAL.untied), c(BIG_TOTAL.untied)], ['MLP share a layer', pc(SM_LAYER.mlp / SM_LAYER.total, 0), pc(BIG_LAYER.mlp / BIG_LAYER.total, 0)],
], 'count the weights', 'untied output table in both columns', ['layer = attention + 3 MLP matrices + 2 norms', 'tables = 2 × vocabulary × d', 'total = layers × layer + tables + final norm', 'the MLP holds most of a layer: 73% and 81% here']);
const ComputeSheet = sheet([
  ['FLOPs a token', sci(SM_FLOPS_TOK, 2), sci(BIG_FLOPS_TOK, 2)], ['attention extra', `${pc(SM_ATTN / SM_FLOPS_TOK, 0)} @1K`, `${pc(BIG_ATTN / BIG_FLOPS_TOK, 0)} @4K`], ['train FLOPs 6ND', sci(SM_TRAIN_F, 2), sci(BIG_TRAIN_F, 2)], ['on one chip', `${nz(SM_TRAIN_S, 1)} s`, `${nz(BIG_TRAIN_S / (365 * 86400), 1)} y`],
], 'price the compute', 'FLOP counts and times use the assumed chip and token budgets', ['FLOPs a token ≈ 2 × weights it multiplies', 'plus 4 × context × width × layers for attention', 'training ≈ 6 × N × D', 'time = FLOPs / (chip speed × use)']);
const MemSheet = sheet([
  ['bytes a token (GQA)', c(SM.L * 2 * SM.kv * SM.dh * 2), c(BIG_KV[1].bytes)], ['bytes a token (MHA)', c(SM.L * 2 * SM.heads * SM.dh * 2), c(BIG_KV[0].bytes)], ['loss, untrained', nz(PRE_UNIFORM, 2), 'ln of vocabulary'], ['sentence loss', nz(PRE_MEAN, 2), 'mean −ln p'],
], 'cache and loss', 'two-byte numbers; cache sizes per token', ['cache bytes = 2 × layers × KV heads × head × 2', 'fewer KV heads, smaller cache', 'untrained loss = ln of the vocabulary size', 'sentence loss = mean of −ln p of the true token']);
export function SheetMovie() {
  return <Mv<Q12> keys={['size', 'compute', 'memory']} dur={{ size: dur(5), compute: dur(5), memory: dur(5) }}
    cap={{ size: '1 · Sizes side by side', compute: '2 · Compute side by side', memory: '3 · Cache and loss side by side' }} names={{ size: '1 sizes', compute: '2 compute', memory: '3 cache, loss' }}
    render={(k) => (k === 'size' ? <SizeSheet /> : k === 'compute' ? <ComputeSheet /> : <MemSheet />)} />;
}
