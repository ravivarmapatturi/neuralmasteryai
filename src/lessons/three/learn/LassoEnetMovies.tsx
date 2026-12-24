/**
 * Movies that belong to the lasso and elastic-net lessons only (the shared ridge/lasso/enet movies live in RegularizeStory.tsx).
 * Every number comes from regularizeStoryData.ts (seeded, exact).
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Frame, type Box } from './ml1Plot';
import { FCOL } from './RegularizeStory';
import {
  BEST_LASSO, CORNER, EXIT, FEATS, GRID, GRID_LAMS, GRID_RATIOS, MORPH, morphShape, PAIR_BOOT, PAIR_OLS, PAIR_PATH,
  PAIR_R, PATH_CV, SCALE_L1, SIEVE, STAB,
} from './regularizeStoryData';

const INK = '#0f172a', GRAY = '#64748b', RED = '#dc2626', BLUE = '#2563eb', GREEN = '#16a34a', ORANGE = '#ea580c';
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const lg = (v: number) => Math.log10(v);
const Dot = ({ p, c = BLUE, r = 0.07 }: { p: Vec3; c?: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 10, 8]} /><meshStandardMaterial color={c} /></mesh>;
const Seg = ({ a, b, color = GRAY, width = 1.4, dashed = false }: { a: Vec3; b: Vec3; color?: string; width?: number; dashed?: boolean }) => (
  dashed ? <Line points={[a, b]} color={color} lineWidth={width} dashed dashSize={0.1} gapSize={0.08} /> : <Line points={[a, b]} color={color} lineWidth={width} />
);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Pills = ({ items, v, set, label }: { items: [string | number, string][]; v: string | number; set: (x: any) => void; label: string }) => (
  <div className="lsn-pills" role="group" aria-label={label}>{items.map(([k, l]) => <button key={String(k)} type="button" aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>
);
const Box2 = ({ x, y, w, h, c, z = 0, o = 1 }: { x: number; y: number; w: number; h: number; c: string; z?: number; o?: number }) => (
  <mesh position={[x + w / 2, y + h / 2, z]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={c} transparent={o < 1} opacity={o} toneMapped={false} /></mesh>
);

/* ================= 1. why a diamond catches zeros and a circle does not ================= */
const CB = (x0: number): Box => ({ x0, y0: -2.05, w: 4.1, h: 4.1, xr: [-2, 2], yr: [-2, 2] });
function ring(kind: 'l1' | 'l2'): [number, number][] {
  if (kind === 'l1') return [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 0]];
  return Array.from({ length: 97 }, (_, i) => [Math.cos((2 * Math.PI * i) / 96), Math.sin((2 * Math.PI * i) / 96)] as [number, number]);
}
function CornerScene() {
  const t = useSceneTime(), K = Math.floor(seg(t, 0.4, 5.4) * 60);
  const panels = [{ kind: 'l2' as const, b: CB(-5.1), key: 'l2' as const, title: 'ridge: round budget', col: BLUE }, { kind: 'l1' as const, b: CB(0.2), key: 'l1' as const, title: 'lasso: diamond budget', col: RED }];
  const shown = CORNER.pts.slice(0, K);
  const sp = (k: 'l1' | 'l2') => shown.filter((p) => Math.abs(p[k][0]) < 1e-9 || Math.abs(p[k][1]) < 1e-9).length;
  return (
    <group>
      {panels.map(({ kind, b, key, title, col }) => (
        <group key={kind}>
          <Frame b={b} title={title} />
          <Seg a={at(b, -2, 0, 0.01)} b={at(b, 2, 0, 0.01)} color="#cbd5e1" />
          <Seg a={at(b, 0, -2, 0.01)} b={at(b, 0, 2, 0.01)} color="#cbd5e1" />
          <Line points={ring(kind).map(([x, y]) => at(b, x, y, 0.05))} color={ORANGE} lineWidth={3} />
          {shown.length > 0 && <Line segments points={shown.flatMap((p) => [at(b, p.c[0], p.c[1], 0.03), at(b, p[key][0], p[key][1], 0.03)])} color="#cbd5e1" lineWidth={1} />}
          {shown.map((p, i) => <Dot key={`c${i}`} p={at(b, p.c[0], p.c[1], 0.04)} c="#94a3b8" r={0.035} />)}
          {shown.map((p, i) => { const on = Math.abs(p[key][0]) < 1e-9 || Math.abs(p[key][1]) < 1e-9; return <Dot key={`s${i}`} p={at(b, p[key][0], p[key][1], 0.08)} c={on ? RED : col} r={on ? 0.075 : 0.05} />; })}
          <Label position={[b.x0 + b.w / 2, b.y0 - 0.32, 0]} size={0.125} color={key === 'l1' ? RED : BLUE}>{`weight exactly 0: ${sp(key)} of ${shown.length}`}</Label>
        </group>
      ))}
      <Label position={[0, -2.95, 0]} size={0.1} color={GRAY}>{`grey dot: where the data alone would put the weights · coloured dot: the nearest allowed weights · red: one weight is exactly 0 (all ${CORNER.n} tries: ridge ${CORNER.sparseL2}, lasso ${CORNER.sparseL1})`}</Label>
    </group>
  );
}
export const CornerMovie = () => <Movie3D duration={6.2} once camera={[0, 0, 10.4]} caption={() => 'Drop 60 random data optima outside the budget: the diamond catches many on a corner, the circle none'}><CornerScene /></Movie3D>;

