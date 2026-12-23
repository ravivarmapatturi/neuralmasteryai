/**
 * Movies that belong to the k-NN lesson only (the main story and its first movies live in KnnStory.tsx).
 * Every number comes from knnExtraData.ts / knnStoryData.ts (seeded, exact).
 *  RanksMovie (scaling reshuffles the neighbours), Metrics3Movie (Euclidean / Manhattan / cosine), ImbalanceMovie (rare class
 *  swamped, three voting rules), KdSearchMovie (traced search), SpeedMovie (cost vs size and dimension),
 *  HistMovie (distances bunching up), ExtrapMovie (k-NN regression outside the data).
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, Frame, Pills, type Box } from './ml1Plot';
import { LTRAIN } from './linregData';
import { K_VOTE, KTRAIN, QUERY, zs } from './knnStoryData';
import {
  EXTRAP, HIST, HIST_BINS, HIST_DIMS, HIST_MAX, IMB, KD_TRACE, METRICS3, QANGLE, QZ, RANKS, SPEED_D, SPEED_N, type Metric3,
} from './knnExtraData';

const INK = '#0f172a', POS = '#16a34a', NEG = '#dc2626', AMB = '#f59e0b', GREY = '#94a3b8', VIO = '#7c3aed', BLUE = '#2563eb', SLATE = '#64748b';
const COL = (y: number) => (y > 0 ? POS : NEG);
const Dot = ({ p, c = BLUE, r = 0.07 }: { p: Vec3; c?: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={c} /></mesh>;
const Ring = ({ p, color = INK, r = 0.14 }: { p: Vec3; color?: string; r?: number }) => <mesh position={[p[0], p[1], 0.06]}><torusGeometry args={[r, 0.018, 8, 32]} /><meshBasicMaterial color={color} /></mesh>;
const Query = ({ p, s = 1 }: { p: Vec3; s?: number }) => <mesh position={p} scale={s}><octahedronGeometry args={[0.15]} /><meshStandardMaterial color={AMB} /></mesh>;
const Readout = ({ lines, p = [-4.7, 1.3, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Rect = ({ x0, y0, x1, y1, c, o = 0.2, z = 0.01 }: { x0: number; y0: number; x1: number; y1: number; c: string; o?: number; z?: number }) => (
  <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, z]}><planeGeometry args={[Math.abs(x1 - x0), Math.abs(y1 - y0)]} /><meshBasicMaterial color={c} transparent opacity={o} toneMapped={false} /></mesh>
);
const shortWord = (y: number) => (y > 0 ? '→ sells fast' : '→ does not sell');

/* ================= 1. scaling reshuffles who is near ================= */
const ROW = (rank: number): number => 1.95 - rank * 0.265;
function RanksScene() {
  const t = useSceneTime(), u = ease(seg(t, 0.8, 3.2)), R = RANKS;
  const xL = 0.4, xR = 4.4;
  const top = Math.max(0, 1 - seg(t, 0, 0.6));
  void top;
  return (
    <group>
      <Rect x0={xL - 0.35} y0={ROW(K_VOTE - 1) - 0.14} x1={xR + 0.35} y1={ROW(0) + 0.14} c="#ddd6fe" o={0.45} />
      <Label position={[xL, 2.45, 0]} size={0.13} color={INK}>raw units</Label>
      <Label position={[xR, 2.45, 0]} size={0.13} color={INK}>standardised</Label>
      <Label position={[(xL + xR) / 2, ROW(1), 0.02]} size={0.1} color={VIO}>nearest 3</Label>
      {R.rows.map((r) => {
        const yA = ROW(r.rankRaw), yB = ROW(r.rankStd), yC = lerp(yA, yB, u);
        return (
          <group key={r.f.id}>
            <Line points={[[xL, yA, 0.03], [lerp(xL, xR, u), yC, 0.03]]} color={COL(r.f.y)} lineWidth={1.4} transparent opacity={0.55} />
            <Dot p={[xL, yA, 0.05]} c={COL(r.f.y)} r={0.06} />
            <Dot p={[lerp(xL, xR, u), yC, 0.06]} c={COL(r.f.y)} r={0.075} />
            {u > 0.98 && <Dot p={[xR, yB, 0.07]} c={COL(r.f.y)} r={0.075} />}
          </group>
        );
      })}
      {R.idsRaw.map((id) => <Ring key={`a${id}`} p={[xL, ROW(R.rows.find((r) => r.f.id === id)!.rankRaw), 0]} color={VIO} r={0.14} />)}
      {u > 0.98 && R.idsStd.map((id) => <Ring key={`b${id}`} p={[xR, ROW(R.rows.find((r) => r.f.id === id)!.rankStd), 0]} color={VIO} r={0.14} />)}
      <Label position={[-4.9, 2.45, 0]} size={0.1} color={SLATE} anchorX="left">rows: nearest (top) to farthest</Label>
      <Readout lines={[
        [`raw: nearest 3 ${R.idsRaw.map((i) => '#' + i).join(' ')}`, INK],
        [`${R.voteRaw.pos} sold · ${R.voteRaw.neg} not ${shortWord(R.voteRaw.y)}`, COL(R.voteRaw.y)],
        [u > 0.98 ? `scaled: nearest 3 ${R.idsStd.map((i) => '#' + i).join(' ')}` : 'standardising…', INK],
        [u > 0.98 ? `${R.voteStd.pos} sold · ${R.voteStd.neg} not ${shortWord(R.voteStd.y)}` : '', COL(R.voteStd.y)],
        [`only ${R.shared} of 3 neighbours stay`, VIO],
        [`one flat moves ${R.maxMove} places`, '#b45309'],
      ]} p={[-4.9, 1.7, 0]} />
    </group>
  );
}
export const RanksMovie = () => <Movie3D duration={4.6} once camera={[0, 0, 10.6]} caption={() => 'Same flats, same new flat: only the units changed'}><RanksScene /></Movie3D>;

