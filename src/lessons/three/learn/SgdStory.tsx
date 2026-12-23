/**
 * SGD as ONE continuous story (sgdStoryData.ts). Every number on screen is computed there.
 *  Story phases: 0 houses → 1 houses become points, full-batch gradient descent → 2 one house at a time.
 * Extra movies: weight paths on the loss contour (several pill sets), learning-rate pills, schedules + noise ball,
 * classifier losses, regressor losses, penalties, streaming (partial_fit) and the cost to get close to the best fit.
 */
import { Edges, Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, Bar3, FrameClear as Frame, Pills, type Box } from './ml1Plot';
import { GTEST, GTRAIN, GVAL } from './logregStoryData';
import {
  BATCH, CHUNKS, CLS, CLS_EPOCHS, COST, CONT_R, CONT_Z, DRIFT_AT, FEATURES, GD_EPOCHS, LHOUSES, LR_EPOCHS, LR_RUNS, LR_VALUES, MB, MB_EPOCHS,
  MIN, MIN_RAW, MOM, MOM_EPOCHS, NEW_SIZE, OUTLIER, PATHS, PATH_EPOCHS, PEN, PEN_ALPHA, REG, REG_REF, SCALE_RUNS, SCHED, SCHED_EPOCHS, SGD1, SGD_FINAL, SHUF, SHUF_EPOCHS,
  STREAM, WIN_R, WIN_Z, predZ, type Pt, type Run,
} from './sgdStoryData';
import type { LHouse } from './linregData';

const TONE = { train: '#93c5fd', val: '#fcd34d', test: '#86efac' } as const;
const EDGE = { train: '#1d4ed8', val: '#b45309', test: '#15803d' } as const;
const INK = '#0f172a', RED = '#dc2626', PURPLE = '#7c3aed';
const B: Box = { x0: 0.3, y0: -1.9, w: 5.0, h: 3.7, xr: [40, 190], yr: [30, 120] };
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const gridP = (i: number): Vec3 => [-4.2 + (i % 8) * 1.2, 1.15 - Math.floor(i / 8) * 1.25, 0];
const partIdx = (h: LHouse) => LHOUSES.filter((x) => x.part === h.part).indexOf(h);
const splitP = (h: LHouse): Vec3 => { const k = partIdx(h); return h.part === 'train' ? [-4.5 + (k % 4) * 1.0, 1.25 - Math.floor(k / 4) * 1.0, 0] : [h.part === 'val' ? 0.6 : 2.6, 1.25 - k * 1.0, 0]; };
const asideP = (h: LHouse): Vec3 => [h.part === 'val' ? -4.6 : -3.6, 1.55 - partIdx(h) * 0.5, 0];
const plotP = (h: LHouse): Vec3 => at(B, h.size, h.price, 0.05) as Vec3;
const Readout = ({ lines, p = [-4.7, -0.5, 0], size = 0.12 }: { lines: [string, string][]; p?: Vec3; size?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * (size * 2.4), 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const line = (r: { w: number; b: number }, box: Box = B): [Vec3, Vec3] => [at(box, 40, predZ(40, r.w, r.b), 0.04) as Vec3, at(box, 190, predZ(190, r.w, r.b), 0.04) as Vec3];
const f1 = (v: number) => v.toFixed(1);

function House({ p, h, scale = 1, dot = 0, label = true, dim = false }: { p: Vec3; h: LHouse; scale?: number; dot?: number; label?: boolean; dim?: boolean }) {
  const s = (0.32 + (h.size / 176) * 0.28) * scale * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.9, 0.6, 0.5]} /><meshStandardMaterial color={TONE[h.part]} transparent opacity={dim ? 0.35 : 1} /><Edges color={EDGE[h.part]} /></mesh>
          <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.7, 0.45, 4]} /><meshStandardMaterial color="#e2e8f0" transparent opacity={dim ? 0.35 : 1} /></mesh>
        </group>
      )}
      {dot > 0 && <mesh position={[0, 0, 0.02]} scale={dot}><sphereGeometry args={[0.075, 16, 16]} /><meshStandardMaterial color={EDGE[h.part]} /></mesh>}
      {label && dot < 0.5 && <><Label position={[0, -0.14, 0.05]} size={0.085} color={INK}>{`${h.size} m²`}</Label><Label position={[0, -0.32, 0.05]} size={0.085} color={INK}>{`₹${h.price}L`}</Label></>}
    </group>
  );
}

