/**
 * Movies that belong to the DBSCAN / HDBSCAN lesson only (the main story and the older stand-alone movies live in DbscanStory.tsx).
 * Every number comes from dbscanStoryData.ts or dbscanExtraData.ts (seeded, exact), on the 118 GPS pings used throughout the lesson.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, FrameClear, Heat, Pills, Poly, type Box } from './ml1Plot';
import { AMB, BZ, Dot, GREY, INK, PAL, PlotFrame, Ring, SLATE, labelColor, rs, zp } from './DbscanStory';
import { DB, EPS, EPS_SET, GRID_RES, HDB_MCS, HV, MINPTS, MP_SET, N, PTS, VP, VT, type P } from './dbscanStoryData';
import {
  CMP, COST, DENS, DIMDATA, DIMS, DIM_BINS, LAM_MAX, MCS_RES, MCS_SET, MST, NB_COUNT, NB_MAX, PROFILE, REACH, SCALE, SPLITS, SPLIT_REAL, SW_EPS, SWEEP,
  TOY, TOY_EPS, TOY_MID, TOY_RUNS, densAt,
} from './dbscanExtraData';

const RED = '#dc2626', BLU = '#2563eb', GRN = '#16a34a', VIO = '#7c3aed', ORG = '#ea580c';
const Readout = ({ lines, p = [-4.8, 1.5, 0], size = 0.11, gap = 0.29 }: { lines: [string, string][]; p?: Vec3; size?: number; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const IDX3: readonly number[] = [0, 1, 2];
const fmt = (v: number) => v.toLocaleString('en-US');
const Tick = ({ b, x, y, txt, side }: { b: Box; x: number; y: number; txt: string; side: 'x' | 'y' }) => (
  side === 'x'
    ? <Label position={[at(b, x, y)[0], b.y0 - 0.18, 0]} size={0.1} color="#64748b">{txt}</Label>
    : <Label position={[b.x0 - 0.08, at(b, x, y)[1], 0]} size={0.1} color="#64748b" anchorX="right">{txt}</Label>
);
const Hatch = ({ b, pts, color, step = 1 }: { b: Box; pts: [number, number][]; color: string; step?: number }) => {
  const segs: Vec3[] = [];
  pts.forEach(([x, y], i) => { if (i % step === 0 && y > 0) { segs.push(at(b, x, 0, 0.03), at(b, x, y, 0.03)); } });
  return segs.length ? <Line segments points={segs} color={color} lineWidth={1.6} transparent opacity={0.45} /> : null;
};

/* ================= 1. crowded regions: a map of "how many pings within eps" ================= */
function DensScene({ mi }: { mi: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.2)), reveal = t > 0.8, d = DENS[mi], m = MP_SET[mi];
  const f = useMemo(() => (x: number, y: number) => {
    const c = densAt(x, y);
    return c >= m ? 0.5 - 0.5 * (0.35 + 0.65 * Math.min(1, c / 28)) : 0.5 + 0.12 * Math.min(1, c / m);
  }, [m]);
  return (
    <group>
      <PlotFrame title="blue = crowded enough" />
      {g > 0.05 && <Heat b={BZ} f={f} res={50} />}
      {PTS.map((p, i) => <Dot key={i} p={zp(p)} color={reveal ? (d.inside[i] ? BLU : RED) : GREY} />)}
      <Ring p={[-4.1, -1.3, 0]} r={rs(EPS)} color={AMB} w={0.02} />
      <Label position={[-3.5, -1.3, 0]} size={0.11} color={SLATE} anchorX="left">circle of radius eps</Label>
      <Readout lines={[
        [`eps ${EPS} km, minPts ${m}`, INK],
        ['colour = pings within eps', SLATE],
        [`crowded: ${f2(d.area)} of 25 km²`, BLU],
        [`pings inside: ${d.nIn} of ${N}`, BLU],
        [`pings outside: ${N - d.nIn}`, RED],
        [`strays inside: ${d.strayIn} of 8`, INK],
        ['blue pings = core pings', SLATE],
      ]} />
    </group>
  );
}
export function DensMovie() {
  const [mi, setM] = useState(1);
  return (
    <Movie3D key={mi} duration={2.2} once onEnd={nextOnEnd(mi, startFirst<typeof mi>(IDX3, 1), setM)} camera={[0, 0, 10.6]}
      caption={() => (mi === 0 ? 'minPts 3: a low bar, the crowd swells' : mi === 2 ? 'minPts 12: only dense middles qualify' : 'Crowded = an eps circle holds at least minPts')}
      controls={<Pills label="minPts" opts={IDX3} value={mi} set={setM} name={(v) => `minPts ${MP_SET[v]}`} />}>
      <DensScene mi={mi} />
    </Movie3D>
  );
}

