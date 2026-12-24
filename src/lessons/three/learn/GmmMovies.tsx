/**
 * Movies that belong to the GMM / spectral lesson only (the main story lives in GmmStory.tsx). Every number comes from
 * gmmStoryData.ts or gmmExtraData.ts (seeded, exact), on the same 90 delivery trips and the crescent / ring datasets.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, FrameClear as Frame, Pills, mx, my, type Box } from './ml1Plot';
import { DS_BY_KEY, FIT, ITS, KM, NIT, PTS, SCALE, TRIPS, ellipse, shapeOf, toRaw, type Cov, type P } from './gmmStoryData';
import {
  COLLAPSE, EIG, EIG_J, ESTEP, E_ROUNDS, E_TRIPS, FLOORS, GRAPH_DS_KEYS, GRAPH_KEYS, HARD, HARD_V, HONEST_LL, KNN_OPTS, M_ROUNDS, SPIKE_CURVE, SPIKE_ID, START_BINS,
  STARTS, TOY_POS, TOY_VALS, TOY_VECS, TOY_VEC_NAME, eOf, gOf, graphName, mOf, toyEdges, toyL, toyOf, type ERound, type ETrip, type EigDs, type GraphDs, type StartKey,
  type ToyKey, type ToyVec,
} from './gmmExtraData';
import { PAL } from './GmmStory';

const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', SLATE = '#64748b', RED = '#dc2626', GRN = '#15803d';
const CN = ['blue', 'orange', 'green'];
const RGB = PAL.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const GREY_RGB = [148, 163, 184];
const rgbHex = (c: number[]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const respRgb = (r: number[]) => [0, 1, 2].map((ch) => r.reduce((s, p, k) => s + p * RGB[k][ch], 0));
const mixRgb = (a: number[], b: number[], u: number) => a.map((v, i) => v + (b[i] - v) * u);
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const pc0 = (v: number) => `${Math.round(v * 100)}%`, pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const sci = (v: number) => (v >= 0.01 ? v.toFixed(3) : v.toExponential(1).replace('e-', 'e−'));

const BZ: Box = { x0: 0.4, y0: -1.9, w: 3.7, h: 3.7, xr: [-3, 3], yr: [-3, 3] };
const clampTo = (b: Box, p: P): P => [Math.max(b.xr[0], Math.min(b.xr[1], p[0])), Math.max(b.yr[0], Math.min(b.yr[1], p[1]))];
const ap = (b: Box, p: P, z = 0.06): Vec3 => { const q = clampTo(b, p); return at(b, q[0], q[1], z) as Vec3; };
const zp = (p: P, z = 0.06) => ap(BZ, p, z);
const Readout = ({ lines, p = [-4.8, 1.9, 0], size = 0.115, gap = 0.28 }: { lines: [string, string][]; p?: Vec3; size?: number; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Ring = ({ p, color = INK, r = 0.14, w = 0.018 }: { p: Vec3; color?: string; r?: number; w?: number }) => (
  <mesh position={[p[0], p[1], 0.07]}><torusGeometry args={[r, w, 8, 32]} /><meshBasicMaterial color={color} /></mesh>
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
const Ell = ({ b = BZ, mu, cov, k, color, width = 2.2, dashed = false }: { b?: Box; mu: P; cov: Cov; k: number; color: string; width?: number; dashed?: boolean }) => (
  <Line points={ellipse(mu, cov, k).map((q) => ap(b, q, 0.08))} color={color} lineWidth={width} dashed={dashed} dashSize={0.07} gapSize={0.05} />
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
const fitBox = (b: Box, pts: P[]): Box => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const half = (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2) * 1.12;
  return { ...b, xr: [cx - half, cx + half], yr: [cy - half, cy + half] };
};
/** diverging blue (positive) / orange (negative) from a value scaled to [-1, 1] */
const divColor = (u: number) => rgbHex(mixRgb(GREY_RGB, RGB[u >= 0 ? 0 : 1], Math.min(1, Math.abs(u))));

