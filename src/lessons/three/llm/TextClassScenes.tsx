/**
 * Text classification with language models on movie reviews (positive / negative).
 * 2-D toy sentence embeddings (readable for display); logistic regression is trained for real;
 * SetFit's contrastive step is simulated as gradient steps that pull same-label pairs together and push others apart.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../mech';

export const TRAIN: { t: string; y: 0 | 1; v: [number, number] }[] = [
  { t: 'An absolute joy to watch', y: 1, v: [0.8, 0.55] },
  { t: 'Brilliant acting, loved it', y: 1, v: [0.65, 0.75] },
  { t: 'Funny and warm', y: 1, v: [0.4, 0.3] },
  { t: 'Not bad at all, actually fun', y: 1, v: [-0.05, 0.2] },
  { t: 'Boring and far too long', y: 0, v: [-0.7, -0.5] },
  { t: 'Terrible script', y: 0, v: [-0.6, -0.75] },
  { t: 'I wanted my money back', y: 0, v: [-0.3, -0.1] },
  { t: 'Not funny, not clever', y: 0, v: [0.15, -0.05] },
];
export const TEST: { t: string; y: 0 | 1; v: [number, number] }[] = [
  { t: 'A wonderful surprise', y: 1, v: [0.7, 0.4] },
  { t: 'Fun for the whole family', y: 1, v: [0.25, 0.35] },
  { t: 'Not as dull as I feared', y: 1, v: [-0.1, 0.05] },
  { t: 'A waste of two hours', y: 0, v: [-0.55, -0.35] },
  { t: 'Painfully slow', y: 0, v: [-0.4, -0.6] },
  { t: 'Not worth it', y: 0, v: [0.12, 0.02] },
];
export const LABELS: { name: string; v: [number, number] }[] = [{ name: '"a positive review"', v: [0.7, 0.7] }, { name: '"a negative review"', v: [-0.7, -0.7] }];
const sig = (z: number) => 1 / (1 + Math.exp(-z));
/** logistic regression trained by gradient descent; returns [w1, w2, b] */
export function trainLR(pts: { y: number; v: [number, number] }[], steps = 400, lr = 0.5) {
  let w = [0, 0], b = 0;
  for (let s = 0; s < steps; s++) {
    let g0 = 0, g1 = 0, gb = 0;
    pts.forEach((p) => { const e = sig(w[0] * p.v[0] + w[1] * p.v[1] + b) - p.y; g0 += e * p.v[0]; g1 += e * p.v[1]; gb += e; });
    w = [w[0] - (lr * g0) / pts.length, w[1] - (lr * g1) / pts.length]; b -= (lr * gb) / pts.length;
  }
  return [w[0], w[1], b];
}
export const predictLR = (m: number[], v: [number, number]) => sig(m[0] * v[0] + m[1] * v[1] + m[2]);
const cos = (a: number[], b: number[]) => (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]) || 1);
export const zeroShot = (v: [number, number]) => (cos(v, LABELS[0].v) > cos(v, LABELS[1].v) ? 1 : 0);
export const acc = (preds: number[], ys: number[]) => preds.filter((p, i) => p === ys[i]).length / ys.length;
/** SetFit contrastive phase: the embedding model is a 2x2 linear map M (init identity) trained so same-label pairs have cosine → 1, others → −1 */
export function setfit(steps: number) {
  let M = [[1, 0], [0, 1]];
  const pairs: [number, number, number][] = [];
  for (let i = 0; i < TRAIN.length; i++) for (let j = i + 1; j < TRAIN.length; j++) pairs.push([i, j, TRAIN[i].y === TRAIN[j].y ? 1 : -1]);
  const emb = (M2: number[][], v: number[]) => [M2[0][0] * v[0] + M2[0][1] * v[1], M2[1][0] * v[0] + M2[1][1] * v[1]];
  const L = (M2: number[][]) => pairs.reduce((s, [i, j, t]) => s + (cos(emb(M2, TRAIN[i].v), emb(M2, TRAIN[j].v)) - t) ** 2, 0) / pairs.length;
  const hist = [{ M: M.map((r) => [...r]), L: L(M) }];
  for (let s = 0; s < steps; s++) {
    const g = M.map((r, a) => r.map((_, c) => { const P = M.map((x) => [...x]), Q = M.map((x) => [...x]); P[a][c] += 1e-4; Q[a][c] -= 1e-4; return (L(P) - L(Q)) / 2e-4; }));
    M = M.map((r, a) => r.map((x, c) => x - 0.3 * g[a][c]));
    hist.push({ M: M.map((r) => [...r]), L: L(M) });
  }
  return { hist, pairs: pairs.length, emb };
}
const f2 = (v: number) => v.toFixed(2);