/* ================= 2. neighbour counts of every ping vs minPts, ping by ping ================= */
const ORDER_X = PTS.map((_, i) => i).sort((a, b) => PTS[a][0] - PTS[b][0]);
const RANK = (() => { const r = new Array<number>(N).fill(0); ORDER_X.forEach((i, k) => { r[i] = k; }); return r; })();
const KIND_COL = [BLU, AMB, RED];
const HB: Box = { x0: -4.7, y0: -1.0, w: 3.6, h: 2.5, xr: [0.5, NB_MAX + 0.5], yr: [0, 30] };
function CountScene({ ei, mi }: { ei: number; mi: number }) {
  const t = useSceneTime(), prog = ease(seg(t, 0.4, 4.2)), shown = (i: number) => RANK[i] < prog * N, r = GRID_RES[ei][mi], m = MP_SET[mi];
  const counts = NB_COUNT[ei], hist = new Array<number>(NB_MAX + 1).fill(0), kinds = [0, 0, 0];
  PTS.forEach((_, i) => { if (shown(i)) { hist[counts[i]]++; kinds[r.kind[i]]++; } });
  const full = NB_COUNT[ei].reduce((h, c) => { h[c]++; return h; }, new Array<number>(NB_MAX + 1).fill(0));
  const top = Math.max(10, Math.ceil(Math.max(...full) / 5) * 5);
  const hb: Box = { ...HB, y0: -1.2, h: 2.2, yr: [0, top] };
  const bw = HB.w / NB_MAX;
  return (
    <group>
      <PlotFrame title={`eps = ${EPS_SET[ei]} km, minPts = ${m}`} />
      {PTS.map((p, i) => <Dot key={i} p={zp(p)} color={shown(i) ? KIND_COL[r.kind[i]] : GREY} />)}
      <FrameClear b={hb} title="pings by neighbour count" xl="pings inside the circle" yl="">
        {Array.from({ length: Math.floor(NB_MAX / 5) + 1 }, (_, k) => k * 5).filter((c) => c >= 1).map((c) => <Tick key={c} b={hb} x={c} y={0} txt={String(c)} side="x" />)}
        {[0, top / 2, top].map((v) => <Tick key={v} b={hb} x={0.5} y={v} txt={String(v)} side="y" />)}
      </FrameClear>
      {hist.map((h, c) => (c >= 1 && h > 0 ? (
        <mesh key={c} position={[at(hb, c, 0)[0], hb.y0 + (h / top) * hb.h * 0.5, 0.02]}><boxGeometry args={[bw * 0.82, (h / top) * hb.h, 0.1]} /><meshStandardMaterial color={c >= m ? BLU : '#f59e0b'} /></mesh>
      ) : null))}
      <Line points={[at(hb, m - 0.5, 0, 0.06), at(hb, m - 0.5, top, 0.06)]} color={RED} lineWidth={2.4} dashed dashSize={0.08} gapSize={0.05} />
      <Label position={[at(hb, m - 0.5, top)[0] + 0.08, hb.y0 + hb.h - 0.15, 0.1]} size={0.115} color={RED} anchorX="left">{`minPts = ${m}`}</Label>
      <Readout p={[-4.8, 2.4, 0]} lines={[
        [`core ${kinds[0]} · border ${kinds[1]} · noise ${kinds[2]}`, INK],
        ['blue bars: core by count', BLU], ['amber bars: too few inside', '#b45309'],
      ]} />
      <Label position={[-4.7, -2.15, 0]} size={0.11} color={SLATE} anchorX="left">{`${full.filter((_, c) => c >= m).reduce((a, b) => a + b, 0)} of ${N} pings clear the bar`}</Label>
    </group>
  );
}
export function CountMovie() {
  const [ei, setE] = useState(1), [mi, setM] = useState(1);
  return (
    <Movie3D key={`${ei}${mi}`} duration={5} once camera={[0, 0, 10.6]}
      caption={() => (ei === 0 ? 'Small circles: almost nobody has enough neighbours' : ei === 2 ? 'Huge circles: almost everyone looks crowded' : 'Each ping counted once; the red line is minPts')}
      controls={<>
        <Pills label="eps" opts={IDX3} value={ei} set={setE} name={(v) => `eps ${EPS_SET[v]}`} />
        <Pills label="minPts" opts={IDX3} value={mi} set={setM} name={(v) => `minPts ${MP_SET[v]}`} />
      </>}>
      <CountScene ei={ei} mi={mi} />
    </Movie3D>
  );
}