/* ================= 2. the sieve: pull minus penalty ================= */
function SieveScene({ sweep }: { sweep: boolean }) {
  const t = useSceneTime(), prog = sweep ? seg(t, 0.3, 5.2) : 1;
  const kb = SIEVE.reduce((m, r, i) => (Math.abs(Math.log(r.lam / BEST_LASSO.lam)) < Math.abs(Math.log(SIEVE[m].lam / BEST_LASSO.lam)) ? i : m), 0);
  const kTop = SIEVE.length - 1, back = ease(seg(t, 5.5, 6.8));
  const k = Math.min(kTop, Math.floor(prog * kTop)), kk = back > 0 ? Math.round(lerp(kTop, kb, back)) : k, row = SIEVE[kk];
  const vmax = Math.max(...SIEVE.flatMap((r) => r.rho.map(Math.abs))) * 1.08;
  const x0 = -4.9, y0 = -1.7, wd = 6.2, ht = 3.7, bw = (wd / 6) * 0.56, yy = (v: number) => y0 + (Math.min(vmax, v) / vmax) * ht;
  const lamH = Math.min(vmax, row.lam);
  return (
    <group>
      <Box2 x={x0} y={y0} w={wd} h={ht} c="#f8fafc" z={-0.04} />
      <Seg a={[x0, y0, 0]} b={[x0 + wd, y0, 0]} color={GRAY} />
      <Label position={[x0 + wd / 2, y0 + ht + 0.3, 0]} size={0.125} color={INK}>pull of the data on each weight, and what the penalty eats</Label>
      <Box2 x={x0} y={y0} w={wd} h={yy(lamH) - y0} c="#fecaca" z={-0.01} o={0.75} />
      <Seg a={[x0, yy(lamH), 0.02]} b={[x0 + wd, yy(lamH), 0.02]} color={RED} width={2.2} />
      <Label position={[x0 + wd + 0.08, yy(lamH), 0]} size={0.11} color={RED} anchorX="left">{`λ = ${row.lam >= 1 ? f1(row.lam) : f2(row.lam)}`}</Label>
      {FEATS.map((n, j) => {
        const cx = x0 + ((j + 0.5) * wd) / 6, a = Math.abs(row.rho[j]), top = yy(a), alive = Math.abs(row.w[j]) > 1e-9;
        return (
          <group key={n}>
            <Box2 x={cx - bw / 2} y={y0} w={bw} h={Math.max(0.001, yy(Math.min(a, row.lam)) - y0)} c="#fca5a5" z={0.02} />
            {alive && <Box2 x={cx - bw / 2} y={yy(row.lam)} w={bw} h={top - yy(row.lam)} c={FCOL[j]} z={0.03} />}
            <Label position={[cx, y0 - 0.2 - (j % 2) * 0.22, 0]} size={0.1} color={FCOL[j]}>{n}</Label>
            <Label position={[cx, top + 0.15, 0.05]} size={0.1} color={alive ? INK : RED}>{alive ? `w ${f1(row.w[j])}` : 'w 0'}</Label>
          </group>
        );
      })}
      <group position={[2.45, 1.6, 0]}>
        <Label position={[0, 0, 0]} size={0.125} color={INK} anchorX="left">Reading the picture</Label>
        <Label position={[0, -0.36, 0]} size={0.11} color={RED} anchorX="left">pink = what λ takes from each pull</Label>
        <Label position={[0, -0.68, 0]} size={0.11} color={BLUE} anchorX="left">colour above the line = the weight</Label>
        <Label position={[0, -1.0, 0]} size={0.11} color={GRAY} anchorX="left">pull below the line: weight 0</Label>
        <Label position={[0, -1.5, 0]} size={0.115} color={INK} anchorX="left">{`weights kept: ${row.w.filter((v) => Math.abs(v) > 1e-9).length} of 6`}</Label>
        <Label position={[0, -1.82, 0]} size={0.1} color={GRAY} anchorX="left">{`weight = pull − λ, if pull > λ`}</Label>
      </group>
    </group>
  );
}
export const SieveMovie = () => <Movie3D duration={7.4} once camera={[0, 0, 10.4]} caption={() => 'Soft-thresholding as a sieve: the penalty eats λ from every pull, whatever is left is the weight'}><SieveScene sweep /></Movie3D>;

