/**
 * Foundation-model internals story movies, part 2: attention variants and the window, the gated MLP, one token through experts, counting every weight.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: fmiStoryData.ts.
 */
import {
  BIG, BIG_KV, BIG_LAYER, BIG_TOTAL, CTX, GA, GB, GG, GOUT, GS, KV_VARIANTS, MLP_COUNT, MOE, MOE_FAIR, MOE_LOAD, MOE_LOGITS, MOE_P, MOE_PARAMS, MOE_TOP, MOE_W, MOE_Y, MX, ROUT, SM, SM_LAYER, SM_TOTAL,
  WIN, WIN_BIG, WIN_HAND, c, nz, pc, swish,
} from './fmiStoryData';
import { Bars, Card, Chain, COL, FILL, Label, Mv, Note, R, Tab, dur, useRow } from './FmiKit';

const kib = (b: number) => b / 1024;
const gib = (b: number) => b / 2 ** 30;
const s2 = (v: number, d = 2) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);

/* ================= 5. attention variants and the window ================= */
type A5 = 'hand' | 'cache' | 'window';
function A5Hand() {
  const s = useRow();
  const [mha, gqa, mqa] = KV_VARIANTS;
  return (
    <group>
      <Note y={1.78}>4 query heads of 16 numbers (d = 64): how many key/value sets do they share?</Note>
      <Label position={[-4.75, 1.45, 0.1]} size={0.12} color={COL.blu} anchorX="left">query heads</Label>
      <Chain y={1.1} items={['Q0', 'Q1', 'Q2', 'Q3']} w={1.0} gap={0.1} x0={-4.7} colors={[COL.blu, COL.blu, COL.blu, COL.blu]} />
      <Label position={[-4.75, 0.6, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`MHA: ${mha.kv} key/value sets`}</Label>
      <Chain y={0.28} items={['KV0', 'KV1', 'KV2', 'KV3']} w={1.0} gap={0.1} x0={-4.7} show={() => s(1)} colors={[COL.slate, COL.slate, COL.slate, COL.slate]} />
      <Label position={[-4.75, -0.22, 0.1]} size={0.12} color={COL.grn} anchorX="left">{`GQA: ${gqa.kv} sets, each shared by 2 heads`}</Label>
      <Chain y={-0.54} items={['KV0 (Q0, Q1)', 'KV1 (Q2, Q3)']} w={2.1} gap={0.1} x0={-4.7} show={() => s(3)} colors={[COL.grn, COL.grn]} />
      <Label position={[-4.75, -1.0, 0.1]} size={0.12} color={COL.org} anchorX="left">{`MQA: ${mqa.kv} set for all 4`}</Label>
      <Chain y={-1.32} items={['KV0 (Q0, Q1, Q2, Q3)']} w={4.3} gap={0.1} x0={-4.7} show={() => s(5)} colors={[COL.org]} />
      <Card title="count the key weights" rows={['Wk maps 64 numbers to kv × 16 numbers', `MHA: 64 × (4×16) = ${c(mha.wk)}; Wv the same`, `attention total: Wq + Wk + Wv + Wo = ${c(mha.params)}`, `GQA: Wk = 64 × 32 = ${c(gqa.wk)}; total ${c(gqa.params)}`, `MQA: Wk = 64 × 16 = ${c(mqa.wk)}; total ${c(mqa.params)}`, `numbers cached a token a layer: ${mha.perTokLayer}, ${gqa.perTokLayer}, ${mqa.perTokLayer}`, 'Wq and Wo keep full size in all three']} />
    </group>
  );
}
function A5Cache() {
  const s = useRow();
  const col = [COL.slate, COL.grn, COL.org, COL.vio];
  return (
    <group>
      <Note y={1.78}>8-billion-class shape (assumed): 32 layers, 32 heads of 128, 2-byte numbers</Note>
      <Bars x0={-2.9} top={1.25} gap={0.4} W={2.2} max={kib(BIG_KV[0].bytes)} show={(i) => s(i * 2 + 1)} items={BIG_KV.map((v, i) => ({ label: `${v.key}: KiB a token`, v: kib(v.bytes), color: col[i], text: nz(kib(v.bytes), 0) }))} />
      <Bars x0={-2.9} top={-0.5} gap={0.4} W={2.2} max={gib(BIG_KV[0].bytes * CTX)} show={(i) => s(i + 5)} items={BIG_KV.map((v, i) => ({ label: `${v.key}: GiB at 32K`, v: gib(v.bytes * CTX), color: col[i], text: nz(gib(v.bytes * CTX), 1) }))} />
      <Card title="bytes a token, one conversation" tone="amber" rows={['2 (key, value) × 32 layers × kv × 128 × 2 bytes', `MHA, kv = 32: ${c(BIG_KV[0].bytes)} bytes = ${nz(kib(BIG_KV[0].bytes), 0)} KiB`, `GQA, kv = 8: ${c(BIG_KV[1].bytes)} bytes = ${nz(kib(BIG_KV[1].bytes), 0)} KiB`, `MQA, kv = 1: ${c(BIG_KV[2].bytes)} bytes = ${nz(kib(BIG_KV[2].bytes), 0)} KiB`, 'MLA: store one 512-number latent a layer (assumed size)', `32 × 512 × 2 = ${c(BIG_KV[3].bytes)} bytes = ${nz(kib(BIG_KV[3].bytes), 0)} KiB`, 'quality trade differs; measure on your task']} />
    </group>
  );
}
function A5Window() {
  const s = useRow();
  const { n, w, q } = WIN.hand;
  const items = Array.from({ length: n }, (_, i) => `${i}`);
  const cols = items.map((_, i) => (i === q ? COL.red : i > q ? COL.grid : i > q - w ? COL.grn : COL.slate));
  return (
    <group>
      <Note y={1.78}>{`sliding window ${w}: the query at position ${q} reads only the last ${w} keys`}</Note>
      <Chain y={1.2} items={items} w={0.5} gap={0.06} x0={-4.7} show={() => s(1)} colors={cols} />
      {s(2) && <Label position={[-4.75, 0.7, 0.1]} size={0.12} color={COL.grn} anchorX="left">green: kept. grey: outside the window, never read directly</Label>}
      {s(5) && <Bars x0={-2.9} top={0.0} gap={0.4} W={2.2} max={WIN_BIG.full} items={[{ label: 'full, n = 8192', v: WIN_BIG.full, color: COL.slate, text: c(WIN_BIG.full) }, { label: 'window 1024', v: WIN_BIG.win, color: COL.grn, text: c(WIN_BIG.win) }]} />}
      {s(6) && <Label position={[-4.75, -1.0, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`cache: ${nz(gib(WIN_BIG.cacheFull), 2)} GiB against ${nz(WIN_BIG.cacheWin / 2 ** 20, 0)} MiB per conversation`}</Label>}
      <Card title="score pairs, with and without" tone="green" rows={[`n = 8, full causal: 1+2+...+8 = ${WIN_HAND.full}`, `window 3: 1 + 2 + 3 for the first three = ${1 + 2 + 3}`, `then 3 each for the other 5: 5 × 3 = ${5 * 3}`, `window total ${1 + 2 + 3} + ${5 * 3} = ${WIN_HAND.win}`, `n = 8192: ${c(WIN_BIG.full)} pairs full`, `window 1,024: ${c(WIN_BIG.win)} pairs, ${nz(WIN_BIG.full / WIN_BIG.win, 1)}× fewer`, `information still hops: 32 layers × 1,024 reach ${c(WIN_BIG.reach)}`]} />
    </group>
  );
}
export function AttnVarMovie() {
  return <Mv<A5> keys={['hand', 'cache', 'window']} dur={{ hand: dur(7), cache: dur(7), window: dur(7) }}
    cap={{ hand: '1 · Share key and value sets between heads', cache: '2 · What the sharing does to the cache', window: '3 · Keep only a window of keys' }} names={{ hand: '1 by hand', cache: '2 cache', window: '3 window' }}
    render={(k) => (k === 'hand' ? <A5Hand /> : k === 'cache' ? <A5Cache /> : <A5Window />)} />;
}

/* ================= 6. the gated MLP ================= */
type M6 = 'hand' | 'gate' | 'count';
function M6Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`one token x = (${MX.join(', ')}) through a 3 → 2 → 3 gated block (weights assumed)`}</Note>
      <Tab x={-4.75} top={1.3} cols={['unit 1', 'unit 2']} lw={2.0} cw={0.9} ch={0.36} show={(i) => s(i + 1)}
        rows={[
          { label: 'a = x·W1', cells: GA.map((v) => ({ t: s2(v, 2), fill: FILL.blu })) },
          { label: 'swish(a) = a·σ(a)', cells: GS.map((v) => ({ t: s2(v, 3), fill: FILL.blu })) },
          { label: 'b = x·W3 (gate)', cells: GB.map((v) => ({ t: s2(v, 2), fill: FILL.amb })) },
          { label: 'swish(a) × b', cells: GG.map((v) => ({ t: s2(v, 3), fill: FILL.ok })) },
        ]} />
      {s(5) && <Label position={[-4.75, -0.35, 0.1]} size={0.13} color={COL.red} anchorX="left">{`out = (${GG.map((v) => s2(v, 3)).join(', ')}) · W2 = (${GOUT.map((v) => s2(v, 3)).join(', ')})`}</Label>}
      <Card title="swish a, gate by b, project down" rows={['a = (1×0.5 − 1×0.2 + 2×0.1, ...) = (0.5, 0.5)', `σ(0.5) = ${nz(1 / (1 + Math.exp(-0.5)), 4)}, so swish(0.5) = ${nz(swish(0.5), 4)}`, `b = (1×0.3 + 1×0.2 + 2×0.6, ...) = (${GB.map((v) => nz(v, 1)).join(', ')})`, `gated: ${nz(GS[0], 3)}×1.7 = ${nz(GG[0], 3)}, ${nz(GS[1], 3)}×0.1 = ${nz(GG[1], 3)}`, 'the gate lets unit 1 through and nearly shuts unit 2', `W2 turns 2 numbers back into 3: (${GOUT.map((v) => s2(v, 3)).join(', ')})`, `a plain ReLU block, same x: (${ROUT.map((v) => s2(v, 2)).join(', ')})`]} />
    </group>
  );
}
function M6Gate() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the gate b decides how much of swish(a) passes, per unit</Note>
      <Bars x0={-2.9} top={1.2} gap={0.34} W={2.2} max={1.8} show={(i) => s(i + 1)} items={[
        { label: 'unit 1: swish(a)', v: GS[0], color: COL.blu, text: nz(GS[0], 3) }, { label: 'unit 1: gate b', v: GB[0], color: COL.amb, text: nz(GB[0], 2) }, { label: 'unit 1: passed', v: GG[0], color: COL.grn, text: nz(GG[0], 3) },
        { label: 'unit 2: swish(a)', v: GS[1], color: COL.blu, text: nz(GS[1], 3) }, { label: 'unit 2: gate b', v: GB[1], color: COL.amb, text: nz(GB[1], 2) }, { label: 'unit 2: passed', v: GG[1], color: COL.grn, text: nz(GG[1], 3) },
      ]} />
      <Card title="a learned, per-unit valve" tone="violet" rows={['the same swish(a) = 0.311 in both units', 'unit 1: gate 1.7 multiplies it up to 0.529', 'unit 2: gate 0.1 shrinks it to 0.031', 'a plain ReLU would pass both with no say', 'the gate is computed from the same token, by its own W3', 'which features pass depends on the input, learned in training']} />
    </group>
  );
}
function M6Count() {
  const s = useRow();
  const m = MLP_COUNT;
  return (
    <group>
      <Note y={1.78}>weights in one block at d = 64</Note>
      <Bars x0={-2.9} top={1.2} gap={0.45} W={2.2} max={m.swiglu} show={(i) => s(i * 2 + 1)} items={[{ label: 'ReLU, width 256', v: m.relu, color: COL.slate, text: c(m.relu) }, { label: 'gated, width 170⅔', v: m.swigluSame, color: COL.blu, text: c(m.swigluSame) }, { label: 'gated, width 176', v: m.swiglu, color: COL.grn, text: c(m.swiglu) }]} />
      <Card title="three matrices instead of two" tone="green" rows={['ReLU block: W1 (64×256) and W2 (256×64)', `2 × 64 × 256 = ${c(m.relu)}`, 'gated block: W1, W3 (64×h) and W2 (h×64)', 'three matrices: 3 × 64 × h', `same budget needs h = 8×64/3 = ${nz(m.exact, 2)}`, `round to a multiple of 16: h = ${SM.h}`, `3 × 64 × ${SM.h} = ${c(m.swiglu)}`, 'the 8/3 rule is why gated widths look odd']} />
    </group>
  );
}
export function SwigluMovie() {
  return <Mv<M6> keys={['hand', 'gate', 'count']} dur={{ hand: dur(7), gate: dur(6), count: dur(8) }}
    cap={{ hand: '1 · One token through a gated block', gate: '2 · The gate as a valve', count: '3 · Why three matrices and an odd width' }} names={{ hand: '1 by hand', gate: '2 the gate', count: '3 weights' }}
    render={(k) => (k === 'hand' ? <M6Hand /> : k === 'gate' ? <M6Gate /> : <M6Count />)} />;
}

