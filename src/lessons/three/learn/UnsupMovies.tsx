/**
 * Movies that belong to the unsupervised-learning lesson only (the shared ones live in IntroStory.tsx). Every number comes
 * from introStoryData.ts or unsupStoryData.ts (seeded, exact), on the same 124 flats used throughout the lesson.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, FrameClear as Frame, Pills, Poly, type Box } from './ml1Plot';
import { AMEN, KM, MAP, UM, US, XC } from './introStoryData';
import { COOC, DENS, ELBOW, MAP_ALL, NOISE, SCALE, STARTS, SWEEP } from './unsupStoryData';

const INK = '#0f172a', GREY = '#94a3b8', SLATE = '#64748b', ORG = '#ea580c', GRN = '#16a34a', VIO = '#7c3aed', RED = '#dc2626';
const PAL = ['#2563eb', '#ea580c', '#16a34a', '#7c3aed', '#db2777', '#0891b2'];
const f2 = (v: number) => v.toFixed(2), f1 = (v: number) => v.toFixed(1);
const pc0 = (v: number) => `${Math.round(v * 100)}%`;

const Dot = ({ p, color, r = 0.055 }: { p: Vec3; color: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 10, 8]} /><meshStandardMaterial color={color} /></mesh>;
const Ring = ({ p, color = INK, r = 0.15, w = 0.02 }: { p: Vec3; color?: string; r?: number; w?: number }) => <mesh position={[p[0], p[1], 0.09]}><torusGeometry args={[r, w, 8, 24]} /><meshBasicMaterial color={color} /></mesh>;
const Readout = ({ lines, p = [-4.8, 1.6, 0], size = 0.12, gap = 0.29 }: { lines: [string, string][]; p?: Vec3; size?: number; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Rect = ({ x, y, w, h, c, z = 0 }: { x: number; y: number; w: number; h: number; c: string; z?: number }) => (
  <mesh position={[x + w / 2, y + h / 2, z]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
);
const Seg = ({ a, b, color = GREY, width = 1.4, dashed = false }: { a: Vec3; b: Vec3; color?: string; width?: number; dashed?: boolean }) => (
  dashed ? <Line points={[a, b]} color={color} lineWidth={width} dashed dashSize={0.08} gapSize={0.06} /> : <Line points={[a, b]} color={color} lineWidth={width} />
);

/* the size x distance plane on the 120 ordinary flats (standardised) */
const UB: Box = { x0: 0.6, y0: -1.7, w: 3.6, h: 3.4, xr: [-2.4, 3.6], yr: [-2, 3.6] };
const zOf = (v: number, k: number) => (v - UM[k]) / US[k];
const upos = (z: number[], b: Box = UB, zz = 0.06): Vec3 => at(b, z[0], z[1], zz) as Vec3;
function UPlot({ b = UB, title }: { b?: Box; title?: string }) {
  return (
    <Frame b={b} title={title} xl="size (sq m) across, distance (km) up">
      {[40, 80, 120].map((v) => <Label key={`x${v}`} position={[at(b, zOf(v, 0), b.yr[0])[0], b.y0 - 0.2, 0]} size={0.1} color={SLATE}>{String(v)}</Label>)}
      {[2, 6, 10].map((v) => <Label key={`y${v}`} position={[b.x0 - 0.08, at(b, b.xr[0], zOf(v, 1))[1], 0]} size={0.1} color={SLATE} anchorX="right">{String(v)}</Label>)}
    </Frame>
  );
}

