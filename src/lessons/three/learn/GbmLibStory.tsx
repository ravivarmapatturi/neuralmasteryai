/**
 * XGBoost / LightGBM / CatBoost as one continuous story (gbmLibStoryData.ts holds every number).
 * Movies: definition, plain-boosting recap, g and h bars, split gain, lambda and gamma, histogram split finding,
 * sparsity-aware default direction, level-wise vs leaf-wise growth, GOSS, EFB, CatBoost (ordered statistics, symmetric trees),
 * and a depth / reg_lambda knob.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Frame, Pills, type Box } from './ml1Plot';
import {
  BEST2, BINS, CAND_PICK, CATS, CAT_ENC, CAT_ROWS, CAT_PRIOR, CAT_TEST, EFB, EFB_NAMES, EFB_ROWS, EFB_X, EXACT, EXACT_BEST, CURVE, FEAT_NAMES, GAMS, GOSS_A,
  GOSS_B, GOSS_ERR, GOSS_EST, GOSS_FULL, GOSS_N, GOSS_ROWS, GOSS_SPLIT, GOSS_USED, GOSS_WEIGHT, GROW_BASE, HIST, HP_DEPTHS, HP_LAMS, HP_ROUNDS, HP_ETA, LAMS, LAM_ROWS, LEAFW, LEVEL,
  LEAF_BUDGET, LHOUSES, LTRAIN, LVAL, PLAIN_F0, RECAP, ROWS2, SPARSE, SYM, UNIQUE_VALUES, XO, BIG, F0C, P0, PRICEY_T, hpGet, leafW, type Grown, type Node,
} from './gbmLibStoryData';

const INK = '#0f172a', ORG = '#ea580c', BLU = '#2563eb', RED = '#dc2626', GRN = '#16a34a', VIO = '#7c3aed', GRY = '#94a3b8';
const PMIN = Math.min(...LHOUSES.map((h) => h.price)), PMAX = Math.max(...LHOUSES.map((h) => h.price));
const B: Box = { x0: 0.3, y0: -1.7, w: 5.0, h: 3.3, xr: [40, 200], yr: [Math.floor(PMIN / 10) * 10 - 10, Math.ceil(PMAX / 10) * 10 + 10] };
const SIZES = Array.from({ length: 161 }, (_, i) => 40 + (i / 160) * 160);
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const sg = (v: number, d = 2) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);
const Readout = ({ lines, p = [-4.7, -0.75, 0], step = 0.3, size = 0.125 }: { lines: [string, string][]; p?: Vec3; step?: number; size?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * step, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Rect = ({ p, w, h, color, z = 0 }: { p: Vec3; w: number; h: number; color: string; z?: number }) => (
  <mesh position={[p[0], p[1], p[2] + z]}><boxGeometry args={[w, Math.max(0.012, h), 0.12]} /><meshStandardMaterial color={color} /></mesh>
);

/* ------------------------------------------------------------------ 0 definition */
const CARDS = [
  { name: 'XGBoost', col: BLU, lines: ['second-order maths: g and h', 'penalty γ·T + ½λ‖w‖² on every tree', `histogram split finding: ${EXACT.length} cuts → ${HIST[2].evals}`, 'default direction for missing values'] },
  { name: 'LightGBM', col: GRN, lines: [`bins, so ${EXACT.length} cuts become ${HIST[2].evals}`, 'leaf-wise tree growth', `GOSS: use ${GOSS_USED} of ${GOSS_N} rows`, `EFB: ${EFB_NAMES.length} features → ${EFB.bundles.length}`] },
  { name: 'CatBoost', col: ORG, lines: ['ordered target statistics', 'no label leakage from categories', `symmetric trees: ${SYM.leaves.length} leaves, ${SYM.levels.length} questions`, 'strong defaults, little tuning'] },
];
export function GbmDefMovie() {
  return <Movie3D duration={4.4} once camera={[0, 0, 10.6]} fit={8.4} caption={() => 'Three libraries, one boosting loop'}><DefScene /></Movie3D>;
}
function DefScene() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[0, 2.3, 0]} size={0.17} color={INK}>{'F_m(x) = F_(m−1)(x) + η · tree_m(x)   (the same loop in all three)'}</Label>
      {CARDS.map((c, i) => {
        const u = ease(seg(t, 0.3 + i * 0.5, 1.4 + i * 0.5)), x = -4.6 + i * 4.6;
        return (
          <group key={c.name} position={[x, -0.2 + (1 - u) * -0.8, 0]} scale={[u, u, 1]}>
            <mesh position={[0, 0, -0.03]}><planeGeometry args={[4.4, 3.5]} /><meshStandardMaterial color="#f8fafc" /><Edges color={c.col} /></mesh>
            <Rect p={[0, 1.45, 0]} w={4.4} h={0.28} color={c.col} />
            <Label position={[0, 1.45, 0.1]} size={0.17} color="#ffffff">{c.name}</Label>
            {c.lines.map((l, k) => <Label key={k} position={[0, 0.75 - k * 0.62, 0.05]} size={0.105} color={INK}>{l}</Label>)}
          </group>
        );
      })}
      <Label position={[0, -2.45, 0]} size={0.12} color="#475569">same idea as plain boosting; the engineering and the maths are what changed</Label>
    </group>
  );
}

