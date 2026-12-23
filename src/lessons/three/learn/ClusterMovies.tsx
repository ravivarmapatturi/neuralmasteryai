/**
 * Movies that belong to the k-means / hierarchical lesson only (the main story lives in ClusterStory.tsx). Every number comes
 * from clusterStoryData.ts or clusterExtraData.ts (seeded, exact), on the same 30 customers used throughout the lesson.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { DataTexture, NearestFilter, RGBAFormat } from 'three';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, FrameClear as Frame, Pills, mx, my, type Box } from './ml1Plot';
import { CUST, LINKS, N, NIT, PTS, byK, type Linkage, type P } from './clusterStoryData';
import {
  CELLS, CELL_BOX, CELL_RES, CHAIN, CUTSTEP, FAILS, GAP, GAP_B, GAP_KS, HALF, MB, MB_BATCHES, MB_ITERS, MB_N, MB_SHOW, PP_KEYS, PP_STATES, STAIRS,
  clustersAt, type CellKey,
} from './clusterExtraData';
import { PAL } from './ClusterStory';

const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', SLATE = '#64748b', GRN = '#16a34a', VIO = '#7c3aed', RED = '#dc2626';
const dn = (v: number) => (v < 0.005 ? 'no change' : `−${v.toFixed(2)}`);
const f2 = (v: number) => v.toFixed(2);
const pc0 = (v: number) => `${Math.round(v * 100)}%`, pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;
const CN = ['blue', 'orange', 'green', 'purple', 'pink', 'teal'];

const BZ: Box = { x0: 0.4, y0: -1.9, w: 3.7, h: 3.7, xr: [-2.5, 2.5], yr: [-2.5, 2.5] };
const zp = (p: P, z = 0.06, b: Box = BZ): Vec3 => at(b, p[0], p[1], z) as Vec3;

const Readout = ({ lines, p = [-4.8, 1.6, 0], size = 0.12, gap = 0.29 }: { lines: [string, string][]; p?: Vec3; size?: number; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Dot = ({ p, color, r = 0.085 }: { p: Vec3; color: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 14, 12]} /><meshStandardMaterial color={color} /></mesh>;
const Ring = ({ p, color = INK, r = 0.14, w = 0.018 }: { p: Vec3; color?: string; r?: number; w?: number }) => (
  <mesh position={[p[0], p[1], 0.07]}><torusGeometry args={[r, w, 8, 32]} /><meshBasicMaterial color={color} /></mesh>
);
const Centroid = ({ p, c, s = 1 }: { p: Vec3; c: number; s?: number }) => (
  <group position={[p[0], p[1], 0.1]} scale={s}>
    <mesh><octahedronGeometry args={[0.17]} /><meshStandardMaterial color={PAL[c % PAL.length]} /></mesh>
    <mesh><torusGeometry args={[0.23, 0.02, 8, 28]} /><meshBasicMaterial color={INK} /></mesh>
  </group>
);
function PlotFrame({ title, b = BZ, xl = 'visits per month (standardised)', yl = 'spend (standardised)' }: { title?: string; b?: Box; xl?: string; yl?: string }) {
  return (
    <Frame b={b} title={title} xl={xl} yl={yl}>
      {[-2, -1, 0, 1, 2].map((v) => <Label key={`x${v}`} position={[at(b, v, b.yr[0])[0], b.y0 - 0.28, 0]} size={0.09} color="#64748b">{String(v)}</Label>)}
      {[-2, -1, 0, 1, 2].map((v) => <Label key={`y${v}`} position={[b.x0 - 0.08, at(b, b.xr[0], v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label>)}
    </Frame>
  );
}
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const sqDist = (a: P, b: P) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const nearestIdx = (p: P, cent: P[]) => { let b = 0, bd = Infinity; cent.forEach((c, j) => { const d = sqDist(p, c); if (d < bd) { bd = d; b = j; } }); return b; };

/* ================= 1. Voronoi cells ================= */
function CellTex({ cent }: { cent: P[] }) {
  const tex = useMemo(() => {
    const data = new Uint8Array(CELL_RES * CELL_RES * 4);
    for (let j = 0; j < CELL_RES; j++) for (let i = 0; i < CELL_RES; i++) {
      const p: P = [CELL_BOX.lo + ((i + 0.5) / CELL_RES) * (CELL_BOX.hi - CELL_BOX.lo), CELL_BOX.lo + ((j + 0.5) / CELL_RES) * (CELL_BOX.hi - CELL_BOX.lo)];
      const c = hex(PAL[nearestIdx(p, cent)]), k = (j * CELL_RES + i) * 4;
      for (let q = 0; q < 3; q++) data[k + q] = Math.round(255 + (c[q] - 255) * 0.2);
      data[k + 3] = 255;
    }
    const t = new DataTexture(data, CELL_RES, CELL_RES, RGBAFormat);
    t.magFilter = NearestFilter; t.needsUpdate = true;
    return t;
  }, [cent]);
  return <mesh position={[BZ.x0 + BZ.w / 2, BZ.y0 + BZ.h / 2, -0.01]}><planeGeometry args={[BZ.w, BZ.h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}
function CellScene({ k }: { k: CellKey }) {
  const t = useSceneTime(), show = ease(seg(t, 0.2, 1.2)), s = CELLS.find((c) => c.key === k)!;
  const { a, b, p, d } = s.mid;
  return (
    <group>
      <PlotFrame title="cells: nearest centre wins" />
      <CellTex cent={s.cent} />
      {CUST.map((c, i) => <Dot key={c.id} p={zp(PTS[i])} color={PAL[nearestIdx(PTS[i], s.cent)]} r={0.075} />)}
      {s.cent.map((c, ci) => <Centroid key={ci} p={zp(c)} c={ci} s={show} />)}
      <Line points={[zp(s.cent[a], 0.08), zp(p, 0.08)]} color={INK} lineWidth={1.6} dashed dashSize={0.07} gapSize={0.05} />
      <Line points={[zp(s.cent[b], 0.08), zp(p, 0.08)]} color={INK} lineWidth={1.6} dashed dashSize={0.07} gapSize={0.05} />
      <Dot p={zp(p, 0.12)} color={AMB} r={0.07} />
      <Readout lines={[
        [s.name, INK],
        ...s.cent.map((_, c): [string, string] => [`${CN[c]}: ${pc0(s.share[c])} of map, ${s.counts[c]} customers`, PAL[c]]),
        ['amber dot: halfway between the two', SLATE],
        [`closest centres, ${f2(d)} from each: a tie`, SLATE],
      ]} p={[-4.8, 2.0, 0]} size={0.11} />
    </group>
  );
}
export function CellsMovie() {
  const [k, setK] = useState<CellKey>('start');
  const cap: Record<CellKey, string> = {
    start: 'The starting centres already cut the plane in cells',
    r2: 'After one round the borders slide towards the groups',
    final: 'Final centres: three cells of nearly equal area',
    k6: 'More centres, smaller cells',
  };
  return (
    <Movie3D key={k} duration={1.8} once onEnd={nextOnEnd(k, startFirst<typeof k>(CELLS.map((c) => c.key) as CellKey[], 'start'), setK)} camera={[0, 0, 10.6]} caption={() => cap[k]}
      controls={<Pills label="Centres" opts={CELLS.map((c) => c.key) as CellKey[]} value={k} set={setK} name={(v) => CELLS.find((c) => c.key === v)!.name} />}>
      <CellScene k={k} />
    </Movie3D>
  );
}

/* ================= 2. k-means++ D-squared probabilities ================= */
const PBX = { x0: -4.7, y0: -1.2, h: 2.0 };
const PMAX = Math.max(...PP_STATES.map((s) => s.maxP));
function PPScene({ k }: { k: string }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4)), s = PP_STATES.find((x) => x.key === k)!;
  const order = s.probs.map((_, i) => i).sort((x, y) => s.probs[y] - s.probs[x] || x - y);
  const bw = 0.145, uni = 1 / N;
  return (
    <group>
      <PlotFrame title="bigger dot = likelier pick" />
      {CUST.map((c, i) => <Dot key={c.id} p={zp(PTS[i])} color={PAL[c.g]} r={0.04 + (s.probs[i] / PMAX) * 0.09 * g} />)}
      {s.have.map((c, ci) => <Centroid key={ci} p={zp(c)} c={ci} />)}
      <Ring p={zp(PTS[s.chosen], 0.07)} color={AMB} r={0.2} w={0.03} />
      {order.map((i, x) => <Bar3 key={i} x={PBX.x0 + 0.1 + x * bw} y0={PBX.y0} h={(s.probs[i] / PMAX) * PBX.h * g} w={0.1} color={i === s.chosen ? AMB : PAL[CUST[i].g]} />)}
      <Line points={[[PBX.x0, PBX.y0, 0], [PBX.x0 + N * bw + 0.1, PBX.y0, 0]]} color="#94a3b8" lineWidth={1.2} />
      <Line points={[[PBX.x0, PBX.y0 + (uni / PMAX) * PBX.h, 0.02], [PBX.x0 + N * bw + 0.1, PBX.y0 + (uni / PMAX) * PBX.h, 0.02]]} color={RED} lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[PBX.x0 + 2.2, PBX.y0 - 0.28, 0]} size={0.105} color="#475569">{`likeliest first, colour = group`}</Label>
      <Label position={[PBX.x0 + 2.2, PBX.y0 - 0.55, 0]} size={0.105} color={RED}>{`dashed: equal chance, 1 in 30 = ${pc1(uni)}`}</Label>
      <Readout p={[-4.8, 2.2, 0]} lines={[
        [s.mode === 'd2' ? 'k-means++: chance ∝ squared distance' : 'plain random: equal chance for all', INK],
        [`centres so far: customers ${s.haveIds.join(', ')}`, SLATE],
        [`group with no centre yet: ${pc1(s.pNewGroup)}`, s.pNewGroup > 0.7 ? GRN : RED],
        [`likeliest #${s.maxId} ${pc1(s.maxP)}, amber ring #${s.chosen} ${pc1(s.pChosen)}`, '#b45309'],
      ]} size={0.11} />
    </group>
  );
}
export function PlusPlusMovie() {
  const [k, setK] = useState(PP_KEYS[0]);
  const nm = (v: string) => { const s = PP_STATES.find((x) => x.key === v)!; return `${s.round === 2 ? '2nd' : '3rd'} centre, ${s.mode === 'd2' ? 'k-means++' : 'random'}`; };
  return (
    <Movie3D key={k} duration={1.8} once onEnd={nextOnEnd(k, startFirst<typeof k>(PP_KEYS, PP_KEYS[0]), setK)} camera={[0, 0, 10.6]} caption={() => (k.endsWith('d2') ? 'k-means++: far-away customers get the biggest bars' : 'Plain random: every customer gets the same bar')}
      controls={<Pills label="Pick" opts={PP_KEYS} value={k} set={setK} name={nm} />}>
      <PPScene k={k} />
    </Movie3D>
  );
}

