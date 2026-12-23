/**
 * Linear-algebra story movies, part 1: vectors, add/scale, dot product, cosine, norms, a matrix as a move of the plane,
 * composition, a neural layer. All numbers come from linalgStoryData.ts. The six houses A-F are carried through every movie.
 */
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { DataCard } from '../iso';
import { Label } from '../parts';
import { Pills } from './ml1Plot';
import { CycleMovie, StepCard } from './HandKit';
import { Arrow, BOX, COL, Fill, GridM, P, Path, Plane, Pt, Seg, YR } from './LinAlgKit';
import { mul } from './MsrLinAlgMath';
import {
  ADD, COMPOSE, COS, COS_BY_COS, COS_BY_DOT, DIST_BD, DOTS, EXT, H, HOUSES, LAYER, NORMS, QUERY, TRANS, VEC, ballPts, lerpM, matAt, matMul, tf, I2,
  type M2, type PKey, type TKey, type V2,
} from './linalgStoryData';

export const fn = (v: number) => (Math.abs(v) < 0.005 ? '0' : Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : Math.abs(v * 2 - Math.round(v * 2)) < 0.005 ? v.toFixed(1) : v.toFixed(2));
export const fv = (v: V2) => `(${fn(v[0])}, ${fn(v[1])})`;
export const sg = (v: number) => (v < 0 ? '−' : '+');
export const fm = (M: M2) => `[${fn(M[0][0])} ${fn(M[0][1])}; ${fn(M[1][0])} ${fn(M[1][1])}]`;
const CAM: [number, number, number] = [0, 0, 7.9];
const CARD_X = 3.3;

/** the six houses as dots with their letters, optionally pushed through a map */
export function Houses({ map, dim = false, ids, color = COL.blu, labels = true }: { map?: (v: V2, id: string) => V2; dim?: boolean; ids?: string[]; color?: string; labels?: boolean }) {
  return (
    <group>
      {HOUSES.filter((h) => !ids || ids.includes(h.id)).map((h) => <Pt key={h.id} v={map ? map(h.v, h.id) : h.v} color={dim ? '#94a3b8' : color} label={labels ? h.id : undefined} r={dim ? 0.06 : 0.075} />)}
    </group>
  );
}

/* ================= 1. a house is an arrow ================= */
function VectorScene({ id }: { id: string }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.2)), ar = ease(seg(t, 1.4, 2.6)), wk = ease(seg(t, 2.8, 4.0));
  const hv = VEC.find((v) => v.id === id)!, [x, y] = hv.v;
  return (
    <group>
      <Plane title="each house is an arrow from the origin" xl={'size'} yl={'rooms'}>
        {HOUSES.map((h) => <Arrow key={h.id} to={[h.v[0] * ar, h.v[1] * ar]} color={h.id === id ? COL.org : '#cbd5e1'} width={h.id === id ? 3.4 : 1.6} />)}
        {HOUSES.map((h) => <Pt key={h.id} v={[h.v[0] * g, h.v[1] * g]} color={h.id === id ? COL.org : COL.blu} label={g > 0.9 ? h.id : undefined} lc={h.id === id ? COL.org : COL.blu} />)}
        <Seg a={[0, 0]} b={[x * wk, 0]} color={COL.red} width={3} dashed z={0.08} />
        <Seg a={[x, 0]} b={[x, y * wk]} color={COL.grn} width={3} dashed z={0.08} />
        {wk > 0.9 && <Label position={[P([x / 2, 0])[0], P([0, 0])[1] - 0.3, 0.1]} size={0.13} color={COL.red}>{`${x} steps right`}</Label>}
        {wk > 0.9 && <Label position={[P([x, y / 2])[0] + 0.55, P([x, y / 2])[1], 0.1]} size={0.13} color={COL.grn}>{`${y} up`}</Label>}
      </Plane>
      <DataCard position={[CARD_X, 0.7, 0]} title="the data table" tone="slate" rows={[0, 1, 2].map((r) => [r, r + 3].map((i) => `${HOUSES[i].id} = (${HOUSES[i].v[0]}, ${HOUSES[i].v[1]})`).join('    ')).concat('(size, rooms) per house')} />
      <DataCard position={[CARD_X, -1.65, 0]} title={`house ${id} as a vector`} tone="amber" rows={[`${id} = ${fv(hv.v)}`, `length √(${x}² + ${y}²) = ${fn(hv.len)}`, `direction ${fn(hv.ang)}° above the size axis`]} />
    </group>
  );
}
export function VectorsStoryMovie() {
  const [id, setId] = useState('D');
  return (
    <Movie3D key={id} duration={4.6} once camera={CAM} caption={() => `House ${id} is the arrow (${H(id)[0]}, ${H(id)[1]})`}
      controls={<Pills label="House" opts={HOUSES.map((h) => h.id)} value={id} set={setId} name={(v) => `house ${v}`} />}>
      <VectorScene id={id} />
    </Movie3D>
  );
}