/* ================= 3. path + number of features alive + CV error ================= */
function PathCvScene() {
  const t = useSceneTime(), prog = seg(t, 0.3, 5.2), n = PATH_CV.length;
  const iDraw = Math.min(n - 1, Math.floor(prog * (n - 1)));
  const kb = PATH_CV.reduce((m, r, q) => (r.cv < PATH_CV[m].cv ? q : m), 0), back = ease(seg(t, 5.6, 6.8));
  const i = back > 0 ? Math.round(lerp(n - 1, kb, back)) : iDraw, cur = PATH_CV[i];
  const x0 = lg(PATH_CV[0].lam), x1 = lg(PATH_CV[n - 1].lam), wm = Math.max(...PATH_CV.flatMap((r) => r.w.map(Math.abs))) * 1.08;
  const A: Box = { x0: -4.9, y0: -0.6, w: 6.2, h: 2.3, xr: [x0, x1], yr: [-wm * 0.3, wm] };
  const cvs = PATH_CV.map((r) => r.cv), cmin = Math.min(...cvs), cmax = Math.max(...cvs);
  const C: Box = { x0: -4.9, y0: -2.5, w: 6.2, h: 1.4, xr: [x0, x1], yr: [cmin * 0.97, cmax * 1.03] };
  const vline = (b: Box, lam: number, c: string, z = 0.03) => <Seg a={at(b, lg(lam), b.yr[0], z)} b={at(b, lg(lam), b.yr[1], z)} color={c} dashed />;
  return (
    <group>
      <Frame b={A} title="weights as λ grows" />
      <Seg a={at(A, x0, 0, 0.02)} b={at(A, x1, 0, 0.02)} color={GRAY} dashed />
      {FEATS.map((_, j) => <Line key={j} points={PATH_CV.slice(0, iDraw + 1).map((r) => at(A, lg(r.lam), r.w[j], 0.05))} color={FCOL[j]} lineWidth={2.6} />)}
      {FEATS.map((_, j) => lg(EXIT[j]) <= lg(cur.lam) && isFinite(EXIT[j]) && lg(EXIT[j]) >= x0 && lg(EXIT[j]) <= x1 && <Dot key={`e${j}`} p={at(A, lg(EXIT[j]), 0, 0.09)} c={FCOL[j]} r={0.08} />)}
      {vline(A, cur.lam, '#94a3b8')}
      <Frame b={C} xl="log10 λ  (stronger penalty →)" yl="cross-validation error">
        <Line points={PATH_CV.slice(0, iDraw + 1).map((r) => at(C, lg(r.lam), r.cv, 0.05))} color={RED} lineWidth={2.8} />
        <Dot p={at(C, lg(cur.lam), cur.cv, 0.09)} c={RED} r={0.085} />
        {vline(C, BEST_LASSO.lam, GREEN)}
      </Frame>
      <Label position={[at(C, lg(BEST_LASSO.lam), 0)[0] + 0.08, C.y0 + C.h - 0.12, 0.05]} size={0.1} color={GREEN} anchorX="left">best λ</Label>
      <group position={[1.9, 1.5, 0]}>
        {FEATS.map((n2, j) => { const on = Math.abs(cur.w[j]) > 1e-9; return (
          <group key={n2}>
            <Dot p={[0.05, -j * 0.3, 0]} c={on ? FCOL[j] : '#cbd5e1'} r={0.09} />
            <Label position={[0.25, -j * 0.3, 0]} size={0.115} color={on ? FCOL[j] : GRAY} anchorX="left">{`${n2}   ${on ? (cur.w[j] >= 0 ? '+' : '−') + Math.abs(cur.w[j]).toFixed(1) : '0'}`}</Label>
          </group>); })}
        <Label position={[0, -2.0, 0]} size={0.12} color={INK} anchorX="left">{`λ = ${cur.lam >= 1 ? f1(cur.lam) : f2(cur.lam)}`}</Label>
        <Label position={[0, -2.32, 0]} size={0.12} color={INK} anchorX="left">{`features alive: ${cur.nz} of 6`}</Label>
        <Label position={[0, -2.64, 0]} size={0.12} color={RED} anchorX="left">{`CV error ${f2(cur.cv)}`}</Label>
        <Label position={[0, -2.96, 0]} size={0.1} color={GREEN} anchorX="left">{`lowest: ${f2(BEST_LASSO.mean)} at λ = ${f2(BEST_LASSO.lam)}`}</Label>
      </group>
    </group>
  );
}
export const PathCvMovie = () => <Movie3D duration={7.4} once camera={[0, 0, 10.4]} fit={7.4} caption={() => 'Sweep λ: features drop to 0 one by one while the cross-validation error falls, bottoms out, and rises'}><PathCvScene /></Movie3D>;

