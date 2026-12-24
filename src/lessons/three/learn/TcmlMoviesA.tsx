/**
 * Classical-model training story movies, part 1: the split, preprocessing fitted on the training rows, k-fold by hand, stratified folds.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: tcmlStoryData.ts, rows: tcmlRows.ts.
 */
import { CUST, MON, RF, SC, SCALER, SF, SP1, SPLIT, T1, X20, Y20, RFOLDS, SFOLDS, nz, pc } from './tcmlStoryData';
import { r1g, r1h, r1p, r2g, r2h, r2p, r3g, r3h, r3p, r4g, r4h, r4p } from './tcmlRows';
import { Bars, Cell, COL, FILL, Ln, Note, R as Rect, Seg, Story, TINT, Tab, VB, useRow, type Sc } from './TcmlKit';

const f2 = (v: number) => nz(v, 2), f3 = (v: number) => nz(v, 3);

/* ================= 1. the split ================= */
function A1Hand() {
  const s = useRow();
  const stage = s(6) ? 'time' : s(5) ? 'group' : s(1) ? 'random' : 'none';
  const inTest = (i: number) => (stage === 'none' ? false : SP1[stage].te.some((r) => r.i === i));
  return (
    <group>
      <Note y={1.78}>customer × month: amount · label (1 = default)</Note>
      {MON.map((m, j) => s(0) && <Ln key={m} x={-3.55 + j * 1.02} y={1.45} t={m} color={COL.slate} />)}
      {CUST.map((cu, k) => (
        <group key={cu}>
          {s(0) && <Ln x={-4.7} y={1.1 - k * 0.46} t={`customer ${cu}`} color={COL.slate} size={0.1} />}
          {MON.map((_, j) => { const r = T1[j * 4 + k]; return s(0) && <Cell key={j} x={-3.1 + j * 1.02} y={1.1 - k * 0.46} w={0.98} h={0.42} fill={inTest(r.i) ? TINT.te : stage === 'none' ? FILL.neu : TINT.tr} text={`${r.amt} · ${r.y}`} size={0.1} />; })}
        </group>
      ))}
      {s(1) && <Ln x={-4.7} y={-0.95} t="blue = train, orange = test" color={COL.slate} />}
      {s(3) && <Ln x={-4.7} y={-1.3} t={`random: ${pc(SP1.random.acc, 0)}   (4 of 4 customers seen)`} color={COL.org} />}
      {s(4) && <Ln x={-4.7} y={-1.6} t={`group: ${pc(SP1.group.acc, 0)}   (0 of 3 seen)`} color={COL.red} />}
      {s(5) && <Ln x={-0.9} y={-1.3} t={`time: ${pc(SP1.time.acc, 0)}`} color={COL.blu} />}
    </group>
  );
}
function A1Pic() {
  const s = useRow();
  const L = SPLIT;
  return (
    <group>
      <Note y={1.78}>validation AUC of one model, three ways to hold out rows</Note>
      <Bars x0={-3.2} top={1.2} gap={0.45} W={2.8} max={0.35} show={(i) => s(i + 1)} items={[
        { label: 'random rows', v: L.random.val - 0.5, color: COL.org, text: f3(L.random.val) },
        { label: 'by customer', v: L.group.val - 0.5, color: COL.red, text: f3(L.group.val) },
        { label: 'by time', v: L.time.val - 0.5, color: COL.blu, text: f3(L.time.val) },
      ]} />
      <Ln x={-4.7} y={0.0} t="bars start at AUC 0.5" color={COL.slate} size={0.09} />
      {s(4) && <Ln x={-4.7} y={-0.4} t={`random − group = +${f3(L.random.val - L.group.val)}`} color={COL.org} size={0.13} />}
      {s(5) && <Tab x={-4.7} top={-0.85} cols={['random', 'group', 'time']} cw={0.85} lw={1.7} ch={0.36} rows={[{ label: 'new customers', cells: [L.random.test, L.group.test, L.time.test].map((v) => ({ t: f3(v), fill: FILL.neu })) }]} />}
    </group>
  );
}
function A1Gen() {
  const s = useRow();
  const lines: [string, string, string][] = [['new customers every day', 'split by customer', FILL.bad], ['same customers, later dates', 'split by time', FILL.blu], ['independent rows, no drift', 'random split', FILL.ok]];
  return (
    <group>
      <Note y={1.78}>copy the way the model will be used</Note>
      {lines.map(([a, b, f], i) => s(i + 1) && (
        <group key={a}>
          <Cell x={-3.3} y={1.2 - i * 0.6} w={2.6} h={0.46} fill={FILL.neu} text={a} size={0.095} />
          <Ln x={-1.95} y={1.2 - i * 0.6} t="→" color={COL.slate} size={0.14} />
          <Cell x={-0.95} y={1.2 - i * 0.6} w={1.5} h={0.46} fill={f} text={b} size={0.095} />
        </group>
      ))}
      {s(4) && <Ln x={-4.7} y={-0.8} t="a customer fingerprint column makes random look better" color={COL.slate} />}
      {s(5) && <Ln x={-4.7} y={-1.15} t="lock the test split before every later choice" color={COL.ink} />}
    </group>
  );
}
export function SplitMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Twelve rows, three splits', title: 'three splits by hand', tone: 'teal', Draw: A1Hand, rows: r1h },
    { key: 'pic', name: '2 same model', cap: '2 · What each split reports', title: 'one model, three scores', tone: 'amber', Draw: A1Pic, rows: r1p },
    { key: 'gen', name: '3 choosing', cap: '3 · Pick the split from the use', title: 'which split', tone: 'green', Draw: A1Gen, rows: r1g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 2. fit preprocessing on the training rows ================= */
const XL = (v: number) => -4.5 + (v - 20) * 0.056;
function A2Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>amounts on a line: blue train, orange held out</Note>
      <Seg a={[XL(20), 0.55]} b={[XL(95), 0.55]} color={COL.slate} width={1.2} />
      {[20, 40, 60, 80].map((v) => <Ln key={v} x={XL(v) - 0.08} y={0.33} t={String(v)} color={COL.slate} size={0.08} />)}
      {X20.map((v, i) => s(0) && <Rect key={i} x={XL(v) - 0.045} y={0.55 + (i % 2) * 0.12 - 0.045} w={0.09} h={0.09} color={i < 16 ? COL.blu : COL.org} z={0.1} />)}
      {s(1) && <Seg a={[XL(SC.m1), 0.3]} b={[XL(SC.m1), 0.95]} color={COL.blu} width={3} />}
      {s(1) && <Ln x={XL(SC.m1) - 0.95} y={1.15} t={`mean ${f2(SC.m1)}`} color={COL.blu} size={0.09} />}
      {s(2) && <Rect x={XL(SC.m1 - SC.s1)} y={0.24} w={XL(SC.m1 + SC.s1) - XL(SC.m1 - SC.s1)} h={0.05} color={COL.blu} opacity={0.5} z={0.08} />}
      {s(3) && <Ln x={-4.7} y={-0.3} t={`z(90) = ${f2(SC.z1[2])}   (training fit)`} color={COL.blu} size={0.12} />}
      {s(4) && <Seg a={[XL(SC.m2), 0.3]} b={[XL(SC.m2), 0.95]} color={COL.red} width={3} />}
      {s(4) && <Ln x={XL(SC.m2) + 0.05} y={1.15} t={`mean ${f2(SC.m2)}`} color={COL.red} size={0.09} />}
      {s(5) && <Ln x={-4.7} y={-0.7} t={`z(90) = ${f2(SC.z2[2])}   (all rows)`} color={COL.red} size={0.12} />}
      {s(6) && <Ln x={-4.7} y={-1.2} t="the test rows moved the yardstick that measures them" color={COL.ink} />}
    </group>
  );
}
function A2Pic() {
  const s = useRow();
  const te = SC.te;
  return (
    <group>
      <Note y={1.78}>z-score of the four held-out amounts under two fits</Note>
      {s(0) && <Tab x={-4.7} top={1.3} cols={['#17', '#18', '#19', '#20']} cw={0.8} lw={1.7} ch={0.42} rows={[
        { label: 'amount', cells: te.map((v) => ({ t: String(v), fill: TINT.te })) },
        ...(s(3) ? [{ label: 'train-only fit', cells: SC.z1.map((v) => ({ t: f2(v), fill: FILL.blu })) }] : []),
        ...(s(4) ? [{ label: 'all-rows fit', cells: SC.z2.map((v) => ({ t: f2(v), fill: FILL.bad })) }] : []),
      ]} />}
      {s(1) && <Ln x={-4.7} y={-0.3} t={`train-only: mean ${f2(SC.m1)}, σ ${f2(SC.s1)}`} color={COL.blu} />}
      {s(2) && <Ln x={-4.7} y={-0.62} t={`all rows: mean ${f2(SC.m2)}, σ ${f2(SC.s2)}`} color={COL.red} />}
    </group>
  );
}
function A2Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the real table, months 1-7 against all development rows</Note>
      <Tab x={-4.7} top={1.3} cols={['mean', 'σ']} cw={0.9} lw={2.0} ch={0.4} show={(i) => s(i + 1)} rows={[
        { label: 'amt, training months', cells: [{ t: f2(SCALER.amtTrain.mean), fill: FILL.blu }, { t: f2(SCALER.amtTrain.sd), fill: FILL.blu }] },
        { label: 'amt, all rows', cells: [{ t: f2(SCALER.amtAll.mean), fill: FILL.bad }, { t: f2(SCALER.amtAll.sd), fill: FILL.bad }] },
      ]} />
      {s(3) && <Tab x={-4.7} top={0.05} cols={['AUC']} cw={0.9} lw={2.0} ch={0.4} rows={[
        { label: 'train-only fit', cells: [{ t: nz(SCALER.aucTrainOnly, 4), fill: FILL.blu }] },
        { label: 'all-rows fit', cells: [{ t: nz(SCALER.aucAllFit, 4), fill: FILL.bad }] },
      ]} />}
      {s(4) && <Ln x={-4.7} y={-1.1} t={`flattered by ${nz(SCALER.aucAllFit - SCALER.aucTrainOnly, 4)}`} color={COL.red} size={0.12} />}
      {s(5) && <Ln x={-4.7} y={-1.45} t="small here; grows with drift and with label-aware steps" color={COL.slate} />}
    </group>
  );
}
export function ScalerMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Mean and σ by hand, two fits', title: 'one scaler, two fits', tone: 'teal', Draw: A2Hand, rows: r2h },
    { key: 'pic', name: '2 z-scores', cap: '2 · The four held-out rows', title: 'z-scores', tone: 'amber', Draw: A2Pic, rows: r2p },
    { key: 'gen', name: '3 real table', cap: '3 · On the real table', title: 'the same, at scale', tone: 'green', Draw: A2Gen, rows: r2g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 3. k-fold by hand ================= */
/** twenty cells, one row of five per fold; amounts as text, positives red */
function FoldGrid({ folds, res, show, mark, x0 = -4.0, w = 0.6 }: { folds: number[][]; res: typeof RF; show: boolean; mark: number; x0?: number; w?: number }) {
  return (
    <group>
      {folds.map((f, k) => (
        <group key={k}>
          {show && <Ln x={-4.75} y={1.3 - k * 0.5} t={`fold ${k + 1}`} color={k === 0 ? COL.org : COL.slate} size={0.1} />}
          {f.map((i, j) => show && (
            <Cell key={j} x={x0 + 0.4 + j * w} y={1.3 - k * 0.5} w={w - 0.02} h={0.42} fill={Y20[i] === 1 ? TINT.pos : k === 0 && mark >= 1 ? TINT.te : mark >= 1 ? TINT.tr : FILL.neu}
              text={mark >= 2 && k === 0 ? `${X20[i]}${(X20[i] > res[0].thr ? 1 : 0) === Y20[i] ? ' ✓' : ' ✗'}` : String(X20[i])} size={0.095} />
          ))}
        </group>
      ))}
    </group>
  );
}
function A3Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>rows by fold (amount); red = positive, orange = validation fold</Note>
      <FoldGrid folds={RFOLDS} res={RF} show={s(0)} mark={s(5) ? 2 : s(1) ? 1 : 0} />
      {s(3) && <Ln x={-4.7} y={-0.85} t={`threshold ${f2(RF[0].thr)}: above it = positive`} color={COL.org} />}
      {s(2) && <Ln x={-4.7} y={-0.55} t={`positives ${f2(RF[0].mP)}, negatives ${f2(RF[0].mN)}`} color={COL.slate} size={0.1} />}
      {s(5) && <Ln x={-4.7} y={-1.2} t={`fold 1: ${RF[0].hit} of 5 right`} color={COL.org} />}
      {s(6) && <Ln x={-4.7} y={-1.55} t={`folds: ${RF.map((f) => pc(f.acc, 0)).join('  ')}`} color={COL.ink} />}
    </group>
  );
}
function A3Pic() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>accuracy of each fold; the label under each bar is its positives</Note>
      <Seg a={[-4.2, -1.0]} b={[-0.6, -1.0]} color={COL.slate} width={1} />
      {RF.map((f, k) => s(3) && <VB key={k} x={-3.6 + k * 0.95} y0={-1.0} w={0.6} h={f.acc * 2.0} color={f.nPos === 0 ? COL.amb : COL.blu} text={pc(f.acc, 0)} label={`${f.nPos} pos`} />)}
      {s(1) && <Ln x={-4.7} y={-1.55} t="each row is validated exactly once" color={COL.slate} />}
      {s(2) && <Ln x={-4.7} y={-1.85} t="fold 2 (amber) holds no positive" color={COL.amb} />}
      {s(4) && <Seg a={[-4.2, -1.0 + 0.85 * 2.0]} b={[-0.6, -1.0 + 0.85 * 2.0]} color={COL.red} width={1.5} dashed />}
      {s(4) && <Ln x={-0.5} y={-1.0 + 0.85 * 2.0} t="mean 85%" color={COL.red} size={0.09} />}
    </group>
  );
}
function A3Gen() {
  const s = useRow();
  const ks = [3, 4, 5, 10];
  return (
    <group>
      <Note y={1.78}>what k costs</Note>
      <Tab x={-4.7} top={1.3} cols={['fits', 'train share']} cw={1.0} lw={1.2} ch={0.4} show={(i) => s(i + 1)} rows={ks.map((k) => ({ label: `k = ${k}`, cells: [{ t: String(k), fill: FILL.blu }, { t: pc((k - 1) / k, 0), fill: FILL.neu }] }))} />
      {s(4) && <Ln x={-4.7} y={-0.5} t={`4 folds: σ ${nz(Math.sqrt(RF.reduce((a, f) => a + (f.acc - RF.reduce((b, g) => b + g.acc, 0) / 4) ** 2, 0) / 4) * 100, 1)} points: a rough yardstick`} color={COL.slate} />}
      {s(5) && <Ln x={-4.7} y={-0.85} t="report mean and spread, never the best fold" color={COL.ink} />}
    </group>
  );
}
export function FoldsMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · One fold, start to end', title: 'four folds by hand', tone: 'teal', Draw: A3Hand, rows: r3h },
    { key: 'pic', name: '2 the folds', cap: '2 · Four scores and their spread', title: 'fold scores', tone: 'amber', Draw: A3Pic, rows: r3p },
    { key: 'gen', name: '3 cost', cap: '3 · What k costs', title: 'the cost of k', tone: 'green', Draw: A3Gen, rows: r3g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 4. stratified folds ================= */
function A4Hand() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>stratified folds (red = positive, orange = validation fold)</Note>
      <FoldGrid folds={SFOLDS} res={SF} show={s(0)} mark={s(3) ? 2 : s(1) ? 1 : 0} />
      {s(1) && <Ln x={-4.7} y={-0.55} t="one positive dealt into each fold" color={COL.red} size={0.1} />}
      {s(4) && <Ln x={-4.7} y={-0.9} t={`fold 1: threshold ${f2(SF[0].thr)}, ${SF[0].hit} of 5 right`} color={COL.org} />}
      {s(5) && <Ln x={-4.7} y={-1.25} t={`folds: ${SF.map((f) => pc(f.acc, 0)).join('  ')}`} color={COL.ink} />}
      {s(6) && <Ln x={-4.7} y={-1.6} t="positives per fold: random 2 0 1 1, stratified 1 1 1 1" color={COL.slate} size={0.1} />}
    </group>
  );
}
function A4Pic() {
  const s = useRow();
  const cell = (f: typeof RF[number]) => ({ t: `${f.posHit}/${f.nPos}`, fill: f.nPos === 0 ? FILL.amb : f.posHit === f.nPos ? FILL.ok : FILL.bad });
  return (
    <group>
      <Note y={1.78}>positives caught per fold: caught / in the fold</Note>
      {s(0) && <Tab x={-4.7} top={1.3} cols={['f1', 'f2', 'f3', 'f4']} cw={0.65} lw={1.6} ch={0.4} show={(i) => s(i + 1)} rows={[
        { label: 'random', cells: RF.map(cell) },
        { label: 'stratified', cells: SF.map(cell) },
      ]} />}
      {s(3) && <Ln x={-4.7} y={-0.3} t={`random: mean ${pc(RF.reduce((a, f) => a + f.acc, 0) / 4, 0)}   stratified: mean ${pc(SF.reduce((a, f) => a + f.acc, 0) / 4, 0)}`} color={COL.ink} />}
      {s(4) && <Ln x={-4.7} y={-0.65} t="amber: nothing to catch in that fold" color={COL.amb} />}
    </group>
  );
}
function A4Gen() {
  const s = useRow();
  const L: [string, string][] = [['stratified', 'same class rate in every fold'], ['grouped', 'one customer stays in one fold'], ['time series', 'train earlier, validate later']];
  return (
    <group>
      <Note y={1.78}>pick the splitter from the structure of the data</Note>
      {L.map(([a, b], i) => s(i + 1) && (
        <group key={a}>
          <Cell x={-3.7} y={1.2 - i * 0.55} w={1.6} h={0.42} fill={FILL.vio} text={a} size={0.1} />
          <Ln x={-2.75} y={1.2 - i * 0.55} t={b} color={COL.ink} size={0.1} />
        </group>
      ))}
      {s(4) && <Ln x={-4.7} y={-0.8} t="if two apply, combine them" color={COL.slate} />}
    </group>
  );
}
export function StratifyMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Deal one positive per fold', title: 'stratified folds', tone: 'teal', Draw: A4Hand, rows: r4h },
    { key: 'pic', name: '2 compare', cap: '2 · Random folds against stratified', title: 'positives caught', tone: 'amber', Draw: A4Pic, rows: r4p },
    { key: 'gen', name: '3 splitters', cap: '3 · Splitters by data shape', title: 'splitters', tone: 'green', Draw: A4Gen, rows: r4g },
  ];
  return <Story scenes={scenes} />;
}