/* ================= 1. k-means from different starts ================= */
const SB: Box = { x0: -4.9, y0: -1.7, w: 4.2, h: 2.2, xr: [0.5, 16.5], yr: [198.2, 199.1] };
function StartScene({ pick }: { pick: 'best' | 'median' | 'worst' }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.0));
  const run = pick === 'best' ? STARTS.bestRun : pick === 'median' ? STARTS.medianRun : STARTS.worstRun;
  return (
    <group>
      <Frame b={SB} title="final total squared distance, 16 random starts" xl="start number">
        {[1, 4, 8, 12, 16].map((v) => <Label key={v} position={[at(SB, v, SB.yr[0])[0], SB.y0 - 0.2, 0]} size={0.1} color={SLATE}>{String(v)}</Label>)}
        {[198.4, 198.7, 199.0].map((v) => <Label key={v} position={[SB.x0 - 0.08, at(SB, SB.xr[0], v)[1], 0]} size={0.1} color={SLATE} anchorX="right">{v.toFixed(1)}</Label>)}
        {STARTS.runs.map((r) => <Dot key={r.s} p={at(SB, r.s + 1, lerp(SB.yr[0], r.inertia, a), 0.08) as Vec3} color={r.s === run.s ? RED : '#a5b4fc'} r={r.s === run.s ? 0.11 : 0.07} />)}
      </Frame>
      <Frame b={UB} title={`start ${run.s + 1}: where its three groups end up`} xl="size (sq m) across, distance (km) up" />
      {XC.map((z, i) => <Dot key={i} p={upos(z)} color={PAL[run.assign[i]]} r={0.05} />)}
      {run.cent.map((c, ci) => <mesh key={ci} position={upos(c, UB, 0.1)}><octahedronGeometry args={[0.15 * a]} /><meshStandardMaterial color={PAL[ci]} /></mesh>)}
      <Readout p={[-4.9, 1.95, 0]} lines={[
        [`start ${run.s + 1} (${pick}): ${run.inertia.toFixed(2)} after ${run.rounds} rounds`, RED],
        [`best of the 16: ${STARTS.bestRun.inertia.toFixed(2)} · worst: ${STARTS.worstRun.inertia.toFixed(2)}`, SLATE],
      ]} />
      <Label position={[-1.5, -2.85, 0]} size={0.105} color={SLATE}>{`${STARTS.distinct} different answers from 16 starts; only ${STARTS.atBest} reached the best; axis starts at 198.2`}</Label>
    </group>
  );
}
export function StartMovie() {
  const [p, setP] = useState<'best' | 'median' | 'worst'>('worst');
  return (
    <Movie3D key={p} duration={1.8} once onEnd={nextOnEnd(p, startFirst<typeof p>(['best', 'median', 'worst'], 'worst'), setP)} camera={[0, 0, 10.6]} caption={() => 'Same data, different random starting centres, slightly different final groups'}
      controls={<Pills label="Start" opts={['best', 'median', 'worst'] as const} value={p} set={setP} name={(v) => `${v} start`} />}>
      <StartScene pick={p} />
    </Movie3D>
  );
}

