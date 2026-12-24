/**
 * Survival analysis as ONE continuous story (survStoryData.ts), same pattern as TsStory / LogRegStory:
 *  SurvStoryMovie (30 subscribers as bars: x = churned, ring = censored) → SurvNaiveMovie (why naive averages fail)
 *  → SurvHazardMovie (S(t) and h(t)) → SurvKmMovie phases 0..2 (staircase with its table, censor ticks + median, Greenwood band)
 *  → SurvLogrankMovie → SurvNaMovie → SurvCoxMovie phases 0..1 (Newton steps on the partial likelihood, hazard ratios)
 *  → SurvPhMovie → SurvPredMovie → SurvCindexMovie → SurvMlMovie.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, FrameClear as Frame, Heat, Pills, Poly, mx, my, type Box } from './ml1Plot';
import {
  C_FULL, C_PLAN, C_USE, COX, COX_PLAN, EXAMPLE_NEW, H_MEAN, HAZ_BINS, KM_A, KM_ALL, KM_B, KMS, LL_GAP_MEAN, LL_GAP_RANGE, LOGIN_SD, llAt, LOGLOG, LOGRANK, MED, N, N_CENS, N_EVENTS, NA,
  NA12, NAIVE, PAIR_SAMPLE, PLAN, predictCurve, ROWS, SA, SB, SCENARIOS, SCHOEN, SCHOEN_TREND, STUDY_END, survAt, USE, censTicks, medianOf, bandAt, type KMRow,
} from './survStoryData';

const INK = '#0f172a', ORG = '#ea580c', BLU = '#2563eb', RED = '#dc2626', GRN = '#16a34a', VIO = '#7c3aed', AMB = '#d97706', GRY = '#64748b';
const GC = (g: 'A' | 'B') => (g === 'A' ? ORG : BLU);
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);

const Head = ({ lines, p = [-4.7, 2.3, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.28, 0]} size={0.12} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Cross = ({ p, c = RED, s = 1 }: { p: Vec3; c?: string; s?: number }) => (
  <group position={p} scale={s}>
    <mesh rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.13, 0.03, 0.03]} /><meshStandardMaterial color={c} /></mesh>
    <mesh rotation={[0, 0, -Math.PI / 4]}><boxGeometry args={[0.13, 0.03, 0.03]} /><meshStandardMaterial color={c} /></mesh>
  </group>
);
const Ring = ({ p, c = GRY, s = 1 }: { p: Vec3; c?: string; s?: number }) => (
  <mesh position={p} scale={s}><ringGeometry args={[0.04, 0.07, 20]} /><meshBasicMaterial color={c} /></mesh>
);
const Tick = ({ p, c = INK, s = 1 }: { p: Vec3; c?: string; s?: number }) => (
  <group position={p} scale={s}>
    <mesh><boxGeometry args={[0.1, 0.025, 0.03]} /><meshStandardMaterial color={c} /></mesh>
    <mesh><boxGeometry args={[0.025, 0.1, 0.03]} /><meshStandardMaterial color={c} /></mesh>
  </group>
);
const Axis = ({ b, xs, ys, xFmt = (v: number) => String(v), yFmt = (v: number) => String(v) }: { b: Box; xs: number[]; ys: number[]; xFmt?: (v: number) => string; yFmt?: (v: number) => string }) => (
  <>
    {xs.map((v) => <Label key={`x${v}`} position={[mx(b, v), b.y0 - 0.17, 0]} size={0.1} color="#64748b">{xFmt(v)}</Label>)}
    {ys.map((v) => <Label key={`y${v}`} position={[b.x0 - 0.1, my(b, v), 0]} size={0.1} color="#64748b" anchorX="right">{yFmt(v)}</Label>)}
  </>
);
/** Kaplan-Meier style staircase points (x = months) from rows; `end` is where the last flat piece stops */
function stairs(rows: { t: number; S: number }[], end: number): [number, number][] {
  const pts: [number, number][] = [[0, 1]]; let prev = 1;
  for (const q of rows) { pts.push([q.t, prev], [q.t, q.S]); prev = q.S; }
  pts.push([end, prev]);
  return pts;
}
const stairCut = (rows: { t: number; S: number }[], cut: number): [number, number][] => {
  const used = rows.filter((q) => q.t <= cut), last = used.length ? used[used.length - 1].S : 1;
  const s = stairs(used, cut);
  s[s.length - 1] = [cut, last];
  return s;
};

