/**
 * Linear-algebra story movies, part 1: vectors, add/scale, dot product, cosine, norms, a matrix as a move of the plane,
 * composition, a neural layer. All numbers come from linalgStoryData.ts. The six houses A-F are carried through every movie.
 */
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { DataCard } from '../iso';
import { Label } from '../parts';
import { Pills } from './ml1Plot';
import { Arrow, BOX, COL, Fill, GridM, P, Path, Plane, Pt, Seg, YR } from './LinAlgKit';
import { mul } from './MsrLinAlgMath';
import {
  ADD, COMPOSE, COS, COS_BY_COS, COS_BY_DOT, DIST_BD, DOTS, EXT, H, HOUSES, LAYER, NORMS, QUERY, TRANS, VEC, ballPts, lerpM, matAt, matMul, tf, I2,
  type M2, type PKey, type TKey, type V2, type WKey,
} from './linalgStoryData';

export const fn = (v: number) => (Math.abs(v) < 0.005 ? '0' : Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : Math.abs(v * 2 - Math.round(v * 2)) < 0.005 ? v.toFixed(1) : v.toFixed(2));
export const fv = (v: V2) => `(${fn(v[0])}, ${fn(v[1])})`;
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
      <DataCard position={[CARD_X, 0.7, 0]} tone={k === 'add' ? 'violet' : k === 'scale' ? 'amber' : 'rose'}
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

/* ================= 3. dot product = price model, as shadows ================= */
function DotScene({ k }: { k: WKey }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.3)), sh = ease(seg(t, 1.5, 3.0));
  const d = DOTS.find((q) => q.key === k)!, D = d.rows.find((r) => r.id === 'D')!;
  return (
    <group>
      <Plane title="the dot product w · house is its shadow on w, times |w|">
        <Seg a={[-d.u[0] * 8, -d.u[1] * 8]} b={[d.u[0] * 8, d.u[1] * 8]} color="#c4b5fd" width={1.6} z={0.04} />
        {d.rows.map((r) => <Seg key={r.id} a={r.v} b={[lerp(r.v[0], r.foot[0], sh), lerp(r.v[1], r.foot[1], sh)]} color="#94a3b8" width={1.2} dashed z={0.05} />)}
        {d.rows.map((r) => <Pt key={`f${r.id}`} v={[r.foot[0] * sh, r.foot[1] * sh]} color={COL.vio} r={0.06} />)}
        <Seg a={[0, 0]} b={[D.foot[0] * sh, D.foot[1] * sh]} color={COL.vio} width={7} z={0.07} opacity={0.5} />
        <Houses />
        <Arrow to={[d.w[0] * a, d.w[1] * a]} color={COL.org} width={3.6} label="w" labelAt={1.12} side={-1} />
      </Plane>
      <DataCard position={[CARD_X, -1.65, 0]} tone="violet" title={`weights w = ${fv(d.w)}`}
        rows={[`D: w · D = ${d.w[0]}·3 + ${d.w[1]}·2 = ${fn(D.dot)}`, `|w| × shadow = ${fn(d.n)} × ${fn(D.shadow)}`, d.rows.slice(0, 3).map((r) => `${r.id}: ${fn(r.dot)}`).join('   '), d.rows.slice(3).map((r) => `${r.id}: ${fn(r.dot)}`).join('   '), `ranking: ${d.order.join(' > ')}`]} />
    </group>
  );
}
export function DotMovie() {
  const [k, setK] = useState<WKey>('both');
  return (
    <Movie3D key={k} duration={3.4} once camera={CAM} caption={() => 'Drop each house onto w: shadow length = score'}
      controls={<Pills label="Weights w" opts={['size', 'rooms', 'both'] as const} value={k} set={setK} name={(v) => (v === 'size' ? 'w = (1, 0)' : v === 'rooms' ? 'w = (0, 1)' : 'w = (2, 1)')} />}>
      <DotScene k={k} />
    </Movie3D>
  );
}

