/**
 * LLM evaluation + serving story movies, part 3: batching, paged KV memory, speculative decoding, quantisation, the sizing sheet.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: evsStoryData.ts.
 */
import {
  BAT_CT, BAT_HAND, BAT_SLOTS, BAT_ST, BAT_WORK, BIG, BLOCK, BLOCK_B, FORMATS, FREE_B, KV_CTX, KV_TOK, MAXLEN, PG_BIG, PG_POOL, PG_ROWS, Q4, Q4_MAX, Q8, Q8_MAX, QMAX, QW, SHARE, SHARE_BLOCKS, SHARE_SAVED_B, SHARE_SAVED_BLOCKS,
  SP_ACC, SP_ACCEPTED_MASS, SP_ALPHA, SP_ALPHAS, SP_DRAFT_COST, SP_K, SP_OUT, SP_P, SP_Q, SP_RES, SP_SIM, SP_TOK, SP_TRACE, N_FOR_3PT, TOK_S_1, W_BYTES, c, gb, nz, pc, specSpeed, specTokens, util,
} from './evsStoryData';
import { Bars, Card, Chain, COL, FILL, Label, Mv, Note, R, Tab, VB, dur, useRow } from './EvsKit';

/* ================= 9. static versus continuous batching ================= */
type T9 = 'hand' | 'util' | 'big';
const LANE = [COL.blu, COL.org, COL.grn, COL.vio, COL.teal, COL.amb];
function Lanes({ segs, top, scale, x0, shown }: { segs: { r: number; slot: number; start: number; end: number }[]; top: number; scale: number; x0: number; shown: (r: number) => boolean }) {
  return (
    <group>
      {segs.map((q) => shown(q.r) && (
        <group key={q.r}>
          <R x={x0 + q.start * scale} y={top - q.slot * 0.3} w={(q.end - q.start) * scale - 0.03} h={0.24} color={LANE[q.r % LANE.length]} opacity={0.75} z={0.05} />
          <Label position={[x0 + ((q.start + q.end) / 2) * scale, top - q.slot * 0.3 + 0.12, 0.1]} size={0.11} color="#ffffff">{`${q.end - q.start}`}</Label>
        </group>
      ))}
    </group>
  );
}
function T9Hand() {
  const s = useRow();
  const sc = 0.2, x0 = -4.6;
  return (
    <group>
      <Note y={1.78}>{`6 requests of ${BAT_HAND.join(', ')} tokens; ${BAT_SLOTS} slots; 1 step = 1 token`}</Note>
      <Label position={[-4.75, 1.42, 0.1]} size={0.12} color={COL.slate} anchorX="left">static: wait for the longest in the group</Label>
      <Lanes segs={BAT_ST.segs} top={1.05} scale={sc} x0={x0} shown={(r) => s(r < 3 ? 2 : 4)} />
      {s(5) && <R x={x0 + BAT_ST.steps * sc} y={0.3} w={0.02} h={1.0} color={COL.red} z={0.08} />}
      <Label position={[-4.75, 0.0, 0.1]} size={0.12} color={COL.slate} anchorX="left">continuous: refill a slot the moment it frees</Label>
      <Lanes segs={BAT_CT.segs} top={-0.35} scale={sc} x0={x0} shown={() => s(6)} />
      {s(6) && <R x={x0 + BAT_CT.steps * sc} y={-1.0} w={0.02} h={1.0} color={COL.grn} z={0.08} />}
      <Card title="count the steps" rows={['static batch 1: slots 4, 12, 5', 'it ends when the 12 ends: 12 steps', 'batch 2: 9, 3, 7 → 9 steps', `static total = 12 + 9 = ${BAT_ST.steps}`, `continuous: slot 1 takes #4 at step 4`, 'the last lane ends at step 15', `work = ${BAT_HAND.join(' + ')} = ${BAT_WORK}`, `${BAT_ST.steps} steps against ${BAT_CT.steps}`]} />
    </group>
  );
}
function T9Util() {
  const s = useRow();
  const us = util(BAT_ST.steps, BAT_SLOTS, BAT_WORK), uc = util(BAT_CT.steps, BAT_SLOTS, BAT_WORK);
  return (
    <group>
      <Note y={1.78}>share of slot-steps that produced a token</Note>
      <Bars x0={-2.9} top={1.15} gap={0.5} W={2.2} max={1} show={(i) => s(i * 2 + 1)} items={[{ label: 'static', v: us, color: COL.org, text: pc(us, 1) }, { label: 'continuous', v: uc, color: COL.grn, text: pc(uc, 1) }]} />
      <Card title="utilisation" tone="green" rows={[`slot-steps available: ${BAT_ST.steps} × ${BAT_SLOTS} = ${BAT_ST.steps * BAT_SLOTS}`, `tokens made: ${BAT_WORK}`, `${BAT_WORK} / ${BAT_ST.steps * BAT_SLOTS} = ${pc(us, 1)}`, `continuous: ${BAT_WORK} / ${BAT_CT.steps * BAT_SLOTS} = ${pc(uc, 1)}`, 'same model, same GPU, fewer idle slots', 'scheduling happens every step']} />
    </group>
  );
}
function T9Big() {
  const s = useRow();
  const us = util(BIG.st.steps, BIG.slots, BIG.work), uc = util(BIG.ct.steps, BIG.slots, BIG.work);
  return (
    <group>
      <Note y={1.78}>{`64 seeded requests (lengths 4 to ${BIG.max}), ${BIG.slots} slots`}</Note>
      <Bars x0={-2.9} top={1.25} gap={0.45} W={2.2} max={BIG.st.steps} show={(i) => s(i * 2 + 1)} items={[{ label: 'static steps', v: BIG.st.steps, color: COL.org, text: c(BIG.st.steps) }, { label: 'continuous steps', v: BIG.ct.steps, color: COL.grn, text: c(BIG.ct.steps) }]} />
      <Bars x0={-2.9} top={0.2} gap={0.45} W={2.2} max={1} show={(i) => s(i * 2 + 5)} items={[{ label: 'static use', v: us, color: COL.org, text: pc(us, 1) }, { label: 'continuous use', v: uc, color: COL.grn, text: pc(uc, 1) }]} />
      <Card title="a longer queue" tone="amber" rows={[`${BIG.lens.length} requests, mean ${nz(BIG.mean, 1)} tokens, longest ${BIG.max}`, `work = ${c(BIG.work)} token-steps`, `static: ${c(BIG.st.steps)} steps, ${pc(us, 1)} used`, `continuous: ${c(BIG.ct.steps)} steps, ${pc(uc, 1)} used`, `${nz(BIG.st.steps / BIG.ct.steps, 2)}× faster to drain`, 'the more uneven the lengths, the more it helps', '(lengths are a seeded assumption)']} />
    </group>
  );
}
export function BatchMovie() {
  return <Mv<T9> keys={['hand', 'util', 'big']} dur={{ hand: dur(8), util: dur(6), big: dur(7) }}
    cap={{ hand: '1 · Six requests, two schedules', util: '2 · Idle slots as a percentage', big: '3 · The same idea on 64 requests' }} names={{ hand: '1 by hand', util: '2 utilisation', big: '3 longer queue' }}
    render={(k) => (k === 'hand' ? <T9Hand /> : k === 'util' ? <T9Util /> : <T9Big />)} />;
}

