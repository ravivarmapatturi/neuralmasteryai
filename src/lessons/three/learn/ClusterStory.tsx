/**
 * Clustering (k-means and hierarchical) as ONE continuous story (clusterStoryData.ts), like KnnStory / LogRegStory.
 *  0 30 unlabelled customers → 1 scale the two features → 2 customers fly onto the plot (all grey) → 3 pick k = 3 and
 *  the starting centres → 4 assign / move, round by round, until nothing changes → 5 a new customer joins a cluster.
 * Plus stand-alone movies: inertia per round, lucky / unlucky / k-means++ starts, choosing k (elbow + silhouette),
 * the limits of k-means, a dendrogram growing while the closest pair merges, the four linkages, and cutting the tree.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, FrameClear as Frame, Pills, type Box } from './ml1Plot';
import {
  BEST_INERTIA, BY_K, CUST, INITS, INIT_IDS, K, KS_ALL, KS_PILL, LIMS, LINKS, LINK_NAME, N, NEWC, NEWZ, NEW_D, NEW_H, NEW_K, NIT,
  PTS, RUN, SCALE, TREES, treeInfo, type InitKey, type Linkage, type P,
} from './clusterStoryData';

const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', SLATE = '#64748b';
export const PAL = ['#2563eb', '#ea580c', '#16a34a', '#7c3aed', '#db2777', '#0891b2', '#ca8a04', '#475569'];
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/* the main square plot: standardised visits across, standardised spend up */
const BZ: Box = { x0: 0.4, y0: -1.9, w: 3.7, h: 3.7, xr: [-2.5, 2.5], yr: [-2.5, 2.5] };
const zp = (p: P, z = 0.06, b: Box = BZ): Vec3 => at(b, p[0], p[1], z) as Vec3;
const gridC = (i: number): Vec3 => [-4.3 + (i % 10) * 0.95, 1.35 - Math.floor(i / 10) * 1.15, 0];

