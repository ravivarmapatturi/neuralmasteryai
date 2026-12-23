/**
 * Ranking-fundamentals story movies, part 2: reciprocal rank and MRR, average precision and MAP, DCG and NDCG, pointwise, pairwise and listwise losses.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: rankfStoryData.ts.
 */
import {
  AP, AP_RANKS, AP_SEEN, AP_SUM, AP_TERMS, BIN, DCG, DCG_LIN, DCG_T, HITS, FIRST, GAINS, IDCG, IDEAL_LAB, IDEAL_T, LAB, LIST_CE, MAP, MAP_Q, MRR, N, NDCG, PAIRS_ALL, PAIR,
  PAIR_DIFF, PAIR_LOSS, PW_MSE, PW_SQ, RANKED, RR, RR_QUERIES, SCORED, SM, S_MODEL, TOTAL_REL, Y_MODEL, disc, nz, softplus, PY,
} from './rankfStoryData';
import { Arr, Axes, COL, CX, Label, Mv, Outline, Poly, StepCard, Strip, VB, labEdge, labFill, sp, upto, useSceneTime, type Bx } from './RankfKit';

const T8 = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7];
const fin8 = RANKED.map((d) => d.id);
const binFill = (i: number) => (BIN[i] ? '#bbf7d0' : '#f1f5f9'), binEdge = (i: number) => (BIN[i] ? '#16a34a' : '#94a3b8');

/* ================= 5. MRR ================= */
type M5 = 'hand' | 'queries';
function M5Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <Label position={[-4.75, 1.25, 0.1]} size={0.13} color={COL.slate} anchorX="left">scan from the top; stop at the first green box</Label>
      <Strip y={0.5} items={fin8} mark={(i) => String(i + 1)} show={(i) => i < 2 || up >= 3} fills={(i) => (up >= 3 ? binFill(i) : '#ffffff')} edges={(i) => (up >= 3 ? binEdge(i) : '#64748b')} />
      {up >= 3 && <Arr a={[-4.75 + 1.5 * 0.66 + 0.1, -0.35]} b={[-4.75 + 1.5 * 0.66 + 0.1, 0.18]} color={COL.org} width={3} />}
      {up >= 3 && <Label position={[-3.0, -0.6, 0.1]} size={0.14} color={COL.org}>first relevant: rank 2</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="reciprocal rank, one query" times={T8} rows={[
        'rank 1: d5, label 0, not relevant', 'rank 2: d3, label 3, relevant', <>{`first hit at rank ${FIRST}`}</>, <>{`RR = 1 / ${FIRST} = `}{sp(COL.org, nz(RR))}</>,
        'first hit at rank 1: RR = 1', 'first hit at rank 10: RR = 0.1', 'no hit at all: RR = 0', 'everything after the first hit is ignored']} />
    </group>
  );
}
const MB: Bx = { x0: -4.3, y0: -1.1, w: 4.8, h: 2.2, xr: [0, 4], yr: [0, 1.3] };
const mbx = (v: number) => MB.x0 + (v / 4) * MB.w;
function M5Queries() {
  const t = useSceneTime(), up = upto(t, [0.4, 1.4, 2.4, 3.4, 4.4, 5.4]);
  return (
    <group>
      <Axes b={MB} title="reciprocal rank of three queries" yt={[0, 0.5, 1]} grid ts={0.1}>
        {RR_QUERIES.map((o, i) => up > i && <VB key={i} x={mbx(i + 0.8)} y0={MB.y0} w={0.7} h={(o.rr / 1.3) * MB.h} color={['#fdba74', '#93c5fd', '#a5b4fc'][i]} text={nz(o.rr, 3)} label={`first hit ${o.first}`} />)}
        {up >= 4 && <Poly b={MB} xy={[[0, MRR], [4, MRR]]} color={COL.red} width={2.5} />}
      </Axes>
      {up >= 4 && <Label position={[mbx(3.65), (MB.y0 + (MRR / 1.3) * MB.h) + 0.14, 0.2]} size={0.12} color={COL.red}>mean</Label>}
      <Label position={[-4.3, -1.55, 0.1]} size={0.12} color={COL.slate} anchorX="left">queries 2 and 3 are made up</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="MRR over three queries" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4]} rows={[
        `q1: RR = ${nz(RR_QUERIES[0].rr)}`, `q2: RR = ${nz(RR_QUERIES[1].rr)}`, `q3: RR = 1/3 = ${nz(RR_QUERIES[2].rr, 3)}`,
        `sum = ${nz(RR_QUERIES.reduce((a, o) => a + o.rr, 0), 3)}`, <>{'MRR = sum / 3 = '}{sp(COL.red, nz(MRR, 3))}</>, 'good when users want one answer']} />
    </group>
  );
}
export function MrrMovie() {
  return <Mv<M5> keys={['hand', 'queries']} dur={{ hand: 8.2, queries: 7.0 }}
    cap={{ hand: '1 · Reciprocal rank of one query', queries: '2 · Average it over queries: MRR' }} names={{ hand: '1 one query', queries: '2 three queries' }}
    render={(k) => (k === 'hand' ? <M5Hand /> : <M5Queries />)} />;
}