/* ------------------------------------------------------------------ 0: the 30 subscribers as bars */
const SW: Box = { x0: -3.4, y0: -1.8, w: 8.2, h: 3.6, xr: [0, STUDY_END], yr: [0, 30] };
const rowY = (k: number) => my(SW, 29.5 - k);
function Swim() {
  const t = useSceneTime();
  return (
    <group>
      <Frame b={SW} title="each bar = one subscriber, from sign-up until we last saw them" xl="months since sign-up">
        <Axis b={SW} xs={[0, 6, 12, 18, 24]} ys={[]} />
        <Line points={[at(SW, STUDY_END, 0, 0.01), at(SW, STUDY_END, 30, 0.01)]} color={INK} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
        <Label position={[mx(SW, STUDY_END) - 0.05, SW.y0 + SW.h + 0.02, 0]} size={0.1} color={INK} anchorX="right">end of study</Label>
      </Frame>
      <Label position={[SW.x0 - 0.1, rowY(7), 0]} size={0.13} color={ORG} anchorX="right">plan A</Label>
      <Label position={[SW.x0 - 0.1, rowY(22), 0]} size={0.13} color={BLU} anchorX="right">plan B</Label>
      {ROWS.map((s, k) => {
        const grow = ease(seg(t, 0.3 + k * 0.1, 0.9 + k * 0.1)), end = mx(SW, s.time * grow), x0 = mx(SW, 0), y = rowY(k);
        const mark = seg(t, 0.9 + k * 0.1, 1.2 + k * 0.1);
        return (
          <group key={s.id}>
            <mesh position={[(x0 + end) / 2, y, 0.02]}><boxGeometry args={[Math.max(0.001, end - x0), 0.06, 0.03]} /><meshStandardMaterial color={GC(s.group)} /></mesh>
            {mark > 0 && (s.event ? <Cross p={[mx(SW, s.time), y, 0.06]} s={mark} /> : <Ring p={[mx(SW, s.time), y, 0.06]} s={mark} />)}
          </group>
        );
      })}
      {seg(t, 3.6, 4.2) > 0 && <Head p={[-4.7, 2.5, 0]} lines={[[`${N} subscribers, followed up to ${STUDY_END} months. × = churned (${N_EVENTS}), ○ = still subscribed when last seen (${N_CENS})`, INK]]} />}
      <Label position={[0.4, -2.35, 0]} size={0.11} color="#475569">{`a ring does NOT mean it was cancelled; it means we only know they stayed at least this long`}</Label>
    </group>
  );
}
export const SurvStoryMovie = () => <Movie3D duration={5.2} once camera={[0, 0, 10.6]} caption={() => '30 subscribers: some churned (×), some are censored (○)'}><Swim /></Movie3D>;

