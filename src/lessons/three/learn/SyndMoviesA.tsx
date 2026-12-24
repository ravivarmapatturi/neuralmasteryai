/**
 * Synthetic data for training story movies, part 1: why it pays, three generation patterns, verification, near-duplicate removal.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: syndStoryData.ts, rows: syndRows.ts.
 */
import {
  COST, EVOL, EXPAND, HUMAN_N, ITEMS, JM, JUDGE_KEEP_RIGHT, JUDGE_KEEP_WRONG, JUDGE_PREC, KEPT_COST, N_KEPT, N_RIGHT, NOJUDGE_PREC, PARA, PASS_ALL, PASS_DEDUP, PASS_VER, RIGHT, SEED, SYN_N, TH_LIST, VERIFIED, W0, W1,
  c, inter, keptAt, nz, opS, pc, shuffled, unionN, usd,
} from './syndStoryData';
import { r1g, r1h, r1p, r2a, r2b, r2c, r2g, r3g, r3h, r3p, r4g, r4h, r4p } from './syndRows';
import { Bars, Cell, COL, FILL, Grid, Ln, Note, Story, Tab, VB, useRow, type Sc } from './SyndKit';

const f3 = (v: number) => nz(v, 3);

/* ================= 1. why synthetic data ================= */
function W1Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`the same ${usd(COST.budget)}, spent two ways`}</Note>
      <Tab x={-4.7} top={1.35} cols={['each', 'kept', 'examples']} cw={1.0} lw={1.4} ch={0.5} rows={[
        { label: 'by hand', cells: [{ t: usd(COST.human), fill: FILL.blu }, { t: '100%', fill: FILL.blu }, { t: c(HUMAN_N), fill: FILL.blu }] },
        { label: 'generated', cells: [{ t: usd(COST.gen), fill: FILL.ok }, { t: pc(PASS_ALL, 1), fill: FILL.ok }, { t: c(SYN_N), fill: FILL.ok }] },
      ]} show={(i) => (i === 0 ? s(1) : s(5))} />
      {s(4) && <Ln x={-4.7} y={-0.15} t={`cost per kept = ${usd(KEPT_COST)}`} color={COL.grn} />}
      {s(6) && <Ln x={-4.7} y={-0.6} t={`${nz(SYN_N / HUMAN_N, 0)} × the examples for the same money`} color={COL.red} size={0.13} />}
    </group>
  );
}
const GRID_ORDER = shuffled(Array.from({ length: COST.cells }, (_, i) => i), 9);
function W1Pic() {
  const s = useRow();
  const human = new Set(GRID_ORDER.slice(0, COST.humanCells));
  return (
    <group>
      <Note y={1.78}>{`${COST.cells} topic cells: blue reached by writers, green by a quota`}</Note>
      {Array.from({ length: COST.cells }, (_, i) => {
        const h = human.has(i), fill = s(3) ? (h ? '#bfdbfe' : '#bbf7d0') : s(1) ? (h ? '#bfdbfe' : '#f1f5f9') : '#f1f5f9';
        return s(0) && <Cell key={i} x={-4.4 + (i % 10) * 0.46} y={1.3 - Math.floor(i / 10) * 0.34} w={0.44} h={0.32} fill={fill} />;
      })}
      {s(2) && <Ln x={-4.7} y={-0.95} t={`writers: ${COST.humanCells} cells, ${c(HUMAN_N / COST.humanCells)} examples each`} color={COL.blu} />}
      {s(3) && <Ln x={-4.7} y={-1.25} t={`quota: all ${COST.cells} cells, ${c(Math.floor(SYN_N / COST.cells))} each`} color={COL.grn} />}
    </group>
  );
}
function W1Gen() {
  const s = useRow();
  const ps = [0.9, 0.667, 0.3, 0.05];
  return (
    <group>
      <Note y={1.78}>{`cost per kept example by keep rate (hand: ${usd(COST.human)})`}</Note>
      <Bars x0={-3.0} top={1.3} gap={0.42} W={2.6} max={COST.human} show={(i) => s(i === 0 ? 0 : i)} items={[
        { label: 'by hand', v: COST.human, color: COL.blu, text: usd(COST.human) },
        ...ps.map((p) => ({ label: `keep ${nz(p, 3)}`, v: COST.gen / p, color: COL.grn, text: usd(COST.gen / p) })),
      ]} />
      {s(5) && <Ln x={-4.7} y={-1.0} t="the money is in the checking, not the generating" color={COL.slate} />}
    </group>
  );
}
export function WhyMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · The same budget, two ways', title: 'cost per kept example', tone: 'teal', Draw: W1Hand, rows: r1h },
    { key: 'pic', name: '2 coverage', cap: '2 · Which topics get examples', title: 'coverage', tone: 'amber', Draw: W1Pic, rows: r1p },
    { key: 'gen', name: '3 break-even', cap: '3 · How low can the keep rate go', title: 'the break-even keep rate', tone: 'green', Draw: W1Gen, rows: r1g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 2. generation patterns ================= */
function G2A() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>one seed, three paraphrases, same answer</Note>
      {s(0) && <Cell x={-2.5} y={1.3} w={4.5} h={0.34} fill={FILL.blu} text={SEED.q} size={0.1} />}
      {PARA.map((p, i) => s(3 + i) && <Cell key={i} x={-2.5} y={0.75 - i * 0.42} w={4.7} h={0.34} fill={FILL.neu} text={p} size={0.08} />)}
      {s(1) && <Ln x={-4.7} y={-0.7} t={`${SEED.a} + ${SEED.b} = ${SEED.ans}`} color={COL.grn} size={0.14} />}
      {s(6) && <Ln x={-4.7} y={-1.1} t="every paraphrase keeps 12, 7 and 19" color={COL.slate} />}
    </group>
  );
}
function G2B() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>three tasks drawn from a pool (seeded shuffle)</Note>
      {EXPAND.map((it, i) => s(1 + i) && (
        <group key={i}>
          <Cell x={-2.9} y={1.2 - i * 0.55} w={3.8} h={0.4} fill={FILL.vio} text={it.q} size={0.072} />
          <Cell x={-0.35} y={1.2 - i * 0.55} w={1.3} h={0.4} fill={FILL.ok} text={`${it.a} ${opS(it.op)} ${it.b} = ${it.ans}`} size={0.095} />
        </group>
      ))}
      {s(4) && <Ln x={-4.7} y={-0.7} t="new domain, new numbers, new operation" color={COL.vio} />}
    </group>
  );
}
function G2C() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>each level adds one operation; the answer is recomputed</Note>
      {EVOL.map((e, i) => s(1 + i) && <VB key={i} x={-3.7 + i * 1.5} y0={-1.0} w={0.8} h={0.6 + i * 0.6} color={[COL.blu, COL.org, COL.red][i]} label={`level ${i + 1}`} text={`= ${e.val}`} />)}
      {s(1) && <Ln x={-4.7} y={1.4} t="12 + 7" color={COL.blu} />}
      {s(2) && <Ln x={-3.2} y={1.4} t="− 5" color={COL.org} />}
      {s(3) && <Ln x={-1.7} y={1.4} t="× 3" color={COL.red} />}
      {s(4) && <Ln x={-4.7} y={-1.55} t={`operations 1, 2, 3; words ${EVOL.map((e) => e.words).join(', ')}`} color={COL.slate} />}
    </group>
  );
}
function G2G() {
  const s = useRow();
  const m = (b: boolean) => ({ t: b ? 'changes' : '—', fill: b ? FILL.ok : FILL.neu });
  return (
    <group>
      <Note y={1.78}>what each pattern changes</Note>
      <Tab x={-4.7} top={1.3} cols={['words', 'topic', 'steps']} cw={0.95} lw={1.5} ch={0.45} rows={[
        { label: 'paraphrase', cells: [m(true), m(false), m(false)] }, { label: 'self-instruct', cells: [m(true), m(true), m(false)] }, { label: 'evol', cells: [m(true), m(false), m(true)] },
      ]} show={(i) => s(i)} />
      {s(3) && <Ln x={-4.7} y={-0.3} t="candidates, not facts: the next step decides" color={COL.red} />}
    </group>
  );
}
export function PatternsMovie() {
  const scenes: Sc[] = [
    { key: 'a', name: '1 paraphrase', cap: '1 · One seed, three rewordings', title: 'seed to paraphrase', tone: 'teal', Draw: G2A, rows: r2a },
    { key: 'b', name: '2 expand', cap: '2 · New tasks drawn from a pool', title: 'self-instruct style', tone: 'violet', Draw: G2B, rows: r2b },
    { key: 'c', name: '3 harder', cap: '3 · The same problem, one step harder each time', title: 'evol style', tone: 'amber', Draw: G2C, rows: r2c },
    { key: 'g', name: '4 compared', cap: '4 · What each pattern buys', title: 'three patterns', tone: 'green', Draw: G2G, rows: r2g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 3. verification ================= */
function V3Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the 12 generated items; red failed the recomputed answer</Note>
      {ITEMS.map((_, i) => {
        const bad = !RIGHT[i], on = bad ? s(1 + (i === 9 ? 1 : 0)) : s(3);
        return s(0) && <Cell key={i} x={-4.2 + (i % 6) * 0.74} y={1.2 - Math.floor(i / 6) * 0.55} w={0.68} h={0.46} fill={on ? (bad ? FILL.bad : FILL.ok) : FILL.neu} text={`#${i + 1}`} size={0.12} />;
      })}
      {s(1) && <Ln x={-4.7} y={0.0} t={`#5: 9 × 11 = 99, wrote 98`} color={COL.red} size={0.12} />}
      {s(2) && <Ln x={-4.7} y={-0.3} t={`#10: 14 × 5 = 70, wrote 72`} color={COL.red} size={0.12} />}
      {s(3) && <Ln x={-4.7} y={-0.75} t={`${N_RIGHT} of 12 pass: ${pc(PASS_VER, 1)}`} color={COL.grn} size={0.13} />}
    </group>
  );
}
function V3Pic() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>share of kept items that are right, by filter</Note>
      <Bars x0={-3.3} top={1.3} gap={0.5} W={2.6} max={1} show={(i) => s([4, 3, 4][i])} items={[
        { label: 'no filter', v: NOJUDGE_PREC, color: COL.slate, text: pc(NOJUDGE_PREC, 1) },
        { label: 'judge', v: JUDGE_PREC, color: COL.amb, text: pc(JUDGE_PREC, 1) },
        { label: 'execution', v: 1, color: COL.grn, text: '100%' },
      ]} />
      {s(2) && <Ln x={-4.7} y={-0.5} t={`judge keeps ${nz(JUDGE_KEEP_RIGHT, 1)} right and ${nz(JUDGE_KEEP_WRONG, 1)} wrong`} color={COL.amb} />}
      {s(5) && <Ln x={-4.7} y={-0.85} t="and loses a right item on average" color={COL.red} />}
    </group>
  );
}
function V3Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>items left after each gate</Note>
      <Bars x0={-3.3} top={1.3} gap={0.5} W={2.6} max={12} show={(i) => s(i)} items={[
        { label: 'generated', v: 12, color: COL.slate, text: '12' }, { label: 'verified', v: N_RIGHT, color: COL.blu, text: `${N_RIGHT}  (${pc(PASS_VER, 1)})` },
        { label: 'distinct', v: N_KEPT, color: COL.grn, text: `${N_KEPT}  (${pc(PASS_DEDUP, 0)} more)` },
      ]} />
      {s(1) && <Ln x={-4.7} y={-0.4} t={`${pc(PASS_VER, 1)} × ${pc(PASS_DEDUP, 0)} = ${pc(PASS_ALL, 1)}`} color={COL.grn} size={0.13} />}
    </group>
  );
}
export function VerifyMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Recomputing every answer', title: 'the execution check', tone: 'teal', Draw: V3Hand, rows: r3h },
    { key: 'pic', name: '2 a judge', cap: '2 · A judge that does not run the numbers', title: 'precision of the kept set', tone: 'amber', Draw: V3Pic, rows: r3p },
    { key: 'gen', name: '3 the funnel', cap: '3 · Pass rates multiply down the funnel', title: 'generated to kept', tone: 'green', Draw: V3Gen, rows: r3g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 4. dedup ================= */
function D4Hand() {
  const s = useRow();
  const all = [...W0, ...W1.filter((w) => !W0.includes(w))];
  return (
    <group>
      <Note y={1.78}>distinct words of #1 (blue) and the one more in #2 (amber)</Note>
      {all.map((w, i) => {
        const extra = !W0.includes(w), show = extra ? s(0) : s(0);
        return show && <Cell key={w} x={-4.2 + (i % 6) * 0.72} y={1.25 - Math.floor(i / 6) * 0.45} w={0.68} h={0.38} fill={extra ? FILL.amb : FILL.blu} text={w} size={0.1} />;
      })}
      {s(2) && <Ln x={-4.7} y={0.1} t={`shared ${inter(ITEMS[0].q, ITEMS[1].q)}, combined ${unionN(ITEMS[0].q, ITEMS[1].q)}`} color={COL.slate} />}
      {s(2) && <Ln x={-4.7} y={-0.3} t={`J = ${inter(ITEMS[0].q, ITEMS[1].q)} / ${unionN(ITEMS[0].q, ITEMS[1].q)} = ${f3(JM[0][1])}`} color={COL.red} size={0.15} />}
      {s(4) && <Ln x={-4.7} y={-0.85} t={`#7 against #6: ${f3(JM[VERIFIED.indexOf(5)][VERIFIED.indexOf(6)])}`} color={COL.red} />}
    </group>
  );
}
function D4Pic() {
  const s = useRow();
  const n = VERIFIED.length;
  return (
    <group>
      <Note y={1.78}>Jaccard of every pair of the 10 verified items</Note>
      {s(0) && <Grid x={-3.9} top={1.25} cw={0.34} ch={0.26} size={0.075} vals={JM.map((r, i) => r.map((v, j) => (i !== j && v >= 0.5 ? nz(v, 2).replace(/^0/, '') : '')))} rows={VERIFIED.map((i) => `#${i + 1}`)} cols={VERIFIED.map((i) => String(i + 1))} shade={JM.map((r, i) => r.map((v, j) => (i === j ? 0.08 : v)))} />}
      {s(2) && <Ln x={-4.7} y={1.25 - n * 0.26 - 0.25} t="dark cells: #1/#2 and #6/#7" color={COL.red} />}
    </group>
  );
}
function D4Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>items kept of the 10 verified, by threshold</Note>
      <Bars x0={-3.3} top={1.3} gap={0.45} W={2.4} max={10} show={(i) => s(i)} items={TH_LIST.map((t) => ({ label: `J ≥ ${t}`, v: keptAt(t), color: t === 0.6 ? COL.grn : COL.blu, text: String(keptAt(t)) }))} />
      {s(1) && <Ln x={-4.7} y={-0.7} t="a low threshold also drops items that differ" color={COL.slate} />}
    </group>
  );
}
export function DedupMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Two sets of words, one fraction', title: 'Jaccard by hand', tone: 'teal', Draw: D4Hand, rows: r4h },
    { key: 'pic', name: '2 all pairs', cap: '2 · Every pair of the verified items', title: 'the similarity grid', tone: 'amber', Draw: D4Pic, rows: r4p },
    { key: 'gen', name: '3 threshold', cap: '3 · The threshold decides how much goes', title: 'threshold and scale', tone: 'green', Draw: D4Gen, rows: r4g },
  ];
  return <Story scenes={scenes} />;
}
