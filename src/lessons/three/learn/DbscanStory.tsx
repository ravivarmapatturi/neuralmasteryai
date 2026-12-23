/**
 * DBSCAN and HDBSCAN as ONE continuous story (dbscanStoryData.ts), like ClusterStory / KnnStory.
 *  0 118 GPS pings → 1 pings fly onto the map → 2 why k-means fails on this shape → 3 the eps circle and minPts →
 *  4 core / border / noise → 5 a cluster grows wave by wave → 6 every cluster, noise left grey → 7 a new ping.
 * Plus stand-alone movies: the eps and minPts knobs, the k-distance plot, the varying-density failure,
 * HDBSCAN core distance and mutual reachability, and HDBSCAN's tree, hierarchy and stable clusters.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, FrameClear as Frame, Pills, Poly, type Box } from './ml1Plot';
import {
  BORDER_OWNER, DB, EPS, EPS_NAME, EPS_SET, EX, EX_COUNT, GRID_RES, HDB_MCS, HV, HV_MATCH, KD, KD_ABOVE, KM, KM_MATCH, MINPTS, MP_SET,
  N, PTS, QUERY_INFO, SEED, VP, VT, V_BEST, V_DB, V_EPS, V_EPS_NAME, V_PAIR, V_SWEEP, V_EX, WAVE, WAVE_COUNT, dbscan, kdFor, type P,
} from './dbscanStoryData';

export const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', SLATE = '#64748b', RED = '#dc2626';
export const PAL = ['#2563eb', '#ea580c', '#16a34a', '#7c3aed', '#db2777', '#0891b2', '#ca8a04', '#475569'];
const CK = ['#2563eb', '#f59e0b', '#dc2626'];
export const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

export const BZ: Box = { x0: 0.4, y0: -1.9, w: 3.7, h: 3.7, xr: [-2.5, 2.5], yr: [-2.5, 2.5] };
export const zp = (p: P, z = 0.06, b: Box = BZ): Vec3 => at(b, p[0], p[1], z) as Vec3;
export const rs = (e: number, b: Box = BZ) => (e * b.w) / (b.xr[1] - b.xr[0]);
const pin = (i: number): Vec3 => [-4.6 + (i % 14) * 0.34, 1.75 - Math.floor(i / 14) * 0.4, 0];
const IDX: readonly number[] = [0, 1, 2];
const MP_NUM: readonly number[] = MP_SET;
const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;

export const Readout = ({ lines, p = [-4.8, 1.5, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
);
export const Ring = ({ p, color = INK, r = 0.14, w = 0.018 }: { p: Vec3; color?: string; r?: number; w?: number }) => (
  <mesh position={[p[0], p[1], 0.07]}><torusGeometry args={[r, w, 8, 64]} /><meshBasicMaterial color={color} /></mesh>
);
export const Disc = ({ p, r, color, op = 0.14 }: { p: Vec3; r: number; color: string; op?: number }) => (
  <mesh position={[p[0], p[1], 0.02]}><circleGeometry args={[Math.max(0.001, r), 56]} /><meshBasicMaterial color={color} transparent opacity={op} /></mesh>
);
export const Dot = ({ p, color, r = 0.07, s = 1 }: { p: Vec3; color: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={color} /></mesh>
);
export function PlotFrame({ title, b = BZ, xl = 'km east of the depot', yl = 'km north' }: { title?: string; b?: Box; xl?: string; yl?: string }) {
  return (
    <Frame b={b} title={title} xl={xl} yl={yl}>
      {[-2, -1, 0, 1, 2].map((v) => <Label key={`x${v}`} position={[at(b, v, b.yr[0])[0], b.y0 - 0.28, 0]} size={0.09} color="#64748b">{String(v)}</Label>)}
      {[-2, -1, 0, 1, 2].map((v) => <Label key={`y${v}`} position={[b.x0 - 0.08, at(b, b.xr[0], v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label>)}
    </Frame>
  );
}
function Pin({ p, dot = 0 }: { p: Vec3; dot?: number }) {
  const s = 0.26 * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.2, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.3, 0.7, 12]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
          <mesh position={[0, 0.7, 0]}><sphereGeometry args={[0.3, 12, 10]} /><meshStandardMaterial color="#94a3b8" /></mesh>
        </group>
      )}
      {dot > 0 && <mesh scale={dot} position={[0, 0, 0.02]}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color={GREY} /></mesh>}
    </group>
  );
}
const Diamond = ({ p, c, s = 1 }: { p: Vec3; c: number; s?: number }) => (
  <group position={[p[0], p[1], 0.1]} scale={s}>
    <mesh><octahedronGeometry args={[0.17]} /><meshStandardMaterial color={PAL[c % PAL.length]} /></mesh>
    <mesh><torusGeometry args={[0.23, 0.02, 8, 28]} /><meshBasicMaterial color={INK} /></mesh>
  </group>
);
export const labelColor = (l: number) => (l >= 0 ? PAL[l % PAL.length] : GREY);
const ORDER_X = PTS.map((_, i) => i).sort((a, b) => PTS[a][0] - PTS[b][0]);
const RANK = (() => { const r = new Array<number>(N).fill(0); ORDER_X.forEach((i, k) => { r[i] = k; }); return r; })();
const MAX_W = Math.max(...WAVE_COUNT);

/* ---------- the main story ---------- */
const T_WAVE = 0.45, T_WAVE2 = 0.3;
const CAPS = [
  `${N} GPS pings: two numbers each, no labels`, 'Pings become points on a map', 'k-means (k = 3) cuts straight across the crescents',
  'The eps circle and minPts decide who counts as crowded', 'Every ping is core, border or noise', 'A cluster grows from one core ping, wave by wave',
  'Every cluster grown; pings that no crowd reaches stay noise', 'A new ping: is a core ping within eps?',
];
const DUR = [2.6, 3.2, 3.6, 0.3 + 3 * 2.6 + 0.6, 5.2, 0.8 + (WAVE_COUNT[0] + 1) * T_WAVE + 1.6, 0.6 + (MAX_W + 1) * T_WAVE2 + 2.6, 9];

