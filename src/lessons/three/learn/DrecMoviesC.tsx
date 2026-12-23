/**
 * Deep-recommender story movies, part 3: multi-task heads, the seeded training run, the serving cascade, the summary.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: drecStoryData.ts (the run is baked).
 */
import { BLOSS, BUCKET, BUDGET_MS, CFG, CURVE, EXU, IDCG_EX, ITEMS, K_RANK_MAX, MT, PAIRED, RECALL50, RUN, STAGES, SWEEP, TOTAL_MS, dcgOf, hitFlags, nz, v2 } from './drecStoryData';
import { Card, Cell, COL, Hbar, Label, Mv, Node, VB, Arr, dur, sp, useRow } from './DrecKit';
import { Axes, Poly, bx, by, type Bx } from './ProbKit';

const n3 = (v: number) => nz(v, 3);

/* ================= 9. multi-task heads ================= */
type M9 = 'hand' | 'bars' | 'rank';
const MC = ['#fb923c', '#60a5fa', '#34d399'];
function M9Hand() {
  const s = useRow();
  const r = MT.rows[1];
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`one candidate (“${r.name}”), one shared vector, two heads`}</Label>
      <Node x={-3.8} y={0.3} w={1.3} h={0.6} label={`h = ${v2(r.h, 1)}`} color={COL.slate} size={0.12} />
      {s(1) && <Arr a={[-3.1, 0.45]} b={[-1.9, 0.9]} color={COL.blu} />}
      {s(3) && <Arr a={[-3.1, 0.15]} b={[-1.9, -0.3]} color={COL.org} />}
      {s(1) && <Node x={-1.3} y={0.95} w={1.2} h={0.5} label="click head" color={COL.blu} size={0.12} />}
      {s(3) && <Node x={-1.3} y={-0.35} w={1.2} h={0.5} label="watch head" color={COL.org} size={0.12} />}
      {s(2) && <Label position={[0.5, 0.95, 0.1]} size={0.14} color={COL.blu}>{`p = ${n3(r.pc)}`}</Label>}
      {s(4) && <Label position={[0.5, -0.35, 0.1]} size={0.14} color={COL.org}>{`${n3(r.minutes)} min`}</Label>}
      {s(5) && <Cell x={-1.0} y={-1.3} w={3.6} h={0.42} fill="#bbf7d0" text={`${n3(r.pc)} × ${n3(r.minutes)} = ${n3(r.score)} expected minutes`} size={0.13} />}
      <Card title="two heads, one score" tone="green" rows={[`h = ${v2(r.h, 1)} from the shared layers`, `click: 1.5×0.3 − 0.5×0.8 − 0.4 = ${n3(r.zc)}`, `p(click) = σ(${n3(r.zc)}) = ${n3(r.pc)}`, `watch: −0.3×0.3 + 1.2×0.8 + 0.2 = ${n3(r.zw)}`, `minutes if clicked = e^${n3(r.zw)} = ${n3(r.minutes)}`, <>{`score = ${n3(r.pc)} × ${n3(r.minutes)} = `}{sp(COL.grn, n3(r.score))}</>, 'expected minutes per impression', 'head weights are made up']} />
    </group>
  );
}
function M9Bars() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">three candidates: click chance, minutes if clicked, and the product</Label>
      {MT.rows.map((r, k) => (
        <group key={k}>
          <Label position={[-4.75, 1.0 - k * 0.85, 0.1]} size={0.125} color={MC[k]} anchorX="left">{r.name}</Label>
          {s(1) && <Hbar x0={-3.0} y={1.1 - k * 0.85} len={r.pc * 2.2} h={0.17} color={COL.blu} text={`click ${n3(r.pc)}`} />}
          {s(3) && <Hbar x0={-3.0} y={0.88 - k * 0.85} len={r.minutes * 0.6} h={0.17} color={COL.org} text={`${n3(r.minutes)} min`} />}
          {s(5) && <Hbar x0={-3.0} y={0.66 - k * 0.85} len={r.score * 1.4} h={0.17} color={COL.grn} text={`score ${n3(r.score)}`} />}
        </group>
      ))}
      <Card title="three candidates" tone="green" rows={['rows: click, minutes, product', ...MT.rows.map((r) => `${r.name}: ${n3(r.pc)} × ${n3(r.minutes)} = ${n3(r.score)}`), 'the clip is most clickable', 'the film holds attention longest', 'both numbers matter for the slot']} />
    </group>
  );
}
function M9Rank() {
  const s = useRow();
  const names = (o: number[]) => o.map((i) => MT.rows[i].name.split(' ')[0]);
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">the order changes when the score uses watch time too</Label>
      <Label position={[-4.75, 1.1, 0.1]} size={0.125} color={COL.blu} anchorX="left">by click chance</Label>
      {names(MT.byClick).map((n, i) => s(1 + i) && <Node key={n} x={-3.6 + i * 1.5} y={0.6} w={1.3} h={0.4} label={`${i + 1}. ${n}`} color={COL.blu} size={0.12} />)}
      <Label position={[-4.75, -0.1, 0.1]} size={0.125} color={COL.grn} anchorX="left">by click × minutes</Label>
      {names(MT.byScore).map((n, i) => s(4 + i) && <Node key={n} x={-3.6 + i * 1.5} y={-0.6} w={1.3} h={0.4} label={`${i + 1}. ${n}`} color={COL.grn} size={0.12} />)}
      <Card title="same model, other objective" tone="green" rows={[`click order: ${names(MT.byClick).join(', ')}`, `score order: ${names(MT.byScore).join(', ')}`, 'the clip falls from first to last', 'training: loss = L_click + λ · L_watch', 'λ sets how much watch time counts', 'shared layers help both heads, but', 'they can also pull against each other']} />
    </group>
  );
}
export function MultiTaskMovie() {
  return <Mv<M9> keys={['hand', 'bars', 'rank']} dur={{ hand: dur(8), bars: dur(7), rank: dur(7) }}
    cap={{ hand: '1 · One candidate through both heads', bars: '2 · Click, minutes and the product, side by side', rank: '3 · How the order changes' }} names={{ hand: '1 by hand', bars: '2 bars', rank: '3 the order' }}
    render={(k) => (k === 'hand' ? <M9Hand /> : k === 'bars' ? <M9Bars /> : <M9Rank />)} />;
}

