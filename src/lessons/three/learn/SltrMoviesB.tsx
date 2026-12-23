/**
 * Search learning-to-rank story movies, part 2: RankNet's pairwise gradient, LambdaRank's NDCG-weighted lambdas, one boosted-tree split.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: sltrStoryData.ts.
 */
import {
  ALL_SPLITS, BEST, CAND, DOCS, FEAT, HES_DOC, IDCG, LAB, LAM_DOC, NDCG0, NU_HAND, ORD0, PAIRS, PAIRS_WRONG, POS0, RN, S0, SSE_ALL, SW_LOW, SW_TOP, TREE, WRONG_PAIRS, W0, X, disc, gain, nz, sig,
} from './sltrStoryData';
import { Cell, COL, CX, Hbar, Label, Mv, Outline, StepCard, Strip, labEdge, labFill, sp, upto, useSceneTime } from './SltrKit';
import { Axes, Poly, Dot, bx, by, type Bx } from './ProbKit';

const T8 = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7];
const FC = [COL.blu, COL.grn, COL.org, COL.vio];
const sgn = (v: number, d = 3) => (v >= 0 ? '+' : '') + nz(v, d);

/* ================= 4. RankNet ================= */
type R4 = 'hand' | 'update';
const SB: Bx = { x0: -4.3, y0: -1.15, w: 4.8, h: 2.1, xr: [-4, 4], yr: [0, 1] };
function R4Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  const pts: [number, number][] = Array.from({ length: 41 }, (_, i) => { const x = -4 + i * 0.2; return [x, sig(x)]; });
  return (
    <group>
      <Axes b={SB} title="P(d1 above d2) = σ(s(d1) − s(d2))" xt={[-4, -2, 0, 2, 4]} yt={[0, 0.5, 1]} xl="score gap" ts={0.1}>
        <Poly b={SB} xy={pts} color="#94a3b8" width={2.5} />
        {up >= 4 && <Dot p={[bx(SB, RN.diff), by(SB, RN.P)]} r={0.09} color={COL.org} z={0.2} />}
        {up >= 4 && <Label position={[bx(SB, RN.diff) + 0.1, by(SB, RN.P) + 0.3, 0.2]} size={0.12} color={COL.org} anchorX="left">{`gap ${nz(RN.diff, 3)}, P ${nz(RN.P, 3)}`}</Label>}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="RankNet: one pair by hand" times={T8} rows={[
        'd1 (label 3) should beat d2 (1)', `scores now: ${nz(S0[0], 3)} and ${nz(S0[1], 3)}`, `gap = ${nz(S0[0], 3)} − ${nz(S0[1], 3)} = ${nz(RN.diff, 3)}`,
        <>{'P(d1 wins) = σ(gap) = '}{sp(COL.org, nz(RN.P, 3))}</>, <>{`loss = −ln ${nz(RN.P, 3)} = `}{sp(COL.red, nz(RN.loss, 3))}</>, <>{`push λ = 1 − P = `}{sp(COL.org, nz(RN.lam, 3))}</>,
        'd1 is pushed up by λ,', 'd2 is pushed down by λ']} />
    </group>
  );
}
function R4Update() {
  const t = useSceneTime(), up = upto(t, T8);
  const X0 = -3.2, W = 0.95, Y = 1.0;
  const hd = ['x(d1) − x(d2)', 'Δw = ηλ·that', 'w before → after'];
  return (
    <group>
      {FEAT.map((f, c) => <Label key={f} position={[X0 + c * W + 0.5, Y + 0.5, 0.1]} size={0.12} color={FC[c]}>{f}</Label>)}
      {hd.map((h, r) => <Label key={h} position={[-4.75, Y - r * 0.8, 0.1]} size={0.11} color={COL.slate} anchorX="left">{h}</Label>)}
      {FEAT.map((_, c) => (
        <group key={c}>
          {up >= 2 && <Cell x={X0 + c * W + 0.5} y={Y - 0.2} w={W} h={0.34} fill={RN.dx[c] >= 0 ? '#fed7aa' : '#bfdbfe'} text={sgn(RN.dx[c])} size={0.12} />}
          {up >= 4 && <Cell x={X0 + c * W + 0.5} y={Y - 1.0} w={W} h={0.34} fill={RN.dw[c] >= 0 ? '#fed7aa' : '#bfdbfe'} text={sgn(RN.dw[c])} size={0.12} />}
          {up >= 5 && <Cell x={X0 + c * W + 0.5} y={Y - 1.8} w={W} h={0.34} fill="#f1f5f9" text={`${nz(W0[c], 2)}→${nz(RN.W1[c], 3)}`} size={0.1} />}
        </group>
      ))}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="the weights move" times={T8} rows={[
        `η = ${RN.eta}, λ = ${nz(RN.lam, 3)}: ηλ = ${nz(RN.eta * RN.lam, 3)}`, 'Δw = ηλ · (x(d1) − x(d2))', `title: ${nz(RN.eta * RN.lam, 3)} × ${nz(RN.dx[1], 3)} = ${nz(RN.dw[1], 3)}`,
        `fresh: ${nz(RN.eta * RN.lam, 3)} × ${nz(RN.dx[2], 3)} = ${nz(RN.dw[2], 3)}`, `new gap = ${nz(RN.diff1, 3)} (was ${nz(RN.diff, 3)})`,
        <>{`loss ${nz(RN.loss, 3)} → `}{sp(COL.grn, nz(RN.loss1, 3))}</>, <>{`NDCG of all 8: ${nz(NDCG0, 3)} → `}{sp(COL.grn, nz(RN.ndcg1, 3))}</>, `one pair; in all: ${PAIRS.length} pairs, ${PAIRS_WRONG} wrong`]} />
    </group>
  );
}
export function RankNetMovie() {
  return <Mv<R4> keys={['hand', 'update']} dur={{ hand: 8.2, update: 8.2 }}
    cap={{ hand: '1 · One pair: probability, loss, push', update: '2 · The push moves the four weights' }} names={{ hand: '1 one pair', update: '2 update' }}
    render={(k) => (k === 'hand' ? <R4Hand /> : <R4Update />)} />;
}

