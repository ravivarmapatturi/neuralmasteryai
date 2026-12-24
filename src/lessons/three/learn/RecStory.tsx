/**
 * Recommender systems as ONE continuous story (recStoryData.ts), like KnnStory / PcaStory.
 * The running picture is a 3-D grid: people along the depth, dishes across, bar height = rating.
 *  0 ratings appear → 1 some are held out → 2 the "most popular" baseline guesses them → 3 the finished model fills every cell
 * Plus stand-alone movies: content-based scores, user-user similarity, the worked user-based prediction, the item-item
 * heat grid, matrix factorisation training (grid + factor space + error curve), regularisation, implicit feedback,
 * ranking metrics per model, cold start, and the retrieval → ranking funnel.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, Frame, Pills, Poly, type Box } from './ml1Plot';
import {
  CATALOGUE, CLICK_TRAIN, COLD, COLD_ITEM, COLD_USER, CONTENT_GRID, EX, EX_ALL, EX_NB, EX_PRED, FEATURE_NAMES, FOCUS, FOCUS_RANK,
  GROUP_COL, IMEAN, IMPLICIT, ICF_EX, ITEM_SIM, ITEMS, K_RANK, LAMBDAS, MF_EPOCHS, MF_FINAL, MF_HIST, MODEL_KEYS,
  MODEL_NAMES, MODELS, NEG_SAMPLE_DEMO, NI, NU, POP, R, REG_RUNS, SIM_PICKS, TEST, TRAIN, TRUE, UMEAN, metricsFor, modelOf, profileOf, rankFor, scoreOf,
  type ModelKey,
} from './recStoryData';

const INK = '#0f172a', GREY = '#94a3b8', AMB = '#f59e0b', VIO = '#7c3aed', POS = '#16a34a', NEG = '#dc2626', BLUE = '#2563eb', ORG = '#ea580c';
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const hex = (c: string) => new Color(c);
const mixCol = (a: string, b: string, u: number) => `#${hex(a).lerp(hex(b), Math.max(0, Math.min(1, u))).getHexString()}`;
const ratingCol = (v: number) => mixCol('#bfdbfe', '#1e3a8a', (v - 1) / 4);
const ghostCol = (v: number) => mixCol('#fed7aa', '#c2410c', (v - 1) / 4);
const who = (u: number) => `person ${u + 1}`;

const Readout = ({ lines, p = [-5.7, -0.2, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
);

/* ---------- the shared 3-D rating grid ---------- */
type CellView = { h?: number; color?: string; op?: number; tile?: string; ring?: string; mark?: { h: number; color: string } } | null;
const DX = 0.44, DZ = 0.34, HU = 0.26;
const gx = (i: number) => (i - (NI - 1) / 2) * DX, gz = (u: number) => (u - (NU - 1) / 2) * DZ;
function Grid3({ cell, pos = [0, 0, 0], scale = 1, rowHl, letters = true }: { cell: (u: number, i: number) => CellView; pos?: Vec3; scale?: number; rowHl?: number; letters?: boolean }) {
  return (
    <group position={pos} scale={scale}>
      <mesh position={[0, -0.02, 0]}><boxGeometry args={[NI * DX + 0.1, 0.03, NU * DZ + 0.1]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
      {rowHl !== undefined && <mesh position={[0, 0.0, gz(rowHl)]}><boxGeometry args={[NI * DX + 0.1, 0.02, DZ]} /><meshStandardMaterial color="#fde68a" /></mesh>}
      {Array.from({ length: NU }, (_, u) => Array.from({ length: NI }, (_, i) => {
        const c = cell(u, i), h = (c?.h ?? 0) * HU;
        return (
          <group key={`${u}-${i}`} position={[gx(i), 0, gz(u)]}>
            <mesh position={[0, 0.02, 0]}><boxGeometry args={[DX * 0.86, 0.03, DZ * 0.8]} /><meshStandardMaterial color={c?.tile ?? '#e2e8f0'} /></mesh>
            {h > 0.01 && <mesh position={[0, 0.03 + h / 2, 0]}><boxGeometry args={[DX * 0.74, h, DZ * 0.62]} /><meshStandardMaterial color={c?.color ?? BLUE} transparent={(c?.op ?? 1) < 1} opacity={c?.op ?? 1} /></mesh>}
            {c?.mark && <mesh position={[0, 0.03 + c.mark.h * HU, 0]}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color={c.mark.color} /></mesh>}
            {c?.ring && <mesh position={[0, 0.06 + h, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.17, 0.025, 8, 24]} /><meshBasicMaterial color={c.ring} /></mesh>}
          </group>
        );
      }))}
      {letters && ITEMS.map((it) => <Label key={it.id} position={[gx(it.id), 0.02, (NU * DZ) / 2 + 0.28]} size={0.1} color={GROUP_COL[it.group]}>{it.letter}</Label>)}
      {letters && Array.from({ length: NU }, (_, u) => <Label key={u} position={[-(NI * DX) / 2 - 0.26, 0.02, gz(u)]} size={0.09} color={u === rowHl ? '#b45309' : '#64748b'}>{String(u + 1)}</Label>)}
    </group>
  );
}
const GRID_POS: Vec3 = [1.6, -0.9, 0];
const CAM: Vec3 = [0, 4.6, 9.4];

/* ---------- the continuous story ---------- */
const CAPS = ['Ratings: 10 people, 12 dishes, bar height = stars', 'Hold some ratings back to test with', 'The "most popular" guess for each held-out cell', 'The finished model fills every empty cell'];
const DUR = [4.0, 3.0, 4.0, 5.0];
const testKey = new Set(TEST.map((c) => c.u * NI + c.i));

function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const topUnseen = FOCUS_RANK.list.slice(0, K_RANK);
  const cell = (u: number, i: number): CellView => {
    const isTest = testKey.has(u * NI + i), known = R[u][i] !== null;
    if (phase === 0) {
      if (!known && !isTest) return null;
      const g = ease(seg(t, 0.2 + (u + i) * 0.07, 1.0 + (u + i) * 0.07));
      return { h: TRUE[u][i] * g, color: ratingCol(TRUE[u][i]) };
    }
    if (phase === 1) {
      if (known) return { h: TRUE[u][i], color: ratingCol(TRUE[u][i]) };
      if (!isTest) return null;
      const k = ease(seg(t, 0.4, 1.6));
      return { h: TRUE[u][i] * (1 - k), color: ratingCol(TRUE[u][i]), tile: k > 0.1 ? AMB : undefined };
    }
    if (phase === 2) {
      if (known) return { h: TRUE[u][i], color: ratingCol(TRUE[u][i]), op: 0.55 };
      if (!isTest) return null;
      const k = ease(seg(t, 0.4, 2.0));
      return { h: IMEAN[i] * k, color: ghostCol(IMEAN[i]), op: 0.85, tile: AMB, mark: { h: TRUE[u][i], color: INK } };
    }
    const k = ease(seg(t, 0.3, 2.6));
    if (known) return { h: TRUE[u][i], color: ratingCol(TRUE[u][i]) };
    const unseenTop = u === FOCUS && topUnseen.includes(i);
    return { h: MF_FINAL.grid[u][i] * k, color: ghostCol(MF_FINAL.grid[u][i]), op: 0.8, ring: unseenTop && k > 0.9 ? VIO : undefined };
  };
  const err = POP.errors;
  const lines: [string, string][] = phase === 0
    ? [[`${NU} people × ${NI} dishes = ${NU * NI} cells`, INK], [`rated: ${TRAIN.length + TEST.length}`, BLUE], [`empty: ${NU * NI - TRAIN.length - TEST.length}`, '#64748b'], ['darker bar = more stars', '#64748b']]
    : phase === 1
      ? [[`training ratings: ${TRAIN.length}`, BLUE], [`held out for testing: ${TEST.length}`, '#b45309'], [`still empty to the model: ${NU * NI - TRAIN.length}`, '#64748b']]
      : phase === 2
        ? [['orange bar = guess: dish average', ORG], ['black dot = the true rating', INK], [`error (RMSE), global average: ${f2(POP.rmseGlobal)}`, INK], [`error (RMSE), dish average: ${f2(POP.rmseItem)}`, '#b45309'], [`worst miss: ${f1(Math.max(...err.map((e) => Math.abs(e.err))))} stars`, NEG]]
        : [['blue: ratings we had', BLUE], ['orange: model fills the rest', ORG], [`held-out error (RMSE): ${f2(MF_FINAL.test)}`, '#b45309'], [`${who(FOCUS)}: purple rings = top ${K_RANK} unseen`, VIO]];
  return (
    <group>
      <Grid3 cell={cell} pos={GRID_POS} rowHl={phase === 3 ? FOCUS : undefined} />
      <Label position={[GRID_POS[0] + 0.0, GRID_POS[1] + 2.1, 0]} size={0.12} color="#475569">dishes A to L across · people 1 to 10 front to back</Label>
      <Readout lines={lines} p={[-5.7, 1.5, 0]} />
    </group>
  );
}
export function RecStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={CAM} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- content-based ---------- */
const IX = (i: number) => -1.2 + i * 0.5;
const FEAT_COL = ['#dc2626', '#ec4899', '#94a3b8'];
function ContentScene() {
  const t = useSceneTime(), grow = ease(seg(t, 0.3, 1.6));
  const prof = profileOf(FOCUS), seen = (i: number) => R[FOCUS][i] !== null;
  const unseen = ITEMS.filter((it) => !seen(it.id)).sort((a, b) => CONTENT_GRID[FOCUS][b.id] - CONTENT_GRID[FOCUS][a.id]);
  const top = unseen.slice(0, K_RANK), hits = top.filter((it) => TRUE[FOCUS][it.id] >= 4).length;
  return (
    <group>
      <Label position={[1.6, 2.35, 0]} size={0.12} color="#334155">{`cosine of each dish with ${who(FOCUS)}'s profile (grey = already rated)`}</Label>
      <Line points={[[IX(0) - 0.3, 0.6, 0], [IX(NI - 1) + 0.3, 0.6, 0]]} color="#64748b" lineWidth={1.2} />
      {ITEMS.map((it) => {
        const c = CONTENT_GRID[FOCUS][it.id];
        return <Bar3 key={it.id} x={IX(it.id)} y0={0.6} h={c * 1.2 * grow} w={0.3} color={seen(it.id) ? '#cbd5e1' : c > 0 ? POS : NEG} top={grow > 0.8 ? f2(c) : undefined} />;
      })}
      <Label position={[1.6, -0.75, 0]} size={0.12} color="#334155">what the catalogue says about each dish</Label>
      {ITEMS.map((it) => it.f.map((v, k) => <mesh key={`${it.id}-${k}`} position={[IX(it.id) + (k - 1) * 0.14, -2.1 + (v * 1.2 * grow) / 2, 0]}><boxGeometry args={[0.12, Math.max(0.02, v * 1.2 * grow), 0.12]} /><meshStandardMaterial color={FEAT_COL[k]} /></mesh>))}
      {ITEMS.map((it) => <Label key={it.id} position={[IX(it.id), -2.35, 0]} size={0.11} color={GROUP_COL[it.group]}>{it.letter}</Label>)}
      <Readout lines={[
        [`${who(FOCUS)}'s profile`, INK],
        [`${FEATURE_NAMES.map((n, k) => `${n} ${prof[k] >= 0 ? '+' : ''}${f2(prof[k])}`).join(' · ')}`, VIO],
        ['bars: spicy · sweet · rich', '#64748b'],
        [`best unseen: ${top.map((x) => x.letter).join(', ')}`, INK],
        [`loved by this person: ${hits} of ${K_RANK}`, hits >= 2 ? POS : '#b45309'],
      ]} p={[-5.7, 1.6, 0]} />
    </group>
  );
}
export const ContentMovie = () => <Movie3D duration={3.2} once camera={[0, 0, 10.6]} caption={() => 'Profile = weighted average of what they liked; score = cosine with each dish'}><ContentScene /></Movie3D>;