/* ================= 2. add, scale, average ================= */
type AddKey = 'add' | 'scale' | 'mean';
function AddScene({ k }: { k: AddKey }) {
  const t = useSceneTime(), B = H('B');
  const sl = ease(seg(t, 0.8, 2.0)), su = ease(seg(t, 2.2, 3.0));
  return (
    <group>
      <Plane title={k === 'add' ? 'add: tip to tail' : k === 'scale' ? 'scale: stretch the arrow' : 'average of the six arrows'}>
        {k !== 'mean' && <Houses dim labels={false} />}
        {k === 'add' && (
          <group>
            <Arrow to={B} color={COL.blu} label="B" labelAt={0.5} />
            <Arrow from={[B[0] * sl, B[1] * sl]} to={[B[0] * sl + EXT[0], B[1] * sl + EXT[1]]} color={COL.org} label="+ (1, 1)" labelAt={0.5} side={-1} />
            {su > 0 && <Arrow to={[ADD.sum[0] * su, ADD.sum[1] * su]} color={COL.vio} width={3.6} label={su > 0.9 ? `= ${ADD.sumId}` : undefined} labelAt={1.12} side={1} />}
          </group>
        )}
        {k === 'scale' && (
          <group>
            <Arrow to={[B[0] * (1 + su), B[1] * (1 + su)]} color={COL.vio} width={3.6} label={su > 0.9 ? `2B = ${ADD.dblId}` : undefined} labelAt={0.7} />
            <Arrow to={B} color={COL.blu} label="B" labelAt={0.5} side={-1} />
            <Arrow to={[-B[0] * sl, -B[1] * sl]} color={COL.red} width={2.4} label={sl > 0.9 ? '−B (flipped)' : undefined} labelAt={0.6} />
          </group>
        )}
        {k === 'mean' && (
          <group>
            <Houses />
            {HOUSES.map((h) => <Seg key={h.id} a={h.v} b={[lerp(h.v[0], ADD.mean[0], sl), lerp(h.v[1], ADD.mean[1], sl)]} color="#cbd5e1" width={1.2} dashed z={0.05} />)}
            {sl > 0.5 && <Pt v={ADD.mean} color={COL.red} r={0.11} label="average" lc={COL.red} dy={-0.3} dx={0.1} size={0.14} />}
          </group>
        )}
      </Plane>
      <StepCard from={1.0} gap={0.8} position={[CARD_X, 0.7, 0]} tone={k === 'add' ? 'violet' : k === 'scale' ? 'amber' : 'rose'}
        title={k === 'add' ? 'add: entry by entry' : k === 'scale' ? 'scale: every entry' : 'average = sum ÷ 6'}
        rows={k === 'add' ? [`B + ext = (${B[0]}+${EXT[0]}, ${B[1]}+${EXT[1]})`, `        = ${fv(ADD.sum)} = house ${ADD.sumId}`, 'one more room and one', 'more size unit']
          : k === 'scale' ? [`2B = (2·${B[0]}, 2·${B[1]}) = ${fv(ADD.dbl)}`, `that is house ${ADD.dblId}`, 'same direction, twice as long', '−B points the opposite way']
            : [`sum  = ${fv(ADD.total)}`, `÷ 6  = ${fv(ADD.mean)}`, 'the "average house" is the', 'centre of the six arrow tips']} />
    </group>
  );
}
export function AddScaleMovie() {
  const [k, setK] = useState<AddKey>('add');
  return (
    <Movie3D key={k} duration={3.6} once onEnd={() => { if (k !== 'mean') setTimeout(() => setK((cur) => (cur === k ? (k === 'add' ? 'scale' : 'mean') : cur)), 1500); }} camera={CAM} caption={() => (k === 'add' ? 'Add: place one arrow at the tip of the other' : k === 'scale' ? 'Scale: multiply every entry by one number' : 'The average of arrows is an arrow')}
      controls={<Pills label="Operation" opts={['add', 'scale', 'mean'] as const} value={k} set={setK} name={(v) => (v === 'add' ? 'add' : v === 'scale' ? 'scale' : 'average')} />}>
      <AddScene k={k} />
    </Movie3D>
  );
}

/* ================= 3. dot product: four short scenes on one house ================= */
type DotKey = 'calc' | 'shadow' | 'angle' | 'all';
const DOT_W = DOTS.find((q) => q.key === 'both')!;
const DOT_D = DOT_W.rows.find((r) => r.id === 'F')!; // F sits well off the line of w, so its shadow is easy to see
const C_SIZE = COL.blu, C_ROOM = COL.teal;
const sp = (c: string, t: string) => <span style={{ color: c, fontWeight: 700 }}>{t}</span>;