/* ================= 1. E-step on one trip ================= */
const EBX = { x0: -4.6, y0: -1.7, h: 2.0 };
function EScene({ round, trip }: { round: ERound; trip: ETrip }) {
  const t = useSceneTime(), e = eOf(round, trip), g1 = ease(seg(t, 0.3, 1.3)), g2 = ease(seg(t, 1.6, 2.6)), g3 = ease(seg(t, 2.8, 3.6));
  const resp = round === 'first' ? ITS0 : FIT.resp;
  const pmax = Math.max(...e.part), col = respRgb(e.resp), dotCol = rgbHex(mixRgb(GREY_RGB, col, g3));
  const p = zp(e.z, 0.12);
  return (
    <group>
      <PlotFrame title={round === 'first' ? 'round 1' : `round ${NIT}`} />
      {TRIPS.map((c, i) => <Dot key={c.id} p={zp(c.z)} color={rgbHex(respRgb(resp[i]))} r={0.06} />)}
      {e.params.mu.map((m, c) => <Ell key={c} mu={m} cov={e.params.cov[c]} k={1} color={PAL[c]} width={2.2} />)}
      {e.params.mu.map((m, c) => <Line key={c} points={[p, zp(m, 0.1)]} color={PAL[c]} lineWidth={1.6} dashed dashSize={0.07} gapSize={0.05} transparent opacity={g1} />)}
      {e.params.mu.map((m, c) => <Centroid key={c} p={zp(m)} color={PAL[c]} s={g1} />)}
      <Ring p={p} color={AMB} r={0.2} w={0.035} />
      <Dot p={p} color={dotCol} r={0.1} />
      {e.resp.map((r, c) => (
        <group key={c}>
          <Bar3 x={EBX.x0 + 0.4 + c * 0.85} y0={EBX.y0} h={(e.part[c] / pmax) * EBX.h * g1} w={0.45} color={PAL[c]} top={g1 > 0.9 ? sci(e.part[c]) : undefined} bottom={CN[c]} />
          <Bar3 x={EBX.x0 + 3.3 + c * 0.45} y0={EBX.y0} h={r * EBX.h * g2} w={0.3} color={PAL[c]} top={g2 > 0.9 ? pc0(r) : undefined} />
        </group>
      ))}
      <Label position={[EBX.x0 + 1.25, EBX.y0 + EBX.h + 0.6, 0]} size={0.11} color={INK}>weight × bell height</Label>
      <Label position={[EBX.x0 + 3.55, EBX.y0 + EBX.h + 0.6, 0]} size={0.11} color={INK}>shares (÷ sum)</Label>
      <Label position={[EBX.x0 + 2.6, EBX.y0 + 0.5, 0]} size={0.3} color={SLATE}>→</Label>
      <Readout p={[-4.8, 2.2, 0]} size={0.11} lines={[
        [`trip ${e.id}: ${Math.round(e.raw.km)} km, ${Math.round(e.raw.min)} min`, INK],
        [`sds from centres: ${e.maha.map((m) => f1(m)).join(' / ')}`, SLATE],
        [`sum of the bars: ${sci(e.tot)}`, SLATE],
      ]} />
    </group>
  );
}
const ITS0 = ITS[0].resp;
export function EStepMovie() {
  const [round, setRound] = useState<ERound>('first'), [trip, setTrip] = useState<ETrip>('mid');
  const e = eOf(round, trip), top = Math.max(...e.resp), who = e.resp.indexOf(top);
  return (
    <Movie3D key={`${round}${trip}`} duration={4.2} once camera={[0, 0, 10.6]} caption={() => `${CN[who]} wins with ${pc0(top)}; the rest is shared`}
      controls={<><Pills label="Trip" opts={E_TRIPS.map((x) => x.key)} value={trip} set={setTrip} name={(v) => E_TRIPS.find((x) => x.key === v)!.name} /><Pills label="Round" opts={E_ROUNDS.map((x) => x.key)} value={round} set={setRound} name={(v) => E_ROUNDS.find((x) => x.key === v)!.name} /></>}>
      <EScene round={round} trip={trip} />
    </Movie3D>
  );
}

