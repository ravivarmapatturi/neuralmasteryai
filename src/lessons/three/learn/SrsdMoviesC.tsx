/**
 * Search + recommendation system design story movies, part 3: freshness, the A/B test, failure modes, the interview walk-through.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: srsdStoryData.ts.
 */
import { AB, AB_DELTA, AB_LIFTS, AB_N, AB_N_BON, AB_RES, AV, AV_ALL, AV_FB, CUM, DOWN_ALL, DOWN_FB, FR, FR_AVG, FR_CACHED, FR_CHG_DAY, FR_DELTA, FR_DELTA_DOC_B, FR_DELTA_IDX_B, FR_FIXED, FR_IDX, FR_RATE, FR_REBUILD_S, GUARD, HEDGE, LADDER, PLAN_SUM, PLAN45, REQ, SHARDS, STAGES, TAIL_ANY, TAIL_Q, TOP, TOTAL_MS, TRACE, UNION, Z_A, Z_A_BON, Z_B, c, mb, nz, pct } from './srsdStoryData';
import { Bars, Card, Cell, COL, Label, Mv, Node, Note, R, dur, sp, useRow } from './SrsdKit';

/* ================= 9. freshness ================= */
type Fr = 'hand' | 'delta' | 'cache';
function FrHand() {
  const s = useRow();
  const parts = [['stream', FR.stream, COL.blu], ['index worker', FR.index, COL.org], ['refresh wait', FR.refresh, COL.vio]] as const;
  let x = -4.4;
  return (
    <group>
      <Note y={1.78}>a seller edits a price: seconds until a search can see it (worst case)</Note>
      {parts.map(([k, v, col], i) => { const x0 = x; x += v * 0.17; return s(i * 2 + 1) && <group key={k}><R x={x0} y={0.9} w={v * 0.17 - 0.02} h={0.45} color={col} z={0.05} /><Label position={[x0 + v * 0.085, i === 1 ? 0.55 : 1.35, 0.1]} size={0.11} color={COL.ink}>{`${k} ${v}`}</Label></group>; })}
      {s(6) && <Label position={[-4.75, 0.2, 0.1]} size={0.13} color={COL.red} anchorX="left">{`worst case ${FR_IDX} s; average about ${nz(FR_AVG, 1)} s`}</Label>}
      <Card title="time to searchable" tone="blue" rows={[`change stream: ${FR.stream} s (assumed)`, `indexing worker: ${FR.index} s`, `segment refresh every ${FR.refresh} s`, `worst: ${FR.stream} + ${FR.index} + ${FR.refresh} = ${FR_IDX} s`, `average wait ${FR.refresh / 2}: ${nz(FR_AVG, 1)} s`, `goal: ${REQ.freshS} s`, <>{`${FR_IDX} s < ${REQ.freshS} s: `}{sp(COL.grn, 'met')}</>, 'for uncached queries']} />
    </group>
  );
}
function FrDelta() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>new items go to a small delta index; a big base index is rebuilt rarely</Note>
      <R x={-4.5} y={0.3} w={3.6} h={0.6} color="#bfdbfe" z={0.04} />
      <Label position={[-2.7, 0.6, 0.1]} size={0.13} color={COL.blu}>base index (rebuilt daily)</Label>
      {s(5) && <R x={-0.8} y={0.3} w={0.35} h={0.6} color={COL.org} z={0.05} />}
      {s(5) && <Label position={[-1.9, -0.15, 0.1]} size={0.12} color={COL.org} anchorX="left">orange: delta (last hour)</Label>}
      <Note y={-0.6}>a query searches both and merges the lists</Note>
      <Card title="size of the delta" tone="amber" rows={[`${pct(FR.upd, 0)} of ${c(REQ.items)} edited a day = ${c(REQ.items * FR.upd)}`, `+ ${c(FR.newDay)} new = ${c(FR_CHG_DAY)}`, `/ 86,400 s = ${nz(FR_RATE, 1)} changes a second`, `1 hour of changes: ${c(FR_DELTA)} docs`, `postings ${mb(FR_DELTA_IDX_B)} MB, docs ${mb(FR_DELTA_DOC_B)} MB`, 'small: fits in memory, cheap to merge', `ANN rebuild: ${c(REQ.items / SHARDS)} / ${c(FR.ins)} per s = ${c(FR_REBUILD_S)} s`, 'insert new vectors live meanwhile']} />
    </group>
  );
}
function FrCache() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>a cache entry can hide the update: the TTL adds to the worst case</Note>
      <Bars x0={-3.1} top={1.2} gap={0.5} W={2.2} max={FR_CACHED} show={(i) => s(i * 2 + 1)} items={[
        { label: `TTL ${FR.ttl} s`, v: FR_CACHED, color: COL.red, text: `${FR_CACHED} s` }, { label: `TTL ${FR.ttlFix} s`, v: FR_FIXED, color: COL.grn, text: `${FR_FIXED} s` }, { label: 'goal', v: REQ.freshS, color: COL.slate, text: `${REQ.freshS} s` },
      ]} />
      <Card title="cache against freshness" tone="rose" rows={[`index worst case ${FR_IDX} s`, `+ cache TTL ${FR.ttl} = ${FR_CACHED} s`, `${FR_CACHED} > ${REQ.freshS}: goal missed`, `cut TTL to ${FR.ttlFix}: ${FR_IDX} + ${FR.ttlFix} = ${FR_FIXED} s`, `${FR_FIXED} < ${REQ.freshS}: met`, 'price or stock: purge the entry', 'a shorter TTL lowers the hit rate', 'step 8 shows how much']} />
    </group>
  );
}
export function FreshMovie() {
  return <Mv<Fr> keys={['hand', 'delta', 'cache']} dur={{ hand: dur(8), delta: dur(8), cache: dur(8) }}
    cap={{ hand: '1 · One edit, second by second, until searchable', delta: '2 · A base index plus a one-hour delta', cache: '3 · The cache TTL adds to the delay' }} names={{ hand: '1 one edit', delta: '2 the delta', cache: '3 the TTL' }}
    render={(k) => (k === 'hand' ? <FrHand /> : k === 'delta' ? <FrDelta /> : <FrCache />)} />;
}

