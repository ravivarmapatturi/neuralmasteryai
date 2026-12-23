/**
 * Data pre-processing as one story on ONE messy table of 30 flats (prepStoryData.ts). Every number on screen is
 * computed there. Movies: raw table, missing values, duplicates, outliers (detect / treat), scaling (+ why),
 * encoding, feature engineering, train-only fitting, feature selection, multicollinearity, full pipeline.
 */
import { Edges, Line } from '@react-three/drei';
import { useState, type ReactNode } from 'react';
import { nextOnEnd, startFirst } from './HandKit';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, Bar3, Frame, type Box } from './ml1Plot';
import * as D from './prepStoryData';

const INK = '#0f172a', GREY = '#64748b', BLUE = '#1d4ed8', RED = '#dc2626', AMB = '#b45309', GRN = '#15803d', ORG = '#ea580c';
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f0 = (v: number) => Math.round(v).toString();

/* ---------- tiny drawing helpers ---------- */
const Dot = ({ p, c = BLUE, r = 0.07 }: { p: Vec3; c?: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 14, 12]} /><meshStandardMaterial color={c} /></mesh>;
const Rect = ({ x, y, w, h, c, o = 1, z = -0.01 }: { x: number; y: number; w: number; h: number; c: string; o?: number; z?: number }) => (
  <mesh position={[x, y, z]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={c} transparent opacity={o} /></mesh>
);
const mapper = (x0: number, x1: number, lo: number, hi: number) => (v: number) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
function Axis({ x0, x1, y, lo, hi, ticks, fmt = f0, color = GREY }: { x0: number; x1: number; y: number; lo: number; hi: number; ticks: number[]; fmt?: (v: number) => string; color?: string }) {
  const m = mapper(x0, x1, lo, hi);
  return (
    <group>
      <Line points={[[x0, y, 0], [x1, y, 0]]} color={color} lineWidth={1.4} />
      {ticks.map((v) => <group key={v}><Line points={[[m(v), y - 0.04, 0], [m(v), y + 0.04, 0]]} color={color} lineWidth={1.2} /><Label position={[m(v), y - 0.17, 0]} size={0.09} color={GREY}>{fmt(v)}</Label></group>)}
    </group>
  );
}
function Panel({ p, title, rows, w = 2.3, color = '#eef2ff', show = 1, edge = '#475569' }: { p: Vec3; title?: string; rows: string[]; w?: number; color?: string; show?: number; edge?: string }) {
  if (show <= 0) return null;
  const h = 0.22 + rows.length * 0.25 + (title ? 0.26 : 0);
  return (
    <group position={p} scale={0.7 + 0.3 * Math.min(1, show)}>
      <mesh><boxGeometry args={[w, h, 0.06]} /><meshStandardMaterial color={color} /><Edges color={edge} /></mesh>
      {title && <Label position={[0, h / 2 - 0.2, 0.06]} size={0.12} color={INK}>{title}</Label>}
      {rows.map((r, i) => <Label key={i} position={[0, h / 2 - (title ? 0.48 : 0.24) - i * 0.25, 0.06]} size={0.105} color={INK}>{r}</Label>)}
    </group>
  );
}
const Lines = ({ x, y, rows, size = 0.11, gap = 0.27, show = 1 }: { x: number; y: number; rows: { t: string; c?: string }[]; size?: number; gap?: number; show?: number }) => (
  <group>{rows.map((r, i) => (i / rows.length <= show ? <Label key={i} position={[x, y - i * gap, 0]} size={size} color={r.c ?? INK} anchorX="left">{r.t}</Label> : null))}</group>
);
const Lines2 = ({ y, rows, show = 1 }: { y: number; rows: { t: string; c?: string }[]; show?: number }) => { const h = Math.ceil(rows.length / 2); return <group><Lines x={-4.85} y={y} rows={rows.slice(0, h)} show={show} gap={0.27} /><Lines x={0.6} y={y} rows={rows.slice(h)} show={show} gap={0.27} /></group>; };
const Pills = <T extends string>({ items, v, set, label }: { items: [T, string][]; v: T; set: (k: T) => void; label: string }) => (
  <div className="lsn-pills" role="group" aria-label={label}>{items.map(([k, l]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>
);
function Pick<T extends string>({ items, init, cam = [0, 0, 10.6], dur = 3, once = true, caption, render, label }: { items: [T, string][]; init: T; cam?: [number, number, number]; dur?: number; once?: boolean; caption: (k: T) => string; render: (k: T) => ReactNode; label: string }) {
  const [k, setK] = useState<T>(init);
  return (
    <Movie3D key={k} duration={dur} once={once} onEnd={nextOnEnd<T>(k, startFirst<T>(items.map((x) => x[0]), init), setK)} camera={cam} caption={() => caption(k)} controls={<Pills<T> items={items} v={k} set={(x: T) => setK(x)} label={label} />}>
      {render(k)}
    </Movie3D>
  );
}
const Plain = ({ dur, cap, children, cam = [0, 0, 10.6] }: { dur: number; cap: string; children: ReactNode; cam?: [number, number, number] }) => (
  <Movie3D duration={dur} once camera={cam} caption={() => cap}>{children}</Movie3D>
);

/* ================= 1 & 3: the raw table ================= */
const COLX = [-4.85, -4.05, -3.3, -2.45, -1.55, -0.7];
const ROW0 = 2.45, RH = 0.27, HALF = 15, XO = 5.3;
function TableScene({ mode }: { mode: 'raw' | 'dups' }) {
  const t = useSceneTime(), a = seg(t, 0.2, 1.0), hi = seg(t, 1.0, 2.6), txt = seg(t, 1.4, 4.2);
  const rowY = (i: number) => ROW0 - (i % HALF) * RH, xo = (i: number) => (i >= HALF ? XO : 0);
  const exact = new Set(D.EXACT_DUP_IDS), near = D.NEAR_ID;
  return (
    <group>
      <Rect x={-2.78} y={ROW0 - (HALF - 1) * RH * 0.5} w={4.6} h={HALF * RH + 0.08} c="#f8fafc" o={a} />
      <Rect x={-2.78 + XO} y={ROW0 - (HALF - 1) * RH * 0.5} w={4.6} h={HALF * RH + 0.08} c="#f8fafc" o={a} />
      {[0, XO].flatMap((o) => ['#', 'size m²', 'beds', 'city', 'age', 'price ₹L'].map((h, k) => <Label key={`${o}${h}`} position={[COLX[k] + o, ROW0 + 0.3, 0]} size={0.1} color={GREY}>{h}</Label>))}
      {D.RAW.map((f, i) => {
        const y = rowY(i), cells = [String(f.id), f.size === null ? '' : String(f.size), String(f.beds), f.city ?? '', f.age === null ? '' : String(f.age), String(f.price)];
        const isEx = exact.has(f.id), isNear = f.id === near;
        return (
          <group key={f.id}>
            {mode === 'dups' && (isEx || isNear) && <Rect x={-2.78 + xo(i)} y={y} w={4.6} h={RH * 0.95} c={isEx ? '#fde68a' : '#fdba74'} o={hi} />}
            {mode === 'raw' && [1, 3, 4].map((c) => (cells[c] === '' ? <Rect key={c} x={COLX[c] + xo(i)} y={y} w={c === 3 ? 0.8 : 0.6} h={RH * 0.95} c="#fecaca" o={hi} /> : null))}
            {cells.map((c, k) => (c === '' ? (mode === 'raw' && hi > 0.3 ? <Label key={k} position={[COLX[k] + xo(i), y, 0.02]} size={0.085} color={RED}>?</Label> : null) : <Label key={k} position={[COLX[k] + xo(i), y, 0.02]} size={0.085} color={INK}>{c}</Label>))}
          </group>
        );
      })}
      {mode === 'raw' && (
        <Lines2 y={-2.35} show={txt} rows={[
          { t: `${D.N_RAW} rows × 5 columns`, c: INK },
          { t: `size: ${D.MISSING.size} missing`, c: RED }, { t: `age: ${D.MISSING.age} missing`, c: RED }, { t: `city: ${D.MISSING.city} missing`, c: RED },
          { t: 'beds: 0 missing, price: 0 missing', c: GRN },
          { t: `${D.MISSING.cells} blank cells in ${D.MISSING.rowsWithAny} of ${D.N_RAW} rows`, c: INK },
          { t: 'dropping every such row would', c: INK }, { t: `throw away ${f0((100 * D.MISSING.rowsWithAny) / D.N_RAW)}% of the table`, c: INK },
          { t: `also hiding: copies, and a price of ${D.OUT.errPrice}`, c: AMB },
        ]} />
      )}
      {mode === 'dups' && (
        <Lines2 y={-2.35} show={txt} rows={[
          ...D.EXACT_PAIRS.map((p) => ({ t: `row ${p.dup} is an exact copy of row ${p.of}`, c: AMB })),
          { t: 'exact check: every column equal', c: INK },
          { t: `row ${D.NEAR_ID} is NOT identical to row ${D.NEAR.closest.a}:`, c: ORG }, { t: 'size and price are each 1 higher', c: ORG },
          { t: `distance between them: ${f2(D.NEAR.closest.d)}`, c: ORG },
          { t: `next closest pair: ${f2(D.NEAR.second.d)} (rows ${D.NEAR.second.a}, ${D.NEAR.second.b})`, c: INK },
          { t: `rule: distance < ${D.NEAR.threshold} → near-duplicate`, c: INK },
          { t: `${D.N_RAW} rows → ${D.N_DEDUP} after removing 3`, c: GRN },
        ]} />
      )}
    </group>
  );
}
export const RawTableMovie = () => <Plain dur={5} cap="The raw table: missing cells light up"><TableScene mode="raw" /></Plain>;
export const DupMovie = () => <Plain dur={5} cap="Exact and near duplicates"><TableScene mode="dups" /></Plain>;

/* ================= 2: missing values ================= */
type Miss = D.MissMethod;
function MissScene({ m }: { m: Miss }) {
  const t = useSceneTime(), a = seg(t, 0.2, 1.2), b = seg(t, 1.2, 2.4);
  const E = D.MISS_EFFECT, mx = mapper(-4.5, 0.9, 30, 230);
  const obs = D.DEDUP.filter((f) => f.size !== null);
  const rows: { t: string; c?: string }[] = [{ t: `true column (never seen): mean ${f1(E.trueMean)}, sd ${f1(E.trueSd)}`, c: GREY }];
  if (m === 'drop') rows.push({ t: `rows kept: ${E.drop.rows} of ${D.N_DEDUP} (${E.drop.lost} lost)`, c: RED }, { t: `mean ${f1(E.drop.mean)}, sd ${f1(E.drop.sd)}`, c: INK }, { t: 'fine only if few rows are missing,', c: INK }, { t: 'and the gaps are random', c: INK });
  if (m === 'mean' || m === 'median' || m === 'model') {
    const e = E[m];
    rows.push({ t: `rows kept: ${e.rows}`, c: GRN }, { t: `mean ${f1(e.mean)}, sd ${f1(e.sd)}`, c: INK }, { t: `error vs the truth: RMSE ${f1(e.rmse)} m²`, c: m === 'model' ? GRN : RED },
      m === 'model' ? { t: `size ≈ ${f1(E.bedFit[0])} + ${f1(E.bedFit[1])} × beds`, c: BLUE } : { t: `every blank gets ${f1(m === 'mean' ? E.obsMean : E.obsMedian)}: the spread shrinks`, c: INK });
  }
  if (m === 'mean' || m === 'median') rows.push({ t: `age blanks → median ${E.medAge}; city blanks → mode ${E.modeCity}`, c: INK });
  const filled = m === 'mean' || m === 'median' || m === 'model' ? D.SIZE_IMPUTED[m] : [];
  return (
    <group>
      <Label position={[-4.5, 2.35, 0]} size={0.12} color={INK} anchorX="left">{`size column: ${obs.length} flats seen (blue), ${D.SIZE_IMPUTED.mean.length} blanks to fill (red)`}</Label>
      <Axis x0={-4.5} x1={0.9} y={0.6} lo={30} hi={230} ticks={[50, 100, 150, 200]} />
      {obs.map((f, i) => i / obs.length <= a && <Dot key={f.id} p={[mx(f.size as number), 0.85 + (i % 3) * 0.14, 0.05]} />)}
      {m !== 'flag' && m !== 'drop' && filled.map((x) => (
        <group key={x.id}>
          <Dot p={[mx(x.truth), 1.9, 0.05]} c="#94a3b8" r={0.06} />
          <Dot p={[mx(lerp(x.truth, x.value, ease(b))), 1.6, 0.06]} c={RED} r={0.09} />
          <Line points={[[mx(x.truth), 1.9, 0], [mx(lerp(x.truth, x.value, ease(b))), 1.6, 0]]} color="#cbd5e1" lineWidth={1} />
        </group>
      ))}
      {m !== 'flag' && m !== 'drop' && <Label position={[-4.5, 2.05, 0]} size={0.1} color={GREY} anchorX="left">grey: the real size, red: the value we fill in</Label>}
      {m === 'drop' && <Label position={[-1.8, 1.8, 0]} size={0.12} color={RED}>{`${E.drop.lost} rows with any blank are deleted`}</Label>}
      {m === 'flag' ? (
        <group>
          <Label position={[-1.8, 2.0, 0]} size={0.13} color={INK}>fill the blank, and ALSO add a 0/1 column "age was missing"</Label>
          <Bar3 x={-3.0} y0={-1.7} h={(E.flag.meanPriceHave / 120) * 2.6 * b} w={0.9} color="#93c5fd" top={f1(E.flag.meanPriceHave)} bottom="age known" sub={`${D.N_DEDUP - E.flag.nMiss} flats`} />
          <Bar3 x={-1.5} y0={-1.7} h={(E.flag.meanPriceMiss / 120) * 2.6 * b} w={0.9} color="#fca5a5" top={f1(E.flag.meanPriceMiss)} bottom="age was blank" sub={`${E.flag.nMiss} flats`} />
          <Label position={[-2.25, -0.1, 0]} size={0.11} color={INK}>mean price (₹ lakh) of each group</Label>
          <Lines x={0.9} y={-0.5} rows={[{ t: 'if the blank itself tells something,', c: INK }, { t: 'the flag column lets the model use it', c: INK }, { t: 'here the groups differ by', c: INK }, { t: `${f1(E.flag.meanPriceMiss - E.flag.meanPriceHave)} lakh (only ${E.flag.nMiss} flats: weak evidence)`, c: AMB }]} />
        </group>
      ) : <Lines x={0.9 + 0.3} y={1.45} rows={rows} size={0.105} gap={0.26} show={b} />}
    </group>
  );
}
export const MissingMovie = () => (
  <Pick<Miss> label="Missing-value method" init="drop" dur={3.4} caption={(k) => ({ drop: 'Drop the rows with blanks', mean: 'Fill with the mean', median: 'Fill with the median (mode for categories)', model: 'Predict the blank from other columns', flag: 'Add a missing-indicator column' })[k]}
    items={[['drop', 'drop rows'], ['mean', 'mean'], ['median', 'median / mode'], ['model', 'model'], ['flag', '+ flag column']]} render={(k) => <MissScene m={k} />} />
);

/* ================= 4 & 5: outliers ================= */
type OutView = 'box' | 'z';
function OutlierScene({ v }: { v: OutView }) {
  const t = useSceneTime(), a = seg(t, 0.2, 1.4), b = seg(t, 1.4, 2.8), O = D.OUT;
  const px = mapper(-4.5, 4.4, -50, 420);
  const prices = D.CLEAN.concat(D.CLEAN.length ? [] : []).map((c) => c.price);
  const all = (() => { const e = D.OUT.errId; return [...D.CLEAN.map((c) => ({ id: c.id, price: c.price })), { id: e, price: O.errPrice }]; })();
  void prices;
  const yBox = 1.1;
  return (
    <group>
      <Axis x0={-4.5} x1={4.4} y={-1.6} lo={-50} hi={420} ticks={[0, 100, 200, 300, 400]} />
      <Label position={[0, -2.05, 0]} size={0.11} color={GREY}>price (₹ lakh)</Label>
      {all.map((x, i) => i / all.length <= a && <Dot key={x.id} p={[px(x.price), -0.9 + (i % 4) * 0.2, 0.05]} c={x.id === O.errId && b > 0.3 ? RED : BLUE} r={x.id === O.errId && b > 0.3 ? 0.11 : 0.07} />)}
      {v === 'box' ? (
        <group>
          {b > 0 && <Rect x={(px(O.q1) + px(O.q3)) / 2} y={yBox} w={px(O.q3) - px(O.q1)} h={0.7} c="#bfdbfe" o={b} z={0} />}
          {b > 0 && <Line points={[[px(O.q1), yBox - 0.35, 0.01], [px(O.q1), yBox + 0.35, 0.01], [px(O.q3), yBox + 0.35, 0.01], [px(O.q3), yBox - 0.35, 0.01], [px(O.q1), yBox - 0.35, 0.01]]} color={BLUE} lineWidth={2} />}
          {b > 0 && <Line points={[[px(O.median), yBox - 0.35, 0.02], [px(O.median), yBox + 0.35, 0.02]]} color={INK} lineWidth={3} />}
          {b > 0 && <Line points={[[px(Math.min(...all.filter((x) => x.price >= O.lo).map((x) => x.price))), yBox, 0.01], [px(O.q1), yBox, 0.01]]} color={BLUE} lineWidth={2} />}
          {b > 0 && <Line points={[[px(O.q3), yBox, 0.01], [px(Math.max(...all.filter((x) => x.price <= O.hi).map((x) => x.price))), yBox, 0.01]]} color={BLUE} lineWidth={2} />}
          {b > 0.5 && <Line points={[[px(O.hi), -1.3, 0], [px(O.hi), 1.7, 0]]} color={RED} lineWidth={2} dashed dashSize={0.1} gapSize={0.08} />}
          <Label position={[px(O.q1), yBox + 0.55, 0]} size={0.1} color={BLUE}>{`Q1 ${O.q1}`}</Label>
          <Label position={[px(O.median), yBox + 0.55, 0]} size={0.1} color={INK}>{`median ${O.median}`}</Label>
          <Label position={[px(O.q3) + 0.25, yBox + 0.55, 0]} size={0.1} color={BLUE}>{`Q3 ${O.q3}`}</Label>
          {b > 0.5 && <Label position={[px(O.hi), 1.9, 0]} size={0.11} color={RED}>{`upper fence = Q3 + 1.5 × IQR = ${O.q3} + 1.5 × ${O.iqr} = ${O.hi}`}</Label>}
          {b > 0.8 && <Label position={[px(O.errPrice) - 0.2, -0.2, 0]} size={0.11} color={RED}>{`${O.errPrice}: beyond the fence`}</Label>}
          <Label position={[-4.5, 2.4, 0]} size={0.12} color={INK} anchorX="left">{`IQR rule: the box is Q1..Q3, IQR = ${O.iqr}; the lower fence (${O.lo}) is below every price`}</Label>
        </group>
      ) : (
        <group>
          {b > 0.2 && [O.m + 3 * O.s].map((x) => <Line key={x} points={[[px(x), -1.3, 0], [px(x), 1.7, 0]]} color={RED} lineWidth={2} dashed dashSize={0.1} gapSize={0.08} />)}
          <Line points={[[px(O.m), -1.3, 0], [px(O.m), 1.5, 0]]} color={INK} lineWidth={2} />
          <Label position={[px(O.m), 1.7, 0]} size={0.1} color={INK}>{`mean ${f1(O.m)}`}</Label>
          {b > 0.2 && <Label position={[px(O.m + 3 * O.s) - 0.1, 1.9, 0]} size={0.11} color={RED}>{`mean + 3 sd = ${f1(O.m)} + 3 × ${f1(O.s)} = ${f0(O.m + 3 * O.s)}`}</Label>}
          <Label position={[-4.5, 2.4, 0]} size={0.12} color={INK} anchorX="left">{`z = (price − mean) / sd; |z| > 3 flags a value`}</Label>
          {b > 0.7 && <Label position={[px(O.errPrice) - 0.2, -0.2, 0]} size={0.11} color={RED}>{`z = ${f1(O.errZ)}`}</Label>}
          {b > 0.7 && <Label position={[-4.5, 1.2, 0]} size={0.11} color={INK} anchorX="left">{`the 390 itself inflates sd to ${f1(O.s)} (${f1(D.OUT_FIX.remove.sd)} without it)`}</Label>}
          {b > 0.7 && <Label position={[-4.5, 0.9, 0]} size={0.11} color={INK} anchorX="left">{`and the largest real price, ${D.BIG_FLAT.price}, scores only z = ${f1((D.BIG_FLAT.price - O.m) / O.s)}`}</Label>}
        </group>
      )}
      {b > 0.9 && <Label position={[-4.5, -2.45, 0]} size={0.11} color={GRN} anchorX="left">{`both rules flag exactly one row: id ${O.errId}, price ${O.errPrice} (the typo with an extra zero); the big ${D.BIG_FLAT.size} m² flat at ${D.BIG_FLAT.price} is real`}</Label>}
    </group>
  );
}
export const OutlierDetectMovie = () => (
  <Pick<OutView> label="Outlier rule" init="box" dur={4.2} caption={(k) => (k === 'box' ? 'IQR fences on a box plot' : 'z-score rule')}
    items={[['box', 'IQR box plot'], ['z', 'z-score']]} render={(k) => <OutlierScene v={k} />} />
);

const SB: Box = { x0: -4.5, y0: -1.8, w: 5.4, h: 3.7, xr: [40, 230], yr: [0, 420] };
function TreatScene({ m }: { m: D.OutMode }) {
  const t = useSceneTime(), a = seg(t, 0.2, 1.2), b = ease(seg(t, 1.0, 2.2)), F = D.OUT_FIX, cur = F[m], ref = F.remove;
  const err = D.OUT.errId;
  const line = (fit: { b: number; w: number }, c: string, dashed = false) => <Line points={[at(SB, 40, fit.b + fit.w * 40, 0.04), at(SB, 230, fit.b + fit.w * 230, 0.04)]} color={c} lineWidth={dashed ? 2 : 3} dashed={dashed} dashSize={0.1} gapSize={0.08} />;
  return (
    <group>
      <Frame b={SB} title="size → price on the cleaned flats" xl="size (m²)" yl="price" />
      {[100, 200].map((v) => <Label key={v} position={[at(SB, v, 0)[0], SB.y0 - 0.42, 0]} size={0.09} color={GREY}>{String(v)}</Label>)}
      {[0, 200, 400].map((v) => <Label key={v} position={[SB.x0 - 0.1, at(SB, 40, v)[1], 0]} size={0.09} color={GREY} anchorX="right">{String(v)}</Label>)}
      {cur.rows.map((x, i) => i / cur.rows.length <= a && <Dot key={x.id} p={at(SB, x.size, x.id === err && m === 'cap' ? lerp(D.OUT.errPrice, x.price, b) : x.price, 0.05)} c={x.id === err ? RED : BLUE} r={x.id === err ? 0.1 : 0.065} />)}
      {m === 'remove' && <Label position={[at(SB, 71, 390)[0] + 0.15, at(SB, 71, 390)[1], 0]} size={0.1} color={GREY} anchorX="left">row removed</Label>}
      {m === 'cap' && b > 0.9 && <Label position={[at(SB, 71, 177)[0] + 0.15, at(SB, 71, 177)[1] + 0.12, 0]} size={0.1} color={RED} anchorX="left">{`capped at fence ${D.OUT.hi}`}</Label>}
      {m !== 'remove' && line(ref.fit, GREY, true)}
      {line(cur.fit, RED)}
      <Lines x={1.35} y={2.0} gap={0.27} rows={[
        { t: m === 'keep' ? 'keep the error' : m === 'cap' ? 'cap (winsorise) at the fence' : 'remove the row', c: INK },
        { t: `fitted line: price = ${f2(cur.fit.w)} × size + ${f1(cur.fit.b)}`, c: RED },
        { t: `error of the line (RMSE): ${f1(cur.fit.rmse)} lakh`, c: INK },
        { t: `price mean ${f1(cur.mean)}, sd ${f1(cur.sd)}`, c: INK },
        { t: `grey dashed: line without the row (${f2(ref.fit.w)} per m²)`, c: GREY },
        m === 'keep' ? { t: `one typo drags the slope to ${f2(cur.fit.w)}`, c: RED } : m === 'cap' ? { t: 'keeps the row, limits its pull', c: INK } : { t: 'right when the value is a known error', c: GRN },
        { t: m === 'cap' ? 'but the capped price is still not true' : m === 'keep' ? 'a real extreme would be kept; this one is a typo' : 'a real rare flat should not be removed', c: AMB },
      ]} />
    </group>
  );
}
export const OutlierTreatMovie = () => (
  <Pick<D.OutMode> label="Outlier treatment" init="keep" dur={3.4} caption={(k) => ({ keep: 'Keep: one typo tilts the line', cap: 'Cap at the fence', remove: 'Remove the bad row' })[k]}
    items={[['keep', 'keep'], ['cap', 'cap'], ['remove', 'remove']]} render={(k) => <TreatScene m={k} />} />
);

/* ================= 6 & 7: scaling ================= */
function ScaleScene() {
  const t = useSceneTime(), S = D.SCALE;
  const rows: { name: string; vals: number[]; lo: number; hi: number; ticks: number[]; fmt: (v: number) => string; note: string }[] = [
    { name: 'raw size (m²)', vals: S.raw, lo: 30, hi: 230, ticks: [50, 100, 150, 200], fmt: f0, note: `mean ${f1(S.mean)}, sd ${f1(S.sd)}` },
    { name: 'standardised', vals: S.std, lo: -2, hi: 3, ticks: [-2, -1, 0, 1, 2, 3], fmt: f0, note: `z = (x − ${f1(S.mean)}) / ${f1(S.sd)}: mean 0, sd 1` },
    { name: 'min-max', vals: S.minmax, lo: -0.1, hi: 1.1, ticks: [0, 0.5, 1], fmt: f1, note: `(x − ${S.min}) / (${S.max} − ${S.min}): fixed to 0..1` },
    { name: 'robust', vals: S.robust, lo: -1, hi: 2, ticks: [-1, 0, 1, 2], fmt: f0, note: `(x − ${f1(S.median)}) / ${f1(S.iqr)}: median 0, IQR 1` },
  ];
  const mm = Math.max(...S.minmax.filter((_, i) => i !== S.bigIdx));
  return (
    <group>
      {rows.map((r, k) => {
        const y = 1.85 - k * 1.05, s = seg(t, 0.2 + k * 1.0, 1.2 + k * 1.0), m = mapper(-3.4, 2.8, r.lo, r.hi);
        return s > 0 ? (
          <group key={r.name}>
            <Label position={[-5.0, y + 0.15, 0]} size={0.12} color={INK} anchorX="left">{r.name}</Label>
            <Axis x0={-3.4} x1={2.8} y={y} lo={r.lo} hi={r.hi} ticks={r.ticks} fmt={r.fmt} />
            {r.vals.map((v, i) => i / r.vals.length <= s && <Dot key={i} p={[m(v), y + 0.14 + (i % 3) * 0.1, 0.05]} c={i === S.bigIdx ? RED : BLUE} r={0.06} />)}
            <Label position={[3.0, y + 0.1, 0]} size={0.09} color={GREY} anchorX="left">{r.note}</Label>
          </group>
        ) : null;
      })}
      {t > 4.2 && <Label position={[-5.0, -2.4, 0]} size={0.11} color={INK} anchorX="left">{`The big flat (red, ${S.max} m²) becomes z = ${f2(S.std[S.bigIdx])}, min-max 1.00 (so the other 25 flats squeeze into 0..${f2(mm)}), robust ${f2(S.robust[S.bigIdx])}`}</Label>}
    </group>
  );
}
export const ScaleMovie = () => <Plain dur={6} cap="Same flats, three ways of scaling size"><ScaleScene /></Plain>;

const WB: Box = { x0: 0.6, y0: -1.7, w: 4.3, h: 3.2, xr: [0, D.WHY.E], yr: [0, 1] };
function WhyScene() {
  const t = useSceneTime(), a = seg(t, 0.2, 1.4), g = seg(t, 1.2, 4.2), W = D.WHY;
  const lg = (v: number) => Math.max(0, Math.min(1, (Math.log10(v) - Math.log10(W.bestMse * 0.9)) / (Math.log10(W.rawCurve[0]) - Math.log10(W.bestMse * 0.9))));
  const upto = Math.floor(g * W.E);
  return (
    <group>
      <Label position={[-2.7, 2.35, 0]} size={0.12} color={INK}>{`k-NN distance between flat ${W.A.id} and ${W.B.id}`}</Label>
      <Label position={[-2.7, 2.1, 0]} size={0.09} color={GREY}>{`they differ by ${Math.abs(W.dSize)} m² and ${Math.abs(W.dBeds)} bedrooms`}</Label>
      <Bar3 x={-3.7} y0={-1.5} h={W.rawSize * 3.2 * a} w={0.8} color="#93c5fd" top={`${f0(W.rawSize * 100)}%`} bottom="raw units" sub="share from size" />
      <Bar3 x={-2.2} y0={-1.5} h={W.stdSize * 3.2 * a} w={0.8} color="#86efac" top={`${f0(W.stdSize * 100)}%`} bottom="standardised" sub="share from size" />
      <Frame b={WB} title="gradient descent on size + bedrooms" xl="epoch" yl="MSE (log)" />
      {W.rawCurve.slice(0, upto + 1).length > 1 && <Line points={W.rawCurve.slice(0, upto + 1).map((v, e) => at(WB, e, lg(v), 0.05))} color={RED} lineWidth={3} />}
      {W.stdCurve.slice(0, upto + 1).length > 1 && <Line points={W.stdCurve.slice(0, upto + 1).map((v, e) => at(WB, e, lg(v), 0.05))} color={GRN} lineWidth={3} />}
      <Line points={[at(WB, 0, lg(W.bestMse), 0.02), at(WB, W.E, lg(W.bestMse), 0.02)]} color={GREY} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.08} />
      <Label position={[WB.x0 + WB.w - 0.1, at(WB, 0, lg(W.bestMse))[1] - 0.15, 0]} size={0.09} color={GREY} anchorX="right">{`best possible ${f1(W.bestMse)}`}</Label>
      {g > 0.95 && <Label position={[2.75, 1.85, 0]} size={0.1} color={RED}>{`raw: MSE still ${f1(W.rawCurve[W.E])} after ${W.E} epochs`}</Label>}
      {g > 0.95 && <Label position={[2.75, 1.6, 0]} size={0.1} color={GRN}>{W.stdIters === null ? 'standardised: not yet' : `standardised: within 5% of best by epoch ${W.stdIters}`}</Label>}
      {g > 0.95 && <Label position={[2.75, -2.25, 0]} size={0.09} color={GREY}>{`largest safe step: raw ${W.lrRaw.toExponential(1)}, standardised ${f2(W.lrStd)}`}</Label>}
    </group>
  );
}
export const WhyScaleMovie = () => <Plain dur={5.6} cap="Unscaled features: distances and gradients are dominated by size"><WhyScene /></Plain>;

/* ================= 8: encoding ================= */
type Enc = 'onehot' | 'ordinal' | 'target' | 'leak';
function EncodeScene({ m }: { m: Enc }) {
  const t = useSceneTime(), a = seg(t, 0.2, 1.4), b = seg(t, 1.2, 2.6), E = D.ENC;
  if (m === 'onehot') {
    const xs = [-0.3, 0.9, 2.1, 3.3];
    return (
      <group>
        <Label position={[-2.6, 2.3, 0]} size={0.12} color={INK}>city (text)</Label>
        {D.CITY_LIST.map((c, k) => <Label key={c} position={[xs[k], 2.3, 0]} size={0.11} color={INK}>{`city_${c}`}</Label>)}
        {E.sample.map((r, i) => {
          const y = 1.8 - i * 0.5;
          return i / E.sample.length <= a ? (
            <group key={r.id}>
              <Label position={[-2.6, y, 0]} size={0.12} color={INK}>{r.city}</Label>
              {b > 0 && <Arrow from={[-1.9, y, 0]} to={[-0.9, y, 0]} color={GREY} width={1} head={0.05} />}
              {D.CITY_LIST.map((c, k) => b > 0 && <Label key={c} position={[xs[k], y, 0]} size={0.13} color={c === r.city ? RED : '#94a3b8'}>{c === r.city ? '1' : '0'}</Label>)}
            </group>
          ) : null;
        })}
        {b > 0.6 && <Label position={[0.5, -1.9, 0]} size={0.11} color={INK}>{`${D.CITY_LIST.length} cities → ${D.CITY_LIST.length} columns; no order is invented. For plain linear regression drop one (3 columns).`}</Label>}
      </group>
    );
  }
  if (m === 'ordinal') {
    return (
      <group>
        <Label position={[-3.3, 2.3, 0]} size={0.12} color={INK}>age (years)</Label>
        <Label position={[-1.0, 2.3, 0]} size={0.12} color={INK}>{'band (< 6 new, 6-15 mid, > 15 old)'}</Label>
        <Label position={[2.7, 2.3, 0]} size={0.12} color={INK}>code</Label>
        {E.sample.map((r, i) => {
          const y = 1.8 - i * 0.5, band = D.ageBand(r.age);
          return i / E.sample.length <= a ? (
            <group key={r.id}>
              <Label position={[-3.3, y, 0]} size={0.13} color={INK}>{String(r.age)}</Label>
              <Arrow from={[-2.8, y, 0]} to={[-1.9, y, 0]} color={GREY} width={1} head={0.05} />
              <Label position={[-1.0, y, 0]} size={0.13} color={INK}>{band}</Label>
              {b > 0 && <Arrow from={[-0.2, y, 0]} to={[2.2, y, 0]} color={GREY} width={1} head={0.05} />}
              {b > 0 && <Label position={[2.7, y, 0]} size={0.14} color={RED}>{String(D.BAND_CODE[band])}</Label>}
            </group>
          ) : null;
        })}
        {b > 0.6 && <Label position={[0, -1.9, 0]} size={0.11} color={INK}>order is real here (new &lt; mid &lt; old), so one column 0, 1, 2 is right; for city it would be wrong</Label>}
      </group>
    );
  }
  if (m === 'target') {
    const mx = Math.max(...E.byCity.map((c) => c.mean));
    return (
      <group>
        <Label position={[0, 2.35, 0]} size={0.13} color={INK}>target encoding: replace each city by the mean price of its flats</Label>
        {E.byCity.map((c, k) => <Bar3 key={c.city} x={-3.2 + k * 1.9} y0={-1.5} h={(c.mean / mx) * 3.0 * a} w={0.9} color={c.n < 3 ? '#fca5a5' : '#93c5fd'} top={f1(c.mean)} bottom={c.city} sub={`${c.n} flats`} />)}
        {b > 0.5 && <Label position={[0, -2.45, 0]} size={0.11} color={RED}>Goa has only 2 flats: its "mean" is just those two prices, so it memorises the target (see leakage)</Label>}
      </group>
    );
  }
  const g = E.goa;
  return (
    <group>
      <Label position={[0, 2.35, 0]} size={0.13} color={RED}>leakage: a row's own price must not be inside its own feature</Label>
      {g.map((x, k) => (
        <group key={x.id}>
          <Label position={[-3.4 + k * 4.2, 1.7, 0]} size={0.12} color={INK}>{`Goa flat id ${x.id}: real price ${x.price}`}</Label>
          <Bar3 x={-3.9 + k * 4.2} y0={-1.5} h={(x.naive / 160) * 2.8 * a} w={0.7} color="#fca5a5" top={f1(x.naive)} bottom="naive" sub="includes itself" />
          <Bar3 x={-2.9 + k * 4.2} y0={-1.5} h={(x.loo / 160) * 2.8 * a} w={0.7} color="#86efac" top={f1(x.loo)} bottom="without itself" sub="out-of-fold" />
        </group>
      ))}
      {b > 0.5 && <Label position={[0, -2.35, 0]} size={0.11} color={INK}>{`correlation of the encoded city with price: naive ${f2(E.corrNaive)} (inflated) vs out-of-fold ${f2(E.corrLoo)}`}</Label>}
    </group>
  );
}
export const EncodeMovie = () => (
  <Pick<Enc> label="Encoding" init="onehot" dur={3.4} caption={(k) => ({ onehot: 'One-hot: one 0/1 column per city', ordinal: 'Ordinal: ordered categories become 0, 1, 2', target: 'Target encoding: city → mean price', leak: 'Target encoding leaks unless computed out-of-fold' })[k]}
    items={[['onehot', 'one-hot'], ['ordinal', 'ordinal'], ['target', 'target'], ['leak', 'leakage']]} render={(k) => <EncodeScene m={k} />} />
);

/* ================= 9: feature engineering ================= */
type Fe = 'ratio' | 'log';
function FeScene({ m }: { m: Fe }) {
  const t = useSceneTime(), a = seg(t, 0.2, 1.6), F = D.FE;
  if (m === 'ratio') {
    const items = [{ n: 'size', v: F.corrSize }, { n: 'beds', v: F.corrBeds }, { n: 'size / beds', v: F.corrRatio }];
    return (
      <group>
        <Label position={[0, 2.35, 0]} size={0.13} color={INK}>correlation with price: raw columns vs a new ratio column</Label>
        {items.map((x, k) => <Bar3 key={x.n} x={-2.8 + k * 2.8} y0={0} h={x.v * 2.0 * a} w={0.9} color={x.v >= 0 ? '#93c5fd' : '#fca5a5'} top={f2(x.v)} bottom={x.n} />)}
        <Label position={[0, -1.7, 0]} size={0.11} color={INK}>size per bedroom is a new feature (cheap to build); here it adds little, so validation decides whether to keep it</Label>
        <Label position={[0, -2.05, 0]} size={0.11} color={GREY}>{`other ratios: price per m² (target-based: do NOT use as an input), age², city × size`}</Label>
      </group>
    );
  }
  const H = (hist: typeof F.histPrice, x0: number, title: string, sk: number, lab: (v: number) => string) => {
    const mx = Math.max(...hist.counts), w = 1.0;
    return (
      <group>
        <Label position={[x0 + (hist.counts.length * w) / 2 - 0.5, 2.3, 0]} size={0.12} color={INK}>{title}</Label>
        {hist.counts.map((c, i) => <Rect key={i} x={x0 + i * w * 0.5} y={-1.2 + ((c / mx) * 2.8 * a) / 2} w={w * 0.46} h={Math.max(0.02, (c / mx) * 2.8 * a)} c={BLUE} o={0.8} z={0} />)}
        <Label position={[x0, -1.5, 0]} size={0.09} color={GREY}>{lab(hist.lo)}</Label>
        <Label position={[x0 + (hist.counts.length - 1) * w * 0.5, -1.5, 0]} size={0.09} color={GREY}>{lab(hist.hi)}</Label>
        <Label position={[x0 + 1.7, -1.9, 0]} size={0.12} color={RED}>{`skewness ${f2(sk)}`}</Label>
      </group>
    );
  };
  return (
    <group>
      {H(F.histPrice, -4.4, 'price (₹ lakh)', F.skewPrice, f0)}
      {H(F.histLog, 0.8, 'log(price)', F.skewLog, f2)}
      <Arrow from={[-0.2, 0.3, 0]} to={[0.5, 0.3, 0]} color={GREY} width={1.4} head={0.07} label="log" />
      <Label position={[0, -2.4, 0]} size={0.11} color={INK}>{`skewness = 0 means symmetric; the long right tail (mean ${f1(F.meanPrice)} > median ${f1(F.medianPrice)}) shrinks after the log`}</Label>
    </group>
  );
}
export const FeatureEngMovie = () => (
  <Pick<Fe> label="Feature engineering" init="ratio" dur={3} caption={(k) => (k === 'ratio' ? 'New columns from old ones' : 'Log transform pulls in a long tail')}
    items={[['ratio', 'ratio feature'], ['log', 'log of price']]} render={(k) => <FeScene m={k} />} />
);

/* ================= 10: split + fit on train only ================= */
type Leak = 'right' | 'leaky';
function SplitScene({ m }: { m: Leak }) {
  const t = useSceneTime(), a = seg(t, 0.2, 1.2), b = seg(t, 1.2, 2.4), S = D.SPLIT;
  const fitM = m === 'right' ? S.mTr : S.mAll, fitS = m === 'right' ? S.sTr : S.sAll;
  return (
    <group>
      <Panel p={[-3.9, 1.7, 0]} title="cleaned table" rows={[`${D.N_CLEAN} flats`]} w={1.9} show={a} />
      <Arrow from={[-2.9, 1.7, 0]} to={[-1.9, 1.7, 0]} color={INK} width={1.6} head={0.08} label="split first" />
      <Panel p={[-0.8, 2.3, 0]} title="train" rows={[`${S.nTrain} flats`]} w={1.7} color="#dbeafe" show={a} />
      <Panel p={[-0.8, 1.1, 0]} title="test (locked away)" rows={[`${S.nTest} flats`]} w={1.9} color="#fef3c7" show={a} />
      {b > 0 && <Arrow from={[0.2, 2.3, 0]} to={[1.3, 2.3, 0]} color={BLUE} width={1.6} head={0.08} label="fit" />}
      {b > 0 && <Panel p={[2.9, 2.0, 0]} title={`scaler / imputer (${m === 'right' ? 'train only' : 'all rows'})`} rows={[`mean size ${f1(fitM)}, sd ${f1(fitS)}`, `median age ${m === 'right' ? S.medAgeTrain : S.medAgeAll}`]} w={3.6} color={m === 'right' ? '#dcfce7' : '#fee2e2'} edge={m === 'right' ? GRN : RED} show={b} />}
      {b > 0.4 && <Arrow from={[2.9, 1.3, 0]} to={[2.9, 0.5, 0]} color={m === 'right' ? GRN : RED} width={1.6} head={0.08} label="apply" />}
      {m === 'leaky' && b > 0.4 && <Arrow from={[0.2, 1.1, 0]} to={[1.2, 1.9, 0]} color={RED} width={2.2} head={0.09} label="test data leaks in" />}
      <Label position={[0, -0.15, 0]} size={0.11} color={INK}>{`test flats' size z-scores (correct scaler vs leaky scaler):`}</Label>
      {S.diffs.map((d, i) => (
        <Label key={d.id} position={[i < 3 ? -3.0 + i * 3.0 : -1.5 + (i - 3) * 3.0, i < 3 ? -0.55 : -1.0, 0]} size={0.1} color={i % 2 ? GREY : INK}>{`${d.size.toFixed(0)} m²: ${f2(d.zCorrect)} / ${f2(d.zLeaky)}`}</Label>
      ))}
      {b > 0.6 && <Label position={[0, -1.6, 0]} size={0.12} color={m === 'right' ? GRN : RED}>{m === 'right' ? 'test rows are transformed with numbers learned from training rows only: like real new data' : `the test set helped choose the mean and sd: small shift here (up to ${f2(S.maxShift)} in z), large when data is tiny or has outliers`}</Label>}
      <Label position={[0, -2.1, 0]} size={0.11} color={INK}>{`same rule for imputers, encoders, selection, PCA: fit(train) → transform(train, test). Cross-validation: refit inside every fold.`}</Label>
    </group>
  );
}
export const SplitMovie = () => (
  <Pick<Leak> label="Fitting transforms" init="right" dur={3.6} caption={(k) => (k === 'right' ? 'Fit on train rows, apply to test rows' : 'Leak: fitting on all rows uses the test set')}
    items={[['right', 'fit on train only'], ['leaky', 'fit on all rows (leak)']]} render={(k) => <SplitScene m={k} />} />
);

/* ================= 11: feature selection ================= */
type Sel = 'filter' | 'wrapper' | 'embedded';
function SelectScene({ m }: { m: Sel }) {
  const t = useSceneTime(), a = seg(t, 0.2, 1.6);
  const names = D.FEATS;
  if (m === 'filter') {
    const mxMi = Math.max(...D.FILTER.map((f) => f.mi));
    return (
      <group>
        <Label position={[0, 2.4, 0]} size={0.12} color={INK}>filter: score each feature against the price alone (training rows)</Label>
        {D.FILTER.map((f, k) => (
          <group key={f.f}>
            <Bar3 x={-4.2 + k * 1.2 - 0.3} y0={0} h={Math.abs(f.corr) * 1.8 * a} w={0.5} color="#93c5fd" top={f2(Math.abs(f.corr))} />
            <Bar3 x={-4.2 + k * 1.2 + 0.3} y0={0} h={(f.mi / mxMi) * 1.8 * a} w={0.5} color="#86efac" top={f2(f.mi)} />
            <Label position={[-4.2 + k * 1.2, k % 2 ? -0.58 : -0.3, 0]} size={0.085} color={INK}>{f.f}</Label>
          </group>
        ))}
        <Label position={[-2.4, -1.15, 0]} size={0.1} color="#1d4ed8">blue: |correlation|</Label>
        <Label position={[1.4, -1.15, 0]} size={0.1} color={GRN}>green: mutual information (nats)</Label>
        <Label position={[0, -1.6, 0]} size={0.11} color={INK}>size and size_sqft score identically (same information twice); a filter cannot see that they are redundant</Label>
        <Label position={[0, -2.0, 0]} size={0.11} color={GREY}>mutual information also catches non-linear links, but with 21 flats it is noisy (age scores 0.35 with correlation 0.13)</Label>
      </group>
    );
  }
  if (m === 'wrapper') {
    const bars = [{ n: 'no features (mean price)', v: D.WRAPPER.baseline }, ...D.WRAPPER.steps.map((s, i) => ({ n: `+ ${s.feature}`, v: s.cv, i })), { n: 'all 8 features', v: D.WRAPPER.allCv }];
    return (
      <group>
        <Label position={[0, 2.4, 0]} size={0.12} color={INK}>wrapper: forward selection, scored by leave-one-out error of a real model</Label>
        {bars.map((b, k) => <Bar3 key={b.n} x={-3.6 + k * 2.4} y0={-1.3} h={(b.v / 35) * 3.2 * a} w={1.0} color={k === 0 ? '#cbd5e1' : k === bars.length - 1 ? '#fca5a5' : '#86efac'} top={f1(b.v)} bottom={b.n} />)}
        <Label position={[0, -2.5, 0]} size={0.11} color={INK}>{`it stops when no feature lowers the error: kept ${D.WRAPPER.chosen.join(', ')}; using all 8 is worse (${f1(D.WRAPPER.allCv)})`}</Label>
      </group>
    );
  }
  const P = D.LASSO.paths[D.LASSO_PICK], w = P.w;
  return (
    <group>
      <Label position={[0, 2.4, 0]} size={0.12} color={INK}>{`embedded: L1 (lasso) weights, strength λ = ${P.lambda}; features and price standardised`}</Label>
      {w.map((v, k) => (
        <group key={names[k]}>
          <Bar3 x={-4.2 + k * 1.2} y0={0} h={v * 3.0 * a} w={0.6} color={Math.abs(v) < 1e-6 ? '#e2e8f0' : v > 0 ? '#93c5fd' : '#fca5a5'} top={Math.abs(v) < 1e-6 ? '0' : f2(v)} />
          <Label position={[-4.2 + k * 1.2, -1.3, 0]} size={0.085} color={INK}>{names[k]}</Label>
        </group>
      ))}
      <Label position={[0, -1.8, 0]} size={0.11} color={INK}>{`non-zero weights as λ grows: ${D.LASSO.paths.map((p) => `λ ${p.lambda}: ${p.nonzero}`).join(',  ')}`}</Label>
      <Label position={[0, -2.2, 0]} size={0.11} color={GREY}>the model drops features by setting their weight exactly to 0 while it trains</Label>
    </group>
  );
}
export const SelectMovie = () => (
  <Pick<Sel> label="Selection method" init="filter" dur={3.4} caption={(k) => ({ filter: 'Filter: score features alone', wrapper: 'Wrapper: try subsets with the model', embedded: 'Embedded: L1 zeroes weights while training' })[k]}
    items={[['filter', 'filter'], ['wrapper', 'wrapper'], ['embedded', 'embedded (L1)']]} render={(k) => <SelectScene m={k} />} />
);

/* ================= 12: multicollinearity ================= */
function CollinScene() {
  const t = useSceneTime(), a = seg(t, 0.2, 1.8), b = seg(t, 1.8, 3.4), n = D.NUMF.length, C = 0.62, x0 = -4.0, y0 = 1.5;
  const col = (v: number) => (v >= 0 ? `rgb(${255 - Math.round(v * 120)},${255 - Math.round(v * 190)},${255 - Math.round(v * 200)})` : `rgb(${255 + Math.round(v * 190)},${255 + Math.round(v * 120)},255)`);
  const lg = (v: number) => Math.min(1, Math.log10(Math.max(1, v)) / 5.6);
  const vifNames = D.NUMF_NAMES;
  return (
    <group>
      <Label position={[x0 + (C * n) / 2 - C / 2, 2.35, 0]} size={0.12} color={INK}>correlation matrix</Label>
      {D.CORRMAT.map((row, i) => row.map((v, j) => (
        <group key={`${i}${j}`}>
          <Rect x={x0 + j * C} y={y0 - i * C} w={C * 0.94} h={C * 0.94} c={col(v)} o={a} />
          {a > 0.5 && <Label position={[x0 + j * C, y0 - i * C, 0.02]} size={0.1} color={INK}>{f2(v)}</Label>}
        </group>
      )))}
      {vifNames.map((nm, i) => <Label key={nm} position={[x0 - 0.35, y0 - i * C, 0]} size={0.085} color={INK} anchorX="right">{nm}</Label>)}
      {vifNames.map((nm, j) => <Label key={nm} position={[x0 + j * C, y0 - n * C + 0.1, 0]} size={0.075} color={GREY}>{nm.replace('size_per_bed', 'p/bed').replace('size_sqft', 'sqft')}</Label>)}
      <Label position={[2.5, 2.35, 0]} size={0.12} color={INK}>VIF (variance inflation factor)</Label>
      {D.VIF.map((v, i) => <Bar3 key={i} x={0.9 + i * 0.9} y0={-0.2} h={lg(v) * 2.2 * b} w={0.55} color={v > 10 ? '#fca5a5' : '#86efac'} top={v > 1000 ? '>1000' : f1(v)} bottom={vifNames[i].replace('size_per_bed', 'per_bed').replace('size_sqft', 'sqft')} />)}
      <Label position={[2.9, -0.95, 0]} size={0.085} color={GREY}>bar height is log scale</Label>
      {b > 0.8 && <Lines x={-5.0} y={-2.0} size={0.1} gap={0.26} rows={[
        { t: `VIF = 1 / (1 − R²), where R² comes from predicting that column from the others. Above 5-10 is a warning.`, c: INK },
        { t: `size alone: ${f2(D.COLLIN_FIT.wSizeOnly)} lakh per m². With size_sqft (same thing in other units) added: ${f1(D.COLLIN_FIT.wSizeBoth)} and +${f1(D.COLLIN_FIT.wSqftBoth)}: unstable.`, c: RED },
        { t: `drop size_sqft: VIFs ${D.VIF_AFTER.vif.map((v) => f1(v)).join(', ')} (size, beds still tangled, r = ${f2(D.CORRMAT[0][2])}); also drop beds: ${D.VIF_AFTER2.vif.map((v) => f1(v)).join(', ')}`, c: GRN },
      ]} />}
    </group>
  );
}
export const CollinMovie = () => <Plain dur={5.4} cap="Correlation grid and VIF expose redundant columns"><CollinScene /></Plain>;

/* ================= 13: the full pipeline ================= */
function PipeScene() {
  const t = useSceneTime(), P = D.PIPE;
  const top = [
    { h: 'raw table', l: [`${P.raw} rows`, '5 columns'], c: '#fee2e2' },
    { h: 'remove duplicates', l: [`${P.raw} → ${P.dedup} rows`, '2 exact, 1 near'], c: '#fef3c7' },
    { h: 'impute + flags', l: [`${D.MISSING.cells} blanks filled`, 'median / mode / model'], c: '#fef3c7' },
    { h: 'treat outliers', l: [`${P.dedup} → ${P.clean} rows`, 'typo row removed'], c: '#fef3c7' },
    { h: 'split', l: [`train ${P.train}`, `test ${P.test}`], c: '#dbeafe' },
  ];
  const bot = [
    { h: 'scale', l: ['fit on train', 'apply to both'], c: '#dcfce7' },
    { h: 'encode', l: ['one-hot city', 'ordinal age band'], c: '#dcfce7' },
    { h: 'engineer', l: ['log price (target)', 'ratios'], c: '#dcfce7' },
    { h: 'select', l: [`${P.features} → ${P.kept} features`, 'VIF checked'], c: '#dcfce7' },
    { h: 'model', l: ['train, validate', 'test once'], c: '#e9d5ff' },
  ];
  const all = [...top, ...bot];
  return (
    <group>
      {all.map((b, i) => {
        const s = seg(t, 0.2 + i * 0.45, 0.8 + i * 0.45), row = i < 5 ? 0 : 1, k = i % 5, x = -4.0 + k * 2.0, y = row === 0 ? 1.4 : -0.9;
        return s > 0 ? (
          <group key={b.h}>
            <Panel p={[x, y, 0]} title={b.h} rows={b.l} w={1.8} color={b.c} show={s} />
            {k < 4 && s > 0.6 && <Arrow from={[x + 0.95, y, 0]} to={[x + 1.05, y, 0]} color={INK} width={1.6} head={0.07} />}
          </group>
        ) : null;
      })}
      {t > 2.8 && <Arrow from={[4.0, 1.0, 0]} to={[-4.0, -0.2, 0]} color={GREY} width={1} head={0.07} />}
      {t > 4.6 && <Label position={[0, -2.1, 0]} size={0.12} color={INK}>Top row: shape the table (stats from training rows). Bottom row: fit on train, apply to test. In code this is one Pipeline, so cross-validation refits every step.</Label>}
    </group>
  );
}
export const PipelineMovie = () => <Plain dur={6.5} cap="The whole pre-processing pipeline"><PipeScene /></Plain>;