/** scene 1: multiply matching entries, then add (with the two products drawn as stacked bars) */
function DotCalcScene() {
  const t = useSceneTime();
  const w = DOT_W.w, D = DOT_D.v;
  const p1 = w[0] * D[0], p2 = w[1] * D[1], tot = p1 + p2;
  const a = ease(seg(t, 0.2, 1.0)), s1 = ease(seg(t, 1.3, 2.2)), s2 = ease(seg(t, 2.4, 3.3)), s3 = ease(seg(t, 3.6, 4.4));
  const BW = 0.32, bx = 2.15, by = -2.0, u = 0.36; // bar: one unit of score = u scene units
  return (
    <group>
      <Plane title="two arrows: the weights w and house F">
        <Arrow to={[w[0] * a, w[1] * a]} color={COL.org} width={3.6} label={`w = ${fv(w)}`} labelAt={1.15} side={-1} />
        <Arrow to={[D[0] * a, D[1] * a]} color={COL.vio} width={3.6} label={`F = ${fv(D)}`} labelAt={1.12} />
        {/* size components (x) and rooms components (y) highlighted while they are multiplied */}
        {s1 > 0 && <Seg a={[0, -0.12]} b={[D[0] * s1, -0.12]} color={C_SIZE} width={6} z={0.06} />}
        {s2 > 0 && <Seg a={[-0.12, 0]} b={[-0.12, D[1] * s2]} color={C_ROOM} width={6} z={0.06} />}
      </Plane>
      {/* stacked score bar: size part then rooms part */}
      <Label position={[bx + BW / 2, by - 0.28, 0]} size={0.13} color={COL.ink}>score</Label>
      {s1 > 0 && <mesh position={[bx + BW / 2, by + (p1 * u * s1) / 2, 0]}><boxGeometry args={[BW, p1 * u * s1, 0.05]} /><meshStandardMaterial color={C_SIZE} /></mesh>}
      {s2 > 0 && <mesh position={[bx + BW / 2, by + p1 * u + (p2 * u * s2) / 2, 0]}><boxGeometry args={[BW, p2 * u * s2, 0.05]} /><meshStandardMaterial color={C_ROOM} /></mesh>}
      {s1 > 0.9 && <Label position={[bx - 0.32, by + (p1 * u) / 2, 0]} size={0.13} color={C_SIZE}>{`${p1}`}</Label>}
      {s2 > 0.9 && <Label position={[bx - 0.32, by + p1 * u + (p2 * u) / 2, 0]} size={0.13} color={C_ROOM}>{`${p2}`}</Label>}
      {s3 > 0.5 && <Label position={[bx + BW / 2, by + tot * u + 0.25, 0]} size={0.16} color={COL.ink}>{`= ${tot}`}</Label>}
      <DataCard position={[4.3, 0.35, 0]} tone="violet" title="w · F, step by step" rows={[
        <>{'w = ('}{sp(C_SIZE, String(w[0]))}{', '}{sp(C_ROOM, String(w[1]))}{')   F = ('}{sp(C_SIZE, String(D[0]))}{', '}{sp(C_ROOM, String(D[1]))}{')'}</>,
        s1 > 0.05 ? <>{'1. size:   '}{sp(C_SIZE, `${w[0]} × ${D[0]} = ${p1}`)}</> : ' ',
        s2 > 0.05 ? <>{'2. rooms:  '}{sp(C_ROOM, `${w[1]} × ${D[1]} = ${p2}`)}</> : ' ',
        s3 > 0.05 ? <>{'3. add:    '}{sp(C_SIZE, String(p1))}{' + '}{sp(C_ROOM, String(p2))}{` = ${tot}`}</> : ' ',
        s3 > 0.5 ? 'one number out: the score of F' : ' ',
      ]} />
    </group>
  );
}

/** scene 2: the same number as a shadow: drop D onto w's line, then stretch by |w| */
function DotShadowScene() {
  const t = useSceneTime();
  const w = DOT_W.w, D = DOT_D.v, f = DOT_D.foot, n = DOT_W.n, sh = DOT_D.shadow;
  const a = ease(seg(t, 0.2, 0.8)), d = ease(seg(t, 1.0, 2.2)), g = ease(seg(t, 2.6, 3.6));
  const foot: V2 = [lerp(D[0], f[0], d), lerp(D[1], f[1], d)];
  return (
    <group>
      <Plane title="drop F straight down onto the line of w">
        <Seg a={[-DOT_W.u[0] * 9, -DOT_W.u[1] * 9]} b={[DOT_W.u[0] * 9, DOT_W.u[1] * 9]} color="#c4b5fd" width={1.4} z={0.03} />
        <Arrow to={[D[0] * a, D[1] * a]} color={COL.vio} width={3.2} label="F" labelAt={1.1} />
        {d > 0 && <Seg a={D} b={foot} color={COL.slate} width={1.6} dashed z={0.05} />}
        {d > 0.98 && <Seg a={[0, 0]} b={f} color={COL.red} width={8} z={0.06} opacity={0.75} />}
        {d > 0.98 && <Pt v={f} color={COL.red} r={0.07} label={`shadow ${fn(sh)}`} lc={COL.red} dx={0.45} dy={-0.05} />}
        <Arrow to={[w[0] * a, w[1] * a]} color={COL.org} width={3.8} label={`|w| = ${fn(n)}`} labelAt={0.45} side={-1} />
      </Plane>
      <DataCard position={[4.3, 0.35, 0]} tone="violet" title="same answer, as a picture" rows={[
        d > 0.5 ? <>{'shadow of F on w = '}{sp(COL.red, fn(sh))}</> : 'the dashed line hits w at a right angle',
        <>{'length of w = '}{sp(COL.org, fn(n))}</>,
        g > 0.05 ? <>{sp(COL.red, fn(sh))}{' × '}{sp(COL.org, fn(n))}{` = ${fn(DOT_D.dot)}`}</> : ' ',
        g > 0.5 ? `the same ${fn(DOT_D.dot)} as ${DOT_W.w[0]}·${DOT_D.v[0]} + ${DOT_W.w[1]}·${DOT_D.v[1]}` : ' ',
        g > 0.5 ? 'dot = how far F goes along w' : ' ',
      ]} />
    </group>
  );
}

