/**
 * Movies that belong to the boosting lesson only (the main story and its first movies live in BoostStory.tsx).
 * Every number comes from boostExtraData.ts / boostStoryData.ts (seeded, exact).
 *  AdaWeightsMovie (sample weights and alpha), ResidMovie (residual bars shrinking), GridMovie (learning rate x trees),
 *  SubMovie (row subsampling), OverfitMovie (train vs validation over rounds), BiasVarMovie (bagging vs boosting),
 *  LossMovie (squared / absolute / Huber / log loss with outliers).
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Frame, Pills, type Box } from './ml1Plot';
import { APTS, LTRAIN } from './boostStoryData';
import {
  ADA_W, ALPHA_CURVE, BV, BV_TRUTH, CLEAN_FIT, DIRTY, GRID, GRID_CELL_BEST, GRID_MAX, GRID_MIN, GRID_TREES, LOG_MAX, LOG_ROWS, LOSS_FITS, OUTLIERS,
  OVER, OVER_R, RES, RES_MAX, RES_ROUNDS, SUB, SUB_R, type RegLoss,
} from './boostExtraData';

const INK = '#0f172a', ORG = '#ea580c', BLU = '#2563eb', RED = '#dc2626', GRN = '#16a34a', VIO = '#7c3aed', SLATE = '#64748b';
const Readout = ({ lines, p = [-4.9, 2.05, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Rect = ({ x0, y0, x1, y1, c, o = 1, z = 0.01 }: { x0: number; y0: number; x1: number; y1: number; c: string; o?: number; z?: number }) => (
  <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, z]}><planeGeometry args={[Math.max(0.001, Math.abs(x1 - x0)), Math.max(0.001, Math.abs(y1 - y0))]} /><meshBasicMaterial color={c} transparent opacity={o} toneMapped={false} /></mesh>
);
const Dot = ({ p, c = BLU, r = 0.07 }: { p: Vec3; c?: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={c} /></mesh>;
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);

/* ================= 1. AdaBoost: how the weights change and where alpha comes from ================= */
const WB: Box = { x0: -4.9, y0: -1.0, w: 5.1, h: 2.2, xr: [0, 16], yr: [0, 0.32] };
const AB: Box = { x0: 1.5, y0: -1.0, w: 3.5, h: 2.2, xr: [0, 1], yr: [-1.6, 1.6] };
function AdaWeightsScene({ m }: { m: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.6)), r = ADA_W[m - 1];
  const bw = WB.w / 16;
  return (
    <group>
      <Frame b={WB} title="weight of each of the 16 points" />
      {APTS.map((p, k) => {
        const wrong = r.wrong.includes(k), x = WB.x0 + (k + 0.5) * bw, h0 = (r.before[k] / WB.yr[1]) * WB.h, h1 = (r.after[k] / WB.yr[1]) * WB.h, h = lerp(h0, h1, g);
        return (
          <group key={p.id}>
            <Rect x0={x - bw * 0.36} y0={WB.y0} x1={x + bw * 0.36} y1={WB.y0 + h0} c="#cbd5e1" z={0.01} />
            <Rect x0={x - bw * 0.2} y0={WB.y0} x1={x + bw * 0.2} y1={WB.y0 + h} c={wrong ? RED : GRN} z={0.03} />
            <Label position={[x, WB.y0 - 0.2 - (k % 2) * 0.19, 0.05]} size={0.09} color={wrong ? RED : SLATE}>{String(p.id)}</Label>
          </group>
        );
      })}
      <Line points={[[WB.x0, WB.y0 + (1 / 16 / WB.yr[1]) * WB.h, 0.05], [WB.x0 + WB.w, WB.y0 + (1 / 16 / WB.yr[1]) * WB.h, 0.05]]} color={INK} lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[WB.x0 + 0.08, WB.y0 + (1 / 16 / WB.yr[1]) * WB.h + 0.14, 0.05]} size={0.09} color={INK} anchorX="left">dashed: start, 1/16 each</Label>
      <Label position={[WB.x0 + WB.w / 2, WB.y0 - 0.62, 0]} size={0.1} color={SLATE}>grey = weight before, colour = after, red = mistakes</Label>
      <Frame b={AB} title="vote strength α against error ε">
        <Label position={[AB.x0 + AB.w / 2, AB.y0 - 0.25, 0]} size={0.1} color={SLATE}>weighted error ε of the stump</Label>
      </Frame>
      <Line points={[at(AB, 0, 0, 0.03), at(AB, 1, 0, 0.03)]} color="#94a3b8" lineWidth={1} />
      <Line points={ALPHA_CURVE.map((q) => at(AB, q.e, q.a, 0.04))} color={VIO} lineWidth={2.2} />
      {ADA_W.map((q) => <Dot key={q.m} p={at(AB, q.eps, q.alpha, 0.06)} c={q.m === m ? RED : '#fca5a5'} r={q.m === m ? 0.1 : 0.06} />)}
      <Label position={[at(AB, 0.03, -0.25)[0], at(AB, 0.03, -0.25)[1], 0.05]} size={0.09} color={SLATE} anchorX="left">α = 0 at ε = 0.5</Label>
      <Readout lines={[
        [`round ${m}: ε = ${f3(r.eps)}, α = ½ ln((1 − ε)/ε) = ${f3(r.alpha)}`, INK],
        [`wrong ×${f2(r.up)}, right ×${f2(r.down)}, then rescale to sum 1`, VIO],
      ]} />
      <Label position={[-4.9, -2.0, 0]} size={0.115} color={RED} anchorX="left">{`the ${r.wrong.length} mistakes held ${f3(r.wrongW)} of the weight; after the update ${f3(r.wrongNext)}`}</Label>
      <Label position={[-4.9, -2.3, 0]} size={0.115} color={INK} anchorX="left">{`heaviest point next round: ${f3(r.maxAfter)} (it started at ${f3(1 / 16)})`}</Label>
    </group>
  );
}
export function AdaWeightsMovie() {
  const [m, setM] = useState(1);
  return (
    <Movie3D key={m} duration={2} once onEnd={nextOnEnd(m, startFirst<typeof m>(ADA_W.map((r) => r.m), 1), setM)} camera={[0, 0, 10.6]} caption={() => `AdaBoost round ${m}: mistakes get heavier`}
      controls={<Pills label="Round" opts={ADA_W.map((r) => r.m)} value={m} set={setM} name={(v) => `round ${v}`} />}>
      <AdaWeightsScene m={m} />
    </Movie3D>
  );
}

