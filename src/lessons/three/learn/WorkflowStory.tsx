/**
 * The ML workflow as ONE running project (workflowStoryData.ts): will this flat sell within 30 days?
 * Every movie keeps the same stage strip on top, so each step visibly continues the previous one.
 */
import { Edges, Line } from '@react-three/drei';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, Frame, type Box } from './ml1Plot';
import {
  COST_FN, COST_FP, CV, EDA, ERR, FRAME, HIST, LEAK, MODEL_NAME, MODELS, MONITOR, N, PREP, PSI_ALERT, SPLIT, THR,
  TRAIN, VAL, TEST, TRAIN_END, VAL_END, CHOSEN, type Flat,
} from './workflowStoryData';

const INK = '#0f172a', SLATE = '#64748b', BLUE = '#2563eb', AMBER = '#d97706', GREEN = '#16a34a', RED = '#dc2626', ORANGE = '#ea580c', VIOLET = '#7c3aed';
const STAGES = ['Question', 'Data', 'Split', 'Prepare', 'Model', 'Evaluate', 'Deploy', 'Monitor'];
const f2 = (v: number) => v.toFixed(2);

/** stage strip shown on every scene: the project never leaves the pipeline */
function Strip({ cur }: { cur: number[] }) {
  return (
    <group position={[0, 2.62, 0]}>
      {STAGES.map((s, i) => {
        const on = cur.includes(i);
        return (
          <group key={s} position={[-4.2 + i * 1.2, 0, 0]}>
            <mesh><boxGeometry args={[1.08, 0.3, 0.05]} /><meshStandardMaterial color={on ? '#fde68a' : '#f1f5f9'} /><Edges color={on ? AMBER : '#cbd5e1'} /></mesh>
            <Label position={[0, 0, 0.05]} size={0.1} color={on ? INK : SLATE}>{s}</Label>
          </group>
        );
      })}
    </group>
  );
}

type Item = { label: string; v: number; color: string; note?: string };
/** animated vertical bars inside a Box; values are drawn above, names below */
function Bars({ b, items, ymax, u, names = true, ymin = 0 }: { b: Box; items: Item[]; ymax: number; u: number; names?: boolean; ymin?: number }) {
  const slot = b.w / items.length, bw = slot * 0.58;
  return (
    <group>
      {items.map((it, i) => {
        const k = ease(seg(u, i * 0.1, i * 0.1 + 0.5)), h = Math.max(0.012, ((it.v - ymin) / (ymax - ymin)) * b.h * k), cx = b.x0 + slot * (i + 0.5);
        return (
          <group key={i}>
            <mesh position={[cx, b.y0 + h / 2, 0.03]}><boxGeometry args={[bw, h, 0.1]} /><meshStandardMaterial color={it.color} /></mesh>
            {k > 0.6 && <Label position={[cx, b.y0 + h + 0.15, 0.05]} size={0.11} color={INK}>{it.note ?? f2(it.v)}</Label>}
            {names && <Label position={[cx, b.y0 - 0.2, 0.05]} size={0.095} color={SLATE} maxWidth={slot}>{it.label}</Label>}
          </group>
        );
      })}
    </group>
  );
}

function Cell({ p, text, w = 1.0, h = 0.3, color = '#f8fafc', ink = INK, size = 0.1 }: { p: Vec3; text: string; w?: number; h?: number; color?: string; ink?: string; size?: number }) {
  return (
    <group position={p}>
      <mesh><boxGeometry args={[w, h, 0.05]} /><meshStandardMaterial color={color} /><Edges color="#94a3b8" /></mesh>
      <Label position={[0, 0, 0.05]} size={size} color={ink}>{text}</Label>
    </group>
  );
}

function Hist({ b, counts, color, title, xl, show }: { b: Box; counts: number[]; color: string; title: string; xl: string; show: number }) {
  const top = Math.max(...counts), w = b.w / counts.length;
  return (
    <group>
      <Frame b={b} title={title} xl={xl} />
      {counts.map((c, i) => { const h = (c / top) * b.h * 0.92 * show; return <mesh key={i} position={[b.x0 + w * (i + 0.5), b.y0 + h / 2, 0.02]}><boxGeometry args={[w * 0.88, Math.max(0.005, h), 0.06]} /><meshStandardMaterial color={color} /></mesh>; })}
      <Label position={[b.x0 + b.w - 0.05, b.y0 + b.h - 0.12, 0.05]} size={0.09} color={SLATE} anchorX="right">{`tallest bar: ${top}`}</Label>
    </group>
  );
}

