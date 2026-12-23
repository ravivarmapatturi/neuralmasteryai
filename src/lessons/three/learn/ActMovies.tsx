/**
 * Activation-function story movies, part 1: why a nonlinearity, the curve catalogue with slopes, saturation, vanishing gradients,
 * zero-centred outputs, dead units. All numbers come from actStoryData.ts.
 */
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { DataCard } from '../iso';
import { Label } from '../parts';
import { Pills } from './ml1Plot';
import { Axes, COL, Curve, Dot, DotsI, f2, f3, Poly, RD, Seg, bx, by, type Bx } from './ProbKit';
import {
  ACTS, COLLAPSE, COLLAPSE_RELU, DATA, DEAD_SHIFTS, DEAD_UNITS, DEPTH_L, LINE, SAT, SAT_BINS, SAT_RANGE, SAT_SCALES, VANISH_KEYS,
  W_START, W_STAR, ZIG, act, contour, deadAt, row, vanish, zig, type ActKey,
} from './actStoryData';

const CAM: [number, number, number] = [0, 0, 7.9];
/** after a scene ends, move to the next pill after a short pause (only if the viewer has not picked another meanwhile) */
export function advance<T>(opts: readonly T[], k: T, setK: (v: T) => void) {
  return () => { const i = opts.indexOf(k); if (i >= 0 && i < opts.length - 1) setTimeout(() => setK(opts[i + 1]), 1800); };
}
const CX = 4.1;
const FIT: Bx = { x0: -4.6, y0: -1.75, w: 5.6, h: 3.4, xr: [-3, 3], yr: [-2.2, 2.2] };
const FX = [-3, -2, -1, 0, 1, 2, 3], FY = [-2, -1, 0, 1, 2];

/* ================= 1. why a nonlinearity: stacked linear layers collapse ================= */
function CollapseScene({ k }: { k: string }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 2.2));
  const lin = k !== 'relu', c = lin ? COLLAPSE.find((q) => q.depth === +k)! : null;
  const rf = lin ? null : COLLAPSE_RELU();
  const f = lin ? (x: number) => c!.w * x + c!.b : rf!.f;
  const to = lerp(-3, 3, a);
  return (
    <group>
      <Axes b={FIT} title="25 points on a wavy curve" xl="input x" yl="output y" xt={FX} yt={FY} />
      {DATA.map((p, i) => <Dot key={i} p={[bx(FIT, p.x), by(FIT, p.y)]} color={COL.slate} r={0.06} />)}
      <Curve b={FIT} f={f} to={to} color={lin ? COL.red : COL.grn} width={3.2} n={160} />
      {lin ? (
        <DataCard position={[CX, 0.95, 0]} tone="rose" title={`${c!.depth} linear layer${c!.depth > 1 ? 's' : ''}`}
          rows={[`weights ${c!.ws.map((w) => f2(w)).join(' × ')}`, `slope = product = ${f3(c!.w)}`, `intercept = ${f3(c!.b)}`, `one line: y = ${f3(c!.w)}x + ${f3(c!.b)}`]} />
      ) : (
        <DataCard position={[CX, 0.95, 0]} tone="green" title="2 hidden layers of 8, ReLU between"
          rows={['a bend after every layer', 'the line can now follow the wave', `trained with Adam, 1000 steps`]} />
      )}
      <DataCard position={[CX, -1.3, 0]} tone="slate" title="how well it fits" rows={[`mean squared error = ${f3(lin ? LINE.mse : rf!.mse)}`, lin ? 'the same for every depth' : `${(LINE.mse / rf!.mse).toFixed(0)}× lower than any line`]} />
    </group>
  );
}
export function CollapseMovie() {
  const [k, setK] = useState<'1' | '2' | '4' | '8' | 'relu'>('1');
  return (
    <Movie3D key={k} duration={2.8} once onEnd={advance(['1', '2', '4', '8', 'relu'] as const, k, setK)} camera={CAM} caption={() => (k === 'relu' ? 'A bend between layers follows the curve' : 'Stacked linear layers: still one line')}
      controls={<Pills label="Network" opts={['1', '2', '4', '8', 'relu']} value={k} set={setK} name={(v) => (v === 'relu' ? '2 layers + ReLU' : `${v} linear layer${v === '1' ? '' : 's'}`)} />}>
      <CollapseScene k={k} />
    </Movie3D>
  );
}

