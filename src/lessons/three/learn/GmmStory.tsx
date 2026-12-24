/**
 * Gaussian mixtures (EM) and spectral clustering as ONE continuous story (gmmStoryData.ts), like ClusterStory / BayesStory.
 *  0 90 delivery trips → 1 they fly onto a distance / minutes plot → 2 k-means: hard, round clusters vs three stretched
 *  routes → 3 one Gaussian component: mean, ellipse, weight → 4 EM round by round (E-step colours, M-step ellipses morph)
 *  → 5 soft assignments and the trips the model is unsure about.
 * Plus stand-alone movies: log-likelihood per round, covariance types, BIC / AIC for choosing k, density / anomalies /
 * new samples, spectral clustering on crescents and rings (graph, matrix, eigenvectors, k-means, back), the eigengap,
 * and k-means vs GMM vs spectral on all three datasets.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, FrameClear as Frame, Heat, mx, my, Pills, type Box } from './ml1Plot';
import {
  ALL_DS, ANOM_IDS, BY_K, BY_TYPE, CHECKPOINTS, COMPARE, COMP_SHAPE, COV_NAME, COV_TYPES, DENS_PEAK, DS_BY_KEY, ellipse, FIT, FOCUS,
  GAP_KEYS, GAP_NAME, ITS, K, KM, KM_RADIUS, KM_WRONG, KS, LL, METHODS, METHOD_NAME, N, NIT, NN_K, NSHOW, PROBE_ODD, PROBE_TYPICAL,
  PTS, SAMPLES, SCALE, SPEC, SPEC_KEYS, TRIPS, TRUTH, UNSURE, UNSURE_T, density, mixParams, typeOf, type CovType, type Cov, type P, type Params,
} from './gmmStoryData';

const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', SLATE = '#64748b', RED = '#dc2626';
export const PAL = ['#2563eb', '#ea580c', '#16a34a', '#7c3aed', '#db2777', '#0891b2'];
const CNAME = ['blue', 'orange', 'green'];
const RGB = PAL.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const GREY_RGB = [148, 163, 184];
const rgbHex = (c: number[]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const respRgb = (r: number[]) => [0, 1, 2].map((ch) => r.reduce((s, p, k) => s + p * RGB[k][ch], 0));
const mixRgb = (a: number[], b: number[], u: number) => a.map((v, i) => v + (b[i] - v) * u);
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const pc = (v: number) => `${Math.round(v * 100)}%`;

/* the main square plot: distance across, minutes up, both in scaled units (ticks are written in km and minutes) */
const BZ: Box = { x0: 0.4, y0: -1.9, w: 3.7, h: 3.7, xr: [-3, 3], yr: [-3, 3] };
const clampTo = (b: Box, p: P): P => [Math.max(b.xr[0], Math.min(b.xr[1], p[0])), Math.max(b.yr[0], Math.min(b.yr[1], p[1]))];
const ap = (b: Box, p: P, z = 0.06): Vec3 => { const q = clampTo(b, p); return at(b, q[0], q[1], z) as Vec3; };
const zp = (p: P, z = 0.06) => ap(BZ, p, z);
const gridC = (i: number): Vec3 => [-4.5 + (i % 15) * 0.64, 1.45 - Math.floor(i / 15) * 0.62, 0];

const Readout = ({ lines, p = [-4.8, 1.75, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.28, 0]} size={0.118} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Ring = ({ p, color = INK, r = 0.14 }: { p: Vec3; color?: string; r?: number }) => (
  <mesh position={[p[0], p[1], 0.07]}><torusGeometry args={[r, 0.018, 8, 32]} /><meshBasicMaterial color={color} /></mesh>
);
const Centroid = ({ p, color = INK, s = 1 }: { p: Vec3; color?: string; s?: number }) => (
  <group position={[p[0], p[1], 0.1]} scale={s}>
    <mesh><octahedronGeometry args={[0.15]} /><meshStandardMaterial color={color} /></mesh>
    <mesh><torusGeometry args={[0.21, 0.02, 8, 28]} /><meshBasicMaterial color={INK} /></mesh>
  </group>
);
const Dot = ({ p, color, r = 0.07, s = 1 }: { p: Vec3; color: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={color} /></mesh>
);
const Ell = ({ b = BZ, mu, cov, k, color, width = 2.2, dashed = false, grow = 1 }: { b?: Box; mu: P; cov: Cov; k: number; color: string; width?: number; dashed?: boolean; grow?: number }) => (
  <Line points={ellipse(mu, cov, k * grow).map((q) => ap(b, q, 0.08))} color={color} lineWidth={width} dashed={dashed} dashSize={0.07} gapSize={0.05} />
);
const KM_TICKS = [20, 40, 60, 80], MIN_TICKS = [20, 40, 60, 80, 100];
function PlotFrame({ title, b = BZ, ticks = true }: { title?: string; b?: Box; ticks?: boolean }) {
  return (
    <Frame b={b} title={title}>
      {ticks && KM_TICKS.map((v) => { const z = (v - SCALE.mk) / SCALE.sk; return z > b.xr[0] && z < b.xr[1] ? <Label key={`x${v}`} position={[mx(b, z), b.y0 - 0.12, 0]} size={0.09} color="#64748b">{String(v)}</Label> : null; })}
      {ticks && MIN_TICKS.map((v) => { const z = (v - SCALE.mm) / SCALE.sm; return z > b.yr[0] && z < b.yr[1] ? <Label key={`y${v}`} position={[b.x0 - 0.08, my(b, z), 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label> : null; })}
      {ticks && <Label position={[b.x0 + b.w / 2, b.y0 - 0.55, 0]} size={0.11} color="#475569">distance (km)</Label>}
      {ticks && <Label position={[b.x0 - 0.1, b.y0 + b.h + 0.2, 0]} size={0.11} color="#475569" anchorX="right">minutes</Label>}
    </Frame>
  );
}
function TripGlyph({ p, dot = 0, text }: { p: Vec3; dot?: number; text?: string }) {
  const s = 0.36 * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.2, 0]}><boxGeometry args={[0.95, 0.4, 0.4]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
          <mesh position={[0.2, 0.52, 0]}><boxGeometry args={[0.5, 0.26, 0.36]} /><meshStandardMaterial color="#94a3b8" /></mesh>
          <mesh position={[-0.28, 0, 0.2]}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#475569" /></mesh>
          <mesh position={[0.28, 0, 0.2]}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#475569" /></mesh>
        </group>
      )}
      {dot > 0 && <mesh scale={dot} position={[0, 0, 0.02]}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color={GREY} /></mesh>}
      {text && dot < 0.5 && <Label position={[0, -0.2, 0.05]} size={0.078} color={INK}>{text}</Label>}
    </group>
  );
}
/** the three probabilities of one trip as three bars, with the colour names below */
function ProbBars({ probs, base = [-4.1, -0.35, 0], show = 1 }: { probs: number[]; base?: Vec3; show?: number }) {
  return (
    <group position={base}>
      {probs.map((p, c) => <Bar3 key={c} x={c * 0.8} y0={0} h={Math.max(0.03, p * 0.85 * show)} w={0.46} color={PAL[c]} top={show > 0.6 ? pc(p) : undefined} bottom={CNAME[c]} />)}
    </group>
  );
}

