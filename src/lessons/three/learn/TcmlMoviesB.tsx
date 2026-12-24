/**
 * Classical-model training story movies, part 2: the baseline, early stopping, class imbalance, the search.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: tcmlStoryData.ts + tcmlRuns.json, rows: tcmlRows.ts.
 */
import { BL, ES, ES_TRACE, GAP_ALL, GAP_WIN, IMB, L_NEG, L_POS, N20, NFIT, SE, WIN, W20, Y20, esAt, hit, nz, pc, LL20 } from './tcmlStoryData';
import { r5g, r5h, r5p, r6g, r6h, r6p, r7g, r7h, r7p, r8g, r8h, r8p } from './tcmlRows';
import { Bars, Cell, COL, CurveBox, FILL, Ln, Note, PB, Seg, Story, TINT, Tab, bx, by, tt, useRow, useSceneTime, type Sc } from './TcmlKit';

const f2 = (v: number) => nz(v, 2), f3 = (v: number) => nz(v, 3), f4 = (v: number) => v.toFixed(4);
const gx = (a: number[]): [number, number][] => a.map((v, i) => [i + 1, v]);
type Mx = { auc: number; ll: number; prec: number; rec: number; f1: number; meanP: number; th: number };
const M = IMB.methods as unknown as Record<string, Mx>;