/* ================= 2. the curve catalogue with slopes ================= */
const TOP: Bx = { x0: -4.6, y0: 0.05, w: 5.6, h: 1.6, xr: [-4, 4], yr: [-1.5, 4] };
const BOT: Bx = { x0: -4.6, y0: -1.8, w: 5.6, h: 1.5, xr: [-4, 4], yr: [-0.2, 1.3] };
const ZT = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
function CatalogScene({ k }: { k: ActKey }) {
  const t = useSceneTime(), z = lerp(-4, 4, seg(t, 0.3, 4.6)), A = act(k);
  return (
    <group>
      <Axes b={TOP} title={`output  ${A.name}(z)  =  ${A.formula}`} xt={[]} yt={[-1, 0, 1, 2, 3, 4]} ts={0.09} />
      <Axes b={BOT} title="slope  (what the backward pass multiplies by)" xl="input z" xt={ZT} yt={[0, 0.5, 1]} />
      {ACTS.filter((o) => o.key !== k).map((o) => (
        <group key={o.key}><Curve b={TOP} f={o.f} color={o.color} width={1} n={160} z={0.05} /><Curve b={BOT} f={o.d} color={o.color} width={1} n={160} z={0.05} /></group>
      ))}
      <Curve b={TOP} f={A.f} color={A.color} width={3.4} n={200} />
      <Curve b={BOT} f={A.d} color={A.color} width={3.4} n={200} />
      <Seg a={[bx(TOP, z), by(BOT, -0.2)]} b={[bx(TOP, z), by(TOP, 4)]} color="#94a3b8" dashed width={1.2} />
      <Dot p={[bx(TOP, z), by(TOP, Math.min(4, A.f(z)))]} color={A.color} r={0.1} z={0.12} />
      <Dot p={[bx(BOT, z), by(BOT, A.d(z))]} color={A.color} r={0.1} z={0.12} />
      <DataCard position={[CX, 0.95, 0]} tone="teal" title={`probe at z = ${z.toFixed(1)}`} rows={[`output = ${f3(A.f(z))}`, `slope  = ${f3(A.d(z))}`, `backward gradient × ${f2(A.d(z))}`]} />
      <DataCard position={[CX, -1.2, 0]} tone="slate" title={A.name} rows={[`peak slope ${f2(row(k).peak)}`, `slope at z=−3 / 0 / 3:`, row(k).dAt.map(f2).join(' / '), `mean output ${f2(row(k).meanOut)}`]} />
    </group>
  );
}
export function CatalogMovie({ initial = 'relu' }: { initial?: ActKey }) {
  const [k, setK] = useState<ActKey>(initial);
  return (
    <Movie3D key={k} duration={5} once onEnd={advance(ACTS.map((a) => a.key), k, setK)} camera={CAM} caption={() => 'Top: forward value. Bottom: slope. A probe reads both'}
      controls={<Pills label="Activation" opts={ACTS.map((a) => a.key)} value={k} set={setK} name={(v) => act(v).name} />}>
      <CatalogScene k={k} />
    </Movie3D>
  );
}