/* ================= 2. gradient boosting: the residual bars shrink round by round ================= */
const RB: Box = { x0: -4.9, y0: -1.0, w: 5.8, h: 2.2, xr: [0, 16], yr: [-1, 1] };
const CB: Box = { x0: 1.9, y0: -1.0, w: 3.2, h: 2.2, xr: [0, 20], yr: [0, RES[0].sumAbs * 1.05] };
function ResidScene({ m }: { m: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.5)), cur = RES.find((q) => q.m === m)!, bw = RB.w / 16, mid = RB.y0 + RB.h / 2;
  return (
    <group>
      <Frame b={RB} title="residual of each training house (actual − predicted)" />
      <Line points={[[RB.x0, mid, 0.03], [RB.x0 + RB.w, mid, 0.03]]} color="#94a3b8" lineWidth={1} />
      {RES[0].rs.map((q0, k) => {
        const q = cur.rs[k], x = RB.x0 + (k + 0.5) * bw, hh = (v: number) => (v / RES_MAX) * 0.95, h = lerp(hh(q0.r), hh(q.r), g);
        return (
          <group key={q.id}>
            <Rect x0={x - bw * 0.4} y0={Math.min(mid, mid + hh(q0.r))} x1={x + bw * 0.4} y1={Math.max(mid, mid + hh(q0.r))} c="#e2e8f0" z={0.01} />
            <Rect x0={x - bw * 0.22} y0={Math.min(mid, mid + h)} x1={x + bw * 0.22} y1={Math.max(mid, mid + h)} c={q.r >= 0 ? ORG : BLU} z={0.03} />
            {k % 2 === 0 && <Label position={[x, -1.2, 0.05]} size={0.09} color={SLATE}>{String(q.size)}</Label>}
          </group>
        );
      })}
      <Label position={[RB.x0 + RB.w / 2, -1.5, 0]} size={0.1} color={SLATE}>house size (m²); grey = round 0, orange above / blue below = now</Label>
      <Frame b={CB} title="total |residual| against rounds">
        <Label position={[CB.x0 + CB.w / 2, CB.y0 - 0.25, 0]} size={0.1} color={SLATE}>boosting rounds</Label>
      </Frame>
      <Line points={RES.map((q) => at(CB, q.m, q.sumAbs, 0.04))} color="#94a3b8" lineWidth={2} />
      {RES.map((q) => <Dot key={q.m} p={at(CB, q.m, q.sumAbs, 0.06)} c={q.m === m ? RED : '#94a3b8'} r={q.m === m ? 0.1 : 0.06} />)}
      <Readout lines={[
        [`after ${m} round${m === 1 ? '' : 's'}: sum of |residuals| ${f1(cur.sumAbs)}, train MSE ${f1(cur.mse)}`, INK],
        [`largest miss: ${f1(cur.biggest)} (round 0: ${f1(RES_MAX)})`, VIO],
      ]} />
      <Label position={[-4.9, -1.95, 0]} size={0.115} color={INK} anchorX="left">each round fits a stump to these bars and adds 0.3 of it (η = 0.3)</Label>
    </group>
  );
}
export function ResidMovie() {
  const [m, setM] = useState<number>(1);
  const rounds: readonly number[] = RES_ROUNDS;
  return (
    <Movie3D key={m} duration={2} once onEnd={nextOnEnd(m, startFirst<typeof m>(rounds, 1), setM)} camera={[0, 0, 10.6]} caption={() => (m === 0 ? 'Round 0: every house misses the mean' : `After ${m} round${m === 1 ? '' : 's'}: the bars shrink`)}
      controls={<Pills label="Round" opts={rounds} value={m} set={setM} name={(v) => `round ${v}`} />}>
      <ResidScene m={m} />
    </Movie3D>
  );
}