const CAPS = [
  `${N} delivery trips: distance and minutes, no labels`, 'The trips become points on a distance / minutes plot', 'k-means: hard, round clusters against three stretched routes',
  'One Gaussian component: a mean, a tilted ellipse and a weight', 'EM: colour each trip by its probabilities, then refit every ellipse', 'Soft assignments: trips between two routes keep a mixed colour',
];
const T_IT = 3.8, T_INIT = 0.9, T_FF = 2.6;
const EM_DUR = T_INIT + NSHOW * T_IT + T_FF + 1.0;
const DUR = [2.6, 3.8, 5.8, 8.2, EM_DUR, 5.6];

const LLMIN = Math.floor(Math.min(...LL) / 20) * 20, LLMAX = Math.ceil(Math.max(...LL) / 20) * 20;
const CB: Box = { x0: -4.7, y0: -2.05, w: 3.4, h: 0.85, xr: [0.5, NIT + 0.5], yr: [LLMIN, LLMAX] };

function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const plotIn = phase === 1 ? ease(seg(t, 0.8, 1.6)) : phase > 1 ? 1 : 0;
  const u1 = phase === 1 ? ease(seg(t, 1.0, 3.0)) : phase > 1 ? 1 : 0;

  /* phase 2: k-means colours */
  const toTruth = phase === 2 ? ease(seg(t, 0.4, 1.2)) : 0, toKm = phase === 2 ? ease(seg(t, 2.0, 3.0)) : phase > 2 ? 1 : 0;
  const circles = phase === 2 ? ease(seg(t, 3.0, 3.8)) : 0, wrongs = phase === 2 ? seg(t, 4.0, 4.6) : 0;

  /* phase 3: one component at a time */
  const T_C = 2.3, cIdx = phase === 3 ? Math.max(0, Math.min(2, Math.floor((t - 0.3) / T_C))) : 0, cT = t - 0.3 - cIdx * T_C;

  /* phase 4: EM */
  const jj = phase === 4 ? Math.max(0, Math.min(NSHOW - 1, Math.floor((t - T_INIT) / T_IT))) : 0, lt = t - T_INIT - jj * T_IT;
  const inFF = phase === 4 && t >= T_INIT + NSHOW * T_IT;
  const uFF = inFF ? ease(seg(t, T_INIT + NSHOW * T_IT, T_INIT + NSHOW * T_IT + 2.0)) : 0;
  const emParams: Params = phase === 4
    ? (t < T_INIT ? ITS[0].params : inFF ? mixParams(ITS[NSHOW].params, FIT.params, uFF) : lt < 2.0 ? ITS[jj].params : mixParams(ITS[jj].params, ITS[jj].next, ease(seg(lt, 2.0, 3.4))))
    : FIT.params;
  const emGrow = phase === 4 ? ease(seg(t, 0.1, 0.9)) : 1;
  const emRgb = (i: number): number[] => {
    if (t < T_INIT) return GREY_RGB;
    if (inFF) return mixRgb(respRgb(ITS[NSHOW - 1].resp[i]), respRgb(FIT.resp[i]), uFF);
    const prev = jj === 0 ? GREY_RGB : respRgb(ITS[jj - 1].resp[i]);
    return mixRgb(prev, respRgb(ITS[jj].resp[i]), ease(seg(lt, 0.2, 1.3)));
  };
  const probs = inFF
    ? mixRgb(ITS[NSHOW - 1].resp[FOCUS], FIT.resp[FOCUS], uFF)
    : t < T_INIT ? [0, 0, 0] : mixRgb(jj === 0 ? [0, 0, 0] : ITS[jj - 1].resp[FOCUS], ITS[jj].resp[FOCUS], ease(seg(lt, 0.2, 1.3)));
  const curRound = inFF ? NIT : jj + 1;
  const llShown = inFF ? LL.slice(0, Math.round(lerp(NSHOW, NIT, uFF))) : t < T_INIT ? [] : LL.slice(0, jj + (lt > 1.3 ? 1 : 0));

  /* phase 5: soft */
  const hard = phase === 5 ? 1 - ease(seg(t, 1.3, 2.5)) : 0;
  const unsureOn = phase === 5 ? ease(seg(t, 2.6, 3.4)) : 0;

  const dotColor = (i: number): string => {
    if (phase <= 1) return rgbHex(GREY_RGB);
    if (phase === 2) {
      const a = mixRgb(GREY_RGB, RGB[TRUTH[i]], toTruth);
      return rgbHex(mixRgb(a, RGB[KM.assign[i]], toKm));
    }
    if (phase === 3) return cT > 0.2 || cIdx > 0 ? (FIT.assign[i] === cIdx ? PAL[cIdx] : rgbHex(GREY_RGB)) : rgbHex(GREY_RGB);
    if (phase === 4) return rgbHex(emRgb(i));
    const hardRgb = RGB[FIT.assign[i]], soft = respRgb(FIT.resp[i]);
    return rgbHex(mixRgb(soft, hardRgb, hard));
  };

  return (
    <group>
      {phase >= 1 && <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.9, 0]}><PlotFrame title="each trip is one point" /></group>}
      {TRIPS.map((c, i) => {
        if (phase === 0) return <TripGlyph key={c.id} p={gridC(i)} text={`${c.km}·${c.min}`} />;
        if (phase === 1) return u1 < 1 ? <TripGlyph key={c.id} p={mix(gridC(i), zp(c.z), u1)} dot={u1} text={u1 < 0.05 ? `${c.km}·${c.min}` : undefined} /> : <Dot key={c.id} p={zp(c.z)} color={GREY} />;
        const big = phase === 5 && UNSURE.some((u) => u.i === i) ? 1 + 0.7 * unsureOn : 1;
        return <Dot key={c.id} p={zp(c.z)} color={dotColor(i)} s={big} />;
      })}

      {phase === 0 && <Label position={[0, 2.2, 0]} size={0.14} color={INK}>each van: kilometres driven · minutes it took</Label>}
      {phase === 0 && t > 1.2 && <Label position={[0, -2.35, 0]} size={0.13} color={SLATE}>no route names, no right answers: just two numbers per trip</Label>}
      {phase === 1 && <Readout lines={[
        [u1 < 0.5 ? 'raw numbers: km · minutes' : 'scaled: (value − mean) ÷ spread', INK],
        [`distance: mean ${SCALE.mk.toFixed(0)} km, spread ${SCALE.sk.toFixed(0)}`, '#1d4ed8'],
        [`minutes: mean ${SCALE.mm.toFixed(0)}, spread ${SCALE.sm.toFixed(0)}`, '#b45309'],
        ['x = distance, y = minutes, grey = no group known', SLATE],
      ]} />}

      {phase === 2 && <>
        {circles > 0 && KM.cent.map((c, ci) => <Line key={ci} points={ellipse(c, [KM_RADIUS[ci] ** 2, 0, KM_RADIUS[ci] ** 2], circles).map((q) => ap(BZ, q, 0.08))} color={PAL[ci]} lineWidth={2.4} />)}
        {circles > 0 && KM.cent.map((c, ci) => <Centroid key={ci} p={zp(c)} color={PAL[ci]} s={circles} />)}
        {wrongs > 0 && KM_WRONG.map((i) => <Ring key={i} p={zp(PTS[i])} color={RED} r={0.13 * wrongs + 0.02} />)}
        <Readout lines={[
          [toKm < 0.3 ? 'colours = the three hidden routes' : 'colours = what k-means decided', INK],
          ['k-means draws round clusters, one centre each', SLATE],
          ...(circles > 0.6 ? [[`typical radius ${KM_RADIUS.map((r) => r.toFixed(2)).join(' / ')} (scaled units)`, '#b45309']] as [string, string][] : []),
          ...(wrongs > 0.6 ? [[`red rings: ${KM_WRONG.length} trips on the wrong route`, RED], [`${pc(KM.match)} match the hidden routes`, RED]] as [string, string][] : []),
        ]} />
      </>}

      {phase === 3 && <>
        {[0, 1, 2].map((c) => {
          const on = c < cIdx || (c === cIdx && cT > 0.2), g = c === cIdx ? ease(seg(cT, 0.2, 1.1)) : 1;
          if (!on) return null;
          const mu = FIT.params.mu[c], cov = FIT.params.cov[c], sh = COMP_SHAPE[c], th = (sh.deg * Math.PI) / 180;
          const cur = c === cIdx;
          return (
            <group key={c}>
              <Ell mu={mu} cov={cov} k={1} color={PAL[c]} grow={g} width={cur ? 3 : 1.6} />
              <Ell mu={mu} cov={cov} k={2} color={PAL[c]} grow={g} width={cur ? 2 : 1} dashed />
              <Centroid p={zp(mu)} color={PAL[c]} s={g} />
              {cur && cT > 1.1 && <>
                <Line points={[zp([mu[0] - sh.long * Math.cos(th), mu[1] - sh.long * Math.sin(th)], 0.09), zp([mu[0] + sh.long * Math.cos(th), mu[1] + sh.long * Math.sin(th)], 0.09)]} color={INK} lineWidth={1.6} />
                <Line points={[zp([mu[0] + sh.short * Math.sin(th), mu[1] - sh.short * Math.cos(th)], 0.09), zp([mu[0] - sh.short * Math.sin(th), mu[1] + sh.short * Math.cos(th)], 0.09)]} color={INK} lineWidth={1.6} />
              </>}
            </group>
          );
        })}
        {(() => {
          const c = cIdx, m = FIT.params.mu[c], raw = { km: m[0] * SCALE.sk + SCALE.mk, min: m[1] * SCALE.sm + SCALE.mm }, sh = COMP_SHAPE[c];
          return <>
            <Readout lines={[
              [`component ${c + 1} (${CNAME[c]})`, PAL[c]],
              [`mean: ${raw.km.toFixed(0)} km, ${raw.min.toFixed(0)} min`, INK],
              [`spread: ${sh.long.toFixed(2)} along, ${sh.short.toFixed(2)} across`, '#b45309'],
              [`tilt: ${Math.round(sh.deg)}° from the distance axis`, SLATE],
            ]} />
            <group position={[-4.1, -1.7, 0]}><Bar3 x={0} y0={0} h={Math.max(0.03, FIT.params.w[c] * 2.2 * ease(seg(cT, 0.3, 1.2)))} w={0.5} color={PAL[c]} top={cT > 1.0 ? `weight ${pc(FIT.params.w[c])}` : undefined} bottom="share of trips" /></group>
          </>;
        })()}
      </>}

      {phase === 4 && <>
        {emParams.mu.map((m, c) => (
          <group key={c}>
            <Ell mu={m} cov={emParams.cov[c]} k={1} color={PAL[c]} grow={emGrow} width={2.8} />
            <Ell mu={m} cov={emParams.cov[c]} k={2} color={PAL[c]} grow={emGrow} width={1.2} dashed />
            <Centroid p={zp(m)} color={PAL[c]} s={emGrow} />
          </group>
        ))}
        {t >= T_INIT && <Ring p={zp(PTS[FOCUS])} color={AMB} r={0.17} />}
        <Readout lines={[
          t < T_INIT ? ['start: three round clouds, equal weights', INK] : inFF ? [`fast-forward: rounds ${NSHOW + 1} to ${NIT}`, INK] : [`round ${curRound} of ${NIT}`, INK],
          t < T_INIT ? ['centres on 3 random trips', SLATE] : inFF ? [uFF < 1 ? 'same two steps, many more times' : 'converged: nothing changes any more', '#b45309'] : [lt < 0.2 ? 'ellipses in place' : lt < 2.0 ? 'E-step: how likely is each trip under each cloud?' : 'M-step: refit means, shapes and weights', '#b45309'],
          ...(!inFF && t >= T_INIT && lt > 1.3 ? [[`log-likelihood now ${ITS[jj].ll.toFixed(1)}`, '#7c3aed']] as [string, string][] : []),
          ...(inFF ? [[`log-likelihood ${lerp(ITS[NSHOW].ll, LL[NIT - 1], uFF).toFixed(1)}`, '#7c3aed']] as [string, string][] : []),
        ]} p={[-4.8, 2.05, 0]} />
        {t >= T_INIT && <>
          <Label position={[-3.0, 0.55, 0]} size={0.1} color={AMB}>ringed trip: its three probabilities</Label>
          <ProbBars probs={probs} base={[-4.1, -0.35, 0]} />
        </>}
        <Frame b={CB} title="log-likelihood (higher is better)" xl="round" />
        {llShown.length > 1 && <Line points={llShown.map((v, i) => at(CB, i + 1, v, 0.04) as Vec3)} color="#7c3aed" lineWidth={2.4} />}
        {llShown.map((v, i) => <Dot key={i} p={at(CB, i + 1, v, 0.06) as Vec3} color={i === llShown.length - 1 ? AMB : '#7c3aed'} r={0.055} />)}
      </>}

      {phase === 5 && <>
        {FIT.params.mu.map((m, c) => (
          <group key={c}>
            <Ell mu={m} cov={FIT.params.cov[c]} k={1} color={PAL[c]} width={2.4} />
            <Ell mu={m} cov={FIT.params.cov[c]} k={2} color={PAL[c]} width={1} dashed />
            <Centroid p={zp(m)} color={PAL[c]} />
          </group>
        ))}
        {unsureOn > 0 && UNSURE.map((u) => <Ring key={u.i} p={zp(PTS[u.i])} color={AMB} r={0.16 * unsureOn} />)}
        <Readout lines={[
          [hard > 0.5 ? 'hard colours: only the best guess' : 'soft colours: a mix of the three probabilities', INK],
          ...(unsureOn > 0.5 ? [[`${UNSURE.length} trips below ${pc(UNSURE_T)} sure (ringed)`, '#b45309'], [`the other ${N - UNSURE.length} are above ${pc(UNSURE_T)}`, SLATE]] as [string, string][] : []),
        ]} />
        {unsureOn > 0.5 && <>
          <Label position={[-3.0, 0.5, 0]} size={0.1} color={AMB}>the most unsure trip: its probabilities</Label>
          <ProbBars probs={FIT.resp[UNSURE[0].i]} base={[-4.1, -0.45, 0]} />
        </>}
      </>}
    </group>
  );
}