const Readout = ({ lines, p = [-4.8, 1.5, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Ring = ({ p, color = INK, r = 0.14 }: { p: Vec3; color?: string; r?: number }) => (
  <mesh position={[p[0], p[1], 0.07]}><torusGeometry args={[r, 0.018, 8, 32]} /><meshBasicMaterial color={color} /></mesh>
);
const Centroid = ({ p, c, s = 1 }: { p: Vec3; c: number; s?: number }) => (
  <group position={[p[0], p[1], 0.1]} scale={s}>
    <mesh><octahedronGeometry args={[0.17]} /><meshStandardMaterial color={PAL[c % PAL.length]} /></mesh>
    <mesh><torusGeometry args={[0.23, 0.02, 8, 28]} /><meshBasicMaterial color={INK} /></mesh>
  </group>
);
const Dot = ({ p, color, r = 0.085, s = 1 }: { p: Vec3; color: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 14, 12]} /><meshStandardMaterial color={color} /></mesh>
);
function PlotFrame({ title, b = BZ, xl = 'visits per month (standardised)', yl = 'spend (standardised)' }: { title?: string; b?: Box; xl?: string; yl?: string }) {
  return (
    <Frame b={b} title={title} xl={xl} yl={yl}>
      {[-2, -1, 0, 1, 2].map((v) => <Label key={`x${v}`} position={[at(b, v, b.yr[0])[0], b.y0 - 0.28, 0]} size={0.09} color="#64748b">{String(v)}</Label>)}
      {[-2, -1, 0, 1, 2].map((v) => <Label key={`y${v}`} position={[b.x0 - 0.08, at(b, b.xr[0], v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label>)}
    </Frame>
  );
}
function Person({ p, dot = 0, text, scale = 1 }: { p: Vec3; dot?: number; text?: string; scale?: number }) {
  const s = 0.42 * scale * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.25, 0]}><coneGeometry args={[0.32, 0.55, 14]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
          <mesh position={[0, 0.66, 0]}><sphereGeometry args={[0.19, 14, 12]} /><meshStandardMaterial color="#94a3b8" /></mesh>
        </group>
      )}
      {dot > 0 && <mesh scale={dot} position={[0, 0, 0.02]}><sphereGeometry args={[0.085, 14, 12]} /><meshStandardMaterial color={GREY} /></mesh>}
      {text && dot < 0.5 && text.split(' · ').map((tx, i) => <Label key={i} position={[0, -0.16 - i * 0.2, 0.05]} size={0.095} color={INK}>{tx}</Label>)}
    </group>
  );
}

const fmtRaw = (c: { visits: number; spend: number }) => `${c.visits} · ${c.spend}`;
const fmtZ = (c: { z: P }) => `${c.z[0].toFixed(1)} · ${c.z[1].toFixed(1)}`;

const T_IT = 3.4;
const CAPS = ['30 customers: two numbers each, no labels', 'Scale both features first', 'Customers become points (all grey)', `Pick k = ${K} and drop ${K} starting centres`, 'Assign to the nearest centre, move the centre, repeat', 'A new customer: which cluster does it join?'];
const DUR = [2.4, 3.2, 3.2, 3.0, 0.6 + NIT * T_IT + 1.2, 4.8];

function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const u2 = phase === 2 ? ease(seg(t, 0.5, 2.3)) : phase > 2 ? 1 : 0;
  const plotIn = phase === 2 ? ease(seg(t, 0.2, 1.0)) : phase > 2 ? 1 : 0;
  const j = Math.max(0, Math.min(NIT - 1, Math.floor((t - 0.4) / T_IT))), lt = t - 0.4 - j * T_IT, it = RUN.iters[j];
  const last = j === NIT - 1;
  const mv = phase === 4 ? ease(seg(lt, 2.0, 3.0)) : 0;
  const centAt = (c: number): P => (phase === 4 ? [lerp(it.cent[c][0], it.next[c][0], mv), lerp(it.cent[c][1], it.next[c][1], mv)] : phase === 5 ? RUN.cent[c] : RUN.init[c]);
  const colorOf = (i: number) => {
    if (phase === 4) return lt > 1.2 ? PAL[it.assign[i]] : j > 0 ? PAL[RUN.iters[j - 1].assign[i]] : GREY;
    if (phase === 5) return PAL[RUN.assign[i]];
    return GREY;
  };
  const newIn = phase === 5 ? ease(seg(t, 0.4, 1.2)) : 0;
  const newLines = phase === 5 ? seg(t, 1.3, 2.4) : 0;
  const joined = phase === 5 ? seg(t, 3.0, 3.6) : 0;

  return (
    <group>
      {phase >= 2 && <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.9, 0]}><PlotFrame title="each customer is one point" /></group>}
      {CUST.map((c, i) => {
        if (phase <= 1) {
          const showZ = phase === 1 && ease(seg(t, 0.5, 2.0)) > 0.5;
          return <Person key={c.id} p={gridC(i)} text={showZ ? fmtZ(c) : fmtRaw(c)} />;
        }
        if (phase === 2) return u2 < 1 ? <Person key={c.id} p={mix(gridC(i), zp(c.z), u2)} dot={u2} /> : <Dot key={c.id} p={zp(c.z)} color={GREY} />;
        return <Dot key={c.id} p={zp(c.z)} color={colorOf(i)} />;
      })}
      {phase === 0 && <Label position={[0, 2.2, 0]} size={0.14} color={INK}>each card: visits per month · spend in ₹ hundred</Label>}
      {phase === 0 && t > 1.2 && <Label position={[0, -1.6, 0]} size={0.13} color={SLATE}>no group names, no right answers: just two numbers per customer</Label>}
      {phase === 1 && <>
        <Label position={[0, 2.2, 0]} size={0.14} color={INK}>{ease(seg(t, 0.5, 2.0)) > 0.5 ? 'after scaling: (value − mean) ÷ spread, so both features sit on the same ruler' : 'raw numbers: visits per month · spend in ₹ hundred'}</Label>
        <Readout p={[-4.8, -1.95, 0]} lines={[
          [`visits: mean ${SCALE.mv.toFixed(1)}, spread ${SCALE.sv.toFixed(1)}`, '#1d4ed8'],
          [`spend: mean ${SCALE.ms.toFixed(1)}, spread ${SCALE.ss.toFixed(1)}`, '#b45309'],
          ['scaled values are mostly between −2 and 2', SLATE],
        ]} />
      </>}
      {phase === 2 && u2 > 0.5 && <Readout lines={[['x = visits, y = spend', INK], ['grey = no group known yet', SLATE]]} />}
      {phase === 3 && <>
        <Readout lines={[[`we choose k = ${K} clusters`, INK], ['start: drop 3 centres on 3 random customers', '#b45309'], ['(ringed customers, a centre on each)', SLATE]]} />
        {RUN.init.map((c, ci) => { const s = ease(seg(t, 0.5 + ci * 0.45, 1.3 + ci * 0.45)); return <group key={ci}>{s > 0 && <Ring p={zp(PTS[INIT_IDS[ci]])} color={PAL[ci]} r={0.2} />}<Centroid p={zp(c)} c={ci} s={s} /></group>; })}
      </>}
      {phase === 4 && <>
        {lt > 0.4 && lt < 2.6 && CUST.map((c, i) => {
          const a = seg(lt, 0.4, 1.2) * (1 - seg(lt, 2.0, 2.6));
          return a > 0.02 ? <Line key={c.id} points={[zp(c.z, 0.03), zp(it.cent[it.assign[i]], 0.03)]} color={PAL[it.assign[i]]} lineWidth={1.2} transparent opacity={0.7 * a} /> : null;
        })}
        {RUN.iters.map((x, jj) => jj <= j && x.moved > 0.01 && x.cent.map((c, ci) => {
          const e: P = jj < j ? x.next[ci] : [lerp(c[0], x.next[ci][0], mv), lerp(c[1], x.next[ci][1], mv)];
          return (jj < j || mv > 0.02) ? <group key={`${jj}-${ci}`}><Line points={[zp(c, 0.09), zp(e, 0.09)]} color={PAL[ci]} lineWidth={2.4} dashed dashSize={0.08} gapSize={0.05} /><Ring p={zp(c)} color={PAL[ci]} r={0.07} /></group> : null;
        }))}
        <Readout lines={[
          [`round ${j + 1} of ${NIT}`, INK],
          [lt < 0.4 ? 'centres in place' : lt < 1.2 ? 'assign: each customer finds its nearest centre' : last ? 'no customer changed cluster: stop' : lt < 2.0 ? 'assigned' : lt < 3.0 ? 'update: each centre moves to the mean of its group' : 'done moving', '#b45309'],
          ...(lt > 1.2 ? [[`customers that switched: ${it.changed}${j === 0 ? ' (all start unassigned)' : ''}`, INK], [`inertia now: ${it.inertia.toFixed(2)}`, '#7c3aed']] as [string, string][] : []),
        ]} />
      </>}
      {phase >= 3 && RUN.init.map((_, c) => (phase === 3 ? null : <Centroid key={c} p={zp(centAt(c))} c={c} />))}
      {phase === 5 && <>
        <mesh position={mix([zp(NEWZ)[0], 3.0, 0.1], [zp(NEWZ)[0], zp(NEWZ)[1], 0.1], newIn)} scale={newIn}><octahedronGeometry args={[0.15]} /><meshStandardMaterial color={joined > 0.5 ? PAL[NEW_K] : AMB} /></mesh>
        {newLines > 0 && RUN.cent.map((c, ci) => (
          <group key={ci}>
            <Line points={[zp(NEWZ, 0.04), mix(zp(NEWZ, 0.04), zp(c, 0.04), newLines)]} color={ci === NEW_K ? PAL[ci] : GREY} lineWidth={ci === NEW_K ? 3 : 1.4} />
            {newLines > 0.8 && <Label position={[(zp(NEWZ)[0] + zp(c)[0]) / 2 + 0.05, (zp(NEWZ)[1] + zp(c)[1]) / 2 + 0.12, 0.1]} size={0.1} color={INK}>{NEW_D[ci].toFixed(2)}</Label>}
          </group>
        ))}
        {joined > 0.5 && <Ring p={zp(NEWZ)} color={PAL[NEW_K]} r={0.24} />}
        <Readout lines={[
          [`new customer: ${NEWC.visits} visits, ₹${NEWC.spend}00`, INK],
          ['distance to each centre (scaled units)', SLATE],
          [`→ nearest centre is ${NEW_D[NEW_K].toFixed(2)} away`, PAL[NEW_K]],
          ...(joined > 0.5 ? [['it joins that cluster', PAL[NEW_K]]] as [string, string][] : []),
        ]} />
      </>}
    </group>
  );
}