/* ================= 10. the training run ================= */
type R10 = 'hand' | 'bars' | 'curve' | 'groups';
const MODELS: [keyof typeof RUN, string, string][] = [['pop', 'popular', '#94a3b8'], ['mf', 'MF', COL.amb], ['ttIds', 'tower ids', COL.vio], ['tt', 'tower+side', COL.grn], ['pipeline', 'tower→ranker', COL.blu]];
function R10Hand() {
  const s = useRow();
  const lists: [string, number[], string][] = [['MF top 10', EXU.mf, COL.amb], ['two-tower top 10', EXU.tt, COL.grn]];
  const stats = lists.map(([, top]) => { const f = hitFlags(top); const hits = f.reduce((a: number, b) => a + b, 0), dcg = dcgOf(f); return { f, hits, dcg, ndcg: dcg / IDCG_EX, recall: hits / EXU.test.length }; });
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`one held-out user: ${EXU.test.length} clicks hidden, ids ${EXU.test.join(', ')}`}</Label>
      {lists.map(([n, top, col], k) => (
        <group key={n}>
          <Label position={[-4.75, 1.15 - k * 0.8, 0.1]} size={0.12} color={col} anchorX="left">{n}</Label>
          {s(1 + k * 3) && top.map((it, i) => <Cell key={i} x={-4.3 + i * 0.5} y={0.85 - k * 0.8} w={0.47} h={0.34} fill={stats[k].f[i] ? '#86efac' : '#f1f5f9'} text={String(it)} size={0.11} />)}
        </group>
      ))}
      {s(7) && <Label position={[-4.75, -0.9, 0.1]} size={0.115} color={COL.slate} anchorX="left">green = a hidden click found in the top 10</Label>}
      <Card title="recall and NDCG of one user" tone="green" rows={[`${CFG.k} slots, ${EXU.test.length} hidden clicks`, `MF hits at rank ${stats[0].f.map((h, i) => (h ? i + 1 : 0)).filter(Boolean).join(', ') || '–'}`, `DCG = ${stats[0].f.map((h, i) => (h ? `1/log₂${i + 2}` : '')).filter(Boolean).join('+') || '0'} = ${n3(stats[0].dcg)}`, `ideal ${Math.min(EXU.test.length, CFG.k)} hits: IDCG = ${n3(IDCG_EX)}`, `MF: recall ${stats[0].hits}/${EXU.test.length}, NDCG ${n3(stats[0].ndcg)}`, `tower hits at rank ${stats[1].f.map((h, i) => (h ? i + 1 : 0)).filter(Boolean).join(', ') || '–'}`, `tower: recall ${stats[1].hits}/${EXU.test.length}, NDCG ${n3(stats[1].ndcg)}`, 'one user proves little: average them']} />
    </group>
  );
}
function R10Bars() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`${CFG.nTestUsers} test users, ${CFG.ni} items, top ${CFG.k}; coloured bar NDCG, grey bar recall`}</Label>
      {MODELS.map(([k, nm, col], i) => (
        <group key={k}>
          <Label position={[-4.75, 1.15 - i * 0.55, 0.1]} size={0.12} color={col} anchorX="left">{nm}</Label>
          {s(i) && <Hbar x0={-3.0} y={1.22 - i * 0.55} len={RUN[k].ndcg * 5} h={0.18} color={col} text={n3(RUN[k].ndcg)} />}
          {s(i) && <Hbar x0={-3.0} y={1.0 - i * 0.55} len={RUN[k].recall * 5} h={0.14} color="#cbd5e1" text={n3(RUN[k].recall)} />}
        </group>
      ))}
      <Card title="five systems, same test set" tone="green" rows={[`popularity: NDCG ${n3(RUN.pop.ndcg)}`, `MF (ids only): ${n3(RUN.mf.ndcg)}`, `tower, ids only: ${n3(RUN.ttIds.ndcg)}`, `tower + side features: ${n3(RUN.tt.ndcg)}`, `tower → ranker: ${n3(RUN.pipeline.ndcg)}`, `tower − MF: ${n3(PAIRED.tt.m)} [${n3(PAIRED.tt.lo)}, ${n3(PAIRED.tt.hi)}]`, `ids-only − MF: ${n3(PAIRED.ids.m)} [${n3(PAIRED.ids.lo)}, ${n3(PAIRED.ids.hi)}]`, `ranker − tower: ${n3(PAIRED.pipe.m)} [${n3(PAIRED.pipe.lo)}, ${n3(PAIRED.pipe.hi)}]`]} />
    </group>
  );
}
const CB: Bx = { x0: -4.5, y0: -1.3, w: 4.5, h: 2.7, xr: [0, CFG.epochs], yr: [0, 0.6] };
function R10Curve() {
  const first = CURVE[0], last = CURVE[CURVE.length - 1], bestMf = CURVE.reduce((a, c) => (c.mf > a.mf ? c : a));
  return (
    <group>
      <Axes b={CB} title="recall@10 on test users after each epoch (seed 1)" xt={[0, 5, 10, 15]} yt={[0, 0.2, 0.4, 0.6]} xl="epoch" ts={0.1}>
        <Poly b={CB} xy={CURVE.map((c) => [c.e, c.mf] as [number, number])} color={COL.amb} width={3} />
        <Poly b={CB} xy={CURVE.map((c) => [c.e, c.tt] as [number, number])} color={COL.grn} width={3} />
      </Axes>
      <Label position={[bx(CB, 8), by(CB, 0.16), 0.2]} size={0.12} color={COL.amb}>MF</Label>
      <Label position={[bx(CB, 8), by(CB, 0.55), 0.2]} size={0.12} color={COL.grn}>two-tower + side features</Label>
      <Card title="reading the curves" tone="green" rows={[`tower, epoch 1: ${n3(first.tt)}`, `tower, epoch ${last.e}: ${n3(last.tt)}`, `MF, epoch 1: ${n3(first.mf)}`, `MF best epoch ${bestMf.e}: ${n3(bestMf.mf)}, last ${n3(last.mf)}`, 'the tower learns fast, then overfits', 'MF is slower and then flat', 'this curve is measured on test users,', 'so it must not pick the stopping epoch']} />
    </group>
  );
}
function R10Groups() {
  const s = useRow();
  const names = ['fewest clicks', 'middle', 'most clicks'];
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">NDCG@10 by how many training clicks a user has (thirds)</Label>
      {BUCKET.map((b, i) => (
        <group key={i}>
          <Label position={[-4.75, 1.05 - i * 0.8, 0.1]} size={0.12} color={COL.slate} anchorX="left">{`${names[i]} (${b.lo}–${b.hi})`}</Label>
          {s(1 + i) && <Hbar x0={-2.7} y={1.12 - i * 0.8} len={b.mf * 4} h={0.2} color={COL.amb} text={n3(b.mf)} />}
          {s(1 + i) && <Hbar x0={-2.7} y={0.88 - i * 0.8} len={b.tt * 4} h={0.2} color={COL.grn} text={n3(b.tt)} />}
        </group>
      ))}
      <Label position={[-4.75, -1.5, 0.1]} size={0.115} color={COL.slate} anchorX="left">orange MF, green tower with side features</Label>
      <Card title="who gains most" tone="green" rows={BUCKET.map((b, i) => `${names[i]}: ${n3(b.mf)} → ${n3(b.tt)} (${b.tt - b.mf >= 0 ? '+' : '−'}${n3(Math.abs(b.tt - b.mf))})`).concat([`recall of the 50 candidates: ${n3(RECALL50)}`, 'side features help the sparse users', 'seed 1 shown; 3 seeds in the card above'])} />
    </group>
  );
}
export function TrainRunMovie() {
  return <Mv<R10> keys={['hand', 'bars', 'curve', 'groups']} dur={{ hand: dur(8), bars: dur(8), curve: dur(8), groups: dur(6) }}
    cap={{ hand: '1 · One user: recall@10 and NDCG@10 by hand', bars: '2 · Five systems, one test set', curve: '3 · Recall after each epoch', groups: '4 · Which users gain' }} names={{ hand: '1 one user', bars: '2 compare', curve: '3 curve', groups: '4 by activity' }}
    render={(k) => (k === 'hand' ? <R10Hand /> : k === 'bars' ? <R10Bars /> : k === 'curve' ? <R10Curve /> : <R10Groups />)} />;
}
void VB; void ITEMS;