/* ================= 10. A/B testing ================= */
type A10 = 'hand' | 'lift' | 'guard';
function A10Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>users needed in each arm to see a 1% relative lift (all inputs assumed)</Note>
      <Node x={-3.6} y={0.9} w={1.7} h={0.5} label={`baseline ${pct(AB.p, 0)}`} color={COL.blu} size={0.11} />
      {s(1) && <Node x={-1.6} y={0.9} w={1.9} h={0.5} label={`lift ${nz(AB_DELTA, 3)} (1%)`} color={COL.org} size={0.11} />}
      {s(3) && <Node x={-3.6} y={0.1} w={1.7} h={0.5} label={`z ${nz(Z_A, 2)} + ${nz(Z_B, 2)}`} color={COL.vio} size={0.11} />}
      {s(6) && <Node x={-1.6} y={0.1} w={1.9} h={0.5} label={`n = ${c(AB_N)}`} color={COL.red} size={0.12} />}
      <Card title="sample size, by hand" rows={[`baseline p = ${AB.p} (assumed)`, `lift δ = ${AB.p} × ${AB.rel} = ${nz(AB_DELTA, 3)}`, `z for 5% two-sided: ${nz(Z_A, 2)}`, `z for 80% power: ${nz(Z_B, 2)}`, `(${nz(Z_A, 2)} + ${nz(Z_B, 2)})² = ${nz((Z_A + Z_B) ** 2, 2)}`, `p(1−p) = ${nz(AB.p * (1 - AB.p), 2)}`, <>{`n = 2 × ${nz((Z_A + Z_B) ** 2, 2)} × 0.16 / ${nz(AB_DELTA ** 2, 6)} = `}{sp(COL.red, c(AB_N))}</>, `per arm: ${pct(AB_N / REQ.dau, 1)} of daily users`]} />
    </group>
  );
}
function A10Lift() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>halve the lift you want to detect and you need four times the users</Note>
      <Bars x0={-3.1} top={1.2} gap={0.45} W={2.2} show={(i) => s(i * 2 + 1)} items={AB_LIFTS.map((l) => ({ label: `lift ${pct(l.r, 1)}`, v: l.n, color: COL.blu, text: c(l.n) }))} />
      <Card title="n grows as 1 / δ²" tone="blue" rows={AB_LIFTS.map((l) => `lift ${pct(l.r, 1)}: n = ${c(l.n)}`).concat([`1% → 0.5%: ${nz(AB_LIFTS[0].n / AB_LIFTS[1].n, 1)} ×`, `5 metrics: α = 0.05 / 5, z = ${nz(Z_A_BON, 2)}`, `n becomes ${c(AB_N_BON)} (${nz(AB_N_BON / AB_N, 2)} ×)`, 'run whole weeks: weekday cycles'])} />
    </group>
  );
}
function A10Guard() {
  const s = useRow();
  const r = AB_RES;
  return (
    <group>
      <Note y={1.78}>a made-up result: the main metric and four guardrails</Note>
      {GUARD.map((g, i) => s(i + 3) && (
        <group key={g.k}>
          <Label position={[-4.75, 1.2 - i * 0.4, 0.1]} size={0.115} color={COL.ink} anchorX="left">{g.k}</Label>
          <Cell x={-1.9} y={1.2 - i * 0.4} w={1.5} h={0.3} text={`${nz(g.ctrl, 1)} → ${nz(g.treat, 1)}`} size={0.1} />
          <Cell x={-0.6} y={1.2 - i * 0.4} w={0.9} h={0.3} fill={g.ok ? '#bbf7d0' : '#fecaca'} text={g.ok ? 'within' : 'breach'} size={0.1} />
        </group>
      ))}
      <Card title="decide with a rule" tone="green" rows={[`${c(r.n)} per arm: ${pct(r.pc, 2)} vs ${pct(r.pt, 2)}`, `gap ${nz(r.d, 4)}, SE ${nz(r.se, 5)}`, `z = ${nz(r.d, 4)} / ${nz(r.se, 5)} = ${nz(r.z, 2)}`, `95% interval ${nz(r.lo, 4)} to ${nz(r.hi, 4)}`, 'excludes 0: main metric up', ...GUARD.slice(0, 3).map((g) => `${g.k.split(' (')[0]}: ${g.ok ? 'ok' : 'breach'}`)]} />
    </group>
  );
}
export function ExperimentMovie() {
  return <Mv<A10> keys={['hand', 'lift', 'guard']} dur={{ hand: dur(8), lift: dur(8), guard: dur(8) }}
    cap={{ hand: '1 · Users per arm for a 1% lift, step by step', lift: '2 · Smaller lifts need far more users', guard: '3 · Main metric plus guardrails: one decision' }} names={{ hand: '1 sample size', lift: '2 lift vs n', guard: '3 guardrails' }}
    render={(k) => (k === 'hand' ? <A10Hand /> : k === 'lift' ? <A10Lift /> : <A10Guard />)} />;
}