/* ================= 3. reachability is one-way, connectivity is two-way ================= */
function ReachScene({ mode }: { mode: 'one' | 'conn' }) {
  const t = useSceneTime(), R = REACH, c = zp(PTS[R.owner], 0.09), b = zp(PTS[R.border], 0.09);
  const arrow = ease(seg(t, 0.6, 1.4)), ring2 = ease(seg(t, 1.8, 2.6));
  const hops = R.path.length, lit = Math.min(hops, Math.max(0, Math.floor((t - 0.4) / 0.28)));
  const pathSet = new Set(R.path.slice(0, lit));
  const mix = (a: Vec3, z: Vec3, u: number): Vec3 => [a[0] + (z[0] - a[0]) * u, a[1] + (z[1] - a[1]) * u, 0.09];
  return (
    <group>
      <PlotFrame title={mode === 'one' ? 'core reaches border only' : 'border pings, core chain'} />
      {PTS.map((p, i) => <Dot key={i} p={zp(p)} color={mode === 'conn' && pathSet.has(i) ? BLU : DB.kind[i] === 0 ? '#bfdbfe' : DB.kind[i] === 1 ? AMB : '#cbd5e1'} />)}
      {mode === 'one' && <>
        <Ring p={zp(PTS[R.owner])} r={rs(EPS) * arrow} color={BLU} w={0.02} />
        <Dot p={c} color={BLU} r={0.1} />
        <Dot p={b} color={AMB} r={0.1} />
        <Line points={[c, mix(c, b, arrow)]} color={BLU} lineWidth={3} />
        {ring2 > 0 && <Ring p={zp(PTS[R.border])} r={rs(EPS) * ring2} color={RED} w={0.018} />}
        <Readout lines={[
          [`eps ${EPS} km, minPts ${MINPTS}`, INK],
          [`blue core: ${R.reachedFromOwner} pings inside`, BLU], ['so it reaches the amber one', BLU],
          ...(t > 1.8 ? ([[`amber border: ${R.countBorder} inside`, '#b45309'], [`(needs ${MINPTS}): reaches nobody`, RED], ['reach is one-way', INK]] as [string, string][]) : []),
          [`${R.nOwners} cores can claim it`, SLATE],
        ]} />
      </>}
      {mode === 'conn' && <>
        {R.path.slice(0, lit).map((id, k) => (k > 0 ? <Line key={id} points={[zp(PTS[R.path[k - 1]], 0.08), zp(PTS[id], 0.08)]} color={BLU} lineWidth={2.4} /> : null))}
        <Dot p={zp(PTS[R.pair[0]], 0.1)} color={AMB} r={0.11} />
        <Dot p={zp(PTS[R.pair[1]], 0.1)} color={AMB} r={0.11} />
        <Readout lines={[
          ['two amber border pings', INK],
          [`chain of ${R.hops + 1} core pings`, BLU],
          [`links followed: ${Math.max(0, lit - 1)} of ${R.hops}`, BLU],
          ['each link: a core ping inside', SLATE], ['the last core ping\'s circle', SLATE],
          ...(lit >= hops ? ([['density-connected: same', INK], ['cluster, via the chain', INK]] as [string, string][]) : []),
        ]} />
      </>}
    </group>
  );
}
export function ReachMovie() {
  const [m, setM] = useState<'one' | 'conn'>('one');
  return (
    <Movie3D key={m} duration={m === 'one' ? 3.4 : 0.6 + 0.28 * (REACH.path.length + 2)} once onEnd={nextOnEnd(m, startFirst<typeof m>(['one', 'conn'], 'one'), setM)} camera={[0, 0, 10.6]}
      caption={() => (m === 'one' ? 'Core reaches border; border cannot reach back' : 'Border pings join through the cores between')}
      controls={<Pills label="View" opts={['one', 'conn'] as const} value={m} set={setM} name={(v) => (v === 'one' ? 'one-way reach' : 'density-connected')} />}>
      <ReachScene mode={m} />
    </Movie3D>
  );
}

/* ================= 4. a border ping between two clusters goes to whichever grows first ================= */
const TB: Box = { x0: -3.7, y0: -1.5, w: 7.4, h: 2.1, xr: [-1.6, 1.6], yr: [-0.45, 0.45] };
function OrderScene({ run }: { run: 0 | 1 }) {
  const t = useSceneTime(), L = TOY_RUNS[run].labels, first = run === 0 ? 0 : 1;
  const tIn = (i: number) => (i === TOY_MID ? 1.4 : (i < 6 ? 0 : 1) === first ? 0.5 + 0.12 * (run === 0 ? i : i - 6) : 2.2 + 0.12 * (run === 0 ? i - 6 : i));
  const col = (i: number) => (t < tIn(i) ? GREY : i === TOY_MID ? PAL[L[TOY_MID]] : PAL[(i < 6 ? 0 : 1) === first ? 0 : 1]);
  const mid = at(TB, TOY[TOY_MID][0], TOY[TOY_MID][1], 0.09);
  return (
    <group>
      <FrameClear b={TB} title={`toy pings (eps ${TOY_EPS} km, minPts 4)`} xl="" yl="" />
      <Ring p={[mid[0], mid[1], 0.05]} r={(TOY_EPS * TB.w) / 3.2} color={AMB} w={0.02} />
      {TOY.map((p, i) => <Dot key={i} p={at(TB, p[0], p[1], 0.06) as Vec3} color={col(i)} r={0.11} />)}
      {t > 1.5 && <Ring p={[mid[0], mid[1], 0.1]} r={0.22} color={INK} w={0.026} />}
      <Label position={[mid[0], mid[1] - 0.45, 0.1]} size={0.12} color={INK}>middle ping</Label>
      <Readout p={[-4.8, 2.3, 0]} lines={[
        [run === 0 ? 'scan order: left group first' : 'scan order: right group first', INK],
        [`middle ping: ${TOY_RUNS[run].nb[TOY_MID].length} pings in its circle, below minPts 4`, SLATE],
        ['it is a border ping of BOTH groups', '#b45309'],
        ...(t > 1.5 ? ([[`first to grow takes it: the ${run === 0 ? 'left' : 'right'} group`, PAL[L[TOY_MID]]], ['the other group finds it taken', RED]] as [string, string][]) : []),
      ]} />
      <Label position={[-3.7, -2.1, 0]} size={0.115} color={SLATE} anchorX="left">cores and shapes are the same in both runs</Label>
    </group>
  );
}
export function OrderMovie() {
  const [run, setR] = useState<0 | 1>(0);
  return (
    <Movie3D key={run} duration={4} once onEnd={nextOnEnd(run, startFirst<typeof run>([0, 1], 0), setR)} camera={[0, 0, 10.6]} caption={() => 'Same pings, other scan order: middle ping switches'}
      controls={<Pills label="Scan order" opts={[0, 1] as const} value={run} set={setR} name={(v) => (v === 0 ? 'left group first' : 'right group first')} />}>
      <OrderScene run={run} />
    </Movie3D>
  );
}

