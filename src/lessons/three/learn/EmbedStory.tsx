/**
 * ICA, t-SNE and UMAP as ONE continuous story (embedStoryData.ts), like PcaStory / GmmStory.
 *  ICA:    sources -> two microphones -> scatter of the mixtures -> whitening -> rotation search with live kurtosis -> recovered sources (and PCA for contrast)
 *  t-SNE:  3-D clusters -> neighbour weights p_ij (Gaussian, perplexity) -> low-dimensional q_ij (Student-t) -> gradient descent on KL -> perplexity pills -> pitfalls
 *  UMAP:   fuzzy neighbour graph -> attraction / repulsion layout (n_neighbors, min_dist pills)
 *  Then PCA vs t-SNE vs UMAP side by side with neighbour preservation computed.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Curve, Frame, Pills, type Box } from './ml1Plot';
import {
  BLOBS, COMPARE, DATASETS, DS_BY_KEY, EDGE_DEG, FOCUS, FOCUS_MAXP, FOCUS_ROW, FOCUS_EFF, FOCUS_SIGMA, GAP_MAP_REL, GAP_ORIG_REL, ICA_CORR, KL_MAX, KURT_BEST, MD_OPTS, MIX,
  NNB_OPTS, PCA_CORR, PCA_DIRS, PCA_REC, PCA_VALS, PERP, PERP_OPTS, PERP_SIGMA, PRES_START, Q_START, REC, ISLANDS, RUN, RUNS_PERP, S1, S2, SAME_CLUSTER, SEED_GAP_REL, SEED_PRES, SEED_RUNS,
  SIZE_MAP, SIZE_ORIG, SWEEP_K, THETA, TS_EXAG_ITERS, T, UM_ISLANDS_MD, UM_ISLANDS_NNB, X1, X2, Z, fitAB, gaussK, studentK, umap, umapGraph,
  type Ds, type Frame as Fr, type P,
} from './embedStoryData';

const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', SLATE = '#64748b', RED = '#dc2626', TONE = '#2563eb', SAW = '#ea580c';
export const PAL = ['#2563eb', '#ea580c', '#16a34a'];
const CLS = ['A', 'B', 'C'];
const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, u: number) => {
  const x = hexRgb(a), y = hexRgb(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * u).toString(16).padStart(2, '0')).join('')}`;
};
const colOf = (ds: Ds, i: number) => (ds.key === 'blobs' ? PAL[ds.cls[i]] : mixHex('#2563eb', '#ea580c', ds.u[i]));
const timeCol = (i: number) => mixHex('#7c3aed', '#0d9488', i / T);
const pc = (v: number) => `${Math.round(v * 100)}%`;
const nrm = (pts: P[]): P[] => { const m = Math.max(...pts.flatMap((p) => [Math.abs(p[0]), Math.abs(p[1])])) * 1.06 || 1; return pts.map((p) => [p[0] / m, p[1] / m]); };
const flatToP = (y: number[]): P[] => Array.from({ length: y.length / 2 }, (_, i) => [y[2 * i], y[2 * i + 1]] as P);
const frameP = (frames: Fr[], f: number): P[] => {
  const a = Math.min(frames.length - 1, Math.floor(f)), b = Math.min(frames.length - 1, a + 1), u = f - a;
  return nrm(flatToP(frames[a].y.map((v, i) => lerp(v, frames[b].y[i], u))));
};
const mixP = (a: P[], b: P[], u: number): P[] => a.map((p, i) => [lerp(p[0], b[i][0], u), lerp(p[1], b[i][1], u)] as P);
const fitBox = (b: Box, pts: P[]): Box => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const half = (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2) * 1.12 || 1;
  return { ...b, xr: [cx - half, cx + half], yr: [cy - half, cy + half] };
};

const Readout = ({ lines, p = [-4.8, 2.05, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.28, 0]} size={0.115} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Dot = ({ p, color, r = 0.05, s = 1 }: { p: Vec3; color: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 8, 6]} /><meshStandardMaterial color={color} /></mesh>
);
const Ring = ({ p, color = INK, r = 0.14 }: { p: Vec3; color?: string; r?: number }) => (
  <mesh position={[p[0], p[1], 0.07]}><torusGeometry args={[r, 0.018, 8, 32]} /><meshBasicMaterial color={color} /></mesh>
);
/** scatter of 2-D points inside a box (the box ranges already match the data) */
function Pts({ b, pts, color, r = 0.05, s = 1 }: { b: Box; pts: P[]; color: (i: number) => string; r?: number; s?: number }) {
  return <group>{pts.map((p, i) => <Dot key={i} p={at(b, p[0], p[1], 0.06) as Vec3} color={color(i)} r={r} s={s} />)}</group>;
}
const Wave = ({ b, ys, n, color }: { b: Box; ys: number[]; n: number; color: string }) => (n > 1 ? <Line points={ys.slice(0, n).map((y, i) => at(b, i, y, 0.05) as Vec3)} color={color} lineWidth={1.8} /> : null);

