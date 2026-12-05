/**
 * Few-shot / in-context learning with a transparent toy next-token model for review sentiment.
 * Its two label logits = weak built-in word knowledge + one vote per prompt example
 * (content match × beta + a flat label vote gamma), with later examples weighted more (recency rho).
 * The flat vote and the recency weight reproduce the majority-label and recency biases measured in real
 * LLMs (Zhao et al., 2021), and contextual calibration is the real fix from that paper.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const LAB = ['positive', 'negative'] as const;
export interface Ex { text: string; y: number }
/** labelled examples we can put in the prompt */
export const POOL: Ex[] = [
  { text: 'Battery lasts all day, very happy', y: 0 },
  { text: 'Screen cracked after one week', y: 1 },
  { text: 'Fast delivery and the sound is lovely', y: 0 },
  { text: 'Stopped charging, total waste of money', y: 1 },
  { text: 'Comfortable fit, works perfectly', y: 0 },
  { text: 'Customer support never replied', y: 1 },
];
/** test reviews (never in the prompt) */
export const TEST: Ex[] = [
  { text: 'Battery died after a week', y: 1 },
  { text: 'Lovely sound and comfortable', y: 0 },
  { text: 'Works perfectly, very happy', y: 0 },
  { text: 'Charging port cracked, waste', y: 1 },
  { text: 'Support replied fast, happy', y: 0 },
  { text: 'Screen stopped working', y: 1 },
  { text: 'It is fine I guess', y: 0 },
  { text: 'Delivery took a month', y: 1 },
];
const STOP = new Set(['the', 'and', 'after', 'very', 'all', 'one', 'of', 'it', 'is', 'a', 'took', 'guess']);
const toks = (s: string) => new Set((s.toLowerCase().match(/[a-z]+/g) ?? ([] as string[])).filter((w) => w.length >= 3 && !STOP.has(w)).map((w) => w.slice(0, 5)));
/** word overlap (Jaccard) between two texts */
export function sim(a: string, b: string) {
  const A = toks(a), B = toks(b);
  let n = 0; A.forEach((w) => { if (B.has(w)) n++; });
  return n / Math.max(1, A.size + B.size - n);
}
/** weak "pretrained" knowledge: a few sentiment words */
const LEX: Record<string, number> = { happy: 0, lovel: 0, perfe: 0, great: 0, waste: 1, crack: 1, died: 1 };
export const P = { alpha: 0.5, beta: 3, gamma: 0.5, rho: 0.75 };
/** weight of example i (0-based) among k: the last example has weight 1 */
export const recency = (i: number, k: number) => Math.pow(P.rho, k - 1 - i);
export function contributions(q: string, shots: Ex[]) {
  return shots.map((e, i) => recency(i, shots.length) * (P.beta * sim(q, e.text) + P.gamma));
}
export function logits(q: string, shots: Ex[]) {
  const z = [0, 0];
  toks(q).forEach((w) => { if (w in LEX) z[LEX[w]] += P.alpha; });
  contributions(q, shots).forEach((c, i) => { z[shots[i].y] += c; });
  return z;
}
export const sm = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e[0] + e[1]; return e.map((v) => v / s); };
/** p(positive), p(negative); calibrate = divide by the probabilities for the content-free input "N/A" */
export function predict(q: string, shots: Ex[], calibrate = false) {
  let pr = sm(logits(q, shots));
  if (calibrate) { const cf = sm(logits('N/A', shots)); const r = pr.map((v, i) => v / cf[i]); const s = r[0] + r[1]; pr = r.map((v) => v / s); }
  return pr;
}
/** a 50/50 tie counts as wrong (the model has not decided) */
export const correct = (t: Ex, shots: Ex[], cal = false) => { const p = predict(t.text, shots, cal); return Math.abs(p[0] - p[1]) > 1e-9 && (p[0] > p[1] ? 0 : 1) === t.y; };
export const accuracy = (shots: Ex[], cal = false) => TEST.filter((t) => correct(t, shots, cal)).length;
export const SHOTS = [0, 1, 3, 5];
export const SHOT_SETS: Record<number, Ex[]> = { 0: [], 1: [POOL[0]], 3: [POOL[0], POOL[1], POOL[2]], 5: POOL.slice(0, 5) };
export const BIAS_SETS: { name: string; shots: Ex[] }[] = [
  { name: 'balanced', shots: [POOL[0], POOL[1], POOL[2], POOL[3], POOL[4], POOL[5]] },
  { name: '5 positive + 1 negative', shots: [POOL[0], POOL[2], POOL[4], { text: 'Great colour, love it', y: 0 }, { text: 'Arrived quickly, great value', y: 0 }, POOL[1]] },
  { name: 'negatives last', shots: [POOL[0], POOL[2], POOL[4], POOL[1], POOL[3], POOL[5]] },
  { name: 'positives last', shots: [POOL[1], POOL[3], POOL[5], POOL[0], POOL[2], POOL[4]] },
];
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const FILL = ['#dcfce7', '#fee2e2'];
const INK = ['#15803d', '#b91c1c'];