/* ================= 6. AP and MAP ================= */
type A6 = 'hand' | 'map';
function A6Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  const hit = (i: number) => BIN[i] === 1 && AP_RANKS.indexOf(i + 1) < Math.max(0, up - 1);
  return (
    <group>
      <Label position={[-4.75, 1.25, 0.1]} size={0.13} color={COL.slate} anchorX="left">under each hit: precision at that rank (hits so far / rank)</Label>
      <Strip y={0.5} items={fin8} mark={(i) => String(i + 1)} fills={binFill} edges={binEdge}
        sub={(i) => (hit(i) ? `${HITS[i]}/${i + 1}` : undefined)} subColor={COL.grn} />
      {AP_RANKS.map((r, j) => (j < up - 1 ? <Label key={r} position={[-4.75 + (r - 0.5) * 0.66, -0.35, 0.1]} size={0.12} color={COL.blu}>{nz(AP_TERMS[j], 3)}</Label> : null))}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="average precision (AP)" times={T8} rows={[
        <>{`hits at ranks ${AP_RANKS.join(', ')}`}</>, `P@2 = 1/2 = ${nz(AP_TERMS[0])}`, `P@4 = 2/4 = ${nz(AP_TERMS[1])}`, `P@5 = 3/5 = ${nz(AP_TERMS[2])}`,
        `P@7 = 4/7 = ${nz(AP_TERMS[3], 3)}`, `sum = ${nz(AP_SUM, 3)}`, <>{`AP = sum / R = ${nz(AP_SUM, 3)} / ${TOTAL_REL} = `}{sp(COL.blu, nz(AP, 3))}</>, `÷ 4 would give ${nz(AP_SEEN, 3)}, hiding d9`]} />
    </group>
  );
}
const AB2: Bx = { x0: -4.3, y0: -1.1, w: 4.8, h: 2.2, xr: [0, 4], yr: [0, 1.3] };
function A6Map() {
  const t = useSceneTime(), up = upto(t, [0.4, 1.4, 2.4, 3.4, 4.4, 5.4]);
  return (
    <group>
      <Axes b={AB2} title="AP of three queries, then their mean" yt={[0, 0.5, 1]} ts={0.1}>
        {MAP_Q.map((v, i) => up > i && <VB key={i} x={AB2.x0 + ((i + 0.8) / 4) * AB2.w} y0={AB2.y0} w={0.7} h={(v / 1.3) * AB2.h} color={['#93c5fd', '#a5b4fc', '#c4b5fd'][i]} text={nz(v, 3)} label={`query ${i + 1}`} />)}
        {up >= 4 && <Poly b={AB2} xy={[[0, MAP], [4, MAP]]} color={COL.red} width={2.5} />}
      </Axes>
      <Label position={[-4.3, -1.55, 0.1]} size={0.12} color={COL.slate} anchorX="left">queries 2 and 3 are made up (all hits at 1, 2, 3 and at 3, 5)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="MAP: mean of the APs" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4]} rows={[
        `q1 AP = ${nz(MAP_Q[0], 3)}`, `q2 AP = ${nz(MAP_Q[1], 3)}`, `q3 AP = ${nz(MAP_Q[2], 3)}`, `sum = ${nz(MAP_Q.reduce((a, b) => a + b, 0), 3)}`,
        <>{'MAP = sum / 3 = '}{sp(COL.red, nz(MAP, 3))}</>, 'rewards hits early AND finding all of them']} />
    </group>
  );
}
export function ApMovie() {
  return <Mv<A6> keys={['hand', 'map']} dur={{ hand: 8.2, map: 7.0 }}
    cap={{ hand: '1 · Average precision of one list', map: '2 · Average over queries: MAP' }} names={{ hand: '1 one list', map: '2 MAP' }}
    render={(k) => (k === 'hand' ? <A6Hand /> : <A6Map />)} />;
}

