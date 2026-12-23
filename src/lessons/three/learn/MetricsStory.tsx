/**
 * Model evaluation metrics as ONE continuous story (metricsStoryData.ts), same pattern as LogRegStory / AnomalyStory:
 *  0 sixty test cards (score + truth) → 1 they drop onto a score strip → 2 each one flies into its confusion cell
 *  → 3 accuracy against the always-"no" baseline → 4 precision, recall, F1 lit up on the matrix.
 * Plus stand-alone movies: the threshold knob, ROC (trace and pair counting), precision-recall, calibration,
 * three-class averages, regression errors with one outlier, cross-validation spread, and cost-driven threshold choice.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, FrameClear as Frame, Pills, Poly, type Box } from './ml1Plot';
import { LFINAL, lpredict } from './linregData';
import {
  AP, AP_SCALED, ALWAYS_NEG, AT_R, AUC, BINS, BRIER, BRIER_BASE, C0, catOf, CLASSES, CM3, conf, CONFS, CV_F1, CV_HOUSE, ECE, EXS, LOGLOSS, LOGLOSS_BASE, M3, MISS_COSTS,
  N, NEGS, N_NEG, N_POS, OUTLIER_IDX, OUTLIER_SHIFT, PAIRS, POSS, PR, PREV, PREV_SCALED, PR_SCALED, RANK, REG_CLEAN, REG_OUT, REG_RATIO, REG_ROWS, REG_ROWS_OUT, SORTED,
  STRIP, SWEEP, THRESH, T0, WORST_LL, NEG_SCALE, type Cat, type Ex,
} from './metricsStoryData';

const INK = '#0f172a', SLATE = '#64748b', POSC = '#ea580c', NEGC = '#2563eb', GOOD = '#16a34a', BAD = '#dc2626', AMB = '#f59e0b', CURVE = '#7c3aed';
const TRUTH = (y: number) => (y ? POSC : NEGC);
const pct = (v: number) => `${Math.round(v * 100)}%`, f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), f1 = (v: number) => v.toFixed(1);
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

const Readout = ({ lines, p = [1.5, 2.1, 0], size = 0.115, gap = 0.28 }: { lines: [string, string][]; p?: Vec3; size?: number; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Dot = ({ p, color, r = 0.05, s = 1 }: { p: Vec3; color: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={color} /></mesh>
);
const Legend = ({ p }: { p: Vec3 }) => (
  <group position={p}>
    <Dot p={[0, 0, 0]} color={POSC} r={0.06} /><Label position={[0.12, 0, 0]} size={0.1} color={SLATE} anchorX="left">{`did sell fast (${N_POS})`}</Label>
    <Dot p={[1.75, 0, 0]} color={NEGC} r={0.06} /><Label position={[1.87, 0, 0]} size={0.1} color={SLATE} anchorX="left">{`did not (${N_NEG})`}</Label>
  </group>
);

/* ---------- the score strip: x is the predicted chance, dots stack so none overlap ---------- */
const SX = (p: number) => -4.4 + p * 8.8;
const stripP = (e: Ex, base: number, step = 0.1): Vec3 => [SX(e.p), base + STRIP.level[e.id] * step, 0.05];
function StripAxis({ base, title = true }: { base: number; title?: boolean }) {
  return (
    <group>
      <Line points={[[SX(0), base - 0.1, 0], [SX(1), base - 0.1, 0]]} color="#64748b" lineWidth={1.4} />
      {[0, 0.25, 0.5, 0.75, 1].map((v) => <Label key={v} position={[SX(v), base - 0.3, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
      {title && <Label position={[0, base - 0.52, 0]} size={0.11} color="#475569">the model's predicted chance of selling fast</Label>}
    </group>
  );
}

/* ---------- the confusion matrix with flying dots ---------- */
const CX = -1.0, ROWY = [-0.15, -1.55], CELLW = 2.2, CELLH = 1.3;
const CELL: Record<Cat, { c: [number, number]; name: string; col: string }> = {
  tp: { c: [CX - 1.15, ROWY[0]], name: 'true positive', col: GOOD },
  fn: { c: [CX + 1.15, ROWY[0]], name: 'miss (FN)', col: BAD },
  fp: { c: [CX - 1.15, ROWY[1]], name: 'false alarm (FP)', col: BAD },
  tn: { c: [CX + 1.15, ROWY[1]], name: 'true negative', col: GOOD },
};
function layoutFor(th: number) {
  const k: Record<Cat, number> = { tp: 0, fn: 0, fp: 0, tn: 0 }, map: Record<number, { cat: Cat; k: number }> = {};
  for (const e of SORTED) { const cat = catOf(e, th); map[e.id] = { cat, k: k[cat]++ }; }
  return map;
}
const cellDot = (cat: Cat, k: number): Vec3 => {
  const cols = 9, c = CELL[cat].c;
  return [c[0] + ((k % cols) - (cols - 1) / 2) * 0.19, c[1] + 0.2 - Math.floor(k / cols) * 0.19, 0.05];
};
function Matrix({ th, fly, hi = [], strip = 1.8, cut = true, readout, title }: { th: number; fly: (rank: number) => number; hi?: Cat[]; strip?: number; cut?: boolean; readout?: [string, string][]; title?: string }) {
  const lay = layoutFor(th), n: Record<Cat, number> = { tp: 0, fn: 0, fp: 0, tn: 0 };
  for (const e of EXS) if (fly(RANK[e.id]) >= 0.98) n[lay[e.id].cat]++;
  return (
    <group>
      <StripAxis base={strip} />
      {title && <Label position={[-4.4, strip + 1.05, 0]} size={0.14} color="#334155" anchorX="left">{title}</Label>}
      {cut && <Line points={[[SX(th), strip - 0.1, 0.02], [SX(th), strip + 0.95, 0.02]]} color={INK} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />}
      {cut && !title && <Label position={[SX(th), strip + 1.1, 0]} size={0.1} color={INK}>{`cut ${th}`}</Label>}
      <Label position={[CX - 1.15, 0.78, 0]} size={0.11} color={INK}>says "will sell"</Label>
      <Label position={[CX + 1.15, 0.78, 0]} size={0.11} color={INK}>says "will not"</Label>
      <Label position={[CX - 2.3, ROWY[0], 0]} size={0.11} color={INK} anchorX="right">did sell</Label>
      <Label position={[CX - 2.3, ROWY[1], 0]} size={0.11} color={INK} anchorX="right">did not sell</Label>
      {(Object.keys(CELL) as Cat[]).map((c) => (
        <group key={c} position={[CELL[c].c[0], CELL[c].c[1], 0]}>
          <mesh><boxGeometry args={[CELLW, CELLH, 0.06]} /><meshStandardMaterial color="#f8fafc" /><Edges color={hi.includes(c) ? AMB : CELL[c].col} /></mesh>
          {hi.includes(c) && <Line points={[[-CELLW / 2, -CELLH / 2, 0.05], [CELLW / 2, -CELLH / 2, 0.05], [CELLW / 2, CELLH / 2, 0.05], [-CELLW / 2, CELLH / 2, 0.05], [-CELLW / 2, -CELLH / 2, 0.05]]} color={AMB} lineWidth={3} />}
          <Label position={[-CELLW / 2 + 0.08, CELLH / 2 - 0.15, 0.06]} size={0.1} color={CELL[c].col} anchorX="left">{`${CELL[c].name}: ${n[c]}`}</Label>
        </group>
      ))}
      {EXS.map((e) => {
        const u = ease(fly(RANK[e.id])), a = stripP(e, strip), b = cellDot(lay[e.id].cat, lay[e.id].k);
        return <Dot key={e.id} p={mix(a, b, u)} color={TRUTH(e.y)} />;
      })}
      {readout && <Readout lines={readout} p={[1.6, 0.6, 0]} />}
    </group>
  );
}

/* ---------- the story: cards → strip → matrix → accuracy → precision/recall/F1 ---------- */
const CAPS = ['60 test listings: the model gave each a score, and we know what really happened', 'Sorted by score: sold ones should sit on the right', 'Each listing flies into one of four cells', 'Accuracy looks fine, but so does always saying "no"', 'Precision, recall and F1 read straight off the matrix'];
const DUR = [3.4, 4.2, 5.4, 4.4, 7.0];
const gridC = (i: number): Vec3 => [-4.4 + (i % 10) * 0.98, 1.95 - Math.floor(i / 10) * 0.55, 0];
function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  if (phase === 0 || phase === 1) {
    const u = phase === 1 ? ease(seg(t, 0.5, 3.0)) : 0;
    return (
      <group>
        {phase === 1 && <StripAxis base={1.8} />}
        {EXS.map((e) => {
          const g = gridC(e.id), s = stripP(e, 1.8), p = mix(g, s, u);
          return (
            <group key={e.id} position={p}>
              {u < 0.95 && (
                <group scale={1 - u}>
                  <mesh><planeGeometry args={[0.84, 0.44]} /><meshStandardMaterial color="#f1f5f9" /><Edges color={TRUTH(e.y)} /></mesh>
                  <Label position={[0, 0, 0.02]} size={0.12} color={INK}>{f2(e.p)}</Label>
                </group>
              )}
              {u > 0 && <Dot p={[0, 0, 0.02]} color={TRUTH(e.y)} s={u} />}
            </group>
          );
        })}
        {phase === 0 && <>
          <Legend p={[-4.4, -1.35, 0]} />
          {t > 0.8 && <Readout p={[-4.4, -1.8, 0]} lines={[['card = the model\'s score (its chance of "sells fast")', INK], ['edge colour = what really happened', SLATE]]} />}
        </>}
        {phase === 1 && <>
          <Legend p={[-4.4, 0.7, 0]} />
          {u > 0.9 && <Readout p={[-4.4, 0.3, 0]} lines={[[`orange dots cluster on the right, but ${POSS.filter((e) => e.p < 0.5).length} of ${N_POS} sit left of 0.5`, INK], ['the model ranks well, not perfectly', SLATE]]} />}
        </>}
      </group>
    );
  }
  if (phase === 2) {
    const fly = (r: number) => seg(t, 0.4 + (N - 1 - r) * 0.055, 1.1 + (N - 1 - r) * 0.055);
    return <Matrix th={T0} fly={fly} readout={[['rule: score ≥ 0.5 → says "will sell"', INK], [`${C0.tp} right yeses · ${C0.tn} right noes`, GOOD], [`${C0.fp} false alarms · ${C0.fn} misses`, BAD]]} />;
  }
  if (phase === 3) {
    const k = 3.0, y0 = -1.5, a = ease(seg(t, 0.3, 1.5)), b = ease(seg(t, 1.6, 2.8));
    return (
      <group>
        <Label position={[-2.7, 1.75, 0]} size={0.13} color={INK}>accuracy</Label>
        <Label position={[1.1, 1.75, 0]} size={0.13} color={INK}>recall (positives caught)</Label>
        <Bar3 x={-3.3} y0={y0} h={k * C0.acc * a} color={NEGC} top={pct(C0.acc)} bottom="model" />
        <Bar3 x={-2.1} y0={y0} h={k * ALWAYS_NEG.acc * a} color="#94a3b8" top={pct(ALWAYS_NEG.acc)} bottom="always no" />
        <Bar3 x={0.5} y0={y0} h={k * C0.recall * b} color={NEGC} top={pct(C0.recall)} bottom="model" />
        <Bar3 x={1.7} y0={y0} h={Math.max(0.02, k * ALWAYS_NEG.recall * b)} color="#94a3b8" top={pct(ALWAYS_NEG.recall)} bottom="always no" />
        <Readout p={[-4.7, 2.3, 0]} size={0.11} lines={[[`always "no": ${ALWAYS_NEG.tn} noes right, ${ALWAYS_NEG.fn} sales missed → ${ALWAYS_NEG.tn}/${N} = ${pct(ALWAYS_NEG.acc)}`, SLATE], [`our model: (${C0.tp} + ${C0.tn}) / ${N} = ${pct(C0.acc)}, only ${C0.tp} of ${N_POS} sales found`, INK]]} />
        {b > 0.8 && <Label position={[3.3, 0.3, 0]} size={0.11} color={BAD} maxWidth={1.9}>{`a ${pct(ALWAYS_NEG.acc)} score with zero use`}</Label>}
      </group>
    );
  }
  /* phase 4 */
  const hi: Cat[] = t < 0.5 ? [] : t < 2.6 ? ['tp', 'fp'] : t < 4.7 ? ['tp', 'fn'] : [];
  const lines: [string, string][] = [];
  if (t >= 0.5) lines.push([`precision = TP / (TP + FP) = ${C0.tp} / ${C0.tp + C0.fp} = ${pct(C0.precision)}`, t < 2.6 ? '#b45309' : INK], ['of the "will sell" calls, how many were right', SLATE]);
  if (t >= 2.6) lines.push([`recall = TP / (TP + FN) = ${C0.tp} / ${C0.tp + C0.fn} = ${pct(C0.recall)}`, t < 4.7 ? '#b45309' : INK], ['of the real sales, how many we found', SLATE]);
  if (t >= 4.7) lines.push([`F1 = 2PR / (P + R) = ${f2(C0.f1)}`, CURVE], ['high only when both are high', SLATE]);
  return <Matrix th={T0} fly={() => 1} hi={hi} readout={lines} />;
}
export function MetricsStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- threshold knob ---------- */
function ThresholdScene({ k }: { k: number }) {
  const t = useSceneTime(), c = CONFS[k];
  return (
    <Matrix th={c.t} fly={(r) => seg(t, 0.1 + (N - 1 - r) * 0.008, 0.6 + (N - 1 - r) * 0.008)} title={`threshold = ${c.t}`}
      readout={[[`precision ${pct(c.precision)}`, INK], [`recall ${pct(c.recall)}`, INK], [`F1 ${f2(c.f1)}`, CURVE], [`accuracy ${pct(c.acc)}`, SLATE], [`${c.fp} false alarms, ${c.fn} misses`, BAD]]} />
  );
}
export function MetricsThresholdMovie() {
  const [k, setK] = useState(2);
  return (
    <Movie3D key={k} duration={1.6} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1, 2, 3], 2), setK)} camera={[0, 0, 10.6]} caption={() => (k === 0 ? 'Low cut: catch nearly every sale, many false alarms' : k === 3 ? 'High cut: few false alarms, most sales missed' : 'Move the cut and every number moves')}
      controls={<Pills label="Threshold" opts={[0, 1, 2, 3] as number[]} value={k} set={setK} name={(v) => `cut at ${THRESH[v]}`} />}>
      <ThresholdScene k={k} />
    </Movie3D>
  );
}

