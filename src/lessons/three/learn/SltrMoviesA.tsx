/**
 * Search learning-to-rank story movies, part 1: features of a (query, document) pair, scoring with weights, where the labels come from.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: sltrStoryData.ts.
 */
import {
  AGREE_ALL, AGREE_PAIR, BM_MAX, CK, CLICK_N, DOCS, FEAT, IDCG, LAB, NDCG0, NDCG_HAND, NQ_TRAIN, NDOC, ORD0, ORD_HAND, P_CLICK, QUERY, S_HAND, TAU, W_HAND, X, dcgOf, mean3, nz,
} from './sltrStoryData';
import { Cell, COL, CX, Hbar, Label, Mv, StepCard, Strip, blue, labEdge, labFill, sp, upto, useSceneTime } from './SltrKit';

const T8 = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7];
const d3 = DOCS[2], x3 = X[2];
const FC = [COL.blu, COL.grn, COL.org, COL.vio];

/* ================= 1. features ================= */
type F1 = 'hand' | 'table';
function F1Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  const rows = [['bm25 / best', `${nz(d3.bm25, 1)} / ${nz(BM_MAX, 1)}`], ['title words', `${d3.title} of 3`], ['freshness', `e^(−${d3.age}/${TAU})`], ['quality', 'given']];
  const shown = [up >= 2, up >= 4, up >= 6, up >= 7];
  return (
    <group>
      <Label position={[-4.75, 1.45, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`query “${QUERY}”, page d3: one row of numbers`}</Label>
      {rows.map(([n, f], i) => (
        <group key={n}>
          <Label position={[-4.75, 0.8 - i * 0.55, 0.1]} size={0.13} color={FC[i]} anchorX="left">{n}</Label>
          <Label position={[-3.35, 0.8 - i * 0.55, 0.1]} size={0.12} color={COL.slate} anchorX="left">{f}</Label>
          {shown[i] && <Hbar x0={-2.1} y={0.8 - i * 0.55} len={x3[i] * 2.4} h={0.24} color={FC[i]} text={nz(x3[i], 3)} />}
        </group>
      ))}
      {up >= 7 && <Label position={[-4.75, -1.5, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`x(d3) = (${x3.map((v) => nz(v, 3)).join(', ')})`}</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="four features of one pair" times={T8} rows={[
        `d3: BM25 ${nz(d3.bm25, 1)}, best is ${nz(BM_MAX, 1)}`, <>{`f1 = ${nz(d3.bm25, 1)} / ${nz(BM_MAX, 1)} = `}{sp(FC[0], nz(x3[0], 3))}</>, `title has ${d3.title} of the 3 query words`,
        <>{`f2 = ${d3.title} / 3 = `}{sp(FC[1], nz(x3[1], 3))}</>, `age ${d3.age} days: e^(−${d3.age}/${TAU})`, <>{`f3 = e^(−${nz(d3.age / TAU, 2)}) = `}{sp(FC[2], nz(x3[2], 3))}</>,
        <>{'f4 = quality score = '}{sp(FC[3], nz(x3[3], 1))}</>, 'ranker input: (0.79, 1, 0.472, 0.8)']} />
    </group>
  );
}
const TX = -3.55, TW = 0.92, TH = 0.36, TY = 1.2;
function F1Table() {
  const t = useSceneTime(), n = Math.min(8, Math.floor(Math.max(0, t - 0.3) / 0.45) + 1);
  return (
    <group>
      {FEAT.map((f, c) => <Label key={f} position={[TX + c * TW, TY + 0.38, 0.1]} size={0.12} color={FC[c]}>{f}</Label>)}
      <Label position={[TX + 4 * TW, TY + 0.38, 0.1]} size={0.12} color={COL.slate}>label</Label>
      {DOCS.map((d, r) => r < n && (
        <group key={d.id}>
          <Label position={[TX - 0.7, TY - r * TH, 0.1]} size={0.13} color={COL.ink}>{d.id}</Label>
          {X[r].map((v, c) => <Cell key={c} x={TX + c * TW} y={TY - r * TH} w={TW} h={TH} fill={blue(v)} text={nz(v, 3)} size={0.12} />)}
          <Cell x={TX + 4 * TW} y={TY - r * TH} w={TW} h={TH} fill={labFill(LAB[r])} text={String(LAB[r])} color={labEdge(LAB[r])} size={0.14} />
        </group>
      ))}
      <Label position={[-4.75, -1.85, 0.1]} size={0.12} color={COL.slate} anchorX="left">darker blue = larger number; the label is the target, not a feature</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="the feature matrix" times={[0.4, 1.4, 2.4, 3.4, 4.2, 5.0, 5.8, 6.6]} rows={[
        'one row = one (query, doc) pair', 'one column = one signal', 'bm25 column: divide by the best,', 'so queries become comparable',
        <>{'d2: top BM25 (1) but fresh = '}{sp(COL.org, nz(X[1][2], 3))}</>, <>{'d4: weak BM25, fresh = '}{sp(COL.org, nz(X[3][2], 3))}</>, `training set: ${NQ_TRAIN} × ${NDOC} = ${NQ_TRAIN * NDOC} rows`, 'the ranker learns how to mix columns']} />
    </group>
  );
}
export function FeaturesMovie() {
  return <Mv<F1> keys={['hand', 'table']} dur={{ hand: 8.2, table: 7.6 }}
    cap={{ hand: '1 · Features of one (query, doc) pair', table: '2 · One row per pair: the feature matrix' }} names={{ hand: '1 one pair', table: '2 all 8 pairs' }}
    render={(k) => (k === 'hand' ? <F1Hand /> : <F1Table />)} />;
}

/* ================= 2. scoring with weights ================= */
type W2 = 'hand' | 'order';
const prod = (i: number) => X[i].map((v, k) => W_HAND[k] * v);
function W2Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  const bar = (i: number, y: number, on: boolean) => {
    const p = prod(i); let x = -3.2;
    return on ? (
      <group>
        <Label position={[-4.75, y, 0.1]} size={0.14} color={COL.ink} anchorX="left">{`d${i + 1}`}</Label>
        {p.map((v, k) => { const x0 = x; x += v * 3.2; return <Hbar key={k} x0={x0} y={y} len={v * 3.2} h={0.3} color={FC[k]} />; })}
        <Label position={[x + 0.08, y, 0.1]} size={0.13} color={COL.ink} anchorX="left">{nz(p.reduce((a, b) => a + b, 0), 3)}</Label>
      </group>
    ) : null;
  };
  return (
    <group>
      <Label position={[-4.75, 1.4, 0.1]} size={0.12} color={COL.slate} anchorX="left">each bar = weight × feature; colours as in step 1; total at the end</Label>
      {bar(0, 0.7, up >= 2)}
      {bar(1, 0, up >= 5)}
      {up >= 7 && <Label position={[-4.75, -0.8, 0.1]} size={0.14} color={COL.org} anchorX="left">d1 now scores above d2, which BM25 alone had backwards</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="score = w · x" times={T8} rows={[
        `weights w = (${W_HAND.join(', ')}) (a guess)`, `d1: ${nz(W_HAND[0])}×${nz(X[0][0], 3)} = ${nz(prod(0)[0], 3)}`, `+ ${nz(prod(0)[1], 3)} + ${nz(prod(0)[2], 3)} + ${nz(prod(0)[3], 3)}`,
        <>{'score(d1) = '}{sp(COL.blu, nz(S_HAND[0], 3))}</>, `d2: ${nz(prod(1)[0], 3)} + ${nz(prod(1)[1], 3)} + ${nz(prod(1)[2], 4)} + ${nz(prod(1)[3], 3)}`,
        <>{'score(d2) = '}{sp(COL.blu, nz(S_HAND[1], 3))}</>, `${nz(S_HAND[0], 3)} > ${nz(S_HAND[1], 3)}: d1 above d2`, 'a ranker is a function that gives a score']} />
    </group>
  );
}
const lab = (o: number[]) => o.map((i) => LAB[i]);
function W2Order() {
  const t = useSceneTime(), up = upto(t, T8);
  const o0 = ORD0.map((i) => `d${i + 1}`), oh = ORD_HAND.map((i) => `d${i + 1}`), dh = dcgOf(lab(ORD_HAND)), d0 = dcgOf(lab(ORD0));
  return (
    <group>
      <Label position={[-4.75, 1.8, 0.1]} size={0.12} color={COL.slate} anchorX="left">BM25 alone: box colour = label (green good)</Label>
      <Strip y={1.0} items={o0} mark={(i) => String(i + 1)} fills={(i) => labFill(lab(ORD0)[i])} edges={(i) => labEdge(lab(ORD0)[i])} sub={(i) => String(lab(ORD0)[i])} />
      {up >= 4 && <Label position={[-4.75, 0.2, 0.1]} size={0.12} color={COL.slate} anchorX="left">weighted score, w = (0.6, 0.1, 0.1, 0.2)</Label>}
      {up >= 4 && <Strip y={-0.5} items={oh} mark={(i) => String(i + 1)} fills={(i) => labFill(lab(ORD_HAND)[i])} edges={(i) => labEdge(lab(ORD_HAND)[i])} sub={(i) => String(lab(ORD_HAND)[i])} />}
      {up >= 7 && <Label position={[-4.75, -1.5, 0.1]} size={0.13} color={COL.org} anchorX="left">{`NDCG ${nz(NDCG0, 3)} → ${nz(NDCG_HAND, 3)}, from a guess; training finds better weights`}</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="NDCG of both orders" times={T8} rows={[
        `BM25 order labels: ${lab(ORD0).join(' ')}`, `DCG = ${nz(d0, 3)}`, <>{`best possible: IDCG = ${nz(IDCG, 3)}`}</>, <>{`NDCG = ${nz(d0, 3)} / ${nz(IDCG, 3)} = `}{sp(COL.red, nz(NDCG0, 3))}</>,
        `weighted order: ${lab(ORD_HAND).join(' ')}`, `DCG = ${nz(dh, 3)}`, <>{`NDCG = ${nz(dh, 3)} / ${nz(IDCG, 3)} = `}{sp(COL.grn, nz(NDCG_HAND, 3))}</>, 'metric as in the ranking lesson']} />
    </group>
  );
}
export function WeightsMovie() {
  return <Mv<W2> keys={['hand', 'order']} dur={{ hand: 8.2, order: 8.2 }}
    cap={{ hand: '1 · Score two pages with a weight vector', order: '2 · Does the weighted order beat BM25? NDCG' }} names={{ hand: '1 two scores', order: '2 NDCG' }}
    render={(k) => (k === 'hand' ? <W2Hand /> : <W2Order />)} />;
}

/* ================= 3. labels: judgments and clicks ================= */
type L3 = 'judg' | 'clicks';
const GC = ['#f1f5f9', '#fef3c7', '#bbf7d0', '#86efac'];
function L3Judg() {
  const t = useSceneTime(), n = Math.min(8, Math.floor(Math.max(0, t - 0.3) / 0.4) + 1);
  const X0 = -3.6, W = 0.8, H = 0.34;
  return (
    <group>
      {['rater A', 'rater B', 'rater C', 'mean', 'label'].map((h, c) => <Label key={h} position={[X0 + c * W, 1.7, 0.1]} size={0.11} color={COL.slate}>{h}</Label>)}
      {DOCS.map((d, r) => r < n && (
        <group key={d.id}>
          <Label position={[X0 - 0.7, 1.3 - r * H, 0.1]} size={0.13}>{d.id}</Label>
          {d.rates.map((g, c) => <Cell key={c} x={X0 + c * W} y={1.3 - r * H} w={W} h={H} fill={GC[g]} text={String(g)} />)}
          <Cell x={X0 + 3 * W} y={1.3 - r * H} w={W} h={H} text={nz(mean3(d.rates), 2)} size={0.12} />
          <Cell x={X0 + 4 * W} y={1.3 - r * H} w={W} h={H} fill={labFill(d.label)} text={String(d.label)} color={labEdge(d.label)} size={0.15} />
        </group>
      ))}
      <Label position={[-4.75, -1.85, 0.1]} size={0.12} color={COL.slate} anchorX="left">grades 0 to 3 (made up); label = mean rounded to the nearest whole grade</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="labels from human judgments" times={T8} rows={[
        'd3: raters give 3, 3, 2', `mean = 8 / 3 = ${nz(mean3(d3.rates), 2)}`, <>{'round to label '}{sp(COL.grn, String(d3.label))}</>, 'd5: raters give 2, 3, 1: mean 2',
        `all 3 agree on ${AGREE_ALL} of 8 pages`, `two agree: ${AGREE_PAIR} of 24 rater pairs`, `cost: 3 × 8 = 24 judgments`, 'clean but slow: millions of pairs?']} />
    </group>
  );
}
function L3Clicks() {
  const t = useSceneTime(), n = Math.min(8, Math.floor(Math.max(0, t - 2.2) / 0.5) + 1);
  const S = 4.4;
  return (
    <group>
      <Label position={[-4.75, 1.75, 0.1]} size={0.12} color={COL.blu} anchorX="left">blue: raw click rate</Label>
      <Label position={[-2.6, 1.75, 0.1]} size={0.12} color={COL.grn} anchorX="left">green: rate × position (corrects for being seen less)</Label>
      {CK.pos.map((di, k) => k < n && (
        <group key={k}>
          <Label position={[-4.75, 1.3 - k * 0.44, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`#${k + 1} d${di + 1}  (label ${LAB[di]})`}</Label>
          <Hbar x0={-3.2} y={1.4 - k * 0.44} len={CK.raw[k] * S} h={0.14} color={COL.blu} text={nz(CK.raw[k], 3)} />
          <Hbar x0={-3.2} y={1.2 - k * 0.44} len={CK.ips[k] * S} h={0.14} color={COL.grn} text={nz(CK.ips[k], 3)} />
        </group>
      ))}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="labels from clicks" times={T8} rows={[
        'seen at rank k: 1/k (assumed)', `d2 at #1, label 1: 1 × ${nz(P_CLICK[1], 2)} = ${nz(P_CLICK[1], 2)}`, `d3 at #4, label 3: ¼ × ${nz(P_CLICK[3], 2)} = ${nz(P_CLICK[3] / 4, 4)}`,
        'worse page, more clicks', `${nz(CLICK_N)} seeded impressions:`, `d2 ${CK.clicks[0]} clicks, d3 ${CK.clicks[3]}`, <>{`× rank: d2 ${nz(CK.ips[0], 2)}, d3 `}{sp(COL.grn, nz(CK.ips[3], 2))}</>, 'free and plentiful, but biased and noisy']} />
    </group>
  );
}
export function LabelsMovie() {
  return <Mv<L3> keys={['judg', 'clicks']} dur={{ judg: 8.2, clicks: 8.2 }}
    cap={{ judg: '1 · Judgments: raters grade, we average', clicks: '2 · Clicks: free, but shown-first wins' }} names={{ judg: '1 judgments', clicks: '2 clicks' }}
    render={(k) => (k === 'judg' ? <L3Judg /> : <L3Clicks />)} />;
}