/* ================================================================== ICA ================================================================== */
const RNG = 3;
const SQ = (x0: number): Box => ({ x0, y0: -1.6, w: 3.2, h: 3.2, xr: [-RNG, RNG], yr: [-RNG, RNG] });
const WB = (x0: number, y0: number): Box => ({ x0, y0, w: 3.3, h: 0.95, xr: [0, T], yr: [-2.6, 2.6] });
const ICA_CAPS = [
  'Two sources are mixed: each microphone hears a blend of both',
  'Plot microphone 1 against microphone 2: the square of the sources is sheared into a parallelogram',
  'Whitening: stretch and turn so both directions have equal spread and zero correlation',
  'Rotate the whitened cloud: the right angle makes each direction as non-Gaussian as possible',
];
const ICA_DUR = [7, 7, 6, 12];
const SRC_PTS: P[] = S1.map((v, i) => [v, S2[i]] as P);
const MIX_PTS: P[] = X1.map((v, i) => [v - X1.reduce((a, b) => a + b, 0) / T, X2[i] - X2.reduce((a, b) => a + b, 0) / T] as P);
const WHITE_PTS: P[] = Z[0].map((v, i) => [v, Z[1][i]] as P);
const dirLine = (b: Box, ang: number, len: number, z = 0.09): Vec3[] => [at(b, -len * Math.cos(ang), -len * Math.sin(ang), z) as Vec3, at(b, len * Math.cos(ang), len * Math.sin(ang), z) as Vec3];

