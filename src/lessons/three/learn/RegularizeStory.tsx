/**
 * Ridge, lasso and elastic net scenes (all numbers from regularizeStoryData.ts). The same six-feature house data
 * runs through every movie, so each lesson step continues what the previous one showed.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Curve, Frame, type Box } from './ml1Plot';
import {
  BEST_ENET, BEST_LASSO, BEST_RIDGE, BV, CD, CD_LAM, contour, CV_ENET, CV_LASSO, CV_RIDGE, enetPath, CORR_PAIR, EIG, FEATS,
  LASSO_KNOB, LASSO_PATH, M_ENET, M_LASSO, M_RIDGE, N, NLP, OLS, OLS_S, ONE_D, PAIR_BOOT, PAIR_FITS, PAIR_LASSO_LAM, PAIR_LMAX, PAIR_OLS, PAIR_R,
  pairExcess, pairSolve, R_KNOB, RIDGE_PATH, ROWS, SCALE, SE1_LASSO, SE1_RIDGE, soft, STAT, TR, valOf,
} from './regularizeStoryData';

const INK = '#0f172a', GRAY = '#64748b', RED = '#dc2626', BLUE = '#2563eb', GREEN = '#16a34a', ORANGE = '#ea580c', PURPLE = '#7c3aed';
export const FCOL = ['#2563eb', '#0d9488', '#a855f7', '#ea580c', '#64748b', '#dc2626'];
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const sg = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1);
const lg = (v: number) => Math.log10(v);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Pills = ({ items, v, set, label }: { items: [string | number, string][]; v: string | number; set: (x: any) => void; label: string }) => (
  <div className="lsn-pills" role="group" aria-label={label}>{items.map(([k, l]) => <button key={String(k)} type="button" aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>
);
const Dot = ({ p, c = BLUE, r = 0.07 }: { p: Vec3; c?: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 14, 12]} /><meshStandardMaterial color={c} /></mesh>;
const Seg = ({ a, b, color = GRAY, width = 1.4, dashed = false }: { a: Vec3; b: Vec3; color?: string; width?: number; dashed?: boolean }) => (
  dashed ? <Line points={[a, b]} color={color} lineWidth={width} dashed dashSize={0.1} gapSize={0.08} /> : <Line points={[a, b]} color={color} lineWidth={width} />
);

/* ---------- weight bars: one bar per feature ---------- */
function Bars({ w, x0, y0, wd, ht, vmax = 40, show = 1, title, ghost, hi, names = true, cols = FCOL, valSize = 0.095, rows = 2 }: {
  w: number[]; x0: number; y0: number; wd: number; ht: number; vmax?: number; show?: number; title?: string; ghost?: number[]; hi?: number; names?: boolean; cols?: string[]; valSize?: number; rows?: number;
}) {
  const bw = (wd / w.length) * 0.58, mid = y0 + ht / 2, k = (ht / 2) / vmax;
  return (
    <group>
      <mesh position={[x0 + wd / 2, mid, -0.04]}><planeGeometry args={[wd, ht]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      <Seg a={[x0, mid, 0]} b={[x0 + wd, mid, 0]} color={GRAY} />
      {title && <Label position={[x0 + wd / 2, y0 + ht + 0.45, 0]} size={0.12} color={INK}>{title}</Label>}
      {w.map((v, j) => {
        const cx = x0 + ((j + 0.5) * wd) / w.length, h = Math.max(-ht / 2, Math.min(ht / 2, v * k)) * show, zero = Math.abs(v) < 1e-9;
        return (
          <group key={j}>
            {Math.abs(h) > 0.004 && <mesh position={[cx, mid + h / 2, 0]}><boxGeometry args={[bw, Math.abs(h), 0.06]} /><meshStandardMaterial color={cols[j]} transparent opacity={hi === undefined || hi === j ? 1 : 0.35} /></mesh>}
            {ghost && <Seg a={[cx - bw / 2 - 0.04, mid + Math.max(-ht / 2, Math.min(ht / 2, ghost[j] * k)), 0.08]} b={[cx + bw / 2 + 0.04, mid + Math.max(-ht / 2, Math.min(ht / 2, ghost[j] * k)), 0.08]} color={INK} width={2} />}
            {show > 0.5 && <Label position={[cx, mid + (v >= 0 ? 1 : -1) * (Math.abs(h) + 0.13), 0.05]} size={valSize} color={zero ? RED : INK}>{zero ? '0' : sg(v)}</Label>}
            {names && <Label position={[cx, y0 - 0.17 - (j % rows) * 0.22, 0]} size={0.085} color={cols[j]}>{FEATS[j]}</Label>}
          </group>
        );
      })}
    </group>
  );
}

/* ================= data: raw features become standardised ================= */
function DataScene() {
  const t = useSceneTime(), pr = seg(t, 0.2, 1.4), z = ease(seg(t, 2.6, 3.4));
  const rows = TR.slice(0, 5), X0 = -4.6, DX = 1.2;
  const col = (k: number) => X0 + 1.1 + k * DX;
  return (
    <group>
      <Label position={[0, 2.35, 0]} size={0.14} color={INK}>{z < 0.5 ? 'training houses: raw features' : 'the same houses after standardising (mean 0, spread 1)'}</Label>
      {['house', ...FEATS, 'price'].map((h, k) => <Label key={h} position={[k === 0 ? X0 + 0.2 : k === 7 ? col(6) + 0.1 : col(k - 1) + 0.1, 1.85, 0]} size={0.1} color={k === 0 || k === 7 ? INK : FCOL[k - 1]}>{h}</Label>)}
      <Seg a={[X0 - 0.3, 1.65, 0]} b={[col(6) + 0.6, 1.65, 0]} color={GRAY} />
      {rows.map((r, i) => i / 5 <= pr && (
        <group key={r.id}>
          <Label position={[X0 + 0.2, 1.3 - i * 0.42, 0]} size={0.11} color={INK}>{`#${r.id}`}</Label>
          {r.x.map((v, j) => <Label key={j} position={[col(j) + 0.1, 1.3 - i * 0.42, 0]} size={0.11} color={z < 0.5 ? INK : FCOL[j]}>{z < 0.5 ? String(v) : f2((v - STAT.mu[j]) / STAT.sd[j])}</Label>)}
          <Label position={[col(6) + 0.1, 1.3 - i * 0.42, 0]} size={0.11} color={INK}>{String(r.y)}</Label>
        </group>
      ))}
      <Label position={[X0 + 0.2, -0.95, 0]} size={0.09} color={GRAY}>{'… 16 training houses'}</Label>
      {pr >= 1 && <>
        <Label position={[X0 + 0.2, -1.4, 0]} size={0.1} color={GRAY}>mean</Label>
        <Label position={[X0 + 0.2, -1.75, 0]} size={0.1} color={GRAY}>spread</Label>
        {STAT.mu.map((m, j) => <Label key={`m${j}`} position={[col(j) + 0.1, -1.4, 0]} size={0.1} color={FCOL[j]}>{f1(m)}</Label>)}
        {STAT.sd.map((s, j) => <Label key={`s${j}`} position={[col(j) + 0.1, -1.75, 0]} size={0.1} color={FCOL[j]}>{f1(s)}</Label>)}
      </>}
      {z > 0.5 && <Label position={[0, -2.35, 0]} size={0.115} color={INK}>each value becomes (value − mean) / spread, so every feature has the same scale</Label>}
    </group>
  );
}
export const DataMovie = () => <Movie3D duration={4.6} once camera={[0, 0, 10.4]} caption={() => 'Six features per house, then standardised'}><DataScene /></Movie3D>;

/* ================= plain least squares: weights go wild ================= */
function OlsScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 2.2)), note = seg(t, 2.4, 3.2);
  const a = OLS.w[0], c = OLS.w[5];
  return (
    <group>
      <Bars w={OLS.w} x0={-4.8} y0={-1.5} wd={6.2} ht={3.4} show={g} title="least-squares weights (price change per 1 spread of the feature, ₹ lakh)" />
      {note > 0 && <>
        <Label position={[2.2, 1.55, 0]} size={0.12} color={FCOL[0]} anchorX="left">{`size ${sg(a)}`}</Label>
        <Label position={[2.2, 1.25, 0]} size={0.12} color={FCOL[5]} anchorX="left">{`size copy ${sg(c)}`}</Label>
        <Label position={[2.2, 0.9, 0]} size={0.12} color={INK} anchorX="left">{`together ${sg(a + c)}: they almost cancel`}</Label>
        <Label position={[2.2, 0.35, 0]} size={0.11} color={GRAY} anchorX="left">{`the two columns are ${f3(CORR_PAIR)} correlated`}</Label>
        <Label position={[2.2, -0.3, 0]} size={0.12} color={BLUE} anchorX="left">{`training error ${f1(OLS_S.train)}`}</Label>
        <Label position={[2.2, -0.62, 0]} size={0.12} color={RED} anchorX="left">{`validation error ${f1(OLS_S.val)}`}</Label>
        <Label position={[2.2, -1.1, 0]} size={0.1} color={GRAY} anchorX="left">same houses, ₹ lakh (RMSE)</Label>
      </>}
    </group>
  );
}
export const OlsMovie = () => <Movie3D duration={4} once camera={[0, 0, 10.4]} caption={() => 'Plain least squares: huge opposite weights on the near-duplicate pair'}><OlsScene /></Movie3D>;