export function GmmStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- log-likelihood round by round ---------- */
const LB: Box = { x0: -4.7, y0: -1.4, w: 3.5, h: 2.3, xr: [0.5, NIT + 0.5], yr: [LLMIN, LLMAX] };
function LlScene({ r }: { r: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.0)), it = ITS[r - 1];
  const ticks = [LLMIN, (LLMIN + LLMAX) / 2, LLMAX];
  return (
    <group>
      <PlotFrame title={`after ${r} round${r === 1 ? '' : 's'} of EM`} />
      {TRIPS.map((c, i) => <Dot key={c.id} p={zp(c.z)} color={rgbHex(respRgb(it.resp[i]))} />)}
      {it.params.mu.map((m, c) => (
        <group key={c}><Ell mu={m} cov={it.params.cov[c]} k={1} color={PAL[c]} grow={g} width={2.6} /><Ell mu={m} cov={it.params.cov[c]} k={2} color={PAL[c]} grow={g} width={1} dashed /></group>
      ))}
      <Frame b={LB} title="log-likelihood after each round" xl="round">
        {CHECKPOINTS.map((v) => <Label key={v} position={[at(LB, v, LLMIN)[0], LB.y0 - 0.1, 0]} size={0.085} color="#64748b">{String(v)}</Label>)}
        {ticks.map((v) => <Label key={v} position={[LB.x0 - 0.08, at(LB, 0.5, v)[1], 0]} size={0.085} color="#64748b" anchorX="right">{String(Math.round(v))}</Label>)}
      </Frame>
      {r > 1 && <Line points={LL.slice(0, r).map((v, i) => at(LB, i + 1, v, 0.04) as Vec3)} color="#7c3aed" lineWidth={2.4} />}
      {LL.slice(0, r).map((v, i) => <Dot key={i} p={at(LB, i + 1, v, 0.06) as Vec3} color={i === r - 1 ? AMB : '#7c3aed'} r={0.045} />)}
      <Label position={[-2.95, -2.35, 0]} size={0.12} color={INK}>{`round ${r}: log-likelihood ${it.ll.toFixed(1)}${r > 1 ? ` · gain ${(it.ll - ITS[r - 2].ll).toFixed(r === NIT ? 4 : 2)}` : ''}`}</Label>
    </group>
  );
}
export function LlMovie() {
  const [r, setR] = useState(NIT);
  return (
    <Movie3D key={r} duration={1.6} once onEnd={nextOnEnd(r, startFirst<typeof r>(CHECKPOINTS, NIT), setR)} camera={[0, 0, 10.6]} caption={() => (r === NIT ? 'The last round gains almost nothing: EM has converged' : `Round ${r}: the likelihood only goes up`)}
      controls={<Pills label="Round" opts={CHECKPOINTS} value={r} set={setR} name={(v) => (v === NIT ? `round ${v} (last)` : `round ${v}`)} />}>
      <LlScene r={r} />
    </Movie3D>
  );
}