/* ================= 3. learning rate x number of trees ================= */
const CW = 0.74, CH = 0.4, GX = -3.3, GY = 0.9;
const heat = (v: number) => { const u = Math.min(1, Math.max(0, (Math.log(v) - Math.log(GRID_MIN)) / (Math.log(GRID_MAX) - Math.log(GRID_MIN)))); const s = ease(u); return `rgb(${Math.round(lerp(22, 220, s))},${Math.round(lerp(163, 38, s))},${Math.round(lerp(74, 38, s))})`; };
function GridScene({ metric }: { metric: 'val' | 'train' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4));
  return (
    <group>
      <Label position={[GX + 1.9, GY + 0.85, 0]} size={0.12} color="#334155">{metric === 'val' ? 'validation error (MSE)' : 'training error (MSE)'}</Label>
      <Label position={[GX + 1.9, GY + 0.5, 0]} size={0.1} color={SLATE}>number of trees →</Label>
      {GRID_TREES.map((n, c) => <Label key={n} position={[GX + c * CW + CW / 2, GY + 0.15, 0.05]} size={0.1} color={INK}>{String(n)}</Label>)}
      <Label position={[GX - 0.2, GY + 0.15, 0.05]} size={0.1} color={SLATE} anchorX="right">η ↓</Label>
      <Label position={[GX + 6 * CW + 0.15, GY + 0.15, 0.05]} size={0.1} color={VIO} anchorX="left">early stop (up to 200 trees)</Label>
      {GRID.map((row, r) => {
        const y = GY - (r + 0.5) * CH - 0.1;
        return (
          <group key={row.lr}>
            <Label position={[GX - 0.2, y, 0.05]} size={0.115} color={INK} anchorX="right">{`η = ${row.lr}`}</Label>
            {row.cells.map((cell, c) => {
              const v = metric === 'val' ? cell.val : cell.train, x = GX + c * CW + CW / 2;
              return (
                <group key={cell.n}>
                  <Rect x0={x - CW / 2 + 0.03} y0={y - CH / 2 + 0.03} x1={x + CW / 2 - 0.03} y1={y + CH / 2 - 0.03} c={heat(v)} o={0.85 * g} z={0.02} />
                  <Label position={[x, y, 0.05]} size={0.1} color="#ffffff">{v >= 100 ? String(Math.round(v)) : f1(v)}</Label>
                </group>
              );
            })}
            <Label position={[GX + 6 * CW + 0.15, y + 0.06, 0.05]} size={0.105} color={VIO} anchorX="left">{`round ${row.best}: ${f1(row.bestVal)}`}</Label>
          </group>
        );
      })}
      {(() => { const { r, c } = GRID_CELL_BEST, x = GX + c * CW + CW / 2, y = GY - (r + 0.5) * CH - 0.1; return <Line points={[[x - CW / 2, y - CH / 2, 0.08], [x + CW / 2, y - CH / 2, 0.08], [x + CW / 2, y + CH / 2, 0.08], [x - CW / 2, y + CH / 2, 0.08], [x - CW / 2, y - CH / 2, 0.08]]} color={INK} lineWidth={2.6} />; })()}
      <Label position={[-4.9, -2.3, 0]} size={0.115} color={INK} anchorX="left">black outline = best cell; green low, red high. Along a row: more trees help, then stop.</Label>
      <Label position={[-4.9, -2.0, 0]} size={0.115} color={INK} anchorX="left">Down a column: a small η has barely started, so it needs more trees.</Label>
    </group>
  );
}
export function GridMovie() {
  const [metric, setMetric] = useState<'val' | 'train'>('val');
  return (
    <Movie3D key={metric} duration={1.8} once onEnd={nextOnEnd(metric, startFirst<typeof metric>(['val', 'train'], 'val'), setMetric)} camera={[0, 0, 10.6]} caption={() => 'Learning rate × trees: small η needs more trees'}
      controls={<Pills label="Error shown" opts={['val', 'train'] as const} value={metric} set={setMetric} name={(v) => (v === 'val' ? 'validation' : 'training')} />}>
      <GridScene metric={metric} />
    </Movie3D>
  );
}