/* ================= the penalty in one dimension ================= */
const PEN_L2 = [0, 8, 16, 48], PEN_L1 = [0, 0.3, 0.7, 1.2];
function PenaltyScene({ kind, lam }: { kind: 'l2' | 'l1'; lam: number }) {
  const t = useSceneTime(), g = seg(t, 0.2, 1.4), pen = ease(seg(t, 1.4, 2.8));
  const w1 = ONE_D.w1, L = kind === 'l2' ? lam : lam * w1;
  const data = (w: number) => (kind === 'l2' ? N * (w - w1) ** 2 : 0.5 * (w - w1) ** 2);
  const penal = (w: number) => (kind === 'l2' ? L * w * w : L * Math.abs(w)) * pen;
  const total = (w: number) => data(w) + penal(w);
  const lo = -0.4 * w1, hi = 1.5 * w1, ymax = data(lo) * 0.9;
  const B: Box = { x0: -4.8, y0: -1.9, w: 5.4, h: 3.7, xr: [lo, hi], yr: [0, ymax] };
  const best = kind === 'l2' ? (N * w1) / (N + L) : soft(w1, L);
  const bw = lerp(w1, best, pen);
  return (
    <group>
      <Frame b={B} title={kind === 'l2' ? 'loss as a function of one weight (size)' : 'loss as a function of one weight (size)'} xl="weight on size" yl="loss" />
      <Seg a={at(B, 0, 0, 0.02)} b={at(B, 0, ymax, 0.02)} color="#cbd5e1" />
      <Curve b={B} f={(w) => data(w)} from={lo} to={lo + (hi - lo) * g} color={BLUE} />
      {pen > 0.02 && <Curve b={B} f={penal} color={ORANGE} from={lo} to={lo + (hi - lo) * g} />}
      {pen > 0.02 && <Curve b={B} f={total} color={RED} width={3} from={lo} to={lo + (hi - lo) * g} />}
      <Dot p={at(B, w1, data(w1), 0.08)} c={BLUE} r={0.09} />
      {pen > 0.3 && <Dot p={at(B, bw, total(bw), 0.09)} c={RED} r={0.1} />}
      <group position={[1.0, 1.55, 0]}>
        <Label position={[0, 0, 0]} size={0.12} color={BLUE} anchorX="left">{kind === 'l2' ? 'blue: squared error of the houses' : 'blue: half the squared error'}</Label>
        <Label position={[0, -0.32, 0]} size={0.12} color={ORANGE} anchorX="left">{kind === 'l2' ? `orange: penalty λ·w²  (λ = ${lam})` : `orange: penalty λ·|w|  (λ = ${f2(L)})`}</Label>
        <Label position={[0, -0.64, 0]} size={0.12} color={RED} anchorX="left">red: the sum, minimised by training</Label>
        <Label position={[0, -1.15, 0]} size={0.12} color={INK} anchorX="left">{`least-squares weight: ${f2(w1)}`}</Label>
        <Label position={[0, -1.47, 0]} size={0.12} color={RED} anchorX="left">{`with the penalty: ${best === 0 ? 'exactly 0' : f2(best)}`}</Label>
        <Label position={[0, -1.85, 0]} size={0.1} color={GRAY} anchorX="left">{kind === 'l2' ? `shrink factor n / (n + λ) = ${f2(N / (N + L))}` : L >= w1 ? 'penalty is stronger than the pull: stuck at 0' : `shrinks by λ: ${f2(w1)} − ${f2(L)}`}</Label>
      </group>
    </group>
  );
}
export function PenaltyMovie({ kind }: { kind: 'l2' | 'l1' }) {
  const [i, setI] = useState(2);
  const list = kind === 'l2' ? PEN_L2 : PEN_L1;
  return (
    <Movie3D key={i} duration={3.6} once onEnd={nextOnEnd(i, startFirst<typeof i>((list.map((l, k) => [k, kind === 'l2' ? `λ = ${l}` : `λ = ${f2(l * ONE_D.w1)}`] as [number, string])).map((x) => x[0]), 2), setI)} camera={[0, 0, 10.4]} caption={() => (kind === 'l2' ? 'A squared penalty pulls the weight towards 0, never onto it' : 'An absolute-value penalty can pin the weight at exactly 0')}
      controls={<Pills label="Penalty strength" v={i} set={setI} items={list.map((l, k) => [k, kind === 'l2' ? `λ = ${l}` : `λ = ${f2(l * ONE_D.w1)}`] as [number, string])} />}>
      <PenaltyScene kind={kind} lam={list[i]} />
    </Movie3D>
  );
}