/* ---------- covariance types ---------- */
const BICS = BY_TYPE.map((b) => b.bic), BIC_LO = Math.min(...BICS), BIC_HI = Math.max(...BICS);
function CovScene({ ty }: { ty: CovType }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.1)), f = typeOf(ty);
  return (
    <group>
      <PlotFrame title={`${COV_NAME[ty]} covariance`} />
      {TRIPS.map((c, i) => <Dot key={c.id} p={zp(c.z)} color={PAL[f.assign[i]]} />)}
      {f.params.mu.map((m, c) => (
        <group key={c}><Ell mu={m} cov={f.params.cov[c]} k={1} color={PAL[c]} grow={g} width={2.8} /><Ell mu={m} cov={f.params.cov[c]} k={2} color={PAL[c]} grow={g} width={1} dashed /><Centroid p={zp(m)} color={PAL[c]} s={g} /></group>
      ))}
      {BY_TYPE.map((b, i) => (
        <Bar3 key={b.type} x={-4.3 + i * 0.85} y0={-1.3} h={(0.35 + ((b.bic - BIC_LO) / (BIC_HI - BIC_LO || 1)) * 1.15) * g} w={0.55} color={b.type === ty ? PAL[b.type === 'full' ? 2 : 1] : '#cbd5e1'} top={g > 0.6 ? b.bic.toFixed(0) : undefined} bottom={COV_NAME[b.type].slice(0, 5)} />
      ))}
      <Label position={[-2.75, 0.8, 0]} size={0.1} color={SLATE}>BIC per type (lower is better)</Label>
      <Readout lines={[
        [`${COV_NAME[ty]}: ${f.nParams} numbers to learn`, INK],
        [`log-likelihood ${f.ll.toFixed(1)}`, '#7c3aed'],
        [`BIC ${f.bic.toFixed(0)} · AIC ${f.aic.toFixed(0)}`, '#b45309'],
        [`${pc(f.match)} match the hidden routes`, f.match > 0.8 ? '#16a34a' : RED],
      ]} p={[-4.8, 2.0, 0]} />
    </group>
  );
}
export function CovMovie() {
  const [ty, setTy] = useState<CovType>('full');
  const msg: Record<CovType, string> = { spherical: 'Spherical: every cloud a circle of its own size', diag: 'Diagonal: ellipses, but only along the axes', tied: 'Tied: every cloud shares one tilted shape', full: 'Full: every cloud has its own size, stretch and tilt' };
  return (
    <Movie3D key={ty} duration={1.8} once onEnd={nextOnEnd(ty, startFirst<typeof ty>(COV_TYPES, 'full'), setTy)} camera={[0, 0, 10.6]} caption={() => msg[ty]}
      controls={<Pills label="Covariance" opts={COV_TYPES} value={ty} set={setTy} name={(v) => COV_NAME[v]} />}>
      <CovScene ty={ty} />
    </Movie3D>
  );
}

