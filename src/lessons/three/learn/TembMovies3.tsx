/**
 * Training embedding models, part 3: evaluation metrics, domain fine-tuning, storage and quantisation.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: tembStoryData.ts.
 */
import { Axes, Cap, COL, Col, Label, Node, R, Story, useRow, type Bx, type SceneDef } from './TembKit';
import {
  ARMS, C, D, DOMAIN, DOM_CLASSES, DOM_Q_TOKENS, DOM_TOKENS, E_DCG, E_DISC, E_FIRST, E_GAIN, E_IDCG, E_MRR, E_NDCG, E_PREC, E_RECALL, E_REL, E_TOTAL, GEN_T, L, QUANT, SEEDS, ST, ST_FORMS, ST_SMALL, T,
  f2, f3, f4, nt, pc,
} from './tembStoryData';

/* ================= 9. evaluation ================= */
const relRanks = E_REL.map((r, i) => (r ? i + 1 : 0)).filter((x) => x > 0);
const rowsEval = [
  `one query, 10 ranked documents; relevant at ranks ${relRanks.join(', ')} (made up)`,
  `recall@1 = ${sumTo(1)}/${E_TOTAL}, @3 = ${sumTo(3)}/${E_TOTAL}, @5 = ${sumTo(5)}/${E_TOTAL}, @10 = ${sumTo(10)}/${E_TOTAL}`,
  `precision@5 = ${sumTo(5)}/5 = ${nt(E_PREC(5))}`,
  `MRR: first relevant at rank ${E_FIRST}, so 1/${E_FIRST} = ${nt(E_MRR)}`,
  `gain at rank r is 1 ÷ log2(r + 1): ${relRanks.map((r) => `${r}: ${f4(E_DISC(r))}`).join(', ')}`,
  `DCG = ${E_GAIN.filter((g) => g > 0).map((g) => f4(g)).join(' + ')} = ${f4(E_DCG)}`,
  `ideal order puts them at ranks 1, 2, 3: IDCG = ${f4(E_IDCG)}`,
  `nDCG = ${f4(E_DCG)} ÷ ${f4(E_IDCG)} = ${f3(E_NDCG)}`,
];
function sumTo(k: number) { return E_REL.slice(0, k).reduce((a, b) => a + b, 0); }
function EvalPic() {
  const { on } = useRow();
  return (
    <group>
      {E_REL.map((r, i) => (
        <group key={i}>
          <Node x={-4.9 + i * 0.42} y={1.2} w={0.36} h={0.36} label={String(i + 1)} color={r && on(0) ? COL.grn : '#cbd5e1'} fill={r && on(0) ? '#dcfce7' : '#f8fafc'} size={0.11} lcolor={COL.ink} />
          {on(4) && r === 1 && <Label position={[-4.9 + i * 0.42, 0.86, 0.1]} size={0.07} color={COL.grn}>{f2(E_DISC(i + 1), 2)}</Label>}
        </group>
      ))}
      {on(1) && [1, 3, 5, 10].map((k, i) => <Col key={k} x={-4.8 + i * 0.7} y0={-1.3} w={0.45} h={E_RECALL(k) * 1.3} color={COL.blu} text={f2(E_RECALL(k), 2)} name={`@${k}`} size={0.09} />)}
      {on(3) && <Col x={-1.8} y0={-1.3} w={0.45} h={E_MRR * 1.3} color={COL.amb} text={f2(E_MRR, 2)} name="MRR" size={0.09} />}
      {on(7) && <Col x={-1.1} y0={-1.3} w={0.45} h={E_NDCG * 1.3} color={COL.vio} text={f2(E_NDCG, 2)} name="nDCG" size={0.09} />}
      {on(1) && <Cap x={-3.2} y={0.45} size={0.095} color={COL.slate}>recall@k: how many of the 3 are in the top k</Cap>}
    </group>
  );
}
const rowsEvalGen = [
  'recall@k: share of relevant documents inside the top k',
  'MRR: 1 ÷ rank of the first hit; for one-right-answer questions',
  'nDCG: rewards relevant documents early; 1.0 is a perfect order',
  `seeded, in-batch: recall@1 ${pc(ARMS.random.r1.m, 1)}, recall@5 ${pc(ARMS.random.r5.m, 1)}, MRR ${f3(ARMS.random.mrr.m)}`,
  'use held-out queries the model never trained on',
  'recall@k only counts a hit; MRR and nDCG also see where it landed',
];
function EvalGenPic() {
  const { on } = useRow();
  const bars = [{ n: 'recall@1', v: ARMS.random.r1.m, c: COL.blu }, { n: 'recall@5', v: ARMS.random.r5.m, c: COL.teal }, { n: 'MRR', v: ARMS.random.mrr.m, c: COL.amb }];
  return (
    <group>
      <Cap x={-3.0} y={1.7} size={0.1} color={COL.slate}>the seeded encoder, three metrics</Cap>
      {bars.map((b, i) => (on(3) ? <Col key={b.n} x={-4.3 + i * 1.3} y0={-1.3} w={0.7} h={b.v * 2.7} color={b.c} text={f3(b.v)} name={b.n} size={0.1} /> : null))}
    </group>
  );
}
export const evalDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One ranked list, five metrics', name: '1 one query', title: 'recall, MRR, nDCG by hand', tone: 'amber', rows: rowsEval, Pic: EvalPic },
  { k: 'gen', cap: '2 · The general view: which metric for which job', name: '2 which metric', title: 'what each one sees', tone: 'violet', rows: rowsEvalGen, Pic: EvalGenPic },
];