/* ================= 4. units decide who is cheap to keep ================= */
function ScaleL1Scene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.8)), o = seg(t, 2.2, 3.6);
  const S = SCALE_L1, mxS = Math.max(...S.pStd), mxR = Math.max(...S.pRaw);
  const col = (title: string, pulls: number[], mx: number, x0: number, drop: number[], y0: number) => (
    <group>
      <Label position={[x0 + 2.4, y0 + 2.35, 0]} size={0.125} color={INK}>{title}</Label>
      <Box2 x={x0} y={y0} w={4.8} h={1.9} c="#f8fafc" z={-0.04} />
      <Seg a={[x0, y0, 0]} b={[x0 + 4.8, y0, 0]} color={GRAY} />
      {FEATS.map((n, j) => { const cx = x0 + ((j + 0.5) * 4.8) / 6, h = (pulls[j] / mx) * 1.7 * g; return (
        <group key={n}>
          <Box2 x={cx - 0.24} y={y0} w={0.48} h={Math.max(0.002, h)} c={FCOL[j]} z={0.02} />
          <Label position={[cx, y0 - 0.17 - (j % 2) * 0.2, 0]} size={0.085} color={FCOL[j]}>{n}</Label>
          <Label position={[cx, y0 + h + 0.13, 0.05]} size={0.09} color={INK}>{pulls[j] >= 100 ? pulls[j].toFixed(0) : pulls[j] >= 10 ? f1(pulls[j]) : f2(pulls[j])}</Label>
        </group>); })}
      <Label position={[x0 + 0.05, y0 - 0.85, 0]} size={0.1} color={GRAY} anchorX="left">leaves the model, first to last:</Label>
      {drop.map((j, r) => <group key={j} position={[x0 + 0.78 + (r % 3) * 1.6, y0 - 1.2 - Math.floor(r / 3) * 0.42, 0]}>
        <Box2 x={-0.75} y={-0.17} w={1.5} h={0.34} c={FCOL[j]} z={0} o={o} />
        <Label position={[0, 0, 0.03]} size={0.1} color="#ffffff">{o > 0.5 ? `${r + 1}. ${FEATS[j]}` : ''}</Label>
      </group>)}
    </group>
  );
  return (
    <group>
      {col('standardised features (same scale)', S.pStd, mxS, -5.1, S.dropStd, -0.4)}
      {col('raw units (m², rooms, years, house number)', S.pRaw, mxR, 0.3, S.dropRaw, -0.4)}
    </group>
  );
}
export const ScaleL1Movie = () => <Movie3D duration={4.4} once camera={[0, 0, 10.4]} caption={() => 'Same houses, same lasso: the order features leave depends on their units unless they are standardised'}><ScaleL1Scene /></Movie3D>;

