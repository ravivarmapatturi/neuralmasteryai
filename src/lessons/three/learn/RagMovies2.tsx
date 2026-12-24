/**
 * RAG story movies, part 2: rank fusion, reranking, the token budget, the prompt with citations, the grounding check.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: ragData.ts, rows: ragRows.ts.
 */
import { AFTER, ANS_BAD, BUDGET, BM_RANK, CAND, CH, DENSE_RANK, FAITH_BAD, HEAD, INSTR_N, IN_CTX, KEEP, OVER, PACK, PROMPT_N, Q_N, RERANK, RESERVE, RK, RRF, RRF_ORDER, USED, WINDOW, d3, f2, nt, supported, wc } from './ragData';
import { r5g, r5h, r6g, r6h, r7g, r7h, r8g, r8h, r9g, r9h } from './ragRows';
import { Arr, CCOL, COL, Cap, CapL, Cell, FILLS, Hbar, Label, Node, R, Seg, Story, VB, useRow, type SceneDef } from './RagKit';

const d5 = (x: number) => f2(x, 5).replace(/^0\./, '.');

/* ================= 5. rank fusion ================= */
function FusePic() {
  const s = useRow(), y = (r: number) => 1.15 - r * 0.38;
  const dense = [...CH.keys()].sort((a, b) => DENSE_RANK[a] - DENSE_RANK[b]), words = [...CH.keys()].sort((a, b) => BM_RANK[a] - BM_RANK[b]);
  const col = (x: number, order: number[], at: number, title: string, text: (c: number) => string) => (
    <group>
      {s(at) && <Cap x={x} y={1.62} color={COL.slate}>{title}</Cap>}
      {order.map((c, r) => s(at) && <Node key={c} x={x} y={y(r)} w={1.15} h={0.3} label={text(c)} size={0.1} color={c === 1 ? COL.org : CCOL[c]} fill={c === 1 ? '#ffedd5' : '#ffffff'} />)}
    </group>
  );
  return (
    <group>
      {col(-4.1, dense, 0, 'by meaning', (c) => `${DENSE_RANK[c]}  c${c + 1}`)}
      {col(-2.6, words, 0, 'by words', (c) => `${BM_RANK[c]}  c${c + 1}`)}
      {col(-0.9, RRF_ORDER, 5, 'fused', (c) => `c${c + 1}  ${d5(RRF[c])}`)}
      {s(5) && <Arr a={[-3.2, 0.0]} b={[-1.75, 0.0]} color={COL.org} />}
      {s(6) && <Seg a={[-4.75, y(1) - 0.19]} b={[-3.45, y(1) - 0.19]} color={COL.red} width={2.5} dashed z={0.15} />}
    </group>
  );
}
function FuseGenPic() {
  const s = useRow(), base = 1.5 / (1 / (RK + 1));
  return (
    <group>
      {Array.from({ length: 10 }, (_, i) => s(0) && <VB key={i} x={-4.4 + i * 0.3} y0={-1.1} w={0.2} h={base / (RK + i + 1)} color={COL.blu} label={String(i + 1)} text={i === 0 || i === 9 ? d5(1 / (RK + i + 1)) : undefined} />)}
      {s(0) && <Cap x={-3.05} y={1.5} color={COL.slate} size={0.1}>score of a place, 1st to 10th</Cap>}
      {s(1) && <VB x={-0.9} y0={-1.1} w={0.5} h={base * (1 / (RK + 1))} color={COL.slate} label="one 1st" text={d5(1 / (RK + 1))} />}
      {s(1) && <VB x={-0.2} y0={-1.1} w={0.5} h={base * (2 / (RK + 10))} color={COL.org} label="two 10ths" text={d5(2 / (RK + 10))} />}
    </group>
  );
}
export const fuseDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Fusing two ranked lists by their places', name: '1 two lists', title: 'reciprocal rank fusion', tone: 'amber', note: 'the number beside each chunk is its place in that list; fused shows the sum of the two parts', rows: r5h, Pic: FusePic },
  { k: 'gen', cap: '2 · The general view: what a place is worth', name: '2 the slope', title: 'why places, not scores', tone: 'violet', note: 'the 60 in the rule flattens the curve', rows: r5g, Pic: FuseGenPic },
];

