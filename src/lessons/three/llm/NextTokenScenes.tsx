/**
 * Next-token prediction: final vector -> logits -> softmax -> cross-entropy -> gradient -> training steps.
 * Prompt "the cat sat on the", vocabulary of 12 words, d_model = 4. All numbers computed here.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { PulseRing } from '../fx';
import { Mat, Panel, softmax } from './SelfAttentionScenes';

export const VOCAB = ['the', 'cat', 'sat', 'on', 'mat', 'dog', 'ran', 'a', 'hat', 'floor', 'sofa', '.'];
export const TARGET = VOCAB.indexOf('mat');
export const H = [0.8, -0.2, 0.5, 0.3];
/** output (unembedding) matrix, 4 x 12: column j is the vector of word j */
export const W: number[][] = [
  [0.2, 0.1, -0.3, 0.0, 0.9, 0.1, -0.2, 0.2, 0.5, 0.8, 0.7, -0.4],
  [0.1, 0.3, 0.2, -0.1, -0.4, 0.3, 0.1, 0.0, 0.2, -0.3, -0.2, 0.1],
  [-0.2, 0.4, 0.1, 0.2, 0.6, 0.4, 0.0, -0.1, 0.3, 0.4, 0.5, 0.0],
  [0.3, -0.2, 0.0, 0.1, 0.5, -0.1, 0.2, 0.1, 0.0, 0.3, 0.2, 0.2],
];
export const logits = (Wm: number[][]) => VOCAB.map((_, j) => H.reduce((s, h, d) => s + h * Wm[d][j], 0));
export const Z0 = logits(W);
export const P0 = softmax(Z0);
export const LOSS0 = -Math.log(P0[TARGET]);
export const GRAD = P0.map((p, j) => p - (j === TARGET ? 1 : 0));
/** plain gradient descent on W for `steps` steps */
export function train(steps: number, lr = 1.0) {
  let Wm = W.map((r) => [...r]);
  const hist: { p: number; loss: number; probs: number[] }[] = [];
  for (let s = 0; s <= steps; s++) {
    const p = softmax(logits(Wm));
    hist.push({ p: p[TARGET], loss: -Math.log(p[TARGET]), probs: p });
    const g = p.map((v, j) => v - (j === TARGET ? 1 : 0));
    Wm = Wm.map((row, d) => row.map((w, j) => w - lr * H[d] * g[j]));
  }
  return hist;
}
const f2 = (v: number) => v.toFixed(2);
const BAR_X = (j: number) => -4.4 + j * 0.8;

function Bars({ vals, color, y0 = -1.55, scale = 2.4, hl = TARGET, fmt = f2, signed = false, grow = 1 }: { vals: number[]; color: string; y0?: number; scale?: number; hl?: number; fmt?: (v: number) => string; signed?: boolean; grow?: number }) {
  const mx = Math.max(...vals.map(Math.abs)) || 1;
  return (
    <group>
      {vals.map((v, j) => {
        const h = Math.max(0.01, (Math.abs(v) / mx) * scale * ease(grow));
        const up = !signed || v >= 0;
        return (
          <group key={j} position={[BAR_X(j), y0, 0]}>
            <mesh position={[0, up ? h / 2 : -h / 2, 0]}>
              <boxGeometry args={[0.5, h, 0.25]} />
              <meshPhysicalMaterial color={j === hl ? '#f59e0b' : v < 0 && signed ? '#dc2626' : color} clearcoat={1} roughness={0.3} />
            </mesh>
            {grow > 0.95 && <Label position={[0, up ? h + 0.17 : -h - 0.17, 0.05]} size={0.13} color="#0f172a">{fmt(v)}</Label>}
            <Label position={[0, up ? -0.2 : 0.2, 0]} size={0.14} color={j === hl ? '#b45309' : '#475569'}>{VOCAB[j]}</Label>
          </group>
        );
      })}
    </group>
  );
}

/* ---------- 1. logits ---------- */
function LogitScene() {
  const t = useSceneTime();
  const g = seg(t, 1.6, 3.2);
  return (
    <group>
      <Mat data={[H]} x={-3.8} y={1.95} cell={0.42} title='final vector of "the" (last position)' shape={false} />
      <Label position={[-2.6, 1.95, 0]} size={0.3} color="#334155">×</Label>
      <Mat data={W.map((r) => [r[TARGET]])} x={-2.0} y={1.95} cell={0.36} title='column "mat"' shape={false} />
      <Panel position={[1.6, 2.25, 0]} lines={[['logit(mat) = h · w_mat', '#334155', 0.17], [H.map((h, d) => `${f2(h)}×${f2(W[d][TARGET])}`).join(' + '), '#475569', 0.14], [`= ${f2(Z0[TARGET])}`, '#b45309', 0.22]]} />
      <Bars vals={Z0} color="#60a5fa" grow={g} signed y0={-1.1} scale={1.4} />
      <Label position={[0, -2.35, 0]} size={0.15} color="#475569">one score (logit) per vocabulary word: h × W, a (1×4)·(4×12) product</Label>
    </group>
  );
}
export function LogitMovie() {
  return (
    <Movie3D duration={3.6} camera={[0, 0.3, 10]} caption={(t) => (t < 1.6 ? 'The last token\'s final vector is dotted with every word\'s output vector' : 'One raw score per word in the vocabulary: the logits')}>
      <LogitScene />
    </Movie3D>
  );
}

