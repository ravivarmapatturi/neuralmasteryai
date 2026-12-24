/**
 * Prompt / RAG / fine-tune story movies, part 1: the diagnosis, the cost of a prompt, retrieval by cosine, recall@k.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: prfStoryData.ts, rows: prfRows.ts.
 */
import { AX, CH, CH_COS, CH_RANK, EV, EV_PASS, K3, Q3, RK, SH6, TOK, apiCall, callIn, f2, pc, recallAt, RAG_PRICE, usd, ci } from './prfStoryData';
import { r1g, r1h, r2g, r2h, r3g, r3h, r4g, r4h } from './prfRows';
import { Arr, COL, Col, Cap, Label, Node, PCOL, RevBars, Seg, Stack, PrfStory, useRow, type SceneDef } from './PrfKit';

/* ================= 1. diagnose ================= */
function DiagPic() {
  return (
    <RevBars title={`${EV.n} test tickets: how many pass, and why the rest fail`} from={0} top={1.3} labW={1.9} max={EV_PASS} items={[
      { label: 'pass', v: EV_PASS, color: COL.grn, text: String(EV_PASS) },
      { label: 'wrong fact', v: EV.fact, at: 1, color: COL.vio, text: String(EV.fact) },
      { label: 'wrong format', v: EV.format, at: 1, color: COL.org, text: String(EV.format) },
      { label: 'other', v: EV.other, at: 1, color: COL.slate, text: String(EV.other) },
    ]} />
  );
}
function LeverPic() {
  const { on } = useRow();
  const rows: [string, string, string][] = [['wrong fact', 'RAG', COL.vio], ['wrong format', 'prompt, then fine-tune', COL.org], ['other', 'rewrite the question', COL.slate]];
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>what each kind of failure points to</Cap>
      {rows.map(([a, b, c], i) => (on(i + 1) ? (
        <group key={a}>
          <Node x={-4.6} y={0.9 - i * 0.85} w={1.7} h={0.5} label={a} size={0.12} color={c} />
          <Arr a={[-3.7, 0.9 - i * 0.85]} b={[-2.8, 0.9 - i * 0.85]} color={c} />
          <Node x={-1.4} y={0.9 - i * 0.85} w={2.6} h={0.5} label={b} size={0.12} color={c} />
        </group>
      ) : null))}
    </group>
  );
}
export const diagDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Tagging 28 failures out of 100', name: '1 tag failures', title: 'error analysis, by hand', tone: 'amber', rows: r1h, Pic: DiagPic },
  { k: 'gen', cap: '2 · The general view: failure points to lever', name: '2 levers', title: 'three levers', tone: 'violet', rows: r1g, Pic: LeverPic },
];

/* ================= 2. prompting ================= */
function TokPic() {
  const { on } = useRow();
  const total = callIn(SH6) + TOK.answer, sc = 5.0 / total;
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>{`tokens of one call: ${ci(callIn(SH6))} in, ${TOK.answer} out (bar drawn to scale)`}</Cap>
      <Stack x={-5.6} y={0.6} scale={sc} h={0.5} show={(i) => on(i + 1)} parts={[
        { name: 'system', v: TOK.sys, color: COL.blu, text: String(TOK.sys) }, { name: '6 shots', v: SH6 * TOK.shot, color: COL.vio, text: String(SH6 * TOK.shot) },
        { name: 'ticket', v: TOK.ticket, color: COL.teal, text: String(TOK.ticket) }, { name: 'answer', v: TOK.answer, color: COL.org, text: String(TOK.answer) }]} />
      {on(5) && <Label position={[-4.0, -0.4, 0.1]} size={0.13} color={COL.ink}>{`${usd(apiCall(callIn(SH6)) * 1000)} for 1,000 calls`}</Label>}
    </group>
  );
}
function ShotsPic() {
  const S = [0, 6, 24, 96];
  return <RevBars title="cost of 1,000 calls (dollars), by number of worked examples" from={1} items={S.map((s) => ({ label: `${s} shots`, v: apiCall(callIn(s)) * 1000, color: COL.blu, text: usd(apiCall(callIn(s)) * 1000) }))} />;
}
export const promptDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · What one prompted call costs', name: '1 one call', title: 'tokens and dollars of one call', tone: 'blue', rows: r2h, Pic: TokPic },
  { k: 'gen', cap: '2 · The general view: shots against price', name: '2 shots', title: 'every shot is paid on every call', tone: 'violet', rows: r2g, Pic: ShotsPic },
];