/* ================= 11. failure modes ================= */
type X11 = 'hand' | 'avail' | 'ladder';
function X11Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`fan-out to ${SHARDS} shards: any one slow shard makes the whole request slow`}</Note>
      {Array.from({ length: SHARDS }, (_, i) => s(i < 3 ? 1 : 3) && <Node key={i} x={-3.9 + i * 1.1} y={0.9} w={0.9} h={0.45} label={`shard ${i + 1}`} size={0.1} color={COL.blu} />)}
      {s(3) && <Label position={[-4.75, 0.2, 0.1]} size={0.13} color={COL.red} anchorX="left">{`P(some shard is in its slowest 1%) = ${pct(TAIL_ANY, 2)}`}</Label>}
      {s(6) && <Label position={[-4.75, -0.4, 0.1]} size={0.13} color={COL.grn} anchorX="left">{`hedge after p95: both slow ≈ ${nz(HEDGE.both, 4)}, extra load ${pct(HEDGE.extra, 0)}`}</Label>}
      <Card title="tail at fan-out" tone="rose" rows={['one shard: 1% of calls are slow', `${SHARDS} shards all fast: 0.99^${SHARDS} = ${nz(1 - TAIL_ANY, 4)}`, <>{'some slow: 1 − '}{nz(1 - TAIL_ANY, 4)}{' = '}{sp(COL.red, pct(TAIL_ANY, 2))}</>, `request p99 needs shard p${nz(TAIL_Q * 100, 2)}`, 'fix: send a second copy at p95', `slow only if both are: 0.01 × 0.01`, `= ${nz(HEDGE.both, 4)}`, `cost: ${pct(HEDGE.extra, 0)} more requests`]} />
    </group>
  );
}
function X11Avail() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`${AV.parts} dependencies at 99.9% each, minutes of downtime in a 30-day month`}</Note>
      <Bars x0={-3.1} top={1.2} gap={0.5} W={2.2} max={DOWN_ALL} show={(i) => s(i * 2 + 2)} items={[
        { label: 'all required', v: DOWN_ALL, color: COL.red, text: `${nz(DOWN_ALL, 0)} min` }, { label: 'with fallbacks', v: DOWN_FB, color: COL.grn, text: `${nz(DOWN_FB, 0)} min` },
      ]} />
      <Card title="series against fallback" tone="amber" rows={[`${AV.parts} parts × 99.9% (assumed)`, `all required: 0.999^${AV.parts} = ${pct(AV_ALL, 2)}`, `${nz(DOWN_ALL, 0)} min down a month`, '3 retrieval sources: need any one', 'all fail: 0.001³ = 1e−9', `gateway × that = ${pct(AV_FB, 2)}`, `${nz(DOWN_FB, 0)} min down a month`, 'optional parts must degrade, not fail']} />
    </group>
  );
}
function X11Ladder() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>step down when load or a failure threatens the SLO</Note>
      <Bars x0={-3.1} top={1.2} gap={0.5} W={2.2} max={TOTAL_MS} show={(i) => s(i * 2)} items={LADDER.map((l, i) => ({ label: l.k, v: l.ms, color: [COL.blu, COL.teal, COL.amb, COL.red][i], text: `${l.ms} ms` }))} />
      <Card title="degradation ladder" tone="rose" rows={LADDER.map((l, i) => `${i}: ${l.k} ${l.ms} ms`).concat(['0 → 1: rank 800 not 1,660', '1 → 2: no features, no ranker', '2 → 3: serve a stored list', 'trigger: queue depth or timeouts'])} />
    </group>
  );
}
export function FailureMovie() {
  return <Mv<X11> keys={['hand', 'avail', 'ladder']} dur={{ hand: dur(8), avail: dur(8), ladder: dur(8) }}
    cap={{ hand: '1 · The fan-out tail and a hedged request', avail: '2 · Required parts multiply; fallbacks do not', ladder: '3 · The degradation ladder, in milliseconds' }} names={{ hand: '1 slow shard', avail: '2 availability', ladder: '3 the ladder' }}
    render={(k) => (k === 'hand' ? <X11Hand /> : k === 'avail' ? <X11Avail /> : <X11Ladder />)} />;
}

