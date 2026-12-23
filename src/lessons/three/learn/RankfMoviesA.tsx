/**
 * Ranking-fundamentals story movies, part 1: the three stages, PageRank as a quality feature, relevance labels, precision and recall at k.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: rankfStoryData.ts.
 */
import { BIN, BOOST, CANDS, CHEAP_ORDER, CUT, FINAL_SCORE, FRESH, HITS, K_CAND, LAB, N, P_AT, PR, PR_D, PR_EDGES, QUERY, RANKED, R_AT, SCORED, TOTAL_REL, byId, n2, n3, nz } from './rankfStoryData';
import { Arr, Axes, COL, CX, Dot, Label, Mv, Node, Outline, Poly, R, Seg, StepCard, Strip, labEdge, labFill, sp, upto, useSceneTime, type Bx } from './RankfKit';

const T8 = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7];
const w10 = 0.62, x10 = -4.75;

/* ================= 1. three stages ================= */
type S1 = 'cand' | 'score' | 'pipe';
function S1Cand() {
  const t = useSceneTime(), up = upto(t, T8), cutOn = up >= 3;
  const ids = CHEAP_ORDER.map((d) => d.id), xcut = x10 + K_CAND * w10;
  return (
    <group>
      <Label position={[-4.75, 1.3, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`query: “${QUERY}”`}</Label>
      <Label position={[-4.75, 1.08, 0.1]} size={0.12} color={COL.slate} anchorX="left">ten documents, sorted by the cheap score</Label>
      <Strip y={0.35} x0={x10} w={w10} items={ids} sub={(i) => nz(CHEAP_ORDER[i].cheap, 1)} mark={(i) => String(i + 1)}
        fills={(i) => (cutOn && i >= K_CAND ? '#fee2e2' : '#ffffff')} edges={(i) => (cutOn && i >= K_CAND ? COL.red : '#64748b')} />
      {cutOn && <Seg a={[xcut, -0.25]} b={[xcut, 0.95]} color={COL.red} width={2.5} dashed />}
      {cutOn && <Label position={[xcut - 1.2, -0.62, 0.1]} size={0.13} color={COL.grn}>kept: top 8 go on to scoring</Label>}
      {cutOn && <Label position={[xcut + 0.55, -0.62, 0.1]} size={0.13} color={COL.red}>cut</Label>}
      <Label position={[-4.75, -1.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">above: rank; below: cheap score (made up)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="stage 1: candidate generation" times={T8} rows={[
        'cheap score = word match only', 'sort all 10 by it', `keep the top K = ${K_CAND}`,
        <>{'d5 9.1, d3 8.7, d7 8.2, d1 7.9 …'}</>,
        <>{sp(COL.red, `${CUT[0].id} ${nz(CUT[0].cheap, 1)}`)}{' is 9th: cut'}</>,
        <>{sp(COL.red, `${CUT[1].id} ${nz(CUT[1].cheap, 1)}`)}{' is 10th: cut'}</>,
        <>{`but ${CUT[0].id} was relevant (label ${byId(CUT[0].id).label})`}</>,
        `ceiling: ${TOTAL_REL - 1} of ${TOTAL_REL} = ${nz((TOTAL_REL - 1) / TOTAL_REL)}`]} />
    </group>
  );
}
const ids8 = CANDS.map((d) => d.id), mod8 = SCORED.map((d) => d.id), fin8 = RANKED.map((d) => d.id);
function S1Score() {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <Label position={[-4.75, 1.55, 0.1]} size={0.12} color={COL.slate} anchorX="left">kept 8, in cheap order (number = cheap score)</Label>
      <Strip y={1.1} items={ids8} sub={(i) => nz(CANDS[i].cheap, 1)} />
      {up >= 1 && <Label position={[-4.75, 0.38, 0.1]} size={0.12} color={COL.slate} anchorX="left">stage 2: sorted by the model score (number)</Label>}
      {up >= 2 && <Strip y={-0.05} items={mod8} sub={(i) => nz(SCORED[i].model!, 1)} subColor={COL.blu} />}
      {up >= 4 && <Label position={[-4.75, -0.78, 0.1]} size={0.12} color={COL.slate} anchorX="left">stage 3: re-rank rule, fresh pages get +0.5</Label>}
      {up >= 4 && <Strip y={-1.25} items={fin8} sub={(i) => nz(FINAL_SCORE(RANKED[i]), 1)} subColor={(i) => (RANKED[i].id === FRESH ? COL.org : COL.blu)}
        edges={(i) => (RANKED[i].id === FRESH ? COL.org : '#64748b')} fills={(i) => (RANKED[i].id === FRESH ? '#ffedd5' : '#ffffff')} />}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="stages 2 and 3, scored" times={T8} rows={[
        'model reads query + doc together', 'scores: d3 2.4, d5 2.1, d7 1.5 …', 'sort by model score: d3 first',
        'then a business rule, re-rank:', <>{`d5 is fresh: 2.1 + ${BOOST} = `}{sp(COL.org, nz(FINAL_SCORE(byId(FRESH)), 1))}</>,
        `d3 stays ${nz(byId('d3').model!, 1)}`, <>{`2.6 > 2.4: d5 moves to rank 1`}</>, 'list we score next: d5 d3 d7 d1 …']} />
    </group>
  );
}
function S1Pipe() {
  const t = useSceneTime(), up = upto(t, [0.4, 1.4, 2.4, 3.4, 4.4, 5.4]);
  const bx = [-3.7, -1.55, 0.6], names = ['candidate generation', 'scoring', 're-rank'], subs = ['cheap, sees every doc', 'heavier model', 'rules, diversity'], ct = ['all docs → ~100s', '100s → ~10s', 'the page shown'];
  return (
    <group>
      {bx.map((x, i) => up > i && (
        <group key={i}>
          <Node x={x} y={0.6} w={1.85} h={0.8} label={names[i]} color={[COL.blu, COL.grn, COL.vio][i]} fill="#ffffff" size={0.14} lcolor={COL.ink} />
          <Label position={[x, 0.05, 0.1]} size={0.12} color={COL.slate}>{subs[i]}</Label>
          <Label position={[x, -0.3, 0.1]} size={0.12} color={COL.org}>{ct[i]}</Label>
          {i < 2 && <Arr a={[x + 0.95, 0.6]} b={[x + 1.2, 0.6]} color={COL.slate} width={2} />}
        </group>
      ))}
      <Label position={[-4.75, -1.15, 0.1]} size={0.12} color={COL.slate} anchorX="left">illustrative sizes at web scale; in our toy it is 10 → 8 → 8</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="why three stages" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4]} rows={[
        'stage 1 must be cheap: it sees everything', 'stage 2 can be slow: it sees few', 'stage 3 applies rules the model lacks',
        'a doc cut in stage 1 can never return', 'so stage 1 is judged by recall', 'stages 2, 3 judged by order (next steps)']} />
    </group>
  );
}
export function StagesMovie() {
  return <Mv<S1> keys={['cand', 'score', 'pipe']} dur={{ cand: 8.2, score: 8.2, pipe: 7.0 }}
    cap={{ cand: '1 · Stage 1: keep the top 8 of 10 by a cheap score', score: '2 · Stages 2 and 3: model score, then re-rank', pipe: '3 · The general pipeline' }}
    names={{ cand: '1 candidates', score: '2 score, re-rank', pipe: '3 pipeline' }} render={(k) => (k === 'cand' ? <S1Cand /> : k === 'score' ? <S1Score /> : <S1Pipe />)} />;
}