/* ================= 6. reranking ================= */
function RerankPic() {
  const s = useRow(), y = (r: number) => 1.15 - r * 0.5;
  return (
    <group>
      {s(0) && <Cap x={-4.1} y={1.62} color={COL.slate}>fused</Cap>}
      {s(0) && CAND.map((c, r) => <Node key={c} x={-4.1} y={y(r)} w={0.9} h={0.34} label={`c${c + 1}`} size={0.11} color={CCOL[c]} />)}
      {s(2) && <Cap x={-1.8} y={1.62} color={COL.slate}>read together, scored</Cap>}
      {s(2) && AFTER.map((c, r) => <Hbar key={c} x0={-2.7} y={y(r)} len={RERANK[CH[c].id] * 2.0} h={0.3} color={CCOL[c]} text={nt(RERANK[CH[c].id], 2)} label={`c${c + 1}`} lx={-2.8} />)}
      {s(1) && CAND.map((c, r) => <Arr key={c} a={[-3.6, y(r)]} b={[-3.1, y(AFTER.indexOf(c))]} color="#cbd5e1" />)}
      {s(3) && <Seg a={[-4.75, y(KEEP - 1) - 0.25]} b={[-1.4, y(KEEP - 1) - 0.25]} color={COL.grn} width={2.5} dashed z={0.15} />}
      {s(3) && <CapL x={-1.3} y={y(KEEP - 1) - 0.25} color={COL.grn} size={0.1}>{`keep ${KEEP}`}</CapL>}
      {s(5) && <Cap x={-1.2} y={y(OVER - 1)} color={COL.red} size={0.1}>cut</Cap>}
    </group>
  );
}
function FunnelPic() {
  const s = useRow(), steps = [{ n: CH.length, l: 'chunks in the index', c: COL.slate }, { n: OVER, l: 'candidates after fusion', c: COL.blu }, { n: KEEP, l: 'kept by the reranker', c: COL.org }, { n: IN_CTX.length, l: 'fit the budget', c: COL.grn }];
  return (
    <group>
      {steps.map((t, i) => s(i === 0 ? 0 : i === 1 ? 1 : i === 2 ? 2 : 3) && (
        <group key={t.l}>
          <R x={-4.7 + (6 - t.n) * 0.2} y={1.1 - i * 0.6} w={t.n * 0.4} h={0.4} color={t.c} opacity={0.8} z={0.06} />
          <Label position={[-4.7 + (6 - t.n) * 0.2 + t.n * 0.4 + 0.12, 1.3 - i * 0.6, 0.1]} size={0.11} color={COL.ink} anchorX="left">{`${t.n} · ${t.l}`}</Label>
        </group>
      ))}
    </group>
  );
}
export const rerankDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Four candidates read with the question', name: '1 four pairs', title: 'one pass per pair', tone: 'amber', note: 'the scores are assumed numbers; no real reranker was run', rows: r6h, Pic: RerankPic },
  { k: 'gen', cap: '2 · The general view: a funnel of costs', name: '2 the funnel', title: 'cheap first, careful last', tone: 'violet', note: 'each stage reads fewer chunks with a more careful method', rows: r6g, Pic: FunnelPic },
];