export function ClusterStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- inertia round by round ---------- */
const CB: Box = { x0: -4.7, y0: -1.3, w: 3.5, h: 2.4, xr: [0.5, NIT + 0.5], yr: [0, Math.ceil(RUN.iters[0].inertia / 10) * 10] };
const ITERS = Array.from({ length: NIT }, (_, i) => i + 1);
function InertiaScene({ r }: { r: number }) {
  const t = useSceneTime(), show = ease(seg(t, 0.2, 1.0)), it = RUN.iters[r - 1];
  return (
    <group>
      <PlotFrame title={`round ${r}: clusters after assigning`} />
      {CUST.map((c, i) => <Dot key={c.id} p={zp(c.z)} color={PAL[it.assign[i]]} />)}
      {it.cent.map((c, ci) => <Centroid key={ci} p={zp(c)} c={ci} s={show} />)}
      <Frame b={CB} title="inertia after each round" xl="round" yl="inertia">
        {ITERS.map((v) => <Label key={v} position={[at(CB, v, 0)[0], CB.y0 - 0.1, 0]} size={0.09} color="#64748b">{String(v)}</Label>)}
        {[0, 20, 40, 60].map((v) => <Label key={v} position={[CB.x0 - 0.08, at(CB, 0.5, v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label>)}
      </Frame>
      {r > 1 && <Line points={RUN.iters.slice(0, r).map((x, i) => at(CB, i + 1, x.inertia, 0.04) as Vec3)} color="#7c3aed" lineWidth={2.4} />}
      {RUN.iters.slice(0, r).map((x, i) => <Dot key={i} p={at(CB, i + 1, x.inertia, 0.06) as Vec3} color={i === r - 1 ? AMB : '#7c3aed'} r={0.07} />)}
      <Label position={[-2.95, -2.4, 0]} size={0.12} color={INK}>{`round ${r}: inertia ${it.inertia.toFixed(2)} · ${it.changed} customer${it.changed === 1 ? '' : 's'} switched`}</Label>
    </group>
  );
}
export function InertiaMovie() {
  const [r, setR] = useState(NIT);
  return (
    <Movie3D key={r} duration={1.6} once onEnd={nextOnEnd(r, startFirst<typeof r>(ITERS, NIT), setR)} camera={[0, 0, 10.6]} caption={() => (r === NIT ? 'Last round: nothing moves, inertia stops falling' : `Round ${r}: inertia is the total squared distance to the centres`)}
      controls={<Pills label="Round" opts={ITERS} value={r} set={setR} name={(v) => `round ${v}`} />}>
      <InertiaScene r={r} />
    </Movie3D>
  );
}

/* ---------- lucky / unlucky / k-means++ starts ---------- */
function InitScene({ k }: { k: InitKey }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.8)), cur = INITS.find((x) => x.key === k)!, run = cur.run;
  const maxJ = Math.max(...INITS.map((x) => x.run.inertia));
  return (
    <group>
      <PlotFrame title="rings: where the centres started · diamonds: where they ended" />
      {CUST.map((c, i) => <Dot key={c.id} p={zp(c.z)} color={PAL[run.assign[i]]} />)}
      {run.init.map((c0, ci) => {
        const path: P[] = [c0, ...run.iters.map((x) => x.next[ci])];
        const n = Math.max(1, Math.floor(g * (path.length - 1)));
        return (
          <group key={ci}>
            <Ring p={zp(c0)} color={PAL[ci]} r={0.2} />
            <Line points={path.slice(0, n + 1).map((p) => zp(p, 0.09))} color={PAL[ci]} lineWidth={2.4} dashed dashSize={0.08} gapSize={0.05} />
            <Centroid p={zp(path[Math.min(path.length - 1, n)])} c={ci} />
          </group>
        );
      })}
      {INITS.map((x, i) => (
        <Bar3 key={x.key} x={-4.3 + i * 1.15} y0={-1.8} h={Math.max(0.05, (x.run.inertia / maxJ) * 2.2 * g)} w={0.7} color={x.key === k ? PAL[x.key === 'bad' ? 1 : 2] : '#cbd5e1'} top={g > 0.6 ? x.run.inertia.toFixed(1) : undefined} bottom={x.key === 'good' ? 'lucky' : x.key === 'bad' ? 'unlucky' : 'k-means++'} />
      ))}
      <Readout p={[-4.8, 2.0, 0]} lines={[
        [cur.name, INK],
        [`rounds until it stopped: ${run.iters.length}`, '#b45309'],
        [`final inertia ${run.inertia.toFixed(2)} (best found: ${BEST_INERTIA.toFixed(2)})`, run.inertia > BEST_INERTIA + 1e-6 ? '#dc2626' : '#16a34a'],
        [`group sizes: ${[0, 1, 2].map((c) => run.assign.filter((a) => a === c).length).join(' / ')}`, SLATE],
      ]} />
    </group>
  );
}
export function InitMovie() {
  const [k, setK] = useState<InitKey>('bad');
  return (
    <Movie3D key={k} duration={2.4} once onEnd={nextOnEnd(k, startFirst<typeof k>(INITS.map((x) => x.key), 'bad'), setK)} camera={[0, 0, 10.6]} caption={() => (k === 'bad' ? 'Two centres start in one group: k-means gets stuck' : k === 'pp' ? 'k-means++ spreads the centres apart from the start' : 'A lucky start finds the best grouping')}
      controls={<Pills label="Start" opts={INITS.map((x) => x.key) as InitKey[]} value={k} set={setK} name={(v) => INITS.find((x) => x.key === v)!.name} />}>
      <InitScene k={k} />
    </Movie3D>
  );
}

/* ---------- choosing k: elbow + silhouette ---------- */
const EB: Box = { x0: -4.7, y0: 0.55, w: 3.3, h: 1.3, xr: [0.5, 8.5], yr: [0, 65] };
const SB: Box = { x0: -4.7, y0: -1.75, w: 3.3, h: 1.3, xr: [0.5, 8.5], yr: [0, 0.8] };
function ChooseScene({ k }: { k: number }) {
  const t = useSceneTime(), show = ease(seg(t, 0.2, 1.2)), b = BY_K.find((x) => x.k === k)!;
  return (
    <group>
      <PlotFrame title={`k = ${k}: the groups k-means finds`} />
      {CUST.map((c, i) => <Dot key={c.id} p={zp(c.z)} color={PAL[b.assign[i]]} />)}
      {b.cent.map((c, ci) => <Centroid key={ci} p={zp(c)} c={ci} s={show} />)}
      <Frame b={EB} title="elbow: inertia for each k">
        <Label position={[EB.x0 + EB.w + 0.2, EB.y0 - 0.1, 0]} size={0.09} color="#475569" anchorX="left">k</Label>
        {KS_ALL.map((v) => <Label key={v} position={[at(EB, v, 0)[0], EB.y0 - 0.1, 0]} size={0.085} color="#64748b">{String(v)}</Label>)}
      </Frame>
      <Line points={BY_K.map((x) => at(EB, x.k, x.inertia, 0.04) as Vec3)} color="#7c3aed" lineWidth={2.2} />
      {BY_K.map((x) => <Dot key={x.k} p={at(EB, x.k, x.inertia, 0.06) as Vec3} color={x.k === k ? AMB : '#7c3aed'} r={x.k === k ? 0.1 : 0.06} />)}
      <Frame b={SB} title="silhouette (higher is better)">
        <Label position={[SB.x0 + SB.w + 0.2, SB.y0 - 0.1, 0]} size={0.09} color="#475569" anchorX="left">k</Label>
        {KS_ALL.filter((v) => v >= 2).map((v) => <Label key={v} position={[at(SB, v, 0)[0], SB.y0 - 0.1, 0]} size={0.085} color="#64748b">{String(v)}</Label>)}
      </Frame>
      <Line points={BY_K.filter((x) => x.sil !== null).map((x) => at(SB, x.k, x.sil!, 0.04) as Vec3)} color="#0891b2" lineWidth={2.2} />
      {BY_K.filter((x) => x.sil !== null).map((x) => <Dot key={x.k} p={at(SB, x.k, x.sil!, 0.06) as Vec3} color={x.k === k ? AMB : '#0891b2'} r={x.k === k ? 0.1 : 0.06} />)}
      <Label position={[2.25, -2.95, 0]} size={0.12} color={INK}>{`k = ${k}: inertia ${b.inertia.toFixed(1)} · silhouette ${b.sil!.toFixed(2)} · group sizes ${b.sizes.join('/')}`}</Label>
    </group>
  );
}
export function ChooseKMovie() {
  const [k, setK] = useState<(typeof KS_PILL)[number]>(3);
  return (
    <Movie3D key={k} duration={1.6} once onEnd={nextOnEnd(k, startFirst<typeof k>(KS_PILL, 3), setK)} camera={[0, 0, 10.6]} caption={() => `k = ${k}`}
      controls={<Pills label="k" opts={KS_PILL} value={k} set={setK} name={(v) => `k = ${v}`} />}>
      <ChooseScene k={k} />
    </Movie3D>
  );
}

/* ---------- limits of k-means ---------- */
const SQ = 3.4;
const LBX: Box = { x0: -4.75, y0: -1.6, w: SQ, h: SQ, xr: [0, 1], yr: [0, 1] };
const RBX: Box = { x0: 0.75, y0: -1.6, w: SQ, h: SQ, xr: [0, 1], yr: [0, 1] };
const fitBox = (b: Box, pts: P[]): Box => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const half = (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2) * 1.12;
  return { ...b, xr: [cx - half, cx + half], yr: [cy - half, cy + half] };
};
function LimitScene({ ds }: { ds: string }) {
  const t = useSceneTime(), show = ease(seg(t, 0.3, 1.4)), L = LIMS.find((x) => x.key === ds)!;
  const lb = fitBox(LBX, L.pts), rb = fitBox(RBX, L.pts);
  return (
    <group>
      <Frame b={lb} title="the real groups" />
      <Frame b={rb} title="what k-means found" />
      {L.pts.map((p, i) => <group key={i}><Dot p={at(lb, p[0], p[1], 0.06) as Vec3} color={PAL[L.truth[i]]} r={0.07} /><Dot p={at(rb, p[0], p[1], 0.06) as Vec3} color={PAL[L.run.assign[i]]} r={0.07} /></group>)}
      {L.run.cent.map((c, ci) => <Centroid key={ci} p={at(rb, c[0], c[1], 0.1) as Vec3} c={ci} s={show} />)}
      <Label position={[0, -2.75, 0]} size={0.12} color={INK}>{`k = ${L.k}: ${L.sizes.join(' and ')} points per cluster · ${(L.purity * 100).toFixed(0)}% match the real groups`}</Label>
    </group>
  );
}
const LKEYS = LIMS.map((l) => l.key);
export function LimitsMovie() {
  const [k, setK] = useState(LKEYS[0]);
  return (
    <Movie3D key={k} duration={1.6} once onEnd={nextOnEnd(k, startFirst<typeof k>(LKEYS, LKEYS[0]), setK)} camera={[0, 0, 10.6]} caption={() => (k === 'moons' ? 'Crescents: k-means cuts straight across them' : k === 'sizes' ? 'Big and small: the big group gets cut to even things out' : 'Outliers: a whole centre is spent on three far points')}
      controls={<Pills label="Dataset" opts={LKEYS} value={k} set={setK} name={(v) => LIMS.find((x) => x.key === v)!.name} />}>
      <LimitScene ds={k} />
    </Movie3D>
  );
}

