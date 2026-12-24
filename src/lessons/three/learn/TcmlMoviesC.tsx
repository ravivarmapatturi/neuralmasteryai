/**
 * Classical-model training story movies, part 3: the final refit, seeds and versions, the model file, the whole loop.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: tcmlStoryData.ts + tcmlRuns.json, rows: tcmlRows.ts.
 */
import { ART, BL, BYTES_NODE, CFG, FIN, LR_PARAMS, RP, WIN, fyTrace, nz } from './tcmlStoryData';
import { r10g, r10h, r10p, r11g, r11h, r11p, r12, r9g, r9h, r9p } from './tcmlRows';
import { Bars, Cell, COL, FILL, Ln, Note, R as Rect, Seg, Story, Tab, TINT, useRow, type Sc } from './TcmlKit';

const f3 = (v: number) => nz(v, 3), f4 = (v: number) => v.toFixed(4);
const c = (v: number) => Math.round(v).toLocaleString('en-US');

/* ================= 9. the final refit ================= */
function C9Hand() {
  const s = useRow();
  const W = 3.0 / FIN.nTrain;
  return (
    <group>
      <Note y={1.78}>rows drawn to scale; the test rows stay locked</Note>
      {s(0) && <Rect x={-4.6} y={1.0} w={FIN.nTrain * W} h={0.5} color={COL.blu} opacity={0.35} z={0.05} />}
      {s(0) && <Ln x={-4.5} y={1.25} t={`train ${c(FIN.nTrain)} rows, ${FIN.trainOnly.rounds[0]} rounds`} color={COL.blu} />}
      {s(1) && <Rect x={-4.6 + FIN.nTrain * W} y={1.0} w={(FIN.nDev - FIN.nTrain) * W} h={0.5} color={COL.amb} opacity={0.4} z={0.05} />}
      {s(1) && <Ln x={-4.6 + FIN.nTrain * W + 0.05} y={1.25} t="val" color={COL.amb} />}
      {s(2) && <Ln x={-4.7} y={0.45} t={`${c(FIN.nDev)} / ${c(FIN.nTrain)} = ${f3(FIN.scale)}`} color={COL.ink} size={0.14} />}
      {s(3) && <Ln x={-4.7} y={0.0} t={`${FIN.trainOnly.rounds[0]} × ${f3(FIN.scale)} = ${FIN.refitScaled.rounds[0]} rounds, fixed`} color={COL.grn} size={0.14} />}
      {s(4) && <Rect x={-4.6} y={-0.9} w={FIN.nTest * W} h={0.5} color={COL.org} opacity={0.45} z={0.05} />}
      {s(4) && <Ln x={-4.5} y={-0.65} t={`test ${c(FIN.nTest)} rows, scored once`} color={COL.org} />}
    </group>
  );
}
function C9Pic() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>test AUC (bars start at 0.77)</Note>
      <Bars x0={-3.2} top={1.3} gap={0.45} W={2.8} max={0.03} show={(i) => s(i + 1)} items={[
        { label: 'train only', v: FIN.trainOnly.auc - 0.77, color: COL.blu, text: f4(FIN.trainOnly.auc) },
        { label: 'refit, same rounds', v: FIN.refitSame.auc - 0.77, color: COL.amb, text: f4(FIN.refitSame.auc) },
        { label: 'refit, rounds × 1.333', v: FIN.refitScaled.auc - 0.77, color: COL.grn, text: f4(FIN.refitScaled.auc) },
        { label: 'logistic', v: FIN.lrTest.auc - 0.77, color: COL.slate, text: f4(FIN.lrTest.auc) },
      ]} />
    </group>
  );
}
function C9Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>validation said one thing, test the other</Note>
      <Tab x={-4.7} top={1.3} cols={['validation', 'test']} cw={1.0} lw={1.7} ch={0.42} show={(i) => s(i + 3)} rows={[
        { label: 'logistic', cells: [{ t: f3(BL.lr.auc), fill: FILL.ok }, { t: f4(FIN.lrTest.auc), fill: FILL.neu }] },
        { label: 'tuned boosting', cells: [{ t: f3(WIN.fresh), fill: FILL.neu }, { t: f4(FIN.refitScaled.auc), fill: FILL.ok }] },
      ]} />
      {s(0) && <Ln x={-4.7} y={0.15} t={`seed spread of test AUC about ${f4(FIN.refitScaled.aucSd)}`} color={COL.slate} />}
      {s(1) && <Ln x={-4.7} y={-0.2} t={`refit gain +${f4(FIN.refitSame.auc - FIN.trainOnly.auc)}`} color={COL.blu} />}
      {s(2) && <Ln x={-4.7} y={-0.55} t="log loss falls a little too" color={COL.slate} />}
      {s(5) && <Ln x={-4.7} y={-1.0} t="after the test score you do not tune again" color={COL.ink} />}
    </group>
  );
}
export function RefitMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Rounds for the bigger fit', title: 'refit by hand', tone: 'teal', Draw: C9Hand, rows: r9h },
    { key: 'pic', name: '2 test scores', cap: '2 · The single test check', title: 'test AUC', tone: 'amber', Draw: C9Pic, rows: r9p },
    { key: 'gen', name: '3 reading it', cap: '3 · Against the validation story', title: 'reading the result', tone: 'rose', Draw: C9Gen, rows: r9g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 10. seeds and versions ================= */
const T1 = fyTrace(8, 1), T2 = fyTrace(8, 2);
const FOLD_TINT = [TINT.tr, TINT.te, TINT.ok, '#ede9fe'];
function C10Hand() {
  const s = useRow();
  const strip = (o: number[], y: number, label: string, on: boolean) => on && (
    <group>
      <Ln x={-4.75} y={y} t={label} color={COL.slate} size={0.095} />
      {o.map((v, i) => <Cell key={i} x={-3.7 + i * 0.44} y={y} w={0.42} h={0.4} fill={FOLD_TINT[Math.floor(i / 2)]} text={String(v)} size={0.12} />)}
    </group>
  );
  return (
    <group>
      <Note y={1.78}>8 rows shuffled by a seed, cut into folds of 2</Note>
      {strip([0, 1, 2, 3, 4, 5, 6, 7], 1.3, 'start', s(0))}
      {s(1) && <Ln x={-4.7} y={0.55} t={`i = 7: u ${f3(T1.steps[0].u)}, j = ${T1.steps[0].j}: swap rows 7 and ${T1.steps[0].j}`} color={COL.org} size={0.1} />}
      {s(2) && <Ln x={-4.7} y={0.25} t={`i = 6: u ${f3(T1.steps[1].u)}, j = ${T1.steps[1].j}: swap rows 6 and ${T1.steps[1].j}`} color={COL.org} size={0.1} />}
      {strip(T1.out, -0.25, 'seed 1', s(3))}
      {strip(T2.out, -0.8, 'seed 2', s(4))}
      {s(5) && <Ln x={-4.7} y={-1.35} t="row 0 lands in a different fold under each seed" color={COL.ink} />}
      {s(6) && <Ln x={-4.7} y={-1.7} t="same seed, same order, every time" color={COL.grn} />}
    </group>
  );
}
function C10Pic() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>validation AUC of one configuration under 10 seeds</Note>
      <Tab x={-4.7} top={1.3} cols={['1', '2', '3', '4', '5']} cw={0.7} lw={1.0} ch={0.4} show={() => s(0)} rows={[
        { label: 'seeds 1-5', cells: RP.seeds.slice(0, 5).map((v) => ({ t: f4(v), fill: FILL.neu })) },
        { label: 'seeds 6-10', cells: RP.seeds.slice(5).map((v) => ({ t: f4(v), fill: FILL.neu })) },
      ]} />
      {s(1) && <Ln x={-4.7} y={0.2} t={`min ${f4(RP.seedMin)}   max ${f4(RP.seedMax)}   σ ${f4(RP.seedSd)}`} color={COL.blu} />}
      {s(2) && <Ln x={-4.7} y={-0.2} t={`best round: ${RP.bestRounds.join(' ')}`} color={COL.slate} size={0.09} />}
      {s(3) && <Ln x={-4.7} y={-0.7} t={`seed 1234 twice: ${RP.same.a} and ${RP.same.b}`} color={COL.grn} />}
    </group>
  );
}
function C10Gen() {
  const s = useRow();
  const L: [string, string][] = [['data', 'snapshot id or hash'], ['seeds', 'split, model, search'], ['libraries', 'exact versions'], ['hardware', 'thread count, float sums']];
  return (
    <group>
      <Note y={1.78}>what to write down next to the score</Note>
      {s(0) && <Ln x={-4.7} y={1.35} t={`top two configs: ${f4(RP.gapTop)} apart; seed σ ${f4(RP.seedSd)}`} color={COL.org} />}
      {s(1) && <Ln x={-4.7} y={1.0} t="a gap below the seed spread is not a ranking" color={COL.ink} />}
      {L.map(([a, b], i) => s(i + 2) && (
        <group key={a}>
          <Cell x={-3.9} y={0.45 - i * 0.5} w={1.4} h={0.4} fill={FILL.vio} text={a} size={0.1} />
          <Ln x={-3.1} y={0.45 - i * 0.5} t={b} color={COL.ink} size={0.1} />
        </group>
      ))}
    </group>
  );
}
export function SeedsMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · A seed is a recipe', title: 'shuffle by hand', tone: 'teal', Draw: C10Hand, rows: r10h },
    { key: 'pic', name: '2 ten seeds', cap: '2 · How far a seed moves the score', title: 'seed spread', tone: 'amber', Draw: C10Pic, rows: r10p },
    { key: 'gen', name: '3 pin it', cap: '3 · What to pin', title: 'reproducibility', tone: 'green', Draw: C10Gen, rows: r10g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 11. the model file ================= */
function C11Hand() {
  const s = useRow();
  const leaves = Array.from({ length: 8 }, (_, i) => -4.2 + i * 0.55);
  const l2 = [0, 1, 2, 3].map((i) => (leaves[2 * i] + leaves[2 * i + 1]) / 2);
  const l1 = [0, 1].map((i) => (l2[2 * i] + l2[2 * i + 1]) / 2);
  const l0 = (l1[0] + l1[1]) / 2;
  const Y = [1.25, 0.8, 0.35, -0.1];
  return (
    <group>
      {['feature', 'threshold', 'left id', 'right id'].map((t, i) => s(0) && <Cell key={t} x={-4.1 + i * 0.95} y={1.7} w={0.92} h={0.3} fill={FILL.vio} text={t} size={0.085} />)}
      {s(0) && <Ln x={-0.25} y={1.7} t="4 B each" color={COL.slate} size={0.09} />}
      {s(1) && (
        <group>
          {[[l0, l1[0], 0], [l0, l1[1], 0], [l1[0], l2[0], 1], [l1[0], l2[1], 1], [l1[1], l2[2], 1], [l1[1], l2[3], 1]].map(([a, b, d], i) => <Seg key={i} a={[a, Y[d] - 0.12]} b={[b, Y[d + 1] + 0.12]} color={COL.slate} width={1} />)}
          {l2.map((x, i) => [leaves[2 * i], leaves[2 * i + 1]].map((lx, j) => <Seg key={`${i}${j}`} a={[x, Y[2] - 0.12]} b={[lx, Y[3] + 0.12]} color={COL.slate} width={1} />))}
          <Cell x={l0} y={Y[0]} w={0.5} h={0.26} fill={TINT.tr} text="split" size={0.08} />
          {l1.map((x) => <Cell key={x} x={x} y={Y[1]} w={0.5} h={0.26} fill={TINT.tr} text="split" size={0.08} />)}
          {l2.map((x) => <Cell key={x} x={x} y={Y[2]} w={0.5} h={0.26} fill={TINT.tr} text="split" size={0.08} />)}
          {leaves.map((x) => <Cell key={x} x={x} y={Y[3]} w={0.5} h={0.26} fill={TINT.ok} text="leaf" size={0.08} />)}
        </group>
      )}
      {s(1) && <Ln x={-4.7} y={-0.5} t={`depth ${ART.depth}: ${2 ** ART.depth - 1} splits + ${2 ** ART.depth} leaves = ${2 ** (ART.depth + 1) - 1} nodes`} color={COL.slate} size={0.1} />}
      {s(2) && <Ln x={-4.7} y={-0.85} t={`${ART.trees} trees, ${c(ART.nodes)} nodes in all`} color={COL.blu} size={0.12} />}
      {s(3) && <Ln x={-4.7} y={-1.2} t={`${c(ART.nodes)} × ${BYTES_NODE} B = ${c(ART.nodes * BYTES_NODE)} B`} color={COL.grn} size={0.12} />}
      {s(5) && <Ln x={-4.7} y={-1.55} t={`one prediction: ${ART.trees} × ${ART.depth} = ${ART.trees * ART.depth} comparisons`} color={COL.org} size={0.1} />}
    </group>
  );
}
function C11Pic() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>model size in bytes (assumed 16 B per node)</Note>
      <Bars x0={-3.4} top={1.3} gap={0.5} W={2.8} max={ART.ceilNodes * BYTES_NODE} show={(i) => s(i + 1)} items={[
        { label: 'logistic', v: LR_PARAMS * 8, color: COL.slate, text: `${LR_PARAMS * 8} B` },
        { label: 'early-stopped', v: ART.nodes * BYTES_NODE, color: COL.grn, text: `${c(ART.nodes * BYTES_NODE)} B` },
        { label: '300-round ceiling', v: ART.ceilNodes * BYTES_NODE, color: COL.org, text: `${c(ART.ceilNodes * BYTES_NODE)} B` },
      ]} />
      {s(4) && <Ln x={-4.7} y={-0.5} t="the round count sets the size" color={COL.ink} />}
    </group>
  );
}
function C11Gen() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>what the file holds</Note>
      <Tab x={-4.7} top={1.3} cols={['trees', 'nodes', 'KiB']} cw={0.85} lw={1.7} ch={0.4} show={(i) => s(i)} rows={[
        { label: 'early-stopped refit', cells: [ART.trees, ART.nodes, nz(ART.nodes * BYTES_NODE / 1024, 1)].map((v) => ({ t: typeof v === 'number' ? c(v) : v, fill: FILL.ok })) },
        { label: '300-round ceiling', cells: [ART.ceilTrees, ART.ceilNodes, nz(ART.ceilNodes * BYTES_NODE / 1024, 1)].map((v) => ({ t: typeof v === 'number' ? c(v) : v, fill: FILL.amb })) },
      ]} />
      {s(2) && <Ln x={-4.7} y={0.1} t={`scaler: ${2 * CFG.nFeat} numbers × 8 B = ${2 * CFG.nFeat * 8} B ships with the trees`} color={COL.blu} />}
      {s(3) && <Ln x={-4.7} y={-0.25} t="save the whole pipeline, not just the trees" color={COL.ink} />}
      {s(4) && <Ln x={-4.7} y={-0.6} t="size ≈ rounds × leaves, latency ≈ rounds × depth" color={COL.slate} />}
    </group>
  );
}
export function ArtefactMovie() {
  const scenes: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Counting nodes and bytes', title: 'a model file by hand', tone: 'teal', Draw: C11Hand, rows: r11h },
    { key: 'pic', name: '2 three sizes', cap: '2 · Three models, three sizes', title: 'bytes', tone: 'amber', Draw: C11Pic, rows: r11p },
    { key: 'gen', name: '3 the file', cap: '3 · What ships', title: 'the pipeline file', tone: 'green', Draw: C11Gen, rows: r11g },
  ];
  return <Story scenes={scenes} />;
}

/* ================= 12. the whole loop ================= */
function C12Sheet() {
  const s = useRow();
  return (
    <group>
      <Note y={1.78}>the loop, one line per step (numbers from the steps before)</Note>
      {r12.map((t, i) => s(i) && (
        <group key={i}>
          <Cell x={-4.5} y={1.4 - i * 0.31} w={0.3} h={0.26} fill={i % 2 ? FILL.blu : FILL.vio} text={String(i + 1)} size={0.09} />
          <Ln x={-4.25} y={1.4 - i * 0.31} t={t.replace(/^\d+ /, '')} color={COL.ink} size={0.09} />
        </group>
      ))}
    </group>
  );
}
export function SheetMovie() {
  const scenes: Sc[] = [{ key: 'sheet', name: 'the loop', cap: 'The whole loop with its numbers', title: 'the loop', tone: 'teal', Draw: C12Sheet, rows: r12 }];
  return <Story scenes={scenes} />;
}