/* ================= 10. paged KV memory ================= */
type G10 = 'hand' | 'pool' | 'share';
const MiB = 2 ** 20;
function G10Hand() {
  const s = useRow();
  const r = PG_ROWS[0];
  return (
    <group>
      <Note y={1.78}>{`memory in blocks of ${BLOCK} tokens; take only what you need`}</Note>
      {Array.from({ length: r.blocks }, (_, b) => s(1 + b) && Array.from({ length: BLOCK }, (__, t) => { const used = b * BLOCK + t < r.len; return <R key={`${b}-${t}`} x={-4.7 + b * 1.45 + t * 0.08} y={1.15} w={0.07} h={0.3} color={used ? COL.blu : '#e2e8f0'} z={0.05} />; }))}
      {s(4) && <Label position={[-4.75, 0.8, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`37 tokens (blue) in 3 blocks of 16; ${r.slack} slots unused (grey)`}</Label>}
      <Tab x={-4.75} top={0.3} cols={['blocks', 'unused', 'MiB']} lw={1.3} cw={0.85} ch={0.3} show={(i) => s(4 + i)}
        rows={PG_ROWS.map((q) => ({ label: `${c(q.len)} tokens`, cells: [{ t: String(q.blocks) }, { t: String(q.slack), fill: FILL.amb }, { t: nz(q.pagedBytes / MiB, 0), fill: FILL.blu }] }))} />
      <Card title="blocks, by hand" tone="blue" rows={[`block = ${BLOCK} × 128 KiB = ${BLOCK_B / MiB} MiB`, `37 tokens: ceil(37 / 16) = ${r.blocks} blocks`, `${r.blocks} × 16 = ${r.blocks * BLOCK} slots, ${r.slack} unused`, `reserve-max way: ${c(MAXLEN)} slots, ${c(MAXLEN - r.len)} unused`, `180 tokens: ${PG_ROWS[1].blocks} blocks, ${PG_ROWS[1].slack} unused`, `700 tokens: ${PG_ROWS[2].blocks} blocks, ${PG_ROWS[2].slack} unused`, `1,500 tokens: ${PG_ROWS[3].blocks} blocks, ${PG_ROWS[3].slack} unused`, 'waste is under one block a sequence']} />
    </group>
  );
}
function G10Pool() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`${gb(FREE_B, 0)} GB free, 300 seeded conversations (mean ${nz(PG_BIG.mean, 0)} tokens)`}</Note>
      <Bars x0={-2.9} top={1.2} gap={0.5} W={2.2} max={PG_BIG.fitPaged} show={(i) => s(i * 2 + 4)} items={[{ label: 'reserve max', v: PG_BIG.fitRes, color: COL.org, text: String(PG_BIG.fitRes) }, { label: 'paged', v: PG_BIG.fitPaged, color: COL.grn, text: String(PG_BIG.fitPaged) }]} />
      <Bars x0={-2.9} top={-0.1} gap={0.5} W={2.2} max={1} show={(i) => s(i * 2 + 6)} items={[{ label: 'wasted: reserve', v: PG_BIG.wasteRes, color: COL.org, text: pc(PG_BIG.wasteRes, 1) }, { label: 'wasted: paged', v: PG_BIG.wastePaged, color: COL.grn, text: pc(PG_BIG.wastePaged, 1) }]} />
      <Card title="conversations that fit" tone="green" rows={[`pool = ${gb(FREE_B, 0)}e9 / ${BLOCK_B / MiB} MiB = ${c(PG_POOL)} blocks`, `reserve ${c(MAXLEN)} tokens each: ${PG_BIG.fitRes} fit`, `mean blocks used: ${nz(PG_BIG.meanBlocks, 1)}`, `${c(PG_POOL)} / ${nz(PG_BIG.meanBlocks, 1)} = ${PG_BIG.fitPaged} fit`, `${nz(PG_BIG.fitPaged / PG_BIG.fitRes, 1)}× more conversations`, `waste ${pc(PG_BIG.wasteRes, 1)} → ${pc(PG_BIG.wastePaged, 1)}`, 'a block table maps tokens to blocks']} />
    </group>
  );
}
function G10Share() {
  const s = useRow();
  const un = SHARE.reqs * SHARE_BLOCKS;
  return (
    <group>
      <Note y={1.78}>{`${SHARE.reqs} requests start with the same ${SHARE.prefix}-token system prompt`}</Note>
      <Bars x0={-2.9} top={1.1} gap={0.5} W={2.2} max={un} show={(i) => s(i * 2 + 4)} items={[{ label: 'blocks, copied', v: un, color: COL.org, text: c(un) }, { label: 'blocks, shared', v: SHARE_BLOCKS, color: COL.grn, text: String(SHARE_BLOCKS) }]} />
      <Card title="share the prefix" tone="violet" rows={[`${SHARE.prefix} / ${BLOCK} = ${SHARE_BLOCKS} blocks`, `copied: ${SHARE.reqs} × ${SHARE_BLOCKS} = ${c(un)} blocks`, `shared: ${SHARE_BLOCKS} blocks, ${SHARE.reqs} pointers`, `saved ${c(SHARE_SAVED_BLOCKS)} blocks`, `= ${gb(SHARE_SAVED_B, 2)} GB`, 'the keys depend only on the tokens before', 'so identical prefix, identical cache']} />
    </group>
  );
}
export function PageMovie() {
  return <Mv<G10> keys={['hand', 'pool', 'share']} dur={{ hand: dur(8), pool: dur(7), share: dur(7) }}
    cap={{ hand: '1 · Blocks of 16 tokens, by hand', pool: '2 · How many more conversations fit', share: '3 · Shared prefixes share blocks' }} names={{ hand: '1 by hand', pool: '2 the pool', share: '3 sharing' }}
    render={(k) => (k === 'hand' ? <G10Hand /> : k === 'pool' ? <G10Pool /> : <G10Share />)} />;
}