/* ================= 10. domain fine-tuning ================= */
const DB = DOMAIN.before, DF = DOMAIN.ftDomain, DM = DOMAIN.ftMixed;
const rowsDom = [
  `general model: trained on topics 0 to ${GEN_T - 1} only, ${C - DOM_CLASSES} of ${C} classes`,
  `domain = topics ${GEN_T} and ${T - 1}: ${DOM_CLASSES} classes, ${DOM_TOKENS} tokens it never saw`,
  `one domain query: ${DOM_Q_TOKENS} of ${L} tokens are unseen domain tokens`,
  `its vector is mostly the average of the ${L - DOM_Q_TOKENS} shared noise tokens`,
  `before: domain recall@1 ${pc(DB.dom.m, 1)} (chance ${pc(1 / C, 1)})`,
  `100 steps on domain pairs, lr 0.01: ${pc(DF.dom.m, 1)}`,
  `general queries: ${pc(DB.gen.m, 1)} before, ${pc(DF.gen.m, 1)} after (spread about ±${pc(DF.gen.sd)})`,
  `general batches every 2nd step: domain ${pc(DM.dom.m, 1)}, general ${pc(DM.gen.m, 1)}`,
];
const DBX: Bx = { x0: -4.7, y0: -1.2, w: 4.0, h: 2.4, xr: [0, 6], yr: [0, 0.8] };
function DomPic() {
  const { on } = useRow();
  const bars = [
    { v: DB.dom.m, c: '#94a3b8', at: 4, g: 0 }, { v: DF.dom.m, c: COL.grn, at: 5, g: 0 }, { v: DM.dom.m, c: COL.teal, at: 7, g: 0 },
    { v: DB.gen.m, c: '#94a3b8', at: 6, g: 1 }, { v: DF.gen.m, c: COL.grn, at: 6, g: 1 }, { v: DM.gen.m, c: COL.teal, at: 7, g: 1 },
  ];
  return (
    <group>
      <Axes b={DBX} title="recall@1 before and after fine-tuning" xt={[]} yt={[0, 0.2, 0.4, 0.6, 0.8]} ts={0.085}>
        {bars.map((b, i) => { const x = DBX.x0 + ((b.g * 3.2 + (i % 3) + 0.3) / 6.4) * DBX.w * 1.0; return on(b.at) ? <group key={i}><R x={x} y={DBX.y0} w={0.4} h={(b.v / 0.8) * DBX.h} color={b.c} opacity={0.85} z={0.06} /><Label position={[x + 0.2, DBX.y0 + (b.v / 0.8) * DBX.h + 0.12, 0.1]} size={0.085} color={COL.ink}>{f2(b.v * 100, 0)}</Label></group> : null; })}
      </Axes>
      <Label position={[-3.9, -1.45, 0.1]} size={0.095} color={COL.slate}>domain queries</Label>
      <Label position={[-1.5, -1.45, 0.1]} size={0.095} color={COL.slate}>general queries</Label>
      <R x={-4.7} y={-1.8} w={0.16} h={0.1} color="#94a3b8" z={0.05} /><Label position={[-4.45, -1.75, 0.1]} size={0.085} color={COL.ink} anchorX="left">before</Label>
      <R x={-3.6} y={-1.8} w={0.16} h={0.1} color={COL.grn} z={0.05} /><Label position={[-3.35, -1.75, 0.1]} size={0.085} color={COL.ink} anchorX="left">domain only</Label>
      <R x={-2.1} y={-1.8} w={0.16} h={0.1} color={COL.teal} z={0.05} /><Label position={[-1.85, -1.75, 0.1]} size={0.085} color={COL.ink} anchorX="left">mixed batches</Label>
    </group>
  );
}
const rowsDomGen = [
  `${SEEDS} worlds: domain recall@1 ${pc(DB.dom.m, 1)} to ${pc(DF.dom.m, 1)}, about ${f2(DF.dom.m / DB.dom.m, 1)} times higher`,
  'big gain: the base had no signal on the domain words',
  'real base models know more: expect smaller gains (untested)',
  'general recall moved about a point: no forgetting seen here',
  'mixing in general batches: less domain gain',
  'any change to the encoder means re-embedding every stored document',
  'the fine-tuning page: pairs, losses, forgetting, re-indexing',
];
function DomGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.7} size={0.1} color={COL.slate}>domain recall@1, ten worlds</Cap>
      {[{ n: 'before', v: DB.dom.m, c: '#94a3b8' }, { n: 'domain only', v: DF.dom.m, c: COL.grn }, { n: 'mixed', v: DM.dom.m, c: COL.teal }].map((b, i) => (on(i === 0 ? 0 : i === 1 ? 0 : 4) ? <Col key={b.n} x={-4.3 + i * 1.3} y0={-1.2} w={0.7} h={b.v * 4} color={b.c} text={`${f2(b.v * 100, 1)}%`} name={b.n} size={0.1} /> : null))}
      {on(5) && <Cap x={-3.0} y={-1.8} size={0.1} color={COL.org}>new weights: re-embed every stored document</Cap>}
    </group>
  );
}
export const domDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One domain query, before and after', name: '1 one domain', title: 'adapting to new words', tone: 'amber', rows: rowsDom, Pic: DomPic },
  { k: 'gen', cap: '2 · The general view: the gain and its cost', name: '2 gain and cost', title: 'what fine-tuning buys', tone: 'violet', rows: rowsDomGen, Pic: DomGenPic },
];

