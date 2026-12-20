/**
 * Data pre-processing on a small raw house table: missing values → median imputation, duplicate removal,
 * IQR outlier detection and capping, standardization vs min-max scaling, one-hot encoding, and fitting the
 * scaler on the training rows only. All values are computed from the RAW table below.
 */
import { Edges, Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Arrow } from '../kit/arch';

type Row = { size: number | null; beds: number; city: string; price: number };
export const RAW: Row[] = [
  { size: 82, beds: 2, city: 'Pune', price: 52 }, { size: 120, beds: 3, city: 'Delhi', price: 78 },
  { size: null, beds: 2, city: 'Pune', price: 49 }, { size: 150, beds: 4, city: 'Mumbai', price: 118 },
  { size: 95, beds: 2, city: 'Delhi', price: 60 }, { size: 120, beds: 3, city: 'Delhi', price: 78 },
  { size: 64, beds: 1, city: 'Pune', price: 41 }, { size: 210, beds: 4, city: 'Mumbai', price: 410 },
  { size: 132, beds: 3, city: 'Mumbai', price: 96 }, { size: null, beds: 3, city: 'Delhi', price: 74 },
];
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length / 2; return s.length % 2 ? s[Math.floor(m)] : (s[m - 1] + s[m]) / 2; };
const quant = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b), p = (s.length - 1) * q, lo = Math.floor(p); return s[lo] + (s[Math.ceil(p)] - s[lo]) * (p - lo); };
export const MED_SIZE = median(RAW.filter((r) => r.size !== null).map((r) => r.size as number));
const FILLED = RAW.map((r) => ({ ...r, size: r.size ?? MED_SIZE }));
export const DUP = FILLED.findIndex((r, i) => FILLED.slice(0, i).some((q) => q.size === r.size && q.beds === r.beds && q.city === r.city && q.price === r.price));
const DEDUP = FILLED.filter((_, i) => i !== DUP);
const prices = DEDUP.map((r) => r.price);
export const Q1 = quant(prices, 0.25), Q3 = quant(prices, 0.75), IQR = Q3 - Q1, HI = Q3 + 1.5 * IQR, LO = Q1 - 1.5 * IQR;
const sizes = DEDUP.map((r) => r.size);
export const MU = sizes.reduce((a, b) => a + b, 0) / sizes.length, SD = Math.sqrt(sizes.reduce((a, b) => a + (b - MU) ** 2, 0) / sizes.length);
export const MIN = Math.min(...sizes), MAX = Math.max(...sizes);
const CITIES = ['Delhi', 'Mumbai', 'Pune'];

const INK = '#0f172a';
const COLS = ['size', 'beds', 'city', 'price'];
function Cell({ x, y, text, color = '#f8fafc', w = 0.95 }: { x: number; y: number; text: string; color?: string; w?: number }) {
  return (
    <group position={[x, y, 0]}>
      <mesh><boxGeometry args={[w, 0.32, 0.06]} /><meshStandardMaterial color={color} /><Edges color="#94a3b8" /></mesh>
      <Label position={[0, 0, 0.05]} size={0.12} color={INK}>{text}</Label>
    </group>
  );
}
function Table({ rows, hl, x0 = -4.4, fade = -1, sizeText }: { rows: Row[]; hl: (i: number, c: number) => string | undefined; x0?: number; fade?: number; sizeText?: (r: Row, i: number) => string }) {
  return (
    <group>
      {COLS.map((c, j) => <Label key={c} position={[x0 + j * 1.0, 2.0, 0]} size={0.12} color="#475569">{c}</Label>)}
      {rows.map((r, i) => (
        <group key={i} position={[0, 0, 0]} scale={i === fade ? 0.0001 : 1}>
          {[sizeText ? sizeText(r, i) : r.size === null ? '?' : String(r.size), String(r.beds), r.city, String(r.price)].map((v, j) => (
            <Cell key={j} x={x0 + j * 1.0} y={1.65 - i * 0.36} text={v} color={hl(i, j)} />
          ))}
        </group>
      ))}
    </group>
  );
}