/* ================= 3. retrieval ================= */
function CosPic() {
  const o = CH_RANK;
  return (
    <RevBars title="cosine of the question with each chunk (top 3 green)" from={2} labW={2.1} max={1} top={1.45} bh={0.26} gap={0.14} items={o.map((i, j) => ({ label: CH[i].n, v: CH_COS[i], color: j < K3 ? COL.grn : COL.slate, text: f2(CH_COS[i]) }))} />
  );
}
function RayPic() {
  const { on } = useRow();
  const x0 = -4.3, y0 = -1.3, s = 0.5, p = (v: number[]): [number, number] => [x0 + v[0] * s, y0 + v[1] * s];
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>{`${AX[0]} and ${AX[1]} parts of each vector: smaller angle, more alike`}</Cap>
      <Seg a={[x0, y0]} b={[x0 + 3.4, y0]} color="#cbd5e1" width={1.2} />
      <Seg a={[x0, y0]} b={[x0, y0 + 2.5]} color="#cbd5e1" width={1.2} />
      <Label position={[x0 + 3.4, y0 - 0.2, 0.1]} size={0.1} color={COL.slate}>{AX[0]}</Label>
      <Label position={[x0 - 0.1, y0 + 2.65, 0.1]} size={0.1} color={COL.slate}>{AX[1]}</Label>
      {on(1) && <Arr a={[x0, y0]} b={p(Q3)} color={COL.org} width={3.2} />}
      {on(1) && <Label position={[p(Q3)[0] + 0.1, p(Q3)[1] + 0.12, 0.1]} size={0.12} color={COL.org} anchorX="left">question</Label>}
      {CH.map((c, i) => (on(2 + CH_RANK.indexOf(i)) && c.v[0] + c.v[1] > 0 ? (
        <group key={c.n}>
          <Arr a={[x0, y0]} b={p(c.v)} color={CH_RANK.indexOf(i) < K3 ? COL.grn : COL.slate} width={2} />
          <Label position={[p(c.v)[0] + (c.v[0] === 0 ? -0.1 : 0.1), p(c.v)[1] + 0.12, 0.1]} size={0.095} color={COL.slate} anchorX={c.v[0] === 0 ? 'right' : 'left'}>{c.n}</Label>
        </group>
      ) : null))}
    </group>
  );
}
export const retrieveDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One question against six chunks', name: '1 cosine', title: 'cosine similarity, by hand', tone: 'teal', rows: r3h, Pic: CosPic },
  { k: 'gen', cap: '2 · The general view: vectors and angles', name: '2 vectors', title: 'retrieval is nearest direction', tone: 'violet', rows: r3g, Pic: RayPic },
];

/* ================= 4. recall@k ================= */
function RecallPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>recall@k: share with the right chunk in the top k</Cap>
      {RK.map((k, i) => (on(i + 1) ? <Col key={k} x={-4.2 + i * 1.2} y0={-1.2} w={0.7} h={recallAt(k) * 2.4} color={PCOL.R} text={pc(recallAt(k))} name={`k = ${k}`} size={0.12} /> : null))}
    </group>
  );
}
function KCostPic() {
  return <RevBars title="recall and price of 1,000 calls, by chunks pasted in" from={0} labW={1.3} max={1} items={RK.map((k) => ({ label: `k = ${k}`, v: recallAt(k), color: PCOL.R, text: `${pc(recallAt(k))} · ${usd(RAG_PRICE(k) * 1000)}` }))} headroom={1.5} />;
}
export const recallDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Recall@k from eight questions', name: '1 recall', title: 'a relevance table, by hand', tone: 'violet', rows: r4h, Pic: RecallPic },
  { k: 'gen', cap: '2 · The general view: recall against tokens', name: '2 k', title: 'more chunks, more tokens', tone: 'blue', rows: r4g, Pic: KCostPic },
];

export const DiagMovie = () => <PrfStory defs={diagDefs} />;
export const PromptMovie = () => <PrfStory defs={promptDefs} />;
export const RetrieveMovie = () => <PrfStory defs={retrieveDefs} />;
export const RecallMovie = () => <PrfStory defs={recallDefs} />;