/* ================= 11. speculative decoding ================= */
type S11 = 'hand' | 'trace' | 'speed';
const f2 = (v: number) => nz(v, 2);
function S11Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>a small draft model q guesses; the big model p checks and fixes</Note>
      <Tab x={-4.75} top={1.28} cols={['p big', 'q draft', 'keep', 'q×keep', 'redraw', 'final']} lw={0.45} cw={0.68} ch={0.34} show={() => s(1)}
        rows={SP_TOK.map((t, i) => ({ label: t, cells: [{ t: f2(SP_P[i]), fill: FILL.blu }, { t: f2(SP_Q[i]), fill: FILL.amb }, { t: f2(SP_ACC[i]) }, { t: f2(SP_ACCEPTED_MASS[i]) }, { t: f2(SP_RES[i]) }, { t: f2(SP_OUT[i]), fill: FILL.ok }] }))} />
      {s(3) && <R x={-4.75 + 0.45 + 3 * 0.68} y={1.28 - 4 * 0.34 - 0.05} w={0.68} h={0.04} color={COL.red} z={0.08} />}
      {s(4) && <Label position={[-4.75, -0.35, 0.1]} size={0.13} color={COL.red} anchorX="left">{`kept mass 0.4 + 0.3 + 0.1 + 0.05 = ${f2(SP_ALPHA)}`}</Label>}
      {s(7) && <Label position={[-4.75, -0.9, 0.1]} size={0.14} color={COL.grn} anchorX="left">final column = the big model, exactly</Label>}
      <Card title="why output is unchanged" tone="violet" rows={['draft proposes x with chance q(x)', 'keep it with chance min(1, p/q)', 'keep: 1, 0.75, 1, 0.5 for A, B, C, D', `kept mass q × keep, sum α = ${f2(SP_ALPHA)}`, `rejected ${f2(1 - SP_ALPHA)}: redraw from max(0, p−q)`, 'redraw: (.1, 0, .05, 0) / .15', `final = kept + ${f2(1 - SP_ALPHA)} × redraw`, `${SP_OUT.map(f2).join(' ')} = p`]} />
    </group>
  );
}
function S11Trace() {
  const s = useRow();
  const R_ = SP_TRACE.rows;
  const items = [...R_.map((r) => `${SP_TOK[r.prop]} ${r.ok ? '✓' : '✗'}`), ...(SP_TRACE.out !== null ? [`${SP_TOK[SP_TRACE.out]} (fix)`] : [])];
  return (
    <group>
      <Note y={1.78}>one pass: four guesses, checked by the big model at once</Note>
      <Chain y={0.9} x0={-4.7} w={0.84} gap={0.06} items={items} show={(i) => s(i + 1)} colors={items.map((t) => (t.includes('✗') ? COL.red : t.includes('fix') ? COL.vio : COL.grn))} />
      {R_.map((r, i) => s(i + 1) && <group key={i}><Label position={[-4.7 + 0.42 + i * 0.9, 0.5, 0.1]} size={0.1} color={COL.slate}>{`p/q ${f2(r.ratio)}`}</Label><Label position={[-4.7 + 0.42 + i * 0.9, 0.32, 0.1]} size={0.1} color={COL.slate}>{`draw ${f2(r.r)}`}</Label></group>)}
      {s(6) && <Label position={[-4.75, -0.2, 0.1]} size={0.14} color={COL.red} anchorX="left">{`this pass kept ${SP_TRACE.kept}, then one fix: ${SP_TRACE.kept + 1} tokens for one big-model pass`}</Label>}
      <Card title="a traced pass (seeded)" tone="blue" rows={R_.map((r) => `guess ${SP_TOK[r.prop]}: p/q = ${f2(r.ratio)}, draw ${f2(r.r)}: ${r.ok ? 'keep' : 'reject'}`).concat([`on reject, redraw → ${SP_TRACE.out !== null ? SP_TOK[SP_TRACE.out] : '-'}`, 'guesses after a reject are thrown away', `tokens this pass: ${SP_TRACE.kept + 1}`, 'if all 4 are kept, a 5th comes free'])} />
    </group>
  );
}
function S11Speed() {
  const s = useRow();
  const h = SP_SIM.hist.slice(1), mx = Math.max(...h);
  return (
    <group>
      <Note y={1.78}>{`tokens per big-model pass, 20,000 seeded passes, k = ${SP_K} guesses`}</Note>
      {h.map((v, i) => s(1) && <VB key={i} x={-3.9 + i * 0.7} y0={-0.2} w={0.5} h={(v / mx) * 1.5} color={COL.blu} text={pc(v / 20000, 0)} label={`${i + 1}`} />)}
      <Tab x={-4.75} top={-0.85} cols={['tokens', 'speed-up']} lw={0.9} cw={1.0} ch={0.28} show={(i) => s(3 + i)}
        rows={SP_ALPHAS.map((q) => ({ label: `α = ${f2(q.a)}`, cells: [{ t: f2(q.tok), fill: FILL.blu }, { t: `${f2(q.speed)}×`, fill: FILL.ok }] }))} />
      <Card title="expected tokens" tone="green" rows={['E = (1 − α^(k+1)) / (1 − α)', `α = ${f2(SP_ALPHA)}, k = ${SP_K}: 1 − ${nz(SP_ALPHA ** 5, 4)} = ${nz(1 - SP_ALPHA ** 5, 4)}`, `${nz(1 - SP_ALPHA ** 5, 4)} / ${f2(1 - SP_ALPHA)} = ${nz(specTokens(SP_ALPHA, SP_K), 3)}`, `simulation: ${nz(SP_SIM.mean, 3)}`, `draft step costs ${pc(SP_DRAFT_COST, 0)} of a pass (assumed)`, `pass cost 1 + 4 × 0.1 = ${nz(1 + SP_K * SP_DRAFT_COST, 1)}`, `${nz(specTokens(SP_ALPHA, SP_K), 2)} / 1.4 = ${nz(specSpeed(SP_ALPHA, SP_K), 2)}× faster`, 'same distribution, quicker']} />
    </group>
  );
}
export function SpecMovie() {
  return <Mv<S11> keys={['hand', 'trace', 'speed']} dur={{ hand: dur(8), trace: dur(8), speed: dur(8) }}
    cap={{ hand: '1 · Keep, reject, redraw: the output is still p', trace: '2 · One traced pass', speed: '3 · How many tokens a pass yields' }} names={{ hand: '1 by hand', trace: '2 one pass', speed: '3 the speed-up' }}
    render={(k) => (k === 'hand' ? <S11Hand /> : k === 'trace' ? <S11Trace /> : <S11Speed />)} />;
}