/* ================= 2. M-step on one component ================= */
function MScene({ round, c }: { round: number; c: number }) {
  const t = useSceneTime(), m = mOf(round, c), g1 = ease(seg(t, 0.2, 1.1)), g2 = ease(seg(t, 1.4, 2.6));
  const mu: P = [lerp(m.old.mu[0], m.nw.mu[0], g2), lerp(m.old.mu[1], m.nw.mu[1], g2)];
  const cov = m.old.cov.map((v, i) => lerp(v, m.nw.cov[i], g2)) as Cov;
  return (
    <group>
      <PlotFrame title={`${CN[c]}, round ${round}`} />
      {TRIPS.map((tr, i) => { const r = m.resp[i]; return <Dot key={tr.id} p={zp(tr.z)} color={r > 0.02 ? PAL[c] : GREY} r={0.035 + 0.1 * Math.sqrt(r) * g1} />; })}
      <Ell mu={m.old.mu} cov={m.old.cov} k={1} color={GREY} dashed width={1.6} />
      <Centroid p={zp(m.old.mu)} color={GREY} />
      <Ell mu={mu} cov={cov} k={1} color={PAL[c]} width={2.8} />
      <Centroid p={zp(mu)} color={PAL[c]} />
      {m.shift > 0.02 && <Line points={[zp(m.old.mu, 0.09), zp(mu, 0.09)]} color={INK} lineWidth={1.8} />}
      <Readout p={[-4.8, 2.0, 0]} lines={[
        ['dot size = share of the trip', INK],
        [`counted fully: ${m.half} trips`, SLATE],
        [`counted partly: ${m.faint} trips`, SLATE],
        [`N = sum of shares: ${f2(m.nk)}`, PAL[c]],
        [`weight: ${pc1(m.old.w)} → ${pc1(m.nw.w)}`, PAL[c]],
        [`centre: ${Math.round(m.rawOld.km)} km, ${Math.round(m.rawOld.min)} min`, SLATE],
        [`   → ${Math.round(m.rawNew.km)} km, ${Math.round(m.rawNew.min)} min`, SLATE],
        [`length / width: ${f2(m.oldShape.long)} / ${f2(m.oldShape.short)}`, SLATE],
        [`   → ${f2(m.newShape.long)} / ${f2(m.newShape.short)}`, SLATE],
        ['dashed grey = old, solid = new', INK],
      ]} gap={0.3} />
    </group>
  );
}
export function MStepMovie() {
  const [round, setRound] = useState<number>(M_ROUNDS[0]), [c, setC] = useState<number>(0);
  const m = mOf(round, c);
  return (
    <Movie3D key={`${round}${c}`} duration={3.4} once camera={[0, 0, 10.6]} caption={() => (m.shift < 0.005 ? 'Settled: refitting changes almost nothing' : `The ${CN[c]} centre moves ${f2(m.shift)} units`)}
      controls={<><Pills label="Cloud" opts={[0, 1, 2] as number[]} value={c} set={setC} name={(v) => CN[v]} /><Pills label="Round" opts={[...M_ROUNDS] as number[]} value={round} set={setRound} name={(v) => (v === NIT ? `round ${v} (last)` : `round ${v}`)} /></>}>
      <MScene round={round} c={c} />
    </Movie3D>
  );
}

