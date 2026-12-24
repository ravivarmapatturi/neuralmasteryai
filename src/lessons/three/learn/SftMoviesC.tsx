/**
 * Supervised fine-tuning story movies, part 3: data quality against quantity, forgetting and replay, win rate with an interval, the cheat sheet.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: sftStoryData.ts.
 */
import { useSceneTime } from '../Movie3D';
import {
  BASE0, BEST_E, CLOSED, MAIN, MAX_E, QUAL, REPLAY, S2_N, S2_TPL, S3_EXMEAN, S3_TOKMEAN, S4_ALLOWED, S4_CAUSAL, S4_WASTE_BATCH, S4_SLOTS_BATCH, S4_WASTE_PACK, S4_SLOTS_PACK, S5_CAP, S5, S5_EPOCHS, S6, S6_STEPS, S6_WARM,
  S9_CLEAN192, S9_EXACT, S9_J, S9_NORM, S9_NOISE, S9_ROWS, S9_THR, SIZES, S11_EX, VAL0, WIN, ci, ciOf, f2, f3, needN, nOf, norm, pc, rate, se, type Tally,
} from './sftStoryData';
import { Bars, Card, Cell, COL, FILLS, Label, Lines, Mv, Note, R, Tab, dur, useRow, type Bx } from './SftKit';

const sd = (v: number) => (v >= 0 ? '+' : '−') + f3(Math.abs(v));
const r3 = (v: number) => f3(v).replace(/^0/, '');
const ivl = (t: Tally) => { const [lo, hi] = ciOf(t); return `[${r3(lo)}, ${r3(hi)}]`; };

/* ================= 9. data quality and quantity ================= */
type C9 = 'dedup' | 'runs' | 'size';
function C9Dedup() {
  const s = useRow();
  const seen = new Set<string>(), seenN = new Set<string>();
  const status = S9_ROWS.map((q) => { const e = seen.has(q), n = seenN.has(norm(q)); seen.add(q); seenN.add(norm(q)); return { exact: e, near: n }; });
  return (
    <group>
      <Note y={1.78}>ten scraped prompts (made up): which ones are copies?</Note>
      {S9_ROWS.map((q, i) => (
        <group key={i}>
          <Label position={[-4.75, 1.4 - i * 0.29, 0.1]} size={0.1} color={COL.slate} anchorX="left">{String(i + 1)}</Label>
          <Label position={[-4.5, 1.4 - i * 0.29, 0.1]} size={0.105} color={s(3) && status[i].near ? COL.red : s(2) && status[i].exact ? COL.red : COL.ink} anchorX="left">{q}</Label>
        </group>
      ))}
      {s(3) && <Label position={[-4.75, -1.75, 0.1]} size={0.12} color={COL.red} anchorX="left">red: a copy of an earlier row (rows 3 and 9 exact, 2 and 7 after cleaning)</Label>}
      <Card title="remove copies, by hand" tone="rose" rows={['10 rows from a scrape (made up)', `exact text match: ${S9_EXACT} distinct (rows 3 and 9 repeat)`, `lower-case, no punctuation: ${S9_NORM} distinct`, `rows 4 and 5 share ${S9_J.i} of ${S9_J.u} words = ${f2(S9_J.j, 2)}`, `threshold ${S9_THR} (assumed): both kept`, 'copies ×4 of 48 prompts = 4 passes over 48 prompts']} />
    </group>
  );
}
function C9Runs() {
  const s = useRow();
  const items: [string, keyof typeof QUAL][] = [['clean, 48 rows', 'clean48'], ['clean, 192 rows', 'clean192'], ['40% noise, 48', 'noisy48'], ['40% noise, 192', 'noisy192']];
  return (
    <group>
      <Note y={1.78}>share of the gap to the best possible loss closed at the best epoch</Note>
      <Bars x0={-2.9} top={1.25} gap={0.45} W={2.2} max={0.6} show={(i) => s([1, 2, 3, 4][i])} items={items.map(([l, k], i) => ({ label: l, v: CLOSED(QUAL[k].bestVal), color: i < 2 ? COL.grn : COL.org, text: pc(CLOSED(QUAL[k].bestVal), 0) }))} />
      {s(5) && <Label position={[-4.75, -0.8, 0.1]} size={0.13} color={COL.slate} anchorX="left">mean of 10 worlds; random labels, not wrong-but-confident ones</Label>}
      <Card title="four datasets, one recipe" tone="blue" rows={['same model, same learning rate, 10 worlds each', `clean 48: held-out ${f3(QUAL.clean48.bestVal)} at epoch ${QUAL.clean48.best}`, `clean 192: ${f3(QUAL.clean192.bestVal)}`, `40% noise, 48 rows: ${f3(QUAL.noisy48.bestVal)} at epoch ${QUAL.noisy48.best}`, `40% noise, 192 rows: ${f3(QUAL.noisy192.bestVal)} at epoch ${QUAL.noisy192.best}`, `noise costs ${f3(QUAL.noisy192.bestVal - QUAL.clean192.bestVal)} at 192 rows; 4× the rows still wins`]} />
    </group>
  );
}
function C9Size() {
  const s = useRow();
  const c96 = SIZES.find((q) => q.n === 96)!;
  return (
    <group>
      <Note y={1.78}>more clean rows, best epoch: share of the gap closed</Note>
      <Tab x={-4.75} top={1.3} cols={['best', 'closed', 'old task']} lw={0.9} cw={0.9} ch={0.36} size={0.105} show={(i) => s(Math.min(i + 1, 3))}
        rows={SIZES.map((q) => ({ label: `${q.n} rows`, cells: [{ t: f3(q.bestVal) }, { t: pc(CLOSED(q.bestVal), 0), fill: FILLS.ok }, { t: f3(q.bestBase), fill: FILLS.amb }] }))} />
      <Card title="quantity against quality, in this toy" tone="amber" rows={[`rows ${SIZES.map((q) => q.n).join(', ')}, same recipe`, `closed: ${SIZES.map((q) => pc(CLOSED(q.bestVal), 0)).join(', ')}`, `40% noise on 192 rows leaves 0.6 × 192 = ${f2(S9_CLEAN192, 0)} clean ones`, `clean 96: ${pc(CLOSED(c96.bestVal), 0)}; 192 noisy: ${pc(CLOSED(QUAL.noisy192.bestVal), 0)}; clean 192: ${pc(CLOSED(QUAL.clean192.bestVal), 0)}`, `noise here acts like throwing ${pc(S9_NOISE, 0)} of the rows away`, 'wrong-but-consistent labels would hurt more than random ones']} />
    </group>
  );
}
export function QualityMovie() {
  return <Mv<C9> keys={['dedup', 'runs', 'size']} dur={{ dedup: dur(6), runs: dur(6), size: dur(6) }}
    cap={{ dedup: '1 · Finding copies', runs: '2 · Clean against noisy, small against large', size: '3 · Data size' }} names={{ dedup: '1 copies', runs: '2 four datasets', size: '3 data size' }}
    render={(k) => (k === 'dedup' ? <C9Dedup /> : k === 'runs' ? <C9Runs /> : <C9Size />)} />;
}