/* ---------- choosing k with BIC / AIC ---------- */
const bicLo = Math.floor(Math.min(...BY_K.map((b) => b.bic)) / 10) * 10 - 10, bicHi = Math.ceil(Math.max(...BY_K.map((b) => b.bic)) / 10) * 10;
const aicLo = Math.floor(Math.min(...BY_K.map((b) => b.aic)) / 10) * 10 - 10, aicHi = Math.ceil(Math.max(...BY_K.map((b) => b.aic)) / 10) * 10;
const EB: Box = { x0: -4.7, y0: 0.55, w: 3.3, h: 1.3, xr: [0.5, 6.5], yr: [bicLo, bicHi] };
const AB: Box = { x0: -4.7, y0: -1.75, w: 3.3, h: 1.3, xr: [0.5, 6.5], yr: [aicLo, aicHi] };
function BicScene({ k }: { k: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.1)), f = BY_K.find((b) => b.k === k)!;
  return (
    <group>
      <PlotFrame title={`k = ${k} components`} />
      {TRIPS.map((c, i) => <Dot key={c.id} p={zp(c.z)} color={PAL[f.assign[i] % PAL.length]} />)}
      {f.params.mu.map((m, c) => <group key={c}><Ell mu={m} cov={f.params.cov[c]} k={1.5} color={PAL[c % PAL.length]} grow={g} width={2.2} /><Centroid p={zp(m)} color={PAL[c % PAL.length]} s={g} /></group>)}
      <Frame b={EB} title="BIC for each k (lower is better)">
        <Label position={[EB.x0 + EB.w + 0.2, EB.y0 - 0.1, 0]} size={0.09} color="#475569" anchorX="left">k</Label>
        {KS.map((v) => <Label key={v} position={[at(EB, v, bicLo)[0], EB.y0 - 0.1, 0]} size={0.085} color="#64748b">{String(v)}</Label>)}
      </Frame>
      <Line points={BY_K.map((x) => at(EB, x.k, x.bic, 0.04) as Vec3)} color="#7c3aed" lineWidth={2.2} />
      {BY_K.map((x) => <Dot key={x.k} p={at(EB, x.k, x.bic, 0.06) as Vec3} color={x.k === k ? AMB : '#7c3aed'} r={x.k === k ? 0.1 : 0.06} />)}
      <Frame b={AB} title="AIC for each k (lower is better)">
        <Label position={[AB.x0 + AB.w + 0.2, AB.y0 - 0.1, 0]} size={0.09} color="#475569" anchorX="left">k</Label>
        {KS.map((v) => <Label key={v} position={[at(AB, v, aicLo)[0], AB.y0 - 0.1, 0]} size={0.085} color="#64748b">{String(v)}</Label>)}
      </Frame>
      <Line points={BY_K.map((x) => at(AB, x.k, x.aic, 0.04) as Vec3)} color="#0891b2" lineWidth={2.2} />
      {BY_K.map((x) => <Dot key={x.k} p={at(AB, x.k, x.aic, 0.06) as Vec3} color={x.k === k ? AMB : '#0891b2'} r={x.k === k ? 0.1 : 0.06} />)}
      <Label position={[2.25, -2.5, 0]} size={0.12} color={INK}>{`k = ${k}: log-likelihood ${f.ll.toFixed(1)} · BIC ${f.bic.toFixed(0)} · AIC ${f.aic.toFixed(0)}`}</Label>
    </group>
  );
}
export function BicMovie() {
  const [k, setK] = useState<(typeof KS)[number]>(3);
  return (
    <Movie3D key={k} duration={1.6} once onEnd={nextOnEnd(k, startFirst<typeof k>(KS, 3), setK)} camera={[0, 0, 10.6]} caption={() => `k = ${k}`}
      controls={<Pills label="k" opts={KS} value={k} set={setK} name={(v) => `k = ${v}`} />}>
      <BicScene k={k} />
    </Movie3D>
  );
}