/* ================= 2. Euclidean, Manhattan, cosine ================= */
const ZB: Box = { x0: -1.2, y0: -1.9, w: 3.8, h: 3.8, xr: [-2.4, 2.4], yr: [-2.4, 2.4] };
const zat = (z: [number, number], zz = 0.05) => at(ZB, z[0], z[1], zz) as Vec3;
function Metrics3Scene({ m }: { m: Metric3 }) {
  const t = useSceneTime(), show = ease(seg(t, 0.3, 1.6)), info = METRICS3.find((x) => x.m === m)!, r = info.kth * show, qz = QZ;
  let shape: Vec3[] = [];
  let extra: Vec3[][] = [];
  if (m === 'euclid') shape = Array.from({ length: 65 }, (_, i) => zat([qz[0] + r * Math.cos((i / 64) * 2 * Math.PI), qz[1] + r * Math.sin((i / 64) * 2 * Math.PI)], 0.03));
  else if (m === 'manhattan') shape = [[qz[0] + r, qz[1]], [qz[0], qz[1] + r], [qz[0] - r, qz[1]], [qz[0], qz[1] - r], [qz[0] + r, qz[1]]].map((p) => zat(p as [number, number], 0.03));
  else {
    const th = Math.acos(Math.max(-1, 1 - info.kth)) * show, ray = (a: number): Vec3[] => { const c = Math.cos(a), s = Math.sin(a), L = 2.4 / Math.max(Math.abs(c), Math.abs(s)); return [zat([0, 0], 0.03), zat([c * L, s * L], 0.03)]; };
    shape = ray(QANGLE + th); extra = [ray(QANGLE - th), ray(QANGLE)];
  }
  return (
    <group>
      <Frame b={ZB} title="standardised flats (size across, km up)" />
      <Rect x0={ZB.x0} y0={at(ZB, 0, 0)[1] - 0.005} x1={ZB.x0 + ZB.w} y1={at(ZB, 0, 0)[1] + 0.005} c="#cbd5e1" o={0.8} />
      <Rect x0={at(ZB, 0, 0)[0] - 0.005} y0={ZB.y0} x1={at(ZB, 0, 0)[0] + 0.005} y1={ZB.y0 + ZB.h} c="#cbd5e1" o={0.8} />
      {KTRAIN.map((l) => <Dot key={l.id} p={zat(zs(l))} c={COL(l.y)} r={0.08} />)}
      <Line points={shape} color={VIO} lineWidth={2.4} />
      {extra.map((e, i) => <Line key={i} points={e} color={VIO} lineWidth={i === 1 ? 1.2 : 2.4} dashed={i === 1} dashSize={0.1} gapSize={0.07} />)}
      {info.nbs.slice(0, K_VOTE).map((n) => <Ring key={n.f.id} p={zat(zs(n.f))} color={VIO} />)}
      <Query p={zat(qz, 0.08)} />
      {m === 'cosine' && <Dot p={zat([0, 0], 0.06)} c={INK} r={0.06} />}
      <Readout lines={[
        [m === 'euclid' ? 'Euclidean: a circle' : m === 'manhattan' ? 'Manhattan: a diamond' : 'Cosine: a wedge', INK],
        [`nearest 3: ${info.ids.map((i) => '#' + i).join(' ')}`, VIO],
        [`${info.vote.pos} sold · ${info.vote.neg} not`, INK],
        [shortWord(info.vote.y), COL(info.vote.y)],
        [`leave-one-out ${info.loo}/16`, SLATE],
        [`validation ${info.val}/4`, SLATE],
      ]} p={[-4.9, 1.3, 0]} />
      <Label position={[-4.9, -0.7, 0]} size={0.1} color={SLATE} anchorX="left">{m === 'cosine' ? 'angle only, seen from the' : 'ringed = the 3 nearest'}</Label>
      <Label position={[-4.9, -0.95, 0]} size={0.1} color={SLATE} anchorX="left">{m === 'cosine' ? 'average flat (black dot)' : 'to the new flat'}</Label>
    </group>
  );
}
export function Metrics3Movie() {
  const [m, setM] = useState<Metric3>('euclid');
  return (
    <Movie3D key={m} duration={2.0} once onEnd={nextOnEnd(m, startFirst<typeof m>(['euclid', 'manhattan', 'cosine'], 'euclid'), setM)} camera={[0, 0, 10.4]} caption={() => (m === 'euclid' ? 'Euclidean: a circle of equal distance' : m === 'manhattan' ? 'Manhattan: a diamond of equal distance' : 'Cosine: a wedge of equal angle, any length')}
      controls={<Pills label="Metric" opts={['euclid', 'manhattan', 'cosine'] as Metric3[]} value={m} set={setM} name={(v) => (v === 'euclid' ? 'Euclidean' : v === 'manhattan' ? 'Manhattan' : 'cosine')} />}>
      <Metrics3Scene m={m} />
    </Movie3D>
  );
}