/* ================= 10. forgetting and replay ================= */
type C10 = 'measure' | 'curve' | 'replay';
function C10Measure() {
  const s = useRow();
  const E = [0, BEST_E, MAX_E];
  return (
    <group>
      <Note y={1.78}>loss on the old task (held-out base-style contexts) as the new task is learned</Note>
      <Bars x0={-2.9} top={1.25} gap={0.4} W={2.2} max={1.6} show={(i) => s([1, 2, 3, 1, 2, 3][i])} items={[
        ...E.map((e) => ({ label: `old, epoch ${e}`, v: MAIN.base[e], color: COL.blu, text: f3(MAIN.base[e]) })),
        ...E.map((e) => ({ label: `new, epoch ${e}`, v: MAIN.val[e], color: COL.red, text: f3(MAIN.val[e]) }))]} />
      <Card title="what we lose on the old task" tone="rose" rows={['old task: contexts from the pretraining distribution', `before training: ${f3(BASE0)} (the best it can do)`, `epoch ${BEST_E}: ${f3(MAIN.base[BEST_E])}, ${sd(MAIN.base[BEST_E] - BASE0)}; new task ${f3(MAIN.val[BEST_E])}`, `epoch ${MAX_E}: ${f3(MAIN.finBase)}, ${sd(MAIN.finBase - BASE0)} = ${pc((MAIN.finBase - BASE0) / BASE0, 1)}`, `new task at ${MAX_E}: ${f3(MAIN.finVal)} vs ${f3(VAL0)} at the start`, 'even the best epoch gives up a little old skill']} />
    </group>
  );
}
function C10Curve() {
  const s = useRow();
  const t = useSceneTime();
  const b: Bx = { x0: -4.6, y0: -1.4, w: 4.8, h: 2.7, xr: [0, MAX_E], yr: [-0.1, 0.6] };
  const p = s(5) ? 1 : Math.min(1, Math.max(0.05, t / 5));
  return (
    <group>
      <Note y={1.78}>change from the starting loss (below 0 is better): red new task, blue old task</Note>
      <Lines b={b} title="change in loss" xl="epoch" xt={[0, 10, 20, 30]} yt={[0, 0.2, 0.4]} p={p} series={[
        { xy: MAIN.epoch.map((e, j) => [e, MAIN.val[j] - VAL0] as [number, number]), color: COL.red }, { xy: MAIN.epoch.map((e, j) => [e, MAIN.base[j] - BASE0] as [number, number]), color: COL.blu }]} />
      <Card title="two curves, one run" tone="blue" rows={['the same run, both losses as changes from epoch 0', `epoch ${BEST_E}: new ${sd(MAIN.val[BEST_E] - VAL0)}, old ${sd(MAIN.base[BEST_E] - BASE0)}`, `epoch 12: new ${sd(MAIN.val[12] - VAL0)}, old ${sd(MAIN.base[12] - BASE0)}`, `epoch ${MAX_E}: new ${sd(MAIN.finVal - VAL0)}, old ${sd(MAIN.finBase - BASE0)}`, 'old task never improves: every step moves away from it', 'cure ideas are in the continual-learning lesson']} />
    </group>
  );
}
function C10Replay() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>mix base-style rows into the training set; every run takes the same 48 steps</Note>
      <Tab x={-4.75} top={1.3} cols={['replay', 'epochs', 'new task', 'old task']} lw={0.9} cw={0.85} ch={0.4} size={0.105} show={(i) => s(i + 1)}
        rows={REPLAY.map((r) => ({ label: `${r.m} rows`, cells: [{ t: pc(r.m / (48 + r.m), 0) }, { t: String(r.epochs) }, { t: f3(r.finVal), fill: FILLS.neu }, { t: f3(r.finBase), fill: r.m > 0 ? FILLS.ok : FILLS.amb }] }))} />
      <Card title="replay: a dial, not a cure" tone="green" rows={['48 assistant rows + m replay rows, 48 steps each', ...REPLAY.map((r) => `${r.m} replay: new ${f3(r.finVal)}, old ${f3(r.finBase)}`), `old ${sd(REPLAY[3].finBase - REPLAY[0].finBase)}, new ${sd(REPLAY[3].finVal - REPLAY[0].finVal)} from 0 to 144`]} />
    </group>
  );
}
export function ForgetMovie() {
  return <Mv<C10> keys={['measure', 'curve', 'replay']} dur={{ measure: dur(6), curve: dur(6), replay: dur(7) }}
    cap={{ measure: '1 · Measuring what is lost', curve: '2 · Two curves from one run', replay: '3 · Replaying old data' }} names={{ measure: '1 measure', curve: '2 curves', replay: '3 replay' }}
    render={(k) => (k === 'measure' ? <C10Measure /> : k === 'curve' ? <C10Curve /> : <C10Replay />)} />;
}