/* ---------- user-user similarity ---------- */
function SimScene({ idx }: { idx: number }) {
  const t = useSceneTime(), grow = ease(seg(t, 0.3, 1.4)), pick = SIM_PICKS[idx];
  const base = -1.6, S = 0.55;
  const verdict = pick.pearson > 0.5 ? 'similar taste' : pick.pearson < -0.2 ? 'opposite taste' : 'little in common';
  return (
    <group>
      {pick.rows.map((row, j) => {
        const x = -0.6 + j * 1.1;
        return (
          <group key={row.i}>
            <Bar3 x={x - 0.2} y0={base} h={row.ru * S * grow} w={0.32} color={BLUE} top={grow > 0.8 ? String(row.ru) : undefined} />
            <Bar3 x={x + 0.2} y0={base} h={row.rv * S * grow} w={0.32} color={ORG} top={grow > 0.8 ? String(row.rv) : undefined} />
            <Label position={[x, base - 0.28, 0]} size={0.13} color={GROUP_COL[ITEMS[row.i].group]}>{ITEMS[row.i].letter}</Label>
          </group>
        );
      })}
      <Line points={[[-1.2, base, 0], [-0.6 + pick.rows.length * 1.1, base, 0]]} color="#64748b" lineWidth={1.2} />
      <Line points={[[-1.2, base + UMEAN[EX.u] * S, 0], [-0.6 + pick.rows.length * 1.1, base + UMEAN[EX.u] * S, 0]]} color={BLUE} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.08} />
      <Line points={[[-1.2, base + UMEAN[pick.v] * S, 0], [-0.6 + pick.rows.length * 1.1, base + UMEAN[pick.v] * S, 0]]} color={ORG} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.08} />
      <Label position={[2.4, 1.2, 0]} size={0.12} color="#334155">dishes both people rated (dashed lines = each person's average)</Label>
      <Readout lines={[
        [`blue: ${who(EX.u)} · average ${f2(UMEAN[EX.u])}`, BLUE],
        [`orange: ${who(pick.v)} · average ${f2(UMEAN[pick.v])}`, ORG],
        [`dishes both rated: ${pick.co}`, INK],
        [`cosine (raw stars): ${f2(pick.cos)}`, '#475569'],
        [`Pearson (centred): ${f2(pick.pearson)}`, VIO],
        [`→ ${verdict}`, pick.pearson > 0.5 ? POS : pick.pearson < -0.2 ? NEG : '#64748b'],
      ]} p={[-5.7, 1.6, 0]} />
    </group>
  );
}
export function SimMovie() {
  const [idx, setIdx] = useState(0);
  return (
    <Movie3D key={idx} duration={2.0} once onEnd={nextOnEnd(idx, startFirst<typeof idx>(SIM_PICKS.map((_, k) => k), 0), setIdx)} camera={[0, 0, 10.6]} caption={() => `${who(EX.u)} against ${who(SIM_PICKS[idx].v)}, on the dishes both rated`}
      controls={<Pills label="Compare with" opts={SIM_PICKS.map((_, k) => k)} value={idx} set={setIdx} name={(k) => `${who(SIM_PICKS[k].v)} (Pearson ${f2(SIM_PICKS[k].pearson)})`} />}>
      <SimScene idx={idx} />
    </Movie3D>
  );
}

