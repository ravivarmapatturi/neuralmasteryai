/**
 * Search + recommendation system design story movies, part 1: requirements and QPS, storage, machines, the retrieval funnel.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: srsdStoryData.ts.
 */
import { CANDS, HOT, HOT_Q, IDX_NODES, NODE, NODE_QPS, ONE, ONLY, OVL, PLAN_FEED, PLAN_SEARCH, QPS_AVG, QPS_PEAK, QPS_PLAN, RANK_CORES, RANK_MS, RANK_NODES, REPL, REPL_MIN, REQ, RERANK, SEC_DAY, SHARDS, SHARD_B, SHARD_Q, SRC, STORE, SUM_SRC, SZ, TOP, UNION, c, gb, nz } from './srsdStoryData';
import { Bars, Card, Cell, Chain, COL, Label, Mv, Node, Note, R, dur, sp, useRow } from './SrsdKit';

/* ================= 1. requirements and QPS ================= */
type R1 = 'hand' | 'bars' | 'sheet';
function R1Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>from users to requests per second (every input is an assumption)</Note>
      <Chain y={1.1} items={['10M users', '× 10 req', '= 100M / day']} w={1.3} show={(i) => s(i === 2 ? 2 : i)} colors={[COL.blu, COL.slate, COL.grn]} />
      <Chain y={0.3} items={['100M / day', '÷ 86,400 s', '= 1,157 QPS']} w={1.3} show={(i) => s(i === 0 ? 3 : i === 1 ? 3 : 4)} colors={[COL.grn, COL.slate, COL.org]} />
      <Chain y={-0.5} items={['1,157 QPS', '× 3 peak', '= 3,472']} w={1.3} show={(i) => s(i === 0 ? 5 : i === 1 ? 5 : 6)} colors={[COL.org, COL.slate, COL.red]} />
      {s(7) && <Label position={[-4.75, -1.4, 0.1]} size={0.13} color={COL.red} anchorX="left">{`we build for ${c(QPS_PLAN)} QPS, not for ${c(QPS_AVG)}`}</Label>}
      <Card title="requests per second" rows={[`assume ${c(REQ.dau)} users a day`, `assume ${REQ.perUser} requests each a day`, `${c(REQ.dau)} × ${REQ.perUser} = ${c(REQ.dau * REQ.perUser)}`, `a day = 24 × 3600 = ${c(SEC_DAY)} s`, <>{`${c(REQ.dau * REQ.perUser)} / ${c(SEC_DAY)} = `}{sp(COL.org, `${c(QPS_AVG)} QPS`)}</>, `assume peak = ${REQ.peakX} × average`, <>{`${REQ.peakX} × ${c(QPS_AVG)} = ${c(QPS_PEAK)}, plan `}{sp(COL.red, c(QPS_PLAN))}</>, 'size for the peak, not the mean']} />
    </group>
  );
}
function R1Bars() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>queries per second, as the plan sees them</Note>
      <Bars top={1.2} gap={0.5} W={2.2} x0={-2.9} max={QPS_PLAN} show={(i) => s(i * 2)} items={[
        { label: 'average', v: QPS_AVG, color: COL.blu, text: c(QPS_AVG) }, { label: 'peak', v: QPS_PEAK, color: COL.org, text: c(QPS_PEAK) }, { label: 'plan', v: QPS_PLAN, color: COL.red, text: c(QPS_PLAN) },
      ]} />
      <Note y={-0.5}>of the plan, by request type (assumed 60 / 40):</Note>
      {s(5) && <R x={-4.5} y={-1.0} w={(PLAN_SEARCH / QPS_PLAN) * 4.2} h={0.3} color={COL.teal} z={0.05} />}
      {s(5) && <R x={-4.5 + (PLAN_SEARCH / QPS_PLAN) * 4.2} y={-1.0} w={(PLAN_FEED / QPS_PLAN) * 4.2} h={0.3} color={COL.vio} z={0.05} />}
      {s(5) && <Label position={[-4.5 + 1.26, -1.5, 0.1]} size={0.12} color={COL.teal}>{`search ${c(PLAN_SEARCH)}`}</Label>}
      {s(5) && <Label position={[-4.5 + 3.4, -1.5, 0.1]} size={0.12} color={COL.vio}>{`feed ${c(PLAN_FEED)}`}</Label>}
      <Card title="three numbers for one load" tone="blue" rows={[`average: ${c(QPS_AVG)}`, 'peak / average: 3 (assumed)', `peak: ${c(QPS_PEAK)}`, 'round up to a planning number', `plan: ${c(QPS_PLAN)}`, `search 60%: ${c(PLAN_SEARCH)}`, `feed 40%: ${c(PLAN_FEED)}`, 'a search and a feed cost differ']} />
    </group>
  );
}
function R1Sheet() {
  const s = useRow();
  const rows: [string, string, boolean][] = [['peak QPS', c(QPS_PLAN), false], ['catalogue', `${c(REQ.items)} items`, true], ['registered users', c(REQ.users), true], ['p99 latency SLO', `${REQ.sloMs} ms`, true], ['results per page', String(REQ.shown), true], ['freshness', `${REQ.freshS} s`, true], ['availability', '99.9%', true]];
  return (
    <group>
      <Note y={1.78}>the requirement sheet every later number is computed from</Note>
      {rows.map(([k, v, a], i) => s(i) && (
        <group key={k}>
          <Label position={[-4.75, 1.25 - i * 0.42, 0.1]} size={0.13} color={COL.ink} anchorX="left">{k}</Label>
          <Label position={[-2.6, 1.25 - i * 0.42, 0.1]} size={0.13} color={COL.ink} anchorX="left">{v}</Label>
          <Cell x={-0.6} y={1.25 - i * 0.42} w={0.95} h={0.3} fill={a ? '#fef3c7' : '#bbf7d0'} text={a ? 'assumed' : 'derived'} size={0.11} />
        </group>
      ))}
      <Card title="state numbers first" tone="amber" rows={[`peak ${c(QPS_PLAN)} QPS: derived`, `${c(REQ.items)} items: assumed`, `${c(REQ.users)} users: assumed`, `p99 ${REQ.sloMs} ms: assumed`, `${REQ.shown} results a page: assumed`, `fresh within ${REQ.freshS} s: assumed`, 'availability 99.9%: assumed', 'say "assume" out loud, then size']} />
    </group>
  );
}
export function ReqMovie() {
  return <Mv<R1> keys={['hand', 'bars', 'sheet']} dur={{ hand: dur(8), bars: dur(8), sheet: dur(8) }}
    cap={{ hand: '1 · From users and requests a day to peak QPS', bars: '2 · Average, peak and the number we plan for', sheet: '3 · The sheet of requirements (assumed or derived)' }} names={{ hand: '1 by hand', bars: '2 the three numbers', sheet: '3 the sheet' }}
    render={(k) => (k === 'hand' ? <R1Hand /> : k === 'bars' ? <R1Bars /> : <R1Sheet />)} />;
}