/* ================= 7. DCG and NDCG ================= */
type D7 = 'hand' | 'bars';
function D7Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <Label position={[-4.75, 1.75, 0.1]} size={0.12} color={COL.slate} anchorX="left">top: label; middle: gain 2^label − 1; bottom: gain / log2(rank + 1)</Label>
      <Strip y={0.85} items={fin8} mark={(i) => String(i + 1)} sub={(i) => String(LAB[i])} fills={(i) => labFill(LAB[i])} edges={(i) => labEdge(LAB[i])} />
      {up >= 2 && GAINS.map((g, i) => <Label key={`g${i}`} position={[-4.75 + (i + 0.5) * 0.66, -0.05, 0.1]} size={0.14} color={COL.ink}>{String(g)}</Label>)}
      {up >= 3 && DCG_T.map((v, i) => (v > 0 && (i === 1 ? up >= 3 : i === 3 ? up >= 4 : up >= 5) ? <Label key={`d${i}`} position={[-4.75 + (i + 0.5) * 0.66, -0.75, 0.1]} size={0.12} color={COL.blu}>{nz(v, 2)}</Label> : null))}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="DCG, then NDCG" times={T8} rows={[
        `labels ${LAB.join(' ')}`, `gain 2^l − 1: ${GAINS.join(' ')}`, <>{`rank 2: 7 / log2 3 = 7 / ${nz(disc(2), 3)} = `}{sp(COL.blu, nz(DCG_T[1], 3))}</>,
        `rank 4: 3 / log2 5 = ${nz(DCG_T[3], 3)}`, `ranks 5, 7: ${nz(DCG_T[4], 3)} + ${nz(DCG_T[6], 3)}`, <>{'DCG = '}{sp(COL.blu, nz(DCG, 3))}</>,
        `best order ${IDEAL_LAB.slice(0, 5).join(' ')}: IDCG = ${nz(IDCG, 3)}`, <>{`NDCG = ${nz(DCG, 3)} / ${nz(IDCG, 3)} = `}{sp(COL.grn, nz(NDCG, 3))}</>]} />
    </group>
  );
}
const DB: Bx = { x0: -4.5, y0: -1.15, w: 5.4, h: 2.3, xr: [0, 8], yr: [0, 7.4] };
function D7Bars() {
  const t = useSceneTime(), n = Math.min(N, Math.floor(Math.max(0, t - 0.3) / 0.45) + 1);
  const xs = (i: number) => DB.x0 + ((i + 0.5) / 8) * DB.w, hh = (v: number) => (v / 7.4) * DB.h;
  return (
    <group>
      <Axes b={DB} title="gain at each rank after the discount" yt={[0, 2, 4, 6]} ts={0.1}>
        {IDEAL_T.map((v, i) => <VB key={`i${i}`} x={xs(i) - 0.12} y0={DB.y0} w={0.2} h={hh(v)} color="#e2e8f0" z={0.04} />)}
        {DCG_T.slice(0, n).map((v, i) => <VB key={`a${i}`} x={xs(i) + 0.12} y0={DB.y0} w={0.2} h={hh(v)} color={COL.blu} text={v > 0 ? nz(v, 1) : undefined} label={String(i + 1)} z={0.06} />)}
      </Axes>
      <Label position={[-1.3, 0.6, 0.2]} size={0.12} color={COL.blu}>blue: this list</Label>
      <Label position={[-1.3, 0.38, 0.2]} size={0.12} color={COL.slate}>grey: the best possible order</Label>
      <StepCard position={[CX, 0.1, 0]} tone="green" title="why log2 and 2^l" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4]} rows={[
        'gain: a 3 is worth 7, a 2 is worth 3', `with plain labels DCG would be ${nz(DCG_LIN, 3)}`, `discount: rank 8 counts ${nz(1 / disc(8), 2)} of rank 1`,
        'NDCG = 1 only if the order is ideal', 'divide by IDCG to compare queries', `IDCG uses all ${TOTAL_REL} judged docs, incl. d9`]} />
    </group>
  );
}
export function NdcgMovie() {
  return <Mv<D7> keys={['hand', 'bars']} dur={{ hand: 8.4, bars: 7.0 }}
    cap={{ hand: '1 · DCG and NDCG of the list, by hand', bars: '2 · Where the gain comes from' }} names={{ hand: '1 by hand', bars: '2 bars' }}
    render={(k) => (k === 'hand' ? <D7Hand /> : <D7Bars />)} />;
}