/* ================= 3. the two halves of one Lloyd round ================= */
const SB: Box = { x0: -4.7, y0: -0.9, w: 3.6, h: 2.2, xr: [0.5, 2 * NIT + 0.5], yr: [0, 70] };
function HalfScene({ r }: { r: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.8, 2.0)), h = HALF[r - 1], it = h.it;
  return (
    <group>
      <PlotFrame title="customer-to-centre sticks" />
      {CUST.map((c, i) => <Dot key={c.id} p={zp(PTS[i])} color={PAL[it.assign[i]]} r={0.075} />)}
      {CUST.map((c, i) => (
        <group key={c.id}>
          <Line points={[zp(PTS[i], 0.03), zp(it.cent[it.assign[i]], 0.03)]} color={GREY} lineWidth={1.2} transparent opacity={0.7 * (1 - u)} />
          <Line points={[zp(PTS[i], 0.04), zp(it.next[it.assign[i]], 0.04)]} color={PAL[it.assign[i]]} lineWidth={1.4} transparent opacity={0.8 * u} />
        </group>
      ))}
      {it.cent.map((c, ci) => <Ring key={ci} p={zp(c)} color={PAL[ci]} r={0.2} />)}
      {it.cent.map((c, ci) => <Centroid key={ci} p={zp([lerp(c[0], it.next[ci][0], u), lerp(c[1], it.next[ci][1], u)] as P)} c={ci} />)}
      <Frame b={SB} title="inertia after each half-step" xl="round (left dot A, right dot U)">
        {HALF.map((h, i) => <Label key={h.round} position={[at(SB, 2 * i + 1.5, 0)[0], SB.y0 - 0.14, 0]} size={0.09} color="#64748b">{String(h.round)}</Label>)}
        {[0, 20, 40, 60].map((v) => <Label key={v} position={[SB.x0 - 0.08, at(SB, 0.5, v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label>)}
      </Frame>
      <Line points={STAIRS.map((s, i) => at(SB, i + 1, s.v, 0.04) as Vec3)} color={VIO} lineWidth={2.2} />
      {STAIRS.map((s, i) => <Dot key={s.label} p={at(SB, i + 1, s.v, 0.06) as Vec3} color={s.round === r ? (s.kind === 'assign' ? AMB : GRN) : VIO} r={s.round === r ? 0.1 : 0.06} />)}
      <Readout p={[-4.8, -1.95, 0]} size={0.11} gap={0.27} lines={[
        [`A${r}, after assigning: ${f2(h.afterAssign)}`, '#b45309'],
        [`U${r}, after moving centres: ${f2(h.afterUpdate)} (${dn(h.updateDrop)})`, GRN],
        [`next assignment: ${f2(h.nextAssign)} (${dn(h.assignDrop)})`, INK],
        ['grey sticks: old centres · colour: new', SLATE],
      ]} />
    </group>
  );
}
export function HalfStepMovie() {
  const [r, setR] = useState(1);
  const rounds = Array.from({ length: NIT }, (_, i) => i + 1);
  return (
    <Movie3D key={r} duration={2.6} once onEnd={nextOnEnd(r, startFirst<typeof r>(rounds, 1), setR)} camera={[0, 0, 10.6]} caption={() => `Round ${r}: both halves lower the inertia`}
      controls={<Pills label="Round" opts={rounds} value={r} set={setR} name={(v) => `round ${v}`} />}>
      <HalfScene r={r} />
    </Movie3D>
  );
}

/* ================= 4. three more ways k-means fails ================= */
const SQ = 3.4;
const LBX: Box = { x0: -4.75, y0: -1.5, w: SQ, h: SQ, xr: [0, 1], yr: [0, 1] };
const RBX: Box = { x0: 0.75, y0: -1.5, w: SQ, h: SQ, xr: [0, 1], yr: [0, 1] };
const fitBox = (b: Box, pts: P[]): Box => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const half = (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2) * 1.12;
  return { ...b, xr: [cx - half, cx + half], yr: [cy - half, cy + half] };
};
function FailScene({ ds }: { ds: string }) {
  const t = useSceneTime(), show = ease(seg(t, 0.3, 1.4)), L = FAILS.find((x) => x.key === ds)!;
  const lb = fitBox(LBX, L.pts), rb = fitBox(RBX, L.pts);
  return (
    <group>
      <Frame b={lb} title="the real groups" />
      <Frame b={rb} title="what k-means found" />
      {L.pts.map((p, i) => <group key={i}><Dot p={at(lb, p[0], p[1], 0.06) as Vec3} color={PAL[L.truth[i]]} r={0.07} /><Dot p={at(rb, p[0], p[1], 0.06) as Vec3} color={PAL[L.run.assign[i]]} r={0.07} /></group>)}
      {L.run.cent.map((c, ci) => <Centroid key={ci} p={at(rb, c[0], c[1], 0.1) as Vec3} c={ci} s={show} />)}
      <Label position={[0, -2.2, 0]} size={0.12} color={INK}>{`k-means, k = 2: ${L.sizes.join(' and ')} points per cluster · ${pc0(L.purity)} match the real groups`}</Label>
      <Label position={[0, -2.55, 0]} size={0.12} color={L.single > L.purity ? GRN : RED}>{`for comparison, single-linkage cut into 2: ${L.sSizes.join(' and ')} points · ${pc0(L.single)} match`}</Label>
    </group>
  );
}
export function FailMovie() {
  const [k, setK] = useState(FAILS[0].key);
  const cap: Record<string, string> = {
    spread: 'Different spread: the border drifts into the loose group',
    stretched: 'Long strips: split left and right, not top and bottom',
    rings: 'Ring in a ring: no straight border separates them',
  };
  return (
    <Movie3D key={k} duration={1.6} once onEnd={nextOnEnd(k, startFirst<typeof k>(FAILS.map((f) => f.key), FAILS[0].key), setK)} camera={[0, 0, 10.6]} caption={() => cap[k]}
      controls={<Pills label="Dataset" opts={FAILS.map((f) => f.key)} value={k} set={setK} name={(v) => FAILS.find((f) => f.key === v)!.name} />}>
      <FailScene ds={k} />
    </Movie3D>
  );
}

/* ================= 5. single linkage chains over a bridge ================= */
const CB: Box = { x0: -4.8, y0: -1.5, w: 3.5, h: 3.3, xr: [-3.4, 3.4], yr: [-1.5, 3.3] };
const HB: Box = { x0: 1.0, y0: -1.2, w: 4.0, h: 2.4, xr: [0.4, 6.6], yr: [0, 1] };
function ChainScene({ link }: { link: Linkage }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.4)), P = CHAIN.per.find((x) => x.link === link)!;
  const maxH = Math.max(...P.heights);
  return (
    <group>
      <Frame b={CB} title={`${link}: cut into 2 clusters`} />
      {CHAIN.pts.map((p, i) => (
        <group key={i}>
          <Dot p={at(CB, p[0], p[1], 0.06) as Vec3} color={PAL[P.lab[i]]} r={0.08} />
          {CHAIN.truth[i] >= 2 && <Ring p={at(CB, p[0], p[1], 0.06) as Vec3} color={INK} r={0.13} />}
        </group>
      ))}
      <Label position={[CB.x0 + 1.75, CB.y0 - 0.25, 0]} size={0.105} color={SLATE}>ringed: 4 bridge points + 1 stray</Label>
      <Frame b={HB} title="the last six join heights">
        {P.heights.map((_, i) => <Label key={i} position={[at(HB, i + 1, 0)[0], HB.y0 - 0.14, 0]} size={0.09} color="#64748b">{`→${6 - i}`}</Label>)}
      </Frame>
      {P.heights.map((h, i) => <Bar3 key={i} x={at(HB, i + 1, 0)[0]} y0={HB.y0} h={(h / maxH) * HB.h * 0.85 * g} w={0.34} color={i >= 4 ? PAL[3] : '#94a3b8'} top={f2(h)} />)}
      <Label position={[HB.x0 + 2.0, HB.y0 - 0.45, 0]} size={0.105} color="#475569">arrow: clusters left after that join</Label>
      <Label position={[0, -2.3, 0]} size={0.12} color={INK}>{`cluster sizes ${P.sizes.join(' / ')} · the two real blobs are split with ${pc0(P.purity)} accuracy`}</Label>
      <Label position={[0, -2.65, 0]} size={0.12} color={SLATE}>{`without the bridge and the stray, ${link} would get ${pc0(P.cleanPurity)}${link === 'single' ? ' (single is excellent on clean data)' : ''}`}</Label>
    </group>
  );
}
export function ChainMovie() {
  const [l, setL] = useState<Linkage>('single');
  return (
    <Movie3D key={l} duration={2.0} once onEnd={nextOnEnd(l, startFirst<typeof l>(LINKS, 'single'), setL)} camera={[0, 0, 10.6]} caption={() => (l === 'single' ? 'Single: the bridge glues the blobs, the stray splits off' : `${l}: the bridge cannot glue the blobs together`)}
      controls={<Pills label="Linkage" opts={LINKS} value={l} set={setL} name={(v) => v} />}>
      <ChainScene link={l} />
    </Movie3D>
  );
}

