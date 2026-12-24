/**
 * Types-of-RAG story movies, part 2: community summaries, reflection tokens, the re-query loop by hand, its stop rule and cost.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: rgtData.ts, rows: rgtRows.ts.
 */
import {
  BIGGEST, BIG_READ_ALL, BIG_SUMM, NCO, NCI, SUMMARIES_TOK, SUMMARY_TEXT, TR_M3, W1_DOCS, WINDOW, ctPerCity, cityName, d2, f2, ci, KPL, LMAX, RETR_S, CALL_S, SWEEP_L,
} from './rgtData';
import { ALWAYS, ALWAYS_ANS, ALWAYS_CTX, LEDGER, REF, REF_CAND, REF_CTX, REF_DEC, REF_NO, REF_REL, REF_SUP, r5g, r5h, r6g, r6h, r7g, r7h, r8g, r8h } from './rgtRows';
import { AMBF, Arr, COL, Cap, CapL, Cell, Grid, Hbar, NEUF, Node, OKF, R, Seg, Story, useRow, type SceneDef } from './RgtKit';

/* ================= 5. communities ================= */
function CommPic() {
  const s = useRow(), k = 0.3;
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.45} color={COL.slate} size={0.1}>{`companies per city (${NCO} company documents)`}</CapL>}
      {s(2) && ctPerCity.map((_, j) => <CapL key={j} x={-4.7} y={1.15 - j * 0.25} color={COL.vio} size={0.1}>{cityName(j)}</CapL>)}
      {s(3) && ctPerCity.map((v, j) => <Hbar key={j} x0={-4.15} y={1.15 - j * 0.25} len={v * k} h={0.2} color={s(6) && j === BIGGEST ? COL.grn : COL.vio} text={String(v)} />)}
      {s(1) && <CapL x={-4.7} y={-1.45} color={COL.red} size={0.1}>{`top ${KPL} chunks: at most ${KPL} of ${NCO} company documents`}</CapL>}
      {s(4) && <CapL x={-2.2} y={0.8} color={COL.ink} size={0.1}>{`"${SUMMARY_TEXT(0)}"`}</CapL>}
      {s(5) && <CapL x={-2.2} y={0.45} color={COL.slate} size={0.1}>{`${NCI} lines: ${SUMMARIES_TOK} words`}</CapL>}
      {s(6) && <CapL x={-2.2} y={0.1} color={COL.grn} size={0.11}>{`biggest: ${cityName(BIGGEST)}`}</CapL>}
    </group>
  );
}
function CommGenPic() {
  const s = useRow(), k = 0.85 / WINDOW;
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.35} color={COL.slate} size={0.1}>words to read for one corpus-wide question (assumed scale)</CapL>}
      {s(1) && <Hbar x0={-3.8} y={0.9} len={BIG_READ_ALL * k} h={0.35} color={COL.red} text={ci(BIG_READ_ALL)} label="all docs" lx={-3.9} />}
      {s(3) && <Hbar x0={-3.8} y={0.3} len={BIG_SUMM * k} h={0.35} color={COL.grn} text={ci(BIG_SUMM)} label="summaries" lx={-3.9} />}
      {s(2) && <Seg a={[-3.8 + WINDOW * k, 1.2]} b={[-3.8 + WINDOW * k, -0.1]} color={COL.ink} width={2} dashed z={0.12} />}
      {s(2) && <CapL x={-3.8 + WINDOW * k + 0.08} y={-0.2} color={COL.ink} size={0.1}>{`window ${ci(WINDOW)}`}</CapL>}
      {s(4) && <CapL x={-4.7} y={-0.7} color={COL.slate} size={0.1}>at toy size: reading all 210 words is cheaper</CapL>}
      {s(5) && <CapL x={-4.7} y={-1.05} color={COL.slate} size={0.1}>a table and a count can answer this too</CapL>}
    </group>
  );
}
export const commDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One corpus-wide question, answered from summaries', name: '1 by hand', title: 'which city hosts most companies', tone: 'amber', note: 'the seeded toy world of step 10; one summary line per community', rows: r5h, Pic: CommPic },
  { k: 'gen', cap: '2 · The general view: when the summaries fit and the documents do not', name: '2 at scale', title: 'summaries against reading all', tone: 'violet', note: 'sizes are assumed; one word counts as one token', rows: r5g, Pic: CommGenPic },
];