function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const u1 = phase === 1 ? ease(seg(t, 0.5, 2.3)) : phase > 1 ? 1 : 0;
  const plotIn = phase === 1 ? ease(seg(t, 0.2, 1.0)) : phase > 1 ? 1 : 0;
  /* phase 3: which example are we on */
  const ex = Math.max(0, Math.min(2, Math.floor((t - 0.3) / 2.6))), lt = t - 0.3 - ex * 2.6;
  const grow = phase === 3 ? ease(seg(lt, 0.2, 1.0)) : 0;
  /* phase 4 */
  const prog = phase === 4 ? ease(seg(t, 0.5, 3.8)) : 1;
  const shown = (i: number) => RANK[i] < prog * N;
  const cnt = [0, 0, 0];
  if (phase === 4) PTS.forEach((_, i) => { if (shown(i)) cnt[DB.kind[i]]++; });
  /* phase 5 and 6: waves */
  const w5 = Math.max(-1, Math.floor((t - 0.8) / T_WAVE));
  const w6 = Math.max(-1, Math.floor((t - 0.6) / T_WAVE2));
  const colorOf = (i: number): string => {
    if (phase <= 1) return GREY;
    if (phase === 2) return t > 1.1 ? PAL[KM.assign[i]] : GREY;
    if (phase === 3) return GREY;
    if (phase === 4) return shown(i) ? CK[DB.kind[i]] : GREY;
    if (phase === 5) {
      if (DB.labels[i] !== 0 || WAVE[i] < 0 || WAVE[i] > w5) return GREY;
      return WAVE[i] === w5 && (t - 0.8) % T_WAVE < T_WAVE * 0.55 ? AMB : PAL[0];
    }
    if (phase === 6) {
      const l = DB.labels[i];
      if (l < 0) return GREY;
      if (l === 0) return PAL[0];
      return WAVE[i] <= w6 ? (WAVE[i] === w6 ? AMB : PAL[l]) : GREY;
    }
    return labelColor(DB.labels[i]);
  };
  const qk = (j: number) => t - (0.4 + j * 2.6);

  return (
    <group>
      {phase >= 1 && <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.9, 0]}><PlotFrame title="each ping is one point on the map" /></group>}
      {PTS.map((p, i) => {
        if (phase === 0) return <Pin key={i} p={pin(i)} />;
        if (phase === 1) return u1 < 1 ? <Pin key={i} p={mix(pin(i), zp(p), u1)} dot={u1} /> : <Dot key={i} p={zp(p)} color={GREY} />;
        return <Dot key={i} p={zp(p)} color={colorOf(i)} s={phase === 5 && DB.labels[i] === 0 && WAVE[i] === w5 ? 1.25 : 1} />;
      })}
      {phase === 0 && <>
        <Label position={[-2.9, 2.25, 0]} size={0.14} color={INK}>{`${N} pings from delivery bikes`}</Label>
        <Readout p={[-4.8, -1.75, 0]} lines={[
          [`ping 1: ${PTS[0][0].toFixed(1)} km east, ${PTS[0][1].toFixed(1)} km north`, INK], [`ping 2: ${PTS[1][0].toFixed(1)} km east, ${PTS[1][1].toFixed(1)} km north`, INK],
          ['no labels, no road names, no "right answer" column', SLATE],
        ]} />
      </>}
      {phase === 1 && u1 > 0.5 && <Readout lines={[['x = km east, y = km north', INK], ['grey = no group known yet', SLATE], ['a person sees 3 crowds and a few strays', '#b45309']]} />}
      {phase === 2 && <>
        {KM.cent.map((c, ci) => <Diamond key={ci} p={zp(c)} c={ci} s={ease(seg(t, 1.1, 1.8))} />)}
        <Readout lines={t > 1.1 ? [
          ['k-means with k = 3', INK], [`match with the real groups: ${pct(KM_MATCH)}`, RED],
          [`it must colour all ${N} pings, strays too`, SLATE], ['straight cuts across both crescents', '#b45309'],
        ] : [['k-means: needs k, finds round blobs', INK]]} />
      </>}
      {phase === 3 && <>
        {(() => {
          const i = EX[ex], c = zp(PTS[i]), inside = DB.nb[i], r = rs(EPS) * grow;
          return (
            <group>
              <Disc p={c} r={r} color={AMB} />
              <Ring p={c} r={r} color={AMB} w={0.02} />
              <Dot p={zp(PTS[i], 0.09)} color={INK} r={0.09} />
              {grow > 0.95 && inside.map((j) => <Ring key={j} p={zp(PTS[j])} r={0.1} color={INK} w={0.014} />)}
              {ex === 1 && lt > 1.5 && <Line points={[zp(PTS[i], 0.09), zp(PTS[BORDER_OWNER], 0.09)]} color={CK[0]} lineWidth={2.4} />}
              {ex === 1 && lt > 1.5 && <Ring p={zp(PTS[BORDER_OWNER])} r={0.15} color={CK[0]} w={0.022} />}
            </group>
          );
        })()}
        <Readout lines={[
          [`eps = ${EPS} km, minPts = ${MINPTS}`, INK],
          [`example ${ex + 1} of 3: the circle holds ${grow > 0.95 ? EX_COUNT[ex] : '...'} pings`, '#b45309'],
          ...(lt > 1.5 ? ([[ex === 0 ? `${EX_COUNT[0]} ≥ ${MINPTS}: crowded, so a core ping` : ex === 1 ? `${EX_COUNT[1]} < ${MINPTS}: not core, but a core ping is inside` : `${EX_COUNT[2]} < ${MINPTS}, and no core ping inside`, ex === 0 ? CK[0] : ex === 1 ? CK[1] : CK[2]],
            [ex === 0 ? 'inside the crowd' : ex === 1 ? 'so it is a border ping' : 'so it is noise', SLATE]] as [string, string][]) : []),
        ]} />
        <Label position={[-2.6, -1.9, 0]} size={0.11} color={SLATE}>the ping itself counts toward minPts</Label>
      </>}
      {phase === 4 && <Readout lines={[
        [`core: ${cnt[0]}`, CK[0]], [`border: ${cnt[1]}`, '#b45309'], [`noise: ${cnt[2]}`, CK[2]],
        ['core = crowded (≥ minPts within eps)', SLATE], ['border = not crowded, but near a core', SLATE], ['noise = neither', SLATE],
        ...(prog >= 1 ? ([[`${cnt[0] + cnt[1] + cnt[2]} pings classified`, INK]] as [string, string][]) : []),
      ]} />}
      {phase === 5 && <>
        {t > 0.2 && t < 1.0 && <Disc p={zp(PTS[SEED[0]])} r={rs(EPS) * ease(seg(t, 0.2, 0.8))} color={AMB} />}
        <Ring p={zp(PTS[SEED[0]])} r={0.16} color={INK} w={0.024} />
        {PTS.map((_, i) => (DB.labels[i] === 0 && WAVE[i] === w5 && DB.core[i] && w5 >= 0 ? <Ring key={i} p={zp(PTS[i])} r={rs(EPS)} color={AMB} w={0.01} /> : null))}
        <Readout lines={[
          ['start at one core ping (ringed)', INK],
          [w5 < 0 ? 'wave 0 is just the start' : `wave ${w5}: ${PTS.filter((_, i) => DB.labels[i] === 0 && WAVE[i] === w5).length} new ping(s) reached`, '#b45309'],
          [`reached so far: ${PTS.filter((_, i) => DB.labels[i] === 0 && WAVE[i] >= 0 && WAVE[i] <= Math.max(0, w5)).length}`, PAL[0]],
          ['core pings pass the wave on; border pings stop it', SLATE],
          ...(w5 >= WAVE_COUNT[0] ? ([['no new pings: this cluster is finished', INK]] as [string, string][]) : []),
        ]} />
      </>}
      {phase === 6 && <Readout lines={[
        [`${DB.k} clusters`, INK],
        ...Array.from({ length: DB.k }, (_, c) => [`cluster ${c + 1}: ${DB.labels.filter((l) => l === c).length} pings`, PAL[c]] as [string, string]),
        ...(t > 0.6 + (MAX_W + 1) * T_WAVE2 ? ([[`noise: ${DB.nNoise} pings (grey)`, SLATE], [`match with the real groups: ${pct(DB.match)}`, INK]] as [string, string][]) : []),
      ]} />}
      {phase === 6 && t > 0.6 + (MAX_W + 1) * T_WAVE2 && PTS.map((p, i) => (DB.labels[i] < 0 ? <Ring key={i} p={zp(p)} r={0.12} color={SLATE} w={0.012} /> : null))}
      {phase === 7 && <>
        {QUERY_INFO.map((q, j) => {
          const u = ease(seg(qk(j), 0, 0.8)), line = seg(qk(j), 0.9, 1.5), verdict = qk(j) > 1.6;
          if (qk(j) < 0) return null;
          const qp = zp(q.q), top: Vec3 = [qp[0], 2.3, 0.1];
          return (
            <group key={j}>
              <mesh position={mix(top, [qp[0], qp[1], 0.1], u)}><octahedronGeometry args={[0.15]} /><meshStandardMaterial color={verdict ? (q.label >= 0 ? PAL[q.label] : SLATE) : AMB} /></mesh>
              {line > 0 && <Ring p={qp} r={rs(EPS)} color={AMB} w={0.01} />}
              {line > 0 && <Line points={[zp(q.q, 0.1), mix(zp(q.q, 0.1), zp(PTS[q.core], 0.1), line)]} color={q.d <= EPS ? PAL[Math.max(0, q.label)] : SLATE} lineWidth={2.4} />}
              {verdict && <Label position={[qp[0] + 0.1, qp[1] - 0.32, 0.12]} size={0.1} color={INK}>{`${j + 1}`}</Label>}
            </group>
          );
        })}
        <Readout lines={[
          [`rule: nearest core ping within eps = ${EPS} km?`, INK],
          ...QUERY_INFO.flatMap((q, j) => (qk(j) > 1.6 ? [[`new ping ${j + 1}: nearest core ${f2(q.d)} km → ${q.label >= 0 ? `cluster ${q.label + 1}` : 'noise'}`, q.label >= 0 ? PAL[q.label] : SLATE] as [string, string]] : [])),
        ]} />
      </>}
    </group>
  );
}