/* ---------- 2-D plot ---------- */
const PX = (v: number[]): Vec3 => [-2.3 + v[0] * 2.0, -0.15 + v[1] * 2.0, 0];
function Plot({ pts, test = false, model, emb }: { pts: { t: string; y: number; v: [number, number] }[]; test?: boolean; model?: number[]; emb?: (v: number[]) => number[] }) {
  const e = emb ?? ((v: number[]) => v);
  const field = model && Array.from({ length: 18 * 18 }, (_, k) => { const x = -1.1 + ((k % 18) + 0.5) * (2.2 / 18), y = -1.1 + (Math.floor(k / 18) + 0.5) * (2.2 / 18); return { x, y, p: predictLR(model, [x, y]) }; });
  return (
    <group>
      <Line points={[PX([-1.15, 0]), PX([1.15, 0])]} color="#e2e8f0" lineWidth={1} />
      <Line points={[PX([0, -1.15]), PX([0, 1.15])]} color="#e2e8f0" lineWidth={1} />
      {field && field.map((c, k) => (
        <mesh key={k} position={[PX([c.x, c.y])[0], PX([c.x, c.y])[1], -0.05]}><planeGeometry args={[0.24, 0.24]} /><meshBasicMaterial color={c.p > 0.5 ? '#dcfce7' : '#fee2e2'} transparent opacity={0.4 + Math.abs(c.p - 0.5)} /></mesh>
      ))}
      {model && (() => { const [a, b, c] = model; const pts2: Vec3[] = []; for (let x = -1.1; x <= 1.1; x += 0.1) { const y = -(a * x + c) / b; if (y > -1.15 && y < 1.15) pts2.push(PX([x, y])); } return pts2.length > 1 ? <Line points={pts2} color="#334155" lineWidth={2.4} dashed dashSize={0.1} gapSize={0.06} /> : null; })()}
      {pts.map((p, i) => {
        const v = e(p.v);
        return (
          <group key={i} position={PX(v)}>
            {test ? <mesh><octahedronGeometry args={[0.11]} /><meshStandardMaterial color={p.y ? '#16a34a' : '#dc2626'} /></mesh> : <mesh><sphereGeometry args={[0.1, 18, 18]} /><meshStandardMaterial color={p.y ? '#16a34a' : '#dc2626'} /></mesh>}
          </group>
        );
      })}
    </group>
  );
}

/* ---------- 1. the task ---------- */
export function TaskMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => '8 labelled reviews to learn from, 6 held-out reviews to test on'}>
      <group>
        {TRAIN.map((r, i) => (
          <group key={i} position={[-2.6, 1.85 - i * 0.5, 0]}>
            <RoundedBox args={[3.8, 0.4, 0.1]} radius={0.06}><meshStandardMaterial color={r.y ? '#dcfce7' : '#fee2e2'} /></RoundedBox>
            <Label position={[-1.8, 0, 0.08]} size={0.13} color="#0f172a" anchorX="left">{`${r.t}  → ${r.y ? 'positive' : 'negative'}`}</Label>
          </group>
        ))}
        {TEST.map((r, i) => (
          <group key={i} position={[2.4, 1.6 - i * 0.55, 0]}>
            <RoundedBox args={[3.3, 0.42, 0.1]} radius={0.06}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
            <Label position={[-1.55, 0, 0.08]} size={0.13} color="#0f172a" anchorX="left">{`${r.t}  → ?`}</Label>
          </group>
        ))}
        <Label position={[-2.6, 2.3, 0]} size={0.15} color="#334155">training set</Label>
        <Label position={[2.4, 2.3, 0]} size={0.15} color="#334155">test set (labels hidden)</Label>
        <Label position={[0, -2.25, 0]} size={0.14} color="#b45309">the tricky ones contain "not": "Not bad at all" is positive, "Not funny" is negative</Label>
      </group>
    </Movie3D>
  );
}