/* ================= 8. three loss families ================= */
type L8 = 'point' | 'pair' | 'list';
const ids8 = SCORED.map((d) => d.id);
function L8Strip({ show = 8, ring }: { show?: number; ring?: number[] }) {
  return (
    <group>
      <Label position={[-4.75, 1.45, 0.1]} size={0.12} color={COL.slate} anchorX="left">model order; above: label y; below: model score s</Label>
      <Strip y={0.7} items={ids8} show={(i) => i < show} mark={(i) => `y=${Y_MODEL[i]}`} sub={(i) => nz(S_MODEL[i], 1)} subColor={COL.blu} fills={(i) => labFill(Y_MODEL[i])} edges={(i) => labEdge(Y_MODEL[i])} />
      {ring?.map((i) => <Outline key={i} x={-4.75 + i * 0.66 + 0.02} y={0.4} w={0.62} h={0.6} color={COL.org} width={3.2} z={0.2} />)}
    </group>
  );
}
function L8Point() {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <L8Strip />
      {PW_SQ.map((v, i) => up >= 2 + Math.min(i, 3) && i < 5 ? <Label key={i} position={[-4.75 + (i + 0.5) * 0.66, -0.55, 0.1]} size={0.11} color={COL.red}>{nz(v, 2)}</Label> : null)}
      <Label position={[-4.75, -0.95, 0.1]} size={0.12} color={COL.slate} anchorX="left">red: squared error of each score against its label (first five)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="pointwise: regress the label" times={T8} rows={[
        'treat each doc alone', `(2.4 − 3)² = ${nz(PW_SQ[0], 2)}`, `(2.1 − 0)² = ${nz(PW_SQ[1], 2)}`, `(1.5 − 0)² = ${nz(PW_SQ[2], 2)}`,
        `sum of the 8 squares = ${nz(PW_SQ.reduce((a, b) => a + b, 0), 2)}`, <>{'MSE = sum / 8 = '}{sp(COL.red, nz(PW_MSE, 3))}</>, 'it wants score = label,', 'but only the order matters']} />
    </group>
  );
}
function L8Pair() {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <L8Strip ring={up >= 1 ? [PAIR.hi, PAIR.lo] : []} />
      {up >= 2 && <Label position={[-4.75, -0.6, 0.1]} size={0.13} color={COL.org} anchorX="left">d1 (label 2) should beat d7 (label 0): 1.2 is below 1.5</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="pairwise: order two docs" times={T8} rows={[
        'take a pair with different labels', 'd1 (2) must beat d7 (0)', `s(d1) − s(d7) = 1.2 − 1.5 = ${nz(PAIR_DIFF, 1)}`,
        <>{'loss = ln(1 + e^(−diff)) = ln(1 + e^'}{nz(-PAIR_DIFF, 1)}{') = '}{sp(COL.red, nz(PAIR_LOSS, 3))}</>, `diff = +2 would cost ${nz(softplus(-2), 3)}`,
        `pairs with different labels: ${PAIRS_ALL.total}`, `of them ordered wrongly: ${PAIRS_ALL.wrong}`, 'sum the loss over all of them']} />
    </group>
  );
}
function L8List() {
  const t = useSceneTime(), up = upto(t, T8);
  const hh = (v: number) => v * 1.3;
  return (
    <group>
      <L8Strip />
      {SM.map((v, i) => up >= 3 && <VB key={i} x={-4.75 + (i + 0.5) * 0.66} y0={-1.2} w={0.34} h={hh(v)} color="#93c5fd" text={nz(v, 2)} />)}
      <Label position={[-4.75, -1.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">blue: softmax of the scores, the chance each doc comes first</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="listwise: the whole list" times={T8} rows={[
        'look at the whole list at once', `sum of labels = ${Y_MODEL.reduce((a, b) => a + b, 0)}; target P = y / 8`, `target: d3 ${nz(PY[0], 3)}, d1 ${nz(PY[3], 3)}, d4 ${nz(PY[6], 3)}`,
        `softmax(s): d3 ${nz(SM[0], 3)}, d1 ${nz(SM[3], 3)}`, `loss = −Σ target · ln P(s)`, <>{'      = '}{sp(COL.red, nz(LIST_CE, 3))}</>,
        'zero only if P(s) matches target', 'one number for the list']} />
    </group>
  );
}
export function LossesMovie() {
  return <Mv<L8> keys={['point', 'pair', 'list']} dur={{ point: 8.2, pair: 8.2, list: 8.2 }}
    cap={{ point: '1 · Pointwise: squared error per doc', pair: '2 · Pairwise: one pair, logistic loss', list: '3 · Listwise: softmax over the list' }}
    names={{ point: '1 pointwise', pair: '2 pairwise', list: '3 listwise' }} render={(k) => (k === 'point' ? <L8Point /> : k === 'pair' ? <L8Pair /> : <L8List />)} />;
}