/* ================= 11. serving ================= */
type V11 = 'hand' | 'bars' | 'sweep';
const SC = ['#94a3b8', COL.blu, COL.grn, COL.amb];
const c = (v: number) => v.toLocaleString('en-US');
function V11Hand() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`one request, ${BUDGET_MS} ms to spend (per-item costs are assumptions)`}</Label>
      {STAGES.map((_st, i) => s(i + 1) && <Node key={i} x={-4.0 + i * 1.5} y={0.4} w={1.3} h={0.7} label={['network', 'tower+ANN', 'ranker', 're-rank'][i]} color={SC[i]} size={0.11} />)}
      {STAGES.map((st, i) => s(i + 1) && <Label key={i} position={[-4.0 + i * 1.5, -0.25, 0.1]} size={0.13} color={SC[i]}>{`${nz(st.ms, 1)} ms`}</Label>)}
      {s(5) && <Label position={[-4.75, -0.9, 0.1]} size={0.15} color={COL.ink} anchorX="left">{`total ${nz(TOTAL_MS, 0)} ms of ${BUDGET_MS}`}</Label>}
      <Card title="adding up the stages" tone="amber" rows={['network and features: 8 ms', 'user tower + ANN lookup: 17 ms', '500 candidates × 0.05 ms = 25 ms', '50 slots × 0.1 ms = 5 ms for rules', `sum: 8+17+25+5 = ${nz(TOTAL_MS, 0)} ms`, `left over: ${BUDGET_MS - TOTAL_MS} ms`, 'ANN cost is flat: 10M items, 17 ms', 'ranker cost grows with candidates']} />
    </group>
  );
}
const SB: Bx = { x0: -4.5, y0: -1.3, w: 5.0, h: 2.6, xr: [0, 2100], yr: [0, 140] };
function V11Bars() {
  const s = useRow();
  let x = -4.2;
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">where the milliseconds go (bar length = ms)</Label>
      {STAGES.map((st, i) => { const len = st.ms * 0.04, x0 = x; x += len; return s(i) ? <group key={i}><Hbar x0={x0} y={0.5} len={len} h={0.5} color={SC[i]} /><Label position={[x0 + len / 2, 0.05, 0.1]} size={0.1} color={SC[i]}>{`${nz(st.ms, 0)}`}</Label></group> : null; })}
      <Label position={[-4.2 + BUDGET_MS * 0.04, 1.0, 0.1]} size={0.11} color={COL.red}>budget 100</Label>
      <R10Line />
      <Card title="a cascade" tone="amber" rows={STAGES.map((st) => `${st.name}: ${nz(st.ms, 0)} ms`).concat(['each stage sees fewer items', 'and spends more on each one', 'the ranker is the only knob here'])} />
    </group>
  );
}
const R10Line = () => <group><Arr a={[-4.2 + BUDGET_MS * 0.04, 0.9]} b={[-4.2 + BUDGET_MS * 0.04, 0.2]} color={COL.red} /></group>;
void SB;
function V11Sweep() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`total ms against how many candidates the ranker scores (budget ${BUDGET_MS})`}</Label>
      {SWEEP.map((p, i) => s(i) && <Hbar key={p.k} x0={-3.4} y={1.1 - i * 0.45} len={p.ms * 0.025} h={0.26} color={p.ms <= BUDGET_MS ? COL.grn : COL.red} text={`${nz(p.ms, 1)} ms`} label={`${c(p.k)} cands`} lx={-3.5} />)}
      <Card title="how many can we rank" tone="amber" rows={[`fixed part: ${nz(TOTAL_MS - STAGES[2].ms, 0)} ms`, `room: ${BUDGET_MS} − ${nz(TOTAL_MS - STAGES[2].ms, 0)} = ${nz(BUDGET_MS - (TOTAL_MS - STAGES[2].ms), 0)} ms`, `÷ 0.05 ms = ${c(K_RANK_MAX)} candidates at most`, `1,000 candidates: ${nz(SWEEP[3].ms, 0)} ms, fits`, `2,000 candidates: ${nz(SWEEP[4].ms, 0)} ms, too slow`, `yet in the seeded run 50 candidates`, `held ${n3(RECALL50)} of the hidden clicks`, 'a click cut early is gone for good']} />
    </group>
  );
}
export function ServeMovie() {
  return <Mv<V11> keys={['hand', 'bars', 'sweep']} dur={{ hand: dur(8), bars: dur(8), sweep: dur(8) }}
    cap={{ hand: '1 · Four stages add up to one request', bars: '2 · The cascade as lengths', sweep: '3 · How many candidates the ranker can take' }} names={{ hand: '1 by hand', bars: '2 bars', sweep: '3 sweep' }}
    render={(k) => (k === 'hand' ? <V11Hand /> : k === 'bars' ? <V11Bars /> : <V11Sweep />)} />;
}