/* ------------------------------------------------------------------ 1 recap: one plain boosting round */
export function GbmRecapMovie() {
  return <Movie3D duration={7} once camera={[0, 0, 10.6]} caption={() => 'Plain gradient boosting on the houses: one round'}><RecapScene /></Movie3D>;
}
function RecapScene() {
  const t = useSceneTime(), dots = ease(seg(t, 0.2, 1.1)), sticks = ease(seg(t, 1.3, 2.3)), stump = ease(seg(t, 2.8, 3.8)), add = ease(seg(t, 4.3, 5.6));
  const s = RECAP.s1;
  return (
    <group>
      <Frame b={B} title="price against size (16 training houses)">
        <Label position={[B.x0 + B.w / 2, B.y0 - 0.45, 0]} size={0.12} color="#475569">size (m²)</Label>
      </Frame>
      {LTRAIN.map((h) => <mesh key={h.id} position={at(B, h.size, h.price, 0.05)} scale={dots}><sphereGeometry args={[0.075, 14, 14]} /><meshStandardMaterial color="#334155" /></mesh>)}
      <Line points={[at(B, 40, PLAIN_F0, 0.04), at(B, 200, PLAIN_F0, 0.04)]} color={VIO} lineWidth={2.4} dashed={add > 0.05} dashSize={0.08} gapSize={0.06} />
      {sticks > 0.02 && LTRAIN.map((h) => {
        const to = lerp(PLAIN_F0, h.price, sticks), after = lerp(h.price, RECAP.f1(h.size), add);
        return <Line key={h.id} points={[at(B, h.size, add > 0 ? after : to, 0.05), at(B, h.size, h.price, 0.05)]} color={ORG} lineWidth={1.6} />;
      })}
      {stump > 0.02 && <>
        <Line points={[at(B, s.th, B.yr[0], 0.03), at(B, s.th, B.yr[1], 0.03)]} color={INK} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
        <Line points={[at(B, 40, PLAIN_F0 + s.l, 0.05), at(B, lerp(40, s.th, stump), PLAIN_F0 + s.l, 0.05)]} color={BLU} lineWidth={3} />
        <Line points={[at(B, s.th, PLAIN_F0 + s.r, 0.05), at(B, lerp(s.th, 200, stump), PLAIN_F0 + s.r, 0.05)]} color={ORG} lineWidth={3} />
      </>}
      {add > 0.02 && <Line points={SIZES.map((x) => at(B, x, lerp(PLAIN_F0, RECAP.f1(x), add), 0.06))} color={VIO} lineWidth={3.2} />}
      <Readout lines={[
        [`F₀ = mean price = ₹${f1(PLAIN_F0)} L`, VIO],
        ...(sticks > 0.9 ? [[`sticks = residuals y − F₀ (training MSE ${f1(RECAP.train0)})`, '#b45309']] as [string, string][] : []),
        ...(stump > 0.9 ? [[`stump: size ≤ ${s.th} m² → ${sg(s.l, 1)} / ${sg(s.r, 1)}`, INK]] as [string, string][] : []),
        ...(add > 0.9 ? [[`add η = ${RECAP.eta}: MSE ${f1(RECAP.train0)} → ${f1(RECAP.train1)}`, VIO]] as [string, string][] : []),
      ]} p={[-4.7, 1.7, 0]} step={0.32} />
    </group>
  );
}

/* ------------------------------------------------------------------ 2 g and h bars; 3 split gain */
const xi = (i: number, n = 16, w = 10.4) => -w / 2 + (i + 0.5) * (w / n);
function GhBars({ cut, scale = 1.5, y0 = 0.3, size = 0.07, labels = true }: { cut?: number; scale?: number; y0?: number; size?: number; labels?: boolean }) {
  const t = useSceneTime(), u = ease(seg(t, 0.2, 1.4));
  const mx = Math.max(...ROWS2.map((r) => Math.abs(r.g)));
  return (
    <group>
      <Line points={[[-5.3, y0, 0], [5.3, y0, 0]]} color={GRY} lineWidth={1} />
      {ROWS2.map((r, i) => {
        const gh = (r.g / mx) * scale * u, hh = (r.h / mx) * scale * u, x = xi(i);
        const left = cut !== undefined && r.size <= cut;
        return (
          <group key={r.id}>
            <Rect p={[x - 0.14, y0 + gh / 2, 0]} w={0.24} h={Math.abs(gh)} color={r.g >= 0 ? ORG : BLU} />
            <Rect p={[x + 0.14, y0 + hh / 2, 0]} w={0.2} h={hh} color={VIO} />
            {labels && <Label position={[x - 0.14, (r.g >= 0 ? y0 + gh + 0.1 : y0 + gh - 0.1) + (i % 2) * (r.g >= 0 ? 0.2 : -0.2), 0.1]} size={size} color={INK}>{f2(r.g)}</Label>}
            {labels && <Label position={[x + 0.14, y0 - scale - 0.45, 0.1]} size={size} color={VIO}>{f2(r.h)}</Label>}
            <Label position={[x, y0 - scale - 0.18, 0]} size={0.075} color={cut === undefined ? '#475569' : left ? BLU : ORG}>{String(r.size)}</Label>
          </group>
        );
      })}
      {cut !== undefined && (() => {
        const k = ROWS2.filter((r) => r.size <= cut).length, x = xi(k - 1) + (xi(k) - xi(k - 1)) / 2;
        return <Line points={[[x, y0 - scale - 0.05, 0.05], [x, y0 + scale + 0.2, 0.05]]} color={INK} lineWidth={2.4} dashed dashSize={0.1} gapSize={0.06} />;
      })()}
    </group>
  );
}
export function GbmGhMovie() {
  return <Movie3D duration={3.4} once camera={[0, 0, 10.6]} caption={() => 'Round 2 of the "is it pricey?" booster: gradient and hessian per house'}><GhScene /></Movie3D>;
}
function GhScene() {
  const G = ROWS2.reduce((s, r) => s + r.g, 0), H = ROWS2.reduce((s, r) => s + r.h, 0);
  return (
    <group>
      <Label position={[0, 2.35, 0]} size={0.14} color="#334155">{`target: price ≥ ₹${PRICEY_T} L? (log loss). After round 1 each house has a probability p, so a g and an h`}</Label>
      <GhBars />
      <Label position={[-4.6, -2.0, 0]} size={0.115} color={ORG} anchorX="left">{'orange / blue: g = p − y  (wrong direction, how strongly)'}</Label>
      <Label position={[-4.6, -2.3, 0]} size={0.115} color={VIO} anchorX="left">{'violet: h = p(1 − p)  (how much the loss curves here: confident rows have small h)'}</Label>
      <Label position={[1.4, 2.0, 0]} size={0.115} color={INK} anchorX="left">{`ΣG = ${sg(G)}   ΣH = ${f2(H)}   (start: p₀ = ${f2(P0)}, F₀ = ${f2(F0C)})`}</Label>
    </group>
  );
}