function IcaScene({ phase }: { phase: number }) {
  const t = useSceneTime();
  if (phase === 0) {
    const n = Math.floor(ease(seg(t, 0.3, 2.6)) * T), m = Math.floor(ease(seg(t, 3.0, 5.6)) * T), fl = ease(seg(t, 2.6, 3.6));
    const bs = [WB(-4.7, 0.9), WB(-4.7, -0.5)], bm = [WB(1.5, 0.9), WB(1.5, -0.5)];
    return (
      <group>
        <Label position={[-3.05, 2.55, 0]} size={0.13} color={INK}>two sources (hidden)</Label>
        <Label position={[3.15, 2.55, 0]} size={0.13} color={INK}>two microphones (what we record)</Label>
        <Frame b={bs[0]} /><Frame b={bs[1]} /><Frame b={bm[0]} /><Frame b={bm[1]} />
        <Label position={[-3.05, 1.98, 0]} size={0.1} color={TONE}>a sine tone</Label>
        <Label position={[-3.05, 0.58, 0]} size={0.1} color={SAW}>a sawtooth</Label>
        <Wave b={bs[0]} ys={S1} n={n} color={TONE} /><Wave b={bs[1]} ys={S2} n={n} color={SAW} />
        {[0, 1].flatMap((r) => [0, 1].map((c) => (
          <Line key={`${r}${c}`} points={[[-1.3, bs[c].y0 + 0.47, 0], [1.4, bm[r].y0 + 0.47, 0]]} color={c === 0 ? TONE : SAW} lineWidth={0.6 + MIX[r][c] * 3.2} transparent opacity={0.55 * fl} />
        )))}
        <Wave b={bm[0]} ys={X1} n={m} color="#7c3aed" /><Wave b={bm[1]} ys={X2} n={m} color="#0d9488" />
        <Label position={[3.15, 1.98, 0]} size={0.1} color="#7c3aed">microphone 1</Label>
        <Label position={[3.15, 0.58, 0]} size={0.1} color="#0d9488">microphone 2</Label>
        {fl > 0.5 && <>
          <Label position={[0, -0.95, 0.1]} size={0.1} color={INK}>{`mic 1 = ${MIX[0][0]} tone + ${MIX[0][1]} saw`}</Label>
          <Label position={[0, -1.2, 0.1]} size={0.1} color={INK}>{`mic 2 = ${MIX[1][0]} tone + ${MIX[1][1]} saw`}</Label>
        </>}
        <Label position={[0, -1.7, 0]} size={0.13} color={SLATE}>{m > 5 ? 'we only keep the two microphone tracks, and want the sources back' : 'line thickness = how loudly each source reaches each microphone'}</Label>
      </group>
    );
  }
  if (phase === 1) {
    const L = SQ(-4.6), R = SQ(1.2), u = ease(seg(t, 0.8, 3.4)), edge = ease(seg(t, 3.8, 4.8));
    const pts = mixP(SRC_PTS, MIX_PTS, u);
    const a0 = (EDGE_DEG[0] * Math.PI) / 180, a1 = (EDGE_DEG[1] * Math.PI) / 180;
    return (
      <group>
        <Frame b={L} title="the sources: tone across, saw up" /><Frame b={R} title="microphone 1 across, microphone 2 up" />
        <Pts b={L} pts={SRC_PTS} color={() => GREY} r={0.035} />
        <Pts b={R} pts={pts} color={timeCol} r={0.04} />
        <Line points={[at(L, 0, 0, 0.08) as Vec3, at(L, 2.8, 0, 0.08) as Vec3]} color={TONE} lineWidth={2} />
        <Line points={[at(L, 0, 0, 0.08) as Vec3, at(L, 0, 2.8, 0.08) as Vec3]} color={SAW} lineWidth={2} />
        {edge > 0 && <>
          <Line points={[at(R, 0, 0, 0.09) as Vec3, at(R, 2.8 * edge * Math.cos(a0), 2.8 * edge * Math.sin(a0), 0.09) as Vec3]} color={TONE} lineWidth={3} />
          <Line points={[at(R, 0, 0, 0.09) as Vec3, at(R, 2.8 * edge * Math.cos(a1), 2.8 * edge * Math.sin(a1), 0.09) as Vec3]} color={SAW} lineWidth={3} />
        </>}
        <Label position={[-3.0, -2.0, 0]} size={0.11} color={SLATE}>the two sources are unrelated: a square-ish cloud</Label>
        <Label position={[2.8, -2.0, 0]} size={0.11} color={INK}>{edge > 0.8 ? `the tone axis tilts to ${EDGE_DEG[0].toFixed(0)}°, the saw axis to ${EDGE_DEG[1].toFixed(0)}°` : 'mixing shears the square'}</Label>
      </group>
    );
  }
  if (phase === 2) {
    const L = SQ(-4.6), R = SQ(1.2), u = ease(seg(t, 1.6, 4.0)), ax = ease(seg(t, 0.4, 1.4));
    const pts = mixP(MIX_PTS, WHITE_PTS, u);
    const e = PCA_DIRS.map((v, k) => ({ ang: Math.atan2(v[1], v[0]), len: Math.sqrt(PCA_VALS[k]) * 2 }));
    return (
      <group>
        <Frame b={L} title="the mixtures" /><Frame b={R} title="whitened" />
        <Pts b={L} pts={MIX_PTS} color={() => GREY} r={0.035} />
        <Pts b={R} pts={pts} color={timeCol} r={0.04} />
        {e.map((q, k) => <Line key={k} points={dirLine(L, q.ang, q.len * ax)} color={k === 0 ? '#7c3aed' : '#0d9488'} lineWidth={3} />)}
        <Label position={[-3.0, -2.0, 0]} size={0.11} color={SLATE}>{`two perpendicular axes: spread ${PCA_VALS[0].toFixed(2)} and ${PCA_VALS[1].toFixed(2)}`}</Label>
        <Label position={[2.8, -2.0, 0]} size={0.11} color={INK}>{u > 0.9 ? 'both spreads now 1.00, correlation 0.00: a rotated square' : 'divide each axis by its spread'}</Label>
      </group>
    );
  }
  /* phase 3: rotation search */
  const L = SQ(-4.6), kb: Box = { x0: 1.3, y0: -0.9, w: 3.3, h: 2.2, xr: [0, 180], yr: [-1.7, 0.2] };
  const sweep = ease(seg(t, 1.0, 8.0)), back = ease(seg(t, 8.6, 10.6));
  const deg = t < 8.6 ? sweep * 180 : lerp(180, THETA, back);
  const di = Math.max(0, Math.min(180, Math.round(deg))), k = SWEEP_K[di], th = (deg * Math.PI) / 180;
  const shown = SWEEP_K.slice(0, di + 1);
  const settled = back > 0.99;
  return (
    <group>
      <Frame b={L} title="whitened cloud: spin the axis" />
      <Pts b={L} pts={WHITE_PTS} color={timeCol} r={0.035} />
      <Line points={dirLine(L, th, 3)} color={AMB} lineWidth={3.4} />
      <Line points={dirLine(L, th + Math.PI / 2, 3)} color={SLATE} lineWidth={1.4} />
      <Frame b={kb} title="excess kurtosis of the projection" xl="angle (degrees)" />
      <Label position={[kb.x0 - 0.1, at(kb, 0, 0)[1], 0]} size={0.085} color={SLATE} anchorX="right">0</Label>
      <Label position={[kb.x0 - 0.1, at(kb, 0, -1.5)[1], 0]} size={0.085} color={SLATE} anchorX="right">-1.5</Label>
      {shown.length > 1 && <Line points={shown.map((v, i) => at(kb, i, v, 0.04) as Vec3)} color="#7c3aed" lineWidth={2.4} />}
      <Dot p={at(kb, Math.min(180, deg), k, 0.1) as Vec3} color={AMB} r={0.09} />
      <Readout lines={[
        [`axis angle ${deg.toFixed(0)}°`, INK],
        [`kurtosis along it ${k.toFixed(2)} (a bell would be 0)`, '#7c3aed'],
        [settled ? `furthest from a bell: ${KURT_BEST.toFixed(2)} at ${THETA}°` : 'looking for the angle furthest from a bell', settled ? '#16a34a' : '#b45309'],
      ]} p={[1.3, 2.3, 0]} />
      <Label position={[2.95, -1.5, 0]} size={0.1} color={SLATE}>{settled ? `the perpendicular axis scores ${SWEEP_K[(THETA + 90) % 180].toFixed(2)}: the other source` : 'mixtures look more bell-like than the sources'}</Label>
    </group>
  );
}
export function IcaStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={ICA_DUR[phase]} once camera={[0, 0, 10.6]} caption={() => ICA_CAPS[phase]}><IcaScene phase={phase} /></Movie3D>;
}

