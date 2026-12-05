/**
 * Retrieval evaluation metrics computed on one ranked list of 10 results with graded relevance.
 * Query: "how do I get a refund?". Relevant docs: R3 (grade 3, the exact answer), R2 (grade 2), R1 (grade 1).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

/** relevance grade of each rank position (0 = not relevant) for the baseline ranking */
export const BASE: number[] = [0, 3, 0, 0, 1, 0, 2, 0, 0, 0];
export const TOTAL_REL = BASE.filter((g) => g > 0).length;
export const precisionAt = (r: number[], k: number) => r.slice(0, k).filter((g) => g > 0).length / k;
export const recallAt = (r: number[], k: number) => r.slice(0, k).filter((g) => g > 0).length / TOTAL_REL;
export const rr = (r: number[]) => { const i = r.findIndex((g) => g > 0); return i < 0 ? 0 : 1 / (i + 1); };
export const ap = (r: number[]) => { let hits = 0, s = 0; r.forEach((g, i) => { if (g > 0) { hits++; s += hits / (i + 1); } }); return s / TOTAL_REL; };
const gain = (g: number) => 2 ** g - 1;
export const dcg = (r: number[], k = 10) => r.slice(0, k).reduce((s, g, i) => s + gain(g) / Math.log2(i + 2), 0);
export const ndcg = (r: number[], k = 10) => dcg(r, k) / dcg([...r].sort((a, b) => b - a), k);
/** move the grade-3 document to rank `pos` (1-based), shifting others */
export function moveBest(pos: number) { const rest = BASE.filter((g) => g !== 3); rest.splice(pos - 1, 0, 3); return rest; }
const f3 = (v: number) => v.toFixed(3);
const GCOL = ['#ffffff', '#fde68a', '#fdba74', '#86efac'];
const GEDGE = ['#cbd5e1', '#b45309', '#c2410c', '#15803d'];
const TITLES: Record<number, string> = { 3: 'Refunds are issued within 5 days', 2: 'How to request a refund in the app', 1: 'Refund policy for annual plans' };

function List({ r, k = 10, x = -2.9, y = 2.0, hlTop = 0 }: { r: number[]; k?: number; x?: number; y?: number; hlTop?: number }) {
  return (
    <group position={[x, y, 0]}>
      {r.map((g, i) => (
        <group key={i} position={[0, -i * 0.42, 0]}>
          <RoundedBox args={[3.9, 0.36, 0.1]} radius={0.05}><meshStandardMaterial color={GCOL[g]} transparent opacity={i < k ? 1 : 0.3} /></RoundedBox>
          <Line points={[[-1.95, -0.18, 0.06], [1.95, -0.18, 0.06], [1.95, 0.18, 0.06], [-1.95, 0.18, 0.06], [-1.95, -0.18, 0.06]]} color={i < hlTop ? '#2563eb' : GEDGE[g]} lineWidth={i < hlTop ? 2.4 : 1.1} />
          <Label position={[-1.85, 0, 0.08]} size={0.12} color="#0f172a" anchorX="left">{`${i + 1}. ${g > 0 ? TITLES[g] : 'not relevant'}`}</Label>
          {g > 0 && <Label position={[1.85, 0, 0.08]} size={0.12} color={GEDGE[g]} anchorX="right">{`grade ${g}`}</Label>}
        </group>
      ))}
      {k < 10 && <Line points={[[-2.1, -k * 0.42 + 0.21, 0.1], [2.1, -k * 0.42 + 0.21, 0.1]]} color="#2563eb" lineWidth={3} />}
      {k < 10 && <Label position={[2.2, -k * 0.42 + 0.21, 0.1]} size={0.12} color="#2563eb" anchorX="left">{`cut at k = ${k}`}</Label>}
    </group>
  );
}
function Lines({ x, y, lines }: { x: number; y: number; lines: [string, string, number][] }) {
  return <group position={[x, y, 0]}>{lines.map(([t, c, s], i) => <Label key={i} position={[0, -i * 0.42, 0]} size={s} color={c}>{t}</Label>)}</group>;
}

/* ---------- 1. the ranked list ---------- */
export function ListMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'One query, 10 ranked results; humans marked 3 as relevant (grade 3 = perfect answer)'}>
      <group>
        <List r={BASE} />
        <Lines x={2.6} y={1.2} lines={[['query: "how do I get a refund?"', '#b91c1c', 0.17], ['relevance labels = the answer key', '#334155', 0.15], ['metrics compare the ranking', '#475569', 0.14], ['against these labels', '#475569', 0.14]]} />
      </group>
    </Movie3D>
  );
}