/* ================= 11. win rate with an interval ================= */
type C11 = 'hand' | 'sim' | 'size';
const X0 = -4.2, XW = 3.6;
function Interval({ y, t, color = COL.blu, label }: { y: number; t: Tally; color?: string; label?: string }) {
  const [lo, hi] = ciOf(t), p = rate(t), x = (v: number) => X0 + Math.max(0, Math.min(1, v)) * XW;
  return (
    <group>
      <R x={X0} y={y - 0.01} w={XW} h={0.02} color="#cbd5e1" z={0.04} />
      <R x={x(0.5) - 0.01} y={y - 0.13} w={0.02} h={0.26} color={COL.slate} z={0.05} />
      <R x={x(lo)} y={y - 0.07} w={Math.max(x(hi) - x(lo), 0.02)} h={0.14} color={color} opacity={0.55} z={0.06} />
      <R x={x(p) - 0.025} y={y - 0.12} w={0.05} h={0.24} color={color} z={0.08} />
      {label && <Label position={[X0, y + 0.3, 0.1]} size={0.1} color={COL.slate} anchorX="left">{label}</Label>}
    </group>
  );
}
function C11Hand() {
  const s = useRow();
  const ex = WIN.bigVsBase.ex20, n = nOf(S11_EX), p = rate(S11_EX), sE = se(S11_EX), [lo, hi] = ciOf(S11_EX);
  return (
    <group>
      <Note y={1.78}>20 prompts; a judge compares two answers: W win, T tie (same token), L loss</Note>
      {[...ex].map((c, i) => s(1) && <Cell key={i} x={-4.55 + (i % 10) * 0.42} y={1.25 - Math.floor(i / 10) * 0.4} w={0.42} h={0.4} fill={c === 'W' ? FILLS.ok : c === 'L' ? FILLS.bad : FILLS.neu} text={c} size={0.13} />)}
      {s(4) && <Interval y={-0.1} t={S11_EX} label={`${r3(p)} [${r3(lo)}, ${r3(hi)}]; scale 0 to 1, line at .5`} />}
      {s(5) && <Label position={[-4.75, -0.75, 0.1]} size={0.13} color={COL.red} anchorX="left">the interval holds .5: no verdict from 20</Label>}
      <Card title="a win rate with its interval" rows={[`${n} prompts, one judgment each`, `W ${S11_EX.win}, T ${S11_EX.tie}, L ${S11_EX.loss}`, `win rate (ties half): (${S11_EX.win} + ${f2(S11_EX.tie / 2, 1)}) / ${n} = ${f3(p)}`, `spread √(p(1−p)/n) = ${f3(sE)}; ±1.96 × = ±${f3(1.96 * sE)}`, `interval [${f3(lo)}, ${f3(hi)}], and .5 is inside`, '20 prompts cannot tell a small gain from luck']} />
    </group>
  );
}
function C11Sim() {
  const s = useRow();
  const rows: [string, Tally, string][] = [
    ['384 rows, 200', WIN.bigVsBase.first, COL.blu], ['384 rows, 2000', WIN.bigVsBase.pooled, COL.blu], ['48 rows, 2000', WIN.tunedVsBase.pooled, COL.org], ['30 ep vs 6 ep', WIN.overVsTuned.pooled, COL.red],
  ].map(([a, b, c]) => [a as string, b as Tally, c as string]);
  return (
    <group>
      <Note y={1.78}>tuned model against the untuned one (a stand-in judge: the true chance of the sampled token)</Note>
      {rows.map(([l, t, col], i) => s(i + 1) && <Interval key={i} y={1.2 - i * 0.62} t={t} color={col} label={`${l}: ${r3(rate(t))} ${ivl(t)}`} />)}
      <Card title="same test, more prompts" tone="blue" rows={[`384 rows vs base, 200 prompts: ${S11win(WIN.bigVsBase.first)}`, `2000 prompts: ${S11win(WIN.bigVsBase.pooled)}`, `48 rows vs base, 2000: ${S11win(WIN.tunedVsBase.pooled)}`, `30 epochs vs 6, same rows: ${S11win(WIN.overVsTuned.pooled)}`, 'half-width 1.96 √(p(1−p)/n): 10× prompts, 0.32× the width', 'pooled worlds are treated as independent: slightly optimistic']} />
    </group>
  );
}
const S11win = (t: Tally) => `${t.win}/${t.tie}/${t.loss} → ${r3(rate(t))} ${ivl(t)}`;
function C11Size() {
  const s = useRow();
  const hs = [0.1, 0.05, 0.02, 0.01];
  const T = WIN.bigVsBase.pooled, dec = T.win + T.loss, pd = T.win / dec, hd = 1.96 * Math.sqrt((pd * (1 - pd)) / dec);
  return (
    <group>
      <Note y={1.78}>prompts needed for a given half-width, at a win rate near .5</Note>
      <Bars x0={-2.9} top={1.25} gap={0.45} W={2.2} max={needN(0.5, 0.01)} show={(i) => s(i + 1)} items={hs.map((h) => ({ label: `±${Math.round(h * 100)} ${h === 0.01 ? 'point' : 'points'}`, v: needN(0.5, h), color: COL.blu, text: ci(needN(0.5, h)) }))} />
      <Card title="how many prompts" tone="amber" rows={[`n = 1.96² × p(1−p) / h², p = .5`, `h = .05: 3.84 × .25 / .0025 = ${ci(needN(0.5, 0.05))}`, `h = .02: ${ci(needN(0.5, 0.02))}; h = .01: ${ci(needN(0.5, 0.01))}`, `ties carry no signal: ${T.win} wins + ${T.loss} losses = ${dec} decisive of ${nOf(T)}`, `decisive-only rate ${r3(pd)} ± ${r3(hd)}`, 'a gain of 1 point needs about 10,000 prompts']} />
    </group>
  );
}
export function WinMovie() {
  return <Mv<C11> keys={['hand', 'sim', 'size']} dur={{ hand: dur(6), sim: dur(6), size: dur(6) }}
    cap={{ hand: '1 · Twenty prompts by hand', sim: '2 · Four comparisons with intervals', size: '3 · How many prompts' }} names={{ hand: '1 by hand', sim: '2 comparisons', size: '3 how many' }}
    render={(k) => (k === 'hand' ? <C11Hand /> : k === 'sim' ? <C11Sim /> : <C11Size />)} />;
}

