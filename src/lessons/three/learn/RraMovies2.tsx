/**
 * Retrieval-architecture story movies, part 2: memory and time at scale, late interaction, learned sparse retrieval, query variants, the cascade.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: rraData.ts, rows: rraRows.ts.
 */
import {
  CAND, D1, D2, DOCW, FLAT_BYTES, FLAT_OPS, HNSW_EXTRA, IDX, KEEP2, LATE_DOC, MAXSIM, NB, NEED_TARGET, NREL, OTHER, PLAIN, POOL, QUERY_ADDS, QTOK, QW, R2, R3, RUN_REL, SC_EXP, SC_OTHER, SINGLE_DOC,
  UNION, VARIANTS, ci, f2, gb, maxs, ms, nt, relOf, simM,
} from './rraData';
import { r5g, r5h, r6g, r6h, r7g, r7h, r8g, r8h, r9g, r9h } from './rraRows';
import { COL, Cap, CapL, Cell, FILLS, Hbar, R, Seg, Story, Tab, useRow, type SceneDef } from './RraKit';

const n1 = (v: number) => nt(v, 3).replace(/^0\./, '.');
const n2 = (v: number) => v.toFixed(2).replace(/^0\./, '.');

/* ================= 5. memory and time ================= */
function MemPic() {
  const s = useRow(), k = 3.3 / gb(IDX[2].bytes), x0 = -3.3;
  const t = (m: number) => (Math.log10(m) + 1) * 0.62;
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>memory, GB (assumed: 10M chunks, 768 numbers, 4 bytes)</Cap>}
      {s(0) && <Hbar x0={x0} y={1.25} len={gb(FLAT_BYTES) * k} h={0.27} color={COL.slate} text={`${f2(gb(FLAT_BYTES), 2)}`} label="flat" lx={x0 - 0.1} />}
      {s(1) && <Hbar x0={x0} y={0.85} len={gb(FLAT_BYTES) * k} h={0.27} color={COL.slate} label="HNSW" lx={x0 - 0.1} />}
      {s(1) && <R x={x0 + gb(FLAT_BYTES) * k} y={0.85 - 0.135} w={gb(HNSW_EXTRA) * k} h={0.27} color={COL.org} z={0.08} />}
      {s(2) && <CapL x={x0 + gb(IDX[2].bytes) * k + 0.1} y={0.85} color={COL.org} size={0.1}>{f2(gb(IDX[2].bytes), 2)}</CapL>}
      {s(4) && <Hbar x0={x0} y={0.45} len={gb(IDX[3].bytes) * k} h={0.27} color={COL.grn} text={f2(gb(IDX[3].bytes), 2)} label="PQ" lx={x0 - 0.1} />}
      {s(5) && <Cap x={-2.3} y={0.0} color={COL.slate} size={0.1}>time for one question (log scale, assumed 1 billion operations a second)</Cap>}
      {s(5) && <Hbar x0={x0} y={-0.4} len={t(IDX[0].sec * 1000)} h={0.27} color={COL.slate} text={ms(IDX[0].sec)} label="flat" lx={x0 - 0.1} />}
      {s(6) && <Hbar x0={x0} y={-0.8} len={t(IDX[1].sec * 1000)} h={0.27} color={COL.blu} text={ms(IDX[1].sec)} label="IVF" lx={x0 - 0.1} />}
      {s(7) && <Hbar x0={x0} y={-1.2} len={t(IDX[2].sec * 1000)} h={0.27} color={COL.org} text={ms(IDX[2].sec)} label="HNSW" lx={x0 - 0.1} />}
    </group>
  );
}
function MemGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>one question over 10M chunks (all sizes assumed)</Cap>}
      <Tab x={-4.7} top={1.1} cols={['memory GB', 'M operations', 'time']} lw={1.0} cw={1.05} ch={0.36} size={0.1} show={(i) => s(i)}
        rows={IDX.map((x) => ({ label: x.name, lc: x.name.includes('PQ') ? COL.grn : COL.ink, cells: [{ t: f2(gb(x.bytes), 2), fill: x.bytes < 2e9 ? FILLS.ok : FILLS.neu }, { t: f2(x.ops / 1e6, x.ops < 1e7 ? 2 : 0), fill: x.ops < 5e6 ? FILLS.ok : FILLS.neu }, { t: ms(x.sec), fill: x.sec < 0.01 ? FILLS.ok : FILLS.neu }] }))} />
      {s(5) && <Cap x={-2.3} y={-0.95} color={COL.slate} size={0.1}>green = small in that column</Cap>}
      {s(6) && <Cap x={-2.3} y={-1.3} color={COL.red} size={0.1}>fewest operations is not smallest memory</Cap>}
      {s(7) && <Cap x={-2.3} y={-1.65} color={COL.blu} size={0.1}>PQ with lists gets both columns small</Cap>}
    </group>
  );
}
export const memDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Memory and time of three indexes, by arithmetic', name: '1 sizes', title: 'bytes and operations, 10M chunks', tone: 'amber', note: 'grey = vectors, orange = the graph links on top; the time bars use a log scale', rows: r5h, Pic: MemPic },
  { k: 'gen', cap: '2 · The general view: five index types side by side', name: '2 five types', title: 'memory against arithmetic', tone: 'violet', note: 'sizes assumed; time counts arithmetic only', rows: r5g, Pic: MemGenPic },
];