/* ------------------------------------------------------------------ 1: naive averages vs the truth */
function NaiveScene({ g }: { g: 'A' | 'B' }) {
  const t = useSceneTime(), q = NAIVE.find((x) => x.group === g)!, sc = 3.2 / STUDY_END;
  const bars: [string, number, string, string][] = [
    ['truth', q.truth, GRN, 'what we want'],
    ['Kaplan-Meier', q.km, VIO, 'uses every row'],
    ['censored as events', q.allAsEvents, AMB, 'wrong: too short'],
    ['drop censored', q.dropCensored, RED, `wrong: drops ${q.nDropped} of ${q.n}`],
  ];
  return (
    <group>
      <Label position={[0, 2.3, 0]} size={0.14} color="#334155">{`plan ${g}: average months kept during the ${STUDY_END}-month study`}</Label>
      {[0, 6, 12, 18, 24].map((v) => <Line key={v} points={[[-4.4, -1.7 + v * sc, -0.01], [4.4, -1.7 + v * sc, -0.01]]} color="#e2e8f0" lineWidth={1} />)}
      {[0, 12, 24].map((v) => <Label key={v} position={[-4.55, -1.7 + v * sc, 0]} size={0.1} color="#64748b" anchorX="right">{String(v)}</Label>)}
      {bars.map(([name, v, c, sub], i) => (
        <group key={name}>
          <Bar3 x={-3.0 + i * 2.05} y0={-1.7} h={v * sc * ease(seg(t, 0.3 + i * 0.5, 1.2 + i * 0.5))} w={0.9} color={c} top={seg(t, 1.2 + i * 0.5, 1.6 + i * 0.5) > 0 ? f1(v) : undefined} bottom={name} sub={sub} />
        </group>
      ))}
      <Label position={[0, -2.55, 0]} size={0.11} color="#475569">{`truth = mean of min(true time, ${STUDY_END}) over the ${q.n} plan-${g} subscribers (we can only know it because the data is simulated)`}</Label>
    </group>
  );
}
export function SurvNaiveMovie() {
  const [g, setG] = useState<'A' | 'B'>('A');
  return (
    <Movie3D key={g} duration={3.6} once onEnd={nextOnEnd(g, startFirst<typeof g>(['A', 'B'], 'A'), setG)} camera={[0, 0, 10.6]} caption={() => 'Mishandling censored rows biases the average down'}
      controls={<Pills label="Plan" opts={['A', 'B'] as const} value={g} set={setG} name={(v) => `plan ${v}`} />}>
      <NaiveScene g={g} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ 2: survival S(t) and hazard h(t) */
const P1: Box = { x0: -4.2, y0: 0.0, w: 8.2, h: 1.9, xr: [0, STUDY_END], yr: [0, 1] };
const P2: Box = { x0: -4.2, y0: -2.15, w: 8.2, h: 1.7, xr: [0, STUDY_END], yr: [0, 0.4] };
function HazardScene() {
  const t = useSceneTime(), cur = ease(seg(t, 0.4, 4.4)) * STUDY_END;
  const rows = KM_ALL.map((q) => ({ t: q.t, S: q.S }));
  const s = survAt(KM_ALL, cur), bi = Math.min(HAZ_BINS.length - 1, Math.floor(cur / 4));
  return (
    <group>
      <Frame b={P1} title="survival S(t): share still subscribed (all 30)"><Axis b={P1} xs={[0, 6, 12, 18, 24]} ys={[0, 0.5, 1]} /></Frame>
      <Poly b={P1} xy={stairCut(rows, cur)} color={VIO} width={2.8} />
      <Line points={[at(P1, cur, 0, 0.03), at(P1, cur, 1, 0.03)]} color={INK} lineWidth={1.2} dashed dashSize={0.06} gapSize={0.05} />
      <mesh position={at(P1, cur, s, 0.07)}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color={VIO} /></mesh>
      <Label position={[mx(P1, cur) + 0.12, my(P1, s) + 0.2, 0.05]} size={0.11} color={VIO} anchorX="left">{`S(${f1(cur)}) = ${f2(s)}`}</Label>
      <Frame b={P2} title="hazard h(t): churn rate among those still subscribed, per month, in 4-month blocks" xl="months since sign-up">
        <Axis b={P2} xs={[0, 6, 12, 18, 24]} ys={[0, 0.2, 0.4]} />
      </Frame>
      {HAZ_BINS.map((bn, i) => (['A', 'B'] as const).map((g, j) => {
        const h = bn[g].h, hh = Math.max(0.005, my(P2, h) - P2.y0) * ease(seg(t, 1.0 + i * 0.3, 1.6 + i * 0.3)), cx = (mx(P2, bn.a) + mx(P2, bn.b)) / 2 + (j ? 0.16 : -0.16);
        return <mesh key={`${i}${g}`} position={[cx, P2.y0 + hh / 2, 0.03]}><boxGeometry args={[0.28, hh, 0.05]} /><meshStandardMaterial color={GC(g)} transparent opacity={i === bi ? 1 : 0.6} /></mesh>;
      }))}
      <Label position={[mx(P2, 20.8), my(P2, 0.34), 0.05]} size={0.1} color={ORG} anchorX="left">plan A</Label>
      <Label position={[mx(P2, 20.8), my(P2, 0.29), 0.05]} size={0.1} color={BLU} anchorX="left">plan B</Label>
      <Head p={[-4.2, 2.62, 0]} lines={[[`h(t) is a rate: churn events / subscriber-months at risk. Averaged over the study: plan A ${f3(H_MEAN.A)}, plan B ${f3(H_MEAN.B)} per month`, INK]]} />
    </group>
  );
}
export const SurvHazardMovie = () => <Movie3D duration={5.2} once camera={[0, 0, 10.6]} caption={() => 'S(t) falls where the hazard is high'}><HazardScene /></Movie3D>;

/* ------------------------------------------------------------------ 3-5: Kaplan-Meier, censor ticks, median, band */
const KB: Box = { x0: -4.6, y0: -1.6, w: 5.3, h: 3.3, xr: [0, STUDY_END], yr: [0, 1] };
function KmScene({ g, phase }: { g: 'A' | 'B'; phase: number }) {
  const t = useSceneTime(), km = KMS[g], subs = g === 'A' ? SA : SB, col = GC(g), R = km.length;
  const k = phase === 0 ? Math.min(R, Math.floor(seg(t, 0.6, 0.6 + 0.65 * R) * (R + 0.999))) : R;
  const used = km.slice(0, k), q = k > 0 ? km[k - 1] : null, prevS = k > 1 ? km[k - 2].S : 1;
  const end = k < R ? km[k].t : STUDY_END;
  const ticks = censTicks(subs, km), med = medianOf(km);
  const band = phase === 2 ? ease(seg(t, 0.5, 1.8)) : 0;
  const colsX = phase === 2 ? [1.35, 2.15, 2.95, 4.05] : [1.35, 2.35, 3.2, 4.15];
  const head = phase === 2 ? ['month', 'S', 'se', '95% range'] : ['month', 'at risk n', 'left d', 'S'];
  return (
    <group>
      <Frame b={KB} title={`plan ${g}: ${subs.length} subscribers, ${km.reduce((a, r) => a + r.d, 0)} churned`} xl="months since sign-up">
        <Axis b={KB} xs={[0, 6, 12, 18, 24]} ys={[0, 0.5, 1]} />
      </Frame>
      {band > 0 && km.map((r, i) => {
        const x1 = i + 1 < km.length ? km[i + 1].t : STUDY_END, xa = mx(KB, r.t), xb = mx(KB, x1), ya = my(KB, r.S - (r.S - r.lo) * band), yb = my(KB, r.S + (r.hi - r.S) * band);
        return <mesh key={i} position={[(xa + xb) / 2, (ya + yb) / 2, 0.01]}><planeGeometry args={[xb - xa, Math.max(0.001, yb - ya)]} /><meshBasicMaterial color={col} transparent opacity={0.22} /></mesh>;
      })}
      {band > 0 && <>
        <Poly b={KB} xy={stairs(km.map((r) => ({ t: r.t, S: r.hi })), STUDY_END).slice(2)} color={col} width={1} />
        <Poly b={KB} xy={stairs(km.map((r) => ({ t: r.t, S: r.lo })), STUDY_END).slice(2)} color={col} width={1} />
      </>}
      <Poly b={KB} xy={stairs(used, end)} color={col} width={3} />
      {phase >= 1 && ticks.map((c, i) => <Tick key={c.id} p={at(KB, c.t, c.S, 0.08)} c={INK} s={ease(seg(t, 0.2 + i * 0.12, 0.6 + i * 0.12))} />)}
      {phase === 1 && med !== null && seg(t, 1.8, 3.0) > 0 && (() => {
        const u = ease(seg(t, 1.8, 3.0));
        return <>
          <Line points={[at(KB, 0, 0.5, 0.06), at(KB, med * u, 0.5, 0.06)]} color={INK} lineWidth={1.6} dashed dashSize={0.07} gapSize={0.05} />
          {u > 0.95 && <Line points={[at(KB, med, 0.5, 0.06), at(KB, med, 0, 0.06)]} color={INK} lineWidth={1.6} dashed dashSize={0.07} gapSize={0.05} />}
          {u > 0.95 && <Label position={[mx(KB, med) + 0.1, my(KB, 0.06), 0.06]} size={0.12} color={INK} anchorX="left">{`median ${f1(med)} months`}</Label>}
        </>;
      })()}
      {phase === 0 && q && <Head p={[-4.7, 2.5, 0]} lines={[[`month ${f1(q.t)}: ${q.n} still at risk, ${q.d} churned`, INK], [`S = ${f3(prevS)} × (1 − ${q.d}/${q.n}) = ${f3(q.S)}`, col]]} />}
      {phase === 0 && !q && <Head p={[-4.7, 2.5, 0]} lines={[['start: everyone is still subscribed, S = 1', INK]]} />}
      {phase === 1 && <Head p={[-4.7, 2.5, 0]} lines={[[`+ marks a censored subscriber: the curve does not drop, they just leave the at-risk count`, INK], [med !== null ? `median = first time S ≤ 0.5 = ${f1(med)} months` : 'S never reaches 0.5 within the study: median not reached', col]]} />}
      {phase === 2 && <Head p={[-4.7, 2.5, 0]} lines={[['band = S ± 1.96 × se, with se = S × √( Σ d / (n (n − d)) )  (Greenwood)', INK], [`at month 6: S = ${f2(survAt(km, 6))}, 95% range ${f2(bandAt(km, 6).lo)} to ${f2(bandAt(km, 6).hi)}`, col]]} />}
      {colsX.map((x, i) => <Label key={head[i]} position={[x, 2.25, 0]} size={0.1} color="#334155">{head[i]}</Label>)}
      {(phase === 0 ? used : km).map((r: KMRow, i) => {
        const y = 1.98 - i * 0.27, last = phase === 0 && i === k - 1, cells = phase === 2 ? [f1(r.t), f2(r.S), f2(r.se), `${f2(r.lo)}–${f2(r.hi)}`] : [f1(r.t), String(r.n), String(r.d), f3(r.S)];
        return (
          <group key={r.t}>
            {last && <mesh position={[2.75, y, -0.01]}><planeGeometry args={[3.5, 0.26]} /><meshBasicMaterial color="#fef3c7" /></mesh>}
            {cells.map((c, j) => <Label key={j} position={[colsX[j], y, 0]} size={0.1} color={last ? INK : '#475569'}>{c}</Label>)}
          </group>
        );
      })}
    </group>
  );
}
const KM_DUR = (g: 'A' | 'B', phase: number) => (phase === 0 ? 1.4 + 0.65 * KMS[g].length : phase === 1 ? 3.6 : 2.6);
const KM_CAP = ['Kaplan-Meier: multiply by (1 − d/n) at each churn time', 'Censored subscribers leave the at-risk count; read the median at 0.5', 'Greenwood band: wide where few remain'];
export function SurvKmMovie({ phase }: { phase: number }) {
  const [g, setG] = useState<'A' | 'B'>('A');
  return (
    <Movie3D key={`${g}${phase}`} duration={KM_DUR(g, phase)} once onEnd={nextOnEnd<'A' | 'B'>(g, ['A', 'B'], setG)} camera={[0, 0, 10.6]} caption={() => KM_CAP[phase]}
      controls={<Pills label="Plan" opts={['A', 'B'] as const} value={g} set={setG} name={(v) => `plan ${v}`} />}>
      <KmScene g={g} phase={phase} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ 6: log-rank test */
const LB: Box = { x0: -4.7, y0: -1.5, w: 4.6, h: 3.1, xr: [0, STUDY_END], yr: [0, 1] };
function LogrankScene() {
  const t = useSceneTime(), showRows = Math.min(6, Math.floor(seg(t, 0.4, 3.0) * 6.99)), fin = ease(seg(t, 3.4, 4.6));
  const rows = LOGRANK.rows.slice(0, 6), maxV = Math.max(LOGRANK.O_A, LOGRANK.E_A, LOGRANK.O_B, LOGRANK.E_B), sc = 1.5 / maxV;
  const bars: [string, number, string][] = [['A obs.', LOGRANK.O_A, ORG], ['A exp.', LOGRANK.E_A, '#fdba74'], ['B obs.', LOGRANK.O_B, BLU], ['B exp.', LOGRANK.E_B, '#93c5fd']];
  return (
    <group>
      <Frame b={LB} title="both curves" xl="months since sign-up"><Axis b={LB} xs={[0, 6, 12, 18, 24]} ys={[0, 0.5, 1]} /></Frame>
      <Poly b={LB} xy={stairs(KM_A, STUDY_END)} color={ORG} width={2.8} />
      <Poly b={LB} xy={stairs(KM_B, STUDY_END)} color={BLU} width={2.8} />
      <Label position={[mx(LB, 3), my(LB, 0.08), 0.05]} size={0.11} color={ORG}>plan A</Label>
      <Label position={[mx(LB, 21), my(LB, 0.62), 0.05]} size={0.11} color={BLU}>plan B</Label>
      {['month', 'at risk', 'plan B at risk', 'churned', 'E for B'].map((h, i) => <Label key={h} position={[[0.9, 1.9, 3.3, 4.7, 5.8][i], 2.35, 0]} size={0.09} color="#334155">{h}</Label>)}
      {rows.slice(0, showRows).map((r, i) => {
        const y = 2.1 - i * 0.27, cells = [f1(r.t), String(r.n), String(r.nB), String(r.d), f3(r.E_B)];
        return <group key={r.t}>{cells.map((c, j) => <Label key={j} position={[[0.9, 1.9, 3.3, 4.7, 5.8][j], y, 0]} size={0.1} color="#475569">{c}</Label>)}</group>;
      })}
      {showRows >= 6 && <Label position={[3.2, 0.3, 0]} size={0.1} color="#64748b">{`… ${LOGRANK.rows.length - 6} more churn times: E for B = d × (plan B at risk) / (at risk)`}</Label>}
      {bars.map(([name, v, c], i) => <Bar3 key={name} x={1.0 + i * 1.1} y0={-1.5} h={v * sc * fin} w={0.7} color={c} top={fin > 0.9 ? f1(v) : undefined} bottom={name} />)}
      {fin > 0.9 && <Head p={[-4.7, 2.5, 0]} lines={[[`χ² = (O_B − E_B)² / Var = (${LOGRANK.O_B} − ${f2(LOGRANK.E_B)})² / ${f2(LOGRANK.V)} = ${f2(LOGRANK.chi2)}  →  p = ${f3(LOGRANK.p)}`, INK]]} />}
    </group>
  );
}
export const SurvLogrankMovie = () => <Movie3D duration={5.4} once camera={[0, 0, 10.6]} caption={() => 'Log-rank: observed against expected churn'}><LogrankScene /></Movie3D>;

/* ------------------------------------------------------------------ 7: Nelson-Aalen cumulative hazard */
const NAMAX = Math.ceil(Math.max(NA.A[NA.A.length - 1].H, NA.B[NA.B.length - 1].H) * 2) / 2 + 0.5;
const NB: Box = { x0: -4.4, y0: -1.7, w: 5.6, h: 3.4, xr: [0, STUDY_END], yr: [0, NAMAX] };
function NaScene() {
  const t = useSceneTime(), cut = ease(seg(t, 0.4, 3.0)) * STUDY_END;
  const pts = (na: { t: number; H: number }[]): [number, number][] => {
    const out: [number, number][] = [[0, 0]]; let prev = 0;
    for (const q of na) { if (q.t > cut) break; out.push([q.t, prev], [q.t, q.H]); prev = q.H; }
    out.push([cut, prev]);
    return out;
  };
  const show = seg(t, 3.0, 3.8);
  return (
    <group>
      <Frame b={NB} title="cumulative hazard H(t) = sum of d / n over churn times" xl="months since sign-up"><Axis b={NB} xs={[0, 6, 12, 18, 24]} ys={[0, 1, 2, 3]} /></Frame>
      <Poly b={NB} xy={pts(NA.A)} color={ORG} width={2.8} />
      <Poly b={NB} xy={pts(NA.B)} color={BLU} width={2.8} />
      {show > 0 && (['A', 'B'] as const).map((g) => <Line key={g} points={[at(NB, 0, 0, 0.03), at(NB, Math.min(STUDY_END, NAMAX / H_MEAN[g]), Math.min(NAMAX, STUDY_END * H_MEAN[g]), 0.03)]} color={GC(g)} lineWidth={1.2} dashed dashSize={0.07} gapSize={0.05} />)}
      <Head p={[1.6, 1.6, 0]} lines={[
        ['slope of H = the hazard', INK],
        [`plan A: ${f3(H_MEAN.A)} per month (dashed line)`, ORG],
        [`plan B: ${f3(H_MEAN.B)} per month`, BLU],
        ['', INK],
        ['link to Kaplan-Meier: S ≈ e^(−H)', VIO],
        [`month 12, plan A: H = ${f2(NA12.A)}, −ln S = ${f2(NA12.negLogA)}`, ORG],
        [`month 12, plan B: H = ${f2(NA12.B)}, −ln S = ${f2(NA12.negLogB)}`, BLU],
      ]} />
    </group>
  );
}
export const SurvNaMovie = () => <Movie3D duration={4.4} once camera={[0, 0, 10.6]} caption={() => 'Nelson-Aalen: add up the churn rate over time'}><NaScene /></Movie3D>;

/* ------------------------------------------------------------------ 8-9: Cox model */
const CB: Box = { x0: -4.5, y0: -1.6, w: 4.4, h: 3.2, xr: [-3, 0.5], yr: [-1.5, 0.5] };
const heatF = (bp: number, bu: number) => 0.5 + 0.5 * Math.exp(-(COX.ll - llAt(bp, bu)) / 3);
const FB: Box = { x0: -1.3, y0: -0.95, w: 4.8, h: 2.1, xr: [Math.log(0.05), Math.log(2)], yr: [0, 1] };
function CoxScene({ phase }: { phase: number }) {
  const t = useSceneTime(), S = COX.steps.length - 1;
  if (phase === 1) {
    const rows = [{ name: 'plan B vs plan A', y: 0.7, term: PLAN, c: BLU }, { name: `logins, +1 SD (${f1(LOGIN_SD)} per week)`, y: -0.3, term: USE, c: GRN }];
    const u = ease(seg(t, 0.3, 1.5));
    return (
      <group>
        <Frame b={FB} title="hazard ratio with 95% interval (log scale)"><Axis b={FB} xs={[Math.log(0.1), Math.log(0.25), Math.log(0.5), 0, Math.log(2)]} ys={[]} xFmt={(v) => f2(Math.exp(v)).replace(/0$/, '')} /></Frame>
        <Line points={[[mx(FB, 0), FB.y0, 0.02], [mx(FB, 0), FB.y0 + FB.h, 0.02]]} color={INK} lineWidth={1.4} dashed dashSize={0.07} gapSize={0.05} />
        <Label position={[mx(FB, 0) + 0.1, FB.y0 + FB.h - 0.1, 0.02]} size={0.1} color={INK} anchorX="left">HR = 1: no effect</Label>
        {rows.map((r) => (
          <group key={r.name}>
            <Label position={[-4.7, r.y, 0]} size={0.11} color={INK} anchorX="left">{r.name}</Label>
            <Line points={[[mx(FB, Math.log(r.term.lo)), r.y, 0.05], [mx(FB, Math.log(r.term.lo) + (Math.log(r.term.hi) - Math.log(r.term.lo)) * u), r.y, 0.05]]} color={r.c} lineWidth={3} />
            <mesh position={[mx(FB, Math.log(r.term.hr)), r.y, 0.08]} scale={u}><sphereGeometry args={[0.1, 14, 12]} /><meshStandardMaterial color={r.c} /></mesh>
            {u > 0.95 && <Label position={[mx(FB, Math.log(2)) + 0.1, r.y, 0]} size={0.1} color={r.c} anchorX="left">{`${f2(r.term.hr)} (${f2(r.term.lo)}–${f2(r.term.hi)})`}</Label>}
          </group>
        ))}
        <Head p={[-4.7, -1.55, 0]} lines={[
          [`plan B: e^β = e^${f2(PLAN.beta)} = ${f2(PLAN.hr)}, p = ${f3(PLAN.p)}: at any moment a plan-B subscriber churns at ${f2(PLAN.hr)}× the rate of a plan-A one`, BLU],
          [`logins: e^β = ${f2(USE.hr)} per extra ${f1(LOGIN_SD)} logins a week, p = ${f3(USE.p)}: each step up cuts the churn rate by ${Math.round((1 - USE.hr) * 100)}%`, GRN],
          [`whole model vs no covariates: likelihood-ratio χ² = ${f2(COX.lrChi2)} on 2 df`, INK],
        ]} />
      </group>
    );
  }
  const k = Math.min(S, Math.floor(seg(t, 0.6, 0.6 + 0.9 * S) * (S + 0.999)));
  const shown = COX.steps.slice(0, k + 1), cur = COX.steps[k];
  const colsX = [1.0, 1.85, 2.95, 4.15];
  return (
    <group>
      <Frame b={CB} title="log partial likelihood (bright = higher)" xl="β plan B" yl="β logins">
        <Axis b={CB} xs={[-3, -2, -1, 0]} ys={[-1, 0]} />
      </Frame>
      <Heat b={CB} f={heatF} res={40} />
      {shown.length > 1 && <Line points={shown.map((s) => at(CB, s.beta[0], s.beta[1], 0.05))} color={INK} lineWidth={2} />}
      {shown.map((s) => (
        <group key={s.iter}>
          <mesh position={at(CB, s.beta[0], s.beta[1], 0.07)}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color={s.iter === k ? RED : INK} /></mesh>
          <Label position={[at(CB, s.beta[0], s.beta[1])[0] + 0.12, at(CB, s.beta[0], s.beta[1])[1] + 0.12, 0.08]} size={0.1} color={INK}>{String(s.iter)}</Label>
        </group>
      ))}
      <Head p={[-4.7, 2.5, 0]} lines={[['Newton step: β ← β + I⁻¹ U   (U = slope of the log-likelihood, I = its curvature)', INK], [k > 0 ? `step ${k}: log-likelihood ${f3(COX.steps[k - 1].ll)} → ${f3(cur.ll)}` : `start at β = 0: log-likelihood ${f3(cur.ll)}`, VIO]]} />
      {['step', 'β plan B', 'β logins', 'log-lik'].map((h, i) => <Label key={h} position={[colsX[i], 1.75, 0]} size={0.1} color="#334155">{h}</Label>)}
      {shown.map((s, i) => {
        const y = 1.45 - i * 0.28, cells = [String(s.iter), f3(s.beta[0]), f3(s.beta[1]), f3(s.ll)];
        return <group key={s.iter}>{i === k && <mesh position={[2.6, y, -0.01]}><planeGeometry args={[3.5, 0.25]} /><meshBasicMaterial color="#fef3c7" /></mesh>}{cells.map((c, j) => <Label key={j} position={[colsX[j], y, 0]} size={0.1} color={INK}>{c}</Label>)}</group>;
      })}
      {k === S && <Head p={[0.6, -0.55, 0]} lines={[[`converged: β plan B = ${f3(PLAN.beta)} (se ${f3(PLAN.se)})`, BLU], [`β logins = ${f3(USE.beta)} (se ${f3(USE.se)})`, GRN], [`se = square root of the diagonal of I⁻¹`, '#475569']]} />}
    </group>
  );
}
const COX_DUR = [1.6 + 0.9 * (COX.steps.length - 1), 3.4];
const COX_CAP = ['Cox: Newton steps climb the partial likelihood to its top', 'Hazard ratio = e^β, with a confidence interval'];
export const SurvCoxMovie = ({ phase }: { phase: number }) => <Movie3D key={phase} duration={COX_DUR[phase]} once camera={[0, 0, 10.6]} caption={() => COX_CAP[phase]}><CoxScene phase={phase} /></Movie3D>;

/* ------------------------------------------------------------------ 10: checking proportional hazards */
const LLs = LOGLOG.flatMap((l) => l.pts.map((p) => p.v));
const LLB: Box = { x0: -4.6, y0: -1.5, w: 4.1, h: 3.0, xr: [0.5, 2.7], yr: [Math.floor(Math.min(...LLs) - 0.3), Math.ceil(Math.max(...LLs) + 0.3)] };
const SMAX = Math.ceil(Math.max(...SCHOEN.map((q) => q.t)));
const SB_: Box = { x0: 0.7, y0: -1.5, w: 4.0, h: 3.0, xr: [0, SMAX], yr: [-1, 1] };
function PhScene() {
  const t = useSceneTime(), u = ease(seg(t, 0.4, 2.0)), v = ease(seg(t, 2.0, 3.4));
  return (
    <group>
      <Frame b={LLB} title="log(−log S) against log(months)" xl="log months"><Axis b={LLB} xs={[1, 2]} ys={[LLB.yr[0], LLB.yr[1]]} /></Frame>
      {LOGLOG.map((l) => (
        <group key={l.g}>
          <Poly b={LLB} xy={l.pts.slice(0, Math.max(1, Math.ceil(l.pts.length * u))).map((p) => [p.lt, p.v] as [number, number])} color={GC(l.g)} width={2.6} />
          {l.pts.slice(0, Math.ceil(l.pts.length * u)).map((p) => <mesh key={p.t} position={at(LLB, p.lt, p.v, 0.06)}><sphereGeometry args={[0.055, 10, 8]} /><meshStandardMaterial color={GC(l.g)} /></mesh>)}
        </group>
      ))}
      <Frame b={SB_} title="Schoenfeld residuals of plan B, by churn time" xl="months"><Axis b={SB_} xs={[0, 6, 12]} ys={[-1, 0, 1]} /></Frame>
      <Line points={[at(SB_, 0, 0, 0.01), at(SB_, SMAX, 0, 0.01)]} color="#94a3b8" lineWidth={1} />
      {SCHOEN.map((q, i) => <mesh key={i} position={at(SB_, q.t, q.r, 0.06)} scale={ease(seg(t, 2.0 + i * 0.05, 2.3 + i * 0.05))}><sphereGeometry args={[0.06, 10, 8]} /><meshStandardMaterial color={q.r > 0 ? BLU : ORG} /></mesh>)}
      {v > 0 && <Line points={[at(SB_, 0, SCHOEN_TREND.intercept, 0.07), at(SB_, SMAX * v, SCHOEN_TREND.intercept + SCHOEN_TREND.slope * SMAX * v, 0.07)]} color={RED} lineWidth={2} />}
      <Head p={[-4.7, 2.5, 0]} lines={[
        [`left: the two lines keep a steady gap (${f2(LL_GAP_RANGE[0])} to ${f2(LL_GAP_RANGE[1])}, mean ${f2(LL_GAP_MEAN)}; log of the hazard ratio ≈ ${f2(COX_PLAN.beta[0])}) → parallel`, INK],
        [`right: residuals show no trend with time: correlation ${f2(SCHOEN_TREND.r)} over ${SCHOEN_TREND.n} churns, p ≈ ${f2(SCHOEN_TREND.p)} → proportional hazards holds`, INK],
      ]} />
    </group>
  );
}
export const SurvPhMovie = () => <Movie3D duration={4.2} once camera={[0, 0, 10.6]} caption={() => 'Parallel curves, flat residuals: constant hazard ratio'}><PhScene /></Movie3D>;

/* ------------------------------------------------------------------ 11: predict a new subscriber */
const PB: Box = { x0: -4.6, y0: -1.6, w: 5.4, h: 3.3, xr: [0, STUDY_END], yr: [0, 1] };
const REF = predictCurve(0, 0).map((q) => ({ t: q.t, S: q.S }));
function PredScene({ k }: { k: number }) {
  const t = useSceneTime(), sc = SCENARIOS[k], cut = ease(seg(t, 0.3, 2.0)) * STUDY_END;
  const curve = sc.curve.map((q) => ({ t: q.t, S: q.S }));
  return (
    <group>
      <Frame b={PB} title="predicted survival curve for the new subscriber" xl="months since sign-up"><Axis b={PB} xs={[0, 6, 12, 18, 24]} ys={[0, 0.5, 1]} /></Frame>
      <Poly b={PB} xy={stairCut(REF.slice(1), cut)} color="#94a3b8" width={2} />
      <Poly b={PB} xy={stairCut(curve.slice(1), cut)} color={VIO} width={3.2} />
      <Label position={[mx(PB, 15), my(PB, 0.1), 0.05]} size={0.1} color="#64748b">grey: plan A, average logins (baseline)</Label>
      <Head p={[1.15, 1.9, 0]} lines={[
        [sc.label, VIO],
        [`score β·x = ${f2(PLAN.beta)}·${sc.b} + ${f2(USE.beta)}·${f2(sc.z)} = ${f2(sc.risk)}`, INK],
        [`hazard = baseline × e^${f2(sc.risk)} = ${f2(sc.hrVsAvgA)}×`, INK],
        ['S(t) = exp(−H₀(t) · e^score)', '#475569'],
        ['', INK],
        [`S(6) = ${f2(sc.s6)}`, VIO], [`S(12) = ${f2(sc.s12)}`, VIO], [`S(24) = ${f2(sc.s24)}`, VIO],
        [sc.median === null ? 'median: not reached in 24 months' : `median ≈ ${f1(sc.median)} months`, INK],
      ]} />
    </group>
  );
}
export function SurvPredMovie() {
  const [k, setK] = useState<0 | 1 | 2>(SCENARIOS.indexOf(EXAMPLE_NEW) as 0 | 1 | 2);
  return (
    <Movie3D key={k} duration={3.0} once onEnd={nextOnEnd<0 | 1 | 2>(k, [0, 1, 2], setK)} camera={[0, 0, 10.6]} caption={() => 'Cox gives a whole survival curve for a new subscriber'}
      controls={<Pills label="New subscriber" opts={[0, 1, 2] as const} value={k} set={setK} name={(v) => SCENARIOS[v].label} />}>
      <PredScene k={k} />
    </Movie3D>
  );
}

/* ------------------------------------------------------------------ 12: concordance index */
function CScene() {
  const t = useSceneTime(), tot = C_FULL.total, bw = 3.9, x0 = 0.8;
  const parts: [string, number, string][] = [['right order', C_FULL.conc, GRN], ['tied', C_FULL.tied, AMB], ['wrong order', C_FULL.disc, RED]];
  let acc = 0;
  const cs: [string, number, string][] = [['full model', C_FULL.c, VIO], ['plan only', C_PLAN.c, BLU], ['logins only', C_USE.c, GRN], ['coin flip', 0.5, GRY]];
  return (
    <group>
      <Label position={[-4.7, 2.5, 0]} size={0.12} color={INK} anchorX="left">a comparable pair: one subscriber churned earlier than the other was seen</Label>
      {PAIR_SAMPLE.map((p, i) => {
        const y = 2.05 - i * 0.32, show = seg(t, 0.3 + i * 0.35, 0.7 + i * 0.35), col = p.ok === 'concordant' ? GRN : p.ok === 'tied' ? AMB : RED;
        return show > 0 ? (
          <group key={i}>
            <Label position={[-4.7, y, 0]} size={0.1} color="#334155" anchorX="left">{`churn at ${f1(p.i.time)} vs seen to ${f1(p.j.time)}`}</Label>
            <Label position={[-1.6, y, 0]} size={0.1} color="#475569" anchorX="left">{`score ${f2(p.ri)} vs ${f2(p.rj)}`}</Label>
            <Label position={[0.6, y, 0]} size={0.1} color={col} anchorX="left">{p.ok === 'concordant' ? 'riskier first: right' : p.ok === 'tied' ? 'tie' : 'wrong'}</Label>
          </group>
        ) : null;
      })}
      <Label position={[-4.7, -0.1, 0]} size={0.11} color="#334155" anchorX="left">{`all ${tot} comparable pairs (of ${(N * (N - 1)) / 2} possible):`}</Label>
      {parts.map(([name, v, c]) => {
        const w = (v / tot) * bw * ease(seg(t, 2.6, 3.6)), x = x0 + acc; acc += (v / tot) * bw;
        return (
          <group key={name}>
            <mesh position={[x + w / 2, -0.55, 0.02]}><boxGeometry args={[Math.max(0.001, w), 0.3, 0.05]} /><meshStandardMaterial color={c} /></mesh>
            <Label position={[x + (v / tot) * bw / 2, -0.9, 0]} size={0.09} color={c}>{`${name} ${v}`}</Label>
          </group>
        );
      })}
      <Label position={[0.8, -0.15, 0]} size={0.1} color="#334155" anchorX="left">stack of all pairs</Label>
      <Line points={[[-4.7, -1.2, 0], [4.7, -1.2, 0]]} color="#e2e8f0" lineWidth={1} />
      {cs.map(([name, v, c], i) => <Bar3 key={name} x={-3.4 + i * 2.2} y0={-2.35} h={v * 1.0 * ease(seg(t, 3.4 + i * 0.3, 4.2 + i * 0.3))} w={0.7} color={c} top={seg(t, 4.2 + i * 0.3, 4.5 + i * 0.3) > 0 ? f3(v) : undefined} bottom={name} />)}
      <Label position={[0.9, -1.45, 0]} size={0.1} color="#334155" anchorX="left">{`C = (right + ½ tied) / pairs = (${C_FULL.conc} + ${C_FULL.tied / 2}) / ${tot} = ${f3(C_FULL.c)}  (on these 30, so optimistic)`}</Label>
    </group>
  );
}
export const SurvCindexMovie = () => <Movie3D duration={6.2} once camera={[0, 0, 10.6]} fit={8.4} caption={() => 'C-index: does the model rank who churns first?'}><CScene /></Movie3D>;

/* ------------------------------------------------------------------ 13: ML extensions */
function MlScene() {
  const t = useSceneTime();
  const cards: { x: number; title: string; l1: string; l2: string; l3: string; c: string }[] = [
    { x: -4.6, title: 'Cox model', l1: 'log hazard = β · x', l2: 'a straight line in the features', l3: 'easy to explain; our fit above', c: VIO },
    { x: 0.0, title: 'Random survival forest', l1: 'many trees, each split on features', l2: 'a leaf keeps its own survival curve', l3: 'average the curves; no PH needed', c: GRN },
    { x: 4.6, title: 'DeepSurv', l1: 'a neural net replaces β · x', l2: 'same partial-likelihood loss', l3: 'can learn curved effects', c: AMB },
  ];
  return (
    <group>
      {cards.map((c, i) => {
        const u = ease(seg(t, 0.3 + i * 0.8, 1.1 + i * 0.8));
        return (
          <group key={c.title} position={[c.x, 0.5, 0]} scale={u}>
            <mesh><boxGeometry args={[4.3, 2.2, 0.15]} /><meshStandardMaterial color="#f8fafc" /><Edges color={c.c} /></mesh>
            <Label position={[0, 0.8, 0.1]} size={0.13} color={c.c}>{c.title}</Label>
            <Label position={[0, 0.2, 0.1]} size={0.1} color={INK}>{c.l1}</Label>
            <Label position={[0, -0.2, 0.1]} size={0.1} color="#475569">{c.l2}</Label>
            <Label position={[0, -0.6, 0.1]} size={0.1} color="#475569">{c.l3}</Label>
          </group>
        );
      })}
      {[-1.5, 1.5].map((x) => <Line key={x} points={[[x - 0.1, 0.5, 0], [x + 0.1, 0.5, 0]]} color="#94a3b8" lineWidth={2} />)}
      <Label position={[0, -1.15, 0]} size={0.115} color={INK}>{`same data, same censoring rules, same yardstick: the C-index (our Cox model: ${f3(C_FULL.c)})`}</Label>
      <Label position={[0, -1.6, 0]} size={0.1} color="#475569">{`a one-split survival tree on plan alone gives exactly the two Kaplan-Meier curves (medians ${MED.A === null ? 'n/a' : f1(MED.A)} and ${MED.B === null ? 'n/a' : f1(MED.B)} months)`}</Label>
      <Label position={[0, -2.0, 0]} size={0.1} color="#475569">{`more flexible models need more events than our ${N_EVENTS}; with few events a Cox model is usually the better choice`}</Label>
    </group>
  );
}
export const SurvMlMovie = () => <Movie3D duration={3.4} once camera={[0, 0, 10.6]} fit={8.4} caption={() => 'When the straight-line hazard is too simple'}><MlScene /></Movie3D>;