/* ================= 4. row subsampling (stochastic gradient boosting) ================= */
const SB: Box = { x0: 1.2, y0: -1.0, w: 3.9, h: 2.2, xr: [0, SUB_R], yr: [0, 130] };
function SubScene({ fi }: { fi: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.6)), s = SUB[fi], cw = 0.27, ch = 0.3, x0 = -4.8, y0 = 0.9;
  const rounds = 6;
  return (
    <group>
      <Label position={[x0 + 8 * cw, y0 + 0.68, 0]} size={0.115} color="#334155">which houses each round looks at</Label>
      <Label position={[x0 + 8 * cw, y0 + 0.42, 0]} size={0.09} color={SLATE}>one column per training house</Label>
      {Array.from({ length: rounds }, (_, m) => (
        <group key={m}>
          <Label position={[x0 - 0.12, y0 - m * ch, 0.05]} size={0.09} color={SLATE} anchorX="right">{`rd ${m + 1}`}</Label>
          {LTRAIN.map((h, i) => {
            const on = s.show.used[m].includes(i);
            return <Rect key={h.id} x0={x0 + i * cw + 0.02} y0={y0 - m * ch - ch / 2 + 0.02} x1={x0 + (i + 1) * cw - 0.02} y1={y0 - m * ch + ch / 2 - 0.02} c={on ? VIO : '#e2e8f0'} o={on ? 0.85 : 1} z={0.02} />;
          })}
        </group>
      ))}
      <Frame b={SB} title="validation error, averaged over seeds">
        <Label position={[SB.x0 + SB.w / 2, SB.y0 - 0.25, 0]} size={0.1} color={SLATE}>boosting rounds</Label>
      </Frame>
      {SUB.map((q, i) => <Line key={q.frac} points={q.va.map((v, m) => at(SB, m * Math.min(1, g * 1.2 + 0.001), v, 0.04))} color={i === fi ? ORG : '#cbd5e1'} lineWidth={i === fi ? 2.6 : 1.5} />)}
      <Line points={s.tr.map((v, m) => at(SB, m * Math.min(1, g * 1.2 + 0.001), v, 0.04))} color={BLU} lineWidth={1.8} />
      <Label position={[at(SB, 18, 95)[0], at(SB, 18, 95)[1], 0.06]} size={0.09} color={ORG} anchorX="left">validation (others grey)</Label>
      <Label position={[at(SB, 18, 20)[0], at(SB, 18, 20)[1], 0.06]} size={0.09} color={BLU} anchorX="left">training</Label>
      <Readout lines={[
        [`each round's stump is fitted on ${Math.round(s.frac * 16)} of 16 houses`, INK],
      ]} />
      <Readout p={[-4.9, -1.05, 0]} lines={[
        [s.seeds > 1 ? `average of ${s.seeds} random seeds` : 'one run, nothing random', SLATE],
        [`validation at round 60: ${f1(s.va[SUB_R])} (best ${f1(s.va[s.best])}, round ${s.best})`, ORG],
        [`training at round 60: ${f1(s.tr[SUB_R])}`, BLU],
        [`test at round 60: ${f1(s.te[SUB_R])}`, GRN],
      ]} />
    </group>
  );
}
export function SubMovie() {
  const [fi, setFi] = useState(0);
  return (
    <Movie3D key={fi} duration={2} once onEnd={nextOnEnd(fi, startFirst<typeof fi>(SUB.map((q) => q.frac), 0), setFi)} camera={[0, 0, 10.6]} caption={() => `Each round sees ${Math.round(SUB[fi].frac * 100)}% of the houses`}
      controls={<Pills label="Rows per round" opts={SUB.map((q) => q.frac)} value={SUB[fi].frac} set={(v) => setFi(SUB.findIndex((q) => q.frac === v))} name={(v) => `${Math.round(v * 100)}% of rows`} />}>
      <SubScene fi={fi} />
    </Movie3D>
  );
}

