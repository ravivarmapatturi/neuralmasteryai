/**
 * Hyperparameter optimisation as ONE continuous story (hpoStoryData.ts): an RBF kernel classifier with two knobs (C, gamma) on a
 * seeded two-moons set. 0 the data and the knobs → 1 three settings, three scores → 2 the validation-score landscape as a 3-D
 * surface → 3 tuning one knob at a time. Stand-alone movies: grid search, random search, why random wins (projection and
 * best-so-far curves), Bayesian optimisation on a 1-D slice, the three strategies compared, successive halving and Hyperband,
 * selection bias and nested cross-validation, search spaces, and the budget table. Every number is read from the data file.
 */
import { Edges, Line } from '@react-three/drei';
import { useMemo, useState, type ReactElement } from 'react';
import { DataTexture, DoubleSide, NearestFilter, RGBAFormat } from 'three';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { Bar3, FrameClear as Frame, Heat, Pills, Poly, mx, my, type Box } from './ml1Plot';
import {
  AT_BUDGET, BO1, BO_BUDGET, BO_CURVE, BO_RUNS, DEFAULT, GRIDS, GRID_CURVE, HB, IMPORTANCE, LEAK, MANUAL, N_CELLS, N_TRAIN, NESTED, NL, PEAK, PROJECTION,
  RAND25, RAND40, RAND9, RAND_CURVE, RAND_RUNS, SETTINGS, SH_CELLS, SH_ONE, SLICE, SPACE, SURF_HI, SURF_LO, TRAIN, VAL, VAL_GRID, cOf, decisionAt, fmtKnob, gOf, type Cell,
} from './hpoStoryData';

const INK = '#0f172a', SLATE = '#64748b', CA = '#2563eb', CB = '#ea580c', GOOD = '#16a34a', BAD = '#dc2626', AMB = '#f59e0b', VIO = '#7c3aed';
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const CAM2: Vec3 = [0, 0, 10.6], CAM3: Vec3 = [0, 4.3, 8.8];

const Readout = ({ lines, p = [1.5, 2.1, 0], size = 0.115, gap = 0.28 }: { lines: [string, string][]; p?: Vec3; size?: number; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Dot = ({ p, color, r = 0.05, s = 1 }: { p: Vec3; color: string; r?: number; s?: number }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 14, 12]} /><meshStandardMaterial color={color} /></mesh>
);

/* ---------- colour map shared by the surface, the maps and the halving dots ---------- */
const STOPS: [number, [number, number, number]][] = [[0, [226, 232, 240]], [0.55, [147, 197, 253]], [1, [29, 78, 216]]];
function cmap(u: number): [number, number, number] {
  const v = Math.min(1, Math.max(0, u));
  for (let i = 1; i < STOPS.length; i++) if (v <= STOPS[i][0]) { const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (v - a) / (b - a); return [0, 1, 2].map((j) => ca[j] + (cb[j] - ca[j]) * k) as [number, number, number]; }
  return STOPS[STOPS.length - 1][1];
}
const unit = (score: number) => (score - SURF_LO) / (SURF_HI - SURF_LO);
const css = (score: number) => { const c = cmap(unit(score)); return `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`; };

/* ---------- the 3-D surface over log C x log gamma ---------- */
const SW = 6.4, SD = 4.4, SHT = 2.4, Y0 = -1.1;
const sx = (ic: number) => (ic / (NL - 1) - 0.5) * SW;
const sz = (ig: number) => (0.5 - ig / (NL - 1)) * SD;
const sy = (score: number, grow = 1) => Y0 + unit(score) * SHT * grow;
const sp = (ic: number, ig: number, score: number, grow = 1, lift = 0.07): Vec3 => [sx(ic), sy(score, grow) + lift, sz(ig)];
const cp = (c: Cell, grow = 1, lift = 0.07) => sp(c.ic, c.ig, c.score, grow, lift);
const TICKS = [0, 4, 8, 12, 16, 20];