/* ================= 3. class imbalance ================= */
const IB: Box = { x0: -0.6, y0: -2.05, w: 5.2, h: 4.1, xr: [-3, 3.6], yr: [-3, 3.2] };
type Mode = 'uniform' | 'distance' | 'balanced';
const MODE_NAME: Record<Mode, string> = { uniform: 'plain vote', distance: 'weighted by 1/distance', balanced: 'class-balanced' };
function ImbScene({ k, mode }: { k: number; mode: Mode }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.4)), row = IMB.row(k, mode);
  return (
    <group>
      <Frame b={IB} title="60 common (blue) vs 8 rare (orange) stored flats" />
      {IMB.train.filter((p) => p.c === 0).map((p, i) => <Dot key={`c${i}`} p={at(IB, p.x, p.y, 0.04) as Vec3} c="#93c5fd" r={0.055} />)}
      {IMB.testRare.map((p, i) => <mesh key={`t${i}`} position={at(IB, p.x, p.y, 0.06) as Vec3} scale={g}><octahedronGeometry args={[0.085]} /><meshStandardMaterial color={row.caught[i] ? POS : NEG} /></mesh>)}
      {IMB.train.filter((p) => p.c === 1).map((p, i) => <Dot key={`r${i}`} p={at(IB, p.x, p.y, 0.08) as Vec3} c="#ea580c" r={0.1} />)}
      <Readout lines={[
        [`k = ${k}, ${MODE_NAME[mode]}`, INK],
        [`rare flats caught: ${(row.recall * 100).toFixed(0)}%`, row.recall >= 0.7 ? POS : NEG],
        [`common flats right: ${(row.specificity * 100).toFixed(0)}%`, BLUE],
        [`average of the two: ${(row.balanced * 100).toFixed(0)}%`, '#b45309'],
      ]} p={[-4.9, 1.6, 0]} />
      <Label position={[-4.9, 0.25, 0]} size={0.1} color={SLATE} anchorX="left">green: rare flat caught</Label>
      <Label position={[-4.9, -0.03, 0]} size={0.1} color={SLATE} anchorX="left">red: rare flat missed</Label>
      <Label position={[-4.9, -0.38, 0]} size={0.1} color={SLATE} anchorX="left">tested on 40 new rare flats</Label>
      <Label position={[-4.9, -0.66, 0]} size={0.1} color={SLATE} anchorX="left">and 40 new common ones</Label>
      <Label position={[-4.9, -1.05, 0]} size={0.1} color={SLATE} anchorX="left">rare caught at this k:</Label>
      {IMB.modes.map((mo, i) => <Label key={mo} position={[-4.9, -1.35 - i * 0.28, 0]} size={0.1} color={mo === mode ? INK : SLATE} anchorX="left">{`${MODE_NAME[mo as Mode]}: ${(IMB.row(k, mo).recall * 100).toFixed(0)}%`}</Label>)}
    </group>
  );
}
export function ImbalanceMovie() {
  const [k, setK] = useState<1 | 5 | 15 | 31>(15);
  const [mode, setMode] = useState<Mode>('uniform');
  return (
    <Movie3D key={`${k}${mode}`} duration={1.8} once camera={[0, 0, 10.6]} caption={() => (mode === 'uniform' && k >= 15 ? 'Big k, plain vote: the common class outvotes every rare flat' : `k = ${k}, ${MODE_NAME[mode]}`)}
      controls={<><Pills label="k" opts={IMB.KS} value={k} set={setK} name={(v) => `k = ${v}`} /><Pills label="Votes" opts={IMB.modes as Mode[]} value={mode} set={setMode} name={(v) => MODE_NAME[v]} /></>}>
      <ImbScene k={k} mode={mode} />
    </Movie3D>
  );
}