/* ---------- the worked user-based prediction ---------- */
function PredictScene() {
  const t = useSceneTime();
  const rated = EX_ALL.filter((s) => R[s.v][EX.i] !== null).sort((a, b) => b.pearson - a.pearson || a.v - b.v);
  const nbIds = EX_NB.map((n) => n.v);
  const a = ease(seg(t, 0.2, 1.4)), b = ease(seg(t, 1.8, 3.2)), c = ease(seg(t, 3.6, 4.8));
  const topY = 0.7, botY = -1.4, X = (k: number) => -1.2 + k * 0.62;
  return (
    <group>
      <Label position={[1.6, 2.3, 0]} size={0.12} color="#334155">{`similarity (Pearson) to ${who(EX.u)}, for people who rated dish ${ITEMS[EX.i].letter}`}</Label>
      <Line points={[[X(0) - 0.3, topY, 0], [X(Math.max(rated.length, 6)) - 0.3, topY, 0]]} color="#64748b" lineWidth={1.2} />
      {rated.map((s, k) => <Bar3 key={s.v} x={X(k)} y0={topY} h={s.pearson * 1.3 * a} w={0.34} color={nbIds.includes(s.v) ? VIO : '#cbd5e1'} top={a > 0.8 ? f2(s.pearson) : undefined} />)}
      {rated.map((s, k) => <Label key={s.v} position={[X(k), topY - 0.22, 0]} size={0.1} color={nbIds.includes(s.v) ? VIO : '#64748b'}>{`P${s.v + 1}`}</Label>)}
      <Label position={[1.6, -2.75, 0]} size={0.12} color="#334155">{`the ${EX_NB.length} nearest raters: how far above or below their own average they rated it`}</Label>
      <Line points={[[X(0) - 0.5, botY, 0], [X(Math.max(EX_NB.length - 1, 0) * 3) + 0.5, botY, 0]]} color="#64748b" lineWidth={1.2} />
      {EX_NB.map((n, k) => {
        const dev = n.r - UMEAN[n.v], x = X(k * 3);
        return (
          <group key={n.v}>
            <Bar3 x={x} y0={botY} h={dev * 0.3 * b} w={0.4} color={dev >= 0 ? POS : NEG} />
            {b > 0.8 && <Label position={[x, botY + 0.95, 0]} size={0.11} color={dev >= 0 ? POS : NEG}>{`${dev >= 0 ? '+' : ''}${f2(dev)}`}</Label>}
            <Label position={[x, botY - 1.0, 0]} size={0.1} color="#475569">{`P${n.v + 1}: ${n.r} vs ${f1(UMEAN[n.v])}`}</Label>
          </group>
        );
      })}
      <Bar3 x={3.4} y0={botY - 0.7} h={(EX_PRED.pred - 1) * 0.3 * c} w={0.4} color={ORG} top={c > 0.8 ? f2(EX_PRED.pred) : undefined} />
      <Bar3 x={4.6} y0={botY - 0.7} h={(EX.truth - 1) * 0.3 * c} w={0.4} color={INK} top={c > 0.8 ? String(EX.truth) : undefined} />
      <Label position={[3.4, botY - 1.0, 0]} size={0.1} color={ORG}>predicted</Label>
      <Label position={[4.6, botY - 1.0, 0]} size={0.1} color={INK}>true</Label>
      <Readout lines={[
        [`predict ${who(EX.u)}, dish ${ITEMS[EX.i].letter}`, INK],
        [`their average: ${f2(UMEAN[EX.u])}`, BLUE],
        [`weights: ${EX_NB.map((n) => f2(n.pearson)).join(', ')}`, VIO],
        [`Σ w × deviation = ${f2(EX_PRED.num)}`, '#475569'],
        [`Σ |w| = ${f2(EX_PRED.den)}`, '#475569'],
        [`${f2(UMEAN[EX.u])} + ${f2(EX_PRED.delta)} = ${f2(EX_PRED.pred)} stars`, ORG],
      ]} p={[-5.7, 1.8, 0]} />
    </group>
  );
}
export const PredictMovie = () => <Movie3D duration={5.6} once camera={[0, 0, 10.6]} caption={() => 'Pick the nearest raters, average how they deviated from their own mean'}><PredictScene /></Movie3D>;