/* ================= 5. overfitting: train vs validation over rounds ================= */
const OB: Box = { x0: -4.6, y0: -1.2, w: 5.6, h: 2.5, xr: [0, OVER_R], yr: [0, 140] };
function OverScene({ di }: { di: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 2.4)), o = OVER[di], up = Math.floor(g * OVER_R);
  const sl = (a: number[]) => a.slice(0, up + 1).map((v, m) => at(OB, m, v, 0.04));
  return (
    <group>
      <Frame b={OB} title="error against rounds">
        <Label position={[OB.x0 + OB.w / 2, OB.y0 - 0.5, 0]} size={0.1} color={SLATE}>boosting rounds (curves start higher than the frame)</Label>
      </Frame>
      {[0, 25, 50, 75, 100].map((v) => <Label key={v} position={[at(OB, v, 0)[0], OB.y0 - 0.12, 0.05]} size={0.085} color={SLATE}>{String(v)}</Label>)}
      {up > 1 && <Line points={sl(o.train)} color={BLU} lineWidth={2.4} />}
      {up > 1 && <Line points={sl(o.val)} color={ORG} lineWidth={2.4} />}
      {g > 0.98 && <Line points={[at(OB, o.best, 0, 0.05), at(OB, o.best, OB.yr[1], 0.05)]} color={GRN} lineWidth={1.6} dashed dashSize={0.08} gapSize={0.06} />}
      {g > 0.98 && <Dot p={at(OB, o.best, o.minVal, 0.08)} c={GRN} r={0.1} />}
      <Label position={[at(OB, 35, 14)[0], at(OB, 35, 14)[1], 0.06]} size={0.105} color={BLU} anchorX="left">training</Label>
      <Label position={[at(OB, 35, 80)[0], at(OB, 35, 80)[1], 0.06]} size={0.105} color={ORG} anchorX="left">validation</Label>
      <Readout p={[1.5, 1.4, 0]} lines={[
        [`depth-${o.depth} trees, η = ${o.lr}`, INK],
        [`round 10: train ${f1(o.tr10)}, val ${f1(o.va10)}`, SLATE],
        [`round ${OVER_R}: train ${f1(o.lastTrain)}, val ${f1(o.lastVal)}`, SLATE],
        [`lowest validation: ${f1(o.minVal)}`, GRN],
        [`at round ${o.best}`, GRN],
        [o.lastVal > o.minVal + 0.05 ? `round ${OVER_R} is ${f1(o.lastVal - o.minVal)} worse` : 'still creeping down at 100', o.lastVal > o.minVal + 0.05 ? RED : SLATE],
      ]} />
      <Label position={[1.5, -0.65, 0]} size={0.105} color={SLATE} anchorX="left">{o.depth === 1 ? 'weak stumps: each round adds a little,' : 'strong trees: each round adds a lot,'}</Label>
      <Label position={[1.5, -0.9, 0]} size={0.105} color={SLATE} anchorX="left">{o.depth === 1 ? 'training still falling at 100' : 'training hits 0, validation turns up'}</Label>
    </group>
  );
}
export function OverfitMovie() {
  const [di, setDi] = useState<number>(0);
  return (
    <Movie3D key={di} duration={3} once onEnd={nextOnEnd(di, startFirst<typeof di>([0, 1], 0), setDi)} camera={[0, 0, 10.6]} caption={() => (di === 0 ? 'Stumps: slow to fit, slow to overfit' : 'Depth-3 trees memorise within a few rounds')}
      controls={<Pills label="Tree depth" opts={[0, 1] as number[]} value={di} set={setDi} name={(v) => (v === 0 ? 'stumps (depth 1)' : 'depth-3 trees')} />}>
      <OverScene di={di} />
    </Movie3D>
  );
}