/* ================= 6. reflection ================= */
const NEEDS = [1, 3, 6, 8]; // which of the ten questions need documents (assumed)
function ReflectPic() {
  const s = useRow(), x0 = -4.45, w = 0.44, k = 3.4 / ALWAYS;
  const seg = (a: number, len: number, y: number, color: string, label?: string) => <group><R x={-4.6 + a * k} y={y - 0.16} w={Math.max(len * k, 0.02)} h={0.32} color={color} z={0.05} />{label && <Cap x={-4.6 + (a + len / 2) * k} y={y} color="#ffffff" size={0.09}>{label}</Cap>}</group>;
  const parts = [REF_DEC, REF_CTX, REF_CAND, REF_REL + REF_SUP, REF_NO];
  const start = parts.map((_, i) => parts.slice(0, i).reduce((x, y) => x + y, 0));
  const cols = [COL.org, COL.blu, COL.vio, COL.red, COL.teal];
  return (
    <group>
      {s(0) && Array.from({ length: LEDGER.n }, (_, j) => <Cell key={j} x={x0 + j * (w + 0.03)} y={1.15} w={w} h={0.4} fill={NEEDS.includes(j) ? AMBF : NEUF} text={`Q${j + 1}`} size={0.09} />)}
      {s(0) && <CapL x={-4.7} y={0.82} color={COL.slate} size={0.095}>amber = needs documents (assumed)</CapL>}
      {s(1) && seg(0, ALWAYS_CTX, 0.35, COL.blu, 'context')}
      {s(2) && seg(ALWAYS_CTX, ALWAYS_ANS, 0.35, COL.slate, 'answers')}
      {s(2) && <CapL x={-4.7} y={0.05} color={COL.ink} size={0.1}>{`always retrieve: ${ci(ALWAYS)}`}</CapL>}
      {parts.map((p, i) => s(i === 0 ? 3 : i === 1 ? 4 : i === 2 ? 5 : i === 3 ? 6 : 7) && <group key={i}>{seg(start[i], p, -0.6, cols[i], p >= 100 ? undefined : undefined)}</group>)}
      {s(8) && <CapL x={-4.7} y={-1.0} color={COL.ink} size={0.1}>{`reflect first: ${REF} tokens`}</CapL>}
      {s(8) && <CapL x={-4.7} y={-1.35} color={COL.slate} size={0.09}>marks orange, context blue, answers per passage violet, marks red, no-doc answers teal</CapL>}
    </group>
  );
}
function ReflectGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Node x={-4.2} y={0.9} w={0.9} h={0.4} label="question" color={COL.slate} size={0.1} />}
      {s(0) && <Arr a={[-3.75, 0.9]} b={[-3.45, 0.9]} />}
      {s(0) && <Node x={-2.95} y={0.9} w={1.0} h={0.4} label="retrieve?" color={COL.org} size={0.1} />}
      {s(1) && <Arr a={[-2.95, 0.7]} b={[-2.95, 0.0]} color={COL.org} />}
      {s(1) && <CapL x={-2.9} y={0.35} color={COL.org} size={0.09}>no</CapL>}
      {s(1) && <Node x={-2.95} y={-0.2} w={1.0} h={0.4} label="answer" color={COL.slate} size={0.1} />}
      {s(2) && <Arr a={[-2.45, 0.9]} b={[-2.15, 0.9]} color={COL.org} />}
      {s(2) && <Node x={-1.65} y={0.9} w={1.0} h={0.4} label="passages" color={COL.blu} size={0.1} />}
      {s(2) && <Arr a={[-1.15, 0.9]} b={[-0.9, 0.9]} />}
      {s(2) && <Node x={-0.45} y={0.9} w={0.9} h={0.4} label="relevant?" color={COL.red} size={0.1} />}
      {s(3) && <Arr a={[-0.45, 0.7]} b={[-0.45, 0.0]} color={COL.red} />}
      {s(3) && <Node x={-0.45} y={-0.2} w={0.9} h={0.4} label="generate" color={COL.vio} size={0.1} />}
      {s(4) && <Arr a={[-0.9, -0.2]} b={[-1.15, -0.2]} />}
      {s(4) && <Node x={-1.65} y={-0.2} w={1.0} h={0.4} label="supported?" color={COL.red} size={0.1} />}
      {s(5) && <Arr a={[-1.65, -0.4]} b={[-1.65, -1.0]} />}
      {s(5) && <Node x={-1.65} y={-1.2} w={1.0} h={0.4} label="answer" color={COL.grn} size={0.1} />}
      {s(3) && <CapL x={-4.7} y={-1.5} color={COL.slate} size={0.095}>red and orange boxes are marks the model writes itself</CapL>}
    </group>
  );
}
export const reflectDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Ten questions: always retrieve, or reflect first', name: '1 by hand', title: 'a token ledger', tone: 'amber', note: 'every size in the ledger is assumed; one word counts as one token', rows: r6h, Pic: ReflectPic },
  { k: 'gen', cap: '2 · The general view: decide, then critique', name: '2 the marks', title: 'where the model reflects', tone: 'violet', note: 'a model trained to write the marks; a prompt alone does not give it', rows: r6g, Pic: ReflectGenPic },
];

