/**
 * Learning to rank as ONE continuous story (rankStoryData.ts), same pattern as MetricsStory / RecStory:
 *  0 nine queries of eight graded documents → 1 one query's candidates as cards, sorted by grade → 2 DCG worked out position by position.
 * Plus stand-alone movies: the ranking metrics, pointwise / RankNet / LambdaRank / ListNet training (cards re-order epoch by epoch),
 * why pointwise errors mislead, the cost of a swap (ΔNDCG), click position bias, two-stage retrieval and online testing.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, Frame, Pills, Poly, type Box } from './ml1Plot';
import {
  apOf, BASE, BASE_MEAN, BASE_MEAN_TEST, BASE_MEAN_TRAIN, BIAS, docsOf, EPOCHS, exam, FINAL, GRADE_COUNT, GRADE_NAME, IDEAL_ORDER,
  LAMBDA_W, LIST_Q, METHODS, METHOD_NAME, NQ, ND, ONLINE, orderAt, QUERIES, rrOf, RUNS, SAME_MSE, SNAP, STAGES, SWAPS, TEST_Q, TRAIN_Q, TWO, WORK, WORK_Q,
  gain, disc, idcg, type Doc, type Method,
} from './rankStoryData';

const INK = '#0f172a', SLATE = '#64748b', GOOD = '#16a34a', BAD = '#dc2626', AMB = '#f59e0b', CURVE = '#7c3aed', BLUE = '#2563eb', ORANGE = '#ea580c';
const GC = ['#94a3b8', '#38bdf8', '#f59e0b', '#16a34a'];
const MC: Record<Method, string> = { point: '#94a3b8', ranknet: BLUE, lambda: ORANGE, listnet: GOOD };
const pct = (v: number) => `${Math.round(v * 100)}%`, f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);

const Readout = ({ lines, p = [1.5, 2.1, 0], size = 0.112, gap = 0.27 }: { lines: [string, string][]; p?: Vec3; size?: number; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const GradeLegend = ({ p }: { p: Vec3 }) => (
  <group position={p}>
    {[0, 1, 2, 3].map((g) => (
      <group key={g} position={[g * 1.75, 0, 0]}>
        <mesh><planeGeometry args={[0.2, 0.2]} /><meshBasicMaterial color={GC[g]} /></mesh>
        <Label position={[0.16, 0, 0]} size={0.095} color={SLATE} anchorX="left">{`${g} ${GRADE_NAME[g]}`}</Label>
      </group>
    ))}
  </group>
);

/* ---------- a document card in a ranked column ---------- */
const rowY = (r: number) => 1.8 - r * 0.5;
const ranksOf = (order: number[]) => { const r = new Array(order.length).fill(0); order.forEach((k, i) => { r[k] = i; }); return r; };
const mixRanks = (a: number[], b: number[], u: number) => a.map((v, i) => lerp(v, b[i], u));
function Card({ d, y, x = 0, w = 3.7, feat = true, ring = false, dim = false, pos, extra }: { d: Doc; y: number; x?: number; w?: number; feat?: boolean; ring?: boolean; dim?: boolean; pos?: number; extra?: string }) {
  return (
    <group position={[x, y, 0.02]} scale={dim ? 0.94 : 1}>
      <mesh><planeGeometry args={[w, 0.42]} /><meshStandardMaterial color={dim ? '#f1f5f9' : '#f8fafc'} /><Edges color={ring ? AMB : GC[d.rel]} /></mesh>
      <mesh position={[-w / 2 + 0.07, 0, 0.01]}><planeGeometry args={[0.14, 0.42]} /><meshBasicMaterial color={GC[d.rel]} /></mesh>
      <Label position={[-w / 2 + 0.22, 0, 0.03]} size={0.13} color={INK} anchorX="left">{`doc ${d.name}`}</Label>
      {feat && <Label position={[-w / 2 + 0.95, 0, 0.03]} size={0.093} color={SLATE} anchorX="left">{`t ${f2(d.x[0])}  f ${f2(d.x[1])}  p ${f2(d.x[2])}`}</Label>}
      {extra && <Label position={[-w / 2 + 0.95, 0, 0.03]} size={0.1} color={SLATE} anchorX="left">{extra}</Label>}
      <Label position={[w / 2 - 0.1, 0, 0.03]} size={0.13} color={INK} anchorX="right">{`rel ${d.rel}`}</Label>
      {pos !== undefined && <Label position={[-w / 2 - 0.14, 0, 0.03]} size={0.12} color={ring ? '#b45309' : SLATE} anchorX="right">{String(pos)}</Label>}
    </group>
  );
}
function Column({ q, ranks, x = -2.7, w = 3.7, feat = true, ringK = [], dimFrom = 99, extras, numbers = true }: { q: number; ranks: number[]; x?: number; w?: number; feat?: boolean; ringK?: number[]; dimFrom?: number; extras?: string[]; numbers?: boolean }) {
  return (
    <group>
      {docsOf(q).map((d) => <Card key={d.id} d={d} x={x} w={w} y={rowY(ranks[d.k])} feat={feat} ring={ringK.includes(d.k)} dim={Math.round(ranks[d.k]) >= dimFrom} pos={numbers ? Math.round(ranks[d.k]) + 1 : undefined} extra={extras?.[d.k]} />)}
    </group>
  );
}