/* ================= 6. late interaction ================= */
function LatePic() {
  const s = useRow(), sA = simM(D1), sB = simM(D2), mA = maxs(D1), mB = maxs(D2);
  const cols = ['t1', 't2', 't3', 't4'];
  const tab = (sm: number[][], mx: number[], at: number) => sm.map((r, i) => ({ label: `q${i + 1}`, cells: r.map((v) => ({ t: s(at + i) ? nt(v, 2) : '', fill: s(at + i) && v === mx[i] ? FILLS.ok : FILLS.neu })) }));
  return (
    <group>
      {s(1) && <CapL x={-1.9} y={1.35} color={COL.blu} size={0.11}>doc A</CapL>}
      {s(1) && <Tab x={-4.7} top={1.4} cols={cols} lw={0.5} cw={0.55} ch={0.3} size={0.1} rows={tab(sA, mA, 2)} />}
      {s(5) && <CapL x={-1.9} y={1.05} color={COL.grn} size={0.12}>{`MaxSim ${nt(MAXSIM[0], 2)}`}</CapL>}
      {s(6) && <CapL x={-1.9} y={0.0} color={COL.org} size={0.11}>doc B</CapL>}
      {s(6) && <Tab x={-4.7} top={0.05} cols={cols} lw={0.5} cw={0.55} ch={0.3} size={0.1} rows={sB.map((r, i) => ({ label: `q${i + 1}`, cells: r.map((v) => ({ t: nt(v, 2), fill: v === mB[i] ? FILLS.ok : FILLS.neu })) }))} />}
      {s(6) && <CapL x={-1.9} y={-0.3} color={COL.grn} size={0.12}>{`MaxSim ${nt(MAXSIM[1], 2)}`}</CapL>}
      {s(8) && <CapL x={-4.7} y={-1.2} color={COL.slate} size={0.11}>{`pooled to one vector: A ${n1(POOL[0])}, B ${n1(POOL[1])}`}</CapL>}
      {s(9) && <CapL x={-4.7} y={-1.55} color={COL.red} size={0.11}>pooling prefers B; MaxSim prefers A</CapL>}
    </group>
  );
}
function LateGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>score of each doc: pooled vector against MaxSim</Cap>}
      {s(0) && <Hbar x0={-3.4} y={1.2} len={MAXSIM[0] * 0.8} h={0.26} color={COL.blu} text={nt(MAXSIM[0], 2)} label="MaxSim A" lx={-3.5} />}
      {s(0) && <Hbar x0={-3.4} y={0.85} len={MAXSIM[1] * 0.8} h={0.26} color={COL.org} text={nt(MAXSIM[1], 2)} label="MaxSim B" lx={-3.5} />}
      {s(1) && <Hbar x0={-3.4} y={0.4} len={POOL[0] * 2.4} h={0.26} color={COL.blu} text={n1(POOL[0])} label="pooled A" lx={-3.5} />}
      {s(1) && <Hbar x0={-3.4} y={0.05} len={POOL[1] * 2.4} h={0.26} color={COL.org} text={n1(POOL[1])} label="pooled B" lx={-3.5} />}
      {s(2) && <Cap x={-2.3} y={-0.4} color={COL.slate} size={0.1}>bytes a chunk (assumed sizes)</Cap>}
      {s(3) && <Hbar x0={-3.4} y={-0.8} len={(SINGLE_DOC / LATE_DOC) * 3.3} h={0.26} color={COL.slate} text={`${ci(SINGLE_DOC)}`} label="one vector" lx={-3.5} />}
      {s(2) && <Hbar x0={-3.4} y={-1.2} len={3.3} h={0.26} color={COL.vio} text={`${ci(LATE_DOC)}`} label="token vectors" lx={-3.5} />}
      {s(4) && <Cap x={-2.3} y={-1.65} color={COL.red} size={0.1}>256 GB against 30.72 GB over 10M chunks</Cap>}
    </group>
  );
}
export const lateDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · MaxSim on two tiny docs, then the pooled score', name: '1 MaxSim', title: 'one best match per query token', tone: 'amber', note: 'cells = dot products of a query token with a doc token; green = the best match', rows: r6h, Pic: LatePic },
  { k: 'gen', cap: '2 · The general view: scores and storage', name: '2 scores and bytes', title: 'detail kept, space paid', tone: 'violet', note: 'token vectors: 100 tokens, 128 numbers, 2 bytes each (assumed)', rows: r6g, Pic: LateGenPic },
];