/** scene 3: turn an arrow around w: dot goes positive, zero (perpendicular), negative */
function DotAngleScene() {
  const t = useSceneTime();
  const w = DOT_W.w, u = DOT_W.u, n = DOT_W.n, L = 3.2;
  const base = Math.atan2(u[1], u[0]);
  const th = (0.2 + 0.8 * ease(seg(t, 0.4, 5.6))) * Math.PI; // 36 -> 180 degrees away from w
  const x: V2 = [L * Math.cos(base + th), L * Math.sin(base + th)];
  const dot = w[0] * x[0] + w[1] * x[1], shd = dot / n, foot: V2 = [u[0] * shd, u[1] * shd];
  const deg = Math.round((th * 180) / Math.PI);
  const col = Math.abs(dot) < 0.3 ? COL.slate : dot > 0 ? COL.grn : COL.red;
  const word = Math.abs(dot) < 0.3 ? 'zero: at right angles, nothing in common' : dot > 0 ? 'positive: x points along w' : 'negative: x points against w';
  return (
    <group>
      <Plane title="turn x around: watch the shadow and the sign">
        <Seg a={[-u[0] * 9, -u[1] * 9]} b={[u[0] * 9, u[1] * 9]} color="#c4b5fd" width={1.4} z={0.03} />
        <Seg a={x} b={foot} color={COL.slate} width={1.4} dashed z={0.05} />
        <Seg a={[0, 0]} b={foot} color={col} width={8} z={0.06} opacity={0.75} />
        <Arrow to={w} color={COL.org} width={3.8} label="w" labelAt={1.12} side={-1} />
        <Arrow to={x} color={COL.vio} width={3.2} label="x" labelAt={1.12} />
      </Plane>
      <DataCard position={[4.3, 0.35, 0]} tone="violet" title="w · x as x turns" rows={[
        `angle between them: ${deg}°`,
        <>{'w · x = '}{sp(col, fn(dot))}</>,
        sp(col, word),
        '0° → largest,  90° → 0,  180° → most negative',
      ]} />
    </group>
  );
}

/** scene 4: every house dropped onto w: the shadows rank the houses */
function DotAllScene() {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 0.9)), sh = ease(seg(t, 1.1, 2.6));
  const d = DOT_W;
  return (
    <group>
      <Plane title="every house dropped onto w: longer shadow = higher score">
        <Seg a={[-d.u[0] * 8, -d.u[1] * 8]} b={[d.u[0] * 8, d.u[1] * 8]} color="#c4b5fd" width={1.6} z={0.04} />
        {d.rows.map((r) => <Seg key={r.id} a={r.v} b={[lerp(r.v[0], r.foot[0], sh), lerp(r.v[1], r.foot[1], sh)]} color="#94a3b8" width={1.2} dashed z={0.05} />)}
        {d.rows.map((r) => <Pt key={`f${r.id}`} v={[r.foot[0] * sh, r.foot[1] * sh]} color={COL.vio} r={0.06} />)}
        <Houses />
        <Arrow to={[d.w[0] * a, d.w[1] * a]} color={COL.org} width={3.6} label="w" labelAt={1.12} side={-1} />
      </Plane>
      <DataCard position={[4.3, 0.35, 0]} tone="violet" title={`scores with w = ${fv(d.w)}`}
        rows={[d.rows.slice(0, 3).map((r) => `${r.id}: ${fn(r.dot)}`).join('   '), d.rows.slice(3).map((r) => `${r.id}: ${fn(r.dot)}`).join('   '), `ranking: ${d.order.join(' > ')}`, 'one neuron = this score + a bias']} />
    </group>
  );
}

