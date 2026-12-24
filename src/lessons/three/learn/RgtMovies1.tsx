/**
 * Types-of-RAG story movies, part 1: hybrid fusion, contextual retrieval, building a graph, walking it.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: rgtData.ts, rows: rgtRows.ts.
 */
import {
  C_CTX, C_GOLD, C_PLAIN, CHUNKS, FUSE_A, FUSE_B, HN, KW, KWN, KWN_OUT, ORD_A, ORD_B, ORD_R, RRF, SURV, SWEEP, TINY_DOCS, TINY_NODES, TSC, VEC, VECN, RES, NDOCS,
  d2, d3, d4, f2, nt, ci, CH_TOK, CTX_CALLS, CTX_IN, CTX_OUT, CTX_OUT_TOK, CTX_STORE, DOC_CTX_TOK, EXTRACT_CALLS, KPL, MISS,
} from './rgtData';
import { r1g, r1h, r2g, r2h, r3g, r3h, r4g, r4h } from './rgtRows';
import { Arr, BADF, BLUF, COL, Cap, CapL, Cell, Grid, Hbar, NEUF, Node, OKF, ORGF, Outline, Seg, Story, useRow, type SceneDef } from './RgtKit';

const H = (o: number[]) => o.map((i) => HN[i]).join(' ');

/* ================= 1. hybrid fusion ================= */
function HybridPic() {
  const s = useRow();
  const top = (v: number[]) => v.indexOf(Math.max(...v));
  const col = (head: string, show: boolean, f: (i: number) => string, fill?: (i: number) => string) => ({ head, show, cells: HN.map((_, i) => ({ t: f(i), fill: fill?.(i) })) });
  return (
    <group>
      <Grid x={-4.7} top={1.12} lw={0.4} cw={0.6} ch={0.3} size={0.095} rows={HN}
        cols={[
          col('keyword', s(0), (i) => nt(KW[i], 1)),
          col('cosine', s(1), (i) => d2(VEC[i])),
          col('kw 0-1', s(2), (i) => d2(KWN[i])),
          col('cos 0-1', s(3), (i) => d2(VECN[i])),
          col('w .5', s(4), (i) => d3(FUSE_A[i]), (i) => (s(5) && i === top(FUSE_A) ? OKF : NEUF)),
          col('w .7', s(6), (i) => d3(FUSE_B[i]), (i) => (s(6) && i === top(FUSE_B) ? ORGF : NEUF)),
          col('RRF', s(7), (i) => d4(RRF[i]).slice(0, 5), (i) => (s(8) && i === ORD_R[0] ? BLUF : NEUF)),
        ]} />
      {s(5) && <CapL x={-4.7} y={-0.6} color={COL.grn} size={0.1}>{`order at weight .5: ${H(ORD_A)}`}</CapL>}
      {s(6) && <CapL x={-4.7} y={-0.88} color={COL.org} size={0.1}>{`order at weight .7: ${H(ORD_B)}`}</CapL>}
      {s(8) && <CapL x={-4.7} y={-1.16} color={COL.blu} size={0.1}>{`order by rank fusion: ${H(ORD_R)}`}</CapL>}
      {s(8) && <CapL x={-4.7} y={-1.42} color={COL.slate} size={0.095}>same five documents, three different recipes</CapL>}
    </group>
  );
}
function HybridGenPic() {
  const s = useRow(), w = 0.4, x0 = -4.5;
  const flip = SWEEP.findIndex((p) => p.win !== SWEEP[0].win);
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.35} color={COL.slate} size={0.1}>who wins as the keyword weight goes 0 to 1</CapL>}
      {s(1) && SWEEP.map((p, j) => (
        <group key={j}>
          <Cell x={x0 + j * (w + 0.02)} y={0.85} w={w} h={0.4} fill={p.win === 1 ? BLUF : ORGF} text={HN[p.win]} size={0.1} />
          <Cap x={x0 + j * (w + 0.02)} y={0.5} size={0.085}>{`.${j}`.replace('.10', '1')}</Cap>
        </group>
      ))}
      {s(2) && <Seg a={[x0 + (flip - 0.5) * (w + 0.02), 1.15]} b={[x0 + (flip - 0.5) * (w + 0.02), 0.3]} color={COL.red} width={2} dashed z={0.12} />}
      {s(2) && <CapL x={x0 + (flip - 0.5) * (w + 0.02) + 0.08} y={0.25} color={COL.red} size={0.1}>flip</CapL>}
      {s(3) && <CapL x={-4.7} y={-0.25} color={COL.ink} size={0.1}>{`one huge keyword score: D2 scales ${d3(KWN[1])} -> ${d3(KWN_OUT[1])}`}</CapL>}
      {s(4) && <CapL x={-4.7} y={-0.6} color={COL.blu} size={0.1}>rank fusion: places only, nothing moves</CapL>}
      {s(5) && <CapL x={-4.7} y={-1.0} color={COL.slate} size={0.1}>weighted: tune a weight and the scales; rank: one constant</CapL>}
    </group>
  );
}
export const hybridDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Five documents, three ways to merge two lists', name: '1 by hand', title: 'fusing keyword and vector scores', tone: 'amber', note: 'scores are made up; the green, orange and blue cell marks the winner of each recipe', rows: r1h, Pic: HybridPic },
  { k: 'gen', cap: '2 · The general view: the weight decides, ranks do not need one', name: '2 the weight', title: 'weighted against rank fusion', tone: 'violet', note: 'blue = D2 wins, orange = D1 wins, at each keyword weight', rows: r1g, Pic: HybridGenPic },
];