/* ================= 3. saturation: big pre-activations kill the slope ================= */
const SB: Bx = { x0: -4.6, y0: -1.75, w: 5.6, h: 3.4, xr: [-SAT_RANGE, SAT_RANGE], yr: [0, 0.3] };
function SatScene({ s }: { s: number }) {
  const t = useSceneTime(), a = ease(seg(t, 0.2, 1.6)), S = SAT.find((q) => q.s === s)!, edge = row('sigmoid').sat!, bw = (2 * SAT_RANGE) / SAT_BINS;
  const sl = act('sigmoid').d;
  return (
    <group>
      <Axes b={SB} title="how many units sit where (pre-activation z)" xl="pre-activation z = w·x + b" xt={[-8, -4, 0, 4, 8]} yt={[0, 0.1, 0.2, 0.3]} yl="share of units" />
      <RD b={SB} x0={-SAT_RANGE} x1={-edge} y0={0} y1={0.3} color={COL.red} opacity={0.14} z={0.02} />
      <RD b={SB} x0={edge} x1={SAT_RANGE} y0={0} y1={0.3} color={COL.red} opacity={0.14} z={0.02} />
      {S.hist.map((h, i) => <RD key={i} b={SB} x0={-SAT_RANGE + i * bw + 0.04} x1={-SAT_RANGE + (i + 1) * bw - 0.04} y0={0} y1={Math.min(0.3, h * a)} color={COL.blu} opacity={0.75} />)}
      <Curve b={SB} f={sl} color={COL.ink} width={2.2} n={200} />
      <Label position={[bx(SB, 3.3), by(SB, 0.17), 0.1]} size={0.1} color={COL.ink} anchorX="left">sigmoid slope</Label>
      <Label position={[bx(SB, -6.4), by(SB, 0.225), 0.1]} size={0.1} color={COL.red}>slope under 5% of peak</Label>
      <Label position={[bx(SB, 6.4), by(SB, 0.225), 0.1]} size={0.1} color={COL.red}>slope under 5% of peak</Label>
      <DataCard position={[CX, 0.95, 0]} tone="rose" title={`weights scaled ×${s}`} rows={[`saturated sigmoid units: ${(S.sat.sigmoid * 100).toFixed(1)}%`, `saturated tanh units: ${(S.sat.tanh * 100).toFixed(1)}%`, `ReLU zero-slope (z ≤ 0): ${(S.dead * 100).toFixed(1)}%`]} />
      <DataCard position={[CX, -1.2, 0]} tone="slate" title="average slope of the layer" rows={[`sigmoid  ${f3(S.meanSlope.sigmoid)}`, `tanh     ${f3(S.meanSlope.tanh)}`, `ReLU     ${f3(S.meanSlope.relu)}`]} />
    </group>
  );
}
export function SatMovie() {
  const [s, setS] = useState(1);
  return (
    <Movie3D key={s} duration={2.2} once onEnd={advance(SAT_SCALES, s, setS)} camera={CAM} caption={() => 'Bigger weights push z into the flat ends of the sigmoid'}
      controls={<Pills label="Weight scale" opts={SAT_SCALES} value={s} set={setS} name={(v) => `weights ×${v}`} />}>
      <SatScene s={s} />
    </Movie3D>
  );
}