/* ================= 0. the whole path ================= */
function PathScene() {
  const t = useSceneTime(), loopBack = seg(t, 4.2, 5.2);
  const xs = STAGES.map((_, i) => -4.2 + i * 1.2);
  const sub = ['will it sell?', '200 listings', 'by month', 'fit on train', 'learn', 'test once', 'in use', 'drift check'];
  return (
    <group>
      {STAGES.map((s, i) => {
        const k = ease(seg(t, 0.3 + i * 0.45, 0.8 + i * 0.45));
        return (
          <group key={s} position={[xs[i], 0.7, 0]} scale={0.4 + 0.6 * k}>
            {k > 0.02 && <>
              <mesh><boxGeometry args={[1.05, 0.9, 0.08]} /><meshStandardMaterial color={i === 7 ? '#fecaca' : '#e0f2fe'} /><Edges color="#475569" /></mesh>
              <Label position={[0, 0.14, 0.06]} size={0.13} color={INK}>{s}</Label>
              <Label position={[0, -0.18, 0.06]} size={0.09} color={SLATE}>{sub[i]}</Label>
            </>}
          </group>
        );
      })}
      {STAGES.slice(1).map((_, i) => ease(seg(t, 0.7 + i * 0.45, 1.1 + i * 0.45)) > 0.5 && <Arrow key={i} from={[xs[i] + 0.55, 0.7, 0]} to={[xs[i + 1] - 0.55, 0.7, 0]} color={INK} width={1.6} head={0.07} />)}
      {loopBack > 0 && <Line points={([[xs[7], 0.2, 0], [xs[7], -0.7, 0], [xs[0], -0.7, 0], [xs[0], 0.2, 0]] as Vec3[]).slice(0, 2 + Math.ceil(loopBack * 2))} color={RED} lineWidth={2.2} />}
      {loopBack > 0.9 && <Label position={[0, -1.0, 0]} size={0.12} color={RED}>new data arrives, the world changes: go around again</Label>}
      {t > 3.7 && <Label position={[0, -1.7, 0]} size={0.13} color={INK}>one project all the way through: will this flat sell within 30 days?</Label>}
    </group>
  );
}
export const WfPathMovie = () => <Movie3D duration={6.2} once camera={[0, 0, 10.6]} caption={() => 'From a question to a model in use, and back around'}><PathScene /></Movie3D>;

/* ================= 1. the project data ================= */
const SAMPLE: Flat[] = (() => { const rows = HIST.slice(0, 7), miss = HIST.find((f) => f.metro === null && !rows.includes(f)); return miss ? [...rows, miss] : HIST.slice(0, 8); })();
function TableScene() {
  const t = useSceneTime(), show = seg(t, 0.2, 1.8), flag = seg(t, 2.2, 3.0);
  const cols = ['month', 'size m²', 'age', 'metro km', 'asking ratio', 'photos', 'sold ≤30d', 'closing disc. %'];
  return (
    <group>
      <Strip cur={[1]} />
      {cols.map((c, j) => <Label key={c} position={[-3.9 + j * 1.12, 1.95, 0]} size={0.1} color="#475569">{c}</Label>)}
      {SAMPLE.map((f, i) => i / SAMPLE.length <= show && [String(f.month), String(f.size), String(f.age), f.metro === null ? '?' : String(f.metro), f2(f.ask), String(f.photos), f.sold ? 'yes' : 'no', f.sold ? String(f.closing) : '0'].map((v, j) => (
        <Cell key={`${i}-${j}`} p={[-3.9 + j * 1.12, 1.55 - i * 0.36, 0]} w={1.06} text={v} color={j === 3 && f.metro === null ? '#fecaca' : j === 7 && flag > 0 ? '#fde68a' : j === 6 ? '#e0f2fe' : '#f8fafc'} />
      )))}
      <Label position={[-4.3, -1.65, 0]} size={0.12} color={INK} anchorX="left">{`${N} listings over 12 months (${N - EDA.twins} distinct flats, ${EDA.twins} listed twice), ${Math.round(FRAME.rate * 100)}% sold within 30 days`}</Label>
      <Label position={[-4.3, -1.95, 0]} size={0.12} color={RED} anchorX="left">{`red: metro distance is missing in ${EDA.missing.metro} of ${N} listings`}</Label>
      {flag > 0.5 && <Label position={[-4.3, -2.25, 0]} size={0.12} color={AMBER} anchorX="left">amber: closing discount is only filled in after a sale. Suspicious.</Label>}
    </group>
  );
}
export const WfTableMovie = () => <Movie3D duration={3.8} once camera={[0, 0, 10.6]} caption={() => 'The running project: one row per listing'}><TableScene /></Movie3D>;