/* ---------- item-based: the similarity heat grid ---------- */
const HX = (b: number) => -1.5 + b * 0.4, HY = (a: number) => 1.85 - a * 0.33;
const divCol = (s: number) => (s >= 0 ? mixCol('#f8fafc', '#ea580c', s) : mixCol('#f8fafc', '#2563eb', -s));
function ItemScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 2.0));
  const nbJ = ICF_EX.nb.map((n) => n.j);
  return (
    <group>
      {ITEMS.map((it) => <Label key={`c${it.id}`} position={[HX(it.id), 2.15, 0]} size={0.1} color={GROUP_COL[it.group]}>{it.letter}</Label>)}
      {ITEMS.map((it) => <Label key={`r${it.id}`} position={[HX(0) - 0.4, HY(it.id), 0]} size={0.1} color={GROUP_COL[it.group]}>{it.letter}</Label>)}
      {ITEM_SIM.map((row, a) => row.map((s, b2) => {
        const delay = (a + b2) / (2 * NI), show = ease(seg(g, delay * 0.6, delay * 0.6 + 0.4));
        return <mesh key={`${a}-${b2}`} position={[HX(b2), HY(a), 0]} scale={[show, show, 1]}><boxGeometry args={[0.36, 0.29, 0.04]} /><meshStandardMaterial color={a === b2 ? '#e2e8f0' : divCol(s)} /></mesh>;
      }))}
      <mesh position={[(HX(0) + HX(NI - 1)) / 2, HY(EX.i), 0.05]}><boxGeometry args={[NI * 0.4 + 0.04, 0.33, 0.01]} /><meshBasicMaterial color={VIO} transparent opacity={0.35} /></mesh>
      {nbJ.map((j) => <mesh key={j} position={[HX(j), HY(EX.i), 0.08]}><torusGeometry args={[0.17, 0.025, 8, 24]} /><meshBasicMaterial color={INK} /></mesh>)}
      {ITEMS.filter((it) => R[EX.u][it.id] !== null).map((it) => <mesh key={`k${it.id}`} position={[HX(it.id), HY(NI - 1) - 0.32, 0]}><sphereGeometry args={[0.06, 10, 8]} /><meshStandardMaterial color={BLUE} /></mesh>)}
      <Label position={[HX(5), HY(NI - 1) - 0.55, 0]} size={0.1} color={BLUE}>{`blue dots: dishes ${who(EX.u)} has rated`}</Label>
      <Readout lines={[
        ['orange = liked by the same people', ORG],
        ['blue = liked by different people', BLUE],
        [`dish ${ITEMS[EX.i].letter} row, ringed:`, VIO],
        [`${who(EX.u)} rated these similar dishes`, INK],
        ...ICF_EX.nb.map((n) => [`${ITEMS[n.j].letter}: ${R[EX.u][n.j]} stars × sim ${f2(n.s)}`, '#475569'] as [string, string]),
        [`prediction ${f2(ICF_EX.pred)} (true ${EX.truth})`, ORG],
        [`same-group nearest dish: ${ITEMS.filter((it) => { let bs = -9, bb = -1; ITEM_SIM[it.id].forEach((s, j) => { if (j !== it.id && s > bs) { bs = s; bb = j; } }); return ITEMS[bb].group === it.group; }).length} of ${NI}`, POS],
      ]} p={[-5.7, 1.8, 0]} />
    </group>
  );
}
export const ItemMovie = () => <Movie3D duration={3.0} once camera={[0, 0, 10.6]} caption={() => 'Item-item similarity: which dishes the same people rate the same way'}><ItemScene /></Movie3D>;