/* ================= ridge closed form: eigenvalues of XᵀX ================= */
function EigenScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.8)), a = ease(seg(t, 2.4, 3.8));
  const lam = BEST_RIDGE.lam, mu = EIG.values;
  const A: Box = { x0: -5.0, y0: -1.8, w: 5.6, h: 3.4, xr: [0, 6], yr: [0, 14] };
  const hB = (v: number) => (v / 14) * A.h;
  const Bw = 0.38;
  return (
    <group>
      <Frame b={A} title="how well pinned down is each direction?" yl="uncertainty 1/μ" />
      <Label position={[A.x0 + A.w / 2, A.y0 - 0.75, 0]} size={0.1} color="#475569">direction k (strongest → weakest)</Label>
      {mu.map((m, k) => {
        const x = at(A, k + 0.5, 0)[0], h0 = hB(1 / m) * g, h1 = hB(1 / (m + lam)) * g;
        return (
          <group key={k}>
            <mesh position={[x - Bw / 2 - 0.02, A.y0 + h0 / 2, 0.02]}><boxGeometry args={[Bw, Math.max(0.01, h0), 0.05]} /><meshStandardMaterial color="#fca5a5" /></mesh>
            {a > 0 && <mesh position={[x + Bw / 2 + 0.02, A.y0 + (h1 * a) / 2, 0.02]}><boxGeometry args={[Bw, Math.max(0.01, h1 * a), 0.05]} /><meshStandardMaterial color="#86efac" /></mesh>}
            <Label position={[x, A.y0 - 0.15 - (k % 2) * 0.22, 0]} size={0.085} color={INK}>{`μ=${m >= 10 ? f1(m) : f2(m)}`}</Label>
          </group>
        );
      })}
      <group position={[1.0, 1.5, 0]}>
        <Label position={[0, 0, 0]} size={0.12} color={RED} anchorX="left">{`red: 1 / μ  (smallest μ = ${f2(mu[5])} → ${f1(1 / mu[5])})`}</Label>
        {a > 0 && <Label position={[0, -0.32, 0]} size={0.12} color={GREEN} anchorX="left">{`green: 1 / (μ + λ),  λ = ${f2(lam)} → ${f2(1 / (mu[5] + lam))}`}</Label>}
        <Label position={[0, -0.85, 0]} size={0.11} color={INK} anchorX="left">{`μ = eigenvalues of XᵀX (6 × 6)`}</Label>
        <Label position={[0, -1.15, 0]} size={0.11} color={INK} anchorX="left">{`condition number μmax / μmin = ${Math.round(mu[0] / mu[5])}`}</Label>
        {a > 0.5 && <Label position={[0, -1.5, 0]} size={0.11} color={GREEN} anchorX="left">{`with λI added: ${Math.round((mu[0] + lam) / (mu[5] + lam))}`}</Label>}
        {a > 0.5 && <Label position={[0, -1.85, 0]} size={0.1} color={GRAY} anchorX="left">{`every eigenvalue is now at least λ = ${f2(lam)} > 0`}</Label>}
      </group>
    </group>
  );
}
export const EigenMovie = () => <Movie3D duration={4.6} once camera={[0, 0, 10.4]} caption={() => 'Adding λ to the diagonal lifts the tiny eigenvalue away from 0'}><EigenScene /></Movie3D>;