/* ---------- hierarchical: dendrogram beside the plot ---------- */
const HP: Box = { x0: -4.8, y0: -1.75, w: 3.5, h: 3.5, xr: [-2.5, 2.5], yr: [-2.5, 2.5] };
const dendroBox = (maxH: number): Box => ({ x0: 0.25, y0: -1.75, w: 4.55, h: 3.5, xr: [-0.5, N - 0.5], yr: [0, maxH * 1.08] });

function TreeScene({ link, k, merged, cutShow = 1 }: { link: Linkage; k: number; merged: number; cutShow?: number }) {
  const T = TREES[link], info = treeInfo(link, k), DP = dendroBox(T.maxH);
  const nodeMembers = (n: number) => (n < N ? [n] : T.merges[n - N].members);
  const nodeColor = (n: number) => { const m = nodeMembers(n), l = info.lab[m[0]]; return m.every((i) => info.lab[i] === l) ? PAL[l] : INK; };
  const sizeAt = PTS.map((_, i) => { let s = 1; for (let m = 0; m < merged; m++) if (T.merges[m].members.includes(i)) s = Math.max(s, T.merges[m].members.length); return s; });
  const cur = merged > 0 ? T.merges[merged - 1] : null;
  const cen = (ids: number[]): P => [ids.reduce((s, i) => s + PTS[i][0], 0) / ids.length, ids.reduce((s, i) => s + PTS[i][1], 0) / ids.length];
  return (
    <group>
      <PlotFrame b={HP} title="customers, coloured once they belong to a group" />
      {CUST.map((c, i) => <Dot key={c.id} p={zp(c.z, 0.06, HP)} color={sizeAt[i] > 1 ? PAL[info.lab[i]] : GREY} />)}
      {cur && <Line points={[zp(cen(nodeMembers(cur.a)), 0.08, HP), zp(cen(nodeMembers(cur.b)), 0.08, HP)]} color={AMB} lineWidth={3} />}
      <Frame b={DP} title="dendrogram: height = distance when joined" yl="distance">
        {[0, 1, 2, 3].filter((v) => v < T.maxH * 1.08).map((v) => <Label key={v} position={[DP.x0 - 0.08, at(DP, 0, v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label>)}
      </Frame>
      {T.order.map((leaf, x) => <Dot key={leaf} p={at(DP, x, 0, 0.06) as Vec3} color={sizeAt[leaf] > 1 || merged >= N - 1 ? PAL[info.lab[leaf]] : GREY} r={0.05} />)}
      {T.merges.slice(0, merged).map((m) => {
        const pts = [at(DP, T.x.get(m.a)!, T.hOf(m.a), 0.04), at(DP, T.x.get(m.a)!, m.h, 0.04), at(DP, T.x.get(m.b)!, m.h, 0.04), at(DP, T.x.get(m.b)!, T.hOf(m.b), 0.04)] as Vec3[];
        const above = m.h > info.cutH && cutShow > 0.5;
        return <Line key={m.id} points={pts} color={above ? INK : nodeColor(m.id)} lineWidth={m === cur ? 3.2 : 2} />;
      })}
      {cutShow > 0 && merged >= N - 1 && (
        <group>
          <Line points={[at(DP, -0.5, info.cutH, 0.07), at(DP, lerp(-0.5, N - 0.5, cutShow), info.cutH, 0.07)]} color="#dc2626" lineWidth={2} dashed dashSize={0.1} gapSize={0.07} />
          {cutShow > 0.9 && <Label position={[DP.x0 + DP.w - 0.05, at(DP, 0, info.cutH)[1] + 0.14, 0.1]} size={0.1} color="#dc2626" anchorX="right">{`cut at ${info.cutH.toFixed(2)} → ${k} clusters`}</Label>}
        </group>
      )}
    </group>
  );
}

const MERGE_T = 0.35;
function GrowScene() {
  const t = useSceneTime(), merged = Math.max(0, Math.min(N - 1, Math.floor((t - 0.6) / MERGE_T) + 1)), T = TREES.average;
  const cur = merged > 0 ? T.merges[merged - 1] : null;
  return (
    <group>
      <TreeScene link="average" k={3} merged={merged} />
      <Label position={[-3.05, -2.85, 0]} size={0.12} color={INK}>{cur ? `merge ${merged} of ${N - 1} · joined at distance ${cur.h.toFixed(2)} · ${N - merged} cluster${N - merged === 1 ? '' : 's'} left` : `${N} customers, ${N} clusters of one`}</Label>
    </group>
  );
}
export const GrowMovie = () => (
  <Movie3D duration={0.6 + (N - 1) * MERGE_T + 1.6} once camera={[0, 0, 10.6]} caption={() => 'Merge the closest two groups, again and again, drawing each join'}><GrowScene /></Movie3D>
);

function LinkScene({ link }: { link: Linkage }) {
  const t = useSceneTime(), cut = ease(seg(t, 0.5, 1.6)), info = treeInfo(link, 3);
  return (
    <group>
      <TreeScene link={link} k={3} merged={N - 1} cutShow={cut} />
      <Label position={[-3.05, -2.85, 0]} size={0.12} color={INK}>{`${LINK_NAME[link]}: cluster sizes ${info.sizes.join(' / ')} · ${(info.purity * 100).toFixed(0)}% match the real groups`}</Label>
    </group>
  );
}
export function LinkageMovie() {
  const [l, setL] = useState<Linkage>('average');
  return (
    <Movie3D key={l} duration={2.2} once onEnd={nextOnEnd(l, startFirst<typeof l>(LINKS, 'average'), setL)} camera={[0, 0, 10.6]} caption={() => (l === 'single' ? 'Single: chains through the closest pair, long straggly groups' : l === 'complete' ? 'Complete: judged by the farthest pair, compact groups' : l === 'average' ? 'Average: the mean over all pairs, a balanced middle' : 'Ward: join the pair that adds the least spread')}
      controls={<Pills label="Linkage" opts={LINKS} value={l} set={setL} name={(v) => v} />}>
      <LinkScene link={l} />
    </Movie3D>
  );
}

function CutScene({ k }: { k: number }) {
  const t = useSceneTime(), cut = ease(seg(t, 0.3, 1.5)), info = treeInfo('average', k);
  return (
    <group>
      <TreeScene link="average" k={k} merged={N - 1} cutShow={cut} />
      <Label position={[-3.05, -2.85, 0]} size={0.12} color={INK}>{`cut at ${info.cutH.toFixed(2)}: ${k} clusters of ${info.sizes.join(' / ')} · ${(info.purity * 100).toFixed(0)}% match the real groups`}</Label>
    </group>
  );
}
export function CutMovie() {
  const [k, setK] = useState<(typeof KS_PILL)[number]>(3);
  return (
    <Movie3D key={k} duration={2.0} once onEnd={nextOnEnd(k, startFirst<typeof k>(KS_PILL, 3), setK)} camera={[0, 0, 10.6]} caption={() => `Slide the cut: ${k} clusters`}
      controls={<Pills label="Clusters" opts={KS_PILL} value={k} set={setK} name={(v) => `${v} clusters`} />}>
      <CutScene k={k} />
    </Movie3D>
  );
}

/* the new customer under hierarchical: distance to each average-linkage cluster */
export const HIER_NEW = NEW_H;