/* ---------- matrix factorisation, epoch by epoch ---------- */
const FB: Box = { x0: 1.5, y0: -0.8, w: 3.2, h: 3.0, xr: [-1.8, 1.8], yr: [-1.8, 1.8] };
const CB: Box = { x0: -4.0, y0: -3.2, w: 3.4, h: 1.0, xr: [0, MF_EPOCHS], yr: [0, 1.8] };
function MfScene() {
  const t = useSceneTime(), e = Math.round(MF_EPOCHS * Math.pow(seg(t, 0.4, 7.0), 1.6)), h = MF_HIST[e];
  const trainKey = new Set(TRAIN.map((c) => c.u * NI + c.i));
  const cell = (u: number, i: number): CellView => ({ h: h.grid[u][i], color: trainKey.has(u * NI + i) ? ratingCol(h.grid[u][i]) : ghostCol(h.grid[u][i]), op: trainKey.has(u * NI + i) ? 1 : 0.85 });
  const upto = MF_HIST.slice(0, e + 1);
  return (
    <group>
      <Label position={[-2.0, 1.45, 0]} size={0.12} color="#334155">predicted ratings, every cell (blue = trained on)</Label>
      <Grid3 cell={cell} pos={[-2.1, -0.15, 0]} scale={0.62} />
      <Frame b={FB} title="factor space: 2 numbers per person and dish" />
      {ITEMS.map((it) => <group key={it.id}><mesh position={at(FB, h.Q[it.id][0], h.Q[it.id][1], 0.05)}><sphereGeometry args={[0.08, 12, 10]} /><meshStandardMaterial color={GROUP_COL[it.group]} /></mesh><Label position={at(FB, h.Q[it.id][0], h.Q[it.id][1] + 0.2, 0.06)} size={0.09} color={GROUP_COL[it.group]}>{it.letter}</Label></group>)}
      {h.P.map((p, u) => <group key={u}><mesh position={at(FB, p[0], p[1], 0.05)} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.11, 0.11, 0.05]} /><meshStandardMaterial color={INK} /></mesh><Label position={at(FB, p[0], p[1] - 0.2, 0.06)} size={0.085} color="#475569">{String(u + 1)}</Label></group>)}
      <Frame b={CB} title="error (RMSE) per epoch" />
      {upto.length > 1 && <Poly b={CB} xy={upto.map((x) => [x.epoch, x.train])} color={BLUE} />}
      {upto.length > 1 && <Poly b={CB} xy={upto.map((x) => [x.epoch, x.test])} color={ORG} />}
      <Readout lines={[[`epoch ${e} of ${MF_EPOCHS}`, INK], [`train ${f2(h.train)}`, BLUE], [`held-out ${f2(h.test)}`, ORG], ['letters = dishes · numbers = people', '#64748b']]} p={[1.5, -1.15, 0]} />
    </group>
  );
}
export const MfMovie = () => <Movie3D duration={7.8} once camera={CAM} fit={5.1} caption={() => 'Training: the grid fills in, and similar dishes drift together in factor space'}><MfScene /></Movie3D>;