/* ================= 3. k-means as the zero-variance limit ================= */
const HBX = { x0: -4.6, y0: -1.7, h: 1.9 };
function HardScene({ vi }: { vi: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.2)), h = HARD[vi], hmax = Math.max(...HARD.map((x) => x.unsure));
  return (
    <group>
      <PlotFrame title={`radius ${f2(h.sd)}`} />
      {TRIPS.map((c, i) => <Dot key={c.id} p={zp(c.z)} color={rgbHex(mixRgb(GREY_RGB, respRgb(h.resp[i]), g))} r={0.075} />)}
      {h.params.mu.map((m, c) => <Ell key={c} mu={m} cov={h.params.cov[c]} k={1} color={PAL[c]} width={2.4} />)}
      {KM.cent.map((m, c) => <Centroid key={c} p={zp(m)} color={PAL[c]} />)}
      {HARD.map((x, i) => <Bar3 key={i} x={HBX.x0 + 0.35 + i * 0.8} y0={HBX.y0} h={(x.unsure / hmax) * HBX.h * g} w={0.5} color={i === vi ? AMB : '#cbd5e1'} top={String(x.unsure)} bottom={f2(x.sd)} />)}
      <Label position={[HBX.x0 + 1.9, HBX.y0 + HBX.h + 0.5, 0]} size={0.11} color={INK}>trips with no 90% favourite</Label>
      <Label position={[HBX.x0 + 1.9, HBX.y0 - 0.8, 0]} size={0.11} color={SLATE}>cloud radius (sd), same for all three</Label>
      <Readout p={[-4.8, 2.2, 0]} size={0.11} lines={[
        [`average top probability: ${pc0(h.mean)}`, INK],
        [`same label as k-means: ${pc0(h.agree)}`, GRN],
      ]} />
    </group>
  );
}
export function HardMovie() {
  const [vi, setVi] = useState(1);
  return (
    <Movie3D key={vi} duration={2.0} once onEnd={nextOnEnd(vi, startFirst<typeof vi>(HARD_V.map((_, i) => i), 1), setVi)} camera={[0, 0, 10.6]} caption={() => (HARD[vi].unsure === 0 ? 'Radius near zero: every trip is 100% one cloud, i.e. k-means' : `Radius ${f2(HARD[vi].sd)}: ${HARD[vi].unsure} trips have no clear favourite`)}
      controls={<Pills label="Cloud radius" opts={HARD_V.map((_, i) => i)} value={vi} set={setVi} name={(v) => `radius ${f2(HARD[v].sd)}`} />}>
      <HardScene vi={vi} />
    </Movie3D>
  );
}

/* ================= 4. singular collapse and the covariance floor ================= */
const SB: Box = { x0: -4.7, y0: -1.3, w: 3.5, h: 2.4, xr: [0, -4.7], yr: [-230, -198] };
function CollapseScene({ fi }: { fi: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4)), r = COLLAPSE[fi], sp = PTS[SPIKE_ID];
  const lsd = Math.log10(Math.max(r.sd, 1e-5)), floorSd = Math.log10(Math.sqrt(r.reg));
  const pts = SPIKE_CURVE.map((c) => at(SB, Math.log10(c.sd), c.ll, 0.04) as Vec3);
  const nShow = Math.max(2, Math.floor(pts.length * g));
  return (
    <group>
      <PlotFrame title="one extra cloud" />
      {TRIPS.map((c) => <Dot key={c.id} p={zp(c.z)} color={c.id === SPIKE_ID ? AMB : GREY} r={c.id === SPIKE_ID ? 0.1 : 0.06} />)}
      {r.params.mu.slice(0, 3).map((m, c) => <Ell key={c} mu={m} cov={r.params.cov[c]} k={1} color={PAL[c]} width={2.2} />)}
      <Ring p={zp(sp, 0.1)} color={PAL[3]} r={Math.max(0.1, r.sd * (BZ.w / 6)) + 0.12} w={0.03} />
      <Frame b={SB} title="log-likelihood as the 4th cloud shrinks" xl="its sd, shrinking to the right">
        {[-1, -2, -3, -4].map((v) => <Label key={v} position={[mx(SB, v), SB.y0 - 0.12, 0]} size={0.09} color="#64748b">{`1e${String(v).replace('-', '−')}`}</Label>)}
        {[-225, -215, -205].map((v) => <Label key={v} position={[SB.x0 - 0.08, my(SB, v), 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label>)}
      </Frame>
      <Line points={pts.slice(0, nShow)} color="#7c3aed" lineWidth={2.4} />
      <Line points={[at(SB, SB.xr[0], HONEST_LL, 0.03) as Vec3, at(SB, SB.xr[1], HONEST_LL, 0.03) as Vec3]} color={RED} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[mx(SB, -0.15), my(SB, HONEST_LL) - 0.2, 0]} size={0.1} color={RED} anchorX="left">{`honest fit: ${f1(HONEST_LL)}`}</Label>
      <Line points={[at(SB, floorSd, SB.yr[0], 0.03) as Vec3, at(SB, floorSd, SB.yr[1], 0.03) as Vec3]} color={SLATE} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[mx(SB, floorSd) + (floorSd < -2.5 ? -0.06 : 0.06), SB.y0 + SB.h - 0.15, 0]} size={0.1} color={SLATE} anchorX={floorSd < -2.5 ? 'right' : 'left'}>{`min sd ${Math.sqrt(r.reg) < 0.001 ? Math.sqrt(r.reg).toExponential(0).replace('e-', 'e−') : f3(Math.sqrt(r.reg))}`}</Label>
      <Dot p={at(SB, lsd, r.ll, 0.1) as Vec3} color={AMB} r={0.1} s={g} />
      <Readout p={[-4.8, 2.2, 0]} size={0.11} lines={[
        [`floor ${r.reg.toExponential(0).replace('e-', 'e−')}: log-lik. ${f1(r.ll)}`, r.ll > HONEST_LL ? RED : GRN],
        [`4th cloud: weight ${pc1(r.w)}, ${r.members} trip${r.members === 1 ? '' : 's'}`, PAL[3]],
        [`its sd: ${r.sd < 0.001 ? r.sd.toExponential(1).replace('e-', 'e−') : f3(r.sd)}`, PAL[3]],
      ]} />
    </group>
  );
}
export function CollapseMovie() {
  const [fi, setFi] = useState(0);
  const r = COLLAPSE[fi];
  return (
    <Movie3D key={fi} duration={2.6} once onEnd={nextOnEnd(fi, startFirst<typeof fi>(FLOORS.map((_, i) => i), 0), setFi)} camera={[0, 0, 10.6]} caption={() => (r.ll > HONEST_LL ? 'One-trip cloud beats the honest fit: a cheat' : 'A big enough floor: the cheat stops paying')}
      controls={<Pills label="Covariance floor" opts={FLOORS.map((_, i) => i)} value={fi} set={setFi} name={(v) => `floor ${FLOORS[v].toExponential(0).replace('e-', 'e−')}`} />}>
      <CollapseScene fi={fi} />
    </Movie3D>
  );
}