const DOT_ORDER: DotKey[] = ['calc', 'shadow', 'angle', 'all'];
const DOT_DUR: Record<DotKey, number> = { calc: 5.0, shadow: 4.2, angle: 6.2, all: 3.2 };
const DOT_CAP: Record<DotKey, string> = {
  calc: '1 · Multiply matching entries, then add: one number comes out',
  shadow: '2 · The same number is the shadow of F on w, times the length of w',
  angle: '3 · Same direction: big. Right angle: zero. Opposite: negative',
  all: '4 · Every house gets a score; the shadows rank them',
};
export function DotMovie() {
  const [k, setK] = useState<DotKey>('calc');
  const next = () => { const i = DOT_ORDER.indexOf(k); if (i < DOT_ORDER.length - 1) setTimeout(() => setK((cur) => (cur === k ? DOT_ORDER[i + 1] : cur)), 1800); };
  return (
    <Movie3D key={k} duration={DOT_DUR[k]} once onEnd={next} camera={CAM} caption={() => DOT_CAP[k]}
      controls={<Pills label="Scene" opts={DOT_ORDER} value={k} set={setK} name={(v) => (v === 'calc' ? '1 multiply & add' : v === 'shadow' ? '2 shadow' : v === 'angle' ? '3 angle' : '4 all houses')} />}>
      {k === 'calc' ? <DotCalcScene /> : k === 'shadow' ? <DotShadowScene /> : k === 'angle' ? <DotAngleScene /> : <DotAllScene />}
    </Movie3D>
  );
}

/* ================= 4. cosine similarity ================= */
const COS_HAND = 'D'; // the worked example: query B against house D
/** worked by hand: dot product, two lengths, one division */
function CosHandScene() {
  const t = useSceneTime(), q = H(QUERY), row = COS.find((r) => r.id === COS_HAND)!, d = row.v;
  const a = ease(seg(t, 0.2, 1.0)), arc = ease(seg(t, 5.0, 5.8));
  const a0 = Math.atan2(q[1], q[0]), a1 = Math.atan2(d[1], d[0]);
  const pts: V2[] = Array.from({ length: 17 }, (_, i) => { const th = lerp(a0, a1, i / 16); return [Math.cos(th) * 1.1 * arc, Math.sin(th) * 1.1 * arc] as V2; });
  const ln = (u: V2) => `√(${u[0]}² + ${u[1]}²)`;
  return (
    <group>
      <Plane title={`how close do B and ${COS_HAND} point?`}>
        <Arrow to={[q[0] * a, q[1] * a]} color={COL.org} width={3.6} label="B" labelAt={1.1} side={-1} />
        <Arrow to={[d[0] * a, d[1] * a]} color={COL.blu} width={3.6} label={COS_HAND} labelAt={1.1} />
        {arc > 0.05 && <Path pts={pts} color={COL.vio} width={3} z={0.09} />}
        {arc > 0.9 && <Label position={[P([3.9, 1.55])[0], P([3.9, 1.55])[1], 0.1]} size={0.13} color={COL.vio}>{`${fn(row.ang)}°`}</Label>}
      </Plane>
      <StepCard position={[4.1, 0.35, 0]} tone="teal" title={`cos θ for B and ${COS_HAND}, by hand`} times={[0.6, 1.6, 2.8, 3.6, 4.6, 5.6]} rows={[
        `B = ${fv(q)}    ${COS_HAND} = ${fv(d)}`,
        `1. dot: ${q[0]}·${d[0]} + ${q[1]}·${d[1]} = ${fn(row.dot)}`,
        `2. |B| = ${ln(q)} = ${fn(row.nq)}`,
        `   |${COS_HAND}| = ${ln(d)} = ${fn(row.nh)}`,
        `3. cos θ = ${fn(row.dot)} / (${fn(row.nq)} × ${fn(row.nh)})`,
        `        = ${row.cos.toFixed(3)}  →  θ = ${fn(row.ang)}°`,
      ]} />
    </group>
  );
}
function CosScene({ id }: { id: string }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.4)), q = H(QUERY), row = COS.find((r) => r.id === id)!;
  const a0 = Math.atan2(q[1], q[0]), a1 = Math.atan2(row.v[1], row.v[0]);
  const arc: V2[] = Array.from({ length: 17 }, (_, i) => { const th = lerp(a0, a1, i / 16); return [Math.cos(th) * 1.1 * a, Math.sin(th) * 1.1 * a] as V2; });
  const mid = (a0 + a1) / 2;
  return (
    <group>
      <Plane title="cosine looks only at the angle between the arrows">
        {HOUSES.map((h) => <Arrow key={h.id} to={h.v} color={h.id === QUERY ? COL.org : h.id === id ? COL.blu : '#cbd5e1'} width={h.id === QUERY || h.id === id ? 3.4 : 1.4} label={h.id} labelAt={1.08} size={0.13} />)}
        {id !== QUERY && <Path pts={arc} color={COL.vio} width={3} z={0.09} />}
        {id !== QUERY && row.ang > 1 && a > 0.9 && <Label position={[P([Math.cos(mid) * 1.7, Math.sin(mid) * 1.7])[0], P([Math.cos(mid) * 1.7, Math.sin(mid) * 1.7])[1], 0.1]} size={0.13} color={COL.vio}>{`${fn(row.ang)}°`}</Label>}
      </Plane>
      <StepCard from={0.6} gap={0.5} position={[CARD_X, 0.7, 0]} tone="teal" title={`query B vs house ${id}`}
        rows={[`B · ${id} = ${fn(row.dot)}`, `|B| = ${fn(row.nq)},  |${id}| = ${fn(row.nh)}`, `cos θ = ${fn(row.dot)} / (${fn(row.nq)}·${fn(row.nh)})`, `      = ${row.cos.toFixed(3)}  (θ = ${fn(row.ang)}°)`]} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="rose" title="who is closest to B?" rows={[`by dot product: ${COS_BY_DOT.join(' ')}`, `by cosine:      ${COS_BY_COS.join(' ')}`, 'E is 2B: dot likes size,', 'cosine only sees direction']} />
    </group>
  );
}
type CosKey = 'hand' | string;
export function CosineMovie() {
  const ids = HOUSES.map((h) => h.id).filter((x) => x !== QUERY);
  return (
    <CycleMovie<CosKey> keys={['hand', ...ids]} auto={['hand', 'E']} camera={CAM} label="Compare B with" dur={(k) => (k === 'hand' ? 7.0 : 2.6)}
      cap={(k) => (k === 'hand' ? `1 · Worked example: B against house ${COS_HAND}, three steps` : `B vs ${k}: smaller angle, higher cosine`)}
      name={(k) => (k === 'hand' ? 'by hand' : `house ${k}`)} render={(k) => (k === 'hand' ? <CosHandScene /> : <CosScene id={k} />)} />
  );
}