export function DbscanStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- the two knobs ---------- */
function ParamScene({ ei, mi }: { ei: number; mi: number }) {
  const t = useSceneTime(), r = GRID_RES[ei][mi], reveal = t > 0.5, e = EPS_SET[ei];
  return (
    <group>
      <PlotFrame title={`eps = ${e} km, minPts = ${MP_SET[mi]}`} />
      {PTS.map((p, i) => <Dot key={i} p={zp(p)} color={reveal ? labelColor(r.labels[i]) : GREY} />)}
      {reveal && PTS.map((p, i) => (r.labels[i] < 0 ? <Ring key={i} p={zp(p)} r={0.11} color={SLATE} w={0.01} /> : null))}
      <Ring p={[-4.1, -1.5, 0]} r={rs(e)} color={AMB} w={0.02} />
      <Label position={[-3.3, -1.5, 0]} size={0.11} color={SLATE} anchorX="left">this is eps on the map</Label>
      <Readout lines={[
        [`clusters found: ${r.k}`, INK], [`pings called noise: ${r.nNoise} of ${N}`, SLATE], [`match with the real groups: ${pct(r.match)}`, r.match > 0.9 ? '#16a34a' : RED],
        [`core ${r.nCore} · border ${r.nBorder}`, SLATE],
      ]} />
      <Readout p={[-4.8, 0.05, 0]} lines={[
        ['clusters / noise for every pair of knobs', '#334155'],
        ...EPS_SET.map((ee, a) => [`eps ${ee}: ${MP_SET.map((m, b) => `${m}→${GRID_RES[a][b].k}/${GRID_RES[a][b].nNoise}`).join('   ')}`, a === ei ? INK : SLATE] as [string, string]),
        [`(minPts → clusters / noise)`, SLATE],
      ]} />
    </group>
  );
}
export function ParamMovie() {
  const [ei, setE] = useState(1), [mi, setM] = useState(1);
  return (
    <Movie3D key={`${ei}${mi}`} duration={1.8} once camera={[0, 0, 10.6]}
      caption={() => (ei === 0 ? 'eps too small: only the tightest spots are crowded' : ei === 2 ? 'eps too large: the crowds touch and everything chains into one' : mi === 0 ? 'minPts = 3: easy to be a core ping, more strays join in' : mi === 2 ? 'minPts = 12: almost nothing is crowded enough' : 'About right: three crowds, strays left alone')}
      controls={<>
        <Pills label="eps" opts={IDX} value={ei} set={setE} name={(v) => `eps ${EPS_SET[v]} (${EPS_NAME[v]})`} />
        <Pills label="minPts" opts={IDX} value={mi} set={setM} name={(v) => `minPts ${MP_SET[v]}`} />
      </>}>
      <ParamScene ei={ei} mi={mi} />
    </Movie3D>
  );
}