/* ---------- density, anomalies, new samples ---------- */
const DENS_F = (x: number, y: number) => 0.5 + 0.5 * Math.sqrt(density([x, y]) / DENS_PEAK);
type DMode = 'density' | 'anomalies' | 'samples';
const DMODES: DMode[] = ['density', 'anomalies', 'samples'];
const DNAME: Record<DMode, string> = { density: 'density', anomalies: 'anomaly score', samples: 'new samples' };
function DensScene({ mode }: { mode: DMode }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.4));
  const typ = PROBE_TYPICAL, odd = PROBE_ODD;
  return (
    <group>
      <PlotFrame title="landscape: orange = dense" />
      <Heat b={BZ} f={DENS_F} res={60} />
      {TRIPS.map((c, i) => <Dot key={c.id} p={zp(c.z)} color={mode === 'anomalies' && ANOM_IDS.includes(i) ? RED : mode === 'samples' ? GREY : '#334155'} r={mode === 'anomalies' && ANOM_IDS.includes(i) ? 0.1 : 0.06} />)}
      {mode === 'anomalies' && ANOM_IDS.map((i) => <Ring key={i} p={zp(PTS[i])} color={RED} r={0.2 * g} />)}
      {mode === 'anomalies' && <>
        <Centroid p={zp(typ.z)} color="#16a34a" s={g} />
        <Centroid p={zp(odd.z)} color={RED} s={g} />
        <Label position={[zp(typ.z)[0] + 0.1, zp(typ.z)[1] + 0.3, 0.1]} size={0.1} color="#15803d">typical new trip</Label>
        <Label position={[zp(odd.z)[0] - 0.1, zp(odd.z)[1] - 0.3, 0.1]} size={0.1} color={RED} anchorX="right">strange new trip</Label>
      </>}
      {mode === 'samples' && SAMPLES.pts.map((p, i) => <mesh key={i} position={zp(p, 0.1)} scale={g}><octahedronGeometry args={[0.1]} /><meshStandardMaterial color={PAL[SAMPLES.comp[i]]} /></mesh>)}
      {mode === 'density' && <Readout lines={[['height = how common a trip is', INK], [`the model is the sum of ${K} bells`, SLATE], ['dark dots: the 90 trips it learned from', SLATE]]} />}
      {mode === 'anomalies' && <Readout lines={[
        ['anomaly score = low density', INK],
        [`red: the ${ANOM_IDS.length} lowest of ${N} trips`, RED],
        [`typical new trip: log density ${typ.ld.toFixed(1)}`, '#15803d'],
        [`strange new trip: log density ${odd.ld.toFixed(1)}`, RED],
      ]} />}
      {mode === 'samples' && <Readout lines={[['diamonds: 45 brand-new trips', INK], ['drawn from the fitted model', SLATE], [`per cloud: ${[0, 1, 2].map((c) => SAMPLES.comp.filter((x) => x === c).length).join(' / ')}`, '#b45309']]} />}
    </group>
  );
}
export function DensityMovie() {
  const [m, setM] = useState<DMode>('density');
  const msg: Record<DMode, string> = { density: 'A fitted GMM is a density: a landscape over the plot', anomalies: 'Anomaly score: a trip in a very low-density spot is unusual', samples: 'Run the model backwards: generate new trips' };
  return (
    <Movie3D key={m} duration={1.8} once onEnd={nextOnEnd(m, startFirst<typeof m>(DMODES, 'density'), setM)} camera={[0, 0, 10.6]} caption={() => msg[m]}
      controls={<Pills label="View" opts={DMODES} value={m} set={setM} name={(v) => DNAME[v]} />}>
      <DensScene mode={m} />
    </Movie3D>
  );
}