/* ================= geometry: contours + constraint shape on the correlated pair ================= */
type GeoKind = 'ridge' | 'lasso' | 'enet';
const GB: Box = { x0: -4.9, y0: -2.1, w: 4.2, h: 4.2, xr: [-PAIR_R, PAIR_R], yr: [-PAIR_R, PAIR_R] };
const inside = (p: [number, number]) => Math.abs(p[0]) <= PAIR_R && Math.abs(p[1]) <= PAIR_R;
function runs(pts: [number, number][]) {
  const out: [number, number][][] = []; let cur: [number, number][] = [];
  for (const p of pts) { if (inside(p)) cur.push(p); else { if (cur.length > 1) out.push(cur); cur = []; } }
  if (cur.length > 1) out.push(cur);
  return out;
}
/** boundary of α‖w‖₁ + (1−α)/2‖w‖² = t */
function shape(alpha: number, tt: number, k = 160): [number, number][] {
  return Array.from({ length: k + 1 }, (_, i) => {
    const th = (2 * Math.PI * i) / k, c = Math.abs(Math.cos(th)) + Math.abs(Math.sin(th));
    const r = alpha >= 0.999 ? tt / c : (-alpha * c + Math.sqrt(alpha * alpha * c * c + 2 * (1 - alpha) * tt)) / (1 - alpha);
    return [r * Math.cos(th), r * Math.sin(th)] as [number, number];
  });
}
const mixPen = (alpha: number, w: number[]) => alpha * (Math.abs(w[0]) + Math.abs(w[1])) + ((1 - alpha) / 2) * (w[0] ** 2 + w[1] ** 2);
const GEO_LAMS = [0.5, 0.15, 0.03];
function GeoScene({ kind, alpha, lamSel }: { kind: GeoKind; alpha: number; lamSel: number }) {
  const t = useSceneTime(), s = ease(seg(t, 0.4, 3.4)), cs = seg(t, 0.1, 0.4);
  const frames = useMemo(() => {
    const top = (PAIR_LMAX / Math.max(alpha, 0.05)) * 1.2, out: { lam: number; w: [number, number] }[] = [];
    let w: number[] | undefined;
    for (let i = 0; i <= 40; i++) { const lam = Math.exp(lerp(Math.log(top), Math.log(lamSel), i / 40)); w = pairSolve(lam, alpha, w); out.push({ lam, w: [w[0], w[1]] }); }
    return out;
  }, [alpha, lamSel]);
  const fr = frames[Math.min(40, Math.round(s * 40))], w = fr.w, tt = mixPen(alpha, w);
  const c0 = 0.2 * PAIR_R * PAIR_R * 0.006;
  const sol = at(GB, w[0], w[1], 0.1);
  const toP = (p: [number, number]): Vec3 => at(GB, p[0], p[1], 0.05);
  return (
    <group>
      <Frame b={GB} title="two weights: size (across) and size copy (up)" xl="weight on size" yl="weight on size copy" />
      <Seg a={at(GB, -PAIR_R, 0, 0.01)} b={at(GB, PAIR_R, 0, 0.01)} color="#cbd5e1" />
      <Seg a={at(GB, 0, -PAIR_R, 0.01)} b={at(GB, 0, PAIR_R, 0.01)} color="#cbd5e1" />
      {[1 / 16, 1 / 4, 1, 4].map((k) => runs(contour(c0 * k * 40)).map((r, i) => <Line key={`${k}-${i}`} points={r.map(toP)} color="#93c5fd" lineWidth={1.2} />))}
      {runs(contour(Math.max(1e-6, pairExcess(w)))).map((r, i) => <Line key={`cur${i}`} points={r.map(toP)} color={BLUE} lineWidth={2.4} />)}
      {cs > 0 && runs(shape(alpha, tt)).map((r, i) => <Line key={`sh${i}`} points={r.map(toP)} color={ORANGE} lineWidth={3} />)}
      <Dot p={at(GB, PAIR_OLS[0], PAIR_OLS[1], 0.1)} c={INK} r={0.08} />
      <Label position={[at(GB, PAIR_OLS[0], PAIR_OLS[1])[0] + 0.12, at(GB, PAIR_OLS[0], PAIR_OLS[1])[1] + 0.2, 0.1]} size={0.09} color={INK} anchorX="left">least squares</Label>
      <Dot p={sol} c={RED} r={0.1} />
      <group position={[-0.1, 1.75, 0]}>
        <Label position={[0, 0, 0]} size={0.12} color={BLUE} anchorX="left">blue ovals: the same training loss</Label>
        <Label position={[0, -0.3, 0]} size={0.12} color={ORANGE} anchorX="left">{kind === 'ridge' ? 'orange circle: weights allowed by the penalty' : kind === 'lasso' ? 'orange diamond: weights allowed by the penalty' : `orange shape: α = ${alpha} of the mix`}</Label>
        <Label position={[0, -0.6, 0]} size={0.12} color={RED} anchorX="left">red dot: where they just touch</Label>
        <Label position={[0, -1.1, 0]} size={0.12} color={INK} anchorX="left">{`λ = ${fr.lam >= 1 ? f1(fr.lam) : f2(fr.lam)}`}</Label>
        <Label position={[0, -1.42, 0]} size={0.12} color={RED} anchorX="left">{`weights (${f1(w[0])}, ${f1(w[1])})`}</Label>
        <Label position={[0, -1.74, 0]} size={0.1} color={GRAY} anchorX="left">{Math.abs(w[0]) < 1e-9 || Math.abs(w[1]) < 1e-9 ? 'one weight is exactly 0' : 'both weights non-zero'}</Label>
        <Label position={[0, -2.06, 0]} size={0.1} color={GRAY} anchorX="left">{`least squares (${f1(PAIR_OLS[0])}, ${f1(PAIR_OLS[1])})`}</Label>
      </group>
    </group>
  );
}
export function GeoMovie({ kind }: { kind: GeoKind }) {
  const [i, setI] = useState(1), [a, setA] = useState(0.5);
  const alpha = kind === 'ridge' ? 0 : kind === 'lasso' ? 1 : a;
  const lamSel = kind === 'enet' ? PAIR_LASSO_LAM : PAIR_LMAX * GEO_LAMS[i];
  return (
    <Movie3D key={`${kind}${i}${a}`} duration={4.4} once camera={[0, 0, 10.4]} caption={() => (kind === 'ridge' ? 'Ridge: the circle grows until it touches the loss oval' : kind === 'lasso' ? 'Lasso: the diamond touches the oval at a corner' : 'Elastic net: a shape between circle and diamond')}
      controls={kind === 'enet'
        ? <Pills label="Mix" v={a} set={setA} items={[[0, 'α = 0 (ridge)'], [0.25, 'α = 0.25'], [0.5, 'α = 0.5'], [0.75, 'α = 0.75'], [1, 'α = 1 (lasso)']] as [number, string][]} />
        : <Pills label="Penalty strength" v={i} set={setI} items={[[0, 'strong penalty'], [1, 'medium'], [2, 'weak']] as [number, string][]} />}>
      <GeoScene kind={kind} alpha={alpha} lamSel={lamSel} />
    </Movie3D>
  );
}

/* ================= coefficient paths ================= */
type PathRow = { lam: number; w: number[]; val: number; nz: number };
function PathScene({ rows, kind, exits }: { rows: PathRow[]; kind: GeoKind; exits?: number[] }) {
  const t = useSceneTime(), prog = seg(t, 0.3, 5.2);
  const x0 = lg(rows[0].lam), x1 = lg(rows[rows.length - 1].lam), wm = Math.max(...rows.flatMap((r) => r.w.map(Math.abs))) * 1.08;
  const B: Box = { x0: -4.9, y0: -2.0, w: 6.0, h: 3.9, xr: [x0, x1], yr: [-wm * 0.35, wm] };
  const upto = Math.min(rows.length - 1, Math.floor(prog * (rows.length - 1)));
  const cur = rows[upto];
  return (
    <group>
      <Frame b={B} title="every weight as the penalty grows" xl="log10 λ (stronger penalty →)" yl="weight" />
      <Seg a={at(B, x0, 0, 0.02)} b={at(B, x1, 0, 0.02)} color={GRAY} dashed />
      {FEATS.map((_, j) => <Line key={j} points={rows.slice(0, upto + 1).map((r) => at(B, lg(r.lam), r.w[j], 0.05))} color={FCOL[j]} lineWidth={2.6} />)}
      {upto > 0 && <Seg a={at(B, lg(cur.lam), -wm * 0.35, 0.03)} b={at(B, lg(cur.lam), wm, 0.03)} color="#94a3b8" dashed />}
      {kind !== 'ridge' && exits && exits.map((e, j) => isFinite(e) && lg(e) <= lg(cur.lam) && <group key={j}><Dot p={at(B, lg(e), 0, 0.09)} c={FCOL[j]} r={0.085} /><Label position={[at(B, lg(e), 0)[0], at(B, lg(e), 0)[1] - 0.2 - j * 0.2, 0.1]} size={0.08} color={FCOL[j]}>{FEATS[j]}</Label></group>)}
      <group position={[1.5, 1.8, 0]}>
        {FEATS.map((n, j) => <Label key={n} position={[0, -j * 0.3, 0]} size={0.115} color={FCOL[j]} anchorX="left">{`${n}   ${Math.abs(cur.w[j]) < 1e-9 ? '0' : sg(cur.w[j])}`}</Label>)}
        <Label position={[0, -2.1, 0]} size={0.115} color={INK} anchorX="left">{`λ = ${cur.lam >= 1 ? f1(cur.lam) : cur.lam >= 0.01 ? f2(cur.lam) : cur.lam.toFixed(3)}`}</Label>
        <Label position={[0, -2.42, 0]} size={0.115} color={INK} anchorX="left">{`non-zero weights: ${cur.nz}`}</Label>
        {kind === 'ridge' && <Label position={[0, -2.74, 0]} size={0.115} color={RED} anchorX="left">{`validation error ${f2(cur.val)}`}</Label>}
      </group>
    </group>
  );
}
const ridgeRows: PathRow[] = RIDGE_PATH.map((r) => ({ lam: r.lam, w: r.w, val: r.val, nz: r.w.filter((v) => Math.abs(v) > 1e-9).length }));
const lassoRows: PathRow[] = LASSO_PATH.map((r) => ({ lam: r.lam, w: r.w, val: valOf(r.w), nz: r.w.filter((v) => Math.abs(v) > 1e-9).length }));
export function PathMovie({ kind, exits }: { kind: GeoKind; exits?: number[] }) {
  const [a, setA] = useState(0.5);
  const rows = useMemo(() => (kind === 'ridge' ? ridgeRows : kind === 'lasso' ? lassoRows : enetPath(a)), [kind, a]);
  const ex = useMemo(() => (kind === 'ridge' ? undefined : exits ?? FEATS.map((_, j) => { let k = rows.length - 1; while (k >= 0 && Math.abs(rows[k].w[j]) <= 1e-9) k--; return k + 1 < rows.length ? rows[k + 1].lam : Infinity; })), [rows, kind, exits]);
  return (
    <Movie3D key={`${kind}${a}`} duration={5.8} once onEnd={kind === 'enet' ? nextOnEnd(a, startFirst<number>([0.1, 0.5, 0.9], 0.5), setA) : undefined} camera={[0, 0, 10.4]} caption={() => (kind === 'ridge' ? 'Ridge path: weights shrink smoothly and never reach 0' : kind === 'lasso' ? 'Lasso path: weights hit 0 one by one' : `Elastic net path (α = ${a}): correlated weights leave together`)}
      controls={kind === 'enet' ? <Pills label="Mix" v={a} set={setA} items={[[0.1, 'α = 0.1'], [0.5, 'α = 0.5'], [0.9, 'α = 0.9']] as [number, string][]} /> : undefined}>
      <PathScene rows={rows} kind={kind} exits={ex} />
    </Movie3D>
  );
}