/* ================= 7. the token budget ================= */
const U = 4.3 / WINDOW, X0 = -4.7;
function BudgetPic() {
  const s = useRow(), y = 0.55, h = 0.4;
  const seg = (from: number, n: number, color: string, label: string, at: number, op = 0.85) => s(at) && (
    <group>
      <R x={X0 + from * U} y={y} w={n * U - 0.02} h={h} color={color} opacity={op} z={0.06} />
      <Label position={[X0 + (from + n / 2) * U, y + h / 2, 0.1]} size={0.1} color={COL.ink}>{label}</Label>
    </group>
  );
  const a = INSTR_N, b = a + Q_N, c = b + PACK[0].cost, d = c + PACK[1].cost, e = BUDGET + a + Q_N;
  return (
    <group>
      {s(0) && <R x={X0} y={y - 0.04} w={WINDOW * U} h={h + 0.08} color="#f1f5f9" z={0.03} />}
      {s(0) && <Cap x={X0 + (WINDOW * U) / 2} y={y + 0.65} color={COL.slate}>{`window ${WINDOW}`}</Cap>}
      {seg(0, a, COL.slate, `${a}`, 1)}
      {seg(a, Q_N, COL.blu, `${Q_N}`, 1)}
      {seg(e, RESERVE, COL.vio, `${RESERVE}`, 1)}
      {seg(b, PACK[0].cost, COL.org, `${PACK[0].cost}`, 3)}
      {seg(c, PACK[1].cost, COL.red, `${PACK[1].cost}`, 4)}
      {s(6) && <R x={X0 + d * U} y={y} w={(e - d) * U - 0.02} h={h} color={COL.grn} opacity={0.35} z={0.06} />}
      {s(2) && <Seg a={[X0 + b * U, y - 0.12]} b={[X0 + e * U, y - 0.12]} color={COL.grn} width={3} z={0.12} />}
      {s(2) && <Cap x={X0 + ((b + e) / 2) * U} y={y - 0.3} color={COL.grn} size={0.1}>{`sources: ${BUDGET}`}</Cap>}
      {s(5) && <R x={X0 + d * U} y={y - 0.95} w={PACK[2].cost * U} h={h} color={COL.org} opacity={0.3} z={0.06} />}
      {s(5) && <Cap x={X0 + (d + PACK[2].cost / 2) * U} y={y - 0.75} color={COL.org} size={0.1}>{`c1 would need ${PACK[2].cost}`}</Cap>}
      {s(5) && <Seg a={[X0 + e * U, y - 1.05]} b={[X0 + e * U, y - 0.4]} color={COL.red} width={2.5} dashed z={0.15} />}
      {s(5) && <CapL x={X0 + e * U + 0.08} y={y - 1.2} color={COL.red} size={0.1}>over budget</CapL>}
      {s(0) && <CapL x={X0} y={y - 0.42} color={COL.slate} size={0.09}>instr. · question</CapL>}
      {s(1) && <Cap x={X0 + (e + RESERVE / 2) * U - 0.1} y={y + 0.45} color={COL.vio} size={0.09}>answer reserve</Cap>}
    </group>
  );
}
const ALL = CH.reduce((t, c, i) => t + wc(HEAD(c, i)) + wc(c.text), 0);
function BudgetGenPic() {
  const s = useRow(), k = 3.6 / ALL;
  return (
    <group>
      {s(2) && <Hbar x0={-3.9} y={1.2} len={ALL * k} h={0.3} color={COL.slate} text={String(ALL)} label="all six" lx={-4.0} />}
      {s(0) && <Hbar x0={-3.9} y={0.7} len={BUDGET * k} h={0.3} color={COL.grn} text={String(BUDGET)} label="budget" lx={-4.0} />}
      {s(0) && <Hbar x0={-3.9} y={0.2} len={USED * k} h={0.3} color={COL.org} text={String(USED)} label="packed" lx={-4.0} />}
      {s(3) && <Hbar x0={-3.9} y={-0.5} len={PROMPT_N * k} h={0.3} color={COL.blu} text={String(PROMPT_N)} label="prompt" lx={-4.0} />}
      {s(3) && <Hbar x0={-3.9} y={-1.0} len={WINDOW * k} h={0.3} color="#cbd5e1" text={String(WINDOW)} label="window" lx={-4.0} />}
    </group>
  );
}
export const budgetDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Packing the window, chunk by chunk', name: '1 packing', title: 'what fits in 150 tokens', tone: 'amber', note: 'numbers are tokens; the green bar at the end is what is left of the source budget', rows: r7h, Pic: BudgetPic },
  { k: 'gen', cap: '2 · The general view: choosing under a limit', name: '2 the limit', title: 'fewer, better chunks', tone: 'violet', note: 'tokens of every chunk with its header, against the budget', rows: r7g, Pic: BudgetGenPic },
];

/* ================= 8. the prompt with citations ================= */
function PromptPic() {
  const s = useRow(), w = 3.5, x = -2.95;
  const box = (y: number, at: number, label: string, color: string, fill?: string) => s(at) && <Node x={x} y={y} w={w} h={0.42} label={label} size={0.095} color={color} fill={fill} />;
  return (
    <group>
      {box(1.45, 0, `instruction · ${INSTR_N} words`, COL.slate)}
      {box(0.9, 1, `[1] ${CH[IN_CTX[0]].doc}, ${CH[IN_CTX[0]].head}: ...`, COL.org, '#ffedd5')}
      {box(0.35, 2, `[2] ${CH[IN_CTX[1]].doc}, ${CH[IN_CTX[1]].head}: ...`.replace('Old rental terms (replaced)', 'Old terms (replaced)'), COL.red, '#fee2e2')}
      {box(-0.2, 3, `question · ${Q_N} words`, COL.blu)}
      {s(4) && <CapL x={-1.1} y={0.5} color={COL.slate} size={0.1}>{`${PROMPT_N} tokens`}</CapL>}
      {s(5) && <Node x={x} y={-1.05} w={w} h={0.42} label="answer: 48 hours [1] · none after [1] · old 7 days [2]" size={0.085} color={COL.grn} />}
    </group>
  );
}
function PromptGenPic() {
  const s = useRow(), chain = ['claim [2]', 'slot 2', 'old terms, Refunds', 'open the page'];
  return (
    <group>
      {chain.map((l, i) => s(i < 3 ? i : 3) && (
        <group key={l}>
          <Node x={-4.0 + i * 1.25} y={0.9} w={1.1} h={0.5} label={l} size={0.085} color={[COL.grn, COL.slate, COL.red, COL.blu][i]} />
          {i > 0 && <Arr a={[-4.0 + (i - 1) * 1.25 + 0.55, 0.9]} b={[-4.0 + i * 1.25 - 0.55, 0.9]} />}
        </group>
      ))}
      {s(3) && <Cap x={-2.4} y={0.2} color={COL.red}>it shows where, not whether true</Cap>}
      {s(4) && <Cap x={-2.4} y={-0.5} color={COL.slate}>next: check every claim against its source</Cap>}
    </group>
  );
}
export const promptDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The prompt that goes to the model', name: '1 the prompt', title: 'sources, question, citations', tone: 'amber', note: 'each source box carries its slot number, page title and section', rows: r8h, Pic: PromptPic },
  { k: 'gen', cap: '2 · The general view: what a citation is for', name: '2 citations', title: 'from claim back to page', tone: 'violet', note: 'a citation is a pointer, not a proof', rows: r8g, Pic: PromptGenPic },
];

