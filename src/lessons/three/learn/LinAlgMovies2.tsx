/**
 * Linear-algebra story movies, part 2: span and rank, determinant, inverse, eigenvectors, power iteration, SVD,
 * low-rank pictures, quadratic forms, least squares. Numbers from linalgStoryData.ts.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { DataCard } from '../iso';
import { Label, type Vec3 } from '../parts';
import { Frame, Heat, Pills, at, type Box } from './ml1Plot';
import { Arrow, COL, Fill, GridM, P, Path, Plane, Pt, Seg } from './LinAlgKit';
import { Houses, fm, fn, fv } from './LinAlgMovies';
import { mul } from './MsrLinAlgMath';
import {
  DET, EIG, H, INV, LOWRANK, LSQ, LSQ_OTHER, POWER, POWER_STEPS, QUAD, RANK_LINE_DIR, SPAN, SVD2, TF, lerpM, matAt, rankAt, svdStage, I2, tf,
  type EKey, type QKey, type SKey, type SpanKey, type TKey, type V2,
} from './linalgStoryData';

const CAM: [number, number, number] = [0, 0, 7.9];
const CARD_X = 3.3;

/* ================= 9. span and independence ================= */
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
      <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title="reach the target?"
        rows={k === 'indep' && co ? [`yes: ${fn(co[0])}·u + ${fn(co[1])}·v`, `= ${fv([co[0] * S.u[0] + co[1] * S.v[0], co[0] * S.u[1] + co[1] * S.v[1]])}`, 'every point has exactly one recipe'] : ['no: the target is off the line', 'v adds nothing new: v = 0.5·u', 'a column that is a mix of the others', 'is wasted']} />
    </group>
  );
}
export function SpanMovie() {
  const [k, setK] = useState<SpanKey>('indep');
  return (
    <Movie3D key={k} duration={5.4} once camera={CAM} caption={() => 'Span = everything you can build from u and v'}
      controls={<Pills label="Columns" opts={['indep', 'dep'] as const} value={k} set={setK} name={(v) => (v === 'indep' ? 'independent' : 'one is a copy')} />}>
      <SpanScene k={k} />
    </Movie3D>
  );
}

/* ================= 10. rank: the plane collapses ================= */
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
      <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title={onLine ? 'all six on one line' : 'still two directions'}
        rows={onLine ? ['two different inputs now', 'give the same output:', 'no way back (no inverse)', 'two copied features do this'] : ['still two directions', 'push the second column', 'onto the first and watch']} />
    </group>
  );
}
export function RankMovie() {
  const [tg, setTg] = useState<0.5 | 1>(1);
  return (
    <Movie3D key={tg} duration={3.8} once camera={CAM} caption={() => 'Rank = how many directions survive'}
      controls={<Pills label="How far" opts={[0.5, 1] as const} value={tg} set={setTg} name={(v) => (v === 1 ? 'columns parallel' : 'half-way')} />}>
      <RankScene target={tg} />
    </Movie3D>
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
      <DataCard position={[CARD_X, 0.7, 0]} tone="teal" title={`${d.name}: M = ${fm(d.M)}`}
        rows={['determinant = a·d − b·c', `= ${fn(d.M[0][0])}·${fn(d.M[1][1])} − ${fn(d.M[0][1])}·${fn(d.M[1][0])} = ${fn(d.det)}`, `square area: 1 → ${fn(Math.abs(dc))}`, `triangle area: ${fn(tri(t0))} → ${fn(tri(t1))}`]} />
      <DataCard position={[CARD_X, -1.65, 0]} tone={d.det <= 0 ? 'rose' : 'slate'} title="what the number says"
        rows={d.area < 1e-9 ? ['0: flattened, area gone', 'no inverse'] : d.det < 0 ? ['negative: space was mirrored', 'sizes scale by |det| = 1'] : [d.area > 1 ? 'every shape grows' : d.area < 1 ? 'every shape shrinks' : 'every shape keeps its area', `by the factor ${fn(d.area)}`]} />
    </group>
  );
}
export function DetMovie() {
  const [k, setK] = useState<TKey>('stretch');
  return (
    <Movie3D key={k} duration={3.4} once camera={CAM} caption={() => 'Determinant = area scale factor'}
      controls={<Pills label="Matrix" opts={TF.map((x) => x.key)} value={k} set={setK} name={(v) => tf(v).name} />}>
      <DetScene k={k} />
    </Movie3D>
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
      <DataCard position={[CARD_X, 0.7, 0]} tone={ok ? 'teal' : 'rose'} title={ok ? `A = ${fm(INV.A)}` : `A = ${fm(INV.S)}`}
        rows={ok ? [`x = D = ${fv(INV.x)}`, `b = A x = ${fv(INV.b)}`, `det A = ${fn(INV.det)} ≠ 0`, `A⁻¹ = ${fm(INV.Ai)}`] : [`det A = 0, rank 1`, `A·D = ${fv(INV.sx)}`, `A·(D + (2, −4)) = ${fv(INV.sameOut)}`, 'same output: many x for one b']} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title={ok ? 'solve A x = b' : 'cannot solve A x = b'}
        rows={ok ? [`x = A⁻¹ b = ${fv(INV.xr)}`, 'the grid un-bends and b', 'returns to house D', 'in code: solve(A, b), not inv(A)'] : [`b = ${fv(INV.bs)} is ${fn(INV.offLine)} off the line`, 'no x gives it: no solution,', 'and where one exists there', 'are infinitely many']} />
    </group>
  );
}
export function InverseMovie() {
  const [ok, setOk] = useState(true);
  return (
    <Movie3D key={String(ok)} duration={5.8} once camera={CAM} caption={() => (ok ? 'Solve A x = b: run the move backwards' : 'A flattened plane has no way back')}
      controls={<Pills label="Matrix" opts={['ok', 'flat'] as const} value={ok ? 'ok' : 'flat'} set={(v) => setOk(v === 'ok')} name={(v) => (v === 'ok' ? 'invertible' : 'singular (rank 1)')} />}>
      <InvScene ok={ok} />
    </Movie3D>
  );
}