/* ================= 6. clusters against the cut height ================= */
const KB: Box = { x0: -4.7, y0: -1.25, w: 3.8, h: 2.3, xr: [0, 1], yr: [0, 9] };
const LB = { x0: 1.1, y0: -1.25, h: 2.3 };
function CutStepScene({ link }: { link: Linkage }) {
  const t = useSceneTime(), C = CUTSTEP[link], kb: Box = { ...KB, xr: [0, C.maxH * 1.05] };
  const best = C.life.find((l) => l.k === C.best)!, target = (best.lo + best.hi) / 2, h = lerp(0, target, ease(seg(t, 0.4, 2.8)));
  const stair: [number, number][] = [[0, N]];
  C.heights.forEach((x, i) => { stair.push([x, N - i]); stair.push([x, N - i - 1]); });
  const maxLife = Math.max(...C.life.map((l) => l.life));
  return (
    <group>
      <Frame b={kb} title="clusters vs cut height" xl="cut height (vertical axis: clusters, up to 9)">
        {Array.from({ length: Math.floor((C.maxH * 1.05) / (C.maxH < 3.2 ? 0.5 : 1)) + 1 }, (_, i) => i * (C.maxH < 3.2 ? 0.5 : 1)).map((v) => <Label key={v} position={[at(kb, v, 0)[0], kb.y0 - 0.14, 0]} size={0.09} color="#64748b">{C.maxH < 3.2 ? v.toFixed(1) : String(v)}</Label>)}
        {[1, 3, 5, 7, 9].map((v) => <Label key={v} position={[kb.x0 - 0.08, at(kb, 0, v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label>)}
      </Frame>
      <Line points={stair.map(([x, y]) => at(kb, x, y, 0.04) as Vec3)} color={VIO} lineWidth={2.4} />
      <Line points={[at(kb, h, 0, 0.07), at(kb, h, 9, 0.07)]} color={RED} lineWidth={2} dashed dashSize={0.1} gapSize={0.07} />
      <Dot p={at(kb, h, clustersAt(link, h), 0.1) as Vec3} color={AMB} r={0.1} />
      <Label position={[at(kb, h, 9)[0] + 0.1, kb.y0 + kb.h - 0.15, 0.1]} size={0.11} color={RED} anchorX="left">{`cut ${f2(h)} → ${clustersAt(link, h)}`}</Label>
      <Frame b={{ x0: LB.x0, y0: LB.y0, w: 3.7, h: LB.h, xr: [0, 1], yr: [0, 1] }} title="how long each count lasts" />
      {C.life.map((l, i) => <Bar3 key={l.k} x={LB.x0 + 0.35 + i * 0.5} y0={LB.y0} h={(l.life / maxLife) * (LB.h - 0.5) * ease(seg(t, 0.4 + i * 0.1, 1.4 + i * 0.1))} w={0.32} color={l.k === C.best ? GRN : '#94a3b8'} top={l.life / maxLife > 0.2 ? f2(l.life) : undefined} bottom={`${l.k}`} />)}
      <Label position={[LB.x0 + 1.85, LB.y0 - 0.6, 0]} size={0.105} color="#475569">number of clusters k</Label>
      <Label position={[0, -2.55, 0]} size={0.12} color={INK}>{`${link}: k = ${C.best} lasts longest (${f2(best.life)}), ${C.ratio.toFixed(1)}× the runner-up`}</Label>
      <Label position={[0, -2.9, 0]} size={0.115} color={SLATE}>{`cutting anywhere on the long flat step of k = ${C.best} gives the same clusters`}</Label>
    </group>
  );
}
export function CutStepMovie() {
  const [l, setL] = useState<Linkage>('average');
  return (
    <Movie3D key={l} duration={3.4} once onEnd={nextOnEnd(l, startFirst<typeof l>(LINKS, 'average'), setL)} camera={[0, 0, 10.6]} caption={() => 'Sweep the cut up: the count steps down at every join'}
      controls={<Pills label="Linkage" opts={LINKS} value={l} set={setL} name={(v) => v} />}>
      <CutStepScene link={l} />
    </Movie3D>
  );
}

/* ================= 7. mini-batch k-means ================= */
const MBP: Box = { x0: -4.8, y0: -1.5, w: 3.4, h: 3.3, xr: [-2.5, 2.5], yr: [-2.5, 2.5] };
const MBC: Box = { x0: 1.2, y0: -1.2, w: 3.5, h: 2.4, xr: [3, 5.7], yr: [0, 0.06] };
const lg = (v: number) => Math.log10(v);
function MiniScene({ b }: { b: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.8)), row = MB.rows.find((r) => r.b === b)!;
  const n = Math.max(1, Math.round(g * (row.trail.length - 1)));
  return (
    <group>
      <PlotFrame b={MBP} title={`${MB_N.toLocaleString()} customers (1 in 40)`} />
      {MB_SHOW.map((p, i) => <Dot key={i} p={zp(p, 0.04, MBP)} color="#cbd5e1" r={0.045} />)}
      {[0, 1, 2].map((c) => (
        <group key={c}>
          <Line points={row.trail.slice(0, n + 1).map((s) => zp(s[c], 0.08, MBP))} color={PAL[c]} lineWidth={2.2} dashed dashSize={0.07} gapSize={0.05} />
          <Centroid p={zp(row.trail[n][c], 0, MBP)} c={c} />
          <Ring p={zp(MB.fullCent[c], 0.05, MBP)} color={INK} r={0.3} w={0.012} />
        </group>
      ))}
      <Frame b={MBC} title="extra inertia vs full (labels: batch)" xl="distance computations (log scale)">
        {[3, 4, 5].map((v) => <Label key={v} position={[at(MBC, v, 0)[0], MBC.y0 - 0.14, 0]} size={0.09} color="#64748b">{`10^${v}`}</Label>)}
        {[0, 0.02, 0.04, 0.06].map((v) => <Label key={v} position={[MBC.x0 - 0.08, at(MBC, 3, v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{`${Math.round(v * 100)}%`}</Label>)}
      </Frame>
      {MB.rows.map((r) => (
        <group key={r.b}>
          <Dot p={at(MBC, lg(r.ops), r.worse, 0.06) as Vec3} color={r.b === b ? AMB : VIO} r={r.b === b ? 0.11 : 0.07} />
          <Label position={[at(MBC, lg(r.ops), r.worse)[0], at(MBC, lg(r.ops), r.worse)[1] + 0.22, 0.1]} size={0.1} color={INK}>{String(r.b)}</Label>
        </group>
      ))}
      <Dot p={at(MBC, lg(MB.fullOps), 0, 0.06) as Vec3} color={INK} r={0.09} />
      <Label position={[at(MBC, lg(MB.fullOps), 0)[0], at(MBC, lg(MB.fullOps), 0)[1] + 0.22, 0.1]} size={0.1} color={INK}>full</Label>
      <Label position={[0, -2.7, 0]} size={0.12} color={INK}>{`batch ${b} × ${MB_ITERS} steps: ${row.ops.toLocaleString()} distances vs ${Math.round(MB.fullOps).toLocaleString()} for full k-means (${row.saving >= 10 ? Math.round(row.saving) : row.saving.toFixed(1)}× fewer)`}</Label>
      <Label position={[0, -3.0, 0]} size={0.115} color={SLATE}>{`inertia ${pc1(row.worse)} above full on average · best seed ${pc1(row.best)}, worst seed ${pc1(row.worst)} · black rings: full k-means centres`}</Label>
    </group>
  );
}
export function MiniBatchMovie() {
  const [b, setB] = useState<(typeof MB_BATCHES)[number]>(10);
  return (
    <Movie3D key={b} duration={2.4} once onEnd={nextOnEnd(b, startFirst<typeof b>(MB_BATCHES, 10), setB)} camera={[0, 0, 10.6]} caption={() => `Mini-batch with ${b} customers per step`}
      controls={<Pills label="Batch" opts={MB_BATCHES} value={b} set={setB} name={(v) => `batch ${v}`} />}>
      <MiniScene b={b} />
    </Movie3D>
  );
}

/* ================= 8. gap statistic ================= */
const GP: Box = { x0: -4.8, y0: -1.4, w: 3.2, h: 3.2, xr: [-2.5, 2.5], yr: [-2.5, 2.5] };
const GE: Box = { x0: 1.2, y0: 0.95, w: 3.4, h: 1.2, xr: [0.5, 8.5], yr: [0, 4.6] };
const GG: Box = { x0: 1.2, y0: -1.65, w: 3.4, h: 1.2, xr: [0.5, 8.5], yr: [-0.5, 1.2] };
function GapScene({ k }: { k: number }) {
  const t = useSceneTime(), show = ease(seg(t, 0.2, 1.2)), b = byK(k);
  return (
    <group>
      <PlotFrame b={GP} title={`k = ${k} on the 30 customers`} />
      {CUST.map((c, i) => <Dot key={c.id} p={zp(PTS[i], 0.06, GP)} color={PAL[b.assign[i] % PAL.length]} r={0.075} />)}
      {b.cent.map((c, ci) => <Centroid key={ci} p={zp(c, 0, GP)} c={ci} s={show} />)}
      <Frame b={GE} title="log of spread inside clusters">
        {GAP_KS.map((v) => <Label key={v} position={[at(GE, v, 0)[0], GE.y0 - 0.14, 0]} size={0.085} color="#64748b">{String(v)}</Label>)}
      </Frame>
      <Line points={GAP_KS.map((v, i) => at(GE, v, GAP.data[i], 0.04) as Vec3)} color={VIO} lineWidth={2.2} />
      <Line points={GAP_KS.map((v, i) => at(GE, v, GAP.refMean[i], 0.04) as Vec3)} color={SLATE} lineWidth={2.2} dashed dashSize={0.08} gapSize={0.05} />
      {GAP_KS.map((v, i) => <group key={v}>
        <Dot p={at(GE, v, GAP.data[i], 0.06) as Vec3} color={v === k ? AMB : VIO} r={v === k ? 0.1 : 0.06} />
        <Line points={[at(GE, v, GAP.refMean[i] - GAP.refSd[i], 0.05), at(GE, v, GAP.refMean[i] + GAP.refSd[i], 0.05)]} color={SLATE} lineWidth={1.4} />
      </group>)}
      <Label position={[GE.x0 + 1.7, GE.y0 - 0.4, 0.1]} size={0.1} color={VIO}>solid: our data</Label>
      <Label position={[GE.x0 + 1.7, GE.y0 - 0.65, 0.1]} size={0.1} color={SLATE}>{`dashed: ${GAP_B} clouds with no groups`}</Label>
      <Frame b={GG} title="gap = dashed − solid (± 1 spread)" xl="k">
        {GAP_KS.map((v) => <Label key={v} position={[at(GG, v, GG.yr[0])[0], GG.y0 - 0.14, 0]} size={0.085} color="#64748b">{String(v)}</Label>)}
      </Frame>
      <Line points={[at(GG, 0.5, 0, 0.03), at(GG, 8.5, 0, 0.03)]} color="#94a3b8" lineWidth={1} />
      {GAP_KS.map((v, i) => {
        const y0 = my(GG, 0), h = (GAP.gap[i] / (GG.yr[1] - GG.yr[0])) * GG.h * show;
        return (
          <group key={v}>
            <Bar3 x={mx(GG, v)} y0={y0} h={h} w={0.26} color={v === GAP.pick ? GRN : v === k ? AMB : '#94a3b8'} />
            <Line points={[at(GG, v, GAP.gap[i] - GAP.s[i], 0.12), at(GG, v, GAP.gap[i] + GAP.s[i], 0.12)]} color={INK} lineWidth={1.4} />
          </group>
        );
      })}
      <Label position={[0, -2.6, 0]} size={0.12} color={INK}>{`k = ${k}: gap ${GAP.gap[k - 1] >= 0 ? '' : '−'}${Math.abs(GAP.gap[k - 1]).toFixed(2)} ± ${GAP.s[k - 1].toFixed(2)}${k === GAP.pick ? ' · the smallest k that passes the rule' : ''}`}</Label>
      <Label position={[0, -2.95, 0]} size={0.115} color={SLATE}>{`rule: take the smallest k whose gap is at least the next gap minus its spread → k = ${GAP.pick} (green)`}</Label>
    </group>
  );
}
export function GapMovie() {
  const [k, setK] = useState<(typeof GAP_KS)[number]>(3);
  return (
    <Movie3D key={k} duration={1.8} once onEnd={nextOnEnd(k, startFirst<typeof k>(GAP_KS, 3), setK)} camera={[0, 0, 10.6]} caption={() => `Gap statistic at k = ${k}`}
      controls={<Pills label="k" opts={GAP_KS} value={k} set={setK} name={(v) => `k = ${v}`} />}>
      <GapScene k={k} />
    </Movie3D>
  );
}
