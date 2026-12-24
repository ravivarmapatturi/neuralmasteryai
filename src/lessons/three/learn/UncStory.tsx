/**
 * Uncertainty estimation and conformal prediction as ONE continuous story (uncStoryData.ts), same pattern as LinRegStory / MetricsStory.
 * UncStoryMovie phases, each starting where the previous ended:
 *  0 sixty house cards → 1 they become points, a cubic curve is fitted, one point prediction → 2 a constant-width interval and its coverage by region
 *  → 3 quantile regression with the pinball loss → 4 twenty bootstrap refits and their spread.
 * Stand-alone movies: ensemble strips, classification uncertainty, split conformal step by step, the α knob, plain conformal vs CQR,
 * conformal prediction sets (LAC / APS), and coverage under distribution shift.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import { DoubleSide } from 'three';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, FrameClear as Frame, Pills, type Box } from './ml1Plot';
import {
  ALPHAS, CAL, CLASSES, CLASS_COL, CLS, CONF, CONF_W, CONST_COV, CONST_HALF, CQR_COV, CQR_Q, CQR_RAW_COV, CQR_WIDTH, ECE, ENS, ENS_AT, ENS_DATA_AVG, ENS_GAP, ENS_WORST, ensHi, ensLo, ensPreds,
  EX, GAP, MAX_ENT, N_CAL, N_ENS, NEAR_NEW, NEW_PRED, NEW_SIZE, PIN, pinball, predict, q05, q95, QHAT, QR_COV, QR_WIDTH, QSNAPS, REG_EDGES, REG_NAMES, REG_SHORT, REL,
  SHIFT, SHIFTS, SHOW_TEST, SORTED_SCORES, TEST, TRAIN, cqrHi, cqrLo, polyEval, TEST_ACC, TOP1_COV, type House,
} from './uncStoryData';

const INK = '#0f172a', SLATE = '#64748b', GOOD = '#16a34a', BAD = '#dc2626', AMB = '#b45309', TRAINC = '#1d4ed8', CALC = '#f59e0b', PURP = '#7c3aed', TEAL = '#0f766e';
const pc = (v: number) => `${Math.round(v * 100)}%`, pc1 = (v: number) => `${(v * 100).toFixed(1)}%`, f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/** the main price-against-size plot */
const B: Box = { x0: -5.0, y0: -1.9, w: 5.2, h: 3.7, xr: [20, 260], yr: [20, 230] };
const P = (h: { size: number; price: number }, z = 0.06): Vec3 => at(B, h.size, h.price, z) as Vec3;