function Surface({ grow = 1, lines = true }: { grow?: number; lines?: boolean }) {
  const geo = useMemo(() => {
    const pos = new Float32Array(NL * NL * 3), col = new Float32Array(NL * NL * 3), idx: number[] = [];
    for (let ic = 0; ic < NL; ic++) for (let ig = 0; ig < NL; ig++) {
      const k = (ic * NL + ig) * 3, s = VAL_GRID[ic][ig], c = cmap(unit(s));
      pos[k] = sx(ic); pos[k + 1] = unit(s) * SHT; pos[k + 2] = sz(ig);
      col[k] = c[0] / 255; col[k + 1] = c[1] / 255; col[k + 2] = c[2] / 255;
    }
    for (let ic = 0; ic < NL - 1; ic++) for (let ig = 0; ig < NL - 1; ig++) { const a = ic * NL + ig, b = a + 1, c = a + NL, d = c + 1; idx.push(a, b, c, b, d, c); }
    return { pos, col, idx: new Uint16Array(idx) };
  }, []);
  const g = Math.max(grow, 0.002);
  return (
    <group>
      <mesh position={[0, Y0, 0]} scale={[1, g, 1]}>
        <bufferGeometry onUpdate={(b) => b.computeVertexNormals()}>
          <bufferAttribute attach="attributes-position" args={[geo.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[geo.col, 3]} />
          <bufferAttribute attach="index" args={[geo.idx, 1]} />
        </bufferGeometry>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.85} />
      </mesh>
      {lines && TICKS.map((i) => (
        <group key={i}>
          <Line points={Array.from({ length: NL }, (_, j) => sp(i, j, VAL_GRID[i][j], grow, 0.012))} color="#ffffff" lineWidth={0.8} transparent opacity={0.55} />
          <Line points={Array.from({ length: NL }, (_, j) => sp(j, i, VAL_GRID[j][i], grow, 0.012))} color="#ffffff" lineWidth={0.8} transparent opacity={0.55} />
        </group>
      ))}
      <Line points={[[-SW / 2, Y0, -SD / 2], [SW / 2, Y0, -SD / 2], [SW / 2, Y0, SD / 2], [-SW / 2, Y0, SD / 2], [-SW / 2, Y0, -SD / 2]]} color="#64748b" lineWidth={1.2} />
      {TICKS.map((i) => <Label key={`c${i}`} position={[sx(i), Y0 - 0.02, SD / 2 + 0.28]} size={0.1} color={SLATE}>{fmtKnob(cOf(i))}</Label>)}
      {TICKS.map((i) => <Label key={`g${i}`} position={[-SW / 2 - 0.12, Y0, sz(i)]} size={0.1} color={SLATE} anchorX="right">{fmtKnob(gOf(i))}</Label>)}
      <Label position={[0, Y0 - 0.02, SD / 2 + 0.58]} size={0.12} color="#334155">C (log scale)</Label>
      <Label position={[-SW / 2 - 0.12, Y0 + 0.95, -SD / 2 - 0.05]} size={0.12} color="#334155" anchorX="right">γ (log scale, further back = larger)</Label>
      <Label position={[SW / 2 + 0.18, Y0 + SHT * grow * 0.5, SD / 2]} size={0.1} color={SLATE} anchorX="left">height = validation accuracy</Label>
    </group>
  );
}
const Pin = ({ c, grow = 1, color, r = 0.075, s = 1, lift = 0.09 }: { c: Cell; grow?: number; color: string; r?: number; s?: number; lift?: number }) => <Dot p={cp(c, grow, lift)} color={color} r={r} s={s} />;
const Ring = ({ c, color = AMB, r = 0.17 }: { c: Cell; color?: string; r?: number }) => (
  <mesh position={cp(c, 1, 0.1)} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.026, 10, 28]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} /></mesh>
);
const dropY = (c: Cell, u: number): Vec3 => { const p = cp(c); return [p[0], lerp(p[1] + 2.2, p[1], ease(u)), p[2]]; };

/* ---------- 2-D data panel with the learned boundary ---------- */
function Boundary({ b, ic, ig }: { b: Box; ic: number; ig: number }) {
  const f = useMemo(() => (x: number, y: number) => 1 / (1 + Math.exp(-3 * decisionAt(ic, ig, x, y))), [ic, ig]);
  return <Heat b={b} f={f} res={64} />;
}
const trainDot = (b: Box, i: number, s = 1, dy = 0): ReactElement => {
  const p = TRAIN[i];
  return <Dot key={`t${i}`} p={[mx(b, p.x), my(b, p.y) + dy, 0.06]} color={p.c ? CB : CA} r={0.065} s={s} />;
};
const valDots = (b: Box) => VAL.map((p, i) => (
  <mesh key={`v${i}`} position={[mx(b, p.x), my(b, p.y), 0.05]}><planeGeometry args={[0.075, 0.075]} /><meshBasicMaterial color={p.c ? CB : CA} /><Edges color="#0f172a" /></mesh>
));
const BOX0: Box = { x0: -4.9, y0: -1.7, w: 5.4, h: 3.2, xr: [-1.6, 2.6], yr: [-1.0, 1.5] };
const BOX3 = (k: number): Box => ({ x0: -5.05 + k * 3.45, y0: -0.5, w: 3.2, h: 1.9, xr: [-1.6, 2.6], yr: [-1.0, 1.5] });