/* ================= 2. storage ================= */
type S2 = 'hand' | 'bars' | 'quant';
function S2Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>what ONE item costs in memory, then the whole catalogue</Note>
      <Bars x0={-2.9} top={1.2} gap={0.5} W={2.4} max={ONE.postings} show={(i) => s(i * 2)} items={[
        { label: 'postings', v: ONE.postings, color: COL.blu, text: `${ONE.postings} B` }, { label: 'embedding', v: ONE.emb, color: COL.org, text: `${ONE.emb} B` }, { label: 'ANN links', v: ONE.graph, color: COL.vio, text: `${ONE.graph} B` },
      ]} />
      {s(6) && <Label position={[-4.75, -0.7, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`one item: ${ONE.postings + ONE.emb + ONE.graph} B`}</Label>}
      {s(7) && <Label position={[-4.75, -1.2, 0.1]} size={0.13} color={COL.red} anchorX="left">{`× ${c(REQ.items)} items = ${gb(HOT)} GB`}</Label>}
      <Card title="bytes per item" rows={[`${SZ.terms} unique terms (assumed)`, `${SZ.terms} × ${SZ.postingB} B = ${ONE.postings} B`, `embedding ${SZ.dim} × ${SZ.floatB} B = ${ONE.emb} B`, `ANN: ${SZ.links} links × ${SZ.linkB} B = ${ONE.graph} B`, `sum: ${ONE.postings + ONE.emb + ONE.graph} B an item`, `× ${c(REQ.items)} items`, <>{'= '}{sp(COL.red, `${gb(HOT)} GB`)}</>, 'that is the hot memory']} />
    </group>
  );
}
function S2Bars() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the whole system, in GB (decimal)</Note>
      <Bars x0={-2.9} top={1.4} gap={0.34} W={2.1} h={0.2} max={STORE.userEmb} show={(i) => s(Math.min(i, 7))} items={[
        { label: 'index', v: STORE.index, color: COL.blu, text: gb(STORE.index, 1) }, { label: 'item embeddings', v: STORE.emb, color: COL.org, text: gb(STORE.emb, 1) }, { label: 'ANN links', v: STORE.graph, color: COL.vio, text: gb(STORE.graph, 1) },
        { label: 'doc store (disk)', v: STORE.docs, color: COL.slate, text: gb(STORE.docs, 1) }, { label: 'item features', v: STORE.itemFeat, color: COL.teal, text: gb(STORE.itemFeat, 1) }, { label: 'user features', v: STORE.userFeat, color: COL.teal, text: gb(STORE.userFeat, 1) },
        { label: 'user embeddings', v: STORE.userEmb, color: COL.amb, text: gb(STORE.userEmb, 1) },
      ]} />
      <Card title="sum the hot parts" tone="blue" rows={[`index ${REQ.items / 1e6}M × ${ONE.postings} B = ${gb(STORE.index, 1)} GB`, `embeddings = ${gb(STORE.emb, 2)} GB`, `ANN links = ${gb(STORE.graph, 2)} GB`, <>{'hot memory = '}{sp(COL.red, `${gb(HOT, 2)} GB`)}</>, `docs ${gb(STORE.docs, 0)} GB: SSD, not RAM`, `features ${gb(STORE.itemFeat + STORE.userFeat, 1)} GB: key-value store`, `user vectors ${gb(STORE.userEmb, 1)} GB: key-value`, 'only the hot part sets shards']} />
    </group>
  );
}
function S2Quant() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>shrinking the embedding: float32 against 8-bit numbers</Note>
      <Bars x0={-2.9} top={1.1} gap={0.5} W={2.2} max={HOT} show={(i) => s(i * 2 + 1)} items={[
        { label: 'float32', v: HOT, color: COL.org, text: `${gb(HOT)} GB` }, { label: '8-bit', v: HOT_Q, color: COL.grn, text: `${gb(HOT_Q)} GB` },
      ]} />
      <Card title="int8 vectors" tone="green" rows={[`one value: ${SZ.floatB} B → 1 B`, `${SZ.dim} values: ${ONE.emb} B → ${ONE.embQ} B`, `${c(REQ.items)} × ${ONE.embQ} B = ${gb(STORE.embQ)} GB`, `hot total: ${gb(HOT)} → ${gb(HOT_Q)} GB`, `saves ${gb(HOT - HOT_Q)} GB`, 'costs a little recall', 'check recall before shipping', 'we keep float32 below']} />
    </group>
  );
}
export function StoreMovie() {
  return <Mv<S2> keys={['hand', 'bars', 'quant']} dur={{ hand: dur(8), bars: dur(8), quant: dur(8) }}
    cap={{ hand: '1 · One item in bytes, then 20 million of them', bars: '2 · Every store in the system, in GB', quant: '3 · The same vectors at 8 bits' }} names={{ hand: '1 one item', bars: '2 all stores', quant: '3 smaller vectors' }}
    render={(k) => (k === 'hand' ? <S2Hand /> : k === 'bars' ? <S2Bars /> : <S2Quant />)} />;
}