/* ---------- ROC: trace the curve, or count the pairs ---------- */
const RB: Box = { x0: -4.3, y0: -2.0, w: 2.9, h: 2.9, xr: [0, 1], yr: [0, 1] };
const Ticks = ({ b }: { b: Box }) => (
  <group>
    {[0, 0.5, 1].map((v) => <Label key={`x${v}`} position={[at(b, v, 0)[0], b.y0 - 0.12, 0]} size={0.09} color={SLATE}>{String(v)}</Label>)}
    {[0, 0.5, 1].map((v) => <Label key={`y${v}`} position={[b.x0 - 0.08, at(b, 0, v)[1], 0]} size={0.09} color={SLATE} anchorX="right">{String(v)}</Label>)}
  </group>
);
function RocTrace() {
  const t = useSceneTime(), kk = Math.min(N, Math.floor(seg(t, 0.4, 5.2) * (N + 0.99))), s = SWEEP[kk];
  const base = 1.95, step = 0.07;
  return (
    <group>
      <StripAxis base={base} title={false} />
      {EXS.map((e) => <Dot key={e.id} p={stripP(e, base, step)} color={TRUTH(e.y)} r={0.04} s={RANK[e.id] >= N - kk ? 1.5 : 0.8} />)}
      <Line points={[[SX(Math.min(1, s.t)), base - 0.1, 0.02], [SX(Math.min(1, s.t)), base + 0.8, 0.02]]} color={INK} lineWidth={1.4} dashed dashSize={0.06} gapSize={0.05} />
      <Frame b={RB} title="ROC curve" xl="false alarm rate (FPR)" yl="recall (TPR)"><Ticks b={RB} /></Frame>
      <Line points={[at(RB, 0, 0, 0.02), at(RB, 1, 1, 0.02)]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
      <Poly b={RB} xy={SWEEP.slice(0, kk + 1).map((q) => [q.fpr, q.tpr] as [number, number])} color={CURVE} width={3} />
      <Dot p={at(RB, s.fpr, s.tpr, 0.08)} color={AMB} r={0.07} />
      <Readout p={[-0.8, 0.8, 0]} lines={[
        [kk === 0 ? 'threshold above every score' : `threshold ${f2(s.t)}: everything at or above it says "yes"`, INK],
        [`caught ${s.tp} of ${N_POS} sales → recall ${f2(s.tpr)}`, POSC],
        [`${s.fp} of ${N_NEG} non-sales flagged → FPR ${f2(s.fpr)}`, NEGC],
        ...(kk === N ? [[`area under the curve (AUC) = ${f3(AUC)}`, CURVE], ['dashed diagonal = coin flip, AUC 0.5', SLATE]] as [string, string][] : []),
      ]} />
    </group>
  );
}
function RocPairs() {
  const t = useSceneTime(), shown = Math.floor(seg(t, 0.4, 4.4) * (PAIRS.total + 0.99));
  const rows = NEGS.length, cols = POSS.length, cw = RB.w / cols, ch = RB.h / rows;
  let wins = 0;
  for (let q = 0; q < Math.min(shown, PAIRS.total); q++) if (PAIRS.grid[q % cols][Math.floor(q / cols)] === 1) wins++;
  return (
    <group>
      <Frame b={RB} title="every positive against every negative" xl="the 12 positives, low to high score" yl="the 48 negatives" />
      {PAIRS.grid.flatMap((col, i) => col.map((v, j) => {
        const q = j * cols + i; if (q >= shown) return null;
        return <mesh key={`${i}-${j}`} position={[RB.x0 + (i + 0.5) * cw, RB.y0 + (j + 0.5) * ch, 0.01]}><planeGeometry args={[cw * 0.9, ch * 0.9]} /><meshBasicMaterial color={v === 1 ? '#86efac' : '#fca5a5'} /></mesh>;
      }))}
      <Readout p={[-0.8, 0.8, 0]} lines={[
        [`${N_POS} positives × ${N_NEG} negatives = ${PAIRS.total} pairs`, INK],
        ['green: the positive got the higher score', GOOD],
        ['red: the negative got the higher score', BAD],
        [`counted so far: ${wins} green of ${Math.min(shown, PAIRS.total)}`, INK],
        ...(shown >= PAIRS.total ? [[`${PAIRS.wins} / ${PAIRS.total} = ${f3(PAIRS.frac)} = the AUC`, CURVE], ['no ties in these scores', SLATE]] as [string, string][] : []),
      ]} />
    </group>
  );
}
export function MetricsRocMovie() {
  const [m, setM] = useState<'trace' | 'pairs'>('trace');
  return (
    <Movie3D key={m} duration={m === 'trace' ? 6.0 : 5.2} once onEnd={nextOnEnd(m, startFirst<typeof m>(['trace', 'pairs'], 'trace'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'trace' ? 'Lower the threshold one example at a time and plot (FPR, recall)' : 'AUC equals the share of positive-negative pairs ranked correctly')}
      controls={<Pills label="ROC view" opts={['trace', 'pairs'] as const} value={m} set={setM} name={(v) => (v === 'trace' ? 'trace the curve' : 'count the pairs')} />}>
      {m === 'trace' ? <RocTrace /> : <RocPairs />}
    </Movie3D>
  );
}

/* ---------- precision-recall and average precision ---------- */
function PrScene({ scaled }: { scaled: boolean }) {
  const t = useSceneTime(), kk = Math.min(N, Math.floor(seg(t, 0.4, 4.0) * (N + 0.99)));
  const roc: Box = { x0: -4.6, y0: -1.9, w: 2.5, h: 2.6, xr: [0, 1], yr: [0, 1] };
  const pr: Box = scaled ? { x0: -1.5, y0: -1.9, w: 2.5, h: 2.6, xr: [0, 1], yr: [0, 1] } : { x0: -4.3, y0: -2.0, w: 3.0, h: 2.9, xr: [0, 1], yr: [0, 1] };
  const prev = scaled ? PREV_SCALED : PREV, cur = scaled ? PR_SCALED : PR;
  const rx = scaled ? 1.4 : -0.8;
  return (
    <group>
      {scaled && <>
        <Frame b={roc} title="ROC (unchanged)" xl="FPR" yl="recall"><Ticks b={roc} /></Frame>
        <Line points={[at(roc, 0, 0, 0.02), at(roc, 1, 1, 0.02)]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
        <Poly b={roc} xy={SWEEP.slice(0, kk + 1).map((q) => [q.fpr, q.tpr] as [number, number])} color={CURVE} width={3} />
      </>}
      <Frame b={pr} title={scaled ? `PR with ${NEG_SCALE}× the negatives` : 'precision–recall curve'} xl="recall" yl="precision"><Ticks b={pr} /></Frame>
      <Line points={[at(pr, 0, prev, 0.02), at(pr, 1, prev, 0.02)]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[at(pr, 0.98, prev, 0)[0], at(pr, 0, prev)[1] + 0.12, 0.02]} size={0.085} color={SLATE} anchorX="right">{`no-skill = prevalence ${pct(prev)}`}</Label>
      {scaled && <Poly b={pr} xy={PR.slice(0, kk + 1).map((q) => [q.recall, q.precision] as [number, number])} color="#cbd5e1" width={2} />}
      <Poly b={pr} xy={cur.slice(0, kk + 1).map((q) => [q.recall, q.precision] as [number, number])} color={CURVE} width={3} />
      <Readout p={[rx, 2.1, 0]} size={0.108} lines={scaled ? [
        ['same scores, 10× more negatives', INK],
        [`ROC / AUC: identical, ${f3(AUC)}`, CURVE],
        [`at recall ${pct(AT_R.recall)}: FPR still ${f2(AT_R.fpr)}`, SLATE],
        [`but precision falls ${pct(AT_R.prec)} → ${pct(AT_R.precScaled)}`, BAD],
        [`AP falls ${f3(AP)} → ${f3(AP_SCALED)}`, BAD],
        ['grey = original PR curve', SLATE],
      ] : [
        ['each point: one threshold', INK],
        ['precision at that cut vs recall', INK],
        [`average precision (AP) = ${f3(AP)}`, CURVE],
        [`a no-skill model scores ${f2(PREV)} (the base rate)`, SLATE],
        [`at recall ${pct(AT_R.recall)} precision is ${pct(AT_R.prec)}`, INK],
      ]} />
    </group>
  );
}
export function MetricsPrMovie() {
  const [m, setM] = useState<'orig' | 'scaled'>('orig');
  return (
    <Movie3D key={m} duration={4.8} once onEnd={nextOnEnd(m, startFirst<typeof m>(['orig', 'scaled'], 'orig'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'orig' ? 'Precision against recall, one point per threshold' : 'More negatives: ROC does not notice, precision collapses')}
      controls={<Pills label="Class balance" opts={['orig', 'scaled'] as const} value={m} set={setM} name={(v) => (v === 'orig' ? 'as it is (20% positive)' : `${NEG_SCALE}× more negatives`)} />}>
      <PrScene scaled={m === 'scaled'} />
    </Movie3D>
  );
}

/* ---------- calibration ---------- */
const CB: Box = { x0: -4.3, y0: -2.0, w: 3.0, h: 3.0, xr: [0, 1], yr: [0, 1] };
function CalibScene() {
  const t = useSceneTime(), shown = Math.floor(seg(t, 0.3, 3.3) * (BINS.length + 0.99));
  return (
    <group>
      <Frame b={CB} title="reliability diagram" xl="average predicted chance in the bin" yl="share that really sold"><Ticks b={CB} /></Frame>
      <Line points={[at(CB, 0, 0, 0.02), at(CB, 1, 1, 0.02)]} color="#94a3b8" lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      {BINS.slice(0, shown).map((b, bi) => b.n > 0 && (
        <group key={b.b}>
          <Line points={[at(CB, b.meanP, b.meanP, 0.04), at(CB, b.meanP, b.frac, 0.04)]} color={AMB} lineWidth={2} />
          <mesh position={at(CB, b.meanP, b.frac, 0.06)}><sphereGeometry args={[0.05 + 0.02 * Math.sqrt(b.n), 14, 12]} /><meshStandardMaterial color={CURVE} /></mesh>
          <Label position={[at(CB, b.meanP, 0, 0)[0], at(CB, 0, b.frac)[1] + (bi % 2 ? -0.3 : 0.3), 0.1]} size={0.085} color={INK}>{`${b.pos} of ${b.n}`}</Label>
        </group>
      ))}
      <Readout p={[-0.8, 2.1, 0]} size={0.108} lines={[
        ['bins of width 0.2; dot size = how many', INK],
        ['on the diagonal: "30%" means 30% really happen', SLATE],
        [`bin 0.4–0.6: said ${pct(BINS[2].meanP)}, really ${pct(BINS[2].frac)}`, '#b45309'],
        ...(shown >= BINS.length ? [
          [`expected calibration error ${f3(ECE)}`, INK],
          [`Brier score = mean (p − y)² = ${f3(BRIER)}`, CURVE],
          [`   (always saying ${pct(PREV)}: ${f3(BRIER_BASE)})`, SLATE],
          [`log loss = mean of −log p(truth) = ${f3(LOGLOSS)}`, CURVE],
          [`   (always saying ${pct(PREV)}: ${f3(LOGLOSS_BASE)})`, SLATE],
          [`worst call: said ${f2(WORST_LL.p)}, it sold → loss ${f2(WORST_LL.ll)}`, BAD],
        ] as [string, string][] : []),
      ]} />
    </group>
  );
}
export const MetricsCalibMovie = () => <Movie3D duration={4.6} once camera={[0, 0, 10.6]} caption={() => 'Do the probabilities mean what they say?'}><CalibScene /></Movie3D>;

/* ---------- three classes ---------- */
type Avg = 'macro' | 'micro' | 'weighted';
function MultiScene({ avg }: { avg: Avg }) {
  const t = useSceneTime(), show = seg(t, 0.2, 1.0), x0 = -3.3, y0 = 0.9;
  const a = M3[avg];
  const how = avg === 'macro' ? 'plain mean of the three classes' : avg === 'micro' ? 'pool every TP, FP, FN first' : 'mean weighted by class size';
  return (
    <group>
      <Label position={[x0 + 1.15, 2.05, 0]} size={0.11} color={SLATE}>predicted</Label>
      {CLASSES.map((c, j) => <Label key={c} position={[x0 + j * 1.15, 1.65, 0]} size={0.105} color={INK}>{c}</Label>)}
      {CLASSES.map((c, i) => <Label key={c} position={[x0 - 0.65, y0 - i * 0.85, 0]} size={0.105} color={INK} anchorX="right">{c}</Label>)}
      <Label position={[-4.85, y0 + 0.9, 0]} size={0.1} color={SLATE} anchorX="left">actual</Label>
      {CM3.map((row, i) => row.map((v, j) => (
        <group key={`${i}${j}`} position={[x0 + j * 1.15, y0 - i * 0.85, 0]}>
          <mesh><boxGeometry args={[1.05, 0.75, 0.05]} /><meshStandardMaterial color={i === j ? '#dcfce7' : v ? '#fee2e2' : '#f8fafc'} /><Edges color={i === j ? GOOD : '#fca5a5'} /></mesh>
          <Label position={[0, 0, 0.05]} size={0.26} color={INK}>{String(v)}</Label>
        </group>
      )))}
      <Readout p={[0.5, 2.1, 0]} size={0.105} lines={[
        ['one-vs-rest precision / recall / F1 per class', SLATE],
        ...M3.per.map((c) => [`${c.name} (${c.support}): ${f2(c.precision)} / ${f2(c.recall)} / ${f2(c.f1)}`, INK] as [string, string]),
        [`${avg}: ${how}`, '#b45309'],
        [`P ${f3(a.precision)}   R ${f3(a.recall)}   F1 ${f3(a.f1)}`, CURVE],
        ...(avg === 'micro' ? [[`equals accuracy: ${M3.acc.toFixed(3)} = ${CM3.reduce((s, r, i) => s + r[i], 0)}/${M3.n}`, SLATE]] as [string, string][] : []),
        ...(avg === 'macro' ? [['rare "feature" class counts as much as billing', SLATE]] as [string, string][] : []),
      ]} />
      {show > 0 && <Label position={[x0 + 1.15, -1.7, 0]} size={0.1} color={SLATE}>{`${M3.n} tickets · accuracy ${pct(M3.acc)}`}</Label>}
    </group>
  );
}
export function MetricsMultiMovie() {
  const [a, setA] = useState<Avg>('macro');
  return (
    <Movie3D key={a} duration={1.4} once onEnd={nextOnEnd(a, startFirst<typeof a>(['macro', 'micro', 'weighted'], 'macro'), setA)} camera={[0, 0, 10.6]} caption={() => 'Three classes: a 3 × 3 matrix and three ways to average'}
      controls={<Pills label="Average" opts={['macro', 'micro', 'weighted'] as const} value={a} set={setA} />}>
      <MultiScene avg={a} />
    </Movie3D>
  );
}

/* ---------- regression metrics and one outlier ---------- */
const GB: Box = { x0: -4.5, y0: -1.9, w: 3.4, h: 3.5, xr: [40, 185], yr: [20, 125] };
function RegScene({ out }: { out: boolean }) {
  const t = useSceneTime(), mv = out ? ease(seg(t, 0.3, 1.3)) : 0, rows = REG_ROWS_OUT, base = REG_ROWS, m = out ? REG_OUT : REG_CLEAN;
  const line = [at(GB, 45, lpredict(45, LFINAL.w, LFINAL.b), 0.03), at(GB, 180, lpredict(180, LFINAL.w, LFINAL.b), 0.03)];
  const row = (label: string, v: string, r: number | null, c: string): [string, string] => [`${label} ${v}${r !== null && out ? `   (×${f1(r)})` : ''}`, c];
  return (
    <group>
      <Frame b={GB} title="held-out houses" xl="size (m²)" yl="price (lakh)" />
      <Line points={line} color={CURVE} lineWidth={3} />
      {base.map((r, i) => {
        const y = i === OUTLIER_IDX ? lerp(r.y, rows[i].y, mv) : r.y, bad = i === OUTLIER_IDX && out;
        return (
          <group key={r.id}>
            <Line points={[at(GB, r.size, y, 0.04), at(GB, r.size, r.f, 0.04)]} color={bad ? BAD : AMB} lineWidth={bad ? 2.5 : 1.6} />
            <mesh position={at(GB, r.size, y, 0.06)}><sphereGeometry args={[bad ? 0.1 : 0.07, 14, 12]} /><meshStandardMaterial color={bad ? BAD : POSC} /></mesh>
          </group>
        );
      })}
      {out && mv > 0.9 && <Label position={[at(GB, base[OUTLIER_IDX].size, 120, 0)[0] + 0.1, at(GB, 0, 118)[1], 0.1]} size={0.095} color={BAD} anchorX="left">{`one price typed ${OUTLIER_SHIFT} lakh too high`}</Label>}
      <Readout p={[-0.6, 2.0, 0]} size={0.112} gap={0.3} lines={[
        [`${base.length} houses; line = the fitted price`, SLATE],
        row('MAE ', `${f2(m.mae)} lakh`, REG_RATIO.mae, INK),
        row('MSE ', f1(m.mse), REG_RATIO.mse, INK),
        row('RMSE', `${f2(m.rmse)} lakh`, REG_RATIO.rmse, INK),
        row('R²  ', f3(m.r2), null, CURVE),
        row('MAPE', pct(m.mape), REG_RATIO.mape, INK),
        ...(out ? [[`R² falls ${f3(REG_CLEAN.r2)} → ${f3(m.r2)}`, BAD], ['squared metrics react most', '#b45309']] as [string, string][] : [['clean data: errors are small and even', GOOD]] as [string, string][]),
      ]} />
    </group>
  );
}
export function MetricsRegMovie() {
  const [out, setOut] = useState(false);
  return (
    <Movie3D key={String(out)} duration={1.8} once onEnd={nextOnEnd(out, [false, true], setOut)} camera={[0, 0, 10.6]} caption={() => (out ? 'One bad value: MSE and RMSE jump most, MAE and MAPE less' : 'Each metric summarises the same eight misses differently')}
      controls={<Pills label="Data" opts={['clean', 'outlier'] as const} value={out ? 'outlier' : 'clean'} set={(v) => setOut(v === 'outlier')} name={(v) => (v === 'clean' ? 'clean data' : 'add one wrong price')} />}>
      <RegScene out={out} />
    </Movie3D>
  );
}

/* ---------- cross-validation spread ---------- */
function CvScene({ kind }: { kind: 'house' | 'f1' }) {
  const t = useSceneTime(), d = kind === 'house' ? CV_HOUSE : CV_F1, k = d.scores.length, grow = ease(seg(t, 0.3, 1.8));
  const max = kind === 'house' ? 14 : 1, sc = 3.0 / max, y0 = -1.8, x = (i: number) => -3.9 + i * 0.8;
  const mY = y0 + d.mean * sc * grow;
  return (
    <group>
      <Label position={[-4.3, 2.3, 0]} size={0.12} color="#334155" anchorX="left">{kind === 'house' ? 'house price error (RMSE, lakh) on each held-out fold' : 'F1 on each held-out fold'}</Label>
      <Line points={[[-4.3, y0, 0], [-4.3 + k * 0.8 + 0.5, y0, 0]]} color="#64748b" lineWidth={1.4} />
      <mesh position={[-3.9 + ((k - 1) * 0.8) / 2, mY, -0.02]}><planeGeometry args={[k * 0.8 + 0.3, 2 * d.sd * sc * grow]} /><meshBasicMaterial color="#ddd6fe" transparent opacity={0.55} /></mesh>
      {d.scores.map((s, i) => <Bar3 key={i} x={x(i)} y0={y0} h={s * sc * grow} w={0.5} color={kind === 'f1' && s === 0 ? BAD : NEGC} top={f2(s)} bottom={`f${i + 1}`} sub={kind === 'f1' ? `${CV_F1.sizes[i].pos} pos.` : undefined} />)}
      <Line points={[[-4.3, mY, 0.1], [-4.3 + k * 0.8 + 0.5, mY, 0.1]]} color={CURVE} lineWidth={2.5} dashed dashSize={0.1} gapSize={0.06} />
      <Readout p={[1.2, 1.8, 0]} size={0.115} lines={kind === 'house' ? [
        [`${CV_HOUSE.k}-fold cross-validation, 24 houses`, SLATE],
        [`mean ${f2(CV_HOUSE.mean)} ± ${f2(CV_HOUSE.sd)} lakh (sd)`, CURVE],
        [`best fold ${f2(CV_HOUSE.min)}, worst ${f2(CV_HOUSE.max)}`, INK],
        [`worst is ${f1(CV_HOUSE.max / CV_HOUSE.min)}× the best`, '#b45309'],
        ['one split would have told a different story', SLATE],
      ] : [
        [`stratified ${CV_F1.k}-fold, cut ${T0}`, SLATE],
        [`mean F1 ${f2(CV_F1.mean)} ± ${f2(CV_F1.sd)} (sd)`, CURVE],
        [`range ${f2(CV_F1.min)} to ${f2(CV_F1.max)}`, INK],
        [`only 2–3 positives per fold of ${CV_F1.sizes[0].n}`, '#b45309'],
        ['tiny folds: one example moves F1 a lot', SLATE],
      ]} />
    </group>
  );
}
export function MetricsCvMovie() {
  const [kind, setKind] = useState<'house' | 'f1'>('house');
  return (
    <Movie3D key={kind} duration={2.4} once onEnd={nextOnEnd(kind, startFirst<typeof kind>(['house', 'f1'], 'house'), setKind)} camera={[0, 0, 10.6]} caption={() => 'Train and test k times; report the mean and the spread'}
      controls={<Pills label="Task" opts={['house', 'f1'] as const} value={kind} set={setKind} name={(v) => (v === 'house' ? 'house price error (6 folds)' : 'classifier F1 (5 folds)')} />}>
      <CvScene kind={kind} />
    </Movie3D>
  );
}

/* ---------- pick the threshold from the costs ---------- */
function CostScene({ ratio }: { ratio: 1 | 10 }) {
  const t = useSceneTime(), best = ratio === 1 ? MISS_COSTS.cheapMiss : MISS_COSTS.dearMiss, c = conf(best.t);
  return (
    <Matrix th={best.t} fly={(r) => seg(t, 0.1 + (N - 1 - r) * 0.008, 0.6 + (N - 1 - r) * 0.008)} title={`best cut when a miss costs ${ratio}× a false alarm`}
      readout={[[`cut ${f2(best.t)}`, INK], [`cost = ${c.fp} × 1 + ${c.fn} × ${ratio} = ${best.cost}`, '#b45309'], [`precision ${pct(c.precision)} · recall ${pct(c.recall)}`, INK], [ratio === 10 ? 'misses are dear: accept many alarms' : 'balanced costs: stop near the F1 peak', SLATE]]} />
  );
}
export function MetricsCostMovie() {
  const [r, setR] = useState<1 | 10>(1);
  return (
    <Movie3D key={r} duration={1.6} once onEnd={nextOnEnd(r, startFirst<typeof r>([1, 10], 1), setR)} camera={[0, 0, 10.6]} caption={() => 'The right threshold comes from the cost of each mistake'}
      controls={<Pills label="Cost of a miss" opts={[1, 10] as const} value={r} set={setR} name={(v) => (v === 1 ? 'a miss costs the same as an alarm' : 'a miss costs 10× an alarm')} />}>
      <CostScene ratio={r} />
    </Movie3D>
  );
}