/* ---------- recovered sources, ICA vs PCA ---------- */
type Meth = 'ICA' | 'PCA';
function RecoverScene({ m }: { m: Meth }) {
  const t = useSceneTime(), n = Math.floor(ease(seg(t, 0.3, 3.0)) * T);
  const o = [WB(-4.7, 0.9), WB(-4.7, -0.7)], r = [WB(1.5, 0.9), WB(1.5, -0.7)];
  const rec = m === 'ICA' ? [REC.toTone, REC.toSaw] : [PCA_REC.toTone, PCA_REC.toSaw];
  const cc = m === 'ICA' ? [ICA_CORR.tone, ICA_CORR.saw] : [PCA_CORR.tone, PCA_CORR.saw];
  const leak = m === 'ICA' ? [ICA_CORR.crossTone, ICA_CORR.crossSaw] : [PCA_CORR.toneOnSaw, PCA_CORR.sawOnTone];
  const good = (v: number) => (Math.abs(v) > 0.95 ? '#16a34a' : RED);
  return (
    <group>
      <Label position={[-3.05, 2.55, 0]} size={0.13} color={INK}>the real sources</Label>
      <Label position={[3.15, 2.15, 0]} size={0.13} color={INK}>{`recovered by ${m}`}</Label>
      {[0, 1].map((k) => (
        <group key={k}>
          <Frame b={o[k]} /><Frame b={r[k]} />
          <Wave b={o[k]} ys={k === 0 ? S1 : S2} n={n} color={k === 0 ? TONE : SAW} />
          <Wave b={r[k]} ys={rec[k]} n={n} color={k === 0 ? TONE : SAW} />
          <Label position={[-3.05, o[k].y0 + 1.1, 0]} size={0.1} color={k === 0 ? TONE : SAW}>{k === 0 ? 'sine tone' : 'sawtooth'}</Label>
          {n > T * 0.9 && <Label position={[3.15, r[k].y0 - 0.2, 0]} size={0.115} color={good(cc[k])}>{`correlation with the real one: ${Math.abs(cc[k]).toFixed(3)}`}</Label>}
        </group>
      ))}
      {n > T * 0.9 && <Label position={[0, -1.95, 0]} size={0.12} color={SLATE}>{`leak of the other source: ${Math.abs(leak[0]).toFixed(2)} (tone track), ${Math.abs(leak[1]).toFixed(2)} (saw track)`}</Label>}
    </group>
  );
}
export function RecoverMovie() {
  const [m, setM] = useState<Meth>('ICA');
  return (
    <Movie3D key={m} duration={4.2} once onEnd={nextOnEnd(m, startFirst<typeof m>(['ICA', 'PCA'], 'ICA'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'ICA' ? 'ICA: each track follows one source, with no leak of the other' : 'PCA: uncorrelated tracks, but each is still a blend of both sources')}
      controls={<Pills label="Method" opts={['ICA', 'PCA'] as const} value={m} set={setM} />}>
      <RecoverScene m={m} />
    </Movie3D>
  );
}

/* ================================================================== t-SNE ================================================================== */
const MAPB: Box = { x0: 0.9, y0: -1.7, w: 3.6, h: 3.6, xr: [-1, 1], yr: [-1, 1] };
const CB: Box = { x0: -4.7, y0: -1.95, w: 3.4, h: 0.95, xr: [0, 4], yr: [0, 1] };
const VIEW_C: Vec3 = [-3.0, 0.2, 0];

function Cloud3({ ds, spin, children, scale = 0.87, dotR = 0.055 }: { ds: Ds; spin: number; children?: React.ReactNode; scale?: number; dotR?: number }) {
  return (
    <group position={VIEW_C} scale={scale} rotation={[0.35, spin, 0]}>
      {ds.view.map((p, i) => <Dot key={i} p={p} color={colOf(ds, i)} r={dotR} />)}
      {children}
    </group>
  );
}
const TSNE_CAPS = [
  'High dimensions: how strongly is every point tied to one chosen point?',
  'On the page: the same idea with a heavy-tailed bell, from a random start',
  'Move the dots until the page matches the neighbour weights (KL goes down)',
];
const TSNE_DUR = [7, 7.5, 16];
function TsneScene({ phase }: { phase: number }) {
  const t = useSceneTime(), spin = t * 0.35, rf = RUN.frames, F = rf.length;
  const f = phase === 2 ? ease(seg(t, 0.8, 14.5)) * (F - 1) : 0;
  const pts = frameP(rf, f);
  const col = (i: number) => PAL[BLOBS.cls[i]];
  const mp = (i: number) => at(MAPB, pts[i][0], pts[i][1], 0.06) as Vec3;
  const it = lerp(rf[Math.floor(f)].it, rf[Math.min(F - 1, Math.floor(f) + 1)].it, f - Math.floor(f));
  const reveal = ease(seg(t, 0.2, 1.2));
  if (phase === 0) {
    const g = ease(seg(t, 1.2, 4.0)), top = FOCUS_ROW.slice(0, 45);
    return (
      <group>
        <Cloud3 ds={BLOBS} spin={spin}>
          <group scale={reveal}>
            {FOCUS_ROW.map((r, q) => (q < 14
              ? <Line key={r.j} points={[BLOBS.view[FOCUS], lerpV(BLOBS.view[FOCUS], BLOBS.view[r.j], g)]} color={col(r.j)} lineWidth={0.6 + (r.p / FOCUS_MAXP) * 5} />
              : null))}
          </group>
          <mesh position={BLOBS.view[FOCUS]}><torusGeometry args={[0.16, 0.02, 8, 24]} /><meshBasicMaterial color={INK} /></mesh>
        </Cloud3>
        <Frame b={MAPB} title="weight of each neighbour, biggest first" />
        {top.map((r, q) => {
          const h = (r.p / FOCUS_MAXP) * MAPB.h * 0.85 * g, x = MAPB.x0 + ((q + 0.5) / top.length) * MAPB.w;
          return <mesh key={r.j} position={[x, MAPB.y0 + h / 2, 0.03]}><boxGeometry args={[(MAPB.w / top.length) * 0.78, Math.max(0.01, h), 0.05]} /><meshBasicMaterial color={col(r.j)} /></mesh>;
        })}
        <Readout lines={[
          [`perplexity ${PERP}: the width of the bell is chosen so`, INK],
          [`about ${FOCUS_EFF.toFixed(0)} points count as neighbours`, '#b45309'],
          [`bell width for this point: ${FOCUS_SIGMA.toFixed(2)}`, SLATE],
        ]} p={[-4.8, 2.55, 0]} />
        <Label position={[MAPB.x0 + MAPB.w / 2, MAPB.y0 - 0.2, 0]} size={0.1} color={SLATE}>neighbours ranked by closeness (thick line = big weight)</Label>
      </group>
    );
  }
  if (phase === 1) {
    const g = ease(seg(t, 1.0, 3.0)), qs = Q_START.map((q, j) => ({ j, q })).sort((a, b) => b.q - a.q), qmax = qs[0].q;
    const kern = ease(seg(t, 3.2, 4.4));
    return (
      <group>
        <Cloud3 ds={BLOBS} spin={spin}>
          <mesh position={BLOBS.view[FOCUS]}><torusGeometry args={[0.16, 0.02, 8, 24]} /><meshBasicMaterial color={INK} /></mesh>
        </Cloud3>
        <Frame b={MAPB} title="random start on the page" />
        {pts.map((_, i) => <Dot key={i} p={mp(i)} color={col(i)} r={0.05} s={g} />)}
        <Ring p={mp(FOCUS)} color={INK} r={0.14} />
        {qs.slice(0, 20).map((r) => <Line key={r.j} points={[mp(FOCUS), mp(r.j)]} color={col(r.j)} lineWidth={0.5 + (r.q / qmax) * 4} transparent opacity={0.8 * g} />)}
        <Frame b={CB} title="weight against distance" xl="distance" />
        <group scale={[1, kern, 1]} position={[0, CB.y0 * (1 - kern), 0]}>
          <Curve b={CB} f={(d) => gaussK(d)} color="#64748b" width={2.2} />
          <Curve b={CB} f={(d) => studentK(d)} color={SAW} width={2.6} />
        </group>
        {kern > 0.9 && <>
          <Label position={[at(CB, 3, 0)[0], CB.y0 + 0.78, 0.1]} size={0.09} color={SAW}>Student-t</Label>
          <Label position={[at(CB, 1.2, 0)[0], CB.y0 + 0.72, 0.1]} size={0.09} color="#475569">Gaussian</Label>
        </>}
        <Readout lines={[
          ['page weight: 1 ÷ (1 + distance²), heavy tails', INK],
          [`at distance 3: ${studentK(3).toFixed(3)} against Gaussian ${gaussK(3).toFixed(3)}`, SAW],
          [`random start: ${pc(PRES_START)} of true neighbours kept`, RED],
        ]} p={[-4.8, 2.55, 0]} />
      </group>
    );
  }
  /* phase 2: iterations */
  const KB: Box = { ...CB, xr: [0, RUN.iters], yr: [0, Math.ceil(KL_MAX * 10) / 10] };
  const klShown = RUN.kl.slice(0, Math.max(2, Math.floor(it)));
  const exag = it <= TS_EXAG_ITERS;
  const klNow = RUN.kl[Math.max(0, Math.min(RUN.kl.length - 1, Math.floor(it) - 1))];
  return (
    <group>
      <Cloud3 ds={BLOBS} spin={spin} />
      <Frame b={MAPB} title={`the page after ${Math.round(it)} steps`} />
      {pts.map((_, i) => <Dot key={i} p={mp(i)} color={col(i)} r={0.05} />)}
      <Frame b={KB} title="KL divergence (lower is better)" xl="step" />
      {klShown.length > 1 && <Line points={klShown.map((v, i) => at(KB, i + 1, v, 0.04) as Vec3)} color="#7c3aed" lineWidth={2.4} />}
      <Readout lines={[
        [`step ${Math.round(it)} of ${RUN.iters}`, INK],
        [exag ? `early exaggeration: attraction x12 until step ${TS_EXAG_ITERS}` : 'normal phase: neighbours pulled, others pushed', exag ? '#b45309' : '#16a34a'],
        [`KL ${klNow.toFixed(3)}`, '#7c3aed'],
      ]} p={[-4.8, 2.55, 0]} />
    </group>
  );
}
const lerpV = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export function TsneStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={TSNE_DUR[phase]} once camera={[0, 0, 10.6]} caption={() => TSNE_CAPS[phase]}><TsneScene phase={phase} /></Movie3D>;
}

