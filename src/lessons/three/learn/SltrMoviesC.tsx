/**
 * Search learning-to-rank story movies, part 3: the seeded training run, is the gain real, bi-encoder against cross-encoder, the cascade, the summary.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: sltrStoryData.ts (the seeded run is baked).
 */
import {
  ATT, BI, BUDGET_MS, CROSS, EMB, EMB_DOT, EX, EX_NDCG, KEVAL, K_CROSS, K_MAX, LABEL_MIX, MODELS, NDOCS_BIG, NDOC, NQ_TEST, NQ_TRAIN, NU, PAIRED_BM, PAIRED_LIN, QUERY, RATIO_ONLINE, RECALL, ROUNDS, STAGES, SWEEP, TOTAL_MS,
  Q_TOK, D_TOK, NDCG0, NDCG_HAND, RN, SW_LOW, SW_TOP, nz, paired,
} from './sltrStoryData';
import { Arr, Cell, COL, CX, Hbar, Label, Mv, Node, StepCard, Strip, VB, labEdge, labFill, sp, upto, useSceneTime } from './SltrKit';
import { Axes, Poly, Dot, bx, by, type Bx } from './ProbKit';

const T8 = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7];
const comma = (v: number) => v.toLocaleString('en-US');
const M = MODELS;

/* ================= 7. the training run ================= */
type R7 = 'hand' | 'bars' | 'curve';
function R7Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  const a = EX.bm25.slice(0, KEVAL), b = EX.mart.slice(0, KEVAL);
  return (
    <group>
      <Label position={[-4.75, 1.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">one held-out query, top 10 of 20 pages (number = label)</Label>
      <Label position={[-4.75, 1.15, 0.1]} size={0.12} color={COL.slate} anchorX="left">BM25 alone</Label>
      <Strip y={0.65} items={a.map((_, i) => String(i + 1))} w={0.5} x0={-4.75} fills={(i) => labFill(a[i])} edges={(i) => labEdge(a[i])} sub={(i) => String(a[i])} />
      {up >= 4 && <Label position={[-4.75, -0.1, 0.1]} size={0.12} color={COL.slate} anchorX="left">boosted-tree ranker</Label>}
      {up >= 4 && <Strip y={-0.6} items={b.map((_, i) => String(i + 1))} w={0.5} x0={-4.75} fills={(i) => labFill(b[i])} edges={(i) => labEdge(b[i])} sub={(i) => String(b[i])} />}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="NDCG@10 of one query" times={T8} rows={[
        `BM25 top 10: ${EX.bm25.slice(0, KEVAL).join(' ')}`, `DCG@10 = ${nz(EX_NDCG.dcgBm, 3)}`, `best 10 of the 20 pages: IDCG = ${nz(EX_NDCG.idcg, 3)}`, <>{`NDCG = ${nz(EX_NDCG.dcgBm, 3)} / ${nz(EX_NDCG.idcg, 3)} = `}{sp(COL.red, nz(EX_NDCG.bm25, 3))}</>,
        `ranker top 10: ${EX.mart.slice(0, KEVAL).join(' ')}`, `DCG@10 = ${nz(EX_NDCG.dcgMart, 3)}`, <>{`NDCG = ${nz(EX_NDCG.dcgMart, 3)} / ${nz(EX_NDCG.idcg, 3)} = `}{sp(COL.grn, nz(EX_NDCG.mart, 3))}</>, `average this over ${NQ_TEST} unseen queries`]} />
    </group>
  );
}
const BB: Bx = { x0: -4.5, y0: -1.2, w: 5.2, h: 2.5, xr: [0, 5], yr: [0, 1] };
const NAMES: [keyof typeof M.test, string, string][] = [['bm25', 'BM25', '#94a3b8'], ['point', 'pointwise', COL.amb], ['ranknet', 'RankNet', COL.blu], ['lambda', 'Lambda', COL.vio], ['mart', 'trees', COL.grn]];
function R7Bars() {
  const t = useSceneTime(), n = Math.min(5, Math.floor(Math.max(0, t - 0.4) / 0.8) + 1);
  return (
    <group>
      <Axes b={BB} title={`test NDCG@${KEVAL} on ${NQ_TEST} unseen queries`} yt={[0, 0.25, 0.5, 0.75, 1]} ts={0.1}>
        {NAMES.map(([k, nm, col], i) => i < n && <VB key={k} x={bx(BB, i + 0.5)} y0={BB.y0} w={0.7} h={M.test[k] * BB.h} color={col} text={nz(M.test[k], 3)} label={nm} />)}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="green" title="five rankers, one test set" times={[0.4, 1.2, 2.0, 2.8, 3.6, 4.6, 5.4, 6.2]} rows={[
        `${NQ_TRAIN} train queries × ${NDOC} pages`, `${NQ_TEST} separate test queries`, `labels 0..3 share: ${LABEL_MIX.map((v: number) => nz(v, 2)).join(' ')}`,
        `BM25 alone ${nz(M.test.bm25, 3)}`, `linear, three losses: ${nz(M.test.point, 3)} ${nz(M.test.ranknet, 3)} ${nz(M.test.lambda, 3)}`, <>{`boosted trees: `}{sp(COL.grn, nz(M.test.mart, 3))}</>,
        'on 4 features the loss barely matters', 'trees can mix features non-linearly']} />
    </group>
  );
}
const CB: Bx = { x0: -4.5, y0: -1.2, w: 5.2, h: 2.5, xr: [0, ROUNDS], yr: [0.3, 1] };
function R7Curve() {
  const t = useSceneTime(), f = Math.min(1, Math.max(0, (t - 0.4) / 5)), cv = M.curve.filter((c: { r: number }) => c.r <= f * ROUNDS);
  const at = (r: number) => M.curve.find((c: { r: number }) => c.r === r)!;
  return (
    <group>
      <Axes b={CB} title="NDCG@10 as trees are added" xt={[0, 25, 50, 75, 100]} yt={[0.4, 0.6, 0.8, 1]} xl="number of trees" ts={0.1}>
        <Poly b={CB} xy={cv.map((c: { r: number; test: number }) => [c.r, c.test])} color={COL.grn} width={3} />
        <Poly b={CB} xy={cv.map((c: { r: number; train: number }) => [c.r, c.train])} color={COL.blu} width={2} />
      </Axes>
      <Label position={[-1.3, -0.35, 0.2]} size={0.12} color={COL.grn}>green: unseen queries</Label>
      <Label position={[-1.3, -0.55, 0.2]} size={0.12} color={COL.blu}>blue: training queries</Label>
      <StepCard position={[CX, 0.1, 0]} tone="green" title="adding trees" times={T8} rows={[
        `${ROUNDS} trees, 4 leaves each, ν = ${NU}`, `0 trees: ${nz(at(0).test, 3)} (all scores tie)`, `5 trees: ${nz(at(5).test, 3)}`, `20 trees: ${nz(at(20).test, 3)}`,
        <>{`100 trees: test ${nz(at(100).test, 3)}, train `}{sp(COL.blu, nz(at(100).train, 3))}</>, `gap ${nz(at(100).train - at(100).test, 3)}: some overfit`, 'stop when test stops rising', 'this run is seeded: same every time']} />
    </group>
  );
}
export function TrainMovie() {
  return <Mv<R7> keys={['hand', 'bars', 'curve']} dur={{ hand: 8.2, bars: 7.6, curve: 8.2 }}
    cap={{ hand: '1 · NDCG@10 of one held-out query', bars: '2 · Five rankers on 100 unseen queries', curve: '3 · More trees: test against training' }} names={{ hand: '1 one query', bars: '2 compare', curve: '3 curve' }}
    render={(k) => (k === 'hand' ? <R7Hand /> : k === 'bars' ? <R7Bars /> : <R7Curve />)} />;
}

/* ================= 8. is the gain real ================= */
type E8 = 'hand' | 'hist';
function E8Hand() {
  const t = useSceneTime(), up = upto(t, T8), n = 5;
  const a = M.pq.mart.slice(0, n), b = M.pq.bm25.slice(0, n), p = paired(a, b);
  return (
    <group>
      {['query', 'BM25', 'trees', 'diff'].map((h, c) => <Label key={h} position={[-4.0 + c * 0.95, 1.55, 0.1]} size={0.12} color={COL.slate}>{h}</Label>)}
      {a.map((v: number, r: number) => (
        <group key={r}>
          <Label position={[-4.0, 1.1 - r * 0.4, 0.1]} size={0.13}>{`q${r + 1}`}</Label>
          <Cell x={-3.05} y={1.1 - r * 0.4} w={0.95} h={0.36} text={nz(b[r], 3)} size={0.12} />
          <Cell x={-2.1} y={1.1 - r * 0.4} w={0.95} h={0.36} text={nz(v, 3)} size={0.12} />
          {up >= 2 && <Cell x={-1.15} y={1.1 - r * 0.4} w={0.95} h={0.36} fill="#dcfce7" text={nz(v - b[r], 3)} size={0.12} />}
        </group>
      ))}
      {up >= 5 && <Label position={[-4.75, -1.2, 0.1]} size={0.12} color={COL.slate} anchorX="left">five queries: SE is large, a wide interval; the next scene uses all 100</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="paired difference, 5 queries" times={T8} rows={[
        'same queries for both rankers', `diffs: ${a.map((v: number, i: number) => nz(v - b[i], 2)).join(' ')}`, <>{`mean = `}{sp(COL.grn, nz(p.m, 3))}</>, `sample SD = ${nz(p.sd, 3)}`,
        `SE = SD / √5 = ${nz(p.sd, 3)} / 2.236 = ${nz(p.se, 3)}`, `mean / SE = ${nz(p.z, 1)}`, 'pair per query: query difficulty', 'cancels out of the diff']} />
    </group>
  );
}
function E8Hist() {
  const t = useSceneTime(), up = upto(t, [0.6, 2.2, 3.6, 4.8, 5.8]);
  const d = M.pq.mart.map((v: number, i: number) => v - M.pq.bm25[i]), bins = Array.from({ length: 12 }, (_, i) => -0.2 + i * 0.1);
  const cnt = bins.map((b0: number) => d.filter((v: number) => v >= b0 && v < b0 + 0.1).length), mx = Math.max(...cnt);
  const HB: Bx = { x0: -4.5, y0: -1.2, w: 5.2, h: 2.4, xr: [-0.2, 1.0], yr: [0, mx * 1.15] };
  return (
    <group>
      <Axes b={HB} title="trees − BM25, NDCG@10, per test query" xt={[0, 0.2, 0.4, 0.6, 0.8]} ts={0.1}>
        {up >= 1 && bins.map((b0: number, i: number) => <VB key={i} x={bx(HB, b0 + 0.05)} y0={HB.y0} w={0.4} h={(cnt[i] / (mx * 1.15)) * HB.h} color="#93c5fd" text={cnt[i] ? String(cnt[i]) : undefined} />)}
        {up >= 3 && <Poly b={HB} xy={[[PAIRED_BM.m, 0], [PAIRED_BM.m, mx * 1.15]]} color={COL.red} width={2.5} />}
        {up >= 4 && <Poly b={HB} xy={[[0, 0], [0, mx * 1.15]]} color="#64748b" width={1.5} />}
      </Axes>
      {up >= 3 && <Label position={[bx(HB, PAIRED_BM.m) + 0.5, by(HB, mx * 0.97), 0.2]} size={0.12} color={COL.red} anchorX="left">{`mean ${nz(PAIRED_BM.m, 3)}`}</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="all 100 queries" times={[0.6, 1.4, 2.2, 3.0, 3.8, 4.6, 5.4, 6.2]} rows={[
        `mean gain over BM25 = ${nz(PAIRED_BM.m, 3)}`, `SD = ${nz(PAIRED_BM.sd, 3)}, SE = ${nz(PAIRED_BM.sd, 3)}/10 = ${nz(PAIRED_BM.se, 4)}`, `95% interval ${nz(PAIRED_BM.lo, 3)} to ${nz(PAIRED_BM.hi, 3)}`, `better on ${PAIRED_BM.better}, worse on ${PAIRED_BM.worse}`,
        'trees against the best linear one:', `mean ${nz(PAIRED_LIN.m, 3)}, interval ${nz(PAIRED_LIN.lo, 3)} to ${nz(PAIRED_LIN.hi, 3)}`, `better ${PAIRED_LIN.better}, worse ${PAIRED_LIN.worse}, tie ${PAIRED_LIN.tie}`, 'normal approximation, labelled']} />
    </group>
  );
}
export function EvalMovie() {
  return <Mv<E8> keys={['hand', 'hist']} dur={{ hand: 8.2, hist: 7.4 }}
    cap={{ hand: '1 · Five queries by hand: mean, SD, SE', hist: '2 · All 100 queries: the whole spread' }} names={{ hand: '1 five queries', hist: '2 all 100' }}
    render={(k) => (k === 'hand' ? <E8Hand /> : <E8Hist />)} />;
}

/* ================= 9. neural re-rankers ================= */
type N9 = 'bi' | 'cross' | 'cost';
const v3 = (v: number[]) => `(${v.map((x) => nz(x, 1)).join(', ')})`;
function N9Bi() {
  const t = useSceneTime(), up = upto(t, T8);
  const names = ['A', 'B', 'C'];
  return (
    <group>
      <Label position={[-4.75, 1.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">each text becomes 3 numbers on its own (made-up embeddings)</Label>
      <Label position={[-4.75, 1.05, 0.1]} size={0.14} color={COL.org} anchorX="left">query</Label>
      {EMB.q.map((v, c) => <Cell key={c} x={-3.5 + c * 0.7} y={1.05} w={0.7} h={0.34} fill="#ffedd5" text={nz(v, 1)} />)}
      {EMB.d.map((d, r) => (
        <group key={r}>
          <Label position={[-4.75, 0.4 - r * 0.5, 0.1]} size={0.14} color={COL.ink} anchorX="left">{`doc ${names[r]}`}</Label>
          {d.map((v, c) => <Cell key={c} x={-3.5 + c * 0.7} y={0.4 - r * 0.5} w={0.7} h={0.34} fill="#dbeafe" text={nz(v, 1)} />)}
          {up >= 2 + r && <Hbar x0={-1.2} y={0.4 - r * 0.5} len={EMB_DOT[r] * 1.6} h={0.24} color={COL.grn} text={nz(EMB_DOT[r], 2)} />}
        </group>
      ))}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="bi-encoder: a dot product" times={T8} rows={[
        `q = ${v3(EMB.q)}`, `A = ${v3(EMB.d[0])}`, <>{`q·A = 0.6×0.8 + 0.8×0.6 + 0 = `}{sp(COL.grn, nz(EMB_DOT[0], 2))}</>, `q·B = 0 + 0.48 + 0 = ${nz(EMB_DOT[1], 2)}`,
        `q·C = 0.36 + 0 + 0 = ${nz(EMB_DOT[2], 2)}`, 'docs embedded ahead of time, once', `online: embed the query (${Q_TOK} tokens)`, `then ${comma(NDOCS_BIG)} dot products`]} />
    </group>
  );
}
function N9Cross() {
  const t = useSceneTime(), up = upto(t, T8);
  const W = 5.0, qw = (Q_TOK / (Q_TOK + D_TOK)) * W;
  return (
    <group>
      <Label position={[-4.75, 1.4, 0.1]} size={0.12} color={COL.slate} anchorX="left">one pass reads query and page together (widths to scale)</Label>
      {up >= 1 && <Cell x={-4.75 + qw / 2} y={0.7} w={qw} h={0.5} fill="#ffedd5" text="q" />}
      {up >= 2 && <Cell x={-4.75 + qw + (W - qw) / 2} y={0.7} w={W - qw} h={0.5} fill="#dbeafe" text={`page: ${D_TOK} tokens`} />}
      {up >= 3 && <Label position={[-4.75, 0.15, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`every query token can attend to every page token: ${comma(ATT.cross)} pairs`}</Label>}
      {up >= 6 && <Label position={[-4.75, -0.4, 0.1]} size={0.13} color={COL.org} anchorX="left">{`and again for each of the ${K_CROSS} candidates: ${comma(CROSS.perQueryK)} tokens`}</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="cross-encoder: one joint pass" times={T8} rows={[
        'input: query, then page text', `${Q_TOK} + ${D_TOK} = ${CROSS.perPass} tokens per pass`, `attention pairs ${CROSS.perPass}² = ${comma(ATT.cross)}`, `bi-encoder: ${D_TOK}² = ${comma(ATT.bi)} (offline)`,
        'output: one relevance score', `${K_CROSS} candidates: ${K_CROSS} × ${CROSS.perPass} = ${comma(CROSS.perQueryK)}`, `all ${comma(NDOCS_BIG)}: ${comma(CROSS.perQueryAll)}`, 'reads the pair, so more accurate']} />
    </group>
  );
}
function N9Cost() {
  const t = useSceneTime(), n = Math.min(3, Math.floor(Math.max(0, t - 0.5) / 1.2) + 1);
  const rows: [string, number, string, string][] = [['bi-encoder, query only', BI.onlineTok, COL.grn, 'bi'], [`cross-encoder, ${K_CROSS} docs`, CROSS.perQueryK, COL.amb, 'x'], ['cross-encoder, every doc', CROSS.perQueryAll, COL.red, 'all']];
  const len = (v: number) => (Math.log10(v) / 9) * 2.5;
  return (
    <group>
      <Label position={[-4.75, 1.55, 0.1]} size={0.12} color={COL.slate} anchorX="left">tokens the model must read for one query (bar length = log10)</Label>
      {rows.map(([nm, v, col], i) => i < n && <Hbar key={nm} x0={-2.5} y={0.9 - i * 0.7} len={len(v)} h={0.34} color={col} text={comma(v)} label={nm} />)}
      <Label position={[-4.75, -1.65, 0.1]} size={0.12} color={COL.slate} anchorX="left">counts of tokens, not seconds; the bi-encoder also read 120,000,000 tokens once, offline</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="tokens per query" times={[0.5, 1.7, 2.9, 4.1, 5.0, 5.8, 6.6, 7.4]} rows={[
        `bi-encoder online: ${Q_TOK} tokens`, `cross-encoder, ${K_CROSS} docs: ${comma(CROSS.perQueryK)}`, `${comma(CROSS.perQueryK)} / ${Q_TOK} = ${comma(RATIO_ONLINE)}× more`, `cross-encoder on all: ${comma(CROSS.perQueryAll)}`,
        `index offline: ${comma(NDOCS_BIG)} × ${D_TOK} = ${comma(BI.offline)}`, 'bi-encoder: fast, coarse: retrieval', 'cross-encoder: slow, sharp: last stage', 'its score can feed the tree ranker']} />
    </group>
  );
}
export function NeuralMovie() {
  return <Mv<N9> keys={['bi', 'cross', 'cost']} dur={{ bi: 8.2, cross: 8.2, cost: 8.4 }}
    cap={{ bi: '1 · Bi-encoder: embed apart, compare by dot product', cross: '2 · Cross-encoder: read the pair together', cost: '3 · The token bill per query' }} names={{ bi: '1 bi-encoder', cross: '2 cross-encoder', cost: '3 cost' }}
    render={(k) => (k === 'bi' ? <N9Bi /> : k === 'cross' ? <N9Cross /> : <N9Cost />)} />;
}

/* ================= 10. cascade ================= */
type C10 = 'budget' | 'sweep' | 'recall';
const SC = [COL.slate, COL.blu, COL.grn, COL.amb];
function C10Budget() {
  const t = useSceneTime(), up = upto(t, T8), S = 4.6 / BUDGET_MS;
  let x = -4.5;
  return (
    <group>
      <Label position={[-4.75, 1.4, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`one search, ${BUDGET_MS} ms to spend (per-item costs are made up)`}</Label>
      {STAGES.map((s, i) => { const x0 = x; x += s.ms * S; return up >= 1 + i * 1.5 ? <group key={s.name}><Hbar x0={x0} y={0.7} len={s.ms * S} h={0.4} color={SC[i]} /><Label position={[x0 + (s.ms * S) / 2, 0.38, 0.1]} size={0.1} color={SC[i]}>{`${nz(s.ms, 0)} ms`}</Label></group> : null; })}
      <Poly b={{ x0: -4.5, y0: 0.4, w: 4.6, h: 0.6, xr: [0, BUDGET_MS], yr: [0, 1] }} xy={[[BUDGET_MS, 0], [BUDGET_MS, 1]]} color={COL.red} width={2.5} />
      <Label position={[-4.5 + BUDGET_MS * S, 1.05, 0.1]} size={0.12} color={COL.red}>{`${BUDGET_MS}`}</Label>
      {STAGES.map((s, i) => <Label key={s.name} position={[-4.75, -0.1 - i * 0.28, 0.1]} size={0.12} color={SC[i]} anchorX="left">{['parse, network', `index: ${comma(10_000_000)} → ${comma(1000)}`, `tree ranker: ${comma(1000)} → ${K_CROSS}`, `cross-encoder: ${K_CROSS} → 20 shown`][i]}</Label>)}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="latency, stage by stage" times={T8} rows={[
        `parse, network: ${STAGES[0].ms} ms`, `index, ${comma(STAGES[1].items)} pages → 1000: ${STAGES[1].ms} ms`, `tree ranker: 1000 × ${STAGES[2].perItem} = ${nz(STAGES[2].ms, 0)} ms`, `cross-encoder: ${STAGES[3].items} × ${STAGES[3].perItem} = ${nz(STAGES[3].ms, 1)} ms`,
        `total = ${STAGES.map((s) => nz(s.ms, 0)).join(' + ')}`, <>{`= `}{sp(COL.grn, `${nz(TOTAL_MS, 0)} ms`)}</>, `slack = ${BUDGET_MS} − ${nz(TOTAL_MS, 0)} = ${nz(BUDGET_MS - TOTAL_MS, 0)} ms`, 'each stage sees fewer, scores harder']} />
    </group>
  );
}
const LB: Bx = { x0: -4.5, y0: -1.2, w: 5.2, h: 2.4, xr: [0, 1000], yr: [0, 540] };
function C10Sweep() {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <Axes b={LB} title="total latency against candidates to the cross-encoder" xt={[0, 250, 500, 750, 1000]} yt={[0, 150, 300, 450]} xl="candidates K" ts={0.1}>
        <Poly b={LB} xy={[[0, 0], [1000, 0]]} color="#f1f5f9" width={1} />
        <Poly b={LB} xy={[[0, 75], ...SWEEP.map((s) => [s.k, s.ms] as [number, number])]} color={COL.amb} width={3} />
        <Poly b={LB} xy={[[0, BUDGET_MS], [1000, BUDGET_MS]]} color={COL.red} width={2} />
        {up >= 3 && <Dot p={[bx(LB, K_MAX), by(LB, BUDGET_MS)]} r={0.09} color={COL.org} z={0.2} />}
      </Axes>
      <Label position={[-1.9, by(LB, BUDGET_MS) + 0.14, 0.2]} size={0.12} color={COL.red} anchorX="left">budget 150 ms</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="how many to the big model" times={T8} rows={[
        `before it: ${nz(TOTAL_MS - STAGES[3].ms, 0)} ms`, `K = 100: 100 × 0.45 = 45, total ${nz(SWEEP[2].ms, 0)}`, `K = 200: 200 × 0.45 = 90, total ${nz(SWEEP[3].ms, 0)}`, <>{`budget: (${BUDGET_MS} − ${nz(TOTAL_MS - STAGES[3].ms, 0)}) / 0.45 = `}{sp(COL.org, `${nz(K_MAX, 0)}`)}</>,
        `K = 1000: ${nz(SWEEP[5].ms, 0)} ms, ${nz(SWEEP[5].ms / BUDGET_MS, 1)}× too slow`, 'cost is linear in K', 'a smaller model lifts K,', 'a stricter cut saves time']} />
    </group>
  );
}
const RB: Bx = { x0: -4.5, y0: -1.2, w: 5.2, h: 2.0, xr: [0, 6], yr: [0, 1] };
function C10Recall() {
  const t = useSceneTime(), up = upto(t, T8);
  const good = EX.bm25.filter((v: number) => v >= 2).length, g5b = EX.bm25.slice(0, 5).filter((v: number) => v >= 2).length, g5m = EX.mart.slice(0, 5).filter((v: number) => v >= 2).length;
  return (
    <group>
      <Axes b={RB} yt={[0, 0.5, 1]} xl="K kept, out of 20" ts={0.1}>
        {RECALL.map((r, i) => up >= 3 && (
          <group key={r.k}>
            <VB x={bx(RB, i + 0.28)} y0={RB.y0} w={0.3} h={r.bm25 * RB.h} color="#cbd5e1" text={nz(r.bm25, 2)} />
            <VB x={bx(RB, i + 0.72)} y0={RB.y0} w={0.3} h={r.mart * RB.h} color={COL.grn} text={nz(r.mart, 2)} label={String(r.k)} />
          </group>
        ))}
      </Axes>
      <Label position={[-4.4, 1.5, 0.2]} size={0.12} color={COL.slate} anchorX="left">share of good pages (label 2 or 3) kept in the top K</Label>
      <Label position={[-4.4, 1.75, 0.2]} size={0.11} color="#94a3b8" anchorX="left">grey: cut by BM25</Label>
      <Label position={[-2.9, 1.75, 0.2]} size={0.11} color={COL.grn} anchorX="left">green: cut by the tree ranker</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="what a cut throws away" times={T8} rows={[
        `the query from step 7: ${good} good pages`, `BM25 top 5 holds ${g5b} of ${good}`, `tree ranker top 5 holds ${g5m} of ${good}`, 'what is cut is gone for good',
        `all 100 queries, K = 5: ${nz(RECALL[1].bm25, 2)} against ${nz(RECALL[1].mart, 2)}`, `K = 10: ${nz(RECALL[3].bm25, 2)} against ${nz(RECALL[3].mart, 2)}`, 'a good earlier stage lets the', 'costly stage look at fewer']} />
    </group>
  );
}
export function CascadeMovie() {
  return <Mv<C10> keys={['budget', 'sweep', 'recall']} dur={{ budget: 8.2, sweep: 8.0, recall: 8.0 }}
    cap={{ budget: '1 · Four stages inside a 150 ms budget', sweep: '2 · How many candidates can the big model take?', recall: '3 · What each cut keeps' }} names={{ budget: '1 budget', sweep: '2 sweep K', recall: '3 recall' }}
    render={(k) => (k === 'budget' ? <C10Budget /> : k === 'sweep' ? <C10Sweep /> : <C10Recall />)} />;
}

/* ================= 11. summary ================= */
export function SummaryMovie() {
  return <Mv<'all'> keys={['all']} dur={{ all: 8.2 }} cap={{ all: 'The whole search ranker, front to back' }} names={{ all: 'recap' }} render={() => <SumScene />} />;
}
function SumScene() {
  const t = useSceneTime(), up = upto(t, [0.4, 1.2, 2.0, 2.8, 3.6, 4.4]);
  const bx0 = [-4.55, -3.05, -1.55, -0.05], names = ['features', 'labels', 'lambda trees', 'cascade'], subs = ['a row each', 'raters, clicks', 'NDCG-weighted', '150 ms'], ns = ['4 per pair', 'IPS clicks', `${nz(M.test.mart, 2)} NDCG`, `K ≤ ${K_MAX}`];
  return (
    <group>
      {bx0.map((x, i) => up > i && (
        <group key={names[i]}>
          <Node x={x + 0.6} y={0.5} w={1.2} h={0.75} label={names[i]} color={SC[i]} fill="#ffffff" size={0.13} lcolor={COL.ink} />
          <Label position={[x + 0.6, -0.05, 0.1]} size={0.11} color={COL.slate}>{subs[i]}</Label>
          <Label position={[x + 0.6, -0.3, 0.1]} size={0.12} color={SC[i]}>{ns[i]}</Label>
          {i > 0 && <Arr a={[x - 0.28, 0.5]} b={[x - 0.02, 0.5]} color="#94a3b8" />}
        </group>
      ))}
      <Label position={[-4.75, -1.2, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`query “${QUERY}”: from raw scores to a trained, budgeted ranker`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="numbers to remember" times={[0.4, 1.2, 2.0, 2.8, 3.6, 4.4, 5.2, 6.0]} rows={[
        `BM25 alone, 8 pages: ${nz(NDCG0, 3)}`, `hand weights: ${nz(NDCG_HAND, 3)}`, `RankNet λ, d1 over d2: ${nz(RN.lam, 3)}`, `ΔNDCG ${nz(SW_TOP.d, 3)} against ${nz(SW_LOW.d, 4)}`, `trees, 100 queries: ${nz(M.test.mart, 3)}`, `BM25 alone, 100 queries: ${nz(M.test.bm25, 3)}`, `cascade total: ${nz(TOTAL_MS, 0)} of ${BUDGET_MS} ms`, `big model: K ≤ ${K_MAX}`]} />
    </group>
  );
}