const CAND_NAMES = ['best cut', 'a middling cut', 'worst cut'];
export function GbmGainMovie() {
  const [ci, setCi] = useState(0);
  const c = CAND_PICK[ci];
  return (
    <Movie3D key={ci} duration={2.4} once onEnd={nextOnEnd(ci, startFirst<typeof ci>([0, 1, 2], 0), setCi)} camera={[0, 0, 10.6]} caption={() => `Candidate cut at size ≤ ${c.th} m²: gain ${f2(c.raw)}`}
      controls={<Pills label="Candidate cut" opts={[0, 1, 2] as number[]} value={ci} set={setCi} name={(v) => `${CAND_NAMES[v]} (${CAND_PICK[v].th} m²)`} />}>
      <GainScene c={c} />
    </Movie3D>
  );
}
function GainScene({ c }: { c: (typeof CAND_PICK)[number] }) {
  const t = useSceneTime(), u = ease(seg(t, 1.0, 2.0)), l = XO.lam;
  const sL = c.GL ** 2 / (c.HL + l), sR = c.GR ** 2 / (c.HR + l), sP = (c.GL + c.GR) ** 2 / (c.HL + c.HR + l);
  return (
    <group>
      <GhBars cut={c.th} scale={0.9} y0={1.35} labels={false} />
      <Label position={[-4.7, -0.2, 0]} size={0.135} color={BLU} anchorX="left">{`left (size ≤ ${c.th}): ${c.nL} houses`}</Label>
      <Label position={[0.3, -0.2, 0]} size={0.135} color={ORG} anchorX="left">{`right: ${c.nR} houses`}</Label>
      {u > 0.01 && <>
        <Readout p={[-4.7, -0.55, 0]} step={0.3} lines={[[`G_L = ${sg(c.GL, 3)}   H_L = ${f3(c.HL)}`, BLU], [`score_L = G_L² / (H_L + λ) = ${f3(sL)}`, BLU], [`leaf w*_L = −G_L / (H_L + λ) = ${sg(leafW(c.GL, c.HL, l), 3)}`, BLU]]} />
        <Readout p={[0.3, -0.55, 0]} step={0.3} lines={[[`G_R = ${sg(c.GR, 3)}   H_R = ${f3(c.HR)}`, ORG], [`score_R = ${f3(sR)}`, ORG], [`leaf w*_R = ${sg(leafW(c.GR, c.HR, l), 3)}`, ORG]]} />
        <Label position={[0, -1.7, 0]} size={0.125} color={INK}>{`parent score (G = ${sg(c.GL + c.GR, 3)}, H = ${f3(c.HL + c.HR)}) = ${f3(sP)}   with λ = ${l}`}</Label>
        <Label position={[0, -2.1, 0]} size={0.15} color={VIO}>{`gain = ½ [ ${f3(sL)} + ${f3(sR)} − ${f3(sP)} ] − γ(= 0) = ${f3(c.raw)}`}</Label>
        <Label position={[0, -2.5, 0]} size={0.1} color="#475569">{c === CAND_PICK[0] ? 'the biggest gain of all the candidate cuts, so XGBoost takes this one' : `smaller than the best cut's ${f3(CAND_PICK[0].raw)}, so it loses`}</Label>
      </>}
    </group>
  );
}

/* ------------------------------------------------------------------ 4 lambda and gamma */
export function GbmLamGamMovie() {
  const [li, setLi] = useState(1), [gi, setGi] = useState(0);
  const lr = LAM_ROWS[li], g = GAMS[gi], net = lr.raw - g;
  return (
    <Movie3D key={`${li}-${gi}`} duration={1.8} once camera={[0, 0, 10.6]} caption={() => `λ = ${LAMS[li]}, γ = ${g}: ${net > 0 ? 'split kept' : 'split pruned'}`}
      controls={<>
        <Pills label="lambda" opts={[0, 1, 2, 3] as number[]} value={li} set={setLi} name={(v) => `λ = ${LAMS[v]}`} />
        <Pills label="gamma" opts={[0, 1, 2] as number[]} value={gi} set={setGi} name={(v) => `γ = ${GAMS[v]}`} />
      </>}>
      <LamGamScene li={li} gi={gi} />
    </Movie3D>
  );
}
function LamGamScene({ li, gi }: { li: number; gi: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.2, 1.3)), lr = LAM_ROWS[li], g = GAMS[gi], net = lr.raw - g;
  const wmax = Math.max(...LAM_ROWS.map((r) => Math.max(Math.abs(r.wL), r.wR))), gmax = Math.max(LAM_ROWS[0].raw, GAMS[2]) * 1.05;
  return (
    <group>
      <Label position={[-2.3, 2.25, 0]} size={0.135} color="#334155">{`leaf weights for the cut at ${BEST2.th} m²`}</Label>
      <Line points={[[-4.6, 0.3, 0], [0, 0.3, 0]]} color={GRY} lineWidth={1} />
      {[['left leaf', lr.wL, BLU, -3.4], ['right leaf', lr.wR, ORG, -1.2]].map(([name, w, col, x]) => {
        const h = ((w as number) / wmax) * 1.7 * u;
        return (
          <group key={name as string}>
            <Rect p={[x as number, 0.3 + h / 2, 0]} w={0.9} h={Math.abs(h)} color={col as string} />
            <Label position={[x as number, 0.3 + h + ((w as number) >= 0 ? 0.2 : -0.2), 0.1]} size={0.13} color={INK}>{sg(w as number, 3)}</Label>
            <Label position={[x as number, -1.35, 0]} size={0.11} color="#334155">{name as string}</Label>
          </group>
        );
      })}
      <Label position={[2.4, 2.25, 0]} size={0.135} color="#334155">gain against the penalty γ</Label>
      <Line points={[[0.6, -0.9, 0], [4.4, -0.9, 0]]} color={GRY} lineWidth={1} />
      <Rect p={[1.5, -0.9 + ((lr.raw / gmax) * 2.6 * u) / 2, 0]} w={0.9} h={(lr.raw / gmax) * 2.6 * u} color={VIO} />
      <Label position={[1.5, -0.9 + (lr.raw / gmax) * 2.6 * u + 0.2, 0.1]} size={0.13} color={INK}>{`gain ${f2(lr.raw)}`}</Label>
      <Rect p={[3.3, -0.9 + ((g / gmax) * 2.6 * u) / 2, 0]} w={0.9} h={(g / gmax) * 2.6 * u} color={RED} />
      <Label position={[3.3, -0.9 + (g / gmax) * 2.6 * u + 0.2, 0.1]} size={0.13} color={INK}>{`γ = ${g}`}</Label>
      <Label position={[0, -1.75, 0]} size={0.135} color={net > 0 ? GRN : RED}>{`gain − γ = ${f2(lr.raw)} − ${g} = ${sg(net)}  →  ${net > 0 ? 'keep the split' : 'prune it: the leaf stays a single leaf'}`}</Label>
      <Label position={[0, -2.15, 0]} size={0.105} color="#475569">{`no split: one leaf with weight ${sg(rawLeaf(lr.raw, li), 3)} instead of ${sg(lr.wL, 3)} / ${sg(lr.wR, 3)}`}</Label>
    </group>
  );
}
const rootW = (lam: number) => leafW(BEST2.GL + BEST2.GR, BEST2.HL + BEST2.HR, lam);
const rawLeaf = (_g: number, li: number) => rootW(LAMS[li]);