/* ================= 5. random starts ================= */
const OB: Box = { x0: -4.7, y0: -1.2, w: 3.6, h: 2.2, xr: [START_BINS.lo, START_BINS.hi], yr: [0, Math.max(...START_BINS.counts) * 1.12] };
function StartScene({ k }: { k: StartKey }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.3)), s = STARTS[k], bw = (OB.w / START_BINS.counts.length) * 0.82;
  const sel = Math.min(START_BINS.counts.length - 1, Math.floor((s.ll - START_BINS.lo) / START_BINS.w));
  return (
    <group>
      <PlotFrame title={`${k} start`} />
      {TRIPS.map((c, i) => <Dot key={c.id} p={zp(c.z)} color={PAL[s.fit.assign[i]]} r={0.065} />)}
      {s.init.mu.map((m, c) => <Ell key={`i${c}`} mu={m} cov={s.init.cov[c]} k={1} color={GREY} dashed width={1.3} />)}
      {s.fit.params.mu.map((m, c) => <Ell key={c} mu={m} cov={s.fit.params.cov[c]} k={1} color={PAL[c]} width={2.6} />)}
      <Frame b={OB} title="100 starts, final score" xl="log-likelihood">
        {[0, 3, 6, 9, 12].map((b) => <Label key={b} position={[mx(OB, START_BINS.lo + b * START_BINS.w), OB.y0 - 0.12, 0]} size={0.09} color="#64748b">{String(Math.round(START_BINS.lo + b * START_BINS.w))}</Label>)}
      </Frame>
      {START_BINS.counts.map((n, b) => n > 0 && (
        <Bar3 key={b} x={mx(OB, START_BINS.lo + (b + 0.5) * START_BINS.w)} y0={OB.y0} h={(n / OB.yr[1]) * OB.h * g} w={bw} color={b === sel ? AMB : '#94a3b8'} top={g > 0.9 ? String(n) : undefined} />
      ))}
      <Readout p={[-4.8, 2.2, 0]} size={0.11} lines={[
        [`log-likelihood ${f1(s.ll)}, ${s.rounds} rounds`, INK],
        [`on their own route: ${pc0(s.match)}`, s.match > 0.9 ? GRN : RED],
        ['dashed = start, solid = end', SLATE],
      ]} />
    </group>
  );
}
export function StartsMovie() {
  const [k, setK] = useState<StartKey>('worst');
  return (
    <Movie3D key={k} duration={2.2} once onEnd={nextOnEnd(k, startFirst<typeof k>(['best', 'median', 'worst'], 'worst'), setK)} camera={[0, 0, 10.6]} caption={() => (k === 'best' ? 'Best of 100: one cloud per route' : k === 'median' ? 'A middle start: one cloud grabs two routes' : 'The worst start: stuck and lopsided')}
      controls={<Pills label="Start" opts={['best', 'median', 'worst'] as StartKey[]} value={k} set={setK} name={(v) => `${v} of 100`} />}>
      <StartScene k={k} />
    </Movie3D>
  );
}