/* ================= 5. norms ================= */
function NormScene({ p }: { p: PKey }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.5)), n = NORMS.find((q) => q.key === p)!, D = H('D');
  const ball = ballPts(p, n.v).map((v): V2 => [v[0] * a, v[1] * a]);
  return (
    <group>
      <Plane title="three ways to measure how long house D is">
        <Path pts={ballPts(p, 1)} color="#94a3b8" width={1.6} z={0.05} />
        <Path pts={ball} color={COL.vio} width={2.6} z={0.06} />
        {p === 'l1' && <Path pts={[[0, 0], [D[0], 0], D]} color={COL.red} width={3.4} z={0.08} />}
        {p === 'linf' && <Seg a={[0, 0]} b={[D[0], 0]} color={COL.red} width={5} z={0.08} />}
        <Arrow to={D} color={COL.org} label="D" labelAt={1.1} width={p === 'l2' ? 4 : 2.2} />
        <Houses dim labels={false} />
      </Plane>
      <StepCard from={0.7} gap={0.7} position={[CARD_X, 0.7, 0]} tone="violet" title={n.name}
        rows={p === 'l1' ? ['|3| + |2| = 5', 'walk along the streets:', '3 right then 2 up'] : p === 'l2' ? ['√(3² + 2²) = √13 = 3.61', 'the straight arrow', 'used for distance, weight decay'] : ['max(|3|, |2|) = 3', 'only the biggest entry counts']} />
      <StepCard from={2.2} gap={0.5} position={[CARD_X, -1.65, 0]} tone="slate" title="distance = a norm" rows={[`D − B = ${fv(DIST_BD.diff)}`, `|D − B|₂ = ${fn(DIST_BD.l2)}`, 'purple curve: every point', `whose norm equals ${fn(n.v)}`]} />
    </group>
  );
}
export function NormsMovie() {
  return (
    <CycleMovie<PKey> keys={['l1', 'l2', 'linf']} camera={CAM} label="Norm" dur={() => 3.6}
      cap={(p) => (p === 'l1' ? 'L1: walk along the streets, add the steps' : p === 'l2' ? 'L2: the straight arrow, squares then root' : 'L∞: only the biggest entry counts')}
      name={(v) => (v === 'l1' ? 'L1' : v === 'l2' ? 'L2' : 'L∞')} render={(p) => <NormScene p={p} />} />
  );
}