/* ================= the λ knob: weights + errors ================= */
type Knob = { lam: number; w: number[]; train: number; val: number; test: number; nz: number };
export function KnobMovie({ kind }: { kind: 'ridge' | 'lasso' }) {
  const list: Knob[] = kind === 'ridge' ? R_KNOB : LASSO_KNOB;
  const [i, setI] = useState(kind === 'ridge' ? 2 : 2);
  const k = list[i];
  const Scene = () => {
    const t = useSceneTime(), g = ease(seg(t, 0.2, 1.6));
    return (
      <group>
        <Bars w={k.w} x0={-4.8} y0={-1.5} wd={6.2} ht={3.4} show={g} ghost={OLS.w} title={`${kind === 'ridge' ? 'ridge' : 'lasso'} weights, λ = ${+k.lam.toFixed(2)}  (black ticks: least squares)`} />
        <Label position={[2.2, 1.3, 0]} size={0.12} color={BLUE} anchorX="left">{`training error ${f2(k.train)}`}</Label>
        <Label position={[2.2, 0.95, 0]} size={0.12} color={RED} anchorX="left">{`validation error ${f2(k.val)}`}</Label>
        <Label position={[2.2, 0.6, 0]} size={0.1} color={GRAY} anchorX="left">{`least squares: ${f2(OLS_S.train)} / ${f2(OLS_S.val)}`}</Label>
        <Label position={[2.2, 0.1, 0]} size={0.12} color={INK} anchorX="left">{`non-zero weights: ${k.nz} of 6`}</Label>
        <Label position={[2.2, -0.4, 0]} size={0.1} color={GRAY} anchorX="left">{k.lam === 0 ? 'no penalty = least squares' : k.val < OLS_S.val ? 'penalty helps on unseen houses' : 'too strong: error rises again'}</Label>
      </group>
    );
  };
  return (
    <Movie3D key={`${kind}${i}`} duration={2.6} once onEnd={nextOnEnd(i, startFirst<number>(list.map((_, n) => n), 2), setI)} camera={[0, 0, 10.4]} caption={() => `${kind === 'ridge' ? 'Ridge' : 'Lasso'} with λ = ${+k.lam.toFixed(2)}`}
      controls={<Pills label="Penalty strength" v={i} set={setI} items={list.map((l, n) => [n, `λ = ${l.lam}`] as [number, string])} />}>
      <Scene />
    </Movie3D>
  );
}

/* ================= cross-validation curves ================= */
type CvKind = 'ridge' | 'lasso' | 'enet';
function CvScene({ kind }: { kind: CvKind }) {
  const t = useSceneTime(), prog = seg(t, 0.3, 3.6), mk = ease(seg(t, 3.8, 4.6));
  const curves = kind === 'ridge' ? [{ c: CV_RIDGE, col: BLUE, name: 'ridge' }] : kind === 'lasso' ? [{ c: CV_LASSO, col: BLUE, name: 'lasso' }]
    : CV_ENET.map((e, i) => ({ c: e.curve, col: [PURPLE, GREEN, ORANGE][i], name: `α = ${e.alpha}` }));
  const all = curves.flatMap((x) => x.c), xa = Math.min(...all.map((c) => lg(c.lam))), xb = Math.max(...all.map((c) => lg(c.lam)));
  const B: Box = { x0: -4.9, y0: -2.0, w: 6.0, h: 3.9, xr: [xa, xb], yr: [5, 25] };
  const best = kind === 'ridge' ? BEST_RIDGE : kind === 'lasso' ? BEST_LASSO : BEST_ENET;
  const se1 = kind === 'ridge' ? SE1_RIDGE : kind === 'lasso' ? SE1_LASSO : null;
  const bestAlpha = kind === 'enet' ? BEST_ENET.alpha : null;
  return (
    <group>
      <Frame b={B} title="4-fold cross-validation error against λ" xl="log10 λ (stronger penalty →)" />
      <Label position={[B.x0 - 0.7, B.y0 + B.h / 2, 0]} size={0.11} color="#475569" anchorX="right">error (₹ lakh)</Label>
      {[10, 15, 20].map((v) => <Label key={v} position={[B.x0 - 0.08, at(B, xa, v)[1], 0]} size={0.09} color={GRAY} anchorX="right">{String(v)}</Label>)}
      {curves.map((cv, ci) => {
        const n = Math.max(2, Math.round(cv.c.length * prog));
        return (
          <group key={ci}>
            <Line points={cv.c.slice(0, n).map((c) => at(B, lg(c.lam), c.mean, 0.05))} color={cv.col} lineWidth={2.8} />
            {prog >= 1 && cv.c.filter((_, i) => i % 4 === 0).map((c, i) => <Seg key={i} a={at(B, lg(c.lam), c.mean - c.se, 0.04)} b={at(B, lg(c.lam), c.mean + c.se, 0.04)} color={cv.col} width={1} />)}
          </group>
        );
      })}
      {mk > 0 && <>
        <Dot p={at(B, lg(best.lam), best.mean, 0.1)} c={RED} r={0.1 * mk} />
        <Seg a={at(B, lg(best.lam), 5, 0.03)} b={at(B, lg(best.lam), best.mean, 0.03)} color={RED} dashed />
        {se1 && <Dot p={at(B, lg(se1.lam), se1.mean, 0.1)} c={GREEN} r={0.08 * mk} />}
      </>}
      <group position={[1.4, 1.8, 0]}>
        {kind === 'enet' && curves.map((cv, i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.115} color={cv.col} anchorX="left">{`${cv.name}`}</Label>)}
        {mk > 0 && <>
          <Label position={[0, kind === 'enet' ? -1.15 : 0, 0]} size={0.12} color={RED} anchorX="left">{`best λ = ${best.lam >= 1 ? f1(best.lam) : f2(best.lam)}${bestAlpha !== null ? `, α = ${bestAlpha}` : ''}`}</Label>
          <Label position={[0, kind === 'enet' ? -1.47 : -0.32, 0]} size={0.12} color={INK} anchorX="left">{`CV error ${f2(best.mean)} ± ${f2(best.se)}`}</Label>
          {se1 && <Label position={[0, kind === 'enet' ? -1.85 : -0.7, 0]} size={0.1} color={GREEN} anchorX="left">{`green: one-standard-error λ = ${f1(se1.lam)}`}</Label>}
          <Label position={[0, kind === 'enet' ? -2.2 : -1.1, 0]} size={0.1} color={GRAY} anchorX="left">{'bars: ± 1 standard error across folds'}</Label>
        </>}
      </group>
    </group>
  );
}
export const CvMovie = ({ kind }: { kind: CvKind }) => <Movie3D duration={5.2} once camera={[0, 0, 10.4]} fit={7.4} caption={() => 'Choose the penalty with the lowest cross-validation error'}><CvScene kind={kind} /></Movie3D>;

