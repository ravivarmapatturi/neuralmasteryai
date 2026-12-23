/**
 * Boosting as ONE continuous story (boostStoryData.ts), same pattern as LogRegStory/TreeStory:
 *  0 houses → 1 split → 2 houses become points → 3 start from the mean, residual sticks → 4 a stump fitted to the residuals
 *  → 5 add it with learning rate η → 6 round after round (staircase, MSE, loss curve) → 7 predict a new house, check val/test.
 * Plus: learning-rate / rounds knob, the gradient view, AdaBoost with sample weights, bagging vs boosting.
 */
import { Edges, Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Frame, Heat, Bar3, Pills, type Box } from './ml1Plot';
import {
  ADA, ADA_T, APTS, BEST, CMP, F0, GRAD_ROWS, HUBER_DELTA, LHOUSES, LOSS_KINDS, LRS, LR_MAIN, LTEST, LTRAIN, LVAL, MAIN, NEW_SIZE, ROUNDS, ROUND_OPTS, RUNS,
  adaProb, negGrad, type LHouse, type LossKind,
} from './boostStoryData';

const INK = '#0f172a', ORG = '#ea580c', BLU = '#2563eb', RED = '#dc2626', GRN = '#16a34a', VIO = '#7c3aed';
const PMIN = Math.min(...LHOUSES.map((h) => h.price)), PMAX = Math.max(...LHOUSES.map((h) => h.price));
const B: Box = { x0: 0.3, y0: -1.7, w: 5.0, h: 3.3, xr: [40, 200], yr: [Math.floor(PMIN / 10) * 10 - 10, Math.ceil(PMAX / 10) * 10 + 10] };
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const gridP = (i: number): Vec3 => [-4.2 + (i % 8) * 1.2, 1.15 - Math.floor(i / 8) * 1.25, 0];
const partIdx = (h: LHouse) => LHOUSES.filter((x) => x.part === h.part).indexOf(h);
const splitP = (h: LHouse): Vec3 => { const k = partIdx(h); return h.part === 'train' ? [-4.5 + (k % 4) * 1.0, 1.25 - Math.floor(k / 4) * 1.0, 0] : [h.part === 'val' ? 0.6 : 2.6, 1.25 - k * 1.0, 0]; };
const asideP = (h: LHouse): Vec3 => [h.part === 'val' ? -4.6 : -3.6, 1.55 - partIdx(h) * 0.5, 0];
const plotP = (h: LHouse): Vec3 => at(B, h.size, h.price, 0.05);
const SIZES = Array.from({ length: 321 }, (_, i) => 40 + (i / 320) * 160);