/* ================= 12. quantisation ================= */
type Q12 = 'hand' | 'size' | 'room';
function Q12Hand() {
  const s = useRow();
  const sg = (v: number) => (v < 0 ? '−' : '') + nz(Math.abs(v), 3);
  return (
    <group>
      <Note y={1.78}>{`one group of ${QW.length} weights shares one scale (weights assumed)`}</Note>
      <Tab x={-4.75} top={1.35} cols={['w', '8-bit', 'back', '4-bit', 'back']} lw={0.2} cw={0.85} ch={0.3} show={(i) => s(i < 1 ? 2 : i < 3 ? 4 : 6)}
        rows={QW.map((w, i) => ({ label: '', cells: [{ t: sg(w) }, { t: String(Q8[i].q), fill: FILL.blu }, { t: sg(Q8[i].back), fill: FILL.neu }, { t: String(Q4[i].q), fill: FILL.amb }, { t: sg(Q4[i].back), fill: FILL.neu }] }))} />
      {s(7) && <Label position={[-4.75, -0.7, 0.1]} size={0.13} color={COL.red} anchorX="left">{`worst error: 8-bit ${nz(Q8_MAX, 4)}, 4-bit ${nz(Q4_MAX, 4)}`}</Label>}
      <Card title="round to a grid" tone="amber" rows={[`largest |w| = ${nz(QMAX, 2)}`, `8-bit: scale = ${nz(QMAX, 2)} / 127 = ${nz(Q8[0].s, 5)}`, `0.30 / ${nz(Q8[0].s, 5)} = ${nz(0.3 / Q8[0].s, 1)} → ${Q8[0].q}`, `back: ${Q8[0].q} × scale = ${nz(Q8[0].back, 4)}`, `4-bit: scale = ${nz(QMAX, 2)} / 7 = ${nz(Q4[0].s, 4)}`, `0.30 / ${nz(Q4[0].s, 4)} = ${nz(0.3 / Q4[0].s, 2)} → ${Q4[0].q} → ${nz(Q4[0].back, 4)}`, `worst: 8-bit ${nz(Q8_MAX, 4)}; 4-bit ${nz(Q4_MAX, 4)} (w = 0.11)`, 'coarser grid, larger rounding error']} />
    </group>
  );
}
function Q12Size() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>8 billion weights; one 16-bit scale per 128 weights</Note>
      <Bars x0={-2.9} top={1.15} gap={0.4} W={2.2} max={FORMATS[0].bytes} show={(i) => s(i * 2 + 1)} items={FORMATS.map((f, i) => ({ label: f.k, v: f.bytes, color: [COL.org, COL.blu, COL.grn][i], text: `${gb(f.bytes, 2)} GB` }))} />
      <Bars x0={-2.9} top={-0.4} gap={0.4} W={2.2} max={FORMATS[2].tokS} show={(i) => s(i * 2 + 2)} items={FORMATS.map((f, i) => ({ label: 'tokens/s', v: f.tokS, color: [COL.org, COL.blu, COL.grn][i], text: c(f.tokS) }))} />
      <Card title="bytes and speed" tone="green" rows={['bits per weight: 16, 8 + 16/128, 4 + 16/128', `= 16, ${nz(FORMATS[1].bits, 3)}, ${nz(FORMATS[2].bits, 3)}`, `8e9 × bits / 8 = ${gb(FORMATS[0].bytes, 0)}, ${gb(FORMATS[1].bytes, 2)}, ${gb(FORMATS[2].bytes, 2)} GB`, `reads per token: 3.35e12 / bytes`, `= ${c(FORMATS[0].tokS)}, ${c(FORMATS[1].tokS)}, ${c(FORMATS[2].tokS)} tokens/s`, 'fewer bytes read, faster step', 'quality: measure on your task']} />
    </group>
  );
}
function Q12Room() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>freed weight memory becomes KV cache room (4,096-token chats)</Note>
      <Bars x0={-2.9} top={1.15} gap={0.4} W={2.2} max={FORMATS[2].fit4k} show={(i) => s(i * 2 + 1)} items={FORMATS.map((f, i) => ({ label: f.k, v: f.fit4k, color: [COL.org, COL.blu, COL.grn][i], text: `${f.fit4k} chats` }))} />
      <Card title="a second win" tone="blue" rows={[`bf16: (80 − 16) / 0.537 = ${FORMATS[0].fit4k}`, `8-bit: ${gb(FORMATS[1].free, 1)} GB free → ${FORMATS[1].fit4k}`, `4-bit: ${gb(FORMATS[2].free, 1)} GB free → ${FORMATS[2].fit4k}`, 'the KV cache itself can be quantised too', 'small models lose more than big ones', 'run the eval set before and after']} />
    </group>
  );
}
export function QuantMovie() {
  return <Mv<Q12> keys={['hand', 'size', 'room']} dur={{ hand: dur(8), size: dur(7), room: dur(6) }}
    cap={{ hand: '1 · Six weights rounded to a grid', size: '2 · What it does to size and speed', room: '3 · The memory it frees' }} names={{ hand: '1 by hand', size: '2 size and speed', room: '3 room' }}
    render={(k) => (k === 'hand' ? <Q12Hand /> : k === 'size' ? <Q12Size /> : <Q12Room />)} />;
}