/* ---------- the story: data → three settings → landscape → tuning one knob at a time ---------- */
const CAPS = [
  `${N_TRAIN} training points; we pick C and γ before training starts`,
  'Same data, same model, three settings: three very different scores',
  `Every (C, γ) cell trained once: the validation score becomes a landscape`,
  'Tuning by hand: sweep one knob, fix it, sweep the other',
];
const STEP_T = 2.4, T0W = 1.2;
const DUR = [6.2, 7.5, 8.5, T0W + (MANUAL.steps.length - 1) * STEP_T + 1.8];
function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  if (phase === 0) {
    const shown = t > 4.2;
    return (
      <group>
        <Frame b={BOX0} title="the training set (two classes, two features)" xl="feature 1" yl="feature 2">
          {shown && <Boundary b={BOX0} ic={DEFAULT.ic} ig={DEFAULT.ig} />}
          {TRAIN.map((_, i) => { const u = seg(t, 0.2 + i * 0.05, 0.7 + i * 0.05); return u > 0 ? trainDot(BOX0, i, ease(u), (1 - ease(u)) * 1.1) : null; })}
        </Frame>
        <Readout p={[1.15, 1.4, 0]} lines={[
          [`${N_TRAIN} training points, classes blue and orange`, INK],
          ['learned from the data: one weight per point', SLATE],
          ['', INK],
          ['chosen by us, before training:', '#b45309'],
          [`C = 1  how hard to fit every point`, '#b45309'],
          [`γ = 1  how local each point's reach is`, '#b45309'],
          ...(shown ? [['', INK], [`validation score at these settings: ${pct(DEFAULT.score)}`, GOOD] as [string, string]] : []),
        ] as [string, string][]} />
      </group>
    );
  }
  if (phase === 1) {
    return (
      <group>
        {SETTINGS.map((s, k) => {
          const b = BOX3(k), on = seg(t, 0.3 + k * 1.9, 0.9 + k * 1.9);
          if (on <= 0) return null;
          return (
            <group key={s.name}>
              <Frame b={b} title={s.name}>
                <Boundary b={b} ic={s.ic} ig={s.ig} />
                {TRAIN.map((_, i) => trainDot(b, i, 0.7))}
                {t > 4.2 + k * 0.2 && valDots(b)}
              </Frame>
              <Label position={[b.x0 + b.w / 2, b.y0 - 0.32, 0]} size={0.115} color={INK}>{`C = ${fmtKnob(s.C)}, γ = ${fmtKnob(s.gamma)}`}</Label>
              <Label position={[b.x0 + b.w / 2, b.y0 - 0.62, 0]} size={0.115} color={SLATE}>{`train ${pct(s.train)}`}</Label>
              {t > 4.2 + k * 0.2 && <Label position={[b.x0 + b.w / 2, b.y0 - 0.92, 0]} size={0.13} color={s.val === Math.max(...SETTINGS.map((q) => q.val)) ? GOOD : BAD}>{`validation ${pct(s.val)}`}</Label>}
            </group>
          );
        })}
        {t > 5.6 && <Label position={[0, 1.95, 0]} size={0.12} color="#334155">squares are the validation points the score is measured on</Label>}
      </group>
    );
  }
  if (phase === 2) {
    const grow = ease(seg(t, 0.3, 3.4));
    return (
      <group>
        <Surface grow={grow} />
        {t > 3.8 && <Pin c={PEAK} color={CB} r={0.12} s={ease(seg(t, 3.8, 4.4))} lift={0.12} />}
        {t > 4.8 && <Pin c={DEFAULT} color={INK} r={0.1} s={ease(seg(t, 4.8, 5.4))} lift={0.1} />}
        <Readout p={[-4.9, 2.15, 0]} lines={[
          [`${N_CELLS} cells = ${N_CELLS} full training runs`, INK],
          [`worst cell ${pct(Math.min(...VAL_GRID.flat()))} · best cell ${pct(PEAK.score)}`, SLATE],
          ...(t > 4.4 ? [[`orange: best  (C = ${fmtKnob(cOf(PEAK.ic))}, γ = ${fmtKnob(gOf(PEAK.ig))})`, '#c2410c'] as [string, string]] : []),
          ...(t > 5.4 ? [[`black: the default C = 1, γ = 1 → ${pct(DEFAULT.score)}`, INK] as [string, string]] : []),
        ]} />
      </group>
    );
  }
  /* phase 3: manual tuning */
  const steps = MANUAL.steps;
  let pos: Vec3 = [steps[0].ic, steps[0].ig, steps[0].score], active = 0;
  const sweeps: ReactElement[] = [];
  for (let i = 1; i < steps.length; i++) {
    const s0 = T0W + (i - 1) * STEP_T, a = steps[i - 1], bst = steps[i], drawn = seg(t, s0, s0 + 1.1), mv = ease(seg(t, s0 + 1.2, s0 + 2.0));
    if (t >= s0) active = i;
    if (t >= s0 + 1.2) pos = [lerp(a.ic, bst.ic, mv), lerp(a.ig, bst.ig, mv), lerp(a.score, bst.score, mv)];
    if (t >= s0 && t < s0 + 2.2) {
      const n = Math.max(2, Math.floor(NL * drawn) + 1), knob = bst.knob;
      sweeps.push(<Line key={i} points={Array.from({ length: Math.min(NL, n) }, (_, j) => (knob === 'C' ? sp(j, a.ig, VAL_GRID[j][a.ig], 1, 0.05) : sp(a.ic, j, VAL_GRID[a.ic][j], 1, 0.05)))} color={AMB} lineWidth={3.2} />);
    }
  }
  const cur = steps[active], p3: Vec3 = [sx(pos[0]), sy(pos[2]) + 0.1, sz(pos[1])];
  return (
    <group>
      <Surface />
      <Pin c={PEAK} color={CB} r={0.1} lift={0.1} />
      {sweeps}
      <Dot p={p3} color={INK} r={0.11} />
      <Readout p={[-4.9, 2.15, 0]} lines={[
        [active === 0 ? `start: C = 1, γ = 1 → ${pct(cur.score)}` : `sweep ${cur.knob === 'C' ? 'C' : 'γ'} with the other fixed: best ${pct(cur.score)}`, INK],
        [`${cur.tried} training runs so far`, '#b45309'],
        ...(t > DUR[3] - 1.7 ? [[`stops at ${pct(MANUAL.final.score)}; the surface's best is ${pct(PEAK.score)}`, GOOD] as [string, string]] : []),
      ]} />
    </group>
  );
}
export function HpoStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once fit={phase >= 2 ? 7.4 : undefined} camera={phase >= 2 ? CAM3 : CAM2} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- grid search and random search: points drop onto the surface ---------- */
function DropScene({ cells, budgetLabel, extra }: { cells: Cell[]; budgetLabel: string; extra: [string, string][] }) {
  const t = useSceneTime(), n = cells.length, per = Math.min(0.07, 2.6 / n);
  const best = cells.reduce((b, c) => (c.score > b.score ? c : b), cells[0]);
  const done = 0.2 + n * per + 0.8;
  let seen = -1;
  return (
    <group>
      <Surface />
      <Pin c={PEAK} color={CB} r={0.085} lift={0.1} />
      {cells.map((c, i) => {
        const u = seg(t, 0.2 + i * per, 0.2 + i * per + 0.8);
        if (u <= 0) return null;
        if (u >= 1) seen = Math.max(seen, c.score);
        return <Dot key={i} p={dropY(c, u)} color={VIO} r={0.065} />;
      })}
      {t > done && <Ring c={best} />}
      <Readout p={[-4.9, 2.15, 0]} lines={[
        [budgetLabel, INK],
        [seen >= 0 ? `best found so far: ${pct(seen)}` : 'dropping the trials one by one…', '#5b21b6'],
        ...(t > done ? [[`best of ${n}: ${pct(best.score)} · surface best ${pct(PEAK.score)}`, GOOD] as [string, string]] : []),
        ...extra,
      ]} />
    </group>
  );
}
export function HpoGridMovie() {
  const [k, setK] = useState(GRIDS[0].k);
  const g = GRIDS.find((q) => q.k === k)!;
  return (
    <Movie3D key={k} duration={5.5} once onEnd={nextOnEnd(k, startFirst<typeof k>(GRIDS.map((q) => q.k), GRIDS[0].k), setK)} camera={CAM3} caption={() => 'A grid tries every combination of a few chosen values'}
      controls={<Pills label="Grid size" opts={GRIDS.map((q) => q.k)} value={k} set={setK} name={(v) => `${v} × ${v} grid (${v * v} trials)`} />}>
      <DropScene cells={g.cells} budgetLabel={`${k} values per knob = ${g.trials} trials`}
        extra={GRIDS.map((q) => [`${q.k} × ${q.k}: best ${pct(q.best.score)}`, q.k === k ? INK : SLATE] as [string, string])} />
    </Movie3D>
  );
}
const RANDS = { 9: RAND9, 25: RAND25, 40: RAND40 } as const;
export function HpoRandomMovie() {
  const [n, setN] = useState<9 | 25 | 40>(9);
  return (
    <Movie3D key={n} duration={5.5} once onEnd={nextOnEnd(n, startFirst<typeof n>([9, 25, 40], 9), setN)} camera={CAM3} caption={() => 'Random search: the same number of trials, but every trial is a new value of both knobs'}
      controls={<Pills label="Trials" opts={[9, 25, 40] as const} value={n} set={setN} name={(v) => `${v} random trials`} />}>
      <DropScene cells={[...RANDS[n]]} budgetLabel={`${n} random cells (one draw)`}
        extra={[[`averaged over ${RAND_RUNS} draws: ${pct(RAND_CURVE[n - 1].mean)}`, SLATE]]} />
    </Movie3D>
  );
}

