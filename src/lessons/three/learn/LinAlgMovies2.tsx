/**
 * Linear-algebra story movies, part 2: span and rank, determinant, inverse, eigenvectors, power iteration, SVD,
 * low-rank pictures, quadratic forms, least squares. Numbers from linalgStoryData.ts.
 */
import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { DataCard } from '../iso';
import { Label, type Vec3 } from '../parts';
import { Frame, Heat, at, type Box } from './ml1Plot';
import { CycleMovie, StepCard } from './HandKit';
import { Arrow, COL, Fill, GridM, P, Path, Plane, Pt, Seg } from './LinAlgKit';
import { Houses, fm, fn, fv, sg } from './LinAlgMovies';
import { MSR_MATS, mul } from './MsrLinAlgMath';
import {
  DET, EIG, H, INV, LOWRANK, PIC, LSQ, LSQ_OTHER, POWER, POWER_STEPS, QUAD, RANK_LINE_DIR, SPAN, SVD2, TF, lerpM, matAt, rankAt, svdStage, I2, tf,
  EIGM, type EKey, type QKey, type SKey, type SpanKey, type TKey, type V2,
} from './linalgStoryData';

const CAM: [number, number, number] = [0, 0, 7.9];
const CARD_X = 3.3;

/* ================= 9. span and independence ================= */
/** worked by hand: find the two amounts a and b that reach the target, then walk them out */
function SpanHandScene() {
  const t = useSceneTime(), S = SPAN.find((q) => q.key === 'indep')!, [u, v, w] = [S.u, S.v, S.w], co = S.coef!;
  const a = ease(seg(t, 0.2, 0.9)), tg = ease(seg(t, 0.6, 1.2)), wu = ease(seg(t, 4.6, 5.8)), wv = ease(seg(t, 5.9, 7.1));
  const mid: V2 = [u[0] * co[0], u[1] * co[0]];
  const eq = (i: 0 | 1) => `${i === 0 ? 'x' : 'y'}: ${fn(u[i])}·a ${sg(v[i])} ${fn(Math.abs(v[i]))}·b = ${fn(w[i])}`;
  return (
    <group>
      <Plane title="reach the target using only u and v">
        <Arrow to={[u[0] * a, u[1] * a]} color={COL.blu} width={2} label="u" labelAt={0.9} />
        <Arrow to={[v[0] * a, v[1] * a]} color={COL.grn} width={2} label="v" labelAt={0.9} side={-1} />
        {tg > 0 && <Pt v={w} color={COL.org} r={0.12} label="target" lc={COL.org} dx={0.1} dy={0.28} />}
        {wu > 0 && <Arrow to={[mid[0] * wu, mid[1] * wu]} color={COL.blu} width={3.8} label={wu > 0.95 ? `${fn(co[0])}·u` : undefined} labelAt={0.5} side={-1} />}
        {wv > 0 && <Arrow from={mid} to={[mid[0] + v[0] * co[1] * wv, mid[1] + v[1] * co[1] * wv]} color={COL.grn} width={3.8} label={wv > 0.95 ? `${fn(co[1])}·v` : undefined} labelAt={0.5} side={-1} />}
      </Plane>
      <StepCard position={[4.1, 0.2, 0]} tone="teal" title="which a and b reach the target?" times={[0.4, 1.4, 2.2, 3.0, 3.9, 6.6]} rows={[
        `u = ${fv(u)}   v = ${fv(v)}   target = ${fv(w)}`,
        'want  a·u + b·v = target',
        eq(0), eq(1),
        `solve the two lines: a = ${fn(co[0])}, b = ${fn(co[1])}`,
        `check: ${fn(co[0])}·u + ${fn(co[1])}·v = ${fv([co[0] * u[0] + co[1] * v[0], co[0] * u[1] + co[1] * v[1]])}`,
      ]} />
    </group>
  );
}
function SpanScene({ k }: { k: SpanKey }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.2)), lat = ease(seg(t, 1.5, 3.0)), w = ease(seg(t, 3.2, 3.8)), cb = ease(seg(t, 4.0, 5.0));
  const S = SPAN.find((q) => q.key === k)!;
  const co = S.coef;
  return (
    <group>
      <Plane title={k === 'indep' ? 'two arrows that point different ways' : 'the second arrow lies along the first'}>
        {S.lattice.map((p, i) => <Pt key={i} v={[p[0] * lat, p[1] * lat]} color="#94a3b8" r={0.05} z={0.05} />)}
        {k === 'dep' && <Seg a={[-S.u[0] * 5, -S.u[1] * 5]} b={[S.u[0] * 5, S.u[1] * 5]} color="#cbd5e1" width={2} z={0.04} />}
        <Arrow to={[S.u[0] * a, S.u[1] * a]} color={COL.blu} width={3.6} label="u" labelAt={0.9} />
        <Arrow to={[S.v[0] * a, S.v[1] * a]} color={COL.grn} width={3.6} label="v" labelAt={0.9} side={-1} />
        {w > 0 && <Pt v={S.w} color={COL.org} r={0.11} label="target" lc={COL.org} dx={0.1} dy={0.25} />}
        {k === 'indep' && co && cb > 0 && (
          <group>
            <Arrow to={[S.u[0] * co[0] * cb, S.u[1] * co[0] * cb]} color={COL.blu} width={2.4} dashed />
            <Arrow from={[S.u[0] * co[0], S.u[1] * co[0]]} to={[S.u[0] * co[0] + S.v[0] * co[1] * cb, S.u[1] * co[0] + S.v[1] * co[1] * cb]} color={COL.grn} width={2.4} dashed />
          </group>
        )}
      </Plane>
      <DataCard position={[CARD_X, 0.7, 0]} tone={k === 'indep' ? 'teal' : 'rose'} title={k === 'indep' ? 'independent: fills the plane' : 'dependent: one line only'}
        rows={[`u = ${fv(S.u)},  v = ${fv(S.v)}`, `det [u v] = ${fn(S.det)}`, `rank = ${S.rank}`, 'grey dots: a·u + b·v, a, b in −2..2']} />
      <StepCard from={3.4} gap={0.6} position={[CARD_X, -1.65, 0]} tone="amber" title="reach the target?"
        rows={k === 'indep' && co ? [`yes: ${fn(co[0])}·u + ${fn(co[1])}·v`, `= ${fv([co[0] * S.u[0] + co[1] * S.v[0], co[0] * S.u[1] + co[1] * S.v[1]])}`, 'every point has exactly one recipe'] : ['no: the target is off the line', 'v adds nothing new: v = 0.5·u', 'a column that is a mix of the others', 'is wasted']} />
    </group>
  );
}
type SpanMv = 'hand' | SpanKey;
export function SpanMovie() {
  return (
    <CycleMovie<SpanMv> keys={['hand', 'indep', 'dep']} camera={CAM} label="Columns" dur={(k) => (k === 'hand' ? 8.4 : 5.4)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: how much u and v reach the target' : 'Span = everything you can build from u and v')}
      name={(k) => (k === 'hand' ? 'by hand' : k === 'indep' ? 'independent' : 'one is a copy')} render={(k) => (k === 'hand' ? <SpanHandScene /> : <SpanScene k={k} />)} />
  );
}

/* ================= 10. rank: the plane collapses ================= */
/** worked by hand: two different inputs, the same output */
function RankHandScene() {
  const t = useSceneTime(), S = INV.S, D = INV.x, sh = INV.manyShift, x2: V2 = [D[0] + sh[0], D[1] + sh[1]];
  const s = ease(seg(t, 4.4, 6.4)), M = lerpM(I2, S, s);
  const term = (x: V2, r: 0 | 1) => `${fn(S[r][0])}·${fn(x[0])} + ${fn(S[r][1])}·${x[1] < 0 ? `(${fn(x[1])})` : fn(x[1])}`;
  const o1 = mul(S, D), o2 = mul(S, x2);
  return (
    <group>
      <Plane title="a rank-1 matrix: two inputs land on the same spot">
        <GridM M={M} />
        <Seg a={[-RANK_LINE_DIR[0] * 9, -RANK_LINE_DIR[1] * 9]} b={[RANK_LINE_DIR[0] * 9, RANK_LINE_DIR[1] * 9]} color={COL.red} width={2.4} z={0.07} />
        <Pt v={mul(M, D)} color={COL.org} r={0.12} label={s > 0.9 ? 'both land here' : 'D'} lc={COL.org} dy={0.3} />
        <Pt v={mul(M, x2)} color={COL.vio} r={0.08} label={s < 0.9 ? fv(x2) : undefined} lc={COL.vio} dy={-0.3} dx={0.3} />
      </Plane>
      <StepCard position={[4.1, 0.2, 0]} tone="rose" title="M · x for two different x" times={[0.4, 1.2, 1.9, 2.8, 3.5, 4.6]} rows={[
        `M = ${fm(S)}`,
        `x = ${fv(D)}:  ${term(D, 0)} = ${fn(o1[0])}`,
        `            ${term(D, 1)} = ${fn(o1[1])}`,
        `x = ${fv(x2)}: ${term(x2, 0)} = ${fn(o2[0])}`,
        `            ${term(x2, 1)} = ${fn(o2[1])}`,
        `same output ${fv(o1)} from two inputs: no way back`,
      ]} />
    </group>
  );
}
function RankScene({ target }: { target: number }) {
  const t = useSceneTime(), s = ease(seg(t, 0.5, 3.0)) * target, R = rankAt(s);
  const onLine = R.out.every((o) => Math.abs(o.v[0] * RANK_LINE_DIR[1] - o.v[1] * RANK_LINE_DIR[0]) < 1e-6);
  return (
    <group>
      <Plane title="a matrix whose second column drifts onto the first">
        <GridM M={R.M} />
        {onLine && <Seg a={[-RANK_LINE_DIR[0] * 9, -RANK_LINE_DIR[1] * 9]} b={[RANK_LINE_DIR[0] * 9, RANK_LINE_DIR[1] * 9]} color={COL.red} width={3} z={0.07} />}
        <Houses map={(v) => mul(R.M, v)} />
        <Arrow to={mul(R.M, [1, 0])} color={COL.red} width={3.4} label="col 1" labelAt={0.6} />
        <Arrow to={mul(R.M, [0, 1])} color={COL.grn} width={3.4} label="col 2" labelAt={0.6} side={-1} />
      </Plane>
      <DataCard position={[CARD_X, 0.7, 0]} tone={R.rank === 2 ? 'teal' : 'rose'} title={`M = ${fm(R.M)}`}
        rows={[`rank = ${R.rank}`, `determinant = ${fn(R.det)}`, `stretch along 1st direction: ${fn(R.s1)}`, `stretch along 2nd direction: ${fn(R.s2)}`]} />
      <StepCard from={2.4} gap={0.5} position={[CARD_X, -1.65, 0]} tone="amber" title={onLine ? 'all six on one line' : 'still two directions'}
        rows={onLine ? ['two different inputs now', 'give the same output:', 'no way back (no inverse)', 'two copied features do this'] : ['still two directions', 'push the second column', 'onto the first and watch']} />
    </group>
  );
}
type RankMv = 'hand' | 'half' | 'full';
export function RankMovie() {
  return (
    <CycleMovie<RankMv> keys={['hand', 'half', 'full']} camera={CAM} label="How far" dur={(k) => (k === 'hand' ? 7.6 : 3.8)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: two different inputs, one output' : 'Rank = how many directions survive')}
      name={(k) => (k === 'hand' ? 'by hand' : k === 'full' ? 'columns parallel' : 'half-way')} render={(k) => (k === 'hand' ? <RankHandScene /> : <RankScene target={k === 'full' ? 1 : 0.5} />)} />
  );
}

/* ================= 11. determinant = area scale ================= */
const tri = (p: V2[]) => Math.abs((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1])) / 2;
const TRI_IDS = ['A', 'E', 'F'];
function DetScene({ k }: { k: TKey }) {
  const t = useSceneTime(), s = ease(seg(t, 0.6, 2.8)), d = DET.find((q) => q.key === k)!;
  const cur = k === 'rotate' ? matAt('rotate', s) : lerpM(I2, d.M, s), c = [[0, 0], mul(cur, [1, 0]), mul(cur, [1, 1]), mul(cur, [0, 1])] as V2[];
  const dc = cur[0][0] * cur[1][1] - cur[0][1] * cur[1][0];
  const t0 = TRI_IDS.map((i) => H(i)), t1 = t0.map((v) => mul(cur, v));
  return (
    <group>
      <Plane title="the unit square and the triangle of houses A, E, F">
        <Fill pts={[[0, 0], [1, 0], [1, 1], [0, 1]]} color="#94a3b8" opacity={0.25} z={0.015} />
        <Fill pts={t0} color="#94a3b8" opacity={0.15} z={0.012} />
        <Fill pts={c} color={dc < 0 ? COL.red : COL.blu} opacity={0.4} z={0.02} />
        <Fill pts={t1} color={dc < 0 ? COL.red : COL.org} opacity={0.3} z={0.018} />
        <Path pts={[...c, c[0]]} color={dc < 0 ? COL.red : COL.blu} width={2.6} z={0.06} />
        <Path pts={[...t1, t1[0]]} color={dc < 0 ? COL.red : COL.org} width={2.6} z={0.06} />
        {TRI_IDS.map((i, n) => <Pt key={i} v={t1[n]} color={COL.org} label={i} lc={COL.org} />)}
        <Arrow to={c[1]} color={COL.red} label="e₁" width={3.2} labelAt={0.6} />
        <Arrow to={c[3]} color={COL.grn} label="e₂" width={3.2} labelAt={0.6} side={-1} />
      </Plane>
      <StepCard position={[CARD_X, 0.7, 0]} tone="teal" title={`${d.name}: M = ${fm(d.M)}`} times={[0.3, 1.0, 1.7, 2.4, 3.0, 3.6]} rows={[
        'determinant = a·d − b·c',
        `a·d = ${fn(d.M[0][0])}·${fn(d.M[1][1])} = ${fn(d.M[0][0] * d.M[1][1])}`,
        `b·c = ${fn(d.M[0][1])}·${fn(d.M[1][0])} = ${fn(d.M[0][1] * d.M[1][0])}`,
        `det = ${fn(d.M[0][0] * d.M[1][1])} − ${fn(d.M[0][1] * d.M[1][0])} = ${fn(d.det)}`,
        `square area: 1 → ${fn(d.area)}`,
        `triangle area: ${fn(tri(t0))} → ${fn(tri(t1))}`,
      ]} />
      <StepCard from={3.8} position={[CARD_X, -1.65, 0]} tone={d.det <= 0 ? 'rose' : 'slate'} title="what the number says"
        rows={d.area < 1e-9 ? ['0: flattened, area gone', 'no inverse'] : d.det < 0 ? ['negative: space was mirrored', 'sizes scale by |det| = 1'] : [d.area > 1 ? 'every shape grows' : d.area < 1 ? 'every shape shrinks' : 'every shape keeps its area', `by the factor ${fn(d.area)}`]} />
    </group>
  );
}
export function DetMovie() {
  return (
    <CycleMovie<TKey> keys={TF.map((x) => x.key)} camera={CAM} label="Matrix" dur={() => 5.0}
      cap={(k) => `${tf(k).name}: the determinant is the area scale factor`}
      name={(v) => tf(v).name} render={(k) => <DetScene k={k} />} />
  );
}

/* ================= 12. inverse and solving A x = b ================= */
function InvScene({ ok }: { ok: boolean }) {
  const t = useSceneTime(), f = ease(seg(t, 0.5, 2.5)), bk = ok ? ease(seg(t, 3.4, 5.4)) : 0;
  const A = ok ? INV.A : INV.S, s = f * (1 - bk), M = lerpM(I2, A, s);
  const sh = INV.manyShift, x2: V2 = [INV.x[0] + sh[0], INV.x[1] + sh[1]];
  return (
    <group>
      <Plane title={ok ? 'run the move, then run it backwards' : 'a move that flattens the plane'}>
        <GridM M={M} />
        {!ok && <Seg a={[-RANK_LINE_DIR[0] * 9, -RANK_LINE_DIR[1] * 9]} b={[RANK_LINE_DIR[0] * 9, RANK_LINE_DIR[1] * 9]} color={COL.red} width={2.4} z={0.07} />}
        <Pt v={mul(M, INV.x)} color={COL.org} r={0.11} label={ok ? 'x → b' : 'D'} lc={COL.org} dy={0.28} />
        {!ok && <Pt v={mul(M, x2)} color={COL.vio} r={0.09} label="D + (2, −4)" lc={COL.vio} dy={-0.3} dx={0.3} />}
        {!ok && f > 0.9 && <Pt v={INV.bs} color={COL.red} r={0.11} label="target b: no input lands here" lc={COL.red} dx={0.15} dy={0.2} />}
        {ok && f > 0.9 && <Pt v={INV.b} color="#94a3b8" r={0.08} z={0.07} />}
      </Plane>
      <StepCard position={[CARD_X + 0.2, 0.9, 0]} tone={ok ? 'teal' : 'rose'} title={ok ? `A = ${fm(INV.A)}` : `A = ${fm(INV.S)}`} times={ok ? [0.4, 1.0, 1.7, 2.6, 3.0] : [0.4, 1.2, 2.0, 2.8, 3.4]}
        rows={ok ? [`x = D = ${fv(INV.x)}`, `A x, top:    ${fn(A[0][0])}·${INV.x[0]} + ${fn(A[0][1])}·${INV.x[1]} = ${fn(INV.b[0])}`, `A x, bottom: ${fn(A[1][0])}·${INV.x[0]} + ${fn(A[1][1])}·${INV.x[1]} = ${fn(INV.b[1])}`, `det = a·d − b·c = ${fn(INV.det)}`, `A⁻¹ = ${fm(INV.Ai)}`]
          : [`det A = ${fn(A[0][0])}·${fn(A[1][1])} − ${fn(A[0][1])}·${fn(A[1][0])} = 0`, `A·D = ${fv(INV.sx)}`, `A·(D + (2, −4)) = ${fv(INV.sameOut)}`, 'same output: many x for one b', 'det 0: no inverse exists']} />
      <StepCard position={[CARD_X + 0.2, -1.75, 0]} tone="amber" title={ok ? 'solve A x = b' : 'cannot solve A x = b'} times={ok ? [3.4, 4.0, 4.8, 5.4] : [3.0, 3.6, 4.2, 4.8]}
        rows={ok ? [`b = ${fv(INV.b)}`, `A⁻¹b top:    ${fn(INV.Ai[0][0])}·${fn(INV.b[0])} ${sg(INV.Ai[0][1])} ${fn(Math.abs(INV.Ai[0][1]))}·${fn(INV.b[1])} = ${fn(INV.xr[0])}`, `A⁻¹b bottom: ${fn(INV.Ai[1][0])}·${fn(INV.b[0])} ${sg(INV.Ai[1][1])} ${fn(Math.abs(INV.Ai[1][1]))}·${fn(INV.b[1])} = ${fn(INV.xr[1])}`, `x = ${fv(INV.xr)}: back to house D`]
          : [`target b = ${fv(INV.bs)}`, `${fn(INV.offLine)} away from the line`, 'no x gives it: no solution;', 'when one does, there are many']} />
    </group>
  );
}
export function InverseMovie() {
  return (
    <CycleMovie<'ok' | 'flat'> keys={['ok', 'flat']} camera={CAM} label="Matrix" dur={(k) => (k === 'ok' ? 6.8 : 5.8)}
      cap={(k) => (k === 'ok' ? 'Solve A x = b: run the move backwards' : 'A flattened plane has no way back')}
      name={(v) => (v === 'ok' ? 'invertible' : 'singular (rank 1)')} render={(k) => <InvScene ok={k === 'ok'} />} />
  );
}

/* ================= 13. eigenvectors ================= */
/** worked by hand: two test arrows through M; one turns, one only stretches */
function EigHandScene() {
  const t = useSceneTime(), M = EIGM[0].M, va: V2 = [1, 0], vb: V2 = [1, 1], oa = mul(M, va), ob = mul(M, vb);
  const a1 = ease(seg(t, 0.4, 1.2)), a2 = ease(seg(t, 1.6, 2.6)), b1 = ease(seg(t, 3.6, 4.4)), b2 = ease(seg(t, 4.8, 5.8));
  const lam = ob[0] / vb[0];
  const lerpV = (v: V2, k: number): V2 => [v[0] * k, v[1] * k];
  const term = (v: V2, r: 0 | 1) => `${fn(M[r][0])}·${v[0]} + ${fn(M[r][1])}·${v[1]}`;
  return (
    <group>
      <Plane title="does the arrow keep its direction?">
        <Seg a={[-vb[0] * 8, -vb[1] * 8]} b={[vb[0] * 8, vb[1] * 8]} color="#86efac" width={2} z={0.04} />
        <Arrow to={lerpV(va, a1)} color="#94a3b8" width={3} label="v" labelAt={0.55} side={-1} />
        {a2 > 0 && <Arrow to={lerpV(oa, a2)} color={COL.blu} width={3.4} label="M v" labelAt={0.9} />}
        <Arrow to={lerpV(vb, b1)} color="#94a3b8" width={3} label={b1 > 0.9 ? 'w' : undefined} labelAt={0.5} side={-1} />
        {b2 > 0 && <Arrow to={lerpV(ob, b2)} color={COL.grn} width={3.6} label={b2 > 0.9 ? 'M w' : undefined} labelAt={0.85} />}
      </Plane>
      <StepCard position={[4.1, 0.2, 0]} tone="violet" title="test two arrows through M" times={[0.3, 0.9, 1.7, 2.6, 3.4, 4.2, 5.2, 6.0]} rows={[
        `M = ${fm(M)}`,
        `try v = ${fv(va)}`,
        `M v = (${term(va, 0)}, ${term(va, 1)})`,
        `    = ${fv(oa)}: not along ${fv(va)}, it turned`,
        `try w = ${fv(vb)}`,
        `M w = (${term(vb, 0)}, ${term(vb, 1)})`,
        `    = ${fv(ob)} = ${fn(lam)}·${fv(vb)}`,
        `w only stretched: eigenvector, λ = ${fn(lam)}`,
      ]} />
    </group>
  );
}
function EigScene({ k }: { k: EKey }) {
  const t = useSceneTime(), s = ease(seg(t, 0.6, 3.0)), E = EIG.find((q) => q.key === k)!;
  const M = lerpM(I2, E.M, s);
  return (
    <group>
      <Plane title="twelve arrows go through the matrix; green ones keep their direction">
        {E.ev.map((e, i) => <Seg key={i} a={[-e.v[0] * 8, -e.v[1] * 8]} b={[e.v[0] * 8, e.v[1] * 8]} color={i === 0 ? '#fdba74' : '#86efac'} width={2.4} z={0.04} />)}
        {E.spokes.map((sp, i) => {
          const o = mul(M, [sp.v[0] * 1.2, sp.v[1] * 1.2]), stay = Math.abs(sp.v[0] * sp.out[1] - sp.v[1] * sp.out[0]) / Math.hypot(...sp.out) < 1e-6;
          return (
            <group key={i}>
              <Seg a={[0, 0]} b={[sp.v[0] * 1.2, sp.v[1] * 1.2]} color="#cbd5e1" width={1.2} z={0.05} />
              <Arrow to={o} color={stay ? COL.grn : COL.blu} width={stay ? 3.2 : 2.2} />
            </group>
          );
        })}
      </Plane>
      <DataCard position={[CARD_X, 0.7, 0]} tone="violet" title={`${E.name}: M = ${fm(E.M)}`}
        rows={E.ev.length === 0 ? ['no real eigenvector:', 'every arrow turns', 'trace = 0, det = 1'] : E.ev.map((e, i) => `λ${i + 1} = ${fn(e.l)}  along ${fv([+e.v[0].toFixed(2), +e.v[1].toFixed(2)])}`).concat(`trace ${fn(E.trace)} = λ₁ + λ₂`, `det ${fn(E.det)} = λ₁ · λ₂`)} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title="M v = λ v" rows={E.checks.length === 0 ? ['nothing to check:', 'rotations have no stay-put', 'direction'] : E.checks.map((c) => `M·${fv([+c.v[0].toFixed(2), +c.v[1].toFixed(2)])} = ${fv([+c.Av[0].toFixed(2), +c.Av[1].toFixed(2)])}`).concat(E.ev.length === 1 ? ['only one direction survives', '(a shear has one eigenvector)'] : ['stretched by λ, not turned'])} />
    </group>
  );
}
type EigMv = 'hand' | EKey;
export function EigenMovie() {
  return (
    <CycleMovie<EigMv> keys={['hand', 'sym', 'shear', 'rot']} camera={CAM} label="Matrix" dur={(k) => (k === 'hand' ? 8.0 : 3.6)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: one arrow turns, one only stretches' : 'Eigenvectors only get longer or shorter')}
      name={(k) => (k === 'hand' ? 'by hand' : EIG.find((q) => q.key === k)!.name)} render={(k) => (k === 'hand' ? <EigHandScene /> : <EigScene k={k} />)} />
  );
}

/* ================= 14. power iteration ================= */
/** worked by hand: multiply, measure the length, divide: two rounds */
function PowerHandScene() {
  const t = useSceneTime(), M = MSR_MATS.sym.M, v0: V2 = [1, 0], m0 = mul(M, v0), l0 = Math.hypot(m0[0], m0[1]), v1 = POWER[1].v, m1 = mul(M, v1), l1 = Math.hypot(m1[0], m1[1]), v2 = POWER[2].v;
  const sc = 2.6, g = (a: number, b: number) => ease(seg(t, a, b));
  const dir: V2 = [Math.SQRT1_2, Math.SQRT1_2], k = (v: V2, f: number): V2 => [v[0] * sc * f, v[1] * sc * f];
  return (
    <group>
      <Plane title="multiply by M, shrink back to length 1, repeat">
        <Seg a={[-dir[0] * 8, -dir[1] * 8]} b={[dir[0] * 8, dir[1] * 8]} color="#86efac" width={2.4} z={0.04} />
        <Arrow to={k(v0, g(0.3, 1.0))} color="#94a3b8" width={2.4} label="v0" labelAt={0.6} side={-1} />
        {t > 1.6 && <Arrow to={[m0[0] * 0.9 * g(1.6, 2.6), m0[1] * 0.9 * g(1.6, 2.6)]} color="#93c5fd" width={2} dashed />}
        {t > 3.6 && <Arrow to={k(v1, g(3.6, 4.4))} color={COL.org} width={3} label="v1" labelAt={1.12} side={-1} />}
        {t > 5.2 && <Arrow to={[m1[0] * 0.9 * g(5.2, 6.0), m1[1] * 0.9 * g(5.2, 6.0)]} color="#93c5fd" width={2} dashed />}
        {t > 7.0 && <Arrow to={k(v2, g(7.0, 7.8))} color={COL.red} width={3.4} label="v2" labelAt={1.15} side={1} />}
      </Plane>
      <StepCard position={[4.1, 0.2, 0]} tone="amber" title="two rounds of power iteration" times={[0.3, 1.5, 2.8, 3.5, 5.0, 6.4, 7.0]} rows={[
        `M = ${fm(M)}    v0 = ${fv(v0)}`,
        `M v0 = ${fv(m0)}`,
        `length √(${fn(m0[0])}² + ${fn(m0[1])}²) = ${fn(l0)}`,
        `v1 = M v0 / ${fn(l0)} = ${fv([+v1[0].toFixed(2), +v1[1].toFixed(2)] as V2)}`,
        `M v1 = ${fv([+m1[0].toFixed(2), +m1[1].toFixed(2)] as V2)}, length ${fn(l1)}`,
        `v2 = M v1 / ${fn(l1)} = ${fv([+v2[0].toFixed(2), +v2[1].toFixed(2)] as V2)}`,
        `error: ${fn(+POWER[0].angErr.toFixed(1))}° → ${fn(+POWER[1].angErr.toFixed(1))}° → ${fn(+POWER[2].angErr.toFixed(1))}°`,
      ]} />
    </group>
  );
}
function PowerScene({ n }: { n: number }) {
  const t = useSceneTime(), upto = seg(t, 0.3, 0.3 + n * 0.45) * n;
  const sc = 2.6, st = POWER[n];
  const dir: V2 = [Math.SQRT1_2, Math.SQRT1_2];
  return (
    <group>
      <Plane title="apply M, rescale to length 1, repeat">
        <Seg a={[-dir[0] * 8, -dir[1] * 8]} b={[dir[0] * 8, dir[1] * 8]} color="#86efac" width={2.4} z={0.04} />
        {POWER.slice(0, n + 1).map((p, i) => i <= upto + 0.01 && <Arrow key={i} to={[p.v[0] * sc, p.v[1] * sc]} color={i === n ? COL.org : '#94a3b8'} width={i === n ? 3.6 : 1.8} label={i === n || i === 0 ? `v${i}` : undefined} labelAt={1.12} size={0.13} />)}
        <Label position={[P([dir[0] * 4.2, dir[1] * 4.2])[0] + 0.1, P([dir[0] * 4.2, dir[1] * 4.2])[1] + 0.2, 0.1]} size={0.12} color={COL.grn}>true eigenvector (1, 1)/√2</Label>
      </Plane>
      <DataCard position={[CARD_X, 0.7, 0]} tone="amber" title={`after ${n} multiplication${n === 1 ? '' : 's'}`}
        rows={[`v = ${fv([+st.v[0].toFixed(3), +st.v[1].toFixed(3)])}`, `angle error ${fn(+st.angErr.toFixed(2))}°`, `λ estimate vᵀMv = ${st.ray.toFixed(3)}`, 'true λ = 3']} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="slate" title="why it works" rows={['M stretches the λ = 3 part', 'by 3 each time but the', 'λ = 1 part only by 1,', 'so the first one wins']} />
    </group>
  );
}
type PowMv = 'hand' | number;
export function PowerMovie() {
  return (
    <CycleMovie<PowMv> keys={['hand', ...POWER_STEPS.filter((x) => x > 0)]} auto={['hand', 8]} start="hand" camera={CAM} label="Iterations" dur={(k) => (k === 'hand' ? 9.4 : Math.max(2, (k as number) * 0.5 + 1))}
      cap={(k) => (k === 'hand' ? '1 · Worked example: two rounds of multiply, measure, divide' : 'Multiply and rescale, again and again')}
      name={(k) => (k === 'hand' ? 'by hand' : `${k}`)} render={(k) => (k === 'hand' ? <PowerHandScene /> : <PowerScene n={k as number} />)} />
  );
}

/* ================= 15. SVD ================= */
function SvdScene({ k, hand = false }: { k: SKey; hand?: boolean }) {
  const t = useSceneTime() - (hand ? 4.2 : 0), u = ease(seg(t, 0.4, 1.8)) + ease(seg(t, 2.2, 3.6)) + ease(seg(t, 4.0, 5.4));
  const S = SVD2.find((q) => q.key === k)!, M = svdStage(k, u);
  const phase = t < 2.0 ? 'Vᵀ: turn' : t < 3.9 ? 'Σ: stretch along the axes' : 'U: turn again';
  const ring = Array.from({ length: 73 }, (_, i) => mul(M, [1.4 * Math.cos((i / 72) * 2 * Math.PI), 1.4 * Math.sin((i / 72) * 2 * Math.PI)]) as V2);
  return (
    <group>
      <Plane title={hand && t < 0 ? 'first find the stretches σ, then watch the three moves' : `step ${u < 1.01 ? 1 : u < 2.01 ? 2 : 3} of 3: ${phase}`}>
        <GridM M={M} color="#bfdbfe" />
        <Path pts={ring} color={COL.vio} width={3} z={0.07} />
        <Arrow to={mul(M, [S.v1[0] * 1.4, S.v1[1] * 1.4])} color={COL.red} width={3.4} label="σ₁" labelAt={1.08} />
        <Arrow to={mul(M, [S.v2[0] * 1.4, S.v2[1] * 1.4])} color={COL.grn} width={3.4} label="σ₂" labelAt={1.15} />
        <Houses map={(v) => mul(M, v)} labels={false} dim />
      </Plane>
      {hand ? (() => {
        const A = S.M, a = A[0][0] ** 2 + A[1][0] ** 2, bb = A[0][0] * A[0][1] + A[1][0] * A[1][1], c = A[0][1] ** 2 + A[1][1] ** 2;
        return (
          <StepCard position={[CARD_X + 0.4, 0.7, 0]} tone="violet" title="finding σ by hand" times={[0.3, 1.1, 2.0, 2.9, 4.4]} rows={[
            `A = ${fm(A)}`,
            `AᵀA = ${fm([[a, bb], [bb, c]])}`,
            `its eigenvalues: ${fn(S.s1 ** 2)} and ${fn(S.s2 ** 2)}`,
            `σ = √eigenvalue = ${S.s1.toFixed(2)}, ${S.s2.toFixed(2)}`,
            `then: turn, stretch by σ, turn`,
          ]} />
        );
      })() : (
        <DataCard position={[CARD_X, 0.7, 0]} tone="violet" title={`A = ${fm(S.M)} = U Σ Vᵀ`}
          rows={[`Vᵀ turns by ${fn(-S.thV)}°`, `Σ = diag(${S.s1.toFixed(2)}, ${S.s2.toFixed(2)})`, `U turns by ${fn(S.thU)}°`, `rank ${S.rank}; rebuild error ${S.resid.toExponential(0)}`]} />
      )}
      <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title="reading the ellipse" rows={[`long half-axis σ₁ = ${S.s1.toFixed(2)}`, `short half-axis σ₂ = ${S.s2.toFixed(2)}`, S.rank === 1 ? 'σ₂ = 0: the circle is a segment' : 'drop σ₂ and you keep the best', 'rank-1 approximation']} />
    </group>
  );
}
type SvdMv = 'hand' | SKey;
export function SvdMovie() {
  return (
    <CycleMovie<SvdMv> keys={['hand', 'shear', 'sym', 'rank1']} camera={CAM} label="Matrix" dur={(k) => (k === 'hand' ? 10.6 : 6)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: find σ, then turn, stretch, turn' : 'Every matrix = turn, stretch along the axes, turn')}
      name={(k) => (k === 'hand' ? 'by hand' : SVD2.find((q) => q.key === k)!.name)} render={(k) => (k === 'hand' ? <SvdScene k="shear" hand /> : <SvdScene k={k} />)} />
  );
}

/* ================= 16. low-rank picture ================= */
const CELL = 0.28;
function Grid8({ x0, y0, vals, g, title }: { x0: number; y0: number; vals: number[][]; g: number; title: string }) {
  return (
    <group>
      <Label position={[x0 + 4 * CELL, y0 + 8 * CELL + 0.22, 0]} size={0.13} color="#334155">{title}</Label>
      {vals.map((row, i) => row.map((v, j) => {
        const c = Math.max(0, Math.min(1, v)), sh = Math.round(255 - (255 - 15) * c * g);
        return <mesh key={`${i}-${j}`} position={[x0 + (j + 0.5) * CELL, y0 + (7.5 - i) * CELL, 0]}><planeGeometry args={[CELL * 0.94, CELL * 0.94]} /><meshBasicMaterial color={`rgb(${sh},${sh},${Math.min(255, sh + 8)})`} toneMapped={false} /></mesh>;
      }))}
    </group>
  );
}
function LowRankScene({ k }: { k: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.6));
  const st = LOWRANK.steps[k - 1], smax = LOWRANK.s[0];
  return (
    <group>
      <Grid8 x0={-4.8} y0={-0.8} vals={PIC_VALS} g={1} title="original 8 × 8 picture" />
      <Grid8 x0={-1.6} y0={-0.8} vals={st.R} g={g} title={`rebuilt from ${k} term${k > 1 ? 's' : ''}`} />
      {LOWRANK.s.slice(0, 8).map((sv, i) => {
        const h = Math.max(0.02, (sv / smax) * 1.1), x = -4.6 + i * 0.5;
        return (
          <group key={i}>
            <mesh position={[x, -2.3 + h / 2, 0]}><boxGeometry args={[0.34, h, 0.1]} /><meshStandardMaterial color={i < k ? COL.vio : '#cbd5e1'} /></mesh>
            <Label position={[x, -2.47, 0]} size={0.1} color={COL.slate}>{`σ${i + 1}`}</Label>
          </group>
        );
      })}
      <Label position={[-2.4, -1.05, 0]} size={0.12} color="#334155">singular values: purple ones are kept</Label>
      <DataCard position={[CARD_X, 0.7, 0]} tone="violet" title={`keep ${k} of ${LOWRANK.rank} terms`}
        rows={[`numbers stored: ${st.store} (was ${LOWRANK.full})`, `energy kept ${(st.energy * 100).toFixed(1)}%`, `error ‖A − A${k}‖ = ${st.tail.toFixed(2)}`, `pixels right after rounding: ${st.hit}/64`]} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title="why the biggest σ" rows={['error² = sum of dropped σ²', `= ${st.tail.toFixed(2)}² = ${(st.tail ** 2).toFixed(2)}`, 'LoRA: a weight update is', 'stored as two thin matrices']} />
    </group>
  );
}
const PIC_VALS = LOWRANK.steps[0].R.map((r, i) => r.map((_, j) => (['..####..', '.#....#.', '#.#..#.#', '#......#', '#.#..#.#', '#..##..#', '.#....#.', '..####..'][i][j] === '#' ? 1 : 0)));
/** worked by hand: rebuild one pixel, adding one term at a time */
const PIX: [number, number] = [0, 2]; // first dark pixel of the picture (row 0, column 2)
function LowRankHandScene() {
  const t = useSceneTime(), K = LOWRANK.ks.length, kk = Math.min(K, 1 + Math.floor(seg(t, 0.6, 0.6 + K * 1.5) * (K - 0.001)));
  const st = LOWRANK.steps[kk - 1], smax = LOWRANK.s[0];
  const prev = kk > 1 ? LOWRANK.steps[kk - 2].R[PIX[0]][PIX[1]] : 0, now = st.R[PIX[0]][PIX[1]];
  const cx = -1.6 + (PIX[1] + 0.5) * CELL, cy = -0.8 + (7.5 - PIX[0]) * CELL;
  return (
    <group>
      <Grid8 x0={-4.8} y0={-0.8} vals={PIC_VALS} g={1} title="original 8 × 8 picture" />
      <Grid8 x0={-1.6} y0={-0.8} vals={st.R} g={1} title={`rebuilt from ${kk} term${kk > 1 ? 's' : ''}`} />
      <mesh position={[cx, cy, 0.02]}><ringGeometry args={[0.19, 0.23, 24]} /><meshBasicMaterial color={COL.red} toneMapped={false} /></mesh>
      <mesh position={[-4.8 + (PIX[1] + 0.5) * CELL, cy, 0.02]}><ringGeometry args={[0.19, 0.23, 24]} /><meshBasicMaterial color={COL.red} toneMapped={false} /></mesh>
      {LOWRANK.s.slice(0, 8).map((sv, i) => {
        const h = Math.max(0.02, (sv / smax) * 1.1), x = -4.6 + i * 0.5;
        return (
          <group key={i}>
            <mesh position={[x, -2.3 + h / 2, 0]}><boxGeometry args={[0.34, h, 0.1]} /><meshStandardMaterial color={i < kk ? COL.vio : '#cbd5e1'} /></mesh>
            <Label position={[x, -2.47, 0]} size={0.1} color={COL.slate}>{`σ${i + 1}`}</Label>
          </group>
        );
      })}
      <StepCard position={[CARD_X + 0.4, 0.5, 0]} tone="violet" title="one pixel (red ring), term by term" times={[0.4, ...LOWRANK.ks.map((_, i) => 0.6 + i * 1.5)]} rows={[
        `true value of the pixel: ${PIC[PIX[0]][PIX[1]]}`,
        `1 term:  ${fn(+LOWRANK.steps[0].R[PIX[0]][PIX[1]].toFixed(2))}`,
        ...LOWRANK.ks.slice(1).map((q) => `${q} terms: ${fn(+LOWRANK.steps[q - 1].R[PIX[0]][PIX[1]].toFixed(2))}`),
      ]} />
      <DataCard position={[CARD_X + 0.4, -1.9, 0]} tone="amber" title="what each extra term costs" rows={[`now ${kk} term${kk > 1 ? 's' : ''}: ${fn(+prev.toFixed(2))} → ${fn(+now.toFixed(2))}`, `numbers stored: ${st.store} (was ${LOWRANK.full})`]} />
    </group>
  );
}
type LrMv = 'hand' | number;
export function LowRankMovie() {
  const ks = LOWRANK.ks;
  return (
    <CycleMovie<LrMv> keys={['hand', ...ks]} camera={CAM} label="Terms kept" dur={(k) => (k === 'hand' ? 10.6 : 2.6)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: one pixel rebuilt term by term' : 'More terms, sharper picture')}
      name={(k) => (k === 'hand' ? 'by hand' : `${k} term${k > 1 ? 's' : ''}`)} render={(k) => (k === 'hand' ? <LowRankHandScene /> : <LowRankScene k={k as number} />)} />
  );
}

/* ================= 17. quadratic forms ================= */
const QB: Box = { x0: -4.9, y0: -2.15, w: 6.2, h: 3.8, xr: [-4.08, 4.08], yr: [-2.5, 2.5] };
function QuadScene({ k, hand = false }: { k: QKey; hand?: boolean }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.5)), Q = QUAD.find((q) => q.key === k)!;
  const rings = [1, 3].map((c) => {
    const segs: V2[][] = []; let cur: V2[] = [];
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * 2 * Math.PI, q = Q.at(Math.cos(a), Math.sin(a)), r = q > 1e-9 ? Math.sqrt(c / q) : Infinity;
      if (r < 3) cur.push([Math.cos(a) * r * g, Math.sin(a) * r * g]); else { if (cur.length > 1) segs.push(cur); cur = []; }
    }
    if (cur.length > 1) segs.push(cur);
    return segs;
  });
  const sp = (v: V2, z = 0.06): Vec3 => at(QB, v[0], v[1], z);
  return (
    <group>
      <Frame b={QB} /><Label position={[QB.x0 + QB.w / 2, QB.y0 - 0.3, 0]} size={0.14} color="#334155">xᵀ M x: orange above zero, blue below zero</Label>
      <Heat b={QB} f={(x, y) => 0.5 + 0.5 * Math.max(-1, Math.min(1, Q.at(x, y) / 8)) * g} res={70} />
      {rings.flat().map((s, i) => <Line key={i} points={s.map((v) => sp(v))} color={COL.ink} lineWidth={1.4} />)}
      {Q.ev.map((e, i) => <Line key={`e${i}`} points={[sp([-e.v[0] * 3, -e.v[1] * 3], 0.07), sp([e.v[0] * 3, e.v[1] * 3], 0.07)]} color={i === 0 ? COL.red : COL.grn} lineWidth={2.4} dashed dashSize={0.1} gapSize={0.07} />)}
      {(hand ? Q.grads.slice(0, 1) : Q.grads).map((gr, i) => { const e: V2 = [gr.p[0] + gr.g[0] * (hand ? 0.2 : 0.12) * g, gr.p[1] + gr.g[1] * (hand ? 0.2 : 0.12) * g]; return (
        <group key={i}><Line points={[sp(gr.p, 0.08), sp(e, 0.08)]} color={COL.vio} lineWidth={2.4} /><mesh position={sp(e, 0.09)}><sphereGeometry args={[0.06, 10, 8]} /><meshBasicMaterial color={COL.vio} /></mesh></group>
      ); })}
      {hand ? (() => {
        const x = Q.grads[0].p, M = Q.M, Mx: V2 = [M[0][0] * x[0] + M[0][1] * x[1], M[1][0] * x[0] + M[1][1] * x[1]], val = x[0] * Mx[0] + x[1] * Mx[1];
        return (
          <group>
            <mesh position={sp(x, 0.12)}><sphereGeometry args={[0.1, 14, 10]} /><meshBasicMaterial color={COL.ink} /></mesh>
            <StepCard position={[CARD_X + 0.3, 0.3, 0]} tone="violet" title="one point of the bowl, by hand" times={[0.3, 1.2, 2.2, 3.2, 4.0, 4.8]} rows={[
              `M = ${fm(M)}    x = ${fv(x)}`,
              `M x top:    ${fn(M[0][0])}·${fn(x[0])} + ${fn(M[0][1])}·${fn(x[1])} = ${fn(Mx[0])}`,
              `M x bottom: ${fn(M[1][0])}·${fn(x[0])} + ${fn(M[1][1])}·${fn(x[1])} = ${fn(Mx[1])}`,
              `xᵀM x = ${fn(x[0])}·${fn(Mx[0])} + ${fn(x[1])}·${fn(Mx[1])} = ${fn(val)}`,
              val > 0 ? 'positive: this point is above zero' : 'negative: this point is below zero',
              `gradient 2Mx = ${fv(Q.grads[0].g)} (purple arrow)`,
            ]} />
          </group>
        );
      })() : (
        <group>
        <DataCard position={[CARD_X, 0.7, 0]} tone="violet" title={`${Q.name}: M = ${fm(Q.M)}`}
        rows={[`λ₁ = ${fn(Q.l1)} (red axis)`, `λ₂ = ${fn(Q.l2)} (green axis)`, Q.kind === 'bowl' ? 'both positive: a bowl, one minimum' : Q.kind === 'trough' ? 'one is zero: a flat-bottomed trough' : 'one is negative: a saddle']} />
        <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title="gradient = 2 M x" rows={[Q.kind === 'saddle' ? 'uphill on one axis, downhill' : 'always point away from the bottom', Q.kind === 'saddle' ? 'on the other: no minimum' : `lowest value along green axis: ${fn(Q.minVal)}`, 'step against them to descend']} />
        </group>
      )}
    </group>
  );
}
type QuadMv = 'hand' | QKey;
export function QuadMovie() {
  return (
    <CycleMovie<QuadMv> keys={['hand', 'pd', 'psd', 'indef']} camera={CAM} label="Matrix" dur={(k) => (k === 'hand' ? 6.6 : 3.4)}
      cap={(k) => (k === 'hand' ? '1 · Worked example: one point of the bowl' : 'Eigenvalue signs decide: bowl or saddle')}
      name={(k) => (k === 'hand' ? 'by hand' : QUAD.find((q) => q.key === k)!.name)} render={(k) => (k === 'hand' ? <QuadScene k="pd" hand /> : <QuadScene k={k} />)} />
  );
}