/* ---------- regularisation ---------- */
const RB: Box = { x0: 0.2, y0: -1.9, w: 5.0, h: 3.7, xr: [0, MF_EPOCHS], yr: [0, 1.8] };
function RegScene({ lam }: { lam: number }) {
  const t = useSceneTime(), run = REG_RUNS.find((r) => r.lambda === lam)!, n = Math.round(seg(t, 0.2, 2.6) * MF_EPOCHS), part = run.hist.slice(0, n + 1);
  return (
    <group>
      <Frame b={RB} title="error per epoch: training (blue) and held-out (orange)" xl="epoch" yl="RMSE" />
      <Poly b={RB} xy={[[0, POP.rmseItem], [MF_EPOCHS, POP.rmseItem]]} color={GREY} width={1.4} />
      <Label position={at(RB, MF_EPOCHS * 0.75, POP.rmseItem + 0.1)} size={0.1} color="#64748b">{`dish-average baseline ${f2(POP.rmseItem)}`}</Label>
      {part.length > 1 && <Poly b={RB} xy={part.map((x) => [x.epoch, x.train])} color={BLUE} />}
      {part.length > 1 && <Poly b={RB} xy={part.map((x) => [x.epoch, x.test])} color={ORG} />}
      <Readout lines={[
        [`penalty λ = ${lam}`, INK],
        [`final training error ${f2(run.train)}`, BLUE],
        [`final held-out error ${f2(run.test)}`, ORG],
        [`gap (held-out − training) ${f2(run.test - run.train)}`, '#b45309'],
        [`typical size of a factor: ${f2(run.size)}`, VIO],
        [lam >= 1 ? 'too strong: factors stay near zero' : lam === 0 ? 'no penalty: fits the training ratings hardest' : 'shrinks the factors a little', '#64748b'],
      ]} p={[-5.7, 1.6, 0]} />
    </group>
  );
}
export function RegMovie() {
  const [lam, setLam] = useState<number>(LAMBDAS[1]);
  return (
    <Movie3D key={lam} duration={3.0} once onEnd={nextOnEnd(lam, startFirst<typeof lam>([...LAMBDAS], LAMBDAS[1]), setLam)} camera={[0, 0, 10.6]} caption={() => `Penalty λ = ${lam}: how hard the factors are pulled towards zero`}
      controls={<Pills label="Penalty" opts={[...LAMBDAS] as number[]} value={lam} set={setLam} name={(v) => `λ = ${v}`} />}>
      <RegScene lam={lam} />
    </Movie3D>
  );
}

/* ---------- implicit feedback ---------- */
type ImpView = 'clicks' | 'negatives' | 'result';
function ImplicitScene({ view }: { view: ImpView }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.5));
  const negKey = new Set(NEG_SAMPLE_DEMO.neg.map((i) => NEG_SAMPLE_DEMO.u * NI + i));
  const cell = (u: number, i: number): CellView => {
    if (CLICK_TRAIN[u][i]) return { h: 4 * g, color: POS };
    if (view === 'negatives' && negKey.has(u * NI + i)) return { tile: '#f87171', h: 0 };
    return null;
  };
  const I = IMPLICIT;
  return (
    <group>
      {view !== 'result' && <Grid3 cell={cell} pos={GRID_POS} rowHl={view === 'negatives' ? NEG_SAMPLE_DEMO.u : undefined} />}
      {view === 'result' && (
        <group>
          <Label position={[1.5, 2.1, 0]} size={0.13} color="#334155">{`was the one held-out click in the top ${K_RANK}? (${I.users} people)`}</Label>
          <Bar3 x={0.6} y0={-1.8} h={(I.hitsPop / I.users) * 3.4 * g} w={1.0} color={GREY} top={`${I.hitsPop} of ${I.users}`} bottom="most clicked" />
          <Bar3 x={2.4} y0={-1.8} h={(I.hitsMf / I.users) * 3.4 * g} w={1.0} color={POS} top={`${I.hitsMf} of ${I.users}`} bottom="factorisation + negatives" />
        </group>
      )}
      <Readout lines={view === 'clicks'
        ? [['green = clicked, blank = unknown', POS], [`${I.clicks} clicks in ${I.cells} cells`, INK], ['blank does NOT mean disliked', NEG], ['one click per person is hidden', '#64748b']]
        : view === 'negatives'
          ? [[`${who(NEG_SAMPLE_DEMO.u)}: ${NEG_SAMPLE_DEMO.pos.length} clicks`, POS], [`${NEG_SAMPLE_DEMO.neg.length} sampled "negatives" (red)`, NEG], [`${I.negPerPos} random unclicked dishes per click`, INK], ['treated as "probably not wanted"', '#64748b']]
          : [[`trained ${I.epochs} rounds, ${I.trainClicks} clicks`, INK], [`${I.negTotal} fresh negatives each round`, NEG], ['score = sigmoid(person · dish)', VIO], ['hidden click ranked among unclicked', '#64748b']]} p={[-5.7, 1.6, 0]} />
    </group>
  );
}
export function ImplicitMovie() {
  const [view, setView] = useState<ImpView>('clicks');
  return (
    <Movie3D key={view} duration={2.0} once onEnd={nextOnEnd(view, startFirst<typeof view>(['clicks', 'negatives', 'result'], 'clicks'), setView)} camera={CAM} caption={() => (view === 'clicks' ? 'Implicit feedback: only positives are observed' : view === 'negatives' ? 'Negative sampling: pretend some blanks are "no"' : 'Held-out click: factorisation vs most clicked')}
      controls={<Pills label="View" opts={['clicks', 'negatives', 'result'] as ImpView[]} value={view} set={setView} name={(v) => (v === 'clicks' ? 'clicks' : v === 'negatives' ? 'sampled negatives' : 'result')} />}>
      <ImplicitScene view={view} />
    </Movie3D>
  );
}