/* ---------- the running story: houses → points → full-batch GD → one house at a time ---------- */
const CAPS = ['24 houses: size and price', 'Full-batch gradient descent: one step per pass', 'SGD: update after every single house'];
const DUR = [2.6, 7.6, 8.0];
function Story({ phase }: { phase: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 2.3));
  const showPlot = phase >= 1;
  const plotIn = phase === 1 ? ease(seg(t, 0.2, 1.0)) : showPlot ? 1 : 0;
  // phase 1: batch GD after the fly-in
  const gdOn = phase === 1 && t > 2.7;
  const ep = phase === 1 ? Math.min(GD_EPOCHS, Math.floor(seg(t, 2.8, 7.0) * (GD_EPOCHS + 0.99))) : 0;
  const bg = BATCH.path[BATCH.epochEnd[ep]];
  // phase 2: SGD, first pass step by step, then the state after 20 passes
  const k = phase === 2 ? Math.min(16, Math.floor(seg(t, 0.5, 5.3) * 16.99)) : 0;
  const after = phase === 2 && t > 5.6;
  const cur: Pt = phase === 2 ? (after ? SGD1.path[SGD1.epochEnd[20]] : SGD1.path[k]) : bg;
  const prev = k > 0 ? SGD1.path[k - 1] : null;
  const picked = k > 0 && !after ? LHOUSES.filter((h) => h.part === 'train')[SGD1.used[k - 1][0]] : null;
  const lineOn = (phase === 1 && gdOn) || phase === 2;
  const held = phase === 2 ? seg(t, 6.0, 7.2) : 0;
  return (
    <group>
      {showPlot && (
        <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.9, 0]}>
          <Frame b={B} title="training houses: size → price" xl="size (m²)" yl="price (₹ lakh)">
            {[50, 100, 150].map((v) => <Label key={`x${v}`} position={[at(B, v, 30)[0], B.y0 - 0.28, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
            {[40, 80, 120].map((v) => <Label key={`y${v}`} position={[B.x0 - 0.1, at(B, 40, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{String(v)}</Label>)}
          </Frame>
        </group>
      )}
      {LHOUSES.map((h, i) => {
        let p: Vec3 = gridP(i), dot = 0, dim = false, label = true;
        if (phase >= 1) {
          if (h.part === 'train') { const v = phase === 1 ? u : 1; p = mix(splitP(h), plotP(h), v); if (phase === 1) p = mix(gridP(i), plotP(h), u); dot = v; label = v < 0.5; }
          else {
            p = phase === 1 ? mix(gridP(i), asideP(h), u) : asideP(h); dim = !(held > 0); label = false;
            if (held > 0) { p = mix(asideP(h), plotP(h), ease(held)); dot = ease(held); }
          }
        }
        return <House key={h.id} p={p} h={h} dot={dot} dim={dim} label={label} scale={phase >= 1 && h.part !== 'train' ? 0.8 : 1} />;
      })}
      {phase >= 1 && <Label position={[-4.1, 1.95, 0]} size={0.12} color="#64748b">held out (not trained on)</Label>}
      {phase === 0 && u > 0.6 && <Label position={[-0.4, -2.2, 0]} size={0.14} color={INK}>16 to train on, 4 to choose with, 4 to test at the end</Label>}
      {lineOn && <Line points={line(cur)} color={RED} lineWidth={3} />}
      {picked && prev && (() => {
        const yhat = predZ(picked.size, prev.w, prev.b), e = yhat - picked.price;
        return (
          <group>
            <mesh position={plotP(picked)}><sphereGeometry args={[0.17, 16, 16]} /><meshStandardMaterial color="#f59e0b" transparent opacity={0.8} /></mesh>
            <Arrow from={at(B, picked.size, yhat, 0.08) as Vec3} to={at(B, picked.size, picked.price + (e > 0 ? 1.5 : -1.5), 0.08) as Vec3} color="#f59e0b" width={2.4} head={0.08} />
          </group>
        );
      })()}
      {phase === 1 && gdOn && (
        <>
          <Readout lines={[[`pass ${ep} / ${GD_EPOCHS}: ${ep} updates so far`, INK], [`w = ${f1(bg.w)}   b = ${f1(bg.b)}`, RED], [`training MSE = ${f1(BATCH.epochLoss[ep])}`, INK], [`best possible = ${f1(MIN.loss)}`, '#16a34a']]} />
          <Line points={BATCH.epochLoss.slice(0, ep + 1).map((l, i) => [-4.7 + (i / GD_EPOCHS) * 2.6, -1.9 + Math.min(1, Math.log10(l) / Math.log10(BATCH.epochLoss[0])) * 0.8, 0] as Vec3)} color={PURPLE} lineWidth={2} />
          <Label position={[-4.7, -2.15, 0]} size={0.1} color={PURPLE} anchorX="left">MSE per pass (log scale)</Label>
        </>
      )}
      {phase === 2 && !after && k > 0 && picked && prev && (
        <Readout lines={[[`update ${k} of 16: house ${picked.size} m², ₹${picked.price}L`, INK], [`predicted ₹${f1(predZ(picked.size, prev.w, prev.b))}L → error ${f1(predZ(picked.size, prev.w, prev.b) - picked.price)}`, '#b45309'], [`w = ${f1(cur.w)}   b = ${f1(cur.b)}`, RED], ['only this house moved the line', '#64748b']]} />
      )}
      {phase === 2 && !after && k === 0 && <Readout lines={[['start: w = 0, b = 0', INK], ['pick a house, step, repeat', '#64748b']]} />}
      {phase === 2 && after && (
        <Readout lines={[['after 20 passes (320 updates)', INK], [`w = ${f1(cur.w)}   b = ${f1(cur.b)}`, RED], [`training MSE = ${f1(SGD1.epochLoss[20])}`, INK], ...(held > 0.6 ? [[`unseen: validation RMSE ${f1(SGD_FINAL.val)}, test ${f1(SGD_FINAL.test)} lakh`, INK], [`new ${NEW_SIZE} m² house → ₹${f1(SGD_FINAL.pred)} lakh`, PURPLE]] as [string, string][] : [])]} />
      )}
    </group>
  );
}
export function SgdStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- weight paths on the loss contour ---------- */
export type Segs = [number, number, number, number][][];
export function Contours({ box, cont }: { box: Box; cont: Segs }) {
  const lines = useMemo(() => cont.map((segs) => segs.flatMap((s) => [at(box, s[0], s[1], 0.01), at(box, s[2], s[3], 0.01)])), [box, cont]);
  return <group>{lines.map((pts, i) => (pts.length >= 2 ? <Line key={i} points={pts} segments color="#94a3b8" lineWidth={1} /> : null))}</group>;
}
type PathCfg = { box: Box; cont: Segs; minPt: Pt; xl: string; yl: string; xt: number[]; yt: number[]; fx: (v: number) => string; epochs: number; dur: number };
function PathScene({ runs, cfg, info }: { runs: Run[]; cfg: PathCfg; info: string[] }) {
  const t = useSceneTime(), E = cfg.epochs;
  const ep = Math.min(E, Math.floor(seg(t, 0.3, cfg.dur - 0.7) * (E + 0.99)));
  const b = cfg.box;
  return (
    <group>
      <Frame b={b} title="loss contours on the (w, b) plane" xl={cfg.xl} yl={cfg.yl}>
        {cfg.xt.map((v) => <Label key={`x${v}`} position={[at(b, v, b.yr[0])[0], b.y0 - 0.28, 0]} size={0.1} color="#64748b">{cfg.fx(v)}</Label>)}
        {cfg.yt.map((v) => <Label key={`y${v}`} position={[b.x0 - 0.1, at(b, b.xr[0], v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{String(v)}</Label>)}
      </Frame>
      <Contours box={b} cont={cfg.cont} />
      <mesh position={at(b, cfg.minPt.w, cfg.minPt.b, 0.05)}><octahedronGeometry args={[0.12]} /><meshStandardMaterial color="#16a34a" /></mesh>
      {runs.map((r) => {
        const last = r.epochEnd[Math.min(ep, r.epochs)], stride = Math.max(1, Math.ceil(last / 500));
        const cl = (q: Vec3): Vec3 => [Math.min(b.x0 + b.w, Math.max(b.x0, q[0])), Math.min(b.y0 + b.h, Math.max(b.y0, q[1])), q[2]];
        const pts = r.path.slice(0, last + 1).filter((_, i) => i % stride === 0 || i === last).map((p) => cl(at(b, p.w, p.b, 0.06) as Vec3));
        return (
          <group key={r.name}>
            {pts.length > 1 && <Line points={pts} color={r.color} lineWidth={runs.length > 1 ? 1.8 : 2.2} />}
            <mesh position={cl(at(b, r.path[last].w, r.path[last].b, 0.08) as Vec3)}><sphereGeometry args={[0.08, 12, 12]} /><meshStandardMaterial color={r.color} /></mesh>
          </group>
        );
      })}
      <Readout p={[-4.8, 1.55, 0]} size={0.115} lines={[[`pass ${ep} / ${E}`, INK], ...runs.map((r): [string, string] => [`${r.name}: loss ${f1(r.epochLoss[Math.min(ep, r.epochs)])}`, r.color]), ...info.map((s): [string, string] => [s, '#475569'])]} />
    </group>
  );
}
type PathKind = 'paths' | 'shuffle' | 'batch' | 'momentum' | 'scale';
const CFG_Z: PathCfg = { box: { x0: 0.3, y0: -1.9, w: 5.0, h: 3.7, xr: WIN_Z.xr, yr: WIN_Z.yr }, cont: CONT_Z, minPt: MIN, xl: 'w: price per standard deviation of size', yl: 'b: base price', xt: [0, 10, 20], yt: [0, 30, 60], fx: String, epochs: PATH_EPOCHS, dur: 6 };
const CFG_R: PathCfg = { box: { x0: 0.3, y0: -1.9, w: 5.0, h: 3.7, xr: WIN_R.xr, yr: WIN_R.yr }, cont: CONT_R, minPt: { w: MIN_RAW.w, b: MIN_RAW.b }, xl: 'w: price per m² (raw size)', yl: 'b: base price', xt: [0, 0.4, 0.8], yt: [0, 30, 60], fx: (v) => v.toFixed(1), epochs: SCALE_RUNS[0].epochs, dur: 6 };
const PATH_SETS: Record<PathKind, { aria: string; cfg: PathCfg; opts: { label: string; runs: Run[]; info: string[]; cap: string }[] }> = {
  paths: {
    aria: 'Method', cfg: CFG_Z,
    opts: [
      { label: 'full batch', runs: [PATHS[0]], info: ['smooth, 1 update per pass', `15 updates in total`], cap: 'Full batch: a smooth path, one step per pass' },
      { label: 'SGD (1 house)', runs: [PATHS[1]], info: ['zig-zag, 16 updates per pass', '240 updates in total'], cap: 'SGD: fast but zig-zag' },
      { label: 'mini-batch (4)', runs: [PATHS[2]], info: ['in between: 4 updates per pass', '60 updates in total'], cap: 'Mini-batch: smoother, still quick' },
      { label: 'all three', runs: PATHS, info: ['green diamond = best (w, b)'], cap: 'Same start, same houses, three paths' },
    ],
  },
  shuffle: {
    aria: 'Order', cfg: { ...CFG_Z, epochs: SHUF_EPOCHS },
    opts: SHUF.map((s) => ({ label: s.run.name, runs: [s.run], info: [`swing of loss within last pass: ${f1(s.swing)}`, `loss after ${SHUF_EPOCHS} passes: ${f1(s.loss)}`], cap: s.run.name === 'shuffled every pass' ? 'Shuffled: no house order is favoured' : 'Cheap houses first, dear houses last: the line swings' })),
  },
  batch: {
    aria: 'Batch size', cfg: { ...CFG_Z, epochs: MB_EPOCHS },
    opts: MB.map((m) => ({ label: `batch ${m.bs}`, runs: [m.run], info: [`${m.perEpoch} updates per pass, ${m.updates} in total`, `wobble around best: ${f1(m.radius)}`], cap: `Batch ${m.bs}: ${m.perEpoch} update${m.perEpoch > 1 ? 's' : ''} per pass over the 16 houses` })),
  },
  momentum: {
    aria: 'Momentum', cfg: { ...CFG_Z, epochs: MOM_EPOCHS },
    opts: [
      ...MOM.map((m) => ({ label: m.name, runs: [m.run], info: [`loss after 5 passes: ${f1(m.loss5)}`, `after 10 passes: ${f1(m.loss10)}`], cap: m.name === 'plain' ? 'Plain steps: slow to get going' : 'Momentum: earlier steps keep pushing' })),
      { label: 'both', runs: MOM.map((m) => m.run), info: ['same houses, same step size'], cap: 'Same start, same step size, with and without momentum' },
    ],
  },
  scale: {
    aria: 'Features', cfg: CFG_R,
    opts: SCALE_RUNS.map((r, i) => ({
      label: r.name, runs: [r], cfg: i === 0 ? CFG_Z : CFG_R,
      info: [`loss after 60 passes: ${f1(r.epochLoss[r.epochs])}`], cap: i === 0 ? 'Standardised: round bowl, straight to the best point' : 'Raw sizes: a long thin valley, the path crawls',
    })) as { label: string; runs: Run[]; info: string[]; cap: string }[],
  },
};
export function PathMovie({ kind }: { kind: PathKind }) {
  const [k, setK] = useState(kind === 'paths' ? 3 : kind === 'momentum' ? 2 : 0);
  const set = PATH_SETS[kind], o = set.opts[k] as (typeof set.opts)[number] & { cfg?: PathCfg };
  const cfg = o.cfg ?? set.cfg, runs = o.runs;
  const cfg2: PathCfg = { ...cfg, epochs: Math.min(cfg.epochs, Math.max(...runs.map((r) => r.epochs))) };
  return (
    <Movie3D key={`${kind}${k}`} duration={cfg.dur} once onEnd={nextOnEnd(k, startFirst<number>(set.opts.map((_, i) => i), kind === 'paths' ? 3 : kind === 'momentum' ? 2 : 0), setK)} camera={[0, 0, 10.6]} caption={() => o.cap}
      controls={<Pills label={set.aria} opts={set.opts.map((_, i) => i)} value={k} set={setK} name={(i) => set.opts[i].label} />}>
      <PathScene runs={runs} cfg={cfg2} info={o.info} />
    </Movie3D>
  );
}

/* ---------- line chart helper ---------- */
function Series({ box, ys, color, upto = 1, f = (v: number) => v, w = 2.4 }: { box: Box; ys: number[]; color: string; upto?: number; f?: (v: number) => number; w?: number }) {
  const n = Math.max(2, Math.floor(ys.length * upto));
  const pts = ys.slice(0, n).map((v, i) => at(box, (i / (ys.length - 1)) * box.xr[1], f(v), 0.05));
  return pts.length > 1 ? <Line points={pts} color={color} lineWidth={w} /> : null;
}

/* ---------- learning rate pills ---------- */
const LB: Box = { x0: 0.3, y0: -1.9, w: 5.0, h: 3.7, xr: [0, LR_EPOCHS], yr: [1.5, 6] };
const lg = (v: number) => Math.log10(Math.max(1, v));
function LrScene({ k }: { k: number }) {
  const t = useSceneTime(), grow = seg(t, 0.3, 3.4), r = LR_RUNS[k];
  const boom = r.epochLoss.findIndex((l) => l > 1e6);
  return (
    <group>
      <Frame b={LB} title="training loss after each pass (log scale)" xl="pass" yl="loss">
        {[0, 10, 20, 30].map((v) => <Label key={v} position={[at(LB, v, 1.5)[0], LB.y0 - 0.28, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
        {[2, 3, 4, 5].map((v) => <Label key={v} position={[LB.x0 - 0.1, at(LB, 0, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{`10^${v}`}</Label>)}
      </Frame>
      <Line points={[at(LB, 0, lg(MIN.loss), 0.03), at(LB, LR_EPOCHS, lg(MIN.loss), 0.03)]} color="#16a34a" lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      {LR_RUNS.map((q, i) => i !== k && <Series key={i} box={LB} ys={q.epochLoss} color="#cbd5e1" f={lg} w={1.4} />)}
      <Series box={LB} ys={r.epochLoss} color={r.color} upto={grow} f={lg} />
      <Readout lines={[[`step size α = ${LR_VALUES[k]}`, r.color], [`loss at start: ${f1(r.epochLoss[0])}`, INK], [`after 10 passes: ${boom >= 0 && boom <= 10 ? 'overflow' : f1(r.epochLoss[10])}`, INK], [boom >= 0 ? `blew up at pass ${boom}` : `after ${LR_EPOCHS} passes: ${f1(r.epochLoss[LR_EPOCHS])}`, boom >= 0 ? RED : INK], [`green dashes: best = ${f1(MIN.loss)}`, '#16a34a']]} />
    </group>
  );
}
export function LrMovie() {
  const [k, setK] = useState(1);
  const caps = ['Too small: safe, but far too slow', 'A good step size: down fast, then flat', 'Too large: every step overshoots, loss explodes'];
  return (
    <Movie3D key={k} duration={4.2} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1, 2], 1), setK)} camera={[0, 0, 10.6]} caption={() => caps[k]}
      controls={<Pills label="Learning rate" opts={[0, 1, 2] as number[]} value={k} set={setK} name={(i) => `${['too small', 'good', 'too large'][i]} (${LR_VALUES[i]})`} />}>
      <LrScene k={k} />
    </Movie3D>
  );
}

/* ---------- schedules + noise ball ---------- */
const SB: Box = { x0: -4.9, y0: -1.7, w: 2.7, h: 3.0, xr: [0, SCHED_EPOCHS], yr: [0, 0.11] };
function SchedScene({ k }: { k: number }) {
  const t = useSceneTime(), s = SCHED[k], show = seg(t, 0.3, 2.2), ptsShow = seg(t, 2.2, 4.2);
  const half = Math.max(0.35, 1.6 * Math.max(...s.lastPts.map((p) => Math.hypot(p.w - MIN.w, p.b - MIN.b))));
  const ZB: Box = { x0: 0.0, y0: -1.7, w: 4.4, h: 3.0, xr: [MIN.w - half * 1.2, MIN.w + half * 1.2], yr: [MIN.b - half, MIN.b + half] };
  const lrs = Array.from({ length: SCHED_EPOCHS }, (_, e) => s.lr(e * 16, e));
  const rings = [0.25, 0.5, 0.75, 1].map((q) => Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return at(ZB, MIN.w + Math.cos(a) * half * q * 1.2, MIN.b + Math.sin(a) * half * q * 1.2, 0.02); }));
  return (
    <group>
      <Frame b={SB} title="step size α" xl="pass"><Series box={SB} ys={lrs} color={s.color} upto={show} /></Frame>
      <Label position={[SB.x0 + 0.1, SB.y0 + SB.h - 0.1, 0]} size={0.1} color="#64748b" anchorX="left">0.1</Label>
      <Frame b={ZB} title={`last pass of the 16 updates, zoomed on the best point (±${half.toFixed(1)})`}>
        {rings.map((r, i) => <Line key={i} points={r} color="#cbd5e1" lineWidth={1} />)}
      </Frame>
      <mesh position={at(ZB, MIN.w, MIN.b, 0.05)}><octahedronGeometry args={[0.1]} /><meshStandardMaterial color="#16a34a" /></mesh>
      {ptsShow > 0 && <Line points={s.lastPts.filter((_, i) => i / s.lastPts.length <= ptsShow).map((p) => at(ZB, p.w, p.b, 0.06))} color={s.color} lineWidth={1.4} />}
      {s.lastPts.map((p, i) => i / s.lastPts.length <= ptsShow && <mesh key={i} position={at(ZB, p.w, p.b, 0.07)}><sphereGeometry args={[0.065, 10, 10]} /><meshStandardMaterial color={s.color} /></mesh>)}
      <Label position={[-0.8, -2.15, 0]} size={0.12} color={INK} anchorX="left">{`${s.name} (${s.note}): wobble ${s.radius.toFixed(2)} · final loss ${s.finalLoss.toFixed(2)} vs best ${MIN.loss.toFixed(2)}`}</Label>
    </group>
  );
}
export function SchedMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={5} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1, 2], 0), setK)} camera={[0, 0, 10.6]} caption={() => (k === 0 ? 'A constant step never settles: it keeps bouncing' : 'A shrinking step settles onto the best point')}
      controls={<Pills label="Schedule" opts={[0, 1, 2] as number[]} value={k} set={setK} name={(i) => SCHED[i].name} />}>
      <SchedScene k={k} />
    </Movie3D>
  );
}

/* ---------- SGDClassifier: four losses on the listings ---------- */
const MBX: Box = { x0: -4.9, y0: -1.4, w: 2.9, h: 2.9, xr: [-3, 3], yr: [0, 4] };
const LPB: Box = { x0: -1.3, y0: -1.4, w: 4.6, h: 2.9, xr: [-10, 22], yr: [45, 185] };
const CC = ['#2563eb', '#7c3aed', '#0891b2', '#ea580c'];
function ClsScene({ k }: { k: number }) {
  const t = useSceneTime(), show = seg(t, 0.3, 1.8), c = CLS[k];
  const bpts = Array.from({ length: 121 }, (_, i) => -10 + (i / 120) * 32).map((g) => [g, c.sizeAt(g)] as [number, number]).filter(([, s]) => Number.isFinite(s) && s >= 45 && s <= 185);
  return (
    <group>
      <Frame b={MBX} title="loss against margin m = y·score" xl="margin m (negative = wrong side)">
        {[-2, 0, 2].map((v) => <Label key={v} position={[at(MBX, v, 0)[0], MBX.y0 - 0.28, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
      </Frame>
      {CLS.map((q, i) => <Line key={q.name} points={Array.from({ length: 61 }, (_, j) => { const m = -3 + (j / 60) * 6; return at(MBX, m, q.f(m) * show, 0.03 + (i === k ? 0.02 : 0)); })} color={i === k ? CC[i] : '#cbd5e1'} lineWidth={i === k ? 3 : 1.4} />)}
      <Frame b={LPB} title="listings: the line each loss reaches" xl="asking price over estimate (%)" yl="size (m²)" />
      {[...GTRAIN, ...GVAL, ...GTEST].map((l) => <mesh key={l.id} position={at(LPB, l.gap, l.size, 0.05)}>{l.part === 'train' ? <sphereGeometry args={[0.075, 12, 12]} /> : <octahedronGeometry args={[0.11]} />}<meshStandardMaterial color={l.y ? '#16a34a' : '#dc2626'} /></mesh>)}
      {bpts.length > 1 && <Line points={bpts.filter((_, i) => i / bpts.length <= show).map(([g, s]) => at(LPB, g, s, 0.06))} color={CC[k]} lineWidth={3} />}
      <Label position={[0, 2.55, 0]} size={0.12} color={INK}>{`${c.label}: ${c.note}`}</Label>
      <Label position={[-0.1, -2.6, 0]} size={0.115} color={INK}>{`loss ${c.losses[0].toFixed(2)} → ${c.losses[CLS_EPOCHS].toFixed(2)} over ${CLS_EPOCHS} passes · right: train ${(c.train * 100).toFixed(0)}% · val ${(c.val * 100).toFixed(0)}% · test ${(c.test * 100).toFixed(0)}%`}</Label>
      <Label position={[-0.1, -2.9, 0]} size={0.1} color="#64748b">green = sold fast, red = not; diamonds = validation/test listings</Label>
    </group>
  );
}
export function ClsMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={3} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1, 2, 3], 0), setK)} camera={[0, 0, 10.6]} caption={() => `SGDClassifier(loss="${CLS[k].name}")`}
      controls={<Pills label="Loss" opts={[0, 1, 2, 3] as number[]} value={k} set={setK} name={(i) => CLS[i].label} />}>
      <ClsScene k={k} />
    </Movie3D>
  );
}