const Readout = ({ lines, p = [0.55, 1.95, 0], size = 0.113, gap = 0.29 }: { lines: [string, string][]; p?: Vec3; size?: number; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Dot = ({ p, color, r = 0.055, s = 1 }: { p: Vec3; color: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={color} /></mesh>
);

/** frame, ticks, the empty gap and (optionally) the three region borders */
function PlotBase({ regions = false, title = 'house price against size' }: { regions?: boolean; title?: string }) {
  const gx0 = at(B, GAP[0], 20)[0], gx1 = at(B, GAP[1], 20)[0];
  return (
    <Frame b={B} title={title} xl="size (m²)" yl="price (₹ lakh)">
      {[50, 100, 150, 200, 250].map((v) => <Label key={`x${v}`} position={[at(B, v, 20)[0], B.y0 - 0.28, 0]} size={0.1} color={SLATE}>{String(v)}</Label>)}
      {[50, 100, 150, 200].map((v) => <Label key={`y${v}`} position={[B.x0 - 0.1, at(B, 20, v)[1], 0]} size={0.1} color={SLATE} anchorX="right">{String(v)}</Label>)}
      <mesh position={[(gx0 + gx1) / 2, B.y0 + B.h / 2, -0.02]}><planeGeometry args={[gx1 - gx0, B.h]} /><meshBasicMaterial color="#fde68a" transparent opacity={0.35} /></mesh>
      <Label position={[(gx0 + gx1) / 2, B.y0 + 0.2, 0.02]} size={0.085} color={AMB}>no houses</Label>
      {regions && REG_EDGES.map((e) => <Line key={e} points={[at(B, e, 20, 0.01), at(B, e, 230, 0.01)]} color="#94a3b8" lineWidth={1} dashed dashSize={0.06} gapSize={0.06} />)}
      {regions && [55, 140, 225].map((v, k) => <Label key={k} position={[at(B, v, 230)[0], B.y0 + B.h - 0.12, 0.02]} size={0.09} color={SLATE}>{REG_SHORT[k]}</Label>)}
    </Frame>
  );
}
/** a filled ribbon between two functions of size, revealed left to right by `grow` */
function Band({ lo, hi, color, opacity = 0.22, grow = 1, edge = true, n = 60 }: { lo: (s: number) => number; hi: (s: number) => number; color: string; opacity?: number; grow?: number; edge?: boolean; n?: number }) {
  const m = Math.max(1, Math.round(n * grow));
  if (grow <= 0) return null;
  const xs = Array.from({ length: m + 1 }, (_, i) => 20 + ((240 * i) / n));
  const pos: number[] = [], idx: number[] = [];
  xs.forEach((s, i) => { pos.push(...at(B, s, lo(s), 0.02), ...at(B, s, hi(s), 0.02)); if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  return (
    <group>
      <mesh>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array(pos), 3]} /><bufferAttribute attach="index" args={[new Uint16Array(idx), 1]} /></bufferGeometry>
        <meshBasicMaterial color={color} transparent opacity={opacity} side={DoubleSide} depthWrite={false} />
      </mesh>
      {edge && <Line points={xs.map((s) => at(B, s, lo(s), 0.03))} color={color} lineWidth={1.6} />}
      {edge && <Line points={xs.map((s) => at(B, s, hi(s), 0.03))} color={color} lineWidth={1.6} />}
    </group>
  );
}
const Curve2 = ({ f, color, width = 2.6, to = 260, from = 20, z = 0.04, dashed = false }: { f: (s: number) => number; color: string; width?: number; to?: number; from?: number; z?: number; dashed?: boolean }) => {
  const n = Math.max(2, Math.round((to - from) / 4));
  if (to <= from + 1) return null;
  return <Line points={Array.from({ length: n + 1 }, (_, i) => { const s = from + ((to - from) * i) / n; return at(B, s, f(s), z); })} color={color} lineWidth={width} dashed={dashed} dashSize={0.07} gapSize={0.05} />;
};
const TrainDots = ({ color = TRAINC, s = 1 }: { color?: string; s?: number }) => <>{TRAIN.map((h) => <Dot key={h.id} p={P(h)} color={color} s={s} />)}</>;
const TestDots = ({ inside, shown = 1, dy = 0 }: { inside: (h: House) => boolean; shown?: number; dy?: number }) => (
  <>{SHOW_TEST.map((h, i) => (i / SHOW_TEST.length < shown ? <Dot key={h.id} p={P({ size: h.size, price: h.price + dy }, 0.05)} color={inside({ ...h, price: h.price + dy }) ? GOOD : BAD} r={0.04} /> : null))}</>
);

/* ---------- the story: cards → points + fit + point prediction → constant band → quantile lines → bootstrap ---------- */
const CAPS = [
  'Sixty houses: each card shows a size and the price it sold for',
  'Each house becomes a point; one curve gives one number per size',
  'One band of the same width everywhere: fine for small houses, too narrow for big ones',
  'Quantile regression: two fitted lines, so the band can widen with size',
  'Twenty refits on resampled houses: they disagree most where there is no data',
];
const DUR = [3.6, 7.2, 7.0, 7.4, 7.0];
const gridC = (i: number): Vec3 => [-4.6 + (i % 10) * 1.0, 2.05 - Math.floor(i / 10) * 0.66, 0];

function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  if (phase === 0) {
    const a = seg(t, 0.6, 1.8);
    return (
      <group>
        {TRAIN.map((h, i) => (
          <group key={h.id} position={gridC(i)}>
            <mesh><planeGeometry args={[0.9, 0.58]} /><meshStandardMaterial color="#f1f5f9" /><Edges color={TRAINC} /></mesh>
            <Label position={[0, 0.12, 0.02]} size={0.095} color={INK}>{`${h.size} m²`}</Label><Label position={[0, -0.12, 0.02]} size={0.095} color={INK}>{`₹${h.price}L`}</Label>
          </group>
        ))}
        {a > 0.2 && <Readout p={[-4.9, -2.3, 0]} size={0.115} lines={[
          ['aleatoric: noise in the data. Two 200 m² houses sell for different prices', '#ea580c'],
          ['and no model can remove that. Bigger houses are noisier.', '#ea580c'],
          ['epistemic: what the model has not seen. There are no houses', '#2563eb'],
          [`between ${GAP[0]} and ${GAP[1]} m², so any answer there is a guess.`, '#2563eb'],
        ]} />}
      </group>
    );
  }
  const base = (
    <>
      <PlotBase regions={phase === 2 || phase === 3} />
    </>
  );
  if (phase === 1) {
    const u = ease(seg(t, 0.3, 2.3)), plotIn = ease(seg(t, 0.2, 1.0)), curve = seg(t, 2.5, 4.0), pr = seg(t, 4.3, 5.2), fresh = seg(t, 5.4, 6.4);
    const near = TEST.filter((h) => Math.abs(h.size - NEW_SIZE) <= 6).slice(0, 14);
    return (
      <group>
        <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.9, 0]}>{base}</group>
        {TRAIN.map((h, i) => {
          const g = gridC(i), s = 1 - u;
          return (
            <group key={h.id} position={mix(g, P(h), u)}>
              {s > 0.05 && <group scale={s}><mesh><planeGeometry args={[0.9, 0.58]} /><meshStandardMaterial color="#f1f5f9" /><Edges color={TRAINC} /></mesh></group>}
              {u > 0 && <Dot p={[0, 0, 0.03]} color={TRAINC} s={u} />}
            </group>
          );
        })}
        <Curve2 f={predict} color={BAD} to={20 + 240 * curve} />
        {pr > 0 && <>
          <Line points={[at(B, NEW_SIZE, 20, 0.02), at(B, NEW_SIZE, 230, 0.02)]} color={SLATE} lineWidth={1} dashed dashSize={0.06} gapSize={0.05} />
          <Dot p={at(B, NEW_SIZE, NEW_PRED, 0.1) as Vec3} color={BAD} r={0.1} s={pr} />
        </>}
        {near.map((h, i) => (fresh * near.length > i ? <Dot key={h.id} p={at(B, h.size, h.price, 0.07) as Vec3} color="#94a3b8" r={0.045} /> : null))}
        {t > 0.8 && t < 2.6 && <Label position={[-2.4, -2.55, 0]} size={0.12} color={INK}>each house becomes one point: x = size, y = price</Label>}
        {curve > 0.95 && <Readout lines={[['a cubic curve fitted to the 60 houses', INK], ['it gives ONE number for any size', SLATE]]} />}
        {pr > 0.9 && <Readout p={[0.55, 1.1, 0]} lines={[[`new house, ${NEW_SIZE} m²: predicted ₹${f1(NEW_PRED)}L`, BAD], [`${NEAR_NEW.n} real houses of 194 to 206 m² sold`, SLATE]]} />}
        {fresh > 0.9 && <Readout p={[0.55, 0.5, 0]} lines={[[`for ₹${f1(NEAR_NEW.lo)}L up to ₹${f1(NEAR_NEW.hi)}L (grey dots)`, '#475569'], ['the single number hides this spread', BAD]]} />}
      </group>
    );
  }
  if (phase === 2) {
    const grow = seg(t, 0.3, 1.6), shown = seg(t, 1.8, 3.4), txt = t > 3.6;
    const inside = (h: House) => Math.abs(h.price - predict(h.size)) <= CONST_HALF;
    return (
      <group>
        {base}
        <TrainDots />
        <Band lo={(s) => predict(s) - CONST_HALF} hi={(s) => predict(s) + CONST_HALF} color={TEAL} grow={grow} />
        <Curve2 f={predict} color={BAD} />
        <TestDots inside={inside} shown={shown} />
        <Readout lines={[[`band = curve ± 1.645 × residual spread`, INK], [`= ± ₹${f1(CONST_HALF)}L, the same width at every size`, TEAL], ...(shown > 0.5 ? [['160 fresh houses: green inside, red outside', SLATE]] as [string, string][] : [])]} />
        {txt && <Readout p={[0.55, 0.85, 0]} lines={[
          [`real coverage on ${TEST.length} fresh houses (target 90%)`, INK],
          ...[0, 1, 2].map((k) => [`${REG_NAMES[k]}: ${pc1(CONST_COV.reg[k])}`, CONST_COV.reg[k] >= 0.88 ? GOOD : BAD] as [string, string]),
          [`overall ${pc1(CONST_COV.all)}: hides a failure in big houses`, INK],
        ]} />}
      </group>
    );
  }
  if (phase === 3) {
    const k = Math.min(QSNAPS.length - 1, Math.floor(seg(t, 0.5, 4.2) * (QSNAPS.length - 0.01))), done = t > 4.4;
    const sn = QSNAPS[k], lo = (s: number) => polyEval(sn.lo, s), hi = (s: number) => polyEval(sn.hi, s);
    const ib: Box = { x0: 1.0, y0: -1.75, w: 2.7, h: 1.25, xr: [-20, 20], yr: [0, 18] };
    const us = Array.from({ length: 41 }, (_, i) => -20 + i);
    return (
      <group>
        {base}
        <TrainDots />
        <Curve2 f={predict} color="#cbd5e1" width={1.6} />
        <Band lo={lo} hi={hi} color={PURP} edge />
        <Readout lines={[
          [`fitting the 10% and 90% lines (step ${k} of ${QSNAPS.length - 1})`, INK],
          [`pinball loss, 90% line: a miss of 10 too low costs ${PIN.under},`, '#ea580c'],
          [`too high costs only ${PIN.over}. For the 10% line it is reversed.`, '#2563eb'],
        ]} />
        <Frame b={ib} title="pinball loss against the error (price − line)" xl="error (₹ lakh)" yl="loss">
          <Label position={[at(ib, 0, 0)[0], ib.y0 - 0.42, 0]} size={0.085} color={SLATE}>0</Label>
          <Line points={us.map((u) => at(ib, u, pinball(u, 0.1), 0.03))} color="#2563eb" lineWidth={2.4} />
          <Line points={us.map((u) => at(ib, u, pinball(u, 0.9), 0.04))} color="#ea580c" lineWidth={2.4} />
          <Label position={[at(ib, -14, 16)[0], at(ib, -14, 16)[1], 0.05]} size={0.09} color="#ea580c">90% line</Label>
          <Label position={[at(ib, 14, 16)[0], at(ib, 14, 16)[1], 0.05]} size={0.09} color="#2563eb">10% line</Label>
        </Frame>
        {done && <Readout p={[0.55, 0.55, 0]} lines={[
          [`band between the lines covers ${pc1(QR_COV.all)} (target 80%)`, INK],
          [`small ${pc(QR_COV.reg[0])} · middle ${pc(QR_COV.reg[1])} · large ${pc(QR_COV.reg[2])}`, GOOD],
          [`mean width ₹${f1(QR_WIDTH.reg[0])}L small, ₹${f1(QR_WIDTH.reg[2])}L large`, PURP],
        ]} />}
      </group>
    );
  }
  /* phase 4: bootstrap ensemble */
  const m = Math.min(N_ENS, Math.floor(seg(t, 0.4, 4.0) * (N_ENS + 0.99))), env = seg(t, 4.2, 5.4);
  return (
    <group>
      {base}
      <TrainDots color="#94a3b8" />
      {ENS.slice(0, m).map((c, i) => <Curve2 key={i} f={(s) => polyEval(c, s)} color="#8b5cf6" width={1.1} z={0.03} />)}
      <Band lo={ensLo} hi={ensHi} color={PURP} opacity={0.16} grow={env} edge={false} />
      <Readout lines={[[`${m} of ${N_ENS} refits drawn, each on a resampled copy of the 60 houses`, INK], ['they agree where houses are dense', SLATE], ['they fan out where there are none', PURP]]} />
      {env > 0.95 && <Readout p={[0.55, 0.9, 0]} lines={[
        [`spread (sd across the ${N_ENS} curves) at:`, INK],
        ...ENS_AT.filter((e) => [70, 140, 230].includes(e.s)).map((e) => [`${e.s} m²${e.gap ? ' (the gap)' : ''}: ₹${f1(e.sd)}L`, e.gap ? PURP : SLATE] as [string, string]),
        [`widest inside the data: ${ENS_WORST.s} m², in the gap`, PURP],
      ]} />}
    </group>
  );
}
export function UncStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- ensemble strips (deep ensemble idea) ---------- */
function StripsScene() {
  const t = useSceneTime(), sizes = [70, 140, 230], base = -0.2, sc = 0.17;
  return (
    <group>
      {sizes.map((s, c) => {
        const x = -4.2 + c * 1.9, ps = ensPreds(s), mean = ps.reduce((a, b) => a + b, 0) / ps.length, e = ENS_AT.find((q) => q.s === s)!;
        const shown = Math.floor(seg(t, 0.3 + c * 0.2, 2.6 + c * 0.2) * (ps.length + 0.99));
        return (
          <group key={s}>
            <Line points={[[x, base - 1.2, 0], [x, base + 1.4, 0]]} color="#cbd5e1" lineWidth={1} />
            <Label position={[x, base + 1.7, 0]} size={0.12} color={INK}>{`${s} m²${e.gap ? ' (gap)' : ''}`}</Label>
            {ps.slice(0, shown).map((p, i) => <Dot key={i} p={[x + ((i % 5) - 2) * 0.06, base + (p - mean) * sc, 0.05]} color={e.gap ? PURP : '#64748b'} r={0.05} />)}
            <Label position={[x, base - 1.5, 0]} size={0.11} color={e.gap ? PURP : SLATE}>{`sd ₹${f1(e.sd)}L`}</Label>
          </group>
        );
      })}
      <Readout p={[1.9, 1.7, 0]} lines={[
        ['each dot: one ensemble member\'s price', INK], ['for the same house size', INK],
        [`gap: spread ₹${f1(ENS_GAP.sd)}L`, PURP],
        [`average over the 60 houses: ₹${f1(ENS_DATA_AVG)}L`, SLATE],
        ['deep ensemble: 5 to 10 networks, different seeds', TEAL],
        ['MC dropout: one network, random units off', TEAL],
        ['both read epistemic spread from disagreement', TEAL],
      ]} />
    </group>
  );
}
export const UncEnsembleMovie = () => <Movie3D duration={4.6} once camera={[0, 0, 10.6]} caption={() => 'Many models, one question: where do they disagree?'}><StripsScene /></Movie3D>;