/* ================= 5. selection stability on resamples ================= */
type SMethod = 'ridge' | 'lasso' | 'enet';
const SM: Record<SMethod, { name: string; col: string }> = { ridge: { name: 'ridge', col: BLUE }, lasso: { name: 'lasso', col: RED }, enet: { name: 'elastic net', col: GREEN } };
function StabScene({ methods }: { methods: SMethod[] }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 2.4));
  const x0 = -4.9, y0 = -1.7, wd = 6.6, ht = 3.3, gw = wd / 6, bw = (gw * 0.8) / methods.length;
  return (
    <group>
      <Box2 x={x0} y={y0} w={wd} h={ht} c="#f8fafc" z={-0.04} />
      {[0, 0.5, 1].map((v) => <group key={v}><Seg a={[x0, y0 + v * ht, 0]} b={[x0 + wd, y0 + v * ht, 0]} color="#e2e8f0" /><Label position={[x0 - 0.1, y0 + v * ht, 0]} size={0.1} color={GRAY} anchorX="right">{`${Math.round(v * 100)}%`}</Label></group>)}
      <Label position={[x0 + wd / 2, y0 + ht + 0.5, 0]} size={0.125} color={INK}>{`share of ${STAB.B} resampled training sets in which the feature keeps a non-zero weight`}</Label>
      {FEATS.map((n, j) => (
        <group key={n}>
          {methods.map((m, k) => { const f = STAB.cnt[m][j] / STAB.B, h = f * ht * g, cx = x0 + j * gw + gw * 0.1 + bw * (k + 0.5); return (
            <group key={m}>
              <Box2 x={cx - bw / 2} y={y0} w={bw * 0.92} h={Math.max(0.002, h)} c={SM[m].col} z={0.02} />
              {g > 0.8 && <Label position={[cx, y0 + h + 0.12, 0.05]} size={0.085} color={SM[m].col}>{`${Math.round(f * 100)}`}</Label>}
            </group>); })}
          <Label position={[x0 + (j + 0.5) * gw, y0 - 0.17 - (j % 2) * 0.2, 0]} size={0.1} color={FCOL[j]}>{n}</Label>
        </group>
      ))}
      <group position={[2.2, 1.1, 0]}>
        {methods.map((m, k) => <group key={m}><Box2 x={0} y={-k * 0.34 - 0.08} w={0.2} h={0.2} c={SM[m].col} /><Label position={[0.3, -k * 0.34, 0]} size={0.12} color={SM[m].col} anchorX="left">{SM[m].name}</Label></group>)}
        <Label position={[0, -methods.length * 0.34 - 0.2, 0]} size={0.1} color={GRAY} anchorX="left">size and size copy carry the</Label>
        <Label position={[0, -methods.length * 0.34 - 0.46, 0]} size={0.1} color={GRAY} anchorX="left">same information</Label>
      </group>
    </group>
  );
}
export const StabMovie = ({ methods, caption }: { methods: SMethod[]; caption: string }) => <Movie3D duration={3.4} once camera={[0, 0, 10.4]} caption={() => caption}><StabScene methods={methods} /></Movie3D>;