/* ================= scaling ================= */
function ScaleScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 2.0)), n = seg(t, 2.2, 3.2);
  const x0 = -4.8, wd = 6.2, y0 = -1.5, ht = 3.4, vm = 40, mid = y0 + ht / 2, k = (ht / 2) / vm;
  const series = [{ w: SCALE.ols, c: '#cbd5e1' }, { w: SCALE.std, c: BLUE }, { w: SCALE.raw, c: ORANGE }];
  return (
    <group>
      <mesh position={[x0 + wd / 2, mid, -0.04]}><planeGeometry args={[wd, ht]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      <Seg a={[x0, mid, 0]} b={[x0 + wd, mid, 0]} color={GRAY} />
      <Label position={[x0 + wd / 2, y0 + ht + 0.2, 0]} size={0.12} color={INK}>{`ridge, λ = ${SCALE.lam}: weights per 1 spread of each feature`}</Label>
      {FEATS.map((nm, j) => {
        const cx = x0 + ((j + 0.5) * wd) / 6;
        return (
          <group key={nm}>
            {series.map((s, si) => { const h = Math.max(-ht / 2, Math.min(ht / 2, s.w[j] * k)) * g; return Math.abs(h) > 0.005 && <mesh key={si} position={[cx + (si - 1) * 0.27, mid + h / 2, 0]}><boxGeometry args={[0.24, Math.abs(h), 0.06]} /><meshStandardMaterial color={s.c} /></mesh>; })}
            <Label position={[cx, y0 - 0.17, 0]} size={0.085} color={FCOL[j]}>{nm}</Label>
            {n > 0 && <Label position={[cx, y0 - 0.68 - (j % 2) * 0.22, 0]} size={0.075} color={GRAY}>{`spread ${f1(SCALE.sdFeat[j])}`}</Label>}
          </group>
        );
      })}
      <Label position={[2.2, 1.3, 0]} size={0.115} color="#94a3b8" anchorX="left">grey: least squares</Label>
      <Label position={[2.2, 1.0, 0]} size={0.115} color={BLUE} anchorX="left">blue: ridge on standardised features</Label>
      <Label position={[2.2, 0.7, 0]} size={0.115} color={ORANGE} anchorX="left">orange: ridge on raw units</Label>
      {n > 0 && <>
        <Label position={[2.2, 0.15, 0]} size={0.11} color={INK} anchorX="left">{`bedrooms (spread ${f2(SCALE.sdFeat[1])}): ${sg(SCALE.ols[1])} → ${sg(SCALE.raw[1])}`}</Label>
        <Label position={[2.2, -0.15, 0]} size={0.11} color={INK} anchorX="left">{`size (spread ${f1(SCALE.sdFeat[0])}): ${sg(SCALE.ols[0])} → ${sg(SCALE.raw[0])}`}</Label>
        <Label position={[2.2, -0.6, 0]} size={0.1} color={GRAY} anchorX="left">{`validation error: ${f2(SCALE.valStd)} standardised, ${f2(SCALE.valRaw)} raw`}</Label>
        <Label position={[2.2, -0.9, 0]} size={0.1} color={GRAY} anchorX="left">{`test error: ${f2(SCALE.testStd)} standardised, ${f2(SCALE.testRaw)} raw`}</Label>
      </>}
    </group>
  );
}
export const ScaleMovie = () => <Movie3D duration={4.2} once camera={[0, 0, 10.4]} caption={() => 'Without standardising, the penalty depends on units, not on usefulness'}><ScaleScene /></Movie3D>;

/* ================= bias and variance ================= */
function BvScene() {
  const t = useSceneTime(), g = seg(t, 0.3, 3.2);
  const ymax = 260;
  const B: Box = { x0: -4.8, y0: -2.0, w: 6.0, h: 3.9, xr: [0, BV.length - 1], yr: [0, ymax] };
  const n = Math.max(2, Math.round(BV.length * g));
  const bestI = BV.reduce((b, r, i) => (r.total < BV[b].total ? i : b), 0);
  const line = (key: 'variance' | 'bias2' | 'total', col: string) => <Line points={BV.slice(0, n).map((r, i) => at(B, i, r[key], 0.05))} color={col} lineWidth={2.8} />;
  return (
    <group>
      <Frame b={B} title="error of 60 refits on 8 unseen houses" yl="squared error" />
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.8, 0]} size={0.11} color="#475569">λ (stronger penalty →)</Label>
      {BV.map((r, i) => <Label key={i} position={[at(B, i, 0)[0], B.y0 - 0.4, 0]} size={0.085} color={GRAY}>{String(r.lam)}</Label>)}
      {line('variance', RED)}{line('bias2', BLUE)}{line('total', INK)}
      {g >= 1 && <Dot p={at(B, bestI, BV[bestI].total, 0.1)} c={GREEN} r={0.1} />}
      <group position={[1.5, 1.7, 0]}>
        <Label position={[0, 0, 0]} size={0.12} color={RED} anchorX="left">red: variance (refits disagree)</Label>
        <Label position={[0, -0.32, 0]} size={0.12} color={BLUE} anchorX="left">blue: bias² (average is off target)</Label>
        <Label position={[0, -0.64, 0]} size={0.12} color={INK} anchorX="left">black: sum</Label>
        {g >= 1 && <>
          <Label position={[0, -1.1, 0]} size={0.115} color={INK} anchorX="left">{`λ = 0: variance ${f1(BV[0].variance)}, bias² ${f1(BV[0].bias2)}`}</Label>
          <Label position={[0, -1.42, 0]} size={0.115} color={GREEN} anchorX="left">{`λ = ${BV[bestI].lam}: variance ${f1(BV[bestI].variance)}, bias² ${f1(BV[bestI].bias2)}`}</Label>
          <Label position={[0, -1.74, 0]} size={0.115} color={INK} anchorX="left">{`λ = ${BV[BV.length - 1].lam}: variance ${f1(BV[BV.length - 1].variance)}, bias² ${f1(BV[BV.length - 1].bias2)}`}</Label>
        </>}
      </group>
    </group>
  );
}
export const BiasVarMovie = () => <Movie3D duration={4.4} once camera={[0, 0, 10.4]} caption={() => 'Ridge trades a little bias for a lot less variance'}><BvScene /></Movie3D>;