/* ---------- classification uncertainty: softmax, entropy, calibration ---------- */
function ClassScene() {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.8)), rb: Box = { x0: 1.5, y0: -1.7, w: 3.0, h: 2.8, xr: [0.4, 1], yr: [0.4, 1] }, bshow = seg(t, 2.2, 3.6);
  return (
    <group>
      <Label position={[-2.6, 2.4, 0]} size={0.12} color={INK}>softmax probabilities for six houses (price band)</Label>
      {CLASSES.map((c, k) => <Label key={c} position={[-4.9 + k * 1.5, 2.1, 0]} size={0.1} color={CLASS_COL[k]} anchorX="left">{`■ ${c}`}</Label>)}
      {EX.map((e, i) => {
        const x = -4.5 + i * 0.95;
        return (
          <group key={e.s}>
            {e.p.map((p, k) => <Bar3 key={k} x={x + (k - 1) * 0.24} y0={0.2} h={1.5 * p * a} w={0.2} color={CLASS_COL[k]} />)}
            <Label position={[x, -0.12, 0]} size={0.1} color={INK}>{`${e.s} m²`}</Label>
            <Label position={[x, -0.4, 0]} size={0.1} color={e.ent > 0.7 ? BAD : GOOD}>{`H ${f2(e.ent)}`}</Label>
            <Label position={[x, -0.66, 0]} size={0.085} color={SLATE}>{`top ${pc(Math.max(...e.p))}`}</Label>
          </group>
        );
      })}
      <Readout p={[-4.9, -1.15, 0]} size={0.105} gap={0.27} lines={[
        ['probability p_k = e^(z_k) / sum of e^(z_j)  (softmax)', INK],
        [`entropy H = −sum p·log2 p: 0 means sure, ${f2(MAX_ENT)} means a coin flip`, INK],
        ['green: one class dominates · red: two or more compete', SLATE],
        [`the model is right ${pc(TEST_ACC)} of the time on fresh houses`, INK],
      ]} />
      <Frame b={rb} title="calibration: does 90% mean 90%?" xl="stated confidence" yl="how often right">
        <Line points={[at(rb, 0.4, 0.4, 0.02), at(rb, 1, 1, 0.02)]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
        {[0.5, 0.75, 1].map((v) => <Label key={v} position={[at(rb, v, 0.4)[0], rb.y0 - 0.42, 0]} size={0.085} color={SLATE}>{String(v)}</Label>)}
        {REL.filter((b) => b.n > 0).map((b, i, arr) => (i / arr.length < bshow ? (
          <group key={b.lo}>
            <Dot p={at(rb, b.conf, b.acc, 0.06) as Vec3} color={PURP} r={0.04 + 0.0012 * Math.sqrt(b.n)} />
          </group>
        ) : null))}
        {bshow > 0.9 && <Label position={[at(rb, 0.7, 0.5)[0], at(rb, 0.7, 0.5)[1], 0.05]} size={0.095} color={PURP}>{`calibration error ${f2(ECE)}`}</Label>}
      </Frame>
    </group>
  );
}
export const UncClassMovie = () => <Movie3D duration={4.4} once camera={[0, 0, 10.6]} caption={() => 'A classifier reports how sure it is; check that "sure" is honest'}><ClassScene /></Movie3D>;