/* ================= 2. frame the problem ================= */
function FrameScene() {
  const t = useSceneTime(), u = seg(t, 0.3, 2.2), m = seg(t, 0.2, 1.2);
  const B: Box = { x0: 1.3, y0: -1.6, w: 3.2, h: 2.6, xr: [0, 1], yr: [0, 1] };
  const grid: [string, string, string, number, number][] = [
    ['correct', '₹0', '#bbf7d0', 0, 0], [`said "will sell", it did not`, `₹${COST_FP}k`, '#fecaca', 1, 0], [`said "will not", it sold`, `₹${COST_FN}k`, '#fed7aa', 0, 1], ['correct', '₹0', '#bbf7d0', 1, 1],
  ];
  return (
    <group>
      <Strip cur={[0]} />
      <Label position={[-2.4, 2.0, 0]} size={0.12} color={INK}>target: sold within 30 days (yes / no)</Label>
      <Label position={[-3.35, 1.55, 0]} size={0.09} color={SLATE}>we say: sells</Label>
      <Label position={[-1.35, 1.55, 0]} size={0.09} color={SLATE}>we say: does not</Label>
      <Label position={[-4.35, 0.9, 0]} size={0.09} color={SLATE} anchorX="right">it sold</Label>
      <Label position={[-4.35, -0.1, 0]} size={0.09} color={SLATE} anchorX="right">it did not</Label>
      {grid.map(([l, c, col, x, y], i) => (m > 0.2 + i * 0.15) && (
        <group key={i} position={[-3.35 + x * 2.0, 0.9 - y * 1.0 - (i === 0 ? 0 : 0), 0]}>
          <mesh><boxGeometry args={[1.9, 0.9, 0.06]} /><meshStandardMaterial color={col} /><Edges color="#64748b" /></mesh>
          <Label position={[0, 0.17, 0.05]} size={0.12} color={INK}>{c}</Label>
          <Label position={[0, -0.17, 0.05]} size={0.085} color="#334155" maxWidth={1.7}>{l}</Label>
        </group>
      ))}
      <Label position={[-2.4, -1.25, 0]} size={0.115} color={INK}>{`metric = average cost per flat (₹ thousand) + AUC`}</Label>
      <Label position={[-2.4, -1.6, 0]} size={0.1} color={SLATE}>{`accuracy alone hides this: always saying "yes" is right ${Math.round(FRAME.rate * 100)}% of the time`}</Label>
      <Frame b={B} title="baselines on validation: cost per flat" />
      <Bars b={B} u={u} ymax={Math.max(FRAME.neverCost, FRAME.alwaysCost) * 1.15} items={[{ label: 'always "will not sell"', v: FRAME.neverCost, color: SLATE }, { label: 'always "will sell"', v: FRAME.alwaysCost, color: SLATE }]} />
      <Label position={[2.9, 1.15, 0]} size={0.1} color={SLATE}>any model must beat the cheaper bar</Label>
    </group>
  );
}
export const WfFrameMovie = () => <Movie3D duration={3.2} once camera={[0, 0, 10.6]} caption={() => 'Frame it: target, cost of mistakes, baseline'}><FrameScene /></Movie3D>;

/* ================= 3. leakage trap ================= */
function LeakScene() {
  const t = useSceneTime(), u = seg(t, 1.6, 3.4), ev = seg(t, 0.2, 1.4);
  const events = ['listed', 'photos, viewings', 'offers', 'sale agreed', 'closing discount'];
  const B: Box = { x0: -3.4, y0: -2.05, w: 3.0, h: 2.3, xr: [0, 1], yr: [0, 1] };
  return (
    <group>
      <Strip cur={[1]} />
      <Line points={[[-4.3, 1.6, 0], [4.3, 1.6, 0]]} color="#94a3b8" lineWidth={1.6} />
      {events.map((e, i) => ev > i / events.length && (
        <group key={e} position={[-3.6 + i * 1.8, 1.6, 0]}>
          <mesh><sphereGeometry args={[0.09, 12, 12]} /><meshStandardMaterial color={i === 4 ? RED : BLUE} /></mesh>
          <Label position={[0, 0.3, 0]} size={0.1} color={i === 4 ? RED : INK}>{e}</Label>
        </group>
      ))}
      <Line points={[[-3.6, 0.95, 0], [-3.6, 1.6, 0]]} color={GREEN} lineWidth={2} />
      <Label position={[-3.6, 0.78, 0]} size={0.1} color={GREEN}>we predict here</Label>
      {ev > 0.9 && <Label position={[2.0, 1.15, 0]} size={0.1} color={RED}>{`only exists after a sale: ${LEAK.soldWithDiscount} sold listings have it, ${LEAK.unsoldWithDiscount} unsold`}</Label>}
      <Frame b={B} title="validation score" />
      <Bars b={B} u={u} ymax={1} ymin={0.4} items={[{ label: 'with the column', v: LEAK.withAuc, color: RED, note: `AUC ${f2(LEAK.withAuc)}` }, { label: 'without it', v: LEAK.withoutAuc, color: GREEN, note: `AUC ${f2(LEAK.withoutAuc)}` }]} />
      <Label position={[1.6, 0.0, 0]} size={0.12} color={INK} anchorX="left">{`accuracy: ${Math.round(LEAK.withAcc * 100)}% with it`}</Label>
      <Label position={[1.6, -0.35, 0]} size={0.12} color={INK} anchorX="left">{`accuracy: ${Math.round(LEAK.withoutAcc * 100)}% without it`}</Label>
      <Label position={[1.6, -0.9, 0]} size={0.11} color={RED} anchorX="left">too good to be true is a warning, not a result</Label>
      <Label position={[1.6, -1.25, 0]} size={0.11} color={INK} anchorX="left">the column is deleted from the data</Label>
    </group>
  );
}
export const WfLeakMovie = () => <Movie3D duration={4.2} once camera={[0, 0, 10.6]} caption={() => 'A column from the future gives a perfect score'}><LeakScene /></Movie3D>;