/* ================= 4. vanishing gradients through 10 layers ================= */
const VB: Bx = { x0: -4.6, y0: -1.75, w: 5.6, h: 3.4, xr: [0.4, DEPTH_L + 0.6], yr: [-8, 1] };
function VanishScene({ k }: { k: ActKey }) {
  const t = useSceneTime(), v = vanish(k), A = act(k);
  const nrm = v.g.map((g) => Math.log10(Math.max(g, 1e-8)));
  return (
    <group>
      <Axes b={VB} title="size of the gradient that reaches each layer" xl="layer  (10 = next to the loss, 1 = next to the input)" xt={Array.from({ length: DEPTH_L }, (_, i) => i + 1)} yt={[[-8, '1e-8'], [-6, '1e-6'], [-4, '1e-4'], [-2, '1e-2'], [0, '1']]} />
      {v.g.map((g, i) => {
        const layer = i + 1, a = ease(seg(t, 0.3 + (DEPTH_L - layer) * 0.22, 0.8 + (DEPTH_L - layer) * 0.22));
        const top = lerp(-8, nrm[i], a);
        return (
          <group key={i}>
            <RD b={VB} x0={layer - 0.34} x1={layer + 0.34} y0={-8} y1={top} color={A.color} opacity={0.85} />
            {a > 0.95 && <Label position={[bx(VB, layer), by(VB, Math.min(0.55, nrm[i] + 0.55)), 0.1]} size={0.085} color={COL.ink}>{g >= 0.1 ? g.toFixed(2) : g.toExponential(0)}</Label>}
          </group>
        );
      })}
      <Seg a={[bx(VB, 0.4), by(VB, 0)]} b={[bx(VB, DEPTH_L + 0.6), by(VB, 0)]} color={COL.slate} dashed width={1.2} />
      <Label position={[bx(VB, 1.1), by(VB, 0.4), 0.1]} size={0.1} color={COL.slate} anchorX="left">gradient at the output = 1</Label>
      <DataCard position={[CX, 0.95, 0]} tone="rose" title={`${A.name}, 10 layers, width 32`} rows={[`layer 10 receives ${v.g[9] >= 0.1 ? f2(v.g[9]) : v.g[9].toExponential(1)}`, `layer 1 receives ${v.g[0] >= 0.1 ? f2(v.g[0]) : v.g[0].toExponential(1)}`, `per-layer factor ≈ ${Math.pow(v.g[0] / v.g[9], 1 / 9).toFixed(2)}`]} />
      <DataCard position={[CX, -1.2, 0]} tone="slate" title="the rule" rows={['δ below = (Wᵀ δ above) ⊙ slope', 'ten slopes multiply: 0.25¹⁰ ≈ 1e-6', 'a slope of 1 multiplies nothing']} />
    </group>
  );
}
export function VanishMovie() {
  const [k, setK] = useState<ActKey>('sigmoid');
  return (
    <Movie3D key={k} duration={3.4} once onEnd={advance(VANISH_KEYS, k, setK)} camera={CAM} caption={() => 'Back-propagating one unit of gradient through ten layers'}
      controls={<Pills label="Activation" opts={VANISH_KEYS} value={k} set={setK} name={(v) => act(v).name} />}>
      <VanishScene k={k} />
    </Movie3D>
  );
}

/* ================= 5. zero-centred outputs: the zig-zag ================= */
const ZB: Bx = { x0: -4.6, y0: -1.75, w: 5.6, h: 3.4, xr: [-1.6, 2.2], yr: [-1.7, 1.6] };
const inBox = (p: [number, number]) => p[0] >= ZB.xr[0] && p[0] <= ZB.xr[1] && p[1] >= ZB.yr[0] && p[1] <= ZB.yr[1];
function runs(pts: [number, number][]) { const out: [number, number][][] = []; let cur: [number, number][] = []; pts.forEach((p) => { if (inBox(p)) cur.push(p); else { if (cur.length > 1) out.push(cur); cur = []; } }); if (cur.length > 1) out.push(cur); return out; }
function ZigScene({ k }: { k: 'sigmoid' | 'tanh' }) {
  const t = useSceneTime(), Z = zig(k), A = act(k), n = Math.max(1, Math.round(Z.steps * ease(seg(t, 0.4, 3.4))));
  const shown = Z.path.slice(0, n + 1);
  return (
    <group>
      <Axes b={ZB} title="the two weights of one neuron: loss contours" xl="weight 1" yl="weight 2" xt={[-1, 0, 1, 2]} yt={[-1, 0, 1]} />
      {[0.01, 0.05, 0.15, 0.4].map((lv) => runs(contour(Z.C, lv)).map((r, i) => <Poly key={`${lv}-${i}`} b={ZB} xy={r} color="#94a3b8" width={1.2} />))}
      <Poly b={ZB} xy={shown.filter(inBox)} color={A.color} width={2.4} />
      {shown.filter(inBox).map((p, i) => <Dot key={i} p={[bx(ZB, p[0]), by(ZB, p[1])]} color={A.color} r={0.045} z={0.1} />)}
      <Dot p={[bx(ZB, W_START[0]), by(ZB, W_START[1])]} color={COL.ink} r={0.1} z={0.12} />
      <Dot p={[bx(ZB, W_STAR[0]), by(ZB, W_STAR[1])]} color={COL.grn} r={0.12} z={0.12} />
      <Label position={[bx(ZB, W_START[0]) + 0.12, by(ZB, W_START[1]) + 0.14, 0.1]} size={0.1} color={COL.ink} anchorX="left">start</Label>
      <Label position={[bx(ZB, W_STAR[0]) + 0.14, by(ZB, W_STAR[1]) - 0.02, 0.1]} size={0.1} color={COL.grn} anchorX="left">best weights</Label>
      <DataCard position={[CX, 0.95, 0]} tone={k === 'sigmoid' ? 'blue' : 'violet'} title={`inputs from ${A.name} units`} rows={[`mean input to the neuron: ${f2(Z.means[0])}`, k === 'sigmoid' ? 'always positive → both weights' : 'centred on 0 → weights move', k === 'sigmoid' ? 'get pushed the same way' : 'independently', `steps to get there: ${Z.steps}`]} />
      <DataCard position={[CX, -1.2, 0]} tone="slate" title="why" rows={['∂L/∂wᵢ = δ · hᵢ', 'all hᵢ > 0 → every wᵢ gets the', 'sign of δ: only ↗ or ↙ moves', `steps so far: ${n}`]} />
    </group>
  );
}
export function ZigMovie() {
  const [k, setK] = useState<'sigmoid' | 'tanh'>('sigmoid');
  return (
    <Movie3D key={k} duration={3.8} once onEnd={advance(['sigmoid', 'tanh'] as const, k, setK)} camera={CAM} caption={() => 'Gradient descent on one neuron fed by sigmoid or tanh units'}
      controls={<Pills label="Previous layer uses" opts={ZIG.map((z) => z.key)} value={k} set={setK} name={(v) => act(v).name} />}>
      <ZigScene k={k} />
    </Movie3D>
  );
}