/* ================= 4. KD-tree search, traced ================= */
const KB: Box = { x0: 0.9, y0: -2.15, w: 4.3, h: 4.3, xr: [0, 1], yr: [0, 1] };
function KdScene() {
  const t = useSceneTime(), K = KD_TRACE, N = Math.min(K.visited, Math.floor(seg(t, 0.8, 0.8 + K.visited * 0.45) * (K.visited + 0.99)));
  const done = N >= K.visited, pr = done ? ease(seg(t, 0.8 + K.visited * 0.45 + 0.2, 0.8 + K.visited * 0.45 + 1.0)) : 0;
  const ev = N > 0 ? K.events[N - 1] : undefined, seen = new Set(K.events.slice(0, N).map((e) => e.id));
  const bestR = ev ? ev.best : 0;
  const circle = Array.from({ length: 65 }, (_, i) => at(KB, K.q[0] + bestR * Math.cos((i / 64) * 2 * Math.PI), K.q[1] + bestR * Math.sin((i / 64) * 2 * Math.PI), 0.03) as Vec3);
  return (
    <group>
      <Frame b={KB} title="64 stored points and the tree's cuts" />
      {pr > 0 && K.prunedBoxes.map((b, i) => { const a = at(KB, b.lo[0], b.lo[1]), c = at(KB, b.hi[0], b.hi[1]); return <Rect key={i} x0={a[0]} y0={a[1]} x1={c[0]} y1={c[1]} c="#94a3b8" o={0.35 * pr} z={0.02} />; })}
      {K.events.slice(0, N).map((e, i) => {
        const a = e.ax === 0 ? at(KB, e.split, e.lo[1]) : at(KB, e.lo[0], e.split), b = e.ax === 0 ? at(KB, e.split, e.hi[1]) : at(KB, e.hi[0], e.split);
        return <Line key={i} points={[[a[0], a[1], 0.03], [b[0], b[1], 0.03]]} color="#cbd5e1" lineWidth={1} />;
      })}
      {K.pts.map((p, i) => <Dot key={i} p={at(KB, p[0], p[1], 0.05) as Vec3} c={seen.has(i) ? AMB : '#94a3b8'} r={seen.has(i) ? 0.075 : 0.05} />)}
      {ev && <Line points={circle} color={VIO} lineWidth={2} />}
      {ev && <Ring p={at(KB, K.pts[ev.bestId][0], K.pts[ev.bestId][1]) as Vec3} color={VIO} r={0.15} />}
      <Query p={at(KB, K.q[0], K.q[1], 0.09) as Vec3} />
      <Readout lines={[
        [`distance computations: ${N} of ${K.N}`, INK],
        [`brute force would do all ${K.N}`, SLATE],
        [ev ? `closest so far: ${ev.best.toFixed(3)}` : 'start at the top cut', VIO],
        [done ? `${K.N - K.visited} points skipped, same answer` : '', POS],
      ]} p={[-4.9, 1.6, 0]} />
      <Rect x0={-4.9} y0={-0.55} x1={-4.9 + (N / K.N) * 3.4} y1={-0.4} c={AMB} o={1} z={0.02} />
      <Rect x0={-4.9} y0={-0.85} x1={-1.5} y1={-0.7} c="#94a3b8" o={1} z={0.02} />
      <Label position={[-4.9, -0.25, 0]} size={0.1} color={SLATE} anchorX="left">k-d tree (amber)</Label>
      <Label position={[-4.9, -1.0, 0]} size={0.1} color={SLATE} anchorX="left">{`brute force (grey): ${K.N}`}</Label>
      <Label position={[-4.9, -1.5, 0]} size={0.1} color={SLATE} anchorX="left">a cut is skipped when the circle</Label>
      <Label position={[-4.9, -1.75, 0]} size={0.1} color={SLATE} anchorX="left">cannot reach across it</Label>
      {done && <Label position={[-4.9, -2.1, 0]} size={0.1} color={SLATE} anchorX="left">grey blocks: whole regions never opened</Label>}
    </group>
  );
}
export const KdSearchMovie = () => <Movie3D duration={0.8 + KD_TRACE.visited * 0.45 + 2.0} once camera={[0, 0, 10.6]} caption={() => 'Skip every region the circle cannot reach'}><KdScene /></Movie3D>;