/* ---------- spectral clustering pipeline ---------- */
const SQ = 3.4;
const LBX: Box = { x0: -4.75, y0: -1.6, w: SQ, h: SQ, xr: [0, 1], yr: [0, 1] };
const RBX: Box = { x0: 1.0, y0: -1.6, w: SQ, h: SQ, xr: [-1.3, 1.3], yr: [-1.3, 1.3] };
const fitBox = (b: Box, pts: P[]): Box => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const half = (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2) * 1.12;
  return { ...b, xr: [cx - half, cx + half], yr: [cy - half, cy + half] };
};
const SP_TIMES = { edges: [1.0, 3.6], mat: [3.9, 5.8], eig: [6.2, 8.4], km: [8.8, 9.8], back: [10.3, 11.3] };
const SP_DUR = 13.2;
function SpectralScene({ ds }: { ds: string }) {
  const t = useSceneTime(), S = SPEC[ds], n = S.pts.length, lb = fitBox(LBX, S.pts), D = DS_BY_KEY[ds];
  const eg = seg(t, SP_TIMES.edges[0], SP_TIMES.edges[1]), nEdge = Math.floor(eg * S.edges.length);
  const matIn = ease(seg(t, SP_TIMES.mat[0], SP_TIMES.mat[0] + 0.7)) * (1 - ease(seg(t, SP_TIMES.eig[0] - 0.4, SP_TIMES.eig[0] + 0.3)));
  const fly = ease(seg(t, SP_TIMES.eig[0], SP_TIMES.eig[1])), frameIn = ease(seg(t, SP_TIMES.eig[0] - 0.3, SP_TIMES.eig[0] + 0.5));
  const kmu = ease(seg(t, SP_TIMES.km[0], SP_TIMES.km[1])), back = ease(seg(t, SP_TIMES.back[0], SP_TIMES.back[1]));
  const edgeFade = 1 - back * 0.85;
  const cs = RBX.w / n;
  const stage = t < SP_TIMES.edges[0] ? `${n} points, grey: nobody has given them a label`
    : t < SP_TIMES.mat[0] ? `link every point to its ${NN_K} nearest neighbours: ${Math.round(S.edges.length * Math.min(1, eg))} of ${S.edges.length} links`
    : t < SP_TIMES.eig[0] ? `the links as a ${n} × ${n} matrix W; Laplacian L = D − W`
    : t < SP_TIMES.km[0] ? 'eigenvectors of L become the new coordinates'
    : t < SP_TIMES.back[0] ? `k-means in the new space finds ${S.k} clean groups`
    : `labels carried back: ${pc(S.match)} match (k-means on the raw points: ${pc(S.kmMatch)})`;
  return (
    <group>
      <PlotFrame b={lb} title="the data" ticks={false} />
      {S.edges.slice(0, nEdge).length > 0 && <Line segments points={S.edges.slice(0, nEdge).flatMap(([i, j]) => [ap(lb, S.pts[i], 0.03), ap(lb, S.pts[j], 0.03)])} color="#94a3b8" lineWidth={1} transparent opacity={0.8 * edgeFade} />}
      {S.pts.map((p, i) => <Dot key={i} p={ap(lb, p, 0.06)} color={rgbHex(mixRgb(GREY_RGB, RGB[S.assign[i]], back))} r={0.075} />)}
      {matIn > 0.01 && <group>
        <Frame b={RBX} title="graph matrix W (orange = linked)" />
        {S.edges.flatMap(([i, j]) => [[i, j], [j, i]]).map(([i, j], q) => <mesh key={q} position={[RBX.x0 + (j + 0.5) * cs, RBX.y0 + RBX.h - (i + 0.5) * cs, 0.02]} scale={matIn}><planeGeometry args={[cs, cs]} /><meshBasicMaterial color="#ea580c" /></mesh>)}
      </group>}
      {frameIn > 0.01 && <group>
        <Frame b={RBX} title="new coordinates: first eigenvectors" />
        {S.pts.map((p, i) => {
          const from = ap(lb, p, 0.08), to = at(RBX, S.emb[i][0], S.emb[i][1], 0.06) as Vec3;
          return <Dot key={i} p={mix(from, to, fly)} color={rgbHex(mixRgb(GREY_RGB, RGB[S.assign[i]], kmu))} r={0.075} s={frameIn} />;
        })}
      </group>}
      <Label position={[0, -2.4, 0]} size={0.12} color={INK}>{stage}</Label>
      <Label position={[0, -3.0, 0]} size={0.12} color={SLATE}>{`${D.name}: ${S.components} connected piece${S.components === 1 ? '' : 's'} in the graph, ${S.crossEdges} link${S.crossEdges === 1 ? '' : 's'} between the real groups`}</Label>
    </group>
  );
}
export function SpectralMovie() {
  const [ds, setDs] = useState<(typeof SPEC_KEYS)[number]>(SPEC_KEYS[0]);
  return (
    <Movie3D key={ds} duration={SP_DUR} once onEnd={nextOnEnd(ds, startFirst<typeof ds>(SPEC_KEYS, SPEC_KEYS[0]), setDs)} camera={[0, 0, 10.6]} caption={() => (ds === 'moons' ? 'Crescents: connected through neighbours, not through the middle' : 'Rings: the outer ring links only to itself')}
      controls={<Pills label="Dataset" opts={SPEC_KEYS} value={ds} set={setDs} name={(v) => DS_BY_KEY[v].name} />}>
      <SpectralScene ds={ds} />
    </Movie3D>
  );
}