/* ================= 5. sweep eps: the map and the curves move together ================= */
const SB: Box = { x0: -4.7, y0: -0.7, w: 3.6, h: 2.3, xr: [0.05, 1.2], yr: [0, 1] };
function SweepScene({ mi }: { mi: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 6.0)), S = SWEEP[mi], ix = Math.min(SW_EPS.length - 1, Math.round(u * (SW_EPS.length - 1))), row = S.rows[ix], eps = row.eps;
  const noiseShare = S.rows.map((r) => [r.eps, r.noise / N] as [number, number]), matchPts = S.rows.map((r) => [r.eps, r.match] as [number, number]);
  const cur = (v: number) => at(SB, eps, v, 0.06);
  return (
    <group>
      <PlotFrame title={`eps = ${f2(eps)} km, minPts = ${MP_SET[mi]}`} />
      {PTS.map((p, i) => <Dot key={i} p={zp(p)} color={labelColor(row.labels[i])} />)}
      {PTS.map((p, i) => (row.labels[i] < 0 ? <Ring key={i} p={zp(p)} r={0.11} color={SLATE} w={0.01} /> : null))}
      <FrameClear b={SB} title="match and noise per eps" xl="eps (km)" yl="">
        {[0.25, 0.5, 0.75, 1].map((v) => <Tick key={v} b={SB} x={0.05} y={v} txt={f2(v)} side="y" />)}
        {[0.2, 0.6, 1.0].map((v) => <Tick key={v} b={SB} x={v} y={0} txt={String(v)} side="x" />)}
      </FrameClear>
      <Poly b={SB} xy={matchPts} color={GRN} width={2.6} />
      <Poly b={SB} xy={noiseShare} color={SLATE} width={2.2} />
      {S.count > 0 && <Line points={[at(SB, S.lo, 0.02, 0.07), at(SB, S.hi, 0.02, 0.07)]} color={AMB} lineWidth={5} />}
      <Line points={[cur(0), cur(1)]} color={RED} lineWidth={2.2} />
      <Label position={[-4.7, 2.5, 0]} size={0.11} color={GRN} anchorX="left">green: match with real groups</Label>
      <Label position={[-4.7, 2.2, 0]} size={0.11} color={SLATE} anchorX="left">grey: share called noise</Label>
      <Readout p={[-4.8, -1.9, 0]} lines={[
        [`clusters ${row.k} · noise ${row.noise} · match ${pct(row.match)}`, INK],
        ...(S.count > 0 ? ([[`amber bar: best 3-cluster eps`, '#b45309'], [`${f2(S.lo)} to ${f2(S.hi)} km (${S.count} values)`, '#b45309']] as [string, string][]) : ([['no eps gives 3 clusters', '#b45309']] as [string, string][])),
      ]} />
    </group>
  );
}
export function SweepMovie() {
  const [mi, setM] = useState(1);
  return (
    <Movie3D key={mi} duration={7} once onEnd={nextOnEnd(mi, startFirst<typeof mi>(IDX3, 1), setM)} camera={[0, 0, 10.6]} caption={() => 'Sweeping eps: shredded, then right, then merged'}
      controls={<Pills label="minPts" opts={IDX3} value={mi} set={setM} name={(v) => `minPts ${MP_SET[v]}`} />}>
      <SweepScene mi={mi} />
    </Movie3D>
  );
}