/* ================= 5. KD-tree cost vs size and vs dimension ================= */
function SpeedScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 2.2)), mx = Math.log10(40000), H = 3.0;
  const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n % 1000 ? 1 : 0)}k` : String(Math.round(n)));
  return (
    <group>
      <Label position={[-2.7, 2.35, 0]} size={0.11} color={INK}>distance computations per query (log scale)</Label>
      <Label position={[-2.7, 2.08, 0]} size={0.1} color={SLATE}>2 features, more stored flats</Label>
      <Line points={[[-5, -1.8, 0], [0.1, -1.8, 0]]} color={SLATE} lineWidth={1.2} />
      {SPEED_N.map((s, i) => {
        const x = -4.35 + i * 1.3;
        return (
          <group key={s.N}>
            <Bar3 x={x - 0.22} y0={-1.8} h={Math.max(0.02, (Math.log10(s.N) / mx) * H * g)} w={0.38} color={GREY} top={g > 0.8 ? fmt(s.N) : undefined} />
            <Bar3 x={x + 0.22} y0={-1.8} h={Math.max(0.02, (Math.log10(Math.max(1, s.visited)) / mx) * H * g)} w={0.38} color={AMB} top={g > 0.8 ? s.visited.toFixed(0) : undefined} bottom={undefined} />
            <Label position={[x, -2.1, 0]} size={0.11} color="#334155">{`${fmt(s.N)} flats`}</Label>
          </group>
        );
      })}
      <Label position={[-4.9, -2.55, 0]} size={0.1} color={SLATE} anchorX="left">grey: brute force · amber: k-d tree (average of 40-100 random queries)</Label>
      <Label position={[2.9, 2.35, 0]} size={0.125} color={INK}>share of 5000 points still opened</Label>
      <Label position={[2.9, 2.08, 0]} size={0.1} color={SLATE}>more features, same 5000 points</Label>
      <Line points={[[0.8, -1.8, 0], [5.0, -1.8, 0]]} color={SLATE} lineWidth={1.2} />
      <Label position={[3.2, -2.3, 0]} size={0.1} color={SLATE}>number of features</Label>
      {SPEED_D.map((s, i) => {
        const v = s.visited / s.N;
        return <Bar3 key={s.dim} x={1.4 + i * 1.1} y0={-1.8} h={Math.max(0.02, v * H * g)} w={0.6} color={v > 0.5 ? NEG : AMB} top={g > 0.8 ? (v < 0.1 ? `${(v * 100).toFixed(1)}%` : `${(v * 100).toFixed(0)}%`) : undefined} bottom={`${s.dim}`} />;
      })}
    </group>
  );
}
export const SpeedMovie = () => <Movie3D duration={3.6} once camera={[0, 0, 10.6]} caption={() => 'Cheap as data grows, weaker as features grow'}><SpeedScene /></Movie3D>;

/* ================= 6. distances bunch up ================= */
function HistScene() {
  const t = useSceneTime(), bw = 0.3, x0 = -3.2;
  return (
    <group>
      <Label position={[0, 2.45, 0]} size={0.12} color={INK}>distance from one query to 400 random points, ÷ their average</Label>
      {HIST.map((h, ri) => {
        const y0 = 1.45 - ri * 0.95, g = ease(seg(t, 0.3 + ri * 0.7, 1.3 + ri * 0.7)), mxc = Math.max(...h.counts);
        return (
          <group key={h.d}>
            <Line points={[[x0, y0, 0], [x0 + HIST_BINS * bw, y0, 0]]} color="#cbd5e1" lineWidth={1} />
            {h.counts.map((c, b) => <mesh key={b} position={[x0 + (b + 0.5) * bw, y0 + (Math.max(0.01, (c / mxc) * 0.7 * g)) / 2, 0]}><boxGeometry args={[bw * 0.86, Math.max(0.01, (c / mxc) * 0.7 * g), 0.05]} /><meshStandardMaterial color={ri === 0 ? BLUE : ri === 1 ? '#0891b2' : ri === 2 ? '#ea580c' : NEG} /></mesh>)}
            <Label position={[-4.9, y0 + 0.3, 0]} size={0.125} color={INK} anchorX="left">{`${h.d} feature${h.d > 1 ? 's' : ''}`}</Label>
            {g > 0.9 && <Label position={[x0 + HIST_BINS * bw + 0.25, y0 + 0.35, 0]} size={0.1} color={SLATE} anchorX="left">{`nearest ${h.near.toFixed(2)} · farthest ${h.far.toFixed(2)}`}</Label>}
          </group>
        );
      })}
      <Line points={[[x0 + (HIST_BINS * bw) / HIST_MAX, -2.3, 0], [x0 + (HIST_BINS * bw) / HIST_MAX, 2.1, 0]]} color={VIO} lineWidth={1.2} dashed dashSize={0.1} gapSize={0.08} />
      <Label position={[x0 + (HIST_BINS * bw) / HIST_MAX, -2.5, 0]} size={0.1} color={VIO}>the average (1.0)</Label>
      <Label position={[-4.9, -2.1, 0]} size={0.1} color={SLATE} anchorX="left">each row scaled to its tallest bar</Label>
      <Label position={[x0 + 0.1, -2.5, 0]} size={0.1} color={SLATE} anchorX="left">0</Label>
      <Label position={[x0 + HIST_BINS * bw - 0.1, -2.5, 0]} size={0.1} color={SLATE} anchorX="right">2.0</Label>
    </group>
  );
}
export const HistMovie = () => <Movie3D duration={4.4} once camera={[0, 0, 10.6]} caption={() => `At ${HIST_DIMS[HIST_DIMS.length - 1]} features every point is equally far`}><HistScene /></Movie3D>;

/* ================= 7. k-NN regression outside the data ================= */
const XB: Box = { x0: -0.2, y0: -1.9, w: 5.2, h: 3.7, xr: [40, 260], yr: [30, 150] };
function ExtrapScene() {
  const t = useSceneTime(), show = ease(seg(t, 0.3, 1.8)), E = EXTRAP;
  const xs = Array.from({ length: 221 }, (_, i) => 40 + i).filter((x) => x <= 40 + 220 * show);
  const a = at(XB, E.maxSize, 30), b = at(XB, 260, 150);
  return (
    <group>
      <Frame b={XB} title="size → price, beyond the stored sizes" xl="size (m²)" yl="price (₹ lakh)" />
      <Rect x0={a[0]} y0={XB.y0} x1={b[0]} y1={XB.y0 + XB.h} c="#fde68a" o={0.35} />
      <Label position={[(a[0] + b[0]) / 2, XB.y0 + XB.h - 0.25, 0]} size={0.1} color="#b45309">no stored houses</Label>
      <Line points={xs.map((x) => at(XB, x, E.line(x), 0.03) as Vec3)} color={BLUE} lineWidth={2.2} />
      <Line points={xs.map((x) => at(XB, x, E.knn(x), 0.04) as Vec3)} color={VIO} lineWidth={2.4} />
      {LTRAIN.map((h) => <Dot key={h.id} p={at(XB, h.size, h.price, 0.06) as Vec3} c="#0f172a" r={0.07} />)}
      {show > 0.95 && <>
        <Dot p={at(XB, E.far, E.lineFar, 0.08) as Vec3} c={BLUE} r={0.1} />
        <Dot p={at(XB, E.far, E.knnFar, 0.08) as Vec3} c={VIO} r={0.1} />
      </>}
      <Readout lines={[
        [`a ${E.far} m² flat, 3 nearest`, INK],
        [`straight line: ₹${E.lineFar.toFixed(0)} L`, BLUE],
        [`k-NN (k = 3): ₹${E.knnFar.toFixed(0)} L`, VIO],
        [`avg of the 3 biggest stored:`, SLATE],
        [E.top3.map((h) => `${h.price}`).join(', '), SLATE],
      ]} p={[-4.9, 1.5, 0]} />
      <Label position={[-4.9, -0.9, 0]} size={0.1} color={SLATE} anchorX="left">k-NN can only answer with</Label>
      <Label position={[-4.9, -1.15, 0]} size={0.1} color={SLATE} anchorX="left">prices it has already seen;</Label>
      <Label position={[-4.9, -1.4, 0]} size={0.1} color={SLATE} anchorX="left">past the edge: a flat line</Label>
    </group>
  );
}
export const ExtrapMovie = () => <Movie3D duration={3.4} once camera={[0, 0, 10.6]} caption={() => 'Past the biggest stored house, k-NN goes flat'}><ExtrapScene /></Movie3D>;
void QUERY;