/* ---------- the story: nine queries → one query's cards → DCG by hand ---------- */
const CAPS = [
  'Nine queries, eight candidate documents each; a person graded every document from 0 to 3',
  'One query: eight candidates, each with three features and a grade. Sorted by grade, they form the perfect order',
  'DCG: each position adds gain divided by a discount, so the top counts the most',
];
const DUR = [5.2, 5.2, 9.0];
const RAW = Array.from({ length: ND }, (_, i) => i);
function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  if (phase === 0) {
    const qx = (q: number) => -4.2 + q * 1.05;
    return (
      <group>
        {QUERIES.map((qs, q) => {
          const s = ease(seg(t, 0.2 + q * 0.28, 0.7 + q * 0.28));
          return (
            <group key={q}>
              <Label position={[qx(q), 2.05, 0]} size={0.082} color={q < 6 ? INK : '#b45309'} maxWidth={0.98}>{qs}</Label>
              {docsOf(q).map((d) => (
                <group key={d.id} position={[qx(q), 1.5 - d.k * 0.36, 0]} scale={s}>
                  <mesh><planeGeometry args={[0.46, 0.3]} /><meshBasicMaterial color={GC[d.rel]} /></mesh>
                  <Label position={[0, 0, 0.02]} size={0.12} color="#ffffff">{String(d.rel)}</Label>
                </group>
              ))}
            </group>
          );
        })}
        <Line points={[[qx(0) - 0.5, -1.55, 0], [qx(5) + 0.5, -1.55, 0]]} color={BLUE} lineWidth={2} />
        <Line points={[[qx(6) - 0.5, -1.55, 0], [qx(8) + 0.5, -1.55, 0]]} color={AMB} lineWidth={2} />
        <Label position={[(qx(0) + qx(5)) / 2, -1.76, 0]} size={0.1} color={BLUE}>learn from these 6 queries</Label>
        <Label position={[(qx(6) + qx(8)) / 2, -1.76, 0]} size={0.1} color="#b45309">held back for testing</Label>
        <GradeLegend p={[-4.6, -2.15, 0]} />
        {t > 2.6 && <Label position={[0, -2.45, 0]} size={0.105} color={INK}>{`${NQ} queries × ${ND} documents = ${NQ * ND} rows; grades: ${GRADE_COUNT.map((c, g) => `${c}×${g}`).join(', ')}. Each row also has 3 features.`}</Label>}
      </group>
    );
  }
  if (phase === 1) {
    const ideal = ranksOf(IDEAL_ORDER(WORK_Q)), u = ease(seg(t, 1.9, 3.9)), ranks = mixRanks(RAW, ideal, u);
    return (
      <group>
        <Label position={[-2.7, 2.35, 0]} size={0.13} color={INK}>{`query: "${QUERIES[WORK_Q]}"`}</Label>
        <Column q={WORK_Q} ranks={ranks} numbers={false} />
        <Readout p={[0.5, 1.8, 0]} lines={[
          ['each card = one candidate document', INK],
          ['text match, freshness, popularity: the 3 features', SLATE],
          ['rel = grade given by a person (0 to 3)', SLATE],
          ...(u > 0.9 ? [
            ['sorted by grade: this is the perfect order', GOOD],
            [`best first: ${IDEAL_ORDER(WORK_Q).map((k) => docsOf(WORK_Q)[k].rel).join(', ')}`, INK],
            ['a model never sees the grade, only the 3 features', BAD],
            ['its job: produce an order close to this one', INK],
          ] as [string, string][] : []),
        ]} />
        <GradeLegend p={[-4.6, -2.35, 0]} />
      </group>
    );
  }
  /* phase 2: DCG table */
  const cols = [-2.8, -2.3, -1.6, -0.1, 1.2, 2.1], ix = [3.7, 4.5, 5.4];
  const revealed = (i: number) => seg(t, 0.6 + i * 0.85, 1.2 + i * 0.85);
  const last = revealed(4), fin = seg(t, 5.6, 6.4);
  const cur = Math.min(4, Math.floor(Math.max(0, t - 0.6) / 0.85));
  return (
    <group>
      <Label position={[-3.9, 2.2, 0]} size={0.11} color={INK}>text-match order</Label>
      <Column q={WORK_Q} ranks={ranksOf(WORK.order)} x={-3.9} w={1.5} feat={false} ringK={t < 5.5 ? [WORK.order[cur]] : []} dimFrom={5} />
      {['pos', 'rel', 'gain 2^rel−1', '÷ log2(pos+1)', 'part', 'DCG so far'].map((h, i) => <Label key={h} position={[cols[i], 2.05, 0]} size={0.085} color={SLATE} anchorX="left">{h}</Label>)}
      {['best rel', 'part', 'ideal DCG'].map((h, i) => <Label key={h} position={[ix[i], 2.05, 0]} size={0.085} color={GOOD} anchorX="left">{h}</Label>)}
      {WORK.rows.map((r, i) => {
        const a = revealed(i), y = 1.65 - i * 0.4;
        return a > 0 && (
          <group key={i}>
            <Label position={[cols[0], y, 0]} size={0.115} color={INK} anchorX="left">{String(r.pos)}</Label>
            <Label position={[cols[1], y, 0]} size={0.115} color={INK} anchorX="left">{String(r.rel)}</Label>
            <Label position={[cols[2], y, 0]} size={0.115} color={INK} anchorX="left">{String(r.gain)}</Label>
            <Label position={[cols[3], y, 0]} size={0.115} color={INK} anchorX="left">{f3(r.disc)}</Label>
            <Label position={[cols[4], y, 0]} size={0.115} color={BLUE} anchorX="left">{f2(r.part)}</Label>
            <Label position={[cols[5], y, 0]} size={0.115} color={CURVE} anchorX="left">{f2(r.run)}</Label>
            <Label position={[ix[0], y, 0]} size={0.115} color={GOOD} anchorX="left">{String(r.irel)}</Label>
            <Label position={[ix[1], y, 0]} size={0.115} color={GOOD} anchorX="left">{f2(r.ipart)}</Label>
            <Label position={[ix[2], y, 0]} size={0.115} color={GOOD} anchorX="left">{f2(r.irun)}</Label>
          </group>
        );
      })}
      {last > 0.5 && fin < 1 && <Label position={[0.3, -0.5, 0]} size={0.105} color={SLATE}>{`position 1 weighs ${f2(disc(1))}, position 5 only ${f2(disc(5))}`}</Label>}
      {fin > 0.1 && <Readout p={[-2.75, -0.55, 0]} size={0.125} gap={0.33} lines={[
        [`DCG@5 = sum of the parts = ${f2(WORK.dcg)}`, BLUE],
        [`ideal DCG@5 (best order) = ${f2(WORK.idcg)}`, GOOD],
        [`NDCG@5 = ${f2(WORK.dcg)} / ${f2(WORK.idcg)} = ${f3(WORK.ndcg)}`, CURVE],
        ['1.0 would be the perfect order; 0 is the worst', SLATE],
      ]} />}
    </group>
  );
}
export function RankStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- ranking metrics: NDCG@5, MRR, MAP for every query under the text-match order ---------- */
type Meas = 'ndcg' | 'rr' | 'ap';
const MEAS_NAME: Record<Meas, string> = { ndcg: 'NDCG@5', rr: 'MRR (reciprocal rank)', ap: 'MAP (average precision)' };
function MetricsScene({ m }: { m: Meas }) {
  const t = useSceneTime(), y0 = -1.5, k = 2.9, s = ease(seg(t, 0.3, 1.8));
  const vals = BASE[m], mean = vals.reduce((a, v) => a + v, 0) / NQ;
  const order = WORK.order, ds = docsOf(WORK_Q), firstRel = order.findIndex((j) => ds[j].rel >= 2) + 1;
  const hitsAt: string[] = []; let hits = 0;
  order.forEach((j, p) => { if (ds[j].rel >= 2) { hits++; hitsAt.push(`${hits}/${p + 1}`); } });
  const lines: [string, string][] = m === 'ndcg' ? [
    [`query 1: DCG ${f2(WORK.dcg)} / ideal ${f2(WORK.idcg)} = ${f3(WORK.ndcg)}`, INK],
    ['graded labels, position discount, top 5 only', SLATE],
  ] : m === 'rr' ? [
    [`query 1: first good document (grade 2+) at position ${firstRel}`, INK],
    [`reciprocal rank = 1 / ${firstRel} = ${f2(rrOf(WORK_Q, order))}`, INK],
    ['only the first hit counts; the rest is ignored', SLATE],
  ] : [
    [`query 1: good documents (grade 2+) at positions: precision ${hitsAt.join(', ')}`, INK],
    [`average precision = mean of those = ${f3(apOf(WORK_Q, order))}`, INK],
    ['uses yes/no relevance; rewards finding every good one early', SLATE],
  ];
  return (
    <group>
      <Label position={[-1.3, 2.25, 0]} size={0.13} color={INK}>{`${MEAS_NAME[m]} of the text-match order, per query`}</Label>
      {vals.map((v, q) => <Bar3 key={q} x={-4.2 + q * 0.7} y0={y0} w={0.42} h={k * v * s} color={q < 6 ? BLUE : AMB} top={f2(v)} bottom={`q${q + 1}`} />)}
      <Readout p={[2.3, 1.7, 0]} size={0.1} gap={0.26} lines={[
        ...lines,
        [`mean over ${NQ} queries: ${f3(mean)}`, CURVE],
        [`train queries ${f3(TRAIN_Q.reduce((a, q) => a + vals[q], 0) / TRAIN_Q.length)}, held-out ${f3(TEST_Q.reduce((a, q) => a + vals[q], 0) / TEST_Q.length)}`, SLATE],
      ]} />
      <Label position={[-4.6, -2.3, 0]} size={0.09} color={SLATE} anchorX="left">blue = queries we learn from, orange = held-out queries; this is the order a plain text match gives</Label>
    </group>
  );
}
export function RankMetricsMovie() {
  const [m, setM] = useState<Meas>('ndcg');
  return (
    <Movie3D key={m} duration={3.0} once onEnd={nextOnEnd(m, startFirst<typeof m>(['ndcg', 'rr', 'ap'], 'ndcg'), setM)} camera={[0, 0, 10.6]} caption={() => 'The same eight-document lists scored three ways'}
      controls={<Pills label="Metric" opts={['ndcg', 'rr', 'ap'] as const} value={m} set={setM} name={(v) => MEAS_NAME[v]} />}>
      <MetricsScene m={m} />
    </Movie3D>
  );
}

