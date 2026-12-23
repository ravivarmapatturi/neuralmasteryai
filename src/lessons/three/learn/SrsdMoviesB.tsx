/**
 * Search + recommendation system design story movies, part 2: the latency budget, feature store and skew, training data with propensities, caching.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: srsdStoryData.ts.
 */
import { CA, CA_BACK, CA_H, CA_HITS, CA_MEAN_MS, CA_SAMPLE, CA60, CUM, FETCH_B, FETCH_BPS, IPS, IPS_R, LOG_FIELDS, QPS_PLAN, QPS_SEARCH_AVG, REQ, RET, RET_SEQ, SAMPLE_FIX, SAMPLE_P, SAMPLE_ROWS_KEPT, SK, SK_SC, SKEW, SKEW_ALERT, SKEW_BAD, SLACK_MS, STAGES, TD, TD_DAY_B, TD_KEEP_B, TOTAL_MS, TOTAL_SEQ, UNION, c, gb, nz, pct } from './srsdStoryData';
import { Bars, Card, Cell, COL, Label, Mv, Node, Note, R, dur, sp, useRow } from './SrsdKit';

const SC = [COL.slate, COL.blu, COL.slate, COL.teal, COL.org, COL.vio, COL.slate];

/* ================= 5. latency budget ================= */
type L5 = 'hand' | 'bar' | 'slo';
function L5Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the three retrieval sources: ask one after another, or all at once</Note>
      {[['BM25', RET.bm25, COL.blu], ['ANN', RET.ann, COL.org], ['co-visit', RET.cov, COL.vio]].map(([k, v, col], i) => s(i) && (
        <group key={String(k)}><R x={-3.5} y={1.1 - i * 0.45} w={(v as number) * 0.07} h={0.28} color={col as string} z={0.05} /><Label position={[-3.6, 1.1 - i * 0.45 + 0.14, 0.1]} size={0.12} color={COL.slate} anchorX="right">{String(k)}</Label><Label position={[-3.5 + (v as number) * 0.07 + 0.08, 1.1 - i * 0.45 + 0.14, 0.1]} size={0.12} anchorX="left">{`${v} ms`}</Label></group>
      ))}
      {s(4) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.red} anchorX="left">{`one after another: ${RET_SEQ} ms`}</Label>}
      {s(5) && <Label position={[-4.75, -0.95, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`all at once: ${STAGES[1].ms} ms (the slowest)`}</Label>}
      <Card title="parallel retrieval" rows={[`BM25 ${RET.bm25} ms (assumed p99)`, `ANN ${RET.ann} ms`, `co-visit ${RET.cov} ms`, `in a row: ${RET.bm25} + ${RET.ann} + ${RET.cov} = ${RET_SEQ} ms`, `rest of the path: ${TOTAL_SEQ - RET_SEQ} ms`, <>{`in a row total ${TOTAL_SEQ} ms > ${REQ.sloMs} SLO`}</>, <>{`parallel: ${STAGES[1].ms} ms, total `}{sp(COL.grn, `${TOTAL_MS} ms`)}</>, 'fan out, wait for the slowest']} />
    </group>
  );
}
function L5Bar() {
  const s = useRow();
  const S = 4.2 / REQ.sloMs;
  let x = -4.5;
  return (
    <group>
      <Note y={1.78}>one request, stage by stage, against the 150 ms line</Note>
      {STAGES.map((st, i) => { const x0 = x; x += st.ms * S; return s(Math.min(i, 7)) && <group key={st.k}><R x={x0} y={0.9} w={st.ms * S - 0.02} h={0.5} color={SC[i]} z={0.05} /><Label position={[x0 + (st.ms * S) / 2, 1.28, 0.1]} size={0.11} color={COL.ink}>{`${st.ms}`}</Label></group>; })}
      <R x={-4.5 + REQ.sloMs * S - 0.01} y={0.65} w={0.03} h={1.0} color={COL.red} z={0.1} />
      <Label position={[-4.5 + REQ.sloMs * S, 0.45, 0.1]} size={0.12} color={COL.red}>{`SLO ${REQ.sloMs}`}</Label>
      {STAGES.map((st, i) => s(i) && <Label key={st.k} position={[-4.75, -0.1 - i * 0.28, 0.1]} size={0.115} color={SC[i]} anchorX="left">{`${st.k}: ${st.ms} ms (running ${CUM[i]})`}</Label>)}
      <Card title="budget stage by stage" tone="blue" rows={STAGES.slice(0, 7).map((st, i) => `${st.k} ${st.ms} → ${CUM[i]}`).concat([`slack ${REQ.sloMs} − ${TOTAL_MS} = ${SLACK_MS} ms`])} />
    </group>
  );
}
function L5Slo() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>what the slack is for, and what breaks it</Note>
      <Bars x0={-2.9} top={1.1} gap={0.5} W={2.2} max={TOTAL_MS + 2 * STAGES[4].ms} show={(i) => s(i * 2 + 1)} items={[
        { label: 'planned path', v: TOTAL_MS, color: COL.blu, text: `${TOTAL_MS} ms` }, { label: 'with slack', v: REQ.sloMs, color: COL.slate, text: `${REQ.sloMs} ms` }, { label: 'ranker 3× slower', v: TOTAL_MS + 2 * STAGES[4].ms, color: COL.red, text: `${TOTAL_MS + 2 * STAGES[4].ms} ms` },
      ]} />
      <Card title="why keep slack" tone="amber" rows={[`planned ${TOTAL_MS} ms, SLO ${REQ.sloMs} ms`, `slack ${SLACK_MS} ms`, 'each stage number is a p99 allowance', 'sum of p99s is pessimistic: good', `ranker 3× slower: +${2 * STAGES[4].ms} ms`, `${TOTAL_MS + 2 * STAGES[4].ms} ms > ${REQ.sloMs}: SLO missed`, 'so the ranker needs a time-out', 'time-out and fallback: step 11']} />
    </group>
  );
}
export function LatencyMovie() {
  return <Mv<L5> keys={['hand', 'bar', 'slo']} dur={{ hand: dur(8), bar: dur(8), slo: dur(8) }}
    cap={{ hand: '1 · Retrieval in a row or in parallel', bar: '2 · The whole path as one bar against the SLO', slo: '3 · What the slack is for' }} names={{ hand: '1 parallel', bar: '2 the budget', slo: '3 the slack' }}
    render={(k) => (k === 'hand' ? <L5Hand /> : k === 'bar' ? <L5Bar /> : <L5Slo />)} />;
}