/* ================= 7. mixture of experts, one token ================= */
type E7 = 'hand' | 'load' | 'count';
function E7Hand() {
  const s = useRow();
  const ex = MOE_LOGITS.map(Math.exp);
  return (
    <group>
      <Note y={1.78}>{`token x = (${MOE.x.join(', ')}); a router scores 4 experts (weights assumed)`}</Note>
      <Tab x={-4.75} top={1.3} cols={['score', 'e^score', 'chance']} lw={1.1} cw={0.8} ch={0.34} show={(i) => s(i + 1)}
        rows={MOE_LOGITS.map((v, i) => ({ label: `expert ${i}`, cells: [{ t: s2(v, 1) }, { t: nz(ex[i], 3) }, { t: nz(MOE_P[i], 3), fill: MOE_TOP.some((t) => t.i === i) ? FILL.ok : FILL.neu }] }))} />
      {s(5) && <Label position={[-4.75, -0.2, 0.1]} size={0.12} color={COL.org} anchorX="left">{`top 2: experts ${MOE_TOP[0].i} and ${MOE_TOP[1].i}; the other two do no work`}</Label>}
      {s(6) && <Label position={[-4.75, -0.6, 0.1]} size={0.13} color={COL.red} anchorX="left">{`weights ${MOE_W.map((v) => nz(v, 3)).join(' and ')}; output (${MOE_Y.map((v) => s2(v, 3)).join(', ')})`}</Label>}
      <Card title="route one token" rows={['score = x · router column: 1.0+0.2 = 1.2, ...', `e^1.2 = ${nz(ex[0], 3)}, sum of all four = ${nz(ex.reduce((a, b) => a + b, 0), 3)}`, `chance of expert 0 = ${nz(MOE_P[0], 3)}; expert 2 = ${nz(MOE_P[2], 3)}`, `keep the top 2, renormalise: ${nz(MOE_TOP[0].p, 3)} / ${nz(MOE_TOP[0].p + MOE_TOP[1].p, 3)} = ${nz(MOE_W[0], 3)}`, `and ${nz(MOE_TOP[1].p, 3)} / ${nz(MOE_TOP[0].p + MOE_TOP[1].p, 3)} = ${nz(MOE_W[1], 3)}`, `expert outputs (assumed): (0.5, −0.2) and (0.1, 0.6)`, `y = ${nz(MOE_W[0], 3)}×(0.5, −0.2) + ${nz(MOE_W[1], 3)}×(0.1, 0.6) = (${MOE_Y.map((v) => s2(v, 3)).join(', ')})`]} />
    </group>
  );
}
function E7Load() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>first choice of 8 tokens (assumed): who gets the work?</Note>
      <Bars x0={-2.9} top={1.2} gap={0.42} W={2.2} max={8} show={(i) => s(i + 1)} items={MOE_LOAD.map((n, i) => ({ label: `expert ${i}`, v: n, color: n > MOE_FAIR ? COL.red : n === 0 ? COL.slate : COL.grn, text: `${n}` }))} />
      {s(5) && <R x={-2.9 + (MOE_FAIR / 8) * 2.2} y={-0.6} w={0.02} h={1.95} color={COL.ink} z={0.08} />}
      {s(5) && <Label position={[-2.9 + (MOE_FAIR / 8) * 2.2, -0.75, 0.1]} size={0.11} color={COL.ink}>fair share 2</Label>}
      <Card title="why a balance term is added" tone="rose" rows={[`8 tokens, 4 experts: a fair share is ${MOE_FAIR} each`, `expert 0 gets ${MOE_LOAD[0]}: ${nz(MOE_LOAD[0] / MOE_FAIR, 1)}× its share`, `expert 3 gets ${MOE_LOAD[3]}: it learns nothing`, 'the busy one is the slow one: the others wait', 'an extra loss term pushes the router toward even load', 'otherwise a few experts take over, the rest go idle']} />
    </group>
  );
}
function E7Count() {
  const s = useRow();
  const p = MOE_PARAMS;
  return (
    <group>
      <Note y={1.78}>the small model with its MLP swapped for 4 experts, top-2</Note>
      <Bars x0={-2.9} top={1.2} gap={0.45} W={2.2} max={p.total} show={(i) => s(i * 2 + 1)} items={[{ label: 'dense model', v: p.dense, color: COL.slate, text: c(p.dense) }, { label: 'MoE, total', v: p.total, color: COL.vio, text: c(p.total) }, { label: 'MoE, used a token', v: p.active, color: COL.grn, text: c(p.active) }]} />
      <Card title="knowledge held, against work done" tone="violet" rows={[`one expert = one gated MLP = ${c(p.mlp)} weights`, `router: 64 × 4 = ${c(p.router)} weights a layer`, `dense total: ${c(p.dense)}`, `MoE total: ${c(p.total)} (4 experts a layer)`, `used by one token (2 experts): ${c(p.active)}`, `${nz(p.total / p.dense, 2)}× the weights, ${nz(p.active / p.dense, 2)}× the work`, 'all experts still sit in memory']} />
    </group>
  );
}
export function MoeMovie() {
  return <Mv<E7> keys={['hand', 'load', 'count']} dur={{ hand: dur(7), load: dur(6), count: dur(7) }}
    cap={{ hand: '1 · Route one token to two experts', load: '2 · Who gets the work', count: '3 · Total weights against weights used' }} names={{ hand: '1 by hand', load: '2 load', count: '3 weights' }}
    render={(k) => (k === 'hand' ? <E7Hand /> : k === 'load' ? <E7Load /> : <E7Count />)} />;
}