/* ---------- training: cards re-order as the model improves ---------- */
const CH: Box = { x0: 0.75, y0: -1.75, w: 3.5, h: 2.35, xr: [0, EPOCHS], yr: [0, 1] };
const ep0 = (ef: number) => { const k = Math.min(SNAP.length - 2, Math.floor(ef)); return { k, f: Math.min(1, ef - k) }; };
function TrainScene({ method, dur }: { method: Method; dur: number }) {
  const t = useSceneTime(), ef = seg(t, 0.5, dur - 1.0) * (SNAP.length - 1), { k, f } = ep0(ef);
  const ranks = mixRanks(ranksOf(orderAt(method, WORK_Q, SNAP[k])), ranksOf(orderAt(method, WORK_Q, SNAP[k + 1])), ease(f));
  const ep = lerp(SNAP[k], SNAP[k + 1], f), e = Math.round(ep), run = RUNS[method];
  const pts = (arr: number[]) => arr.slice(0, e + 1).map((v, i) => [i, v] as [number, number]);
  const w = run.w[e], names = ['text', 'fresh', 'pop'];
  const lossName = method === 'point' ? 'squared error' : method === 'listnet' ? 'cross-entropy' : 'pair loss';
  return (
    <group>
      <Label position={[-2.7, 2.35, 0]} size={0.12} color={INK}>{`"${QUERIES[WORK_Q]}", ordered by the model`}</Label>
      <Column q={WORK_Q} ranks={ranks} x={-2.7} w={3.3} feat={false} extras={docsOf(WORK_Q).map((d) => `score ${(w[0] * d.x[0] + w[1] * d.x[1] + w[2] * d.x[2]).toFixed(2)}`)} />
      <Frame b={CH} title={METHOD_NAME[method]} xl="epoch" yl="" >
        {[0, 32, 64].map((v) => <Label key={v} position={[at(CH, v, 0)[0], CH.y0 - 0.12, 0]} size={0.085} color={SLATE}>{String(v)}</Label>)}
        {[0, 0.5, 1].map((v) => <Label key={v} position={[CH.x0 - 0.08, at(CH, 0, v)[1], 0]} size={0.085} color={SLATE} anchorX="right">{String(v)}</Label>)}
      </Frame>
      <Line points={[at(CH, 0, BASE_MEAN_TRAIN, 0.02), at(CH, EPOCHS, BASE_MEAN_TRAIN, 0.02)]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
      <Poly b={CH} xy={pts(run.pacc)} color={AMB} width={2.5} />
      <Poly b={CH} xy={pts(run.train)} color={MC[method]} width={3.2} />
      <Label position={[CH.x0 + CH.w - 0.05, at(CH, 0, BASE_MEAN_TRAIN)[1] + 0.1, 0.02]} size={0.075} color={SLATE} anchorX="right">text match only</Label>
      <Readout p={[0.75, 2.2, 0]} size={0.1} gap={0.25} lines={[
        [`epoch ${e}`, INK],
        [`NDCG@5 on the 6 training queries: ${f3(run.train[e])}`, MC[method]],
        [`pairs ordered correctly: ${pct(run.pacc[e])}`, '#b45309'],
        [`${lossName}: ${f3(run.loss[e])}`, SLATE],
        [`weights  ${names.map((n, i) => `${n} ${w[i].toFixed(2)}`).join('  ')}`, SLATE],
      ]} />
      {ep > EPOCHS - 1 && <Label position={[2.5, -2.2, 0]} size={0.1} color={INK}>{`held-out queries: NDCG@5 ${f3(run.test[EPOCHS])}`}</Label>}
    </group>
  );
}
export const RankTrainMovie = ({ method }: { method: Method }) => (
  <Movie3D key={method} duration={9.5} once camera={[0, 0, 10.6]} caption={() => `${METHOD_NAME[method]}: the order improves epoch by epoch`}><TrainScene method={method} dur={9.5} /></Movie3D>
);

/* ---------- same squared error, different damage ---------- */
function SameMseScene({ sc }: { sc: 'top' | 'bottom' }) {
  const t = useSceneTime(), S = SAME_MSE!, x = S[sc], ds = docsOf(WORK_Q), ideal = IDEAL_ORDER(WORK_Q);
  const pred = new Array(ND).fill(0); ideal.forEach((j) => { pred[j] = ds[j].rel; });
  pred[ideal[x.p]] = ds[ideal[x.p + 1]].rel; pred[ideal[x.p + 1]] = ds[ideal[x.p]].rel;
  const u = ease(seg(t, 1.2, 2.8)), ranks = mixRanks(ranksOf(ideal), ranksOf(x.order), u);
  const bars: { v: number; c: string; b: string }[] = [{ v: S.top.ndcg, c: BLUE, b: 'top wrong' }, { v: S.bottom.ndcg, c: ORANGE, b: 'bottom wrong' }];
  const s = ease(seg(t, 2.6, 3.8));
  return (
    <group>
      <Label position={[-2.7, 2.35, 0]} size={0.12} color={INK}>{`two predicted scores are swapped (${sc === 'top' ? 'the best two' : 'the weakest two'})`}</Label>
      <Column q={WORK_Q} ranks={ranks} x={-2.7} w={3.3} feat={false} ringK={[ideal[x.p], ideal[x.p + 1]]} extras={ds.map((_, k) => `predicted ${pred[k]}`)} />
      <Readout p={[0.5, 2.1, 0]} size={0.105} lines={[
        ['every other document is predicted exactly', SLATE],
        [`this scenario: mean squared error ${f2(x.mse)}`, INK],
        [`the other scenario: ${f2(sc === 'top' ? S.bottom.mse : S.top.mse)}  (identical)`, INK],
        ...(u > 0.9 ? [[`NDCG@5 after sorting: ${f3(x.ndcg)}`, sc === 'top' ? BLUE : ORANGE]] as [string, string][] : []),
      ]} />
      {bars.map((b, i) => <Bar3 key={i} x={1.5 + i * 1.5} y0={-1.9} w={0.7} h={2.1 * b.v * s} color={b.c} top={f3(b.v)} bottom={b.b} />)}
      <Label position={[2.25, -2.45, 0]} size={0.09} color={SLATE}>NDCG@5 of the two scenarios, same squared error</Label>
    </group>
  );
}
export function RankSameMseMovie() {
  const [sc, setSc] = useState<'top' | 'bottom'>('top');
  return (
    <Movie3D key={sc} duration={4.5} once onEnd={nextOnEnd(sc, startFirst<typeof sc>(['top', 'bottom'], 'top'), setSc)} camera={[0, 0, 10.6]} caption={() => 'Equal regression error, very different rankings'}
      controls={<Pills label="Where the error is" opts={['top', 'bottom'] as const} value={sc} set={setSc} name={(v) => (v === 'top' ? 'error at the top' : 'error at the bottom')} />}>
      <SameMseScene sc={sc} />
    </Movie3D>
  );
}

/* ---------- a swap and what it costs ---------- */
function SwapScene({ i }: { i: number }) {
  const t = useSceneTime(), sw = SWAPS[i], u = ease(seg(t, 0.8, 2.2));
  const ranks = ranksOf(WORK.order).slice(); const ra = sw.a - 1, rb = sw.b - 1;
  ranks[sw.da] = lerp(ra, rb, u); ranks[sw.db] = lerp(rb, ra, u);
  const D = (p: number) => (p <= 5 ? disc(p) : 0);
  const nowDcg = sw.before, newDcg = sw.after;
  return (
    <group>
      <Label position={[-2.9, 2.35, 0]} size={0.12} color={INK}>{`swap positions ${sw.a} and ${sw.b}`}</Label>
      <Column q={WORK_Q} ranks={ranks} x={-2.9} w={3.0} feat={false} ringK={[sw.da, sw.db]} dimFrom={5} />
      <Readout p={[-0.5, 1.9, 0]} size={0.105} gap={0.28} lines={[
        [`grades: ${sw.ra} at position ${sw.a}, ${sw.rb} at position ${sw.b}`, INK],
        [`gains: ${gain(sw.ra)} and ${gain(sw.rb)}`, INK],
        [`discounts: ${f3(D(sw.a))} and ${f3(D(sw.b))}  (0 beyond position 5)`, INK],
        ...(u > 0.9 ? [
          [`DCG@5 before ${f3(nowDcg)}, after ${f3(newDcg)}`, SLATE],
          [`change = ${f3(Math.abs(newDcg - nowDcg))}; divided by ideal ${f2(idcg(WORK_Q, 5))}`, SLATE],
          [`|ΔNDCG| = ${f3(sw.d)}`, sw.d > 0 ? CURVE : GOOD],
          [sw.d === 0 ? 'free swap: same grade, or both outside the top 5' : sw.dSigned > 0 ? 'this swap would help' : 'this swap would hurt', sw.d === 0 ? GOOD : sw.dSigned > 0 ? GOOD : BAD],
        ] as [string, string][] : []),
      ]} />
    </group>
  );
}
export function RankSwapMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={3.6} once onEnd={nextOnEnd(i, startFirst<typeof i>(SWAPS.map((_, k) => k), 1), setI)} camera={[0, 0, 10.6]} caption={() => 'How much would NDCG change if these two documents traded places?'}
      controls={<Pills label="Swap" opts={SWAPS.map((_, k) => k)} value={i} set={setI} name={(v) => `positions ${SWAPS[v].a} and ${SWAPS[v].b}`} />}>
      <SwapScene i={i} />
    </Movie3D>
  );
}