/* ================= 6. similarity graphs ================= */
function GraphScene({ ds, g }: { ds: GraphDs; g: string }) {
  const t = useSceneTime(), D = DS_BY_KEY[ds], G = gOf(ds, g), b = fitBox(BZ, D.pts), grow = ease(seg(t, 0.3, 1.8));
  const n = Math.floor(G.edges.length * grow), rbf = g.startsWith('rbf');
  const bands = rbf ? [[0.5, 1.01, 0.9], [0.2, 0.5, 0.5], [0.05, 0.2, 0.22]] : [[0, 2, 0.75]];
  return (
    <group>
      <PlotFrame b={b} title={D.name} ticks={false} />
      {bands.map(([lo, hi, op], bi) => {
        const es = G.edges.slice(0, n).filter(([, , w]) => w >= lo && w < hi);
        return es.length ? <Line key={bi} segments points={es.flatMap(([i, j]) => [ap(b, D.pts[i], 0.03), ap(b, D.pts[j], 0.03)])} color="#475569" lineWidth={1} transparent opacity={op} /> : null;
      })}
      {D.pts.map((p, i) => <Dot key={i} p={ap(b, p, 0.06)} color={PAL[D.truth[i]]} r={0.075} />)}
      <Readout p={[-4.8, 2.1, 0]} size={0.115} gap={0.31} lines={[
        [G.label, INK],
        [`links drawn: ${G.edges.length}`, SLATE],
        [`pieces in the graph: ${G.comps}`, G.comps === D.k ? GRN : G.comps > D.k ? RED : SLATE],
        [`links across the groups: ${G.cross}`, G.cross === 0 ? GRN : RED],
        [`weight across: ${pc1(G.crossShare)}`, G.crossShare < 0.05 ? GRN : RED],
        [`2nd eigenvalue: ${f3(Math.max(0, G.vals[1]))}`, SLATE],
        [`clustering match: ${pc0(G.match)}`, G.match > 0.9 ? GRN : RED],
        [G.comps > D.k ? `${G.comps} pieces: result is luck` : G.comps < D.k ? 'groups glued together' : 'pieces match the groups', SLATE],
      ]} />
    </group>
  );
}
export function GraphMovie() {
  const [ds, setDs] = useState<GraphDs>('moons'), [g, setG] = useState('knn5');
  const G = gOf(ds, g);
  return (
    <Movie3D key={`${ds}${g}`} duration={2.4} once camera={[0, 0, 10.6]} caption={() => (G.cross === 0 && G.comps === DS_BY_KEY[ds].k ? 'Links stay inside each group: clean' : G.cross > 5 ? 'Too many links across: groups glued' : G.comps > DS_BY_KEY[ds].k ? 'Too few links: extra pieces' : 'Almost clean: a few links leak across')}
      controls={<><Pills label="Dataset" opts={[...GRAPH_DS_KEYS]} value={ds} set={setDs} name={(v) => DS_BY_KEY[v].name} /><Pills label="Graph" opts={GRAPH_KEYS} value={g} set={setG} name={(v) => graphName(v).replace(' nearest neighbours', '-NN')} /></>}>
      <GraphScene ds={ds} g={g} />
    </Movie3D>
  );
}
void KNN_OPTS;