/* ================= 12. the walk-through ================= */
type W12 = 'trace' | 'plan';
function W12Trace() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>one request through the design: how many items, how many milliseconds so far</Note>
      {TRACE.map((t, i) => s(i * 2) && <Node key={t.k} x={-3.9 + i * 1.3} y={1.1} w={1.2} h={0.5} label={c(t.n)} size={0.11} color={[COL.slate, COL.blu, COL.org, COL.grn][i]} />)}
      {TRACE.map((t, i) => s(i * 2) && <Label key={t.k} position={[-3.9 + i * 1.3, 0.68, 0.1]} size={0.1} color={COL.slate}>{t.k}</Label>)}
      {STAGES.map((st, i) => s(7) && <Label key={st.k} position={[-4.75, 0.2 - i * 0.28, 0.1]} size={0.11} color={COL.slate} anchorX="left">{`${st.k}: ${CUM[i]} ms`}</Label>)}
      <Card title="trace of a request" rows={[`${c(REQ.items)} items in the catalogue`, `three sources → ${c(UNION)} distinct`, `features for ${c(UNION)} (1 multi-get per shard)`, `ranker scores ${c(UNION)}, keeps ${TOP}`, `re-rank rules, show ${REQ.shown}`, `${TOTAL_MS} ms against ${REQ.sloMs} ms`, 'before all this: check the cache', 'after: log features and positions']} />
    </group>
  );
}
function W12Plan() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`a ${PLAN_SUM}-minute interview, where the minutes go`}</Note>
      <Bars x0={-2.9} top={1.4} gap={0.33} W={2.0} h={0.2} max={10} show={(i) => s(Math.min(i, 7))} items={PLAN45.map((p, i) => ({ label: p.k, v: p.m, color: [COL.blu, COL.teal, COL.org, COL.vio, COL.amb, COL.grn, COL.red][i], text: `${p.m} min` }))} />
      <Card title="spend the time" tone="blue" rows={PLAN45.map((p) => `${p.k}: ${p.m} min`).concat([`total ${PLAN45.map((p) => p.m).join(' + ')} = ${PLAN_SUM}`])} />
    </group>
  );
}
export function WalkMovie() {
  return <Mv<W12> keys={['trace', 'plan']} dur={{ trace: dur(8), plan: dur(8) }}
    cap={{ trace: '1 · One request, items and milliseconds', plan: '2 · The 45 minutes of an interview answer' }} names={{ trace: '1 one request', plan: '2 the 45 minutes' }}
    render={(k) => (k === 'trace' ? <W12Trace /> : <W12Plan />)} />;
}