/* ---------- why random wins: projection onto the important knob, and best-so-far curves ---------- */
const AXN = IMPORTANCE.axis === 'gamma' ? 'γ' : 'C';
function ScoreMap({ b }: { b: Box }) {
  const tex = useMemo(() => {
    const data = new Uint8Array(NL * NL * 4);
    for (let v = 0; v < NL; v++) for (let h = 0; h < NL; h++) {
      const s = IMPORTANCE.axis === 'gamma' ? VAL_GRID[v][h] : VAL_GRID[h][v], c = cmap(unit(s)), k = (v * NL + h) * 4;
      data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = 255;
    }
    const x = new DataTexture(data, NL, NL, RGBAFormat); x.magFilter = NearestFilter; x.needsUpdate = true; return x;
  }, []);
  return <mesh position={[b.x0 + b.w / 2, b.y0 + b.h / 2, -0.01]}><planeGeometry args={[b.w, b.h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}
const hv = (c: Cell) => (IMPORTANCE.axis === 'gamma' ? [c.ig, c.ic] : [c.ic, c.ig]);
function ProjScene() {
  const t = useSceneTime();
  const panels = [
    { b: { x0: -4.9, y0: -0.6, w: 4.2, h: 2.5, xr: [-0.5, 20.5], yr: [-0.5, 20.5] } as Box, cells: PROJECTION.grid.cells, name: `grid, ${PROJECTION.grid.trials} trials`, d: PROJECTION.gridDistinct },
    { b: { x0: 0.7, y0: -0.6, w: 4.2, h: 2.5, xr: [-0.5, 20.5], yr: [-0.5, 20.5] } as Box, cells: PROJECTION.rand, name: `random, ${PROJECTION.rand.length} trials`, d: PROJECTION.randDistinct },
  ];
  return (
    <group>
      {panels.map((p, k) => (
        <group key={k}>
          <Frame b={p.b} title={p.name} xl={`${AXN} (the knob that matters more)`}>
            <ScoreMap b={p.b} />
            {p.cells.map((c, i) => { const [h, v] = hv(c), u = seg(t, 0.3 + i * 0.12, 0.7 + i * 0.12); return u > 0 ? <Dot key={i} p={[mx(p.b, h), my(p.b, v), 0.08]} color={AMB} r={0.075} s={ease(u)} /> : null; })}
          </Frame>
          <Line points={[[p.b.x0, -1.15, 0], [p.b.x0 + p.b.w, -1.15, 0]]} color="#94a3b8" lineWidth={1.2} />
          {p.cells.map((c, i) => { const [h] = hv(c), u = seg(t, 1.8 + i * 0.1, 2.3 + i * 0.1); return u > 0 ? <Dot key={`s${i}`} p={[mx(p.b, h), -1.15, 0.06]} color={AMB} r={0.07} s={ease(u)} /> : null; })}
          {t > 4.6 && <Label position={[p.b.x0 + p.b.w / 2, -1.5, 0]} size={0.14} color={INK}>{`${p.d} different ${AXN} values tried`}</Label>}
        </group>
      ))}
      <Label position={[0, -2.75, 0]} size={0.12} color="#334155">{`map of the validation score (darker = better); each dot is one trial, then pushed onto the ${AXN} axis`}</Label>
      {t > 5.2 && <Label position={[0, -1.95, 0]} size={0.115} color={SLATE}>{`${AXN} moves the score about ${IMPORTANCE.ratio.toFixed(1)}× as much (in variance) as the other knob`}</Label>}
    </group>
  );
}
const CB0: Box = { x0: -4.6, y0: -1.7, w: 6.2, h: 3.4, xr: [0, 41], yr: [0.82, 0.96] };
function CurveScene({ withBo = false, withGrid = true }: { withBo?: boolean; withGrid?: boolean }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 3.8)), nR = Math.max(2, Math.round(RAND_CURVE.length * u));
  const rc = RAND_CURVE.slice(0, nR), boN = Math.max(0, Math.round(BO_CURVE.length * u));
  return (
    <group>
      <Frame b={CB0} title="best validation score found so far" xl="number of trials">
        {[1, 10, 20, 30, 40].map((v) => <Label key={v} position={[mx(CB0, v), CB0.y0 - 0.1 - 0.08, 0]} size={0.1} color={SLATE}>{String(v)}</Label>)}
        {[0.85, 0.9, 0.95].map((v) => <Label key={v} position={[CB0.x0 - 0.08, my(CB0, v), 0]} size={0.1} color={SLATE} anchorX="right">{`${Math.round(v * 100)}%`}</Label>)}
        <Line points={[[mx(CB0, 0), my(CB0, PEAK.score), 0.03], [mx(CB0, 41), my(CB0, PEAK.score), 0.03]]} color={CB} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.07} />
        <Poly b={CB0} xy={rc.map((r) => [r.t, r.mean])} color={CA} width={3} />
        <Poly b={CB0} xy={rc.map((r) => [r.t, r.lo])} color="#93c5fd" width={1.2} />
        <Poly b={CB0} xy={rc.map((r) => [r.t, r.hi])} color="#93c5fd" width={1.2} />
        {withBo && boN >= 2 && <Poly b={CB0} xy={BO_CURVE.slice(0, boN).map((r) => [r.t, r.mean])} color={GOOD} width={3} />}
        {withGrid && GRID_CURVE.filter((g) => g.t <= 40 * u).map((g) => <Dot key={g.k} p={[mx(CB0, g.t), my(CB0, g.best), 0.08]} color={AMB} r={0.09} />)}
      </Frame>
      <Readout p={[1.9, 1.4, 0]} size={0.11} lines={[
        ['best possible (orange dashes)', '#c2410c'],
        [`random search, mean of ${RAND_RUNS} runs`, CA],
        ['  thin lines: 10th and 90th percentile', '#3b82f6'],
        ...(withGrid ? [['grid search (squares: 2×2 … 6×6)', '#b45309'] as [string, string]] : []),
        ...(withBo ? [[`Bayesian optimisation, mean of ${BO_RUNS} runs`, GOOD] as [string, string]] : []),
        ['', INK],
        [`after 9 trials: random ${pct(AT_BUDGET(9).random)}`, INK],
        ...(withBo ? [[`Bayesian ${pct(AT_BUDGET(9).bo)} · grid ${pct(AT_BUDGET(9).grid)}`, INK] as [string, string]] : [[`grid 3×3 ${pct(AT_BUDGET(9).grid)}`, INK] as [string, string]]),
      ]} />
    </group>
  );
}
export function HpoWhyRandomMovie() {
  const [v, setV] = useState<'proj' | 'curve'>('proj');
  return (
    <Movie3D key={v} duration={v === 'proj' ? 6.4 : 4.4} once onEnd={nextOnEnd(v, startFirst<typeof v>(['proj', 'curve'], 'proj'), setV)} camera={CAM2} caption={() => (v === 'proj' ? 'A grid repeats the same few values of the knob that matters; random trials do not' : 'Same number of trials, averaged over many draws')}
      controls={<Pills label="View" opts={['proj', 'curve'] as const} value={v} set={setV} name={(x) => (x === 'proj' ? 'project onto the important knob' : 'best so far, averaged')} />}>
      {v === 'proj' ? <ProjScene /> : <CurveScene />}
    </Movie3D>
  );
}
export function HpoCompareMovie() {
  return <Movie3D duration={4.6} once camera={CAM2} caption={() => 'Best score found so far against the number of trials, all read from the same landscape'}><CurveScene withBo /></Movie3D>;
}