/* ================= 8. count every weight ================= */
type P8 = 'hand' | 'total' | 'big';
function P8Hand() {
  const s = useRow();
  const L = SM_LAYER;
  const rows: [string, string, number][] = [['Wq', '64 × 64', L.wq], ['Wk', '64 × 32', L.wk], ['Wv', '64 × 32', L.wv], ['Wo', '64 × 64', L.wo], ['W1 gate', `64 × ${SM.h}`, SM.d * SM.h], ['W3 value', `64 × ${SM.h}`, SM.d * SM.h], ['W2 down', `${SM.h} × 64`, SM.d * SM.h], ['2 norms', '2 × 64', L.norms]];
  return (
    <group>
      <Note y={1.78}>one layer of the small model: d 64, 4 heads, 2 KV heads, MLP width 176</Note>
      <Tab x={-4.75} top={1.4} cols={['shape', 'numbers']} lw={1.2} cw={1.05} ch={0.3} size={0.11} show={(i) => s(i)}
        rows={rows.map(([n, sh, v], i) => ({ label: n, cells: [{ t: sh, fill: i < 4 ? FILL.blu : i < 7 ? FILL.vio : FILL.amb }, { t: c(v) }] }))} />
      {s(8) && <Label position={[-4.75, -1.2, 0.1]} size={0.14} color={COL.red} anchorX="left">{`one layer = ${c(L.total)} numbers`}</Label>}
      <Card title="add the layer up" rows={[`attention: ${c(L.wq)} + ${c(L.wk)} + ${c(L.wv)} + ${c(L.wo)} = ${c(L.attn)}`, `gated MLP: 3 × 64 × ${SM.h} = ${c(L.mlp)}`, `two norm gains: 2 × 64 = ${c(L.norms)}`, `layer = ${c(L.attn)} + ${c(L.mlp)} + ${c(L.norms)}`, `= ${c(L.total)}`, `the MLP is ${pc(L.mlp / L.total, 0)} of the layer`, 'no biases: modern blocks usually drop them']} />
    </group>
  );
}
function P8Total() {
  const s = useRow();
  const T = SM_TOTAL;
  return (
    <group>
      <Note y={1.78}>the whole small model, in weights</Note>
      <Bars x0={-2.9} top={1.2} gap={0.45} W={2.2} max={T.untied} show={(i) => s(i * 2 + 1)} items={[{ label: `4 layers`, v: T.layers, color: COL.blu, text: c(T.layers) }, { label: 'input table', v: T.embed, color: COL.org, text: c(T.embed) }, { label: 'output table (untied)', v: T.embed, color: COL.slate, text: c(T.embed) }]} />
      <Card title="four layers and two tables" tone="blue" rows={[`4 layers × ${c(SM_LAYER.total)} = ${c(T.layers)}`, `input table: ${c(SM.V)} × 64 = ${c(T.embed)}`, `final norm: ${SM.d}`, `tied output: ${c(T.layers)} + ${c(T.embed)} + ${SM.d} = ${c(T.tied)}`, `untied adds ${c(T.embed)} more: ${c(T.untied)}`, `the input table is ${pc(T.embed / T.tied, 0)} of the tied model`, 'a tiny model is mostly vocabulary']} />
    </group>
  );
}
function P8Big() {
  const s = useRow();
  const T = BIG_TOTAL, L = BIG_LAYER;
  return (
    <group>
      <Note y={1.78}>an 8-billion-class shape (assumed): d 4096, 32 layers, 32 heads, 8 KV heads, MLP 14,336, vocabulary 128,000</Note>
      <Bars x0={-2.9} top={1.2} gap={0.45} W={2.2} max={T.layers} show={(i) => s(i * 2 + 1)} items={[{ label: '32 layers', v: T.layers, color: COL.blu, text: `${nz(T.layers / 1e9, 2)} B` }, { label: 'input table', v: T.embed, color: COL.org, text: `${nz(T.embed / 1e9, 2)} B` }, { label: 'output table', v: T.embed, color: COL.slate, text: `${nz(T.embed / 1e9, 2)} B` }]} />
      <Card title="same sum, bigger numbers" tone="amber" rows={[`attention: ${c(L.attn)}`, `gated MLP: 3 × 4096 × 14336 = ${c(L.mlp)}`, `layer total: ${c(L.total)}`, `32 layers: ${c(T.layers)}`, `two tables: 2 × ${c(BIG.V * BIG.d)} = ${c(2 * T.embed)}`, `total ${c(T.untied)}, about ${nz(T.untied / 1e9, 2)} billion`, `tables are only ${pc(2 * T.embed / T.untied, 1)} of it`, 'width and depth, not vocabulary, now carry the size']} />
    </group>
  );
}
export function ParamMovie() {
  return <Mv<P8> keys={['hand', 'total', 'big']} dur={{ hand: dur(9), total: dur(7), big: dur(8) }}
    cap={{ hand: '1 · Every matrix of one layer', total: '2 · The whole small model', big: '3 · The same sum at 8 billion' }} names={{ hand: '1 by hand', total: '2 whole model', big: '3 at scale' }}
    render={(k) => (k === 'hand' ? <P8Hand /> : k === 'total' ? <P8Total /> : <P8Big />)} />;
}