/* ---------- evaluation ---------- */
function EvalScene({ m }: { m: ModelKey }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.6)), mod = modelOf(m);
  const ranked = rankFor(FOCUS, (i) => scoreOf(m, FOCUS, i));
  const mm = metricsFor(FOCUS, ranked), n = ranked.length;
  const X = (k: number) => -1.3 + k * 0.62;
  return (
    <group>
      <Label position={[1.6, 2.3, 0]} size={0.12} color="#334155">{`${who(FOCUS)}'s unseen dishes, best guess first (green = they would give 4 or 5 stars)`}</Label>
      <Line points={[[X(0) - 0.3, -0.2, 0], [X(n - 1) + 0.3, -0.2, 0]]} color="#64748b" lineWidth={1.2} />
      {ranked.map((i, k) => <Bar3 key={i} x={X(k)} y0={-0.2} h={(n - k) * 0.2 * g} w={0.4} color={TRUE[FOCUS][i] >= 4 ? POS : '#cbd5e1'} top={g > 0.8 ? ITEMS[i].letter : undefined} bottom={`#${k + 1}`} />)}
      <Line points={[[X(0) - 0.32, 1.9, 0], [X(K_RANK - 1) + 0.32, 1.9, 0]]} color={VIO} lineWidth={3} />
      <Label position={[X(1), 2.05, 0]} size={0.1} color={VIO}>{`top ${K_RANK}`}</Label>
      <Label position={[1.6, -1.5, 0]} size={0.12} color="#334155">{`average over all ${NU} people`}</Label>
      {([['precision@3', mod.precision], ['recall@3', mod.recall], ['NDCG@3', mod.ndcg]] as [string, number][]).map(([nm, v], k) => <Bar3 key={nm} x={0.2 + k * 1.5} y0={-2.55} h={v * 0.9 * g} w={0.5} color={[BLUE, ORG, VIO][k]} top={g > 0.8 ? f2(v) : undefined} bottom={nm} />)}
      <Readout lines={[
        [MODEL_NAMES[m], INK],
        [mod.rmse === null ? 'rating error: not a rating predictor' : `rating error (RMSE): ${f2(mod.rmse)}`, '#b45309'],
        [`${who(FOCUS)}: ${mm.hits} hit in top ${K_RANK}, ${mm.rel} liked unseen`, INK],
        [`precision ${mm.hits}/${K_RANK} = ${f2(mm.precision)}`, BLUE],
        [`recall ${mm.hits}/${mm.rel} = ${f2(mm.recall)}`, ORG],
        [`NDCG = ${f2(mm.dcg)} / ${f2(mm.idcg)} = ${f2(mm.ndcg)}`, VIO],
      ] as [string, string][]} p={[-5.7, 1.8, 0]} />
    </group>
  );
}
export function EvalMovie() {
  const [m, setM] = useState<ModelKey>('popularity');
  return (
    <Movie3D key={m} duration={2.2} once onEnd={nextOnEnd(m, startFirst<typeof m>(MODEL_KEYS, 'popularity'), setM)} camera={[0, 0, 10.6]} caption={() => `${MODEL_NAMES[m]}: how well does its top ${K_RANK} match what the person would like?`}
      controls={<Pills label="Model" opts={MODEL_KEYS} value={m} set={setM} name={(v) => MODEL_NAMES[v]} />}>
      <EvalScene m={m} />
    </Movie3D>
  );
}
export const EVAL_MODELS = MODELS;

/* ---------- cold start ---------- */
function ColdScene({ view }: { view: 'person' | 'dish' }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.6));
  return (
    <group>
      {view === 'person' ? (
        <group>
          <Label position={[1.6, 2.2, 0]} size={0.12} color="#334155">{`${who(COLD_USER)} starts with no ratings: top ${K_RANK} quality as ratings arrive`}</Label>
          {COLD.steps.map((s, k) => <Bar3 key={s.n} x={0.7 + k * 1.2} y0={-1.8} h={s.ndcg * 3.0 * g} w={0.5} color={s.n === 0 ? GREY : VIO} top={g > 0.8 ? f2(s.ndcg) : undefined} bottom={`${s.n}`} sub={`${s.hits}/${K_RANK}`} />)}
          <Label position={[0.05, -2.04, 0]} size={0.1} color="#334155" anchorX="right">ratings given</Label>
          <Label position={[0.05, -2.3, 0]} size={0.1} color="#475569" anchorX="right">liked in top 3</Label>
          <Readout lines={[['no ratings yet → show the most popular', GREY], [`then fit the person's vector from just n ratings`, VIO], ['dish vectors stay fixed (already learned)', '#64748b'], [`bar = NDCG@${K_RANK} of the top ${K_RANK}`, INK]]} p={[-5.7, 1.6, 0]} />
        </group>
      ) : (
        <group>
          <Label position={[1.6, 2.2, 0]} size={0.12} color="#334155">{`a brand-new dish (${ITEMS[COLD_ITEM.item].name}) with zero ratings: error predicting ${COLD_ITEM.cells.length} real ratings`}</Label>
          <Bar3 x={0.4} y0={-1.8} h={COLD_ITEM.rmseMean * 1.8 * g} w={1.0} color={GREY} top={g > 0.8 ? f2(COLD_ITEM.rmseMean) : undefined} bottom="average rating" />
          <Bar3 x={2.4} y0={-1.8} h={COLD_ITEM.rmseContent * 1.8 * g} w={1.0} color={POS} top={g > 0.8 ? f2(COLD_ITEM.rmseContent) : undefined} bottom="from its features" />
          <Readout lines={[['map: dish features → its taste vector', INK], [`learned on the other ${NI - 1} dishes`, '#64748b'], [`true vector (${f2(COLD_ITEM.qTrue[0])}, ${f2(COLD_ITEM.qTrue[1])})`, INK], [`from features (${f2(COLD_ITEM.qNew[0])}, ${f2(COLD_ITEM.qNew[1])})`, POS]]} p={[-5.7, 1.6, 0]} />
        </group>
      )}
    </group>
  );
}
export function ColdMovie() {
  const [v, setV] = useState<'person' | 'dish'>('person');
  return (
    <Movie3D key={v} duration={2.2} once onEnd={nextOnEnd(v, startFirst<typeof v>(['person', 'dish'], 'person'), setV)} camera={[0, 0, 10.6]} caption={() => (v === 'person' ? 'New person: a handful of ratings is enough to leave the popular list' : 'New dish: its description stands in for missing ratings')}
      controls={<Pills label="Cold start" opts={['person', 'dish'] as const} value={v} set={setV} name={(x) => (x === 'person' ? 'new person' : 'new dish')} />}>
      <ColdScene view={v} />
    </Movie3D>
  );
}