/* ================= 12. summary ================= */
export function SummaryMovie() {
  const FL = [['ids', 'embedding rows'], ['towers', 'u · v'], ['ANN', 'top 500'], ['ranker', 'crosses, heads'], ['re-rank', 'slate of 10']];
  return <Mv<'flow'> keys={['flow']} dur={{ flow: dur(8) }} cap={{ flow: 'From ids to a slate of ten' }} names={{ flow: 'the funnel' }}
    render={() => <SumScene fl={FL} />} />;
}
function SumScene({ fl }: { fl: string[][] }) {
  const s = useRow();
  return (
    <group>
      {fl.map(([a, b], i) => s(i) && <group key={a}><Node x={-4.3 + i * 1.2} y={0.5} w={1.0} h={0.55} label={a} color={SC[i % 4]} size={0.13} /><Label position={[-4.3 + i * 1.2, 0.05, 0.1]} size={0.105} color={COL.slate}>{b}</Label>{i > 0 && <Arr a={[-4.3 + i * 1.2 - 0.65, 0.5]} b={[-4.3 + i * 1.2 - 0.52, 0.5]} />}</group>)}
      <Card title="what we worked out" tone="green" rows={[`lookup: one-hot picks a row`, `softmax loss: ${n3(BLOSS[0])} → push u`, `W&D, cross, FM: pair products`, `attention: weighted history`, `score = click × minutes`, `tower − MF: +${n3(PAIRED.tt.m)} NDCG`, `ranker − tower: ${n3(PAIRED.pipe.m)}`, `${nz(TOTAL_MS, 0)} ms of ${BUDGET_MS}`]} />
    </group>
  );
}