/* ---------- perplexity ---------- */
function PerpScene({ perp }: { perp: number }) {
  const t = useSceneTime(), idx = PERP_OPTS.indexOf(perp as 5), run = RUNS_PERP[idx], g = ease(seg(t, 0.3, 2.2));
  const start = nrm(flatToP(run.frames[0].y)), end = nrm(run.Y), pts = mixP(start, end, g);
  return (
    <group>
      <Frame b={MAPB} title={`perplexity ${perp}`} />
      {pts.map((p, i) => <Dot key={i} p={at(MAPB, p[0], p[1], 0.06) as Vec3} color={PAL[BLOBS.cls[i]]} r={0.05} />)}
      <Readout lines={[
        [`each point listens to ~${perp} neighbours`, INK],
        [`bell width of the ringed point: ${PERP_SIGMA[idx].toFixed(2)}`, SLATE],
        [`final KL ${run.klFinal.toFixed(3)}`, '#7c3aed'],
        [`${pc(run.pres)} of true neighbours kept`, '#b45309'],
        [`${pc(SAME_CLUSTER[idx])} of map neighbours in the same cluster`, '#16a34a'],
        [`${ISLANDS[idx]} separate islands on the page (true clusters: 3)`, ISLANDS[idx] === 3 ? '#16a34a' : RED],
      ]} p={[-4.8, 2.2, 0]} />
    </group>
  );
}
export function PerplexityMovie() {
  const [p, setP] = useState<number>(PERP);
  return (
    <Movie3D key={p} duration={2.6} once onEnd={nextOnEnd(p, startFirst<typeof p>(PERP_OPTS, PERP), setP)} camera={[0, 0, 10.6]} caption={() => `Same data, perplexity ${p}: ${p === 5 ? 'very local, clusters may split' : p === 30 ? 'a balanced view' : 'broad, close to a global view'}`}
      controls={<Pills label="Perplexity" opts={PERP_OPTS} value={p as 5} set={setP as (v: number) => void} name={(v) => `perplexity ${v}`} />}>
      <PerpScene perp={p} />
    </Movie3D>
  );
}