/* ---------- k-distance plot ---------- */
const KB: Box = { x0: -4.7, y0: -1.2, w: 3.6, h: 2.8, xr: [0, N], yr: [0, 2] };
function KDScene({ m }: { m: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.8)), K = kdFor(m);
  const n = Math.max(2, Math.floor(g * N));
  return (
    <group>
      <PlotFrame title="red pings sit above the elbow" />
      {PTS.map((p, i) => <Dot key={i} p={zp(p)} color={K.kd[i] > K.elbow ? RED : '#2563eb'} />)}
      <Frame b={KB} title={`distance to the ${m}th nearest ping (itself is 1st)`} xl="pings, sorted by that distance" yl="km">
        {[0, 0.5, 1, 1.5].map((v) => <Label key={v} position={[KB.x0 - 0.08, at(KB, 0, v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label>)}
      </Frame>
      <Poly b={KB} xy={K.sorted.slice(0, n).map((y, i) => [i, y] as [number, number])} color="#7c3aed" width={2.6} />
      {g > 0.95 && <>
        <Line points={[at(KB, 0, K.elbow, 0.05), at(KB, K.elbowIdx, K.elbow, 0.05)]} color={AMB} lineWidth={2} dashed dashSize={0.08} gapSize={0.05} />
        <Line points={[at(KB, K.elbowIdx, 0, 0.05), at(KB, K.elbowIdx, K.elbow, 0.05)]} color={AMB} lineWidth={2} dashed dashSize={0.08} gapSize={0.05} />
        <Dot p={at(KB, K.elbowIdx, K.elbow, 0.08) as Vec3} color={AMB} r={0.1} />
        <Label position={[KB.x0 + 0.1, at(KB, 0, K.elbow)[1] + 0.2, 0.1]} size={0.12} color="#b45309" anchorX="left">{`elbow: eps ≈ ${f2(K.elbow)} km`}</Label>
      </>}
      <Label position={[-2.9, -2.8, 0]} size={0.12} color={INK}>{`minPts = ${m}: ${KD_ABOVE(m)} of ${N} pings lie above the elbow`}</Label>
    </group>
  );
}
export function KDistMovie() {
  const [m, setM] = useState<number>(MINPTS);
  return (
    <Movie3D key={m} duration={2.4} once onEnd={nextOnEnd(m, startFirst<typeof m>(MP_NUM, MINPTS), setM)} camera={[0, 0, 10.6]} caption={() => `Crowded pings give a flat curve, strays the steep end (minPts = ${m})`}
      controls={<Pills label="minPts" opts={MP_NUM} value={m} set={setM} name={(v) => `minPts ${v}`} />}>
      <KDScene m={m} />
    </Movie3D>
  );
}
export const KD_DATA = KD;

/* ---------- varying density ---------- */
function VaryScene({ i }: { i: number }) {
  const t = useSceneTime(), r = V_DB[i], reveal = t > 0.5;
  return (
    <group>
      <PlotFrame title="two tight groups and one spread-out group" />
      {VP.map((p, k) => <Dot key={k} p={zp(p)} color={reveal ? labelColor(r.labels[k]) : GREY} />)}
      {reveal && VP.map((p, k) => (r.labels[k] < 0 ? <Ring key={k} p={zp(p)} r={0.11} color={SLATE} w={0.01} /> : null))}
      <Ring p={[-4.1, -1.5, 0]} r={rs(V_EPS[i])} color={AMB} w={0.02} />
      <Label position={[-3.3, -1.5, 0]} size={0.11} color={SLATE} anchorX="left">this is eps on the map</Label>
      <Readout lines={[
        [`eps = ${V_EPS[i]} km, minPts = ${MINPTS}`, INK], [`clusters found: ${r.k} (real: 3)`, INK], [`pings called noise: ${r.nNoise}`, SLATE],
        [`match with the real groups: ${pct(r.match)}`, r.match > 0.9 ? '#16a34a' : RED],
        [`best single eps in a sweep: ${V_BEST.eps} gives ${pct(V_BEST.match)}`, '#b45309'],
      ]} />
    </group>
  );
}
export function VaryMovie() {
  const [i, setI] = useState(0);
  return (
    <Movie3D key={i} duration={1.8} once onEnd={nextOnEnd(i, startFirst<typeof i>(IDX, 0), setI)} camera={[0, 0, 10.6]}
      caption={() => (i === 0 ? 'Small eps keeps the tight groups apart but shreds the spread-out one' : i === 1 ? 'Middle eps: the two tight groups start to merge' : 'Large eps: the tight groups merge, strays join the spread-out group')}
      controls={<Pills label="eps" opts={IDX} value={i} set={setI} name={(v) => `${V_EPS_NAME[v]} ${V_EPS[v]}`} />}>
      <VaryScene i={i} />
    </Movie3D>
  );
}

/* ---------- HDBSCAN: core distance and mutual reachability ---------- */
const coreCol = (v: number) => {
  const u = Math.min(1, v / 0.6);
  const a = [37, 99, 235], b = [251, 146, 60];
  return `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`;
};
function MrdScene({ mode }: { mode: 'core' | 'mr' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.5));
  return (
    <group>
      <PlotFrame title={mode === 'core' ? 'colour = core distance (blue small, orange large)' : 'two pairs of pings'} />
      {VP.map((p, k) => <Dot key={k} p={zp(p)} color={mode === 'core' ? coreCol(HV.core[k]) : GREY} />)}
      {mode === 'core' && V_EX.map((k, j) => (
        <group key={k}>
          <Disc p={zp(VP[k])} r={rs(HV.core[k]) * g} color={AMB} />
          <Ring p={zp(VP[k])} r={rs(HV.core[k]) * g} color={AMB} w={0.016} />
          <Dot p={zp(VP[k], 0.09)} color={INK} r={0.09} />
          {g > 0.95 && <Label position={[zp(VP[k])[0] + 0.12, zp(VP[k])[1] + rs(HV.core[k]) + 0.16, 0.1]} size={0.11} color={INK} anchorX="left">{`${j === 0 ? 'tight group' : 'spread group'}: ${f2(HV.core[k])}`}</Label>}
        </group>
      ))}
      {mode === 'mr' && V_PAIR.map((pr, j) => (
        <group key={j}>
          <Line points={[zp(VP[pr.a], 0.1), mix(zp(VP[pr.a], 0.1), zp(VP[pr.b], 0.1), g)]} color={j === 0 ? '#16a34a' : '#7c3aed'} lineWidth={3} />
          <Dot p={zp(VP[pr.a], 0.09)} color={INK} r={0.09} /><Dot p={zp(VP[pr.b], 0.09)} color={INK} r={0.09} />
          <Ring p={zp(VP[pr.a])} r={rs(pr.ca) * g} color={AMB} w={0.012} /><Ring p={zp(VP[pr.b])} r={rs(pr.cb) * g} color={AMB} w={0.012} />
        </group>
      ))}
      {mode === 'core' ? <Readout lines={[
        ['core distance of a ping:', INK], [`the distance to its ${MINPTS}th nearest ping`, INK], ['(itself counts as the 1st)', SLATE],
        [`tight groups: about ${f2(HV.core.filter((_, k) => VT[k] < 2 && VT[k] >= 0).reduce((s, v) => s + v, 0) / VT.filter((v) => v >= 0 && v < 2).length)} km`, '#1d4ed8'],
        [`spread group: about ${f2(HV.core.filter((_, k) => VT[k] === 2).reduce((s, v) => s + v, 0) / VT.filter((v) => v === 2).length)} km`, '#b45309'],
        ['each ping carries its own density scale', SLATE],
      ]} /> : <Readout lines={[
        ['mutual reachability of two pings:', INK], ['the largest of 3 numbers', INK],
        ['green pair (tight group)', '#16a34a'], [`  distance ${f2(V_PAIR[0].d)} · cores ${f2(V_PAIR[0].ca)}, ${f2(V_PAIR[0].cb)}`, SLATE], [`  → ${f2(V_PAIR[0].mr)}  (the distance wins)`, '#16a34a'],
        ['violet pair (spread group)', '#7c3aed'], [`  distance ${f2(V_PAIR[1].d)} · cores ${f2(V_PAIR[1].ca)}, ${f2(V_PAIR[1].cb)}`, SLATE], [`  → ${f2(V_PAIR[1].mr)}  (a core distance wins)`, '#7c3aed'],
      ]} />}
    </group>
  );
}
export function MrdMovie() {
  const [m, setM] = useState<'core' | 'mr'>('core');
  return (
    <Movie3D key={m} duration={2.2} once onEnd={nextOnEnd(m, startFirst<typeof m>(['core', 'mr'], 'core'), setM)} camera={[0, 0, 10.6]} caption={() => (m === 'core' ? 'Core distance: how far a ping must reach to find its crowd' : 'Mutual reachability: close pings in a thin area are pushed apart')}
      controls={<Pills label="Step" opts={['core', 'mr']} value={m} set={setM} name={(v) => (v === 'core' ? 'core distance' : 'mutual reachability')} />}>
      <MrdScene mode={m} />
    </Movie3D>
  );
}

/* ---------- HDBSCAN: tree, condensed hierarchy, stable clusters ---------- */
const HP: Box = { x0: -4.8, y0: -1.75, w: 3.5, h: 3.5, xr: [-2.5, 2.5], yr: [-2.5, 2.5] };
const CL = HV.cl;
const CTOP = HV.maxW * 1.05;
const TB: Box = { x0: 0.25, y0: -1.75, w: 4.55, h: 3.5, xr: [-0.5, 3.5], yr: [0, CTOP] };
const cx = new Map<number, number>();
(() => {
  const leaf: number[] = [];
  const walk = (id: number) => { if (!CL[id].children.length) leaf.push(id); else CL[id].children.forEach(walk); };
  walk(0);
  leaf.forEach((id, i) => cx.set(id, i));
  for (let id = CL.length - 1; id >= 0; id--) if (CL[id].children.length) cx.set(id, CL[id].children.reduce((s, k) => s + cx.get(k)!, 0) / CL[id].children.length);
})();
const topD = (id: number) => (id === 0 ? HV.maxW : 1 / CL[id].birth);
const botD = (id: number) => (CL[id].children.length ? 1 / CL[id].split : 1 / Math.max(...CL[id].fell.map((p) => HV.chains[p][HV.chains[p].length - 1].leave)));
const selIdx = (id: number) => HV.selected.indexOf(id);
/* DBSCAN labels at the best single eps, for the comparison picture */
const bestSweepLabels = dbscan(VP, V_BEST.eps, MINPTS).labels;
const HMODES = ['mst', 'cond', 'stable', 'db'] as const;
type HMode = (typeof HMODES)[number];
const HNAME: Record<HMode, string> = { mst: 'nearest-link tree', cond: 'condensed hierarchy', stable: 'stable clusters', db: 'best single-eps DBSCAN' };
const WB: Box = { x0: 0.25, y0: -1.75, w: 4.55, h: 3.5, xr: [0, HV.edges.length], yr: [0, CTOP] };
const MB: Box = { x0: 0.25, y0: -1.75, w: 4.55, h: 3.5, xr: [0.05, 1.2], yr: [0, 1.05] };

function HierScene({ mode }: { mode: HMode }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.3, 3.0));
  const sweep = HV.maxW * (1 - g);
  const treeLines = (clip: number, label: boolean) => CL.map((c) => {
    const x = cx.get(c.id)!, top = topD(c.id), bot = botD(c.id);
    if (top < clip) return null;
    const end = Math.max(bot, clip), col = selIdx(c.id) >= 0 && mode === 'stable' ? PAL[selIdx(c.id)] : mode === 'stable' ? '#94a3b8' : '#475569';
    const hs = c.children.length && 1 / c.split >= clip ? [at(TB, cx.get(c.children[0])!, 1 / c.split, 0.05), at(TB, cx.get(c.children[1])!, 1 / c.split, 0.05)] as Vec3[] : null;
    return (
      <group key={c.id}>
        <Line points={[at(TB, x, top, 0.05), at(TB, x, end, 0.05)] as Vec3[]} color={col} lineWidth={Math.min(11, 1.6 + c.size / 11)} />
        {hs && <Line points={hs} color="#475569" lineWidth={1.6} />}
        {label && <Label position={[at(TB, x, 0)[0] + 0.12, at(TB, 0, (top + end) / 2)[1], 0.1]} size={0.09} color={INK} anchorX="left">{`${c.size} pings · stability ${c.stab.toFixed(0)}`}</Label>}
      </group>
    );
  });
  const showN = Math.max(1, Math.floor(g * HV.sorted.length));
  const labels = mode === 'stable' ? HV.labels : null;
  const sweepCols = (k: number) => { const c = HV.clusterAt(k, Math.max(sweep, 1e-6)); return c === null ? '#cbd5e1' : c === 0 ? GREY : PAL[c % PAL.length]; };
  return (
    <group>
      <PlotFrame b={HP} title={mode === 'mst' ? 'pings joined by the lightest links' : mode === 'cond' ? 'colour = the group a ping is in at this scale' : mode === 'stable' ? 'HDBSCAN result (grey = noise)' : 'best single-eps DBSCAN (grey = noise)'} />
      {VP.map((p, k) => <Dot key={k} p={zp(p, 0.06, HP)} color={mode === 'mst' ? '#64748b' : mode === 'cond' ? sweepCols(k) : mode === 'stable' ? labelColor(labels![k]) : labelColor(bestSweepLabels[k])} />)}
      {mode === 'mst' && HV.sorted.slice(0, showN).map((e, i) => (
        <Line key={i} points={[zp(VP[e.a], 0.04, HP), zp(VP[e.b], 0.04, HP)]} color={e.w > HV.maxW * 0.45 ? RED : '#7c3aed'} lineWidth={e.w > HV.maxW * 0.45 ? 3 : 1.4} />
      ))}
      {mode === 'mst' && <>
        <Frame b={WB} title="link lengths, lightest first" xl="links added so far" yl="mutual reachability (km)" />
        <Poly b={WB} xy={HV.sorted.slice(0, showN).map((e, i) => [i, e.w] as [number, number])} color="#7c3aed" width={2.4} />
        <Label position={[0.5, -2.85, 0]} size={0.12} color={INK} anchorX="left">{`${showN} of ${HV.edges.length} links drawn · the long red ones bridge separate groups`}</Label>
      </>}
      {(mode === 'cond' || mode === 'stable') && <>
        <Frame b={TB} title={mode === 'cond' ? 'condensed hierarchy: scale shrinks downward' : 'which clusters survive'} xl="" yl="distance scale (km)">
          {[0, 0.5, 1, 1.5, 2].filter((v) => v < CTOP).map((v) => <Label key={v} position={[TB.x0 - 0.08, at(TB, 0, v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{String(v)}</Label>)}
        </Frame>
        {treeLines(mode === 'cond' ? sweep : 0, mode === 'stable')}
        {mode === 'cond' && <Line points={[at(TB, -0.5, sweep, 0.08), at(TB, 3.5, sweep, 0.08)] as Vec3[]} color={RED} lineWidth={2} dashed dashSize={0.1} gapSize={0.07} />}
        {mode === 'cond' && <Label position={[0.5, -2.85, 0]} size={0.12} color={INK} anchorX="left">{`scale ${f2(sweep)} km: ${new Set(VP.map((_, k) => HV.clusterAt(k, Math.max(sweep, 1e-6))).filter((c) => c !== null)).size} group(s) alive`}</Label>}
        {mode === 'stable' && <Label position={[0.5, -2.85, 0]} size={0.12} color={INK} anchorX="left">{`kept ${HV.k} clusters · match ${pct(HV_MATCH)} · noise ${HV.nNoise}`}</Label>}
      </>}
      {mode === 'db' && <>
        <Frame b={MB} title="DBSCAN match for every single eps" xl="eps (km)" yl="match with real groups">
          {[0.25, 0.5, 0.75, 1].map((v) => <Label key={v} position={[MB.x0 - 0.08, at(MB, 0.05, v)[1], 0]} size={0.09} color="#64748b" anchorX="right">{f2(v)}</Label>)}
          {[0.2, 0.6, 1.0].map((v) => <Label key={v} position={[at(MB, v, 0)[0], MB.y0 - 0.1, 0]} size={0.09} color="#64748b">{String(v)}</Label>)}
        </Frame>
        <Poly b={MB} xy={V_SWEEP.map((s) => [s.eps, s.match] as [number, number])} color="#ea580c" width={2.4} />
        <Line points={[at(MB, 0.05, HV_MATCH, 0.06), at(MB, 1.2, HV_MATCH, 0.06)] as Vec3[]} color="#16a34a" lineWidth={2.2} dashed dashSize={0.1} gapSize={0.06} />
        <Label position={[at(MB, 0.1, HV_MATCH)[0], at(MB, 0.1, HV_MATCH)[1] - 0.2, 0.1]} size={0.11} color="#16a34a" anchorX="left">{`HDBSCAN: ${pct(HV_MATCH)}`}</Label>
        <Dot p={at(MB, V_BEST.eps, V_BEST.match, 0.08) as Vec3} color={AMB} r={0.09} />
        <Label position={[at(MB, V_BEST.eps, V_BEST.match)[0] + 0.15, at(MB, V_BEST.eps, V_BEST.match)[1] - 0.25, 0.1]} size={0.11} color="#b45309" anchorX="left">{`best eps ${V_BEST.eps}: ${pct(V_BEST.match)}`}</Label>
      </>}
      <Label position={[-3.05, -2.85, 0]} size={0.12} color={INK}>{mode === 'db' ? `best single eps ${V_BEST.eps} km, minPts ${MINPTS}` : `min cluster size ${HDB_MCS}, minPts ${MINPTS}`}</Label>
    </group>
  );
}
export function HierMovie() {
  const [m, setM] = useState<HMode>('mst');
  return (
    <Movie3D key={m} duration={3.6} once onEnd={nextOnEnd(m, startFirst<typeof m>(HMODES, 'mst'), setM)} camera={[0, 0, 10.6]}
      caption={() => (m === 'mst' ? 'Link every ping by its lightest mutual-reachability links' : m === 'cond' ? 'Lower the scale: groups split, small bits fall off as noise' : m === 'stable' ? 'Keep the clusters that stayed alive over the widest range of scales' : 'The best a single eps can do on this data')}
      controls={<Pills label="Step" opts={HMODES} value={m} set={setM} name={(v) => HNAME[v]} />}>
      <HierScene mode={m} />
    </Movie3D>
  );
}