/* ================= 2. PCA as an angle sweep ================= */
const AB: Box = { x0: -5.0, y0: -1.6, w: 3.4, h: 3.4, xr: [-2.5, 3.5], yr: [-2.5, 3.5] };
const CVB: Box = { x0: 0.6, y0: -1.7, w: 4.0, h: 1.9, xr: [0, 180], yr: [0, 1.15] };
const ANGLES = [0, 90, 45, 135] as const;
const ANAME: Record<number, string> = { 0: 'along size', 90: 'along distance', 45: 'first direction', 135: 'last direction' };
function AngleScene({ target }: { target: number }) {
  const t = useSceneTime(), deg = target * ease(seg(t, 0.3, 2.4));
  const rad = (deg * Math.PI) / 180, u: [number, number] = [Math.cos(rad), Math.sin(rad)];
  const share = SWEEP.varAt(deg) / SWEEP.tot;
  const proj = SWEEP.P2.map((p) => { const s = p[0] * u[0] + p[1] * u[1]; return [s * u[0], s * u[1]] as [number, number]; });
  return (
    <group>
      <Frame b={AB} title="size (across) and distance (up), standardised" xl="size" />
      <Seg a={at(AB, -2.4 * u[0], -2.4 * u[1], 0.03) as Vec3} b={at(AB, 3.4 * u[0], 3.4 * u[1], 0.03) as Vec3} color={VIO} width={2.6} />
      <Line segments points={SWEEP.P2.flatMap((p, i) => [at(AB, p[0], p[1], 0.02), at(AB, proj[i][0], proj[i][1], 0.02)])} color="#fca5a5" lineWidth={1} />
      {SWEEP.P2.map((p, i) => <Dot key={`p${i}`} p={at(AB, p[0], p[1], 0.05) as Vec3} color={GREY} r={0.045} />)}
      {proj.map((p, i) => <Dot key={`q${i}`} p={at(AB, p[0], p[1], 0.07) as Vec3} color={VIO} r={0.035} />)}
      <Frame b={CVB} title="variance kept, for every possible axis" xl="axis angle (degrees)">
        {[0, 45, 90, 135, 180].map((v) => <Label key={v} position={[at(CVB, v, 0)[0], CVB.y0 - 0.2, 0]} size={0.1} color={SLATE}>{String(v)}</Label>)}
        {[0.5, 1].map((v) => <Label key={v} position={[CVB.x0 - 0.08, at(CVB, 0, v)[1], 0]} size={0.1} color={SLATE} anchorX="right">{pc0(v)}</Label>)}
      </Frame>
      <Poly b={CVB} xy={SWEEP.curve.map((c) => [c.deg, c.share] as [number, number])} color={VIO} width={2.4} />
      <Dot p={at(CVB, deg, share, 0.1) as Vec3} color={RED} r={0.12} />
      <Readout p={[0.6, 1.8, 0]} lines={[
        [`axis at ${Math.round(deg)} degrees (${ANAME[target]})`, INK],
        [`variance kept: ${pc0(share)} · lost: ${pc0(1 - share)}`, VIO],
        [`red lines: the distance each flat loses`, RED],
      ]} />
    </group>
  );
}
export function AngleMovie() {
  const [d, setD] = useState<0 | 45 | 90 | 135>(45);
  return (
    <Movie3D key={d} duration={2.8} once onEnd={nextOnEnd(d, startFirst<typeof d>(ANGLES, 45), setD)} camera={[0, 0, 10.6]} caption={() => 'Turn an axis through the flats: the best axis keeps the most variance and drops the shortest red lines'}
      controls={<Pills label="Axis" opts={ANGLES} value={d} set={setD} name={(v) => ANAME[v]} />}>
      <AngleScene target={d} />
    </Movie3D>
  );
}

/* ================= 3. density: far from the neighbours ================= */
const XR0 = [Math.min(...MAP_ALL.map((p) => p[0])), Math.max(...MAP_ALL.map((p) => p[0])), Math.min(...MAP_ALL.map((p) => p[1])), Math.max(...MAP_ALL.map((p) => p[1]))];
const MB: Box = { x0: 0.8, y0: -1.8, w: 4.0, h: 3.7, xr: [XR0[0] - 0.4, XR0[1] + 0.4], yr: [XR0[2] - 0.4, XR0[3] + 0.4] };
function DensityScene({ k, m }: { k: number; m: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2));
  const row = DENS.byK.find((x) => x.k === k)!, flagged = new Set(row.order.slice(0, m).map((o) => o.i));
  const at_ = row.at.find((x) => x.m === m)!;
  const missed = DENS.planted.filter((i) => !flagged.has(i));
  return (
    <group>
      <Frame b={MB} title="all 124 flats on the first two directions" xl="first direction (across), second (up)" />
      {MAP_ALL.map((p, i) => {
        const isF = flagged.has(i);
        return <Dot key={i} p={at(MB, p[0], p[1], 0.06) as Vec3} color={isF ? RED : GREY} r={(isF ? 0.1 : 0.05) * a + 0.001} />;
      })}
      {DENS.planted.map((i) => <Ring key={i} p={at(MB, MAP_ALL[i][0], MAP_ALL[i][1]) as Vec3} color={flagged.has(i) ? GRN : INK} r={0.19 * a} />)}
      <Readout p={[-4.9, 1.9, 0]} size={0.11} lines={[
        [`score: distance to ${k === 1 ? 'nearest flat' : `${k} nearest, averaged`}`, INK],
        [`typical flat scores ${f2(row.medianScore)}`, SLATE],
        [`flag the ${m} highest scores (red)`, RED], ['', INK],
        [`planted odd flats caught: ${at_.caught} of ${DENS.planted.length}`, GRN],
        [`ordinary flats wrongly flagged: ${at_.falseAlarms}`, ORG],
        [missed.length ? `missed (black ring): flat ${missed.join(', ')}` : 'no planted flat missed', missed.length ? INK : SLATE],
      ]} />
      <Label position={[-1.2, -2.85, 0]} size={0.105} color={SLATE}>ringed flats are the four we planted; green ring = flagged</Label>
    </group>
  );
}
export function DensityMovie() {
  const [k, setK] = useState(1), [m, setM] = useState(4);
  return (
    <Movie3D key={`${k}-${m}`} duration={1.8} once camera={[0, 0, 10.6]} caption={() => 'Low density means few close neighbours: score every flat by how far away its neighbours are'}
      controls={<><Pills label="Neighbours" opts={[1, 5] as number[]} value={k} set={setK} name={(v) => `${v} neighbour${v === 1 ? '' : 's'}`} /><Pills label="Flagged" opts={[2, 4, 6, 10] as number[]} value={m} set={setM} name={(v) => `flag ${v}`} /></>}>
      <DensityScene k={k} m={m} />
    </Movie3D>
  );
}

