/**
 * Prompt-engineering story movies, part 1: the prompt as tokens, order and the attention budget, zero-shot against few-shot, choosing and ordering examples.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: peStoryData.ts, rows: peRows.ts.
 */
import {
  ATT3, ATT_SLOTS, BASE_IN, BAL_EX, BY_GOLD, CALLS, DAY_UNITS, EX_TOK, K_ROWS, LABELS, ORDERS, ORD_BEST, ORD_WORST, OUT, OUT_PRICE, POOL, RAND4, RUNS_B, SKEW_EX, SLOT_RUN, TICKET, TICKET_TOKS, TK, U_BARE,
  attention, ci, f2, pc, shiftOf, N_SIM, REL, SLOT_BONUS,
} from './peStoryData';
import { r1g, r1h, r1p, r2g, r2h, r2p, r3g, r3h, r3p, r4g, r4h, r4p } from './peRows';
import { Bars, COL, Cell, Cols, FILL, LAB_FILL, Label, Mv, Outline, Strip, VBars, dur, useRow } from './PeKit';
import { Card, Note, Pic } from './BertcFit';

/* ================= 1. the task and the prompt as tokens ================= */
type A1 = 'tok' | 'stack' | 'bill';
function A1Tok() {
  const s = useRow();
  return (
    <Pic>
      <Note>the running task: label a support ticket as refund, shipping or login</Note>
      {s(0) && <Label position={[-4.75, 1.5, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`"${TICKET}"`}</Label>}
      {s(1) && <Strip x={-4.75} y={0.85} w={0.48} h={0.3} size={0.1} items={TICKET_TOKS.map((t, i) => ({ t, fill: i === 4 || i === 5 ? (s(2) ? FILL.amb : FILL.neu) : (s(3) ? FILL.ok : FILL.neu) }))} />}
      {s(2) && <Label position={[-4.75 + 5 * 0.48, 0.5, 0.1]} size={0.11} color={COL.org}>one word, two tokens</Label>}
      {s(4) && <Label position={[-4.75, 0.2, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`${TICKET_TOKS.length} tokens`}</Label>}
      {s(5) && <Strip x={-4.75} y={-0.4} w={1.2} h={0.32} size={0.11} items={[{ t: 'Ticket :', fill: FILL.blu }, { t: `${TICKET_TOKS.length} ticket tokens`, fill: FILL.ok }, { t: 'Label :', fill: FILL.blu }]} />}
      {s(5) && <Label position={[-4.75, -0.8, 0.1]} size={0.13} color={COL.blu} anchorX="left">{`2 + ${TICKET_TOKS.length} + 2 = ${TK.ticket} tokens`}</Label>}
      <Card title="tokens by hand" tone="blue" rows={r1h} />
    </Pic>
  );
}
const sg = (v: number) => (v < 0 ? `−${f2(-v)}` : `+${f2(v)}`);
const PIECES = [{ n: 'rule', v: TK.rule, f: FILL.blu }, { n: 'note', v: TK.n1, f: FILL.neu }, { n: 'note', v: TK.n2, f: FILL.neu }, { n: 'note', v: TK.n3, f: FILL.neu }, { n: 'ticket', v: TK.ticket, f: FILL.org }];
function A1Stack() {
  const s = useRow();
  const k = 4.6 / BASE_IN;
  const bar = (y: number, op?: boolean) => {
    let x = -4.75;
    return PIECES.map((p, i) => { const w = p.v * k, cx = x + w / 2; x += w; return <Cell key={i} x={cx} y={y} w={w} h={0.42} fill={p.f} text={op ? undefined : `${p.n} ${p.v}`} size={0.09} />; });
  };
  return (
    <Pic>
      <Note>the prompt as five pieces, one box per piece, width = tokens</Note>
      {s(0) && bar(1.2, true)}
      {s(1) && bar(1.2)}
      {s(2) && <Label position={[-4.75, 0.7, 0.1]} size={0.13} color={COL.blu} anchorX="left">{`in: ${BASE_IN} tokens`}</Label>}
      {s(3) && <Cell x={-4.75 + BASE_IN * k + 0.45} y={1.2} w={OUT * k + 0.3} h={0.42} fill={FILL.amb} text={`out ${OUT}`} size={0.09} />}
      {s(4) && [0, 1, 2].map((i) => <group key={i}>{bar(0.1 - i * 0.55, true)}<Label position={[-4.75 + BASE_IN * k + 0.2, 0.1 - i * 0.55, 0.1]} size={0.11} color={COL.slate} anchorX="left">{`call ${i + 1}`}</Label></group>)}
      <Card title="the prompt, piece by piece" tone="teal" rows={r1p} />
    </Pic>
  );
}
function A1Bill() {
  const s = useRow();
  return (
    <Pic>
      <Note>units paid for one call: input tokens at 1, output tokens at 3 (assumed)</Note>
      <Bars x0={-3.0} top={1.3} gap={0.45} W={2.4} max={U_BARE} show={(i) => (i < 3 ? s(1) : s(3))} items={[
        { label: 'input', v: BASE_IN, color: COL.blu, text: String(BASE_IN) }, { label: `output × ${OUT_PRICE}`, v: OUT * OUT_PRICE, color: COL.org, text: String(OUT * OUT_PRICE) }, { label: 'one call', v: U_BARE, color: COL.grn, text: String(U_BARE) },
        { label: 'the rule', v: TK.rule, color: COL.vio, text: String(TK.rule) }, { label: 'the ticket', v: TK.ticket, color: COL.amb, text: String(TK.ticket) }]} />
      {s(2) && <Label position={[-4.75, -1.15, 0.1]} size={0.13} color={COL.red} anchorX="left">{`a day: ${ci(CALLS)} calls × ${U_BARE} = ${ci(DAY_UNITS(U_BARE))} units`}</Label>}
      <Card title="what a prompt costs" tone="amber" rows={r1g} />
    </Pic>
  );
}
export function TokenMovie() {
  return <Mv<A1> keys={['tok', 'stack', 'bill']} dur={{ tok: dur(6), stack: dur(5), bill: dur(6) }}
    cap={{ tok: '1 · Counting the tokens of one ticket', stack: '2 · The prompt is five pieces', bill: '3 · What every call costs' }} names={{ tok: '1 by hand', stack: '2 the prompt', bill: '3 the bill' }}
    render={(k) => (k === 'tok' ? <A1Tok /> : k === 'stack' ? <A1Stack /> : <A1Bill />)} />;
}

/* ================= 2. order and the attention budget ================= */
type A2 = 'soft' | 'move' | 'slots';
function A2Soft() {
  const s = useRow();
  const rel = [REL.filler, REL.filler, REL.rule, REL.filler, REL.ticket], bonus = SLOT_BONUS;
  const sg = (v: number) => (v < 0 ? `−${Math.abs(v)}` : `+${v}`);
  const at = (i: number) => (i === 2 || i === 4 ? 2 : 3);
  return (
    <Pic>
      <Note>a toy attention budget: each chunk gets a share of one unit</Note>
      <Cols x={-4.75} top={1.3} labels={['relevance + place', 'score', 'e^score', 'share']} lw={1.35} cw={0.95} ch={0.34} s={s} cols={ATT3.names.map((nmx, i) => ({
        head: nmx, at: 0, cells: [
          { t: `${rel[i].toFixed(1)} ${sg(bonus[i])}`, fill: i === 2 ? FILL.blu : FILL.neu, at: 1 }, { t: f2(ATT3.score[i], 1), fill: FILL.amb, at: at(i) },
          { t: f2(ATT3.weight[i]), fill: FILL.neu, at: 4 }, { t: pc(ATT3.share[i], 1), fill: i === 2 ? FILL.blu : FILL.ok, at: i === 4 ? 6 : 5 }],
      }))} />
      {s(5) && <Outline x={-4.75 + 1.35 + 2 * 0.95 + 0.02} y={1.3 - 4 * 0.34 + 0.02} w={0.91} h={4 * 0.34 + 0.04} color={COL.blu} width={2.6} z={0.14} />}
      <Card title="the softmax by hand" tone="violet" rows={r2h} />
    </Pic>
  );
}
function A2Move() {
  const s = useRow();
  const a3 = ATT3, a1 = attention(1);
  const k = 2.6;
  return (
    <Pic>
      <Note>attention share of each slot: rule in slot 3 (grey) against rule in slot 1 (blue)</Note>
      <VBars x0={-4.3} y0={-1.1} gap={1.15} bw={0.4} k={k} show={() => s(0)} items={a3.share.map((v, i) => ({ v, color: i === 2 ? COL.blu : '#cbd5e1', text: pc(v), name: `slot ${i + 1}` }))} />
      <VBars x0={-3.85} y0={-1.1} gap={1.15} bw={0.4} k={k} show={() => s(2)} items={a1.share.map((v, i) => ({ v, color: i === 0 ? COL.vio : '#94a3b8', text: pc(v) }))} />
      {s(1) && <Label position={[-4.3, 1.45, 0.1]} size={0.12} color={COL.blu} anchorX="left">blue box: the rule, wherever it sits</Label>}
      <Card title="moving the rule" tone="green" rows={r2p} />
    </Pic>
  );
}
function A2Slots() {
  const s = useRow();
  return (
    <Pic>
      <Note>left: share of attention on the rule by slot; right: simulated accuracy</Note>
      <VBars x0={-4.4} y0={-1.1} gap={0.8} bw={0.45} k={3.2} show={() => s(0)} items={ATT_SLOTS.map((q) => ({ v: q.share, color: COL.blu, text: pc(q.share), name: `slot ${q.slot}` }))} />
      {s(2) && <VBars x0={-0.7} y0={-1.1} gap={0.8} bw={0.45} k={1.8} items={SLOT_RUN.map((q) => ({ v: q.correct / N_SIM, color: COL.grn, text: pc(q.correct / N_SIM), name: `slot ${q.slot}` }))} />}
      {s(1) && <Label position={[-4.4, 1.35, 0.1]} size={0.12} color={COL.slate} anchorX="left">U-shaped: ends are read best (assumed)</Label>}
      {s(3) && <Label position={[-0.7, 1.35, 0.1]} size={0.12} color={COL.slate} anchorX="left">simulation, not a model</Label>}
      <Card title="order in general" tone="amber" rows={r2g} />
    </Pic>
  );
}
export function OrderMovie() {
  return <Mv<A2> keys={['soft', 'move', 'slots']} dur={{ soft: dur(7), move: dur(5), slots: dur(5) }}
    cap={{ soft: '1 · One softmax, by hand', move: '2 · Same words, new place', slots: '3 · Every slot for the rule' }} names={{ soft: '1 by hand', move: '2 move it', slots: '3 all slots' }}
    render={(k) => (k === 'soft' ? <A2Soft /> : k === 'move' ? <A2Move /> : <A2Slots />)} />;
}

/* ================= 3. zero-shot against few-shot ================= */
type A3 = 'hand' | 'cost' | 'per';
function A3Hand() {
  const s = useRow();
  const k = 6.0 / 138;
  const four = EX_TOK.slice(0, 4);
  let x = -4.75 + BASE_IN * k;
  return (
    <Pic>
      <Note>tokens in for one call, to the same scale: zero-shot above, four-shot below</Note>
      {s(0) && <Cell x={-4.75 + (BASE_IN * k) / 2} y={1.0} w={BASE_IN * k} h={0.42} fill={FILL.blu} text={`prompt ${BASE_IN}`} size={0.1} />}
      {s(0) && <Cell x={-4.75 + BASE_IN * k + OUT * k + 0.1} y={1.0} w={0.4} h={0.42} fill={FILL.amb} text={`out ${OUT}`} size={0.09} />}
      {s(2) && <Cell x={-4.75 + (BASE_IN * k) / 2} y={0.2} w={BASE_IN * k} h={0.42} fill={FILL.blu} text={`prompt ${BASE_IN}`} size={0.1} />}
      {s(1) && four.map((t, i) => { const w = t * k, cx = x + w / 2; x += w; return s(2) && <Cell key={i} x={cx} y={0.2} w={w} h={0.42} fill={FILL.vio} text={`ex ${t}`} size={0.09} />; })}
      {s(3) && <Label position={[-4.75, 0.55, 0.1]} size={0.12} color={COL.blu} anchorX="left">{`${U_BARE} units`}</Label>}
      {s(4) && <Label position={[-4.75, -0.2, 0.1]} size={0.12} color={COL.vio} anchorX="left">{`${K_ROWS[3].u} units`}</Label>}
      {s(6) && <Label position={[-4.75, -0.8, 0.1]} size={0.13} color={COL.red} anchorX="left">{`a day: ${ci(DAY_UNITS(U_BARE))} against ${ci(DAY_UNITS(K_ROWS[3].u))}`}</Label>}
      <Card title="two prompts, one ticket" tone="blue" rows={r3h} />
    </Pic>
  );
}
function A3Cost() {
  const s = useRow();
  return (
    <Pic>
      <Note>units per call by number of examples; under each, simulated accuracy</Note>
      <VBars x0={-4.2} y0={-1.0} gap={1.1} bw={0.5} k={0.012} show={() => s(1)} items={K_ROWS.map((q) => ({ v: q.u, color: COL.vio, text: String(q.u), name: `k = ${q.k}` }))} />
      {s(4) && K_ROWS.map((q, i) => <Label key={i} position={[-4.2 + i * 1.1, -1.55, 0.1]} size={0.11} color={COL.grn}>{pc(q.acc, 1)}</Label>)}
      {s(0) && <Label position={[-4.75, 1.55, 0.1]} size={0.12} color={COL.slate} anchorX="left">k examples, each about 17 tokens</Label>}
      <Card title="the price of examples" tone="violet" rows={r3p} />
    </Pic>
  );
}
function A3Per() {
  const s = useRow();
  return (
    <Pic>
      <Note>cost per correct answer, simulated; lower is better</Note>
      <Bars x0={-3.4} top={1.2} gap={0.45} W={3.2} max={K_ROWS[4].perCorrect} show={(i) => (i === 0 ? s(1) : i === 3 ? s(2) : s(3))} items={K_ROWS.map((q) => ({ label: `k = ${q.k}`, v: q.perCorrect, color: q.k === 0 ? COL.grn : COL.vio, text: f2(q.perCorrect, 1) }))} />
      <Card title="cost per correct answer" tone="rose" rows={r3g} />
    </Pic>
  );
}
export function ShotMovie() {
  return <Mv<A3> keys={['hand', 'cost', 'per']} dur={{ hand: dur(7), cost: dur(6), per: dur(6) }}
    cap={{ hand: '1 · Zero-shot against four-shot, by hand', cost: '2 · Cost grows with every example', per: '3 · Cost per correct answer' }} names={{ hand: '1 by hand', cost: '2 the cost', per: '3 per correct' }}
    render={(k) => (k === 'hand' ? <A3Hand /> : k === 'cost' ? <A3Cost /> : <A3Per />)} />;
}

/* ================= 4. choosing and ordering the examples ================= */
type A4 = 'pick' | 'order' | 'label';
function A4Pick() {
  const s = useRow();
  const chips = (ix: number[], y: number) => ix.map((p, i) => <Cell key={i} x={-4.2 + i * 1.0} y={y} w={0.92} h={0.32} fill={LAB_FILL[POOL[p].y]} text={LABELS[POOL[p].y]} size={0.1} />);
  return (
    <Pic>
      <Note>four examples chosen two ways; each chip is one example, coloured by its label</Note>
      {s(0) && <Label position={[-4.75, 1.58, 0.1]} size={0.11} color={COL.slate} anchorX="left">skewed</Label>}
      {s(0) && chips(SKEW_EX, 1.3)}
      {s(1) && <Label position={[-4.75, 0.62, 0.1]} size={0.11} color={COL.slate} anchorX="left">balanced</Label>}
      {s(1) && chips(BAL_EX, 0.35)}
      {s(3) && <Strip x={-4.75} y={-0.4} w={1.55} h={0.3} size={0.1} items={[{ t: 'login ticket', fill: FILL.neu }, { t: `skewed ${sg(shiftOf(SKEW_EX, 2))}`, fill: FILL.bad }, { t: `balanced ${sg(shiftOf(BAL_EX, 2))}`, fill: FILL.amb }]} />}
      {s(5) && <Strip x={-4.75} y={-0.75} w={1.55} h={0.3} size={0.1} items={[{ t: 'refund ticket', fill: FILL.neu }, { t: `skewed ${sg(shiftOf(SKEW_EX, 0))}`, fill: FILL.ok }, { t: `balanced ${sg(shiftOf(BAL_EX, 0))}`, fill: FILL.ok }]} />}
      {s(6) && <Label position={[-4.75, -1.25, 0.1]} size={0.11} color={COL.slate} anchorX="left">seeded random pick:</Label>}
      {s(6) && chips(RAND4, -1.55)}
      <Card title="choosing four examples" tone="green" rows={r4h} />
    </Pic>
  );
}
function A4Order() {
  const s = useRow();
  return (
    <Pic>
      <Note>simulated accuracy for each order of three examples (r refund, s shipping, l login)</Note>
      <Bars x0={-3.4} top={1.3} gap={0.4} W={3.0} max={1} show={() => s(0)} items={ORDERS.map((o) => ({ label: o.name, v: o.acc, color: o === ORD_BEST && s(2) ? COL.grn : o === ORD_WORST && s(3) ? COL.red : '#94a3b8', text: pc(o.acc, 1) }))} />
      {s(1) && <Label position={[-4.75, -1.3, 0.1]} size={0.12} color={COL.slate} anchorX="left">the last example is the one that pulls (assumed weight)</Label>}
      <Card title="the order of examples" tone="blue" rows={r4p} />
    </Pic>
  );
}
function A4Label() {
  const s = useRow();
  const sk = BY_GOLD(RUNS_B.skew), ba = BY_GOLD(RUNS_B.balanced);
  const L = [2, 0, 1];
  return (
    <Pic>
      <Note>simulated accuracy on tickets of each true label: skewed (red) against balanced (green)</Note>
      {L.map((g, i) => (
        <group key={g}>
          {s(i === 0 ? 1 : 2) && <Label position={[-4.75, 1.2 - i * 0.85, 0.1]} size={0.12} color={COL.ink} anchorX="left">{LABELS[g]}</Label>}
          {s(i === 0 ? 1 : 2) && <Bars x0={-3.6} top={1.28 - i * 0.85} gap={0.3} W={3.0} h={0.22} max={1} items={[{ label: '', v: sk[g], color: COL.red, text: pc(sk[g], 1) }, { label: '', v: ba[g], color: COL.grn, text: pc(ba[g], 1) }]} />}
        </group>
      ))}
      <Card title="which label pays" tone="rose" rows={r4g} />
    </Pic>
  );
}
export function ExamplesMovie() {
  return <Mv<A4> keys={['pick', 'order', 'label']} dur={{ pick: dur(7), order: dur(5), label: dur(5) }}
    cap={{ pick: '1 · Two ways to pick four examples', order: '2 · Six orders of three examples', label: '3 · Accuracy by true label' }} names={{ pick: '1 by hand', order: '2 the order', label: '3 by label' }}
    render={(k) => (k === 'pick' ? <A4Pick /> : k === 'order' ? <A4Order /> : <A4Label />)} />;
}