/* ---------- 1. examples in the prompt, query reads from them ---------- */
function ShotsScene({ k }: { k: number }) {
  const t = useSceneTime();
  const shots = SHOT_SETS[k];
  const q = TEST[0];
  const c = contributions(q.text, shots);
  const p = predict(q.text, shots);
  const qPos: Vec3 = [-3.0, -1.95, 0];
  return (
    <group>
      <Label position={[-3.0, 2.0, 0]} size={0.14} color="#334155">{k === 0 ? 'prompt: no examples (zero-shot)' : `prompt: ${k} example${k > 1 ? 's' : ''}`}</Label>
      {shots.map((e, i) => {
        const y = 1.5 - i * 0.62;
        const g = seg(t, 0.2 + i * 0.15, 0.6 + i * 0.15);
        return (
          <group key={e.text}>
            <group position={[-3.0, y, 0]} scale={0.3 + 0.7 * g}>
              <RoundedBox args={[3.0, 0.5, 0.1]} radius={0.06}><meshStandardMaterial color={FILL[e.y]} /></RoundedBox>
              <Label position={[0, 0, 0.08]} size={0.12} color={INK[e.y]}>{`${e.text} → ${LAB[e.y]}`}</Label>
            </group>
            <Line points={[[-1.4, qPos[1] + 0.25, 0.05], [-1.45, y, 0.05]]} color={INK[e.y]} lineWidth={0.5 + c[i] * 3 * seg(t, 1.0, 1.8)} transparent opacity={0.7} />
            <Label position={[-1.05, y, 0]} size={0.12} color={INK[e.y]}>{`+${c[i].toFixed(2)}`}</Label>
          </group>
        );
      })}
      <group position={qPos}>
        <RoundedBox args={[3.0, 0.5, 0.1]} radius={0.06}><meshStandardMaterial color="#dbeafe" /></RoundedBox>
        <Label position={[0, 0, 0.08]} size={0.13} color="#1d4ed8">{`${q.text} → ?`}</Label>
      </group>
      {p.map((v, j) => (
        <group key={LAB[j]} position={[0.2 + j * 1.0, -1.0, 0]}>
          <mesh position={[0, v * 1.0, 0]}><boxGeometry args={[0.6, Math.max(0.02, v * 2.0), 0.25]} /><meshStandardMaterial color={FILL[j]} /></mesh>
          <Label position={[0, v * 2.0 + 0.2, 0]} size={0.14} color={INK[j]}>{pct(v)}</Label>
          <Label position={[0, -0.25, 0]} size={0.12} color={INK[j]}>{LAB[j]}</Label>
        </group>
      ))}
      <Label position={[0.7, 1.95, 0]} size={0.12} color="#475569">next-token probability</Label>
      <Label position={[3.4, 1.95, 0]} size={0.14} color="#334155">{`8 test reviews: ${accuracy(shots)}/8`}</Label>
      {TEST.map((te, i) => {
        const ok = correct(te, shots);
        const pp = predict(te.text, shots)[0];
        return (
          <group key={te.text} position={[3.4, 1.5 - i * 0.48, 0]}>
            <RoundedBox args={[2.2, 0.4, 0.08]} radius={0.05}><meshStandardMaterial color={ok ? '#dcfce7' : '#fee2e2'} /></RoundedBox>
            <Label position={[0, 0, 0.07]} size={0.11} color="#0f172a">{`${te.text.slice(0, 22)} · p(+) ${pct(pp)}`}</Label>
          </group>
        );
      })}
    </group>
  );
}
export function ShotsMovie({ initialK = 0 }: { initialK?: number }) {
  const [k, setK] = useState(initialK);
  return (
    <Movie3D key={k} duration={2.2} camera={[0, 0.2, 9.6]} caption={() => (k === 0 ? 'Zero-shot: only built-in word knowledge' : 'The query reads from each example; thicker line = bigger push toward that label')}
      controls={<div className="lsn-pills" role="group" aria-label="Shots">{SHOTS.map((s) => <button key={s} type="button" aria-pressed={k === s} onClick={() => setK(s)}>{`${s}-shot`}</button>)}</div>}>
      <ShotsScene k={k} />
    </Movie3D>
  );
}