/* ================= 6. units: the same pings with north in metres ================= */
function ScaleScene({ mi }: { mi: number }) {
  const t = useSceneTime(), M = SCALE.modes[mi], reveal = t > 0.5, g = ease(seg(t, 0.3, 1.2));
  const ax = Math.min(2.4, M.ax) * (BZ.w / 5) * g, ay = Math.min(2.4, M.ay) * (BZ.w / 5) * g;
  const ell: Vec3[] = Array.from({ length: 49 }, (_, k) => { const a = (k / 48) * Math.PI * 2; return [-4.1 + Math.cos(a) * Math.min(ax, 0.55), -1.3 + Math.sin(a) * Math.max(0.01, ay * Math.min(1, 0.55 / Math.max(ax, 1e-6))), 0.06]; });
  return (
    <group>
      <PlotFrame title={mi === 0 ? 'both axes in kilometres' : mi === 3 ? 'standardised axes' : 'north measured in metres'} />
      {PTS.map((p, i) => <Dot key={i} p={zp(p)} color={reveal ? labelColor(M.labels[i]) : GREY} />)}
      {reveal && PTS.map((p, i) => (M.labels[i] < 0 ? <Ring key={i} p={zp(p)} r={0.11} color={SLATE} w={0.01} /> : null))}
      <Line points={ell} color={AMB} lineWidth={2.4} />
      <Label position={[-3.5, -1.3, 0]} size={0.11} color={SLATE} anchorX="left">neighbourhood shape</Label>
      <Readout lines={[
        [M.name, INK],
        [`eps ${M.eps >= 100 ? Math.round(M.eps) : f2(M.eps)} (data units)`, INK],
        [`east ${M.ax >= 10 ? Math.round(M.ax) : f2(M.ax)} km, north ${M.ay < 0.01 ? M.ay.toExponential(1) : f2(M.ay)} km`, '#b45309'],
        [`clusters ${M.k} · noise ${M.noise} of ${N}`, INK],
        [`match ${pct(M.match)}`, M.match > 0.9 ? GRN : RED],
        ...(mi === 1 ? ([['1 km north = 1000 units:', SLATE], ['the circle is a flat sliver', SLATE]] as [string, string][]) : []),
        ...(mi === 2 ? ([['no eps rescues it: the axes', SLATE], ['still use different rulers', SLATE]] as [string, string][]) : []),
        ...(mi === 3 ? ([['each axis ÷ its own spread', SLATE], [`(${f2(SCALE.sx)} and ${f2(SCALE.sy)} km)`, SLATE]] as [string, string][]) : []),
      ]} />
    </group>
  );
}
export function ScaleMovie() {
  const [mi, setM] = useState<0 | 1 | 2 | 3>(0);
  return (
    <Movie3D key={mi} duration={2.2} once onEnd={nextOnEnd(mi, startFirst<typeof mi>([0, 1, 2, 3], 0), setM)} camera={[0, 0, 10.6]} caption={() => 'eps is one number for every axis: share a ruler'}
      controls={<Pills label="Units" opts={[0, 1, 2, 3] as const} value={mi} set={setM} name={(v) => ['km, km', 'north in metres', 'metres, best eps', 'standardised'][v]} />}>
      <ScaleScene mi={mi} />
    </Movie3D>
  );
}

/* ================= 7. cost: more pings, more features ================= */
const CB: Box = { x0: -4.5, y0: -1.2, w: 4.3, h: 2.8, xr: [0, 900], yr: [0, 800000] };
function CostScene({ mode }: { mode: 'n' | 'd' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 2.4));
  if (mode === 'n') {
    const k = Math.min(COST.length, 1 + Math.floor(g * COST.length * 0.999));
    return (
      <group>
        <FrameClear b={CB} title="distance checks needed" xl="number of pings" yl="">
          {[0, 200000, 400000, 600000, 800000].map((v) => <Tick key={v} b={CB} x={0} y={v} txt={v === 0 ? '0' : `${v / 1000}k`} side="y" />)}
          {[0, 300, 600, 900].map((v) => <Tick key={v} b={CB} x={v} y={0} txt={String(v)} side="x" />)}
        </FrameClear>
        <Poly b={CB} xy={[[0, 0], ...COST.slice(0, k).map((c) => [c.n, c.naive] as [number, number])]} color={RED} width={2.8} />
        <Poly b={CB} xy={[[0, 0], ...COST.slice(0, k).map((c) => [c.n, c.grid] as [number, number])]} color={GRN} width={2.8} />
        {COST.slice(0, k).map((c) => <Dot key={c.n} p={at(CB, c.n, c.naive, 0.08) as Vec3} color={RED} r={0.07} />)}
        {COST.slice(0, k).map((c) => <Dot key={c.n} p={at(CB, c.n, c.grid, 0.08) as Vec3} color={GRN} r={0.07} />)}
        <Readout p={[0.5, 1.5, 0]} lines={[
          ['red: compare every pair', RED], ['green: grid of eps cells', GRN],
          ['pings: pairs / grid (ratio)', INK],
          ...COST.slice(0, k).map((c) => [`${c.n}: ${fmt(c.naive)} / ${fmt(c.grid)} (${c.ratio.toFixed(1)}x)`, c.same ? '#334155' : RED] as [string, string]),
          ['same neighbours every time', SLATE],
        ]} />
      </group>
    );
  }
  const W = 2.1, gap = 0.3;
  return (
    <group>
      {DIMDATA.map((D, j) => {
        const b: Box = { x0: -4.7 + j * (W + gap), y0: -0.2, w: W, h: 1.9, xr: [0, 2], yr: [0, D.hmax] };
        const bw = b.w / DIM_BINS;
        return (
          <group key={D.d}>
            <FrameClear b={b} title={`${DIMS[j]} features`} xl="" yl="" />
            {D.hist.map((h, k) => (h > 0 ? <mesh key={k} position={[b.x0 + (k + 0.5) * bw, b.y0 + ((h / D.hmax) * b.h * g) / 2, 0.02]}><boxGeometry args={[bw * 0.85, (h / D.hmax) * b.h * g, 0.1]} /><meshStandardMaterial color={[BLU, VIO, ORG, RED][j]} /></mesh> : null))}
            <Label position={[b.x0 + 0.05, b.y0 - 0.2, 0.1]} size={0.1} color="#64748b" anchorX="left">0</Label>
            <Label position={[b.x0 + b.w / 2, b.y0 - 0.2, 0.1]} size={0.1} color="#64748b">average</Label>
            <Label position={[b.x0 + b.w, b.y0 - 0.2, 0.1]} size={0.1} color="#64748b" anchorX="right">2x</Label>
            <Label position={[b.x0 + b.w / 2, b.y0 - 0.55, 0.1]} size={0.115} color={INK}>{`spread ${pct(D.spread)}`}</Label>
            <Label position={[b.x0 + b.w / 2, b.y0 - 0.85, 0.1]} size={0.115} color="#b45309">{`${fmt(D.cellsToScan)} cells`}</Label>
          </group>
        );
      })}
      <Label position={[0, 2.35, 0]} size={0.12} color="#334155">{`distance between ${N} random pings, relative to the average`}</Label>
      <Label position={[0, -1.5, 0]} size={0.11} color={SLATE}>spread = how widely distances vary · cells = grid cells to search</Label>
      <Label position={[0, -1.85, 0]} size={0.11} color={INK}>{`farthest / nearest ping: ${DIMDATA.map((D) => `${D.contrast.toFixed(1)}`).join(' → ')} (2, 10, 50, 200 features)`}</Label>
    </group>
  );
}
export function CostMovie() {
  const [m, setM] = useState<'n' | 'd'>('n');
  return (
    <Movie3D key={m} duration={3} once onEnd={nextOnEnd(m, startFirst<typeof m>(['n', 'd'], 'n'), setM)} camera={[0, 0, 10.6]}
      caption={() => (m === 'n' ? 'Pairs grow with the square; the grid grows straight' : 'With many features all distances look alike')}
      controls={<Pills label="Cost" opts={['n', 'd'] as const} value={m} set={setM} name={(v) => (v === 'n' ? 'more pings' : 'more features')} />}>
      <CostScene mode={m} />
    </Movie3D>
  );
}

