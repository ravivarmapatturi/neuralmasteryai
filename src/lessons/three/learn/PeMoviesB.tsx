/**
 * Prompt-engineering story movies, part 2: structured output, reasoning steps, self-consistency, decomposition and error compounding.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: peStoryData.ts, rows: peRows.ts.
 */
import {
  CH, CH_CURVES, CH_GATED, CH_STEPS, COT_ROWS, FM, FIRST, PARSE, RAW8, REASON, R_TOK, OUT, SC, SC5, SC_CURVES, SC_KS, SC_OUT3, VOTE_ROWS, inTok, f2, f3, pc, units,
} from './peStoryData';
import { r5g, r5h, r5p, r6g, r6h, r6p, r7g, r7h, r7p, r8g, r8h, r8p } from './peRows';
import { Arr, BX, Bars, COL, Cell, FILL, Label, Lines, Mv, Node, Seg, VBars, dur, seg, useRow, useSceneTime, type Bx } from './PeKit';
import { Card, Note, Pic } from './BertcFit';

/* ================= 5. structured output ================= */
type B5 = 'hand' | 'repair' | 'sim';
const tickCell = (ok: boolean, x: number, y: number) => <Cell x={x} y={y} w={0.42} h={0.26} fill={ok ? FILL.ok : FILL.bad} text={ok ? '✓' : '✗'} size={0.11} />;
function B5Hand() {
  const s = useRow();
  return (
    <Pic>
      <Note>eight raw outputs; three checks, each counted out of eight</Note>
      {s(0) && ['parse', 'schema', 'right'].map((h, j) => <Label key={h} position={[-0.9 + j * 0.5, 1.62, 0.1]} size={0.09} color={COL.slate}>{h}</Label>)}
      {RAW8.map((r, i) => s(0) && (
        <group key={i}>
          <Label position={[-4.75, 1.35 - i * 0.3, 0.1]} size={0.095} color={COL.ink} anchorX="left">{r.text}</Label>
          {s(1) && tickCell(FIRST[i].parsed, -0.9, 1.35 - i * 0.3)}
          {s(2) && tickCell(FIRST[i].schema, -0.4, 1.35 - i * 0.3)}
          {s(4) && tickCell(FIRST[i].right, 0.1, 1.35 - i * 0.3)}
        </group>
      ))}
      {s(6) && [FM.p1, FM.s1, FM.r1].map((v, j) => <Label key={j} position={[-0.9 + j * 0.5, -1.2, 0.1]} size={0.12} color={COL.blu}>{`${v}/${FM.n}`}</Label>)}
      <Card title="three checks by hand" tone="teal" rows={r5h} />
    </Pic>
  );
}
function B5Repair() {
  const s = useRow();
  return (
    <Pic>
      <Note>out of eight outputs: first try (blue) and after a comma repair (green)</Note>
      <Bars x0={-3.4} top={1.3} gap={0.4} W={3.0} h={0.22} max={FM.n} show={(i) => (i < 3 ? s(0) : s(2))} items={[
        { label: 'parse', v: FM.p1, color: COL.blu, text: String(FM.p1) }, { label: 'schema', v: FM.s1, color: COL.blu, text: String(FM.s1) }, { label: 'correct', v: FM.r1, color: COL.blu, text: String(FM.r1) },
        { label: 'parse, repaired', v: FM.p2, color: COL.grn, text: String(FM.p2) }, { label: 'schema, repaired', v: FM.s2, color: COL.grn, text: String(FM.s2) }, { label: 'correct, repaired', v: FM.r2, color: COL.grn, text: String(FM.r2) }]} />
      {s(1) && <Label position={[-4.75, -1.3, 0.1]} size={0.12} color={COL.slate} anchorX="left">{'{"label":"shipping","confidence":0.6,}  becomes valid'}</Label>}
      <Card title="repair, then count again" tone="green" rows={r5p} />
    </Pic>
  );
}
function B5Sim() {
  const s = useRow();
  return (
    <Pic>
      <Note>simulated runs that returned parseable JSON, out of 300 each</Note>
      <Bars x0={-3.4} top={1.0} gap={0.55} W={3.0} max={PARSE.n} show={(i) => s(i + 1)} items={[{ label: 'plain request', v: PARSE.loose, color: COL.org, text: `${PARSE.loose}` }, { label: 'schema + example', v: PARSE.schema, color: COL.grn, text: `${PARSE.schema}` }]} />
      {s(3) && <Label position={[-4.75, -0.6, 0.1]} size={0.12} color={COL.red} anchorX="left">well-formed JSON can still carry the wrong label</Label>}
      <Card title="format and decision" tone="amber" rows={r5g} />
    </Pic>
  );
}
export function FormatMovie() {
  return <Mv<B5> keys={['hand', 'repair', 'sim']} dur={{ hand: dur(7), repair: dur(5), sim: dur(5) }}
    cap={{ hand: '1 · Parse, schema, correct: three counts', repair: '2 · Repairing one failure', sim: '3 · Asking for a format' }} names={{ hand: '1 by hand', repair: '2 repair', sim: '3 simulated' }}
    render={(k) => (k === 'hand' ? <B5Hand /> : k === 'repair' ? <B5Repair /> : <B5Sim />)} />;
}