/* ================= 4. co-occurrence matrix ================= */
type CMode = 'count' | 'conf' | 'lift';
const CAB = ['lift', 'park', 'gym', 'sec.', 'gard.', 'back.'];
const CS = 0.62, CX0 = 1.3, CY0 = -1.9;
function cellColor(mode: CMode, a: number, b: number) {
  if (a === b) return '#e2e8f0';
  const mixHex = (c: string, u: number) => { const h = (s: number) => parseInt(c.slice(s, s + 2), 16), w = (v: number) => Math.round(lerp(255, v, Math.min(1, u))).toString(16).padStart(2, '0'); return `#${w(h(1))}${w(h(3))}${w(h(5))}`; };
  if (mode === 'count') return mixHex('#2563eb', COOC.both[a][b] / 90);
  if (mode === 'conf') return mixHex('#16a34a', COOC.conf[a][b]);
  const l = COOC.lift[a][b];
  return l >= 1 ? mixHex('#ea580c', (l - 1) / 0.35) : mixHex('#64748b', (1 - l) / 0.5);
}
function CoocScene({ mode }: { mode: CMode }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.0));
  const nz = (v: number) => f2(v).replace(/^0/, '');
  const val = (r: number, c: number) => (r === c ? '' : mode === 'count' ? String(COOC.both[r][c]) : mode === 'conf' ? nz(COOC.conf[r][c]) : nz(COOC.lift[r][c]));
  const { hi, lo } = COOC;
  return (
    <group>
      <Label position={[CX0 + 3 * CS, CY0 + 6 * CS + 0.5, 0]} size={0.115} color={INK}>{`row item there: how often is the column item too?`}</Label>
      {AMEN.map((n, j) => <Label key={`c${n}`} position={[CX0 + (j + 0.5) * CS, CY0 + 6 * CS + 0.16, 0]} size={0.09} color={SLATE}>{CAB[j]}</Label>)}
      {AMEN.map((_, r) => <Label key={`r${r}`} position={[CX0 - 0.08, CY0 + (5 - r + 0.5) * CS, 0]} size={0.09} color={SLATE} anchorX="right">{CAB[r]}</Label>)}
      {AMEN.map((_, r) => AMEN.map((__, c) => (
        <group key={`${r}-${c}`}>
          <Rect x={CX0 + c * CS + 0.02} y={CY0 + (5 - r) * CS + 0.02} w={CS - 0.04} h={CS - 0.04} c={cellColor(mode, r, c)} />
          {r !== c && <Label position={[CX0 + (c + 0.5) * CS, CY0 + (5 - r + 0.5) * CS, 0.05]} size={0.095} color={INK}>{a > 0.5 ? val(r, c) : ''}</Label>}
        </group>
      )))}
      {mode === 'lift' && <Ring p={[CX0 + (hi.b + 0.5) * CS, CY0 + (5 - hi.a + 0.5) * CS, 0]} color={RED} r={0.27} w={0.025} />}
      <Readout p={[-4.9, 1.9, 0]} size={0.11} lines={mode === 'count' ? [
        ['count: flats with both', INK], ['a big count can just mean', SLATE], ['both items are common', SLATE],
      ] : mode === 'conf' ? [
        ['confidence: of flats with the', INK], ['row item, the share that', INK], ['also have the column item', INK],
      ] : [
        ['lift: confidence divided by', INK], ['how common the column item', INK], ['is anyway (1 = chance)', INK],
        [`top: ${CAB[hi.a]} to ${CAB[hi.b]} ${f2(hi.v)} (ring)`, ORG], [`low: ${CAB[lo.a]} to ${CAB[lo.b]} ${f2(lo.v)}`, SLATE],
      ]} />
      <Readout p={[-4.9, -0.7, 0]} size={0.105} lines={[
        ['rules kept by minimum support:', INK],
        ...COOC.rulesAt.map((r) => [`${pc0(r.sup)}: ${r.rules} rules, ${r.liftOver} with lift 1.2+`, SLATE] as [string, string]),
      ]} />
    </group>
  );
}
export function CoocMovie() {
  const [m, setM] = useState<CMode>('lift');
  return (
    <Movie3D key={m} duration={1.8} once onEnd={nextOnEnd(m, startFirst<typeof m>(['count', 'conf', 'lift'], 'lift'), setM)} camera={[0, 0, 10.6]} caption={() => 'Count pairs, divide to get confidence, divide again to get lift'}
      controls={<Pills label="Measure" opts={['count', 'conf', 'lift'] as const} value={m} set={setM} name={(v) => (v === 'count' ? 'count' : v === 'conf' ? 'confidence' : 'lift')} />}>
      <CoocScene mode={m} />
    </Movie3D>
  );
}