/* ================= 4. a first look ================= */
function EdaScene() {
  const t = useSceneTime(), s = ease(seg(t, 0.3, 1.8)), r = seg(t, 1.0, 2.4);
  const A: Box = { x0: -4.4, y0: -1.3, w: 2.7, h: 2.5, xr: [0, 1], yr: [0, 1] }, P: Box = { ...A, x0: -1.4 }, T: Box = { ...A, x0: 1.6 };
  return (
    <group>
      <Strip cur={[1]} />
      <Hist b={A} counts={EDA.askHist} color={BLUE} title="asking ratio (price / fair price)" xl="0.7  to  1.4" show={s} />
      <Hist b={P} counts={EDA.photoHist} color={VIOLET} title="photos per listing" xl="0  to  40" show={s} />
      <Frame b={T} title="sold within 30 days, by tier" />
      <Bars b={T} u={r} ymax={1} names={false} items={EDA.tierRate.map((v, i) => ({ label: `tier ${i + 1}`, v, color: [GREEN, BLUE, ORANGE][i], note: `${Math.round(v * 100)}%` }))} />
      {[1, 2, 3].map((k, i) => <Label key={k} position={[T.x0 + (T.w / 3) * (i + 0.5), T.y0 - 0.2, 0]} size={0.095} color={SLATE}>{`tier ${k} (${EDA.tierCounts[i]})`}</Label>)}
      <Label position={[-4.3, -1.95, 0]} size={0.115} color={INK} anchorX="left">{`photos: median ${EDA.photoMedian}, but one listing has ${EDA.photoMax}: a long right tail, so we will use log(photos)`}</Label>
      <Label position={[-4.3, -2.3, 0]} size={0.115} color={RED} anchorX="left">{`metro distance missing in ${EDA.missing.metro} of ${N} (${Math.round((EDA.missing.metro / N) * 100)}%): fill with the training median and add a "was missing" flag`}</Label>
    </group>
  );
}
export const WfEdaMovie = () => <Movie3D duration={3.4} once camera={[0, 0, 10.6]} caption={() => 'Look before modelling: shapes, tails, gaps'}><EdaScene /></Movie3D>;

/* ================= 5. split strategies ================= */
function SplitScene() {
  const t = useSceneTime(), u = seg(t, 1.2, 3.0), tl = seg(t, 0.2, 1.2);
  const B: Box = { x0: -4.0, y0: -2.05, w: 6.2, h: 2.1, xr: [0, 1], yr: [0, 1] };
  const col = (m: number) => (m <= TRAIN_END ? '#93c5fd' : m <= VAL_END ? '#fcd34d' : '#86efac');
  const keys = ['random', 'grouped', 'time'] as const;
  const items: Item[] = keys.flatMap((k) => [{ label: `${k}: estimate`, v: SPLIT[k].val, color: AMBER }, { label: `${k}: next month`, v: SPLIT[k].future, color: SLATE }]);
  return (
    <group>
      <Strip cur={[2]} />
      {Array.from({ length: 12 }, (_, m) => tl > m / 12 && (
        <group key={m} position={[-4.0 + m * 0.74, 1.75, 0]}>
          <mesh><boxGeometry args={[0.68, 0.34, 0.05]} /><meshStandardMaterial color={col(m)} /><Edges color="#64748b" /></mesh>
          <Label position={[0, 0, 0.05]} size={0.09} color={INK}>{`m${m}`}</Label>
        </group>
      ))}
      <Label position={[-4.0, 1.3, 0]} size={0.1} color={BLUE} anchorX="left">{`train: months 0-${TRAIN_END} (${TRAIN.length})`}</Label>
      <Label position={[-1.0, 1.3, 0]} size={0.1} color={AMBER} anchorX="left">{`validation 7-${VAL_END} (${VAL.length})`}</Label>
      <Label position={[1.9, 1.3, 0]} size={0.1} color={GREEN} anchorX="left">{`test 10-11 (${TEST.length})`}</Label>
      <Frame b={B} title="AUC: what each split promised vs what the next real month gave" />
      <Bars b={B} u={u} ymax={1} ymin={0.4} items={items} names={false} />
      {keys.map((k, i) => <Label key={k} position={[B.x0 + (B.w / 3) * (i + 0.5), B.y0 - 0.2, 0]} size={0.1} color={INK}>{k}</Label>)}
      <Label position={[2.5, 0.2, 0]} size={0.1} color={AMBER} anchorX="left">amber: validation estimate</Label>
      <Label position={[2.5, -0.1, 0]} size={0.1} color={SLATE} anchorX="left">grey: month 12, the real future</Label>
      <Label position={[2.5, -0.6, 0]} size={0.1} color={INK} anchorX="left" maxWidth={2.2}>{`duplicate flats shared by train and validation: random ${SPLIT.random.twinsAcross}, grouped ${SPLIT.grouped.twinsAcross}, time ${SPLIT.time.twinsAcross}`}</Label>
    </group>
  );
}
export const WfSplitMovie = () => <Movie3D duration={3.8} once camera={[0, 0, 10.6]} caption={() => 'Random splits flatter the model; time splits tell the truth'}><SplitScene /></Movie3D>;