/* ================= 9. grounding ================= */
function ClaimPic() {
  const s = useRow(), y = (i: number) => 1.3 - i * 0.48;
  const short = ['48 hours of the ride', 'none after 48 hours', 'back to the card', 'within 3 days'];
  return (
    <group>
      {ANS_BAD.map((c, i) => s(i + 1) && (
        <group key={c.phrase}>
          <Cell x={-3.4} y={y(i)} w={2.6} h={0.38} fill="#f8fafc" text={`${i + 1} · ${short[i]}`} size={0.1} />
          <Cell x={-1.6} y={y(i)} w={0.6} h={0.38} fill={supported(c) ? FILLS.ok : FILLS.bad} text={supported(c) ? '✓' : '✗'} size={0.16} />
        </group>
      ))}
      {s(5) && <Hbar x0={-4.4} y={-0.9} len={FAITH_BAD * 3.6} h={0.3} color={COL.grn} text={d3(FAITH_BAD)} label="" />}
      {s(5) && <Cap x={-2.6} y={-1.25} color={COL.slate} size={0.1}>faithfulness: 3 of 4 claims</Cap>}
    </group>
  );
}
function QuadPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Cap x={-3.2} y={1.6} color={COL.grn}>faithful</Cap>}
      {s(0) && <Cap x={-1.4} y={1.6} color={COL.red}>not faithful</Cap>}
      {s(1) && <Cell x={-3.2} y={0.95} w={1.7} h={0.8} fill={FILLS.ok} text="48 hours [1]" size={0.11} />}
      {s(2) && <Cell x={-3.2} y={0.0} w={1.7} h={0.8} fill={FILLS.amb} text={'"7 days [1]"'} size={0.11} />}
      {s(3) && <Cell x={-1.4} y={0.95} w={1.7} h={0.8} fill={FILLS.amb} text="48, from memory" size={0.11} />}
      {s(3) && <Cell x={-1.4} y={0.0} w={1.7} h={0.8} fill={FILLS.bad} text="3 days, invented" size={0.11} />}
      {s(0) && <CapL x={-4.7} y={0.95} color={COL.slate} size={0.1}>right</CapL>}
      {s(0) && <CapL x={-4.7} y={0.0} color={COL.slate} size={0.1}>wrong</CapL>}
      {s(4) && <Cap x={-2.3} y={-0.7} color={COL.slate} size={0.1}>a judge model fills this grid in practice</Cap>}
    </group>
  );
}
export const groundDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Checking a draft answer claim by claim', name: '1 claims', title: 'is each claim in a source', tone: 'amber', note: 'the check here is a phrase match against the packed context', rows: r9h, Pic: ClaimPic },
  { k: 'gen', cap: '2 · The general view: faithful is not the same as right', name: '2 two checks', title: 'two different questions', tone: 'violet', note: 'rows: is the answer right today; columns: is every claim in the sources', rows: r9g, Pic: QuadPic },
];

export const FuseMovie = () => <Story defs={fuseDefs} />;
export const RerankMovie = () => <Story defs={rerankDefs} />;
export const BudgetMovie = () => <Story defs={budgetDefs} />;
export const PromptMovie = () => <Story defs={promptDefs} />;
export const GroundMovie = () => <Story defs={groundDefs} />;