/* ================= 5. elbow and silhouette plot ================= */
const EL: Box = { x0: -4.7, y0: -1.5, w: 3.5, h: 2.9, xr: [0.6, 6.4], yr: [0, 640] };
const SL: Box = { x0: 1.0, y0: -1.5, w: 3.6, h: 2.9, xr: [-0.3, 0.9], yr: [0, 1] };
function ElbowScene({ k }: { k: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2));
  const row = ELBOW.rows.find((r) => r.k === k)!, idx = k - 2;
  const total = row.groups.reduce((s, g) => s + g.length, 0), gap = 3, unit = SL.h / (total + gap * (k - 1));
  let cursor = 0;
  return (
    <group>
      <Frame b={EL} title="total squared distance" xl="k">
        {[1, 2, 3, 4, 5, 6].map((v) => <Label key={v} position={[at(EL, v, 0)[0], EL.y0 - 0.2, 0]} size={0.1} color={SLATE}>{String(v)}</Label>)}
        {[0, 300, 600].map((v) => <Label key={v} position={[EL.x0 - 0.08, at(EL, 0.6, v)[1], 0]} size={0.1} color={SLATE} anchorX="right">{String(v)}</Label>)}
      </Frame>
      <Poly b={EL} xy={ELBOW.inertias.map((v, i) => [i + 1, v * a + (1 - a) * ELBOW.inertias[0]] as [number, number])} color={VIO} width={2.4} />
      {ELBOW.inertias.map((v, i) => <Dot key={i} p={at(EL, i + 1, v * a + (1 - a) * ELBOW.inertias[0], 0.08) as Vec3} color={i + 1 === k ? RED : VIO} r={i + 1 === k ? 0.12 : 0.07} />)}
      <Frame b={SL} title={`silhouette of every flat, k = ${k}`} xl="silhouette (higher is better)">
        {[0, 0.4, 0.8].map((v) => <Label key={v} position={[at(SL, v, 0)[0], SL.y0 - 0.2, 0]} size={0.1} color={SLATE}>{f1(v)}</Label>)}
      </Frame>
      <Seg a={at(SL, 0, 0, 0.03) as Vec3} b={at(SL, 0, 1, 0.03) as Vec3} color={SLATE} width={1.2} />
      {row.groups.map((g, c) => {
        const y0 = SL.y0 + SL.h - (cursor + g.length) * unit - c * gap * unit; cursor += g.length;
        return g.map((v, i) => { const x0 = at(SL, Math.min(0, v), 0)[0], x1 = at(SL, Math.max(0, v) * a, 0)[0], w = Math.max(0.01, Math.abs(x1 - x0) * (v < 0 ? a : 1)); return <Rect key={`${c}-${i}`} x={x0} y={y0 + (g.length - 1 - i) * unit} w={w} h={unit * 0.9} c={PAL[c]} z={0.02} />; });
      })}
      <Seg a={at(SL, row.sil, 0, 0.06) as Vec3} b={at(SL, row.sil, 1, 0.06) as Vec3} color={RED} width={2} dashed />
      <Label position={[-1.0, -2.75, 0]} size={0.115} color={INK}>{`k = ${k}: mean silhouette ${f2(row.sil)} (red dashes) · ${row.negative} flats below zero · ${k > 2 ? `adding group ${k} cut the squared distance by ${pc0(ELBOW.rel[idx])}` : `two groups cut it by ${pc0(ELBOW.rel[0])}`}`}</Label>
    </group>
  );
}
export function ElbowMovie() {
  const [k, setK] = useState(3);
  return (
    <Movie3D key={k} duration={1.8} once onEnd={nextOnEnd(k, startFirst<typeof k>([2, 3, 4, 5, 6], 3), setK)} camera={[0, 0, 10.6]} caption={() => 'Two label-free checks: where the total squared distance stops dropping fast, and how each flat sits in its group'}
      controls={<Pills label="k" opts={[2, 3, 4, 5, 6] as number[]} value={k} set={setK} name={(v) => `k = ${v}`} />}>
      <ElbowScene k={k} />
    </Movie3D>
  );
}