/* ---------- pitfalls ---------- */
type PitMode = 'sizes' | 'gaps' | 'runs';
const PIT_NAME: Record<PitMode, string> = { sizes: 'Cluster sizes', gaps: 'Gaps', runs: 'Repeat runs' };
const PIT_PAIRS = ['A-B', 'A-C', 'B-C'];
function PitScene({ mode }: { mode: PitMode }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.4));
  if (mode === 'runs') {
    const boxes: Box[] = [-4.8, -1.55, 1.7].map((x0) => ({ x0, y0: -1.5, w: 3.1, h: 3.1, xr: [-1, 1], yr: [-1, 1] }));
    return (
      <group>
        {SEED_RUNS.map((r, s) => (
          <group key={s}>
            <Frame b={boxes[s]} title={`random start ${s + 1}`} />
            {nrm(r.Y).map((p, i) => <Dot key={i} p={at(boxes[s], p[0] * g, p[1] * g, 0.06) as Vec3} color={PAL[BLOBS.cls[i]]} r={0.05} />)}
            <Label position={[boxes[s].x0 + 1.55, -1.85, 0]} size={0.1} color={INK}>{`A-B gap ${pc(SEED_GAP_REL[s][0])} of the widest · ${pc(SEED_PRES[s])} kept`}</Label>
          </group>
        ))}
      </group>
    );
  }
  const A = mode === 'sizes' ? SIZE_ORIG.map((v) => v / SIZE_ORIG[0]) : GAP_ORIG_REL, B = mode === 'sizes' ? SIZE_MAP.map((v) => v / SIZE_MAP[0]) : GAP_MAP_REL;
  const names = mode === 'sizes' ? CLS : PIT_PAIRS, sc = mode === 'sizes' ? 0.55 : 1.5;
  return (
    <group>
      <Frame b={MAPB} title="the t-SNE page" />
      {nrm(RUN.Y).map((p, i) => <Dot key={i} p={at(MAPB, p[0], p[1], 0.06) as Vec3} color={PAL[BLOBS.cls[i]]} r={0.05} />)}
      <Label position={[-3.0, 2.25, 0]} size={0.11} color={INK}>{mode === 'sizes' ? 'spread of each cluster, A = 1.0' : 'distance between cluster centres, widest = 100%'}</Label>
      {names.map((nm, k) => (
        <group key={nm} position={[-4.4 + k * 1.35, -1.4, 0]}>
          <mesh position={[-0.2, (A[k] * sc * g) / 2, 0]}><boxGeometry args={[0.36, Math.max(0.02, A[k] * sc * g), 0.2]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
          <mesh position={[0.2, (B[k] * sc * g) / 2, 0]}><boxGeometry args={[0.36, Math.max(0.02, B[k] * sc * g), 0.2]} /><meshStandardMaterial color={PAL[k]} /></mesh>
          {g > 0.8 && <>
            <Label position={[-0.2, A[k] * sc + 0.17, 0]} size={0.09} color={SLATE}>{mode === 'sizes' ? `${A[k].toFixed(1)}x` : pc(A[k])}</Label>
            <Label position={[0.2, B[k] * sc + 0.17, 0]} size={0.09} color={INK}>{mode === 'sizes' ? `${B[k].toFixed(1)}x` : pc(B[k])}</Label>
          </>}
          <Label position={[0, -0.22, 0]} size={0.12} color={INK}>{nm}</Label>
        </group>
      ))}
      <Label position={[-3.0, -2.2, 0]} size={0.1} color={SLATE}>grey = in the real 3-D data · colour = on the page</Label>
    </group>
  );
}
export function PitfallMovie() {
  const [m, setM] = useState<PitMode>('sizes');
  const msg: Record<PitMode, string> = { sizes: 'A wide, sparse cluster is drawn much smaller relative to the dense ones', gaps: 'Clusters that are clearly apart on the page may be not that far apart in the data', runs: 'A different random start gives a different arrangement of the same clusters' };
  return (
    <Movie3D key={m} duration={2.2} once onEnd={nextOnEnd(m, startFirst<typeof m>(['sizes', 'gaps', 'runs'], 'sizes'), setM)} camera={[0, 0, 10.6]} caption={() => msg[m]}
      controls={<Pills label="Pitfall" opts={['sizes', 'gaps', 'runs'] as const} value={m} set={setM} name={(v) => PIT_NAME[v]} />}>
      <PitScene mode={m} />
    </Movie3D>
  );
}