/* ================= 6. preprocessing pipeline ================= */
function PrepScene() {
  const t = useSceneTime(), a = seg(t, 0.2, 1.8), u = seg(t, 1.8, 3.4);
  const B: Box = { x0: -3.6, y0: -2.0, w: 6.0, h: 2.0, xr: [0, 1], yr: [0, 1] };
  const steps = ['fill missing metro', 'add "was missing" flag', 'log of photos', 'scale every column'];
  return (
    <group>
      <Strip cur={[3]} />
      {steps.map((s, i) => a > i / steps.length && (
        <group key={s}>
          <Cell p={[-3.3 + i * 2.2, 1.7, 0]} w={1.95} h={0.5} text={s} color="#e0f2fe" size={0.105} />
          {i < steps.length - 1 && <Arrow from={[-2.3 + i * 2.2, 1.7, 0]} to={[-1.95 + i * 2.2 + 0.0, 1.7, 0]} width={1.4} head={0.06} />}
        </group>
      ))}
      <Label position={[0, 1.15, 0]} size={0.11} color={INK}>{`all numbers come from the ${TRAIN.length} training flats only (median metro ${PREP.medianTrain} km, not ${PREP.medianAll} from all months)`}</Label>
      <Frame b={B} title="validation AUC: the right way vs the leaky way" />
      <Bars b={B} u={u} ymax={1} ymin={0.5} names={false} items={[
        { label: '', v: PREP.right, color: GREEN }, { label: '', v: PREP.wrong, color: RED },
        { label: '', v: PREP.encRight, color: GREEN }, { label: '', v: PREP.encWrong, color: RED },
      ]} />
      <Label position={[B.x0 + B.w * 0.25, B.y0 - 0.2, 0]} size={0.1} color={INK}>scaling and imputing</Label>
      <Label position={[B.x0 + B.w * 0.75, B.y0 - 0.2, 0]} size={0.1} color={INK}>seller encoding from labels</Label>
      <Label position={[2.6, -0.5, 0]} size={0.1} color={GREEN} anchorX="left">green: fit on train only</Label>
      <Label position={[2.6, -0.8, 0]} size={0.1} color={RED} anchorX="left">red: fit on all rows</Label>
      {u > 0.8 && <Label position={[2.6, -1.3, 0]} size={0.1} color={INK} anchorX="left" maxWidth={2.0}>{`scaling barely moved it (${f2(PREP.right)} vs ${f2(PREP.wrong)}); the label-based encoding inflated it by ${f2(PREP.encWrong - PREP.encRight)}`}</Label>}
    </group>
  );
}
export const WfPrepMovie = () => <Movie3D duration={4.0} once camera={[0, 0, 10.6]} caption={() => 'Fit every step on the training rows only'}><PrepScene /></Movie3D>;

/* ================= 7. baseline and stronger model ================= */
function ModelsScene() {
  const t = useSceneTime(), u = seg(t, 0.4, 2.4);
  const B: Box = { x0: -3.4, y0: -1.9, w: 6.8, h: 3.2, xr: [0, 1], yr: [0, 1] };
  const M = MODELS;
  const items: Item[] = [
    { label: 'majority rule: train', v: 0.5, color: '#94a3b8' }, { label: 'majority rule: valid.', v: 0.5, color: '#475569' },
    { label: 'logistic: train', v: M.logistic.train, color: '#93c5fd' }, { label: 'logistic: valid.', v: M.logistic.val, color: BLUE },
    { label: 'boosted trees: train', v: M.boosted.train, color: '#fdba74' }, { label: 'boosted trees: valid.', v: M.boosted.val, color: ORANGE },
  ];
  return (
    <group>
      <Strip cur={[4]} />
      <Frame b={B} title="AUC on the training months vs the validation months" />
      <Bars b={B} u={u} ymax={1} ymin={0.4} items={items} />
      {u > 0.9 && <Label position={[0, 1.95, 0]} size={0.12} color={INK}>{`${MODEL_NAME[M.winner]} wins on validation: ${f2(M[M.winner].val)}`}</Label>}
    </group>
  );
}
export const WfModelsMovie = () => <Movie3D duration={3.4} once camera={[0, 0, 10.6]} caption={() => 'Baseline first, then a stronger model, judged on validation'}><ModelsScene /></Movie3D>;