/* ================= 2. PageRank ================= */
type P2 = 'hand' | 'graph';
const NP: [number, number][] = [[-3.7, 0.9], [-1.3, 0.9], [-2.5, -1.0], [-0.2, -1.0]];
const PN = ['A', 'B', 'C', 'D'];
function PrGraph({ p, label }: { p: number[]; label: boolean }) {
  return (
    <group>
      {PR_EDGES.map(([a, b], i) => {
        const dx = NP[b][0] - NP[a][0], dy = NP[b][1] - NP[a][1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, r = 0.4;
        const two = PR_EDGES.some(([c, d]) => c === b && d === a), o = two ? 0.09 : 0, ox = -uy * o, oy = ux * o;
        return <Arr key={i} a={[NP[a][0] + ux * r + ox, NP[a][1] + uy * r + oy]} b={[NP[b][0] - ux * r + ox, NP[b][1] - uy * r + oy]} color="#94a3b8" width={2} />;
      })}
      {NP.map(([x, y], i) => (
        <group key={i}>
          <Dot p={[x, y]} r={0.12 + Math.sqrt(p[i]) * 0.45} color={['#bfdbfe', '#fed7aa', '#bbf7d0', '#e9d5ff'][i]} z={0.1} />
          <Label position={[x, y, 0.2]} size={0.17} color={COL.ink}>{PN[i]}</Label>
          {label && <Label position={[x + (i % 2 === 0 ? -1 : 1) * (0.2 + Math.sqrt(p[i]) * 0.45), y, 0.2]} size={0.13} color={COL.ink} anchorX={i % 2 === 0 ? 'right' : 'left'}>{n3(p[i])}</Label>}
        </group>
      ))}
    </group>
  );
}
function P2Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  const p0 = [0.25, 0.25, 0.25, 0.25];
  return (
    <group>
      <PrGraph p={up >= 7 ? PR.hist[1] : p0} label />
      <Label position={[-4.75, -1.8, 0.1]} size={0.12} color={COL.slate} anchorX="left">circle size and number = rank; arrows = links</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="PageRank of C, round 1" times={T8} rows={[
        `all start at 0.25, d = ${PR_D}`, 'C is linked from A, B and D', <>{'A gives 0.25 / 2 = '}{sp(COL.blu, '0.125')}{' (A has 2 links)'}</>,
        'B gives 0.25 / 1 = 0.25', 'D gives 0.25 / 1 = 0.25', 'sum of shares = 0.625',
        `PR(C) = 0.15/4 + ${PR_D} × 0.625`, <>{'      = 0.0375 + 0.53125 = '}{sp(COL.grn, nz(PR.c1, 5))}</>]} />
    </group>
  );
}
function P2Graph() {
  const t = useSceneTime(), k = Math.min(60, Math.floor(Math.min(1, Math.max(0, (t - 0.3) / 4.5)) ** 1.5 * 61));
  return (
    <group>
      <PrGraph p={PR.hist[k]} label />
      <Label position={[-4.75, -1.75, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`round ${k} of 60: repeat the same sum for every page`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="after many rounds" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4]} rows={[
        `A ${n3(PR.final[0])}   B ${n3(PR.final[1])}`, `C ${n3(PR.final[2])}   D ${n3(PR.final[3])}`, 'D has no in-links: teleport floor only',
        'PageRank = authority of a page,', 'not relevance to this query', 'so it is one feature in stage 2 (step 1)']} />
    </group>
  );
}
export function PageRankMovie() {
  return <Mv<P2> keys={['hand', 'graph']} dur={{ hand: 8.2, graph: 7.0 }}
    cap={{ hand: '1 · One round of PageRank for page C', graph: '2 · Repeat until the ranks settle' }} names={{ hand: '1 one round', graph: '2 settle' }}
    render={(k) => (k === 'hand' ? <P2Hand /> : <P2Graph />)} />;
}