/* ---------- 2. precision@k and recall@k ---------- */
function PRScene({ k }: { k: number }) {
  const hits = BASE.slice(0, k).filter((g) => g > 0).length;
  return (
    <group>
      <List r={BASE} k={k} hlTop={k} />
      <Lines x={2.7} y={1.4} lines={[
        [`relevant in top ${k}: ${hits}`, '#334155', 0.17],
        [`precision@${k} = ${hits} / ${k} = ${f3(precisionAt(BASE, k))}`, '#2563eb', 0.17],
        [`recall@${k} = ${hits} / ${TOTAL_REL} = ${f3(recallAt(BASE, k))}`, '#15803d', 0.17],
        ['precision: how much of what I show is good', '#475569', 0.13],
        ['recall: how much of the good did I find', '#475569', 0.13],
      ]} />
    </group>
  );
}
export function PRMovie() {
  const [k, setK] = useState(5);
  return (
    <Movie3D key={k} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Larger k: recall can only go up, precision usually goes down'}
      controls={<label className="m3d-range">k <b>{k}</b><input type="range" min={1} max={10} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} /></label>}>
      <PRScene k={k} />
    </Movie3D>
  );
}

/* ---------- 3. MRR ---------- */
export const QUERIES3: { q: string; r: number[] }[] = [
  { q: 'how do I get a refund?', r: BASE },
  { q: 'reset password', r: [3, 0, 0, 1, 0, 0, 0, 0, 0, 0] },
  { q: 'change delivery address', r: [0, 0, 0, 0, 2, 0, 0, 0, 1, 0] },
];
function MrrScene() {
  const t = useSceneTime();
  const k = Math.min(3, Math.floor(seg(t, 0.3, 4) * 4));
  return (
    <group>
      {QUERIES3.map((q, qi) => (
        <group key={qi} position={[-1.4, 1.6 - qi * 1.2, 0]}>
          <Label position={[-3.1, 0.35, 0]} size={0.14} color="#334155" anchorX="left">{`"${q.q}"`}</Label>
          {q.r.map((g, i) => (
            <group key={i} position={[-2.9 + i * 0.5, 0, 0]}>
              <mesh><boxGeometry args={[0.42, 0.32, 0.12]} /><meshStandardMaterial color={GCOL[g]} /></mesh>
              <Line points={[[-0.21, -0.16, 0.07], [0.21, -0.16, 0.07], [0.21, 0.16, 0.07], [-0.21, 0.16, 0.07], [-0.21, -0.16, 0.07]]} color={i === q.r.findIndex((x) => x > 0) && qi < k ? '#dc2626' : GEDGE[g]} lineWidth={i === q.r.findIndex((x) => x > 0) && qi < k ? 3 : 1} />
              <Label position={[0, 0, 0.08]} size={0.11} color="#0f172a">{String(i + 1)}</Label>
            </group>
          ))}
          {qi < k && <Label position={[3.0, 0, 0]} size={0.16} color="#b45309" anchorX="left">{`first relevant at ${q.r.findIndex((x) => x > 0) + 1} → 1/${q.r.findIndex((x) => x > 0) + 1} = ${f3(rr(q.r))}`}</Label>}
        </group>
      ))}
      {k === 3 && <Label position={[0, -2.0, 0]} size={0.18} color="#15803d">{`MRR = (${QUERIES3.map((q) => f3(rr(q.r))).join(' + ')}) / 3 = ${f3(QUERIES3.reduce((s, q) => s + rr(q.r), 0) / 3)}`}</Label>}
    </group>
  );
}
export function MrrMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Reciprocal rank: 1 / position of the FIRST relevant result. MRR averages it over queries'}>
      <MrrScene />
    </Movie3D>
  );
}

/* ---------- 4. average precision ---------- */
function ApScene() {
  const hits: [number, number][] = [];
  let h = 0;
  BASE.forEach((g, i) => { if (g > 0) { h++; hits.push([i + 1, h / (i + 1)]); } });
  return (
    <group>
      <List r={BASE} />
      <Lines x={2.7} y={1.5} lines={[
        ...hits.map(([rank, p], i) => [`hit ${i + 1} at rank ${rank}: precision@${rank} = ${i + 1}/${rank} = ${f3(p)}`, '#2563eb', 0.14] as [string, string, number]),
        [`AP = (${hits.map(([, p]) => f3(p)).join(' + ')}) / ${TOTAL_REL} = ${f3(ap(BASE))}`, '#15803d', 0.16],
        ['MAP = mean of AP over all queries', '#475569', 0.13],
      ]} />
    </group>
  );
}
export function ApMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Average precision: take precision at every rank where a relevant result appears, then average'}>
      <ApScene />
    </Movie3D>
  );
}