/* ================= 6. bias and variance: one tree vs bagging vs boosting ================= */
const FB: Box = { x0: 0.9, y0: -1.2, w: 4.1, h: 2.4, xr: [40, 200], yr: [0, 140] };
const SHORT: Record<string, [string, string]> = { stump: ['stump', ''], tree: ['deep tree', ''], bag: ['bag ×15', ''], b3: ['boost 3', ''], b60: ['boost 60', ''] };
function BiasVarScene({ mi }: { mi: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.4)), mxv = BV.max, H = 2.0;
  const row = BV.rows[mi];
  return (
    <group>
      <Label position={[-2.6, 1.45, 0]} size={0.115} color="#334155">error = bias² + variance (+ noise 64)</Label>
      <Line points={[[-4.8, -1.1, 0.03], [-0.5, -1.1, 0.03]]} color="#94a3b8" lineWidth={1} />
      {BV.rows.map((r, i) => {
        const x = -4.4 + i * 1.1, hb = (r.bias2 / mxv) * H * g, hv = (r.variance / mxv) * H * g, sel = i === mi;
        return (
          <group key={r.id}>
            <Rect x0={x - 0.25} y0={-1.1} x1={x + 0.25} y1={-1.1 + hb} c={VIO} o={sel ? 1 : 0.55} z={0.03} />
            <Rect x0={x - 0.25} y0={-1.1 + hb} x1={x + 0.25} y1={-1.1 + hb + hv} c={ORG} o={sel ? 1 : 0.55} z={0.03} />
            <Label position={[x, -1.1 + hb + hv + 0.15, 0.05]} size={0.1} color={INK}>{`${Math.round(r.bias2 + r.variance)}`}</Label>
            <Label position={[x, -1.42, 0.05]} size={0.095} color={INK}>{SHORT[r.id][0]}</Label>
            {SHORT[r.id][1] && <Label position={[x, -1.64, 0.05]} size={0.09} color={SLATE}>{SHORT[r.id][1]}</Label>}
          </group>
        );
      })}
      <Label position={[-4.8, -1.9, 0]} size={0.105} color={VIO} anchorX="left">violet: bias² (the average fit is off)</Label>
      <Label position={[-4.8, -2.2, 0]} size={0.105} color={ORG} anchorX="left">orange: variance (the fits differ)</Label>
      <Frame b={FB} title={`${row.name}, ${row.sub}: 12 of ${150} refits`}>
        <Label position={[FB.x0 + FB.w / 2, FB.y0 - 0.25, 0]} size={0.1} color={SLATE}>house size (m²)</Label>
      </Frame>
      {row.sample.map((p, k) => <Line key={k} points={BV.xs.map((x, j) => at(FB, x, p[j], 0.03))} color="#fdba74" lineWidth={1.1} />)}
      <Line points={BV.xs.map((x, j) => at(FB, x, row.meanAt[j], 0.05))} color={ORG} lineWidth={2.8} />
      <Line points={Array.from({ length: 41 }, (_, k) => { const x = 45 + k * 3.75; return at(FB, x, BV_TRUTH(x), 0.06); })} color={INK} lineWidth={2} dashed dashSize={0.08} gapSize={0.05} />
      <Label position={[FB.x0 + 0.1, FB.y0 + FB.h - 0.15, 0.06]} size={0.09} color={INK} anchorX="left">dashed truth, thick average, thin single fits</Label>
      <Readout lines={[[`${row.name} (${row.sub}): bias² ${f1(row.bias2)}, variance ${f1(row.variance)}`, INK]]} />
    </group>
  );
}
export function BiasVarMovie() {
  const [mi, setMi] = useState(1);
  return (
    <Movie3D key={mi} duration={1.8} once onEnd={nextOnEnd(mi, startFirst<typeof mi>(BV.rows.map((_, i) => i), 1), setMi)} camera={[0, 0, 10.6]} caption={() => 'Bagging cuts variance, boosting cuts bias'}
      controls={<Pills label="Model" opts={BV.rows.map((_, i) => i)} value={mi} set={setMi} name={(i) => `${BV.rows[i].name} ${BV.rows[i].sub}`} />}>
      <BiasVarScene mi={mi} />
    </Movie3D>
  );
}