/* ================= 18. least squares as projection ================= */
const LB: Box = { x0: -4.9, y0: -1.7, w: 3.1, h: 3.1, xr: [0, 4], yr: [0, 10] };
const K3 = 0.22;
const p3 = (v: number[]): Vec3 => [v[0] * K3, v[1] * K3, v[2] * K3];
function Seg3({ a, b, color, w = 2.4, dashed = false }: { a: number[]; b: number[]; color: string; w?: number; dashed?: boolean }) {
  return <Line points={[p3(a), p3(b)]} color={color} lineWidth={w} dashed={dashed} dashSize={0.1} gapSize={0.07} />;
}
function Sheet({ c }: { c: number[][] }) {
  const geo = useMemo(() => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(c.flatMap((v) => p3(v)), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }, [c]);
  return <mesh geometry={geo}><meshBasicMaterial color={COL.blu} transparent opacity={0.16} side={2} toneMapped={false} /></mesh>;
}
function LsqScene({ best }: { best: boolean }) {
  const t = useSceneTime(), ya = ease(seg(t, 0.4, 1.2)), pl = ease(seg(t, 1.4, 2.4)), pj = ease(seg(t, 2.8, 4.2));
  const hat = best ? LSQ.hat : LSQ_OTHER.hat, y = LSQ.y;
  const cur = hat.map((h, i) => lerp(y[i], h, pj));
  const b0 = best ? LSQ.beta[0] : LSQ_OTHER.b0, b1 = best ? LSQ.beta[1] : LSQ_OTHER.b1;
  const corner = (c0: number, c1: number) => LSQ.ones.map((o, i) => c0 * o + c1 * LSQ.xs[i]);
  const sheet = [corner(-1, -0.5), corner(5, -0.5), corner(5, 2.8), corner(-1, 2.8)].map((v) => v.map((q) => q * pl));
  const err = best ? LSQ.resNorm : LSQ_OTHER.err;
  return (
    <group>
      <Frame b={LB} xl="size" yl="price" /><Label position={[LB.x0 + LB.w / 2, LB.y0 - 0.5, 0]} size={0.13} color="#334155">in data space: a line</Label>
      {[1, 2, 3].map((k) => <Line key={k} points={[at(LB, k, 0, 0.01), at(LB, k, 10, 0.01)]} color="#e2e8f0" lineWidth={1} />)}
      <Line points={[at(LB, 0, b0, 0.04), at(LB, 4, b0 + 4 * b1, 0.04)]} color={best ? COL.grn : COL.org} lineWidth={2.6} />
      {LSQ.xs.map((x, i) => <Line key={i} points={[at(LB, x, y[i], 0.05), at(LB, x, hat[i], 0.05)]} color={COL.red} lineWidth={2.2} dashed dashSize={0.07} gapSize={0.05} />)}
      {LSQ.xs.map((x, i) => <mesh key={`p${i}`} position={at(LB, x, y[i], 0.07)}><sphereGeometry args={[0.08, 12, 10]} /><meshStandardMaterial color={COL.blu} /></mesh>)}
      <group position={[-0.75, -0.6, 0]} rotation={[0.12, -0.785, 0]}>
        <Seg3 a={[0, 0, 0]} b={[10, 0, 0]} color="#94a3b8" w={1.2} /><Seg3 a={[0, 0, 0]} b={[0, 10, 0]} color="#94a3b8" w={1.2} /><Seg3 a={[0, 0, 0]} b={[0, 0, 10]} color="#94a3b8" w={1.2} />
        <Label position={[p3([10.9, 0, 0])[0], 0, 0]} size={0.11} color={COL.slate}>{'price A'}</Label>
        <Label position={[0, p3([0, 10.9, 0])[1], 0]} size={0.11} color={COL.slate}>{'price B'}</Label>
        <Label position={[0, 0, p3([0, 0, 10.9])[2]]} size={0.11} color={COL.slate}>{'price D'}</Label>
        {pl > 0 && <Sheet c={sheet} />}
        <Seg3 a={[0, 0, 0]} b={y.map((v) => v * ya)} color={COL.blu} w={3.4} />
        {pj > 0 && <Seg3 a={[0, 0, 0]} b={cur} color={best ? COL.grn : COL.org} w={3.4} />}
        <Seg3 a={cur} b={y} color={COL.red} w={2.6} dashed />
        <mesh position={p3(y.map((v) => v * ya))}><sphereGeometry args={[0.09, 12, 10]} /><meshStandardMaterial color={COL.blu} /></mesh>
        <mesh position={p3(cur)}><sphereGeometry args={[0.09, 12, 10]} /><meshStandardMaterial color={best ? COL.grn : COL.org} /></mesh>
        <Label position={[p3(y)[0] + 0.2, p3(y)[1] + 0.25, p3(y)[2]]} size={0.12} color={COL.blu}>y = sale prices</Label>
        <Label position={[p3(cur)[0] + 0.5, p3(cur)[1] - 0.05, p3(cur)[2]]} size={0.12} color={best ? COL.grn : COL.org}>fit</Label>
      </group>
      <Label position={[-0.6, -2.45, 0]} size={0.13} color="#334155">in price space: arrow y and a flat sheet</Label>
      <StepCard position={[CARD_X + 0.1, -0.3, 0]} tone={best ? 'teal' : 'amber'} title={best ? 'normal equations, by hand' : 'another line'}
        times={best ? [0.3, 0.9, 1.7, 2.6, 3.6, 4.6] : [0.3, 1.0, 2.0, 3.0]}
        rows={best ? [`houses ${LSQ.ids.join(', ')}: size ${LSQ.xs.join(', ')}, price ${LSQ.y.join(', ')}`, `XᵀX = ${fm(LSQ.XtX)}   (sums of 1, x, x²)`, `Xᵀy = ${fv(LSQ.Xty)}   (sums of y, x·y)`, `β = (XᵀX)⁻¹Xᵀy = ${fv([+LSQ.beta[0].toFixed(3), +LSQ.beta[1].toFixed(3)])}`, `fit ${LSQ.hat.map((h) => fn(+h.toFixed(2))).join(', ')}; leftover ${LSQ.res.map((h) => fn(+h.toFixed(2))).join(', ')}`, `leftover · columns = ${LSQ.orth.map((v) => Math.abs(v) < 1e-9 ? '0' : v.toFixed(3)).join(', ')}: a right angle`]
          : [`intercept ${fn(b0)}, slope ${fn(b1)}`, `fit ${LSQ_OTHER.hat.map((h) => fn(+h.toFixed(2))).join(', ')}`, `error ${err.toFixed(3)} (best is ${LSQ.resNorm.toFixed(3)})`, 'its leftover is not at a right angle to the sheet']} />
    </group>
  );
}
export function LeastSquaresMovie() {
  return (
    <CycleMovie<'best' | 'other'> keys={['best', 'other']} camera={CAM} label="Line" dur={() => 6.2}
      cap={(k) => (k === 'best' ? 'Best fit = closest point of the sheet to y' : 'Any other line leaves a longer, tilted leftover')}
      name={(v) => (v === 'best' ? 'least squares' : 'another line')} render={(k) => <LsqScene best={k === 'best'} />} />
  );
}