/* ================= 2. contextual retrieval ================= */
function CtxPic() {
  const s = useRow();
  const rows = CHUNKS.map((c, i) => `${i + 1}  ${c.text}`);
  return (
    <group>
      <Grid x={-4.7} top={1.12} lw={3.1} cw={0.75} ch={0.3} size={0.09} rows={rows}
        cols={[
          { head: 'plain', show: s(2), cells: C_PLAIN.sc.map((v, i) => ({ t: v > 0 ? d3(v) : '0', fill: s(4) && i < 3 ? '#fef3c7' : NEUF })) },
          { head: 'with context', show: s(6), cells: C_CTX.sc.map((v, i) => ({ t: d3(v), fill: s(8) && i === C_GOLD ? OKF : NEUF })) },
        ]} />
      {s(4) && <CapL x={-4.7} y={-0.92} color={COL.amb} size={0.1}>chunks 1, 2, 3 tie: nothing says which report each came from</CapL>}
      {s(5) && <CapL x={-4.7} y={-1.17} color={COL.vio} size={0.1}>{`chunk 3 + "${CHUNKS[C_GOLD].ctx}"`}</CapL>}
      {s(8) && <CapL x={-4.7} y={-1.42} color={COL.grn} size={0.1}>the Acme Q2 chunk now ranks first</CapL>}
    </group>
  );
}
function CtxGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Node x={-2.4} y={0.4} w={1.0} h={0.5} label="model call" color={COL.vio} size={0.11} />}
      {s(1) && <Node x={-4.1} y={0.75} w={1.0} h={0.34} label={`chunk ${CH_TOK}`} color={COL.blu} size={0.1} />}
      {s(1) && <Node x={-4.1} y={0.05} w={1.0} h={0.34} label={`document ${DOC_CTX_TOK}`} color={COL.blu} size={0.1} />}
      {s(1) && <Arr a={[-3.6, 0.7]} b={[-2.9, 0.5]} color={COL.blu} />}
      {s(1) && <Arr a={[-3.6, 0.1]} b={[-2.9, 0.3]} color={COL.blu} />}
      {s(1) && <CapL x={-4.7} y={-0.35} color={COL.blu} size={0.1}>{`in: ${f2(CTX_IN / 1e6, 1)} million tokens, once`}</CapL>}
      {s(2) && <Node x={-0.8} y={0.4} w={1.0} h={0.34} label={`context ${CTX_OUT}`} color={COL.grn} size={0.1} />}
      {s(2) && <Arr a={[-1.9, 0.4]} b={[-1.32, 0.4]} color={COL.grn} />}
      {s(2) && <CapL x={-4.7} y={-0.65} color={COL.grn} size={0.1}>{`out: ${f2(CTX_OUT_TOK / 1e6, 1)} million tokens, stored`}</CapL>}
      {s(3) && <CapL x={-4.7} y={-0.95} color={COL.ink} size={0.1}>{`stored text grows ${f2(CTX_STORE, 2)} times`}</CapL>}
      {s(4) && <CapL x={-4.7} y={-1.25} color={COL.org} size={0.1}>a changed document repeats its calls</CapL>}
      {s(5) && <CapL x={-4.7} y={-1.45} color={COL.slate} size={0.1}>{`${ci(CTX_CALLS)} calls now, nothing extra per question`}</CapL>}
    </group>
  );
}
export const ctxDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Six chunks, one question, with and without context', name: '1 by hand', title: 'a match score, before and after', tone: 'amber', note: 'made-up report chunks; score = sum of idf over the question words the chunk holds', rows: r2h, Pic: CtxPic },
  { k: 'gen', cap: '2 · The general view: the cost moves to index time', name: '2 the price', title: 'one call per chunk, once', tone: 'violet', note: 'sizes are assumed; the arrows are tokens read by the model', rows: r2g, Pic: CtxGenPic },
];