/* ---------- split conformal: calibration set, scores, sorted, q̂, band ---------- */
const BR: Box = { x0: 1.0, y0: 0.0, w: 4.2, h: 1.7, xr: [0, N_CAL], yr: [0, Math.ceil(SORTED_SCORES[N_CAL - 1] / 5) * 5] };
type Prog = { cal: number; resid: number; bars: number; mark: number; band: number; test: number };
function ConfScene({ alpha, pr, showTest = true }: { alpha: number; pr: Prog; showTest?: boolean }) {
  const c = CONF[ALPHAS.indexOf(alpha as 0.2)], q = c.q;
  const inside = (h: House) => Math.abs(h.price - predict(h.size)) <= q;
  const nb = Math.floor(pr.bars * (N_CAL + 0.99)), bw = (BR.w / N_CAL) * 0.78;
  const lines: [string, string][] = [];
  if (pr.resid > 0.3) lines.push(['score = |price − curve| for each calibration house', INK]);
  if (pr.bars > 0.5) lines.push([`sorted: ${N_CAL} scores, smallest to largest`, INK]);
  if (pr.mark > 0.5) lines.push([`k = ⌈(n+1)(1−α)⌉ = ⌈${N_CAL + 1} × ${f2(1 - alpha)}⌉ = ${c.k}`, AMB], [`q̂ = the ${c.k}th score = ₹${f1(q)}L`, AMB]);
  if (pr.band > 0.5) lines.push([`interval: curve ± ₹${f1(q)}L, width ${f1(c.width)}`, TEAL]);
  return (
    <group>
      <PlotBase regions={pr.test > 0} />
      <TrainDots color="#93c5fd" />
      {CAL.map((h) => <Dot key={h.id} p={P(h, 0.07)} color={CALC} r={0.05} s={pr.cal} />)}
      <Curve2 f={predict} color={BAD} />
      {pr.resid > 0 && <Line segments points={CAL.flatMap((h, i) => (i / N_CAL < pr.resid ? [P(h, 0.03), at(B, h.size, predict(h.size), 0.03) as Vec3] : [P(h, 0.03), P(h, 0.03)]))} color={CALC} lineWidth={1.1} />}
      {pr.band > 0 && <Band lo={(s) => predict(s) - q} hi={(s) => predict(s) + q} color={TEAL} grow={pr.band} />}
      {showTest && pr.test > 0 && <TestDots inside={inside} shown={pr.test} />}
      <Frame b={BR} title="calibration scores, sorted" xl={`the ${N_CAL} calibration houses, easiest to hardest`} yl="score (₹ lakh)">
        {SORTED_SCORES.slice(0, nb).map((sv, i) => {
          const h = Math.max(0.01, (sv / BR.yr[1]) * BR.h), x = BR.x0 + ((i + 0.5) / N_CAL) * BR.w, kk = i === c.k - 1;
          return <mesh key={i} position={[x, BR.y0 + h / 2, 0.02]}><boxGeometry args={[bw, h, 0.05]} /><meshStandardMaterial color={kk && pr.mark > 0 ? '#ea580c' : i < c.k ? '#2563eb' : '#94a3b8'} /></mesh>;
        })}
        {pr.mark > 0 && <>
          <Line points={[at(BR, 0, q, 0.05), at(BR, N_CAL, q, 0.05)]} color="#ea580c" lineWidth={1.6} dashed dashSize={0.08} gapSize={0.05} />
          <Label position={[at(BR, c.k, 0)[0], BR.y0 - 0.42, 0.05]} size={0.095} color="#ea580c">{`rank ${c.k}`}</Label>
        </>}
      </Frame>
      <Readout p={[0.7, -1.3, 0]} size={0.105} gap={0.27} lines={lines} />
      {pr.test > 0.95 && <Readout p={[-4.9, -2.7, 0]} size={0.105} lines={[[`on ${TEST.length} fresh houses the interval covers ${pc1(c.cov.all)} (target ${pc(1 - alpha)})`, INK]]} />}
    </group>
  );
}
function ConformalScene() {
  const t = useSceneTime();
  return <ConfScene alpha={0.1} pr={{ cal: ease(seg(t, 0.3, 1.2)), resid: seg(t, 1.5, 3.0), bars: seg(t, 3.2, 5.0), mark: seg(t, 5.2, 6.0), band: seg(t, 6.4, 7.6), test: seg(t, 7.8, 9.0) }} />;
}
export const UncConformalMovie = () => <Movie3D duration={9.6} once camera={[0, 0, 10.6]} caption={() => 'Hold out calibration houses, measure how wrong the model is on them, take the 90th-percentile miss'}><ConformalScene /></Movie3D>;
function AlphaScene({ alpha }: { alpha: number }) {
  const t = useSceneTime(), u = seg(t, 0.1, 1.3), c = CONF[ALPHAS.indexOf(alpha as 0.2)];
  return (
    <group>
      <ConfScene alpha={alpha} pr={{ cal: 1, resid: 1, bars: 1, mark: 1, band: u, test: seg(t, 1.0, 1.8) }} />
      <Readout p={[0.7, -2.3, 0]} size={0.1} gap={0.26} lines={[
        [`500 fresh calibration sets: average coverage ${pc1(c.redraw.mean)}`, INK],
        [`one set can land anywhere from ${pc(c.redraw.min)} to ${pc(c.redraw.max)}`, SLATE],
      ]} />
    </group>
  );
}
export function UncAlphaMovie() {
  const [a, setA] = useState<number>(0.1);
  return (
    <Movie3D key={a} duration={2.4} once onEnd={nextOnEnd(a, startFirst<typeof a>([...ALPHAS], 0.1), setA)} camera={[0, 0, 10.6]} caption={() => `Miss rate α = ${a}: wider interval for a safer promise`}
      controls={<Pills label="Miss rate" opts={[...ALPHAS] as number[]} value={a} set={setA} name={(v) => `α = ${v} (target ${pc(1 - v)})`} />}>
      <AlphaScene alpha={a} />
    </Movie3D>
  );
}