/* ================= 7. loop by hand ================= */
const T3 = TR_M3, tr = T3.loop.trace, gold = new Set(T3.q.gold);
const sh = (id: number) => `${W1_DOCS[id].a}–${W1_DOCS[id].b}`;
function LoopPic() {
  const s = useRow(), xs = [-3.9, -2.35, -0.8], shown = [s(1), s(4), s(6)], chips = [s(2), s(5), s(6)], toks = [s(3), s(5), s(7)];
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.45} color={COL.slate} size={0.095}>{`question: ${T3.q.text}`}</CapL>}
      {tr.map((r, i) => shown[i] && (
        <group key={i}>
          <Node x={xs[i]} y={1.1} w={1.2} h={0.36} label={`round ${i + 1}`} color={COL.teal} size={0.11} />
          {i > 0 && <Arr a={[xs[i - 1] + 0.62, 1.1]} b={[xs[i] - 0.62, 1.1]} color={COL.teal} />}
          {chips[i] && r.got.map((g, j) => <Cell key={g} x={xs[i]} y={0.7 - j * 0.34} w={1.25} h={0.3} fill={gold.has(g) ? OKF : NEUF} text={sh(g)} size={0.1} />)}
          {toks[i] && <Cap x={xs[i]} y={0.0} color={COL.vio} size={0.1}>{`check ${r.checkTokens} tok`}</Cap>}
          {toks[i] && <Cap x={xs[i]} y={-0.3} color={r.enough ? COL.grn : COL.red} size={0.1}>{r.enough ? 'enough' : 'not yet'}</Cap>}
        </group>
      ))}
      {s(8) && <Cap x={-2.35} y={-0.9} color={COL.ink} size={0.11}>{`answer call, then total: ${T3.loop.cost.tokens} tokens, ${T3.loop.cost.calls} calls`}</Cap>}
      {s(0) && <CapL x={-4.7} y={-1.45} color={COL.slate} size={0.09}>green chip = a document the question needs; grey = a stray</CapL>}
    </group>
  );
}
function LoopGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Node x={-4.0} y={0.9} w={0.9} h={0.4} label="plan" color={COL.slate} size={0.11} />}
      {s(1) && <Arr a={[-3.55, 0.9]} b={[-3.2, 0.9]} />}
      {s(1) && <Node x={-2.7} y={0.9} w={1.0} h={0.4} label="retrieve" color={COL.blu} size={0.11} />}
      {s(2) && <Arr a={[-2.2, 0.9]} b={[-1.85, 0.9]} />}
      {s(2) && <Node x={-1.35} y={0.9} w={1.0} h={0.4} label="check" color={COL.vio} size={0.11} />}
      {s(3) && <Arr a={[-1.55, 0.7]} b={[-2.45, -0.15]} color={COL.org} />}
      {s(3) && <Node x={-2.7} y={-0.35} w={1.0} h={0.4} label="re-query" color={COL.org} size={0.11} />}
      {s(3) && <Arr a={[-2.7, -0.15]} b={[-2.7, 0.7]} color={COL.org} />}
      {s(4) && <Arr a={[-1.1, 0.7]} b={[-0.55, 0.0]} color={COL.grn} />}
      {s(4) && <Node x={-0.45} y={-0.35} w={0.9} h={0.4} label="answer" color={COL.grn} size={0.11} />}
      {s(4) && <Node x={-4.0} y={-0.35} w={1.2} h={0.4} label={`cap: ${LMAX} rounds`} color={COL.red} size={0.1} />}
      {s(4) && <Seg a={[-3.4, -0.35]} b={[-3.2, -0.35]} color={COL.red} width={2} dashed z={0.1} />}
      {s(5) && <CapL x={-4.7} y={-1.2} color={COL.slate} size={0.1}>each round = one search + one model call</CapL>}
    </group>
  );
}
export const loopDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One three-fact question, round by round', name: '1 by hand', title: 'plan, retrieve, check, re-query', tone: 'amber', note: 'a seeded toy world; this question was picked because the loop needed all 3 rounds', rows: r7h, Pic: LoopPic },
  { k: 'gen', cap: '2 · The general view: the loop and its exits', name: '2 the loop', title: 'what repeats and what stops it', tone: 'violet', note: 'orange arrows repeat; the green arrow and the cap end it', rows: r7g, Pic: LoopGenPic },
];