/* ================= 6. reasoning steps ================= */
type B6 = 'hand' | 'hard' | 'cost';
function B6Hand() {
  const s = useRow();
  const sents = REASON.split('. ').map((t, i, a) => (i < a.length - 1 ? `${t}.` : t));
  const base = units(inTok(4), OUT), withR = units(inTok(4), OUT + R_TOK);
  return (
    <Pic>
      <Note>the model writes its reasoning first, then the label (made-up text)</Note>
      {s(1) && sents.map((t, i) => <Label key={i} position={[-4.75, 1.45 - i * 0.28, 0.1]} size={0.1} color={i === 3 ? COL.grn : COL.ink} anchorX="left">{t}</Label>)}
      {s(2) && <Label position={[-4.75, 0.25, 0.1]} size={0.13} color={COL.blu} anchorX="left">{`${R_TOK} tokens of reasoning`}</Label>}
      {s(3) && <Strip3 y={-0.2} />}
      <Bars x0={-3.0} top={-0.8} gap={0.4} W={2.6} h={0.22} max={withR} show={(i) => (i === 0 ? s(5) : s(4))} items={[{ label: 'no reasoning', v: base, color: COL.grn, text: `${base}` }, { label: 'with reasoning', v: withR, color: COL.org, text: `${withR}` }]} />
      <Card title="reasoning, by hand" tone="violet" rows={r6h} />
    </Pic>
  );
}
function Strip3({ y }: { y: number }) {
  return (
    <group>
      <Cell x={-4.0} y={y} w={1.5} h={0.3} fill={FILL.amb} text={`reasoning ${R_TOK}`} size={0.1} />
      <Cell x={-2.7} y={y} w={1.0} h={0.3} fill={FILL.ok} text={`label ${OUT}`} size={0.1} />
      <Label position={[-1.95, y, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`${R_TOK + OUT} tokens out`}</Label>
    </group>
  );
}
function B6Hard() {
  const s = useRow();
  return (
    <Pic>
      <Note>simulated accuracy of hard tickets (orange) and easy tickets (blue) by reasoning length</Note>
      {COT_ROWS.map((q, i) => (
        <group key={q.L}>
          {s(1) && <VBars x0={-4.2 + i * 1.15} y0={-1.1} bw={0.34} k={2.3} items={[{ v: q.easy, color: COL.blu, text: pc(q.easy) }]} />}
          {s(2) && <VBars x0={-3.8 + i * 1.15} y0={-1.1} bw={0.34} k={2.3} items={[{ v: q.hard, color: COL.org, text: pc(q.hard) }]} />}
          {s(0) && <Label position={[-4.0 + i * 1.15, -1.3, 0.1]} size={0.11} color={COL.slate}>{`${q.L}`}</Label>}
        </group>
      ))}
      {s(0) && <Label position={[-4.75, 1.45, 0.1]} size={0.12} color={COL.slate} anchorX="left">reasoning tokens: 0, 20, 40, 80, 160</Label>}
      <Card title="who reasoning helps" tone="green" rows={r6p} />
    </Pic>
  );
}
function B6Cost() {
  const s = useRow();
  return (
    <Pic>
      <Note>units per correct answer by reasoning length (simulated accuracy)</Note>
      <Bars x0={-3.5} top={1.25} gap={0.45} W={3.2} max={COT_ROWS[4].perCorrect} show={(i) => (i === 0 ? s(1) : i === 2 ? s(2) : s(3))} items={COT_ROWS.map((q) => ({ label: `${q.L} tokens`, v: q.perCorrect, color: q.L === 0 ? COL.grn : COL.org, text: f2(q.perCorrect, 1) }))} />
      <Card title="what reasoning costs" tone="rose" rows={r6g} />
    </Pic>
  );
}
export function ReasonMovie() {
  return <Mv<B6> keys={['hand', 'hard', 'cost']} dur={{ hand: dur(7), hard: dur(5), cost: dur(6) }}
    cap={{ hand: '1 · One ticket with and without reasoning', hard: '2 · Hard tickets gain most', cost: '3 · Cost per correct answer' }} names={{ hand: '1 by hand', hard: '2 who gains', cost: '3 the cost' }}
    render={(k) => (k === 'hand' ? <B6Hand /> : k === 'hard' ? <B6Hard /> : <B6Cost />)} />;
}

/* ================= 7. self-consistency ================= */
type B7 = 'hand' | 'sim' | 'curve';
function B7Hand() {
  const s = useRow();
  return (
    <Pic>
      <Note>chance of exactly j right answers among 3 draws, each right with chance 0.7</Note>
      <VBars x0={-4.0} y0={-1.1} gap={1.15} bw={0.55} k={4.0} show={(i) => s(i < 2 ? 2 : 3)} items={SC_OUT3.map((q) => ({ v: q.p, color: q.j >= 2 && s(4) ? COL.grn : '#94a3b8', text: f3(q.p), name: `${q.j} right` }))} />
      {s(4) && <Label position={[-4.75, 1.45, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`majority wins: ${f3(SC_OUT3[2].p + SC_OUT3[3].p)}`}</Label>}
      {s(5) && <Label position={[-4.75, 1.15, 0.1]} size={0.12} color={COL.blu} anchorX="left">{`five draws: ${f3(SC5)}`}</Label>}
      <Card title="a vote by hand" tone="blue" rows={r7h} />
    </Pic>
  );
}
function B7Sim() {
  const s = useRow();
  const pick = [0, 1, 2, 3, 4, 5];
  return (
    <Pic>
      <Note>share of tickets still wrong after a vote: simulated (orange) against the ideal (blue)</Note>
      {pick.map((i) => {
        const q = VOTE_ROWS[i], k = 12;
        return (
          <group key={q.n}>
            {s(i === 5 ? 3 : 2) && <VBars x0={-4.25 + i * 0.95} y0={-1.1} bw={0.3} k={k} items={[{ v: 1 - q.ideal, color: COL.blu, text: 1 - q.ideal < 0.0005 ? '~0' : pc(1 - q.ideal, 1) }]} />}
            {s(i === 5 ? 3 : 2) && <VBars x0={-3.82 + i * 0.95} y0={-1.1} bw={0.3} k={k} items={[{ v: 1 - q.sim, color: COL.org, text: pc(1 - q.sim, 1) }]} />}
            {s(0) && <Label position={[-4.03 + i * 0.95, -1.3, 0.1]} size={0.11} color={COL.slate}>{`n = ${q.n}`}</Label>}
          </group>
        );
      })}
      <Card title="the vote, simulated" tone="amber" rows={r7p} />
    </Pic>
  );
}
const BC: Bx = { ...BX, x0: -4.5, y0: -1.45, w: 5.9, h: 2.9, xr: [1, 21], yr: [0.1, 1] };
const yv = (v: number) => BC.y0 + ((v - 0.1) / 0.9) * BC.h;
function B7Curve() {
  const s = useRow();
  const t = useSceneTime();
  const p = seg(t, 0.4, 3.5);
  return (
    <Pic>
      <Note>chance the majority is right against the number of draws, for three single-draw chances</Note>
      <Lines b={BC} title="majority correct" xl="number of draws (odd)" xt={[1, 5, 9, 13, 17, 21]} yt={[0.2, 0.4, 0.6, 0.8, 1]} p={s(0) ? p : 0} series={SC_CURVES.map((c, i) => ({ xy: SC_KS.map((k, j) => [k, c.ys[j]] as [number, number]), color: [COL.blu, COL.slate, COL.red][i] }))} />
      {s(0) && <Label position={[1.5, yv(SC_CURVES[0].ys[10]), 0.1]} size={0.11} color={COL.blu} anchorX="left">{`p ${SC_CURVES[0].p}`}</Label>}
      {s(1) && <Label position={[1.5, yv(SC_CURVES[1].ys[10]), 0.1]} size={0.11} color={COL.slate} anchorX="left">{`p ${SC_CURVES[1].p}`}</Label>}
      {s(1) && <Label position={[1.5, yv(SC_CURVES[2].ys[10]), 0.1]} size={0.11} color={COL.red} anchorX="left">{`p ${SC_CURVES[2].p}`}</Label>}
      <Card title="voting in general" tone="rose" rows={r7g} />
    </Pic>
  );
}
export function VoteMovie() {
  return <Mv<B7> keys={['hand', 'sim', 'curve']} dur={{ hand: dur(6), sim: dur(6), curve: dur(4) + 2 }}
    cap={{ hand: `1 · Majority of 3 draws at ${SC.p}`, sim: '2 · The vote on simulated tickets', curve: '3 · Voting for three starting chances' }} names={{ hand: '1 by hand', sim: '2 simulated', curve: '3 curves' }}
    render={(k) => (k === 'hand' ? <B7Hand /> : k === 'sim' ? <B7Sim /> : <B7Curve />)} />;
}

/* ================= 8. decomposition and error compounding ================= */
type B8 = 'hand' | 'gate' | 'curve';
function B8Hand() {
  const s = useRow();
  const names = ['read order', 'label ticket', 'draft reply'];
  return (
    <Pic>
      <Note>a chain of three stages; each stage inherits the mistakes of the one before</Note>
      {names.map((n, i) => s(0) && (
        <group key={n}>
          <Node x={-4.0 + i * 1.7} y={1.1} w={1.3} h={0.4} label={n} size={0.1} color={COL.blu} />
          {i > 0 && <Arr a={[-4.0 + (i - 1) * 1.7 + 0.68, 1.1]} b={[-4.0 + i * 1.7 - 0.68, 1.1]} color={COL.blu} />}
        </group>
      ))}
      {s(1) && <Cell x={-4.0} y={0.55} w={1.0} h={0.3} fill={FILL.ok} text={f3(CH_STEPS[0].v)} size={0.11} />}
      {s(2) && <Cell x={-2.3} y={0.55} w={1.0} h={0.3} fill={FILL.amb} text={f2(CH_STEPS[1].v, 4)} size={0.11} />}
      {s(3) && <Cell x={-0.6} y={0.55} w={1.0} h={0.3} fill={FILL.org} text={f2(CH_STEPS[2].v, 4)} size={0.11} />}
      {s(4) && <Node x={-2.3} y={-0.3} w={2.0} h={0.4} label="one big prompt" size={0.11} color={COL.vio} />}
      {s(4) && <Cell x={-2.3} y={-0.75} w={1.0} h={0.3} fill={FILL.vio} text={f2(CH.single)} size={0.11} />}
      {s(5) && <Label position={[-4.75, -1.3, 0.1]} size={0.12} color={COL.grn} anchorX="left">{`chain ${pc(CH_STEPS[2].v, 1)} against ${pc(CH.single)}: the chain wins`}</Label>}
      <Card title="three stages by hand" tone="blue" rows={r8h} />
    </Pic>
  );
}
function B8Gate() {
  const s = useRow();
  return (
    <Pic>
      <Note>chance that stages 1 to 5 are all right: no gate (orange) against a gate with one retry (green)</Note>
      {CH_STEPS.map((q, i) => (
        <group key={q.n}>
          {s(3) && <VBars x0={-4.2 + i * 1.05} y0={-1.1} bw={0.34} k={2.3} items={[{ v: q.v, color: COL.org, text: f2(q.v) }]} />}
          {s(2) && <VBars x0={-3.85 + i * 1.05} y0={-1.1} bw={0.34} k={2.3} items={[{ v: CH_GATED ** q.n, color: COL.grn, text: f2(CH_GATED ** q.n) }]} />}
          {s(0) && <Label position={[-4.02 + i * 1.05, -1.3, 0.1]} size={0.11} color={COL.slate}>{`${q.n} stage${q.n > 1 ? 's' : ''}`}</Label>}
        </group>
      ))}
      <Card title="a gate on each stage" tone="green" rows={r8p} />
    </Pic>
  );
}
const BCH: Bx = { ...BX, x0: -4.5, y0: -1.45, w: 5.9, h: 2.9, xr: [1, 10], yr: [0.5, 1] };
function B8Curve() {
  const s = useRow();
  const t = useSceneTime();
  const p = seg(t, 0.4, 3.5);
  const y8 = BCH.y0 + ((CH.single - 0.5) / 0.5) * BCH.h;
  return (
    <Pic>
      <Note>chance that every stage is right, against the number of stages</Note>
      <Lines b={BCH} title="all stages right" xl="stages in the chain" xt={[1, 2, 4, 6, 8, 10]} yt={[0.5, 0.6, 0.7, 0.8, 0.9, 1]} p={s(0) ? p : 0} series={CH_CURVES.map((c, i) => ({ xy: c.ys.map((v, j) => [j + 1, v] as [number, number]), color: [COL.grn, COL.blu, COL.red][i] }))} />
      {s(2) && <Seg a={[BCH.x0, y8]} b={[BCH.x0 + BCH.w, y8]} color={COL.vio} width={2} dashed />}
      {s(2) && <Label position={[BCH.x0 + BCH.w - 0.05, y8 + 0.14, 0.1]} size={0.11} color={COL.vio} anchorX="right">{`one prompt: ${f2(CH.single)}`}</Label>}
      <Card title="chains in general" tone="amber" rows={r8g} />
    </Pic>
  );
}
export function ChainMovie() {
  return <Mv<B8> keys={['hand', 'gate', 'curve']} dur={{ hand: dur(6), gate: dur(5), curve: dur(5) }}
    cap={{ hand: '1 · Three stages, 0.95 each', gate: '2 · A gate on every stage', curve: '3 · Longer chains, more loss' }} names={{ hand: '1 by hand', gate: '2 gates', curve: '3 curves' }}
    render={(k) => (k === 'hand' ? <B8Hand /> : k === 'gate' ? <B8Gate /> : <B8Curve />)} />;
}