/* ---------- eigengap ---------- */
const GB: Box = { x0: -4.75, y0: -1.2, w: 2.8, h: 2.8, xr: [0, 1], yr: [0, 1] };
function GapScene({ ds }: { ds: string }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.3)), S = SPEC[ds], vals = S.vals.slice(0, 8), mxv = Math.max(...vals.map((v) => Math.max(0.001, v)));
  const gb = fitBox(GB, S.pts), H = 2.3, X0 = -1.2, DX = 0.78;
  const top = (i: number): Vec3 => [X0 + i * DX, -1.5 + (Math.max(0, vals[i]) / mxv) * H * g, 0.2];
  return (
    <group>
      <PlotFrame b={gb} title={GAP_NAME[ds]} ticks={false} />
      {S.pts.map((p, i) => <Dot key={i} p={ap(gb, p, 0.06)} color={PAL[S.truth[i] % PAL.length]} r={0.07} />)}
      <Label position={[1.7, 1.2, 0]} size={0.11} color={SLATE}>smallest eigenvalues of the graph Laplacian</Label>
      {vals.map((v, i) => <Bar3 key={i} x={X0 + i * DX} y0={-1.5} h={Math.max(0.02, (Math.max(0, v) / mxv) * H * g)} w={0.5} color={i < S.gapK ? '#2563eb' : '#cbd5e1'} top={g > 0.7 ? v.toFixed(3) : undefined} bottom={String(i + 1)} />)}
      {g > 0.9 && <>
        <Line points={[top(S.gapK - 1), top(S.gapK)]} color={AMB} lineWidth={3.2} />
        <Label position={[top(S.gapK - 1)[0] - 0.25, -0.4, 0.2]} size={0.11} color="#b45309" anchorX="right">{`largest gap: after ${S.gapK}`}</Label>
      </>}
      <Label position={[1.7, -2.4, 0]} size={0.115} color={INK}>{`rule picks k = ${S.gapK} (truth: ${S.k}) · ${S.components} connected piece${S.components === 1 ? '' : 's'} in the graph`}</Label>
    </group>
  );
}
export function EigengapMovie() {
  const [ds, setDs] = useState<(typeof GAP_KEYS)[number]>(GAP_KEYS[0]);
  return (
    <Movie3D key={ds} duration={2.2} once onEnd={nextOnEnd(ds, startFirst<typeof ds>(GAP_KEYS, GAP_KEYS[0]), setDs)} camera={[0, 0, 10.6]} caption={() => (ds === 'blobs' ? 'Clean groups: a big jump right after the zero-ish eigenvalues' : ds === 'trips' ? 'Overlapping stretched groups: a staircase, no clear jump' : 'Curved groups: the graph has low eigenvalues of its own')}
      controls={<Pills label="Dataset" opts={GAP_KEYS} value={ds} set={setDs} name={(v) => GAP_NAME[v]} />}>
      <GapScene ds={ds} />
    </Movie3D>
  );
}

/* ---------- k-means vs GMM vs spectral ---------- */
const CBX: Box[] = [-4.8, -1.55, 1.7].map((x0) => ({ x0, y0: -1.7, w: 3.1, h: 3.1, xr: [0, 1], yr: [0, 1] }));
function CompareScene({ ds }: { ds: string }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.2)), C = COMPARE.find((c) => c.ds.key === ds)!;
  const boxes = useMemo(() => CBX.map((b) => fitBox(b, C.ds.pts)), [C]);
  return (
    <group>
      {METHODS.map((m, mi) => {
        const b = boxes[mi], r = C.res[m];
        return (
          <group key={m}>
            <PlotFrame b={b} title={METHOD_NAME[m]} ticks={false} />
            {C.ds.pts.map((p, i) => <Dot key={i} p={ap(b, p, 0.06)} color={rgbHex(mixRgb(GREY_RGB, RGB[r.assign[i] % RGB.length], g))} r={0.065} />)}
            <Label position={[b.x0 + b.w / 2, -2.2, 0]} size={0.15} color={r.match > 0.9 ? '#15803d' : r.match > 0.7 ? '#b45309' : RED}>{`${pc(r.match)} match`}</Label>
          </group>
        );
      })}
    </group>
  );
}
export function CompareMovie() {
  const [ds, setDs] = useState<string>(ALL_DS[0].key);
  return (
    <Movie3D key={ds} duration={1.8} once onEnd={nextOnEnd(ds, startFirst<typeof ds>(ALL_DS.map((d) => d.key), ALL_DS[0].key), setDs)} camera={[0, 0, 10.6]} caption={() => `${ALL_DS.find((d) => d.key === ds)!.name}: the same data, three methods`}
      controls={<Pills label="Dataset" opts={ALL_DS.map((d) => d.key)} value={ds} set={setDs} name={(v) => ALL_DS.find((d) => d.key === v)!.name} />}>
      <CompareScene ds={ds} />
    </Movie3D>
  );
}