/* ---------- Bayesian optimisation on a 1-D slice ---------- */
const IT = 1.9;
const BA: Box = { x0: -4.5, y0: -0.2, w: 6.4, h: 2.3, xr: [-0.5, 20.5], yr: [0.45, 1.0] };
const BE: Box = { x0: -4.5, y0: -2.2, w: 6.4, h: 1.2, xr: [-0.5, 20.5], yr: [0, 1.05] };
function Band({ b, lo, hi, color }: { b: Box; lo: number[]; hi: number[]; color: string }) {
  const arr = new Float32Array((lo.length - 1) * 18);
  let k = 0;
  const put = (x: number, y: number) => { arr[k++] = mx(b, x); arr[k++] = my(b, y); arr[k++] = 0.02; };
  for (let i = 0; i < lo.length - 1; i++) { put(i, lo[i]); put(i + 1, lo[i + 1]); put(i + 1, hi[i + 1]); put(i, lo[i]); put(i + 1, hi[i + 1]); put(i, hi[i]); }
  return <mesh><bufferGeometry><bufferAttribute attach="attributes-position" args={[arr, 3]} /></bufferGeometry><meshBasicMaterial color={color} transparent opacity={0.28} side={DoubleSide} depthWrite={false} /></mesh>;
}
function BoScene() {
  const t = useSceneTime(), k = Math.min(BO1.iters.length - 1, Math.floor(t / IT)), local = t - k * IT, it = BO1.iters[k];
  const emax = Math.max(1e-9, ...it.ei), last = it.obs[it.obs.length - 1];
  return (
    <group>
      <Frame b={BA} title="validation score along one slice (C fixed), γ varies" yl="accuracy">
        {[0, 4, 8, 12, 16, 20].map((i) => <Label key={i} position={[mx(BA, i), BA.y0 - 0.12, 0]} size={0.1} color={SLATE}>{`γ ${fmtKnob(gOf(i))}`}</Label>)}
        {[0.5, 0.75, 1].map((v) => <Label key={v} position={[BA.x0 - 0.08, my(BA, v), 0]} size={0.1} color={SLATE} anchorX="right">{`${Math.round(v * 100)}%`}</Label>)}
        <Poly b={BA} xy={SLICE.scores.map((s, i) => [i, s])} color="#cbd5e1" width={2} />
        <Band b={BA} lo={it.mu.map((m, i) => m - 2 * it.sd[i])} hi={it.mu.map((m, i) => m + 2 * it.sd[i])} color="#60a5fa" />
        <Poly b={BA} xy={it.mu.map((m, i) => [i, m])} color={CA} width={3} />
        {it.obs.map((i) => <Dot key={i} p={[mx(BA, i), my(BA, SLICE.scores[i]), 0.08]} color={i === last && k > 0 ? CB : INK} r={0.085} s={i === last && k > 0 ? ease(seg(local, 0, 0.35)) : 1} />)}
        {local > 1.0 && <Line points={[[mx(BA, it.next), BA.y0, 0.07], [mx(BA, it.next), BA.y0 + BA.h, 0.07]]} color={GOOD} lineWidth={2.2} dashed dashSize={0.08} gapSize={0.06} />}
        {local > 1.0 && <Label position={[mx(BA, it.next), BA.y0 + BA.h + 0.05, 0]} size={0.1} color={GOOD}>try next</Label>}
      </Frame>
      <Frame b={BE} yl="EI" xl="expected improvement (scaled)">
        <Poly b={BE} xy={it.ei.map((e, i) => [i, e / emax])} color={GOOD} width={2.8} />
      </Frame>
      <Readout p={[2.35, 1.9, 0]} size={0.11} lines={[
        ['grey line: the true slice (the search cannot see it)', SLATE],
        ['blue line and band: what the model believes', CA],
        ['', INK],
        [`${it.obs.length} trials done, best ${pct(it.best)}`, INK],
        [local > 1.0 ? `next: γ = ${fmtKnob(gOf(it.next))}` : 'scoring every γ by expected improvement…', GOOD],
        [`slice maximum is ${pct(BO1.sliceBest)}`, '#c2410c'],
        ...(it.best >= BO1.sliceBest ? [[`reached it with ${3 + BO1.foundAt} trials`, GOOD] as [string, string]] : []),
      ]} />
    </group>
  );
}
export function HpoBoMovie() {
  return <Movie3D duration={IT * BO1.iters.length} once camera={CAM2} caption={() => 'Fit a model of the score, then try where improvement is most likely'}><BoScene /></Movie3D>;
}