/* ================= 7. the Laplacian on six nodes ================= */
const TOYC: Vec3 = [-2.6, 0.4, 0], TS = 1.0;
const MB: Box = { x0: 1.3, y0: -1.6, w: 3.0, h: 3.0, xr: [0, 6], yr: [0, 6] };
function ToyScene({ gk, v }: { gk: ToyKey; v: ToyVec }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4)), r = toyOf(gk, v), L = toyL(gk), E = toyEdges(gk);
  const pos = (i: number): Vec3 => [TOYC[0] + TOY_POS[i][0] * TS * 1.15, TOYC[1] + TOY_POS[i][1] * TS * 1.1, 0.05];
  const vmax = Math.max(...r.x.map(Math.abs), 1e-9), cs = MB.w / 6;
  return (
    <group>
      <Label position={[TOYC[0], 2.15, 0]} size={0.14} color="#334155">the graph, each node carries a number x</Label>
      {E.map(([i, j], q) => {
        const a = pos(i), b2 = pos(j), d = (r.x[i] - r.x[j]) ** 2, mx2 = (a[0] + b2[0]) / 2, my2 = (a[1] + b2[1]) / 2;
        const ox = mx2 - TOYC[0], oy = my2 - TOYC[1], ol = Math.hypot(ox, oy) || 1;
        const lp: Vec3 = ol < 0.2 ? [mx2, my2 + 0.4, 0.1] : [mx2 + (ox / ol) * 0.42, my2 + (oy / ol) * 0.3, 0.1];
        return (
          <group key={q}>
            <Line points={[a, b2]} color={d > 1e-9 ? RED : '#94a3b8'} lineWidth={d > 1e-9 ? 3 : 1.6} />
            <Label position={lp} size={0.1} color={d > 1e-9 ? RED : SLATE}>{f2(d * g)}</Label>
          </group>
        );
      })}
      {r.x.map((x, i) => (
        <group key={i}>
          <mesh position={pos(i)}><circleGeometry args={[0.27, 24]} /><meshBasicMaterial color={divColor((x / vmax) * g * 0.6)} /></mesh>
          <Label position={[pos(i)[0], pos(i)[1], 0.1]} size={0.11} color={INK}>{String(Number(x.toFixed(2))).replace('-', '−')}</Label>
        </group>
      ))}
      <Frame b={MB} title="Laplacian L = D − W">
        {L.map((row, i) => row.map((val, j) => (
          <group key={`${i}${j}`}>
            <mesh position={[MB.x0 + (j + 0.5) * cs, MB.y0 + MB.h - (i + 0.5) * cs, 0.01]}><planeGeometry args={[cs * 0.94, cs * 0.94]} /><meshBasicMaterial color={val > 0 ? '#bfdbfe' : val < 0 ? '#fed7aa' : '#f1f5f9'} /></mesh>
            <Label position={[MB.x0 + (j + 0.5) * cs, MB.y0 + MB.h - (i + 0.5) * cs, 0.05]} size={0.12} color={INK}>{String(Math.round(val))}</Label>
          </group>
        )))}
      </Frame>
      <Readout p={[-4.8, -1.35, 0]} size={0.115} gap={0.3} lines={[
        [`sum over links of (x_i − x_j)²  =  ${f2(r.sumDiffs)}`, RED],
        [`x^T L x computed from the matrix  =  ${f2(r.form)}`, INK],
        [`eigenvalues of L: ${TOY_VALS[gk].map((x) => f2(Math.max(0, x))).join(', ')}`, SLATE],
      ]} />
    </group>
  );
}
export function ToyLaplacianMovie() {
  const [gk, setGk] = useState<ToyKey>('bridge'), [v, setV] = useState<ToyVec>('split');
  const r = toyOf(gk, v);
  return (
    <Movie3D key={`${gk}${v}`} duration={2.2} once camera={[0, 0, 10.6]} caption={() => (r.form < 1e-9 ? 'No link joins different numbers: x^T L x = 0' : `Red links add their squared gaps: ${f2(r.form)}`)}
      controls={<><Pills label="Graph" opts={['bridge', 'cut'] as ToyKey[]} value={gk} set={setGk} name={(x) => (x === 'bridge' ? 'two triangles + one bridge' : 'bridge removed')} /><Pills label="Numbers on the nodes" opts={TOY_VECS} value={v} set={setV} name={(x) => TOY_VEC_NAME[x]} /></>}>
      <ToyScene gk={gk} v={v} />
    </Movie3D>
  );
}