/* ================= 7. which loss, with outliers ================= */
const PB: Box = { x0: -4.9, y0: -1.2, w: 4.4, h: 2.4, xr: [40, 200], yr: [0, 160] };
const LB: Box = { x0: 1.4, y0: -1.2, w: 3.6, h: 2.4, xr: [-90, 90], yr: [0, 1] };
const SIZES = Array.from({ length: 161 }, (_, i) => 40 + (i / 160) * 160);
const penalty = (kind: RegLoss, r: number) => (kind === 'squared' ? 0.5 * r * r : kind === 'absolute' ? Math.abs(r) : Math.abs(r) <= 8 ? 0.5 * r * r : 8 * (Math.abs(r) - 4));
const LOSS_PILLS = ['squared', 'absolute', 'huber', 'log'] as const;
type LossPill = (typeof LOSS_PILLS)[number];
function LossScene({ kind }: { kind: LossPill }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.5));
  if (kind === 'log') {
    const lb: Box = { x0: -4.5, y0: -1.2, w: 5.0, h: 2.3, xr: [0, 6], yr: [0, LOG_MAX * 1.08] };
    const bw = 0.34, step = lb.w / 6;
    return (
      <group>
        <Frame b={lb} title="loss when the true label is 1" />
        {LOG_ROWS.map((r, i) => {
          const x = lb.x0 + step * (i + 0.5), hb = (r.brier / (LOG_MAX * 1.08)) * lb.h * g, hl = (r.log / (LOG_MAX * 1.08)) * lb.h * g;
          return (
            <group key={r.p}>
              <Rect x0={x - bw} y0={lb.y0} x1={x - 0.02} y1={lb.y0 + hb} c={BLU} z={0.03} />
              <Rect x0={x + 0.02} y0={lb.y0} x1={x + bw} y1={lb.y0 + hl} c={RED} z={0.03} />
              <Label position={[x - bw / 2, lb.y0 + hb + 0.12, 0.05]} size={0.085} color={BLU}>{f2(r.brier)}</Label>
              <Label position={[x + bw / 2, lb.y0 + hl + 0.12, 0.05]} size={0.085} color={RED}>{f2(r.log)}</Label>
              <Label position={[x, lb.y0 - 0.2, 0.05]} size={0.09} color={INK}>{`p = ${r.p}`}</Label>
            </group>
          );
        })}
        <Label position={[lb.x0 + lb.w / 2, lb.y0 - 0.5, 0]} size={0.1} color={SLATE}>blue: squared error (1 − p)²   red: log loss −ln p</Label>
        <Readout lines={[['a confidently wrong label is the classification outlier', INK]]} />
        <Readout p={[1.0, 1.0, 0]} lines={[
          [`at p = 0.01: squared ${f2(LOG_ROWS[5].brier)}`, BLU],
          [`log loss ${f2(LOG_ROWS[5].log)}`, RED],
          ['log loss grows without limit as p → 0:', SLATE],
          ['one bad label pulls hard, so clean labels matter', SLATE],
          ['squared error on p caps at 1, but its', SLATE],
          ['gradient vanishes near p = 0 and learns slowly', SLATE],
        ]} />
      </group>
    );
  }
  const fit = LOSS_FITS.find((l) => l.kind === kind)!, pen = (r: number) => penalty(kind, r) / penalty(kind, 90);
  return (
    <group>
      <Frame b={PB} title={`boosted fit with two bad prices (${kind === 'huber' ? 'Huber' : kind} loss)`}>
        <Label position={[PB.x0 + PB.w / 2, PB.y0 - 0.25, 0]} size={0.1} color={SLATE}>house size (m²)</Label>
      </Frame>
      <Line points={SIZES.map((s) => at(PB, s, CLEAN_FIT(s), 0.04))} color="#94a3b8" lineWidth={2} dashed dashSize={0.08} gapSize={0.06} />
      <Line points={SIZES.map((s) => at(PB, s, lerp(CLEAN_FIT(s), fit.f(s), g), 0.05))} color={VIO} lineWidth={3} />
      {DIRTY.filter((h) => !OUTLIERS.some((o) => o.id === h.id)).map((h) => <Dot key={h.id} p={at(PB, h.size, h.price, 0.06)} c="#334155" r={0.065} />)}
      {OUTLIERS.map((h) => { const d = DIRTY.find((x) => x.id === h.id)!; return <group key={h.id}><Line points={[at(PB, h.size, h.price, 0.06), at(PB, d.size, d.price, 0.06)]} color="#fca5a5" lineWidth={1.4} dashed dashSize={0.05} gapSize={0.04} /><mesh position={at(PB, d.size, d.price, 0.08)}><octahedronGeometry args={[0.13]} /><meshStandardMaterial color={RED} /></mesh></group>; })}
      <Label position={[PB.x0, -1.85, 0.06]} size={0.1} color={SLATE} anchorX="left">red diamonds: prices typed 70 too high</Label>
      <Frame b={LB} title="penalty for a miss of size r">
        <Label position={[LB.x0 + LB.w / 2, LB.y0 - 0.25, 0]} size={0.1} color={SLATE}>residual r = actual − predicted (₹ lakh)</Label>
      </Frame>
      <Line points={Array.from({ length: 91 }, (_, i) => { const r = -90 + 2 * i; return at(LB, r, pen(r), 0.04); })} color={VIO} lineWidth={2.4} />
      <Dot p={at(LB, 70, pen(70), 0.07)} c={RED} r={0.1} />
      <Label position={[LB.x0, -1.85, 0.08]} size={0.1} color={RED} anchorX="left">{`red dot: a miss of 70 = ${Math.round(100 * pen(70))}% of max`}</Label>
      <Readout lines={[
        [`error on the 14 honest houses: ${f1(fit.cleanErr)}`, INK],
        [`curve dragged up ${f1(fit.pull)} lakh at the bad houses`, RED],
      ]} />
      <Label position={[-4.9, -2.15, 0]} size={0.1} color={SLATE} anchorX="left">{`dashed: clean-data fit. Test error ${f1(fit.testErr)} (squared-loss fit: ${f1(LOSS_FITS[0].testErr)})`}</Label>
    </group>
  );
}
export function LossMovie() {
  const [k, setK] = useState<LossPill>('squared');
  return (
    <Movie3D key={k} duration={1.8} once onEnd={nextOnEnd(k, startFirst<typeof k>(LOSS_PILLS, 'squared'), setK)} camera={[0, 0, 10.6]} caption={() => (k === 'log' ? 'Log loss: a confident miss costs a lot' : `${k === 'huber' ? 'Huber' : k[0].toUpperCase() + k.slice(1)} loss: two bad prices, how far?`)}
      controls={<Pills label="Loss" opts={LOSS_PILLS} value={k} set={setK} name={(v) => (v === 'log' ? 'log loss' : v === 'huber' ? 'Huber' : v)} />}>
      <LossScene kind={k} />
    </Movie3D>
  );
}