/* 1. missing values + duplicates */
function CleanScene() {
  const t = useSceneTime(), fill = seg(t, 0.5, 1.5), dup = seg(t, 2.0, 3.0);
  return (
    <group>
      <Table rows={RAW} fade={dup >= 1 ? DUP : -1}
        sizeText={(r) => (r.size === null ? (fill > 0.5 ? `${MED_SIZE}` : '?') : String(r.size))}
        hl={(i, j) => (j === 0 && RAW[i].size === null ? (fill > 0.5 ? '#bbf7d0' : '#fecaca') : i === DUP && dup > 0 ? '#fde68a' : undefined)} />
      <group position={[0.4, 1.2, 0]}>
        <Label position={[0, 0.3, 0]} size={0.14} color={INK} anchorX="left">{`2 missing sizes → median ${MED_SIZE} m²`}</Label>
        <Label position={[0, 0.0, 0]} size={0.12} color="#475569" anchorX="left">median, not mean: not pulled by extreme houses</Label>
        {dup > 0 && <Label position={[0, -0.5, 0]} size={0.14} color="#b45309" anchorX="left">{`row ${DUP + 1} repeats row 2 exactly → dropped`}</Label>}
        {dup >= 1 && <Label position={[0, -0.8, 0]} size={0.12} color="#475569" anchorX="left">{`${RAW.length} rows → ${DEDUP.length} rows`}</Label>}
      </group>
    </group>
  );
}
/* 2. outliers with the IQR rule */
function OutlierScene() {
  const t = useSceneTime(), show = seg(t, 0.3, 1.3), cap = seg(t, 2.2, 3.0);
  const X = (p: number) => -4.2 + ((Math.min(p, 420) - 30) / 390) * 8.4;
  return (
    <group>
      <Line points={[[-4.3, 0, 0], [4.3, 0, 0]]} color="#94a3b8" lineWidth={1.4} />
      {[50, 100, 200, 300, 400].map((v) => <Label key={v} position={[X(v), -0.35, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
      {show > 0 && <>
        <mesh position={[(X(Q1) + X(Q3)) / 2, 0, -0.02]}><boxGeometry args={[X(Q3) - X(Q1), 0.6, 0.04]} /><meshStandardMaterial color="#bfdbfe" /></mesh>
        <Line points={[[X(HI), -0.55, 0], [X(HI), 0.55, 0]]} color="#dc2626" lineWidth={2} dashed dashSize={0.08} gapSize={0.05} />
        <Label position={[X(HI), 0.8, 0]} size={0.12} color="#dc2626">{`upper fence Q3 + 1.5·IQR = ${HI.toFixed(1)}`}</Label>
        <Label position={[(X(Q1) + X(Q3)) / 2, -0.75, 0]} size={0.11} color="#1d4ed8">{`IQR box: Q1 ${Q1.toFixed(1)} – Q3 ${Q3.toFixed(1)}`}</Label>
      </>}
      {prices.map((p, i) => {
        const out = p > HI, px = out && cap > 0 ? X(p) + (X(HI) - X(p)) * cap : X(p);
        return <mesh key={i} position={[px, 0.15 + (i % 2) * 0.12, 0.05]}><sphereGeometry args={[0.09, 14, 14]} /><meshStandardMaterial color={out ? '#dc2626' : '#1d4ed8'} /></mesh>;
      })}
      <Label position={[0, 1.7, 0]} size={0.14} color={INK}>prices (₹ lakh) of the 9 de-duplicated houses</Label>
      {cap > 0 && <Label position={[0, -1.5, 0]} size={0.13} color="#dc2626">{`410 is above the fence: a typo or a mansion? check it; here it is capped at ${HI.toFixed(1)} (winsorizing)`}</Label>}
    </group>
  );
}
/* 3. scaling: standardization vs min-max */
function ScaleScene() {
  const t = useSceneTime(), u = seg(t, 0.4, 1.8);
  const row = (y: number, label: string, vals: number[], lo: number, hi: number, fmt: (v: number) => string, color: string) => (
    <group>
      <Label position={[-4.6, y + 0.35, 0]} size={0.13} color={INK} anchorX="left">{label}</Label>
      <Line points={[[-3.6, y, 0], [3.6, y, 0]]} color="#94a3b8" lineWidth={1.2} />
      <Label position={[-3.6, y - 0.3, 0]} size={0.1} color="#64748b">{fmt(lo)}</Label>
      <Label position={[3.6, y - 0.3, 0]} size={0.1} color="#64748b">{fmt(hi)}</Label>
      {vals.map((v, i) => <mesh key={i} position={[-3.6 + ((v - lo) / (hi - lo)) * 7.2, y, 0.04]}><sphereGeometry args={[0.08, 12, 12]} /><meshStandardMaterial color={color} /></mesh>)}
    </group>
  );
  return (
    <group>
      {row(1.3, 'size in m² (raw)', sizes, 40, 220, (v) => String(v), '#64748b')}
      {u > 0 && row(0.0, `standardized: z = (x − ${MU.toFixed(1)}) / ${SD.toFixed(1)}`, sizes.map((s) => (s - MU) / SD), -2, 3, (v) => v.toFixed(0), '#7c3aed')}
      {u > 0.5 && row(-1.3, `min-max: (x − ${MIN}) / (${MAX} − ${MIN})`, sizes.map((s) => (s - MIN) / (MAX - MIN)), 0, 1, (v) => v.toFixed(0), '#0f766e')}
      {u >= 1 && <Label position={[0, -2.2, 0]} size={0.12} color={INK}>standardized: mean 0, sd 1 · min-max: squeezed into 0–1 · same order, new units</Label>}
    </group>
  );
}
/* 4. one-hot encoding + fit on train only */
function EncodeScene() {
  const t = useSceneTime(), u = seg(t, 0.4, 1.6), leak = seg(t, 2.2, 3.2);
  const rows = DEDUP.slice(0, 6);
  return (
    <group>
      <Label position={[-3.9, 2.0, 0]} size={0.12} color="#475569">city</Label>
      {rows.map((r, i) => <Cell key={i} x={-3.9} y={1.65 - i * 0.36} text={r.city} />)}
      {u > 0 && <Arrow from={[-3.3, 0.75, 0]} to={[-2.2, 0.75, 0]} color={INK} width={1.8} head={0.08} label="one-hot" />}
      {u > 0 && CITIES.map((c, j) => (
        <group key={c}>
          <Label position={[-1.5 + j * 1.0, 2.0, 0]} size={0.11} color="#475569">{`city_${c}`}</Label>
          {rows.map((r, i) => <Cell key={i} x={-1.5 + j * 1.0} y={1.65 - i * 0.36} text={r.city === c ? '1' : '0'} color={r.city === c ? '#bbf7d0' : undefined} />)}
        </group>
      ))}
      {u >= 1 && <Label position={[2.4, 1.3, 0]} size={0.12} color={INK} anchorX="left">one 0/1 column per city: no fake order</Label>}
      {leak > 0 && (
        <group position={[0, -1.25, 0]}>
          <mesh position={[-2.2, 0, 0]}><boxGeometry args={[3.0, 0.5, 0.08]} /><meshStandardMaterial color="#bfdbfe" /></mesh>
          <Label position={[-2.2, 0, 0.06]} size={0.12} color={INK}>train rows: fit mean, sd, median</Label>
          <mesh position={[2.1, 0, 0]}><boxGeometry args={[2.4, 0.5, 0.08]} /><meshStandardMaterial color="#fde68a" /></mesh>
          <Label position={[2.1, 0, 0.06]} size={0.12} color={INK}>test rows: only apply</Label>
          <Arrow from={[-0.7, 0.0, 0]} to={[0.85, 0.0, 0]} color="#16a34a" width={2} head={0.08} />
          <Label position={[0, -0.6, 0]} size={0.12} color="#dc2626">fitting on test data leaks information → scores look better than they are</Label>
        </group>
      )}
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string) => <Movie3D duration={dur} once camera={[0, 0, 10.4]} caption={() => cap}>{node}</Movie3D>;
export const CleanMovie = () => mv(<CleanScene />, 3.4, 'Missing values and duplicates');
export const OutlierMovie = () => mv(<OutlierScene />, 3.4, 'Outliers: the IQR rule');
export const ScaleMovie = () => mv(<ScaleScene />, 2.4, 'Feature scaling');
export const EncodeMovie = () => mv(<EncodeScene />, 3.6, 'Encoding and fit-on-train-only');