/* ================= 6. pitfall: scale ================= */
const FB: Box = { x0: -5.0, y0: -1.6, w: 3.9, h: 2.0, xr: [0.5, 5.5], yr: [0, 1] };
const FN = ['size', 'dist.', 'age', 'floor', 'upk.'];
function ScaleScene({ mode }: { mode: 'raw' | 'scaled' }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2));
  const assign = mode === 'raw' ? SCALE.rawAssign : SCALE.scaledAssign;
  const purity = mode === 'raw' ? SCALE.rawPurity : SCALE.scaledPurity, sil = mode === 'raw' ? SCALE.rawSil : SCALE.scaledSil;
  return (
    <group>
      <Frame b={FB} title="share of the squared distances" xl="feature">
        {FN.map((n, i) => <Label key={n} position={[at(FB, i + 1, 0)[0], FB.y0 - 0.2, 0]} size={0.1} color={SLATE}>{n}</Label>)}
      </Frame>
      {FN.map((_, i) => <Bar3 key={i} x={at(FB, i + 1, 0)[0]} y0={FB.y0} h={(mode === 'raw' ? SCALE.share[i] : 0.2) * a * FB.h * 0.82} w={0.4} color={mode === 'raw' ? (i === 0 ? RED : '#a5b4fc') : GRN} top={pc0(mode === 'raw' ? SCALE.share[i] : 0.2)} />)}
      <UPlot title={mode === 'raw' ? 'groups from the raw numbers' : 'groups after standardising'} />
      {XC.map((z, i) => <Dot key={i} p={upos(z)} color={PAL[assign[i]]} r={0.05} />)}
      <Readout p={[-4.8, 1.95, 0]} lines={[
        [mode === 'raw' ? 'raw: size drives the groups' : 'scaled: every feature counts equally', mode === 'raw' ? RED : GRN],
        [`match hidden kinds: ${pc0(purity)} · silhouette ${f2(sil)}`, INK],
        [`raw vs scaled: ${pc0(SCALE.pairAgree)} of pairs alike`, SLATE],
      ]} size={0.11} />
    </group>
  );
}
export function ScaleMovie() {
  const [m, setM] = useState<'raw' | 'scaled'>('raw');
  return (
    <Movie3D key={m} duration={1.8} once onEnd={nextOnEnd(m, startFirst<typeof m>(['raw', 'scaled'], 'raw'), setM)} camera={[0, 0, 10.6]} caption={() => 'Distances add squared differences, so the feature with the biggest numbers decides the groups'}
      controls={<Pills label="Features" opts={['raw', 'scaled'] as const} value={m} set={setM} name={(v) => (v === 'raw' ? 'raw numbers' : 'standardised')} />}>
      <ScaleScene mode={m} />
    </Movie3D>
  );
}