/* ================= 7. learned sparse ================= */
function SparsePic() {
  const s = useRow(), terms = ['cash', 'back', 'refund', 'hours', 'money', 'return'];
  const cell = (v: number | undefined, on: boolean, fill: string) => ({ t: on && v !== undefined ? nt(v, 1) : on ? '·' : '', fill: on ? fill : FILLS.neu });
  return (
    <group>
      <Tab x={-4.7} top={1.3} cols={['query', 'c2 words', 'c2 learned', 'other chunk']} lw={0.75} cw={0.8} ch={0.3} size={0.1}
        rows={terms.map((t) => ({
          label: t,
          cells: [cell(QW[t], s(0), FILLS.blu), cell(PLAIN[t as keyof typeof PLAIN], s(1), FILLS.neu), cell(DOCW[t], s(3), t === 'cash' || t === 'back' ? (s(4) ? FILLS.ok : FILLS.amb) : FILLS.amb), cell(OTHER[t], s(5), t === 'back' ? FILLS.org : FILLS.neu)],
        }))} />
      {s(2) && <CapL x={-4.7} y={-0.75} color={COL.red} size={0.11}>words only: no shared term, score 0</CapL>}
      {s(4) && <CapL x={-4.7} y={-1.05} color={COL.grn} size={0.11}>{`learned: 1.0 × .5 + .8 × .6 = ${n2(SC_EXP)}`}</CapL>}
      {s(6) && <CapL x={-4.7} y={-1.35} color={COL.org} size={0.11}>{`other chunk: .8 × .5 = ${n1(SC_OTHER)}`}</CapL>}
      {s(7) && <CapL x={-4.7} y={-1.65} color={COL.ink} size={0.11}>c2 first, then the other chunk, the rest 0</CapL>}
    </group>
  );
}
function SparseGenPic() {
  const s = useRow(), t = (v: number) => (Math.log10(v) - 3) * 0.45;
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>a sparse vector: 120 non-zero weights of 30,000 words</Cap>}
      {s(1) && Array.from({ length: 60 }, (_, i) => <R key={i} x={-4.5 + i * 0.07} y={1.0} w={0.06} h={0.3} color={[7, 19, 31, 44, 52].includes(i) ? COL.vio : '#e2e8f0'} z={0.05} />)}
      {s(1) && <CapL x={-4.5} y={0.78} color={COL.slate} size={0.1}>each cell = a stretch of the vocabulary; purple = non-zero</CapL>}
      {s(4) && <Cap x={-2.3} y={0.4} color={COL.slate} size={0.1}>operations for one question over 10M chunks (log scale)</Cap>}
      {s(5) && <Hbar x0={-3.5} y={-0.0} len={t(FLAT_OPS)} h={0.28} color={COL.slate} text={`${f2(FLAT_OPS / 1e9, 2)} B`} label="flat dense" lx={-3.6} />}
      {s(6) && <Hbar x0={-3.5} y={-0.45} len={t(QUERY_ADDS)} h={0.28} color={COL.vio} text={ci(QUERY_ADDS)} label="sparse, 2 words" lx={-3.6} />}
      {s(7) && <Cap x={-2.3} y={-1.1} color={COL.red} size={0.1}>even spread assumed; common words make real lists far longer</Cap>}
    </group>
  );
}
export const sparseDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One query, one chunk, with and without learned weights', name: '1 term weights', title: 'a dot product over shared words', tone: 'amber', note: 'weights are assumed; a model learns them in practice; amber = words added by the model', rows: r7h, Pic: SparsePic },
  { k: 'gen', cap: '2 · The general view: mostly zeros, read through lists', name: '2 sparse index', title: 'zeros cost nothing', tone: 'violet', note: 'sizes assumed', rows: r7g, Pic: SparseGenPic },
];