/* ================= 8. stop rule and cost ================= */
function CostPic() {
  const s = useRow(), k = 3.2 / T3.loop.cost.tokens, c = tr.map((r) => r.checkTokens), ans = T3.loop.cost.tokens - c.reduce((x, y) => x + y, 0);
  const bars: [string, number, string][] = [['check 1', c[0], COL.vio], ['check 2', c[1], COL.vio], ['check 3', c[2], COL.vio], ['answer', ans, COL.teal]];
  return (
    <group>
      {bars.map(([n, v, col], i) => (i < 3 ? s(0) : s(1)) && <Hbar key={n} x0={-3.8} y={1.25 - i * 0.32} len={v * k} h={0.22} color={col} text={String(v)} label={n} lx={-3.9} />)}
      {s(1) && <Hbar x0={-3.8} y={0.0} len={T3.loop.cost.tokens * k} h={0.26} color={COL.org} text={`${T3.loop.cost.tokens} loop`} label="total" lx={-3.9} />}
      {s(3) && <Hbar x0={-3.8} y={-0.4} len={T3.plain.cost.tokens * k} h={0.26} color={COL.slate} text={`${T3.plain.cost.tokens} plain`} label="top-3" lx={-3.9} />}
      {s(2) && <CapL x={-4.7} y={-0.9} color={COL.ink} size={0.1}>{`latency: ${tr.length} × ${RETR_S} + ${T3.loop.cost.calls} × ${CALL_S} = ${f2(T3.loop.cost.latency, 1)} s`}</CapL>}
      {s(5) && <CapL x={-4.7} y={-1.25} color={COL.grn} size={0.1}>stop 1: the chain reaches the answer type</CapL>}
      {s(6) && <CapL x={-4.7} y={-1.45} color={COL.red} size={0.1}>{`stop 2: cap of ${LMAX} rounds`}</CapL>}
    </group>
  );
}
function CapPic() {
  const s = useRow(), kinds = ['S1', 'M2', 'M3'] as const;
  return (
    <Grid x={-4.7} top={1.1} lw={0.8} cw={0.85} ch={0.34} size={0.1} rows={['cap 1', 'cap 2', 'cap 3', 'cap 4']}
      cols={[...kinds.map((q, j) => ({ head: `${j + 1} doc${j ? 's' : ''}`, show: true, cells: SWEEP_L.map((r, i) => ({ t: s(i) ? d2(r[q].acc) : '', fill: s(i) ? (r[q].acc >= 0.9 ? OKF : r[q].acc < 0.1 ? '#fecaca' : AMBF) : NEUF })) })),
        { head: 'tokens, 3 docs', show: true, cells: SWEEP_L.map((r, i) => ({ t: s(i) ? f2(r.M3.tokens, 0) : '', fill: NEUF })) }]} />
  );
}
export const costDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The same question, priced call by call', name: '1 by hand', title: 'tokens and seconds of one loop', tone: 'amber', note: 'a call reads 30 prompt tokens, the question and every document so far (words as tokens)', rows: r8h, Pic: CostPic },
  { k: 'gen', cap: '2 · The general view: accuracy against the round cap', name: '2 the cap', title: 'how many rounds to allow', tone: 'violet', note: 'seeded toy worlds, accuracy by facts needed; green ≥ .9, red < .1', rows: r8g, Pic: CapPic },
];

export const CommMovie = () => <Story defs={commDefs} />;
export const ReflectMovie = () => <Story defs={reflectDefs} />;
export const LoopMovie = () => <Story defs={loopDefs} />;
export const CostMovie = () => <Story defs={costDefs} />;