/* ================= 3. machines ================= */
type M3 = 'hand' | 'grid' | 'ranker';
function M3Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>shards from memory, replicas from QPS × fan-out</Note>
      <Bars x0={-2.9} top={1.1} gap={0.5} W={2.2} max={HOT} show={(i) => s(i === 0 ? 1 : 3)} items={[
        { label: 'hot data', v: HOT, color: COL.org, text: `${gb(HOT)} GB` }, { label: 'one node (6 GB)', v: NODE.ramB, color: COL.blu, text: '6 GB' },
      ]} />
      {s(4) && <Label position={[-4.75, -0.3, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`every query asks all ${SHARDS} shards: ${c(QPS_PLAN)} × ${SHARDS} = ${c(SHARD_Q)} shard-queries/s`}</Label>}
      {s(7) && <Label position={[-4.75, -0.9, 0.1]} size={0.13} color={COL.red} anchorX="left">{`${SHARDS} shards × ${REPL} replicas = ${IDX_NODES} index nodes`}</Label>}
      <Card title="shards and replicas" rows={[`hot ${gb(HOT)} GB / 6 GB per node (assumed)`, `= ${nz(HOT / NODE.ramB, 2)}, round up: ${SHARDS} shards`, `shard-query = ${NODE.shardMs} ms of one core (assumed)`, `node: ${NODE.cores} cores × ${NODE.util} / ${NODE.shardMs / 1000} s = ${c(NODE_QPS)}/s`, `${c(QPS_PLAN)} / ${c(NODE_QPS)} = ${nz(QPS_PLAN / NODE_QPS, 2)}: ${REPL_MIN} replicas`, `+1 spare to survive a lost node: ${REPL}`, <>{`${SHARDS} × ${REPL} = `}{sp(COL.red, `${IDX_NODES} nodes`)}</>, 'every shard sees every query']} />
    </group>
  );
}
function M3Grid() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>columns are shards (data slices); rows are replicas (copies)</Note>
      {Array.from({ length: REPL }, (_, r) => Array.from({ length: SHARDS }, (_, k) => s(Math.min(k + r * 1, 7)) && (
        <Node key={`${r}-${k}`} x={-3.7 + k * 1.15} y={1.0 - r * 0.7} w={1.0} h={0.5} label={`S${k + 1} r${r + 1}`} size={0.11} color={r === REPL - 1 ? COL.slate : COL.blu} fill={r === REPL - 1 ? '#f1f5f9' : '#ffffff'} />
      )))}
      <Label position={[-4.75, -1.3, 0.1]} size={0.12} color={COL.slate} anchorX="left">grey row = the spare replica</Label>
      <Card title="reading the grid" tone="blue" rows={[`${SHARDS} columns × ${REPL} rows`, `= ${IDX_NODES} nodes`, `one shard holds ${gb(SHARD_B)} GB`, 'a request asks one node per column', 'a lost node: its row-mates serve', `that is why replicas = ${REPL_MIN} + 1`, 'shards split data, replicas split load', 'more QPS: add rows, not columns']} />
    </group>
  );
}
function M3Ranker() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the ranker needs cores, in proportion to candidates × QPS</Note>
      <Bars x0={-2.9} top={1.0} gap={0.5} W={2.2} max={IDX_NODES + RANK_NODES} show={(i) => s(i * 3 + 1)} items={[
        { label: 'index nodes', v: IDX_NODES, color: COL.blu, text: String(IDX_NODES) }, { label: 'ranker nodes', v: RANK_NODES, color: COL.org, text: String(RANK_NODES) },
      ]} />
      <Card title="ranker capacity" tone="amber" rows={[`${c(UNION)} candidates (step 4)`, `${RANK_MS} ms each (assumed)`, `${c(QPS_PLAN)} × ${c(UNION)} × ${RANK_MS} ms`, `= ${nz(RANK_CORES, 1)} cores busy`, `at ${NODE.util} target use: ${nz(RANK_CORES / NODE.util, 0)} cores`, `/ ${NODE.cores} per node = ${nz(RANK_CORES / NODE.util / NODE.cores, 1)}`, <>{'ranker nodes: '}{sp(COL.red, String(RANK_NODES))}</>, 'ranking costs as much as search']} />
    </group>
  );
}
export function MachinesMovie() {
  return <Mv<M3> keys={['hand', 'grid', 'ranker']} dur={{ hand: dur(8), grid: dur(8), ranker: dur(8) }}
    cap={{ hand: '1 · Shards from memory, replicas from QPS × fan-out', grid: '2 · The grid of nodes', ranker: '3 · The ranker is a fleet as large as the index' }} names={{ hand: '1 by hand', grid: '2 the grid', ranker: '3 the ranker' }}
    render={(k) => (k === 'hand' ? <M3Hand /> : k === 'grid' ? <M3Grid /> : <M3Ranker />)} />;
}