/* ------------------------------------------------------------------ 5 histogram split finding */
const HB: Box = { x0: -4.6, y0: -0.55, w: 9.2, h: 2.5, xr: [40, 200], yr: [0, Math.max(...CURVE.map((c) => c.gain)) * 1.12] };
export function GbmHistMovie() {
  const [bi, setBi] = useState(2);
  return (
    <Movie3D key={bi} duration={2.6} once onEnd={nextOnEnd(bi, startFirst<typeof bi>([0, 1, 2, 3, 4], 2), setBi)} camera={[0, 0, 10.6]} caption={() => `${BINS[bi]} bins: ${HIST[bi].evals} cuts tried instead of ${EXACT.length}`}
      controls={<Pills label="Bins" opts={[0, 1, 2, 3, 4] as number[]} value={bi} set={setBi} name={(v) => `${BINS[v]} bins`} />}>
      <HistScene bi={bi} />
    </Movie3D>
  );
}
function HistScene({ bi }: { bi: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.2, 1.4)), h = HIST[bi];
  const cmax = Math.max(...h.counts), edges = [HB.xr[0], ...h.edges, HB.xr[1]];
  return (
    <group>
      <Frame b={HB} title={`gain of every cut on size (${BIG.length} listings, ${UNIQUE_VALUES} distinct sizes)`} />
      <Line points={CURVE.slice(0, Math.max(2, Math.round(CURVE.length * u))).map((c) => at(HB, c.th, c.gain, 0.04))} color={GRY} lineWidth={2} />
      {h.edges.map((e) => <Line key={e} points={[at(HB, e, 0, 0.03), at(HB, e, HB.yr[1], 0.03)]} color="#cbd5e1" lineWidth={1} />)}
      <mesh position={at(HB, EXACT_BEST.th, EXACT_BEST.raw, 0.1)}><sphereGeometry args={[0.1, 14, 14]} /><meshStandardMaterial color={GRN} /></mesh>
      <mesh position={at(HB, h.best.th, h.best.raw, 0.12)} scale={u}><octahedronGeometry args={[0.14]} /><meshStandardMaterial color={ORG} /></mesh>
      {edges.slice(0, -1).map((e, k) => {
        const x0 = at(HB, e, 0)[0], x1 = at(HB, edges[k + 1], 0)[0], hh = (h.counts[k] / cmax) * 0.8 * u;
        return <Rect key={k} p={[(x0 + x1) / 2, -1.55 + hh / 2, 0]} w={Math.max(0.02, x1 - x0 - 0.03)} h={hh} color={k % 2 ? '#93c5fd' : '#60a5fa'} />;
      })}
      <Label position={[-4.6, -1.8, 0]} size={0.09} color="#475569" anchorX="left">{`bar = how many listings fall in each of the ${h.counts.length} bins (equal-count quantile bins)`}</Label>
      <Label position={[-4.6, -2.15, 0]} size={0.12} color={GRN} anchorX="left">{`exact scan: ${EXACT.length} cuts, best at ${f1(EXACT_BEST.th)} m², gain ${Math.round(EXACT_BEST.raw)}`}</Label>
      <Label position={[-4.6, -2.45, 0]} size={0.12} color={ORG} anchorX="left">{`${BINS[bi]} bins: ${h.evals} cuts (${EXACT.length - h.evals} skipped), best at ${f1(h.best.th)} m², gain ${Math.round(h.best.raw)} = ${(h.kept * 100).toFixed(1)}% of the exact gain`}</Label>
    </group>
  );
}

/* ------------------------------------------------------------------ 6 sparsity-aware default direction */
export function GbmSparseMovie() {
  const [dir, setDir] = useState<'left' | 'right'>('left');
  const best = SPARSE.best;
  return (
    <Movie3D key={dir} duration={2.6} once onEnd={nextOnEnd(dir, startFirst<typeof dir>(['left', 'right'], 'left'), setDir)} camera={[0, 0, 10.6]} caption={() => `Missing sizes go ${dir}: gain ${f2(dir === 'left' ? best.gl : best.gr)}${dir === best.dir ? ' (the winner)' : ''}`}
      controls={<Pills label="Default direction" opts={['left', 'right'] as const} value={dir} set={setDir} name={(v) => `missing → ${v}`} />}>
      <SparseScene dir={dir} />
    </Movie3D>
  );
}
function SparseScene({ dir }: { dir: 'left' | 'right' }) {
  const t = useSceneTime(), u = ease(seg(t, 0.4, 1.8)), best = SPARSE.best, P = SPARSE.present, M = SPARSE.miss;
  const cutK = P.filter((r) => r.size <= best.th).length, cx = xi(cutK - 1, P.length, 7.8) + (xi(cutK, P.length, 7.8) - xi(cutK - 1, P.length, 7.8)) / 2;
  const mx = Math.max(...P.map((r) => r.h));
  const g = dir === 'left' ? best.gl : best.gr;
  return (
    <group>
      <Label position={[0, 2.35, 0]} size={0.135} color="#334155">{`${M.length} of ${ROWS2.length} houses have no size recorded; the cut is size ≤ ${best.th} m² on the others`}</Label>
      <Line points={[[cx, -0.9, 0], [cx, 1.1, 0]]} color={INK} lineWidth={2.2} dashed dashSize={0.1} gapSize={0.06} />
      {P.map((r, i) => <mesh key={r.id} position={[xi(i, P.length, 7.8) - 0.4, 0, 0.05]}><sphereGeometry args={[0.08 + (r.h / mx) * 0.12, 14, 14]} /><meshStandardMaterial color={r.g >= 0 ? ORG : BLU} /></mesh>)}
      {P.map((r, i) => <Label key={`l${r.id}`} position={[xi(i, P.length, 7.8) - 0.4, -0.35, 0]} size={0.075} color="#475569">{String(r.size)}</Label>)}
      {M.map((r, i) => {
        const home: Vec3 = [-3.6 + i * 0.5, 1.7, 0.06], dest: Vec3 = [dir === 'left' ? cx - 0.5 - i * 0.28 : cx + 0.5 + i * 0.28, 0.55, 0.06];
        const p: Vec3 = [lerp(home[0], dest[0], u), lerp(home[1], dest[1], u), 0.06];
        return (
          <group key={r.id}>
            <mesh position={p}><octahedronGeometry args={[0.1 + (r.h / mx) * 0.1]} /><meshStandardMaterial color={r.g >= 0 ? ORG : BLU} /></mesh>
            {u < 0.2 && <Label position={[p[0], p[1] + 0.22, 0.1]} size={0.1} color={INK}>?</Label>}
          </group>
        );
      })}
      <Label position={[-4.7, 1.7, 0]} size={0.1} color="#475569" anchorX="left">missing</Label>
      <Label position={[cx - 1.6, -0.75, 0]} size={0.12} color={BLU}>left</Label>
      <Label position={[cx + 1.6, -0.75, 0]} size={0.12} color={ORG}>right</Label>
      <Readout p={[-4.7, -1.25, 0]} lines={[
        [`missing rows add G = ${sg(SPARSE.Gm, 3)}, H = ${f3(SPARSE.Hm)} to whichever side they join`, '#475569'],
        [`missing → left: gain ${f3(best.gl)}`, dir === 'left' ? VIO : '#475569'],
        [`missing → right: gain ${f3(best.gr)}`, dir === 'right' ? VIO : '#475569'],
        [`${dir === best.dir ? 'the better side: stored as this split’s default direction' : 'worse, so XGBoost rejects it'} (chosen: ${best.dir}, gain ${f3(g)} on this pill)`, dir === best.dir ? GRN : RED],
      ]} />
    </group>
  );
}