/* ================= 3. graph build ================= */
export const GP: Record<string, [number, number]> = { Mira: [-4.1, -0.6], Lumo: [-2.85, -0.6], Quill: [-1.6, -0.6], Norland: [-0.35, -0.6] };
const GE: [string, string, string][] = [['Mira', 'Lumo', 'founded'], ['Lumo', 'Quill', 'based in'], ['Quill', 'Norland', 'in']];
const docLines = (s: (i: number) => boolean, hl: number[] = []) => TINY_DOCS.map((d, i) => s(i) && <CapL key={d} x={-4.7} y={1.2 - i * 0.33} color={hl.includes(i) ? COL.org : COL.ink} size={0.11}>{`doc ${i + 1}:  ${d}`}</CapL>);
function GraphNodes({ show }: { show: (n: string) => boolean }) {
  return <>{TINY_NODES.map((n) => show(n) && <Node key={n} x={GP[n][0]} y={GP[n][1]} w={0.95} h={0.4} label={n} color={COL.blu} size={0.11} />)}</>;
}
function BuildPic() {
  const s = useRow();
  const upto = (k: number) => (n: string) => (k >= 1 && (n === 'Mira' || n === 'Lumo')) || (k >= 2 && (n === 'Quill' || n === 'Norland'));
  const k = s(5) ? 2 : s(4) ? 1 : 0;
  return (
    <group>
      {docLines(s)}
      {s(3) && <CapL x={-4.7} y={0.2} color={COL.vio} size={0.1}>a model reads each document once and writes its links</CapL>}
      <GraphNodes show={upto(k)} />
      {GE.map(([a, b, l], i) => (k === 2 || (k === 1 && i === 0)) && (
        <group key={l}>
          <Arr a={[GP[a][0] + 0.5, GP[a][1]]} b={[GP[b][0] - 0.5, GP[b][1]]} color={COL.org} />
          <Cap x={(GP[a][0] + GP[b][0]) / 2} y={GP[a][1] + 0.2} color={COL.org} size={0.095}>{l}</Cap>
          {s(7) && <Cap x={(GP[a][0] + GP[b][0]) / 2} y={GP[a][1] - 0.24} color={COL.slate} size={0.09}>{`doc ${i + 1}`}</Cap>}
        </group>
      ))}
      {s(6) && <CapL x={-4.7} y={-1.25} color={COL.slate} size={0.1}>4 nodes, 3 links</CapL>}
    </group>
  );
}
function BuildGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <CapL x={-4.7} y={1.35} color={COL.slate} size={0.1}>{`chance a whole path of links survives (miss rate ${nt(MISS, 1)}, assumed)`}</CapL>}
      {s(1) && [0, 1].map((i) => <Hbar key={i} x0={-3.7} y={1.1 - i * 0.4} len={SURV[i] * 3} h={0.28} color={COL.blu} text={d3(SURV[i])} label={`${i + 1} link${i ? 's' : ''}`} lx={-3.8} />)}
      {s(2) && <Hbar x0={-3.7} y={0.3} len={SURV[2] * 3} h={0.28} color={COL.org} text={d3(SURV[2])} label="3 links" lx={-3.8} />}
      {s(3) && <CapL x={-4.7} y={-0.4} color={COL.vio} size={0.1}>{`build: ${ci(EXTRACT_CALLS)} reading calls for ${ci(NDOCS)} documents`}</CapL>}
      {s(4) && <CapL x={-4.7} y={-0.8} color={COL.slate} size={0.1}>a changed document is read again</CapL>}
      {s(5) && <CapL x={-4.7} y={-1.2} color={COL.red} size={0.1}>a wrong link is trusted: worse than none</CapL>}
    </group>
  );
}
export const buildDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Three documents become four nodes and three links', name: '1 by hand', title: 'building the graph', tone: 'amber', note: 'made-up documents; the links are what a reading model is assumed to return', rows: r3h, Pic: BuildPic },
  { k: 'gen', cap: '2 · The general view: a path is only as good as its links', name: '2 the risk', title: 'what building costs and risks', tone: 'violet', note: 'blue and orange bars: chance every link on the path was read', rows: r3g, Pic: BuildGenPic },
];