/* ================= lasso coordinate descent ================= */
function CdScene() {
  const t = useSceneTime();
  const S = CD.steps, K = Math.min(S.length - 1, Math.floor(seg(t, 0.4, 8.0) * (S.length - 0.01)));
  const fin = ease(seg(t, 8.6, 9.8)), st = S[K];
  const w = t > 8.6 ? st.w.map((v, j) => lerp(v, CD.final[j], fin)) : st.w;
  const rm = Math.max(...S.map((s) => Math.abs(s.rho))) * 1.1;
  const TB: Box = { x0: 0.9, y0: -1.5, w: 3.9, h: 3.4, xr: [-rm, rm], yr: [-rm, rm] };
  const lam = CD_LAM;
  return (
    <group>
      <Bars w={w} x0={-4.9} y0={-1.5} wd={5.2} ht={3.4} vmax={22} hi={t > 8.6 ? undefined : st.j} title="weights, updated one at a time" />
      <Frame b={TB} title="soft-thresholding rule" xl="pull ρ from the data" />
      <Label position={[TB.x0 + 0.08, TB.y0 + TB.h - 0.2, 0]} size={0.1} color="#475569" anchorX="left">new weight</Label>
      <mesh position={[at(TB, 0, 0)[0], TB.y0 + TB.h / 2, -0.01]}><planeGeometry args={[(2 * lam / (2 * rm)) * TB.w, TB.h]} /><meshBasicMaterial color="#fecaca" transparent opacity={0.7} /></mesh>
      <Seg a={at(TB, -rm, 0, 0.02)} b={at(TB, rm, 0, 0.02)} color="#cbd5e1" />
      <Seg a={at(TB, 0, -rm, 0.02)} b={at(TB, 0, rm, 0.02)} color="#cbd5e1" />
      <Line points={[at(TB, -rm, -(rm - lam), 0.04), at(TB, -lam, 0, 0.04), at(TB, lam, 0, 0.04), at(TB, rm, rm - lam, 0.04)]} color={PURPLE} lineWidth={3} />
      {t <= 8.6 && <Dot p={at(TB, st.rho, st.after, 0.1)} c={FCOL[st.j]} r={0.1} />}
      <Label position={[at(TB, 0, rm * 0.9)[0] + 0.1, at(TB, 0, rm * 0.9)[1], 0.05]} size={0.085} color={RED} anchorX="left">{`dead zone ±${f2(lam)}`}</Label>
      <Label position={[-2.3, -2.2, 0]} size={0.12} color={INK}>{t > 8.6 ? `converged after ${CD.sweeps} sweeps` : `sweep ${st.sweep}, now updating ${FEATS[st.j]}`}</Label>
      {t <= 8.6 && <Label position={[-2.3, -2.5, 0]} size={0.115} color={FCOL[st.j]}>{`pull ρ = ${f2(st.rho)},  λ = ${f2(lam)}  →  new weight ${f2(st.after)}${Math.abs(st.after) < 1e-9 ? ' (exactly 0)' : ''}`}</Label>}
      {t > 8.6 && <Label position={[-2.3, -2.5, 0]} size={0.115} color={INK}>{`the first ${CD.steps.length / 6} sweeps are only the start; the final answer keeps ${CD.final.filter((v) => Math.abs(v) > 1e-9).length} weights`}</Label>}
    </group>
  );
}
export const CdMovie = () => <Movie3D duration={10.4} once camera={[0, 0, 10.4]} caption={() => 'Coordinate descent: fix all weights but one, apply soft-thresholding, move on'}><CdScene /></Movie3D>;

/* ================= limits of lasso + grouping ================= */
function LimitScene({ mode }: { mode: 'group' | 'np' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 2.0));
  if (mode === 'np') {
    return (
      <group>
        <Bars w={NLP.w} x0={-4.8} y0={-0.1} wd={4.6} ht={2.2} vmax={18} show={g} title={`lasso: only ${NLP.n} houses, 6 features`} />
        <Bars w={NLP.wE} x0={0.4} y0={-0.1} wd={4.6} ht={2.2} vmax={18} show={g} title="elastic net (α = 0.5), same λ" />
        <Label position={[-2.5, -1.2, 0]} size={0.12} color={RED}>{`non-zero weights: ${NLP.nz}  (never more than ${NLP.n})`}</Label>
        <Label position={[2.7, -1.2, 0]} size={0.12} color={GREEN}>{`non-zero weights: ${NLP.nzE}`}</Label>
      </group>
    );
  }
  const c = PAIR_BOOT.cnt, B = PAIR_BOOT.B;
  const row = (name: string, d: { size: number; copy: number; both: number }, y: number) => {
    let x = -4.4; const W = 6.0;
    return (
      <group>
        <Label position={[-4.9, y, 0]} size={0.12} color={INK} anchorX="left">{name}</Label>
        {([['only size', d.size, FCOL[0]], ['only copy', d.copy, FCOL[5]], ['both', d.both, GREEN]] as const).map(([lb, v, col]) => {
          const w = (v / B) * W * g, cx = x + w / 2; x += w;
          return <group key={lb}>{w > 0.01 && <mesh position={[cx - 0.0, y - 0.45, 0]}><boxGeometry args={[w, 0.36, 0.05]} /><meshStandardMaterial color={col} /></mesh>}{w > 0.5 && g > 0.9 && <Label position={[cx, y - 0.45, 0.05]} size={0.095} color="#ffffff">{`${lb} ${v}`}</Label>}</group>;
        })}
      </group>
    );
  };
  return (
    <group>
      <Label position={[-1.5, 2.2, 0]} size={0.125} color={INK}>{`which of the pair survives? ${B} refits on resampled training houses`}</Label>
      {row('lasso', c.lasso, 1.4)}
      {row('elastic net, α = 0.5', c.enet, -0.3)}
      <Label position={[-1.5, -1.6, 0]} size={0.115} color={INK}>{`average |weight| size / copy: lasso ${f1(PAIR_BOOT.avg.lasso[0])} / ${f1(PAIR_BOOT.avg.lasso[1])},  elastic net ${f1(PAIR_BOOT.avg.enet[0])} / ${f1(PAIR_BOOT.avg.enet[1])}`}</Label>
      <Label position={[-1.5, -2.0, 0]} size={0.1} color={GRAY}>{`same penalty λ = ${f2(PAIR_BOOT.lam)} for both`}</Label>
    </group>
  );
}
export function LimitsMovie({ start = 'group' }: { start?: 'group' | 'np' }) {
  const [m, setM] = useState<'group' | 'np'>(start);
  return (
    <Movie3D key={m} duration={3} once onEnd={nextOnEnd(m, startFirst<typeof m>(([['group', 'correlated group'], ['np', 'fewer houses than features']] as ['group' | 'np', string][]).map((x) => x[0]), start), setM)} camera={[0, 0, 10.4]} caption={() => (m === 'group' ? 'Lasso picks one of a correlated pair, and a different one on different samples' : 'With fewer houses than features lasso keeps at most as many features as houses')}
      controls={<Pills label="Limit" v={m} set={setM} items={[['group', 'correlated group'], ['np', 'fewer houses than features']] as ['group' | 'np', string][]} />}>
      <LimitScene mode={m} />
    </Movie3D>
  );
}