function HouseCard({ p, h, dot = 0, label = true, dim = false, scale = 1 }: { p: Vec3; h: LHouse; dot?: number; label?: boolean; dim?: boolean; scale?: number }) {
  const s = (0.32 + (h.size / 190) * 0.26) * scale * (1 - dot);
  const col = h.part === 'train' ? '#334155' : h.part === 'val' ? '#b45309' : '#15803d';
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.9, 0.6, 0.5]} /><meshStandardMaterial color="#e0f2fe" transparent opacity={dim ? 0.35 : 1} /><Edges color="#0369a1" /></mesh>
          <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.7, 0.45, 4]} /><meshStandardMaterial color="#e2e8f0" transparent opacity={dim ? 0.35 : 1} /></mesh>
        </group>
      )}
      {dot > 0 && <mesh position={[0, 0, 0.02]} scale={dot}><sphereGeometry args={[0.075, 16, 16]} /><meshStandardMaterial color={col} /></mesh>}
      {label && dot < 0.5 && <><Label position={[0, -0.14, 0.05]} size={0.085} color={INK}>{`${h.size} m²`}</Label><Label position={[0, -0.32, 0.05]} size={0.085} color={INK}>{`₹${h.price}L`}</Label></>}
    </group>
  );
}
const Readout = ({ lines, p = [-4.7, -0.75, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
);
const ptsOf = (f: (s: number) => number, B0: Box = B): Vec3[] => SIZES.map((s) => at(B0, s, f(s), 0.04));
const mseCol = (v: number) => v.toFixed(1);

function PlotFrame({ title }: { title: string }) {
  return (
    <Frame b={B} title={title}>
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.6, 0]} size={0.12} color="#475569">size (m²)</Label>
      {[60, 100, 140, 180].map((v) => <Label key={v} position={[at(B, v, B.yr[0])[0], B.y0 - 0.3, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
      {[Math.ceil(B.yr[0] / 20) * 20, Math.ceil(B.yr[0] / 20) * 20 + 40, Math.ceil(B.yr[0] / 20) * 20 + 80].filter((v) => v < B.yr[1]).map((v) => <Label key={v} position={[B.x0 - 0.1, at(B, 40, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{`₹${v}L`}</Label>)}
    </Frame>
  );
}
function Sticks({ f, color = '#f59e0b', side }: { f: (s: number) => number; color?: string; side?: (h: LHouse) => string }) {
  return (
    <>{LTRAIN.map((h) => {
      const a = at(B, h.size, h.price, 0.05);
      return <Line key={h.id} points={[a, at(B, h.size, f(h.size), 0.05)]} color={side ? side(h) : color} lineWidth={1.6} />;
    })}</>
  );
}

/* ------------------------------------------------------------------ the main story */
const CAPS = ['24 houses: size and price', 'Split before training', 'Each house becomes a point', 'Round 0: predict the average, see the errors', 'A stump fitted to the errors', 'Add the stump, a fraction η of it', 'Round after round the staircase closes in', 'Predict a new house, then check'];
const DUR = [2.4, 2.8, 2.8, 3.4, 3.6, 3.6, 8.0, 4.0];
const SHOW_ROUNDS = 20;

function Story({ phase }: { phase: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 2.3));
  const plotIn = phase === 2 ? ease(seg(t, 0.2, 1.0)) : phase > 2 ? 1 : 0;
  const m = phase === 6 ? Math.min(SHOW_ROUNDS, Math.floor(seg(t, 0.4, 7.4) * (SHOW_ROUNDS + 0.99))) : phase === 7 ? BEST : 1;
  const rd = MAIN.rounds[m];
  const pred = phase === 7 ? seg(t, 0.3, 1.6) : 0, held = phase === 7 ? seg(t, 2.0, 3.4) : 0;
  const s1 = MAIN.rounds[1].stump!;
  const f0 = () => F0, fm = (s: number) => MAIN.f(m, s);
  const grow = ease(seg(t, 0.4, 2.0));
  return (
    <group>
      {phase >= 2 && <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.7, 0]}><PlotFrame title="price against size" /></group>}
      {LHOUSES.map((h, i) => {
        let p: Vec3 = gridP(i), dot = 0, dim = false, label = true;
        if (phase === 1) p = mix(gridP(i), splitP(h), u);
        if (phase >= 2) {
          if (h.part === 'train') { const v = phase === 2 ? u : 1; p = mix(splitP(h), plotP(h), v); dot = v; label = v < 0.5; }
          else {
            p = phase === 2 ? mix(splitP(h), asideP(h), u) : asideP(h); dim = !(phase === 7 && held > 0); label = false;
            if (phase === 7 && held > 0) { p = mix(asideP(h), plotP(h), ease(held)); dot = ease(held); }
          }
        }
        return <HouseCard key={h.id} p={p} h={h} dot={dot} dim={dim} label={label} scale={phase >= 2 && h.part !== 'train' ? 0.8 : 1} />;
      })}
      {phase === 1 && u > 0.6 && <>
        <Label position={[-3.0, 1.95, 0]} size={0.14} color={INK}>{`training: ${LTRAIN.length} houses`}</Label>
        <Label position={[0.6, 1.95, 0]} size={0.14} color="#b45309">{`validation: ${LVAL.length}`}</Label>
        <Label position={[2.6, 1.95, 0]} size={0.14} color="#15803d">{`test: ${LTEST.length}`}</Label>
      </>}
      {phase >= 2 && <Label position={[-4.1, 1.95, 0]} size={0.12} color="#64748b">held out (not trained on)</Label>}

      {phase === 3 && <>
        <Line points={[at(B, 40, F0, 0.04), at(B, lerp(40, 200, grow), F0, 0.04)]} color={VIO} lineWidth={3} />
        {grow > 0.9 && <Sticks f={f0} />}
        {grow > 0.9 && <Readout lines={[['round 0: F₀(x) = average price', VIO], [`F₀ = ₹${F0.toFixed(1)} L for every house`, INK], ['each stick = residual y − F₀', '#b45309'], [`training MSE = ${mseCol(MAIN.rounds[0].train)}`, INK]]} />}
      </>}
      {phase === 4 && <>
        <Line points={[at(B, 40, F0, 0.04), at(B, 200, F0, 0.04)]} color={VIO} lineWidth={2} dashed dashSize={0.08} gapSize={0.06} />
        <Sticks f={f0} side={(h) => (h.size <= s1.th ? BLU : ORG)} />
        {grow > 0.3 && <Line points={[at(B, s1.th, B.yr[0], 0.03), at(B, s1.th, B.yr[1], 0.03)]} color={INK} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />}
        {grow > 0.6 && <>
          <Line points={[at(B, 40, F0 + s1.l, 0.05), at(B, s1.th, F0 + s1.l, 0.05)]} color={BLU} lineWidth={3} />
          <Line points={[at(B, s1.th, F0 + s1.r, 0.05), at(B, 200, F0 + s1.r, 0.05)]} color={ORG} lineWidth={3} />
          <Readout lines={[[`best question: size ≤ ${s1.th} m² ?`, INK], [`yes → average residual ${s1.l.toFixed(1)}`, BLU], [`no → average residual +${s1.r.toFixed(1)}`, ORG], ['the stump predicts the error, not the price', '#475569']]} />
        </>}
      </>}
      {phase === 5 && <>
        <Line points={ptsOf((s) => lerp(F0, MAIN.f(1, s), grow))} color={VIO} lineWidth={3} />
        <Sticks f={(s) => lerp(F0, MAIN.f(1, s), grow)} />
        {grow > 0.7 && <Readout lines={[[`F₁(x) = F₀(x) + η · tree₁(x),  η = ${LR_MAIN}`, VIO], [`small houses: ₹${F0.toFixed(1)} + ${LR_MAIN}·(${s1.l.toFixed(1)}) = ₹${(F0 + LR_MAIN * s1.l).toFixed(1)} L`, BLU], [`large houses: ₹${(F0 + LR_MAIN * s1.r).toFixed(1)} L`, ORG], [`training MSE ${mseCol(MAIN.rounds[0].train)} → ${mseCol(MAIN.rounds[1].train)}`, INK]]} />}
      </>}
      {phase === 6 && <>
        <Line points={ptsOf(fm)} color={VIO} lineWidth={3} />
        <Sticks f={fm} />
        <Readout p={[-4.7, -0.3, 0]} lines={[[`round ${m} / ${SHOW_ROUNDS}   (η = ${LR_MAIN})`, INK], [`train MSE ${mseCol(rd.train)}`, BLU], [`val MSE ${mseCol(rd.val)}`, ORG]]} />
        <Line points={MAIN.rounds.slice(0, m + 1).map((r, k) => [-4.7 + (k / SHOW_ROUNDS) * 2.6, -1.75 + (r.train / MAIN.rounds[0].val) * 1.0, 0] as Vec3)} color={BLU} lineWidth={2} />
        <Line points={MAIN.rounds.slice(0, m + 1).map((r, k) => [-4.7 + (k / SHOW_ROUNDS) * 2.6, -1.75 + (r.val / MAIN.rounds[0].val) * 1.0, 0] as Vec3)} color={ORG} lineWidth={2} />
        <Label position={[-4.7, -2.0, 0]} size={0.1} color="#475569" anchorX="left">MSE per round: train (blue), val (orange)</Label>
      </>}
      {phase === 7 && <>
        <Line points={ptsOf((s) => MAIN.f(BEST, s))} color={VIO} lineWidth={3} />
        {pred > 0 && <>
          <mesh position={at(B, NEW_SIZE, MAIN.f(BEST, NEW_SIZE), 0.07)} scale={ease(pred)}><octahedronGeometry args={[0.13]} /><meshStandardMaterial color="#f59e0b" /></mesh>
          <Readout lines={[[`new house, ${NEW_SIZE} m²`, INK], [`F₀ = ${F0.toFixed(1)}, plus η·(tree₁ + … + tree${BEST})`, VIO], [`prediction ₹${MAIN.f(BEST, NEW_SIZE).toFixed(1)} L`, INK], ...(held > 0.5 ? [[`val MSE ${mseCol(MAIN.rounds[BEST].val)} · test MSE ${mseCol(MAIN.rounds[BEST].test)}`, INK]] as [string, string][] : [])]} />
        </>}
      </>}
    </group>
  );
}
export function BoostStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ------------------------------------------------------------------ knob: learning rate and number of rounds */
const LB: Box = { x0: 0.5, y0: -1.7, w: 4.2, h: 3.3, xr: [0, ROUNDS], yr: [0, Math.max(...RUNS.map((r) => r.rounds[0].val)) * 1.05] };
const PB: Box = { ...B, x0: -4.9, w: 4.3 };
function KnobScene({ li, ri }: { li: number; ri: number }) {
  const t = useSceneTime(), run = RUNS[li], m = ri < 0 ? run.best : ROUND_OPTS[ri], grow = ease(seg(t, 0.2, 1.4));
  const fm = (s: number) => run.f(m, s);
  const r = run.rounds[m];
  return (
    <group>
      <Frame b={PB} title={`model after ${m} rounds`}>
        <Label position={[PB.x0 + PB.w / 2, PB.y0 - 0.32, 0]} size={0.11} color="#475569">size (m²)</Label>
      </Frame>
      <Line points={SIZES.map((s) => at(PB, s, lerp(F0, fm(s), grow), 0.04))} color={VIO} lineWidth={3} />
      {LTRAIN.map((h) => <mesh key={h.id} position={at(PB, h.size, h.price, 0.05)}><sphereGeometry args={[0.065, 12, 12]} /><meshStandardMaterial color="#334155" /></mesh>)}
      {LVAL.map((h) => <mesh key={h.id} position={at(PB, h.size, h.price, 0.05)}><octahedronGeometry args={[0.1]} /><meshStandardMaterial color="#d97706" /></mesh>)}
      <Frame b={LB} title="error against rounds">
        <Label position={[LB.x0 + LB.w / 2, LB.y0 - 0.55, 0]} size={0.11} color="#475569">boosting rounds</Label>
        {[0, 20, 40, 60].map((v) => <Label key={v} position={[at(LB, v, 0)[0], LB.y0 - 0.2, 0]} size={0.09} color="#64748b">{String(v)}</Label>)}
      </Frame>
      <Line points={run.rounds.map((q) => at(LB, q.m, q.train, 0.04))} color={BLU} lineWidth={2.2} />
      <Line points={run.rounds.map((q) => at(LB, q.m, q.val, 0.04))} color={ORG} lineWidth={2.2} />
      <Line points={[at(LB, m, 0, 0.05), at(LB, m, LB.yr[1], 0.05)]} color={INK} lineWidth={1.4} />
      <Line points={[at(LB, run.best, 0, 0.05), at(LB, run.best, LB.yr[1], 0.05)]} color={GRN} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[at(LB, run.best, 0)[0] - 0.08, LB.y0 + LB.h * 0.55, 0.05]} size={0.09} color={GRN} anchorX="right">{`best val: round ${run.best}`}</Label>
      <Readout p={[0.6, 2.35, 0]} lines={[[`η = ${run.lr}, ${m} rounds: train MSE ${mseCol(r.train)}, val MSE ${mseCol(r.val)}`, INK]]} />
    </group>
  );
}
export function BoostKnobMovie({ focus = 'lr' }: { focus?: 'lr' | 'rounds' }) {
  const [li, setLi] = useState(1), [ri, setRi] = useState(focus === 'rounds' ? 1 : 2);
  return (
    <Movie3D key={`${li}-${ri}`} duration={1.6} once camera={[0, 0, 10.6]} caption={() => `Learning rate ${LRS[li]}, ${ri < 0 ? `early stop at round ${RUNS[li].best}` : `${ROUND_OPTS[ri]} rounds`}`}
      controls={<>
        <Pills label="Learning rate" opts={LRS} value={LRS[li]} set={(v) => setLi(LRS.indexOf(v))} name={(v) => `η = ${v}`} />
        <Pills label="Number of rounds" opts={[...ROUND_OPTS, -1] as number[]} value={ri < 0 ? -1 : ROUND_OPTS[ri]} set={(v) => setRi(v < 0 ? -1 : ROUND_OPTS.indexOf(v as 3))} name={(v) => (v < 0 ? 'early stop' : `${v} rounds`)} />
      </>}>
      <KnobScene li={li} ri={ri} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ the gradient view */
const NAMES: Record<LossKind, string> = { squared: 'squared loss ½(y − F)²', absolute: 'absolute loss |y − F|', huber: `Huber loss (δ = ${HUBER_DELTA})` };
const FORM: Record<LossKind, string> = { squared: '−∂L/∂F = y − F  (the residual itself)', absolute: '−∂L/∂F = sign(y − F)  (only the direction)', huber: '−∂L/∂F = y − F, clipped to ±δ' };
function GradScene({ kind }: { kind: LossKind }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.3));
  const rows = [...GRAD_ROWS].sort((a, b) => a.size - b.size);
  const mx = Math.max(...rows.map((r) => Math.abs(negGrad(kind, r.r))));
  const x0 = -4.3, step = 0.55;
  return (
    <group>
      <Label position={[0, 2.2, 0]} size={0.14} color="#334155">{`the target each new tree is fitted to: ${NAMES[kind]}`}</Label>
      <Line points={[[x0 - 0.3, 0, 0], [x0 + 15 * step + 0.3, 0, 0]]} color="#94a3b8" lineWidth={1} />
      {rows.map((r, i) => {
        const v = negGrad(kind, r.r), h = (v / mx) * 1.4 * g;
        return (
          <group key={r.id} position={[x0 + i * step, 0, 0]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.32, Math.max(0.01, Math.abs(h)), 0.2]} /><meshStandardMaterial color={v >= 0 ? ORG : BLU} /></mesh>
            <Label position={[0, v >= 0 ? h + 0.15 : h - 0.15, 0.1]} size={0.075} color={INK}>{kind === 'absolute' ? (v > 0 ? '+1' : '−1') : v.toFixed(1)}</Label>
            <Label position={[0, -1.45, 0.1]} size={0.07} color="#64748b">{String(r.size)}</Label>
          </group>
        );
      })}
      <Label position={[0, -1.85, 0]} size={0.13} color={VIO}>{FORM[kind]}</Label>
      <Label position={[0, -2.2, 0]} size={0.1} color="#475569">{kind === 'squared' ? 'bars are in ₹ lakh; labels under the axis are house sizes in m²' : kind === 'absolute' ? 'every house pulls with the same strength, so one outlier cannot dominate' : `residuals beyond ±${HUBER_DELTA} lakh are clipped: robust like absolute loss, smooth like squared loss`}</Label>
    </group>
  );
}
export function BoostGradMovie() {
  const [k, setK] = useState<LossKind>('squared');
  return (
    <Movie3D key={k} duration={1.5} once onEnd={nextOnEnd(k, startFirst<typeof k>(LOSS_KINDS, 'squared'), setK)} camera={[0, 0, 10.6]} caption={() => `Negative gradient of the ${k} loss, round 1`}
      controls={<Pills label="Loss" opts={LOSS_KINDS} value={k} set={setK} name={(v) => (v === 'squared' ? 'squared' : v === 'absolute' ? 'absolute' : 'Huber')} />}>
      <GradScene kind={k} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ AdaBoost */
const AB: Box = { x0: -4.9, y0: -1.8, w: 4.6, h: 3.8, xr: [0, 10], yr: [0, 10] };
function AdaScene({ m }: { m: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.6));
  const r = ADA[m - 1], prev = m > 1 ? ADA[m - 2].w : r.w;
  const f = useMemo(() => (x: number, y: number) => adaProb(m, x, y), [m]);
  const s = r.stump, line: Vec3[] = s.feat === 0 ? [at(AB, s.th, 0, 0.06), at(AB, s.th, 10, 0.06)] : [at(AB, 0, s.th, 0.06), at(AB, 10, s.th, 0.06)];
  const grown = r.wNext.map((w, k) => w / r.w[k]);
  return (
    <group>
      <Frame b={AB} title={`weighted vote of ${m} stump${m > 1 ? 's' : ''}`}>
        <Label position={[AB.x0 + AB.w / 2, AB.y0 - 0.3, 0]} size={0.11} color="#475569">feature 1</Label>
        <Label position={[AB.x0 - 0.12, AB.y0 + AB.h / 2, 0]} size={0.11} color="#475569" anchorX="right">feature 2</Label>
      </Frame>
      <Heat b={AB} f={f} res={60} />
      <Line points={line} color={INK} lineWidth={2.4} />
      {APTS.map((p, k) => {
        const w = lerp(prev[k], r.w[k], g), isWrong = r.wrong.includes(k);
        return (
          <mesh key={p.id} position={at(AB, p.x, p.y, 0.08)}>
            <sphereGeometry args={[0.05 + w * 1.0, 16, 12]} /><meshStandardMaterial color={p.c > 0 ? ORG : BLU} />
            {isWrong && <Edges color={INK} />}
          </mesh>
        );
      })}
      <Readout p={[0.2, 1.6, 0]} lines={[
        [`round ${m} of ${ADA_T}`, INK],
        [`stump: ${s.feat === 0 ? 'feature 1' : 'feature 2'} > ${s.th.toFixed(2)} → ${s.sign > 0 ? 'positive' : 'negative'}`, INK],
        [`ε = sum of weights of the ${r.wrong.length} misclassified = ${r.eps.toFixed(3)}`, RED],
        [`α = ½ ln((1 − ε)/ε) = ½ ln(${((1 - r.eps) / r.eps).toFixed(2)}) = ${r.alpha.toFixed(3)}`, VIO],
        [`misclassified weights × e^α = ×${Math.exp(r.alpha).toFixed(2)}`, RED],
        [`correct weights × e^−α = ×${Math.exp(-r.alpha).toFixed(2)}`, GRN],
        [`largest weight next round: ${Math.max(...r.wNext).toFixed(3)} (start ${(1 / APTS.length).toFixed(3)})`, INK],
        [`vote accuracy so far: ${Math.round(r.acc * APTS.length)}/${APTS.length}`, INK],
      ]} />
      <Label position={[0.2, -1.2, 0]} size={0.1} color="#475569" anchorX="left">dot size = sample weight, black outline = misclassified</Label>
      <Label position={[0.2, -1.5, 0]} size={0.1} color="#475569" anchorX="left">{`weights after normalising: biggest grew ×${Math.max(...grown).toFixed(2)}`}</Label>
    </group>
  );
}
export function AdaMovie() {
  const [m, setM] = useState(1);
  return (
    <Movie3D key={m} duration={1.8} once onEnd={nextOnEnd(m, startFirst<typeof m>(ADA.map((r) => r.m), 1), setM)} camera={[0, 0, 10.6]} caption={() => `AdaBoost round ${m}: reweight, then vote`}
      controls={<Pills label="Round" opts={ADA.map((r) => r.m)} value={m} set={setM} name={(v) => `round ${v}`} />}>
      <AdaScene m={m} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ bagging vs boosting */
export function BoostCompareMovie() {
  return <Movie3D duration={1.8} once camera={[0, 0, 10.6]} caption={() => 'Same houses, three models: validation and test error'}><CompareScene /></Movie3D>;
}
function CompareScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4));
  const mxv = Math.max(...CMP.flatMap((c) => [c.val, c.test]));
  const PB2: Box = { x0: 0.6, y0: -1.7, w: 4.2, h: 3.3, xr: [40, 200], yr: [B.yr[0], B.yr[1]] };
  return (
    <group>
      <Label position={[-2.8, 2.15, 0]} size={0.13} color="#334155">validation (orange) and test (green) MSE</Label>
      {CMP.map((c, i) => (
        <group key={c.name} position={[-4.6 + i * 1.9, 0, 0]}>
          <Bar3 x={0} y0={-1.5} w={0.55} h={(c.val / mxv) * 2.8 * g} color={ORG} top={c.val.toFixed(1)} />
          <Bar3 x={0.65} y0={-1.5} w={0.55} h={(c.test / mxv) * 2.8 * g} color={GRN} top={c.test.toFixed(1)} />
          <Label position={[0.32, -1.75, 0]} size={0.09} color={INK}>{c.name.split(': ')[0]}</Label>{c.name.includes(': ') && <Label position={[0.32, -1.98, 0]} size={0.09} color={INK}>{c.name.split(': ')[1]}</Label>}
        </group>
      ))}
      <Frame b={PB2} title="the three fits"><Label position={[PB2.x0 + PB2.w / 2, PB2.y0 - 0.3, 0]} size={0.1} color="#475569">size (m²)</Label></Frame>
      {CMP.map((c, i) => <Line key={c.name} points={SIZES.filter((_, k) => k % 2 === 0).map((s) => at(PB2, s, c.f(s), 0.04))} color={[ '#64748b', BLU, VIO][i]} lineWidth={2} />)}
      {LTRAIN.map((h) => <mesh key={h.id} position={at(PB2, h.size, h.price, 0.05)}><sphereGeometry args={[0.055, 10, 10]} /><meshStandardMaterial color="#334155" /></mesh>)}
      <Label position={[PB2.x0 + 0.1, PB2.y0 + PB2.h - 0.15, 0.05]} size={0.09} color="#64748b" anchorX="left">grey one tree · blue bagging · violet boosting</Label>
    </group>
  );
}