/* ---------- 2. accuracy vs shots ---------- */
function CurveScene() {
  const t = useSceneTime();
  return (
    <group>
      <Line points={[[-3.6, -1.6, 0], [3.6, -1.6, 0]]} color="#334155" lineWidth={1.5} />
      {SHOTS.map((s, i) => {
        const a = accuracy(SHOT_SETS[s]);
        const h = (a / 8) * 3.2 * seg(t, 0.2 + i * 0.4, 0.8 + i * 0.4);
        return (
          <group key={s} position={[-2.7 + i * 1.8, -1.6, 0]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[1.0, Math.max(0.02, h), 0.3]} /><meshStandardMaterial color="#c7d2fe" /></mesh>
            <Label position={[0, h + 0.22, 0]} size={0.16} color="#0f172a">{`${a}/8`}</Label>
            <Label position={[0, -0.28, 0]} size={0.15} color="#334155">{`${s}-shot`}</Label>
          </group>
        );
      })}
      <Label position={[0, 2.0, 0]} size={0.15} color="#334155">test accuracy as examples are added (same weights, only the prompt changes)</Label>
    </group>
  );
}
export function CurveMovie() {
  return (
    <Movie3D duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'More examples help, then flatten out'}>
      <CurveScene />
    </Movie3D>
  );
}

/* ---------- 3. majority-label and recency bias, calibration ---------- */
function BiasScene({ set, cal }: { set: number; cal: boolean }) {
  const t = useSceneTime();
  const shots = BIAS_SETS[set].shots;
  const cf = predict('N/A', shots, cal)[0];
  const fine = predict('It is fine I guess', shots, cal)[0];
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.14} color="#334155">example labels in prompt order, with recency weight</Label>
      {shots.map((e, i) => (
        <group key={e.text} position={[-3.1 + i * 1.24, 1.35, 0]} scale={0.3 + 0.7 * seg(t, 0.1 + i * 0.1, 0.4 + i * 0.1)}>
          <RoundedBox args={[1.05, 0.5, 0.1]} radius={0.06}><meshStandardMaterial color={FILL[e.y]} /></RoundedBox>
          <Label position={[0, 0, 0.08]} size={0.14} color={INK[e.y]}>{LAB[e.y]}</Label>
          <Label position={[0, -0.42, 0]} size={0.12} color="#475569">{`× ${recency(i, shots.length).toFixed(2)}`}</Label>
        </group>
      ))}
      {[{ name: 'input "N/A" (no content)', v: cf }, { name: '"It is fine I guess"', v: fine }].map((b, j) => {
        const g = seg(t, 0.8, 1.6);
        return (
          <group key={b.name} position={[-1.8 + j * 3.6, -1.75, 0]}>
            <mesh position={[-0.45, (b.v * 2.0 * g) / 2, 0]}><boxGeometry args={[0.7, Math.max(0.02, b.v * 2.0 * g), 0.25]} /><meshStandardMaterial color={FILL[0]} /></mesh>
            <mesh position={[0.45, ((1 - b.v) * 2.0 * g) / 2, 0]}><boxGeometry args={[0.7, Math.max(0.02, (1 - b.v) * 2.0 * g), 0.25]} /><meshStandardMaterial color={FILL[1]} /></mesh>
            <Label position={[-0.45, b.v * 2.0 * g + 0.2, 0]} size={0.14} color={INK[0]}>{pct(b.v)}</Label>
            <Label position={[0.45, (1 - b.v) * 2.0 * g + 0.2, 0]} size={0.14} color={INK[1]}>{pct(1 - b.v)}</Label>
            <Label position={[0, -0.28, 0]} size={0.13} color="#334155">{b.name}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.45, 0]} size={0.14} color="#0f172a">{`test accuracy ${accuracy(shots, cal)}/8${cal ? ' (calibrated)' : ''}`}</Label>
    </group>
  );
}
export function BiasMovie() {
  const [set, setSet] = useState(1);
  const [cal, setCal] = useState(false);
  return (
    <Movie3D key={`${set}${cal}`} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => (cal ? 'Calibrated: divide by the "N/A" probabilities, so no content means 50/50' : 'An input with no content should be 50/50. Is it?')}
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Examples">{BIAS_SETS.map((b, i) => <button key={b.name} type="button" aria-pressed={set === i} onClick={() => setSet(i)}>{b.name}</button>)}</div>
          <div className="lsn-pills" role="group" aria-label="Calibration"><button type="button" aria-pressed={!cal} onClick={() => setCal(false)}>Raw</button><button type="button" aria-pressed={cal} onClick={() => setCal(true)}>Calibrated</button></div>
        </div>
      }>
      <BiasScene set={set} cal={cal} />
    </Movie3D>
  );
}