/* ================= 8. cross-validation spread ================= */
function CvScene() {
  const t = useSceneTime(), u = seg(t, 0.3, 2.6);
  const B: Box = { x0: -3.4, y0: -1.7, w: 4.6, h: 3.4, xr: [0, 3], yr: [0.5, 1.0] };
  const groups: { name: string; x: number; v: number[]; mean: number; sd: number; color: string }[] = [
    { name: 'logistic', x: 1, v: CV.logistic, mean: CV.lgMean, sd: CV.lgSd, color: BLUE }, { name: 'boosted', x: 2, v: CV.boosted, mean: CV.boMean, sd: CV.boSd, color: ORANGE },
  ];
  return (
    <group>
      <Strip cur={[4, 5]} />
      <Frame b={B} title={`AUC in each of ${CV.k} folds`} yl="AUC" />
      {groups.map((g) => (
        <group key={g.name}>
          <mesh position={[at(B, g.x, g.mean)[0], (at(B, 0, g.mean - g.sd)[1] + at(B, 0, g.mean + g.sd)[1]) / 2, -0.01]}><planeGeometry args={[0.9, at(B, 0, g.mean + g.sd)[1] - at(B, 0, g.mean - g.sd)[1]]} /><meshBasicMaterial color={g.color} transparent opacity={0.16} /></mesh>
          <Line points={[at(B, g.x - 0.4, g.mean), at(B, g.x + 0.4, g.mean)]} color={g.color} lineWidth={2.4} />
          {g.v.map((v, i) => i / g.v.length <= u && <mesh key={i} position={at(B, g.x + (i - 2) * 0.12, v, 0.06)}><sphereGeometry args={[0.07, 14, 14]} /><meshStandardMaterial color={g.color} /></mesh>)}
          <Label position={[at(B, g.x, 0.5)[0], B.y0 - 0.22, 0]} size={0.11} color={INK}>{g.name}</Label>
        </group>
      ))}
      <group position={[1.8, 0.6, 0]}>
        <Label position={[0, 0.5, 0]} size={0.12} color={BLUE} anchorX="left">{`logistic: ${f2(CV.lgMean)} ± ${f2(CV.lgSd)}`}</Label>
        <Label position={[0, 0.15, 0]} size={0.12} color={ORANGE} anchorX="left">{`boosted: ${f2(CV.boMean)} ± ${f2(CV.boSd)}`}</Label>
        <Label position={[0, -0.4, 0]} size={0.1} color={INK} anchorX="left" maxWidth={2.5}>{`best fold ${f2(Math.max(...CV.chosen))}, worst ${f2(Math.min(...CV.chosen))} for the same model`}</Label>
        <Label position={[0, -0.95, 0]} size={0.1} color={SLATE} anchorX="left" maxWidth={2.5}>one split is one draw; the spread says how much to trust a gap between models</Label>
      </group>
    </group>
  );
}
export const WfCvMovie = () => <Movie3D duration={3.4} once camera={[0, 0, 10.6]} caption={() => 'Cross-validation shows the spread, not just one number'}><CvScene /></Movie3D>;

/* ================= 9. error analysis ================= */
function ErrScene() {
  const t = useSceneTime(), u = seg(t, 0.3, 2.0);
  const sl = [ERR.slices[0], ERR.slices[1], ERR.slices[2], ERR.slices[4]];
  const mx = Math.max(...sl.flatMap((s) => [s.tp, s.fp, s.fn, s.tn]));
  return (
    <group>
      <Strip cur={[5]} />
      <Label position={[-4.3, 2.05, 0]} size={0.11} color={INK} anchorX="left">{`validation predictions by segment (${ERR.all.n} flats, threshold 0.5): each square is a count`}</Label>
      {sl.map((s, i) => {
        const x = -3.6 + i * 2.35, cells: [number, string, number, number][] = [[s.fn, ORANGE, 0, 0], [s.tp, GREEN, 1, 0], [s.tn, GREEN, 0, 1], [s.fp, RED, 1, 1]];
        const worst = s.name === ERR.worst.name;
        return (
          <group key={s.name}>
            {cells.map(([n, c, cx, cy], k) => {
              const side = 0.18 + 0.7 * Math.sqrt(n / mx) * ease(u);
              return (
                <group key={k} position={[x + cx * 0.95, 1.1 - cy * 0.95, 0]}>
                  <mesh position={[0, 0, -0.02]}><planeGeometry args={[0.9, 0.9]} /><meshBasicMaterial color="#f1f5f9" /></mesh>
                  <mesh><boxGeometry args={[side, side, 0.06]} /><meshStandardMaterial color={c} /></mesh>
                  <Label position={[0, 0, 0.08]} size={0.13} color="#ffffff">{String(n)}</Label>
                </group>
              );
            })}
            <Label position={[x + 0.47, 1.8, 0]} size={0.085} color={SLATE}>no / yes (we say)</Label>
            <Label position={[x + 0.47, -0.65, 0]} size={0.115} color={worst ? RED : INK}>{s.name}</Label>
            <Label position={[x + 0.47, -0.92, 0]} size={0.095} color={worst ? RED : SLATE}>{`cost ₹${f2(s.cost)}k per flat`}</Label>
            <Label position={[x + 0.47, -1.17, 0]} size={0.095} color={SLATE}>{`accuracy ${Math.round(s.acc * 100)}%, n = ${s.n}`}</Label>
          </group>
        );
      })}
      <Label position={[-4.3, -1.8, 0]} size={0.1} color={INK} anchorX="left">top row: it sold (left miss, right hit) · bottom row: it did not sell (left hit, right false alarm)</Label>
      <Label position={[-4.3, -2.15, 0]} size={0.115} color={RED} anchorX="left">{`overall cost ₹${f2(ERR.all.cost)}k per flat, but ${ERR.worst.name} costs ₹${f2(ERR.worst.cost)}k and listings with no metro distance cost ₹${f2(ERR.slices[4].cost)}k`}</Label>
    </group>
  );
}
export const WfErrMovie = () => <Movie3D duration={3.2} once camera={[0, 0, 10.6]} caption={() => 'Where does it fail? Look at segments, not just the average'}><ErrScene /></Movie3D>;