/* ================= 13. the sizing sheet ================= */
type Z13 = 'sheet' | 'chain';
function Z13Sheet() {
  const s = useRow();
  const rows: [string, string][] = [['weights, bf16', `${gb(W_BYTES, 0)} GB`], ['one stream, batch 1', `${c(TOK_S_1)} tokens/s`], ['KV per token', `${KV_TOK / 1024} KiB`], ['4K chats that fit, reserved', String(KV_CTX[0].fit)], ['4K chats that fit, paged', String(PG_BIG.fitPaged)], ['speculative, α = 0.85', `${nz(specSpeed(SP_ALPHA, SP_K), 2)}× faster`], ['4-bit weights, one stream', `${c(FORMATS[2].tokS)} tokens/s`], ['questions for ±3 points', c(N_FOR_3PT)]];
  return (
    <group>
      <Note y={1.78}>numbers from this lesson (hardware and shape assumed)</Note>
      {rows.map(([k, v], i) => s(i) && (
        <group key={k}>
          <Label position={[-4.75, 1.3 - i * 0.38, 0.1]} size={0.13} color={COL.ink} anchorX="left">{k}</Label>
          <Label position={[-1.6, 1.3 - i * 0.38, 0.1]} size={0.13} color={COL.blu} anchorX="left">{v}</Label>
        </group>
      ))}
      <Card title="one deployment" tone="blue" rows={['8B model, 80 GB card, 3.35 TB/s', 'memory bandwidth sets one stream', 'KV cache sets how many streams', 'paging raises that count', 'speculation raises one stream', 'quantising does both', 'the eval number says if it all held', 'check quality after every change']} />
    </group>
  );
}
function Z13Chain() {
  const s = useRow();
  const lines = ['interval wide enough to decide?', '128 KiB a token: bytes known', `${KV_CTX[0].fit} / ${KV_CTX[1].fit} / ${KV_CTX[2].fit} chats at 4K / 32K / 128K`, 'schedule every step, not per group', 'blocks of 16 tokens, prefixes shared', 'a draft with a high α pays for itself'];
  return (
    <group>
      <Note y={1.78}>the order of questions in a design review</Note>
      <Chain y={1.2} x0={-4.7} w={0.72} gap={0.05} items={['quality', 'KV', 'fit', 'batch', 'pages', 'guess']} show={(i) => s(i)} colors={[COL.vio, COL.org, COL.blu, COL.teal, COL.grn, COL.amb]} />
      {lines.map((t, i) => s(i) && <Label key={t} position={[-4.75, 0.6 - i * 0.3, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`${i + 1}  ${t}`}</Label>)}
      <Card title="before you ship" tone="green" rows={['1 interval wide enough?', '2 bytes per token known?', '3 how many conversations fit?', '4 per-step scheduling on?', '5 paged, with prefix sharing?', '6 a draft worth running?', 'then quantise, and re-measure']} />
    </group>
  );
}
export function SheetMovie() {
  return <Mv<Z13> keys={['sheet', 'chain']} dur={{ sheet: dur(8), chain: dur(7) }}
    cap={{ sheet: '1 · Every number from the lesson in one sheet', chain: '2 · The order of questions' }} names={{ sheet: '1 the sheet', chain: '2 the order' }}
    render={(k) => (k === 'sheet' ? <Z13Sheet /> : <Z13Chain />)} />;
}