/* ---------- plain conformal vs CQR ---------- */
function CqrScene({ cqr }: { cqr: boolean }) {
  const t = useSceneTime(), grow = seg(t, 0.2, 1.2), shown = seg(t, 1.3, 2.3);
  const lo = cqr ? cqrLo : (s: number) => predict(s) - QHAT, hi = cqr ? cqrHi : (s: number) => predict(s) + QHAT;
  const cov = cqr ? CQR_COV : CONF[1].cov, w = cqr ? CQR_WIDTH : CONF_W, inside = (h: House) => h.price >= lo(h.size) && h.price <= hi(h.size);
  return (
    <group>
      <PlotBase regions />
      <TrainDots color="#93c5fd" />
      {cqr && <>
        <Curve2 f={q05} color={PURP} width={1.4} dashed /><Curve2 f={q95} color={PURP} width={1.4} dashed />
      </>}
      <Band lo={lo} hi={hi} color={cqr ? PURP : TEAL} grow={grow} />
      <TestDots inside={inside} shown={shown} />
      <Readout lines={cqr ? [
        ['CQR: 5% and 95% quantile lines (dashed),', INK],
        [`then widen by q̂ = ${f2(CQR_Q.q)} (read from calibration)`, PURP],
        [`raw lines alone covered ${pc1(CQR_RAW_COV.all)}`, SLATE],
      ] : [
        ['plain split conformal: curve ± q̂', INK],
        [`q̂ = ₹${f1(QHAT)}L from the ${N_CAL} calibration houses`, TEAL],
        ['one width for every house size', SLATE],
      ]} />
      {shown > 0.9 && <Readout p={[0.55, 0.95, 0]} lines={[
        ['per region: coverage · average width (₹L)', INK],
        ...[0, 1, 2].map((k) => [`${REG_SHORT[k]}: ${pc1(cov.reg[k])} · ${f1(w.reg[k])}`, cov.reg[k] >= 0.86 ? GOOD : BAD] as [string, string]),
        [`overall: ${pc1(cov.all)} · ${f1(w.all)}`, INK],
      ]} />}
    </group>
  );
}
export function UncCqrMovie() {
  const [m, setM] = useState<'plain' | 'cqr'>('plain');
  return (
    <Movie3D key={m} duration={2.8} once onEnd={nextOnEnd(m, startFirst<typeof m>(['plain', 'cqr'], 'plain'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'plain' ? 'One width for everyone: wasteful on small houses, short on big ones' : 'The band follows the noise and still carries the guarantee')}
      controls={<Pills label="Method" opts={['plain', 'cqr'] as const} value={m} set={setM} name={(v) => (v === 'plain' ? 'plain split conformal' : 'conformalised quantile regression')} />}>
      <CqrScene cqr={m === 'cqr'} />
    </Movie3D>
  );
}

/* ---------- conformal prediction sets for classification ---------- */
function SetsScene({ idx }: { idx: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2)), cl = CLS[idx];
  const cx = (i: number) => -3.7 + i * 0.95, ry = [1.45, 0.8, 0.15];
  return (
    <group>
      <Label position={[-2.2, 2.35, 0]} size={0.12} color={INK}>the model's probabilities; bright cells are in the prediction set</Label>
      {CLASSES.map((c, k) => <Label key={c} position={[-4.1, ry[k], 0]} size={0.1} color={CLASS_COL[k]} anchorX="right">{c}</Label>)}
      {cl.ex.map((e, i) => (
        <group key={e.s}>
          <Label position={[cx(i), 1.95, 0]} size={0.1} color={INK}>{`${e.s} m²`}</Label>
          {e.p.map((p, k) => {
            const inSet = e.set.includes(k);
            return (
              <group key={k} position={[cx(i), ry[k], 0]}>
                <mesh><planeGeometry args={[0.8, 0.5]} /><meshStandardMaterial color={inSet ? CLASS_COL[k] : '#f1f5f9'} transparent opacity={inSet ? 0.25 + 0.75 * a : 1} /><Edges color={inSet ? CLASS_COL[k] : '#cbd5e1'} /></mesh>
                <Label position={[0, 0, 0.03]} size={0.1} color={inSet && a > 0.8 ? '#0f172a' : SLATE}>{f2(p)}</Label>
              </group>
            );
          })}
          <Label position={[cx(i), -0.4, 0]} size={0.11} color={e.set.length > 1 ? BAD : GOOD}>{`set size ${e.set.length}`}</Label>
        </group>
      ))}
      <Readout p={[-4.9, -0.95, 0]} size={0.108} gap={0.28} lines={idx === 0 ? [
        [`LAC score = 1 − p(true class); q̂ = ${f2(cl.q)} (the ${cl.k}th of ${N_CAL})`, INK],
        [`keep every class with probability at least ${f2(1 - cl.q)}`, INK],
      ] : [
        [`APS score = probability mass down to the true class; q̂ = ${f2(cl.q)}`, INK],
        ['add classes from most to least likely until the mass reaches q̂', INK],
      ]} />
      <Readout p={[-4.9, -1.75, 0]} size={0.108} gap={0.28} lines={[
        [`on ${TEST.length} fresh houses: covers ${pc1(cl.cov)} (target 90%), mean set size ${f2(cl.size)}`, GOOD],
        [`easy houses (top probability 0.9+): size ${f2(cl.easy.size)}, covers ${pc1(cl.easy.cov)}`, GOOD],
        [`hard houses (top probability under 0.6): size ${f2(cl.hard.size)}, covers ${pc1(cl.hard.cov)}`, BAD],
        [`always answering the top class alone: right ${pc1(TOP1_COV)}`, SLATE],
      ]} />
    </group>
  );
}
export function UncSetsMovie() {
  const [m, setM] = useState(0);
  return (
    <Movie3D key={m} duration={2.2} once onEnd={nextOnEnd(m, startFirst<typeof m>([0, 1], 0), setM)} camera={[0, 0, 10.6]} caption={() => 'Unsure inputs get bigger sets; sure inputs get a single answer'}
      controls={<Pills label="Score" opts={[0, 1] as number[]} value={m} set={setM} name={(v) => (v === 0 ? 'LAC (1 − p)' : 'APS (cumulative)')} />}>
      <SetsScene idx={m} />
    </Movie3D>
  );
}