/* ================================================================== UMAP ================================================================== */
const UM_DUR = 13;
function UmapScene({ nn, md }: { nn: number; md: number }) {
  const t = useSceneTime(), spin = t * 0.35;
  const run = useMemo(() => umap(BLOBS, nn, md), [nn, md]);
  const edges = useMemo(() => [...umapGraph(BLOBS, nn).edges].sort((a, b) => b.w - a.w), [nn]);
  const eg = ease(seg(t, 0.5, 3.5)), nE = Math.floor(eg * edges.length), shown = edges.slice(0, nE);
  const strong = shown.filter((e) => e.w > 0.5), weak = shown.filter((e) => e.w <= 0.5);
  const seg2 = (list: typeof edges) => list.flatMap((e) => [BLOBS.view[e.i], BLOBS.view[e.j]]);
  const F = run.frames.length, fl = ease(seg(t, 4.2, 12)) * (F - 1);
  const pts = frameP(run.frames, fl), epoch = lerp(run.frames[Math.floor(fl)].it, run.frames[Math.min(F - 1, Math.floor(fl) + 1)].it, fl - Math.floor(fl));
  const lossNow = run.loss[Math.min(run.loss.length - 1, Math.round(fl))];
  const { a, b } = fitAB(md), KB: Box = { x0: -4.7, y0: -1.95, w: 3.4, h: 0.95, xr: [0, 3], yr: [0, 1] };
  return (
    <group>
      <Cloud3 ds={BLOBS} spin={spin} scale={0.8} dotR={0.05}>
        {strong.length > 0 && <Line segments points={seg2(strong)} color="#334155" lineWidth={1.8} />}
        {weak.length > 0 && <Line segments points={seg2(weak)} color="#94a3b8" lineWidth={0.7} transparent opacity={0.45} />}
      </Cloud3>
      <Frame b={MAPB} title={t < 4 ? 'the page (not started yet)' : `the page after ${Math.round(epoch)} of ${run.epochs} rounds`} />
      {t >= 3.8 && pts.map((p, i) => <Dot key={i} p={at(MAPB, p[0], p[1], 0.06) as Vec3} color={PAL[BLOBS.cls[i]]} r={0.05} s={ease(seg(t, 3.8, 4.4))} />)}
      <Frame b={KB} title="page weight against page distance" xl="distance" />
      <Poly2 b={KB} f={(x) => (x <= md ? 1 : Math.exp(-(x - md)))} color="#94a3b8" />
      <Curve b={KB} f={(x) => 1 / (1 + a * x ** (2 * b))} color="#7c3aed" width={2.4} />
      <Readout lines={[
        [`n_neighbors ${nn}: ${run.nEdges} fuzzy links (${shown.length ? Math.min(shown.length, run.nEdges) : 0} drawn)`, INK],
        [`min_dist ${md}: curve a ${a.toFixed(2)}, b ${b.toFixed(2)}`, '#7c3aed'],
        [t < 4 ? 'dark = strong link, pale = weak link' : `attract along links, repel random points · loss ${lossNow.toFixed(0)}`, '#b45309'],
      ]} p={[-4.8, 2.55, 0]} />
      {t > 12.2 && <Label position={[2.7, -2.1, 0]} size={0.11} color="#b45309">{`${pc(run.pres)} of true neighbours kept`}</Label>}
    </group>
  );
}
const Poly2 = ({ b, f, color }: { b: Box; f: (x: number) => number; color: string }) => (
  <Line points={Array.from({ length: 60 }, (_, i) => { const x = (i / 59) * (b.xr[1] - b.xr[0]) + b.xr[0]; return at(b, x, f(x), 0.03) as Vec3; })} color={color} lineWidth={1.4} dashed dashSize={0.06} gapSize={0.05} />
);
export function UmapMovie() {
  const [nn, setNn] = useState<number>(15), [md, setMd] = useState<number>(0.1);
  return (
    <Movie3D key={`${nn}-${md}`} duration={UM_DUR} once camera={[0, 0, 10.6]} caption={() => `UMAP with n_neighbors ${nn}, min_dist ${md}: link neighbours, then pull linked points together`}
      controls={<>
        <Pills label="n_neighbors" opts={NNB_OPTS} value={nn as 5} set={setNn as (v: number) => void} name={(v) => `n_neighbors ${v}`} />
        <Pills label="min_dist" opts={MD_OPTS} value={md as 0} set={setMd as (v: number) => void} name={(v) => `min_dist ${v}`} />
      </>}>
      <UmapScene nn={nn} md={md} />
    </Movie3D>
  );
}
export { UM_ISLANDS_NNB, UM_ISLANDS_MD };