/* ---------- successive halving and Hyperband ---------- */
const COLX = [-3.7, -0.4, 2.9];
const slot = (i: number, n: number, col: number): Vec3 => { const per = Math.min(9, n), r = Math.floor(i / per), c = i % per; return [COLX[col] - ((Math.min(n, per) - 1) * 0.24) / 2 + c * 0.24, 0.9 - r * 0.28, 0.05]; };
const key = (c: Cell) => `${c.ic},${c.ig}`;
function HalvingScene() {
  const t = useSceneTime(), rungs = SH_ONE.rungs;
  const idxIn = (r: number, c: Cell) => rungs[r].cells.findIndex((q) => key(q) === key(c));
  const sc = (r: number, c: Cell) => rungs[r].scores[idxIn(r, c)];
  return (
    <group>
      {rungs.map((r, i) => (
        <group key={i}>
          <Label position={[COLX[i], 1.75, 0]} size={0.13} color={INK}>{`rung ${i + 1}: ${r.n} configs`}</Label>
          <Label position={[COLX[i], 1.5, 0]} size={0.1} color={SLATE}>{`each trained on ${r.budget} points`}</Label>
          <Label position={[COLX[i], -0.85, 0]} size={0.1} color={SLATE}>{`cost ${r.n} × ${r.budget} = ${r.n * r.budget}`}</Label>
        </group>
      ))}
      {SH_CELLS.map((c, i0) => {
        let last = 0;
        for (let r = 0; r < rungs.length; r++) if (idxIn(r, c) >= 0) last = r;
        let p: Vec3 = slot(i0, 27, 0), shown = 0;
        for (let r = 0; r <= last; r++) {
          if (seg(t, 0.4 + r * 2.8, 1.2 + r * 2.8) > 0) shown = r;
          if (r < last) { const mv = ease(seg(t, 1.8 + r * 2.8, 2.6 + r * 2.8)); if (mv > 0) p = mix(slot(idxIn(r, c), rungs[r].n, r), slot(idxIn(r + 1, c), rungs[r + 1].n, r + 1), mv); }
        }
        const isWinner = key(c) === key(SH_ONE.winner), dead = !isWinner && t > 1.6 + last * 2.8;
        return <Dot key={i0} p={p} color={dead ? '#cbd5e1' : css(sc(shown, c))} r={dead ? 0.06 : 0.085} />;
      })}
      {t > 8.2 && <Ring c={SH_ONE.winner} />}
      <Readout p={[-4.9, -1.25, 0]} size={0.11} lines={[
        [`27 random configs: rung 1 keeps the top ${rungs[1].n}, rung 2 keeps ${rungs[2].n}, rung 3 picks 1`, INK],
        [`total cost ${SH_ONE.cost} training-point units vs ${SH_ONE.fullCost} to train all 27 in full (${SH_ONE.speedup.toFixed(1)}× cheaper)`, '#b45309'],
        ...(t > 8.2 ? [[`winner: ${pct(SH_ONE.winnerScore)} on validation; best of the 27 in full: ${pct(SH_ONE.fullBest)}`, GOOD] as [string, string]] : []),
      ]} />
    </group>
  );
}
function HyperbandScene() {
  const t = useSceneTime(), full = HB.brackets.reduce((m, b) => Math.max(m, b.cost), 0);
  return (
    <group>
      <Label position={[0, 1.85, 0]} size={0.13} color="#334155">three brackets, each starting more configs at a smaller budget</Label>
      {HB.brackets.map((b, i) => {
        const y = 0.9 - i * 1.0, u = ease(seg(t, 0.3 + i * 0.7, 1.2 + i * 0.7)), w = (b.cost / full) * 4.4 * u;
        return (
          <group key={i}>
            <Label position={[-4.9, y, 0]} size={0.11} color={INK} anchorX="left">{`bracket ${i + 1}: ${b.n} configs, first run on ${b.start} points`}</Label>
            <mesh position={[-4.9 + w / 2, y - 0.3, 0]}><boxGeometry args={[Math.max(0.01, w), 0.24, 0.12]} /><meshStandardMaterial color={[CA, VIO, CB][i]} /></mesh>
            {u > 0.99 && <Label position={[-4.8 + w, y - 0.3, 0]} size={0.1} color={INK} anchorX="left">{`cost ${b.cost}, winner ${pct(b.winner.score)}`}</Label>}
          </group>
        );
      })}
      {t > 3.6 && <Readout p={[-4.9, -1.9, 0]} size={0.11} lines={[
        [`all brackets: ${HB.totalCost} units vs ${HB.fullCost} to train their ${HB.brackets.reduce((a, b) => a + b.n, 0)} configs in full`, '#b45309'],
        [`best bracket winner: ${pct(HB.best.winner.score)} (bracket ${HB.brackets.indexOf(HB.best) + 1})`, GOOD],
      ]} />}
    </group>
  );
}
export function HpoHalvingMovie() {
  const [v, setV] = useState<'sh' | 'hb'>('sh');
  return (
    <Movie3D key={v} duration={v === 'sh' ? 10 : 6} once onEnd={nextOnEnd(v, startFirst<typeof v>(['sh', 'hb'], 'sh'), setV)} camera={CAM2} caption={() => (v === 'sh' ? 'Give every config a small budget, drop the bottom two thirds, repeat with more budget' : 'Hyperband hedges: several brackets with different starting budgets')}
      controls={<Pills label="Method" opts={['sh', 'hb'] as const} value={v} set={setV} name={(x) => (x === 'sh' ? 'successive halving' : 'Hyperband brackets')} />}>
      {v === 'sh' ? <HalvingScene /> : <HyperbandScene />}
    </Movie3D>
  );
}