/* ================= 10. threshold and the test set ================= */
function ThrScene() {
  const t = useSceneTime(), u = seg(t, 0.3, 2.2), v = seg(t, 2.4, 3.8);
  const C: Box = { x0: -4.5, y0: -1.7, w: 4.3, h: 3.0, xr: [0, 1], yr: [Math.min(...THR.curve.map((c) => c.cost)) - 0.1, Math.max(...THR.curve.map((c) => c.cost)) + 0.1] };
  const B: Box = { x0: 0.9, y0: -1.7, w: 3.6, h: 3.0, xr: [0, 1], yr: [0, 1] };
  const shown = THR.curve.filter((_, i) => i / THR.curve.length <= u);
  return (
    <group>
      <Strip cur={[5]} />
      <Frame b={C} title={`cost per flat vs threshold (${THR.nDev} out-of-fold flats)`} xl="we say 'will sell' when probability ≥ threshold" yl="₹k" />
      {shown.length > 1 && <Line points={shown.map((c) => at(C, c.t, c.cost, 0.04))} color={BLUE} lineWidth={2.4} />}
      <Line points={[at(C, THR.theory, C.yr[0]), at(C, THR.theory, C.yr[1])]} color={SLATE} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.08} />
      <Label position={[at(C, THR.theory, C.yr[1])[0], C.y0 + C.h - 0.05, 0]} size={0.085} color={SLATE} anchorX="left">{`  ${COST_FP} / (${COST_FP} + ${COST_FN}) = ${f2(THR.theory)}`}</Label>
      {u > 0.95 && <>
        <mesh position={at(C, THR.best.t, THR.best.cost, 0.08)}><sphereGeometry args={[0.1, 14, 14]} /><meshStandardMaterial color={RED} /></mesh>
        <Label position={[at(C, THR.best.t, THR.best.cost)[0], at(C, THR.best.t, THR.best.cost)[1] - 0.3, 0]} size={0.1} color={RED}>{`best ${f2(THR.best.t)}: ₹${f2(THR.best.cost)}k`}</Label>
      </>}
      <Frame b={B} title="test months, scored once (cost per flat)" />
      <Bars b={B} u={v} ymax={Math.max(THR.testNever.cost, THR.testAlways.cost, THR.test.cost, THR.testHalf.cost) * 1.2} items={[
        { label: 'never', v: THR.testNever.cost, color: '#94a3b8' }, { label: 'always', v: THR.testAlways.cost, color: '#94a3b8' },
        { label: `model at 0.5`, v: THR.testHalf.cost, color: '#93c5fd' }, { label: `model at ${f2(THR.best.t)}`, v: THR.test.cost, color: BLUE },
      ]} />
      {v > 0.9 && <Label position={[2.7, 1.75, 0]} size={0.1} color={INK}>{`test AUC ${f2(THR.test.auc)} on ${THR.test.n} flats`}</Label>}
    </group>
  );
}
export const WfThrMovie = () => <Movie3D duration={4.4} once camera={[0, 0, 10.6]} caption={() => 'Pick the threshold from costs, then open the test set once'}><ThrScene /></Movie3D>;