/* ================= 8. query variants ================= */
function VariantPic() {
  const s = useRow(), x = (j: number) => -3.3 + j * 0.62, y = (i: number) => 1.2 - i * 0.42;
  return (
    <group>
      {VARIANTS.map((v, i) => s(i + 1) && (
        <group key={v.name}>
          <CapL x={-4.7} y={y(i)} color={COL.ink} size={0.1}>{v.name}</CapL>
          {v.ids.map((id, j) => {
            const first = id <= NREL && !VARIANTS.slice(0, i).some((u) => u.ids.includes(id));
            return <Cell key={j} x={x(j) + 0.3} y={y(i)} w={0.55} h={0.32} fill={id > NREL ? FILLS.neu : first ? FILLS.ok : '#dcfce7'} text={String(id)} size={0.12} />;
          })}
          <CapL x={-1.2} y={y(i)} color={COL.grn} size={0.1}>{`found ${RUN_REL[i]} of ${NREL}`}</CapL>
        </group>
      ))}
      {s(5) && <CapL x={-4.7} y={-0.7} color={COL.vio} size={0.11}>after removing repeats:</CapL>}
      {s(5) && UNION.map((id, j) => <Cell key={id} x={-4.3 + j * 0.5} y={-1.1} w={0.45} h={0.32} fill={id <= NREL ? FILLS.ok : FILLS.neu} text={String(id)} size={0.12} />)}
      {s(6) && <CapL x={-4.7} y={-1.5} color={COL.slate} size={0.1}>green = relevant; stronger green = first found by this search</CapL>}
    </group>
  );
}
function VariantGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>recall of the 5 relevant chunks as searches are added</Cap>}
      {VARIANTS.map((v, i) => s(i + 1) && <Hbar key={v.name} x0={-3.7} y={1.15 - i * 0.42} len={(RUN_REL[i] / NREL) * 3} h={0.28} color={i === 0 ? COL.slate : COL.grn} text={`${n1(RUN_REL[i] / NREL)}`} label={`${i + 1} search${i ? 'es' : ''}`} lx={-3.8} />)}
      {s(4) && <Cap x={-2.3} y={-0.7} color={COL.red} size={0.1}>the pool grew from 3 chunks to 8: more to rerank</Cap>}
      {s(5) && <Cap x={-2.3} y={-1.1} color={COL.blu} size={0.1}>merge by rank: the fusion step of the RAG lesson</Cap>}
    </group>
  );
}
export const variantDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One question, four searches, one union', name: '1 four searches', title: 'recall by union', tone: 'amber', note: 'each row = the 3 chunk ids one search returned (ids assumed); ids 1-5 answer the question', rows: r8h, Pic: VariantPic },
  { k: 'gen', cap: '2 · The general view: recall bought with extra searches', name: '2 recall and cost', title: 'more wordings, more recall', tone: 'violet', note: 'recall = relevant chunks found ÷ 5', rows: r8g, Pic: VariantGenPic },
];