/* ================= 6. feature store and skew ================= */
type K6 = 'hand' | 'order' | 'volume';
function K6Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the same item X, scored once in training and once when serving</Note>
      <Bars x0={-2.9} top={1.1} gap={0.45} W={2.2} max={0.5} show={(i) => s(i * 2 + 2)} items={[
        { label: 'X in training', v: SK_SC.xTrain, color: COL.blu, text: nz(SK_SC.xTrain, 3) }, { label: 'X serving', v: SK_SC.xServe, color: COL.org, text: nz(SK_SC.xServe, 3) }, { label: 'Y (both)', v: SK_SC.y, color: COL.slate, text: nz(SK_SC.y, 3) },
      ]} />
      {s(6) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.red} anchorX="left">{`training: X above Y. serving: Y above X.`}</Label>}
      <Card title="one feature, two values" tone="rose" rows={[`score = ${SK.base} + ${SK.w} × ctr`, `training row had ctr ${SK.ctrTrain} (day total)`, `X: ${SK.base} + ${SK.w}×${SK.ctrTrain} = ${nz(SK_SC.xTrain, 3)}`, `serving had ctr ${SK.ctrServe} (so far)`, `X: ${SK.base} + ${SK.w}×${SK.ctrServe} = ${nz(SK_SC.xServe, 3)}`, `Y: ${SK.base} + ${SK.w}×${SK.ctrY} = ${nz(SK_SC.y, 3)}`, `${nz(SK_SC.xTrain, 3)} > ${nz(SK_SC.y, 3)} but ${nz(SK_SC.xServe, 3)} < ${nz(SK_SC.y, 3)}`, 'the model learned a number it never gets']} />
    </group>
  );
}
function K6Order() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the fix: log the features as served, train on the log</Note>
      <Node x={-3.9} y={0.9} w={1.3} h={0.5} label="serve request" color={COL.blu} size={0.11} />
      {s(1) && <Node x={-2.2} y={0.9} w={1.3} h={0.5} label="log features" color={COL.org} size={0.11} />}
      {s(2) && <Node x={-0.5} y={0.9} w={1.3} h={0.5} label="join click" color={COL.vio} size={0.11} />}
      {s(3) && <Node x={-2.2} y={-0.1} w={1.5} h={0.5} label="training set" color={COL.grn} size={0.11} />}
      {s(4) && <Note y={-0.85} color={COL.ink}>point-in-time: the row holds what the ranker saw, never later data</Note>}
      {s(6) && <Note y={-1.3} color={COL.red}>{`monitor: replay features offline, compare to served (alert above ${pct(SKEW_ALERT, 0)})`}</Note>}
      <Card title="remove the skew" tone="green" rows={['serving writes the feature row it used', 'impression + features stored together', 'click joins later by request id', 'training reads that row as is', 'no recompute, no future data', 'replay a sample to check', `${SKEW_BAD} of ${SKEW.length} features exceed ${pct(SKEW_ALERT, 0)} (next scene)`, 'same code path online and offline']} />
    </group>
  );
}
function K6Volume() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>skew check on six features, and the cost of fetching them</Note>
      {SKEW.map((r, i) => s(Math.min(i, 5)) && (
        <group key={r.f}>
          <Label position={[-4.75, 1.15 - i * 0.32, 0.1]} size={0.115} color={COL.ink} anchorX="left">{r.f}</Label>
          <Cell x={-2.25} y={1.15 - i * 0.32} w={0.7} h={0.26} text={nz(r.served, 3)} size={0.1} />
          <Cell x={-1.5} y={1.15 - i * 0.32} w={0.7} h={0.26} text={nz(r.replay, 3)} size={0.1} />
          <Cell x={-0.65} y={1.15 - i * 0.32} w={0.8} h={0.26} fill={r.rel > SKEW_ALERT ? '#fecaca' : '#bbf7d0'} text={pct(r.rel, 1)} size={0.1} />
        </group>
      ))}
      <Label position={[-2.25, 1.5, 0.1]} size={0.1} color={COL.slate}>served</Label><Label position={[-1.5, 1.5, 0.1]} size={0.1} color={COL.slate}>replay</Label><Label position={[-0.65, 1.5, 0.1]} size={0.1} color={COL.slate}>gap</Label>
      <Card title="fetch volume" tone="amber" rows={[`one row: ${40} features × 4 B = 160 B`, `${c(UNION)} candidates × 160 B`, `= ${nz(FETCH_B / 1000, 1)} KB a request`, `× ${c(QPS_PLAN)} QPS = ${nz(FETCH_BPS / 1e6, 0)} MB/s`, 'one multi-get per shard, not 1,660', 'gap = |served − replay| / replay', `${SKEW_BAD} features above ${pct(SKEW_ALERT, 0)}: look`, 'ctr and views: time-windowed']} />
    </group>
  );
}
export function FeatureMovie() {
  return <Mv<K6> keys={['hand', 'order', 'volume']} dur={{ hand: dur(8), order: dur(8), volume: dur(8) }}
    cap={{ hand: '1 · One item, two feature values, two orders', order: '2 · Log what was served, train on that', volume: '3 · Monitoring the gap and paying for the fetch' }} names={{ hand: '1 one item', order: '2 the fix', volume: '3 monitor, cost' }}
    render={(k) => (k === 'hand' ? <K6Hand /> : k === 'order' ? <K6Order /> : <K6Volume />)} />;
}