/* ------------------------------------------------------------------ 7 level-wise vs leaf-wise growth */
function layoutTree(g: Grown, x0: number, x1: number, yTop: number, dy: number) {
  const pos = new Map<number, [number, number]>();
  const leaves: Node[] = [];
  const walk = (n: Node) => { if (n.left && n.right && n.split) { walk(n.left); walk(n.right); } else leaves.push(n); };
  walk(g.root);
  const slot = new Map(leaves.map((l, i) => [l.id, i]));
  const place = (n: Node): number => {
    let x: number;
    if (n.left && n.right && n.split) x = (place(n.left) + place(n.right)) / 2; else x = x0 + ((slot.get(n.id)! + 0.5) / leaves.length) * (x1 - x0);
    pos.set(n.id, [x, yTop - n.depth * dy]);
    return x;
  };
  place(g.root);
  return pos;
}
export function GbmGrowMovie() {
  return <Movie3D duration={9} once camera={[0, 0, 10.6]} caption={() => `Same budget of ${LEAF_BUDGET} leaves: level by level, then best-first`}><GrowScene /></Movie3D>;
}
function TreeDraw({ run, name, color, x0, x1, k }: { run: typeof LEVEL; name: string; color: string; x0: number; x1: number; k: number }) {
  const dy = Math.min(0.62, 2.7 / (run.depth + 0.5)), pos = layoutTree(run.g, x0, x1, 1.55, dy);
  const nodes = run.g.nodes.filter((n) => n.id === 1 || run.g.nodes.some((p) => p.split && p.order <= k && (p.left === n || p.right === n)));
  const lastOrder = k;
  return (
    <group>
      <Label position={[(x0 + x1) / 2, 2.35, 0]} size={0.15} color={color}>{name}</Label>
      {run.g.nodes.filter((p) => p.split && p.order <= k).map((p) => [p.left!, p.right!].map((c) => <Line key={`${p.id}-${c.id}`} points={[[pos.get(p.id)![0], pos.get(p.id)![1] - 0.1, 0], [pos.get(c.id)![0], pos.get(c.id)![1] + 0.1, 0]]} color="#94a3b8" lineWidth={1.4} />))}
      {nodes.map((n) => {
        const [x, y] = pos.get(n.id)!, internal = !!(n.split && n.order <= k), fresh = internal && n.order === lastOrder;
        return (
          <group key={n.id} position={[x, y, 0.05]}>
            {internal
              ? <>
                <mesh><boxGeometry args={[0.62, 0.2, 0.08]} /><meshStandardMaterial color={fresh ? '#fde68a' : '#e0e7ff'} /><Edges color={color} /></mesh>
                <Label position={[0, 0, 0.07]} size={0.075} color={INK}>{`${FEAT_NAMES[n.split!.feat]} ≤ ${n.split!.th}`}</Label>
              </>
              : <>
                <mesh><boxGeometry args={[0.5, 0.5, 0.08]} /><meshStandardMaterial color="#dcfce7" /><Edges color={GRN} /></mesh>
                <Label position={[0, 0.12, 0.07]} size={0.07} color={INK}>{`n=${n.n}`}</Label>
                <Label position={[0, -0.12, 0.07]} size={0.07} color={GRN}>{sg(n.w, 1)}</Label>
              </>}
          </group>
        );
      })}
    </group>
  );
}
function GrowScene() {
  const t = useSceneTime(), steps = LEVEL.steps, k = Math.min(steps, Math.floor(seg(t, 0.5, 7.8) * (steps + 0.99)));
  const kl = Math.min(LEAFW.steps, k);
  return (
    <group>
      <TreeDraw run={LEVEL} name="level-wise (XGBoost default)" color={BLU} x0={-5.4} x1={-0.2} k={k} />
      <TreeDraw run={LEAFW} name="leaf-wise (LightGBM)" color={GRN} x0={0.2} x1={5.4} k={kl} />
      <Label position={[0, -1.5, 0]} size={0.12} color={INK}>{`after ${k} split${k === 1 ? '' : 's'}  (${k + 1} leaves):  training MSE of one tree`}</Label>
      <Label position={[-2.6, -1.9, 0]} size={0.13} color={BLU}>{`level-wise ${f1(LEVEL.train[k])}`}</Label>
      <Label position={[2.6, -1.9, 0]} size={0.13} color={GRN}>{`leaf-wise ${f1(LEAFW.train[kl])}`}</Label>
      <Label position={[0, -2.3, 0]} size={0.1} color="#475569">{`depth reached: level-wise ${LEVEL.depth}, leaf-wise ${LEAFW.depth}   (mean-only start: ${f1(GROW_BASE)})`}</Label>
    </group>
  );
}