/* ---------- two stages: retrieval then ranking ---------- */
const PB: Box = { x0: -4.8, y0: -2.0, w: 3.8, h: 3.8, xr: [-3.3, 3.3], yr: [-3.3, 3.3] };
function FlowScene() {
  const t = useSceneTime(), C = CATALOGUE;
  const stage = t < 0.8 ? 0 : t < 2.4 ? 1 : t < 4.0 ? 2 : 3;
  const geo = useMemo(() => {
    const scanned = new Set(C.scannedIds), cand = new Set(C.candidateIds);
    const pos: number[] = [], col: number[] = [];
    C.items.forEach((x) => {
      const p = at(PB, x.v[0], x.v[1], 0.02);
      pos.push(p[0], p[1], p[2]);
      const c = hex(stage >= 2 && cand.has(x.id) ? BLUE : stage >= 1 && scanned.has(x.id) ? '#93c5fd' : '#cbd5e1');
      col.push(c.r, c.g, c.b);
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3));
    return g;
  }, [stage, C]);
  const rows: [string, string, number, string][] = [
    [`${C.N} dishes in the catalogue`, '#64748b', 3.6, '#cbd5e1'],
    [`${C.scannedCount} scanned (${Math.round(C.scannedShare * 100)}%): only ${C.NPROBE} of ${C.CELLS} index cells`, '#2563eb', 2.6, '#93c5fd'],
    [`${C.TOPC} candidates sent on (${Math.round(C.rankerShare * 100)}%)`, BLUE, 1.7, BLUE],
    ['5 shown after the ranker', '#b45309', 0.9, AMB],
  ];
  const u = C.user, uMag = Math.hypot(u[0], u[1]);
  return (
    <group>
      <Frame b={PB} title="dish vectors (2-D here, hundreds in real systems)" />
      <points geometry={geo}><pointsMaterial size={0.06} vertexColors sizeAttenuation /></points>
      <Line points={[at(PB, 0, 0, 0.04), at(PB, (u[0] / uMag) * 3, (u[1] / uMag) * 3, 0.04)]} color={VIO} lineWidth={3} />
      <Label position={at(PB, (u[0] / uMag) * 3.1, (u[1] / uMag) * 3.1 + 0.4, 0.05)} size={0.11} color={VIO}>this person</Label>
      {stage >= 3 && C.final.map((x) => <mesh key={x.id} position={at(PB, x.v[0], x.v[1], 0.08)}><sphereGeometry args={[0.1, 14, 12]} /><meshStandardMaterial color={AMB} /></mesh>)}
      {rows.map(([txt, tc, w, col], k) => (k <= stage ? (
        <group key={k}>
          <mesh position={[0.2 + w / 2, 1.5 - k * 0.8, 0]}><boxGeometry args={[w, 0.46, 0.12]} /><meshStandardMaterial color={col} /></mesh>
          <Label position={[0.2, 1.5 - k * 0.8 - 0.4, 0]} size={0.1} color={tc} anchorX="left">{txt}</Label>
        </group>
      ) : null))}
      {stage >= 1 && <Label position={[2.3, -1.9, 0]} size={0.11} color="#2563eb">{`stage 1 retrieval: cheap dot product, finds ${Math.round(C.recall * 100)}% of the true top ${C.TOPC}`}</Label>}
      {stage >= 3 && <Label position={[2.3, -2.2, 0]} size={0.11} color="#b45309">{`stage 2 ranking: richer features (freshness), ${C.finalInTruth} of 5 in the true best 10`}</Label>}
      {stage >= 3 && <Label position={[2.3, -2.5, 0]} size={0.1} color="#64748b">{`without the ranker the first 5 candidates give ${C.retrievalOnlyInTruth} of 5`}</Label>}
    </group>
  );
}
export const FlowMovie = () => <Movie3D duration={5.2} once camera={[0, 0, 10.6]} caption={() => 'Millions of dishes: a cheap search narrows, a heavy ranker orders'}><FlowScene /></Movie3D>;