/* ================= 8. minimum spanning tree: Prim's growth, raw distance vs mutual reachability ================= */
const MB: Box = { x0: -4.7, y0: -1.9, w: 3.6, h: 1.9, xr: [0, VP.length - 1], yr: [0, 2.2] };
function MstScene({ mode }: { mode: 'raw' | 'mr' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 4.2)), E = MST[mode], edges = E.edges, show = Math.max(1, Math.floor(g * edges.length));
  const HP: Box = BZ;
  const isCross = (a: number, b: number) => VT[a] >= 0 && VT[b] >= 0 && VT[a] !== VT[b];
  const longCut = 0.55;
  return (
    <group>
      <PlotFrame title={mode === 'raw' ? 'tree on plain distance' : 'tree: mutual reachability'} b={HP} />
      {VP.map((p, k) => <Dot key={k} p={zp(p, 0.06, HP)} color={VT[k] < 0 ? RED : '#64748b'} />)}
      {edges.slice(0, show).map((e, i) => (
        <Line key={i} points={[zp(VP[e.a], 0.04, HP), zp(VP[e.b], 0.04, HP)]} color={isCross(e.a, e.b) ? AMB : e.w > longCut ? RED : VIO} lineWidth={isCross(e.a, e.b) || e.w > longCut ? 3.2 : 1.4} />
      ))}
      <FrameClear b={MB} title="link weight, Prim order" xl="link number" yl="">
        {[0, 0.5, 1, 1.5, 2].map((v) => <Tick key={v} b={MB} x={0} y={v} txt={String(v)} side="y" />)}
        {[0, 50, 100].map((v) => <Tick key={v} b={MB} x={v} y={0} txt={String(v)} side="x" />)}
      </FrameClear>
      <Poly b={MB} xy={edges.slice(0, show).map((e, i) => [i, e.w] as [number, number])} color={VIO} width={2.2} />
      {edges.slice(0, show).map((e, i) => (e.w > longCut || isCross(e.a, e.b) ? <Dot key={i} p={at(MB, i, e.w, 0.08) as Vec3} color={isCross(e.a, e.b) ? AMB : RED} r={0.07} /> : null))}
      <Readout p={[-4.8, 2.4, 0]} lines={[
        [`${show} of ${edges.length} links added`, INK],
        [`total weight ${f2(edges.slice(0, show).reduce((s, e) => s + e.w, 0))} km`, INK],
        [`median link ${f2(E.median)} km`, '#334155'],
        [`longest: ${E.top.map(f2).join(', ')} km`, '#334155'],
        [`red: over ${longCut} km (${edges.filter((e) => e.w > longCut).length} links)`, RED],
        [`amber: joins real groups (${E.nCross})`, '#b45309'],
        [`strays: ${E.nStray} links, max ${f2(E.strayMax)} km`, SLATE],
      ]} />
    </group>
  );
}
export function MstMovie() {
  const [m, setM] = useState<'raw' | 'mr'>('mr');
  return (
    <Movie3D key={m} duration={5} once onEnd={nextOnEnd(m, startFirst<typeof m>(['raw', 'mr'], 'mr'), setM)} camera={[0, 0, 10.6]}
      caption={() => (m === 'raw' ? 'Prim: add the lightest link out of the tree so far' : 'Same walk on mutual reachability: thin areas stretch')}
      controls={<Pills label="Weights" opts={['raw', 'mr'] as const} value={m} set={setM} name={(v) => (v === 'raw' ? 'plain distance' : 'mutual reachability')} />}>
      <MstScene mode={m} />
    </Movie3D>
  );
}