/* ---------- 2. softmax to probabilities ---------- */
function ProbScene() {
  const t = useSceneTime();
  return (
    <group>
      <Bars vals={P0} color="#a78bfa" grow={seg(t, 0.4, 1.8)} y0={-1.5} scale={3.0} />
      <Panel position={[0, 2.25, 0]} lines={[['p_j = e^logit_j / Σ e^logit_k', '#334155', 0.2], [`p(mat) = ${f2(P0[TARGET])}, and all 12 add up to ${f2(P0.reduce((a, b) => a + b, 0))}`, '#475569', 0.16]]} />
    </group>
  );
}
export function ProbMovie() {
  return (
    <Movie3D duration={2.2} camera={[0, 0.3, 10]} caption={() => 'Softmax turns the 12 logits into a probability for every possible next word'}>
      <ProbScene />
    </Movie3D>
  );
}

/* ---------- 3. cross-entropy ---------- */
function LossScene({ p }: { p: number }) {
  const pts: Vec3[] = useMemo(() => Array.from({ length: 80 }, (_, i) => { const x = 0.01 + (i / 79) * 0.99; return [-3.8 + x * 4.2, -1.7 + Math.min(4.2, -Math.log(x)) * 0.85, 0] as Vec3; }), []);
  const lin: Vec3[] = [[-3.8, -1.7 + 0.85, 0], [0.4, -1.7, 0]];
  const L = -Math.log(p);
  const dot: Vec3 = [-3.8 + p * 4.2, -1.7 + Math.min(4.2, L) * 0.85, 0.05];
  return (
    <group>
      <Line points={[[-3.8, -1.7, 0], [0.6, -1.7, 0]]} color="#334155" lineWidth={2} />
      <Line points={[[-3.8, -1.7, 0], [-3.8, 2.0, 0]]} color="#334155" lineWidth={2} />
      <Line points={pts} color="#dc2626" lineWidth={3} />
      <Line points={lin} color="#94a3b8" lineWidth={1.6} dashed dashSize={0.1} gapSize={0.06} />
      <Label position={[-1.6, -2.05, 0]} size={0.14} color="#334155">probability given to the correct word →</Label>
      <Label position={[-3.6, 2.2, 0]} size={0.14} color="#334155" anchorX="left">loss</Label>
      <Label position={[-0.4, 1.4, 0]} size={0.14} color="#dc2626">−ln p</Label>
      <Label position={[-0.4, -1.1, 0]} size={0.13} color="#94a3b8">1 − p (for contrast)</Label>
      <mesh position={dot}><sphereGeometry args={[0.1, 20, 20]} /><meshBasicMaterial color="#f59e0b" /></mesh>
      <PulseRing position={dot} color="#f59e0b" radius={0.15} />
      <Panel position={[3.2, 1.7, 0]} lines={[[`p(mat) = ${f2(p)}`, '#334155', 0.2], [`loss = −ln ${f2(p)} = ${f2(L)}`, '#b91c1c', 0.22], [p > 0.9 ? 'almost certain and right: tiny loss' : p < 0.05 ? 'confidently wrong: huge loss' : 'unsure: medium loss', '#475569', 0.15], ['p → 0 makes the loss → ∞', '#64748b', 0.14]]} />
    </group>
  );
}
export function LossMovie() {
  const [p, setP] = useState(+P0[TARGET].toFixed(2));
  return (
    <Movie3D duration={1} camera={[0, 0.3, 10]} caption={() => 'Cross-entropy loss = −ln(probability of the correct next word)'}
      controls={
        <label className="m3d-range">probability given to "mat" <b>{f2(p)}</b>
          <input type="range" min={0.01} max={0.99} step={0.01} value={p} onChange={(e) => setP(Number(e.target.value))} />
        </label>
      }>
      <LossScene p={p} />
    </Movie3D>
  );
}