/* ------------------------------------------------------------------ 8 GOSS */
export function GbmGossMovie() {
  return <Movie3D duration={4.6} once camera={[0, 0, 10.6]} caption={() => `GOSS: ${GOSS_USED} of ${GOSS_N} rows are used`}><GossScene /></Movie3D>;
}
function GossScene() {
  const t = useSceneTime(), u = ease(seg(t, 0.2, 1.4)), pick = ease(seg(t, 2.0, 3.2));
  const mx = Math.max(...GOSS_ROWS.map((r) => Math.abs(r.g))), step = 0.235, x0 = -4.7;
  const col = (role: string) => (role === 'kept' ? ORG : role === 'sampled' ? VIO : '#cbd5e1');
  return (
    <group>
      <Label position={[0, 2.35, 0]} size={0.135} color="#334155">{`${GOSS_N} rows sorted by |g|: biggest ${Math.round(GOSS_A * 100)}% kept, ${Math.round(GOSS_B * 100)}% of all rows drawn from the rest`}</Label>
      {GOSS_ROWS.map((r, i) => {
        const h = (Math.abs(r.g) / mx) * 2.3 * u, dim = r.role === 'dropped' && pick > 0.5;
        return (
          <group key={r.i} position={[x0 + i * step, -0.6, 0]}>
            <Rect p={[0, h / 2, 0]} w={0.19} h={h} color={pick > 0.05 ? (dim ? '#e2e8f0' : col(r.role)) : BLU} />
            {pick > 0.7 && r.role === 'sampled' && <Label position={[0, h + 0.15, 0.1]} size={0.09} color={VIO}>{`×${GOSS_WEIGHT}`}</Label>}
          </group>
        );
      })}
      <Line points={[[x0 - 0.15, -0.6, 0], [x0 + GOSS_N * step, -0.6, 0]]} color={GRY} lineWidth={1} />
      {pick > 0.7 && <Line points={[[x0 + GOSS_ROWS.filter((r) => r.role === 'kept').length * step - 0.12, -0.7, 0], [x0 + GOSS_ROWS.filter((r) => r.role === 'kept').length * step - 0.12, 1.9, 0]]} color={INK} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />}
      <Label position={[-4.7, -1.1, 0]} size={0.1} color="#475569" anchorX="left">bar height = |g|, one bar per row (largest on the left)</Label>
      {pick > 0.8 && <Readout p={[-4.7, -1.5, 0]} step={0.28} size={0.115} lines={[
        [`kept (orange): ${GOSS_ROWS.filter((r) => r.role === 'kept').length} rows with the biggest |g|, weight 1`, ORG],
        [`sampled (violet): ${GOSS_ROWS.filter((r) => r.role === 'sampled').length} random rows from the other ${GOSS_N - GOSS_ROWS.filter((r) => r.role === 'kept').length}, weight (1 − ${GOSS_A}) / ${GOSS_B} = ${GOSS_WEIGHT}`, VIO],
        [`split at size ≤ ${GOSS_SPLIT.th}: gain ${Math.round(GOSS_FULL.raw)} with all ${GOSS_N} rows, ${Math.round(GOSS_EST.raw)} from ${GOSS_USED}`, INK],
        [`over ${300} redraws, error of the gain estimate: GOSS ${Math.round(GOSS_ERR.goss)}, plain random ${Math.round(GOSS_ERR.uniform)} (same ${GOSS_USED} rows)`, GRN],
      ]} />}
    </group>
  );
}

/* ------------------------------------------------------------------ 9 EFB */
export function GbmEfbMovie() {
  const [after, setAfter] = useState(0);
  return (
    <Movie3D key={after} duration={2.0} once onEnd={nextOnEnd(after, startFirst<typeof after>([0, 1], 0), setAfter)} camera={[0, 0, 10.6]} caption={() => (after ? `${EFB.bundles.length} bundled features carry the same information` : `${EFB_NAMES.length} sparse features, ${EFB_ROWS} rows`)}
      controls={<Pills label="View" opts={[0, 1] as number[]} value={after} set={setAfter} name={(v) => (v ? 'after bundling' : 'before')} />}>
      <EfbScene after={after === 1} />
    </Movie3D>
  );
}
function EfbScene({ after }: { after: boolean }) {
  const t = useSceneTime(), u = ease(seg(t, 0.2, 1.2));
  const cols = after ? EFB.bundles.length : EFB_NAMES.length, X0 = -4.6, cw = 0.8, ry = 0.27;
  const bcol = [BLU, GRN, ORG, VIO];
  return (
    <group>
      <Label position={[-2.0, 2.75, 0]} size={0.135} color="#334155">{after ? 'bundled matrix (value + offset)' : 'sparse feature matrix (0 = absent)'}</Label>
      {(after ? EFB.bundles.map((b, i) => b.map((f) => EFB_NAMES[f]).join(' + ') + ` (${i + 1})`) : EFB_NAMES).map((nm, c) => (
        <Label key={c} position={[X0 + c * (after ? 1.4 : cw) + (after ? 0.5 : 0.15), 1.95 + (!after && c % 2 ? 0.28 : 0), 0]} size={0.075} color={after ? bcol[c] : '#334155'}>{nm}</Label>
      ))}
      {Array.from({ length: EFB_ROWS }, (_, r) => Array.from({ length: cols }, (_, c) => {
        const v = after ? EFB.merged[r][c] : EFB_X[r][c], x = X0 + c * (after ? 1.4 : cw) + (after ? 0.5 : 0.15), y = 1.55 - r * ry, owner = after ? c : EFB.bundles.findIndex((b) => b.includes(c));
        return (
          <group key={`${r}-${c}`} position={[x, y, 0]} scale={u}>
            {v > 0 && <mesh><boxGeometry args={[after ? 0.5 : 0.4, 0.22, 0.05]} /><meshStandardMaterial color={bcol[owner]} transparent opacity={0.85} /></mesh>}
            <Label position={[0, 0, 0.05]} size={0.1} color={v > 0 ? '#ffffff' : '#cbd5e1'}>{v > 0 ? String(v) : '·'}</Label>
          </group>
        );
      }))}
      <Readout p={[0.9, 1.9, 0]} step={0.27} size={0.105} lines={[
        [`non-zero cells: ${EFB.nonzero} of ${EFB_ROWS * EFB_NAMES.length}`, INK],
        ['conflicts (two non-zero in a row):', RED], ...[0, 2, 4, 6].filter((k) => k < EFB.conflictPairs.length).map((k) => [EFB.conflictPairs.slice(k, k + 2).map((c) => `${EFB_NAMES[c.a]}/${EFB_NAMES[c.b]} ×${c.rows.length}`).join(', '), RED] as [string, string]),
        ...EFB.bundles.map((b, i) => [`bundle ${i + 1}: ${b.map((f, k) => `${EFB_NAMES[f]} (+${EFB.offs[i][k]})`).join(', ')}`, bcol[i]] as [string, string]),
        [after ? `${EFB.bundles.length} columns to scan, no information lost` : `${EFB.bundles.length} bundles are enough: exclusive features never overlap`, GRN],
      ]} />
    </group>
  );
}

