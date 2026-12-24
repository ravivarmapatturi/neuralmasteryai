/**
 * Synthetic data for training story movies, part 2: diversity metrics, rejection sampling of reasoning traces, the real : synthetic ratio, the seeded toy run with synthetic rows added.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: syndStoryData.ts + syndRuns.json, rows: syndRows.ts.
 */
import {
  A, BATCHES, CFG, D1, D2, EPOCH, M_LIST, MIXES, PS, RS, STAGE_D, TOK_SHARE_REAL, TRACES, TR_MATCH, TR_STEPS, ROW_SHARE_REAL, atLeast, c, mixKey, nz, pc, ratioOf,
} from './syndStoryData';
import { r5g, r5h, r5p, r6g, r6h, r6p, r7g, r7h, r7p, r8g, r8h, r8p } from './syndRows';
import { Bars, Cell, COL, CurveBox, FILL, Hbar, Ln, Note, PB, Story, Tab, VB, bx, by, tt, useRow, useSceneTime, type Sc } from './SyndKit';

const f3 = (v: number) => nz(v, 3);
const f4 = (v: number) => nz(v, 4);

/* ================= 5. diversity ================= */
function V5Hand() {
  const s = useRow();
  const row = (y: number, name: string, d: { total: number; uniq: number }, col: string, on: boolean) => on && (
    <group>
      <Ln x={-4.7} y={y + 0.3} t={name} color={COL.slate} />
      <Hbar x0={-4.7} y={y} len={(d.total / 36) * 3.2} h={0.18} color="#cbd5e1" text={`${d.total} words`} />
      <Hbar x0={-4.7} y={y - 0.26} len={(d.uniq / 36) * 3.2} h={0.18} color={col} text={`${d.uniq} distinct`} />
    </group>
  );
  return (
    <group>
      <Note y={1.78}>words counted in two small sets of three problems</Note>
      {row(1.15, '3 paraphrases of one problem', D1.para, COL.red, s(0))}
      {row(0.2, '3 different problems', D1.div, COL.grn, s(3))}
      {s(1) && <Ln x={-4.7} y={-0.65} t={`distinct-1: ${D1.para.uniq}/${D1.para.total} = ${f3(D1.para.v)}  against  ${f3(D1.div.v)}`} color={COL.ink} />}
      {s(4) && <Ln x={-4.7} y={-1.0} t={`distinct-2: ${f3(D2.para.v)}  against  ${f3(D2.div.v)}`} color={COL.ink} />}
    </group>
  );
}
function V5Pic() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>distinct-n of the two sets (higher = more varied)</Note>
      {[[D1.para.v, 'para 1', COL.red], [D1.div.v, 'varied 1', COL.grn], [D2.para.v, 'para 2', COL.red], [D2.div.v, 'varied 2', COL.grn]].map(([v, l, col], i) => s(1 + i) && (
        <VB key={i} x={-4.1 + i * 1.1} y0={-1.0} w={0.7} h={(v as number) * 2.2} color={col as string} label={l as string} text={f3(v as number)} />
      ))}
      {s(3) && <Ln x={-4.7} y={-1.45} t="para = paraphrases, varied = different problems; 1 = distinct-1, 2 = distinct-2" color={COL.slate} size={0.09} />}
    </group>
  );
}
function V5Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the 12-item funnel of step 3 (distinct-1, distinct-2)</Note>
      <Bars x0={-3.0} top={1.3} gap={0.38} W={2.4} max={1} show={(i) => s(Math.floor(i / 2))} items={STAGE_D.flatMap((st, k) => [
        { label: `${st.name}: 1`, v: st.d1.v, color: COL.blu, text: f3(st.d1.v) }, { label: `${st.name}: 2`, v: st.d2.v, color: [COL.teal, COL.teal, COL.teal][k], text: f3(st.d2.v) },
      ])} />
    </group>
  );
}
export function DiversityMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Counting distinct words', title: 'distinct-n by hand', tone: 'teal', Draw: V5Hand, rows: r5h },
    { key: 'pic', name: '2 the picture', cap: '2 · Repetition shows as a low value', title: 'two sets compared', tone: 'amber', Draw: V5Pic, rows: r5p },
    { key: 'gen', name: '3 the funnel', cap: '3 · Filtering raises it', title: 'distinct-n along the funnel', tone: 'green', Draw: V5Gen, rows: r5g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 6. rejection sampling ================= */
function R6Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>{`8 sampled traces for ${RS.a} × ${RS.b}`}</Note>
      <Tab x={-4.75} top={1.3} cols={['×10', '×4', 'final', 'answer', 'steps']} cw={0.6} lw={0.55} ch={0.3} size={0.1} show={() => s(1)} rows={TRACES.map((t, i) => ({
        label: `#${i + 1}`,
        cells: [
          { t: String(t.p10), fill: t.p10 === 230 ? FILL.neu : FILL.bad }, { t: String(t.p4), fill: t.p4 === 92 ? FILL.neu : FILL.bad }, { t: String(t.final), fill: FILL.neu },
          { t: s(3) ? (TR_MATCH[i] ? '✓' : '✗') : '', fill: s(3) ? (TR_MATCH[i] ? FILL.ok : FILL.bad) : FILL.neu }, { t: s(5) ? (TR_STEPS[i] ? '✓' : '✗') : '', fill: s(5) ? (TR_STEPS[i] ? FILL.ok : FILL.bad) : FILL.neu },
        ],
      }))} />
    </group>
  );
}
function R6Pic() {
  const s = useRow();
  const a = TR_MATCH.filter(Boolean).length, st = TR_STEPS.filter(Boolean).length;
  return (
    <group>
      <Note y={1.78}>traces kept of 8, by check</Note>
      <Bars x0={-3.3} top={1.3} gap={0.5} W={2.6} max={8} show={(i) => s(i)} items={[
        { label: 'sampled', v: 8, color: COL.slate, text: '8' }, { label: 'answer check', v: a, color: COL.amb, text: String(a) }, { label: 'step check', v: st, color: COL.grn, text: String(st) },
      ]} />
      {s(2) && <Ln x={-4.7} y={-0.5} t="trace 6 passes the first check and fails the second" color={COL.red} />}
    </group>
  );
}
function R6Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>chance at least one of 8 samples is kept</Note>
      <Bars x0={-3.0} top={1.3} gap={0.45} W={2.4} max={1} show={(i) => s(1 + i)} items={PS.map((p) => ({ label: `p = ${nz(p, 2)}`, v: atLeast(p, 8), color: p >= 0.5 ? COL.grn : p >= 0.2 ? COL.amb : COL.red, text: pc(atLeast(p, 8), 1) }))} />
      {s(5) && <Ln x={-4.7} y={-0.7} t="hard prompts are exactly where kept traces are rare" color={COL.slate} />}
    </group>
  );
}
export function RejectMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Eight traces, two checks', title: 'rejection sampling', tone: 'teal', Draw: R6Hand, rows: r6h },
    { key: 'pic', name: '2 the picture', cap: '2 · What each check lets through', title: 'kept of eight', tone: 'amber', Draw: R6Pic, rows: r6p },
    { key: 'gen', name: '3 hard prompts', cap: '3 · The cost grows as p falls', title: 'samples per kept trace', tone: 'green', Draw: R6Gen, rows: r6g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 7. mixing ratio ================= */
function M7Hand() {
  const s = useRow();
  const sorted = [...EPOCH].sort();
  const cell = (ch: string, x: number, y: number, k: number) => <Cell key={k} x={x} y={y} w={0.5} h={0.4} fill={ch === 'R' ? '#bfdbfe' : '#fed7aa'} text={ch} size={0.13} />;
  return (
    <group>
      <Note y={1.78}>one epoch of 20 rows, cut into 4 batches of 5</Note>
      {!s(1) && s(0) && sorted.map((ch, i) => cell(ch, -4.3 + (i % 5) * 0.56, 1.25 - Math.floor(i / 5) * 0.48, i))}
      {s(1) && EPOCH.map((ch, i) => cell(ch, -4.3 + (i % 5) * 0.56, 1.25 - Math.floor(i / 5) * 0.48, i))}
      {s(3) && BATCHES.map((b, i) => <Ln key={i} x={-1.35} y={1.25 - i * 0.48} t={`${b.filter((x) => x === 'R').length} real`} color={COL.blu} size={0.12} />)}
      {s(2) && <Ln x={-4.7} y={-0.85} t="R = real row, S = synthetic row" color={COL.slate} />}
    </group>
  );
}
function M7Pic() {
  const s = useRow();
  const bar = (y: number, share: number, name: string, on: boolean) => on && (
    <group>
      <Ln x={-4.7} y={y + 0.28} t={name} color={COL.slate} />
      <Cell x={-4.7 + share * 2} y={y} w={share * 4} h={0.3} fill="#bfdbfe" text={pc(share, 1)} size={0.11} />
      <Cell x={-4.7 + share * 4 + (1 - share) * 2} y={y} w={(1 - share) * 4} h={0.3} fill="#fed7aa" text={pc(1 - share, 1)} size={0.11} />
    </group>
  );
  return (
    <group>
      <Note y={1.78}>blue real, orange synthetic</Note>
      {bar(1.1, ROW_SHARE_REAL, 'share of rows', s(0))}
      {bar(0.3, TOK_SHARE_REAL, 'share of tokens (synthetic rows twice as long)', s(3))}
    </group>
  );
}
function M7Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>real share of rows at four ratios</Note>
      <Tab x={-4.7} top={1.35} cols={['real : synthetic', 'real rows']} cw={1.5} lw={0.6} ch={0.45} show={() => s(0)} rows={MIXES.map((m) => ({
        label: '', cells: [{ t: `${m.r} : ${m.s}`, fill: FILL.blu }, { t: pc(m.r / (m.r + m.s), 1), fill: FILL.neu }],
      }))} />
      {s(3) && <Ln x={-4.7} y={-0.7} t="held-out data must be real" color={COL.red} size={0.12} />}
    </group>
  );
}
export function MixMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · One shuffled epoch', title: 'a mixed epoch', tone: 'teal', Draw: M7Hand, rows: r7h },
    { key: 'pic', name: '2 rows and tokens', cap: '2 · Rows and tokens are different shares', title: 'row share and token share', tone: 'amber', Draw: M7Pic, rows: r7p },
    { key: 'gen', name: '3 the ratio', cap: '3 · Ratios and what they mean', title: 'choosing a ratio', tone: 'green', Draw: M7Gen, rows: r7g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 8. the toy run: synthetic rows added ================= */
function T8Hand() {
  const s = useRow();
  const n = CFG.nTest, a = A.mix_1_0.acc, b = A.mix_1_160.acc;
  const bar = (y: number, acc: number, name: string, on: boolean) => on && (
    <group>
      <Ln x={-4.7} y={y + 0.27} t={name} color={COL.slate} />
      <Cell x={-4.7 + acc * 2} y={y} w={acc * 4} h={0.3} fill="#bbf7d0" text={`${c(Math.round(acc * n))} right`} size={0.11} />
      <Cell x={-4.7 + acc * 4 + (1 - acc) * 2} y={y} w={(1 - acc) * 4} h={0.3} fill="#fecaca" text={String(Math.round((1 - acc) * n))} size={0.09} />
    </group>
  );
  return (
    <group>
      <Note y={1.78}>{`${c(n)} real test rows, mean of ${CFG.seedsA} seeds`}</Note>
      {bar(1.2, a, `${CFG.nReal} real rows only: ${pc(a, 2)}`, s(2))}
      {bar(0.45, b, `+ 160 synthetic (1 : 4): ${pc(b, 2)}`, s(3))}
      {s(4) && <Ln x={-4.7} y={-0.3} t={`${c(Math.round(b * n) - Math.round(a * n))} more rows right`} color={COL.grn} size={0.13} />}
      {s(5) && <Ln x={-4.7} y={-0.7} t={`400 real rows: ${pc(A.real400.acc, 2)}; ceiling ${pc(A.bayes.acc, 2)}`} color={COL.slate} />}
    </group>
  );
}
function T8Pic() {
  const t = useSceneTime();
  const b = PB([0, 4], [0.85, 0.91]);
  const ser = (m: number) => M_LIST.map((v, i) => [i, A[mixKey(m, v)].acc] as [number, number]);
  return (
    <CurveBox b={b} title="test accuracy, mean of 20 seeds" xl="synthetic rows added to 40 real" yl="accuracy" xt={[]} yt={[0.86, 0.88, 0.9]} prog={tt(t, 0.3, 5)}
      refs={[{ y: A.bayes.acc, color: COL.slate, label: 'best possible' }, { y: A.real400.acc, color: COL.vio, label: '400 real rows' }]}
      series={[{ xy: ser(1), color: COL.grn, name: 'spread × 1' }, { xy: ser(0.6), color: COL.amb, name: 'spread × 0.6' }, { xy: ser(0.3), color: COL.red, name: 'spread × 0.3' }]}>
      {M_LIST.map((m, i) => <Ln key={m} x={bx(b, i) - 0.12} y={by(b, 0.85) - 0.14} t={ratioOf(m).replace(' : ', ':')} color={COL.slate} size={0.085} />)}
    </CurveBox>
  );
}
function T8Gen() {
  const s = useRow();
  const row = (label: string, k: string) => ({ label, cells: [{ t: pc(A[k].acc, 1), fill: FILL.neu }, { t: pc(A[k].rare, 0), fill: FILL.blu }] });
  return (
    <group>
      <Note y={1.78}>at 1 : 32 (1,280 synthetic rows)</Note>
      <Tab x={-4.7} top={1.3} cols={['accuracy', 'rare class']} cw={1.0} lw={1.8} ch={0.42} show={(i) => s(i + 1)} rows={[
        row('real rows only', 'mix_1_0'), row('spread × 1', 'mix_1_1280'), row('spread × 0.6', 'mix_0.6_1280'), row('spread × 0.3', 'mix_0.3_1280'),
      ]} />
      {s(5) && <Ln x={-4.7} y={-0.7} t={`synthetic only, 640 rows: ${pc(A.only_1_640.acc, 1)}`} color={COL.slate} />}
      {s(7) && <Ln x={-4.7} y={-1.05} t={`se of the means is at most ${f4(Math.max(...Object.values(A).map((v) => v.se)))}`} color={COL.slate} size={0.09} />}
    </group>
  );
}
export function ToyRunMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Counting right answers on 2,000 test rows', title: 'accuracy as a count', tone: 'teal', Draw: T8Hand, rows: r8h },
    { key: 'pic', name: '2 the sweep', cap: '2 · More synthetic rows, three generators', title: 'synthetic rows added', tone: 'amber', Draw: T8Pic, rows: r8p },
    { key: 'gen', name: '3 the table', cap: '3 · The largest mix, with the rare class', title: 'bias and the rare class', tone: 'green', Draw: T8Gen, rows: r8g },
  ];
  return <Story scenes={scenes} />;
}