/* ---------- LambdaRank: weights per pair, and the four training curves ---------- */
const CC: Box = { x0: -4.2, y0: -1.8, w: 5.0, h: 2.8, xr: [0, EPOCHS], yr: [0.3, 1] };
function LambdaScene({ v }: { v: 'weights' | 'curves' }) {
  const t = useSceneTime(), s = ease(seg(t, 0.3, 1.8));
  if (v === 'weights') {
    return (
      <group>
        <Label position={[-1.2, 2.3, 0]} size={0.12} color={INK}>{`six biggest pair weights in "${QUERIES[WORK_Q]}", before training`}</Label>
        <Line points={[[-4.4, -1.8 + 0.5, 0], [0.9, -1.8 + 0.5, 0]]} color={SLATE} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
        <Label position={[0.95, -1.3, 0]} size={0.09} color={SLATE} anchorX="left">RankNet: every pair 1.0</Label>
        {LAMBDA_W.top.map((o, i) => <Bar3 key={i} x={-4.0 + i * 1.0} y0={-1.8} w={0.5} h={0.5 * o.w * s} color={ORANGE} top={f2(o.w)} bottom={`${o.ri}@${o.pi}`} sub={`>${o.rj}@${o.pj}`} />)}
        <Readout p={[2.0, 1.7, 0]} size={0.1} gap={0.26} lines={[
          ['weight = |ΔNDCG| of swapping the pair,', INK],
          ['scaled so the average weight is 1', INK],
          ['biggest: a grade-3 document sunk', SLATE],
          ['at position 8, under a grade-0 one', SLATE],
          [`${LAMBDA_W.zero} of ${LAMBDA_W.total} pairs weigh 0 right now`, SLATE],
          ['(both outside the top 5, or same gain)', SLATE],
        ]} />
      </group>
    );
  }
  const shown = Math.floor(seg(t, 0.3, 4.6) * EPOCHS);
  const ms: Method[] = ['point', 'ranknet', 'lambda', 'listnet'];
  return (
    <group>
      <Frame b={CC} title="NDCG@5 on the 6 training queries, per epoch" xl="epoch" yl="">
        {[0, 16, 32, 48, 64].map((x) => <Label key={x} position={[at(CC, x, 0.3)[0], CC.y0 - 0.12, 0]} size={0.085} color={SLATE}>{String(x)}</Label>)}
        {[0.4, 0.6, 0.8, 1].map((y) => <Label key={y} position={[CC.x0 - 0.08, at(CC, 0, y)[1], 0]} size={0.085} color={SLATE} anchorX="right">{String(y)}</Label>)}
      </Frame>
      <Line points={[at(CC, 0, BASE_MEAN_TRAIN, 0.02), at(CC, EPOCHS, BASE_MEAN_TRAIN, 0.02)]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
      {ms.map((m) => <Poly key={m} b={CC} xy={RUNS[m].train.slice(0, shown + 1).map((y, i) => [i, y] as [number, number])} color={MC[m]} width={m === 'ranknet' || m === 'lambda' ? 3.4 : 2} />)}
      <Readout p={[1.15, 1.9, 0]} size={0.1} gap={0.26} lines={[
        ...ms.map((m) => [`${METHOD_NAME[m]}`, MC[m]] as [string, string]),
        ...(shown >= EPOCHS - 1 ? ms.map((m) => [`${m === 'point' ? 'pointwise' : m === 'ranknet' ? 'RankNet' : m === 'lambda' ? 'LambdaRank' : 'ListNet'}: train ${f3(FINAL[m].train)}, held-out ${f3(FINAL[m].test)}`, MC[m]] as [string, string]) : []),
      ]} />
      <Label position={[1.15, -2.2, 0]} size={0.085} color={SLATE} anchorX="left">dashed grey = text match only. Same starting weights, same number of epochs.</Label>
    </group>
  );
}
export function RankLambdaMovie() {
  const [v, setV] = useState<'weights' | 'curves'>('weights');
  return (
    <Movie3D key={v} duration={5.6} once onEnd={nextOnEnd(v, startFirst<typeof v>(['weights', 'curves'], 'weights'), setV)} camera={[0, 0, 10.6]} caption={() => (v === 'weights' ? 'Pairs near the top of the list get the bigger push' : 'Four ways to train the same three-weight scorer')}
      controls={<Pills label="View" opts={['weights', 'curves'] as const} value={v} set={setV} name={(x) => (x === 'weights' ? 'pair weights' : 'training curves')} />}>
      <LambdaScene v={v} />
    </Movie3D>
  );
}

/* ---------- listwise: a softmax over the list, and the final scoreboard ---------- */
function ListScene({ v }: { v: 'softmax' | 'all' }) {
  const t = useSceneTime();
  if (v === 'softmax') {
    const ef = seg(t, 0.5, 5.0) * (SNAP.length - 1), { k, f } = ep0(ef), ep = lerp(SNAP[k], SNAP[k + 1], f), e = Math.round(ep);
    const a = LIST_Q.at(SNAP[k]), b = LIST_Q.at(SNAP[k + 1]), ds = docsOf(WORK_Q);
    return (
      <group>
        <Label position={[-1.2, 2.3, 0]} size={0.12} color={INK}>{`share of the list's "attention": target vs model softmax, epoch ${e}`}</Label>
        {LIST_Q.order.map((j, i) => (
          <group key={j}>
            <Bar3 x={-4.0 + i * 0.85 - 0.17} y0={-1.5} w={0.3} h={6 * LIST_Q.target[j]} color="#cbd5e1" top={f2(LIST_Q.target[j])} />
            <Bar3 x={-4.0 + i * 0.85 + 0.17} y0={-1.5} w={0.3} h={6 * lerp(a[j], b[j], ease(f))} color={GOOD} bottom={`${ds[j].name}`} sub={`rel ${ds[j].rel}`} />
          </group>
        ))}
        <Readout p={[2.9, 1.9, 0]} size={0.095} gap={0.26} lines={[
          ['grey: target = gain share', SLATE],
          ['green: softmax of the model scores', GOOD],
          [`cross-entropy ${f3(RUNS.listnet.loss[e])}`, INK],
          [`NDCG@5 (6 train queries) ${f3(RUNS.listnet.train[e])}`, CURVE],
        ]} />
      </group>
    );
  }
  const s = ease(seg(t, 0.3, 1.8)), lo = 0.6, hi = 1.0, sc = (x: number) => (3.0 * Math.max(0, x - lo)) / (hi - lo);
  const groups: { n: string; tr: number; te: number; c: string }[] = [
    { n: 'text only', tr: BASE_MEAN_TRAIN, te: BASE_MEAN_TEST, c: '#94a3b8' },
    ...METHODS.map((m) => ({ n: m === 'point' ? 'pointwise' : m === 'ranknet' ? 'RankNet' : m === 'lambda' ? 'LambdaRank' : 'ListNet', tr: FINAL[m].train, te: FINAL[m].test, c: MC[m] })),
  ];
  return (
    <group>
      <Label position={[0, 2.3, 0]} size={0.13} color={INK}>NDCG@5, mean over queries (bars start at 0.6)</Label>
      {groups.map((g, i) => (
        <group key={g.n}>
          <Bar3 x={-3.7 + i * 1.9 - 0.33} y0={-1.5} w={0.55} h={sc(g.tr) * s} color={g.c} top={f2(g.tr)} />
          <Bar3 x={-3.7 + i * 1.9 + 0.33} y0={-1.5} w={0.55} h={sc(g.te) * s} color={g.c} top={f2(g.te)} />
          <Label position={[-3.7 + i * 1.9, -1.75, 0]} size={0.11} color={INK}>{g.n}</Label>
          <Label position={[-3.7 + i * 1.9 - 0.33, -1.95, 0]} size={0.08} color={SLATE}>train</Label>
          <Label position={[-3.7 + i * 1.9 + 0.33, -1.95, 0]} size={0.08} color={SLATE}>held-out</Label>
        </group>
      ))}
    </group>
  );
}
export function RankListMovie() {
  const [v, setV] = useState<'softmax' | 'all'>('softmax');
  return (
    <Movie3D key={v} duration={v === 'softmax' ? 6.2 : 3.0} once onEnd={nextOnEnd(v, startFirst<typeof v>(['softmax', 'all'], 'softmax'), setV)} camera={[0, 0, 10.6]} caption={() => (v === 'softmax' ? 'ListNet pulls the whole list\'s softmax toward the grade shares' : 'All four methods against the plain text-match order')}
      controls={<Pills label="View" opts={['softmax', 'all'] as const} value={v} set={setV} name={(x) => (x === 'softmax' ? 'one list, epoch by epoch' : 'all four methods')} />}>
      <ListScene v={v} />
    </Movie3D>
  );
}

/* ---------- position bias in clicks ---------- */
type BiasView = 'raw' | 'fixed' | 'trap';
function BiasScene({ v }: { v: BiasView }) {
  const t = useSceneTime(), s = ease(seg(t, 0.3, 1.8)), y0 = -1.6, k = 3.4;
  if (v === 'trap') {
    const A = BIAS.A, B = BIAS.B;
    return (
      <group>
        <Label position={[-1.5, 2.25, 0]} size={0.12} color={INK}>two documents: A is shown first, B (better) is shown fifth</Label>
        <Bar3 x={-3.6} y0={y0} w={0.7} h={k * A.rate * s} color={BLUE} top={f2(A.rate)} bottom="A raw click rate" sub={`at position ${A.pos}`} />
        <Bar3 x={-2.3} y0={y0} w={0.7} h={k * B.rate * s} color={ORANGE} top={f2(B.rate)} bottom="B raw click rate" sub={`at position ${B.pos}`} />
        <Bar3 x={0.2} y0={y0} w={0.7} h={k * A.ipw * s} color={BLUE} top={f2(A.ipw)} bottom="A corrected" sub="clicks ÷ exam. chance" />
        <Bar3 x={1.5} y0={y0} w={0.7} h={k * B.ipw * s} color={ORANGE} top={f2(B.ipw)} bottom="B corrected" sub="clicks ÷ exam. chance" />
        <Readout p={[2.5, 1.7, 0]} size={0.095} gap={0.26} lines={[
          [`true click chance: A ${f2(A.p)}, B ${f2(B.p)}`, SLATE],
          [`raw: A beats B (${f2(A.rate)} vs ${f2(B.rate)})`, BAD],
          [`B is seen with chance ${f2(exam(B.pos))}`, INK],
          [`corrected: B wins (${f2(B.ipw)} vs ${f2(A.ipw)})`, GOOD],
        ]} />
      </group>
    );
  }
  return (
    <group>
      <Label position={[-4.3, y0 - 0.24, 0]} size={0.1} color="#334155" anchorX="right">position</Label>
      {v === 'raw' && <Label position={[-4.3, y0 - 0.5, 0]} size={0.1} color="#475569" anchorX="right">chance of a look</Label>}
      <Label position={[-1.2, 2.25, 0]} size={0.12} color={INK}>{v === 'raw' ? `eight documents, all with the same ${pct(BIAS.eqP)} click chance when looked at` : 'each click counted as 1 ÷ (chance the position is looked at)'}</Label>
      {BIAS.rows.map((r, i) => (
        <group key={i}>
          <Bar3 x={-3.9 + i * 0.85} y0={y0} w={0.5} h={k * (v === 'raw' ? r.rate : r.ipw) * s} color={v === 'raw' ? BLUE : GOOD} top={f2(v === 'raw' ? r.rate : r.ipw)} bottom={`${r.pos}`} sub={v === 'raw' ? f2(r.exam) : ''} />
        </group>
      ))}
      {v === 'fixed' && <Line points={[at({ x0: -4.2, y0, w: 7, h: k, xr: [0, 1], yr: [0, 1] }, 0, BIAS.eqP, 0.1), at({ x0: -4.2, y0, w: 7, h: k, xr: [0, 1], yr: [0, 1] }, 1, BIAS.eqP, 0.1)]} color={AMB} lineWidth={2} dashed dashSize={0.1} gapSize={0.06} />}
      <Readout p={[2.9, 1.6, 0]} size={0.095} gap={0.26} lines={v === 'raw' ? [
        [`${BIAS.N_IMP} views per position`, SLATE],
        ['same relevance everywhere', INK],
        [`position 1: ${f2(BIAS.rows[0].rate)}`, BLUE],
        [`position 8: ${f2(BIAS.rows[7].rate)}`, BLUE],
        ['clicks measure position too', BAD],
      ] : [
        [`position 1: ${f2(BIAS.rows[0].ipw)}`, GOOD],
        [`position 8: ${f2(BIAS.rows[7].ipw)}`, GOOD],
        [`dashed: true ${f2(BIAS.eqP)}`, AMB],
        ['noisier at the bottom: few clicks,', SLATE],
        ['divided by a small number', SLATE],
      ]} />
    </group>
  );
}
export function RankBiasMovie() {
  const [v, setV] = useState<BiasView>('raw');
  return (
    <Movie3D key={v} duration={3.4} once onEnd={nextOnEnd(v, startFirst<typeof v>(['raw', 'fixed', 'trap'], 'raw'), setV)} camera={[0, 0, 10.6]} caption={() => (v === 'raw' ? 'Clicks fall off with position even when relevance is equal' : v === 'fixed' ? 'Inverse propensity weighting flattens the bars again' : 'Raw clicks would rank the weaker document first')}
      controls={<Pills label="View" opts={['raw', 'fixed', 'trap'] as const} value={v} set={setV} name={(x) => (x === 'raw' ? 'raw clicks' : x === 'fixed' ? 'weighted' : 'two documents')} />}>
      <BiasScene v={v} />
    </Movie3D>
  );
}

/* ---------- two-stage retrieval, and online testing ---------- */
type Stage = 'funnel' | 'ours' | 'online';
const fmt = (n: number) => n.toLocaleString('en-US');
function StageScene({ v }: { v: Stage }) {
  const t = useSceneTime(), s = ease(seg(t, 0.3, 1.8)), y0 = -1.5, k = 3.0;
  if (v === 'funnel') {
    const boxes = [
      { n: fmt(STAGES.corpus), l: 'every document', c: '#cbd5e1', w: 2.2 },
      { n: fmt(STAGES.cand), l: 'cheap stage keeps', c: '#93c5fd', w: 1.9 },
      { n: String(STAGES.keep), l: 'ranker orders', c: ORANGE, w: 1.0 },
    ];
    return (
      <group>
        {boxes.map((b, i) => {
          const a = ease(seg(t, 0.3 + i * 0.7, 1.0 + i * 0.7));
          return (
            <group key={i} position={[-3.9 + i * 2.9, 0.9, 0]} scale={a}>
              <mesh><planeGeometry args={[b.w, 1.0]} /><meshStandardMaterial color={b.c} /><Edges color={INK} /></mesh>
              <Label position={[0, 0.1, 0.05]} size={0.17} color={INK}>{b.n}</Label>
              <Label position={[0, -0.28, 0.05]} size={0.085} color={INK}>{b.l}</Label>
            </group>
          );
        })}
        <Readout p={[-4.6, -0.5, 0]} size={0.108} gap={0.3} lines={[
          [`scoring every document with the heavy model: ${fmt(STAGES.corpus)} × ${STAGES.heavyMs} ms = ${Math.round(STAGES.allSeconds)} s`, BAD],
          [`cheap pass over all (${STAGES.cheapMs} ms each), heavy model on ${fmt(STAGES.cand)}: ${STAGES.twoSeconds.toFixed(1)} s`, GOOD],
          [`${Math.round(STAGES.speedup)}× less work (the per-document times are assumed, the arithmetic is exact)`, INK],
          ['the model of this lesson lives in the last box: it only has to order a short list', SLATE],
        ]} />
      </group>
    );
  }
  if (v === 'ours') {
    const g = [{ n: 'text match only', v: BASE_MEAN.ndcg, c: '#94a3b8' }, { n: 'text top 5, then model', v: TWO.twoStage, c: ORANGE }, { n: 'model on all 8', v: TWO.fullModel, c: GOOD }];
    return (
      <group>
        <Label position={[-1.2, 2.3, 0]} size={0.12} color={INK}>NDCG@5 over the 9 queries (LambdaRank model)</Label>
        {g.map((b, i) => <Bar3 key={i} x={-3.6 + i * 1.8} y0={y0} w={0.8} h={k * b.v * s} color={b.c} top={f3(b.v)} bottom={b.n} />)}
        <Readout p={[2.2, 1.7, 0]} size={0.1} gap={0.27} lines={[
          [`stage one keeps ${TWO.K} of ${ND} per query`, INK],
          [`it holds ${pct(TWO.recall)} of the good documents`, '#b45309'],
          ['what stage one drops, stage two never sees', BAD],
          ['so the two stages are tuned together', SLATE],
        ]} />
      </group>
    );
  }
  const O = ONLINE, w = (n: number) => (k * n) / Math.max(O.a, O.b, O.tie);
  return (
    <group>
      <Label position={[-1.2, 2.3, 0]} size={0.12} color={INK}>{`team-draft interleaving, ${fmt(O.N_USERS)} simulated users`}</Label>
      <Bar3 x={-3.6} y0={y0} w={0.8} h={w(O.a) * s} color={MC.point} top={String(O.a)} bottom="pointwise wins" />
      <Bar3 x={-2.0} y0={y0} w={0.8} h={w(O.tie) * s} color="#cbd5e1" top={String(O.tie)} bottom="tie" />
      <Bar3 x={-0.4} y0={y0} w={0.8} h={w(O.b) * s} color={MC.lambda} top={String(O.b)} bottom="LambdaRank wins" />
      <Readout p={[1.6, 1.7, 0]} size={0.095} gap={0.26} lines={[
        ['one mixed list per user:', INK],
        ['documents alternate between the two rankers', SLATE],
        ['a click credits the ranker that owns the document', SLATE],
        [`${O.none} users clicked nothing and are skipped`, SLATE],
        [`share of decided users for LambdaRank: ${pct(O.share)}`, CURVE],
        ['a small gap needs many users to be believed', INK],
      ]} />
    </group>
  );
}
export function RankStageMovie() {
  const [v, setV] = useState<Stage>('funnel');
  return (
    <Movie3D key={v} duration={3.4} once onEnd={nextOnEnd(v, startFirst<typeof v>(['funnel', 'ours', 'online'], 'funnel'), setV)} camera={[0, 0, 10.6]} caption={() => (v === 'funnel' ? 'A cheap stage narrows a million documents; the ranker orders what is left' : v === 'ours' ? 'The ranker can only reorder what the first stage kept' : 'Offline scores are a guess; live clicks decide')}
      controls={<Pills label="View" opts={['funnel', 'ours', 'online'] as const} value={v} set={setV} name={(x) => (x === 'funnel' ? 'two stages' : x === 'ours' ? 'our eight documents' : 'online test')} />}>
      <StageScene v={v} />
    </Movie3D>
  );
}