/* ================= 6. dead units after an oversized update ================= */
const GRID_COLS = 20;
function DeadScene({ shift, v }: { shift: number; v: 'relu' | 'leaky' | 'elu' }) {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.8)), D = deadAt(shift), A = act(v);
  const x0 = -4.5, y0 = 1.25, dx = 0.31, dy = 0.3;
  const colour = (i: number) => {
    const al = D.alive[i];
    if (shift === 0 || a < 0.5) return '#16a34a';
    if (al > 0.005) return al > 0.3 ? '#16a34a' : '#86efac';
    return v === 'relu' ? '#94a3b8' : '#f59e0b';
  };
  return (
    <group>
      <Label position={[-1.6, 1.72, 0.1]} size={0.13} color="#334155">{`200 units, 2000 inputs  (green fires, grey never)`}</Label>
      <DotsI n={DEAD_UNITS} r={0.115} pos={(i) => [x0 + (i % GRID_COLS) * dx, y0 - Math.floor(i / GRID_COLS) * dy, colour(i)]} />
      <Label position={[-1.6, -1.95, 0.1]} size={0.12} color={COL.slate}>{shift === 0 ? 'before the big update: half of the inputs fire each unit' : `after every bias moved by ${shift}`}</Label>
      <DataCard position={[CX, 0.95, 0]} tone={D.dead[v] > 0.5 ? 'rose' : 'green'} title={`${A.name}, bias shift ${shift}`} rows={[`dead units: ${(D.dead[v] * 100).toFixed(1)}%`, `gradient still flowing: ${(D.flow[v] * 100).toFixed(1)}%`, v === 'relu' ? 'slope exactly 0 for z < 0' : v === 'leaky' ? 'slope 0.01 for z < 0' : 'slope e^z for z < 0']} />
      <DataCard position={[CX, -1.2, 0]} tone="slate" title="a dead unit" rows={['gets zero gradient', 'so its weights never change', 'so it stays dead']} />
    </group>
  );
}
export function DeadMovie() {
  const [shift, setS] = useState(-4);
  const [v, setV] = useState<'relu' | 'leaky' | 'elu'>('relu');
  return (
    <Movie3D key={`${shift}${v}`} duration={2.4} once onEnd={advance(DEAD_SHIFTS, shift, setS)} camera={CAM} caption={() => 'Big update: count units that never fire'}
      controls={<><Pills label="Bias shift" opts={DEAD_SHIFTS} value={shift} set={setS} name={(s) => `shift ${s}`} /><Pills label="Activation" opts={['relu', 'leaky', 'elu'] as const} value={v} set={setV} name={(x) => act(x).name} /></>}>
      <DeadScene shift={shift} v={v} />
    </Movie3D>
  );
}