/* ================= 7. training data and propensities ================= */
type T7 = 'hand' | 'sample' | 'log';
function T7Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>raw click rate against position-corrected relevance (P(seen) = 1/rank, assumed)</Note>
      <Bars x0={-2.9} top={1.2} gap={0.4} W={2.2} max={0.16} show={(i) => s(i * 2 + 1)} items={[
        { label: 'A raw (rank 1)', v: IPS_R.ctrA, color: COL.slate, text: nz(IPS_R.ctrA, 2) }, { label: 'B raw (rank 4)', v: IPS_R.ctrB, color: COL.slate, text: nz(IPS_R.ctrB, 2) },
      ]} />
      <Bars x0={-2.9} top={0.2} gap={0.4} W={2.2} max={0.16} show={(i) => s(i * 2 + 4)} items={[
        { label: 'A corrected', v: IPS_R.relA, color: COL.blu, text: nz(IPS_R.relA, 2) }, { label: 'B corrected', v: IPS_R.relB, color: COL.grn, text: nz(IPS_R.relB, 2) },
      ]} />
      <Card title="inverse propensity" tone="green" rows={[`A at rank 1: ${IPS.cA} clicks in ${c(IPS.impr)}`, `B at rank 4: ${IPS.cB} clicks in ${c(IPS.impr)}`, `raw: A ${nz(IPS_R.ctrA, 2)}, B ${nz(IPS_R.ctrB, 2)}: A wins`, `P(seen): rank 1 = 1, rank 4 = 1/4`, `A: ${nz(IPS_R.ctrA, 2)} / 1 = ${nz(IPS_R.relA, 2)}`, <>{`B: ${nz(IPS_R.ctrB, 2)} / 0.25 = `}{sp(COL.grn, nz(IPS_R.relB, 2))}</>, 'B is better, shown lower', 'weight each click by 1 / P(seen)']} />
    </group>
  );
}
function T7Sample() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>keep every click, keep 10% of the non-clicks, then fix the probability</Note>
      <Bars x0={-2.9} top={1.1} gap={0.45} W={2.2} max={SAMPLE_P} show={(i) => s(i * 3 + 1)} items={[
        { label: 'true rate', v: TD.ctr, color: COL.slate, text: pct(TD.ctr, 1) }, { label: 'sampled data', v: SAMPLE_P, color: COL.org, text: pct(SAMPLE_P, 1) },
      ]} />
      {s(6) && <Bars x0={-2.9} top={0.0} gap={0.4} W={2.2} max={SAMPLE_P} items={[{ label: 'after the fix', v: SAMPLE_FIX, color: COL.grn, text: pct(SAMPLE_FIX, 1) }]} />}
      <Card title="down-sampling and the fix" tone="amber" rows={[`click rate ${pct(TD.ctr, 0)} (assumed)`, `keep ${pct(TD.keep, 0)} of non-clicks`, `rows kept: 0.02 + 0.98 × 0.1 = ${nz(TD.ctr + (1 - TD.ctr) * TD.keep, 3)}`, `new click rate: 0.02 / 0.118 = ${nz(SAMPLE_P, 3)}`, 'model now predicts too high', 'p = r p′ / (1 − p′ + r p′), r = 0.1', <>{`= ${nz(TD.keep * SAMPLE_P, 4)} / ${nz(1 - SAMPLE_P + TD.keep * SAMPLE_P, 4)} = `}{sp(COL.grn, nz(SAMPLE_FIX, 3))}</>, 'ranking order survives; calibration does not']} />
    </group>
  );
}
function T7Log() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>what one logged impression row must contain</Note>
      {LOG_FIELDS.map((f, i) => s(Math.min(i, 7)) && <Cell key={f} x={-3.4 + (i % 2) * 2.5} y={1.25 - Math.floor(i / 2) * 0.45} w={2.4} h={0.36} fill={i === 3 || i === 6 ? '#fed7aa' : '#f1f5f9'} text={f} size={0.1} />)}
      <Note y={-0.8} color={COL.org}>orange: the two fields that make debiasing possible</Note>
      <Card title="the daily volume" rows={[`${c(REQ.dau * REQ.perUser)} requests × ${REQ.shown} shown`, `= ${nz(TD.impr / 1e9, 1)} billion impressions a day`, `× ${TD.rowB} B a row = ${gb(TD_DAY_B, 0)} GB a day`, `${TD.days} days kept: ${nz(TD_KEEP_B / 1e12, 0)} TB`, `after sampling: ${nz(SAMPLE_ROWS_KEPT / 1e6, 0)} M rows a day`, 'log position and P(shown)', 'log the model version too', 'without them, no debiasing']} />
    </group>
  );
}
export function TrainDataMovie() {
  return <Mv<T7> keys={['hand', 'sample', 'log']} dur={{ hand: dur(8), sample: dur(8), log: dur(8) }}
    cap={{ hand: '1 · A click at rank 4 beats a click at rank 1', sample: '2 · Down-sample negatives, then correct the probability', log: '3 · The logged row and its daily volume' }} names={{ hand: '1 propensity', sample: '2 sampling', log: '3 the log' }}
    render={(k) => (k === 'hand' ? <T7Hand /> : k === 'sample' ? <T7Sample /> : <T7Log />)} />;
}