/* ================= 8. eigenvectors and the embedding ================= */
type EView = 1 | 2 | 3 | 4 | 0;
const SX: Box = { x0: -4.7, y0: -1.5, w: 3.5, h: 2.3, xr: [-1, 1], yr: [0, 1] };
function EigScene({ ds, view }: { ds: EigDs; view: EView }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4)), D = DS_BY_KEY[ds], E = EIG[ds], b = fitBox(BZ, D.pts);
  const j = view === 0 ? 1 : view, B = E.byJ[j - 1];
  const vmax = Math.max(...B.v.map(Math.abs));
  const c0 = E.byJ[0].v, c1 = E.byJ[1].v, pad = (a: number[]) => { const lo = Math.min(...a), hi = Math.max(...a), m = Math.max(1e-6, (hi - lo) * 0.15); return [lo - m, hi + m] as [number, number]; };
  const sbx: Box = { ...SX, xr: view === 0 ? pad(c0) : [-vmax * 1.1, vmax * 1.1], yr: view === 0 ? pad(c1) : [0, 1] };
  const jit = (i: number) => 0.1 + 0.8 * ((i * 0.618034) % 1);
  return (
    <group>
      <PlotFrame b={b} title={view === 0 ? 'k-means labels' : `colour = eigenvector ${j}`} ticks={false} />
      {D.pts.map((p, i) => <Dot key={i} p={ap(b, p, 0.06)} color={view === 0 ? rgbHex(mixRgb(GREY_RGB, RGB[E.assign[i]], g)) : divColor((B.v[i] / vmax) * g)} r={0.085} />)}
      {view !== 0 ? (
        <Frame b={sbx} title={`eigenvector ${j}, every point`} xl="value (colour = real group)">
          <Line points={[at(sbx, 0, 0, 0.02) as Vec3, at(sbx, 0, 1, 0.02) as Vec3]} color={GREY} lineWidth={1} dashed dashSize={0.06} gapSize={0.05} />
          {D.pts.map((_, i) => <Dot key={i} p={at(sbx, B.v[i] * g, jit(i), 0.06) as Vec3} color={PAL[D.truth[i]]} r={0.065} />)}
        </Frame>
      ) : (
        <Frame b={sbx} title="eigenvector 2 against 1" xl="eigenvector 1">
          {D.pts.map((_, i) => <Dot key={i} p={at(sbx, c0[i], c1[i], 0.06) as Vec3} color={rgbHex(mixRgb(GREY_RGB, RGB[E.assign[i]], g))} r={0.065} />)}
        </Frame>
      )}
      <Readout p={[-4.8, 2.2, 0]} size={0.11} lines={view === 0 ? [
        [`k-means here: ${pc0(E.match)} right`, E.match > 0.9 ? GRN : RED],
        [`k-means on raw points: ${pc0(E.kmMatch)}`, SLATE],
      ] : [
        [`eigenvalue ${j}: ${f3(Math.max(0, B.val))}`, INK],
        [`group means ${f3(B.m0)}, ${f3(B.m1)}`, SLATE],
        [`spread inside a group ${f3(B.within)}`, SLATE],
        [B.split ? 'groups do not overlap' : 'groups overlap here', B.split ? GRN : RED],
      ]} />
    </group>
  );
}
export function EigenMovie() {
  const [ds, setDs] = useState<EigDs>('rings'), [view, setView] = useState<EView>(2);
  return (
    <Movie3D key={`${ds}${view}`} duration={2.4} once camera={[0, 0, 10.6]} caption={() => (view === 0 ? 'New coordinates: tight clumps, easy for k-means' : EIG[ds].byJ[view - 1].split ? `Eigenvector ${view}: each group gets its own value` : `Eigenvector ${view}: mixes both groups`)}
      controls={<><Pills label="Dataset" opts={['moons', 'rings'] as EigDs[]} value={ds} set={setDs} name={(v) => DS_BY_KEY[v].name} /><Pills label="View" opts={[1, 2, 3, 4, 0] as EView[]} value={view} set={setView} name={(v) => (v === 0 ? 'new plane + k-means' : `eigenvector ${v}`)} /></>}>
      <EigScene ds={ds} view={view} />
    </Movie3D>
  );
}
void EIG_J; void shapeOf; void toRaw; void mix; void ESTEP; void pc1;