/* ================= 5. LambdaRank ================= */
type L5 = 'swap' | 'pairs';
const o8 = ORD0.map((i) => `d${i + 1}`), l8 = ORD0.map((i) => LAB[i]);
const dd = (p: number) => 1 / disc(p);
function L5Swap() {
  const t = useSceneTime(), up = upto(t, T8);
  const rx = (i: number) => -4.75 + i * 0.66 + 0.02;
  return (
    <group>
      <Label position={[-4.75, 1.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">current order (BM25); number under = label</Label>
      <Strip y={0.9} items={o8} mark={(i) => String(i + 1)} fills={(i) => labFill(l8[i])} edges={(i) => labEdge(l8[i])} sub={(i) => String(l8[i])} />
      {up >= 1 && <Outline x={rx(0)} y={0.62} w={1.3} h={0.56} color={COL.org} width={3.2} z={0.2} />}
      {up >= 5 && <Outline x={rx(5)} y={0.62} w={1.3} h={0.56} color={COL.blu} width={3.2} z={0.2} />}
      {up >= 3 && <Label position={[-4.75, 0.05, 0.1]} size={0.13} color={COL.org} anchorX="left">{`swap ranks 1, 2: ΔNDCG ${nz(SW_TOP.d, 3)}`}</Label>}
      {up >= 6 && <Label position={[-4.75, -0.3, 0.1]} size={0.13} color={COL.blu} anchorX="left">{`swap ranks 6, 7: ΔNDCG ${nz(SW_LOW.d, 4)}`}</Label>}
      {up >= 7 && <Label position={[-4.75, -0.95, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`same score gap, same RankNet push ${nz(SW_TOP.rho, 3)}; ${nz(SW_TOP.d / SW_LOW.d, 0)}× different weight`}</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="ΔNDCG of one swap" times={T8} rows={[
        `swap d1 (rank ${POS0[0]}) and d2 (rank ${POS0[1]})`, `gains ${gain(LAB[0])} and ${gain(LAB[1])}; 1/log2: ${nz(dd(2), 3)}, ${nz(dd(1), 3)}`, `ΔDCG = ${gain(3) - gain(1)} × ${nz(Math.abs(dd(2) - dd(1)), 3)} = ${nz(SW_TOP.d * IDCG, 3)}`,
        <>{`ΔNDCG = ${nz(SW_TOP.d * IDCG, 3)} / ${nz(IDCG, 3)} = `}{sp(COL.org, nz(SW_TOP.d, 3))}</>, `λ = ${nz(SW_TOP.rho, 3)} × ${nz(SW_TOP.d, 3)} = ${nz(SW_TOP.lam, 4)}`,
        `swap d7 (rank 7), d6 (rank 6): gains 1, 0`, `ΔNDCG = ${nz(SW_LOW.d * IDCG, 4)} / ${nz(IDCG, 3)} = ${nz(SW_LOW.d, 4)}`, <>{`λ = ${nz(SW_LOW.rho, 3)} × ${nz(SW_LOW.d, 4)} = `}{sp(COL.blu, nz(SW_LOW.lam, 4))}</>]} />
    </group>
  );
}
function L5Pairs() {
  const t = useSceneTime(), n = Math.min(WRONG_PAIRS.length, Math.floor(Math.max(0, t - 0.4) / 0.6) + 1);
  return (
    <group>
      <Label position={[-4.75, 1.7, 0.1]} size={0.12} color="#94a3b8" anchorX="left">grey: RankNet push</Label>
      <Label position={[-2.9, 1.7, 0.1]} size={0.12} color={COL.org} anchorX="left">orange: push × ΔNDCG (LambdaRank)</Label>
      {WRONG_PAIRS.map((p, k) => k < n && (
        <group key={k}>
          <Label position={[-4.75, 1.2 - k * 0.5, 0.1]} size={0.12} anchorX="left">{`d${p.i + 1} over d${p.j + 1}`}</Label>
          <Hbar x0={-3.6} y={1.32 - k * 0.5} len={p.rho * 3.6} h={0.14} color="#cbd5e1" text={nz(p.rho, 3)} />
          <Hbar x0={-3.6} y={1.08 - k * 0.5} len={p.lam * 14} h={0.14} color={COL.org} text={nz(p.lam, 4)} />
        </group>
      ))}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="six misordered pairs" times={[0.4, 1.4, 2.4, 3.4, 4.2, 5.0, 5.8, 6.6]} rows={[
        'pair: relevant doc scores lower', `RankNet push: ${nz(Math.min(...WRONG_PAIRS.map((p) => p.rho)), 3)} to ${nz(Math.max(...WRONG_PAIRS.map((p) => p.rho)), 3)}`, 'almost the same for all six',
        `biggest: d3 over d2, ${nz(WRONG_PAIRS[0].lam, 4)}`, `smallest: d7 over d6, ${nz(WRONG_PAIRS[5].lam, 4)}`, 'per doc: add all its λ',
        <>{`d1 ${sgn(LAM_DOC[0], 3)}, d2 ${sgn(LAM_DOC[1], 3)}, d3 ${sgn(LAM_DOC[2], 3)}`}</>, 'these 8 numbers train the trees']} />
    </group>
  );
}
export function LambdaMovie() {
  return <Mv<L5> keys={['swap', 'pairs']} dur={{ swap: 8.2, pairs: 8.0 }}
    cap={{ swap: '1 · How much NDCG would one swap change?', pairs: '2 · Push × NDCG change, for every misordered pair' }} names={{ swap: '1 one swap', pairs: '2 six pairs' }}
    render={(k) => (k === 'swap' ? <L5Swap /> : <L5Pairs />)} />;
}

/* ================= 6. one tree on the lambdas ================= */
type T6 = 'split' | 'leaf';
const LX = -2.2, LS = 5.0, ROW = 0.34;
const hl = BEST.left.reduce((a, k) => a + HES_DOC[k], 0), hr = BEST.right.reduce((a, k) => a + HES_DOC[k], 0);
const nameF = (f: number) => FEAT[f];
function T6Split() {
  const t = useSceneTime(), up = upto(t, T8);
  const cut = up >= 5;
  return (
    <group>
      <Label position={[-4.75, 1.62, 0.1]} size={0.12} color={COL.slate} anchorX="left">target for each doc: its λ (sum over its pairs); title share in grey</Label>
      {DOCS.map((d, k) => {
        const y = 1.2 - k * ROW, left = BEST.left.includes(k);
        return (
          <group key={d.id}>
            {cut && <Cell x={-4.75 + 0.3} y={y} w={0.62} h={ROW} fill={left ? '#dbeafe' : '#ffedd5'} />}
            <Label position={[-4.75 + 0.3, y, 0.1]} size={0.13}>{d.id}</Label>
            <Label position={[-3.9, y, 0.1]} size={0.11} color={COL.slate} anchorX="left">{nz(X[k][1], 2)}</Label>
            <Hbar x0={LX + (LAM_DOC[k] < 0 ? LAM_DOC[k] * LS : 0)} y={y} len={Math.abs(LAM_DOC[k]) * LS} h={0.2} color={LAM_DOC[k] >= 0 ? COL.org : COL.blu} text={sgn(LAM_DOC[k], 3)} />
          </group>
        );
      })}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="pick the best split" times={T8} rows={[
        `no split: SSE of the 8 λ = ${nz(SSE_ALL, 3)}`, `${nameF(CAND[1].f)} ≤ ${nz(CAND[1].thr, 3)}: SSE ${nz(CAND[1].sse, 3)}`, `${nameF(CAND[0].f)} ≤ ${nz(CAND[0].thr, 2)}: SSE ${nz(CAND[0].sse, 4)}`,
        <>{`${nameF(BEST.f)} ≤ ${nz(BEST.thr, 3)}: SSE `}{sp(COL.grn, nz(BEST.sse, 4))}</>, `${ALL_SPLITS.length} candidate splits tried`, `right {d1, d3}: Σλ = ${sgn(BEST.lr, 3)}`, `left, the other six: Σλ = ${sgn(BEST.ll, 3)}`, 'lowest SSE wins']} />
    </group>
  );
}
const ord1 = TREE.ord1.map((i) => `d${i + 1}`), l1 = TREE.ord1.map((i) => LAB[i]);
function T6Leaf() {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <Label position={[-4.75, 1.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">before: BM25 order</Label>
      <Strip y={1.0} items={o8} fills={(i) => labFill(l8[i])} edges={(i) => labEdge(l8[i])} sub={(i) => nz(S0[ORD0[i]], 2)} />
      {up >= 6 && <Label position={[-4.75, 0.2, 0.1]} size={0.12} color={COL.slate} anchorX="left">after one tree: new scores (number)</Label>}
      {up >= 6 && <Strip y={-0.3} items={ord1} fills={(i) => labFill(l1[i])} edges={(i) => labEdge(l1[i])} sub={(i) => nz(TREE.S1[TREE.ord1[i]], 2)} subColor={COL.grn} />}
      {up >= 7 && <Label position={[-4.75, -1.2, 0.1]} size={0.13} color={COL.org} anchorX="left">{`NDCG ${nz(NDCG0, 3)} → ${nz(TREE.ndcg1, 3)} after one tree; more trees repeat this`}</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="leaf values, then the step" times={T8} rows={[
        `right leaf: Σλ ${nz(BEST.lr, 3)}, Σh ${nz(hr, 3)}`, <>{`γ = ${nz(BEST.lr, 3)} / ${nz(hr, 3)} = `}{sp(COL.org, nz(BEST.gr, 3))}</>, `left leaf: ${nz(BEST.ll, 3)} / ${nz(hl, 3)} = ${nz(BEST.gl, 3)}`,
        `step size ν = ${NU_HAND} (large, to see it)`, `d1: ${nz(S0[0], 3)} + ${NU_HAND} × ${nz(BEST.gr, 3)} = ${nz(TREE.S1[0], 3)}`, `d4: ${nz(S0[3], 3)} + ${NU_HAND} × ${nz(BEST.gl, 3)} = ${nz(TREE.S1[3], 3)}`,
        <>{`NDCG ${nz(NDCG0, 3)} → `}{sp(COL.grn, nz(TREE.ndcg1, 3))}</>, 'recompute λ, grow the next tree']} />
    </group>
  );
}
export function TreeMovie() {
  return <Mv<T6> keys={['split', 'leaf']} dur={{ split: 8.2, leaf: 8.2 }}
    cap={{ split: '1 · Fit a tree to the lambdas: choose a split', leaf: '2 · Leaf values move the scores' }} names={{ split: '1 split', leaf: '2 leaf values' }}
    render={(k) => (k === 'split' ? <T6Split /> : <T6Leaf />)} />;
}