/* ---------- the guarantee breaks when the data shifts ---------- */
function ShiftScene({ k }: { k: number }) {
  const t = useSceneTime(), sh = SHIFT[k], shown = seg(t, 0.3, 1.4);
  const inside = (h: House) => Math.abs(h.price - predict(h.size)) <= QHAT;
  return (
    <group>
      <PlotBase regions />
      <Band lo={(s) => predict(s) - QHAT} hi={(s) => predict(s) + QHAT} color={TEAL} edge />
      <Curve2 f={predict} color={BAD} />
      <TestDots inside={inside} shown={shown} dy={sh.d} />
      <Readout lines={[
        [sh.d === 0 ? 'prices unchanged: the exchangeable case' : `after calibration, every price rose ₹${sh.d}L`, INK],
        ['the band is the same one calibrated earlier', SLATE],
      ]} />
      {shown > 0.9 && <Readout p={[0.55, 1.2, 0]} lines={[
        [`conformal band covers ${pc1(sh.cov.all)} (target 90%)`, sh.cov.all >= 0.86 ? GOOD : BAD],
        [`CQR band covers ${pc1(sh.covCqr.all)}`, sh.covCqr.all >= 0.86 ? GOOD : BAD],
        [`small ${pc(sh.cov.reg[0])} · middle ${pc(sh.cov.reg[1])} · large ${pc(sh.cov.reg[2])}`, SLATE],
        ...(sh.d > 0 ? [[`recalibrated on shifted houses: q̂ ${f1(sh.newQ)}`, TEAL], [`covers ${pc1(sh.recal.all)} again`, TEAL]] as [string, string][] : []),
      ]} />}
    </group>
  );
}
export function UncShiftMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={2.4} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1, 2, 3], 0), setK)} camera={[0, 0, 10.6]} caption={() => (k === 0 ? 'Same process as calibration: the promise holds' : 'The market moved: the old band no longer matches the new prices')}
      controls={<Pills label="Price drift" opts={[0, 1, 2, 3] as number[]} value={k} set={setK} name={(v) => (SHIFTS[v] === 0 ? 'no drift' : `prices +₹${SHIFTS[v]}L`)} />}>
      <ShiftScene k={k} />
    </Movie3D>
  );
}