/* ================= 13. eigenvectors ================= */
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
export function EigenMovie() {
  const [k, setK] = useState<EKey>('sym');
  return (
    <Movie3D key={k} duration={3.6} once camera={CAM} caption={() => 'Eigenvectors only get longer or shorter'}
      controls={<Pills label="Matrix" opts={['sym', 'shear', 'rot'] as const} value={k} set={setK} name={(v) => EIG.find((q) => q.key === v)!.name} />}>
      <EigScene k={k} />
    </Movie3D>
  );
}

/* ================= 14. power iteration ================= */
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
export function PowerMovie() {
  const [n, setN] = useState(4);
  return (
    <Movie3D key={n} duration={Math.max(2, n * 0.5 + 1)} once camera={CAM} caption={() => 'Multiply and rescale, again and again'}
      controls={<Pills label="Iterations" opts={POWER_STEPS.filter((x) => x > 0)} value={n} set={setN} name={(v) => `${v}`} />}>
      <PowerScene n={n} />
    </Movie3D>
  );
}

/* ================= 15. SVD ================= */
function SvdScene({ k }: { k: SKey }) {
  const t = useSceneTime(), u = ease(seg(t, 0.4, 1.8)) + ease(seg(t, 2.2, 3.6)) + ease(seg(t, 4.0, 5.4));
  const S = SVD2.find((q) => q.key === k)!, M = svdStage(k, u);
  const phase = t < 2.0 ? 'Vᵀ: turn' : t < 3.9 ? 'Σ: stretch along the axes' : 'U: turn again';
  const ring = Array.from({ length: 73 }, (_, i) => mul(M, [1.4 * Math.cos((i / 72) * 2 * Math.PI), 1.4 * Math.sin((i / 72) * 2 * Math.PI)]) as V2);
  return (
    <group>
      <Plane title={`step ${u < 1.01 ? 1 : u < 2.01 ? 2 : 3} of 3: ${phase}`}>
        <GridM M={M} color="#bfdbfe" />
        <Path pts={ring} color={COL.vio} width={3} z={0.07} />
        <Arrow to={mul(M, [S.v1[0] * 1.4, S.v1[1] * 1.4])} color={COL.red} width={3.4} label="σ₁" labelAt={1.08} />
        <Arrow to={mul(M, [S.v2[0] * 1.4, S.v2[1] * 1.4])} color={COL.grn} width={3.4} label="σ₂" labelAt={1.15} />
        <Houses map={(v) => mul(M, v)} labels={false} dim />
      </Plane>
      <DataCard position={[CARD_X, 0.7, 0]} tone="violet" title={`A = ${fm(S.M)} = U Σ Vᵀ`}
        rows={[`Vᵀ turns by ${fn(-S.thV)}°`, `Σ = diag(${S.s1.toFixed(2)}, ${S.s2.toFixed(2)})`, `U turns by ${fn(S.thU)}°`, `rank ${S.rank}; rebuild error ${S.resid.toExponential(0)}`]} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title="reading the ellipse" rows={[`long half-axis σ₁ = ${S.s1.toFixed(2)}`, `short half-axis σ₂ = ${S.s2.toFixed(2)}`, S.rank === 1 ? 'σ₂ = 0: the circle is a segment' : 'drop σ₂ and you keep the best', 'rank-1 approximation']} />
    </group>
  );
}
export function SvdMovie() {
  const [k, setK] = useState<SKey>('shear');
  return (
    <Movie3D key={k} duration={6} once camera={CAM} caption={() => 'Every matrix = turn, stretch along the axes, turn'}
      controls={<Pills label="Matrix" opts={['shear', 'sym', 'rank1'] as const} value={k} set={setK} name={(v) => SVD2.find((q) => q.key === v)!.name} />}>
      <SvdScene k={k} />
    </Movie3D>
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
export function LowRankMovie() {
  const ks = LOWRANK.ks;
  const [k, setK] = useState(Math.min(2, ks[ks.length - 1]));
  return (
    <Movie3D key={k} duration={2.2} once camera={CAM} caption={() => 'More terms, sharper picture'}
      controls={<Pills label="Terms kept" opts={ks} value={k} set={setK} name={(v) => `${v} term${v > 1 ? 's' : ''}`} />}>
      <LowRankScene k={k} />
    </Movie3D>
  );
}

/* ================= 17. quadratic forms ================= */
const QB: Box = { x0: -4.9, y0: -2.15, w: 6.2, h: 3.8, xr: [-4.08, 4.08], yr: [-2.5, 2.5] };
function QuadScene({ k }: { k: QKey }) {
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
      {Q.grads.map((gr, i) => { const e: V2 = [gr.p[0] + gr.g[0] * 0.12 * g, gr.p[1] + gr.g[1] * 0.12 * g]; return (
        <group key={i}><Line points={[sp(gr.p, 0.08), sp(e, 0.08)]} color={COL.vio} lineWidth={2.4} /><mesh position={sp(e, 0.09)}><sphereGeometry args={[0.06, 10, 8]} /><meshBasicMaterial color={COL.vio} /></mesh></group>
      ); })}
      <DataCard position={[CARD_X, 0.7, 0]} tone="violet" title={`${Q.name}: M = ${fm(Q.M)}`}
        rows={[`λ₁ = ${fn(Q.l1)} (red axis)`, `λ₂ = ${fn(Q.l2)} (green axis)`, Q.kind === 'bowl' ? 'both positive: a bowl, one minimum' : Q.kind === 'trough' ? 'one is zero: a flat-bottomed trough' : 'one is negative: a saddle']} />
      <DataCard position={[CARD_X, -1.65, 0]} tone="amber" title="gradient = 2 M x" rows={[Q.kind === 'saddle' ? 'uphill on one axis, downhill' : 'always point away from the bottom', Q.kind === 'saddle' ? 'on the other: no minimum' : `lowest value along green axis: ${fn(Q.minVal)}`, 'step against them to descend']} />
    </group>
  );
}
export function QuadMovie() {
  const [k, setK] = useState<QKey>('pd');
  return (
    <Movie3D key={k} duration={2.2} once camera={CAM} caption={() => 'Eigenvalue signs decide: bowl or saddle'}
      controls={<Pills label="Matrix" opts={['pd', 'psd', 'indef'] as const} value={k} set={setK} name={(v) => QUAD.find((q) => q.key === v)!.name} />}>
      <QuadScene k={k} />
    </Movie3D>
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
      <DataCard position={[CARD_X + 0.1, -0.3, 0]} tone={best ? 'teal' : 'amber'} title={best ? 'normal equations' : 'another line'}
        rows={best ? [`XᵀX = ${fm(LSQ.XtX)}`, `Xᵀy = ${fv(LSQ.Xty)}`, `β = (XᵀX)⁻¹Xᵀy = ${fv([+LSQ.beta[0].toFixed(3), +LSQ.beta[1].toFixed(3)])}`, `residual · columns = ${LSQ.orth.map((v) => Math.abs(v) < 1e-9 ? '0' : v.toFixed(3)).join(', ')}`, `shortest error ${err.toFixed(3)}`]
          : [`intercept ${fn(b0)}, slope ${fn(b1)}`, `error ${err.toFixed(3)} (best is ${LSQ.resNorm.toFixed(3)})`, 'its residual is not at', 'a right angle to the sheet']} />
    </group>
  );
}
export function LeastSquaresMovie() {
  const [best, setBest] = useState(true);
  return (
    <Movie3D key={String(best)} duration={4.8} once camera={CAM} caption={() => 'Best fit = closest point of the sheet to y'}
      controls={<Pills label="Line" opts={['best', 'other'] as const} value={best ? 'best' : 'other'} set={(v) => setBest(v === 'best')} name={(v) => (v === 'best' ? 'least squares' : 'another line')} />}>
      <LsqScene best={best} />
    </Movie3D>
  );
}