/* ---------- selection bias and nested cross-validation ---------- */
const LB: Box = { x0: -4.6, y0: -1.6, w: 5.6, h: 3.0, xr: [-0.5, LEAK.rows.length - 0.5], yr: [0.84, 0.96] };
function LeakScene() {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 3.2)), n = Math.max(2, Math.round(LEAK.rows.length * u)), rows = LEAK.rows.slice(0, n);
  const last = rows[rows.length - 1];
  return (
    <group>
      <Frame b={LB} title="winner's score against configurations tried" xl="configurations tried (the best one is kept)">
        {LEAK.rows.map((r, i) => <Label key={i} position={[mx(LB, i), LB.y0 - 0.08 - 0.08, 0]} size={0.1} color={SLATE}>{String(r.m)}</Label>)}
        {[0.85, 0.9, 0.95].map((v) => <Label key={v} position={[LB.x0 - 0.08, my(LB, v), 0]} size={0.1} color={SLATE} anchorX="right">{`${Math.round(v * 100)}%`}</Label>)}
        <Poly b={LB} xy={rows.map((r, i) => [i, r.val])} color={CB} width={3} />
        <Poly b={LB} xy={rows.map((r, i) => [i, r.test])} color={CA} width={3} />
        {rows.map((r, i) => <Line key={i} points={[[mx(LB, i), my(LB, r.val), 0.03], [mx(LB, i), my(LB, r.test), 0.03]]} color="#fca5a5" lineWidth={1.4} />)}
      </Frame>
      <Readout p={[1.4, 1.35, 0]} size={0.11} lines={[
        ['orange: validation score of the winner', '#c2410c'],
        ['blue: the same model on fresh test data', CA],
        [`(each point is an average over 300 random searches)`, SLATE],
        ['', INK],
        [`after ${last.m} configs: ${pct(last.val)} vs ${pct(last.test)}`, INK],
        [`optimism: ${(last.gap * 100).toFixed(1)} points`, BAD],
        ['', INK],
        ['our actual pick (best of all cells):', INK],
        [`validation ${pct(LEAK.pick.val)}, test ${pct(LEAK.pick.test)}, fresh ${pct(LEAK.pick.fresh)}`, INK],
        ['if we had tuned on the test set:', '#b45309'],
        [`reported ${pct(LEAK.tunedOnTest.reported)}, fresh data ${pct(LEAK.tunedOnTest.fresh)}`, '#b45309'],
      ]} />
    </group>
  );
}
function NestedScene() {
  const t = useSceneTime(), a = ease(seg(t, 0.3, 1.6)), b = ease(seg(t, 1.8, 3.0)), k = 7, y0 = -1.7, base = 0.8;
  const h = (v: number) => ((v - base) / (1 - base)) * k;
  return (
    <group>
      <Bar3 x={-3.3} y0={y0} h={h(NESTED.plainScore) * a} color={CB} top={pct(NESTED.plainScore)} bottom="non-nested" sub="best CV score" />
      <Bar3 x={-1.6} y0={y0} h={h(NESTED.nestedScore) * b} color={CA} top={pct(NESTED.nestedScore)} bottom="nested" sub="mean of 5 outer folds" />
      {NESTED.outer.map((o, i) => b > 0.99 && <Dot key={i} p={[-0.6 + i * 0.28, y0 + h(o.score), 0.1]} color={INK} r={0.07} />)}
      {b > 0.99 && <Label position={[0.15, y0 + h(NESTED.nestedScore) + 0.5, 0]} size={0.1} color={SLATE}>five outer-fold scores</Label>}
      <Line points={[[-4.1, y0, 0], [1.4, y0, 0]]} color="#64748b" lineWidth={1.2} />
      <Readout p={[2.0, 1.9, 0]} size={0.11} lines={[
        ['nested cross-validation:', INK],
        ['  outer loop: hold one fold out', SLATE],
        ['  inner loop: tune on the rest only', SLATE],
        ['  score the tuned model on the held-out fold', SLATE],
        ['', INK],
        [`${NESTED.n} points, 5 outer × 3 inner folds`, SLATE],
        [`${NESTED.configs} configs, ${NESTED.fits} model fits`, SLATE],
        ['', INK],
        [`optimism removed: ${(NESTED.optimism * 100).toFixed(1)} points`, BAD],
        [`folds picked ${new Set(NESTED.outer.map((o) => `${o.cfg.ic},${o.cfg.ig}`)).size} different settings`, '#b45309'],
      ]} />
    </group>
  );
}
export function HpoLeakMovie() {
  const [v, setV] = useState<'best' | 'nested'>('best');
  return (
    <Movie3D key={v} duration={v === 'best' ? 4.5 : 3.8} once onEnd={nextOnEnd(v, startFirst<typeof v>(['best', 'nested'], 'best'), setV)} camera={CAM2} caption={() => (v === 'best' ? 'The more settings you try, the more the winner looks better than it is' : 'Nested cross-validation scores the whole tuning procedure on data it never touched')}
      controls={<Pills label="View" opts={['best', 'nested'] as const} value={v} set={setV} name={(x) => (x === 'best' ? 'best of many trials' : 'nested cross-validation')} />}>
      {v === 'best' ? <LeakScene /> : <NestedScene />}
    </Movie3D>
  );
}