/* ---------- 2. embeddings + logistic regression ---------- */
function LrScene() {
  const t = useSceneTime();
  const steps = Math.floor(seg(t, 0.3, 4) * 400);
  const m = useMemo(() => trainLR(TRAIN, Math.max(1, steps)), [steps]);
  const a = acc(TEST.map((p) => (predictLR(m, p.v) > 0.5 ? 1 : 0)), TEST.map((p) => p.y));
  return (
    <group>
      <Plot pts={[...TRAIN]} model={m} />
      <Plot pts={TEST} test />
      <group position={[2.9, 1.3, 0]}>
        <Label position={[0, 0.4, 0]} size={0.16} color="#334155">frozen embedding model + logistic regression</Label>
        <Label position={[0, 0.0, 0]} size={0.15} color="#475569">{`p(positive) = σ(${f2(m[0])}·e₁ + ${f2(m[1])}·e₂ + ${f2(m[2])})`}</Label>
        <Label position={[0, -0.4, 0]} size={0.15} color="#475569">{`training step ${steps} of 400`}</Label>
        <Label position={[0, -0.85, 0]} size={0.2} color={a >= 0.8 ? '#15803d' : '#b45309'}>{`test accuracy ${Math.round(a * 100)}%`}</Label>
        <Label position={[0, -1.3, 0]} size={0.13} color="#475569">dots = training, diamonds = test</Label>
      </group>
    </group>
  );
}
export function LrMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Embed each review once, then train a tiny classifier on the vectors: fast and cheap'}>
      <LrScene />
    </Movie3D>
  );
}

/* ---------- 3. zero-shot ---------- */
function ZeroScene() {
  const preds = TEST.map((p) => zeroShot(p.v));
  const a = acc(preds, TEST.map((p) => p.y));
  return (
    <group>
      <Plot pts={TEST} test />
      {LABELS.map((l, i) => (
        <group key={i}>
          <Arrow from={PX([0, 0])} to={PX(l.v)} color={i === 0 ? '#16a34a' : '#dc2626'} width={3} head={0.18} />
          <Label position={[PX(l.v)[0] + (i === 0 ? 0.2 : -0.2), PX(l.v)[1] + (i === 0 ? 0.25 : -0.25), 0]} size={0.14} color={i === 0 ? '#15803d' : '#b91c1c'} anchorX={i === 0 ? 'left' : 'right'}>{l.name}</Label>
        </group>
      ))}
      <group position={[2.9, 1.3, 0]}>
        <Label position={[0, 0.4, 0]} size={0.16} color="#334155">no training data at all</Label>
        <Label position={[0, 0.0, 0]} size={0.14} color="#475569">embed the label descriptions,</Label>
        <Label position={[0, -0.3, 0]} size={0.14} color="#475569">pick the closer one by cosine</Label>
        <Label position={[0, -0.8, 0]} size={0.2} color={a >= 0.8 ? '#15803d' : '#b45309'}>{`test accuracy ${Math.round(a * 100)}%`}</Label>
        <Label position={[0, -1.25, 0]} size={0.13} color="#475569">{TEST.map((p, i) => (preds[i] === p.y ? '✓' : '✗')).join(' ')}</Label>
      </group>
    </group>
  );
}
export function ZeroMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Zero-shot: describe each label in words and classify by similarity to those descriptions'}>
      <ZeroScene />
    </Movie3D>
  );
}