/* ================= 6. elastic net: the shape as α slides ================= */
const MB: Box = { x0: -5.1, y0: -2.2, w: 4.4, h: 4.4, xr: [-5, 5], yr: [-5, 5] };
const C0: [number, number] = [4.2, 0.8];
const MORPH_K = 1440;
const touch = (alpha: number) => {
  const sh = morphShape(alpha, MORPH_K); let bd = Infinity, bk = 0;
  for (let k = 0; k < MORPH_K; k++) { const d = (sh[k][0] - C0[0]) ** 2 + (sh[k][1] - C0[1]) ** 2; if (d < bd) { bd = d; bk = k; } }
  return { p: sh[bk], r: Math.sqrt(bd), corner: alpha > 0 && bk % 360 === 0 };
};
function MorphScene() {
  const t = useSceneTime(), a = Math.round(ease(seg(t, 0.4, 6.4)) * 20) / 20;
  const tc = useMemo(() => touch(a), [a]);
  const R: Box = { x0: 0.9, y0: -1.7, w: 4.2, h: 2.0, xr: [0, 1], yr: [0, 0.35] };
  const ring2 = (r: number) => Array.from({ length: 73 }, (_, i) => at(MB, C0[0] + r * Math.cos((2 * Math.PI * i) / 72), C0[1] + r * Math.sin((2 * Math.PI * i) / 72), 0.04));
  const sh = (al: number) => morphShape(al, 240).map(([x, y]) => at(MB, x, y, 0.05));
  return (
    <group>
      <Frame b={MB} title="two weights, same reach on both axes" xl="pale circle α = 0 · pale diamond α = 1 · orange: now" />
      <Seg a={at(MB, -5, 0, 0.01)} b={at(MB, 5, 0, 0.01)} color="#cbd5e1" />
      <Seg a={at(MB, 0, -5, 0.01)} b={at(MB, 0, 5, 0.01)} color="#cbd5e1" />
      <Line points={sh(0)} color="#bfdbfe" lineWidth={1.8} />
      <Line points={sh(1)} color="#fecaca" lineWidth={1.8} />
      <Line points={ring2(tc.r)} color={BLUE} lineWidth={2.2} />
      <Line points={sh(a)} color={ORANGE} lineWidth={3.2} />
      <Dot p={at(MB, C0[0], C0[1], 0.1)} c={INK} r={0.09} />
      <Label position={[at(MB, C0[0], C0[1])[0], at(MB, C0[0], C0[1])[1] + 0.62, 0.1]} size={0.1} color={INK}>data optimum</Label>
      <Dot p={at(MB, tc.p[0], tc.p[1], 0.12)} c={RED} r={0.11} />
      <Frame b={R} title="share of random data optima that end with an exact 0" xl="α  (0 = ridge, 1 = lasso)">
        <Line points={MORPH.map((m) => at(R, m.alpha, m.sparse, 0.05))} color="#94a3b8" lineWidth={2} />
        <Line points={MORPH.filter((m) => m.alpha <= a + 1e-9).map((m) => at(R, m.alpha, m.sparse, 0.07))} color={ORANGE} lineWidth={3.4} />
        <Dot p={at(R, a, MORPH.find((m) => Math.abs(m.alpha - a) < 1e-9)?.sparse ?? 0, 0.1)} c={ORANGE} r={0.09} />
      </Frame>
      <Label position={[0.9, 1.9, 0]} size={0.14} color={ORANGE} anchorX="left">{`α = ${f2(a)}`}</Label>
      <Label position={[0.9, 1.5, 0]} size={0.115} color={RED} anchorX="left">{tc.corner ? 'red dot on a corner: one weight is exactly 0' : 'red dot on a side: both weights non-zero'}</Label>
      <Label position={[0.9, -2.5, 0]} size={0.1} color={GRAY} anchorX="left">600 random optima tried for each α; top of the axis = 35%</Label>
    </group>
  );
}
export const MorphMovie = () => <Movie3D duration={7.4} once camera={[0, 0, 10.4]} caption={() => 'Slide α from 0 to 1: the circle grows corners, and the corner starts to catch the data optimum'}><MorphScene /></Movie3D>;