/* ================= 9. condensing: which splits survive the minimum cluster size ================= */
const XB: Box = { x0: -4.5, y0: -1.7, w: 9.0, h: 2.4, xr: [0, SPLITS.length], yr: [0, 40] };
function SplitScene({ mi }: { mi: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 2.2)), m = MCS_SET[mi], n = Math.floor(g * SPLITS.length), real = SPLIT_REAL(m);
  const keep: Vec3[] = [], drop: Vec3[] = [];
  SPLITS.slice(0, n).forEach((s, i) => { (s.small >= m ? keep : drop).push(at(XB, i + 0.5, 0, 0.03), at(XB, i + 0.5, Math.min(40, s.small), 0.03)); });
  return (
    <group>
      <FrameClear b={XB} title={`every split, largest scale first (${SPLITS.length})`} xl="split number" yl="">
        {[0, 10, 20, 30, 40].map((v) => <Tick key={v} b={XB} x={0} y={v} txt={String(v)} side="y" />)}
        {[0, 25, 50, 75, 100].map((v) => <Tick key={v} b={XB} x={v} y={0} txt={String(v)} side="x" />)}
      </FrameClear>
      {drop.length > 0 && <Line segments points={drop} color="#94a3b8" lineWidth={2.4} />}
      {keep.length > 0 && <Line segments points={keep} color={BLU} lineWidth={3.6} />}
      <Line points={[at(XB, 0, m, 0.06), at(XB, SPLITS.length, m, 0.06)]} color={RED} lineWidth={2} dashed dashSize={0.1} gapSize={0.06} />
      <Label position={[XB.x0 + XB.w - 0.1, at(XB, 0, m)[1] + 0.18, 0.1]} size={0.115} color={RED} anchorX="right">{`minimum cluster size ${m}`}</Label>
      <Readout p={[-4.8, 2.45, 0]} lines={[
        ['bar = size of the smaller piece in that split', INK],
        [`${SPLITS.filter((s) => s.small === 1).length} splits just peel off a single ping (bar height 1)`, SLATE],
        [`only ${real} split${real === 1 ? '' : 's'} leave${real === 1 ? 's' : ''} both pieces at ${m} pings or more (blue)`, BLU],
        [`condensed tree: ${1 + 2 * real} cluster${1 + 2 * real === 1 ? '' : 's'} (the whole, plus two pieces per blue split)`, '#334155'],
      ]} />
    </group>
  );
}
export function SplitMovie() {
  const [mi, setM] = useState<0 | 1 | 2 | 3 | 4>(1);
  return (
    <Movie3D key={mi} duration={2.8} once onEnd={nextOnEnd(mi, startFirst<typeof mi>([0, 1, 2, 3, 4], 1), setM)} camera={[0, 0, 10.6]} caption={() => `Min size ${MCS_SET[mi]}: smaller pieces fall off as noise`}
      controls={<Pills label="Minimum cluster size" opts={[0, 1, 2, 3, 4] as const} value={mi} set={setM} name={(v) => `min size ${MCS_SET[v]}`} />}>
      <SplitScene mi={mi} />
    </Movie3D>
  );
}

/* ================= 10. stability: pings alive x how long they stay together ================= */
const STB: Box = { x0: 0.4, y0: -1.5, w: 4.3, h: 3.0, xr: [0, LAM_MAX], yr: [0, 110] };
const STAB_IDS = HV.cl.map((c) => c.id).filter((i) => i > 0);
function StabScene({ id }: { id: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.6)), P = PROFILE[id], kids = P.children.map((k) => PROFILE[k]);
  const clip = (pts: [number, number][]) => pts.map(([x, y]) => [x, y * g] as [number, number]);
  return (
    <group>
      <FrameClear b={STB} title="pings still together" xl="1 / distance scale" yl="">
        {[0, 25, 50, 75, 100].map((v) => <Tick key={v} b={STB} x={0} y={v} txt={String(v)} side="y" />)}
        {[0, 4, 8, 12].map((v) => <Tick key={v} b={STB} x={v} y={0} txt={String(v)} side="x" />)}
      </FrameClear>
      <Hatch b={STB} pts={clip(P.pts)} color="#64748b" />
      <Poly b={STB} xy={clip(P.pts)} color="#334155" width={2.6} />
      {kids.map((c, j) => (
        <group key={c.id}>
          <Hatch b={STB} pts={clip(c.pts)} color={j === 0 ? BLU : ORG} />
          <Poly b={STB} xy={clip(c.pts)} color={j === 0 ? BLU : ORG} width={2.6} />
        </group>
      ))}
      <Readout p={[-4.8, 2.3, 0]} lines={[
        [`cluster ${id}: ${P.size} pings`, INK],
        [`own area: ${P.stab.toFixed(0)} (grey)`, '#334155'],
        ...(kids.length ? ([
          [`two children: ${P.childSum.toFixed(0)} (colour)`, BLU],
          [P.childSum > P.stab ? 'children win: replaced' : 'parent wins: kept', INK],
        ] as [string, string][]) : ([['no children to compare', SLATE], [P.kept ? 'so it is kept' : '', INK]] as [string, string][])),
        ['area = pings x time together', SLATE],
        ['scale shrinks to the right', SLATE],
      ]} />
    </group>
  );
}
export function StabMovie() {
  const [id, setId] = useState<number>(STAB_IDS[0]);
  return (
    <Movie3D key={id} duration={2} once onEnd={nextOnEnd(id, startFirst<typeof id>(STAB_IDS, STAB_IDS[0]), setId)} camera={[0, 0, 10.6]} caption={() => 'Stability: pings x how long they stay together'}
      controls={<Pills label="Cluster" opts={STAB_IDS} value={id} set={setId} name={(v) => `cluster ${v} (${HV.cl[v].size} pings)`} />}>
      <StabScene id={id} />
    </Movie3D>
  );
}