/* ------------------------------------------------------------------ 10 CatBoost */
const CB: Box = { x0: -4.6, y0: -1.5, w: 4.4, h: 3.5, xr: [30, 140], yr: [30, 140] };
const CCOL = [BLU, GRN, ORG, VIO, RED];
type CatMode = 'naive' | 'ordered' | 'sym';
export function GbmCatMovie() {
  const [mode, setMode] = useState<CatMode>('naive');
  return (
    <Movie3D key={mode} duration={mode === 'sym' ? 4.0 : 9} once onEnd={nextOnEnd(mode, startFirst<typeof mode>(['naive', 'ordered', 'sym'], 'naive'), setMode)} camera={[0, 0, 10.6]} caption={() => (mode === 'naive' ? 'Naive target encoding: every row sees its own price' : mode === 'ordered' ? 'Ordered statistics: every row sees only earlier rows' : 'A symmetric tree: one question per level')}
      controls={<Pills label="CatBoost idea" opts={['naive', 'ordered', 'sym'] as const} value={mode} set={setMode} name={(v) => (v === 'naive' ? 'naive encoding' : v === 'ordered' ? 'ordered statistics' : 'symmetric trees')} />}>
      {mode === 'sym' ? <SymScene /> : <CatScene mode={mode} />}
    </Movie3D>
  );
}
function CatScene({ mode }: { mode: 'naive' | 'ordered' }) {
  const t = useSceneTime(), n = CAT_ROWS.length, k = Math.min(n, Math.floor(seg(t, 0.4, 6.8) * (n + 0.99)));
  const encs = mode === 'naive' ? CAT_ENC.naive : CAT_ENC.ordered.map((o) => o.enc), cur = Math.max(0, k - 1), r = CAT_ROWS[cur], o = CAT_ENC.ordered[cur];
  const cnt = CAT_ROWS.filter((x) => x.cat === r.cat).length;
  const trainC = mode === 'naive' ? CAT_ENC.trainNaive : CAT_ENC.trainOrdered, testC = mode === 'naive' ? CAT_ENC.testNaive : CAT_ENC.testOrdered;
  return (
    <group>
      <Frame b={CB} title="encoded category against the row's own price">
        <Label position={[CB.x0 + CB.w / 2, CB.y0 - 0.3, 0]} size={0.11} color="#475569">price (₹ lakh)</Label>
        <Label position={[CB.x0 - 0.1, CB.y0 + CB.h / 2, 0]} size={0.1} color="#475569" anchorX="right">encoded</Label>
      </Frame>
      <Line points={[at(CB, 30, 30, 0.03), at(CB, 140, 140, 0.03)]} color="#cbd5e1" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
      {CAT_ROWS.slice(0, k).map((row, i) => <mesh key={i} position={at(CB, row.price, encs[i], 0.08)}><sphereGeometry args={[0.075, 12, 12]} /><meshStandardMaterial color={CCOL[row.cat]} /></mesh>)}
      {CATS.map((c, i) => <Label key={c} position={[CB.x0 + 0.1, CB.y0 + CB.h - 0.4 - i * 0.22, 0.1]} size={0.085} color={CCOL[i]} anchorX="left">{`${c} (${CAT_ROWS.filter((x) => x.cat === i).length})`}</Label>)}
      <Readout p={[0.2, 1.85, 0]} step={0.29} size={0.112} lines={[
        [`row ${r.k} of ${n}: ${CATS[r.cat]}, price ₹${r.price} L`, CCOL[r.cat]],
        ...(mode === 'naive'
          ? [[`encoding = mean of all ${cnt} ${CATS[r.cat]} prices = ${f1(CAT_ENC.naive[cur])}`, INK], [cnt === 1 ? 'only one row: the encoding IS its own price' : 'its own price is inside that mean', cnt === 1 ? RED : '#475569']] as [string, string][]
          : [[`earlier ${CATS[r.cat]} rows: ${o.before === 0 ? 'none' : o.prices.join(', ')}`, INK], [`(sum ${o.sum} + prior ${f1(CAT_PRIOR)}) / (${o.before} + 1) = ${f1(o.enc)}`, INK], ['its own price is never used', GRN]] as [string, string][]),
      ]} />
      {k === n && <Readout p={[0.2, -0.6, 0]} step={0.29} size={0.112} lines={[
        [`correlation of encoding with price, training rows: ${f2(trainC)}`, mode === 'naive' ? RED : GRN],
        [`on ${CAT_TEST.length} new houses (full-data encoding): ${f2(testC)}`, INK],
        [mode === 'naive' ? `gap ${f2(trainC - testC)}: the model learns a shortcut that fails later` : `gap ${f2(trainC - testC)} against ${f2(CAT_ENC.trainNaive - CAT_ENC.testNaive)} for naive encoding`, mode === 'naive' ? RED : GRN],
      ]} />}
    </group>
  );
}
function SymScene() {
  const t = useSceneTime(), n = SYM.levels.length, shown = Math.min(n, Math.floor(seg(t, 0.3, 2.4) * (n + 0.99))), leafIn = ease(seg(t, 2.4, 3.2));
  const nl = SYM.leaves.length, lx = (i: number) => -4.3 + (i + 0.5) * (4.9 / nl);
  const mxw = Math.max(...SYM.leaves.map((l) => Math.abs(l.w)));
  return (
    <group>
      <Label position={[-1.9, 2.35, 0]} size={0.14} color={ORG}>{`symmetric tree, depth ${n}: the SAME question on every node of a level`}</Label>
      {SYM.levels.slice(0, shown).map((l, d) => (
        <group key={d} position={[-1.9, 1.7 - d * 0.55, 0]}>
          <mesh><boxGeometry args={[4.9, 0.36, 0.05]} /><meshStandardMaterial color="#ffedd5" /><Edges color={ORG} /></mesh>
          <Label position={[0, 0, 0.06]} size={0.12} color={INK}>{`level ${d + 1}: ${FEAT_NAMES[l.feat]} ≤ ${l.th} ?   (yes = 1, no = 0)`}</Label>
        </group>
      ))}
      {shown >= n && SYM.leaves.map((l, i) => {
        const h = (Math.abs(l.w) / mxw) * 1.0 * leafIn, hit = i === SYM.newLeaf;
        return (
          <group key={i} position={[lx(i), -0.55, 0]}>
            <Rect p={[0, (l.w >= 0 ? 1 : -1) * h / 2, 0]} w={0.42} h={h} color={hit ? ORG : l.n ? '#93c5fd' : '#e2e8f0'} />
            <Label position={[0, -1.15, 0]} size={0.085} color="#334155">{(i >>> 0).toString(2).padStart(n, '0')}</Label>
            <Label position={[0, -1.35, 0]} size={0.075} color="#64748b">{`n=${l.n}`}</Label>
            <Label position={[0, l.w >= 0 ? h + 0.15 : -h - 0.15, 0.1]} size={0.08} color={INK}>{sg(l.w, 1)}</Label>
          </group>
        );
      })}
      <Readout p={[0.9, 1.9, 0]} step={0.28} size={0.108} lines={[
        [`${SYM.leaves.length} leaves = a table of ${SYM.leaves.length} numbers`, INK],
        [`a new house (${SYM.newX[0]} m², ${SYM.newX[1]} yr):`, INK],
        [`answers ${SYM.bits.join('')} → leaf ${SYM.newLeaf}: ${sg(SYM.leaves[SYM.newLeaf].w, 1)}`, ORG],
        ['no branching at predict time, just a lookup', '#475569'],
        [`training MSE ${f1(SYM.loss)}, validation ${f1(SYM.lossVal)}`, INK],
        [`level-wise tree, same ${LEAF_BUDGET} leaves: ${f1(LEVEL.train[LEVEL.steps])} / ${f1(LEVEL.val[LEVEL.steps])}`, BLU],
        ['the restriction costs some fit and', '#475569'],
        ['buys a simpler, steadier model', '#475569'],
      ]} />
    </group>
  );
}