/* ================= 7. pitfall: clusters in noise ================= */
const NB: Box = { x0: -4.9, y0: -1.5, w: 3.7, h: 3.1, xr: [-6, 6], yr: [-4.5, 4.5] };
const NS: Box = { x0: 1.0, y0: -1.3, w: 3.6, h: 1.4, xr: [0.1, 0.45], yr: [0, 1] };
function NoiseScene({ mode, k }: { mode: 'real' | 'noise'; k: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.2));
  const noise = mode === 'noise', nk = NOISE.byK.find((b) => b.k === k)!, rk = ELBOW.rows.find((r) => r.k === k)!;
  const pts = noise ? NOISE.map : MAP, assign = noise ? nk.assign : rk.assign, sil = noise ? nk.sil : rk.sil;
  return (
    <group>
      <Frame b={NB} title={noise ? `uniform random numbers, split into ${k}` : `the real flats, split into ${k}`} xl="first direction (across), second (up)" />
      {pts.map((p, i) => <Dot key={i} p={at(NB, p[0], p[1], 0.06) as Vec3} color={PAL[assign[i]]} r={0.05 * a + 0.001} />)}
      <Frame b={NS} title="silhouette at k = 3" xl="silhouette (higher is better)">
        {[0.1, 0.2, 0.3, 0.4].map((v) => <Label key={v} position={[at(NS, v, 0)[0], NS.y0 - 0.2, 0]} size={0.1} color={SLATE}>{f1(v)}</Label>)}
      </Frame>
      {NOISE.many.map((v, i) => <Dot key={i} p={at(NS, v, 0.1 + 0.62 * ((i * 7) % 11) / 10, 0.06) as Vec3} color={GREY} r={0.06} />)}
      <Seg a={at(NS, NOISE.realSil, 0, 0.06) as Vec3} b={at(NS, NOISE.realSil, 1, 0.06) as Vec3} color={GRN} width={2.4} />
      <Label position={[at(NS, NOISE.realSil, 1)[0] + 0.5, NS.y0 + NS.h * 0.85, 0]} size={0.1} color={GRN}>real flats</Label>
      <Label position={[at(NS, 0.2, 1)[0], NS.y0 + NS.h * 0.85, 0]} size={0.1} color={SLATE}>30 noise datasets</Label>
      <Readout p={[0.7, 1.9, 0]} size={0.115} lines={[
        [`this plot, k = ${k}: silhouette ${f2(sil)}`, INK],
        [`share of the spread the ${k} groups explain: ${pc0(noise ? 1 - nk.inertia / NOISE.tot : 1 - rk.inertia / KM.total)}`, VIO],
        [`noise at k = 3: ${f2(NOISE.manyMin)} to ${f2(NOISE.manyMax)}; real: ${f2(NOISE.realSil)}`, SLATE],
      ]} />
      <Label position={[0.6, -2.75, 0]} size={0.105} color={SLATE}>noise has no groups, yet k-means still returns them: always compare with a noise baseline</Label>
    </group>
  );
}
export function NoiseMovie() {
  const [m, setM] = useState<'real' | 'noise'>('noise'), [k, setK] = useState(3);
  return (
    <Movie3D key={`${m}-${k}`} duration={1.8} once camera={[0, 0, 10.6]} caption={() => 'k-means returns k groups for any data, even random numbers with no groups at all'}
      controls={<><Pills label="Data" opts={['noise', 'real'] as const} value={m} set={setM} name={(v) => (v === 'noise' ? 'random noise' : 'real flats')} /><Pills label="k" opts={[2, 3, 4, 5] as number[]} value={k} set={setK} name={(v) => `k = ${v}`} /></>}>
      <NoiseScene mode={m} k={k} />
    </Movie3D>
  );
}