/* ================= 7. grouping effect in the weight plane ================= */
const WB = (x0: number): Box => ({ x0, y0: -2.0, w: 4.2, h: 4.2, xr: [-PAIR_R, PAIR_R], yr: [-PAIR_R, PAIR_R] });
function GroupPlaneScene() {
  const t = useSceneTime(), prog = seg(t, 0.4, 5.2), dots = ease(seg(t, 5.4, 6.6));
  const mix = useMemo(() => PAIR_PATH.mix(0.5), []);
  const panels = [
    { b: WB(-5.2), title: 'lasso', col: RED, path: PAIR_PATH.lasso, key: 'lasso' as const },
    { b: WB(0.4), title: 'elastic net, α = 0.5', col: GREEN, path: mix, key: 'enet' as const },
  ];
  return (
    <group>
      {panels.map(({ b, title, col, path, key }) => {
        const n = path.length, i = Math.min(n - 1, Math.floor(prog * (n - 1))), cur = path[i];
        return (
          <group key={key}>
            <Frame b={b} title={title} />
            <Seg a={at(b, -PAIR_R, 0, 0.01)} b={at(b, PAIR_R, 0, 0.01)} color="#cbd5e1" />
            <Seg a={at(b, 0, -PAIR_R, 0.01)} b={at(b, 0, PAIR_R, 0.01)} color="#cbd5e1" />
            <Seg a={at(b, -PAIR_R, -PAIR_R, 0.015)} b={at(b, PAIR_R, PAIR_R, 0.015)} color="#94a3b8" dashed />
            <Line points={path.slice(0, i + 1).map((r) => at(b, r.w[0], r.w[1], 0.05))} color={col} lineWidth={3} />
            <Dot p={at(b, cur.w[0], cur.w[1], 0.1)} c={col} r={0.1} />
            <Dot p={at(b, PAIR_OLS[0], PAIR_OLS[1], 0.1)} c={INK} r={0.07} />
            {dots > 0 && PAIR_BOOT.pts[key].map((p, k) => <Dot key={k} p={at(b, p[0], p[1], 0.07)} c={col} r={0.03 + 0.03 * dots} />)}
            <Label position={[b.x0 + b.w / 2, b.y0 - 0.25, 0]} size={0.115} color={col}>{dots > 0.5 ? `${PAIR_BOOT.B} resamples: both kept in ${PAIR_BOOT.cnt[key].both}` : `λ = ${cur.lam >= 1 ? f1(cur.lam) : f2(cur.lam)}`}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.85, 0]} size={0.1} color={GRAY}>across: weight on size · up: weight on size copy · dashed: equal weights · black dot: least squares · path runs from strong penalty (origin) to weak</Label>
    </group>
  );
}
export const GroupPlaneMovie = () => <Movie3D duration={7.4} once camera={[0, 0, 10.4]} caption={() => 'Lasso slides along one axis and picks a side; elastic net stays near the equal-weight line'}><GroupPlaneScene /></Movie3D>;

/* ================= 8. the (λ, l1_ratio) grid ================= */
const mixCol = (u: number) => { // 0 good .. 1 bad: green -> yellow -> red
  const a = [34, 197, 94], m = [253, 224, 71], z = [239, 68, 68];
  const [p, q, s] = u < 0.5 ? [a, m, u * 2] : [m, z, (u - 0.5) * 2];
  return `rgb(${Math.round(p[0] + (q[0] - p[0]) * s)},${Math.round(p[1] + (q[1] - p[1]) * s)},${Math.round(p[2] + (q[2] - p[2]) * s)})`;
};
const nzCol = (n: number) => `rgb(${Math.round(255 - n * 34)},${Math.round(255 - n * 22)},255)`;
function GridScene({ mode }: { mode: 'cv' | 'nz' }) {
  const t = useSceneTime(), rev = seg(t, 0.3, 3.2);
  const x0 = -4.3, y0 = -1.9, cw = 0.255, ch = 0.55, nR = GRID_RATIOS.length, nC = GRID_LAMS.length;
  const bx = x0 + GRID.bj * cw, by = y0 + (nR - 1 - GRID.bi) * ch;
  return (
    <group>
      <Label position={[x0 + (cw * nC) / 2, y0 + nR * ch + 0.3, 0]} size={0.125} color={INK}>{mode === 'cv' ? 'cross-validation error for every (λ, l1_ratio) pair' : 'number of weights kept for every (λ, l1_ratio) pair'}</Label>
      {GRID.cells.map((row, i) => row.map((c, j) => j / nC <= rev && (
        <Box2 key={`${i}-${j}`} x={x0 + j * cw} y={y0 + (nR - 1 - i) * ch} w={cw * 0.96} h={ch * 0.94} c={mode === 'cv' ? mixCol(Math.min(1, (c.cv - GRID.cvMin) / (GRID.cvTop - GRID.cvMin))) : nzCol(c.nz)} z={0.01} />
      )))}
      {GRID_RATIOS.map((a, i) => <Label key={a} position={[x0 - 0.12, y0 + (nR - 1 - i) * ch + ch / 2, 0]} size={0.115} color={INK} anchorX="right">{a === 1 ? '1 (lasso)' : String(a)}</Label>)}
      <Label position={[x0 - 0.1, y0 + nR * ch + 0.02, 0]} size={0.1} color={GRAY} anchorX="right">l1_ratio</Label>
      <Label position={[x0 + (cw * nC) / 2, y0 - 0.26, 0]} size={0.115} color={GRAY}>λ, tiny on the left to strong on the right (log scale)</Label>
      {rev > 0.95 && <Line points={[[bx, by, 0.06], [bx + cw, by, 0.06], [bx + cw, by + ch, 0.06], [bx, by + ch, 0.06], [bx, by, 0.06]]} color={INK} lineWidth={3.4} />}
      <group position={[3.2, 1.3, 0]}>
        {mode === 'cv' ? (
          <>
            <Box2 x={0} y={-0.08} w={0.2} h={0.2} c={mixCol(0)} /><Label position={[0.3, 0, 0]} size={0.11} color={INK} anchorX="left">{`lowest error ${f2(GRID.cvMin)}`}</Label>
            <Box2 x={0} y={-0.48} w={0.2} h={0.2} c={mixCol(0.5)} /><Label position={[0.3, -0.4, 0]} size={0.11} color={INK} anchorX="left">in between</Label>
            <Box2 x={0} y={-0.88} w={0.2} h={0.2} c={mixCol(1)} /><Label position={[0.3, -0.8, 0]} size={0.11} color={INK} anchorX="left">{`${f2(GRID.cvTop)} or worse`}</Label>
          </>
        ) : [0, 2, 4, 6].map((n, k) => <group key={n}><Box2 x={0} y={-k * 0.4 - 0.08} w={0.2} h={0.2} c={nzCol(n)} /><Label position={[0.3, -k * 0.4, 0]} size={0.11} color={INK} anchorX="left">{`${n} kept`}</Label></group>)}
        <Label position={[0, -1.9, 0]} size={0.115} color={INK} anchorX="left">black box: best cell</Label>
        <Label position={[0, -2.25, 0]} size={0.1} color={GRAY} anchorX="left">{`l1_ratio ${GRID.best.alpha}, λ = ${f2(GRID.best.lam)}`}</Label>
        <Label position={[0, -2.6, 0]} size={0.1} color={GRAY} anchorX="left">{`error ${f2(GRID.best.cv)}, ${GRID.best.nz} weights kept`}</Label>
      </group>
      <Label position={[x0 + (cw * nC) / 2, -2.62, 0]} size={0.09} color={GRAY}>same λ is a different penalty at a different l1_ratio, so each row has its valley at its own λ</Label>
    </group>
  );
}
export function GridMovie() {
  const [m, setM] = useState<'cv' | 'nz'>('cv');
  return (
    <Movie3D key={m} duration={4.2} once onEnd={nextOnEnd(m, startFirst<typeof m>(['cv', 'nz'], 'cv'), setM)} camera={[0, 0, 10.4]} caption={() => (m === 'cv' ? 'Cross-validation error over the two knobs together' : 'The same grid, coloured by how many weights survive')}
      controls={<Pills label="Colour by" v={m} set={setM} items={[['cv', 'validation error'], ['nz', 'features kept']]} />}>
      <GridScene mode={m} />
    </Movie3D>
  );
}