/* ------------------------------------------------------------------ 11 hyperparameter knob */
const PB: Box = { ...B, x0: -4.9, w: 4.3 };
const LB: Box = { x0: 0.5, y0: -1.7, w: 4.2, h: 3.3, xr: [0, HP_ROUNDS], yr: [0, Math.max(...HP_DEPTHS.map((d) => hpGet(d, 0).train[0])) * 0.25] };
export function GbmKnobMovie() {
  const [di, setDi] = useState(1), [li, setLi] = useState(1);
  const r = hpGet(HP_DEPTHS[di], HP_LAMS[li]);
  return (
    <Movie3D key={`${di}-${li}`} duration={1.6} once camera={[0, 0, 10.6]} caption={() => `max_depth ${r.depth}, reg_lambda ${r.lam}: best validation at round ${r.best}`}
      controls={<>
        <Pills label="max_depth" opts={[0, 1, 2] as number[]} value={di} set={setDi} name={(v) => `max_depth = ${HP_DEPTHS[v]}`} />
        <Pills label="reg_lambda" opts={[0, 1, 2] as number[]} value={li} set={setLi} name={(v) => `reg_lambda = ${HP_LAMS[v]}`} />
      </>}>
      <KnobScene di={di} li={li} />
    </Movie3D>
  );
}
function KnobScene({ di, li }: { di: number; li: number }) {
  const t = useSceneTime(), grow = ease(seg(t, 0.2, 1.4)), r = hpGet(HP_DEPTHS[di], HP_LAMS[li]);
  const m = r.best;
  return (
    <group>
      <Frame b={PB} title={`model after ${m} rounds (best)`}>
        <Label position={[PB.x0 + PB.w / 2, PB.y0 - 0.32, 0]} size={0.11} color="#475569">size (m²)</Label>
      </Frame>
      <Line points={SIZES.map((s) => at(PB, s, lerp(PLAIN_F0, r.f(m, s), grow), 0.04))} color={VIO} lineWidth={3} />
      {LTRAIN.map((h) => <mesh key={h.id} position={at(PB, h.size, h.price, 0.05)}><sphereGeometry args={[0.065, 12, 12]} /><meshStandardMaterial color="#334155" /></mesh>)}
      {LVAL.map((h) => <mesh key={h.id} position={at(PB, h.size, h.price, 0.05)}><octahedronGeometry args={[0.1]} /><meshStandardMaterial color="#d97706" /></mesh>)}
      <Frame b={LB} title="error against rounds (blue train, orange validation)">
        <Label position={[LB.x0 + LB.w / 2, LB.y0 - 0.32, 0]} size={0.11} color="#475569">boosting rounds</Label>
      </Frame>
      <Line points={r.train.map((v, k) => at(LB, k, v, 0.04))} color={BLU} lineWidth={2.2} />
      <Line points={r.val.map((v, k) => at(LB, k, v, 0.04))} color={ORG} lineWidth={2.2} />
      <Line points={[at(LB, r.best, 0, 0.05), at(LB, r.best, LB.yr[1], 0.05)]} color={GRN} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[0.6, 2.8, 0]} size={0.115} color={INK} anchorX="left">{`η = ${HP_ETA}: round ${r.best}: train MSE ${f1(r.train[r.best])}, validation ${f1(r.val[r.best])}, test ${f1(r.test[r.best])}`}</Label>
      <Label position={[0.6, -2.5, 0]} size={0.1} color="#475569" anchorX="left">{`at round ${HP_ROUNDS} instead: train ${f1(r.train[HP_ROUNDS])}, validation ${f1(r.val[HP_ROUNDS])}`}</Label>
    </group>
  );
}