/* ---------- SGDRegressor: three losses with one bad training price ---------- */
function RegScene({ k }: { k: number }) {
  const t = useSceneTime(), show = seg(t, 0.3, 1.6), r = REG[k];
  const train = LHOUSES.filter((h) => h.part === 'train');
  const OB: Box = { ...B, yr: [30, 160] };
  const L = (w: number, b: number): [Vec3, Vec3] => line({ w, b }, OB);
  return (
    <group>
      <Frame b={OB} title="16 training houses + 1 mistyped price" xl="size (m²)" yl="price (₹ lakh)">
        {[50, 100, 150].map((v) => <Label key={`x${v}`} position={[at(OB, v, 30)[0], OB.y0 - 0.28, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
      </Frame>
      {train.map((h) => <mesh key={h.id} position={at(OB, h.size, h.price, 0.05)}><sphereGeometry args={[0.075, 12, 12]} /><meshStandardMaterial color={EDGE.train} /></mesh>)}
      {[...LHOUSES.filter((h) => h.part !== 'train')].map((h) => <mesh key={h.id} position={at(OB, h.size, h.price, 0.05)}><octahedronGeometry args={[0.1]} /><meshStandardMaterial color="#cbd5e1" /></mesh>)}
      <mesh position={at(OB, OUTLIER.size, OUTLIER.price, 0.06)}><octahedronGeometry args={[0.15]} /><meshStandardMaterial color="#f59e0b" /></mesh>
      <Label position={[at(OB, OUTLIER.size, OUTLIER.price)[0] + 0.2, at(OB, OUTLIER.size, OUTLIER.price)[1], 0]} size={0.1} color="#b45309" anchorX="left">{`${OUTLIER.size} m², ₹${OUTLIER.price}L?`}</Label>
      <Line points={L(REG_REF.w, REG_REF.b)} color="#94a3b8" lineWidth={1.6} dashed dashSize={0.08} gapSize={0.06} />
      <Line points={L(lerp(REG_REF.w, r.w, ease(show)), lerp(REG_REF.b, r.b, ease(show)))} color={RED} lineWidth={3} />
      <Readout size={0.115} lines={[[r.label, RED], [`loss shape: ${r.formula}`, INK], [`slope ${r.slope.toFixed(2)} lakh per m²`, INK], [`error on the 8 clean unseen houses: RMSE ${f1(r.clean)}`, INK], [`(grey dashes: fit without the bad price, RMSE ${f1(REG_REF.clean)})`, '#64748b']]} p={[-4.8, 1.0, 0]} />
    </group>
  );
}
export function RegMovie() {
  const [k, setK] = useState(0);
  const caps = ['Squared error: the bad price drags the line up', 'Huber: quadratic near the line, gentle far away', 'ε-insensitive: errors inside the band cost nothing'];
  return (
    <Movie3D key={k} duration={3.4} once onEnd={nextOnEnd(k, startFirst<typeof k>([0, 1, 2], 0), setK)} camera={[0, 0, 10.6]} caption={() => caps[k]}
      controls={<Pills label="Loss" opts={[0, 1, 2] as number[]} value={k} set={setK} name={(i) => REG[i].label} />}>
      <RegScene k={k} />
    </Movie3D>
  );
}

/* ---------- penalties ---------- */
const PCOL = ['#64748b', '#2563eb', '#ea580c', '#7c3aed'];
function PenScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 2.2));
  const MAXW = Math.max(...PEN.flatMap((p) => p.w)) * 1.1;
  return (
    <group>
      <Label position={[0, 2.2, 0]} size={0.13} color={INK}>{`weights after 600 passes, penalty strength α = ${PEN_ALPHA}`}</Label>
      <Label position={[0, 1.85, 0]} size={0.11} color="#475569">{'w ← w − step·(data gradient + α·penalty gradient); L1 then shrinks toward 0'}</Label>
      {PEN.map((p, i) => (
        <group key={p.name} position={[-3.9 + i * 2.6, 0, 0]}>
          {p.w.map((w, j) => <Bar3 key={j} x={-0.45 + j * 0.9} y0={-1.5} h={(w / MAXW) * 3.0 * g} w={0.7} color={j === 0 ? PCOL[i] : `${PCOL[i]}99`} top={f1(w)} bottom={FEATURES[j]} />)}
          <Label position={[0, -2.35, 0]} size={0.12} color={PCOL[i]}>{p.name}</Label>
          <Label position={[0, -2.62, 0]} size={0.1} color="#475569">{`validation RMSE ${f1(p.val)}`}</Label>
        </group>
      ))}
    </group>
  );
}
export const PenMovie = () => <Movie3D duration={3.4} once camera={[0, 0, 10.6]} caption={() => 'Penalties pull the weights toward zero while SGD trains'}><PenScene /></Movie3D>;

/* ---------- streaming with partial_fit ---------- */
const SBX: Box = { x0: -4.9, y0: -1.5, w: 4.6, h: 3.1, xr: [0, CHUNKS], yr: [0, 80] };
const SPB: Box = { x0: 0.0, y0: -1.5, w: 3.5, h: 3.1, xr: [40, 200], yr: [20, 140] };
function StreamScene() {
  const t = useSceneTime(), k = Math.min(CHUNKS - 1, Math.floor(seg(t, 0.4, 8.2) * CHUNKS)), c = STREAM[k], frac = (seg(t, 0.4, 8.2) * CHUNKS) % 1;
  const upd = frac > 0.5;
  const l = (p: Pt, col: string, dash = false) => <Line points={line(p, SPB)} color={col} lineWidth={2.4} dashed={dash} dashSize={0.1} gapSize={0.07} />;
  return (
    <group>
      <Frame b={SBX} title="error on each new chunk, before learning from it" xl="chunk number (10 houses each)" yl="RMSE (₹ lakh)">
        {[0, 20, 40, 60].map((v) => <Label key={v} position={[SBX.x0 - 0.1, at(SBX, 0, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{String(v)}</Label>)}
      </Frame>
      {STREAM.map((s, i) => i <= k && (
        <group key={i} position={[SBX.x0 + (i + 0.5) * (SBX.w / CHUNKS), SBX.y0, 0]}>
          <mesh position={[0, (Math.min(80, s.rmseBefore) / 80) * SBX.h * (i < k ? 1 : Math.min(1, frac * 3)) / 2, 0]}><boxGeometry args={[0.38, Math.max(0.01, (Math.min(80, s.rmseBefore) / 80) * SBX.h * (i < k ? 1 : Math.min(1, frac * 3))), 0.1]} /><meshStandardMaterial color={i >= DRIFT_AT ? '#f59e0b' : '#2563eb'} /></mesh>
          <Label position={[0, -0.22, 0]} size={0.1} color="#475569">{String(i + 1)}</Label>
          {i < k && <Label position={[0, Math.min(1, s.rmseBefore / 80) * SBX.h + 0.15, 0]} size={0.1} color={INK}>{f1(s.rmseBefore)}</Label>}
        </group>
      ))}
      <Label position={[SBX.x0 + (DRIFT_AT + 0.5) * (SBX.w / CHUNKS) - 0.2, SBX.y0 + SBX.h - 0.1, 0]} size={0.1} color="#b45309" anchorX="left">prices jump here</Label>
      <Frame b={SPB} title={`chunk ${k + 1} arrives`} xl="size (m²)" yl="price" />
      {c.pts.map((p, i) => <mesh key={i} position={at(SPB, p.size, p.price, 0.05)}><sphereGeometry args={[0.07, 10, 10]} /><meshStandardMaterial color={k >= DRIFT_AT ? '#f59e0b' : '#2563eb'} /></mesh>)}
      {l(c.before, '#94a3b8', true)}
      {upd && l(c.after, RED)}
      <Label position={[1.75, -2.5, 0]} size={0.11} color={INK}>{upd ? `after learning from it: RMSE ${f1(c.rmseAfter)}` : `predict first: RMSE ${f1(c.rmseBefore)}`}</Label>
    </group>
  );
}
export const StreamMovie = () => <Movie3D duration={9} once camera={[0, 0, 10.6]} caption={() => 'partial_fit: predict on the new chunk, then learn from it'}><StreamScene /></Movie3D>;

/* ---------- cost to get close ---------- */
function CostScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 2.4));
  const max = Math.max(...COST.map((c) => c.examples ?? 0));
  return (
    <group>
      <Label position={[0, 2.7, 0]} size={0.13} color={INK}>examples processed before the loss is within 10% of the best</Label>
      {COST.map((c, i) => (
        <Bar3 key={c.name} x={-3 + i * 3} y0={-1.5} h={((c.examples ?? 0) / max) * 3.2 * g} w={1.2} color={c.color} top={c.examples === null ? 'never' : String(c.examples)} bottom={c.name} sub={c.updates === null ? '' : `${c.updates} updates`} />
      ))}
    </group>
  );
}
export const CostMovie = () => <Movie3D duration={3.4} once camera={[0, 0, 10.6]} caption={() => 'Small batches reach "close enough" after seeing less data'}><CostScene /></Movie3D>;