/* ================= 5. the baseline ================= */
function B5Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>20 rows, every score the same: the training rate</Note>
      {Y20.map((y, i) => s(0) && <Cell key={i} x={-4.5 + (i % 10) * 0.46} y={1.35 - Math.floor(i / 10) * 0.42} w={0.44} h={0.38} fill={y ? TINT.pos : FILL.neu} text="0.2" size={0.085} />)}
      {s(1) && <Ln x={-4.7} y={0.3} t={`accuracy of "never positive": ${pc(1 - 4 / N20, 0)}`} color={COL.slate} />}
      <Bars x0={-3.0} top={-0.2} gap={0.4} W={2.2} max={L_POS} show={(i) => s(i + 2)} items={[
        { label: 'one positive', v: L_POS, color: COL.red, text: f3(L_POS) },
        { label: 'one negative', v: L_NEG, color: COL.blu, text: f3(L_NEG) },
        { label: 'average of 20', v: LL20, color: COL.grn, text: f4(LL20) },
      ]} />
      {s(4) && <Ln x={-4.7} y={-1.55} t="AUC of a constant = 0.5 (all scores tie)" color={COL.slate} />}
    </group>
  );
}
function B5Pic() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>validation: 120 customers, 1,200 rows</Note>
      {s(0) && <Tab x={-4.7} top={1.3} cols={['log loss', 'AUC', '± se']} cw={0.85} lw={1.9} ch={0.42} show={(i) => s(i + 1)} rows={[
        { label: 'constant rate', cells: [{ t: f4(BL.constant.ll), fill: FILL.neu }, { t: '0.5', fill: FILL.neu }, { t: '-', fill: FILL.neu }] },
        { label: 'logistic regression', cells: [{ t: f4(BL.lr.ll), fill: FILL.ok }, { t: f3(BL.lr.auc), fill: FILL.ok }, { t: f3(BL.lr.se), fill: FILL.neu }] },
        { label: 'boosted, defaults', cells: [{ t: f4(BL.gbm.ll), fill: FILL.amb }, { t: f3(BL.gbm.auc), fill: FILL.amb }, { t: f3(BL.gbm.se), fill: FILL.neu }] },
      ]} />}
      {s(4) && <Ln x={-4.7} y={-0.35} t="the first boosted model does not beat the simple one" color={COL.red} />}
    </group>
  );
}
function B5Gen() {
  const s = useRow();
  const L = [`± = spread of AUC over 200 bootstrap resamples`, `gap ${f3(BL.lr.auc - BL.gbm.auc)} is about ${nz((BL.lr.auc - BL.gbm.auc) / BL.gbm.se, 1)} of those spreads`, 'build the cheap baseline first: it sets the bar', 'if boosting cannot beat it, check the data before the knobs', `${BL.posVal} positives make a noisy yardstick`];
  return (
    <group>
      <Note y={1.78}>how to read the baseline row</Note>
      {L.map((t, i) => s(i) && <Ln key={i} x={-4.7} y={1.3 - i * 0.4} t={t} color={i === 0 ? COL.slate : COL.ink} />)}
    </group>
  );
}
export function BaselineMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · What doing nothing scores', title: 'a constant, by hand', tone: 'teal', Draw: B5Hand, rows: r5h },
    { key: 'pic', name: '2 three models', cap: '2 · Constant, logistic, boosted', title: 'baselines', tone: 'amber', Draw: B5Pic, rows: r5p },
    { key: 'gen', name: '3 reading it', cap: '3 · How to read the gap', title: 'baseline first', tone: 'green', Draw: B5Gen, rows: r5g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 6. early stopping ================= */
function B6Hand() {
  const s = useRow();
  const rows = [0, 1, 2, 3, ES_TRACE.length - 1].map((i) => ES_TRACE[i]);
  return (
    <group>
      <Note y={1.78}>validation loss and the rounds-since-best counter</Note>
      <Tab x={-4.7} top={1.3} cols={['val loss', 'since best']} cw={1.0} lw={1.4} ch={0.4} show={(i) => s(i + 1)} rows={rows.map((r) => ({
        label: `round ${r.k}`, cells: [{ t: f4(r.va), fill: r.since === 0 ? FILL.ok : r.since >= ES.patience ? FILL.bad : FILL.neu }, { t: String(r.since), fill: r.since >= ES.patience ? FILL.bad : FILL.neu }],
      }))} />
      {s(6) && <Ln x={-4.7} y={-0.95} t={`keep trees 1 to ${ES.best}; drop ${ES.best + 1} to ${ES.stopped}`} color={COL.org} size={0.12} />}
    </group>
  );
}
function B6Pic() {
  const t = useSceneTime();
  const b = PB([0, ES.max], [0.15, 0.5]);
  const xy = (a: number[]): [number, number][] => a.map((v, i) => [i + 1, v]);
  return (
    <CurveBox b={b} title="log loss by boosting round" xl="round" xt={[0, 100, 200, 300]} yt={[0.2, 0.3, 0.4, 0.5]} prog={tt(t, 0.3, 5)}
      series={[{ xy: xy(ES.train), color: COL.blu, name: 'train' }, { xy: xy(ES.val), color: COL.red, name: 'validation' }]}>
      <Seg a={[bx(b, ES.best), by(b, 0.15)]} b={[bx(b, ES.best), by(b, 0.5)]} color={COL.grn} width={1.2} dashed />
      <Seg a={[bx(b, ES.stopped), by(b, 0.15)]} b={[bx(b, ES.stopped), by(b, 0.5)]} color={COL.org} width={1.2} dashed />
      <Ln x={bx(b, ES.best) - 0.62} y={by(b, 0.175)} t={`best ${ES.best}`} color={COL.grn} size={0.09} />
      <Ln x={bx(b, ES.stopped) + 0.06} y={by(b, 0.175)} t={`stop ${ES.stopped}`} color={COL.org} size={0.09} />
    </CurveBox>
  );
}
function B6Gen() {
  const s = useRow();
  const r = [ES.best, ES.stopped, ES.max];
  return (
    <group>
      <Note y={1.78}>the same run read at three rounds</Note>
      <Tab x={-4.7} top={1.3} cols={['train', 'validation']} cw={1.0} lw={1.4} ch={0.4} show={(i) => s(i + 1)} rows={r.map((k) => ({
        label: `round ${k}`, cells: [{ t: f4(esAt(k).tr), fill: FILL.blu }, { t: f4(esAt(k).va), fill: k === ES.best ? FILL.ok : FILL.amb }],
      }))} />
      {s(4) && <Ln x={-4.7} y={-0.3} t="stopping rows: other customers than the scored ones" color={COL.slate} size={0.1} />}
      {s(5) && <Ln x={-4.7} y={-0.65} t="high ceiling + patience replaces tuning the rounds" color={COL.ink} size={0.1} />}
    </group>
  );
}
export function EarlyStopMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Counting rounds since the best', title: 'patience by hand', tone: 'teal', Draw: B6Hand, rows: r6h },
    { key: 'pic', name: '2 the curve', cap: '2 · Train falls, validation turns', title: 'validation curve', tone: 'rose', Draw: B6Pic, rows: r6p },
    { key: 'gen', name: '3 three rounds', cap: '3 · Best, stop and ceiling', title: 'three readings', tone: 'green', Draw: B6Gen, rows: r6g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 7. class imbalance ================= */
function B7Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>weight of each of the 20 rows (red = positive)</Note>
      {Y20.map((y, i) => s(0) && <Cell key={i} x={-4.5 + (i % 10) * 0.46} y={1.35 - Math.floor(i / 10) * 0.42} w={0.44} h={0.38} fill={y ? TINT.pos : FILL.neu} text={y ? `×${W20}` : '×1'} size={0.09} />)}
      {s(1) && <Ln x={-4.7} y={0.3} t={`positive at p = 0.2: ${f3(L_POS)}, weighted ${f3(W20 * L_POS)}`} color={COL.red} />}
      {s(3) && <Ln x={-4.7} y={-0.05} t={`negative at p = 0.2: ${f3(L_NEG)}`} color={COL.blu} />}
      <Bars x0={-3.0} top={-0.6} gap={0.4} W={2.2} max={16} show={(i) => s(i + 4)} items={[
        { label: 'positives', v: 16, color: COL.red, text: '4 × 4 = 16' },
        { label: 'negatives', v: 16, color: COL.blu, text: '16 × 1 = 16' },
      ]} />
    </group>
  );
}
function B7Pic() {
  const s = useRow();
  const row = (label: string, m: Mx) => ({ label, cells: [m.prec, m.rec, m.f1, m.auc].map((v, j) => ({ t: f2(v), fill: j === 1 ? FILL.blu : FILL.neu })) });
  return (
    <group>
      <Note y={1.78}>validation, same boosted model, four ways to handle the rare class</Note>
      {s(0) && <Tab x={-4.7} top={1.3} cols={['prec', 'recall', 'F1', 'AUC']} cw={0.65} lw={1.9} ch={0.4} show={(i) => s(i + 1)} rows={[
        row('plain, cut 0.5', M.plain), row('class weight', M.weight), row('undersample', M.under), row(`plain, cut ${f3(M.threshold.th)}`, M.threshold),
      ]} />}
    </group>
  );
}
function B7Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>mean predicted probability against the true rate</Note>
      <Bars x0={-3.1} top={1.3} gap={0.42} W={2.6} max={0.5} show={(i) => s(i)} items={[
        { label: 'true rate', v: BL.priorVal, color: COL.slate, text: f3(BL.priorVal) },
        { label: 'plain', v: M.plain.meanP, color: COL.grn, text: f3(M.plain.meanP) },
        { label: 'class weight', v: M.weight.meanP, color: COL.org, text: f3(M.weight.meanP) },
        { label: 'undersample', v: M.under.meanP, color: COL.red, text: f3(M.under.meanP) },
      ]} />
      {s(4) && <Ln x={-4.7} y={-0.6} t="reweighting buys recall by breaking the probabilities" color={COL.red} />}
      {s(5) && <Ln x={-4.7} y={-0.95} t="to keep probabilities, move the cut instead" color={COL.ink} />}
    </group>
  );
}
export function ImbalanceMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · A weight on each positive', title: 'class weights by hand', tone: 'teal', Draw: B7Hand, rows: r7h },
    { key: 'pic', name: '2 four ways', cap: '2 · Four ways, one model', title: 'handling the rare class', tone: 'amber', Draw: B7Pic, rows: r7p },
    { key: 'gen', name: '3 the cost', cap: '3 · What it does to probabilities', title: 'calibration', tone: 'rose', Draw: B7Gen, rows: r7g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 8. the search ================= */
function B8Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>24 random configurations (trial numbers)</Note>
      {Array.from({ length: SE.nCfg }, (_, i) => s(0) && <Cell key={i} x={-4.3 + (i % 8) * 0.5} y={1.3 - Math.floor(i / 8) * 0.42} w={0.48} h={0.38} fill={s(1) ? FILL.blu : FILL.neu} text={String(i + 1)} size={0.1} />)}
      {s(1) && <Ln x={-4.7} y={0.0} t={`${SE.nCfg} × (${SE.folds} folds + 1) = ${NFIT} fits`} color={COL.blu} size={0.12} />}
      {s(3) && <Ln x={-4.7} y={-0.35} t="a 4 × 6 grid of the same size: 4 learning rates" color={COL.slate} />}
      <Bars x0={-3.0} top={-0.85} gap={0.4} W={2.2} max={1} show={(i) => s(i + 4)} items={[
        { label: 'grid', v: hit(0.1, 4), color: COL.amb, text: f3(hit(0.1, 4)) },
        { label: 'random', v: hit(0.1, SE.nCfg), color: COL.grn, text: f3(hit(0.1, SE.nCfg)) },
      ]} />
      {s(4) && <Ln x={-4.7} y={-1.6} t="chance to reach the best 10% of learning rates" color={COL.slate} size={0.09} />}
    </group>
  );
}
function B8Pic() {
  const t = useSceneTime();
  const b = PB([1, SE.nCfg], [0.72, 0.84]);
  return (
    <CurveBox b={b} title="AUC by trial" xl="trial" yl="AUC" xt={[1, 6, 12, 18, 24]} yt={[0.74, 0.78, 0.82]} prog={tt(t, 0.3, 5)}
      series={[
        { xy: gx(SE.runs.map((r) => r.cv)), color: COL.blu, name: 'CV mean', width: 1.8 },
        { xy: gx(SE.bestSoFar), color: COL.grn, name: 'best CV so far' },
        { xy: gx(SE.runs.map((r) => r.fresh)), color: COL.org, name: 'fresh customers', width: 1.8 },
      ]} />
  );
}
function B8Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>cross-validated AUC against 120 fresh customers</Note>
      <Tab x={-4.7} top={1.3} cols={['CV', 'fresh', 'gap']} cw={0.8} lw={1.9} ch={0.42} show={(i) => s(i + 1)} rows={[
        { label: 'the winner', cells: [{ t: f3(WIN.cv), fill: FILL.blu }, { t: f3(WIN.fresh), fill: FILL.amb }, { t: f3(GAP_WIN), fill: FILL.bad }] },
        { label: 'average config', cells: [{ t: f3(SE.meanCv), fill: FILL.blu }, { t: f3(SE.meanFresh), fill: FILL.amb }, { t: f3(GAP_ALL), fill: FILL.bad }] },
      ]} />
      {s(3) && <Ln x={-4.7} y={-0.1} t={`picking the max added ${f3(GAP_WIN - GAP_ALL)}; the rest is other customers`} color={COL.ink} size={0.1} />}
      {s(1) && <Ln x={-4.7} y={-0.8} t={`winner: rate ${f3(WIN.cfg.lr)}, depth ${WIN.cfg.depth}, L2 ${f3(WIN.cfg.lambda)}, leaf ≥ ${WIN.cfg.minLeaf}`} color={COL.slate} size={0.1} />}
      {s(4) && <Ln x={-4.7} y={-0.45} t="ties within one SE: prefer the simpler configuration" color={COL.slate} size={0.1} />}
    </group>
  );
}
export function SearchMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · The budget in fits', title: 'search budget', tone: 'teal', Draw: B8Hand, rows: r8h },
    { key: 'pic', name: '2 the trials', cap: '2 · Best so far, 24 trials', title: 'the search', tone: 'amber', Draw: B8Pic, rows: r8p },
    { key: 'gen', name: '3 the winner', cap: '3 · Winner against fresh customers', title: 'winner, then fresh', tone: 'rose', Draw: B8Gen, rows: r8g },
  ];
  return <Story scenes={scenes} />;
}