/* ================= grouping on the pair: weights of each method ================= */
function GroupScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 2.0)), b = ease(seg(t, 2.4, 3.6));
  const items: [string, number[], string][] = [['least squares', PAIR_FITS.ols, '#94a3b8'], ['ridge', PAIR_FITS.ridge, BLUE], ['lasso', PAIR_FITS.lasso, RED], ['elastic net', PAIR_FITS.enet, GREEN]];
  const y0 = -1.6, ht = 3.0, mid = y0 + ht / 2, k = (ht / 2) / 26, x0 = -4.9, wd = 5.2;
  return (
    <group>
      <mesh position={[x0 + wd / 2, mid, -0.04]}><planeGeometry args={[wd, ht]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      <Seg a={[x0, mid, 0]} b={[x0 + wd, mid, 0]} color={GRAY} />
      <Label position={[x0 + wd / 2, y0 + ht + 0.55, 0]} size={0.12} color={INK}>weights on the near-duplicate pair</Label>
      {items.map(([nm, w, col], i) => {
        const cx = x0 + ((i + 0.5) * wd) / 4;
        return (
          <group key={nm}>
            {w.map((v, j) => { const h = Math.max(-ht / 2, Math.min(ht / 2, v * k)) * g; return <group key={j}>{Math.abs(h) > 0.005 && <mesh position={[cx + (j - 0.5) * 0.3, mid + h / 2, 0]}><boxGeometry args={[0.26, Math.abs(h), 0.06]} /><meshStandardMaterial color={j ? '#fca5a5' : '#93c5fd'} /></mesh>}{g > 0.6 && <Label position={[cx + (j - 0.5) * 0.3, mid + (v >= 0 ? 1 : -1) * (Math.abs(h) + 0.14 + (j ? 0.2 : 0)), 0.05]} size={0.085} color={INK}>{Math.abs(v) < 1e-9 ? '0' : sg(v)}</Label>}</group>; })}
            <Label position={[cx, y0 - 0.17, 0]} size={0.095} color={col}>{nm}</Label>
          </group>
        );
      })}
      <Label position={[-2.3, -2.2, 0]} size={0.09} color={GRAY}>left bar of each pair: size (blue) · right bar: size copy (red)</Label>
      {b > 0 && <group position={[1.1, 1.3, 0]}>
        <Label position={[0, 0, 0]} size={0.115} color={INK} anchorX="left">{`${PAIR_BOOT.B} refits on resampled houses:`}</Label>
        <Label position={[0, -0.35, 0]} size={0.11} color={RED} anchorX="left">{`lasso: size only ${PAIR_BOOT.cnt.lasso.size}, copy only ${PAIR_BOOT.cnt.lasso.copy}, both ${PAIR_BOOT.cnt.lasso.both}`}</Label>
        <Label position={[0, -0.7, 0]} size={0.11} color={GREEN} anchorX="left">{`elastic net: both kept ${PAIR_BOOT.cnt.enet.both} of ${PAIR_BOOT.B}`}</Label>
        <Label position={[0, -1.15, 0]} size={0.1} color={GRAY} anchorX="left">{`elastic net weights ${f1(PAIR_FITS.enet[0])} and ${f1(PAIR_FITS.enet[1])}:`}</Label>
        <Label position={[0, -1.45, 0]} size={0.1} color={GRAY} anchorX="left">the pair shares the credit</Label>
      </group>}
    </group>
  );
}
export const GroupMovie = () => <Movie3D duration={4.4} once camera={[0, 0, 10.4]} caption={() => 'Grouping effect: elastic net keeps correlated features together'}><GroupScene /></Movie3D>;

/* ================= final models side by side ================= */
function CompareScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.8));
  const items: [string, number[], string, number, number][] = [
    ['ridge', M_RIDGE.w, `λ = ${f2(BEST_RIDGE.lam)}`, M_RIDGE.rmse(ROWS.filter((r) => r.part === 'val')), M_RIDGE.rmse(ROWS.filter((r) => r.part === 'test'))],
    ['lasso', M_LASSO.w, `λ = ${f2(BEST_LASSO.lam)}`, M_LASSO.rmse(ROWS.filter((r) => r.part === 'val')), M_LASSO.rmse(ROWS.filter((r) => r.part === 'test'))],
    ['elastic net', M_ENET.w, `λ = ${f2(BEST_ENET.lam)}, α = ${BEST_ENET.alpha}`, M_ENET.rmse(ROWS.filter((r) => r.part === 'val')), M_ENET.rmse(ROWS.filter((r) => r.part === 'test'))],
  ];
  return (
    <group>
      {items.map(([nm, w, par, v, te], i) => (
        <group key={nm}>
          <Bars w={w} x0={-5.0 + i * 3.4} y0={-1.1} wd={3.1} ht={2.8} vmax={24} show={g} title={`${nm} (${par})`} valSize={0.08} rows={3} />
          <Label position={[-3.45 + i * 3.4, -2.35, 0]} size={0.1} color={RED}>{`validation ${f2(v)}`}</Label>
          <Label position={[-3.45 + i * 3.4, -2.65, 0]} size={0.1} color={GRAY}>{`test ${f2(te)}`}</Label>
          <Label position={[-3.45 + i * 3.4, -2.95, 0]} size={0.1} color={INK}>{`${w.filter((x) => Math.abs(x) > 1e-9).length} non-zero weights`}</Label>
        </group>
      ))}
    </group>
  );
}
export const CompareMovie = () => <Movie3D duration={3} once camera={[0, 0, 10.4]} caption={() => `Least squares: validation ${f2(OLS_S.val)}, test ${f2(OLS_S.test)}; the three penalties side by side`}><CompareScene /></Movie3D>;