/* ================= 4. cosine similarity ================= */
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
      <DataCard position={[CARD_X, 0.7, 0]} tone="teal" title={`query B vs house ${id}`}
        rows={[`B · ${id} = ${fn(row.dot)}`, `|B| = ${fn(row.nq)},  |${id}| = ${fn(row.nh)}`, `cos θ = ${fn(row.dot)} / (${fn(row.nq)}·${fn(row.nh)})`, `      = ${row.cos.toFixed(3)}  (θ = ${fn(row.ang)}°)`]} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="rose" title="who is closest to B?" rows={[`by dot product: ${COS_BY_DOT.join(' ')}`, `by cosine:      ${COS_BY_COS.join(' ')}`, 'E is 2B: dot likes size,', 'cosine only sees direction']} />
    </group>
  );
}
export function CosineMovie() {
  const [id, setId] = useState('E');
  const ids = HOUSES.map((h) => h.id).filter((x) => x !== QUERY);
  return (
    <Movie3D key={id} duration={2.0} once camera={CAM} caption={() => `B vs ${id}: smaller angle, higher cosine`}
      controls={<Pills label="Compare B with" opts={ids} value={id} set={setId} name={(v) => `house ${v}`} />}>
      <CosScene id={id} />
    </Movie3D>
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
      <DataCard position={[CARD_X, 0.7, 0]} tone="violet" title={n.name}
        rows={p === 'l1' ? ['|3| + |2| = 5', 'walk along the streets:', '3 right then 2 up'] : p === 'l2' ? ['√(3² + 2²) = √13 = 3.61', 'the straight arrow', 'used for distance, weight decay'] : ['max(|3|, |2|) = 3', 'only the biggest entry counts']} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="slate" title="distance = a norm" rows={[`D − B = ${fv(DIST_BD.diff)}`, `|D − B|₂ = ${fn(DIST_BD.l2)}`, 'purple curve: every point', `whose norm equals ${fn(n.v)}`]} />
    </group>
  );
}
export function NormsMovie() {
  const [p, setP] = useState<PKey>('l2');
  return (
    <Movie3D key={p} duration={2.2} once camera={CAM} caption={() => 'Purple: every arrow with the same norm as D'}
      controls={<Pills label="Norm" opts={['l1', 'l2', 'linf'] as const} value={p} set={setP} name={(v) => (v === 'l1' ? 'L1' : v === 'l2' ? 'L2' : 'L∞')} />}>
      <NormScene p={p} />
    </Movie3D>
  );
}

/* ================= 6. matrix x vector = a move of the whole plane ================= */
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
export function MoveMovie() {
  const [k, setK] = useState<TKey>('shear');
  return (
    <Movie3D key={k} duration={3.2} once camera={CAM} caption={() => 'The columns say where e₁ and e₂ land'}
      controls={<Pills label="Matrix" opts={['stretch', 'rotate', 'shear', 'flip', 'squash'] as const} value={k} set={setK} name={(v) => tf(v).name} />}>
      <MoveScene k={k} />
    </Movie3D>
  );
}

/* ================= 7. matrix times matrix = one move after another ================= */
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
export function ComposeMovie() {
  const [k, setK] = useState<'a' | 'b'>('a');
  return (
    <Movie3D key={k} duration={4.4} once camera={CAM} caption={() => 'Two moves in a row = one product matrix'}
      controls={<Pills label="Order" opts={['a', 'b'] as const} value={k} set={setK} name={(v) => (v === 'a' ? 'rotate, then shear' : 'shear, then rotate')} />}>
      <ComposeScene k={k} />
    </Movie3D>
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
      <DataCard position={[CARD_X, 0.7, 0]} tone="teal" title="h = ReLU(W x + b)" rows={[`W = ${fm(LAYER.W)}, b = ${fv(LAYER.b)}`, `${LAYER.params} numbers to learn`, 'each row of W = one neuron']} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title="house D, then house A"
        rows={[`W·D = ${fv(dD.z)};  + b = ${fv(dD.zb)}`, `ReLU → ${fv(dD.r)}`, `W·A = ${fv(dA.z)};  + b = ${fv(dA.zb)}`, `ReLU → ${fv(dA.r)}  (switched off)`]} />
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