/* ================= 8. caching ================= */
type C8 = 'hand' | 'ranks' | 'ttl';
function C8Hand() {
  const q = CA_SAMPLE[1];
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>one query, “rank 10 query”: how many of its requests find a fresh copy?</Note>
      <R x={-4.5} y={0.9} w={4.2} h={0.05} color={COL.slate} z={0.05} />
      {s(1) && <Node x={-4.3} y={0.92} w={0.6} h={0.4} label="miss" color={COL.red} size={0.11} />}
      {s(3) && [0, 1, 2, 3, 4].map((i) => <Node key={i} x={-3.5 + i * 0.7} y={0.92} w={0.5} h={0.4} label="hit" color={COL.grn} size={0.1} />)}
      {s(3) && <Label position={[0.1, 0.92, 0.1]} size={0.12} color={COL.slate} anchorX="left">…</Label>}
      <Card title="hit rate of a TTL cache" tone="green" rows={[`search ${nz(QPS_SEARCH_AVG, 0)} QPS avg (60% of avg)`, `query share = (1/10) / ${nz(CA_H, 2)} = ${pct(q.share, 2)}`, `rate λ = ${nz(q.lam, 2)} per second`, `TTL T = 60 s: ${nz(q.x, 0)} requests per fill`, 'one miss, then ~λT hits', <>{`hit = λT / (1 + λT) = `}{sp(COL.grn, pct(q.hit, 1))}</>, 'a repeat query is nearly free', 'a rare query almost never hits']} />
    </group>
  );
}
function C8Ranks() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>hit rate by query popularity (T = 60 s)</Note>
      <Bars x0={-3.1} top={1.3} gap={0.4} W={2.2} max={1} show={(i) => s(Math.min(i + 1, 7))} items={CA_SAMPLE.map((r) => ({ label: `rank ${c(r.k)}`, v: r.hit, color: r.hit > 0.9 ? COL.grn : r.hit > 0.3 ? COL.amb : COL.red, text: pct(r.hit, 1) }))} />
      <Card title="popular head, long tail" tone="blue" rows={CA_SAMPLE.map((r) => `rank ${c(r.k)}: λ ${nz(r.lam, r.lam < 0.01 ? 4 : 2)}/s, hit ${pct(r.hit, 1)}`).concat(['Zipf: share of rank k is 1/k (assumed)', 'the tail never repeats in 60 s'])} />
    </group>
  );
}
function C8Ttl() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>weight each query's hit rate by its share of traffic, for three TTLs</Note>
      <Bars x0={-3.1} top={1.2} gap={0.5} W={2.2} max={1} show={(i) => s(i * 2 + 1)} items={CA_HITS.map((h) => ({ label: `TTL ${h.T} s`, v: h.hit, color: COL.blu, text: pct(h.hit, 1) }))} />
      <Card title="what the cache buys" tone="amber" rows={[`1,000,000 distinct queries (assumed)`, `TTL 10 s: ${pct(CA_HITS[0].hit, 1)}`, `TTL 60 s: ${pct(CA60.hit, 1)}`, `TTL 300 s: ${pct(CA_HITS[2].hit, 1)}`, `only ${pct(CA.cacheable, 0)} of requests cacheable`, `${pct(CA60.hit, 1)} × 0.4 = ${pct(CA60.all, 1)} of all traffic`, `mean latency ${nz(CA_MEAN_MS, 0)} ms; backend ${c(CA_BACK)} QPS`, 'do not size the fleet on it']} />
    </group>
  );
}
export function CacheMovie() {
  return <Mv<C8> keys={['hand', 'ranks', 'ttl']} dur={{ hand: dur(8), ranks: dur(8), ttl: dur(8) }}
    cap={{ hand: '1 · One popular query and its hit rate', ranks: '2 · Hit rate along the popularity ranking', ttl: '3 · Three TTLs weighed over all queries' }} names={{ hand: '1 one query', ranks: '2 by rank', ttl: '3 TTLs' }}
    render={(k) => (k === 'hand' ? <C8Hand /> : k === 'ranks' ? <C8Ranks /> : <C8Ttl />)} />;
}