/* ================= 4. graph walk ================= */
function WalkPic() {
  const s = useRow();
  return (
    <group>
      {docLines((i) => s(0) && i >= 0)}
      {s(3) && TSC.map((v, i) => <CapL key={i} x={-1.9} y={1.2 - i * 0.33} color={i === 2 ? COL.red : COL.grn} size={0.1}>{`score ${i === 2 ? '0' : d3(v)}`}</CapL>)}
      {s(4) && <CapL x={-4.7} y={0.2} color={COL.red} size={0.1}>plain top 2: docs 2, 1. Doc 3 (the country) is never read.</CapL>}
      <GraphNodes show={() => true} />
      {s(5) && <Outline x={GP.Lumo[0] - 0.52} y={GP.Lumo[1] - 0.25} w={1.04} h={0.5} color={COL.org} width={3} z={0.14} />}
      {GE.map(([a, b], i) => (i === 0 ? s(6) : i === 1 ? s(6) : s(7)) && (
        <Arr key={a} a={[GP[a][0] + 0.5, GP[a][1]]} b={[GP[b][0] - 0.5, GP[b][1]]} color={i === 2 ? COL.grn : COL.org} width={3} />
      ))}
      {s(6) && <Cap x={-3.5} y={-1.0} color={COL.org} size={0.1}>hop 1</Cap>}
      {s(7) && <Cap x={-1.0} y={-1.0} color={COL.grn} size={0.1}>hop 2</Cap>}
      {s(8) && <Cap x={-1.5} y={-1.45} color={COL.grn} size={0.11}>answer: Norland</Cap>}
    </group>
  );
}
function WalkGenPic() {
  const s = useRow(), k = 0.28;
  const g = (y0: number, kind: 'S1' | 'M3', head: string, show: boolean) => show && (
    <group>
      <CapL x={-4.7} y={y0 + 0.28} color={COL.slate} size={0.1}>{head}</CapL>
      {([['plain', KPL], ['graph 2', RES.graph2[kind].docs], ['graph 3', RES.graph3[kind].docs], ['loop', RES.loop[kind].docs]] as [string, number][]).map(([n, v], i) => (
        <Hbar key={n} x0={-3.7} y={y0 - i * 0.27} len={v * k} h={0.2} color={[COL.slate, COL.org, COL.vio, COL.teal][i]} text={f2(v, 2)} label={n} lx={-3.8} />
      ))}
    </group>
  );
  return (
    <group>
      {g(1.15, 'S1', 'documents read: question needing 1 document', s(1))}
      {g(-0.35, 'M3', 'documents read: question needing 3 documents', s(4))}
      {s(5) && <CapL x={-4.7} y={-1.6} color={COL.red} size={0.1}>2 hops cannot reach a fact 3 links away</CapL>}
    </group>
  );
}
export const walkDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The same question: top-2 by words, then a 2-hop walk', name: '1 by hand', title: 'a question the top-k misses', tone: 'amber', note: 'score = sum of idf of the question words in each document', rows: r4h, Pic: WalkPic },
  { k: 'gen', cap: '2 · The general view: documents read per question', name: '2 documents read', title: 'what each hop reads', tone: 'violet', note: 'seeded toy worlds, mean of 300 questions per bar (see step 10)', rows: r4g, Pic: WalkGenPic },
];

export const HybridMovie = () => <Story defs={hybridDefs} />;
export const CtxMovie = () => <Story defs={ctxDefs} />;
export const BuildMovie = () => <Story defs={buildDefs} />;
export const WalkMovie = () => <Story defs={walkDefs} />;
void BADF; void BLUF; void Seg; void Cap; void d4; void NEUF; void Cell;