/* ================= 3. relevance labels ================= */
type L3 = 'grades' | 'binary';
function L3Scene({ bin }: { bin: boolean }) {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <Label position={[-4.75, 1.25, 0.1]} size={0.13} color={COL.slate} anchorX="left">the list the system returned (number above = rank, below = label)</Label>
      <Strip y={0.5} items={fin8} mark={(i) => String(i + 1)} sub={(i) => String(bin ? BIN[i] : LAB[i])}
        subColor={(i) => (bin ? (BIN[i] ? COL.grn : COL.slate) : labEdge(LAB[i]))}
        fills={(i) => labFill(bin ? Math.min(BIN[i] * 2, 3) : LAB[i])} edges={(i) => labEdge(bin ? BIN[i] * 2 : LAB[i])} />
      <Node x={-3.9} y={-0.9} w={1.5} h={0.55} label="d9: not retrieved" color={COL.red} fill="#fee2e2" size={0.12} lcolor={COL.ink} op={up >= 6 ? 1 : 0.0} />
      {up >= 6 && <Label position={[-2.4, -0.9, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`label ${byId('d9').label}: relevant, never shown`}</Label>}
      {bin ? (
        <StepCard position={[CX, 0.1, 0]} tone="green" title="binary: relevant or not" times={T8} rows={[
          'relevant if label ≥ 1', `list: ${BIN.join(' ')}`, `${BIN.reduce((a, b) => a + b, 0)} relevant in the list`, `+ d9, missed: R = ${TOTAL_REL} in all`,
          'P, R, MRR, AP use this', 'NDCG keeps the 0 to 3 grades', 'labels: editors, or clicks (steps 9, 10)', 'both are noisy: fix the labels first']} />
      ) : (
        <StepCard position={[CX, 0.1, 0]} tone="green" title="graded labels, 0 to 3" times={T8} rows={[
          '0 = off topic', '1 = related, weak', '2 = good answer', '3 = exactly what was wanted',
          `list: ${LAB.join(' ')}`, 'one judgement per (query, doc)', `d9 has label ${byId('d9').label} but was cut`, 'it still counts in recall']} />
      )}
    </group>
  );
}
export function LabelsMovie() {
  return <Mv<L3> keys={['grades', 'binary']} dur={{ grades: 8.2, binary: 8.2 }}
    cap={{ grades: '1 · One list, each result judged 0 to 3', binary: '2 · The same list as relevant or not' }} names={{ grades: '1 graded', binary: '2 binary' }}
    render={(k) => <L3Scene bin={k === 'binary'} />} />;
}