/* ================= 9. the cascade ================= */
function CascadePic() {
  const s = useRow(), k = 3.4, x0 = -3.6, c = CAND[1];
  const g1 = c.r1, g2 = g1 * R2, g3 = g2 * R3;
  return (
    <group>
      {s(1) && <Hbar x0={x0} y={1.2} len={g1 * k} h={0.3} color={COL.blu} text={n2(g1)} label="search" lx={x0 - 0.1} />}
      {s(2) && <Hbar x0={x0} y={0.75} len={g2 * k} h={0.3} color={COL.vio} text={n2(g2)} label="rerank" lx={x0 - 0.1} />}
      {s(3) && <Hbar x0={x0} y={0.3} len={g3 * k} h={0.3} color={COL.grn} text={g3.toFixed(4).replace(/^0\./, '.')} label="prompt" lx={x0 - 0.1} />}
      {s(5) && <CapL x={-4.7} y={-0.25} color={COL.slate} size={0.11}>{`reranker: ${ci(c.n)} passes = ${ci(c.ms)} ms`}</CapL>}
      {s(6) && <Seg a={[x0 + NEED_TARGET * k, 1.45]} b={[x0 + NEED_TARGET * k, 0.1]} color={COL.red} width={2.5} dashed z={0.12} />}
      {s(6) && <CapL x={x0 + NEED_TARGET * k + 0.05} y={1.55} color={COL.red} size={0.1}>target .75</CapL>}
      {s(7) && <Hbar x0={x0} y={-0.8} len={CAND[2].all * k} h={0.3} color={COL.org} text={CAND[2].all.toFixed(4).replace(/^0\./, '.')} label="2,000" lx={x0 - 0.1} />}
      {s(7) && <CapL x={-4.7} y={-1.3} color={COL.org} size={0.11}>{`wider search: ${ci(CAND[2].ms)} ms for 2,000 passes`}</CapL>}
    </group>
  );
}
function CascadeGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>a later stage only loses what an earlier one let through</Cap>}
      {s(1) && <Tab x={-4.7} top={1.2} cols={['gate 1', 'overall', 'ms']} lw={1.2} cw={0.95} ch={0.36} size={0.1} show={(i) => s(i + 1)}
        rows={CAND.map((x) => ({ label: `${ci(x.n)} kept`, cells: [{ t: n2(x.r1) }, { t: x.all.toFixed(3).replace(/^0\./, '.'), fill: x.all >= NEED_TARGET ? FILLS.ok : FILLS.neu }, { t: ci(x.ms) }] }))} />}
      {s(4) && <Cap x={-2.3} y={-0.2} color={COL.red} size={0.1}>the reranker is the spend; search recall is the ceiling</Cap>}
      {s(5) && <Cap x={-2.3} y={-0.6} color={COL.blu} size={0.1}>a grader that re-searches reopens gate 1</Cap>}
    </group>
  );
}
export const cascadeDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One relevant chunk through three gates', name: '1 three gates', title: 'recall multiplies', tone: 'amber', note: 'every rate is assumed; bars = the share of cases still holding the relevant chunk', rows: r9h, Pic: CascadePic },
  { k: 'gen', cap: '2 · The general view: how wide the first stage should be', name: '2 widening', title: 'candidates against overall recall', tone: 'violet', note: 'assumed: reranker 0.5 ms a pair; gate 2 .90, gate 3 .85', rows: r9g, Pic: CascadeGenPic },
];

export const MemMovie = () => <Story defs={memDefs} />;
export const LateMovie = () => <Story defs={lateDefs} />;
export const SparseMovie = () => <Story defs={sparseDefs} />;
export const VariantMovie = () => <Story defs={variantDefs} />;
export const CascadeMovie = () => <Story defs={cascadeDefs} />;
void KEEP2; void NB; void QTOK; void relOf; void SC_OTHER; void f2;