/* ================= 6. matrix x vector = a move of the whole plane ================= */
const MOVE_HAND = tf('shear');
/** worked by hand: the shear applied to house D, one row at a time, then the whole plane follows */
function MoveHandScene() {
  const t = useSceneTime(), M = MOVE_HAND.M, D = H('D'), s = ease(seg(t, 3.4, 5.4)), Mc = matAt('shear', s), out = TRANS.find((q) => q.key === 'shear')!.D;
  return (
    <group>
      <Plane title="the shear pushes house D to a new place">
        <GridM M={Mc} />
        <Pt v={D} color="#94a3b8" r={0.09} label="D" lc="#64748b" dx={-0.3} dy={0.25} />
        <Seg a={D} b={mul(Mc, D)} color={COL.org} width={2} dashed z={0.08} />
        <Pt v={mul(Mc, D)} color={COL.org} r={0.12} label={s > 0.95 ? `D′ = ${fv(out)}` : undefined} lc={COL.org} dx={0.5} dy={0.3} />
      </Plane>
      <StepCard position={[4.1, 0.35, 0]} tone="teal" title="M · D, step by step" times={[0.4, 1.2, 2.2, 3.0]} rows={[
        `M = ${fm(M)}    D = ${fv(D)}`,
        `1. top row:    ${fn(M[0][0])}·${D[0]} ${sg(M[0][1])} ${fn(Math.abs(M[0][1]))}·${D[1]} = ${fn(out[0])}`,
        `2. bottom row: ${fn(M[1][0])}·${D[0]} ${sg(M[1][1])} ${fn(Math.abs(M[1][1]))}·${D[1]} = ${fn(out[1])}`,
        `D lands on ${fv(out)}`,
      ]} />
    </group>
  );
}
function MoveScene({ k }: { k: TKey }) {
  const t = useSceneTime(), s = ease(seg(t, 0.5, 2.7)), M = matAt(k, s), tr = TRANS.find((q) => q.key === k)!;
  const e1 = mul(M, [1, 0]), e2 = mul(M, [0, 1]), D = H('D');
  return (
    <group>
      <Plane title="the matrix moves every point; houses ride along">
        <GridM M={M} />
        <Houses map={(v) => mul(M, v)} />
        <Arrow to={e1} color={COL.red} width={3.6} label="e₁" labelAt={0.6} />
        <Arrow to={e2} color={COL.grn} width={3.6} label="e₂" labelAt={0.6} side={-1} />
      </Plane>
      <DataCard position={[CARD_X, 0.7, 0]} tone="teal" title={`${tr.name}: M = ${fm(tr.M)}`}
        rows={[`column 1 ${fv(tr.cols[0])} = where e₁ lands`, `column 2 ${fv(tr.cols[1])} = where e₂ lands`]} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title="house D = (3, 2) goes to"
        rows={[`row 1 · D = ${fn(tr.M[0][0])}·3 + ${fn(tr.M[0][1])}·2 = ${fn(tr.rowDot[0])}`, `row 2 · D = ${fn(tr.M[1][0])}·3 + ${fn(tr.M[1][1])}·2 = ${fn(tr.rowDot[1])}`, `= 3·col 1 + 2·col 2 = ${fv(tr.D)}`]} />
      {D && null}
    </group>
  );
}
type MoveKey = 'hand' | TKey;
export function MoveMovie() {
  return (
    <CycleMovie<MoveKey> keys={['hand', 'stretch', 'rotate', 'shear', 'flip', 'squash']} auto={['hand', 'stretch', 'rotate', 'flip', 'squash']} camera={CAM} label="Matrix" dur={(k) => (k === 'hand' ? 6.4 : 3.6)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: the shear on house D, row by row' : 'The columns say where e₁ and e₂ land')}
      name={(k) => (k === 'hand' ? 'by hand' : tf(k).name)} render={(k) => (k === 'hand' ? <MoveHandScene /> : <MoveScene k={k} />)} />
  );
}

/* ================= 7. matrix times matrix = one move after another ================= */
/** worked by hand: each entry of the product is a row of the second matrix times a column of the first */
function ComposeHandScene() {
  const t = useSceneTime(), c = COMPOSE.a, s = ease(seg(t, 5.4, 7.2));
  const S = c.M2, R = c.M1, Pm = c.P, M = lerpM(I2, Pm, s), D = mul(M, H('D'));
  const q = (v: number) => (v < 0 ? `(${fn(v)})` : fn(v));
  const e = (i: number, j: number) => `${fn(S[i][0])}·${q(R[0][j])} + ${fn(S[i][1])}·${q(R[1][j])} = ${fn(Pm[i][j])}`;
  return (
    <group>
      <Plane title="build the product matrix, then use it once">
        <GridM M={M} />
        <Houses map={(v) => mul(M, v)} />
        <Pt v={D} color={COL.org} r={0.11} label="D" lc={COL.org} />
      </Plane>
      <StepCard position={[4.1, 0.35, 0]} tone="violet" title="product = shear · rotate" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.6]} rows={[
        `rotate R = ${fm(R)}`,
        `shear  S = ${fm(S)}`,
        `top-left:     ${e(0, 0)}`,
        `top-right:    ${e(0, 1)}`,
        `bottom-left:  ${e(1, 0)}`,
        `bottom-right: ${e(1, 1)}`,
      ]} />
    </group>
  );
}
const stage = (nm: string, s: number): M2 => (nm.startsWith('rotate') ? matAt('rotate', s) : matAt('shear', s));
function ComposeScene({ k }: { k: 'a' | 'b' }) {
  const t = useSceneTime(), s1 = ease(seg(t, 0.4, 1.9)), s2 = ease(seg(t, 2.4, 3.9));
  const c = COMPOSE[k], o = COMPOSE[k === 'a' ? 'b' : 'a'];
  const M = matMul(stage(c.second, s2), stage(c.first, s1));
  const D = mul(M, H('D'));
  return (
    <group>
      <Plane title={t < 2.2 ? `first: ${c.first}` : `then: ${c.second}`}>
        <GridM M={M} />
        <Houses map={(v) => mul(M, v)} />
        <Pt v={D} color={COL.org} r={0.11} label="D" lc={COL.org} />
        {s2 > 0.9 && <Pt v={o.D2} color="#94a3b8" r={0.09} label="other order" lc="#64748b" dy={-0.32} dx={-0.45} />}
      </Plane>
      <DataCard position={[CARD_X, 0.7, 0]} tone="violet" title={`${c.first}, then ${c.second}`}
        rows={[`first  ${fm(c.M1)}`, `second ${fm(c.M2)}`, `product (second · first)`, `       ${fm(c.P)}`]} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="rose" title="order matters: A·B ≠ B·A" rows={[`D lands at ${fv(c.D2)}`, `other order: ${fv(o.D2)}`, `${fn(COMPOSE.gap)} apart`]} />
    </group>
  );
}
type CompKey = 'hand' | 'a' | 'b';
export function ComposeMovie() {
  return (
    <CycleMovie<CompKey> keys={['hand', 'a', 'b']} camera={CAM} label="Order" dur={(k) => (k === 'hand' ? 8.0 : 4.4)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: four entries, each a row times a column' : 'Two moves in a row = one product matrix')}
      name={(k) => (k === 'hand' ? 'by hand' : k === 'a' ? 'rotate, then shear' : 'shear, then rotate')} render={(k) => (k === 'hand' ? <ComposeHandScene /> : <ComposeScene k={k} />)} />
  );
}

/* ================= 8. a neural layer: ReLU(W x + b) ================= */
type LStage = 0 | 1 | 2;
function LayerScene({ stg }: { stg: LStage }) {
  const t = useSceneTime(), s1 = ease(seg(t, 0.4, 1.8)), s2 = stg >= 1 ? ease(seg(t, 2.1, 3.3)) : 0, s3 = stg >= 2 ? ease(seg(t, 3.6, 4.8)) : 0;
  const W = lerpM(I2, LAYER.W, s1), off: V2 = [LAYER.b[0] * s2, LAYER.b[1] * s2];
  const pos = (v: V2): V2 => { const z = mul(W, v), zb: V2 = [z[0] + off[0], z[1] + off[1]]; return [lerp(zb[0], Math.max(0, zb[0]), s3), lerp(zb[1], Math.max(0, zb[1]), s3)]; };
  const dD = LAYER.rows.find((r) => r.id === 'D')!, dA = LAYER.rows.find((r) => r.id === 'A')!;
  return (
    <group>
      <Plane title="a layer: rotate/stretch (W), shift (b), then bend (ReLU)" xl="unit 1" yl="unit 2">
        {s2 > 0.3 && <Fill pts={[[BOX.xr[0], YR[0]], [0, YR[0]], [0, YR[1]], [BOX.xr[0], YR[1]]]} color={COL.red} opacity={0.1} />}
        {s2 > 0.3 && <Fill pts={[[0, YR[0]], [BOX.xr[1], YR[0]], [BOX.xr[1], 0], [0, 0]]} color={COL.red} opacity={0.1} />}
        {s3 < 0.5 && <GridM M={W} off={off} />}
        <Houses map={(v) => pos(v)} />
      </Plane>
      <StepCard position={[3.7, 1.05, 0]} tone="teal" title="house D = (3, 2), step by step" times={[0.3, 0.9, 1.4, stg >= 1 ? 2.6 : 99, stg >= 2 ? 4.0 : 99]} rows={[
        `W = ${fm(LAYER.W)}   b = ${fv(LAYER.b)}`,
        `W·D top:    ${fn(LAYER.W[0][0])}·3 ${sg(LAYER.W[0][1])} ${fn(Math.abs(LAYER.W[0][1]))}·2 = ${fn(dD.z[0])}`,
        `W·D bottom: ${fn(LAYER.W[1][0])}·3 ${sg(LAYER.W[1][1])} ${fn(Math.abs(LAYER.W[1][1]))}·2 = ${fn(dD.z[1])}`,
        `+ b: ${fv(dD.z)} + ${fv(LAYER.b)} = ${fv(dD.zb)}`,
        `ReLU: negatives become 0 → ${fv(dD.r)}`,
      ]} />
      <StepCard position={[3.7, -1.55, 0]} tone="amber" title="house A = (1, 1)" times={[0.9, stg >= 1 ? 2.6 : 99, stg >= 2 ? 4.0 : 99]} rows={[
        `W·A = ${fv(dA.z)}`,
        `+ b = ${fv(dA.zb)}`,
        `ReLU → ${fv(dA.r)}  (switched off)`,
      ]} />
    </group>
  );
}
export function LayerMovie() {
  const [s, setS] = useState<LStage>(2);
  return (
    <Movie3D key={s} duration={5.2} once camera={CAM} caption={() => 'W moves, b slides, ReLU flattens the red zones'}
      controls={<Pills label="Stop after" opts={[0, 1, 2] as const} value={s} set={(v) => setS(v as LStage)} name={(v) => (v === 0 ? 'W x' : v === 1 ? 'W x + b' : 'ReLU(W x + b)')} />}>
      <LayerScene stg={s} />
    </Movie3D>
  );
}