/* ================= 4. precision and recall at k ================= */
type K4 = 'hand' | 'curve';
const BK: Bx = { x0: -4.5, y0: -1.2, w: 5.6, h: 2.5, xr: [0.5, 8.5], yr: [0, 1.05] };
const bxk = (v: number) => BK.x0 + ((v - 0.5) / 8) * BK.w, byk = (v: number) => BK.y0 + (v / 1.05) * BK.h;
function K4Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  const k = up >= 7 ? 8 : up >= 6 ? 5 : 3;
  return (
    <group>
      <Label position={[-4.75, 1.25, 0.1]} size={0.13} color={COL.slate} anchorX="left">green = relevant in the list; orange frame = the top k we look at</Label>
      <Strip y={0.5} items={fin8} mark={(i) => String(i + 1)} fills={(i) => (BIN[i] ? '#bbf7d0' : '#f1f5f9')} edges={(i) => (BIN[i] ? '#16a34a' : '#94a3b8')} />
      {up >= 2 && <Outline x={-4.75} y={0.18} w={k * 0.66} h={0.64} color={COL.org} width={3.2} z={0.2} />}
      <Label position={[-4.75, -0.75, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`R = ${TOTAL_REL} relevant exist in all, 4 of them in this list, 1 (d9) missed`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="precision and recall at k" times={T8} rows={[
        `relevant = 1: ${BIN.join(' ')}`, 'k = 3: top three are 0 1 0', <>{'hits in top 3: 1 of 3'}</>,
        <>{'P@3 = 1/3 = '}{sp(COL.blu, n3(P_AT[2]))}</>, <>{`R@3 = 1/${TOTAL_REL} = `}{sp(COL.grn, n2(R_AT[2]))}</>,
        <>{`k = 5: P@5 = ${HITS[4]}/5, R@5 = ${HITS[4]}/${TOTAL_REL}`}</>, `k = 8: P@8 = ${HITS[7]}/8 = ${n2(P_AT[7])}`, `R@8 = ${HITS[7]}/${TOTAL_REL} = ${n2(R_AT[7])}`]} />
    </group>
  );
}
function K4Curve() {
  const t = useSceneTime(), n = Math.min(N, Math.floor(Math.max(0, t - 0.4) / 0.55) + 1);
  return (
    <group>
      <Axes b={BK} title="P@k and R@k for k = 1 … 8" xl="k, how many results we look at" xt={[1, 2, 3, 4, 5, 6, 7, 8]} yt={[0, 0.5, 1]} ts={0.11}>
        <Poly b={BK} xy={P_AT.slice(0, n).map((v, i) => [i + 1, v] as [number, number])} color={COL.blu} width={3} />
        <Poly b={BK} xy={R_AT.slice(0, n).map((v, i) => [i + 1, v] as [number, number])} color={COL.grn} width={3} />
        {P_AT.slice(0, n).map((v, i) => <Dot key={`p${i}`} p={[bxk(i + 1), byk(v)]} r={0.05} color={COL.blu} z={0.1} />)}
        {R_AT.slice(0, n).map((v, i) => <Dot key={`r${i}`} p={[bxk(i + 1), byk(v)]} r={0.05} color={COL.grn} z={0.1} />)}
        <R x={bxk(8) - 0.01} y={byk(0.8) - 0.01} w={0.02} h={0.02} color={COL.red} z={0.1} />
      </Axes>
      <Label position={[-1.6, 1.05, 0.2]} size={0.13} color={COL.blu}>precision</Label>
      <Label position={[-3.0, -0.55, 0.2]} size={0.13} color={COL.grn}>recall</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="read the two curves" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4]} rows={[
        'precision: share of shown that is good', 'recall: share of all good that is shown', 'recall never falls as k grows',
        'precision wobbles up and down', `recall tops out at ${n2(R_AT[7])}: d9 never retrieved`, 'neither sees order inside the top k']} />
    </group>
  );
}
export function PrecRecMovie() {
  return <Mv<K4> keys={['hand', 'curve']} dur={{ hand: 8.2, curve: 7.0 }}
    cap={{ hand: '1 · Precision@3, recall@3, then k = 5 and 8', curve: '2 · Every k at once' }} names={{ hand: '1 by hand', curve: '2 all k' }}
    render={(k) => (k === 'hand' ? <K4Hand /> : <K4Curve />)} />;
}