/* ================= 11. deploy and monitor ================= */
function MonitorScene() {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 2.4)), r = seg(t, 2.8, 4.0);
  const ms = MONITOR.months, tr = MONITOR.trigger;
  const P: Box = { x0: -4.5, y0: -1.5, w: 3.9, h: 2.9, xr: [0, 1], yr: [0, 1] };
  const A: Box = { x0: 0.5, y0: -1.5, w: 4.0, h: 2.9, xr: [11.5, 15.5], yr: [0.5, 1.0] };
  const pmax = Math.max(...ms.map((m) => m.psiAsk), 0.4) * 1.1, slot = P.w / (ms.length + 1);
  const py = (v: number) => P.y0 + (v / pmax) * P.h;
  return (
    <group>
      <Strip cur={[6, 7]} />
      <Frame b={P} title="drift in asking ratio (PSI) by month" />
      {[PSI_ALERT, 0.1].map((v, i) => <group key={v}><Line points={[[P.x0, py(v), 0.02], [P.x0 + P.w, py(v), 0.02]]} color={i ? AMBER : RED} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.08} /><Label position={[P.x0 + P.w, py(v) + 0.1, 0.02]} size={0.08} color={i ? AMBER : RED} anchorX="right">{i ? 'watch 0.10' : 'act 0.25'}</Label></group>)}
      {[{ name: 'calm', v: MONITOR.quiet }, ...ms.map((m) => ({ name: `m${m.month}`, v: m.psiAsk }))].map((b, i) => {
        const h = Math.max(0.01, (py(b.v) - P.y0) * u), cx = P.x0 + slot * (i + 0.5);
        return <group key={b.name}><mesh position={[cx, P.y0 + h / 2, 0.03]}><boxGeometry args={[slot * 0.6, h, 0.08]} /><meshStandardMaterial color={b.v > PSI_ALERT ? RED : b.v > 0.1 ? AMBER : GREEN} /></mesh><Label position={[cx, P.y0 - 0.2, 0]} size={0.09} color={SLATE}>{b.name}</Label>{u > 0.7 && <Label position={[cx, P.y0 + h + 0.12, 0.05]} size={0.09} color={INK}>{f2(b.v)}</Label>}</group>;
      })}
      <Frame b={A} title="AUC after launch: old model vs retrained" xl="month" />
      <Line points={[at(A, 11.5, MONITOR.testAuc), at(A, 15.5, MONITOR.testAuc)]} color={SLATE} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.08} />
      <Label position={[A.x0 + 0.05, at(A, 11.5, MONITOR.testAuc)[1] + 0.12, 0]} size={0.085} color={SLATE} anchorX="left">{`test AUC ${f2(MONITOR.testAuc)}`}</Label>
      <Line points={ms.filter((_, i) => i / ms.length <= u).map((m) => at(A, m.month, m.auc, 0.04))} color={ORANGE} lineWidth={2.4} />
      {ms.map((m) => <group key={m.month}><mesh position={at(A, m.month, m.auc, 0.06)}><sphereGeometry args={[0.07, 12, 12]} /><meshStandardMaterial color={ORANGE} /></mesh><Label position={[at(A, m.month, 0.5)[0], A.y0 - 0.2, 0]} size={0.09} color={SLATE}>{String(m.month)}</Label></group>)}
      {r > 0 && MONITOR.retrained.length > 0 && <Line points={MONITOR.retrained.filter((_, i) => i / MONITOR.retrained.length <= r).map((m) => at(A, m.month, m.auc, 0.05))} color={GREEN} lineWidth={2.6} />}
      {r > 0 && MONITOR.retrained.map((m) => <mesh key={m.month} position={at(A, m.month, m.auc, 0.07)}><sphereGeometry args={[0.08, 12, 12]} /><meshStandardMaterial color={GREEN} /></mesh>)}
      {tr && <Label position={[0, 1.95, 0]} size={0.11} color={RED}>{`month ${tr.month}: PSI ${f2(tr.psiAsk)} is above ${PSI_ALERT} → retrain on ${MONITOR.trainedOn} labelled flats`}</Label>}
      <Label position={[0, -2.25, 0]} size={0.1} color={INK}>{`orange: the launched model · green: retrained model · the share of flats that sold fell from ${Math.round(FRAME.rate * 100)}% to ${Math.round(ms[ms.length - 1].soldRate * 100)}%`}</Label>
    </group>
  );
}
export const WfMonitorMovie = () => <Movie3D duration={5.0} once camera={[0, 0, 10.6]} caption={() => 'In use: watch the inputs, retrain when they move'}><MonitorScene /></Movie3D>;

/* ================= 12. the loop ================= */
function LoopScene() {
  const t = useSceneTime(), n = STAGES.length;
  const info = ['sells ≤ 30 days?', `${N} listings`, `months ${0}-${TRAIN_END} | ${TRAIN_END + 1}-${VAL_END} | 10-11`, 'fit on train only', `${MODEL_NAME[CHOSEN]} ${f2(MODELS[CHOSEN].val)}`, `test AUC ${f2(THR.test.auc)}`, `threshold ${f2(THR.best.t)}`, MONITOR.trigger ? `PSI ${f2(MONITOR.trigger.psiAsk)} → retrain` : 'drift check'];
  const pos = (i: number): Vec3 => { const a = Math.PI / 2 - (i / n) * 2 * Math.PI; return [Math.cos(a) * 3.5, Math.sin(a) * 1.55 - 0.05, 0]; };
  const cyc = (t * 0.22) % 1, idx = cyc * n, i0 = Math.floor(idx) % n, i1 = (i0 + 1) % n, f = idx - Math.floor(idx);
  const a = pos(i0), b = pos(i1), dot: Vec3 = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0.2];
  return (
    <group>
      {STAGES.map((s, i) => {
        const p = pos(i), q = pos((i + 1) % n), d = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(d[0], d[1]), sh = 0.95 / L;
        return (
          <group key={s}>
            <group position={p}>
              <mesh><boxGeometry args={[1.75, 0.62, 0.08]} /><meshStandardMaterial color={i === i0 ? '#fde68a' : i === 7 ? '#fecaca' : '#e0f2fe'} /><Edges color="#475569" /></mesh>
              <Label position={[0, 0.12, 0.06]} size={0.12} color={INK}>{`${i + 1}. ${s}`}</Label>
              <Label position={[0, -0.12, 0.06]} size={0.082} color={SLATE} maxWidth={1.65}>{info[i]}</Label>
            </group>
            <Arrow from={[p[0] + d[0] * sh * 0.95, p[1] + d[1] * sh * 0.95, 0]} to={[q[0] - d[0] * sh * 0.95, q[1] - d[1] * sh * 0.95, 0]} color={i === n - 1 ? RED : INK} width={1.6} head={0.07} />
          </group>
        );
      })}
      <mesh position={dot}><sphereGeometry args={[0.1, 14, 14]} /><meshStandardMaterial color={RED} /></mesh>
      <Label position={[0, 0.2, 0]} size={0.13} color={INK}>one flat, one question,</Label>
      <Label position={[0, -0.12, 0]} size={0.13} color={INK}>one loop that never ends</Label>
    </group>
  );
}
export const WfLoopMovie = () => <Movie3D duration={9} loop camera={[0, 0, 10.6]} caption={() => 'The workflow is a loop, not a line'}><LoopScene /></Movie3D>;