/* ================= 4. the funnel ================= */
type F4 = 'hand' | 'rerank' | 'funnel';
function F4Hand() {
  const s = useRow();
  const bw = (n: number) => (n / 1000) * 3.4;
  return (
    <group>
      <Note y={1.78}>three retrieval sources overlap; count each candidate once</Note>
      {SRC.map((r, i) => s(i) && <group key={r.k}><R x={-3.9} y={1.2 - i * 0.5} w={bw(r.n)} h={0.3} color={[COL.blu, COL.org, COL.vio][i]} z={0.05} /><Label position={[-4.0, 1.2 - i * 0.5 + 0.15, 0.1]} size={0.12} color={COL.slate} anchorX="right">{r.k}</Label><Label position={[-3.9 + bw(r.n) + 0.08, 1.2 - i * 0.5 + 0.15, 0.1]} size={0.12} color={COL.ink} anchorX="left">{String(r.n)}</Label></group>)}
      {s(3) && <Label position={[-4.75, -0.5, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`overlaps: BM25∩ANN ${OVL.ba}, BM25∩co ${OVL.bc}, ANN∩co ${OVL.ac}, all ${OVL.abc}`}</Label>}
      {s(6) && <Label position={[-4.75, -1.1, 0.1]} size={0.14} color={COL.red} anchorX="left">{`distinct: ${c(UNION)}  (only-BM25 ${ONLY.b}, only-ANN ${ONLY.a}, only-co ${ONLY.c}, shared ${ONLY.ba + ONLY.bc + ONLY.ac + ONLY.abc})`}</Label>}
      <Card title="merge = union" rows={[`BM25 ${SRC[0].n} + ANN ${SRC[1].n} + co-visit ${SRC[2].n}`, `sum = ${SUM_SRC}`, `pairs overlap: ${OVL.ba} + ${OVL.bc} + ${OVL.ac} = ${OVL.ba + OVL.bc + OVL.ac}`, `the ${OVL.abc} in all three: counted 3,`, `removed 3 times: add back once`, <>{`${SUM_SRC} − ${OVL.ba + OVL.bc + OVL.ac} + ${OVL.abc} = `}{sp(COL.red, c(UNION))}</>, 'dedupe by item id', `${SUM_SRC - UNION} slots were duplicates`]} />
    </group>
  );
}
function F4Rerank() {
  const s = useRow();
  const col = (cat: string) => ({ shoe: COL.blu, bag: COL.org, hat: COL.grn }[cat] ?? COL.slate);
  const ord = RERANK.order;
  return (
    <group>
      <Note y={1.78}>ranker order (top row), then the re-ranked page (bottom row)</Note>
      {CANDS.map((x, i) => s(0) && <group key={x.id}><Node x={-4.2 + i * 0.6} y={1.2} w={0.5} h={0.5} label={x.id} size={0.14} color={col(x.cat)} fill={x.oos ? '#fee2e2' : '#ffffff'} /><Label position={[-4.2 + i * 0.6, 0.78, 0.1]} size={0.1} color={COL.slate}>{String(x.s)}</Label></group>)}
      {ord.map((x, i) => s(6) && <group key={x.id}><Node x={-4.2 + i * 0.6} y={0.1} w={0.5} h={0.5} label={x.id} size={0.14} color={col(x.cat)} />{i === 4 && <Label position={[-4.2 + i * 0.6 + 0.4, -0.45, 0.1]} size={0.1} color={COL.red}>top 5 ends</Label>}</group>)}
      <Note y={-1.0}>colour = category (blue shoe, orange bag, green hat); red fill = out of stock</Note>
      <Card title="re-rank by rules" tone="rose" rows={['drop out-of-stock; max 2 a category', ...RERANK.log.slice(0, 5).map((l) => `${l.id}: ${l.act}`), `result: ${ord.map((x) => x.id).join(' ')}`, 'ranker maximises score; this adds policy']} />
    </group>
  );
}
function F4Funnel() {
  const s = useRow();
  const rows = [{ k: 'catalogue', n: REQ.items, t: 'index lookup' }, { k: 'retrieved', n: UNION, t: 'merge' }, { k: 'ranked top', n: TOP, t: 'ranker' }, { k: 'shown', n: REQ.shown, t: 're-rank' }];
  const wd = (n: number) => 1.0 + (Math.log10(n) / Math.log10(REQ.items)) * 2.7;
  return (
    <group>
      <Note y={1.78}>each stage keeps fewer items and spends more on each (width is log scale)</Note>
      {rows.map((r, i) => s(i * 2) && <group key={r.k}><R x={-4.4 + (3.7 - wd(r.n)) / 2} y={1.1 - i * 0.55} w={wd(r.n)} h={0.4} color={[COL.slate, COL.blu, COL.org, COL.grn][i]} z={0.05} opacity={0.85} /><Label position={[-2.55, 1.3 - i * 0.55, 0.15]} size={0.12} color="#ffffff">{`${r.k}: ${c(r.n)}`}</Label></group>)}
      <Card title="the funnel" tone="blue" rows={[`${c(REQ.items)} items: too many to score`, 'three cheap retrieval sources', `${c(UNION)} distinct candidates`, `ranker keeps ${TOP}`, `re-rank shows ${REQ.shown}`, `ranker spends ${nz(RANK_MS, 2)} ms per item`, 'cheap and wide first, costly and narrow last', 'details: ranking, BM25, towers']} />
    </group>
  );
}
export function FunnelMovie() {
  return <Mv<F4> keys={['hand', 'rerank', 'funnel']} dur={{ hand: dur(8), rerank: dur(8), funnel: dur(8) }}
    cap={{ hand: '1 · Three sources merged: count each candidate once', rerank: '2 · Re-ranking with business rules by hand', funnel: '3 · The funnel from 20 million to 20' }} names={{ hand: '1 merge', rerank: '2 re-rank', funnel: '3 the funnel' }}
    render={(k) => (k === 'hand' ? <F4Hand /> : k === 'rerank' ? <F4Rerank /> : <F4Funnel />)} />;
}