/* ---------- 5. nDCG ---------- */
function NdcgScene({ ideal }: { ideal: boolean }) {
  const t = useSceneTime();
  const r = ideal ? [...BASE].sort((a, b) => b - a) : BASE;
  const g = ease(seg(t, 0.2, 1.2));
  return (
    <group>
      {r.map((gr, i) => {
        const v = gain(gr) / Math.log2(i + 2);
        return (
          <group key={i} position={[-4.1 + i * 0.62, -1.6, 0]}>
            <mesh position={[0, Math.max(0.02, (v / 7) * 2.4 * g) / 2, 0]}><boxGeometry args={[0.42, Math.max(0.02, (v / 7) * 2.4 * g), 0.2]} /><meshStandardMaterial color={GCOL[gr] === '#ffffff' ? '#e2e8f0' : GCOL[gr]} /></mesh>
            {gr > 0 && <Label position={[0, (v / 7) * 2.4 + 0.18, 0]} size={0.11} color="#0f172a">{v.toFixed(2)}</Label>}
            <Label position={[0, -0.2, 0]} size={0.12} color="#475569">{String(i + 1)}</Label>
          </group>
        );
      })}
      <Lines x={2.8} y={1.9} lines={[
        ['gain = 2^grade − 1  (3 → 7, 2 → 3, 1 → 1)', '#334155', 0.14],
        ['discount = log₂(rank + 1)', '#334155', 0.14],
        [`DCG = Σ gain / discount = ${dcg(r).toFixed(3)}`, ideal ? '#15803d' : '#2563eb', 0.16],
        [`ideal DCG (best order) = ${dcg([...BASE].sort((a, b) => b - a)).toFixed(3)}`, '#15803d', 0.15],
        [`nDCG = ${dcg(r).toFixed(3)} / ${dcg([...BASE].sort((a, b) => b - a)).toFixed(3)} = ${f3(ndcg(r))}`, '#b45309', 0.18],
      ]} />
      <Label position={[-1.3, 1.0, 0]} size={0.14} color="#475569">bar = what each rank contributes</Label>
    </group>
  );
}
export function NdcgMovie() {
  const [ideal, setIdeal] = useState(false);
  return (
    <Movie3D key={String(ideal)} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => (ideal ? 'The ideal ranking: best documents first. Its DCG is the maximum possible' : 'Our ranking: good documents lower down are worth less (log discount)')}
      controls={<div className="lsn-pills" role="group" aria-label="Ranking"><button type="button" aria-pressed={!ideal} onClick={() => setIdeal(false)}>Our ranking</button><button type="button" aria-pressed={ideal} onClick={() => setIdeal(true)}>Ideal ranking</button></div>}>
      <NdcgScene ideal={ideal} />
    </Movie3D>
  );
}

/* ---------- 6. move the best document ---------- */
function MoveScene({ pos }: { pos: number }) {
  const r = moveBest(pos);
  return (
    <group>
      <List r={r} />
      <Lines x={2.7} y={1.5} lines={[
        [`best answer at rank ${pos}`, '#15803d', 0.17],
        [`precision@5 = ${f3(precisionAt(r, 5))}`, '#2563eb', 0.15],
        [`recall@5 = ${f3(recallAt(r, 5))}`, '#2563eb', 0.15],
        [`reciprocal rank = ${f3(rr(r))}`, '#c2410c', 0.15],
        [`average precision = ${f3(ap(r))}`, '#7c3aed', 0.15],
        [`nDCG@10 = ${f3(ndcg(r))}`, '#b45309', 0.15],
      ]} />
    </group>
  );
}
export function MoveMovie() {
  const [pos, setPos] = useState(2);
  return (
    <Movie3D key={pos} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Move the perfect answer and watch which metrics care about its exact position'}
      controls={<label className="m3d-range">rank of the best answer <b>{pos}</b><input type="range" min={1} max={10} step={1} value={pos} onChange={(e) => setPos(Number(e.target.value))} /></label>}>
      <MoveScene pos={pos} />
    </Movie3D>
  );
}
