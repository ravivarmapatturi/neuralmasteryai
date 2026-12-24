/**
 * Synthetic data for training story movies, part 3: training on your own outputs, losing the rare class, contamination, the sheet.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: syndStoryData.ts + syndRuns.json, rows: syndRows.ts.
 */
import { B, CAND, CFG, EVAL_ITEMS, HAND, LEAK, NG, OVL, OVL_MAX, OVL_TH, POLS, ngrams, nz, pc, toks } from './syndStoryData';
import { r10g, r10h, r10p, r11g, r11h, r11p, r12, r9g, r9h, r9p } from './syndRows';
import { Bars, Cell, COL, CurveBox, FILL, Ln, Note, PB, R as Rect, Seg, Story, Tab, tt, useRow, useSceneTime, type Sc } from './SyndKit';

const f2 = (v: number) => nz(v, 2);
const PCOL = { replace: COL.red, anchor: COL.amb, accumulate: COL.grn };
const PNAME = { replace: 'replace', anchor: '25% fresh real', accumulate: 'accumulate' };
const gx = (a: number[]): [number, number][] => a.map((v, i) => [i, v]);

/* ================= 9. generations ================= */
function C9Hand() {
  const s = useRow();
  const X0 = -4.3, K = 0.7, X = (v: number) => X0 + (v + 2.5) * K;
  const rows = HAND.gens;
  return (
    <group>
      <Note y={1.78}>five rows per generation; bar = mean ± spread</Note>
      <Seg a={[X(0), -1.5]} b={[X(0), 1.5]} color={COL.grid} width={1} dashed />
      {rows.map((g, i) => {
        const y = 1.25 - i * 0.62, showXs = i === 0 ? s(1) : i === 1 ? s(3) : s(5), showFit = i === 0 ? s(2) : i === 1 ? s(4) : s(5);
        return (
          <group key={i}>
            {showXs && g.xs.map((x, k) => <Rect key={k} x={X(x) - 0.04} y={y - 0.04} w={0.09} h={0.09} color={COL.blu} z={0.1} />)}
            {showFit && <Seg a={[X(g.mean - g.sd), y - 0.16]} b={[X(g.mean + g.sd), y - 0.16]} color={COL.red} width={3} />}
            {showFit && <Ln x={X(2.6)} y={y} t={`σ ${nz(g.sd, 2)}`} color={COL.red} size={0.1} />}
            {showXs && <Ln x={-4.75} y={y} t={`gen ${i + 1}`} color={COL.slate} size={0.09} />}
          </group>
        );
      })}
      {s(6) && <Ln x={-4.7} y={-1.35} t={`average factor per generation: (${HAND.n} − 1) / ${HAND.n} = ${nz((HAND.n - 1) / HAND.n, 1)}`} color={COL.ink} />}
    </group>
  );
}
function C9Pic() {
  const t = useSceneTime();
  const b = PB([0, CFG.gens], [0, 1.1]);
  return (
    <CurveBox b={b} title={`fitted spread, mean of ${CFG.seedsB} seeds`} xl="generation" yl="spread" xt={[0, 10, 20, 30]} yt={[0, 0.5, 1]} prog={tt(t, 0.3, 6)} refs={[{ y: 1, color: COL.slate, label: 'true spread 1' }]}
      series={[
        ...POLS.map((p) => ({ xy: gx(B[p].sd), color: PCOL[p], name: PNAME[p] })),
        { xy: gx(B.replace.sdLo), color: COL.red, width: 1, name: undefined }, { xy: gx(B.replace.sdHi), color: COL.red, width: 1, name: undefined },
      ]} />
  );
}
function C9Gen() {
  const s = useRow();
  const G = [0, 1, 10, 30];
  return (
    <group>
      <Note y={1.78}>accuracy on real test rows by generation</Note>
      <Tab x={-4.7} top={1.3} cols={G.map((g) => `gen ${g}`)} cw={0.8} lw={1.5} ch={0.42} show={(i) => s(i + 1)} rows={POLS.map((p) => ({
        label: PNAME[p], lc: PCOL[p], cells: G.map((g) => ({ t: pc(B[p].acc[g], 0), fill: B[p].acc[g] > 0.8 ? FILL.ok : B[p].acc[g] > 0.6 ? FILL.amb : FILL.bad })),
      }))} />
      {s(4) && <Ln x={-4.7} y={-0.5} t="the first generation costs most: 400 rows became 40" color={COL.slate} />}
    </group>
  );
}
export function CollapseMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Fit, sample, fit again', title: 'one class by hand', tone: 'teal', Draw: C9Hand, rows: r9h },
    { key: 'pic', name: '2 the curves', cap: '2 · Spread over 30 generations', title: 'spread by generation', tone: 'rose', Draw: C9Pic, rows: r9p },
    { key: 'gen', name: '3 accuracy', cap: '3 · What it does to accuracy', title: 'accuracy by generation', tone: 'amber', Draw: C9Gen, rows: r9g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 10. the rare class ================= */
const PRESENT = (n: number) => Array.from({ length: CFG.gens + 1 }, (_, g) => (1 - n) ** g);
function C10Hand() {
  const t = useSceneTime();
  const p0 = 0.9 ** CFG.nGen;
  return (
    <CurveBox b={PB([0, CFG.gens], [0, 1])} title="chance the rare class is still there (share stays 0.1)" xl="generation" yl="chance" xt={[0, 10, 20, 30]} yt={[0, 0.5, 1]} prog={tt(t, 1.2, 6)}
      series={[{ xy: gx(PRESENT(p0)), color: COL.blu, name: `(1 − ${f2(p0 * 100)}%)^g` }]} />
  );
}
function C10Pic() {
  const t = useSceneTime();
  const p0 = 0.9 ** CFG.nGen;
  const pres = (a: number[]) => gx(a.map((v) => 1 - v / CFG.seedsB));
  return (
    <CurveBox b={PB([0, CFG.gens], [0, 1])} title={`share of ${CFG.seedsB} runs that still have the rare class`} xl="generation" yl="share" xt={[0, 10, 20, 30]} yt={[0, 0.5, 1]} prog={tt(t, 0.3, 6)}
      series={[
        { xy: gx(PRESENT(p0)), color: COL.slate, name: 'constant share', width: 1.6 }, { xy: pres(B.replace.absent), color: PCOL.replace, name: PNAME.replace },
        { xy: pres(B.anchor.absent), color: PCOL.anchor, name: PNAME.anchor }, { xy: pres(B.accumulate.absent), color: PCOL.accumulate, name: PNAME.accumulate },
      ]} />
  );
}
function C10Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>real test rows far outside what the model can make</Note>
      <Tab x={-4.7} top={1.3} cols={['gen 0', 'gen 10', 'gen 30']} cw={0.85} lw={1.5} ch={0.42} show={(i) => s(i + 1)} rows={POLS.map((p) => ({
        label: PNAME[p], lc: PCOL[p], cells: [0, 10, 30].map((g) => ({ t: pc(B[p].tail[g], 1), fill: B[p].tail[g] < 0.1 ? FILL.ok : B[p].tail[g] < 0.5 ? FILL.amb : FILL.bad })),
      }))} />
      {s(4) && <Ln x={-4.7} y={-0.5} t={`classes still alive, replace: ${nz(B.replace.alive[30], 2)} of 4`} color={COL.red} />}
      {s(5) && <Ln x={-4.7} y={-0.85} t={`rare-class recall, replace: ${pc(B.replace.rareRecall[0], 0)} → ${pc(B.replace.rareRecall[30], 0)}`} color={COL.red} />}
    </group>
  );
}
export function RareMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · The chance of missing a 10% class', title: 'losing a class', tone: 'teal', Draw: C10Hand, rows: r10h },
    { key: 'pic', name: '2 the runs', cap: '2 · Runs that lose the class', title: 'rare class in 40 runs', tone: 'rose', Draw: C10Pic, rows: r10p },
    { key: 'gen', name: '3 the tails', cap: '3 · What the model can no longer make', title: 'outside the model', tone: 'amber', Draw: C10Gen, rows: r10g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 11. contamination ================= */
function K11Hand() {
  const s = useRow();
  const e = ngrams(toks(EVAL_ITEMS[0]), NG);
  return (
    <group>
      <Note y={1.78}>{`eval item (top) and candidate 1 (bottom), windows of ${NG} words`}</Note>
      {s(0) && <Cell x={-2.4} y={1.35} w={4.6} h={0.34} fill={FILL.blu} text={EVAL_ITEMS[0]} size={0.09} />}
      {s(2) && <Cell x={-2.4} y={0.9} w={4.6} h={0.34} fill={FILL.ok} text={CAND[0]} size={0.088} />}
      {s(1) && e.map((_, i) => <Cell key={i} x={-4.35 + i * 0.5} y={0.3} w={0.46} h={0.34} fill={s(2) && i < OVL[0][0].hit ? FILL.ok : FILL.neu} text={String(i + 1)} size={0.11} />)}
      {s(3) && <Ln x={-4.7} y={-0.3} t={`${OVL[0][0].hit} / ${OVL[0][0].tot} = ${nz(OVL[0][0].v, 2)}`} color={COL.red} size={0.15} />}
      {s(4) && <Ln x={-4.7} y={-0.75} t={`≥ ${OVL_TH}: remove the candidate`} color={COL.red} />}
    </group>
  );
}
function K11Pic() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>overlap of each candidate with each eval item</Note>
      <Tab x={-4.75} top={1.25} cols={['eval 1', 'eval 2', 'eval 3']} cw={0.8} lw={1.1} ch={0.34} size={0.1} show={(i) => s(i + 1)} rows={CAND.map((_, i) => ({
        label: `candidate ${i + 1}`, cells: OVL[i].map((o) => ({ t: nz(o.v, 2), fill: o.v >= OVL_TH ? FILL.bad : FILL.neu })),
      }))} />
      {s(7) && <Ln x={-4.7} y={-1.2} t={`flagged: ${OVL_MAX.filter((v) => v >= OVL_TH).length} of ${CAND.length}`} color={COL.red} />}
    </group>
  );
}
function K11Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>accuracy of the same small network</Note>
      <Bars x0={-3.0} top={1.3} gap={0.45} W={2.4} max={1} show={(i) => s(1 + i)} items={[
        { label: 'on the copies', v: LEAK.accLeaked, color: COL.red, text: pc(LEAK.accLeaked, 1) }, { label: 'on the rest', v: LEAK.accClean, color: COL.blu, text: pc(LEAK.accClean, 1) },
        { label: 'blended score', v: LEAK.accAll, color: COL.amb, text: pc(LEAK.accAll, 1) }, { label: 'no copies', v: LEAK.accCleanNoLeak, color: COL.grn, text: pc(LEAK.accCleanNoLeak, 1) },
      ]} />
    </group>
  );
}
export function ContamMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Counting shared word windows', title: 'overlap by hand', tone: 'teal', Draw: K11Hand, rows: r11h },
    { key: 'pic', name: '2 six candidates', cap: '2 · Six candidates against three eval items', title: 'which to remove', tone: 'amber', Draw: K11Pic, rows: r11p },
    { key: 'gen', name: '3 the damage', cap: '3 · What copies do to a score', title: 'a leaked eval score', tone: 'rose', Draw: K11Gen, rows: r11g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 12. the sheet ================= */
function Q12Draw() {
  const s = useRow();
  const rows: [string, string][] = [['score jumps on eval only', 'overlap with eval'], ['many wordings', 'distinct-n, Jaccard'], ['wrong answers in the data', 'execution check'], ['right answer, bad steps', 'step check'], ['rare cases vanish', 'fresh real rows'], ['every generation narrower', 'stop replacing']];
  return (
    <group>
      <Note y={1.78}>what you see, and what to look at first</Note>
      <Tab x={-4.7} top={1.3} cols={['look first']} cw={1.7} lw={2.3} ch={0.4} size={0.105} show={(i) => s(i)} rows={rows.map(([a, b]) => ({ label: a, cells: [{ t: b, fill: FILL.blu }] }))} />
    </group>
  );
}
export function SheetMovie() {
  const scenes: Sc[] = [{ key: 'sheet', name: 'the sheet', cap: 'The numbers worth remembering', title: 'numbers from this lesson', tone: 'teal', Draw: Q12Draw, rows: r12 }];
  return <Story scenes={scenes} />;
}