/* ================= 11. the minimum cluster size knob ================= */
function McsScene({ di, mi }: { di: number; mi: number }) {
  const t = useSceneTime(), R = MCS_RES[di][mi], pts: P[] = di === 0 ? VP : PTS, reveal = t > 0.5;
  return (
    <group>
      <PlotFrame title={`min cluster size ${R.m}`} />
      {pts.map((p, i) => <Dot key={i} p={zp(p)} color={reveal ? labelColor(R.labels[i]) : GREY} />)}
      {reveal && pts.map((p, i) => (R.labels[i] < 0 ? <Ring key={i} p={zp(p)} r={0.11} color={SLATE} w={0.01} /> : null))}
      <Readout lines={[
        [`min size ${R.m}, minPts ${MINPTS}`, INK],
        [`clusters ${R.k} (real 3) · noise ${R.noise}`, INK],
        [`match ${pct(R.match)}`, R.match > 0.9 ? GRN : RED],
        [`condensed tree: ${R.nCond} clusters`, SLATE],
        ['size → clusters / noise', '#334155'],
        ...MCS_RES[di].map((x) => [`${x.m} → ${x.k} / ${x.noise}`, x.m === R.m ? INK : SLATE] as [string, string]),
        ...(R.k === 0 ? ([['no split leaves two big pieces', RED]] as [string, string][]) : R.k === 2 ? ([['tight groups fall below size', '#b45309'], ['and merge into one', '#b45309']] as [string, string][]) : []),
      ]} />
    </group>
  );
}
export function McsMovie() {
  const [di, setD] = useState<0 | 1>(0), [mi, setM] = useState<0 | 1 | 2 | 3 | 4>(1);
  return (
    <Movie3D key={`${di}${mi}`} duration={1.8} once camera={[0, 0, 10.6]}
      caption={() => (mi >= 3 ? 'Too large a minimum: real clusters become noise' : mi === 0 ? 'Tiny minimum: bigger tree, same winners' : `Size ${HDB_MCS} sits in a wide safe range`)}
      controls={<>
        <Pills label="Data" opts={[0, 1] as const} value={di} set={setD} name={(v) => (v === 0 ? 'varying density' : 'crescents')} />
        <Pills label="Minimum cluster size" opts={[0, 1, 2, 3, 4] as const} value={mi} set={setM} name={(v) => `min size ${MCS_SET[v]}`} />
      </>}>
      <McsScene di={di} mi={mi} />
    </Movie3D>
  );
}

/* ================= 12. k-means vs DBSCAN vs HDBSCAN on moons, rings and blobs ================= */
function CmpScene({ di }: { di: number }) {
  const t = useSceneTime(), D = CMP[di], reveal = t > 0.5, W = 3.0;
  const cols = [
    { x0: -4.85, title: `k-means (k = ${D.k})`, labels: D.km.labels, match: D.km.match, sub: 'always round cells' },
    { x0: -1.5, title: 'DBSCAN (elbow eps)', labels: D.db.labels, match: D.db.match, sub: `eps ${f2(D.db.eps)}, ${D.db.noise} noise` },
    { x0: 1.85, title: 'HDBSCAN (size 10)', labels: D.hd.labels, match: D.hd.match, sub: `${D.hd.k} clusters, ${D.hd.noise} noise` },
  ];
  return (
    <group>
      {cols.map((c, j) => {
        const b: Box = { x0: c.x0, y0: -1.3, w: W, h: W, xr: [-2.5, 2.5], yr: [-2.5, 2.5] };
        return (
          <group key={j}>
            <FrameClear b={b} title={c.title} xl="" yl="" />
            {D.pts.map((p, i) => <Dot key={i} p={at(b, p[0], p[1], 0.06) as Vec3} color={reveal ? labelColor(c.labels[i]) : GREY} r={0.055} />)}
            <Label position={[c.x0 + W / 2, -1.65, 0]} size={0.125} color={c.match > 0.9 ? GRN : RED}>{`match ${pct(c.match)}`}</Label>
            <Label position={[c.x0 + W / 2, -1.95, 0]} size={0.105} color={SLATE}>{c.sub}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.45, 0]} size={0.11} color={SLATE}>{`${D.name}: ${D.n} pings · best single eps ${f2(D.db.bestEps)} gives ${pct(D.db.bestMatch)}`}</Label>
    </group>
  );
}
export function CmpMovie() {
  const [di, setD] = useState(0);
  return (
    <Movie3D key={di} duration={1.8} once onEnd={nextOnEnd(di, startFirst<typeof di>(IDX3, 0), setD)} camera={[0, 0, 10.6]}
      caption={() => (di === 2 ? 'Round blobs: k-means is as good as the rest' : 'Curved shapes: k-means cuts across, others follow')}
      controls={<Pills label="Data" opts={IDX3} value={di} set={setD} name={(v) => CMP[v].name} />}>
      <CmpScene di={di} />
    </Movie3D>
  );
}