/* ---------- 4. the gradient ---------- */
function GradScene() {
  const t = useSceneTime();
  return (
    <group>
      <Bars vals={GRAD} color="#60a5fa" grow={seg(t, 0.4, 1.8)} signed y0={0.0} scale={1.6} fmt={(v) => (v > 0 ? `+${f2(v)}` : f2(v))} />
      <Panel position={[0, 2.25, 0]} lines={[['∂loss / ∂logit_j = p_j − y_j   (y = 1 for "mat", 0 otherwise)', '#334155', 0.18], [`mat: ${f2(P0[TARGET])} − 1 = ${f2(GRAD[TARGET])} → push its logit UP; every other word: push DOWN by its own p`, '#475569', 0.14]]} />
      <Label position={[0, -2.2, 0]} size={0.15} color="#475569">the same simple gradient flows back through the whole network (backpropagation)</Label>
    </group>
  );
}
export function GradMovie() {
  return (
    <Movie3D duration={2.2} camera={[0, 0.3, 10]} caption={() => 'The gradient of softmax + cross-entropy is just "predicted minus true"'}>
      <GradScene />
    </Movie3D>
  );
}

/* ---------- 5. training steps ---------- */
function TrainScene({ lr }: { lr: number }) {
  const t = useSceneTime();
  const hist = useMemo(() => train(20, lr), [lr]);
  const k = Math.min(20, Math.floor(seg(t, 0.3, 6) * 21));
  const cur = hist[k];
  const pts: Vec3[] = hist.slice(0, k + 1).map((h, i) => [1.2 + (i / 20) * 3.3, -1.6 + Math.min(3.4, h.loss) * 0.9, 0]);
  return (
    <group>
      <group scale={0.6} position={[-2.0, 0.3, 0]}>
        <Bars vals={cur.probs} color="#a78bfa" y0={-1.3} scale={3.0} />
      </group>
      <Line points={[[1.2, -1.6, 0], [4.6, -1.6, 0]]} color="#334155" lineWidth={2} />
      <Line points={[[1.2, -1.6, 0], [1.2, 1.6, 0]]} color="#334155" lineWidth={2} />
      {pts.length > 1 && <Line points={pts} color="#dc2626" lineWidth={3} />}
      <Label position={[2.9, -1.9, 0]} size={0.13} color="#334155">training step 0 → 20</Label>
      <Panel position={[2.9, 2.3, 0]} lines={[[`step ${k}: p(mat) = ${f2(cur.p)}`, '#b45309', 0.18], [`loss = ${f2(cur.loss)}`, '#b91c1c', 0.18]]} />
    </group>
  );
}
export function TrainMovie() {
  const [lr, setLr] = useState(1.0);
  return (
    <Movie3D key={lr} duration={6.5} camera={[0, 0.3, 10]} caption={() => 'Each step moves the output weights against the gradient: p(mat) rises, the loss falls'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Learning rate">
          {[0.3, 1.0, 3.0].map((v) => <button key={v} type="button" aria-pressed={lr === v} onClick={() => setLr(v)}>{`learning rate ${v}`}</button>)}
        </div>
      }>
      <TrainScene lr={lr} />
    </Movie3D>
  );
}

/* ---------- 6. a whole sentence + perplexity ---------- */
export const SENT = ['the', 'cat', 'sat', 'on', 'the', 'mat'];
export const SENT_P = [0.42, 0.18, 0.31, 0.55, 0.62, 0.40]; // p(correct next word) at each position, from a small trained model
export const AVG = SENT_P.reduce((s, p) => s - Math.log(p), 0) / SENT_P.length;
function SentScene() {
  const t = useSceneTime();
  const k = Math.min(5, Math.floor(seg(t, 0.3, 4.5) * 6));
  return (
    <group>
      {SENT.map((w, i) => (
        <group key={i} position={[-4.0 + i * 1.25, 0, 0]}>
          <mesh position={[0, -1.4 + (i <= k ? SENT_P[i] * 2.2 : 0.01) / 2, 0]}><boxGeometry args={[0.5, Math.max(0.01, i <= k ? SENT_P[i] * 2.2 : 0.01), 0.25]} /><meshPhysicalMaterial color="#a78bfa" clearcoat={1} /></mesh>
          {i <= k && <Label position={[0, -1.25 + SENT_P[i] * 2.2, 0]} size={0.13} color="#0f172a">{`p ${f2(SENT_P[i])}`}</Label>}
          {i <= k && <Label position={[0, -2.0, 0]} size={0.13} color="#b91c1c">{`loss ${f2(-Math.log(SENT_P[i]))}`}</Label>}
          <Label position={[0, -1.65, 0]} size={0.15} color="#334155">{`→ ${w}`}</Label>
        </group>
      ))}
      <Panel position={[3.6, 2.2, 0]} lines={[[`average loss = ${f2(AVG)}`, '#b91c1c', 0.19], [`perplexity = e^${f2(AVG)} = ${f2(Math.exp(AVG))}`, '#1d4ed8', 0.19], [`like choosing among ~${Math.round(Math.exp(AVG))} words each time`, '#475569', 0.14]]} />
    </group>
  );
}
export function SentMovie() {
  return (
    <Movie3D duration={5} camera={[0, 0.3, 10]} caption={() => 'Training loss is averaged over every position of every sequence; perplexity is e to that average'}>
      <SentScene />
    </Movie3D>
  );
}