/* ---------- search spaces: linear against log sampling of C ---------- */
function SpaceScene() {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 2.2)), y0 = -1.6, k = 3.6;
  return (
    <group>
      <Label position={[-1.2, 2.15, 0]} size={0.13} color="#334155">{`where ${SPACE.samples} random draws of C land, by decade`}</Label>
      {SPACE.decades.map((d, i) => (
        <group key={d}>
          <Bar3 x={-4.0 + i * 1.5} y0={y0} h={SPACE.lin[i] * k * u} w={0.5} color={SLATE} top={`${Math.round(SPACE.lin[i] * 100)}%`} />
          <Bar3 x={-3.4 + i * 1.5} y0={y0} h={SPACE.log[i] * k * u} w={0.5} color={CB} top={`${Math.round(SPACE.log[i] * 100)}%`} />
          <Label position={[-3.7 + i * 1.5, y0 - 0.55, 0]} size={0.1} color={INK}>{d}</Label>
        </group>
      ))}
      <Line points={[[-4.4, y0, 0], [3.4, y0, 0]]} color="#64748b" lineWidth={1.2} />
      <Readout p={[4.0, 1.7, 0]} size={0.1} lines={[['grey: uniform in C', SLATE], ['orange: uniform in log C', '#c2410c']]} />
      {t > 2.4 && <Readout p={[-4.9, -2.85, 0]} size={0.11} lines={[
        [`20 random trials, best found (mean of 600): linear C ${pct(SPACE.bestLin)}, log C ${pct(SPACE.bestLog)}`, INK],
      ]} />}
    </group>
  );
}
export function HpoSpaceMovie() {
  return <Movie3D duration={3.4} once camera={CAM2} caption={() => 'Scale parameters need a log scale, or most trials fall in one decade'}><SpaceScene /></Movie3D>;
}

/* ---------- budget table: best so far after 5, 9 and 15 trials ---------- */
function BudgetScene() {
  const t = useSceneTime(), y0 = -1.5, lo = 0.85, hi = 0.96, k = 3.4, budgets = [5, 9, 15];
  const h = (v: number) => Math.max(0.02, ((v - lo) / (hi - lo)) * k);
  const cols = [['grid', SLATE], ['random', CA], ['Bayesian', GOOD]] as const;
  return (
    <group>
      <Label position={[-1.5, 2.05, 0]} size={0.13} color="#334155">best validation score after a small budget of trials</Label>
      {budgets.map((n, g) => {
        const a = AT_BUDGET(n), vals = [a.grid, a.random, a.bo];
        return (
          <group key={n}>
            {vals.map((v, i) => <Bar3 key={i} x={-4.2 + g * 3.2 + i * 0.8} y0={y0} h={h(v) * ease(seg(t, 0.2 + g * 0.5, 1.4 + g * 0.5))} w={0.6} color={cols[i][1]} top={pct(v)} />)}
            <Label position={[-4.2 + g * 3.2 + 0.8, y0 - 0.45, 0]} size={0.12} color={INK}>{`${n} trials`}</Label>
          </group>
        );
      })}
      <Line points={[[-4.7, y0, 0], [4.5, y0, 0]]} color="#64748b" lineWidth={1.2} />
      <Line points={[[-4.7, y0 + h(PEAK.score), 0], [4.5, y0 + h(PEAK.score), 0]]} color={CB} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.07} />
      <Label position={[4.6, y0 + h(PEAK.score), 0]} size={0.1} color="#c2410c" anchorX="left">{`best ${pct(PEAK.score)}`}</Label>
      <Readout p={[-4.9, -2.3, 0]} size={0.1} lines={[[`bars start at ${Math.round(lo * 100)}%; grid = largest full grid within the budget`, SLATE], [`random and Bayesian are means over ${RAND_RUNS} and ${BO_RUNS} runs (Bayesian up to ${BO_BUDGET})`, SLATE]]} />
      <Readout p={[5.0, 1.0, 0]} size={0.1} lines={cols.map(([n, c]) => [n, c] as [string, string])} />
    </group>
  );
}
export function HpoBudgetMovie() {
  return <Movie3D duration={3} once camera={CAM2} caption={() => 'With a forgiving landscape every method does well; the gaps show up when trials are scarce'}><BudgetScene /></Movie3D>;
}