/* ================= 12. cheat sheet ================= */
type Q12 = 'tokens' | 'training' | 'evidence';
const sheet = (cols: string[], rows: [string, string, string][], title: string, note: string, how: string[]) => {
  return function Sheet() {
    const s = useRow();
    return (
      <group>
        <Note y={1.78}>{note}</Note>
        <Tab x={-4.75} top={1.3} cols={cols} lw={1.9} cw={1.3} ch={0.4} size={0.105} show={(i) => s(i + 1)} rows={rows.map(([l, a, b]) => ({ label: l, cells: [{ t: a, fill: FILLS.blu }, { t: b, fill: FILLS.amb }] }))} />
        <Card title={title} tone="green" rows={how} />
      </group>
    );
  };
};
const TokSheet = sheet(['value', 'rule'], [
  ['template, 1 pair', pc(S2_TPL / S2_N, 1), 'mark / tok'], ['padding to 12', pc(S4_WASTE_BATCH / S4_SLOTS_BATCH, 1), '1 − used'], ['padding, packed', pc(S4_WASTE_PACK / S4_SLOTS_PACK, 1), 'first-fit'],
  ['block-mask pairs', `${S4_ALLOWED} of ${S4_CAUSAL}`, 'ΣL(L+1)/2'], ['token / example', `${f3(S3_TOKMEAN)} / ${f3(S3_EXMEAN)}`, 'sums, counts'],
], 'count the tokens', 'what the data costs before any learning', ['every turn is framed by markers: train and serve alike', 'padding is compute spent on nothing', 'pack, and mask so examples cannot see each other', 'average per token or per example: choose, then keep it']);
const TrainSheet = sheet(['value', 'rule'], [
  ['steps, 3 epochs', ci(S6_STEPS), 'n/b × ep'], ['warm-up', `${S6_WARM} steps`, '5%'], ['peak learning rate', '2e-5', '15× lower'],
  ['passes, small source', f2(S5_EPOCHS[3], 1), `cap ${S5_CAP}`], ['best epoch, toy', String(BEST_E), 'held-out'],
], 'set the schedule', 'sizes and rates assumed; the toy rows are baked', ['steps = examples / batch × epochs', 'warm up, then cosine to a floor', 'cap the passes over any small source', 'stop on held-out loss, not on train loss']);
const EvSheet = sheet(['value', 'rule'], [
  ['old-task loss, epoch 6', f3(MAIN.base[BEST_E]), `start ${f3(BASE0)}`], ['gap, epoch 30', f3(MAIN.finVal - MAIN.finTr), 'overfit'], ['win rate, 384 rows', `${r3(rate(WIN.bigVsBase.pooled))}`, ivl(WIN.bigVsBase.pooled)],
  ['prompts for ±2 points', ci(needN(0.5, 0.02)), 'z²pq/h²'], ['gap closed, 48 rows', pc(CLOSED(MAIN.bestVal), 0), 'best epoch'],
], 'read the evidence', 'toy numbers: the shape of the evidence, not a benchmark', ['keep a held-out set for the old task as well', 'a win rate needs its interval and its n', 'ties carry no signal', 'more clean rows closed more of the gap here']);
export function SheetMovie() {
  return <Mv<Q12> keys={['tokens', 'training', 'evidence']} dur={{ tokens: dur(5), training: dur(5), evidence: dur(5) }}
    cap={{ tokens: '1 · Count the tokens', training: '2 · Set the schedule', evidence: '3 · Read the evidence' }} names={{ tokens: '1 tokens', training: '2 schedule', evidence: '3 evidence' }}
    render={(k) => (k === 'tokens' ? <TokSheet /> : k === 'training' ? <TrainSheet /> : <EvSheet />)} />;
}
void S5; void S6;