/* ================================================================== compare ================================================================== */
const CBX: Box[] = [-4.8, -1.55, 1.7].map((x0) => ({ x0, y0: -1.5, w: 3.1, h: 3.1, xr: [0, 1], yr: [0, 1] }));
function CompareScene({ ds }: { ds: string }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.4)), C = COMPARE.find((c) => c.ds.key === ds)!, D = DS_BY_KEY[ds];
  const maps: [string, P[], number][] = [['PCA', C.pca, C.pres.pca], ['t-SNE', C.tsne, C.pres.tsne], ['UMAP', C.umap, C.pres.umap]];
  const best = Math.max(...maps.map((m) => m[2]));
  return (
    <group>
      {maps.map(([name, pts, pr], k) => {
        const b = fitBox(CBX[k], pts);
        return (
          <group key={name}>
            <Frame b={b} title={name} />
            {pts.map((p, i) => <Dot key={i} p={at(b, p[0], p[1], 0.06) as Vec3} color={colOf(D, i)} r={0.05} s={g} />)}
            <Label position={[b.x0 + b.w / 2, -1.85, 0]} size={0.13} color={pr === best ? '#15803d' : INK}>{`${pc(pr)} neighbours kept`}</Label>
          </group>
        );
      })}
    </group>
  );
}
export function CompareMovie({ initial = 'blobs' }: { initial?: Ds['key'] }) {
  const [ds, setDs] = useState<Ds['key']>(initial);
  return (
    <Movie3D key={ds} duration={2} once onEnd={nextOnEnd(ds, startFirst<typeof ds>(DATASETS.map((d) => d.key), initial), setDs)} camera={[0, 0, 10.6]} caption={() => `${DS_BY_KEY[ds].name}: the same 90 points squeezed to 2-D three ways`}
      controls={<Pills label="Dataset" opts={DATASETS.map((d) => d.key)} value={ds} set={setDs} name={(v) => DS_BY_KEY[v].name} />}>
      <CompareScene ds={ds} />
    </Movie3D>
  );
}