/* ---------- 4. SetFit ---------- */
function SetfitScene() {
  const t = useSceneTime();
  const sf = useMemo(() => setfit(40), []);
  const k = Math.min(40, Math.floor(seg(t, 0.3, 5) * 41));
  const M = sf.hist[k].M;
  const emb = (v: number[]) => { const e = sf.emb(M, v); const n = Math.hypot(e[0], e[1]) || 1; return [e[0] / n * Math.min(1, Math.hypot(v[0], v[1]) + 0.3), e[1] / n * Math.min(1, Math.hypot(v[0], v[1]) + 0.3)]; };
  const embT = TRAIN.map((p) => ({ ...p, v: emb(p.v) as [number, number] }));
  const head = trainLR(embT, 400);
  const a = acc(TEST.map((p) => (predictLR(head, emb(p.v) as [number, number]) > 0.5 ? 1 : 0)), TEST.map((p) => p.y));
  return (
    <group>
      <Plot pts={embT} model={head} />
      <Plot pts={TEST.map((p) => ({ ...p, v: emb(p.v) as [number, number] }))} test />
      <group position={[2.9, 1.4, 0]}>
        <Label position={[0, 0.45, 0]} size={0.16} color="#334155">{`SetFit: ${sf.pairs} sentence pairs from 8 examples`}</Label>
        <Label position={[0, 0.05, 0]} size={0.14} color="#475569">same label → pull together, different → push apart</Label>
        <Label position={[0, -0.35, 0]} size={0.15} color="#475569">{`contrastive step ${k} of 40 · pair loss ${f2(sf.hist[k].L)}`}</Label>
        <Label position={[0, -0.8, 0]} size={0.2} color={a >= 0.8 ? '#15803d' : '#b45309'}>{`test accuracy ${Math.round(a * 100)}%`}</Label>
        <Label position={[0, -1.25, 0]} size={0.13} color="#475569">then a logistic-regression head on the new embeddings</Label>
      </group>
    </group>
  );
}
export function SetfitMovie() {
  return (
    <Movie3D duration={5.5} camera={[0, 0.2, 9.6]} caption={() => 'SetFit: fine-tune the embedding model on pairs first, so the classes separate, then train the head'}>
      <SetfitScene />
    </Movie3D>
  );
}

/* ---------- 5. prompting a generative model ---------- */
function PromptScene({ shots }: { shots: number }) {
  const ex = TRAIN.slice(0, shots).map((r) => `Review: ${r.t}\nSentiment: ${r.y ? 'positive' : 'negative'}`).join('\n\n');
  const prompt = `Classify the sentiment of the review as positive or negative.${shots ? '\n\n' + ex : ''}\n\nReview: Not as dull as I feared\nSentiment:`;
  return (
    <group>
      <group position={[-1.6, 0.4, 0]}>
        <RoundedBox args={[5.4, 3.6, 0.1]} radius={0.08}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
        <Label position={[-2.55, 0, 0.08]} size={0.15} color="#0f172a" anchorX="left" maxWidth={5.0}>{prompt}</Label>
      </group>
      <group position={[3.4, 0.6, 0]}>
        <Label position={[0, 0.5, 0]} size={0.16} color="#334155">the LLM continues the text:</Label>
        <Label position={[0, 0.05, 0]} size={0.22} color="#15803d">"positive"</Label>
        <Label position={[0, -0.45, 0]} size={0.13} color="#475569">no training, handles "not as dull"</Label>
        <Label position={[0, -0.75, 0]} size={0.13} color="#475569">but costs an LLM call per review</Label>
      </group>
    </group>
  );
}
export function PromptMovie() {
  const [shots, setShots] = useState(0);
  return (
    <Movie3D key={shots} duration={1} camera={[0, 0.2, 9.6]} caption={() => (shots ? `Few-shot prompt: ${shots} labelled examples inside the prompt` : 'Zero-shot prompt: just the instruction and the review')}
      controls={<div className="lsn-pills" role="group" aria-label="Examples">{[0, 2, 4].map((s) => <button key={s} type="button" aria-pressed={shots === s} onClick={() => setShots(s)}>{`${s} examples`}</button>)}</div>}>
      <PromptScene shots={shots} />
    </Movie3D>
  );
}