/* ================= 11. storage ================= */
const F32 = ST_FORMS[0], F16 = ST_FORMS[1], I8 = ST_FORMS[2], BN = ST_FORMS[3], M8 = ST_FORMS[4], MBN = ST_FORMS[5];
const rowsSt = [
  `${nt(ST.n / 1e6, 0)} million documents, ${ST.d} numbers each (assumed)`,
  `float32: ${ST.d} × 4 = ${nt(F32.bytes, 0)} B each; × ${nt(ST.n / 1e6, 0)}e6 = ${f2(F32.gb, 1)} GB`,
  `float16: ${nt(F16.bytes, 0)} B each = ${f2(F16.gb, 1)} GB`,
  `int8: ${nt(I8.bytes, 0)} B each = ${f2(I8.gb, 1)} GB`,
  `binary: ${ST.d} bits = ${nt(BN.bytes, 0)} B each = ${f2(BN.gb, 1)} GB`,
  `256 numbers in int8: ${nt(M8.bytes, 0)} B = ${f2(M8.gb, 1)} GB; as bits: ${nt(MBN.bytes, 0)} B = ${f2(MBN.gb, 1)} GB`,
  'vectors only: ids, the index graph and the text itself come on top',
];
function StPic() {
  const { on } = useRow();
  const forms = [F32, F16, I8, BN, M8, MBN];
  return (
    <group>
      <Cap x={-3.0} y={1.7} size={0.1} color={COL.slate}>GB for 100 million vectors</Cap>
      {forms.map((f, i) => (on(i + 1) ? <Col key={f.name} x={-4.6 + i * 0.8} y0={-1.0} w={0.55} h={Math.max((f.gb / F32.gb) * 2.5, 0.015)} color={[COL.red, COL.org, COL.amb, COL.grn, COL.teal, COL.blu][i]} text={f2(f.gb, 1)} name="" size={0.085} /> : null))}
      {forms.map((f, i) => (on(i + 1) ? <Label key={f.name} position={[-4.6 + i * 0.8, -1.2, 0.1]} size={0.07} color={COL.slate}>{['fp32', 'fp16', 'int8', 'bits', '256 i8', '256 b'][i]}</Label> : null))}
    </group>
  );
}
const rowsStGen = [
  `smaller than float32: float16 ${nt(F16.ratio, 0)}×, int8 ${nt(I8.ratio, 0)}×, bits ${nt(BN.ratio, 0)}×`,
  `toy, ${SEEDS} worlds, ${D} numbers, recall@1: float ${pc(QUANT.fp.m, 1)}`,
  `int8 (scaled to ±127, cosine): ${pc(QUANT.int8.m, 1)}`,
  `binary (sign of each number): ${pc(QUANT.bin.m, 1)}`,
  '16 bits is very coarse; real 1,024-bit codes keep more',
  `${nt(ST_SMALL.n / 1e6, 0)} million × ${ST_SMALL.d} float32 is only ${f2(ST_SMALL.bytes / 1e9, 2)} GB: rarely worth shrinking`,
  'practice (assumed): search small codes, re-rank with full vectors',
];
function StGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.7} size={0.1} color={COL.slate}>recall@1 of the toy encoder (16 numbers)</Cap>
      {[{ n: 'float', v: QUANT.fp.m, c: COL.blu }, { n: 'int8', v: QUANT.int8.m, c: COL.grn }, { n: 'binary', v: QUANT.bin.m, c: COL.amb }].map((b, i) => (on(1 + i) ? <Col key={b.n} x={-4.3 + i * 1.3} y0={-1.3} w={0.7} h={b.v * 3.4} color={b.c} text={`${f2(b.v * 100, 1)}%`} name={b.n} size={0.1} /> : null))}
    </group>
  );
}
export const stDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · 100 million vectors, byte by byte', name: '1 the bill', title: 'storage arithmetic', tone: 'amber', rows: rowsSt, Pic: StPic },
  { k: 'gen', cap: '2 · The general view: what quantising costs', name: '2 quantising', title: 'smaller codes, lower recall', tone: 'violet', rows: rowsStGen, Pic: StGenPic },
];

export const EvalMovie = () => <Story defs={evalDefs} />;
export const DomMovie = () => <Story defs={domDefs} />;
export const StMovie = () => <Story defs={stDefs} />;
void f4; void Col;
